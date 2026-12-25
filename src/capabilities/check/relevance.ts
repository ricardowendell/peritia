// relevance.ts — pure obligation-to-predicate relevance resolution with
// labeled semantic support for V2.34.0 `#135` S3 (SPEC-0245).
//
// Strict Node 24 native erasable TypeScript and effect-free: it imports only
// the pure spec-contract types, the unchanged evidence semantic-projection
// support/result vocabularies, the context binding/scope primitives, S2's
// predicate outcomes and S1's applicability type. It performs no filesystem,
// process, network, clock, randomness, subject observation or check execution
// access. Relevance states are caller-input projection labels only — never a
// gate decision, satisfaction proof, allow/deny, authorization or enforcement.
// Deterministic bindings require explicit caller confirmation; semantic support
// stays labeled judgment and is never promoted to deterministic support;
// unknown declarations, applicability, results and support stay explicit.

import type { Criterion, Obligation } from "../spec/contract.ts"
import {
  SEMANTIC_PREDICATE_RESULT_STATES,
  SEMANTIC_SUPPORT_KINDS,
  type SemanticPredicateResultState,
  type SemanticSupportKind,
} from "../evidence/semantic-projection.ts"
import {
  bindingRef,
  compareText,
  isRecord,
  isValidDigest,
  obligationRef,
  predicateRef,
  sanitizeUntrustedText,
  scopeContainsScopeEntry,
  stringOrNull,
} from "../evidence/context/primitives.ts"
import { PREDICATE_OUTCOMES } from "./facts.ts"
import type { EvidenceOutcome } from "../evidence/contract.ts"
import type { ApplicabilityStatus } from "./plan.ts"

const RAW_RELEVANCE_BINDING_STATES: readonly ["approved", "ineligible"] = [
  "approved",
  "ineligible",
]
export const RELEVANCE_BINDING_STATES = Object.freeze(RAW_RELEVANCE_BINDING_STATES)
export type RelevanceBindingState = (typeof RELEVANCE_BINDING_STATES)[number]

const RAW_RELEVANCE_OBLIGATION_STATES: readonly [
  "deterministic-supported",
  "semantic-supported",
  "mixed-supported",
  "unsupported",
  "ineligible",
  "unknown",
] = [
  "deterministic-supported",
  "semantic-supported",
  "mixed-supported",
  "unsupported",
  "ineligible",
  "unknown",
]
export const RELEVANCE_OBLIGATION_STATES = Object.freeze(RAW_RELEVANCE_OBLIGATION_STATES)
export type RelevanceObligationState = (typeof RELEVANCE_OBLIGATION_STATES)[number]

// Exact references to the unchanged semantic-projection frozen values; never a
// redefined copy.
export const RELEVANCE_SUPPORT_KINDS = SEMANTIC_SUPPORT_KINDS
export type RelevanceSupportKind = SemanticSupportKind

export const RELEVANCE_PREDICATE_STATES = SEMANTIC_PREDICATE_RESULT_STATES
export type RelevancePredicateState = SemanticPredicateResultState

const RAW_RELEVANCE_LOCAL_REASONS: readonly [
  "binding-scope-mismatch",
  "conflicting-binding",
  "conflicting-declaration",
  "conflicting-obligation",
  "declaration-unknown",
  "invalid-binding",
  "missing-binding-confirmation",
  "missing-current-scope",
  "no-candidate-bindings",
  "predicate-applicability-unknown",
  "predicate-not-applicable",
  "predicate-result-conflict",
  "predicate-result-missing",
  "semantic_support_only",
  "support_kind_unknown",
  "unconfirmed-binding",
  "undeclared-predicate",
  "unknown-obligation",
] = [
  "binding-scope-mismatch",
  "conflicting-binding",
  "conflicting-declaration",
  "conflicting-obligation",
  "declaration-unknown",
  "invalid-binding",
  "missing-binding-confirmation",
  "missing-current-scope",
  "no-candidate-bindings",
  "predicate-applicability-unknown",
  "predicate-not-applicable",
  "predicate-result-conflict",
  "predicate-result-missing",
  "semantic_support_only",
  "support_kind_unknown",
  "unconfirmed-binding",
  "undeclared-predicate",
  "unknown-obligation",
]
export const RELEVANCE_LOCAL_REASONS = Object.freeze(RAW_RELEVANCE_LOCAL_REASONS)
export type RelevanceLocalReason = (typeof RELEVANCE_LOCAL_REASONS)[number]

export type RelevanceDeclaration = {
  readonly id: string
  readonly declared: boolean
  readonly applicability: ApplicabilityStatus
}

export type RelevanceCandidate = {
  readonly obligation: string
  readonly predicate: string
  readonly confirmed?: boolean | null
  readonly confirmedBy?: string | null
  readonly confirmed_by?: string | null
  readonly scope?: readonly string[] | null
  readonly support_kind?: RelevanceSupportKind | null
}

export type RelevancePredicateResult = {
  readonly check_id: string
  readonly outcome: EvidenceOutcome
  readonly fact_digest: string
}

