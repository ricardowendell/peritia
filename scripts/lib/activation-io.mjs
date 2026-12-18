// activation-io.mjs — explicit effect adapter for authorized project-local
// activation apply and rollback (SPEC-0176).
//
// Reads the project profile, skills index, observed project-local native host
// roots and prior receipt/backup, calls the pure `src/capabilities/profiles/
// activation.ts` model, then performs only bounded project-local effects:
// atomic preimage backup before mutation, atomic symlink create/replace via
// temp+rename inside the exact host root, atomic apply/rollback receipt, and
// observed failure compensation: compensation touches only matching produced
// state, actual per-target state is observed via lstat/readlink, and verified
// restoration is claimed only when every touched target is verified (otherwise
// recovery-required). Path containment uses lstat/realpath; symlinked state or
// host-root escapes, unmanaged targets, global/personal roots and paths outside
// the project are refused. No shell, model, network, durable journal, fsync
// durability, locking or automatic retry.

import { createHash } from "node:crypto"
import {
  closeSync,
  constants as fsConstants,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  realpathSync,
  renameSync,
  statSync,
  symlinkSync,
  unlinkSync,
  writeSync,
} from "node:fs"
import { basename, dirname, join, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import {
  HOST_DEFINITIONS,
  PROFILE_PATH,
  sortDiagnostics,
} from "../../src/capabilities/profiles/model.ts"
import {
  ACTIVATION_BACKUP_PATH,
  ACTIVATION_RECEIPT_PATH,
  buildFailedActivationReceipt,
  classifyActivationRecovery,
  evaluateActivationApply,
  isSafeActivationSource,
  isSafeNativeTarget,
  isSafeRelativeActivationTarget,
  managedTargetsFromPrior,
  observationMatchesPreimage,
  planActivationRollback,
  parseActivationBackup,
  parseActivationReceipt,
  recoveryExpectedFromPreimage,
  rollbackTargetsFromState,
} from "../../src/capabilities/profiles/activation.ts"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(HERE, "..", "..")

export class ActivationInputError extends Error {}

function isWithin(parent, child) {
  if (child === parent) return true
  const prefix = parent.endsWith(sep) ? parent : `${parent}${sep}`
  return child.startsWith(prefix)
}

function diagnostic(code, message, subject = null) {
  return { code, severity: "error", message, subject }
}

function lstatOrNull(path) {
  try {
    return lstatSync(path)
  } catch (error) {
    if (error?.code === "ENOENT") return null
    throw error
  }
}

function resolveProject(project) {
  const projectRoot = resolve(project ?? process.cwd())
  let stat
  try {
    stat = statSync(projectRoot)
  } catch (error) {
    throw new ActivationInputError(
      `cannot read project directory ${projectRoot}: ${error?.code ?? error?.message ?? error}`,
    )
  }
  if (!stat.isDirectory()) {
    throw new ActivationInputError(`cannot read project directory ${projectRoot}: not a directory`)
  }
  const projectCanonical = realpathSync(projectRoot)
  return { projectRoot, projectCanonical }
}

function inspectDirectoryChain(projectRoot, projectCanonical, segments, { create = false } = {}) {
  let current = projectRoot
  let exists = true
  const created = []
  for (const segment of segments) {
    current = join(current, segment)
    let stat = lstatOrNull(current)
    if (stat === null) {
      exists = false
      if (!create) continue
      try {
        mkdirSync(current)
        created.push(current)
      } catch (error) {
        return {
          ok: false,
          exists: false,
          path: current,
          reason: `cannot create directory ${current}: ${error?.code ?? error?.message ?? error}`,
          created,
        }
      }
      stat = lstatOrNull(current)
    }
    if (stat === null) {
      return { ok: false, exists: false, path: current, reason: `${current} was not created`, created }
    }
    if (stat.isSymbolicLink()) {
      return {
        ok: false,
        exists: true,
        path: current,
        reason: `${current} is a symlink; refusing to follow it`,
        created,
      }
    }
    if (!stat.isDirectory()) {
      return {
        ok: false,
        exists: true,
        path: current,
        reason: `${current} is not a directory`,
        created,
      }
    }
    let real
    try {
      real = realpathSync(current)
    } catch (error) {
      return {
        ok: false,
        exists: true,
        path: current,
        reason: `cannot resolve ${current}: ${error?.code ?? error?.message ?? error}`,
        created,
      }
    }
    if (!isWithin(projectCanonical, real)) {
      return {
        ok: false,
        exists: true,
        path: current,
        reason: `${current} resolves outside the project root`,
        created,
      }
    }
  }
  return { ok: true, exists, path: current, reason: null, created }
}

function readJsonFile(path, label) {
  let text
  try {
    text = readFileSync(path, "utf8")
  } catch (error) {
    throw new ActivationInputError(
      `cannot read ${label} ${path}: ${error?.code ?? error?.message ?? error}`,
    )
  }
  try {
    return JSON.parse(text)
  } catch (error) {
    throw new ActivationInputError(`cannot parse ${label} ${path}: ${error?.message ?? error}`)
  }
}

function readSkillsIndex(path) {
  const raw = readJsonFile(path, "skills index")
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    throw new ActivationInputError(`skills index ${path} must be a JSON object`)
  }
  const scopes = raw.scopes
  if (scopes === undefined) return { capabilities: {}, ids: [] }
  if (scopes === null || typeof scopes !== "object" || Array.isArray(scopes)) {
    throw new ActivationInputError(`skills index ${path} scopes must be an object`)
  }
  const capabilities = {}
  const ids = new Set()
  for (const name of Object.keys(scopes).sort()) {
    const scope = scopes[name]
    const list =
      scope && typeof scope === "object" && Array.isArray(scope.skills)
        ? scope.skills
            .filter((item) => typeof item === "string" && item.trim())
            .map((item) => item.trim())
        : []
    capabilities[name] = [...new Set(list)].sort()
    for (const id of capabilities[name]) ids.add(id)
  }
  return { capabilities, ids: [...ids].sort() }
}

function skillDigest(dir) {
  const hash = createHash("sha256")
  const files = []
  const walk = (current, rel) => {
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const abs = join(current, entry.name)
      const relPath = rel ? `${rel}/${entry.name}` : entry.name
      if (entry.isDirectory()) walk(abs, relPath)
      else if (entry.isFile()) files.push([relPath, abs])
    }
  }
  walk(dir, "")
  for (const [relPath, abs] of files) {
    hash.update(relPath)
    hash.update("\0")
    hash.update(readFileSync(abs))
    hash.update("\0")
  }
  return `sha256:${hash.digest("hex")}`
}

