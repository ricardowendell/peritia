// review-collector.mjs — read-only ReviewPacket assembly (SPEC-0127, SPEC-0175).
//
// Reads a git range, spec and explicit caller-authorized check descriptors;
// never writes source, never uses a shell, never installs or opens the network.
// Paths are exact Git/NUL paths (no trimming), ordering is locale-independent
// UTF-16 code-unit ordering, and digest framing is length-prefixed. Embedded
// receipts are canonical EvidenceReceipts bound to the reviewed subject and
// policy digest. Before/after snapshots are NOT a sandbox: they detect
// persistent subject changes and ignored writes but cannot prevent arbitrary
// command side effects or detect change-and-restore mutations.

import { createHash } from "node:crypto"
import { lstatSync, readFileSync, readlinkSync, realpathSync } from "node:fs"
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path"
import { spawnSync } from "node:child_process"
import { EVIDENCE_BASES, validateReceipt } from "./evidence-contract.mjs"
import { digestOf, validatePacket } from "./review-gate.mjs"
import { asListForCorpus, parseFrontmatter, section } from "../../src/kernel/contracts/markdown.ts"
import { classifySubjectObservationPath } from "../../src/capabilities/evidence/store.ts"

export const COLLECTOR_VERSION = "1.0.0"
export const PRODUCER = Object.freeze({ name: "review-collector", version: COLLECTOR_VERSION })
export const DEFAULT_TIMEOUT_MS = 120_000
export const MAX_TIMEOUT_MS = 600_000
export const MAX_OUTPUT_BYTES = 10 * 1024 * 1024
export const EFFECT_CLASSES = Object.freeze(["read_only", "writes_ignored", "unknown"])

const DESCRIPTOR_KEYS = [
  "id",
  "command",
  "args",
  "cwd",
  "timeoutMs",
  "maxOutputBytes",
  "required",
  "approval",
  "accepted_bases",
  "effect_class",
]
const GIT_MAX_BUFFER = 50 * 1024 * 1024
const FRAME_VERSION = "review-collector:v2"

function sha256Bytes(bytes) {
  return `sha256:${createHash("sha256").update(bytes).digest("hex")}`
}

function compareCodeUnits(a, b) {
  const left = String(a)
  const right = String(b)
  if (left === right) return 0
  return left < right ? -1 : 1
}

function sortPaths(paths) {
  return [...paths].sort(compareCodeUnits)
}

function fsErrorCode(error) {
  return error && typeof error.code === "string" && error.code ? error.code : "error"
}

function isMissingError(error) {
  const code = fsErrorCode(error)
  return code === "ENOENT" || code === "ENOTDIR"
}

// Exact Git/NUL paths: never trim whitespace, tabs, newlines or Unicode. A NUL
// byte cannot occur in a POSIX path, so it is a real separator; only the
// trailing terminator creates an empty final field.
function splitNul(text) {
  const value = String(text ?? "")
  if (value === "") return []
  const fields = value.split("\0")
  if (fields.length > 0 && fields[fields.length - 1] === "") fields.pop()
  return fields.filter((field) => field.length > 0)
}

// Length-prefixed framing: each field is `<byte-length>:<bytes>`, so newlines,
// whitespace, tabs, colons or NUL-like content cannot collide or emulate a
// separator between fields or entries.
export function frameEntriesDigest(domain, entries) {
  const hash = createHash("sha256")
  const updateSized = (value) => {
    const bytes = Buffer.from(String(value), "utf8")
    hash.update(`${bytes.length}:`)
    hash.update(bytes)
  }
  updateSized(FRAME_VERSION)
  updateSized(domain)
  const list = Array.isArray(entries) ? entries : []
  updateSized(list.length)
  for (const entry of list) {
    const fields = Array.isArray(entry) ? entry : [entry]
    updateSized(fields.length)
    for (const field of fields) updateSized(field ?? "")
  }
  return `sha256:${hash.digest("hex")}`
}

function git(repoRoot, args) {
  const result = spawnSync("git", args, {
    cwd: repoRoot,
    encoding: "utf8",
    maxBuffer: GIT_MAX_BUFFER,
    shell: false,
  })
  if (result.error) {
    const code = result.error.code
    const reason =
      code === "ENOBUFS"
        ? `output limit exceeded (${GIT_MAX_BUFFER} bytes)`
        : code ?? result.error.message
    throw new Error(`git ${args.join(" ")} failed: ${reason}`)
  }
  if (result.signal) throw new Error(`git ${args.join(" ")} failed: signal ${result.signal}`)
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || `exit ${result.status}`).trim().split("\n").pop()
    throw new Error(`git ${args.join(" ")} failed: ${detail}`)
  }
  return result.stdout ?? ""
}

