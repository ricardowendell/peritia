// review-gate.mjs — pure review artifacts and fail-closed gate (SPEC-0126).
//
// No filesystem, network, clock, randomness or model access. Embedded evidence
// receipts are validated and gated through the existing SPEC-0121 contract.

import { createHash } from "node:crypto"
import {
  EVIDENCE_BASES,
  PROTECTED_HANDOVER_PROVENANCE,
  canonical,
  classifyReceiptProvenance,
  evaluateGate,
  isProtectedReceiptHandover,
  readReceiptHandover,
  validateReceipt,
} from "./evidence-contract.mjs"

export const SCHEMA_VERSION = "1.0.0"
export const SEVERITIES = Object.freeze(["blocking", "should-fix", "nit"])
export const VERDICT_STATES = Object.freeze(["APPROVE", "REJECT", "withheld"])
export const COVERAGE_STATUSES = Object.freeze(["satisfied", "violated", "unknown"])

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

const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value)
const nonEmpty = (value) => typeof value === "string" && value.length > 0
const isDigest = (value) => typeof value === "string" && DIGEST.test(value)
const isTimestamp = (value) => typeof value === "string" && !Number.isNaN(Date.parse(value))
const REVIEW_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/

export function isValidReviewTimestamp(value) {
  return typeof value === "string" && REVIEW_TIMESTAMP.test(value) && !Number.isNaN(Date.parse(value))
}

function add(errors, code, field, message) {
  errors.push({ code, field, message })
}

function unknownKeys(errors, object, allowed, prefix = "") {
  for (const key of Object.keys(object)) {
    if (!allowed.includes(key)) add(errors, "unknown_field", `${prefix}${key}`, `unknown field ${prefix}${key}`)
  }
}

export function digestOf(value) {
  return `sha256:${createHash("sha256").update(canonical(value)).digest("hex")}`
}

export function packetDigest(packet) {
  return digestOf(packet)
}

export function findingsDigest(artifact) {
  if (!isObject(artifact)) return null
  const copy = { ...artifact }
  delete copy.findings_digest
  return digestOf(copy)
}

export function verdictDigest(verdict) {
  return digestOf(verdict)
}

