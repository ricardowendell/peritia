// gate.test.ts — model-free node:test suite for the pure SPEC-0246
// check-gate evaluator. It imports only pure TypeScript modules and
// node:test/assert; it touches no filesystem, subprocess, `.mjs` module,
// network, clock, randomness or model.

import { test } from "node:test"
import assert from "node:assert/strict"
import {
  CHECK_GATE_DECISIONS,
  CHECK_GATE_LOCAL_REASONS,
  CHECK_GATE_MODES,
  evaluateCheckGate,
} from "./gate.ts"
import type {
  CheckGateDisclosure,
  CheckGateReason,
  CheckGateResult,
} from "./gate.ts"
import { packetDigest, findingsDigest } from "../evidence/review-gate.ts"

const DIGEST_A = `sha256:${"a".repeat(64)}`
const DIGEST_B = `sha256:${"b".repeat(64)}`
const DIGEST_C = `sha256:${"c".repeat(64)}`
const DIGEST_D = `sha256:${"d".repeat(64)}`

function makePlan(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    required_check_ids: [],
    applicable_check_ids: [],
    unknown_applicability_ids: [],
    unknown_required_status_ids: [],
    undeclared_check_ids: [],
    closure_complete: true,
    obligations: { provided: false, items: [] },
    criteria: { provided: false, items: [] },
    findings: [],
    ...overrides,
  }
}

function fact(
  checkId: string,
  outcome: string,
  digest: string = DIGEST_A,
): Record<string, unknown> {
  return { check_id: checkId, outcome, fact_digest: digest }
}

function makeRelevance(
  summary: Record<string, unknown> = {},
  findings: unknown[] = [],
): Record<string, unknown> {
  return {
    summary: {
      deterministic_supported_obligation_ids: [],
      semantic_supported_obligation_ids: [],
      mixed_supported_obligation_ids: [],
      unsupported_obligation_ids: [],
      ineligible_obligation_ids: [],
      unknown_obligation_ids: [],
      conflicting_predicate_ids: [],
      ...summary,
    },
    findings,
  }
}

function reasonCodes(result: CheckGateResult): string[] {
  return result.reasons.map((reason) => reason.code)
}

function disclosureCodes(result: CheckGateResult): string[] {
  return result.disclosures.map((disclosure) => disclosure.code)
}

function reasonsWithCode(result: CheckGateResult, code: string): CheckGateReason[] {
  return result.reasons.filter((reason) => reason.code === code)
}

function disclosuresWithCode(result: CheckGateResult, code: string): CheckGateDisclosure[] {
  return result.disclosures.filter((disclosure) => disclosure.code === code)
}

function makeReceipt(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    schema_version: "1.0.0",
    id: "receipt-1",
    created_at: "2026-12-16T00:00:00.000Z",
    producer: { name: "gate-runner", version: "1.0.0" },
    subject: { repo: "example/repo", base: null, tree: DIGEST_A },
    inputs: [],
    policy_digest: DIGEST_B,
    execution_identity: {
      model: "unknown",
      harness: "gate-runner@1.0.0",
      prompt_context: "unknown",
      fixtures_skills: "unknown",
      isolation: "unknown",
      environment: "unknown",
    },
    grading_identity: {
      oracle_assertions: "x",
      rubric: "x",
      judge: "unknown",
      scoring_policy: "x",
    },
    evidence_basis: "execution",
    derived_from: null,
    results: [{ id: "lint", result: "pass" }],
    ...overrides,
  }
}

function makeReviewBundle(): {
  packet: Record<string, unknown>
  findings: Record<string, unknown>
  verdict: Record<string, unknown>
} {
  const packet: Record<string, unknown> = {
    schema_version: "1.0.0",
    id: "review-1",
    created_at: "2026-12-16T00:00:00.000Z",
    subject: {
      base: "base",
      head: "head",
      working_tree_digest: DIGEST_A,
      reviewed_subject_digest: DIGEST_B,
    },
    spec: {
      id: "SPEC-1",
      digest: DIGEST_C,
      scope: ["src/"],
      criteria: [{ id: "AC-1", text_digest: DIGEST_D }],
    },
    policy_digest: DIGEST_A,
    diff: { files: ["src/a.js"] },
    checks: [],
    evidence: [],
    exceptions: [],
  }
  const packetHash = packetDigest(packet)
  const findingsBase: Record<string, unknown> = {
    schema_version: "1.0.0",
    packet_digest: packetHash,
    findings: [],
    criteria_coverage: [{ id: "AC-1", status: "satisfied" }],
  }
  const findingsHash = findingsDigest(findingsBase)
  if (findingsHash === null) throw new Error("findings digest failed")
  const findings = { ...findingsBase, findings_digest: findingsHash }
  const verdict = {
    schema_version: "1.0.0",
    packet_digest: packetHash,
    findings_digest: findingsHash,
    semantic: "APPROVE",
    rationale: null,
  }
  return { packet, findings, verdict }
}

