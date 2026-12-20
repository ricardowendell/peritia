// handover.ts — bounded handover context projection, section budgeting and
// truncation (SPEC-0208). Consumers: the context.ts compatibility barrel.
// Pure and effect-free; relative imports only.

import type {
  BoundedContextProjection,
  CatalogAnalysis,
  ContextBudget,
  ContextCatalogInput,
  ContextWorking,
  ObligationView,
  RequiredPredicateView,
} from "./contract.ts"
import {
  DEFAULT_CONTEXT_MAX_BYTES,
  EXCLUDED_BY_DEFAULT,
  UNTRUSTED_DATA_NOTICE,
} from "./contract.ts"
import { analyze } from "./analyze.ts"
import {
  baseResult,
  currentSummary,
  verifiedRecords,
  visibleObligations,
  visibleRequired,
} from "./projections.ts"
import { renderContextMarkdown } from "./render.ts"
import {
  codePointLength,
  compareText,
  isRecord,
  sanitizeUntrustedText,
  utf8ByteLength,
} from "./primitives.ts"

function contextPendingRecord(view: ObligationView): Record<string, unknown> {
  const statement = view.obligation.statement
  const observation = view.resolution?.observation ?? null
  return {
    obligation: {
      id: view.obligation.id,
      ref: view.ref,
      kind: view.obligation.kind,
      source: view.obligation.source,
      task: view.obligation.task,
      spec: view.obligation.spec,
      statement_untrusted: statement !== null ? sanitizeUntrustedText(statement, 160) : null,
      statement_is_untrusted_data: true,
    },
    state: view.state,
    reasons: view.reasons,
    suggestion: view.suggestion,
    verified: view.verified,
    pending: view.pending,
    assessment_eligible: view.assessmentEligible,
    enforce_eligible: false,
    binding: view.chosenBinding
      ? {
          ref: view.chosenBinding.ref,
          predicate: view.chosenBinding.predicate,
          manual_confirmed: view.chosenBinding.manualConfirmed,
          confirmed_by: view.chosenBinding.confirmedBy,
          state: view.chosenBinding.state,
          reasons: view.chosenBinding.reasons,
        }
      : null,
    predicate: view.chosenBinding?.predicate ?? null,
    receipt_ref: observation?.receiptRef ?? null,
    observation: observation
      ? {
          ref: observation.ref,
          result: observation.result,
          state: observation.state,
          freshness: observation.freshness,
          applicability: observation.applicability,
          reasons: observation.reasons,
          assessment_eligible: observation.assessmentEligible,
          enforce_eligible: false,
        }
      : null,
    waiver: view.waiver
      ? { ref: view.waiver.ref, state: view.waiver.state, expires_at: view.waiver.expiresAt }
      : null,
    affected_runs: view.affectedRuns,
  }
}

function contextRequiredPredicateRecord(view: RequiredPredicateView): Record<string, unknown> {
  const observation = view.resolution?.observation ?? null
  return {
    id: view.id,
    ref: view.ref,
    state: view.state,
    reasons: view.reasons,
    suggestion: view.suggestion,
    check_defined: view.checkDefined,
    check_required: view.checkRequired,
    assessment_eligible: view.assessmentEligible,
    enforce_eligible: false,
    receipt_ref: observation?.receiptRef ?? null,
    observation: observation
      ? {
          ref: observation.ref,
          result: observation.result,
          state: observation.state,
          freshness: observation.freshness,
          applicability: observation.applicability,
          reasons: observation.reasons,
          assessment_eligible: observation.assessmentEligible,
          enforce_eligible: false,
        }
      : null,
    affected_runs: view.affectedRuns,
  }
}

function nextStepRecords(analysis: CatalogAnalysis): Array<{ code: string; ref: string; suggestion: string }> {
  const steps: Array<{ code: string; ref: string; suggestion: string }> = []
  const add = (code: string, ref: string, suggestion: string): void => {
    if (!steps.some((step) => step.code === code && step.ref === ref && step.suggestion === suggestion)) {
      steps.push({ code, ref, suggestion })
    }
  }
  if (!analysis.storePresent) {
    add("store-missing", "store:.peritia/evidence", "publish evidence explicitly with review-packet --store-publish or supply a project with a store; queries never initialize or write")
  }
  if (analysis.currentAssessment.subjectState !== "supplied") {
    add("supply-current-subject", "current:subject", "supply the current subject digest(s) in the explicit --current <json> input")
  }
  if (analysis.currentAssessment.policyState !== "supplied") {
    add("supply-current-policy", "current:policy", "supply the current policy_digest in the explicit --current <json> input")
  }
  if (analysis.currentAssessment.specState !== "supplied") {
    add("supply-current-spec", "current:spec", "supply the current spec id/digest/scope in the explicit --current <json> input")
  }
  if (analysis.current.trustedProducers === null) {
    add("supply-trusted-producers", "current:trusted_producers", "supply caller trusted_producers; stored receipts never uplift trust")
  }
  if (analysis.current.requiredChecks === null) {
    add("supply-required-checks", "current:required_checks", "supply caller required_checks so predicate coverage is not unknown")
  }
  if (analysis.current.now === null) {
    add("supply-now", "current:now", "supply an explicit valid current time when exceptions expire")
  }
  for (const obligation of visibleObligations(analysis)) {
    if (obligation.pending && obligation.suggestion) {
      add(`obligation-${obligation.state}`, obligation.ref, obligation.suggestion)
    }
  }
  for (const required of visibleRequired(analysis)) {
    if (required.state !== "pass" && required.suggestion) {
      add(`required-predicate-${required.state}`, required.ref, required.suggestion)
    }
  }
  for (const entry of analysis.exceptions) {
    if (entry.state !== "valid-scoped") {
      add(
        `exception-${entry.state}`,
        entry.ref,
        entry.state === "expired"
          ? "obtain a fresh scoped authorized exception or satisfy the predicate; expired exceptions never waive"
          : "verify the exception matches the supplied current subject/spec/scope and valid time",
      )
    }
  }
  if (steps.length === 0) {
    add(
      "re-observe",
      "current",
      "verify with the project's existing observation/gate path; this bounded context is read-only data, never approval",
    )
  }
  return steps.sort(
    (left, right) => compareText(left.code, right.code) || compareText(left.ref, right.ref) || compareText(left.suggestion, right.suggestion),
  )
}

