// domain-projection.test.ts — strict TypeScript compile and runtime checks
// for the pure DomainProjection and glossary owners (SPEC-0235).
//
// Model-free and pure: representative domain items, Markdown documents and
// glossary reports are built with satisfies, exported type-only declarations
// are pinned with type-level assertions, and the validation, parser,
// projection and renderer paths are exercised at runtime. No cast, model,
// network, paid draw or repository write is involved.

import { test } from "node:test"
import assert from "node:assert/strict"
import {
  ITEM_TYPES,
  PRODUCER,
  SCHEMA_VERSION,
  parseDomainMarkdown,
  projectGlossaryTerms,
  renderDomainProjection,
  validateDomainItem,
  validateDomainMarkdown,
} from "./domain-projection.ts"
import { parseGlossary, validateGlossaryDocument } from "./glossary.ts"
import type {
  DomainFinding,
  DomainGlossaryOptions,
  DomainItem,
  DomainItemInput,
  DomainItemType,
  DomainItemValidationResult,
  DomainMalformedItem,
  DomainMarkdownOptions,
  DomainParsedItem,
  DomainProjection,
  DomainProjectionEntry,
  DomainProjectionResult,
  DomainProjectionTerm,
  DomainRenderFinding,
  DomainRenderInput,
  ParsedDomainMarkdown,
} from "./domain-projection.ts"
import type {
  GlossaryDocumentReport,
  GlossaryDocumentTerm,
  GlossaryEntry,
  GlossaryFinding,
} from "./glossary.ts"

type Equal<Left, Right> =
  (<Type>() => Type extends Left ? 1 : 2) extends (<Type>() => Type extends Right ? 1 : 2)
    ? true
    : false
type Expect<Condition extends true> = Condition
type RequiredKeys<Value> = {
  [Key in keyof Value]-?: {} extends Pick<Value, Key> ? never : Key
}[keyof Value]
type OptionalKeys<Value> = {
  [Key in keyof Value]-?: {} extends Pick<Value, Key> ? Key : never
}[keyof Value]

type SchemaVersionLiteral = Expect<Equal<typeof SCHEMA_VERSION, "1.0.0">>
type ProducerName = Expect<Equal<(typeof PRODUCER)["name"], "domain-projection">>
type ProducerVersion = Expect<Equal<(typeof PRODUCER)["version"], "1.0.0">>
type ItemTypeLiteral = Expect<
  Equal<DomainItemType, "term" | "invariant" | "example" | "bounded_context">
>
type ItemTypesElement = Expect<Equal<(typeof ITEM_TYPES)[number], DomainItemType>>

type ItemKeys = Expect<
  Equal<
    keyof DomainItem,
    "type" | "name" | "statement" | "status" | "authority" | "provenance" | "consumer"
  >
>
type ItemRequiredKeys = Expect<Equal<RequiredKeys<DomainItem>, keyof DomainItem>>
type ItemStatusType = Expect<Equal<DomainItem["status"], "confirmed">>
type ItemAuthorityType = Expect<Equal<DomainItem["authority"], "human">>
type ItemProvenanceKeys = Expect<
  Equal<keyof DomainItem["provenance"], "confirmed_by" | "source">
>

type ItemInputKeys = Expect<
  Equal<
    keyof DomainItemInput,
    "type" | "name" | "statement" | "status" | "authority" | "provenance" | "consumer"
  >
>
type ItemInputOptionalKeys = Expect<Equal<OptionalKeys<DomainItemInput>, keyof DomainItemInput>>
type ItemInputProvenanceType = Expect<
  Equal<
    DomainItemInput["provenance"],
    { confirmed_by?: unknown; source?: unknown } | undefined
  >
>

type FindingKeys = Expect<Equal<keyof DomainFinding, "level" | "code" | "path" | "message">>
type FindingLevelType = Expect<Equal<DomainFinding["level"], "error">>
type ItemResultKeys = Expect<
  Equal<keyof DomainItemValidationResult, "ok" | "findings" | "item">
