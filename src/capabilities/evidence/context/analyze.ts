// analyze.ts — reconciliation, predicate/binding/obligation/required-check
// derivation and the shared catalog analysis pipeline (SPEC-0208). Consumers:
// projections.ts and handover.ts (via analyze). Pure and effect-free; relative
// imports only.

import type {
  BindingView,
  CatalogAnalysis,
  ContextCatalogInput,
  CurrentAssessment,
  DiagnosticSink,
  ExceptionView,
  NormalizedCurrent,
  NormalizedFilters,
  NormalizedObligation,
  NormalizedRun,
  Observation,
  ObligationView,
  PredicateResolution,
  ReceiptView,
  RequiredPredicateView,
  RunAnalysis,
} from "./contract.ts"
import { DEFAULT_LIST_LIMIT } from "./contract.ts"
import { normalizeCurrent, normalizeFilters } from "./normalize.ts"
import { assessCurrent, evaluateExceptions, evaluateReceipt } from "./assess.ts"
import {
  ACK_ID,
  bindingRef,
  compareText,
  normalizeResultOutcome,
  obligationRef,
  packetRef,
  predicateRef,
  pushDiagnostic,
  pushFinding,
  receiptRef,
  runRef,
  sanitizeUntrustedText,
  scopeContainsScopeEntry,
  sortDiagnostics,
  stableJson,
} from "./primitives.ts"

function observationSuggestion(state: string, predicate: string, reasons: string[]): string | null {
  switch (state) {
    case "pass":
      return null
    case "failed":
      return `resolve failed required evidence for predicate '${predicate}' and re-observe the current subject/policy`
    case "missing":
      return `provide current observed evidence for predicate '${predicate}' or an explicit scoped authorized exception`
    case "stale":
      return `re-run '${predicate}' against the current subject/policy and supply fresh current context`
    case "unknown":
      return `supply current subject/policy/spec facts (${reasons.join(", ") || "unknown"}) and an eligible observation for '${predicate}'`
    case "ineligible":
      return `resolve ineligibility (${reasons.join(", ") || "ineligible"}) and provide caller-supplied authority for '${predicate}'`
    case "not_applicable":
      return `binding predicate '${predicate}' reported not_applicable; caller must confirm applicability or bind another predicate`
    case "requires_approval":
      return `caller approval required for scoped exception on '${predicate}'; query status is never approval`
    case "error":
      return `predicate '${predicate}' reported error; re-run the check and re-observe`
    default:
      return `inspect evidence for predicate '${predicate}' (${state})`
  }
}

function reconcilePredicates(
  run: NormalizedRun,
  observations: Observation[],
  sink: DiagnosticSink,
): void {
  const grouped = new Map<string, Observation[]>()
  for (const observation of observations) {
    const list = grouped.get(observation.predicate) ?? []
    list.push(observation)
    grouped.set(observation.predicate, list)
  }
  for (const [predicate, list] of grouped) {
    if (list.length > 1) {
      const outcomes = new Set(list.map((item) => item.result))
      if (outcomes.size > 1) {
        pushFinding(
          sink,
          "conflicting_predicate",
          `run ${run.runId}: predicate '${predicate}' has conflicting outcomes across stored receipts`,
          { ref: predicateRef(predicate), runId: run.runId, predicate },
        )
        for (const item of list) {
          item.state = "conflict"
          item.assessmentEligible = false
          if (!item.reasons.includes("conflicting-predicate")) item.reasons.push("conflicting-predicate")
          item.reasons.sort(compareText)
          item.suggestion = observationSuggestion(item.state, predicate, item.reasons)
        }
      } else {
        pushDiagnostic(
          sink,
          "duplicate-predicate",
          `run ${run.runId}: predicate '${predicate}' appears in multiple stored receipts; duplicate evidence is not treated as uniquely eligible`,
          { ref: predicateRef(predicate), runId: run.runId, predicate },
        )
        for (const item of list) {
          item.assessmentEligible = false
          if (!item.reasons.includes("duplicate-predicate")) item.reasons.push("duplicate-predicate")
          item.reasons.sort(compareText)
          if (item.state === "pass") item.state = "ineligible"
          item.applicability = "unknown"
          item.suggestion = observationSuggestion(item.state, predicate, item.reasons)
        }
      }
    }
  }
  // Packet-embedded receipts are claims; compare with stored receipts/results.
  if (run.packet && run.embeddedReceipts.length > 0) {
    const storedById = new Map(run.storedReceipts.map((receipt) => [receipt.id, receipt]))
    for (const embedded of run.embeddedReceipts) {
      const stored = storedById.get(embedded.id)
      if (!stored) {
        pushFinding(
          sink,
          "receipt_claim_conflict",
          `run ${run.runId}: packet-embedded receipt '${embedded.id}' has no matching stored receipt artifact`,
          { ref: receiptRef(run.runId, embedded.id), runId: run.runId },
        )
        continue
      }
      const storedMap = new Map(stored.results.map((result) => [result.id, result.result]))
      const embeddedMap = new Map(embedded.results.map((result) => [result.id, result.result]))
      for (const [predicate, outcome] of embeddedMap) {
        const storedOutcome = storedMap.get(predicate)
        if (storedOutcome === undefined || storedOutcome !== outcome) {
          pushFinding(
            sink,
            "receipt_claim_conflict",
            `run ${run.runId}: packet-embedded claim for predicate '${predicate}' disagrees with stored receipt '${embedded.id}'`,
            { ref: receiptRef(run.runId, embedded.id), runId: run.runId, predicate },
          )
        }
      }
    }
  }
  // Deduplicate identical observation entries while retaining deterministic order.
  // (Observations are already per receipt/result; no mutation of inputs occurs.)
}

