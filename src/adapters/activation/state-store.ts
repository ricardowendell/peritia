// src/adapters/activation/state-store.ts — bounded durable project-local
// activation state paths and atomic state-file writes (SPEC-0182, SPEC-0199).
//
// State files are written to a same-directory exclusive temp file, fsynced,
// closed, revalidated, atomically renamed over the final path, and the parent
// directory is fsynced where supported. File fsync/revalidation failures fail
// closed before any target mutation; parent-directory fsync failures are fatal
// except documented unsupported results, which are reported to hooks without
// claiming power-loss durability. No storage/transaction logic is shared with
// the evidence store.

import {
  closeSync,
  constants as fsConstants,
  fsyncSync,
  openSync,
  renameSync,
  unlinkSync,
  writeSync,
} from "node:fs"
import { dirname, join } from "node:path"
import {
  ACTIVATION_BACKUP_PATH,
  ACTIVATION_JOURNAL_PATH,
  ACTIVATION_RECEIPT_PATH,
  type ActivationExpectedTarget,
} from "../../capabilities/profiles/activation.ts"
import {
  captureExpectedChain,
  errorCode,
  errorText,
  inspectDirectoryChain,
  lstatOrNull,
  nextTempPath,
  revalidateStatePathBeforeWrite,
  type ActivationHooks,
  type ProjectInfo,
} from "./filesystem.ts"

export function statePaths(projectRoot: string): {
  backupPath: string
  receiptPath: string
  journalPath: string
} {
  return {
    backupPath: join(projectRoot, ACTIVATION_BACKUP_PATH),
    receiptPath: join(projectRoot, ACTIVATION_RECEIPT_PATH),
    journalPath: join(projectRoot, ACTIVATION_JOURNAL_PATH),
  }
}

export function ensureStateDirectory(
  projectRoot: string,
  projectCanonical: string,
  _hooks?: ActivationHooks | null,
): string {
  const result = inspectDirectoryChain(projectRoot, projectCanonical, [".peritia", "activation"], {
    create: true,
  })
  if (!result.ok) throw new Error(result.reason ?? "unsafe activation state directory")
  return result.path
}

export function fsyncParentDirectory(
  dirPath: string,
): { supported: boolean; error: string | null } {
  let fd: number | null = null
  try {
    fd = openSync(dirPath, fsConstants.O_RDONLY)
    fsyncSync(fd)
    return { supported: true, error: null }
  } catch (error) {
    const code = errorCode(error) ?? null
    if (
      process.platform === "win32" ||
      code === "EINVAL" ||
      code === "ENOTSUP" ||
      code === "ENOSYS" ||
      code === "EPERM"
    ) {
      return { supported: false, error: errorText(error) }
    }
    throw error
  } finally {
    if (fd !== null) {
      try {
        closeSync(fd)
      } catch {}
    }
  }
}

export function writeStateFileAtomic(
  projectRoot: string,
  projectCanonical: string,
  relativePath: string,
  value: unknown,
  hooks: ActivationHooks | null | undefined,
  kind: string,
): string {
  const dirSegments = dirname(relativePath).split("/")
  const dirResult = inspectDirectoryChain(projectRoot, projectCanonical, dirSegments, { create: true })
  if (!dirResult.ok) throw new Error(dirResult.reason ?? "unsafe activation state path")
  const projectInfo: ProjectInfo = { projectRoot, projectCanonical }
  const finalPath = join(projectRoot, relativePath)
  const expectedChain = captureExpectedChain(projectInfo, relativePath)
  const existing = lstatOrNull(finalPath)
  if (existing) {
    if (existing.isSymbolicLink()) {
      throw new Error(`${finalPath} is a symlink; refusing to replace it`)
    }
    if (!existing.isFile()) throw new Error(`${finalPath} is not a regular file`)
  }
  const expectedTarget: ActivationExpectedTarget = existing
    ? { kind: "file", unmanaged: true }
    : { kind: "missing" }
  hooks?.beforeWrite?.({ kind, path: relativePath, value })
  revalidateStatePathBeforeWrite(projectInfo, relativePath, expectedTarget, expectedChain)
  const content = `${String(JSON.stringify(value, null, 2))}\n`
  let tempPath: string | null = null
  let fd: number | null = null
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
      if (errorCode(error) === "EEXIST") continue
      throw error
    }
  }
  if (fd === null || tempPath === null) {
    throw new Error(`cannot create a temp file for ${finalPath}`)
  }
  const createdTempPath = tempPath
  let openFd: number = fd
  try {
    writeSync(openFd, content)
    fsyncSync(openFd)
  } catch (error) {
    try {
      closeSync(openFd)
    } catch {}
    openFd = -1
    try {
      const tempStat = lstatOrNull(createdTempPath)
      if (tempStat && (tempStat.isSymbolicLink() || tempStat.isFile())) unlinkSync(createdTempPath)
    } catch {}
    throw error
  } finally {
    if (openFd !== -1) closeSync(openFd)
  }
  try {
    // Revalidate the exact state path chain/target again immediately before
    // rename: a swapped parent, symlink escape or appeared/changed target
    // fails closed and only this call's temp file is removed.
    revalidateStatePathBeforeWrite(projectInfo, relativePath, expectedTarget, expectedChain)
  } catch (error) {
    try {
      const tempStat = lstatOrNull(createdTempPath)
      if (tempStat && (tempStat.isSymbolicLink() || tempStat.isFile())) unlinkSync(createdTempPath)
    } catch {}
    throw error
  }
  try {
    renameSync(createdTempPath, finalPath)
  } catch (error) {
    try {
      const tempStat = lstatOrNull(createdTempPath)
      if (tempStat && (tempStat.isSymbolicLink() || tempStat.isFile())) unlinkSync(createdTempPath)
    } catch {}
    throw error
  }
  const parentFsync = fsyncParentDirectory(dirname(finalPath))
  hooks?.afterWrite?.({
    kind,
    path: relativePath,
    value,
    fsynced: true,
    parentFsyncSupported: parentFsync.supported,
    parentFsyncError: parentFsync.error,
  })
  return finalPath
}
