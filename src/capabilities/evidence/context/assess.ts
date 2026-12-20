// assess.ts — assessment of caller-supplied current context, stored receipt
// freshness/eligibility states and authorized exceptions (SPEC-0208).
// Consumers: analyze.ts; evaluateReceipt remains query assessment data only
// (never approval or an enforced gate allow). Pure and effect-free.

import type {
  CurrentAssessment,
  DiagnosticSink,
  ExceptionView,
  NormalizedCurrent,
  NormalizedException,
  NormalizedReceipt,
  NormalizedRun,
  ReceiptView,
} from "./contract.ts"
import { SUPPORTED_EVIDENCE_SCHEMA_VERSION } from "./contract.ts"
import {
  compareText,
  isValidDigest,
  isValidTimestamp,
  packetRef,
  pushDiagnostic,
  pushFinding,
  receiptRef,
  sanitizeUntrustedText,
  scopeContainsScopeEntry,
  stringOrNull,
} from "./primitives.ts"

export function assessCurrent(current: NormalizedCurrent, sink: DiagnosticSink): CurrentAssessment {
  const fields = [...current.suppliedFields].sort(compareText)
  const issues: string[] = []
  let subjectState: "supplied" | "unknown" | "invalid" = "unknown"
  if (current.subject) {
    const s = current.subject
    const bad =
      !isValidDigest(s.reviewedSubjectDigest) ||
      (s.workingTreeDigest !== null && !isValidDigest(s.workingTreeDigest)) ||
      (s.base !== null && s.base.trim().length === 0) ||
      (s.head !== null && s.head.trim().length === 0)
    if (bad) {
      subjectState = "invalid"
      issues.push("invalid-current-subject")
      pushFinding(
        sink,
        "invalid_current_context",
        "supplied current subject is malformed (reviewed_subject_digest and optional working_tree_digest must be sha256)",
        { ref: "current:subject" },
      )
    } else {
      subjectState = "supplied"
    }
  }
  let policyState: "supplied" | "unknown" | "invalid" = "unknown"
  if (current.policyDigest !== null) {
    if (isValidDigest(current.policyDigest)) policyState = "supplied"
    else {
      policyState = "invalid"
      issues.push("invalid-current-policy")
      pushFinding(sink, "invalid_current_context", "supplied current policy_digest is not a sha256 digest", {
        ref: "current:policy",
      })
    }
  }
  let specState: "supplied" | "unknown" | "invalid" = "unknown"
  if (current.spec) {
    const spec = current.spec
    const bad = !stringOrNull(spec.id) || !isValidDigest(spec.digest)
    if (bad) {
      specState = "invalid"
      issues.push("invalid-current-spec")
      pushFinding(
        sink,
        "invalid_current_context",
        "supplied current spec requires a non-empty id and sha256 digest",
        { ref: "current:spec" },
      )
    } else {
      specState = "supplied"
    }
  }
  let authorityState: "supplied" | "partial" | "unknown" = "unknown"
  if (current.trustedProducers !== null) authorityState = "partial"
  if (current.requiredChecks !== null) authorityState = "partial"
  if (current.authorizedExceptions !== null) authorityState = "partial"
  if (
    current.trustedProducers !== null &&
    current.requiredChecks !== null &&
    current.authorizedExceptions !== null
  ) {
    authorityState = "supplied"
  }
  if (current.requiredChecks !== null) {
    if (current.requiredChecks.some((entry) => typeof entry !== "string" || entry.length === 0)) {
      issues.push("invalid-current-required-checks")
      pushFinding(
        sink,
        "invalid_current_context",
        "supplied current required_checks must contain non-empty check ids",
        { ref: "current:required_checks" },
      )
    }
    const seen = new Set<string>()
    for (const id of current.requiredChecks) {
      if (seen.has(id)) {
        issues.push("duplicate-current-required-check")
        pushFinding(sink, "invalid_current_context", `supplied current required_checks repeats '${id}'`, {
          ref: "current:required_checks",
          predicate: id,
        })
      }
      seen.add(id)
    }
  }
  if (current.trustedProducers !== null) {
    if (current.trustedProducers.some((entry) => typeof entry !== "string" || entry.length === 0)) {
      issues.push("invalid-current-trusted-producers")
      pushFinding(
        sink,
        "invalid_current_context",
        "supplied current trusted_producers must contain non-empty producer identities",
        { ref: "current:trusted_producers" },
      )
    }
  }
  if (current.now !== null && !isValidTimestamp(current.now)) {
    issues.push("invalid-current-now")
    pushFinding(sink, "invalid_current_context", "supplied current now is not a valid timestamp", {
      ref: "current:now",
    })
  }
  return {
    current,
    suppliedFields: fields,
    subjectState,
    policyState,
    specState,
    scopeState:
      current.spec && Array.isArray(current.spec.scope) && current.spec.scope.length > 0
        ? "supplied"
        : "unknown",
    authorityState,
    nowState: current.now !== null ? "supplied" : "unknown",
    issues,
  }
}

