// review-gate.ts — pure review artifacts, assessment gate and explicit
// enforced review boundary (SPEC-0126 / SPEC-0173, extracted by SPEC-0201).
//
// Strict TypeScript and effect-free apart from deterministic node:crypto
// hashing of caller-supplied data. No filesystem, child-process, network,
// wall-clock, randomness, model or skill access. Assessment decisions and
// enforced-boundary decisions are assessments over explicit inputs; caller
// authority (trusted producers, authorized exceptions, required checks, valid
// time) is supplied separately from packet/fixture claims and stored or
// self-declared receipts never uplift trust. The legacy .mjs path stays a thin
// compatibility re-export with the same runtime values and behavior.

import { createHash } from "node:crypto"
import {
  EVIDENCE_BASES,
  PROTECTED_HANDOVER_PROVENANCE,
  canonical,
  textListIncludes,
} from "./contract.ts"
import {
  classifyReceiptProvenance,
  evaluateGate,
  isProtectedReceiptHandover,
  readReceiptHandover,
  validateReceipt,
} from "./eligibility.ts"
import type { EvidenceBasis, ProvenanceLevel } from "./contract.ts"
import type { ReceiptHandoverView } from "./eligibility.ts"

export const SCHEMA_VERSION = "1.0.0"

export type Severity = "blocking" | "should-fix" | "nit"
export const SEVERITIES: ReadonlyArray<Severity> = Object.freeze([
  "blocking",
  "should-fix",
  "nit",
])

export type VerdictState = "APPROVE" | "REJECT" | "withheld"
export const VERDICT_STATES: ReadonlyArray<VerdictState> = Object.freeze([
  "APPROVE",
  "REJECT",
  "withheld",
])

export type CoverageStatus = "satisfied" | "violated" | "unknown"
export const COVERAGE_STATUSES: ReadonlyArray<CoverageStatus> = Object.freeze([
  "satisfied",
  "violated",
  "unknown",
])

// Strict TypeScript artifact types mirroring the published 1.0.0 JSON Schema
// contracts in contracts/review/review-*.schema.json. Type-only exports:
// erased at runtime, with no new runtime export key or behavior. Structural
// shape only; cross-field semantics (positional AC ids, unique ids, digest
// matching and bindings, timestamp parseability) stay in the validators, and
// trust, authority and gate decisions stay in caller context/gate policy.
export type ReviewSubject = {
  base: string
  head: string
  working_tree_digest: string
  reviewed_subject_digest: string
}

export type ReviewCriterion = {
  id: string
  text_digest: string
}

export type ReviewSpec = {
  id: string
  digest: string
  scope: string[]
  criteria: ReviewCriterion[]
}

export type ReviewDiff = {
  files: string[]
}

export type ReviewCheck = {
  id: string
  required: boolean
  approval?: boolean
  accepted_bases?: EvidenceBasis[]
}

export type ReviewException = {
  predicate: string
  subject_digest: string
  spec_digest: string
  scope: string[]
  reason: string
  authorized_by: string
  expires_at?: string | null
}

export type ReviewEmbeddedEvidence = Record<string, unknown>

export type ReviewPacket = {
  schema_version: typeof SCHEMA_VERSION
  id: string
  created_at: string
  subject: ReviewSubject
  spec: ReviewSpec
  policy_digest: string
  diff: ReviewDiff
  checks: ReviewCheck[]
  evidence: ReviewEmbeddedEvidence[]
  exceptions: ReviewException[]
}

export type ReviewFinding = {
  id: string
  severity: Severity
  criterion_refs?: string[]
  rule_ref?: string
  file: string
  line: number
  evidence_refs: string[]
  expected: string
  observed: string
  action: string
}

export type ReviewCriteriaCoverage = {
  id: string
  status: CoverageStatus
  finding_ids?: string[]
  evidence_refs?: string[]
}

export type ReviewFindings = {
  schema_version: typeof SCHEMA_VERSION
  packet_digest: string
  findings: ReviewFinding[]
  criteria_coverage: ReviewCriteriaCoverage[]
  findings_digest: string
}

export type ReviewVerdict = {
  schema_version: typeof SCHEMA_VERSION
  packet_digest: string
  findings_digest: string
  semantic: VerdictState
  rationale?: string | null
}

const DIGEST = /^sha256:[a-f0-9]{64}$/
const AC_ID = /^AC-[1-9]\d*$/

const PACKET_KEYS = [
  "schema_version", "id", "created_at", "subject", "spec", "policy_digest",
  "diff", "checks", "evidence", "exceptions",
]
const SUBJECT_KEYS = ["base", "head", "working_tree_digest", "reviewed_subject_digest"]
const SPEC_KEYS = ["id", "digest", "scope", "criteria"]
const CRITERION_KEYS = ["id", "text_digest"]
const CHECK_KEYS = ["id", "required", "approval", "accepted_bases"]
const EXCEPTION_KEYS = ["predicate", "subject_digest", "spec_digest", "scope", "reason", "authorized_by", "expires_at"]
const FINDINGS_KEYS = ["schema_version", "packet_digest", "findings", "criteria_coverage", "findings_digest"]
const FINDING_KEYS = ["id", "severity", "criterion_refs", "rule_ref", "file", "line", "evidence_refs", "expected", "observed", "action"]
const COVERAGE_KEYS = ["id", "status", "finding_ids", "evidence_refs"]
const VERDICT_KEYS = ["schema_version", "packet_digest", "findings_digest", "semantic", "rationale"]

const REVIEW_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/

export type ReviewValidationError = {
  code: string
  field: string
  message: string
}

// Explicit discriminated validation state: valid results carry no errors;
// invalid results carry named code/field/message errors and never silently
// downgrade to an empty "ok".
export type ReviewValidationResult =
  | { ok: true; errors: [] }
  | { ok: false; errors: ReviewValidationError[] }

export type ReviewGateDecision = "allow" | "deny" | "incomplete" | "requires_approval"

export type ReviewGateReason = { code: string } & Record<string, unknown>
export type ReviewGateDisclosure = { code: string } & Record<string, unknown>

export type ReviewGateResult = {
  decision: ReviewGateDecision
  reasons: ReviewGateReason[]
  disclosures: ReviewGateDisclosure[]
}

// Explicit support distinction preserved by enforced coverage: deterministic
// observed support, caller semantic judgment (never deterministic proof),
// mixed support, and unknown/unresolved support.
export type CoverageSupportState = "deterministic" | "semantic" | "mixed" | "unknown"

export type ReviewOutcomeState = "pass" | "fail" | "unknown" | "error" | "not_applicable"

export type ReceiptProvenanceState = ProvenanceLevel

// Explicit observation state for the enforced boundary: only fresh current
// observations plus protected caller-controlled handover are "current-observed";
// missing, malformed or forged inputs are never promoted to observed.
export type ObservedBoundaryState =
  | { readonly kind: "current-observed"; readonly handover: "protected" }
  | { readonly kind: "unknown"; readonly field: string }
  | { readonly kind: "forged"; readonly field: "receiptHandover" }
  | { readonly kind: "incomplete"; readonly field: string; readonly reason: string }

// Explicit exception states in the enforced boundary. A matching authorized
// exception only yields requires_approval; it never yields allow by itself.
export type EnforcedExceptionState =
  | "authorized"
  | "unauthorized"
  | "mismatched"
  | "expired"
  | "expiry_unchecked"

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function nonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.length > 0
}

function isDigest(value: unknown): value is string {
  return typeof value === "string" && DIGEST.test(value)
}

function isTimestamp(value: unknown): boolean {
  return typeof value === "string" && !Number.isNaN(Date.parse(value))
}

export function isValidReviewTimestamp(value: unknown): boolean {
  return typeof value === "string" && REVIEW_TIMESTAMP.test(value) && !Number.isNaN(Date.parse(value))
}

function add(errors: ReviewValidationError[], code: string, field: string, message: string): void {
  errors.push({ code, field, message })
}

function unknownKeys(
  errors: ReviewValidationError[],
  object: Record<string, unknown>,
  allowed: ReadonlyArray<string>,
  prefix = "",
): void {
  for (const key of Object.keys(object)) {
    if (!textListIncludes(allowed, key)) {
      add(errors, "unknown_field", `${prefix}${key}`, `unknown field ${prefix}${key}`)
    }
  }
}

function updateHashData(hash: ReturnType<typeof createHash>, data: unknown): void {
  const update: unknown = Reflect.get(hash, "update")
  if (typeof update !== "function") {
    throw new TypeError("hash update is not callable")
  }
  // Pass the canonical value through unchanged so non-serializable top-level
  // inputs (function/symbol) keep the native Node ERR_INVALID_ARG_TYPE shape.
  Reflect.apply(update, hash, [data])
}

export function digestOf(value: unknown): string {
  const hash = createHash("sha256")
  updateHashData(hash, canonical(value))
  return `sha256:${hash.digest("hex")}`
}

export function packetDigest(packet: unknown): string {
  return digestOf(packet)
}

export function findingsDigest(artifact: unknown): string | null {
  if (!isObject(artifact)) return null
  const copy: Record<string, unknown> = { ...artifact }
  delete copy.findings_digest
  return digestOf(copy)
}

export function verdictDigest(verdict: unknown): string {
  return digestOf(verdict)
}

function validationResult(errors: ReviewValidationError[]): ReviewValidationResult {
  return errors.length === 0 ? { ok: true, errors: [] } : { ok: false, errors }
}

