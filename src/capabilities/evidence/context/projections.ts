// projections.ts — output shaping and read-only status/list/show/explain/
// pending query projections (SPEC-0208). Consumers: the context.ts
// compatibility barrel and handover.ts. Pure and effect-free; relative imports
// only.

import type {
  CatalogAnalysis,
  ContextCatalogInput,
  EvidenceDiagnostic,
  Observation,
  ObligationView,
  QueryResult,
  RequiredPredicateView,
  RunAnalysis,
} from "./contract.ts"
import { CONTEXT_CONTRACT_VERSION, DEFAULT_LIST_LIMIT } from "./contract.ts"
import { analyze } from "./analyze.ts"
import {
  compareText,
  packetRef,
  predicateRef,
  pushFinding,
  receiptRef,
  sanitizeUntrustedText,
  sortDiagnostics,
} from "./primitives.ts"

// ---------------------------------------------------------------------------
// Output shaping helpers

function filterForRun(
  analysis: CatalogAnalysis,
  list: ReadonlyArray<EvidenceDiagnostic>,
): EvidenceDiagnostic[] {
  if (!analysis.filters.run) return list.slice()
  return list.filter((item) => item.runId === null || item.runId === analysis.filters.run)
}

export function baseResult(kind: string, analysis: CatalogAnalysis): QueryResult {
  return {
    kind,
    contract_version: CONTEXT_CONTRACT_VERSION,
    query_only: true,
    authorization: "none — assessment data only; never approval or an enforced gate allow",
    findings: filterForRun(analysis, analysis.findings),
    diagnostics: filterForRun(analysis, analysis.diagnostics),
  }
}

function runSummary(entry: RunAnalysis): Record<string, unknown> {
  const run = entry.run
  return {
    run_id: run.runId,
    ref: entry.ref,
    state: entry.state,
    status: run.status,
    reason: run.reason,
    issue_codes: entry.issueCodes,
    packet_id: run.packet?.id ?? null,
    packet_ref: run.manifest?.packetRef ?? (run.packet ? packetRef(run.runId) : null),
    spec_id: run.packet?.spec?.id ?? null,
    spec_digest: run.packet?.spec?.digest ?? null,
    subject_reviewed_digest: run.packet?.subject?.reviewedSubjectDigest ?? run.manifest?.subjectReviewedDigest ?? null,
    policy_digest: run.packet?.policyDigest ?? run.manifest?.policyDigest ?? null,
    collection_status: run.manifest?.collectionStatus ?? null,
    created_at: run.packet?.createdAt ?? run.manifest?.createdAt ?? null,
    receipt_count: run.storedReceipts.length,
    predicate_count: new Set(entry.observations.map((item) => item.predicate)).size,
    eligible_receipt_count: entry.receiptViews.filter((item) => item.assessmentEligible).length,
    details: run.detail,
  }
}

export function currentSummary(analysis: CatalogAnalysis): Record<string, unknown> {
  const assessment = analysis.currentAssessment
  const current = analysis.current
  return {
    supplied: current.supplied,
    supplied_fields: assessment.suppliedFields,
    subject_state: assessment.subjectState,
    subject: current.subject
      ? {
          base: current.subject.base,
          head: current.subject.head,
          working_tree_digest: current.subject.workingTreeDigest,
          reviewed_subject_digest: current.subject.reviewedSubjectDigest,
        }
      : null,
    policy_state: assessment.policyState,
    policy_digest: current.policyDigest,
    spec_state: assessment.specState,
    spec: current.spec
      ? { id: current.spec.id, digest: current.spec.digest, scope: current.spec.scope }
      : null,
    scope_state: assessment.scopeState,
    authority_state: assessment.authorityState,
    trusted_producers: current.trustedProducers,
    required_checks: current.requiredChecks,
    authorized_exception_count: current.authorizedExceptions?.length ?? 0,
    now_state: assessment.nowState,
    now: current.now,
    obligation_count: current.obligations.length,
    binding_count: current.bindings.length,
    issues: assessment.issues,
  }
}

