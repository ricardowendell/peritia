// src/adapters/evidence/git-observation.ts — bounded Git/subprocess observation
// and review collector orchestration (SPEC-0127, SPEC-0175, SPEC-0202).
//
// Reads a git range, spec and explicit caller-authorized check descriptors;
// never writes source, never uses a shell, never installs or opens the network.
// Paths are exact Git/NUL paths (no trimming), ordering is locale-independent
// UTF-16 code-unit ordering, and digest framing is length-prefixed. Git and
// check processes run with explicit output/timeout bounds and explicit fault
// outcomes; filesystem reads delegate to the bounded filesystem-io adapter.
// Embedded receipts are canonical EvidenceReceipts bound to the reviewed
// subject and policy digest. Before/after snapshots are NOT a sandbox: they
// detect persistent subject changes and ignored writes but cannot prevent
// arbitrary command side effects or detect change-and-restore mutations.

import { spawnSync, type SpawnSyncOptionsWithStringEncoding } from "node:child_process"
import { createHash } from "node:crypto"
import { basename, delimiter, isAbsolute, join, relative, resolve, sep } from "node:path"
import {
  DEFAULT_ORACLE,
  ISOLATED_WORKSPACE_AVAILABILITY,
  ISOLATION_POLICIES,
  UNDECLARED_INPUT_IDENTITY,
  createExecutionFact,
  environmentIdentity,
  evaluateExitOracle,
  formatOracleAssertions,
  inputIdentity,
  normalizeOracle,
  receiptCompatibility,
  receiptIdentityInputs,
  toolIdentity,
  type EnvironmentIdentity,
  type ExecutionFact,
  type InputIdentity,
  type OracleDeclaration,
  type ReceiptIdentityInput,
  type ToolIdentity,
} from "../../capabilities/check/facts.ts"
import { canonicalJsonDigestOf } from "../../capabilities/evidence/bundle.ts"
import { EVIDENCE_BASES, type EvidenceBasis } from "../../capabilities/evidence/contract.ts"
import { validateReceipt } from "../../capabilities/evidence/eligibility.ts"
import { digestOf, validatePacket } from "../../capabilities/evidence/review-gate.ts"
import { asListForCorpus, parseFrontmatter, section } from "../../kernel/contracts/markdown.ts"
import {
  EvidenceFilesystemError,
  errorMessageText,
  fsErrorCode,
  isExcludedManagedState,
  isInside,
  isMissingError,
  lstatPath,
  observePathEntry,
  readFileBytesBounded,
  realpathPath,
  realRoot,
  resolveContainedRealPath,
  storeErrorCode,
} from "./filesystem-io.ts"

export const COLLECTOR_VERSION = "1.0.0"
export const DEFAULT_TIMEOUT_MS = 120_000
export const MAX_TIMEOUT_MS = 600_000
export const MAX_OUTPUT_BYTES = 10 * 1024 * 1024
export const GIT_MAX_BUFFER = 50 * 1024 * 1024
export const GIT_TIMEOUT_MS = 120_000

export type EffectClass = "read_only" | "writes_ignored" | "unknown"
export const EFFECT_CLASSES: ReadonlyArray<EffectClass> = Object.freeze([
  "read_only",
  "writes_ignored",
  "unknown",
])
export const PRODUCER = Object.freeze({ name: "review-collector", version: COLLECTOR_VERSION })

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
  "env_allowlist",
  "oracle",
  "isolation",
  "dependency_paths",
  "input_paths",
]
const FRAME_VERSION = "review-collector:v2"

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

function sha256Bytes(bytes: Buffer): string {
  return `sha256:${createHash("sha256").update(bytes).digest("hex")}`
}

function compareCodeUnits(a: unknown, b: unknown): number {
  const left = String(a)
  const right = String(b)
  if (left === right) return 0
  return left < right ? -1 : 1
}

function sortPaths(paths: Iterable<string>): string[] {
  return [...paths].sort(compareCodeUnits)
}

// Exact Git/NUL paths: never trim whitespace, tabs, newlines or Unicode. A NUL
// byte cannot occur in a POSIX path, so it is a real separator; only the
// trailing terminator creates an empty final field.
function splitNul(text: unknown): string[] {
  const value = String(text ?? "")
  if (value === "") return []
  const fields = value.split("\0")
  if (fields.length > 0 && fields[fields.length - 1] === "") fields.pop()
  return fields.filter((field) => field.length > 0)
}

