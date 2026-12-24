// Cross-family canonical JSON and SHA-256 parity vectors (SPEC-0238).
// Model-free: frozen synthetic fixture, existing family modules, temp-only state.

import { test } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const evidenceContract = await import("./evidence-contract.mjs")
const evidenceTyped = await import("../../src/capabilities/evidence/contract.ts")
const decisionContract = await import("./decision-contract.mjs")
const decisionContractTyped = await import("../../src/capabilities/decisions/decision-contract.ts")
const correctionProposal = await import("./correction-proposal.mjs")
const correctionProposalTyped = await import("../../src/capabilities/decisions/correction-proposal.ts")
const decisionFrontier = await import("./decision-frontier.mjs")
const decisionFrontierTyped = await import("../../src/capabilities/decisions/decision-frontier.ts")
const specContract = await import("./spec-contract.mjs")
const specContractTyped = await import("../../src/capabilities/spec/contract.ts")
const domainProjection = await import("./domain-projection.mjs")
const domainProjectionTyped = await import("../../src/capabilities/decisions/domain-projection.ts")
const experimentContract = await import("../../src/capabilities/exploration/experiment-contract.ts")
const evidenceAdapter = await import("./evidence-adapter.mjs")
const evalCache = await import("./evals/cache.mjs")
const profileResolver = await import("../../src/capabilities/profiles/resolver.ts")

const HERE = dirname(fileURLToPath(import.meta.url))
const TEST_PATH = fileURLToPath(import.meta.url)
const FIXTURE_PATH = join(HERE, "fixtures", "canonical-digest-parity.json")
const FIXTURE_SHA256 = "b46e7e9f0e1d9810c893d99610916f6403e4d096a00b3411c9d75fddffa5b220"
const FIXTURE_BYTES = 16460
const FIXTURE_CASE_COUNT = 16
const SECTION_COUNTS = Object.freeze({
  canonical_vectors: 5,
  family_vectors: 10,
  framing_vectors: 1,
})
const DIGEST_PATTERN = /^sha256:[a-f0-9]{64}$/

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function sha256Hex(text) {
  return createHash("sha256").update(text, "utf8").digest("hex")
}

function digestOfText(text) {
  return `sha256:${sha256Hex(text)}`
}

function reverseKeys(value) {
  if (Array.isArray(value)) return value.map(reverseKeys)
  if (value !== null && typeof value === "object") {
    const result = {}
    for (const key of Object.keys(value).reverse()) result[key] = reverseKeys(value[key])
    return result
  }
  return value
}

function readFixture() {
  const text = readFileSync(FIXTURE_PATH, "utf8")
  return { text, fixture: JSON.parse(text) }
}

function verifyCounts(fixture) {
  assert.equal(fixture.case_count, FIXTURE_CASE_COUNT, "fixture case_count constant")
  assert.deepEqual(
    {
      canonical_vectors: fixture.canonical_vectors.length,
      family_vectors: fixture.family_vectors.length,
      framing_vectors: fixture.framing_vectors.length,
    },
    SECTION_COUNTS,
    "fixture section counts",
  )
  const total =
    fixture.canonical_vectors.length + fixture.family_vectors.length + fixture.framing_vectors.length
  assert.equal(total, fixture.case_count, "fixture case_count matches vector total")
}

function verifyCanonicalVector(vector) {
  const before = clone(vector.input)
  const typedJson = evidenceTyped.canonical(vector.input)
  const wrapperJson = evidenceContract.canonical(vector.input)
  assert.equal(typeof typedJson, "string", `${vector.name}: canonical string`)
  assert.equal(wrapperJson, typedJson, `${vector.name}: wrapper canonical agreement`)
  assert.equal(typedJson, vector.expected.canonical_json, `${vector.name}: expected canonical JSON`)
  assert.equal(sha256Hex(typedJson), vector.expected.sha256_hex, `${vector.name}: expected sha256 hex`)
  assert.equal(digestOfText(typedJson), vector.expected.sha256_digest, `${vector.name}: expected digest`)
  assert.equal(sha256Hex(wrapperJson), vector.expected.sha256_hex, `${vector.name}: wrapper sha256 hex`)
  assert.equal(evidenceTyped.canonical(vector.input), typedJson, `${vector.name}: determinism`)
  assert.equal(
    evidenceTyped.canonical(reverseKeys(vector.input)),
    typedJson,
    `${vector.name}: key-order stability`,
  )
  assert.equal(sha256Hex(evidenceTyped.canonical(reverseKeys(vector.input))), vector.expected.sha256_hex)
  assert.deepEqual(vector.input, before, `${vector.name}: input not mutated`)
}

