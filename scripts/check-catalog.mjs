#!/usr/bin/env node
// check-catalog.mjs — validate the static check catalog and repository parity.
//
// Read-only and model-free: reads package.json, .github/workflows/skills.yml,
// .githooks/pre-commit and docs/pipeline.md, checks referenced files/globs
// exist, and applies the pure rules in scripts/lib/check-catalog.mjs. It never
// executes a catalog check, runs a model, touches the network or writes state.
//
// Usage: node scripts/check-catalog.mjs [--root <path>] [--json] [--help]
//
// Exit codes:
//   0  catalog valid and in parity with the repository
//   1  catalog integrity or parity violation
//   2  usage error or an input file could not be read/parsed

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { CATALOG, validateCatalog } from "./lib/check-catalog.mjs"

const USAGE = `Usage: node scripts/check-catalog.mjs [--root <path>] [--json] [--help]

Validate the static model-free check catalog and its exact parity with
package.json scripts, the CI validate job, .githooks/pre-commit and the
docs/pipeline.md lint/selftest gates. Read-only; never executes a check.

Exit codes:
  0  catalog valid and in parity
  1  catalog integrity or parity violation
  2  usage error or unreadable/unparseable input
`

function option(argv, name) {
  const i = argv.indexOf(name)
  if (i < 0) return null
  const value = argv[i + 1]
  if (!value || value.startsWith("--")) throw new Error(`${name} requires a value`)
  return value
}

function parseArgs(argv) {
  const allowed = new Set(["--root", "--json", "--help", "-h"])
  for (const arg of argv) {
    if (arg.startsWith("-") && !allowed.has(arg)) throw new Error(`unknown option ${arg}`)
    if (!arg.startsWith("-") && argv.indexOf(arg) > 0 && argv[argv.indexOf(arg) - 1] === "--root") continue
    if (!arg.startsWith("-")) {
      const parent = argv[argv.indexOf(arg) - 1]
      if (parent !== "--root") throw new Error(`unexpected argument ${arg}`)
    }
  }
  const rootArg = option(argv, "--root")
  const defaultRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..")
  return {
    help: argv.includes("--help") || argv.includes("-h"),
    json: argv.includes("--json"),
    root: rootArg ? resolve(rootArg) : defaultRoot,
  }
}

function readRequired(root, rel) {
  const file = join(root, rel)
  try {
    return readFileSync(file, "utf8")
  } catch (e) {
    throw new Error(`cannot read ${rel} under ${root}: ${e.message}`)
  }
}

function escapeRegExp(text) {
  return text.replace(/[.+^${}()|[\]\\]/g, "\\$&")
}

function isSafeGlobPattern(pattern) {
  return (
    typeof pattern === "string" &&
    /^[A-Za-z0-9._/*-]+$/.test(pattern) &&
    !pattern.startsWith("/") &&
    !pattern.includes("\\") &&
    !pattern.split("/").some((segment) => segment === "" || segment === "." || segment === "..")
  )
}

// Expand a repo-relative glob deterministically. Segments match within one
// directory (`*` never crosses `/`); a `**` segment matches zero or more
// directories, preserving Node's recursive `src/**/*.test.ts` shape. Only files
// are returned, sorted with plain code-unit order and never traversing
// node_modules or .git.
function expandGlob(root, pattern) {
  if (!isSafeGlobPattern(pattern)) return []
  const segments = pattern.split("/")
  let candidates = [""]
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i]
    const next = []
    if (segment === "**") {
      const collect = (rel) => {
        next.push(rel)
        let entries
        try {
          entries = readdirSync(join(root, rel), { withFileTypes: true })
        } catch {
          return
        }
        for (const entry of entries) {
          if (!entry.isDirectory() || entry.name === "node_modules" || entry.name === ".git") continue
          collect(rel ? join(rel, entry.name) : entry.name)
        }
      }
      for (const rel of candidates) collect(rel)
      candidates = next
      continue
    }
    const re = new RegExp(
      `^${escapeRegExp(segment).replaceAll("*", "[^/]*")}$`,
    )
    for (const rel of candidates) {
      let entries
      try {
        entries = readdirSync(join(root, rel), { withFileTypes: true })
      } catch {
        continue
      }
      for (const entry of entries) {
        if (entry.name === "node_modules" || entry.name === ".git") continue
        if (re.test(entry.name)) next.push(rel ? join(rel, entry.name) : entry.name)
      }
    }
    candidates = next
  }
  const files = []
  for (const rel of new Set(candidates)) {
    if (!rel) continue
    try {
      if (statSync(join(root, rel)).isFile()) files.push(rel.split("\\").join("/"))
    } catch {
      // A `**` candidate may be a directory or unreadable; only files count.
    }
  }
  return [...new Set(files)].sort()
}

function main(argv) {
  const args = parseArgs(argv)
  if (args.help) {
    process.stdout.write(USAGE)
    return 0
  }
  const { root } = args
  const packageText = readRequired(root, "package.json")
  let packageJson
  try {
    packageJson = JSON.parse(packageText)
  } catch (e) {
    throw new Error(`cannot parse package.json under ${root}: ${e.message}`)
  }
  const workflowText = readRequired(root, ".github/workflows/skills.yml")
  const hookText = readRequired(root, ".githooks/pre-commit")
  const pipelineText = readRequired(root, "docs/pipeline.md")

  const sources = {
    packageJson,
    workflowText,
    hookText,
    pipelineText,
    exists: (rel) => existsSync(join(root, rel)),
    isFile: (rel) => {
      try {
        return statSync(join(root, rel)).isFile()
      } catch {
        return false
      }
    },
    expandGlob: (pattern) => expandGlob(root, pattern),
  }

  const findings = validateCatalog({ catalog: CATALOG, sources })
  const errors = findings.filter((finding) => finding.level === "error")
  const warnings = findings.filter((finding) => finding.level === "warning")
  const checks = CATALOG.checks.length
  const profiles = Object.keys(CATALOG.profiles).length
  const differences = CATALOG.intentionalDifferences.length
  const summary = {
    checks,
    profiles,
    intentionalDifferences: differences,
    errors: errors.length,
    warnings: warnings.length,
  }

  if (args.json) {
    process.stdout.write(
      `${JSON.stringify(
        {
          ok: errors.length === 0,
          root,
          summary,
          profiles: Object.keys(CATALOG.profiles),
          checks: CATALOG.checks.map((entry) => ({
            id: entry.id,
            profiles: entry.profiles,
            classification: entry.classification,
            modality: entry.modality,
            effect: entry.effect,
          })),
          intentionalDifferences: CATALOG.intentionalDifferences.map((difference) => difference.id),
          findings,
        },
        null,
        2,
      )}\n`,
    )
  } else if (findings.length === 0) {
    process.stdout.write(
      `ok check catalog — ${checks} checks, ${profiles} profiles, ${differences} intentional differences; 0 errors, 0 warnings\n`,
    )
  } else {
    for (const finding of findings) {
      process.stdout.write(`${finding.level} ${finding.rule} ${finding.subject} — ${finding.message}\n`)
    }
    process.stdout.write(`${errors.length} errors, ${warnings.length} warnings\n`)
  }
  return errors.length ? 1 : 0
}

try {
  process.exitCode = main(process.argv.slice(2))
} catch (e) {
  process.stderr.write(`check-catalog: ${e.message}\n`)
  process.exitCode = 2
}