export function validatePacket(packet) {
  const errors = []
  if (!isObject(packet)) {
    add(errors, "malformed_packet", "packet", "packet must be an object")
    return { ok: false, errors }
  }
  unknownKeys(errors, packet, PACKET_KEYS)
  if (packet.schema_version !== SCHEMA_VERSION) add(errors, "unsupported_schema_version", "schema_version", `schema_version must be ${SCHEMA_VERSION}`)
  if (!nonEmpty(packet.id)) add(errors, "malformed_packet", "id", "id must be non-empty")
  if (!isTimestamp(packet.created_at)) add(errors, "malformed_packet", "created_at", "created_at must be a parseable timestamp")

  if (!isObject(packet.subject)) add(errors, "malformed_subject", "subject", "subject must be an object")
  else {
    unknownKeys(errors, packet.subject, SUBJECT_KEYS, "subject.")
    if (!nonEmpty(packet.subject.base)) add(errors, "malformed_subject", "subject.base", "subject.base must be non-empty")
    if (!nonEmpty(packet.subject.head)) add(errors, "malformed_subject", "subject.head", "subject.head must be non-empty")
    if (!isDigest(packet.subject.working_tree_digest)) add(errors, "malformed_subject", "subject.working_tree_digest", "working_tree_digest must be sha256")
    if (!isDigest(packet.subject.reviewed_subject_digest)) add(errors, "malformed_subject", "subject.reviewed_subject_digest", "reviewed_subject_digest must be sha256")
  }

  if (!isObject(packet.spec)) add(errors, "malformed_spec", "spec", "spec must be an object")
  else {
    unknownKeys(errors, packet.spec, SPEC_KEYS, "spec.")
    if (!nonEmpty(packet.spec.id)) add(errors, "malformed_spec", "spec.id", "spec.id must be non-empty")
    if (!isDigest(packet.spec.digest)) add(errors, "malformed_spec", "spec.digest", "spec.digest must be sha256")
    if (!Array.isArray(packet.spec.scope) || packet.spec.scope.length === 0 || packet.spec.scope.some((item) => !nonEmpty(item))) {
      add(errors, "malformed_spec", "spec.scope", "spec.scope must be a non-empty array of paths")
    }
    if (!Array.isArray(packet.spec.criteria) || packet.spec.criteria.length === 0) {
      add(errors, "malformed_spec", "spec.criteria", "spec.criteria must be a non-empty array")
    } else {
      packet.spec.criteria.forEach((criterion, index) => {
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

  if (!isObject(packet.diff)) add(errors, "malformed_diff", "diff", "diff must be an object")
  else {
    unknownKeys(errors, packet.diff, ["files"], "diff.")
    if (!Array.isArray(packet.diff.files) || packet.diff.files.some((file) => !nonEmpty(file))) {
      add(errors, "malformed_diff", "diff.files", "diff.files must be an array of non-empty paths")
    }
  }

  if (!Array.isArray(packet.checks)) add(errors, "malformed_checks", "checks", "checks must be an array")
  else {
    const seen = new Set()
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
        if (!Array.isArray(check.accepted_bases) || check.accepted_bases.length === 0 || check.accepted_bases.some((basis) => !EVIDENCE_BASES.includes(basis))) {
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
  return { ok: errors.length === 0, errors }
}

export function validateFindings(findings, { packet = null } = {}) {
  const errors = []
  if (!isObject(findings)) {
    add(errors, "malformed_findings", "findings", "findings must be an object")
    return { ok: false, errors }
  }
  unknownKeys(errors, findings, FINDINGS_KEYS)
  if (findings.schema_version !== SCHEMA_VERSION) add(errors, "unsupported_schema_version", "schema_version", `schema_version must be ${SCHEMA_VERSION}`)
  if (!isDigest(findings.packet_digest)) add(errors, "malformed_findings", "packet_digest", "packet_digest must be sha256")
  if (!isDigest(findings.findings_digest)) add(errors, "malformed_findings", "findings_digest", "findings_digest must be sha256")

  if (!Array.isArray(findings.findings)) add(errors, "malformed_findings", "findings", "findings must be an array")
  else {
    const ids = new Set()
    findings.findings.forEach((finding, index) => {
      if (!isObject(finding)) {
        add(errors, "malformed_findings", `findings[${index}]`, "finding must be an object")
        return
      }
      unknownKeys(errors, finding, FINDING_KEYS, `findings[${index}].`)
      if (!nonEmpty(finding.id)) add(errors, "malformed_findings", `findings[${index}].id`, "finding id must be non-empty")
      else if (ids.has(finding.id)) add(errors, "duplicate_finding", `findings[${index}].id`, `duplicate finding id ${finding.id}`)
      else ids.add(finding.id)
      if (!SEVERITIES.includes(finding.severity)) add(errors, "invalid_severity", `findings[${index}].severity`, `severity must be one of ${SEVERITIES.join(", ")}`)
      const hasCriterion = Array.isArray(finding.criterion_refs) && finding.criterion_refs.length > 0
      if (finding.criterion_refs !== undefined && (!Array.isArray(finding.criterion_refs) || finding.criterion_refs.some((ref) => !nonEmpty(ref)))) {
        add(errors, "malformed_findings", `findings[${index}].criterion_refs`, "criterion_refs must be an array of ids")
      }
      if (finding.rule_ref !== undefined && !nonEmpty(finding.rule_ref)) add(errors, "malformed_findings", `findings[${index}].rule_ref`, "rule_ref must be non-empty")
      if (!hasCriterion && !nonEmpty(finding.rule_ref)) add(errors, "malformed_findings", `findings[${index}]`, "finding needs a criterion_ref or rule_ref")
      if (!nonEmpty(finding.file)) add(errors, "malformed_findings", `findings[${index}].file`, "file must be non-empty")
      if (!Number.isInteger(finding.line) || finding.line < 1) add(errors, "malformed_findings", `findings[${index}].line`, "line must be a positive integer")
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
    const ids = new Set()
    findings.criteria_coverage.forEach((entry, index) => {
      if (!isObject(entry)) {
        add(errors, "malformed_coverage", `criteria_coverage[${index}]`, "coverage entry must be an object")
        return
      }
      unknownKeys(errors, entry, COVERAGE_KEYS, `criteria_coverage[${index}].`)
      if (!nonEmpty(entry.id)) add(errors, "malformed_coverage", `criteria_coverage[${index}].id`, "id must be non-empty")
      else if (ids.has(entry.id)) add(errors, "duplicate_criterion", `criteria_coverage[${index}].id`, `duplicate coverage id ${entry.id}`)
      else ids.add(entry.id)
      if (!COVERAGE_STATUSES.includes(entry.status)) add(errors, "invalid_coverage_status", `criteria_coverage[${index}].status`, `status must be one of ${COVERAGE_STATUSES.join(", ")}`)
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
  return { ok: errors.length === 0, errors }
}

export function validateVerdict(verdict, { packet = null, findings = null } = {}) {
  const errors = []
  if (!isObject(verdict)) {
    add(errors, "malformed_verdict", "verdict", "verdict must be an object")
    return { ok: false, errors }
  }
  unknownKeys(errors, verdict, VERDICT_KEYS)
  if (verdict.schema_version !== SCHEMA_VERSION) add(errors, "unsupported_schema_version", "schema_version", `schema_version must be ${SCHEMA_VERSION}`)
  if (!isDigest(verdict.packet_digest)) add(errors, "malformed_verdict", "packet_digest", "packet_digest must be sha256")
  if (!isDigest(verdict.findings_digest)) add(errors, "malformed_verdict", "findings_digest", "findings_digest must be sha256")
  if (!VERDICT_STATES.includes(verdict.semantic)) add(errors, "invalid_semantic_verdict", "semantic", `semantic must be one of ${VERDICT_STATES.join(", ")}`)
  if (verdict.rationale !== undefined && verdict.rationale !== null && typeof verdict.rationale !== "string") {
    add(errors, "malformed_verdict", "rationale", "rationale must be a string or null")
  }
  if (packet && isObject(packet) && verdict.packet_digest !== packetDigest(packet)) {
    add(errors, "verdict_packet_mismatch", "packet_digest", "verdict references a different packet digest")
  }
  if (findings && isObject(findings) && verdict.findings_digest !== findingsDigest(findings)) {
    add(errors, "verdict_findings_mismatch", "findings_digest", "verdict references a different findings digest")
  }
  return { ok: errors.length === 0, errors }
}

function pathAllowed(scope, file) {
  return scope.some((entry) => (entry.endsWith("/") ? file.startsWith(entry) && file !== entry : file === entry))
}

function pushReason(list, reason) {
  if (!list.some((existing) => canonical(existing) === canonical(reason))) list.push(reason)
}

function pushDisclosure(list, disclosure) {
  if (!list.some((existing) => canonical(existing) === canonical(disclosure))) list.push(disclosure)
}

export function evaluateReviewGate({
  packet,
  findings,
  verdict,
  trustedProducers = [],
  authorizedExceptions = [],
  now = null,
} = {}) {
  const denyReasons = []
  const incompleteReasons = []
  const disclosures = []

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

  const packetHash = packetDigest(packet)
  const findingsHash = findingsDigest(findings)
  if (findings.packet_digest !== packetHash) {
    pushReason(denyReasons, { code: "verdict_contradicts_packet", field: "findings.packet_digest", message: "findings are detached from packet" })
  }
  if (verdict.packet_digest !== packetHash) {
    pushReason(denyReasons, { code: "verdict_packet_mismatch", field: "verdict.packet_digest", message: "verdict references a different packet" })
  }
  if (verdict.findings_digest !== findingsHash) {
    pushReason(denyReasons, { code: "verdict_findings_mismatch", field: "verdict.findings_digest", message: "verdict references different findings" })
  }

  const trusted = new Set(Array.isArray(trustedProducers) ? trustedProducers : [])
  const context = {
    trustedProducers: trusted,
    subject: packet.subject.reviewed_subject_digest,
    policyDigest: packet.policy_digest,
  }
  const validReceipts = []
  for (const receipt of packet.evidence) {
    const check = validateReceipt(receipt, context)
    if (check.ok) {
      validReceipts.push(receipt)
      pushDisclosure(disclosures, {
        code: "evidence_basis",
        receipt: receipt.id,
        basis: receipt.evidence_basis,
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
    receipts: packet.evidence,
    requiredPredicates: [],
    trustedProducers: trusted,
    subject: context.subject,
    policyDigest: context.policyDigest,
  })
  let evidenceBlocked = validReceipts.length !== packet.evidence.length
  for (const reason of evidence.reasons) {
    if (reason.code === "invalid_evidence") continue
    pushReason(denyReasons, reason)
    if (reason.code === "duplicate_predicate" || reason.code === "conflicting_predicate") evidenceBlocked = true
  }

  const predicates = evidence.predicates ?? {}
  const basisByPredicate = new Map()
  for (const receipt of validReceipts) {
    for (const result of receipt.results ?? []) {
      if (!basisByPredicate.has(result.id)) basisByPredicate.set(result.id, receipt.evidence_basis)
    }
  }

  const requiredChecks = new Map(
    packet.checks.filter((check) => check.required).map((check) => [check.id, check]),
  )
  const authorizedSet = Array.isArray(authorizedExceptions) ? authorizedExceptions : []
  const waivedPredicates = new Set()
  let approvalNeeded = false

  for (const claimed of packet.exceptions) {
    const matchesPacket =
      requiredChecks.has(claimed.predicate) &&
      claimed.subject_digest === packet.subject.reviewed_subject_digest &&
      claimed.spec_digest === packet.spec.digest &&
      claimed.scope.every((entry) => pathAllowed(packet.spec.scope, entry))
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
      if (now === null || now === undefined) {
        pushDisclosure(disclosures, {
          code: "exception_expiry_unchecked",
          predicate: claimed.predicate,
        })
      } else if (Date.parse(claimed.expires_at) <= Date.parse(now)) {
        pushReason(denyReasons, {
          code: "exception_expired",
          predicate: claimed.predicate,
          message: "exception is expired at the supplied time",
        })
        continue
      }
    }
    waivedPredicates.add(claimed.predicate)
    approvalNeeded = true
  }

  if (!evidenceBlocked) {
    for (const check of packet.checks) {
      const outcome = predicates[check.id]
      const basis = basisByPredicate.get(check.id)
      if (check.accepted_bases && outcome !== undefined && !check.accepted_bases.includes(basis)) {
        if (check.required) {
          pushReason(incompleteReasons, {
            code: "evidence_basis_not_accepted",
            predicate: check.id,
            basis,
          })
        } else {
          pushDisclosure(disclosures, {
            code: "optional_evidence_basis_not_accepted",
            predicate: check.id,
            basis,
          })
        }
        continue
      }
      if (check.required) {
        if (outcome === undefined) {
          pushReason(incompleteReasons, { code: "missing_required_predicate", predicate: check.id })
        } else if (outcome === "pass") {
          if (check.approval === true) approvalNeeded = true
        } else if (outcome === "fail") {
          if (waivedPredicates.has(check.id)) approvalNeeded = true
          else pushReason(denyReasons, { code: "required_predicate_failed", predicate: check.id })
        } else if (outcome === "unknown") {
          pushReason(incompleteReasons, { code: "unknown_required_predicate", predicate: check.id })
        } else if (outcome === "error") {
          pushReason(incompleteReasons, { code: "error_required_predicate", predicate: check.id })
        } else if (outcome === "not_applicable") {
          pushReason(incompleteReasons, { code: "not_applicable_required_predicate", predicate: check.id })
        } else {
          pushReason(incompleteReasons, { code: "invalid_result", predicate: check.id })
        }
      } else if (outcome !== "pass") {
        pushDisclosure(disclosures, {
          code: outcome === undefined ? "optional_predicate_missing" : `optional_predicate_${outcome}`,
          predicate: check.id,
        })
      }
    }
  }

  const scopeViolations = packet.diff.files.filter((file) => !pathAllowed(packet.spec.scope, file))
  if (scopeViolations.length > 0) {
    pushReason(denyReasons, {
      code: "scope_violation",
      files: [...new Set(scopeViolations)].sort(),
    })
  }

  const criterionIds = packet.spec.criteria.map((criterion) => criterion.id)
  const criterionSet = new Set(criterionIds)
  const coverage = new Map(findings.criteria_coverage.map((entry) => [entry.id, entry]))
  const missingCoverage = criterionIds.filter((id) => !coverage.has(id))
  if (missingCoverage.length > 0) {
    pushReason(incompleteReasons, { code: "missing_ac_coverage", criteria: missingCoverage })
  }
  const unknownCoverage = criterionIds.filter((id) => coverage.get(id)?.status === "unknown")
  if (unknownCoverage.length > 0) {
    pushReason(incompleteReasons, { code: "ac_coverage_unknown", criteria: unknownCoverage })
  }
  for (const entry of findings.criteria_coverage) {
    if (!criterionSet.has(entry.id)) {
      pushReason(denyReasons, { code: "unknown_ac_coverage", criterion: entry.id })
      continue
    }
    if (entry.status === "violated") {
      const blocking = findings.findings.filter(
        (finding) =>
          finding.severity === "blocking" &&
          Array.isArray(finding.criterion_refs) &&
          finding.criterion_refs.includes(entry.id),
      )
      if (blocking.length === 0) {
        pushReason(denyReasons, { code: "blocking_finding_missing", criterion: entry.id })
      }
    }
  }
  for (const finding of findings.findings) {
    for (const id of finding.criterion_refs ?? []) {
      if (!criterionSet.has(id)) {
        pushReason(denyReasons, { code: "unknown_criterion_reference", finding: finding.id, criterion: id })
      }
    }
  }
  for (const entry of findings.criteria_coverage) {
    for (const findingId of entry.finding_ids ?? []) {
      if (!findings.findings.some((finding) => finding.id === findingId)) {
        pushReason(denyReasons, { code: "invalid_finding_reference", criterion: entry.id, finding: findingId })
      }
    }
  }

  const blockingFindings = findings.findings.filter((finding) => finding.severity === "blocking")
  if (blockingFindings.length > 0) {
    pushReason(denyReasons, {
      code: "blocking_finding",
      findings: blockingFindings.map((finding) => finding.id).sort(),
    })
  }

  if (verdict.semantic === "REJECT") {
    pushReason(denyReasons, { code: "semantic_reject" })
  } else if (verdict.semantic === "withheld") {
    pushReason(incompleteReasons, { code: "verdict_withheld" })
  }

  let decision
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

function observationSpecValid(spec) {
  if (!isObject(spec)) return false
  if (!nonEmpty(spec.id) || !isDigest(spec.digest)) return false
  if (!Array.isArray(spec.scope) || spec.scope.length === 0 || spec.scope.some((item) => !nonEmpty(item))) return false
  if (!Array.isArray(spec.criteria) || spec.criteria.length === 0) return false
  return spec.criteria.every(
    (criterion, index) =>
      isObject(criterion) && criterion.id === `AC-${index + 1}` && isDigest(criterion.text_digest),
  )
}

function normalizeObservedChecks(raw) {
  if (!Array.isArray(raw)) return { ok: false, checks: null, message: "observed checks must be an array" }
  const checks = []
  const seen = new Set()
  for (const [index, entry] of raw.entries()) {
    if (!isObject(entry)) return { ok: false, checks: null, message: `observed checks[${index}] must be an object` }
    if (!nonEmpty(entry.id)) return { ok: false, checks: null, message: `observed checks[${index}].id must be non-empty` }
    if (seen.has(entry.id)) return { ok: false, checks: null, message: `duplicate observed check id ${entry.id}` }
    if (typeof entry.required !== "boolean") {
      return { ok: false, checks: null, message: `observed checks[${index}].required must be boolean` }
    }
    const check = { id: entry.id, required: entry.required }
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
        entry.accepted_bases.some((basis) => !EVIDENCE_BASES.includes(basis))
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

// Explicit semantic judgments and subjective criteria are caller authority, not
// self-declared findings or packet claims (SPEC-0174).
function normalizeCoverageAuthority(auth, criterionSet, deny, incomplete) {
  const judgments = new Map()
  const subjective = new Set()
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

function resolveCoverageEvidenceRef(ref, { obsChecks, observedReceipts, observedOutcomes, observations }) {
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
    const [receiptId, predicateId] = rest.split("#")
    const receipt = observedReceipts.find((item) => isObject(item) && item.id === receiptId)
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
    const result = Array.isArray(receipt.results)
      ? receipt.results.find((item) => isObject(item) && item.id === predicateId)
      : null
    if (!result) return { support: "unknown", reason: "unresolved_coverage_evidence" }
    return result.result === "pass"
      ? { support: "deterministic", ref: "receipt_result", receipt: receiptId, id: predicateId }
      : { support: "deterministic", reason: "invalid_coverage_evidence", outcome: result.result, receipt: receiptId, id: predicateId }
  }
  if (ref.startsWith("observation:")) {
    const field = ref.slice("observation:".length)
    // A Map avoids inheriting prototype keys such as constructor/toString/__proto__
    // from caller-controlled observation field names.
    const present = new Map([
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
  waivedPredicates = new Set(),
  deny,
  incomplete,
  disclose,
}) {
  const criterionIds = obsSpec.criteria.map((criterion) => criterion.id)
  const criterionSet = new Set(criterionIds)
  const { judgments, subjective } = normalizeCoverageAuthority(authority, criterionSet, deny, incomplete)
  const findingsById = new Map(findings.findings.map((finding) => [finding.id, finding]))
  for (const entry of findings.criteria_coverage) {
    if (!criterionSet.has(entry.id)) continue
    for (const findingId of entry.finding_ids ?? []) {
      const finding = findingsById.get(findingId)
      if (finding) {
        const refs = Array.isArray(finding.criterion_refs) ? finding.criterion_refs : []
        if (!refs.includes(entry.id)) {
          deny({
            code: "coverage_finding_mismatch",
            criterion: entry.id,
            finding: findingId,
            message: "coverage finding_id does not reference this criterion",
          })
        }
      }
    }
    const blockingForCriterion = findings.findings.filter(
      (finding) =>
        finding.severity === "blocking" &&
        Array.isArray(finding.criterion_refs) &&
        finding.criterion_refs.includes(entry.id),
    )
    if (entry.status === "satisfied") {
      if (blockingForCriterion.length > 0) {
        deny({
          code: "coverage_contradicts_finding",
          criterion: entry.id,
          message: "criterion coverage is satisfied but a blocking finding references it",
        })
      }
      const refs = entry.evidence_refs
      if (refs === undefined) {
        // Legacy advisory coverage (pre-SPEC-0174 packets): preserved with an
        // explicit limit rather than pretending evidence was resolved.
        disclose({
          code: "coverage_evidence_unresolved",
          criterion: entry.id,
          limit: "legacy advisory coverage entry has no evidence_refs",
        })
        continue
      }
      if (Array.isArray(refs) && refs.length === 0) {
        incomplete({
          code: "missing_coverage_evidence",
          criterion: entry.id,
          message: "satisfied coverage entry has no evidence_refs and no semantic judgment",
        })
        continue
      }
      let deterministic = 0
      let semantic = 0
      const semanticIds = []
      for (const ref of Array.isArray(refs) ? refs : []) {
        if (typeof ref !== "string" || ref.length === 0) continue
        if (ref.startsWith("semantic:")) {
          const id = ref.slice("semantic:".length)
          const judgment = judgments.get(id)
          if (!judgment || judgment.criterion !== entry.id) {
            deny({
              code: "unresolved_semantic_judgment",
              criterion: entry.id,
              ref,
              message: "coverage semantic ref does not resolve to an explicit caller authority judgment for this criterion",
            })
            disclose({ code: "coverage_support_unknown", criterion: entry.id, ref, support: "unknown" })
            continue
          }
          semantic += 1
          semanticIds.push(id)
          disclose({ code: "semantic_support", criterion: entry.id, judgment: id, label: "semantic judgment, not deterministic proof" })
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
          if (resolved.id && waivedPredicates.has(resolved.id)) {
            deterministic += 1
            continue
          }
          incomplete({
            code: "invalid_coverage_evidence",
            criterion: entry.id,
            ref,
            outcome: resolved.outcome ?? null,
            message: "coverage evidence reference resolved to a non-passing observed outcome",
          })
        } else {
          incomplete({
            code: "unresolved_coverage_evidence",
            criterion: entry.id,
            ref,
            message: "coverage evidence reference does not resolve to an observed check, predicate, receipt or observation",
          })
          disclose({ code: "coverage_support_unknown", criterion: entry.id, ref, support: "unknown" })
        }
      }
      if (deterministic + semantic === 0) {
        if (!Array.isArray(refs) || refs.length === 0) {
          incomplete({ code: "missing_coverage_evidence", criterion: entry.id })
        }
        continue
      }
      if (semantic > 0 && deterministic === 0 && !subjective.has(entry.id)) {
        deny({
          code: "semantic_support_not_subjective",
          criterion: entry.id,
          message: "semantic-only satisfied coverage requires the criterion to be declared subjective by caller authority",
        })
      } else {
        disclose({
          code: "coverage_support",
          criterion: entry.id,
          support: deterministic > 0 && semantic > 0 ? "mixed" : semantic > 0 ? "semantic" : "deterministic",
          ...(semanticIds.length > 0 ? { judgments: [...new Set(semanticIds)].sort() } : {}),
        })
      }
    }
  }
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
} = {}) {
  const denyReasons = []
  const incompleteReasons = []
  const disclosures = []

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

  const packetHash = packetDigest(packet)
  const findingsHash = findingsDigest(findings)
  if (findings.packet_digest !== packetHash) {
    pushReason(denyReasons, {
      code: "verdict_contradicts_packet",
      field: "findings.packet_digest",
      message: "findings are detached from packet",
    })
  }
  if (verdict.packet_digest !== packetHash) {
    pushReason(denyReasons, {
      code: "verdict_packet_mismatch",
      field: "verdict.packet_digest",
      message: "verdict references a different packet",
    })
  }
  if (verdict.findings_digest !== findingsHash) {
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
  const now = nowValid ? (nowSupplied ? auth.now : null) : null
  const expiringExceptions = packet.exceptions.filter(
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
    if (verdict.semantic === "REJECT") pushReason(denyReasons, { code: "semantic_reject" })
    if (verdict.semantic === "withheld") pushReason(incompleteReasons, { code: "verdict_withheld" })
    const blockingFindings = findings.findings.filter((finding) => finding.severity === "blocking")
    if (blockingFindings.length > 0) {
      pushReason(denyReasons, {
        code: "blocking_finding",
        findings: blockingFindings.map((finding) => finding.id).sort(),
      })
    }
    let decision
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
  } else {
    for (const field of SUBJECT_KEYS) {
      if (packet.subject[field] !== obsSubject[field]) {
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
  } else {
    for (const field of SPEC_KEYS) {
      if (canonical(packet.spec[field]) !== canonical(obsSpec[field])) {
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
  } else if (packet.policy_digest !== obsPolicy) {
    pushReason(denyReasons, {
      code: "stale_policy",
      field: "policy_digest",
      message: "packet policy digest does not match the observed current policy",
    })
  }

  const obsDiff =
    isObject(obs.diff) && Array.isArray(obs.diff.files) && obs.diff.files.every((file) => nonEmpty(file))
      ? { files: [...obs.diff.files] }
      : null
  if (obsDiff === null) {
    pushReason(incompleteReasons, {
      code: "missing_observation",
      field: "diff",
      message: "observed current diff files are missing or malformed",
    })
  } else if (canonical(packet.diff.files) !== canonical(obsDiff.files)) {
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
    const observedById = new Map(obsChecks.map((check) => [check.id, check]))
    const packetById = new Map(packet.checks.map((check) => [check.id, check]))
    for (const observedCheck of obsChecks) {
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
    for (const claimed of packet.checks) {
      if (!observedById.has(claimed.id)) {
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
  let handoverInfo = null
  if (handoverRaw === null) {
    pushReason(incompleteReasons, {
      code: "missing_receipt_handover",
      field: "receiptHandover",
      message: "protected caller-controlled receipt handover was not observed",
    })
  } else if (!isProtectedReceiptHandover(handoverRaw)) {
    pushReason(denyReasons, {
      code: "invalid_receipt_provenance",
      field: "receiptHandover",
      message: "receipt handover is not a protected caller-controlled handover and cannot be observed",
    })
  } else {
    handoverInfo = readReceiptHandover(handoverRaw)
    if (!PROTECTED_HANDOVER_PROVENANCE.includes(handoverInfo.provenance)) {
      pushReason(denyReasons, {
        code: "invalid_receipt_provenance",
        field: "receiptHandover.provenance",
        message: "receipt handover provenance is not observed or independently_verified",
      })
    }
  }

  const observedReceipts = handoverInfo ? handoverInfo.receipts : []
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
        level: classification.level,
        adapter: handoverInfo.adapter,
      })
    }
  }

  for (const receipt of packet.evidence) {
    if (!isObject(receipt)) continue
    const classification = classifyReceiptProvenance(receipt, { handover: null, trustedProducers })
    pushDisclosure(disclosures, {
      code: "packet_receipt_provenance",
      receipt: receipt.id ?? null,
      level: classification.level,
    })
  }

  const observedOutcomes = new Map()
  for (const receipt of observedReceipts) {
    if (!isObject(receipt) || !Array.isArray(receipt.results)) continue
    for (const result of receipt.results) {
      if (isObject(result) && nonEmpty(result.id) && !observedOutcomes.has(result.id)) {
        observedOutcomes.set(result.id, result.result)
      }
    }
  }
  for (const receipt of packet.evidence) {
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
  let inputClosure = null
  if (!Array.isArray(inputsRaw)) {
    pushReason(incompleteReasons, {
      code: "missing_input_closure",
      field: "inputs",
      message: "observed relevant input closure was not supplied",
    })
  } else {
    const closure = new Map()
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
      message: `current observation status is ${obs.status}`,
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
  if (coreComplete) {
    const effectivePacket = {
      schema_version: packet.schema_version,
      id: packet.id,
      created_at: packet.created_at,
      subject: {
        base: obsSubject.base,
        head: obsSubject.head,
        working_tree_digest: obsSubject.working_tree_digest,
        reviewed_subject_digest: obsSubject.reviewed_subject_digest,
      },
      spec: {
        id: obsSpec.id,
        digest: obsSpec.digest,
        scope: [...obsSpec.scope],
        criteria: obsSpec.criteria.map((criterion) => ({
          id: criterion.id,
          text_digest: criterion.text_digest,
        })),
      },
      policy_digest: obsPolicy,
      diff: { files: [...obsDiff.files] },
      checks: obsChecks.map((check) => ({ ...check })),
      evidence: observedReceipts.map((receipt) => JSON.parse(JSON.stringify(receipt))),
      exceptions: packet.exceptions.map((exception) => JSON.parse(JSON.stringify(exception))),
    }
    const effectiveDigest = packetDigest(effectivePacket)
    const reboundFindings = { ...findings, packet_digest: effectiveDigest }
    reboundFindings.findings_digest = findingsDigest(reboundFindings)
    const reboundVerdict = {
      ...verdict,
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
    const waivedPredicates = new Set()
    for (const claimed of packet.exceptions) {
      if (!isObject(claimed)) continue
      const matchesPacket =
        obsChecks.some((check) => check.id === claimed.predicate && check.required) &&
        claimed.subject_digest === packet.subject.reviewed_subject_digest &&
        claimed.spec_digest === packet.spec.digest &&
        Array.isArray(claimed.scope) &&
        claimed.scope.every((entry) => pathAllowed(obsSpec.scope, entry))
      if (!matchesPacket) continue
      if (!authorizedExceptions.some((candidate) => canonical(candidate) === canonical(claimed))) continue
      if (claimed.expires_at !== undefined && claimed.expires_at !== null) {
        if (now === null) continue
        if (Date.parse(claimed.expires_at) <= Date.parse(now)) continue
      }
      waivedPredicates.add(claimed.predicate)
    }
    validateEnforcedCoverage({
      findings,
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
    if (verdict.semantic === "REJECT") pushReason(denyReasons, { code: "semantic_reject" })
    else if (verdict.semantic === "withheld") pushReason(incompleteReasons, { code: "verdict_withheld" })
    const blockingFindings = findings.findings.filter((finding) => finding.severity === "blocking")
    if (blockingFindings.length > 0) {
      pushReason(denyReasons, {
        code: "blocking_finding",
        findings: blockingFindings.map((finding) => finding.id).sort(),
      })
    }
    if (specComplete && obsDiff !== null) {
      const scopeViolations = obsDiff.files.filter((file) => !pathAllowed(obsSpec.scope, file))
      if (scopeViolations.length > 0) {
        pushReason(denyReasons, {
          code: "scope_violation",
          files: [...new Set(scopeViolations)].sort(),
        })
      }
    }
  }

  let decision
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
