import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  applyFrontierToReadiness,
  DISPOSITIONS,
  projectUnresolvedQuestions,
  PRODUCER,
  renderDecisionFrontier,
  SCHEMA_VERSION,
  shouldPersistFrontier,
  validateDecisionFrontier,
} from "./decision-frontier.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "..", "..")
const cli = join(repo, "scripts", "decision-frontier.mjs")
const fixture = JSON.parse(readFileSync(new URL("./fixtures/decision-frontiers.json", import.meta.url), "utf8"))
const clone = (value) => JSON.parse(JSON.stringify(value))

test("the frozen frontier fixtures cover validation, projection and readiness cases", () => {
  assert.equal(fixture.schema_version, "1.0.0")
  assert.equal(SCHEMA_VERSION, "1.0.0")
  assert.equal(PRODUCER.name, "decision-frontier")
  assert.deepEqual([...DISPOSITIONS], ["open", "resolved", "deferred", "accepted_risk"])
  assert.equal(fixture.validation_cases.length, 25)
  assert.equal(fixture.projection_cases.length, 4)
  assert.equal(fixture.readiness_cases.length, 6)
  for (const item of fixture.validation_cases) {
    const before = clone(item.frontier)
    const result = validateDecisionFrontier(item.frontier)
    const codes = result.findings.map((finding) => finding.code)
    assert.equal(result.ok, item.expected.ok, `${item.name}: ${codes.join(",")}`)
    for (const code of item.expected.codes) assert.ok(codes.includes(code), `${item.name}: ${code}`)
    assert.deepEqual(item.frontier, before, `${item.name}: no mutation`)
  }
  for (const item of fixture.projection_cases) {
    const result = projectUnresolvedQuestions(item.frontier)
    assert.equal(result.ok, item.expected.ok, item.name)
    if (item.expected.ok) {
      for (const key of ["blocking", "open", "blocked", "deferred", "accepted_risks"]) {
        assert.deepEqual(result.open_questions[key], item.expected[key], `${item.name}.${key}`)
      }
    } else {
      const codes = result.findings.map((finding) => finding.code)
      for (const code of item.expected.codes) assert.ok(codes.includes(code), `${item.name}: ${code}`)
    }
  }
  for (const item of fixture.readiness_cases) {
    const readinessBefore = clone(item.readiness)
    const frontierBefore = clone(item.frontier)
    const result = applyFrontierToReadiness(item.readiness, item.frontier, { specId: item.specId })
    assert.equal(result.status, item.expected.status, item.name)
    assert.deepEqual(result.frontier_blockers, item.expected.blockers, item.name)
    const codes = result.findings.map((finding) => finding.code)
    for (const code of item.expected.codes) assert.ok(codes.includes(code), `${item.name}: ${code}`)
    assert.equal(result.authorization, false, item.name)
    assert.match(result.frontier.digest, /^sha256:[a-f0-9]{64}$/)
    assert.equal(result.frontier.id, item.frontier.id)
    assert.deepEqual(item.readiness, readinessBefore, `${item.name}: readiness not mutated`)
    assert.deepEqual(item.frontier, frontierBefore, `${item.name}: frontier not mutated`)
  }
})

test("persistence is narrow and readiness force-blocks without changing inputs", () => {
  assert.equal(shouldPersistFrontier({ consequentialUnresolved: false, needsResume: false }), false)
  assert.equal(shouldPersistFrontier({ consequentialUnresolved: true, needsResume: false }), true)
  assert.equal(shouldPersistFrontier({ consequentialUnresolved: false, needsResume: true }), true)
  assert.equal(shouldPersistFrontier(), false)
  const item = fixture.readiness_cases.find((entry) => entry.name === "blocks-matching-spec")
  const readiness = clone(item.readiness)
  readiness.status = "incomplete"
  readiness.spec.status = "ready"
  const result = applyFrontierToReadiness(readiness, item.frontier, { specId: "SPEC-9100" })
  assert.equal(result.status, "blocked")
  assert.deepEqual(result.frontier_blockers, ["Q-1"])
  assert.deepEqual(result.blocking_questions, ["Q-1"])
  assert.ok(result.findings.some((finding) => finding.level === "blocked" && finding.code === "unresolved-frontier-blocker"))
  assert.equal(readiness.status, "incomplete", "input readiness is not mutated")
  assert.equal(readiness.spec.status, "ready", "spec status is not flipped")
  assert.throws(() => applyFrontierToReadiness({}, item.frontier), /versioned readiness report/)
  const invalid = clone(item.frontier)
  invalid.persistence.justification = ""
  assert.throws(() => applyFrontierToReadiness(item.readiness, invalid), /valid decision frontier/)
})

test("the renderer is deterministic for validation and readiness results", () => {
  const item = fixture.readiness_cases[0]
  const readiness = applyFrontierToReadiness(item.readiness, item.frontier, { specId: item.specId })
  const result = {
    ok: true,
    findings: [],
    frontier: validateDecisionFrontier(item.frontier).frontier,
    readiness,
  }
  assert.equal(renderDecisionFrontier(result), renderDecisionFrontier(result))
  assert.match(renderDecisionFrontier(result), /readiness: blocked/)
  assert.match(renderDecisionFrontier(result), /blocking open: Q-1/)
})

