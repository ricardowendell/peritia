// activation.ts — pure activation apply/rollback model over the Capability
// profile v1 resolver plan (SPEC-0176).
//
// Strict TypeScript and effect-free: this module performs no filesystem,
// process, git, network, clock, randomness or model access. Callers supply
// observed facts, prior receipt/backup JSON and timestamps; the module hashes
// caller-supplied data with node:crypto only for stable digests. Effects
// (observation, atomic writes, symlink creation/removal) live in the
// explicit adapter `scripts/lib/activation-io.mjs`.
//
// The model validates explicit approval (exact plan digest + yes) and a
// non-blocking/conflict-free resolver plan, builds a deterministic
// project-local apply transaction (create-link/replace-managed only, with a
// preimage backup and postimage expectation), defines the apply receipt schema
// `1.0.0`, and plans postimage-verified rollback that restores/removes only
// applied managed targets. Unmanaged/unknown/preserved targets are never
// mutated.

import { createHash } from "node:crypto"
import {
  HOST_DEFINITIONS,
  sortDiagnostics,
  type Diagnostic,
  type ObservedState,
  type TargetObservation,
} from "./model.ts"
import {
  canonicalJson,
  resolveCapabilityProfile,
  type CapabilityProfileResolution,
  type PlanAction,
  type PlanOperation,
  type ResolverFacts,
} from "./resolver.ts"

export const ACTIVATION_SCHEMA_VERSION = "1.0.0"
export const ACTIVATION_BACKUP_KIND = "activation-backup"
export const ACTIVATION_RECEIPT_KIND = "activation-receipt"
export const ACTIVATION_BACKUP_PATH = ".peritia/activation/backup.json"
export const ACTIVATION_RECEIPT_PATH = ".peritia/activation/receipt.json"
export const ACTIVATION_JOURNAL_PATH = ".peritia/activation/journal.json"
export const ACTIVATION_JOURNAL_KIND = "activation-journal"
export const ACTIVATION_JOURNAL_VERSION = ACTIVATION_SCHEMA_VERSION

export type ActivationApproval = {
  planDigest: string | null
  yes: boolean
}

export type SealedApproval = {
  planDigest: string
  yes: true
}

export type ActivationPreimage =
  | { kind: "missing" }
  | {
      kind: "symlink"
      target: string | null
      skillId: string | null
      managed: boolean
      dangling: boolean
    }
  | { kind: "directory"; skillId: string | null; unmanaged: boolean }
  | { kind: "file"; unmanaged: boolean }
  | { kind: "unknown"; reason: string }

export type ActivationAction = "create-link" | "replace-managed"

export type ActivationRecoveryExpected =
  | { kind: "absent" }
  | { kind: "symlink"; target: string | null }
  | { kind: "unsupported"; reason: string }

export type ActivationRecoveryObserved =
  | { kind: "absent" }
  | { kind: "symlink"; target: string | null }
  | { kind: "file" }
  | { kind: "directory" }
  | { kind: "other" }
  | { kind: "unreadable"; error: string }

export type ActivationRecoveryTargetInput = {
  target: string
  expected: ActivationRecoveryExpected
  observed: ActivationRecoveryObserved
  error?: string | null
}

export type ActivationRecoveryTargetResult = {
  target: string
  verified: boolean
  expected: ActivationRecoveryExpected
  observed: ActivationRecoveryObserved
  error: string | null
}

export type ActivationRecoveryRecord = {
  outcome: "verified" | "recovery-required"
  verified: boolean
  expectedState: "preimage" | "applied-postimage"
  targets: ActivationRecoveryTargetResult[]
  affectedTargets: string[]
  errors: string[]
  nextSteps: string[]
  message: string
}

export type ActivationBackupTarget = {
  target: string
  host: string
  skillId: string
  action: ActivationAction
  source: string
  preimage: ActivationPreimage
  managed: true
}

export type ActivationBackup = {
  kind: typeof ACTIVATION_BACKUP_KIND
  version: typeof ACTIVATION_SCHEMA_VERSION
  createdAt: string
  planDigest: string
  approval: SealedApproval
  targets: ActivationBackupTarget[]
  digest: string
}

export type ActivationReceiptOperationOutcome =
  | "created"
  | "replaced"
  | "skipped"
  | "preserved"
  | "failed"

export type ActivationReceiptOperation = {
  action: PlanAction
  outcome: ActivationReceiptOperationOutcome
  host: string
  skillId: string
  target: string
  source: string | null
  reason: string
}

export type ActivationSummary = {
  created: number
  replaced: number
  skipped: number
  preserved: number
}

export type ActivationPostimage = {
  targets: Record<string, ActivationPreimage>
}

export type ActivationRollbackOperation = {
  target: string
  host: string
  skillId: string
  action: ActivationAction
  source: string
  outcome: "removed" | "restored"
}

export type ActivationRollbackRecord = {
  createdAt: string
  operations: ActivationRollbackOperation[]
  postimage: ActivationPostimage
  postimageDigest: string
}

export type ActivationReceiptStatus = "applied" | "rolled_back" | "failed"

export type ActivationReceipt = {
  kind: typeof ACTIVATION_RECEIPT_KIND
  version: typeof ACTIVATION_SCHEMA_VERSION
  status: ActivationReceiptStatus
  createdAt: string
  planDigest: string
  approval: SealedApproval
  backupPath: string
  backupDigest: string
  operations: ActivationReceiptOperation[]
  summary: ActivationSummary
  postimage: ActivationPostimage
  postimageDigest: string
  rollback: ActivationRollbackRecord | null
  error: string | null
  recovery?: ActivationRecoveryRecord
  digest: string
}

export type ActivationJournalPhase =
  | "prepared"
  | "mutating"
  | "applied"
  | "failed"
  | "rolling-back"
  | "rolled-back"

export type ActivationJournalOperation = {
  target: string
  host: string
  skillId: string
  action: ActivationAction
  source: string
  preimage: ActivationPreimage
  postimage: ActivationPreimage
}

export type ActivationJournalPrevious = {
  receipt: ActivationReceipt | null
  backup: ActivationBackup | null
}

export type ActivationJournal = {
  kind: typeof ACTIVATION_JOURNAL_KIND
  version: typeof ACTIVATION_JOURNAL_VERSION
  createdAt: string
  planDigest: string
  approval: SealedApproval
  backupPath: string
  backupDigest: string
  phase: ActivationJournalPhase
  operations: ActivationJournalOperation[]
  postimage: ActivationPostimage
  postimageDigest: string
  previous: ActivationJournalPrevious
  digest: string
}

export type ActivationJournalAssessment = {
  state: "none" | "incomplete" | "applied" | "failed" | "rolled-back" | "recovery-required"
  incomplete: boolean
  recoveryRequired: boolean
  active: boolean
  reason: string
}

export type ActivationReconciliationTargetResult = ActivationRecoveryTargetResult & {
  action: ActivationAction
  source: string
  expectedPostimage: ActivationRecoveryExpected
  state: "preimage" | "postimage" | "unexpected" | "unreadable"
}

export type ActivationReconciliationRecord = Omit<ActivationRecoveryRecord, "targets"> & {
  decision: "noop" | "restore" | "recovery-required"
  safeToRestore: boolean
  preimageTargets: string[]
  postimageTargets: string[]
  unexpectedTargets: string[]
  unreadableTargets: string[]
  targets: ActivationReconciliationTargetResult[]
}

export type ActivationDoctorTarget = {
  target: string
  observed: ActivationRecoveryObserved | null
  expectedPreimage: ActivationRecoveryExpected | null
  expectedPostimage: ActivationRecoveryExpected | null
  state: "preimage" | "applied-postimage" | "unexpected" | "unreadable" | "unknown"
  verified: boolean
  error: string | null
}

export type ActivationDoctorInput = {
  stateDirExists: boolean
  stateDirError: string | null
  receipt: { exists: boolean; value: unknown | null; error: string | null }
  backup: { exists: boolean; value: unknown | null; error: string | null }
  journal: { exists: boolean; value: unknown | null; error: string | null }
  observed: Record<string, ActivationRecoveryObserved>
  errors?: readonly string[]
}

export type ActivationDoctorStatus = {
  status:
    | "inactive"
    | "applied"
    | "rolled_back"
    | "failed"
    | "verified-recovery"
    | "recovery-required"
    | "incomplete-journal"
    | "broken"
  active: boolean
  summary: string
  journal: {
    exists: boolean
    phase: ActivationJournalPhase | null
    incomplete: boolean
    recoveryRequired: boolean
    planDigest: string | null
    digest: string | null
    error: string | null
  }
  receipt: {
    exists: boolean
    status: ActivationReceiptStatus | null
    planDigest: string | null
    digest: string | null
    verifiedRecovery: boolean
    recoveryOutcome: "verified" | "recovery-required" | null
    error: string | null
  }
  backup: {
    exists: boolean
    planDigest: string | null
    digest: string | null
    error: string | null
  }
  targets: ActivationDoctorTarget[]
  affectedTargets: string[]
  errors: string[]
  nextSteps: string[]
  readOnly: true
}

export type ActivationPriorState = {
  receipt: unknown | null
  backup: unknown | null
}

export type ActivationApplyInput = {
  facts: ResolverFacts
  approval: ActivationApproval
  createdAt: string
  prior: ActivationPriorState
}

export type ActivationApplyTransaction = {
  backup: ActivationBackup
  receipt: ActivationReceipt
  touched: ActivationBackupTarget[]
}

export type ActivationApplyDecision = {
  decision: "apply" | "noop" | "refused"
  planDigest: string
  resolutionDigest: string
  diagnostics: Diagnostic[]
  operations: PlanOperation[]
  summary: ActivationSummary
  transaction: ActivationApplyTransaction | null
  existingReceipt: ActivationReceipt | null
  idempotent: boolean
  noopReason: "idempotent" | "skip-only" | null
}

export type ActivationRollbackInput = {
  receipt: unknown | null
  backup: unknown | null
  observed: ObservedState
  createdAt: string
}

export type ActivationRollbackDecision = {
  decision: "rollback" | "noop" | "refused"
  planDigest: string | null
  diagnostics: Diagnostic[]
  operations: ActivationRollbackOperation[]
  restoredPostimage: ActivationPostimage | null
  updatedReceipt: ActivationReceipt | null
  existingReceipt: ActivationReceipt | null
  backup: ActivationBackup | null
  idempotent: boolean
}

export type ActivationParseResult<T> = {
  value: T | null
  diagnostics: Diagnostic[]
}

const PLAN_ACTIONS: readonly PlanAction[] = [
  "create-link",
  "replace-managed",
  "skip",
  "preserve",
  "conflict",
]

const OUTCOMES: readonly ActivationReceiptOperationOutcome[] = [
  "created",
  "replaced",
  "skipped",
  "preserved",
  "failed",
]

const SKILL_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0
}

function diagnostic(code: string, message: string, subject: string | null = null): Diagnostic {
  return { code, severity: "error", message, subject }
}

export function activationDigest(value: unknown): string {
  return `sha256:${createHash("sha256").update(canonicalJson(value)).digest("hex")}`
}

export function isSafeSkillId(skillId: string): boolean {
  return (
    skillId.length > 0 &&
    skillId !== "." &&
    skillId !== ".." &&
    SKILL_ID_PATTERN.test(skillId)
  )
}

export function isSafeNativeTarget(target: string, host: string, skillId: string): boolean {
  if (!isSafeSkillId(skillId)) return false
  const definition = HOST_DEFINITIONS.find((candidate) => candidate.host === host)
  if (!definition) return false
  return target === `${definition.root}/${skillId}`
}

export function isSafeRelativeActivationTarget(target: string): boolean {
  for (const definition of HOST_DEFINITIONS) {
    const prefix = `${definition.root}/`
    if (!target.startsWith(prefix)) continue
    const skillId = target.slice(prefix.length)
    if (!isSafeSkillId(skillId)) return false
    return target === `${definition.root}/${skillId}`
  }
  return false
}

export function isSafeActivationSource(source: string | null): source is string {
  return typeof source === "string" && source.length > 0 && !source.includes("\u0000")
}

export function preimageFromObservation(observation: TargetObservation): ActivationPreimage {
  if (observation.kind === "missing") return { kind: "missing" }
  if (observation.kind === "symlink") {
    return {
      kind: "symlink",
      target: observation.target,
      skillId: observation.skillId,
      managed: observation.managed,
      dangling: observation.dangling,
    }
  }
  if (observation.kind === "directory") {
    return {
      kind: "directory",
      skillId: observation.skillId,
      unmanaged: observation.unmanaged,
    }
  }
  if (observation.kind === "file") {
    return { kind: "file", unmanaged: observation.unmanaged }
  }
  return { kind: "unknown", reason: observation.reason }
}

export function preimagesEqual(a: ActivationPreimage, b: ActivationPreimage): boolean {
  return canonicalJson(a) === canonicalJson(b)
}

export function observationMatchesPreimage(
  observation: TargetObservation,
  expected: ActivationPreimage,
): boolean {
  return preimagesEqual(preimageFromObservation(observation), expected)
}

export function postimageMatches(
  postimage: ActivationPostimage,
  observed: ObservedState,
): boolean {
  const targets = Object.keys(postimage.targets).sort((a, b) => a.localeCompare(b))
  for (const target of targets) {
    const expected = postimage.targets[target]
    if (!expected) return false
    const observation = observed.targets[target] ?? { kind: "missing" }
    if (!observationMatchesPreimage(observation, expected)) return false
  }
  return true
}

