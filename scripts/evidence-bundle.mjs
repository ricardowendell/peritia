#!/usr/bin/env node
// evidence-bundle.mjs — thin CLI for portable evidence bundle export and
// read-only inspection (SPEC-0223 / ADR-0015).
//
// Forwards parsed options to the composition in scripts/lib/evidence-bundle.mjs
// (which uses the pure contract and bounded effect adapter). No store writes
// outside the authorized export output, no network, model or flag rewriting.
// Exit semantics: export 0 exported, 1 refused/finding/partial/recovery-required,
// 2 usage/parse error; inspect-bundle 0 valid/no findings (omissions/unknowns
// are data), 1 findings, 2 usage/read/parse error. Never approval or authority.

import { runEvidenceBundleCli } from "./lib/evidence-bundle.mjs"

function main(argv) {
  const outcome = runEvidenceBundleCli(argv, { cwd: process.cwd() })
  if (outcome.stderr) process.stderr.write(outcome.stderr)
  if (outcome.stdout) process.stdout.write(outcome.stdout)
  return outcome.exitCode
}

try {
  process.exitCode = main(process.argv.slice(2))
} catch (error) {
  process.stderr.write(
    `evidence-bundle: ${error && error.message ? error.message : "unexpected error"}\n`,
  )
  process.exitCode = 2
}
