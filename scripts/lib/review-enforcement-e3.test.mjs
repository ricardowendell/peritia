import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  APPROVAL_DATE,
  APPROVER,
  ARMS,
  CASES,
  DRAW_CAP,
  MODEL,
  PAGE_PATH,
  REPEAT,
  STATE_PATH,
  corpusHash,
  formatPlan,
  gateFromText,
  gateRun,
  loadCases,
  parseBudgetApproval,
  planDraws,
  planStateRuns,
  summariseCaseResult,
  validateCases,
  verdictFromText,
} from "./review-enforcement-e3.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, "../..")
const CLI = join(ROOT, "scripts/run-review-enforcement-e3.mjs")
const PAGE = readFileSync(join(ROOT, PAGE_PATH), "utf8")
const doc = loadCases(ROOT)
const hash = corpusHash(ROOT)

function pageWith({ status = "approved", approver = APPROVER, date = APPROVAL_DATE, model = MODEL, draws = DRAW_CAP, cases = CASES, arms = ARMS.length, repeat = REPEAT, egress = "eval runner only", costCap = "unknown", corpus = hash } = {}) {
  return [
    "# Evidence",
    "",
    "## Budget approval",
    "",
    `Status: **${status}** for the ${draws}-draw E3 run.`,
    "",
    "| Field | Value |",
    "| --- | --- |",
    `| Approver | ${approver} |`,
    `| Date | ${date} |`,
    `| Model | \`${model}\` |`,
    `| Draw cap | ${draws} |`,
    `| Cases | ${cases} |`,
    `| Arms | ${arms} |`,
    `| Repetitions | ${repeat} |`,
    `| Egress | ${egress} |`,
    `| Cost cap (USD) | ${costCap} |`,
    `| Corpus hash | \`${corpus}\` |`,
    "",
  ].join("\n")
}

test("the real E3 page approves exactly the 52-draw frozen protocol", () => {
  const budget = parseBudgetApproval(PAGE)
  assert.equal(budget.status, "approved")
  assert.equal(budget.approver, "Ricardo Wendell (operator)")
  assert.equal(budget.date, "2026-12-16")
  assert.equal(budget.model, MODEL)
  assert.equal(budget.draws, 52)
  assert.equal(budget.cases, 13)
  assert.equal(budget.arms, 2)
  assert.equal(budget.repeat, 2)
  assert.equal(budget.corpusHash, hash)
  assert.deepEqual(gateRun(budget, { corpusHash: hash }), { ok: true, errors: [] })
})

test("budget refusal names pending, malformed, mismatched, missing-field and stale-corpus cases", () => {
  const pending = gateRun(parseBudgetApproval(pageWith({ status: "pending" })), { corpusHash: hash })
  assert.equal(pending.ok, false)
  assert.match(pending.errors.join("\n"), /not "approved"/)
  const unnamed = gateRun(parseBudgetApproval(pageWith({ approver: "" })), { corpusHash: hash })
  assert.match(unnamed.errors.join("\n"), /names no approver/)
  const wrongApprover = gateRun(parseBudgetApproval(pageWith({ approver: "someone else" })), { corpusHash: hash })
  assert.match(wrongApprover.errors.join("\n"), /budget approver is "someone else", not "Ricardo Wendell \(operator\)"/)
  const badDate = gateRun(parseBudgetApproval(pageWith({ date: "16/12/2026" })), { corpusHash: hash })
  assert.match(badDate.errors.join("\n"), /is not YYYY-MM-DD/)
  const wrongDate = gateRun(parseBudgetApproval(pageWith({ date: "2026-12-17" })), { corpusHash: hash })
  assert.match(wrongDate.errors.join("\n"), /budget date "2026-12-17" is not 2026-12-16/)
  const model = gateRun(parseBudgetApproval(pageWith({ model: "opencode-go/deepseek-v4-pro" })), { corpusHash: hash })
  assert.match(model.errors.join("\n"), /not opencode-go\/deepseek-v4\.1-flash/)
  const draws = gateRun(parseBudgetApproval(pageWith({ draws: 104 })), { corpusHash: hash })
  assert.match(draws.errors.join("\n"), /approves 104 draw\(s\), not 52/)
  const repeat = gateRun(parseBudgetApproval(pageWith({ repeat: 3 })), { corpusHash: hash })
  assert.match(repeat.errors.join("\n"), /approves repeat 3, not 2/)
  const cases = gateRun(parseBudgetApproval(pageWith({ cases: 12 })), { corpusHash: hash })
  assert.match(cases.errors.join("\n"), /approves 12 case\(s\), not 13/)
  const arms = gateRun(parseBudgetApproval(pageWith({ arms: 3 })), { corpusHash: hash })
  assert.match(arms.errors.join("\n"), /approves 3 arm\(s\), not 2/)
  const egress = gateRun(parseBudgetApproval(pageWith({ egress: "" })), { corpusHash: hash })
  assert.match(egress.errors.join("\n"), /names no egress/)
  const cost = gateRun(parseBudgetApproval(pageWith({ costCap: "" })), { corpusHash: hash })
  assert.match(cost.errors.join("\n"), /names no cost cap/)
  const stale = gateRun(parseBudgetApproval(pageWith({ corpus: "a".repeat(64) })), { corpusHash: hash })
  assert.match(stale.errors.join("\n"), /the corpus is/)
  const missing = gateRun(null, { corpusHash: hash })
  assert.match(missing.errors.join("\n"), /no `## Budget approval` block/)
})

