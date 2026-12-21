import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  ITEM_TYPES,
  PRODUCER,
  parseDomainMarkdown,
  projectGlossaryTerms,
  renderDomainProjection,
  SCHEMA_VERSION,
  validateDomainItem,
  validateDomainMarkdown,
} from "./domain-projection.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "..", "..")
const cli = join(repo, "scripts", "domain-projection.mjs")
const fixture = JSON.parse(readFileSync(new URL("./fixtures/domain-projections.json", import.meta.url), "utf8"))
const clone = (value) => JSON.parse(JSON.stringify(value))

test("the frozen domain fixtures accept confirmed items and reject candidates or unconfirmed views", () => {
  assert.equal(fixture.schema_version, "1.0.0")
  assert.equal(SCHEMA_VERSION, "1.0.0")
  assert.equal(PRODUCER.name, "domain-projection")
  assert.deepEqual([...ITEM_TYPES], ["term", "invariant", "example", "bounded_context"])
  assert.equal(fixture.item_cases.length, 11)
  assert.equal(fixture.domain_cases.length, 17)
  assert.equal(fixture.glossary_cases.length, 5)
  for (const item of fixture.item_cases) {
    const before = clone(item.item)
    const result = validateDomainItem(item.item)
    const codes = result.findings.map((finding) => finding.code)
    assert.equal(result.ok, item.expected.ok, `${item.name}: ${codes.join(",")}`)
    for (const code of item.expected.codes) assert.ok(codes.includes(code), `${item.name}: ${code}`)
    assert.deepEqual(item.item, before, `${item.name}: no mutation`)
  }
  for (const item of fixture.domain_cases) {
    const before = item.markdown
    const result = validateDomainMarkdown(item.markdown, { consumer: item.consumer })
    const codes = result.findings.map((finding) => finding.code)
    assert.equal(result.ok, item.expected.ok, `${item.name}: ${codes.join(",")}`)
    for (const code of item.expected.codes) assert.ok(codes.includes(code), `${item.name}: ${code}`)
    assert.equal(item.markdown, before, `${item.name}: no mutation`)
    if (result.ok) {
      assert.equal(result.projection.source, "markdown")
      assert.equal(result.projection.authority, "human")
      assert.equal(result.projection.semantic_equivalence, "unknown")
      assert.match(result.projection.source_digest, /^sha256:[a-f0-9]{64}$/)
      if (item.expected.counts) {
        for (const [key, count] of Object.entries(item.expected.counts)) {
          assert.equal(result.projection[key].length, count, `${item.name}.${key}`)
        }
      }
    } else {
      assert.equal(result.projection, null)
    }
  }
  for (const item of fixture.glossary_cases) {
    const result = projectGlossaryTerms(item.markdown, item.options)
    const codes = result.findings.map((finding) => finding.code)
    assert.equal(result.ok, item.expected.ok, `${item.name}: ${codes.join(",")}`)
    for (const code of item.expected.codes) assert.ok(codes.includes(code), `${item.name}: ${code}`)
    if (result.ok) {
      assert.equal(result.projection.terms.length, item.expected.terms)
      assert.deepEqual(result.projection.invariants, [])
      assert.equal(result.projection.source, "markdown")
      assert.equal(result.projection.authority, "human")
    } else {
      assert.equal(result.projection, null)
    }
  }
})

test("domain Markdown parses all four confirmed sections deterministically", () => {
  const item = fixture.domain_cases.find((entry) => entry.name === "valid-full")
  const parsed = parseDomainMarkdown(item.markdown)
  assert.equal(parsed.error, null)
  assert.deepEqual(parsed.items.map((entry) => entry.type), ["term", "invariant", "example", "bounded_context"])
  const result = validateDomainMarkdown(item.markdown)
  assert.equal(result.ok, true)
  assert.equal(result.projection.domain, "retention")
  assert.equal(result.projection.consumer, "groom-backlog")
  assert.equal(result.projection.confirmed_by, "product lead")
  assert.equal(result.projection.source_document, "session turn 2")
  assert.deepEqual(result.projection.terms, [
    { name: "Retention period", statement: "how long exported reports are kept before automatic deletion." },
  ])
  assert.equal(validateDomainMarkdown(item.markdown).projection.source_digest, result.projection.source_digest)
})

