// plan.test.ts — model-free node:test suite for the pure SPEC-0243 check
// declaration inventory and deterministic check-plan resolver. It imports only
// the pure capability module, the pure spec contract types and node:test/assert;
// it touches no `.mjs` module, filesystem, process, network, clock or model.

import { test } from "node:test"
import assert from "node:assert/strict"
import {
  APPLICABILITY_STATUSES,
  AVAILABILITY_STATUSES,
  CLOSURE_SCOPES,
  CLOSURE_STATUSES,
  REQUIRED_STATUSES,
  resolveCheckPlan,
} from "./plan.ts"
import type {
  CheckDeclaration,
  CheckPlanEntry,
  CheckPlanRequest,
  CheckPlanResult,
  CheckRiskLevel,
} from "./plan.ts"
import type { Criterion, Obligation } from "../spec/contract.ts"

const PROFILES = ["fast", "full", "ci", "hook"] as const
const EFFECT_CLASSES = ["read-only", "local-evidence-read", "temp-fixture-write"] as const

function declaration(overrides: Partial<CheckDeclaration> = {}): CheckDeclaration {
  return {
    id: "alpha",
    argv: ["node", "scripts/alpha.mjs"],
    profiles: ["fast"],
    classification: "required",
    effect: "read-only",
    ...overrides,
  }
}

function baseRequest(overrides: Partial<CheckPlanRequest> = {}): CheckPlanRequest {
  return {
    declarations: [declaration()],
    profiles: [...PROFILES],
    effect_classes: [...EFFECT_CLASSES],
    ...overrides,
  }
}

function resolveRaw(request: unknown): CheckPlanResult {
  return resolveCheckPlan(request)
}

function requireEntry(result: CheckPlanResult, id: string): CheckPlanEntry {
  const entry = result.entries.find((item) => item.id === id)
  assert.ok(entry, `expected entry ${id}`)
  return entry
}

function findingsWithCode(result: CheckPlanResult, code: string) {
  return result.findings.filter((finding) => finding.code === code)
}

const OBLIGATION_ONE: Obligation = {
  id: "OB-1",
  modality: "MUST",
  quote: "The resolver MUST be deterministic.",
  text_digest: "sha256:ob1",
  source: { path: "docs/specs/example.md", section: "Scope", line: 12 },
  authority: { kind: "spec", status: "approved" },
  applicability: { condition: null, profile: "feature" },
  verification: { criteria: ["AC-1"] },
}

const OBLIGATION_TWO: Obligation = {
  id: "OB-2",
  modality: "SHOULD",
  quote: "The resolver SHOULD report unknown applicability.",
  text_digest: "sha256:ob2",
  source: { path: "docs/specs/example.md", section: "Contract", line: 30 },
  authority: { kind: "spec", status: "draft" },
  applicability: { condition: "when risk is high", profile: "feature" },
  verification: { criteria: ["AC-2"] },
}

const CRITERION_ONE: Criterion = {
  id: "AC-1",
  text: "Unknown applicability stays explicit.",
  text_digest: "sha256:ac1",
  source: { line: 50 },
}

const CRITERION_TWO: Criterion = {
  id: "AC-2",
  text: "Closure is conservative.",
  text_digest: "sha256:ac2",
  source: { line: 51 },
}

test("exports the five frozen check-plan status and closure-scope constants", () => {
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
})

test("valid declaration is declared and carries defensive metadata copies", () => {
  const inputDeclaration = declaration({
    timeoutSeconds: 45,
    owner: "check-owner",
    prerequisites: ["node>=24", "git checkout"],
  })
  const request = baseRequest({
    declarations: [inputDeclaration],
    activity: { profile: "fast", check_ids: null },
    diff: { paths: ["scripts/alpha.mjs", "README.md"], complete: true },
    input_dependencies: {
      alpha: { paths: ["scripts/alpha.mjs", "other.mjs"], complete: true },
    },
  })
  const result = resolveCheckPlan(request)
  const entry = requireEntry(result, "alpha")

  assert.equal(entry.declared, true)
  assert.deepEqual(entry.availability, { status: "declared", reasons: ["declared-in-catalog"] })
  assert.deepEqual(entry.applicability, { status: "applicable", reasons: ["profile-match:fast"] })
  assert.deepEqual(entry.required_status, {
    status: "required",
    reasons: ["declaration-classification:required"],
  })
  assert.deepEqual(entry.authority, { kind: null, status: null, source: "none" })
  assert.deepEqual(entry.closure, {
    status: "known",
    scope: "changed-inputs",
    inputs: ["scripts/alpha.mjs"],
    reasons: [],
  })
  assert.deepEqual(entry.argv, ["node", "scripts/alpha.mjs"])
  assert.equal(entry.effect, "read-only")
  assert.equal(entry.timeout_seconds, 45)
  assert.equal(entry.owner, "check-owner")
  assert.deepEqual(entry.prerequisites, ["node>=24", "git checkout"])

  assert.equal(result.profile, "fast")
  assert.deepEqual(result.required_check_ids, ["alpha"])
  assert.deepEqual(result.applicable_check_ids, ["alpha"])
  assert.deepEqual(result.unknown_applicability_ids, [])
  assert.deepEqual(result.unknown_required_status_ids, [])
  assert.deepEqual(result.undeclared_check_ids, [])
  assert.equal(result.closure_complete, true)
  assert.deepEqual(result.obligations, { provided: false, items: [] })
  assert.deepEqual(result.criteria, { provided: false, items: [] })
  assert.deepEqual(result.findings, [])

  entry.argv.push("mutated")
  entry.prerequisites.push("mutated")
  assert.deepEqual(inputDeclaration.argv, ["node", "scripts/alpha.mjs"])
  assert.deepEqual(inputDeclaration.prerequisites, ["node>=24", "git checkout"])
})

