#!/usr/bin/env node
// evidence-assurance.mjs — thin read-only CLI for the deterministic assurance
// projection over existing evidence pending/context queries (SPEC-0224).
//
// Forwards parsed options to the read-only composition in
// scripts/lib/evidence-assurance.mjs. No writes, store initialization, check
// execution, implicit git observation, model, network or `peritia` CLI verb.
// Exit semantics: 0 projection completed with empty merged findings (explicit
// unknown/stale/pending/omitted states are data), 1 non-empty merged findings
// (projection still emitted), 2 usage/read/parse error; never approval,
// eligibility or an enforced gate allow.

import { runEvidenceAssuranceCli } from "./lib/evidence-assurance.mjs"

function main(argv) {
  const outcome = runEvidenceAssuranceCli(argv, { cwd: process.cwd() })
  if (outcome.stderr) process.stderr.write(outcome.stderr)
  if (outcome.stdout) process.stdout.write(outcome.stdout)
  return outcome.exitCode
}

try {
  process.exitCode = main(process.argv.slice(2))
} catch (error) {
  process.stderr.write(
    `evidence-assurance: ${error && error.message ? error.message : "unexpected error"}\n`,
  )
  process.exitCode = 2
}
