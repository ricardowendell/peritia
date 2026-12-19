// evidence-store-io.mjs — thin filesystem/git effect adapter over the pure
// project-local evidence store contract (SPEC-0190 / ADR-0010).
//
// The pure decisions live in `src/capabilities/evidence/store.ts`; this module
// only observes files and git facts, calls those pure helpers, and performs
// bounded explicit effects under the observed project root. There is no
// database, CAS, index, daemon, network, shell, model or automatic GC. Every
// publication uses a same-directory exclusive temporary file, file fsync,
// atomic no-clobber link publication and parent-directory fsync where
// supported; when durability cannot be established it fails closed without a
// trusted record. Cleanup, legacy migration and gitignore application are
// dry-run planners plus explicit-approval-only mutation APIs that revalidate
// the current plan immediately before mutation. Persistence is never trust
// uplift: stored facts keep their original provenance and caller authority.

import { createHash, randomBytes } from "node:crypto"
import * as nodeFs from "node:fs"
import { spawnSync } from "node:child_process"
import { dirname, join, resolve } from "node:path"
import { SCHEMA_VERSION as EVIDENCE_SCHEMA_VERSION, validateReceiptStructure } from "./evidence-contract.mjs"
import { digestOf, validatePacket } from "./review-gate.mjs"
import {
  CACHE_ROOT,
  DEFAULT_MAX_LIST_ENTRIES,
  DEFAULT_MAX_READ_BYTES,
  EVIDENCE_ROOT,
  MANAGED_OPERATIONAL_ROOTS,
  RUN_ARTIFACTS_DIR,
  RUN_RECEIPTS_DIR,
  RUNS_ROOT,
  STORE_LAYOUT_VERSION,
  STORE_MANIFEST_KIND,
  TEMP_FILE_PREFIX,
  buildCleanupPlan,
  classifyLayoutVersion,
  classifyListBound,
  classifyProjectPath,
  classifyReadSize,
  classifyRecordLineage,
  classifyStoreManifest,
  decideLegacyMigration,
  decidePublication,
  isPathContainedIn,
  parseStoredPacketReference,
  planGitignoreUpdate,
  resolveProjectRoot,
  storeErrorMarker,
  storeReferencePath,
  validateBoundedKey,
  validateDigestValue,
  validateRunId,
  validateStoreRecordKind,
  validateStoreRelativePath,
} from "../../src/capabilities/evidence/store.ts"

const OPEN_FLAGS = Object.freeze({
  read: nodeFs.constants.O_RDONLY ?? 0,
  readNoFollow: (nodeFs.constants.O_RDONLY ?? 0) | (nodeFs.constants.O_NOFOLLOW ?? 0),
  writeExclusive:
    (nodeFs.constants.O_WRONLY ?? 0) |
    (nodeFs.constants.O_CREAT ?? 0) |
    (nodeFs.constants.O_EXCL ?? 0),
})

const DEFAULT_EFFECTS = Object.freeze({
  lstat: (path) => nodeFs.lstatSync(path),
  stat: (path) => nodeFs.statSync(path),
  realpath: (path) => nodeFs.realpathSync(path),
  readdir: (path) => nodeFs.readdirSync(path),
  open: (path, flags, mode) => nodeFs.openSync(path, flags, mode),
  write: (fd, buffer, offset, length, position) => nodeFs.writeSync(fd, buffer, offset, length, position),
  read: (fd, buffer, offset, length, position) => nodeFs.readSync(fd, buffer, offset, length, position),
  close: (fd) => nodeFs.closeSync(fd),
  fsync: (fd) => nodeFs.fsyncSync(fd),
  link: (existing, created) => nodeFs.linkSync(existing, created),
  rename: (oldPath, newPath) => nodeFs.renameSync(oldPath, newPath),
  unlink: (path) => nodeFs.unlinkSync(path),
  mkdir: (path) => nodeFs.mkdirSync(path),
  rmdir: (path) => nodeFs.rmdirSync(path),
})

function effectsWith(overrides) {
  if (!overrides) return DEFAULT_EFFECTS
  return { ...DEFAULT_EFFECTS, ...overrides }
}

function compareCodeUnits(a, b) {
  const left = String(a)
  const right = String(b)
  return left === right ? 0 : left < right ? -1 : 1
}

function errorCode(error) {
  return error && typeof error.code === "string" ? error.code : null
}

function storeError(reason, detail, marker = undefined, extra = {}) {
  return {
    ok: false,
    reason,
    marker: marker ?? storeErrorMarker(reason),
    detail,
    ...extra,
  }
}

function ioFailure(error, operation, label = null, extra = {}) {
  const code = errorCode(error)
  let reason = "io-error"
  if (operation === "fsync" || operation === "dir-fsync" || operation === "link" || operation === "rename") {
    if (["EINVAL", "ENOTSUP", "EOPNOTSUPP", "ENOSYS", "EPERM", "EACCES", "EBADF", "EISDIR"].includes(code)) {
      reason = "durability-unsupported"
    } else if (code === "ENOSPC" || code === "EDQUOT") {
      reason = "no-space"
    } else if (code === "EROFS") {
      reason = "read-only-filesystem"
    }
  } else if (code === "EACCES" || code === "EPERM") {
    reason = "permission-denied"
  } else if (code === "EROFS") {
    reason = "read-only-filesystem"
  } else if (code === "ENOSPC" || code === "EDQUOT") {
    reason = "no-space"
  } else if (code === "ELOOP") {
    reason = "unsafe-path"
  }
  const detail = `${operation} failed${code ? ` (${code})` : ""}${label ? ` at ${label}` : ""}`
  const base = storeError(reason, detail, undefined, code ? { errorCode: code, ...extra } : extra)
  return base
}

function rootRefusal(reason, detail, candidate = null) {
  return { ok: false, root: null, reason, detail, candidate }
}

function isInsideRoot(rootReal, candidate) {
  return candidate === rootReal || candidate.startsWith(`${rootReal}/`)
}

export function exactBytesDigest(bytes) {
  const buffer = Buffer.isBuffer(bytes) ? bytes : Buffer.from(String(bytes), "utf8")
  return `sha256:${createHash("sha256").update(buffer).digest("hex")}`
}

function jsonValueIssue(value, path, seen, depth) {
  if (depth > 512) return `${path} exceeds the maximum supported JSON depth`
  if (value === null) return null
  const type = typeof value
  if (type === "string" || type === "boolean") return null
  if (type === "number") return Number.isFinite(value) ? null : `${path} must be a finite JSON number`
  if (type === "undefined") return `${path} is undefined`
  if (type === "bigint" || type === "function" || type === "symbol") {
    return `${path} is not a JSON value (${type})`
  }
  if (type !== "object") return `${path} is not a JSON value (${type})`
  if (seen.has(value)) return `${path} is circular`
  seen.add(value)
  try {
    if (Array.isArray(value)) {
      if (Object.getOwnPropertySymbols(value).length > 0) return `${path} has symbol keys`
      for (let index = 0; index < value.length; index += 1) {
        if (!Object.prototype.hasOwnProperty.call(value, index)) {
          return `${path}[${index}] is a sparse hole`
        }
        const descriptor = Object.getOwnPropertyDescriptor(value, String(index))
        if (!descriptor || !("value" in descriptor) || descriptor.get || descriptor.set) {
          return `${path}[${index}] is not a plain data property`
        }
        const issue = jsonValueIssue(descriptor.value, `${path}[${index}]`, seen, depth + 1)
        if (issue) return issue
      }
      const keys = Object.keys(value)
      if (keys.length !== value.length || keys.some((key, index) => key !== String(index))) {
        return `${path} has non-index array properties`
      }
      return null
    }
    const prototype = Object.getPrototypeOf(value)
    if (prototype !== Object.prototype && prototype !== null) {
      return `${path} is not a plain JSON object`
    }
    if (Object.getOwnPropertySymbols(value).length > 0) return `${path} has symbol keys`
    for (const key of Object.keys(value)) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key)
      if (!descriptor || !("value" in descriptor) || descriptor.get || descriptor.set) {
        return `${path}.${key} is not a plain data property`
      }
      const issue = jsonValueIssue(descriptor.value, `${path}.${key}`, seen, depth + 1)
      if (issue) return issue
    }
    return null
  } finally {
    seen.delete(value)
  }
}

// Strict JSON serialization: rejects undefined/functions/symbols/bigint/NaN/
// Infinity/circular/non-plain/accessor/sparse values before any record can be
// written, then verifies that the parsed JSON has the exact same canonical
// digest as the value. This keeps the stored exact bytes, canonical digest and
// read-back value consistent.
export function serializeStoreJson(value) {
  const issue = jsonValueIssue(value, "$", new Set(), 0)
  if (issue) {
    const error = new Error(issue)
    error.code = "EJSON"
    throw error
  }
  const text = `${JSON.stringify(value, null, 2)}\n`
  if (typeof text !== "string") {
    const error = new Error("value did not produce a JSON string")
    error.code = "EJSON"
    throw error
  }
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    const error = new Error("serialized JSON did not parse back")
    error.code = "EJSON"
    throw error
  }
  if (digestOf(parsed) !== digestOf(value)) {
    const error = new Error("serialized JSON canonical digest changed on round trip")
    error.code = "EJSON"
    throw error
  }
  return text
}

function serializeStoreRecord(value) {
  let text
  try {
    text = serializeStoreJson(value)
  } catch (error) {
    return storeError(
      "invalid-json",
      `record value is not JSON serializable: ${error && error.message ? error.message : "invalid JSON value"}`,
      "corrupt",
    )
  }
  const bytes = Buffer.from(text, "utf8")
  const parsed = JSON.parse(text)
  return {
    ok: true,
    text,
    bytes,
    canonicalJsonDigest: digestOf(parsed),
    exactByteDigest: exactBytesDigest(bytes),
  }
}

function validateReceiptRecordValue(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return storeError("corrupt", "receipt must be a JSON object", "corrupt")
  }
  if (!Object.prototype.hasOwnProperty.call(value, "schema_version")) {
    return storeError("corrupt", "receipt schema_version is missing", "corrupt")
  }
  if (typeof value.schema_version !== "string") {
    return storeError("corrupt", "receipt schema_version must be a string", "corrupt")
  }
  if (value.schema_version !== EVIDENCE_SCHEMA_VERSION) {
    return storeError(
      "unsupported-version",
      `unsupported receipt schema_version ${JSON.stringify(value.schema_version)}`,
      "unsupported-version",
    )
  }
  const lineage = classifyRecordLineage(value)
  if (!lineage.ok) return storeError("invalid-lineage", lineage.detail, "invalid-lineage")
  const structural = validateReceiptStructure(value)
  if (!structural.ok) {
    const codes = structural.errors.map((error) => error.code)
    if (codes.every((code) => code === "invalid_derived_from")) {
      return storeError(
        "invalid-lineage",
        `receipt failed structural validation: ${codes.join(", ")}`,
        "invalid-lineage",
      )
    }
    return storeError(
      "corrupt",
      `receipt failed structural validation: ${codes.join(", ")}`,
      "corrupt",
      { errors: codes },
    )
  }
  return null
}

function validateVersionedArtifactValue(value) {
  if (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.prototype.hasOwnProperty.call(value, "schema_version")
  ) {
    if (typeof value.schema_version !== "string") {
      return storeError("corrupt", "artifact schema_version must be a string", "corrupt")
    }
    if (value.schema_version !== EVIDENCE_SCHEMA_VERSION) {
      return storeError(
        "unsupported-version",
        `unsupported artifact schema_version ${JSON.stringify(value.schema_version)}`,
        "unsupported-version",
      )
    }
  }
  return null
}

function validateListLimit(limit) {
  const bound = classifyListBound({ total: 0, limit })
  if (!bound.ok) {
    return {
      ok: false,
      error: storeError(
        bound.reason,
        bound.detail,
        bound.reason === "list-limit-exceeded" ? "list-limit" : "invalid-input",
        { limit: bound.limit },
      ),
    }
  }
  return { ok: true, limit: bound.limit }
}

function validateMaxBytesOption(maxBytes) {
  if (maxBytes === undefined) return { ok: true, maxBytes: DEFAULT_MAX_READ_BYTES }
  const check = classifyReadSize({ bytes: 0, maxBytes })
  if (!check.ok) {
    return { ok: false, error: storeError("invalid-input", check.detail, "invalid-limit") }
  }
  return { ok: true, maxBytes: check.maxBytes }
}