test("invalid declarations are explicit with generic and specific failure codes", () => {
  const request = baseRequest({
    declarations: [
      declaration({ id: "bad-all", argv: [], profiles: ["nope"], classification: "", effect: "nope", timeoutSeconds: 0 }),
      declaration({ id: "empty-argv-item", argv: [""] }),
      declaration({ id: "non-positive-timeout", timeoutSeconds: -1 }),
      declaration({ id: "nan-timeout", timeoutSeconds: Number.NaN }),
      declaration({ id: "infinite-timeout", timeoutSeconds: Number.POSITIVE_INFINITY }),
      declaration({ id: " padded " }),
    ],
    activity: { profile: "fast" },
    diff: { paths: [], complete: true },
    input_dependencies: {},
  })
  const result = resolveCheckPlan(request)
  const badAll = requireEntry(result, "bad-all")
  assert.equal(badAll.declared, false)
  assert.deepEqual(badAll.availability, {
    status: "invalid",
    reasons: [
      "invalid-declaration",
      "unknown-declaration-effect",
      "unknown-declaration-profile",
    ],
  })
  assert.deepEqual(badAll.argv, [])
  assert.equal(badAll.effect, null)
  assert.equal(badAll.timeout_seconds, null)
  assert.equal(badAll.owner, null)
  assert.deepEqual(badAll.prerequisites, [])

  for (const id of [
    "empty-argv-item",
    "non-positive-timeout",
    "nan-timeout",
    "infinite-timeout",
    " padded ",
  ]) {
    const entry = requireEntry(result, id)
    assert.equal(entry.declared, false)
    assert.equal(entry.availability.status, "invalid")
    assert.ok(entry.availability.reasons.includes("invalid-declaration"))
  }

  const badAllFindings = result.findings.filter((finding) => finding.check_id === "bad-all")
  assert.deepEqual(
    badAllFindings.map((finding) => finding.code).sort(),
    ["invalid-declaration", "unknown-declaration-effect", "unknown-declaration-profile"],
  )
  for (const finding of badAllFindings) {
    assert.equal(finding.level, "error")
    assert.ok(finding.message.length > 0)
  }
  assert.equal(findingsWithCode(result, "invalid-declaration").length, 6)
})

test("malformed non-object declarations fail explicitly without throwing", () => {
  const request = resolveRaw({
    declarations: [
      "not-a-declaration",
      { id: 7, argv: ["node"], profiles: ["fast"], classification: "required", effect: "read-only" },
    ],
    profiles: [...PROFILES],
    effect_classes: [...EFFECT_CLASSES],
  })
  assert.equal(findingsWithCode(request, "invalid-declaration").length, 2)
  assert.equal(request.entries.length, 1)
  const first = request.entries[0]
  assert.ok(first)
  assert.equal(first.declared, false)
  assert.equal(first.availability.status, "invalid")
})

test("duplicate ids keep the first declaration and drop later ones with one finding", () => {
  const request = baseRequest({
    declarations: [
      declaration({ argv: ["node", "first.mjs"] }),
      declaration({ argv: ["node", "second.mjs"] }),
      declaration({ id: "beta", argv: ["node", "beta.mjs"] }),
      declaration({ id: "beta", argv: [], profiles: ["nope"] }),
    ],
    activity: { profile: "fast" },
    diff: { paths: [], complete: true },
    input_dependencies: {},
  })
  const result = resolveCheckPlan(request)
  assert.deepEqual(
    result.entries.map((entry) => entry.id),
    ["alpha", "beta"],
  )
  assert.deepEqual(requireEntry(result, "alpha").argv, ["node", "first.mjs"])
  assert.deepEqual(requireEntry(result, "beta").argv, ["node", "beta.mjs"])

  const duplicates = findingsWithCode(result, "duplicate-declaration-id")
  assert.equal(duplicates.length, 2)
  assert.deepEqual(
    duplicates.map((finding) => finding.check_id),
    ["alpha", "beta"],
  )
  assert.equal(
    result.findings.filter((finding) => finding.check_id === "alpha").length,
    1,
  )
  assert.equal(
    result.findings.filter(
      (finding) => finding.check_id === "beta" && finding.code === "invalid-declaration",
    ).length,
    0,
  )
})

