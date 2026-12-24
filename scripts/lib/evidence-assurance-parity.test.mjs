// Frozen golden parity vectors for assurance projection JSON/text/digests.
// Model-free: synthetic fixture and existing strict-TS owner only.

import { test } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const assurance = await import("../../src/capabilities/evidence/assurance-projection.ts")

const HERE = dirname(fileURLToPath(import.meta.url))
const TEST_PATH = fileURLToPath(import.meta.url)
const FIXTURE_PATH = join(HERE, "fixtures", "evidence-assurance-parity.json")
const FIXTURE_SHA256 = "6424cb03a110d394ec1631e82c9b14af8396a9954a7d6e8c2a220450a8048623"
const FIXTURE_BYTES = 120524
const FIXTURE_CASE_COUNT = 4
const FIXTURE_SCHEMA = "peritia/evidence-assurance-parity/1"
const FIXTURE_SCHEMA_VERSION = "1.0.0"

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function sha256Hex(text) {
  return createHash("sha256").update(text, "utf8").digest("hex")
}

function readFixture() {
  const text = readFileSync(FIXTURE_PATH, "utf8")
  return { text, fixture: JSON.parse(text) }
}

function verifyCounts(fixture) {
  assert.equal(fixture.schema, FIXTURE_SCHEMA, "fixture schema tag")
  assert.equal(fixture.schema_version, FIXTURE_SCHEMA_VERSION, "fixture schema version")
  assert.equal(fixture.case_count, FIXTURE_CASE_COUNT, "fixture case count constant")
  assert.equal(fixture.vectors.length, FIXTURE_CASE_COUNT, "vector count matches case_count")
}