export function defaultReviewRunId(packet) {
  if (jsonValueIssue(packet, "$", new Set(), 0)) {
    throw new Error("packet is not a JSON value")
  }
  return `review-${digestOf(packet).slice(7, 23)}`
}

// ---------------------------------------------------------------------------
// Root observation (pure scope policy over observed git/filesystem facts)

function runGit(dir, args) {
  const result = spawnSync("git", ["-C", dir, ...args], {
    encoding: "utf8",
    maxBuffer: 4 * 1024 * 1024,
    shell: false,
  })
  if (result.error) return { ok: false, code: result.error.code ?? "error", detail: "git spawn failed" }
  if (result.signal) return { ok: false, code: `signal:${result.signal}`, detail: `git signal ${result.signal}` }
  return { ok: true, status: result.status, stdout: result.stdout ?? "", stderr: result.stderr ?? "" }
}

function stripOneTrailingNewline(text) {
  if (text.endsWith("\r\n")) return text.slice(0, -2)
  if (text.endsWith("\n")) return text.slice(0, -1)
  return text
}

function lstatOrNull(path, fx, onError = null) {
  try {
    return fx.lstat(path)
  } catch (error) {
    if (error && (error.code === "ENOENT" || error.code === "ENOTDIR")) return null
    if (onError) onError(error)
    throw error
  }
}

function hasParentGitEntry(startDir, fx) {
  let current = dirname(startDir)
  while (true) {
    let stat = null
    try {
      stat = lstatOrNull(join(current, ".git"), fx)
    } catch {
      return false
    }
    if (stat !== null) return true
    const parent = dirname(current)
    if (parent === current) return false
    current = parent
  }
}

// Observe project root deterministically. Explicit project wins (including
// non-Git); otherwise the caller cwd is observed through git (nested cwd,
// linked worktree, nested repository, submodule) or non-Git. Missing store or
// project is refused; there is no HOME/global fallback.
export function observeProjectRoot({ cwd = null, explicitProject = null, effects = null } = {}) {
  const fx = effectsWith(effects)
  if (explicitProject !== undefined && explicitProject !== null) {
    if (
      typeof explicitProject !== "string" ||
      explicitProject.length === 0 ||
      explicitProject.includes("\0")
    ) {
      // Delegate field validation to the pure contract.
      return resolveProjectRoot({
        explicitProject,
        symlinkAncestry: { explicitProject: "safe" },
      })
    }
    const lexical = resolve(explicitProject)
    let stat = null
    try {
      stat = fx.lstat(lexical)
    } catch (error) {
      return rootRefusal(
        errorCode(error) === "ENOENT" || errorCode(error) === "ENOTDIR"
          ? "project-root-unavailable"
          : "root-invalid",
        `explicit project is not readable${errorCode(error) ? ` (${errorCode(error)})` : ""}`,
        lexical,
      )
    }
    if (stat === null) {
      return rootRefusal("project-root-unavailable", "explicit project does not exist", lexical)
    }
    let real = null
    try {
      const targetStat = stat.isSymbolicLink() ? fx.stat(lexical) : stat
      if (!targetStat.isDirectory()) {
        return rootRefusal("root-invalid", "explicit project is not a directory", lexical)
      }
      real = fx.realpath(lexical)
    } catch (error) {
      return rootRefusal(
        errorCode(error) === "ENOENT" ? "project-root-unavailable" : "root-invalid",
        `explicit project is not readable${errorCode(error) ? ` (${errorCode(error)})` : ""}`,
        lexical,
      )
    }
    return resolveProjectRoot({
      explicitProject: lexical,
      symlinkAncestry: { explicitProject: "safe" },
      realpaths: { explicitProject: real },
    })
  }

  if (cwd === undefined || cwd === null) {
    return resolveProjectRoot({ explicitProject: null, cwd: null })
  }
  if (typeof cwd !== "string" || cwd.length === 0 || cwd.includes("\0")) {
    return resolveProjectRoot({
      explicitProject: null,
      cwd,
      git: { insideWorkTree: false },
      symlinkAncestry: { cwd: "safe" },
    })
  }
  const lexicalCwd = resolve(cwd)
  let stat = null
  try {
    stat = fx.stat(lexicalCwd)
  } catch (error) {
    return rootRefusal(
      "project-root-unavailable",
      `cwd is not readable${errorCode(error) ? ` (${errorCode(error)})` : ""}`,
      lexicalCwd,
    )
  }
  if (!stat.isDirectory()) {
    return rootRefusal("project-root-unavailable", "cwd is not a directory", lexicalCwd)
  }
  let realCwd = null
  try {
    realCwd = fx.realpath(lexicalCwd)
  } catch (error) {
    return rootRefusal(
      "project-root-unavailable",
      `cwd realpath is not readable${errorCode(error) ? ` (${errorCode(error)})` : ""}`,
      lexicalCwd,
    )
  }

  const inside = runGit(realCwd, ["rev-parse", "--is-inside-work-tree"])
  if (!inside.ok) {
    return rootRefusal("git-observation-missing", inside.detail, realCwd)
  }
  const isWorkTree = inside.status === 0 && stripOneTrailingNewline(inside.stdout).trim() === "true"
  if (!isWorkTree) {
    return resolveProjectRoot({
      explicitProject: null,
      cwd: realCwd,
      git: { insideWorkTree: false },
      realpaths: { cwd: realCwd },
      symlinkAncestry: { cwd: "safe" },
    })
  }

  const topResult = runGit(realCwd, ["rev-parse", "--show-toplevel"])
  if (!topResult.ok || topResult.status !== 0) {
    return rootRefusal("git-top-level-missing", "git top-level could not be observed", realCwd)
  }
  const topLexical = stripOneTrailingNewline(topResult.stdout)
  let topReal = topLexical
  try {
    topReal = fx.realpath(topLexical)
  } catch (error) {
    return rootRefusal("root-invalid", `git top-level is not readable (${errorCode(error) ?? "error"})`, topLexical)
  }

  const gitDirResult = runGit(realCwd, ["rev-parse", "--absolute-git-dir"])
  const commonResult = runGit(realCwd, ["rev-parse", "--path-format=absolute", "--git-common-dir"])
  let linkedWorktree = false
  if (gitDirResult.ok && gitDirResult.status === 0 && commonResult.ok && commonResult.status === 0) {
    try {
      const gitDirReal = fx.realpath(stripOneTrailingNewline(gitDirResult.stdout))
      const commonDirText = stripOneTrailingNewline(commonResult.stdout)
      const commonDirReal = fx.realpath(
        commonDirText.startsWith("/") ? commonDirText : resolve(realCwd, commonDirText),
      )
      linkedWorktree = gitDirReal !== commonDirReal
    } catch {
      linkedWorktree = false
    }
  }
  const superResult = runGit(realCwd, ["rev-parse", "--show-superproject-working-tree"])
  const submodule =
    superResult.ok &&
    superResult.status === 0 &&
    stripOneTrailingNewline(superResult.stdout).length > 0
  let nestedRepository = false
  if (!linkedWorktree && !submodule) {
    try {
      nestedRepository = hasParentGitEntry(topReal, fx)
    } catch {
      nestedRepository = false
    }
  }

  return resolveProjectRoot({
    explicitProject: null,
    cwd: realCwd,
    git: {
      insideWorkTree: true,
      topLevel: topReal,
      linkedWorktree,
      nestedRepository,
      submodule,
    },
    realpaths: { cwd: realCwd, gitTopLevel: topReal },
    symlinkAncestry: { cwd: "safe", gitTopLevel: "safe" },
  })
}

function resolveProjectInput({ project = null, cwd = null, effects = null } = {}) {
  const fx = effectsWith(effects)
  const observed = observeProjectRoot({
    explicitProject: project ?? null,
    cwd: project === null || project === undefined ? cwd : null,
    effects: fx,
  })
  if (!observed.ok) {
    return {
      ok: false,
      fx,
      error: storeError(observed.reason, observed.detail, "invalid-project", { candidate: observed.candidate ?? null }),
    }
  }
  return { ok: true, fx, root: observed.root, observed }
}

// ---------------------------------------------------------------------------
// Contained project/store path observation

function observeProjectEntry(rootReal, relativePath, fx) {
  const validated = validateStoreRelativePath(relativePath)
  if (!validated.ok) {
    return {
      ok: false,
      error: storeError("invalid-path", `${validated.reason}: ${validated.detail}`, "unsafe-path"),
    }
  }
  const segments = validated.segments
  let current = rootReal
  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index]
    current = join(current, segment)
    const label = segments.slice(0, index + 1).join("/")
    let stat = null
    try {
      stat = fx.lstat(current)
    } catch (error) {
      if (error && (error.code === "ENOENT" || error.code === "ENOTDIR")) {
        return {
          ok: true,
          exists: false,
          state: "missing",
          storeRelative: validated.path,
          absPath: current,
          segments,
          existingAncestor: dirname(current),
        }
      }
      return { ok: false, error: ioFailure(error, "lstat", label) }
    }
    if (stat.isSymbolicLink()) {
      return {
        ok: false,
        error: storeError("unsafe-path", `symlink at path component ${label}`, "unsafe-path"),
      }
    }
    const isFinal = index === segments.length - 1
    if (!isFinal && !stat.isDirectory()) {
      return {
        ok: false,
        error: storeError("unsafe-path", `path component ${label} is not a directory`, "unsafe-path"),
      }
    }
    if (isFinal) {
      const state = stat.isDirectory()
        ? "directory"
        : stat.isFile()
          ? "regular-file"
          : "other"
      let real = null
      try {
        real = fx.realpath(current)
      } catch (error) {
        return { ok: false, error: ioFailure(error, "realpath", label) }
      }
      if (!isInsideRoot(rootReal, real)) {
        return {
          ok: false,
          error: storeError("unsafe-path", `path escapes project root at ${label}`, "unsafe-path"),
        }
      }
      return {
        ok: true,
        exists: true,
        state,
        stat,
        storeRelative: validated.path,
        absPath: current,
        segments,
      }
    }
  }
  return { ok: false, error: storeError("unsafe-path", "path could not be observed", "unsafe-path") }
}

function observeStorePath(rootReal, storeRelative, fx, { allowNonOperational = false } = {}) {
  const validated = validateStoreRelativePath(storeRelative)
  if (!validated.ok) {
    return {
      ok: false,
      error: storeError("invalid-path", `${validated.reason}: ${validated.detail}`, "unsafe-path"),
    }
  }
  if (!allowNonOperational) {
    const classified = classifyProjectPath(validated.path)
    if (!classified.ok || classified.kind !== "operational" || !classified.storeManaged) {
      return {
        ok: false,
        error: storeError(
          "unmanaged-path",
          "path is not a managed operational store path",
          "unmanaged-path",
        ),
      }
    }
  }
  return observeProjectEntry(rootReal, validated.path, fx)
}

function ensureParents(rootReal, segments, fx) {
  let current = rootReal
  for (let index = 0; index < segments.length - 1; index += 1) {
    const segment = segments[index]
    current = join(current, segment)
    const label = segments.slice(0, index + 1).join("/")
    let stat = null
    try {
      stat = fx.lstat(current)
    } catch (error) {
      if (!error || (error.code !== "ENOENT" && error.code !== "ENOTDIR")) {
        return ioFailure(error, "lstat", label)
      }
    }
    if (stat === null) {
      try {
        fx.mkdir(current)
      } catch (error) {
        if (errorCode(error) === "EEXIST") {
          try {
            stat = fx.lstat(current)
          } catch (reobserveError) {
            return ioFailure(reobserveError, "lstat", label)
          }
        } else {
          return ioFailure(error, "mkdir", label)
        }
      }
      if (stat === null) {
        try {
          stat = fx.lstat(current)
        } catch (error) {
          return ioFailure(error, "lstat", label)
        }
      }
      const parentFsync = fsyncDirectory(dirname(current), fx)
      if (!parentFsync.ok) return parentFsync
    }
    if (stat.isSymbolicLink()) {
      return storeError("unsafe-path", `symlink at path component ${label}`, "unsafe-path")
    }
    if (!stat.isDirectory()) {
      return storeError("unsafe-path", `path component ${label} is not a directory`, "unsafe-path")
    }
    let real = null
    try {
      real = fx.realpath(current)
    } catch (error) {
      return ioFailure(error, "realpath", label)
    }
    if (!isInsideRoot(rootReal, real)) {
      return storeError("unsafe-path", `directory escapes project root at ${label}`, "unsafe-path")
    }
  }
  return { ok: true }
}