export type RelevanceRequest = {
  readonly obligations?: readonly Obligation[] | null
  readonly criteria?: readonly Criterion[] | null
  readonly declarations?: readonly RelevanceDeclaration[] | null
  readonly predicate_results?: readonly RelevancePredicateResult[] | null
  readonly candidates?: readonly RelevanceCandidate[] | null
  readonly spec_scope?: readonly string[] | null
}

export type RelevanceFindingCode =
  | "malformed-caller-input"
  | "duplicate-obligation"
  | "conflicting-obligation"
  | "duplicate-declaration"
  | "conflicting-declaration"
  | "undeclared-predicate"
  | "unknown-obligation"
  | "duplicate-binding"
  | "conflicting-binding"
  | "duplicate-predicate-result"
  | "predicate-result-conflict"

export type RelevanceFinding = {
  readonly level: "error" | "warning"
  readonly code: RelevanceFindingCode
  readonly obligation_id: string | null
  readonly predicate: string | null
  readonly message: string
}

export type RelevanceBindingView = {
  readonly ref: string
  readonly obligation: string
  readonly predicate: string
  readonly state: RelevanceBindingState
  readonly manual_confirmed: boolean
  readonly confirmed_by: string | null
  readonly scope: string[] | null
  readonly support_kind: RelevanceSupportKind
  readonly applicability: ApplicabilityStatus
  readonly evaluated: boolean
  readonly semantic_only: boolean
  readonly reason_codes: RelevanceLocalReason[]
}

export type RelevancePredicateView = {
  readonly predicate: string
  readonly ref: string
  readonly declared: boolean | null
  readonly applicability: ApplicabilityStatus
  readonly state: RelevancePredicateState
  readonly outcome: EvidenceOutcome | null
  readonly fact_digests: string[]
  readonly result_count: number
  readonly reason_codes: RelevanceLocalReason[]
}

export type RelevanceObligationView = {
  readonly id: string
  readonly ref: string
  readonly definition: Obligation
  readonly state: RelevanceObligationState
  readonly support_kind: RelevanceSupportKind
  readonly semantic_only: boolean
  readonly binding_refs: string[]
  readonly approved_binding_refs: string[]
  readonly evaluated_binding_refs: string[]
  readonly reason_codes: RelevanceLocalReason[]
}

export type RelevanceSummary = {
  readonly obligation_count: number
  readonly predicate_count: number
  readonly binding_count: number
  readonly approved_binding_count: number
  readonly evaluated_binding_count: number
  readonly ineligible_binding_count: number
  readonly deterministic_supported_obligation_ids: string[]
  readonly semantic_supported_obligation_ids: string[]
  readonly mixed_supported_obligation_ids: string[]
  readonly unsupported_obligation_ids: string[]
  readonly ineligible_obligation_ids: string[]
  readonly unknown_obligation_ids: string[]
  readonly conflicting_predicate_ids: string[]
}

export type RelevanceResult = {
  readonly obligations: {
    readonly provided: boolean
    readonly items: Obligation[]
    readonly views: RelevanceObligationView[]
  }
  readonly criteria: {
    readonly provided: boolean
    readonly items: Criterion[]
  }
  readonly predicates: RelevancePredicateView[]
  readonly bindings: RelevanceBindingView[]
  readonly summary: RelevanceSummary
  readonly findings: RelevanceFinding[]
}

type DeclarationEntry = {
  readonly declared: boolean
  readonly applicability: ApplicabilityStatus
  conflict: boolean
}

type DeclarationStatus = "absent-declarations" | "conflict" | "undeclared" | "present"

type DeclarationResolution = {
  readonly declared: boolean | null
  readonly applicability: ApplicabilityStatus
  readonly reason: RelevanceLocalReason | null
  readonly status: DeclarationStatus
}

type PredicateInternal = {
  readonly view: RelevancePredicateView
  readonly declaration: DeclarationResolution
}

type RawCandidate = {
  readonly record: Record<string, unknown>
  readonly obligation: string
  readonly predicate: string
}

type ParsedCandidate = {
  readonly obligation: string
  readonly predicate: string
  readonly confirmed: boolean | null
  readonly confirmedBy: string | null
  readonly scope: readonly string[] | null
  readonly supportKind: RelevanceSupportKind
  readonly invalidScope: boolean
}

type BindingGroup = {
  readonly first: ParsedCandidate
  conflict: boolean
}

type BindingEvaluationContext = {
  readonly declarations: ReadonlyMap<string, DeclarationEntry> | null
  readonly specScope: readonly string[] | null
  readonly obligationIds: ReadonlySet<string>
  readonly predicateInternals: ReadonlyMap<string, PredicateInternal>
  readonly addFinding: (
    code: RelevanceFindingCode,
    obligationId: string | null,
    predicate: string | null,
  ) => void
}

type DerivedObligationState = {
  readonly state: RelevanceObligationState
  readonly supportKind: RelevanceSupportKind
  readonly semanticOnly: boolean
  readonly noCandidateBindings: boolean
}

const LOCAL_APPLICABILITY_STATUSES: readonly ApplicabilityStatus[] = [
  "applicable",
  "not-applicable",
  "unknown",
]

const MODALITIES: readonly string[] = ["MUST NOT", "MUST", "SHOULD NOT", "SHOULD", "MAY"]