test("referenced undeclared ids become explicit undeclared entries and findings", () => {
  const request = baseRequest({
    declarations: [declaration()],
    activity: { profile: "fast", check_ids: ["ghost-activity"] },
    policy: { required_check_ids: ["ghost-policy"] },
    risk: { level: "low", check_ids: ["ghost-risk"] },
    input_dependencies: {
      "ghost-input": { paths: [], complete: true },
    },
  })
  const result = resolveCheckPlan(request)
  assert.deepEqual(result.undeclared_check_ids, [
    "ghost-activity",
    "ghost-input",
    "ghost-policy",
    "ghost-risk",
  ])
  const expectedReasons: Record<string, string[]> = {
    "ghost-policy": ["referenced-by-policy", "undeclared"],
    "ghost-risk": ["referenced-by-risk", "undeclared"],
    "ghost-activity": ["referenced-by-activity", "undeclared"],
    "ghost-input": ["referenced-by-input-dependencies", "undeclared"],
  }
  for (const id of Object.keys(expectedReasons)) {
    const entry = requireEntry(result, id)
    assert.equal(entry.declared, false)
    assert.deepEqual(entry.availability, { status: "undeclared", reasons: ["not-in-catalog"] })
    assert.equal(entry.applicability.status, "unknown")
    assert.deepEqual(entry.applicability.reasons, expectedReasons[id])
    assert.deepEqual(entry.argv, [])
    assert.equal(entry.effect, null)
    assert.equal(entry.timeout_seconds, null)
    assert.equal(entry.owner, null)
    assert.deepEqual(entry.prerequisites, [])
    assert.deepEqual(entry.closure, {
      status: "unknown",
      scope: "full-subject-or-fresh-execution",
      inputs: null,
      reasons: ["declaration-unavailable"],
    })
  }
  assert.deepEqual(requireEntry(result, "ghost-policy").required_status, {
    status: "required",
    reasons: ["policy-required"],
  })
  assert.deepEqual(requireEntry(result, "ghost-risk").required_status, {
    status: "unknown",
    reasons: ["declaration-unavailable"],
  })

  const undeclaredFindings = findingsWithCode(result, "undeclared-check-reference")
  assert.equal(undeclaredFindings.length, 4)
  for (const finding of undeclaredFindings) {
    assert.equal(finding.level, "error")
    assert.ok(finding.check_id !== null)
  }
})

test("applicability precedence follows policy, risk, activity, complete selection and profile", () => {
  const result = resolveCheckPlan(
    baseRequest({
      declarations: [
        declaration({ id: "d-policy" }),
        declaration({ id: "d-risk", classification: "advisory" }),
        declaration({ id: "d-activity", classification: "advisory" }),
        declaration({ id: "d-excluded", classification: "required" }),
        declaration({ id: "d-excluded-advisory", classification: "advisory" }),
      ],
      activity: {
        profile: "fast",
        check_ids: ["d-policy", "d-risk", "d-activity"],
      },
      policy: { required_check_ids: ["d-policy"] },
      risk: { level: "low", check_ids: ["d-policy", "d-risk"] },
      diff: { paths: [], complete: true },
      input_dependencies: {
        "d-policy": { paths: [], complete: true },
        "d-risk": { paths: [], complete: true },
        "d-activity": { paths: [], complete: true },
        "d-excluded": { paths: [], complete: true },
        "d-excluded-advisory": { paths: [], complete: true },
      },
    }),
  )
  assert.deepEqual(requireEntry(result, "d-policy").applicability, {
    status: "applicable",
    reasons: [
      "explicit-activity-selected",
      "explicit-policy-required",
      "explicit-risk-affected",
    ],
  })
  assert.deepEqual(requireEntry(result, "d-risk").applicability, {
    status: "applicable",
    reasons: ["explicit-activity-selected", "explicit-risk-affected"],
  })
  assert.deepEqual(requireEntry(result, "d-activity").applicability, {
    status: "applicable",
    reasons: ["explicit-activity-selected"],
  })
  assert.deepEqual(requireEntry(result, "d-excluded").applicability, {
    status: "not-applicable",
    reasons: ["not-in-activity-selection"],
  })
  assert.deepEqual(requireEntry(result, "d-excluded-advisory").applicability, {
    status: "not-applicable",
    reasons: ["not-in-activity-selection"],
  })
  assert.deepEqual(requireEntry(result, "d-excluded").required_status, {
    status: "not-required",
    reasons: ["not-applicable"],
  })
  assert.deepEqual(requireEntry(result, "d-excluded-advisory").required_status, {
    status: "not-required",
    reasons: ["declaration-classification:advisory", "not-applicable"],
  })
})

test("profile applicability matches or excludes declared profiles", () => {
  const result = resolveCheckPlan(
    baseRequest({
      declarations: [
        declaration({ id: "in-profile", profiles: ["fast", "ci"] }),
        declaration({ id: "out-profile", profiles: ["full"], classification: "advisory" }),
      ],
      activity: { profile: "fast" },
      diff: { paths: [], complete: true },
      input_dependencies: {
        "in-profile": { paths: [], complete: true },
        "out-profile": { paths: [], complete: true },
      },
    }),
  )
  assert.deepEqual(requireEntry(result, "in-profile").applicability, {
    status: "applicable",
    reasons: ["profile-match:fast"],
  })
  assert.deepEqual(requireEntry(result, "out-profile").applicability, {
    status: "not-applicable",
    reasons: ["profile-excludes:fast"],
  })
  assert.equal(findingsWithCode(result, "unknown-requested-profile").length, 0)
})

test("unknown applicability is explicit and never becomes not-required or optional", () => {
  const result = resolveCheckPlan(
    baseRequest({
      declarations: [
        declaration({ id: "required-check", classification: "required" }),
        declaration({ id: "advisory-check", classification: "advisory" }),
      ],
      diff: { paths: [], complete: true },
      input_dependencies: {
        "required-check": { paths: [], complete: true },
        "advisory-check": { paths: [], complete: true },
      },
    }),
  )
  for (const id of ["required-check", "advisory-check"]) {
    const entry = requireEntry(result, id)
    assert.deepEqual(entry.applicability, {
      status: "unknown",
      reasons: ["no-applicability-input", "profile-unknown"],
    })
    assert.deepEqual(entry.required_status, {
      status: "unknown",
      reasons: ["applicability-unknown"],
    })
    assert.notEqual(entry.required_status.status, "not-required")
  }
  assert.deepEqual(result.unknown_applicability_ids, ["advisory-check", "required-check"])
  assert.deepEqual(result.unknown_required_status_ids, ["advisory-check", "required-check"])
  assert.deepEqual(result.required_check_ids, [])
  assert.equal(result.closure_complete, true)
})

