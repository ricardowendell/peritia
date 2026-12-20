// src/adapters/activation/lock.ts — cooperative per-project activation lock,
// transition guard, stale-owner reclaim/no-clobber restore and own-token
// release (SPEC-0183, SPEC-0199).
//
// Minimal exclusive project-local cooperative lock at
// `.peritia/activation/lock/owner.json` inside the containment-checked state
// directory. Creation is an exclusive mkdir (EEXIST on contention); owner
// metadata is versioned and digest-sealed; release removes only this
// invocation's own token lock in a finally path. Stale-lock recovery only
// reclaims a lock whose owner liveness was observed non-live, using an atomic
// rename claim + recheck + restore-if-different-token so a concurrent live
// writer or reclaimer is never silently removed. Unknown liveness, malformed/
// unknown-version metadata, permission/read errors and unsafe paths fail closed
// without deletion. This is cooperative same-user serialization, not a sandbox
// or cross-user/host/NFS/distributed lock; a hostile same-user process ignoring
// the protocol or racing between revalidation and rename/unlink remains a
// documented residual limit.

import { randomBytes } from "node:crypto"
import {
  closeSync,
  constants as fsConstants,
  fsyncSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  renameSync,
  rmdirSync,
  symlinkSync,
  unlinkSync,
  writeSync,
  type Stats,
} from "node:fs"
import { hostname } from "node:os"
import { join } from "node:path"
import {
  ACTIVATION_LOCK_OWNER_FILE,
  ACTIVATION_LOCK_PATH,
  buildActivationLockOwner,
  classifyActivationLockObservation,
  parseActivationLockOwner,
  verifyActivationLockClaim,
  type ActivationLockClaimDecision,
  type ActivationLockClassification,
  type ActivationLockObservation,
  type ActivationLockOwner,
  type ActivationLockOwnerObservation,
} from "../../capabilities/profiles/activation.ts"
import type { Diagnostic } from "../../capabilities/profiles/model.ts"
import {
  ActivationRevalidationError,
  captureExpectedChain,
  errorCode,
  errorMessage,
  errorText,
  inspectDirectoryChain,
  lstatOrNull,
  revalidateChainOnly,
  resolveProject,
  type ActivationHooks,
  type ProjectInfo,
} from "./filesystem.ts"

function diagnostic(code: string, message: string, subject: string | null = null): Diagnostic {
  return { code, severity: "error", message, subject }
}

export type ActivationLockHandle = {
  lockPath: string
  ownerPath: string
  token: string
  owner: ActivationLockOwner
  createdDirs?: string[]
  projectRoot?: string
  projectCanonical?: string
  released?: boolean
}

export type ActivationLockAcquireOptions = {
  project?: string | null
  projectRoot?: string
  projectCanonical?: string
}

export type ActivationLockFailure = {
  ok: false
  classification?: ActivationLockClassification | null
  diagnostics: Diagnostic[]
  nextSteps?: string[]
  message: string
  createdDirs?: string[]
  retry?: boolean
  reason?: string
}

export type ActivationLockSuccess = {
  ok: true
  classification: ActivationLockClassification
  lock: ActivationLockHandle & {
    createdDirs: string[]
    projectRoot: string
    projectCanonical: string
  }
  createdDirs: string[]
}

export type ActivationLockAcquireResult = ActivationLockSuccess | ActivationLockFailure

export type ActivationLockReleaseResult = {
  released: boolean
  reason: string | null
}

type LockEntry = {
  lockPath: string
  ownerPath: string
  token: string
  owner: ActivationLockOwner
}

type RetryResult = {
  ok: false
  retry: true
  reason: string
}

function isRetryResult(result: {
  ok: boolean
  retry?: boolean
  reason?: string
}): result is RetryResult {
  return result.ok === false && result.retry === true
}

type GuardMetadata = {
  version: 1
  pid: number
  token: string
  createdAt: string
  host: string | null
}

type TransitionGuard = {
  guardPath: string
  relativePath: string
  token: string
  target: string
  projectInfo: ProjectInfo
}

type TransitionGuardObservation =
  | { state: "absent" }
  | { state: "unreadable"; error: string }
  | { state: "unsafe"; entry: "file" | "other" }
  | { state: "malformed"; target: string }
  | { state: "present"; target: string; meta: GuardMetadata }

function cleanupCreatedDirs(createdDirs: readonly string[] | null | undefined): void {
  if (!Array.isArray(createdDirs)) return
  for (let index = createdDirs.length - 1; index >= 0; index -= 1) {
    const dir = createdDirs[index]
    if (typeof dir !== "string" || dir.length === 0) continue
    try {
      rmdirSync(dir)
    } catch {}
  }
}

