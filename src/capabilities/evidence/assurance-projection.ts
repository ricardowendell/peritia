// assurance-projection.ts — pure, effect-free strict-TypeScript deterministic
// assurance projection over existing evidence-context query results
// (SPEC-0224 / #119 EV3 follow-up).
//
// This module performs no filesystem, process, git, network, clock, randomness,
// model or dependency access. Callers supply the existing read-only
// `pending`/`context` query results; the projection only maps, deduplicates,
// sanitizes, orders and bounds them. It never reimplements query rules and
// never grants approval, eligibility, an enforced gate allow or merge
// authority: `query_only` is true and `enforce_eligible` is always false.

import {
  EXCLUDED_BY_DEFAULT,
  MAX_CONTEXT_CAP,
  UNTRUSTED_DATA_NOTICE,
  escapeMarkdownData,
  quoteUntrustedMarkdown,
  sanitizeUntrustedText,
  stableJson,
  utf8ByteLength,
  type EvidenceDiagnostic,
  type QueryResult,
} from "./context.ts"
import { compareText, isRecord, sortDiagnostics } from "./context/primitives.ts"

export const ASSURANCE_PROJECTION_SCHEMA = "peritia/evidence-assurance-projection/1"
export const ASSURANCE_PROJECTION_CONTRACT_VERSION = "1.0.0"
export const DEFAULT_ASSURANCE_MAX_BYTES = 8192
export const ASSURANCE_KIND = "assurance-projection"
export const ASSURANCE_AUTHORIZATION =
  "none — assessment data only; never approval or an enforced gate allow"
export const ASSURANCE_BOUNDARY =
  "Assessment vs enforcement: this projection is read-only assessment data derived from explicit current facts; it is never approval, current eligibility, an enforced gate allow or merge authority. Enforced review decisions remain separate and require fresh observation plus caller authority."

export type AssuranceProjectionBudget = {
  max_bytes: number
  source_cap_bytes: number
  bytes: { json: number; markdown: number }
  truncated: boolean
  omitted_count: number
  omitted_refs: string[]
  omitted_refs_truncated: boolean
  required_unknowns_preserved: boolean
  cap_exceeded: boolean
  cap_exceeded_by_required_unknowns: boolean
  cap_exceeded_by_envelope: boolean
}

export type AssuranceProjection = {
  schema: typeof ASSURANCE_PROJECTION_SCHEMA
  contract_version: typeof ASSURANCE_PROJECTION_CONTRACT_VERSION
  kind: typeof ASSURANCE_KIND
  query_only: true
  authorization: string
  enforce_eligible: false
  boundary: string
  untrusted_data_notice: string
  exclusions: ReadonlyArray<string>
  store: Record<string, unknown>
  filters: Record<string, unknown>
  current: Record<string, unknown>
  findings: ReadonlyArray<EvidenceDiagnostic>
  diagnostics: ReadonlyArray<EvidenceDiagnostic>
  obligations: ReadonlyArray<Record<string, unknown>>
  pending_obligations: ReadonlyArray<Record<string, unknown>>
  required_predicates: ReadonlyArray<Record<string, unknown>>
  verified: ReadonlyArray<Record<string, unknown>>
  exceptions: ReadonlyArray<Record<string, unknown>>
  counts: Record<string, unknown>
  required_unknowns: ReadonlyArray<Record<string, unknown>>
  next_steps: ReadonlyArray<Record<string, unknown>>
  notes: ReadonlyArray<Record<string, unknown>>
  rationale: ReadonlyArray<string>
  budget: AssuranceProjectionBudget
}

export type AssuranceProjectionInput = {
  pending: QueryResult
  context: QueryResult
}

export type AssuranceProjectionOptions = {
  maxBytes?: number | null
}

export type AssuranceProjectionResult = {
  projection: AssuranceProjection
  json: string
  markdown: string
  exitCode: 0 | 1
}

type WorkingState = {
  obligations: Array<Record<string, unknown>>
  required_predicates: Array<Record<string, unknown>>
  verified: Array<Record<string, unknown>>
  exceptions: Array<Record<string, unknown>>
  next_steps: Array<Record<string, unknown>>
  notes: Array<Record<string, unknown>>
  rationale: string[]
  findings: EvidenceDiagnostic[]
  diagnostics: EvidenceDiagnostic[]
  omitted: Array<{ section: string; ref: string; reason: string }>
}

