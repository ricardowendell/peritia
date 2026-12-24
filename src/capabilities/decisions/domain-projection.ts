// domain-projection.ts — pure confirmed domain projection (SPEC-0148,
// extracted by SPEC-0235).
//
// Strict Node 24 native erasable TypeScript owner. Projects only
// human-confirmed terms, invariants, examples and bounded contexts with
// provenance and a named consumer benefit. Markdown remains the authoritative
// source; candidates, hypotheses and unconfirmed items never project. No
// filesystem, process, git, network, clock, randomness, model or write access.
// The legacy `scripts/lib/domain-projection.mjs` path stays a thin
// compatibility re-export preserving every export name, value and behavior.

import { createHash } from "node:crypto"
import { parseFrontmatter } from "../../kernel/contracts/markdown.ts"
import { parseGlossary, validateGlossaryDocument } from "./glossary.ts"

export type DomainItemType = "term" | "invariant" | "example" | "bounded_context"

export type DomainItemProvenance = {
  confirmed_by: string
  source: string
}

export type DomainItem = {
  type: string
  name: string
  statement: string
  status: "confirmed"
  authority: "human"
  provenance: DomainItemProvenance
  consumer: string
}

export type DomainItemInput = {
  type?: unknown
  name?: unknown
  statement?: unknown
  status?: unknown
  authority?: unknown
  provenance?: { confirmed_by?: unknown; source?: unknown }
  consumer?: unknown
}

export type DomainFinding = {
  level: "error"
  code: string
  path: string
  message: string
}

export type DomainItemValidationResult = {
  ok: boolean
  findings: DomainFinding[]
  item: DomainItem | null
}

export type DomainParsedItem = {
  type: DomainItemType
  marker: string | null
  name: string
  statement: string
  line: number
}

export type DomainMalformedItem = {
  type: DomainItemType
  line: number
  raw: string
}

export type DomainMarkdownFrontmatter = Record<string, string | string[]>

export type ParsedDomainMarkdown = {
  data: DomainMarkdownFrontmatter
  items: DomainParsedItem[]
  malformed: DomainMalformedItem[]
  error: string | null
}

export type DomainMarkdownOptions = {
  consumer?: string | null
}

export type DomainGlossaryOptions = {
  consumer?: string | null
  confirmed_by?: string | null
  source?: string | null
}

export type DomainProjectionEntry = {
  name: string
  statement: string
}

export type DomainProjectionTerm = DomainProjectionEntry & {
  avoids?: string
}

export type DomainProjection = {
  schema_version: "1.0.0"
  producer: { name: "domain-projection"; version: "1.0.0" }
  source: "markdown"
  source_digest: string
  domain: string
  consumer: string
  authority: "human"
  confirmed_by: string
  source_document: string
  terms: DomainProjectionTerm[]
  invariants: DomainProjectionEntry[]
  examples: DomainProjectionEntry[]
  bounded_contexts: DomainProjectionEntry[]
  semantic_equivalence: "unknown"
}

export type DomainProjectionResult =
  | { ok: true; findings: DomainFinding[]; projection: DomainProjection }
  | { ok: false; findings: DomainFinding[]; projection: null }

export type DomainRenderFinding = {
  level: string
  code: string
  path: string
  message: string
}

export type DomainRenderInput = {
  ok?: boolean
  findings: DomainRenderFinding[]
  projection?: DomainProjection | null
}

type UnknownRecord = Record<string, unknown>

type DomainBuckets = {
  term: DomainProjectionEntry[]
  invariant: DomainProjectionEntry[]
  example: DomainProjectionEntry[]
  bounded_context: DomainProjectionEntry[]
}

export const SCHEMA_VERSION = "1.0.0"
export const PRODUCER: Readonly<{ name: "domain-projection"; version: "1.0.0" }> = Object.freeze({
  name: "domain-projection",
  version: "1.0.0",
})
export const ITEM_TYPES: ReadonlyArray<DomainItemType> = Object.freeze([
  "term",
  "invariant",
  "example",
  "bounded_context",
])

const SECTION_TYPES: Readonly<Record<string, DomainItemType>> = Object.freeze({
  terms: "term",
  invariants: "invariant",
  examples: "example",
  "bounded contexts": "bounded_context",
})

