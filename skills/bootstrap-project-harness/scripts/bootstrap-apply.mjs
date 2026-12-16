// bootstrap-apply.mjs — bounded provisioning for reviewed additive patches
// (SPEC-0135 / B5).
//
// `prepareApply` reads a target snapshot and returns a deterministic,
// digest-bound BootstrapApplyPlan without writing. `applyBootstrapPlan` accepts
// only an explicit caller-supplied approval matching that prepared plan, scope
// and fresh preimages, then applies reviewed additive `add` and append-only
// `merge` patches with atomic writes, idempotent no-ops, postflight checks and
// scoped rollback. No installs, network, install commands or model self-approval
// live here; the source plan remains content-free and write-free.

import { createHash } from "node:crypto"
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmdirSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs"
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path"

export const APPLY_SCHEMA_VERSION = "1.0.0"
export const APPROVAL_SCHEMA_VERSION = "1.0.0"
export const RECEIPT_SCHEMA_VERSION = "1.0.0"
export const APPLIER = Object.freeze({ name: "bootstrap-applier", version: "1.0.0" })

const ALLOWED_AUTHORITIES = Object.freeze(["human", "operator"])
const MUTATING_KINDS = Object.freeze(["add", "merge"])

function canonical(value) {
  if (value === null || value === undefined) return "null"
  if (typeof value !== "object") return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`
  return `{${Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`)
    .join(",")}}`
}

function digestValue(value) {
  return `sha256:${createHash("sha256").update(canonical(value)).digest("hex")}`
}

function digestBuffer(buffer) {
  return `sha256:${createHash("sha256").update(buffer).digest("hex")}`
}

function digestText(text) {
  return digestBuffer(Buffer.from(text, "utf8"))
}

function preparedDigestOf(prepared) {
  const { prepared_digest: _ignored, ...rest } = prepared
  return digestValue(rest)
}

function resolveRoot(root) {
  if (typeof root !== "string" || !root.trim()) throw new Error("root must be a directory path")
  const absolute = resolve(root)
  let stats
  try {
    stats = statSync(absolute)
  } catch {
    throw new Error(`root is not readable: ${root}`)
  }
  if (!stats.isDirectory()) throw new Error(`root is not a directory: ${root}`)
  return realpathSync(absolute)
}

function normalizeTarget(value) {
  if (typeof value !== "string") throw new Error("target must be a relative path string")
  const trimmed = value.trim()
  if (!trimmed) throw new Error("target must be a relative path string")
  if (isAbsolute(trimmed) || /^([/\\]|[A-Za-z]:)/.test(trimmed)) {
    throw new Error(`target must stay inside root: ${JSON.stringify(value)}`)
  }
  const slashed = trimmed.replace(/\\/g, "/")
  if (slashed.endsWith("/")) throw new Error(`target must be a file path inside root: ${JSON.stringify(value)}`)
  const cleaned = slashed.replace(/^\.\//, "")
  const parts = cleaned.split("/")
  if (!cleaned || parts.some((part) => !part || part === "." || part === "..")) {
    throw new Error(`target must stay inside root: ${JSON.stringify(value)}`)
  }
  return cleaned
}

function symlinkedParent(rootAbs, target) {
  const parts = target.split("/")
  let current = rootAbs
  for (let index = 0; index < parts.length; index++) {
    current = join(current, parts[index])
    let stats
    try {
      stats = lstatSync(current)
    } catch (error) {
      if (error && error.code === "ENOENT") return false
      throw error
    }
    if (stats.isSymbolicLink()) return parts.slice(0, index + 1).join("/")
    if (index < parts.length - 1 && !stats.isDirectory()) {
      throw new Error(`path parent is not a directory: ${parts.slice(0, index + 1).join("/")}`)
    }
  }
  return false
}

function pathInsideRoot(rootAbs, target) {
  const abs = resolve(rootAbs, target)
  const rel = relative(rootAbs, abs)
  return rel && !rel.startsWith("..") && !isAbsolute(rel) && rel !== sep
}

export function prepareApply(root, plan, patches) {
  if (!plan || typeof plan !== "object" || plan.schema_version !== "1.0.0" || !Array.isArray(plan.operations)) {
    throw new Error("prepareApply requires a schema_version 1.0.0 BootstrapChangePlan with operations")
  }
  if (!Array.isArray(patches)) throw new Error("patches must be an array of reviewed add/merge records")

  const rootAbs = resolveRoot(root)
  const mutating = plan.operations.filter((operation) => MUTATING_KINDS.includes(operation.kind))
  const operationById = new Map(mutating.map((operation) => [operation.id, operation]))
  const patchByOperation = new Map()

  for (const patch of patches) {
    if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
      throw new Error("a patch record must be an object")
    }
    if (typeof patch.operation_id !== "string" || !patch.operation_id.trim()) {
      throw new Error("a patch record needs a non-empty operation_id")
    }
    const operation = operationById.get(patch.operation_id)
    if (!operation) throw new Error(`patch operation_id does not name a planned add/merge: ${patch.operation_id}`)
    if (patchByOperation.has(patch.operation_id)) {
      throw new Error(`duplicate patch for operation ${patch.operation_id}`)
    }
    if (patch.kind !== operation.kind) {
      throw new Error(`patch kind does not match plan operation ${operation.id}: ${String(patch.kind)}`)
    }
    const target = normalizeTarget(patch.target)
    const operationTarget = normalizeTarget(operation.target)
    if (target !== operationTarget) {
      throw new Error(`patch target does not match plan operation ${operation.id}: ${JSON.stringify(patch.target)}`)
    }
    if (operation.kind === "add") {
      if (typeof patch.content !== "string") throw new Error(`add patch ${patch.operation_id} needs string content`)
      patchByOperation.set(patch.operation_id, { kind: "add", target, content: patch.content })
    } else {
      if (typeof patch.append !== "string" || patch.append.length === 0) {
        throw new Error(`merge patch ${patch.operation_id} needs non-empty string append`)
      }
      patchByOperation.set(patch.operation_id, { kind: "merge", target, append: patch.append })
    }
  }

  const seenTargets = new Set()
  const operations = []
  const prerequisites = []
  for (const operation of mutating) {
    const target = normalizeTarget(operation.target)
    if (seenTargets.has(target)) throw new Error(`duplicate mutating target in plan: ${target}`)
    seenTargets.add(target)
    if (!pathInsideRoot(rootAbs, target)) throw new Error(`target escapes root: ${target}`)
    let symlink
    try {
      symlink = symlinkedParent(rootAbs, target)
    } catch (error) {
      throw new Error(error.message)
    }
    if (symlink) throw new Error(`symlink escape at target path: ${symlink}`)
    const patch = patchByOperation.get(operation.id)
    if (!patch) throw new Error(`missing reviewed patch for ${operation.kind} operation ${operation.id} (${target})`)
    if (patch.target !== target) throw new Error(`patch target does not match operation ${operation.id}`)

    const absolute = join(rootAbs, target)
    const exists = existsSync(absolute)
    const template = typeof operation.template === "string" ? operation.template : null
    let preimageDigest = null
    let postimageDigest
    let alreadyApplied = false
    let effect
    let storedPatch

    if (operation.kind === "add") {
      const content = Buffer.from(patch.content, "utf8")
      if (exists) {
        const stats = lstatSync(absolute)
        if (!stats.isFile()) throw new Error(`add target is not a regular file: ${target}`)
        const current = readFileSync(absolute)
        if (!current.equals(content)) throw new Error(`add target already exists with different content: ${target}`)
        preimageDigest = digestBuffer(current)
        postimageDigest = digestBuffer(current)
        alreadyApplied = true
        effect = "create"
      } else {
        preimageDigest = null
        postimageDigest = digestBuffer(content)
        effect = "create"
      }
      storedPatch = { kind: "add", content: patch.content, digest: digestText(patch.content) }
      prerequisites.push({
        operation_id: operation.id,
        kind: alreadyApplied ? "target-must-match-preimage" : "target-must-not-exist",
        target,
        digest: preimageDigest,
      })
    } else {
      if (!exists) throw new Error(`merge target does not exist: ${target}`)
      const stats = lstatSync(absolute)
      if (!stats.isFile()) throw new Error(`merge target is not a regular file: ${target}`)
      const current = readFileSync(absolute)
      const appended = Buffer.from(patch.append, "utf8")
      const atEnd = current.length >= appended.length && current.subarray(current.length - appended.length).equals(appended)
      preimageDigest = digestBuffer(current)
      if (atEnd) {
        postimageDigest = preimageDigest
        alreadyApplied = true
      } else {
        const newline = current.length > 0 && current[current.length - 1] !== 0x0a ? Buffer.from("\n") : Buffer.alloc(0)
        postimageDigest = digestBuffer(Buffer.concat([current, newline, appended]))
      }
      effect = "append"
      storedPatch = { kind: "merge", append: patch.append, digest: digestText(patch.append) }
      prerequisites.push({
        operation_id: operation.id,
        kind: "target-must-match-preimage",
        target,
        digest: preimageDigest,
      })
    }

    operations.push({
      operation_id: operation.id,
      kind: operation.kind,
      target,
      preimage_digest: preimageDigest,
      postimage_digest: postimageDigest,
      already_applied: alreadyApplied,
      effect,
      patch: storedPatch,
      template,
    })
  }

  for (const verification of Array.isArray(plan.verification) ? plan.verification : []) {
    prerequisites.push({
      operation_id: null,
      kind: "verification-command",
      command: typeof verification.command === "string" ? verification.command : null,
      purpose: typeof verification.purpose === "string" ? verification.purpose : null,
    })
  }

  const verification = (Array.isArray(plan.verification) ? plan.verification : []).map((item) => ({
    command: typeof item.command === "string" ? item.command : null,
    purpose: typeof item.purpose === "string" ? item.purpose : null,
  }))

  const prepared = {
    schema_version: APPLY_SCHEMA_VERSION,
    producer: { ...APPLIER },
    source_plan_schema: plan.schema_version,
    plan_digest: digestValue(plan),
    activity: typeof plan.activity === "string" ? plan.activity : null,
    scope: typeof plan.scope === "string" ? plan.scope : null,
    allowed_paths: [...new Set(operations.map((operation) => operation.target))].sort(),
    operations,
    external_effects: [],
    verification,
    prerequisites,
  }
  return { ...prepared, prepared_digest: preparedDigestOf(prepared) }
}

function approvalMeta(approval) {
  if (!approval || typeof approval !== "object" || Array.isArray(approval)) {
    return { authority: null, approved_by: null, scope: [] }
  }
  return {
    authority: typeof approval.authority === "string" ? approval.authority : null,
    approved_by: typeof approval.approved_by === "string" ? approval.approved_by : null,
    scope: Array.isArray(approval.scope) ? approval.scope.filter((item) => typeof item === "string") : [],
  }
}

function validateApproval(prepared, approval) {
  if (!approval || typeof approval !== "object" || Array.isArray(approval)) {
    return { ok: false, code: "approval_unauthorized", reason: "explicit caller-supplied approval is required" }
  }
  if (typeof approval.authority !== "string" || !ALLOWED_AUTHORITIES.includes(approval.authority)) {
    return {
      ok: false,
      code: "approval_unauthorized",
      reason: `approval authority must be one of ${ALLOWED_AUTHORITIES.join(", ")}; model/agent/assistant approval is refused`,
    }
  }
  if (typeof approval.approved_by !== "string" || !approval.approved_by.trim()) {
    return { ok: false, code: "approval_unauthorized", reason: "approval needs a non-empty approved_by" }
  }
  if (approval.schema_version !== APPROVAL_SCHEMA_VERSION) {
    return { ok: false, code: "approval_mismatch", reason: `approval schema_version must be ${APPROVAL_SCHEMA_VERSION}` }
  }
  if (approval.plan_digest !== prepared.plan_digest || approval.prepared_digest !== prepared.prepared_digest) {
    return { ok: false, code: "approval_mismatch", reason: "approval digests do not match this prepared plan" }
  }
  if (!Array.isArray(approval.scope) || approval.scope.some((item) => typeof item !== "string")) {
    return { ok: false, code: "approval_mismatch", reason: "approval scope must be an array of path strings" }
  }
  const sorted = [...approval.scope].sort()
  if (
    sorted.length !== prepared.allowed_paths.length ||
    new Set(sorted).size !== sorted.length ||
    sorted.some((item, index) => item !== prepared.allowed_paths[index])
  ) {
    return { ok: false, code: "approval_mismatch", reason: "approval scope must exactly match allowed_paths" }
  }
  return { ok: true }
}

function makeReceipt(prepared, approval, { status, reasonCode = null, reason = null, statuses = [], changed = [], rollback } = {}) {
  return {
    schema_version: RECEIPT_SCHEMA_VERSION,
    producer: { ...APPLIER },
    status,
    reason_code: reasonCode,
    reason,
    plan_digest: prepared.plan_digest,
    prepared_digest: prepared.prepared_digest,
    approval: approvalMeta(approval),
    operations: prepared.operations.map((operation, index) => ({
      operation_id: operation.operation_id,
      kind: operation.kind,
      target: operation.target,
      status: statuses[index] ?? "not_started",
      preimage_digest: operation.preimage_digest ?? null,
      postimage_digest: operation.postimage_digest,
    })),
    changed,
    verification: (prepared.verification ?? []).map((item) => ({ command: item.command, purpose: item.purpose })),
    rollback: rollback ?? { performed: false, removed: [], restored: [], directories_removed: [] },
    external_effects: [],
  }
}

function writeAtomic(targetAbs, buffer, token) {
  const dir = dirname(targetAbs)
  const safeToken = String(token).replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 40)
  const temp = join(dir, `.${basename(targetAbs)}.bootstrap-apply-${process.pid}-${safeToken}.tmp`)
  try {
    writeFileSync(temp, buffer, { flag: "wx" })
    renameSync(temp, targetAbs)
  } catch (error) {
    try {
      if (existsSync(temp)) unlinkSync(temp)
    } catch {
      // Best-effort temp cleanup; the failure below is the primary result.
    }
    throw error
  }
}

function ensureParentDirs(rootAbs, target, createdDirs) {
  const parts = target.split("/")
  let rel = ""
  for (let index = 0; index < parts.length - 1; index++) {
    rel = rel ? `${rel}/${parts[index]}` : parts[index]
    const absolute = join(rootAbs, rel)
    let stats
    try {
      stats = lstatSync(absolute)
    } catch (error) {
      if (error && error.code === "ENOENT") {
        mkdirSync(absolute)
        createdDirs.add(rel)
        continue
      }
      throw error
    }
    if (stats.isSymbolicLink()) {
      const symlink = new Error(`symlink escape at ${rel}`)
      symlink.code = "symlink_escape"
      throw symlink
    }
    if (!stats.isDirectory()) throw new Error(`path parent is not a directory: ${rel}`)
  }
}

function classifyRefusal(prepared, approval, code, reason) {
  const statuses = prepared.operations.map((operation) => (operation.already_applied ? "skipped" : "not_started"))
  // Preflight classification is filled by the caller when known; default refusal marks all not_started.
  return makeReceipt(prepared, approval, { status: "refused", reasonCode: code, reason, statuses })
}

export function applyBootstrapPlan(root, prepared, { approval, failAtOperationId } = {}) {
  if (
    !prepared ||
    typeof prepared !== "object" ||
    prepared.schema_version !== APPLY_SCHEMA_VERSION ||
    !Array.isArray(prepared.operations) ||
    !Array.isArray(prepared.allowed_paths)
  ) {
    throw new Error("applyBootstrapPlan requires a schema_version 1.0.0 BootstrapApplyPlan")
  }
  if (prepared.prepared_digest !== preparedDigestOf(prepared)) {
    return classifyRefusal(prepared, approval, "prepared_mismatch", "prepared plan digest does not match its contents")
  }
  const gate = validateApproval(prepared, approval)
  if (!gate.ok) return classifyRefusal(prepared, approval, gate.code, gate.reason)

  const rootAbs = resolveRoot(root)
  const allowed = new Set(prepared.allowed_paths)
  const statuses = []
  const pending = []
  let refusal = null
  for (let index = 0; index < prepared.operations.length; index++) {
    const operation = prepared.operations[index]
    let target
    try {
      target = normalizeTarget(operation.target)
    } catch (error) {
      refusal = { code: "path_escape", reason: error.message }
      break
    }
    if (target !== operation.target || !allowed.has(target) || !pathInsideRoot(rootAbs, target)) {
      refusal = { code: "out_of_scope", reason: `operation target is outside allowed_paths: ${operation.target}` }
      break
    }
    let symlink
    try {
      symlink = symlinkedParent(rootAbs, target)
    } catch (error) {
      refusal = { code: "path_escape", reason: error.message }
      break
    }
    if (symlink) {
      refusal = { code: "symlink_escape", reason: `symlink escape at ${symlink}` }
      break
    }
    const absolute = join(rootAbs, target)
    let exists = false
    let currentDigest = null
    try {
      const stats = lstatSync(absolute)
      if (stats.isSymbolicLink()) {
        refusal = { code: "symlink_escape", reason: `symlink escape at ${target}` }
        break
      }
      if (!stats.isFile()) {
        refusal = { code: "conflict", reason: `target is not a regular file: ${target}` }
        break
      }
      exists = true
      currentDigest = digestBuffer(readFileSync(absolute))
    } catch (error) {
      if (!error || error.code !== "ENOENT") throw error
    }
    if (exists && currentDigest === operation.postimage_digest) {
      statuses[index] = "skipped"
      continue
    }
    if (operation.kind === "add") {
      if (!exists && operation.preimage_digest === null) {
        statuses[index] = "pending"
        pending.push(index)
        continue
      }
      if (exists) {
        refusal = { code: "conflict", reason: `add target already exists with different content: ${target}` }
      } else {
        refusal = { code: "stale_preimage", reason: `add target disappeared after prepare: ${target}` }
      }
      break
    }
    if (!exists || currentDigest !== operation.preimage_digest) {
      refusal = { code: "stale_preimage", reason: `preimage changed for ${target}` }
      break
    }
    statuses[index] = "pending"
    pending.push(index)
  }

  if (refusal) {
    const finalStatuses = prepared.operations.map((operation, index) => {
      if (statuses[index] === "skipped") return "skipped"
      return "not_started"
    })
    return makeReceipt(prepared, approval, {
      status: "refused",
      reasonCode: refusal.code,
      reason: refusal.reason,
      statuses: finalStatuses,
    })
  }

  if (pending.length === 0) {
    return makeReceipt(prepared, approval, {
      status: "noop",
      statuses: prepared.operations.map(() => "skipped"),
      changed: [],
    })
  }

  const applied = []
  const backups = new Map()
  const createdDirs = new Set()
  const changed = []
  let activeIndex = null
  try {
    for (const index of pending) {
      activeIndex = index
      const operation = prepared.operations[index]
      const target = operation.target
      if (failAtOperationId !== undefined && failAtOperationId === operation.operation_id) {
        throw new Error(`simulated failure at ${operation.operation_id}`)
      }
      const absolute = join(rootAbs, target)
      if (symlinkedParent(rootAbs, target)) {
        const symlink = new Error(`symlink escape at ${target}`)
        symlink.code = "symlink_escape"
        throw symlink
      }
      let exists = false
      let current = null
      let currentDigest = null
      try {
        const stats = lstatSync(absolute)
        if (stats.isSymbolicLink()) {
          const symlink = new Error(`symlink escape at ${target}`)
          symlink.code = "symlink_escape"
          throw symlink
        }
        if (!stats.isFile()) throw new Error(`target is not a regular file: ${target}`)
        exists = true
        current = readFileSync(absolute)
        currentDigest = digestBuffer(current)
      } catch (error) {
        if (!error || error.code !== "ENOENT") throw error
      }
      if (exists && currentDigest === operation.postimage_digest) {
        statuses[index] = "skipped"
        continue
      }
      if (operation.kind === "add") {
        if (exists) throw new Error(`add target already exists with different content: ${target}`)
        backups.set(operation.operation_id, { kind: "add", target, preimage: null })
        ensureParentDirs(rootAbs, target, createdDirs)
        writeAtomic(absolute, Buffer.from(operation.patch.content, "utf8"), operation.operation_id)
      } else {
        if (!exists || currentDigest !== operation.preimage_digest) {
          throw new Error(`preimage changed for ${target}`)
        }
        const newline = current.length > 0 && current[current.length - 1] !== 0x0a ? Buffer.from("\n") : Buffer.alloc(0)
        const result = Buffer.concat([current, newline, Buffer.from(operation.patch.append, "utf8")])
        if (digestBuffer(result) !== operation.postimage_digest) {
          throw new Error(`merge result does not match postimage digest for ${target}`)
        }
        backups.set(operation.operation_id, { kind: "merge", target, preimage: current })
        writeAtomic(absolute, result, operation.operation_id)
      }
      statuses[index] = "applied"
      applied.push(index)
      changed.push(target)
      activeIndex = null
    }

    for (let index = 0; index < prepared.operations.length; index++) {
      if (!["applied", "skipped"].includes(statuses[index])) continue
      const operation = prepared.operations[index]
      const digest = digestBuffer(readFileSync(join(rootAbs, operation.target)))
      if (digest !== operation.postimage_digest) {
        throw new Error(`postflight digest mismatch for ${operation.target}`)
      }
    }
    return makeReceipt(prepared, approval, {
      status: "applied",
      statuses,
      changed,
    })
  } catch (error) {
    const failedIndex = activeIndex
    const restored = []
    const removed = []
    for (const index of [...applied].reverse()) {
      const operation = prepared.operations[index]
      const backup = backups.get(operation.operation_id)
      const absolute = join(rootAbs, operation.target)
      if (!backup) continue
      let rolledBack = false
      if (backup.preimage === null) {
        try {
          if (existsSync(absolute)) unlinkSync(absolute)
          rolledBack = true
        } catch {
          // Best-effort rollback under an already failing filesystem.
        }
        if (rolledBack) removed.push(operation.target)
      } else {
        try {
          writeAtomic(absolute, backup.preimage, `rollback-${operation.operation_id}`)
          rolledBack = true
        } catch {
          // Best-effort rollback under an already failing filesystem.
        }
        if (rolledBack) restored.push(operation.target)
      }
    }
    const directoriesRemoved = []
    for (const rel of [...createdDirs].sort((a, b) => b.split("/").length - a.split("/").length || (a < b ? 1 : -1))) {
      try {
        rmdirSync(join(rootAbs, rel))
        directoriesRemoved.push(rel)
      } catch {
        // Non-empty or already removed directories stay as observed.
      }
    }
    const finalStatuses = prepared.operations.map((operation, index) => {
      if (statuses[index] === "skipped") return "skipped"
      if (index === failedIndex) return "failed"
      if (applied.includes(index)) return "rolled_back"
      if (statuses[index] === "pending") return "not_started"
      return statuses[index] ?? "not_started"
    })
    return makeReceipt(prepared, approval, {
      status: "rolled_back",
      reasonCode: "partial_failure",
      reason: error.message,
      statuses: finalStatuses,
      changed: [],
      rollback: { performed: true, removed, restored, directories_removed: directoriesRemoved },
    })
  }
}

export function renderApplyReceipt(receipt) {
  if (!receipt || receipt.schema_version !== RECEIPT_SCHEMA_VERSION || !Array.isArray(receipt.operations)) {
    throw new Error("renderApplyReceipt requires a versioned apply receipt")
  }
  const lines = [
    `Apply receipt v${receipt.schema_version} — ${receipt.status}${receipt.reason_code ? ` (${receipt.reason_code})` : ""}${receipt.reason ? `: ${receipt.reason}` : ""}`,
    `Plan: ${receipt.plan_digest}`,
    `Prepared: ${receipt.prepared_digest}`,
    `Approval: authority=${receipt.approval.authority ?? "(none)"} approved_by=${receipt.approval.approved_by ?? "(none)"} scope=${receipt.approval.scope.join(",") || "(none)"}`,
    "Operations:",
  ]
  if (receipt.operations.length === 0) lines.push("- none")
  for (const operation of receipt.operations) {
    lines.push(`- ${operation.operation_id} ${operation.kind} ${operation.target}: ${operation.status}`)
  }
  lines.push(`Changed: ${receipt.changed.join(", ") || "(none)"}`)
  lines.push("Verification:")
  if (receipt.verification.length === 0) lines.push("- none")
  for (const item of receipt.verification) lines.push(`- ${item.command} — ${item.purpose}`)
  lines.push(
    `Rollback: performed=${receipt.rollback.performed} removed=${receipt.rollback.removed.join(",") || "(none)"} restored=${receipt.rollback.restored.join(",") || "(none)"} directories_removed=${receipt.rollback.directories_removed.join(",") || "(none)"}`,
  )
  lines.push("External effects: none")
  return `${lines.join("\n")}\n`
}
