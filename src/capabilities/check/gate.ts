// gate.ts — pure strict-TypeScript check-gate evaluator for V2.34.0 `#135` S4
// (SPEC-0246).
//
// Strict Node 24 erasable TypeScript and effect-free: this module imports only
// the reused evidence gate, the review gate/enforced boundary, S2's predicate
// outcomes and execution-fact type and S1's plan result type. It performs no
// filesystem, child-process, network, clock, randomness, subject observation
// or check execution access. Caller authority and current observations are
// supplied separately and are never read from plan, facts, relevance, evidence
// receipts or review packet/findings/verdict. Assessment and enforcement stay
// separate; semantic or mixed support is disclosed and never promoted to
// deterministic proof; every request-level incomplete reason is preserved in
// the fail-closed overall decision.

import { evaluateGate } from "../evidence/eligibility.ts"
import {
  evaluateEnforcedReviewBoundary,
  evaluateReviewGate,
} from "../evidence/review-gate.ts"
import { PREDICATE_OUTCOMES } from "./facts.ts"
import type { ExecutionFact } from "./facts.ts"
import type { CheckPlanResult } from "./plan.ts"

const RAW_CHECK_GATE_MODES: readonly ["assessment", "enforcement"] = [
  "assessment",
  "enforcement",
]
export const CHECK_GATE_MODES = Object.freeze(RAW_CHECK_GATE_MODES)
export type CheckGateMode = (typeof CHECK_GATE_MODES)[number]

const RAW_CHECK_GATE_DECISIONS: readonly ["deny", "incomplete", "requires_approval", "allow"] = [
  "deny",
  "incomplete",
  "requires_approval",
  "allow",
]
export const CHECK_GATE_DECISIONS = Object.freeze(RAW_CHECK_GATE_DECISIONS)
export type CheckGateDecision = (typeof CHECK_GATE_DECISIONS)[number]

const RAW_CHECK_GATE_LOCAL_REASONS: readonly [
  "approval_required",
  "conflicting_facts",
  "conflicting_predicate_result",
  "enforcement_without_review",
  "incomplete_observations",
  "invalid_authority",
  "invalid_evidence_request",
  "invalid_fact",
  "invalid_facts",
  "invalid_mode",
  "invalid_plan",
  "invalid_relevance",
  "invalid_review_request",
  "malformed_request",
  "missing_observations",
  "missing_relevance",
  "obligation_ineligible",
  "obligation_unknown",
  "obligation_unsupported",
  "observations_require_enforcement",
  "plan_finding_error",
  "relevance_finding_error",
  "required_check_error",
  "required_check_failed",
  "required_check_missing_fact",
  "required_check_not_applicable",
  "required_check_unknown",
  "required_checks_require_enforcement",
  "semantic_authority_requires_enforcement",
  "semantic_support_requires_approval",
  "undeclared_check",
  "unknown_applicability",
  "unknown_closure",
  "unknown_required_status",
] = [
  "approval_required",
  "conflicting_facts",
  "conflicting_predicate_result",
  "enforcement_without_review",
  "incomplete_observations",
  "invalid_authority",
  "invalid_evidence_request",
  "invalid_fact",
  "invalid_facts",
  "invalid_mode",
  "invalid_plan",
  "invalid_relevance",
  "invalid_review_request",
  "malformed_request",
  "missing_observations",
  "missing_relevance",
  "obligation_ineligible",
  "obligation_unknown",
  "obligation_unsupported",
  "observations_require_enforcement",
  "plan_finding_error",
  "relevance_finding_error",
  "required_check_error",
  "required_check_failed",
  "required_check_missing_fact",
  "required_check_not_applicable",
  "required_check_unknown",
  "required_checks_require_enforcement",
  "semantic_authority_requires_enforcement",
  "semantic_support_requires_approval",
  "undeclared_check",
  "unknown_applicability",
  "unknown_closure",
  "unknown_required_status",
]
export const CHECK_GATE_LOCAL_REASONS = Object.freeze(RAW_CHECK_GATE_LOCAL_REASONS)
export type CheckGateLocalReason = (typeof CHECK_GATE_LOCAL_REASONS)[number]

export type CheckGateAuthority = {
  approved?: boolean
  trusted_producers?: readonly string[]
  authorized_exceptions?: readonly unknown[]
  required_checks?: readonly string[]
  now?: string | null
  approval_required_check_ids?: readonly string[]
  semantic_authority?: Readonly<Record<string, unknown>> | null
}