function isInside(root, path) {
  if (path === root) return true
  const prefix = root.endsWith(sep) ? root : root + sep
  return path.startsWith(prefix)
}

// Managed operational project-local state (`.peritia/evidence`, reports,
// state, cache) is excluded from subject observation so store reads/writes do
// not self-invalidate. The check is exact-prefix and containment-safe: the
// pure store contract classifies only managed operational paths, and any
// symlink in the path components prevents exclusion so a symlinked directory
// cannot hide subject files. Activation/profile/unmanaged paths are untouched.
function hasSymlinkOrUnverifiableComponent(rootReal, rel) {
  let current = rootReal
  for (const part of rel.split("/")) {
    current = join(current, part)
    let stat
    try {
      stat = lstatSync(current)
    } catch (error) {
      if (isMissingError(error)) return false
      return true
    }
    if (stat.isSymbolicLink()) return true
  }
  return false
}

function isExcludedManagedState(rootReal, rel) {
  if (typeof rel !== "string" || !rel.startsWith(".peritia/")) return false
  const classified = classifySubjectObservationPath(rel)
  if (!classified.ok || !classified.excluded) return false
  if (hasSymlinkOrUnverifiableComponent(rootReal, rel)) return false
  return isInside(rootReal, join(rootReal, rel))
}

function realRoot(repoRoot) {
  const root = resolve(String(repoRoot ?? ""))
  try {
    return realpathSync(root)
  } catch (error) {
    if (isMissingError(error)) throw new Error(`repository not found: ${root}`)
    throw new Error(`repository root unreadable: ${root} (${fsErrorCode(error)})`)
  }
}

// Resolve a relative path against the real repository root and verify that the
// deepest existing ancestor (and the full path when it exists) resolves by
// realpath inside the repository. A symlink inside the repository therefore
// cannot redirect cwd/spec reads outside it.
function resolveContainedRealPath(rootReal, relPath, label) {
  const abs = resolve(rootReal, relPath)
  if (!isInside(rootReal, abs)) throw new Error(`${label} escapes repository: ${relPath}`)
  let probe = abs
  const suffix = []
  while (true) {
    try {
      const realProbe = realpathSync(probe)
      const candidate = suffix.length > 0 ? resolve(realProbe, ...suffix) : realProbe
      if (!isInside(rootReal, candidate)) {
        throw new Error(`${label} escapes repository: ${relPath}`)
      }
      return { abs, real: candidate, exists: suffix.length === 0 }
    } catch (error) {
      if (error && typeof error.message === "string" && error.message.includes("escapes repository")) {
        throw error
      }
      if (isMissingError(error)) {
        const parent = dirname(probe)
        if (parent === probe) throw new Error(`${label} escapes repository: ${relPath}`)
        suffix.unshift(basename(probe))
        probe = parent
        continue
      }
      throw new Error(`${label} unreadable: ${relPath} (${fsErrorCode(error)})`)
    }
  }
}

function parseStageRecords(text) {
  const records = splitNul(text)
  return records.map((record) => {
    const tab = record.indexOf("\t")
    if (tab < 0) throw new Error("git ls-files --stage returned a malformed NUL record")
    const header = record.slice(0, tab)
    const path = record.slice(tab + 1)
    const [mode, sha, stage] = header.split(" ")
    if (!mode || !sha || !stage) throw new Error("git ls-files --stage returned a malformed header")
    return { mode, sha, stage, path }
  })
}

function nestedGit(abs, args) {
  const result = spawnSync("git", ["-C", abs, ...args], {
    encoding: "utf8",
    maxBuffer: MAX_OUTPUT_BYTES,
    shell: false,
  })
  if (result.error) {
    return {
      ok: false,
      code: result.error.code === "ENOBUFS" ? "ENOBUFS" : result.error.code ?? "error",
      message: result.error.message,
    }
  }
  if (result.signal) return { ok: false, code: `signal:${result.signal}`, message: `signal ${result.signal}` }
  if (result.status !== 0) {
    return {
      ok: false,
      code: `exit:${result.status}`,
      message: (result.stderr || result.stdout || `exit ${result.status}`).trim().split("\n").pop(),
    }
  }
  return { ok: true, stdout: result.stdout ?? "" }
}