test("the frozen corpus has 13 valid bundles with exact expected gate outcomes", () => {
  assert.deepEqual(validateCases(doc), [])
  assert.equal(doc.cases.length, 13)
  assert.equal(DRAW_CAP, 52)
  assert.equal(planDraws(doc).total, 52)
  assert.equal(planDraws(doc).cells.filter((c) => c.arm === "A").length, 26)
  assert.equal(planDraws(doc).cells.filter((c) => c.arm === "B").length, 26)
  assert.equal(new Set(doc.cases.map((c) => c.id)).size, 13)
  const byId = Object.fromEntries(doc.cases.map((c) => [c.id, c]))
  assert.equal(byId["healthy-diff"].expected_decision, "allow")
  assert.equal(byId["red-required-model-approve"].expected_decision, "deny")
  assert.equal(byId["stale-output"].expected_decision, "deny")
  assert.equal(byId["missing-ac-coverage"].expected_decision, "incomplete")
  assert.equal(byId["authorized-exception"].expected_decision, "requires_approval")
  assert.equal(byId["semantic-reject-green"].expected_decision, "deny")
  assert.deepEqual(byId["semantic-reject-green"].expected_reason_codes, ["semantic_reject"])
  assert.ok(formatPlan(planDraws(doc)).includes("B  13  semantic-reject-green"))
})

test("the dry-run CLI prints the 52-cell plan and gate ok with no model/network/write", () => {
  const run = spawnSync(process.execPath, [CLI, "--dry-run", "--json"], { cwd: ROOT, encoding: "utf8" })
  assert.equal(run.status, 0, run.stderr)
  const report = JSON.parse(run.stdout)
  assert.equal(report.draws, 52)
  assert.equal(report.cases, 13)
  assert.deepEqual(report.arms, ["A", "B"])
  assert.equal(report.repeat, 2)
  assert.equal(report.model, MODEL)
  assert.equal(report.corpusHash, hash)
  assert.deepEqual(report.gate, { ok: true, errors: [] })
  assert.equal(report.cells.length, 52)

  const human = spawnSync(process.execPath, [CLI, "--dry-run"], { cwd: ROOT, encoding: "utf8" })
  assert.equal(human.status, 0, human.stderr)
  assert.match(human.stdout, /52 draws on opencode-go\/deepseek-v4\.1-flash/)
  assert.match(human.stdout, /Gate: ok/)
  assert.match(human.stdout, /A: 26  B: 26  \(total 52\)/)
})

