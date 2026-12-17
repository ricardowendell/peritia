#!/usr/bin/env node
// adr-transaction.mjs — optional transactional ADR/index helper (SPEC-0146).
// Dry-run by default; --apply writes the new ADR first, updates a superseded
// old status second and appends the index last, rolling back every earlier
// write on failure. No model, network or hidden second writer.

import {
  existsSync,
  readFileSync,
  readdirSync,
  unlinkSync,
  writeFileSync,
} from "node:fs"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { planAdrRecording } from "./lib/decision-integrity.mjs"

const USAGE = `Usage: node scripts/adr-transaction.mjs --decisions-dir <dir> --input <decision.json> [--date YYYY-MM-DD] [--apply] [--json]

Validate a DecisionRecord and plan (default dry-run) or apply atomically an ADR
record: new ADR first, superseded old status second, append-only index last,
with rollback of all earlier writes on failure. Exit 0 valid/applied, 1
findings, 2 usage/read errors. No model or network.`

function parseArgs(argv) {
  const opts = { decisionsDir: null, input: null, date: null, apply: false, json: false }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h") return { help: true }
    if (arg === "--apply") opts.apply = true
    else if (arg === "--json") opts.json = true
    else if (arg === "--decisions-dir" || arg === "--input" || arg === "--date") {
      const value = argv[++i]
      if (!value || value.startsWith("--")) throw new Error(`${arg} requires a value`)
      if (arg === "--decisions-dir") opts.decisionsDir = value
      else if (arg === "--input") opts.input = value
      else opts.date = value
    } else {
      throw new Error(`unknown option ${arg}`)
    }
  }
  if (!opts.decisionsDir) throw new Error("--decisions-dir <dir> is required")
  if (!opts.input) throw new Error("--input <decision.json> is required")
  return opts
}

function readDirFiles(decisionsDir, fsOps) {
  const files = {}
  for (const name of fsOps.readdirSync(decisionsDir)) {
    if (name === "README.md" || /^ADR-\d{4}-[a-z0-9-]+\.md$/.test(name)) {
      files[name] = fsOps.readFileSync(join(decisionsDir, name), "utf8")
    }
  }
  return files
}

/**
 * Validate/plan and optionally apply an ADR recording transaction. Exposed for
 * tests; `fs` lets a caller inject a failing writer to prove rollback.
 */
export function recordAdr({ decisionsDir, input, date = null, apply = false, fs = {} } = {}) {
  const fsOps = {
    existsSync,
    readFileSync,
    readdirSync,
    writeFileSync,
    unlinkSync,
    ...fs,
  }
  const files = readDirFiles(decisionsDir, fsOps)
  const planned = planAdrRecording({ files, input, date: date ?? input?.date ?? null })
  if (!planned.ok) return { ok: false, findings: planned.findings, applied: false, rolled_back: false, plan: null }
  if (!apply) return { ok: true, findings: [], applied: false, rolled_back: false, plan: planned.plan }
  const applied = []
  try {
    for (const write of planned.plan.writes) {
      const path = join(decisionsDir, write.path)
      if (write.kind === "create") {
        applied.push({ kind: "create", path })
        fsOps.writeFileSync(path, write.content, "utf8")
      } else {
        const original = fsOps.readFileSync(path, "utf8")
        applied.push({ kind: "modify", path, original })
        fsOps.writeFileSync(path, write.content, "utf8")
      }
    }
  } catch (cause) {
    let rollbackFailed = false
    for (const action of [...applied].reverse()) {
      if (action.kind === "create") {
        try {
          if (!fsOps.existsSync(action.path)) continue
          fsOps.unlinkSync(action.path)
        } catch {
          rollbackFailed = true
        }
      } else {
        try {
          const current = fsOps.readFileSync(action.path, "utf8")
          if (current === action.original) continue
          fsOps.writeFileSync(action.path, action.original, "utf8")
        } catch {
          rollbackFailed = true
        }
      }
    }
    const findings = [{ level: "error", code: "apply-failed", path: "transaction", message: cause.message }]
    if (rollbackFailed) {
      findings.push({
        level: "error",
        code: "rollback-failed",
        path: "transaction",
        message: "rollback could not restore every earlier write",
      })
    }
    return {
      ok: false,
      findings,
      applied: false,
      rolled_back: !rollbackFailed,
      plan: planned.plan,
    }
  }
  return {
    ok: true,
    findings: [],
    applied: true,
    rolled_back: false,
    plan: planned.plan,
    written: planned.plan.writes.map((write) => write.path),
  }
}

function render(result) {
  const lines = []
  if (result.plan) {
    const { plan } = result
    lines.push(
      `ADR transaction ${plan.id} ${plan.title} — ${result.ok ? (result.applied ? "APPLIED" : "DRY-RUN OK") : "FINDINGS"}`,
      `writes: ${plan.writes.map((write) => `${write.kind} ${write.path}`).join(", ")}`,
    )
  } else {
    lines.push(`ADR transaction — FINDINGS`)
  }
  for (const finding of result.findings) lines.push(`[${finding.level}] ${finding.code} ${finding.path} — ${finding.message}`)
  if (result.rolled_back) lines.push("rolled back: true")
  if (result.findings.length === 0) lines.push("no findings")
  return `${lines.join("\n")}\n`
}

function main(argv) {
  const opts = parseArgs(argv)
  if (opts.help) {
    process.stdout.write(`${USAGE}\n`)
    return 0
  }
  const input = JSON.parse(readFileSync(resolve(opts.input), "utf8"))
  const result = recordAdr({
    decisionsDir: resolve(opts.decisionsDir),
    input,
    date: opts.date ?? input?.date ?? null,
    apply: opts.apply,
  })
  if (opts.json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
  else process.stdout.write(render(result))
  return result.ok ? 0 : 1
}

const invokedDirectly =
  typeof process.argv[1] === "string" && resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (invokedDirectly) {
  try {
    process.exitCode = main(process.argv.slice(2))
  } catch (cause) {
    process.stderr.write(`adr-transaction: ${cause.message}\n`)
    process.exitCode = 2
  }
}