function rationaleLines(analysis: CatalogAnalysis): string[] {
  const lines = [
    "Evidence queries project caller-supplied current context over stored artifacts; no repository source, raw logs or transcripts are read for this context.",
    "Stored receipts keep their original provenance; storage never uplifts trust and enforce_eligible stays false without a protected handover.",
    "Unknown, stale, pending, ineligible and requires_approval states are explicit; this context is never approval or an enforced gate allow.",
    UNTRUSTED_DATA_NOTICE,
  ]
  if (analysis.current.supplied) {
    lines.push(
      `Current context supplied fields: ${analysis.currentAssessment.suppliedFields.join(", ") || "none"}; subject=${analysis.currentAssessment.subjectState}, policy=${analysis.currentAssessment.policyState}, spec=${analysis.currentAssessment.specState}, authority=${analysis.currentAssessment.authorityState}.`,
    )
  } else {
    lines.push("No explicit current context was supplied; subject, policy, spec, required checks, trusted producers and time remain unknown.")
  }
  return lines
}

function buildContextProjection(
  analysis: CatalogAnalysis,
  working: ContextWorking,
  budget: { maxBytes: number | null; maxChars: number | null },
  rendered: { jsonBytes: number; jsonChars: number; markdownBytes: number; markdownChars: number; capExceeded: boolean },
): BoundedContextProjection {
  const allOmittedRefs = [...new Set(working.omitted.map((item) => item.ref))].sort(compareText)
  const omittedRefs = allOmittedRefs.slice(0, 20)
  return {
    ...baseResult("context", analysis),
    kind: "context",
    store: {
      path: ".peritia/evidence",
      present: analysis.storePresent,
      empty: analysis.storeEmpty,
    },
    filters: { ...analysis.filters },
    current: currentSummary(analysis),
    verified: working.verified,
    pending: working.pending,
    required_predicates: working.required_predicates,
    required_unknowns: analysis.requiredUnknowns,
    next_steps: working.next_steps,
    notes: working.notes,
    rationale: working.rationale,
    exclusions: EXCLUDED_BY_DEFAULT,
    untrusted_data_notice: UNTRUSTED_DATA_NOTICE,
    budget: {
      max_bytes: budget.maxBytes,
      max_chars: budget.maxChars,
      bytes: { json: rendered.jsonBytes, markdown: rendered.markdownBytes },
      chars: { json: rendered.jsonChars, markdown: rendered.markdownChars },
      truncated: working.omitted.length > 0,
      omitted_count: working.omitted.length,
      omitted_refs: omittedRefs,
      omitted_refs_truncated: allOmittedRefs.length > omittedRefs.length,
      required_unknowns_preserved: true,
      cap_exceeded: rendered.capExceeded,
      cap_exceeded_by_required_unknowns: rendered.capExceeded && analysis.requiredUnknowns.length > 0,
      cap_exceeded_by_envelope: rendered.capExceeded && analysis.requiredUnknowns.length === 0,
    },
  }
}

function compareBudget(text: string, budget: { maxBytes: number | null; maxChars: number | null }): {
  within: boolean
  bytes: number
  chars: number
} {
  const bytes = utf8ByteLength(text)
  const chars = codePointLength(text)
  const withinBytes = budget.maxBytes === null || bytes <= budget.maxBytes
  const withinChars = budget.maxChars === null || chars <= budget.maxChars
  return { within: withinBytes && withinChars, bytes, chars }
}