function observeLockOwnerInDir(lockDir: string): ActivationLockOwnerObservation {
  const ownerPath = join(lockDir, ACTIVATION_LOCK_OWNER_FILE)
  let stat: Stats | null
  try {
    stat = lstatOrNull(ownerPath)
  } catch (error) {
    return { state: "unreadable", error: errorText(error) }
  }
  if (stat === null) return { state: "absent" }
  if (stat.isSymbolicLink()) {
    return { state: "unsafe", error: `${ownerPath} is a symlink; refusing to follow it` }
  }
  if (!stat.isFile()) {
    return { state: "unsafe", error: `${ownerPath} is not a regular file` }
  }
  let text: string
  try {
    text = readFileSync(ownerPath, "utf8")
  } catch (error) {
    return { state: "unreadable", error: errorText(error) }
  }
  try {
    return { state: "present", value: JSON.parse(text) }
  } catch (error) {
    return { state: "parse-error", error: errorMessage(error) ?? String(error) }
  }
}

function observePidLiveness(pid: number): {
  liveness: "alive" | "dead" | "unknown"
  error: string | null
} {
  if (!Number.isInteger(pid) || pid <= 0) {
    return { liveness: "unknown", error: "invalid pid" }
  }
  if (pid === process.pid) return { liveness: "alive", error: null }
  try {
    // Signal 0 performs only an existence/permission check; it never signals
    // or terminates the process.
    process.kill(pid, 0)
    return { liveness: "alive", error: null }
  } catch (error) {
    const code = errorCode(error)
    if (code === "ESRCH") return { liveness: "dead", error: null }
    if (code === "EPERM") {
      return { liveness: "unknown", error: "EPERM: owner pid existence could not be verified" }
    }
    return { liveness: "unknown", error: errorText(error) }
  }
}

function observeLockState(lockPath: string): ActivationLockObservation {
  let stat: Stats | null
  try {
    stat = lstatOrNull(lockPath)
  } catch (error) {
    return { entry: "unreadable", error: errorText(error) }
  }
  if (stat === null) return { entry: "absent" }
  if (stat.isSymbolicLink()) return { entry: "symlink" }
  if (!stat.isDirectory()) return { entry: stat.isFile() ? "file" : "other" }
  const owner = observeLockOwnerInDir(lockPath)
  let liveness: "alive" | "dead" | "unknown" = "unknown"
  let livenessError: string | null = null
  if (owner.state === "present") {
    const parsed = parseActivationLockOwner(owner.value).value
    if (parsed) {
      const observed = observePidLiveness(parsed.pid)
      liveness = observed.liveness
      livenessError = observed.error
    } else {
      livenessError = "owner metadata malformed"
    }
  } else {
    livenessError = "owner metadata unavailable"
  }
  return {
    entry: "directory",
    owner,
    liveness,
    livenessError,
    currentHost: hostname(),
  }
}

function classificationDiagnosticRefusal(
  _lockPath: string,
  classification: ActivationLockClassification,
  prefix = "activation lock",
): ActivationLockFailure {
  return {
    ok: false,
    classification,
    diagnostics: classification.diagnostics,
    nextSteps: classification.nextSteps,
    message: `refused: ${prefix}: ${classification.reason}; no files were changed`,
  }
}

function createLockOwnerMetadata(): { token: string; owner: ActivationLockOwner } {
  const token = randomBytes(16).toString("hex")
  const nonce = randomBytes(8).toString("hex")
  const now = new Date().toISOString()
  const owner = buildActivationLockOwner({
    pid: process.pid,
    ownerToken: token,
    nonce,
    createdAt: now,
    seenAt: now,
    host: hostname(),
  })
  return { token, owner }
}

const ACTIVATION_LOCK_GUARD_RELATIVE = `${ACTIVATION_LOCK_PATH}.guard`

function parseGuardMetadata(text: string): GuardMetadata | null {
  try {
    const value: unknown = JSON.parse(text)
    if (!value || typeof value !== "object" || Array.isArray(value)) return null
    if (!("version" in value) || value.version !== 1) return null
    if (!("pid" in value)) return null
    const pid = value.pid
    if (!(typeof pid === "number" && Number.isInteger(pid) && pid > 0)) return null
    if (!("token" in value)) return null
    const token = value.token
    if (!(typeof token === "string" && /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(token))) return null
    if (!("createdAt" in value)) return null
    const createdAt = value.createdAt
    if (!(typeof createdAt === "string" && createdAt.length > 0)) return null
    const rawHost = "host" in value ? value.host : undefined
    if (
      !(
        rawHost === null ||
        rawHost === undefined ||
        (typeof rawHost === "string" && rawHost.length > 0)
      )
    ) {
      return null
    }
    return {
      version: 1,
      pid,
      token,
      createdAt,
      host: typeof rawHost === "string" ? rawHost : null,
    }
  } catch {
    return null
  }
}

function observeTransitionGuard(guardPath: string): TransitionGuardObservation {
  let stat: Stats | null
  try {
    stat = lstatOrNull(guardPath)
  } catch (error) {
    return { state: "unreadable", error: errorText(error) }
  }
  if (stat === null) return { state: "absent" }
  if (!stat.isSymbolicLink()) {
    return { state: "unsafe", entry: stat.isFile() ? "file" : "other" }
  }
  let target: string
  try {
    target = readlinkSync(guardPath)
  } catch (error) {
    return { state: "unreadable", error: errorText(error) }
  }
  const meta = parseGuardMetadata(target)
  if (!meta) return { state: "malformed", target }
  return { state: "present", target, meta }
}