export type CheckGateEvidenceRequest = {
  receipts?: readonly unknown[]
  required_predicates?: readonly unknown[]
  subject?: string | Readonly<Record<string, unknown>> | null
  policy_digest?: unknown
  inputs?: unknown
  approval_required?: boolean
}

export type CheckGateReviewRequest = {
  packet: unknown
  findings: unknown
  verdict: unknown
}

export type CheckGateRequest = {
  mode?: CheckGateMode
  plan?: CheckPlanResult
  facts?: readonly ExecutionFact[]
  relevance?: unknown
  evidence?: CheckGateEvidenceRequest
  review?: CheckGateReviewRequest
  observations?: unknown
  authority?: CheckGateAuthority
}

type Primitive = string | number | boolean | null

export type CheckGateReason = { readonly code: string } & Record<string, Primitive>
export type CheckGateDisclosure = { readonly code: string } & Record<string, Primitive>

export type CheckGateResult = {
  decision: CheckGateDecision
  reasons: CheckGateReason[]
  disclosures: CheckGateDisclosure[]
}

type UnknownRecord = Record<string, unknown>

type Entry = { code: string; [key: string]: Primitive }

type NormalizedAuthority = {
  approved: boolean
  trusted_producers: string[]
  authorized_exceptions: unknown[]
  required_checks: string[]
  now: string | null
  approval_required_check_ids: string[]
  semantic_authority: UnknownRecord | null
}

type NormalizedPlanFinding = {
  level: "error" | "warning"
  code: string
  check_id: string | null
  message: string
}

type NormalizedPlan = {
  required_check_ids: string[]
  applicable_check_ids: string[]
  unknown_applicability_ids: string[]
  unknown_required_status_ids: string[]
  undeclared_check_ids: string[]
  closure_complete: boolean
  obligations_provided: boolean
  findings: NormalizedPlanFinding[]
}

type NormalizedFact = {
  check_id: string
  outcome: ExecutionFact["outcome"]
  fact_digest: string
}

type NormalizedRelevanceFinding = {
  level: "error" | "warning"
  code: string
  obligation_id: string | null
  predicate: string | null
  message: string
}

type NormalizedRelevance = {
  deterministic: string[]
  semantic: string[]
  mixed: string[]
  unsupported: string[]
  ineligible: string[]
  unknown: string[]
  conflicting_predicates: string[]
  findings: NormalizedRelevanceFinding[]
}

type NormalizedEvidence = {
  receipts: readonly unknown[]
  required_predicates: readonly unknown[]
  subject: string | Readonly<Record<string, unknown>> | null
  policy_digest: unknown
  inputs: unknown
  approval_required: boolean
}

const TOP_LEVEL_KEYS: readonly string[] = [
  "mode",
  "plan",
  "facts",
  "relevance",
  "evidence",
  "review",
  "observations",
  "authority",
]

const AUTHORITY_KEYS: readonly string[] = [
  "approved",
  "trusted_producers",
  "authorized_exceptions",
  "required_checks",
  "now",
  "approval_required_check_ids",
  "semantic_authority",
]

const EVIDENCE_KEYS: readonly string[] = [
  "receipts",
  "required_predicates",
  "subject",
  "policy_digest",
  "inputs",
  "approval_required",
]

const REVIEW_KEYS: readonly string[] = ["packet", "findings", "verdict"]

const FINDING_LEVELS: readonly string[] = ["error", "warning"]

function isPlainRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function hasOwn(record: UnknownRecord, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, key)
}

function isNonBlankString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0
}

function isNonBlankStringArray(value: unknown): value is string[] {
  if (!Array.isArray(value)) return false
  for (const item of value) {
    if (!isNonBlankString(item)) return false
  }
  return true
}

function compareCodeUnits(left: string, right: string): number {
  if (left < right) return -1
  if (left > right) return 1
  return 0
}

function sortedUnique(values: readonly string[]): string[] {
  return [...new Set(values)].sort(compareCodeUnits)
}

function hasOnlyAllowedKeys(record: UnknownRecord, allowed: readonly string[]): boolean {
  for (const key of Object.keys(record)) {
    if (!allowed.includes(key)) return false
  }
  return true
}

