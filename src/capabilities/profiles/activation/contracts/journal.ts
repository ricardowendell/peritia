// activation/contracts/journal.ts — v1 activation journal wire contract,
// builder, phase transition, strict parser and journal assessment (SPEC-0198).

import { sortDiagnostics, type Diagnostic } from "../../model.ts"
import { canonicalJson } from "../../resolver.ts"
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
  sortedPostimage,
  type ActivationAction,
  type ActivationParseResult,
  type ActivationPostimage,
  type ActivationPreimage,
  type SealedApproval,
} from "../model.ts"
import {
  ACTIVATION_BACKUP_PATH,
  buildPostimageForTargets,
  parseActivationBackup,
  type ActivationBackup,
} from "./backup.ts"
import {
  parseActivationReceipt,
  type ActivationReceipt,
  type ActivationReceiptStatus,
} from "./receipt.ts"

export const ACTIVATION_JOURNAL_PATH = ".peritia/activation/journal.json"
export const ACTIVATION_JOURNAL_KIND = "activation-journal"
export const ACTIVATION_JOURNAL_VERSION = ACTIVATION_SCHEMA_VERSION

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
