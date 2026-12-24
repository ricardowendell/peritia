// evidence-semantic-projection.test.mjs — model-free matrix for SPEC-0231 pure
// semantic projection and conservative affected-input closure.
//
// Reads the portable synthetic fixture, exercises every case plus constants,
// roles, closed vocabularies, determinism, sanitization, malformed options and
// conservative regressions. No network, model, paid draw, repository write or
// global state is used; existing tests, fixtures, prompts and docs stay
// unchanged by this suite.

import test from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import * as semantic from "../../src/capabilities/evidence/semantic-projection.ts"
import { UNTRUSTED_DATA_NOTICE, stableJson } from "../../src/capabilities/evidence/context.ts"

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, "../..")
const FIXTURE_PATH = join(REPO, "contracts", "evidence", "fixtures", "semantic-projection.json")
const FIXTURE = JSON.parse(readFileSync(FIXTURE_PATH, "utf8"))
const MODULE_PATH = join(REPO, "src", "capabilities", "evidence", "semantic-projection.ts")
const MODULE_SOURCE = readFileSync(MODULE_PATH, "utf8")

const EXPECTED_ARRAYS = {
  SEMANTIC_DEPENDENCY_KINDS: [
    "source", "config", "test", "tool", "policy", "subject", "spec", "declared_dependency", "unknown",
  ],
  SEMANTIC_DEPENDENCY_STATES: ["match", "mismatch", "missing", "unrelated", "invalid", "unknown"],
  SEMANTIC_SUPPORT_KINDS: ["deterministic", "semantic", "mixed", "none", "unknown"],
  SEMANTIC_OBLIGATION_STATES: [
    "recorded-pass", "ineligible", "unknown", "stale", "unresolved", "missing", "conflict", "failed", "error", "not-applicable",
  ],
  SEMANTIC_RESULT_OUTCOMES: ["pass", "fail", "unknown", "error", "not_applicable"],
  SEMANTIC_PREDICATE_RESULT_STATES: ["observed", "conflict", "unknown"],
  SEMANTIC_APPLICABILITY_STATES: ["match", "mismatch", "invalid", "unknown"],
  SEMANTIC_CLOSURE_SCOPES: ["complete", "partial", "unknown"],
  SEMANTIC_CLOSURE_STATUSES: ["complete", "partial", "unknown"],
  SEMANTIC_PRESERVATION_STATUSES: ["preserved", "not_preserved", "unknown"],
  SEMANTIC_CONFLICT_KINDS: ["obligation", "criterion", "receipt", "predicate_result", "dependency"],
  SEMANTIC_REASON_CODES: [
    "bundle_findings", "claim_mismatch", "conflicting_identity", "conflicting_results", "current_facts_absent",
    "dependency_coverage_partial", "dependency_coverage_unknown", "dependency_declared_unmatched",
    "dependency_digest_mismatch", "dependency_duplicate_id", "dependency_invalid_declaration", "dependency_kind_unknown",
    "dependency_scope_partial", "dependency_scope_unknown", "embedded_receipt_claim_mismatch", "input_mismatch",
    "input_missing", "input_unrelated", "inputs_mismatch", "inputs_missing", "integrity_ineligible", "lineage_unknown",
    "manifest_missing", "missing_result", "no_confirmed_binding", "policy_mismatch", "policy_missing",
    "producer_not_trusted", "required_unknown", "result_error", "result_failed", "result_not_applicable", "result_unknown",
    "semantic_support_only", "spec_mismatch", "spec_missing", "subject_mismatch", "subject_missing",
    "support_kind_unknown", "tool_version_mismatch", "tool_version_missing", "trust_ineligible",
  ],
}

const EXPECTED_ROLE_SOURCES = [
  {
    role: "obligation_definition",
    accepted_terms: ["Obligation"],
    label_status: "accepted_equivalent",
    adjacent_terms: [],
    canonical_sources: [
      "docs/glossary.md (Obligation)",
      "src/capabilities/spec/contract.ts",
      "src/capabilities/evidence/implementation-contract.ts",
    ],
  },
  {
    role: "criterion",
    accepted_terms: ["AcceptanceCriterion"],
    label_status: "accepted_distinct",
    adjacent_terms: [],
    canonical_sources: ["docs/glossary.md (AcceptanceCriterion)", "contracts/review/review-packet.schema.json"],
  },
  {
    role: "observation",
    accepted_terms: ["Observation", "Predicate result"],
    label_status: "accepted_equivalent",
    adjacent_terms: [],
    canonical_sources: [
      "docs/glossary.md (Observation)",
      "docs/glossary.md (Predicate result)",
      "contracts/evidence/evidence.schema.json",
    ],
  },
  {
    role: "applicability_decision",
    accepted_terms: [],
    label_status: "unresolved_working_label",
    adjacent_terms: ["Requirement", "Readiness", "SpecReadinessReport"],
    canonical_sources: [
      "docs/analysis/architecture/contract-semantic-refresh.md",
      "src/capabilities/evidence/context/assess.ts",
    ],
  },
  {
    role: "check_execution",
    accepted_terms: [],
    label_status: "unresolved_working_label",
    adjacent_terms: ["Producer", "Predicate result", "Execution identity", "Effect class"],
    canonical_sources: [
      "docs/analysis/architecture/contract-semantic-refresh.md",
      "contracts/evidence/evidence.schema.json",
    ],
  },
  {
    role: "receipt_eligibility",
    accepted_terms: [],
    label_status: "decomposed_unresolved",
    adjacent_terms: ["Evidence eligibility", "Derived grading", "Gate", "Enforcement boundary", "Producer provenance"],
    canonical_sources: [
      "docs/analysis/architecture/contract-semantic-refresh.md",
      "contracts/evidence/README.md",
      "src/capabilities/evidence/eligibility.ts",
    ],
  },
  {
    role: "consumer_authorization",
    accepted_terms: [],
    label_status: "unresolved_working_label",
    adjacent_terms: ["Approval", "Review exception", "Enforcement boundary"],
    canonical_sources: [
      "docs/analysis/architecture/contract-semantic-refresh.md",
      "src/capabilities/evidence/review-gate.ts",
    ],
  },
]

const AUTHORIZATION =
  "none — assessment data only; never approval, current eligibility, an enforced gate allow or consumer authorization"
