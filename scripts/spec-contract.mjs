#!/usr/bin/env node
// spec-contract.mjs — read-only CLI for the deterministic spec projection and
// proportional readiness report (SPEC-0139 / ADR-0005). It never writes the
// spec, flips status or authorizes execution.

import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import {
  evaluateSpecReadiness,
  projectSpecContract,
  renderSpecContract,
  renderSpecReadiness,
} from "./lib/spec-contract.mjs"

const USAGE = `Usage: node scripts/spec-contract.mjs --spec <path> [--json]

Project existing spec Markdown/frontmatter into a read-only SpecContract and
SpecReadinessReport. --json prints {contract, readiness}; the default prints
human summaries. Exit 0 for a valid projection (readiness status is data), 2 for
usage, read or malformed-spec errors. This command never writes or changes
status.`

function main(argv) {
  if (argv.includes("--help") || argv.includes("-h")) {
    process.stdout.write(`${USAGE}\n`)
    return 0
  }
  const index = argv.indexOf("--spec")
  const specArg = index >= 0 ? argv[index + 1] : null
  if (!specArg || specArg.startsWith("--")) {
    process.stderr.write("spec-contract: --spec <path> is required\n")
    return 2
  }
  const allowed = new Set(["--spec", specArg, "--json"])
  if (argv.some((arg) => !allowed.has(arg))) {
    process.stderr.write("spec-contract: unknown option\n")
    return 2
  }
  const path = resolve(specArg)
  const text = readFileSync(path, "utf8")
  const contract = projectSpecContract(text, { path: specArg })
  const readiness = evaluateSpecReadiness(contract)
  if (argv.includes("--json")) {
    process.stdout.write(`${JSON.stringify({ contract, readiness }, null, 2)}\n`)
  } else {
    process.stdout.write(renderSpecContract(contract))
    process.stdout.write(renderSpecReadiness(readiness))
  }
  return 0
}

try {
  process.exitCode = main(process.argv.slice(2))
} catch (error) {
  process.stderr.write(`spec-contract: ${error.message}\n`)
  process.exitCode = 2
}
