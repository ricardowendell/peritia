// assurance-domain-typed.test.mjs — model-free invariants and parity tests for
// the strict TypeScript review-gate and implementation-receipt extraction
// (SPEC-0201 / #121 slice C1).
//
// Fixtures are the frozen repository artifacts or isolated OS temp store
// fixtures removed in finally; no repository/global state is written and no
// network, npx, clock, model or paid draw is used. The observed test-run
// evaluator is injected only from the test into the pure typed projector to
// compare it with the wrapper's skill-adapter composition.

import { test } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import * as reviewWrapper from "./review-gate.mjs"
import * as reviewTyped from "../../src/capabilities/evidence/review-gate.ts"
import * as receiptWrapper from "./implementation-receipt.mjs"
import * as receiptTyped from "../../src/capabilities/evidence/implementation-receipt.ts"
import {
  classifyProducerProvenance,
  classifyReceiptProvenance,
  createReceiptHandover,
} from "../../src/capabilities/evidence/eligibility.ts"
import { evaluateTestRun } from "../../skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs"
import { signature as readTddSignature } from "./tdd-signature.mjs"
import { loadStoredReviewPacket, publishReviewPacket } from "./evidence-store-io.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, "../..")
const REVIEW_FIXTURES = join(ROOT, "contracts/review/fixtures")
const RECEIPT_FIXTURES = JSON.parse(
  readFileSync(join(ROOT, "scripts/lib/fixtures/implementation-receipts.json"), "utf8"),
)
const receiptCases = new Map(RECEIPT_FIXTURES.cases.map((item) => [item.name, item]))

const sha256 = (value) => createHash("sha256").update(value).digest("hex")
const readText = (relativePath) => readFileSync(join(ROOT, relativePath), "utf8")
const reviewFixture = (name) => JSON.parse(readText(`contracts/review/fixtures/${name}.json`))
const clone = (value) => JSON.parse(JSON.stringify(value))
const reasonCodes = (result) => [...new Set(result.reasons.map((reason) => reason.code))].sort()
const disclosureCodes = (result) => [
  ...new Set(result.disclosures.map((disclosure) => disclosure.code)),
].sort()
const findingCodes = (result) => [...new Set(result.findings.map((finding) => finding.code))].sort()

const FROZEN_ARTIFACT_HASHES = {
  "scripts/lib/review-gate.test.mjs":
    "b2f3b1efc45a39a727e6b961008c444975205c704335ec8cc595b7291f000013",
  "scripts/lib/implementation-receipt.test.mjs":
    "eb5852b6e34de22860cb521af4a49e2853020a85ba4abc71b9cfd2edc6974c22",
  "scripts/lib/review-collector.test.mjs":
    "d8d0b44f064bda191fd85994c20284fec4ac8b037b1bb26e969a6fd4f6bf688b",
  "scripts/lib/review-enforcement-e3.test.mjs":
    "07c6ff916898bb6731c1255ed06bc114cc17a1dcf06b02fafcf8fedce06ba804",
  "scripts/lib/review-integration.test.mjs":
    "51211991b31e7ec10e13ba96299fcf93f1f8452fff2831f1340094e7fd580ba1",
  "scripts/lib/fixtures/implementation-receipts.json":
    "4ab525da0e7e2ecbd6f72409a31c2a3d0da5787f723d6e337332abc0f69eba09",
  "contracts/review/fixtures/authorized-exception.json":
    "673d126edcd6485628334c2619f4e591c6448f49ef4cad5b62fd0060098d63c9",
  "contracts/review/fixtures/blocking-finding-approve.json":
    "5f1e41e712ed90f1eed7b92d92188928c2bcf66b22b76df66f8d0481f4a2ddb4",
  "contracts/review/fixtures/changed-required-subject.json":
    "2a0da6d56de9d051dfcba74cb5f3061037997553335826cced459d1fa6ef8ada",
  "contracts/review/fixtures/forged-untrusted-receipt.json":
    "018307ccfbda04592be2a455e90bd6b5582a1e5cb19d85398c7484f01752348c",
  "contracts/review/fixtures/healthy-diff.json":
    "e133920f9c41242405417231f99bd8772d7cfb15bff6843ca6313c8aabc109e7",
  "contracts/review/fixtures/missing-ac-coverage.json":
    "b1a57a2bf7c70d996cf5d349111aa08dd689a73ac557e46c35ce4fee5d2a3516",
  "contracts/review/fixtures/optional-check-failing.json":
    "30722f68aba7623cc10ce8b96f67c458e9d2b20342d63d24fe926dee02bd2e72",
  "contracts/review/fixtures/red-required-model-approve.json":
    "6d6e99f2cbeae3c3d79dbc5454dd69913f2fb3b212d2724ca29ddf4d25ef1d5e",
  "contracts/review/fixtures/scope-violation.json":
    "4c3c720bed8f4c3a818b699aed61489f45e851808e202c1f5fa55defc33e2e67",
  "contracts/review/fixtures/semantic-reject-green.json":
    "2f838ba3b6b461b51393fb97c384bf6be6132dc4aabb32752690d93ed2320b0f",
  "contracts/review/fixtures/stale-output.json":
    "86073edd57d0dbf39ece101cad9005cce57794068a6ebd8a77543ee18a4338ce",
  "contracts/review/fixtures/unauthorized-exception.json":
    "f382f63b8cf3a82e2fcfb24d20e49590e28a0663f8021ad8ef5d462c5041c1b1",
  "contracts/review/fixtures/valid-reused-receipt.json":
    "98a32f5e89c3ea5b33a9f145f70cde2f4e637b5a7bf06edda52fc2bfd4dc0cf3",
  "docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md":
    "2d19a3a37c9e5422f7f4fb6a24c9b37776539220a62455ad7fd94590903d3861",
  "docs/decisions/ADR-0008-narrow-pure-kernel.md":
    "dbd7564b7d654d97c7c42d7ae025a545330eedc304fd53e23b9e0d7da9669889",
  "docs/analysis/evidence/domain-context-map.md":
    "7cd8041d0be8d7bba8a9d3b9d02a9c4619ea463cc010e03fd8afd102ec40f263",
}

