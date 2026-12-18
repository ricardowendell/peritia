// activation-io.mjs — explicit effect adapter for authorized project-local
// activation apply and rollback (SPEC-0176/0182/0183).
//
// Reads the project profile, skills index, observed project-local native host
// roots and prior receipt/backup/journal, calls the pure `src/capabilities/
// profiles/activation.ts` model, then performs only bounded project-local
// effects: a minimal cooperative exclusive project lock at
// `.peritia/activation/lock/owner.json` held across observation/journal/
// reconciliation/mutations/compensation (atomic exclusive directory creation,
// versioned owner metadata/token, release only own token in finally, safe
// stale-lock reclaim via atomic rename claim/recheck/restore, fail closed on
// live/unknown/malformed/unknown-version/permission locks), a bounded durable
// intent journal (.peritia/activation/journal.json) and preimage backup before
// mutation using same-directory exclusive temp + file fsync + atomic rename +
// parent-directory fsync where supported (fail closed before mutation if
// durability cannot be established), no-clobber exclusive symlink creation for
// create-link and atomic temp+rename for replace/restore, full ancestor
// path-chain/target revalidation immediately before every mutation/state write/
// rename/unlink/compensation (fail closed on parent swaps, symlink ancestor
// escape, appeared/changed/drifted/unmanaged/conflicting/unreadable targets),
// atomic apply/rollback receipt, journal progress/finalization, and observed
// failure compensation: compensation touches only matching produced state,
// actual per-target state is observed via lstat/readlink, and verified
// restoration is claimed only when every touched target is verified (otherwise
// recovery-required). Path containment uses lstat/realpath; symlinked state or
// host-root escapes, unmanaged targets, global/personal roots and paths outside
// the project are refused. No shell, model, network or automatic retry.
// Process-termination ordering relies on implemented fsync/atomic-rename
// semantics; power-loss durability is not claimed on unsupported filesystems/
// platforms. The lock/revalidation is cooperative POSIX macOS/Linux local
// project-filesystem hardening, not a sandbox/PKI/NFS/cross-user/distributed
// lock; a hostile same-user process ignoring the protocol or racing the final
// rename/unlink instant remains a documented residual TOCTOU limit.

