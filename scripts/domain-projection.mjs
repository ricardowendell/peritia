#!/usr/bin/env node
// domain-projection.mjs — read-only CLI for confirmed domain projection
// (SPEC-0148 / #40). Reads Markdown only; never writes, calls a model or
// touches the network.

import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import {
  projectGlossaryTerms,
  renderDomainProjection,
  validateDomainMarkdown,
} from "./lib/domain-projection.mjs"

const USAGE = `Usage: node scripts/domain-projection.mjs --glossary <path> --consumer <name> [--confirmed-by <who>] [--source <path>] [--json]
       node scripts/domain-projection.mjs --domain <path> [--consumer <name>] [--json]

Project only human-confirmed domain terms/invariants/examples/bounded contexts
where a consumer benefits. Markdown remains the source and the CLI is read-only.
Exit 0 valid, 1 findings, 2 usage/read errors. No model or network.`

function parseArgs(argv) {
  const opts = { glossary: null, domain: null, consumer: null, confirmedBy: null, source: null, json: false }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h") return { help: true }
    if (arg === "--json") opts.json = true
    else if (["--glossary", "--domain", "--consumer", "--confirmed-by", "--source"].includes(arg)) {
      const value = argv[++i]
      if (!value || value.startsWith("--")) throw new Error(`${arg} requires a value`)
      if (arg === "--glossary") opts.glossary = value
      else if (arg === "--domain") opts.domain = value
      else if (arg === "--consumer") opts.consumer = value
      else if (arg === "--confirmed-by") opts.confirmedBy = value
      else opts.source = value
    } else {
      throw new Error(`unknown option ${arg}`)
    }
  }
  if ((opts.glossary && opts.domain) || (!opts.glossary && !opts.domain)) {
    throw new Error("provide exactly one of --glossary <path> or --domain <path>")
  }
  return opts
}

function main(argv) {
  const opts = parseArgs(argv)
  if (opts.help) {
    process.stdout.write(`${USAGE}\n`)
    return 0
  }
  const result = opts.glossary
    ? projectGlossaryTerms(readFileSync(resolve(opts.glossary), "utf8"), {
        consumer: opts.consumer,
        confirmed_by: opts.confirmedBy,
        source: opts.source ?? opts.glossary,
      })
    : validateDomainMarkdown(readFileSync(resolve(opts.domain), "utf8"), { consumer: opts.consumer })
  if (opts.json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
  else process.stdout.write(renderDomainProjection(result))
  return result.ok ? 0 : 1
}

try {
  process.exitCode = main(process.argv.slice(2))
} catch (cause) {
  process.stderr.write(`domain-projection: ${cause.message}\n`)
  process.exitCode = 2
}