const REVIEW_WRAPPER_EXPORTS = [
  "COVERAGE_STATUSES",
  "SCHEMA_VERSION",
  "SEVERITIES",
  "VERDICT_STATES",
  "digestOf",
  "evaluateEnforcedReviewBoundary",
  "evaluateReviewGate",
  "findingsDigest",
  "isValidReviewTimestamp",
  "packetDigest",
  "validateFindings",
  "validatePacket",
  "validateVerdict",
  "verdictDigest",
]

const RECEIPT_WRAPPER_EXPORTS = [
  "CRITERION_STATUSES",
  "EXCEPTION_KINDS",
  "OBLIGATION_DISPOSITIONS",
  "PRODUCER",
  "SCHEMA_VERSION",
  "TEST_WAIVER_KINDS",
  "projectImplementationReceipt",
  "renderImplementationReceipt",
  "validateImplementationReceipt",
]

function rebind(data) {
  const digest = reviewWrapper.packetDigest(data.packet)
  data.findings.packet_digest = digest
  data.findings.findings_digest = reviewWrapper.findingsDigest(data.findings)
  data.verdict.packet_digest = digest
  data.verdict.findings_digest = data.findings.findings_digest
  return data
}

function assessment(data, overrides = {}) {
  const options = data.gateOptions ?? {}
  return reviewWrapper.evaluateReviewGate({
    packet: data.packet,
    findings: data.findings,
    verdict: data.verdict,
    trustedProducers: options.trustedProducers ?? [],
    authorizedExceptions: options.authorizedExceptions ?? [],
    now: options.now ?? null,
    ...overrides,
  })
}

function observationsFor(packet, { provenance = "observed", receipts = null, inputs = null, ...overrides } = {}) {
  const observedReceipts = receipts ?? packet.evidence
  const handover = createReceiptHandover({
    adapter: "assurance-domain-typed-test",
    provenance,
    receipts: observedReceipts,
  })
  const closure = inputs ?? [
    ...new Map(
      observedReceipts.flatMap((receipt) =>
        (receipt.inputs ?? []).map((input) => [input.ref, { ...input }]),
      ),
    ).values(),
  ]
  return {
    subject: clone(packet.subject),
    spec: clone(packet.spec),
    policy_digest: packet.policy_digest,
    diff: clone(packet.diff),
    checks: clone(packet.checks),
    inputs: closure,
    receiptHandover: handover,
    status: "complete",
    ...overrides,
  }
}

function explicitReference(ref, checks) {
  if (typeof ref !== "string") return ref
  if (ref.includes(":")) return ref
  return checks.some((check) => check.id === ref) ? `check:${ref}` : ref
}