const BOUNDARY =
  "Assessment only: this projection is read-only semantic/closure data over existing bundle facts; it is never approval, Evidence eligibility, current eligibility, authorization, an enforced gate allow or merge authority. Unresolved role labels are working labels only, not accepted glossary terms; conflicts, unknown scope, invalid or semantic-only support are never promoted."

const TOP_LEVEL_KEYS = [
  "schema", "contract_version", "query_only", "authorization", "enforce_eligible", "boundary",
  "untrusted_data_notice", "role_sources", "source", "obligations", "criteria", "observations",
  "predicate_results", "receipts", "findings", "unknowns", "omissions", "claim_comparisons",
  "conflicts", "closure", "consumer_authorization",
]
const CLOSURE_KEYS = [
  "scope", "status", "reason_codes", "dependencies", "unaffected_preservation",
  "conservative_rerun_required", "enforce_eligible",
]
const OBLIGATION_KEYS = [
  "id", "ref", "kind", "statement_untrusted", "source", "spec", "task", "definition_status",
  "canonical_source", "binding", "predicate", "result", "disposition", "support_kind", "semantic_only", "reason_codes",
]
const CRITERION_KEYS = ["id", "ref", "text_digest", "canonical_source", "definition_status", "reason_codes"]
const OBSERVATION_KEYS = [
  "id", "ref", "canonical_source", "kind", "state", "recorded_digest", "current_digest",
  "source", "recorded_in", "reason_codes",
]
const PREDICATE_RESULT_KEYS = [
  "id", "ref", "predicate", "receipt_ref", "artifact_path", "outcome", "state", "support_kind",
  "semantic_only", "evidence_basis", "lineage_ok", "lineage_detail", "producer", "reason_codes", "canonical_source",
]
const RECEIPT_KEYS = [
  "id", "ref", "bundle_path", "canonical_source", "producer", "evidence_basis", "structural_validity",
  "validation_errors", "results", "provenance_trust", "applicability", "derived_grading",
  "gate_assessment", "evidence_eligibility", "consumer_authorization", "enforce_eligible", "reason_codes",
]
const DEPENDENCY_KEYS = ["id", "kind", "state", "recorded_digest", "current_digest", "source", "reason_codes"]
const CONFLICT_KEYS = ["kind", "id", "ref", "reason_codes"]
const CONSUMER_AUTH_KEYS = ["status", "authorization", "note"]
const SOURCE_KEYS = ["bundle_present", "bundle_id", "subject", "policy", "spec", "applicability"]

const REASON_SET = new Set(EXPECTED_ARRAYS.SEMANTIC_REASON_CODES)

const clone = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)))

function setPath(target, path, value) {
  const parts = path.split(".")
  let cursor = target
  for (let index = 0; index < parts.length - 1; index += 1) cursor = cursor[parts[index]]
  cursor[parts[parts.length - 1]] = value
}

function getPath(target, path) {
  let cursor = target
  for (const part of path.split(".")) cursor = cursor[part]
  return cursor
}

function applyPatches(target, patches) {
  for (const patch of patches ?? []) {
    const op = patch.op ?? "set"
    if (op === "set") setPath(target, patch.path, clone(patch.value))
    else if (op === "delete") {
      const parts = patch.path.split(".")
      let cursor = target
      for (let index = 0; index < parts.length - 1; index += 1) cursor = cursor[parts[index]]
      delete cursor[parts[parts.length - 1]]
    } else if (op === "push") getPath(target, patch.path).push(clone(patch.value))
    else if (op === "clone-push") {
      const copy = clone(getPath(target, patch.from))
      Object.assign(copy, clone(patch.overrides ?? {}))
      getPath(target, patch.path).push(copy)
    } else if (op === "each-set") {
      for (const item of getPath(target, patch.path)) Object.assign(item, clone(patch.value))
    } else if (op === "remove-where") {
      const list = getPath(target, patch.path)
      const kept = list.filter((item) => item[patch.key] !== patch.value)
      list.splice(0, list.length, ...kept)
    } else {
      throw new Error(`unknown fixture patch op ${op}`)
    }
  }
}

function caseFacts(testCase) {
  const facts = clone(FIXTURE.base_facts)
  applyPatches(facts, testCase.facts_patches)
  return facts
}

function caseOptions(testCase) {
  if (testCase.omit_options === true) {
    return { omitted: true, value: undefined }
  }
  if (Object.prototype.hasOwnProperty.call(testCase, "raw_options")) {
    return { omitted: false, value: clone(testCase.raw_options) }
  }
  const options = clone(FIXTURE.base_options)
  applyPatches(options, testCase.options_patches)
  return { omitted: false, value: options }
}

function runCase(testCase) {
  const facts = caseFacts(testCase)
  const options = caseOptions(testCase)
  return options.omitted
    ? semantic.buildSemanticProjection(facts)
    : semantic.buildSemanticProjection(facts, options.value)
}

function matches(actual, expected) {
  if (expected === null || typeof expected !== "object") return Object.is(actual, expected)
  if (Array.isArray(expected)) {
    return (
      Array.isArray(actual) &&
      expected.length === actual.length &&
      expected.every((item, index) => matches(actual[index], item))
    )
  }
  if (typeof actual !== "object" || actual === null || Array.isArray(actual)) return false
  return Object.keys(expected).every(
    (key) => Object.prototype.hasOwnProperty.call(actual, key) && matches(actual[key], expected[key]),
  )
}

function assertSortedUniqueReasons(reasons, label) {
  assert.ok(Array.isArray(reasons), `${label}: reason_codes array`)
  for (const reason of reasons) assert.ok(REASON_SET.has(reason), `${label}: unknown reason ${reason}`)
  assert.deepEqual(reasons, [...new Set(reasons)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)), `${label}: sorted unique`)
}

function assertSorted(list, comparator, label) {
  for (let index = 1; index < list.length; index += 1) {
    assert.ok(comparator(list[index - 1], list[index]) <= 0, `${label}: not sorted at ${index}`)
  }
}

const compareText = (left, right) => (left === right ? 0 : left < right ? -1 : 1)

function deepFreeze(value) {
  if (typeof value !== "object" || value === null) return value
  for (const key of Object.keys(value)) deepFreeze(value[key])
  return Object.freeze(value)
}