function observationSummary(observation: Observation): Record<string, unknown> {
  return {
    result: observation.result,
    state: observation.state,
    freshness: observation.freshness,
    applicability: observation.applicability,
    assessment_eligible: observation.assessmentEligible,
    enforce_eligible: false,
    provenance: {
      level: observation.provenance.level,
      structural: observation.provenance.structural,
      allowlisted: observation.provenance.allowlisted,
      enforce_eligible: false,
    },
    evidence_basis: observation.evidenceBasis,
    lineage_status: observation.lineStatus,
    derived_from: observation.derivedFrom,
    reasons: observation.reasons,
    stale_fields: observation.staleFields,
    suggestion: observation.suggestion,
    receipt: {
      id: observation.receiptId,
      ref: observation.receiptRef,
      run_id: observation.runId,
      source: observation.source,
    },
    execution: observation.execution,
    inputs: observation.inputs,
    message_untrusted: observation.message,
    message_is_untrusted_data: true,
  }
}

function pendingRecord(view: ObligationView): Record<string, unknown> {
  const statement = view.obligation.statement
  return {
    obligation: {
      id: view.obligation.id,
      ref: view.ref,
      kind: view.obligation.kind,
      source: view.obligation.source,
      task: view.obligation.task,
      spec: view.obligation.spec,
      statement_untrusted: statement !== null ? sanitizeUntrustedText(statement, 200) : null,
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
    observation: view.resolution?.observation ? observationSummary(view.resolution.observation) : null,
    waiver: view.waiver
      ? {
          ref: view.waiver.ref,
          state: view.waiver.state,
          reason_untrusted: view.waiver.reasonText,
          authorized_by_untrusted: view.waiver.authorizedByText,
          expires_at: view.waiver.expiresAt,
        }
      : null,
    affected_runs: view.affectedRuns,
  }
}

function requiredPredicateRecord(view: RequiredPredicateView): Record<string, unknown> {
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
    observation: view.resolution?.observation ? observationSummary(view.resolution.observation) : null,
    waiver: view.resolution?.waiver
      ? {
          ref: view.resolution.waiver.ref,
          state: view.resolution.waiver.state,
          expires_at: view.resolution.waiver.expiresAt,
        }
      : null,
    affected_runs: view.affectedRuns,
  }
}

// ---------------------------------------------------------------------------
// Projections: status / list / show / explain / pending

export function projectStatus(input: ContextCatalogInput): QueryResult {
  const analysis = analyze(input)
  const counts = {
    runs: analysis.runs.length,
    complete: analysis.runs.filter((entry) => entry.state === "complete").length,
    incomplete: analysis.runs.filter((entry) => entry.state === "incomplete").length,
    invalid: analysis.runs.filter((entry) => entry.state === "invalid").length,
    receipts: analysis.runs.reduce((total, entry) => total + entry.run.storedReceipts.length, 0),
    eligible_receipts: analysis.runs.reduce(
      (total, entry) => total + entry.receiptViews.filter((view) => view.assessmentEligible).length,
      0,
    ),
    obligations_pending: analysis.obligations.filter((item) => item.pending).length,
    required_predicates_not_passing: analysis.requiredPredicates.filter((item) => item.state !== "pass").length,
  }
  return {
    ...baseResult("status", analysis),
    store: {
      path: ".peritia/evidence",
      present: analysis.storePresent,
      empty: analysis.storeEmpty,
    },
    counts,
    runs: analysis.runs.map(runSummary),
    orphans: analysis.orphans,
    total: analysis.input.total ?? analysis.runs.length,
    limit: analysis.input.limit ?? null,
    truncated: analysis.input.truncated === true,
    current: currentSummary(analysis),
    required_unknowns: analysis.requiredUnknowns,
  }
}

