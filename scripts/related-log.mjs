#!/usr/bin/env node
// related-log.mjs — record one grooming session, or read the week's summary.
//
//   related-log --item "ledger reconciliation" --opened docs/specs/SPEC-0042.md --outcome changed
//   related-log --report
//
// `--hits` defaults to a fresh `related --json <item>`, so the log records what
// the tool returned, not what the groomer remembers. The report applies the
// rule in `lib/related-log.mjs`, fixed before the week starts.

import { spawnSync } from "node:child_process"
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

import { parseEntries, summarizeOutcomes, verdictLine } from "./lib/related-log.mjs"

const USAGE = `Usage: related-log --item <title> [options]
       related-log --report [--json]

Options:
  --item <title>     the grooming item, in its own words
  --opened <paths>   comma-separated files the groomer actually read
  --outcome <o>      changed | unchanged (default: unchanged)
  --hits <paths>     comma-separated top-5; default: run \`related --json <item>\`
  --note <text>      one line of context
  --path <file>      log file (default: docs/evals/related-outcomes.jsonl in this repo)
  --report           summarise the log
  --json             machine output
  -h, --help`

const DEFAULT_PATH = resolve(dirname(fileURLToPath(import.meta.url)), "..", "docs", "evals", "related-outcomes.jsonl")

function parseArgs(argv) {
  const options = { item: null, opened: [], hits: null, outcome: "unchanged", note: "", path: DEFAULT_PATH, report: false, json: false, help: false }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    const value = () => {
      const next = argv[++i]
      if (next === undefined) throw new Error(`${arg} needs a value`)
      return next
    }
    if (arg === "--item") options.item = value()
    else if (arg === "--opened") options.opened = value().split(",").map((s) => s.trim()).filter(Boolean)
    else if (arg === "--outcome") options.outcome = value()
    else if (arg === "--hits") options.hits = value().split(",").map((s) => s.trim()).filter(Boolean)
    else if (arg === "--note") options.note = value()
    else if (arg === "--path") options.path = value()
    else if (arg === "--report") options.report = true
    else if (arg === "--json") options.json = true
    else if (arg === "-h" || arg === "--help") options.help = true
    else throw new Error(`unknown option ${arg}`)
  }
  if (!["changed", "unchanged"].includes(options.outcome)) throw new Error("--outcome must be changed or unchanged")
  if (!options.report && !options.help && !options.item) throw new Error("--item is required unless --report")
  return options
}

function hitsFor(item) {
  const run = spawnSync("related", ["--json", item], { encoding: "utf8", timeout: 120000 })
  if (run.status !== 0) {
    process.stderr.write(`related-log: sweep unavailable (${String(run.stderr || run.status).trim().slice(0, 120)}); recording no hits\n`)
    return []
  }
  try {
    return (JSON.parse(run.stdout).results ?? []).map((row) => row.path)
  } catch {
    return []
  }
}

function main() {
  const options = parseArgs(process.argv.slice(2))
  if (options.help) {
    process.stdout.write(`${USAGE}\n`)
    return 0
  }

  if (options.report) {
    const text = existsSync(options.path) ? readFileSync(options.path, "utf8") : ""
    const { entries, invalid } = parseEntries(text)
    const summary = summarizeOutcomes(entries)
    if (options.json) {
      process.stdout.write(`${JSON.stringify({ path: options.path, ...summary, verdict: verdictLine(summary), invalid }, null, 2)}\n`)
      return 0
    }
    process.stdout.write(`log ${options.path}\n`)
    process.stdout.write(
      `sessions ${summary.sessions}  opened a hit ${summary.hit_sessions} (${Math.round(summary.hit_rate * 100)}%)  ` +
        `changed ${summary.changed}  changed via a hit ${summary.changed_via_hit}\n`,
    )
    for (const entry of entries.slice(-5)) {
      process.stdout.write(`  ${entry.at ?? "?"}  ${entry.outcome.padEnd(9)}  ${entry.item}${entry.opened.length ? `  opened ${entry.opened.length}` : ""}\n`)
    }
    for (const problem of invalid) process.stdout.write(`  invalid line ${problem.line}: ${problem.reason}\n`)
    process.stdout.write(`${verdictLine(summary)}\n`)
    return 0
  }

  const hits = options.hits ?? hitsFor(options.item)
  const entry = {
    at: new Date().toISOString(),
    item: options.item,
    hits,
    opened: options.opened,
    outcome: options.outcome,
    note: options.note,
  }
  mkdirSync(dirname(options.path), { recursive: true })
  appendFileSync(options.path, `${JSON.stringify(entry)}\n`)
  if (options.json) process.stdout.write(`${JSON.stringify(entry, null, 2)}\n`)
  else process.stdout.write(`logged ${options.outcome} · ${hits.length} hits · ${options.item}\n`)
  return 0
}

try {
  process.exit(main())
} catch (error) {
  process.stderr.write(`related-log: ${error.message}\n`)
  process.exit(1)
}
