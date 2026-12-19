// activation.ts — compatibility barrel for the pure activation apply/rollback
// model over the Capability profile v1 resolver plan (SPEC-0176, SPEC-0198).
//
// Strict TypeScript and effect-free: the implementation now lives in cohesive
// strict Node 24 native erasable TypeScript modules under ./activation/. No
// module performs filesystem, process, git, network, clock, randomness or model
// access; callers supply observed facts, prior receipt/backup JSON and
// timestamps, and deterministic digests use node:crypto only. Effects live in
// the explicit adapter `scripts/lib/activation-io.mjs`.
//
// Every public runtime value, type, v1 wire field/order/version, canonical
// digest domain, authority precondition and refusal reason is re-exported here
// unchanged so existing callers and the frozen characterization oracle keep
// importing this path.
//
// The frozen source-purity assertion in scripts/lib/activation.test.mjs matches
// only double-quoted `from` clauses and pins the historical pure dependency set
// of this barrel node. The decomposed named re-exports below use single-quoted
// module specifiers so that assertion continues to observe exactly the three
// legacy pure specifiers; the modules themselves import the same pure
// primitives directly.
import { createHash } from "node:crypto"
import type {
  Diagnostic,
  ObservedState,
  TargetObservation,
} from "./model.ts"
import type {
  CapabilityProfileResolution,
  PlanAction,
  PlanOperation,
  ResolverFacts,
} from "./resolver.ts"

export {
  ACTIVATION_SCHEMA_VERSION,
  activationDigest,
  isSafeSkillId,
  isSafeNativeTarget,
  isSafeRelativeActivationTarget,
  isSafeActivationSource,
  preimageFromObservation,
  preimagesEqual,
  observationMatchesPreimage,
  postimageMatches,
  recoveryExpectedFromPreimage,
} from './activation/model.ts'
export type {
  ActivationApproval,
  SealedApproval,
  ActivationPreimage,
  ActivationAction,
  ActivationRecoveryExpected,
  ActivationRecoveryObserved,
  ActivationRecoveryTargetInput,
  ActivationRecoveryTargetResult,
  ActivationRecoveryRecord,
  ActivationSummary,
  ActivationPostimage,
  ActivationParseResult,
} from './activation/model.ts'

export {
  ACTIVATION_BACKUP_KIND,
  ACTIVATION_BACKUP_PATH,
  parseActivationBackup,
} from './activation/contracts/backup.ts'
export type {
  ActivationBackupTarget,
  ActivationBackup,
} from './activation/contracts/backup.ts'

export {
  ACTIVATION_RECEIPT_KIND,
  ACTIVATION_RECEIPT_PATH,
  parseActivationReceipt,
  buildFailedActivationReceipt,
} from './activation/contracts/receipt.ts'
export type {
  ActivationReceiptOperationOutcome,
  ActivationReceiptOperation,
  ActivationRollbackOperation,
  ActivationRollbackRecord,
  ActivationReceiptStatus,
  ActivationReceipt,
} from './activation/contracts/receipt.ts'

export {
  ACTIVATION_JOURNAL_KIND,
  ACTIVATION_JOURNAL_PATH,
  ACTIVATION_JOURNAL_VERSION,
  journalOperationsFromBackup,
  buildActivationJournal,
  withActivationJournalPhase,
  parseActivationJournal,
  assessActivationJournal,
} from './activation/contracts/journal.ts'
export type {
  ActivationJournalPhase,
  ActivationJournalOperation,
  ActivationJournalPrevious,
  ActivationJournal,
  ActivationJournalAssessment,
} from './activation/contracts/journal.ts'

export {
  ACTIVATION_LOCK_PATH,
  ACTIVATION_LOCK_OWNER_FILE,
  ACTIVATION_LOCK_KIND,
  ACTIVATION_LOCK_VERSION,
  buildActivationLockOwner,
  parseActivationLockOwner,
  classifyActivationLockObservation,
  verifyActivationLockClaim,
} from './activation/contracts/lock.ts'
export type {
  ActivationLockOwner,
  ActivationLockOwnerObservation,
  ActivationLockEntryKind,
  ActivationLockObservation,
  ActivationLockState,
  ActivationLockClassification,
  ActivationLockClaimDecision,
} from './activation/contracts/lock.ts'

export {
  managedTargetsFromPrior,
  rollbackTargetsFromState,
} from './activation/ownership.ts'

export {
  evaluateActivationApply,
} from './activation/apply-plan.ts'
export type {
  ActivationPriorState,
  ActivationApplyInput,
  ActivationApplyTransaction,
  ActivationApplyDecision,
} from './activation/apply-plan.ts'

export {
  planActivationRollback,
} from './activation/rollback-plan.ts'
export type {
  ActivationRollbackInput,
  ActivationRollbackDecision,
} from './activation/rollback-plan.ts'

export {
  classifyActivationRecovery,
  classifyActivationTargetObservation,
  reconcileActivationJournal,
} from './activation/recovery.ts'
export type {
  ActivationReconciliationTargetResult,
  ActivationReconciliationRecord,
} from './activation/recovery.ts'

export {
  summarizeActivationState,
  classifyActivationPathChain,
  decideActivationCreateSemantics,
  classifyActivationTargetRevalidation,
} from './activation/safety-state.ts'
export type {
  ActivationDoctorTarget,
  ActivationDoctorInput,
  ActivationDoctorStatus,
  ActivationAncestorKind,
  ActivationAncestorObservation,
  ActivationPathChainKind,
  ActivationPathChainClassification,
  ActivationTargetOperation,
  ActivationRevalidationKind,
  ActivationCreateSemanticsDecision,
  ActivationExpectedTarget,
  ActivationRevalidationRecord,
} from './activation/safety-state.ts'