function describeReceiptState(reasons: string[]): {
  state: string
  freshness: "current" | "stale" | "unknown"
} {
  const invalidReasons = [
    "invalid-receipt",
    "invalid-lineage",
    "unsupported-version",
    "invalid-evidence",
    "invalid-result",
  ]
  const staleReasons = ["stale-subject", "stale-policy", "stale-packet-subject", "stale-packet-policy", "stale-spec", "missing-input", "mismatched-input"]
  const unknownReasons = [
    "missing-current-subject",
    "missing-current-policy",
    "missing-current-spec",
    "invalid-current-subject",
    "invalid-current-policy",
    "invalid-current-spec",
  ]
  const ineligibleReasons = ["untrusted-producer", "missing-trusted-producers"]
  let freshness: "current" | "stale" | "unknown" = "current"
  let state = "eligible"
  if (reasons.some((reason) => invalidReasons.includes(reason))) {
    state = "invalid"
    freshness = "unknown"
  } else if (reasons.some((reason) => staleReasons.includes(reason))) {
    state = "stale"
    freshness = "stale"
  } else if (reasons.some((reason) => unknownReasons.includes(reason))) {
    state = "unknown"
    freshness = "unknown"
  } else if (reasons.some((reason) => ineligibleReasons.includes(reason))) {
    state = "ineligible"
    freshness = "unknown"
  } else if (reasons.length > 0) {
    state = "ineligible"
    freshness = "unknown"
  }
  return { state, freshness }
}