function guardFailure(
  guardPath: string,
  code: string,
  reason: string,
  nextSteps: string[],
): ActivationLockFailure {
  return {
    ok: false,
    diagnostics: [diagnostic(code, `${reason}; next steps: ${nextSteps.join(" ")}`, guardPath)],
    nextSteps,
    message: `refused: ${reason}; no files were changed`,
  }
}

function guardRevalidationFailure(error: unknown, guardPath: string): ActivationLockFailure {
  const record =
    error instanceof ActivationRevalidationError ? error.record : null
  const nextSteps = record?.nextSteps ?? [
    "Inspect .peritia/activation and its parent chain with ls -ld/readlink without following symlinks.",
    "Restore the real project-local state directory manually, then retry; nothing is repaired automatically.",
  ]
  const reason = record?.message ?? errorMessage(error) ?? String(error)
  return guardFailure(guardPath, "lock-guard-refused", reason, nextSteps)
}

function acquireTransitionGuard(
  projectInfo: ProjectInfo,
  stateDir: string,
  hooks: ActivationHooks | null | undefined,
): { ok: true; guard: TransitionGuard } | ActivationLockFailure {
  const guardPath = join(stateDir, "lock.guard")
  const token = randomBytes(16).toString("hex")
  const meta = {
    version: 1 as const,
    pid: process.pid,
    token,
    createdAt: new Date().toISOString(),
    host: hostname(),
  }
  const target = JSON.stringify(meta)
  const guardSteps = [
    "Inspect .peritia/activation read-only with ls -la (including any lock.guard symlink/entry) before retrying.",
    "Do not delete a live transition guard or malformed guard; wait for the concurrent apply/rollback transition to finish or investigate manually.",
    "Retry apply/rollback only after the reported guard condition is resolved; no automatic retry is attempted.",
  ]
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const observation = observeTransitionGuard(guardPath)
    if (observation.state === "absent") {
      try {
        revalidateChainOnly({ projectInfo, target: ACTIVATION_LOCK_GUARD_RELATIVE })
        symlinkSync(target, guardPath)
        hooks?.afterGuardAcquire?.({ guardPath, token })
        return {
          ok: true,
          guard: {
            guardPath,
            relativePath: ACTIVATION_LOCK_GUARD_RELATIVE,
            token,
            target,
            projectInfo,
          },
        }
      } catch (error) {
        if (error instanceof ActivationRevalidationError) {
          return guardRevalidationFailure(error, guardPath)
        }
        if (errorCode(error) === "EEXIST") continue
        const code =
          errorCode(error) === "EACCES" ||
          errorCode(error) === "EPERM" ||
          errorCode(error) === "EROFS"
            ? "lock-unreadable"
            : "lock-guard-refused"
        return guardFailure(
          guardPath,
          code,
          `cannot create activation transition guard ${guardPath}: ${errorText(error)}`,
          guardSteps,
        )
      }
    }
    if (observation.state === "malformed") {
      return guardFailure(
        guardPath,
        "lock-guard-refused",
        "activation transition guard is malformed; refusing fail-closed",
        guardSteps,
      )
    }
    if (observation.state === "unsafe") {
      return guardFailure(
        guardPath,
        "lock-guard-refused",
        `activation transition guard is a ${observation.entry ?? "non-symlink"} entry; refusing unsafe guard path`,
        guardSteps,
      )
    }
    if (observation.state === "unreadable") {
      return guardFailure(
        guardPath,
        "lock-guard-refused",
        `activation transition guard is unreadable (${observation.error}); failing closed`,
        guardSteps,
      )
    }
    const guardMeta = observation.meta
    const currentHost = hostname()
    if (guardMeta.host !== null && guardMeta.host !== currentHost) {
      return guardFailure(
        guardPath,
        "lock-busy",
        `activation transition guard owner host ${guardMeta.host} does not match current host ${currentHost}; liveness unknown, failing closed as held`,
        guardSteps,
      )
    }
    const liveness = observePidLiveness(guardMeta.pid)
    if (liveness.liveness !== "dead" || liveness.error !== null) {
      return guardFailure(
        guardPath,
        "lock-busy",
        `activation transition guard is held by ${liveness.liveness === "alive" ? "live" : "unknown-liveness"} pid ${guardMeta.pid}; refusing immediately without a live lock`,
        guardSteps,
      )
    }
    // The observed transition guard owner is provably not live. Move it to a
    // unique claim path, re-verify the token, remove only a confirmed stale
    // guard, and retry acquiring our own fresh exclusive guard. A moved
    // different/new guard is restored no-clobber (compact symlink), never
    // overwritten.
    const claimPath = `${guardPath}.claim-${process.pid}-${randomBytes(6).toString("hex")}`
    if (lstatOrNull(claimPath) !== null) continue
    try {
      revalidateChainOnly({ projectInfo, target: ACTIVATION_LOCK_GUARD_RELATIVE })
      hooks?.beforeGuardClaim?.({ guardPath, claimPath, observedToken: guardMeta.token })
      renameSync(guardPath, claimPath)
    } catch (error) {
      if (error instanceof ActivationRevalidationError) {
        return guardRevalidationFailure(error, guardPath)
      }
      if (errorCode(error) === "ENOENT") continue
      return guardFailure(
        guardPath,
        "lock-guard-refused",
        `could not atomically claim stale transition guard ${guardPath}: ${errorText(error)}`,
        guardSteps,
      )
    }
    const claimed = observeTransitionGuard(claimPath)
    if (claimed.state === "present" && claimed.meta.token === guardMeta.token) {
      try {
        revalidateChainOnly({ projectInfo, target: ACTIVATION_LOCK_GUARD_RELATIVE })
        unlinkSync(claimPath)
      } catch (error) {
        if (error instanceof ActivationRevalidationError) {
          return guardRevalidationFailure(error, guardPath)
        }
        return guardFailure(
          guardPath,
          "lock-guard-refused",
          `could not remove verified stale transition guard claim ${claimPath}: ${errorText(error)}; claimed entry preserved`,
          guardSteps,
        )
      }
      continue
    }
    const claimedTarget =
      claimed.state === "present" || claimed.state === "malformed" ? claimed.target : null
    let restored = false
    if (typeof claimedTarget === "string" && claimedTarget.length > 0) {
      try {
        symlinkSync(claimedTarget, guardPath)
        restored = true
        try {
          unlinkSync(claimPath)
        } catch {}
      } catch {}
    }
    return guardFailure(
      guardPath,
      "lock-busy",
      `moved transition guard token differs from the observed stale guard; ${
        restored ? "new guard restored no-clobber" : `guard preserved at ${claimPath}`
      }; refusing without overwrite`,
      guardSteps,
    )
  }
  return guardFailure(
    guardPath,
    "lock-busy",
    "activation transition guard changed during bounded acquisition re-observation; failing closed without automatic retry",
    guardSteps,
  )
}