export function recoveryExpectedFromPreimage(
  preimage: ActivationPreimage,
): ActivationRecoveryExpected {
  if (preimage.kind === "missing") return { kind: "absent" }
  if (preimage.kind === "symlink") return { kind: "symlink", target: preimage.target }
  return {
    kind: "unsupported",
    reason: `expected ${preimage.kind} preimage is not restorable`,
  }
}

function recoveryObservationMatches(
  expected: ActivationRecoveryExpected,
  observed: ActivationRecoveryObserved,
): boolean {
  if (expected.kind === "absent") return observed.kind === "absent"
  if (expected.kind === "symlink") {
    return (
      typeof expected.target === "string" &&
      observed.kind === "symlink" &&
      observed.target === expected.target
    )
  }
  return false
}

function compareRecoveryTargets(a: ActivationRecoveryTargetResult, b: ActivationRecoveryTargetResult): number {
  return a.target < b.target ? -1 : a.target > b.target ? 1 : 0
}

function recoveryNextSteps(
  outcome: "verified" | "recovery-required",
  expectedState: "preimage" | "applied-postimage",
): string[] {
  if (outcome === "verified") {
    return [
      "Inspect the original error, then re-run peritia activation plan or the failed activation command when ready.",
    ]
  }
  if (expectedState === "preimage") {
    return [
      "Inspect each affected target with ls -la and readlink before any further activation command.",
      "Restore each affected target to the preimage recorded in .peritia/activation/backup.json (or absent for a created link) manually; nothing is repaired automatically.",
      "Re-run peritia activation plan and peritia activation apply only after every affected target matches its expected preimage.",
    ]
  }
  return [
    "Inspect each affected target with ls -la and readlink before any further activation command.",
    "Restore each affected target to the applied symlink recorded in .peritia/activation/backup.json and .peritia/activation/receipt.json manually; nothing is repaired automatically.",
    "Re-run peritia activation rollback only after every affected target matches the applied postimage.",
  ]
}

export function classifyActivationRecovery(input: {
  expectedState: "preimage" | "applied-postimage"
  targets: readonly ActivationRecoveryTargetInput[]
  errors?: readonly string[]
}): ActivationRecoveryRecord {
  const sorted = [...input.targets].sort((a, b) =>
    a.target < b.target ? -1 : a.target > b.target ? 1 : 0,
  )
  const targets: ActivationRecoveryTargetResult[] = sorted.map((item) => {
    const readError = item.observed.kind === "unreadable" ? item.observed.error : null
    const error = item.error ?? readError
    const verified = recoveryObservationMatches(item.expected, item.observed) && error === null
    return {
      target: item.target,
      verified,
      expected: item.expected,
      observed: item.observed,
      error,
    }
  })
  const affectedTargets = targets.filter((item) => !item.verified).map((item) => item.target)
  const verified = targets.length > 0 && affectedTargets.length === 0
  const outcome: "verified" | "recovery-required" = verified ? "verified" : "recovery-required"
  const errors: string[] = []
  for (const item of input.errors ?? []) {
    if (typeof item === "string" && item.length > 0 && !errors.includes(item)) errors.push(item)
  }
  for (const item of targets) {
    if (item.error && !errors.includes(item.error)) errors.push(item.error)
  }
  const expectedLabel =
    input.expectedState === "preimage" ? "expected preimage" : "applied postimage"
  const message = verified
    ? `verified restoration: all ${targets.length} touched target(s) match the ${expectedLabel}`
    : targets.length === 0
      ? "recovery-required: no touched targets were observed against the expected state"
      : `recovery-required: ${affectedTargets.length} of ${targets.length} touched target(s) differ from the ${expectedLabel}`
  return {
    outcome,
    verified,
    expectedState: input.expectedState,
    targets: targets.sort(compareRecoveryTargets),
    affectedTargets,
    errors,
    nextSteps: recoveryNextSteps(outcome, input.expectedState),
    message,
  }
}

function emptySummary(): ActivationSummary {
  return { created: 0, replaced: 0, skipped: 0, preserved: 0 }
}

function summarizeOperations(operations: ActivationReceiptOperation[]): ActivationSummary {
  const summary = emptySummary()
  for (const operation of operations) {
    if (operation.outcome === "created") summary.created += 1
    else if (operation.outcome === "replaced") summary.replaced += 1
    else if (operation.outcome === "skipped") summary.skipped += 1
    else if (operation.outcome === "preserved") summary.preserved += 1
  }
  return summary
}

function sortedPostimage(targets: Record<string, ActivationPreimage>): ActivationPostimage {
  const sorted: Record<string, ActivationPreimage> = {}
  for (const key of Object.keys(targets).sort((a, b) => a.localeCompare(b))) {
    const value = targets[key]
    if (value) sorted[key] = value
  }
  return { targets: sorted }
}

function sealBackup(base: Omit<ActivationBackup, "digest">): ActivationBackup {
  return { ...base, digest: activationDigest(base) }
}

function sealReceipt(base: Omit<ActivationReceipt, "digest">): ActivationReceipt {
  return { ...base, digest: activationDigest(base) }
}

function parseActivationPreimage(value: unknown): ActivationPreimage | null {
  if (!isRecord(value)) return null
  if (value.kind === "missing") return { kind: "missing" }
  if (value.kind === "symlink") {
    if (!(value.target === null || typeof value.target === "string")) return null
    if (!(value.skillId === null || typeof value.skillId === "string")) return null
    if (typeof value.managed !== "boolean") return null
    if (typeof value.dangling !== "boolean") return null
    return {
      kind: "symlink",
      target: value.target,
      skillId: value.skillId,
      managed: value.managed,
      dangling: value.dangling,
    }
  }
  if (value.kind === "directory") {
    if (!(value.skillId === null || typeof value.skillId === "string")) return null
    if (typeof value.unmanaged !== "boolean") return null
    return { kind: "directory", skillId: value.skillId, unmanaged: value.unmanaged }
  }
  if (value.kind === "file") {
    if (typeof value.unmanaged !== "boolean") return null
    return { kind: "file", unmanaged: value.unmanaged }
  }
  if (value.kind === "unknown") {
    if (typeof value.reason !== "string") return null
    return { kind: "unknown", reason: value.reason }
  }
  return null
}

function parseSealedApproval(value: unknown): SealedApproval | null {
  if (!isRecord(value)) return null
  if (!isNonEmptyString(value.planDigest) || value.yes !== true) return null
  return { planDigest: value.planDigest, yes: true }
}

export function parseActivationBackup(input: unknown): ActivationParseResult<ActivationBackup> {
  const diagnostics: Diagnostic[] = []
  const fail = (field: string, message: string): void => {
    diagnostics.push(diagnostic("backup-malformed", message, field))
  }
  if (!isRecord(input)) {
    fail("backup", "backup must be a JSON object")
    return { value: null, diagnostics: sortDiagnostics(diagnostics) }
  }
  if (input.kind !== ACTIVATION_BACKUP_KIND) {
    diagnostics.push(
      diagnostic(
        "backup-version-incompatible",
        `backup kind must be ${ACTIVATION_BACKUP_KIND}; incompatible kind/version`,
        "kind",
      ),
    )
  }
  if (input.version !== ACTIVATION_SCHEMA_VERSION) {
    diagnostics.push(
      diagnostic(
        "backup-version-incompatible",
        `backup version must be ${ACTIVATION_SCHEMA_VERSION}; unsupported future/incompatible version`,
        "version",
      ),
    )
  }
  if (!isNonEmptyString(input.createdAt)) fail("createdAt", "backup createdAt must be a non-empty string")
  if (!isNonEmptyString(input.planDigest)) fail("planDigest", "backup planDigest must be a non-empty string")
  const approval = parseSealedApproval(input.approval)
  if (!approval) fail("approval", "backup approval must carry planDigest and yes: true")
  else if (isNonEmptyString(input.planDigest) && approval.planDigest !== input.planDigest) {
    fail("approval", "backup approval planDigest must equal the backup planDigest")
  }
  const parsedTargets: ActivationBackupTarget[] = []
  if (!Array.isArray(input.targets)) {
    fail("targets", "backup targets must be an array")
  } else {
    input.targets.forEach((raw, index) => {
      const field = `targets[${index}]`
      if (!isRecord(raw)) {
        fail(field, "backup target must be an object")
        return
      }
      if (!isNonEmptyString(raw.target)) fail(`${field}.target`, "backup target path must be non-empty")
      if (!isNonEmptyString(raw.host)) fail(`${field}.host`, "backup target host must be non-empty")
      if (!isNonEmptyString(raw.skillId)) fail(`${field}.skillId`, "backup target skillId must be non-empty")
      if (raw.action !== "create-link" && raw.action !== "replace-managed") {
        fail(`${field}.action`, "backup target action must be create-link or replace-managed")
      }
      if (!isSafeActivationSource(typeof raw.source === "string" ? raw.source : null)) {
        fail(`${field}.source`, "backup target source must be a non-empty path string")
      }
      if (raw.managed !== true) fail(`${field}.managed`, "backup target must be managed: true")
      const preimage = parseActivationPreimage(raw.preimage)
      if (!preimage) {
        fail(`${field}.preimage`, "backup target preimage is malformed")
        return
      }
      if (raw.action === "create-link" && preimage.kind !== "missing") {
        fail(`${field}.preimage`, "create-link backup preimage must be missing")
      }
      if (raw.action === "replace-managed" && preimage.kind !== "symlink") {
        fail(`${field}.preimage`, "replace-managed backup preimage must be a symlink")
      }
      if (
        isNonEmptyString(raw.target) &&
        isNonEmptyString(raw.host) &&
        isNonEmptyString(raw.skillId) &&
        (raw.action === "create-link" || raw.action === "replace-managed") &&
        isSafeActivationSource(typeof raw.source === "string" ? raw.source : null) &&
        raw.managed === true
      ) {
        parsedTargets.push({
          target: raw.target,
          host: raw.host,
          skillId: raw.skillId,
          action: raw.action,
          source: raw.source as string,
          preimage,
          managed: true,
        })
      }
    })
  }
  if (diagnostics.length > 0) return { value: null, diagnostics: sortDiagnostics(diagnostics) }
  const base: Omit<ActivationBackup, "digest"> = {
    kind: ACTIVATION_BACKUP_KIND,
    version: ACTIVATION_SCHEMA_VERSION,
    createdAt: input.createdAt as string,
    planDigest: input.planDigest as string,
    approval: approval as SealedApproval,
    targets: parsedTargets,
  }
  if (typeof input.digest !== "string" || input.digest !== activationDigest(base)) {
    return {
      value: null,
      diagnostics: [diagnostic("backup-malformed", "backup digest does not match its content", "digest")],
    }
  }
  return { value: sealBackup(base), diagnostics: [] }
}

function parseReceiptOperation(value: unknown): ActivationReceiptOperation | null {
  if (!isRecord(value)) return null
  if (!PLAN_ACTIONS.includes(value.action as PlanAction)) return null
  if (!OUTCOMES.includes(value.outcome as ActivationReceiptOperationOutcome)) return null
  if (!isNonEmptyString(value.host)) return null
  if (!isNonEmptyString(value.skillId)) return null
  if (!isNonEmptyString(value.target)) return null
  if (!(value.source === null || typeof value.source === "string")) return null
  if (typeof value.reason !== "string") return null
  return {
    action: value.action as PlanAction,
    outcome: value.outcome as ActivationReceiptOperationOutcome,
    host: value.host,
    skillId: value.skillId,
    target: value.target,
    source: value.source,
    reason: value.reason,
  }
}

function parseRollbackOperation(value: unknown): ActivationRollbackOperation | null {
  if (!isRecord(value)) return null
  if (!isNonEmptyString(value.target)) return null
  if (!isNonEmptyString(value.host)) return null
  if (!isNonEmptyString(value.skillId)) return null
  if (value.action !== "create-link" && value.action !== "replace-managed") return null
  if (!isSafeActivationSource(typeof value.source === "string" ? value.source : null)) return null
  if (value.outcome !== "removed" && value.outcome !== "restored") return null
  return {
    target: value.target,
    host: value.host,
    skillId: value.skillId,
    action: value.action,
    source: value.source as string,
    outcome: value.outcome,
  }
}

function parsePostimage(value: unknown): ActivationPostimage | null {
  if (!isRecord(value) || !isRecord(value.targets)) return null
  const targets: Record<string, ActivationPreimage> = {}
  for (const key of Object.keys(value.targets).sort((a, b) => a.localeCompare(b))) {
    if (!isNonEmptyString(key)) return null
    const preimage = parseActivationPreimage(value.targets[key])
    if (!preimage) return null
    targets[key] = preimage
  }
  return { targets }
}

function parseRecoveryExpected(value: unknown): ActivationRecoveryExpected | null {
  if (!isRecord(value)) return null
  if (value.kind === "absent") return { kind: "absent" }
  if (value.kind === "symlink") {
    if (!(value.target === null || typeof value.target === "string")) return null
    return { kind: "symlink", target: value.target }
  }
  if (value.kind === "unsupported") {
    if (!isNonEmptyString(value.reason)) return null
    return { kind: "unsupported", reason: value.reason }
  }
  return null
}

function parseRecoveryObserved(value: unknown): ActivationRecoveryObserved | null {
  if (!isRecord(value)) return null
  if (value.kind === "absent") return { kind: "absent" }
  if (value.kind === "symlink") {
    if (!(value.target === null || typeof value.target === "string")) return null
    return { kind: "symlink", target: value.target }
  }
  if (value.kind === "file") return { kind: "file" }
  if (value.kind === "directory") return { kind: "directory" }
  if (value.kind === "other") return { kind: "other" }
  if (value.kind === "unreadable") {
    if (!isNonEmptyString(value.error)) return null
    return { kind: "unreadable", error: value.error }
  }
  return null
}