function isDeterministicCoverageRef(ref) {
  return (
    typeof ref === "string" &&
    (/^check:[^:#\s\u0000-\u001F\u007F-\u009F]+$/.test(ref) ||
      /^predicate:[^:#\s\u0000-\u001F\u007F-\u009F]+$/.test(ref) ||
      /^receipt:[^:#\s\u0000-\u001F\u007F-\u009F]+#[^:#\s\u0000-\u001F\u007F-\u009F]+$/.test(ref))
  )
}

function explicitEnforcedData(data) {
  const copy = clone(data)
  for (const entry of copy.findings.criteria_coverage) {
    if (Array.isArray(entry.evidence_refs)) {
      entry.evidence_refs = entry.evidence_refs.map((ref) =>
        explicitReference(ref, copy.packet.checks),
      )
    }
  }
  return rebind(copy)
}

function eligibilityFromCoverage(data) {
  return data.findings.criteria_coverage.flatMap((entry) => {
    if (!Array.isArray(entry.evidence_refs)) return []
    return entry.evidence_refs
      .map((ref) => explicitReference(ref, data.packet.checks))
      .filter(isDeterministicCoverageRef)
      .map((reference) => ({ criterion: entry.id, reference }))
  })
}

function authorityFor(data, overrides = {}) {
  return {
    subject: {
      reviewed_subject_digest: data.packet.subject.reviewed_subject_digest,
      spec_digest: data.packet.spec.digest,
      policy_digest: data.packet.policy_digest,
    },
    subjectiveCriteria: [],
    semanticJudgments: [],
    evidenceEligibility: eligibilityFromCoverage(data),
    trustedProducers: clone(data.gateOptions?.trustedProducers ?? []),
    authorizedExceptions: clone(data.gateOptions?.authorizedExceptions ?? []),
    requiredChecks: [],
    now: data.gateOptions?.now ?? null,
    ...overrides,
  }
}

function enforced(data, observations, authority) {
  const target = explicitEnforcedData(data)
  return reviewTyped.evaluateEnforcedReviewBoundary({
    packet: target.packet,
    findings: target.findings,
    verdict: target.verdict,
    observations,
    authority,
  })
}

function projectTypedFixture(name, overrides = null) {
  const item = receiptCases.get(name)
  const input = clone(item.input)
  if (overrides) overrides(input)
  return receiptTyped.projectImplementationReceipt(input, { evaluateTestRun, readTddSignature })
}

function mutatePacket(data, mutate) {
  const copy = clone(data)
  mutate(copy.packet)
  return rebind(copy)
}

test("frozen existing review/receipt artifacts and wrapper export surfaces remain intact", () => {
  for (const [relativePath, expected] of Object.entries(FROZEN_ARTIFACT_HASHES)) {
    assert.equal(sha256(readFileSync(join(ROOT, relativePath))), expected, relativePath)
  }
  assert.equal(Object.keys(FROZEN_ARTIFACT_HASHES).length, 22)

  assert.deepEqual(Object.keys(reviewWrapper).sort(), REVIEW_WRAPPER_EXPORTS)
  assert.deepEqual(Object.keys(reviewTyped).sort(), REVIEW_WRAPPER_EXPORTS)
  for (const name of REVIEW_WRAPPER_EXPORTS) {
    assert.equal(reviewWrapper[name], reviewTyped[name], `review wrapper ${name} must re-export the typed binding`)
  }
  assert.equal(reviewWrapper.SCHEMA_VERSION, "1.0.0")
  assert.deepEqual([...reviewWrapper.SEVERITIES], ["blocking", "should-fix", "nit"])
  assert.deepEqual([...reviewWrapper.VERDICT_STATES], ["APPROVE", "REJECT", "withheld"])
  assert.deepEqual([...reviewWrapper.COVERAGE_STATUSES], ["satisfied", "violated", "unknown"])
  for (const list of [reviewWrapper.SEVERITIES, reviewWrapper.VERDICT_STATES, reviewWrapper.COVERAGE_STATUSES]) {
    assert.equal(Object.isFrozen(list), true)
  }

  assert.deepEqual(Object.keys(receiptWrapper).sort(), RECEIPT_WRAPPER_EXPORTS)
  assert.deepEqual(Object.keys(receiptTyped).sort(), RECEIPT_WRAPPER_EXPORTS)
  for (const name of [
    "SCHEMA_VERSION",
    "PRODUCER",
    "EXCEPTION_KINDS",
    "TEST_WAIVER_KINDS",
    "CRITERION_STATUSES",
    "OBLIGATION_DISPOSITIONS",
    "renderImplementationReceipt",
  ]) {
    assert.equal(receiptWrapper[name], receiptTyped[name], `receipt wrapper ${name} must re-export the typed binding`)
  }
  assert.equal(typeof receiptWrapper.projectImplementationReceipt, "function")
  assert.equal(typeof receiptTyped.projectImplementationReceipt, "function")
  assert.equal(receiptWrapper.validateImplementationReceipt, receiptWrapper.projectImplementationReceipt)
  assert.equal(receiptTyped.validateImplementationReceipt, receiptTyped.projectImplementationReceipt)
  assert.equal(receiptWrapper.SCHEMA_VERSION, "1.0.0")
  assert.deepEqual(receiptWrapper.PRODUCER, { name: "implementation-receipt", version: "1.0.0" })
  assert.equal(Object.isFrozen(receiptWrapper.PRODUCER), true)
  assert.deepEqual([...receiptWrapper.EXCEPTION_KINDS], [
    "documentation_only",
    "spike",
    "legacy_characterization",
    "behavioral_refactor",
  ])
  assert.deepEqual([...receiptWrapper.TEST_WAIVER_KINDS], ["documentation_only", "spike"])
  assert.deepEqual([...receiptWrapper.CRITERION_STATUSES], ["pass", "fail", "unknown", "waived"])
  assert.deepEqual([...receiptWrapper.OBLIGATION_DISPOSITIONS], [
    "satisfied",
    "violated",
    "unknown",
    "waived",
  ])
  for (const list of [
    receiptWrapper.EXCEPTION_KINDS,
    receiptWrapper.TEST_WAIVER_KINDS,
    receiptWrapper.CRITERION_STATUSES,
    receiptWrapper.OBLIGATION_DISPOSITIONS,
  ]) {
    assert.equal(Object.isFrozen(list), true)
  }
})

test("typed implementation receipt matches the wrapper on every frozen fixture without mutation", () => {
  assert.equal(RECEIPT_FIXTURES.cases.length, 56)
  let matchedOk = 0
  let matchedRejected = 0
  for (const item of RECEIPT_FIXTURES.cases) {
    const wrapperInput = clone(item.input)
    const typedInput = clone(item.input)
    const before = clone(item.input)
    const wrapped = receiptWrapper.projectImplementationReceipt(wrapperInput)
    const projected = receiptTyped.projectImplementationReceipt(typedInput, { evaluateTestRun, readTddSignature })
    assert.deepEqual(projected, wrapped, `${item.name}: typed/wrapper projection parity`)
    assert.equal(
      JSON.stringify(projected),
      JSON.stringify(wrapped),
      `${item.name}: deterministic JSON field order parity`,
    )
    assert.equal(
      receiptTyped.renderImplementationReceipt(projected),
      receiptWrapper.renderImplementationReceipt(wrapped),
      `${item.name}: renderer parity`,
    )
    assert.equal(projected.ok, item.expected.ok, `${item.name}: frozen ok expectation`)
    for (const code of item.expected.codes) {
      assert.ok(
        findingCodes(projected).includes(code),
        `${item.name}: expected finding ${code}, got ${findingCodes(projected).join(",")}`,
      )
    }
    assert.deepEqual(typedInput, before, `${item.name}: typed projection must not mutate input`)
    assert.deepEqual(wrapperInput, before, `${item.name}: wrapper projection must not mutate input`)
    if (projected.ok) matchedOk += 1
    else matchedRejected += 1
  }
  assert.equal(matchedOk, 8)
  assert.equal(matchedRejected, 48)
})

test("typed modules are effect-free, skill-free, escape-free and acyclic; composition stays in wrappers", () => {
  const reviewSource = readText("src/capabilities/evidence/review-gate.ts")
  const receiptSource = readText("src/capabilities/evidence/implementation-receipt.ts")
  const reviewWrapperSource = readText("scripts/lib/review-gate.mjs")
  const receiptWrapperSource = readText("scripts/lib/implementation-receipt.mjs")
  const typedSources = [reviewSource, receiptSource]

  const importsOf = (source) =>
    [...new Set([...source.matchAll(/\bfrom\s+["']([^"']+)["']/g)].map((match) => match[1]))].sort()
  assert.deepEqual(importsOf(reviewSource), ["./contract.ts", "./eligibility.ts", "node:crypto"])
  assert.deepEqual(importsOf(receiptSource), [
    "../../kernel/contracts/markdown.ts",
    "./eligibility.ts",
    "node:crypto",
  ])
  assert.deepEqual(importsOf(reviewWrapperSource), ["../../src/capabilities/evidence/review-gate.ts"])
  assert.deepEqual(importsOf(receiptWrapperSource), [
    "../../skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs",
    "../../src/capabilities/evidence/implementation-receipt.ts",
    "./tdd-signature.mjs",
  ])
  assert.match(
    receiptWrapperSource,
    /import \{ evaluateTestRun \} from "\.\.\/\.\.\/skills\/bootstrap-project-harness\/scripts\/bootstrap-operational\.mjs"/,
  )
  assert.match(
    receiptWrapperSource,
    /import \{ signature as readTddSignature \} from "\.\/tdd-signature\.mjs"/,
  )
  assert.doesNotMatch(reviewWrapperSource, /\b(?:function|class|const|let|var)\b/)
  assert.doesNotMatch(receiptWrapperSource, /\b(?:readFileSync|writeFileSync|spawnSync|fetch\(|process\.|new Date)\b/)

  const forbiddenImport =
    /^(?:node:)?(?:fs|fs\/promises|child_process|worker_threads|cluster|dgram|net|tls|http|http2|https|dns|os|process|readline|repl|vm|v8|inspector|async_hooks|diagnostics_channel|perf_hooks|timers|timers\/promises|module|wasi|sqlite|test|assert)(?:\/|$)/
  for (const specifier of [...importsOf(reviewSource), ...importsOf(receiptSource)]) {
    assert.doesNotMatch(specifier, forbiddenImport, `typed module must not import ${specifier}`)
    assert.equal(specifier.includes("skills/"), false, `typed module must not import skill ${specifier}`)
    assert.equal(specifier.includes("scripts/"), false, `typed module must not import legacy script ${specifier}`)
  }

  const effectTokens =
    /\b(?:readFileSync|writeFileSync|appendFileSync|mkdirSync|rmSync|unlinkSync|spawnSync|execSync|execFileSync|fork|fetch|setTimeout|setInterval|setImmediate|Date\.now|Math\.random|performance\.now|process\.|console\.|require)\b|new Date\b|openai|chat\/completions|shell\s*:\s*true/
  const escapeTokens = /@ts-(?:ignore|expect-error|nocheck)|\bany\b|cannot-be-asserted|as\s+\{/
  const typeAssertionTokens =
    /\bas\s+(?:unknown|string|number|boolean|object|Record|ReadonlyArray|Readonly|Array|[A-Z][A-Za-z0-9_]*)\b/
  for (const source of typedSources) {
    assert.doesNotMatch(source, effectTokens)
    assert.doesNotMatch(source, escapeTokens)
    assert.doesNotMatch(source, typeAssertionTokens)
  }

  // Resolve the typed evidence import graph and prove no cycle reaches the new
  // modules or the shared contract/eligibility/tdd/kernel modules.
  const graph = new Map()
  const relativeFiles = [
    "src/capabilities/evidence/review-gate.ts",
    "src/capabilities/evidence/implementation-receipt.ts",
    "src/capabilities/evidence/eligibility.ts",
    "src/capabilities/evidence/contract.ts",
    "src/kernel/contracts/markdown.ts",
  ]
  for (const relativePath of relativeFiles) {
    const source = readText(relativePath)
    const edges = []
    for (const specifier of importsOf(source)) {
      if (!specifier.startsWith(".")) continue
      const target = resolve(dirname(join(ROOT, relativePath)), specifier)
      edges.push(target)
    }
    graph.set(join(ROOT, relativePath), edges)
  }
  const visiting = new Set()
  const visited = new Set()
  const visit = (node) => {
    if (visiting.has(node)) throw new Error(`import cycle at ${node}`)
    if (visited.has(node)) return
    visiting.add(node)
    for (const edge of graph.get(node) ?? []) visit(edge)
    visiting.delete(node)
    visited.add(node)
  }
  for (const node of graph.keys()) visit(node)
  assert.equal(visited.size, relativeFiles.length)
})

test("typed validators keep discriminated ok/error shapes, digest determinism and assessment monotonicity", () => {
  const data = reviewFixture("healthy-diff")
  const before = clone(data)
  assert.equal(reviewTyped.validatePacket(data.packet).ok, true)
  assert.deepEqual(reviewTyped.validatePacket(data.packet).errors, [])
  assert.equal(reviewTyped.validateFindings(data.findings, { packet: data.packet }).ok, true)
  assert.equal(reviewTyped.validateVerdict(data.verdict, { packet: data.packet, findings: data.findings }).ok, true)
  const unknownPacket = clone(data.packet)
  unknownPacket.unexpected = true
  const invalidPacket = reviewTyped.validatePacket(unknownPacket)
  assert.equal(invalidPacket.ok, false)
  assert.equal(
    invalidPacket.errors.some((error) => error.code === "unknown_field" && error.field === "unexpected"),
    true,
  )
  assert.deepEqual(reviewTyped.validatePacket(unknownPacket), reviewWrapper.validatePacket(unknownPacket))

  const packetDigest = reviewTyped.packetDigest(data.packet)
  assert.equal(packetDigest, reviewWrapper.packetDigest(data.packet))
  assert.match(packetDigest, /^sha256:[a-f0-9]{64}$/)
  assert.equal(reviewTyped.findingsDigest(data.findings), reviewWrapper.findingsDigest(data.findings))
  assert.equal(reviewTyped.findingsDigest(null), null)
  assert.equal(reviewTyped.findingsDigest(data.findings), data.findings.findings_digest)
  const verdictDigest = reviewTyped.verdictDigest(data.verdict)
  assert.equal(verdictDigest, reviewTyped.verdictDigest(clone(data.verdict)))
  assert.equal(reviewTyped.isValidReviewTimestamp("2026-12-16T00:00:00.000Z"), true)
  assert.equal(reviewTyped.isValidReviewTimestamp("2026-12-16"), false)
  assert.equal(reviewTyped.isValidReviewTimestamp("not-a-timestamp"), false)

  const nativeDigestError = (() => {
    try {
      createHash("sha256").update(undefined)
      return null
    } catch (error) {
      return error
    }
  })()
  assert.ok(nativeDigestError)
  assert.equal(nativeDigestError.name, "TypeError")
  assert.equal(nativeDigestError.code, "ERR_INVALID_ARG_TYPE")
  for (const value of [() => 1, Symbol("unsupported")]) {
    assert.throws(
      () => reviewTyped.digestOf(value),
      (error) =>
        error instanceof TypeError &&
        error.name === nativeDigestError.name &&
        error.code === nativeDigestError.code &&
        error.message === nativeDigestError.message,
      "non-serializable digest input preserves the native createHash update error",
    )
  }

  const baseline = assessment(data)
  assert.equal(baseline.decision, "allow")
  assert.deepEqual(baseline.reasons, [])
  const second = assessment(data)
  assert.deepEqual(second, baseline)
  assert.equal(JSON.stringify(second), JSON.stringify(baseline))
  assert.deepEqual(data, before, "typed assessment must not mutate inputs")

  const outcomeMutations = [
    ["fail", "deny", "required_predicate_failed"],
    ["unknown", "incomplete", "unknown_required_predicate"],
    ["error", "incomplete", "error_required_predicate"],
    ["not_applicable", "incomplete", "not_applicable_required_predicate"],
  ]
  for (const [outcome, expectedDecision, expectedCode] of outcomeMutations) {
    const mutated = mutatePacket(data, (packet) => {
      packet.evidence[0].results[1].result = outcome
    })
    const result = assessment(mutated)
    assert.equal(result.decision, expectedDecision, `${outcome}: decision`)
    assert.ok(reasonCodes(result).includes(expectedCode), `${outcome}: ${reasonCodes(result).join(",")}`)
  }

  const missingPredicate = mutatePacket(data, (packet) => {
    packet.evidence[0].results = packet.evidence[0].results.filter((result) => result.id !== "lint")
  })
  const missingResult = assessment(missingPredicate)
  assert.equal(missingResult.decision, "incomplete")
  assert.ok(reasonCodes(missingResult).includes("missing_required_predicate"))

  const removedEvidence = mutatePacket(data, (packet) => {
    packet.evidence = []
  })
  const removedResult = assessment(removedEvidence)
  assert.equal(removedResult.decision, "incomplete")
  assert.ok(reasonCodes(removedResult).includes("missing_required_predicate"))

  const blocking = clone(data)
  blocking.findings.findings.push({
    id: "F-blocking",
    severity: "blocking",
    criterion_refs: ["AC-1"],
    file: "scripts/lib/review-gate.mjs",
    line: 1,
    evidence_refs: ["lint"],
    expected: "green",
    observed: "red",
    action: "fix",
  })
  rebind(blocking)
  const blockingResult = assessment(blocking)
  assert.equal(blockingResult.decision, "deny")
  assert.ok(reasonCodes(blockingResult).includes("blocking_finding"))

  const staleReceipt = mutatePacket(data, (packet) => {
    packet.evidence[0].subject.tree = `sha256:${"9".repeat(64)}`
  })
  const staleResult = assessment(staleReceipt)
  assert.equal(staleResult.decision, "deny")
  assert.ok(reasonCodes(staleResult).includes("stale_subject"))

  const untrusted = assessment(data, { trustedProducers: [] })
  assert.equal(untrusted.decision, "deny")
  assert.ok(reasonCodes(untrusted).includes("untrusted_producer"))

  const scopeViolation = mutatePacket(data, (packet) => {
    packet.diff.files.push("src/outside-scope.js")
  })
  const scopeResult = assessment(scopeViolation)
  assert.equal(scopeResult.decision, "deny")
  assert.ok(reasonCodes(scopeResult).includes("scope_violation"))

  const semanticReject = clone(data)
  semanticReject.verdict.semantic = "REJECT"
  rebind(semanticReject)
  assert.equal(assessment(semanticReject).decision, "deny")
  assert.ok(reasonCodes(assessment(semanticReject)).includes("semantic_reject"))
  const withheld = clone(data)
  withheld.verdict.semantic = "withheld"
  rebind(withheld)
  assert.equal(assessment(withheld).decision, "incomplete")
  assert.ok(reasonCodes(assessment(withheld)).includes("verdict_withheld"))

  // Enforced boundary baseline and fail-closed monotonicity.
  const observations = observationsFor(data.packet)
  const authority = authorityFor(data)
  const enforcedBaseline = enforced(data, observations, authority)
  assert.equal(enforcedBaseline.decision, "allow")
  assert.deepEqual(enforcedBaseline.reasons, [])

  const noObservations = reviewTyped.evaluateEnforcedReviewBoundary({
    packet: data.packet,
    findings: data.findings,
    verdict: data.verdict,
  })
  assert.equal(noObservations.decision, "incomplete")
  assert.ok(reasonCodes(noObservations).includes("missing_observation"))

  const staleObservation = observationsFor(data.packet)
  staleObservation.subject.reviewed_subject_digest = `sha256:${"8".repeat(64)}`
  const staleEnforced = enforced(data, staleObservation, authority)
  assert.equal(staleEnforced.decision, "deny")
  assert.ok(reasonCodes(staleEnforced).includes("stale_subject"))

  const forgedObservation = observationsFor(data.packet)
  forgedObservation.receiptHandover = {
    kind: "protected_receipt_handover",
    adapter: "forged",
    provenance: "observed",
    receipts: clone(data.packet.evidence),
  }
  const forgedResult = enforced(data, forgedObservation, authority)
  assert.equal(forgedResult.decision, "deny")
  assert.ok(reasonCodes(forgedResult).includes("invalid_receipt_provenance"))

  const removedCheck = mutatePacket(data, (packet) => {
    packet.checks = packet.checks.filter((check) => check.id !== "lint")
  })
  const removedCheckResult = enforced(removedCheck, observationsFor(data.packet), authorityFor(removedCheck))
  assert.equal(removedCheckResult.decision, "deny")
  assert.ok(reasonCodes(removedCheckResult).includes("removed_required_check"))

  const blockingEnforced = enforced(blocking, observationsFor(blocking.packet), authorityFor(blocking))
  assert.equal(blockingEnforced.decision, "deny")
  assert.ok(reasonCodes(blockingEnforced).includes("blocking_finding"))
})

test("semantic support, exception and provenance states stay distinct and never grant authority", () => {
  const data = reviewFixture("healthy-diff")
  const observations = observationsFor(data.packet)
  const authority = authorityFor(data)
  const baseline = enforced(data, observations, authority)
  assert.equal(baseline.decision, "allow")
  assert.ok(
    baseline.disclosures.some(
      (item) => item.code === "coverage_support" && item.criterion === "AC-1" && item.support === "deterministic",
    ),
  )
  assert.equal(
    baseline.disclosures.some((item) => item.code === "semantic_support"),
    false,
    "deterministic acceptance must not claim semantic support",
  )

  const semantic = clone(data)
  semantic.findings.criteria_coverage[1].evidence_refs = ["semantic:judgment-ac2"]
  rebind(semantic)
  const semanticAuthority = authorityFor(semantic, {
    subjectiveCriteria: ["AC-2"],
    semanticJudgments: [
      {
        id: "judgment-ac2",
        criterion: "AC-2",
        statement: "Observed diff satisfies subjective AC-2; explicit judgment, not deterministic proof",
      },
    ],
  })
  const semanticAccepted = enforced(semantic, observationsFor(semantic.packet), semanticAuthority)
  assert.equal(semanticAccepted.decision, "allow")
  assert.ok(
    semanticAccepted.disclosures.some(
      (item) =>
        item.code === "coverage_support" &&
        item.criterion === "AC-2" &&
        item.support === "semantic" &&
        item.judgments?.includes("judgment-ac2"),
    ),
  )
  assert.ok(
    semanticAccepted.disclosures.some(
      (item) =>
        item.code === "semantic_support" &&
        item.criterion === "AC-2" &&
        item.label === "semantic judgment, not deterministic proof",
    ),
  )

  const mixed = clone(data)
  mixed.findings.criteria_coverage[1].evidence_refs = ["check:lint", "semantic:judgment-ac2"]
  rebind(mixed)
  const mixedAuthority = authorityFor(mixed, {
    subjectiveCriteria: ["AC-2"],
    semanticJudgments: [
      {
        id: "judgment-ac2",
        criterion: "AC-2",
        statement: "Observed diff satisfies subjective AC-2; explicit judgment, not deterministic proof",
      },
    ],
    evidenceEligibility: [
      { criterion: "AC-1", reference: "check:lint" },
      { criterion: "AC-2", reference: "check:lint" },
    ],
  })
  const mixedAccepted = enforced(mixed, observationsFor(mixed.packet), mixedAuthority)
  assert.equal(mixedAccepted.decision, "allow", JSON.stringify(mixedAccepted.reasons))
  assert.ok(
    mixedAccepted.disclosures.some(
      (item) => item.code === "coverage_support" && item.criterion === "AC-2" && item.support === "mixed",
    ),
  )

  const notSubjective = enforced(semantic, observationsFor(semantic.packet), authorityFor(semantic, {
    semanticJudgments: [
      { id: "judgment-ac2", criterion: "AC-2", statement: "Explicit judgment without subjective declaration" },
    ],
  }))
  assert.equal(notSubjective.decision, "deny")
  assert.ok(reasonCodes(notSubjective).includes("semantic_support_not_subjective"))

  const unresolved = clone(data)
  unresolved.findings.criteria_coverage[0].evidence_refs = ["check:not-observed-check"]
  rebind(unresolved)
  const unresolvedResult = enforced(unresolved, observationsFor(unresolved.packet), authorityFor(unresolved))
  assert.equal(unresolvedResult.decision, "incomplete")
  assert.ok(reasonCodes(unresolvedResult).includes("unresolved_coverage_evidence"))
  assert.ok(
    unresolvedResult.disclosures.some(
      (item) => item.code === "coverage_support_unknown" && item.support === "unknown",
    ),
  )

  // Provenance states: declared/structurally_validated/observed are distinct;
  // allowlisting and stored/valid receipts never uplift trust.
  const receipt = data.packet.evidence[0]
  assert.equal(classifyProducerProvenance({ id: "only" }), "declared")
  const structural = classifyReceiptProvenance(receipt, {
    handover: null,
    trustedProducers: [],
  })
  assert.deepEqual(structural, {
    level: "structurally_validated",
    structural: true,
    allowlisted: false,
    enforce_eligible: false,
  })
  const allowlisted = classifyReceiptProvenance(receipt, {
    handover: null,
    trustedProducers: ["gate-runner@1.0.0"],
  })
  assert.equal(allowlisted.level, "structurally_validated")
  assert.equal(allowlisted.allowlisted, true)
  assert.equal(allowlisted.enforce_eligible, false)

  const handover = createReceiptHandover({
    adapter: "assurance-domain-typed-test",
    provenance: "observed",
    receipts: [receipt],
  })
  const observed = classifyReceiptProvenance(receipt, { handover, trustedProducers: [] })
  assert.equal(observed.level, "observed")
  assert.equal(observed.enforce_eligible, true)

  const forged = { kind: "protected_receipt_handover", adapter: "forged", provenance: "observed", receipts: [receipt] }
  const forgedClassification = classifyReceiptProvenance(receipt, {
    handover: forged,
    trustedProducers: ["gate-runner@1.0.0"],
  })
  assert.equal(forgedClassification.level, "structurally_validated")
  assert.equal(forgedClassification.structural, true)
  assert.equal(forgedClassification.enforce_eligible, false)

  const provenanceDisclosures = baseline.disclosures.filter(
    (item) => item.code === "receipt_provenance" || item.code === "packet_receipt_provenance",
  )
  assert.ok(provenanceDisclosures.some((item) => item.code === "receipt_provenance" && item.level === "observed"))
  assert.ok(
    provenanceDisclosures.some(
      (item) => item.code === "packet_receipt_provenance" && item.level === "structurally_validated",
    ),
  )

  // Exception states: authorized/unauthorized/mismatched/expired/unchecked are
  // distinct and authorized exceptions only require approval, never allow.
  const exceptionBase = reviewFixture("authorized-exception")
  assert.equal(assessment(exceptionBase).decision, "requires_approval")
  assert.equal(
    assessment(exceptionBase, { authorizedExceptions: [] }).decision,
    "deny",
  )
  assert.ok(reasonCodes(assessment(exceptionBase, { authorizedExceptions: [] })).includes("unauthorized_exception"))

  const mismatchedException = clone(exceptionBase)
  mismatchedException.packet.exceptions[0].subject_digest = `sha256:${"7".repeat(64)}`
  mismatchedException.gateOptions.authorizedExceptions = clone(mismatchedException.packet.exceptions)
  rebind(mismatchedException)
  const mismatchedResult = assessment(mismatchedException)
  assert.equal(mismatchedResult.decision, "deny")
  assert.ok(reasonCodes(mismatchedResult).includes("mismatched_exception"))

  const expiring = clone(exceptionBase)
  expiring.packet.exceptions[0].expires_at = "2026-12-15T00:00:00.000Z"
  expiring.gateOptions.authorizedExceptions = clone(expiring.packet.exceptions)
  rebind(expiring)
  const unchecked = assessment(expiring, { now: null })
  assert.equal(unchecked.decision, "requires_approval")
  assert.ok(disclosureCodes(unchecked).includes("exception_expiry_unchecked"))
  const expired = assessment(expiring, { now: "2026-12-16T00:00:00.000Z" })
  assert.equal(expired.decision, "deny")
  assert.ok(reasonCodes(expired).includes("exception_expired"))
  const future = assessment(expiring, { now: "2026-12-14T00:00:00.000Z" })
  assert.equal(future.decision, "requires_approval")

  const expiringObservations = observationsFor(expiring.packet)
  const enforcedMissingTime = enforced(expiring, expiringObservations, authorityFor(expiring, { now: null }))
  assert.equal(enforcedMissingTime.decision, "incomplete")
  assert.ok(reasonCodes(enforcedMissingTime).includes("exception_time_missing"))
  assert.ok(disclosureCodes(enforcedMissingTime).includes("exception_expiry_unchecked"))
  const enforcedExpired = enforced(
    expiring,
    expiringObservations,
    authorityFor(expiring, { now: "2026-12-16T00:00:00.000Z" }),
  )
  assert.equal(enforcedExpired.decision, "deny")
  assert.ok(reasonCodes(enforcedExpired).includes("exception_expired"))
  const enforcedUnauthorized = enforced(
    exceptionBase,
    observationsFor(exceptionBase.packet),
    authorityFor(exceptionBase, { authorizedExceptions: [] }),
  )
  assert.equal(enforcedUnauthorized.decision, "deny")
  assert.ok(reasonCodes(enforcedUnauthorized).includes("unauthorized_exception"))
})

test("implementation receipt verified/unknown/waived/semantic/chronology states stay distinct", () => {
  const green = projectTypedFixture("valid-red-green")
  assert.equal(green.ok, true)
  assert.deepEqual(green.receipt.support_summary.criteria, {
    "AC-1": "deterministic",
    "AC-2": "deterministic",
  })
  assert.deepEqual(green.receipt.support_summary.obligations, {
    "OB-1": "deterministic",
    "OB-2": "deterministic",
    "OB-3": "deterministic",
  })
  assert.equal(green.receipt.quality_claim, "not_claimed")
  assert.equal(green.receipt.semantic_equivalence, "unknown")
  assert.equal(green.receipt.chronology.source, "observed")
  assert.equal(green.receipt.chronology.test_first, true)

  const semanticJudgment = projectTypedFixture("valid-semantic-judgment")
  assert.equal(semanticJudgment.ok, true)
  assert.equal(semanticJudgment.receipt.support_summary.criteria["AC-1"], "deterministic")
  assert.equal(semanticJudgment.receipt.support_summary.criteria["AC-2"], "semantic")
  assert.ok(
    semanticJudgment.findings.some(
      (finding) => finding.code === "semantic-support" && finding.level === "info",
    ),
  )
  assert.equal(semanticJudgment.receipt.quality_claim, "not_claimed")

  const semanticOnly = projectTypedFixture("valid-semantic-only")
  assert.equal(semanticOnly.ok, true)
  assert.equal(semanticOnly.receipt.support_summary.criteria["AC-1"], "semantic")
  assert.equal(semanticOnly.receipt.support_summary.obligations["OB-1"], "semantic")
  assert.ok(semanticOnly.findings.some((finding) => finding.code === "semantic-support-only"))

  const docsOnly = projectTypedFixture("valid-docs-only")
  assert.equal(docsOnly.ok, true)
  assert.equal(docsOnly.receipt.support_summary.criteria["AC-1"], "waived")
  assert.equal(docsOnly.receipt.support_summary.obligations["OB-1"], "waived")
  assert.ok(
    docsOnly.findings.some(
      (finding) => finding.code === "waived-by-exception" && finding.level === "info",
    ),
  )
  const spike = projectTypedFixture("valid-spike")
  assert.equal(spike.ok, true)
  assert.equal(spike.receipt.support_summary.criteria["AC-1"], "waived")

  const unauthorizedWaiver = projectTypedFixture("unauthorized-waiver")
  assert.equal(unauthorizedWaiver.ok, false)
  assert.ok(findingCodes(unauthorizedWaiver).includes("unauthorized-waiver"))

  const failed = projectTypedFixture("criterion-failed")
  assert.equal(failed.ok, false)
  assert.ok(findingCodes(failed).includes("criterion-failed"))
  assert.equal(failed.receipt.support_summary.criteria["AC-1"], "failed")
  const violated = projectTypedFixture("obligation-violated")
  assert.equal(violated.receipt.support_summary.obligations["OB-1"], "violated")
  assert.ok(findingCodes(violated).includes("obligation-violated"))
  const unknownObligation = projectTypedFixture("obligation-unknown")
  assert.equal(unknownObligation.receipt.support_summary.obligations["OB-1"], "unknown")
  assert.ok(findingCodes(unknownObligation).includes("obligation-unknown"))

  for (const [name, expectedCode] of [
    ["no-tests", "no-tests"],
    ["collection-error", "collection-error"],
    ["test-timeout", "test-timeout"],
    ["unknown-test-outcome", "unknown-test-outcome"],
    ["missing-test-evidence", "missing-test-evidence"],
  ]) {
    const result = projectTypedFixture(name)
    assert.equal(result.ok, false, `${name}: must not pass`)
    assert.ok(findingCodes(result).includes(expectedCode), `${name}: expected ${expectedCode}`)
  }

  // Semantic support never becomes deterministic proof or quality authority.
  for (const [result, expectDeterministic] of [
    [semanticJudgment, true],
    [semanticOnly, false],
  ]) {
    assert.equal(result.receipt.quality_claim, "not_claimed")
    assert.equal(result.receipt.semantic_equivalence, "unknown")
    assert.equal(
      Object.values(result.receipt.support_summary.criteria).includes("deterministic"),
      expectDeterministic,
    )
  }

  // Chronology is optional evidence and never a pass condition.
  const noChronology = projectTypedFixture("valid-red-green", (input) => {
    delete input.context.transcript
    delete input.receipt.chronology
  })
  assert.equal(noChronology.ok, true)
  assert.deepEqual(noChronology.receipt.chronology, {
    test_first: "unknown",
    red_before_implementation: "unknown",
    source: "unknown",
  })
  const claimedChronology = projectTypedFixture("valid-red-green", (input) => {
    delete input.context.transcript
  })
  assert.equal(claimedChronology.ok, false)
  assert.ok(findingCodes(claimedChronology).includes("unverified-chronology"))
  const mismatchedChronology = projectTypedFixture("mismatched-chronology")
  assert.equal(mismatchedChronology.ok, false)
  assert.ok(findingCodes(mismatchedChronology).includes("mismatched-chronology"))

  // Receipt/evidence validity never supplies caller authority.
  const trustedEvidence = projectTypedFixture("valid-trusted-evidence")
  assert.equal(trustedEvidence.ok, true)
  assert.deepEqual(trustedEvidence.receipt.evidence_summary.predicates, [
    { id: "tests-pass", result: "pass" },
  ])
  const untrustedAuth = projectTypedFixture("valid-trusted-evidence", (input) => {
    input.context.trustedProducers = []
  })
  assert.equal(untrustedAuth.ok, false)
  assert.ok(findingCodes(untrustedAuth).includes("untrusted-evidence"))
  const untrustedFixture = projectTypedFixture("untrusted-evidence")
  assert.equal(untrustedFixture.ok, false)
  assert.ok(findingCodes(untrustedFixture).includes("untrusted-evidence"))
  const staleEvidence = projectTypedFixture("stale-evidence")
  assert.equal(staleEvidence.ok, false)
  assert.ok(findingCodes(staleEvidence).includes("stale-evidence"))
  const gateDenied = projectTypedFixture("gate-denied")
  assert.equal(gateDenied.ok, false)
  assert.ok(findingCodes(gateDenied).includes("gate-denied"))
  const gateIncomplete = projectTypedFixture("gate-incomplete")
  assert.equal(gateIncomplete.ok, false)
  assert.ok(findingCodes(gateIncomplete).includes("gate-incomplete"))
  const requiresApproval = projectTypedFixture("requires-approval")
  assert.equal(requiresApproval.ok, false)
  assert.ok(findingCodes(requiresApproval).includes("requires-approval"))
})

test("direct and stored review packets keep equivalent typed assessment and storage grants no authority", () => {
  const fixture = reviewFixture("valid-reused-receipt")
  const temp = mkdtempSync(join(tmpdir(), "peritia-assurance-domain-typed-"))
  try {
    const project = join(temp, "project")
    mkdirSync(project)
    const runId = "run-assurance-typed-001"
    const published = publishReviewPacket({
      project,
      packet: fixture.packet,
      runId,
      collectionStatus: "complete",
    })
    assert.equal(published.ok, true, JSON.stringify(published))
    assert.equal(
      published.packet.canonicalJsonDigest,
      "sha256:110a602f723701cb813ce95e60ff40ad6560edf4de573b9a07cae89047580153",
    )
    assert.equal(
      published.packet.exactByteDigest,
      "sha256:18aa1d89688d87c5e32b0db7ccce4d4c2b79d45c880dc5e968802b2cd07d1648",
    )
    assert.equal(existsSync(join(project, ".peritia/evidence")), true)

    const loaded = loadStoredReviewPacket({ project, reference: `${runId}/packet.json` })
    assert.equal(loaded.ok, true, JSON.stringify(loaded))
    assert.deepEqual(loaded.packet, fixture.packet)
    assert.equal(loaded.exactByteDigest, published.packet.exactByteDigest)
    assert.equal(loaded.canonicalJsonDigest, published.packet.canonicalJsonDigest)

    const directDigest = reviewTyped.packetDigest(fixture.packet)
    const storedDigest = reviewTyped.packetDigest(loaded.packet)
    assert.equal(directDigest, storedDigest)
    assert.equal(directDigest, published.packet.canonicalJsonDigest)
    assert.equal(reviewTyped.findingsDigest(fixture.findings), fixture.findings.findings_digest)

    const options = {
      trustedProducers: fixture.gateOptions.trustedProducers,
      authorizedExceptions: fixture.gateOptions.authorizedExceptions,
      now: fixture.gateOptions.now,
    }
    const direct = reviewTyped.evaluateReviewGate({
      packet: fixture.packet,
      findings: fixture.findings,
      verdict: fixture.verdict,
      ...options,
    })
    const stored = reviewTyped.evaluateReviewGate({
      packet: loaded.packet,
      findings: fixture.findings,
      verdict: fixture.verdict,
      ...options,
    })
    assert.deepEqual(stored, direct)
    assert.equal(direct.decision, "allow")
    assert.deepEqual(direct.reasons, [])
    assert.deepEqual(disclosureCodes(direct), fixture.expected.disclosure_codes)

    // Storage does not supply trust: without caller trusted producers both
    // direct and stored packets deny identically, and stored evidence remains
    // structurally_validated (never observed/enforce-eligible).
    const directUntrusted = reviewTyped.evaluateReviewGate({
      packet: fixture.packet,
      findings: fixture.findings,
      verdict: fixture.verdict,
    })
    const storedUntrusted = reviewTyped.evaluateReviewGate({
      packet: loaded.packet,
      findings: fixture.findings,
      verdict: fixture.verdict,
    })
    assert.deepEqual(storedUntrusted, directUntrusted)
    assert.equal(directUntrusted.decision, "deny")
    assert.ok(reasonCodes(storedUntrusted).includes("untrusted_producer"))
    const storedClassification = classifyReceiptProvenance(loaded.packet.evidence[0], {
      handover: null,
      trustedProducers: fixture.gateOptions.trustedProducers,
    })
    assert.equal(storedClassification.level, "structurally_validated")
    assert.equal(storedClassification.allowlisted, true)
    assert.equal(storedClassification.enforce_eligible, false)

    // Direct and stored packets also produce identical enforced-boundary
    // decisions with fresh observations and caller authority.
    const directObs = observationsFor(fixture.packet)
    const storedObs = observationsFor(loaded.packet)
    const directEnforced = enforced(fixture, directObs, authorityFor(fixture))
    const storedData = { ...fixture, packet: loaded.packet }
    const storedEnforced = enforced(storedData, storedObs, authorityFor(storedData))
    assert.deepEqual(storedEnforced, directEnforced)
    assert.equal(directEnforced.decision, "allow")
    assert.ok(
      directEnforced.disclosures.some(
        (item) => item.code === "receipt_provenance" && item.level === "observed",
      ),
    )
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
  assert.equal(existsSync(temp), false, "isolated temp fixture must be removed")
})