function forbiddenAggregateKeys(value, path = "$") {
  const forbidden = new Set(["eligible", "pass", "pass_rate", "score", "verified", "approved", "allow", "green", "decision"])
  if (Array.isArray(value)) {
    value.forEach((item, index) => forbiddenAggregateKeys(item, `${path}[${index}]`))
    return
  }
  if (typeof value !== "object" || value === null) return
  for (const key of Object.keys(value)) {
    assert.equal(forbidden.has(key), false, `forbidden aggregate boolean field ${path}.${key}`)
    forbiddenAggregateKeys(value[key], `${path}.${key}`)
  }
}

test("constants, closed vocabularies, roles, reason codes and runtime exports match the contract", () => {
  assert.equal(semantic.SEMANTIC_PROJECTION_SCHEMA, "peritia/evidence-semantic-projection/1")
  assert.equal(semantic.SEMANTIC_PROJECTION_CONTRACT_VERSION, "1.0.0")
  assert.equal(semantic.SEMANTIC_PROJECTION_AUTHORIZATION, AUTHORIZATION)
  assert.equal(semantic.SEMANTIC_PROJECTION_BOUNDARY, BOUNDARY)
  for (const [name, expected] of Object.entries(EXPECTED_ARRAYS)) {
    const actual = semantic[name]
    assert.ok(Object.isFrozen(actual), `${name} frozen`)
    assert.deepEqual([...actual], expected, `${name} exact`)
  }
  assert.equal(semantic.SEMANTIC_REASON_CODES.length, 42)
  assert.equal(new Set(semantic.SEMANTIC_REASON_CODES).size, 42)
  assert.deepEqual(
    [...semantic.SEMANTIC_REASON_CODES],
    [...semantic.SEMANTIC_REASON_CODES].sort(compareText),
    "reason codes sorted",
  )
  assert.equal(semantic.SEMANTIC_REASON_CODES.includes("manifest_omission"), false)
  assert.equal(semantic.SEMANTIC_REASON_CODES.includes("manifest_unknown"), false)

  assert.ok(Object.isFrozen(semantic.SEMANTIC_ROLE_SOURCES))
  assert.equal(semantic.SEMANTIC_ROLE_SOURCES.length, 7)
  for (const [index, expected] of EXPECTED_ROLE_SOURCES.entries()) {
    const actual = semantic.SEMANTIC_ROLE_SOURCES[index]
    assert.ok(Object.isFrozen(actual), `role ${expected.role} frozen`)
    assert.deepEqual(Object.keys(actual), ["role", "accepted_terms", "label_status", "adjacent_terms", "canonical_sources", "note"])
    assert.equal(actual.role, expected.role)
    assert.deepEqual([...actual.accepted_terms], expected.accepted_terms)
    assert.equal(actual.label_status, expected.label_status)
    assert.deepEqual([...actual.adjacent_terms], expected.adjacent_terms)
    assert.deepEqual([...actual.canonical_sources], expected.canonical_sources)
    assert.equal(typeof actual.note, "string")
    assert.ok(actual.note.length > 0)
    assert.notEqual(actual.role, "fact")
    assert.equal(actual.accepted_terms.includes("fact"), false)
    for (const source of actual.canonical_sources) {
      assert.equal(source.includes("#"), false, `canonical source uses (Term) not anchor: ${source}`)
    }
  }
  const labelStatuses = new Set(semantic.SEMANTIC_ROLE_SOURCES.map((entry) => entry.label_status))
  assert.deepEqual(
    [...labelStatuses].sort(compareText),
    ["accepted_distinct", "accepted_equivalent", "decomposed_unresolved", "unresolved_working_label"],
  )
  assert.deepEqual(Object.keys(semantic).sort(compareText), [
    "SEMANTIC_APPLICABILITY_STATES",
    "SEMANTIC_CLOSURE_SCOPES",
    "SEMANTIC_CLOSURE_STATUSES",
    "SEMANTIC_CONFLICT_KINDS",
    "SEMANTIC_DEPENDENCY_KINDS",
    "SEMANTIC_DEPENDENCY_STATES",
    "SEMANTIC_OBLIGATION_STATES",
    "SEMANTIC_PREDICATE_RESULT_STATES",
    "SEMANTIC_PRESERVATION_STATUSES",
    "SEMANTIC_PROJECTION_AUTHORIZATION",
    "SEMANTIC_PROJECTION_BOUNDARY",
    "SEMANTIC_PROJECTION_CONTRACT_VERSION",
    "SEMANTIC_PROJECTION_SCHEMA",
    "SEMANTIC_REASON_CODES",
    "SEMANTIC_RESULT_OUTCOMES",
    "SEMANTIC_ROLE_SOURCES",
    "SEMANTIC_SUPPORT_KINDS",
    "buildSemanticProjection",
  ])
})

test("pure module source stays effect-free with only capability-local imports", () => {
  const imports = [...MODULE_SOURCE.matchAll(/from "([^"]+)"/g)].map((match) => match[1])
  assert.deepEqual(imports.sort(compareText), ["./bundle.ts", "./context.ts", "./context/primitives.ts", "./review-ready.ts"])
  for (const forbidden of [
    "node:fs", "node:child_process", "node:net", "node:http", "node:https", "node:os", "node:path",
    "fetch(", "Math.random", "Date.now", "new Date(", "process.", "require(", "eval(", "execSync", "spawn",
  ]) {
    assert.equal(MODULE_SOURCE.includes(forbidden), false, `forbidden effect token ${forbidden}`)
  }
})

