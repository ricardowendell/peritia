// src/adapters/activation/executor.ts — bounded activation apply/rollback
// orchestration, result envelopes and deterministic text formatters
// (SPEC-0176/0182/0183/0199), plus the compatibility helpers re-exported by
// scripts/lib/activation-io.mjs.
//
// The executor composes the observation, lock, filesystem, state-store and
// recovery adapters; it calls the pure model for decisions and never decides
// authority itself. It preserves exact v1 wire/output/exit semantics, acquires
// and releases the cooperative project lock around locked work, orders durable
// journal/backup before mutation, revalidates before every mutation/state
// write/unlink/compensation, and reports observed recovery rather than claiming
// restoration. It performs no shell, model or network call and no automatic
// retry.

import { existsSync, statSync, symlinkSync, unlinkSync } from "node:fs"
import { join, resolve } from "node:path"
import {
  ACTIVATION_BACKUP_PATH,
  ACTIVATION_JOURNAL_PATH,
  ACTIVATION_RECEIPT_PATH,
  assessActivationJournal,
  buildActivationJournal,
  buildFailedActivationReceipt,
  classifyActivationRecovery,
  evaluateActivationApply,
  isSafeActivationSource,
  isSafeNativeTarget,
  isSafeRelativeActivationTarget,
  managedTargetsFromPrior,
  observationMatchesPreimage,
  parseActivationBackup,
  parseActivationJournal,
  parseActivationReceipt,
  planActivationRollback,
  reconcileActivationJournal,
  recoveryExpectedFromPreimage,
  rollbackTargetsFromState,
  withActivationJournalPhase,
  type ActivationApplyDecision,
  type ActivationJournal,
  type ActivationReceipt,
  type ActivationReceiptOperation,
  type ActivationReceiptOperationOutcome,
  type ActivationRecoveryRecord,
  type ActivationRollbackOperation,
  type ActivationSummary,
  type SealedApproval,
} from "../../capabilities/profiles/activation.ts"
import {
  HOST_DEFINITIONS,
  PROFILE_PATH,
  sortDiagnostics,
  type Diagnostic,
  type ObservedState,
} from "../../capabilities/profiles/model.ts"
import type { PlanOperation } from "../../capabilities/profiles/resolver.ts"
import {
  ActivationInputError,
  atomicSymlinkWrite,
  captureExpectedChain,
  errorCode,
  errorMessage,
  inspectDirectoryChain,
  revalidateOperation,
  resolveProject,
  type ActivationHooks,
  type ProjectInfo,
} from "./filesystem.ts"
import { acquireActivationLock, releaseActivationLock } from "./lock.ts"
import {
  dedupeStrings,
  observeJournalTargets,
  observeRecoveryTarget,
  observeTarget,
  readActivationObservation,
  readPriorState,
} from "./observation.ts"
import {
  addRevalidationDiagnostic,
  compensateAppliedEntry,
  compensateRollbackEntry,
  expectedAppliedForBackup,
  recoverInterruptedJournal,
  type ActivationRollbackOptions,
  type ActivationRollbackResultInput,
  type CompensationAppliedEntry,
  type CompensationRollbackEntry,
} from "./recovery.ts"
import { ensureStateDirectory, writeStateFileAtomic } from "./state-store.ts"

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

function diagnostic(code: string, message: string, subject: string | null = null): Diagnostic {
  return { code, severity: "error", message, subject }
}

export type ActivationApplyOptions = {
  project?: string | null
  profile?: string
  skills?: string
  skillsIndex?: string
  planDigest?: string | null
  yes?: boolean
  createdAt?: string | null
}

export type ActivationApplyResult = {
  command: "activation apply"
  status: string
  ok: boolean
  project: string
  profile: string
  planDigest: string | null
  computedPlanDigest: string | null
  approval: { planDigest: string | null; yes: boolean }
  backupPath: string
  receiptPath: string
  journalPath: string
  backupDigest: string | null
  receiptDigest: string | null
  journalDigest: string | null
  postimageDigest: string | null
  operations: ActivationReceiptOperation[]
  summary: ActivationSummary
  diagnostics: Diagnostic[]
  recovery?: ActivationRecoveryRecord
  message: string
}

export type ActivationRollbackResult = {
  command: "activation rollback"
  status: string
  ok: boolean
  project: string
  profile: string | undefined
  planDigest: string | null
  computedPlanDigest: null
  approval: SealedApproval | null
  backupPath: string
  receiptPath: string
  journalPath: string
  backupDigest: string | null
  receiptDigest: string | null
  journalDigest: string | null
  postimageDigest: string | null
  rollbackPostimageDigest: string | null
  operations: ActivationRollbackOperation[]
  summary: ActivationSummary | null
  diagnostics: Diagnostic[]
  recovery?: ActivationRecoveryRecord
  message: string
}