function readPackageVersion(repoRoot) {
  try {
    const pkg = JSON.parse(readFileSync(join(repoRoot, "package.json"), "utf8"))
    return typeof pkg?.version === "string" && pkg.version.length > 0 ? pkg.version : null
  } catch {
    return null
  }
}

export function resolveCreatedAt(value) {
  if (value === undefined || value === null) return new Date().toISOString()
  if (typeof value !== "string" || value.length === 0) {
    throw new ActivationInputError("invalid --created-at timestamp: expected an ISO-8601 timestamp")
  }
  const pattern =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/
  if (!pattern.test(value) || !Number.isFinite(Date.parse(value))) {
    throw new ActivationInputError(
      `invalid --created-at timestamp "${value}": expected an ISO-8601 timestamp`,
    )
  }
  return value
}

function statePaths(projectRoot) {
  return {
    backupPath: join(projectRoot, ACTIVATION_BACKUP_PATH),
    receiptPath: join(projectRoot, ACTIVATION_RECEIPT_PATH),
  }
}

function readPriorState(projectRoot, projectCanonical) {
  const paths = statePaths(projectRoot)
  const parent = inspectDirectoryChain(projectRoot, projectCanonical, [".peritia"], { create: false })
  if (!parent.ok) {
    return {
      unsafe: parent.reason,
      receipt: null,
      backup: null,
      receiptExists: false,
      backupExists: false,
      stateDirExists: false,
      ...paths,
    }
  }
  if (!parent.exists) {
    return {
      unsafe: null,
      receipt: null,
      backup: null,
      receiptExists: false,
      backupExists: false,
      stateDirExists: false,
      ...paths,
    }
  }
  const activation = inspectDirectoryChain(projectRoot, projectCanonical, [".peritia", "activation"], {
    create: false,
  })
  if (!activation.ok) {
    return {
      unsafe: activation.reason,
      receipt: null,
      backup: null,
      receiptExists: false,
      backupExists: false,
      stateDirExists: false,
      ...paths,
    }
  }
  if (!activation.exists) {
    return {
      unsafe: null,
      receipt: null,
      backup: null,
      receiptExists: false,
      backupExists: false,
      stateDirExists: false,
      ...paths,
    }
  }
  const readStateFile = (file, label) => {
    const stat = lstatOrNull(file)
    if (stat === null) return { exists: false, value: null, unsafe: null }
    if (stat.isSymbolicLink()) {
      return { exists: true, value: null, unsafe: `${label} ${file} is a symlink; refusing to follow it` }
    }
    if (!stat.isFile()) {
      return { exists: true, value: null, unsafe: `${label} ${file} is not a regular file` }
    }
    let real
    try {
      real = realpathSync(file)
    } catch (error) {
      return {
        exists: true,
        value: null,
        unsafe: `cannot resolve ${label} ${file}: ${error?.code ?? error?.message ?? error}`,
      }
    }
    if (!isWithin(projectCanonical, real)) {
      return { exists: true, value: null, unsafe: `${label} ${file} resolves outside the project root` }
    }
    return { exists: true, value: readJsonFile(file, label), unsafe: null }
  }
  const receipt = readStateFile(paths.receiptPath, "activation receipt")
  if (receipt.unsafe) {
    return {
      unsafe: receipt.unsafe,
      receipt: null,
      backup: null,
      receiptExists: receipt.exists,
      backupExists: false,
      stateDirExists: true,
      ...paths,
    }
  }
  const backup = readStateFile(paths.backupPath, "activation backup")
  if (backup.unsafe) {
    return {
      unsafe: backup.unsafe,
      receipt: receipt.value,
      backup: null,
      receiptExists: receipt.exists,
      backupExists: backup.exists,
      stateDirExists: true,
      ...paths,
    }
  }
  if (receipt.exists) {
    const parsed = parseActivationReceipt(receipt.value)
    if (!parsed.value) {
      throw new ActivationInputError(
        `malformed activation receipt ${paths.receiptPath}: ${parsed.diagnostics
          .map((item) => item.message)
          .join("; ")}`,
      )
    }
  }
  if (backup.exists) {
    const parsed = parseActivationBackup(backup.value)
    if (!parsed.value) {
      throw new ActivationInputError(
        `malformed activation backup ${paths.backupPath}: ${parsed.diagnostics
          .map((item) => item.message)
          .join("; ")}`,
      )
    }
  }
  return {
    unsafe: null,
    receipt: receipt.value,
    backup: backup.value,
    receiptExists: receipt.exists,
    backupExists: backup.exists,
    stateDirExists: true,
    ...paths,
  }
}

function ensureStateDirectory(projectRoot, projectCanonical, hooks) {
  const result = inspectDirectoryChain(projectRoot, projectCanonical, [".peritia", "activation"], {
    create: true,
  })
  if (!result.ok) throw new Error(result.reason)
  return result.path
}

function nextTempPath(finalPath) {
  for (let attempt = 0; attempt < 1000; attempt += 1) {
    globalTempCounter += 1
    const candidate = `${finalPath}.tmp-${process.pid}-${globalTempCounter}`
    if (lstatOrNull(candidate) === null) return candidate
  }
  throw new Error(`cannot allocate a non-colliding temp path for ${finalPath}`)
}

let globalTempCounter = 0