function defaultAuthority(): NormalizedAuthority {
  return {
    approved: false,
    trusted_producers: [],
    authorized_exceptions: [],
    required_checks: [],
    now: null,
    approval_required_check_ids: [],
    semantic_authority: null,
  }
}

function parseAuthority(value: unknown): NormalizedAuthority | null {
  if (!isPlainRecord(value)) return null
  if (!hasOnlyAllowedKeys(value, AUTHORITY_KEYS)) return null

  const approvedRaw = value.approved
  if (approvedRaw !== undefined && typeof approvedRaw !== "boolean") return null

  const trustedRaw = value.trusted_producers
  if (trustedRaw !== undefined && !isNonBlankStringArray(trustedRaw)) return null

  const exceptionsRaw = value.authorized_exceptions
  if (exceptionsRaw !== undefined && !Array.isArray(exceptionsRaw)) return null

  const requiredRaw = value.required_checks
  if (requiredRaw !== undefined && !isNonBlankStringArray(requiredRaw)) return null

  const nowRaw = value.now
  if (nowRaw !== undefined && nowRaw !== null && typeof nowRaw !== "string") return null

  const approvalsRaw = value.approval_required_check_ids
  if (approvalsRaw !== undefined && !isNonBlankStringArray(approvalsRaw)) return null

  const semanticRaw = value.semantic_authority
  if (semanticRaw !== undefined && semanticRaw !== null && !isPlainRecord(semanticRaw)) {
    return null
  }

  const trusted = trustedRaw === undefined ? [] : trustedRaw
  const exceptions = exceptionsRaw === undefined ? [] : exceptionsRaw
  const required = requiredRaw === undefined ? [] : requiredRaw
  const approvals = approvalsRaw === undefined ? [] : approvalsRaw

  return {
    approved: approvedRaw === true,
    trusted_producers: [...trusted],
    authorized_exceptions: [...exceptions],
    required_checks: [...required],
    now: nowRaw === undefined ? null : nowRaw,
    approval_required_check_ids: [...approvals],
    semantic_authority: semanticRaw === undefined ? null : semanticRaw,
  }
}

function isEmptyArrayOrAbsent(value: unknown): boolean {
  if (value === undefined) return true
  return Array.isArray(value) && value.length === 0
}

function parseReviewRequest(value: unknown): CheckGateReviewRequest | null {
  if (!isPlainRecord(value)) return null
  if (!hasOnlyAllowedKeys(value, REVIEW_KEYS)) return null
  for (const key of REVIEW_KEYS) {
    if (!hasOwn(value, key)) return null
  }
  return { packet: value.packet, findings: value.findings, verdict: value.verdict }
}

function parsePlanFindings(value: unknown): NormalizedPlanFinding[] | null {
  if (!Array.isArray(value)) return null
  const findings: NormalizedPlanFinding[] = []
  for (const item of value) {
    if (!isPlainRecord(item)) return null
    if (typeof item.level !== "string" || !FINDING_LEVELS.includes(item.level)) return null
    if (!isNonBlankString(item.code)) return null
    const checkId = item.check_id
    if (checkId !== null && typeof checkId !== "string") return null
    if (typeof item.message !== "string") return null
    if (item.level !== "error" && item.level !== "warning") return null
    findings.push({
      level: item.level,
      code: item.code,
      check_id: checkId,
      message: item.message,
    })
  }
  return findings
}

function isProvidedItems(value: unknown): value is { provided: boolean; items: unknown[] } {
  if (!isPlainRecord(value)) return false
  if (typeof value.provided !== "boolean") return false
  return Array.isArray(value.items)
}

function parsePlan(value: unknown): NormalizedPlan | null {
  if (!isPlainRecord(value)) return null
  const required = value.required_check_ids
  if (!isNonBlankStringArray(required)) return null
  const applicable = value.applicable_check_ids
  if (!isNonBlankStringArray(applicable)) return null
  const unknownApplicability = value.unknown_applicability_ids
  if (!isNonBlankStringArray(unknownApplicability)) return null
  const unknownRequiredStatus = value.unknown_required_status_ids
  if (!isNonBlankStringArray(unknownRequiredStatus)) return null
  const undeclared = value.undeclared_check_ids
  if (!isNonBlankStringArray(undeclared)) return null
  if (typeof value.closure_complete !== "boolean") return null
  if (!isProvidedItems(value.obligations)) return null
  if (!isProvidedItems(value.criteria)) return null
  const findings = parsePlanFindings(value.findings)
  if (findings === null) return null
  return {
    required_check_ids: [...required],
    applicable_check_ids: [...applicable],
    unknown_applicability_ids: [...unknownApplicability],
    unknown_required_status_ids: [...unknownRequiredStatus],
    undeclared_check_ids: [...undeclared],
    closure_complete: value.closure_complete,
    obligations_provided: value.obligations.provided,
    findings,
  }
}