>
type ItemResultItemType = Expect<Equal<DomainItemValidationResult["item"], DomainItem | null>>

type ParsedItemKeys = Expect<
  Equal<keyof DomainParsedItem, "type" | "marker" | "name" | "statement" | "line">
>
type ParsedItemMarkerType = Expect<Equal<DomainParsedItem["marker"], string | null>>
type MalformedItemKeys = Expect<Equal<keyof DomainMalformedItem, "type" | "line" | "raw">>
type ParsedKeys = Expect<
  Equal<keyof ParsedDomainMarkdown, "data" | "items" | "malformed" | "error">
>
type ParsedDataKeys = Expect<Equal<keyof ParsedDomainMarkdown["data"], string>>
type ParsedErrorType = Expect<Equal<ParsedDomainMarkdown["error"], string | null>>

type MarkdownOptionsKeys = Expect<Equal<keyof DomainMarkdownOptions, "consumer">>
type MarkdownOptionsOptionalKeys = Expect<Equal<OptionalKeys<DomainMarkdownOptions>, "consumer">>
type MarkdownOptionsConsumerType = Expect<
  Equal<DomainMarkdownOptions["consumer"], string | null | undefined>
>
type GlossaryOptionsKeys = Expect<
  Equal<keyof DomainGlossaryOptions, "consumer" | "confirmed_by" | "source">
>
type GlossaryOptionsOptionalKeys = Expect<
  Equal<OptionalKeys<DomainGlossaryOptions>, "consumer" | "confirmed_by" | "source">
>

type EntryKeys = Expect<Equal<keyof DomainProjectionEntry, "name" | "statement">>
type TermOptionalKeys = Expect<Equal<OptionalKeys<DomainProjectionTerm>, "avoids">>
type TermAvoidsType = Expect<Equal<DomainProjectionTerm["avoids"], string | undefined>>

type ProjectionKeys = Expect<
  Equal<
    keyof DomainProjection,
    | "schema_version"
    | "producer"
    | "source"
    | "source_digest"
    | "domain"
    | "consumer"
    | "authority"
    | "confirmed_by"
    | "source_document"
    | "terms"
    | "invariants"
    | "examples"
    | "bounded_contexts"
    | "semantic_equivalence"
  >
>
type ProjectionRequiredKeys = Expect<Equal<RequiredKeys<DomainProjection>, keyof DomainProjection>>
type ProjectionSchemaType = Expect<Equal<DomainProjection["schema_version"], "1.0.0">>
type ProjectionSourceType = Expect<Equal<DomainProjection["source"], "markdown">>
type ProjectionEquivalenceType = Expect<Equal<DomainProjection["semantic_equivalence"], "unknown">>
type ProjectionTermsType = Expect<Equal<DomainProjection["terms"], DomainProjectionTerm[]>>
type ProjectionInvariantsType = Expect<
  Equal<DomainProjection["invariants"], DomainProjectionEntry[]>
>

type ResultSuccess = Extract<DomainProjectionResult, { ok: true }>
type ResultFailure = Extract<DomainProjectionResult, { ok: false }>
type ResultSuccessProjection = Expect<Equal<ResultSuccess["projection"], DomainProjection>>
type ResultFailureProjection = Expect<Equal<ResultFailure["projection"], null>>
type ResultSuccessFindings = Expect<Equal<ResultSuccess["findings"], DomainFinding[]>>
type ResultFailureFindings = Expect<Equal<ResultFailure["findings"], DomainFinding[]>>

type RenderFindingKeys = Expect<
  Equal<keyof DomainRenderFinding, "level" | "code" | "path" | "message">
>
type RenderRequiredKeys = Expect<Equal<RequiredKeys<DomainRenderInput>, "findings">>
type RenderOptionalKeys = Expect<
  Equal<OptionalKeys<DomainRenderInput>, "ok" | "projection">
>
type RenderProjectionType = Expect<
  Equal<DomainRenderInput["projection"], DomainProjection | null | undefined>
>

type ValidateItemInput = Expect<Equal<Parameters<typeof validateDomainItem>[0], unknown>>
type ValidateItemReturn = Expect<
  Equal<ReturnType<typeof validateDomainItem>, DomainItemValidationResult>