test("exports exact frozen constants and evaluateCheckGate", () => {
  assert.deepEqual([...CHECK_GATE_MODES], ["assessment", "enforcement"])
  assert.deepEqual([...CHECK_GATE_DECISIONS], [
    "deny",
    "incomplete",
    "requires_approval",
    "allow",
  ])
  assert.deepEqual([...CHECK_GATE_LOCAL_REASONS], [
    "approval_required",
    "conflicting_facts",
    "conflicting_predicate_result",
    "enforcement_without_review",
    "incomplete_observations",
    "invalid_authority",
    "invalid_evidence_request",
    "invalid_fact",
    "invalid_facts",
    "invalid_mode",
    "invalid_plan",
    "invalid_relevance",
    "invalid_review_request",
    "malformed_request",
    "missing_observations",
    "missing_relevance",
    "obligation_ineligible",
    "obligation_unknown",
    "obligation_unsupported",
    "observations_require_enforcement",
    "plan_finding_error",
    "relevance_finding_error",
    "required_check_error",
    "required_check_failed",
    "required_check_missing_fact",
    "required_check_not_applicable",
    "required_check_unknown",
    "required_checks_require_enforcement",
    "semantic_authority_requires_enforcement",
    "semantic_support_requires_approval",
    "undeclared_check",
    "unknown_applicability",
    "unknown_closure",
    "unknown_required_status",
  ])
  for (const constant of [
    CHECK_GATE_MODES,
    CHECK_GATE_DECISIONS,
    CHECK_GATE_LOCAL_REASONS,
  ]) {
    assert.equal(Object.isFrozen(constant), true)
  }
  assert.equal(typeof evaluateCheckGate, "function")
})

test("malformed root and unknown keys win over invalid mode; absent mode means assessment", () => {
  for (const raw of [undefined, null, [], "x", 5, true]) {
    assert.deepEqual(evaluateCheckGate(raw), {
      decision: "incomplete",
      reasons: [{ code: "malformed_request" }],
      disclosures: [],
    })
  }
  assert.deepEqual(evaluateCheckGate({ mode: "x", bogus: 1 }), {
    decision: "incomplete",
    reasons: [{ code: "malformed_request" }],
    disclosures: [],
  })
  assert.deepEqual(evaluateCheckGate({ bogus: 1 }), {
    decision: "incomplete",
    reasons: [{ code: "malformed_request" }],
    disclosures: [],
  })
  assert.deepEqual(evaluateCheckGate({ mode: "x" }), {
    decision: "incomplete",
    reasons: [{ code: "invalid_mode" }],
    disclosures: [],
  })
  assert.deepEqual(evaluateCheckGate({ mode: null }), {
    decision: "incomplete",
    reasons: [{ code: "invalid_mode" }],
    disclosures: [],
  })
  assert.deepEqual(evaluateCheckGate({ mode: "assessment", plan: makePlan() }), {
    decision: "allow",
    reasons: [],
    disclosures: [],
  })
  assert.deepEqual(evaluateCheckGate({ plan: makePlan() }), {
    decision: "allow",
    reasons: [],
    disclosures: [],
  })
})

test("invalid plan shapes fail closed with invalid_plan and skip facts/relevance", () => {
  const badPlans: unknown[] = [
    undefined,
    null,
    [],
    "plan",
    makePlan({ required_check_ids: undefined }),
    makePlan({ required_check_ids: [" "] }),
    makePlan({ applicable_check_ids: "a" }),
    makePlan({ unknown_applicability_ids: [1] }),
    makePlan({ unknown_required_status_ids: [""] }),
    makePlan({ undeclared_check_ids: [null] }),
    makePlan({ closure_complete: "yes" }),
    makePlan({ obligations: null }),
    makePlan({ obligations: { provided: "true", items: [] } }),
    makePlan({ obligations: { provided: true, items: "no" } }),
    makePlan({ criteria: { provided: false } }),
    makePlan({ findings: {} }),
    makePlan({ findings: [{ level: "info", code: "x", check_id: null, message: "m" }] }),
    makePlan({ findings: [{ level: "error", code: " ", check_id: null, message: "m" }] }),
    makePlan({ findings: [{ level: "error", code: "x", check_id: 1, message: "m" }] }),
    makePlan({ findings: [{ level: "error", code: "x", check_id: null, message: 1 }] }),
  ]
  for (const plan of badPlans) {
    const result = evaluateCheckGate({
      plan,
      facts: "not-array",
      relevance: "not-relevance",
    })
    assert.equal(result.decision, "incomplete")
    assert.deepEqual(reasonCodes(result), ["invalid_plan"])
    assert.deepEqual(result.disclosures, [])
  }
})