function isPredicateOutcome(value: unknown): value is ExecutionFact["outcome"] {
  return typeof value === "string" && PREDICATE_OUTCOMES.some((outcome) => outcome === value)
}

function parseFacts(value: unknown): NormalizedFact[] | null {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value)) return null
  const facts: NormalizedFact[] = []
  for (const item of value) {
    if (!isPlainRecord(item)) return null
    if (!isNonBlankString(item.check_id)) return null
    if (!isPredicateOutcome(item.outcome)) return null
    if (!isNonBlankString(item.fact_digest)) return null
    facts.push({
      check_id: item.check_id,
      outcome: item.outcome,
      fact_digest: item.fact_digest,
    })
  }
  return facts
}

function parseRelevanceFindings(value: unknown): NormalizedRelevanceFinding[] | null {
  if (!Array.isArray(value)) return null
  const findings: NormalizedRelevanceFinding[] = []
  for (const item of value) {
    if (!isPlainRecord(item)) return null
    if (typeof item.level !== "string" || !FINDING_LEVELS.includes(item.level)) return null
    if (!isNonBlankString(item.code)) return null
    const obligationId = item.obligation_id
    if (obligationId !== null && typeof obligationId !== "string") return null
    const predicate = item.predicate
    if (predicate !== null && typeof predicate !== "string") return null
    if (typeof item.message !== "string") return null
    if (item.level !== "error" && item.level !== "warning") return null
    findings.push({
      level: item.level,
      code: item.code,
      obligation_id: obligationId,
      predicate,
      message: item.message,
    })
  }
  return findings
}

function parseRelevance(value: unknown): NormalizedRelevance | null {
  if (!isPlainRecord(value)) return null
  const summary = value.summary
  if (!isPlainRecord(summary)) return null
  const deterministic = summary.deterministic_supported_obligation_ids
  if (!isNonBlankStringArray(deterministic)) return null
  const semantic = summary.semantic_supported_obligation_ids
  if (!isNonBlankStringArray(semantic)) return null
  const mixed = summary.mixed_supported_obligation_ids
  if (!isNonBlankStringArray(mixed)) return null
  const unsupported = summary.unsupported_obligation_ids
  if (!isNonBlankStringArray(unsupported)) return null
  const ineligible = summary.ineligible_obligation_ids
  if (!isNonBlankStringArray(ineligible)) return null
  const unknown = summary.unknown_obligation_ids
  if (!isNonBlankStringArray(unknown)) return null
  const conflicting = summary.conflicting_predicate_ids
  if (!isNonBlankStringArray(conflicting)) return null
  const findings = parseRelevanceFindings(value.findings)
  if (findings === null) return null
  return {
    deterministic: sortedUnique(deterministic),
    semantic: sortedUnique(semantic),
    mixed: sortedUnique(mixed),
    unsupported: sortedUnique(unsupported),
    ineligible: sortedUnique(ineligible),
    unknown: sortedUnique(unknown),
    conflicting_predicates: sortedUnique(conflicting),
    findings,
  }
}

function parseEvidenceSubject(
  value: unknown,
): { ok: true; subject: string | Readonly<Record<string, unknown>> | null } | { ok: false } {
  if (value === undefined || value === null) return { ok: true, subject: null }
  if (typeof value === "string") return { ok: true, subject: value }
  if (isPlainRecord(value)) return { ok: true, subject: value }
  return { ok: false }
}

type EvidenceInputsValue =
  | ReadonlyArray<{ ref: string; digest?: unknown }>
  | Readonly<Record<string, unknown>>

// Pass caller `inputs` through unchanged for every non-null/undefined value;
// the evidence gate owner applies its own fail-closed handling.
function isEvidenceInputsValue(value: unknown): value is EvidenceInputsValue {
  return value !== undefined && value !== null
}

function normalizeEvidenceInputs(value: unknown): EvidenceInputsValue | null {
  if (value === undefined || value === null) return null
  return isEvidenceInputsValue(value) ? value : null
}