function verifyVector(vector) {
  const inputBefore = clone(vector.input)
  const optionsBefore = clone(vector.options)
  const expected = vector.expected
  const result = assurance.buildAssuranceProjection(vector.input, vector.options)
  const parsed = JSON.parse(result.json)
  assert.equal(result.exitCode, expected.exit_code, `${vector.name}: exit code`)
  assert.equal(result.json, expected.json, `${vector.name}: exact JSON`)
  assert.equal(result.markdown, expected.markdown, `${vector.name}: exact Markdown`)
  assert.equal(sha256Hex(result.json), expected.json_sha256, `${vector.name}: JSON SHA-256`)
  assert.equal(
    sha256Hex(result.markdown),
    expected.markdown_sha256,
    `${vector.name}: Markdown SHA-256`,
  )
  assert.deepEqual(
    JSON.parse(JSON.stringify(result.projection)),
    parsed,
    `${vector.name}: projection matches JSON`,
  )
  assert.equal(
    assurance.renderAssuranceMarkdown(result.projection),
    expected.markdown,
    `${vector.name}: direct Markdown render`,
  )
  assert.equal(
    assurance.renderAssuranceMarkdown(result.projection),
    result.markdown,
    `${vector.name}: render agreement`,
  )

  assert.equal(result.projection.schema, assurance.ASSURANCE_PROJECTION_SCHEMA)
  assert.equal(result.projection.contract_version, assurance.ASSURANCE_PROJECTION_CONTRACT_VERSION)
  assert.equal(result.projection.kind, assurance.ASSURANCE_KIND)
  assert.equal(result.projection.query_only, true, `${vector.name}: query_only true`)
  assert.equal(result.projection.enforce_eligible, false, `${vector.name}: enforce_eligible false`)
  assert.equal(result.projection.authorization, assurance.ASSURANCE_AUTHORIZATION)
  assert.equal(
    assurance.ASSURANCE_AUTHORIZATION,
    "none — assessment data only; never approval or an enforced gate allow",
    "authorization constant",
  )
  assert.equal(result.projection.boundary, assurance.ASSURANCE_BOUNDARY)
  for (const item of result.projection.obligations) {
    assert.equal(item.enforce_eligible, false, `${vector.name}: obligation enforce_eligible false`)
  }
  for (const item of result.projection.required_predicates) {
    assert.equal(item.enforce_eligible, false, `${vector.name}: predicate enforce_eligible false`)
  }

  const budget = result.projection.budget
  const summary = expected.budget_summary
  assert.equal(budget.max_bytes, summary.max_bytes, `${vector.name}: budget max_bytes`)
  assert.equal(budget.source_cap_bytes, summary.source_cap_bytes, `${vector.name}: source cap`)
  assert.equal(budget.truncated, summary.truncated, `${vector.name}: truncated flag`)
  assert.equal(budget.omitted_count, summary.omitted_count, `${vector.name}: omitted_count`)
  assert.deepEqual(budget.omitted_refs, summary.omitted_refs, `${vector.name}: omitted_refs`)
  assert.equal(
    budget.required_unknowns_preserved,
    summary.required_unknowns_preserved,
    `${vector.name}: required unknowns preserved flag`,
  )
  assert.equal(budget.cap_exceeded, summary.cap_exceeded, `${vector.name}: cap_exceeded`)
  assert.equal(
    budget.cap_exceeded_by_required_unknowns,
    summary.cap_exceeded_by_required_unknowns,
    `${vector.name}: cap_exceeded_by_required_unknowns`,
  )
  assert.equal(
    budget.cap_exceeded_by_envelope,
    summary.cap_exceeded_by_envelope,
    `${vector.name}: cap_exceeded_by_envelope`,
  )
  assert.equal(budget.required_unknowns_preserved, true, `${vector.name}: unknowns preserved`)

  assert.equal(
    Object.hasOwn(vector.input.pending, "authorization"),
    false,
    `${vector.name}: pending input holds no fabricated authorization`,
  )
  assert.equal(
    Object.hasOwn(vector.input.context, "authorization"),
    false,
    `${vector.name}: context input holds no fabricated authorization`,
  )
  const inputText = JSON.stringify(vector.input)
  assert.equal(
    inputText.includes(assurance.ASSURANCE_AUTHORIZATION),
    false,
    `${vector.name}: fixture facts omit authorization constant`,
  )
  assert.equal(
    inputText.includes("assessment data only"),
    false,
    `${vector.name}: fixture facts omit assessment authorization text`,
  )
  assert.deepEqual(vector.input, inputBefore, `${vector.name}: input not mutated`)
  assert.deepEqual(vector.options, optionsBefore, `${vector.name}: options not mutated`)

  const repeat = assurance.buildAssuranceProjection(vector.input, vector.options)
  assert.deepEqual(repeat, result, `${vector.name}: deterministic repeat`)
  assert.equal(result.json.includes(process.cwd()), false, `${vector.name}: root independent`)
  assert.equal(result.markdown.includes(process.cwd()), false, `${vector.name}: root independent md`)

  if (vector.name === "clean-default-8192-exit-0") {
    assert.equal(result.exitCode, 0)
    assert.equal(budget.max_bytes, 8192)
    assert.equal(budget.max_bytes, assurance.DEFAULT_ASSURANCE_MAX_BYTES)
    assert.equal(budget.truncated, false)
    assert.deepEqual(parsed.findings, [])
  } else if (vector.name === "findings-exit-1-dedup-sorted") {
    assert.equal(result.exitCode, 1)
    assert.equal(parsed.findings.length, 2, "deduplicated findings count")
    assert.deepEqual(
      parsed.findings.map((item) => item.detail),
      ["other detail", "same detail"],
    )
    assert.equal(parsed.diagnostics.length, 1, "deduplicated diagnostics count")
  } else if (vector.name === "truncated-small-cap-preserves-unknowns") {
    assert.equal(budget.max_bytes, 4500)
    assert.equal(budget.truncated, true)
    assert.equal(budget.omitted_count > 0, true)
    assert.equal(budget.omitted_refs.length > 0, true)
    assert.equal(
      parsed.required_unknowns.length,
      vector.input.pending.required_unknowns.length,
      "required unknowns retained",
    )
    assert.deepEqual(
      parsed.required_unknowns.map((item) => item.code),
      ["missing-current-policy", "obligation-requires_approval"],
    )
  } else if (vector.name === "tiny-cap-required-unknowns-exceeded") {
    assert.equal(budget.max_bytes, 1)
    assert.equal(budget.cap_exceeded, true)
    assert.equal(budget.cap_exceeded_by_required_unknowns, true)
    assert.equal(budget.required_unknowns_preserved, true)
    assert.deepEqual(
      parsed.required_unknowns.map((item) => item.code),
      ["missing-current-policy", "obligation-requires_approval"],
    )
  } else {
    assert.fail(`unknown assurance vector ${vector.name}`)
  }
}

function verifyFixture(fixture) {
  verifyCounts(fixture)
  for (const vector of fixture.vectors) verifyVector(vector)
}

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")
}

