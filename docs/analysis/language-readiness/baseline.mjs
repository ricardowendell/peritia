#!/usr/bin/env node
// JS baseline for the SPEC-0125 readiness-evaluator language spike.
// Imports the existing SPEC-0121 pure validator/gate read-only; it defines no
// production contract or helper.

import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { validateReceipt, evaluateGate } from "../../../scripts/lib/evidence-contract.mjs"

export function evaluateFixture(fixture) {
  const check = validateReceipt(fixture.receipt, fixture.context ?? {})
  if (!check.ok) {
    const codes = [...new Set(check.errors.map((error) => error.code))].sort()
    return { decision: "incomplete", ready: false, reason_codes: codes }
  }
  const context = fixture.context ?? {}
  const gate = evaluateGate({
    receipts: [fixture.receipt],
    requiredPredicates: fixture.requiredPredicates ?? [],
    trustedProducers: context.trustedProducers ?? [],
    subject: context.subject ?? null,
    policyDigest: context.policyDigest ?? null,
    inputs: context.inputs ?? null,
    approvalRequired: fixture.approvalRequired === true,
    approved: fixture.approved === true,
  })
  return {
    decision: gate.decision,
    ready: gate.decision === "allow",
    reason_codes: [...new Set(gate.reasons.map((reason) => reason.code))].sort(),
  }
}

function main() {
  const file = process.argv[2]
  if (!file) {
    process.stderr.write("Usage: node baseline.mjs <fixture.json>\n")
    process.exit(2)
  }
  const fixture = JSON.parse(readFileSync(resolve(file), "utf8"))
  process.stdout.write(`${JSON.stringify(evaluateFixture(fixture))}\n`)
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) main()