test("undeclared requested profile is profile-not-declared and warns once per plan", () => {
  const result = resolveCheckPlan(
    baseRequest({
      declarations: [
        declaration({ id: "one" }),
        declaration({ id: "two" }),
      ],
      activity: { profile: "mystery" },
      diff: { paths: [], complete: true },
      input_dependencies: {
        one: { paths: [], complete: true },
        two: { paths: [], complete: true },
      },
    }),
  )
  for (const id of ["one", "two"]) {
    assert.deepEqual(requireEntry(result, id).applicability, {
      status: "unknown",
      reasons: ["no-applicability-input", "profile-not-declared:mystery"],
    })
  }
  assert.equal(result.profile, "mystery")
  const warnings = findingsWithCode(result, "unknown-requested-profile")
  assert.equal(warnings.length, 1)
  assert.equal(warnings[0]?.level, "warning")
  assert.equal(warnings[0]?.check_id, null)
})

test("no-applicability-input appears only when every explicit selection input is null", () => {
  const result = resolveCheckPlan(
    baseRequest({
      activity: { profile: null, check_ids: [] },
      policy: { required_check_ids: [] },
      risk: { level: "unknown", check_ids: null },
      diff: { paths: [], complete: true },
      input_dependencies: { alpha: { paths: [], complete: true } },
    }),
  )
  const entry = requireEntry(result, "alpha")
  assert.deepEqual(entry.applicability, {
    status: "not-applicable",
    reasons: ["not-in-activity-selection"],
  })
})

test("unavailable declarations stay unknown and are never made applicable by references", () => {
  const result = resolveCheckPlan(
    baseRequest({
      declarations: [
        declaration({ id: "invalid-ref", argv: [], profiles: ["fast"], classification: "required", effect: "read-only" }),
      ],
      activity: { profile: "fast", check_ids: ["invalid-ref"] },
      policy: { required_check_ids: ["invalid-ref"] },
      risk: { level: "low", check_ids: ["invalid-ref"] },
      input_dependencies: { "invalid-ref": { paths: ["a"], complete: true } },
      diff: { paths: ["a"], complete: true },
    }),
  )
  const entry = requireEntry(result, "invalid-ref")
  assert.equal(entry.availability.status, "invalid")
  assert.deepEqual(entry.applicability, {
    status: "unknown",
    reasons: [
      "invalid-declaration",
      "referenced-by-activity",
      "referenced-by-input-dependencies",
      "referenced-by-policy",
      "referenced-by-risk",
    ],
  })
  assert.deepEqual(entry.required_status, { status: "required", reasons: ["policy-required"] })
  assert.deepEqual(entry.closure, {
    status: "unknown",
    scope: "full-subject-or-fresh-execution",
    inputs: null,
    reasons: ["declaration-unavailable"],
  })
})

test("required status precedence: policy, high risk, unavailable, classification", () => {
  const base = {
    declarations: [
      declaration({ id: "policy-wins", classification: "advisory" }),
      declaration({ id: "high-risk", classification: "advisory" }),
      declaration({ id: "required-class", classification: "required" }),
      declaration({ id: "advisory-class", classification: "advisory" }),
    ],
    profiles: [...PROFILES],
    effect_classes: [...EFFECT_CLASSES],
    policy: { required_check_ids: ["policy-wins"] },
    risk: { level: "high", check_ids: ["high-risk"] },
    activity: { profile: "fast", check_ids: ["policy-wins", "high-risk", "required-class", "advisory-class"] },
    diff: { paths: [], complete: true },
    input_dependencies: {
      "policy-wins": { paths: [], complete: true },
      "high-risk": { paths: [], complete: true },
      "required-class": { paths: [], complete: true },
      "advisory-class": { paths: [], complete: true },
    },
  } satisfies CheckPlanRequest
  const high = resolveCheckPlan(base)
  assert.deepEqual(requireEntry(high, "policy-wins").required_status, {
    status: "required",
    reasons: ["policy-required"],
  })
  assert.deepEqual(requireEntry(high, "high-risk").required_status, {
    status: "required",
    reasons: ["high-risk-affected"],
  })
  assert.deepEqual(requireEntry(high, "required-class").required_status, {
    status: "required",
    reasons: ["declaration-classification:required"],
  })
  assert.deepEqual(requireEntry(high, "advisory-class").required_status, {
    status: "not-required",
    reasons: ["declaration-classification:advisory"],
  })

  const levels: readonly (CheckRiskLevel | null)[] = ["low", "medium", "unknown", null]
  for (const level of levels) {
    const result = resolveCheckPlan({
      ...base,
      risk: { level, check_ids: ["high-risk"] },
    })
    assert.deepEqual(requireEntry(result, "high-risk").applicability, {
      status: "applicable",
      reasons: ["explicit-activity-selected", "explicit-risk-affected"],
    })
    assert.deepEqual(requireEntry(result, "high-risk").required_status, {
      status: "not-required",
      reasons: ["declaration-classification:advisory"],
    })
  }

  const unavailable = resolveCheckPlan(
    baseRequest({
      declarations: [declaration({ id: "missing", argv: [] })],
      activity: { profile: "fast", check_ids: ["missing"] },
      diff: { paths: [], complete: true },
      input_dependencies: { missing: { paths: [], complete: true } },
    }),
  )
  assert.deepEqual(requireEntry(unavailable, "missing").required_status, {
    status: "unknown",
    reasons: ["declaration-unavailable"],
  })
})