test("plan findings errors vs warnings and unknown lists/closure", () => {
  const result = evaluateCheckGate({
    plan: makePlan({
      findings: [
        { level: "error", code: "plan-error", check_id: "lint", message: "boom" },
        { level: "warning", code: "plan-warn", check_id: null, message: "soft" },
      ],
      unknown_applicability_ids: ["b", "a", "a"],
      unknown_required_status_ids: ["req"],
      undeclared_check_ids: ["ghost"],
      closure_complete: false,
    }),
  })
  assert.equal(result.decision, "incomplete")
  assert.deepEqual(reasonCodes(result), [
    "plan_finding_error",
    "undeclared_check",
    "unknown_applicability",
    "unknown_applicability",
    "unknown_closure",
    "unknown_required_status",
  ])
  assert.deepEqual(reasonsWithCode(result, "plan_finding_error"), [
    { code: "plan_finding_error", check_id: "lint", message: "boom" },
  ])
  assert.deepEqual(result.disclosures, [
    { code: "plan_warning", check_id: null, message: "soft" },
  ])
  const warningsOnly = evaluateCheckGate({
    plan: makePlan({
      findings: [{ level: "warning", code: "w", check_id: "lint", message: "warn" }],
    }),
  })
  assert.equal(warningsOnly.decision, "allow")
  assert.deepEqual(warningsOnly.reasons, [])
  assert.deepEqual(disclosureCodes(warningsOnly), ["plan_warning"])
})

test("plan obligations require relevance and an all-empty valid relevance is missing_relevance", () => {
  const missing = evaluateCheckGate({
    plan: makePlan({ obligations: { provided: true, items: [] } }),
  })
  assert.equal(missing.decision, "incomplete")
  assert.deepEqual(reasonCodes(missing), ["missing_relevance"])

  const empty = evaluateCheckGate({
    plan: makePlan({ obligations: { provided: true, items: [] } }),
    relevance: makeRelevance(),
  })
  assert.equal(empty.decision, "incomplete")
  assert.deepEqual(reasonCodes(empty), ["missing_relevance"])

  const notProvided = evaluateCheckGate({
    plan: makePlan({ obligations: { provided: false, items: [] } }),
  })
  assert.equal(notProvided.decision, "allow")
  assert.deepEqual(notProvided.reasons, [])

  const deterministic = evaluateCheckGate({
    plan: makePlan({ obligations: { provided: true, items: [] } }),
    relevance: makeRelevance({
      deterministic_supported_obligation_ids: ["OB-1"],
    }),
  })
  assert.equal(deterministic.decision, "allow")
  assert.deepEqual(deterministic.reasons, [])
  assert.deepEqual(deterministic.disclosures, [])
})

test("required facts gate only required∩applicable ids and ignore other entries", () => {
  const guarded = evaluateCheckGate({
    plan: makePlan({
      required_check_ids: ["a", "z"],
      applicable_check_ids: ["a", "b"],
    }),
    facts: [fact("z", "fail"), fact("b", "fail")],
  })
  assert.equal(guarded.decision, "incomplete")
  assert.deepEqual(reasonCodes(guarded), ["required_check_missing_fact"])
  assert.deepEqual(reasonsWithCode(guarded, "required_check_missing_fact"), [
    { code: "required_check_missing_fact", check_id: "a" },
  ])
})