function parseEvidence(value: unknown): NormalizedEvidence | null {
  if (!isPlainRecord(value)) return null
  if (!hasOnlyAllowedKeys(value, EVIDENCE_KEYS)) return null

  const receipts = value.receipts
  if (receipts !== undefined && !Array.isArray(receipts)) return null
  const requiredPredicates = value.required_predicates
  if (requiredPredicates !== undefined && !Array.isArray(requiredPredicates)) return null

  const subject = parseEvidenceSubject(value.subject)
  if (!subject.ok) return null

  const approvalRequired = value.approval_required
  if (approvalRequired !== undefined && typeof approvalRequired !== "boolean") return null

  return {
    receipts: receipts === undefined ? [] : receipts,
    required_predicates: requiredPredicates === undefined ? [] : requiredPredicates,
    subject: subject.subject,
    policy_digest: value.policy_digest,
    inputs: value.inputs,
    approval_required: approvalRequired === true,
  }
}

function mapDelegatedEntry(entry: unknown): Entry | null {
  if (!isPlainRecord(entry)) return null
  const code = entry.code
  if (typeof code !== "string") return null
  const mapped: Entry = { code }
  const keys = Object.keys(entry)
    .filter((key) => key !== "code")
    .sort(compareCodeUnits)
  for (const key of keys) {
    const value = entry[key]
    if (
      value === null ||
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      mapped[key] = value
    }
  }
  return mapped
}

function canonicalEntryJson(entry: Entry): string {
  const sorted: Record<string, Primitive> = {}
  const keys = Object.keys(entry).sort(compareCodeUnits)
  for (const key of keys) {
    const value = entry[key]
    if (value !== undefined) sorted[key] = value
  }
  return JSON.stringify(sorted)
}

function dedupeEntries(entries: readonly Entry[]): Entry[] {
  const byKey = new Map<string, Entry>()
  for (const entry of entries) {
    const key = canonicalEntryJson(entry)
    if (!byKey.has(key)) byKey.set(key, entry)
  }
  return [...byKey.values()]
}

function sortTextOf(entry: Entry, key: string): string {
  const value = entry[key]
  if (value === undefined) return ""
  if (typeof value === "string") return value
  const encoded: unknown = JSON.stringify(value)
  return typeof encoded === "string" ? encoded : ""
}

function compareEntries(left: Entry, right: Entry, fields: readonly string[]): number {
  let compared = compareCodeUnits(left.code, right.code)
  if (compared !== 0) return compared
  for (const field of fields) {
    compared = compareCodeUnits(sortTextOf(left, field), sortTextOf(right, field))
    if (compared !== 0) return compared
  }
  return compareCodeUnits(canonicalEntryJson(left), canonicalEntryJson(right))
}

const REASON_SORT_FIELDS: readonly string[] = [
  "check_id",
  "predicate",
  "obligation_id",
  "criterion",
  "message",
]

const DISCLOSURE_SORT_FIELDS: readonly string[] = [
  "obligation_id",
  "criterion",
  "check_id",
  "message",
]

function isRequestIncompleteCode(code: CheckGateLocalReason): boolean {
  switch (code) {
    case "invalid_authority":
    case "required_checks_require_enforcement":
    case "semantic_authority_requires_enforcement":
    case "observations_require_enforcement":
    case "missing_observations":
    case "incomplete_observations":
    case "enforcement_without_review":
    case "invalid_evidence_request":
    case "invalid_review_request":
      return true
    default:
      return false
  }
}

function isLocalIncompleteReason(code: string): boolean {
  switch (code) {
    case "plan_finding_error":
    case "unknown_applicability":
    case "unknown_required_status":
    case "undeclared_check":
    case "unknown_closure":
    case "missing_relevance":
    case "invalid_plan":
    case "invalid_facts":
    case "invalid_fact":
    case "required_check_missing_fact":
    case "conflicting_facts":
    case "required_check_unknown":
    case "required_check_error":
    case "required_check_not_applicable":
    case "invalid_relevance":
    case "obligation_ineligible":
    case "obligation_unknown":
    case "obligation_unsupported":
    case "relevance_finding_error":
    case "conflicting_predicate_result":
      return true
    default:
      return false
  }
}

/**
 * Evaluate the pure check gate over a resolved check plan, optional execution
 * facts, an optional relevance projection, optional evidence-gate inputs,
 * optional review inputs, separately supplied caller authority and (enforcement
 * only) current observations. Never throws for malformed request structure or
 * local validation, never mutates any input and is deterministic across
 * repeated calls.
 */