function selectRuns(analysisInput: {
  runs: RunAnalysis[]
  filters: NormalizedFilters
}): RunAnalysis[] {
  let selected = analysisInput.runs.filter((entry) => {
    if (analysisInput.filters.run && entry.run.runId !== analysisInput.filters.run) return false
    if (analysisInput.filters.spec) {
      const specId = entry.run.packet?.spec?.id ?? null
      if (specId !== analysisInput.filters.spec) return false
    }
    return true
  })
  selected = selected.slice().sort((left, right) => compareText(left.run.runId, right.run.runId))
  return selected
}

function resolvePredicate(
  predicate: string,
  observations: Observation[],
  exceptions: ExceptionView[],
  sink: DiagnosticSink,
  context: { obligationId?: string | null } = {},
): PredicateResolution {
  const predicateObs = observations.filter((item) => item.predicate === predicate)
  const eligible = predicateObs.filter(
    (item) => item.assessmentEligible && ["pass", "failed", "unknown", "error", "not_applicable"].includes(item.state),
  )
  const waiver = exceptions.find((entry) => entry.predicate === predicate && entry.state === "valid-scoped") ?? null
  if (predicateObs.length === 0) {
    const reasons = ["missing-predicate-observation"]
    if (waiver) reasons.push("missing-observation-not-waived")
    return {
      predicate,
      state: "missing",
      result: null,
      reasons: reasons.sort(compareText),
      suggestion: observationSuggestion("missing", predicate, reasons),
      observation: null,
      receiptRef: null,
      waiver: null,
      conflict: false,
      missing: true,
      failed: false,
    }
  }
  if (eligible.length > 0) {
    const outcomes = new Set(eligible.map((item) => item.result))
    if (outcomes.size > 1) {
      pushFinding(
        sink,
        "conflicting_predicate",
        `predicate '${predicate}' has conflicting eligible outcomes across stored receipts`,
        { ref: predicateRef(predicate), predicate, obligationId: context.obligationId ?? null },
      )
      return {
        predicate,
        state: "conflict",
        result: null,
        reasons: ["conflicting-predicate-observation"],
        suggestion: `conflicting eligible observations for '${predicate}'; re-observe one current result`,
        observation: null,
        receiptRef: null,
        waiver: null,
        conflict: true,
        missing: false,
        failed: false,
      }
    }
    const chosen = eligible
      .slice()
      .sort(
        (left, right) =>
          compareText(left.runId, right.runId) || compareText(left.receiptId, right.receiptId),
      )[0] as Observation
    let state = chosen.state
    const reasons = [...chosen.reasons]
    if (eligible.length > 1) {
      pushDiagnostic(
        sink,
        "deduped-predicate-observation",
        `predicate '${predicate}' appeared in ${eligible.length} eligible observations; deterministic reference selected`,
        { ref: chosen.ref, predicate, obligationId: context.obligationId ?? null },
      )
    }
    if (state === "failed" && waiver) {
      state = "requires_approval"
      reasons.push("authorized-exception")
    }
    if (state === "failed" && !waiver) {
      pushFinding(
        sink,
        "predicate_failed",
        `required predicate '${predicate}' failed (red) in ${chosen.ref}`,
        { ref: chosen.ref, predicate, obligationId: context.obligationId ?? null },
      )
    }
    return {
      predicate,
      state,
      result: chosen.result,
      reasons: [...new Set(reasons)].sort(compareText),
      suggestion: observationSuggestion(state, predicate, reasons),
      observation: chosen,
      receiptRef: chosen.receiptRef,
      waiver,
      conflict: false,
      missing: false,
      failed: state === "failed",
    }
  }
  const chosen = predicateObs
    .slice()
    .sort(
      (left, right) =>
        compareText(left.runId, right.runId) ||
        compareText(left.receiptId, right.receiptId) ||
        compareText(left.predicate, right.predicate),
    )[0] as Observation
  let state = chosen.state
  const reasons = [...chosen.reasons]
  if (state === "failed" && waiver) {
    state = "requires_approval"
    reasons.push("authorized-exception")
  }
  if (state === "failed" && !waiver) {
    pushFinding(
      sink,
      "predicate_failed",
      `required predicate '${predicate}' failed (red) in ${chosen.ref}`,
      { ref: chosen.ref, predicate, obligationId: context.obligationId ?? null },
    )
  }
  if (state === "missing") {
    pushFinding(
      sink,
      "missing_predicate_evidence",
      `required predicate '${predicate}' has no stored observation`,
      { ref: predicateRef(predicate), predicate, obligationId: context.obligationId ?? null },
    )
  }
  return {
    predicate,
    state,
    result: chosen.result,
    reasons: [...new Set(reasons)].sort(compareText),
    suggestion: observationSuggestion(state, predicate, reasons),
    observation: chosen,
    receiptRef: chosen.receiptRef,
    waiver,
    conflict: false,
    missing: state === "missing",
    failed: state === "failed",
  }
}