test("facts validation fails closed on non-array and invalid elements", () => {
  const notArray = evaluateCheckGate({
    plan: makePlan({
      required_check_ids: ["a"],
      applicable_check_ids: ["a"],
      findings: [{ level: "error", code: "x", check_id: null, message: "m" }],
    }),
    facts: "nope",
  })
  assert.equal(notArray.decision, "incomplete")
  assert.deepEqual(reasonCodes(notArray).sort(), ["invalid_facts", "plan_finding_error"])

  const invalidElements: unknown[] = [
    [null],
    [{ check_id: " ", outcome: "pass", fact_digest: DIGEST_A }],
    [{ check_id: "a", outcome: "maybe", fact_digest: DIGEST_A }],
    [{ check_id: "a", outcome: "pass", fact_digest: "" }],
    [{ check_id: "a", outcome: "pass" }],
  ]
  for (const facts of invalidElements) {
    const result = evaluateCheckGate({
      plan: makePlan({
        required_check_ids: ["a"],
        applicable_check_ids: ["a"],
      }),
      facts,
    })
    assert.equal(result.decision, "incomplete")
    assert.deepEqual(reasonCodes(result), ["invalid_fact"])
  }
})

test("required fact outcomes map to exact reasons and decisions", () => {
  const basePlan = makePlan({
    required_check_ids: ["a"],
    applicable_check_ids: ["a"],
  })
  const cases: Array<[string, string, string[]]> = [
    ["pass", "allow", []],
    ["fail", "deny", ["required_check_failed"]],
    ["unknown", "incomplete", ["required_check_unknown"]],
    ["error", "incomplete", ["required_check_error"]],
    ["not_applicable", "incomplete", ["required_check_not_applicable"]],
  ]
  for (const [outcome, decision, codes] of cases) {
    const result = evaluateCheckGate({
      plan: basePlan,
      facts: [fact("a", outcome)],
    })
    assert.equal(result.decision, decision, outcome)
    assert.deepEqual(reasonCodes(result), codes, outcome)
    if (codes.length > 0) {
      assert.deepEqual(reasonsWithCode(result, codes[0] ?? ""), [
        { code: codes[0] ?? "", check_id: "a" },
      ])
    }
  }
  const missing = evaluateCheckGate({ plan: basePlan, facts: [] })
  assert.equal(missing.decision, "incomplete")
  assert.deepEqual(missing.reasons, [{ code: "required_check_missing_fact", check_id: "a" }])
})

test("duplicate facts disclose while conflicting (outcome, fact_digest) pairs conflict", () => {
  const basePlan = makePlan({
    required_check_ids: ["a"],
    applicable_check_ids: ["a"],
  })
  const duplicate = evaluateCheckGate({
    plan: basePlan,
    facts: [fact("a", "pass", DIGEST_A), fact("a", "pass", DIGEST_A)],
  })
  assert.equal(duplicate.decision, "allow")
  assert.deepEqual(duplicate.reasons, [])
  assert.deepEqual(duplicate.disclosures, [{ code: "duplicate_fact", check_id: "a" }])

  for (const facts of [
    [fact("a", "pass", DIGEST_A), fact("a", "pass", DIGEST_B)],
    [fact("a", "pass", DIGEST_A), fact("a", "fail", DIGEST_A)],
    [fact("a", "pass", DIGEST_A), fact("a", "pass", DIGEST_A), fact("a", "fail", DIGEST_B)],
  ]) {
    const conflict = evaluateCheckGate({ plan: basePlan, facts })
    assert.equal(conflict.decision, "incomplete")
    assert.deepEqual(conflict.reasons, [{ code: "conflicting_facts", check_id: "a" }])
    assert.deepEqual(conflict.disclosures, [])
  }
})

test("approval-required checks require approval unless caller approved is true", () => {
  const plan = makePlan({
    required_check_ids: ["a", "b"],
    applicable_check_ids: ["a", "b"],
  })
  const facts = [fact("a", "pass"), fact("b", "pass")]
  const needs = evaluateCheckGate({
    plan,
    facts,
    authority: { approval_required_check_ids: ["b"] },
  })
  assert.equal(needs.decision, "requires_approval")
  assert.deepEqual(needs.reasons, [{ code: "approval_required", check_id: "b" }])

  const approved = evaluateCheckGate({
    plan,
    facts,
    authority: { approval_required_check_ids: ["b"], approved: true },
  })
  assert.equal(approved.decision, "allow")
  assert.deepEqual(approved.reasons, [])

  const unrelated = evaluateCheckGate({
    plan,
    facts,
    authority: { approval_required_check_ids: ["c"] },
  })
  assert.equal(unrelated.decision, "allow")
})

