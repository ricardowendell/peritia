// activation/contracts/lock.ts — cooperative activation lock owner metadata and
// effect-free lock classification/claim decisions (SPEC-0198).
//
// Strictly effect-free: callers observe the lock entry/owner metadata and
// process liveness (without signaling) and supply the facts. These helpers only
// classify. A live or unknown owner is never authorized to be broken; unknown
// liveness/permission/read errors fail closed as held/refuse.

import { sortDiagnostics, type Diagnostic } from "../../model.ts"
import {
  ACTIVATION_SCHEMA_VERSION,
  activationDigest,
  diagnostic,
  isNonEmptyString,
  isRecord,
  type ActivationParseResult,
} from "../model.ts"

export const ACTIVATION_LOCK_PATH = ".peritia/activation/lock"
export const ACTIVATION_LOCK_OWNER_FILE = "owner.json"
export const ACTIVATION_LOCK_KIND = "activation-lock"
export const ACTIVATION_LOCK_VERSION = ACTIVATION_SCHEMA_VERSION

export type ActivationLockOwner = {
  kind: typeof ACTIVATION_LOCK_KIND
  version: typeof ACTIVATION_LOCK_VERSION
  pid: number
  ownerToken: string
  nonce: string
  createdAt: string
  seenAt: string
  host: string | null
  digest: string
}

export type ActivationLockOwnerObservation =
  | { state: "present"; value: unknown }
  | { state: "absent" }
  | { state: "parse-error"; error: string }
  | { state: "unreadable"; error: string }
  | { state: "unsafe"; error: string }
  | { state: "not-applicable" }

export type ActivationLockEntryKind =
  | "absent"
  | "directory"
  | "file"
  | "symlink"
  | "other"
  | "unreadable"

export type ActivationLockObservation = {
  entry: ActivationLockEntryKind
  error?: string | null
  owner?: ActivationLockOwnerObservation
  liveness?: "alive" | "dead" | "unknown"
  livenessError?: string | null
  currentHost?: string | null
}

export type ActivationLockState =
  | "free"
  | "live"
  | "stale-candidate"
  | "malformed"
  | "incompatible"
  | "unsafe"
  | "unreadable"

export type ActivationLockClassification = {
  state: ActivationLockState
  action: "acquire" | "reclaim" | "refuse"
  ok: boolean
  refusal: boolean
  owner: ActivationLockOwner | null
  ownerToken: string | null
  mayBreakLiveLock: false
  reason: string
  diagnostics: Diagnostic[]
  nextSteps: string[]
  observed: {
    entry: ActivationLockEntryKind
    liveness: "alive" | "dead" | "unknown" | null
  }
}

const LOCK_TOKEN_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]*$/

function lockRefusalSteps(action: "refresh" | "inspect"): string[] {
  if (action === "refresh") {
    return [
      "Run peritia doctor --project <project> and inspect .peritia/activation/lock read-only with ls -la before retrying.",
      "Do not delete a live owner's lock or edit malformed/unknown-version lock state; wait for the owning apply/rollback to exit or investigate manually.",
      "Retry peritia activation apply or rollback only after the reported lock condition is resolved; no automatic retry is attempted.",
    ]
  }
  return [
    "Inspect .peritia/activation and .peritia/activation/lock with ls -la and readlink (without following symlinks) before any further activation command.",
    "Restore the expected real project-local lock path or remove a verified stale lock manually only after confirming its owner is not live; nothing is repaired automatically.",
    "Run peritia doctor --project <project> and then retry peritia activation apply or rollback when the lock path is safe.",
  ]
}