function evaluateBindings(
  obligation: NormalizedObligation,
  current: NormalizedCurrent,
  assessment: CurrentAssessment,
  sink: DiagnosticSink,
): BindingView[] {
  const bindings = current.bindings.filter((binding) => binding.obligation === obligation.id)
  const views: BindingView[] = []
  for (const binding of bindings) {
    const ref = bindingRef(obligation.id, binding.predicate)
    const reasons: string[] = []
    let state: BindingView["state"] = "approved"
    if (binding.confirmed !== true) {
      reasons.push(binding.confirmed === false ? "unconfirmed-binding" : "missing-binding-confirmation")
    }
    if (binding.confirmed === true && (!binding.confirmedBy || binding.confirmedBy.trim().length === 0)) {
      reasons.push("missing-binding-confirmation")
    }
    if (binding.predicate.trim().length === 0) reasons.push("invalid-binding")
    if (binding.scope !== null && binding.scope.length > 0) {
      if (assessment.scopeState !== "supplied" || !current.spec?.scope) {
        reasons.push("missing-current-scope")
      } else if (!binding.scope.every((entry) => scopeContainsScopeEntry(current.spec?.scope ?? null, entry))) {
        reasons.push("binding-scope-mismatch")
        pushFinding(
          sink,
          "binding_scope_mismatch",
          `${ref}: approved binding scope is not contained in the supplied current spec scope`,
          { ref, obligationId: obligation.id, predicate: binding.predicate },
        )
      }
    }
    if (reasons.length > 0) state = "ineligible"
    views.push({
      ref,
      obligation: obligation.id,
      predicate: binding.predicate,
      manualConfirmed: binding.confirmed === true && Boolean(binding.confirmedBy && binding.confirmedBy.trim()),
      confirmedBy: binding.confirmedBy ? sanitizeUntrustedText(binding.confirmedBy, 80) : null,
      state,
      reasons: [...new Set(reasons)].sort(compareText),
      scope: binding.scope ? [...binding.scope] : null,
    })
  }
  return views.sort((left, right) => compareText(left.ref, right.ref))
}

