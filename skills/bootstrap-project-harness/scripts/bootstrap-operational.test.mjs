import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

import {
  KNOWLEDGE_TRIGGERS,
  OPERATIONAL_PRODUCER,
  OPERATIONAL_SCHEMA_VERSION,
  TEST_OUTCOMES,
  TEST_PROVIDERS,
  checkArchitectureFitness,
  checkInvariant,
  evaluateAdvisoryMetrics,
  evaluateKnowledgeSignals,
  evaluateTestRun,
} from "./bootstrap-operational.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const FIXTURE_FILE = join(HERE, "fixtures", "operational-baseline.json")
const fixtureDoc = JSON.parse(readFileSync(FIXTURE_FILE, "utf8"))
const runById = new Map(fixtureDoc.test_runs.map((run) => [run.id, run]))

function runNodeFixture(files) {
  const dir = mkdtempSync(join(tmpdir(), "bootstrap-operational-"))
  try {
    for (const [rel, content] of Object.entries(files)) {
      const path = join(dir, rel)
      mkdirSync(dirname(path), { recursive: true })
      writeFileSync(path, content)
    }
    const env = { ...process.env }
    delete env.NODE_TEST_CONTEXT
    const result = spawnSync(process.execPath, ["--test"], { cwd: dir, encoding: "utf8", timeout: 120000, env })
    return {
      provider: "node:test",
      command: "node --test",
      exitCode: result.status,
      stdout: result.stdout ?? "",
      stderr: result.stderr ?? "",
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

test("frozen runner observations distinguish pass, fail, no-tests, collection errors, timeout, invalid and unknown", () => {
  assert.equal(fixtureDoc.schema_version, "1.0.0")
  assert.deepEqual(TEST_PROVIDERS, ["node:test", "pytest"])
  assert.deepEqual(TEST_OUTCOMES, ["passed", "failed", "no_tests", "collection_error", "timeout", "invalid", "unknown"])
  const outcomes = {
    "node-pass": "passed",
    "node-fail": "failed",
    "node-no-tests": "no_tests",
    "node-import-error": "collection_error",
    "node-skipped-only": "no_tests",
    "node-timeout": "timeout",
    "node-unknown": "unknown",
    "pytest-pass": "passed",
    "pytest-fail": "failed",
    "pytest-no-tests": "no_tests",
    "pytest-collection-error": "collection_error",
    "pytest-invalid": "invalid",
    "pytest-unknown": "unknown",
  }
  for (const [id, outcome] of Object.entries(outcomes)) {
    const source = runById.get(id)
    const observation = evaluateTestRun({
      provider: source.provider,
      command: source.command,
      exitCode: source.exit_code,
      stdout: source.stdout,
      stderr: source.stderr,
      timeout: source.timeout ?? false,
    })
    assert.equal(observation.outcome, outcome, id)
    assert.equal(observation.passed, outcome === "passed", id)
    assert.equal(observation.schema_version, OPERATIONAL_SCHEMA_VERSION)
    assert.deepEqual(observation.producer, OPERATIONAL_PRODUCER)
    assert.equal(observation.behavioral_completeness, "unknown")
    assert.equal(observation.tdd_signature, "not_evaluated")
    if (outcome !== "passed") assert.equal(observation.passed, false, id)
  }
  assert.deepEqual(evaluateTestRun({ ...runById.get("node-fail"), exitCode: runById.get("node-fail").exit_code, stdout: runById.get("node-fail").stdout }).counts, {
    tests: 1,
    passed: 0,
    failed: 1,
    skipped: 0,
    cancelled: 0,
    errors: null,
  })
  assert.deepEqual(evaluateTestRun({ provider: "pytest", command: "pytest", exitCode: 0, stdout: runById.get("pytest-fail").stdout, stderr: "" }).counts, {
    tests: 2,
    passed: 1,
    failed: 1,
    skipped: 0,
    cancelled: null,
    errors: 0,
  })
  assert.equal(evaluateTestRun({ provider: "node:test", command: "node --test", exitCode: 0, stdout: runById.get("node-no-tests").stdout, stderr: "", timeout: true }).outcome, "timeout")
  assert.throws(() => evaluateTestRun({ provider: "jest", command: "jest", exitCode: 0, stdout: "", stderr: "" }), /unknown test runner provider/)
  assert.throws(() => evaluateTestRun({ provider: "node:test", command: "", exitCode: 0 }), /command must be a non-empty string/)
  assert.throws(() => evaluateTestRun({ provider: "node:test", command: "node --test", exitCode: "0" }), /exitCode must be an integer/)
  assert.throws(() => evaluateTestRun({ provider: "node:test", command: "node --test", exitCode: 0, stdout: 1 }), /stdout\/stderr must be strings/)
  assert.throws(() => evaluateTestRun({ provider: "node:test", command: "node --test", exitCode: 0, timeout: "no" }), /timeout must be a boolean/)
  assert.throws(() => evaluateTestRun(null), /observed test-run object/)
})

test("isolated node:test fixtures produce real pass/fail/no-test/import-error observations", () => {
  const passing = evaluateTestRun(
    runNodeFixture({
      "tests/a.test.mjs":
        "import { test } from 'node:test'\nimport assert from 'node:assert/strict'\ntest('ok', () => assert.equal(1, 1))\n",
    }),
  )
  assert.equal(passing.outcome, "passed")
  assert.equal(passing.counts.tests, 1)
  assert.equal(passing.counts.passed, 1)
  assert.equal(passing.behavioral_completeness, "unknown")

  const failing = evaluateTestRun(
    runNodeFixture({
      "tests/a.test.mjs":
        "import { test } from 'node:test'\nimport assert from 'node:assert/strict'\ntest('bad', () => assert.equal(1, 2))\n",
    }),
  )
  assert.equal(failing.outcome, "failed")
  assert.equal(failing.passed, false)
  assert.equal(failing.counts.failed, 1)

  const noTests = evaluateTestRun(runNodeFixture({ "README.md": "# no tests here\n" }))
  assert.equal(noTests.outcome, "no_tests")
  assert.equal(noTests.passed, false)
  assert.equal(noTests.counts.tests, 0)

  const importError = evaluateTestRun(
    runNodeFixture({
      "tests/a.test.mjs":
        "import { test } from 'node:test'\nimport { nope } from '../missing.mjs'\ntest('x', () => { void nope; })\n",
    }),
  )
  assert.equal(importError.outcome, "collection_error")
  assert.equal(importError.passed, false)
})

test("knowledge signals map to optional non-mandatory triggers and ignore one-off identifiers", () => {
  assert.deepEqual(Object.keys(KNOWLEDGE_TRIGGERS), [
    "TRIGGER-DOMAIN-LANGUAGE",
    "TRIGGER-ACCEPTED-INVARIANT",
    "TRIGGER-CONSEQUENTIAL-ADR",
    "TRIGGER-ARCHITECTURE-FITNESS",
  ])
  const resultA = evaluateKnowledgeSignals(fixtureDoc.knowledge_signals)
  const resultB = evaluateKnowledgeSignals(fixtureDoc.knowledge_signals)
  assert.deepEqual(resultA, resultB)
  assert.equal(resultA.schema_version, OPERATIONAL_SCHEMA_VERSION)
  assert.deepEqual(resultA.producer, OPERATIONAL_PRODUCER)
  assert.deepEqual(
    resultA.triggers.map((trigger) => trigger.id),
    ["TRIGGER-DOMAIN-LANGUAGE", "TRIGGER-ACCEPTED-INVARIANT", "TRIGGER-CONSEQUENTIAL-ADR", "TRIGGER-ARCHITECTURE-FITNESS"],
  )
  for (const trigger of resultA.triggers) {
    assert.equal(trigger.mandatory, false)
    assert.ok(Array.isArray(trigger.suggested_skills) && trigger.suggested_skills.length > 0)
    assert.ok(trigger.owner_hint.length > 0)
    assert.ok(trigger.reason.length > 0)
  }
  assert.equal(evaluateKnowledgeSignals([]).triggers.length, 0)
  assert.equal(evaluateKnowledgeSignals([{ kind: "one-off-identifier" }]).triggers.length, 0)
  assert.deepEqual(
    evaluateKnowledgeSignals([
      { kind: "term-renamed" },
      { kind: "term-multiple-spellings" },
      { kind: "term-renamed" },
    ]).triggers.map((trigger) => trigger.id),
    ["TRIGGER-DOMAIN-LANGUAGE"],
  )
  assert.throws(() => evaluateKnowledgeSignals("x"), /knowledge signals must be an array/)
  assert.throws(() => evaluateKnowledgeSignals([{ kind: "invented-kind" }]), /unknown knowledge signal kind/)
})

test("explicit architecture fitness rule flags only forbidden edges with its source", () => {
  const { rule, allowed_edges: allowed, forbidden_edges: forbidden } = fixtureDoc.fitness
  const allowedResult = checkArchitectureFitness({ rule, edges: allowed })
  assert.equal(allowedResult.rule_id, "domain-no-ui")
  assert.equal(allowedResult.source, rule.source)
  assert.equal(allowedResult.checked_edges, 2)
  assert.deepEqual(allowedResult.violations, [])
  assert.equal(allowedResult.satisfied, true)
  assert.equal(allowedResult.blocking, false)

  const forbiddenResult = checkArchitectureFitness({ rule, edges: [...allowed, ...forbidden] })
  assert.equal(forbiddenResult.checked_edges, 3)
  assert.equal(forbiddenResult.satisfied, false)
  assert.equal(forbiddenResult.blocking, true)
  assert.deepEqual(forbiddenResult.violations, [
    {
      from: "src/domain/order.js",
      to: "src/ui/page.js",
      rule_id: "domain-no-ui",
      reason: rule.reason,
      source: rule.source,
    },
  ])
  assert.throws(() => checkArchitectureFitness({ rule: { ...rule, source: "" }, edges: [] }), /non-empty source/)
  assert.throws(() => checkArchitectureFitness({ rule, edges: "x" }), /edges must be an array/)
  assert.throws(() => checkArchitectureFitness({ rule, edges: [{ from: "../escape.js", to: "x" }] }), /stay relative/)
})

test("explicit invariant catches known violations and nonboolean results fail closed", () => {
  const inv = fixtureDoc.invariant
  const holds = (record) => typeof record?.amount === "number" && record.amount >= 0
  const violated = checkInvariant({ ...inv, holds })
  assert.equal(violated.invariant_id, "INV-NONNEGATIVE-AMOUNT")
  assert.equal(violated.checked, 3)
  assert.deepEqual(violated.violated_indices, [1])
  assert.equal(violated.satisfied, false)
  assert.equal(violated.blocking, true)
  const valid = checkInvariant({ ...inv, records: [{ amount: 10 }, { amount: 0 }], holds })
  assert.deepEqual(valid.violated_indices, [])
  assert.equal(valid.satisfied, true)
  const nonBoolean = checkInvariant({ ...inv, records: [{ amount: 1 }], holds: () => "truthy" })
  assert.deepEqual(nonBoolean.violated_indices, [0])
  assert.equal(nonBoolean.satisfied, false)
  assert.throws(() => checkInvariant({ ...inv, holds: true }), /boolean predicate function/)
  assert.throws(() => checkInvariant({ ...inv, records: "x", holds }), /records must be an array/)
})

test("healthy cohesive module over advisory size is advisory and never blocking", () => {
  const advisory = fixtureDoc.advisory
  const result = evaluateAdvisoryMetrics(advisory)
  assert.equal(result.status, "advisory")
  assert.equal(result.blocking, false)
  assert.equal(result.cohesive, true)
  assert.equal(result.lines, 240)
  assert.equal(result.advisory_limit, 200)
  assert.match(result.reason, /advisory only, never an architectural failure/)
  const within = evaluateAdvisoryMetrics({ ...advisory, lines: 120 })
  assert.equal(within.status, "ok")
  assert.equal(within.blocking, false)
  const nonCohesive = evaluateAdvisoryMetrics({ ...advisory, cohesive: false })
  assert.equal(nonCohesive.status, "advisory")
  assert.equal(nonCohesive.blocking, false)
  assert.throws(() => evaluateAdvisoryMetrics({ ...advisory, lines: -1 }), /non-negative integer/)
  assert.throws(() => evaluateAdvisoryMetrics({ ...advisory, advisory_limit: 0 }), /positive integer/)
  assert.throws(() => evaluateAdvisoryMetrics({ ...advisory, advisory_limit: undefined }), /positive integer/)
  const malformed = evaluateTestRun({
    provider: "pytest",
    command: "uv run pytest",
    exitCode: 0,
    stdout: "=== weird summary in 0.10s ===\n",
    stderr: "",
  })
  assert.equal(malformed.outcome, "invalid")
  assert.equal(malformed.passed, false)
})

test("module is pure and the operational reference and skill obligations exist", () => {
  const source = readFileSync(join(HERE, "bootstrap-operational.mjs"), "utf8")
  assert.doesNotMatch(source, /from "node:fs"|from "node:child_process"|node:http|node:https|fetch\(|writeFile|spawnSync|execSync/)
  const reference = readFileSync(join(HERE, "..", "references", "operational-foundations.md"), "utf8")
  for (const heading of [
    "## Test runner signals",
    "## Knowledge triggers",
    "## Architecture fitness rule example",
    "## Domain invariant example",
    "## Advisory size metrics",
  ]) {
    assert.ok(reference.includes(heading), `reference missing ${heading}`)
  }
  assert.match(reference, /no tests never pass|never passes/i)
  assert.match(reference, /not mandatory/i)
  const skill = readFileSync(join(HERE, "..", "SKILL.md"), "utf8")
  assert.ok(skill.includes("Operational foundations"))
  assert.ok(skill.includes("references/operational-foundations.md"))
  assert.match(skill, /MUST treat a test runner exit code as a signal only/)
})