function fsyncDirectory(dirPath, fx) {
  let fd = null
  try {
    fd = fx.open(dirPath, OPEN_FLAGS.readNoFollow)
    fx.fsync(fd)
    fx.close(fd)
    fd = null
    return { ok: true }
  } catch (error) {
    if (fd !== null) {
      try {
        fx.close(fd)
      } catch {}
    }
    return ioFailure(error, "fsync", "parent directory")
  }
}

function readBytesBounded(absPath, storeRelative, maxBytes, fx) {
  const limit = classifyReadSize({
    bytes: 0,
    maxBytes: maxBytes === undefined ? DEFAULT_MAX_READ_BYTES : maxBytes,
  })
  if (limit.reason === "invalid-limit") {
    return storeError("invalid-input", limit.detail, "invalid-limit")
  }
  const effectiveMax = limit.maxBytes
  let stat = null
  try {
    stat = fx.lstat(absPath)
  } catch (error) {
    return ioFailure(error, "lstat", storeRelative)
  }
  if (stat.isSymbolicLink()) {
    return storeError("unsafe-path", `record is a symlink at ${storeRelative}`, "unsafe-path")
  }
  if (!stat.isFile()) {
    return storeError("unsafe-path", `record is not a regular file at ${storeRelative}`, "unsafe-path")
  }
  const preSize = classifyReadSize({ bytes: stat.size, maxBytes: effectiveMax })
  if (!preSize.ok) {
    return storeError(
      preSize.reason === "size-exceeded" ? "size-exceeded" : "invalid-input",
      preSize.detail,
      preSize.reason === "size-exceeded" ? "size-exceeded" : "invalid-size",
    )
  }
  let fd = null
  try {
    try {
      fd = fx.open(absPath, OPEN_FLAGS.readNoFollow)
    } catch (error) {
      return ioFailure(error, "open", storeRelative)
    }
    const chunks = []
    let total = 0
    const chunkSize = 64 * 1024
    while (true) {
      const remaining = effectiveMax + 1 - total
      if (remaining <= 0) {
        return storeError(
          "size-exceeded",
          `record exceeds maximum ${effectiveMax} bytes`,
          "size-exceeded",
        )
      }
      const buffer = Buffer.alloc(Math.min(chunkSize, remaining))
      let read = 0
      try {
        read = fx.read(fd, buffer, 0, buffer.length, null)
      } catch (error) {
        return ioFailure(error, "read", storeRelative)
      }
      if (read === 0) break
      total += read
      if (total > effectiveMax) {
        return storeError(
          "size-exceeded",
          `record exceeds maximum ${effectiveMax} bytes`,
          "size-exceeded",
        )
      }
      chunks.push(buffer.subarray(0, read))
    }
    const bytes = Buffer.concat(chunks, total)
    return {
      ok: true,
      bytes,
      byteLength: total,
      maxBytes: effectiveMax,
      exactByteDigest: exactBytesDigest(bytes),
    }
  } finally {
    if (fd !== null) {
      try {
        fx.close(fd)
      } catch {}
    }
  }
}

function parseJsonRecord(bytes, storeRelative) {
  let value
  try {
    value = JSON.parse(bytes.toString("utf8"))
  } catch {
    return storeError("corrupt", `record is not valid JSON at ${storeRelative}`, "corrupt")
  }
  let canonicalJsonDigest
  try {
    canonicalJsonDigest = digestOf(value)
  } catch {
    return storeError("corrupt", `record cannot be canonicalized at ${storeRelative}`, "corrupt")
  }
  return { ok: true, value, canonicalJsonDigest }
}

function readRecordAtRoot(rootReal, { kind, runId, ref = null, maxBytes = undefined }, fx) {
  const kindCheck = validateStoreRecordKind(kind)
  if (!kindCheck.ok) return storeError("invalid-input", kindCheck.detail, "invalid-input")
  const pathResult = storeReferencePath(kindCheck.kind, runId, ref)
  if (!pathResult.ok) {
    return storeError(
      "invalid-path",
      `${pathResult.reason}: ${pathResult.detail}`,
      "unsafe-path",
    )
  }
  const observed = observeStorePath(rootReal, pathResult.path, fx)
  if (!observed.ok) return observed.error
  if (!observed.exists) {
    return storeError("missing", `record is missing at ${pathResult.path}`, "missing")
  }
  if (observed.state !== "regular-file") {
    return storeError(
      "unsafe-path",
      `record at ${pathResult.path} is ${observed.state}, not a regular file`,
      "unsafe-path",
    )
  }
  const read = readBytesBounded(observed.absPath, pathResult.path, maxBytes, fx)
  if (!read.ok) return read
  const parsed = parseJsonRecord(read.bytes, pathResult.path)
  if (!parsed.ok) return parsed
  const value = parsed.value
  if (kindCheck.kind === "manifest") {
    const classified = classifyStoreManifest(value, runId)
    if (!classified.ok) return classified
    return {
      ok: true,
      kind: "manifest",
      runId,
      ref: null,
      path: pathResult.path,
      value,
      manifest: classified.manifest,
      exactByteDigest: read.exactByteDigest,
      canonicalJsonDigest: parsed.canonicalJsonDigest,
      byteLength: read.byteLength,
    }
  }
  if (kindCheck.kind === "receipt") {
    const receiptError = validateReceiptRecordValue(value)
    if (receiptError) return receiptError
    return {
      ok: true,
      kind: "receipt",
      runId,
      ref,
      path: pathResult.path,
      value,
      exactByteDigest: read.exactByteDigest,
      canonicalJsonDigest: parsed.canonicalJsonDigest,
      byteLength: read.byteLength,
    }
  }
  const artifactVersionError = validateVersionedArtifactValue(value)
  if (artifactVersionError) return artifactVersionError
  return {
    ok: true,
    kind: "artifact",
    runId,
    ref,
    path: pathResult.path,
    value,
    exactByteDigest: read.exactByteDigest,
    canonicalJsonDigest: parsed.canonicalJsonDigest,
    byteLength: read.byteLength,
  }
}

// ---------------------------------------------------------------------------
// Publication

function preflightTarget(rootReal, storeRelative, fx, maxBytes) {
  const observed = observeStorePath(rootReal, storeRelative, fx)
  if (!observed.ok) return observed.error
  if (!observed.exists) return { ok: true, target: "missing" }
  if (observed.state === "regular-file") {
    const read = readBytesBounded(observed.absPath, storeRelative, maxBytes, fx)
    if (!read.ok) return read
    const parsed = parseJsonRecord(read.bytes, storeRelative)
    if (!parsed.ok) return parsed
    return {
      ok: true,
      target: "regular-file",
      existingExactBytesDigest: read.exactByteDigest,
      existingCanonicalJsonDigest: parsed.canonicalJsonDigest,
    }
  }
  return { ok: true, target: observed.state }
}

function publishBytesAtomic({
  rootReal,
  storeRelative,
  bytes,
  exactDigest,
  canonicalDigest,
  maxBytes,
  fx,
}) {
  const preflight = preflightTarget(rootReal, storeRelative, fx, maxBytes)
  if (!preflight.ok) return preflight
  const decision = decidePublication({
    path: storeRelative,
    target: preflight.target,
    managed: true,
    byteLength: bytes.length,
    maxBytes,
    newExactBytesDigest: exactDigest,
    newCanonicalJsonDigest: canonicalDigest,
    existingExactBytesDigest: preflight.existingExactBytesDigest,
    existingCanonicalJsonDigest: preflight.existingCanonicalJsonDigest,
  })
  if (!decision.ok) {
    return storeError(decision.reason, decision.detail, decision.marker, { path: storeRelative })
  }
  if (decision.action === "idempotent") {
    return {
      ok: true,
      status: "idempotent",
      path: storeRelative,
      exactByteDigest: exactDigest,
      canonicalJsonDigest: canonicalDigest,
      byteLength: bytes.length,
      wrote: false,
    }
  }
  const validated = validateStoreRelativePath(storeRelative)
  if (!validated.ok) {
    return storeError("invalid-path", `${validated.reason}: ${validated.detail}`, "unsafe-path")
  }
  const parents = ensureParents(rootReal, validated.segments, fx)
  if (!parents.ok) return parents
  const parentAbs = dirname(join(rootReal, ...validated.segments))
  const targetAbs = join(rootReal, ...validated.segments)
  const tempAbs = join(
    parentAbs,
    `${TEMP_FILE_PREFIX}${process.pid}-${randomBytes(6).toString("hex")}`,
  )
  let fd = null
  let tempExists = false

  const cleanupTemp = () => {
    if (fd !== null) {
      try {
        fx.close(fd)
      } catch {}
      fd = null
    }
    if (tempExists) {
      try {
        fx.unlink(tempAbs)
        tempExists = false
      } catch {}
    }
  }

  try {
    try {
      fd = fx.open(tempAbs, OPEN_FLAGS.writeExclusive, 0o600)
      tempExists = true
    } catch (error) {
      return ioFailure(error, "open", storeRelative)
    }
    let offset = 0
    while (offset < bytes.length) {
      let written = 0
      try {
        written = fx.write(fd, bytes, offset, bytes.length - offset, null)
      } catch (error) {
        cleanupTemp()
        return ioFailure(error, "write", storeRelative)
      }
      if (!Number.isInteger(written) || written <= 0) {
        cleanupTemp()
        return storeError("io-error", "write made no progress", "error", { path: storeRelative })
      }
      offset += written
    }
    try {
      fx.fsync(fd)
    } catch (error) {
      cleanupTemp()
      return ioFailure(error, "fsync", storeRelative)
    }
    try {
      fx.close(fd)
      fd = null
    } catch (error) {
      cleanupTemp()
      return ioFailure(error, "close", storeRelative)
    }
    try {
      fx.link(tempAbs, targetAbs)
    } catch (error) {
      const code = errorCode(error)
      if (code === "EEXIST") {
        cleanupTemp()
        const again = preflightTarget(rootReal, storeRelative, fx, maxBytes)
        if (!again.ok) return again
        const redecide = decidePublication({
          path: storeRelative,
          target: again.target,
          managed: true,
          byteLength: bytes.length,
          maxBytes,
          newExactBytesDigest: exactDigest,
          newCanonicalJsonDigest: canonicalDigest,
          existingExactBytesDigest: again.existingExactBytesDigest,
          existingCanonicalJsonDigest: again.existingCanonicalJsonDigest,
        })
        if (redecide.ok && redecide.action === "idempotent") {
          return {
            ok: true,
            status: "idempotent",
            path: storeRelative,
            exactByteDigest: exactDigest,
            canonicalJsonDigest: canonicalDigest,
            byteLength: bytes.length,
            wrote: false,
          }
        }
        return storeError(
          "content-conflict",
          "concurrent publication created different content at the same immutable target",
          "conflict",
          { path: storeRelative },
        )
      }
      cleanupTemp()
      return ioFailure(error, "link", storeRelative)
    }
    try {
      fx.unlink(tempAbs)
      tempExists = false
    } catch {
      // An orphan temp file is explicit and recoverable; publication itself
      // already occurred. Never auto-delete another path here.
    }
    const parentFsync = fsyncDirectory(parentAbs, fx)
    if (!parentFsync.ok) {
      // Durability could not be established: fail closed and remove the record
      // this call just created (never an existing/unmanaged path), then verify
      // the rollback truthfully.
      let stillExists = true
      try {
        fx.unlink(targetAbs)
      } catch (error) {
        if (errorCode(error) !== "ENOENT") stillExists = true
      }
      try {
        const remaining = fx.lstat(targetAbs)
        stillExists = remaining !== null && remaining !== undefined
      } catch (error) {
        stillExists = !(errorCode(error) === "ENOENT" || errorCode(error) === "ENOTDIR")
      }
      if (tempExists) {
        try {
          fx.unlink(tempAbs)
          tempExists = false
        } catch {}
      }
      if (!stillExists) {
        return {
          ...parentFsync,
          wrote: false,
          changed: false,
          rollback: "restored",
          recoveryRequired: false,
        }
      }
      return {
        ...parentFsync,
        detail: `${parentFsync.detail}; rollback failed, created record remains at ${storeRelative}`,
        wrote: true,
        changed: true,
        rollback: "failed",
        recoveryRequired: true,
        state: "recovery-required",
      }
    }
    return {
      ok: true,
      status: "created",
      path: storeRelative,
      exactByteDigest: exactDigest,
      canonicalJsonDigest: canonicalDigest,
      byteLength: bytes.length,
      wrote: true,
    }
  } finally {
    cleanupTemp()
  }
}

