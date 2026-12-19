// evidence-contract-typed.test.mjs — model-free freeze and parity tests for
// the strict TypeScript evidence contract extraction (SPEC-0200 / #121 slice B).
//
// All fixtures are the frozen repository artifacts or isolated OS temp store
// fixtures removed in finally; no repository/global state is written and no
// network, npx, clock, model or paid draw is used.

import { test } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import * as wrapper from "./evidence-contract.mjs"
import * as contract from "../../src/capabilities/evidence/contract.ts"
import * as eligibility from "../../src/capabilities/evidence/eligibility.ts"
import { evaluateReviewGate, findingsDigest, packetDigest } from "./review-gate.mjs"
import { loadStoredReviewPacket, publishReviewPacket } from "./evidence-store-io.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, "../..")
const EVIDENCE_FIXTURES = join(ROOT, "contracts/evidence/fixtures")

const sha256 = (value) => createHash("sha256").update(value).digest("hex")
const readText = (relativePath) => readFileSync(join(ROOT, relativePath), "utf8")
const evidenceFixture = (name) => JSON.parse(readText(`contracts/evidence/fixtures/${name}`))
const reviewFixture = (name) => JSON.parse(readText(`contracts/review/fixtures/${name}.json`))
const clone = (value) => JSON.parse(JSON.stringify(value))
const codes = (result) => result.errors.map((error) => error.code)

const TRUSTED = ["runcheck@1.0.0"]
const CONTEXT = (valid) => ({
  trustedProducers: TRUSTED,
  subject: valid.subject.tree,
  policyDigest: valid.policy_digest,
  inputs: valid.inputs,
})

const FROZEN_EXPORTS = [
  "ALLOWLIST_COMPATIBILITY_NOTE",
  "EVIDENCE_BASES",
  "EXECUTION_KEYS",
  "GRADING_KEYS",
  "OUTCOMES",
  "PROTECTED_HANDOVER_PROVENANCE",
  "PROVENANCE_LEVELS",
  "RECEIPT_KEYS",
  "RECEIPT_TIMESTAMP",
  "SCHEMA_VERSION",
  "canonical",
  "classifyProducerProvenance",
  "classifyReceiptProvenance",
  "createReceiptHandover",
  "evaluateGate",
  "isProtectedReceiptHandover",
  "isValidReceiptTimestamp",
  "readReceiptHandover",
  "regradeEligibility",
  "validateReceipt",
  "validateReceiptStructure",
]

const STRUCTURAL_EXPORTS = [
  "SCHEMA_VERSION",
  "OUTCOMES",
  "EVIDENCE_BASES",
  "PROVENANCE_LEVELS",
  "PROTECTED_HANDOVER_PROVENANCE",
  "ALLOWLIST_COMPATIBILITY_NOTE",
  "EXECUTION_KEYS",
  "GRADING_KEYS",
  "RECEIPT_KEYS",
  "RECEIPT_TIMESTAMP",
  "isValidReceiptTimestamp",
  "validateReceiptStructure",
  "canonical",
]

const SEMANTIC_EXPORTS = [
  "validateReceipt",
  "evaluateGate",
  "regradeEligibility",
  "createReceiptHandover",
  "isProtectedReceiptHandover",
  "readReceiptHandover",
  "classifyProducerProvenance",
  "classifyReceiptProvenance",
]

const FROZEN_ARTIFACT_HASHES = {
  "scripts/lib/evidence-contract.test.mjs":
    "4de44bfab3524a9413a142e662b59c2601d94a798be0793d65c1c87138831ed8",
  "contracts/evidence/evidence.schema.json":
    "967e85544f433d246bb613819d0ec700bd2947cf8b335f52a3505a2a970a3b7c",
  "contracts/evidence/README.md":
    "e2b3c62567cc2e2bb3e155fbf65fd4ff51605f1ec4021ba8aac4ed0b7b59bd10",
  "contracts/evidence/fixtures/schema-parity.json":
    "da1bb124a19322b0036f2b83680cbeb2f7c0d7e3d44c1629744454a08f9d347b",
  "contracts/review/fixtures/valid-reused-receipt.json":
    "98a32f5e89c3ea5b33a9f145f70cde2f4e637b5a7bf06edda52fc2bfd4dc0cf3",
  "docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md":
    "2d19a3a37c9e5422f7f4fb6a24c9b37776539220a62455ad7fd94590903d3861",
  "docs/analysis/evidence/domain-context-map.md":
    "9f474e1bf27f9452c967cf9c2f8a737ee2a647e69c4cc705b66090fed3f0d244",
}

const FROZEN_FIXTURE_CANONICAL = {
  "changed-execution-input.json": {
    length: 1365,
    sha256: "0b5e86a9eb2d911534a97282efd883840713404cec2fc28e83389d26688c0d2a",
  },
  "forged-untrusted-producer.json": {
    length: 1225,
    sha256: "191c56f5ca5575ff47bfc9a7c863c26d379dee326e45a4c61f2a233b65f98c41",
  },
  "malformed-missing-producer.json": {
    length: 1181,
    sha256: "95881bbad0837ce88e08bb2aba6dbe589fa202c93d3d07625dc13f008b9afbb6",
  },
  "mismatched-policy.json": {
    length: 1229,
    sha256: "5cfd5a23119daa074c0f0787ce3dab5d02c67ec7af07ecb1aac19782f7c802c7",
  },
  "regraded-same-execution.json": {
    length: 1353,
    sha256: "aeba08c1450d8c39aecce4f886c91be4d00f9c114cb58b63bda797e0370905ce",
  },
  "stale-subject.json": {
    length: 1226,
    sha256: "a9037aef2e05550567ab1001c021bb2d753fcb6a550167499e3d1922e72d71c5",
  },
  "unknown-required-predicate.json": {
    length: 1241,
    sha256: "4979bdfedcb4744d0e8ff579288acc14b06e27197a7d5840c485433e918a8698",
  },
  "valid-receipt.json": {
    length: 1226,
    sha256: "43b4c6489e212a41b68da7a15a7a24e9aa09253855535337886414a80c0b3490",
  },
}

const FROZEN_V1_FIXTURE_EXPECTATIONS = {
  "valid-receipt.json": { structOk: true, structCodes: [], semanticOk: true, semanticCodes: [] },
  "changed-execution-input.json": {
    structOk: true,
    structCodes: [],
    semanticOk: true,
    semanticCodes: [],
  },
  "forged-untrusted-producer.json": {
    structOk: true,
    structCodes: [],
    semanticOk: false,
    semanticCodes: ["untrusted_producer"],
  },
  "malformed-missing-producer.json": {
    structOk: false,
    structCodes: ["missing_producer"],
    semanticOk: false,
    semanticCodes: ["missing_producer"],
  },
  "mismatched-policy.json": {
    structOk: true,
    structCodes: [],
    semanticOk: false,
    semanticCodes: ["policy_mismatch"],
  },
  "regraded-same-execution.json": {
    structOk: true,
    structCodes: [],
    semanticOk: true,
    semanticCodes: [],
  },
  "stale-subject.json": {
    structOk: true,
    structCodes: [],
    semanticOk: false,
    semanticCodes: ["stale_subject"],
  },
  "unknown-required-predicate.json": {
    structOk: true,
    structCodes: [],
    semanticOk: true,
    semanticCodes: [],
  },
}