function releaseTransitionGuard(
  guard: TransitionGuard | null | undefined,
  { hooks }: { hooks?: ActivationHooks | null | undefined } = {},
): { released: boolean; reason: string | null } {
  if (!guard || typeof guard !== "object") return { released: false, reason: "no guard" }
  const { guardPath, token, target, relativePath, projectInfo } = guard
  try {
    const stat = lstatOrNull(guardPath)
    if (stat === null) return { released: true, reason: "guard already absent" }
    if (!stat.isSymbolicLink()) {
      return { released: false, reason: "transition guard is no longer a symlink; refusing to remove it" }
    }
    const currentTarget = readlinkSync(guardPath)
    if (currentTarget !== target) {
      return { released: false, reason: "transition guard token differs; refusing to remove another guard" }
    }
    hooks?.beforeGuardRelease?.({ guardPath, token })
    if (projectInfo) revalidateChainOnly({ projectInfo, target: relativePath })
    unlinkSync(guardPath)
    hooks?.afterGuardRelease?.({ guardPath, token })
    return { released: true, reason: null }
  } catch (error) {
    return {
      released: false,
      reason: `could not release transition guard: ${
        errorMessage(error) ?? errorCode(error) ?? String(error)
      }`,
    }
  }
}

function cleanupOwnPartialLock(lockPath: string, ownerPath: string, token: string): boolean {
  const ownerObs = observeLockOwnerInDir(lockPath)
  let own = false
  if (ownerObs.state === "absent") {
    own = true
  } else if (ownerObs.state === "present") {
    const parsed = parseActivationLockOwner(ownerObs.value).value
    if (parsed && parsed.ownerToken === token) own = true
  }
  if (!own) return false
  const ownerStat = lstatOrNull(ownerPath)
  if (ownerStat) {
    if (!ownerStat.isFile() || ownerStat.isSymbolicLink()) return false
    try {
      unlinkSync(ownerPath)
    } catch {
      return false
    }
  }
  try {
    const entries = readdirSync(lockPath)
    if (entries.length === 0) rmdirSync(lockPath)
    return entries.length === 0
  } catch {
    return false
  }
}

