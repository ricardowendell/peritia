#!/usr/bin/env node
// check-docs-assurance.mjs — thin read-only CLI for canonical docs assurance.
//
// Reads the scoped canonical documents, the diagram registry and registered
// SVG/Mermaid sources from disk, then applies the pure rules in
// scripts/lib/docs-assurance.mjs. It never renders diagrams, follows external
// links, calls a model, runs a checked snippet or modifies any file.
//
// Usage: node scripts/check-docs-assurance.mjs [--root <path>] [--json] [--help]
//
// Exit codes:
//   0  no document, diagram, link, anchor or drift findings
//   1  at least one finding
//   2  usage error or an unreadable/unparseable input

import { existsSync, readFileSync, statSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  HISTORICAL_EXEMPT,
  REGISTRY_PATH,
  SCOPED_DOCS,
  checkDocsAssurance,
} from "./lib/docs-assurance.mjs"

const USAGE = `Usage: node scripts/check-docs-assurance.mjs [--root <path>] [--json] [--help]

Check canonical docs (README, architecture, evidence contract, diagram
registry, service blueprint, CONTRIBUTING) for internal relative links,
anchors, images, diagram registry metadata/reference drift, SVG
well-formedness/accessibility/security and Mermaid fence/structural
conventions. External links are advisory only and are never fetched.
Historical specs, runs and published eval evidence are exempt.

Exit codes:
  0  no findings
  1  at least one document/diagram/security/link/anchor/drift finding
  2  usage error or unreadable/unparseable input
`

function option(argv, name) {
  const index = argv.indexOf(name)
  if (index < 0) return null
  const value = argv[index + 1]
  if (!value || value.startsWith("--")) throw new Error(`${name} requires a value`)
  return value
}

function parseArgs(argv) {
  const allowed = new Set(["--root", "--json", "--help", "-h"])
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index]
    if (arg.startsWith("-") && !allowed.has(arg)) throw new Error(`unknown option ${arg}`)
    if (!arg.startsWith("-")) {
      const parent = argv[index - 1]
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
  const full = join(root, rel)
  try {
    return readFileSync(full, "utf8")
  } catch (error) {
    throw new Error(`cannot read ${rel} under ${root}: ${error.message}`)
  }
}

function main(argv) {
  const args = parseArgs(argv)
  if (args.help) {
    process.stdout.write(USAGE)
    return 0
  }
  const { root } = args
  const documents = SCOPED_DOCS.map((path) => ({
    path,
    text: readRequired(root, path),
  }))
  const registryMarkdown = readRequired(root, REGISTRY_PATH)
  const callbacks = {
    exists: (rel) => existsSync(join(root, rel)),
    isDirectory: (rel) => {
      try {
        return statSync(join(root, rel)).isDirectory()
      } catch {
        return false
      }
    },
    readText: (rel) => readRequired(root, rel),
  }
  const result = checkDocsAssurance({
    documents,
    registryPath: REGISTRY_PATH,
    registryMarkdown,
    ...callbacks,
  })
  const errors = result.findings.filter((item) => item.level === "error")
  const warnings = result.findings.filter((item) => item.level === "warning")
  const summary = {
    documents: documents.length,
    svgDiagrams: result.svgDiagrams,
    mermaidBlocks: result.mermaidBlocks.length,
    externalLinks: result.externalLinks.length,
    errors: errors.length,
    warnings: warnings.length,
  }
  if (args.json) {
    process.stdout.write(
      `${JSON.stringify(
        {
          ok: errors.length === 0,
          root,
          scope: {
            documents: [...SCOPED_DOCS],
            registry: REGISTRY_PATH,
            historicalExempt: [...HISTORICAL_EXEMPT],
          },
          summary,
          findings: result.findings,
        },
        null,
        2,
      )}\n`,
    )
  } else if (result.findings.length === 0) {
    process.stdout.write(
      `ok docs assurance — ${summary.documents} documents, ${summary.svgDiagrams} SVG diagrams, ${summary.mermaidBlocks} Mermaid blocks, ${summary.externalLinks} external links advisory (not fetched); 0 errors, 0 warnings\n`,
    )
  } else {
    for (const item of result.findings) {
      process.stdout.write(`${item.level} ${item.rule} ${item.file}:${item.line} — ${item.message}\n`)
    }
    process.stdout.write(`${errors.length} errors, ${warnings.length} warnings\n`)
  }
  return errors.length ? 1 : 0
}

try {
  process.exitCode = main(process.argv.slice(2))
} catch (error) {
  process.stderr.write(`check-docs-assurance: ${error.message}\n`)
  process.exitCode = 2
}