test("invalid relevance shapes fail closed with invalid_relevance", () => {
  const badRelevance: unknown[] = [
    "relevance",
    [],
    {},
    { summary: null, findings: [] },
    makeRelevance({ deterministic_supported_obligation_ids: "x" }),
    makeRelevance({ semantic_supported_obligation_ids: [""] }),
    makeRelevance({ mixed_supported_obligation_ids: [1] }),
    makeRelevance({ unsupported_obligation_ids: [null] }),
    makeRelevance({ ineligible_obligation_ids: [false] }),
    makeRelevance({ unknown_obligation_ids: [{}] }),
    makeRelevance({ conflicting_predicate_ids: [1] }),
    { summary: makeRelevance().summary, findings: "no" },
    makeRelevance({}, [
      { level: "info", code: "x", obligation_id: null, predicate: null, message: "m" },
    ]),
    makeRelevance({}, [
      { level: "error", code: " ", obligation_id: null, predicate: null, message: "m" },
    ]),
    makeRelevance({}, [
      { level: "error", code: "x", obligation_id: 1, predicate: null, message: "m" },
    ]),
    makeRelevance({}, [
      { level: "error", code: "x", obligation_id: null, predicate: 1, message: "m" },
    ]),
    makeRelevance({}, [
      { level: "error", code: "x", obligation_id: null, predicate: null, message: 1 },
    ]),
  ]
  for (const relevance of badRelevance) {
    const result = evaluateCheckGate({ plan: makePlan(), relevance })
    assert.equal(result.decision, "incomplete")
    assert.deepEqual(reasonCodes(result), ["invalid_relevance"])
  }
})

test("relevance obligation states disclose semantic/mixed support and map distinct incomplete codes", () => {
  const semantic = evaluateCheckGate({
    plan: makePlan(),
    relevance: makeRelevance({
      deterministic_supported_obligation_ids: ["OB-DET"],
      semantic_supported_obligation_ids: ["OB-SEM"],
      mixed_supported_obligation_ids: ["OB-SEM", "OB-MIX"],
      ineligible_obligation_ids: ["OB-INEL"],
      unknown_obligation_ids: ["OB-UNK"],
      unsupported_obligation_ids: ["OB-UNSUP"],
      conflicting_predicate_ids: ["p-conflict"],
    }),
    facts: [],
  })
  assert.equal(semantic.decision, "incomplete")
  assert.deepEqual(disclosureCodes(semantic), ["obligation_semantic_support", "obligation_semantic_support"])
  assert.deepEqual(semantic.disclosures, [
    {
      code: "obligation_semantic_support",
      obligation_id: "OB-MIX",
      label: "semantic support, not deterministic proof",
    },
    {
      code: "obligation_semantic_support",
      obligation_id: "OB-SEM",
      label: "semantic support, not deterministic proof",
    },
  ])
  assert.deepEqual(reasonsWithCode(semantic, "semantic_support_requires_approval"), [
    { code: "semantic_support_requires_approval", obligation_id: "OB-MIX" },
    { code: "semantic_support_requires_approval", obligation_id: "OB-SEM" },
  ])
  assert.deepEqual(reasonCodes(semantic).filter((code) => code === "obligation_ineligible"), [
    "obligation_ineligible",
  ])
  assert.deepEqual(reasonsWithCode(semantic, "obligation_ineligible"), [
    { code: "obligation_ineligible", obligation_id: "OB-INEL" },
  ])
  assert.deepEqual(reasonsWithCode(semantic, "obligation_unknown"), [
    { code: "obligation_unknown", obligation_id: "OB-UNK" },
  ])
  assert.deepEqual(reasonsWithCode(semantic, "obligation_unsupported"), [
    { code: "obligation_unsupported", obligation_id: "OB-UNSUP" },
  ])
  assert.deepEqual(reasonsWithCode(semantic, "conflicting_predicate_result"), [
    { code: "conflicting_predicate_result", predicate: "p-conflict" },
  ])
  assert.equal(reasonCodes(semantic).includes("semantic_support"), false)

  const approved = evaluateCheckGate({
    plan: makePlan(),
    relevance: makeRelevance({ semantic_supported_obligation_ids: ["OB-SEM"] }),
    authority: { approved: true },
  })
  assert.equal(approved.decision, "allow")
  assert.deepEqual(approved.reasons, [])
  assert.deepEqual(approved.disclosures, [
    {
      code: "obligation_semantic_support",
      obligation_id: "OB-SEM",
      label: "semantic support, not deterministic proof",
    },
  ])

  const semanticOnly = evaluateCheckGate({
    plan: makePlan(),
    relevance: makeRelevance({ semantic_supported_obligation_ids: ["OB-SEM"] }),
  })
  assert.equal(semanticOnly.decision, "requires_approval")
  assert.deepEqual(semanticOnly.reasons, [
    { code: "semantic_support_requires_approval", obligation_id: "OB-SEM" },
  ])
})