test("authority is caller-only, malformed authority never uplifts and obligations stay separate", () => {
  const absent = resolveCheckPlan(
    baseRequest({
      activity: { profile: "fast" },
      diff: { paths: [], complete: true },
      input_dependencies: { alpha: { paths: [], complete: true } },
    }),
  )
  assert.deepEqual(absent.authority, { kind: null, status: null, source: "none" })
  assert.deepEqual(requireEntry(absent, "alpha").authority, {
    kind: null,
    status: null,
    source: "none",
  })

  const caller = resolveCheckPlan(
    baseRequest({
      declarations: [
        declaration({ id: "alpha" }),
        declaration({ id: "beta" }),
      ],
      policy: { authority: { kind: "human", status: "approved" } },
      activity: { profile: "fast" },
      diff: { paths: [], complete: true },
      input_dependencies: {
        alpha: { paths: [], complete: true },
        beta: { paths: [], complete: true },
      },
    }),
  )
  assert.deepEqual(caller.authority, { kind: "human", status: "approved", source: "caller" })
  const alphaAuthority = requireEntry(caller, "alpha").authority
  const betaAuthority = requireEntry(caller, "beta").authority
  assert.deepEqual(alphaAuthority, caller.authority)
  assert.deepEqual(betaAuthority, caller.authority)
  assert.notStrictEqual(alphaAuthority, caller.authority)
  assert.notStrictEqual(alphaAuthority, betaAuthority)

  const malformedValues: unknown[] = [
    "approved",
    [],
    {},
    { kind: "human" },
    { kind: "", status: "approved" },
    { kind: "human", status: 42 },
  ]
  for (const authorityValue of malformedValues) {
    const result = resolveRaw({
      declarations: [declaration()],
      profiles: [...PROFILES],
      effect_classes: [...EFFECT_CLASSES],
      policy: {
        authority: authorityValue,
        obligations: [OBLIGATION_ONE],
      },
    })
    assert.deepEqual(result.authority, { kind: null, status: null, source: "none" })
    assert.deepEqual(requireEntry(result, "alpha").authority, {
      kind: null,
      status: null,
      source: "none",
    })
    const invalidAuthority = findingsWithCode(result, "invalid-caller-authority")
    assert.equal(invalidAuthority.length, 1)
    assert.equal(invalidAuthority[0]?.level, "error")
    assert.equal(invalidAuthority[0]?.check_id, null)
    assert.equal(findingsWithCode(result, "malformed-caller-input").length, 0)
    assert.deepEqual(result.obligations.items, [OBLIGATION_ONE])
  }
})

test("input closure is known only with complete valid diff and dependency paths", () => {
  const known = resolveCheckPlan(
    baseRequest({
      activity: { profile: "fast" },
      diff: { paths: ["b.mjs", "a.mjs", "b.mjs", "c.mjs"], complete: true },
      input_dependencies: {
        alpha: { paths: ["c.mjs", "z.mjs", "a.mjs", "c.mjs"], complete: true },
      },
    }),
  )
  assert.deepEqual(requireEntry(known, "alpha").closure, {
    status: "known",
    scope: "changed-inputs",
    inputs: ["a.mjs", "c.mjs"],
    reasons: [],
  })
  assert.equal(known.closure_complete, true)

  const emptyKnown = resolveCheckPlan(
    baseRequest({
      activity: { profile: "fast" },
      diff: { paths: [], complete: true },
      input_dependencies: { alpha: { paths: [], complete: true } },
    }),
  )
  assert.deepEqual(requireEntry(emptyKnown, "alpha").closure, {
    status: "known",
    scope: "changed-inputs",
    inputs: [],
    reasons: [],
  })

  const diffAbsent = resolveCheckPlan(
    baseRequest({
      activity: { profile: "fast" },
      input_dependencies: { alpha: { paths: [], complete: true } },
    }),
  )
  assert.deepEqual(requireEntry(diffAbsent, "alpha").closure, {
    status: "unknown",
    scope: "full-subject-or-fresh-execution",
    inputs: null,
    reasons: ["diff-unknown"],
  })

  const diffIncomplete = resolveCheckPlan(
    baseRequest({
      activity: { profile: "fast" },
      diff: { paths: ["a.mjs"], complete: false },
      input_dependencies: { alpha: { paths: ["a.mjs"], complete: true } },
    }),
  )
  assert.deepEqual(requireEntry(diffIncomplete, "alpha").closure, {
    status: "unknown",
    scope: "full-subject-or-fresh-execution",
    inputs: null,
    reasons: ["diff-unknown"],
  })

  const diffInvalidPaths = resolveRaw({
    declarations: [declaration()],
    profiles: [...PROFILES],
    effect_classes: [...EFFECT_CLASSES],
    activity: { profile: "fast" },
    diff: { paths: ["a.mjs", ""], complete: true },
    input_dependencies: { alpha: { paths: ["a.mjs"], complete: true } },
  })
  assert.deepEqual(requireEntry(diffInvalidPaths, "alpha").closure, {
    status: "unknown",
    scope: "full-subject-or-fresh-execution",
    inputs: null,
    reasons: ["diff-invalid"],
  })
  assert.equal(findingsWithCode(diffInvalidPaths, "malformed-caller-input").length, 0)

  const diffNonArray = resolveRaw({
    declarations: [declaration()],
    profiles: [...PROFILES],
    effect_classes: [...EFFECT_CLASSES],
    activity: { profile: "fast" },
    diff: { paths: "a.mjs", complete: true },
    input_dependencies: { alpha: { paths: ["a.mjs"], complete: true } },
  })
  assert.deepEqual(requireEntry(diffNonArray, "alpha").closure.reasons, ["diff-invalid"])
})

