// review-collector.mjs — read-only ReviewPacket assembly (SPEC-0127).
//
// Reads a git range, spec and explicit check descriptors; never writes source,
// never uses a shell, never installs or opens the network. Embedded receipts are
// canonical EvidenceReceipts bound to the reviewed subject and policy digest.

import { createHash } from "node:crypto"
import { existsSync, lstatSync, readFileSync, readlinkSync } from "node:fs"
import { basename, isAbsolute, join, relative, resolve, sep } from "node:path"
import { spawnSync } from "node:child_process"
import { EVIDENCE_BASES, validateReceipt } from "./evidence-contract.mjs"
import { digestOf, validatePacket } from "./review-gate.mjs"
import { asListForCorpus, parseFrontmatter, section } from "../../src/kernel/contracts/markdown.ts"

export const COLLECTOR_VERSION = "1.0.0"
export const PRODUCER = Object.freeze({ name: "review-collector", version: COLLECTOR_VERSION })
export const DEFAULT_TIMEOUT_MS = 120_000
export const MAX_TIMEOUT_MS = 600_000

const DESCRIPTOR_KEYS = ["id", "command", "args", "cwd", "timeoutMs", "required", "approval", "accepted_bases"]

function sha256Bytes(bytes) {
  return `sha256:${createHash("sha256").update(bytes).digest("hex")}`
}

function git(repoRoot, args, { allowFailure = false } = {}) {
  const result = spawnSync("git", args, {
    cwd: repoRoot,
    encoding: "utf8",
    maxBuffer: 50 * 1024 * 1024,
  })
  if (result.error) throw new Error(`git ${args.join(" ")} failed: ${result.error.message}`)
  if (result.status !== 0) {
    if (allowFailure) return null
    const detail = (result.stderr || result.stdout || `exit ${result.status}`).trim().split("\n").pop()
    throw new Error(`git ${args.join(" ")} failed: ${detail}`)
  }
  return result.stdout
}

function splitNul(text) {
  return String(text ?? "")
    .split("\0")
    .map((item) => item.trim())
    .filter(Boolean)
}

function isInside(root, path) {
  return path === root || path.startsWith(root + sep)
}

export function resolveCommit(repoRoot, ref) {
  const root = resolve(repoRoot)
  if (!existsSync(root)) throw new Error(`repository not found: ${root}`)
  const sha = git(root, ["rev-parse", "--verify", `${ref}^{commit}`]).trim()
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error(`cannot resolve commit: ${ref}`)
  return sha
}

function ignoredSnapshot(repoRoot) {
  const root = resolve(repoRoot)
  const paths = splitNul(
    git(root, ["ls-files", "--others", "--ignored", "--exclude-standard", "-z"], { allowFailure: true }) ?? "",
  ).sort()
  const snapshot = new Map()
  for (const rel of paths) {
    const abs = join(root, rel)
    try {
      const stat = lstatSync(abs)
      if (stat.isSymbolicLink()) {
        snapshot.set(rel, `symlink:${sha256Bytes(Buffer.from(readlinkSync(abs), "utf8"))}`)
      } else if (stat.isFile()) {
        snapshot.set(rel, `${stat.mode & 0o111 ? "exec" : "file"}:${sha256Bytes(readFileSync(abs))}`)
      } else {
        snapshot.set(rel, "other")
      }
    } catch {
      snapshot.set(rel, "missing")
    }
  }
  return snapshot
}

export function workingTreeDigest(repoRoot) {
  const root = resolve(repoRoot)
  const tracked = splitNul(git(root, ["ls-files", "-z"]))
  const untracked = splitNul(git(root, ["ls-files", "--others", "--exclude-standard", "-z"]))
  const paths = [...new Set([...tracked, ...untracked])].sort()
  const hash = createHash("sha256")
  for (const rel of paths) {
    const abs = join(root, rel)
    let entry
    try {
      const stat = lstatSync(abs)
      if (stat.isSymbolicLink()) {
        entry = `${rel}\u0000symlink\u0000${sha256Bytes(Buffer.from(readlinkSync(abs), "utf8"))}`
      } else if (stat.isDirectory()) {
        entry = `${rel}\u0000dir\u0000`
      } else {
        const mode = stat.mode & 0o111 ? "exec" : "file"
        entry = `${rel}\u0000${mode}\u0000${sha256Bytes(readFileSync(abs))}`
      }
    } catch {
      entry = `${rel}\u0000missing\u0000`
    }
    hash.update(entry)
    hash.update("\n")
  }
  return `sha256:${hash.digest("hex")}`
}