function lockClassification(
  state: ActivationLockState,
  input: ActivationLockObservation,
  owner: ActivationLockOwner | null,
  reason: string,
): ActivationLockClassification {
  const action: ActivationLockClassification["action"] =
    state === "free" ? "acquire" : state === "stale-candidate" ? "reclaim" : "refuse"
  const refusal = action === "refuse"
  const code =
    state === "live"
      ? "lock-busy"
      : state === "malformed"
        ? "lock-malformed"
        : state === "incompatible"
          ? "lock-incompatible"
          : state === "unsafe"
            ? "lock-unsafe"
            : state === "unreadable"
              ? "lock-unreadable"
              : null
  const diagnostics: Diagnostic[] = []
  let nextSteps: string[] = []
  if (refusal && code !== null) {
    nextSteps = lockRefusalSteps(state === "malformed" || state === "incompatible" ? "inspect" : "refresh")
    diagnostics.push(diagnostic(code, `${reason}; next steps: ${nextSteps.join(" ")}`, ACTIVATION_LOCK_PATH))
  } else if (state === "stale-candidate") {
    diagnostics.push(
      diagnostic(
        "lock-stale-candidate",
        `${reason}; reclaim is permitted only with an atomic claim/recheck and fail-closed restore`,
        ACTIVATION_LOCK_PATH,
      ),
    )
  }
  return {
    state,
    action,
    ok: action === "acquire",
    refusal,
    owner,
    ownerToken: owner?.ownerToken ?? null,
    mayBreakLiveLock: false,
    reason,
    diagnostics: sortDiagnostics(diagnostics),
    nextSteps,
    observed: { entry: input.entry, liveness: input.liveness ?? null },
  }
}

export function buildActivationLockOwner(input: {
  pid: number
  ownerToken: string
  nonce: string
  createdAt: string
  seenAt?: string
  host?: string | null
}): ActivationLockOwner {
  const base: Omit<ActivationLockOwner, "digest"> = {
    kind: ACTIVATION_LOCK_KIND,
    version: ACTIVATION_LOCK_VERSION,
    pid: input.pid,
    ownerToken: input.ownerToken,
    nonce: input.nonce,
    createdAt: input.createdAt,
    seenAt: input.seenAt ?? input.createdAt,
    host: input.host ?? null,
  }
  return { ...base, digest: activationDigest(base) }
}

export function parseActivationLockOwner(input: unknown): ActivationParseResult<ActivationLockOwner> {
  const diagnostics: Diagnostic[] = []
  const fail = (field: string, message: string): void => {
    diagnostics.push(diagnostic("lock-malformed", message, field))
  }
  if (!isRecord(input)) {
    fail("owner", "lock owner metadata must be a JSON object")
    return { value: null, diagnostics: sortDiagnostics(diagnostics) }
  }
  if (!isNonEmptyString(input.kind)) {
    fail("kind", `lock kind must be ${ACTIVATION_LOCK_KIND}`)
  } else if (input.kind !== ACTIVATION_LOCK_KIND) {
    diagnostics.push(
      diagnostic(
        "lock-version-incompatible",
        `lock kind must be ${ACTIVATION_LOCK_KIND}; incompatible kind/version`,
        "kind",
      ),
    )
  }
  if (!isNonEmptyString(input.version)) {
    fail("version", `lock version must be ${ACTIVATION_LOCK_VERSION}`)
  } else if (input.version !== ACTIVATION_LOCK_VERSION) {
    diagnostics.push(
      diagnostic(
        "lock-version-incompatible",
        `lock version must be ${ACTIVATION_LOCK_VERSION}; unsupported future/incompatible version`,
        "version",
      ),
    )
  }
  if (!(typeof input.pid === "number" && Number.isInteger(input.pid) && input.pid > 0)) {
    fail("pid", "lock pid must be a positive integer")
  }
  if (!isNonEmptyString(input.ownerToken) || !LOCK_TOKEN_PATTERN.test(input.ownerToken)) {
    fail("ownerToken", "lock ownerToken must be a safe non-empty token string")
  }
  if (!isNonEmptyString(input.nonce) || !LOCK_TOKEN_PATTERN.test(input.nonce)) {
    fail("nonce", "lock nonce must be a safe non-empty token string")
  }
  if (!isNonEmptyString(input.createdAt)) fail("createdAt", "lock createdAt must be a non-empty string")
  if (!isNonEmptyString(input.seenAt)) fail("seenAt", "lock seenAt must be a non-empty string")
  if (
    !(
      input.host === null ||
      input.host === undefined ||
      (typeof input.host === "string" && input.host.length > 0)
    )
  ) {
    fail("host", "lock host must be a non-empty string or null")
  }
  if (diagnostics.length > 0) return { value: null, diagnostics: sortDiagnostics(diagnostics) }
  const base: Omit<ActivationLockOwner, "digest"> = {
    kind: ACTIVATION_LOCK_KIND,
    version: ACTIVATION_LOCK_VERSION,
    pid: input.pid as number,
    ownerToken: input.ownerToken as string,
    nonce: input.nonce as string,
    createdAt: input.createdAt as string,
    seenAt: input.seenAt as string,
    host: typeof input.host === "string" ? input.host : null,
  }
  if (typeof input.digest !== "string" || input.digest !== activationDigest(base)) {
    return {
      value: null,
      diagnostics: [diagnostic("lock-malformed", "lock owner digest does not match its content", "digest")],
    }
  }
  return { value: { ...base, digest: input.digest }, diagnostics: [] }
}

