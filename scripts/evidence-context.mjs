#!/usr/bin/env node
// evidence-context.mjs — thin read-only CLI for evidence discovery, assurance
// queries and bounded handover context (SPEC-0191 / #118).
//
// Forwards parsed options to the read-only composition in
// scripts/lib/evidence-context.mjs. No writes, store initialization, check
// execution, model, network or flag rewriting. Exit semantics: 0 query
// completed with no findings (explicit unknown/stale/pending states are data),
// 1 explicit findings/missing/corrupt/invalid, 2 usage/read/parse error; never
// approval or an enforced gate allow.

import { queryEvidence } from "./lib/evidence-context.mjs"

const VERBS = new Set(["status", "list", "show", "explain", "pending", "context"])

const USAGE = `Usage: node scripts/evidence-context.mjs <verb> [options]

Read-only evidence discovery, assurance queries and bounded handover context
over the project-local evidence store. Never writes, initializes, executes
checks, calls a model or touches the network; results are assessment data, never
approval or an enforced gate allow.

Verbs:
  status   store/run summary, current context state and required unknowns
  list     list stored runs with stable ids/filters/limits
  show     show one stored run (--run required)
  explain  bidirectional obligation/binding/predicate/observation/receipt/assessment trace (--run required)
  pending  pending obligations over explicit AC/OB/REASONS obligations and approved manual bindings
  context  bounded handover context with deterministic byte/char cap and preserved required unknowns

Options:
  --project <dir>      explicit project root (default cwd through read-only root observation)
  --run <run-id>       run id filter / required for show and explain
  --spec <id>          filter runs by packet spec id
  --task <id>          filter obligations by task tag
  --obligation <id>    filter explain/pending/context to one obligation
  --predicate <id>     filter explain/pending/context to one predicate
  --current <file>     explicit current subject/policy/spec/authority/obligations JSON
  --limit <n>          stored run listing limit (1..5000)
  --max-bytes <n>      bounded context cap in UTF-8 bytes (context only; default 4096)
  --max-chars <n>      bounded context cap in Unicode characters (context only)
  --json               deterministic JSON output (default Markdown)
  --help, -h           show help

Exit codes: 0 completed/no findings (unknown/stale/pending explicit data),
1 explicit findings/missing/corrupt/invalid, 2 usage/read/parse error.
`

const VALUE_OPTIONS = new Set([
  "--project",
  "--current",
  "--run",
  "--spec",
  "--task",
  "--limit",
  "--max-bytes",
  "--max-chars",
  "--obligation",
  "--predicate",
])

const ALLOWED = {
  status: new Set(["--project", "--current"]),
  list: new Set(["--project", "--current", "--run", "--spec", "--limit"]),
  show: new Set(["--project", "--current", "--run"]),
  explain: new Set(["--project", "--current", "--run", "--obligation", "--predicate"]),
  pending: new Set([
    "--project",
    "--current",
    "--run",
    "--spec",
    "--task",
    "--obligation",
    "--predicate",
  ]),
  context: new Set([
    "--project",
    "--current",
    "--run",
    "--spec",
    "--task",
    "--obligation",
    "--predicate",
    "--max-bytes",
    "--max-chars",
  ]),
}

const INT_OPTIONS = new Set(["--limit", "--max-bytes", "--max-chars"])

function fail(message) {
  process.stderr.write(`evidence-context: ${message}\n`)
  return 2
}

function parseIntegerOption(name, value) {
  if (!/^\d+$/.test(value)) return { ok: false, error: `${name} requires a positive integer` }
  const number = Number(value)
  if (!Number.isSafeInteger(number) || number < 1) {
    return { ok: false, error: `${name} requires a positive integer` }
  }
  return { ok: true, value: number }
}

function main(argv) {
  if (argv.length === 0) return fail("missing verb (expected status, list, show, explain, pending or context)")
  if (argv[0] === "--help" || argv[0] === "-h") {
    process.stdout.write(USAGE)
    return 0
  }
  const verb = argv[0]
  if (!VERBS.has(verb)) {
    return fail(`unknown verb '${verb}' (expected status, list, show, explain, pending or context)`)
  }
  const args = argv.slice(1)
  if (args.includes("--help") || args.includes("-h")) {
    process.stdout.write(USAGE)
    return 0
  }
  const options = {
    verb,
    project: null,
    currentFile: null,
    run: null,
    spec: null,
    task: null,
    obligation: null,
    predicate: null,
    limit: null,
    maxBytes: null,
    maxChars: null,
    json: false,
  }
  const seen = new Set()
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index]
    if (arg === "--json") {
      if (seen.has(arg)) return fail(`duplicate option '${arg}'`)
      seen.add(arg)
      options.json = true
      continue
    }
    if (arg.startsWith("-")) {
      if (!VALUE_OPTIONS.has(arg)) return fail(`unknown option '${arg}' for evidence ${verb}`)
      if (
        !Object.prototype.hasOwnProperty.call(ALLOWED, verb) ||
        !ALLOWED[verb].has(arg)
      ) {
        return fail(`option '${arg}' is not supported for evidence ${verb}`)
      }
      if (seen.has(arg)) return fail(`duplicate option '${arg}'`)
      seen.add(arg)
      const raw = args[index + 1]
      if (raw === undefined || raw.startsWith("--")) return fail(`${arg} requires a value`)
      index += 1
      if (INT_OPTIONS.has(arg)) {
        const parsed = parseIntegerOption(arg, raw)
        if (!parsed.ok) return fail(parsed.error)
        if (arg === "--limit") options.limit = parsed.value
        else if (arg === "--max-bytes") options.maxBytes = parsed.value
        else options.maxChars = parsed.value
      } else if (arg === "--project") options.project = raw
      else if (arg === "--current") options.currentFile = raw
      else if (arg === "--run") options.run = raw
      else if (arg === "--spec") options.spec = raw
      else if (arg === "--task") options.task = raw
      else if (arg === "--obligation") options.obligation = raw
      else if (arg === "--predicate") options.predicate = raw
      continue
    }
    return fail(`unexpected argument '${arg}' for evidence ${verb}`)
  }
  const outcome = queryEvidence({ ...options, cwd: process.cwd() })
  if (outcome.stderr) process.stderr.write(outcome.stderr)
  if (outcome.stdout) process.stdout.write(outcome.stdout)
  return outcome.exitCode
}

try {
  process.exitCode = main(process.argv.slice(2))
} catch (error) {
  process.stderr.write(`evidence-context: ${error && error.message ? error.message : "unexpected error"}\n`)
  process.exitCode = 2
}