export function evaluateCheckGate(request: CheckGateRequest): CheckGateResult
export function evaluateCheckGate(request?: unknown): CheckGateResult
export function evaluateCheckGate(request?: unknown): CheckGateResult {
  const evaluator = new CheckGateEvaluator(request)
  return evaluator.run()
}

class CheckGateEvaluator {
  private readonly request: unknown
  private readonly reasons: Entry[] = []
  private readonly disclosures: Entry[] = []
  private readonly componentDecisions: CheckGateDecision[] = []
  private localDeny = false
  private localIncomplete = false
  private localRequiresApproval = false
  private requestIncomplete = false
  private authority: NormalizedAuthority = defaultAuthority()
  private mode: CheckGateMode = "assessment"

  constructor(request: unknown) {
    this.request = request
  }

  private addLocal(
    code: CheckGateLocalReason,
    fields: Record<string, Primitive> = {},
  ): void {
    this.reasons.push(this.makeEntry(code, fields))
    if (code === "required_check_failed") this.localDeny = true
    else if (isLocalIncompleteReason(code)) this.localIncomplete = true
    else if (code === "approval_required" || code === "semantic_support_requires_approval") {
      this.localRequiresApproval = true
    }
  }

  private addRequestIncomplete(code: CheckGateLocalReason): void {
    this.reasons.push(this.makeEntry(code))
    if (isRequestIncompleteCode(code)) this.requestIncomplete = true
  }

  private makeEntry(
    code: CheckGateLocalReason,
    fields: Record<string, Primitive> = {},
  ): Entry {
    const entry: Entry = { code }
    for (const key of Object.keys(fields)) {
      const value = fields[key]
      if (value !== undefined) entry[key] = value
    }
    return entry
  }

  private addDisclosure(
    code: string,
    fields: Record<string, Primitive> = {},
  ): void {
    const entry: Entry = { code }
    for (const key of Object.keys(fields)) {
      const value = fields[key]
      if (value !== undefined) entry[key] = value
    }
    this.disclosures.push(entry)
  }

  private addDelegatedReasons(entries: readonly unknown[]): void {
    for (const entry of entries) {
      const mapped = mapDelegatedEntry(entry)
      if (mapped !== null) this.reasons.push(mapped)
    }
  }

  private addDelegatedDisclosures(entries: readonly unknown[]): void {
    for (const entry of entries) {
      const mapped = mapDelegatedEntry(entry)
      if (mapped !== null) this.disclosures.push(mapped)
    }
  }

  run(): CheckGateResult {
    if (!isPlainRecord(this.request)) return malformed("malformed_request")
    const root = this.request
    if (!hasOnlyAllowedKeys(root, TOP_LEVEL_KEYS)) return malformed("malformed_request")

    const rawMode = root.mode
    if (rawMode !== undefined && rawMode !== "assessment" && rawMode !== "enforcement") {
      return malformed("invalid_mode")
    }
    this.mode = rawMode === "enforcement" ? "enforcement" : "assessment"

    this.validateAuthority(root)
    this.validateModeSpecific(root)
    this.evaluatePlanComponent(root)
    this.evaluateEvidence(root)
    this.evaluateReview(root)

    let localDecision: CheckGateDecision = "allow"
    if (this.localDeny) localDecision = "deny"
    else if (this.localIncomplete) localDecision = "incomplete"
    else if (this.localRequiresApproval) localDecision = "requires_approval"

    const decisions = [localDecision, ...this.componentDecisions]
    let decision: CheckGateDecision
    if (decisions.includes("deny")) decision = "deny"
    else if (this.requestIncomplete || decisions.includes("incomplete")) decision = "incomplete"
    else if (decisions.includes("requires_approval")) decision = "requires_approval"
    else decision = "allow"

    const reasons = dedupeEntries(this.reasons).sort((left, right) =>
      compareEntries(left, right, REASON_SORT_FIELDS),
    )
    const disclosures = dedupeEntries(this.disclosures).sort((left, right) =>
      compareEntries(left, right, DISCLOSURE_SORT_FIELDS),
    )

    return { decision, reasons, disclosures }
  }