export function validatePacket(packet: unknown): ReviewValidationResult {
  const errors: ReviewValidationError[] = []
  if (!isObject(packet)) {
    add(errors, "malformed_packet", "packet", "packet must be an object")
    return validationResult(errors)
  }
  unknownKeys(errors, packet, PACKET_KEYS)
  if (packet.schema_version !== SCHEMA_VERSION) add(errors, "unsupported_schema_version", "schema_version", `schema_version must be ${SCHEMA_VERSION}`)
  if (!nonEmpty(packet.id)) add(errors, "malformed_packet", "id", "id must be non-empty")
  if (!isTimestamp(packet.created_at)) add(errors, "malformed_packet", "created_at", "created_at must be a parseable timestamp")

  const subject = packet.subject
  if (!isObject(subject)) add(errors, "malformed_subject", "subject", "subject must be an object")
  else {
    unknownKeys(errors, subject, SUBJECT_KEYS, "subject.")
    if (!nonEmpty(subject.base)) add(errors, "malformed_subject", "subject.base", "subject.base must be non-empty")
    if (!nonEmpty(subject.head)) add(errors, "malformed_subject", "subject.head", "subject.head must be non-empty")
    if (!isDigest(subject.working_tree_digest)) add(errors, "malformed_subject", "subject.working_tree_digest", "working_tree_digest must be sha256")
    if (!isDigest(subject.reviewed_subject_digest)) add(errors, "malformed_subject", "subject.reviewed_subject_digest", "reviewed_subject_digest must be sha256")
  }

  const spec = packet.spec
  if (!isObject(spec)) add(errors, "malformed_spec", "spec", "spec must be an object")
  else {
    unknownKeys(errors, spec, SPEC_KEYS, "spec.")
    if (!nonEmpty(spec.id)) add(errors, "malformed_spec", "spec.id", "spec.id must be non-empty")
    if (!isDigest(spec.digest)) add(errors, "malformed_spec", "spec.digest", "spec.digest must be sha256")
    if (!Array.isArray(spec.scope) || spec.scope.length === 0 || spec.scope.some((item) => !nonEmpty(item))) {
      add(errors, "malformed_spec", "spec.scope", "spec.scope must be a non-empty array of paths")
    }
    if (!Array.isArray(spec.criteria) || spec.criteria.length === 0) {
      add(errors, "malformed_spec", "spec.criteria", "spec.criteria must be a non-empty array")
    } else {
      spec.criteria.forEach((criterion, index) => {
        if (!isObject(criterion)) {
          add(errors, "malformed_criterion", `spec.criteria[${index}]`, "criterion must be an object")
          return
        }
        unknownKeys(errors, criterion, CRITERION_KEYS, `spec.criteria[${index}].`)
        if (!nonEmpty(criterion.id) || !AC_ID.test(criterion.id)) {
          add(errors, "malformed_criterion", `spec.criteria[${index}].id`, "criterion id must look like AC-1")
        } else if (criterion.id !== `AC-${index + 1}`) {
          add(errors, "malformed_criterion", `spec.criteria[${index}].id`, "criteria must be positional AC-1..AC-n in order")
        }
        if (!isDigest(criterion.text_digest)) add(errors, "malformed_criterion", `spec.criteria[${index}].text_digest`, "text_digest must be sha256")
      })
    }
  }
  if (!isDigest(packet.policy_digest)) add(errors, "malformed_policy_digest", "policy_digest", "policy_digest must be sha256")

  const diff = packet.diff
  if (!isObject(diff)) add(errors, "malformed_diff", "diff", "diff must be an object")
  else {
    unknownKeys(errors, diff, ["files"], "diff.")
    if (!Array.isArray(diff.files) || diff.files.some((file) => !nonEmpty(file))) {
      add(errors, "malformed_diff", "diff.files", "diff.files must be an array of non-empty paths")
    }
  }

  if (!Array.isArray(packet.checks)) add(errors, "malformed_checks", "checks", "checks must be an array")
  else {
    const seen = new Set<unknown>()
    packet.checks.forEach((check, index) => {
      if (!isObject(check)) {
        add(errors, "malformed_checks", `checks[${index}]`, "check must be an object")
        return
      }
      unknownKeys(errors, check, CHECK_KEYS, `checks[${index}].`)
      if (!nonEmpty(check.id)) add(errors, "malformed_checks", `checks[${index}].id`, "check id must be non-empty")
      else if (seen.has(check.id)) add(errors, "duplicate_check", `checks[${index}].id`, `duplicate check id ${check.id}`)
      else seen.add(check.id)
      if (typeof check.required !== "boolean") add(errors, "malformed_checks", `checks[${index}].required`, "required must be boolean")
      if (check.approval !== undefined && typeof check.approval !== "boolean") add(errors, "malformed_checks", `checks[${index}].approval`, "approval must be boolean")
      if (check.accepted_bases !== undefined) {
        if (!Array.isArray(check.accepted_bases) || check.accepted_bases.length === 0 || check.accepted_bases.some((basis) => !textListIncludes(EVIDENCE_BASES, basis))) {
          add(errors, "malformed_checks", `checks[${index}].accepted_bases`, `accepted_bases must be drawn from ${EVIDENCE_BASES.join(", ")}`)
        }
      }
    })
  }

  if (!Array.isArray(packet.evidence)) add(errors, "malformed_evidence", "evidence", "evidence must be an array")
  else {
    packet.evidence.forEach((receipt, index) => {
      if (!isObject(receipt)) add(errors, "malformed_evidence", `evidence[${index}]`, "embedded receipt must be an object")
    })
  }

  if (!Array.isArray(packet.exceptions)) add(errors, "malformed_exceptions", "exceptions", "exceptions must be an array")
  else {
    packet.exceptions.forEach((exception, index) => {
      if (!isObject(exception)) {
        add(errors, "malformed_exception", `exceptions[${index}]`, "exception must be an object")
        return
      }
      unknownKeys(errors, exception, EXCEPTION_KEYS, `exceptions[${index}].`)
      if (!nonEmpty(exception.predicate)) add(errors, "malformed_exception", `exceptions[${index}].predicate`, "predicate must be non-empty")
      if (!isDigest(exception.subject_digest)) add(errors, "malformed_exception", `exceptions[${index}].subject_digest`, "subject_digest must be sha256")
      if (!isDigest(exception.spec_digest)) add(errors, "malformed_exception", `exceptions[${index}].spec_digest`, "spec_digest must be sha256")
      if (!Array.isArray(exception.scope) || exception.scope.length === 0 || exception.scope.some((item) => !nonEmpty(item))) {
        add(errors, "malformed_exception", `exceptions[${index}].scope`, "scope must be a non-empty array of paths")
      }
      if (!nonEmpty(exception.reason)) add(errors, "malformed_exception", `exceptions[${index}].reason`, "reason must be non-empty")
      if (!nonEmpty(exception.authorized_by)) add(errors, "malformed_exception", `exceptions[${index}].authorized_by`, "authorized_by must be non-empty")
      if (exception.expires_at !== undefined && exception.expires_at !== null && !isTimestamp(exception.expires_at)) {
        add(errors, "malformed_exception", `exceptions[${index}].expires_at`, "expires_at must be a parseable timestamp")
      }
    })
  }
  return validationResult(errors)
}

export function validateFindings(
  findings: unknown,
  { packet = null }: { packet?: unknown } = {},
): ReviewValidationResult {
  const errors: ReviewValidationError[] = []
  if (!isObject(findings)) {
    add(errors, "malformed_findings", "findings", "findings must be an object")
    return validationResult(errors)
  }
  unknownKeys(errors, findings, FINDINGS_KEYS)
  if (findings.schema_version !== SCHEMA_VERSION) add(errors, "unsupported_schema_version", "schema_version", `schema_version must be ${SCHEMA_VERSION}`)
  if (!isDigest(findings.packet_digest)) add(errors, "malformed_findings", "packet_digest", "packet_digest must be sha256")
  if (!isDigest(findings.findings_digest)) add(errors, "malformed_findings", "findings_digest", "findings_digest must be sha256")

  if (!Array.isArray(findings.findings)) add(errors, "malformed_findings", "findings", "findings must be an array")
  else {
    const ids = new Set<unknown>()
    findings.findings.forEach((finding, index) => {
      if (!isObject(finding)) {
        add(errors, "malformed_findings", `findings[${index}]`, "finding must be an object")
        return
      }
      unknownKeys(errors, finding, FINDING_KEYS, `findings[${index}].`)
      if (!nonEmpty(finding.id)) add(errors, "malformed_findings", `findings[${index}].id`, "finding id must be non-empty")
      else if (ids.has(finding.id)) add(errors, "duplicate_finding", `findings[${index}].id`, `duplicate finding id ${finding.id}`)
      else ids.add(finding.id)
      if (!textListIncludes(SEVERITIES, finding.severity)) add(errors, "invalid_severity", `findings[${index}].severity`, `severity must be one of ${SEVERITIES.join(", ")}`)
      const hasCriterion = Array.isArray(finding.criterion_refs) && finding.criterion_refs.length > 0
      if (finding.criterion_refs !== undefined && (!Array.isArray(finding.criterion_refs) || finding.criterion_refs.some((ref) => !nonEmpty(ref)))) {
        add(errors, "malformed_findings", `findings[${index}].criterion_refs`, "criterion_refs must be an array of ids")
      }
      if (finding.rule_ref !== undefined && !nonEmpty(finding.rule_ref)) add(errors, "malformed_findings", `findings[${index}].rule_ref`, "rule_ref must be non-empty")
      if (!hasCriterion && !nonEmpty(finding.rule_ref)) add(errors, "malformed_findings", `findings[${index}]`, "finding needs a criterion_ref or rule_ref")
      if (!nonEmpty(finding.file)) add(errors, "malformed_findings", `findings[${index}].file`, "file must be non-empty")
      if (typeof finding.line !== "number" || !Number.isInteger(finding.line) || finding.line < 1) add(errors, "malformed_findings", `findings[${index}].line`, "line must be a positive integer")
      if (!Array.isArray(finding.evidence_refs) || finding.evidence_refs.length === 0 || finding.evidence_refs.some((ref) => !nonEmpty(ref))) {
        add(errors, "malformed_findings", `findings[${index}].evidence_refs`, "evidence_refs must be a non-empty array")
      }
      for (const field of ["expected", "observed", "action"]) {
        if (!nonEmpty(finding[field])) add(errors, "malformed_findings", `findings[${index}].${field}`, `${field} must be non-empty`)
      }
    })
  }

  if (!Array.isArray(findings.criteria_coverage)) add(errors, "malformed_findings", "criteria_coverage", "criteria_coverage must be an array")
  else {
    const ids = new Set<unknown>()
    findings.criteria_coverage.forEach((entry, index) => {
      if (!isObject(entry)) {
        add(errors, "malformed_coverage", `criteria_coverage[${index}]`, "coverage entry must be an object")
        return
      }
      unknownKeys(errors, entry, COVERAGE_KEYS, `criteria_coverage[${index}].`)
      if (!nonEmpty(entry.id)) add(errors, "malformed_coverage", `criteria_coverage[${index}].id`, "id must be non-empty")
      else if (ids.has(entry.id)) add(errors, "duplicate_criterion", `criteria_coverage[${index}].id`, `duplicate coverage id ${entry.id}`)
      else ids.add(entry.id)
      if (!textListIncludes(COVERAGE_STATUSES, entry.status)) add(errors, "invalid_coverage_status", `criteria_coverage[${index}].status`, `status must be one of ${COVERAGE_STATUSES.join(", ")}`)
      if (entry.finding_ids !== undefined && (!Array.isArray(entry.finding_ids) || entry.finding_ids.some((id) => !nonEmpty(id)))) {
        add(errors, "malformed_coverage", `criteria_coverage[${index}].finding_ids`, "finding_ids must be an array of ids")
      }
      if (entry.evidence_refs !== undefined && (!Array.isArray(entry.evidence_refs) || entry.evidence_refs.some((ref) => !nonEmpty(ref)))) {
        add(errors, "malformed_coverage", `criteria_coverage[${index}].evidence_refs`, "evidence_refs must be an array of refs")
      }
    })
  }
  if (errors.length === 0 && findings.findings_digest !== findingsDigest(findings)) {
    add(errors, "findings_digest_mismatch", "findings_digest", "findings_digest does not match the canonical findings artifact")
  }
  if (packet && isObject(packet) && findings.packet_digest !== packetDigest(packet)) {
    add(errors, "findings_packet_mismatch", "packet_digest", "findings reference a different packet digest")
  }
  return validationResult(errors)
}

