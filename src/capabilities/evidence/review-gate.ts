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
import type { ProvenanceLevel } from "./contract.ts"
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

type CoverageAuthority = {
  judgments: Map<string, SemanticJudgment>
  subjective: Set<string>
}

// Explicit semantic judgments and subjective criteria are caller authority, not
// self-declared findings or packet claims (SPEC-0174).
function normalizeCoverageAuthority(
  auth: Record<string, unknown>,
  criterionSet: ReadonlySet<string>,
  deny: (reason: ReviewGateReason) => void,
  incomplete: (reason: ReviewGateReason) => void,
): CoverageAuthority {
  const judgments = new Map<string, SemanticJudgment>()
  const subjective = new Set<string>()
  const rawJudgments = auth.semanticJudgments
  if (rawJudgments !== undefined && rawJudgments !== null) {
    if (!Array.isArray(rawJudgments)) {
      deny({
        code: "invalid_semantic_judgment",
        field: "authority.semanticJudgments",
        message: "semantic judgment authority must be an array",
      })
    } else {
      for (const [index, raw] of rawJudgments.entries()) {
        if (!isObject(raw) || !nonEmpty(raw.id) || !nonEmpty(raw.criterion)) {
          deny({
            code: "invalid_semantic_judgment",
            field: `authority.semanticJudgments[${index}]`,
            message: "semantic judgment needs id and criterion",
          })
          continue
        }
        if (judgments.has(raw.id)) {
          deny({
            code: "invalid_semantic_judgment",
            field: `authority.semanticJudgments[${index}].id`,
            message: `duplicate semantic judgment id ${raw.id}`,
          })
          continue
        }
        if (!criterionSet.has(raw.criterion)) {
          deny({
            code: "invalid_semantic_judgment",
            field: `authority.semanticJudgments[${index}].criterion`,
            message: `semantic judgment references unknown criterion ${raw.criterion}`,
          })
          continue
        }
        const statement = nonEmpty(raw.statement)
          ? raw.statement
          : nonEmpty(raw.rationale)
            ? raw.rationale
            : nonEmpty(raw.reason)
              ? raw.reason
              : null
        if (!statement) {
          deny({
            code: "invalid_semantic_judgment",
            field: `authority.semanticJudgments[${index}].statement`,
            message: "semantic judgment needs an explicit statement or rationale",
          })
          continue
        }
        if (raw.subjective === true) subjective.add(raw.criterion)
        judgments.set(raw.id, {
          id: raw.id,
          criterion: raw.criterion,
          statement,
          label: "semantic",
        })
      }
    }
  }
  const rawSubjective = auth.subjectiveCriteria
  if (rawSubjective !== undefined && rawSubjective !== null) {
    if (!Array.isArray(rawSubjective) || rawSubjective.some((id) => !nonEmpty(id))) {
      incomplete({
        code: "invalid_criterion_authority",
        field: "authority.subjectiveCriteria",
        message: "subjective criteria authority must be an array of AC ids",
      })
    } else {
      for (const id of rawSubjective) {
        if (!nonEmpty(id)) continue
        if (!criterionSet.has(id)) {
          deny({
            code: "invalid_criterion_authority",
            field: `authority.subjectiveCriteria.${id}`,
            message: `subjective criterion ${id} is not in the observed spec`,
          })
        } else {
          subjective.add(id)
        }
      }
    }
  }
  return { judgments, subjective }
}

type CoverageEvidenceResolution = {
  support: Extract<CoverageSupportState, "deterministic" | "unknown">
  reason?: string
  ref?: string
  id?: string
  outcome?: unknown
  receipt?: unknown
}

function firstObservedReceipt(
  observedReceipts: unknown[],
  receiptId: string,
): Record<string, unknown> | null {
  for (const item of observedReceipts) {
    if (isObject(item) && item.id === receiptId) return item
  }
  return null
}

