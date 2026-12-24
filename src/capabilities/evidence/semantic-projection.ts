// semantic-projection.ts — pure, effect-free strict-TypeScript semantic
// projection and conservative affected-input closure over existing detailed
// evidence bundle facts (SPEC-0231 / #121 semantic slice).
//
// No filesystem, process, git, network, clock, randomness, model or new
// dependency access. Callers supply read-only DetailedBundleFacts; this module
// maps, sanitizes, orders and projects them. It never promotes unresolved role
// labels, semantic-only support, conflicts, invalid receipts or unknown scope.
// Every projection is assessment data only, never approval, current
// eligibility, authorization, an enforced gate allow or merge authority.

import { UNTRUSTED_DATA_NOTICE, sanitizeUntrustedText, stableJson } from "./context.ts"
import { compareText, isRecord } from "./context/primitives.ts"
import { buildReviewReadyProjection } from "./review-ready.ts"
import type {
  BundleFinding,
  BundleInspectionResult,
  BundleCurrentBinding,
  BundleCurrentObligation,
  DetailedBundleFacts,
  DetailedBundlePacket,
  DetailedBundleReceipt,
  DetailedClaimComparison,
  DetailedCurrentFacts,
  DetailedInputComparison,
  DetailedProducer,
  DetailedReceiptInput,
  DetailedReceiptResult,
  EvidenceBundleManifest,
} from "./bundle.ts"

export const SEMANTIC_PROJECTION_SCHEMA = "peritia/evidence-semantic-projection/1"
export const SEMANTIC_PROJECTION_CONTRACT_VERSION = "1.0.0"
export const SEMANTIC_PROJECTION_AUTHORIZATION =
  "none — assessment data only; never approval, current eligibility, an enforced gate allow or consumer authorization"
export const SEMANTIC_PROJECTION_BOUNDARY =
  "Assessment only: this projection is read-only semantic/closure data over existing bundle facts; it is never approval, Evidence eligibility, current eligibility, authorization, an enforced gate allow or merge authority. Unresolved role labels are working labels only, not accepted glossary terms; conflicts, unknown scope, invalid or semantic-only support are never promoted."

export type SemanticLabelStatus =
  | "accepted_equivalent"
  | "accepted_distinct"
  | "unresolved_working_label"
  | "decomposed_unresolved"

export type SemanticRoleSource = {
  readonly role: string
  readonly accepted_terms: readonly string[]
  readonly label_status: SemanticLabelStatus
  readonly adjacent_terms: readonly string[]
  readonly canonical_sources: readonly string[]
  readonly note: string
}

function freezeRoleSource(entry: SemanticRoleSource): SemanticRoleSource {
  Object.freeze(entry.accepted_terms)
  Object.freeze(entry.adjacent_terms)
  Object.freeze(entry.canonical_sources)
  return Object.freeze(entry)
}

export const SEMANTIC_ROLE_SOURCES: readonly SemanticRoleSource[] = Object.freeze([
  freezeRoleSource({
    role: "obligation_definition",
    accepted_terms: Object.freeze(["Obligation"]),
    label_status: "accepted_equivalent",
    adjacent_terms: Object.freeze([]),
    canonical_sources: Object.freeze([
      "docs/glossary.md (Obligation)",
      "src/capabilities/spec/contract.ts",
      "src/capabilities/evidence/implementation-contract.ts",
    ]),
    note: "descriptive #121 role only, not a new term.",
  }),
  freezeRoleSource({
    role: "criterion",
    accepted_terms: Object.freeze(["AcceptanceCriterion"]),
    label_status: "accepted_distinct",
    adjacent_terms: Object.freeze([]),
    canonical_sources: Object.freeze([
      "docs/glossary.md (AcceptanceCriterion)",
      "contracts/review/review-packet.schema.json",
    ]),
    note: "explicit accepted mapping, not one of the six #121 distinctions, never promoted to Obligation.",
  }),
  freezeRoleSource({
    role: "observation",
    accepted_terms: Object.freeze(["Observation", "Predicate result"]),
    label_status: "accepted_equivalent",
    adjacent_terms: Object.freeze([]),
    canonical_sources: Object.freeze([
      "docs/glossary.md (Observation)",
      "docs/glossary.md (Predicate result)",
      "contracts/evidence/evidence.schema.json",
    ]),
    note: "recorded value/artifact reference distinct from named outcome; candidate fact wording explicitly rejected with no entry/alias.",
  }),
  freezeRoleSource({
    role: "applicability_decision",
    accepted_terms: Object.freeze([]),
    label_status: "unresolved_working_label",
    adjacent_terms: Object.freeze(["Requirement", "Readiness", "SpecReadinessReport"]),
    canonical_sources: Object.freeze([
      "docs/analysis/architecture/contract-semantic-refresh.md",
      "src/capabilities/evidence/context/assess.ts",
    ]),
    note: "no invented accepted term or glossary edit.",
  }),
  freezeRoleSource({
    role: "check_execution",
    accepted_terms: Object.freeze([]),
    label_status: "unresolved_working_label",
    adjacent_terms: Object.freeze(["Producer", "Predicate result", "Execution identity", "Effect class"]),
    canonical_sources: Object.freeze([
      "docs/analysis/architecture/contract-semantic-refresh.md",
      "contracts/evidence/evidence.schema.json",
    ]),
    note: "unresolved working label only.",
  }),
  freezeRoleSource({
    role: "receipt_eligibility",
    accepted_terms: Object.freeze([]),
    label_status: "decomposed_unresolved",
    adjacent_terms: Object.freeze(["Evidence eligibility", "Derived grading", "Gate", "Enforcement boundary", "Producer provenance"]),
    canonical_sources: Object.freeze([
      "docs/analysis/architecture/contract-semantic-refresh.md",
      "contracts/evidence/README.md",
      "src/capabilities/evidence/eligibility.ts",
    ]),
    note: "NOT equivalent to accepted Evidence eligibility; decomposed into structural/contextual/derived-grading/gate/enforcement/store validation.",
  }),
  freezeRoleSource({
    role: "consumer_authorization",
    accepted_terms: Object.freeze([]),
    label_status: "unresolved_working_label",
    adjacent_terms: Object.freeze(["Approval", "Review exception", "Enforcement boundary"]),
    canonical_sources: Object.freeze([
      "docs/analysis/architecture/contract-semantic-refresh.md",
      "src/capabilities/evidence/review-gate.ts",
    ]),
    note: "decomposed onto adjacent caller authority terms; projection always none, no authority created.",
  }),
])

const RAW_SEMANTIC_DEPENDENCY_KINDS: readonly [
  "source",
  "config",
  "test",
  "tool",
  "policy",
  "subject",
  "spec",
  "declared_dependency",
  "unknown",
] = [
  "source",
  "config",
  "test",
  "tool",
  "policy",
  "subject",
  "spec",
  "declared_dependency",
  "unknown",
]
export const SEMANTIC_DEPENDENCY_KINDS = Object.freeze(RAW_SEMANTIC_DEPENDENCY_KINDS)

const RAW_SEMANTIC_DEPENDENCY_STATES: readonly [
  "match",
  "mismatch",
  "missing",
  "unrelated",
  "invalid",
  "unknown",
] = [
  "match",
  "mismatch",
  "missing",
  "unrelated",
  "invalid",
  "unknown",
]
export const SEMANTIC_DEPENDENCY_STATES = Object.freeze(RAW_SEMANTIC_DEPENDENCY_STATES)

const RAW_SEMANTIC_SUPPORT_KINDS: readonly [
  "deterministic",
  "semantic",
  "mixed",
  "none",
  "unknown",
] = [
  "deterministic",
  "semantic",
  "mixed",
  "none",
  "unknown",
]
export const SEMANTIC_SUPPORT_KINDS = Object.freeze(RAW_SEMANTIC_SUPPORT_KINDS)

const RAW_SEMANTIC_OBLIGATION_STATES: readonly [
  "recorded-pass",
  "ineligible",
  "unknown",
  "stale",
  "unresolved",
  "missing",
  "conflict",
  "failed",
  "error",
  "not-applicable",
] = [
  "recorded-pass",
  "ineligible",
  "unknown",
  "stale",
  "unresolved",
  "missing",
  "conflict",
  "failed",
  "error",
  "not-applicable",
]
export const SEMANTIC_OBLIGATION_STATES = Object.freeze(RAW_SEMANTIC_OBLIGATION_STATES)

const RAW_SEMANTIC_RESULT_OUTCOMES: readonly [
  "pass",
  "fail",
  "unknown",
  "error",
  "not_applicable",
] = [
  "pass",
  "fail",
  "unknown",
  "error",
  "not_applicable",
]
export const SEMANTIC_RESULT_OUTCOMES = Object.freeze(RAW_SEMANTIC_RESULT_OUTCOMES)

const RAW_SEMANTIC_PREDICATE_RESULT_STATES: readonly [
  "observed",
  "conflict",
  "unknown",
] = [
  "observed",
  "conflict",
  "unknown",
]
export const SEMANTIC_PREDICATE_RESULT_STATES = Object.freeze(RAW_SEMANTIC_PREDICATE_RESULT_STATES)

const RAW_SEMANTIC_APPLICABILITY_STATES: readonly [
  "match",
  "mismatch",
  "invalid",
  "unknown",
] = [
  "match",
  "mismatch",
  "invalid",
  "unknown",
]
export const SEMANTIC_APPLICABILITY_STATES = Object.freeze(RAW_SEMANTIC_APPLICABILITY_STATES)

const RAW_SEMANTIC_CLOSURE_SCOPES: readonly [
  "complete",
  "partial",
  "unknown",
] = [
  "complete",
  "partial",
  "unknown",
]
export const SEMANTIC_CLOSURE_SCOPES = Object.freeze(RAW_SEMANTIC_CLOSURE_SCOPES)
const RAW_SEMANTIC_CLOSURE_STATUSES: readonly [
  "complete",
  "partial",
  "unknown",
] = [
  "complete",
  "partial",
  "unknown",
]
export const SEMANTIC_CLOSURE_STATUSES = Object.freeze(RAW_SEMANTIC_CLOSURE_STATUSES)
const RAW_SEMANTIC_PRESERVATION_STATUSES: readonly [
  "preserved",
  "not_preserved",
  "unknown",
] = [
  "preserved",
  "not_preserved",
  "unknown",
]
export const SEMANTIC_PRESERVATION_STATUSES = Object.freeze(RAW_SEMANTIC_PRESERVATION_STATUSES)
const RAW_SEMANTIC_CONFLICT_KINDS: readonly [
  "obligation",
  "criterion",
  "receipt",
  "predicate_result",
  "dependency",
] = [
  "obligation",
  "criterion",
  "receipt",
  "predicate_result",
  "dependency",
]
export const SEMANTIC_CONFLICT_KINDS = Object.freeze(RAW_SEMANTIC_CONFLICT_KINDS)