  private validateAuthority(root: UnknownRecord): void {
    const rawAuthority = root.authority
    if (rawAuthority === undefined || rawAuthority === null) {
      this.authority = defaultAuthority()
      return
    }
    const parsed = parseAuthority(rawAuthority)
    if (parsed === null) {
      this.authority = defaultAuthority()
      this.addRequestIncomplete("invalid_authority")
      return
    }
    this.authority = parsed
  }

  private validateModeSpecific(root: UnknownRecord): void {
    if (this.mode === "assessment") {
      if (this.authority.required_checks.length > 0) {
        this.addRequestIncomplete("required_checks_require_enforcement")
      }
      if (this.authority.semantic_authority !== null) {
        this.addRequestIncomplete("semantic_authority_requires_enforcement")
      }
      if (root.observations !== undefined && root.observations !== null) {
        this.addRequestIncomplete("observations_require_enforcement")
      }
      return
    }
    const rawObservations = root.observations
    if (rawObservations === undefined || rawObservations === null) {
      this.addRequestIncomplete("missing_observations")
    } else if (
      !isPlainRecord(rawObservations) ||
      rawObservations.status !== "complete" ||
      !isEmptyArrayOrAbsent(rawObservations.collection_reasons)
    ) {
      this.addRequestIncomplete("incomplete_observations")
    }
    if (root.review === undefined || root.review === null) {
      this.addRequestIncomplete("enforcement_without_review")
    }
  }

  private evaluatePlanComponent(root: UnknownRecord): void {
    const plan = parsePlan(root.plan)
    if (plan === null) {
      this.addLocal("invalid_plan")
      return
    }

    for (const finding of plan.findings) {
      if (finding.level === "error") {
        this.addLocal("plan_finding_error", {
          check_id: finding.check_id,
          message: finding.message,
        })
      } else {
        this.addDisclosure("plan_warning", {
          check_id: finding.check_id,
          message: finding.message,
        })
      }
    }
    for (const id of sortedUnique(plan.unknown_applicability_ids)) {
      this.addLocal("unknown_applicability", { check_id: id })
    }
    for (const id of sortedUnique(plan.unknown_required_status_ids)) {
      this.addLocal("unknown_required_status", { check_id: id })
    }
    for (const id of sortedUnique(plan.undeclared_check_ids)) {
      this.addLocal("undeclared_check", { check_id: id })
    }
    if (!plan.closure_complete) this.addLocal("unknown_closure")

    this.evaluateFacts(plan, root.facts)
    this.evaluateRelevance(plan, root.relevance)
  }

  private evaluateFacts(plan: NormalizedPlan, rawFacts: unknown): void {
    let facts: NormalizedFact[] | null
    if (rawFacts === undefined || rawFacts === null) facts = []
    else if (!Array.isArray(rawFacts)) {
      this.addLocal("invalid_facts")
      facts = null
    } else {
      const parsed = parseFacts(rawFacts)
      if (parsed === null) {
        this.addLocal("invalid_fact")
        facts = null
      } else facts = parsed
    }
    if (facts === null) return

    const applicableSet = new Set(plan.applicable_check_ids)
    const gatedIds = sortedUnique(
      plan.required_check_ids.filter((id) => applicableSet.has(id)),
    )
    for (const id of gatedIds) {
      const matches = facts.filter((fact) => fact.check_id === id)
      if (matches.length === 0) {
        this.addLocal("required_check_missing_fact", { check_id: id })
        continue
      }
      const pairs = new Set(
        matches.map((fact) => JSON.stringify([fact.outcome, fact.fact_digest])),
      )
      if (pairs.size > 1) {
        this.addLocal("conflicting_facts", { check_id: id })
        continue
      }
      if (matches.length > 1) {
        this.addDisclosure("duplicate_fact", { check_id: id })
      }
      const first = matches[0]
      if (first === undefined) {
        this.addLocal("required_check_missing_fact", { check_id: id })
        continue
      }
      switch (first.outcome) {
        case "pass":
          if (
            this.authority.approval_required_check_ids.includes(id) &&
            this.authority.approved !== true
          ) {
            this.addLocal("approval_required", { check_id: id })
          }
          break
        case "fail":
          this.addLocal("required_check_failed", { check_id: id })
          break
        case "unknown":
          this.addLocal("required_check_unknown", { check_id: id })
          break
        case "error":
          this.addLocal("required_check_error", { check_id: id })
          break
        case "not_applicable":
          this.addLocal("required_check_not_applicable", { check_id: id })
          break
        default:
          this.addLocal("required_check_unknown", { check_id: id })
          break
      }
    }
  }