const FINDING_LEVELS: Readonly<Record<RelevanceFindingCode, "error" | "warning">> = {
  "malformed-caller-input": "warning",
  "duplicate-obligation": "warning",
  "conflicting-obligation": "error",
  "duplicate-declaration": "warning",
  "conflicting-declaration": "error",
  "undeclared-predicate": "error",
  "unknown-obligation": "warning",
  "duplicate-binding": "warning",
  "conflicting-binding": "error",
  "duplicate-predicate-result": "warning",
  "predicate-result-conflict": "error",
}

function toUnknownArray(value: unknown): readonly unknown[] | null {
  return Array.isArray(value) ? value : null
}

function isNonBlankString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0
}

function isApplicabilityStatus(value: unknown): value is ApplicabilityStatus {
  return (
    typeof value === "string" &&
    LOCAL_APPLICABILITY_STATUSES.some((status) => status === value)
  )
}

function isEvidenceOutcome(value: unknown): value is EvidenceOutcome {
  return typeof value === "string" && PREDICATE_OUTCOMES.some((outcome) => outcome === value)
}

function isRelevanceSupportKind(value: unknown): value is RelevanceSupportKind {
  return (
    typeof value === "string" && RELEVANCE_SUPPORT_KINDS.some((kind) => kind === value)
  )
}

function sortStrings(values: readonly string[]): string[] {
  return [...values].sort(compareText)
}

function sortedUniqueStrings(values: readonly string[]): string[] {
  return sortStrings([...new Set(values)])
}

function sortReasons(values: readonly RelevanceLocalReason[]): RelevanceLocalReason[] {
  return [...new Set(values)].sort(compareText)
}

function isNumberRecord(value: unknown): value is { readonly line: number } {
  return isRecord(value) && typeof value.line === "number" && Number.isFinite(value.line)
}

function isObligationSource(
  value: unknown,
): value is { path: string; section: string; line: number } {
  if (!isRecord(value)) return false
  if (typeof value.path !== "string") return false
  if (typeof value.section !== "string") return false
  return typeof value.line === "number" && Number.isFinite(value.line)
}

function isObligationAuthority(value: unknown): value is { kind: "spec"; status: string } {
  return isRecord(value) && value.kind === "spec" && typeof value.status === "string"
}

function isObligationApplicability(
  value: unknown,
): value is { condition: string | null; profile: string } {
  if (!isRecord(value)) return false
  if (typeof value.profile !== "string") return false
  return value.condition === null || typeof value.condition === "string"
}

function isObligationVerification(value: unknown): value is { criteria: string[] } {
  if (!isRecord(value)) return false
  const criteria = toUnknownArray(value.criteria)
  if (criteria === null) return false
  for (const item of criteria) {
    if (typeof item !== "string") return false
  }
  return true
}

// Equivalent to plan.ts's module-private guard plus the pinned non-blank
// obligation-id tightening.
function isObligation(value: unknown): value is Obligation {
  if (!isRecord(value)) return false
  if (!isNonBlankString(value.id)) return false
  if (typeof value.modality !== "string" || !MODALITIES.includes(value.modality)) return false
  if (typeof value.quote !== "string") return false
  if (typeof value.text_digest !== "string") return false
  if (!isObligationSource(value.source)) return false
  if (!isObligationAuthority(value.authority)) return false
  if (!isObligationApplicability(value.applicability)) return false
  return isObligationVerification(value.verification)
}

function isCriterion(value: unknown): value is Criterion {
  if (!isRecord(value)) return false
  if (typeof value.id !== "string") return false
  if (typeof value.text !== "string") return false
  if (typeof value.text_digest !== "string") return false
  return isNumberRecord(value.source)
}

function valuesEqual(left: unknown, right: unknown): boolean {
  if (left === right) return true
  if (Array.isArray(left) || Array.isArray(right)) {
    const leftItems = toUnknownArray(left)
    const rightItems = toUnknownArray(right)
    if (leftItems === null || rightItems === null) return false
    if (leftItems.length !== rightItems.length) return false
    for (let index = 0; index < leftItems.length; index += 1) {
      if (!valuesEqual(leftItems[index], rightItems[index])) return false
    }
    return true
  }
  if (isRecord(left) && isRecord(right)) {
    const leftKeys = Object.keys(left)
    const rightKeys = Object.keys(right)
    if (leftKeys.length !== rightKeys.length) return false
    for (const key of leftKeys) {
      if (!Object.prototype.hasOwnProperty.call(right, key)) return false
      if (!valuesEqual(left[key], right[key])) return false
    }
    return true
  }
  return false
}

function parseObligations(value: unknown, reportMalformed: () => void): Obligation[] | null {
  if (value === undefined || value === null) return null
  const items = toUnknownArray(value)
  if (items === null) {
    reportMalformed()
    return null
  }
  const out: Obligation[] = []
  for (const item of items) {
    if (!isObligation(item)) {
      reportMalformed()
      return null
    }
    out.push(item)
  }
  return out
}

