// activation/contracts/receipt.ts — v1 activation receipt and rollback wire
// contracts, parsers and sealing/failed-receipt builders (SPEC-0198).

import { sortDiagnostics, type Diagnostic } from "../../model.ts"
import type { PlanAction } from "../../resolver.ts"
import { ACTIVATION_BACKUP_PATH } from "./backup.ts"
import {
  ACTIVATION_SCHEMA_VERSION,
  activationDigest,
  diagnostic,
  isNonEmptyString,
  isRecord,
  isSafeActivationSource,
  parseActivationPreimage,
  parsePostimage,
  parseSealedApproval,
  recoveryObservationMatches,
  type ActivationAction,
  type ActivationParseResult,
  type ActivationPostimage,
  type ActivationPreimage,
  type ActivationRecoveryExpected,
  type ActivationRecoveryObserved,
  type ActivationRecoveryRecord,
  type ActivationRecoveryTargetResult,
  type ActivationSummary,
  type SealedApproval,
} from "../model.ts"

export const ACTIVATION_RECEIPT_KIND = "activation-receipt"
export const ACTIVATION_RECEIPT_PATH = ".peritia/activation/receipt.json"

const PLAN_ACTIONS: readonly PlanAction[] = [
  "create-link",
  "replace-managed",
  "skip",
  "preserve",
  "conflict",
]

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

const OUTCOMES: readonly ActivationReceiptOperationOutcome[] = [
  "created",
  "replaced",
  "skipped",
  "preserved",
  "failed",
]

export function emptySummary(): ActivationSummary {
  return { created: 0, replaced: 0, skipped: 0, preserved: 0 }
}

export function summarizeOperations(operations: ActivationReceiptOperation[]): ActivationSummary {
  const summary = emptySummary()
  for (const operation of operations) {
    if (operation.outcome === "created") summary.created += 1
    else if (operation.outcome === "replaced") summary.replaced += 1
    else if (operation.outcome === "skipped") summary.skipped += 1
    else if (operation.outcome === "preserved") summary.preserved += 1
  }
  return summary
}

export function sealReceipt(base: Omit<ActivationReceipt, "digest">): ActivationReceipt {
  return { ...base, digest: activationDigest(base) }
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