export function validateVerdict(
  verdict: unknown,
  { packet = null, findings = null }: { packet?: unknown; findings?: unknown } = {},
): ReviewValidationResult {
  const errors: ReviewValidationError[] = []
  if (!isObject(verdict)) {
    add(errors, "malformed_verdict", "verdict", "verdict must be an object")
    return validationResult(errors)
  }
  unknownKeys(errors, verdict, VERDICT_KEYS)
  if (verdict.schema_version !== SCHEMA_VERSION) add(errors, "unsupported_schema_version", "schema_version", `schema_version must be ${SCHEMA_VERSION}`)
  if (!isDigest(verdict.packet_digest)) add(errors, "malformed_verdict", "packet_digest", "packet_digest must be sha256")
  if (!isDigest(verdict.findings_digest)) add(errors, "malformed_verdict", "findings_digest", "findings_digest must be sha256")
  if (!textListIncludes(VERDICT_STATES, verdict.semantic)) add(errors, "invalid_semantic_verdict", "semantic", `semantic must be one of ${VERDICT_STATES.join(", ")}`)
  if (verdict.rationale !== undefined && verdict.rationale !== null && typeof verdict.rationale !== "string") {
    add(errors, "malformed_verdict", "rationale", "rationale must be a string or null")
  }
  if (packet && isObject(packet) && verdict.packet_digest !== packetDigest(packet)) {
    add(errors, "verdict_packet_mismatch", "packet_digest", "verdict references a different packet digest")
  }
  if (findings && isObject(findings) && verdict.findings_digest !== findingsDigest(findings)) {
    add(errors, "verdict_findings_mismatch", "findings_digest", "verdict references a different findings digest")
  }
  return validationResult(errors)
}

function pathAllowed(scope: ReadonlyArray<unknown>, file: unknown): boolean {
  return scope.some((entry) => {
    if (typeof entry !== "string") return false
    return entry.endsWith("/")
      ? typeof file === "string" && file.startsWith(entry) && file !== entry
      : file === entry
  })
}

function isGateReason(value: unknown): value is ReviewGateReason {
  return isObject(value) && typeof value.code === "string"
}

function isGateDisclosure(value: unknown): value is ReviewGateDisclosure {
  return isObject(value) && typeof value.code === "string"
}

function pushReason(list: ReviewGateReason[], reason: unknown): void {
  if (!isGateReason(reason)) return
  if (!list.some((existing) => canonical(existing) === canonical(reason))) {
    list.push(reason)
  }
}

function pushDisclosure(list: ReviewGateDisclosure[], disclosure: unknown): void {
  if (!isGateDisclosure(disclosure)) return
  if (!list.some((existing) => canonical(existing) === canonical(disclosure))) {
    list.push(disclosure)
  }
}

function parseTime(value: unknown): number {
  return Date.parse(typeof value === "string" ? value : String(value))
}

function exceptionExpiryState(expiresAt: unknown, now: unknown): EnforcedExceptionState {
  if (expiresAt === undefined || expiresAt === null) return "authorized"
  if (now === null || now === undefined) return "expiry_unchecked"
  if (parseTime(expiresAt) <= parseTime(now)) return "expired"
  return "authorized"
}

function receiptProvenanceState(level: ProvenanceLevel): ReceiptProvenanceState {
  return level
}

function reviewOutcomeFor(
  predicates: Record<string, ReviewOutcomeState | undefined>,
  id: string,
): ReviewOutcomeState | undefined {
  return predicates[id]
}

function coverageSupportState(
  deterministic: number,
  semantic: number,
): Exclude<CoverageSupportState, "unknown"> {
  return deterministic > 0 && semantic > 0 ? "mixed" : semantic > 0 ? "semantic" : "deterministic"
}

function observeProtectedHandover(handoverRaw: unknown): {
  state: ObservedBoundaryState
  info: ReceiptHandoverView | null
} {
  if (handoverRaw === null) {
    return { state: { kind: "unknown", field: "receiptHandover" }, info: null }
  }
  if (!isProtectedReceiptHandover(handoverRaw)) {
    return { state: { kind: "forged", field: "receiptHandover" }, info: null }
  }
  const info = readReceiptHandover(handoverRaw)
  if (info === null) {
    return { state: { kind: "forged", field: "receiptHandover" }, info: null }
  }
  if (!textListIncludes(PROTECTED_HANDOVER_PROVENANCE, info.provenance)) {
    return {
      state: {
        kind: "incomplete",
        field: "receiptHandover.provenance",
        reason: "receipt handover provenance is not observed or independently_verified",
      },
      info,
    }
  }
  return { state: { kind: "current-observed", handover: "protected" }, info }
}

function recordsOf(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.filter(isObject) : []
}

export type ReviewGateOptions = {
  packet?: unknown
  findings?: unknown
  verdict?: unknown
  trustedProducers?: unknown
  authorizedExceptions?: unknown
  now?: unknown
}

export function evaluateReviewGate({
  packet,
  findings,
  verdict,
  trustedProducers = [],
  authorizedExceptions = [],
  now = null,
}: ReviewGateOptions = {}): ReviewGateResult {
  const denyReasons: ReviewGateReason[] = []
  const incompleteReasons: ReviewGateReason[] = []
  const disclosures: ReviewGateDisclosure[] = []

  const packetCheck = validatePacket(packet)
  const findingsCheck = validateFindings(findings, { packet: packetCheck.ok ? packet : null })
  const verdictCheck = validateVerdict(verdict, {
    packet: packetCheck.ok ? packet : null,
    findings: findingsCheck.ok ? findings : null,
  })
  if (!packetCheck.ok || !findingsCheck.ok || !verdictCheck.ok) {
    if (!packetCheck.ok) {
      pushReason(denyReasons, { code: "invalid_packet", field: "packet", message: "packet failed validation" })
      for (const error of packetCheck.errors) pushReason(denyReasons, { ...error, source: "packet" })
    }
    if (!findingsCheck.ok) {
      pushReason(denyReasons, { code: "invalid_findings", field: "findings", message: "findings failed validation" })
      for (const error of findingsCheck.errors) pushReason(denyReasons, { ...error, source: "findings" })
    }
    if (!verdictCheck.ok) {
      pushReason(denyReasons, { code: "invalid_verdict", field: "verdict", message: "verdict failed validation" })
      for (const error of verdictCheck.errors) pushReason(denyReasons, { ...error, source: "verdict" })
    }
    return { decision: "deny", reasons: [...denyReasons, ...incompleteReasons], disclosures }
  }

  const packetRecord = isObject(packet) ? packet : {}
  const findingsRecord = isObject(findings) ? findings : {}
  const verdictRecord = isObject(verdict) ? verdict : {}
  const packetSubject = isObject(packetRecord.subject) ? packetRecord.subject : {}
  const packetSpec = isObject(packetRecord.spec) ? packetRecord.spec : {}
  const packetDiff = isObject(packetRecord.diff) ? packetRecord.diff : {}
  const packetChecks = recordsOf(packetRecord.checks)
  const packetEvidence = Array.isArray(packetRecord.evidence) ? packetRecord.evidence : []
  const packetExceptions = recordsOf(packetRecord.exceptions)

  const packetHash = packetDigest(packetRecord)
  const findingsHash = findingsDigest(findingsRecord)
  if (findingsRecord.packet_digest !== packetHash) {
    pushReason(denyReasons, { code: "verdict_contradicts_packet", field: "findings.packet_digest", message: "findings are detached from packet" })
  }
  if (verdictRecord.packet_digest !== packetHash) {
    pushReason(denyReasons, { code: "verdict_packet_mismatch", field: "verdict.packet_digest", message: "verdict references a different packet" })
  }
  if (verdictRecord.findings_digest !== findingsHash) {
    pushReason(denyReasons, { code: "verdict_findings_mismatch", field: "verdict.findings_digest", message: "verdict references different findings" })
  }

  const trusted = new Set(Array.isArray(trustedProducers) ? trustedProducers : [])
  const contextSubject =
    typeof packetSubject.reviewed_subject_digest === "string"
      ? packetSubject.reviewed_subject_digest
      : null
  const context = {
    trustedProducers: trusted,
    subject: contextSubject,
    policyDigest: packetRecord.policy_digest,
  }
  const validReceipts: Record<string, unknown>[] = []
  for (const receipt of packetEvidence) {
    const check = validateReceipt(receipt, context)
    if (check.ok) {
      const receiptRecord = isObject(receipt) ? receipt : {}
      validReceipts.push(receiptRecord)
      pushDisclosure(disclosures, {
        code: "evidence_basis",
        receipt: receiptRecord.id,
        basis: receiptRecord.evidence_basis,
      })
    } else {
      for (const error of check.errors) {
        pushReason(denyReasons, {
          ...error,
          receipt: isObject(receipt) ? receipt.id ?? null : null,
          source: "evidence",
        })
      }
    }
  }

  const evidence = evaluateGate({
    receipts: packetEvidence,
    requiredPredicates: [],
    trustedProducers: trusted,
    subject: context.subject,
    policyDigest: context.policyDigest,
  })
  let evidenceBlocked = validReceipts.length !== packetEvidence.length
  for (const reason of evidence.reasons) {
    if (reason.code === "invalid_evidence") continue
    pushReason(denyReasons, { ...reason })
    if (reason.code === "duplicate_predicate" || reason.code === "conflicting_predicate") evidenceBlocked = true
  }

  const predicates: Record<string, ReviewOutcomeState | undefined> = isObject(evidence.predicates)
    ? evidence.predicates
    : {}
  const basisByPredicate = new Map<string, unknown>()
  for (const receipt of validReceipts) {
    for (const result of recordsOf(receipt.results)) {
      if (nonEmpty(result.id) && !basisByPredicate.has(result.id)) {
        basisByPredicate.set(result.id, receipt.evidence_basis)
      }
    }
  }

  const requiredChecks = new Map(
    packetChecks
      .filter((check) => check.required)
      .map((check) => [nonEmpty(check.id) ? check.id : String(check.id ?? ""), check]),
  )
  const authorizedSet = Array.isArray(authorizedExceptions) ? authorizedExceptions : []
  const waivedPredicates = new Set<string>()
  let approvalNeeded = false

  for (const claimed of packetExceptions) {
    const predicate = nonEmpty(claimed.predicate) ? claimed.predicate : null
    const claimedScope = Array.isArray(claimed.scope) ? claimed.scope : []
    const matchesPacket =
      predicate !== null &&
      requiredChecks.has(predicate) &&
      claimed.subject_digest === packetSubject.reviewed_subject_digest &&
      claimed.spec_digest === packetSpec.digest &&
      claimedScope.every((entry) => pathAllowed(Array.isArray(packetSpec.scope) ? packetSpec.scope : [], entry))
    if (!matchesPacket) {
      pushReason(denyReasons, {
        code: "mismatched_exception",
        predicate: claimed.predicate,
        message: "exception does not match the current required predicate/subject/spec/scope",
      })
      continue
    }
    const authorized = authorizedSet.some((candidate) => canonical(candidate) === canonical(claimed))
    if (!authorized) {
      pushReason(denyReasons, {
        code: "unauthorized_exception",
        predicate: claimed.predicate,
        message: "exception is not in the caller-supplied authorized set",
      })
      continue
    }
    if (claimed.expires_at !== undefined && claimed.expires_at !== null) {
      const expiryState = exceptionExpiryState(claimed.expires_at, now)
      if (expiryState === "expiry_unchecked") {
        pushDisclosure(disclosures, {
          code: "exception_expiry_unchecked",
          predicate: claimed.predicate,
        })
      } else if (expiryState === "expired") {
        pushReason(denyReasons, {
          code: "exception_expired",
          predicate: claimed.predicate,
          message: "exception is expired at the supplied time",
        })
        continue
      }
    }
    if (predicate !== null) waivedPredicates.add(predicate)
    approvalNeeded = true
  }

  if (!evidenceBlocked) {
    for (const check of packetChecks) {
      const checkId = nonEmpty(check.id) ? check.id : String(check.id ?? "")
      const outcome = reviewOutcomeFor(predicates, checkId)
      const basis = basisByPredicate.get(checkId)
      const acceptedBases = Array.isArray(check.accepted_bases) ? check.accepted_bases : null
      if (acceptedBases && outcome !== undefined && !acceptedBases.includes(basis)) {
        if (check.required) {
          pushReason(incompleteReasons, {
            code: "evidence_basis_not_accepted",
            predicate: checkId,
            basis,
          })
        } else {
          pushDisclosure(disclosures, {
            code: "optional_evidence_basis_not_accepted",
            predicate: checkId,
            basis,
          })
        }
        continue
      }
      if (check.required) {
        if (outcome === undefined) {
          pushReason(incompleteReasons, { code: "missing_required_predicate", predicate: checkId })
        } else if (outcome === "pass") {
          if (check.approval === true) approvalNeeded = true
        } else if (outcome === "fail") {
          if (waivedPredicates.has(checkId)) approvalNeeded = true
          else pushReason(denyReasons, { code: "required_predicate_failed", predicate: checkId })
        } else if (outcome === "unknown") {
          pushReason(incompleteReasons, { code: "unknown_required_predicate", predicate: checkId })
        } else if (outcome === "error") {
          pushReason(incompleteReasons, { code: "error_required_predicate", predicate: checkId })
        } else if (outcome === "not_applicable") {
          pushReason(incompleteReasons, { code: "not_applicable_required_predicate", predicate: checkId })
        } else {
          pushReason(incompleteReasons, { code: "invalid_result", predicate: checkId })
        }
      } else if (outcome !== "pass") {
        pushDisclosure(disclosures, {
          code: outcome === undefined ? "optional_predicate_missing" : `optional_predicate_${String(outcome)}`,
          predicate: checkId,
        })
      }
    }
  }

  const diffFiles = Array.isArray(packetDiff.files) ? packetDiff.files : []
  const scope = Array.isArray(packetSpec.scope) ? packetSpec.scope : []
  const scopeViolations = diffFiles.filter((file) => !pathAllowed(scope, file))
  if (scopeViolations.length > 0) {
    pushReason(denyReasons, {
      code: "scope_violation",
      files: [...new Set(scopeViolations)].sort(),
    })
  }

  const criteria = recordsOf(packetSpec.criteria)
  const criterionIds = criteria.map((criterion) => (nonEmpty(criterion.id) ? criterion.id : String(criterion.id ?? "")))
  const criterionSet = new Set(criterionIds)
  const coverageEntries = recordsOf(findingsRecord.criteria_coverage)
  const coverage = new Map(coverageEntries.map((entry) => [nonEmpty(entry.id) ? entry.id : String(entry.id ?? ""), entry]))
  const missingCoverage = criterionIds.filter((id) => !coverage.has(id))
  if (missingCoverage.length > 0) {
    pushReason(incompleteReasons, { code: "missing_ac_coverage", criteria: missingCoverage })
  }
  const unknownCoverage = criterionIds.filter((id) => {
    const entry = coverage.get(id)
    return entry?.status === "unknown"
  })
  if (unknownCoverage.length > 0) {
    pushReason(incompleteReasons, { code: "ac_coverage_unknown", criteria: unknownCoverage })
  }
  const findingRows = recordsOf(findingsRecord.findings)
  for (const entry of coverageEntries) {
    const criterionId = nonEmpty(entry.id) ? entry.id : String(entry.id ?? "")
    if (!criterionSet.has(criterionId)) {
      pushReason(denyReasons, { code: "unknown_ac_coverage", criterion: entry.id })
      continue
    }
    if (entry.status === "violated") {
      const blocking = findingRows.filter(
        (finding) =>
          finding.severity === "blocking" &&
          Array.isArray(finding.criterion_refs) &&
          finding.criterion_refs.includes(criterionId),
      )
      if (blocking.length === 0) {
        pushReason(denyReasons, { code: "blocking_finding_missing", criterion: entry.id })
      }
    }
  }
  for (const finding of findingRows) {
    const refs = Array.isArray(finding.criterion_refs) ? finding.criterion_refs : []
    for (const id of refs) {
      if (!criterionSet.has(nonEmpty(id) ? id : String(id ?? ""))) {
        pushReason(denyReasons, { code: "unknown_criterion_reference", finding: finding.id, criterion: id })
      }
    }
  }
  for (const entry of coverageEntries) {
    const findingIds = Array.isArray(entry.finding_ids) ? entry.finding_ids : []
    for (const findingId of findingIds) {
      if (!findingRows.some((finding) => finding.id === findingId)) {
        pushReason(denyReasons, { code: "invalid_finding_reference", criterion: entry.id, finding: findingId })
      }
    }
  }

  const blockingFindings = findingRows.filter((finding) => finding.severity === "blocking")
  if (blockingFindings.length > 0) {
    pushReason(denyReasons, {
      code: "blocking_finding",
      findings: blockingFindings.map((finding) => finding.id).sort(),
    })
  }

  if (verdictRecord.semantic === "REJECT") {
    pushReason(denyReasons, { code: "semantic_reject" })
  } else if (verdictRecord.semantic === "withheld") {
    pushReason(incompleteReasons, { code: "verdict_withheld" })
  }

  let decision: ReviewGateDecision
  if (denyReasons.length > 0) decision = "deny"
  else if (incompleteReasons.length > 0) decision = "incomplete"
  else if (approvalNeeded) decision = "requires_approval"
  else decision = "allow"

  return {
    decision,
    reasons: [...denyReasons, ...incompleteReasons],
    disclosures,
  }
}