function parseRecoveryRecord(value: unknown): ActivationRecoveryRecord | null {
  if (!isRecord(value)) return null
  if (value.outcome !== "verified" && value.outcome !== "recovery-required") return null
  if (value.expectedState !== "preimage" && value.expectedState !== "applied-postimage") return null
  if (!isNonEmptyString(value.message)) return null
  if (!Array.isArray(value.targets)) return null
  const targets: ActivationRecoveryTargetResult[] = []
  for (const raw of value.targets) {
    if (!isRecord(raw)) return null
    if (!isNonEmptyString(raw.target)) return null
    if (typeof raw.verified !== "boolean") return null
    const expected = parseRecoveryExpected(raw.expected)
    const observed = parseRecoveryObserved(raw.observed)
    if (!expected || !observed) return null
    if (!(raw.error === null || typeof raw.error === "string")) return null
    const error = raw.error ?? (observed.kind === "unreadable" ? observed.error : null)
    const verified = recoveryObservationMatches(expected, observed) && error === null
    if (raw.verified !== verified) return null
    targets.push({ target: raw.target, verified, expected, observed, error })
  }
  const affectedTargets = targets.filter((item) => !item.verified).map((item) => item.target)
  if (
    !Array.isArray(value.affectedTargets) ||
    value.affectedTargets.length !== affectedTargets.length ||
    value.affectedTargets.some(
      (item, index) => typeof item !== "string" || item !== affectedTargets[index],
    )
  ) {
    return null
  }
  const outcome =
    targets.length > 0 && affectedTargets.length === 0 ? "verified" : "recovery-required"
  if (value.outcome !== outcome) return null
  if (typeof value.verified !== "boolean" || value.verified !== (outcome === "verified")) {
    return null
  }
  if (!Array.isArray(value.errors) || value.errors.some((item) => typeof item !== "string")) {
    return null
  }
  if (
    !Array.isArray(value.nextSteps) ||
    value.nextSteps.some((item) => typeof item !== "string" || item.length === 0)
  ) {
    return null
  }
  return {
    outcome,
    verified: outcome === "verified",
    expectedState: value.expectedState,
    targets,
    affectedTargets,
    errors: value.errors as string[],
    nextSteps: value.nextSteps as string[],
    message: value.message,
  }
}

export function parseActivationReceipt(input: unknown): ActivationParseResult<ActivationReceipt> {
  const diagnostics: Diagnostic[] = []
  const fail = (field: string, message: string): void => {
    diagnostics.push(diagnostic("receipt-malformed", message, field))
  }
  if (!isRecord(input)) {
    fail("receipt", "receipt must be a JSON object")
    return { value: null, diagnostics: sortDiagnostics(diagnostics) }
  }
  if (input.kind !== ACTIVATION_RECEIPT_KIND) {
    diagnostics.push(
      diagnostic(
        "receipt-version-incompatible",
        `receipt kind must be ${ACTIVATION_RECEIPT_KIND}; incompatible kind/version`,
        "kind",
      ),
    )
  }
  if (input.version !== ACTIVATION_SCHEMA_VERSION) {
    diagnostics.push(
      diagnostic(
        "receipt-version-incompatible",
        `receipt version must be ${ACTIVATION_SCHEMA_VERSION}; unsupported future/incompatible version`,
        "version",
      ),
    )
  }
  if (input.status !== "applied" && input.status !== "rolled_back" && input.status !== "failed") {
    fail("status", "receipt status must be applied, rolled_back or failed")
  }
  if (!isNonEmptyString(input.createdAt)) fail("createdAt", "receipt createdAt must be a non-empty string")
  if (!isNonEmptyString(input.planDigest)) fail("planDigest", "receipt planDigest must be a non-empty string")
  const approval = parseSealedApproval(input.approval)
  if (!approval) fail("approval", "receipt approval must carry planDigest and yes: true")
  else if (isNonEmptyString(input.planDigest) && approval.planDigest !== input.planDigest) {
    fail("approval", "receipt approval planDigest must equal the receipt planDigest")
  }
  if (!isNonEmptyString(input.backupPath)) fail("backupPath", "receipt backupPath must be a non-empty string")
  if (!isNonEmptyString(input.backupDigest)) fail("backupDigest", "receipt backupDigest must be a non-empty string")

  const operations: ActivationReceiptOperation[] = []
  if (!Array.isArray(input.operations)) {
    fail("operations", "receipt operations must be an array")
  } else {
    input.operations.forEach((raw, index) => {
      const operation = parseReceiptOperation(raw)
      if (!operation) {
        fail(`operations[${index}]`, "receipt operation is malformed")
        return
      }
      operations.push(operation)
    })
  }

  let summary: ActivationSummary | null = null
  if (!isRecord(input.summary)) {
    fail("summary", "receipt summary must be an object")
  } else {
    const keys = ["created", "replaced", "skipped", "preserved"] as const
    let validSummary = true
    for (const key of keys) {
      const value = input.summary[key]
      if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
        fail(`summary.${key}`, `receipt summary.${key} must be a non-negative integer`)
        validSummary = false
      }
    }
    if (validSummary) {
      summary = {
        created: input.summary.created as number,
        replaced: input.summary.replaced as number,
        skipped: input.summary.skipped as number,
        preserved: input.summary.preserved as number,
      }
      const expected = summarizeOperations(operations)
      if (
        summary.created !== expected.created ||
        summary.replaced !== expected.replaced ||
        summary.skipped !== expected.skipped ||
        summary.preserved !== expected.preserved
      ) {
        fail("summary", "receipt summary does not match operations")
      }
    }
  }

  let postimage: ActivationPostimage | null = null
  if (!isRecord(input.postimage)) {
    fail("postimage", "receipt postimage must be an object")
  } else {
    postimage = parsePostimage(input.postimage)
    if (!postimage) fail("postimage", "receipt postimage is malformed")
  }
  if (!isNonEmptyString(input.postimageDigest)) {
    fail("postimageDigest", "receipt postimageDigest must be a non-empty string")
  } else if (postimage && input.postimageDigest !== activationDigest(postimage)) {
    fail("postimageDigest", "receipt postimageDigest does not match postimage")
  }

  let rollback: ActivationRollbackRecord | null = null
  if (input.rollback !== null && input.rollback !== undefined) {
    if (!isRecord(input.rollback)) {
      fail("rollback", "receipt rollback must be an object or null")
    } else {
      const rawRollback = input.rollback
      if (!isNonEmptyString(rawRollback.createdAt)) {
        fail("rollback.createdAt", "rollback createdAt must be a non-empty string")
      }
      const rollbackOperations: ActivationRollbackOperation[] = []
      if (!Array.isArray(rawRollback.operations)) {
        fail("rollback.operations", "rollback operations must be an array")
      } else {
        rawRollback.operations.forEach((raw, index) => {
          const operation = parseRollbackOperation(raw)
          if (!operation) {
            fail(`rollback.operations[${index}]`, "rollback operation is malformed")
            return
          }
          rollbackOperations.push(operation)
        })
      }
      const rollbackPostimage = parsePostimage(rawRollback.postimage)
      if (!rollbackPostimage) fail("rollback.postimage", "rollback postimage is malformed")
      if (!isNonEmptyString(rawRollback.postimageDigest)) {
        fail("rollback.postimageDigest", "rollback postimageDigest must be a non-empty string")
      } else if (
        rollbackPostimage &&
        rawRollback.postimageDigest !== activationDigest(rollbackPostimage)
      ) {
        fail("rollback.postimageDigest", "rollback postimageDigest does not match postimage")
      }
      if (
        isNonEmptyString(rawRollback.createdAt) &&
        rollbackPostimage &&
        isNonEmptyString(rawRollback.postimageDigest) &&
        rawRollback.postimageDigest === activationDigest(rollbackPostimage) &&
        Array.isArray(rawRollback.operations) &&
        rawRollback.operations.length === rollbackOperations.length
      ) {
        rollback = {
          createdAt: rawRollback.createdAt,
          operations: rollbackOperations,
          postimage: rollbackPostimage,
          postimageDigest: rawRollback.postimageDigest,
        }
      }
    }
  }

  let error: string | null = null
  if (input.error === null || input.error === undefined) {
    error = null
  } else if (typeof input.error === "string") {
    error = input.error
  } else {
    fail("error", "receipt error must be a string or null")
  }

  if (input.status === "rolled_back" && rollback === null) {
    fail("rollback", "rolled_back receipt requires a rollback record")
  }
  if (input.status !== "rolled_back" && rollback !== null) {
    fail("rollback", "receipt rollback must be null unless status is rolled_back")
  }
  if (input.status === "failed" && !isNonEmptyString(error)) {
    fail("error", "failed receipt requires a non-empty error")
  }
  if (input.status !== "failed" && error !== null) {
    fail("error", "receipt error must be null unless status is failed")
  }

  let recovery: ActivationRecoveryRecord | undefined
  if (input.recovery !== undefined) {
    if (input.status !== "failed") {
      fail("recovery", "receipt recovery fields are only allowed when status is failed")
    }
    const parsedRecovery = parseRecoveryRecord(input.recovery)
    if (!parsedRecovery) fail("recovery", "receipt recovery is malformed")
    else recovery = parsedRecovery
  }

  if (diagnostics.length > 0) return { value: null, diagnostics: sortDiagnostics(diagnostics) }
  const base: Omit<ActivationReceipt, "digest"> = {
    kind: ACTIVATION_RECEIPT_KIND,
    version: ACTIVATION_SCHEMA_VERSION,
    status: input.status as ActivationReceiptStatus,
    createdAt: input.createdAt as string,
    planDigest: input.planDigest as string,
    approval: approval as SealedApproval,
    backupPath: input.backupPath as string,
    backupDigest: input.backupDigest as string,
    operations,
    summary: summary as ActivationSummary,
    postimage: postimage as ActivationPostimage,
    postimageDigest: input.postimageDigest as string,
    rollback,
    error,
    ...(recovery ? { recovery } : {}),
  }
  if (typeof input.digest !== "string" || input.digest !== activationDigest(base)) {
    return {
      value: null,
      diagnostics: [diagnostic("receipt-malformed", "receipt digest does not match its content", "digest")],
    }
  }
  return { value: sealReceipt(base), diagnostics: [] }
}

function sealJournal(base: Omit<ActivationJournal, "digest">): ActivationJournal {
  return { ...base, digest: activationDigest(base) }
}

export function journalOperationsFromBackup(backup: ActivationBackup): ActivationJournalOperation[] {
  return backup.targets.map((entry) => ({
    target: entry.target,
    host: entry.host,
    skillId: entry.skillId,
    action: entry.action,
    source: entry.source,
    preimage: entry.preimage,
    postimage: {
      kind: "symlink",
      target: entry.source,
      skillId: entry.skillId,
      managed: true,
      dangling: false,
    },
  }))
}

export function buildActivationJournal(input: {
  createdAt: string
  receipt: ActivationReceipt | null
  backup: ActivationBackup
  phase: ActivationJournalPhase
  previous?: ActivationJournalPrevious
}): ActivationJournal {
  const operations = journalOperationsFromBackup(input.backup)
  const postimage = input.receipt
    ? input.receipt.postimage
    : buildPostimageForTargets(input.backup.targets)
  const base: Omit<ActivationJournal, "digest"> = {
    kind: ACTIVATION_JOURNAL_KIND,
    version: ACTIVATION_JOURNAL_VERSION,
    createdAt: input.createdAt,
    planDigest: input.receipt ? input.receipt.planDigest : input.backup.planDigest,
    approval: input.receipt ? input.receipt.approval : input.backup.approval,
    backupPath: ACTIVATION_BACKUP_PATH,
    backupDigest: input.backup.digest,
    phase: input.phase,
    operations,
    postimage,
    postimageDigest: activationDigest(postimage),
    previous: input.previous ?? { receipt: null, backup: null },
  }
  return sealJournal(base)
}

export function withActivationJournalPhase(
  journal: ActivationJournal,
  phase: ActivationJournalPhase,
  previousOverride?: ActivationJournalPrevious,
): ActivationJournal {
  const base: Omit<ActivationJournal, "digest"> = {
    kind: journal.kind,
    version: journal.version,
    createdAt: journal.createdAt,
    planDigest: journal.planDigest,
    approval: journal.approval,
    backupPath: journal.backupPath,
    backupDigest: journal.backupDigest,
    phase,
    operations: journal.operations,
    postimage: journal.postimage,
    postimageDigest: journal.postimageDigest,
    previous: previousOverride ?? journal.previous,
  }
  return sealJournal(base)
}

const LOG_PHASES: readonly ActivationJournalPhase[] = [
  "prepared",
  "mutating",
  "applied",
  "failed",
  "rolling-back",
  "rolled-back",
]

