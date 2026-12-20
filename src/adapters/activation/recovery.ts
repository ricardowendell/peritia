// src/adapters/activation/recovery.ts — observed recovery, verified
// compensation and interrupted-journal reconciliation orchestration for
// project-local activation apply/rollback (SPEC-0179/0182/0199).
//
// Compensation touches only matching produced state and claims verified
// restoration only when every touched target is observed against the expected
// state; anything else reports recovery-required with explicit next steps. This
// adapter never recursively deletes, overwrites unexpected entries, retries
// automatically or repairs state without a caller-invoked rollback.

import { readlinkSync, unlinkSync } from "node:fs"
import { join } from "node:path"
import {
  ACTIVATION_BACKUP_PATH,
  ACTIVATION_JOURNAL_PATH,
  ACTIVATION_RECEIPT_PATH,
  classifyActivationRecovery,
  isSafeNativeTarget,
  planActivationRollback,
  reconcileActivationJournal,
  withActivationJournalPhase,
  type ActivationAction,
  type ActivationBackup,
  type ActivationBackupTarget,
  type ActivationJournal,
  type ActivationJournalAssessment,
  type ActivationJournalOperation,
  type ActivationPreimage,
  type ActivationReceipt,
  type ActivationReconciliationRecord,
  type ActivationRecoveryTargetInput,
  type ActivationRecoveryRecord,
  type ActivationRollbackOperation,
} from "../../capabilities/profiles/activation.ts"
import {
  HOST_DEFINITIONS,
  type Diagnostic,
  type ObservedState,
} from "../../capabilities/profiles/model.ts"
import {
  ActivationRevalidationError,
  atomicSymlinkWrite,
  captureExpectedChain,
  errorMessage,
  inspectDirectoryChain,
  lstatOrNull,
  observePathTarget,
  revalidateChainOnly,
  revalidateOperation,
  type ActivationHooks,
  type ProjectInfo,
} from "./filesystem.ts"
import {
  dedupeStrings,
  observeJournalTargets,
  observeRecoveryTarget,
} from "./observation.ts"
import { writeStateFileAtomic } from "./state-store.ts"

function diagnostic(code: string, message: string, subject: string | null = null): Diagnostic {
  return { code, severity: "error", message, subject }
}

export type ActivationRollbackOptions = {
  project?: string | null
  profile?: string
  skills?: string
  skillsIndex?: string
  createdAt?: string
}

export type ActivationRollbackResultInput = {
  status: string
  projectRoot: string
  profile: string
  profilePath?: string | undefined
  receipt?: ActivationReceipt | null
  backup?: ActivationBackup | null
  journalDigest?: string | null
  operations?: ActivationRollbackOperation[]
  diagnostics?: Diagnostic[]
  recovery?: ActivationRecoveryRecord | null
  message: string
}

export type RecoveryInterruptedContext = {
  projectRoot: string
  projectCanonical: string
  profilePath: string
  createdAt: string
  hooks?: ActivationHooks | null | undefined
  journal: ActivationJournal
  assessment: ActivationJournalAssessment
  receipt: ActivationReceipt | null
  backup: ActivationBackup | null
}

export type RecoveryInterruptedDependencies<R> = {
  buildRollbackResult: (input: ActivationRollbackResultInput) => R
  continueRollbackLocked: (
    options: ActivationRollbackOptions,
    context: { hooks?: ActivationHooks | null | undefined },
  ) => Promise<R>
}

export type CompensationAppliedEntry = {
  action: ActivationAction
  target: string
  targetAbs?: string
  source: string
  preimage: ActivationPreimage
}

export type CompensationRollbackEntry = {
  action: ActivationAction
  target: string
  targetAbs?: string
  source: string
  preimage: ActivationPreimage
}

export type SafetyEntry = {
  target: string
  host: string
  skillId: string
  action: ActivationAction
  preimage: ActivationPreimage
}

export function journalRollbackOperations(
  journal: ActivationJournal,
): ActivationRollbackOperation[] {
  return journal.operations.map((operation) => ({
    target: operation.target,
    host: operation.host,
    skillId: operation.skillId,
    action: operation.action,
    source: operation.source,
    outcome: operation.action === "create-link" ? "removed" : "restored",
  }))
}

export function journalRecoveryVerified(
  projectRoot: string,
  projectCanonical: string,
  journal: ActivationJournal,
  errors: readonly string[] = [],
): ActivationReconciliationRecord {
  return reconcileActivationJournal({
    journal,
    observations: observeJournalTargets(projectRoot, projectCanonical, journal),
    errors,
  })
}