function verifyDecisionContractDigest(vector) {
  const input = vector.input.value
  const before = clone(input)
  const expected = vector.expected.digest
  assert.match(expected, DIGEST_PATTERN)
  assert.equal(decisionContract.digestOf(input), expected, "wrapper digestOf")
  assert.equal(decisionContractTyped.digestOf(input), expected, "typed digestOf")
  assert.equal(decisionContract.digestOf(reverseKeys(input)), expected, "digestOf key-order stability")
  assert.equal(decisionContract.digestOf(input), digestOfText(evidenceTyped.canonical(input)))
  assert.deepEqual(input, before, "digestOf input not mutated")
}

function verifyDecisionQuestion(vector) {
  const caseBefore = clone(vector.input.caseRecord)
  const policyBefore = clone(vector.input.policy)
  const wrapperQuestion = decisionContract.questionFor(vector.input.caseRecord, vector.input.policy)
  const typedQuestion = decisionContractTyped.questionFor(vector.input.caseRecord, vector.input.policy)
  assert.deepEqual(wrapperQuestion, vector.expected.question, "questionFor wrapper output")
  assert.deepEqual(typedQuestion, vector.expected.question, "questionFor typed output")
  assert.deepEqual(wrapperQuestion, typedQuestion, "questionFor wrapper/typed agreement")
  const expected = vector.expected.question_digest
  assert.match(expected, DIGEST_PATTERN)
  assert.equal(decisionContract.questionDigest(wrapperQuestion), expected, "questionDigest wrapper")
  assert.equal(decisionContractTyped.questionDigest(typedQuestion), expected, "questionDigest typed")
  assert.equal(
    decisionContract.questionDigest(wrapperQuestion),
    decisionContract.digestOf(wrapperQuestion),
    "questionDigest covers every question field",
  )
  assert.equal(
    decisionContract.questionDigest(reverseKeys(wrapperQuestion)),
    expected,
    "questionDigest key-order stability",
  )
  const withExtra = { ...wrapperQuestion, ignored_context: "ignored" }
  assert.equal(decisionContract.questionDigest(withExtra), expected, "questionDigest selects fields")
  assert.notEqual(
    decisionContract.digestOf(withExtra),
    expected,
    "digestOf covers the whole supplied object",
  )
  assert.deepEqual(vector.input.caseRecord, caseBefore, "questionFor case record not mutated")
  assert.deepEqual(vector.input.policy, policyBefore, "questionFor policy not mutated")
}

function verifyCorrectionContext(vector) {
  const text = vector.input.text
  const before = clone(vector.input)
  const expected = vector.expected.digest
  assert.match(expected, DIGEST_PATTERN)
  assert.equal(correctionProposal.contextDigest(text), expected, "contextDigest wrapper")
  assert.equal(correctionProposalTyped.contextDigest(text), expected, "contextDigest typed")
  assert.equal(correctionProposal.contextDigest(text), digestOfText(text), "raw UTF-8 framing")
  assert.notEqual(
    correctionProposal.contextDigest(text),
    decisionContract.digestOf(text),
    "raw text framing differs from canonical JSON framing",
  )
  assert.equal(correctionProposal.contextDigest(text), expected)
  assert.deepEqual(vector.input, before, "contextDigest input not mutated")
}