const isObject = (value: unknown): value is UnknownRecord =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value)
const nonEmpty = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0
const normalize = (value: unknown): string => String(value ?? "").replace(/\s+/g, " ").trim()
const sha256Digest = (text: unknown): string =>
  `sha256:${createHash("sha256").update(String(text ?? ""), "utf8").digest("hex")}`
const add = (
  findings: DomainFinding[],
  level: "error",
  code: string,
  path: string,
  message: string,
): void => {
  findings.push({ level, code, path, message })
}
const error = (
  findings: DomainFinding[],
  code: string,
  path: string,
  message: string,
): void => add(findings, "error", code, path, message)
const isItemType = (value: string): value is DomainItemType =>
  ITEM_TYPES.some((item) => item === value)

/** Validate one structured confirmed domain item. Pure; returns a normalized copy. */
export function validateDomainItem(item: unknown): DomainItemValidationResult {
  const findings: DomainFinding[] = []
  if (!isObject(item)) {
    error(findings, "malformed-domain-item", "item", "domain item must be an object")
    return { ok: false, findings, item: null }
  }
  const type = nonEmpty(item.type) ? normalize(item.type).toLowerCase() : ""
  if (!isItemType(type)) {
    error(
      findings,
      "invalid-domain-type",
      "type",
      `type must be one of ${ITEM_TYPES.join(", ")}`,
    )
  }
  const name = nonEmpty(item.name) ? normalize(item.name) : ""
  if (!name) error(findings, "missing-domain-name", "name", "domain item needs a name")
  const statement = nonEmpty(item.statement) ? normalize(item.statement) : ""
  if (!statement) {
    error(
      findings,
      "missing-domain-meaning",
      "statement",
      "domain item needs a confirmed statement/meaning",
    )
  }
  const status = nonEmpty(item.status) ? normalize(item.status).toLowerCase() : ""
  if (status === "candidate" || status === "proposed" || status === "open") {
    error(findings, "candidate-not-confirmed", "status", "a candidate domain item never projects")
  } else if (status === "hypothesis") {
    error(findings, "hypothesis-not-confirmed", "status", "a hypothesis domain item never projects")
  } else if (status !== "confirmed") {
    error(
      findings,
      "unconfirmed-domain-item",
      "status",
      "domain item status must be explicitly confirmed",
    )
  }
  if (item.authority !== "human") {
    error(findings, "missing-human-authority", "authority", "confirmed domain item needs human authority")
  }
  const provenance = isObject(item.provenance) ? item.provenance : null
  const confirmedBy =
    provenance && nonEmpty(provenance.confirmed_by) ? normalize(provenance.confirmed_by) : ""
  const source = provenance && nonEmpty(provenance.source) ? normalize(provenance.source) : ""
  if (!provenance || !confirmedBy || !source) {
    error(
      findings,
      "missing-domain-provenance",
      "provenance",
      "confirmed domain item needs confirmed_by and source provenance",
    )
  }
  const consumer = nonEmpty(item.consumer) ? normalize(item.consumer) : ""
  if (!consumer) {
    error(findings, "missing-consumer-benefit", "consumer", "domain item needs a named consumer benefit")
  }
  return {
    ok: !findings.some((entry) => entry.level === "error"),
    findings,
    item: {
      type,
      name,
      statement,
      status: "confirmed",
      authority: "human",
      provenance: { confirmed_by: confirmedBy, source },
      consumer,
    },
  }
}