function parseCriteria(value: unknown, reportMalformed: () => void): Criterion[] | null {
  if (value === undefined || value === null) return null
  const items = toUnknownArray(value)
  if (items === null) {
    reportMalformed()
    return null
  }
  const out: Criterion[] = []
  for (const item of items) {
    if (!isCriterion(item)) {
      reportMalformed()
      return null
    }
    out.push(item)
  }
  return out
}

function parseDeclarations(value: unknown, reportMalformed: () => void): RelevanceDeclaration[] | null {
  if (value === undefined || value === null) return null
  const items = toUnknownArray(value)
  if (items === null) {
    reportMalformed()
    return null
  }
  const out: RelevanceDeclaration[] = []
  for (const item of items) {
    if (!isRecord(item)) {
      reportMalformed()
      return null
    }
    const id = item.id
    const declared = item.declared
    const applicability = item.applicability
    if (
      !isNonBlankString(id) ||
      typeof declared !== "boolean" ||
      !isApplicabilityStatus(applicability)
    ) {
      reportMalformed()
      return null
    }
    out.push({ id, declared, applicability })
  }
  return out
}

function parsePredicateResults(
  value: unknown,
  reportMalformed: () => void,
): RelevancePredicateResult[] | null {
  if (value === undefined || value === null) return null
  const items = toUnknownArray(value)
  if (items === null) {
    reportMalformed()
    return null
  }
  const out: RelevancePredicateResult[] = []
  for (const item of items) {
    if (!isRecord(item)) {
      reportMalformed()
      return null
    }
    const checkId = item.check_id
    const outcome = item.outcome
    const factDigest = item.fact_digest
    if (
      !isNonBlankString(checkId) ||
      !isEvidenceOutcome(outcome) ||
      typeof factDigest !== "string" ||
      !isValidDigest(factDigest)
    ) {
      reportMalformed()
      return null
    }
    out.push({ check_id: checkId, outcome, fact_digest: factDigest })
  }
  return out
}

function parseCandidateShapes(value: unknown, reportMalformed: () => void): RawCandidate[] {
  if (value === undefined || value === null) return []
  const items = toUnknownArray(value)
  if (items === null) {
    reportMalformed()
    return []
  }
  const out: RawCandidate[] = []
  for (const item of items) {
    if (!isRecord(item)) {
      reportMalformed()
      return []
    }
    const obligation = item.obligation
    const predicate = item.predicate
    if (!isNonBlankString(obligation) || typeof predicate !== "string") {
      reportMalformed()
      return []
    }
    out.push({ record: item, obligation, predicate })
  }
  return out
}

function normalizeCandidate(
  shape: RawCandidate,
  reportMalformedOnOptional: () => void,
): ParsedCandidate {
  const record = shape.record

  let confirmed: boolean | null = null
  const rawConfirmed = record.confirmed
  if (rawConfirmed !== undefined && rawConfirmed !== null) {
    if (typeof rawConfirmed === "boolean") confirmed = rawConfirmed
    else reportMalformedOnOptional()
  }

  let confirmedBy: string | null = null
  const rawConfirmedBy =
    record.confirmedBy !== undefined && record.confirmedBy !== null
      ? record.confirmedBy
      : record.confirmed_by
  if (rawConfirmedBy !== undefined && rawConfirmedBy !== null) {
    if (typeof rawConfirmedBy === "string") confirmedBy = stringOrNull(rawConfirmedBy)
    else reportMalformedOnOptional()
  }

  let scope: readonly string[] | null = null
  let invalidScope = false
  const rawScope = record.scope
  if (rawScope !== undefined && rawScope !== null) {
    const items = toUnknownArray(rawScope)
    if (items === null) {
      invalidScope = true
      reportMalformedOnOptional()
    } else {
      const collected: string[] = []
      let allStrings = true
      for (const item of items) {
        if (typeof item !== "string") {
          allStrings = false
          break
        }
        collected.push(item)
      }
      if (allStrings) scope = collected
      else {
        invalidScope = true
        reportMalformedOnOptional()
      }
    }
  }

  let supportKind: RelevanceSupportKind = "unknown"
  const rawSupportKind = record.support_kind
  if (rawSupportKind !== undefined && rawSupportKind !== null) {
    if (isRelevanceSupportKind(rawSupportKind)) supportKind = rawSupportKind
    else reportMalformedOnOptional()
  }

  return {
    obligation: shape.obligation,
    predicate: shape.predicate,
    confirmed,
    confirmedBy,
    scope,
    supportKind,
    invalidScope,
  }
}

function parseSpecScope(value: unknown, reportMalformed: () => void): string[] | null {
  if (value === undefined || value === null) return null
  const items = toUnknownArray(value)
  if (items === null) {
    reportMalformed()
    return null
  }
  const out: string[] = []
  for (const item of items) {
    if (typeof item !== "string") {
      reportMalformed()
      return null
    }
    out.push(item)
  }
  return out
}

function scopeEquals(left: readonly string[] | null, right: readonly string[] | null): boolean {
  if (left === null || right === null) return left === right
  if (left.length !== right.length) return false
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) return false
  }
  return true
}

function candidatesEquivalent(left: ParsedCandidate, right: ParsedCandidate): boolean {
  if (left.confirmed !== right.confirmed) return false
  if (left.confirmedBy !== right.confirmedBy) return false
  if (left.supportKind !== right.supportKind) return false
  if (left.invalidScope !== right.invalidScope) return false
  return scopeEquals(left.scope, right.scope)
}

