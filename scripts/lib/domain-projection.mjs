// domain-projection.mjs — pure confirmed domain projection (SPEC-0148 / #40).
//
// Projects only human-confirmed terms, invariants, examples and bounded
// contexts with provenance and a named consumer benefit. Markdown remains the
// authoritative source; candidates/hypotheses/unconfirmed items never project.
// No filesystem, network, clock, model or writes.

import { createHash } from "node:crypto"
import { parseGlossary, validateGlossaryDocument } from "./decision-integrity.mjs"
import { parseFrontmatter } from "../../src/kernel/contracts/markdown.ts"

export const SCHEMA_VERSION = "1.0.0"
export const PRODUCER = Object.freeze({ name: "domain-projection", version: "1.0.0" })
export const ITEM_TYPES = Object.freeze(["term", "invariant", "example", "bounded_context"])

const SECTION_TYPES = Object.freeze({
  terms: "term",
  invariants: "invariant",
  examples: "example",
  "bounded contexts": "bounded_context",
})

const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value)
const nonEmpty = (value) => typeof value === "string" && value.trim().length > 0
const normalize = (value) => String(value ?? "").replace(/\s+/g, " ").trim()
const sha256Digest = (text) => `sha256:${createHash("sha256").update(String(text ?? ""), "utf8").digest("hex")}`
const add = (findings, level, code, path, message) => findings.push({ level, code, path, message })
const error = (findings, code, path, message) => add(findings, "error", code, path, message)

