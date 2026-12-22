// src/adapters/evidence/bundle-io.ts — bounded effect adapter for the portable
// evidence bundle export and read-only inspection (SPEC-0223 / ADR-0015).
//
// Export is an explicit caller action: it reads the project-local evidence
// store through the existing read-only store adapter, copies only the
// allowlisted store-manifest-referenced packet/receipt artifacts and the source
// store manifest byte-for-byte (verified exact and canonical digests, never
// rehashed), and publishes a 1.0.0 versioned manifest plus files through
// same-parent bounded staging, per-file fsync, an atomic no-clobber directory
// reservation, manifest-last ordering and parent-directory fsync where
// supported. Durability or cleanup failure fails closed and reports
// recovery-required; a partial bundle is never claimed complete. No sensitive
// inclusion flag exists; the best-effort leak/redaction guard refuses
// credential-like content. Inspection is strictly read-only: it never
// extracts, executes, writes, follows untrusted symlinks, or calls a model or
// the network; absent explicit current facts leave applicability/staleness
// unknown and no result grants eligibility, approval or authority.

import { randomBytes } from "node:crypto"
import * as nodeFs from "node:fs"
import type { Stats } from "node:fs"
import { dirname, join, resolve } from "node:path"
import {
  BUNDLE_MANIFEST_FILE,
  BUNDLE_SOURCE_MANIFEST_FILE,
  MAX_BUNDLE_ARTIFACT_BYTES,
  MAX_BUNDLE_ENTRIES,
  MAX_BUNDLE_MANIFEST_BYTES,
  MAX_BUNDLE_TOTAL_BYTES,
  buildBundleManifest,
  canonicalJsonDigestOf,
  emptyBundleCurrent,
  emptyExportResult,
  exactBytesDigestOf,
  exportedBundleResult,
  findSensitiveContent,
  inspectBundleFacts,
  inspectBundleFactsDetailed,
  type BundleArtifactEntry,
  type BundleCurrentBinding,
  type BundleCurrentException,
  type BundleCurrentObligation,
  type BundleExportResult,
  type DetailedBundleFacts,
  type BundleFinding,
  type BundleInspectionResult,
  type ExportSourceArtifact,
  type NormalizedBundleCurrent,
  type ObservedBundleFile,
} from "../../capabilities/evidence/bundle.ts"
import {
  buildReviewReadyProjection,
  type ReviewReadyProjection,
} from "../../capabilities/evidence/review-ready.ts"
import {
  canonical as canonicalContractJson,
  isValidReceiptTimestamp,
} from "../../capabilities/evidence/contract.ts"
import {
  classifyStoreManifest,
  isPathContainedIn,
  validateRunId,
  validateStoreRelativePath,
  type StoreManifest,
} from "../../capabilities/evidence/store.ts"
import { loadStoredReviewPacket, observeProjectRoot } from "./store-io.ts"

const OPEN_FLAGS = Object.freeze({
  read: nodeFs.constants.O_RDONLY ?? 0,
  readNoFollow: (nodeFs.constants.O_RDONLY ?? 0) | (nodeFs.constants.O_NOFOLLOW ?? 0),
  writeExclusive:
    (nodeFs.constants.O_WRONLY ?? 0) |
    (nodeFs.constants.O_CREAT ?? 0) |
    (nodeFs.constants.O_EXCL ?? 0),
})

const MAX_READ_CHUNK = 64 * 1024
const STAGING_PREFIX = ".peritia-bundle-tmp-"

export type BundleEffects = {
  lstat(path: string): Stats
  stat(path: string): Stats
  realpath(path: string): string
  readdir(path: string): string[]
  open(path: string, flags: number, mode?: number): number
  write(fd: number, buffer: Buffer, offset: number, length: number, position: number | null): number
  read(fd: number, buffer: Buffer, offset: number, length: number, position: number | null): number
  close(fd: number): void
  fsync(fd: number): void
  mkdir(path: string, mode?: number): void
  rmdir(path: string): void
  unlink(path: string): void
  rename(oldPath: string, newPath: string): void
  link(existingPath: string, newPath: string): void
}

export type BundleEffectOverrides = Partial<BundleEffects>

const DEFAULT_EFFECTS: BundleEffects = {
  lstat: (path) => nodeFs.lstatSync(path),
  stat: (path) => nodeFs.statSync(path),
  realpath: (path) => nodeFs.realpathSync(path),
  readdir: (path) => nodeFs.readdirSync(path),
  open: (path, flags, mode) =>
    mode === undefined ? nodeFs.openSync(path, flags) : nodeFs.openSync(path, flags, mode),
  write: (fd, buffer, offset, length, position) =>
    nodeFs.writeSync(fd, buffer, offset, length, position),
  read: (fd, buffer, offset, length, position) =>
    nodeFs.readSync(fd, buffer, offset, length, position),
  close: (fd) => nodeFs.closeSync(fd),
  fsync: (fd) => nodeFs.fsyncSync(fd),
  mkdir: (path, mode) => nodeFs.mkdirSync(path, mode === undefined ? undefined : { mode }),
  rmdir: (path) => nodeFs.rmdirSync(path),
  unlink: (path) => nodeFs.unlinkSync(path),
  rename: (oldPath, newPath) => nodeFs.renameSync(oldPath, newPath),
  link: (existingPath, newPath) => nodeFs.linkSync(existingPath, newPath),
}