// Submodule/gitlink semantics: the index gitlink commit is always part of the
// subject; a clean nested checkout contributes its HEAD and clean status. A
// dirty, missing or unreadable nested checkout has unknown nested content
// closure, so it is marked unverified (collection becomes incomplete) instead
// of being silently treated as unchanged.
function scanGitlink(root, rel, indexSha, stats) {
  const abs = join(root, rel)
  let stat
  try {
    stat = lstatSync(abs)
  } catch (error) {
    if (isMissingError(error)) {
      return {
        kind: "gitlink-missing",
        value: indexSha,
        problem: { bucket: "unverified", kind: "submodule_uninitialized", code: fsErrorCode(error) },
      }
    }
    return {
      kind: "gitlink-unverified",
      value: indexSha,
      problem: { bucket: "unreadable", kind: "submodule_unverified", code: fsErrorCode(error) },
    }
  }
  if (!stat.isDirectory()) {
    return {
      kind: "gitlink-unverified",
      value: indexSha,
      problem: { bucket: "unverified", kind: "submodule_unverified", code: "not_directory" },
    }
  }
  const head = nestedGit(abs, ["rev-parse", "--verify", "HEAD"])
  if (!head.ok) {
    return {
      kind: "gitlink-unverified",
      value: indexSha,
      problem: { bucket: "unverified", kind: "submodule_unverified", code: head.code },
    }
  }
  const nestedHead = head.stdout.trim()
  if (!/^[0-9a-f]{40,64}$/.test(nestedHead)) {
    return {
      kind: "gitlink-unverified",
      value: indexSha,
      problem: { bucket: "unverified", kind: "submodule_unverified", code: "invalid_head" },
    }
  }
  const status = nestedGit(abs, ["status", "--porcelain=v1", "-z", "--untracked-files=normal"])
  if (!status.ok) {
    return {
      kind: "gitlink-unverified",
      value: indexSha,
      problem: { bucket: "unverified", kind: "submodule_unverified", code: status.code },
    }
  }
  if (status.stdout.length > 0) {
    const statusBytes = Buffer.from(status.stdout, "utf8")
    stats.contentBytes += statusBytes.length
    return {
      kind: "gitlink-dirty",
      value: `${indexSha}:${nestedHead}:${sha256Bytes(statusBytes)}`,
      problem: { bucket: "unverified", kind: "submodule_dirty_unverified", code: "dirty" },
    }
  }
  return { kind: "gitlink", value: `${indexSha}:${nestedHead}:clean` }
}

function recordEntryProblem(problems, kind, rel, code) {
  const bucket = kind === "missing" ? "missing" : kind === "unreadable" ? "unreadable" : "unverified"
  problems[bucket].push({ path: rel, code })
}

// Read the exact working-tree subject: tracked + untracked non-ignored paths.
// A missing tracked path is an explicit observable state; unreadable/erroring
// inputs are distinguished from missing and reported to the caller.
export function scanWorkingTree(repoRoot) {
  const root = realRoot(repoRoot)
  const tracked = splitNul(git(root, ["ls-files", "-z"])).filter(
    (rel) => !isExcludedManagedState(root, rel),
  )
  const untracked = splitNul(git(root, ["ls-files", "--others", "--exclude-standard", "-z"])).filter(
    (rel) => !isExcludedManagedState(root, rel),
  )
  const stageRecords = parseStageRecords(git(root, ["ls-files", "--stage", "-z"]))
  const gitlinks = new Map()
  for (const record of stageRecords) {
    if (record.mode === "160000" && !isExcludedManagedState(root, record.path)) {
      gitlinks.set(record.path, record.sha)
    }
  }
  const paths = sortPaths([...new Set([...tracked, ...untracked])])
  const entries = []
  const problems = { missing: [], unreadable: [], unverified: [] }
  const stats = { paths: paths.length, gitlinks: gitlinks.size, entries: 0, contentBytes: 0 }
  for (const rel of paths) {
    const abs = join(root, rel)
    if (gitlinks.has(rel)) {
      const scanned = scanGitlink(root, rel, gitlinks.get(rel), stats)
      entries.push([rel, scanned.kind, scanned.value])
      if (scanned.problem) {
        problems[scanned.problem.bucket].push({
          path: rel,
          code: scanned.problem.code,
          kind: scanned.problem.kind,
        })
      }
      stats.entries += 1
      continue
    }
    let stat
    try {
      stat = lstatSync(abs)
    } catch (error) {
      if (isMissingError(error)) {
        entries.push([rel, "missing", ""])
        recordEntryProblem(problems, "missing", rel, fsErrorCode(error))
      } else {
        const code = fsErrorCode(error)
        entries.push([rel, "unreadable", code])
        recordEntryProblem(problems, "unreadable", rel, code)
      }
      stats.entries += 1
      continue
    }
    if (stat.isSymbolicLink()) {
      try {
        const targetBytes = Buffer.from(readlinkSync(abs), "utf8")
        stats.contentBytes += targetBytes.length
        entries.push([rel, "symlink", sha256Bytes(targetBytes)])
      } catch (error) {
        if (isMissingError(error)) {
          entries.push([rel, "missing", ""])
          recordEntryProblem(problems, "missing", rel, fsErrorCode(error))
        } else {
          const code = fsErrorCode(error)
          entries.push([rel, "unreadable", code])
          recordEntryProblem(problems, "unreadable", rel, code)
        }
      }
    } else if (stat.isDirectory()) {
      entries.push([rel, "dir", ""])
    } else if (stat.isFile()) {
      try {
        const bytes = readFileSync(abs)
        stats.contentBytes += bytes.length
        const mode = stat.mode & 0o111 ? "exec" : "file"
        entries.push([rel, mode, sha256Bytes(bytes)])
      } catch (error) {
        if (isMissingError(error)) {
          entries.push([rel, "missing", ""])
          recordEntryProblem(problems, "missing", rel, fsErrorCode(error))
        } else {
          const code = fsErrorCode(error)
          entries.push([rel, "unreadable", code])
          recordEntryProblem(problems, "unreadable", rel, code)
        }
      }
    } else {
      entries.push([rel, "unverified", "not_regular_file"])
      recordEntryProblem(problems, "unverified", rel, "not_regular_file")
    }
    stats.entries += 1
  }
  return {
    root,
    digest: frameEntriesDigest("working-tree", entries),
    entries,
    paths,
    tracked,
    untracked,
    gitlinks,
    problems,
    stats,
  }
}

