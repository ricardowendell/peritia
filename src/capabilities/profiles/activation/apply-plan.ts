// activation/apply-plan.ts — pure approval/plan validation, ownership proof and
// deterministic apply transaction planning (SPEC-0198).

import { sortDiagnostics, type Diagnostic } from "../model.ts"
import {
  resolveCapabilityProfile,
  type CapabilityProfileResolution,
  type PlanAction,
  type PlanOperation,
  type ResolverFacts,
} from "../resolver.ts"
import {
  ACTIVATION_SCHEMA_VERSION,
  activationDigest,
  diagnostic,
  isSafeActivationSource,
  isSafeNativeTarget,
  postimageMatches,
  preimageFromObservation,
  type ActivationApproval,
  type ActivationSummary,
} from "./model.ts"
import {
  ACTIVATION_BACKUP_PATH,
  buildBackupBase,
  buildPostimageForTargets,
  parseActivationBackup,
  sealBackup,
  type ActivationBackup,
  type ActivationBackupTarget,
} from "./contracts/backup.ts"
import {
  ACTIVATION_RECEIPT_KIND,
  emptySummary,
  parseActivationReceipt,
  sealReceipt,
  summarizeOperations,
  type ActivationReceipt,
  type ActivationReceiptOperation,
  type ActivationReceiptOperationOutcome,
} from "./contracts/receipt.ts"
import { provesManagedOwnership } from "./ownership.ts"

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
