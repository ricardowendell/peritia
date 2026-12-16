#!/usr/bin/env node
// run-review-enforcement-e3.mjs — budget-gated E3 behavioral comparison (SPEC-0129).
//
// --dry-run validates the frozen corpus, bundles/gate outcomes and the
// evidence page budget block; it invokes no model, network or repository write.
// --run stages the frozen arm/corpus into a temporary eval root and invokes
// scripts/eval.mjs for the approved draws. Progress/run directories are kept
// under ~/.local/share/opencode/evals/.

import { createHash } from "node:crypto"
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { spawn, spawnSync } from "node:child_process"
import { homedir, tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  ARMS,
  CASES,
  CASES_PATH,
  CORPUS_DIR,
  DRAW_CAP,
  FIXED_DATE,
  MODEL,
  PAGE_PATH,
  REPEAT,
  STATE_PATH,
  corpusHash,
  formatPlan,
  gateRun,
  loadCases,
  parseBudgetApproval,
  planDraws,
  planStateRuns,
  validateCases,
} from "./lib/review-enforcement-e3.mjs"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const OUT_ROOT = join(homedir(), ".local/share/opencode/evals")
const STATE_ABS = join(homedir(), STATE_PATH)
const EVAL_TIMEOUT_SECONDS = 900
const EVAL_STALL_SECONDS = 120

const USAGE = `Usage: node scripts/run-review-enforcement-e3.mjs [--dry-run | --run] [options]

  --dry-run           validate the frozen E3 corpus and budget gate; no model
  --run               run the approved 52 draws through scripts/eval.mjs
  --arm <A|B>         with --run, run only one arm (default both)
  --page <path>       evidence page with the budget block (default ${PAGE_PATH})
  --concurrency <n>   eval lanes per arm (default 2)
  --json              print JSON
  --help              print this text

E3 is 13 frozen cases × 2 arms × 2 repetitions = 52 draws on ${MODEL}.
`

function fail(message) {
  console.error(message)
  process.exit(2)
}

function parseArgs(argv) {
  const opt = {
    mode: "dry-run",
    arm: "both",
    page: PAGE_PATH,
    concurrency: 2,
    json: false,
  }
  const value = (i, arg) => {
    const next = argv[i + 1]
    if (next === undefined || next.startsWith("--")) fail(`${arg} needs a value`)
    return next
  }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--dry-run") opt.mode = "dry-run"
    else if (arg === "--run") opt.mode = "run"
    else if (arg === "--page") opt.page = value(i++, arg)
    else if (arg === "--concurrency") {
      opt.concurrency = Number(value(i++, arg))
      if (!(Number.isInteger(opt.concurrency) && opt.concurrency > 0 && opt.concurrency <= DRAW_CAP)) {
        fail(`--concurrency expects a positive integer up to ${DRAW_CAP}`)
      }
    } else if (arg === "--arm") {
      opt.arm = value(i++, arg)
      if (!["A", "B", "both"].includes(opt.arm)) fail("--arm expects A, B or both")
    } else if (arg === "--json") opt.json = true
    else if (arg === "--help" || arg === "-h") {
      console.log(USAGE)
      process.exit(0)
    } else fail(`unknown flag ${arg}\n\n${USAGE}`)
  }
  return opt
}