function findingSubject(
  code: RelevanceFindingCode,
  obligationId: string | null,
  predicate: string | null,
): string {
  if (obligationId !== null && predicate !== null) {
    return `finding ${code} for ${obligationId} predicate=${predicate}`
  }
  if (obligationId !== null) return `finding ${code} for ${obligationId}`
  if (predicate !== null) return `finding ${code} for ${predicate}`
  return `finding ${code}`
}

function makeFinding(
  code: RelevanceFindingCode,
  obligationId: string | null,
  predicate: string | null,
): RelevanceFinding {
  return {
    level: FINDING_LEVELS[code],
    code,
    obligation_id: obligationId,
    predicate,
    message: findingSubject(code, obligationId, predicate),
  }
}

function makeMalformedFinding(field: string): RelevanceFinding {
  return {
    level: "warning",
    code: "malformed-caller-input",
    obligation_id: null,
    predicate: null,
    message: `finding malformed-caller-input field=${field}`,
  }
}

function emptyResult(malformedField: string | null): RelevanceResult {
  return {
    obligations: { provided: false, items: [], views: [] },
    criteria: { provided: false, items: [] },
    predicates: [],
    bindings: [],
    summary: {
      obligation_count: 0,
      predicate_count: 0,
      binding_count: 0,
      approved_binding_count: 0,
      evaluated_binding_count: 0,
      ineligible_binding_count: 0,
      deterministic_supported_obligation_ids: [],
      semantic_supported_obligation_ids: [],
      mixed_supported_obligation_ids: [],
      unsupported_obligation_ids: [],
      ineligible_obligation_ids: [],
      unknown_obligation_ids: [],
      conflicting_predicate_ids: [],
    },
    findings: malformedField === null ? [] : [makeMalformedFinding(malformedField)],
  }
}

function resolveDeclaration(
  id: string,
  declarations: ReadonlyMap<string, DeclarationEntry> | null,
  onUndeclared: (() => void) | null,
): DeclarationResolution {
  if (declarations === null) {
    return {
      declared: null,
      applicability: "unknown",
      reason: "declaration-unknown",
      status: "absent-declarations",
    }
  }
  const entry = declarations.get(id)
  if (entry === undefined) {
    if (onUndeclared !== null) onUndeclared()
    return {
      declared: false,
      applicability: "unknown",
      reason: "undeclared-predicate",
      status: "undeclared",
    }
  }
  if (entry.conflict) {
    return {
      declared: null,
      applicability: "unknown",
      reason: "conflicting-declaration",
      status: "conflict",
    }
  }
  return {
    declared: entry.declared,
    applicability: entry.applicability,
    reason: null,
    status: "present",
  }
}

function addDeclarationEligibilityReason(
  declaration: DeclarationResolution,
  reasons: Set<RelevanceLocalReason>,
): void {
  if (declaration.status === "absent-declarations") reasons.add("declaration-unknown")
  else if (declaration.status === "conflict") reasons.add("conflicting-declaration")
  else if (declaration.status === "undeclared") reasons.add("undeclared-predicate")
  else if (declaration.declared === false) reasons.add("undeclared-predicate")
}

function evaluateBinding(
  candidate: ParsedCandidate,
  context: BindingEvaluationContext,
): RelevanceBindingView {
  const obligationsReasons = new Set<RelevanceLocalReason>()

  if (candidate.confirmed !== true) {
    obligationsReasons.add(
      candidate.confirmed === false ? "unconfirmed-binding" : "missing-binding-confirmation",
    )
  } else if (candidate.confirmedBy === null || candidate.confirmedBy.trim().length === 0) {
    obligationsReasons.add("missing-binding-confirmation")
  }

  const predicateBlank = candidate.predicate.trim().length === 0
  if (predicateBlank) obligationsReasons.add("invalid-binding")
  if (candidate.invalidScope) obligationsReasons.add("invalid-binding")

  if (candidate.scope !== null && candidate.scope.length > 0) {
    if (context.specScope === null) {
      obligationsReasons.add("missing-current-scope")
    } else {
      const specScope = context.specScope
      const contained = candidate.scope.every((entry) =>
        scopeContainsScopeEntry(specScope, entry),
      )
      if (!contained) obligationsReasons.add("binding-scope-mismatch")
    }
  }

  if (!context.obligationIds.has(candidate.obligation)) {
    obligationsReasons.add("unknown-obligation")
    context.addFinding("unknown-obligation", candidate.obligation, candidate.predicate)
  }

  const internal = predicateBlank
    ? undefined
    : context.predicateInternals.get(candidate.predicate)
  const declaration =
    internal === undefined
      ? resolveDeclaration(candidate.predicate, context.declarations, null)
      : internal.declaration
  const applicability: ApplicabilityStatus =
    internal === undefined ? "unknown" : internal.view.applicability
  const predicateState: RelevancePredicateState | null =
    internal === undefined ? null : internal.view.state
  addDeclarationEligibilityReason(declaration, obligationsReasons)

  const state: RelevanceBindingState =
    obligationsReasons.size === 0 ? "approved" : "ineligible"

  const evaluated =
    state === "approved" && applicability === "applicable" && predicateState === "observed"
  const semanticOnly = evaluated && candidate.supportKind === "semantic"

  const reasons = new Set(obligationsReasons)
  if (predicateBlank) {
    if (candidate.supportKind === "unknown") reasons.add("support_kind_unknown")
  } else {
    if (applicability === "unknown") reasons.add("predicate-applicability-unknown")
    if (applicability === "not-applicable") reasons.add("predicate-not-applicable")
    if (predicateState === "unknown") reasons.add("predicate-result-missing")
    if (predicateState === "conflict") reasons.add("predicate-result-conflict")
    if (candidate.supportKind === "unknown") reasons.add("support_kind_unknown")
    if (semanticOnly) reasons.add("semantic_support_only")
  }

  return {
    ref: bindingRef(candidate.obligation, candidate.predicate),
    obligation: candidate.obligation,
    predicate: candidate.predicate,
    state,
    manual_confirmed:
      candidate.confirmed === true &&
      candidate.confirmedBy !== null &&
      candidate.confirmedBy.trim().length > 0,
    confirmed_by: candidate.confirmedBy ? sanitizeUntrustedText(candidate.confirmedBy, 80) : null,
    scope: candidate.scope === null ? null : [...candidate.scope],
    support_kind: candidate.supportKind,
    applicability,
    evaluated,
    semantic_only: semanticOnly,
    reason_codes: sortReasons([...reasons]),
  }
}

