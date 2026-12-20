// render.ts — deterministic Markdown/JSON rendering for query results and
// bounded handover context plus exit-code mapping (SPEC-0208). Consumers: the
// context.ts compatibility barrel and handover.ts. Pure and effect-free.

import type { BoundedContextProjection, CatalogAnalysis, QueryResult } from "./contract.ts"
import { escapeMarkdownData, isRecord, quoteUntrustedMarkdown } from "./primitives.ts"

export function renderContextMarkdown(
  projection: BoundedContextProjection,
  analysis: CatalogAnalysis,
): string {
  const lines: string[] = []
  lines.push("# Peritia evidence context (bounded handover, read-only assessment data)")
  lines.push("")
  lines.push("Query result only; never an approval or an enforced gate allow.")
  lines.push("")
  lines.push("## Store and current facts")
  lines.push("")
  lines.push(`- store: ${projection.store.path} (${projection.store.present ? (projection.store.empty ? "present, empty" : "present") : "missing"})`)
  const current = projection.current as Record<string, unknown>
  lines.push(`- current subject: ${String(current.subject_state)}`)
  lines.push(`- current policy: ${String(current.policy_state)}`)
  lines.push(`- current spec: ${String(current.spec_state)}`)
  lines.push(`- current authority: ${String(current.authority_state)}`)
  lines.push(`- current time: ${String(current.now_state)}`)
  lines.push(`- filters: run=${projection.filters.run ?? "any"}, spec=${projection.filters.spec ?? "any"}, task=${projection.filters.task ?? "any"}, obligation=${projection.filters.obligation ?? "any"}, predicate=${projection.filters.predicate ?? "any"}`)
  lines.push("")
  lines.push("## Required unknowns (always preserved)")
  lines.push("")
  if (projection.required_unknowns.length === 0) {
    lines.push("- none")
  } else {
    for (const unknown of projection.required_unknowns) {
      lines.push(`- [${unknown.code}] ${unknown.ref} — ${escapeMarkdownData(unknown.detail)}`)
    }
  }
  lines.push("")
  lines.push("## Pending obligations")
  lines.push("")
  if (projection.pending.length === 0) {
    lines.push("- none")
  } else {
    for (const record of projection.pending) {
      const obligation = record.obligation as Record<string, unknown>
      const binding = record.binding as Record<string, unknown> | null
      lines.push(
        `- ${escapeMarkdownData(obligation.ref)} state=${String(record.state)} reasons=${Array.isArray(record.reasons) ? record.reasons.join(",") : ""}${binding ? ` predicate=${escapeMarkdownData(binding.predicate)}` : ""}`,
      )
      if (typeof record.suggestion === "string") lines.push(`  - suggestion: ${escapeMarkdownData(record.suggestion)}`)
      if (typeof obligation.statement_untrusted === "string" && obligation.statement_untrusted.length > 0) {
        lines.push(quoteUntrustedMarkdown(obligation.statement_untrusted))
      }
    }
  }
  lines.push("")
  lines.push("## Required predicates")
  lines.push("")
  if (projection.required_predicates.length === 0) {
    lines.push("- none")
  } else {
    for (const record of projection.required_predicates) {
      lines.push(`- required-check:${escapeMarkdownData(record.id)} state=${String(record.state)} reasons=${Array.isArray(record.reasons) ? record.reasons.join(",") : ""}`)
      if (typeof record.suggestion === "string") lines.push(`  - suggestion: ${escapeMarkdownData(record.suggestion)}`)
    }
  }
  lines.push("")
  lines.push("## Verified (current assessment-eligible only)")
  lines.push("")
  if (projection.verified.length === 0) {
    lines.push("- none")
  } else {
    for (const record of projection.verified) {
      lines.push(
        `- predicate:${escapeMarkdownData(record.predicate)} result=${escapeMarkdownData(record.result)} ref=${escapeMarkdownData(record.ref)} receipt_ref=${escapeMarkdownData(record.receipt_ref)} provenance=${escapeMarkdownData(record.provenance)} assessment_eligible=true enforce_eligible=false`,
      )
    }
  }
  lines.push("")
  lines.push("## Next steps")
  lines.push("")
  if (projection.next_steps.length === 0) {
    lines.push("- none")
  } else {
    for (const step of projection.next_steps) {
      lines.push(`- [${step.code}] ${escapeMarkdownData(step.ref)} — ${escapeMarkdownData(step.suggestion)}`)
    }
  }
  lines.push("")
  lines.push("## Rationale")
  lines.push("")
  for (const line of projection.rationale) lines.push(`- ${escapeMarkdownData(line)}`)
  lines.push("")
  if (projection.notes.length > 0) {
    lines.push("## Untrusted artifact notes (data only)")
    lines.push("")
    for (const note of projection.notes) {
      lines.push(`- ${escapeMarkdownData(note.ref)} [untrusted data]`)
      if (typeof note.text_untrusted === "string" && note.text_untrusted.length > 0) {
        lines.push(quoteUntrustedMarkdown(note.text_untrusted))
      }
    }
    lines.push("")
  }
  lines.push("## Exclusions and truncation")
  lines.push("")
  lines.push(`- excluded by default: ${projection.exclusions.join("; ")}`)
  lines.push(`- untrusted data notice: ${escapeMarkdownData(projection.untrusted_data_notice)}`)
  lines.push(`- budget: max_bytes=${projection.budget.max_bytes ?? "none"}, max_chars=${projection.budget.max_chars ?? "none"}`)
  lines.push(`- truncated: ${projection.budget.truncated}; omitted_count=${projection.budget.omitted_count}; required_unknowns_preserved=${projection.budget.required_unknowns_preserved}; cap_exceeded=${projection.budget.cap_exceeded}; cap_exceeded_by_required_unknowns=${projection.budget.cap_exceeded_by_required_unknowns}; cap_exceeded_by_envelope=${projection.budget.cap_exceeded_by_envelope}`)
  if (projection.budget.omitted_refs.length > 0) {
    lines.push(`- omitted refs${projection.budget.omitted_refs_truncated ? " (sample)" : ""}: ${projection.budget.omitted_refs.map(escapeMarkdownData).join(", ")}`)
  }
  lines.push("")
  return `${lines.join("\n")}`
}