function deriveObligations(selected: RunAnalysis[], current: NormalizedCurrent, sink: DiagnosticSink): NormalizedObligation[] {
  if (current.obligations.length > 0) {
    const seen = new Map<string, NormalizedObligation>()
    const result: NormalizedObligation[] = []
    for (const obligation of current.obligations) {
      if (obligation.id.trim().length === 0) {
        pushFinding(sink, "invalid_obligation", "caller-supplied obligation has an empty id", {
          ref: "obligation:",
        })
        continue
      }
      const existing = seen.get(obligation.id)
      if (existing) {
        if (existing.kind !== obligation.kind || existing.statement !== obligation.statement) {
          pushFinding(
            sink,
            "obligation_conflict",
            `duplicate obligation id '${obligation.id}' carries conflicting kind/statement`,
            { ref: obligationRef(obligation.id), obligationId: obligation.id },
          )
        } else {
          pushDiagnostic(
            sink,
            "deduped-obligation",
            `duplicate identical obligation '${obligation.id}' was deduplicated`,
            { ref: obligationRef(obligation.id), obligationId: obligation.id },
          )
        }
        continue
      }
      seen.set(obligation.id, obligation)
      result.push(obligation)
    }
    return result.sort((left, right) => compareText(left.id, right.id))
  }
  // No explicit obligations: project existing packet spec criteria as AC obligations.
  const derived = new Map<string, NormalizedObligation>()
  for (const entry of selected) {
    const criteria = entry.run.packet?.spec?.criteria ?? []
    for (const criterion of criteria) {
      if (!ACK_ID.test(criterion.id)) continue
      const obligation: NormalizedObligation = {
        id: criterion.id,
        kind: "AC",
        statement: null,
        task: null,
        spec: entry.run.packet?.spec?.id ?? null,
        source: "packet-spec-criterion",
      }
      const existing = derived.get(criterion.id)
      if (existing && (existing.spec !== obligation.spec)) {
        pushFinding(
          sink,
          "obligation_conflict",
          `packet spec criteria '${criterion.id}' conflict across selected runs`,
          { ref: obligationRef(criterion.id), obligationId: criterion.id },
        )
        continue
      }
      if (!existing) derived.set(criterion.id, obligation)
    }
  }
  return [...derived.values()].sort((left, right) => compareText(left.id, right.id))
}

function evaluateObligations(
  obligations: NormalizedObligation[],
  observations: Observation[],
  exceptions: ExceptionView[],
  current: NormalizedCurrent,
  assessment: CurrentAssessment,
  selected: RunAnalysis[],
  sink: DiagnosticSink,
): ObligationView[] {
  const views: ObligationView[] = []
  const knownIds = new Set(obligations.map((item) => item.id))
  for (const binding of current.bindings) {
    if (!knownIds.has(binding.obligation)) {
      pushDiagnostic(
        sink,
        "ignored-binding-without-obligation",
        `binding for predicate '${binding.predicate}' targets unknown obligation '${binding.obligation}'; no requirement is invented`,
        { ref: bindingRef(binding.obligation, binding.predicate), obligationId: binding.obligation, predicate: binding.predicate },
      )
    }
  }
  for (const obligation of obligations) {
    const ref = obligationRef(obligation.id)
    const bindings = evaluateBindings(obligation, current, assessment, sink)
    const approved = bindings.filter((binding) => binding.state === "approved")
    const unapproved = bindings.filter((binding) => binding.state !== "approved")
    const resultBase = {
      ref,
      obligation,
      bindings,
      chosenBinding: null as BindingView | null,
      resolution: null as PredicateResolution | null,
      state: "unresolved",
      reasons: [] as string[],
      suggestion: null as string | null,
      verified: false,
      pending: true,
      assessmentEligible: false,
      enforceEligible: false as const,
      waiver: null as ExceptionView | null,
      affectedRuns: [] as string[],
    }
    if (approved.length === 0) {
      const reasons = unapproved.length === 0
        ? ["missing-approved-manual-binding"]
        : unapproved.flatMap((binding) => binding.reasons)
      resultBase.reasons = [...new Set(reasons)].sort(compareText)
      resultBase.suggestion = `provide an approved manual confirmed binding for obligation '${obligation.id}'`
      views.push(resultBase as ObligationView)
      continue
    }
    const uniquePredicates = [...new Set(approved.map((binding) => binding.predicate))]
    if (uniquePredicates.length > 1) {
      pushFinding(
        sink,
        "binding_conflict",
        `obligation '${obligation.id}' has conflicting approved bindings (${uniquePredicates.join(", ")})`,
        { ref, obligationId: obligation.id },
      )
      resultBase.state = "conflict"
      resultBase.reasons = ["conflicting-approved-bindings"]
      resultBase.suggestion = `resolve conflicting approved bindings for obligation '${obligation.id}'`
      views.push(resultBase as ObligationView)
      continue
    }
    if (approved.length > 1) {
      pushDiagnostic(
        sink,
        "deduped-binding",
        `obligation '${obligation.id}' repeats an identical approved binding; deduplicated`,
        { ref, obligationId: obligation.id, predicate: uniquePredicates[0] ?? null },
      )
    }
    const chosen = approved[0] as BindingView
    const resolution = resolvePredicate(chosen.predicate, observations, exceptions, sink, {
      obligationId: obligation.id,
    })
    resultBase.chosenBinding = chosen
    resultBase.resolution = resolution
    resultBase.state = resolution.state
    resultBase.reasons = resolution.reasons
    resultBase.suggestion = resolution.suggestion
    resultBase.waiver = resolution.waiver
    resultBase.verified = resolution.state === "pass"
    resultBase.pending = resolution.state !== "pass"
    resultBase.assessmentEligible = resolution.state === "pass"
    resultBase.enforceEligible = false
    const runIds = new Set<string>()
    if (resolution.observation) runIds.add(resolution.observation.runId)
    for (const run of selected) {
      if (run.observations.some((item) => item.predicate === chosen.predicate)) runIds.add(run.run.runId)
    }
    resultBase.affectedRuns = [...runIds].sort(compareText)
    views.push(resultBase as ObligationView)
  }
  return views.sort((left, right) => compareText(left.obligation.id, right.obligation.id))
}

