import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { analyzeEvaluationEconomics, distribution, percentile } from "./eval-economics.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const CLI = resolve(HERE, "../../scripts/audit-eval-economics.mjs")

function draw(overrides = {}) {
  return {
    skill: "sample",
    case: 1,
    status: "passed",
    promptHash: "p1",
    fixtureHash: "f1",
    skillHash: "s1",
    assertions: [{ kind: "reply", arg: "ok", pass: true }],
    execution: { exit: 0, durationMs: 100, attempts: 1, retries: 0, error: null, tokens: { input: 10, output: 5, reasoning: 0, cacheRead: 2, cacheWrite: 0 } },
    contaminated: false,
    ...overrides,
  }
}

test("percentile/distribution handle values and unknown without zero", () => {
  assert.equal(percentile([], 0.5), null)
  assert.equal(percentile([10, 20, 30, 40], 0.5), 20)
  assert.equal(percentile([10, 20, 30, 40], 0.95), 40)
  assert.deepEqual(distribution([null, undefined]), { known: false, count: 0, median: null, p95: null, min: null, max: null })
  const d = distribution([10, 20, 30])
  assert.equal(d.known, true)
  assert.equal(d.median, 20)
  assert.equal(d.p95, 30)
  assert.equal(d.min, 10)
  assert.equal(d.max, 30)
})

test("aggregates outcomes, tokens, retries, contamination and identity reuse", () => {
  const manifest = { run: "run-1", label: "sample", arm: "with-skill", model: "m", level: "behavior", status: "completed", startedAt: "2026-01-01T00:00:00.000Z", finishedAt: "2026-01-01T00:00:10.000Z" }
  const clean = draw()
  const infra = draw({
    status: "unscored",
    reason: "infrastructure: stalled",
    infrastructure: true,
    infrastructureReason: "stalled",
    execution: { exit: "stalled", durationMs: 300, attempts: 2, retries: 1, error: null, tokens: undefined },
  })
  const contaminated = draw({
    status: "failed",
    contaminated: true,
    execution: { exit: 0, durationMs: 200, attempts: 1, retries: 0, error: null, tokens: { input: 1, output: 1, reasoning: 0, cacheRead: 0, cacheWrite: 0 } },
  })
  const result = {
    skill: "sample",
    case: 1,
    status: "passed",
    promptHash: "p1",
    fixtureHash: "f1",
    skillHash: "s1",
    assertions: clean.assertions,
    repetitions: [clean, infra, contaminated],
  }
  const runs = [{ manifest, cases: [result] }]
  const report = analyzeEvaluationEconomics({ runs, snapshot: { present: true, runs: 1 } })
  assert.equal(report.outcomes.draws, 3)
  assert.equal(report.outcomes.clean, 1)
  assert.equal(report.outcomes.passed, 1)
  assert.equal(report.outcomes.failed, 0)
  assert.equal(report.outcomes.infrastructure, 1)
  assert.equal(report.outcomes.contaminated, 1)
  assert.equal(report.outcomes.retried, 1)
  assert.equal(report.outcomes.tokensKnown, 2)
  assert.equal(report.outcomes.tokensUnknown, 1)
  assert.equal(report.costs.tokens.total, 19)
  assert.equal(report.costs.tokens.byField.input, 11)
  assert.equal(report.costs.drawDurationMs.median, 200)
  assert.equal(report.costs.runWallMs.median, 10000)
  assert.equal(report.costs.phases.stagingMs, null)
  assert.equal(report.cache.hits, null)
  assert.ok(report.unknown.includes("staging-inference-tool-grading-queue-times-not-recorded"))
  assert.ok(report.unknown.some((reason) => reason.startsWith("tokens-unavailable")))
  assert.ok(report.identity.repeatedGroups >= 1)
  assert.ok(report.identity.repeatedExtraDraws >= 1)
  const again = analyzeEvaluationEconomics({ runs, snapshot: { present: true, runs: 1 } })
  assert.deepEqual(JSON.parse(JSON.stringify(report)), JSON.parse(JSON.stringify(again)))
})

test("separates two clean arms and identifies low-discriminating cases", () => {
  const manifest = (arm, run) => ({ run, label: "sample", arm, model: "m", level: "behavior", status: "completed" })
  const clean = (status) => draw({ status, skillGate: { ok: true, loaded: ["sample"] } })
  const runs = [
    { manifest: manifest("with-skill", "with"), cases: [{ skill: "sample", case: 2, status: "passed", repetitions: [clean("passed")] }] },
    { manifest: manifest("without-skill", "without"), cases: [{ skill: "sample", case: 2, status: "passed", repetitions: [clean("passed")] }] },
  ]
  const report = analyzeEvaluationEconomics({ runs })
  assert.equal(report.comparison.casesWithCleanBothArms, 1)
  assert.equal(report.comparison.lowDiscriminating.length, 1)
  assert.equal(report.comparison.lowDiscriminating[0].case, "sample#2")
})

test("CLI reports missing store as unknown with exit 0 and no writes", () => {
  const temp = mkdtempSync(join(tmpdir(), "eval-econ-missing-"))
  try {
    const before = readdirSync(temp).sort()
    const missing = join(temp, "does-not-exist")
    const run = spawnSync(process.execPath, [CLI, "--store", missing, "--json"], { encoding: "utf8" })
    assert.equal(run.status, 0, run.stderr)
    const report = JSON.parse(run.stdout)
    assert.equal(report.snapshot.present, false)
    assert.ok(report.unknown.includes("eval-store-missing"))
    assert.equal(report.costs.drawDurationMs.known, false)
    assert.deepEqual(readdirSync(temp).sort(), before)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test("CLI reads a synthetic store deterministically and leaves it untouched", () => {
  const temp = mkdtempSync(join(tmpdir(), "eval-econ-store-"))
  try {
    const runDir = join(temp, "2026-01-01T00-00-00--sample")
    mkdirSync(join(runDir, "cases/sample--01"), { recursive: true })
    const manifest = { run: "2026-01-01T00-00-00--sample", label: "sample", arm: "with-skill", model: "m", level: "smoke", status: "completed", startedAt: "2026-01-01T00:00:00.000Z", finishedAt: "2026-01-01T00:00:01.000Z" }
    writeFileSync(join(runDir, "manifest.json"), JSON.stringify(manifest))
    const result = { skill: "sample", case: 1, status: "passed", promptHash: "p", fixtureHash: "f", skillHash: "s", assertions: [], repetitions: [draw()] }
    writeFileSync(join(runDir, "cases/sample--01/result.json"), JSON.stringify(result))
    const hashTree = () => {
      const h = createHash("sha256")
      for (const file of ["manifest.json", "cases/sample--01/result.json"]) {
        h.update(file)
        h.update(readFileSync(join(runDir, file)))
      }
      return h.digest("hex")
    }
    const before = hashTree()
    const a = spawnSync(process.execPath, [CLI, "--store", temp, "--json"], { encoding: "utf8" })
    const b = spawnSync(process.execPath, [CLI, "--store", temp, "--json"], { encoding: "utf8" })
    assert.equal(a.status, 0, a.stderr)
    assert.equal(a.stdout, b.stdout)
    const report = JSON.parse(a.stdout)
    assert.equal(report.snapshot.present, true)
    assert.equal(report.snapshot.runs, 1)
    assert.equal(report.outcomes.clean, 1)
    assert.match(report.snapshot.inventoryDigest, /^sha256:[a-f0-9]{64}$/)
    assert.equal(hashTree(), before)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})