export function buildBoundedContext(
  input: ContextCatalogInput,
  budget: ContextBudget = {},
): {
  projection: BoundedContextProjection
  json: string
  markdown: string
  exitCode: 0 | 1
} {
  const analysis = analyze(input)
  const maxBytes =
    budget.maxBytes === undefined || budget.maxBytes === null
      ? DEFAULT_CONTEXT_MAX_BYTES
      : budget.maxBytes
  const maxChars = budget.maxChars === undefined || budget.maxChars === null ? null : budget.maxChars
  const caps = { maxBytes, maxChars }
  const workingObligations = visibleObligations(analysis)
  const workingRequired = visibleRequired(analysis)
  const working: ContextWorking = {
    verified: verifiedRecords(analysis),
    pending: workingObligations.filter((item) => item.pending).map(contextPendingRecord),
    required_predicates: workingRequired.map(contextRequiredPredicateRecord),
    notes: [],
    next_steps: nextStepRecords(analysis),
    rationale: rationaleLines(analysis),
    omitted: [],
  }
  // Notes are optional untrusted artifact text; sanitized and dropped first.
  for (const obligation of workingObligations) {
    if (obligation.obligation.statement !== null) {
      working.notes.push({
        ref: obligation.ref,
        text_untrusted: sanitizeUntrustedText(obligation.obligation.statement, 160),
        is_untrusted_data: true,
      })
    }
  }
  for (const exception of analysis.exceptions) {
    working.notes.push({
      ref: exception.ref,
      text_untrusted: `reason=${exception.reasonText}; authorized_by=${exception.authorizedByText}`,
      is_untrusted_data: true,
    })
  }
  for (const entry of analysis.selected) {
    for (const observation of entry.observations) {
      if (observation.message) {
        working.notes.push({
          ref: observation.ref,
          text_untrusted: sanitizeUntrustedText(observation.message, 160),
          is_untrusted_data: true,
        })
      }
    }
  }
  working.notes = working.notes
    .slice()
    .sort((left, right) => compareText(String(left.ref ?? ""), String(right.ref ?? "")) || compareText(String(left.text_untrusted ?? ""), String(right.text_untrusted ?? "")))

  const removeOne = (): boolean => {
    const sections: Array<"notes" | "rationale" | "verified" | "next_steps" | "pending" | "required_predicates"> = [
      "notes",
      "rationale",
      "next_steps",
      "required_predicates",
      "verified",
      "pending",
    ]
    for (const section of sections) {
      if (section === "rationale") {
        if (working.rationale.length > 0) {
          working.rationale.pop()
          working.omitted.push({ section, ref: "rationale", reason: "bounded-cap" })
          return true
        }
        continue
      }
      const list = working[section]
      if (Array.isArray(list) && list.length > 0) {
        const removed = list.pop() as Record<string, unknown>
        let ref = `${section}:item`
        if (section === "pending") {
          const obligation = isRecord(removed.obligation) ? removed.obligation : null
          if (obligation && typeof obligation.ref === "string") ref = obligation.ref
        } else if (typeof removed.ref === "string") {
          ref = removed.ref
        }
        working.omitted.push({ section, ref, reason: "bounded-cap" })
        return true
      }
    }
    return false
  }

  let rendered = { jsonBytes: 0, jsonChars: 0, markdownBytes: 0, markdownChars: 0, capExceeded: false }
  let projection: BoundedContextProjection = buildContextProjection(
    analysis,
    working,
    { maxBytes, maxChars },
    rendered,
  )
  let json = `${JSON.stringify(projection, null, 2)}\n`
  let markdown = renderContextMarkdown(projection, analysis)
  for (let iteration = 0; iteration < 10000; iteration += 1) {
    projection = buildContextProjection(analysis, working, { maxBytes, maxChars }, rendered)
    json = `${JSON.stringify(projection, null, 2)}\n`
    markdown = renderContextMarkdown(projection, analysis)
    const jsonCheck = compareBudget(json, caps)
    const markdownCheck = compareBudget(markdown, caps)
    const within = jsonCheck.within && markdownCheck.within
    const sizes = {
      jsonBytes: jsonCheck.bytes,
      jsonChars: jsonCheck.chars,
      markdownBytes: markdownCheck.bytes,
      markdownChars: markdownCheck.chars,
    }
    if (within) {
      if (
        rendered.capExceeded === false &&
        rendered.jsonBytes === sizes.jsonBytes &&
        rendered.jsonChars === sizes.jsonChars &&
        rendered.markdownBytes === sizes.markdownBytes &&
        rendered.markdownChars === sizes.markdownChars
      ) {
        break
      }
      rendered = { ...sizes, capExceeded: false }
      continue
    }
    if (removeOne()) {
      rendered = { ...sizes, capExceeded: false }
      continue
    }
    if (
      rendered.capExceeded === true &&
      rendered.jsonBytes === sizes.jsonBytes &&
      rendered.jsonChars === sizes.jsonChars &&
      rendered.markdownBytes === sizes.markdownBytes &&
      rendered.markdownChars === sizes.markdownChars
    ) {
      break
    }
    rendered = { ...sizes, capExceeded: true }
  }
  projection = buildContextProjection(analysis, working, { maxBytes, maxChars }, rendered)
  json = `${JSON.stringify(projection, null, 2)}\n`
  markdown = renderContextMarkdown(projection, analysis)
  return {
    projection,
    json,
    markdown,
    exitCode: projection.findings.length > 0 ? 1 : 0,
  }
}
