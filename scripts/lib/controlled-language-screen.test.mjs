// controlled-language-screen.test.mjs — the screen's pure half.
//
// SPEC-0110: the budget gate, the 48-cell plan, the staging overlay, the
// aggregation and the decision. No model, no socket, no paid draw: every cell
// here is a fabricated record in the same shape a stored draw produces.

import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"

import {
  ARMS,
  D_DIRECTIVE,
  PRIMARY_MODEL,
  SCREEN_CAP,
  SCREEN_REPEAT,
  WAVE_THRESHOLD,
  adoptOpenDraws,
  aggregate,
  cellFromRun,
  contractsPathFor,
  corpusHashOf,
  decide,
  gateScreen,
  parseBudgetApproval,
  planScreen,
  stageFor,
  stateDocument,
  summarizeArm,
  withDirective,
} from "./controlled-language-screen.mjs"
import { contractsOf } from "./controlled-language.mjs"

const ROOT = join(import.meta.dirname, "..", "..")
const PAGE = readFileSync(join(ROOT, "docs/evals/controlled-language.md"), "utf8")
const CORPUS = join(ROOT, "docs/analysis/controlled-language/arms")
const records = readdirSync(CORPUS)
  .filter((file) => file.endsWith(".json"))
  .sort()
  .map((file) => JSON.parse(readFileSync(join(CORPUS, file), "utf8")))

const byCase = new Map(records.map((record) => [record.case, record]))

function pageTextWith(options) {
  return page(options)
}

function page({ status = "approved", approver = "Ricardo Wendell (operator)", date = "2026-11-27", model = PRIMARY_MODEL, cap = 48, repeat = 1 } = {}) {
  return [
    "# Evidence",
    "",
    "## The screen protocol",
    "",
    "| Element | Value |",
    "| --- | --- |",
    `| Repetitions | ${repeat} per cell |`,
    "",
    "## Budget approval",
    "",
    `Status: **${status}** for the ${cap}-draw screen on one model.`,
    "",
    "| Field | Value |",
    "| --- | --- |",
    `| Approver | ${approver} |`,
    `| Date | ${date} |`,
    `| Model | \`${model}\` |`,
    `| Draw cap | ${cap} |`,
    "",
  ].join("\n")
}

function draw({ case: caseId = "01-implement-from-prompt-1", arm = "C", status = "passed", tokens = { input: 1000, output: 100, reasoning: 10 }, cost = 0, retries = 0, failed = [], infrastructure = false, contaminated = false } = {}) {
  return cellFromRun({
    record: byCase.get(caseId) ?? records[0],
    arm,
    runDir: `2026-11-28T00-00-00--probe--${arm}`,
    manifest: { model: PRIMARY_MODEL, params: { effectiveModel: PRIMARY_MODEL } },
    surfaceHash: "0".repeat(64),
    result: {
      status: infrastructure ? "unscored" : status,
      reason: infrastructure ? "infrastructure: stalled" : status === "passed" ? "" : "one assertion failed",
      infrastructure,
      contaminated,
      execution: { tokens, cost, retries, durationMs: 1000 },
      assertions: [
        { kind: "file", arg: "src/x.js", pass: true },
        ...failed.map((arg) => ({ kind: "filematch", arg, pass: false })),
      ],
    },
  })
}

test("the real evidence page approves exactly the 48-draw screen", () => {
  const budget = parseBudgetApproval(PAGE)
  assert.equal(budget.status, "approved")
  assert.equal(budget.approver, "Ricardo Wendell (operator)")
  assert.equal(budget.date, "2026-11-27")
  assert.equal(budget.model, PRIMARY_MODEL)
  assert.equal(budget.draws, 48)
  assert.equal(budget.repeat, 1)
  assert.deepEqual(gateScreen(budget), { ok: true, errors: [] })
})

test("the page's frozen corpus hash is the one this checkout has", () => {
  // The same documented command, re-derived from the page's sentence.
  const recorded = corpusHashOf(PAGE)
  assert.equal(recorded, "ec6edf924e3f729054c70f6f63d3c156a83ed85abdbc295a1e92b7ee6e38b682")
})

