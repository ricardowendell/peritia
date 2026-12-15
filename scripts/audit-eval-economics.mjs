#!/usr/bin/env node
// audit-eval-economics.mjs — read-only economics audit over stored eval runs.
//
// Reads eval run artifacts only (manifest.json and cases/*/result.json), never
// transcripts, pdlc `runs/metrics`, a model or the network. Output is derived
// aggregates plus an inventory digest; unavailable telemetry is `unknown`.

import { createHash } from "node:crypto"
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs"
import { homedir } from "node:os"
import { join, resolve } from "node:path"
import { analyzeEvaluationEconomics } from "./lib/eval-economics.mjs"

const USAGE = `Usage: node scripts/audit-eval-economics.mjs [--store <eval-store>] [--json]

Read-only model-free audit of stored eval runs. Default store:
~/.local/share/opencode/evals/runs. Missing store or telemetry is reported as
unknown (exit 0); no artifacts are modified and pdlc runs/metrics are out of
scope.
`

const DEFAULT_STORE = join(homedir(), ".local", "share", "opencode", "evals", "runs")

function option(argv, name) {
  const i = argv.indexOf(name)
  if (i < 0) return null
  const value = argv[i + 1]
  if (!value || value.startsWith("--")) throw new Error(`${name} requires a value`)
  return value
}

function readJson(file) {
  try {
    return { ok: true, value: JSON.parse(readFileSync(file, "utf8")) }
  } catch {
    return { ok: false, value: null }
  }
}

export function readEvalStore(store) {
  if (!existsSync(store) || !statSync(store).isDirectory()) {
    return {
      present: false,
      store,
      runs: [],
      snapshot: { present: false, store, runs: 0, manifestFiles: 0, resultFiles: 0, unreadableFiles: 0, inventoryDigest: null },
    }
  }
  const hash = createHash("sha256")
  const runs = []
  let manifestFiles = 0
  let resultFiles = 0
  let unreadableFiles = 0
  const runNames = readdirSync(store, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
  for (const name of runNames) {
    const dir = join(store, name)
    let manifest = null
    const manifestPath = join(dir, "manifest.json")
    if (existsSync(manifestPath)) {
      manifestFiles++
      const read = readJson(manifestPath)
      if (read.ok) {
        manifest = read.value
        hash.update(name)
        hash.update("\0manifest\0")
        hash.update(readFileSync(manifestPath))
        hash.update("\0")
      } else {
        unreadableFiles++
      }
    }
    const cases = []
    const casesDir = join(dir, "cases")
    if (existsSync(casesDir) && statSync(casesDir).isDirectory()) {
      const caseNames = readdirSync(casesDir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort()
      for (const caseName of caseNames) {
        const resultPath = join(casesDir, caseName, "result.json")
        if (!existsSync(resultPath)) continue
        resultFiles++
        const read = readJson(resultPath)
        if (read.ok) {
          cases.push(read.value)
          hash.update(name)
          hash.update("\0case\0")
          hash.update(caseName)
          hash.update("\0")
          hash.update(readFileSync(resultPath))
          hash.update("\0")
        } else {
          unreadableFiles++
        }
      }
    }
    runs.push({ manifest, cases })
  }
  return {
    present: true,
    store,
    runs,
    snapshot: {
      present: true,
      store,
      runs: runs.length,
      manifestFiles,
      resultFiles,
      unreadableFiles,
      inventoryDigest: `sha256:${hash.digest("hex")}`,
    },
  }
}

function summarizeHuman(report) {
  const lines = []
  const snap = report.snapshot
  lines.push(`store: ${snap.store}`)
  if (!snap.present) {
    lines.push("store present: no (metrics are unknown; this is an audit finding, not a failure)")
    for (const reason of report.unknown) lines.push(`unknown: ${reason}`)
    return lines.join("\n")
  }
  lines.push(
    `runs=${report.inventory.runs} completed=${report.inventory.completedRuns} caseResults=${report.inventory.caseResults} digest=${snap.inventoryDigest}`,
  )
  const o = report.outcomes
  lines.push(
    `draws=${o.draws} clean=${o.clean} passed=${o.passed} failed=${o.failed} infrastructure=${o.infrastructure} contaminated=${o.contaminated} aborted=${o.aborted} retried=${o.retried}`,
  )
  const d = report.costs.drawDurationMs
  lines.push(
    d.known ? `drawDurationMs: count=${d.count} median=${d.median} p95=${d.p95}` : "drawDurationMs: unknown (not recorded)",
  )
  const w = report.costs.runWallMs
  lines.push(w.known ? `runWallMs: count=${w.count} median=${w.median} p95=${w.p95}` : "runWallMs: unknown (not recorded)")
  lines.push(
    report.costs.tokens.total === null
      ? "tokens: unknown (not recorded)"
      : `tokens: total=${report.costs.tokens.total} knownDraws=${report.costs.tokens.drawsKnown} unknownDraws=${report.costs.tokens.drawsUnknown}`,
  )
  lines.push(
    `identity: groups=${report.identity.uniqueGroups} repeatedGroups=${report.identity.repeatedGroups} extraDraws=${report.identity.repeatedExtraDraws}`,
  )
  lines.push(`lowDiscriminatingCases=${report.comparison.lowDiscriminating.length}`)
  for (const reason of report.unknown) lines.push(`unknown: ${reason}`)
  return lines.join("\n")
}

function main(argv) {
  if (argv.includes("--help") || argv.includes("-h")) {
    process.stdout.write(USAGE)
    return 0
  }
  const json = argv.includes("--json")
  const requested = option(argv, "--store")
  const store = resolve(requested ?? DEFAULT_STORE)
  const read = readEvalStore(store)
  const report = analyzeEvaluationEconomics({ runs: read.runs, snapshot: read.snapshot })
  if (!read.present) report.unknown.unshift("eval-store-missing")
  if (json) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
  } else {
    process.stdout.write(`${summarizeHuman(report)}\n`)
  }
  return 0
}

try {
  process.exitCode = main(process.argv.slice(2))
} catch (error) {
  process.stderr.write(`audit-eval-economics: ${error.message}\n`)
  process.exitCode = 2
}
