// check-plan.test.mjs — model-free node:test suite for the thin SPEC-0243
// check-plan catalog wrapper. It imports the canonical catalog and the wrapper
// only; it performs no filesystem mutation, no subprocess, no network and no
// check execution.

import test from "node:test"
import assert from "node:assert/strict"
import { CHECKS, EFFECT_CLASSES, PROFILES, argvFor } from "./check-catalog.mjs"
import {
  APPLICABILITY_STATUSES,
  AVAILABILITY_STATUSES,
  CLOSURE_SCOPES,
  CLOSURE_STATUSES,
  REQUIRED_STATUSES,
  resolveCatalogCheckPlan,
  resolveCheckPlan,
} from "./check-plan.mjs"

function compareCodeUnits(left, right) {
  if (left < right) return -1
  if (left > right) return 1
  return 0
}

function catalogEntry(id) {
  const entry = CHECKS.find((item) => item.id === id)
  assert.ok(entry, `expected catalog entry ${id}`)
  return entry
}

function planEntry(result, id) {
  const entry = result.entries.find((item) => item.id === id)
  assert.ok(entry, `expected plan entry ${id}`)
  return entry
}

test("wrapper re-exports the frozen plan constants and resolveCheckPlan", () => {
  assert.deepEqual([...AVAILABILITY_STATUSES], ["declared", "undeclared", "invalid"])
  assert.deepEqual([...APPLICABILITY_STATUSES], ["applicable", "not-applicable", "unknown"])
  assert.deepEqual([...REQUIRED_STATUSES], ["required", "not-required", "unknown"])
  assert.deepEqual([...CLOSURE_STATUSES], ["known", "unknown"])
  assert.deepEqual([...CLOSURE_SCOPES], ["changed-inputs", "full-subject-or-fresh-execution"])
  for (const constant of [
    AVAILABILITY_STATUSES,
    APPLICABILITY_STATUSES,
    REQUIRED_STATUSES,
    CLOSURE_STATUSES,
    CLOSURE_SCOPES,
  ]) {
    assert.equal(Object.isFrozen(constant), true)
  }
  assert.equal(typeof resolveCheckPlan, "function")
  assert.equal(typeof resolveCatalogCheckPlan, "function")
})

test("wrapper feeds canonical CHECKS, PROFILES and EFFECT_CLASSES over request values", () => {
  const before = JSON.stringify(CHECKS)
  const result = resolveCatalogCheckPlan({
    declarations: [],
    profiles: [],
    effect_classes: [],
    activity: { profile: "ci" },
  })
  const expectedIds = CHECKS.map((entry) => entry.id).sort(compareCodeUnits)
  assert.deepEqual(
    result.entries.map((entry) => entry.id),
    expectedIds,
  )
  assert.equal(result.entries.length, CHECKS.length)
  for (const entry of result.entries) {
    assert.equal(entry.declared, true)
    assert.deepEqual(entry.availability, { status: "declared", reasons: ["declared-in-catalog"] })
  }
  assert.equal(JSON.stringify(CHECKS), before)
  assert.equal(result.profile, "ci")
})

test("wrapper resolves the ci override of eval-harness-tests only through argvFor", () => {
  const harness = catalogEntry("eval-harness-tests")
  const ciPlan = resolveCatalogCheckPlan({ activity: { profile: "ci" } })
  const ciEntry = planEntry(ciPlan, "eval-harness-tests")
  assert.deepEqual(ciEntry.argv, argvFor(harness, "ci"))
  assert.ok(ciEntry.argv.includes("--experimental-test-coverage"))
  assert.deepEqual(ciEntry.applicability, { status: "applicable", reasons: ["profile-match:ci"] })

  const basePlan = resolveCatalogCheckPlan({ activity: { profile: null } })
  const baseEntry = planEntry(basePlan, "eval-harness-tests")
  assert.deepEqual(baseEntry.argv, argvFor(harness, null))
  assert.equal(baseEntry.argv.includes("--experimental-test-coverage"), false)
})