test("a pending approval is refused by name", () => {
  const gate = gateScreen(parseBudgetApproval(page({ status: "pending" })))
  assert.equal(gate.ok, false)
  assert.match(gate.errors.join("\n"), /not "approved"/)
})

test("an unnamed approver or an empty date is refused by name", () => {
  const unnamed = gateScreen(parseBudgetApproval(page({ approver: "" })))
  assert.equal(unnamed.ok, false)
  assert.match(unnamed.errors.join("\n"), /names no approver/)
  const undated = gateScreen(parseBudgetApproval(page({ date: "" })))
  assert.equal(undated.ok, false)
  assert.match(undated.errors.join("\n"), /names no date/)
  const malformed = gateScreen(parseBudgetApproval(page({ date: "27/11/2026" })))
  assert.equal(malformed.ok, false)
  assert.match(malformed.errors.join("\n"), /is not YYYY-MM-DD/)
})

test("a cap other than 48, another model or another repetition is refused", () => {
  const cap = gateScreen(parseBudgetApproval(page({ cap: 288 })))
  assert.equal(cap.ok, false)
  assert.match(cap.errors.join("\n"), /approves 288 draw\(s\), not 48/)
  const model = gateScreen(parseBudgetApproval(page({ model: "opencode-go/deepseek-v4-pro" })))
  assert.equal(model.ok, false)
  assert.match(model.errors.join("\n"), /not opencode-go\/deepseek-v4\.1-flash/)
  const repeat = gateScreen(parseBudgetApproval(page({ repeat: 3 })))
  assert.equal(repeat.ok, false)
  assert.match(repeat.errors.join("\n"), /repeat 3, not 1/)
})

test("no budget block at all is refused, never defaulted", () => {
  const gate = gateScreen(parseBudgetApproval("# Evidence\n\nNothing approved.\n"))
  assert.equal(gate.ok, false)
  assert.match(gate.errors.join("\n"), /no `## Budget approval` block/)
})

test("the plan is 12 cases × 4 arms = 48 cells, 12 per arm", () => {
  const plan = planScreen(records)
  assert.equal(plan.ok, true, plan.errors.join("; "))
  assert.equal(plan.cells.length, SCREEN_CAP)
  for (const arm of ARMS) assert.equal(plan.cells.filter((cell) => cell.arm === arm).length, 12)
  assert.deepEqual(
    [...new Set(plan.cells.map((cell) => cell.case))].sort(),
    records.map((record) => record.case).sort(),
  )
})

test("a corpus that is not the frozen twelve is refused", () => {
  const short = planScreen(records.slice(0, 11))
  assert.equal(short.ok, false)
  assert.match(short.errors.join("\n"), /case\(s\), not 12/)
  assert.equal(planScreen([...records, records[0]]).ok, false)
})

test("A stages nothing; B and C stage their own text", () => {
  const record = byCase.get("06-review-code-3")
  assert.deepEqual(stageFor(record, "A"), { text: null, contracts: null })
  assert.equal(stageFor(record, "B").text, record.arms.B.text)
  assert.equal(stageFor(record, "C").text, record.arms.C.text)
  assert.equal(stageFor(record, "B").contracts, null)
})

test("D keeps the frontmatter, adds one directive line and the typed contracts", () => {
  const record = byCase.get("06-review-code-3")
  const staged = stageFor(record, "D")
  const lines = staged.text.split("\n")
  assert.equal(lines[0], "---", "the directive may not precede the frontmatter")
  const body = staged.text.indexOf(`\n${D_DIRECTIVE}\n`)
  assert.ok(body > staged.text.indexOf("\n---"), "the directive lands after the frontmatter")
  assert.ok(staged.text.includes("references/obligations.json"))
  assert.ok(staged.text.endsWith(record.arms.C.text.slice(record.arms.C.text.indexOf("# Review A Code Change"))))
  const parsed = JSON.parse(staged.contracts)
  assert.deepEqual(parsed, contractsOf(record.arms.D.obligations))
  assert.ok(!("source" in parsed[0]), "the contracts drop the source spans")
})