export function evaluateReceipt(
  receipt: NormalizedReceipt,
  run: NormalizedRun,
  assessment: CurrentAssessment,
  sink: DiagnosticSink,
): ReceiptView {
  const ref = receiptRef(run.runId, receipt.id)
  const reasons: string[] = []
  const staleFields: string[] = []
  const current = assessment.current

  if (receipt.issue) {
    if (receipt.issue === "unsupported-version") reasons.push("unsupported-version")
    else if (receipt.issue === "invalid-lineage") reasons.push("invalid-lineage")
    else if (receipt.issue === "corrupt" || receipt.issue === "digest-mismatch" || receipt.issue === "invalid-json") {
      reasons.push("corrupt-record")
    } else if (receipt.issue === "missing") reasons.push("missing-receipt")
    else reasons.push("invalid-receipt")
    pushFinding(sink, `invalid_receipt`, `${ref}: stored receipt issue (${receipt.issue}): ${receipt.issueDetail ?? "invalid"}`, {
      ref,
      runId: run.runId,
    })
  }
  if (receipt.schemaVersion !== null && receipt.schemaVersion !== SUPPORTED_EVIDENCE_SCHEMA_VERSION) {
    reasons.push("unsupported-version")
    pushFinding(
      sink,
      "unsupported_version",
      `${ref}: unsupported evidence schema_version ${JSON.stringify(receipt.schemaVersion)}`,
      { ref, runId: run.runId },
    )
  }
  if (!receipt.structuralOk) {
    reasons.push("invalid-receipt")
    pushFinding(
      sink,
      "invalid_receipt",
      `${ref}: receipt failed structural validation (${receipt.structuralErrors.join(", ") || "invalid"})`,
      { ref, runId: run.runId },
    )
  }
  if (receipt.lineage && receipt.lineage.status === "invalid-lineage") {
    reasons.push("invalid-lineage")
    pushFinding(
      sink,
      "invalid_lineage",
      `${ref}: receipt lineage is invalid (${receipt.lineage.detail ?? "invalid-lineage"})`,
      { ref, runId: run.runId },
    )
  }

  // Receipt-supplied claims of subject/policy vs caller-supplied current facts.
  if (assessment.subjectState === "supplied" && current.subject) {
    if (receipt.subjectTree !== null && receipt.subjectTree !== current.subject.reviewedSubjectDigest) {
      reasons.push("stale-subject")
      staleFields.push("receipt.subject.tree")
    }
  } else if (assessment.subjectState === "unknown") {
    reasons.push("missing-current-subject")
  } else {
    reasons.push("invalid-current-subject")
  }
  if (assessment.policyState === "supplied" && current.policyDigest) {
    if (receipt.policyDigest !== null && receipt.policyDigest !== current.policyDigest) {
      reasons.push("stale-policy")
      staleFields.push("receipt.policy_digest")
    }
  } else if (assessment.policyState === "unknown") {
    reasons.push("missing-current-policy")
  } else {
    reasons.push("invalid-current-policy")
  }
  if (assessment.specState === "unknown") reasons.push("missing-current-spec")
  else if (assessment.specState === "invalid") reasons.push("invalid-current-spec")

  // Trust authority must be caller-supplied; storage/structural validity never uplifts it.
  if (current.trustedProducers === null) {
    reasons.push("missing-trusted-producers")
  } else {
    const producerKey =
      receipt.producerName !== null && receipt.producerVersion !== null
        ? `${receipt.producerName}@${receipt.producerVersion}`
        : null
    if (!producerKey || !current.trustedProducers.includes(producerKey)) {
      reasons.push("untrusted-producer")
      pushDiagnostic(sink, "untrusted-producer", `${ref}: producer ${producerKey ?? "unknown"} is not in the caller-supplied trusted-producer set`, {
        ref,
        runId: run.runId,
      })
    }
  }

  for (const code of receipt.contextErrors) {
    if (code === "stale_subject") {
      if (!reasons.includes("stale-subject")) reasons.push("stale-subject")
      if (!staleFields.includes("receipt.subject.tree")) staleFields.push("receipt.subject.tree")
    } else if (code === "policy_mismatch") {
      if (!reasons.includes("stale-policy")) reasons.push("stale-policy")
      if (!staleFields.includes("receipt.policy_digest")) staleFields.push("receipt.policy_digest")
    } else if (code === "missing_input") {
      if (!reasons.includes("missing-input")) reasons.push("missing-input")
    } else if (code === "mismatched_input") {
      if (!reasons.includes("mismatched-input")) reasons.push("mismatched-input")
    } else if (code === "untrusted_producer") {
      // already handled above
    } else if (
      code === "malformed_receipt" ||
      code === "unknown_field" ||
      code === "malformed_id" ||
      code === "malformed_created_at" ||
      code === "missing_producer" ||
      code === "malformed_subject" ||
      code === "malformed_inputs" ||
      code === "malformed_policy_digest" ||
      code === "malformed_results" ||
      code === "invalid_evidence_basis" ||
      code === "invalid_derived_from" ||
      code === "unsupported_schema_version" ||
      code === "duplicate_predicate" ||
      code === "invalid_result"
    ) {
      if (!reasons.includes("invalid-receipt")) reasons.push("invalid-receipt")
    }
  }

  // Compare packet claims with caller-supplied current facts (freshness/applicability).
  if (run.packet) {
    const packet = run.packet
    if (packet.issue) {
      if (!reasons.includes("invalid-packet")) reasons.push("invalid-packet")
      pushFinding(sink, "invalid_packet", `${packetRef(run.runId)}: stored packet failed validation (${packet.issue})`, {
        ref: packetRef(run.runId),
        runId: run.runId,
      })
    }
    if (current.subject && assessment.subjectState === "supplied") {
      if (
        packet.subject?.reviewedSubjectDigest !== null &&
        packet.subject?.reviewedSubjectDigest !== undefined &&
        packet.subject.reviewedSubjectDigest !== current.subject.reviewedSubjectDigest
      ) {
        if (!reasons.includes("stale-packet-subject")) reasons.push("stale-packet-subject")
        staleFields.push("packet.subject.reviewed_subject_digest")
      }
      if (
        current.subject.base !== null &&
        packet.subject?.base !== null &&
        packet.subject?.base !== undefined &&
        packet.subject.base !== current.subject.base
      ) {
        if (!reasons.includes("stale-packet-subject")) reasons.push("stale-packet-subject")
        staleFields.push("packet.subject.base")
      }
      if (
        current.subject.head !== null &&
        packet.subject?.head !== null &&
        packet.subject?.head !== undefined &&
        packet.subject.head !== current.subject.head
      ) {
        if (!reasons.includes("stale-packet-subject")) reasons.push("stale-packet-subject")
        staleFields.push("packet.subject.head")
      }
      if (
        current.subject.workingTreeDigest !== null &&
        packet.subject?.workingTreeDigest !== null &&
        packet.subject?.workingTreeDigest !== undefined &&
        packet.subject.workingTreeDigest !== current.subject.workingTreeDigest
      ) {
        if (!reasons.includes("stale-packet-subject")) reasons.push("stale-packet-subject")
        staleFields.push("packet.subject.working_tree_digest")
      }
    }
    if (current.policyDigest && assessment.policyState === "supplied") {
      if (packet.policyDigest !== null && packet.policyDigest !== current.policyDigest) {
        if (!reasons.includes("stale-packet-policy")) reasons.push("stale-packet-policy")
        staleFields.push("packet.policy_digest")
      }
    }
    if (current.spec && assessment.specState === "supplied") {
      if (
        packet.spec?.id !== null &&
        packet.spec?.id !== undefined &&
        packet.spec.id !== current.spec.id
      ) {
        if (!reasons.includes("stale-spec")) reasons.push("stale-spec")
        staleFields.push("packet.spec.id")
      }
      if (
        packet.spec?.digest !== null &&
        packet.spec?.digest !== undefined &&
        packet.spec.digest !== current.spec.digest
      ) {
        if (!reasons.includes("stale-spec")) reasons.push("stale-spec")
        staleFields.push("packet.spec.digest")
      }
    }
  }

  const classified = describeReceiptState(reasons)
  const assessmentEligible = reasons.length === 0 && classified.state === "eligible"
  if (assessmentEligible) {
    pushDiagnostic(sink, "stored-evidence-not-enforced", `${ref}: stored receipt is assessment-eligible only; provenance ${receipt.provenance.level} never supplies enforced authorization`, {
      ref,
      runId: run.runId,
    })
  }
  return {
    receipt: { ...receipt, subjectTree: receipt.subjectTree, policyDigest: receipt.policyDigest },
    ref,
    state: assessmentEligible ? "eligible" : classified.state,
    reasons: [...new Set(reasons)].sort(compareText),
    freshness: assessmentEligible ? "current" : classified.freshness,
    assessmentEligible,
    enforceEligible: false,
    observationCount: receipt.results.length,
  }
}