test("unknown or malformed input dependencies conservatively keep full-subject closure", () => {
  const make = (dependencies: unknown): CheckPlanResult =>
    resolveRaw({
      declarations: [declaration()],
      profiles: [...PROFILES],
      effect_classes: [...EFFECT_CLASSES],
      activity: { profile: "fast" },
      diff: { paths: ["a.mjs"], complete: true },
      input_dependencies: dependencies,
    })

  assert.deepEqual(requireEntry(make(null), "alpha").closure, {
    status: "unknown",
    scope: "full-subject-or-fresh-execution",
    inputs: null,
    reasons: ["input-dependencies-unknown"],
  })
  assert.deepEqual(requireEntry(make({}), "alpha").closure.reasons, [
    "input-dependencies-unknown",
  ])
  assert.deepEqual(
    requireEntry(make({ alpha: null }), "alpha").closure.reasons,
    ["input-dependencies-unknown"],
  )
  assert.deepEqual(
    requireEntry(make({ alpha: { paths: ["a.mjs"], complete: false } }), "alpha").closure.reasons,
    ["input-dependencies-unknown"],
  )
  assert.deepEqual(
    requireEntry(make({ alpha: "not-an-object" }), "alpha").closure.reasons,
    ["input-dependencies-invalid"],
  )
  assert.deepEqual(
    requireEntry(make({ alpha: { paths: "a.mjs", complete: true } }), "alpha").closure.reasons,
    ["input-dependencies-invalid"],
  )
  assert.deepEqual(
    requireEntry(make({ alpha: { paths: ["a.mjs", ""], complete: true } }), "alpha").closure.reasons,
    ["input-dependencies-invalid"],
  )
  assert.equal(findingsWithCode(make({ alpha: "not-an-object" }), "malformed-caller-input").length, 0)

  const combined = resolveCheckPlan(
    baseRequest({
      activity: { profile: "fast" },
      diff: { paths: ["a.mjs"], complete: false },
      input_dependencies: { alpha: { paths: ["a.mjs"], complete: false } },
    }),
  )
  assert.deepEqual(requireEntry(combined, "alpha").closure, {
    status: "unknown",
    scope: "full-subject-or-fresh-execution",
    inputs: null,
    reasons: ["diff-unknown", "input-dependencies-unknown"],
  })
})

test("closure reasons for undeclared and invalid entries are exactly declaration-unavailable", () => {
  const result = resolveCheckPlan(
    baseRequest({
      declarations: [declaration({ id: "invalid-one", argv: [] })],
      activity: { profile: "fast", check_ids: ["invalid-one", "ghost"] },
      diff: { paths: ["a.mjs"], complete: true },
      input_dependencies: {
        "invalid-one": { paths: ["a.mjs"], complete: true },
        ghost: { paths: ["a.mjs"], complete: true },
      },
    }),
  )
  for (const id of ["invalid-one", "ghost"]) {
    const entry = requireEntry(result, id)
    assert.deepEqual(entry.closure.reasons, ["declaration-unavailable"])
    assert.equal(entry.closure.status, "unknown")
    assert.equal(entry.closure.scope, "full-subject-or-fresh-execution")
    assert.equal(entry.closure.inputs, null)
  }
})

test("closure_complete follows the pinned formula including empty plans", () => {
  const empty = resolveCheckPlan({
    declarations: [],
    profiles: [...PROFILES],
    effect_classes: [...EFFECT_CLASSES],
  })
  assert.deepEqual(empty.entries, [])
  assert.equal(empty.closure_complete, true)

  const notApplicableUnknownClosure = resolveCheckPlan(
    baseRequest({
      activity: { profile: "fast", check_ids: [] },
      diff: { paths: [], complete: true },
      input_dependencies: {},
    }),
  )
  const excluded = requireEntry(notApplicableUnknownClosure, "alpha")
  assert.equal(excluded.applicability.status, "not-applicable")
  assert.equal(excluded.required_status.status, "not-required")
  assert.equal(excluded.closure.status, "unknown")
  assert.equal(notApplicableUnknownClosure.closure_complete, true)

  const notApplicableRequired = resolveCheckPlan(
    baseRequest({
      activity: { profile: "fast", check_ids: [] },
      policy: { required_check_ids: ["alpha"] },
      diff: { paths: [], complete: true },
      input_dependencies: {},
    }),
  )
  assert.equal(requireEntry(notApplicableRequired, "alpha").required_status.status, "required")
  assert.equal(notApplicableRequired.closure_complete, false)

  const applicableUnknownClosure = resolveCheckPlan(
    baseRequest({
      activity: { profile: "fast" },
      diff: { paths: [], complete: true },
      input_dependencies: {},
    }),
  )
  assert.equal(applicableUnknownClosure.closure_complete, false)

  const applicableKnownClosure = resolveCheckPlan(
    baseRequest({
      activity: { profile: "fast" },
      diff: { paths: [], complete: true },
      input_dependencies: { alpha: { paths: [], complete: true } },
    }),
  )
  assert.equal(applicableKnownClosure.closure_complete, true)
})