function replaceFileAtomic({
  rootReal,
  relativePath,
  bytes,
  fx,
  expectedExistingPresent = undefined,
  expectedExistingDigest = undefined,
}) {
  const validated = validateStoreRelativePath(relativePath)
  if (!validated.ok) {
    return storeError("invalid-path", `${validated.reason}: ${validated.detail}`, "unsafe-path")
  }
  const observed = observeProjectEntry(rootReal, validated.path, fx)
  if (!observed.ok) return observed.error
  if (observed.exists && observed.state !== "regular-file") {
    return storeError(
      "unreadable",
      `${validated.path} is ${observed.state}; refusing to replace it`,
      "unreadable",
    )
  }
  const parents = ensureParents(rootReal, validated.segments, fx)
  if (!parents.ok) return parents
  const parentAbs = dirname(join(rootReal, ...validated.segments))
  const targetAbs = join(rootReal, ...validated.segments)
  const tempFiles = new Set()

  const writeTemp = (data) => {
    const tempAbs = join(
      parentAbs,
      `${TEMP_FILE_PREFIX}${process.pid}-${randomBytes(6).toString("hex")}`,
    )
    let fd = null
    try {
      try {
        fd = fx.open(tempAbs, OPEN_FLAGS.writeExclusive, 0o600)
        tempFiles.add(tempAbs)
      } catch (error) {
        return { ok: false, error: ioFailure(error, "open", validated.path) }
      }
      let offset = 0
      while (offset < data.length) {
        let written = 0
        try {
          written = fx.write(fd, data, offset, data.length - offset, null)
        } catch (error) {
          return { ok: false, error: ioFailure(error, "write", validated.path) }
        }
        if (!Number.isInteger(written) || written <= 0) {
          return {
            ok: false,
            error: storeError("io-error", "write made no progress", "error", { path: validated.path }),
          }
        }
        offset += written
      }
      try {
        fx.fsync(fd)
      } catch (error) {
        return { ok: false, error: ioFailure(error, "fsync", validated.path) }
      }
      try {
        fx.close(fd)
        fd = null
      } catch (error) {
        return { ok: false, error: ioFailure(error, "close", validated.path) }
      }
      return { ok: true, tempAbs }
    } finally {
      if (fd !== null) {
        try {
          fx.close(fd)
        } catch {}
      }
    }
  }

  const cleanupTemps = () => {
    for (const tempAbs of tempFiles) {
      try {
        fx.unlink(tempAbs)
      } catch {}
      tempFiles.delete(tempAbs)
    }
  }

  try {
    const temp = writeTemp(bytes)
    if (!temp.ok) return temp.error

    // Final content/type revalidation immediately before rename: fail closed
    // if the target changed concurrently (no silent overwrite) and capture the
    // exact preimage for rollback.
    const recheck = observeProjectEntry(rootReal, validated.path, fx)
    if (!recheck.ok) return recheck.error
    if (expectedExistingPresent !== undefined && recheck.exists !== expectedExistingPresent) {
      return storeError(
        "plan-stale",
        `${validated.path} existence changed before replace`,
        "plan-stale",
        { wrote: false, changed: false },
      )
    }
    if (recheck.exists && recheck.state !== "regular-file") {
      return storeError("unreadable", `${validated.path} changed type before replace`, "unreadable")
    }
    let preimage = { existed: false, bytes: null }
    if (recheck.exists) {
      const preimageRead = readBytesBounded(
        recheck.absPath,
        validated.path,
        DEFAULT_MAX_READ_BYTES,
        fx,
      )
      if (!preimageRead.ok) return preimageRead
      const currentDigest = digestOf({ text: preimageRead.bytes.toString("utf8") })
      if (expectedExistingDigest !== undefined && currentDigest !== expectedExistingDigest) {
        return storeError(
          "plan-stale",
          `${validated.path} content changed before replace`,
          "plan-stale",
          { wrote: false, changed: false },
        )
      }
      preimage = { existed: true, bytes: Buffer.from(preimageRead.bytes) }
    }
    try {
      fx.rename(temp.tempAbs, targetAbs)
      tempFiles.delete(temp.tempAbs)
    } catch (error) {
      return ioFailure(error, "rename", validated.path)
    }
    const parentFsync = fsyncDirectory(parentAbs, fx)
    if (parentFsync.ok) {
      return { ok: true, wrote: true, changed: true, path: validated.path }
    }
    // Post-rename durability failure: restore the exact preimage and report
    // recovery truthfully (never claim nothing changed if rollback failed).
    const rollback = (() => {
      if (preimage.existed) {
        const rollbackTemp = writeTemp(preimage.bytes)
        if (!rollbackTemp.ok) return { restored: false, detail: "rollback temp write failed" }
        try {
          fx.rename(rollbackTemp.tempAbs, targetAbs)
          tempFiles.delete(rollbackTemp.tempAbs)
        } catch {
          return { restored: false, detail: "rollback rename failed" }
        }
      } else {
        try {
          fx.unlink(targetAbs)
        } catch (error) {
          if (errorCode(error) !== "ENOENT") return { restored: false, detail: "rollback unlink failed" }
        }
      }
      const verify = observeProjectEntry(rootReal, validated.path, fx)
      if (!verify.ok) return { restored: false, detail: "rollback verification failed" }
      if (preimage.existed) {
        if (!verify.exists || verify.state !== "regular-file") {
          return { restored: false, detail: "rollback target missing or changed type" }
        }
        const restoredRead = readBytesBounded(
          verify.absPath,
          validated.path,
          DEFAULT_MAX_READ_BYTES,
          fx,
        )
        if (!restoredRead.ok) return { restored: false, detail: "rollback read failed" }
        if (!Buffer.from(restoredRead.bytes).equals(preimage.bytes)) {
          return { restored: false, detail: "rollback bytes do not match preimage" }
        }
      } else if (verify.exists) {
        return { restored: false, detail: "rollback target still exists" }
      }
      const rollbackFsync = fsyncDirectory(parentAbs, fx)
      return { restored: true, durable: rollbackFsync.ok }
    })()
    if (rollback.restored) {
      return {
        ...parentFsync,
        detail: `${parentFsync.detail}; previous content restored`,
        wrote: false,
        changed: false,
        rollback: "restored",
        durabilityEstablished: rollback.durable,
        recoveryRequired: false,
        state: "restored",
      }
    }
    return {
      ...parentFsync,
      detail: `${parentFsync.detail}; rollback failed (${rollback.detail}), target may contain the new content`,
      wrote: true,
      changed: true,
      rollback: "failed",
      durabilityEstablished: false,
      recoveryRequired: true,
      state: "recovery-required",
    }
  } finally {
    cleanupTemps()
  }
}

// ---------------------------------------------------------------------------
// Public put/get/list/resolve

export function putRecord({
  project = null,
  cwd = null,
  kind = "artifact",
  runId,
  ref = null,
  value,
  maxBytes = undefined,
  effects = null,
} = {}) {
  const resolved = resolveProjectInput({ project, cwd, effects })
  if (!resolved.ok) return resolved.error
  const { fx, root } = resolved
  const kindCheck = validateStoreRecordKind(kind)
  if (!kindCheck.ok) return storeError("invalid-input", kindCheck.detail, "invalid-input")
  if (kindCheck.kind === "manifest" && ref !== null && ref !== undefined) {
    return storeError("invalid-input", "manifest records do not take a separate ref", "invalid-input")
  }
  if (kindCheck.kind !== "manifest" && (ref === null || ref === undefined)) {
    return storeError("invalid-input", `${kindCheck.kind} records require a ref`, "invalid-input")
  }
  const pathResult = storeReferencePath(kindCheck.kind, runId, ref)
  if (!pathResult.ok) {
    return storeError("invalid-path", `${pathResult.reason}: ${pathResult.detail}`, "unsafe-path")
  }
  const serialized = serializeStoreRecord(value)
  if (!serialized.ok) return serialized
  const { bytes, canonicalJsonDigest: canonical } = serialized
  const limit = classifyReadSize({
    bytes: bytes.length,
    maxBytes: maxBytes === undefined ? DEFAULT_MAX_READ_BYTES : maxBytes,
  })
  if (!limit.ok) {
    return storeError(
      limit.reason === "size-exceeded" ? "size-exceeded" : "invalid-input",
      limit.detail,
      limit.reason === "size-exceeded" ? "size-exceeded" : "invalid-limit",
    )
  }
  if (kindCheck.kind === "manifest") {
    const manifestCheck = classifyStoreManifest(value, runId, { allowIncomplete: true })
    if (!manifestCheck.ok) return manifestCheck
  }
  if (kindCheck.kind === "receipt") {
    const receiptError = validateReceiptRecordValue(value)
    if (receiptError) return receiptError
  }
  if (kindCheck.kind === "artifact") {
    const artifactError = validateVersionedArtifactValue(value)
    if (artifactError) return artifactError
  }
  const exact = exactBytesDigest(bytes)
  const published = publishBytesAtomic({
    rootReal: root,
    storeRelative: pathResult.path,
    bytes,
    exactDigest: exact,
    canonicalDigest: canonical,
    maxBytes: limit.maxBytes,
    fx,
  })
  if (!published.ok) return published
  return {
    ok: true,
    status: published.status,
    wrote: published.wrote,
    path: pathResult.path,
    reference: {
      kind: kindCheck.kind,
      runId,
      ref: kindCheck.kind === "manifest" ? null : ref,
    },
    exactByteDigest: exact,
    canonicalJsonDigest: canonical,
    byteLength: bytes.length,
  }
}

export function getRecord({
  project = null,
  cwd = null,
  kind = "artifact",
  runId,
  ref = null,
  maxBytes = undefined,
  effects = null,
} = {}) {
  const resolved = resolveProjectInput({ project, cwd, effects })
  if (!resolved.ok) return resolved.error
  return readRecordAtRoot(resolved.root, { kind, runId, ref, maxBytes }, resolved.fx)
}

export function resolveRecord({
  project = null,
  cwd = null,
  reference = null,
  kind = "artifact",
  runId = null,
  ref = null,
  maxBytes = undefined,
  effects = null,
} = {}) {
  let resolvedRunId = runId
  let resolvedKind = kind
  let resolvedRef = ref
  if (typeof reference === "string") {
    const parsed = parseStoredPacketReference(reference)
    if (!parsed.ok) return storeError("invalid-reference", parsed.detail, "unsafe-path")
    resolvedRunId = parsed.runId
    resolvedKind = "artifact"
    resolvedRef = parsed.artifactRef
  } else if (reference && typeof reference === "object" && !Array.isArray(reference)) {
    resolvedRunId = reference.runId ?? null
    resolvedKind = reference.kind ?? "artifact"
    resolvedRef = reference.ref ?? null
  }
  return getRecord({
    project,
    cwd,
    kind: resolvedKind,
    runId: resolvedRunId,
    ref: resolvedRef,
    maxBytes,
    effects,
  })
}

export function listRecords({
  project = null,
  cwd = null,
  runId,
  kind = "receipt",
  limit = undefined,
  effects = null,
} = {}) {
  const resolved = resolveProjectInput({ project, cwd, effects })
  if (!resolved.ok) return resolved.error
  const { fx, root } = resolved
  const kindCheck = validateStoreRecordKind(kind)
  if (!kindCheck.ok || kindCheck.kind === "manifest") {
    return storeError("invalid-input", "listRecords supports receipt or artifact directories", "invalid-input")
  }
  const run = validateRunId(runId)
  if (!run.ok) return storeError("invalid-path", run.detail, "unsafe-path")
  const limitCheck = validateListLimit(limit)
  if (!limitCheck.ok) return limitCheck.error
  const effectiveLimit = limitCheck.limit
  const dirRel = `${RUNS_ROOT}/${run.runId}/${kindCheck.kind === "receipt" ? RUN_RECEIPTS_DIR : RUN_ARTIFACTS_DIR}`
  const observedDir = observeStorePath(root, dirRel, fx)
  if (!observedDir.ok) return observedDir.error
  if (!observedDir.exists) {
    return {
      ok: true,
      runId: run.runId,
      kind: kindCheck.kind,
      path: dirRel,
      storePresent: false,
      entries: [],
      orphans: [],
      total: 0,
      limit: effectiveLimit,
      truncated: false,
    }
  }
  if (observedDir.state !== "directory") {
    return storeError("unsafe-path", `${dirRel} is not a directory`, "unsafe-path")
  }
  let names
  try {
    names = fx.readdir(observedDir.absPath)
  } catch (error) {
    return ioFailure(error, "readdir", dirRel)
  }
  names = names.map((name) => String(name)).sort(compareCodeUnits)
  const bound = classifyListBound({ total: names.length, limit: effectiveLimit })
  if (!bound.ok) {
    return storeError(bound.reason, bound.detail, "list-limit", {
      limit: bound.limit,
      total: bound.total,
      truncated: bound.truncated,
    })
  }
  const entries = []
  const orphans = []
  for (const name of names) {
    const entryRel = `${dirRel}/${name}`
    const abs = join(observedDir.absPath, name)
    let stat = null
    try {
      stat = fx.lstat(abs)
    } catch (error) {
      return ioFailure(error, "lstat", entryRel)
    }
    const state = stat.isSymbolicLink()
      ? "symlink"
      : stat.isDirectory()
        ? "directory"
        : stat.isFile()
          ? "regular-file"
          : "other"
    if (name.startsWith(TEMP_FILE_PREFIX)) {
      orphans.push({ name, path: entryRel, state })
      continue
    }
    entries.push({ name, path: entryRel, state })
  }
  return {
    ok: true,
    runId: run.runId,
    kind: kindCheck.kind,
    path: dirRel,
    storePresent: true,
    entries,
    orphans,
    total: names.length,
    limit: bound.limit,
    truncated: false,
  }
}