function verifyDecisionFrontier(vector) {
  const frontierBefore = clone(vector.input.frontier)
  const readinessBefore = clone(vector.input.readiness)
  const expected = vector.expected
  const validated = decisionFrontier.validateDecisionFrontier(vector.input.frontier)
  const validatedTyped = decisionFrontierTyped.validateDecisionFrontier(vector.input.frontier)
  assert.equal(validated.ok, expected.validate_ok, "validateDecisionFrontier wrapper")
  assert.equal(validatedTyped.ok, expected.validate_ok, "validateDecisionFrontier typed")
  assert.deepEqual(validated, validatedTyped, "validateDecisionFrontier wrapper/typed agreement")
  const projection = decisionFrontier.projectUnresolvedQuestions(vector.input.frontier)
  const projectionTyped = decisionFrontierTyped.projectUnresolvedQuestions(vector.input.frontier)
  assert.deepEqual(projection.open_questions, expected.open_questions, "projected open questions")
  assert.deepEqual(projectionTyped, projection, "projectUnresolvedQuestions wrapper/typed agreement")
  const applied = decisionFrontier.applyFrontierToReadiness(
    vector.input.readiness,
    vector.input.frontier,
    { specId: vector.input.specId },
  )
  const appliedTyped = decisionFrontierTyped.applyFrontierToReadiness(
    vector.input.readiness,
    vector.input.frontier,
    { specId: vector.input.specId },
  )
  assert.deepEqual(applied, appliedTyped, "applyFrontierToReadiness wrapper/typed agreement")
  assert.match(expected.frontier_digest, DIGEST_PATTERN)
  assert.equal(applied.frontier.digest, expected.frontier_digest, "frontier digest")
  assert.equal(
    applied.frontier.digest,
    decisionContract.digestOf(vector.input.frontier),
    "frontier digest is canonical JSON over supplied frontier",
  )
  assert.equal(
    applied.frontier.digest,
    digestOfText(evidenceTyped.canonical(vector.input.frontier)),
    "frontier digest matches evidence canonical",
  )
  assert.equal(applied.status, expected.readiness_status, "readiness status")
  assert.deepEqual(applied.frontier_blockers, expected.frontier_blockers, "frontier blockers")
  assert.deepEqual(applied.blocking_questions, expected.blocking_questions, "blocking questions")
  assert.equal(applied.authorization, false, "readiness report never authorizes")
  assert.equal(appliedTyped.status, applied.status)
  assert.deepEqual(vector.input.frontier, frontierBefore, "frontier input not mutated")
  assert.deepEqual(vector.input.readiness, readinessBefore, "readiness input not mutated")
}

function verifySpecContract(vector) {
  const text = vector.input.text
  const path = vector.input.path
  const expected = vector.expected
  const contract = specContract.projectSpecContract(text, { path })
  const contractTyped = specContractTyped.projectSpecContract(text, { path })
  assert.deepEqual(contract, contractTyped, "projectSpecContract wrapper/typed agreement")
  assert.match(expected.spec_digest, DIGEST_PATTERN)
  assert.match(expected.contract_digest, DIGEST_PATTERN)
  assert.equal(contract.spec.digest, expected.spec_digest, "raw spec digest")
  assert.equal(contract.spec.digest, digestOfText(text), "spec digest is raw UTF-8 text")
  const report = specContract.evaluateSpecReadiness(contract)
  const reportTyped = specContractTyped.evaluateSpecReadiness(contractTyped)
  assert.deepEqual(report, reportTyped, "evaluateSpecReadiness wrapper/typed agreement")
  assert.equal(report.contract_digest, expected.contract_digest, "canonical contract digest")
  assert.equal(
    report.contract_digest,
    decisionContract.digestOf(contract),
    "contract digest is canonical JSON over projected contract",
  )
  assert.equal(
    report.contract_digest,
    digestOfText(evidenceTyped.canonical(contract)),
    "contract digest matches evidence canonical",
  )
  assert.notEqual(report.contract_digest, contract.spec.digest, "raw text and canonical JSON framing differ")
  assert.equal(report.status, expected.readiness_status, "readiness status")
  assert.equal(contract.criteria.length, expected.criteria, "criteria count")
  assert.equal(text, vector.input.text, "spec text unchanged")
}

function verifyDomainProjection(vector) {
  const markdown = vector.input.markdown
  const result = domainProjection.validateDomainMarkdown(markdown)
  const resultTyped = domainProjectionTyped.validateDomainMarkdown(markdown)
  assert.deepEqual(result, resultTyped, "validateDomainMarkdown wrapper/typed agreement")
  assert.equal(result.ok, true, "domain projection ok")
  const expected = vector.expected
  assert.match(expected.source_digest, DIGEST_PATTERN)
  assert.equal(result.projection.source_digest, expected.source_digest, "raw source digest")
  assert.equal(result.projection.source_digest, digestOfText(markdown), "source digest is raw UTF-8 text")
  assert.notEqual(
    result.projection.source_digest,
    decisionContract.digestOf(markdown),
    "raw markdown framing differs from canonical JSON framing",
  )
  const summary = {
    source: result.projection.source,
    authority: result.projection.authority,
    semantic_equivalence: result.projection.semantic_equivalence,
    domain: result.projection.domain,
    consumer: result.projection.consumer,
    terms: result.projection.terms.length,
    invariants: result.projection.invariants.length,
    examples: result.projection.examples.length,
    bounded_contexts: result.projection.bounded_contexts.length,
  }
  assert.deepEqual(summary, expected.projection, "projection summary")
  assert.equal(result.projection.authority === "human", expected.projection.authority === "human")
  assert.equal(markdown, vector.input.markdown, "domain markdown unchanged")
}