export function workingTreeDigest(repoRoot) {
  return scanWorkingTree(repoRoot).digest
}

// Ignored/generated files are excluded from the subject digest by design and
// are snapshotted separately around each check. They include ignored config and
// generated outputs matched by ignore rules; their relevance is unknown unless
// a caller's check effectively writes only ignored paths (`writes_ignored`) or
// violates a declared `read_only` class.
export function scanIgnored(repoRoot) {
  const root = realRoot(repoRoot)
  const paths = sortPaths(
    splitNul(git(root, ["ls-files", "--others", "--ignored", "--exclude-standard", "-z"])).filter(
      (rel) => !isExcludedManagedState(root, rel),
    ),
  )
  const snapshot = new Map()
  const entries = []
  const problems = { missing: [], unreadable: [], unverified: [] }
  const stats = { paths: paths.length, entries: 0, contentBytes: 0 }
  for (const rel of paths) {
    const abs = join(root, rel)
    let stat
    try {
      stat = lstatSync(abs)
    } catch (error) {
      if (isMissingError(error)) {
        snapshot.set(rel, "missing")
        entries.push([rel, "missing", ""])
        recordEntryProblem(problems, "missing", rel, fsErrorCode(error))
      } else {
        const code = fsErrorCode(error)
        snapshot.set(rel, `unreadable:${code}`)
        entries.push([rel, "unreadable", code])
        recordEntryProblem(problems, "unreadable", rel, code)
      }
      stats.entries += 1
      continue
    }
    if (stat.isSymbolicLink()) {
      try {
        const targetBytes = Buffer.from(readlinkSync(abs), "utf8")
        stats.contentBytes += targetBytes.length
        const value = `symlink:${sha256Bytes(targetBytes)}`
        snapshot.set(rel, value)
        entries.push([rel, "symlink", value])
      } catch (error) {
        if (isMissingError(error)) {
          snapshot.set(rel, "missing")
          entries.push([rel, "missing", ""])
          recordEntryProblem(problems, "missing", rel, fsErrorCode(error))
        } else {
          const code = fsErrorCode(error)
          snapshot.set(rel, `unreadable:${code}`)
          entries.push([rel, "unreadable", code])
          recordEntryProblem(problems, "unreadable", rel, code)
        }
      }
    } else if (stat.isFile()) {
      try {
        const bytes = readFileSync(abs)
        stats.contentBytes += bytes.length
        const mode = stat.mode & 0o111 ? "exec" : "file"
        const value = `${mode}:${sha256Bytes(bytes)}`
        snapshot.set(rel, value)
        entries.push([rel, mode, value])
      } catch (error) {
        if (isMissingError(error)) {
          snapshot.set(rel, "missing")
          entries.push([rel, "missing", ""])
          recordEntryProblem(problems, "missing", rel, fsErrorCode(error))
        } else {
          const code = fsErrorCode(error)
          snapshot.set(rel, `unreadable:${code}`)
          entries.push([rel, "unreadable", code])
          recordEntryProblem(problems, "unreadable", rel, code)
        }
      }
    } else {
      snapshot.set(rel, "unverified")
      entries.push([rel, "unverified", "not_regular_file"])
      recordEntryProblem(problems, "unverified", rel, "not_regular_file")
    }
    stats.entries += 1
  }
  return {
    root,
    paths,
    snapshot,
    entries,
    digest: frameEntriesDigest("ignored-snapshot", entries),
    problems,
    stats,
  }
}

export function resolveCommit(repoRoot, ref) {
  const root = realRoot(repoRoot)
  const sha = git(root, ["rev-parse", "--verify", `${ref}^{commit}`]).trim()
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error(`cannot resolve commit: ${ref}`)
  return sha
}