function createFreshLockEntry(
  lockPath: string,
  projectInfo: ProjectInfo,
  hooks: ActivationHooks | null | undefined,
): { ok: true; lock: LockEntry } | ActivationLockFailure | RetryResult {
  try {
    revalidateChainOnly({ projectInfo, target: ACTIVATION_LOCK_PATH })
  } catch (error) {
    if (error instanceof ActivationRevalidationError) {
      return {
        ok: false,
        retry: false,
        diagnostics: [diagnostic("state-path-unsafe", error.record.message, lockPath)],
        nextSteps: error.record.nextSteps,
        message: `refused: ${error.record.message}; no files were changed`,
      }
    }
    throw error
  }
  const { token, owner } = createLockOwnerMetadata()
  const ownerPath = join(lockPath, ACTIVATION_LOCK_OWNER_FILE)
  try {
    mkdirSync(lockPath, { mode: 0o700 })
  } catch (error) {
    if (errorCode(error) === "EEXIST") {
      return { ok: false, retry: true, reason: "lock path appeared concurrently" }
    }
    const code = errorText(error)
    const nextSteps = [
      "Inspect .peritia and .peritia/activation permissions with ls -ld before any further activation command.",
      "Fix the project-local state directory permissions manually; nothing is repaired automatically and no lock was taken.",
    ]
    return {
      ok: false,
      retry: false,
      diagnostics: [
        diagnostic(
          "lock-unreadable",
          `cannot create activation lock ${lockPath}: ${code}; permission/read errors fail closed; next steps: ${nextSteps.join(" ")}`,
          lockPath,
        ),
      ],
      nextSteps,
      message: `refused: cannot create activation lock ${lockPath}: ${code}; no files were changed`,
    }
  }
  hooks?.afterLockDirectoryCreate?.({ lockPath, ownerPath, token, owner })
  let fd: number | null = null
  try {
    fd = openSync(
      ownerPath,
      fsConstants.O_WRONLY | fsConstants.O_CREAT | fsConstants.O_EXCL | fsConstants.O_NOFOLLOW,
      0o600,
    )
    writeSync(fd, `${JSON.stringify(owner, null, 2)}\n`)
    fsyncSync(fd)
    closeSync(fd)
    fd = null
  } catch (error) {
    if (fd !== null) {
      try {
        closeSync(fd)
      } catch {}
    }
    cleanupOwnPartialLock(lockPath, ownerPath, token)
    const code = errorText(error)
    const nextSteps = [
      "Inspect .peritia/activation with ls -la and check filesystem permissions/free space.",
      "Retry only after the lock owner metadata can be created; no target or state file was mutated.",
    ]
    return {
      ok: false,
      retry: false,
      diagnostics: [
        diagnostic(
          "lock-unreadable",
          `cannot write activation lock owner metadata ${ownerPath}: ${code}; failing closed; next steps: ${nextSteps.join(" ")}`,
          lockPath,
        ),
      ],
      nextSteps,
      message: "refused: cannot write activation lock owner metadata; no files were changed",
    }
  }
  hooks?.afterLockAcquire?.({ lockPath, ownerPath, owner })
  return { ok: true, lock: { lockPath, ownerPath, token, owner } }
}

function removeClaimedStaleLock(
  claimPath: string,
  projectInfo: ProjectInfo,
): { ok: true } | { ok: false; reason: string } {
  try {
    revalidateChainOnly({ projectInfo, target: ACTIVATION_LOCK_PATH })
  } catch (error) {
    return {
      ok: false,
      reason:
        error instanceof ActivationRevalidationError
          ? error.record.message
          : errorMessage(error) ?? String(error),
    }
  }
  let entries: string[]
  try {
    entries = readdirSync(claimPath)
  } catch (error) {
    return { ok: false, reason: `cannot read claimed lock directory: ${errorText(error)}` }
  }
  if (entries.length === 0) {
    try {
      rmdirSync(claimPath)
      return { ok: true }
    } catch (error) {
      return { ok: false, reason: `cannot remove claimed stale lock directory: ${errorText(error)}` }
    }
  }
  if (entries.length === 1 && entries[0] === ACTIVATION_LOCK_OWNER_FILE) {
    const ownerPath = join(claimPath, ACTIVATION_LOCK_OWNER_FILE)
    const stat = lstatOrNull(ownerPath)
    if (stat && stat.isFile() && !stat.isSymbolicLink()) {
      try {
        unlinkSync(ownerPath)
        rmdirSync(claimPath)
        return { ok: true }
      } catch (error) {
        return {
          ok: false,
          reason: `cannot remove claimed stale lock owner metadata: ${errorText(error)}`,
        }
      }
    }
  }
  return {
    ok: false,
    reason: `claimed stale lock contains unexpected entries (${entries.join(", ")}); refusing recursive removal`,
  }
}

