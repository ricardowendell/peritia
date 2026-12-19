// activation/rollback-plan.ts — pure rollback validation, postimage drift
// decisions and deterministic restore/idempotent-noop planning (SPEC-0198).

import { sortDiagnostics, type Diagnostic, type ObservedState } from "../model.ts"
import {
  ACTIVATION_BACKUP_PATH,
  buildPostimageForTargets,
  parseActivationBackup,
  type ActivationBackup,
} from "./contracts/backup.ts"
import {
  parseActivationReceipt,
  sealReceipt,
  type ActivationReceipt,
  type ActivationRollbackOperation,
  type ActivationRollbackRecord,
} from "./contracts/receipt.ts"
import {
  activationDigest,
  diagnostic,
  isSafeActivationSource,
  isSafeNativeTarget,
  observationMatchesPreimage,
  preimagesEqual,
  sortedPostimage,
  type ActivationPostimage,
  type ActivationPreimage,
} from "./model.ts"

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

function expectedRestoredPostimage(backup: ActivationBackup): ActivationPostimage {
  const targets: Record<string, ActivationPreimage> = {}
  for (const target of backup.targets) {
    if (target.action === "create-link") targets[target.target] = { kind: "missing" }
    else targets[target.target] = target.preimage
  }
  return sortedPostimage(targets)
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
