#!/usr/bin/env node
// run-conformance.mjs — offline conformance and startup comparison for the
// SPEC-0125 language spike. Runs the JS baseline, strict TS candidate and
// bounded Rust candidate on identical frozen JSON fixtures. Read-only: Rust
// build output goes to a temporary target directory that is removed; no model,
// network, dependency install or fixture mutation.

import { createHash } from "node:crypto"
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { spawnSync } from "node:child_process"

const HERE = dirname(fileURLToPath(import.meta.url))
const MANIFEST = join(HERE, "manifest.json")
const BASELINE = join(HERE, "baseline.mjs")
const TS = join(HERE, "candidate.ts")
const RUST_DIR = join(HERE, "rust-assessor")
const TIMING_RUNS = 5
const TIMING_FIXTURE = "valid-ready"

function sha256(text) {
  return `sha256:${createHash("sha256").update(text).digest("hex")}`
}

function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`
  if (value && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`)
      .join(",")}}`
  }
  return JSON.stringify(value)
}

function percentile(sorted, p) {
  if (!sorted.length) return null
  const index = Math.max(0, Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1))
  return sorted[index]
}

function timed(args, options = {}) {
  const started = process.hrtime.bigint()
  const result = spawnSync(args[0], args.slice(1), { encoding: "utf8", timeout: 120000, ...options })
  const durationMs = Number(process.hrtime.bigint() - started) / 1e6
  return { result, durationMs }
}

function runJson(command, args, options = {}) {
  const run = timed([command, ...args], options)
  if (run.result.status !== 0) {
    return {
      available: true,
      ok: false,
      error: (run.result.stderr || run.result.stdout || `exit ${run.result.status}`).trim(),
      durationMs: run.durationMs,
    }
  }
  try {
    return { available: true, ok: true, value: JSON.parse(run.result.stdout), durationMs: run.durationMs }
  } catch (error) {
    return { available: true, ok: false, error: `invalid JSON: ${error.message}`, durationMs: run.durationMs }
  }
}

function commandVersion(command, args) {
  const result = spawnSync(command, args, { encoding: "utf8" })
  if (result.error || result.status !== 0) return null
  return (result.stdout || result.stderr).trim().split("\n")[0] ?? null
}

function same(a, b) {
  return JSON.stringify(a) === JSON.stringify(b)
}

function main() {
  const json = process.argv.includes("--json")
  const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"))
  const targets = new Map()
  const fixtureErrors = []
  for (const entry of manifest.fixtures) {
    const file = join(HERE, entry.file)
    if (!existsSync(file)) {
      fixtureErrors.push(`${entry.id}: missing ${entry.file}`)
      continue
    }
    const text = readFileSync(file, "utf8")
    if (sha256(text) !== entry.input_digest) fixtureErrors.push(`${entry.id}: input digest mismatch`)
    if (sha256(canonical(entry.expected)) !== entry.expected_digest) {
      fixtureErrors.push(`${entry.id}: expected output digest mismatch`)
    }
    targets.set(entry.id, file)
  }
  if (fixtureErrors.length) {
    process.stderr.write(`fixture errors:\n${fixtureErrors.join("\n")}\n`)
    process.exit(1)
  }

  const rustTarget = mkdtempSync(join(tmpdir(), "language-readiness-rust-"))
  let rustCandidate = { available: false, reason: "toolchain-missing" }
  let rustBuildMs = null
  const rustBuildStarted = process.hrtime.bigint()
  const cargoVersion = commandVersion("cargo", ["--version"])
  if (cargoVersion) {
    const built = timed(
      ["cargo", "build", "--offline", "--locked", "--quiet"],
      { cwd: RUST_DIR, env: { ...process.env, CARGO_TARGET_DIR: rustTarget } },
    )
    rustBuildMs = built.durationMs
    if (built.result.status === 0) {
      rustCandidate = { available: true, binary: join(rustTarget, "debug", "readiness-assessor") }
    } else {
      rustCandidate = {
        available: false,
        reason: `build-failed: ${(built.result.stderr || built.result.stdout || "").trim().split("\n").slice(-3).join(" ")}`,
      }
    }
  }

  const nodeVersion = commandVersion(process.execPath, ["--version"])
  const tscVersion = commandVersion("tsc", ["--version"])
  const candidates = {
    js: { available: true, version: nodeVersion, command: () => [process.execPath, BASELINE] },
    ts: { available: true, version: nodeVersion, command: () => [process.execPath, TS] },
    rust: {
      available: rustCandidate.available,
      version: cargoVersion,
      command: rustCandidate.available ? () => [rustCandidate.binary] : null,
      ...(rustCandidate.available ? {} : { reason: rustCandidate.reason }),
    },
  }

  // Probe TS runtime availability once; report unavailable instead of fake data.
  const tsProbe = runJson(process.execPath, [TS, targets.get("valid-ready")])
  if (!tsProbe.ok) {
    candidates.ts.available = false
    candidates.ts.reason = `runtime-failed: ${tsProbe.error}`
  }

  const rows = []
  let mismatches = 0
  for (const entry of manifest.fixtures) {
    const file = targets.get(entry.id)
    const row = { id: entry.id, expected: entry.expected, candidates: {} }
    for (const [name, candidate] of Object.entries(candidates)) {
      if (!candidate.available) {
        row.candidates[name] = { available: false, ok: null, reason: candidate.reason ?? "unavailable" }
        continue
      }
      const run = runJson(candidate.command()[0], candidate.command().slice(1).concat(file))
      const passed = run.ok && same(run.value, entry.expected)
      if (!passed) mismatches++
      row.candidates[name] = {
        available: true,
        ok: passed,
        actual: run.ok ? run.value : null,
        ...(run.ok ? {} : { error: run.error }),
        durationMs: Number(run.durationMs.toFixed(3)),
      }
    }
    rows.push(row)
  }

  const timing = {}
  const timingFile = targets.get(TIMING_FIXTURE)
  for (const [name, candidate] of Object.entries(candidates)) {
    if (!candidate.available) {
      timing[name] = { available: false, reason: candidate.reason ?? "unavailable", runs: 0 }
      continue
    }
    const samples = []
    let allOk = true
    for (let i = 0; i < TIMING_RUNS; i++) {
      const run = runJson(candidate.command()[0], candidate.command().slice(1).concat(timingFile))
      samples.push(run.durationMs)
      if (!run.ok || !same(run.value, manifest.fixtures.find((f) => f.id === TIMING_FIXTURE).expected)) allOk = false
    }
    const sorted = [...samples].sort((a, b) => a - b)
    timing[name] = {
      available: true,
      runs: TIMING_RUNS,
      medianMs: Number(percentile(sorted, 0.5).toFixed(3)),
      p95Ms: Number(percentile(sorted, 0.95).toFixed(3)),
      minMs: Number(sorted[0].toFixed(3)),
      maxMs: Number(sorted[sorted.length - 1].toFixed(3)),
      allOk,
      samplesMs: samples.map((value) => Number(value.toFixed(3))),
    }
  }

  rmSync(rustTarget, { recursive: true, force: true })

  const report = {
    schema_version: 1,
    contract: manifest.contract,
    fixtureCount: manifest.fixtures.length,
    inputDigestsVerified: true,
    versions: {
      node: nodeVersion,
      cargo: cargoVersion,
      tsc: tscVersion,
      typecheck: tscVersion
        ? { available: true, version: tscVersion }
        : { available: false, reason: "tsc not installed; Node 24 type stripping runs the TS candidate without type-checking" },
    },
    rustBuildMs: rustBuildMs === null ? null : Number(rustBuildMs.toFixed(3)),
    candidates: Object.fromEntries(
      Object.entries(candidates).map(([name, candidate]) => [
        name,
        {
          available: candidate.available,
          version: candidate.version ?? null,
          ...(candidate.reason ? { reason: candidate.reason } : {}),
        },
      ]),
    ),
    timing,
    mismatches,
    rows,
  }

  if (json) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
  } else {
    process.stdout.write(`fixtures: ${report.fixtureCount}; mismatches: ${mismatches}\n`)
    for (const [name, info] of Object.entries(report.candidates)) {
      const vote = rows.every((row) => row.candidates[name].ok === true)
        ? "conform"
        : rows.every((row) => row.candidates[name].ok === null)
          ? "unavailable"
          : "mismatch"
      const t = timing[name]
      const timeText = t.available
        ? `median ${t.medianMs} ms p95 ${t.p95Ms} ms (${t.runs} runs)`
        : `unknown (${t.reason})`
      process.stdout.write(`${name}: ${vote}; ${timeText}\n`)
    }
    if (!tscVersion) process.stdout.write("typecheck: unknown (tsc not installed)\n")
  }
  return mismatches === 0 ? 0 : 1
}

try {
  process.exitCode = main()
} catch (error) {
  process.stderr.write(`run-conformance: ${error.message}\n`)
  process.exitCode = 2
}
