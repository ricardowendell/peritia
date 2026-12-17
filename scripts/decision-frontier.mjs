#!/usr/bin/env node
// decision-frontier.mjs — read-only validator/projection for a persisted
// DecisionFrontier and its SpecReadinessReport bridge (SPEC-0147). No writes,
// model or network.

import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { applyFrontierToReadiness, projectUnresolvedQuestions, renderDecisionFrontier, validateDecisionFrontier } from "./lib/decision-frontier.mjs"
import { evaluateSpecReadiness, projectSpecContract } from "./lib/spec-contract.mjs"

const USAGE = `Usage: node scripts/decision-frontier.mjs --frontier <path> [--spec <path>] [--spec-id <id>] [--json]

Validate a narrow DecisionFrontier, project its OpenQuestionSet and optionally
apply unresolved blocking nodes to a spec's SpecReadinessReport copy. Exit 0
valid (readiness status is data), 1 findings, 2 usage/read errors. Read-only:
no writes, model or network.`

function parseArgs(argv) {
  const opts = { frontier: null, spec: null, specId: null, json: false }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h") return { help: true }
    if (arg === "--json") opts.json = true
    else if (arg === "--frontier" || arg === "--spec" || arg === "--spec-id") {
      const value = argv[++i]
      if (!value || value.startsWith("--")) throw new Error(`${arg} requires a value`)
      if (arg === "--frontier") opts.frontier = value
      else if (arg === "--spec") opts.spec = value
      else opts.specId = value
    } else {
      throw new Error(`unknown option ${arg}`)
    }
  }
  if (!opts.frontier) throw new Error("--frontier <path> is required")
  return opts
}

function readJson(file) {
  return JSON.parse(readFileSync(resolve(file), "utf8"))
}

function main(argv) {
  const opts = parseArgs(argv)
  if (opts.help) {
    process.stdout.write(`${USAGE}\n`)
    return 0
  }
  const frontier = readJson(opts.frontier)
  const specId = opts.specId ?? null
  const checked = validateDecisionFrontier(frontier, { specId })
  const projection = checked.ok ? projectUnresolvedQuestions(checked.frontier) : { open_questions: null }
  let readiness = null
  if (checked.ok && opts.spec) {
    const specText = readFileSync(resolve(opts.spec), "utf8")
    const contract = projectSpecContract(specText, { path: opts.spec })
    const resolvedSpecId = specId ?? contract.spec.id ?? null
    const baseReadiness = evaluateSpecReadiness(contract)
    readiness = applyFrontierToReadiness(baseReadiness, checked.frontier, { specId: resolvedSpecId })
  }
  const result = {
    ok: checked.ok,
    findings: checked.findings,
    frontier: checked.frontier,
    open_questions: projection.open_questions,
    ...(readiness ? { readiness } : {}),
  }
  if (opts.json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
  else process.stdout.write(renderDecisionFrontier(result))
  return result.ok ? 0 : 1
}

try {
  process.exitCode = main(process.argv.slice(2))
} catch (cause) {
  process.stderr.write(`decision-frontier: ${cause.message}\n`)
  process.exitCode = 2
}