function parseJournalOperation(
  raw: unknown,
  index: number,
  fail: (field: string, message: string) => void,
): ActivationJournalOperation | null {
  const field = `operations[${index}]`
  if (!isRecord(raw)) {
    fail(field, "journal operation must be an object")
    return null
  }
  let ok = true
  if (!isNonEmptyString(raw.target)) {
    fail(`${field}.target`, "journal operation target must be non-empty")
    ok = false
  }
  if (!isNonEmptyString(raw.host)) {
    fail(`${field}.host`, "journal operation host must be non-empty")
    ok = false
  }
  if (!isNonEmptyString(raw.skillId)) {
    fail(`${field}.skillId`, "journal operation skillId must be non-empty")
    ok = false
  }
  if (raw.action !== "create-link" && raw.action !== "replace-managed") {
    fail(`${field}.action`, "journal operation action must be create-link or replace-managed")
    ok = false
  }
  if (!isSafeActivationSource(typeof raw.source === "string" ? raw.source : null)) {
    fail(`${field}.source`, "journal operation source must be a non-empty path string")
    ok = false
  }
  const preimage = parseActivationPreimage(raw.preimage)
  if (!preimage) {
    fail(`${field}.preimage`, "journal operation preimage is malformed")
    ok = false
  }
  if (raw.action === "create-link" && preimage && preimage.kind !== "missing") {
    fail(`${field}.preimage`, "create-link journal preimage must be missing")
    ok = false
  }
  if (raw.action === "replace-managed" && preimage && preimage.kind !== "symlink") {
    fail(`${field}.preimage`, "replace-managed journal preimage must be a symlink")
    ok = false
  }
  const postimage = parseActivationPreimage(raw.postimage)
  if (!postimage) {
    fail(`${field}.postimage`, "journal operation postimage is malformed")
    ok = false
  } else if (
    postimage.kind !== "symlink" ||
    postimage.managed !== true ||
    typeof raw.source !== "string" ||
    postimage.target !== raw.source ||
    !isNonEmptyString(raw.skillId) ||
    postimage.skillId !== raw.skillId
  ) {
    fail(`${field}.postimage`, "journal operation postimage must be the managed symlink to source")
    ok = false
  }
  if (!ok || !preimage || !postimage) return null
  if (raw.action !== "create-link" && raw.action !== "replace-managed") return null
  return {
    target: raw.target as string,
    host: raw.host as string,
    skillId: raw.skillId as string,
    action: raw.action,
    source: raw.source as string,
    preimage,
    postimage,
  }
}

export function parseActivationJournal(input: unknown): ActivationParseResult<ActivationJournal> {
  const diagnostics: Diagnostic[] = []
  const fail = (field: string, message: string): void => {
    diagnostics.push(diagnostic("journal-malformed", message, field))
  }
  if (!isRecord(input)) {
    fail("journal", "journal must be a JSON object")
    return { value: null, diagnostics: sortDiagnostics(diagnostics) }
  }
  if (input.kind !== ACTIVATION_JOURNAL_KIND) {
    diagnostics.push(
      diagnostic(
        "journal-version-incompatible",
        `journal kind must be ${ACTIVATION_JOURNAL_KIND}; incompatible kind/version`,
        "kind",
      ),
    )
  }
  if (input.version !== ACTIVATION_JOURNAL_VERSION) {
    diagnostics.push(
      diagnostic(
        "journal-version-incompatible",
        `journal version must be ${ACTIVATION_JOURNAL_VERSION}; unsupported future/incompatible version`,
        "version",
      ),
    )
  }
  if (!isNonEmptyString(input.createdAt)) fail("createdAt", "journal createdAt must be a non-empty string")
  if (!isNonEmptyString(input.planDigest)) fail("planDigest", "journal planDigest must be a non-empty string")
  const approval = parseSealedApproval(input.approval)
  if (!approval) fail("approval", "journal approval must carry planDigest and yes: true")
  else if (isNonEmptyString(input.planDigest) && approval.planDigest !== input.planDigest) {
    fail("approval", "journal approval planDigest must equal the journal planDigest")
  }
  if (input.backupPath !== ACTIVATION_BACKUP_PATH) {
    fail("backupPath", `journal backupPath must be ${ACTIVATION_BACKUP_PATH}`)
  }
  if (!isNonEmptyString(input.backupDigest)) {
    fail("backupDigest", "journal backupDigest must be a non-empty string")
  }
  if (!LOG_PHASES.includes(input.phase as ActivationJournalPhase)) {
    fail("phase", `journal phase must be one of ${LOG_PHASES.join(", ")}`)
  }
  const operations: ActivationJournalOperation[] = []
  if (!Array.isArray(input.operations) || input.operations.length === 0) {
    fail("operations", "journal operations must be a non-empty array")
  } else {
    const seen = new Set<string>()
    input.operations.forEach((raw, index) => {
      const operation = parseJournalOperation(raw, index, fail)
      if (!operation) return
      if (seen.has(operation.target)) {
        fail(`operations[${index}].target`, `journal contains duplicate target ${operation.target}`)
        return
      }
      seen.add(operation.target)
      operations.push(operation)
    })
  }
  let postimage: ActivationPostimage | null = null
  if (!isRecord(input.postimage)) {
    fail("postimage", "journal postimage must be an object")
  } else {
    postimage = parsePostimage(input.postimage)
    if (!postimage) fail("postimage", "journal postimage is malformed")
  }
  if (!isNonEmptyString(input.postimageDigest)) {
    fail("postimageDigest", "journal postimageDigest must be a non-empty string")
  } else if (postimage && input.postimageDigest !== activationDigest(postimage)) {
    fail("postimageDigest", "journal postimageDigest does not match postimage")
  }
  const expectedPostimageMap: Record<string, ActivationPreimage> = {}
  for (const operation of operations) expectedPostimageMap[operation.target] = operation.postimage
  const expectedPostimage = sortedPostimage(expectedPostimageMap)
  if (postimage && operations.length > 0 && canonicalJson(postimage) !== canonicalJson(expectedPostimage)) {
    fail("postimage", "journal postimage must match the operation postimages")
  }
  let previous: ActivationJournalPrevious | null = null
  if (!isRecord(input.previous)) {
    fail("previous", "journal previous state must be an object")
  } else {
    const rawPrevious = input.previous
    let previousReceipt: ActivationReceipt | null = null
    let previousBackup: ActivationBackup | null = null
    let previousOk = true
    if (rawPrevious.receipt === null) {
      previousReceipt = null
    } else if (rawPrevious.receipt === undefined) {
      fail("previous.receipt", "journal previous receipt must be null or an activation receipt")
      previousOk = false
    } else {
      const parsed = parseActivationReceipt(rawPrevious.receipt)
      if (!parsed.value) {
        fail("previous.receipt", "journal previous receipt is malformed or version-incompatible")
        previousOk = false
      } else {
        previousReceipt = parsed.value
      }
    }
    if (rawPrevious.backup === null) {
      previousBackup = null
    } else if (rawPrevious.backup === undefined) {
      fail("previous.backup", "journal previous backup must be null or an activation backup")
      previousOk = false
    } else {
      const parsed = parseActivationBackup(rawPrevious.backup)
      if (!parsed.value) {
        fail("previous.backup", "journal previous backup is malformed or version-incompatible")
        previousOk = false
      } else {
        previousBackup = parsed.value
      }
    }
    if (previousOk) previous = { receipt: previousReceipt, backup: previousBackup }
  }
  if (diagnostics.length > 0) return { value: null, diagnostics: sortDiagnostics(diagnostics) }
  const base: Omit<ActivationJournal, "digest"> = {
    kind: ACTIVATION_JOURNAL_KIND,
    version: ACTIVATION_JOURNAL_VERSION,
    createdAt: input.createdAt as string,
    planDigest: input.planDigest as string,
    approval: approval as SealedApproval,
    backupPath: ACTIVATION_BACKUP_PATH,
    backupDigest: input.backupDigest as string,
    phase: input.phase as ActivationJournalPhase,
    operations,
    postimage: postimage as ActivationPostimage,
    postimageDigest: input.postimageDigest as string,
    previous: previous as ActivationJournalPrevious,
  }
  if (typeof input.digest !== "string" || input.digest !== activationDigest(base)) {
    return {
      value: null,
      diagnostics: [diagnostic("journal-malformed", "journal digest does not match its content", "digest")],
    }
  }
  return { value: sealJournal(base), diagnostics: [] }
}

function receiptMatchesJournal(
  journal: ActivationJournal,
  receipt: ActivationReceipt | null,
  status: ActivationReceiptStatus,
): boolean {
  return (
    receipt !== null &&
    receipt.status === status &&
    receipt.planDigest === journal.planDigest &&
    receipt.backupDigest === journal.backupDigest
  )
}

export function assessActivationJournal(
  journal: ActivationJournal,
  receipt: ActivationReceipt | null,
  backup: ActivationBackup | null,
): ActivationJournalAssessment {
  if (journal.phase === "prepared" || journal.phase === "mutating") {
    if (receiptMatchesJournal(journal, receipt, "applied")) {
      return {
        state: "applied",
        incomplete: false,
        recoveryRequired: false,
        active: false,
        reason: `receipt confirms completion despite journal phase ${journal.phase}`,
      }
    }
    return {
      state: "incomplete",
      incomplete: true,
      recoveryRequired: true,
      active: true,
      reason: `journal phase ${journal.phase}; transaction was interrupted before an applied receipt`,
    }
  }
  if (journal.phase === "rolling-back") {
    if (receiptMatchesJournal(journal, receipt, "rolled_back")) {
      return {
        state: "rolled-back",
        incomplete: false,
        recoveryRequired: false,
        active: false,
        reason: "receipt confirms rollback completion despite rolling-back journal phase",
      }
    }
    return {
      state: "incomplete",
      incomplete: true,
      recoveryRequired: true,
      active: true,
      reason: "journal phase rolling-back; rollback was interrupted before a rolled_back receipt",
    }
  }
  if (journal.phase === "applied") {
    if (
      receiptMatchesJournal(journal, receipt, "applied") &&
      (backup === null || backup.digest === journal.backupDigest)
    ) {
      return {
        state: "applied",
        incomplete: false,
        recoveryRequired: false,
        active: false,
        reason: "applied journal matches the applied receipt and backup",
      }
    }
    return {
      state: "recovery-required",
      incomplete: true,
      recoveryRequired: true,
      active: false,
      reason: "applied journal has no matching applied receipt/backup; recovery-required",
    }
  }
  if (journal.phase === "failed") {
    return {
      state: "failed",
      incomplete: false,
      recoveryRequired: false,
      active: false,
      reason: "journal records a failed transaction",
    }
  }
  return {
    state: "rolled-back",
    incomplete: false,
    recoveryRequired: false,
    active: false,
    reason: "journal records a rolled-back transaction",
  }
}

function recoveryObservationMatchesPostimage(
  expected: ActivationRecoveryExpected,
  observed: ActivationRecoveryObserved,
): boolean {
  return recoveryObservationMatches(expected, observed)
}

export function classifyActivationTargetObservation(input: {
  expectedPreimage: ActivationRecoveryExpected | null
  expectedPostimage: ActivationRecoveryExpected | null
  observed: ActivationRecoveryObserved | null
}): {
  state: ActivationDoctorTarget["state"]
  verified: boolean
  error: string | null
} {
  if (input.observed === null) {
    return { state: "unknown", verified: false, error: null }
  }
  if (input.observed.kind === "unreadable") {
    return { state: "unreadable", verified: false, error: input.observed.error }
  }
  if (
    input.expectedPreimage !== null &&
    recoveryObservationMatches(input.expectedPreimage, input.observed)
  ) {
    return { state: "preimage", verified: true, error: null }
  }
  if (
    input.expectedPostimage !== null &&
    recoveryObservationMatchesPostimage(input.expectedPostimage, input.observed)
  ) {
    return { state: "applied-postimage", verified: true, error: null }
  }
  return { state: "unexpected", verified: false, error: null }
}

function uniqueErrors(errors: readonly (string | null | undefined)[]): string[] {
  const result: string[] = []
  for (const item of errors) {
    if (typeof item === "string" && item.length > 0 && !result.includes(item)) result.push(item)
  }
  return result
}

export function reconcileActivationJournal(input: {
  journal: ActivationJournal
  observations: Record<string, ActivationRecoveryObserved>
  errors?: readonly string[]
}): ActivationReconciliationRecord {
  const sortedOperations = [...input.journal.operations].sort((a, b) =>
    a.target < b.target ? -1 : a.target > b.target ? 1 : 0,
  )
  const targets: ActivationReconciliationTargetResult[] = sortedOperations.map((operation) => {
    const observed: ActivationRecoveryObserved = input.observations[operation.target] ?? {
      kind: "unreadable",
      error: `no observation supplied for target ${operation.target}`,
    }
    const expectedPreimage = recoveryExpectedFromPreimage(operation.preimage)
    const expectedPostimage: ActivationRecoveryExpected = { kind: "symlink", target: operation.source }
    const classified = classifyActivationTargetObservation({
      expectedPreimage,
      expectedPostimage,
      observed,
    })
    const state =
      classified.state === "applied-postimage"
        ? "postimage"
        : classified.state === "unknown"
          ? "unexpected"
          : classified.state
    const error = classified.error
    return {
      target: operation.target,
      verified: state === "preimage" && error === null,
      expected: expectedPreimage,
      observed,
      error,
      action: operation.action,
      source: operation.source,
      expectedPostimage,
      state,
    }
  })
  const preimageTargets = targets.filter((item) => item.state === "preimage").map((item) => item.target)
  const postimageTargets = targets.filter((item) => item.state === "postimage").map((item) => item.target)
  const unexpectedTargets = targets.filter((item) => item.state === "unexpected").map((item) => item.target)
  const unreadableTargets = targets.filter((item) => item.state === "unreadable").map((item) => item.target)
  const affectedTargets = targets.filter((item) => !item.verified).map((item) => item.target)
  const errors = uniqueErrors([...(input.errors ?? []), ...targets.map((item) => item.error)])
  const decision: ActivationReconciliationRecord["decision"] =
    unexpectedTargets.length > 0 || unreadableTargets.length > 0
      ? "recovery-required"
      : postimageTargets.length === 0
        ? "noop"
        : "restore"
  const safeToRestore = decision !== "recovery-required"
  const verified = decision === "noop"
  const outcome: "verified" | "recovery-required" = verified ? "verified" : "recovery-required"
  const nextSteps =
    decision === "noop"
      ? [
          "All transaction targets match the recorded preimage; no files need to change.",
          "Inspect .peritia/activation/journal.json and .peritia/activation/receipt.json before the next activation command.",
        ]
      : decision === "restore"
        ? [
            `Inspect each target with ls -la and readlink; ${postimageTargets.length} target(s) still match the applied postimage and can be restored to the recorded preimage.`,
            "Run peritia activation rollback --project <project> to restore only matching targets to the preimage; unexpected/unreadable targets are never overwritten.",
            "Re-run peritia doctor --project <project> after rollback to confirm the activation state.",
          ]
        : [
            "Inspect each affected target with ls -la and readlink before any further activation command.",
            "Restore each affected target to the recorded preimage (or the applied postimage for rollback recovery) manually; nothing is repaired automatically.",
            "Re-run peritia doctor --project <project>, then peritia activation rollback only after every affected target matches the expected state.",
          ]
  const message =
    decision === "noop"
      ? `verified restoration: all ${targets.length} transaction target(s) match the recorded preimage`
      : decision === "restore"
        ? `recovery-required: ${postimageTargets.length} transaction target(s) can be restored to preimage; rollback reconciliation required`
        : `recovery-required: ${affectedTargets.length} of ${targets.length} transaction target(s) are unexpected or unreadable`
  return {
    outcome,
    verified,
    expectedState: "preimage",
    decision,
    safeToRestore,
    preimageTargets,
    postimageTargets,
    unexpectedTargets,
    unreadableTargets,
    targets,
    affectedTargets,
    errors,
    nextSteps,
    message,
  }
}