>
type ParseInput = Expect<Equal<Parameters<typeof parseDomainMarkdown>[0], unknown>>
type ParseReturn = Expect<Equal<ReturnType<typeof parseDomainMarkdown>, ParsedDomainMarkdown>>
type ValidateInput = Expect<Equal<Parameters<typeof validateDomainMarkdown>[0], unknown>>
type ValidateOptions = Expect<
  Equal<Parameters<typeof validateDomainMarkdown>[1], DomainMarkdownOptions | undefined>
>
type ValidateReturn = Expect<
  Equal<ReturnType<typeof validateDomainMarkdown>, DomainProjectionResult>
>
type ProjectInput = Expect<Equal<Parameters<typeof projectGlossaryTerms>[0], unknown>>
type ProjectOptions = Expect<
  Equal<Parameters<typeof projectGlossaryTerms>[1], DomainGlossaryOptions | undefined>
>
type ProjectReturn = Expect<Equal<ReturnType<typeof projectGlossaryTerms>, DomainProjectionResult>>
type RenderInputType = Expect<Equal<Parameters<typeof renderDomainProjection>[0], DomainRenderInput>>
type RenderReturn = Expect<Equal<ReturnType<typeof renderDomainProjection>, string>>

type GlossaryEntryKeys = Expect<
  Equal<keyof GlossaryEntry, "term" | "meaning" | "avoids" | "status" | "provenance" | "line">
>
type GlossaryEntryTermType = Expect<Equal<GlossaryEntry["term"], string>>
type GlossaryFindingKeys = Expect<
  Equal<keyof GlossaryFinding, "level" | "code" | "path" | "message">
>
type GlossaryDocumentTermKeys = Expect<
  Equal<keyof GlossaryDocumentTerm, "term" | "status" | "line">
>
type GlossaryReportKeys = Expect<
  Equal<keyof GlossaryDocumentReport, "ok" | "findings" | "terms">
>
type GlossaryReportFindingsType = Expect<
  Equal<GlossaryDocumentReport["findings"], GlossaryFinding[]>
>
type GlossaryReportTermsType = Expect<
  Equal<GlossaryDocumentReport["terms"], GlossaryDocumentTerm[]>
>
type ParseGlossaryInput = Expect<Equal<Parameters<typeof parseGlossary>[0], unknown>>
type ParseGlossaryReturn = Expect<Equal<ReturnType<typeof parseGlossary>, GlossaryEntry[]>>
type ValidateGlossaryInput = Expect<
  Equal<Parameters<typeof validateGlossaryDocument>[0], unknown>
>
type ValidateGlossaryReturn = Expect<
  Equal<ReturnType<typeof validateGlossaryDocument>, GlossaryDocumentReport>
>

const EXPECTED_RUNTIME_EXPORTS = [
  "ITEM_TYPES",
  "PRODUCER",
  "SCHEMA_VERSION",
  "parseDomainMarkdown",
  "projectGlossaryTerms",
  "renderDomainProjection",
  "validateDomainItem",
  "validateDomainMarkdown",
]

const domainItemInput = {
  type: "term",
  name: "Retention period",
  statement: "How long exported reports are kept.",
  status: "confirmed",
  authority: "human",
  provenance: { confirmed_by: "product lead", source: "session turn 2" },
  consumer: "groom-backlog",
} satisfies DomainItemInput

const expectedItem = {
  type: "term",
  name: "Retention period",
  statement: "How long exported reports are kept.",
  status: "confirmed",
  authority: "human",
  provenance: { confirmed_by: "product lead", source: "session turn 2" },
  consumer: "groom-backlog",
} satisfies DomainItem

const validDomainMarkdown = `---
domain: retention
consumer: groom-backlog
status: confirmed
authority: human
confirmed_by: product lead
source: session turn 2
---
# Domain: Retention

## Terms
- [confirmed] **Retention period** — how long exported reports are kept before automatic deletion.

## Invariants
- [confirmed] **Inv-1** — exported reports older than the retention period are deleted.
`

