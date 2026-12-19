// activation/safety-state.ts — read-only doctor state summary, path-chain and
// target revalidation, and create/remove semantics decisions (SPEC-0198).

import type { Diagnostic } from "../model.ts"
import {
  parseActivationBackup,
  type ActivationBackup,
} from "./contracts/backup.ts"
import {
  assessActivationJournal,
  parseActivationJournal,
  type ActivationJournal,
  type ActivationJournalPhase,
} from "./contracts/journal.ts"
import {
  parseActivationReceipt,
  type ActivationReceipt,
  type ActivationReceiptStatus,
} from "./contracts/receipt.ts"
import {
  isSafeRelativeActivationTarget,
  recoveryExpectedFromPreimage,
  uniqueErrors,
  type ActivationPreimage,
  type ActivationRecoveryExpected,
  type ActivationRecoveryObserved,
} from "./model.ts"
import {
  classifyActivationTargetObservation,
  reconcileActivationJournal,
} from "./recovery.ts"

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