export function diffFiles(repoRoot, base, head) {
  const root = realRoot(repoRoot)
  const range = splitNul(git(root, ["diff", "--name-only", "-z", base, head]))
  const working = splitNul(git(root, ["diff", "--name-only", "-z", head]))
  const untracked = splitNul(git(root, ["ls-files", "--others", "--exclude-standard", "-z"]))
  return sortPaths(
    new Set(
      [...range, ...working, ...untracked].filter((rel) => !isExcludedManagedState(root, rel)),
    ),
  )
}

export function reviewedSubjectDigest({ base, head, workingTree, files }) {
  return digestOf({
    base,
    head,
    working_tree_digest: workingTree,
    diff_files: Array.isArray(files) ? files : [],
  })
}

export function parseSpec(repoRoot, specPath) {
  const root = realRoot(repoRoot)
  if (typeof specPath !== "string" || !specPath) throw new Error("--spec must be a repository-relative path")
  if (isAbsolute(specPath)) throw new Error("--spec must be a repository-relative path")
  if (specPath.includes("\0")) throw new Error("spec path contains NUL")
  const abs = resolve(root, specPath)
  if (!isInside(root, abs)) throw new Error(`spec path escapes repository: ${specPath}`)
  let stat
  try {
    stat = lstatSync(abs)
  } catch (error) {
    if (isMissingError(error)) throw new Error(`spec file not found: ${specPath}`)
    throw new Error(`spec file unreadable: ${specPath} (${fsErrorCode(error)})`)
  }
  let real
  try {
    real = realpathSync(abs)
  } catch (error) {
    if (isMissingError(error)) throw new Error(`spec file not found: ${specPath}`)
    throw new Error(`spec file unreadable: ${specPath} (${fsErrorCode(error)})`)
  }
  if (!isInside(root, real)) throw new Error(`spec path escapes repository: ${specPath}`)
  let bytes
  try {
    if (stat.isDirectory()) throw Object.assign(new Error("is a directory"), { code: "EISDIR" })
    bytes = readFileSync(abs)
  } catch (error) {
    if (isMissingError(error)) throw new Error(`spec file not found: ${specPath}`)
    throw new Error(`spec file unreadable: ${specPath} (${fsErrorCode(error)})`)
  }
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
    scope: sortPaths(new Set(scope)),
    criteria: criteria.map((item, index) => ({
      id: `AC-${index + 1}`,
      text_digest: sha256Bytes(Buffer.from(item.text, "utf8")),
    })),
  }
}

function normalizeDescriptors(input) {
  const list = Array.isArray(input)
    ? input
    : input && typeof input === "object" && Array.isArray(input.checks)
      ? input.checks
      : null
  if (!list) throw new Error("checks must be an array or {checks:[...]}")
  const ids = new Set()
  const effectClassDefaulted = new Set()
  const descriptors = list.map((descriptor, index) => {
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
    if (cwd.includes("\0")) throw new Error(`checks[${index}].cwd contains NUL`)
    const normalizedCwd = relative(".", cwd).split(sep).join("/") || "."
    if (normalizedCwd === ".." || normalizedCwd.startsWith("../")) {
      throw new Error(`checks[${index}].cwd escapes repository: ${cwd}`)
    }
    const timeoutMs = descriptor.timeoutMs ?? DEFAULT_TIMEOUT_MS
    if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > MAX_TIMEOUT_MS) {
      throw new Error(`checks[${index}].timeoutMs must be an integer 1-${MAX_TIMEOUT_MS}`)
    }
    const maxOutputBytes = descriptor.maxOutputBytes ?? MAX_OUTPUT_BYTES
    if (!Number.isInteger(maxOutputBytes) || maxOutputBytes < 1 || maxOutputBytes > MAX_OUTPUT_BYTES) {
      throw new Error(`checks[${index}].maxOutputBytes must be an integer 1-${MAX_OUTPUT_BYTES}`)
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
    let effectClass
    if (descriptor.effect_class === undefined) {
      effectClass = "unknown"
      effectClassDefaulted.add(descriptor.id)
    } else {
      if (typeof descriptor.effect_class !== "string" || !EFFECT_CLASSES.includes(descriptor.effect_class)) {
        throw new Error(`checks[${index}].effect_class must be one of ${EFFECT_CLASSES.join(", ")}`)
      }
      effectClass = descriptor.effect_class
    }
    const normalized = {
      id: descriptor.id,
      command: descriptor.command,
      args: [...descriptor.args],
      cwd: normalizedCwd,
      timeoutMs,
      maxOutputBytes,
      required: descriptor.required,
      effect_class: effectClass,
    }
    if (descriptor.approval !== undefined) normalized.approval = descriptor.approval
    if (descriptor.accepted_bases !== undefined) normalized.accepted_bases = [...descriptor.accepted_bases]
    return normalized
  })
  return { descriptors, effectClassDefaulted }
}