export function projectList(input: ContextCatalogInput): QueryResult {
  const analysis = analyze(input)
  return {
    ...baseResult("list", analysis),
    store: {
      path: ".peritia/evidence",
      present: analysis.storePresent,
      empty: analysis.storeEmpty,
    },
    filters: { ...analysis.filters },
    total: analysis.input.total ?? analysis.runs.length,
    limit: analysis.input.limit ?? DEFAULT_LIST_LIMIT,
    truncated: analysis.input.truncated === true,
    runs: analysis.selected.map(runSummary),
    orphans: analysis.orphans,
    required_unknowns: analysis.requiredUnknowns,
  }
}

export function projectShow(input: ContextCatalogInput): QueryResult {
  const analysis = analyze(input)
  const runId = analysis.filters.run
  const entry = runId ? analysis.selected.find((item) => item.run.runId === runId) ?? null : null
  if (!runId) {
    pushFinding({ findings: analysis.findings, diagnostics: analysis.diagnostics }, "run_missing", "show requires an explicit --run <run-id>", {
      ref: "run:",
    })
  }
  const run = entry?.run ?? null
  return {
    ...baseResult("show", analysis),
    store: { path: ".peritia/evidence", present: analysis.storePresent },
    run: entry && run
      ? {
          run_id: run.runId,
          ref: entry.ref,
          state: entry.state,
          status: run.status,
          reason: run.reason,
          issue: run.issue,
          issue_kind: run.issueKind,
          detail: run.detail,
          marker: run.marker,
          manifest: run.manifest
            ? {
                layout_version: run.manifest.layoutVersion,
                status: run.manifest.status,
                collection_status: run.manifest.collectionStatus,
                created_at: run.manifest.createdAt,
                policy_digest: run.manifest.policyDigest,
                subject_reviewed_digest: run.manifest.subjectReviewedDigest,
                packet_ref: run.manifest.packetRef,
                receipt_entries: run.manifest.receiptEntries,
              }
            : null,
          packet: run.packet
            ? {
                id: run.packet.id,
                schema_version: run.packet.schemaVersion,
                created_at: run.packet.createdAt,
                subject: run.packet.subject,
                spec: run.packet.spec,
                policy_digest: run.packet.policyDigest,
                diff_files: run.packet.diffFiles,
                checks: run.packet.checks,
                exceptions_untrusted_claims: run.packet.exceptions.map((exception) => ({
                  predicate: exception.predicate,
                  subject_digest: exception.subjectDigest,
                  spec_digest: exception.specDigest,
                  scope: exception.scope,
                  reason_untrusted: sanitizeUntrustedText(exception.reason, 160),
                  authorized_by_untrusted: sanitizeUntrustedText(exception.authorizedBy, 80),
                  expires_at: exception.expiresAt,
                  is_claim: true,
                })),
                issue: run.packet.issue,
              }
            : null,
          receipts: entry.receiptViews.map((view) => ({
            id: view.receipt.id,
            ref: view.ref,
            source: view.receipt.source,
            state: view.state,
            freshness: view.freshness,
            assessment_eligible: view.assessmentEligible,
            enforce_eligible: false,
            reasons: view.reasons,
            producer:
              view.receipt.producerName !== null
                ? `${view.receipt.producerName}@${view.receipt.producerVersion ?? "unknown"}`
                : null,
            schema_version: view.receipt.schemaVersion,
            evidence_basis: view.receipt.evidenceBasis,
            subject_tree: view.receipt.subjectTree,
            policy_digest: view.receipt.policyDigest,
            inputs: view.receipt.inputs,
            lineage: view.receipt.lineage,
            provenance: {
              level: view.receipt.provenance.level,
              structural: view.receipt.provenance.structural,
              allowlisted: view.receipt.provenance.allowlisted,
              enforce_eligible: false,
            },
            execution: view.receipt.execution,
            grading: view.receipt.grading,
            exact_byte_digest: view.receipt.exactByteDigest,
            canonical_json_digest: view.receipt.canonicalJsonDigest,
            results: view.receipt.results.map((result) => {
              const observation = entry.observations.find(
                (item) => item.receiptId === view.receipt.id && item.predicate === result.id,
              )
              return {
                id: result.id,
                result: result.result,
                message_untrusted: result.message !== null ? sanitizeUntrustedText(result.message, 200) : null,
                message_is_untrusted_data: true,
                state: observation?.state ?? view.state,
                reasons: observation?.reasons ?? view.reasons,
              }
            }),
          })),
          predicates: [...new Set(entry.observations.map((item) => item.predicate))]
            .sort(compareText)
            .map((predicate) => ({
              predicate,
              ref: predicateRef(predicate),
              observations: entry.observations
                .filter((item) => item.predicate === predicate)
                .map(observationSummary),
            })),
          embedded_receipt_claims: entry.embeddedClaims.map((claim) => ({
            id: claim.id,
            source: "packet-embedded-claim",
            is_claim: true,
            results: claim.results.map((result) => ({
              id: result.id,
              result: result.result,
              message_untrusted: result.message !== null ? sanitizeUntrustedText(result.message, 200) : null,
            })),
          })),
          orphans: entry.orphanPaths,
        }
      : null,
    current: currentSummary(analysis),
    required_unknowns: analysis.requiredUnknowns,
  }
}