function effectsWith(overrides?: BundleEffectOverrides | null): BundleEffects {
  if (!overrides) return DEFAULT_EFFECTS
  return {
    lstat: overrides.lstat ?? DEFAULT_EFFECTS.lstat,
    stat: overrides.stat ?? DEFAULT_EFFECTS.stat,
    realpath: overrides.realpath ?? DEFAULT_EFFECTS.realpath,
    readdir: overrides.readdir ?? DEFAULT_EFFECTS.readdir,
    open: overrides.open ?? DEFAULT_EFFECTS.open,
    write: overrides.write ?? DEFAULT_EFFECTS.write,
    read: overrides.read ?? DEFAULT_EFFECTS.read,
    close: overrides.close ?? DEFAULT_EFFECTS.close,
    fsync: overrides.fsync ?? DEFAULT_EFFECTS.fsync,
    mkdir: overrides.mkdir ?? DEFAULT_EFFECTS.mkdir,
    rmdir: overrides.rmdir ?? DEFAULT_EFFECTS.rmdir,
    unlink: overrides.unlink ?? DEFAULT_EFFECTS.unlink,
    rename: overrides.rename ?? DEFAULT_EFFECTS.rename,
    link: overrides.link ?? DEFAULT_EFFECTS.link,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function errorCode(error: unknown): string | null {
  if (error !== null && typeof error === "object" && "code" in error) {
    const code = (error as { code?: unknown }).code
    return typeof code === "string" ? code : null
  }
  return null
}

function errorMessage(error: unknown): string {
  if (error !== null && typeof error === "object") {
    const code = errorCode(error)
    if (code !== null && code.length > 0) return code
    if ("message" in error) {
      const message = (error as { message?: unknown }).message
      if (typeof message === "string" && message.length > 0 && !message.includes("/")) {
        return message
      }
    }
  }
  return "io error"
}

function finding(code: string, message: string, path: string | null = null): BundleFinding {
  return { code, message, path }
}

function compareText(left: string, right: string): number {
  return left === right ? 0 : left < right ? -1 : 1
}

function mapStoreReason(reason: string | undefined): string {
  switch (reason) {
    case "missing":
      return "source_missing"
    case "incomplete-run":
      return "incomplete_source"
    case "unsupported-version":
      return "unsupported_version"
    case "invalid-lineage":
      return "invalid_lineage"
    case "invalid-packet":
      return "invalid_packet"
    case "invalid-reference":
    case "invalid-path":
    case "unsafe-path":
    case "unmanaged-path":
      return "unsafe_path"
    case "digest-mismatch":
      return "digest_mismatch"
    case "content-conflict":
    case "conflict":
    case "duplicate-record":
      return "conflict"
    case "size-exceeded":
      return "size_exceeded"
    case "list-limit-exceeded":
      return "entry_limit_exceeded"
    case "store-missing":
      return "store_missing"
    case "permission-denied":
    case "unreadable":
    case "read-only-filesystem":
    case "io-error":
    case "no-space":
      return "io_error"
    case "corrupt":
    case "invalid-json":
    default:
      return "corrupt_source"
  }
}

type ReadFailure =
  | { ok: false; kind: "missing" }
  | { ok: false; kind: "symlink" | "not-file" | "size-exceeded" | "unreadable" | "io"; detail: string }

type ReadSuccess = { ok: true; bytes: Buffer; size: number }

function readBoundedFile(
  absPath: string,
  maxBytes: number,
  fx: BundleEffects,
): ReadSuccess | ReadFailure {
  let stat: Stats
  try {
    stat = fx.lstat(absPath)
  } catch (error) {
    const code = errorCode(error)
    if (code === "ENOENT" || code === "ENOTDIR") return { ok: false, kind: "missing" }
    if (code === "EACCES" || code === "EPERM") {
      return { ok: false, kind: "unreadable", detail: errorMessage(error) }
    }
    return { ok: false, kind: "io", detail: errorMessage(error) }
  }
  if (stat.isSymbolicLink()) return { ok: false, kind: "symlink", detail: "path is a symlink" }
  if (!stat.isFile()) return { ok: false, kind: "not-file", detail: "path is not a regular file" }
  if (stat.size > maxBytes) {
    return { ok: false, kind: "size-exceeded", detail: `size ${stat.size} exceeds maximum ${maxBytes}` }
  }
  let fd: number | null = null
  try {
    try {
      fd = fx.open(absPath, OPEN_FLAGS.readNoFollow)
    } catch (error) {
      const code = errorCode(error)
      if (code === "ENOENT" || code === "ENOTDIR") return { ok: false, kind: "missing" }
      if (code === "EACCES" || code === "EPERM") {
        return { ok: false, kind: "unreadable", detail: errorMessage(error) }
      }
      return { ok: false, kind: "io", detail: errorMessage(error) }
    }
    const chunks: Buffer[] = []
    let total = 0
    while (true) {
      const remaining = maxBytes + 1 - total
      if (remaining <= 0) {
        return { ok: false, kind: "size-exceeded", detail: `file exceeds maximum ${maxBytes} bytes` }
      }
      const buffer = Buffer.alloc(Math.min(MAX_READ_CHUNK, remaining))
      let read = 0
      try {
        read = fx.read(fd, buffer, 0, buffer.length, null)
      } catch (error) {
        return { ok: false, kind: "io", detail: errorMessage(error) }
      }
      if (read === 0) break
      total += read
      if (total > maxBytes) {
        return { ok: false, kind: "size-exceeded", detail: `file exceeds maximum ${maxBytes} bytes` }
      }
      chunks.push(buffer.subarray(0, read))
    }
    const bytes = Buffer.concat(chunks, total)
    return { ok: true, bytes, size: total }
  } finally {
    if (fd !== null) {
      try {
        fx.close(fd)
      } catch {}
    }
  }
}

type ContainedFile =
  | { ok: true; absPath: string }
  | { ok: false; code: string; detail: string }

function resolveContainedFile(
  rootReal: string,
  relativePath: string,
  fx: BundleEffects,
): ContainedFile {
  const validated = validateStoreRelativePath(relativePath)
  if (!validated.ok) {
    return { ok: false, code: "unsafe_path", detail: `${validated.reason}: ${validated.detail}` }
  }
  const segments = validated.segments
  let current = rootReal
  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index]
    if (segment === undefined) continue
    current = join(current, segment)
    const label = segments.slice(0, index + 1).join("/")
    let stat: Stats
    try {
      stat = fx.lstat(current)
    } catch (error) {
      const code = errorCode(error)
      if (code === "ENOENT" || code === "ENOTDIR") {
        return { ok: false, code: mapStoreReason("missing"), detail: `${label} is missing` }
      }
      return { ok: false, code: "io_error", detail: `${label}: ${errorMessage(error)}` }
    }
    if (stat.isSymbolicLink()) {
      return { ok: false, code: "unsafe_path", detail: `symlink at path component ${label}` }
    }
    const isFinal = index === segments.length - 1
    if (!isFinal && !stat.isDirectory()) {
      return { ok: false, code: "unsafe_path", detail: `path component ${label} is not a directory` }
    }
    if (isFinal && !stat.isFile()) {
      return { ok: false, code: "unsafe_path", detail: `record at ${label} is not a regular file` }
    }
    let real: string
    try {
      real = fx.realpath(current)
    } catch (error) {
      return { ok: false, code: "io_error", detail: `${label}: ${errorMessage(error)}` }
    }
    if (!isPathContainedIn(rootReal, real)) {
      return { ok: false, code: "unsafe_path", detail: `path escapes root at ${label}` }
    }
  }
  return { ok: true, absPath: current }
}

function fsyncDirectory(dirPath: string, fx: BundleEffects): { ok: true } | { ok: false; detail: string } {
  let fd: number | null = null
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
    return { ok: false, detail: errorMessage(error) }
  }
}

function writeFileExclusive(
  absPath: string,
  bytes: Buffer,
  fx: BundleEffects,
): { ok: true } | { ok: false; detail: string } {
  let fd: number | null = null
  try {
    try {
      fd = fx.open(absPath, OPEN_FLAGS.writeExclusive, 0o600)
    } catch (error) {
      return { ok: false, detail: errorMessage(error) }
    }
    let offset = 0
    while (offset < bytes.length) {
      let written = 0
      try {
        written = fx.write(fd, bytes, offset, bytes.length - offset, null)
      } catch (error) {
        return { ok: false, detail: errorMessage(error) }
      }
      if (!Number.isInteger(written) || written <= 0) {
        return { ok: false, detail: "write made no progress" }
      }
      offset += written
    }
    try {
      fx.fsync(fd)
    } catch (error) {
      return { ok: false, detail: `fsync: ${errorMessage(error)}` }
    }
    try {
      fx.close(fd)
      fd = null
    } catch (error) {
      return { ok: false, detail: `close: ${errorMessage(error)}` }
    }
    return { ok: true }
  } finally {
    if (fd !== null) {
      try {
        fx.close(fd)
      } catch {}
    }
  }
}

// ---------------------------------------------------------------------------
// Output target validation and bundle publication

type ResolvedOutput =
  | { ok: true; absPath: string; parentAbs: string; name: string }
  | { ok: false; code: string; detail: string; path: string | null }

function resolveOutputTarget(
  output: unknown,
  cwd: string,
  projectRootReal: string,
  fx: BundleEffects,
): ResolvedOutput {
  if (typeof output !== "string" || output.length === 0) {
    return { ok: false, code: "invalid_output", detail: "--output requires a non-empty path", path: null }
  }
  if (output.includes("\0")) {
    return { ok: false, code: "unsafe_output_path", detail: "output path must not contain a NUL byte", path: null }
  }
  const absPath = resolve(cwd, output)
  if (absPath === "/" || absPath.includes("\\")) {
    return { ok: false, code: "unsafe_output_path", detail: "output path is not a safe directory path", path: null }
  }
  const name = absPath.slice(absPath.lastIndexOf("/") + 1)
  if (name.length === 0 || name === "." || name === "..") {
    return { ok: false, code: "unsafe_output_path", detail: "output path has no safe final segment", path: null }
  }
  if (name.startsWith(STAGING_PREFIX)) {
    return { ok: false, code: "unsafe_output_path", detail: "output path may not use the staging prefix", path: null }
  }
  const parentAbs = dirname(absPath)
  let parentStat: Stats
  try {
    parentStat = fx.lstat(parentAbs)
  } catch (error) {
    const code = errorCode(error)
    if (code === "ENOENT" || code === "ENOTDIR") {
      return {
        ok: false,
        code: "output_parent_missing",
        detail: "output parent directory does not exist",
        path: null,
      }
    }
    return { ok: false, code: "io_error", detail: `output parent: ${errorMessage(error)}`, path: null }
  }
  if (parentStat.isSymbolicLink()) {
    return {
      ok: false,
      code: "unsafe_output_path",
      detail: "output parent directory must not be a symlink",
      path: null,
    }
  }
  if (!parentStat.isDirectory()) {
    return {
      ok: false,
      code: "unsafe_output_path",
      detail: "output parent is not a directory",
      path: null,
    }
  }
  let parentReal: string
  try {
    parentReal = fx.realpath(parentAbs)
  } catch (error) {
    return { ok: false, code: "io_error", detail: `output parent: ${errorMessage(error)}`, path: null }
  }
  const storeRoot = join(projectRootReal, ".peritia", "evidence")
  const targetRealCandidate = join(parentReal, name)
  if (isPathContainedIn(storeRoot, targetRealCandidate) || isPathContainedIn(storeRoot, absPath)) {
    return {
      ok: false,
      code: "unsafe_output_path",
      detail: "output path must not be inside the source evidence store",
      path: null,
    }
  }
  try {
    fx.lstat(absPath)
    return { ok: false, code: "output_exists", detail: "output path already exists; export never overwrites", path: null }
  } catch (error) {
    const code = errorCode(error)
    if (code !== "ENOENT") {
      return { ok: false, code: "io_error", detail: `output path: ${errorMessage(error)}`, path: null }
    }
  }
  return { ok: true, absPath, parentAbs, name }
}

