#!/usr/bin/env node
// check-code-lint.mjs — lint-only, fail-closed type-aware Oxlint baseline gate.
//
// Model-free and read-only: executes only the locally installed exact-pinned
// Oxlint closure (oxlint@1.98.0 + oxlint-tsgolint@7.1.2000) on src/**/*.ts with
// the checked-in lint-only .oxlintrc.json, fingerprints each diagnostic by
// (file, rule, sha256 of the exact source slice) and compares that multiset
// against the explicit checked-in baseline. It never runs npx, never touches
// the network, never passes --fix/--write and never writes or formats a file.
//
// Usage: node scripts/check-code-lint.mjs [--root <path>] [--baseline <path>] [--help]
//
// Exit codes:
//   0  every current diagnostic matches an explicit baseline entry; no stale entries
//   1  new/unmatched finding or stale/missing baseline match
//   2  usage, config, baseline, local tool or Oxlint execution error (fail closed)

import { createHash } from "node:crypto"
import { existsSync, readFileSync, statSync } from "node:fs"
import { spawnSync } from "node:child_process"
import { dirname, isAbsolute, join, normalize, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"

const USAGE = `Usage: node scripts/check-code-lint.mjs [--root <path>] [--baseline <path>] [--help]

Run the locally installed exact-pinned type-aware Oxlint closure on src/**/*.ts
with the lint-only .oxlintrc.json and compare diagnostics to the explicit
checked-in baseline. Read-only; no --fix/--write, no formatter, no npx/network.

Exit codes:
  0  current findings match the explicit baseline exactly
  1  new/unmatched finding or stale/missing baseline entry
  2  usage, config, baseline, missing local tool or Oxlint execution error
`

export const RULES = [
  "typescript/ban-ts-comment",
  "typescript/no-explicit-any",
  "typescript/no-non-null-assertion",
  "typescript/no-unsafe-type-assertion",
]

const EXPECTED_PINS = {
  oxlint: "1.98.0",
  "oxlint-tsgolint": "7.1.2000",
}

const ALLOWED_BASELINE_KEYS = new Set([
  "version",
  "spec",
  "adr",
  "rules",
  "fingerprint",
  "historical_reassessment",
  "entries",
])

const ALLOWED_ENTRY_KEYS = new Set([
  "file",
  "rule",
  "source_sha256",
  "line",
  "column",
  "category",
  "rationale",
  "remediation_trigger",
])

const isPlainObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value)

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0
}

function parseArgs(argv) {
  const allowed = new Set(["--root", "--baseline", "--help", "-h"])
  const values = { root: null, baseline: null }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h") continue
    if (arg === "--root" || arg === "--baseline") {
      const value = argv[i + 1]
      if (!value || value.startsWith("--")) throw new Error(`${arg} requires a value`)
      values[arg.slice(2)] = value
      i++
      continue
    }
    if (arg.startsWith("-")) throw new Error(`unknown option ${arg}`)
    throw new Error(`unexpected argument ${arg}`)
  }
  const defaultRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..")
  const root = values.root ? resolve(values.root) : defaultRoot
  const baseline = values.baseline
    ? isAbsolute(values.baseline)
      ? resolve(values.baseline)
      : resolve(root, values.baseline)
    : join(root, "scripts", "lib", "fixtures", "oxlint-baseline.json")
  return {
    help: argv.includes("--help") || argv.includes("-h"),
    root,
    baseline,
  }
}

function readJson(file, label) {
  let text
  try {
    text = readFileSync(file, "utf8")
  } catch (error) {
    throw new Error(`cannot read ${label}: ${error.message}`)
  }
  try {
    return JSON.parse(text)
  } catch (error) {
    throw new Error(`cannot parse ${label}: ${error.message}`)
  }
}

function normalizeRuleCode(code) {
  if (typeof code !== "string" || !code) return null
  const match = code.match(/^([a-z0-9-]+)\(([^)]+)\)$/)
  if (match) return `${match[1]}/${match[2]}`
  if (/^[a-z0-9-]+\/[a-z0-9-]+$/.test(code)) return code
  return null
}