test("golden fixture healthy projection digest and key order match", () => {
  const healthyCase = FIXTURE.cases.find((entry) => entry.id === "healthy-complete")
  assert.ok(healthyCase)
  const result = runCase(healthyCase)
  assert.deepEqual(Object.keys(result.projection), TOP_LEVEL_KEYS)
  assert.equal(result.projection.schema, semantic.SEMANTIC_PROJECTION_SCHEMA)
  assert.equal(result.projection.contract_version, semantic.SEMANTIC_PROJECTION_CONTRACT_VERSION)
  assert.equal(result.projection.query_only, true)
  assert.equal(result.projection.enforce_eligible, false)
  assert.equal(result.projection.untrusted_data_notice, UNTRUSTED_DATA_NOTICE)
  assert.equal(result.projection.authorization, AUTHORIZATION)
  assert.equal(result.projection.boundary, BOUNDARY)
  assert.deepEqual(result.projection.role_sources, semantic.SEMANTIC_ROLE_SOURCES)
  assert.equal(result.json, stableJson(result.projection))
  assert.equal(result.json, `${JSON.stringify(result.projection, null, 2)}\n`)
  assert.equal(result.json.length, FIXTURE.golden.healthy_json_chars)
  assert.equal(Buffer.byteLength(result.json, "utf8"), FIXTURE.golden.healthy_json_bytes)
  assert.equal(createHash("sha256").update(result.json).digest("hex"), FIXTURE.golden.healthy_json_sha256)
  assert.equal(
    createHash("sha256").update(JSON.stringify(result.projection)).digest("hex"),
    FIXTURE.golden.healthy_projection_object_sha256,
  )
  assert.deepEqual(Object.keys(result.projection.consumer_authorization), CONSUMER_AUTH_KEYS)
  assert.deepEqual(result.projection.consumer_authorization, {
    status: "none",
    authorization: AUTHORIZATION,
    note: "projection never grants approval, current eligibility, enforcement or consumer authorization",
  })
  assert.deepEqual(Object.keys(result.projection.source), SOURCE_KEYS)
  assert.deepEqual(Object.keys(result.projection.closure), CLOSURE_KEYS)
  assert.deepEqual(Object.keys(result.projection.obligations[0]), OBLIGATION_KEYS)
  assert.deepEqual(Object.keys(result.projection.criteria[0]), CRITERION_KEYS)
  assert.deepEqual(Object.keys(result.projection.observations[0]), OBSERVATION_KEYS)
  assert.deepEqual(Object.keys(result.projection.predicate_results[0]), PREDICATE_RESULT_KEYS)
  assert.deepEqual(Object.keys(result.projection.receipts[0]), RECEIPT_KEYS)
  assert.deepEqual(Object.keys(result.projection.closure.dependencies[0]), DEPENDENCY_KEYS)
  assert.deepEqual(Object.keys(result.projection.receipts[0].results[0]), ["id", "result_untrusted", "accepted"])
  assert.deepEqual(Object.keys(result.projection.receipts[0].derived_grading), ["evidence_basis", "lineage_ok", "lineage_detail"])
  assert.deepEqual(Object.keys(result.projection.receipts[0].applicability.states), [
    "subject", "policy", "spec", "inputs", "tool_version",
  ])
  assert.deepEqual(Object.keys(result.projection.unknowns[0]), ["code", "detail", "ref", "source", "classification"])
  assert.deepEqual(Object.keys(result.projection.omissions[0]), ["code", "detail", "scope", "source"])
})