function deriveObligationState(
  bindings: readonly RelevanceBindingView[],
): DerivedObligationState {
  if (bindings.length === 0) {
    return {
      state: "unknown",
      supportKind: "none",
      semanticOnly: false,
      noCandidateBindings: true,
    }
  }
  const approved = bindings.filter((binding) => binding.state === "approved")
  if (approved.length === 0) {
    return {
      state: "ineligible",
      supportKind: "none",
      semanticOnly: false,
      noCandidateBindings: false,
    }
  }
  if (
    approved.some(
      (binding) =>
        binding.applicability === "unknown" ||
        (binding.applicability === "applicable" && !binding.evaluated),
    )
  ) {
    return {
      state: "unknown",
      supportKind: "unknown",
      semanticOnly: false,
      noCandidateBindings: false,
    }
  }
  const evaluated = approved.filter(
    (binding) => binding.applicability === "applicable" && binding.evaluated,
  )
  if (evaluated.length === 0) {
    return {
      state: "unsupported",
      supportKind: "none",
      semanticOnly: false,
      noCandidateBindings: false,
    }
  }
  const supportKinds = evaluated.map((binding) => binding.support_kind)
  if (supportKinds.includes("unknown")) {
    return {
      state: "unknown",
      supportKind: "unknown",
      semanticOnly: false,
      noCandidateBindings: false,
    }
  }
  if (supportKinds.every((kind) => kind === "deterministic")) {
    return {
      state: "deterministic-supported",
      supportKind: "deterministic",
      semanticOnly: false,
      noCandidateBindings: false,
    }
  }
  if (supportKinds.every((kind) => kind === "semantic")) {
    return {
      state: "semantic-supported",
      supportKind: "semantic",
      semanticOnly: true,
      noCandidateBindings: false,
    }
  }
  if (supportKinds.every((kind) => kind === "none")) {
    return {
      state: "unsupported",
      supportKind: "none",
      semanticOnly: false,
      noCandidateBindings: false,
    }
  }
  return {
    state: "mixed-supported",
    supportKind: "mixed",
    semanticOnly: false,
    noCandidateBindings: false,
  }
}

/**
 * Resolve obligation-to-predicate relevance labels from explicit caller inputs.
 * Pure and deterministic: never executes checks, observes the subject, writes
 * state or mutates any input, and never returns a gate decision.
 */
