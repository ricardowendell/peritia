// review-ready.ts — pure, effect-free strict-TypeScript deterministic
// review-ready projection over detailed evidence bundle facts (SPEC-0225 /
// #119 EV3 final follow-up slice).
//
// This module performs no filesystem, process, git, network, clock, randomness,
// model or dependency access. Callers supply the additive pure detailed facts
// from `bundle.ts`; the projection only maps, sanitizes, orders and renders
// them. It never re-parses, re-reads or re-validates bundle artifacts and never
// converts a copied/valid bundle, trusted-producer configuration or recorded
// pass into current eligibility or approval: `query_only` is true,
// `enforce_eligible` is false, authorization is none and merge authority is
// none. Packet-embedded receipts are untrusted claims; only revalidated receipt
// artifacts referenced by the source store manifest supply results and
// dependency facts.

import {
  EXCLUDED_BY_DEFAULT,
  UNTRUSTED_DATA_NOTICE,
  escapeMarkdownData,
  quoteUntrustedMarkdown,
  sanitizeUntrustedText,
  stableJson,
} from "./context.ts"
import { compareText, isRecord } from "./context/primitives.ts"
import type {
  DetailedBundleFacts,
  BundleFinding,
  DetailedBundleReceipt,
  DetailedCurrentFacts,
} from "./bundle.ts"

export const REVIEW_READY_SCHEMA = "peritia/evidence-review-ready/1"
export const REVIEW_READY_CONTRACT_VERSION = "1.0.0"
export const REVIEW_READY_AUTHORIZATION =
  "none — assessment data only; never approval, current eligibility or an enforced gate allow"
export const REVIEW_READY_BOUNDARY =
  "Assessment vs enforcement: this projection is read-only assessment data derived from an existing bundle's validated manifest/packet and revalidated manifest-referenced receipt artifacts plus explicit current facts; it is never approval, current eligibility, an enforced gate allow or merge authority. Receipt integrity, current applicability and actual authorization are distinct; enforced review decisions remain separate and require fresh observation plus caller authority."

export const REVIEW_READY_INVALIDATION_REASONS = Object.freeze([
  "current_facts_absent",
  "subject_missing",
  "policy_missing",
  "spec_missing",
  "inputs_missing",
  "tool_version_missing",
  "subject_mismatch",
  "policy_mismatch",
  "spec_mismatch",
  "inputs_mismatch",
  "tool_version_mismatch",
  "producer_not_trusted",
  "bundle_findings",
  "embedded_receipt_claim_mismatch",
  "dependency_coverage_partial",
  "dependency_coverage_unknown",
  "lineage_unknown",
  "required_unknown",
] as const)

export const REVIEW_READY_DISPOSITIONS = Object.freeze([
  "recorded-pass",
  "ineligible",
  "unknown",
  "stale",
  "unresolved",
  "missing",
  "conflict",
  "failed",
  "error",
  "not-applicable",
] as const)

export const REVIEW_READY_RESULTS = Object.freeze([
  "pass",
  "fail",
  "unknown",
  "error",
  "not_applicable",
  "missing",
  "conflict",
] as const)

export const REVIEW_READY_REASON_CODES = Object.freeze([
  "no_confirmed_binding",
  "missing_result",
  "conflicting_results",
  "result_failed",
  "result_error",
  "result_unknown",
  "result_not_applicable",
  "integrity_ineligible",
  "trust_ineligible",
] as const)

export type ReviewReadyProjection = Record<string, unknown>

export type ReviewReadyResult = {
  readonly projection: ReviewReadyProjection
  readonly json: string
  readonly markdown: string
  readonly exitCode: 0 | 1
}

type Outcome = "pass" | "fail" | "unknown" | "error" | "not_applicable"
type ResultValue = Outcome | "missing" | "conflict"
type Disposition = (typeof REVIEW_READY_DISPOSITIONS)[number]

type ObligationBase = {
  readonly id: string
  readonly ref: string
  readonly kind: string
  readonly statement: string | null
  readonly task: string | null
  readonly spec: string | null
  readonly source: string
  readonly binding: {
    readonly obligation: string
    readonly predicate: string
    readonly confirmed: boolean
    readonly confirmed_by: string
    readonly scope: readonly string[] | null
  } | null
  readonly predicate: string | null
  readonly receiptResults: readonly {
    readonly receipt_id: string
    readonly artifact_path: string
    readonly predicate: string
    readonly result: string
  }[]
  readonly result: ResultValue
  readonly disposition: Disposition
  readonly reasons: readonly string[]
}

const ABSOLUTE_PATH_PATTERN = /(^|[^A-Za-z0-9._-])\/(?:[A-Za-z0-9._-]+\/)+[A-Za-z0-9._-]*/g
const ACTIVE_URI_PATTERN = /\b(?:javascript|data|vbscript):[^\s)"'`]+/gi
const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"])
const DISPOSITION_SET = new Set<string>(REVIEW_READY_DISPOSITIONS)
const MAX_TEXT = 400

function sanitizeText(value: unknown, maxChars = MAX_TEXT): string {
  if (typeof value !== "string") return ""
  let text = sanitizeUntrustedText(value, maxChars)
  text = text.replace(ABSOLUTE_PATH_PATTERN, "$1[redacted-path]")
  text = text.replace(ACTIVE_URI_PATTERN, "[redacted-uri]")
  return text
}

function nullableText(value: unknown, maxChars = MAX_TEXT): string | null {
  if (value === null || value === undefined) return null
  if (typeof value !== "string") return null
  return sanitizeText(value, maxChars)
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === "string").map((item) => sanitizeText(item))
}