function resolveCoverageEvidenceRef(
  ref: string,
  {
    obsChecks,
    observedReceipts,
    observedOutcomes,
    observations,
  }: {
    obsChecks: ObservedCheck[]
    observedReceipts: unknown[]
    observedOutcomes: Map<string, unknown>
    observations: Record<string, unknown>
  },
): CoverageEvidenceResolution {
  if (ref.startsWith("check:")) {
    const id = ref.slice("check:".length)
    if (!obsChecks.some((check) => check.id === id)) return { support: "unknown", reason: "unresolved_coverage_evidence" }
    if (!observedOutcomes.has(id)) return { support: "unknown", reason: "unresolved_coverage_evidence" }
    return observedOutcomes.get(id) === "pass"
      ? { support: "deterministic", ref: "check", id }
      : { support: "deterministic", reason: "invalid_coverage_evidence", outcome: observedOutcomes.get(id), id }
  }
  if (ref.startsWith("predicate:")) {
    const id = ref.slice("predicate:".length)
    if (!observedOutcomes.has(id)) return { support: "unknown", reason: "unresolved_coverage_evidence" }
    return observedOutcomes.get(id) === "pass"
      ? { support: "deterministic", ref: "predicate", id }
      : { support: "deterministic", reason: "invalid_coverage_evidence", outcome: observedOutcomes.get(id), id }
  }
  if (ref.startsWith("receipt:")) {
    const rest = ref.slice("receipt:".length)
    const parts = rest.split("#")
    const receiptId = parts[0] ?? ""
    const predicateId = parts[1]
    const receipt = firstObservedReceipt(observedReceipts, receiptId)
    if (!receipt) return { support: "unknown", reason: "unresolved_coverage_evidence" }
    if (!predicateId) {
      const results = Array.isArray(receipt.results) ? receipt.results : []
      if (results.length === 0) {
        return {
          support: "deterministic",
          reason: "invalid_coverage_evidence",
          outcome: "empty",
          receipt: receiptId,
        }
      }
      const outcomes = results.map((item) => (isObject(item) ? item.result : "invalid"))
      if (!outcomes.every((outcome) => outcome === "pass")) {
        return {
          support: "deterministic",
          reason: "invalid_coverage_evidence",
          outcome: outcomes.join(","),
          receipt: receiptId,
        }
      }
      return { support: "deterministic", ref: "receipt", id: receiptId }
    }
    const results = Array.isArray(receipt.results) ? receipt.results : []
    const result = results.find((item) => isObject(item) && item.id === predicateId) ?? null
    if (!result) return { support: "unknown", reason: "unresolved_coverage_evidence" }
    const resultRecord = isObject(result) ? result : {}
    return resultRecord.result === "pass"
      ? { support: "deterministic", ref: "receipt_result", receipt: receiptId, id: predicateId }
      : { support: "deterministic", reason: "invalid_coverage_evidence", outcome: resultRecord.result, receipt: receiptId, id: predicateId }
  }
  if (ref.startsWith("observation:")) {
    const field = ref.slice("observation:".length)
    // A Map avoids inheriting prototype keys such as constructor/toString/__proto__
    // from caller-controlled observation field names.
    const present = new Map<string, boolean>([
      ["subject", isObject(observations.subject)],
      ["spec", isObject(observations.spec)],
      ["policy_digest", isDigest(observations.policy_digest)],
      ["diff", isObject(observations.diff)],
      ["checks", Array.isArray(observations.checks)],
      ["inputs", Array.isArray(observations.inputs)],
      ["receiptHandover", observations.receiptHandover !== undefined && observations.receiptHandover !== null],
      ["receipt_handover", observations.receipt_handover !== undefined && observations.receipt_handover !== null],
    ])
    return present.get(field) === true
      ? { support: "deterministic", ref: "observation", id: field }
      : { support: "unknown", reason: "unresolved_coverage_evidence" }
  }
  if (obsChecks.some((check) => check.id === ref)) {
    if (!observedOutcomes.has(ref)) return { support: "unknown", reason: "unresolved_coverage_evidence" }
    return observedOutcomes.get(ref) === "pass"
      ? { support: "deterministic", ref: "check", id: ref }
      : { support: "deterministic", reason: "invalid_coverage_evidence", outcome: observedOutcomes.get(ref), id: ref }
  }
  if (observedOutcomes.has(ref)) {
    return observedOutcomes.get(ref) === "pass"
      ? { support: "deterministic", ref: "predicate", id: ref }
      : { support: "deterministic", reason: "invalid_coverage_evidence", outcome: observedOutcomes.get(ref), id: ref }
  }
  return { support: "unknown", reason: "unresolved_coverage_evidence" }
}

