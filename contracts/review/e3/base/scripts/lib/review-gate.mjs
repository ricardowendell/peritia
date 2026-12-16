// review-gate.mjs — pure review artifacts and fail-closed gate (SPEC-0126).
//
// No filesystem, network, clock, randomness or model access. Embedded evidence
// receipts are validated and gated through the existing SPEC-0121 contract.

import { createHash } from "node:crypto"
import {
  EVIDENCE_BASES,
  canonical,
  evaluateGate,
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