function safeUnlink(path: string, fx: BundleEffects): boolean {
  try {
    fx.unlink(path)
    return true
  } catch (error) {
    const code = errorCode(error)
    return code === "ENOENT" || code === "ENOTDIR"
  }
}

function safeRmdir(path: string, fx: BundleEffects): boolean {
  try {
    fx.rmdir(path)
    return true
  } catch (error) {
    const code = errorCode(error)
    return code === "ENOENT" || code === "ENOTDIR"
  }
}

type CleanupResult = {
  readonly ok: boolean
  readonly stagingRemoved: boolean
  readonly outputRemoved: boolean
}

function cleanupTree(options: {
  readonly baseDir: string
  readonly createdDirs: readonly string[]
  readonly createdFiles: readonly string[]
  readonly fx: BundleEffects
}): boolean {
  let ok = true
  for (const relative of [...options.createdFiles].reverse()) {
    if (!safeUnlink(join(options.baseDir, relative), options.fx)) ok = false
  }
  for (const relative of [...options.createdDirs].reverse()) {
    if (!safeRmdir(join(options.baseDir, relative), options.fx)) ok = false
  }
  return ok
}

type PublishFile = { readonly path: string; readonly bytes: Buffer }

export type ExportEvidenceBundleOptions = {
  readonly project?: unknown
  readonly cwd?: unknown
  readonly runId?: unknown
  readonly output?: unknown
  readonly effects?: BundleEffectOverrides | null
}