function observationSpecValid(spec: Record<string, unknown> | null): spec is Record<string, unknown> {
  if (!isObject(spec)) return false
  if (!nonEmpty(spec.id) || !isDigest(spec.digest)) return false
  if (!Array.isArray(spec.scope) || spec.scope.length === 0 || spec.scope.some((item) => !nonEmpty(item))) return false
  if (!Array.isArray(spec.criteria) || spec.criteria.length === 0) return false
  return spec.criteria.every(
    (criterion, index) =>
      isObject(criterion) && criterion.id === `AC-${index + 1}` && isDigest(criterion.text_digest),
  )
}

type ObservedCheck = {
  id: string
  required: boolean
  approval?: boolean
  accepted_bases?: unknown[]
}

type ObservedChecksResult =
  | { ok: true; checks: ObservedCheck[] }
  | { ok: false; checks: null; message: string }

function normalizeObservedChecks(raw: unknown): ObservedChecksResult {
  if (!Array.isArray(raw)) return { ok: false, checks: null, message: "observed checks must be an array" }
  const checks: ObservedCheck[] = []
  const seen = new Set<string>()
  for (const [index, entry] of raw.entries()) {
    if (!isObject(entry)) return { ok: false, checks: null, message: `observed checks[${index}] must be an object` }
    if (!nonEmpty(entry.id)) return { ok: false, checks: null, message: `observed checks[${index}].id must be non-empty` }
    if (seen.has(entry.id)) return { ok: false, checks: null, message: `duplicate observed check id ${entry.id}` }
    if (typeof entry.required !== "boolean") {
      return { ok: false, checks: null, message: `observed checks[${index}].required must be boolean` }
    }
    const check: ObservedCheck = { id: entry.id, required: entry.required }
    if (entry.approval !== undefined) {
      if (typeof entry.approval !== "boolean") {
        return { ok: false, checks: null, message: `observed checks[${index}].approval must be boolean` }
      }
      check.approval = entry.approval
    }
    if (entry.accepted_bases !== undefined) {
      if (
        !Array.isArray(entry.accepted_bases) ||
        entry.accepted_bases.length === 0 ||
        entry.accepted_bases.some((basis) => !textListIncludes(EVIDENCE_BASES, basis))
      ) {
        return {
          ok: false,
          checks: null,
          message: `observed checks[${index}].accepted_bases must be drawn from ${EVIDENCE_BASES.join(", ")}`,
        }
      }
      check.accepted_bases = [...entry.accepted_bases]
    }
    seen.add(entry.id)
    checks.push(check)
  }
  return { ok: true, checks }
}

type SemanticJudgment = {
  id: string
  criterion: string
  statement: string
  label: "semantic"
}

type AuthoritySubject = {
  reviewed_subject_digest: string
  spec_digest: string
  policy_digest: string
}

type ParsedEvidenceReference =
  | { kind: "check"; id: string; literal: string }
  | { kind: "predicate"; id: string; literal: string }
  | { kind: "receipt"; receiptId: string; predicateId: string; literal: string }
  | { kind: "semantic"; id: string; literal: string }

type ParsedAuthority = {
  subject: AuthoritySubject
  subjectiveCriteria: string[]
  judgments: SemanticJudgment[]
  eligibility: { criterion: string; reference: string; parsed: ParsedEvidenceReference }[]
}

type NormalizedCoverageAuthority = {
  judgments: Map<string, SemanticJudgment>
  subjective: Set<string>
  eligibility: Map<string, Set<string>>
}

type ObservedEvidenceIndex = {
  outcomes: Map<string, unknown>
  ambiguousPredicates: Set<string>
  receiptsById: Map<string, Record<string, unknown>[]>
}

