#!/usr/bin/env node
// check-discovery-protocol.mjs — read-only validator for the discovery corpus
// and recorded transcripts. No writes, no model, no network.

import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { checkDiscoveryRecord, validateScenarioCorpus } from "./lib/discovery-protocol.mjs"

const USAGE = `Usage: node scripts/check-discovery-protocol.mjs [--corpus <path>] [--transcript <path>]... [--json]

Validate the frozen discovery scenario corpus (default
docs/analysis/discovery/scenarios.json) and optionally one or more recorded
transcripts against their scenario. Read-only; no model or network.
Exit 0 when valid, 1 for findings, 2 for usage/read/JSON errors.`

function parseArgs(argv) {
  const opts = { corpus: "docs/analysis/discovery/scenarios.json", transcripts: [], json: false }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h") return { help: true }
    if (arg === "--json") {
      opts.json = true
    } else if (arg === "--corpus" || arg === "--transcript") {
      const value = argv[++i]
      if (!value || value.startsWith("--")) throw new Error(`${arg} requires a path`)
      if (arg === "--corpus") opts.corpus = value
      else opts.transcripts.push(value)
    } else {
      throw new Error(`unknown option ${arg}`)
    }
  }
  return opts
}

function readJson(path) {
  const text = readFileSync(resolve(path), "utf8")
  return JSON.parse(text)
}

function main(argv) {
  const opts = parseArgs(argv)
  if (opts.help) {
    process.stdout.write(`${USAGE}\n`)
    return 0
  }
  const corpus = readJson(opts.corpus)
  const corpusResult = validateScenarioCorpus(corpus)
  const transcripts = opts.transcripts.map((path) => {
    const transcript = readJson(path)
    const result = checkDiscoveryRecord(corpus, transcript)
    return {
      path,
      id: transcript?.id ?? null,
      scenario_id: transcript?.scenario_id ?? null,
      ok: result.ok,
      errors: result.errors,
    }
  })
  const ok = corpusResult.ok && transcripts.every((item) => item.ok)
  const allErrors = [...corpusResult.errors, ...transcripts.flatMap((item) => item.errors)]
  if (opts.json) {
    process.stdout.write(
      `${JSON.stringify(
        {
          ok,
          corpus: { path: opts.corpus, ok: corpusResult.ok, errors: corpusResult.errors },
          transcripts,
          summary: { errors: allErrors.length, transcripts: transcripts.length },
        },
        null,
        2,
      )}\n`,
    )
  } else {
    for (const error of corpusResult.errors) {
      process.stdout.write(`error ${opts.corpus}: ${error.path} ${error.code} — ${error.message}\n`)
    }
    for (const item of transcripts) {
      for (const error of item.errors) {
        process.stdout.write(`error ${item.path}: ${error.path} ${error.code} — ${error.message}\n`)
      }
    }
    if (ok) {
      process.stdout.write(
        `ok ${opts.corpus} (${corpus.scenarios?.length ?? 0} scenarios)${transcripts.length ? ` and ${transcripts.length} transcript(s)` : ""}\n`,
      )
    }
  }
  return ok ? 0 : 1
}

try {
  process.exitCode = main(process.argv.slice(2))
} catch (error) {
  process.stderr.write(`check-discovery-protocol: ${error.message}\n`)
  process.exitCode = 2
}