export function exportEvidenceBundle({
  project = null,
  cwd = null,
  runId,
  output,
  effects = null,
}: ExportEvidenceBundleOptions = {}): BundleExportResult {
  const fx = effectsWith(effects)
  const cwdString =
    typeof cwd === "string" && cwd.length > 0 ? resolve(cwd) : resolve(process.cwd())
  const runCheck = validateRunId(runId)
  if (!runCheck.ok) {
    return emptyExportResult({
      outcome: "error",
      exitCode: 2,
      error: { code: "invalid_run_id", message: `invalid --run: ${runCheck.detail}` },
      cleanupState: "not-started",
    })
  }
  const run = runCheck.runId

  const observedRoot = observeProjectRoot({
    explicitProject: project ?? null,
    cwd: project === null || project === undefined ? cwdString : null,
    effects: fx,
  })
  if (!observedRoot.ok) {
    return emptyExportResult({
      runId: run,
      findings: [
        finding(
          observedRoot.reason === "project-root-unavailable"
            ? "project_root_unavailable"
            : "unsafe_path",
          `project root could not be resolved: ${observedRoot.detail}`,
        ),
      ],
      outcome: "refused",
      exitCode: 1,
    })
  }
  const rootReal = observedRoot.root

  const outputCheck = resolveOutputTarget(output, cwdString, rootReal, fx)
  if (!outputCheck.ok) {
    return emptyExportResult({
      runId: run,
      findings: [finding(outputCheck.code, outputCheck.detail, outputCheck.path)],
      outcome: outputCheck.code === "invalid_output" ? "error" : "refused",
      exitCode: outputCheck.code === "invalid_output" ? 2 : 1,
      error:
        outputCheck.code === "invalid_output"
          ? { code: outputCheck.code, message: outputCheck.detail }
          : null,
    })
  }
  const outputAbs = outputCheck.absPath
  const parentAbs = outputCheck.parentAbs

  const manifestRel = `.peritia/evidence/runs/${run}/manifest.json`
  const manifestResolved = resolveContainedFile(rootReal, manifestRel, fx)
  if (!manifestResolved.ok) {
    return emptyExportResult({
      runId: run,
      findings: [finding(manifestResolved.code, manifestResolved.detail, manifestRel)],
      outcome: "refused",
      exitCode: 1,
    })
  }
  const manifestRead = readBoundedFile(manifestResolved.absPath, MAX_BUNDLE_MANIFEST_BYTES, fx)
  if (!manifestRead.ok) {
    const code =
      manifestRead.kind === "missing"
        ? "source_missing"
        : manifestRead.kind === "symlink"
          ? "unsafe_path"
          : manifestRead.kind === "size-exceeded"
            ? "size_exceeded"
            : manifestRead.kind === "io" || manifestRead.kind === "unreadable"
              ? "io_error"
              : "corrupt_source"
    return emptyExportResult({
      runId: run,
      findings: [
        finding(
          code,
          manifestRead.kind === "missing"
            ? `stored run ${run} was not found`
            : manifestRead.detail,
          manifestRel,
        ),
      ],
      outcome: "refused",
      exitCode: 1,
    })
  }
  let manifestValue: unknown
  try {
    manifestValue = JSON.parse(manifestRead.bytes.toString("utf8"))
  } catch {
    return emptyExportResult({
      runId: run,
      findings: [finding("corrupt_source", "source store manifest is not valid JSON", manifestRel)],
      outcome: "refused",
      exitCode: 1,
    })
  }
  const manifestClassified = classifyStoreManifest(manifestValue, run)
  if (!manifestClassified.ok) {
    const code = mapStoreReason(manifestClassified.reason)
    return emptyExportResult({
      runId: run,
      findings: [
        finding(
          code,
          manifestClassified.reason === "missing"
            ? `stored run ${run} was not found`
            : manifestClassified.detail,
          manifestRel,
        ),
      ],
      outcome: "refused",
      exitCode: 1,
    })
  }
  const storeManifest: StoreManifest = manifestClassified.manifest
  const manifestExactDigest = exactBytesDigestOf(manifestRead.bytes)
  const manifestCanonicalDigest = canonicalJsonDigestOf(manifestValue)

  const loaded = loadStoredReviewPacket({
    project: rootReal,
    cwd: cwdString,
    reference: `${run}/${storeManifest.packet.ref}`,
    effects: fx,
  })
  if (!loaded.ok) {
    const code = mapStoreReason(typeof loaded.reason === "string" ? loaded.reason : undefined)
    const detail = typeof loaded.detail === "string" ? loaded.detail : "source run failed validation"
    return emptyExportResult({
      runId: run,
      findings: [finding(code, detail, manifestRel)],
      outcome: "refused",
      exitCode: 1,
    })
  }
  if (!isRecord(loaded.packet)) {
    return emptyExportResult({
      runId: run,
      findings: [finding("corrupt_source", "stored packet is not a JSON object", manifestRel)],
      outcome: "refused",
      exitCode: 1,
    })
  }
  const packetValue: Record<string, unknown> = loaded.packet

  const sourceArtifacts: Array<{
    role: "source-manifest" | "packet" | "receipt"
    id: string | null
    bundlePath: string
    sourceRef: string
    storeRel: string
    declaredExact: string
    declaredCanonical: string
  }> = [
    {
      role: "source-manifest",
      id: null,
      bundlePath: BUNDLE_SOURCE_MANIFEST_FILE,
      sourceRef: manifestRel,
      storeRel: manifestRel,
      declaredExact: manifestExactDigest,
      declaredCanonical: manifestCanonicalDigest,
    },
    {
      role: "packet",
      id: null,
      bundlePath: `artifacts/${storeManifest.packet.ref}`,
      sourceRef: `artifacts/${storeManifest.packet.ref}`,
      storeRel: `.peritia/evidence/runs/${run}/artifacts/${storeManifest.packet.ref}`,
      declaredExact: storeManifest.packet.exact_byte_digest,
      declaredCanonical: storeManifest.packet.canonical_json_digest,
    },
  ]
  for (const entry of storeManifest.receipts) {
    sourceArtifacts.push({
      role: "receipt",
      id: entry.id,
      bundlePath: `receipts/${entry.ref}`,
      sourceRef: `receipts/${entry.ref}`,
      storeRel: `.peritia/evidence/runs/${run}/receipts/${entry.ref}`,
      declaredExact: entry.exact_byte_digest,
      declaredCanonical: entry.canonical_json_digest,
    })
  }
  if (sourceArtifacts.length > MAX_BUNDLE_ENTRIES) {
    return emptyExportResult({
      runId: run,
      findings: [
        finding(
          "entry_limit_exceeded",
          `run artifacts exceed maximum ${MAX_BUNDLE_ENTRIES} entries`,
          manifestRel,
        ),
      ],
      outcome: "refused",
      exitCode: 1,
    })
  }
  const exportArtifacts: ExportSourceArtifact[] = []
  const receiptValues: Array<Record<string, unknown>> = []
  let totalBytes = 0
  for (const source of sourceArtifacts) {
    if (source.role === "source-manifest") {
      // Already read and validated; exact bytes preserved.
      exportArtifacts.push({
        role: source.role,
        id: source.id,
        path: source.bundlePath,
        sourceRef: source.storeRel,
        bytes: manifestRead.bytes,
        canonicalJsonDigest: manifestCanonicalDigest,
      })
      totalBytes += manifestRead.bytes.length
      continue
    }
    const resolved = resolveContainedFile(rootReal, source.storeRel, fx)
    if (!resolved.ok) {
      return emptyExportResult({
        runId: run,
        findings: [finding(resolved.code, resolved.detail, source.storeRel)],
        outcome: "refused",
        exitCode: 1,
      })
    }
    const read = readBoundedFile(resolved.absPath, MAX_BUNDLE_ARTIFACT_BYTES, fx)
    if (!read.ok) {
      const code =
        read.kind === "missing"
          ? "missing_required_artifact"
          : read.kind === "symlink"
            ? "unsafe_path"
            : read.kind === "size-exceeded"
              ? "size_exceeded"
              : read.kind === "io" || read.kind === "unreadable"
                ? "io_error"
                : "corrupt_source"
      return emptyExportResult({
        runId: run,
        findings: [
          finding(
            code,
            read.kind === "missing" ? `required artifact ${source.storeRel} is missing` : read.detail,
            source.storeRel,
          ),
        ],
        outcome: "refused",
        exitCode: 1,
      })
    }
    totalBytes += read.bytes.length
    if (totalBytes > MAX_BUNDLE_TOTAL_BYTES) {
      return emptyExportResult({
        runId: run,
        findings: [
          finding(
            "size_exceeded",
            `export total size exceeds maximum ${MAX_BUNDLE_TOTAL_BYTES} bytes`,
            source.storeRel,
          ),
        ],
        outcome: "refused",
        exitCode: 1,
      })
    }
    const exact = exactBytesDigestOf(read.bytes)
    if (exact !== source.declaredExact) {
      return emptyExportResult({
        runId: run,
        findings: [
          finding(
            "digest_mismatch",
            "source artifact exact-bytes digest does not match the stored manifest; export never silently rehashes",
            source.storeRel,
          ),
        ],
        outcome: "refused",
        exitCode: 1,
      })
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(read.bytes.toString("utf8"))
    } catch {
      return emptyExportResult({
        runId: run,
        findings: [finding("corrupt_source", "source artifact is not valid JSON", source.storeRel)],
        outcome: "refused",
        exitCode: 1,
      })
    }
    const canonical = canonicalJsonDigestOf(parsed)
    if (canonical !== source.declaredCanonical) {
      return emptyExportResult({
        runId: run,
        findings: [
          finding(
            "canonical_digest_mismatch",
            "source artifact canonical-json digest does not match the stored manifest; export never silently rehashes",
            source.storeRel,
          ),
        ],
        outcome: "refused",
        exitCode: 1,
      })
    }
    if (source.role === "receipt") {
      if (!isRecord(parsed)) {
        return emptyExportResult({
          runId: run,
          findings: [finding("corrupt_source", "stored receipt is not a JSON object", source.storeRel)],
          outcome: "refused",
          exitCode: 1,
        })
      }
      receiptValues.push(parsed)
      if (source.id !== null && parsed.id !== source.id) {
        return emptyExportResult({
          runId: run,
          findings: [
            finding(
              "invalid_lineage",
              "stored receipt identity does not match the manifest receipt id",
              source.storeRel,
            ),
          ],
          outcome: "refused",
          exitCode: 1,
        })
      }
    }
    // Best-effort leak/redaction guard: refuse sensitive/credential-like bytes
    // rather than copy raw local state; redaction stays best-effort, not DLP.
    const labels = findSensitiveContent(read.bytes.toString("utf8"))
    if (labels.length > 0) {
      return emptyExportResult({
        runId: run,
        findings: [
          finding(
            "sensitive_content",
            `source artifact contains credential/secret-like content (${labels.join(", ")}; best-effort check, not a DLP guarantee); export refuses by default and exposes no inclusion flag`,
            source.storeRel,
          ),
        ],
        outcome: "refused",
        exitCode: 1,
      })
    }
    exportArtifacts.push({
      role: source.role,
      id: source.id,
      path: source.bundlePath,
      sourceRef: source.sourceRef,
      bytes: read.bytes,
      canonicalJsonDigest: canonical,
    })
  }
  // Also guard the source store manifest bytes themselves.
  const manifestSecret = findSensitiveContent(manifestRead.bytes.toString("utf8"))
  if (manifestSecret.length > 0) {
    return emptyExportResult({
      runId: run,
      findings: [
        finding(
          "sensitive_content",
          `source store manifest contains credential/secret-like content (${manifestSecret.join(", ")}; best-effort check)`,
          manifestRel,
        ),
      ],
      outcome: "refused",
      exitCode: 1,
    })
  }

  let built: ReturnType<typeof buildBundleManifest>
  try {
    built = buildBundleManifest({
      storeManifest,
      storeManifestExactDigest: manifestExactDigest,
      storeManifestCanonicalDigest: manifestCanonicalDigest,
      packet: packetValue,
      receiptValues,
      artifacts: exportArtifacts,
    })
  } catch (error) {
    return emptyExportResult({
      runId: run,
      findings: [
        finding(
          "invalid_source",
          `export manifest could not be built from the validated source: ${errorMessage(error)}`,
          manifestRel,
        ),
      ],
      outcome: "refused",
      exitCode: 1,
    })
  }
  if (built.manifestBytes.length > MAX_BUNDLE_MANIFEST_BYTES) {
    return emptyExportResult({
      runId: run,
      findings: [
        finding(
          "size_exceeded",
          `bundle manifest exceeds maximum ${MAX_BUNDLE_MANIFEST_BYTES} bytes`,
          BUNDLE_MANIFEST_FILE,
        ),
      ],
      outcome: "refused",
      exitCode: 1,
    })
  }
  // Total-byte accounting includes the bundle manifest itself so an exported
  // bundle can never fail its own inspection total-size check.
  const outputTotalBytes = totalBytes + built.manifestBytes.length
  if (outputTotalBytes > MAX_BUNDLE_TOTAL_BYTES) {
    return emptyExportResult({
      runId: run,
      findings: [
        finding(
          "size_exceeded",
          `export total size including bundle manifest (${outputTotalBytes} bytes) exceeds maximum ${MAX_BUNDLE_TOTAL_BYTES} bytes`,
          BUNDLE_MANIFEST_FILE,
        ),
      ],
      outcome: "refused",
      exitCode: 1,
    })
  }
  const manifestSecretCheck = findSensitiveContent(built.manifestText)
  if (manifestSecretCheck.length > 0) {
    return emptyExportResult({
      runId: run,
      findings: [
        finding(
          "sensitive_content",
          `bundle manifest contains credential/secret-like content (${manifestSecretCheck.join(", ")}; best-effort check)`,
          BUNDLE_MANIFEST_FILE,
        ),
      ],
      outcome: "refused",
      exitCode: 1,
    })
  }

  const publishFiles: PublishFile[] = [
    { path: BUNDLE_SOURCE_MANIFEST_FILE, bytes: manifestRead.bytes },
    ...exportArtifacts
      .filter((artifact) => artifact.role !== "source-manifest")
      .map((artifact) => ({ path: artifact.path, bytes: artifact.bytes })),
    // Manifest is written last: an interrupted publication has no manifest and
    // is never a complete bundle.
    { path: BUNDLE_MANIFEST_FILE, bytes: built.manifestBytes },
  ]

  const stagingName = `${STAGING_PREFIX}${process.pid}-${randomBytes(6).toString("hex")}`
  const stagingAbs = join(parentAbs, stagingName)
  const stagingDirs: string[] = []
  const stagingFiles: string[] = []
  const cleanupStaging = (): boolean => {
    const filesOk = cleanupTree({
      baseDir: stagingAbs,
      createdDirs: stagingDirs,
      createdFiles: stagingFiles,
      fx,
    })
    const removed = safeRmdir(stagingAbs, fx)
    const parentFsync = fsyncDirectory(parentAbs, fx)
    return filesOk && removed && parentFsync.ok
  }
  const stagingRefusal = (
    code: string,
    detail: string,
    path: string | null,
    cleanupOk: boolean,
  ): BundleExportResult =>
    emptyExportResult({
      runId: run,
      findings: [finding(code, detail, path)],
      outcome: "refused",
      exitCode: 1,
      recoveryRequired: !cleanupOk,
      cleanupState: cleanupOk ? "restored" : "recovery-required",
      stagingRemoved: cleanupOk,
      outputRemoved: false,
    })

  try {
    fx.mkdir(stagingAbs, 0o700)
  } catch (error) {
    return emptyExportResult({
      runId: run,
      findings: [
        finding("io_error", `could not create staging directory: ${errorMessage(error)}`, null),
      ],
      outcome: "refused",
      exitCode: 1,
      cleanupState: "not-started",
      stagingRemoved: null,
      outputRemoved: false,
    })
  }
  const stagingParentFsync = fsyncDirectory(parentAbs, fx)
  if (!stagingParentFsync.ok) {
    const cleanupOk = cleanupStaging()
    return stagingRefusal(
      "durability_failed",
      `could not establish durability for staging directory: ${stagingParentFsync.detail}`,
      null,
      cleanupOk,
    )
  }
  const createdStagingDirs = new Set<string>()
  for (const file of publishFiles) {
    const slash = file.path.lastIndexOf("/")
    if (slash > 0) {
      const dirRel = file.path.slice(0, slash)
      if (!createdStagingDirs.has(dirRel)) {
        try {
          fx.mkdir(join(stagingAbs, dirRel), 0o700)
        } catch (error) {
          const cleanupOk = cleanupStaging()
          return stagingRefusal(
            "io_error",
            `could not create staging subdirectory ${dirRel}: ${errorMessage(error)}`,
            null,
            cleanupOk,
          )
        }
        createdStagingDirs.add(dirRel)
        stagingDirs.push(dirRel)
        const dirFsync = fsyncDirectory(join(stagingAbs, dirRel), fx)
        if (!dirFsync.ok) {
          const cleanupOk = cleanupStaging()
          return stagingRefusal(
            "durability_failed",
            `could not establish durability for staging subdirectory ${dirRel}: ${dirFsync.detail}`,
            null,
            cleanupOk,
          )
        }
      }
    }
    // Track the target before opening so a partially written file is always
    // removed by cleanup and never left behind in staging.
    stagingFiles.push(file.path)
    const write = writeFileExclusive(join(stagingAbs, file.path), file.bytes, fx)
    if (!write.ok) {
      const cleanupOk = cleanupStaging()
      return stagingRefusal(
        "io_error",
        `could not stage ${file.path}: ${write.detail}`,
        file.path,
        cleanupOk,
      )
    }
  }
  for (const dirRel of stagingDirs) {
    const dirFsync = fsyncDirectory(join(stagingAbs, dirRel), fx)
    if (!dirFsync.ok) {
      const cleanupOk = cleanupStaging()
      return stagingRefusal(
        "durability_failed",
        `could not establish durability for staging subdirectory ${dirRel}: ${dirFsync.detail}`,
        null,
        cleanupOk,
      )
    }
  }
  const stagingFsync = fsyncDirectory(stagingAbs, fx)
  if (!stagingFsync.ok) {
    const cleanupOk = cleanupStaging()
    return stagingRefusal(
      "durability_failed",
      `could not establish durability for staging directory: ${stagingFsync.detail}`,
      null,
      cleanupOk,
    )
  }

  // Atomic no-clobber publication: reserve the output directory exclusively
  // with mkdir (EEXIST refuses without touching a racing creator's path), then
  // move staged files in manifest-last order.
  try {
    fx.mkdir(outputAbs, 0o755)
  } catch (error) {
    const code = errorCode(error)
    if (code === "EEXIST") {
      const cleanupOk = cleanupStaging()
      return stagingRefusal(
        "output_exists",
        "output path appeared before publication; export never overwrites",
        null,
        cleanupOk,
      )
    }
    const cleanupOk = cleanupStaging()
    return stagingRefusal(
      "io_error",
      `could not reserve output directory: ${errorMessage(error)}`,
      null,
      cleanupOk,
    )
  }
  const outputDirs: string[] = []
  const outputFiles: string[] = []
  const cleanupOutput = (): boolean => {
    const filesOk = cleanupTree({
      baseDir: outputAbs,
      createdDirs: outputDirs,
      createdFiles: outputFiles,
      fx,
    })
    const removed = safeRmdir(outputAbs, fx)
    const parentFsync = fsyncDirectory(parentAbs, fx)
    return filesOk && removed && parentFsync.ok
  }
  const publishFsync = fsyncDirectory(parentAbs, fx)
  if (!publishFsync.ok) {
    const outputOk = cleanupOutput()
    const stagingOk = cleanupStaging()
    const cleanupOk = outputOk && stagingOk
    return emptyExportResult({
      runId: run,
      findings: [
        finding(
          "durability_failed",
          `could not establish durability for the published output directory: ${publishFsync.detail}`,
          null,
        ),
      ],
      outcome: "refused",
      exitCode: 1,
      recoveryRequired: !cleanupOk,
      cleanupState: cleanupOk ? "restored" : "recovery-required",
      stagingRemoved: stagingOk,
      outputRemoved: outputOk,
    })
  }
  const createdOutputDirs = new Set<string>()
  const moveFailed = (
    code: string,
    detail: string,
    path: string | null,
  ): BundleExportResult => {
    const outputOk = cleanupOutput()
    const stagingOk = cleanupStaging()
    const cleanupOk = outputOk && stagingOk
    return emptyExportResult({
      runId: run,
      findings: [finding(code, detail, path)],
      outcome: "refused",
      exitCode: 1,
      recoveryRequired: !cleanupOk,
      cleanupState: cleanupOk ? "restored" : "recovery-required",
      stagingRemoved: stagingOk,
      outputRemoved: outputOk,
    })
  }
  for (const file of publishFiles) {
    const slash = file.path.lastIndexOf("/")
    if (slash > 0) {
      const dirRel = file.path.slice(0, slash)
      if (!createdOutputDirs.has(dirRel)) {
        try {
          fx.mkdir(join(outputAbs, dirRel), 0o755)
        } catch (error) {
          return moveFailed(
            "io_error",
            `could not create output subdirectory ${dirRel}: ${errorMessage(error)}`,
            file.path,
          )
        }
        createdOutputDirs.add(dirRel)
        outputDirs.push(dirRel)
        const dirFsync = fsyncDirectory(join(outputAbs, dirRel), fx)
        if (!dirFsync.ok) {
          return moveFailed(
            "durability_failed",
            `could not establish durability for output subdirectory ${dirRel}: ${dirFsync.detail}`,
            file.path,
          )
        }
      }
    }
    try {
      fx.rename(join(stagingAbs, file.path), join(outputAbs, file.path))
    } catch (error) {
      return moveFailed(
        "io_error",
        `could not publish ${file.path}: ${errorMessage(error)}`,
        file.path,
      )
    }
    outputFiles.push(file.path)
    const slashIndex = file.path.lastIndexOf("/")
    const targetDir = slashIndex > 0 ? join(outputAbs, file.path.slice(0, slashIndex)) : outputAbs
    const fileDirFsync = fsyncDirectory(targetDir, fx)
    if (!fileDirFsync.ok) {
      return moveFailed(
        "durability_failed",
        `could not establish durability for ${file.path}: ${fileDirFsync.detail}`,
        file.path,
      )
    }
  }
  const outputFsync = fsyncDirectory(outputAbs, fx)
  if (!outputFsync.ok) {
    return moveFailed(
      "durability_failed",
      `could not establish durability for output directory: ${outputFsync.detail}`,
      null,
    )
  }
  // Remove the now-empty staging directory and subdirectories; an orphan
  // staging directory is reported explicitly and never claimed cleaned.
  const stagingRemovedOk = cleanupStaging()
  if (!stagingRemovedOk) {
    return emptyExportResult({
      runId: run,
      findings: [
        finding(
          "cleanup_incomplete",
          "bundle was published but staging cleanup/durability was incomplete",
          null,
        ),
      ],
      outcome: "refused",
      exitCode: 1,
      recoveryRequired: true,
      cleanupState: "recovery-required",
      stagingRemoved: stagingRemovedOk,
      outputRemoved: false,
    })
  }
  const entries: readonly BundleArtifactEntry[] = built.manifest.artifacts
  return exportedBundleResult({
    runId: run,
    manifest: built.manifest,
    manifestBytes: built.manifestBytes,
    entries,
  })
}