export function compensateAppliedEntry(
  entry: CompensationAppliedEntry,
  projectInfo: ProjectInfo,
  hooks?: ActivationHooks | null,
): void {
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
  const preimageTarget = entry.preimage.target
  if (observed.kind !== "symlink") return
  if (observed.target === preimageTarget) return
  if (observed.target !== entry.source) return
  revalidateOperation({
    projectInfo,
    target: entry.target,
    operation: "compensation",
    expectedTarget: { kind: "symlink", target: entry.source },
    expectedChain,
  })
  atomicSymlinkWrite(targetAbs, preimageTarget, {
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

export function compensateRollbackEntry(
  entry: CompensationRollbackEntry,
  projectInfo: ProjectInfo,
  hooks?: ActivationHooks | null,
): void {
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
  const preimageTarget = entry.preimage.target
  if (observed.kind !== "symlink") return
  if (observed.target === entry.source) return
  if (observed.target !== preimageTarget) return
  revalidateOperation({
    projectInfo,
    target: entry.target,
    operation: "compensation",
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
        operation: "compensation",
        expectedTarget: { kind: "symlink", target: preimageTarget },
        expectedChain,
      }),
  })
}

export function addRevalidationDiagnostic(diagnostics: Diagnostic[], error: unknown): void {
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

export function expectedAppliedForBackup(
  backup: ActivationBackup,
): Record<string, ActivationPreimage> {
  const targets: Record<string, ActivationPreimage> = {}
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

export function syntheticPostimageObservation(backup: ActivationBackup): ObservedState {
  const targets: ObservedState["targets"] = {}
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

export function safetyDiagnosticsForEntries(
  projectRoot: string,
  projectCanonical: string,
  entries: readonly (ActivationBackupTarget | ActivationJournalOperation | SafetyEntry)[],
): Diagnostic[] {
  const diagnostics: Diagnostic[] = []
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
      diagnostics.push(diagnostic("host-root-unsafe", chain.reason ?? "unsafe host root", definition.root))
    }
  }
  return diagnostics
}

export async function recoverInterruptedJournal<R>(
  options: ActivationRollbackOptions,
  context: RecoveryInterruptedContext,
  dependencies: RecoveryInterruptedDependencies<R>,
): Promise<R> {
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
  const { buildRollbackResult, continueRollbackLocked } = dependencies
  const projectInfo: ProjectInfo = { projectRoot, projectCanonical }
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
    const completed: CompensationRollbackEntry[] = []
    let phase = "operations"
    let journalDigest: string | null = journal.digest
    try {
      for (let index = 0; index < backup.targets.length; index += 1) {
        const entry = backup.targets[index]
        if (!entry) continue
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
      const warnings: Diagnostic[] = []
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
            errorMessage(journalError) ?? String(journalError)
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
      const originalError = errorMessage(error) ?? String(error)
      const compensationErrors = new Map<string, string>()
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
      const recovery = classifyActivationRecovery({
        expectedState: "applied-postimage",
        targets: backup.targets.map(
          (entry): ActivationRecoveryTargetInput => ({
            target: entry.target,
            expected: { kind: "symlink", target: entry.source },
            observed: observeRecoveryTarget(projectRoot, projectCanonical, entry.target),
            error: compensationErrors.get(entry.target) ?? null,
          }),
        ),
        errors: dedupeStrings([originalError, ...compensationErrors.values()]),
      })
      const message = `rollback recovery failed; ${recovery.message}: ${originalError}`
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
  const completed: CompensationRollbackEntry[] = []
  let phase = "operations"
  let journalDigest: string | null = journal.digest
  try {
    for (let index = 0; index < journal.operations.length; index += 1) {
      const operation = journal.operations[index]
      if (!operation) continue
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
    const warnings: Diagnostic[] = []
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
          errorMessage(journalError) ?? String(journalError)
        }`,
        subject: ACTIVATION_JOURNAL_PATH,
      })
    }
    if (previous.receipt && previous.receipt.status === "applied" && previous.backup) {
      // The latest applied receipt was restored; rollback owns it, so continue
      // until the applied transaction is also rolled back (repeated invocation
      // is then an idempotent no-op). Continue inside the already-held lock.
      return await continueRollbackLocked(options, { hooks })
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
    const originalError = errorMessage(error) ?? String(error)
    const compensationErrors = new Map<string, string>()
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
    const recovery = classifyActivationRecovery({
      expectedState: "applied-postimage",
      targets: journal.operations.map(
        (operation): ActivationRecoveryTargetInput => ({
          target: operation.target,
          expected: { kind: "symlink", target: operation.source },
          observed: observeRecoveryTarget(projectRoot, projectCanonical, operation.target),
          error: compensationErrors.get(operation.target) ?? null,
        }),
      ),
      errors: dedupeStrings([originalError, ...compensationErrors.values()]),
    })
    const message = `rollback recovery failed; ${recovery.message}: ${originalError}`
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