type ActivationApplyResultInput = {
  status: string
  projectRoot: string
  profilePath: string
  requestedPlanDigest?: string | null
  yes?: boolean | undefined
  decision?: ActivationApplyDecision | null
  receipt?: ActivationReceipt | null
  backupDigest?: string | null
  journalDigest?: string | null
  diagnostics?: Diagnostic[]
  recovery?: ActivationRecoveryRecord | null
  message: string
  operations?: ActivationReceiptOperation[]
  summary?: ActivationSummary
  existing?: unknown
}

export function resolveCreatedAt(value?: string | null): string {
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

function outcomeForPlanAction(action: PlanOperation["action"]): ActivationReceiptOperationOutcome {
  if (action === "create-link") return "created"
  if (action === "replace-managed") return "replaced"
  if (action === "skip") return "skipped"
  if (action === "preserve") return "preserved"
  return "failed"
}

function receiptLikeOperationsFromPlan(operations: PlanOperation[]): ActivationReceiptOperation[] {
  return operations.map((operation) => ({
    action: operation.action,
    outcome: outcomeForPlanAction(operation.action),
    host: operation.host,
    skillId: operation.skillId,
    target: operation.target,
    source: operation.source,
    reason: operation.reason,
  }))
}

function summaryOf(operations: readonly { outcome: ActivationReceiptOperationOutcome }[]): ActivationSummary {
  const summary: ActivationSummary = { created: 0, replaced: 0, skipped: 0, preserved: 0 }
  for (const operation of operations) {
    if (operation.outcome === "created") summary.created += 1
    else if (operation.outcome === "replaced") summary.replaced += 1
    else if (operation.outcome === "skipped") summary.skipped += 1
    else if (operation.outcome === "preserved") summary.preserved += 1
  }
  return summary
}

function emptySummary(): ActivationSummary {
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
}: ActivationApplyResultInput): ActivationApplyResult {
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
}: ActivationRollbackResultInput): ActivationRollbackResult {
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

export async function runActivationApply(
  options: ActivationApplyOptions = {},
  { hooks }: { hooks?: ActivationHooks | null | undefined } = {},
): Promise<ActivationApplyResult> {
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

async function runActivationApplyLocked(
  options: ActivationApplyOptions,
  { hooks }: { hooks?: ActivationHooks | null | undefined } = {},
): Promise<ActivationApplyResult> {
  const createdAt = resolveCreatedAt(options.createdAt)
  const observation = readActivationObservation(options)
  const { projectRoot, projectCanonical, profilePath, priorState } = observation
  const projectInfo: ProjectInfo = { projectRoot, projectCanonical }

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
      const reconciliation = reconcileActivationJournalForApply(
        projectRoot,
        projectCanonical,
        parsedJournal,
        assessment.reason,
      )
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

  const facts = observation.facts
  if (facts === null) {
    throw new Error("activation observation returned no facts for a safe state path")
  }
  const loaded = { profilePath, facts }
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
  if (!transaction) throw new Error("activation apply decision has no transaction")
  const touched = transaction.touched
  const preflightDiagnostics: Diagnostic[] = []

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
          `source for ${entry.target} is unreadable: ${errorMessage(error) ?? String(error)}`,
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
        diagnostic("host-root-unsafe", chain.reason ?? "unsafe host root", definition.root),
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
    preflightDiagnostics.push(
      diagnostic("state-path-unsafe", stateChain.reason ?? "unsafe state path", null),
    )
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

  const applied: CompensationAppliedEntry[] = []
  let backupWritten = false
  let journalWritten = false
  let journal: ActivationJournal | null = null
  let journalDigest: string | null = null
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
      if (!entry) continue
      const definition = HOST_DEFINITIONS.find((item) => item.host === entry.host)
      if (!definition) throw new Error(`missing host definition for ${entry.host}`)
      const rootChain = inspectDirectoryChain(
        projectRoot,
        projectCanonical,
        definition.root.split("/"),
        { create: true },
      )
      if (!rootChain.ok) throw new Error(rootChain.reason ?? "unsafe host root")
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
          if (errorCode(error) === "EEXIST") {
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
        const preimageTarget = entry.preimage.target
        revalidateOperation({
          projectInfo,
          target: entry.target,
          operation: "replace-managed",
          expectedTarget: { kind: "symlink", target: preimageTarget },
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
              expectedTarget: { kind: "symlink", target: preimageTarget },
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
            errorMessage(journalError) ?? String(journalError)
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
    const originalError = errorMessage(error) ?? String(error)
    const compensationErrors = new Map<string, string>()
    if (applied.length > 0) {
      for (let index = applied.length - 1; index >= 0; index -= 1) {
        const entry = applied[index]
        if (!entry) continue
        try {
          compensateAppliedEntry(entry, projectInfo, hooks)
        } catch (compensationError) {
          compensationErrors.set(
            entry.target,
            String(errorMessage(compensationError) ?? compensationError),
          )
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
    const diagnostics: Diagnostic[] = [diagnostic("apply-failed", message, null)]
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
    let failureReceipt: ActivationReceipt | null = null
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
            `could not restore prior activation backup/receipt: ${
              errorMessage(priorError) ?? String(priorError)
            }`,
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
              errorMessage(receiptError) ?? String(receiptError)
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
            errorMessage(journalError) ?? String(journalError)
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

function reconcileActivationJournalForApply(
  projectRoot: string,
  projectCanonical: string,
  journal: ActivationJournal,
  reason: string,
) {
  return reconcileActivationJournal({
    journal,
    observations: observeJournalTargets(projectRoot, projectCanonical, journal),
    errors: [reason],
  })
}

function managedSetForRollback(rawReceipt: unknown, rawBackup: unknown): Set<string> {
  return new Set(managedTargetsFromPrior(rawReceipt, rawBackup))
}

export async function runActivationRollback(
  options: ActivationRollbackOptions = {},
  { hooks }: { hooks?: ActivationHooks | null | undefined } = {},
): Promise<ActivationRollbackResult> {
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

async function runActivationRollbackLocked(
  options: ActivationRollbackOptions,
  { hooks }: { hooks?: ActivationHooks | null | undefined } = {},
): Promise<ActivationRollbackResult> {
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
      return await recoverInterruptedJournal(
        options,
        {
          projectRoot,
          projectCanonical,
          profilePath,
          createdAt,
          hooks,
          journal: parsedJournal,
          assessment,
          receipt: parsedPriorReceipt,
          backup: parsedPriorBackup,
        },
        {
          buildRollbackResult,
          continueRollbackLocked: runActivationRollbackLocked,
        },
      )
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
  const backupTargetMap = new Map<string, Record<string, unknown>>()
  const rawBackup = priorState.backup
  if (isRecord(rawBackup) && Array.isArray(rawBackup.targets)) {
    for (const rawEntry of rawBackup.targets) {
      if (isRecord(rawEntry) && typeof rawEntry.target === "string") {
        backupTargetMap.set(rawEntry.target, rawEntry)
      }
    }
  }
  const observed: ObservedState = { targets: {} }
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

  if (
    decision.diagnostics.some(
      (item) => item.code === "receipt-malformed" || item.code === "backup-malformed",
    )
  ) {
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
  if (!backup) throw new Error("activation rollback decision has no backup")
  const backupTargets = backup.targets
  const preflightDiagnostics: Diagnostic[] = []

  const stateChain = inspectDirectoryChain(projectRoot, projectCanonical, [".peritia", "activation"], {
    create: false,
  })
  if (!stateChain.ok || !stateChain.exists) {
    preflightDiagnostics.push(
      diagnostic(
        "state-path-unsafe",
        stateChain.ok ? "activation state directory is missing" : stateChain.reason ?? "unsafe state path",
        null,
      ),
    )
  }
  const expectedApplied = expectedAppliedForBackup(backup)
  for (const entry of backupTargets) {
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
    if (
      entry.action === "replace-managed" &&
      (entry.preimage.kind !== "symlink" || entry.preimage.target === null)
    ) {
      preflightDiagnostics.push(
        diagnostic(
          "preimage-invalid",
          `replace-managed preimage for ${entry.target} is not restorable`,
          entry.target,
        ),
      )
    }
    const definition = HOST_DEFINITIONS.find((item) => item.host === entry.host)
    if (!definition) {
      preflightDiagnostics.push(
        diagnostic("host-root-unsafe", `missing host definition for ${entry.host}`, entry.target),
      )
      continue
    }
    const chain = inspectDirectoryChain(projectRoot, projectCanonical, definition.root.split("/"), {
      create: false,
    })
    if (!chain.ok) {
      preflightDiagnostics.push(
        diagnostic("host-root-unsafe", chain.reason ?? "unsafe host root", definition.root),
      )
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

  const completed: CompensationRollbackEntry[] = []
  let rollbackJournal: ActivationJournal | null = null
  let journalDigest: string | null = null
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
      if (!entry) continue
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
    const warnings: Diagnostic[] = []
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
            errorMessage(journalError) ?? String(journalError)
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
    const originalError = errorMessage(error) ?? String(error)
    const compensationErrors = new Map<string, string>()
    if (completed.length > 0) {
      for (let index = completed.length - 1; index >= 0; index -= 1) {
        const entry = completed[index]
        if (!entry) continue
        try {
          compensateRollbackEntry(entry, projectInfo, hooks)
        } catch (compensationError) {
          compensationErrors.set(
            entry.target,
            String(errorMessage(compensationError) ?? compensationError),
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
    const diagnostics: Diagnostic[] = [diagnostic("rollback-failed", message, null)]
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
            errorMessage(journalError) ?? String(journalError)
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

function recoveryTextLines(recovery: ActivationRecoveryRecord): string[] {
  const lines: string[] = []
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

export function formatApplyText(result: ActivationApplyResult): string {
  const lines: string[] = []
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

export function formatRollbackText(result: ActivationRollbackResult): string {
  const lines: string[] = []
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