function writeStateFileAtomic(projectRoot, projectCanonical, relativePath, value, hooks, kind) {
  const dirSegments = dirname(relativePath).split("/")
  const dirResult = inspectDirectoryChain(projectRoot, projectCanonical, dirSegments, { create: true })
  if (!dirResult.ok) throw new Error(dirResult.reason)
  const finalPath = join(projectRoot, relativePath)
  const existing = lstatOrNull(finalPath)
  if (existing) {
    if (existing.isSymbolicLink()) {
      throw new Error(`${finalPath} is a symlink; refusing to replace it`)
    }
    if (!existing.isFile()) throw new Error(`${finalPath} is not a regular file`)
  }
  hooks?.beforeWrite?.({ kind, path: relativePath, value })
  const content = `${JSON.stringify(value, null, 2)}\n`
  let tempPath = null
  let fd = null
  for (let attempt = 0; attempt < 1000; attempt += 1) {
    tempPath = nextTempPath(finalPath)
    try {
      fd = openSync(
        tempPath,
        fsConstants.O_WRONLY |
          fsConstants.O_CREAT |
          fsConstants.O_EXCL |
          fsConstants.O_NOFOLLOW,
        0o644,
      )
      break
    } catch (error) {
      fd = null
      if (error?.code === "EEXIST") continue
      throw error
    }
  }
  if (fd === null || tempPath === null) {
    throw new Error(`cannot create a temp file for ${finalPath}`)
  }
  try {
    writeSync(fd, content)
  } catch (error) {
    try {
      closeSync(fd)
    } catch {}
    fd = null
    try {
      const tempStat = lstatOrNull(tempPath)
      if (tempStat && (tempStat.isSymbolicLink() || tempStat.isFile())) unlinkSync(tempPath)
    } catch {}
    throw error
  } finally {
    if (fd !== null) closeSync(fd)
  }
  try {
    renameSync(tempPath, finalPath)
  } catch (error) {
    try {
      const tempStat = lstatOrNull(tempPath)
      if (tempStat && (tempStat.isSymbolicLink() || tempStat.isFile())) unlinkSync(tempPath)
    } catch {}
    throw error
  }
  return finalPath
}

function observeTarget(projectRoot, projectCanonical, relTarget, expectedSkillId, managedTargets) {
  const definition = HOST_DEFINITIONS.find((item) => relTarget.startsWith(`${item.root}/`))
  if (!definition) return { kind: "unknown", reason: "target is not in a project-local native host root" }
  const chain = inspectDirectoryChain(projectRoot, projectCanonical, definition.root.split("/"), {
    create: false,
  })
  if (!chain.ok) return { kind: "unknown", reason: chain.reason }
  if (!chain.exists) return { kind: "missing" }
  const abs = join(projectRoot, relTarget)
  try {
    const stat = lstatSync(abs)
    if (stat.isSymbolicLink()) {
      let link = null
      try {
        link = readlinkSync(abs)
      } catch {
        link = null
      }
      let resolvedPath = null
      let exists = false
      let isSkillDirectory = false
      if (link !== null) {
        resolvedPath = resolve(dirname(abs), link)
        exists = existsSync(resolvedPath)
        if (exists) {
          try {
            isSkillDirectory =
              statSync(resolvedPath).isDirectory() &&
              existsSync(join(resolvedPath, "SKILL.md"))
          } catch {
            isSkillDirectory = false
          }
        }
      }
      return {
        kind: "symlink",
        target: link,
        skillId: isSkillDirectory && resolvedPath ? basename(resolvedPath) : null,
        managed: managedTargets.has(relTarget),
        dangling: !exists,
      }
    }
    if (stat.isDirectory()) {
      return {
        kind: "directory",
        skillId: existsSync(join(abs, "SKILL.md")) ? expectedSkillId : null,
        unmanaged: true,
      }
    }
    if (stat.isFile()) {
      return { kind: "file", unmanaged: true }
    }
    return { kind: "unknown", reason: "unsupported filesystem entry type" }
  } catch (error) {
    if (error?.code === "ENOENT") return { kind: "missing" }
    return { kind: "unknown", reason: String(error?.code ?? "unreadable target") }
  }
}

function observeRecoveryTarget(projectRoot, projectCanonical, relTarget) {
  const definition = HOST_DEFINITIONS.find((item) => relTarget.startsWith(`${item.root}/`))
  if (!definition) {
    return { kind: "unreadable", error: "target is not in a project-local native host root" }
  }
  const chain = inspectDirectoryChain(projectRoot, projectCanonical, definition.root.split("/"), {
    create: false,
  })
  if (!chain.ok) return { kind: "unreadable", error: chain.reason }
  if (!chain.exists) return { kind: "absent" }
  const abs = join(projectRoot, relTarget)
  let stat
  try {
    stat = lstatSync(abs)
  } catch (error) {
    if (error?.code === "ENOENT") return { kind: "absent" }
    return { kind: "unreadable", error: `${error?.code ?? error?.message ?? error}` }
  }
  if (stat.isSymbolicLink()) {
    try {
      return { kind: "symlink", target: readlinkSync(abs) }
    } catch (error) {
      return { kind: "unreadable", error: `${error?.code ?? error?.message ?? error}` }
    }
  }
  if (stat.isFile()) return { kind: "file" }
  if (stat.isDirectory()) return { kind: "directory" }
  return { kind: "other" }
}