function restoreClaimedLock(
  claimPath: string,
  lockPath: string,
  projectInfo: ProjectInfo,
  hooks: ActivationHooks | null | undefined,
): { restored: boolean; reason: string | null } {
  hooks?.beforeLockRestore?.({ lockPath, claimPath })
  const existing = lstatOrNull(lockPath)
  if (existing !== null) {
    return {
      restored: false,
      reason: `${lockPath} is occupied by another entry (including an empty directory); leaving the claimed lock preserved at ${claimPath} instead of overwriting a live/concurrent lock`,
    }
  }
  try {
    revalidateChainOnly({ projectInfo, target: ACTIVATION_LOCK_PATH })
  } catch (error) {
    return {
      restored: false,
      reason:
        error instanceof ActivationRevalidationError
          ? error.record.message
          : errorMessage(error) ?? String(error),
    }
  }
  let entries: string[]
  try {
    entries = readdirSync(claimPath)
  } catch (error) {
    return {
      restored: false,
      reason: `cannot inspect claimed lock ${claimPath}: ${errorText(error)}`,
    }
  }
  if (entries.length !== 1 || entries[0] !== ACTIVATION_LOCK_OWNER_FILE) {
    return {
      restored: false,
      reason: `claimed lock contains unexpected entries (${entries.join(", ")}); refusing to restore by deletion/copy`,
    }
  }
  const claimedOwnerPath = join(claimPath, ACTIVATION_LOCK_OWNER_FILE)
  const claimedStat = lstatOrNull(claimedOwnerPath)
  if (!claimedStat || !claimedStat.isFile() || claimedStat.isSymbolicLink()) {
    return { restored: false, reason: "claimed lock owner metadata is not a regular file" }
  }
  let ownerText: string
  let parsedOwner: ActivationLockOwner | null
  try {
    ownerText = readFileSync(claimedOwnerPath, "utf8")
    parsedOwner = parseActivationLockOwner(JSON.parse(ownerText)).value
  } catch (error) {
    return {
      restored: false,
      reason: `cannot read claimed lock owner metadata: ${errorMessage(error) ?? String(error)}`,
    }
  }
  if (!parsedOwner) {
    return { restored: false, reason: "claimed lock owner metadata is malformed/incompatible; refusing to restore" }
  }
  // No-clobber restore: exclusive mkdir fails if any entry (including an empty
  // directory) appeared at lockPath; never rename over a concurrently created
  // directory. Only a verified regular owner.json is written exclusively.
  try {
    mkdirSync(lockPath, { mode: 0o700 })
  } catch (error) {
    return {
      restored: false,
      reason:
        errorCode(error) === "EEXIST"
          ? `${lockPath} appeared before no-clobber restore; leaving the claimed lock preserved at ${claimPath} without overwriting it`
          : `could not create lock path for no-clobber restore: ${errorText(error)}`,
    }
  }
  const ownerPath = join(lockPath, ACTIVATION_LOCK_OWNER_FILE)
  let fd: number | null = null
  try {
    fd = openSync(
      ownerPath,
      fsConstants.O_WRONLY | fsConstants.O_CREAT | fsConstants.O_EXCL | fsConstants.O_NOFOLLOW,
      0o600,
    )
    writeSync(fd, ownerText)
    fsyncSync(fd)
    closeSync(fd)
    fd = null
  } catch (error) {
    if (fd !== null) {
      try {
        closeSync(fd)
      } catch {}
    }
    cleanupOwnPartialLock(lockPath, ownerPath, parsedOwner.ownerToken)
    return {
      restored: false,
      reason: `could not write restored lock metadata: ${errorText(error)}; claimed entry preserved at ${claimPath}`,
    }
  }
  // Restore succeeded; remove only the known claimed owner.json + empty claim
  // directory, never recursively.
  try {
    const restoreClaimedOwner = lstatOrNull(claimedOwnerPath)
    if (restoreClaimedOwner && restoreClaimedOwner.isFile() && !restoreClaimedOwner.isSymbolicLink()) {
      unlinkSync(claimedOwnerPath)
    }
    if (readdirSync(claimPath).length === 0) rmdirSync(claimPath)
  } catch {}
  return { restored: true, reason: null }
}

function attemptStaleLockReclaim(
  lockPath: string,
  classification: ActivationLockClassification,
  projectInfo: ProjectInfo,
  hooks: ActivationHooks | null | undefined,
): { ok: true; retry: false; decision: ActivationLockClaimDecision } | ActivationLockFailure | RetryResult {
  const claimPath = `${lockPath}.claim-${process.pid}-${randomBytes(8).toString("hex")}`
  if (lstatOrNull(claimPath) !== null) {
    return {
      ok: false,
      retry: false,
      diagnostics: [
        diagnostic(
          "lock-reclaim-refused",
          `cannot allocate a non-colliding stale-lock claim path next to ${lockPath}; failing closed`,
          lockPath,
        ),
      ],
      nextSteps: [
        "Inspect .peritia/activation with ls -la; remove only verified stale/unrelated claim entries manually if safe.",
        "Retry activation after the lock path is clean.",
      ],
      message: "refused: cannot claim stale activation lock safely; no files were changed",
    }
  }
  try {
    revalidateChainOnly({ projectInfo, target: ACTIVATION_LOCK_PATH })
  } catch (error) {
    const message =
      error instanceof ActivationRevalidationError ? error.record.message : errorMessage(error) ?? String(error)
    const nextSteps =
      error instanceof ActivationRevalidationError
        ? error.record.nextSteps
        : [
            "Inspect .peritia/activation and its parent chain with ls -ld/readlink without following symlinks.",
            "Restore the real project-local state directory manually, then retry; nothing is repaired automatically.",
          ]
    return {
      ok: false,
      retry: false,
      classification,
      diagnostics: [diagnostic("lock-reclaim-refused", message, lockPath)],
      nextSteps,
      message: `refused: ${message}; no files were changed`,
    }
  }
  hooks?.beforeLockClaim?.({
    lockPath,
    claimPath,
    observedOwnerToken: classification.ownerToken,
    classification,
  })
  try {
    renameSync(lockPath, claimPath)
  } catch (error) {
    if (errorCode(error) === "ENOENT") {
      return { ok: false, retry: true, reason: "stale lock disappeared before claim; re-observing once" }
    }
    const code = errorText(error)
    return {
      ok: false,
      retry: false,
      classification,
      diagnostics: [
        diagnostic(
          "lock-reclaim-refused",
          `could not atomically claim stale activation lock ${lockPath}: ${code}; failing closed without deletion`,
          lockPath,
        ),
      ],
      nextSteps: classification.nextSteps,
      message: `refused: could not atomically claim stale activation lock: ${code}; no files were changed`,
    }
  }
  const claimedOwner = observeLockOwnerInDir(claimPath)
  let livenessAfterClaim: "alive" | "dead" | "unknown" = "unknown"
  let livenessError: string | null = null
  if (claimedOwner.state === "present") {
    const parsed = parseActivationLockOwner(claimedOwner.value).value
    if (parsed) {
      const observed = observePidLiveness(parsed.pid)
      livenessAfterClaim = observed.liveness
      livenessError = observed.error
    } else {
      livenessError = "claimed owner metadata malformed"
    }
  } else {
    livenessError = "claimed owner metadata unavailable"
  }
  const decision = verifyActivationLockClaim({
    expectedOwnerToken: classification.ownerToken,
    claimedOwner,
    currentHost: hostname(),
    livenessAfterClaim,
    livenessError,
  })
  if (decision.ok) {
    const removed = removeClaimedStaleLock(claimPath, projectInfo)
    if (removed.ok) {
      hooks?.afterLockReclaim?.({ lockPath, ownerToken: decision.observedOwnerToken })
      return { ok: true, retry: false, decision }
    }
    const restore = restoreClaimedLock(claimPath, lockPath, projectInfo, hooks)
    const reason = restore.restored
      ? `stale lock claim could not be removed (${removed.reason}) and was restored`
      : `stale lock claim could not be removed (${removed.reason}); ${restore.reason}`
    return {
      ok: false,
      retry: false,
      classification,
      diagnostics: [diagnostic("lock-reclaim-refused", `${reason}; failing closed`, lockPath)],
      nextSteps: decision.nextSteps,
      message: `refused: ${reason}; no targets were changed`,
    }
  }
  const restore = restoreClaimedLock(claimPath, lockPath, projectInfo, hooks)
  const restoreNote = restore.restored
    ? "claimed lock entry was restored no-clobber to the lock path"
    : restore.reason
  return {
    ok: false,
    retry: false,
    classification,
    diagnostics: [
      ...decision.diagnostics,
      diagnostic("lock-reclaim-refused", `${decision.reason}; ${restoreNote}`, lockPath),
    ],
    nextSteps: decision.nextSteps,
    message: `refused: ${decision.reason}; ${restoreNote}; no files were changed`,
  }
}