test("relevance error findings map and warnings are ignored", () => {
  const result = evaluateCheckGate({
    plan: makePlan(),
    relevance: makeRelevance({}, [
      {
        level: "error",
        code: "bad-obligation",
        obligation_id: "OB-1",
        predicate: "p1",
        message: "broken",
      },
      {
        level: "warning",
        code: "warn",
        obligation_id: null,
        predicate: null,
        message: "ignored",
      },
    ]),
  })
  assert.equal(result.decision, "incomplete")
  assert.deepEqual(result.reasons, [
    {
      code: "relevance_finding_error",
      obligation_id: "OB-1",
      predicate: "p1",
      message: "broken",
    },
  ])
  assert.deepEqual(result.disclosures, [])
})

test("invalid authority substitutes defaults and is always an incomplete reason", () => {
  const passPlan = makePlan({
    required_check_ids: ["a"],
    applicable_check_ids: ["a"],
  })
  const invalidAuthorities: unknown[] = [
    "not-an-object",
    [],
    { unsupported: true },
    { approved: "yes" },
    { trusted_producers: ["ok", " "] },
    { trusted_producers: "producer" },
    { authorized_exceptions: "none" },
    { required_checks: [1] },
    { required_checks: "a" },
    { now: 5 },
    { approval_required_check_ids: [" "] },
    { semantic_authority: "x" },
  ]
  for (const authority of invalidAuthorities) {
    const result = evaluateCheckGate({
      plan: passPlan,
      facts: [fact("a", "pass")],
      authority,
    })
    assert.equal(result.decision, "incomplete")
    assert.deepEqual(reasonCodes(result), ["invalid_authority"])
  }
  const substituted = evaluateCheckGate({
    plan: passPlan,
    facts: [fact("a", "pass")],
    authority: { required_checks: ["a"], approved: true, bogus: 1 },
  })
  assert.equal(substituted.decision, "incomplete")
  assert.deepEqual(reasonCodes(substituted), ["invalid_authority"])
})

test("assessment mode rejects enforcement-only authority and observations without using them", () => {
  for (const [request, code] of [
    [
      {
        plan: makePlan(),
        authority: { required_checks: ["a"] },
      },
      "required_checks_require_enforcement",
    ],
    [
      {
        plan: makePlan(),
        authority: { semantic_authority: {} },
      },
      "semantic_authority_requires_enforcement",
    ],
    [
      {
        plan: makePlan(),
        observations: { status: "complete", collection_reasons: [] },
      },
      "observations_require_enforcement",
    ],
  ] as const) {
    const result = evaluateCheckGate(request)
    assert.equal(result.decision, "incomplete", code)
    assert.deepEqual(reasonCodes(result), [code])
  }
  const nullObservations = evaluateCheckGate({
    plan: makePlan(),
    observations: null,
  })
  assert.equal(nullObservations.decision, "allow")
})

test("enforcement observations pre-checks fail closed and enforcement requires review", () => {
  const plan = makePlan()
  const missing = evaluateCheckGate({ mode: "enforcement", plan })
  assert.equal(missing.decision, "incomplete")
  assert.deepEqual(reasonCodes(missing), [
    "enforcement_without_review",
    "missing_observations",
  ])
  for (const observations of [
    "observations",
    [],
    5,
    {},
    { status: "partial" },
    { status: "complete", collection_reasons: [{ code: "x" }] },
    { status: "complete", collection_reasons: null },
    { status: "complete", collection_reasons: "none" },
  ]) {
    const result = evaluateCheckGate({
      mode: "enforcement",
      plan,
      observations,
    })
    assert.equal(result.decision, "incomplete")
    assert.ok(reasonCodes(result).includes("incomplete_observations"))
  }
  const complete = evaluateCheckGate({
    mode: "enforcement",
    plan,
    observations: { status: "complete", collection_reasons: [] },
  })
  assert.equal(complete.decision, "incomplete")
  assert.deepEqual(reasonCodes(complete), ["enforcement_without_review"])
})