test("obligations and criteria pass through unchanged, distinct and in supplied order", () => {
  const obligations = [OBLIGATION_TWO, OBLIGATION_ONE, OBLIGATION_TWO]
  const criteria = [CRITERION_TWO, CRITERION_ONE, CRITERION_TWO]
  const result = resolveCheckPlan(
    baseRequest({
      policy: { obligations },
      criteria,
      activity: { profile: "fast" },
    }),
  )
  assert.equal(result.obligations.provided, true)
  assert.equal(result.criteria.provided, true)
  assert.deepEqual(result.obligations.items, obligations)
  assert.deepEqual(result.criteria.items, criteria)
  assert.notStrictEqual(result.obligations.items, obligations)
  assert.notStrictEqual(result.criteria.items, criteria)
  assert.notDeepEqual(result.obligations.items, result.criteria.items)
  assert.deepEqual(OBLIGATION_ONE.applicability, { condition: null, profile: "feature" })
  assert.deepEqual(CRITERION_ONE.source, { line: 50 })
  assert.deepEqual(requireEntry(result, "alpha").authority, {
    kind: null,
    status: null,
    source: "none",
  })

  result.obligations.items.push(OBLIGATION_ONE)
  assert.equal(obligations.length, 3)

  const emptyProvided = resolveCheckPlan(
    baseRequest({ policy: { obligations: [] }, criteria: [] }),
  )
  assert.deepEqual(emptyProvided.obligations, { provided: true, items: [] })
  assert.deepEqual(emptyProvided.criteria, { provided: true, items: [] })

  const noObligations = resolveCheckPlan(baseRequest({ criteria }))
  assert.deepEqual(noObligations.obligations, { provided: false, items: [] })
  assert.deepEqual(noObligations.criteria, { provided: true, items: criteria })
})

test("invalid canonical catalogs are explicit and suppress membership failure codes", () => {
  const missingDeclarations = resolveCheckPlan({
    profiles: [...PROFILES],
    effect_classes: [...EFFECT_CLASSES],
    policy: { required_check_ids: ["ghost"] },
  })
  const catalogFindings = missingDeclarations.findings.filter(
    (finding) => finding.code === "invalid-canonical-catalog",
  )
  assert.equal(catalogFindings.length, 1)
  assert.equal(catalogFindings[0]?.check_id, null)
  assert.deepEqual(requireEntry(missingDeclarations, "ghost").availability, {
    status: "undeclared",
    reasons: ["not-in-catalog"],
  })

  const invalidProfiles = resolveCheckPlan({
    declarations: [declaration()],
    effect_classes: [...EFFECT_CLASSES],
  })
  const profileEntry = requireEntry(invalidProfiles, "alpha")
  assert.equal(profileEntry.declared, false)
  assert.deepEqual(profileEntry.availability.reasons, [
    "invalid-canonical-catalog",
    "invalid-declaration",
  ])
  assert.equal(findingsWithCode(invalidProfiles, "unknown-declaration-profile").length, 0)
  assert.equal(
    invalidProfiles.findings.filter(
      (finding) => finding.code === "invalid-canonical-catalog" && finding.check_id === null,
    ).length,
    1,
  )
  assert.equal(
    invalidProfiles.findings.filter(
      (finding) => finding.code === "invalid-canonical-catalog" && finding.check_id === "alpha",
    ).length,
    1,
  )
  assert.equal(findingsWithCode(invalidProfiles, "malformed-caller-input").length, 0)

  const invalidEffects = resolveCheckPlan({
    declarations: [declaration({ effect: "nope" })],
    profiles: [...PROFILES],
  })
  const effectEntry = requireEntry(invalidEffects, "alpha")
  assert.deepEqual(effectEntry.availability.reasons, [
    "invalid-canonical-catalog",
    "invalid-declaration",
  ])
  assert.equal(findingsWithCode(invalidEffects, "unknown-declaration-effect").length, 0)

  const allInvalid = resolveCheckPlan({})
  assert.equal(
    allInvalid.findings.filter((finding) => finding.code === "invalid-canonical-catalog").length,
    3,
  )
  assert.equal(allInvalid.findings.filter((finding) => finding.check_id === null).length, 3)
})

test("malformed caller inputs become null with one malformed-caller-input each", () => {
  const nonObjectInputs: Array<[string, unknown]> = [
    ["activity", "bad"],
    ["policy", []],
    ["risk", 42],
    ["diff", "bad"],
    ["input_dependencies", []],
  ]
  for (const [field, value] of nonObjectInputs) {
    const request: Record<string, unknown> = {
      declarations: [declaration()],
      profiles: [...PROFILES],
      effect_classes: [...EFFECT_CLASSES],
    }
    request[field] = value
    const result = resolveRaw(request)
    const malformed = findingsWithCode(result, "malformed-caller-input")
    assert.equal(malformed.length, 1, `expected one malformed finding for ${field}`)
    assert.equal(malformed[0]?.level, "warning")
    assert.equal(malformed[0]?.check_id, null)
    assert.ok(malformed[0]?.message.length)
    assert.equal(result.entries.some((entry) => entry.declared === false && entry.id === "alpha"), false)
  }

  const badLists = resolveRaw({
    declarations: [declaration()],
    profiles: [...PROFILES],
    effect_classes: [...EFFECT_CLASSES],
    activity: { profile: 7, check_ids: "alpha" },
    policy: { required_check_ids: ["alpha", 2], obligations: {} },
    risk: { level: "extreme", check_ids: [1] },
    criteria: {},
  })
  const malformed = findingsWithCode(badLists, "malformed-caller-input")
  assert.equal(malformed.length, 7)
  assert.equal(badLists.profile, null)
  const entry = requireEntry(badLists, "alpha")
  assert.equal(entry.declared, true)
  assert.deepEqual(entry.applicability, {
    status: "unknown",
    reasons: ["no-applicability-input", "profile-unknown"],
  })
  assert.deepEqual(badLists.obligations, { provided: false, items: [] })
  assert.deepEqual(badLists.criteria, { provided: false, items: [] })
  assert.equal(badLists.findings.some((finding) => finding.code === "undeclared-check-reference"), false)

  const invalidAuthorityOnly = resolveRaw({
    declarations: [declaration()],
    profiles: [...PROFILES],
    effect_classes: [...EFFECT_CLASSES],
    policy: { authority: { kind: "", status: "approved" } },
  })
  assert.equal(findingsWithCode(invalidAuthorityOnly, "invalid-caller-authority").length, 1)
  assert.equal(findingsWithCode(invalidAuthorityOnly, "malformed-caller-input").length, 0)
})