function verifyCanonicalFamily(vector) {
  const input = vector.input.value
  const before = clone(input)
  const expectedJson = evidenceTyped.canonical(input)
  const expectedDigest = digestOfText(expectedJson)
  if (vector.family === "experiment-contract") {
    assert.equal(experimentContract.canonical(input), vector.expected.canonical_json)
    assert.equal(experimentContract.sha256Digest(input), vector.expected.digest)
    assert.equal(experimentContract.canonical(input), expectedJson, "experiment canonical agrees")
    assert.equal(experimentContract.sha256Digest(input), expectedDigest, "experiment digest agrees")
    assert.equal(experimentContract.canonical(reverseKeys(input)), vector.expected.canonical_json)
  } else if (vector.family === "evidence-adapter") {
    assert.equal(evidenceAdapter.digestOf(input), vector.expected.digest)
    assert.equal(evidenceAdapter.digestOf(input), expectedDigest, "adapter digest agrees")
    assert.equal(evidenceAdapter.digestOf(reverseKeys(input)), vector.expected.digest)
  } else if (vector.family === "evals-cache") {
    assert.equal(evalCache.canonical(input), vector.expected.canonical_json)
    assert.equal(evalCache.canonical(input), expectedJson, "cache canonical agrees")
    assert.equal(evalCache.canonical(reverseKeys(input)), vector.expected.canonical_json)
  } else if (vector.family === "profiles-resolver") {
    assert.equal(profileResolver.canonicalJson(input), vector.expected.canonical_json)
    assert.equal(profileResolver.canonicalJson(input), expectedJson, "resolver canonical agrees")
    assert.equal(profileResolver.canonicalJson(reverseKeys(input)), vector.expected.canonical_json)
  } else {
    assert.fail(`unknown canonical family ${vector.family}/${vector.name}`)
  }
  assert.deepEqual(input, before, `${vector.family}: input not mutated`)
}

function verifyFamilyVector(vector) {
  const key = `${vector.family}/${vector.name}`
  if (key === "decision-contract/digestOf") return verifyDecisionContractDigest(vector)
  if (key === "decision-contract/questionFor-questionDigest") return verifyDecisionQuestion(vector)
  if (key === "correction-proposal/contextDigest-raw-text") return verifyCorrectionContext(vector)
  if (key === "decision-frontier/applyFrontierToReadiness-frontier-digest-and-projections") {
    return verifyDecisionFrontier(vector)
  }
  if (key === "spec-contract/projectSpecContract-raw-spec-digest-and-readiness-contract-digest") {
    return verifySpecContract(vector)
  }
  if (key === "domain-projection/validateDomainMarkdown-raw-source-digest-and-projection") {
    return verifyDomainProjection(vector)
  }
  if (
    key === "experiment-contract/canonical-and-sha256Digest" ||
    key === "evidence-adapter/digestOf" ||
    key === "evals-cache/canonical" ||
    key === "profiles-resolver/canonicalJson"
  ) {
    return verifyCanonicalFamily(vector)
  }
  return assert.fail(`unknown family vector ${key}`)
}

function verifyFramingVector(vector) {
  const text = vector.input.text
  const before = clone(vector.input)
  const expected = vector.expected
  assert.match(expected.raw_text_digest, DIGEST_PATTERN)
  assert.match(expected.canonical_json_digest, DIGEST_PATTERN)
  assert.equal(correctionProposal.contextDigest(text), expected.raw_text_digest, "raw text digest")
  assert.equal(correctionProposalTyped.contextDigest(text), expected.raw_text_digest, "typed raw text digest")
  assert.equal(expected.raw_text_digest, digestOfText(text), "raw text digest has no domain tag")
  assert.equal(evidenceTyped.canonical(text), expected.canonical_json, "canonical JSON framing")
  assert.equal(evidenceContract.canonical(text), expected.canonical_json, "wrapper canonical JSON framing")
  assert.equal(decisionContract.digestOf(text), expected.canonical_json_digest, "canonical JSON digest")
  assert.equal(
    expected.canonical_json_digest,
    digestOfText(expected.canonical_json),
    "canonical JSON digest has no domain tag",
  )
  assert.notEqual(
    expected.raw_text_digest,
    expected.canonical_json_digest,
    "raw text and canonical JSON framing differ",
  )
  assert.notEqual(
    decisionContract.digestOf(text),
    digestOfText(text),
    "canonical JSON digest differs from raw text digest",
  )
  assert.deepEqual(vector.input, before, "framing input not mutated")
}

