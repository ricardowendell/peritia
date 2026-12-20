// src/adapters/activation/filesystem.ts — bounded project-local path-chain,
// target observation/revalidation and atomic symlink effects for activation
// apply/rollback (SPEC-0183, SPEC-0199).
//
// This adapter owns only containment-checked lstat/realpath observation,
// immediate pre-mutation target/chain revalidation and exclusive/atomic
// symlink writes. It never follows a symlink ancestor, overwrites a target by
// rename without revalidation, or removes recursively. A hostile same-user
// process racing the final revalidation-to-rename/unlink instant remains a
// documented residual TOCTOU limit.

import {
  lstatSync,
  mkdirSync,
  readlinkSync,
  realpathSync,
  renameSync,
  statSync,
  symlinkSync,
  unlinkSync,
  type Stats,
} from "node:fs"
import { dirname, join, resolve, sep } from "node:path"
import {
  classifyActivationPathChain,
  classifyActivationTargetRevalidation,
  type ActivationAncestorObservation,
  type ActivationExpectedTarget,
  type ActivationPathChainClassification,
  type ActivationRevalidationRecord,
  type ActivationRecoveryObserved,
  type ActivationTargetOperation,
} from "../../capabilities/profiles/activation.ts"

export type ProjectInfo = {
  projectRoot: string
  projectCanonical: string
}

export type ExpectedChain = {
  projectCanonical: string
  ancestors: ActivationAncestorObservation[]
}

export type ActivationHook = (payload: Record<string, unknown>) => void

export const ACTIVATION_HOOK_NAMES = [
  "afterBackup",
  "afterGuardAcquire",
  "afterGuardRelease",
  "afterLockAcquire",
  "afterLockDirectoryCreate",
  "afterLockReclaim",
  "afterLockRelease",
  "afterOperation",
  "afterWrite",
  "beforeCompensation",
  "beforeExclusiveCreate",
  "beforeGuardClaim",
  "beforeGuardRelease",
  "beforeLockClaim",
  "beforeLockDecision",
  "beforeLockRelease",
  "beforeLockRestore",
  "beforeOperation",
  "beforeRename",
  "beforeStateDirectoryCreate",
  "beforeUnlink",
  "beforeWrite",
] as const

export type ActivationHookName = (typeof ACTIVATION_HOOK_NAMES)[number]
export type ActivationHooks = Partial<Record<ActivationHookName, ActivationHook>>

export class ActivationInputError extends Error {}

export class ActivationRevalidationError extends Error {
  record: ActivationRevalidationRecord
  constructor(record: ActivationRevalidationRecord) {
    super(record.message)
    this.name = "ActivationRevalidationError"
    this.record = record
  }
}

export function errorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("code" in error)) return undefined
  const value = error.code
  if (typeof value === "string") return value
  if (value !== undefined && value !== null) return String(value)
  return undefined
}

export function errorMessage(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("message" in error)) return undefined
  const value = error.message
  if (typeof value === "string") return value
  if (value !== undefined && value !== null) return String(value)
  return undefined
}

export function errorText(error: unknown): string {
  return errorCode(error) ?? errorMessage(error) ?? String(error)
}

export function isWithin(parent: string, child: string): boolean {
  if (child === parent) return true
  const prefix = parent.endsWith(sep) ? parent : `${parent}${sep}`
  return child.startsWith(prefix)
}

export function lstatOrNull(path: string): Stats | null {
  try {
    return lstatSync(path)
  } catch (error) {
    if (errorCode(error) === "ENOENT") return null
    throw error
  }
}

export function resolveProject(project?: string | null): ProjectInfo {
  const projectRoot = resolve(project ?? process.cwd())
  let stat: Stats
  try {
    stat = statSync(projectRoot)
  } catch (error) {
    throw new ActivationInputError(
      `cannot read project directory ${projectRoot}: ${errorText(error)}`,
    )
  }
  if (!stat.isDirectory()) {
    throw new ActivationInputError(`cannot read project directory ${projectRoot}: not a directory`)
  }
  const projectCanonical = realpathSync(projectRoot)
  return { projectRoot, projectCanonical }
}

export type DirectoryChainResult = {
  ok: boolean
  exists: boolean
  path: string
  reason: string | null
  created: string[]
}