export function listRuns({
  project = null,
  cwd = null,
  limit = undefined,
  maxBytes = undefined,
  effects = null,
} = {}) {
  const resolved = resolveProjectInput({ project, cwd, effects })
  if (!resolved.ok) return resolved.error
  const limitCheck = validateListLimit(limit)
  if (!limitCheck.ok) return limitCheck.error
  const effectiveLimit = limitCheck.limit
  const maxBytesCheck = validateMaxBytesOption(maxBytes)
  if (!maxBytesCheck.ok) return maxBytesCheck.error
  const { fx, root } = resolved
  const observedDir = observeStorePath(root, RUNS_ROOT, fx)
  if (!observedDir.ok) return observedDir.error
  if (!observedDir.exists) {
    return {
      ok: true,
      path: RUNS_ROOT,
      storePresent: false,
      entries: [],
      orphans: [],
      total: 0,
      limit: effectiveLimit,
      truncated: false,
    }
  }
  if (observedDir.state !== "directory") {
    return storeError("unsafe-path", `${RUNS_ROOT} is not a directory`, "unsafe-path")
  }
  let names
  try {
    names = fx.readdir(observedDir.absPath)
  } catch (error) {
    return ioFailure(error, "readdir", RUNS_ROOT)
  }
  names = names.map((name) => String(name)).sort(compareCodeUnits)
  const bound = classifyListBound({ total: names.length, limit: effectiveLimit })
  if (!bound.ok) {
    return storeError(bound.reason, bound.detail, "list-limit", {
      limit: bound.limit,
      total: bound.total,
      truncated: bound.truncated,
    })
  }
  const entries = []
  const orphans = []
  for (const name of names) {
    const runPath = `${RUNS_ROOT}/${name}`
    const abs = join(observedDir.absPath, name)
    if (name.startsWith(TEMP_FILE_PREFIX)) {
      let stat = null
      try {
        stat = fx.lstat(abs)
      } catch (error) {
        return ioFailure(error, "lstat", runPath)
      }
      orphans.push({
        name,
        path: runPath,
        state: stat.isSymbolicLink() ? "symlink" : stat.isFile() ? "regular-file" : "other",
      })
      continue
    }
    const runIdCheck = validateRunId(name)
    if (!runIdCheck.ok) {
      entries.push({ runId: name, path: runPath, status: "invalid-name", reason: "invalid-run-id" })
      continue
    }
    let stat = null
    try {
      stat = fx.lstat(abs)
    } catch (error) {
      return ioFailure(error, "lstat", runPath)
    }
    if (stat.isSymbolicLink()) {
      entries.push({ runId: name, path: runPath, status: "unsafe-path", reason: "symlink-run" })
      continue
    }
    if (!stat.isDirectory()) {
      entries.push({ runId: name, path: runPath, status: "invalid-run", reason: "not-a-directory" })
      continue
    }
    const manifest = readRecordAtRoot(
      root,
      { kind: "manifest", runId: name, ref: null, maxBytes: maxBytesCheck.maxBytes },
      fx,
    )
    if (manifest.ok) {
      entries.push({
        runId: name,
        path: runPath,
        status: "complete",
        packetRef: manifest.manifest.packet.ref,
        receiptCount: manifest.manifest.receipts.length,
      })
    } else {
      entries.push({
        runId: name,
        path: runPath,
        status: manifest.reason === "missing" ? "incomplete-run" : manifest.reason,
        reason: manifest.reason,
        marker: manifest.marker,
        detail: manifest.detail,
      })
    }
  }
  return {
    ok: true,
    path: RUNS_ROOT,
    storePresent: true,
    entries,
    orphans,
    total: names.length,
    limit: bound.limit,
    truncated: false,
  }
}

function scanOperationalEntries(rootReal, fx, maxEntries) {
  const collected = []
  let visited = 0
  const queue = []
  for (const root of MANAGED_OPERATIONAL_ROOTS) {
    const observed = observeStorePath(rootReal, root, fx)
    if (!observed.ok) return observed
    if (!observed.exists) continue
    if (observed.state !== "directory") {
      visited += 1
      if (visited > maxEntries) {
        return storeError(
          "list-limit-exceeded",
          `store inventory exceeds limit ${maxEntries}`,
          "list-limit",
          { limit: maxEntries, truncated: true },
        )
      }
      collected.push({ path: root, kind: observed.state === "regular-file" ? "file" : "other", size: observed.stat?.size ?? 0 })
      continue
    }
    queue.push({ abs: observed.absPath, rel: root })
  }
  while (queue.length > 0) {
    const current = queue.pop()
    let names
    try {
      names = fx.readdir(current.abs)
    } catch (error) {
      if (errorCode(error) === "ENOENT") continue
      return ioFailure(error, "readdir", current.rel)
    }
    names = names.map((name) => String(name)).sort(compareCodeUnits)
    for (const name of names) {
      visited += 1
      if (visited > maxEntries) {
        return storeError(
          "list-limit-exceeded",
          `store inventory exceeds limit ${maxEntries}`,
          "list-limit",
          { limit: maxEntries, truncated: true },
        )
      }
      const relPath = `${current.rel}/${name}`
      const validated = validateStoreRelativePath(relPath)
      if (!validated.ok) {
        collected.push({ path: relPath, kind: "other", size: 0, unsafe: true })
        continue
      }
      const abs = join(current.abs, name)
      let stat = null
      try {
        stat = fx.lstat(abs)
      } catch (error) {
        return ioFailure(error, "lstat", relPath)
      }
      if (stat.isSymbolicLink()) {
        collected.push({ path: relPath, kind: "symlink", size: stat.size })
      } else if (stat.isDirectory()) {
        queue.push({ abs, rel: relPath })
      } else if (stat.isFile()) {
        collected.push({ path: relPath, kind: "file", size: stat.size })
      } else {
        collected.push({ path: relPath, kind: "other", size: stat.size })
      }
    }
  }
  collected.sort((left, right) => compareCodeUnits(left.path, right.path))
  return { ok: true, entries: collected }
}

export function listOrphans({
  project = null,
  cwd = null,
  limit = undefined,
  effects = null,
} = {}) {
  const resolved = resolveProjectInput({ project, cwd, effects })
  if (!resolved.ok) return resolved.error
  const maxEntries = limit === undefined ? DEFAULT_MAX_LIST_ENTRIES : limit
  const boundCheck = classifyListBound({ total: 0, limit: maxEntries })
  if (!boundCheck.ok) return storeError("invalid-input", boundCheck.detail, "invalid-limit")
  const entryCheck = observeStorePath(resolved.root, EVIDENCE_ROOT, resolved.fx)
  if (!entryCheck.ok) return entryCheck.error
  if (!entryCheck.exists) {
    return { ok: true, storePresent: false, orphans: [], total: 0, limit: maxEntries }
  }
  const scanned = scanOperationalEntries(resolved.root, resolved.fx, maxEntries)
  if (!scanned.ok) return scanned
  const orphans = scanned.entries
    .filter((entry) => entry.path.split("/").pop().startsWith(TEMP_FILE_PREFIX))
    .map((entry) => ({ path: entry.path, kind: entry.kind, size: entry.size }))
  const filtered = orphans.filter((entry) => {
    const base = entry.path.split("/").pop()
    return typeof base === "string" && base.startsWith(TEMP_FILE_PREFIX)
  })
  const bound = classifyListBound({ total: filtered.length, limit: maxEntries })
  if (!bound.ok) {
    return storeError(bound.reason, bound.detail, "list-limit", {
      limit: bound.limit,
      total: bound.total,
      truncated: bound.truncated,
    })
  }
  return {
    ok: true,
    storePresent: true,
    orphans: filtered,
    total: filtered.length,
    limit: bound.limit,
  }
}

// ---------------------------------------------------------------------------
// Cleanup planner and explicit-approval application

function normalizeProtectionList(list, label) {
  if (list === undefined || list === null) return { ok: true, entries: [] }
  if (!Array.isArray(list)) {
    return { ok: false, error: storeError("invalid-input", `${label} must be an array of store-relative paths`, "invalid-input") }
  }
  const entries = []
  for (const item of list) {
    if (typeof item !== "string" || item.length === 0) {
      return { ok: false, error: storeError("invalid-input", `${label} entries must be non-empty store-relative paths`, "invalid-input") }
    }
    const cleaned = item.replace(/\/+$/, "")
    const validated = validateStoreRelativePath(cleaned)
    if (!validated.ok) {
      return {
        ok: false,
        error: storeError(
          "invalid-input",
          `${label} entry is invalid: ${validated.reason}: ${validated.detail}`,
          "invalid-input",
        ),
      }
    }
    entries.push(validated.path)
  }
  return { ok: true, entries }
}

function matchesProtection(path, entries) {
  return entries.some((entry) => path === entry || path.startsWith(`${entry}/`))
}

export function planCleanup({
  project = null,
  cwd = null,
  references = [],
  pinned = [],
  active = [],
  legacy = [],
  limit = undefined,
  effects = null,
} = {}) {
  const resolved = resolveProjectInput({ project, cwd, effects })
  if (!resolved.ok) return resolved.error
  const refs = normalizeProtectionList(references, "references")
  if (!refs.ok) return refs.error
  const pins = normalizeProtectionList(pinned, "pinned")
  if (!pins.ok) return pins.error
  const actives = normalizeProtectionList(active, "active")
  if (!actives.ok) return actives.error
  const legacies = normalizeProtectionList(legacy, "legacy")
  if (!legacies.ok) return legacies.error

  const maxEntries = limit === undefined ? 5000 : limit
  const boundCheck = classifyListBound({ total: 0, limit: maxEntries })
  if (!boundCheck.ok) return storeError("invalid-input", boundCheck.detail, "invalid-limit")

  const scanned = scanOperationalEntries(resolved.root, resolved.fx, maxEntries)
  if (!scanned.ok) return scanned
  const records = []
  for (const entry of scanned.entries) {
    if (entry.unsafe) {
      records.push({ path: entry.path, managed: false })
      continue
    }
    const isFile = entry.kind === "file"
    const base = entry.path.split("/").pop() ?? ""
    const isTemp = base.startsWith(TEMP_FILE_PREFIX)
    const isCache = entry.path === CACHE_ROOT || entry.path.startsWith(`${CACHE_ROOT}/`)
    const lifecycle = isTemp ? "temporary" : isCache ? "cache" : "operational"
    const protectedByList = {
      referenced: matchesProtection(entry.path, refs.entries),
      pinned: matchesProtection(entry.path, pins.entries),
      active: matchesProtection(entry.path, actives.entries),
      legacy: matchesProtection(entry.path, legacies.entries),
    }
    records.push({
      path: entry.path,
      lifecycle,
      managed: isFile,
      referenced: protectedByList.referenced,
      pinned: protectedByList.pinned,
      active: protectedByList.active,
      legacy: protectedByList.legacy,
    })
  }
  const built = buildCleanupPlan(records)
  if (!built.ok) return storeError("invalid-input", built.detail, "invalid-input")
  const planDigest = digestOf({ version: "cleanup-plan:v1", entries: built.entries })
  return {
    ok: true,
    dryRun: true,
    wrote: false,
    storePresent: scanned.entries.length > 0,
    entries: built.entries,
    candidates: built.candidates,
    retained: built.retained,
    scanned: scanned.entries.length,
    limit: maxEntries,
    planDigest,
  }
}