type Envelope = {
  authorization: string
  untrusted_data_notice: string
  exclusions: ReadonlyArray<string>
  store: Record<string, unknown>
  filters: Record<string, unknown>
  current: Record<string, unknown>
  counts: Record<string, unknown>
  required_unknowns: Array<Record<string, unknown>>
}

// ---------------------------------------------------------------------------
// Safe reading and sanitization helpers

const ABSOLUTE_PATH_PATTERN = /(^|[\s"'`(=])\/(?:[A-Za-z0-9._-]+\/)+[A-Za-z0-9._-]*/g
const ACTIVE_URI_PATTERN = /\b(?:javascript|data|vbscript):[^\s)"'`]+/gi
const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"])

function sanitizeText(value: unknown, maxChars = 400): string {
  if (typeof value !== "string") return ""
  let text = sanitizeUntrustedText(value, maxChars)
  text = text.replace(ABSOLUTE_PATH_PATTERN, "$1[redacted-path]")
  text = text.replace(ACTIVE_URI_PATTERN, "[redacted-uri]")
  return text
}

function sanitizeUnknown(value: unknown, depth = 0): unknown {
  if (depth > 16) return "[omitted-depth]"
  if (typeof value === "string") return sanitizeText(value, 400)
  if (value === null || typeof value === "number" || typeof value === "boolean") return value
  if (value === undefined) return null
  if (Array.isArray(value)) {
    const out: unknown[] = []
    for (const item of value) out.push(sanitizeUnknown(item, depth + 1))
    return out
  }
  if (isRecord(value)) {
    const out: Record<string, unknown> = {}
    for (const key of Object.keys(value)) {
      if (DANGEROUS_KEYS.has(key)) continue
      out[key] = sanitizeUnknown(value[key], depth + 1)
    }
    return out
  }
  return null
}

function asList(value: unknown): Array<unknown> {
  if (!Array.isArray(value)) return []
  const out: Array<unknown> = []
  for (const item of value) out.push(item)
  return out
}

function asRecord(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {}
}

function sanitizedRecord(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) return {}
  const sanitized = sanitizeUnknown(value)
  return isRecord(sanitized) ? sanitized : {}
}

function optionalRecord(value: unknown): Record<string, unknown> | null {
  if (!isRecord(value)) return null
  const sanitized = sanitizeUnknown(value)
  return isRecord(sanitized) ? sanitized : null
}

function fieldString(record: Record<string, unknown>, key: string): string | null {
  const value = record[key]
  if (typeof value !== "string") return null
  return sanitizeText(value, 400)
}

function fieldBoolean(record: Record<string, unknown>, key: string): boolean {
  return record[key] === true
}

function fieldNumber(record: Record<string, unknown>, key: string, fallback: number): number {
  const value = record[key]
  return typeof value === "number" && Number.isFinite(value) ? value : fallback
}

function stringList(value: unknown): string[] {
  const out: string[] = []
  for (const item of asList(value)) {
    if (typeof item === "string") out.push(sanitizeText(item, 400))
  }
  return out
}

function recordList(value: unknown): Array<Record<string, unknown>> {
  const out: Array<Record<string, unknown>> = []
  for (const item of asList(value)) {
    if (!isRecord(item)) continue
    const sanitized = sanitizeUnknown(item)
    if (isRecord(sanitized)) out.push(sanitized)
  }
  return out
}

function normalizeDiagnostic(value: unknown): EvidenceDiagnostic | null {
  if (!isRecord(value)) return null
  const record = asRecord(value)
  const levelRaw = fieldString(record, "level")
  const level: EvidenceDiagnostic["level"] =
    levelRaw === "finding" || levelRaw === "state" || levelRaw === "diagnostic"
      ? levelRaw
      : "diagnostic"
  return {
    code: fieldString(record, "code") ?? "",
    level,
    detail: fieldString(record, "detail") ?? "",
    ref: fieldString(record, "ref"),
    runId: fieldString(record, "runId"),
    obligationId: fieldString(record, "obligationId"),
    predicate: fieldString(record, "predicate"),
  }
}

function mergeDiagnostics(pendingValue: unknown, contextValue: unknown): EvidenceDiagnostic[] {
  const merged: EvidenceDiagnostic[] = []
  const seen = new Set<string>()
  for (const source of [pendingValue, contextValue]) {
    for (const item of asList(source)) {
      const diagnostic = normalizeDiagnostic(item)
      if (diagnostic === null) continue
      const key = stableJson(diagnostic)
      if (seen.has(key)) continue
      seen.add(key)
      merged.push(diagnostic)
    }
  }
  return sortDiagnostics(merged)
}

function compactObservation(value: unknown): Record<string, unknown> | null {
  if (!isRecord(value)) return null
  const observation = asRecord(value)
  const receipt = asRecord(observation["receipt"])
  return {
    ref: fieldString(observation, "ref"),
    result: fieldString(observation, "result"),
    state: fieldString(observation, "state"),
    freshness: fieldString(observation, "freshness"),
    applicability: fieldString(observation, "applicability"),
    reasons: stringList(observation["reasons"]),
    assessment_eligible: fieldBoolean(observation, "assessment_eligible"),
    enforce_eligible: false,
    receipt: {
      id: fieldString(receipt, "id"),
      ref: fieldString(receipt, "ref"),
      run_id: fieldString(receipt, "run_id"),
      source: fieldString(receipt, "source"),
    },
    message_untrusted: fieldString(observation, "message_untrusted"),
    message_is_untrusted_data: true,
  }
}

function mapObligation(raw: unknown): Record<string, unknown> {
  const item = asRecord(raw)
  const obligation = asRecord(item["obligation"])
  const rawObservation = asRecord(item["observation"])
  const observation = compactObservation(item["observation"])
  const receiptRef = fieldString(asRecord(rawObservation["receipt"]), "ref")
  return {
    id: fieldString(obligation, "id") ?? "unknown",
    ref: fieldString(obligation, "ref") ?? "obligation:unknown",
    kind: fieldString(obligation, "kind") ?? "unknown",
    source: fieldString(obligation, "source") ?? "unknown",
    task: fieldString(obligation, "task"),
    spec: fieldString(obligation, "spec"),
    statement_untrusted: fieldString(obligation, "statement_untrusted"),
    statement_is_untrusted_data: true,
    state: fieldString(item, "state") ?? "unknown",
    pending: fieldBoolean(item, "pending"),
    verified: fieldBoolean(item, "verified"),
    reasons: stringList(item["reasons"]),
    suggestion: fieldString(item, "suggestion"),
    assessment_eligible: fieldBoolean(item, "assessment_eligible"),
    enforce_eligible: false,
    binding: optionalRecord(item["binding"]),
    predicate: fieldString(item, "predicate"),
    receipt_ref: receiptRef,
    observation,
    waiver: optionalRecord(item["waiver"]),
    affected_runs: stringList(item["affected_runs"]),
  }
}

function mapRequiredPredicate(raw: unknown): Record<string, unknown> {
  const item = asRecord(raw)
  const rawObservation = asRecord(item["observation"])
  const directReceipt = fieldString(item, "receipt_ref")
  const observationReceipt = fieldString(asRecord(rawObservation["receipt"]), "ref")
  return {
    id: fieldString(item, "id") ?? "unknown",
    ref: fieldString(item, "ref") ?? "required-check:unknown",
    state: fieldString(item, "state") ?? "unknown",
    reasons: stringList(item["reasons"]),
    suggestion: fieldString(item, "suggestion"),
    check_defined: fieldBoolean(item, "check_defined"),
    check_required: fieldBoolean(item, "check_required"),
    assessment_eligible: fieldBoolean(item, "assessment_eligible"),
    enforce_eligible: false,
    receipt_ref: directReceipt ?? observationReceipt,
    affected_runs: stringList(item["affected_runs"]),
  }
}

function pendingSubset(
  obligations: ReadonlyArray<Record<string, unknown>>,
): Array<Record<string, unknown>> {
  const out: Array<Record<string, unknown>> = []
  for (const item of obligations) {
    if (item["pending"] !== true) continue
    out.push({
      obligation: item["id"],
      ref: item["ref"],
      state: item["state"],
      reasons: item["reasons"],
      suggestion: item["suggestion"],
      enforce_eligible: false,
    })
  }
  return out
}

function omissionRef(value: unknown, section: string): string {
  if (typeof value === "string") return sanitizeText(value, 200)
  if (isRecord(value)) {
    const record = asRecord(value)
    const ref = fieldString(record, "ref")
    if (ref !== null && ref.length > 0) return ref
    const code = fieldString(record, "code")
    if (code !== null && code.length > 0) return `${section}:${code}`
  }
  return `${section}:item`
}

function removeOne(working: WorkingState): boolean {
  if (working.notes.length > 0) {
    const removed = working.notes.pop()
    working.omitted.push({ section: "notes", ref: omissionRef(removed, "notes"), reason: "bounded-cap" })
    return true
  }
  if (working.rationale.length > 0) {
    working.rationale.pop()
    working.omitted.push({ section: "rationale", ref: "rationale", reason: "bounded-cap" })
    return true
  }
  if (working.next_steps.length > 0) {
    const removed = working.next_steps.pop()
    working.omitted.push({
      section: "next_steps",
      ref: omissionRef(removed, "next_steps"),
      reason: "bounded-cap",
    })
    return true
  }
  if (working.verified.length > 0) {
    const removed = working.verified.pop()
    working.omitted.push({
      section: "verified",
      ref: omissionRef(removed, "verified"),
      reason: "bounded-cap",
    })
    return true
  }
  if (working.exceptions.length > 0) {
    const removed = working.exceptions.pop()
    working.omitted.push({
      section: "exceptions",
      ref: omissionRef(removed, "exceptions"),
      reason: "bounded-cap",
    })
    return true
  }
  if (working.diagnostics.length > 0) {
    const removed = working.diagnostics.pop()
    working.omitted.push({
      section: "diagnostics",
      ref: removed ? omissionRef(removed, "diagnostics") : "diagnostics:item",
      reason: "bounded-cap",
    })
    return true
  }
  if (working.required_predicates.length > 0) {
    const removed = working.required_predicates.pop()
    working.omitted.push({
      section: "required_predicates",
      ref: omissionRef(removed, "required_predicates"),
      reason: "bounded-cap",
    })
    return true
  }
  if (working.obligations.length > 0) {
    const removed = working.obligations.pop()
    working.omitted.push({
      section: "obligations",
      ref: omissionRef(removed, "obligations"),
      reason: "bounded-cap",
    })
    return true
  }
  if (working.findings.length > 0) {
    const removed = working.findings.pop()
    working.omitted.push({
      section: "findings",
      ref: removed ? omissionRef(removed, "findings") : "findings:item",
      reason: "bounded-cap",
    })
    return true
  }
  return false
}

function buildProjection(
  envelope: Envelope,
  working: WorkingState,
  maxBytes: number,
  sizes: { jsonBytes: number; markdownBytes: number },
  capExceeded: boolean,
): AssuranceProjection {
  const allOmittedRefs = [...new Set(working.omitted.map((item) => item.ref))].sort(compareText)
  const omittedRefs = allOmittedRefs.slice(0, 20)
  return {
    schema: ASSURANCE_PROJECTION_SCHEMA,
    contract_version: ASSURANCE_PROJECTION_CONTRACT_VERSION,
    kind: ASSURANCE_KIND,
    query_only: true,
    authorization: envelope.authorization,
    enforce_eligible: false,
    boundary: ASSURANCE_BOUNDARY,
    untrusted_data_notice: envelope.untrusted_data_notice,
    exclusions: envelope.exclusions,
    store: envelope.store,
    filters: envelope.filters,
    current: envelope.current,
    findings: working.findings,
    diagnostics: working.diagnostics,
    obligations: working.obligations,
    pending_obligations: pendingSubset(working.obligations),
    required_predicates: working.required_predicates,
    verified: working.verified,
    exceptions: working.exceptions,
    counts: envelope.counts,
    required_unknowns: envelope.required_unknowns,
    next_steps: working.next_steps,
    notes: working.notes,
    rationale: working.rationale,
    budget: {
      max_bytes: maxBytes,
      source_cap_bytes: MAX_CONTEXT_CAP,
      bytes: { json: sizes.jsonBytes, markdown: sizes.markdownBytes },
      truncated: working.omitted.length > 0,
      omitted_count: working.omitted.length,
      omitted_refs: omittedRefs,
      omitted_refs_truncated: allOmittedRefs.length > omittedRefs.length,
      required_unknowns_preserved: true,
      cap_exceeded: capExceeded,
      cap_exceeded_by_required_unknowns: capExceeded && envelope.required_unknowns.length > 0,
      cap_exceeded_by_envelope: capExceeded && envelope.required_unknowns.length === 0,
    },
  }
}

// ---------------------------------------------------------------------------
// Deterministic Markdown rendering

function escapeValue(value: unknown): string {
  return escapeMarkdownData(value ?? "")
}

function renderList(values: unknown): string {
  if (!Array.isArray(values)) return "none"
  const rendered: string[] = []
  for (const item of values) rendered.push(escapeValue(item))
  return rendered.length > 0 ? rendered.join(", ") : "none"
}

function mapRecordFields(
  record: unknown,
  fields: ReadonlyArray<readonly [string, string]>,
): string {
  const item = asRecord(record)
  const parts: string[] = []
  for (const [key, label] of fields) {
    const value = item[key]
    parts.push(`${label}: ${escapeValue(value)}`)
  }
  return parts.join(" | ")
}

function quoteUntrustedBlock(value: unknown): string[] {
  if (typeof value !== "string" || value.length === 0) return []
  const quoted = quoteUntrustedMarkdown(value, 400)
  return quoted.split("\n").map((line) => `  ${line}`)
}

export function renderAssuranceMarkdown(projection: AssuranceProjection): string {
  const lines: string[] = []
  const store = asRecord(projection.store)
  const current = asRecord(projection.current)
  const filters = asRecord(projection.filters)

  lines.push("# Evidence assurance projection")
  lines.push("")
  lines.push(`- schema: ${escapeValue(projection.schema)}`)
  lines.push(`- contract_version: ${escapeValue(projection.contract_version)}`)
  lines.push("- assessment: query-only assessment data; never approval, an enforced gate allow or merge authority")
  lines.push("- query_only: true")
  lines.push("- enforce_eligible: false")
  lines.push(`- authorization: ${escapeValue(projection.authorization)}`)
  lines.push(`- boundary: ${escapeValue(projection.boundary)}`)
  lines.push(`- untrusted_data_notice: ${escapeValue(projection.untrusted_data_notice)}`)

  lines.push("")
  lines.push("## Current facts")
  lines.push(`- supplied: ${escapeValue(current["supplied"])}`)
  lines.push(`- supplied_fields: ${renderList(current["supplied_fields"])}`)
  lines.push(`- subject_state: ${escapeValue(current["subject_state"])}`)
  lines.push(`- policy_state: ${escapeValue(current["policy_state"])}`)
  lines.push(`- spec_state: ${escapeValue(current["spec_state"])}`)
  lines.push(`- scope_state: ${escapeValue(current["scope_state"])}`)
  lines.push(`- authority_state: ${escapeValue(current["authority_state"])}`)
  lines.push(`- now_state: ${escapeValue(current["now_state"])}`)
  lines.push(`- store_present: ${escapeValue(store["present"])}`)
  lines.push(`- store_empty: ${escapeValue(store["empty"])}`)
  lines.push(`- filters: ${mapRecordFields(filters, [["run", "run"], ["spec", "spec"], ["task", "task"], ["obligation", "obligation"], ["predicate", "predicate"]])}`)

  lines.push("")
  lines.push(`## Findings (${projection.findings.length})`)
  if (projection.findings.length === 0) lines.push("- none")
  for (const item of projection.findings) {
    lines.push(
      `- ${escapeValue(item.code)} | level: ${escapeValue(item.level)} | ref: ${escapeValue(item.ref)} | run: ${escapeValue(item.runId)} | obligation: ${escapeValue(item.obligationId)} | predicate: ${escapeValue(item.predicate)}`,
    )
    lines.push(`  - detail: ${escapeValue(item.detail)}`)
  }

  lines.push("")
  lines.push(`## Diagnostics (${projection.diagnostics.length})`)
  if (projection.diagnostics.length === 0) lines.push("- none")
  for (const item of projection.diagnostics) {
    lines.push(
      `- ${escapeValue(item.code)} | level: ${escapeValue(item.level)} | ref: ${escapeValue(item.ref)}`,
    )
    lines.push(`  - detail: ${escapeValue(item.detail)}`)
  }

  lines.push("")
  lines.push(`## Obligations (${projection.obligations.length})`)
  if (projection.obligations.length === 0) lines.push("- none")
  for (const item of projection.obligations) {
    lines.push(
      `- ${escapeValue(item["ref"])} | kind: ${escapeValue(item["kind"])} | state: ${escapeValue(item["state"])} | pending: ${escapeValue(item["pending"])} | verified: ${escapeValue(item["verified"])} | assessment_eligible: ${escapeValue(item["assessment_eligible"])} | enforce_eligible: false`,
    )
    lines.push(`  - reasons: ${renderList(item["reasons"])}`)
    if (item["suggestion"] !== null && item["suggestion"] !== undefined) {
      lines.push(`  - suggestion: ${escapeValue(item["suggestion"])}`)
    }
    if (item["predicate"] !== null && item["predicate"] !== undefined) {
      lines.push(`  - predicate: ${escapeValue(item["predicate"])}`)
    }
    if (item["receipt_ref"] !== null && item["receipt_ref"] !== undefined) {
      lines.push(`  - receipt_ref: ${escapeValue(item["receipt_ref"])}`)
    }
    if (isRecord(item["binding"])) {
      lines.push(
        `  - binding: ${mapRecordFields(item["binding"], [["ref", "ref"], ["predicate", "predicate"], ["state", "state"], ["manual_confirmed", "manual_confirmed"]])}`,
      )
    }
    if (isRecord(item["observation"])) {
      const observation = asRecord(item["observation"])
      const observationReceipt = asRecord(observation["receipt"])
      const receiptRef = item["receipt_ref"] ?? observationReceipt["ref"]
      lines.push(
        `  - observation: result=${escapeValue(observation["result"])} | state=${escapeValue(observation["state"])} | freshness=${escapeValue(observation["freshness"])} | receipt_ref=${escapeValue(receiptRef)}`,
      )
      lines.push(...quoteUntrustedBlock(observation["message_untrusted"]))
    }
    if (isRecord(item["waiver"])) {
      lines.push(
        `  - waiver: ${mapRecordFields(item["waiver"], [["ref", "ref"], ["state", "state"], ["expires_at", "expires_at"]])}`,
      )
      lines.push(...quoteUntrustedBlock(asRecord(item["waiver"])["reason_untrusted"]))
    }
    lines.push(`  - affected_runs: ${renderList(item["affected_runs"])}`)
    if (typeof item["statement_untrusted"] === "string" && item["statement_untrusted"].length > 0) {
      lines.push("  - statement (untrusted data):")
      lines.push(...quoteUntrustedBlock(item["statement_untrusted"]))
    }
  }

  lines.push("")
  lines.push(`## Pending obligations (${projection.pending_obligations.length})`)
  if (projection.pending_obligations.length === 0) lines.push("- none")
  for (const item of projection.pending_obligations) {
    lines.push(
      `- ${escapeValue(item["ref"])} | obligation: ${escapeValue(item["obligation"])} | state: ${escapeValue(item["state"])} | enforce_eligible: false`,
    )
    lines.push(`  - reasons: ${renderList(item["reasons"])}`)
    if (item["suggestion"] !== null && item["suggestion"] !== undefined) {
      lines.push(`  - suggestion: ${escapeValue(item["suggestion"])}`)
    }
  }

  lines.push("")
  lines.push(`## Required predicates (${projection.required_predicates.length})`)
  if (projection.required_predicates.length === 0) lines.push("- none")
  for (const item of projection.required_predicates) {
    lines.push(
      `- ${escapeValue(item["ref"])} | id: ${escapeValue(item["id"])} | state: ${escapeValue(item["state"])} | assessment_eligible: ${escapeValue(item["assessment_eligible"])} | enforce_eligible: false`,
    )
    lines.push(`  - reasons: ${renderList(item["reasons"])}`)
    if (item["suggestion"] !== null && item["suggestion"] !== undefined) {
      lines.push(`  - suggestion: ${escapeValue(item["suggestion"])}`)
    }
    if (item["receipt_ref"] !== null && item["receipt_ref"] !== undefined) {
      lines.push(`  - receipt_ref: ${escapeValue(item["receipt_ref"])}`)
    }
    lines.push(`  - affected_runs: ${renderList(item["affected_runs"])}`)
  }

  lines.push("")
  lines.push(`## Verified records (${projection.verified.length})`)
  if (projection.verified.length === 0) lines.push("- none")
  for (const item of projection.verified) {
    const record = asRecord(item)
    lines.push(
      `- ${escapeValue(record["ref"])} | predicate: ${escapeValue(record["predicate"])} | result: ${escapeValue(record["result"])} | receipt_ref: ${escapeValue(record["receipt_ref"])}`,
    )
  }

  lines.push("")
  lines.push(`## Exceptions (${projection.exceptions.length})`)
  if (projection.exceptions.length === 0) lines.push("- none")
  for (const item of projection.exceptions) {
    const record = asRecord(item)
    lines.push(
      `- ${escapeValue(record["ref"])} | predicate: ${escapeValue(record["predicate"])} | state: ${escapeValue(record["state"])} | expires_at: ${escapeValue(record["expires_at"])}`,
    )
    lines.push(...quoteUntrustedBlock(record["reason_untrusted"]))
    lines.push(...quoteUntrustedBlock(record["authorized_by_untrusted"]))
  }

  lines.push("")
  lines.push(`## Next steps (${projection.next_steps.length})`)
  if (projection.next_steps.length === 0) lines.push("- none")
  for (const item of projection.next_steps) {
    const record = asRecord(item)
    lines.push(
      `- ${escapeValue(record["code"])} | ref: ${escapeValue(record["ref"])} | suggestion: ${escapeValue(record["suggestion"])}`,
    )
  }

  lines.push("")
  lines.push(`## Notes — untrusted data (${projection.notes.length})`)
  if (projection.notes.length === 0) lines.push("- none")
  for (const item of projection.notes) {
    const record = asRecord(item)
    lines.push(`- ref: ${escapeValue(record["ref"])}`)
    lines.push(...quoteUntrustedBlock(record["text_untrusted"]))
  }

  lines.push("")
  lines.push(`## Rationale (${projection.rationale.length})`)
  if (projection.rationale.length === 0) lines.push("- none")
  for (const line of projection.rationale) lines.push(`- ${escapeValue(line)}`)

  lines.push("")
  lines.push("## Exclusions")
  if (projection.exclusions.length === 0) lines.push("- none")
  for (const exclusion of projection.exclusions) lines.push(`- ${escapeValue(exclusion)}`)

  lines.push("")
  lines.push(`## Required unknowns (${projection.required_unknowns.length})`)
  if (projection.required_unknowns.length === 0) lines.push("- none")
  for (const item of projection.required_unknowns) {
    const record = asRecord(item)
    lines.push(
      `- ${escapeValue(record["code"])} | ref: ${escapeValue(record["ref"])} | detail: ${escapeValue(record["detail"])}`,
    )
  }

  lines.push("")
  lines.push("## Budget")
  const budget = projection.budget
  lines.push(`- max_bytes: ${budget.max_bytes}`)
  lines.push(`- source_cap_bytes: ${budget.source_cap_bytes}`)
  lines.push(`- bytes_json: ${budget.bytes.json}`)
  lines.push(`- bytes_markdown: ${budget.bytes.markdown}`)
  lines.push(`- truncated: ${budget.truncated}`)
  lines.push(`- omitted_count: ${budget.omitted_count}`)
  lines.push(`- omitted_refs: ${budget.omitted_refs.map((item) => escapeValue(item)).join(", ") || "none"}`)
  lines.push(`- omitted_refs_truncated: ${budget.omitted_refs_truncated}`)
  lines.push(`- required_unknowns_preserved: ${budget.required_unknowns_preserved}`)
  lines.push(`- cap_exceeded: ${budget.cap_exceeded}`)
  lines.push(`- cap_exceeded_by_required_unknowns: ${budget.cap_exceeded_by_required_unknowns}`)
  lines.push(`- cap_exceeded_by_envelope: ${budget.cap_exceeded_by_envelope}`)

  return `${lines.join("\n")}\n`
}

// ---------------------------------------------------------------------------
// Projection builder with deterministic projection-owned truncation

export function buildAssuranceProjection(
  input: AssuranceProjectionInput,
  options: AssuranceProjectionOptions = {},
): AssuranceProjectionResult {
  const pending = asRecord(input.pending)
  const context = asRecord(input.context)
  const requestedMax = options.maxBytes
  const maxBytes =
    typeof requestedMax === "number" && Number.isInteger(requestedMax) && requestedMax >= 1
      ? requestedMax
      : DEFAULT_ASSURANCE_MAX_BYTES

  const mergedFindings = mergeDiagnostics(pending["findings"], context["findings"])
  const mergedDiagnostics = mergeDiagnostics(pending["diagnostics"], context["diagnostics"])
  const obligations = asList(pending["obligations"]).map(mapObligation)
  const requiredPredicates = asList(pending["required_predicates"]).map(mapRequiredPredicate)
  const verified = recordList(pending["verified"])
  const exceptions = recordList(pending["exceptions"])
  const requiredUnknownsSource = Array.isArray(pending["required_unknowns"])
    ? pending["required_unknowns"]
    : context["required_unknowns"]
  const requiredUnknowns = recordList(requiredUnknownsSource)
  const nextSteps = recordList(context["next_steps"])
  const notes = recordList(context["notes"])
  const rationale = stringList(context["rationale"])
  const exclusionsList = stringList(context["exclusions"])
  const exclusions: ReadonlyArray<string> =
    exclusionsList.length > 0 ? exclusionsList : [...EXCLUDED_BY_DEFAULT]

  const currentSanitized = sanitizedRecord(pending["current"])
  const contextCurrent = sanitizedRecord(context["current"])
  const current =
    Object.keys(currentSanitized).length > 0 ? currentSanitized : contextCurrent
  const filtersSanitized = sanitizedRecord(context["filters"])
  const pendingFilters = sanitizedRecord(pending["filters"])
  const filters =
    Object.keys(filtersSanitized).length > 0 ? filtersSanitized : pendingFilters
  const storeSanitized = sanitizedRecord(context["store"])
  const store =
    Object.keys(storeSanitized).length > 0
      ? storeSanitized
      : { path: ".peritia/evidence", present: false, empty: false }
  const pendingCounts = sanitizedRecord(pending["counts"])
  const counts =
    Object.keys(pendingCounts).length > 0
      ? pendingCounts
      : {
          obligations: obligations.length,
          satisfied: obligations.filter((item) => item["verified"] === true).length,
          pending: obligations.filter((item) => item["pending"] === true).length,
          required_predicates: requiredPredicates.length,
        }
  const authorization =
    fieldString(pending, "authorization") ??
    fieldString(context, "authorization") ??
    ASSURANCE_AUTHORIZATION
  const untrustedNotice =
    fieldString(context, "untrusted_data_notice") ?? UNTRUSTED_DATA_NOTICE

  const envelope: Envelope = {
    authorization,
    untrusted_data_notice: untrustedNotice,
    exclusions,
    store,
    filters,
    current,
    counts,
    required_unknowns: requiredUnknowns,
  }

  const working: WorkingState = {
    obligations: obligations.map((item) => ({ ...item })),
    required_predicates: requiredPredicates.map((item) => ({ ...item })),
    verified: verified.map((item) => ({ ...item })),
    exceptions: exceptions.map((item) => ({ ...item })),
    next_steps: nextSteps.map((item) => ({ ...item })),
    notes: notes.map((item) => ({ ...item })),
    rationale: [...rationale],
    findings: mergedFindings.slice(),
    diagnostics: mergedDiagnostics.slice(),
    omitted: [],
  }
  const exitCode: 0 | 1 = mergedFindings.length > 0 ? 1 : 0

  let rendered = { jsonBytes: 0, markdownBytes: 0 }
  let capExceeded = false
  let projection = buildProjection(envelope, working, maxBytes, rendered, capExceeded)
  let json = stableJson(projection)
  let markdown = renderAssuranceMarkdown(projection)

  for (let iteration = 0; iteration < 20000; iteration += 1) {
    projection = buildProjection(envelope, working, maxBytes, rendered, capExceeded)
    json = stableJson(projection)
    markdown = renderAssuranceMarkdown(projection)
    const jsonBytes = utf8ByteLength(json)
    const markdownBytes = utf8ByteLength(markdown)
    const within = jsonBytes <= maxBytes && markdownBytes <= maxBytes
    const sizes = { jsonBytes, markdownBytes }
    if (within) {
      if (
        capExceeded === false &&
        rendered.jsonBytes === jsonBytes &&
        rendered.markdownBytes === markdownBytes
      ) {
        break
      }
      rendered = sizes
      capExceeded = false
      continue
    }
    if (removeOne(working)) {
      rendered = sizes
      capExceeded = false
      continue
    }
    if (
      capExceeded === true &&
      rendered.jsonBytes === jsonBytes &&
      rendered.markdownBytes === markdownBytes
    ) {
      break
    }
    rendered = sizes
    capExceeded = true
  }

  projection = buildProjection(envelope, working, maxBytes, rendered, capExceeded)
  json = stableJson(projection)
  markdown = renderAssuranceMarkdown(projection)
  return { projection, json, markdown, exitCode }
}

export { MAX_CONTEXT_CAP }