function diagnosticText(diagnostics: readonly Diagnostic[]): string {
  return diagnostics.map((item) => `${item.code}: ${item.message}`).join("; ")
}

export function summarizeActivationState(input: ActivationDoctorInput): ActivationDoctorStatus {
  const brokenErrors: string[] = uniqueErrors([input.stateDirError])
  const fileErrors: string[] = uniqueErrors([
    input.receipt.error,
    input.backup.error,
    input.journal.error,
  ])
  brokenErrors.push(...fileErrors)
  let parsedReceipt: ActivationReceipt | null = null
  let parsedBackup: ActivationBackup | null = null
  let parsedJournal: ActivationJournal | null = null
  let receiptError: string | null = input.receipt.exists ? input.receipt.error : null
  let backupError: string | null = input.backup.exists ? input.backup.error : null
  let journalError: string | null = input.journal.exists ? input.journal.error : null

  if (input.receipt.exists && receiptError === null) {
    if (input.receipt.value === null) {
      receiptError = "receipt file has no parsed JSON value"
    } else {
      const parsed = parseActivationReceipt(input.receipt.value)
      if (!parsed.value) {
        receiptError = diagnosticText(parsed.diagnostics)
      } else {
        parsedReceipt = parsed.value
      }
    }
    if (receiptError) brokenErrors.push(`receipt: ${receiptError}`)
  }
  if (input.backup.exists && backupError === null) {
    if (input.backup.value === null) {
      backupError = "backup file has no parsed JSON value"
    } else {
      const parsed = parseActivationBackup(input.backup.value)
      if (!parsed.value) {
        backupError = diagnosticText(parsed.diagnostics)
      } else {
        parsedBackup = parsed.value
      }
    }
    if (backupError) brokenErrors.push(`backup: ${backupError}`)
  }
  if (input.journal.exists && journalError === null) {
    if (input.journal.value === null) {
      journalError = "journal file has no parsed JSON value"
    } else {
      const parsed = parseActivationJournal(input.journal.value)
      if (!parsed.value) {
        journalError = diagnosticText(parsed.diagnostics)
      } else {
        parsedJournal = parsed.value
      }
    }
    if (journalError) brokenErrors.push(`journal: ${journalError}`)
  }
  const verifiedFailedWithoutBackup =
    parsedReceipt?.status === "failed" &&
    parsedReceipt.recovery?.outcome === "verified" &&
    !input.backup.exists
  if (parsedReceipt && !input.backup.exists && !verifiedFailedWithoutBackup) {
    brokenErrors.push("backup-missing: activation receipt exists but backup.json is missing")
  }
  const journalAssessment = parsedJournal
    ? assessActivationJournal(parsedJournal, parsedReceipt, parsedBackup)
    : null
  const journalIncomplete = journalAssessment ? journalAssessment.incomplete : false
  const journalRecoveryRequired = journalAssessment ? journalAssessment.recoveryRequired : false
  const journalActive = journalAssessment ? journalAssessment.active : false
  const journalMatchesAppliedReceipt =
    parsedJournal !== null &&
    parsedReceipt?.status === "applied" &&
    parsedJournal.planDigest === parsedReceipt.planDigest &&
    parsedJournal.backupDigest === parsedReceipt.backupDigest
  const journalFailedOtherTransaction =
    parsedJournal?.phase === "failed" &&
    parsedReceipt?.status === "applied" &&
    !journalMatchesAppliedReceipt

  const targetRecords = new Map<
    string,
    {
      expectedPreimage: ActivationRecoveryExpected | null
      expectedPostimage: ActivationRecoveryExpected | null
    }
  >()
  const ensureTarget = (target: string) => {
    if (!isSafeRelativeActivationTarget(target)) return
    if (!targetRecords.has(target)) {
      targetRecords.set(target, { expectedPreimage: null, expectedPostimage: null })
    }
  }
  if (!journalFailedOtherTransaction) {
    for (const operation of parsedJournal?.operations ?? []) {
      if (!isSafeRelativeActivationTarget(operation.target)) continue
      ensureTarget(operation.target)
      const record = targetRecords.get(operation.target)
      if (record) {
        record.expectedPreimage = recoveryExpectedFromPreimage(operation.preimage)
        record.expectedPostimage = { kind: "symlink", target: operation.source }
      }
    }
  }
  for (const entry of parsedBackup?.targets ?? []) {
    if (!isSafeRelativeActivationTarget(entry.target)) continue
    ensureTarget(entry.target)
    const record = targetRecords.get(entry.target)
    if (record) {
      if (!record.expectedPreimage) record.expectedPreimage = recoveryExpectedFromPreimage(entry.preimage)
      if (!record.expectedPostimage) record.expectedPostimage = { kind: "symlink", target: entry.source }
    }
  }
  for (const [target, preimage] of Object.entries(parsedReceipt?.postimage.targets ?? {})) {
    if (!isSafeRelativeActivationTarget(target)) continue
    ensureTarget(target)
    const record = targetRecords.get(target)
    if (record && preimage.kind === "symlink" && !record.expectedPostimage) {
      record.expectedPostimage = { kind: "symlink", target: preimage.target }
    }
  }
  for (const target of parsedReceipt?.recovery?.targets ?? []) {
    ensureTarget(target.target)
  }

  const targetEntries = [...targetRecords.entries()].sort((a, b) =>
    a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0,
  )
  const targets: ActivationDoctorTarget[] = targetEntries.map(([target, record]) => {
    const observed = input.observed[target] ?? null
    const classified = classifyActivationTargetObservation({
      expectedPreimage: record.expectedPreimage,
      expectedPostimage: record.expectedPostimage,
      observed,
    })
    return {
      target,
      observed,
      expectedPreimage: record.expectedPreimage,
      expectedPostimage: record.expectedPostimage,
      state: classified.state,
      verified: classified.verified,
      error: classified.error,
    }
  })

  const reconciliation =
    parsedJournal && journalAssessment && (journalIncomplete || journalRecoveryRequired)
      ? reconcileActivationJournal({
          journal: parsedJournal,
          observations: input.observed,
          errors: uniqueErrors([...brokenErrors, ...(input.errors ?? [])]),
        })
      : null

  const baseStatus: ActivationDoctorStatus["status"] =
    brokenErrors.length > 0
      ? "broken"
      : journalIncomplete || journalRecoveryRequired
        ? "incomplete-journal"
        : parsedReceipt
          ? parsedReceipt.status === "failed"
            ? parsedReceipt.recovery?.outcome === "verified"
              ? "verified-recovery"
              : parsedReceipt.recovery?.outcome === "recovery-required"
                ? "recovery-required"
                : "failed"
            : parsedReceipt.status === "applied"
              ? "applied"
              : "rolled_back"
          : parsedJournal
            ? parsedJournal.phase === "failed"
              ? "failed"
              : parsedJournal.phase === "rolled-back"
                ? "rolled_back"
                : parsedJournal.phase === "applied"
                  ? "incomplete-journal"
                  : "incomplete-journal"
            : "inactive"

  const failedRollbackMismatches =
    baseStatus === "applied" &&
    parsedJournal?.phase === "failed" &&
    journalMatchesAppliedReceipt &&
    parsedJournal.previous.receipt === null &&
    parsedJournal.previous.backup === null
      ? targets
          .filter((item) => item.state !== "applied-postimage")
          .map((item) => item.target)
      : []
  const rollbackFailedRecovery = failedRollbackMismatches.length > 0
  const status: ActivationDoctorStatus["status"] = rollbackFailedRecovery
    ? "recovery-required"
    : baseStatus
  const desiredState: "preimage" | "postimage" | null =
    status === "applied" || (status === "recovery-required" && rollbackFailedRecovery)
      ? "postimage"
      : status === "rolled_back" ||
          status === "failed" ||
          status === "verified-recovery" ||
          status === "recovery-required" ||
          status === "incomplete-journal"
        ? "preimage"
        : null
  let affectedTargets: string[] = []
  if (reconciliation) {
    affectedTargets = reconciliation.affectedTargets
  } else if (status === "recovery-required" || status === "verified-recovery" || status === "failed") {
    if (rollbackFailedRecovery) {
      affectedTargets = failedRollbackMismatches
    } else {
      affectedTargets = parsedReceipt?.recovery
        ? [...parsedReceipt.recovery.affectedTargets]
        : desiredState === "preimage"
          ? targets.filter((item) => item.state !== "preimage").map((item) => item.target)
          : []
    }
  } else if (desiredState !== null) {
    const wanted = desiredState === "postimage" ? "applied-postimage" : "preimage"
    affectedTargets = targets.filter((item) => item.state !== wanted).map((item) => item.target)
  }

  let nextSteps: string[]
  if (status === "broken") {
    nextSteps = [
      "Inspect .peritia/activation/{backup,receipt,journal}.json and the actual target links with ls -la and readlink; nothing is repaired automatically.",
      "Do not edit or delete state files blindly; use the manual inspect-first runbook in docs/analysis/profiles/activation-recovery.md.",
      "Run peritia doctor --project <project> after understanding the broken state before any peritia activation apply or rollback.",
    ]
  } else if (status === "incomplete-journal" && reconciliation) {
    nextSteps = [...reconciliation.nextSteps]
  } else if (status === "verified-recovery") {
    nextSteps = parsedReceipt?.recovery?.nextSteps?.length
      ? [...parsedReceipt.recovery.nextSteps]
      : ["Inspect the original error, then re-run peritia activation plan or the failed activation command when ready."]
  } else if (status === "recovery-required") {
    if (rollbackFailedRecovery) {
      nextSteps = [
        "Inspect each affected target with ls -la and readlink; the failed rollback left it differing from the applied postimage.",
        "Restore each affected target to the applied postimage recorded in backup.json manually, or inspect and run peritia activation plan/apply or rollback; nothing is repaired automatically.",
        "Re-run peritia doctor --project <project> after every affected target matches the expected applied postimage.",
      ]
    } else {
      nextSteps = parsedReceipt?.recovery?.nextSteps?.length
        ? [...parsedReceipt.recovery.nextSteps]
        : [
            "Inspect each affected target with ls -la and readlink before any further activation command.",
            "Restore each affected target manually; nothing is repaired automatically.",
            "Re-run peritia doctor --project <project> after every affected target matches its expected state.",
          ]
    }
  } else if (status === "failed") {
    nextSteps = [
      "Inspect the failed activation receipt and backup with ls -la and readlink before re-running activation.",
      "Run peritia activation plan --project <project> and inspect affected targets before applying again.",
    ]
  } else if (status === "applied") {
    nextSteps = [
      "Activation is applied; run peritia activation rollback --project <project> when you want to restore recorded preimages.",
    ]
  } else if (status === "rolled_back") {
    nextSteps = [
      "Activation is rolled back; run peritia activation plan --project <project> before applying again.",
    ]
  } else if (status === "inactive") {
    nextSteps = ["No activation state exists; run peritia activation plan --project <project> before applying."]
  } else {
    nextSteps = [...(reconciliation?.nextSteps ?? [])]
  }

  const errors = uniqueErrors([
    ...brokenErrors,
    ...(parsedReceipt?.recovery?.errors ?? []),
    ...(reconciliation?.errors ?? []),
    ...(input.errors ?? []),
  ])
  const journalPhase = parsedJournal?.phase ?? null
  const summaryParts: string[] = [`status=${status}`]
  if (journalPhase) summaryParts.push(`journal-phase=${journalPhase}`)
  summaryParts.push(`journal-incomplete=${journalIncomplete ? "yes" : "no"}`)
  if (parsedReceipt) {
    summaryParts.push(`receipt-status=${parsedReceipt.status}`)
    if (parsedReceipt.recovery) summaryParts.push(`receipt-recovery=${parsedReceipt.recovery.outcome}`)
  }
  summaryParts.push(`targets=${targets.length}`)
  summaryParts.push(`affected=${affectedTargets.length}`)
  if (journalActive) summaryParts.push("active=yes")
  const summary = summaryParts.join(" ")

  return {
    status,
    active: journalActive || status === "incomplete-journal",
    summary,
    journal: {
      exists: input.journal.exists,
      phase: journalPhase,
      incomplete: journalIncomplete,
      recoveryRequired: journalRecoveryRequired,
      planDigest: parsedJournal?.planDigest ?? null,
      digest: parsedJournal?.digest ?? null,
      error: journalError ?? (journalAssessment && (journalIncomplete || journalRecoveryRequired) ? journalAssessment.reason : null),
    },
    receipt: {
      exists: input.receipt.exists,
      status: parsedReceipt?.status ?? null,
      planDigest: parsedReceipt?.planDigest ?? null,
      digest: parsedReceipt?.digest ?? null,
      verifiedRecovery: parsedReceipt?.recovery?.outcome === "verified",
      recoveryOutcome: parsedReceipt?.recovery?.outcome ?? null,
      error: receiptError,
    },
    backup: {
      exists: input.backup.exists,
      planDigest: parsedBackup?.planDigest ?? null,
      digest: parsedBackup?.digest ?? null,
      error: backupError,
    },
    targets,
    affectedTargets,
    errors,
    nextSteps,
    readOnly: true,
  }
}