const validGlossaryMarkdown = `# Glossary

**Retention period**:
How long exported reports are kept.
_Avoid_: storage age
`

const expectedEntry = {
  name: "Retention period",
  statement: "how long exported reports are kept before automatic deletion.",
} satisfies DomainProjectionEntry

const expectedParsedItem = {
  type: "term",
  marker: "confirmed",
  name: "Retention period",
  statement: "how long exported reports are kept before automatic deletion.",
  line: 12,
} satisfies DomainParsedItem

const expectedRenderFinding = {
  level: "error",
  code: "malformed-domain",
  path: "frontmatter",
  message: "missing YAML frontmatter",
} satisfies DomainRenderFinding

test("runtime modules expose exactly the declared export names and frozen constants", async () => {
  const owner = await import("./domain-projection.ts")
  const glossaryOwner = await import("./glossary.ts")
  assert.deepEqual(Object.keys(owner).sort(), EXPECTED_RUNTIME_EXPORTS)
  assert.deepEqual(Object.keys(glossaryOwner).sort(), ["parseGlossary", "validateGlossaryDocument"])
  assert.equal(SCHEMA_VERSION, "1.0.0")
  assert.deepEqual({ ...PRODUCER }, { name: "domain-projection", version: "1.0.0" })
  assert.deepEqual([...ITEM_TYPES], ["term", "invariant", "example", "bounded_context"])
  for (const value of [PRODUCER, ITEM_TYPES]) {
    assert.equal(Object.isFrozen(value), true)
  }
  assert.equal(Object.hasOwn(owner, "DomainItem"), false)
  assert.equal(Object.hasOwn(owner, "DomainProjection"), false)
  assert.equal(Object.hasOwn(owner, "DomainProjectionResult"), false)
  assert.equal(Object.hasOwn(glossaryOwner, "GlossaryEntry"), false)
})

test("typed item and document inputs satisfy exported domain types and run smoke checks", () => {
  const itemBefore = JSON.stringify(domainItemInput)
  const itemResult = validateDomainItem(domainItemInput)
  assert.equal(itemResult.ok, true)
  assert.deepEqual(itemResult.findings, [])
  if (itemResult.item) {
    assert.deepEqual(itemResult.item, { ...expectedItem })
  } else {
    assert.fail("expected a normalized domain item")
  }
  assert.equal(JSON.stringify(domainItemInput), itemBefore)

  const parsed = parseDomainMarkdown(validDomainMarkdown)
  assert.equal(parsed.error, null)
  assert.deepEqual(parsed.items.map((entry) => entry.type), ["term", "invariant"])
  const firstParsed = parsed.items[0]
  if (firstParsed) {
    assert.deepEqual(firstParsed, { ...expectedParsedItem, line: firstParsed.line })
  } else {
    assert.fail("expected parsed domain items")
  }
  assert.equal(parsed.malformed.length, 0)

  const result = validateDomainMarkdown(validDomainMarkdown, { consumer: "groom-backlog" })
  assert.equal(result.ok, true)
  assert.deepEqual(result.findings, [])
  if (result.ok) {
    const projection: DomainProjection = result.projection
    assert.equal(projection.domain, "retention")
    assert.equal(projection.consumer, "groom-backlog")
    assert.equal(projection.authority, "human")
    assert.equal(projection.semantic_equivalence, "unknown")
    assert.equal(projection.terms.length, 1)
    assert.equal(projection.invariants.length, 1)
    assert.equal(projection.examples.length, 0)
    assert.equal(projection.bounded_contexts.length, 0)
    assert.match(projection.source_digest, /^sha256:[a-f0-9]{64}$/)
    const firstTerm = projection.terms[0]
    if (firstTerm) {
      assert.deepEqual(firstTerm, expectedEntry)
    } else {
      assert.fail("expected a projected term")
    }
    const renderInput = {
      ok: true,
      findings: result.findings,
      projection: result.projection,
    } satisfies DomainRenderInput
    const rendered = renderDomainProjection(renderInput)
    assert.equal(rendered, renderDomainProjection(renderInput))
    assert.match(rendered, /DomainProjection retention \(groom-backlog\) — OK/)
    assert.match(rendered, /terms: 1 \| invariants: 1 \| examples: 0 \| bounded_contexts: 0/)
    assert.match(rendered, /semantic_equivalence: unknown/)
    assert.match(rendered, /no findings/)
  } else {
    assert.fail("expected the typed domain document to validate")
  }
})