const RAW_SEMANTIC_REASON_CODES: readonly [
  "bundle_findings",
  "claim_mismatch",
  "conflicting_identity",
  "conflicting_results",
  "current_facts_absent",
  "dependency_coverage_partial",
  "dependency_coverage_unknown",
  "dependency_declared_unmatched",
  "dependency_digest_mismatch",
  "dependency_duplicate_id",
  "dependency_invalid_declaration",
  "dependency_kind_unknown",
  "dependency_scope_partial",
  "dependency_scope_unknown",
  "embedded_receipt_claim_mismatch",
  "input_mismatch",
  "input_missing",
  "input_unrelated",
  "inputs_mismatch",
  "inputs_missing",
  "integrity_ineligible",
  "lineage_unknown",
  "manifest_missing",
  "missing_result",
  "no_confirmed_binding",
  "policy_mismatch",
  "policy_missing",
  "producer_not_trusted",
  "required_unknown",
  "result_error",
  "result_failed",
  "result_not_applicable",
  "result_unknown",
  "semantic_support_only",
  "spec_mismatch",
  "spec_missing",
  "subject_mismatch",
  "subject_missing",
  "support_kind_unknown",
  "tool_version_mismatch",
  "tool_version_missing",
  "trust_ineligible",
] = [
  "bundle_findings",
  "claim_mismatch",
  "conflicting_identity",
  "conflicting_results",
  "current_facts_absent",
  "dependency_coverage_partial",
  "dependency_coverage_unknown",
  "dependency_declared_unmatched",
  "dependency_digest_mismatch",
  "dependency_duplicate_id",
  "dependency_invalid_declaration",
  "dependency_kind_unknown",
  "dependency_scope_partial",
  "dependency_scope_unknown",
  "embedded_receipt_claim_mismatch",
  "input_mismatch",
  "input_missing",
  "input_unrelated",
  "inputs_mismatch",
  "inputs_missing",
  "integrity_ineligible",
  "lineage_unknown",
  "manifest_missing",
  "missing_result",
  "no_confirmed_binding",
  "policy_mismatch",
  "policy_missing",
  "producer_not_trusted",
  "required_unknown",
  "result_error",
  "result_failed",
  "result_not_applicable",
  "result_unknown",
  "semantic_support_only",
  "spec_mismatch",
  "spec_missing",
  "subject_mismatch",
  "subject_missing",
  "support_kind_unknown",
  "tool_version_mismatch",
  "tool_version_missing",
  "trust_ineligible",
]
export const SEMANTIC_REASON_CODES = Object.freeze(RAW_SEMANTIC_REASON_CODES)

export type SemanticDependencyKind = (typeof SEMANTIC_DEPENDENCY_KINDS)[number]
export type SemanticDependencyState = (typeof SEMANTIC_DEPENDENCY_STATES)[number]
export type SemanticSupportKind = (typeof SEMANTIC_SUPPORT_KINDS)[number]
export type SemanticObligationState = (typeof SEMANTIC_OBLIGATION_STATES)[number]
export type SemanticResultOutcome = (typeof SEMANTIC_RESULT_OUTCOMES)[number]
export type SemanticObligationResult = SemanticResultOutcome | "missing" | "conflict"
export type SemanticPredicateResultState = (typeof SEMANTIC_PREDICATE_RESULT_STATES)[number]
export type SemanticApplicabilityState = (typeof SEMANTIC_APPLICABILITY_STATES)[number]
export type SemanticClosureScope = (typeof SEMANTIC_CLOSURE_SCOPES)[number]
export type SemanticClosureStatus = (typeof SEMANTIC_CLOSURE_STATUSES)[number]
export type SemanticPreservationStatus = (typeof SEMANTIC_PRESERVATION_STATUSES)[number]
export type SemanticConflictKind = (typeof SEMANTIC_CONFLICT_KINDS)[number]
export type SemanticReasonCode = (typeof SEMANTIC_REASON_CODES)[number]

export type SemanticDependencyDeclaration = {
  readonly id: string
  readonly kind: SemanticDependencyKind
  readonly ref: string | null
  readonly digest: string | null
}

export type SemanticSupportAnnotation = "deterministic" | "semantic" | "mixed"

export type SemanticProjectionOptions = {
  readonly dependency_scope?: "complete" | "partial" | "unknown" | null
  readonly dependencies?: readonly SemanticDependencyDeclaration[] | null
  readonly support?: Readonly<Record<string, "deterministic" | "semantic" | "mixed">> | null
}

export type SemanticSubjectRecorded = {
  readonly base: string | null
  readonly head: string | null
  readonly working_tree_digest: string | null
  readonly reviewed_subject_digest: string | null
}

export type SemanticSubjectCurrent = {
  readonly base: string | null
  readonly head: string | null
  readonly workingTreeDigest: string | null
  readonly reviewedSubjectDigest: string | null
}

export type SemanticSpecIdentity = {
  readonly id: string | null
  readonly digest: string | null
  readonly scope: readonly string[] | null
}

export type SemanticApplicabilityStates = {
  readonly subject: string
  readonly policy: string
  readonly spec: string
  readonly inputs: string
  readonly tool_version: string
}

export type SemanticApplicability = {
  readonly status: string
  readonly current_supplied: boolean
  readonly supplied_fields: readonly string[]
  readonly states: SemanticApplicabilityStates
}

export type SemanticSourceSection = {
  readonly bundle_present: boolean
  readonly bundle_id: string | null
  readonly subject: {
    readonly recorded: SemanticSubjectRecorded | null
    readonly current: SemanticSubjectCurrent | null
    readonly state: string
    readonly current_supplied: boolean
  }
  readonly policy: {
    readonly recorded_digest: string | null
    readonly current_digest: string | null
    readonly state: string
  }
  readonly spec: {
    readonly recorded: SemanticSpecIdentity | null
    readonly current: SemanticSpecIdentity | null
    readonly state: string
  }
  readonly applicability: SemanticApplicability
}

export type SemanticBinding = {
  readonly obligation: string
  readonly predicate: string
  readonly confirmed: boolean
  readonly confirmed_by: string
  readonly scope: readonly string[] | null
}

export type SemanticObligation = {
  readonly id: string
  readonly ref: string
  readonly kind: string
  readonly statement_untrusted: string | null
  readonly source: "caller-supplied"
  readonly spec: string | null
  readonly task: string | null
  readonly definition_status: "declared"
  readonly canonical_source: "Obligation"
  readonly binding: SemanticBinding | null
  readonly predicate: string | null
  readonly result: SemanticObligationResult
  readonly disposition: SemanticObligationState
  readonly support_kind: SemanticSupportKind
  readonly semantic_only: boolean
  readonly reason_codes: readonly SemanticReasonCode[]
}

export type SemanticCriterion = {
  readonly id: string
  readonly ref: string
  readonly text_digest: string
  readonly canonical_source: "AcceptanceCriterion"
  readonly definition_status: "declared"
  readonly reason_codes: readonly SemanticReasonCode[]
}

export type SemanticObservation = {
  readonly id: string
  readonly ref: string
  readonly canonical_source: "Observation"
  readonly kind: SemanticDependencyKind | "unknown"
  readonly state: SemanticDependencyState
  readonly recorded_digest: string | null
  readonly current_digest: string | null
  readonly source: "recorded" | "current_only" | "unknown"
  readonly recorded_in: readonly string[]
  readonly reason_codes: readonly SemanticReasonCode[]
}

export type SemanticPredicateResult = {
  readonly id: string
  readonly ref: string
  readonly predicate: string
  readonly receipt_ref: string
  readonly artifact_path: string
  readonly outcome: SemanticResultOutcome
  readonly state: SemanticPredicateResultState
  readonly support_kind: SemanticSupportKind
  readonly semantic_only: boolean
  readonly evidence_basis: string | null
  readonly lineage_ok: boolean
  readonly lineage_detail: string
  readonly producer: string | null
  readonly reason_codes: readonly SemanticReasonCode[]
  readonly canonical_source: "Predicate result"
}

export type SemanticReceiptResult = {
  readonly id: string
  readonly result_untrusted: string
  readonly accepted: boolean
}

export type SemanticReceipt = {
  readonly id: string
  readonly ref: string
  readonly bundle_path: string
  readonly canonical_source: "Evidence receipt"
  readonly producer: string | null
  readonly evidence_basis: string | null
  readonly structural_validity: "valid" | "invalid"
  readonly validation_errors: readonly string[]
  readonly results: readonly SemanticReceiptResult[]
  readonly provenance_trust: "trusted" | "untrusted" | "unknown"
  readonly applicability: SemanticApplicability
  readonly derived_grading: {
    readonly evidence_basis: string | null
    readonly lineage_ok: boolean
    readonly lineage_detail: string
  }
  readonly gate_assessment: "not_projected"
  readonly evidence_eligibility: "not_supplied"
  readonly consumer_authorization: "none"
  readonly enforce_eligible: false
  readonly reason_codes: readonly SemanticReasonCode[]
}

export type SemanticFinding = {
  readonly code: string
  readonly message: string
  readonly path: string | null
  readonly source: "bundle" | "claim"
}

export type SemanticUnknown = {
  readonly code: string
  readonly detail: string
  readonly ref: string | null
  readonly source: "manifest"
  readonly classification: "required" | "informational"
}

export type SemanticOmission = {
  readonly code: string
  readonly detail: string
  readonly scope: string
  readonly source: "manifest"
}

export type SemanticClaimComparison = {
  readonly receipt_id: string
  readonly claim_index: number
  readonly artifact_path: string | null
  readonly artifact_status: string | null
  readonly status: string
  readonly mismatched_fields: readonly string[]
}

export type SemanticConflict = {
  readonly kind: SemanticConflictKind
  readonly id: string
  readonly ref: string | null
  readonly reason_codes: readonly SemanticReasonCode[]
}

export type SemanticDependencyNode = {
  readonly id: string
  readonly kind: SemanticDependencyKind
  readonly state: SemanticDependencyState
  readonly recorded_digest: string | null
  readonly current_digest: string | null
  readonly source: "fixed" | "observed" | "declared"
  readonly reason_codes: readonly SemanticReasonCode[]
}

