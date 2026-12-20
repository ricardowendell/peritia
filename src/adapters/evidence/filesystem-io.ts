// src/adapters/evidence/filesystem-io.ts — bounded filesystem observation and
// path-containment adapter shared by the review collector and the project-local
// evidence store (SPEC-0202 / ADR-0008, ADR-0010).
//
// Every read is explicitly bounded: file reads stream in fixed chunks with a
// hard byte cap and symlink target strings carry a hard length cap. Those caps
// are intentionally much larger than any fixture and any expected source file;
// exceeding one returns an explicit `EFBIG` bounded error instead of growing an
// unbounded allocation. Path containment refuses symlinks and escapes before
// callers observe or mutate anything.

import { createHash } from "node:crypto"
import {
  closeSync,
  fstatSync,
  lstatSync,
  openSync,
  readlinkSync,
  readSync,
  realpathSync,
  type Stats,
} from "node:fs"
import { basename, dirname, join, resolve, sep } from "node:path"
import { classifySubjectObservationPath } from "../../capabilities/evidence/store.ts"

export const MAX_OBSERVED_FILE_BYTES = 50 * 1024 * 1024
export const MAX_SYMLINK_TARGET_BYTES = 64 * 1024
const READ_CHUNK_BYTES = 64 * 1024

export class EvidenceFilesystemError extends Error {
  code: string
  constructor(message: string, code: string) {
    super(message)
    this.code = code
  }
}

function codeValue(error: unknown): string | null {
  if (typeof error !== "object" || error === null || !("code" in error)) return null
  const value = error.code
  return typeof value === "string" ? value : null
}

// Collector-compatible error code text: empty/missing codes collapse to
// "error" so messages and problem records stay deterministic.
export function fsErrorCode(error: unknown): string {
  const code = codeValue(error)
  return code !== null && code.length > 0 ? code : "error"
}

// Store-compatible error code: exact string or null (preserves the legacy
// adapter's distinction between an absent code and a non-empty code).
export function storeErrorCode(error: unknown): string | null {
  return codeValue(error)
}

export function errorMessageText(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("message" in error)) return undefined
  const value = error.message
  if (typeof value === "string") return value
  if (value !== undefined && value !== null) return String(value)
  return undefined
}

export function isMissingError(error: unknown): boolean {
  const code = fsErrorCode(error)
  return code === "ENOENT" || code === "ENOTDIR"
}

export function isInside(parent: string, child: string): boolean {
  if (child === parent) return true
  const prefix = parent.endsWith(sep) ? parent : `${parent}${sep}`
  return child.startsWith(prefix)
}

export function isInsideRoot(rootReal: string, candidate: string): boolean {
  return candidate === rootReal || candidate.startsWith(`${rootReal}/`)
}

export function lstatPath(path: string): Stats {
  return lstatSync(path)
}

export function realpathPath(path: string): string {
  return realpathSync(path)
}