// ---------------------------------------------------------------------------
// Explicit current facts (existing evidence-context input shape)

class CurrentInputError extends Error {}

function currentError(message: string): never {
  throw new CurrentInputError(message)
}

function checkAllowedCurrentKeys(
  value: Record<string, unknown>,
  allowed: readonly string[],
  label: string,
): void {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) currentError(`${label} has unknown field '${key}'`)
  }
}

function currentStringOrNull(value: unknown, label: string): string | null {
  if (value === undefined || value === null) return null
  if (typeof value !== "string") currentError(`${label} must be a string or null`)
  return value
}

function currentStringArray(value: unknown, label: string): string[] | null {
  if (value === undefined || value === null) return null
  if (!Array.isArray(value)) currentError(`${label} must be an array of strings`)
  return value.map((item, index) => {
    if (typeof item !== "string") currentError(`${label}[${index}] must be a string`)
    return item
  })
}

function currentRequiredString(value: unknown, label: string): string {
  if (typeof value !== "string") currentError(`${label} must be a string`)
  return value
}

function currentField(value: unknown, label: string, fallback: string | null): string | null {
  if (value === undefined) return fallback
  if (value === null) return null
  if (typeof value !== "string") currentError(`${label} must be a string or null`)
  return value
}

function validateCurrentExceptionEntry(entry: unknown, label: string): void {
  if (!isRecord(entry)) currentError(`${label} must be an object`)
  checkAllowedCurrentKeys(
    entry,
    [
      "predicate",
      "subject_digest",
      "spec_digest",
      "subjectDigest",
      "specDigest",
      "scope",
      "reason",
      "authorized_by",
      "authorizedBy",
      "expires_at",
      "expiresAt",
    ],
    label,
  )
  currentField(entry.predicate, `${label}.predicate`, "")
  currentField(
    entry.subject_digest !== undefined ? entry.subject_digest : entry.subjectDigest,
    `${label}.subject_digest`,
    "",
  )
  currentField(
    entry.spec_digest !== undefined ? entry.spec_digest : entry.specDigest,
    `${label}.spec_digest`,
    "",
  )
  if (entry.scope !== undefined && entry.scope !== null) {
    currentStringArray(entry.scope, `${label}.scope`)
  }
  currentField(entry.reason, `${label}.reason`, "")
  currentField(
    entry.authorized_by !== undefined ? entry.authorized_by : entry.authorizedBy,
    `${label}.authorized_by`,
    "",
  )
  currentField(
    entry.expires_at !== undefined ? entry.expires_at : entry.expiresAt,
    `${label}.expires_at`,
    null,
  )
}