test("the read-only CLI validates, applies to a spec and exits 0/1/2 without writes", () => {
  const dir = mkdtempSync(join(tmpdir(), "decision-frontier-"))
  try {
    const valid = fixture.validation_cases.find((entry) => entry.name === "valid-open")
    const frontierPath = join(dir, "frontier.json")
    writeFileSync(frontierPath, JSON.stringify(valid.frontier, null, 2))
    const frontierBefore = readFileSync(frontierPath, "utf8")

    const okRun = spawnSync(process.execPath, [cli, "--frontier", frontierPath, "--json"], { cwd: dir, encoding: "utf8" })
    assert.equal(okRun.status, 0, okRun.stderr)
    const okReport = JSON.parse(okRun.stdout)
    assert.equal(okReport.ok, true)
    assert.deepEqual(okReport.open_questions.blocking, ["Q-1"])
    assert.equal(readFileSync(frontierPath, "utf8"), frontierBefore)

    const specPath = join(dir, "SPEC-9100-demo.md")
    writeFileSync(
      specPath,
      `---\nid: SPEC-9100\ntitle: Demo\nstatus: ready\nprofile: feature\nfiles:\n  - src/demo.mjs\n---\n# SPEC-9100: Demo\n\n## User Outcome\nDemo works.\n\n## Scope\n- The demo MUST stay small.\n\n## Acceptance Criteria\n1. Demo is small.\n`,
    )
    const specBefore = readFileSync(specPath, "utf8")
    const readinessRun = spawnSync(
      process.execPath,
      [cli, "--frontier", frontierPath, "--spec", specPath, "--json"],
      { cwd: dir, encoding: "utf8" },
    )
    assert.equal(readinessRun.status, 0, readinessRun.stderr)
    const report = JSON.parse(readinessRun.stdout)
    assert.equal(report.readiness.status, "blocked")
    assert.deepEqual(report.readiness.frontier_blockers, ["Q-1"])
    assert.equal(readFileSync(specPath, "utf8"), specBefore)
    const noBlockRun = spawnSync(
      process.execPath,
      [cli, "--frontier", frontierPath, "--spec", specPath, "--spec-id", "SPEC-9999", "--json"],
      { cwd: dir, encoding: "utf8" },
    )
    assert.equal(noBlockRun.status, 0, noBlockRun.stderr)
    assert.equal(JSON.parse(noBlockRun.stdout).readiness.status, "ready")

    const invalid = fixture.validation_cases.find((entry) => entry.name === "persistence-not-warranted")
    const invalidPath = join(dir, "invalid.json")
    writeFileSync(invalidPath, JSON.stringify(invalid.frontier, null, 2))
    const badRun = spawnSync(process.execPath, [cli, "--frontier", invalidPath], { cwd: dir, encoding: "utf8" })
    assert.equal(badRun.status, 1)
    assert.match(badRun.stdout, /persistence-not-warranted/)

    const broken = join(dir, "broken.json")
    writeFileSync(broken, "{ not json")
    const usage = spawnSync(process.execPath, [cli], { cwd: dir, encoding: "utf8" })
    assert.equal(usage.status, 2)
    const malformed = spawnSync(process.execPath, [cli, "--frontier", broken], { cwd: dir, encoding: "utf8" })
    assert.equal(malformed.status, 2)
    const help = spawnSync(process.execPath, [cli, "--help"], { cwd: dir, encoding: "utf8" })
    assert.equal(help.status, 0)
    assert.match(help.stdout, /Usage:/)

    for (const file of [cli, new URL("./decision-frontier.mjs", import.meta.url).pathname]) {
      assert.doesNotMatch(readFileSync(file, "utf8"), /writeFile|appendFile|node:http|node:https|\bfetch\s*\(|--model|Date\.now/)
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("the current repository spec can be dogfooded read-only with an unresolved blocker", () => {
  const specPath = join(repo, "docs", "specs", "active", "SPEC-0147-decision-frontier-readiness.md")
  const specText = readFileSync(specPath, "utf8")
  assert.match(specText, /id: SPEC-0147/)
  const frontier = {
    schema_version: "1.0.0",
    id: "dogfood-frontier",
    persistence: { consequential_unresolved: true, needs_resume: false, justification: "A real unresolved blocker on the spec copy." },
    nodes: [
      {
        id: "Q-1",
        question: "Should the unresolved blocker be accepted?",
        options: ["resolve", "accept as owned risk"],
        blocking: true,
        depends_on: [],
        disposition: "open",
        spec_id: "SPEC-0147",
      },
    ],
  }
  const base = {
    schema_version: "1.0.0",
    producer: { name: "spec-readiness", version: "1.0.0" },
    contract_digest: "sha256:" + "a".repeat(64),
    spec: { id: "SPEC-0147", status: "ready", digest: "sha256:" + "b".repeat(64), path: specPath },
    profile: "feature",
    status: "ready",
    findings: [],
    blocking_questions: [],
    open_questions: [],
    accepted_risks: [],
    authorization: false,
  }
  const before = clone(base)
  const blocked = applyFrontierToReadiness(base, frontier, { specId: "SPEC-0147" })
  assert.equal(blocked.status, "blocked")
  assert.deepEqual(blocked.frontier_blockers, ["Q-1"])
  assert.deepEqual(base, before)
  const noBlocker = { ...frontier, nodes: [{ ...frontier.nodes[0], blocking: false }] }
  assert.equal(applyFrontierToReadiness(base, noBlocker, { specId: "SPEC-0147" }).status, "ready")
})
