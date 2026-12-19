// activation/ownership.ts — managed prior ownership extraction and proof
// predicates shared by apply/rollback planning (SPEC-0198).

import {
  parseActivationBackup,
  type ActivationBackup,
} from "./contracts/backup.ts"
import {
  parseActivationReceipt,
  type ActivationReceipt,
} from "./contracts/receipt.ts"
import { isNonEmptyString, isRecord } from "./model.ts"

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

export function provesManagedOwnership(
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