function verifyFixture(fixture) {
  assert.equal(fixture.schema_version, "1.0.0", "fixture schema version")
  assert.equal(fixture.domain_tag.exists, false, "no per-family domain tag exists")
  assert.match(fixture.domain_tag.note, /No per-family domain tag exists/)
  verifyCounts(fixture)
  for (const vector of fixture.canonical_vectors) verifyCanonicalVector(vector)
  for (const vector of fixture.family_vectors) verifyFamilyVector(vector)
  for (const vector of fixture.framing_vectors) verifyFramingVector(vector)
}

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")
}

test("the frozen fixture pins schema version, case counts, SHA-256 and synthetic content", () => {
  const { text, fixture } = readFixture()
  assert.equal(sha256Hex(text), FIXTURE_SHA256, "fixture SHA-256")
  assert.equal(Buffer.byteLength(text), FIXTURE_BYTES, "fixture byte length")
  assert.equal(fixture.schema_version, "1.0.0")
  assert.equal(fixture.domain_tag.exists, false)
  verifyCounts(fixture)
  for (const forbidden of ["/Users/", "/private/", "/tmp/", "/var/", "http://", "https://"]) {
    assert.equal(text.includes(forbidden), false, `fixture has no forbidden content ${forbidden}`)
  }
})

test("every fixture vector matches the current family implementation", () => {
  const { fixture } = readFixture()
  verifyFixture(fixture)
})

test("wrapper and typed owners agree and expose the same helper identity", () => {
  assert.equal(evidenceContract.canonical, evidenceTyped.canonical)
  assert.equal(decisionContract.digestOf, decisionContractTyped.digestOf)
  assert.equal(decisionContract.questionDigest, decisionContractTyped.questionDigest)
  assert.equal(decisionContract.questionFor, decisionContractTyped.questionFor)
  assert.equal(correctionProposal.contextDigest, correctionProposalTyped.contextDigest)
  assert.equal(decisionFrontier.validateDecisionFrontier, decisionFrontierTyped.validateDecisionFrontier)
  assert.equal(
    decisionFrontier.projectUnresolvedQuestions,
    decisionFrontierTyped.projectUnresolvedQuestions,
  )
  assert.equal(
    decisionFrontier.applyFrontierToReadiness,
    decisionFrontierTyped.applyFrontierToReadiness,
  )
  assert.equal(specContract.projectSpecContract, specContractTyped.projectSpecContract)
  assert.equal(specContract.evaluateSpecReadiness, specContractTyped.evaluateSpecReadiness)
  assert.equal(domainProjection.validateDomainMarkdown, domainProjectionTyped.validateDomainMarkdown)
})

test("canonical helpers agree across families and carry no per-family domain tag", () => {
  const { fixture } = readFixture()
  const canonicalVector = fixture.canonical_vectors.find(
    (vector) => vector.name === "combined-nested-unicode-scalars",
  )
  assert.ok(canonicalVector, "combined canonical vector present")
  const input = canonicalVector.input
  const before = clone(input)
  const canonicalJson = evidenceTyped.canonical(input)
  assert.equal(canonicalJson, evidenceContract.canonical(input))
  assert.equal(canonicalJson, experimentContract.canonical(input))
  assert.equal(canonicalJson, evalCache.canonical(input))
  assert.equal(canonicalJson, profileResolver.canonicalJson(input))
  const digest = `sha256:${sha256Hex(canonicalJson)}`
  assert.equal(decisionContract.digestOf(input), digest)
  assert.equal(decisionContractTyped.digestOf(input), digest)
  assert.equal(experimentContract.sha256Digest(input), digest)
  assert.equal(evidenceAdapter.digestOf(input), digest)
  assert.equal(evidenceContract.canonical(input), experimentContract.canonical(input))
  const labels = [
    "evidence",
    "decision-contract",
    "correction-proposal",
    "decision-frontier",
    "spec-contract",
    "domain-projection",
    "experiment-contract",
    "evidence-adapter",
    "evals-cache",
    "profiles-resolver",
  ]
  for (const label of labels) {
    assert.equal(canonicalJson.includes(label), false, `canonical JSON omits label ${label}`)
    assert.equal(digest.includes(label), false, `digest omits label ${label}`)
  }
  assert.deepEqual(input, before, "canonical agreement input not mutated")
})