for (const testCase of FIXTURE.cases) {
  test(`fixture case ${testCase.id}: ${testCase.description}`, () => {
    const result = runCase(testCase)
    const projection = result.projection
    const expected = testCase.expected

    assert.equal(result.json, stableJson(projection))
    assert.equal(createHash("sha256").update(result.json).digest("hex"), expected.json_sha256)
    assert.equal(Buffer.byteLength(result.json, "utf8"), expected.json_bytes)
    assert.equal(result.json.length, expected.json_chars)
    assert.deepEqual(Object.keys(projection), TOP_LEVEL_KEYS)
    assert.equal(projection.query_only, true)
    assert.equal(projection.enforce_eligible, false)
    assert.equal(projection.untrusted_data_notice, UNTRUSTED_DATA_NOTICE)
    assert.equal(projection.authorization, AUTHORIZATION)
    assert.equal(projection.boundary, BOUNDARY)
    assert.equal(projection.closure.enforce_eligible, false)
    assert.deepEqual(Object.keys(projection.closure), CLOSURE_KEYS)
    forbiddenAggregateKeys(projection)

    assert.equal(projection.closure.scope, expected.closure.scope)
    assert.equal(projection.closure.status, expected.closure.status)
    assert.equal(projection.closure.unaffected_preservation, expected.closure.unaffected_preservation)
    assert.equal(projection.closure.conservative_rerun_required, expected.closure.conservative_rerun_required)
    if (projection.closure.status === "complete") assert.equal(projection.closure.unaffected_preservation, "preserved")
    else if (projection.closure.status === "partial") assert.equal(projection.closure.unaffected_preservation, "not_preserved")
    else assert.equal(projection.closure.unaffected_preservation, "unknown")
    if (projection.closure.scope === "unknown") {
      assert.equal(projection.closure.status, "unknown")
      assert.equal(projection.closure.unaffected_preservation, "unknown")
      assert.ok(projection.closure.reason_codes.includes("dependency_scope_unknown"))
    }
    if (projection.closure.scope === "partial") {
      assert.ok(projection.closure.reason_codes.includes("dependency_scope_partial"))
    }
    assertSortedUniqueReasons(projection.closure.reason_codes, "closure")
    if (Object.prototype.hasOwnProperty.call(expected, "closure_reason_codes")) {
      assert.deepEqual([...projection.closure.reason_codes], expected.closure_reason_codes)
    }
    for (const code of expected.closure_reason_include ?? []) {
      assert.ok(projection.closure.reason_codes.includes(code), `${testCase.id}: missing closure reason ${code}`)
    }
    for (const code of expected.closure_reason_exclude ?? []) {
      assert.equal(projection.closure.reason_codes.includes(code), false, `${testCase.id}: unexpected closure reason ${code}`)
    }

    for (const [key, count] of [
      ["obligations", expected.obligations_count],
      ["criteria", expected.criteria_count],
      ["observations", expected.observations_count],
      ["predicate_results", expected.predicate_results_count],
      ["receipts", expected.receipts_count],
      ["findings", expected.findings_count],
      ["unknowns", expected.unknowns_count],
      ["omissions", expected.omissions_count],
      ["claim_comparisons", expected.claim_comparisons_count],
      ["conflicts", expected.conflicts_count],
    ]) {
      if (count !== undefined) assert.equal(projection[key].length, count, `${testCase.id}: ${key} count`)
    }
    if (expected.dependencies_count !== undefined) {
      assert.equal(projection.closure.dependencies.length, expected.dependencies_count, `${testCase.id}: dependencies count`)
    }

    for (const partial of expected.obligations_include ?? []) {
      assert.ok(projection.obligations.some((item) => matches(item, partial)), `${testCase.id}: missing obligation ${JSON.stringify(partial)}`)
    }
    for (const partial of expected.predicate_results_include ?? []) {
      assert.ok(projection.predicate_results.some((item) => matches(item, partial)), `${testCase.id}: missing predicate result ${JSON.stringify(partial)}`)
    }
    for (const predicate of expected.predicate_results_absent_predicates ?? []) {
      assert.equal(projection.predicate_results.some((item) => item.predicate === predicate), false, `${testCase.id}: unexpected predicate ${predicate}`)
    }
    for (const partial of expected.receipts_include ?? []) {
      const receipt = projection.receipts.find((item) => matches(item, partial))
      assert.ok(receipt, `${testCase.id}: missing receipt ${JSON.stringify(partial)}`)
      if (partial.structural_validity === "invalid") {
        assert.ok(receipt.results.every((entry) => entry.accepted === false), `${testCase.id}: invalid receipt accepted result`)
      }
      if (partial.structural_validity === "valid") {
        assert.ok(receipt.results.every((entry) => entry.accepted === true), `${testCase.id}: valid receipt rejected result`)
      }
    }
    for (const partial of expected.dependencies_include ?? []) {
      assert.ok(
        projection.closure.dependencies.some((item) => matches(item, partial)),
        `${testCase.id}: missing dependency ${JSON.stringify(partial)}`,
      )
    }
    for (const partial of expected.conflicts_include ?? []) {
      assert.ok(projection.conflicts.some((item) => matches(item, partial)), `${testCase.id}: missing conflict ${JSON.stringify(partial)}`)
    }
    for (const id of expected.conflicts_absent_ids ?? []) {
      assert.equal(projection.conflicts.some((item) => item.id === id), false, `${testCase.id}: unexpected conflict id ${id}`)
    }
    for (const partial of expected.unknowns_include ?? []) {
      assert.ok(projection.unknowns.some((item) => matches(item, partial)), `${testCase.id}: missing unknown ${JSON.stringify(partial)}`)
    }
    for (const partial of expected.findings_include ?? []) {
      assert.ok(projection.findings.some((item) => matches(item, partial)), `${testCase.id}: missing finding ${JSON.stringify(partial)}`)
    }
    if (expected.source) {
      const source = projection.source
      const values = {
        bundle_present: source.bundle_present,
        bundle_id: source.bundle_id,
        subject_state: source.subject.state,
        policy_state: source.policy.state,
        spec_state: source.spec.state,
        applicability_status: source.applicability.status,
        current_supplied: source.subject.current_supplied,
      }
      for (const [key, value] of Object.entries(expected.source)) {
        if (key === "current_supplied") {
          assert.equal(source.subject.current_supplied, value, `${testCase.id}: source subject current_supplied`)
          assert.equal(source.applicability.current_supplied, value, `${testCase.id}: source applicability current_supplied`)
        } else {
          assert.equal(values[key], value, `${testCase.id}: source ${key}`)
        }
      }
    }

    for (const obligation of projection.obligations) {
      assert.deepEqual(Object.keys(obligation), OBLIGATION_KEYS)
      assertSortedUniqueReasons(obligation.reason_codes, `obligation ${obligation.id}`)
    }
    for (const criterion of projection.criteria) {
      assert.deepEqual(Object.keys(criterion), CRITERION_KEYS)
      assertSortedUniqueReasons(criterion.reason_codes, `criterion ${criterion.id}`)
    }
    for (const observation of projection.observations) {
      assert.deepEqual(Object.keys(observation), OBSERVATION_KEYS)
      assertSortedUniqueReasons(observation.reason_codes, `observation ${observation.id}`)
      assert.equal(observation.canonical_source, "Observation")
      assert.equal(observation.id, `input:${observation.ref.replace(/^observation:/, "")}`)
    }
    for (const predicateResult of projection.predicate_results) {
      assert.deepEqual(Object.keys(predicateResult), PREDICATE_RESULT_KEYS)
      assertSortedUniqueReasons(predicateResult.reason_codes, `predicate result ${predicateResult.id}`)
      assert.equal(predicateResult.canonical_source, "Predicate result")
      assert.match(predicateResult.id, /^predicate-result:.+#[^#]+$/)
      assert.match(predicateResult.receipt_ref, /^receipt:/)
      assert.match(predicateResult.ref, /^predicate:/)
    }
    for (const receipt of projection.receipts) {
      assert.deepEqual(Object.keys(receipt), RECEIPT_KEYS)
      assertSortedUniqueReasons(receipt.reason_codes, `receipt ${receipt.id}`)
      assert.equal(receipt.canonical_source, "Evidence receipt")
      assert.equal(receipt.id, receipt.ref)
      assert.equal(receipt.gate_assessment, "not_projected")
      assert.equal(receipt.evidence_eligibility, "not_supplied")
      assert.equal(receipt.consumer_authorization, "none")
      assert.equal(receipt.enforce_eligible, false)
    }
    for (const node of projection.closure.dependencies) {
      assert.deepEqual(Object.keys(node), DEPENDENCY_KEYS)
      assertSortedUniqueReasons(node.reason_codes, `dependency ${node.id}`)
    }
    for (const conflict of projection.conflicts) {
      assert.deepEqual(Object.keys(conflict), CONFLICT_KEYS)
      assertSortedUniqueReasons(conflict.reason_codes, `conflict ${conflict.id}`)
    }
    assertSorted(projection.obligations, (left, right) => compareText(left.id, right.id), `${testCase.id}: obligations`)
    assertSorted(projection.criteria, (left, right) => compareText(left.id, right.id) || compareText(left.text_digest, right.text_digest), `${testCase.id}: criteria`)
    assertSorted(projection.observations, (left, right) => compareText(left.id, right.id), `${testCase.id}: observations`)
    assertSorted(projection.predicate_results, (left, right) => compareText(left.id, right.id) || compareText(left.ref, right.ref) || compareText(left.outcome, right.outcome), `${testCase.id}: predicate results`)
    assertSorted(projection.receipts, (left, right) => compareText(left.id, right.id) || compareText(left.bundle_path, right.bundle_path), `${testCase.id}: receipts`)
    assertSorted(projection.conflicts, (left, right) => compareText(left.kind, right.kind) || compareText(left.id, right.id) || compareText(left.ref ?? "", right.ref ?? ""), `${testCase.id}: conflicts`)
    assertSorted(projection.closure.dependencies, (left, right) => compareText(left.id, right.id) || compareText(left.kind, right.kind), `${testCase.id}: dependencies`)
    assertSorted(projection.findings, (left, right) => compareText(left.code, right.code) || compareText(left.path ?? "", right.path ?? ""), `${testCase.id}: findings`)
    assertSorted(projection.unknowns, (left, right) => compareText(left.code, right.code) || compareText(left.ref ?? "", right.ref ?? ""), `${testCase.id}: unknowns`)
    assertSorted(projection.omissions, (left, right) => compareText(left.code, right.code) || compareText(left.scope, right.scope), `${testCase.id}: omissions`)
    assertSorted(projection.claim_comparisons, (left, right) => compareText(left.receipt_id, right.receipt_id) || left.claim_index - right.claim_index, `${testCase.id}: claim comparisons`)
  })
}

test("determinism across input array permutations, deep freeze and no input mutation", () => {
  const facts = clone(FIXTURE.base_facts)
  const options = clone(FIXTURE.base_options)
  const expected = semantic.buildSemanticProjection(clone(facts), clone(options))

  const permutedFacts = clone(FIXTURE.base_facts)
  permutedFacts.receipts.reverse()
  permutedFacts.current.obligations.reverse()
  permutedFacts.current.bindings.reverse()
  permutedFacts.current.inputs.reverse()
  permutedFacts.current.input_comparison.reverse()
  permutedFacts.current.recorded_inputs.reverse()
  permutedFacts.packet.criteria.reverse()
  permutedFacts.packet.checks.reverse()
  permutedFacts.manifest.omissions.reverse()
  permutedFacts.manifest.unknowns.reverse()
  permutedFacts.manifest.original_provenance.original_producers.reverse()
  permutedFacts.manifest.spec.scope.reverse()
  const permutedOptions = {
    support: Object.fromEntries(Object.entries(FIXTURE.base_options.support).reverse()),
    dependencies: [...FIXTURE.base_options.dependencies].reverse(),
    dependency_scope: FIXTURE.base_options.dependency_scope,
  }
  const permuted = semantic.buildSemanticProjection(permutedFacts, permutedOptions)
  assert.equal(permuted.json, expected.json)

  const beforeFacts = JSON.stringify(facts)
  const beforeOptions = JSON.stringify(options)
  deepFreeze(facts)
  deepFreeze(options)
  const frozen = semantic.buildSemanticProjection(facts, options)
  assert.equal(frozen.json, expected.json)
  assert.equal(JSON.stringify(facts), beforeFacts)
  assert.equal(JSON.stringify(options), beforeOptions)

  const repeated = semantic.buildSemanticProjection(clone(facts), clone(options))
  assert.equal(repeated.json, expected.json)

  // Duplicate receipts share id and artifact path while differing in projected
  // tie fields (producer, evidence basis, lineage, validation errors, results);
  // duplicate predicate results share id/ref/outcome/state/receipt/artifact/
  // support/reason fields while differing in evidence basis, lineage and
  // producer. Every permutation must serialize to identical stable JSON.
  const duplicateBase = clone(FIXTURE.base_facts)
  const firstReceipt = clone(duplicateBase.receipts[0])
  const variantReceipt = clone(duplicateBase.receipts[0])
  variantReceipt.producer = { name: "checker-variant", version: "3.0.0" }
  variantReceipt.evidence_basis = "replay"
  variantReceipt.lineage = { ok: false, detail: "variant lineage detail" }
  variantReceipt.validation_errors = ["variant_validation_warning"]
  variantReceipt.results = [
    { id: "lint", result: "pass" },
    { id: "unit-tests", result: "pass" },
    { id: "extra-check", result: "pass" },
  ]
  duplicateBase.receipts = [firstReceipt, variantReceipt, ...duplicateBase.receipts.slice(1)]
  duplicateBase.current.trusted_producers = [
    ...duplicateBase.current.trusted_producers,
    "checker-variant@3.0.0",
  ]
  const duplicateOptions = clone(FIXTURE.base_options)
  duplicateOptions.support = { ...FIXTURE.base_options.support, "extra-check": "deterministic" }
  const receiptOrders = [
    [0, 1, 2],
    [2, 1, 0],
    [1, 2, 0],
    [0, 2, 1],
  ].map((indices) => indices.map((index) => clone(duplicateBase.receipts[index])))
  const duplicateResults = receiptOrders.map((receiptOrder) => {
    const factsForOrder = clone(duplicateBase)
    factsForOrder.receipts = receiptOrder
    return semantic.buildSemanticProjection(factsForOrder, clone(duplicateOptions))
  })
  for (const result of duplicateResults.slice(1)) {
    assert.equal(result.json, duplicateResults[0].json)
  }
  const duplicateProjection = duplicateResults[0].projection
  assert.equal(duplicateProjection.closure.status, "partial")
  assert.ok(
    duplicateProjection.conflicts.some(
      (entry) =>
        entry.kind === "receipt" &&
        entry.id === "receipt-main-001" &&
        entry.reason_codes.includes("conflicting_identity"),
    ),
  )
  const mainReceipts = duplicateProjection.receipts.filter(
    (entry) => entry.id === "receipt:receipt-main-001",
  )
  assert.equal(mainReceipts.length, 2)
  assert.ok(
    mainReceipts.some(
      (entry) =>
        entry.producer === "checker@2.0.0" &&
        entry.evidence_basis === "execution" &&
        entry.validation_errors.length === 0 &&
        entry.results.length === 2 &&
        entry.derived_grading.lineage_ok === true &&
        entry.derived_grading.lineage_detail === "lineage complete",
    ),
  )
  assert.ok(
    mainReceipts.some(
      (entry) =>
        entry.producer === "checker-variant@3.0.0" &&
        entry.evidence_basis === "replay" &&
        entry.validation_errors.join("|") === "variant_validation_warning" &&
        entry.results.length === 3 &&
        entry.derived_grading.lineage_ok === false &&
        entry.derived_grading.lineage_detail === "variant lineage detail",
    ),
  )
  const lintTies = duplicateProjection.predicate_results.filter(
    (entry) =>
      entry.id === "predicate-result:receipt-main-001#lint" &&
      entry.receipt_ref === "receipt:receipt-main-001",
  )
  assert.equal(lintTies.length, 2)
  assert.ok(
    lintTies.every(
      (entry) =>
        entry.outcome === "pass" &&
        entry.state === "observed" &&
        entry.support_kind === "deterministic" &&
        entry.reason_codes.length === 0 &&
        entry.semantic_only === false,
    ),
  )
  assert.ok(
    lintTies.some(
      (entry) =>
        entry.producer === "checker@2.0.0" &&
        entry.evidence_basis === "execution" &&
        entry.lineage_ok === true &&
        entry.lineage_detail === "lineage complete",
    ),
  )
  assert.ok(
    lintTies.some(
      (entry) =>
        entry.producer === "checker-variant@3.0.0" &&
        entry.evidence_basis === "replay" &&
        entry.lineage_ok === false &&
        entry.lineage_detail === "variant lineage detail",
    ),
  )
})

test("applicability supplied_fields preserve exact sanitized order and duplicates", () => {
  const facts = clone(FIXTURE.base_facts)
  facts.current.applicability.supplied_fields = ["inputs", "subject", "inputs", "policy_digest"]
  const result = semantic.buildSemanticProjection(facts, clone(FIXTURE.base_options))
  assert.deepEqual(
    [...result.projection.source.applicability.supplied_fields],
    ["inputs", "subject", "inputs", "policy_digest"],
  )
  for (const receipt of result.projection.receipts) {
    assert.deepEqual(
      [...receipt.applicability.supplied_fields],
      ["inputs", "subject", "inputs", "policy_digest"],
    )
  }
  facts.current.applicability.supplied_fields = ["subject", "/Users/private/item", "subject"]
  const sanitized = semantic.buildSemanticProjection(facts, clone(FIXTURE.base_options))
  assert.deepEqual(
    [...sanitized.projection.source.applicability.supplied_fields],
    ["subject", "[redacted-path]", "subject"],
  )
})

test("unrecognized supplied predicate result maps to unknown outcome and state with result_unknown", () => {
  const facts = clone(FIXTURE.base_facts)
  facts.receipts[0].results[0].result = "unrecognized-value"
  const result = semantic.buildSemanticProjection(facts, clone(FIXTURE.base_options))
  const predicateResult = result.projection.predicate_results.find(
    (entry) => entry.id === "predicate-result:receipt-main-001#lint",
  )
  assert.ok(predicateResult)
  assert.equal(predicateResult.outcome, "unknown")
  assert.equal(predicateResult.state, "unknown")
  assert.deepEqual([...predicateResult.reason_codes], ["result_unknown"])
  assert.equal(predicateResult.support_kind, "deterministic")
  assert.equal(predicateResult.semantic_only, false)
  const obligation = result.projection.obligations.find((entry) => entry.id === "OB-1")
  assert.ok(obligation)
  assert.equal(obligation.disposition, "unknown")
  assert.equal(obligation.result, "unknown")
  assert.deepEqual([...obligation.reason_codes], ["result_unknown"])
  assert.equal(obligation.semantic_only, false)
  assert.equal(result.projection.closure.conservative_rerun_required, true)
})

test("sanitization redacts paths, active URIs, secrets and dangerous keys", () => {
  const sanitizeCase = FIXTURE.cases.find((entry) => entry.id === "sanitization-untrusted-text")
  assert.ok(sanitizeCase)
  const sanitized = runCase(sanitizeCase)
  for (const forbidden of [
    "javascript:", "data:text", "sk-live-", "sk-abcdef", "/Users/private", "/home/alice", "<script>",
  ]) {
    assert.equal(sanitized.json.includes(forbidden), false, `sanitized output leaked ${forbidden}`)
  }
  for (const marker of ["[redacted-path]", "[redacted-uri]", "[redacted-secret]"]) {
    assert.ok(sanitized.json.includes(marker), `sanitized output missing ${marker}`)
  }
  assert.ok(sanitized.projection.obligations[0].statement_untrusted.includes("‹script›"))
  assert.ok(sanitized.projection.unknowns[0].detail.includes("‹") || sanitized.projection.unknowns[0].detail.includes("[redacted-uri]"))
  assert.ok(sanitized.projection.obligations[0].statement_untrusted.length <= 400)

  const dangerousSupport = JSON.parse(
    '{"lint":"deterministic","unit-tests":"deterministic","typecheck":"deterministic","__proto__":"semantic","constructor":"semantic","prototype":"semantic"}',
  )
  const options = clone(FIXTURE.base_options)
  options.support = dangerousSupport
  const facts = clone(FIXTURE.base_facts)
  const result = semantic.buildSemanticProjection(facts, options)
  assert.equal(result.projection.closure.status, "complete")
  assert.equal(result.projection.closure.unaffected_preservation, "preserved")
  assert.equal(result.json.includes("__proto__"), false)
  assert.equal(result.json.includes('"constructor"'), false)
  assert.equal(result.json.includes('"prototype"'), false)
  const parsed = JSON.parse(result.json)
  assert.equal(Object.prototype.hasOwnProperty.call(parsed, "__proto__"), false)
  const lintResult = result.projection.predicate_results.find((entry) => entry.predicate === "lint")
  assert.equal(lintResult.support_kind, "deterministic")
})

test("malformed untyped JS options normalize fail-closed without throws or synthetic conflicts", () => {
  const facts = clone(FIXTURE.base_facts)
  const malformed = [
    null,
    [],
    "options",
    42,
    true,
    { dependency_scope: null, dependencies: null, support: null },
    { dependency_scope: ["complete"], dependencies: {}, support: [] },
    { dependency_scope: "not-a-scope", dependencies: [null, 5, "x"], support: "not-an-object" },
  ]
  for (const raw of malformed) {
    const result = semantic.buildSemanticProjection(facts, raw)
    assert.ok(["unknown", "partial", "complete"].includes(result.projection.closure.status))
    assert.equal(result.projection.closure.enforce_eligible, false)
    if (raw === null || Array.isArray(raw) || typeof raw !== "object") {
      assert.equal(result.projection.closure.scope, "unknown")
      assert.equal(result.projection.closure.status, "unknown")
      assert.equal(result.projection.closure.unaffected_preservation, "unknown")
      assert.equal(result.projection.conflicts.length, 0)
    }
    if (
      raw &&
      typeof raw === "object" &&
      !Array.isArray(raw) &&
      !(Array.isArray(raw.dependencies) && raw.dependencies.some((item) => typeof item === "object" ? item === null : true))
    ) {
      assert.equal(
        result.projection.conflicts.some((entry) => entry.id === "dependency:invalid"),
        false,
        "container shape never creates invalid declaration conflict",
      )
    }
    if (raw && typeof raw === "object" && raw.dependency_scope === "not-a-scope") {
      assert.equal(result.projection.closure.scope, "unknown")
      const invalidConflict = result.projection.conflicts.find((entry) => entry.id === "dependency:invalid")
      assert.ok(invalidConflict)
      assert.ok(invalidConflict.reason_codes.includes("dependency_invalid_declaration"))
      assert.ok(invalidConflict.ref === null)
    }
  }
  const supportBad = semantic.buildSemanticProjection(facts, {
    dependency_scope: "complete",
    dependencies: clone(FIXTURE.base_options.dependencies),
    support: { lint: "semanticx", "unit-tests": 7, typecheck: null },
  })
  for (const entry of supportBad.projection.predicate_results) {
    assert.equal(entry.support_kind, "unknown")
    assert.ok(entry.reason_codes.includes("support_kind_unknown"))
  }
})

test("regression: monotonic blocking never returns to complete", () => {
  const blockers = [
    {
      label: "required unknown",
      facts_patches: [{ path: "manifest.unknowns", op: "push", value: { code: "required", detail: "required predicate", ref: "lint" } }],
      options_patches: [],
    },
    {
      label: "bundle finding",
      facts_patches: [{ path: "findings", op: "push", value: { code: "finding", message: "finding", path: "artifacts/packet.json" } }],
      options_patches: [],
    },
    {
      label: "claim comparison",
      facts_patches: [{
        path: "claim_comparisons", op: "push",
        value: { receipt_id: "receipt-main-001", claim_index: 0, artifact_path: "receipts/receipt-main-001.json", artifact_status: "valid", status: "mismatch", mismatched_fields: ["results"] },
      }],
      options_patches: [],
    },
    {
      label: "invalid receipt",
      facts_patches: [{ path: "receipts.0.status", value: "invalid" }],
      options_patches: [],
    },
    {
      label: "stale subject",
      facts_patches: [{ path: "current.applicability.states.subject", value: "mismatch" }],
      options_patches: [],
    },
    {
      label: "unmatched declaration",
      facts_patches: [],
      options_patches: [{ path: "dependencies", op: "push", value: { id: "dep-extra", kind: "source", ref: "src/extra.ts", digest: null } }],
    },
    {
      label: "scope partial",
      facts_patches: [],
      options_patches: [{ path: "dependency_scope", value: "partial" }],
    },
    {
      label: "scope unknown",
      facts_patches: [],
      options_patches: [{ path: "dependency_scope", value: "unknown" }],
    },
  ]
  const facts = clone(FIXTURE.base_facts)
  const options = clone(FIXTURE.base_options)
  const baseline = semantic.buildSemanticProjection(clone(facts), clone(options))
  assert.equal(baseline.projection.closure.status, "complete")
  let sawBlocked = false
  for (const blocker of blockers) {
    applyPatches(facts, blocker.facts_patches)
    applyPatches(options, blocker.options_patches)
    const result = semantic.buildSemanticProjection(clone(facts), clone(options))
    const status = result.projection.closure.status
    assert.notEqual(status, "complete", `${blocker.label}: unexpectedly complete`)
    assert.notEqual(result.projection.closure.unaffected_preservation, "preserved", `${blocker.label}: unexpectedly preserved`)
    assert.ok(status === "partial" || status === "unknown")
    sawBlocked = true
  }
  assert.equal(sawBlocked, true)
})

test("regression: unrelated green check result does not satisfy an obligation", () => {
  const facts = clone(FIXTURE.base_facts)
  facts.receipts[0].results = [{ id: "unrelated-check", result: "pass" }]
  const result = semantic.buildSemanticProjection(facts, clone(FIXTURE.base_options))
  const obligation = result.projection.obligations.find((entry) => entry.id === "OB-1")
  assert.ok(obligation)
  assert.equal(obligation.disposition, "missing")
  assert.equal(obligation.result, "missing")
  assert.equal(obligation.disposition === "recorded-pass", false)
  assert.ok(result.projection.predicate_results.some((entry) => entry.predicate === "unrelated-check" && entry.outcome === "pass"))
  assert.equal(result.projection.closure.conservative_rerun_required, true)
})

test("regression: invalidated and relabeled receipts stay non-eligible", () => {
  for (const id of ["obligation-ineligible-invalid-receipt", "invalid-receipt-relabel-evidence-basis"]) {
    const testCase = FIXTURE.cases.find((entry) => entry.id === id)
    assert.ok(testCase)
    const result = runCase(testCase)
    const receipt = result.projection.receipts.find((entry) => entry.id === "receipt:receipt-main-001")
    assert.ok(receipt)
    assert.equal(receipt.structural_validity, "invalid")
    assert.ok(receipt.results.every((entry) => entry.accepted === false))
    assert.ok(receipt.reason_codes.includes("integrity_ineligible"))
    assert.equal(result.projection.predicate_results.some((entry) => entry.receipt_ref === "receipt:receipt-main-001"), false)
    assert.ok(result.projection.obligations.every((entry) => entry.disposition !== "recorded-pass"))
    assert.notEqual(result.projection.closure.status, "complete")
    assert.equal(result.projection.closure.conservative_rerun_required, true)
    assert.equal(result.projection.closure.enforce_eligible, false)
    assert.equal(result.projection.consumer_authorization.status, "none")
    forbiddenAggregateKeys(result.projection)
  }
})

test("regression: unknown scope is always conservative and never preserved or complete", () => {
  const facts = clone(FIXTURE.base_facts)
  for (const options of [
    undefined,
    {},
    { dependency_scope: null, dependencies: clone(FIXTURE.base_options.dependencies), support: clone(FIXTURE.base_options.support) },
    { dependency_scope: "unknown", dependencies: clone(FIXTURE.base_options.dependencies), support: clone(FIXTURE.base_options.support) },
    { dependency_scope: "invalid-scope", dependencies: clone(FIXTURE.base_options.dependencies), support: clone(FIXTURE.base_options.support) },
  ]) {
    const result = options === undefined
      ? semantic.buildSemanticProjection(facts)
      : semantic.buildSemanticProjection(facts, options)
    assert.equal(result.projection.closure.scope, "unknown")
    assert.equal(result.projection.closure.status, "unknown")
    assert.equal(result.projection.closure.unaffected_preservation, "unknown")
    assert.equal(result.projection.closure.conservative_rerun_required, true)
    assert.ok(result.projection.closure.reason_codes.includes("dependency_scope_unknown"))
    assert.equal(result.projection.closure.unaffected_preservation === "preserved", false)
  }
})