const AUTHORITY_SUBJECT_KEYS = ["reviewed_subject_digest", "spec_digest", "policy_digest"]
const SEMANTIC_JUDGMENT_KEYS = ["id", "criterion", "statement"]
const EVIDENCE_ELIGIBILITY_KEYS = ["criterion", "reference"]
const ENFORCED_AUTHORITY_KEYS = [
  "trustedProducers",
  "authorizedExceptions",
  "requiredChecks",
  "now",
  "subject",
  "subjectiveCriteria",
  "semanticJudgments",
  "evidenceEligibility",
]
const REFERENCE_COMPONENT_FORBIDDEN = /[\s:#\u0000-\u001F\u007F-\u009F]/u
const CONTROL_CHARACTER = /[\u0000-\u001F\u007F-\u009F]/u

function isIdentifierComponent(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && !REFERENCE_COMPONENT_FORBIDDEN.test(value)
}

function isNonBlankStatement(value: unknown): value is string {
  return typeof value === "string" && /\S/u.test(value)
}

function hasControlCharacter(value: string): boolean {
  return CONTROL_CHARACTER.test(value)
}

// Exact, case-sensitive explicit reference grammar (SPEC-0218): check:<id>,
// predicate:<id>, receipt:<id>#<predicate-id> and semantic:<judgment-id>.
// Bare aliases, whole-receipt refs, observation-presence refs, empty
// components, extra delimiters, whitespace and control characters fail closed.
function parseEvidenceReference(value: unknown): ParsedEvidenceReference | null {
  if (typeof value !== "string" || value.length === 0 || hasControlCharacter(value)) return null
  if (value.startsWith("check:")) {
    const id = value.slice("check:".length)
    return isIdentifierComponent(id) ? { kind: "check", id, literal: value } : null
  }
  if (value.startsWith("predicate:")) {
    const id = value.slice("predicate:".length)
    return isIdentifierComponent(id) ? { kind: "predicate", id, literal: value } : null
  }
  if (value.startsWith("receipt:")) {
    const rest = value.slice("receipt:".length)
    const parts = rest.split("#")
    if (parts.length !== 2) return null
    const [receiptId, predicateId] = parts
    if (!isIdentifierComponent(receiptId) || !isIdentifierComponent(predicateId)) return null
    return { kind: "receipt", receiptId, predicateId, literal: value }
  }
  if (value.startsWith("semantic:")) {
    const id = value.slice("semantic:".length)
    return isIdentifierComponent(id) ? { kind: "semantic", id, literal: value } : null
  }
  return null
}

function rejectedKeys(object: Record<string, unknown>, allowed: ReadonlyArray<string>): string[] {
  return Object.keys(object).filter((key) => !textListIncludes(allowed, key))
}

function parseEnforcedAuthorityStructure(
  authority: Record<string, unknown>,
  deny: (reason: ReviewGateReason) => void,
): ParsedAuthority | null {
  let ok = true
  for (const key of rejectedKeys(authority, ENFORCED_AUTHORITY_KEYS)) {
    deny({
      code: "unknown_authority_field",
      field: `authority.${key}`,
      message: `unknown caller authority field authority.${key}`,
    })
    ok = false
  }

  let subject: AuthoritySubject | null = null
  const rawSubject = authority.subject
  if (!isObject(rawSubject)) {
    deny({
      code: "invalid_authority_subject",
      field: "authority.subject",
      message: "authority.subject must bind reviewed_subject_digest, spec_digest and policy_digest",
    })
    ok = false
  } else {
    for (const key of rejectedKeys(rawSubject, AUTHORITY_SUBJECT_KEYS)) {
      deny({
        code: "invalid_authority_subject",
        field: `authority.subject.${key}`,
        message: `unknown authority.subject field ${key}`,
      })
      ok = false
    }
    const reviewed = rawSubject.reviewed_subject_digest
    const spec = rawSubject.spec_digest
    const policy = rawSubject.policy_digest
    if (!isDigest(reviewed) || !isDigest(spec) || !isDigest(policy)) {
      deny({
        code: "invalid_authority_subject",
        field: "authority.subject",
        message:
          "authority.subject reviewed_subject_digest, spec_digest and policy_digest must each be sha256:<64 lowercase hex>",
      })
      ok = false
    } else {
      subject = {
        reviewed_subject_digest: reviewed,
        spec_digest: spec,
        policy_digest: policy,
      }
    }
  }

  const subjectiveCriteria: string[] = []
  const rawSubjective = authority.subjectiveCriteria
  if (!Array.isArray(rawSubjective)) {
    deny({
      code: "invalid_criterion_authority",
      field: "authority.subjectiveCriteria",
      message: "subjectiveCriteria authority must be an array of criterion identifiers",
    })
    ok = false
  } else {
    const seen = new Set<string>()
    for (const [index, entry] of rawSubjective.entries()) {
      if (!isIdentifierComponent(entry)) {
        deny({
          code: "invalid_criterion_authority",
          field: `authority.subjectiveCriteria[${index}]`,
          message: "subjective criterion must be a nonempty identifier without whitespace, ':' or '#'",
        })
        ok = false
        continue
      }
      if (seen.has(entry)) {
        deny({
          code: "invalid_criterion_authority",
          field: `authority.subjectiveCriteria[${index}]`,
          message: `duplicate subjective criterion ${entry}`,
        })
        ok = false
        continue
      }
      seen.add(entry)
      subjectiveCriteria.push(entry)
    }
  }

  const judgments: SemanticJudgment[] = []
  const rawJudgments = authority.semanticJudgments
  if (!Array.isArray(rawJudgments)) {
    deny({
      code: "invalid_semantic_judgment",
      field: "authority.semanticJudgments",
      message: "semanticJudgments authority must be an array",
    })
    ok = false
  } else {
    const seen = new Set<string>()
    for (const [index, raw] of rawJudgments.entries()) {
      if (!isObject(raw)) {
        deny({
          code: "invalid_semantic_judgment",
          field: `authority.semanticJudgments[${index}]`,
          message: "semantic judgment must be an object with exact id, criterion and statement",
        })
        ok = false
        continue
      }
      for (const key of rejectedKeys(raw, SEMANTIC_JUDGMENT_KEYS)) {
        deny({
          code: "invalid_semantic_judgment",
          field: `authority.semanticJudgments[${index}].${key}`,
          message: `unknown or legacy semantic judgment field ${key}`,
        })
        ok = false
      }
      const id = raw.id
      const criterion = raw.criterion
      const statement = raw.statement
      const validShape =
        isIdentifierComponent(id) &&
        isIdentifierComponent(criterion) &&
        isNonBlankStatement(statement) &&
        rejectedKeys(raw, SEMANTIC_JUDGMENT_KEYS).length === 0
      if (!validShape) {
        deny({
          code: "invalid_semantic_judgment",
          field: `authority.semanticJudgments[${index}]`,
          message: "semantic judgment requires exact id, criterion and nonblank statement",
        })
        ok = false
        continue
      }
      if (!isIdentifierComponent(id) || !isIdentifierComponent(criterion) || !isNonBlankStatement(statement)) {
        continue
      }
      if (seen.has(id)) {
        deny({
          code: "invalid_semantic_judgment",
          field: `authority.semanticJudgments[${index}].id`,
          message: `duplicate semantic judgment id ${id}`,
        })
        ok = false
        continue
      }
      seen.add(id)
      judgments.push({ id, criterion, statement, label: "semantic" })
    }
  }

  const eligibility: { criterion: string; reference: string; parsed: ParsedEvidenceReference }[] = []
  const rawEligibility = authority.evidenceEligibility
  if (!Array.isArray(rawEligibility)) {
    deny({
      code: "invalid_evidence_eligibility",
      field: "authority.evidenceEligibility",
      message: "evidenceEligibility authority must be an array of criterion/reference entries",
    })
    ok = false
  } else {
    const seen = new Set<string>()
    for (const [index, raw] of rawEligibility.entries()) {
      if (!isObject(raw)) {
        deny({
          code: "invalid_evidence_eligibility",
          field: `authority.evidenceEligibility[${index}]`,
          message: "evidence eligibility entry must be an object with exact criterion and reference",
        })
        ok = false
        continue
      }
      for (const key of rejectedKeys(raw, EVIDENCE_ELIGIBILITY_KEYS)) {
        deny({
          code: "invalid_evidence_eligibility",
          field: `authority.evidenceEligibility[${index}].${key}`,
          message: `unknown evidence eligibility field ${key}`,
        })
        ok = false
      }
      const criterion = raw.criterion
      const reference = raw.reference
      const parsed = parseEvidenceReference(reference)
      if (
        !isIdentifierComponent(criterion) ||
        parsed === null ||
        parsed.kind === "semantic" ||
        rejectedKeys(raw, EVIDENCE_ELIGIBILITY_KEYS).length !== 0
      ) {
        deny({
          code: "invalid_evidence_eligibility",
          field: `authority.evidenceEligibility[${index}]`,
          message:
            "evidence eligibility requires a criterion identifier and one explicit deterministic reference (check:<id>, predicate:<id> or receipt:<id>#<predicate-id>)",
        })
        ok = false
        continue
      }
      if (!isIdentifierComponent(criterion) || typeof reference !== "string") continue
      const pairKey = JSON.stringify([criterion, reference])
      if (seen.has(pairKey)) {
        deny({
          code: "invalid_evidence_eligibility",
          field: `authority.evidenceEligibility[${index}]`,
          message: `duplicate evidence eligibility pair for ${criterion} ${reference}`,
        })
        ok = false
        continue
      }
      seen.add(pairKey)
      eligibility.push({ criterion, reference, parsed })
    }
  }

  if (!ok || subject === null) return null
  return { subject, subjectiveCriteria, judgments, eligibility }
}

function observeEvidenceIndex(observedReceipts: unknown[]): ObservedEvidenceIndex {
  const outcomes = new Map<string, unknown>()
  const ambiguousPredicates = new Set<string>()
  const receiptsById = new Map<string, Record<string, unknown>[]>()
  for (const receipt of observedReceipts) {
    if (!isObject(receipt)) continue
    if (nonEmpty(receipt.id)) {
      const list = receiptsById.get(receipt.id) ?? []
      list.push(receipt)
      receiptsById.set(receipt.id, list)
    }
    if (!Array.isArray(receipt.results)) continue
    for (const result of receipt.results) {
      if (!isObject(result) || !nonEmpty(result.id)) continue
      if (outcomes.has(result.id)) ambiguousPredicates.add(result.id)
      else outcomes.set(result.id, result.result)
    }
  }
  return { outcomes, ambiguousPredicates, receiptsById }
}

type ReferenceIdentityResolution =
  | { state: "resolved"; outcome: unknown }
  | { state: "unresolved" }
  | { state: "ambiguous" }

function resolveReferenceIdentity(
  parsed: ParsedEvidenceReference,
  obsChecks: ObservedCheck[] | null,
  index: ObservedEvidenceIndex,
): ReferenceIdentityResolution {
  if (parsed.kind === "check") {
    if (index.ambiguousPredicates.has(parsed.id)) return { state: "ambiguous" }
    if (obsChecks === null || !obsChecks.some((check) => check.id === parsed.id)) {
      return { state: "unresolved" }
    }
    if (!index.outcomes.has(parsed.id)) return { state: "unresolved" }
    return { state: "resolved", outcome: index.outcomes.get(parsed.id) }
  }
  if (parsed.kind === "predicate") {
    if (index.ambiguousPredicates.has(parsed.id)) return { state: "ambiguous" }
    if (!index.outcomes.has(parsed.id)) return { state: "unresolved" }
    return { state: "resolved", outcome: index.outcomes.get(parsed.id) }
  }
  if (parsed.kind === "receipt") {
    const receipts = index.receiptsById.get(parsed.receiptId) ?? []
    if (receipts.length === 0) return { state: "unresolved" }
    if (receipts.length > 1) return { state: "ambiguous" }
    const receipt = receipts[0]
    if (!receipt) return { state: "unresolved" }
    const results = Array.isArray(receipt.results) ? receipt.results : []
    const matches = results.filter(
      (result) => isObject(result) && result.id === parsed.predicateId,
    )
    if (matches.length === 0) return { state: "unresolved" }
    if (matches.length > 1) return { state: "ambiguous" }
    const match = matches[0]
    return { state: "resolved", outcome: isObject(match) ? match.result : undefined }
  }
  return { state: "unresolved" }
}

function bindEnforcedAuthority(
  parsed: ParsedAuthority | null,
  context: {
    obsSubjectDigest: string | null
    obsSpecDigest: string | null
    obsPolicyDigest: string | null
    criterionSet: Set<string> | null
    obsChecks: ObservedCheck[] | null
    observedEvidence: ObservedEvidenceIndex
  },
  deny: (reason: ReviewGateReason) => void,
  incomplete: (reason: ReviewGateReason) => void,
): NormalizedCoverageAuthority {
  const normalized: NormalizedCoverageAuthority = {
    judgments: new Map(),
    subjective: new Set(),
    eligibility: new Map(),
  }
  if (parsed === null) return normalized

  if (
    context.obsSubjectDigest !== null &&
    context.obsSpecDigest !== null &&
    context.obsPolicyDigest !== null
  ) {
    const pairs: [string, string, string][] = [
      ["reviewed_subject_digest", parsed.subject.reviewed_subject_digest, context.obsSubjectDigest],
      ["spec_digest", parsed.subject.spec_digest, context.obsSpecDigest],
      ["policy_digest", parsed.subject.policy_digest, context.obsPolicyDigest],
    ]
    let bindingValid = true
    for (const [field, supplied, observed] of pairs) {
      if (supplied !== observed) {
        deny({
          code: "stale_authority_binding",
          field: `authority.subject.${field}`,
          message: `caller authority ${field} does not match freshly observed facts`,
        })
        bindingValid = false
      }
    }
    if (!bindingValid) return normalized
  }

  for (const id of parsed.subjectiveCriteria) {
    if (context.criterionSet !== null && !context.criterionSet.has(id)) {
      deny({
        code: "invalid_criterion_authority",
        field: `authority.subjectiveCriteria.${id}`,
        message: `subjective criterion ${id} is not in the observed spec`,
      })
      continue
    }
    normalized.subjective.add(id)
  }

  for (const [index, judgment] of parsed.judgments.entries()) {
    if (context.criterionSet !== null && !context.criterionSet.has(judgment.criterion)) {
      deny({
        code: "invalid_semantic_judgment",
        field: `authority.semanticJudgments[${index}].criterion`,
        message: `semantic judgment references unknown criterion ${judgment.criterion}`,
      })
      continue
    }
    if (!normalized.judgments.has(judgment.id)) {
      normalized.judgments.set(judgment.id, judgment)
    }
  }

  for (const [index, entry] of parsed.eligibility.entries()) {
    if (context.criterionSet !== null && !context.criterionSet.has(entry.criterion)) {
      deny({
        code: "invalid_evidence_eligibility",
        field: `authority.evidenceEligibility[${index}].criterion`,
        message: `evidence eligibility references unknown criterion ${entry.criterion}`,
      })
      continue
    }
    if (entry.parsed.kind === "semantic") continue
    const existing = normalized.eligibility.get(entry.criterion) ?? new Set<string>()
    existing.add(entry.reference)
    normalized.eligibility.set(entry.criterion, existing)
    const resolution = resolveReferenceIdentity(entry.parsed, context.obsChecks, context.observedEvidence)
    if (resolution.state === "ambiguous") {
      deny({
        code: "ambiguous_observed_identity",
        criterion: entry.criterion,
        ref: entry.reference,
        message: "evidence eligibility reference does not resolve uniquely against observed identities",
      })
      continue
    }
    if (resolution.state === "unresolved") {
      incomplete({
        code: "unresolved_evidence_eligibility",
        criterion: entry.criterion,
        ref: entry.reference,
        message: "evidence eligibility reference has no freshly observed identity",
      })
      continue
    }
  }

  return normalized
}

function validateEnforcedCoverage({
  findings,
  obsSpec,
  obsChecks,
  observedEvidence,
  authority,
  waivedPredicates = new Set<string>(),
  deny,
  incomplete,
  disclose,
}: {
  findings: Record<string, unknown>
  obsSpec: Record<string, unknown>
  obsChecks: ObservedCheck[]
  observedEvidence: ObservedEvidenceIndex
  authority: NormalizedCoverageAuthority
  waivedPredicates?: ReadonlySet<string>
  deny: (reason: ReviewGateReason) => void
  incomplete: (reason: ReviewGateReason) => void
  disclose: (disclosure: ReviewGateDisclosure) => void
}): void {
  const specCriteria = recordsOf(obsSpec.criteria)
  const criterionIds = specCriteria.map((criterion) => (nonEmpty(criterion.id) ? criterion.id : String(criterion.id ?? "")))
  const criterionSet = new Set(criterionIds)
  const { judgments, subjective, eligibility } = authority
  const findingRows = recordsOf(findings.findings)
  const findingsById = new Map(findingRows.map((finding) => [nonEmpty(finding.id) ? finding.id : String(finding.id ?? ""), finding]))
  for (const entry of recordsOf(findings.criteria_coverage)) {
    const criterionId = nonEmpty(entry.id) ? entry.id : String(entry.id ?? "")
    if (!criterionSet.has(criterionId)) continue
    const findingIds = Array.isArray(entry.finding_ids) ? entry.finding_ids : []
    for (const findingId of findingIds) {
      const finding = findingsById.get(typeof findingId === "string" ? findingId : String(findingId ?? ""))
      if (finding) {
        const refs = Array.isArray(finding.criterion_refs) ? finding.criterion_refs : []
        if (!refs.includes(criterionId)) {
          deny({
            code: "coverage_finding_mismatch",
            criterion: criterionId,
            finding: findingId,
            message: "coverage finding_id does not reference this criterion",
          })
        }
      }
    }
    const blockingForCriterion = findingRows.filter(
      (finding) =>
        finding.severity === "blocking" &&
        Array.isArray(finding.criterion_refs) &&
        finding.criterion_refs.includes(criterionId),
    )
    if (entry.status === "satisfied") {
      if (blockingForCriterion.length > 0) {
        deny({
          code: "coverage_contradicts_finding",
          criterion: criterionId,
          message: "criterion coverage is satisfied but a blocking finding references it",
        })
      }
      const refs = entry.evidence_refs
      if (refs === undefined) {
        // Historical advisory coverage remains readable, but enforcement does
        // not treat omitted evidence_refs as satisfied support (SPEC-0218).
        disclose({
          code: "coverage_evidence_unresolved",
          criterion: criterionId,
          limit: "legacy advisory coverage entry has no evidence_refs",
        })
        incomplete({
          code: "missing_coverage_evidence",
          criterion: criterionId,
          message: "satisfied coverage entry has no evidence_refs in current enforcement",
        })
        continue
      }
      if (!Array.isArray(refs) || refs.length === 0) {
        incomplete({
          code: "missing_coverage_evidence",
          criterion: criterionId,
          message: "satisfied coverage entry has no evidence_refs and no semantic judgment",
        })
        continue
      }
      let deterministic = 0
      let semantic = 0
      const semanticIds: string[] = []
      for (const ref of refs) {
        if (typeof ref !== "string" || ref.length === 0) {
          incomplete({
            code: "invalid_coverage_evidence_reference",
            criterion: criterionId,
            ref,
            message: "coverage evidence reference must be a nonempty explicit reference string",
          })
          continue
        }
        const parsed = parseEvidenceReference(ref)
        if (parsed === null) {
          incomplete({
            code: "invalid_coverage_evidence_reference",
            criterion: criterionId,
            ref,
            message:
              "coverage evidence reference must be an explicit check:<id>, predicate:<id>, receipt:<id>#<predicate-id> or semantic:<judgment-id>",
          })
          disclose({ code: "coverage_support_unknown", criterion: criterionId, ref, support: "unknown" })
          continue
        }
        if (parsed.kind === "semantic") {
          const judgment = judgments.get(parsed.id)
          if (!judgment || judgment.criterion !== criterionId) {
            deny({
              code: "unresolved_semantic_judgment",
              criterion: criterionId,
              ref,
              message: "coverage semantic ref does not resolve to an explicit caller authority judgment for this criterion",
            })
            disclose({ code: "coverage_support_unknown", criterion: criterionId, ref, support: "unknown" })
            continue
          }
          semantic += 1
          semanticIds.push(parsed.id)
          disclose({ code: "semantic_support", criterion: criterionId, judgment: parsed.id, label: "semantic judgment, not deterministic proof" })
          continue
        }
        if (eligibility.get(criterionId)?.has(ref) !== true) {
          deny({
            code: "unauthorized_coverage_evidence",
            criterion: criterionId,
            ref,
            message:
              "coverage evidence reference is not explicitly authorized for this criterion by caller evidenceEligibility",
          })
          disclose({ code: "coverage_support_unknown", criterion: criterionId, ref, support: "unknown" })
          continue
        }
        const identity = resolveReferenceIdentity(parsed, obsChecks, observedEvidence)
        if (identity.state === "ambiguous") {
          deny({
            code: "ambiguous_observed_identity",
            criterion: criterionId,
            ref,
            message: "coverage evidence reference does not resolve uniquely against observed identities",
          })
          disclose({ code: "coverage_support_unknown", criterion: criterionId, ref, support: "unknown" })
          continue
        }
        if (identity.state === "unresolved") {
          incomplete({
            code: "unresolved_coverage_evidence",
            criterion: criterionId,
            ref,
            message:
              "coverage evidence reference does not resolve to a freshly observed check, predicate or receipt result",
          })
          disclose({ code: "coverage_support_unknown", criterion: criterionId, ref, support: "unknown" })
          continue
        }
        if (identity.outcome === "pass") {
          deterministic += 1
          continue
        }
        const waivedId = parsed.kind === "receipt" ? parsed.predicateId : parsed.id
        if (waivedPredicates.has(waivedId)) {
          deterministic += 1
          continue
        }
        incomplete({
          code: "invalid_coverage_evidence",
          criterion: criterionId,
          ref,
          outcome: identity.outcome ?? null,
          message: "coverage evidence reference resolved to a non-passing observed outcome",
        })
      }
      if (deterministic + semantic === 0) {
        if (!Array.isArray(refs) || refs.length === 0) {
          incomplete({ code: "missing_coverage_evidence", criterion: criterionId })
        }
        continue
      }
      if (semantic > 0 && deterministic === 0 && !subjective.has(criterionId)) {
        deny({
          code: "semantic_support_not_subjective",
          criterion: criterionId,
          message: "semantic-only satisfied coverage requires the criterion to be declared subjective by caller authority",
        })
      } else {
        disclose({
          code: "coverage_support",
          criterion: criterionId,
          support: coverageSupportState(deterministic, semantic),
          ...(semanticIds.length > 0 ? { judgments: [...new Set(semanticIds)].sort() } : {}),
        })
      }
    }
  }
}

export type EnforcedReviewBoundaryOptions = {
  packet?: unknown
  findings?: unknown
  verdict?: unknown
  observations?: unknown
  authority?: unknown
}

// Explicit enforced review boundary (SPEC-0173), separate from the pure
// assessment gate evaluateReviewGate. It takes current observations and caller
// authority separately from the packet/findings/verdict: packet checks, policy,
// subject, receipts and fixture gateOptions are claims only, never authority.
export function evaluateEnforcedReviewBoundary({
  packet,
  findings,
  verdict,
  observations = null,
  authority = {},
}: EnforcedReviewBoundaryOptions = {}): ReviewGateResult {
  const denyReasons: ReviewGateReason[] = []
  const incompleteReasons: ReviewGateReason[] = []
  const disclosures: ReviewGateDisclosure[] = []

  const packetCheck = validatePacket(packet)
  const findingsCheck = validateFindings(findings, { packet: packetCheck.ok ? packet : null })
  const verdictCheck = validateVerdict(verdict, {
    packet: packetCheck.ok ? packet : null,
    findings: findingsCheck.ok ? findings : null,
  })
  if (!packetCheck.ok || !findingsCheck.ok || !verdictCheck.ok) {
    if (!packetCheck.ok) {
      pushReason(denyReasons, { code: "invalid_packet", field: "packet", message: "packet failed validation" })
      for (const error of packetCheck.errors) pushReason(denyReasons, { ...error, source: "packet" })
    }
    if (!findingsCheck.ok) {
      pushReason(denyReasons, { code: "invalid_findings", field: "findings", message: "findings failed validation" })
      for (const error of findingsCheck.errors) pushReason(denyReasons, { ...error, source: "findings" })
    }
    if (!verdictCheck.ok) {
      pushReason(denyReasons, { code: "invalid_verdict", field: "verdict", message: "verdict failed validation" })
      for (const error of verdictCheck.errors) pushReason(denyReasons, { ...error, source: "verdict" })
    }
    return { decision: "deny", reasons: [...denyReasons, ...incompleteReasons], disclosures }
  }

  const packetRecord = isObject(packet) ? packet : {}
  const findingsRecord = isObject(findings) ? findings : {}
  const verdictRecord = isObject(verdict) ? verdict : {}
  const packetSubject = isObject(packetRecord.subject) ? packetRecord.subject : {}
  const packetSpec = isObject(packetRecord.spec) ? packetRecord.spec : {}
  const packetChecks = recordsOf(packetRecord.checks)
  const packetEvidence = Array.isArray(packetRecord.evidence) ? packetRecord.evidence : []
  const packetExceptions = Array.isArray(packetRecord.exceptions) ? packetRecord.exceptions : []
  const observationExceptions = packetExceptions.filter(isObject)
  const packetDiff = isObject(packetRecord.diff) ? packetRecord.diff : {}
  const packetPolicy = packetRecord.policy_digest

  const packetHash = packetDigest(packetRecord)
  const findingsHash = findingsDigest(findingsRecord)
  if (findingsRecord.packet_digest !== packetHash) {
    pushReason(denyReasons, {
      code: "verdict_contradicts_packet",
      field: "findings.packet_digest",
      message: "findings are detached from packet",
    })
  }
  if (verdictRecord.packet_digest !== packetHash) {
    pushReason(denyReasons, {
      code: "verdict_packet_mismatch",
      field: "verdict.packet_digest",
      message: "verdict references a different packet",
    })
  }
  if (verdictRecord.findings_digest !== findingsHash) {
    pushReason(denyReasons, {
      code: "verdict_findings_mismatch",
      field: "verdict.findings_digest",
      message: "verdict references different findings",
    })
  }

  const auth = isObject(authority) ? authority : {}
  const semanticAuthorityFields = [
    "subject",
    "subjectiveCriteria",
    "semanticJudgments",
    "evidenceEligibility",
  ]
  const hasSemanticAuthority =
    isObject(authority) &&
    semanticAuthorityFields.some((field) => Object.prototype.hasOwnProperty.call(authority, field))
  if (!isObject(authority) || !hasSemanticAuthority) {
    pushReason(incompleteReasons, {
      code: "missing_authority",
      field: "authority",
      message: "caller authority must be supplied separately from the packet",
    })
  }
  const parsedAuthority =
    isObject(authority) && hasSemanticAuthority
      ? parseEnforcedAuthorityStructure(auth, (reason) => pushReason(denyReasons, reason))
      : null
  const trustedProducers = Array.isArray(auth.trustedProducers) ? auth.trustedProducers : []
  const authorizedExceptions = Array.isArray(auth.authorizedExceptions) ? auth.authorizedExceptions : []

  const nowSupplied = auth.now !== undefined && auth.now !== null
  const nowValid = !nowSupplied || isValidReviewTimestamp(auth.now)
  if (nowSupplied && !nowValid) {
    pushReason(incompleteReasons, {
      code: "invalid_time",
      field: "now",
      message: "supplied current time is not a valid ISO timestamp",
    })
  }
  const now: unknown = nowValid ? (nowSupplied ? auth.now : null) : null
  const expiringExceptions = observationExceptions.filter(
    (exception) => exception.expires_at !== undefined && exception.expires_at !== null,
  )
  if (expiringExceptions.length > 0 && !nowSupplied) {
    pushReason(incompleteReasons, {
      code: "exception_time_missing",
      field: "now",
      message: "enforced mode requires an independent valid now when an exception has an expiry",
    })
  }

  if (!isObject(observations)) {
    pushReason(incompleteReasons, {
      code: "missing_observation",
      field: "observations",
      message: "current observations were not supplied",
    })
    if (verdictRecord.semantic === "REJECT") pushReason(denyReasons, { code: "semantic_reject" })
    if (verdictRecord.semantic === "withheld") pushReason(incompleteReasons, { code: "verdict_withheld" })
    const blockingFindings = recordsOf(findingsRecord.findings).filter((finding) => finding.severity === "blocking")
    if (blockingFindings.length > 0) {
      pushReason(denyReasons, {
        code: "blocking_finding",
        findings: blockingFindings.map((finding) => finding.id).sort(),
      })
    }
    let decision: ReviewGateDecision
    if (denyReasons.length > 0) decision = "deny"
    else if (incompleteReasons.length > 0) decision = "incomplete"
    else decision = "allow"
    return { decision, reasons: [...denyReasons, ...incompleteReasons], disclosures }
  }

  const obs = observations
  const obsSubject = isObject(obs.subject) ? obs.subject : null
  const subjectComplete =
    obsSubject !== null &&
    nonEmpty(obsSubject.base) &&
    nonEmpty(obsSubject.head) &&
    isDigest(obsSubject.working_tree_digest) &&
    isDigest(obsSubject.reviewed_subject_digest)
  if (!subjectComplete) {
    pushReason(incompleteReasons, {
      code: "missing_observation",
      field: "subject",
      message: "observed current subject (base/head/working_tree/reviewed digest) is missing or malformed",
    })
  } else if (obsSubject !== null) {
    for (const field of SUBJECT_KEYS) {
      if (packetSubject[field] !== obsSubject[field]) {
        pushReason(denyReasons, {
          code: "stale_subject",
          field: `subject.${field}`,
          message: `packet subject.${field} does not match the observed current subject`,
        })
      }
    }
  }

  const obsSpec = isObject(obs.spec) ? obs.spec : null
  const specComplete = observationSpecValid(obsSpec)
  if (!specComplete) {
    pushReason(incompleteReasons, {
      code: "missing_observation",
      field: "spec",
      message: "observed current spec id/digest/scope/AC identity is missing or malformed",
    })
  } else if (obsSpec !== null) {
    for (const field of SPEC_KEYS) {
      if (canonical(packetSpec[field]) !== canonical(obsSpec[field])) {
        pushReason(denyReasons, {
          code: "stale_spec",
          field: `spec.${field}`,
          message: `packet spec.${field} does not match the observed current spec`,
        })
      }
    }
  }

  const obsPolicy = obs.policy_digest
  const policyComplete = isDigest(obsPolicy)
  if (!policyComplete) {
    pushReason(incompleteReasons, {
      code: "missing_observation",
      field: "policy_digest",
      message: "observed current policy digest is missing or malformed",
    })
  } else if (packetPolicy !== obsPolicy) {
    pushReason(denyReasons, {
      code: "stale_policy",
      field: "policy_digest",
      message: "packet policy digest does not match the observed current policy",
    })
  }

  const obsDiff =
    isObject(obs.diff) &&
    Array.isArray(obs.diff.files) &&
    obs.diff.files.every((file) => nonEmpty(file))
      ? { files: obs.diff.files.filter(isNonEmptyString) }
      : null
  if (obsDiff === null) {
    pushReason(incompleteReasons, {
      code: "missing_observation",
      field: "diff",
      message: "observed current diff files are missing or malformed",
    })
  } else if (canonical(packetDiff.files) !== canonical(obsDiff.files)) {
    pushReason(denyReasons, {
      code: "stale_diff",
      field: "diff.files",
      message: "packet diff files do not match the observed current diff",
    })
  }

  const observedChecksResult = normalizeObservedChecks(obs.checks)
  const obsChecks = observedChecksResult.ok ? observedChecksResult.checks : null
  if (!observedChecksResult.ok) {
    pushReason(incompleteReasons, {
      code: "missing_check_definition",
      field: "checks",
      message: `observed current check definitions are unavailable: ${observedChecksResult.message}`,
    })
  } else {
    const checks = observedChecksResult.checks
    const observedById = new Map(checks.map((check) => [check.id, check]))
    const packetById = new Map<string, Record<string, unknown>>()
    for (const claimed of packetChecks) {
      if (nonEmpty(claimed.id)) packetById.set(claimed.id, claimed)
    }
    for (const observedCheck of checks) {
      const claimed = packetById.get(observedCheck.id)
      if (!claimed) {
        if (observedCheck.required) {
          pushReason(denyReasons, {
            code: "removed_required_check",
            check: observedCheck.id,
            message: "packet omits a required check present in current observation",
          })
        } else {
          pushReason(denyReasons, {
            code: "check_definition_mismatch",
            check: observedCheck.id,
            message: "packet omits an optional check present in current observation",
          })
        }
        continue
      }
      if (canonical(claimed) !== canonical(observedCheck)) {
        if (observedCheck.required && claimed.required === false) {
          pushReason(denyReasons, {
            code: "removed_required_check",
            check: observedCheck.id,
            message: "packet downgrades a required check to optional",
          })
        }
        pushReason(denyReasons, {
          code: "check_definition_mismatch",
          check: observedCheck.id,
          message: "packet check definition does not match current observation",
        })
      }
    }
    for (const claimed of packetChecks) {
      const claimedId = nonEmpty(claimed.id) ? claimed.id : String(claimed.id ?? "")
      if (!observedById.has(claimedId)) {
        pushReason(denyReasons, {
          code: "check_definition_mismatch",
          check: claimed.id,
          message: "packet declares a check absent from current observation",
        })
      }
    }
  }

  const requiredAuthorityRaw = auth.requiredChecks
  if (requiredAuthorityRaw !== undefined && requiredAuthorityRaw !== null) {
    if (!Array.isArray(requiredAuthorityRaw)) {
      pushReason(incompleteReasons, {
        code: "missing_check_definition",
        field: "authority.requiredChecks",
        message: "caller required-check authority must be an array of check ids",
      })
    } else {
      for (const entry of requiredAuthorityRaw) {
        const id = typeof entry === "string" ? entry : isObject(entry) ? entry.id : null
        if (!nonEmpty(id)) {
          pushReason(incompleteReasons, {
            code: "missing_check_definition",
            field: "authority.requiredChecks",
            message: "caller required-check authority contains an invalid check id",
          })
          continue
        }
        if (obsChecks === null) continue
        const observedCheck = obsChecks.find((check) => check.id === id)
        if (!observedCheck) {
          pushReason(incompleteReasons, {
            code: "missing_check_definition",
            field: `authority.requiredChecks.${id}`,
            message: `caller-required check ${id} has no observed current definition`,
          })
        } else if (observedCheck.required !== true) {
          pushReason(denyReasons, {
            code: "check_definition_mismatch",
            check: id,
            message: `caller-required check ${id} is not required in the observed current definition`,
          })
        }
      }
    }
  }

  const handoverRaw =
    obs.receiptHandover !== undefined && obs.receiptHandover !== null
      ? obs.receiptHandover
      : obs.receipt_handover !== undefined && obs.receipt_handover !== null
        ? obs.receipt_handover
        : null
  let handoverInfo: ReceiptHandoverView | null = null
  const handoverObservation = observeProtectedHandover(handoverRaw)
  const handoverState = handoverObservation.state
  if (handoverState.kind === "unknown") {
    pushReason(incompleteReasons, {
      code: "missing_receipt_handover",
      field: handoverState.field,
      message: "protected caller-controlled receipt handover was not observed",
    })
  } else if (handoverState.kind === "forged") {
    pushReason(denyReasons, {
      code: "invalid_receipt_provenance",
      field: handoverState.field,
      message: "receipt handover is not a protected caller-controlled handover and cannot be observed",
    })
  } else if (handoverState.kind === "incomplete") {
    handoverInfo = handoverObservation.info
    pushReason(denyReasons, {
      code: "invalid_receipt_provenance",
      field: handoverState.field,
      message: handoverState.reason,
    })
  } else {
    handoverInfo = handoverObservation.info
  }

  const observedReceipts: unknown[] = handoverInfo ? handoverInfo.receipts : []
  if (handoverInfo) {
    for (const receipt of observedReceipts) {
      const classification = classifyReceiptProvenance(receipt, {
        handover: handoverRaw,
        trustedProducers,
      })
      if (!classification.enforce_eligible) {
        pushReason(denyReasons, {
          code: "invalid_receipt_provenance",
          receipt: isObject(receipt) ? receipt.id ?? null : null,
          message: "observed receipt does not carry enforce-eligible provenance",
        })
      }
      pushDisclosure(disclosures, {
        code: "receipt_provenance",
        receipt: isObject(receipt) ? receipt.id ?? null : null,
        level: receiptProvenanceState(classification.level),
        adapter: handoverInfo.adapter,
      })
    }
  }

  for (const receipt of packetEvidence) {
    if (!isObject(receipt)) continue
    const classification = classifyReceiptProvenance(receipt, { handover: null, trustedProducers })
    pushDisclosure(disclosures, {
      code: "packet_receipt_provenance",
      receipt: receipt.id ?? null,
      level: receiptProvenanceState(classification.level),
    })
  }

  const observedEvidence = observeEvidenceIndex(observedReceipts)
  const observedOutcomes = observedEvidence.outcomes
  for (const receipt of packetEvidence) {
    if (!isObject(receipt) || !Array.isArray(receipt.results)) continue
    for (const result of receipt.results) {
      if (!isObject(result) || !nonEmpty(result.id)) continue
      if (observedOutcomes.has(result.id)) {
        if (observedOutcomes.get(result.id) !== result.result) {
          pushReason(denyReasons, {
            code: "packet_evidence_mismatch",
            receipt: receipt.id ?? null,
            predicate: result.id,
            message: "packet-embedded receipt outcome does not match the observed receipt handover",
          })
        }
      } else {
        pushDisclosure(disclosures, {
          code: "packet_receipt_unobserved",
          receipt: receipt.id ?? null,
          predicate: result.id,
        })
      }
    }
  }

  const authorityCriterionSet =
    specComplete && obsSpec !== null
      ? new Set(
          recordsOf(obsSpec.criteria).map((criterion) =>
            nonEmpty(criterion.id) ? criterion.id : String(criterion.id ?? ""),
          ),
        )
      : null
  const normalizedAuthority = bindEnforcedAuthority(
    parsedAuthority,
    {
      obsSubjectDigest:
        subjectComplete &&
        obsSubject !== null &&
        isDigest(obsSubject.reviewed_subject_digest)
          ? obsSubject.reviewed_subject_digest
          : null,
      obsSpecDigest:
        specComplete && obsSpec !== null && isDigest(obsSpec.digest) ? obsSpec.digest : null,
      obsPolicyDigest: policyComplete && isDigest(obsPolicy) ? obsPolicy : null,
      criterionSet: authorityCriterionSet,
      obsChecks,
      observedEvidence,
    },
    (reason) => pushReason(denyReasons, reason),
    (reason) => pushReason(incompleteReasons, reason),
  )

  const inputsRaw = obs.inputs
  let inputClosure: Map<string, string> | null = null
  if (!Array.isArray(inputsRaw)) {
    pushReason(incompleteReasons, {
      code: "missing_input_closure",
      field: "inputs",
      message: "observed relevant input closure was not supplied",
    })
  } else {
    const closure = new Map<string, string>()
    let invalid = false
    for (const input of inputsRaw) {
      if (!isObject(input) || !nonEmpty(input.ref) || !isDigest(input.digest)) {
        invalid = true
        break
      }
      if (closure.has(input.ref) && closure.get(input.ref) !== input.digest) {
        invalid = true
        break
      }
      closure.set(input.ref, input.digest)
    }
    if (invalid) {
      pushReason(incompleteReasons, {
        code: "missing_input_closure",
        field: "inputs",
        message: "observed input closure is malformed or conflicting",
      })
    } else {
      inputClosure = closure
    }
  }
  if (inputClosure && handoverInfo) {
    for (const receipt of observedReceipts) {
      if (!isObject(receipt) || !Array.isArray(receipt.inputs)) continue
      for (const input of receipt.inputs) {
        if (!isObject(input) || !nonEmpty(input.ref) || !isDigest(input.digest)) continue
        if (!inputClosure.has(input.ref)) {
          pushReason(incompleteReasons, {
            code: "unverifiable_input_closure",
            receipt: receipt.id ?? null,
            field: input.ref,
            message: "observed receipt input is not present in the observed input closure",
          })
        } else if (inputClosure.get(input.ref) !== input.digest) {
          pushReason(denyReasons, {
            code: "mismatched_input",
            receipt: receipt.id ?? null,
            field: input.ref,
            message: "observed receipt input digest does not match the observed input closure",
          })
        }
      }
    }
  }

  if (obs.status !== undefined && obs.status !== null && obs.status !== "complete") {
    pushReason(incompleteReasons, {
      code: "observation_incomplete",
      field: "status",
      message: `current observation status is ${String(obs.status)}`,
    })
    for (const reason of Array.isArray(obs.collection_reasons) ? obs.collection_reasons : []) {
      pushReason(incompleteReasons, {
        code: "observation_incomplete_reason",
        observation_code: isObject(reason) ? reason.code ?? null : null,
        predicate: isObject(reason) ? reason.predicate ?? null : null,
      })
    }
  }

  const coreComplete =
    subjectComplete && specComplete && policyComplete && obsDiff !== null && obsChecks !== null
  let approvalNeeded = false
  if (coreComplete && obsSubject !== null && obsSpec !== null && obsDiff !== null && obsChecks !== null) {
    const obsSpecScope = Array.isArray(obsSpec.scope) ? obsSpec.scope : []
    const obsSpecCriteria = recordsOf(obsSpec.criteria)
    const effectivePacket = {
      schema_version: packetRecord.schema_version,
      id: packetRecord.id,
      created_at: packetRecord.created_at,
      subject: {
        base: obsSubject.base,
        head: obsSubject.head,
        working_tree_digest: obsSubject.working_tree_digest,
        reviewed_subject_digest: obsSubject.reviewed_subject_digest,
      },
      spec: {
        id: obsSpec.id,
        digest: obsSpec.digest,
        scope: [...obsSpecScope],
        criteria: obsSpecCriteria.map((criterion) => ({
          id: criterion.id,
          text_digest: criterion.text_digest,
        })),
      },
      policy_digest: obsPolicy,
      diff: { files: [...obsDiff.files] },
      checks: obsChecks.map((check) => ({ ...check })),
      evidence: observedReceipts.map((receipt) => JSON.parse(JSON.stringify(receipt))),
      exceptions: packetExceptions.map((exception) => JSON.parse(JSON.stringify(exception))),
    }
    const effectiveDigest = packetDigest(effectivePacket)
    const reboundFindings: Record<string, unknown> = { ...findingsRecord, packet_digest: effectiveDigest }
    reboundFindings.findings_digest = findingsDigest(reboundFindings)
    const reboundVerdict = {
      ...verdictRecord,
      packet_digest: effectiveDigest,
      findings_digest: reboundFindings.findings_digest,
    }
    const assessed = evaluateReviewGate({
      packet: effectivePacket,
      findings: reboundFindings,
      verdict: reboundVerdict,
      trustedProducers,
      authorizedExceptions,
      now,
    })
    if (assessed.decision === "deny") {
      for (const reason of assessed.reasons) pushReason(denyReasons, reason)
    } else if (assessed.decision === "incomplete") {
      for (const reason of assessed.reasons) pushReason(incompleteReasons, reason)
    } else if (assessed.decision === "requires_approval") {
      approvalNeeded = true
      for (const reason of assessed.reasons) pushReason(incompleteReasons, reason)
    }
    for (const disclosure of assessed.disclosures) pushDisclosure(disclosures, disclosure)
    const waivedPredicates = new Set<string>()
    for (const claimed of packetExceptions) {
      if (!isObject(claimed)) continue
      const claimedScope = Array.isArray(claimed.scope) ? claimed.scope : []
      const matchesPacket =
        obsChecks.some((check) => check.id === claimed.predicate && check.required) &&
        claimed.subject_digest === packetSubject.reviewed_subject_digest &&
        claimed.spec_digest === packetSpec.digest &&
        Array.isArray(claimed.scope) &&
        claimedScope.every((entry) => pathAllowed(obsSpecScope, entry))
      if (!matchesPacket) continue
      if (!authorizedExceptions.some((candidate) => canonical(candidate) === canonical(claimed))) continue
      if (claimed.expires_at !== undefined && claimed.expires_at !== null) {
        if (now === null) continue
        if (parseTime(claimed.expires_at) <= parseTime(now)) continue
      }
      if (nonEmpty(claimed.predicate)) waivedPredicates.add(claimed.predicate)
    }
    validateEnforcedCoverage({
      findings: findingsRecord,
      obsSpec,
      obsChecks,
      observedEvidence,
      authority: normalizedAuthority,
      waivedPredicates,
      deny: (reason) => pushReason(denyReasons, reason),
      incomplete: (reason) => pushReason(incompleteReasons, reason),
      disclose: (disclosure) => pushDisclosure(disclosures, disclosure),
    })
  } else {
    if (verdictRecord.semantic === "REJECT") pushReason(denyReasons, { code: "semantic_reject" })
    else if (verdictRecord.semantic === "withheld") pushReason(incompleteReasons, { code: "verdict_withheld" })
    const blockingFindings = recordsOf(findingsRecord.findings).filter((finding) => finding.severity === "blocking")
    if (blockingFindings.length > 0) {
      pushReason(denyReasons, {
        code: "blocking_finding",
        findings: blockingFindings.map((finding) => finding.id).sort(),
      })
    }
    if (specComplete && obsDiff !== null && obsSpec !== null) {
      const obsSpecScope = Array.isArray(obsSpec.scope) ? obsSpec.scope : []
      const scopeViolations = obsDiff.files.filter((file) => !pathAllowed(obsSpecScope, file))
      if (scopeViolations.length > 0) {
        pushReason(denyReasons, {
          code: "scope_violation",
          files: [...new Set(scopeViolations)].sort(),
        })
      }
    }
  }

  let decision: ReviewGateDecision
  if (denyReasons.length > 0) decision = "deny"
  else if (incompleteReasons.length > 0) decision = "incomplete"
  else if (approvalNeeded) decision = "requires_approval"
  else decision = "allow"

  return {
    decision,
    reasons: [...denyReasons, ...incompleteReasons],
    disclosures,
  }
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0
}