test("invalid evidence request shapes skip delegation with invalid_evidence_request", () => {
  const badEvidence: unknown[] = [
    "evidence",
    [],
    { unknown: true },
    { receipts: "none" },
    { receipts: null },
    { required_predicates: {} },
    { approval_required: "yes" },
    { subject: 5 },
    { subject: true },
    { subject: ["src/"] },
  ]
  for (const evidence of badEvidence) {
    const result = evaluateCheckGate({
      plan: makePlan(),
      evidence,
      authority: { approved: true },
    })
    assert.equal(result.decision, "incomplete")
    assert.deepEqual(reasonCodes(result), ["invalid_evidence_request"])
  }
})

test("evidence delegation uses caller authority and narrows subject strictly", () => {
  const trustedAuthority = { trusted_producers: ["gate-runner@1.0.0"] }
  const baseEvidence = {
    receipts: [makeReceipt()],
    required_predicates: ["lint"],
  }
  const accepted: Array<Record<string, unknown>> = [
    {},
    { subject: null },
    { subject: DIGEST_A },
    { subject: { tree: DIGEST_A, base: null } },
    { subject: DIGEST_A, policy_digest: DIGEST_B, inputs: [] },
  ]
  for (const extra of accepted) {
    const result = evaluateCheckGate({
      plan: makePlan(),
      evidence: { ...baseEvidence, ...extra },
      authority: trustedAuthority,
    })
    assert.equal(result.decision, "allow", JSON.stringify(extra))
  }
  for (const subject of [DIGEST_B, { tree: DIGEST_B, base: null }, { tree: DIGEST_A, base: "other" }]) {
    const rejected = evaluateCheckGate({
      plan: makePlan(),
      evidence: { ...baseEvidence, subject },
      authority: trustedAuthority,
    })
    assert.equal(rejected.decision, "incomplete")
    assert.ok(reasonCodes(rejected).includes("invalid_evidence"))
  }

  const untrusted = evaluateCheckGate({
    plan: makePlan(),
    evidence: baseEvidence,
  })
  assert.equal(untrusted.decision, "incomplete")
  assert.ok(reasonCodes(untrusted).includes("invalid_evidence"))

  const approvalDeferred = evaluateCheckGate({
    plan: makePlan(),
    evidence: { approval_required: true },
  })
  assert.equal(approvalDeferred.decision, "requires_approval")
  const approvalGranted = evaluateCheckGate({
    plan: makePlan(),
    evidence: { approval_required: true },
    authority: { approved: true },
  })
  assert.equal(approvalGranted.decision, "allow")
  assert.deepEqual(approvalGranted.reasons, [])
})

test("review request validation and assessment delegation", () => {
  const invalidReviews: unknown[] = [
    "review",
    [],
    { packet: {}, findings: {} },
    { packet: {}, findings: {}, verdict: {}, extra: true },
    { packet: {}, findings: {}, other: {} },
  ]
  for (const review of invalidReviews) {
    const result = evaluateCheckGate({ plan: makePlan(), review })
    assert.equal(result.decision, "incomplete")
    assert.deepEqual(reasonCodes(result), ["invalid_review_request"])
  }

  const absent = evaluateCheckGate({ plan: makePlan(), review: null })
  assert.equal(absent.decision, "allow")

  const invalidReview = evaluateCheckGate({
    plan: makePlan(),
    review: { packet: {}, findings: {}, verdict: {} },
  })
  assert.equal(invalidReview.decision, "deny")
  assert.ok(reasonCodes(invalidReview).includes("invalid_packet"))
  for (const reason of invalidReview.reasons) {
    assert.equal(Object.keys(reason)[0], "code")
    for (const value of Object.values(reason)) {
      assert.ok(
        value === null ||
          typeof value === "string" ||
          typeof value === "number" ||
          typeof value === "boolean",
      )
    }
  }

  const bundle = makeReviewBundle()
  const allowed = evaluateCheckGate({
    plan: makePlan(),
    review: bundle,
  })
  assert.equal(allowed.decision, "allow")
  assert.deepEqual(allowed.reasons, [])
})