export type SemanticClosure = {
  readonly scope: SemanticClosureScope
  readonly status: SemanticClosureStatus
  readonly reason_codes: readonly SemanticReasonCode[]
  readonly dependencies: readonly SemanticDependencyNode[]
  readonly unaffected_preservation: SemanticPreservationStatus
  readonly conservative_rerun_required: boolean
  readonly enforce_eligible: false
}

export type SemanticConsumerAuthorization = {
  readonly status: "none"
  readonly authorization: string
  readonly note: string
}

export type SemanticProjection = {
  readonly schema: string
  readonly contract_version: string
  readonly query_only: true
  readonly authorization: string
  readonly enforce_eligible: false
  readonly boundary: string
  readonly untrusted_data_notice: string
  readonly role_sources: readonly SemanticRoleSource[]
  readonly source: SemanticSourceSection
  readonly obligations: readonly SemanticObligation[]
  readonly criteria: readonly SemanticCriterion[]
  readonly observations: readonly SemanticObservation[]
  readonly predicate_results: readonly SemanticPredicateResult[]
  readonly receipts: readonly SemanticReceipt[]
  readonly findings: readonly SemanticFinding[]
  readonly unknowns: readonly SemanticUnknown[]
  readonly omissions: readonly SemanticOmission[]
  readonly claim_comparisons: readonly SemanticClaimComparison[]
  readonly conflicts: readonly SemanticConflict[]
  readonly closure: SemanticClosure
  readonly consumer_authorization: SemanticConsumerAuthorization
}

export type SemanticProjectionResult = {
  readonly projection: SemanticProjection
  readonly json: string
}

// ---------------------------------------------------------------------------
// Local bounded sanitization mirroring the private review-ready helpers and
// reusing the existing shared untrusted-text sanitizer.

const MAX_TEXT = 400
const ABSOLUTE_PATH_PATTERN = /(^|[^A-Za-z0-9._-])\/(?:[A-Za-z0-9._-]+\/)+[A-Za-z0-9._-]*/g
const ACTIVE_URI_PATTERN = /\b(?:javascript|data|vbscript):[^\s)"'`]+/gi
const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"])

function sanitizeText(value: unknown): string {
  if (typeof value !== "string") return ""
  let text = sanitizeUntrustedText(value, MAX_TEXT)
  text = text.replace(ABSOLUTE_PATH_PATTERN, "$1[redacted-path]")
  text = text.replace(ACTIVE_URI_PATTERN, "[redacted-uri]")
  return text
}

function nullableText(value: unknown): string | null {
  if (value === null || value === undefined) return null
  if (typeof value !== "string") return null
  return sanitizeText(value)
}

function readOwn(record: Record<string, unknown>, key: string): unknown {
  return Object.prototype.hasOwnProperty.call(record, key) ? record[key] : undefined
}

function uniqueSorted(values: readonly string[]): string[] {
  return [...new Set(values)].sort(compareText)
}

function sortedUniqueReasons(values: Iterable<SemanticReasonCode>): SemanticReasonCode[] {
  return [...new Set(values)].sort(compareText)
}

function sanitizedSortedStrings(values: readonly string[]): string[] {
  return uniqueSorted(values.map((item) => sanitizeText(item)))
}

function sanitizedSortedMultiset(values: readonly string[]): string[] {
  return values.map((item) => sanitizeText(item)).sort(compareText)
}

function toReasonCode(value: string): SemanticReasonCode | null {
  for (const code of SEMANTIC_REASON_CODES) {
    if (code === value) return code
  }
  return null
}

function toDependencyKind(value: unknown): SemanticDependencyKind | null {
  for (const kind of SEMANTIC_DEPENDENCY_KINDS) {
    if (kind === value) return kind
  }
  return null
}

function toDependencyState(value: unknown): SemanticDependencyState | null {
  for (const state of SEMANTIC_DEPENDENCY_STATES) {
    if (state === value) return state
  }
  return null
}

function toObligationState(value: string): SemanticObligationState | null {
  for (const state of SEMANTIC_OBLIGATION_STATES) {
    if (state === value) return state
  }
  return null
}

function toResultOutcome(value: string): SemanticResultOutcome | null {
  for (const outcome of SEMANTIC_RESULT_OUTCOMES) {
    if (outcome === value) return outcome
  }
  return null
}

// ---------------------------------------------------------------------------
// Light structural guards for valid typed facts plus conservative defaults.

function isStringArray(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((item: unknown) => typeof item === "string")
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string"
}

function isProducer(value: unknown): value is DetailedProducer {
  return isRecord(value) && typeof value.name === "string" && typeof value.version === "string"
}

function isReceiptInput(value: unknown): value is DetailedReceiptInput {
  return isRecord(value) && typeof value.ref === "string" && typeof value.digest === "string"
}

function isReceiptResult(value: unknown): value is DetailedReceiptResult {
  return isRecord(value) && typeof value.id === "string" && typeof value.result === "string"
}

function isBundleFinding(value: unknown): value is BundleFinding {
  return (
    isRecord(value) &&
    typeof value.code === "string" &&
    typeof value.message === "string" &&
    (value.path === null || typeof value.path === "string")
  )
}

function isClaimComparison(value: unknown): value is DetailedClaimComparison {
  if (!isRecord(value)) return false
  if (typeof value.receipt_id !== "string" || typeof value.claim_index !== "number") return false
  if (!isNullableString(value.artifact_path)) return false
  if (value.artifact_status !== null && value.artifact_status !== "valid" && value.artifact_status !== "invalid") {
    return false
  }
  if (value.status !== "match" && value.status !== "mismatch" && value.status !== "missing_artifact") {
    return false
  }
  return isStringArray(value.mismatched_fields)
}

function isDetailedReceipt(value: unknown): value is DetailedBundleReceipt {
  if (!isRecord(value)) return false
  if (typeof value.id !== "string" || typeof value.bundle_path !== "string") return false
  if (value.status !== "valid" && value.status !== "invalid") return false
  if (!isStringArray(value.validation_errors)) return false
  if (value.producer !== null && !isProducer(value.producer)) return false
  if (!isNullableString(value.evidence_basis)) return false
  if (!Array.isArray(value.inputs) || !value.inputs.every(isReceiptInput)) return false
  if (!Array.isArray(value.results) || !value.results.every(isReceiptResult)) return false
  if (!isRecord(value.lineage) || typeof value.lineage.ok !== "boolean" || typeof value.lineage.detail !== "string") {
    return false
  }
  return true
}

function isCurrentObligation(value: unknown): value is BundleCurrentObligation {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.kind === "string" &&
    isNullableString(value.statement) &&
    isNullableString(value.task) &&
    isNullableString(value.spec)
  )
}

function isCurrentBinding(value: unknown): value is BundleCurrentBinding {
  if (!isRecord(value)) return false
  if (typeof value.obligation !== "string" || typeof value.predicate !== "string") return false
  if (!(value.confirmed === null || typeof value.confirmed === "boolean")) return false
  if (!isNullableString(value.confirmedBy)) return false
  if (value.scope !== null && !isStringArray(value.scope)) return false
  return true
}

function isInputComparison(value: unknown): value is DetailedInputComparison {
  if (!isRecord(value)) return false
  if (typeof value.ref !== "string") return false
  if (!isNullableString(value.recorded_digest) || !isNullableString(value.current_digest)) return false
  const state = toDependencyState(value.state)
  return state !== null
}

function isSubjectRecord(value: unknown): boolean {
  if (value === null) return true
  if (!isRecord(value)) return false
  return (
    isNullableString(value.base) &&
    isNullableString(value.head) &&
    isNullableString(value.workingTreeDigest) &&
    isNullableString(value.reviewedSubjectDigest)
  )
}

function isSpecRecord(value: unknown): boolean {
  if (value === null) return true
  if (!isRecord(value)) return false
  if (!isNullableString(value.id) || !isNullableString(value.digest)) return false
  return value.scope === null || isStringArray(value.scope)
}

function isCurrentFacts(value: unknown): value is DetailedCurrentFacts {
  if (!isRecord(value)) return false
  if (typeof value.supplied !== "boolean" || !isStringArray(value.supplied_fields)) return false
  if (!isSubjectRecord(value.subject)) return false
  if (!isNullableString(value.policy_digest)) return false
  if (!isSpecRecord(value.spec)) return false
  if (value.trusted_producers !== null && !isStringArray(value.trusted_producers)) return false
  if (value.required_checks !== null && !isStringArray(value.required_checks)) return false
  if (!Array.isArray(value.obligations) || !value.obligations.every(isCurrentObligation)) return false
  if (!Array.isArray(value.bindings) || !value.bindings.every(isCurrentBinding)) return false
  if (value.inputs !== null && (!Array.isArray(value.inputs) || !value.inputs.every(isReceiptInput))) return false
  if (!Array.isArray(value.input_comparison) || !value.input_comparison.every(isInputComparison)) return false
  for (const key of ["recorded_producers", "receipt_producers", "manifest_producers", "untrusted_producers"]) {
    if (!isStringArray(value[key])) return false
  }
  if (typeof value.tool_manifest_mismatch !== "boolean") return false
  if (value.dependency_coverage !== "complete" && value.dependency_coverage !== "partial" && value.dependency_coverage !== "unknown") {
    return false
  }
  if (!isRecord(value.applicability)) return false
  const applicability = value.applicability
  if (typeof applicability.status !== "string" || typeof applicability.current_supplied !== "boolean") return false
  if (!isStringArray(applicability.supplied_fields)) return false
  if (!isRecord(applicability.states)) return false
  const states = applicability.states
  for (const key of ["subject", "policy", "spec", "inputs", "tool_version"]) {
    if (typeof states[key] !== "string") return false
  }
  return true
}

function isManifest(value: unknown): value is EvidenceBundleManifest {
  if (!isRecord(value)) return false
  if (typeof value.schema_version !== "string" || typeof value.kind !== "string") return false
  if (typeof value.bundle_id !== "string" || typeof value.created_at !== "string") return false
  if (!isProducer(value.producer) || !isStringArray(value.supported_versions)) return false
  if (!isRecord(value.original_provenance)) return false
  if (!Array.isArray(value.original_provenance.original_producers)) return false
  if (!isRecord(value.subject) || !isRecord(value.spec)) return false
  if (typeof value.policy_digest !== "string") return false
  if (typeof value.digest_algorithm !== "string" || !isStringArray(value.digest_domains)) return false
  if (!isRecord(value.scope) || !Array.isArray(value.artifacts)) return false
  if (!isRecord(value.lineage) || typeof value.lineage.status !== "string") return false
  if (!Array.isArray(value.lineage.parents) || !Array.isArray(value.lineage.omissions)) return false
  if (!Array.isArray(value.omissions) || !Array.isArray(value.unknowns)) return false
  if (!isRecord(value.assessment_vs_enforced) || typeof value.authorization !== "string") return false
  return true
}