  private evaluateRelevance(plan: NormalizedPlan, rawRelevance: unknown): void {
    if (rawRelevance === undefined || rawRelevance === null) {
      if (plan.obligations_provided) this.addLocal("missing_relevance")
      return
    }
    const relevance = parseRelevance(rawRelevance)
    if (relevance === null) {
      this.addLocal("invalid_relevance")
      return
    }

    const semanticAndMixed = sortedUnique([...relevance.semantic, ...relevance.mixed])
    for (const id of semanticAndMixed) {
      this.addDisclosure("obligation_semantic_support", {
        obligation_id: id,
        label: "semantic support, not deterministic proof",
      })
      if (this.authority.approved !== true) {
        this.addLocal("semantic_support_requires_approval", { obligation_id: id })
      }
    }
    for (const id of relevance.ineligible) {
      this.addLocal("obligation_ineligible", { obligation_id: id })
    }
    for (const id of relevance.unknown) {
      this.addLocal("obligation_unknown", { obligation_id: id })
    }
    for (const id of relevance.unsupported) {
      this.addLocal("obligation_unsupported", { obligation_id: id })
    }
    const allObligationListsEmpty =
      relevance.deterministic.length === 0 &&
      relevance.semantic.length === 0 &&
      relevance.mixed.length === 0 &&
      relevance.unsupported.length === 0 &&
      relevance.ineligible.length === 0 &&
      relevance.unknown.length === 0
    if (plan.obligations_provided && allObligationListsEmpty) {
      this.addLocal("missing_relevance")
    }
    for (const finding of relevance.findings) {
      if (finding.level === "error") {
        this.addLocal("relevance_finding_error", {
          obligation_id: finding.obligation_id,
          predicate: finding.predicate,
          message: finding.message,
        })
      }
    }
    for (const id of relevance.conflicting_predicates) {
      this.addLocal("conflicting_predicate_result", { predicate: id })
    }
  }

  private evaluateEvidence(root: UnknownRecord): void {
    const rawEvidence = root.evidence
    if (rawEvidence === undefined || rawEvidence === null) return
    const evidence = parseEvidence(rawEvidence)
    if (evidence === null) {
      this.addRequestIncomplete("invalid_evidence_request")
      return
    }
    const result = evaluateGate({
      receipts: evidence.receipts,
      requiredPredicates: evidence.required_predicates,
      trustedProducers: this.authority.trusted_producers,
      subject: evidence.subject,
      policyDigest: evidence.policy_digest ?? null,
      inputs: normalizeEvidenceInputs(evidence.inputs),
      approvalRequired: evidence.approval_required,
      approved: this.authority.approved === true,
    })
    this.componentDecisions.push(result.decision)
    this.addDelegatedReasons(result.reasons)
  }

  private evaluateReview(root: UnknownRecord): void {
    const rawReview = root.review
    if (rawReview === undefined || rawReview === null) return
    const review = parseReviewRequest(rawReview)
    if (review === null) {
      this.addRequestIncomplete("invalid_review_request")
      return
    }
    if (this.mode === "assessment") {
      const result = evaluateReviewGate({
        packet: review.packet,
        findings: review.findings,
        verdict: review.verdict,
        trustedProducers: this.authority.trusted_producers,
        authorizedExceptions: this.authority.authorized_exceptions,
        now: this.authority.now,
      })
      this.componentDecisions.push(result.decision)
      this.addDelegatedReasons(result.reasons)
      this.addDelegatedDisclosures(result.disclosures)
      return
    }
    const result = evaluateEnforcedReviewBoundary({
      packet: review.packet,
      findings: review.findings,
      verdict: review.verdict,
      observations: root.observations ?? null,
      authority: {
        ...(this.authority.semantic_authority ?? {}),
        trustedProducers: [...this.authority.trusted_producers],
        authorizedExceptions: [...this.authority.authorized_exceptions],
        requiredChecks: [...this.authority.required_checks],
        now: this.authority.now,
      },
    })
    this.componentDecisions.push(result.decision)
    this.addDelegatedReasons(result.reasons)
    this.addDelegatedDisclosures(result.disclosures)
  }
}

function malformed(code: CheckGateLocalReason): CheckGateResult {
  return {
    decision: "incomplete",
    reasons: [{ code }],
    disclosures: [],
  }
}