function validateCurrentObligationEntry(entry: unknown, label: string): void {
  if (!isRecord(entry)) currentError(`${label} must be an object`)
  checkAllowedCurrentKeys(entry, ["id", "kind", "statement", "task", "spec"], label)
  currentRequiredString(entry.id, `${label}.id`)
  if (entry.kind !== undefined && entry.kind !== null) {
    currentRequiredString(entry.kind, `${label}.kind`)
  }
  currentField(entry.statement, `${label}.statement`, null)
  currentField(entry.task, `${label}.task`, null)
  currentField(entry.spec, `${label}.spec`, null)
}

function validateCurrentBindingEntry(entry: unknown, label: string): void {
  if (!isRecord(entry)) currentError(`${label} must be an object`)
  checkAllowedCurrentKeys(
    entry,
    ["obligation", "predicate", "confirmed", "confirmed_by", "confirmedBy", "scope"],
    label,
  )
  currentRequiredString(entry.obligation, `${label}.obligation`)
  currentRequiredString(entry.predicate, `${label}.predicate`)
  if (entry.confirmed !== undefined && entry.confirmed !== null && typeof entry.confirmed !== "boolean") {
    currentError(`${label}.confirmed must be a boolean or null`)
  }
  currentField(
    entry.confirmed_by !== undefined ? entry.confirmed_by : entry.confirmedBy,
    `${label}.confirmed_by`,
    null,
  )
  if (entry.scope !== undefined && entry.scope !== null) {
    currentStringArray(entry.scope, `${label}.scope`)
  }
}

function parseCurrentFacts(input: unknown): NormalizedBundleCurrent {
  if (!isRecord(input)) currentError("current context JSON must be an object")
  checkAllowedCurrentKeys(
    input,
    [
      "subject",
      "policy_digest",
      "policyDigest",
      "spec",
      "trusted_producers",
      "trustedProducers",
      "required_checks",
      "requiredChecks",
      "authorized_exceptions",
      "authorizedExceptions",
      "now",
      "obligations",
      "bindings",
      "inputs",
    ],
    "current context",
  )
  const suppliedFields: string[] = []
  let subject: NormalizedBundleCurrent["subject"] = null
  if (input.subject !== undefined && input.subject !== null) {
    if (!isRecord(input.subject)) currentError("current.subject must be an object or null")
    checkAllowedCurrentKeys(
      input.subject,
      [
        "base",
        "head",
        "working_tree_digest",
        "workingTreeDigest",
        "reviewed_subject_digest",
        "reviewedSubjectDigest",
      ],
      "current.subject",
    )
    const wt = input.subject.working_tree_digest ?? input.subject.workingTreeDigest
    const rs = input.subject.reviewed_subject_digest ?? input.subject.reviewedSubjectDigest
    subject = {
      base: currentStringOrNull(input.subject.base, "current.subject.base"),
      head: currentStringOrNull(input.subject.head, "current.subject.head"),
      workingTreeDigest: currentStringOrNull(wt, "current.subject.working_tree_digest"),
      reviewedSubjectDigest: currentStringOrNull(rs, "current.subject.reviewed_subject_digest"),
    }
    suppliedFields.push("subject")
  }
  const policyRaw = input.policy_digest !== undefined ? input.policy_digest : input.policyDigest
  const policyDigest = currentStringOrNull(policyRaw, "current.policy_digest")
  if (policyDigest !== null) suppliedFields.push("policy_digest")
  let spec: NormalizedBundleCurrent["spec"] = null
  if (input.spec !== undefined && input.spec !== null) {
    if (!isRecord(input.spec)) currentError("current.spec must be an object or null")
    checkAllowedCurrentKeys(input.spec, ["id", "digest", "scope"], "current.spec")
    const scope = currentStringArray(input.spec.scope, "current.spec.scope")
    spec = {
      id: currentStringOrNull(input.spec.id, "current.spec.id"),
      digest: currentStringOrNull(input.spec.digest, "current.spec.digest"),
      scope,
    }
    suppliedFields.push("spec")
  }
  const trustedRaw =
    input.trusted_producers !== undefined ? input.trusted_producers : input.trustedProducers
  const trustedProducers = currentStringArray(trustedRaw, "current.trusted_producers")
  if (trustedProducers !== null) suppliedFields.push("trusted_producers")
  const requiredRaw =
    input.required_checks !== undefined ? input.required_checks : input.requiredChecks
  let requiredChecks: readonly string[] | null = null
  if (requiredRaw !== undefined && requiredRaw !== null) {
    requiredChecks = currentStringArray(requiredRaw, "current.required_checks")
    suppliedFields.push("required_checks")
  }
  const exceptionsRaw =
    input.authorized_exceptions !== undefined
      ? input.authorized_exceptions
      : input.authorizedExceptions
  let authorizedExceptions: BundleCurrentException[] | null = null
  if (exceptionsRaw !== undefined && exceptionsRaw !== null) {
    if (!Array.isArray(exceptionsRaw)) currentError("current.authorized_exceptions must be an array")
    authorizedExceptions = exceptionsRaw.map((entry, index) => {
      const label = `current.authorized_exceptions[${index}]`
      validateCurrentExceptionEntry(entry, label)
      const record = isRecord(entry) ? entry : {}
      return {
        predicate: typeof record.predicate === "string" ? record.predicate : "",
        subjectDigest:
          typeof (record.subject_digest ?? record.subjectDigest) === "string"
            ? String(record.subject_digest ?? record.subjectDigest)
            : "",
        specDigest:
          typeof (record.spec_digest ?? record.specDigest) === "string"
            ? String(record.spec_digest ?? record.specDigest)
            : "",
        scope: Array.isArray(record.scope)
          ? record.scope.filter((item): item is string => typeof item === "string")
          : [],
        reason: typeof record.reason === "string" ? record.reason : "",
        authorizedBy:
          typeof (record.authorized_by ?? record.authorizedBy) === "string"
            ? String(record.authorized_by ?? record.authorizedBy)
            : "",
        expiresAt:
          typeof (record.expires_at ?? record.expiresAt) === "string"
            ? String(record.expires_at ?? record.expiresAt)
            : null,
      }
    })
    suppliedFields.push("authorized_exceptions")
  }
  let now: string | null = null
  if (input.now !== undefined && input.now !== null) {
    if (typeof input.now !== "string") currentError("current.now must be a string or null")
    if (!isValidReceiptTimestamp(input.now)) currentError("current.now is not a valid ISO-8601 timestamp")
    now = input.now
    suppliedFields.push("now")
  }
  let obligations: BundleCurrentObligation[] | null = null
  if (input.obligations !== undefined && input.obligations !== null) {
    if (!Array.isArray(input.obligations)) currentError("current.obligations must be an array")
    obligations = input.obligations.map((entry, index) => {
      const label = `current.obligations[${index}]`
      validateCurrentObligationEntry(entry, label)
      const record = isRecord(entry) ? entry : {}
      return {
        id: typeof record.id === "string" ? record.id : "",
        kind:
          typeof record.kind === "string" && record.kind.length > 0
            ? record.kind
            : "AC",
        statement: typeof record.statement === "string" ? record.statement : null,
        task: typeof record.task === "string" ? record.task : null,
        spec: typeof record.spec === "string" ? record.spec : null,
      }
    })
    suppliedFields.push("obligations")
  }
  let bindings: BundleCurrentBinding[] | null = null
  if (input.bindings !== undefined && input.bindings !== null) {
    if (!Array.isArray(input.bindings)) currentError("current.bindings must be an array")
    bindings = input.bindings.map((entry, index) => {
      const label = `current.bindings[${index}]`
      validateCurrentBindingEntry(entry, label)
      const record = isRecord(entry) ? entry : {}
      const confirmedByRaw = record.confirmed_by !== undefined ? record.confirmed_by : record.confirmedBy
      return {
        obligation: typeof record.obligation === "string" ? record.obligation : "",
        predicate: typeof record.predicate === "string" ? record.predicate : "",
        confirmed: typeof record.confirmed === "boolean" ? record.confirmed : null,
        confirmedBy: typeof confirmedByRaw === "string" ? confirmedByRaw : null,
        scope: Array.isArray(record.scope)
          ? record.scope.filter((item): item is string => typeof item === "string")
          : null,
      }
    })
    suppliedFields.push("bindings")
  }
  let inputs: NormalizedBundleCurrent["inputs"] = null
  if (input.inputs !== undefined && input.inputs !== null) {
    if (!Array.isArray(input.inputs)) currentError("current.inputs must be an array")
    inputs = input.inputs.map((entry, index) => {
      const label = `current.inputs[${index}]`
      if (!isRecord(entry)) currentError(`${label} must be an object`)
      checkAllowedCurrentKeys(entry, ["ref", "digest"], label)
      if (typeof entry.ref !== "string") currentError(`${label}.ref must be a string`)
      if (typeof entry.digest !== "string") currentError(`${label}.digest must be a string`)
      return { ref: entry.ref, digest: entry.digest }
    })
    suppliedFields.push("inputs")
  }
  return {
    supplied: true,
    suppliedFields: [...new Set(suppliedFields)].sort(compareText),
    subject,
    policyDigest,
    spec,
    trustedProducers,
    requiredChecks,
    authorizedExceptions,
    obligations,
    bindings,
    inputs,
    now,
  }
}