test("the D directive goes to line 1 when the surface has no frontmatter", () => {
  assert.equal(withDirective("# Agent conventions\n\nBody."), `${D_DIRECTIVE}\n\n# Agent conventions\n\nBody.`)
})

test("the four arms stage four distinct surfaces for every case", () => {
  const hash = (text) => createHash("sha256").update(text).digest("hex")
  for (const record of records) {
    const hashes = ARMS.map((arm) => {
      const staged = stageFor(record, arm)
      return hash(staged.text === null ? readFileSync(join(ROOT, record.surface), "utf8") : staged.text)
    })
    assert.equal(new Set(hashes).size, 4, `${record.case}: the arms are not distinct`)
  }
})

test("the contracts path sits beside the surface, never at the repository root", () => {
  assert.equal(contractsPathFor(byCase.get("01-implement-from-prompt-1")), "skills/implement-from-prompt/references/obligations.json")
  assert.equal(contractsPathFor(byCase.get("04-implement-from-prompt-14")), "evals/implement-from-prompt/fixtures/14/references/obligations.json")
})

test("a stored draw becomes a cell: tokens, unknown cost, violations and retries", () => {
  const passed = draw()
  assert.equal(passed.accepted, true)
  assert.equal(passed.firstPass, true)
  assert.deepEqual(passed.tokens, { input: 1000, output: 100, reasoning: 10 })
  assert.equal(passed.tokensTotal, 1110)
  assert.equal(passed.cost, null, "cost: 0 is unknown, not zero USD")
  assert.deepEqual(passed.criticalViolations, [])

  const failed = draw({ status: "failed", failed: ["src/x.js /f/" ] })
  assert.equal(failed.accepted, false)
  assert.equal(failed.firstPass, false)
  assert.deepEqual(failed.criticalViolations, ["filematch src/x.js /f/"])

  const retried = draw({ retries: 1 })
  assert.equal(retried.accepted, true)
  assert.equal(retried.firstPass, false, "a draw that needed an infrastructure retry is not first-pass")
  assert.equal(retried.retries, 1)

  const aborted = draw({ infrastructure: true })
  assert.equal(aborted.infrastructure, true)
  assert.equal(aborted.accepted, false)
  assert.equal(aborted.status, "unscored")

  const leaked = draw({ contaminated: true })
  assert.equal(leaked.contaminated, true)
  assert.equal(leaked.accepted, false)
})

test("a provider-reported cost is kept when it is above zero", () => {
  const cell = draw({ cost: 0.25 })
  assert.equal(cell.cost, 0.25)
})

test("an arm's totals come from its clean draws only", () => {
  const cells = [
    draw({ case: "01-implement-from-prompt-1", arm: "C", tokens: { input: 100, output: 10, reasoning: 1 } }),
    draw({ case: "02-implement-from-prompt-8", arm: "C", status: "failed", failed: ["file x"], tokens: { input: 300, output: 30, reasoning: 3 } }),
    draw({ case: "03-implement-from-prompt-12", arm: "C", infrastructure: true, tokens: { input: 999, output: 999, reasoning: 999 } }),
  ]
  const arm = summarizeArm("C", cells)
  assert.equal(arm.cells, 3)
  assert.equal(arm.clean, 2)
  assert.equal(arm.accepted, 1)
  assert.equal(arm.total, 2)
  assert.equal(arm.tokens.total, 111 + 333)
  assert.equal(arm.tokensPerAccepted, 444)
  assert.equal(arm.cost, null)
  assert.equal(arm.criticalViolations.length, 1)
  assert.equal(arm.infrastructure.length, 1)
  assert.equal(arm.infrastructure[0].reason, "infrastructure: stalled")
})

test("tokens per accepted task is unknown, not zero, when nothing is accepted", () => {
  const arm = summarizeArm("D", [draw({ arm: "D", status: "failed", failed: ["file x"] })])
  assert.equal(arm.accepted, 0)
  assert.equal(arm.tokensPerAccepted, null)
})