test("wrapper forwards caller inputs and canonical catalog coverage", () => {
  const first = CHECKS[0]
  assert.ok(first)
  const result = resolveCatalogCheckPlan({
    activity: { profile: "fast", check_ids: [first.id] },
    policy: {
      required_check_ids: [first.id],
      authority: { kind: "human", status: "approved" },
    },
    risk: { level: "high", check_ids: [first.id] },
    diff: { paths: first.argv, complete: true },
    input_dependencies: { [first.id]: { paths: first.argv, complete: true } },
    criteria: [],
  })
  const entry = planEntry(result, first.id)
  assert.equal(entry.declared, true)
  assert.deepEqual(entry.applicability, {
    status: "applicable",
    reasons: [
      "explicit-activity-selected",
      "explicit-policy-required",
      "explicit-risk-affected",
    ],
  })
  assert.deepEqual(entry.required_status, { status: "required", reasons: ["policy-required"] })
  assert.deepEqual(entry.authority, { kind: "human", status: "approved", source: "caller" })
  assert.deepEqual(result.authority, { kind: "human", status: "approved", source: "caller" })
  assert.deepEqual(entry.closure, {
    status: "known",
    scope: "changed-inputs",
    inputs: [...new Set(first.argv)].sort(compareCodeUnits),
    reasons: [],
  })
  assert.deepEqual(result.criteria, { provided: true, items: [] })
  assert.deepEqual(result.obligations, { provided: false, items: [] })
})

test("wrapper default plan is declared, conservatively closed and non-mutating", () => {
  const before = JSON.stringify(CHECKS)
  const result = resolveCatalogCheckPlan()
  assert.equal(result.entries.length, CHECKS.length)
  assert.equal(result.profile, null)
  assert.deepEqual(result.findings, [])
  for (const entry of result.entries) {
    assert.equal(entry.declared, true)
    assert.deepEqual(entry.applicability, {
      status: "unknown",
      reasons: ["no-applicability-input", "profile-unknown"],
    })
    assert.equal(entry.closure.status, "unknown")
    assert.equal(entry.closure.scope, "full-subject-or-fresh-execution")
    assert.equal(entry.closure.inputs, null)
    assert.deepEqual(entry.closure.reasons, [
      "diff-unknown",
      "input-dependencies-unknown",
    ])
  }
  assert.equal(result.closure_complete, false)
  assert.equal(JSON.stringify(CHECKS), before)
})

test("wrapper ignores a non-string activity profile and does not mutate frozen requests", () => {
  const request = Object.freeze({
    activity: Object.freeze({ profile: "ci" }),
    diff: Object.freeze({ paths: Object.freeze(["scripts/a.mjs"]), complete: true }),
    input_dependencies: Object.freeze({
      "eval-harness-tests": Object.freeze({
        paths: Object.freeze(["scripts/a.mjs"]),
        complete: true,
      }),
    }),
  })
  const before = JSON.stringify(request)
  const result = resolveCatalogCheckPlan(request)
  assert.equal(JSON.stringify(request), before)
  assert.equal(result.profile, "ci")

  const nonString = resolveCatalogCheckPlan({ activity: { profile: 42 } })
  assert.equal(nonString.profile, null)
  const harness = catalogEntry("eval-harness-tests")
  assert.deepEqual(planEntry(nonString, "eval-harness-tests").argv, argvFor(harness, null))
  assert.equal(nonString.findings.some((finding) => finding.code === "malformed-caller-input"), true)
})

test("wrapper leaves canonical catalog arrays untouched and covers every declared effect", () => {
  const declaredEffects = new Set()
  const copies = resolveCatalogCheckPlan({ activity: { profile: "full" } })
  for (const entry of CHECKS) {
    const planEntryResult = planEntry(copies, entry.id)
    assert.equal(planEntryResult.effect, entry.effect)
    assert.equal(entry.profiles.every((profile) => profile in PROFILES), true)
    assert.equal(EFFECT_CLASSES.includes(entry.effect), true)
    declaredEffects.add(planEntryResult.effect)
  }
  assert.equal(
    declaredEffects.size > 0 && [...declaredEffects].every((effect) => EFFECT_CLASSES.includes(effect)),
    true,
  )
})