test("enforcement review delegation merges semantic authority and reports missing_authority", () => {
  const bundle = makeReviewBundle()
  const observations = { status: "complete", collection_reasons: [] }
  const missingAuthority = evaluateCheckGate({
    mode: "enforcement",
    plan: makePlan(),
    observations,
    review: bundle,
    authority: {},
  })
  assert.equal(missingAuthority.decision, "incomplete")
  assert.ok(reasonCodes(missingAuthority).includes("missing_authority"))

  const withSemanticAuthority = evaluateCheckGate({
    mode: "enforcement",
    plan: makePlan(),
    observations,
    review: bundle,
    authority: {
      semantic_authority: {
        subject: {
          reviewed_subject_digest: DIGEST_B,
          spec_digest: DIGEST_C,
          policy_digest: DIGEST_A,
        },
        subjectiveCriteria: [],
        semanticJudgments: [],
        evidenceEligibility: [],
      },
    },
  })
  assert.equal(withSemanticAuthority.decision, "incomplete")
  assert.equal(reasonCodes(withSemanticAuthority).includes("missing_authority"), false)
})

test("precedence is strictest-wins across local, evidence and review components", () => {
  const passPlan = makePlan({
    required_check_ids: ["a"],
    applicable_check_ids: ["a"],
  })
  const localRequiresApproval = evaluateCheckGate({
    plan: passPlan,
    facts: [fact("a", "pass")],
    authority: { approval_required_check_ids: ["a"] },
    evidence: { approval_required: true },
  })
  assert.equal(localRequiresApproval.decision, "requires_approval")

  const localDenyWins = evaluateCheckGate({
    plan: passPlan,
    facts: [fact("a", "fail")],
    evidence: { approval_required: true },
    authority: { approved: true },
  })
  assert.equal(localDenyWins.decision, "deny")

  const requestIncompleteWins = evaluateCheckGate({
    plan: passPlan,
    facts: [fact("a", "pass")],
    authority: { approval_required_check_ids: ["a"], required_checks: ["a"] },
  })
  assert.equal(requestIncompleteWins.decision, "incomplete")
  assert.deepEqual(
    reasonCodes(requestIncompleteWins).sort(),
    ["approval_required", "required_checks_require_enforcement"],
  )

  const evidenceDenyWins = evaluateCheckGate({
    plan: passPlan,
    facts: [fact("a", "pass")],
    evidence: {
      receipts: [makeReceipt({ results: [{ id: "lint", result: "fail" }] })],
      required_predicates: ["lint"],
    },
    authority: {
      trusted_producers: ["gate-runner@1.0.0"],
      approval_required_check_ids: ["a"],
    },
  })
  assert.equal(evidenceDenyWins.decision, "deny")
  assert.ok(reasonCodes(evidenceDenyWins).includes("required_predicate_failed"))
})

test("reasons and disclosures sort deterministically, dedupe and handle primitive sort keys", () => {
  const result = evaluateCheckGate({
    plan: makePlan({
      findings: [
        { level: "error", code: "same", check_id: null, message: "m2" },
        { level: "error", code: "same", check_id: "a", message: "m1" },
        { level: "error", code: "same", check_id: "a", message: "m1" },
      ],
    }),
    relevance: makeRelevance(
      { semantic_supported_obligation_ids: ["OB-B", "OB-A", "OB-A"] },
      [],
    ),
  })
  assert.equal(result.decision, "incomplete")
  assert.deepEqual(result.reasons, [
    { code: "plan_finding_error", check_id: "a", message: "m1" },
    { code: "plan_finding_error", check_id: null, message: "m2" },
    { code: "semantic_support_requires_approval", obligation_id: "OB-A" },
    { code: "semantic_support_requires_approval", obligation_id: "OB-B" },
  ])
  const semanticDisclosures = disclosuresWithCode(result, "obligation_semantic_support")
  assert.deepEqual(semanticDisclosures, [
    {
      code: "obligation_semantic_support",
      obligation_id: "OB-A",
      label: "semantic support, not deterministic proof",
    },
    {
      code: "obligation_semantic_support",
      obligation_id: "OB-B",
      label: "semantic support, not deterministic proof",
    },
  ])
})

test("inputs are never mutated and repeated calls are deep-equal", () => {
  const request = {
    mode: "assessment",
    plan: makePlan({
      required_check_ids: ["a"],
      applicable_check_ids: ["a"],
    }),
    facts: [fact("a", "pass")],
    relevance: makeRelevance({ deterministic_supported_obligation_ids: ["OB-1"] }),
    evidence: {
      receipts: [makeReceipt()],
      required_predicates: ["lint"],
    },
    authority: { trusted_producers: ["gate-runner@1.0.0"] },
  }
  const before = JSON.stringify(request)
  const first = evaluateCheckGate(request)
  const second = evaluateCheckGate(request)
  assert.equal(JSON.stringify(request), before)
  assert.deepEqual(first, second)
  assert.equal(first.decision, "allow")
})