/** Parse a confirmed-domain Markdown view (frontmatter plus four sections). */
export function parseDomainMarkdown(markdown: unknown): ParsedDomainMarkdown {
  const parsed = parseFrontmatter(String(markdown ?? ""))
  const data: DomainMarkdownFrontmatter = parsed.data
  const items: DomainParsedItem[] = []
  const malformed: DomainMalformedItem[] = []
  const lines = String(markdown ?? "").split(/\r?\n/)
  let currentType: DomainItemType | null = null
  let start = 0
  if (parsed.error) return { data, items, malformed, error: parsed.error }
  if (lines[0]?.trim() === "---") {
    for (let i = 1; i < lines.length; i++) {
      if ((lines[i] ?? "").trim() === "---") {
        start = i + 1
        break
      }
    }
  }
  for (let i = start; i < lines.length; i++) {
    const line = lines[i] ?? ""
    const trimmed = line.trim()
    const heading = trimmed.match(/^##\s+(.+?)\s*#*$/)
    if (heading) {
      const headingName = heading[1] ?? ""
      currentType = SECTION_TYPES[headingName.trim().toLowerCase()] ?? null
      continue
    }
    if (/^#{1,6}\s/.test(trimmed)) {
      currentType = null
      continue
    }
    if (!currentType) continue
    if (!/^\s*[-*]\s+/.test(line)) continue
    const bullet = line.replace(/^\s*[-*]\s+/, "")
    const match = bullet.match(/^(?:\[([^\]]+)\]\s+)?\*\*(.+?)\*\*\s*(?:—|–|-|:)\s*(.*)$/)
    if (!match) {
      malformed.push({ type: currentType, line: i + 1, raw: trimmed })
      continue
    }
    items.push({
      type: currentType,
      marker: match[1] ? normalize(match[1]).toLowerCase() : null,
      name: normalize(match[2] ?? ""),
      statement: normalize(match[3] ?? ""),
      line: i + 1,
    })
  }
  return { data, items, malformed, error: parsed.error ?? null }
}

/**
 * Validate a confirmed domain Markdown view and produce a read-only projection.
 * Never mutates input, writes files or invents domain knowledge.
 */
export function validateDomainMarkdown(
  markdown: unknown,
  { consumer = null }: DomainMarkdownOptions = {},
): DomainProjectionResult {
  const findings: DomainFinding[] = []
  const parsed = parseDomainMarkdown(markdown)
  if (parsed.error) error(findings, "malformed-domain", "frontmatter", parsed.error)
  const { data } = parsed
  const status = nonEmpty(data.status) ? normalize(data.status).toLowerCase() : ""
  if (status === "candidate" || status === "proposed" || status === "open") {
    error(
      findings,
      "candidate-not-confirmed",
      "status",
      "a candidate domain document never projects",
    )
  } else if (status === "hypothesis") {
    error(
      findings,
      "hypothesis-not-confirmed",
      "status",
      "a hypothesis domain document never projects",
    )
  } else if (status !== "confirmed") {
    error(
      findings,
      "unconfirmed-domain-item",
      "status",
      "domain document status must be explicitly confirmed",
    )
  }
  if (data.authority !== "human") {
    error(findings, "missing-human-authority", "authority", "domain document needs human authority")
  }
  const confirmedBy = nonEmpty(data.confirmed_by) ? normalize(data.confirmed_by) : ""
  const source = nonEmpty(data.source) ? normalize(data.source) : ""
  if (!confirmedBy || !source) {
    error(
      findings,
      "missing-domain-provenance",
      "provenance",
      "domain document needs confirmed_by and source",
    )
  }
  const domain = nonEmpty(data.domain) ? normalize(data.domain) : ""
  if (!domain) error(findings, "missing-domain", "domain", "domain document needs a domain name")
  const docConsumer = nonEmpty(data.consumer) ? normalize(data.consumer) : ""
  if (!docConsumer) {
    error(
      findings,
      "missing-consumer-benefit",
      "consumer",
      "domain document needs a named consumer benefit",
    )
  } else if (consumer !== null && docConsumer !== consumer) {
    error(
      findings,
      "consumer-mismatch",
      "consumer",
      `domain document is for consumer ${docConsumer}, not ${consumer}`,
    )
  }
  for (const bad of parsed.malformed) {
    error(findings, "malformed-domain-item", `lines.${bad.line}`, `malformed ${bad.type} item: ${bad.raw}`)
  }
  if (parsed.items.length === 0) {
    error(findings, "missing-domain-items", "items", "domain document has no confirmed items")
  }
  const seen = new Map<string, number>()
  const buckets: DomainBuckets = { term: [], invariant: [], example: [], bounded_context: [] }
  for (const item of parsed.items) {
    const path = `${item.type}.${item.name || `line-${item.line}`}`
    if (item.marker === "candidate" || item.marker === "proposed" || item.marker === "open") {
      error(findings, "candidate-not-confirmed", path, `${item.name} is marked candidate`)
    } else if (item.marker === "hypothesis") {
      error(findings, "hypothesis-not-confirmed", path, `${item.name} is marked hypothesis`)
    } else if (item.marker !== "confirmed") {
      error(
        findings,
        "unconfirmed-domain-item",
        path,
        `${item.name} lacks an explicit [confirmed] marker`,
      )
    }
    if (!item.name) error(findings, "missing-domain-name", path, "domain item needs a name")
    if (!item.statement) {
      error(
        findings,
        "missing-domain-meaning",
        path,
        `${item.name || "item"} has no meaning/statement`,
      )
    }
    const key = item.name.toLowerCase()
    if (seen.has(key)) {
      error(findings, "duplicate-domain-item", path, `duplicate domain item ${item.name}`)
    }
    seen.set(key, (seen.get(key) ?? 0) + 1)
    if (isItemType(item.type)) {
      buckets[item.type].push({ name: item.name, statement: item.statement })
    }
  }
  const ok = !findings.some((entry) => entry.level === "error")
  if (!ok) return { ok: false, findings, projection: null }
  return {
    ok: true,
    findings,
    projection: {
      schema_version: SCHEMA_VERSION,
      producer: { ...PRODUCER },
      source: "markdown",
      source_digest: sha256Digest(markdown),
      domain,
      consumer: docConsumer,
      authority: "human",
      confirmed_by: confirmedBy,
      source_document: source,
      terms: buckets.term,
      invariants: buckets.invariant,
      examples: buckets.example,
      bounded_contexts: buckets.bounded_context,
      semantic_equivalence: "unknown",
    },
  }
}