function acquireLockUnderGuard(
  lockPath: string,
  projectInfo: ProjectInfo,
  hooks: ActivationHooks | null | undefined,
): { ok: true; classification: ActivationLockClassification; lock: LockEntry } | ActivationLockFailure {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const observation = observeLockState(lockPath)
    const classification = classifyActivationLockObservation({
      ...observation,
      currentHost: hostname(),
    })
    hooks?.beforeLockDecision?.({ observation, classification })
    if (classification.state === "free") {
      const created = createFreshLockEntry(lockPath, projectInfo, hooks)
      if (created.ok) return { ok: true, classification, lock: created.lock }
      if (isRetryResult(created)) continue
      return created
    }
    if (classification.state === "stale-candidate") {
      const reclaim = attemptStaleLockReclaim(lockPath, classification, projectInfo, hooks)
      if (reclaim.ok) {
        const created = createFreshLockEntry(lockPath, projectInfo, hooks)
        if (created.ok) {
          return {
            ok: true,
            classification: {
              ...classification,
              state: "free",
              action: "acquire",
              ok: true,
              refusal: false,
              reason: "reclaimed verified stale lock and acquired a fresh exclusive lock",
              diagnostics: [],
            },
            lock: created.lock,
          }
        }
        if (isRetryResult(created)) continue
        return created
      }
      if (isRetryResult(reclaim)) continue
      return reclaim
    }
    return classificationDiagnosticRefusal(lockPath, classification)
  }
  return {
    ok: false,
    classification: null,
    diagnostics: [
      diagnostic(
        "lock-busy",
        `activation lock ${lockPath} changed during bounded acquisition re-observation; failing closed as held without automatic retry; next steps: inspect .peritia/activation/lock read-only and retry after the owner exits`,
        lockPath,
      ),
    ],
    nextSteps: [
      "Inspect .peritia/activation/lock read-only and retry after the owning apply/rollback exits.",
    ],
    message: "refused: activation lock state changed during acquisition; no files were changed",
  }
}