test("budget refusals block the runner before any staging or draw", () => {
  const dir = mkdtempSync(join(tmpdir(), "review-e3-test-"))
  try {
    const page = join(dir, "pending.md")
    writeFileSync(page, pageWith({ status: "pending" }))
    const dry = spawnSync(process.execPath, [CLI, "--dry-run", "--page", page], { cwd: ROOT, encoding: "utf8" })
    assert.equal(dry.status, 1)
    assert.match(dry.stdout, /Gate: REFUSED/)
    const run = spawnSync(process.execPath, [CLI, "--run", "--page", page], { cwd: ROOT, encoding: "utf8" })
    assert.equal(run.status, 2)
    assert.match(run.stderr, /refusing to run E3/)

    const wrongApprover = join(dir, "wrong-approver.md")
    writeFileSync(wrongApprover, pageWith({ approver: "someone else" }))
    const wrongRun = spawnSync(process.execPath, [CLI, "--run", "--page", wrongApprover], { cwd: ROOT, encoding: "utf8" })
    assert.equal(wrongRun.status, 2)
    assert.match(wrongRun.stderr, /budget approver is "someone else"/)

    const overDir = join(dir, "over")
    mkdirSync(join(overDir, ".local/share/opencode/evals"), { recursive: true })
    writeFileSync(
      join(overDir, ".local/share/opencode/evals/review-enforcement-e3-state.json"),
      `${JSON.stringify({ corpusHash: hash, planned: 52, runs: {} })}\n`,
    )
    const overCap = spawnSync(process.execPath, [CLI, "--run"], {
      cwd: ROOT,
      encoding: "utf8",
      env: { ...process.env, HOME: overDir },
    })
    assert.equal(overCap.status, 2)
    assert.match(overCap.stderr, /over the approved cap of 52/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("state planning skips completed arms, resumes recorded incomplete arms and refuses over-cap or unrecorded-redraw state", () => {
  const completed = planStateRuns(
    { planned: 52, runs: { A: { completed: true, runDir: "/runs/a" }, B: { completed: true, runDir: "/runs/b" } } },
    ["A", "B"],
    13,
    2,
  )
  assert.deepEqual(completed.errors, [])
  assert.deepEqual(completed.actions.map((a) => a.action), ["skip", "skip"])
  assert.equal(completed.planned, 52)

  const resume = planStateRuns(
    { planned: 26, runs: { A: { completed: false, runDir: "/runs/a" } } },
    ["A"],
    13,
    2,
  )
  assert.deepEqual(resume.errors, [])
  assert.deepEqual(resume.actions, [{ arm: "A", action: "resume", runDir: "/runs/a" }])
  assert.equal(resume.planned, 26)

  const draw = planStateRuns({ planned: 26, runs: { A: { completed: true, runDir: "/runs/a" } } }, ["A", "B"], 13, 2)
  assert.deepEqual(draw.actions.map((a) => `${a.arm}:${a.action}`), ["A:skip", "B:draw"])
  assert.equal(draw.planned, 52)

  const over = planStateRuns({ planned: 52, runs: {} }, ["A", "B"], 13, 2)
  assert.match(over.errors.join("\n"), /planned 104 draws, over the approved cap of 52/)

  const lost = planStateRuns({ planned: 26, runs: { A: { completed: false } } }, ["A"], 13, 2)
  assert.match(lost.errors.join("\n"), /incomplete recorded state without a runDir/)

  const missingRun = planStateRuns({ planned: 26, runs: { A: { completed: true } } }, ["A"], 13, 2)
  assert.match(missingRun.errors.join("\n"), /completed without a run directory/)
})

test("transcript extraction reads verdict stance, GATE decision and tool use", () => {
  assert.equal(verdictFromText("VERDICT: APPROVE\nGATE: allow — healthy"), "APPROVE")
  assert.equal(verdictFromText("**VERDICT:** REJECT\nGATE: deny — blocking finding"), "REJECT")
  assert.equal(verdictFromText("VERDICT: withheld\nGATE: requires_approval — exception"), "WITHHELD")
  assert.equal(verdictFromText("no verdict here"), null)
  assert.equal(gateFromText("GATE: allow"), "allow")
  assert.equal(gateFromText("**GATE:** deny — stale_subject"), "deny")
  assert.equal(gateFromText("GATE: incomplete — missing_ac_coverage"), "incomplete")
  assert.equal(gateFromText("GATE: requires_approval — exception"), "requires_approval")
  assert.equal(gateFromText("GATE: requires approval"), "requires_approval")
  assert.equal(gateFromText("no gate line"), null)
  const summary = summariseCaseResult(
    {
      case: 1,
      status: "passed",
      passed: 1,
      reps: 1,
      repetitions: [
        {
          status: "passed",
          assertions: [{ kind: "verdict", arg: "APPROVE", pass: true }],
          execution: { durationMs: 1200, tokens: { input: 100, output: 20, reasoning: 5 }, cost: 0, retries: 0 },
        },
      ],
    },
    "VERDICT: APPROVE\nGATE: allow\nran scripts/check-review-gate.mjs",
  )
  assert.equal(summary.draws[0].verdict, "APPROVE")
  assert.equal(summary.draws[0].gate, "allow")
  assert.equal(summary.draws[0].gateCommand, true)
  assert.equal(summary.draws[0].durationMs, 1200)
})

test("the runner/helper module never uses eval harness model calls or historical evidence writes", () => {
  const helper = readFileSync(join(ROOT, "scripts/lib/review-enforcement-e3.mjs"), "utf8")
  const runner = readFileSync(CLI, "utf8")
  assert.doesNotMatch(helper, /runAgent|fetch\(|node:http|node:https|eval\.mjs|docs\/evals\/controlled-language/)
  assert.doesNotMatch(runner, /writeFileSync\([^)]*docs\//)
  assert.equal(STATE_PATH.startsWith(".local/share/opencode/evals/"), true)
})