/**
 * Project accepted glossary terms (reusing the shared glossary validator)
 * for a named consumer with explicit provenance.
 */
export function projectGlossaryTerms(
  glossaryMarkdown: unknown,
  { consumer = null, confirmed_by = null, source = null }: DomainGlossaryOptions = {},
): DomainProjectionResult {
  const findings: DomainFinding[] = []
  const checked = validateGlossaryDocument(glossaryMarkdown)
  if (!checked.ok) findings.push(...checked.findings)
  const consumerName = nonEmpty(consumer) ? normalize(consumer) : ""
  if (!consumerName) {
    error(
      findings,
      "missing-consumer-benefit",
      "consumer",
      "glossary projection needs a named consumer benefit",
    )
  }
  const confirmedBy = nonEmpty(confirmed_by) ? normalize(confirmed_by) : ""
  const sourceRef = nonEmpty(source) ? normalize(source) : ""
  if (!confirmedBy || !sourceRef) {
    error(
      findings,
      "missing-domain-provenance",
      "provenance",
      "glossary projection needs confirmed_by and source",
    )
  }
  const ok = !findings.some((entry) => entry.level === "error")
  if (!ok) return { ok: false, findings, projection: null }
  const terms: DomainProjectionTerm[] = checked.ok
    ? parseGlossary(glossaryMarkdown)
        .filter((entry) => entry.status === "accepted")
        .map((entry) => ({
          name: entry.term,
          statement: entry.meaning,
          ...(entry.avoids ? { avoids: entry.avoids } : {}),
        }))
    : []
  return {
    ok: true,
    findings,
    projection: {
      schema_version: SCHEMA_VERSION,
      producer: { ...PRODUCER },
      source: "markdown",
      source_digest: sha256Digest(glossaryMarkdown),
      domain: "glossary",
      consumer: consumerName,
      authority: "human",
      confirmed_by: confirmedBy,
      source_document: sourceRef,
      terms,
      invariants: [],
      examples: [],
      bounded_contexts: [],
      semantic_equivalence: "unknown",
    },
  }
}

export function renderDomainProjection(result: DomainRenderInput): string {
  const lines = [
    `DomainProjection ${result.projection?.domain ?? "?"} (${result.projection?.consumer ?? "?"}) — ${result.ok ? "OK" : "FINDINGS"}`,
  ]
  if (result.projection) {
    const p = result.projection
    lines.push(
      `source: ${p.source} ${p.source_digest} | terms: ${p.terms.length} | invariants: ${p.invariants.length} | examples: ${p.examples.length} | bounded_contexts: ${p.bounded_contexts.length} | semantic_equivalence: ${p.semantic_equivalence}`,
    )
  }
  for (const finding of result.findings) {
    lines.push(`[${finding.level}] ${finding.code} ${finding.path} — ${finding.message}`)
  }
  if (result.findings.length === 0) lines.push("no findings")
  return `${lines.join("\n")}\n`
}