function armsWith(tokensPerAccepted, overrides = {}) {
  return Object.fromEntries(
    ARMS.map((arm) => {
      const own = overrides[arm] ?? {}
      const critical = own.critical ?? 0
      return [
        arm,
        {
          accepted: own.accepted ?? 12,
          total: 12,
          tokensPerAccepted: tokensPerAccepted[arm],
          criticalViolations: Array.from({ length: critical }, (_, index) => ({ case: `c${index}`, violation: "filematch x" })),
        },
      ]
    }),
  )
}

test("wave needs a 15% cut against both A and B with no new critical violation", () => {
  const verdict = decide(armsWith({ A: 1000, B: 1000, C: 800, D: 950 }))
  assert.equal(verdict.verdict, "wave")
  assert.equal(verdict.arm, "C")
  assert.equal(verdict.threshold, WAVE_THRESHOLD)

  const atThreshold = decide(armsWith({ A: 1000, B: 1000, C: 850, D: 900 }))
  assert.equal(atThreshold.verdict, "wave", "exactly 15% below both controls qualifies")

  const againstOne = decide(armsWith({ A: 1000, B: 800, C: 850, D: 1000 }))
  assert.equal(againstOne.verdict, "keep", "a cut against A alone is not the threshold")
})

test("a cheaper arm with a new critical violation does not open the wave", () => {
  const verdict = decide(armsWith({ A: 1000, B: 1000, C: 700, D: 950 }, { C: { critical: 1 } }))
  assert.equal(verdict.verdict, "keep")
})

test("flat or worse arms are keep or reject, never wave", () => {
  const flat = decide(armsWith({ A: 1000, B: 1000, C: 950, D: 1050 }))
  assert.equal(flat.verdict, "keep")

  const worse = decide(armsWith({ A: 1000, B: 1000, C: 1300, D: 1400 }))
  assert.equal(worse.verdict, "reject")

  const noTasks = decide(
    armsWith({ A: 1000, B: 1000, C: 1000, D: 1000 }, { C: { accepted: 0 }, D: { accepted: 0 } }),
  )
  assert.equal(noTasks.verdict, "reject", "an arm that accepts nothing where A accepts is a loss")
})

test("an unknown control cost cannot open the wave", () => {
  const verdict = decide(armsWith({ A: null, B: 1000, C: 500, D: 500 }))
  assert.equal(verdict.verdict, "keep")
})

test("the aggregate carries the 48 cells, the four arms and the decision", () => {
  const cells = []
  for (const record of records) {
    for (const arm of ARMS) cells.push(draw({ case: record.case, arm }))
  }
  const result = aggregate({ cells, budget: parseBudgetApproval(PAGE), corpusHash: "b".repeat(64), measuredAt: "2026-11-28T00:00:00.000Z" })
  assert.equal(result.cells.length, SCREEN_CAP)
  assert.equal(result.repeat, SCREEN_REPEAT)
  assert.equal(result.cap, SCREEN_CAP)
  assert.equal(result.model, PRIMARY_MODEL)
  assert.equal(result.arms.A.accepted, 12)
  assert.ok(result.decision.verdict === "keep", "equal arms are not a wave")
  assert.match(result.limits.join("\n"), /not a rate/)
  assert.match(result.limits.join("\n"), /USD is unknown/)
})

test("the state document keeps the draws that have no cell yet", () => {
  const state = {
    corpusHash: "c".repeat(64),
    head: "abc1234",
    draws: 5,
    infraRetries: [{ cell: "a/B", reason: "infrastructure: stalled" }],
    abortedDraws: [{ case: "a", arm: "B", runDir: "r1", reason: "killed" }],
    supersededDraws: [{ case: "a", arm: "C", runDir: "r2", reason: "retried" }],
    openDraw: { "a/D": { case: "a", arm: "D", at: "2026-11-28T00:00:00.000Z" } },
    cells: [],
  }
  const document = stateDocument(state)
  assert.equal(document.draws, 5)
  assert.deepEqual(document.abortedDraws, state.abortedDraws)
  assert.deepEqual(document.supersededDraws, state.supersededDraws)
  assert.deepEqual(document.openDraw, state.openDraw, "the in-flight draw survives the write")
})