/** Validate one structured confirmed domain item. Pure; returns a normalized copy. */
export function validateDomainItem(item) {
  const findings = []
  if (!isObject(item)) {
    error(findings, "malformed-domain-item", "item", "domain item must be an object")
    return { ok: false, findings, item: null }
  }
  const type = nonEmpty(item.type) ? normalize(item.type).toLowerCase() : ""
  if (!ITEM_TYPES.includes(type)) error(findings, "invalid-domain-type", "type", `type must be one of ${ITEM_TYPES.join(", ")}`)
  const name = nonEmpty(item.name) ? normalize(item.name) : ""
  if (!name) error(findings, "missing-domain-name", "name", "domain item needs a name")
  const statement = nonEmpty(item.statement) ? normalize(item.statement) : ""
  if (!statement) error(findings, "missing-domain-meaning", "statement", "domain item needs a confirmed statement/meaning")
  const status = nonEmpty(item.status) ? normalize(item.status).toLowerCase() : ""
  if (status === "candidate" || status === "proposed" || status === "open") {
    error(findings, "candidate-not-confirmed", "status", "a candidate domain item never projects")
  } else if (status === "hypothesis") {
    error(findings, "hypothesis-not-confirmed", "status", "a hypothesis domain item never projects")
  } else if (status !== "confirmed") {
    error(findings, "unconfirmed-domain-item", "status", "domain item status must be explicitly confirmed")
  }
  if (item.authority !== "human") error(findings, "missing-human-authority", "authority", "confirmed domain item needs human authority")
  const provenance = isObject(item.provenance) ? item.provenance : null
  const confirmedBy = provenance && nonEmpty(provenance.confirmed_by) ? normalize(provenance.confirmed_by) : ""
  const source = provenance && nonEmpty(provenance.source) ? normalize(provenance.source) : ""
  if (!provenance || !confirmedBy || !source) {
    error(findings, "missing-domain-provenance", "provenance", "confirmed domain item needs confirmed_by and source provenance")
  }
  const consumer = nonEmpty(item.consumer) ? normalize(item.consumer) : ""
  if (!consumer) error(findings, "missing-consumer-benefit", "consumer", "domain item needs a named consumer benefit")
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

/** Parse a confirmed-domain Markdown view (frontmatter + four sections). */
export function parseDomainMarkdown(markdown) {
  const parsed = parseFrontmatter(String(markdown ?? ""))
  const data = isObject(parsed.data) ? parsed.data : {}
  const items = []
  const malformed = []
  const lines = String(markdown ?? "").split(/\r?\n/)
  let currentType = null
  let start = 0
  if (parsed.error) return { data, items, malformed, error: parsed.error }
  if (lines[0]?.trim() === "---") {
    for (let i = 1; i < lines.length; i++) {
      if (lines[i].trim() === "---") {
        start = i + 1
        break
      }
    }
  }
  for (let i = start; i < lines.length; i++) {
    const line = lines[i]
    const trimmed = line.trim()
    const heading = trimmed.match(/^##\s+(.+?)\s*#*$/)
    if (heading) {
      currentType = SECTION_TYPES[heading[1].trim().toLowerCase()] ?? null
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
      name: normalize(match[2]),
      statement: normalize(match[3]),
      line: i + 1,
    })
  }
  return { data, items, malformed, error: parsed.error ?? null }
}

/**
 * Validate a confirmed domain Markdown view and produce a read-only projection.
 * Never mutates input, writes files or invents domain knowledge.
 */
export function validateDomainMarkdown(markdown, { consumer = null } = {}) {
  const findings = []
  const parsed = parseDomainMarkdown(markdown)
  if (parsed.error) error(findings, "malformed-domain", "frontmatter", parsed.error)
  const { data } = parsed
  const status = nonEmpty(data.status) ? normalize(data.status).toLowerCase() : ""
  if (status === "candidate" || status === "proposed" || status === "open") {
    error(findings, "candidate-not-confirmed", "status", "a candidate domain document never projects")
  } else if (status === "hypothesis") {
    error(findings, "hypothesis-not-confirmed", "status", "a hypothesis domain document never projects")
  } else if (status !== "confirmed") {
    error(findings, "unconfirmed-domain-item", "status", "domain document status must be explicitly confirmed")
  }
  if (data.authority !== "human") error(findings, "missing-human-authority", "authority", "domain document needs human authority")
  const confirmedBy = nonEmpty(data.confirmed_by) ? normalize(data.confirmed_by) : ""
  const source = nonEmpty(data.source) ? normalize(data.source) : ""
  if (!confirmedBy || !source) error(findings, "missing-domain-provenance", "provenance", "domain document needs confirmed_by and source")
  const domain = nonEmpty(data.domain) ? normalize(data.domain) : ""
  if (!domain) error(findings, "missing-domain", "domain", "domain document needs a domain name")
  const docConsumer = nonEmpty(data.consumer) ? normalize(data.consumer) : ""
  if (!docConsumer) error(findings, "missing-consumer-benefit", "consumer", "domain document needs a named consumer benefit")
  else if (consumer !== null && docConsumer !== consumer) {
    error(findings, "consumer-mismatch", "consumer", `domain document is for consumer ${docConsumer}, not ${consumer}`)
  }
  for (const bad of parsed.malformed) {
    error(findings, "malformed-domain-item", `lines.${bad.line}`, `malformed ${bad.type} item: ${bad.raw}`)
  }
  if (parsed.items.length === 0) error(findings, "missing-domain-items", "items", "domain document has no confirmed items")
  const seen = new Map()
  const buckets = { term: [], invariant: [], example: [], bounded_context: [] }
  for (const item of parsed.items) {
    const path = `${item.type}.${item.name || `line-${item.line}`}`
    if (item.marker === "candidate" || item.marker === "proposed" || item.marker === "open") {
      error(findings, "candidate-not-confirmed", path, `${item.name} is marked candidate`)
    } else if (item.marker === "hypothesis") {
      error(findings, "hypothesis-not-confirmed", path, `${item.name} is marked hypothesis`)
    } else if (item.marker !== "confirmed") {
      error(findings, "unconfirmed-domain-item", path, `${item.name} lacks an explicit [confirmed] marker`)
    }
    if (!item.name) error(findings, "missing-domain-name", path, "domain item needs a name")
    if (!item.statement) error(findings, "missing-domain-meaning", path, `${item.name || "item"} has no meaning/statement`)
    const key = item.name.toLowerCase()
    if (seen.has(key)) error(findings, "duplicate-domain-item", path, `duplicate domain item ${item.name}`)
    seen.set(key, (seen.get(key) ?? 0) + 1)
    if (ITEM_TYPES.includes(item.type)) buckets[item.type].push({ name: item.name, statement: item.statement })
  }
  const ok = !findings.some((entry) => entry.level === "error")
  const projection = ok
    ? {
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
      }
    : null
  return { ok, findings, projection }
}

/**
 * Project accepted glossary terms (reusing decision-integrity's glossary
 * validator) for a named consumer with explicit provenance.
 */
export function projectGlossaryTerms(glossaryMarkdown, { consumer = null, confirmed_by = null, source = null } = {}) {
  const findings = []
  const checked = validateGlossaryDocument(glossaryMarkdown)
  if (!checked.ok) findings.push(...checked.findings)
  const consumerName = nonEmpty(consumer) ? normalize(consumer) : ""
  if (!consumerName) error(findings, "missing-consumer-benefit", "consumer", "glossary projection needs a named consumer benefit")
  const confirmedBy = nonEmpty(confirmed_by) ? normalize(confirmed_by) : ""
  const sourceRef = nonEmpty(source) ? normalize(source) : ""
  if (!confirmedBy || !sourceRef) error(findings, "missing-domain-provenance", "provenance", "glossary projection needs confirmed_by and source")
  const ok = !findings.some((entry) => entry.level === "error")
  const terms = checked.ok
    ? parseGlossary(glossaryMarkdown)
        .filter((entry) => entry.status === "accepted")
        .map((entry) => ({ name: entry.term, statement: entry.meaning, ...(entry.avoids ? { avoids: entry.avoids } : {}) }))
    : []
  const projection = ok
    ? {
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
      }
    : null
  return { ok, findings, projection }
}

export function renderDomainProjection(result) {
  const lines = [
    `DomainProjection ${result.projection?.domain ?? "?"} (${result.projection?.consumer ?? "?"}) — ${result.ok ? "OK" : "FINDINGS"}`,
  ]
  if (result.projection) {
    const p = result.projection
    lines.push(
      `source: ${p.source} ${p.source_digest} | terms: ${p.terms.length} | invariants: ${p.invariants.length} | examples: ${p.examples.length} | bounded_contexts: ${p.bounded_contexts.length} | semantic_equivalence: ${p.semantic_equivalence}`,
    )
  }
  for (const finding of result.findings) lines.push(`[${finding.level}] ${finding.code} ${finding.path} — ${finding.message}`)
  if (result.findings.length === 0) lines.push("no findings")
  return `${lines.join("\n")}\n`
}
