#!/usr/bin/env node
// evidence-review-ready.mjs — thin read-only CLI for the deterministic
// review-ready projection over an existing exported evidence bundle plus
// explicit current facts (SPEC-0225 / #119 EV3 final follow-up slice).
//
// Forwards parsed options to the read-only composition in
// scripts/lib/evidence-review-ready.mjs (which reuses the bounded bundle
// adapter and pure projection module). No writes, store initialization,
// extraction/execution, implicit git/collector observation, model, network or
// `peritia` CLI verb. Exit semantics: 0 clean all-recorded-pass projection
// (informational manifest unknown/omission data stays data), 1 emitted
// projection with findings/invalidation/non-pass disposition/recommended
// rerun, 2 usage/read/parse error with stderr only and no projection; never
// approval, current eligibility or merge authority.

import { runEvidenceReviewReadyCli } from "./lib/evidence-review-ready.mjs"

function main(argv) {
  const outcome = runEvidenceReviewReadyCli(argv, { cwd: process.cwd() })
  if (outcome.stderr) process.stderr.write(outcome.stderr)
  if (outcome.stdout) process.stdout.write(outcome.stdout)
  return outcome.exitCode
}

try {
  process.exitCode = main(process.argv.slice(2))
} catch (error) {
  process.stderr.write(
    `evidence-review-ready: ${error && error.message ? error.message : "unexpected error"}\n`,
  )
  process.exitCode = 2
}