function evaluateRequiredPredicates(
  current: NormalizedCurrent,
  selected: RunAnalysis[],
  observations: Observation[],
  exceptions: ExceptionView[],
  sink: DiagnosticSink,
): RequiredPredicateView[] {
  const raw = current.requiredChecks
  if (raw === null) return []
  const ids = [...new Set(raw)].sort(compareText)
  const views: RequiredPredicateView[] = []
  for (const id of ids) {
    const ref = `required-check:${id}`
    let checkDefined = true
    let checkRequired = true
    if (selected.length === 0) {
      checkDefined = false
      checkRequired = false
    } else {
      for (const entry of selected) {
        const checks = entry.run.packet?.checks ?? []
        const check = checks.find((item) => item.id === id)
        if (!check) {
          checkDefined = false
          pushFinding(
            sink,
            "missing_required_check_definition",
            `caller-required check '${id}' has no definition in stored packet for run ${entry.run.runId}`,
            { ref, runId: entry.run.runId, predicate: id },
          )
          continue
        }
        if (!check.required) {
          checkRequired = false
          pushFinding(
            sink,
            "check_definition_mismatch",
            `caller-required check '${id}' is marked optional in packet for run ${entry.run.runId}`,
            { ref, runId: entry.run.runId, predicate: id },
          )
        }
      }
    }
    const resolution = resolvePredicate(id, observations, exceptions, sink)
    const state = resolution.state
    views.push({
      ref,
      id,
      state,
      reasons: resolution.reasons,
      suggestion: resolution.suggestion,
      resolution,
      checkDefined,
      checkRequired,
      assessmentEligible: state === "pass",
      enforceEligible: false,
      affectedRuns: resolution.observation ? [resolution.observation.runId] : [],
    })
  }
  return views
}