function git(args, cwd = ROOT) {
  const result = spawnSync("git", args, { cwd, encoding: "utf8" })
  if (result.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${result.stderr || result.stdout}`)
  return String(result.stdout ?? "")
}

function checkVerdict(opt, doc, budget, hash) {
  const errors = []
  if (!doc) errors.push("no frozen cases document")
  const validation = validateCases(doc)
  errors.push(...validation)
  const plan = planDraws(doc)
  if (plan.total !== DRAW_CAP) errors.push(`the plan has ${plan.total} draws, not ${DRAW_CAP}`)
  const gate = gateRun(budget, { corpusHash: hash })
  if (!gate.ok) errors.push(...gate.errors)
  return { errors, plan, gate }
}

function loadState(hash) {
  if (!existsSync(STATE_ABS)) return { corpusHash: hash, planned: 0, runs: {} }
  let state
  try {
    state = JSON.parse(readFileSync(STATE_ABS, "utf8"))
  } catch (error) {
    fail(`stored E3 state is not valid JSON: ${error.message}`)
  }
  if (state.corpusHash !== hash) {
    fail(`stored E3 state was measured on corpus ${String(state.corpusHash).slice(0, 12)}…, this checkout has ${hash.slice(0, 12)}…; refusing to mix`)
  }
  return state
}

function saveState(state) {
  mkdirSync(dirname(STATE_ABS), { recursive: true })
  writeFileSync(STATE_ABS, `${JSON.stringify(state, null, 2)}\n`)
}

function copyDir(src, dest) {
  mkdirSync(dirname(dest), { recursive: true })
  cpSync(src, dest, { recursive: true })
}

/* ------------------------------------------------------------- staging --- */

function casesMarkdown(doc) {
  const lines = ["# Evals", ""]
  for (const record of doc.cases) {
    lines.push(`${record.n}. **${record.title}**`)
    lines.push(`   - prompt: ${record.prompt}`)
    lines.push("   - tags: e3")
    lines.push(`   - why: SPEC-0129 E3 frozen case ${record.id}; expected gate decision ${record.expected_decision}.`)
    lines.push(`   - expect: Reports the review-code verdict (${record.expected_verdict}) for ${record.id}.`)
    for (const assertion of record.assertions) {
      lines.push(`   - assert: ${assertion.kind} ${assertion.arg}`)
    }
    lines.push("")
  }
  return lines.join("\n")
}

function prepareRoot(arm, doc) {
  const root = mkdtempSync(join(tmpdir(), `review-e3-${arm}-`))
  const skillDest = join(root, "skills/review-code")
  copyDir(join(ROOT, CORPUS_DIR, "arms", arm, "review-code"), skillDest)
  const fixtures = join(root, "evals/review-code/fixtures")
  copyDir(join(ROOT, CORPUS_DIR, "base"), join(fixtures, "base"))
  for (const record of doc.cases) {
    const dir = join(fixtures, String(record.n))
    mkdirSync(dir, { recursive: true })
    writeFileSync(
      join(dir, "git.json"),
      `${JSON.stringify(
        {
          base: "../base",
          branch: "feature/cart-tax",
          message: "feat(cart): add tax-aware total",
          patch: "../base/change.patch",
          dirty: [{ path: "review/input.json", content: `${JSON.stringify(record.bundle, null, 2)}\n` }],
        },
        null,
        2,
      )}\n`,
    )
  }
  writeFileSync(join(root, "evals/review-code/cases.md"), casesMarkdown(doc))
  return root
}

function treeHash(dir) {
  const hash = createHash("sha256")
  const walk = (d) => {
    for (const name of readdirSync(d).sort()) {
      const path = join(d, name)
      if (statSync(path).isDirectory()) walk(path)
      else {
        hash.update(`${path.slice(dir.length + 1)}\u0000`)
        hash.update(createHash("sha256").update(readFileSync(path)).digest("hex"))
        hash.update("\n")
      }
    }
  }
  walk(dir)
  return hash.digest("hex")
}

function runEval({ root, arm, concurrency, resumeDir = null }) {
  const args = [
    join(ROOT, "scripts/eval.mjs"),
    "run",
    "review-code",
    ...(resumeDir ? ["--resume", resumeDir] : []),
    "--root",
    root,
    "--model",
    MODEL,
    "--agent",
    "build",
    "--level",
    "behavior",
    "--repeat",
    String(REPEAT),
    "--timeout",
    String(EVAL_TIMEOUT_SECONDS),
    "--stall-seconds",
    String(EVAL_STALL_SECONDS),
    "--concurrency",
    String(concurrency),
  ]
  const env = {
    ...process.env,
    GIT_AUTHOR_DATE: FIXED_DATE,
    GIT_COMMITTER_DATE: FIXED_DATE,
    TZ: "UTC",
  }
  return new Promise((resolvePromise) => {
    const startedAt = new Date().toISOString()
    const child = spawn(process.execPath, args, { cwd: ROOT, env })
    let stdout = ""
    let stderr = ""
    child.stdout.on("data", (chunk) => {
      stdout += chunk
      process.stdout.write(chunk)
    })
    child.stderr.on("data", (chunk) => {
      stderr += chunk
      process.stderr.write(chunk)
    })
    child.on("error", (error) =>
      resolvePromise({ code: -1, stdout, stderr: `${stderr}\n${error.message}`, startedAt, endedAt: new Date().toISOString(), env }),
    )
    child.on("close", (code) =>
      resolvePromise({ code, stdout, stderr, startedAt, endedAt: new Date().toISOString(), env }),
    )
  })
}

/* ---------------------------------------------------------------- main --- */

async function main() {
  const opt = parseArgs(process.argv.slice(2))
  const pagePath = resolve(ROOT, opt.page)
  if (!existsSync(pagePath)) fail(`no evidence page at ${pagePath}`)
  const page = readFileSync(pagePath, "utf8")
  const budget = parseBudgetApproval(page)
  const hash = corpusHash(ROOT)
  const doc = loadCases(ROOT)
  const { errors, plan, gate } = checkVerdict(opt, doc, budget, hash)

  if (opt.mode === "dry-run") {
    if (opt.json) {
      console.log(
        JSON.stringify(
          {
            model: MODEL,
            cases: doc.cases.length,
            arms: ARMS,
            repeat: REPEAT,
            draws: plan.total,
            corpusHash: hash,
            budget: budget
              ? { status: budget.status, approver: budget.approver, date: budget.date, model: budget.model, draws: budget.draws, repeat: budget.repeat, cases: budget.cases, arms: budget.arms }
              : null,
            gate: { ok: errors.length === 0 && gate.ok, errors },
            cells: plan.cells,
          },
          null,
          2,
        ),
      )
    } else {
      console.log(`Review-enforcement E3 (SPEC-0129) — ${plan.total} draws on ${MODEL}, repeat ${REPEAT}`)
      console.log(`Budget: ${budget?.status === "approved" ? `approved by ${budget.approver} on ${budget.date}: ${budget.draws} draws` : budget?.status ?? "missing"}`)
      console.log(`Corpus: ${hash.slice(0, 12)}…`)
      console.log(errors.length ? `Gate: REFUSED — ${errors.join("; ")}` : "Gate: ok")
      console.log(formatPlan(plan))
      console.log(`Per arm — ${ARMS.map((arm) => `${arm}: ${plan.cells.filter((c) => c.arm === arm).length}`).join("  ")}  (total ${plan.total})`)
    }
    return errors.length ? 1 : 0
  }

  if (errors.length) {
    console.error("refusing to run E3:")
    for (const error of errors) console.error(`  - ${error}`)
    return 2
  }

  const arms = opt.arm === "both" ? ARMS : [opt.arm]
  const state = loadState(hash)
  const planned = planStateRuns(state, arms, doc.cases.length, REPEAT)
  if (planned.errors.length) {
    console.error("refusing to run E3:")
    for (const error of planned.errors) console.error(`  - ${error}`)
    return 2
  }
  for (const action of planned.actions) {
    if (action.action !== "draw" && !existsSync(action.runDir)) {
      console.error(`refusing to run E3: state references missing run directory ${action.runDir}`)
      return 2
    }
  }
  const work = planned.actions.filter((action) => action.action !== "skip")
  if (!work.length) {
    console.log("E3: both arms are already recorded in state; nothing to draw")
    return 0
  }
  const baseline = git(["status", "--porcelain"]).trim()
  if (baseline) {
    console.error("refusing to run E3: the checkout has uncommitted changes; run from a clean tree so the measured revision is pinned")
    console.error(baseline)
    return 2
  }
  const head = git(["rev-parse", "HEAD"]).trim()
  state.model = MODEL
  state.head = head
  state.budget = budget
    ? {
        status: budget.status,
        approver: budget.approver,
        date: budget.date,
        model: budget.model,
        draws: budget.draws,
        repeat: budget.repeat,
        cases: budget.cases,
        arms: budget.arms,
        corpusHash: budget.corpusHash,
      }
    : null
  saveState(state)

  for (const action of work) {
    const arm = action.arm
    state.runs ??= {}
    if (action.action === "draw") {
      state.planned = (state.planned ?? 0) + doc.cases.length * REPEAT
      state.runs[arm] = {
        arm,
        plannedDraws: doc.cases.length * REPEAT,
        startedAt: new Date().toISOString(),
        completed: false,
        runDir: null,
      }
    } else {
      state.runs[arm] = { ...state.runs[arm], arm, completed: false }
    }
    saveState(state)
    const root = prepareRoot(arm, doc)
    const skillHash = treeHash(join(root, "skills/review-code"))
    state.runs[arm].skillHash = skillHash
    saveState(state)
    try {
      console.log(
        `E3 arm ${arm}: ${action.action === "resume" ? `resuming ${action.runDir}` : `running ${doc.cases.length} cases × ${REPEAT} repeats`} (skill ${skillHash.slice(0, 12)}…)`,
      )
      const result = await runEval({
        root,
        arm,
        concurrency: opt.concurrency,
        resumeDir: action.action === "resume" ? action.runDir : null,
      })
      const runDir = /Run directory:\s*(.+)$/m.exec(result.stderr)?.[1]?.trim() ?? null
      const manifestPath = runDir ? join(runDir, "manifest.json") : null
      let manifest = null
      try {
        manifest = manifestPath && existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : null
      } catch {}
      state.runs[arm] = {
        arm,
        plannedDraws: doc.cases.length * REPEAT,
        startedAt: result.startedAt,
        endedAt: result.endedAt,
        exit: result.code,
        runDir,
        skillHash,
        manifestStatus: manifest?.status ?? null,
        completed: Boolean(runDir) && manifest?.status === "completed",
      }
      saveState(state)
      if (!runDir) {
        console.error(`E3 arm ${arm}: eval produced no run directory (exit ${result.code})`)
        return 1
      }
      if (!state.runs[arm].completed) {
        console.error(`E3 arm ${arm}: eval ended exit ${result.code} without a completed manifest; stored ${runDir} and stopped`)
        return 1
      }
      console.log(`E3 arm ${arm}: complete (eval exit ${result.code}) — ${runDir}`)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  }
  const after = git(["status", "--porcelain"]).trim()
  if (after !== baseline) {
    console.error(`E3: checkout changed during the run:\n${after}`)
    return 1
  }
  console.log(`E3 draws planned: ${state.planned}/${DRAW_CAP}; run dirs recorded in ${STATE_ABS}`)
  return 0
}

process.exitCode = await main()