export function applyCleanupPlan({
  project = null,
  cwd = null,
  plan = null,
  approved = false,
  references = [],
  pinned = [],
  active = [],
  legacy = [],
  limit = undefined,
  effects = null,
} = {}) {
  const fx = effectsWith(effects)
  if (approved !== true) {
    return storeError("approval-required", "cleanup application requires explicit approval", "approval-required", {
      wrote: false,
      deleted: [],
      dryRun: false,
    })
  }
  if (!plan || typeof plan !== "object" || typeof plan.planDigest !== "string") {
    return storeError("invalid-input", "cleanup plan is missing a planDigest", "invalid-input", {
      wrote: false,
      deleted: [],
    })
  }
  const resolved = resolveProjectInput({ project, cwd, effects: fx })
  if (!resolved.ok) return { ...resolved.error, wrote: false, deleted: [] }
  const current = planCleanup({
    project: resolved.root,
    references,
    pinned,
    active,
    legacy,
    limit,
    effects: fx,
  })
  if (!current.ok) return { ...current, wrote: false, deleted: [] }
  if (current.planDigest !== plan.planDigest) {
    return storeError("plan-stale", "cleanup plan is stale or does not match the current dry-run plan", "plan-stale", {
      wrote: false,
      deleted: [],
      currentPlanDigest: current.planDigest,
    })
  }
  const refs = normalizeProtectionList(references, "references")
  const pins = normalizeProtectionList(pinned, "pinned")
  const actives = normalizeProtectionList(active, "active")
  const legacies = normalizeProtectionList(legacy, "legacy")
  if (!refs.ok || !pins.ok || !actives.ok || !legacies.ok) {
    return { ...(refs.ok ? (pins.ok ? (actives.ok ? legacies : actives) : pins) : refs).error, wrote: false, deleted: [] }
  }
  const deleted = []
  for (const candidate of current.candidates) {
    const validated = validateStoreRelativePath(candidate)
    if (!validated.ok) {
      return storeError("plan-stale", `cleanup candidate became invalid: ${candidate}`, "plan-stale", {
        wrote: deleted.length > 0,
        deleted,
      })
    }
    const classified = classifyProjectPath(validated.path)
    const owned =
      classified.ok &&
      classified.kind === "operational" &&
      classified.storeManaged &&
      MANAGED_OPERATIONAL_ROOTS.some(
        (root) => validated.path === root || validated.path.startsWith(`${root}/`),
      )
    if (!owned) {
      return storeError("plan-stale", `cleanup candidate is no longer owned: ${candidate}`, "plan-stale", {
        wrote: deleted.length > 0,
        deleted,
      })
    }
    if (
      matchesProtection(validated.path, refs.entries) ||
      matchesProtection(validated.path, pins.entries) ||
      matchesProtection(validated.path, actives.entries) ||
      matchesProtection(validated.path, legacies.entries)
    ) {
      return storeError("plan-stale", `cleanup candidate became protected: ${candidate}`, "plan-stale", {
        wrote: deleted.length > 0,
        deleted,
      })
    }
    const observed = observeStorePath(resolved.root, validated.path, fx)
    if (!observed.ok) {
      return { ...observed.error, wrote: deleted.length > 0, deleted }
    }
    if (!observed.exists || observed.state !== "regular-file") {
      return storeError("plan-stale", `cleanup candidate changed before mutation: ${candidate}`, "plan-stale", {
        wrote: deleted.length > 0,
        deleted,
      })
    }
    const base = validated.path.split("/").pop() ?? ""
    const isCache = validated.path.startsWith(`${CACHE_ROOT}/`)
    if (!base.startsWith(TEMP_FILE_PREFIX) && !isCache) {
      return storeError("plan-stale", `cleanup candidate is no longer a temporary/cache path: ${candidate}`, "plan-stale", {
        wrote: deleted.length > 0,
        deleted,
      })
    }
    try {
      fx.unlink(observed.absPath)
    } catch (error) {
      return {
        ...ioFailure(error, "unlink", candidate, { wrote: deleted.length > 0, deleted }),
      }
    }
    deleted.push(validated.path)
  }
  return {
    ok: true,
    dryRun: false,
    wrote: deleted.length > 0,
    deleted,
    retained: current.retained,
    planDigest: current.planDigest,
  }
}

// ---------------------------------------------------------------------------
// Legacy migration planner and explicit-approval application

function readMigrationSource(rootReal, sourcePath, maxBytes, fx) {
  const validated = validateStoreRelativePath(sourcePath)
  if (!validated.ok) {
    return { ok: false, error: storeError("invalid-path", `${validated.reason}: ${validated.detail}`, "unsafe-path") }
  }
  const classified = classifyProjectPath(validated.path)
  if (!classified.ok) {
    return { ok: false, error: storeError("invalid-input", "legacy source cannot be classified", "invalid-input") }
  }
  if (classified.kind === "operational" || classified.kind === "activation") {
    return {
      ok: false,
      error: storeError(
        "invalid-input",
        "legacy source may not be managed operational store state or activation state",
        "invalid-input",
      ),
    }
  }
  const observed = observeProjectEntry(rootReal, validated.path, fx)
  if (!observed.ok) return { ok: false, error: observed.error }
  if (!observed.exists) {
    return { ok: false, error: storeError("missing", `legacy source is missing at ${validated.path}`, "missing") }
  }
  if (observed.state !== "regular-file") {
    return {
      ok: false,
      error: storeError("unsafe-path", `legacy source is ${observed.state}, not a regular file`, "unsafe-path"),
    }
  }
  const read = readBytesBounded(observed.absPath, validated.path, maxBytes, fx)
  if (!read.ok) return { ok: false, error: read }
  const parsed = parseJsonRecord(read.bytes, validated.path)
  if (!parsed.ok) return { ok: false, error: parsed }
  return {
    ok: true,
    sourcePath: validated.path,
    bytes: read.bytes,
    exactByteDigest: read.exactByteDigest,
    canonicalJsonDigest: parsed.canonicalJsonDigest,
    byteLength: read.byteLength,
  }
}

function migrationKindOrder(kind) {
  const check = validateStoreRecordKind(kind)
  if (!check.ok) return 3
  if (check.kind === "manifest") return 2
  if (check.kind === "artifact") return 1
  return 0
}

export function planLegacyMigration({
  project = null,
  cwd = null,
  entries = [],
  maxBytes = undefined,
  effects = null,
} = {}) {
  const resolved = resolveProjectInput({ project, cwd, effects })
  if (!resolved.ok) return resolved.error
  if (!Array.isArray(entries)) {
    return storeError("invalid-input", "migration entries must be an array", "invalid-input")
  }
  const maxBytesCheck = validateMaxBytesOption(maxBytes)
  if (!maxBytesCheck.ok) return maxBytesCheck.error
  const { fx, root } = resolved
  const max = maxBytesCheck.maxBytes
  const prefixBound = classifyListBound({ total: entries.length, limit: Math.max(DEFAULT_MAX_LIST_ENTRIES, entries.length) })
  if (!prefixBound.ok && prefixBound.reason !== "list-limit-exceeded") {
    return storeError("invalid-input", prefixBound.detail, "invalid-limit")
  }
  const planned = []
  for (const entry of entries) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      return storeError("invalid-input", "migration entry must be an object", "invalid-input")
    }
    const source = entry.source
    const kindCheck = validateStoreRecordKind(entry.kind)
    const targetPathResult = kindCheck.ok
      ? storeReferencePath(kindCheck.kind, entry.runId, entry.ref ?? null)
      : { ok: false, reason: "invalid-kind", detail: kindCheck.detail }
    const baseEntry = {
      source,
      kind: entry.kind ?? null,
      runId: entry.runId ?? null,
      ref: entry.ref ?? null,
      targetPath: targetPathResult.ok ? targetPathResult.path : null,
    }
    if (!targetPathResult.ok) {
      planned.push({
        ...baseEntry,
        action: "refuse",
        reason: "invalid-target",
        detail: `${targetPathResult.reason}: ${targetPathResult.detail}`,
        sourceExactByteDigest: null,
        sourceCanonicalJsonDigest: null,
      })
      continue
    }
    const sourceRead = readMigrationSource(root, source, max, fx)
    if (!sourceRead.ok) {
      const action =
        sourceRead.error.reason === "missing"
          ? "refuse"
          : sourceRead.error.reason === "invalid-input" || sourceRead.error.reason === "unsafe-path"
            ? "refuse"
            : "refuse"
      planned.push({
        ...baseEntry,
        action,
        reason: sourceRead.error.reason,
        detail: sourceRead.error.detail,
        sourceExactByteDigest: null,
        sourceCanonicalJsonDigest: null,
      })
      continue
    }
    const preflight = preflightTarget(root, targetPathResult.path, fx, max)
    if (!preflight.ok) {
      planned.push({
        ...baseEntry,
        action: "refuse",
        reason: preflight.reason,
        detail: preflight.detail,
        sourceExactByteDigest: sourceRead.exactByteDigest,
        sourceCanonicalJsonDigest: sourceRead.canonicalJsonDigest,
      })
      continue
    }
    const decision = decideLegacyMigration({
      sourcePath: sourceRead.sourcePath,
      sourceExists: true,
      sourceExactBytesDigest: sourceRead.exactByteDigest,
      sourceCanonicalJsonDigest: sourceRead.canonicalJsonDigest,
      target: {
        path: targetPathResult.path,
        target: preflight.target,
        managed: true,
        byteLength: sourceRead.byteLength,
        maxBytes: max,
        existingExactBytesDigest: preflight.existingExactBytesDigest,
        existingCanonicalJsonDigest: preflight.existingCanonicalJsonDigest,
      },
    })
    planned.push({
      ...baseEntry,
      action: decision.action,
      reason: decision.reason,
      detail: decision.detail,
      sourceExactByteDigest: sourceRead.exactByteDigest,
      sourceCanonicalJsonDigest: sourceRead.canonicalJsonDigest,
    })
  }
  planned.sort((left, right) => {
    const kindDelta = migrationKindOrder(left.kind) - migrationKindOrder(right.kind)
    if (kindDelta !== 0) return kindDelta
    const targetDelta = compareCodeUnits(left.targetPath ?? "", right.targetPath ?? "")
    if (targetDelta !== 0) return targetDelta
    return compareCodeUnits(left.source, right.source)
  })
  const planDigest = digestOf({
    version: "migration-plan:v1",
    entries: planned.map((entry) => ({
      source: entry.source,
      kind: entry.kind,
      runId: entry.runId,
      ref: entry.ref,
      targetPath: entry.targetPath,
      action: entry.action,
      reason: entry.reason,
      sourceExactByteDigest: entry.sourceExactByteDigest,
      sourceCanonicalJsonDigest: entry.sourceCanonicalJsonDigest,
    })),
  })
  return {
    ok: true,
    dryRun: true,
    wrote: false,
    entries: planned,
    copies: planned.filter((entry) => entry.action === "copy").map((entry) => entry.targetPath),
    skips: planned.filter((entry) => entry.action === "skip-identical").map((entry) => entry.targetPath),
    conflicts: planned.filter((entry) => entry.action === "conflict").map((entry) => entry.targetPath),
    refused: planned
      .filter((entry) => entry.action === "refuse")
      .map((entry) => entry.targetPath ?? entry.source),
    planDigest,
  }
}