function isPacketCriterion(value: unknown): boolean {
  return isRecord(value) && typeof value.id === "string" && typeof value.text_digest === "string"
}

function isPacketCheck(value: unknown): boolean {
  return isRecord(value) && typeof value.id === "string" && typeof value.required === "boolean"
}

function isPacket(value: unknown): value is DetailedBundlePacket {
  if (!isRecord(value)) return false
  if (typeof value.artifact_path !== "string" || value.valid !== true) return false
  if (!isNullableString(value.schema_version) || !isNullableString(value.id) || !isNullableString(value.created_at)) {
    return false
  }
  if (value.subject !== null && !isRecord(value.subject)) return false
  if (value.spec !== null && !isRecord(value.spec)) return false
  if (!isNullableString(value.policy_digest)) return false
  if (!Array.isArray(value.criteria) || !value.criteria.every(isPacketCriterion)) return false
  if (!Array.isArray(value.checks) || !value.checks.every(isPacketCheck)) return false
  if (!Array.isArray(value.receipt_claims)) return false
  return true
}

function isInspection(value: unknown): value is BundleInspectionResult {
  if (!isRecord(value)) return false
  if (typeof value.schema !== "string" || typeof value.verb !== "string") return false
  if (typeof value.query_only !== "boolean" || typeof value.enforce_eligible !== "boolean") return false
  if (!isRecord(value.bundle) || !Array.isArray(value.artifacts)) return false
  if (!isRecord(value.recorded_provenance)) return false
  if (!isRecord(value.applicability)) return false
  if (!Array.isArray(value.findings)) return false
  return true
}

function emptyInspection(): BundleInspectionResult {
  return {
    schema: "peritia/evidence-bundle-result/1",
    contract_version: "1.0.0",
    verb: "inspect-bundle",
    outcome: "error",
    exit_code: 2,
    query_only: true,
    authorization: "none — assessment data only; never approval or an enforced gate allow",
    enforce_eligible: false,
    bundle: {
      schema_version: null,
      kind: null,
      bundle_id: null,
      created_at: null,
      producer: null,
      supported_versions: [],
      original_provenance: null,
      subject: null,
      policy_digest: null,
      spec: null,
      digest_algorithm: null,
      digest_domains: [],
      scope: null,
      lineage: null,
      omissions: [],
      unknowns: [],
      assessment_vs_enforced: null,
    },
    artifacts: [],
    integrity: "valid",
    recorded_provenance: {
      status: "invalid",
      level: "declared",
      authorization: "none — assessment data only; never approval or an enforced gate allow",
      original_provenance: null,
    },
    applicability: {
      status: "unknown",
      current_supplied: false,
      supplied_fields: [],
      states: {
        subject: "unknown",
        policy: "unknown",
        spec: "unknown",
        inputs: "unknown",
        tool_version: "unknown",
      },
    },
    authorization_status: "none — assessment data only; never approval or an enforced gate allow",
    findings: [],
    error: null,
  }
}

function emptyCurrent(): DetailedCurrentFacts {
  return {
    supplied: false,
    supplied_fields: [],
    subject: null,
    policy_digest: null,
    spec: null,
    trusted_producers: null,
    required_checks: null,
    authorized_exceptions: null,
    obligations: [],
    bindings: [],
    inputs: null,
    now: null,
    recorded_inputs: [],
    input_comparison: [],
    recorded_producers: [],
    receipt_producers: [],
    manifest_producers: [],
    untrusted_producers: [],
    tool_manifest_mismatch: false,
    dependency_coverage: "unknown",
    applicability: {
      status: "unknown",
      current_supplied: false,
      supplied_fields: [],
      states: {
        subject: "unknown",
        policy: "unknown",
        spec: "unknown",
        inputs: "unknown",
        tool_version: "unknown",
      },
    },
  }
}

function normalizeFacts(input: DetailedBundleFacts): DetailedBundleFacts {
  const raw: unknown = input
  if (!isRecord(raw)) {
    return {
      inspection: emptyInspection(),
      manifest: null,
      packet: null,
      receipts: [],
      current: emptyCurrent(),
      findings: [],
      claim_comparisons: [],
      claim_findings: [],
    }
  }
  const manifestValue = readOwn(raw, "manifest")
  const packetValue = readOwn(raw, "packet")
  const receiptsValue = readOwn(raw, "receipts")
  const currentValue = readOwn(raw, "current")
  const findingsValue = readOwn(raw, "findings")
  const claimFindingsValue = readOwn(raw, "claim_findings")
  const claimComparisonsValue = readOwn(raw, "claim_comparisons")
  const inspectionValue = readOwn(raw, "inspection")
  const manifest = manifestValue === null || manifestValue === undefined ? null : isManifest(manifestValue) ? manifestValue : null
  const packet = packetValue === null || packetValue === undefined ? null : isPacket(packetValue) ? packetValue : null
  const receipts = Array.isArray(receiptsValue) ? receiptsValue.filter(isDetailedReceipt) : []
  const current = isCurrentFacts(currentValue) ? currentValue : emptyCurrent()
  const findings = Array.isArray(findingsValue) ? findingsValue.filter(isBundleFinding) : []
  const claimFindings = Array.isArray(claimFindingsValue) ? claimFindingsValue.filter(isBundleFinding) : []
  const claimComparisons = Array.isArray(claimComparisonsValue)
    ? claimComparisonsValue.filter(isClaimComparison)
    : []
  const inspection = isInspection(inspectionValue) ? inspectionValue : emptyInspection()
  return {
    inspection,
    manifest,
    packet,
    receipts,
    current,
    findings,
    claim_comparisons: claimComparisons,
    claim_findings: claimFindings,
  }
}

// ---------------------------------------------------------------------------
// Review-ready reuse extraction (no duplicated disposition/classification).

type ReviewObligationView = {
  readonly binding: SemanticBinding | null
  readonly predicate: string | null
  readonly result: SemanticObligationResult
  readonly disposition: SemanticObligationState
  readonly reasons: readonly string[]
}

function readBinding(value: unknown): SemanticBinding | null {
  if (!isRecord(value)) return null
  const obligation = readOwn(value, "obligation")
  const predicate = readOwn(value, "predicate")
  const confirmed = readOwn(value, "confirmed")
  const confirmedBy = readOwn(value, "confirmed_by")
  const scope = readOwn(value, "scope")
  let scopeOut: readonly string[] | null = null
  if (Array.isArray(scope)) {
    scopeOut = scope
      .filter((item: unknown): item is string => typeof item === "string")
      .map((item) => sanitizeText(item))
      .sort(compareText)
  }
  return {
    obligation: typeof obligation === "string" ? sanitizeText(obligation) : "",
    predicate: typeof predicate === "string" ? sanitizeText(predicate) : "",
    confirmed: typeof confirmed === "boolean" ? confirmed : false,
    confirmed_by: typeof confirmedBy === "string" ? sanitizeText(confirmedBy) : "",
    scope: scopeOut,
  }
}

function extractReviewObligations(projection: unknown): Map<string, ReviewObligationView> {
  const map = new Map<string, ReviewObligationView>()
  if (!isRecord(projection)) return map
  const raw = readOwn(projection, "obligations")
  if (!Array.isArray(raw)) return map
  for (const item of raw) {
    if (!isRecord(item)) continue
    const idValue = readOwn(item, "id")
    const sourceValue = readOwn(item, "source")
    if (typeof idValue !== "string" || sourceValue !== "caller-supplied") continue
    const safeId = sanitizeText(idValue)
    if (map.has(safeId)) continue
    const predicateValue = readOwn(item, "predicate")
    const predicate = typeof predicateValue === "string" ? sanitizeText(predicateValue) : null
    const resultValue = readOwn(item, "result")
    let result: SemanticObligationResult = "missing"
    if (typeof resultValue === "string") {
      if (resultValue === "missing" || resultValue === "conflict") result = resultValue
      else result = toResultOutcome(resultValue) ?? "unknown"
    }
    const dispositionValue = readOwn(item, "disposition")
    const disposition = typeof dispositionValue === "string" ? toObligationState(dispositionValue) ?? "unknown" : "unknown"
    const reasonsValue = readOwn(item, "reasons")
    const reasons = Array.isArray(reasonsValue)
      ? reasonsValue.filter((reason: unknown): reason is string => typeof reason === "string")
      : []
    map.set(safeId, {
      binding: readBinding(readOwn(item, "binding")),
      predicate,
      result,
      disposition,
      reasons,
    })
  }
  return map
}

function readRequiredCoverage(projection: unknown): { requiredCount: number; requiredRefs: ReadonlySet<string> } {
  let requiredCount = 0
  const refs: string[] = []
  if (isRecord(projection)) {
    const coverage = readOwn(projection, "unknown_coverage")
    if (isRecord(coverage)) {
      const countValue = readOwn(coverage, "required_count")
      if (typeof countValue === "number" && Number.isFinite(countValue)) requiredCount = countValue
      const refsValue = readOwn(coverage, "required_refs")
      if (Array.isArray(refsValue)) {
        for (const item of refsValue) {
          if (typeof item === "string") refs.push(sanitizeText(item))
        }
      }
    }
  }
  const requiredRefs = new Set(refs)
  if (requiredCount === 0 && requiredRefs.size > 0) requiredCount = requiredRefs.size
  return { requiredCount, requiredRefs }
}

// ---------------------------------------------------------------------------
// Projection helpers.

type ValidDeclaration = {
  readonly id: string
  readonly kind: SemanticDependencyKind
  readonly ref: string | null
  readonly digest: string | null
}

type RawResultGroup = {
  readonly count: number
  readonly outcomes: ReadonlySet<string>
}

function normalizeOutcomeValue(value: string): SemanticResultOutcome | null {
  return toResultOutcome(value)
}

function producerKeyOf(producer: DetailedProducer | null): string | null {
  if (producer === null) return null
  return `${producer.name}@${producer.version}`
}

function cloneApplicability(applicability: SemanticApplicability): SemanticApplicability {
  return {
    status: applicability.status,
    current_supplied: applicability.current_supplied,
    supplied_fields: [...applicability.supplied_fields],
    states: {
      subject: applicability.states.subject,
      policy: applicability.states.policy,
      spec: applicability.states.spec,
      inputs: applicability.states.inputs,
      tool_version: applicability.states.tool_version,
    },
  }
}

