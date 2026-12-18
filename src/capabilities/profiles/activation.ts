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
  if (input.kind !== ACTIVATION_BACKUP_KIND) fail("kind", `backup kind must be ${ACTIVATION_BACKUP_KIND}`)
  if (input.version !== ACTIVATION_SCHEMA_VERSION) {
    fail("version", `backup version must be ${ACTIVATION_SCHEMA_VERSION}`)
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
    fail("kind", `receipt kind must be ${ACTIVATION_RECEIPT_KIND}`)
  }
  if (input.version !== ACTIVATION_SCHEMA_VERSION) {
    fail("version", `receipt version must be ${ACTIVATION_SCHEMA_VERSION}`)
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