export function applyMigrationPlan({
  project = null,
  cwd = null,
  plan = null,
  approved = false,
  entries = null,
  maxBytes = undefined,
  effects = null,
} = {}) {
  const fx = effectsWith(effects)
  if (approved !== true) {
    return storeError("approval-required", "legacy migration application requires explicit approval", "approval-required", {
      wrote: false,
      published: [],
      dryRun: false,
    })
  }
  if (!plan || typeof plan !== "object" || typeof plan.planDigest !== "string") {
    return storeError("invalid-input", "migration plan is missing a planDigest", "invalid-input", {
      wrote: false,
      published: [],
    })
  }
  const descriptors =
    entries ??
    (Array.isArray(plan.entries)
      ? plan.entries.map((entry) => ({
          source: entry.source,
          kind: entry.kind,
          runId: entry.runId,
          ref: entry.ref,
        }))
      : null)
  if (!Array.isArray(descriptors)) {
    return storeError("invalid-input", "migration entries are missing", "invalid-input", {
      wrote: false,
      published: [],
    })
  }
  const resolved = resolveProjectInput({ project, cwd, effects: fx })
  if (!resolved.ok) return { ...resolved.error, wrote: false, published: [] }
  const current = planLegacyMigration({
    project: resolved.root,
    entries: descriptors,
    maxBytes,
    effects: fx,
  })
  if (!current.ok) return { ...current, wrote: false, published: [] }
  if (current.planDigest !== plan.planDigest) {
    return storeError("plan-stale", "migration plan is stale or does not match current sources/targets", "plan-stale", {
      wrote: false,
      published: [],
      currentPlanDigest: current.planDigest,
    })
  }
  if (current.conflicts.length > 0 || current.refused.length > 0) {
    return storeError(
      "migration-refused",
      `migration plan has conflicting or refused entries: ${[...current.conflicts, ...current.refused].join(", ")}`,
      "refused",
      {
        wrote: false,
        published: [],
        conflicts: current.conflicts,
        refused: current.refused,
      },
    )
  }
  const max = maxBytes === undefined ? DEFAULT_MAX_READ_BYTES : maxBytes
  const payloads = []
  for (const entry of current.entries) {
    if (entry.action !== "copy") continue
    const sourceRead = readMigrationSource(resolved.root, entry.source, max, fx)
    if (!sourceRead.ok) {
      return {
        ...sourceRead.error,
        wrote: false,
        published: [],
      }
    }
    if (
      sourceRead.exactByteDigest !== entry.sourceExactByteDigest ||
      sourceRead.canonicalJsonDigest !== entry.sourceCanonicalJsonDigest
    ) {
      return storeError("plan-stale", `legacy source changed since planning: ${entry.source}`, "plan-stale", {
        wrote: false,
        published: [],
      })
    }
    payloads.push({ entry, sourceRead })
  }
  const published = []
  for (const payload of payloads) {
    const { entry, sourceRead } = payload
    const targetPreflight = preflightTarget(resolved.root, entry.targetPath, fx, max)
    if (!targetPreflight.ok) {
      return {
        ...targetPreflight,
        wrote: published.length > 0,
        published,
        incomplete: published.length > 0,
      }
    }
    const written = publishBytesAtomic({
      rootReal: resolved.root,
      storeRelative: entry.targetPath,
      bytes: sourceRead.bytes,
      exactDigest: sourceRead.exactByteDigest,
      canonicalDigest: sourceRead.canonicalJsonDigest,
      maxBytes: max,
      fx,
    })
    if (!written.ok) {
      return {
        ...written,
        wrote: published.length > 0,
        published,
        incomplete: published.length > 0,
      }
    }
    published.push({ path: entry.targetPath, status: written.status, source: entry.source })
  }
  return {
    ok: true,
    dryRun: false,
    wrote: published.some((item) => item.status === "created"),
    published,
    skipped: current.skips,
    planDigest: current.planDigest,
  }
}

// ---------------------------------------------------------------------------
// Gitignore planner and explicit-approval application

function findNestedGitignore(rootReal, fx, maxEntries) {
  const peritia = observeProjectEntry(rootReal, ".peritia", fx)
  if (!peritia.ok) return { ok: false, error: peritia.error }
  if (!peritia.exists) return { ok: true, found: false }
  if (peritia.state !== "directory") return { ok: true, found: false }
  let visited = 0
  const stack = [{ abs: peritia.absPath, rel: ".peritia" }]
  while (stack.length > 0) {
    const current = stack.pop()
    let names
    try {
      names = fx.readdir(current.abs)
    } catch (error) {
      return { ok: false, error: ioFailure(error, "readdir", current.rel) }
    }
    names = names.map((name) => String(name)).sort(compareCodeUnits)
    for (const name of names) {
      visited += 1
      if (visited > maxEntries) {
        return {
          ok: false,
          error: storeError(
            "existing-unreadable",
            `nested gitignore scan exceeded limit ${maxEntries}`,
            "unreadable",
          ),
        }
      }
      const rel = `${current.rel}/${name}`
      if (name === ".gitignore") return { ok: true, found: true, path: rel }
      const abs = join(current.abs, name)
      let stat = null
      try {
        stat = fx.lstat(abs)
      } catch (error) {
        return { ok: false, error: ioFailure(error, "lstat", rel) }
      }
      if (stat.isSymbolicLink()) continue
      if (stat.isDirectory()) stack.push({ abs, rel })
    }
  }
  return { ok: true, found: false }
}

export function planGitignore({
  project = null,
  cwd = null,
  rules = undefined,
  limit = undefined,
  effects = null,
} = {}) {
  const resolved = resolveProjectInput({ project, cwd, effects })
  if (!resolved.ok) return resolved.error
  const { fx, root } = resolved
  const maxEntries = limit === undefined ? DEFAULT_MAX_LIST_ENTRIES : limit
  const entry = observeProjectEntry(root, ".gitignore", fx)
  if (!entry.ok) {
    return {
      ok: false,
      dryRun: true,
      changed: false,
      reason: "existing-unreadable",
      line: null,
      detail: entry.error.detail,
    }
  }
  let existingText = ""
  if (entry.exists) {
    if (entry.state !== "regular-file") {
      return {
        ok: false,
        dryRun: true,
        changed: false,
        reason: "existing-unreadable",
        line: null,
        detail: ".gitignore is not a regular file",
      }
    }
    const read = readBytesBounded(entry.absPath, ".gitignore", DEFAULT_MAX_READ_BYTES, fx)
    if (!read.ok) {
      return {
        ok: false,
        dryRun: true,
        changed: false,
        reason: "existing-unreadable",
        line: null,
        detail: read.detail,
      }
    }
    existingText = read.bytes.toString("utf8")
  }
  const nested = findNestedGitignore(root, fx, maxEntries)
  if (!nested.ok) {
    return {
      ok: false,
      dryRun: true,
      changed: false,
      reason: "existing-unreadable",
      line: null,
      detail: nested.error.detail,
    }
  }
  if (nested.found) {
    return {
      ok: false,
      dryRun: true,
      changed: false,
      reason: "conflicting-rule",
      line: null,
      detail: `nested .gitignore hazard at ${nested.path}`,
    }
  }
  const purePlan = planGitignoreUpdate({ existingText, rules })
  if (!purePlan.ok) {
    return { ...purePlan, dryRun: true, wrote: false }
  }
  const existingPresent = entry.exists === true
  const existingDigest = digestOf({ text: existingText })
  const resultDigest = exactBytesDigest(Buffer.from(purePlan.text, "utf8"))
  const planDigest = digestOf({
    version: "gitignore-plan:v1",
    existingPresent,
    existingDigest,
    resultDigest,
    applied: purePlan.applied,
    skipped: purePlan.skipped,
  })
  return {
    ok: true,
    dryRun: true,
    wrote: false,
    changed: purePlan.changed,
    applied: purePlan.applied,
    skipped: purePlan.skipped,
    preserved: purePlan.preserved,
    text: purePlan.text,
    existingPresent,
    existingDigest,
    resultDigest,
    planDigest,
  }
}

export function applyGitignorePlan({
  project = null,
  cwd = null,
  plan = null,
  approved = false,
  limit = undefined,
  effects = null,
} = {}) {
  const fx = effectsWith(effects)
  if (approved !== true) {
    return storeError("approval-required", "gitignore application requires explicit approval", "approval-required", {
      wrote: false,
      changed: false,
      dryRun: false,
    })
  }
  if (!plan || typeof plan !== "object" || typeof plan.planDigest !== "string") {
    return storeError("invalid-input", "gitignore plan is missing a planDigest", "invalid-input", {
      wrote: false,
      changed: false,
    })
  }
  const resolved = resolveProjectInput({ project, cwd, effects: fx })
  if (!resolved.ok) return { ...resolved.error, wrote: false, changed: false }
  const current = planGitignore({ project: resolved.root, limit, effects: fx })
  if (!current.ok) {
    return {
      ok: false,
      dryRun: false,
      wrote: false,
      changed: false,
      reason: current.reason,
      line: current.line ?? null,
      detail: current.detail,
    }
  }
  if (current.planDigest !== plan.planDigest) {
    return storeError("plan-stale", "gitignore plan is stale or does not match the current .gitignore", "plan-stale", {
      wrote: false,
      changed: false,
      currentPlanDigest: current.planDigest,
    })
  }
  if (!current.changed) {
    return {
      ok: true,
      dryRun: false,
      wrote: false,
      changed: false,
      applied: [],
      skipped: current.skipped,
      planDigest: current.planDigest,
    }
  }
  const bytes = Buffer.from(current.text, "utf8")
  const written = replaceFileAtomic({
    rootReal: resolved.root,
    relativePath: ".gitignore",
    bytes,
    fx,
    expectedExistingPresent: current.existingPresent,
    expectedExistingDigest: current.existingDigest,
  })
  if (!written.ok) {
    return {
      ...written,
      dryRun: false,
      applied: written.changed === true ? current.applied : [],
      skipped: current.skipped,
      planDigest: current.planDigest,
    }
  }
  return {
    ok: true,
    dryRun: false,
    wrote: true,
    changed: true,
    applied: current.applied,
    skipped: current.skipped,
    planDigest: current.planDigest,
  }
}

// ---------------------------------------------------------------------------
// ReviewPacket publication and stored packet resolution

function publishPreparedRecords({ rootReal, records, fx }) {
  const states = []
  for (const record of records) {
    const preflight = preflightTarget(rootReal, record.path, fx, record.maxBytes)
    if (!preflight.ok) return preflight
    const decision = decidePublication({
      path: record.path,
      target: preflight.target,
      managed: true,
      byteLength: record.bytes.length,
      maxBytes: record.maxBytes,
      newExactBytesDigest: record.exactDigest,
      newCanonicalJsonDigest: record.canonicalDigest,
      existingExactBytesDigest: preflight.existingExactBytesDigest,
      existingCanonicalJsonDigest: preflight.existingCanonicalJsonDigest,
    })
    if (!decision.ok) {
      return storeError(
        decision.reason,
        `${record.label}: ${decision.detail}`,
        decision.marker,
        { path: record.path },
      )
    }
    states.push({ record, action: decision.action })
  }
  const manifestState = states.find((state) => state.record.kind === "manifest")
  if (manifestState && manifestState.action === "idempotent") {
    const missing = states.find(
      (state) => state.record.kind !== "manifest" && state.action === "create",
    )
    if (missing) {
      return storeError(
        "incomplete-run",
        `existing manifest references missing record ${missing.record.path}`,
        "incomplete",
      )
    }
    return {
      ok: true,
      status: "idempotent",
      wrote: false,
      written: [],
      records: states.map((state) => ({
        label: state.record.label,
        path: state.record.path,
        status: "idempotent",
      })),
    }
  }
  const written = []
  const results = []
  const ordered = states.slice().sort((left, right) => {
    const leftOrder = left.record.kind === "manifest" ? 1 : 0
    const rightOrder = right.record.kind === "manifest" ? 1 : 0
    if (leftOrder !== rightOrder) return leftOrder - rightOrder
    return compareCodeUnits(left.record.path, right.record.path)
  })
  for (const state of ordered) {
    if (state.action === "idempotent") {
      results.push({
        label: state.record.label,
        path: state.record.path,
        status: "idempotent",
      })
      continue
    }
    const published = publishBytesAtomic({
      rootReal,
      storeRelative: state.record.path,
      bytes: state.record.bytes,
      exactDigest: state.record.exactDigest,
      canonicalDigest: state.record.canonicalDigest,
      maxBytes: state.record.maxBytes,
      fx,
    })
    if (!published.ok) {
      return {
        ...published,
        written,
        partial: written.length > 0,
        incomplete: written.length > 0,
      }
    }
    if (published.wrote) written.push(state.record.path)
    results.push({
      label: state.record.label,
      path: state.record.path,
      status: published.status,
    })
  }
  return {
    ok: true,
    status: "created",
    wrote: written.length > 0,
    written,
    records: results,
  }
}