export function acquireActivationLock(
  options: ActivationLockAcquireOptions = {},
  { hooks }: { hooks?: ActivationHooks | null | undefined } = {},
): ActivationLockAcquireResult {
  const projectInfo: ProjectInfo =
    typeof options.projectRoot === "string" && typeof options.projectCanonical === "string"
      ? { projectRoot: options.projectRoot, projectCanonical: options.projectCanonical }
      : resolveProject(options.project)
  const { projectRoot, projectCanonical } = projectInfo
  const stateChain = inspectDirectoryChain(projectRoot, projectCanonical, [".peritia", "activation"], {
    create: true,
    beforeCreate: hooks?.beforeStateDirectoryCreate ?? null,
  })
  if (!stateChain.ok) {
    return {
      ok: false,
      classification: null,
      diagnostics: [diagnostic("state-path-unsafe", stateChain.reason ?? "unsafe state path", null)],
      nextSteps: [],
      message: "refused unsafe activation state path",
    }
  }
  const createdDirs = [...(stateChain.created ?? [])]
  const stateDir = join(projectRoot, ".peritia", "activation")
  const lockPath = join(stateDir, "lock")
  const finishFailure = (failure: ActivationLockFailure): ActivationLockFailure => {
    cleanupCreatedDirs(createdDirs)
    return { ...failure, createdDirs: [] }
  }
  let success: ActivationLockSuccess | null = null
  let failure: ActivationLockFailure | null = null
  try {
    const guardResult = acquireTransitionGuard(projectInfo, stateDir, hooks)
    if (!guardResult.ok) {
      failure = guardResult
    } else {
      try {
        const acquired = acquireLockUnderGuard(lockPath, projectInfo, hooks)
        if (acquired.ok) {
          const lock = acquired.lock
          success = {
            ok: true,
            classification: acquired.classification,
            lock: {
              lockPath: lock.lockPath,
              ownerPath: lock.ownerPath,
              token: lock.token,
              owner: lock.owner,
              createdDirs,
              projectRoot,
              projectCanonical,
            },
            createdDirs,
          }
        } else {
          failure = acquired
        }
      } finally {
        releaseTransitionGuard(guardResult.guard, { hooks })
      }
    }
  } catch (error) {
    cleanupCreatedDirs(createdDirs)
    throw error
  }
  if (success) return success
  if (failure) return finishFailure(failure)
  throw new Error("activation lock acquisition failed without a result")
}

export function releaseActivationLock(
  lock: ActivationLockHandle | null | undefined,
  { hooks }: { hooks?: ActivationHooks | null | undefined } = {},
): ActivationLockReleaseResult {
  if (!lock || typeof lock !== "object") return { released: false, reason: "no lock to release" }
  if (lock.released) return { released: false, reason: "lock already released" }
  lock.released = true
  let released = false
  let reason: string | null = null
  const projectInfo: ProjectInfo | null =
    typeof lock.projectRoot === "string" && typeof lock.projectCanonical === "string"
      ? { projectRoot: lock.projectRoot, projectCanonical: lock.projectCanonical }
      : null
  const ownerRelative = `${ACTIVATION_LOCK_PATH}/${ACTIVATION_LOCK_OWNER_FILE}`
  const expectedOwnerChain = projectInfo ? captureExpectedChain(projectInfo, ownerRelative) : null
  const expectedLockChain = projectInfo ? captureExpectedChain(projectInfo, ACTIVATION_LOCK_PATH) : null
  try {
    const stat = lstatOrNull(lock.lockPath)
    if (stat === null) {
      released = true
      reason = "lock path already absent"
    } else if (!stat.isDirectory() || stat.isSymbolicLink()) {
      reason = "lock path is no longer a real directory; refusing to remove it"
    } else {
      const ownerObs = observeLockOwnerInDir(lock.lockPath)
      const parsed = ownerObs.state === "present" ? parseActivationLockOwner(ownerObs.value).value : null
      if (!parsed || parsed.ownerToken !== lock.token) {
        reason = parsed
          ? `lock owner token differs (${parsed.ownerToken}); refusing to release another invocation's lock`
          : "lock owner metadata is unavailable/malformed; refusing to release lock"
      } else {
        hooks?.beforeLockRelease?.({ lockPath: lock.lockPath, token: lock.token })
        if (projectInfo) {
          revalidateChainOnly({ projectInfo, target: ownerRelative, expectedChain: expectedOwnerChain })
        }
        const reverifiedOwner = observeLockOwnerInDir(lock.lockPath)
        const reverifiedParsed =
          reverifiedOwner.state === "present"
            ? parseActivationLockOwner(reverifiedOwner.value).value
            : null
        if (!reverifiedParsed || reverifiedParsed.ownerToken !== lock.token) {
          reason = "lock owner token changed before release; refusing to release another invocation's lock"
        } else {
          const ownerPath = join(lock.lockPath, ACTIVATION_LOCK_OWNER_FILE)
          const ownerStat = lstatOrNull(ownerPath)
          if (ownerStat && ownerStat.isFile() && !ownerStat.isSymbolicLink()) {
            unlinkSync(ownerPath)
          }
          const lockDirStat = lstatOrNull(lock.lockPath)
          if (!lockDirStat || !lockDirStat.isDirectory() || lockDirStat.isSymbolicLink()) {
            reason = "lock directory changed before release rmdir; refusing to remove it"
          } else {
            if (projectInfo) {
              revalidateChainOnly({ projectInfo, target: ACTIVATION_LOCK_PATH, expectedChain: expectedLockChain })
            }
            const entries = readdirSync(lock.lockPath)
            if (entries.length === 0) {
              rmdirSync(lock.lockPath)
              released = true
            } else {
              reason = `lock directory contains unexpected entries (${entries.join(", ")}); left in place without recursive removal`
            }
          }
        }
      }
    }
  } catch (error) {
    reason = `could not release activation lock: ${
      errorMessage(error) ?? errorCode(error) ?? String(error)
    }`
  }
  if (released) cleanupCreatedDirs(lock.createdDirs ?? [])
  hooks?.afterLockRelease?.({ lock, released, reason })
  return { released, reason }
}