export function managedTargetsFromPrior(
  priorReceipt: unknown | null,
  priorBackup: unknown | null,
): string[] {
  if (priorReceipt === null || priorReceipt === undefined) {
    const parsedBackup = parseActivationBackup(priorBackup)
    if (!parsedBackup.value) return []
    return parsedBackup.value.targets
      .map((target) => target.target)
      .sort((a, b) => a.localeCompare(b))
  }
  const parsedReceipt = parseActivationReceipt(priorReceipt)
  if (!parsedReceipt.value) return []
  if (parsedReceipt.value.status === "rolled_back") {
    const restored = parsedReceipt.value.rollback?.postimage.targets ?? {}
    const targets = new Set<string>()
    for (const [target, preimage] of Object.entries(restored)) {
      if (preimage.kind === "symlink" && preimage.managed) targets.add(target)
    }
    return [...targets].sort((a, b) => a.localeCompare(b))
  }
  if (parsedReceipt.value.status !== "applied") return []
  const targets = new Set<string>()
  for (const operation of parsedReceipt.value.operations) {
    if (operation.outcome === "created" || operation.outcome === "replaced") {
      targets.add(operation.target)
    }
  }
  for (const [target, preimage] of Object.entries(parsedReceipt.value.postimage.targets)) {
    if (preimage.kind === "symlink" && preimage.managed) targets.add(target)
  }
  return [...targets].sort((a, b) => a.localeCompare(b))
}

function provesManagedOwnership(
  parsedReceipt: ActivationReceipt | null,
  parsedBackup: ActivationBackup | null,
  priorReceiptPresent: boolean,
  target: string,
): boolean {
  if (priorReceiptPresent) {
    if (!parsedReceipt || parsedReceipt.status !== "applied") return false
    if (
      parsedReceipt.operations.some(
        (operation) =>
          operation.target === target &&
          (operation.outcome === "created" || operation.outcome === "replaced"),
      )
    ) {
      return true
    }
    const postimage = parsedReceipt.postimage.targets[target]
    return Boolean(postimage && postimage.kind === "symlink" && postimage.managed)
  }
  if (!parsedBackup) return false
  return parsedBackup.targets.some((entry) => entry.target === target && entry.managed === true)
}

function outcomeForAction(action: PlanAction): ActivationReceiptOperationOutcome {
  if (action === "create-link") return "created"
  if (action === "replace-managed") return "replaced"
  if (action === "skip") return "skipped"
  if (action === "preserve") return "preserved"
  return "failed"
}

function buildReceiptOperations(operations: PlanOperation[]): ActivationReceiptOperation[] {
  return operations.map((operation) => ({
    action: operation.action,
    outcome: outcomeForAction(operation.action),
    host: operation.host,
    skillId: operation.skillId,
    target: operation.target,
    source: operation.source,
    reason: operation.reason,
  }))
}

function buildPostimageForTargets(
  targets: ActivationBackupTarget[],
): ActivationPostimage {
  const map: Record<string, ActivationPreimage> = {}
  for (const target of targets) {
    map[target.target] = {
      kind: "symlink",
      target: target.source,
      skillId: target.skillId,
      managed: true,
      dangling: false,
    }
  }
  return sortedPostimage(map)
}

function buildBackupBase(
  createdAt: string,
  planDigest: string,
  targets: ActivationBackupTarget[],
): Omit<ActivationBackup, "digest"> {
  return {
    kind: ACTIVATION_BACKUP_KIND,
    version: ACTIVATION_SCHEMA_VERSION,
    createdAt,
    planDigest,
    approval: { planDigest, yes: true },
    targets,
  }
}

export function buildFailedActivationReceipt(input: {
  planDigest: string
  approval: SealedApproval
  createdAt: string
  backupDigest: string
  error: string
  recovery?: ActivationRecoveryRecord
}): ActivationReceipt {
  const postimage: ActivationPostimage = { targets: {} }
  return sealReceipt({
    kind: ACTIVATION_RECEIPT_KIND,
    version: ACTIVATION_SCHEMA_VERSION,
    status: "failed",
    createdAt: input.createdAt,
    planDigest: input.planDigest,
    approval: input.approval,
    backupPath: ACTIVATION_BACKUP_PATH,
    backupDigest: input.backupDigest,
    operations: [],
    summary: emptySummary(),
    postimage,
    postimageDigest: activationDigest(postimage),
    rollback: null,
    error: input.error,
    ...(input.recovery ? { recovery: input.recovery } : {}),
  })
}

export function evaluateActivationApply(input: ActivationApplyInput): ActivationApplyDecision {
  const resolution: CapabilityProfileResolution = resolveCapabilityProfile(input.facts)
  const diagnostics: Diagnostic[] = []
  const approval = input.approval
  const hasDigest = typeof approval.planDigest === "string" && approval.planDigest.length > 0
  const resolvedDigest = resolution.digest

  const parsedPriorReceipt =
    input.prior.receipt !== null && input.prior.receipt !== undefined
      ? parseActivationReceipt(input.prior.receipt).value
      : null
  const parsedPriorBackup =
    input.prior.backup !== null && input.prior.backup !== undefined
      ? parseActivationBackup(input.prior.backup).value
      : null
  const priorReceiptPresent = input.prior.receipt !== null && input.prior.receipt !== undefined

  if (!hasDigest) {
    diagnostics.push(
      diagnostic(
        "approval-plan-digest-missing",
        "apply requires the exact plan digest via --plan-digest <sha256:...>",
      ),
    )
  }
  if (approval.yes !== true) {
    diagnostics.push(
      diagnostic("approval-not-confirmed", "apply requires explicit --yes approval"),
    )
  }

  // Validate the CURRENT resolution first, even when a prior applied receipt
  // exists. A stale digest must never be accepted as an idempotent no-op when
  // the profile/plan has since become blocking, conflicting or requires new
  // operations.
  for (const item of resolution.diagnostics) {
    diagnostics.push(item)
  }
  if (resolution.readiness.blocking) {
    diagnostics.push(
      diagnostic("plan-blocking", "resolution has blocking findings; refusing to apply", null),
    )
  }
  if (resolution.plan.summary.conflict > 0 || resolution.plan.operations.some((op) => op.action === "conflict")) {
    diagnostics.push(
      diagnostic(
        "plan-conflict",
        "resolution contains conflict operations; refusing to apply without overwriting unmanaged targets",
      ),
    )
  }

  const eligibleOperations: PlanOperation[] = []
  for (const operation of resolution.plan.operations) {
    if (operation.action !== "create-link" && operation.action !== "replace-managed") continue
    eligibleOperations.push(operation)
    if (!isSafeNativeTarget(operation.target, operation.host, operation.skillId)) {
      diagnostics.push(
        diagnostic(
          "target-unsafe",
          `target ${operation.target} is not an exact project-local native host root path`,
          operation.target,
        ),
      )
    }
    if (!isSafeActivationSource(operation.source)) {
      diagnostics.push(
        diagnostic(
          "source-unreadable",
          `source for ${operation.target} is missing or unreadable`,
          operation.target,
        ),
      )
    }
    const observed = input.facts.observed.targets[operation.target] ?? { kind: "missing" }
    if (operation.action === "create-link") {
      if (observed.kind !== "missing") {
        diagnostics.push(
          diagnostic(
            "preimage-mismatch",
            `create-link target ${operation.target} is no longer missing; refusing stale preimage`,
            operation.target,
          ),
        )
      }
    } else {
      if (observed.kind !== "symlink" || !observed.managed) {
        diagnostics.push(
          diagnostic(
            "managed-ownership-unproven",
            `replace-managed target ${operation.target} is not an observed managed symlink`,
            operation.target,
          ),
        )
      }
      if (
        !provesManagedOwnership(
          parsedPriorReceipt,
          parsedPriorBackup,
          priorReceiptPresent,
          operation.target,
        )
      ) {
        diagnostics.push(
          diagnostic(
            "managed-ownership-unproven",
            `replace-managed target ${operation.target} has no matching prior receipt/backup ownership`,
            operation.target,
          ),
        )
      }
    }
  }

  const currentErrorDiagnostics = diagnostics.filter((item) => item.severity === "error")
  const idempotentRepeat =
    currentErrorDiagnostics.length === 0 &&
    eligibleOperations.length === 0 &&
    approval.yes === true &&
    hasDigest &&
    parsedPriorReceipt !== null &&
    parsedPriorReceipt.status === "applied" &&
    parsedPriorReceipt.planDigest === approval.planDigest &&
    postimageMatches(parsedPriorReceipt.postimage, input.facts.observed)

  if (idempotentRepeat && parsedPriorReceipt) {
    return {
      decision: "noop",
      planDigest: parsedPriorReceipt.planDigest,
      resolutionDigest: resolvedDigest,
      diagnostics: sortDiagnostics(diagnostics),
      operations: resolution.plan.operations,
      summary: emptySummary(),
      transaction: null,
      existingReceipt: parsedPriorReceipt,
      idempotent: true,
      noopReason: "idempotent",
    }
  }

  if (hasDigest && approval.planDigest !== resolvedDigest) {
    diagnostics.push(
      diagnostic(
        "plan-digest-mismatch",
        `plan digest ${approval.planDigest} does not match current resolution digest ${resolvedDigest}`,
      ),
    )
  }

  const errorDiagnostics = diagnostics.filter((item) => item.severity === "error")
  if (errorDiagnostics.length > 0) {
    return {
      decision: "refused",
      planDigest: hasDigest && approval.planDigest !== null ? approval.planDigest : resolvedDigest,
      resolutionDigest: resolvedDigest,
      diagnostics: sortDiagnostics(diagnostics),
      operations: resolution.plan.operations,
      summary: emptySummary(),
      transaction: null,
      existingReceipt: parsedPriorReceipt,
      idempotent: false,
      noopReason: null,
    }
  }

  const receiptOperations = buildReceiptOperations(resolution.plan.operations)
  if (eligibleOperations.length === 0) {
    return {
      decision: "noop",
      planDigest: resolvedDigest,
      resolutionDigest: resolvedDigest,
      diagnostics: sortDiagnostics(diagnostics),
      operations: resolution.plan.operations,
      summary: summarizeOperations(receiptOperations),
      transaction: null,
      existingReceipt: parsedPriorReceipt,
      idempotent: false,
      noopReason: "skip-only",
    }
  }

  const targets: ActivationBackupTarget[] = eligibleOperations.map((operation) => {
    const observed = input.facts.observed.targets[operation.target] ?? { kind: "missing" }
    return {
      target: operation.target,
      host: operation.host,
      skillId: operation.skillId,
      action: operation.action === "create-link" ? "create-link" : "replace-managed",
      source: operation.source as string,
      preimage: preimageFromObservation(observed),
      managed: true,
    }
  })
  const backup = sealBackup(buildBackupBase(input.createdAt, resolvedDigest, targets))
  const postimage = buildPostimageForTargets(targets)
  const receipt = sealReceipt({
    kind: ACTIVATION_RECEIPT_KIND,
    version: ACTIVATION_SCHEMA_VERSION,
    status: "applied",
    createdAt: input.createdAt,
    planDigest: resolvedDigest,
    approval: { planDigest: resolvedDigest, yes: true },
    backupPath: ACTIVATION_BACKUP_PATH,
    backupDigest: backup.digest,
    operations: receiptOperations,
    summary: summarizeOperations(receiptOperations),
    postimage,
    postimageDigest: activationDigest(postimage),
    rollback: null,
    error: null,
  })

  return {
    decision: "apply",
    planDigest: resolvedDigest,
    resolutionDigest: resolvedDigest,
    diagnostics: sortDiagnostics(diagnostics),
    operations: resolution.plan.operations,
    summary: receipt.summary,
    transaction: { backup, receipt, touched: targets },
    existingReceipt: null,
    idempotent: false,
    noopReason: null,
  }
}

function expectedRestoredPostimage(backup: ActivationBackup): ActivationPostimage {
  const targets: Record<string, ActivationPreimage> = {}
  for (const target of backup.targets) {
    if (target.action === "create-link") targets[target.target] = { kind: "missing" }
    else targets[target.target] = target.preimage
  }
  return sortedPostimage(targets)
}