export function resolveObligationRelevance(request: RelevanceRequest): RelevanceResult
export function resolveObligationRelevance(request?: unknown): RelevanceResult
export function resolveObligationRelevance(request?: unknown): RelevanceResult {
  if (request === undefined || request === null) return emptyResult(null)
  if (!isRecord(request)) return emptyResult("request")
  const root = request

  const findings: RelevanceFinding[] = []
  let malformedField: string | null = null
  const reportMalformed = (field: string): void => {
    if (malformedField === null) malformedField = field
  }
  const addFinding = (
    code: RelevanceFindingCode,
    obligationId: string | null,
    predicate: string | null,
  ): void => {
    findings.push(makeFinding(code, obligationId, predicate))
  }

  // Parse request fields in the pinned malformed-finding priority order.
  const obligationsInput = parseObligations(root.obligations, () =>
    reportMalformed("obligations"),
  )
  const criteriaInput = parseCriteria(root.criteria, () => reportMalformed("criteria"))
  const declarationsInput = parseDeclarations(root.declarations, () =>
    reportMalformed("declarations"),
  )
  const resultsInput = parsePredicateResults(root.predicate_results, () =>
    reportMalformed("predicate_results"),
  )
  const candidateShapes = parseCandidateShapes(root.candidates, () =>
    reportMalformed("candidates"),
  )
  const candidates = candidateShapes.map((shape) =>
    normalizeCandidate(shape, () => reportMalformed("candidates")),
  )
  const specScope = parseSpecScope(root.spec_scope, () => reportMalformed("spec_scope"))

  if (malformedField !== null) findings.push(makeMalformedFinding(malformedField))

  // --- obligations: dedupe/conflict, pass-through definitions ---------------
  const obligationEntries = new Map<string, { definition: Obligation; conflicting: boolean }>()
  if (obligationsInput !== null) {
    for (const obligation of obligationsInput) {
      const existing = obligationEntries.get(obligation.id)
      if (existing === undefined) {
        obligationEntries.set(obligation.id, { definition: obligation, conflicting: false })
      } else if (valuesEqual(existing.definition, obligation)) {
        addFinding("duplicate-obligation", obligation.id, null)
      } else {
        existing.conflicting = true
        addFinding("conflicting-obligation", obligation.id, null)
      }
    }
  }
  const sortedObligationEntries = [...obligationEntries.entries()].sort((left, right) =>
    compareText(left[0], right[0]),
  )
  const obligationIds = new Set(obligationEntries.keys())

  // --- declarations: dedupe/conflict by verbatim id -------------------------
  const declarationMap = new Map<string, DeclarationEntry>()
  if (declarationsInput !== null) {
    for (const declaration of declarationsInput) {
      const existing = declarationMap.get(declaration.id)
      if (existing === undefined) {
        declarationMap.set(declaration.id, {
          declared: declaration.declared,
          applicability: declaration.applicability,
          conflict: false,
        })
      } else if (
        existing.declared === declaration.declared &&
        existing.applicability === declaration.applicability
      ) {
        addFinding("duplicate-declaration", null, declaration.id)
      } else {
        existing.conflict = true
        addFinding("conflicting-declaration", null, declaration.id)
      }
    }
  }
  const declarations: ReadonlyMap<string, DeclarationEntry> | null =
    declarationsInput === null ? null : declarationMap

  // --- candidates: group by (obligation, predicate) -------------------------
  const bindingGroups = new Map<string, BindingGroup>()
  for (const candidate of candidates) {
    const key = JSON.stringify([candidate.obligation, candidate.predicate])
    const existing = bindingGroups.get(key)
    if (existing === undefined) {
      bindingGroups.set(key, { first: candidate, conflict: false })
    } else if (candidatesEquivalent(existing.first, candidate)) {
      addFinding("duplicate-binding", candidate.obligation, candidate.predicate)
    } else {
      existing.conflict = true
      addFinding("conflicting-binding", candidate.obligation, candidate.predicate)
    }
  }

  // --- predicate set --------------------------------------------------------
  const predicateIdSet = new Set<string>()
  if (declarations !== null) {
    for (const id of declarations.keys()) predicateIdSet.add(id)
  }
  for (const candidate of candidates) {
    if (candidate.predicate.trim().length > 0) predicateIdSet.add(candidate.predicate)
  }
  if (resultsInput !== null) {
    for (const result of resultsInput) predicateIdSet.add(result.check_id)
  }
  const predicateIds = sortStrings([...predicateIdSet])

  // --- predicate results grouped by check_id --------------------------------
  const resultsByCheckId = new Map<string, RelevancePredicateResult[]>()
  if (resultsInput !== null) {
    for (const result of resultsInput) {
      const existing = resultsByCheckId.get(result.check_id)
      if (existing === undefined) resultsByCheckId.set(result.check_id, [result])
      else existing.push(result)
    }
  }

  // --- predicate views ------------------------------------------------------
  const predicateInternals = new Map<string, PredicateInternal>()
  const predicateViews: RelevancePredicateView[] = []
  for (const predicate of predicateIds) {
    const declaration = resolveDeclaration(predicate, declarations, () => {
      addFinding("undeclared-predicate", null, predicate)
    })
    const entries = resultsByCheckId.get(predicate) ?? []
    const reasons: RelevanceLocalReason[] = []
    if (declaration.reason !== null) reasons.push(declaration.reason)
    if (declaration.applicability === "unknown") reasons.push("predicate-applicability-unknown")
    if (declaration.applicability === "not-applicable") {
      reasons.push("predicate-not-applicable")
    }

    let state: RelevancePredicateState = "unknown"
    let outcome: EvidenceOutcome | null = null
    let factDigests: string[] = []
    const firstEntry = entries[0]
    if (firstEntry === undefined) {
      reasons.push("predicate-result-missing")
    } else {
      let identical = true
      for (const entry of entries) {
        if (
          entry.outcome !== firstEntry.outcome ||
          entry.fact_digest !== firstEntry.fact_digest
        ) {
          identical = false
          break
        }
      }
      if (identical) {
        state = "observed"
        outcome = firstEntry.outcome
        factDigests = sortedUniqueStrings(entries.map((entry) => entry.fact_digest))
        if (entries.length > 1) addFinding("duplicate-predicate-result", null, predicate)
      } else {
        state = "conflict"
        outcome = null
        factDigests = sortedUniqueStrings(entries.map((entry) => entry.fact_digest))
        reasons.push("predicate-result-conflict")
        addFinding("predicate-result-conflict", null, predicate)
      }
    }

    const view: RelevancePredicateView = {
      predicate,
      ref: predicateRef(predicate),
      declared: declaration.declared,
      applicability: declaration.applicability,
      state,
      outcome,
      fact_digests: factDigests,
      result_count: entries.length,
      reason_codes: sortReasons(reasons),
    }
    predicateInternals.set(predicate, { view, declaration })
    predicateViews.push(view)
  }

  // --- binding views --------------------------------------------------------
  const bindingViews: RelevanceBindingView[] = []
  for (const group of bindingGroups.values()) {
    const candidate = group.first
    if (group.conflict) {
      const internal = predicateInternals.get(candidate.predicate)
      const applicability: ApplicabilityStatus =
        internal === undefined ? "unknown" : internal.view.applicability
      bindingViews.push({
        ref: bindingRef(candidate.obligation, candidate.predicate),
        obligation: candidate.obligation,
        predicate: candidate.predicate,
        state: "ineligible",
        manual_confirmed: false,
        confirmed_by: null,
        scope: null,
        support_kind: "unknown",
        applicability,
        evaluated: false,
        semantic_only: false,
        reason_codes: ["conflicting-binding"],
      })
      continue
    }
    bindingViews.push(
      evaluateBinding(candidate, {
        declarations,
        specScope,
        obligationIds,
        predicateInternals,
        addFinding,
      }),
    )
  }
  bindingViews.sort((left, right) => compareText(left.ref, right.ref))

  // --- obligation views -----------------------------------------------------
  const obligationViews: RelevanceObligationView[] = []
  for (const [id, entry] of sortedObligationEntries) {
    const obligationBindings = bindingViews.filter((binding) => binding.obligation === id)
    const derived = deriveObligationState(obligationBindings)
    const reasons = new Set<RelevanceLocalReason>()
    if (entry.conflicting) reasons.add("conflicting-obligation")
    if (derived.noCandidateBindings) reasons.add("no-candidate-bindings")
    if (derived.semanticOnly) reasons.add("semantic_support_only")
    for (const binding of obligationBindings) {
      for (const reason of binding.reason_codes) reasons.add(reason)
    }
    obligationViews.push({
      id,
      ref: obligationRef(id),
      definition: entry.definition,
      state: derived.state,
      support_kind: derived.supportKind,
      semantic_only: derived.semanticOnly,
      binding_refs: sortedUniqueStrings(obligationBindings.map((binding) => binding.ref)),
      approved_binding_refs: sortedUniqueStrings(
        obligationBindings
          .filter((binding) => binding.state === "approved")
          .map((binding) => binding.ref),
      ),
      evaluated_binding_refs: sortedUniqueStrings(
        obligationBindings
          .filter((binding) => binding.evaluated)
          .map((binding) => binding.ref),
      ),
      reason_codes: sortReasons([...reasons]),
    })
  }

  // --- summary --------------------------------------------------------------
  const idsWithState = (state: RelevanceObligationState): string[] =>
    obligationViews
      .filter((view) => view.state === state)
      .map((view) => view.id)
      .sort(compareText)

  const summary: RelevanceSummary = {
    obligation_count: obligationViews.length,
    predicate_count: predicateViews.length,
    binding_count: bindingViews.length,
    approved_binding_count: bindingViews.filter((binding) => binding.state === "approved").length,
    evaluated_binding_count: bindingViews.filter((binding) => binding.evaluated).length,
    ineligible_binding_count: bindingViews.filter((binding) => binding.state === "ineligible")
      .length,
    deterministic_supported_obligation_ids: idsWithState("deterministic-supported"),
    semantic_supported_obligation_ids: idsWithState("semantic-supported"),
    mixed_supported_obligation_ids: idsWithState("mixed-supported"),
    unsupported_obligation_ids: idsWithState("unsupported"),
    ineligible_obligation_ids: idsWithState("ineligible"),
    unknown_obligation_ids: idsWithState("unknown"),
    conflicting_predicate_ids: predicateViews
      .filter((view) => view.state === "conflict")
      .map((view) => view.predicate),
  }

  // --- findings: dedupe and sort -------------------------------------------
  const dedupedFindings = new Map<string, RelevanceFinding>()
  for (const finding of findings) {
    const key = JSON.stringify([finding.code, finding.obligation_id, finding.predicate])
    if (!dedupedFindings.has(key)) dedupedFindings.set(key, finding)
  }
  const sortedFindings = [...dedupedFindings.values()].sort(
    (left, right) =>
      compareText(left.code, right.code) ||
      compareText(left.obligation_id ?? "", right.obligation_id ?? "") ||
      compareText(left.predicate ?? "", right.predicate ?? ""),
  )

  return {
    obligations: {
      provided: obligationsInput !== null,
      items: sortedObligationEntries.map(([, entry]) => entry.definition),
      views: obligationViews,
    },
    criteria: {
      provided: criteriaInput !== null,
      items: criteriaInput === null ? [] : [...criteriaInput],
    },
    predicates: predicateViews,
    bindings: bindingViews,
    summary,
    findings: sortedFindings,
  }
}