function traceRecord(
  view: ObligationView,
  analysis: CatalogAnalysis,
): Record<string, unknown> {
  const resolution = view.resolution
  const observation = resolution?.observation ?? null
  return {
    obligation: {
      id: view.obligation.id,
      ref: view.ref,
      kind: view.obligation.kind,
      source: view.obligation.source,
      statement_untrusted:
        view.obligation.statement !== null ? sanitizeUntrustedText(view.obligation.statement, 200) : null,
    },
    bindings: view.bindings.map((binding) => ({
      ref: binding.ref,
      predicate: binding.predicate,
      manual_confirmed: binding.manualConfirmed,
      confirmed_by_untrusted: binding.confirmedBy,
      state: binding.state,
      reasons: binding.reasons,
    })),
    binding: view.chosenBinding
      ? {
          ref: view.chosenBinding.ref,
          predicate: view.chosenBinding.predicate,
          manual_confirmed: view.chosenBinding.manualConfirmed,
          confirmed_by_untrusted: view.chosenBinding.confirmedBy,
          state: view.chosenBinding.state,
          reasons: view.chosenBinding.reasons,
        }
      : null,
    predicate: view.chosenBinding
      ? { id: view.chosenBinding.predicate, ref: predicateRef(view.chosenBinding.predicate) }
      : null,
    observation: observation
      ? {
          ref: observation.ref,
          result: observation.result,
          state: observation.state,
          freshness: observation.freshness,
          applicability: observation.applicability,
          evidence_basis: observation.evidenceBasis,
          lineage: {
            status: observation.lineStatus,
            derived_from: observation.derivedFrom,
          },
          inputs: observation.inputs,
          execution: observation.execution,
        }
      : null,
    receipt: observation
      ? {
          id: observation.receiptId,
          ref: observation.receiptRef,
          run_id: observation.runId,
          provenance: {
            level: observation.provenance.level,
            structural: observation.provenance.structural,
            allowlisted: observation.provenance.allowlisted,
            enforce_eligible: false,
          },
          assessment_eligible: observation.assessmentEligible,
          enforce_eligible: false,
        }
      : null,
    assessment: {
      state: view.state,
      reasons: view.reasons,
      assessment_eligible: view.assessmentEligible,
      enforce_eligible: false,
      authorization: "none",
      suggestion: view.suggestion,
      waiver: view.waiver ? { ref: view.waiver.ref, state: view.waiver.state, expires_at: view.waiver.expiresAt } : null,
    },
    ineligibility_reasons: view.reasons,
    state: view.state,
    suggestion: view.suggestion,
    current_authority: currentSummary(analysis).authority_state,
  }
}