export type InspectEvidenceBundleOptions = {
  readonly bundlePath?: unknown
  readonly cwd?: unknown
  readonly currentFile?: unknown
  readonly effects?: BundleEffectOverrides | null
}

function inspectError(code: string, message: string): BundleInspectionResult {
  const base = emptyBundleCurrent()
  const result = inspectBundleFacts({
    manifestValue: null,
    manifestPresent: false,
    manifestParseError: null,
    manifestBytes: null,
    files: [],
    extraPaths: [],
    current: base,
    manifestRequired: false,
  })
  return {
    ...result,
    outcome: "error",
    exit_code: 2,
    findings: [],
    error: { code, message },
  }
}

function collectInspectBundleInput({
  bundlePath,
  cwd = null,
  currentFile = null,
  effects = null,
}: InspectEvidenceBundleOptions = {}):
  | { readonly ok: true; readonly input: Parameters<typeof inspectBundleFacts>[0] }
  | { readonly ok: false; readonly error: { readonly code: string; readonly message: string } } {
  const fx = effectsWith(effects)
  const cwdString =
    typeof cwd === "string" && cwd.length > 0 ? resolve(cwd) : resolve(process.cwd())
  if (typeof bundlePath !== "string" || bundlePath.length === 0 || bundlePath.includes("\0")) {
    return { ok: false, error: { code: "invalid_bundle_path", message: "inspect-bundle requires a non-empty bundle path" } }
  }
  const absPath = resolve(cwdString, bundlePath)
  let bundleStat: Stats
  try {
    bundleStat = fx.lstat(absPath)
  } catch (error) {
    const code = errorCode(error)
    if (code === "ENOENT" || code === "ENOTDIR") {
      return {
        ok: false,
        error: { code: "bundle_unreadable", message: "bundle path does not exist or is not readable" },
      }
    }
    return {
      ok: false,
      error: {
        code: "bundle_unreadable",
        message: `bundle path could not be read: ${errorMessage(error)}`,
      },
    }
  }
  const limitFindings: BundleFinding[] = []
  if (bundleStat.isSymbolicLink()) {
    limitFindings.push(
      finding("unsafe_path", "bundle path is a symlink; inspection never follows untrusted symlinks", null),
    )
    return {
      ok: true,
      input: {
        manifestValue: null,
        manifestPresent: false,
        manifestParseError: null,
        manifestBytes: null,
        files: [],
        extraPaths: [],
        current: emptyBundleCurrent(),
        limitFindings,
        manifestRequired: false,
      },
    }
  }
  if (!bundleStat.isDirectory()) {
    limitFindings.push(finding("unsafe_path", "bundle path is not a directory", null))
    return {
      ok: true,
      input: {
        manifestValue: null,
        manifestPresent: false,
        manifestParseError: null,
        manifestBytes: null,
        files: [],
        extraPaths: [],
        current: emptyBundleCurrent(),
        limitFindings,
        manifestRequired: false,
      },
    }
  }
  let bundleReal: string
  try {
    bundleReal = fx.realpath(absPath)
  } catch (error) {
    return {
      ok: false,
      error: {
        code: "bundle_unreadable",
        message: `bundle path could not be resolved: ${errorMessage(error)}`,
      },
    }
  }

  let current = emptyBundleCurrent()
  if (currentFile !== null && currentFile !== undefined) {
    if (typeof currentFile !== "string" || currentFile.length === 0) {
      return {
        ok: false,
        error: { code: "invalid_current", message: "--current requires a file path" },
      }
    }
    const currentPath = resolve(cwdString, currentFile)
    const read = readBoundedFile(currentPath, MAX_BUNDLE_MANIFEST_BYTES, fx)
    if (!read.ok) {
      return {
        ok: false,
        error: {
          code: "invalid_current",
          message: read.kind === "missing" ? "current context file does not exist" : read.detail,
        },
      }
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(read.bytes.toString("utf8"))
    } catch {
      return {
        ok: false,
        error: { code: "invalid_current", message: "current context file is not valid JSON" },
      }
    }
    try {
      current = parseCurrentFacts(parsed)
    } catch (error) {
      if (error instanceof CurrentInputError) {
        return {
          ok: false,
          error: { code: "invalid_current", message: error.message },
        }
      }
      throw error
    }
  }

  // Read the manifest (bounded), never following symlinks.
  const manifestAbs = join(bundleReal, BUNDLE_MANIFEST_FILE)
  let manifestPresent = false
  let manifestParseError: string | null = null
  let manifestValue: unknown = null
  let manifestBytes: Buffer | null = null
  let manifestStat: Stats | null = null
  try {
    manifestStat = fx.lstat(manifestAbs)
  } catch (error) {
    const code = errorCode(error)
    if (code !== "ENOENT" && code !== "ENOTDIR") {
      return {
        ok: false,
        error: {
          code: "bundle_unreadable",
          message: `bundle manifest could not be read: ${errorMessage(error)}`,
        },
      }
    }
  }
  if (manifestStat !== null) {
    if (manifestStat.isSymbolicLink()) {
      limitFindings.push(
        finding(
          "unsafe_path",
          "bundle manifest is a symlink; inspection never follows untrusted symlinks",
          BUNDLE_MANIFEST_FILE,
        ),
      )
    } else if (!manifestStat.isFile()) {
      limitFindings.push(
        finding("unsafe_path", "bundle manifest is not a regular file", BUNDLE_MANIFEST_FILE),
      )
    } else {
      manifestPresent = true
      if (manifestStat.size > MAX_BUNDLE_MANIFEST_BYTES) {
        limitFindings.push(
          finding(
            "size_exceeded",
            `bundle manifest exceeds maximum ${MAX_BUNDLE_MANIFEST_BYTES} bytes`,
            BUNDLE_MANIFEST_FILE,
          ),
        )
        manifestParseError = "manifest exceeds size limit"
      } else {
        const read = readBoundedFile(manifestAbs, MAX_BUNDLE_MANIFEST_BYTES, fx)
        if (!read.ok) {
          return {
            ok: false,
            error: {
              code: "bundle_unreadable",
              message: `bundle manifest could not be read: ${read.kind === "missing" ? "missing" : read.detail}`,
            },
          }
        }
        manifestBytes = read.bytes
        try {
          manifestValue = JSON.parse(read.bytes.toString("utf8"))
        } catch {
          manifestParseError = "invalid JSON"
        }
      }
    }
  }

  // Enumerate the bundle tree bounded, never descending or following symlinks.
  // Entry-count and total-byte limits are enforced while walking/reading: once
  // a limit is exceeded, no further artifact bytes are read (lstat metadata is
  // still bounded by the visited-entry limit) so a hostile huge bundle cannot
  // force unbounded reads. Findings stay explicit (size_exceeded /
  // entry_limit_exceeded).
  const files: ObservedBundleFile[] = []
  const extraPaths: string[] = []
  let visited = 0
  let totalSize = 0
  let entryLimitNoted = false
  let sizeLimitNoted = false
  let sizeBudgetExceeded = false
  let stopTraversal = false
  const noteEntryLimit = (detail: string): void => {
    if (entryLimitNoted) return
    entryLimitNoted = true
    limitFindings.push(finding("entry_limit_exceeded", detail, null))
  }
  const noteSizeLimit = (detail: string, path: string | null): void => {
    if (sizeLimitNoted) return
    sizeLimitNoted = true
    limitFindings.push(finding("size_exceeded", detail, path))
  }
  const queue: Array<{ abs: string; rel: string }> = [{ abs: bundleReal, rel: "" }]
  while (queue.length > 0 && !stopTraversal) {
    const currentDir = queue.pop()
    if (currentDir === undefined) break
    let names: string[]
    try {
      names = fx.readdir(currentDir.abs).map(String).sort(compareText)
    } catch (error) {
      const code = errorCode(error)
      if (code === "ENOENT") continue
      return {
        ok: false,
        error: {
          code: "bundle_unreadable",
          message: `bundle directory could not be read: ${errorMessage(error)}`,
        },
      }
    }
    for (const name of names) {
      visited += 1
      if (visited > MAX_BUNDLE_ENTRIES * 4) {
        noteEntryLimit(
          `bundle contains more entries than the bounded inspection limit (${MAX_BUNDLE_ENTRIES * 4})`,
        )
        stopTraversal = true
        break
      }
      const rel = currentDir.rel ? `${currentDir.rel}/${name}` : name
      const validated = validateStoreRelativePath(rel)
      if (!validated.ok) {
        limitFindings.push(
          finding(
            "unsafe_path",
            `bundle entry path is unsafe: ${validated.reason}: ${validated.detail}`,
            rel,
          ),
        )
        continue
      }
      const abs = join(currentDir.abs, name)
      let stat: Stats
      try {
        stat = fx.lstat(abs)
      } catch (error) {
        return {
          ok: false,
          error: {
            code: "bundle_unreadable",
            message: `bundle entry could not be read: ${errorMessage(error)}`,
          },
        }
      }
      if (stat.isSymbolicLink()) {
        if (files.length >= MAX_BUNDLE_ENTRIES) {
          noteEntryLimit(`bundle contains more files than maximum ${MAX_BUNDLE_ENTRIES}`)
          stopTraversal = true
          break
        }
        files.push({ path: rel, kind: "symlink", size: stat.size, bytes: null, read_error: null })
        if (rel !== BUNDLE_MANIFEST_FILE) extraPaths.push(rel)
        continue
      }
      if (stat.isDirectory()) {
        queue.push({ abs, rel })
        continue
      }
      if (!stat.isFile()) {
        if (files.length >= MAX_BUNDLE_ENTRIES) {
          noteEntryLimit(`bundle contains more files than maximum ${MAX_BUNDLE_ENTRIES}`)
          stopTraversal = true
          break
        }
        files.push({ path: rel, kind: "other", size: stat.size, bytes: null, read_error: null })
        if (rel !== BUNDLE_MANIFEST_FILE) extraPaths.push(rel)
        continue
      }
      if (files.length >= MAX_BUNDLE_ENTRIES) {
        noteEntryLimit(`bundle contains more files than maximum ${MAX_BUNDLE_ENTRIES}`)
        stopTraversal = true
        break
      }
      const isManifest = rel === BUNDLE_MANIFEST_FILE
      if (!isManifest) extraPaths.push(rel)
      totalSize += stat.size
      if (totalSize > MAX_BUNDLE_TOTAL_BYTES) {
        sizeBudgetExceeded = true
        noteSizeLimit(
          `bundle total size exceeds maximum ${MAX_BUNDLE_TOTAL_BYTES} bytes; remaining artifact bytes were not read`,
          rel,
        )
      }
      if (isManifest) continue
      let bytes: Buffer | null = null
      let readError: string | null = null
      if (sizeBudgetExceeded) {
        readError = "limit_exceeded"
      } else if (stat.size > MAX_BUNDLE_ARTIFACT_BYTES) {
        readError = `size ${stat.size} exceeds maximum ${MAX_BUNDLE_ARTIFACT_BYTES}`
        limitFindings.push(
          finding(
            "size_exceeded",
            `bundle artifact exceeds maximum ${MAX_BUNDLE_ARTIFACT_BYTES} bytes`,
            rel,
          ),
        )
      } else {
        const read = readBoundedFile(abs, MAX_BUNDLE_ARTIFACT_BYTES, fx)
        if (!read.ok) {
          readError = read.kind === "missing" ? "missing" : read.detail
        } else {
          bytes = read.bytes
        }
      }
      files.push({ path: rel, kind: "file", size: stat.size, bytes, read_error: readError })
    }
  }
  if (files.length > MAX_BUNDLE_ENTRIES) {
    noteEntryLimit(`bundle contains more files than maximum ${MAX_BUNDLE_ENTRIES}`)
  }
  // Verify realpath containment for every observed regular file.
  for (const file of files) {
    if (file.kind !== "file") continue
    let real: string
    try {
      real = fx.realpath(join(bundleReal, file.path))
    } catch {
      limitFindings.push(finding("unsafe_path", "bundle entry could not be resolved", file.path))
      continue
    }
    if (!isPathContainedIn(bundleReal, real)) {
      limitFindings.push(
        finding("unsafe_path", "bundle entry resolves outside the bundle directory", file.path),
      )
    }
  }

  return {
    ok: true,
    input: {
      manifestValue,
      manifestPresent,
      manifestParseError,
      manifestBytes,
      files,
      extraPaths,
      current,
      limitFindings,
    },
  }
}