test("frozen fixture pins schema tag, case count, SHA-256, byte length and synthetic content", () => {
  const { text, fixture } = readFixture()
  assert.equal(sha256Hex(text), FIXTURE_SHA256, "fixture SHA-256")
  assert.equal(Buffer.byteLength(text), FIXTURE_BYTES, "fixture byte length")
  assert.equal(fixture.schema, FIXTURE_SCHEMA)
  assert.equal(fixture.schema_version, FIXTURE_SCHEMA_VERSION)
  verifyCounts(fixture)
  for (const forbidden of ["/Users", "/home", "/tmp", "/private", "/etc", "http://", "https://"]) {
    assert.equal(text.includes(forbidden), false, `fixture omits forbidden content ${forbidden}`)
  }
  for (const pattern of [
    new RegExp("\\b" + "sk" + "-[A-Za-z0-9_-]{8,}"),
    new RegExp("\\b" + "gh" + "[pousr]_[A-Za-z0-9]{16,}"),
    new RegExp("\\b" + "AK" + "IA[0-9A-Z]{16}\\b"),
    new RegExp("BEGIN " + "[A-Z ]+PRIVATE KEY"),
  ]) {
    assert.doesNotMatch(text, pattern, `fixture omits secret pattern ${pattern}`)
  }
  assert.equal(text.includes(process.cwd()), false, "fixture text stays root independent")
})

test("every assurance vector matches the strict-TS owner", () => {
  const { fixture } = readFixture()
  verifyFixture(fixture)
})

test("assurance projection parity is repeatable", () => {
  const { text, fixture } = readFixture()
  verifyFixture(fixture)
  verifyFixture(fixture)
  assert.equal(readFileSync(FIXTURE_PATH, "utf8"), text)
})

test("temp-only drift mutations fail parity and leave repository fixture untouched", () => {
  const { text, fixture } = readFixture()
  const dir = mkdtempSync(join(tmpdir(), "evidence-assurance-parity-"))
  try {
    const mutations = [
      {
        label: "expected JSON",
        mutate(next) {
          next.vectors[0].expected.json = "{}"
        },
      },
      {
        label: "expected Markdown",
        mutate(next) {
          next.vectors[0].expected.markdown = "# drift\n"
        },
      },
      {
        label: "expected digest",
        mutate(next) {
          next.vectors[0].expected.json_sha256 = "0".repeat(64)
        },
      },
      {
        label: "case count",
        mutate(next) {
          next.case_count = FIXTURE_CASE_COUNT - 1
        },
      },
      {
        label: "schema version",
        mutate(next) {
          next.schema_version = "9.9.9"
        },
      },
    ]
    for (const [index, mutation] of mutations.entries()) {
      const mutated = clone(fixture)
      mutation.mutate(mutated)
      const mutatedText = `${JSON.stringify(mutated, null, 2)}\n`
      const tempFile = join(dir, `mutated-${index}.json`)
      writeFileSync(tempFile, mutatedText)
      const loaded = JSON.parse(readFileSync(tempFile, "utf8"))
      assert.notEqual(sha256Hex(mutatedText), FIXTURE_SHA256, `${mutation.label}: hash drifts`)
      assert.throws(() => verifyFixture(loaded), `${mutation.label}: parity comparison fails`)
    }
    assert.equal(readFileSync(FIXTURE_PATH, "utf8"), text, "repository fixture untouched")
    assert.equal(sha256Hex(readFileSync(FIXTURE_PATH, "utf8")), FIXTURE_SHA256)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("new test source omits forbidden tokens and effect imports", () => {
  const source = readFileSync(TEST_PATH, "utf8")
  const code = stripComments(source)
  const forbiddenTokens = [
    new RegExp("\\b" + "a" + "ny\\b"),
    new RegExp("\\b" + "a" + "s\\s+[A-Za-z_][A-Za-z0-9_]*\\b"),
    new RegExp("[A-Za-z0-9_" + "\\)" + "\\]]" + "!" + "(?!=)"),
    new RegExp("@" + "ts-" + "ignore"),
    new RegExp("@" + "ts-" + "expect-" + "error"),
    new RegExp("@" + "ts-" + "nocheck"),
  ]
  for (const pattern of forbiddenTokens) {
    assert.doesNotMatch(source, pattern, `forbidden token ${pattern} in test source`)
    assert.doesNotMatch(code, pattern, `forbidden token ${pattern} in test code`)
  }
  const specifiers = [
    ...code.matchAll(/from\s+"([^"]+)"/g),
    ...code.matchAll(/import\s*\(\s*"([^"]+)"\s*\)/g),
  ].map((match) => match[1])
  const allowedBuiltins = new Set([
    "node:test",
    "node:assert/strict",
    "node:crypto",
    "node:fs",
    "node:os",
    "node:path",
    "node:url",
  ])
  for (const specifier of specifiers) {
    if (specifier.startsWith(".")) continue
    assert.ok(allowedBuiltins.has(specifier), `allowed builtin import ${specifier}`)
  }
  assert.doesNotMatch(code, /\bnode:(?:http|https|net|tls|child_process|worker_threads)\b/)
  assert.doesNotMatch(code, /\bfetch\s*\(/)
  assert.doesNotMatch(code, /\bopenai\b|\banthropic\b|\bollama\b/i)
})
