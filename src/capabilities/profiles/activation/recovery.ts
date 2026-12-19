// activation/recovery.ts — pure recovery classification, target observation
// classification and journal reconciliation decisions (SPEC-0198).

import type {
  ActivationJournal,
} from "./contracts/journal.ts"
import {
  recoveryExpectedFromPreimage,
  recoveryObservationMatches,
  uniqueErrors,
  type ActivationAction,
  type ActivationRecoveryExpected,
  type ActivationRecoveryObserved,
  type ActivationRecoveryRecord,
  type ActivationRecoveryTargetInput,
  type ActivationRecoveryTargetResult,
} from "./model.ts"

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
  state: "preimage" | "applied-postimage" | "unexpected" | "unreadable" | "unknown"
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