function validateConfig(root) {
  const config = readJson(join(root, ".oxlintrc.json"), ".oxlintrc.json")
  if (!isPlainObject(config)) throw new Error(".oxlintrc.json must be a JSON object")
  const categories = config.categories
  if (!isPlainObject(categories)) throw new Error(".oxlintrc.json must declare lint-only categories")
  for (const name of ["correctness", "suspicious", "pedantic", "perf", "style", "restriction", "nursery"]) {
    if (categories[name] !== "allow") {
      throw new Error(`.oxlintrc.json category ${name} must be "allow" (no undeclared rule category)`)
    }
  }
  if (
    !Array.isArray(config.plugins) ||
    config.plugins.length !== 1 ||
    config.plugins[0] !== "typescript"
  ) {
    throw new Error('.oxlintrc.json plugins must be exactly ["typescript"]')
  }
  if (!isPlainObject(config.rules)) throw new Error(".oxlintrc.json must declare rules")
  const ruleNames = Object.keys(config.rules).sort()
  if (JSON.stringify(ruleNames) !== JSON.stringify([...RULES].sort())) {
    throw new Error(`.oxlintrc.json rules must be exactly ${RULES.join(", ")}`)
  }
  for (const rule of RULES) {
    if (rule === "typescript/ban-ts-comment") {
      const entry = config.rules[rule]
      if (!Array.isArray(entry) || entry.length !== 2 || entry[0] !== "error" || !isPlainObject(entry[1])) {
        throw new Error(".oxlintrc.json typescript/ban-ts-comment must be an error with directive options")
      }
      const options = entry[1]
      if (options["ts-ignore"] !== true) throw new Error("@ts-ignore must be rejected")
      if (options["ts-nocheck"] !== true) throw new Error("@ts-nocheck must be rejected")
      if (options["ts-expect-error"] !== "allow-with-description") {
        throw new Error("@ts-expect-error must require a description")
      }
      if (
        !Number.isInteger(options.minimumDescriptionLength) ||
        options.minimumDescriptionLength < 10
      ) {
        throw new Error("@ts-expect-error description minimum length must be at least 10")
      }
    } else if (config.rules[rule] !== "error") {
      throw new Error(`.oxlintrc.json rule ${rule} must be "error"`)
    }
  }
  if (!isPlainObject(config.options) || config.options.denyWarnings !== true) {
    throw new Error(".oxlintrc.json options.denyWarnings must be true")
  }
  if (Object.hasOwn(config, "format") || Object.hasOwn(config.options, "fix")) {
    throw new Error(".oxlintrc.json must not enable formatting or auto-fix")
  }
  return config
}

function validateLocalTool(root) {
  const pkg = readJson(join(root, "package.json"), "package.json")
  if (!isPlainObject(pkg.devDependencies)) throw new Error("package.json has no devDependencies")
  for (const [name, version] of Object.entries(EXPECTED_PINS)) {
    if (pkg.devDependencies[name] !== version) {
      throw new Error(`package.json devDependencies.${name} must be exactly ${version}`)
    }
  }
  for (const [name, version] of Object.entries(EXPECTED_PINS)) {
    const pkgFile = join(root, "node_modules", name, "package.json")
    if (!existsSync(pkgFile)) {
      throw new Error(
        `missing local tool ${name}@${version}; run npm ci --ignore-scripts --no-audit --no-fund (never falls back to npx/network)`,
      )
    }
    const installed = readJson(pkgFile, `node_modules/${name}/package.json`)
    if (installed.version !== version) {
      throw new Error(
        `local ${name} version ${installed.version ?? "(missing)"} does not match exact pin ${version}`,
      )
    }
  }
  const bin = join(root, "node_modules", ".bin", "oxlint")
  if (!existsSync(bin)) {
    throw new Error(
      "missing local tool node_modules/.bin/oxlint; run npm ci --ignore-scripts --no-audit --no-fund (never falls back to npx/network)",
    )
  }
  try {
    if (!statSync(bin).isFile()) throw new Error("not a file")
  } catch {
    throw new Error("local node_modules/.bin/oxlint is not executable")
  }
  return bin
}