export function projectExplain(input: ContextCatalogInput): QueryResult {
  const analysis = analyze(input)
  const obligationFilter = analysis.filters.obligation
  const predicateFilter = analysis.filters.predicate
  const forward = analysis.obligations
    .filter((view) => !obligationFilter || view.obligation.id === obligationFilter)
    .map((view) => traceRecord(view, analysis))
  const predicateIds = new Set<string>()
  for (const view of analysis.obligations) {
    if (view.chosenBinding) predicateIds.add(view.chosenBinding.predicate)
  }
  for (const entry of analysis.selected) {
    for (const observation of entry.observations) predicateIds.add(observation.predicate)
  }
  for (const required of analysis.requiredPredicates) predicateIds.add(required.id)
  const reverse = [...predicateIds]
    .sort(compareText)
    .filter((predicate) => !predicateFilter || predicate === predicateFilter)
    .map((predicate) => {
      const observations = analysis.allObservations
        .filter((item) => item.predicate === predicate)
        .sort(
          (left, right) =>
            compareText(left.runId, right.runId) || compareText(left.receiptId, right.receiptId),
        )
      const boundObligations = analysis.obligations
        .filter((view) => view.chosenBinding?.predicate === predicate || view.bindings.some((binding) => binding.predicate === predicate))
        .map((view) => ({
          obligation: view.obligation.id,
          ref: view.ref,
          state: view.state,
          binding_ref: view.chosenBinding?.ref ?? null,
          reasons: view.reasons,
        }))
      const requiredMatches = analysis.requiredPredicates
        .filter((item) => item.id === predicate)
        .map((item) => ({ id: item.id, ref: item.ref, state: item.state, reasons: item.reasons }))
      return {
        predicate,
        ref: predicateRef(predicate),
        receipts: [...new Set(observations.map((item) => `${item.runId}:${item.receiptId}`))].map((key) => {
          const [runId, id] = key.split(":")
          return { run_id: runId, receipt_id: id, ref: receiptRef(runId ?? null, id ?? "") }
        }),
        observations: observations.map(observationSummary),
        obligations: boundObligations,
        required_predicates: requiredMatches,
        assessment_eligible: observations.some((item) => item.assessmentEligible),
        enforce_eligible: false,
        ineligibility_reasons: [...new Set(observations.flatMap((item) => item.reasons))].sort(compareText),
      }
    })
  return {
    ...baseResult("explain", analysis),
    filters: { ...analysis.filters },
    direction: {
      forward: "obligation -> binding -> predicate -> observation/execution -> receipt -> assessment",
      reverse: "predicate -> observation/receipt -> obligation/required-check -> assessment",
    },
    forward,
    reverse,
    required_predicates: analysis.requiredPredicates.map(requiredPredicateRecord),
    current: currentSummary(analysis),
    required_unknowns: analysis.requiredUnknowns,
  }
}

export function projectPending(input: ContextCatalogInput): QueryResult {
  const analysis = analyze(input)
  const sink = { findings: analysis.findings, diagnostics: analysis.diagnostics }
  const obligations = visibleObligations(analysis)
  const requiredPredicates = visibleRequired(analysis)
  if (obligations.length === 0 && requiredPredicates.length === 0) {
    pushFinding(
      sink,
      "missing_obligations",
      "no obligations/bindings or required checks were supplied or derived from packet criteria; pending state is unresolved",
      { ref: "pending:" },
    )
  }
  const pending = obligations.filter((item) => item.pending)
  return {
    ...baseResult("pending", analysis),
    findings: sortDiagnostics(filterForRun(analysis, sink.findings)),
    filters: { ...analysis.filters },
    obligations: obligations.map(pendingRecord),
    pending: pending.map((view) => ({
      obligation: view.obligation.id,
      ref: view.ref,
      state: view.state,
      reasons: view.reasons,
      suggestion: view.suggestion,
      enforce_eligible: false,
    })),
    verified: verifiedRecords(analysis),
    required_predicates: requiredPredicates.map(requiredPredicateRecord),
    exceptions: analysis.exceptions.map((entry) => ({
      ref: entry.ref,
      predicate: entry.predicate,
      state: entry.state,
      reasons: entry.reasons,
      expires_at: entry.expiresAt,
      reason_untrusted: entry.reasonText,
      authorized_by_untrusted: entry.authorizedByText,
      is_authorization: false,
    })),
    current: currentSummary(analysis),
    required_unknowns: analysis.requiredUnknowns,
    counts: {
      obligations: obligations.length,
      satisfied: obligations.filter((item) => item.verified).length,
      pending: pending.length,
      required_predicates: requiredPredicates.length,
    },
  }
}