import { createHash, randomBytes } from "node:crypto"
import {
  closeSync,
  constants as fsConstants,
  existsSync,
  fsyncSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  realpathSync,
  renameSync,
  rmdirSync,
  statSync,
  symlinkSync,
  unlinkSync,
  writeSync,
} from "node:fs"
import { hostname } from "node:os"
import { basename, dirname, join, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import {
  HOST_DEFINITIONS,
  PROFILE_PATH,
  sortDiagnostics,
} from "../../src/capabilities/profiles/model.ts"
import {
  ACTIVATION_BACKUP_PATH,
  ACTIVATION_JOURNAL_PATH,
  ACTIVATION_LOCK_OWNER_FILE,
  ACTIVATION_LOCK_PATH,
  ACTIVATION_RECEIPT_PATH,
  assessActivationJournal,
  buildActivationJournal,
  buildActivationLockOwner,
  buildFailedActivationReceipt,
  classifyActivationLockObservation,
  classifyActivationPathChain,
  classifyActivationRecovery,
  classifyActivationTargetRevalidation,
  evaluateActivationApply,
  isSafeActivationSource,
  isSafeNativeTarget,
  isSafeRelativeActivationTarget,
  managedTargetsFromPrior,
  observationMatchesPreimage,
  parseActivationBackup,
  parseActivationJournal,
  parseActivationLockOwner,
  parseActivationReceipt,
  planActivationRollback,
  reconcileActivationJournal,
  recoveryExpectedFromPreimage,
  rollbackTargetsFromState,
  verifyActivationLockClaim,
  withActivationJournalPhase,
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

function inspectDirectoryChain(
  projectRoot,
  projectCanonical,
  segments,
  { create = false, beforeCreate = null } = {},
) {
  let current = projectRoot
  let exists = true
  const created = []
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
        if (error?.code === "EEXIST") {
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
            reason: `cannot create directory ${current}: ${error?.code ?? error?.message ?? error}`,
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

// --- cooperative per-project activation lock (SPEC-0183) --------------------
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

function cleanupCreatedDirs(createdDirs) {
  if (!Array.isArray(createdDirs)) return
  for (let index = createdDirs.length - 1; index >= 0; index -= 1) {
    const dir = createdDirs[index]
    if (typeof dir !== "string" || dir.length === 0) continue
    try {
      rmdirSync(dir)
    } catch {}
  }
}

function observeLockOwnerInDir(lockDir) {
  const ownerPath = join(lockDir, ACTIVATION_LOCK_OWNER_FILE)
  let stat
  try {
    stat = lstatSync(ownerPath)
  } catch (error) {
    if (error?.code === "ENOENT") return { state: "absent" }
    return { state: "unreadable", error: String(error?.code ?? error?.message ?? error) }
  }
  if (stat.isSymbolicLink()) {
    return { state: "unsafe", error: `${ownerPath} is a symlink; refusing to follow it` }
  }
  if (!stat.isFile()) {
    return { state: "unsafe", error: `${ownerPath} is not a regular file` }
  }
  let text
  try {
    text = readFileSync(ownerPath, "utf8")
  } catch (error) {
    return { state: "unreadable", error: String(error?.code ?? error?.message ?? error) }
  }
  try {
    return { state: "present", value: JSON.parse(text) }
  } catch (error) {
    return { state: "parse-error", error: String(error?.message ?? error) }
  }
}

function observePidLiveness(pid) {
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
    if (error?.code === "ESRCH") return { liveness: "dead", error: null }
    if (error?.code === "EPERM") {
      return { liveness: "unknown", error: "EPERM: owner pid existence could not be verified" }
    }
    return { liveness: "unknown", error: String(error?.code ?? error?.message ?? error) }
  }
}

function observeLockState(lockPath) {
  let stat
  try {
    stat = lstatSync(lockPath)
  } catch (error) {
    if (error?.code === "ENOENT") return { entry: "absent" }
    return { entry: "unreadable", error: String(error?.code ?? error?.message ?? error) }
  }
  if (stat.isSymbolicLink()) return { entry: "symlink" }
  if (!stat.isDirectory()) return { entry: stat.isFile() ? "file" : "other" }
  const owner = observeLockOwnerInDir(lockPath)
  let liveness = "unknown"
  let livenessError = null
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

function classificationDiagnosticRefusal(lockPath, classification, prefix = "activation lock") {
  return {
    ok: false,
    classification,
    diagnostics: classification.diagnostics,
    nextSteps: classification.nextSteps,
    message: `refused: ${prefix}: ${classification.reason}; no files were changed`,
  }
}

function createLockOwnerMetadata() {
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

function parseGuardMetadata(text) {
  try {
    const value = JSON.parse(text)
    if (!value || typeof value !== "object" || Array.isArray(value)) return null
    if (value.version !== 1) return null
    if (!(typeof value.pid === "number" && Number.isInteger(value.pid) && value.pid > 0)) return null
    if (!(typeof value.token === "string" && /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(value.token))) return null
    if (!(typeof value.createdAt === "string" && value.createdAt.length > 0)) return null
    if (!(value.host === null || value.host === undefined || (typeof value.host === "string" && value.host.length > 0))) {
      return null
    }
    return {
      version: 1,
      pid: value.pid,
      token: value.token,
      createdAt: value.createdAt,
      host: typeof value.host === "string" ? value.host : null,
    }
  } catch {
    return null
  }
}

function observeTransitionGuard(guardPath) {
  let stat
  try {
    stat = lstatSync(guardPath)
  } catch (error) {
    if (error?.code === "ENOENT") return { state: "absent" }
    return { state: "unreadable", error: String(error?.code ?? error?.message ?? error) }
  }
  if (!stat.isSymbolicLink()) {
    return { state: "unsafe", entry: stat.isFile() ? "file" : "other" }
  }
  let target
  try {
    target = readlinkSync(guardPath)
  } catch (error) {
    return { state: "unreadable", error: String(error?.code ?? error?.message ?? error) }
  }
  const meta = parseGuardMetadata(target)
  if (!meta) return { state: "malformed", target }
  return { state: "present", target, meta }
}

function guardFailure(guardPath, code, reason, nextSteps) {
  return {
    ok: false,
    diagnostics: [
      diagnostic(code, `${reason}; next steps: ${nextSteps.join(" ")}`, guardPath),
    ],
    nextSteps,
    message: `refused: ${reason}; no files were changed`,
  }
}

function guardRevalidationFailure(error, guardPath) {
  const nextSteps = error?.record?.nextSteps ?? [
    "Inspect .peritia/activation and its parent chain with ls -ld/readlink without following symlinks.",
    "Restore the real project-local state directory manually, then retry; nothing is repaired automatically.",
  ]
  const reason = error?.record?.message ?? String(error?.message ?? error)
  return guardFailure(guardPath, "lock-guard-refused", reason, nextSteps)
}

function acquireTransitionGuard(projectInfo, stateDir, hooks) {
  const guardPath = join(stateDir, "lock.guard")
  const token = randomBytes(16).toString("hex")
  const meta = {
    version: 1,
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
        if (error?.code === "EEXIST") continue
        const code =
          error?.code === "EACCES" || error?.code === "EPERM" || error?.code === "EROFS"
            ? "lock-unreadable"
            : "lock-guard-refused"
        return guardFailure(
          guardPath,
          code,
          `cannot create activation transition guard ${guardPath}: ${error?.code ?? error?.message ?? error}`,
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
      if (error?.code === "ENOENT") continue
      return guardFailure(
        guardPath,
        "lock-guard-refused",
        `could not atomically claim stale transition guard ${guardPath}: ${error?.code ?? error?.message ?? error}`,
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
          `could not remove verified stale transition guard claim ${claimPath}: ${error?.code ?? error?.message ?? error}; claimed entry preserved`,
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

function releaseTransitionGuard(guard, { hooks } = {}) {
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
      reason: `could not release transition guard: ${error?.message ?? error?.code ?? error}`,
    }
  }
}

function cleanupOwnPartialLock(lockPath, ownerPath, token) {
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

function createFreshLockEntry(lockPath, projectInfo, hooks) {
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
    if (error?.code === "EEXIST") return { ok: false, retry: true, reason: "lock path appeared concurrently" }
    const code = String(error?.code ?? error?.message ?? error)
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
  let fd = null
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
    const code = String(error?.code ?? error?.message ?? error)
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

function removeClaimedStaleLock(claimPath, projectInfo) {
  try {
    revalidateChainOnly({ projectInfo, target: ACTIVATION_LOCK_PATH })
  } catch (error) {
    return {
      ok: false,
      reason: error?.record?.message ?? String(error?.message ?? error),
    }
  }
  let entries
  try {
    entries = readdirSync(claimPath)
  } catch (error) {
    return { ok: false, reason: `cannot read claimed lock directory: ${error?.code ?? error?.message ?? error}` }
  }
  if (entries.length === 0) {
    try {
      rmdirSync(claimPath)
      return { ok: true }
    } catch (error) {
      return { ok: false, reason: `cannot remove claimed stale lock directory: ${error?.code ?? error?.message ?? error}` }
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
          reason: `cannot remove claimed stale lock owner metadata: ${error?.code ?? error?.message ?? error}`,
        }
      }
    }
  }
  return {
    ok: false,
    reason: `claimed stale lock contains unexpected entries (${entries.join(", ")}); refusing recursive removal`,
  }
}

function restoreClaimedLock(claimPath, lockPath, projectInfo, hooks) {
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
    return { restored: false, reason: error?.record?.message ?? String(error?.message ?? error) }
  }
  let entries
  try {
    entries = readdirSync(claimPath)
  } catch (error) {
    return {
      restored: false,
      reason: `cannot inspect claimed lock ${claimPath}: ${error?.code ?? error?.message ?? error}`,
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
  let ownerText
  let parsedOwner
  try {
    ownerText = readFileSync(claimedOwnerPath, "utf8")
    parsedOwner = parseActivationLockOwner(JSON.parse(ownerText)).value
  } catch (error) {
    return { restored: false, reason: `cannot read claimed lock owner metadata: ${error?.message ?? error}` }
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
        error?.code === "EEXIST"
          ? `${lockPath} appeared before no-clobber restore; leaving the claimed lock preserved at ${claimPath} without overwriting it`
          : `could not create lock path for no-clobber restore: ${error?.code ?? error?.message ?? error}`,
    }
  }
  const ownerPath = join(lockPath, ACTIVATION_LOCK_OWNER_FILE)
  let fd = null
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
      reason: `could not write restored lock metadata: ${error?.code ?? error?.message ?? error}; claimed entry preserved at ${claimPath}`,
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

function attemptStaleLockReclaim(lockPath, classification, projectInfo, hooks) {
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
    return {
      ok: false,
      retry: false,
      classification,
      diagnostics: [diagnostic("lock-reclaim-refused", error.record.message, lockPath)],
      nextSteps: error.record.nextSteps,
      message: `refused: ${error.record.message}; no files were changed`,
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
    if (error?.code === "ENOENT") {
      return { ok: false, retry: true, reason: "stale lock disappeared before claim; re-observing once" }
    }
    const code = String(error?.code ?? error?.message ?? error)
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
  let livenessAfterClaim = "unknown"
  let livenessError = null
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

function acquireLockUnderGuard(lockPath, projectInfo, hooks) {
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
      if (created.retry) continue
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
        if (created.retry) continue
        return created
      }
      if (reclaim.retry) continue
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

export function acquireActivationLock(options = {}, { hooks } = {}) {
  const projectInfo =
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
      diagnostics: [diagnostic("state-path-unsafe", stateChain.reason, null)],
      nextSteps: [],
      message: "refused unsafe activation state path",
    }
  }
  const createdDirs = [...(stateChain.created ?? [])]
  const stateDir = join(projectRoot, ".peritia", "activation")
  const lockPath = join(stateDir, "lock")
  const finishFailure = (failure) => {
    cleanupCreatedDirs(createdDirs)
    return { ...failure, createdDirs: [] }
  }
  let success = null
  let failure = null
  try {
    const guardResult = acquireTransitionGuard(projectInfo, stateDir, hooks)
    if (!guardResult.ok) {
      failure = guardResult
    } else {
      try {
        const acquired = acquireLockUnderGuard(lockPath, projectInfo, hooks)
        if (acquired.ok) {
          success = {
            ok: true,
            classification: acquired.classification,
            lock: {
              ...acquired.lock,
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
  return finishFailure(failure)
}

export function releaseActivationLock(lock, { hooks } = {}) {
  if (!lock || typeof lock !== "object") return { released: false, reason: "no lock to release" }
  if (lock.released) return { released: false, reason: "lock already released" }
  lock.released = true
  let released = false
  let reason = null
  const projectInfo =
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
    reason = `could not release activation lock: ${error?.message ?? error?.code ?? error}`
  }
  if (released) cleanupCreatedDirs(lock.createdDirs ?? [])
  hooks?.afterLockRelease?.({ lock, released, reason })
  return { released, reason }
}

// --- path-chain/target revalidation adapter (SPEC-0183) ---------------------

export class ActivationRevalidationError extends Error {
  constructor(record) {
    super(record.message)
    this.name = "ActivationRevalidationError"
    this.record = record
  }
}

function observeAncestorChain(projectRoot, projectCanonical, relativePath) {
  const dirSegments = dirname(relativePath)
    .split("/")
    .filter((segment) => segment.length > 0 && segment !== ".")
  const ancestors = []
  let current = projectRoot
  for (const segment of dirSegments) {
    current = join(current, segment)
    let stat
    try {
      stat = lstatSync(current)
    } catch (error) {
      if (error?.code === "ENOENT") {
        ancestors.push({ path: current, kind: "missing", realpath: null })
        continue
      }
      ancestors.push({
        path: current,
        kind: "unreadable",
        realpath: null,
        error: String(error?.code ?? error?.message ?? error),
      })
      continue
    }
    if (stat.isSymbolicLink()) {
      ancestors.push({ path: current, kind: "symlink", realpath: null })
      continue
    }
    if (stat.isDirectory()) {
      let real = null
      let error = null
      try {
        real = realpathSync(current)
      } catch (caught) {
        error = String(caught?.code ?? caught?.message ?? caught)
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

function captureExpectedChain(projectInfo, relativePath) {
  return observeAncestorChain(projectInfo.projectRoot, projectInfo.projectCanonical, relativePath)
}

function observePathTarget(absPath) {
  let stat
  try {
    stat = lstatSync(absPath)
  } catch (error) {
    if (error?.code === "ENOENT") return { kind: "absent" }
    return { kind: "unreadable", error: String(error?.code ?? error?.message ?? error) }
  }
  if (stat.isSymbolicLink()) {
    try {
      return { kind: "symlink", target: readlinkSync(absPath) }
    } catch (error) {
      return { kind: "unreadable", error: String(error?.code ?? error?.message ?? error) }
    }
  }
  if (stat.isFile()) return { kind: "file" }
  if (stat.isDirectory()) return { kind: "directory" }
  return { kind: "other" }
}

function chainClassificationFor(projectInfo, target, observedChain, expectedChain) {
  return classifyActivationPathChain({
    target,
    projectCanonical: projectInfo.projectCanonical,
    expectedProjectCanonical: expectedChain?.projectCanonical ?? projectInfo.projectCanonical,
    ancestors: observedChain.ancestors,
    expectedAncestors: expectedChain?.ancestors ?? [],
  })
}

function revalidateChainOnly({ projectInfo, target, expectedChain = null }) {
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

function revalidateOperation(context) {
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

function revalidateStatePathBeforeWrite(projectInfo, relativePath, expectedTarget, expectedChain) {
  return revalidateOperation({
    projectInfo,
    target: relativePath,
    operation: "state-write",
    expectedTarget,
    expectedChain,
  })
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
    journalPath: join(projectRoot, ACTIVATION_JOURNAL_PATH),
  }
}

function readPriorState(projectRoot, projectCanonical) {
  const paths = statePaths(projectRoot)
  const empty = {
    unsafe: null,
    receipt: null,
    backup: null,
    journal: null,
    receiptExists: false,
    backupExists: false,
    journalExists: false,
    stateDirExists: false,
    ...paths,
  }
  const parent = inspectDirectoryChain(projectRoot, projectCanonical, [".peritia"], { create: false })
  if (!parent.ok) return { ...empty, unsafe: parent.reason }
  if (!parent.exists) return empty
  const activation = inspectDirectoryChain(projectRoot, projectCanonical, [".peritia", "activation"], {
    create: false,
  })
  if (!activation.ok) return { ...empty, unsafe: activation.reason }
  if (!activation.exists) return empty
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
      ...empty,
      unsafe: receipt.unsafe,
      receiptExists: receipt.exists,
      stateDirExists: true,
    }
  }
  const backup = readStateFile(paths.backupPath, "activation backup")
  if (backup.unsafe) {
    return {
      ...empty,
      unsafe: backup.unsafe,
      receipt: receipt.value,
      receiptExists: receipt.exists,
      backupExists: backup.exists,
      stateDirExists: true,
    }
  }
  const journal = readStateFile(paths.journalPath, "activation journal")
  if (journal.unsafe) {
    return {
      ...empty,
      unsafe: journal.unsafe,
      receipt: receipt.value,
      backup: backup.value,
      receiptExists: receipt.exists,
      backupExists: backup.exists,
      journalExists: journal.exists,
      stateDirExists: true,
    }
  }
  if (receipt.exists) {
    const parsed = parseActivationReceipt(receipt.value)
    if (!parsed.value) {
      throw new ActivationInputError(
        `malformed activation receipt ${paths.receiptPath}: ${parsed.diagnostics
          .map((item) => `${item.code}: ${item.message}`)
          .join("; ")}`,
      )
    }
  }
  if (backup.exists) {
    const parsed = parseActivationBackup(backup.value)
    if (!parsed.value) {
      throw new ActivationInputError(
        `malformed activation backup ${paths.backupPath}: ${parsed.diagnostics
          .map((item) => `${item.code}: ${item.message}`)
          .join("; ")}`,
      )
    }
  }
  if (journal.exists) {
    const parsed = parseActivationJournal(journal.value)
    if (!parsed.value) {
      throw new ActivationInputError(
        `malformed activation journal ${paths.journalPath}: ${parsed.diagnostics
          .map((item) => `${item.code}: ${item.message}`)
          .join("; ")}`,
      )
    }
  }
  return {
    ...empty,
    unsafe: null,
    receipt: receipt.value,
    backup: backup.value,
    journal: journal.value,
    receiptExists: receipt.exists,
    backupExists: backup.exists,
    journalExists: journal.exists,
    stateDirExists: true,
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

// Durability decision: state files are written to a same-directory exclusive
// temp file, fsynced, closed, atomically renamed over the final path, then the
// parent directory is fsynced. File fsync failures fail closed before any
// target mutation (apply writes the journal and backup before mutating). A
// parent-directory fsync failure is fatal except for documented "unsupported"
// results (EINVAL/ENOTSUP/ENOSYS or a non-POSIX platform), which are reported to
// hooks without claiming power-loss durability. This guards process termination
// and ordered visibility on filesystems that honor fsync/rename; it does not
// claim power-loss durability on filesystems that do not implement directory
// fsync semantics, and no lock/concurrency serialization exists.
function fsyncParentDirectory(dirPath) {
  let fd = null
  try {
    fd = openSync(dirPath, fsConstants.O_RDONLY)
    fsyncSync(fd)
    return { supported: true, error: null }
  } catch (error) {
    const code = error?.code ?? null
    if (
      process.platform === "win32" ||
      code === "EINVAL" ||
      code === "ENOTSUP" ||
      code === "ENOSYS" ||
      code === "EPERM"
    ) {
      return { supported: false, error: String(code ?? error?.message ?? error) }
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

function writeStateFileAtomic(projectRoot, projectCanonical, relativePath, value, hooks, kind) {
  const dirSegments = dirname(relativePath).split("/")
  const dirResult = inspectDirectoryChain(projectRoot, projectCanonical, dirSegments, { create: true })
  if (!dirResult.ok) throw new Error(dirResult.reason)
  const projectInfo = { projectRoot, projectCanonical }
  const finalPath = join(projectRoot, relativePath)
  const expectedChain = captureExpectedChain(projectInfo, relativePath)
  const existing = lstatOrNull(finalPath)
  if (existing) {
    if (existing.isSymbolicLink()) {
      throw new Error(`${finalPath} is a symlink; refusing to replace it`)
    }
    if (!existing.isFile()) throw new Error(`${finalPath} is not a regular file`)
  }
  const expectedTarget = existing ? { kind: "file", unmanaged: true } : { kind: "missing" }
  hooks?.beforeWrite?.({ kind, path: relativePath, value })
  revalidateStatePathBeforeWrite(projectInfo, relativePath, expectedTarget, expectedChain)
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
    fsyncSync(fd)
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
    // Revalidate the exact state path chain/target again immediately before
    // rename: a swapped parent, symlink escape or appeared/changed target
    // fails closed and only this call's temp file is removed.
    revalidateStatePathBeforeWrite(projectInfo, relativePath, expectedTarget, expectedChain)
  } catch (error) {
    try {
      const tempStat = lstatOrNull(tempPath)
      if (tempStat && (tempStat.isSymbolicLink() || tempStat.isFile())) unlinkSync(tempPath)
    } catch {}
    throw error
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

function dedupeStrings(items) {
  const result = []
  for (const item of items) {
    if (typeof item === "string" && item.length > 0 && !result.includes(item)) result.push(item)
  }
  return result
}

function observeJournalTargets(projectRoot, projectCanonical, journal) {
  const observations = {}
  for (const operation of journal.operations) {
    observations[operation.target] = observeRecoveryTarget(
      projectRoot,
      projectCanonical,
      operation.target,
    )
  }
  return observations
}

function journalRollbackOperations(journal) {
  return journal.operations.map((operation) => ({
    target: operation.target,
    host: operation.host,
    skillId: operation.skillId,
    action: operation.action,
    source: operation.source,
    outcome: operation.action === "create-link" ? "removed" : "restored",
  }))
}

function journalRecoveryVerified(projectRoot, projectCanonical, journal, errors = []) {
  return reconcileActivationJournal({
    journal,
    observations: observeJournalTargets(projectRoot, projectCanonical, journal),
    errors,
  })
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
  journalDigest = null,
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
    journalPath: ACTIVATION_JOURNAL_PATH,
    backupDigest: receipt?.backupDigest ?? backupDigest ?? null,
    receiptDigest: receipt?.digest ?? null,
    journalDigest,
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
  journalDigest = null,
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
    journalPath: ACTIVATION_JOURNAL_PATH,
    backupDigest: receipt?.backupDigest ?? backup?.digest ?? null,
    receiptDigest: receipt?.digest ?? null,
    journalDigest,
    postimageDigest: receipt?.postimageDigest ?? null,
    rollbackPostimageDigest: receipt?.rollback?.postimageDigest ?? null,
    operations: ops,
    summary: receipt?.summary ?? null,
    diagnostics: sortDiagnostics(diagnostics),
    ...(recovery ? { recovery } : {}),
    message,
  }
}

function atomicSymlinkWrite(targetAbs, linkTarget, options = {}) {
  const { validateBeforeRename = null, hooks = null, targetRel = null } = options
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
    hooks?.beforeRename?.({ target: targetRel, targetAbs, tempPath })
    // Revalidate immediately before rename: a swapped parent, symlink escape
    // or drifted target fails closed and only this call's temp symlink is
    // removed. Rename itself remains unconditional (documented residual TOCTOU
    // limit for a hostile same-user process racing this final instant).
    if (typeof validateBeforeRename === "function") validateBeforeRename()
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

function compensateAppliedEntry(entry, projectInfo, hooks) {
  const targetAbs = join(projectInfo.projectRoot, entry.target)
  const expectedChain = captureExpectedChain(projectInfo, entry.target)
  hooks?.beforeCompensation?.({ action: entry.action, target: entry.target })
  revalidateChainOnly({ projectInfo, target: entry.target, expectedChain })
  const observed = observePathTarget(targetAbs)
  if (entry.action === "create-link") {
    if (observed.kind !== "symlink" || observed.target !== entry.source) return
    revalidateOperation({
      projectInfo,
      target: entry.target,
      operation: "compensation",
      expectedTarget: { kind: "symlink", target: entry.source },
      expectedChain,
    })
    const stat = lstatOrNull(targetAbs)
    if (!stat || !stat.isSymbolicLink()) return
    if (readlinkSync(targetAbs) !== entry.source) return
    unlinkSync(targetAbs)
    return
  }
  if (
    !entry.preimage ||
    entry.preimage.kind !== "symlink" ||
    typeof entry.preimage.target !== "string"
  ) {
    throw new Error(`target ${entry.target} has no restorable symlink preimage`)
  }
  if (observed.kind !== "symlink") return
  if (observed.target === entry.preimage.target) return
  if (observed.target !== entry.source) return
  revalidateOperation({
    projectInfo,
    target: entry.target,
    operation: "compensation",
    expectedTarget: { kind: "symlink", target: entry.source },
    expectedChain,
  })
  atomicSymlinkWrite(targetAbs, entry.preimage.target, {
    hooks,
    targetRel: entry.target,
    validateBeforeRename: () =>
      revalidateOperation({
        projectInfo,
        target: entry.target,
        operation: "compensation",
        expectedTarget: { kind: "symlink", target: entry.source },
        expectedChain,
      }),
  })
}

function compensateRollbackEntry(entry, projectInfo, hooks) {
  const expectedChain = captureExpectedChain(projectInfo, entry.target)
  hooks?.beforeCompensation?.({ action: entry.action, target: entry.target })
  const targetAbs = join(projectInfo.projectRoot, entry.target)
  revalidateChainOnly({ projectInfo, target: entry.target, expectedChain })
  const observed = observePathTarget(targetAbs)
  if (entry.action === "create-link") {
    if (observed.kind !== "absent") return
    revalidateOperation({
      projectInfo,
      target: entry.target,
      operation: "compensation",
      expectedTarget: { kind: "absent" },
      expectedChain,
    })
    atomicSymlinkWrite(targetAbs, entry.source, {
      hooks,
      targetRel: entry.target,
      validateBeforeRename: () =>
        revalidateOperation({
          projectInfo,
          target: entry.target,
          operation: "compensation",
          expectedTarget: { kind: "absent" },
          expectedChain,
        }),
    })
    return
  }
  if (
    !entry.preimage ||
    entry.preimage.kind !== "symlink" ||
    typeof entry.preimage.target !== "string"
  ) {
    throw new Error(`target ${entry.target} has no restorable rollback preimage`)
  }
  if (observed.kind !== "symlink") return
  if (observed.target === entry.source) return
  if (observed.target !== entry.preimage.target) return
  revalidateOperation({
    projectInfo,
    target: entry.target,
    operation: "compensation",
    expectedTarget: { kind: "symlink", target: entry.preimage.target },
    expectedChain,
  })
  atomicSymlinkWrite(targetAbs, entry.source, {
    hooks,
    targetRel: entry.target,
    validateBeforeRename: () =>
      revalidateOperation({
        projectInfo,
        target: entry.target,
        operation: "compensation",
        expectedTarget: { kind: "symlink", target: entry.preimage.target },
        expectedChain,
      }),
  })
}

function addRevalidationDiagnostic(diagnostics, error) {
  if (!(error instanceof ActivationRevalidationError)) return
  const record = error.record
  diagnostics.push(
    diagnostic(
      "revalidation-failed",
      `revalidation failed (${record.kind}) for ${record.target}: expected=${JSON.stringify(
        record.expected,
      )} observed=${JSON.stringify(record.observed)} affected-targets=${
        record.affectedTargets.join(", ") || "(none)"
      }; recovery-required: ${record.nextSteps.join(" ")}`,
      record.target,
    ),
  )
}

export async function runActivationApply(options, { hooks } = {}) {
  resolveCreatedAt(options.createdAt)
  const projectInfo = resolveProject(options.project)
  const profilePath = resolve(options.profile ?? join(projectInfo.projectRoot, PROFILE_PATH))
  const lockResult = acquireActivationLock(projectInfo, { hooks })
  if (!lockResult.ok) {
    return buildApplyResult({
      status: "refused",
      projectRoot: projectInfo.projectRoot,
      profilePath,
      requestedPlanDigest: options.planDigest ?? null,
      yes: options.yes,
      decision: null,
      diagnostics: lockResult.diagnostics,
      message: lockResult.message,
    })
  }
  try {
    return await runActivationApplyLocked(options, { hooks })
  } finally {
    releaseActivationLock(lockResult.lock, { hooks })
  }
}

async function runActivationApplyLocked(options, { hooks } = {}) {
  const createdAt = resolveCreatedAt(options.createdAt)
  const observation = readActivationObservation(options)
  const { projectRoot, projectCanonical, profilePath, priorState } = observation
  const projectInfo = { projectRoot, projectCanonical }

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

  const parsedPriorReceipt =
    priorState.receipt !== null && priorState.receipt !== undefined
      ? parseActivationReceipt(priorState.receipt).value
      : null
  const parsedPriorBackup =
    priorState.backup !== null && priorState.backup !== undefined
      ? parseActivationBackup(priorState.backup).value
      : null
  const parsedJournal =
    priorState.journal !== null && priorState.journal !== undefined
      ? parseActivationJournal(priorState.journal).value
      : null
  if (parsedJournal) {
    const assessment = assessActivationJournal(parsedJournal, parsedPriorReceipt, parsedPriorBackup)
    if (assessment.incomplete || assessment.recoveryRequired) {
      const reconciliation = reconcileActivationJournal({
        journal: parsedJournal,
        observations: observeJournalTargets(projectRoot, projectCanonical, parsedJournal),
        errors: [assessment.reason],
      })
      return buildApplyResult({
        status: "refused",
        projectRoot,
        profilePath,
        requestedPlanDigest: options.planDigest ?? null,
        yes: options.yes,
        decision: null,
        journalDigest: parsedJournal.digest,
        diagnostics: [
          diagnostic(
            "journal-incomplete",
            `incomplete activation transaction journal ${ACTIVATION_JOURNAL_PATH}: ${assessment.reason}`,
            ACTIVATION_JOURNAL_PATH,
          ),
          diagnostic(
            "recovery-required",
            "recovery-required: run peritia activation rollback to reconcile the interrupted transaction; no new mutation or automatic retry was attempted",
            ACTIVATION_JOURNAL_PATH,
          ),
        ],
        recovery: reconciliation,
        message: `refused: incomplete activation transaction journal (${assessment.reason}); recovery-required; run peritia activation rollback --project ${projectRoot}; no files were changed`,
      })
    }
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
  let journalWritten = false
  let journal = null
  let journalDigest = null
  let phase = "setup"
  try {
    ensureStateDirectory(projectRoot, projectCanonical, hooks)
    phase = "journal"
    journal = buildActivationJournal({
      createdAt,
      receipt: transaction.receipt,
      backup: transaction.backup,
      phase: "prepared",
      previous: { receipt: parsedPriorReceipt, backup: parsedPriorBackup },
    })
    writeStateFileAtomic(
      projectRoot,
      projectCanonical,
      ACTIVATION_JOURNAL_PATH,
      journal,
      hooks,
      "journal",
    )
    journalWritten = true
    journalDigest = journal.digest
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
    phase = "journal-progress"
    journal = withActivationJournalPhase(journal, "mutating")
    writeStateFileAtomic(
      projectRoot,
      projectCanonical,
      ACTIVATION_JOURNAL_PATH,
      journal,
      hooks,
      "journal",
    )
    journalDigest = journal.digest

    phase = "operations"
    for (let index = 0; index < touched.length; index += 1) {
      const entry = touched[index]
      const definition = HOST_DEFINITIONS.find((item) => item.host === entry.host)
      if (!definition) throw new Error(`missing host definition for ${entry.host}`)
      const rootChain = inspectDirectoryChain(
        projectRoot,
        projectCanonical,
        definition.root.split("/"),
        { create: true },
      )
      if (!rootChain.ok) throw new Error(rootChain.reason)
      const expectedChain = captureExpectedChain(projectInfo, entry.target)
      if (hooks?.beforeOperation) hooks.beforeOperation({ index, operation: entry })
      const targetAbs = join(projectRoot, entry.target)
      if (entry.action === "create-link") {
        revalidateOperation({
          projectInfo,
          target: entry.target,
          operation: "create-link",
          expectedTarget: { kind: "absent" },
          expectedChain,
        })
        hooks?.beforeExclusiveCreate?.({ target: entry.target })
        try {
          // No-clobber create: exclusive symlink creation fails EEXIST rather
          // than replacing a target that appeared after revalidation.
          symlinkSync(entry.source, targetAbs)
        } catch (error) {
          if (error?.code === "EEXIST") {
            revalidateOperation({
              projectInfo,
              target: entry.target,
              operation: "create-link",
              expectedTarget: { kind: "absent" },
              expectedChain,
            })
            throw new Error(
              `target ${entry.target} appeared before exclusive create; refusing to overwrite`,
            )
          }
          throw error
        }
      } else {
        if (entry.preimage.kind !== "symlink" || entry.preimage.target === null) {
          throw new Error(`target ${entry.target} has no restorable symlink preimage; refusing to replace`)
        }
        revalidateOperation({
          projectInfo,
          target: entry.target,
          operation: "replace-managed",
          expectedTarget: { kind: "symlink", target: entry.preimage.target },
          expectedChain,
        })
        atomicSymlinkWrite(targetAbs, entry.source, {
          hooks,
          targetRel: entry.target,
          validateBeforeRename: () =>
            revalidateOperation({
              projectInfo,
              target: entry.target,
              operation: "replace-managed",
              expectedTarget: { kind: "symlink", target: entry.preimage.target },
              expectedChain,
            }),
        })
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
    if (journalWritten && journal) {
      try {
        const appliedJournal = withActivationJournalPhase(journal, "applied", {
          receipt: null,
          backup: null,
        })
        writeStateFileAtomic(
          projectRoot,
          projectCanonical,
          ACTIVATION_JOURNAL_PATH,
          appliedJournal,
          hooks,
          "journal",
        )
        journalDigest = appliedJournal.digest
      } catch (journalError) {
        decision.diagnostics.push({
          code: "journal-finalize-failed",
          severity: "warning",
          message: `could not finalize activation journal after receipt: ${
            journalError?.message ?? journalError
          }`,
          subject: ACTIVATION_JOURNAL_PATH,
        })
      }
    }

    return buildApplyResult({
      status: "applied",
      projectRoot,
      profilePath: loaded.profilePath,
      requestedPlanDigest: options.planDigest ?? null,
      yes: options.yes,
      decision,
      receipt: transaction.receipt,
      backupDigest: transaction.backup.digest,
      journalDigest,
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
          compensateAppliedEntry(entry, projectInfo, hooks)
        } catch (compensationError) {
          compensationErrors.set(entry.target, String(compensationError?.message ?? compensationError))
        }
      }
    }
    const recovery = classifyActivationRecovery({
      expectedState: "preimage",
      targets: touched.map((entry) => ({
        target: entry.target,
        expected: recoveryExpectedFromPreimage(entry.preimage),
        observed: observeRecoveryTarget(projectRoot, projectCanonical, entry.target),
        error: compensationErrors.get(entry.target) ?? null,
      })),
      errors: dedupeStrings([originalError, ...compensationErrors.values()]),
    })
    const message =
      applied.length > 0
        ? `apply failed; ${recovery.message}: ${originalError}`
        : `apply failed before any target mutation; ${recovery.message}: ${originalError}`
    const diagnostics = [diagnostic("apply-failed", message, null)]
    addRevalidationDiagnostic(diagnostics, error)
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
    let priorRestored = false
    const canRestorePrior =
      recovery.outcome === "verified" && parsedPriorReceipt !== null && parsedPriorBackup !== null
    if (canRestorePrior) {
      try {
        writeStateFileAtomic(
          projectRoot,
          projectCanonical,
          ACTIVATION_BACKUP_PATH,
          parsedPriorBackup,
          hooks,
          "backup",
        )
        writeStateFileAtomic(
          projectRoot,
          projectCanonical,
          ACTIVATION_RECEIPT_PATH,
          parsedPriorReceipt,
          hooks,
          "receipt",
        )
        priorRestored = true
        failureReceipt = parsedPriorReceipt
      } catch (priorError) {
        diagnostics.push(
          diagnostic(
            "prior-state-restore-failed",
            `could not restore prior activation backup/receipt: ${priorError?.message ?? priorError}`,
            ACTIVATION_JOURNAL_PATH,
          ),
        )
      }
    }
    if (!priorRestored) {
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
    }
    if (journalWritten && journal) {
      try {
        const failedJournal = withActivationJournalPhase(journal, "failed")
        writeStateFileAtomic(
          projectRoot,
          projectCanonical,
          ACTIVATION_JOURNAL_PATH,
          failedJournal,
          hooks,
          "journal",
        )
        journalDigest = failedJournal.digest
      } catch (journalError) {
        diagnostics.push({
          code: "journal-finalize-failed",
          severity: "warning",
          message: `could not finalize failed activation journal: ${
            journalError?.message ?? journalError
          }`,
          subject: ACTIVATION_JOURNAL_PATH,
        })
      }
    }
    if (priorRestored) {
      diagnostics.push({
        code: "prior-state-restored",
        severity: "info",
        message: "restored prior applied activation backup/receipt; prior rollback ownership is preserved",
        subject: ACTIVATION_JOURNAL_PATH,
      })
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
      journalDigest,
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

function syntheticPostimageObservation(backup) {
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
  return { targets }
}

function safetyDiagnosticsForEntries(projectRoot, projectCanonical, entries) {
  const diagnostics = []
  for (const entry of entries) {
    if (!isSafeNativeTarget(entry.target, entry.host, entry.skillId)) {
      diagnostics.push(
        diagnostic(
          "target-unsafe",
          `target ${entry.target} is not an exact project-local native host root path`,
          entry.target,
        ),
      )
      continue
    }
    if (
      entry.action === "replace-managed" &&
      (entry.preimage.kind !== "symlink" || typeof entry.preimage.target !== "string")
    ) {
      diagnostics.push(
        diagnostic(
          "preimage-invalid",
          `replace-managed preimage for ${entry.target} is not restorable`,
          entry.target,
        ),
      )
    }
    const definition = HOST_DEFINITIONS.find((item) => item.host === entry.host)
    if (!definition) {
      diagnostics.push(
        diagnostic("host-root-unsafe", `missing host definition for ${entry.host}`, entry.target),
      )
      continue
    }
    const chain = inspectDirectoryChain(
      projectRoot,
      projectCanonical,
      definition.root.split("/"),
      { create: false },
    )
    if (!chain.ok) {
      diagnostics.push(diagnostic("host-root-unsafe", chain.reason, definition.root))
    }
  }
  return diagnostics
}

async function recoverInterruptedJournal(options, context) {
  const {
    projectRoot,
    projectCanonical,
    profilePath,
    createdAt,
    hooks,
    journal,
    assessment,
    receipt,
    backup,
  } = context
  const projectInfo = { projectRoot, projectCanonical }
  const observations = observeJournalTargets(projectRoot, projectCanonical, journal)
  const reconciliation = reconcileActivationJournal({
    journal,
    observations,
    errors: [assessment.reason],
  })

  // Normal rollback interrupted after mutation started. A matching applied
  // receipt/backup describes the applied transaction; restore only targets
  // observed at the applied postimage and finish the rolled_back receipt.
  if (
    journal.phase === "rolling-back" &&
    receipt &&
    receipt.status === "applied" &&
    backup &&
    receipt.backupDigest === backup.digest &&
    receipt.planDigest === journal.planDigest
  ) {
    if (reconciliation.decision === "recovery-required") {
      return buildRollbackResult({
        status: "refused",
        projectRoot,
        profile: profilePath,
        receipt,
        backup,
        journalDigest: journal.digest,
        diagnostics: [
          diagnostic(
            "journal-incomplete",
            `interrupted rollback journal ${ACTIVATION_JOURNAL_PATH}: ${assessment.reason}`,
            ACTIVATION_JOURNAL_PATH,
          ),
          diagnostic("recovery-required", reconciliation.message, ACTIVATION_JOURNAL_PATH),
        ],
        recovery: reconciliation,
        message: `refused: ${reconciliation.message}; no files were changed; inspect affected targets and restore manually`,
      })
    }
    const synthetic = planActivationRollback({
      receipt,
      backup,
      observed: syntheticPostimageObservation(backup),
      createdAt,
    })
    if (synthetic.decision !== "rollback") {
      return buildRollbackResult({
        status: "refused",
        projectRoot,
        profile: profilePath,
        receipt,
        backup,
        journalDigest: journal.digest,
        diagnostics: synthetic.diagnostics,
        recovery: reconciliation,
        message: "refused: interrupted rollback receipt/backup validation failed; no files were changed",
      })
    }
    const preflight = safetyDiagnosticsForEntries(
      projectRoot,
      projectCanonical,
      backup.targets,
    )
    if (preflight.length > 0) {
      return buildRollbackResult({
        status: "refused",
        projectRoot,
        profile: profilePath,
        receipt,
        backup,
        journalDigest: journal.digest,
        diagnostics: preflight,
        recovery: reconciliation,
        message: "refused: path or postimage safety check failed; no files were changed",
      })
    }
    const stateByTarget = new Map(reconciliation.targets.map((item) => [item.target, item.state]))
    const completed = []
    let phase = "operations"
    let journalDigest = journal.digest
    try {
      for (let index = 0; index < backup.targets.length; index += 1) {
        const entry = backup.targets[index]
        const expectedChain = captureExpectedChain(projectInfo, entry.target)
        if (hooks?.beforeOperation) hooks.beforeOperation({ index, operation: entry })
        if (stateByTarget.get(entry.target) === "postimage") {
          const targetAbs = join(projectRoot, entry.target)
          if (entry.action === "create-link") {
            revalidateOperation({
              projectInfo,
              target: entry.target,
              operation: "remove-link",
              expectedTarget: { kind: "symlink", target: entry.source },
              expectedChain,
            })
            hooks?.beforeUnlink?.({ target: entry.target })
            revalidateOperation({
              projectInfo,
              target: entry.target,
              operation: "remove-link",
              expectedTarget: { kind: "symlink", target: entry.source },
              expectedChain,
            })
            unlinkSync(targetAbs)
          } else {
            if (entry.preimage.kind !== "symlink" || entry.preimage.target === null) {
              throw new Error(`target ${entry.target} has no restorable symlink preimage`)
            }
            revalidateOperation({
              projectInfo,
              target: entry.target,
              operation: "restore-link",
              expectedTarget: { kind: "symlink", target: entry.source },
              expectedChain,
            })
            atomicSymlinkWrite(targetAbs, entry.preimage.target, {
              hooks,
              targetRel: entry.target,
              validateBeforeRename: () =>
                revalidateOperation({
                  projectInfo,
                  target: entry.target,
                  operation: "restore-link",
                  expectedTarget: { kind: "symlink", target: entry.source },
                  expectedChain,
                }),
            })
          }
          completed.push({
            action: entry.action,
            target: entry.target,
            targetAbs,
            source: entry.source,
            preimage: entry.preimage,
          })
        }
        if (hooks?.afterOperation) hooks.afterOperation({ index, operation: entry })
      }
      phase = "receipt"
      writeStateFileAtomic(
        projectRoot,
        projectCanonical,
        ACTIVATION_RECEIPT_PATH,
        synthetic.updatedReceipt,
        hooks,
        "receipt",
      )
      const warnings = []
      try {
        const finalized = withActivationJournalPhase(journal, "rolled-back", {
          receipt: null,
          backup: null,
        })
        writeStateFileAtomic(
          projectRoot,
          projectCanonical,
          ACTIVATION_JOURNAL_PATH,
          finalized,
          hooks,
          "journal",
        )
        journalDigest = finalized.digest
      } catch (journalError) {
        warnings.push({
          code: "journal-finalize-failed",
          severity: "warning",
          message: `could not finalize activation journal after rollback recovery: ${
            journalError?.message ?? journalError
          }`,
          subject: ACTIVATION_JOURNAL_PATH,
        })
      }
      const verifiedRecovery = journalRecoveryVerified(projectRoot, projectCanonical, journal, [])
      return buildRollbackResult({
        status: "rolled_back",
        projectRoot,
        profile: profilePath,
        receipt: synthetic.updatedReceipt,
        backup,
        journalDigest,
        operations: synthetic.operations,
        diagnostics: warnings,
        recovery: verifiedRecovery,
        message: `recovered interrupted rollback; ${verifiedRecovery.message}`,
      })
    } catch (error) {
      const originalError = String(error?.message ?? error)
      const compensationErrors = new Map()
      for (let index = completed.length - 1; index >= 0; index -= 1) {
        const entry = completed[index]
        try {
          compensateRollbackEntry(entry, projectInfo, hooks)
        } catch (compensationError) {
          compensationErrors.set(
            entry.target,
            String(compensationError?.message ?? compensationError),
          )
        }
      }
      const recovery = classifyActivationRecovery({
        expectedState: "applied-postimage",
        targets: backup.targets.map((entry) => ({
          target: entry.target,
          expected: { kind: "symlink", target: entry.source },
          observed: observeRecoveryTarget(projectRoot, projectCanonical, entry.target),
          error: compensationErrors.get(entry.target) ?? null,
        })),
        errors: dedupeStrings([originalError, ...compensationErrors.values()]),
      })
      const message = `rollback recovery failed; ${recovery.message}: ${originalError}`
      const diagnostics = [diagnostic("rollback-failed", message, null)]
      addRevalidationDiagnostic(diagnostics, error)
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
        receipt,
        backup,
        journalDigest,
        diagnostics,
        recovery,
        message,
      })
    }
  }

  // Interrupted apply (or applied journal without a matching receipt): restore
  // only targets observed at the applied postimage to the recorded preimage.
  if (reconciliation.decision === "recovery-required") {
    return buildRollbackResult({
      status: "refused",
      projectRoot,
      profile: profilePath,
      receipt: receipt ?? null,
      backup: backup ?? null,
      journalDigest: journal.digest,
      diagnostics: [
        diagnostic(
          "journal-incomplete",
          `incomplete activation journal ${ACTIVATION_JOURNAL_PATH}: ${assessment.reason}`,
          ACTIVATION_JOURNAL_PATH,
        ),
        diagnostic("recovery-required", reconciliation.message, ACTIVATION_JOURNAL_PATH),
      ],
      recovery: reconciliation,
      message: `refused: ${reconciliation.message}; no files were changed; inspect affected targets and restore manually`,
    })
  }
  const preflight = safetyDiagnosticsForEntries(projectRoot, projectCanonical, journal.operations)
  if (preflight.length > 0) {
    return buildRollbackResult({
      status: "refused",
      projectRoot,
      profile: profilePath,
      receipt: receipt ?? null,
      backup: backup ?? null,
      journalDigest: journal.digest,
      diagnostics: preflight,
      recovery: reconciliation,
      message: "refused: journal target or preimage safety check failed; no files were changed",
    })
  }
  const stateByTarget = new Map(reconciliation.targets.map((item) => [item.target, item.state]))
  const completed = []
  let phase = "operations"
  let journalDigest = journal.digest
  try {
    for (let index = 0; index < journal.operations.length; index += 1) {
      const operation = journal.operations[index]
      const hookOperation = {
        action: operation.action,
        target: operation.target,
        host: operation.host,
        skillId: operation.skillId,
        source: operation.source,
        preimage: operation.preimage,
      }
      const expectedChain = captureExpectedChain(projectInfo, operation.target)
      if (hooks?.beforeOperation) hooks.beforeOperation({ index, operation: hookOperation })
      if (stateByTarget.get(operation.target) === "postimage") {
        const targetAbs = join(projectRoot, operation.target)
        if (operation.action === "create-link") {
          revalidateOperation({
            projectInfo,
            target: operation.target,
            operation: "remove-link",
            expectedTarget: { kind: "symlink", target: operation.source },
            expectedChain,
          })
          hooks?.beforeUnlink?.({ target: operation.target })
          revalidateOperation({
            projectInfo,
            target: operation.target,
            operation: "remove-link",
            expectedTarget: { kind: "symlink", target: operation.source },
            expectedChain,
          })
          unlinkSync(targetAbs)
        } else {
          if (operation.preimage.kind !== "symlink" || operation.preimage.target === null) {
            throw new Error(`target ${operation.target} has no restorable symlink preimage`)
          }
          revalidateOperation({
            projectInfo,
            target: operation.target,
            operation: "restore-link",
            expectedTarget: { kind: "symlink", target: operation.source },
            expectedChain,
          })
          atomicSymlinkWrite(targetAbs, operation.preimage.target, {
            hooks,
            targetRel: operation.target,
            validateBeforeRename: () =>
              revalidateOperation({
                projectInfo,
                target: operation.target,
                operation: "restore-link",
                expectedTarget: { kind: "symlink", target: operation.source },
                expectedChain,
              }),
          })
        }
        completed.push({
          action: operation.action,
          target: operation.target,
          targetAbs,
          source: operation.source,
          preimage: operation.preimage,
        })
      }
      if (hooks?.afterOperation) hooks.afterOperation({ index, operation: hookOperation })
    }
    phase = "receipt"
    const previous = journal.previous
    if (previous.backup) {
      writeStateFileAtomic(
        projectRoot,
        projectCanonical,
        ACTIVATION_BACKUP_PATH,
        previous.backup,
        hooks,
        "backup",
      )
    }
    if (previous.receipt) {
      writeStateFileAtomic(
        projectRoot,
        projectCanonical,
        ACTIVATION_RECEIPT_PATH,
        previous.receipt,
        hooks,
        "receipt",
      )
    }
    const warnings = []
    try {
      const finalized = withActivationJournalPhase(journal, "rolled-back", {
        receipt: null,
        backup: null,
      })
      writeStateFileAtomic(
        projectRoot,
        projectCanonical,
        ACTIVATION_JOURNAL_PATH,
        finalized,
        hooks,
        "journal",
      )
      journalDigest = finalized.digest
    } catch (journalError) {
      warnings.push({
        code: "journal-finalize-failed",
        severity: "warning",
        message: `could not finalize activation journal after recovery: ${
          journalError?.message ?? journalError
        }`,
        subject: ACTIVATION_JOURNAL_PATH,
      })
    }
    if (previous.receipt && previous.receipt.status === "applied" && previous.backup) {
      // The latest applied receipt was restored; rollback owns it, so continue
      // until the applied transaction is also rolled back (repeated invocation
      // is then an idempotent no-op). Continue inside the already-held lock.
      return await runActivationRollbackLocked(options, { hooks })
    }
    const verifiedRecovery = journalRecoveryVerified(projectRoot, projectCanonical, journal, [])
    return buildRollbackResult({
      status: completed.length > 0 ? "rolled_back" : "noop",
      projectRoot,
      profile: profilePath,
      receipt: previous.receipt,
      backup: previous.backup,
      journalDigest,
      operations: journalRollbackOperations(journal),
      diagnostics: warnings,
      recovery: verifiedRecovery,
      message:
        completed.length > 0
          ? `recovered interrupted activation transaction; ${verifiedRecovery.message}`
          : `recovered interrupted activation transaction; ${verifiedRecovery.message}; no target changes were needed`,
    })
  } catch (error) {
    const originalError = String(error?.message ?? error)
    const compensationErrors = new Map()
    for (let index = completed.length - 1; index >= 0; index -= 1) {
      const entry = completed[index]
      try {
        compensateRollbackEntry(entry, projectInfo, hooks)
      } catch (compensationError) {
        compensationErrors.set(
          entry.target,
          String(compensationError?.message ?? compensationError),
        )
      }
    }
    const recovery = classifyActivationRecovery({
      expectedState: "applied-postimage",
      targets: journal.operations.map((operation) => ({
        target: operation.target,
        expected: { kind: "symlink", target: operation.source },
        observed: observeRecoveryTarget(projectRoot, projectCanonical, operation.target),
        error: compensationErrors.get(operation.target) ?? null,
      })),
      errors: dedupeStrings([originalError, ...compensationErrors.values()]),
    })
    const message = `rollback recovery failed; ${recovery.message}: ${originalError}`
    const diagnostics = [diagnostic("rollback-failed", message, null)]
    addRevalidationDiagnostic(diagnostics, error)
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
      receipt: receipt ?? null,
      backup: backup ?? null,
      journalDigest,
      diagnostics,
      recovery,
      message,
    })
  }
}

export async function runActivationRollback(options, { hooks } = {}) {
  resolveCreatedAt(options.createdAt)
  const projectInfo = resolveProject(options.project)
  const profilePath = resolve(options.profile ?? join(projectInfo.projectRoot, PROFILE_PATH))
  const lockResult = acquireActivationLock(projectInfo, { hooks })
  if (!lockResult.ok) {
    return buildRollbackResult({
      status: "refused",
      projectRoot: projectInfo.projectRoot,
      profile: profilePath,
      diagnostics: lockResult.diagnostics,
      message: lockResult.message,
    })
  }
  try {
    return await runActivationRollbackLocked(options, { hooks })
  } finally {
    releaseActivationLock(lockResult.lock, { hooks })
  }
}

async function runActivationRollbackLocked(options, { hooks } = {}) {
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
  const parsedPriorReceipt =
    priorState.receipt !== null && priorState.receipt !== undefined
      ? parseActivationReceipt(priorState.receipt).value
      : null
  const parsedPriorBackup =
    priorState.backup !== null && priorState.backup !== undefined
      ? parseActivationBackup(priorState.backup).value
      : null
  const parsedJournal =
    priorState.journal !== null && priorState.journal !== undefined
      ? parseActivationJournal(priorState.journal).value
      : null
  if (parsedJournal) {
    const assessment = assessActivationJournal(parsedJournal, parsedPriorReceipt, parsedPriorBackup)
    if (assessment.incomplete || assessment.recoveryRequired) {
      return await recoverInterruptedJournal(options, {
        projectRoot,
        projectCanonical,
        profilePath,
        createdAt,
        hooks,
        journal: parsedJournal,
        assessment,
        receipt: parsedPriorReceipt,
        backup: parsedPriorBackup,
      })
    }
  }
  if (!priorState.receiptExists || priorState.receipt === null) {
    if (parsedJournal && parsedJournal.phase === "rolled-back") {
      const observations = observeJournalTargets(projectRoot, projectCanonical, parsedJournal)
      const reconciliation = reconcileActivationJournal({
        journal: parsedJournal,
        observations,
      })
      if (reconciliation.decision === "recovery-required" || reconciliation.decision === "restore") {
        return buildRollbackResult({
          status: "refused",
          projectRoot,
          profile: profilePath,
          backup: parsedPriorBackup,
          journalDigest: parsedJournal.digest,
          diagnostics: [
            diagnostic("rollback-drift", reconciliation.message, ACTIVATION_JOURNAL_PATH),
          ],
          recovery: reconciliation,
          message:
            "refused: rolled-back activation journal targets drifted from the restored preimage; no files were changed",
        })
      }
      return buildRollbackResult({
        status: "noop",
        projectRoot,
        profile: profilePath,
        backup: parsedPriorBackup,
        journalDigest: parsedJournal.digest,
        diagnostics: [],
        recovery: reconciliation,
        message: `already recovered interrupted activation transaction; ${reconciliation.message}; no changes`,
      })
    }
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
  let rollbackJournal = null
  let journalDigest = null
  let phase = "journal"
  try {
    rollbackJournal = buildActivationJournal({
      createdAt,
      receipt: decision.existingReceipt,
      backup,
      phase: "rolling-back",
      previous: { receipt: null, backup: null },
    })
    writeStateFileAtomic(
      projectRoot,
      projectCanonical,
      ACTIVATION_JOURNAL_PATH,
      rollbackJournal,
      hooks,
      "journal",
    )
    journalDigest = rollbackJournal.digest
    phase = "operations"
    for (let index = 0; index < backupTargets.length; index += 1) {
      const entry = backupTargets[index]
      const expectedChain = captureExpectedChain(projectInfo, entry.target)
      if (hooks?.beforeOperation) hooks.beforeOperation({ index, operation: entry })
      const targetAbs = join(projectRoot, entry.target)
      if (entry.action === "create-link") {
        revalidateOperation({
          projectInfo,
          target: entry.target,
          operation: "remove-link",
          expectedTarget: { kind: "symlink", target: entry.source },
          expectedChain,
        })
        hooks?.beforeUnlink?.({ target: entry.target })
        revalidateOperation({
          projectInfo,
          target: entry.target,
          operation: "remove-link",
          expectedTarget: { kind: "symlink", target: entry.source },
          expectedChain,
        })
        unlinkSync(targetAbs)
      } else {
        if (entry.preimage.kind !== "symlink" || entry.preimage.target === null) {
          throw new Error(`target ${entry.target} has no restorable symlink preimage`)
        }
        revalidateOperation({
          projectInfo,
          target: entry.target,
          operation: "restore-link",
          expectedTarget: { kind: "symlink", target: entry.source },
          expectedChain,
        })
        atomicSymlinkWrite(targetAbs, entry.preimage.target, {
          hooks,
          targetRel: entry.target,
          validateBeforeRename: () =>
            revalidateOperation({
              projectInfo,
              target: entry.target,
              operation: "restore-link",
              expectedTarget: { kind: "symlink", target: entry.source },
              expectedChain,
            }),
        })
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
    const warnings = []
    if (rollbackJournal) {
      try {
        const finalized = withActivationJournalPhase(rollbackJournal, "rolled-back", {
          receipt: null,
          backup: null,
        })
        writeStateFileAtomic(
          projectRoot,
          projectCanonical,
          ACTIVATION_JOURNAL_PATH,
          finalized,
          hooks,
          "journal",
        )
        journalDigest = finalized.digest
      } catch (journalError) {
        warnings.push({
          code: "journal-finalize-failed",
          severity: "warning",
          message: `could not finalize activation journal after rollback: ${
            journalError?.message ?? journalError
          }`,
          subject: ACTIVATION_JOURNAL_PATH,
        })
      }
    }

    return buildRollbackResult({
      status: "rolled_back",
      projectRoot,
      profile: profilePath,
      receipt: decision.updatedReceipt,
      backup,
      journalDigest,
      operations: decision.operations,
      diagnostics: warnings,
      message: `rolled back ${decision.operations.length} applied managed target(s)`,
    })
  } catch (error) {
    const originalError = String(error?.message ?? error)
    const compensationErrors = new Map()
    if (completed.length > 0) {
      for (let index = completed.length - 1; index >= 0; index -= 1) {
        const entry = completed[index]
        try {
          compensateRollbackEntry(entry, projectInfo, hooks)
        } catch (compensationError) {
          compensationErrors.set(
            entry.target,
            String(compensationError?.message ?? compensationError),
          )
        }
      }
    }
    const recovery = classifyActivationRecovery({
      expectedState: "applied-postimage",
      targets: backupTargets.map((entry) => ({
        target: entry.target,
        expected: { kind: "symlink", target: entry.source },
        observed: observeRecoveryTarget(projectRoot, projectCanonical, entry.target),
        error: compensationErrors.get(entry.target) ?? null,
      })),
      errors: dedupeStrings([originalError, ...compensationErrors.values()]),
    })
    const message =
      completed.length > 0
        ? `rollback failed; ${recovery.message}: ${originalError}`
        : `rollback failed before any target mutation; ${recovery.message}: ${originalError}`
    const diagnostics = [diagnostic("rollback-failed", message, null)]
    addRevalidationDiagnostic(diagnostics, error)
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
    if (rollbackJournal) {
      try {
        const failedPhase = recovery.outcome === "verified" ? "applied" : "failed"
        const finalized = withActivationJournalPhase(rollbackJournal, failedPhase, {
          receipt: null,
          backup: null,
        })
        writeStateFileAtomic(
          projectRoot,
          projectCanonical,
          ACTIVATION_JOURNAL_PATH,
          finalized,
          hooks,
          "journal",
        )
        journalDigest = finalized.digest
      } catch (journalError) {
        diagnostics.push({
          code: "journal-finalize-failed",
          severity: "warning",
          message: `could not finalize activation journal after rollback failure: ${
            journalError?.message ?? journalError
          }`,
          subject: ACTIVATION_JOURNAL_PATH,
        })
      }
    }
    return buildRollbackResult({
      status: "failed",
      projectRoot,
      profile: profilePath,
      receipt: decision.existingReceipt,
      backup,
      journalDigest,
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
  lines.push(`journal: ${result.journalPath} digest=${result.journalDigest ?? "none"}`)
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
  lines.push(`journal: ${result.journalPath} digest=${result.journalDigest ?? "none"}`)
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