export function inspectDirectoryChain(
  projectRoot: string,
  projectCanonical: string,
  segments: readonly string[],
  {
    create = false,
    beforeCreate = null,
  }: { create?: boolean; beforeCreate?: ActivationHook | null } = {},
): DirectoryChainResult {
  let current = projectRoot
  let exists = true
  const created: string[] = []
  for (const segment of segments) {
    current = join(current, segment)
    let stat = lstatOrNull(current)
    if (stat === null) {
      exists = false
      if (!create) continue
      if (typeof beforeCreate === "function") beforeCreate({ path: current })
      try {
        mkdirSync(current)
        created.push(current)
      } catch (error) {
        if (errorCode(error) === "EEXIST") {
          // A concurrent first-touch creator won the exclusive mkdir. Re-observe
          // the entry and validate it as a real contained directory below
          // instead of reporting a misleading state-path-unsafe failure.
          stat = lstatOrNull(current)
          if (stat === null) {
            return {
              ok: false,
              exists: false,
              path: current,
              reason: `${current} disappeared after concurrent directory creation`,
              created,
            }
          }
        } else {
          return {
            ok: false,
            exists: false,
            path: current,
            reason: `cannot create directory ${current}: ${errorText(error)}`,
            created,
          }
        }
      }
      if (stat === null) stat = lstatOrNull(current)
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
    let real: string
    try {
      real = realpathSync(current)
    } catch (error) {
      return {
        ok: false,
        exists: true,
        path: current,
        reason: `cannot resolve ${current}: ${errorText(error)}`,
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

export function observeAncestorChain(
  projectRoot: string,
  projectCanonical: string,
  relativePath: string,
): ExpectedChain {
  const dirSegments = dirname(relativePath)
    .split("/")
    .filter((segment) => segment.length > 0 && segment !== ".")
  const ancestors: ActivationAncestorObservation[] = []
  let current = projectRoot
  for (const segment of dirSegments) {
    current = join(current, segment)
    let stat: Stats
    try {
      stat = lstatSync(current)
    } catch (error) {
      if (errorCode(error) === "ENOENT") {
        ancestors.push({ path: current, kind: "missing", realpath: null })
        continue
      }
      ancestors.push({
        path: current,
        kind: "unreadable",
        realpath: null,
        error: errorText(error),
      })
      continue
    }
    if (stat.isSymbolicLink()) {
      ancestors.push({ path: current, kind: "symlink", realpath: null })
      continue
    }
    if (stat.isDirectory()) {
      let real: string | null = null
      let error: string | null = null
      try {
        real = realpathSync(current)
      } catch (caught) {
        error = errorText(caught)
      }
      if (real === null) {
        ancestors.push({ path: current, kind: "unreadable", realpath: null, error })
      } else {
        ancestors.push({ path: current, kind: "directory", realpath: real })
      }
      continue
    }
    if (stat.isFile()) {
      ancestors.push({ path: current, kind: "file", realpath: null })
      continue
    }
    ancestors.push({ path: current, kind: "other", realpath: null })
  }
  return { projectCanonical, ancestors }
}

export function captureExpectedChain(projectInfo: ProjectInfo, relativePath: string): ExpectedChain {
  return observeAncestorChain(projectInfo.projectRoot, projectInfo.projectCanonical, relativePath)
}

export function observePathTarget(absPath: string): ActivationRecoveryObserved {
  let stat: Stats
  try {
    stat = lstatSync(absPath)
  } catch (error) {
    if (errorCode(error) === "ENOENT") return { kind: "absent" }
    return { kind: "unreadable", error: errorText(error) }
  }
  if (stat.isSymbolicLink()) {
    try {
      return { kind: "symlink", target: readlinkSync(absPath) }
    } catch (error) {
      return { kind: "unreadable", error: errorText(error) }
    }
  }
  if (stat.isFile()) return { kind: "file" }
  if (stat.isDirectory()) return { kind: "directory" }
  return { kind: "other" }
}

export function chainClassificationFor(
  projectInfo: ProjectInfo,
  target: string,
  observedChain: ExpectedChain,
  expectedChain?: ExpectedChain | null,
): ActivationPathChainClassification {
  return classifyActivationPathChain({
    target,
    projectCanonical: observedChain.projectCanonical,
    expectedProjectCanonical: expectedChain?.projectCanonical ?? projectInfo.projectCanonical,
    ancestors: observedChain.ancestors,
    expectedAncestors: expectedChain?.ancestors ?? [],
  })
}

export function revalidateChainOnly({
  projectInfo,
  target,
  expectedChain = null,
}: {
  projectInfo: ProjectInfo
  target: string
  expectedChain?: ExpectedChain | null | undefined
}): ActivationPathChainClassification {
  const observedChain = observeAncestorChain(
    projectInfo.projectRoot,
    projectInfo.projectCanonical,
    target,
  )
  const chain = chainClassificationFor(projectInfo, target, observedChain, expectedChain)
  if (!chain.ok) {
    const record = classifyActivationTargetRevalidation({
      target,
      operation: "compensation",
      expectedTarget: null,
      observedTarget: observePathTarget(join(projectInfo.projectRoot, target)),
      chain,
      exclusiveCreateSupported: process.platform !== "win32",
    })
    throw new ActivationRevalidationError(record)
  }
  return chain
}

export function revalidateOperation(context: {
  projectInfo: ProjectInfo
  target: string
  operation: ActivationTargetOperation
  expectedTarget: ActivationExpectedTarget | null
  expectedChain?: ExpectedChain | null | undefined
  exclusiveCreateSupported?: boolean
}): ActivationRevalidationRecord {
  const {
    projectInfo,
    target,
    operation,
    expectedTarget,
    expectedChain,
    exclusiveCreateSupported = process.platform !== "win32",
  } = context
  const observedChain = observeAncestorChain(
    projectInfo.projectRoot,
    projectInfo.projectCanonical,
    target,
  )
  const chain = chainClassificationFor(projectInfo, target, observedChain, expectedChain)
  const observedTarget = observePathTarget(join(projectInfo.projectRoot, target))
  const record = classifyActivationTargetRevalidation({
    target,
    operation,
    expectedTarget,
    observedTarget,
    chain,
    exclusiveCreateSupported,
  })
  if (!record.ok) throw new ActivationRevalidationError(record)
  return record
}

export function revalidateStatePathBeforeWrite(
  projectInfo: ProjectInfo,
  relativePath: string,
  expectedTarget: ActivationExpectedTarget,
  expectedChain?: ExpectedChain | null | undefined,
): ActivationRevalidationRecord {
  return revalidateOperation({
    projectInfo,
    target: relativePath,
    operation: "state-write",
    expectedTarget,
    expectedChain,
  })
}

let globalTempCounter = 0

export function nextTempPath(finalPath: string): string {
  for (let attempt = 0; attempt < 1000; attempt += 1) {
    globalTempCounter += 1
    const candidate = `${finalPath}.tmp-${process.pid}-${globalTempCounter}`
    if (lstatOrNull(candidate) === null) return candidate
  }
  throw new Error(`cannot allocate a non-colliding temp path for ${finalPath}`)
}

export function atomicSymlinkWrite(
  targetAbs: string,
  linkTarget: string,
  {
    validateBeforeRename = null,
    hooks = null,
    targetRel = null,
  }: {
    validateBeforeRename?: (() => void) | null
    hooks?: ActivationHooks | null | undefined
    targetRel?: string | null
  } = {},
): void {
  let tempPath: string | null = null
  for (let attempt = 0; attempt < 1000; attempt += 1) {
    const candidate = nextTempPath(targetAbs)
    try {
      // symlinkSync is exclusive: fail EEXIST rather than overwriting or
      // deleting a pre-existing unmanaged temp-collision entry.
      symlinkSync(linkTarget, candidate)
      tempPath = candidate
      break
    } catch (error) {
      if (errorCode(error) === "EEXIST") continue
      throw error
    }
  }
  if (tempPath === null) {
    throw new Error(`cannot allocate a non-colliding temp symlink for ${targetAbs}`)
  }
  const createdTempPath = tempPath
  try {
    hooks?.beforeRename?.({ target: targetRel, targetAbs, tempPath: createdTempPath })
    // Revalidate immediately before rename: a swapped parent, symlink escape
    // or drifted target fails closed and only this call's temp symlink is
    // removed. Rename itself remains unconditional (documented residual TOCTOU
    // limit for a hostile same-user process racing this final instant).
    if (typeof validateBeforeRename === "function") validateBeforeRename()
    renameSync(createdTempPath, targetAbs)
  } catch (error) {
    try {
      // Only the temp symlink this call created is removed; pre-existing
      // collision entries were never touched.
      const tempStat = lstatSync(createdTempPath)
      if (tempStat.isSymbolicLink() || tempStat.isFile()) unlinkSync(createdTempPath)
    } catch {}
    throw error
  }
}