export function classifyActivationLockObservation(
  input: ActivationLockObservation,
): ActivationLockClassification {
  if (input.entry === "absent") {
    return lockClassification("free", input, null, "no activation lock entry exists")
  }
  if (input.entry === "unreadable") {
    return lockClassification(
      "unreadable",
      input,
      null,
      `activation lock path is unreadable: ${input.error ?? "unknown read error"}; failing closed`,
    )
  }
  if (input.entry === "symlink") {
    return lockClassification(
      "unsafe",
      input,
      null,
      "activation lock path is a symlink; refusing to follow an unsafe lock path",
    )
  }
  if (input.entry === "file" || input.entry === "other") {
    return lockClassification(
      "unsafe",
      input,
      null,
      `activation lock path is a ${input.entry}, not the cooperative lock directory; refusing unsafe lock state`,
    )
  }
  const ownerObs = input.owner ?? { state: "not-applicable" as const }
  if (ownerObs.state === "not-applicable") {
    return lockClassification("malformed", input, null, "lock directory has no owner observation; malformed lock")
  }
  if (ownerObs.state === "absent") {
    return lockClassification(
      "malformed",
      input,
      null,
      "lock directory exists without owner.json; malformed/incomplete lock refuses recovery",
    )
  }
  if (ownerObs.state === "parse-error") {
    return lockClassification(
      "malformed",
      input,
      null,
      `lock owner.json could not be parsed (${ownerObs.error}); malformed lock refuses recovery`,
    )
  }
  if (ownerObs.state === "unreadable") {
    return lockClassification(
      "unreadable",
      input,
      null,
      `lock owner metadata is unreadable (${ownerObs.error}); permission/read errors fail closed`,
    )
  }
  if (ownerObs.state === "unsafe") {
    return lockClassification(
      "unsafe",
      input,
      null,
      `lock owner metadata is unsafe (${ownerObs.error}); refusing to follow inconsistent lock state`,
    )
  }
  const parsed = parseActivationLockOwner(ownerObs.value)
  if (!parsed.value) {
    const incompatible = parsed.diagnostics.some((item) => item.code === "lock-version-incompatible")
    return lockClassification(
      incompatible ? "incompatible" : "malformed",
      input,
      null,
      `${incompatible ? "lock owner version/kind is incompatible" : "lock owner metadata is malformed"}: ${
        parsed.diagnostics.map((item) => `${item.code}: ${item.message}`).join("; ")
      }`,
    )
  }
  const owner = parsed.value
  const currentHost = input.currentHost ?? null
  if (owner.host !== null && (currentHost === null || currentHost.length === 0 || owner.host !== currentHost)) {
    return lockClassification(
      "live",
      input,
      owner,
      `lock owner host ${owner.host} does not match current host ${currentHost ?? "unknown"}; liveness unknown, failing closed as held`,
    )
  }
  if (input.livenessError !== null && input.livenessError !== undefined && input.livenessError.length > 0) {
    return lockClassification(
      "live",
      input,
      owner,
      `lock owner liveness could not be determined (${input.livenessError}); failing closed as held`,
    )
  }
  if (input.liveness !== "dead") {
    if (input.liveness === "alive") {
      return lockClassification(
        "live",
        input,
        owner,
        `lock is held by live owner pid ${owner.pid}; refusing to break a live lock`,
      )
    }
    return lockClassification(
      "live",
      input,
      owner,
      "lock owner liveness is unknown; unknown liveness fails closed as held/refuse and is never treated as stale",
    )
  }
  return lockClassification(
    "stale-candidate",
    input,
    owner,
    `lock owner pid ${owner.pid} was observed not live; lock is a stale candidate subject to atomic claim/recheck`,
  )
}