export function analyze(input: ContextCatalogInput): CatalogAnalysis {
  const sink: DiagnosticSink = { findings: [], diagnostics: [] }
  const current = normalizeCurrent(input)
  const assessment = assessCurrent(current, sink)
  const filters = normalizeFilters(input)
  const storePresent = input.storePresent === true
  const storeEmpty =
    storePresent &&
    (input.runs ?? []).length === 0 &&
    input.storeNonEmpty !== true
  if (!storePresent) {
    pushFinding(
      sink,
      "store_missing",
      "project-local evidence store .peritia/evidence is missing (read-only query; no initialization is performed)",
      { ref: "store:.peritia/evidence" },
    )
  }
  if (input.truncated === true) {
    pushFinding(
      sink,
      "list_limit_exceeded",
      `store run listing exceeded the configured limit (${input.limit ?? DEFAULT_LIST_LIMIT}); list is truncated`,
      { ref: "store:.peritia/evidence" },
    )
  }
  for (const issue of input.storeIssues ?? []) {
    pushFinding(sink, issue.code, issue.detail, { ref: "store:.peritia/evidence" })
  }
  const orphanList = Array.isArray(input.orphans)
    ? input.orphans.slice().sort((left, right) => compareText(left.path, right.path))
    : []
  for (const orphan of orphanList) {
    pushDiagnostic(sink, "orphan-temp-file", `temporary orphan artifact present at ${orphan.path} (reported only, never auto-deleted)`, {
      ref: orphan.path,
    })
  }

  const runMap = new Map<string, RunAnalysis>()
  const runsRaw = Array.isArray(input.runs) ? input.runs : []
  for (const run of runsRaw) {
    if (!run || typeof run.runId !== "string" || run.runId.length === 0) {
      pushFinding(sink, "invalid_run_record", "run entry is missing a valid run id", { ref: "run:" })
      continue
    }
    const existing = runMap.get(run.runId)
    if (existing) {
      const same = stableJson(existing.run) === stableJson(run)
      if (same) {
        pushDiagnostic(sink, "deduped-run", `duplicate identical run record '${run.runId}' was deduplicated`, {
          ref: runRef(run.runId),
          runId: run.runId,
        })
      } else {
        pushFinding(sink, "conflicting_run", `duplicate run id '${run.runId}' carries conflicting records`, {
          ref: runRef(run.runId),
          runId: run.runId,
        })
      }
      continue
    }
    const issueCodes: string[] = []
    const runState = (() => {
      if (run.issue) {
        const issue = run.issue
        const code = issue === "incomplete-run" || issue === "missing"
          ? "incomplete_run"
          : issue === "unsupported-version"
            ? "unsupported_version"
            : issue === "invalid-lineage"
              ? "invalid_lineage"
              : issue === "invalid-packet"
                ? "invalid_packet"
                : issue === "unsafe-path"
                  ? "unsafe_path"
                  : issue === "invalid-name" || issue === "invalid-run"
                    ? "invalid_run_record"
                    : "corrupt_record"
        issueCodes.push(code)
        pushFinding(sink, code, `run ${run.runId}: ${run.detail ?? issue}`, {
          ref: runRef(run.runId),
          runId: run.runId,
        })
        return issue === "incomplete-run" || issue === "missing" ? "incomplete" : "invalid"
      }
      if (run.status !== "complete") {
        const status = run.status
        const code = status === "incomplete-run" || status === "missing"
          ? "incomplete_run"
          : status === "unsupported-version"
            ? "unsupported_version"
            : status === "invalid-lineage"
              ? "invalid_lineage"
              : status === "unsafe-path" || status === "invalid-name" || status === "invalid-run"
                ? "invalid_run_record"
                : "corrupt_record"
        issueCodes.push(code)
        pushFinding(sink, code, `run ${run.runId}: ${run.detail ?? run.reason ?? status}`, {
          ref: runRef(run.runId),
          runId: run.runId,
        })
        return status === "incomplete-run" || status === "missing" ? "incomplete" : "invalid"
      }
      if (run.packet && run.packet.issue) {
        issueCodes.push("invalid_packet")
        pushFinding(sink, "invalid_packet", `run ${run.runId}: ${run.packet.issue}`, {
          ref: packetRef(run.runId),
          runId: run.runId,
        })
        return "invalid"
      }
      if (!run.packet) {
        issueCodes.push("missing_packet")
        pushFinding(sink, "missing_packet", `run ${run.runId}: stored packet is missing`, {
          ref: packetRef(run.runId),
          runId: run.runId,
        })
        return "invalid"
      }
      return "complete"
    })()
    const receiptViews: ReceiptView[] = []
    for (const receipt of run.storedReceipts) {
      receiptViews.push(evaluateReceipt(receipt, run, assessment, sink))
    }
    const observations: Observation[] = []
    for (const view of receiptViews) {
      const receipt = view.receipt
      for (const result of receipt.results) {
        const baseState = (() => {
          if (!view.assessmentEligible) return view.state
          if (result.result === "pass") return "pass"
          if (result.result === "fail") return "failed"
          if (result.result === "unknown") return "unknown"
          if (result.result === "error") return "error"
          if (result.result === "not_applicable") return "not_applicable"
          return "invalid"
        })()
        const state = view.state === "invalid" ? "invalid" : baseState
        if (result.result === "invalid") {
          pushFinding(
            sink,
            "invalid_result",
            `${view.ref}: receipt result for predicate '${result.id}' has an invalid outcome`,
            { ref: `${view.ref}#${result.id}`, runId: run.runId, predicate: result.id },
          )
        }
        observations.push({
          ref: `${view.ref}#${result.id}`,
          predicateRef: predicateRef(result.id),
          runId: run.runId,
          predicate: result.id,
          result: normalizeResultOutcome(result.result),
          message: result.message !== null ? sanitizeUntrustedText(result.message, 200) : null,
          receiptId: receipt.id,
          receiptRef: view.ref,
          source: receipt.source,
          evidenceBasis: receipt.evidenceBasis,
          provenance: receipt.provenance,
          structuralOk: receipt.structuralOk,
          contextOk: receipt.contextErrors.length === 0,
          contextErrors: [...receipt.contextErrors],
          lineStatus: receipt.lineage?.status ?? "none",
          derivedFrom: receipt.lineage?.parentId ?? null,
          execution: receipt.execution,
          inputs: receipt.inputs,
          subjectTree: receipt.subjectTree,
          policyDigest: receipt.policyDigest,
          assessmentEligible: view.assessmentEligible,
          enforceEligible: false,
          state,
          freshness: view.freshness,
          applicability: view.freshness === "current" && view.assessmentEligible ? "applicable" : "unknown",
          reasons: view.reasons,
          staleFields: [],
          suggestion: observationSuggestion(state, result.id, view.reasons),
        })
      }
    }
    reconcilePredicates(run, observations, sink)
    for (const orphan of run.orphans ?? []) {
      pushDiagnostic(sink, "orphan-temp-file", `temporary orphan artifact present at ${orphan.path} (reported only, never auto-deleted)`, {
        ref: orphan.path,
        runId: run.runId,
      })
    }
    runMap.set(run.runId, {
      run,
      ref: runRef(run.runId),
      state: runState,
      issueCodes: [...new Set(issueCodes)].sort(compareText),
      receiptViews,
      observations,
      embeddedClaims: run.embeddedReceipts ?? [],
      orphanPaths: (Array.isArray(run.orphans) ? run.orphans : []).map(
        (item: { path: string; kind: string | null; size: number | null }) => item.path,
      ),
    })
  }

  const runs = [...runMap.values()].sort((left, right) => compareText(left.run.runId, right.run.runId))
  const selected = selectRuns({ runs, filters })
  const exceptions = evaluateExceptions(assessment, sink)
  const allObservations = selected.flatMap((entry) => entry.observations)
  const obligations = evaluateObligations(
    deriveObligations(selected, current, sink),
    allObservations,
    exceptions,
    current,
    assessment,
    selected,
    sink,
  )
  const requiredPredicates = evaluateRequiredPredicates(
    current,
    selected,
    allObservations,
    exceptions,
    sink,
  )
  // Missing observations for obligations/required predicates are findings.
  for (const obligation of obligations) {
    if (obligation.resolution && obligation.resolution.missing) {
      pushFinding(
        sink,
        "missing_predicate_evidence",
        `required obligation '${obligation.obligation.id}' binding predicate '${obligation.resolution.predicate}' has no stored observation`,
        { ref: obligation.ref, obligationId: obligation.obligation.id, predicate: obligation.resolution.predicate },
      )
    }
  }
  for (const required of requiredPredicates) {
    if (required.resolution && required.resolution.missing) {
      pushFinding(
        sink,
        "missing_predicate_evidence",
        `required check '${required.id}' has no stored observation`,
        { ref: required.ref, predicate: required.id },
      )
    }
  }
  // Apply explicit task filter to obligation projections; report empty filters explicitly.
  let visibleObligations = obligations
  if (filters.task) {
    visibleObligations = visibleObligations.filter((view) => view.obligation.task === filters.task)
    if (visibleObligations.length === 0) {
      pushFinding(sink, "filter_no_match", `no obligations match task filter '${filters.task}'`, {
        ref: `task:${filters.task}`,
      })
    }
  }
  const requestedRunExists = filters.run
    ? runs.some((entry) => entry.run.runId === filters.run)
    : false
  if (filters.run && storePresent && !requestedRunExists) {
    pushFinding(
      sink,
      "run_missing",
      `requested run '${filters.run}' is not present in the evidence store`,
      { ref: runRef(filters.run), runId: filters.run },
    )
  }
  if (filters.spec && storePresent && selected.length === 0) {
    pushFinding(sink, "filter_no_match", `no stored runs match spec filter '${filters.spec}'`, {
      ref: `spec:${filters.spec}`,
    })
  }
  if (filters.obligation && !obligations.some((view) => view.obligation.id === filters.obligation)) {
    pushFinding(sink, "obligation_missing", `requested obligation '${filters.obligation}' was not found in the projection`, {
      ref: obligationRef(filters.obligation),
      obligationId: filters.obligation,
    })
  }
  if (filters.predicate) {
    const known =
      allObservations.some((item) => item.predicate === filters.predicate) ||
      requiredPredicates.some((item) => item.id === filters.predicate) ||
      obligations.some(
        (view) =>
          view.chosenBinding?.predicate === filters.predicate ||
          view.bindings.some((binding) => binding.predicate === filters.predicate),
      )
    if (!known) {
      pushFinding(sink, "predicate_missing", `requested predicate '${filters.predicate}' was not found in the projection`, {
        ref: predicateRef(filters.predicate),
        predicate: filters.predicate,
      })
    }
  }
  // Required unknowns gather absent context/authority and non-eligible pending state.
  const unknowns: Array<{ code: string; ref: string; detail: string }> = []
  const pushUnknown = (code: string, ref: string, detail: string): void => {
    if (!unknowns.some((item) => item.code === code && item.ref === ref && item.detail === detail)) {
      unknowns.push({ code, ref, detail })
    }
  }
  if (!storePresent) pushUnknown("store-missing", "store:.peritia/evidence", "store was not observed; no records can be verified")
  if (storeEmpty) pushUnknown("store-empty", "store:.peritia/evidence", "store is present but contains no runs")
  if (filters.run && storePresent && !requestedRunExists) {
    pushUnknown("run-unavailable", runRef(filters.run), `requested run '${filters.run}' was not found`)
  }
  if (assessment.subjectState === "unknown") pushUnknown("missing-current-subject", "current:subject", "current subject was not supplied; applicability is unknown")
  if (assessment.subjectState === "invalid") pushUnknown("invalid-current-subject", "current:subject", "supplied current subject is invalid")
  if (assessment.policyState === "unknown") pushUnknown("missing-current-policy", "current:policy", "current policy digest was not supplied; freshness/authority context is unknown")
  if (assessment.policyState === "invalid") pushUnknown("invalid-current-policy", "current:policy", "supplied current policy digest is invalid")
  if (assessment.specState === "unknown") pushUnknown("missing-current-spec", "current:spec", "current spec identity/digest was not supplied; spec applicability is unknown")
  if (assessment.specState === "invalid") pushUnknown("invalid-current-spec", "current:spec", "supplied current spec identity is invalid")
  if (current.trustedProducers === null) pushUnknown("missing-trusted-producers", "current:trusted_producers", "caller-supplied trusted producers were not supplied; receipts are ineligible")
  if (current.requiredChecks === null) pushUnknown("missing-required-checks", "current:required_checks", "caller-supplied required checks were not supplied; required predicate coverage is unknown")
  if (current.authorizedExceptions === null) pushUnknown("missing-authorized-exceptions", "current:authorized_exceptions", "caller-supplied authorized exceptions were not supplied; no exception is in force")
  if (current.now === null) pushUnknown("missing-now", "current:now", "caller-supplied current time was not supplied; expiring exceptions cannot be evaluated")
  if (exceptions.some((entry) => entry.exception.expiresAt !== null) && current.now === null) {
    pushUnknown("missing-now", "current:now", "an expiring exception requires a valid explicit current time")
  }
  if (current.obligations.length === 0 && requiredPredicates.length === 0) {
    pushUnknown("no-obligations-or-required-checks", "current", "no caller obligations/bindings or required checks were supplied and none were derived from packet criteria")
  }
  for (const obligation of visibleObligations) {
    if (obligation.state !== "pass") {
      pushUnknown(
        `obligation-${obligation.state}`,
        obligation.ref,
        `obligation '${obligation.obligation.id}' is ${obligation.state} (${obligation.reasons.join(", ") || "unverified"})`,
      )
    }
  }
  for (const required of requiredPredicates) {
    if (required.state !== "pass") {
      pushUnknown(
        `required-predicate-${required.state}`,
        required.ref,
        `required predicate '${required.id}' is ${required.state} (${required.reasons.join(", ") || "unverified"})`,
      )
    }
  }
  for (const exception of exceptions) {
    if (exception.state !== "valid-scoped") {
      pushUnknown(`exception-${exception.state}`, exception.ref, `authorized exception for '${exception.predicate}' is ${exception.state} (${exception.reasons.join(", ")})`)
    }
  }
  unknowns.sort(
    (left, right) =>
      compareText(left.code, right.code) || compareText(left.ref, right.ref) || compareText(left.detail, right.detail),
  )
  const predicateMap = new Map<string, Observation[]>()
  for (const observation of allObservations) {
    const list = predicateMap.get(observation.predicate) ?? []
    list.push(observation)
    predicateMap.set(observation.predicate, list)
  }
  return {
    input,
    current,
    currentAssessment: assessment,
    filters,
    storePresent,
    storeEmpty,
    runs,
    selected,
    exceptions,
    obligations: visibleObligations,
    requiredPredicates,
    findings: sortDiagnostics(sink.findings),
    diagnostics: sortDiagnostics(sink.diagnostics),
    requiredUnknowns: unknowns,
    orphans: orphanList,
    allObservations,
    predicateMap,
  }
}