export function inspectEvidenceBundle(options: InspectEvidenceBundleOptions = {}): BundleInspectionResult {
  const collected = collectInspectBundleInput(options)
  if (!collected.ok) return inspectError(collected.error.code, collected.error.message)
  return inspectBundleFacts(collected.input)
}

export type ReviewReadyEvidenceBundleResult =
  | {
      readonly ok: true
      readonly facts: DetailedBundleFacts
      readonly inspection: BundleInspectionResult
      readonly projection: ReviewReadyProjection
      readonly json: string
      readonly markdown: string
      readonly exit_code: 0 | 1
    }
  | {
      readonly ok: false
      readonly error: { readonly code: string; readonly message: string }
    }

export function reviewReadyEvidenceBundle(
  options: InspectEvidenceBundleOptions = {},
): ReviewReadyEvidenceBundleResult {
  const collected = collectInspectBundleInput(options)
  if (!collected.ok) return { ok: false, error: collected.error }
  const facts = inspectBundleFactsDetailed(collected.input)
  const built = buildReviewReadyProjection(facts)
  return {
    ok: true,
    facts,
    inspection: facts.inspection,
    projection: built.projection,
    json: built.json,
    markdown: built.markdown,
    exit_code: built.exitCode,
  }
}

// Keep the canonical helper imported for callers that need contract parity.
export function canonicalBundleJson(value: unknown): string | undefined {
  return canonicalContractJson(value)
}