test("raw-text and canonical-JSON framing differ while family raw digests stay untagged", () => {
  const { fixture } = readFixture()
  const framing = fixture.framing_vectors[0]
  assert.equal(correctionProposal.contextDigest(framing.input.text), framing.expected.raw_text_digest)
  assert.equal(correctionProposal.contextDigest(framing.input.text), digestOfText(framing.input.text))
  assert.notEqual(framing.expected.raw_text_digest, framing.expected.canonical_json_digest)
  const specVector = fixture.family_vectors.find((vector) => vector.family === "spec-contract")
  const domainVector = fixture.family_vectors.find((vector) => vector.family === "domain-projection")
  assert.equal(specVector.expected.spec_digest, digestOfText(specVector.input.text))
  assert.equal(domainVector.expected.source_digest, digestOfText(domainVector.input.markdown))
  assert.notEqual(specVector.expected.spec_digest, specVector.expected.contract_digest)
  assert.notEqual(domainVector.expected.source_digest, decisionContract.digestOf(domainVector.input.markdown))
  for (const digest of [
    specVector.expected.spec_digest,
    domainVector.expected.source_digest,
    framing.expected.raw_text_digest,
  ]) {
    assert.match(digest, DIGEST_PATTERN)
    assert.equal(digest.slice(0, 7), "sha256:")
  }
})

test("a temp-only mutation fails parity comparison independent of the fixture hash", () => {
  const { text: originalText, fixture: originalFixture } = readFixture()
  const dir = mkdtempSync(join(tmpdir(), "canonical-digest-parity-"))
  try {
    const mutations = [
      {
        label: "expected canonical JSON",
        mutate(current) {
          const next = clone(current)
          next.canonical_vectors[0].expected.canonical_json = "{\"mutated\":true}"
          return next
        },
      },
      {
        label: "expected family digest",
        mutate(current) {
          const next = clone(current)
          const target = next.family_vectors.find((vector) => vector.family === "decision-contract")
          target.expected.digest = `sha256:${"0".repeat(64)}`
          return next
        },
      },
      {
        label: "case count",
        mutate(current) {
          const next = clone(current)
          next.case_count = FIXTURE_CASE_COUNT - 1
          return next
        },
      },
      {
        label: "schema version",
        mutate(current) {
          const next = clone(current)
          next.schema_version = "9.9.9"
          return next
        },
      },
    ]
    for (const mutation of mutations) {
      const mutated = mutation.mutate(originalFixture)
      const tempFile = join(dir, `mutated-${mutation.label.replace(/\W+/g, "-")}.json`)
      const mutatedText = `${JSON.stringify(mutated, null, 2)}\n`
      writeFileSync(tempFile, mutatedText)
      const loaded = JSON.parse(readFileSync(tempFile, "utf8"))
      assert.notEqual(sha256Hex(mutatedText), FIXTURE_SHA256, `${mutation.label}: file hash drifts`)
      assert.throws(
        () => verifyFixture(loaded),
        `${mutation.label}: parity comparison must fail without the file hash check`,
      )
    }
    assert.equal(readFileSync(FIXTURE_PATH, "utf8"), originalText, "repository fixture untouched")
    assert.equal(sha256Hex(readFileSync(FIXTURE_PATH, "utf8")), FIXTURE_SHA256)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("the new test source is free of forbidden tokens and effect imports", () => {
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
  const allowedBuiltins = new Set(["node:test", "node:assert/strict", "node:crypto", "node:fs", "node:os", "node:path", "node:url"])
  for (const specifier of specifiers) {
    if (specifier.startsWith(".")) continue
    assert.ok(allowedBuiltins.has(specifier), `allowed builtin import ${specifier}`)
  }
  assert.doesNotMatch(code, /\bnode:(?:http|https|net|tls|child_process|worker_threads)\b/)
  assert.doesNotMatch(code, /\bfetch\s*\(/)
  assert.doesNotMatch(code, /\bopenai\b|\banthropic\b|\bollama\b/i)
})