function sortedErrors(errors) {
  return [...errors.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .map(([target, message]) => `${target}: ${message}`)
}

function loadProjectFacts(options, projectInfo, priorState) {
  const { projectRoot, projectCanonical } = projectInfo
  const profilePath = resolve(options.profile ?? join(projectRoot, PROFILE_PATH))
  const profileData = readJsonFile(profilePath, "profile")
  const skillsDir = resolve(options.skills ?? join(REPO_ROOT, "skills"))
  const indexPath = resolve(options.skillsIndex ?? join(REPO_ROOT, "skills.index.json"))
  const index = readSkillsIndex(indexPath)
  if (!existsSync(skillsDir) || !statSync(skillsDir).isDirectory()) {
    throw new ActivationInputError(`cannot read skills directory ${skillsDir}`)
  }
  const packageVersion = readPackageVersion(REPO_ROOT)
  const skills = index.ids.map((id) => {
    const dir = join(skillsDir, id)
    const present = existsSync(join(dir, "SKILL.md"))
    return {
      id,
      path: present ? dir : null,
      version: null,
      digest: present ? skillDigest(dir) : null,
      dependencies: [],
    }
  })
  const identity = {}
  for (const meta of skills) {
    identity[meta.id] = { version: packageVersion, digest: meta.digest }
  }
  const managedTargets = new Set(managedTargetsFromPrior(priorState.receipt, priorState.backup))
  const observed = { targets: {} }
  for (const meta of skills) {
    for (const definition of HOST_DEFINITIONS) {
      const relTarget = `${definition.root}/${meta.id}`
      observed.targets[relTarget] = observeTarget(
        projectRoot,
        projectCanonical,
        relTarget,
        meta.id,
        managedTargets,
      )
    }
  }
  return {
    projectRoot,
    projectCanonical,
    profilePath,
    skillsDir,
    indexPath,
    facts: {
      profile: profileData,
      skills,
      capabilities: index.capabilities,
      identity,
      observed,
      hosts: null,
    },
  }
}

export function readActivationObservation(options = {}) {
  const projectInfo = resolveProject(options.project)
  const priorState = readPriorState(projectInfo.projectRoot, projectInfo.projectCanonical)
  if (priorState.unsafe) {
    return {
      projectRoot: projectInfo.projectRoot,
      projectCanonical: projectInfo.projectCanonical,
      profilePath: resolve(options.profile ?? join(projectInfo.projectRoot, PROFILE_PATH)),
      skillsDir: null,
      indexPath: null,
      facts: null,
      priorState,
    }
  }
  const loaded = loadProjectFacts(options, projectInfo, priorState)
  return {
    projectRoot: projectInfo.projectRoot,
    projectCanonical: projectInfo.projectCanonical,
    profilePath: loaded.profilePath,
    skillsDir: loaded.skillsDir,
    indexPath: loaded.indexPath,
    facts: loaded.facts,
    priorState,
  }
}

function receiptLikeOperationsFromPlan(operations) {
  return operations.map((operation) => {
    let outcome = "failed"
    if (operation.action === "create-link") outcome = "created"
    else if (operation.action === "replace-managed") outcome = "replaced"
    else if (operation.action === "skip") outcome = "skipped"
    else if (operation.action === "preserve") outcome = "preserved"
    return {
      action: operation.action,
      outcome,
      host: operation.host,
      skillId: operation.skillId,
      target: operation.target,
      source: operation.source,
      reason: operation.reason,
    }
  })
}

function summaryOf(operations) {
  const summary = { created: 0, replaced: 0, skipped: 0, preserved: 0 }
  for (const operation of operations) {
    if (operation.outcome === "created") summary.created += 1
    else if (operation.outcome === "replaced") summary.replaced += 1
    else if (operation.outcome === "skipped") summary.skipped += 1
    else if (operation.outcome === "preserved") summary.preserved += 1
  }
  return summary
}

function emptySummary() {
  return { created: 0, replaced: 0, skipped: 0, preserved: 0 }
}

function buildApplyResult({
  status,
  projectRoot,
  profilePath,
  requestedPlanDigest,
  yes,
  decision,
  receipt = null,
  backupDigest = null,
  diagnostics = [],
  recovery = null,
  message,
  operations,
  summary,
}) {
  const ok = status === "applied" || status === "noop"
  const ops =
    operations ??
    (status === "refused" || status === "failed"
      ? []
      : receipt
        ? receipt.operations
        : decision
          ? receiptLikeOperationsFromPlan(decision.operations)
          : [])
  const sum =
    summary ??
    (status === "refused" || status === "failed"
      ? emptySummary()
      : receipt
        ? receipt.summary
        : summaryOf(ops))
  return {
    command: "activation apply",
    status,
    ok,
    project: projectRoot,
    profile: profilePath,
    planDigest: requestedPlanDigest ?? decision?.resolutionDigest ?? null,
    computedPlanDigest: decision?.resolutionDigest ?? null,
    approval: { planDigest: requestedPlanDigest ?? null, yes: Boolean(yes) },
    backupPath: ACTIVATION_BACKUP_PATH,
    receiptPath: ACTIVATION_RECEIPT_PATH,
    backupDigest: receipt?.backupDigest ?? backupDigest ?? null,
    receiptDigest: receipt?.digest ?? null,
    postimageDigest: receipt?.postimageDigest ?? null,
    operations: ops,
    summary: sum,
    diagnostics: sortDiagnostics(diagnostics),
    ...(recovery ? { recovery } : {}),
    message,
  }
}

function buildRollbackResult({
  status,
  projectRoot,
  profilePath,
  receipt = null,
  backup = null,
  operations = [],
  diagnostics = [],
  recovery = null,
  message,
}) {
  const ok = status === "rolled_back" || status === "noop"
  const ops = status === "refused" || status === "failed" ? [] : operations
  return {
    command: "activation rollback",
    status,
    ok,
    project: projectRoot,
    profile: profilePath,
    planDigest: receipt?.planDigest ?? null,
    computedPlanDigest: null,
    approval: receipt?.approval ?? null,
    backupPath: ACTIVATION_BACKUP_PATH,
    receiptPath: ACTIVATION_RECEIPT_PATH,
    backupDigest: receipt?.backupDigest ?? backup?.digest ?? null,
    receiptDigest: receipt?.digest ?? null,
    postimageDigest: receipt?.postimageDigest ?? null,
    rollbackPostimageDigest: receipt?.rollback?.postimageDigest ?? null,
    operations: ops,
    summary: receipt?.summary ?? null,
    diagnostics: sortDiagnostics(diagnostics),
    ...(recovery ? { recovery } : {}),
    message,
  }
}

function atomicSymlinkWrite(targetAbs, linkTarget) {
  let tempPath = null
  for (let attempt = 0; attempt < 1000; attempt += 1) {
    const candidate = nextTempPath(targetAbs)
    try {
      // symlinkSync is exclusive: fail EEXIST rather than overwriting or
      // deleting a pre-existing unmanaged temp-collision entry.
      symlinkSync(linkTarget, candidate)
      tempPath = candidate
      break
    } catch (error) {
      if (error?.code === "EEXIST") continue
      throw error
    }
  }
  if (tempPath === null) {
    throw new Error(`cannot allocate a non-colliding temp symlink for ${targetAbs}`)
  }
  try {
    renameSync(tempPath, targetAbs)
  } catch (error) {
    try {
      // Only the temp symlink this call created is removed; pre-existing
      // collision entries were never touched.
      const tempStat = lstatSync(tempPath)
      if (tempStat.isSymbolicLink() || tempStat.isFile()) unlinkSync(tempPath)
    } catch {}
    throw error
  }
}

function removeSymlinkIfTarget(targetAbs, expectedLink) {
  const stat = lstatOrNull(targetAbs)
  if (!stat) return false
  if (!stat.isSymbolicLink()) return false
  const link = readlinkSync(targetAbs)
  if (link !== expectedLink) return false
  unlinkSync(targetAbs)
  return true
}

function compensateAppliedEntry(entry, hooks) {
  hooks?.beforeCompensation?.({ action: entry.action, target: entry.target })
  const stat = lstatOrNull(entry.targetAbs)
  if (entry.action === "create-link") {
    if (!stat || !stat.isSymbolicLink()) return
    const link = readlinkSync(entry.targetAbs)
    if (link !== entry.source) return
    unlinkSync(entry.targetAbs)
    return
  }
  if (
    !entry.preimage ||
    entry.preimage.kind !== "symlink" ||
    typeof entry.preimage.target !== "string"
  ) {
    throw new Error(`target ${entry.target} has no restorable symlink preimage`)
  }
  if (!stat || !stat.isSymbolicLink()) return
  const link = readlinkSync(entry.targetAbs)
  if (link === entry.preimage.target) return
  if (link !== entry.source) return
  atomicSymlinkWrite(entry.targetAbs, entry.preimage.target)
}

function compensateRollbackEntry(entry, projectRoot, hooks) {
  hooks?.beforeCompensation?.({ action: entry.action, target: entry.target })
  const targetAbs = join(projectRoot, entry.target)
  const stat = lstatOrNull(targetAbs)
  if (entry.action === "create-link") {
    if (stat !== null) return
    atomicSymlinkWrite(targetAbs, entry.source)
    return
  }
  if (
    !entry.preimage ||
    entry.preimage.kind !== "symlink" ||
    typeof entry.preimage.target !== "string"
  ) {
    throw new Error(`target ${entry.target} has no restorable rollback preimage`)
  }
  if (!stat || !stat.isSymbolicLink()) return
  const link = readlinkSync(targetAbs)
  if (link === entry.source) return
  if (link !== entry.preimage.target) return
  atomicSymlinkWrite(targetAbs, entry.source)
}

export async function runActivationApply(options, { hooks } = {}) {
  const createdAt = resolveCreatedAt(options.createdAt)
  const observation = readActivationObservation(options)
  const { projectRoot, projectCanonical, profilePath, priorState } = observation

  if (priorState.unsafe) {
    return buildApplyResult({
      status: "refused",
      projectRoot,
      profilePath,
      requestedPlanDigest: options.planDigest ?? null,
      yes: options.yes,
      decision: null,
      diagnostics: [diagnostic("state-path-unsafe", priorState.unsafe, null)],
      message: "refused unsafe activation state path",
    })
  }

  const loaded = { profilePath, facts: observation.facts }
  const decision = evaluateActivationApply({
    facts: loaded.facts,
    approval: { planDigest: options.planDigest ?? null, yes: options.yes === true },
    createdAt,
    prior: { receipt: priorState.receipt, backup: priorState.backup },
  })

  if (decision.decision === "refused") {
    return buildApplyResult({
      status: "refused",
      projectRoot,
      profilePath: loaded.profilePath,
      requestedPlanDigest: options.planDigest ?? null,
      yes: options.yes,
      decision,
      existing: null,
      diagnostics: decision.diagnostics,
      message: "refused: approval or plan validation failed; no files were changed",
    })
  }

  if (decision.decision === "noop") {
    return buildApplyResult({
      status: "noop",
      projectRoot,
      profilePath: loaded.profilePath,
      requestedPlanDigest: options.planDigest ?? null,
      yes: options.yes,
      decision,
      receipt: decision.idempotent ? decision.existingReceipt : null,
      diagnostics: decision.diagnostics,
      message:
        decision.noopReason === "idempotent"
          ? "already applied with matching postimage; no changes"
          : "plan contains only skip/preserve operations; no changes",
    })
  }

  const transaction = decision.transaction
  const touched = transaction.touched
  const preflightDiagnostics = []

  for (const entry of touched) {
    if (!isSafeNativeTarget(entry.target, entry.host, entry.skillId)) {
      preflightDiagnostics.push(
        diagnostic(
          "target-unsafe",
          `target ${entry.target} is not an exact project-local native host root path`,
          entry.target,
        ),
      )
      continue
    }
    if (!isSafeActivationSource(entry.source)) {
      preflightDiagnostics.push(
        diagnostic("source-unreadable", `source for ${entry.target} is unreadable`, entry.target),
      )
      continue
    }
    try {
      const sourceStat = statSync(entry.source)
      if (!sourceStat.isDirectory() || !existsSync(join(entry.source, "SKILL.md"))) {
        preflightDiagnostics.push(
          diagnostic("source-unreadable", `source for ${entry.target} is not a skill directory`, entry.target),
        )
      }
    } catch (error) {
      preflightDiagnostics.push(
        diagnostic(
          "source-unreadable",
          `source for ${entry.target} is unreadable: ${error?.code ?? error?.message ?? error}`,
          entry.target,
        ),
      )
    }
    const definition = HOST_DEFINITIONS.find((item) => item.host === entry.host)
    if (!definition) {
      preflightDiagnostics.push(
        diagnostic("host-root-unsafe", `host ${entry.host} has no defined native root`, entry.target),
      )
      continue
    }
    const chain = inspectDirectoryChain(projectRoot, projectCanonical, definition.root.split("/"), {
      create: false,
    })
    if (!chain.ok) {
      preflightDiagnostics.push(
        diagnostic("host-root-unsafe", chain.reason, definition.root),
      )
      continue
    }
  }

  const managedTargets = new Set(
    managedTargetsFromPrior(priorState.receipt, priorState.backup),
  )
  for (const entry of touched) {
    const observed = observeTarget(
      projectRoot,
      projectCanonical,
      entry.target,
      entry.skillId,
      managedTargets,
    )
    if (!observationMatchesPreimage(observed, entry.preimage)) {
      preflightDiagnostics.push(
        diagnostic(
          "preimage-stale",
          `target ${entry.target} changed after planning; refusing to apply stale preimage`,
          entry.target,
        ),
      )
    }
  }

  const stateChain = inspectDirectoryChain(projectRoot, projectCanonical, [".peritia", "activation"], {
    create: false,
  })
  if (!stateChain.ok) {
    preflightDiagnostics.push(diagnostic("state-path-unsafe", stateChain.reason, null))
  }

  if (preflightDiagnostics.length > 0) {
    return buildApplyResult({
      status: "refused",
      projectRoot,
      profilePath: loaded.profilePath,
      requestedPlanDigest: options.planDigest ?? null,
      yes: options.yes,
      decision,
      diagnostics: preflightDiagnostics,
      message: "refused: path or preimage safety check failed; no files were changed",
    })
  }

  const applied = []
  let backupWritten = false
  let phase = "setup"
  try {
    ensureStateDirectory(projectRoot, projectCanonical, hooks)
    phase = "backup"
    writeStateFileAtomic(
      projectRoot,
      projectCanonical,
      ACTIVATION_BACKUP_PATH,
      transaction.backup,
      hooks,
      "backup",
    )
    backupWritten = true
    if (hooks?.afterBackup) hooks.afterBackup({ backup: transaction.backup })

    phase = "operations"
    for (let index = 0; index < touched.length; index += 1) {
      const entry = touched[index]
      if (hooks?.beforeOperation) hooks.beforeOperation({ index, operation: entry })
      const definition = HOST_DEFINITIONS.find((item) => item.host === entry.host)
      if (!definition) throw new Error(`missing host definition for ${entry.host}`)
      const rootChain = inspectDirectoryChain(
        projectRoot,
        projectCanonical,
        definition.root.split("/"),
        { create: true },
      )
      if (!rootChain.ok) throw new Error(rootChain.reason)
      const targetAbs = join(projectRoot, entry.target)
      const currentStat = lstatOrNull(targetAbs)
      if (entry.action === "create-link") {
        if (currentStat !== null) {
          throw new Error(`target ${entry.target} appeared before create; refusing to overwrite`)
        }
        atomicSymlinkWrite(targetAbs, entry.source)
      } else {
        if (!currentStat || !currentStat.isSymbolicLink()) {
          throw new Error(`target ${entry.target} is no longer a managed symlink`)
        }
        const currentLink = readlinkSync(targetAbs)
        if (
          entry.preimage.kind !== "symlink" ||
          entry.preimage.target === null ||
          currentLink !== entry.preimage.target
        ) {
          throw new Error(`target ${entry.target} changed before replace; refusing stale preimage`)
        }
        atomicSymlinkWrite(targetAbs, entry.source)
      }
      applied.push({
        action: entry.action,
        target: entry.target,
        targetAbs,
        source: entry.source,
        preimage: entry.preimage,
      })
      if (hooks?.afterOperation) hooks.afterOperation({ index, operation: entry })
    }

    phase = "receipt"
    writeStateFileAtomic(
      projectRoot,
      projectCanonical,
      ACTIVATION_RECEIPT_PATH,
      transaction.receipt,
      hooks,
      "receipt",
    )

    return buildApplyResult({
      status: "applied",
      projectRoot,
      profilePath: loaded.profilePath,
      requestedPlanDigest: options.planDigest ?? null,
      yes: options.yes,
      decision,
      receipt: transaction.receipt,
      backupDigest: transaction.backup.digest,
      diagnostics: decision.diagnostics,
      message: `applied ${transaction.touched.length} project-local managed link(s)`,
    })
  } catch (error) {
    const originalError = String(error?.message ?? error)
    const compensationErrors = new Map()
    if (applied.length > 0) {
      for (let index = applied.length - 1; index >= 0; index -= 1) {
        const entry = applied[index]
        try {
          compensateAppliedEntry(entry, hooks)
        } catch (compensationError) {
          compensationErrors.set(entry.target, String(compensationError?.message ?? compensationError))
        }
      }
    }
    const recovery =
      applied.length > 0
        ? classifyActivationRecovery({
            expectedState: "preimage",
            targets: applied.map((entry) => ({
              target: entry.target,
              expected: recoveryExpectedFromPreimage(entry.preimage),
              observed: observeRecoveryTarget(projectRoot, projectCanonical, entry.target),
              error: compensationErrors.get(entry.target) ?? null,
            })),
            errors: [originalError, ...sortedErrors(compensationErrors)],
          })
        : null
    const message = recovery
      ? `apply failed; ${recovery.message}: ${originalError}`
      : `apply failed before any target mutation: ${originalError}`
    const diagnostics = [diagnostic("apply-failed", message, null)]
    if (phase === "receipt") {
      diagnostics.push(
        diagnostic(
          "receipt-write-failed",
          `could not write activation receipt ${ACTIVATION_RECEIPT_PATH}: ${originalError}`,
          ACTIVATION_RECEIPT_PATH,
        ),
      )
    }
    for (const [target, compensationMessage] of compensationErrors) {
      diagnostics.push(
        diagnostic("compensation-failed", `${target}: ${compensationMessage}`, target),
      )
    }
    let failureReceipt = null
    try {
      const builtFailureReceipt = buildFailedActivationReceipt({
        planDigest: transaction.receipt.planDigest,
        approval: transaction.receipt.approval,
        createdAt,
        backupDigest: transaction.backup.digest,
        error: originalError,
        ...(recovery ? { recovery } : {}),
      })
      if (backupWritten || existsSync(join(projectRoot, ".peritia", "activation"))) {
        writeStateFileAtomic(
          projectRoot,
          projectCanonical,
          ACTIVATION_RECEIPT_PATH,
          builtFailureReceipt,
          hooks,
          "receipt",
        )
        failureReceipt = builtFailureReceipt
      }
    } catch (receiptError) {
      failureReceipt = null
      diagnostics.push(
        diagnostic(
          "failure-receipt-failed",
          `could not write failure receipt ${ACTIVATION_RECEIPT_PATH}: ${
            receiptError?.message ?? receiptError
          }`,
          ACTIVATION_RECEIPT_PATH,
        ),
      )
    }
    return buildApplyResult({
      status: "failed",
      projectRoot,
      profilePath: loaded.profilePath,
      requestedPlanDigest: options.planDigest ?? null,
      yes: options.yes,
      decision,
      receipt: failureReceipt,
      backupDigest: transaction.backup.digest,
      diagnostics,
      recovery,
      message,
    })
  }
}

function managedSetForRollback(rawReceipt, rawBackup) {
  return new Set(managedTargetsFromPrior(rawReceipt, rawBackup))
}

function expectedAppliedForBackup(backup) {
  const targets = {}
  for (const entry of backup.targets) {
    targets[entry.target] = {
      kind: "symlink",
      target: entry.source,
      skillId: entry.skillId,
      managed: true,
      dangling: false,
    }
  }
  return targets
}

export async function runActivationRollback(options, { hooks } = {}) {
  const createdAt = resolveCreatedAt(options.createdAt)
  const projectInfo = resolveProject(options.project)
  const { projectRoot, projectCanonical } = projectInfo
  const profilePath = resolve(options.profile ?? join(projectRoot, PROFILE_PATH))
  const priorState = readPriorState(projectRoot, projectCanonical)

  if (priorState.unsafe) {
    return buildRollbackResult({
      status: "refused",
      projectRoot,
      profile: profilePath,
      diagnostics: [diagnostic("state-path-unsafe", priorState.unsafe, null)],
      message: "refused unsafe activation state path",
    })
  }
  if (!priorState.receiptExists || priorState.receipt === null) {
    return buildRollbackResult({
      status: "refused",
      projectRoot,
      profile: profilePath,
      diagnostics: [
        diagnostic("receipt-missing", `no activation receipt at ${ACTIVATION_RECEIPT_PATH}; nothing was applied`, null),
      ],
      message: "refused: missing activation receipt; no files were changed",
    })
  }

  const candidateTargets = rollbackTargetsFromState(priorState.receipt, priorState.backup)
  const managedTargets = managedSetForRollback(priorState.receipt, priorState.backup)
  const backupTargetMap = new Map()
  if (
    priorState.backup &&
    typeof priorState.backup === "object" &&
    Array.isArray(priorState.backup.targets)
  ) {
    for (const entry of priorState.backup.targets) {
      if (entry && typeof entry === "object" && typeof entry.target === "string") {
        backupTargetMap.set(entry.target, entry)
      }
    }
  }
  const observed = { targets: {} }
  for (const target of candidateTargets) {
    if (!isSafeRelativeActivationTarget(target)) continue
    const entry = backupTargetMap.get(target)
    const expectedSkillId =
      entry && typeof entry.skillId === "string"
        ? entry.skillId
        : target.slice(target.lastIndexOf("/") + 1)
    observed.targets[target] = observeTarget(
      projectRoot,
      projectCanonical,
      target,
      expectedSkillId,
      managedTargets,
    )
  }

  const decision = planActivationRollback({
    receipt: priorState.receipt,
    backup: priorState.backup,
    observed,
    createdAt,
  })

  if (decision.diagnostics.some((item) => item.code === "receipt-malformed" || item.code === "backup-malformed")) {
    throw new ActivationInputError(
      decision.diagnostics.map((item) => `${item.code}: ${item.message}`).join("; "),
    )
  }

  if (decision.decision === "refused") {
    return buildRollbackResult({
      status: "refused",
      projectRoot,
      profile: profilePath,
      receipt: decision.existingReceipt,
      backup: decision.backup,
      diagnostics: decision.diagnostics,
      message: "refused: rollback preimage/drift check failed; no files were changed",
    })
  }

  if (decision.decision === "noop") {
    return buildRollbackResult({
      status: "noop",
      projectRoot,
      profile: profilePath,
      receipt: decision.existingReceipt,
      backup: decision.backup,
      operations: decision.operations,
      diagnostics: [],
      message: "already rolled back with matching restored preimage; no changes",
    })
  }

  const backup = decision.backup
  const backupTargets = backup.targets
  const preflightDiagnostics = []

  const stateChain = inspectDirectoryChain(projectRoot, projectCanonical, [".peritia", "activation"], {
    create: false,
  })
  if (!stateChain.ok || !stateChain.exists) {
    preflightDiagnostics.push(
      diagnostic(
        "state-path-unsafe",
        stateChain.ok ? "activation state directory is missing" : stateChain.reason,
        null,
      ),
    )
  }
  const expectedApplied = expectedAppliedForBackup(backup)
  for (const entry of backupTargets) {
    if (!isSafeNativeTarget(entry.target, entry.host, entry.skillId)) {
      preflightDiagnostics.push(
        diagnostic("target-unsafe", `target ${entry.target} is not an exact project-local native host root path`, entry.target),
      )
      continue
    }
    if (entry.action === "replace-managed" && (entry.preimage.kind !== "symlink" || entry.preimage.target === null)) {
      preflightDiagnostics.push(
        diagnostic("preimage-invalid", `replace-managed preimage for ${entry.target} is not restorable`, entry.target),
      )
    }
    const definition = HOST_DEFINITIONS.find((item) => item.host === entry.host)
    if (!definition) {
      preflightDiagnostics.push(diagnostic("host-root-unsafe", `missing host definition for ${entry.host}`, entry.target))
      continue
    }
    const chain = inspectDirectoryChain(projectRoot, projectCanonical, definition.root.split("/"), {
      create: false,
    })
    if (!chain.ok) {
      preflightDiagnostics.push(diagnostic("host-root-unsafe", chain.reason, definition.root))
      continue
    }
    const expected = expectedApplied[entry.target]
    const current = observeTarget(
      projectRoot,
      projectCanonical,
      entry.target,
      entry.skillId,
      managedTargets,
    )
    if (!expected || !observationMatchesPreimage(current, expected)) {
      preflightDiagnostics.push(
        diagnostic(
          "rollback-drift",
          `postimage drift at ${entry.target}; refusing rollback with no removals`,
          entry.target,
        ),
      )
    }
  }
  if (preflightDiagnostics.length > 0) {
    return buildRollbackResult({
      status: "refused",
      projectRoot,
      profile: profilePath,
      receipt: decision.existingReceipt,
      backup: decision.backup,
      diagnostics: preflightDiagnostics,
      message: "refused: path or postimage safety check failed; no files were changed",
    })
  }

  const completed = []
  let phase = "operations"
  try {
    for (let index = 0; index < backupTargets.length; index += 1) {
      const entry = backupTargets[index]
      if (hooks?.beforeOperation) hooks.beforeOperation({ index, operation: entry })
      const targetAbs = join(projectRoot, entry.target)
      const currentStat = lstatOrNull(targetAbs)
      if (!currentStat || !currentStat.isSymbolicLink()) {
        throw new Error(`target ${entry.target} is no longer the applied managed symlink`)
      }
      const currentLink = readlinkSync(targetAbs)
      if (currentLink !== entry.source) {
        throw new Error(`target ${entry.target} drifted before rollback`)
      }
      if (entry.action === "create-link") {
        unlinkSync(targetAbs)
      } else {
        if (entry.preimage.kind !== "symlink" || entry.preimage.target === null) {
          throw new Error(`target ${entry.target} has no restorable symlink preimage`)
        }
        atomicSymlinkWrite(targetAbs, entry.preimage.target)
      }
      completed.push(entry)
      if (hooks?.afterOperation) hooks.afterOperation({ index, operation: entry })
    }

    phase = "receipt"
    writeStateFileAtomic(
      projectRoot,
      projectCanonical,
      ACTIVATION_RECEIPT_PATH,
      decision.updatedReceipt,
      hooks,
      "receipt",
    )

    return buildRollbackResult({
      status: "rolled_back",
      projectRoot,
      profile: profilePath,
      receipt: decision.updatedReceipt,
      backup,
      operations: decision.operations,
      diagnostics: [],
      message: `rolled back ${decision.operations.length} applied managed target(s)`,
    })
  } catch (error) {
    const originalError = String(error?.message ?? error)
    const compensationErrors = new Map()
    if (completed.length > 0) {
      for (let index = completed.length - 1; index >= 0; index -= 1) {
        const entry = completed[index]
        try {
          compensateRollbackEntry(entry, projectRoot, hooks)
        } catch (compensationError) {
          compensationErrors.set(
            entry.target,
            String(compensationError?.message ?? compensationError),
          )
        }
      }
    }
    const recovery =
      completed.length > 0
        ? classifyActivationRecovery({
            expectedState: "applied-postimage",
            targets: completed.map((entry) => ({
              target: entry.target,
              expected: { kind: "symlink", target: entry.source },
              observed: observeRecoveryTarget(projectRoot, projectCanonical, entry.target),
              error: compensationErrors.get(entry.target) ?? null,
            })),
            errors: [originalError, ...sortedErrors(compensationErrors)],
          })
        : null
    const message = recovery
      ? `rollback failed; ${recovery.message}: ${originalError}`
      : `rollback failed before any target mutation: ${originalError}`
    const diagnostics = [diagnostic("rollback-failed", message, null)]
    if (phase === "receipt") {
      diagnostics.push(
        diagnostic(
          "receipt-write-failed",
          `could not write activation receipt ${ACTIVATION_RECEIPT_PATH}: ${originalError}`,
          ACTIVATION_RECEIPT_PATH,
        ),
      )
    }
    for (const [target, compensationMessage] of compensationErrors) {
      diagnostics.push(
        diagnostic("compensation-failed", `${target}: ${compensationMessage}`, target),
      )
    }
    return buildRollbackResult({
      status: "failed",
      projectRoot,
      profile: profilePath,
      receipt: decision.existingReceipt,
      backup,
      diagnostics,
      recovery,
      message,
    })
  }
}

function recoveryTextLines(recovery) {
  const lines = []
  lines.push(
    `recovery: ${recovery.outcome} (${recovery.expectedState}) ${recovery.message}`,
  )
  lines.push(`recovery-targets (${recovery.targets.length}):`)
  if (recovery.targets.length === 0) lines.push("  (none)")
  for (const target of recovery.targets) {
    lines.push(
      `  target ${target.target} verified=${target.verified ? "yes" : "no"} expected=${JSON.stringify(
        target.expected,
      )} observed=${JSON.stringify(target.observed)} error=${target.error ?? "none"}`,
    )
  }
  lines.push(
    `affected-targets: ${recovery.affectedTargets.length === 0 ? "(none)" : recovery.affectedTargets.join(", ")}`,
  )
  lines.push(`recovery-errors (${recovery.errors.length}):`)
  if (recovery.errors.length === 0) lines.push("  (none)")
  for (const error of recovery.errors) lines.push(`  ${error}`)
  lines.push(`next-steps (${recovery.nextSteps.length}):`)
  if (recovery.nextSteps.length === 0) lines.push("  (none)")
  for (const step of recovery.nextSteps) lines.push(`  ${step}`)
  return lines
}

export function formatApplyText(result) {
  const lines = []
  lines.push("activation apply (project-local)")
  lines.push(`status: ${result.status}`)
  lines.push(`project: ${result.project}`)
  lines.push(`profile: ${result.profile}`)
  lines.push(`plan-digest: ${result.planDigest ?? "none"}`)
  lines.push(`computed-plan-digest: ${result.computedPlanDigest ?? "none"}`)
  lines.push(
    `approval: digest=${result.approval.planDigest ?? "none"} yes=${result.approval.yes ? "yes" : "no"}`,
  )
  lines.push(`backup: ${result.backupPath} digest=${result.backupDigest ?? "none"}`)
  lines.push(`receipt: ${result.receiptPath} digest=${result.receiptDigest ?? "none"}`)
  lines.push(`postimage-digest: ${result.postimageDigest ?? "none"}`)
  lines.push(`operations (${result.operations.length}):`)
  if (result.operations.length === 0) lines.push("  (none)")
  for (const operation of result.operations) {
    lines.push(
      `  ${operation.outcome} ${operation.action} ${operation.target} <- ${
        operation.source ?? "none"
      } [${operation.host}] (${operation.reason})`,
    )
  }
  const summary = result.summary
  lines.push(
    `summary: created=${summary.created} replaced=${summary.replaced} skipped=${summary.skipped} preserved=${summary.preserved}`,
  )
  lines.push(`diagnostics (${result.diagnostics.length}):`)
  if (result.diagnostics.length === 0) lines.push("  (none)")
  for (const item of result.diagnostics) {
    lines.push(`  ${item.severity} ${item.code} ${item.subject ?? "-"}: ${item.message}`)
  }
  if (result.recovery) lines.push(...recoveryTextLines(result.recovery))
  lines.push(`message: ${result.message}`)
  return `${lines.join("\n")}\n`
}

export function formatRollbackText(result) {
  const lines = []
  lines.push("activation rollback (project-local)")
  lines.push(`status: ${result.status}`)
  lines.push(`project: ${result.project}`)
  lines.push(`profile: ${result.profile}`)
  lines.push(`plan-digest: ${result.planDigest ?? "none"}`)
  lines.push(
    `approval: digest=${result.approval?.planDigest ?? "none"} yes=${
      result.approval?.yes === true ? "yes" : "no"
    }`,
  )
  lines.push(`receipt: ${result.receiptPath} digest=${result.receiptDigest ?? "none"}`)
  lines.push(`backup: ${result.backupPath} digest=${result.backupDigest ?? "none"}`)
  lines.push(`postimage-digest: ${result.postimageDigest ?? "none"}`)
  lines.push(`rollback-postimage-digest: ${result.rollbackPostimageDigest ?? "none"}`)
  lines.push(`operations (${result.operations.length}):`)
  if (result.operations.length === 0) lines.push("  (none)")
  for (const operation of result.operations) {
    lines.push(
      `  ${operation.outcome} ${operation.action} ${operation.target} <- ${operation.source} [${
        operation.host
      }] (skill ${operation.skillId})`,
    )
  }
  lines.push(`diagnostics (${result.diagnostics.length}):`)
  if (result.diagnostics.length === 0) lines.push("  (none)")
  for (const item of result.diagnostics) {
    lines.push(`  ${item.severity} ${item.code} ${item.subject ?? "-"}: ${item.message}`)
  }
  if (result.recovery) lines.push(...recoveryTextLines(result.recovery))
  lines.push(`message: ${result.message}`)
  return `${lines.join("\n")}\n`
}