function sanitizeDeep(value: unknown, depth = 0): unknown {
  if (depth > 12) return "[omitted-depth]"
  if (typeof value === "string") return sanitizeText(value)
  if (value === null || typeof value === "number" || typeof value === "boolean") return value
  if (value === undefined) return null
  if (Array.isArray(value)) return value.map((item) => sanitizeDeep(item, depth + 1))
  if (isRecord(value)) {
    const out: Record<string, unknown> = {}
    for (const key of Object.keys(value).sort(compareText)) {
      if (DANGEROUS_KEYS.has(key)) continue
      out[key] = sanitizeDeep(value[key], depth + 1)
    }
    return out
  }
  return null
}

function sanitizedObject(value: unknown): Record<string, unknown> {
  const sanitized = sanitizeDeep(value)
  return isRecord(sanitized) ? sanitized : {}
}

function normalizeOutcome(value: string): Outcome {
  if (value === "pass" || value === "fail" || value === "unknown" || value === "error" || value === "not_applicable") {
    return value
  }
  return "unknown"
}

function sortFindings(list: readonly BundleFinding[]): BundleFinding[] {
  const sorted = list
    .slice()
    .sort(
      (left, right) =>
        compareText(left.code, right.code) ||
        compareText(left.path ?? "", right.path ?? "") ||
        compareText(left.message, right.message),
    )
  const seen = new Set<string>()
  const out: BundleFinding[] = []
  for (const item of sorted) {
    const key = `${item.code}\u0000${item.path ?? ""}\u0000${item.message}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(item)
  }
  return out
}

function sanitizedFindings(list: readonly BundleFinding[]): Array<Record<string, unknown>> {
  return list.map((item) => ({
    code: sanitizeText(item.code),
    message: sanitizeText(item.message),
    path: item.path === null ? null : sanitizeText(item.path),
  }))
}

function isBundleIntegrityFinding(item: BundleFinding): boolean {
  return !item.code.startsWith("current_") && item.code !== "producer_not_trusted"
}

function uniqueSorted(values: Iterable<string>): string[] {
  return [...new Set(values)].sort(compareText)
}

function obligationDefinitions(
  facts: DetailedBundleFacts,
): Array<{
  id: string
  kind: string
  statement: string | null
  task: string | null
  spec: string | null
  source: string
}> {
  const explicit = facts.current.obligations
  if (explicit.length > 0) {
    const sorted = explicit
      .slice()
      .sort(
        (left, right) =>
          compareText(left.id, right.id) ||
          compareText(left.kind, right.kind) ||
          compareText(left.statement ?? "", right.statement ?? "") ||
          compareText(left.task ?? "", right.task ?? "") ||
          compareText(left.spec ?? "", right.spec ?? ""),
      )
    const seen = new Set<string>()
    const out: Array<{
      id: string
      kind: string
      statement: string | null
      task: string | null
      spec: string | null
      source: string
    }> = []
    for (const entry of sorted) {
      if (seen.has(entry.id)) continue
      seen.add(entry.id)
      out.push({
        id: entry.id,
        kind: entry.kind,
        statement: entry.statement,
        task: entry.task,
        spec: entry.spec,
        source: "caller-supplied",
      })
    }
    return out
  }
  const criteria = facts.packet?.criteria ?? []
  return criteria
    .slice()
    .sort((left, right) => compareText(left.id, right.id))
    .map((criterion) => ({
      id: criterion.id,
      kind: "AC",
      statement: null,
      task: null,
      spec: facts.packet?.spec?.id ?? null,
      source: "packet-spec-criterion",
    }))
}

function matchingReceiptResults(
  receipts: readonly DetailedBundleReceipt[],
  predicate: string,
): Array<{ receipt_id: string; artifact_path: string; predicate: string; result: string }> {
  const matches: Array<{
    receipt_id: string
    artifact_path: string
    predicate: string
    result: string
  }> = []
  for (const receipt of receipts) {
    if (receipt.status !== "valid") continue
    for (const result of receipt.results) {
      if (result.id !== predicate) continue
      matches.push({
        receipt_id: receipt.id,
        artifact_path: receipt.bundle_path,
        predicate,
        result: result.result,
      })
    }
  }
  const seen = new Set<string>()
  const deduped: Array<{
    receipt_id: string
    artifact_path: string
    predicate: string
    result: string
  }> = []
  for (const match of matches.sort(
    (left, right) =>
      compareText(left.receipt_id, right.receipt_id) ||
      compareText(left.artifact_path, right.artifact_path) ||
      compareText(left.result, right.result),
  )) {
    const key = `${match.receipt_id}\u0000${match.artifact_path}\u0000${match.predicate}\u0000${match.result}`
    if (seen.has(key)) continue
    seen.add(key)
    deduped.push(match)
  }
  return deduped
}

function outcomeResult(
  matches: ReadonlyArray<{ result: string }>,
  predicate: string | null,
): ResultValue {
  if (predicate === null || matches.length === 0) return "missing"
  const distinct = uniqueSorted(matches.map((match) => match.result))
  if (distinct.length === 0) return "missing"
  if (distinct.length > 1) return "conflict"
  return normalizeOutcome(distinct[0] ?? "unknown")
}

function policyInvalidationReasons(
  current: DetailedCurrentFacts,
  extras: {
    readonly trustFailure: boolean
    readonly toolVersionMismatch: boolean
    readonly bundleFindings: boolean
    readonly claimMismatch: boolean
    readonly lineageUnknown: boolean
    readonly requiredUnknown: boolean
  },
): string[] {
  const reasons = new Set<string>()
  const states = current.applicability.states
  if (!current.supplied) {
    reasons.add("current_facts_absent")
  } else {
    for (const field of ["subject", "policy", "spec", "inputs", "tool_version"] as const) {
      const state = states[field]
      if (state === "unknown") reasons.add(`${field}_missing`)
      else if (state === "mismatch" || state === "invalid") {
        if (field === "tool_version") {
          if (extras.toolVersionMismatch) reasons.add("tool_version_mismatch")
        } else {
          reasons.add(`${field}_mismatch`)
        }
      }
    }
  }
  if (extras.trustFailure) reasons.add("producer_not_trusted")
  if (extras.bundleFindings) reasons.add("bundle_findings")
  if (extras.claimMismatch) reasons.add("embedded_receipt_claim_mismatch")
  if (current.dependency_coverage === "partial") reasons.add("dependency_coverage_partial")
  else if (current.dependency_coverage === "unknown") reasons.add("dependency_coverage_unknown")
  if (extras.lineageUnknown) reasons.add("lineage_unknown")
  if (extras.requiredUnknown) reasons.add("required_unknown")
  return [...reasons].sort(compareText)
}

function obligationDisposition(
  base: {
    readonly binding: ObligationBase["binding"]
    readonly result: ResultValue
  },
  facts: DetailedBundleFacts,
  flags: {
    readonly hasIntegrityFailure: boolean
    readonly claimMismatch: boolean
    readonly bundleFindings: boolean
    readonly trustFailure: boolean
    readonly requiredUnknown: boolean
    readonly lineageUnknown: boolean
  },
): { disposition: Disposition; reasons: string[] } {
  const states = facts.current.applicability.states
  const hasTrustFailure = flags.trustFailure
  if (flags.hasIntegrityFailure || hasTrustFailure) {
    const reasons: string[] = []
    if (flags.bundleFindings) reasons.push("bundle_findings")
    if (flags.claimMismatch) reasons.push("embedded_receipt_claim_mismatch")
    if (hasTrustFailure) reasons.push("producer_not_trusted")
    if (flags.hasIntegrityFailure) reasons.push("integrity_ineligible")
    if (hasTrustFailure) reasons.push("trust_ineligible")
    return { disposition: "ineligible", reasons: uniqueSorted(reasons) }
  }
  const stateValues = Object.values(states)
  if (!facts.current.supplied || stateValues.some((state) => state === "unknown")) {
    const reasons: string[] = []
    if (!facts.current.supplied) {
      reasons.push("current_facts_absent")
    } else {
      for (const field of ["subject", "policy", "spec", "inputs", "tool_version"] as const) {
        if (states[field] === "unknown") reasons.push(`${field}_missing`)
      }
    }
    if (facts.current.dependency_coverage === "unknown") reasons.push("dependency_coverage_unknown")
    if (flags.lineageUnknown) reasons.push("lineage_unknown")
    if (flags.requiredUnknown) reasons.push("required_unknown")
    return { disposition: "unknown", reasons: uniqueSorted(reasons) }
  }
  if (
    states.subject === "mismatch" ||
    states.subject === "invalid" ||
    states.policy === "mismatch" ||
    states.policy === "invalid" ||
    states.spec === "mismatch" ||
    states.spec === "invalid" ||
    states.inputs === "mismatch" ||
    states.inputs === "invalid" ||
    states.tool_version === "mismatch" ||
    states.tool_version === "invalid"
  ) {
    const reasons: string[] = []
    for (const field of ["subject", "policy", "spec", "inputs", "tool_version"] as const) {
      const state = states[field]
      if (state === "mismatch" || state === "invalid") reasons.push(`${field}_mismatch`)
    }
    if (facts.current.dependency_coverage === "partial") reasons.push("dependency_coverage_partial")
    return { disposition: "stale", reasons: uniqueSorted(reasons) }
  }
  if (base.binding === null) {
    return { disposition: "unresolved", reasons: ["no_confirmed_binding"] }
  }
  if (base.result === "missing") {
    return { disposition: "missing", reasons: ["missing_result"] }
  }
  if (base.result === "conflict") {
    return { disposition: "conflict", reasons: ["conflicting_results"] }
  }
  if (base.result === "fail") return { disposition: "failed", reasons: ["result_failed"] }
  if (base.result === "error") return { disposition: "error", reasons: ["result_error"] }
  if (base.result === "unknown") return { disposition: "unknown", reasons: ["result_unknown"] }
  if (base.result === "not_applicable") {
    return { disposition: "not-applicable", reasons: ["result_not_applicable"] }
  }
  return { disposition: "recorded-pass", reasons: [] }
}

function renderUnknownBlock(text: unknown): string[] {
  if (typeof text !== "string" || text.length === 0) return []
  const quoted = quoteUntrustedMarkdown(sanitizeText(text), MAX_TEXT)
  return quoted.split("\n").map((line) => `  ${line}`)
}

function inline(value: unknown): string {
  const text =
    value === null || value === undefined
      ? ""
      : typeof value === "string"
        ? value
        : String(value)
  return escapeMarkdownData(sanitizeText(text))
}

function inlineList(value: unknown): string {
  const list = stringList(value)
  return list.length === 0 ? "none" : list.map((item) => escapeMarkdownData(item)).join(", ")
}

function recordField(record: unknown, key: string): unknown {
  return isRecord(record) ? record[key] : undefined
}

// ---------------------------------------------------------------------------
// Deterministic Markdown rendering

export function renderReviewReadyMarkdown(projection: ReviewReadyProjection): string {
  const lines: string[] = []
  lines.push("# Evidence review-ready projection")
  lines.push("")
  lines.push(`- schema: ${inline(projection["schema"])}`)
  lines.push(`- contract_version: ${inline(projection["contract_version"])}`)
  lines.push("- query_only: true")
  lines.push(`- authorization: ${inline(projection["authorization"])}`)
  lines.push("- enforce_eligible: false")
  lines.push(`- boundary: ${inline(projection["boundary"])}`)
  lines.push(`- untrusted_data_notice: ${inline(projection["untrusted_data_notice"])}`)
  lines.push(
    "- no-approval: assessment data only; this is not approval, current eligibility, an enforced gate allow or merge authority, and it enforces nothing.",
  )
  lines.push(`- exit_code: ${String(projection["exit_code"])}`)

  const bundle = recordField(projection, "bundle")
  lines.push("")
  lines.push("## Bundle identity")
  lines.push(`- present: ${inline(recordField(bundle, "present"))}`)
  lines.push(`- schema_version: ${inline(recordField(bundle, "schema_version"))}`)
  lines.push(`- kind: ${inline(recordField(bundle, "kind"))}`)
  lines.push(`- bundle_id: ${inline(recordField(bundle, "bundle_id"))}`)
  lines.push(`- created_at: ${inline(recordField(bundle, "created_at"))}`)
  lines.push(`- producer: ${inline(JSON.stringify(recordField(bundle, "producer")))}`)
  lines.push(`- supported_versions: ${inlineList(recordField(bundle, "supported_versions"))}`)
  lines.push(`- digest_algorithm: ${inline(recordField(bundle, "digest_algorithm"))}`)
  lines.push(`- digest_domains: ${inlineList(recordField(bundle, "digest_domains"))}`)
  lines.push(`- policy_digest: ${inline(recordField(bundle, "policy_digest"))}`)
  lines.push(`- spec_id: ${inline(recordField(recordField(bundle, "spec"), "id"))}`)
  lines.push(`- spec_digest: ${inline(recordField(recordField(bundle, "spec"), "digest"))}`)
  lines.push(`- spec_scope: ${inlineList(recordField(recordField(bundle, "spec"), "scope"))}`)
  lines.push(`- scope_paths: ${inlineList(recordField(recordField(bundle, "scope"), "paths"))}`)
  lines.push(`- original_provenance: ${inline(JSON.stringify(recordField(bundle, "original_provenance")))}`)
  lines.push(`- subject: ${inline(JSON.stringify(recordField(bundle, "subject")))}`)

  const integrity = recordField(projection, "integrity")
  lines.push("")
  lines.push(`## Integrity (${inline(recordField(integrity, "state"))})`)
  const findings = recordField(integrity, "findings")
  if (!Array.isArray(findings) || findings.length === 0) lines.push("- none")
  if (Array.isArray(findings)) {
    for (const item of findings) {
      lines.push(
        `- ${inline(recordField(item, "code"))} | path: ${inline(recordField(item, "path"))} | message: ${inline(recordField(item, "message"))}`,
      )
    }
  }

  const provenance = recordField(projection, "recorded_provenance")
  lines.push("")
  lines.push("## Recorded provenance")
  lines.push(`- status: ${inline(recordField(provenance, "status"))}`)
  lines.push(`- level: ${inline(recordField(provenance, "level"))}`)
  lines.push(`- authentication: ${inline(recordField(provenance, "authentication"))}`)
  lines.push(`- authorization: ${inline(recordField(provenance, "authorization"))}`)

  const applicability = recordField(projection, "applicability")
  const states = recordField(applicability, "states")
  lines.push("")
  lines.push("## Current applicability")
  lines.push(`- status: ${inline(recordField(applicability, "status"))}`)
  lines.push(`- current_supplied: ${inline(recordField(applicability, "current_supplied"))}`)
  lines.push(`- supplied_fields: ${inlineList(recordField(applicability, "supplied_fields"))}`)
  lines.push(
    `- states: subject=${inline(recordField(states, "subject"))} policy=${inline(recordField(states, "policy"))} spec=${inline(recordField(states, "spec"))} inputs=${inline(recordField(states, "inputs"))} tool_version=${inline(recordField(states, "tool_version"))}`,
  )
  lines.push(`- invalidation_reasons: ${inlineList(projection["invalidation_reasons"])}`)
  lines.push(`- dependency_coverage: ${inline(projection["dependency_coverage"])}`)
  lines.push(`- conservative_rerun_required: ${inline(projection["conservative_rerun_required"])}`)

  const config = recordField(projection, "config_identity")
  lines.push("")
  lines.push("## Config identity")
  lines.push(`- status: ${inline(recordField(config, "status"))}`)
  lines.push(`- spec: ${inline(JSON.stringify(recordField(config, "spec")))}`)
  const checks = recordField(config, "packet_checks")
  lines.push(`- packet_checks: ${Array.isArray(checks) ? checks.length : 0}`)
  if (Array.isArray(checks)) {
    for (const check of checks) {
      lines.push(
        `  - ${inline(recordField(check, "id"))} | required: ${inline(recordField(check, "required"))} | ref: ${inline(recordField(check, "ref"))}`,
      )
    }
  }
  lines.push(`- required_check_refs: ${inlineList(recordField(config, "required_check_refs"))}`)
  lines.push(`- digest_algorithm: ${inline(recordField(config, "digest_algorithm"))}`)
  lines.push(`- digest_domains: ${inlineList(recordField(config, "digest_domains"))}`)

  const tool = recordField(projection, "tool_version")
  lines.push("")
  lines.push("## Tool version identity (compatibility configuration only)")
  lines.push(`- recorded_producers: ${inlineList(recordField(tool, "recorded_producers"))}`)
  lines.push(`- receipt_producers: ${inlineList(recordField(tool, "receipt_producers"))}`)
  lines.push(`- manifest_producers: ${inlineList(recordField(tool, "manifest_producers"))}`)
  lines.push(`- trusted_producers: ${inlineList(recordField(tool, "trusted_producers"))}`)
  lines.push(`- untrusted_producers: ${inlineList(recordField(tool, "untrusted_producers"))}`)
  lines.push(`- applicability_state: ${inline(recordField(tool, "applicability_state"))}`)
  lines.push("- compatibility_only: true")
  lines.push("- authentication: none")

  const criteria = recordField(projection, "criteria")
  lines.push("")
  lines.push(`## Criteria (${Array.isArray(criteria) ? criteria.length : 0})`)
  if (!Array.isArray(criteria) || criteria.length === 0) lines.push("- none")
  if (Array.isArray(criteria)) {
    for (const item of criteria) {
      lines.push(
        `- ${inline(recordField(item, "id"))} | text_digest: ${inline(recordField(item, "text_digest"))}`,
      )
    }
  }

  const obligations = recordField(projection, "obligations")
  lines.push("")
  lines.push(`## Obligations (${Array.isArray(obligations) ? obligations.length : 0})`)
  if (!Array.isArray(obligations) || obligations.length === 0) lines.push("- none")
  if (Array.isArray(obligations)) {
    for (const item of obligations) {
      lines.push(
        `- ${inline(recordField(item, "ref"))} | kind: ${inline(recordField(item, "kind"))} | source: ${inline(recordField(item, "source"))} | predicate: ${inline(recordField(item, "predicate"))} | result: ${inline(recordField(item, "result"))} | disposition: ${inline(recordField(item, "disposition"))}`,
      )
      lines.push(`  - reasons: ${inlineList(recordField(item, "reasons"))}`)
      const binding = recordField(item, "binding")
      if (isRecord(binding)) {
        lines.push(
          `  - binding: ${inline(recordField(binding, "predicate"))} | confirmed_by: ${inline(recordField(binding, "confirmed_by"))}`,
        )
      } else {
        lines.push("  - binding: none")
      }
      lines.push(`  - evidence_refs: ${inlineList(recordField(item, "evidence_refs"))}`)
      lines.push(`  - artifact_references: ${inlineList(recordField(item, "artifact_references"))}`)
      const results = recordField(item, "receipt_results")
      if (Array.isArray(results)) {
        for (const result of results) {
          lines.push(
            `  - receipt_result: ${inline(recordField(result, "receipt_id"))} | ${inline(recordField(result, "artifact_path"))} | ${inline(recordField(result, "predicate"))} | ${inline(recordField(result, "result"))}`,
          )
        }
      }
      const statement = nullableText(recordField(item, "statement"))
      if (statement !== null && statement.length > 0) {
        lines.push("  - statement (untrusted data):")
        lines.push(...renderUnknownBlock(statement))
      }
    }
  }

  const deps = recordField(projection, "subject_dependency_digests")
  lines.push("")
  lines.push("## Subject and dependency digests")
  const subject = recordField(deps, "subject")
  lines.push(`- subject_state: ${inline(recordField(subject, "state"))}`)
  lines.push(`- subject_recorded: ${inline(JSON.stringify(recordField(subject, "recorded")))}`)
  lines.push(`- subject_current: ${inline(JSON.stringify(recordField(subject, "current")))}`)
  const inputs = recordField(deps, "inputs")
  lines.push(`- inputs: ${Array.isArray(inputs) ? inputs.length : 0}`)
  if (Array.isArray(inputs)) {
    for (const entry of inputs) {
      lines.push(
        `  - ${inline(recordField(entry, "ref"))} | recorded: ${inline(recordField(entry, "recorded_digest"))} | current: ${inline(recordField(entry, "current_digest"))} | state: ${inline(recordField(entry, "state"))}`,
      )
    }
  }

  const trust = recordField(projection, "trust_basis")
  lines.push("")
  lines.push("## Trust basis")
  lines.push(`- provenance_level: ${inline(recordField(trust, "provenance_level"))}`)
  lines.push(`- authentication: ${inline(recordField(trust, "authentication"))}`)
  lines.push(`- integrity: ${inline(recordField(trust, "integrity"))}`)
  lines.push(`- applicability: ${inline(recordField(trust, "applicability"))}`)
  lines.push(`- trusted_producers: ${inlineList(recordField(trust, "trusted_producers"))}`)
  lines.push(`- compatibility_only: ${inline(recordField(trust, "compatibility_only"))}`)
  lines.push(`- enforce_eligible: ${inline(recordField(trust, "enforce_eligible"))}`)
  lines.push(`- authorization: ${inline(recordField(trust, "authorization"))}`)
  lines.push(`- merge_authority: ${inline(recordField(trust, "merge_authority"))}`)

  const artifacts = recordField(projection, "artifact_references")
  lines.push("")
  lines.push(`## Artifact references (${Array.isArray(artifacts) ? artifacts.length : 0})`)
  if (!Array.isArray(artifacts) || artifacts.length === 0) lines.push("- none")
  if (Array.isArray(artifacts)) {
    for (const item of artifacts) {
      lines.push(
        `- ${inline(recordField(item, "path"))} | role: ${inline(recordField(item, "role"))} | id: ${inline(recordField(item, "id"))} | size: ${inline(recordField(item, "size"))} | exact: ${inline(recordField(item, "exact_bytes_digest"))} | canonical: ${inline(recordField(item, "canonical_json_digest"))}`,
      )
      lines.push(`  - provenance: ${inline(JSON.stringify(recordField(item, "provenance")))}`)
    }
  }

  const unknowns = recordField(projection, "unknowns")
  lines.push("")
  lines.push(`## Unknown coverage (${Array.isArray(unknowns) ? unknowns.length : 0})`)
  const unknownCoverage = recordField(projection, "unknown_coverage")
  lines.push(`- required_count: ${inline(recordField(unknownCoverage, "required_count"))}`)
  lines.push(`- informational_count: ${inline(recordField(unknownCoverage, "informational_count"))}`)
  lines.push(`- required_refs: ${inlineList(recordField(unknownCoverage, "required_refs"))}`)
  if (!Array.isArray(unknowns) || unknowns.length === 0) lines.push("- none")
  if (Array.isArray(unknowns)) {
    for (const item of unknowns) {
      lines.push(
        `- ${inline(recordField(item, "code"))} | ref: ${inline(recordField(item, "ref"))} | classification: ${inline(recordField(item, "classification"))}`,
      )
      lines.push(...renderUnknownBlock(recordField(item, "detail")))
    }
  }

  const omissions = recordField(projection, "omissions")
  lines.push("")
  lines.push(`## Omissions (${Array.isArray(omissions) ? omissions.length : 0})`)
  if (!Array.isArray(omissions) || omissions.length === 0) lines.push("- none")
  if (Array.isArray(omissions)) {
    for (const item of omissions) {
      lines.push(`- ${inline(recordField(item, "code"))} | scope: ${inline(recordField(item, "scope"))}`)
      lines.push(...renderUnknownBlock(recordField(item, "detail")))
    }
  }

  const lineage = recordField(projection, "lineage")
  lines.push("")
  lines.push("## Lineage")
  if (!isRecord(lineage)) {
    lines.push("- none")
  } else {
    lines.push(`- status: ${inline(recordField(lineage, "status"))}`)
    const parents = recordField(lineage, "parents")
    lines.push(`- parents: ${Array.isArray(parents) ? parents.length : 0}`)
    if (Array.isArray(parents)) {
      for (const parent of parents) {
        lines.push(
          `  - ${inline(recordField(parent, "receipt_id"))} | ${inline(recordField(parent, "kind"))} | ${inline(recordField(parent, "id"))} | resolved: ${inline(recordField(parent, "resolved"))}`,
        )
      }
    }
    const lineageOmissions = recordField(lineage, "omissions")
    lines.push(`- omissions: ${Array.isArray(lineageOmissions) ? lineageOmissions.length : 0}`)
    if (Array.isArray(lineageOmissions)) {
      for (const omission of lineageOmissions) {
        lines.push(
          `  - ${inline(recordField(omission, "code"))} | ref: ${inline(recordField(omission, "ref"))}`,
        )
        lines.push(...renderUnknownBlock(recordField(omission, "detail")))
      }
    }
  }

  lines.push("")
  lines.push("## Exclusions")
  for (const exclusion of EXCLUDED_BY_DEFAULT) lines.push(`- ${escapeMarkdownData(exclusion)}`)

  return `${lines.join("\n")}\n`
}

// ---------------------------------------------------------------------------
// Pure projection builder

export function buildReviewReadyProjection(facts: DetailedBundleFacts): ReviewReadyResult {
  const manifest = facts.manifest
  const packet = facts.packet
  const receipts = facts.receipts
  const current = facts.current
  const bundleFindings = facts.findings.filter(isBundleIntegrityFinding)
  const claimFindings = facts.claim_findings
  const allFindings = sortFindings([...facts.findings, ...claimFindings])
  const claimMismatch = claimFindings.length > 0
  const hasIntegrityFailure = bundleFindings.length > 0 || claimMismatch
  const trustFailure = current.trusted_producers !== null && current.untrusted_producers.length > 0
  const lineageUnknown =
    manifest !== null &&
    (manifest.lineage.status === "unknown" || manifest.lineage.omissions.length > 0)
  const toolVersionMismatch =
    (current.applicability.states.tool_version === "mismatch" ||
      current.applicability.states.tool_version === "invalid") &&
    (current.untrusted_producers.length === 0 || current.tool_manifest_mismatch)

  const criteria = (packet?.criteria ?? [])
    .slice()
    .sort((left, right) => compareText(left.id, right.id))
    .map((criterion) => ({ id: criterion.id, text_digest: criterion.text_digest }))

  const obligationsRaw = obligationDefinitions(facts).map((definition) => {
    const confirmedBindings = current.bindings
      .filter(
        (binding) =>
          binding.obligation === definition.id &&
          binding.confirmed === true &&
          typeof binding.confirmedBy === "string" &&
          binding.confirmedBy.trim().length > 0,
      )
      .sort(
        (left, right) =>
          compareText(left.predicate, right.predicate) ||
          compareText(left.confirmedBy ?? "", right.confirmedBy ?? "") ||
          compareText(JSON.stringify(left.scope), JSON.stringify(right.scope)),
      )
    const chosen = confirmedBindings.length > 0 ? confirmedBindings[0] ?? null : null
    const binding =
      chosen === null
        ? null
        : {
            obligation: definition.id,
            predicate: chosen.predicate,
            confirmed: true,
            confirmed_by: chosen.confirmedBy ?? "",
            scope: chosen.scope === null ? null : [...chosen.scope],
          }
    const predicate = binding === null ? null : binding.predicate
    const receiptResults = predicate === null ? [] : matchingReceiptResults(receipts, predicate)
    const result = outcomeResult(receiptResults, predicate)
    return {
      definition,
      binding,
      predicate,
      receiptResults,
      result,
    }
  })

  const requiredRefs = new Set<string>()
  for (const item of obligationsRaw) {
    requiredRefs.add(`obligation:${item.definition.id}`)
    if (item.predicate !== null) {
      requiredRefs.add(item.predicate)
      requiredRefs.add(`predicate:${item.predicate}`)
    }
  }
  for (const check of packet?.checks ?? []) {
    if (check.required) {
      requiredRefs.add(check.id)
      requiredRefs.add(`required-check:${check.id}`)
    }
  }
  for (const id of current.required_checks ?? []) {
    requiredRefs.add(id)
    requiredRefs.add(`required-check:${id}`)
  }

  const classifiedUnknowns = (manifest?.unknowns ?? [])
    .slice()
    .map((entry) => {
      const required = entry.ref !== null && requiredRefs.has(entry.ref)
      return {
        code: entry.code,
        detail: entry.detail,
        ref: entry.ref,
        classification: required ? "required" : "informational",
      }
    })
    .sort(
      (left, right) =>
        compareText(left.code, right.code) ||
        compareText(left.ref ?? "", right.ref ?? "") ||
        compareText(left.detail, right.detail),
    )
  const requiredUnknown = classifiedUnknowns.some((entry) => entry.classification === "required")

  const invalidationReasons = policyInvalidationReasons(current, {
    trustFailure,
    toolVersionMismatch,
    bundleFindings: bundleFindings.length > 0,
    claimMismatch,
    lineageUnknown,
    requiredUnknown,
  })

  const computedObligations = obligationsRaw.map((item) => {
    const disposition = obligationDisposition(
      { binding: item.binding, result: item.result },
      facts,
      {
        hasIntegrityFailure,
        claimMismatch,
        bundleFindings: bundleFindings.length > 0,
        trustFailure,
        requiredUnknown,
        lineageUnknown,
      },
    )
    return {
      ...item,
      disposition: disposition.disposition,
      reasons: disposition.reasons,
    }
  })

  const anyObligationUnknownCoverage = computedObligations.some(
    (item) =>
      item.disposition === "unknown" ||
      item.result === "unknown" ||
      item.receiptResults.some((entry) => entry.result === "unknown"),
  )
  const conservativeRerunRequired =
    !current.supplied ||
    current.inputs === null ||
    current.dependency_coverage !== "complete" ||
    lineageUnknown ||
    allFindings.length > 0 ||
    requiredUnknown ||
    anyObligationUnknownCoverage

  const sanitizedFindingsList = sanitizedFindings(allFindings)
  const integrityState = hasIntegrityFailure ? "findings" : "valid"

  const bundleIdentity =
    manifest === null
      ? {
          present: false,
          schema_version: null,
          kind: null,
          bundle_id: null,
          created_at: null,
          producer: null,
          supported_versions: [],
          original_provenance: null,
          subject: null,
          policy_digest: null,
          spec: null,
          digest_algorithm: null,
          digest_domains: [],
          scope: null,
        }
      : sanitizedObject({
          present: true,
          schema_version: manifest.schema_version,
          kind: manifest.kind,
          bundle_id: manifest.bundle_id,
          created_at: manifest.created_at,
          producer: manifest.producer,
          supported_versions: manifest.supported_versions,
          original_provenance: manifest.original_provenance,
          subject: manifest.subject,
          policy_digest: manifest.policy_digest,
          spec: manifest.spec,
          digest_algorithm: manifest.digest_algorithm,
          digest_domains: manifest.digest_domains,
          scope: manifest.scope,
        })

  const configSpec =
    packet?.spec ?? (manifest === null ? null : {
      id: manifest.spec.id,
      digest: manifest.spec.digest,
      scope: manifest.spec.scope,
    })
  const checks = (packet?.checks ?? [])
    .slice()
    .sort((left, right) => compareText(left.id, right.id) || Number(right.required) - Number(left.required))
    .map((check) => ({
      id: check.id,
      required: check.required,
      ref: `required-check:${check.id}`,
    }))
  const requiredCheckRefs = uniqueSorted([
    ...(packet?.checks ?? []).filter((check) => check.required).map((check) => `required-check:${check.id}`),
    ...(current.required_checks ?? []).map((id) => `required-check:${id}`),
  ])

  const artifactReferences = (manifest?.artifacts ?? [])
    .slice()
    .sort((left, right) => compareText(left.path, right.path))
    .map((entry) =>
      sanitizedObject({
        path: entry.path,
        role: entry.role,
        id: entry.id,
        media_type: entry.media_type,
        size: entry.size,
        exact_bytes_digest: entry.digest.value,
        canonical_json_digest: entry.canonical_json_digest.value,
        provenance: entry.provenance,
      }),
    )

  const obligations = computedObligations.map((item) => {
    const evidenceRefs = item.receiptResults.map(
      (entry) => `receipt:${entry.receipt_id}#${entry.predicate}`,
    )
    const artifactRefs = item.receiptResults.map((entry) => entry.artifact_path)
    return sanitizedObject({
      ref: `obligation:${item.definition.id}`,
      id: item.definition.id,
      kind: item.definition.kind,
      statement: item.definition.statement,
      task: item.definition.task,
      spec: item.definition.spec,
      source: item.definition.source,
      binding: item.binding,
      predicate: item.predicate,
      receipt_results: item.receiptResults,
      evidence_refs: uniqueSorted(evidenceRefs),
      artifact_references: uniqueSorted(artifactRefs),
      result: item.result,
      disposition: item.disposition,
      reasons: item.reasons,
    })
  })

  const unknowns = classifiedUnknowns.map((entry) => sanitizedObject(entry))
  const unknownCoverage = {
    total: classifiedUnknowns.length,
    required_count: classifiedUnknowns.filter((entry) => entry.classification === "required").length,
    informational_count: classifiedUnknowns.filter((entry) => entry.classification === "informational").length,
    required_refs: uniqueSorted(
      classifiedUnknowns.flatMap((entry) =>
        entry.classification === "required" && entry.ref !== null ? [entry.ref] : [],
      ),
    ),
    informational_refs: uniqueSorted(
      classifiedUnknowns.flatMap((entry) =>
        entry.classification === "informational" && entry.ref !== null ? [entry.ref] : [],
      ),
    ),
  }

  const omissions = (manifest?.omissions ?? [])
    .slice()
    .sort((left, right) => compareText(left.code, right.code) || compareText(left.scope, right.scope))
    .map((entry) => sanitizedObject({ code: entry.code, detail: entry.detail, scope: entry.scope }))

  const lineage =
    manifest === null
      ? null
      : sanitizedObject({
          status: manifest.lineage.status,
          parents: manifest.lineage.parents,
          omissions: manifest.lineage.omissions,
        })

  const exitCode: 0 | 1 =
    sanitizedFindingsList.length === 0 &&
    invalidationReasons.length === 0 &&
    !conservativeRerunRequired &&
    computedObligations.every((item) => item.disposition === "recorded-pass")
      ? 0
      : 1

  const bundlePresent = manifest !== null
  const projection: ReviewReadyProjection = {
    schema: REVIEW_READY_SCHEMA,
    contract_version: REVIEW_READY_CONTRACT_VERSION,
    query_only: true,
    authorization: REVIEW_READY_AUTHORIZATION,
    enforce_eligible: false,
    boundary: REVIEW_READY_BOUNDARY,
    untrusted_data_notice: UNTRUSTED_DATA_NOTICE,
    exit_code: exitCode,
    bundle: bundleIdentity,
    integrity: {
      state: integrityState,
      findings: sanitizedFindingsList,
    },
    findings: sanitizedFindingsList,
    recorded_provenance: {
      status: bundlePresent ? "recorded" : "invalid",
      level: "declared",
      authentication: "none",
      authorization: REVIEW_READY_AUTHORIZATION,
    },
    applicability: {
      status: current.applicability.status,
      current_supplied: current.applicability.current_supplied,
      supplied_fields: stringList(current.applicability.supplied_fields),
      states: { ...current.applicability.states },
    },
    invalidation_reasons: invalidationReasons,
    policy_digest: manifest === null ? null : sanitizeText(manifest.policy_digest),
    tool_version: {
      recorded_producers: stringList(current.recorded_producers),
      receipt_producers: stringList(current.receipt_producers),
      manifest_producers: stringList(current.manifest_producers),
      trusted_producers:
        current.trusted_producers === null ? null : stringList(current.trusted_producers),
      untrusted_producers: stringList(current.untrusted_producers),
      applicability_state: current.applicability.states.tool_version,
      compatibility_only: true,
      authentication: "none",
    },
    config_identity: {
      status: configSpec !== null ? "known" : "unknown",
      spec:
        configSpec === null
          ? null
          : sanitizedObject({
              id: configSpec.id,
              digest: configSpec.digest,
              scope: [...configSpec.scope].sort(compareText),
            }),
      packet_checks: checks.map((check) => sanitizedObject(check)),
      required_check_refs: uniqueSorted(requiredCheckRefs),
      digest_algorithm: manifest === null ? null : manifest.digest_algorithm,
      digest_domains: manifest === null ? [] : [...manifest.digest_domains],
      digest_identity:
        manifest === null
          ? { status: "unknown", algorithm: null, domains: [] }
          : {
              status: "known",
              algorithm: manifest.digest_algorithm,
              domains: [...manifest.digest_domains],
            },
    },
    criteria: criteria.map((criterion) => sanitizedObject(criterion)),
    obligations,
    subject_dependency_digests: {
      subject: {
        recorded: manifest === null ? null : sanitizedObject(manifest.subject),
        current: current.subject === null ? null : sanitizedObject(current.subject),
        state: current.applicability.states.subject,
        current_supplied: current.supplied,
      },
      inputs: current.input_comparison.map((entry) => sanitizedObject(entry)),
    },
    dependency_coverage: current.dependency_coverage,
    conservative_rerun_required: conservativeRerunRequired,
    trust_basis: {
      provenance_level: "declared",
      authentication: "none",
      recorded_provenance_status: bundlePresent ? "recorded" : "invalid",
      integrity: integrityState,
      applicability: current.applicability.status,
      trusted_producers:
        current.trusted_producers === null ? null : stringList(current.trusted_producers),
      untrusted_producers: stringList(current.untrusted_producers),
      compatibility_only: true,
      enforce_eligible: false,
      authorization: REVIEW_READY_AUTHORIZATION,
      merge_authority: "none",
      assessment_vs_enforced: {
        mode: "assessment",
        enforced: false,
        authorization: REVIEW_READY_AUTHORIZATION,
      },
      boundary: REVIEW_READY_BOUNDARY,
    },
    artifact_references: artifactReferences,
    unknowns,
    unknown_coverage: sanitizedObject(unknownCoverage),
    omissions,
    lineage,
    exclusions: [...EXCLUDED_BY_DEFAULT],
  }

  const json = stableJson(projection)
  const markdown = renderReviewReadyMarkdown(projection)
  return { projection, json, markdown, exitCode }
}