function compareNodes(left: SemanticDependencyNode, right: SemanticDependencyNode): number {
  return (
    compareText(left.id, right.id) ||
    compareText(left.kind, right.kind) ||
    compareText(left.state, right.state) ||
    compareText(left.recorded_digest ?? "", right.recorded_digest ?? "") ||
    compareText(left.current_digest ?? "", right.current_digest ?? "") ||
    compareText(left.source, right.source) ||
    compareText(left.reason_codes.join("\u0000"), right.reason_codes.join("\u0000"))
  )
}

function compareConflicts(left: SemanticConflict, right: SemanticConflict): number {
  return (
    compareText(left.kind, right.kind) ||
    compareText(left.id, right.id) ||
    compareText(left.ref ?? "", right.ref ?? "") ||
    compareText(left.reason_codes.join("\u0000"), right.reason_codes.join("\u0000"))
  )
}

function comparePredicateResults(left: SemanticPredicateResult, right: SemanticPredicateResult): number {
  return (
    compareText(left.id, right.id) ||
    compareText(left.ref, right.ref) ||
    compareText(left.predicate, right.predicate) ||
    compareText(left.receipt_ref, right.receipt_ref) ||
    compareText(left.artifact_path, right.artifact_path) ||
    compareText(left.outcome, right.outcome) ||
    compareText(left.state, right.state) ||
    compareText(left.support_kind, right.support_kind) ||
    Number(left.semantic_only) - Number(right.semantic_only) ||
    compareText(left.evidence_basis ?? "", right.evidence_basis ?? "") ||
    Number(left.lineage_ok) - Number(right.lineage_ok) ||
    compareText(left.lineage_detail, right.lineage_detail) ||
    compareText(left.producer ?? "", right.producer ?? "") ||
    compareText(left.reason_codes.join("\u0000"), right.reason_codes.join("\u0000")) ||
    compareText(left.canonical_source, right.canonical_source) ||
    compareText(JSON.stringify(left), JSON.stringify(right))
  )
}

function compareReceipts(left: SemanticReceipt, right: SemanticReceipt): number {
  return (
    compareText(left.id, right.id) ||
    compareText(left.ref, right.ref) ||
    compareText(left.bundle_path, right.bundle_path) ||
    compareText(left.canonical_source, right.canonical_source) ||
    compareText(left.producer ?? "", right.producer ?? "") ||
    compareText(left.evidence_basis ?? "", right.evidence_basis ?? "") ||
    compareText(left.structural_validity, right.structural_validity) ||
    compareText(left.validation_errors.join("\u0000"), right.validation_errors.join("\u0000")) ||
    compareText(JSON.stringify(left.results), JSON.stringify(right.results)) ||
    compareText(left.provenance_trust, right.provenance_trust) ||
    compareText(JSON.stringify(left.applicability), JSON.stringify(right.applicability)) ||
    compareText(JSON.stringify(left.derived_grading), JSON.stringify(right.derived_grading)) ||
    compareText(left.gate_assessment, right.gate_assessment) ||
    compareText(left.evidence_eligibility, right.evidence_eligibility) ||
    compareText(left.consumer_authorization, right.consumer_authorization) ||
    Number(left.enforce_eligible) - Number(right.enforce_eligible) ||
    compareText(left.reason_codes.join("\u0000"), right.reason_codes.join("\u0000")) ||
    compareText(JSON.stringify(left), JSON.stringify(right))
  )
}

function compareObligations(left: SemanticObligation, right: SemanticObligation): number {
  const leftTuple = JSON.stringify([left.id, left.kind, left.statement_untrusted, left.spec, left.task])
  const rightTuple = JSON.stringify([right.id, right.kind, right.statement_untrusted, right.spec, right.task])
  return compareText(left.id, right.id) || compareText(leftTuple, rightTuple)
}

function compareObservations(left: SemanticObservation, right: SemanticObservation): number {
  return (
    compareText(left.id, right.id) ||
    compareText(left.ref, right.ref) ||
    compareText(left.state, right.state) ||
    compareText(left.recorded_digest ?? "", right.recorded_digest ?? "") ||
    compareText(left.current_digest ?? "", right.current_digest ?? "") ||
    compareText(left.kind, right.kind) ||
    compareText(left.source, right.source)
  )
}

// ---------------------------------------------------------------------------
// Pure projection builder.