export function evaluateExceptions(
  assessment: CurrentAssessment,
  sink: DiagnosticSink,
): ExceptionView[] {
  const current = assessment.current
  const raw = current.authorizedExceptions ?? []
  const views: ExceptionView[] = []
  raw.forEach((exception, index) => {
    const ref = `exception:${index}:${exception.predicate || "unknown"}`
    const reasons: string[] = []
    let state: ExceptionView["state"] = "valid-scoped"
    const badShape =
      exception.predicate.length === 0 ||
      !isValidDigest(exception.subjectDigest) ||
      !isValidDigest(exception.specDigest) ||
      exception.scope.length === 0 ||
      exception.scope.some((entry) => entry.length === 0) ||
      exception.reason.length === 0 ||
      exception.authorizedBy.length === 0 ||
      (exception.expiresAt !== null && !isValidTimestamp(exception.expiresAt))
    if (badShape) {
      state = "invalid"
      reasons.push("invalid-exception")
      pushFinding(
        sink,
        "invalid_exception",
        `${ref}: authorized exception is malformed (requires predicate, sha256 subject/spec digests, non-empty scope/reason/authorized_by and valid expires_at)`,
        { ref, predicate: exception.predicate || null },
      )
    } else if (
      assessment.subjectState !== "supplied" ||
      assessment.policyState !== "supplied" ||
      assessment.specState !== "supplied" ||
      !current.subject ||
      !current.spec
    ) {
      state = "unverified"
      if (assessment.subjectState === "unknown") reasons.push("missing-current-subject")
      else if (assessment.subjectState === "invalid") reasons.push("invalid-current-subject")
      if (assessment.policyState === "unknown") reasons.push("missing-current-policy")
      else if (assessment.policyState === "invalid") reasons.push("invalid-current-policy")
      if (assessment.specState === "unknown") reasons.push("missing-current-spec")
      else if (assessment.specState === "invalid") reasons.push("invalid-current-spec")
      reasons.push("exception-applicability-unknown")
    } else if (
      exception.subjectDigest !== current.subject.reviewedSubjectDigest ||
      exception.specDigest !== current.spec.digest
    ) {
      state = "mismatched"
      reasons.push("mismatched-exception")
      pushFinding(
        sink,
        "mismatched_exception",
        `${ref}: authorized exception does not match the supplied current subject/spec`,
        { ref, predicate: exception.predicate },
      )
    } else if (assessment.scopeState !== "supplied" || !current.spec.scope) {
      state = "unverified"
      reasons.push("missing-current-scope")
      reasons.push("exception-applicability-unknown")
    } else if (!exception.scope.every((entry) => scopeContainsScopeEntry(current.spec?.scope ?? null, entry))) {
      state = "mismatched"
      reasons.push("mismatched-exception")
      pushFinding(
        sink,
        "mismatched_exception",
        `${ref}: authorized exception scope is not contained in the supplied current spec scope`,
        { ref, predicate: exception.predicate },
      )
    }
    if (state === "valid-scoped" && exception.expiresAt !== null) {
      if (assessment.nowState !== "supplied" || !current.now) {
        state = "unverified"
        reasons.push("missing-now")
      } else if (isValidTimestamp(current.now) && isValidTimestamp(exception.expiresAt)) {
        const expires = Date.parse(exception.expiresAt)
        const now = Date.parse(current.now)
        if (expires <= now) {
          state = "expired"
          reasons.push("exception-expired")
          pushFinding(
            sink,
            "exception_expired",
            `${ref}: authorized exception for predicate '${exception.predicate}' expired at ${exception.expiresAt}`,
            { ref, predicate: exception.predicate },
          )
        }
      } else {
        state = "unverified"
        reasons.push("invalid-now")
      }
    }
    views.push({
      index,
      ref,
      exception,
      state,
      reasons: [...new Set(reasons)].sort(compareText),
      predicate: exception.predicate,
      subjectDigest: isValidDigest(exception.subjectDigest) ? exception.subjectDigest : null,
      specDigest: isValidDigest(exception.specDigest) ? exception.specDigest : null,
      scope: [...exception.scope],
      reasonText: sanitizeUntrustedText(exception.reason, 160),
      authorizedByText: sanitizeUntrustedText(exception.authorizedBy, 80),
      expiresAt: exception.expiresAt,
    })
  })
  return views.sort((left, right) => compareText(left.ref, right.ref))
}