test("an in-flight draw becomes a named abort on the next load", () => {
  const state = {
    abortedDraws: [],
    openDraw: {
      "x/B": { case: "x", arm: "B", at: "2026-11-28T00:00:00.000Z" },
      "y/C": { case: "y", arm: "C", at: "2026-11-28T00:00:00.000Z" },
    },
  }
  assert.equal(adoptOpenDraws(state), 2, "every lane in flight is named, not just the last")
  assert.equal(state.abortedDraws.length, 2)
  assert.deepEqual(state.openDraw, {})
  assert.match(state.abortedDraws[0].reason, /stopped before the draw returned/)
  assert.equal(adoptOpenDraws(state), 0, "adopting twice is a no-op")
  assert.equal(state.abortedDraws.length, 2)
})

test("the aggregate counts every started draw, not only the ones with a result", () => {
  const result = aggregate({
    cells: [draw({ case: records[0].case, arm: "A" })],
    draws: 3,
    abortedDraws: [{ case: records[0].case, arm: "B", runDir: "aborted-dir" }],
    supersededDraws: [{ case: records[0].case, arm: "C", runDir: "superseded-dir" }],
  })
  assert.equal(result.draws, 3)
  assert.equal(result.drawsWithResult, 2)
  assert.equal(result.abortedDraws.length, 1)
  assert.equal(result.supersededDraws.length, 1)
})

test("a keep sentence names a loss as a loss, not as a cut", () => {
  const arm = (tokensPerAccepted) => ({ tokensPerAccepted, accepted: 1, criticalViolations: [] })
  const decision = decide({ A: arm(100), B: arm(300), C: arm(110), D: arm(120) })
  assert.equal(decision.verdict, "keep")
  assert.match(decision.reason, /above A/)
  assert.doesNotMatch(decision.reason, /cut is/)
})

test("a cell object carries the run dir, the surface hash and the model", () => {
  const cell = draw({ arm: "D" })
  assert.equal(cell.arm, "D")
  assert.equal(cell.runDir, "2026-11-28T00-00-00--probe--D")
  assert.equal(cell.model, PRIMARY_MODEL)
  assert.equal(cell.surfaceHash, "0".repeat(64))
  assert.equal(cell.surface, "skills/implement-from-prompt/SKILL.md")
  assert.equal(cell.caseNumber, 1)
  assert.equal(cell.repoSha, null, "the fabricated cell records no commit")
})

test("the CLI's dry run prints the 48-cell plan and starts no draw", () => {
  const run = spawnSync(process.execPath, ["scripts/run-controlled-language-screen.mjs", "--dry-run"], {
    cwd: ROOT,
    encoding: "utf8",
  })
  assert.equal(run.status, 0, run.stderr)
  const cells = run.stdout.split("\n").filter((line) => /^  [ABCD]  \d{2}-/.test(line))
  assert.equal(cells.length, 48)
  assert.match(run.stdout, /Budget: approved by Ricardo Wendell \(operator\) on 2026-11-27: 48 draws/)
  assert.match(run.stdout, /Gate: ok/)
})

test("the CLI refuses --run on a pending block before staging anything", () => {
  const dir = mkdtempSync(join(tmpdir(), "screen-test-"))
  const page = join(dir, "pending.md")
  writeFileSync(page, pageTextWith({ status: "pending", approver: "", date: "" }))
  const run = spawnSync(process.execPath, ["scripts/run-controlled-language-screen.mjs", "--run", "--page", page], {
    cwd: ROOT,
    encoding: "utf8",
  })
  assert.equal(run.status, 2)
  assert.match(run.stderr, /refusing to run the screen/)
  assert.match(run.stderr, /budget status is "pending"/)
  assert.match(run.stderr, /names no approver/)
  assert.doesNotMatch(run.stdout, /Screen: 48 cells/)
})