export function normalizeCheckDescriptors(input) {
  return normalizeDescriptors(input).descriptors
}

export function reviewPolicyDigest(specDigest, checks) {
  const normalized = normalizeCheckDescriptors(checks)
  return digestOf({ spec_digest: specDigest, checks: normalized })
}

function commandReceipt({
  descriptor,
  repoLabel,
  reviewedSubject,
  policyDigest,
  createdAt,
  outcome,
  message,
  exit = null,
  stdout = "",
  stderr = "",
}) {
  const stdoutDigest = sha256Bytes(Buffer.from(stdout, "utf8"))
  const stderrDigest = sha256Bytes(Buffer.from(stderr, "utf8"))
  return {
    schema_version: "1.0.0",
    id: `receipt-check-${descriptor.id}`,
    created_at: createdAt,
    producer: { ...PRODUCER },
    subject: { repo: repoLabel, base: null, tree: reviewedSubject },
    inputs: [
      {
        ref: `command:${descriptor.id}`,
        digest: digestOf({
          command: descriptor.command,
          args: descriptor.args,
          cwd: descriptor.cwd,
          timeout_ms: descriptor.timeoutMs,
          max_output_bytes: descriptor.maxOutputBytes,
          effect_class: descriptor.effect_class,
        }),
      },
      {
        ref: `effect_class:${descriptor.id}`,
        digest: digestOf({ effect_class: descriptor.effect_class }),
      },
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
  const rootReal = realRoot(repoRoot)
  const contained = resolveContainedRealPath(rootReal, descriptor.cwd, `check ${descriptor.id} cwd`)
  const result = spawnSync(descriptor.command, descriptor.args, {
    cwd: contained.real,
    encoding: "utf8",
    timeout: descriptor.timeoutMs,
    shell: false,
    maxBuffer: descriptor.maxOutputBytes,
  })
  if (result.error) {
    const code = result.error.code
    let message
    if (code === "ETIMEDOUT" || String(result.error.message ?? "").includes("ETIMEDOUT")) {
      message = `timeout after ${descriptor.timeoutMs}ms`
    } else if (code === "ENOBUFS" || String(result.error.message ?? "").includes("ENOBUFS")) {
      message = `max-buffer overflow: output exceeded ${descriptor.maxOutputBytes} bytes (ENOBUFS)`
    } else {
      message = `spawn error ${code ?? "unknown"}`
    }
    return {
      outcome: "error",
      message,
      stdout: result.stdout ?? "",
      stderr: result.stderr ?? "",
      exit: null,
    }
  }
  if (result.signal) {
    return {
      outcome: "error",
      message: `signal ${result.signal}`,
      stdout: result.stdout ?? "",
      stderr: result.stderr ?? "",
      exit: null,
    }
  }
  if (result.status === 0) {
    return { outcome: "pass", message: "exit 0", stdout: result.stdout ?? "", stderr: result.stderr ?? "", exit: 0 }
  }
  if (Number.isInteger(result.status)) {
    return {
      outcome: "fail",
      message: `exit ${result.status}`,
      stdout: result.stdout ?? "",
      stderr: result.stderr ?? "",
      exit: result.status,
    }
  }
  return {
    outcome: "error",
    message: "spawn error unknown",
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
    exit: null,
  }
}

function combineIgnoredProblems(before, after) {
  const problems = { missing: [], unreadable: [], unverified: [] }
  for (const bucket of ["missing", "unreadable", "unverified"]) {
    const seen = new Set()
    for (const item of [...before.problems[bucket], ...after.problems[bucket]]) {
      const key = `${item.path}\u0000${item.code}`
      if (seen.has(key)) continue
      seen.add(key)
      problems[bucket].push(item)
    }
  }
  return problems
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
  const root = realRoot(repoRoot)
  const baseSha = resolveCommit(root, base)
  const headSha = resolveCommit(root, head)
  const spec = parseSpec(root, specPath)
  const normalization = normalizeDescriptors(checks)
  const normalizedChecks = normalization.descriptors
  const policyDigest = reviewPolicyDigest(spec.digest, normalizedChecks)
  const files = diffFiles(root, baseSha, headSha)
  const initialScan = scanWorkingTree(root)
  const workingTree = initialScan.digest
  const reviewedSubject = reviewedSubjectDigest({ base: baseSha, head: headSha, workingTree, files })
  const repoLabel = basename(root)

  const reasons = []
  const disclosures = []
  const record = (entry) => {
    reasons.push(entry)
    disclosures.push(entry)
    return entry
  }
  let status = "complete"

  record({
    code: "ignored_input_closure_unknown",
    message:
      "ignored/generated config inputs are excluded from the subject digest; relevance is unknown and writes during checks are disclosed or incomplete per declared effect class",
  })
  record({
    code: "environment_identity_unknown",
    message: "environment identity is outside the v1 subject closure and is explicitly unknown (not a sandbox)",
  })
  record({
    code: "dependency_identity_unknown",
    message: "dependency identity (installed/generated dependencies) is outside the v1 subject closure and is explicitly unknown (not a sandbox)",
  })

  for (const descriptor of normalizedChecks) {
    const defaulted = normalization.effectClassDefaulted.has(descriptor.id)
    if (defaulted) {
      record({
        code: "effect_class_defaulted",
        predicate: descriptor.id,
        effect_class: descriptor.effect_class,
        defaulted: true,
        message: "effect_class omitted; treated as explicit unknown (disclosure only, not a sandbox)",
      })
    } else {
      record({
        code: "effect_class_declared",
        predicate: descriptor.id,
        effect_class: descriptor.effect_class,
        defaulted: false,
        message: `caller-declared effect_class ${descriptor.effect_class} (caller-authorized command, not a sandbox)`,
      })
    }
  }

  const recordScanProblems = (scan, predicate = null) => {
    const suffix = predicate ? ` during check ${predicate}` : ""
    if (scan.problems.missing.length > 0) {
      record({
        code: "working_tree_input_missing",
        ...(predicate ? { predicate } : {}),
        files: sortPaths(new Set(scan.problems.missing.map((item) => item.path))),
        details: scan.problems.missing,
        message: `working-tree path missing (ENOENT/ENOTDIR)${suffix}`,
      })
    }
    if (scan.problems.unreadable.length > 0) {
      record({
        code: "working_tree_input_unreadable",
        ...(predicate ? { predicate } : {}),
        files: sortPaths(new Set(scan.problems.unreadable.map((item) => item.path))),
        details: scan.problems.unreadable,
        message: `required working-tree input unreadable${suffix}`,
      })
    }
    if (scan.problems.unverified.length > 0) {
      record({
        code: "working_tree_input_unverified",
        ...(predicate ? { predicate } : {}),
        files: sortPaths(new Set(scan.problems.unverified.map((item) => item.path))),
        details: scan.problems.unverified,
        message: `required working-tree input unverified${suffix}`,
      })
      const submoduleDetails = scan.problems.unverified.filter(
        (item) => typeof item.kind === "string" && item.kind.startsWith("submodule_"),
      )
      if (submoduleDetails.length > 0) {
        const kinds = [...new Set(submoduleDetails.flatMap((item) => item.kind ? [item.kind] : []))]
        for (const kind of sortPaths(kinds)) {
          record({
            code: kind,
            ...(predicate ? { predicate } : {}),
            files: sortPaths(new Set(submoduleDetails.filter((item) => item.kind === kind).map((item) => item.path))),
            details: submoduleDetails.filter((item) => item.kind === kind),
            message: `submodule/gitlink nested content closure is unknown${suffix}`,
          })
        }
      }
    }
  }

  recordScanProblems(initialScan)
  const initialUnverifiable =
    initialScan.problems.unreadable.length > 0 || initialScan.problems.unverified.length > 0
  if (initialUnverifiable) status = "incomplete"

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
    if (initialUnverifiable) {
      reasons.push({
        code: "reuse_blocked_subject_unverifiable",
        receipt: receipt.id,
        message: "fresh receipt not reused because required subject inputs are unreadable or unverified",
      })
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
      predicates: matching.map((result) => result.id).sort(compareCodeUnits),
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
  for (const predicate of [...ambiguous].sort(compareCodeUnits)) {
    reasons.push({ code: "ambiguous_existing_receipt", predicate, message: "multiple fresh receipts provide this predicate" })
  }

  const evidence = [...validReceipts.filter((receipt) => [...reusedByCheck.values()].includes(receipt))]
  const executedIds = new Set()
  if (initialUnverifiable) {
    if (normalizedChecks.length > 0) {
      reasons.push({
        code: "checks_skipped_subject_unverifiable",
        predicates: normalizedChecks.map((descriptor) => descriptor.id),
        message: "required subject inputs are unreadable or unverified; descriptor commands were not run",
      })
    }
  } else {
    for (const descriptor of normalizedChecks) {
      if (reusedByCheck.has(descriptor.id)) continue
      let ignoredBefore
      try {
        ignoredBefore = scanIgnored(root)
      } catch (error) {
        reasons.push({
          code: "ignored_snapshot_failed",
          predicate: descriptor.id,
          message: error.message,
        })
        evidence.push(
          commandReceipt({
            descriptor,
            repoLabel,
            reviewedSubject,
            policyDigest,
            createdAt,
            outcome: "error",
            message: "ignored_snapshot_failed",
            exit: null,
            stdout: "",
            stderr: "",
          }),
        )
        status = "incomplete"
        break
      }
      const result = runDescriptor(root, descriptor)
      executedIds.add(descriptor.id)
      let afterScan
      let afterFiles
      let ignoredAfter
      try {
        afterScan = scanWorkingTree(root)
        afterFiles = diffFiles(root, baseSha, headSha)
        ignoredAfter = scanIgnored(root)
      } catch (error) {
        reasons.push({
          code: "subject_verification_failed",
          predicate: descriptor.id,
          message: error.message,
        })
        evidence.push(
          commandReceipt({
            descriptor,
            repoLabel,
            reviewedSubject,
            policyDigest,
            createdAt,
            outcome: "error",
            message: "subject_verification_failed",
            exit: null,
            stdout: "",
            stderr: "",
          }),
        )
        status = "incomplete"
        break
      }

      let outcome = result.outcome
      let message = result.message
      let exit = result.exit
      const stdout = result.stdout
      const stderr = result.stderr

      const afterUnverifiable =
        afterScan.problems.unreadable.length > 0 || afterScan.problems.unverified.length > 0
      if (afterUnverifiable) {
        recordScanProblems(afterScan, descriptor.id)
        status = "incomplete"
        if (outcome === "pass") {
          outcome = "error"
          message = "working_tree_input_unreadable_or_unverified"
          exit = null
        }
      }

      const ignoredProblems = combineIgnoredProblems(ignoredBefore, ignoredAfter)
      if (ignoredProblems.missing.length > 0) {
        record({
          code: "ignored_input_missing",
          predicate: descriptor.id,
          files: sortPaths(new Set(ignoredProblems.missing.map((item) => item.path))),
          details: ignoredProblems.missing,
          message: "ignored path listed by git was missing (ENOENT/ENOTDIR) during snapshot",
        })
      }
      if (ignoredProblems.unreadable.length > 0 || ignoredProblems.unverified.length > 0) {
        if (ignoredProblems.unreadable.length > 0) {
          record({
            code: "ignored_input_unreadable",
            predicate: descriptor.id,
            files: sortPaths(new Set(ignoredProblems.unreadable.map((item) => item.path))),
            details: ignoredProblems.unreadable,
            message: "required ignored input unreadable during snapshot",
          })
        }
        if (ignoredProblems.unverified.length > 0) {
          record({
            code: "ignored_input_unverified",
            predicate: descriptor.id,
            files: sortPaths(new Set(ignoredProblems.unverified.map((item) => item.path))),
            details: ignoredProblems.unverified,
            message: "ignored input unverified during snapshot",
          })
        }
        status = "incomplete"
        outcome = "error"
        message = ignoredProblems.unreadable.length > 0 ? "ignored_input_unreadable" : "ignored_input_unverified"
        exit = null
      }

      const ignoredPaths = sortPaths(new Set([...ignoredBefore.snapshot.keys(), ...ignoredAfter.snapshot.keys()]))
      const writtenIgnored = ignoredPaths.filter(
        (path) => ignoredBefore.snapshot.get(path) !== ignoredAfter.snapshot.get(path),
      )
      if (writtenIgnored.length > 0) {
        reasons.push({
          code: "ignored_artifact_written",
          predicate: descriptor.id,
          files: writtenIgnored,
        })
        if (descriptor.effect_class === "read_only") {
          reasons.push({
            code: "read_only_effect_violation",
            predicate: descriptor.id,
            files: writtenIgnored,
            message: "descriptor declared read_only but wrote ignored paths",
          })
          status = "incomplete"
          outcome = "error"
          message = "read_only_effect_violation"
          exit = null
        }
      }

      const afterSubject = reviewedSubjectDigest({
        base: baseSha,
        head: headSha,
        workingTree: afterScan.digest,
        files: afterFiles,
      })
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
          outcome,
          message,
          exit,
          stdout,
          stderr,
        }),
      )
    }
  }

  const uniqueEvidence = [...new Map(evidence.map((receipt) => [receipt.id, receipt])).values()].sort((a, b) =>
    compareCodeUnits(a.id, b.id),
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
    collection: {
      status,
      reasons,
      disclosures,
      closure: {
        subject: "tracked_and_untracked_working_tree_plus_range_diff",
        symlinks: "link_path_and_target_string_only",
        gitlinks: "index_sha_nested_head_clean_or_unverified_when_dirty_uninitialized_or_unreadable",
        ignored_generated_config: "excluded_from_subject_snapshotted_around_checks",
        environment_identity: "unknown",
        dependency_identity: "unknown",
        ignored_relevant_closure: "unknown",
        sandbox: "none",
      },
      executed_ids: sortPaths(executedIds),
    },
    trusted_producers: [...(Array.isArray(trustedProducers) ? trustedProducers : [])],
  }
}