export function publishReviewPacket({
  project = null,
  cwd = null,
  packet,
  runId,
  collectionStatus = "complete",
  maxBytes = undefined,
  effects = null,
} = {}) {
  const resolved = resolveProjectInput({ project, cwd, effects })
  if (!resolved.ok) return resolved.error
  const { fx, root } = resolved
  const run = validateRunId(runId)
  if (!run.ok) {
    return storeError("invalid-path", `run id: ${run.detail}`, "unsafe-path")
  }
  const packetCheck = validatePacket(packet)
  if (!packetCheck.ok) {
    return storeError(
      "invalid-packet",
      `packet failed validation: ${packetCheck.errors.map((error) => error.code).join(", ")}`,
      "corrupt",
    )
  }
  if (collectionStatus !== "complete" && collectionStatus !== "incomplete") {
    return storeError("invalid-input", "collectionStatus must be complete or incomplete", "invalid-input")
  }
  const limit = classifyReadSize({
    bytes: 0,
    maxBytes: maxBytes === undefined ? DEFAULT_MAX_READ_BYTES : maxBytes,
  })
  if (limit.reason === "invalid-limit") {
    return storeError("invalid-input", limit.detail, "invalid-limit")
  }
  const max = limit.maxBytes
  const receiptEntries = []
  const receiptRecords = []
  const seenIds = new Set()
  for (const receipt of Array.isArray(packet.evidence) ? packet.evidence : []) {
    const receiptError = validateReceiptRecordValue(receipt)
    if (receiptError) return receiptError
    const idKey = validateBoundedKey(receipt.id)
    if (!idKey.ok) {
      return storeError("invalid-path", `receipt id is not a safe bounded key: ${idKey.reason}`, "unsafe-path")
    }
    if (seenIds.has(idKey.key)) {
      return storeError("invalid-lineage", `duplicate embedded receipt id ${idKey.key}`, "invalid-lineage")
    }
    seenIds.add(idKey.key)
    const ref = `${idKey.key}.json`
    const pathResult = storeReferencePath("receipt", run.runId, ref)
    if (!pathResult.ok) {
      return storeError("invalid-path", `${pathResult.reason}: ${pathResult.detail}`, "unsafe-path")
    }
    const serialized = serializeStoreRecord(receipt)
    if (!serialized.ok) return serialized
    const { bytes } = serialized
    if (bytes.length > max) {
      return storeError(
        "size-exceeded",
        `receipt ${idKey.key} is ${bytes.length} bytes; maximum is ${max}`,
        "size-exceeded",
      )
    }
    const exact = serialized.exactByteDigest
    const canonical = serialized.canonicalJsonDigest
    receiptEntries.push({
      id: idKey.key,
      ref,
      exact_byte_digest: exact,
      canonical_json_digest: canonical,
    })
    receiptRecords.push({
      kind: "receipt",
      label: `receipt:${idKey.key}`,
      path: pathResult.path,
      bytes,
      exactDigest: exact,
      canonicalDigest: canonical,
      maxBytes: max,
    })
  }
  receiptEntries.sort((left, right) => compareCodeUnits(left.id, right.id))
  receiptRecords.sort((left, right) => compareCodeUnits(left.path, right.path))
  const packetRef = "packet.json"
  const packetPathResult = storeReferencePath("artifact", run.runId, packetRef)
  if (!packetPathResult.ok) {
    return storeError("invalid-path", `${packetPathResult.reason}: ${packetPathResult.detail}`, "unsafe-path")
  }
  const packetSerialized = serializeStoreRecord(packet)
  if (!packetSerialized.ok) return packetSerialized
  const packetBytes = packetSerialized.bytes
  if (packetBytes.length > max) {
    return storeError(
      "size-exceeded",
      `packet is ${packetBytes.length} bytes; maximum is ${max}`,
      "size-exceeded",
    )
  }
  const packetExact = packetSerialized.exactByteDigest
  const packetCanonical = packetSerialized.canonicalJsonDigest
  const manifest = {
    layout_version: STORE_LAYOUT_VERSION,
    kind: STORE_MANIFEST_KIND,
    run_id: run.runId,
    status: collectionStatus === "complete" ? "completed" : "incomplete",
    collection_status: collectionStatus,
    created_at: packet.created_at,
    policy_digest: packet.policy_digest,
    subject_reviewed_digest: packet.subject.reviewed_subject_digest,
    packet: {
      ref: packetRef,
      exact_byte_digest: packetExact,
      canonical_json_digest: packetCanonical,
    },
    receipts: receiptEntries,
  }
  const manifestCheck = classifyStoreManifest(manifest, run.runId, { allowIncomplete: true })
  if (!manifestCheck.ok) return manifestCheck
  const manifestPathResult = storeReferencePath("manifest", run.runId)
  if (!manifestPathResult.ok) {
    return storeError("invalid-path", `${manifestPathResult.reason}: ${manifestPathResult.detail}`, "unsafe-path")
  }
  const manifestSerialized = serializeStoreRecord(manifest)
  if (!manifestSerialized.ok) return manifestSerialized
  const manifestBytes = manifestSerialized.bytes
  if (manifestBytes.length > max) {
    return storeError(
      "size-exceeded",
      `manifest is ${manifestBytes.length} bytes; maximum is ${max}`,
      "size-exceeded",
    )
  }
  const records = [
    ...receiptRecords,
    {
      kind: "artifact",
      label: "packet",
      path: packetPathResult.path,
      bytes: packetBytes,
      exactDigest: packetExact,
      canonicalDigest: packetCanonical,
      maxBytes: max,
    },
    {
      kind: "manifest",
      label: "manifest",
      path: manifestPathResult.path,
      bytes: manifestBytes,
      exactDigest: manifestSerialized.exactByteDigest,
      canonicalDigest: manifestSerialized.canonicalJsonDigest,
      maxBytes: max,
    },
  ]
  const published = publishPreparedRecords({ rootReal: root, records, fx })
  if (!published.ok) return published
  return {
    ok: true,
    status: published.status,
    wrote: published.wrote,
    runId: run.runId,
    manifestPath: manifestPathResult.path,
    packet: {
      ref: packetRef,
      path: packetPathResult.path,
      exactByteDigest: packetExact,
      canonicalJsonDigest: packetCanonical,
    },
    receipts: receiptEntries.map((entry) => ({
      id: entry.id,
      ref: entry.ref,
      exactByteDigest: entry.exact_byte_digest,
      canonicalJsonDigest: entry.canonical_json_digest,
    })),
    records: published.records,
    written: published.written,
  }
}

export function loadStoredReviewPacket({
  project = null,
  cwd = null,
  reference,
  maxBytes = undefined,
  effects = null,
} = {}) {
  const parsed = parseStoredPacketReference(reference)
  if (!parsed.ok) {
    return storeError("invalid-reference", parsed.detail, "unsafe-path")
  }
  const resolved = resolveProjectInput({ project, cwd, effects })
  if (!resolved.ok) return resolved.error
  const { fx, root } = resolved
  const manifestResult = readRecordAtRoot(
    root,
    { kind: "manifest", runId: parsed.runId, ref: null, maxBytes },
    fx,
  )
  if (!manifestResult.ok) return manifestResult
  const manifest = manifestResult.manifest
  if (manifest.packet.ref !== parsed.artifactRef) {
    return storeError(
      "invalid-lineage",
      "requested stored artifact is not the manifest packet reference",
      "invalid-lineage",
    )
  }
  const artifactResult = readRecordAtRoot(
    root,
    { kind: "artifact", runId: parsed.runId, ref: parsed.artifactRef, maxBytes },
    fx,
  )
  if (!artifactResult.ok) return artifactResult
  const packetValue = artifactResult.value
  if (typeof packetValue !== "object" || packetValue === null || Array.isArray(packetValue)) {
    return storeError("corrupt", "stored packet is not a JSON object", "corrupt")
  }
  if (!Object.prototype.hasOwnProperty.call(packetValue, "schema_version")) {
    return storeError("corrupt", "stored packet schema_version is missing", "corrupt")
  }
  if (typeof packetValue.schema_version !== "string") {
    return storeError("corrupt", "stored packet schema_version must be a string", "corrupt")
  }
  if (packetValue.schema_version !== EVIDENCE_SCHEMA_VERSION) {
    return storeError(
      "unsupported-version",
      `unsupported packet schema_version ${JSON.stringify(packetValue.schema_version)}`,
      "unsupported-version",
    )
  }
  const exactCheck = validateDigestValue(manifest.packet.exact_byte_digest)
  if (!exactCheck.ok || exactCheck.digest !== artifactResult.exactByteDigest) {
    return storeError(
      "digest-mismatch",
      "stored packet exact-bytes digest does not match manifest",
      "corrupt",
    )
  }
  const canonicalCheck = validateDigestValue(manifest.packet.canonical_json_digest)
  if (!canonicalCheck.ok || canonicalCheck.digest !== artifactResult.canonicalJsonDigest) {
    return storeError(
      "digest-mismatch",
      "stored packet canonical-json digest does not match manifest",
      "corrupt",
    )
  }
  const packetCheck = validatePacket(packetValue)
  if (!packetCheck.ok) {
    return storeError(
      "corrupt",
      `stored packet failed validation: ${packetCheck.errors.map((error) => error.code).join(", ")}`,
      "corrupt",
      { errors: packetCheck.errors.map((error) => error.code) },
    )
  }
  if (manifest.policy_digest !== packetValue.policy_digest) {
    return storeError(
      "invalid-lineage",
      "manifest policy_digest does not match the stored packet policy_digest",
      "invalid-lineage",
    )
  }
  if (manifest.subject_reviewed_digest !== packetValue.subject.reviewed_subject_digest) {
    return storeError(
      "invalid-lineage",
      "manifest subject_reviewed_digest does not match the stored packet subject",
      "invalid-lineage",
    )
  }
  if (manifest.created_at !== packetValue.created_at) {
    return storeError(
      "invalid-lineage",
      "manifest created_at does not match the stored packet created_at",
      "invalid-lineage",
    )
  }
  const embedded = Array.isArray(packetValue.evidence) ? packetValue.evidence : []
  const embeddedById = new Map()
  for (const receipt of embedded) {
    const receiptError = validateReceiptRecordValue(receipt)
    if (receiptError) return receiptError
    if (!receipt || typeof receipt !== "object" || typeof receipt.id !== "string") {
      return storeError(
        "invalid-lineage",
        "stored packet has an embedded receipt without a valid id",
        "invalid-lineage",
      )
    }
    if (embeddedById.has(receipt.id)) {
      return storeError(
        "invalid-lineage",
        `stored packet has duplicate embedded receipt id ${receipt.id}`,
        "invalid-lineage",
      )
    }
    embeddedById.set(receipt.id, receipt)
  }
  if (embeddedById.size !== manifest.receipts.length) {
    return storeError(
      "invalid-lineage",
      "manifest receipt list does not match embedded packet receipts",
      "invalid-lineage",
    )
  }
  const verifiedReceipts = []
  for (const entry of manifest.receipts) {
    if (!embeddedById.has(entry.id)) {
      return storeError(
        "invalid-lineage",
        `manifest receipt ${entry.id} is not embedded in packet`,
        "invalid-lineage",
      )
    }
    const embeddedReceipt = embeddedById.get(entry.id)
    if (digestOf(embeddedReceipt) !== entry.canonical_json_digest) {
      return storeError(
        "digest-mismatch",
        `embedded receipt ${entry.id} digest does not match manifest`,
        "corrupt",
      )
    }
    const receiptResult = readRecordAtRoot(
      root,
      { kind: "receipt", runId: parsed.runId, ref: entry.ref, maxBytes },
      fx,
    )
    if (!receiptResult.ok) return receiptResult
    if (
      receiptResult.exactByteDigest !== entry.exact_byte_digest ||
      receiptResult.canonicalJsonDigest !== entry.canonical_json_digest
    ) {
      return storeError(
        "digest-mismatch",
        `stored receipt ${entry.id} digests do not match manifest`,
        "corrupt",
      )
    }
    if (!receiptResult.value || receiptResult.value.id !== entry.id) {
      return storeError(
        "invalid-lineage",
        `stored receipt ${entry.id} identity mismatch`,
        "invalid-lineage",
      )
    }
    verifiedReceipts.push({
      id: entry.id,
      ref: entry.ref,
      path: receiptResult.path,
      exactByteDigest: receiptResult.exactByteDigest,
      canonicalJsonDigest: receiptResult.canonicalJsonDigest,
    })
  }
  return {
    ok: true,
    packet: packetValue,
    manifest,
    runId: parsed.runId,
    artifactRef: parsed.artifactRef,
    artifactPath: artifactResult.path,
    exactByteDigest: artifactResult.exactByteDigest,
    canonicalJsonDigest: artifactResult.canonicalJsonDigest,
    receipts: verifiedReceipts,
  }
}