function validateBaseline(baseline) {
  if (!isPlainObject(baseline)) throw new Error("baseline must be a JSON object")
  for (const key of Object.keys(baseline)) {
    if (!ALLOWED_BASELINE_KEYS.has(key)) throw new Error(`baseline has unknown top-level key ${key}`)
  }
  if (baseline.version !== 1) throw new Error("baseline version must be 1")
  if (!Array.isArray(baseline.entries)) throw new Error("baseline entries must be an array")
  const entries = []
  for (let i = 0; i < baseline.entries.length; i++) {
    const entry = baseline.entries[i]
    const label = `baseline entries[${i}]`
    if (!isPlainObject(entry)) throw new Error(`${label} must be an object`)
    for (const key of Object.keys(entry)) {
      if (!ALLOWED_ENTRY_KEYS.has(key)) throw new Error(`${label} has unknown key ${key}`)
    }
    if (!isNonEmptyString(entry.file)) throw new Error(`${label}.file must be a non-empty string`)
    if (entry.file.includes("*")) throw new Error(`${label}.file must not use wildcard suppression`)
    if (entry.file.startsWith("/") || entry.file.includes("\\") || entry.file.split("/").includes("..")) {
      throw new Error(`${label}.file must be a repo-relative path`)
    }
    if (!/^src\/.+\.ts$/.test(entry.file)) {
      throw new Error(`${label}.file must be a src/**/*.ts path`)
    }
    if (!isNonEmptyString(entry.rule) || entry.rule.includes("*") || !RULES.includes(entry.rule)) {
      throw new Error(`${label}.rule must be one of the declared exact rules`)
    }
    if (typeof entry.source_sha256 !== "string" || !/^[0-9a-f]{64}$/.test(entry.source_sha256)) {
      throw new Error(`${label}.source_sha256 must be a 64-character lowercase hex sha256`)
    }
    if (entry.line !== undefined && (!Number.isInteger(entry.line) || entry.line <= 0)) {
      throw new Error(`${label}.line must be a positive integer when present`)
    }
    if (entry.column !== undefined && (!Number.isInteger(entry.column) || entry.column <= 0)) {
      throw new Error(`${label}.column must be a positive integer when present`)
    }
    for (const field of ["category", "rationale", "remediation_trigger"]) {
      if (!isNonEmptyString(entry[field])) {
        throw new Error(`${label}.${field} must be a non-empty string`)
      }
    }
    entries.push(entry)
  }
  return entries
}

function fingerprint(entry) {
  return `${entry.file}|${entry.rule}|${entry.source_sha256}`
}

function collectActualDiagnostics(root, oxlintBin) {
  const result = spawnSync(
    oxlintBin,
    ["--type-aware", "--config", ".oxlintrc.json", "--format", "json", "src"],
    {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      env: {
        ...process.env,
        NO_COLOR: "1",
        FORCE_COLOR: "0",
        LC_ALL: "C",
        npm_config_offline: "true",
      },
    },
  )
  if (result.error) throw new Error(`failed to execute local Oxlint: ${result.error.message}`)
  const stderr = (result.stderr ?? "").trim()
  const stdout = (result.stdout ?? "").trim()
  if (result.status !== 0 && result.status !== 1) {
    throw new Error(
      `Oxlint tool/config error (exit ${result.status}): ${[stderr, stdout].filter(Boolean).join(" | ").slice(0, 2000)}`,
    )
  }
  let report
  try {
    report = JSON.parse(stdout)
  } catch {
    throw new Error(
      `Oxlint did not return parseable JSON (exit ${result.status}): ${[stderr, stdout].filter(Boolean).join(" | ").slice(0, 2000)}`,
    )
  }
  if (!isPlainObject(report) || !Array.isArray(report.diagnostics)) {
    throw new Error("Oxlint JSON report has no diagnostics array")
  }
  if (!Number.isInteger(report.number_of_files) || report.number_of_files <= 0) {
    throw new Error("Oxlint scanned no files for src/**/*.ts (config or path error)")
  }
  if (result.status === 0 && report.diagnostics.length > 0) {
    throw new Error("Oxlint reported diagnostics with a zero exit status")
  }
  if (result.status === 1 && report.diagnostics.length === 0) {
    throw new Error("Oxlint exited nonzero without diagnostics")
  }
  const actual = []
  for (const diagnostic of report.diagnostics) {
    if (!isPlainObject(diagnostic)) throw new Error("malformed Oxlint diagnostic")
    const rule = normalizeRuleCode(diagnostic.code)
    if (!rule) throw new Error(`unknown Oxlint diagnostic code ${JSON.stringify(diagnostic.code)}`)
    const file = String(diagnostic.filename ?? "").split(sep).join("/").replace(/\\/g, "/")
    if (!file || file.startsWith("/") || file.split("/").includes("..")) {
      throw new Error(`Oxlint returned an unsafe filename ${JSON.stringify(diagnostic.filename)}`)
    }
    const span = diagnostic.labels?.[0]?.span
    if (!span || !Number.isInteger(span.offset) || !Number.isInteger(span.length) || span.offset < 0) {
      throw new Error(`Oxlint diagnostic has no source span in ${file}`)
    }
    let source
    try {
      source = readFileSync(join(root, file))
    } catch (error) {
      throw new Error(`cannot read diagnostic source ${file}: ${error.message}`)
    }
    if (span.offset + span.length > source.length) {
      throw new Error(`Oxlint diagnostic span is outside ${file}`)
    }
    const slice = source.subarray(span.offset, span.offset + span.length)
    actual.push({
      file,
      rule,
      source_sha256: createHash("sha256").update(slice).digest("hex"),
      line: span.line,
      column: span.column,
      message: typeof diagnostic.message === "string" ? diagnostic.message : "",
    })
  }
  return { actual, files: report.number_of_files }
}