export function buildSemanticProjection(
  facts: DetailedBundleFacts,
  options?: SemanticProjectionOptions,
): SemanticProjectionResult {
  const safeFacts = normalizeFacts(facts)
  const manifest = safeFacts.manifest
  const packet = safeFacts.packet
  const receipts = safeFacts.receipts
  const current = safeFacts.current
  const states = current.applicability.states

  const rawOptions: unknown = options
  const optionsRecord = isRecord(rawOptions) ? rawOptions : {}
  const rawScope = readOwn(optionsRecord, "dependency_scope")
  const scope: SemanticClosureScope =
    rawScope === "complete" || rawScope === "partial" || rawScope === "unknown" ? rawScope : "unknown"
  const rawDependencies = readOwn(optionsRecord, "dependencies")
  const rawSupport = readOwn(optionsRecord, "support")
  const supportRecord = isRecord(rawSupport) ? rawSupport : {}
  const validSupport = new Map<string, SemanticSupportAnnotation>()
  for (const key of Object.keys(supportRecord)) {
    if (DANGEROUS_KEYS.has(key)) continue
    const value = supportRecord[key]
    if (value === "deterministic" || value === "semantic" || value === "mixed") {
      validSupport.set(key, value)
    }
  }
  const supportFor = (predicateId: string): SemanticSupportAnnotation | null => {
    if (DANGEROUS_KEYS.has(predicateId)) return null
    return validSupport.get(predicateId) ?? null
  }

  const reviewResult = buildReviewReadyProjection(safeFacts)
  const reviewProjection: unknown = reviewResult.projection
  const reviewObligations = extractReviewObligations(reviewProjection)
  const requiredCoverage = readRequiredCoverage(reviewProjection)

  // Conflicts accumulate deterministically by (kind, id, ref).
  const conflictMap = new Map<string, { kind: SemanticConflictKind; id: string; ref: string | null; reasons: Set<SemanticReasonCode> }>()
  const addConflict = (
    kind: SemanticConflictKind,
    id: string,
    ref: string | null,
    reasons: readonly SemanticReasonCode[],
  ): void => {
    const key = `${kind}\u0000${id}\u0000${ref ?? ""}`
    const existing = conflictMap.get(key)
    if (existing === undefined) {
      conflictMap.set(key, { kind, id, ref, reasons: new Set(reasons) })
    } else {
      for (const reason of reasons) existing.reasons.add(reason)
    }
  }

  // Fixed node identifiers (used to reject declarations bound to fixed ids).
  const rawProducerKeys = uniqueSorted(current.recorded_producers)
  const fixedToolIds =
    rawProducerKeys.length === 0
      ? ["tool:unknown"]
      : rawProducerKeys.map((key) => `tool:${sanitizeText(key)}`)
  const fixedNodeIds = new Set<string>([
    "subject:reviewed",
    "policy:reviewed",
    "spec:reviewed",
    "tool:unknown",
    ...fixedToolIds,
  ])

  // Declarations parsing.
  const validDeclarations: ValidDeclaration[] = []
  if (Array.isArray(rawDependencies)) {
    for (const element of rawDependencies) {
      if (!isRecord(element)) {
        addConflict("dependency", "dependency:invalid", null, ["dependency_invalid_declaration"])
        continue
      }
      const idValue = readOwn(element, "id")
      const kindValue = readOwn(element, "kind")
      const refValue = readOwn(element, "ref")
      const digestValue = readOwn(element, "digest")
      const kind = toDependencyKind(kindValue)
      const kindInvalid = kind === null
      if (
        typeof idValue !== "string" ||
        idValue.length === 0 ||
        !(refValue === null || typeof refValue === "string") ||
        !(digestValue === null || typeof digestValue === "string")
      ) {
        const reasons: SemanticReasonCode[] = ["dependency_invalid_declaration"]
        if (kindInvalid) reasons.push("dependency_kind_unknown")
        addConflict("dependency", "dependency:invalid", null, reasons)
        continue
      }
      const safeId = sanitizeText(idValue)
      const refText = refValue === null ? null : refValue
      const digestText = digestValue === null ? null : digestValue
      if (refText !== null && fixedNodeIds.has(sanitizeText(refText))) {
        const reasons: SemanticReasonCode[] = ["dependency_declared_unmatched", "dependency_duplicate_id"]
        if (kindInvalid) reasons.push("dependency_kind_unknown")
        addConflict("dependency", safeId, safeId, reasons)
        continue
      }
      if (kind === null) {
        addConflict("dependency", "dependency:invalid", null, [
          "dependency_invalid_declaration",
          "dependency_kind_unknown",
        ])
        continue
      }
      validDeclarations.push({ id: idValue, kind, ref: refText, digest: digestText })
    }
  }

  // Duplicate declaration ids (valid entries only).
  const declarationIdCounts = new Map<string, number>()
  for (const decl of validDeclarations) {
    const safeId = sanitizeText(decl.id)
    declarationIdCounts.set(safeId, (declarationIdCounts.get(safeId) ?? 0) + 1)
  }
  const duplicateDeclarationIds = new Set<string>()
  for (const [id, count] of declarationIdCounts) {
    if (count > 1) {
      duplicateDeclarationIds.add(id)
      addConflict("dependency", id, id, ["dependency_duplicate_id"])
    }
  }

  // Comparison entries (unique refs, deterministic order).
  const comparisonSorted = [...current.input_comparison].sort(
    (left, right) =>
      compareText(left.ref, right.ref) ||
      compareText(left.recorded_digest ?? "", right.recorded_digest ?? "") ||
      compareText(left.current_digest ?? "", right.current_digest ?? "") ||
      compareText(left.state, right.state),
  )
  const comparisonByRef = new Map<string, DetailedInputComparison>()
  for (const entry of comparisonSorted) {
    if (!comparisonByRef.has(entry.ref)) comparisonByRef.set(entry.ref, entry)
  }
  const comparisonEntries = [...comparisonByRef.values()].sort((left, right) => compareText(left.ref, right.ref))
  const observedRefs = new Set(comparisonEntries.map((entry) => entry.ref))
  const declarationsByRef = new Map<string, ValidDeclaration[]>()
  for (const decl of validDeclarations) {
    if (decl.ref === null) continue
    const list = declarationsByRef.get(decl.ref)
    if (list === undefined) declarationsByRef.set(decl.ref, [decl])
    else list.push(decl)
  }
  for (const [ref, list] of declarationsByRef) {
    if (observedRefs.has(ref) && list.length > 1) {
      const conflictId = `input:${sanitizeText(ref)}`
      addConflict("dependency", conflictId, conflictId, ["dependency_duplicate_id"])
    }
  }

  // Receipt duplicate conflicts.
  const receiptIdCounts = new Map<string, number>()
  for (const receipt of receipts) {
    const safeId = sanitizeText(receipt.id)
    receiptIdCounts.set(safeId, (receiptIdCounts.get(safeId) ?? 0) + 1)
  }
  for (const [id, count] of receiptIdCounts) {
    if (count > 1) addConflict("receipt", id, `receipt:${id}`, ["conflicting_identity"])
  }

  // Per-receipt result groups and predicates conflicts.
  const receiptResultGroups: Array<Map<string, RawResultGroup>> = []
  for (const receipt of receipts) {
    const groups = new Map<string, { count: number; outcomes: Set<string> }>()
    for (const result of receipt.results) {
      const outcome = normalizeOutcomeValue(result.result) ?? "unknown"
      const existing = groups.get(result.id)
      if (existing === undefined) groups.set(result.id, { count: 1, outcomes: new Set([outcome]) })
      else {
        existing.count += 1
        existing.outcomes.add(outcome)
      }
    }
    const groupMap = new Map<string, RawResultGroup>()
    for (const [resultId, group] of groups) {
      groupMap.set(resultId, { count: group.count, outcomes: group.outcomes })
      if (group.count <= 1) continue
      const safeReceiptId = sanitizeText(receipt.id)
      const safeResultId = sanitizeText(resultId)
      const reasons: SemanticReasonCode[] = ["conflicting_identity"]
      if (group.outcomes.size > 1) reasons.push("conflicting_results")
      addConflict(
        "predicate_result",
        `predicate-result:${safeReceiptId}#${safeResultId}`,
        `predicate:${safeResultId}`,
        reasons,
      )
    }
    receiptResultGroups.push(groupMap)
  }

  // Predicate results from valid receipts only.
  const predicateResults: SemanticPredicateResult[] = []
  for (const [receiptIndex, receipt] of receipts.entries()) {
    if (receipt.status !== "valid") continue
    const groupByResultId = receiptResultGroups[receiptIndex] ?? new Map<string, RawResultGroup>()
    const safeReceiptId = sanitizeText(receipt.id)
    const safeBundlePath = sanitizeText(receipt.bundle_path)
    const evidenceBasis = nullableText(receipt.evidence_basis)
    const producer = producerKeyOf(receipt.producer)
    for (const result of receipt.results) {
      const safeResultId = sanitizeText(result.id)
      const group = groupByResultId.get(result.id)
      const duplicate = (group?.count ?? 1) > 1
      const conflictingOutcomes = (group?.outcomes.size ?? 1) > 1
      const normalized = normalizeOutcomeValue(result.result)
      const outcome: SemanticResultOutcome = normalized ?? "unknown"
      const unrecognized = normalized === null
      const state: SemanticPredicateResultState = duplicate ? "conflict" : unrecognized ? "unknown" : "observed"
      const annotation = supportFor(result.id)
      const supportKind: SemanticSupportKind = annotation ?? "unknown"
      const reasonSet = new Set<SemanticReasonCode>()
      if (annotation === null) reasonSet.add("support_kind_unknown")
      if (unrecognized) reasonSet.add("result_unknown")
      if (duplicate) reasonSet.add("conflicting_identity")
      if (duplicate && conflictingOutcomes) reasonSet.add("conflicting_results")
      const semanticOnly = state === "observed" && outcome === "pass" && supportKind === "semantic"
      if (semanticOnly) reasonSet.add("semantic_support_only")
      predicateResults.push({
        id: `predicate-result:${safeReceiptId}#${safeResultId}`,
        ref: `predicate:${safeResultId}`,
        predicate: safeResultId,
        receipt_ref: `receipt:${safeReceiptId}`,
        artifact_path: safeBundlePath,
        outcome,
        state,
        support_kind: supportKind,
        semantic_only: semanticOnly,
        evidence_basis: evidenceBasis,
        lineage_ok: receipt.lineage.ok === true,
        lineage_detail: sanitizeText(receipt.lineage.detail),
        producer: producer === null ? null : sanitizeText(producer),
        reason_codes: sortedUniqueReasons(reasonSet),
        canonical_source: "Predicate result",
      })
    }
  }
  predicateResults.sort(comparePredicateResults)

  // Obligations (caller-supplied definitions only).
  const rawObligations = current.obligations
  const obligationIdCounts = new Map<string, number>()
  for (const obligation of rawObligations) {
    const safeId = sanitizeText(obligation.id)
    obligationIdCounts.set(safeId, (obligationIdCounts.get(safeId) ?? 0) + 1)
  }
  const duplicateObligationIds = new Set<string>()
  for (const [id, count] of obligationIdCounts) {
    if (count > 1) {
      duplicateObligationIds.add(id)
      addConflict("obligation", id, `obligation:${id}`, ["conflicting_identity"])
    }
  }
  const obligations: SemanticObligation[] = rawObligations.map((rawDefinition) => {
    const safeId = sanitizeText(rawDefinition.id)
    const review = reviewObligations.get(safeId)
    const binding = review?.binding ?? null
    const predicate = review?.predicate ?? null
    const result = review?.result ?? "missing"
    const duplicate = duplicateObligationIds.has(safeId)
    const disposition: SemanticObligationState = duplicate ? "conflict" : review?.disposition ?? "unknown"
    const reasonSet = new Set<SemanticReasonCode>()
    for (const reason of review?.reasons ?? []) {
      const mapped = toReasonCode(reason)
      reasonSet.add(mapped ?? "bundle_findings")
    }
    if (duplicate) reasonSet.add("conflicting_identity")
    const associated =
      predicate === null ? [] : predicateResults.filter((entry) => entry.predicate === predicate)
    let supportKind: SemanticSupportKind
    if (associated.length === 0) {
      supportKind = "none"
    } else if (associated.some((entry) => entry.support_kind === "unknown")) {
      supportKind = "unknown"
    } else {
      const first = associated[0]?.support_kind ?? "unknown"
      supportKind = associated.every((entry) => entry.support_kind === first) ? first : "mixed"
    }
    if (supportKind === "unknown") reasonSet.add("support_kind_unknown")
    const semanticOnly = disposition === "recorded-pass" && supportKind === "semantic"
    if (semanticOnly) reasonSet.add("semantic_support_only")
    return {
      id: safeId,
      ref: `obligation:${safeId}`,
      kind: sanitizeText(rawDefinition.kind),
      statement_untrusted: nullableText(rawDefinition.statement),
      source: "caller-supplied",
      spec: nullableText(rawDefinition.spec),
      task: nullableText(rawDefinition.task),
      definition_status: "declared",
      canonical_source: "Obligation",
      binding,
      predicate,
      result,
      disposition,
      support_kind: supportKind,
      semantic_only: semanticOnly,
      reason_codes: sortedUniqueReasons(reasonSet),
    }
  })
  obligations.sort(compareObligations)

  // Criteria (packet acceptance criteria only, raw duplicates preserved).
  const rawCriteria = packet?.criteria ?? []
  const criteriaIdCounts = new Map<string, number>()
  for (const criterion of rawCriteria) {
    const safeId = sanitizeText(criterion.id)
    criteriaIdCounts.set(safeId, (criteriaIdCounts.get(safeId) ?? 0) + 1)
  }
  const duplicateCriteriaIds = new Set<string>()
  for (const [id, count] of criteriaIdCounts) {
    if (count > 1) {
      duplicateCriteriaIds.add(id)
      addConflict("criterion", id, `criterion:${id}`, ["conflicting_identity"])
    }
  }
  const criteria: SemanticCriterion[] = rawCriteria
    .map((criterion): SemanticCriterion => {
      const safeId = sanitizeText(criterion.id)
      const reasonSet = new Set<SemanticReasonCode>()
      if (duplicateCriteriaIds.has(safeId)) reasonSet.add("conflicting_identity")
      return {
        id: safeId,
        ref: `criterion:${safeId}`,
        text_digest: sanitizeText(criterion.text_digest),
        canonical_source: "AcceptanceCriterion",
        definition_status: "declared",
        reason_codes: sortedUniqueReasons(reasonSet),
      }
    })
    .sort(
      (left, right) =>
        compareText(left.id, right.id) ||
        compareText(left.text_digest, right.text_digest) ||
        compareText(JSON.stringify([left.id, left.text_digest]), JSON.stringify([right.id, right.text_digest])),
    )

  // Observations (input comparison entries, unique refs).
  const observations: SemanticObservation[] = comparisonEntries.map((entry) => {
    const safeRef = sanitizeText(entry.ref)
    const bound = declarationsByRef.get(entry.ref) ?? []
    const kind: SemanticDependencyKind | "unknown" =
      bound.length === 1 && bound[0] !== undefined ? bound[0].kind : "unknown"
    const comparisonState = toDependencyState(entry.state) ?? "unknown"
    const reasonSet = new Set<SemanticReasonCode>()
    if (comparisonState === "mismatch") reasonSet.add("input_mismatch")
    else if (comparisonState === "missing") reasonSet.add("input_missing")
    else if (comparisonState === "unrelated") reasonSet.add("input_unrelated")
    else if (comparisonState === "unknown") {
      reasonSet.add(current.supplied ? "input_missing" : "current_facts_absent")
    }
    if (kind === "unknown") {
      reasonSet.add("dependency_kind_unknown")
      if (bound.length > 1) reasonSet.add("dependency_duplicate_id")
    }
    const recordedDigest = nullableText(entry.recorded_digest)
    const currentDigest = nullableText(entry.current_digest)
    const source: "recorded" | "current_only" | "unknown" =
      entry.recorded_digest !== null ? "recorded" : entry.current_digest !== null ? "current_only" : "unknown"
    const recordedIn = receipts
      .filter((receipt) => receipt.inputs.some((input) => input.ref === entry.ref))
      .map((receipt) => `receipt:${sanitizeText(receipt.id)}`)
    return {
      id: `input:${safeRef}`,
      ref: `observation:${safeRef}`,
      canonical_source: "Observation",
      kind,
      state: comparisonState,
      recorded_digest: recordedDigest,
      current_digest: currentDigest,
      source,
      recorded_in: uniqueSorted(recordedIn),
      reason_codes: sortedUniqueReasons(reasonSet),
    }
  })
  observations.sort(compareObservations)

  // Receipts (decomposed eligibility, one entry per supplied receipt).
  const applicabilitySanitized: SemanticApplicability = {
    status: sanitizeText(current.applicability.status),
    current_supplied: current.applicability.current_supplied === true,
    supplied_fields: current.applicability.supplied_fields.map((field) => sanitizeText(field)),
    states: {
      subject: sanitizeText(states.subject),
      policy: sanitizeText(states.policy),
      spec: sanitizeText(states.spec),
      inputs: sanitizeText(states.inputs),
      tool_version: sanitizeText(states.tool_version),
    },
  }
  const receiptEntries: SemanticReceipt[] = receipts.map((receipt) => {
    const safeId = sanitizeText(receipt.id)
    const structuralValid = receipt.status === "valid"
    const structuralValidity: "valid" | "invalid" = structuralValid ? "valid" : "invalid"
    const producerRaw = producerKeyOf(receipt.producer)
    const trusted = current.trusted_producers
    let provenanceTrust: "trusted" | "untrusted" | "unknown"
    if (producerRaw === null || trusted === null) {
      provenanceTrust = "unknown"
    } else if (trusted.some((entry) => entry === producerRaw)) {
      provenanceTrust = "trusted"
    } else {
      provenanceTrust = "untrusted"
    }
    const reasonSet = new Set<SemanticReasonCode>()
    if (!structuralValid) reasonSet.add("integrity_ineligible")
    if (provenanceTrust === "untrusted") {
      reasonSet.add("producer_not_trusted")
      reasonSet.add("trust_ineligible")
    }
    const results: SemanticReceiptResult[] = receipt.results
      .map((result) => ({
        id: sanitizeText(result.id),
        result_untrusted: sanitizeText(result.result),
        accepted: structuralValid,
      }))
      .sort(
        (left, right) =>
          compareText(left.id, right.id) ||
          compareText(left.result_untrusted, right.result_untrusted) ||
          Number(left.accepted) - Number(right.accepted),
      )
    const evidenceBasis = nullableText(receipt.evidence_basis)
    return {
      id: `receipt:${safeId}`,
      ref: `receipt:${safeId}`,
      bundle_path: sanitizeText(receipt.bundle_path),
      canonical_source: "Evidence receipt",
      producer: producerRaw === null ? null : sanitizeText(producerRaw),
      evidence_basis: evidenceBasis,
      structural_validity: structuralValidity,
      validation_errors: sanitizedSortedStrings(receipt.validation_errors),
      results,
      provenance_trust: provenanceTrust,
      applicability: cloneApplicability(applicabilitySanitized),
      derived_grading: {
        evidence_basis: evidenceBasis,
        lineage_ok: receipt.lineage.ok === true,
        lineage_detail: sanitizeText(receipt.lineage.detail),
      },
      gate_assessment: "not_projected",
      evidence_eligibility: "not_supplied",
      consumer_authorization: "none",
      enforce_eligible: false,
      reason_codes: sortedUniqueReasons(reasonSet),
    }
  })
  receiptEntries.sort(compareReceipts)

  // Findings, unknowns, omissions, claim comparisons.
  const bundleFindings: SemanticFinding[] = safeFacts.findings.map((finding): SemanticFinding => ({
    code: sanitizeText(finding.code),
    message: sanitizeText(finding.message),
    path: finding.path === null ? null : sanitizeText(finding.path),
    source: "bundle",
  }))
  const claimFindings: SemanticFinding[] = safeFacts.claim_findings.map((finding): SemanticFinding => ({
    code: sanitizeText(finding.code),
    message: sanitizeText(finding.message),
    path: finding.path === null ? null : sanitizeText(finding.path),
    source: "claim",
  }))
  const findings: SemanticFinding[] = [...bundleFindings, ...claimFindings].sort(
    (left, right) =>
      compareText(left.code, right.code) ||
      compareText(left.path ?? "", right.path ?? "") ||
      compareText(left.message, right.message) ||
      compareText(left.source, right.source),
  )

  const requiredRefs = requiredCoverage.requiredRefs
  const unknowns: SemanticUnknown[] = (manifest?.unknowns ?? [])
    .map((unknown): SemanticUnknown => {
      const refSafe = nullableText(unknown.ref)
      const required = refSafe !== null && requiredRefs.has(refSafe)
      return {
        code: sanitizeText(unknown.code),
        detail: sanitizeText(unknown.detail),
        ref: refSafe,
        source: "manifest",
        classification: required ? "required" : "informational",
      }
    })
    .sort(
      (left, right) =>
        compareText(left.code, right.code) ||
        compareText(left.ref ?? "", right.ref ?? "") ||
        compareText(left.detail, right.detail),
    )

  const omissions: SemanticOmission[] = (manifest?.omissions ?? [])
    .map((omission): SemanticOmission => ({
      code: sanitizeText(omission.code),
      detail: sanitizeText(omission.detail),
      scope: sanitizeText(omission.scope),
      source: "manifest",
    }))
    .sort(
      (left, right) =>
        compareText(left.code, right.code) ||
        compareText(left.scope, right.scope) ||
        compareText(left.detail, right.detail),
    )

  const claimComparisons: SemanticClaimComparison[] = safeFacts.claim_comparisons
    .map((comparison) => ({
      receipt_id: sanitizeText(comparison.receipt_id),
      claim_index: comparison.claim_index,
      artifact_path: nullableText(comparison.artifact_path),
      artifact_status: nullableText(comparison.artifact_status),
      status: sanitizeText(comparison.status),
      mismatched_fields: sanitizedSortedStrings(comparison.mismatched_fields),
    }))
    .sort(
      (left, right) =>
        compareText(left.receipt_id, right.receipt_id) ||
        left.claim_index - right.claim_index ||
        compareText(left.artifact_path ?? "", right.artifact_path ?? "") ||
        compareText(left.artifact_status ?? "", right.artifact_status ?? "") ||
        compareText(left.status, right.status) ||
        compareText(left.mismatched_fields.join("\u0000"), right.mismatched_fields.join("\u0000")),
    )

  // Dependency nodes.
  const nodes: SemanticDependencyNode[] = []
  const sourceStateReason = (
    field: "subject" | "policy" | "spec",
    state: string,
  ): SemanticReasonCode[] => {
    if (state === "match") return []
    if (state === "unknown") {
      return [field === "subject" ? "subject_missing" : field === "policy" ? "policy_missing" : "spec_missing"]
    }
    return [
      field === "subject" ? "subject_mismatch" : field === "policy" ? "policy_mismatch" : "spec_mismatch",
    ]
  }
  const fixedRecorded = {
    subject: manifest === null ? null : sanitizeText(manifest.subject.reviewed_subject_digest),
    policy: manifest === null ? null : sanitizeText(manifest.policy_digest),
    spec: manifest === null ? null : sanitizeText(manifest.spec.digest),
  }
  const fixedCurrent = {
    subject:
      current.subject === null ? null : nullableText(current.subject.reviewedSubjectDigest),
    policy: nullableText(current.policy_digest),
    spec: current.spec === null ? null : nullableText(current.spec.digest),
  }
  const buildFixedIdentityNode = (
    id: string,
    kind: "subject" | "policy" | "spec",
    recordedDigest: string | null,
    currentDigest: string | null,
    stateValue: string,
  ): SemanticDependencyNode => {
    if (!current.supplied) {
      return {
        id,
        kind,
        state: "unknown",
        recorded_digest: recordedDigest,
        current_digest: currentDigest,
        source: "fixed",
        reason_codes: ["current_facts_absent"],
      }
    }
    if (manifest === null) {
      return {
        id,
        kind,
        state: "missing",
        recorded_digest: recordedDigest,
        current_digest: currentDigest,
        source: "fixed",
        reason_codes: ["manifest_missing"],
      }
    }
    const mappedState = toApplicabilityState(stateValue)
    return {
      id,
      kind,
      state: mappedState,
      recorded_digest: recordedDigest,
      current_digest: currentDigest,
      source: "fixed",
      reason_codes: sourceStateReason(kind, mappedState),
    }
  }
  nodes.push(
    buildFixedIdentityNode(
      "subject:reviewed",
      "subject",
      fixedRecorded.subject,
      fixedCurrent.subject,
      states.subject,
    ),
  )
  nodes.push(
    buildFixedIdentityNode(
      "policy:reviewed",
      "policy",
      fixedRecorded.policy,
      fixedCurrent.policy,
      states.policy,
    ),
  )
  nodes.push(
    buildFixedIdentityNode(
      "spec:reviewed",
      "spec",
      fixedRecorded.spec,
      fixedCurrent.spec,
      states.spec,
    ),
  )

  // Fixed tool nodes.
  const toolTargets: Array<{ rawKey: string | null; id: string }> =
    rawProducerKeys.length === 0
      ? [{ rawKey: null, id: "tool:unknown" }]
      : rawProducerKeys.map((key) => ({ rawKey: key, id: `tool:${sanitizeText(key)}` }))
  for (const target of toolTargets) {
    let toolState: SemanticDependencyState
    if (!current.supplied) toolState = "unknown"
    else if (manifest === null) toolState = "missing"
    else toolState = toApplicabilityState(states.tool_version)
    const reasons: SemanticReasonCode[] = []
    if (!current.supplied) {
      reasons.push("current_facts_absent")
    } else if (manifest === null) {
      reasons.push("manifest_missing")
    } else if (current.trusted_producers === null) {
      reasons.push("tool_version_missing")
    } else if (
      target.rawKey !== null &&
      current.untrusted_producers.some((entry) => entry === target.rawKey)
    ) {
      reasons.push("producer_not_trusted")
    } else if (current.tool_manifest_mismatch === true) {
      reasons.push("tool_version_mismatch")
    } else if (toolState === "unknown") {
      reasons.push("tool_version_missing")
    } else if (toolState === "mismatch" || toolState === "invalid") {
      reasons.push("tool_version_mismatch")
    }
    nodes.push({
      id: target.id,
      kind: "tool",
      state: toolState,
      recorded_digest: null,
      current_digest: null,
      source: "fixed",
      reason_codes: sortedUniqueReasons(reasons),
    })
  }

  // Observed inputs and matched declarations.
  const stateWithDigest = (
    entry: DetailedInputComparison,
    baseState: SemanticDependencyState,
    baseReasons: readonly SemanticReasonCode[],
    declaration: ValidDeclaration,
  ): { state: SemanticDependencyState; reasons: SemanticReasonCode[] } => {
    const reasons = [...baseReasons]
    let state = baseState
    if (declaration.digest !== null) {
      if (entry.recorded_digest !== null) {
        if (declaration.digest !== entry.recorded_digest) {
          state = "mismatch"
          reasons.push("dependency_digest_mismatch")
        }
      } else {
        state = "missing"
        reasons.push("dependency_declared_unmatched")
      }
    }
    return { state, reasons: sortedUniqueReasons(reasons) }
  }
  const baseObserved = (
    entry: DetailedInputComparison,
  ): { state: SemanticDependencyState; reasons: SemanticReasonCode[] } => {
    const state = toDependencyState(entry.state) ?? "unknown"
    if (state === "match") return { state, reasons: [] }
    if (state === "mismatch") return { state, reasons: ["input_mismatch"] }
    if (state === "missing") return { state, reasons: ["input_missing"] }
    if (state === "unrelated") return { state, reasons: ["input_unrelated"] }
    return { state: "unknown", reasons: [current.supplied ? "input_missing" : "current_facts_absent"] }
  }
  for (const entry of comparisonEntries) {
    const safeRef = sanitizeText(entry.ref)
    const bound = declarationsByRef.get(entry.ref) ?? []
    const base = baseObserved(entry)
    const recordedDigest = nullableText(entry.recorded_digest)
    const currentDigest = nullableText(entry.current_digest)
    if (bound.length === 1 && bound[0] !== undefined) {
      const declaration = bound[0]
      const computed = stateWithDigest(entry, base.state, base.reasons, declaration)
      nodes.push({
        id: sanitizeText(declaration.id),
        kind: declaration.kind,
        state: computed.state,
        recorded_digest: recordedDigest,
        current_digest: currentDigest,
        source: "declared",
        reason_codes: computed.reasons,
      })
    } else {
      const reasons = sortedUniqueReasons([...base.reasons, "dependency_kind_unknown"])
      nodes.push({
        id: `input:${safeRef}`,
        kind: "unknown",
        state: base.state,
        recorded_digest: recordedDigest,
        current_digest: currentDigest,
        source: "observed",
        reason_codes: reasons,
      })
      if (bound.length > 1) {
        for (const declaration of bound) {
          const computed = stateWithDigest(entry, base.state, base.reasons, declaration)
          nodes.push({
            id: sanitizeText(declaration.id),
            kind: declaration.kind,
            state: computed.state,
            recorded_digest: recordedDigest,
            current_digest: currentDigest,
            source: "declared",
            reason_codes: computed.reasons,
          })
        }
      }
    }
  }

  // Unmatched declarations (including ref: null) emit nodes.
  for (const declaration of validDeclarations) {
    if (declaration.ref !== null && observedRefs.has(declaration.ref)) continue
    nodes.push({
      id: sanitizeText(declaration.id),
      kind: declaration.kind,
      state: "missing",
      recorded_digest: null,
      current_digest: null,
      source: "declared",
      reason_codes: ["dependency_declared_unmatched"],
    })
  }
  nodes.sort(compareNodes)

  // Conflicts materialized after all sources collected.
  const conflicts: SemanticConflict[] = [...conflictMap.values()]
    .map((entry) => ({
      kind: entry.kind,
      id: entry.id,
      ref: entry.ref,
      reason_codes: sortedUniqueReasons(entry.reasons),
    }))
    .sort(compareConflicts)

  // Closure.
  const lineageUnknown =
    manifest !== null && (manifest.lineage.status !== "complete" || manifest.lineage.omissions.length > 0)
  const claimMismatch =
    safeFacts.claim_findings.length > 0 ||
    claimComparisons.some(
      (entry) =>
        entry.status !== "match" ||
        entry.artifact_status === "invalid" ||
        entry.mismatched_fields.length > 0,
    )
  const hasFindings = safeFacts.findings.length > 0
  const hasInvalidReceipt = receiptEntries.some((entry) => entry.structural_validity === "invalid")
  const requiredUnknown = requiredCoverage.requiredCount > 0

  const closureReasonSet = new Set<SemanticReasonCode>()
  if (scope === "unknown") closureReasonSet.add("dependency_scope_unknown")
  if (scope === "partial") closureReasonSet.add("dependency_scope_partial")
  if (!current.supplied) closureReasonSet.add("current_facts_absent")
  if (manifest === null) closureReasonSet.add("manifest_missing")
  if (current.inputs === null) closureReasonSet.add("inputs_missing")
  if (lineageUnknown) closureReasonSet.add("lineage_unknown")
  if (hasFindings) closureReasonSet.add("bundle_findings")
  if (claimMismatch) closureReasonSet.add("claim_mismatch")
  if (requiredUnknown) closureReasonSet.add("required_unknown")
  if (current.dependency_coverage === "partial") closureReasonSet.add("dependency_coverage_partial")
  else if (current.dependency_coverage === "unknown") closureReasonSet.add("dependency_coverage_unknown")
  for (const node of nodes) {
    for (const reason of node.reason_codes) closureReasonSet.add(reason)
  }
  for (const receipt of receiptEntries) {
    for (const reason of receipt.reason_codes) closureReasonSet.add(reason)
  }
  for (const conflict of conflicts) {
    for (const reason of conflict.reason_codes) closureReasonSet.add(reason)
  }
  const closureReasons = sortedUniqueReasons(closureReasonSet)

  const unknownStatus =
    !current.supplied ||
    manifest === null ||
    current.inputs === null ||
    lineageUnknown ||
    scope === "unknown"

  const observedBoundExactlyOnce = comparisonEntries.every((entry) => {
    const bound = declarationsByRef.get(entry.ref) ?? []
    return bound.length === 1
  })
  const everyDeclarationMatchesObserved = validDeclarations.every(
    (declaration) => declaration.ref !== null && observedRefs.has(declaration.ref),
  )
  const allDependenciesMatch =
    nodes.every((node) => node.kind !== "unknown" && node.state === "match")
  const allConditionsComplete =
    scope === "complete" &&
    current.supplied &&
    manifest !== null &&
    current.inputs !== null &&
    !lineageUnknown &&
    current.dependency_coverage === "complete" &&
    allDependenciesMatch &&
    observedBoundExactlyOnce &&
    everyDeclarationMatchesObserved &&
    !requiredUnknown &&
    closureReasons.length === 0 &&
    conflicts.length === 0 &&
    !hasFindings &&
    safeFacts.claim_findings.length === 0 &&
    !hasInvalidReceipt &&
    !claimMismatch

  const status: SemanticClosureStatus = unknownStatus ? "unknown" : allConditionsComplete ? "complete" : "partial"
  const preservation: SemanticPreservationStatus =
    status === "complete" ? "preserved" : status === "partial" ? "not_preserved" : "unknown"

  const conservativeRerunRequired = !(
    status === "complete" &&
    conflicts.length === 0 &&
    obligations.every((entry) => entry.disposition === "recorded-pass") &&
    !predicateResults.some(
      (entry) =>
        entry.outcome === "fail" ||
        entry.outcome === "error" ||
        entry.outcome === "unknown" ||
        entry.state === "conflict" ||
        entry.state === "unknown",
    )
  )

  const closure: SemanticClosure = {
    scope,
    status,
    reason_codes: closureReasons,
    dependencies: nodes,
    unaffected_preservation: preservation,
    conservative_rerun_required: conservativeRerunRequired,
    enforce_eligible: false,
  }

  const source: SemanticSourceSection = {
    bundle_present: manifest !== null,
    bundle_id: manifest === null ? null : sanitizeText(manifest.bundle_id),
    subject: {
      recorded:
        manifest === null
          ? null
          : {
              base: nullableText(manifest.subject.base),
              head: nullableText(manifest.subject.head),
              working_tree_digest: nullableText(manifest.subject.working_tree_digest),
              reviewed_subject_digest: sanitizeText(manifest.subject.reviewed_subject_digest),
            },
      current:
        current.subject === null
          ? null
          : {
              base: nullableText(current.subject.base),
              head: nullableText(current.subject.head),
              workingTreeDigest: nullableText(current.subject.workingTreeDigest),
              reviewedSubjectDigest: nullableText(current.subject.reviewedSubjectDigest),
            },
      state: sanitizeText(states.subject),
      current_supplied: current.supplied,
    },
    policy: {
      recorded_digest: manifest === null ? null : sanitizeText(manifest.policy_digest),
      current_digest: nullableText(current.policy_digest),
      state: sanitizeText(states.policy),
    },
    spec: {
      recorded:
        manifest === null
          ? null
          : {
              id: sanitizeText(manifest.spec.id),
              digest: sanitizeText(manifest.spec.digest),
              scope: sanitizedSortedStrings(manifest.spec.scope),
            },
      current:
        current.spec === null
          ? null
          : {
              id: nullableText(current.spec.id),
              digest: nullableText(current.spec.digest),
              scope: current.spec.scope === null ? null : sanitizedSortedStrings(current.spec.scope),
            },
      state: sanitizeText(states.spec),
    },
    applicability: cloneApplicability(applicabilitySanitized),
  }

  const consumerAuthorization: SemanticConsumerAuthorization = {
    status: "none",
    authorization: SEMANTIC_PROJECTION_AUTHORIZATION,
    note: "projection never grants approval, current eligibility, enforcement or consumer authorization",
  }

  const projection: SemanticProjection = {
    schema: SEMANTIC_PROJECTION_SCHEMA,
    contract_version: SEMANTIC_PROJECTION_CONTRACT_VERSION,
    query_only: true,
    authorization: SEMANTIC_PROJECTION_AUTHORIZATION,
    enforce_eligible: false,
    boundary: SEMANTIC_PROJECTION_BOUNDARY,
    untrusted_data_notice: UNTRUSTED_DATA_NOTICE,
    role_sources: SEMANTIC_ROLE_SOURCES,
    source,
    obligations,
    criteria,
    observations,
    predicate_results: predicateResults,
    receipts: receiptEntries,
    findings,
    unknowns,
    omissions,
    claim_comparisons: claimComparisons,
    conflicts,
    closure,
    consumer_authorization: consumerAuthorization,
  }

  return { projection, json: stableJson(projection) }
}

function toApplicabilityState(value: string): SemanticDependencyState {
  if (value === "match" || value === "mismatch" || value === "invalid" || value === "unknown") {
    return value
  }
  return "unknown"
}