// ---------------------------------------------------------------------------
// Pending obligations, explain trace and verified records are shared with
// bounded context.

export function visibleObligations(analysis: CatalogAnalysis): ObligationView[] {
  let list = analysis.obligations
  if (analysis.filters.obligation) {
    list = list.filter((view) => view.obligation.id === analysis.filters.obligation)
  }
  if (analysis.filters.predicate) {
    list = list.filter(
      (view) =>
        view.chosenBinding?.predicate === analysis.filters.predicate ||
        view.bindings.some((binding) => binding.predicate === analysis.filters.predicate),
    )
  }
  return list
}

export function visibleRequired(analysis: CatalogAnalysis): RequiredPredicateView[] {
  if (!analysis.filters.predicate) return analysis.requiredPredicates
  return analysis.requiredPredicates.filter((item) => item.id === analysis.filters.predicate)
}

function compactVerifiedRecord(
  observation: Observation,
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    ...extra,
    predicate: observation.predicate,
    ref: observation.ref,
    result: observation.result,
    receipt_ref: observation.receiptRef,
    receipt_id: observation.receiptId,
    run_id: observation.runId,
    evidence_basis: observation.evidenceBasis,
    provenance: observation.provenance.level,
    lineage_status: observation.lineStatus,
    derived_from: observation.derivedFrom,
    freshness: observation.freshness,
    assessment_eligible: true,
    enforce_eligible: false,
  }
}

export function verifiedRecords(analysis: CatalogAnalysis): Array<Record<string, unknown>> {
  const seen = new Set<string>()
  const records: Array<Record<string, unknown>> = []
  const obligations = visibleObligations(analysis)
  const requiredPredicates = visibleRequired(analysis)
  for (const view of obligations) {
    if (view.state === "pass" && view.chosenBinding && view.resolution?.observation) {
      const obs = view.resolution.observation
      const key = `${obs.ref}:${view.chosenBinding.predicate}`
      if (seen.has(key)) continue
      seen.add(key)
      records.push(compactVerifiedRecord(obs, { obligation: view.obligation.id }))
    }
  }
  for (const required of requiredPredicates) {
    if (required.state === "pass" && required.resolution?.observation) {
      const obs = required.resolution.observation
      const key = `${obs.ref}:${required.id}`
      if (seen.has(key)) continue
      seen.add(key)
      records.push(compactVerifiedRecord(obs, { required_check: required.id }))
    }
  }
  for (const observation of analysis.allObservations) {
    if (analysis.filters.predicate && observation.predicate !== analysis.filters.predicate) continue
    if (analysis.filters.obligation) {
      const bound = obligations.some(
        (view) => view.chosenBinding?.predicate === observation.predicate,
      )
      if (!bound) continue
    }
    if (observation.state === "pass" && observation.assessmentEligible) {
      const key = `${observation.ref}:${observation.predicate}`
      if (seen.has(key)) continue
      seen.add(key)
      records.push(compactVerifiedRecord(observation))
    }
  }
  return records.sort((left, right) => {
    const leftRef = String(left.ref ?? "")
    const rightRef = String(right.ref ?? "")
    return compareText(leftRef, rightRef) || compareText(String(left.predicate ?? ""), String(right.predicate ?? ""))
  })
}