function withTempProject(run) {
  const temp = mkdtempSync(join(tmpdir(), "peritia-evidence-contract-typed-"))
  try {
    const project = join(temp, "project")
    mkdirSync(project)
    return run(project)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

function expectedError(code, field, message) {
  return { code, field, message }
}

function assertHasError(result, expected, label = "error") {
  assert.equal(result.ok, false, `${label}: ${JSON.stringify(result)}`)
  assert.ok(
    result.errors.some(
      (error) =>
        error.code === expected.code &&
        error.field === expected.field &&
        error.message === expected.message,
    ),
    `${label}: expected ${JSON.stringify(expected)} in ${JSON.stringify(result.errors)}`,
  )
}

test("compatibility wrapper preserves the frozen export surface and single typed source", () => {
  assert.deepEqual(Object.keys(wrapper).sort(), FROZEN_EXPORTS)
  for (const name of FROZEN_EXPORTS) {
    if (STRUCTURAL_EXPORTS.includes(name)) {
      assert.equal(wrapper[name], contract[name], `wrapper ${name} must be contract.ts export`)
      assert.equal(name in eligibility, false, `${name} belongs to structural contract only`)
    } else {
      assert.equal(wrapper[name], eligibility[name], `wrapper ${name} must be eligibility.ts export`)
      assert.equal(name in contract, false, `${name} belongs to semantic eligibility only`)
    }
  }
  assert.deepEqual(wrapper.OUTCOMES, ["pass", "fail", "unknown", "error", "not_applicable"])
  assert.deepEqual(wrapper.EVIDENCE_BASES, ["execution", "replay", "derived_grading"])
  assert.deepEqual(wrapper.PROVENANCE_LEVELS, [
    "declared",
    "structurally_validated",
    "observed",
    "independently_verified",
    "attested",
  ])
  assert.deepEqual(wrapper.PROTECTED_HANDOVER_PROVENANCE, ["observed", "independently_verified"])
  assert.equal(
    wrapper.ALLOWLIST_COMPATIBILITY_NOTE,
    "trustedProducers is compatibility trust configuration, not authentication or provenance",
  )
  assert.deepEqual(wrapper.EXECUTION_KEYS, [
    "model",
    "harness",
    "prompt_context",
    "fixtures_skills",
    "isolation",
    "environment",
  ])
  assert.deepEqual(wrapper.GRADING_KEYS, [
    "oracle_assertions",
    "rubric",
    "judge",
    "scoring_policy",
  ])
  assert.deepEqual(wrapper.RECEIPT_KEYS, [
    "schema_version",
    "id",
    "created_at",
    "producer",
    "subject",
    "inputs",
    "policy_digest",
    "execution_identity",
    "grading_identity",
    "evidence_basis",
    "derived_from",
    "results",
  ])
  assert.equal(
    String(wrapper.RECEIPT_TIMESTAMP),
    "/^(\\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])T([01]\\d|2[0-3]):([0-5]\\d)(?::([0-5]\\d)(?:\\.(\\d+))?)?(Z|[+-]([01]\\d|2[0-3]):([0-5]\\d))$/",
  )
  for (const list of [
    wrapper.OUTCOMES,
    wrapper.EVIDENCE_BASES,
    wrapper.PROVENANCE_LEVELS,
    wrapper.PROTECTED_HANDOVER_PROVENANCE,
    wrapper.EXECUTION_KEYS,
    wrapper.GRADING_KEYS,
    wrapper.RECEIPT_KEYS,
  ]) {
    assert.equal(Object.isFrozen(list), true)
  }
  assert.equal(Object.isFrozen(wrapper.RECEIPT_TIMESTAMP), false)
})

test("frozen evidence artifacts and fixture oracles match the extraction baseline", () => {
  for (const [relativePath, expectedHash] of Object.entries(FROZEN_ARTIFACT_HASHES)) {
    assert.equal(sha256(readFileSync(join(ROOT, relativePath))), expectedHash, relativePath)
  }
  const fixtureNames = Object.keys(FROZEN_FIXTURE_CANONICAL).sort()
  assert.equal(fixtureNames.length, 8)
  for (const name of fixtureNames) {
    const expected = FROZEN_FIXTURE_CANONICAL[name]
    const source = readText(`contracts/evidence/fixtures/${name}`)
    const value = JSON.parse(source)
    const canonicalValue = wrapper.canonical(value)
    assert.equal(typeof canonicalValue, "string")
    assert.equal(canonicalValue.length, expected.length, `${name}: canonical length`)
    assert.equal(sha256(canonicalValue), expected.sha256, `${name}: canonical sha256`)
  }
  assert.equal(
    sha256(readText("contracts/evidence/fixtures/valid-receipt.json")),
    "3ac474a7c7fa7bea5b9a0ee649ea01a25d2ae460c27dff0585baf68299860228",
  )
  assert.equal(Object.keys(FROZEN_FIXTURE_CANONICAL).length, 8)
  assert.match(
    readText("docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md"),
    /protected caller-controlled adapter\/receipt handover/,
  )
  assert.match(
    readText("docs/analysis/evidence/domain-context-map.md"),
    /scripts\/lib\/evidence-contract\.mjs/,
  )
})

test("frozen v1 fixtures preserve structural and semantic validation results", () => {
  const valid = evidenceFixture("valid-receipt.json")
  for (const [name, expected] of Object.entries(FROZEN_V1_FIXTURE_EXPECTATIONS)) {
    const receipt = evidenceFixture(name)
    const structural = wrapper.validateReceiptStructure(receipt)
    assert.equal(structural.ok, expected.structOk, `${name}: structural ok`)
    assert.deepEqual(codes(structural), expected.structCodes, `${name}: structural codes`)
    const semantic = wrapper.validateReceipt(receipt, CONTEXT(valid))
    assert.equal(semantic.ok, expected.semanticOk, `${name}: semantic ok`)
    assert.deepEqual(codes(semantic), expected.semanticCodes, `${name}: semantic codes`)
    assert.deepEqual(
      contract.validateReceiptStructure(receipt),
      structural,
      `${name}: wrapper/typed structural parity`,
    )
    assert.deepEqual(
      eligibility.validateReceipt(receipt, CONTEXT(valid)),
      semantic,
      `${name}: wrapper/typed semantic parity`,
    )
  }
  assert.deepEqual(
    wrapper.validateReceipt(evidenceFixture("forged-untrusted-producer.json"), CONTEXT(valid))
      .errors,
    [
      expectedError(
        "untrusted_producer",
        "producer",
        "producer forged@1.0.0 is not in the trusted-producer set",
      ),
    ],
  )
  assert.deepEqual(
    wrapper.validateReceipt(evidenceFixture("mismatched-policy.json"), CONTEXT(valid)).errors,
    [expectedError("policy_mismatch", "policy_digest", "policy digest does not match expected policy")],
  )
  assert.deepEqual(
    wrapper.validateReceipt(evidenceFixture("stale-subject.json"), CONTEXT(valid)).errors,
    [
      expectedError(
        "stale_subject",
        "subject.tree",
        "subject tree sha256:9999999999999999999999999999999999999999999999999999999999999999 does not match expected sha256:cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc",
      ),
    ],
  )
})

test("structural and semantic error codes and refusal shapes are preserved by name", () => {
  const valid = evidenceFixture("valid-receipt.json")
  const structuralCases = []
  structuralCases.push([
    "non-object receipt",
    null,
    expectedError("malformed_receipt", "receipt", "receipt must be an object"),
  ])
  const unknownField = clone(valid)
  unknownField.extra = true
  structuralCases.push([
    "unknown receipt field",
    unknownField,
    expectedError("unknown_field", "extra", "unknown receipt field extra"),
  ])
  const schema = clone(valid)
  schema.schema_version = "2.0.0"
  structuralCases.push([
    "unsupported schema version",
    schema,
    expectedError(
      "unsupported_schema_version",
      "schema_version",
      "schema_version must be 1.0.0",
    ),
  ])
  const emptyId = clone(valid)
  emptyId.id = ""
  structuralCases.push([
    "empty id",
    emptyId,
    expectedError("malformed_id", "id", "id must be a non-empty string"),
  ])
  const badTimestamp = clone(valid)
  badTimestamp.created_at = "2026-02-30T00:00:00Z"
  structuralCases.push([
    "invalid calendar timestamp",
    badTimestamp,
    expectedError(
      "malformed_created_at",
      "created_at",
      "created_at must be an ISO-8601 timestamp string",
    ),
  ])
  const missingProducer = clone(valid)
  delete missingProducer.producer
  structuralCases.push([
    "missing producer",
    missingProducer,
    expectedError(
      "missing_producer",
      "producer",
      "producer must be an object with name and version",
    ),
  ])
  const producerExtra = clone(valid)
  producerExtra.producer.extra = "x"
  structuralCases.push([
    "unknown producer field",
    producerExtra,
    expectedError("unknown_field", "producer.extra", "unknown producer field extra"),
  ])
  const emptyVersion = clone(valid)
  emptyVersion.producer.version = ""
  structuralCases.push([
    "empty producer version",
    emptyVersion,
    expectedError(
      "missing_producer",
      "producer",
      "producer requires non-empty name and version",
    ),
  ])
  const malformedSubject = clone(valid)
  malformedSubject.subject = "not-an-object"
  structuralCases.push([
    "malformed subject",
    malformedSubject,
    expectedError("malformed_subject", "subject", "subject must be an object"),
  ])
  const subjectExtra = clone(valid)
  subjectExtra.subject.extra = "x"
  structuralCases.push([
    "unknown subject field",
    subjectExtra,
    expectedError("unknown_field", "subject.extra", "unknown subject field extra"),
  ])
  const emptyRepo = clone(valid)
  emptyRepo.subject.repo = ""
  structuralCases.push([
    "empty subject repo",
    emptyRepo,
    expectedError(
      "malformed_subject",
      "subject.repo",
      "subject.repo must be a non-empty string",
    ),
  ])
  const badTree = clone(valid)
  badTree.subject.tree = "sha256:nope"
  structuralCases.push([
    "malformed subject tree",
    badTree,
    expectedError(
      "malformed_subject",
      "subject.tree",
      "subject.tree must be a sha256 digest",
    ),
  ])
  const absentBase = clone(valid)
  delete absentBase.subject.base
  structuralCases.push([
    "absent subject base",
    absentBase,
    expectedError(
      "missing_subject_base",
      "subject.base",
      "subject.base is required and must be a sha256 digest or null",
    ),
  ])
  const badBase = clone(valid)
  badBase.subject.base = "sha256:nope"
  structuralCases.push([
    "malformed subject base",
    badBase,
    expectedError(
      "malformed_subject",
      "subject.base",
      "subject.base must be a sha256 digest or null",
    ),
  ])
  const malformedInputs = clone(valid)
  malformedInputs.inputs = "not-an-array"
  structuralCases.push([
    "malformed inputs",
    malformedInputs,
    expectedError("malformed_inputs", "inputs", "inputs must be an array"),
  ])
  const badInputEntry = clone(valid)
  badInputEntry.inputs = [null]
  structuralCases.push([
    "malformed input entry",
    badInputEntry,
    expectedError("malformed_inputs", "inputs[0]", "observation must be an object"),
  ])
  const inputExtra = clone(valid)
  inputExtra.inputs[0].extra = "x"
  structuralCases.push([
    "unknown input field",
    inputExtra,
    expectedError("unknown_field", "inputs[0].extra", "unknown observation field"),
  ])
  const inputEmptyRef = clone(valid)
  inputEmptyRef.inputs[0].ref = ""
  structuralCases.push([
    "empty input ref",
    inputEmptyRef,
    expectedError(
      "malformed_inputs",
      "inputs[0].ref",
      "observation ref must be non-empty",
    ),
  ])
  const inputBadDigest = clone(valid)
  inputBadDigest.inputs[0].digest = "sha256:nope"
  structuralCases.push([
    "malformed input digest",
    inputBadDigest,
    expectedError(
      "malformed_inputs",
      "inputs[0].digest",
      "observation digest must be sha256",
    ),
  ])
  const badPolicyDigest = clone(valid)
  badPolicyDigest.policy_digest = "sha256:nope"
  structuralCases.push([
    "malformed policy digest",
    badPolicyDigest,
    expectedError(
      "malformed_policy_digest",
      "policy_digest",
      "policy_digest must be a sha256 digest",
    ),
  ])
  const badExecutionIdentity = clone(valid)
  badExecutionIdentity.execution_identity = null
  structuralCases.push([
    "invalid execution identity",
    badExecutionIdentity,
    expectedError(
      "invalid_execution_identity",
      "execution_identity",
      "execution_identity must be an object",
    ),
  ])
  const unknownExecutionIdentity = clone(valid)
  unknownExecutionIdentity.execution_identity.extra = "x"
  structuralCases.push([
    "unknown execution identity field",
    unknownExecutionIdentity,
    expectedError(
      "unknown_field",
      "execution_identity.extra",
      "unknown execution_identity field extra",
    ),
  ])
  const badGradingIdentity = clone(valid)
  badGradingIdentity.grading_identity = {}
  structuralCases.push([
    "incomplete grading identity",
    badGradingIdentity,
    expectedError(
      "invalid_grading_identity",
      "grading_identity.oracle_assertions",
      'grading_identity.oracle_assertions must be a non-empty string (use "unknown" explicitly if unavailable)',
    ),
  ])
  const badBasis = clone(valid)
  badBasis.evidence_basis = "execution_guess"
  structuralCases.push([
    "invalid evidence basis",
    badBasis,
    expectedError(
      "invalid_evidence_basis",
      "evidence_basis",
      "evidence_basis must be one of execution, replay, derived_grading",
    ),
  ])
  const unexpectedDerivedFrom = clone(valid)
  unexpectedDerivedFrom.derived_from = {
    kind: "receipt",
    id: "parent-1",
    digest: `sha256:${"a".repeat(64)}`,
  }
  structuralCases.push([
    "derived_from on execution receipt",
    unexpectedDerivedFrom,
    expectedError(
      "invalid_derived_from",
      "derived_from",
      "derived_from is only valid for evidence_basis derived_grading",
    ),
  ])
  const derivedMissingParent = clone(valid)
  derivedMissingParent.evidence_basis = "derived_grading"
  derivedMissingParent.derived_from = null
  structuralCases.push([
    "derived_grading missing parent",
    derivedMissingParent,
    expectedError(
      "invalid_derived_from",
      "derived_from",
      "derived_grading requires one parent reference object",
    ),
  ])
  const derivedBadKind = clone(valid)
  derivedBadKind.evidence_basis = "derived_grading"
  derivedBadKind.derived_from = {
    kind: "other",
    id: "parent-1",
    digest: `sha256:${"a".repeat(64)}`,
  }
  structuralCases.push([
    "derived_from invalid kind",
    derivedBadKind,
    expectedError(
      "invalid_derived_from",
      "derived_from.kind",
      "kind must be receipt or artifact",
    ),
  ])
  const malformedResults = clone(valid)
  malformedResults.results = "not-an-array"
  structuralCases.push([
    "malformed results",
    malformedResults,
    expectedError("malformed_results", "results", "results must be an array"),
  ])
  const badResultEntry = clone(valid)
  badResultEntry.results = [null]
  structuralCases.push([
    "malformed result entry",
    badResultEntry,
    expectedError(
      "malformed_results",
      "results[0]",
      "predicate result must be an object",
    ),
  ])
  const resultExtra = clone(valid)
  resultExtra.results[0].extra = "x"
  structuralCases.push([
    "unknown result field",
    resultExtra,
    expectedError(
      "unknown_field",
      "results[0].extra",
      "unknown predicate result field",
    ),
  ])
  const invalidResult = clone(valid)
  invalidResult.results[0].result = "maybe"
  structuralCases.push([
    "invalid outcome",
    invalidResult,
    expectedError(
      "invalid_result",
      "results[0].result",
      "result must be one of pass, fail, unknown, error, not_applicable",
    ),
  ])
  const duplicateResult = clone(valid)
  duplicateResult.results = [
    { id: "run-provenance", result: "pass" },
    { id: "run-provenance", result: "pass" },
  ]
  structuralCases.push([
    "duplicate predicate id",
    duplicateResult,
    expectedError(
      "duplicate_predicate",
      "results[1].id",
      "duplicate predicate id run-provenance",
    ),
  ])
  const badMessage = clone(valid)
  badMessage.results[0].message = 42
  structuralCases.push([
    "non-string result message",
    badMessage,
    expectedError(
      "malformed_results",
      "results[0].message",
      "message must be a string",
    ),
  ])
  for (const [label, receipt, expected] of structuralCases) {
    assertHasError(wrapper.validateReceiptStructure(receipt), expected, label)
  }

  const contextCases = [
    [
      "untrusted producer",
      { ...CONTEXT(valid), trustedProducers: [] },
      expectedError(
        "untrusted_producer",
        "producer",
        "producer runcheck@1.0.0 is not in the trusted-producer set",
      ),
    ],
    [
      "stale subject",
      { ...CONTEXT(valid), subject: `sha256:${"9".repeat(64)}` },
      expectedError(
        "stale_subject",
        "subject.tree",
        `subject tree ${valid.subject.tree} does not match expected sha256:${"9".repeat(64)}`,
      ),
    ],
    [
      "stale base",
      { ...CONTEXT(valid), subject: { tree: valid.subject.tree, base: "other" } },
      expectedError("stale_subject", "subject.base", "subject base does not match expected base"),
    ],
    [
      "policy mismatch",
      { ...CONTEXT(valid), policyDigest: `sha256:${"8".repeat(64)}` },
      expectedError("policy_mismatch", "policy_digest", "policy digest does not match expected policy"),
    ],
    [
      "missing input",
      {
        ...CONTEXT(valid),
        inputs: [{ ref: "missing/artifact.json", digest: `sha256:${"7".repeat(64)}` }],
      },
      expectedError(
        "missing_input",
        "missing/artifact.json",
        "missing input missing/artifact.json",
      ),
    ],
    [
      "mismatched input",
      {
        ...CONTEXT(valid),
        inputs: [
          { ref: valid.inputs[0].ref, digest: `sha256:${"6".repeat(64)}` },
          valid.inputs[1],
        ],
      },
      expectedError(
        "mismatched_input",
        valid.inputs[0].ref,
        `input ${valid.inputs[0].ref} digest does not match expected`,
      ),
    ],
  ]
  for (const [label, context, expected] of contextCases) {
    assertHasError(wrapper.validateReceipt(valid, context), expected, label)
  }
  assert.equal(wrapper.validateReceipt(valid, { ...CONTEXT(valid), trustedProducers: new Set(TRUSTED) }).ok, true)
  assert.equal(
    wrapper.validateReceipt(valid, {
      ...CONTEXT(valid),
      inputs: {
        [valid.inputs[0].ref]: valid.inputs[0].digest,
        [valid.inputs[1].ref]: valid.inputs[1].digest,
      },
    }).ok,
    true,
  )
})

test("canonical JSON preserves frozen digests, ordering, escaping and edge cases", () => {
  const frozenEdges = [
    [null, "null"],
    [undefined, "null"],
    [true, "true"],
    [false, "false"],
    [0, "0"],
    [-0, "0"],
    [NaN, "null"],
    [Infinity, "null"],
    [-Infinity, "null"],
    [1.5, "1.5"],
    [1e21, "1e+21"],
    ["", '""'],
    ['a"b\\c\n\t\u0000', '"a\\"b\\\\c\\n\\t\\u0000"'],
    ["é😀", '"é😀"'],
    ["\ud800", '"\\ud800"'],
    [[], "[]"],
    [[3, 1, 2], "[3,1,2]"],
    [[undefined, 1], "[null,1]"],
    [[, 1], "[,1]"],
    [{ b: 1, a: 2 }, '{"a":2,"b":1}'],
    [
      { z: [{ b: 2, a: 1 }, "x"], a: { c: null, d: undefined } },
      '{"a":{"c":null,"d":null},"z":[{"a":1,"b":2},"x"]}',
    ],
    [
      { "\u{10000}": 1, "\uffff": 2, z: 3, A: 4, a: 5 },
      '{"A":4,"a":5,"z":3,"𐀀":1,"￿":2}',
    ],
    [JSON.parse('{"__proto__":1,"constructor":2}'), '{"__proto__":1,"constructor":2}'],
    [new Date("2026-12-15T00:00:00Z"), "{}"],
    [Object.assign(Object.create(null), { b: 1, a: 2 }), '{"a":2,"b":1}'],
    [new Map([["a", 1]]), "{}"],
  ]
  for (const [input, expected] of frozenEdges) {
    assert.equal(wrapper.canonical(input), expected)
  }
  assert.equal(wrapper.canonical(() => 1), undefined)
  assert.equal(wrapper.canonical(Symbol("x")), undefined)
  assert.throws(() => wrapper.canonical(1n), TypeError)

  const goldenInput = { list: ["b", "a"], a: { b: 2, c: 3 }, z: 1 }
  const goldenCanonical = '{"a":{"b":2,"c":3},"list":["b","a"],"z":1}'
  assert.equal(wrapper.canonical(goldenInput), goldenCanonical)
  assert.equal(
    sha256(goldenCanonical),
    "82f2433aef19edeeebf622bd4e9a3f2f0836e7cfc873a37dcbfc95a55da9aeea",
  )
  assert.deepEqual(Object.keys(JSON.parse(goldenCanonical)), ["a", "list", "z"])
  assert.equal(
    wrapper.canonical({ z: 1, a: { c: 3, b: 2 }, list: ["b", "a"] }),
    goldenCanonical,
  )
  assert.equal(
    wrapper.canonical(evidenceFixture("valid-receipt.json")),
    '{"created_at":"2026-12-15T00:00:00.000Z","derived_from":null,"evidence_basis":"execution","execution_identity":{"environment":"unknown","fixtures_skills":"sha256:1111111111111111111111111111111111111111111111111111111111111111","harness":"checkRun@1.0.0","isolation":"unknown","model":"unknown","prompt_context":"unknown"},"grading_identity":{"judge":"unknown","oracle_assertions":"checkRun@1.0.0","rubric":"run provenance (leak, skillGate, infrastructure)","scoring_policy":"checkRun@1.0.0"},"id":"receipt-valid-001","inputs":[{"digest":"sha256:eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee","ref":"runs/run-1/manifest.json"},{"digest":"sha256:ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","ref":"runs/run-1/cases/sample--01/result.json"}],"policy_digest":"sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","producer":{"name":"runcheck","version":"1.0.0"},"results":[{"id":"run-provenance","message":"no findings","result":"pass"}],"schema_version":"1.0.0","subject":{"base":"sha256:dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd","repo":"ricardowendell/peritia","tree":"sha256:cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc"}}',
  )

  const parity = evidenceFixture("schema-parity.json")
  assert.equal(parity.golden_vectors.length, 17)
  for (const vector of parity.golden_vectors) {
    const input = vector.case
      ? parity.cases.find((item) => item.name === vector.case).receipt
      : vector.input
    const rendered = wrapper.canonical(input)
    assert.equal(rendered, vector.canonical, `${vector.name}: canonical`)
    assert.equal(sha256(rendered), vector.sha256, `${vector.name}: sha256`)
  }
})

test("v1 structural schema parity and regrade oracles remain on the documented boundary", () => {
  const parity = evidenceFixture("schema-parity.json")
  assert.equal(parity.schema_version, "1.0.0")
  assert.equal(parity.cases.length, 16)
  assert.equal(parity.regrade_cases.length, 2)
  for (const item of parity.cases) {
    const result = wrapper.validateReceiptStructure(item.receipt)
    assert.equal(result.ok, item.expected.runtime_valid, `${item.name}: runtime validity`)
    assert.deepEqual(codes(result), item.expected.runtime_codes, `${item.name}: runtime codes`)
    if (item.expected.boundary === "semantic") {
      assert.notEqual(
        item.expected.schema_valid,
        item.expected.runtime_valid,
        `${item.name}: documented semantic boundary`,
      )
    }
  }
  const duplicate = parity.cases.find((item) => item.name === "duplicate-predicate-id")
  assert.equal(duplicate.expected.schema_valid, true)
  assert.equal(duplicate.expected.runtime_valid, false)
  assert.deepEqual(duplicate.expected.runtime_codes, ["duplicate_predicate"])
  for (const item of parity.regrade_cases) {
    const result = wrapper.regradeEligibility({
      original: item.original,
      regraded: item.regraded,
      artifactSufficient: item.artifact_sufficient,
      originalDigest: item.original_digest,
    })
    assert.equal(result.status, item.expected.status, `${item.name}: status`)
    assert.equal(result.eligible, item.expected.eligible, `${item.name}: eligible`)
    assert.equal(result.reason, item.expected.reason, `${item.name}: reason`)
    if (item.expected.unknown_fields) {
      assert.deepEqual(result.unknown_fields, item.expected.unknown_fields, `${item.name}: fields`)
    }
    assert.deepEqual(
      contract.validateReceiptStructure(item.original).ok,
      wrapper.validateReceiptStructure(item.original).ok,
    )
  }
})

test("gate outcomes for unknown, fail, not_applicable, error, duplicates and approval are explicit", () => {
  const valid = evidenceFixture("valid-receipt.json")
  const base = {
    trustedProducers: TRUSTED,
    subject: valid.subject.tree,
    policyDigest: valid.policy_digest,
    inputs: valid.inputs,
  }
  const withResult = (result, extra = {}) => {
    const receipt = clone(valid)
    receipt.results = [{ id: "run-provenance", result, ...extra }]
    return receipt
  }

  const passing = eligibility.evaluateGate({
    ...base,
    receipts: [valid],
    requiredPredicates: ["run-provenance"],
  })
  assert.equal(passing.decision, "allow")
  assert.deepEqual(passing.reasons, [])
  assert.deepEqual(passing.predicates, { "run-provenance": "pass" })

  const unknown = eligibility.evaluateGate({
    ...base,
    receipts: [withResult("unknown")],
    requiredPredicates: ["run-provenance"],
  })
  assert.equal(unknown.decision, "incomplete")
  assert.deepEqual(
    unknown.reasons.map((reason) => reason.code),
    ["unknown_required_predicate"],
  )
  assert.deepEqual(unknown.predicates, { "run-provenance": "unknown" })

  const failed = eligibility.evaluateGate({
    ...base,
    receipts: [withResult("fail")],
    requiredPredicates: ["run-provenance"],
  })
  assert.equal(failed.decision, "deny")
  assert.deepEqual(
    failed.reasons.map((reason) => reason.code),
    ["required_predicate_failed"],
  )

  const errored = eligibility.evaluateGate({
    ...base,
    receipts: [withResult("error")],
    requiredPredicates: ["run-provenance"],
  })
  assert.equal(errored.decision, "incomplete")
  assert.deepEqual(
    errored.reasons.map((reason) => reason.code),
    ["error_required_predicate"],
  )

  const notApplicable = eligibility.evaluateGate({
    ...base,
    receipts: [withResult("not_applicable")],
    requiredPredicates: ["run-provenance"],
  })
  assert.equal(notApplicable.decision, "incomplete")
  assert.deepEqual(
    notApplicable.reasons.map((reason) => reason.code),
    ["not_applicable_required_predicate"],
  )
  const optionalNa = eligibility.evaluateGate({
    ...base,
    receipts: [withResult("not_applicable")],
    requiredPredicates: [{ id: "run-provenance", optional: true }],
  })
  assert.equal(optionalNa.decision, "allow")
  const inapplicableNa = eligibility.evaluateGate({
    ...base,
    receipts: [withResult("not_applicable")],
    requiredPredicates: [{ id: "run-provenance", applies: false }],
  })
  assert.equal(inapplicableNa.decision, "allow")

  const missing = eligibility.evaluateGate({
    ...base,
    receipts: [valid],
    requiredPredicates: ["missing-check"],
  })
  assert.equal(missing.decision, "incomplete")
  assert.deepEqual(
    missing.reasons.map((reason) => reason.code),
    ["missing_required_predicate"],
  )

  const invalidRequirement = eligibility.evaluateGate({
    ...base,
    receipts: [valid],
    requiredPredicates: [42],
  })
  assert.equal(invalidRequirement.decision, "incomplete")
  assert.deepEqual(
    invalidRequirement.reasons.map((reason) => reason.code),
    ["invalid_requirement"],
  )

  const duplicate = eligibility.evaluateGate({
    ...base,
    receipts: [valid, valid],
    requiredPredicates: ["run-provenance"],
  })
  assert.equal(duplicate.decision, "incomplete")
  assert.deepEqual(
    duplicate.reasons.map((reason) => reason.code),
    ["duplicate_predicate", "duplicate_predicate"],
  )

  const conflict = eligibility.evaluateGate({
    ...base,
    receipts: [withResult("pass"), withResult("fail")],
    requiredPredicates: ["run-provenance"],
  })
  assert.equal(conflict.decision, "incomplete")
  assert.deepEqual(
    conflict.reasons.map((reason) => reason.code),
    ["duplicate_predicate", "conflicting_predicate"],
  )

  const approvalRequired = eligibility.evaluateGate({
    ...base,
    receipts: [valid],
    requiredPredicates: [{ id: "run-provenance", approval: true }],
  })
  assert.equal(approvalRequired.decision, "requires_approval")
  const approved = eligibility.evaluateGate({
    ...base,
    receipts: [valid],
    requiredPredicates: [{ id: "run-provenance", approval: true }],
    approved: true,
  })
  assert.equal(approved.decision, "allow")

  const untrusted = eligibility.evaluateGate({
    ...base,
    trustedProducers: [],
    receipts: [valid],
    requiredPredicates: ["run-provenance"],
  })
  assert.equal(untrusted.decision, "incomplete")
  assert.deepEqual(untrusted.predicates, {})
  assert.ok(untrusted.reasons.some((reason) => reason.code === "invalid_evidence"))
})

test("protected handover provenance stays caller-controlled, cloned and never allowlist-uplifted", () => {
  const valid = evidenceFixture("valid-receipt.json")
  const source = clone(valid)
  const observed = wrapper.createReceiptHandover({
    adapter: "typed-test-adapter",
    provenance: "observed",
    receipts: [source],
  })
  assert.equal(wrapper.isProtectedReceiptHandover(observed), true)
  const info = wrapper.readReceiptHandover(observed)
  assert.equal(info.adapter, "typed-test-adapter")
  assert.equal(info.provenance, "observed")
  assert.deepEqual(info.receipts, [valid])
  assert.notEqual(info.receipts[0], valid)
  assert.equal(wrapper.classifyProducerProvenance(valid, { handover: observed }), "observed")
  assert.deepEqual(
    wrapper.classifyReceiptProvenance(valid, { handover: observed, trustedProducers: [] }),
    { level: "observed", structural: true, allowlisted: false, enforce_eligible: true },
  )

  const independentlyVerified = wrapper.createReceiptHandover({
    adapter: "independent-adapter",
    provenance: "independently_verified",
    receipts: [valid],
  })
  assert.deepEqual(
    wrapper.classifyReceiptProvenance(valid, { handover: independentlyVerified }),
    { level: "independently_verified", structural: true, allowlisted: false, enforce_eligible: true },
  )

  source.id = "receipt-mutated-after-handover"
  assert.equal(
    wrapper.classifyProducerProvenance(source, { handover: observed }),
    "structurally_validated",
  )
  info.receipts[0].id = "receipt-mutated-read-view"
  assert.equal(
    wrapper.readReceiptHandover(observed).receipts[0].id,
    "receipt-valid-001",
  )

  const forged = {
    kind: "protected_receipt_handover",
    adapter: "fake",
    provenance: "observed",
    receipts: [valid],
  }
  assert.equal(wrapper.isProtectedReceiptHandover(forged), false)
  assert.equal(wrapper.readReceiptHandover(forged), null)
  assert.equal(wrapper.classifyProducerProvenance(valid, { handover: forged }), "structurally_validated")
  assert.deepEqual(
    wrapper.classifyReceiptProvenance(valid, { handover: forged, trustedProducers: TRUSTED }),
    { level: "structurally_validated", structural: true, allowlisted: true, enforce_eligible: false },
  )
  assert.deepEqual(
    wrapper.classifyReceiptProvenance(valid, { handover: null, trustedProducers: TRUSTED }),
    { level: "structurally_validated", structural: true, allowlisted: true, enforce_eligible: false },
  )
  assert.deepEqual(
    wrapper.classifyReceiptProvenance(evidenceFixture("malformed-missing-producer.json"), {
      trustedProducers: TRUSTED,
    }),
    { level: "declared", structural: false, allowlisted: false, enforce_eligible: false },
  )

  assert.throws(
    () => wrapper.createReceiptHandover({ provenance: "observed", receipts: [valid] }),
    { message: "protected receipt handover requires a caller-controlled adapter name" },
  )
  assert.throws(
    () => wrapper.createReceiptHandover({ adapter: "x", provenance: "attested", receipts: [valid] }),
    {
      message:
        "attested provenance is optional and requires an attestation service not present in this slice",
    },
  )
  assert.throws(
    () => wrapper.createReceiptHandover({ adapter: "x", provenance: "declared", receipts: [valid] }),
    { message: "receipt handover provenance must be one of observed, independently_verified" },
  )
  assert.throws(
    () => wrapper.createReceiptHandover({ adapter: "x", provenance: "observed", receipts: "nope" }),
    { message: "receipt handover receipts must be an array" },
  )
  assert.throws(
    () => wrapper.createReceiptHandover({ adapter: "x", provenance: "observed", receipts: [null] }),
    { message: "receipt handover receipts[0] must be an object" },
  )
})

test("regrade eligibility requires a resolved immutable parent and never infers unknown equivalence", () => {
  const valid = evidenceFixture("valid-receipt.json")
  const regraded = evidenceFixture("regraded-same-execution.json")
  const validDigest = `sha256:${sha256(readFileSync(join(EVIDENCE_FIXTURES, "valid-receipt.json")))}`
  const knownIdentity = {
    model: "model-a@1",
    harness: "checkRun@1.0.0",
    prompt_context: "prompt-context@1",
    fixtures_skills: "fixtures-skills@1",
    isolation: "isolation@1",
    environment: "environment@1",
  }
  const knownOriginal = clone(valid)
  knownOriginal.execution_identity = clone(knownIdentity)
  const knownRegraded = clone(regraded)
  knownRegraded.execution_identity = clone(knownIdentity)

  const before = wrapper.canonical(valid)
  const compatible = wrapper.regradeEligibility({
    original: knownOriginal,
    regraded: knownRegraded,
    artifactSufficient: true,
    originalDigest: validDigest,
  })
  assert.deepEqual(compatible, {
    status: "compatible",
    eligible: true,
    reason: "grading_identity_changed",
    execution_identity_equivalence: "declared_equal",
    semantic_equivalence: "unknown",
  })
  const normalizedDigest = wrapper.regradeEligibility({
    original: knownOriginal,
    regraded: knownRegraded,
    artifactSufficient: true,
    originalDigest: `  ${validDigest.toUpperCase()}  `,
  })
  assert.equal(normalizedDigest.status, "compatible")

  const sameGrading = clone(knownRegraded)
  sameGrading.grading_identity = clone(knownOriginal.grading_identity)
  assert.equal(
    wrapper.regradeEligibility({
      original: knownOriginal,
      regraded: sameGrading,
      artifactSufficient: true,
      originalDigest: validDigest,
    }).reason,
    "same_grading_identity",
  )

  const historical = wrapper.regradeEligibility({
    original: valid,
    regraded,
    artifactSufficient: true,
    originalDigest: validDigest,
  })
  assert.deepEqual(historical, {
    status: "incompatible",
    eligible: false,
    reason: "unknown_execution_identity",
    unknown_fields: ["model", "prompt_context", "isolation", "environment"],
  })
  assert.deepEqual(
    wrapper.regradeEligibility({ original: knownOriginal, regraded: knownRegraded }),
    { status: "unknown", eligible: false, reason: "insufficient_execution_artifact" },
  )
  assert.deepEqual(wrapper.regradeEligibility(), {
    status: "unknown",
    eligible: false,
    reason: "missing_receipt",
  })
  assert.deepEqual(
    wrapper.regradeEligibility({
      original: valid,
      regraded,
      artifactSufficient: true,
    }),
    { status: "unknown", eligible: false, reason: "unresolved_parent_digest" },
  )
  assert.deepEqual(
    wrapper.regradeEligibility({
      original: valid,
      regraded,
      artifactSufficient: true,
      originalDigest: `sha256:${"0".repeat(64)}`,
    }),
    { status: "incompatible", eligible: false, reason: "derived_from_digest_mismatch" },
  )

  const artifactParent = clone(knownRegraded)
  artifactParent.derived_from = {
    kind: "artifact",
    id: "artifact-execution-001",
    digest: validDigest,
  }
  assert.equal(
    wrapper.regradeEligibility({
      original: knownOriginal,
      regraded: artifactParent,
      artifactSufficient: true,
      originalDigest: validDigest,
    }).status,
    "compatible",
  )

  const wrongParentId = clone(knownRegraded)
  wrongParentId.derived_from.id = "receipt-other-001"
  const changes = [
    ["derived_from_mismatch", wrongParentId],
    [
      "parent_subject_changed",
      Object.assign(clone(knownRegraded), {
        subject: { ...knownRegraded.subject, tree: `sha256:${"9".repeat(64)}` },
      }),
    ],
    [
      "parent_policy_changed",
      Object.assign(clone(knownRegraded), { policy_digest: `sha256:${"9".repeat(64)}` }),
    ],
    [
      "parent_inputs_changed",
      Object.assign(clone(knownRegraded), {
        inputs: [{ ref: "other", digest: `sha256:${"9".repeat(64)}` }],
      }),
    ],
    [
      "execution_identity_changed",
      Object.assign(clone(knownRegraded), {
        execution_identity: { ...knownIdentity, model: "model-b@2" },
      }),
    ],
    [
      "not_derived_grading",
      Object.assign(clone(knownOriginal), { evidence_basis: "execution" }),
    ],
  ]
  for (const [reason, mutated] of changes) {
    const result = wrapper.regradeEligibility({
      original: knownOriginal,
      regraded: mutated,
      artifactSufficient: true,
      originalDigest: validDigest,
    })
    assert.equal(result.eligible, false, reason)
    assert.equal(result.status, "incompatible", reason)
    assert.equal(result.reason, reason)
  }

  const missingParent = clone(knownRegraded)
  delete missingParent.derived_from
  assert.equal(
    wrapper.regradeEligibility({
      original: knownOriginal,
      regraded: missingParent,
      artifactSufficient: true,
      originalDigest: validDigest,
    }).reason,
    "missing_derived_from",
  )
  const invalidParent = clone(valid)
  invalidParent.producer = null
  assert.equal(
    wrapper.regradeEligibility({
      original: invalidParent,
      regraded: knownRegraded,
      artifactSufficient: true,
      originalDigest: validDigest,
    }).reason,
    "unverifiable_parent",
  )
  assert.equal(
    wrapper.regradeEligibility({
      original: knownOriginal,
      regraded: invalidParent,
      artifactSufficient: true,
      originalDigest: validDigest,
    }).reason,
    "invalid_regraded_receipt",
  )
  const missingIdentity = clone(knownRegraded)
  missingIdentity.execution_identity = {}
  assert.equal(
    wrapper.regradeEligibility({
      original: knownOriginal,
      regraded: missingIdentity,
      artifactSufficient: true,
      originalDigest: validDigest,
    }).reason,
    "invalid_regraded_receipt",
  )
  assert.equal(wrapper.canonical(valid), before)
})

test("direct and stored review packets preserve identical canonical digest, gate output and authority", () => {
  const fixture = reviewFixture("valid-reused-receipt")
  const runId = "run-direct-stored-001"
  withTempProject((project) => {
    const published = publishReviewPacket({
      project,
      packet: fixture.packet,
      runId,
      collectionStatus: "complete",
    })
    assert.equal(published.ok, true, JSON.stringify(published))
    assert.equal(published.status, "created")
    assert.equal(
      published.packet.exactByteDigest,
      "sha256:18aa1d89688d87c5e32b0db7ccce4d4c2b79d45c880dc5e968802b2cd07d1648",
    )
    assert.equal(
      published.packet.canonicalJsonDigest,
      "sha256:110a602f723701cb813ce95e60ff40ad6560edf4de573b9a07cae89047580153",
    )
    const loaded = loadStoredReviewPacket({
      project,
      reference: `${runId}/packet.json`,
    })
    assert.equal(loaded.ok, true, JSON.stringify(loaded))
    assert.deepEqual(loaded.packet, fixture.packet)
    assert.equal(loaded.exactByteDigest, published.packet.exactByteDigest)
    assert.equal(loaded.canonicalJsonDigest, published.packet.canonicalJsonDigest)
    assert.equal(
      sha256(wrapper.canonical(loaded.packet)),
      "110a602f723701cb813ce95e60ff40ad6560edf4de573b9a07cae89047580153",
    )
    assert.equal(
      packetDigest(loaded.packet),
      "sha256:110a602f723701cb813ce95e60ff40ad6560edf4de573b9a07cae89047580153",
    )
    assert.equal(packetDigest(loaded.packet), packetDigest(fixture.packet))
    assert.equal(findingsDigest(fixture.findings), fixture.findings.findings_digest)

    const gateArguments = {
      findings: fixture.findings,
      verdict: fixture.verdict,
      trustedProducers: fixture.gateOptions.trustedProducers,
      authorizedExceptions: fixture.gateOptions.authorizedExceptions,
      now: fixture.gateOptions.now,
    }
    const direct = evaluateReviewGate({ packet: fixture.packet, ...gateArguments })
    const stored = evaluateReviewGate({ packet: loaded.packet, ...gateArguments })
    assert.deepEqual(stored, direct)
    assert.equal(direct.decision, "allow")
    assert.deepEqual(direct.reasons, [])
    assert.deepEqual(
      direct.disclosures.map((item) => item.code),
      fixture.expected.disclosure_codes,
    )
    assert.equal(contract.validateReceiptStructure(loaded.packet.evidence[0]).ok, true)

    const directUntrusted = evaluateReviewGate({
      packet: fixture.packet,
      findings: fixture.findings,
      verdict: fixture.verdict,
    })
    const storedUntrusted = evaluateReviewGate({
      packet: loaded.packet,
      findings: fixture.findings,
      verdict: fixture.verdict,
    })
    assert.deepEqual(storedUntrusted, directUntrusted)
    assert.equal(directUntrusted.decision, "deny")
    assert.deepEqual(
      storedUntrusted.reasons.map((reason) => reason.code),
      ["untrusted_producer"],
    )
  })
})

test("stored packet loading rejects tampered, unsupported and removed artifacts without writes", () => {
  const fixture = reviewFixture("valid-reused-receipt")
  const runId = "run-negative-store-001"
  withTempProject((project) => {
    const published = publishReviewPacket({
      project,
      packet: fixture.packet,
      runId,
      collectionStatus: "complete",
    })
    assert.equal(published.ok, true, JSON.stringify(published))
    const packetPath = join(
      project,
      `.peritia/evidence/runs/${runId}/artifacts/packet.json`,
    )
    const originalBytes = readFileSync(packetPath)
    const originalText = originalBytes.toString("utf8")

    writeFileSync(packetPath, originalText.replace("review-reused-001", "review-forged-001"))
    const tampered = loadStoredReviewPacket({
      project,
      reference: `${runId}/packet.json`,
    })
    assert.equal(tampered.ok, false)
    assert.equal(tampered.reason, "digest-mismatch")
    assert.equal(tampered.marker, "corrupt")

    const unsupportedPacket = JSON.parse(originalText)
    unsupportedPacket.schema_version = "2.0.0"
    writeFileSync(packetPath, JSON.stringify(unsupportedPacket))
    const unsupported = loadStoredReviewPacket({
      project,
      reference: `${runId}/packet.json`,
    })
    assert.equal(unsupported.ok, false)
    assert.equal(unsupported.reason, "unsupported-version")
    assert.equal(unsupported.marker, "unsupported-version")

    writeFileSync(packetPath, originalBytes)
    unlinkSync(packetPath)
    const removed = loadStoredReviewPacket({
      project,
      reference: `${runId}/packet.json`,
    })
    assert.equal(removed.ok, false)
    assert.equal(removed.reason, "missing")
    assert.equal(removed.marker, "missing")

    const stale = evidenceFixture("stale-subject.json")
    const valid = evidenceFixture("valid-receipt.json")
    const staleGate = eligibility.evaluateGate({
      trustedProducers: TRUSTED,
      subject: valid.subject.tree,
      policyDigest: valid.policy_digest,
      inputs: valid.inputs,
      receipts: [stale],
      requiredPredicates: ["run-provenance"],
    })
    assert.equal(staleGate.decision, "incomplete")
    assert.ok(staleGate.reasons.some((reason) => reason.code === "invalid_evidence"))
  })
})

test("extracted modules are pure strict type-safe modules with no effect imports or cycles", () => {
  const contractSource = readText("src/capabilities/evidence/contract.ts")
  const eligibilitySource = readText("src/capabilities/evidence/eligibility.ts")
  const wrapperSource = readText("scripts/lib/evidence-contract.mjs")
  const allSources = [contractSource, eligibilitySource, wrapperSource]

  assert.doesNotMatch(contractSource, /^\s*import\b/m)
  assert.doesNotMatch(contractSource, /\bfrom\s+["']/)
  assert.doesNotMatch(contractSource, /\brequire\s*\(/)
  assert.doesNotMatch(contractSource, /\bimport\s*\(/)
  const eligibilitySpecifiers = [
    ...eligibilitySource.matchAll(/\bfrom\s+["']([^"']+)["']/g),
  ].map((match) => match[1])
  assert.deepEqual([...new Set(eligibilitySpecifiers)], ["./contract.ts"])
  const wrapperSpecifiers = [...wrapperSource.matchAll(/\bfrom\s+["']([^"']+)["']/g)].map(
    (match) => match[1],
  )
  assert.deepEqual([...new Set(wrapperSpecifiers)].sort(), [
    "../../src/capabilities/evidence/contract.ts",
    "../../src/capabilities/evidence/eligibility.ts",
  ])
  assert.doesNotMatch(wrapperSource, /\b(?:function|class|const|let|var)\b/)

  const effectTokens =
    /\b(?:readFileSync|writeFileSync|appendFileSync|readdirSync|mkdirSync|rmSync|unlinkSync|statSync|existsSync|spawnSync|execSync|execFileSync|fork|fetch|setTimeout|setInterval|setImmediate|Date\.now|Math\.random|performance\.now|process\.|console\.|require)\b|new Date\b/
  const escapeTokens = /@ts-(?:ignore|expect-error|nocheck)|\bany\b/
  const typeAssertionTokens =
    /\bas\s+(?:unknown|string|number|boolean|object|Record|ReadonlyArray|Readonly|Array|ProvenanceLevel|[A-Z][A-Za-z0-9_]*)\b/
  for (const source of allSources) {
    assert.doesNotMatch(source, effectTokens)
    assert.doesNotMatch(source, escapeTokens)
    assert.doesNotMatch(source, typeAssertionTokens)
    assert.doesNotMatch(source, /node:(?:fs|process|child_process|http|https|net|os|crypto|worker_threads)/)
  }
  assert.equal(typeof wrapper.validateReceipt, "function")
  assert.equal(typeof contract.validateReceiptStructure, "function")
  assert.equal(typeof eligibility.evaluateGate, "function")
})