export type ActivationLockClaimDecision = {
  decision: "reclaimed" | "restore" | "refuse"
  ok: boolean
  expectedOwnerToken: string | null
  observedOwnerToken: string | null
  reason: string
  diagnostics: Diagnostic[]
  nextSteps: string[]
}

export function verifyActivationLockClaim(input: {
  expectedOwnerToken: string | null
  claimedOwner: ActivationLockOwnerObservation
  currentHost?: string | null
  livenessAfterClaim?: "alive" | "dead" | "unknown"
  livenessError?: string | null
}): ActivationLockClaimDecision {
  const restoreSteps = [
    "Do not delete the moved or newly created lock entry; inspect .peritia/activation/lock with ls -la read-only.",
    "If a live owner's lock was restored, let it exit and retry later; never break a live lock.",
    "Re-run peritia activation apply or rollback only after the lock path is free or verified stale.",
  ]
  const refuse = (
    decision: "restore" | "refuse",
    observedOwnerToken: string | null,
    reason: string,
    code = "lock-reclaim-refused",
  ): ActivationLockClaimDecision => ({
    decision,
    ok: false,
    expectedOwnerToken: input.expectedOwnerToken,
    observedOwnerToken,
    reason,
    diagnostics: [
      diagnostic(code, `${reason}; next steps: ${restoreSteps.join(" ")}`, ACTIVATION_LOCK_PATH),
    ],
    nextSteps: restoreSteps,
  })
  if (input.claimedOwner.state !== "present") {
    return refuse(
      "restore",
      null,
      `claimed lock owner metadata is unavailable (${input.claimedOwner.state}); cannot prove stale ownership; failing closed`,
    )
  }
  const parsed = parseActivationLockOwner(input.claimedOwner.value)
  if (!parsed.value) {
    return refuse(
      "restore",
      null,
      `claimed lock owner metadata is malformed or incompatible: ${parsed.diagnostics
        .map((item) => `${item.code}: ${item.message}`)
        .join("; ")}; restoring/refusing without deletion`,
    )
  }
  const owner = parsed.value
  if (owner.ownerToken !== input.expectedOwnerToken) {
    return refuse(
      "restore",
      owner.ownerToken,
      `moved lock token ${owner.ownerToken} differs from observed stale token ${
        input.expectedOwnerToken ?? "unknown"
      }; a newer live lock must not be deleted; restoring and refusing`,
    )
  }
  const currentHost = input.currentHost ?? null
  if (owner.host !== null && (currentHost === null || currentHost.length === 0 || owner.host !== currentHost)) {
    return refuse(
      "restore",
      owner.ownerToken,
      `claimed lock owner host ${owner.host} does not match current host ${currentHost ?? "unknown"}; restoring/refusing`,
    )
  }
  if (
    input.livenessError !== null &&
    input.livenessError !== undefined &&
    input.livenessError.length > 0
  ) {
    return refuse(
      "restore",
      owner.ownerToken,
      `claimed lock owner liveness is unknown (${input.livenessError}); restoring/refusing`,
    )
  }
  if (input.livenessAfterClaim !== "dead") {
    return refuse(
      "restore",
      owner.ownerToken,
      "claimed lock owner is live or liveness is unknown after claim; restoring/refusing without deletion",
    )
  }
  return {
    decision: "reclaimed",
    ok: true,
    expectedOwnerToken: input.expectedOwnerToken,
    observedOwnerToken: owner.ownerToken,
    reason: `verified stale lock token ${owner.ownerToken} with non-live owner pid ${owner.pid}`,
    diagnostics: [],
    nextSteps: [],
  }
}