// ---------------------------------------------------------------------------
// Deterministic Markdown/JSON rendering for query results

export function renderResult(result: QueryResult, format: "json" | "markdown"): string {
  if (format === "json") return `${JSON.stringify(result, null, 2)}\n`
  const lines: string[] = []
  lines.push(`# Peritia evidence ${result.kind} (read-only assessment data)`)
  lines.push("")
  lines.push("Query result only; never an approval or an enforced gate allow.")
  lines.push("")
  const renderFindings = (label: string, list: unknown): void => {
    lines.push(`## ${label}`)
    lines.push("")
    const entries = Array.isArray(list) ? list : []
    if (entries.length === 0) lines.push("- none")
    else {
      for (const item of entries) {
        if (!isRecord(item)) continue
        lines.push(`- [${String(item.level ?? "finding")}] ${escapeMarkdownData(item.code)} ${escapeMarkdownData(item.ref ?? "")} — ${escapeMarkdownData(item.detail)}`)
      }
    }
    lines.push("")
  }
  if (result.kind === "status") {
    const store = result.store as Record<string, unknown>
    lines.push("## Store")
    lines.push("")
    lines.push(`- path: ${escapeMarkdownData(store.path)}`)
    lines.push(`- present: ${String(store.present)}; empty: ${String(store.empty)}`)
    const counts = result.counts as Record<string, unknown>
    lines.push(`- runs: ${String(counts.runs)} (complete ${String(counts.complete)}, incomplete ${String(counts.incomplete)}, invalid ${String(counts.invalid)})`)
    lines.push(`- receipts: ${String(counts.receipts)} (assessment-eligible ${String(counts.eligible_receipts)}, enforced-eligible 0)`)
    lines.push(`- obligations pending: ${String(counts.obligations_pending)}; required predicates not passing: ${String(counts.required_predicates_not_passing)}`)
    lines.push("")
    if (Array.isArray(result.runs)) {
      lines.push("## Runs")
      lines.push("")
      if (result.runs.length === 0) lines.push("- none")
      for (const run of result.runs) {
        if (!isRecord(run)) continue
        lines.push(`- ${escapeMarkdownData(run.ref)} state=${String(run.state)} status=${String(run.status)} spec=${escapeMarkdownData(run.spec_id ?? "unknown")} receipts=${String(run.receipt_count)}`)
      }
      lines.push("")
    }
    const current = result.current as Record<string, unknown>
    lines.push("## Current context")
    lines.push("")
    lines.push(`- supplied: ${String(current.supplied)}; subject=${String(current.subject_state)}; policy=${String(current.policy_state)}; spec=${String(current.spec_state)}; authority=${String(current.authority_state)}; now=${String(current.now_state)}`)
    lines.push("")
    if (Array.isArray(result.required_unknowns)) {
      lines.push("## Required unknowns")
      lines.push("")
      if (result.required_unknowns.length === 0) lines.push("- none")
      else {
        for (const unknown of result.required_unknowns) {
          if (!isRecord(unknown)) continue
          lines.push(`- [${escapeMarkdownData(unknown.code)}] ${escapeMarkdownData(unknown.ref)} — ${escapeMarkdownData(unknown.detail)}`)
        }
      }
      lines.push("")
    }
  } else if (result.kind === "list") {
    lines.push(`## Runs (${String(Array.isArray(result.runs) ? result.runs.length : 0)} shown; total=${String(result.total)}; limit=${String(result.limit)}; truncated=${String(result.truncated)})`)
    lines.push("")
    const runs = Array.isArray(result.runs) ? result.runs : []
    if (runs.length === 0) lines.push("- none")
    for (const run of runs) {
      if (!isRecord(run)) continue
      lines.push(`- ${escapeMarkdownData(run.run_id)} (${escapeMarkdownData(run.ref)}) state=${String(run.state)} status=${String(run.status)} spec=${escapeMarkdownData(run.spec_id ?? "unknown")} subject=${escapeMarkdownData(run.subject_reviewed_digest ?? "unknown")} policy=${escapeMarkdownData(run.policy_digest ?? "unknown")} receipts=${String(run.receipt_count)}`)
    }
    lines.push("")
    if (Array.isArray(result.orphans) && result.orphans.length > 0) {
      lines.push("## Orphans")
      lines.push("")
      for (const orphan of result.orphans) {
        if (!isRecord(orphan)) continue
        lines.push(`- ${escapeMarkdownData(orphan.path)} (reported only, never auto-deleted)`)
      }
      lines.push("")
    }
  } else if (result.kind === "show") {
    const run = result.run as Record<string, unknown> | null
    if (!run) {
      lines.push("## Run")
      lines.push("")
      lines.push("- missing or not selected")
      lines.push("")
    } else {
      lines.push(`## Run ${escapeMarkdownData(run.run_id)}`)
      lines.push("")
      lines.push(`- state: ${String(run.state)}; status: ${String(run.status)}`)
      const manifest = run.manifest as Record<string, unknown> | null
      if (manifest) {
        lines.push(`- manifest: layout=${escapeMarkdownData(manifest.layout_version)} status=${escapeMarkdownData(manifest.status)} collection=${escapeMarkdownData(manifest.collection_status ?? "unknown")} packet_ref=${escapeMarkdownData(manifest.packet_ref)}`)
        lines.push(`- manifest policy=${escapeMarkdownData(manifest.policy_digest)} subject=${escapeMarkdownData(manifest.subject_reviewed_digest)}`)
      }
      const packet = run.packet as Record<string, unknown> | null
      if (packet) {
        const subject = packet.subject as Record<string, unknown> | null
        const spec = packet.spec as Record<string, unknown> | null
        lines.push(`- packet: id=${escapeMarkdownData(packet.id)} schema=${escapeMarkdownData(packet.schema_version)} policy=${escapeMarkdownData(packet.policy_digest)}`)
        if (subject) {
          lines.push(`- subject: base=${escapeMarkdownData(subject.base ?? "null")} head=${escapeMarkdownData(subject.head ?? "null")} working_tree=${escapeMarkdownData(subject.workingTreeDigest)} reviewed=${escapeMarkdownData(subject.reviewedSubjectDigest)}`)
        }
        if (spec) {
          lines.push(`- spec: id=${escapeMarkdownData(spec.id)} digest=${escapeMarkdownData(spec.digest)}`)
        }
      }
      lines.push("")
      lines.push("## Receipts")
      lines.push("")
      const receipts = Array.isArray(run.receipts) ? run.receipts : []
      if (receipts.length === 0) lines.push("- none")
      for (const receipt of receipts) {
        if (!isRecord(receipt)) continue
        lines.push(`- ${escapeMarkdownData(receipt.id)} (${escapeMarkdownData(receipt.ref)}) state=${String(receipt.state)} provenance=${escapeMarkdownData((receipt.provenance as Record<string, unknown> | undefined)?.level)} assessment_eligible=${String(receipt.assessment_eligible)} enforce_eligible=false`)
        lines.push(`  - reasons: ${Array.isArray(receipt.reasons) ? receipt.reasons.join(", ") : ""}`)
        const results = Array.isArray(receipt.results) ? receipt.results : []
        for (const item of results) {
          if (!isRecord(item)) continue
          lines.push(`  - result ${escapeMarkdownData(item.id)}=${escapeMarkdownData(item.result)} state=${escapeMarkdownData(item.state)}`)
          if (typeof item.message_untrusted === "string" && item.message_untrusted.length > 0) {
            lines.push(quoteUntrustedMarkdown(item.message_untrusted))
          }
        }
      }
      lines.push("")
      if (Array.isArray(run.predicates) && run.predicates.length > 0) {
        lines.push("## Predicates")
        lines.push("")
        for (const predicate of run.predicates) {
          if (!isRecord(predicate)) continue
          const observations = Array.isArray(predicate.observations) ? predicate.observations : []
          for (const observation of observations) {
            if (!isRecord(observation)) continue
            const receipt = observation.receipt as Record<string, unknown>
            lines.push(`- ${escapeMarkdownData(predicate.predicate)} result=${escapeMarkdownData(observation.result)} state=${escapeMarkdownData(observation.state)} freshness=${escapeMarkdownData(observation.freshness)} assessment_eligible=${String(observation.assessment_eligible)} enforce_eligible=false receipt=${escapeMarkdownData(receipt.ref)}`)
            lines.push(`  - reasons: ${Array.isArray(observation.reasons) ? observation.reasons.join(", ") : ""}`)
          }
        }
        lines.push("")
      }
    }
  } else if (result.kind === "explain") {
    lines.push("## Forward trace")
    lines.push("")
    lines.push("obligation -> binding -> predicate -> observation/execution -> receipt -> assessment")
    lines.push("")
    const forward = Array.isArray(result.forward) ? result.forward : []
    if (forward.length === 0) lines.push("- none")
    for (const trace of forward) {
      if (!isRecord(trace)) continue
      const obligation = trace.obligation as Record<string, unknown>
      const binding = trace.binding as Record<string, unknown> | null
      const predicate = trace.predicate as Record<string, unknown> | null
      const observation = trace.observation as Record<string, unknown> | null
      const receipt = trace.receipt as Record<string, unknown> | null
      const assessment = trace.assessment as Record<string, unknown>
      lines.push(`- ${escapeMarkdownData(obligation.ref)} state=${String(trace.state)}`)
      lines.push(`  - binding: ${binding ? `${escapeMarkdownData(binding.ref)} manual_confirmed=${String(binding.manual_confirmed)} state=${String(binding.state)}` : "none"}`)
      lines.push(`  - predicate: ${predicate ? escapeMarkdownData(predicate.ref) : "none"}`)
      lines.push(`  - observation: ${observation ? `ref=${escapeMarkdownData(observation.ref)} result=${escapeMarkdownData(observation.result)} state=${escapeMarkdownData(observation.state)} freshness=${escapeMarkdownData(observation.freshness)} basis=${escapeMarkdownData(observation.evidence_basis)}` : "none"}`)
      lines.push(`  - receipt: ${receipt ? `id=${escapeMarkdownData(receipt.id)} ref=${escapeMarkdownData(receipt.ref)} provenance=${escapeMarkdownData((receipt.provenance as Record<string, unknown>).level)} assessment_eligible=${String(receipt.assessment_eligible)} enforce_eligible=false` : "none"}`)
      lines.push(`  - assessment: state=${escapeMarkdownData(assessment.state)} assess_eligible=${String(assessment.assessment_eligible)} enforce_eligible=false authorization=none`)
      lines.push(`  - ineligibility reasons: ${Array.isArray(trace.ineligibility_reasons) ? trace.ineligibility_reasons.join(", ") : ""}`)
      if (typeof trace.suggestion === "string") lines.push(`  - suggestion: ${escapeMarkdownData(trace.suggestion)}`)
    }
    lines.push("")
    lines.push("## Reverse traversal")
    lines.push("")
    lines.push("predicate -> observation/receipt -> obligation/required-check -> assessment")
    lines.push("")
    const reverse = Array.isArray(result.reverse) ? result.reverse : []
    if (reverse.length === 0) lines.push("- none")
    for (const entry of reverse) {
      if (!isRecord(entry)) continue
      const obligations = Array.isArray(entry.obligations) ? entry.obligations : []
      const required = Array.isArray(entry.required_predicates) ? entry.required_predicates : []
      lines.push(`- ${escapeMarkdownData(entry.ref)} assessment_eligible=${String(entry.assessment_eligible)} enforce_eligible=false`)
      lines.push(`  - obligations: ${obligations.length === 0 ? "none" : obligations.map((item) => isRecord(item) ? `${item.ref}(${item.state})` : "").join(", ")}`)
      lines.push(`  - required predicates: ${required.length === 0 ? "none" : required.map((item) => isRecord(item) ? `${item.ref}(${item.state})` : "").join(", ")}`)
      lines.push(`  - ineligibility reasons: ${Array.isArray(entry.ineligibility_reasons) ? entry.ineligibility_reasons.join(", ") : ""}`)
    }
    lines.push("")
  } else if (result.kind === "pending") {
    lines.push("## Pending obligations")
    lines.push("")
    const obligations = Array.isArray(result.obligations) ? result.obligations : []
    if (obligations.length === 0) lines.push("- none")
    for (const record of obligations) {
      if (!isRecord(record)) continue
      const obligation = record.obligation as Record<string, unknown>
      lines.push(`- ${escapeMarkdownData(obligation.ref)} kind=${escapeMarkdownData(obligation.kind)} state=${String(record.state)} pending=${String(record.pending)} assessment_eligible=${String(record.assessment_eligible)} enforce_eligible=false`)
      lines.push(`  - reasons: ${Array.isArray(record.reasons) ? record.reasons.join(", ") : ""}`)
      if (typeof record.suggestion === "string") lines.push(`  - suggestion: ${escapeMarkdownData(record.suggestion)}`)
      if (typeof obligation.statement_untrusted === "string" && obligation.statement_untrusted.length > 0) {
        lines.push(quoteUntrustedMarkdown(obligation.statement_untrusted))
      }
    }
    lines.push("")
    lines.push("## Required predicates")
    lines.push("")
    const required = Array.isArray(result.required_predicates) ? result.required_predicates : []
    if (required.length === 0) lines.push("- none")
    for (const item of required) {
      if (!isRecord(item)) continue
      lines.push(`- ${escapeMarkdownData(item.ref)} state=${String(item.state)} reasons=${Array.isArray(item.reasons) ? item.reasons.join(",") : ""}`)
      if (typeof item.suggestion === "string") lines.push(`  - suggestion: ${escapeMarkdownData(item.suggestion)}`)
    }
    lines.push("")
    if (Array.isArray(result.required_unknowns)) {
      lines.push("## Required unknowns")
      lines.push("")
      if (result.required_unknowns.length === 0) lines.push("- none")
      else {
        for (const unknown of result.required_unknowns) {
          if (!isRecord(unknown)) continue
          lines.push(`- [${escapeMarkdownData(unknown.code)}] ${escapeMarkdownData(unknown.ref)} — ${escapeMarkdownData(unknown.detail)}`)
        }
      }
      lines.push("")
    }
  } else {
    lines.push("## Result")
    lines.push("")
    lines.push("```json")
    lines.push(JSON.stringify(result, null, 2))
    lines.push("```")
    lines.push("")
  }
  renderFindings("Findings", result.findings)
  renderFindings("Diagnostics", result.diagnostics)
  return `${lines.join("\n")}\n`
}

export function exitCodeForResult(result: { findings?: ReadonlyArray<unknown> }): 0 | 1 {
  return Array.isArray(result.findings) && result.findings.length > 0 ? 1 : 0
}