export function rollbackTargetsFromState(receiptRaw: unknown, backupRaw: unknown): string[] {
  const targets = new Set<string>()
  const parsedBackup = parseActivationBackup(backupRaw)
  if (parsedBackup.value) {
    for (const target of parsedBackup.value.targets) targets.add(target.target)
  }
  if (isRecord(receiptRaw) && isRecord(receiptRaw.postimage) && isRecord(receiptRaw.postimage.targets)) {
    for (const key of Object.keys(receiptRaw.postimage.targets)) {
      if (isNonEmptyString(key)) targets.add(key)
    }
  }
  return [...targets].sort((a, b) => a.localeCompare(b))
}

export function planActivationRollback(input: ActivationRollbackInput): ActivationRollbackDecision {
  const diagnostics: Diagnostic[] = []
  const refuse = (
    parsedReceipt: ActivationReceipt | null = null,
    parsedBackup: ActivationBackup | null = null,
  ): ActivationRollbackDecision => ({
    decision: "refused",
    planDigest: parsedReceipt?.planDigest ?? null,
    diagnostics: sortDiagnostics(diagnostics),
    operations: [],
    restoredPostimage: null,
    updatedReceipt: null,
    existingReceipt: parsedReceipt,
    backup: parsedBackup,
    idempotent: false,
  })

  if (input.receipt === null || input.receipt === undefined) {
    diagnostics.push(diagnostic("receipt-missing", "no activation receipt exists; nothing was applied"))
    return refuse()
  }
  const parsedReceiptResult = parseActivationReceipt(input.receipt)
  if (!parsedReceiptResult.value) {
    diagnostics.push(...parsedReceiptResult.diagnostics)
    return refuse()
  }
  const receipt = parsedReceiptResult.value

  const parsedBackupResult =
    input.backup !== null && input.backup !== undefined
      ? parseActivationBackup(input.backup)
      : { value: null, diagnostics: [] }
  if (parsedBackupResult.diagnostics.length > 0) {
    diagnostics.push(...parsedBackupResult.diagnostics)
    return refuse(receipt)
  }
  const backup = parsedBackupResult.value
  if (!backup) {
    diagnostics.push(diagnostic("backup-missing", `${ACTIVATION_BACKUP_PATH} is missing; cannot verify or restore preimages`))
    return refuse(receipt)
  }
  if (backup.digest !== receipt.backupDigest) {
    diagnostics.push(
      diagnostic("backup-mismatch", "backup digest does not match the receipt backupDigest"),
    )
  }
  if (backup.planDigest !== receipt.planDigest) {
    diagnostics.push(
      diagnostic("backup-mismatch", "backup planDigest does not match the receipt planDigest"),
    )
  }

  if (receipt.status === "failed") {
    diagnostics.push(diagnostic("receipt-not-applied", "receipt status is failed; no applied state to roll back"))
    return refuse(receipt, backup)
  }

  if (diagnostics.length > 0) return refuse(receipt, backup)

  for (const entry of backup.targets) {
    if (!isSafeNativeTarget(entry.target, entry.host, entry.skillId)) {
      diagnostics.push(
        diagnostic(
          "target-unsafe",
          `rollback target ${entry.target} is not an exact project-local native host root path`,
          entry.target,
        ),
      )
    }
    if (entry.action === "create-link" && entry.preimage.kind !== "missing") {
      diagnostics.push(
        diagnostic("preimage-invalid", `create-link backup for ${entry.target} must have a missing preimage`, entry.target),
      )
    }
    if (entry.action === "replace-managed") {
      if (entry.preimage.kind !== "symlink") {
        diagnostics.push(
          diagnostic("preimage-invalid", `replace-managed backup for ${entry.target} must have a symlink preimage`, entry.target),
        )
      }
      if (!isSafeActivationSource(entry.source)) {
        diagnostics.push(diagnostic("source-unreadable", `source for ${entry.target} is unreadable`, entry.target))
      }
    }
  }
  if (diagnostics.length > 0) return refuse(receipt, backup)

  const expectedApplied = buildPostimageForTargets(backup.targets)
  const receiptPostimageKeys = Object.keys(receipt.postimage.targets).sort((a, b) => a.localeCompare(b))
  const expectedKeys = Object.keys(expectedApplied.targets).sort((a, b) => a.localeCompare(b))
  if (
    receiptPostimageKeys.length !== expectedKeys.length ||
    expectedKeys.some((key, index) => key !== receiptPostimageKeys[index])
  ) {
    diagnostics.push(
      diagnostic("receipt-malformed", "receipt postimage targets do not match the backup targets", "postimage"),
    )
  } else {
    for (const key of expectedKeys) {
      const expectedValue = expectedApplied.targets[key]
      const receiptValue = receipt.postimage.targets[key]
      if (!expectedValue || !receiptValue || !preimagesEqual(expectedValue, receiptValue)) {
        diagnostics.push(
          diagnostic("receipt-malformed", `receipt postimage for ${key} does not match the backup source`, key),
        )
      }
    }
  }
  for (const entry of backup.targets) {
    const operation = receipt.operations.find((item) => item.target === entry.target)
    const expectedOutcome = entry.action === "create-link" ? "created" : "replaced"
    if (!operation || operation.action !== entry.action || operation.outcome !== expectedOutcome) {
      diagnostics.push(
        diagnostic("receipt-malformed", `receipt operations do not record applied ${entry.action} for ${entry.target}`, entry.target),
      )
    }
  }
  if (diagnostics.length > 0) return refuse(receipt, backup)

  if (receipt.status === "applied") {
    for (const entry of backup.targets) {
      const expected = expectedApplied.targets[entry.target]
      if (!expected) continue
      const observed = input.observed.targets[entry.target] ?? { kind: "missing" }
      if (!observationMatchesPreimage(observed, expected)) {
        diagnostics.push(
          diagnostic(
            "rollback-drift",
            `postimage drift at ${entry.target}; refusing rollback with no removals`,
            entry.target,
          ),
        )
      }
    }
    if (diagnostics.length > 0) return refuse(receipt, backup)

    const operations: ActivationRollbackOperation[] = backup.targets.map((entry) => ({
      target: entry.target,
      host: entry.host,
      skillId: entry.skillId,
      action: entry.action,
      source: entry.source,
      outcome: entry.action === "create-link" ? "removed" : "restored",
    }))
    const restoredPostimage = expectedRestoredPostimage(backup)
    const rollback: ActivationRollbackRecord = {
      createdAt: input.createdAt,
      operations,
      postimage: restoredPostimage,
      postimageDigest: activationDigest(restoredPostimage),
    }
    const updatedReceipt = sealReceipt({
      kind: receipt.kind,
      version: receipt.version,
      status: "rolled_back",
      createdAt: receipt.createdAt,
      planDigest: receipt.planDigest,
      approval: receipt.approval,
      backupPath: receipt.backupPath,
      backupDigest: receipt.backupDigest,
      operations: receipt.operations,
      summary: receipt.summary,
      postimage: receipt.postimage,
      postimageDigest: receipt.postimageDigest,
      rollback,
      error: null,
    })
    return {
      decision: "rollback",
      planDigest: receipt.planDigest,
      diagnostics: [],
      operations,
      restoredPostimage,
      updatedReceipt,
      existingReceipt: receipt,
      backup,
      idempotent: false,
    }
  }

  // status is rolled_back: verify the restored preimage state for an
  // idempotent no-op, refusing drift with no removals.
  const restoredPostimage = expectedRestoredPostimage(backup)
  const receiptRollback = receipt.rollback
  if (!receiptRollback) {
    diagnostics.push(diagnostic("receipt-malformed", "rolled_back receipt is missing rollback details", "rollback"))
    return refuse(receipt, backup)
  }
  const expectedRestoredKeys = Object.keys(restoredPostimage.targets).sort((a, b) => a.localeCompare(b))
  const rollbackKeys = Object.keys(receiptRollback.postimage.targets).sort((a, b) => a.localeCompare(b))
  if (
    expectedRestoredKeys.length !== rollbackKeys.length ||
    expectedRestoredKeys.some((key, index) => key !== rollbackKeys[index])
  ) {
    diagnostics.push(
      diagnostic("receipt-malformed", "rollback postimage targets do not match the backup targets", "rollback.postimage"),
    )
    return refuse(receipt, backup)
  }
  for (const key of expectedRestoredKeys) {
    const expectedValue = restoredPostimage.targets[key]
    const rollbackValue = receiptRollback.postimage.targets[key]
    if (!expectedValue || !rollbackValue || !preimagesEqual(expectedValue, rollbackValue)) {
      diagnostics.push(
        diagnostic("receipt-malformed", `rollback postimage for ${key} does not match the backup preimage`, "rollback.postimage"),
      )
    }
  }
  if (diagnostics.length > 0) return refuse(receipt, backup)

  for (const entry of backup.targets) {
    const expected = restoredPostimage.targets[entry.target]
    if (!expected) continue
    const observed = input.observed.targets[entry.target] ?? { kind: "missing" }
    if (!observationMatchesPreimage(observed, expected)) {
      diagnostics.push(
        diagnostic(
          "rollback-drift",
          `restored preimage drift at ${entry.target}; refusing rollback with no removals`,
          entry.target,
        ),
      )
    }
  }
  if (diagnostics.length > 0) return refuse(receipt, backup)

  return {
    decision: "noop",
    planDigest: receipt.planDigest,
    diagnostics: [],
    operations: receiptRollback.operations,
    restoredPostimage,
    updatedReceipt: null,
    existingReceipt: receipt,
    backup,
    idempotent: true,
  }
}

// --- cooperative project lock model (SPEC-0183) -----------------------------
//
// Strictly effect-free: callers observe the lock entry/owner metadata and
// process liveness (without signaling) and supply the facts. These helpers only
// classify. A live or unknown owner is never authorized to be broken; unknown
// liveness/permission/read errors fail closed as held/refuse.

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

// --- path-chain and target revalidation model (SPEC-0183) ------------------

export type ActivationAncestorKind = "directory" | "missing" | "symlink" | "file" | "other" | "unreadable"

export type ActivationAncestorObservation = {
  path: string
  kind: ActivationAncestorKind
  realpath: string | null
  error?: string | null
}

export type ActivationPathChainKind =
  | "match"
  | "parent-missing"
  | "parent-swapped"
  | "symlink-ancestor-escape"
  | "outside-project"
  | "parent-not-directory"
  | "unreadable"

export type ActivationPathChainClassification = {
  kind: ActivationPathChainKind
  ok: boolean
  reason: string | null
  offendingPath: string | null
  expectedProjectCanonical: string | null
  observedProjectCanonical: string | null
  expectedAncestors: ActivationAncestorObservation[]
  observedAncestors: ActivationAncestorObservation[]
  refusal: boolean
  recoveryRequired: boolean
  affectedTargets: string[]
  nextSteps: string[]
}

function purePathWithin(parent: string, child: string): boolean {
  if (parent.length === 0 || child.length === 0) return false
  if (child === parent) return true
  const prefix = parent.endsWith("/") ? parent : `${parent}/`
  return child.startsWith(prefix)
}

function pathChainFailure(
  kind: ActivationPathChainKind,
  input: {
    target: string
    expectedProjectCanonical: string | null
    observedProjectCanonical: string | null
    expectedAncestors: ActivationAncestorObservation[]
    observedAncestors: ActivationAncestorObservation[]
  },
  reason: string,
  offendingPath: string | null,
): ActivationPathChainClassification {
  const nextSteps = [
    "Inspect the project root and every parent directory with ls -ld/readlink without following symlinks before any further activation command.",
    "Restore the expected real project-local parent chain manually or remove only your own unexpected entry; nothing is overwritten or deleted recursively and nothing is repaired automatically.",
    "Run peritia doctor --project <project> and peritia activation plan, then retry only after parent directories are real directories contained inside the exact project root.",
  ]
  return {
    kind,
    ok: false,
    reason,
    offendingPath,
    expectedProjectCanonical: input.expectedProjectCanonical,
    observedProjectCanonical: input.observedProjectCanonical,
    expectedAncestors: input.expectedAncestors,
    observedAncestors: input.observedAncestors,
    refusal: true,
    recoveryRequired: true,
    affectedTargets: [input.target],
    nextSteps,
  }
}