function countBy(items) {
  const map = new Map()
  for (const item of items) {
    const key = fingerprint(item)
    const current = map.get(key) ?? { count: 0, sample: item, items: [] }
    current.count++
    current.items.push(item)
    map.set(key, current)
  }
  return map
}

function compare(actual, baselineEntries) {
  const actualMap = countBy(actual)
  const baselineMap = countBy(baselineEntries)
  const newFindings = []
  for (const [key, entry] of actualMap) {
    const expected = baselineMap.get(key)?.count ?? 0
    if (entry.count > expected) newFindings.push({ key, entry, extra: entry.count - expected })
  }
  const staleEntries = []
  for (const [key, entry] of baselineMap) {
    const found = actualMap.get(key)?.count ?? 0
    if (entry.count > found) staleEntries.push({ key, entry, missing: entry.count - found })
  }
  newFindings.sort((a, b) => a.key.localeCompare(b.key))
  staleEntries.sort((a, b) => a.key.localeCompare(b.key))
  return { newFindings, staleEntries }
}

function main(argv) {
  let args
  try {
    args = parseArgs(argv)
  } catch (error) {
    process.stderr.write(`code lint error: ${error.message}\n`)
    return 2
  }
  if (args.help) {
    process.stdout.write(USAGE)
    return 0
  }
  try {
    validateConfig(args.root)
    const oxlintBin = validateLocalTool(args.root)
    const baseline = readJson(args.baseline, "baseline")
    const entries = validateBaseline(baseline)
    const { actual, files } = collectActualDiagnostics(args.root, oxlintBin)
    const { newFindings, staleEntries } = compare(actual, entries)
    if (newFindings.length === 0 && staleEntries.length === 0) {
      process.stdout.write(
        `ok code lint — ${actual.length} findings across ${files} files match ${entries.length} explicit baseline entries; 0 new, 0 stale\n`,
      )
      return 0
    }
    for (const { entry, extra } of newFindings) {
      const sample = entry.sample
      process.stdout.write(
        `new finding: ${sample.file}:${sample.line}:${sample.column} ${sample.rule} ${sample.source_sha256} (${extra} unmatched) — ${sample.message}\n`,
      )
    }
    for (const { entry, missing } of staleEntries) {
      const sample = entry.sample
      process.stdout.write(
        `stale baseline entry: ${sample.file} ${sample.rule} ${sample.source_sha256} (${missing} missing from current findings)\n`,
      )
    }
    const newCount = newFindings.reduce((sum, item) => sum + item.extra, 0)
    const staleCount = staleEntries.reduce((sum, item) => sum + item.missing, 0)
    process.stdout.write(
      `code lint failed — ${newCount} new/unmatched finding(s), ${staleCount} stale baseline entry(ies)\n`,
    )
    return 1
  } catch (error) {
    process.stderr.write(`code lint error: ${error.message}\n`)
    return 2
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)))
}
