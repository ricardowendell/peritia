#!/usr/bin/env node
// check-capability-transparency.mjs — static capability claims match the repo.
//
// Model-free, read-only and dependency-free: read the capability value sheet,
// skills index, CLI contract, glossary, README host table, service blueprint and
// the changed evidence/spec documents, then apply the pure rules in
// `scripts/lib/capability-transparency.mjs`. The rules keep delivered read-only
// capability discovery/doctor/activation-plan, first-run init/doctor and
// explicit project-local activation apply/rollback phrases truthfully
// `available` while still rejecting unqualified planned terminology and
// apply/rollback/installer/registry/distribution/contextual activation marked
// available. It reports findings and exits non-zero on errors; it never edits a
// document, calls a model or grants trust.

import { existsSync, readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  checkRelativeLinks,
  checkTransparency,
  TRANSPARENCY_LINK_DOCS,
} from "./lib/capability-transparency.mjs"

const USAGE = `Usage: node scripts/check-capability-transparency.mjs [--root <path>] [--json]

Check docs/capabilities.md claim fields against skills.index.json, docs/cli.md,
the glossary vocabulary, the README host order and local evidence links, and
that delivered read-only discovery/doctor/plan, first-run init/doctor and
explicit project-local activation apply/rollback stay available while planned
apply/rollback/installer/registry/distribution terms are never labelled
available.

Exit codes:
  0  no errors
  1  at least one error
  2  the documents could not be read or an option is invalid
`

function option(argv, name) {
  const i = argv.indexOf(name)
  if (i < 0) return null
  const value = argv[i + 1]
  if (!value || value.startsWith("--")) throw new Error(`${name} requires a value`)
  return value
}

function read(root, path) {
  const full = join(root, path)
  if (!existsSync(full)) throw new Error(`missing ${path} under ${root}`)
  return readFileSync(full, "utf8")
}

function main(argv) {
  if (argv.includes("--help") || argv.includes("-h")) {
    process.stdout.write(USAGE)
    return 0
  }
  const allowedFlags = new Set(["--root", "--json"])
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--") && !allowedFlags.has(argv[i])) {
      throw new Error(`unknown option ${argv[i]}`)
    }
  }
  const json = argv.includes("--json")
  const rootArg = option(argv, "--root")
  const defaultRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..")
  const root = rootArg ? resolve(rootArg) : defaultRoot

  const skillsIndex = read(root, "skills.index.json")
  const capabilitiesMarkdown = read(root, "docs/capabilities.md")
  const cliMarkdown = read(root, "docs/cli.md")
  const glossaryMarkdown = read(root, "docs/glossary.md")
  const readmeMarkdown = read(root, "README.md")
  const serviceBlueprintMarkdown = read(root, "docs/product/service-blueprint.md")

  const findings = checkTransparency({
    skillsIndex,
    capabilitiesMarkdown,
    cliMarkdown,
    glossaryMarkdown,
    readmeMarkdown,
    serviceBlueprintMarkdown,
  })

  const documents = TRANSPARENCY_LINK_DOCS.map((path) => ({ path, text: read(root, path) }))
  findings.push(
    ...checkRelativeLinks({
      documents,
      exists: (path) => existsSync(join(root, path)),
    }),
  )

  const errors = findings.filter((finding) => finding.level === "error")
  const warnings = findings.filter((finding) => finding.level === "warning")

  if (json) {
    process.stdout.write(
      `${JSON.stringify(
        {
          ok: errors.length === 0,
          root,
          summary: { errors: errors.length, warnings: warnings.length },
          findings,
        },
        null,
        2,
      )}\n`,
    )
  } else if (findings.length === 0) {
    process.stdout.write(`ok capability transparency — ${TRANSPARENCY_LINK_DOCS.length} documents checked\n`)
  } else {
    for (const finding of findings) {
      process.stdout.write(`${finding.level} ${finding.rule} ${finding.file}:${finding.line} — ${finding.message}\n`)
    }
    process.stdout.write(`${errors.length} errors, ${warnings.length} warnings\n`)
  }
  return errors.length ? 1 : 0
}

try {
  process.exitCode = main(process.argv.slice(2))
} catch (error) {
  process.stderr.write(`check-capability-transparency: ${error.message}\n`)
  process.exitCode = 2
}