export function classifyActivationPathChain(input: {
  target: string
  projectCanonical: string | null
  expectedProjectCanonical?: string | null
  ancestors: readonly ActivationAncestorObservation[]
  expectedAncestors?: readonly ActivationAncestorObservation[]
}): ActivationPathChainClassification {
  const expectedProjectCanonical = input.expectedProjectCanonical ?? input.projectCanonical
  const expectedAncestors = [...(input.expectedAncestors ?? [])]
  const observedAncestors = [...input.ancestors]
  const base = {
    target: input.target,
    expectedProjectCanonical,
    observedProjectCanonical: input.projectCanonical,
    expectedAncestors,
    observedAncestors,
  }
  if (input.projectCanonical === null || input.projectCanonical.length === 0) {
    return pathChainFailure("unreadable", base, "project canonical root is unknown/unreadable", null)
  }
  if (expectedProjectCanonical !== input.projectCanonical) {
    return pathChainFailure(
      "parent-swapped",
      base,
      `project root canonical path changed from ${expectedProjectCanonical ?? "unknown"} to ${input.projectCanonical}; refusing a swapped project root`,
      input.target,
    )
  }
  if (expectedAncestors.length > 0) {
    if (expectedAncestors.length !== observedAncestors.length) {
      return pathChainFailure(
        "parent-swapped",
        base,
        `observed ancestor chain length ${observedAncestors.length} differs from expected ${expectedAncestors.length}`,
        input.target,
      )
    }
    for (let index = 0; index < observedAncestors.length; index += 1) {
      const expected = expectedAncestors[index]
      const observed = observedAncestors[index]
      if (!expected || !observed || expected.path !== observed.path) {
        return pathChainFailure(
          "parent-swapped",
          base,
          `ancestor path at index ${index} changed from ${expected?.path ?? "unknown"} to ${
            observed?.path ?? "unknown"
          }`,
          observed?.path ?? input.target,
        )
      }
      if (expected.kind !== observed.kind) {
        if (observed.kind === "symlink") {
          return pathChainFailure(
            "symlink-ancestor-escape",
            base,
            `parent ${observed.path} was swapped from ${expected.kind} to a symlink; refusing to follow it`,
            observed.path,
          )
        }
        if (observed.kind === "missing") {
          return pathChainFailure(
            "parent-missing",
            base,
            `parent ${observed.path} disappeared from expected ${expected.kind}`,
            observed.path,
          )
        }
        if (observed.kind === "unreadable") {
          return pathChainFailure(
            "unreadable",
            base,
            `parent ${observed.path} became unreadable: ${observed.error ?? "unknown error"}`,
            observed.path,
          )
        }
        return pathChainFailure(
          "parent-not-directory",
          base,
          `parent ${observed.path} changed from ${expected.kind} to ${observed.kind}`,
          observed.path,
        )
      }
      if (
        expected.kind === "directory" &&
        expected.realpath !== null &&
        observed.realpath !== expected.realpath
      ) {
        return pathChainFailure(
          "parent-swapped",
          base,
          `parent ${observed.path} realpath changed from ${expected.realpath} to ${
            observed.realpath ?? "unknown"
          }`,
          observed.path,
        )
      }
    }
  }
  for (const ancestor of observedAncestors) {
    if (ancestor.error !== null && ancestor.error !== undefined && ancestor.error.length > 0) {
      return pathChainFailure(
        "unreadable",
        base,
        `parent ${ancestor.path} observation failed: ${ancestor.error}`,
        ancestor.path,
      )
    }
    if (ancestor.kind === "unreadable") {
      return pathChainFailure(
        "unreadable",
        base,
        `parent ${ancestor.path} is unreadable: ${ancestor.error ?? "unknown error"}`,
        ancestor.path,
      )
    }
    if (ancestor.kind === "missing") {
      return pathChainFailure("parent-missing", base, `parent directory ${ancestor.path} is missing`, ancestor.path)
    }
    if (ancestor.kind === "symlink") {
      return pathChainFailure(
        "symlink-ancestor-escape",
        base,
        `parent ${ancestor.path} is a symlink; refusing a symlink ancestor escape`,
        ancestor.path,
      )
    }
    if (ancestor.kind !== "directory") {
      return pathChainFailure(
        "parent-not-directory",
        base,
        `parent ${ancestor.path} is a ${ancestor.kind}, not a real directory`,
        ancestor.path,
      )
    }
    if (ancestor.realpath === null || ancestor.realpath.length === 0) {
      return pathChainFailure(
        "unreadable",
        base,
        `parent ${ancestor.path} canonical path is unavailable`,
        ancestor.path,
      )
    }
    if (!purePathWithin(input.projectCanonical, ancestor.realpath)) {
      return pathChainFailure(
        "outside-project",
        base,
        `parent ${ancestor.path} resolves to ${ancestor.realpath}, outside the exact project root ${input.projectCanonical}`,
        ancestor.path,
      )
    }
  }
  return {
    kind: "match",
    ok: true,
    reason: null,
    offendingPath: null,
    expectedProjectCanonical,
    observedProjectCanonical: input.projectCanonical,
    expectedAncestors,
    observedAncestors,
    refusal: false,
    recoveryRequired: false,
    affectedTargets: [],
    nextSteps: [],
  }
}

export type ActivationTargetOperation =
  | "create-link"
  | "replace-managed"
  | "remove-link"
  | "restore-link"
  | "state-write"
  | "compensation"

export type ActivationRevalidationKind =
  | "match"
  | "parent-missing"
  | "parent-swapped"
  | "symlink-ancestor-escape"
  | "outside-project"
  | "parent-not-directory"
  | "unreadable"
  | "target-appeared"
  | "target-changed"
  | "drift"
  | "unmanaged"
  | "conflicting-kind"
  | "unsupported"

export type ActivationCreateSemanticsDecision = {
  operation: ActivationTargetOperation
  method: "symlink-exclusive" | "atomic-rename" | "unlink" | "none"
  noClobber: boolean
  supported: boolean
  refusal: boolean
  kind: "ok" | "unsupported-no-clobber" | null
  reason: string | null
  residualRisk: string
  affectedTargets: string[]
  nextSteps: string[]
}

export function decideActivationCreateSemantics(input: {
  target: string
  operation: ActivationTargetOperation
  observedTarget: ActivationRecoveryObserved
  exclusiveCreateSupported: boolean
}): ActivationCreateSemanticsDecision {
  if (input.operation === "create-link") {
    if (!input.exclusiveCreateSupported) {
      return {
        operation: input.operation,
        method: "none",
        noClobber: false,
        supported: false,
        refusal: true,
        kind: "unsupported-no-clobber",
        reason: "exclusive no-clobber symlink creation is not supported on this platform; refusing rather than risking clobber",
        residualRisk: "replace-by-rename would overwrite a target that appeared after validation; no-clobber is required",
        affectedTargets: [input.target],
        nextSteps: [
          "Use a POSIX host that supports exclusive symlink creation (macOS/Linux) or inspect and create the link manually.",
          "No files were changed; run peritia doctor --project <project> before retrying.",
        ],
      }
    }
    return {
      operation: input.operation,
      method: "symlink-exclusive",
      noClobber: true,
      supported: true,
      refusal: false,
      kind: "ok",
      reason: "exclusive symlink creation fails EEXIST instead of overwriting an existing target",
      residualRisk:
        "an entry created after the exclusive attempt cannot be overwritten by this operation; only same-user processes racing outside the cooperative lock remain a residual TOCTOU limit",
      affectedTargets: [],
      nextSteps: [],
    }
  }
  if (input.operation === "replace-managed" || input.operation === "restore-link" || input.operation === "state-write" || input.operation === "compensation") {
    return {
      operation: input.operation,
      method: "atomic-rename",
      noClobber: false,
      supported: true,
      refusal: false,
      kind: "ok",
      reason: "target state is revalidated immediately before temp+rename replace; rename itself is not conditional on target identity",
      residualRisk:
        "atomic rename replaces the path unconditionally; a hostile same-user/external process that swaps the target in the instant between final revalidation and rename can still be affected (documented TOCTOU limit)",
      affectedTargets: [],
      nextSteps: [],
    }
  }
  return {
    operation: input.operation,
    method: "unlink",
    noClobber: false,
    supported: true,
    refusal: false,
    kind: "ok",
    reason: "exact managed symlink target is revalidated immediately before unlink; unlink itself is not conditional on inode identity",
    residualRisk:
      "unlink removes the path unconditionally after revalidation; a hostile same-user/external process that swaps it in the instant before unlink can still be affected (documented TOCTOU limit)",
    affectedTargets: [],
    nextSteps: [],
  }
}

export type ActivationExpectedTarget =
  | ActivationRecoveryExpected
  | ActivationPreimage
  | { kind: "file" }

function expectedTargetFacts(
  expected: ActivationExpectedTarget,
): { kind: "absent" | "symlink" | "file" | "directory" | "other" | "unsupported"; target: string | null; reason?: string } {
  if (expected.kind === "absent" || expected.kind === "missing") return { kind: "absent", target: null }
  if (expected.kind === "symlink") return { kind: "symlink", target: expected.target }
  if (expected.kind === "file") return { kind: "file", target: null }
  if (expected.kind === "directory") return { kind: "directory", target: null }
  if (expected.kind === "unsupported") return { kind: "unsupported", target: null, reason: expected.reason }
  return { kind: "other", target: null, reason: expected.reason }
}

export type ActivationRevalidationRecord = {
  outcome: "match" | "refusal"
  ok: boolean
  kind: ActivationRevalidationKind
  target: string
  operation: ActivationTargetOperation
  expected: ActivationExpectedTarget | null
  observed: ActivationRecoveryObserved
  chain: ActivationPathChainClassification
  createSemantics: ActivationCreateSemanticsDecision
  affectedTargets: string[]
  errors: string[]
  nextSteps: string[]
  recoveryRequired: boolean
  refusal: boolean
  message: string
}

export function classifyActivationTargetRevalidation(input: {
  target: string
  operation: ActivationTargetOperation
  expectedTarget: ActivationExpectedTarget | null
  observedTarget: ActivationRecoveryObserved
  chain: ActivationPathChainClassification
  exclusiveCreateSupported?: boolean
}): ActivationRevalidationRecord {
  const createSemantics = decideActivationCreateSemantics({
    target: input.target,
    operation: input.operation,
    observedTarget: input.observedTarget,
    exclusiveCreateSupported: input.exclusiveCreateSupported ?? true,
  })
  const fail = (
    kind: ActivationRevalidationKind,
    reason: string,
    extraErrors: string[] = [],
  ): ActivationRevalidationRecord => {
    const nextSteps = [
      ...input.chain.nextSteps,
      ...createSemantics.nextSteps,
      "Inspect the target and its parent chain read-only with ls -ld, ls -la and readlink before any further activation command; expected vs observed state is reported above.",
      "Nothing is overwritten, removed recursively or repaired automatically; restore expected state or remove only your own entry manually, then run peritia doctor --project <project>.",
    ]
    const errors = [...extraErrors, reason].filter((item, index, all) => item.length > 0 && all.indexOf(item) === index)
    return {
      outcome: "refusal",
      ok: false,
      kind,
      target: input.target,
      operation: input.operation,
      expected: input.expectedTarget,
      observed: input.observedTarget,
      chain: input.chain,
      createSemantics,
      affectedTargets: [input.target],
      errors,
      nextSteps,
      recoveryRequired: true,
      refusal: true,
      message: `path/target revalidation failed (${kind}) for ${input.target} during ${input.operation}: ${reason}; expected ${JSON.stringify(
        input.expectedTarget,
      )}; observed ${JSON.stringify(input.observedTarget)}; affected targets: ${input.target}; recovery-required: inspect and restore manually before retrying`,
    }
  }
  if (!input.chain.ok) {
    return fail(input.chain.kind, input.chain.reason ?? "parent path chain check failed")
  }
  if (createSemantics.refusal) {
    return fail("unsupported", createSemantics.reason ?? "unsupported create semantics")
  }
  const observed = input.observedTarget
  if (observed.kind === "unreadable") {
    return fail("unreadable", `target is unreadable: ${observed.error}`)
  }
  if (input.expectedTarget === null) {
    if (input.operation === "state-write" && (observed.kind === "absent" || observed.kind === "file")) {
      return {
        outcome: "match",
        ok: true,
        kind: "match",
        target: input.target,
        operation: input.operation,
        expected: null,
        observed,
        chain: input.chain,
        createSemantics,
        affectedTargets: [],
        errors: [],
        nextSteps: [],
        recoveryRequired: false,
        refusal: false,
        message: `revalidation matched for ${input.target} (${input.operation})`,
      }
    }
    return fail("conflicting-kind", `unexpected observation ${observed.kind} for ${input.operation}`)
  }
  const expected = expectedTargetFacts(input.expectedTarget)
  if (expected.kind === "unsupported") {
    return fail("unsupported", `expected target state is unsupported: ${expected.reason ?? "unsupported expected state"}`)
  }
  let match = false
  if (expected.kind === "absent") {
    if (observed.kind === "absent") {
      match = true
    } else if (observed.kind === "symlink") {
      return fail("target-appeared", `expected absent target but observed symlink -> ${observed.target ?? "unknown"}`)
    } else if (input.operation === "create-link") {
      return fail("unmanaged", `expected absent target for create-link but observed unmanaged ${observed.kind}`)
    } else {
      return fail("target-appeared", `expected absent target but observed ${observed.kind}`)
    }
  } else if (expected.kind === "symlink") {
    if (observed.kind === "symlink") {
      if (typeof expected.target === "string" && observed.target === expected.target) {
        match = true
      } else {
        return fail(
          "drift",
          `managed symlink target changed: expected -> ${expected.target ?? "null"} but observed -> ${
            observed.target ?? "null"
          }`,
        )
      }
    } else if (observed.kind === "absent") {
      return fail("target-changed", `expected managed symlink -> ${expected.target ?? "null"} but observed target is absent`)
    } else {
      return fail(
        "conflicting-kind",
        `expected managed symlink -> ${expected.target ?? "null"} but observed ${observed.kind} (unexpected/unmanaged kind)`,
      )
    }
  } else if (expected.kind === "file") {
    if (observed.kind === "file") match = true
    else if (observed.kind === "absent") return fail("target-changed", "expected regular state file but observed target is absent")
    else return fail("conflicting-kind", `expected regular state file but observed ${observed.kind}`)
  } else {
    return fail("conflicting-kind", `expected ${expected.kind} target but observed ${observed.kind}`)
  }
  if (!match) return fail("target-changed", `target ${input.target} did not match expected state`)
  return {
    outcome: "match",
    ok: true,
    kind: "match",
    target: input.target,
    operation: input.operation,
    expected: input.expectedTarget,
    observed,
    chain: input.chain,
    createSemantics,
    affectedTargets: [],
    errors: [],
    nextSteps: [],
    recoveryRequired: false,
    refusal: false,
    message: `revalidation matched for ${input.target} (${input.operation})`,
  }
}