export function realRoot(repoRoot: unknown): string {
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
export function resolveContainedRealPath(
  rootReal: string,
  relPath: string,
  label: string,
): { abs: string; real: string; exists: boolean } {
  const abs = resolve(rootReal, relPath)
  if (!isInside(rootReal, abs)) throw new Error(`${label} escapes repository: ${relPath}`)
  let probe = abs
  const suffix: string[] = []
  while (true) {
    try {
      const realProbe = realpathSync(probe)
      const candidate = suffix.length > 0 ? resolve(realProbe, ...suffix) : realProbe
      if (!isInside(rootReal, candidate)) {
        throw new Error(`${label} escapes repository: ${relPath}`)
      }
      return { abs, real: candidate, exists: suffix.length === 0 }
    } catch (error) {
      const message = errorMessageText(error)
      if (message !== undefined && message.includes("escapes repository")) {
        throw error
      }
      if (isMissingError(error)) {
        const parent = dirname(probe)
        if (parent === probe) throw new Error(`${label} escapes repository: ${relPath}`)
        const base = basename(probe)
        suffix.unshift(base)
        probe = parent
        continue
      }
      throw new Error(`${label} unreadable: ${relPath} (${fsErrorCode(error)})`)
    }
  }
}

export function readlinkPath(path: string, maxBytes: number = MAX_SYMLINK_TARGET_BYTES): string {
  if (!Number.isInteger(maxBytes) || maxBytes < 1) {
    throw new EvidenceFilesystemError("symlink target bound must be a positive integer", "EINVAL")
  }
  const target = readlinkSync(path, { encoding: "utf8" })
  const bytes = Buffer.byteLength(target, "utf8")
  if (bytes > maxBytes) {
    throw new EvidenceFilesystemError(
      `symlink target exceeds maximum ${maxBytes} bytes`,
      "EFBIG",
    )
  }
  return target
}

// Bounded chunked read: checks the current size first, then loops with a
// hard maximum of maxBytes + 1 so a growing file cannot allocate past the cap.
export function readFileBytesBounded(
  path: string,
  maxBytes: number = MAX_OBSERVED_FILE_BYTES,
): Buffer {
  if (!Number.isInteger(maxBytes) || maxBytes < 1) {
    throw new EvidenceFilesystemError("file read bound must be a positive integer", "EINVAL")
  }
  let fd: number | null = null
  try {
    fd = openSync(path, "r")
    const size = fstatSync(fd).size
    if (size > maxBytes) {
      throw new EvidenceFilesystemError(
        `file exceeds maximum ${maxBytes} bytes`,
        "EFBIG",
      )
    }
    const chunks: Buffer[] = []
    let total = 0
    while (true) {
      const remaining = maxBytes + 1 - total
      if (remaining <= 0) {
        throw new EvidenceFilesystemError(
          `file exceeds maximum ${maxBytes} bytes`,
          "EFBIG",
        )
      }
      const buffer = Buffer.alloc(Math.min(READ_CHUNK_BYTES, remaining))
      const read = readSync(fd, buffer, 0, buffer.length, null)
      if (read === 0) break
      total += read
      if (total > maxBytes) {
        throw new EvidenceFilesystemError(
          `file exceeds maximum ${maxBytes} bytes`,
          "EFBIG",
        )
      }
      chunks.push(buffer.subarray(0, read))
    }
    return Buffer.concat(chunks, total)
  } finally {
    if (fd !== null) {
      try {
        closeSync(fd)
      } catch {}
    }
  }
}

function sha256Bytes(bytes: Buffer): string {
  return `sha256:${createHash("sha256").update(bytes).digest("hex")}`
}

export type PathEntryObservation =
  | { kind: "missing"; code: string }
  | { kind: "unreadable"; code: string }
  | { kind: "symlink"; digest: string; contentBytes: number }
  | { kind: "directory" }
  | { kind: "file"; digest: string; contentBytes: number; mode: "file" | "exec" }
  | { kind: "other" }

// Observe one filesystem entry without following symlinks and with bounded
// content/target reads. Missing and unreadable outcomes are explicit.
export function observePathEntry(absPath: string): PathEntryObservation {
  let stat: Stats
  try {
    stat = lstatPath(absPath)
  } catch (error) {
    if (isMissingError(error)) return { kind: "missing", code: fsErrorCode(error) }
    return { kind: "unreadable", code: fsErrorCode(error) }
  }
  if (stat.isSymbolicLink()) {
    try {
      const targetBytes = Buffer.from(readlinkPath(absPath), "utf8")
      return {
        kind: "symlink",
        digest: sha256Bytes(targetBytes),
        contentBytes: targetBytes.length,
      }
    } catch (error) {
      if (isMissingError(error)) return { kind: "missing", code: fsErrorCode(error) }
      return { kind: "unreadable", code: fsErrorCode(error) }
    }
  }
  if (stat.isDirectory()) return { kind: "directory" }
  if (stat.isFile()) {
    try {
      const bytes = readFileBytesBounded(absPath)
      return {
        kind: "file",
        digest: sha256Bytes(bytes),
        contentBytes: bytes.length,
        mode: stat.mode & 0o111 ? "exec" : "file",
      }
    } catch (error) {
      if (isMissingError(error)) return { kind: "missing", code: fsErrorCode(error) }
      return { kind: "unreadable", code: fsErrorCode(error) }
    }
  }
  return { kind: "other" }
}

export function hasSymlinkOrUnverifiableComponent(rootReal: string, rel: string): boolean {
  let current = rootReal
  for (const part of rel.split("/")) {
    current = join(current, part)
    let stat: Stats
    try {
      stat = lstatPath(current)
    } catch (error) {
      if (isMissingError(error)) return false
      return true
    }
    if (stat.isSymbolicLink()) return true
  }
  return false
}

// Managed operational project-local state (`.peritia/evidence`, reports,
// state, cache) is excluded from subject observation so store reads/writes do
// not self-invalidate. The check is exact-prefix and containment-safe: the
// pure store contract classifies only managed operational paths, and any
// symlink in the path components prevents exclusion so a symlinked directory
// cannot hide subject files. Activation/profile/unmanaged paths are untouched.
export function isExcludedManagedState(rootReal: string, rel: unknown): boolean {
  if (typeof rel !== "string" || !rel.startsWith(".peritia/")) return false
  const classified = classifySubjectObservationPath(rel)
  if (!classified.ok || !classified.excluded) return false
  if (hasSymlinkOrUnverifiableComponent(rootReal, rel)) return false
  return isInside(rootReal, join(rootReal, rel))
}