function validateEnforcedCoverage({
  findings,
  obsSpec,
  obsChecks,
  observedReceipts,
  observedOutcomes,
  observations,
  authority,
  waivedPredicates = new Set<string>(),
  deny,
  incomplete,
  disclose,
}: {
  findings: Record<string, unknown>
  obsSpec: Record<string, unknown>
  obsChecks: ObservedCheck[]
  observedReceipts: unknown[]
  observedOutcomes: Map<string, unknown>
  observations: Record<string, unknown>
  authority: Record<string, unknown>
  waivedPredicates?: ReadonlySet<string>
  deny: (reason: ReviewGateReason) => void
  incomplete: (reason: ReviewGateReason) => void
  disclose: (disclosure: ReviewGateDisclosure) => void
}): void {
  const specCriteria = recordsOf(obsSpec.criteria)
  const criterionIds = specCriteria.map((criterion) => (nonEmpty(criterion.id) ? criterion.id : String(criterion.id ?? "")))
  const criterionSet = new Set(criterionIds)
  const { judgments, subjective } = normalizeCoverageAuthority(authority, criterionSet, deny, incomplete)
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
        // Legacy advisory coverage (pre-SPEC-0174 packets): preserved with an
        // explicit limit rather than pretending evidence was resolved.
        disclose({
          code: "coverage_evidence_unresolved",
          criterion: criterionId,
          limit: "legacy advisory coverage entry has no evidence_refs",
        })
        continue
      }
      if (Array.isArray(refs) && refs.length === 0) {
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
      for (const ref of Array.isArray(refs) ? refs : []) {
        if (typeof ref !== "string" || ref.length === 0) continue
        if (ref.startsWith("semantic:")) {
          const id = ref.slice("semantic:".length)
          const judgment = judgments.get(id)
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
          semanticIds.push(id)
          disclose({ code: "semantic_support", criterion: criterionId, judgment: id, label: "semantic judgment, not deterministic proof" })
          continue
        }
        const resolved = resolveCoverageEvidenceRef(ref, {
          obsChecks,
          observedReceipts,
          observedOutcomes,
          observations,
        })
        if (resolved.support === "deterministic" && !resolved.reason) {
          deterministic += 1
          continue
        }
        if (resolved.reason === "invalid_coverage_evidence") {
          if (typeof resolved.id === "string" && resolved.id.length > 0 && waivedPredicates.has(resolved.id)) {
            deterministic += 1
            continue
          }
          incomplete({
            code: "invalid_coverage_evidence",
            criterion: criterionId,
            ref,
            outcome: resolved.outcome ?? null,
            message: "coverage evidence reference resolved to a non-passing observed outcome",
          })
        } else {
          incomplete({
            code: "unresolved_coverage_evidence",
            criterion: criterionId,
            ref,
            message: "coverage evidence reference does not resolve to an observed check, predicate, receipt or observation",
          })
          disclose({ code: "coverage_support_unknown", criterion: criterionId, ref, support: "unknown" })
        }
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
  if (!isObject(authority)) {
    pushReason(incompleteReasons, {
      code: "missing_authority",
      field: "authority",
      message: "caller authority must be supplied separately from the packet",
    })
  }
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

  const observedOutcomes = new Map<string, unknown>()
  for (const receipt of observedReceipts) {
    if (!isObject(receipt) || !Array.isArray(receipt.results)) continue
    for (const result of receipt.results) {
      if (isObject(result) && nonEmpty(result.id) && !observedOutcomes.has(result.id)) {
        observedOutcomes.set(result.id, result.result)
      }
    }
  }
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
      observedReceipts,
      observedOutcomes,
      observations: obs,
      authority: auth,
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