export function diffFiles(repoRoot, base, head) {
  const root = resolve(repoRoot)
  const range = splitNul(git(root, ["diff", "--name-only", "-z", base, head]))
  const working = splitNul(git(root, ["diff", "--name-only", "-z", head]))
  const untracked = splitNul(git(root, ["ls-files", "--others", "--exclude-standard", "-z"]))
  return [...new Set([...range, ...working, ...untracked])].sort()
}

export function reviewedSubjectDigest({ base, head, workingTree, files }) {
  return digestOf({
    base,
    head,
    working_tree_digest: workingTree,
    diff_files: files,
  })
}

export function parseSpec(repoRoot, specPath) {
  const root = resolve(repoRoot)
  if (isAbsolute(specPath)) throw new Error("--spec must be a repository-relative path")
  const abs = resolve(root, specPath)
  if (!isInside(root, abs)) throw new Error(`spec path escapes repository: ${specPath}`)
  if (!existsSync(abs)) throw new Error(`spec file not found: ${specPath}`)
  const bytes = readFileSync(abs)
  const text = bytes.toString("utf8")
  const { data, body, error } = parseFrontmatter(text)
  if (error) throw new Error(`spec frontmatter: ${error}`)
  const id = typeof data.id === "string" && data.id ? data.id : null
  if (!id) throw new Error(`spec ${specPath} has no id`)
  const scope = asListForCorpus(data.files)
    .map((item) => String(item).trim().replace(/^\.\//, ""))
    .filter(Boolean)
  if (scope.length === 0) throw new Error(`spec ${id} declares no files: scope`)
  const acSection = section(body, "Acceptance Criteria")
  if (!acSection) throw new Error(`spec ${id} has no Acceptance Criteria section`)
  const criteria = []
  let current = null
  const flush = () => {
    if (current === null) return
    const normalized = current.replace(/\s+/g, " ").trim()
    if (normalized) criteria.push({ text: normalized })
    current = null
  }
  for (const raw of acSection.split(/\r?\n/)) {
    const numbered = raw.match(/^\s*\d+\.\s+(.*)$/)
    const bullet = raw.match(/^\s*[-*]\s+(?:\[[ xX]\]\s+)?(.*)$/)
    if (numbered || bullet) {
      flush()
      current = numbered ? numbered[1] : bullet[1]
    } else if (current !== null && raw.trim() !== "") {
      current += ` ${raw.trim()}`
    }
  }
  flush()
  if (criteria.length === 0) throw new Error(`spec ${id} has no acceptance criteria`)
  return {
    id,
    digest: sha256Bytes(bytes),
    scope: [...new Set(scope)].sort(),
    criteria: criteria.map((item, index) => ({
      id: `AC-${index + 1}`,
      text_digest: sha256Bytes(Buffer.from(item.text, "utf8")),
    })),
  }
}

export function normalizeCheckDescriptors(input) {
  const list = Array.isArray(input)
    ? input
    : input && typeof input === "object" && Array.isArray(input.checks)
      ? input.checks
      : null
  if (!list) throw new Error("checks must be an array or {checks:[...]}")
  const ids = new Set()
  return list.map((descriptor, index) => {
    if (!descriptor || typeof descriptor !== "object" || Array.isArray(descriptor)) {
      throw new Error(`checks[${index}] must be an object`)
    }
    for (const key of Object.keys(descriptor)) {
      if (!DESCRIPTOR_KEYS.includes(key)) throw new Error(`checks[${index}] has unknown field ${key}`)
    }
    if (typeof descriptor.id !== "string" || !descriptor.id) throw new Error(`checks[${index}].id must be non-empty`)
    if (ids.has(descriptor.id)) throw new Error(`duplicate check id ${descriptor.id}`)
    ids.add(descriptor.id)
    if (typeof descriptor.command !== "string" || !descriptor.command) {
      throw new Error(`checks[${index}].command must be non-empty`)
    }
    if (!Array.isArray(descriptor.args) || descriptor.args.some((arg) => typeof arg !== "string")) {
      throw new Error(`checks[${index}].args must be an array of strings`)
    }
    const cwd = descriptor.cwd ?? "."
    if (typeof cwd !== "string" || !cwd || isAbsolute(cwd)) {
      throw new Error(`checks[${index}].cwd must be a relative path inside the repository`)
    }
    const normalizedCwd = relative(".", cwd).split(sep).join("/") || "."
    if (normalizedCwd === ".." || normalizedCwd.startsWith("../")) {
      throw new Error(`checks[${index}].cwd escapes repository: ${cwd}`)
    }
    const timeoutMs = descriptor.timeoutMs ?? DEFAULT_TIMEOUT_MS
    if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > MAX_TIMEOUT_MS) {
      throw new Error(`checks[${index}].timeoutMs must be an integer 1-${MAX_TIMEOUT_MS}`)
    }
    if (typeof descriptor.required !== "boolean") throw new Error(`checks[${index}].required must be boolean`)
    if (descriptor.approval !== undefined && typeof descriptor.approval !== "boolean") {
      throw new Error(`checks[${index}].approval must be boolean`)
    }
    if (descriptor.accepted_bases !== undefined) {
      if (
        !Array.isArray(descriptor.accepted_bases) ||
        descriptor.accepted_bases.length === 0 ||
        descriptor.accepted_bases.some((basis) => !EVIDENCE_BASES.includes(basis))
      ) {
        throw new Error(`checks[${index}].accepted_bases must use ${EVIDENCE_BASES.join(", ")}`)
      }
    }
    const normalized = {
      id: descriptor.id,
      command: descriptor.command,
      args: [...descriptor.args],
      cwd: normalizedCwd,
      timeoutMs,
      required: descriptor.required,
    }
    if (descriptor.approval !== undefined) normalized.approval = descriptor.approval
    if (descriptor.accepted_bases !== undefined) normalized.accepted_bases = [...descriptor.accepted_bases]
    return normalized
  })
}

export function reviewPolicyDigest(specDigest, checks) {
  const normalized = normalizeCheckDescriptors(checks)
  return digestOf({ spec_digest: specDigest, checks: normalized })
}

function commandReceipt({ descriptor, repoLabel, reviewedSubject, policyDigest, createdAt, outcome, message, exit = null, stdout = "", stderr = "" }) {
  const stdoutDigest = sha256Bytes(Buffer.from(stdout, "utf8"))
  const stderrDigest = sha256Bytes(Buffer.from(stderr, "utf8"))
  return {
    schema_version: "1.0.0",
    id: `receipt-check-${descriptor.id}`,
    created_at: createdAt,
    producer: { ...PRODUCER },
    subject: { repo: repoLabel, base: null, tree: reviewedSubject },
    inputs: [
      { ref: `command:${descriptor.id}`, digest: digestOf({ command: descriptor.command, args: descriptor.args, cwd: descriptor.cwd }) },
      { ref: `stdout:${descriptor.id}`, digest: stdoutDigest },
      { ref: `stderr:${descriptor.id}`, digest: stderrDigest },
      { ref: `result:${descriptor.id}`, digest: digestOf({ outcome, message, exit }) },
    ],
    policy_digest: policyDigest,
    execution_identity: {
      model: "not_applicable",
      harness: `review-collector@${COLLECTOR_VERSION}`,
      prompt_context: "not_applicable",
      fixtures_skills: reviewedSubject,
      isolation: "unknown",
      environment: "unknown",
    },
    grading_identity: {
      oracle_assertions: "exit==0",
      rubric: `check:${descriptor.id}`,
      judge: "not_applicable",
      scoring_policy: "exit-status",
    },
    evidence_basis: "execution",
    derived_from: null,
    results: [{ id: descriptor.id, result: outcome, message }],
  }
}

function runDescriptor(repoRoot, descriptor) {
  const cwd = resolve(repoRoot, descriptor.cwd)
  if (!isInside(resolve(repoRoot), cwd)) throw new Error(`check ${descriptor.id} cwd escapes repository`)
  const result = spawnSync(descriptor.command, descriptor.args, {
    cwd,
    encoding: "utf8",
    timeout: descriptor.timeoutMs,
    shell: false,
    maxBuffer: 10 * 1024 * 1024,
  })
  if (result.error) {
    const timedOut = result.error.code === "ETIMEDOUT"
    return {
      outcome: "error",
      message: timedOut ? `timeout after ${descriptor.timeoutMs}ms` : `spawn error ${result.error.code ?? "unknown"}`,
      stdout: result.stdout ?? "",
      stderr: result.stderr ?? "",
      exit: null,
    }
  }
  if (result.signal) {
    return { outcome: "error", message: `signal ${result.signal}`, stdout: result.stdout ?? "", stderr: result.stderr ?? "", exit: null }
  }
  if (result.status === 0) return { outcome: "pass", message: "exit 0", stdout: result.stdout ?? "", stderr: result.stderr ?? "", exit: 0 }
  return { outcome: "fail", message: `exit ${result.status}`, stdout: result.stdout ?? "", stderr: result.stderr ?? "", exit: result.status }
}

export function collectReviewPacket({
  repoRoot,
  base,
  head,
  specPath,
  checks,
  existingReceipts = [],
  trustedProducers = [],
  createdAt,
  id = null,
} = {}) {
  if (!repoRoot) throw new Error("repoRoot is required")
  if (!base || !head) throw new Error("base and head are required")
  if (!specPath) throw new Error("specPath is required")
  if (typeof createdAt !== "string" || Number.isNaN(Date.parse(createdAt))) {
    throw new Error("createdAt must be a parseable timestamp")
  }
  const root = resolve(repoRoot)
  const baseSha = resolveCommit(root, base)
  const headSha = resolveCommit(root, head)
  const spec = parseSpec(root, specPath)
  const normalizedChecks = normalizeCheckDescriptors(checks)
  const policyDigest = reviewPolicyDigest(spec.digest, normalizedChecks)
  const files = diffFiles(root, baseSha, headSha)
  const workingTree = workingTreeDigest(root)
  const reviewedSubject = reviewedSubjectDigest({ base: baseSha, head: headSha, workingTree, files })
  const repoLabel = basename(root)

  const reasons = []
  const validReceipts = []
  for (const receipt of Array.isArray(existingReceipts) ? existingReceipts : []) {
    const check = validateReceipt(receipt, {
      trustedProducers: Array.isArray(trustedProducers) ? trustedProducers : [],
      subject: reviewedSubject,
      policyDigest,
    })
    if (!check.ok) {
      for (const error of check.errors) {
        reasons.push({
          code: error.code,
          receipt: receipt && typeof receipt === "object" ? receipt.id ?? null : null,
          field: error.field ?? null,
          message: `receipt not reused: ${error.message}`,
        })
      }
      continue
    }
    const matching = (receipt.results ?? []).filter((result) =>
      normalizedChecks.some((descriptor) => descriptor.id === result.id),
    )
    if (matching.length === 0) {
      reasons.push({ code: "unused_receipt", receipt: receipt.id, message: "fresh receipt has no declared check predicate" })
      continue
    }
    validReceipts.push(receipt)
    reasons.push({
      code: "reused_receipt",
      receipt: receipt.id,
      predicates: matching.map((result) => result.id).sort(),
      basis: receipt.evidence_basis,
    })
  }

  const reusedByCheck = new Map()
  const ambiguous = new Set()
  for (const receipt of validReceipts) {
    for (const result of receipt.results ?? []) {
      if (!normalizedChecks.some((descriptor) => descriptor.id === result.id)) continue
      if (reusedByCheck.has(result.id)) {
        ambiguous.add(result.id)
        reusedByCheck.delete(result.id)
      } else if (!ambiguous.has(result.id)) {
        reusedByCheck.set(result.id, receipt)
      }
    }
  }
  for (const predicate of [...ambiguous].sort()) {
    reasons.push({ code: "ambiguous_existing_receipt", predicate, message: "multiple fresh receipts provide this predicate" })
  }

  const evidence = [...validReceipts.filter((receipt) => [...reusedByCheck.values()].includes(receipt))]
  const executedIds = new Set()
  let status = "complete"

  for (const descriptor of normalizedChecks) {
    if (reusedByCheck.has(descriptor.id)) continue
    const ignoredBefore = ignoredSnapshot(root)
    const result = runDescriptor(root, descriptor)
    executedIds.add(descriptor.id)
    const afterWorkingTree = workingTreeDigest(root)
    const afterFiles = diffFiles(root, baseSha, headSha)
    const afterSubject = reviewedSubjectDigest({
      base: baseSha,
      head: headSha,
      workingTree: afterWorkingTree,
      files: afterFiles,
    })
    const ignoredAfter = ignoredSnapshot(root)
    const ignoredPaths = [...new Set([...ignoredBefore.keys(), ...ignoredAfter.keys()])].sort()
    const writtenIgnored = ignoredPaths.filter((path) => ignoredBefore.get(path) !== ignoredAfter.get(path))
    if (writtenIgnored.length > 0) {
      reasons.push({
        code: "ignored_artifact_written",
        predicate: descriptor.id,
        files: writtenIgnored,
      })
    }
    if (afterSubject !== reviewedSubject) {
      reasons.push({
        code: "subject_changed_during_check",
        predicate: descriptor.id,
        before: reviewedSubject,
        after: afterSubject,
      })
      evidence.push(
        commandReceipt({
          descriptor,
          repoLabel,
          reviewedSubject,
          policyDigest,
          createdAt,
          outcome: "error",
          message: "subject_changed_during_check",
          exit: null,
          stdout: "",
          stderr: "",
        }),
      )
      status = "incomplete"
      break
    }
    evidence.push(
      commandReceipt({
        descriptor,
        repoLabel,
        reviewedSubject,
        policyDigest,
        createdAt,
        outcome: result.outcome,
        message: result.message,
        exit: result.exit,
        stdout: result.stdout,
        stderr: result.stderr,
      }),
    )
  }

  const uniqueEvidence = [...new Map(evidence.map((receipt) => [receipt.id, receipt])).values()].sort((a, b) =>
    a.id.localeCompare(b.id),
  )
  const packet = {
    schema_version: "1.0.0",
    id: id ?? `review-${reviewedSubject.slice(7, 19)}`,
    created_at: createdAt,
    subject: {
      base: baseSha,
      head: headSha,
      working_tree_digest: workingTree,
      reviewed_subject_digest: reviewedSubject,
    },
    spec,
    policy_digest: policyDigest,
    diff: { files },
    checks: normalizedChecks.map((descriptor) => ({
      id: descriptor.id,
      required: descriptor.required,
      ...(descriptor.approval !== undefined ? { approval: descriptor.approval } : {}),
      ...(descriptor.accepted_bases !== undefined ? { accepted_bases: descriptor.accepted_bases } : {}),
    })),
    evidence: uniqueEvidence,
    exceptions: [],
  }
  const checked = validatePacket(packet)
  if (!checked.ok) {
    throw new Error(`collector produced an invalid packet: ${checked.errors.map((error) => `${error.code} ${error.field}`).join("; ")}`)
  }
  return {
    packet,
    collection: { status, reasons },
    trusted_producers: [...(Array.isArray(trustedProducers) ? trustedProducers : [])],
  }
}