// Length-prefixed framing: each field is `<byte-length>:<bytes>`, so newlines,
// whitespace, tabs, colons or NUL-like content cannot collide or emulate a
// separator between fields or entries.
export function frameEntriesDigest(domain: unknown, entries: unknown): string {
  const hash = createHash("sha256")
  const updateSized = (value: unknown): void => {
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

type RawProcess = {
  hasError: boolean
  errorCode: string | null
  errorMessage: string | null
  signal: string | null
  status: number | null
  stdout: string
  stderr: string
}

function runRawProcess(
  command: string,
  args: readonly string[],
  options: {
    cwd?: string
    timeoutMs?: number
    maxOutputBytes: number
    env?: NodeJS.ProcessEnv
  },
): RawProcess {
  const spawnOptions: SpawnSyncOptionsWithStringEncoding = {
    encoding: "utf8",
    maxBuffer: options.maxOutputBytes,
    shell: false,
    ...(options.cwd === undefined ? {} : { cwd: options.cwd }),
    ...(options.timeoutMs === undefined ? {} : { timeout: options.timeoutMs }),
    ...(options.env === undefined ? {} : { env: options.env }),
  }
  const result = spawnSync(command, [...args], spawnOptions)
  const error = result.error
  return {
    hasError: error !== undefined && error !== null,
    errorCode: error === undefined || error === null ? null : storeErrorCode(error),
    errorMessage: error === undefined || error === null ? null : errorMessageText(error) ?? null,
    signal: result.signal === undefined || result.signal === null ? null : String(result.signal),
    status: result.status === undefined || result.status === null ? null : result.status,
    stdout: typeof result.stdout === "string" ? result.stdout : "",
    stderr: typeof result.stderr === "string" ? result.stderr : "",
  }
}

// Locale-independent environment for fixed Git observation commands; no shell
// and no interactive credential prompt.
function gitEnvironment(): NodeJS.ProcessEnv {
  return {
    ...process.env,
    LC_ALL: "C",
    LANG: "C",
    GIT_TERMINAL_PROMPT: "0",
  }
}

export type GitFault = "spawn-error" | "timeout" | "output-limit" | "signal"

export type GitCommandResult =
  | { ok: true; status: number; stdout: string; stderr: string }
  | {
      ok: false
      fault: GitFault
      code: string | null
      signal: string | null
      message: string
      stdout: string
      stderr: string
    }

// Fixed-argument bounded Git observation used by both the review collector and
// the project-local evidence store root observation.
export function runGitCommand({
  dir,
  args,
  maxOutputBytes = GIT_MAX_BUFFER,
  timeoutMs = GIT_TIMEOUT_MS,
}: {
  dir: string
  args: readonly string[]
  maxOutputBytes?: number
  timeoutMs?: number
}): GitCommandResult {
  const raw = runRawProcess("git", ["-C", dir, ...args], {
    maxOutputBytes,
    timeoutMs,
    env: gitEnvironment(),
  })
  if (raw.hasError) {
    const code = raw.errorCode ?? "error"
    const message = raw.errorMessage ?? code
    const fault: GitFault =
      code === "ENOBUFS" || message.includes("ENOBUFS")
        ? "output-limit"
        : code === "ETIMEDOUT" || message.includes("ETIMEDOUT")
          ? "timeout"
          : "spawn-error"
    return {
      ok: false,
      fault,
      code: raw.errorCode,
      signal: null,
      message,
      stdout: raw.stdout,
      stderr: raw.stderr,
    }
  }
  if (raw.signal !== null) {
    return {
      ok: false,
      fault: "signal",
      code: null,
      signal: raw.signal,
      message: `signal ${raw.signal}`,
      stdout: raw.stdout,
      stderr: raw.stderr,
    }
  }
  if (raw.status === null) {
    return {
      ok: false,
      fault: "spawn-error",
      code: null,
      signal: null,
      message: "git exited without status",
      stdout: raw.stdout,
      stderr: raw.stderr,
    }
  }
  return { ok: true, status: raw.status, stdout: raw.stdout, stderr: raw.stderr }
}

function lastLine(text: string, fallback: string): string {
  const detail = (text || fallback).trim().split("\n").pop()
  return detail ?? fallback
}

function git(repoRoot: string, args: readonly string[]): string {
  const result = runGitCommand({
    dir: repoRoot,
    args,
    maxOutputBytes: GIT_MAX_BUFFER,
    timeoutMs: GIT_TIMEOUT_MS,
  })
  if (!result.ok) {
    if (result.fault === "signal") {
      throw new Error(`git ${args.join(" ")} failed: signal ${result.signal ?? "unknown"}`)
    }
    let reason: string
    if (result.fault === "output-limit") {
      reason = `output limit exceeded (${GIT_MAX_BUFFER} bytes)`
    } else if (result.fault === "timeout") {
      reason = result.code ?? "ETIMEDOUT"
    } else {
      reason = result.code ?? result.message
    }
    throw new Error(`git ${args.join(" ")} failed: ${reason}`)
  }
  if (result.status !== 0) {
    const detail = lastLine(result.stderr || result.stdout, `exit ${result.status}`)
    throw new Error(`git ${args.join(" ")} failed: ${detail}`)
  }
  return result.stdout
}

type NestedGitResult =
  | { ok: true; stdout: string }
  | { ok: false; code: string; message: string }

function nestedGit(abs: string, args: readonly string[]): NestedGitResult {
  const result = runGitCommand({
    dir: abs,
    args,
    maxOutputBytes: MAX_OUTPUT_BYTES,
    timeoutMs: GIT_TIMEOUT_MS,
  })
  if (!result.ok) {
    if (result.fault === "signal") {
      return {
        ok: false,
        code: `signal:${result.signal ?? "unknown"}`,
        message: `signal ${result.signal ?? "unknown"}`,
      }
    }
    if (result.fault === "output-limit") {
      return { ok: false, code: "ENOBUFS", message: result.message }
    }
    if (result.fault === "timeout") {
      return { ok: false, code: result.code ?? "ETIMEDOUT", message: result.message }
    }
    return { ok: false, code: result.code ?? "error", message: result.message }
  }
  if (result.status !== 0) {
    return {
      ok: false,
      code: `exit:${result.status}`,
      message: lastLine(result.stderr || result.stdout, `exit ${result.status}`),
    }
  }
  return { ok: true, stdout: result.stdout }
}

export type ProblemBucket = "missing" | "unreadable" | "unverified"
export type ProblemItem = { path: string; code: string; kind?: string | undefined }
export type ProblemBuckets = {
  missing: ProblemItem[]
  unreadable: ProblemItem[]
  unverified: ProblemItem[]
}
export type EntryTuple = [string, string, string]

export type WorkingTreeScan = {
  root: string
  digest: string
  entries: EntryTuple[]
  paths: string[]
  tracked: string[]
  untracked: string[]
  gitlinks: Map<string, string>
  problems: ProblemBuckets
  stats: { paths: number; gitlinks: number; entries: number; contentBytes: number }
}

export type IgnoredScan = {
  root: string
  paths: string[]
  snapshot: Map<string, string>
  entries: EntryTuple[]
  digest: string
  problems: ProblemBuckets
  stats: { paths: number; entries: number; contentBytes: number }
}

type StageRecord = { mode: string; sha: string; stage: string; path: string }

function parseStageRecords(text: string): StageRecord[] {
  const records = splitNul(text)
  return records.map((record) => {
    const tab = record.indexOf("\t")
    if (tab < 0) throw new Error("git ls-files --stage returned a malformed NUL record")
    const header = record.slice(0, tab)
    const path = record.slice(tab + 1)
    const parts = header.split(" ")
    const mode = parts[0]
    const sha = parts[1]
    const stage = parts[2]
    if (!mode || !sha || !stage) throw new Error("git ls-files --stage returned a malformed header")
    return { mode, sha, stage, path }
  })
}

type GitlinkScan = {
  kind: string
  value: string
  problem?: { bucket: ProblemBucket; kind: string; code: string }
}

// Submodule/gitlink semantics: the index gitlink commit is always part of the
// subject; a clean nested checkout contributes its HEAD and clean status. A
// dirty, missing or unreadable nested checkout has unknown nested content
// closure, so it is marked unverified (collection becomes incomplete) instead
// of being silently treated as unchanged.
function scanGitlink(
  root: string,
  rel: string,
  indexSha: string,
  stats: { contentBytes: number },
): GitlinkScan {
  const abs = join(root, rel)
  let stat
  try {
    stat = lstatPath(abs)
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

function recordEntryProblem(
  problems: ProblemBuckets,
  kind: string,
  rel: string,
  code: string,
): void {
  const bucket: ProblemBucket =
    kind === "missing" ? "missing" : kind === "unreadable" ? "unreadable" : "unverified"
  problems[bucket].push({ path: rel, code })
}

// Read the exact working-tree subject: tracked + untracked non-ignored paths.
// A missing tracked path is an explicit observable state; unreadable/erroring
// inputs are distinguished from missing and reported to the caller.
export function scanWorkingTree(repoRoot: string): WorkingTreeScan {
  const root = realRoot(repoRoot)
  const tracked = splitNul(git(root, ["ls-files", "-z"])).filter(
    (rel) => !isExcludedManagedState(root, rel),
  )
  const untracked = splitNul(git(root, ["ls-files", "--others", "--exclude-standard", "-z"])).filter(
    (rel) => !isExcludedManagedState(root, rel),
  )
  const stageRecords = parseStageRecords(git(root, ["ls-files", "--stage", "-z"]))
  const gitlinks = new Map<string, string>()
  for (const record of stageRecords) {
    if (record.mode === "160000" && !isExcludedManagedState(root, record.path)) {
      gitlinks.set(record.path, record.sha)
    }
  }
  const paths = sortPaths(new Set([...tracked, ...untracked]))
  const entries: EntryTuple[] = []
  const problems: ProblemBuckets = { missing: [], unreadable: [], unverified: [] }
  const stats = { paths: paths.length, gitlinks: gitlinks.size, entries: 0, contentBytes: 0 }
  for (const rel of paths) {
    const abs = join(root, rel)
    if (gitlinks.has(rel)) {
      const indexSha = gitlinks.get(rel)
      if (indexSha !== undefined) {
        const scanned = scanGitlink(root, rel, indexSha, stats)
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
    }
    const observed = observePathEntry(abs)
    if (observed.kind === "missing") {
      entries.push([rel, "missing", ""])
      recordEntryProblem(problems, "missing", rel, observed.code)
    } else if (observed.kind === "unreadable") {
      entries.push([rel, "unreadable", observed.code])
      recordEntryProblem(problems, "unreadable", rel, observed.code)
    } else if (observed.kind === "symlink") {
      stats.contentBytes += observed.contentBytes
      entries.push([rel, "symlink", observed.digest])
    } else if (observed.kind === "directory") {
      entries.push([rel, "dir", ""])
    } else if (observed.kind === "file") {
      stats.contentBytes += observed.contentBytes
      entries.push([rel, observed.mode, observed.digest])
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

export function workingTreeDigest(repoRoot: string): string {
  return scanWorkingTree(repoRoot).digest
}

// Ignored/generated files are excluded from the subject digest by design and
// are snapshotted separately around each check. They include ignored config and
// generated outputs matched by ignore rules; their relevance is unknown unless
// a caller's check effectively writes only ignored paths (`writes_ignored`) or
// violates a declared `read_only` class.
export function scanIgnored(repoRoot: string): IgnoredScan {
  const root = realRoot(repoRoot)
  const paths = sortPaths(
    splitNul(
      git(root, ["ls-files", "--others", "--ignored", "--exclude-standard", "-z"]),
    ).filter((rel) => !isExcludedManagedState(root, rel)),
  )
  const snapshot = new Map<string, string>()
  const entries: EntryTuple[] = []
  const problems: ProblemBuckets = { missing: [], unreadable: [], unverified: [] }
  const stats = { paths: paths.length, entries: 0, contentBytes: 0 }
  for (const rel of paths) {
    const abs = join(root, rel)
    const observed = observePathEntry(abs)
    if (observed.kind === "missing") {
      snapshot.set(rel, "missing")
      entries.push([rel, "missing", ""])
      recordEntryProblem(problems, "missing", rel, observed.code)
    } else if (observed.kind === "unreadable") {
      snapshot.set(rel, `unreadable:${observed.code}`)
      entries.push([rel, "unreadable", observed.code])
      recordEntryProblem(problems, "unreadable", rel, observed.code)
    } else if (observed.kind === "symlink") {
      stats.contentBytes += observed.contentBytes
      const value = `symlink:${observed.digest}`
      snapshot.set(rel, value)
      entries.push([rel, "symlink", value])
    } else if (observed.kind === "file") {
      stats.contentBytes += observed.contentBytes
      const value = `${observed.mode}:${observed.digest}`
      snapshot.set(rel, value)
      entries.push([rel, observed.mode, value])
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

export function resolveCommit(repoRoot: string, ref: unknown): string {
  const root = realRoot(repoRoot)
  const sha = git(root, ["rev-parse", "--verify", `${String(ref)}^{commit}`]).trim()
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error(`cannot resolve commit: ${String(ref)}`)
  return sha
}

export function diffFiles(repoRoot: string, base: unknown, head: unknown): string[] {
  const root = realRoot(repoRoot)
  const range = splitNul(git(root, ["diff", "--name-only", "-z", String(base), String(head)]))
  const working = splitNul(git(root, ["diff", "--name-only", "-z", String(head)]))
  const untracked = splitNul(git(root, ["ls-files", "--others", "--exclude-standard", "-z"]))
  return sortPaths(
    new Set(
      [...range, ...working, ...untracked].filter((rel) => !isExcludedManagedState(root, rel)),
    ),
  )
}

export function reviewedSubjectDigest({
  base,
  head,
  workingTree,
  files,
}: {
  base: unknown
  head: unknown
  workingTree: unknown
  files: unknown
}): string {
  return digestOf({
    base,
    head,
    working_tree_digest: workingTree,
    diff_files: Array.isArray(files) ? files : [],
  })
}

export type ParsedSpec = {
  id: string
  digest: string
  scope: string[]
  criteria: Array<{ id: string; text_digest: string }>
}

export function parseSpec(repoRoot: string, specPath: unknown): ParsedSpec {
  const root = realRoot(repoRoot)
  if (typeof specPath !== "string" || !specPath) {
    throw new Error("--spec must be a repository-relative path")
  }
  if (isAbsolute(specPath)) throw new Error("--spec must be a repository-relative path")
  if (specPath.includes("\0")) throw new Error("spec path contains NUL")
  const abs = resolve(root, specPath)
  if (!isInside(root, abs)) throw new Error(`spec path escapes repository: ${specPath}`)
  let stat
  try {
    stat = lstatPath(abs)
  } catch (error) {
    if (isMissingError(error)) throw new Error(`spec file not found: ${specPath}`)
    throw new Error(`spec file unreadable: ${specPath} (${fsErrorCode(error)})`)
  }
  let real: string
  try {
    real = realpathPath(abs)
  } catch (error) {
    if (isMissingError(error)) throw new Error(`spec file not found: ${specPath}`)
    throw new Error(`spec file unreadable: ${specPath} (${fsErrorCode(error)})`)
  }
  if (!isInside(root, real)) throw new Error(`spec path escapes repository: ${specPath}`)
  let bytes: Buffer
  try {
    if (stat.isDirectory()) throw new EvidenceFilesystemError("is a directory", "EISDIR")
    bytes = readFileBytesBounded(abs)
  } catch (error) {
    if (isMissingError(error)) throw new Error(`spec file not found: ${specPath}`)
    throw new Error(`spec file unreadable: ${specPath} (${fsErrorCode(error)})`)
  }
  const text = bytes.toString("utf8")
  const { data, body, error: frontmatterError } = parseFrontmatter(text)
  if (frontmatterError) throw new Error(`spec frontmatter: ${frontmatterError}`)
  const id = typeof data.id === "string" && data.id ? data.id : null
  if (!id) throw new Error(`spec ${specPath} has no id`)
  const scope = asListForCorpus(data.files)
    .map((item) => String(item).trim().replace(/^\.\//, ""))
    .filter(Boolean)
  if (scope.length === 0) throw new Error(`spec ${id} declares no files: scope`)
  const acSection = section(body, "Acceptance Criteria")
  if (!acSection) throw new Error(`spec ${id} has no Acceptance Criteria section`)
  const criteria: Array<{ text: string }> = []
  let current: string | null = null
  const flush = (): void => {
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
      const matched = numbered ?? bullet
      current = matched?.[1] ?? ""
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

export type NormalizedCheckDescriptor = {
  id: string
  command: string
  args: string[]
  cwd: string
  timeoutMs: number
  maxOutputBytes: number
  required: boolean
  effect_class: EffectClass
  approval?: boolean
  accepted_bases?: EvidenceBasis[]
  env_allowlist?: string[]
  oracle?: OracleDeclaration
  isolation?: "none" | "required"
  dependency_paths?: string[]
  input_paths?: string[]
}

function isRecordValue(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string")
}

function isEffectClass(value: unknown): value is EffectClass {
  return EFFECT_CLASSES.some((entry) => entry === value)
}

function isEvidenceBasis(value: unknown): value is EvidenceBasis {
  return EVIDENCE_BASES.some((entry) => entry === value)
}

function validateAcceptedBases(value: unknown, index: number): EvidenceBasis[] {
  if (!Array.isArray(value) || value.length === 0 || !value.every(isEvidenceBasis)) {
    throw new Error(
      `checks[${index}].accepted_bases must use ${EVIDENCE_BASES.join(", ")}`,
    )
  }
  const accepted: EvidenceBasis[] = []
  for (const item of value) {
    if (isEvidenceBasis(item)) accepted.push(item)
  }
  return accepted
}

function validateEnvAllowlist(value: unknown, index: number): string[] {
  if (!Array.isArray(value)) {
    throw new Error(`checks[${index}].env_allowlist must be an array of variable names`)
  }
  const names = new Set<string>()
  for (const item of value) {
    if (typeof item !== "string" || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(item)) {
      throw new Error(
        `checks[${index}].env_allowlist must contain valid environment variable names`,
      )
    }
    if (names.has(item)) {
      throw new Error(`checks[${index}].env_allowlist contains duplicate name ${item}`)
    }
    names.add(item)
  }
  return sortPaths(names)
}

function validateIsolation(value: unknown, index: number): "none" | "required" {
  if (value !== "none" && value !== "required") {
    throw new Error(
      `checks[${index}].isolation must be one of ${ISOLATION_POLICIES.join(", ")}`,
    )
  }
  return value
}

function validateDeclaredPaths(
  value: unknown,
  field: "dependency_paths" | "input_paths",
  index: number,
): string[] {
  if (!Array.isArray(value)) {
    throw new Error(`checks[${index}].${field} must be an array of repository-relative paths`)
  }
  const paths = new Set<string>()
  for (const item of value) {
    if (typeof item !== "string" || item.length === 0) {
      throw new Error(`checks[${index}].${field} paths must be non-empty strings`)
    }
    if (item.includes("\0")) {
      throw new Error(`checks[${index}].${field} path contains NUL`)
    }
    if (isAbsolute(item)) {
      throw new Error(`checks[${index}].${field} path must be relative: ${item}`)
    }
    const normalized = relative(".", item).split(sep).join("/") || "."
    if (normalized === "." || normalized === ".." || normalized.startsWith("../")) {
      throw new Error(`checks[${index}].${field} path escapes repository: ${item}`)
    }
    if (paths.has(normalized)) {
      throw new Error(`checks[${index}].${field} has duplicate path ${normalized}`)
    }
    paths.add(normalized)
  }
  return sortPaths(paths)
}

function normalizeDescriptors(input: unknown): {
  descriptors: NormalizedCheckDescriptor[]
  effectClassDefaulted: Set<string>
} {
  const list = Array.isArray(input)
    ? input
    : isRecordValue(input) && Array.isArray(input.checks)
      ? input.checks
      : null
  if (!list) throw new Error("checks must be an array or {checks:[...]}")
  const ids = new Set<string>()
  const effectClassDefaulted = new Set<string>()
  const descriptors: NormalizedCheckDescriptor[] = []
  for (let index = 0; index < list.length; index += 1) {
    const descriptor: unknown = list[index]
    if (!isRecordValue(descriptor)) {
      throw new Error(`checks[${index}] must be an object`)
    }
    for (const key of Object.keys(descriptor)) {
      if (!DESCRIPTOR_KEYS.includes(key)) throw new Error(`checks[${index}] has unknown field ${key}`)
    }
    const rawId = descriptor.id
    if (typeof rawId !== "string" || !rawId) throw new Error(`checks[${index}].id must be non-empty`)
    if (ids.has(rawId)) throw new Error(`duplicate check id ${rawId}`)
    ids.add(rawId)
    const rawCommand = descriptor.command
    if (typeof rawCommand !== "string" || !rawCommand) {
      throw new Error(`checks[${index}].command must be non-empty`)
    }
    const rawArgs = descriptor.args
    if (!isStringArray(rawArgs)) {
      throw new Error(`checks[${index}].args must be an array of strings`)
    }
    const rawCwd = descriptor.cwd ?? "."
    if (typeof rawCwd !== "string" || !rawCwd || isAbsolute(rawCwd)) {
      throw new Error(`checks[${index}].cwd must be a relative path inside the repository`)
    }
    if (rawCwd.includes("\0")) throw new Error(`checks[${index}].cwd contains NUL`)
    const normalizedCwd = relative(".", rawCwd).split(sep).join("/") || "."
    if (normalizedCwd === ".." || normalizedCwd.startsWith("../")) {
      throw new Error(`checks[${index}].cwd escapes repository: ${rawCwd}`)
    }
    const rawTimeoutMs = descriptor.timeoutMs ?? DEFAULT_TIMEOUT_MS
    if (
      typeof rawTimeoutMs !== "number" ||
      !Number.isInteger(rawTimeoutMs) ||
      rawTimeoutMs < 1 ||
      rawTimeoutMs > MAX_TIMEOUT_MS
    ) {
      throw new Error(`checks[${index}].timeoutMs must be an integer 1-${MAX_TIMEOUT_MS}`)
    }
    const rawMaxOutputBytes = descriptor.maxOutputBytes ?? MAX_OUTPUT_BYTES
    if (
      typeof rawMaxOutputBytes !== "number" ||
      !Number.isInteger(rawMaxOutputBytes) ||
      rawMaxOutputBytes < 1 ||
      rawMaxOutputBytes > MAX_OUTPUT_BYTES
    ) {
      throw new Error(
        `checks[${index}].maxOutputBytes must be an integer 1-${MAX_OUTPUT_BYTES}`,
      )
    }
    const rawRequired = descriptor.required
    if (typeof rawRequired !== "boolean") throw new Error(`checks[${index}].required must be boolean`)
    let approval: boolean | undefined
    if (descriptor.approval !== undefined) {
      if (typeof descriptor.approval !== "boolean") {
        throw new Error(`checks[${index}].approval must be boolean`)
      }
      approval = descriptor.approval
    }
    const acceptedBases =
      descriptor.accepted_bases === undefined
        ? undefined
        : validateAcceptedBases(descriptor.accepted_bases, index)
    let effectClass: EffectClass
    if (descriptor.effect_class === undefined) {
      effectClass = "unknown"
      effectClassDefaulted.add(rawId)
    } else {
      if (!isEffectClass(descriptor.effect_class)) {
        throw new Error(
          `checks[${index}].effect_class must be one of ${EFFECT_CLASSES.join(", ")}`,
        )
      }
      effectClass = descriptor.effect_class
    }
    const envAllowlist =
      descriptor.env_allowlist === undefined
        ? undefined
        : validateEnvAllowlist(descriptor.env_allowlist, index)
    const oracle =
      descriptor.oracle === undefined ? undefined : normalizeOracle(descriptor.oracle)
    const isolation =
      descriptor.isolation === undefined
        ? undefined
        : validateIsolation(descriptor.isolation, index)
    const dependencyPaths =
      descriptor.dependency_paths === undefined
        ? undefined
        : validateDeclaredPaths(descriptor.dependency_paths, "dependency_paths", index)
    const inputPaths =
      descriptor.input_paths === undefined
        ? undefined
        : validateDeclaredPaths(descriptor.input_paths, "input_paths", index)
    const normalized: NormalizedCheckDescriptor = {
      id: rawId,
      command: rawCommand,
      args: [...rawArgs],
      cwd: normalizedCwd,
      timeoutMs: rawTimeoutMs,
      maxOutputBytes: rawMaxOutputBytes,
      required: rawRequired,
      effect_class: effectClass,
      ...(approval !== undefined ? { approval } : {}),
      ...(acceptedBases !== undefined ? { accepted_bases: acceptedBases } : {}),
      ...(envAllowlist !== undefined ? { env_allowlist: envAllowlist } : {}),
      ...(oracle !== undefined ? { oracle } : {}),
      ...(isolation !== undefined ? { isolation } : {}),
      ...(dependencyPaths !== undefined ? { dependency_paths: dependencyPaths } : {}),
      ...(inputPaths !== undefined ? { input_paths: inputPaths } : {}),
    }
    descriptors.push(normalized)
  }
  return { descriptors, effectClassDefaulted }
}

export function normalizeCheckDescriptors(input: unknown): NormalizedCheckDescriptor[] {
  return normalizeDescriptors(input).descriptors
}

export function reviewPolicyDigest(specDigest: unknown, checks: unknown): string {
  const normalized = normalizeCheckDescriptors(checks)
  return digestOf({ spec_digest: specDigest, checks: normalized })
}

function commandInputDigest(descriptor: NormalizedCheckDescriptor): string {
  return digestOf({
    command: descriptor.command,
    args: descriptor.args,
    cwd: descriptor.cwd,
    timeout_ms: descriptor.timeoutMs,
    max_output_bytes: descriptor.maxOutputBytes,
    effect_class: descriptor.effect_class,
  })
}

function effectClassInputDigest(descriptor: NormalizedCheckDescriptor): string {
  return digestOf({ effect_class: descriptor.effect_class })
}

function baseReceiptInputs(descriptor: NormalizedCheckDescriptor): ReceiptIdentityInput[] {
  return [
    { ref: `command:${descriptor.id}`, digest: commandInputDigest(descriptor) },
    { ref: `effect_class:${descriptor.id}`, digest: effectClassInputDigest(descriptor) },
  ]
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
  oracle,
  environment,
  tool,
  dependency,
  inputs,
}: {
  descriptor: NormalizedCheckDescriptor
  repoLabel: string
  reviewedSubject: string
  policyDigest: string
  createdAt: string
  outcome: string
  message: string
  exit?: number | null
  stdout?: string
  stderr?: string
  oracle: OracleDeclaration
  environment: EnvironmentIdentity
  tool: ToolIdentity
  dependency: InputIdentity
  inputs: InputIdentity
}): Record<string, unknown> {
  const stdoutDigest = sha256Bytes(Buffer.from(stdout, "utf8"))
  const stderrDigest = sha256Bytes(Buffer.from(stderr, "utf8"))
  const identityInputs = receiptIdentityInputs({
    check_id: descriptor.id,
    oracle,
    environment,
    tool,
    dependency,
    inputs,
  })
  return {
    schema_version: "1.0.0",
    id: `receipt-check-${descriptor.id}`,
    created_at: createdAt,
    producer: { ...PRODUCER },
    subject: { repo: repoLabel, base: null, tree: reviewedSubject },
    inputs: [
      {
        ref: `command:${descriptor.id}`,
        digest: commandInputDigest(descriptor),
      },
      {
        ref: `effect_class:${descriptor.id}`,
        digest: effectClassInputDigest(descriptor),
      },
      { ref: `stdout:${descriptor.id}`, digest: stdoutDigest },
      { ref: `stderr:${descriptor.id}`, digest: stderrDigest },
      { ref: `result:${descriptor.id}`, digest: digestOf({ outcome, message, exit }) },
      ...identityInputs.map((entry) => ({ ref: entry.ref, digest: entry.digest })),
    ],
    policy_digest: policyDigest,
    execution_identity: {
      model: "not_applicable",
      harness: `review-collector@${COLLECTOR_VERSION}`,
      prompt_context: "not_applicable",
      fixtures_skills: reviewedSubject,
      isolation: "none",
      environment: environment.digest,
    },
    grading_identity: {
      oracle_assertions: formatOracleAssertions(oracle),
      rubric: `check:${descriptor.id}`,
      judge: "not_applicable",
      scoring_policy: "exit-status",
    },
    evidence_basis: "execution",
    derived_from: null,
    results: [{ id: descriptor.id, result: outcome, message }],
  }
}

export type DescriptorOutcome = {
  outcome: "pass" | "fail" | "error"
  message: string
  stdout: string
  stderr: string
  exit: number | null
}

// Bounded subprocess observation for one caller-authorized check descriptor:
// no shell, explicit timeout and output cap, explicit spawn/timeout/overflow/
// signal/nonzero outcomes.
export function runBoundedCheckProcess(
  command: string,
  args: readonly string[],
  options: {
    cwd: string
    timeoutMs: number
    maxOutputBytes: number
    env?: NodeJS.ProcessEnv
  },
): DescriptorOutcome {
  const raw = runRawProcess(command, args, {
    cwd: options.cwd,
    timeoutMs: options.timeoutMs,
    maxOutputBytes: options.maxOutputBytes,
    ...(options.env !== undefined ? { env: options.env } : {}),
  })
  if (raw.hasError) {
    const code = raw.errorCode
    const errorText = raw.errorMessage ?? ""
    let message: string
    if (code === "ETIMEDOUT" || errorText.includes("ETIMEDOUT")) {
      message = `timeout after ${options.timeoutMs}ms`
    } else if (code === "ENOBUFS" || errorText.includes("ENOBUFS")) {
      message = `max-buffer overflow: output exceeded ${options.maxOutputBytes} bytes (ENOBUFS)`
    } else {
      message = `spawn error ${code ?? "unknown"}`
    }
    return { outcome: "error", message, stdout: raw.stdout, stderr: raw.stderr, exit: null }
  }
  if (raw.signal !== null) {
    return {
      outcome: "error",
      message: `signal ${raw.signal}`,
      stdout: raw.stdout,
      stderr: raw.stderr,
      exit: null,
    }
  }
  if (raw.status === 0) {
    return { outcome: "pass", message: "exit 0", stdout: raw.stdout, stderr: raw.stderr, exit: 0 }
  }
  if (raw.status !== null && Number.isInteger(raw.status)) {
    return {
      outcome: "fail",
      message: `exit ${raw.status}`,
      stdout: raw.stdout,
      stderr: raw.stderr,
      exit: raw.status,
    }
  }
  return {
    outcome: "error",
    message: "spawn error unknown",
    stdout: raw.stdout,
    stderr: raw.stderr,
    exit: null,
  }
}

type DescriptorContext = {
  readonly descriptor: NormalizedCheckDescriptor
  readonly oracle: OracleDeclaration
  readonly environment: EnvironmentIdentity
  readonly childEnv?: NodeJS.ProcessEnv
  readonly environmentMode: "inherit" | "allowlist"
  readonly tool: ToolIdentity
  readonly dependency: InputIdentity
  readonly inputs: InputIdentity
  readonly cwdReal: string
  readonly inputFailed: boolean
}

type DeclaredInputFailure = {
  readonly kind: "dependency" | "input"
  readonly path: string
  readonly code:
    | "descriptor_input_missing"
    | "descriptor_input_unreadable"
    | "descriptor_input_unverified"
  readonly message: string
}

function runDescriptor(
  descriptor: NormalizedCheckDescriptor,
  context: DescriptorContext,
): DescriptorOutcome {
  const rawOutcome = runBoundedCheckProcess(descriptor.command, descriptor.args, {
    cwd: context.cwdReal,
    timeoutMs: descriptor.timeoutMs,
    maxOutputBytes: descriptor.maxOutputBytes,
    ...(context.childEnv !== undefined ? { env: context.childEnv } : {}),
  })
  const evaluated = evaluateExitOracle(
    {
      outcome: rawOutcome.outcome,
      message: rawOutcome.message,
      exit: rawOutcome.exit,
    },
    context.oracle,
  )
  const outcome: DescriptorOutcome["outcome"] =
    evaluated.outcome === "pass" || evaluated.outcome === "fail"
      ? evaluated.outcome
      : "error"
  return {
    outcome,
    message: evaluated.message,
    stdout: rawOutcome.stdout,
    stderr: rawOutcome.stderr,
    exit: evaluated.exit,
  }
}

function descriptorEnvironment(descriptor: NormalizedCheckDescriptor): {
  mode: "inherit" | "allowlist"
  identity: EnvironmentIdentity
  childEnv?: NodeJS.ProcessEnv
} {
  if (descriptor.env_allowlist !== undefined) {
    const childEnv: NodeJS.ProcessEnv = {}
    const entries: Array<[string, string]> = []
    for (const name of descriptor.env_allowlist) {
      const value = process.env[name]
      if (typeof value === "string") {
        childEnv[name] = value
        entries.push([name, value])
      }
    }
    return {
      mode: "allowlist",
      identity: environmentIdentity("allowlist", entries),
      childEnv,
    }
  }
  const entries: Array<[string, string]> = []
  for (const [name, value] of Object.entries(process.env)) {
    if (typeof value === "string") entries.push([name, value])
  }
  return {
    mode: "inherit",
    identity: environmentIdentity("inherit", entries),
  }
}

function regularFileRealPath(candidate: string): string | null {
  let real: string
  try {
    real = realpathPath(candidate)
  } catch {
    return null
  }
  try {
    return lstatPath(real).isFile() ? real : null
  } catch {
    return null
  }
}

function resolveToolPath(
  command: string,
  cwdReal: string,
  mode: "inherit" | "allowlist",
  childEnv: NodeJS.ProcessEnv | undefined,
): string | null {
  if (command.includes("/") || isAbsolute(command)) {
    const candidate = isAbsolute(command) ? command : resolve(cwdReal, command)
    return regularFileRealPath(candidate)
  }
  const pathValue = mode === "allowlist" ? childEnv?.PATH : process.env.PATH
  if (typeof pathValue !== "string" || pathValue.length === 0) return null
  for (const dir of pathValue.split(delimiter)) {
    if (!dir) continue
    const resolved = regularFileRealPath(join(dir, command))
    if (resolved !== null) return resolved
  }
  return null
}

function observeDeclaredPathList(
  root: string,
  descriptor: NormalizedCheckDescriptor,
  field: "dependency_paths" | "input_paths",
  kind: "dependency" | "input",
): { identity: InputIdentity; failures: DeclaredInputFailure[] } {
  const rawPaths = descriptor[field]
  if (rawPaths === undefined) {
    return { identity: UNDECLARED_INPUT_IDENTITY, failures: [] }
  }
  const entries: Array<{ path: string; digest: string; bytes: number }> = []
  const failures: DeclaredInputFailure[] = []
  for (const rel of rawPaths) {
    let abs: string
    try {
      const contained = resolveContainedRealPath(
        root,
        rel,
        `check ${descriptor.id} ${kind} input`,
      )
      abs = contained.abs
    } catch (error) {
      const detail = errorMessageText(error) ?? String(error)
      if (detail.includes("escapes repository")) {
        failures.push({
          kind,
          path: rel,
          code: "descriptor_input_unverified",
          message: `check ${descriptor.id} ${kind} input unverified: ${detail}`,
        })
      } else {
        failures.push({
          kind,
          path: rel,
          code: "descriptor_input_unreadable",
          message: `check ${descriptor.id} ${kind} input unreadable: ${detail}`,
        })
      }
      continue
    }
    const observed = observePathEntry(abs)
    if (observed.kind === "file") {
      entries.push({ path: rel, digest: observed.digest, bytes: observed.contentBytes })
    } else if (observed.kind === "missing") {
      failures.push({
        kind,
        path: rel,
        code: "descriptor_input_missing",
        message: `check ${descriptor.id} ${kind} input missing: ${rel}`,
      })
    } else if (observed.kind === "unreadable") {
      failures.push({
        kind,
        path: rel,
        code: "descriptor_input_unreadable",
        message: `check ${descriptor.id} ${kind} input unreadable: ${rel} (${observed.code})`,
      })
    } else if (observed.kind === "symlink") {
      failures.push({
        kind,
        path: rel,
        code: "descriptor_input_unverified",
        message: `check ${descriptor.id} ${kind} input unverified: symlink target not followed (${rel})`,
      })
    } else if (observed.kind === "directory") {
      failures.push({
        kind,
        path: rel,
        code: "descriptor_input_unverified",
        message: `check ${descriptor.id} ${kind} input unverified: directory is not a regular file (${rel})`,
      })
    } else {
      failures.push({
        kind,
        path: rel,
        code: "descriptor_input_unverified",
        message: `check ${descriptor.id} ${kind} input unverified: not a regular file (${rel})`,
      })
    }
  }
  if (failures.length > 0) {
    return { identity: UNDECLARED_INPUT_IDENTITY, failures }
  }
  return { identity: inputIdentity(entries), failures: [] }
}

function combineIgnoredProblems(before: ProblemBuckets, after: ProblemBuckets): ProblemBuckets {
  const problems: ProblemBuckets = { missing: [], unreadable: [], unverified: [] }
  for (const bucket of ["missing", "unreadable", "unverified"] as const) {
    const seen = new Set<string>()
    for (const item of [...before[bucket], ...after[bucket]]) {
      const key = `${item.path}\u0000${item.code}`
      if (seen.has(key)) continue
      seen.add(key)
      problems[bucket].push(item)
    }
  }
  return problems
}

export type CollectReviewPacketOptions = {
  repoRoot?: unknown
  base?: unknown
  head?: unknown
  specPath?: unknown
  checks?: unknown
  existingReceipts?: unknown
  trustedProducers?: unknown
  createdAt?: unknown
  id?: unknown
  approved?: boolean
}

export type CollectReviewPacketResult = {
  packet: Record<string, unknown>
  collection: {
    status: "complete" | "incomplete"
    reasons: Array<Record<string, unknown>>
    disclosures: Array<Record<string, unknown>>
    closure: {
      subject: string
      symlinks: string
      gitlinks: string
      ignored_generated_config: string
      environment_identity: string
      dependency_identity: string
      ignored_relevant_closure: string
      tool_identity: string
      isolated_workspace: string
      sandbox: string
    }
    executed_ids: string[]
    facts: readonly ExecutionFact[]
  }
  trusted_producers: unknown[]
}

function receiptIdOf(receipt: unknown): string | null {
  return isRecordValue(receipt) && typeof receipt.id === "string" ? receipt.id : null
}

function receiptResultsOf(receipt: Record<string, unknown>): Record<string, unknown>[] {
  if (!Array.isArray(receipt.results)) return []
  const results: Record<string, unknown>[] = []
  for (const result of receipt.results) {
    if (isRecordValue(result)) results.push(result)
  }
  return results
}

export function collectReviewPacket(
  options: CollectReviewPacketOptions = {},
): CollectReviewPacketResult {
  const {
    repoRoot,
    base,
    head,
    specPath,
    checks,
    existingReceipts = [],
    trustedProducers = [],
    createdAt,
    id = null,
    approved = false,
  } = options
  if (typeof approved !== "boolean") throw new Error("approved must be boolean")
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
  const reviewedSubject = reviewedSubjectDigest({
    base: baseSha,
    head: headSha,
    workingTree,
    files,
  })
  const repoLabel = basename(root)

  const reasons: Array<Record<string, unknown>> = []
  const disclosures: Array<Record<string, unknown>> = []
  const record = (entry: Record<string, unknown>): Record<string, unknown> => {
    reasons.push(entry)
    disclosures.push(entry)
    return entry
  }
  let status: "complete" | "incomplete" = "complete"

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

  const recordScanProblems = (scan: WorkingTreeScan, predicate: string | null = null): void => {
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
        const kinds = [
          ...new Set(submoduleDetails.flatMap((item) => (item.kind ? [item.kind] : []))),
        ]
        for (const kind of sortPaths(kinds)) {
          record({
            code: kind,
            ...(predicate ? { predicate } : {}),
            files: sortPaths(
              new Set(
                submoduleDetails
                  .filter((item) => item.kind === kind)
                  .map((item) => item.path),
              ),
            ),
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

  const contexts = new Map<string, DescriptorContext>()
  for (const descriptor of normalizedChecks) {
    const env = descriptorEnvironment(descriptor)
    if (env.mode === "inherit") {
      record({
        code: "environment_inherited",
        predicate: descriptor.id,
        mode: "inherit",
        message:
          "environment inherited from collector process (no env_allowlist declared; not a sandbox)",
      })
    }
    const contained = resolveContainedRealPath(
      root,
      descriptor.cwd,
      `check ${descriptor.id} cwd`,
    )
    const toolPath = resolveToolPath(
      descriptor.command,
      contained.real,
      env.mode,
      env.childEnv,
    )
    const tool = toolIdentity(descriptor.command, toolPath)
    const dependencyObserved = observeDeclaredPathList(
      root,
      descriptor,
      "dependency_paths",
      "dependency",
    )
    const inputsObserved = observeDeclaredPathList(
      root,
      descriptor,
      "input_paths",
      "input",
    )
    const failures = [...dependencyObserved.failures, ...inputsObserved.failures].sort(
      (left, right) =>
        compareCodeUnits(left.kind, right.kind) || compareCodeUnits(left.path, right.path),
    )
    for (const failure of failures) {
      reasons.push({
        code: failure.code,
        predicate: descriptor.id,
        kind: failure.kind,
        path: failure.path,
        message: failure.message,
      })
    }
    if (failures.length > 0) status = "incomplete"
    const oracle = descriptor.oracle !== undefined ? descriptor.oracle : DEFAULT_ORACLE
    contexts.set(descriptor.id, {
      descriptor,
      oracle,
      environment: env.identity,
      ...(env.childEnv !== undefined ? { childEnv: env.childEnv } : {}),
      environmentMode: env.mode,
      tool,
      dependency: dependencyObserved.identity,
      inputs: inputsObserved.identity,
      cwdReal: contained.real,
      inputFailed: failures.length > 0,
    })
  }

  type CandidateReceipt = {
    readonly receipt: Record<string, unknown>
    readonly id: string
    readonly predicates: string[]
  }
  const candidates: CandidateReceipt[] = []
  const existingList = Array.isArray(existingReceipts) ? existingReceipts : []
  for (const receipt of existingList) {
    const check = validateReceipt(receipt, {
      trustedProducers: Array.isArray(trustedProducers) ? trustedProducers : [],
      subject: reviewedSubject,
      policyDigest,
    })
    if (!check.ok) {
      for (const error of check.errors) {
        reasons.push({
          code: error.code,
          receipt: receiptIdOf(receipt),
          field: error.field ?? null,
          message: `receipt not reused: ${error.message}`,
        })
      }
      continue
    }
    if (initialUnverifiable) {
      reasons.push({
        code: "reuse_blocked_subject_unverifiable",
        receipt: receiptIdOf(receipt),
        message: "fresh receipt not reused because required subject inputs are unreadable or unverified",
      })
      continue
    }
    if (!isRecordValue(receipt)) continue
    const matchingIds = [
      ...new Set(
        receiptResultsOf(receipt)
          .map((result) => result.id)
          .filter(
            (value): value is string =>
              typeof value === "string" &&
              normalizedChecks.some((descriptor) => descriptor.id === value),
          ),
      ),
    ].sort(compareCodeUnits)
    if (matchingIds.length === 0) {
      reasons.push({ code: "unused_receipt", receipt: receipt.id, message: "fresh receipt has no declared check predicate" })
      continue
    }
    candidates.push({
      receipt,
      id: typeof receipt.id === "string" ? receipt.id : "",
      predicates: matchingIds,
    })
  }

  const usableReceipts: CandidateReceipt[] = []
  for (const candidate of candidates) {
    let compatible = true
    const evaluated: string[] = []
    for (const predicateId of candidate.predicates) {
      const descriptor = normalizedChecks.find((item) => item.id === predicateId)
      if (descriptor === undefined) continue
      const context = contexts.get(predicateId)
      if (context === undefined || context.inputFailed) {
        compatible = false
        continue
      }
      const compatibility = receiptCompatibility({
        receipt: candidate.receipt,
        descriptor: {
          id: descriptor.id,
          ...(descriptor.accepted_bases !== undefined
            ? { accepted_bases: descriptor.accepted_bases }
            : {}),
        },
        expected: {
          oracle: context.oracle,
          environment: context.environment,
          tool: context.tool,
          dependency: context.dependency,
          inputs: context.inputs,
          base_inputs: baseReceiptInputs(descriptor),
        },
      })
      if (!compatibility.compatible) {
        compatible = false
        for (const reason of compatibility.reasons) {
          reasons.push({
            code: reason.code,
            predicate: descriptor.id,
            receipt: candidate.id,
            field: reason.field ?? null,
            message: `receipt not reused: ${reason.code}`,
          })
        }
        continue
      }
      evaluated.push(descriptor.id)
    }
    if (!compatible) continue
    usableReceipts.push({
      receipt: candidate.receipt,
      id: candidate.id,
      predicates: evaluated,
    })
  }

  const providersByPredicate = new Map<string, CandidateReceipt[]>()
  for (const usable of usableReceipts) {
    for (const predicateId of usable.predicates) {
      const providers = providersByPredicate.get(predicateId)
      if (providers === undefined) providersByPredicate.set(predicateId, [usable])
      else providers.push(usable)
    }
  }
  const ambiguousPredicates = new Set<string>()
  for (const [predicateId, providers] of providersByPredicate) {
    if (providers.length > 1) ambiguousPredicates.add(predicateId)
  }
  for (const predicateId of [...ambiguousPredicates].sort(compareCodeUnits)) {
    reasons.push({
      code: "ambiguous_existing_receipt",
      predicate: predicateId,
      message: "multiple fresh receipts provide this predicate",
    })
  }
  const reusedByCheck = new Map<string, Record<string, unknown>>()
  const evidence: Array<Record<string, unknown>> = []
  for (const usable of usableReceipts) {
    if (usable.predicates.some((predicateId) => ambiguousPredicates.has(predicateId))) continue
    evidence.push(usable.receipt)
    for (const predicateId of usable.predicates) {
      reusedByCheck.set(predicateId, usable.receipt)
    }
    reasons.push({
      code: "reused_receipt",
      receipt: usable.id,
      predicates: [...usable.predicates].sort(compareCodeUnits),
      basis: usable.receipt.evidence_basis,
    })
  }

  const executedIds = new Set<string>()
  const facts: ExecutionFact[] = []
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
      const context = contexts.get(descriptor.id)
      if (context === undefined) continue
      if (reusedByCheck.has(descriptor.id)) continue
      if (context.inputFailed) continue
      let refused = false
      if (descriptor.approval === true && approved !== true) {
        reasons.push({
          code: "approval_required_not_granted",
          predicate: descriptor.id,
          message: "descriptor requires runtime approval and approved:true was not provided; not executed",
        })
        refused = true
      }
      if (descriptor.isolation === "required") {
        reasons.push({
          code: "isolation_unavailable",
          predicate: descriptor.id,
          message:
            "descriptor requires an isolated workspace, which is unavailable; not executed unsandboxed",
        })
        refused = true
      }
      if (refused) {
        status = "incomplete"
        continue
      }
      let ignoredBefore: IgnoredScan
      try {
        ignoredBefore = scanIgnored(root)
      } catch (error) {
        const message = errorMessageText(error) ?? String(error)
        reasons.push({
          code: "ignored_snapshot_failed",
          predicate: descriptor.id,
          message,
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
            oracle: context.oracle,
            environment: context.environment,
            tool: context.tool,
            dependency: context.dependency,
            inputs: context.inputs,
          }),
        )
        status = "incomplete"
        break
      }
      if (context.tool.resolved_path === null) {
        record({
          code: "tool_identity_unknown",
          predicate: descriptor.id,
          message: `tool identity for ${descriptor.command} could not be resolved to an existing regular file; unknown is never inferred equivalent (not a sandbox)`,
        })
      }
      const result = runDescriptor(descriptor, context)
      executedIds.add(descriptor.id)
      let afterScan: WorkingTreeScan
      let afterFiles: string[]
      let ignoredAfter: IgnoredScan
      try {
        afterScan = scanWorkingTree(root)
        afterFiles = diffFiles(root, baseSha, headSha)
        ignoredAfter = scanIgnored(root)
      } catch (error) {
        const message = errorMessageText(error) ?? String(error)
        reasons.push({
          code: "subject_verification_failed",
          predicate: descriptor.id,
          message,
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
            oracle: context.oracle,
            environment: context.environment,
            tool: context.tool,
            dependency: context.dependency,
            inputs: context.inputs,
          }),
        )
        facts.push(
          createExecutionFact({
            check_id: descriptor.id,
            outcome: "error",
            message: "subject_verification_failed",
            exit_status: null,
            oracle: context.oracle,
            environment: context.environment,
            tool: context.tool,
            dependency: context.dependency,
            inputs: context.inputs,
            stdout: "",
            stderr: "",
          }),
        )
        status = "incomplete"
        break
      }

      let outcome: DescriptorOutcome["outcome"] = result.outcome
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

      const ignoredProblems = combineIgnoredProblems(ignoredBefore.problems, ignoredAfter.problems)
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
        message =
          ignoredProblems.unreadable.length > 0 ? "ignored_input_unreadable" : "ignored_input_unverified"
        exit = null
      }

      const ignoredPaths = sortPaths(
        new Set([...ignoredBefore.snapshot.keys(), ...ignoredAfter.snapshot.keys()]),
      )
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
            oracle: context.oracle,
            environment: context.environment,
            tool: context.tool,
            dependency: context.dependency,
            inputs: context.inputs,
          }),
        )
        facts.push(
          createExecutionFact({
            check_id: descriptor.id,
            outcome: "error",
            message: "subject_changed_during_check",
            exit_status: null,
            oracle: context.oracle,
            environment: context.environment,
            tool: context.tool,
            dependency: context.dependency,
            inputs: context.inputs,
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
          oracle: context.oracle,
          environment: context.environment,
          tool: context.tool,
          dependency: context.dependency,
          inputs: context.inputs,
        }),
      )
      facts.push(
        createExecutionFact({
          check_id: descriptor.id,
          outcome,
          message,
          exit_status: exit,
          oracle: context.oracle,
          environment: context.environment,
          tool: context.tool,
          dependency: context.dependency,
          inputs: context.inputs,
          stdout,
          stderr,
        }),
      )
    }
  }

  const sortedFacts = [...facts].sort((left, right) =>
    compareCodeUnits(left.check_id, right.check_id),
  )
  let closureEnvironment = "unknown"
  let closureTool = "unknown"
  let closureDependency = "unknown"
  let closureInputs = "unknown"
  if (sortedFacts.length > 0) {
    closureEnvironment = `observed:${canonicalJsonDigestOf({
      domain: "check-closure-environment",
      entries: sortedFacts.map((fact) => ({
        check_id: fact.check_id,
        digest: fact.environment.digest,
      })),
    })}`
    if (sortedFacts.every((fact) => fact.tool.resolved_path !== null)) {
      closureTool = `observed:${canonicalJsonDigestOf({
        domain: "check-closure-tool",
        entries: sortedFacts.map((fact) => ({
          check_id: fact.check_id,
          digest: fact.tool.digest,
        })),
      })}`
    }
    if (sortedFacts.every((fact) => fact.dependency.declared === true)) {
      closureDependency = `observed:${canonicalJsonDigestOf({
        domain: "check-closure-dependency",
        entries: sortedFacts.map((fact) => ({
          check_id: fact.check_id,
          digest: fact.dependency.digest ?? "",
        })),
      })}`
    }
    if (sortedFacts.every((fact) => fact.inputs.declared === true)) {
      closureInputs = `observed:${canonicalJsonDigestOf({
        domain: "check-closure-inputs",
        entries: sortedFacts.map((fact) => ({
          check_id: fact.check_id,
          digest: fact.inputs.digest ?? "",
        })),
      })}`
    }
  }
  record({
    code:
      closureEnvironment === "unknown"
        ? "environment_identity_unknown"
        : "environment_identity_observed",
    environment_identity: closureEnvironment,
    message:
      closureEnvironment === "unknown"
        ? "environment identity is unknown: no executed check facts observed (not a sandbox)"
        : `environment identity observed from executed check facts (${closureEnvironment}); effective environment digests only, not a sandbox`,
  })
  record({
    code:
      closureTool === "unknown" ? "tool_identity_unknown" : "tool_identity_observed",
    tool_identity: closureTool,
    message:
      closureTool === "unknown"
        ? "tool identity is unknown: no executed facts or unresolved tool path (not a sandbox)"
        : `tool identity observed from executed check facts (${closureTool}); resolved executable paths only, not a sandbox`,
  })
  record({
    code:
      closureDependency === "unknown"
        ? "dependency_identity_unknown"
        : "dependency_identity_observed",
    dependency_identity: closureDependency,
    message:
      closureDependency === "unknown"
        ? "dependency identity is unknown: no executed facts or undeclared dependency paths (not a sandbox)"
        : `dependency identity observed from declared dependency paths of every executed check (${closureDependency}); bounded declared files only, not a sandbox`,
  })
  record({
    code:
      closureInputs === "unknown"
        ? "ignored_input_closure_unknown"
        : "relevant_input_closure_observed",
    ignored_relevant_closure: closureInputs,
    message:
      closureInputs === "unknown"
        ? "ignored/relevant input closure is unknown: no executed facts or undeclared input paths (not a sandbox)"
        : `relevant input closure observed from declared input paths of every executed check (${closureInputs}); bounded declared files only, not a sandbox`,
  })

  const uniqueEvidence = [
    ...new Map(evidence.map((receipt) => [receipt.id, receipt])).values(),
  ].sort((a, b) => compareCodeUnits(a.id, b.id))
  const packet: Record<string, unknown> = {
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
      ...(descriptor.accepted_bases !== undefined
        ? { accepted_bases: descriptor.accepted_bases }
        : {}),
    })),
    evidence: uniqueEvidence,
    exceptions: [],
  }
  const checked = validatePacket(packet)
  if (!checked.ok) {
    throw new Error(
      `collector produced an invalid packet: ${checked.errors.map((error) => `${error.code} ${error.field}`).join("; ")}`,
    )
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
        environment_identity: closureEnvironment,
        dependency_identity: closureDependency,
        ignored_relevant_closure: closureInputs,
        tool_identity: closureTool,
        isolated_workspace: ISOLATED_WORKSPACE_AVAILABILITY,
        sandbox: "none",
      },
      executed_ids: sortPaths(executedIds),
      facts: Object.freeze(sortedFacts),
    },
    trusted_producers: [...(Array.isArray(trustedProducers) ? trustedProducers : [])],
  }
}