test("the real accepted glossary projects terms only with provenance and no mutation", () => {
  const record = readFileSync(join(repo, "docs", "glossary.md"), "utf8")
  const result = projectGlossaryTerms(record, {
    consumer: "groom-backlog",
    confirmed_by: "Peritia project glossary",
    source: "docs/glossary.md",
  })
  assert.equal(result.ok, true, result.findings.map((f) => f.code).join(","))
  assert.equal(result.projection.terms.length, 58)
  assert.ok(result.projection.terms.some((term) => term.name === "DecisionFrontier"))
  assert.ok(result.projection.terms.some((term) => term.name === "Evidence eligibility"))
  assert.equal(result.projection.consumer, "groom-backlog")
  assert.equal(result.projection.source_document, "docs/glossary.md")
  assert.equal(result.projection.semantic_equivalence, "unknown")
  assert.equal(readFileSync(join(repo, "docs", "glossary.md"), "utf8"), record)
})

test("the renderer is deterministic", () => {
  const item = fixture.domain_cases.find((entry) => entry.name === "valid-full")
  const result = validateDomainMarkdown(item.markdown)
  assert.equal(renderDomainProjection(result), renderDomainProjection(result))
  assert.match(renderDomainProjection(result), /semantic_equivalence: unknown/)
  assert.match(renderDomainProjection(result), /terms: 1 \| invariants: 1 \| examples: 1 \| bounded_contexts: 1/)
})

test("the read-only CLI supports glossary and domain modes with 0/1/2 exits", () => {
  const dir = mkdtempSync(join(tmpdir(), "domain-projection-"))
  try {
    const item = fixture.domain_cases.find((entry) => entry.name === "valid-full")
    const domainPath = join(dir, "retention.md")
    writeFileSync(domainPath, item.markdown)
    const domainRun = spawnSync(process.execPath, [cli, "--domain", domainPath, "--consumer", "groom-backlog", "--json"], {
      cwd: dir,
      encoding: "utf8",
    })
    assert.equal(domainRun.status, 0, domainRun.stderr)
    assert.equal(JSON.parse(domainRun.stdout).ok, true)
    assert.equal(readFileSync(domainPath, "utf8"), item.markdown)

    const invalid = fixture.domain_cases.find((entry) => entry.name === "candidate-item")
    const invalidPath = join(dir, "candidate.md")
    writeFileSync(invalidPath, invalid.markdown)
    const badRun = spawnSync(process.execPath, [cli, "--domain", invalidPath], { cwd: dir, encoding: "utf8" })
    assert.equal(badRun.status, 1)
    assert.match(badRun.stdout, /candidate-not-confirmed/)

    const glossaryRun = spawnSync(
      process.execPath,
      [
        cli,
        "--glossary",
        join(repo, "docs", "glossary.md"),
        "--consumer",
        "groom-backlog",
        "--confirmed-by",
        "Peritia project glossary",
        "--source",
        "docs/glossary.md",
        "--json",
      ],
      { cwd: dir, encoding: "utf8" },
    )
    assert.equal(glossaryRun.status, 0, glossaryRun.stderr)
    assert.equal(JSON.parse(glossaryRun.stdout).projection.terms.length, 58)

    const missing = spawnSync(process.execPath, [cli], { cwd: dir, encoding: "utf8" })
    assert.equal(missing.status, 2)
    const both = spawnSync(process.execPath, [cli, "--glossary", "a", "--domain", "b"], { cwd: dir, encoding: "utf8" })
    assert.equal(both.status, 2)
    const notFound = spawnSync(process.execPath, [cli, "--domain", join(dir, "missing.md")], { cwd: dir, encoding: "utf8" })
    assert.equal(notFound.status, 2)
    const help = spawnSync(process.execPath, [cli, "--help"], { cwd: dir, encoding: "utf8" })
    assert.equal(help.status, 0)
    assert.match(help.stdout, /Usage:/)

    for (const file of [cli, new URL("./domain-projection.mjs", import.meta.url).pathname]) {
      assert.doesNotMatch(readFileSync(file, "utf8"), /writeFile|appendFile|node:http|node:https|\bfetch\s*\(|--model|Date\.now/)
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