test("entries and summary lists are code-unit sorted, deduplicated and order-independent", () => {
  const declarations = [
    declaration({ id: "z", profiles: ["fast"] }),
    declaration({ id: "A", profiles: ["full"] }),
    declaration({ id: "a", profiles: ["fast"] }),
    declaration({ id: "B", profiles: ["fast"] }),
  ]
  const first = resolveCheckPlan(
    baseRequest({
      declarations,
      activity: { profile: "fast" },
      policy: { required_check_ids: ["z", "z"] },
      diff: { paths: [], complete: true },
      input_dependencies: {
        z: { paths: [], complete: true },
        A: { paths: [], complete: true },
        a: { paths: [], complete: true },
        B: { paths: [], complete: true },
      },
    }),
  )
  assert.deepEqual(
    first.entries.map((entry) => entry.id),
    ["A", "B", "a", "z"],
  )
  assert.deepEqual(first.required_check_ids, ["B", "a", "z"])
  assert.deepEqual(first.applicable_check_ids, ["B", "a", "z"])
  assert.deepEqual(requireEntry(first, "z").applicability.reasons, [
    "explicit-policy-required",
  ])

  const reorderedDeclarations = [...declarations].reverse()
  const second = resolveCheckPlan(
    baseRequest({
      declarations: reorderedDeclarations,
      activity: { profile: "fast" },
      policy: { required_check_ids: ["z", "z"] },
      diff: { paths: [], complete: true },
      input_dependencies: {
        B: { paths: [], complete: true },
        a: { paths: [], complete: true },
        A: { paths: [], complete: true },
        z: { paths: [], complete: true },
      },
    }),
  )
  assert.deepEqual(first, second)
})

test("repeated calls are deeply equal and never mutate frozen inputs", () => {
  const inputArray = ["scripts/alpha.mjs", "README.md"]
  const dependencyPaths = ["scripts/alpha.mjs"]
  const declarations: readonly CheckDeclaration[] = Object.freeze([Object.freeze(declaration())])
  const request: CheckPlanRequest = Object.freeze({
    declarations: Object.freeze(declarations),
    profiles: Object.freeze([...PROFILES]),
    effect_classes: Object.freeze([...EFFECT_CLASSES]),
    activity: Object.freeze({ profile: "fast", check_ids: null }),
    policy: Object.freeze({
      required_check_ids: Object.freeze(["alpha"]),
      authority: Object.freeze({ kind: "human", status: "approved" }),
      obligations: Object.freeze([OBLIGATION_ONE]),
    }),
    risk: Object.freeze({ level: "high", check_ids: Object.freeze(["alpha"]) }),
    diff: Object.freeze({ paths: Object.freeze(inputArray), complete: true }),
    input_dependencies: Object.freeze({
      alpha: Object.freeze({ paths: Object.freeze(dependencyPaths), complete: true }),
    }),
    criteria: Object.freeze([CRITERION_ONE]),
  })

  const before = JSON.stringify(request)
  const first = resolveCheckPlan(request)
  const second = resolveCheckPlan(request)
  assert.deepEqual(first, second)
  assert.equal(JSON.stringify(request), before)
  assert.deepEqual(inputArray, ["scripts/alpha.mjs", "README.md"])
  assert.deepEqual(dependencyPaths, ["scripts/alpha.mjs"])
  assert.deepEqual(first.findings, [])
})

test("findings are sorted by code, check id and message with stable messages", () => {
  const declarations = [
    declaration({ id: "dup" }),
    declaration({ id: "dup" }),
    declaration({ id: "bad", argv: [] }),
  ]
  const result = resolveCheckPlan(
    baseRequest({
      declarations,
      activity: { profile: "mystery", check_ids: ["ghost"] },
      policy: { required_check_ids: ["ghost"] },
    }),
  )
  const keys = result.findings.map(
    (finding) => `${finding.code}\u0000${finding.check_id ?? ""}\u0000${finding.message}`,
  )
  assert.deepEqual(keys, [...keys].sort())
  const duplicate = findingsWithCode(result, "duplicate-declaration-id")
  assert.equal(duplicate.length, 1)
  assert.equal(duplicate[0]?.check_id, "dup")
  assert.ok((duplicate[0]?.message.length ?? 0) > 0)
  for (const finding of result.findings) {
    assert.ok(finding.message.length > 0)
    assert.ok(finding.level === "error" || finding.level === "warning")
  }
})

test("plain resolver copies supplied argv without applying profile overrides", () => {
  const result = resolveCheckPlan(
    baseRequest({
      declarations: [
        declaration({
          id: "override-check",
          argv: ["node", "--test", "tests.mjs"],
          profileArgv: { ci: ["node", "--test", "--experimental-test-coverage", "tests.mjs"] },
          profiles: ["ci"],
        }),
      ],
      activity: { profile: "ci" },
      diff: { paths: [], complete: true },
      input_dependencies: { "override-check": { paths: [], complete: true } },
    }),
  )
  assert.deepEqual(requireEntry(result, "override-check").argv, ["node", "--test", "tests.mjs"])
  assert.deepEqual(requireEntry(result, "override-check").applicability, {
    status: "applicable",
    reasons: ["profile-match:ci"],
  })
})
