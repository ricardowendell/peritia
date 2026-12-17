#!/usr/bin/env node
// experiment-contract.mjs — thin read-only entry for the portable experiment
// contract verifier (SPEC-0170 / #93). Reads contract/run JSON only, prints
// deterministic JSON or text (including computed digests) and never writes
// files, executes commands, calls a model or touches the network.

import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import {
  renderExperimentContract,
  validateExperimentContract,
} from "../src/capabilities/exploration/experiment-contract.ts"

const USAGE = `Usage: node scripts/experiment-contract.mjs <contract.json> [--json]
       node scripts/experiment-contract.mjs --contract <contract.json> [--run <run.json>]... [--json]

Validate the structural integrity of a versioned experiment contract (v1) and
optional recorded run JSON appended to its runs in memory. Output is
deterministic JSON or text and prints computed freeze digests to stdout only.
Structural validation is E0 evidence; it never claims scientific validity.
Exit 0 valid/no blocking findings, 1 structural findings, 2 usage/read/parse
errors. No writes, filesystem mutation, command execution, shell, model or
network access.`

function parseArgs(argv) {
  const opts = { contract: null, runs: [], json: false }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h") return { help: true }
    if (arg === "--json") {
      opts.json = true
    } else if (arg === "--contract") {
      const value = argv[++i]
      if (!value || value.startsWith("--")) throw new Error("--contract requires a value")
      opts.contract = value
    } else if (arg === "--run") {
      const value = argv[++i]
      if (!value || value.startsWith("--")) throw new Error("--run requires a value")
      opts.runs.push(value)
    } else if (arg.startsWith("-")) {
      throw new Error(`unknown option ${arg}`)
    } else if (opts.contract === null) {
      opts.contract = arg
    } else {
      throw new Error(`unexpected argument ${arg}`)
    }
  }
  if (!opts.contract) throw new Error("contract path is required")
  return opts
}

function readJson(path) {
  const file = resolve(path)
  return JSON.parse(readFileSync(file, "utf8"))
}

function withRuns(contract, runPaths) {
  if (runPaths.length === 0) return contract
  const extra = []
  for (const runPath of runPaths) {
    const value = readJson(runPath)
    if (Array.isArray(value)) extra.push(...value)
    else extra.push(value)
  }
  if (!contract || typeof contract !== "object" || Array.isArray(contract)) return contract
  const existing = Array.isArray(contract.runs) ? contract.runs : []
  return { ...contract, runs: [...existing, ...extra] }
}

function main(argv) {
  const opts = parseArgs(argv)
  if (opts.help) {
    process.stdout.write(`${USAGE}\n`)
    return 0
  }
  const contract = withRuns(readJson(opts.contract), opts.runs)
  const result = validateExperimentContract(contract)
  if (opts.json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
  else process.stdout.write(renderExperimentContract(result))
  return result.ok ? 0 : 1
}

try {
  process.exitCode = main(process.argv.slice(2))
} catch (error) {
  process.stderr.write(`experiment-contract: ${error.message}\n`)
  process.exitCode = 2
}