test("typed glossary inputs satisfy exported types and run smoke checks", () => {
  const glossaryBefore = validGlossaryMarkdown
  const parsed = parseGlossary(validGlossaryMarkdown)
  assert.equal(parsed.length, 1)
  const first = parsed[0]
  if (first) {
    assert.equal(first.term, "Retention period")
    assert.equal(first.meaning, "How long exported reports are kept.")
    assert.equal(first.avoids, "storage age")
    assert.equal(first.status, "accepted")
    assert.equal(first.provenance, "")
  } else {
    assert.fail("expected one parsed glossary entry")
  }
  const report = validateGlossaryDocument(validGlossaryMarkdown)
  assert.equal(report.ok, true)
  assert.deepEqual(report.findings, [])
  assert.equal(report.terms.length, 1)
  const projection = projectGlossaryTerms(validGlossaryMarkdown, {
    consumer: "groom-backlog",
    confirmed_by: "product lead",
    source: "docs/glossary.md",
  })
  assert.equal(projection.ok, true)
  if (projection.ok) {
    assert.equal(projection.projection.domain, "glossary")
    assert.equal(projection.projection.terms.length, 1)
    const term = projection.projection.terms[0]
    if (term) {
      assert.equal(term.name, "Retention period")
      assert.equal(term.avoids, "storage age")
    } else {
      assert.fail("expected a projected glossary term")
    }
  } else {
    assert.fail("expected the typed glossary projection to succeed")
  }
  assert.equal(validGlossaryMarkdown, glossaryBefore)
})

test("malformed input smoke checks keep findings, null projections and renderer findings", () => {
  const invalidItem = validateDomainItem(null)
  assert.equal(invalidItem.ok, false)
  assert.equal(invalidItem.item, null)
  const itemFinding = invalidItem.findings[0]
  if (itemFinding) {
    assert.equal(itemFinding.level, "error")
    assert.equal(itemFinding.code, "malformed-domain-item")
    assert.equal(itemFinding.path, "item")
  } else {
    assert.fail("expected a malformed item finding")
  }

  const parsed = parseDomainMarkdown("not markdown")
  assert.equal(parsed.error, "missing YAML frontmatter")
  assert.deepEqual(parsed.items, [])

  const invalidDocument = validateDomainMarkdown("not markdown")
  assert.equal(invalidDocument.ok, false)
  if (invalidDocument.ok) {
    assert.fail("expected the invalid document to fail")
  } else {
    assert.equal(invalidDocument.projection, null)
    const documentFinding = invalidDocument.findings[0]
    if (documentFinding) {
      assert.equal(documentFinding.code, "malformed-domain")
      assert.equal(documentFinding.path, "frontmatter")
      assert.equal(documentFinding.message, "missing YAML frontmatter")
    } else {
      assert.fail("expected a malformed document finding")
    }
  }

  const invalidProjection = projectGlossaryTerms("", { consumer: null, confirmed_by: null, source: null })
  assert.equal(invalidProjection.ok, false)
  if (invalidProjection.ok) {
    assert.fail("expected the empty glossary projection to fail")
  } else {
    assert.equal(invalidProjection.projection, null)
    assert.ok(invalidProjection.findings.length >= 3)
  }

  const rendered = renderDomainProjection({
    ok: false,
    findings: [expectedRenderFinding],
    projection: null,
  } satisfies DomainRenderInput)
  assert.match(rendered, /DomainProjection \? \(\?\) — FINDINGS/)
  assert.match(rendered, /\[error\] malformed-domain frontmatter — missing YAML frontmatter/)
})
