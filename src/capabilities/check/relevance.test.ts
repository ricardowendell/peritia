// relevance.test.ts — model-free node:test suite for the pure SPEC-0245
// obligation-to-predicate relevance resolver. It imports only pure TypeScript
// modules and node:test/assert; it touches no filesystem, subprocess, `.mjs`
// module, network, clock, randomness or model.

import { test } from "node:test"
import assert from "node:assert/strict"
import {
  RELEVANCE_BINDING_STATES,
  RELEVANCE_LOCAL_REASONS,
  RELEVANCE_OBLIGATION_STATES,
  RELEVANCE_PREDICATE_STATES,
  RELEVANCE_SUPPORT_KINDS,
  resolveObligationRelevance,
} from "./relevance.ts"
import type {
  RelevanceBindingView,
  RelevanceCandidate,
  RelevanceDeclaration,
  RelevanceFinding,
  RelevanceObligationView,
  RelevancePredicateResult,
  RelevancePredicateView,
  RelevanceRequest,
  RelevanceResult,
} from "./relevance.ts"
import type { Criterion, Obligation } from "../spec/contract.ts"
import {
  SEMANTIC_PREDICATE_RESULT_STATES,
  SEMANTIC_SUPPORT_KINDS,
} from "../evidence/semantic-projection.ts"
import { PREDICATE_OUTCOMES } from "./facts.ts"

const DIGEST_A = `sha256:${"a".repeat(64)}`
const DIGEST_B = `sha256:${"b".repeat(64)}`
const DIGEST_C = `sha256:${"c".repeat(64)}`

function resolveRaw(request: unknown): RelevanceResult {
  return resolveObligationRelevance(request)
}

function obligation(overrides: Partial<Obligation> = {}): Obligation {
  return {
    id: "OB-1",
    modality: "MUST",
    quote: "The resolver MUST be deterministic.",
    text_digest: `sha256:${"1".repeat(64)}`,
    source: { path: "docs/specs/example.md", section: "Contract", line: 12 },
    authority: { kind: "spec", status: "ready" },
    applicability: { condition: null, profile: "feature" },
    verification: { criteria: ["AC-1"] },
    ...overrides,
  }
}

const CRITERION_ONE: Criterion = {
  id: "AC-1",
  text: "Relevance stays a label, never a gate decision.",
  text_digest: "sha256:ac1",
  source: { line: 50 },
}

const CRITERION_TWO: Criterion = {
  id: "AC-2",
  text: "Semantic support stays labeled judgment.",
  text_digest: "sha256:ac2",
  source: { line: 51 },
}

function declaration(
  id: string,
  declared: boolean,
  applicability: RelevanceDeclaration["applicability"],
): RelevanceDeclaration {
  return { id, declared, applicability }
}

function candidate(overrides: Partial<RelevanceCandidate> = {}): RelevanceCandidate {
  return {
    obligation: "OB-1",
    predicate: "p",
    confirmed: true,
    confirmedBy: "reviewer",
    support_kind: "deterministic",
    ...overrides,
  }
}

function result(
  check_id: string,
  outcome: RelevancePredicateResult["outcome"],
  fact_digest: string,
): RelevancePredicateResult {
  return { check_id, outcome, fact_digest }
}

function findingsWithCode(resultValue: RelevanceResult, code: string): RelevanceFinding[] {
  return resultValue.findings.filter((finding) => finding.code === code)
}

function obligationView(resultValue: RelevanceResult, id: string): RelevanceObligationView {
  const view = resultValue.obligations.views.find((item) => item.id === id)
  assert.ok(view, `expected obligation view ${id}`)
  return view
}

function predicateView(resultValue: RelevanceResult, id: string): RelevancePredicateView {
  const view = resultValue.predicates.find((item) => item.predicate === id)
  assert.ok(view, `expected predicate view ${id}`)
  return view
}

function bindingView(resultValue: RelevanceResult, ref: string): RelevanceBindingView {
  const view = resultValue.bindings.find((item) => item.ref === ref)
  assert.ok(view, `expected binding view ${ref}`)
  return view
}

test("exports exact frozen relevance constants reusing semantic projection values", () => {
  assert.equal(RELEVANCE_SUPPORT_KINDS, SEMANTIC_SUPPORT_KINDS)
  assert.equal(RELEVANCE_PREDICATE_STATES, SEMANTIC_PREDICATE_RESULT_STATES)
  assert.equal(Object.isFrozen(RELEVANCE_SUPPORT_KINDS), true)
  assert.equal(Object.isFrozen(RELEVANCE_PREDICATE_STATES), true)
  assert.deepEqual([...RELEVANCE_SUPPORT_KINDS], [
    "deterministic",
    "semantic",
    "mixed",
    "none",
    "unknown",
  ])
  assert.deepEqual([...RELEVANCE_PREDICATE_STATES], ["observed", "conflict", "unknown"])
  assert.deepEqual([...RELEVANCE_BINDING_STATES], ["approved", "ineligible"])
  assert.deepEqual([...RELEVANCE_OBLIGATION_STATES], [
    "deterministic-supported",
    "semantic-supported",
    "mixed-supported",
    "unsupported",
    "ineligible",
    "unknown",
  ])
  assert.deepEqual([...RELEVANCE_LOCAL_REASONS], [
    "binding-scope-mismatch",
    "conflicting-binding",
    "conflicting-declaration",
    "conflicting-obligation",
    "declaration-unknown",
    "invalid-binding",
    "missing-binding-confirmation",
    "missing-current-scope",
    "no-candidate-bindings",
    "predicate-applicability-unknown",
    "predicate-not-applicable",
    "predicate-result-conflict",
    "predicate-result-missing",
    "semantic_support_only",
    "support_kind_unknown",
    "unconfirmed-binding",
    "undeclared-predicate",
    "unknown-obligation",
  ])
  assert.deepEqual([...PREDICATE_OUTCOMES], [
    "pass",
    "fail",
    "unknown",
    "error",
    "not_applicable",
  ])
  for (const constant of [
    RELEVANCE_SUPPORT_KINDS,
    RELEVANCE_PREDICATE_STATES,
    RELEVANCE_BINDING_STATES,
    RELEVANCE_OBLIGATION_STATES,
    RELEVANCE_LOCAL_REASONS,
  ]) {
    assert.equal(Object.isFrozen(constant), true)
  }
})

test("empty roots return empty results and non-object roots report field request", () => {
  const expectedEmpty: RelevanceResult = {
    obligations: { provided: false, items: [], views: [] },
    criteria: { provided: false, items: [] },
    predicates: [],
    bindings: [],
    summary: {
      obligation_count: 0,
      predicate_count: 0,
      binding_count: 0,
      approved_binding_count: 0,
      evaluated_binding_count: 0,
      ineligible_binding_count: 0,
      deterministic_supported_obligation_ids: [],
      semantic_supported_obligation_ids: [],
      mixed_supported_obligation_ids: [],
      unsupported_obligation_ids: [],
      ineligible_obligation_ids: [],
      unknown_obligation_ids: [],
      conflicting_predicate_ids: [],
    },
    findings: [],
  }
  assert.deepEqual(resolveObligationRelevance(undefined), expectedEmpty)
  assert.deepEqual(resolveObligationRelevance(null), expectedEmpty)
  for (const bad of ["bad", 42, true, ["obligations"]]) {
    const resultValue = resolveRaw(bad)
    assert.deepEqual(resultValue, {
      ...expectedEmpty,
      findings: [
        {
          level: "warning",
          code: "malformed-caller-input",
          obligation_id: null,
          predicate: null,
          message: "finding malformed-caller-input field=request",
        },
      ],
    })
  }
  for (const bad of [false, 0, ""]) {
    const resultValue = resolveRaw(bad)
    assert.equal(findingsWithCode(resultValue, "malformed-caller-input").length, 1)
    assert.equal(
      findingsWithCode(resultValue, "malformed-caller-input")[0]?.message,
      "finding malformed-caller-input field=request",
    )
  }

  const providedEmpty = resolveObligationRelevance({
    obligations: [],
    criteria: [],
    declarations: [],
    predicate_results: [],
    candidates: [],
    spec_scope: [],
  })
  assert.equal(providedEmpty.obligations.provided, true)
  assert.equal(providedEmpty.criteria.provided, true)
  assert.deepEqual(providedEmpty.obligations.items, [])
  assert.deepEqual(providedEmpty.obligations.views, [])
  assert.deepEqual(providedEmpty.criteria.items, [])
  assert.deepEqual(providedEmpty.predicates, [])
  assert.deepEqual(providedEmpty.bindings, [])
  assert.deepEqual(providedEmpty.findings, [])
})

test("confirmed deterministic binding over observed predicate is deterministic-supported", () => {
  const obligationInput = obligation()
  const resultValue = resolveObligationRelevance({
    obligations: [obligationInput],
    criteria: [CRITERION_ONE],
    declarations: [declaration("p", true, "applicable")],
    predicate_results: [result("p", "pass", DIGEST_A)],
    candidates: [candidate()],
  })
  assert.equal(resultValue.obligations.provided, true)
  assert.equal(resultValue.criteria.provided, true)
  assert.deepEqual(resultValue.obligations.items, [obligationInput])
  assert.strictEqual(resultValue.obligations.items[0], obligationInput)
  assert.deepEqual(resultValue.criteria.items, [CRITERION_ONE])
  assert.strictEqual(resultValue.criteria.items[0], CRITERION_ONE)
  assert.deepEqual(resultValue.obligations.views, [
    {
      id: "OB-1",
      ref: "obligation:OB-1",
      definition: obligationInput,
      state: "deterministic-supported",
      support_kind: "deterministic",
      semantic_only: false,
      binding_refs: ["binding:OB-1->p"],
      approved_binding_refs: ["binding:OB-1->p"],
      evaluated_binding_refs: ["binding:OB-1->p"],
      reason_codes: [],
    },
  ])
  assert.deepEqual(resultValue.predicates, [
    {
      predicate: "p",
      ref: "predicate:p",
      declared: true,
      applicability: "applicable",
      state: "observed",
      outcome: "pass",
      fact_digests: [DIGEST_A],
      result_count: 1,
      reason_codes: [],
    },
  ])
  assert.deepEqual(resultValue.bindings, [
    {
      ref: "binding:OB-1->p",
      obligation: "OB-1",
      predicate: "p",
      state: "approved",
      manual_confirmed: true,
      confirmed_by: "reviewer",
      scope: null,
      support_kind: "deterministic",
      applicability: "applicable",
      evaluated: true,
      semantic_only: false,
      reason_codes: [],
    },
  ])
  assert.deepEqual(resultValue.summary, {
    obligation_count: 1,
    predicate_count: 1,
    binding_count: 1,
    approved_binding_count: 1,
    evaluated_binding_count: 1,
    ineligible_binding_count: 0,
    deterministic_supported_obligation_ids: ["OB-1"],
    semantic_supported_obligation_ids: [],
    mixed_supported_obligation_ids: [],
    unsupported_obligation_ids: [],
    ineligible_obligation_ids: [],
    unknown_obligation_ids: [],
    conflicting_predicate_ids: [],
  })
  assert.deepEqual(resultValue.findings, [])
})

test("confirmation and confirmedBy normalize with explicit reasons", () => {
  const declarations = [declaration("p", true, "applicable")]
  const results = [result("p", "pass", DIGEST_A)]
  const make = (input: RelevanceCandidate, specScope: readonly string[] | null = null) =>
    resolveObligationRelevance({
      obligations: [obligation()],
      declarations,
      predicate_results: results,
      candidates: [input],
      spec_scope: specScope,
    })

  const unconfirmed = make(candidate({ confirmed: false }))
  assert.deepEqual(obligationView(unconfirmed, "OB-1").reason_codes, ["unconfirmed-binding"])
  assert.equal(obligationView(unconfirmed, "OB-1").state, "ineligible")
  assert.equal(obligationView(unconfirmed, "OB-1").support_kind, "none")
  assert.deepEqual(bindingView(unconfirmed, "binding:OB-1->p").reason_codes, [
    "unconfirmed-binding",
  ])
  assert.equal(bindingView(unconfirmed, "binding:OB-1->p").manual_confirmed, false)
  assert.equal(bindingView(unconfirmed, "binding:OB-1->p").evaluated, false)
  assert.equal(bindingView(unconfirmed, "binding:OB-1->p").state, "ineligible")

  const missingConfirmedCandidate: RelevanceCandidate = {
    obligation: "OB-1",
    predicate: "p",
    confirmedBy: null,
    support_kind: "deterministic",
  }
  const missingConfirmed = resolveObligationRelevance({
    obligations: [obligation()],
    declarations,
    predicate_results: results,
    candidates: [missingConfirmedCandidate],
  })
  assert.deepEqual(bindingView(missingConfirmed, "binding:OB-1->p").reason_codes, [
    "missing-binding-confirmation",
  ])
  const nullConfirmed = make(candidate({ confirmed: null, confirmedBy: null }))
  assert.deepEqual(bindingView(nullConfirmed, "binding:OB-1->p").reason_codes, [
    "missing-binding-confirmation",
  ])

  for (const confirmedBy of [null, "", "   "]) {
    const resultValue = make(candidate({ confirmedBy }))
    const view = bindingView(resultValue, "binding:OB-1->p")
    assert.deepEqual(view.reason_codes, ["missing-binding-confirmation"])
    assert.equal(view.manual_confirmed, false)
    assert.equal(view.state, "ineligible")
    if (confirmedBy === "   ") assert.equal(view.confirmed_by, "")
    else assert.equal(view.confirmed_by, null)
  }

  const trimmed = make(candidate({ confirmedBy: " reviewer " }))
  const trimmedView = bindingView(trimmed, "binding:OB-1->p")
  assert.equal(trimmedView.manual_confirmed, true)
  assert.equal(trimmedView.confirmed_by, "reviewer")
  assert.equal(trimmedView.state, "approved")
  assert.deepEqual(trimmedView.reason_codes, [])

  const sanitized = make(candidate({ confirmedBy: "<script>alert(1)</script>" }))
  const sanitizedValue = bindingView(sanitized, "binding:OB-1->p").confirmed_by
  assert.ok(sanitizedValue !== null)
  assert.equal(sanitizedValue.includes("<"), false)
  assert.ok(sanitizedValue.includes("‹"))
  const bounded = make(candidate({ confirmedBy: "x".repeat(100) }))
  const boundedValue = bindingView(bounded, "binding:OB-1->p").confirmed_by
  assert.ok(boundedValue !== null)
  assert.equal(boundedValue.length, 80)
  assert.ok(boundedValue.endsWith("…[truncated]"))
})

test("confirmedBy alias follows stringOrNull fallback and malformed optional values report candidates", () => {
  const declarations = [declaration("p", true, "applicable")]
  const results = [result("p", "pass", DIGEST_A)]

  const aliasOnly = resolveObligationRelevance({
    obligations: [obligation()],
    declarations,
    predicate_results: results,
    candidates: [
      {
        obligation: "OB-1",
        predicate: "p",
        confirmed: true,
        confirmed_by: "alias",
        support_kind: "deterministic",
      },
    ],
  })
  assert.equal(bindingView(aliasOnly, "binding:OB-1->p").manual_confirmed, true)
  assert.equal(bindingView(aliasOnly, "binding:OB-1->p").confirmed_by, "alias")
  assert.equal(bindingView(aliasOnly, "binding:OB-1->p").state, "approved")

  const nullPrimary = resolveObligationRelevance({
    obligations: [obligation()],
    declarations,
    predicate_results: results,
    candidates: [
      {
        obligation: "OB-1",
        predicate: "p",
        confirmed: true,
        confirmedBy: null,
        confirmed_by: "alias",
        support_kind: "deterministic",
      },
    ],
  })
  assert.equal(bindingView(nullPrimary, "binding:OB-1->p").confirmed_by, "alias")

  const emptyPrimary = resolveObligationRelevance({
    obligations: [obligation()],
    declarations,
    predicate_results: results,
    candidates: [
      {
        obligation: "OB-1",
        predicate: "p",
        confirmed: true,
        confirmedBy: "",
        confirmed_by: "alias",
        support_kind: "deterministic",
      },
    ],
  })
  assert.equal(bindingView(emptyPrimary, "binding:OB-1->p").confirmed_by, null)
  assert.deepEqual(bindingView(emptyPrimary, "binding:OB-1->p").reason_codes, [
    "missing-binding-confirmation",
  ])

  const emptyAlias = resolveObligationRelevance({
    obligations: [obligation()],
    declarations,
    predicate_results: results,
    candidates: [
      {
        obligation: "OB-1",
        predicate: "p",
        confirmed: true,
        confirmed_by: "",
        support_kind: "deterministic",
      },
    ],
  })
  assert.equal(bindingView(emptyAlias, "binding:OB-1->p").confirmed_by, null)
  assert.deepEqual(bindingView(emptyAlias, "binding:OB-1->p").reason_codes, [
    "missing-binding-confirmation",
  ])

  const malformedCases: Array<{
    input: unknown
    expectedSupportKind: string
    expectedState: string
  }> = [
    {
      input: {
        obligation: "OB-1",
        predicate: "p",
        confirmed: 1,
        confirmedBy: "reviewer",
        support_kind: "deterministic",
      },
      expectedSupportKind: "deterministic",
      expectedState: "ineligible",
    },
    {
      input: {
        obligation: "OB-1",
        predicate: "p",
        confirmed: true,
        confirmedBy: 7,
        support_kind: "deterministic",
      },
      expectedSupportKind: "deterministic",
      expectedState: "ineligible",
    },
    {
      input: {
        obligation: "OB-1",
        predicate: "p",
        confirmed: true,
        confirmed_by: 7,
        support_kind: "deterministic",
      },
      expectedSupportKind: "deterministic",
      expectedState: "ineligible",
    },
    {
      input: {
        obligation: "OB-1",
        predicate: "p",
        confirmed: true,
        confirmedBy: "reviewer",
        support_kind: "bogus",
      },
      expectedSupportKind: "unknown",
      expectedState: "approved",
    },
    {
      input: {
        obligation: "OB-1",
        predicate: "p",
        confirmed: true,
        confirmedBy: "reviewer",
        support_kind: 7,
      },
      expectedSupportKind: "unknown",
      expectedState: "approved",
    },
  ]
  for (const malformedCase of malformedCases) {
    const resultValue = resolveRaw({
      obligations: [obligation()],
      declarations,
      predicate_results: results,
      candidates: [malformedCase.input],
    })
    const malformed = findingsWithCode(resultValue, "malformed-caller-input")
    assert.equal(malformed.length, 1)
    assert.equal(malformed[0]?.message, "finding malformed-caller-input field=candidates")
    assert.equal(malformed[0]?.level, "warning")
    assert.equal(
      bindingView(resultValue, "binding:OB-1->p").support_kind,
      malformedCase.expectedSupportKind,
    )
    assert.equal(
      bindingView(resultValue, "binding:OB-1->p").state,
      malformedCase.expectedState,
    )
  }

  const extraKeys = resolveRaw({
    obligations: [obligation()],
    declarations,
    predicate_results: results,
    candidates: [
      {
        obligation: "OB-1",
        predicate: "p",
        confirmed: true,
        confirmedBy: "reviewer",
        support_kind: "deterministic",
        extra: "ignored",
      },
    ],
  })
  assert.deepEqual(extraKeys.findings, [])
  assert.equal(bindingView(extraKeys, "binding:OB-1->p").state, "approved")
})

test("scope containment uses exact or dir-prefix matching and malformed scope is invalid-binding", () => {
  const declarations = [declaration("p", true, "applicable")]
  const results = [result("p", "pass", DIGEST_A)]
  const make = (
    scope: readonly string[] | null,
    specScope: readonly string[] | null,
  ) =>
    resolveRaw({
      obligations: [obligation()],
      declarations,
      predicate_results: results,
      candidates: [
        {
          obligation: "OB-1",
          predicate: "p",
          confirmed: true,
          confirmedBy: "reviewer",
          scope,
          support_kind: "deterministic",
        },
      ],
      spec_scope: specScope,
    })

  const exact = make(["src/a.ts"], ["src/a.ts"])
  assert.equal(bindingView(exact, "binding:OB-1->p").state, "approved")
  assert.deepEqual(bindingView(exact, "binding:OB-1->p").scope, ["src/a.ts"])
  assert.equal(bindingView(exact, "binding:OB-1->p").evaluated, true)

  const prefix = make(["src/a.ts", "src/deep/b.ts"], ["src/"])
  assert.equal(bindingView(prefix, "binding:OB-1->p").state, "approved")
  assert.deepEqual(bindingView(prefix, "binding:OB-1->p").scope, [
    "src/a.ts",
    "src/deep/b.ts",
  ])

  const mismatch = make(["src/a.ts"], ["other/"])
  assert.deepEqual(bindingView(mismatch, "binding:OB-1->p").reason_codes, [
    "binding-scope-mismatch",
  ])
  assert.equal(bindingView(mismatch, "binding:OB-1->p").state, "ineligible")

  const oneMismatch = make(["src/a.ts", "other/x"], ["src/"])
  assert.deepEqual(bindingView(oneMismatch, "binding:OB-1->p").reason_codes, [
    "binding-scope-mismatch",
  ])

  const missingSpec = make(["src/a.ts"], null)
  assert.deepEqual(bindingView(missingSpec, "binding:OB-1->p").reason_codes, [
    "missing-current-scope",
  ])

  const emptySpec = make(["src/a.ts"], [])
  assert.deepEqual(bindingView(emptySpec, "binding:OB-1->p").reason_codes, [
    "binding-scope-mismatch",
  ])

  const noScopeNoSpec = make(null, null)
  assert.equal(bindingView(noScopeNoSpec, "binding:OB-1->p").state, "approved")
  const emptyScopeNoSpec = make([], null)
  assert.equal(bindingView(emptyScopeNoSpec, "binding:OB-1->p").state, "approved")
  assert.deepEqual(bindingView(emptyScopeNoSpec, "binding:OB-1->p").scope, [])

  for (const malformedScope of ["src/a.ts", ["src/a.ts", 7], { path: "src/a.ts" }]) {
    const resultValue = resolveRaw({
      obligations: [obligation()],
      declarations,
      predicate_results: results,
      candidates: [
        {
          obligation: "OB-1",
          predicate: "p",
          confirmed: true,
          confirmedBy: "reviewer",
          scope: malformedScope,
          support_kind: "deterministic",
        },
      ],
    })
    const malformed = findingsWithCode(resultValue, "malformed-caller-input")
    assert.equal(malformed.length, 1)
    assert.equal(malformed[0]?.message, "finding malformed-caller-input field=candidates")
    const view = bindingView(resultValue, "binding:OB-1->p")
    assert.deepEqual(view.reason_codes, ["invalid-binding"])
    assert.equal(view.scope, null)
    assert.equal(view.state, "ineligible")
  }

  for (const malformedSpec of ["src/", ["src/", 7]]) {
    const resultValue = resolveRaw({
      obligations: [obligation()],
      declarations,
      predicate_results: results,
      candidates: [
        {
          obligation: "OB-1",
          predicate: "p",
          confirmed: true,
          confirmedBy: "reviewer",
          scope: ["src/a.ts"],
          support_kind: "deterministic",
        },
      ],
      spec_scope: malformedSpec,
    })
    const malformed = findingsWithCode(resultValue, "malformed-caller-input")
    assert.equal(malformed.length, 1)
    assert.equal(malformed[0]?.message, "finding malformed-caller-input field=spec_scope")
    assert.deepEqual(bindingView(resultValue, "binding:OB-1->p").reason_codes, [
      "missing-current-scope",
    ])
  }
})

test("declaration states resolve declared, applicability and declaration reasons", () => {
  const results = [result("p", "pass", DIGEST_A)]

  const absent = resolveObligationRelevance({
    obligations: [obligation()],
    predicate_results: results,
    candidates: [candidate()],
  })
  assert.deepEqual(predicateView(absent, "p"), {
    predicate: "p",
    ref: "predicate:p",
    declared: null,
    applicability: "unknown",
    state: "observed",
    outcome: "pass",
    fact_digests: [DIGEST_A],
    result_count: 1,
    reason_codes: ["declaration-unknown", "predicate-applicability-unknown"],
  })
  assert.deepEqual(bindingView(absent, "binding:OB-1->p").reason_codes, [
    "declaration-unknown",
    "predicate-applicability-unknown",
  ])
  assert.equal(bindingView(absent, "binding:OB-1->p").state, "ineligible")
  assert.equal(bindingView(absent, "binding:OB-1->p").applicability, "unknown")
  assert.equal(bindingView(absent, "binding:OB-1->p").evaluated, false)
  assert.equal(obligationView(absent, "OB-1").state, "ineligible")

  const malformed = resolveRaw({
    obligations: [obligation()],
    declarations: [{ id: "p", declared: true, applicability: "maybe" }],
    predicate_results: results,
    candidates: [candidate()],
  })
  assert.equal(
    findingsWithCode(malformed, "malformed-caller-input")[0]?.message,
    "finding malformed-caller-input field=declarations",
  )
  assert.deepEqual(predicateView(malformed, "p").reason_codes, [
    "declaration-unknown",
    "predicate-applicability-unknown",
  ])

  const undeclared = resolveObligationRelevance({
    obligations: [obligation()],
    declarations: [declaration("other", true, "applicable")],
    predicate_results: results,
    candidates: [candidate()],
  })
  assert.deepEqual(predicateView(undeclared, "p"), {
    predicate: "p",
    ref: "predicate:p",
    declared: false,
    applicability: "unknown",
    state: "observed",
    outcome: "pass",
    fact_digests: [DIGEST_A],
    result_count: 1,
    reason_codes: ["predicate-applicability-unknown", "undeclared-predicate"],
  })
  const undeclaredFindings = findingsWithCode(undeclared, "undeclared-predicate")
  assert.equal(undeclaredFindings.length, 1)
  assert.equal(undeclaredFindings[0]?.level, "error")
  assert.equal(undeclaredFindings[0]?.obligation_id, null)
  assert.equal(undeclaredFindings[0]?.predicate, "p")
  assert.equal(undeclaredFindings[0]?.message, "finding undeclared-predicate for p")
  assert.deepEqual(bindingView(undeclared, "binding:OB-1->p").reason_codes, [
    "predicate-applicability-unknown",
    "undeclared-predicate",
  ])
  assert.equal(bindingView(undeclared, "binding:OB-1->p").state, "ineligible")

  const conflicting = resolveObligationRelevance({
    obligations: [obligation()],
    declarations: [declaration("p", true, "applicable"), declaration("p", false, "unknown")],
    predicate_results: results,
    candidates: [candidate()],
  })
  assert.deepEqual(predicateView(conflicting, "p"), {
    predicate: "p",
    ref: "predicate:p",
    declared: null,
    applicability: "unknown",
    state: "observed",
    outcome: "pass",
    fact_digests: [DIGEST_A],
    result_count: 1,
    reason_codes: ["conflicting-declaration", "predicate-applicability-unknown"],
  })
  const conflictFindings = findingsWithCode(conflicting, "conflicting-declaration")
  assert.equal(conflictFindings.length, 1)
  assert.equal(conflictFindings[0]?.level, "error")
  assert.equal(conflictFindings[0]?.predicate, "p")
  assert.equal(conflictFindings[0]?.message, "finding conflicting-declaration for p")
  assert.deepEqual(bindingView(conflicting, "binding:OB-1->p").reason_codes, [
    "conflicting-declaration",
    "predicate-applicability-unknown",
  ])
  assert.equal(bindingView(conflicting, "binding:OB-1->p").state, "ineligible")
  assert.equal(bindingView(conflicting, "binding:OB-1->p").applicability, "unknown")

  const duplicateDeclarations = resolveObligationRelevance({
    obligations: [obligation()],
    declarations: [declaration("p", true, "applicable"), declaration("p", true, "applicable")],
    predicate_results: results,
    candidates: [candidate()],
  })
  assert.deepEqual(predicateView(duplicateDeclarations, "p").reason_codes, [])
  assert.equal(predicateView(duplicateDeclarations, "p").declared, true)
  assert.equal(obligationView(duplicateDeclarations, "OB-1").state, "deterministic-supported")
  const duplicateFindings = findingsWithCode(duplicateDeclarations, "duplicate-declaration")
  assert.equal(duplicateFindings.length, 1)
  assert.equal(duplicateFindings[0]?.level, "warning")
  assert.equal(duplicateFindings[0]?.obligation_id, null)
  assert.equal(duplicateFindings[0]?.predicate, "p")
  assert.equal(duplicateFindings[0]?.message, "finding duplicate-declaration for p")

  const declaredFalse = resolveObligationRelevance({
    obligations: [obligation()],
    declarations: [declaration("p", false, "applicable")],
    predicate_results: results,
    candidates: [candidate()],
  })
  assert.deepEqual(predicateView(declaredFalse, "p").reason_codes, [])
  assert.equal(predicateView(declaredFalse, "p").declared, false)
  assert.equal(predicateView(declaredFalse, "p").applicability, "applicable")
  assert.deepEqual(bindingView(declaredFalse, "binding:OB-1->p").reason_codes, [
    "undeclared-predicate",
  ])
  assert.equal(bindingView(declaredFalse, "binding:OB-1->p").state, "ineligible")
  assert.equal(bindingView(declaredFalse, "binding:OB-1->p").evaluated, false)
  assert.equal(findingsWithCode(declaredFalse, "undeclared-predicate").length, 0)

  const notApplicable = resolveObligationRelevance({
    obligations: [obligation()],
    declarations: [declaration("p", true, "not-applicable")],
    predicate_results: results,
    candidates: [candidate()],
  })
  assert.deepEqual(predicateView(notApplicable, "p").reason_codes, ["predicate-not-applicable"])
  assert.equal(bindingView(notApplicable, "binding:OB-1->p").state, "approved")
  assert.deepEqual(bindingView(notApplicable, "binding:OB-1->p").reason_codes, [
    "predicate-not-applicable",
  ])
  assert.equal(bindingView(notApplicable, "binding:OB-1->p").evaluated, false)
  assert.equal(obligationView(notApplicable, "OB-1").state, "unsupported")
  assert.equal(obligationView(notApplicable, "OB-1").support_kind, "none")
})

test("predicate results preserve all five outcomes and separate applicability from outcome", () => {
  for (const outcome of PREDICATE_OUTCOMES) {
    const applicable = resolveObligationRelevance({
      obligations: [obligation()],
      declarations: [declaration("p", true, "applicable")],
      predicate_results: [result("p", outcome, DIGEST_A)],
      candidates: [candidate()],
    })
    const predicate = predicateView(applicable, "p")
    assert.equal(predicate.state, "observed")
    assert.equal(predicate.outcome, outcome)
    assert.deepEqual(predicate.fact_digests, [DIGEST_A])
    assert.equal(predicate.result_count, 1)
    assert.deepEqual(predicate.reason_codes, [])
    const binding = bindingView(applicable, "binding:OB-1->p")
    assert.equal(binding.state, "approved")
    assert.equal(binding.applicability, "applicable")
    assert.equal(binding.evaluated, true)
    assert.equal(obligationView(applicable, "OB-1").state, "deterministic-supported")

    const unknownApplicability = resolveObligationRelevance({
      obligations: [obligation()],
      declarations: [declaration("p", true, "unknown")],
      predicate_results: [result("p", outcome, DIGEST_A)],
      candidates: [candidate()],
    })
    const unknownPredicate = predicateView(unknownApplicability, "p")
    assert.equal(unknownPredicate.state, "observed")
    assert.equal(unknownPredicate.outcome, outcome)
    assert.deepEqual(unknownPredicate.reason_codes, ["predicate-applicability-unknown"])
    const unknownBinding = bindingView(unknownApplicability, "binding:OB-1->p")
    assert.equal(unknownBinding.state, "approved")
    assert.equal(unknownBinding.applicability, "unknown")
    assert.equal(unknownBinding.evaluated, false)
    assert.deepEqual(unknownBinding.reason_codes, ["predicate-applicability-unknown"])
    assert.equal(obligationView(unknownApplicability, "OB-1").state, "unknown")
    assert.equal(obligationView(unknownApplicability, "OB-1").support_kind, "unknown")
  }
})

test("predicate result missing, duplicates and conflicts are explicit with counts and digests", () => {
  const missing = resolveObligationRelevance({
    obligations: [obligation()],
    declarations: [declaration("p", true, "applicable")],
    candidates: [candidate()],
  })
  assert.deepEqual(predicateView(missing, "p"), {
    predicate: "p",
    ref: "predicate:p",
    declared: true,
    applicability: "applicable",
    state: "unknown",
    outcome: null,
    fact_digests: [],
    result_count: 0,
    reason_codes: ["predicate-result-missing"],
  })
  assert.deepEqual(bindingView(missing, "binding:OB-1->p").reason_codes, [
    "predicate-result-missing",
  ])
  assert.equal(bindingView(missing, "binding:OB-1->p").state, "approved")
  assert.equal(bindingView(missing, "binding:OB-1->p").evaluated, false)
  assert.equal(obligationView(missing, "OB-1").state, "unknown")
  assert.equal(obligationView(missing, "OB-1").support_kind, "unknown")

  const duplicates = resolveObligationRelevance({
    obligations: [obligation()],
    declarations: [declaration("p", true, "applicable")],
    predicate_results: [
      result("p", "pass", DIGEST_A),
      result("p", "pass", DIGEST_A),
      result("p", "pass", DIGEST_A),
    ],
    candidates: [candidate()],
  })
  assert.deepEqual(predicateView(duplicates, "p"), {
    predicate: "p",
    ref: "predicate:p",
    declared: true,
    applicability: "applicable",
    state: "observed",
    outcome: "pass",
    fact_digests: [DIGEST_A],
    result_count: 3,
    reason_codes: [],
  })
  const duplicateFindings = findingsWithCode(duplicates, "duplicate-predicate-result")
  assert.equal(duplicateFindings.length, 1)
  assert.equal(duplicateFindings[0]?.level, "warning")
  assert.equal(duplicateFindings[0]?.obligation_id, null)
  assert.equal(duplicateFindings[0]?.predicate, "p")
  assert.equal(duplicateFindings[0]?.message, "finding duplicate-predicate-result for p")

  const conflictOutcomes = resolveObligationRelevance({
    obligations: [obligation()],
    declarations: [declaration("p", true, "applicable")],
    predicate_results: [result("p", "pass", DIGEST_B), result("p", "fail", DIGEST_A)],
    candidates: [candidate()],
  })
  assert.deepEqual(predicateView(conflictOutcomes, "p"), {
    predicate: "p",
    ref: "predicate:p",
    declared: true,
    applicability: "applicable",
    state: "conflict",
    outcome: null,
    fact_digests: [DIGEST_A, DIGEST_B],
    result_count: 2,
    reason_codes: ["predicate-result-conflict"],
  })
  const conflictFindings = findingsWithCode(conflictOutcomes, "predicate-result-conflict")
  assert.equal(conflictFindings.length, 1)
  assert.equal(conflictFindings[0]?.level, "error")
  assert.equal(conflictFindings[0]?.obligation_id, null)
  assert.equal(conflictFindings[0]?.predicate, "p")
  assert.equal(conflictFindings[0]?.message, "finding predicate-result-conflict for p")
  assert.deepEqual(bindingView(conflictOutcomes, "binding:OB-1->p").reason_codes, [
    "predicate-result-conflict",
  ])
  assert.equal(bindingView(conflictOutcomes, "binding:OB-1->p").evaluated, false)
  assert.equal(obligationView(conflictOutcomes, "OB-1").state, "unknown")
  assert.equal(obligationView(conflictOutcomes, "OB-1").support_kind, "unknown")

  const conflictDigests = resolveObligationRelevance({
    obligations: [obligation()],
    declarations: [declaration("p", true, "applicable")],
    predicate_results: [result("p", "pass", DIGEST_B), result("p", "pass", DIGEST_A)],
    candidates: [candidate()],
  })
  assert.equal(predicateView(conflictDigests, "p").state, "conflict")
  assert.equal(predicateView(conflictDigests, "p").outcome, null)
  assert.deepEqual(predicateView(conflictDigests, "p").fact_digests, [DIGEST_A, DIGEST_B])
  assert.equal(predicateView(conflictDigests, "p").result_count, 2)

  const resultOnly = resolveObligationRelevance({
    predicate_results: [result("ghost-check", "error", DIGEST_C)],
  })
  assert.equal(resultOnly.obligations.provided, false)
  assert.deepEqual(resultOnly.bindings, [])
  const ghost = predicateView(resultOnly, "ghost-check")
  assert.equal(ghost.declared, null)
  assert.equal(ghost.applicability, "unknown")
  assert.equal(ghost.state, "observed")
  assert.equal(ghost.outcome, "error")
  assert.deepEqual(ghost.reason_codes, [
    "declaration-unknown",
    "predicate-applicability-unknown",
  ])
  assert.equal(findingsWithCode(resultOnly, "undeclared-predicate").length, 0)
})

test("blank predicate candidate contributes only its binding view with pinned reasons", () => {
  const withDeclarations = resolveObligationRelevance({
    obligations: [obligation()],
    declarations: [declaration("p", true, "applicable")],
    predicate_results: [result("p", "pass", DIGEST_A)],
    candidates: [
      {
        obligation: "OB-1",
        predicate: "   ",
        confirmed: true,
        confirmedBy: "reviewer",
        support_kind: "unknown",
      },
    ],
  })
  assert.deepEqual(
    withDeclarations.predicates.map((view) => view.predicate),
    ["p"],
  )
  assert.equal(withDeclarations.summary.predicate_count, 1)
  assert.equal(findingsWithCode(withDeclarations, "undeclared-predicate").length, 0)
  const blankBinding = bindingView(withDeclarations, "binding:OB-1->   ")
  assert.equal(blankBinding.applicability, "unknown")
  assert.equal(blankBinding.evaluated, false)
  assert.equal(blankBinding.support_kind, "unknown")
  assert.equal(blankBinding.state, "ineligible")
  assert.equal(blankBinding.scope, null)
  assert.deepEqual(blankBinding.reason_codes, [
    "invalid-binding",
    "support_kind_unknown",
    "undeclared-predicate",
  ])
  assert.deepEqual(obligationView(withDeclarations, "OB-1").reason_codes, [
    "invalid-binding",
    "support_kind_unknown",
    "undeclared-predicate",
  ])
  assert.equal(obligationView(withDeclarations, "OB-1").state, "ineligible")

  const noDeclarations = resolveObligationRelevance({
    obligations: [obligation()],
    candidates: [
      {
        obligation: "OB-1",
        predicate: "",
        confirmed: true,
        confirmedBy: "reviewer",
        support_kind: "deterministic",
      },
    ],
  })
  assert.deepEqual(noDeclarations.predicates, [])
  assert.equal(noDeclarations.summary.predicate_count, 0)
  assert.equal(findingsWithCode(noDeclarations, "undeclared-predicate").length, 0)
  assert.deepEqual(bindingView(noDeclarations, "binding:OB-1->").reason_codes, [
    "declaration-unknown",
    "invalid-binding",
  ])

  const semanticBlank = resolveObligationRelevance({
    obligations: [obligation()],
    declarations: [declaration("p", true, "applicable")],
    candidates: [
      {
        obligation: "OB-1",
        predicate: "  ",
        confirmed: false,
        support_kind: "semantic",
      },
    ],
  })
  const semanticBlankBinding = bindingView(semanticBlank, "binding:OB-1->  ")
  assert.equal(semanticBlankBinding.evaluated, false)
  assert.equal(semanticBlankBinding.semantic_only, false)
  assert.deepEqual(semanticBlankBinding.reason_codes, [
    "invalid-binding",
    "unconfirmed-binding",
    "undeclared-predicate",
  ])
})

test("semantic-only support is labeled judgment and never promoted to deterministic", () => {
  const resultValue = resolveObligationRelevance({
    obligations: [obligation()],
    declarations: [declaration("p", true, "applicable")],
    predicate_results: [result("p", "pass", DIGEST_A)],
    candidates: [candidate({ support_kind: "semantic" })],
  })
  const binding = bindingView(resultValue, "binding:OB-1->p")
  assert.equal(binding.state, "approved")
  assert.equal(binding.manual_confirmed, true)
  assert.equal(binding.support_kind, "semantic")
  assert.equal(binding.evaluated, true)
  assert.equal(binding.semantic_only, true)
  assert.deepEqual(binding.reason_codes, ["semantic_support_only"])
  const view = obligationView(resultValue, "OB-1")
  assert.equal(view.state, "semantic-supported")
  assert.notEqual(view.state, "deterministic-supported")
  assert.equal(view.support_kind, "semantic")
  assert.equal(view.semantic_only, true)
  assert.deepEqual(view.reason_codes, ["semantic_support_only"])

  const unconfirmed = resolveObligationRelevance({
    obligations: [obligation()],
    declarations: [declaration("p", true, "applicable")],
    predicate_results: [result("p", "pass", DIGEST_A)],
    candidates: [candidate({ confirmed: false, support_kind: "semantic" })],
  })
  const unconfirmedBinding = bindingView(unconfirmed, "binding:OB-1->p")
  assert.equal(unconfirmedBinding.state, "ineligible")
  assert.equal(unconfirmedBinding.evaluated, false)
  assert.equal(unconfirmedBinding.semantic_only, false)
  assert.deepEqual(unconfirmedBinding.reason_codes, ["unconfirmed-binding"])
  assert.equal(obligationView(unconfirmed, "OB-1").state, "ineligible")
  assert.equal(obligationView(unconfirmed, "OB-1").support_kind, "none")
  assert.equal(obligationView(unconfirmed, "OB-1").semantic_only, false)
})

test("mixed, unknown, none and deterministic support combinations are labeled honestly", () => {
  const twoCandidates = (
    first: RelevanceCandidate,
    second: RelevanceCandidate,
  ): RelevanceRequest => ({
    obligations: [obligation()],
    declarations: [declaration("p1", true, "applicable"), declaration("p2", true, "applicable")],
    predicate_results: [result("p1", "pass", DIGEST_A), result("p2", "pass", DIGEST_B)],
    candidates: [first, second],
  })
  const c1 = (
    support: NonNullable<RelevanceCandidate["support_kind"]>,
  ): RelevanceCandidate => candidate({ predicate: "p1", support_kind: support })
  const c2 = (
    support: NonNullable<RelevanceCandidate["support_kind"]>,
  ): RelevanceCandidate => candidate({ predicate: "p2", support_kind: support })

  const allDeterministic = resolveObligationRelevance(
    twoCandidates(c1("deterministic"), c2("deterministic")),
  )
  assert.equal(obligationView(allDeterministic, "OB-1").state, "deterministic-supported")

  const allSemantic = resolveObligationRelevance(twoCandidates(c1("semantic"), c2("semantic")))
  assert.equal(obligationView(allSemantic, "OB-1").state, "semantic-supported")
  assert.equal(obligationView(allSemantic, "OB-1").semantic_only, true)

  const deterministicAndSemantic = resolveObligationRelevance(
    twoCandidates(c1("deterministic"), c2("semantic")),
  )
  const mixedView = obligationView(deterministicAndSemantic, "OB-1")
  assert.equal(mixedView.state, "mixed-supported")
  assert.equal(mixedView.support_kind, "mixed")
  assert.equal(mixedView.semantic_only, false)
  assert.deepEqual(mixedView.reason_codes, ["semantic_support_only"])
  assert.equal(bindingView(deterministicAndSemantic, "binding:OB-1->p1").semantic_only, false)
  assert.equal(bindingView(deterministicAndSemantic, "binding:OB-1->p2").semantic_only, true)

  const deterministicAndNone = resolveObligationRelevance(
    twoCandidates(c1("deterministic"), c2("none")),
  )
  assert.equal(obligationView(deterministicAndNone, "OB-1").state, "mixed-supported")
  assert.equal(obligationView(deterministicAndNone, "OB-1").support_kind, "mixed")

  const eitherMixed = resolveObligationRelevance(twoCandidates(c1("mixed"), c2("mixed")))
  assert.equal(obligationView(eitherMixed, "OB-1").state, "mixed-supported")
  assert.equal(obligationView(eitherMixed, "OB-1").support_kind, "mixed")

  const deterministicAndUnknown = resolveObligationRelevance(
    twoCandidates(c1("deterministic"), c2("unknown")),
  )
  assert.equal(obligationView(deterministicAndUnknown, "OB-1").state, "unknown")
  assert.equal(obligationView(deterministicAndUnknown, "OB-1").support_kind, "unknown")
  const unknownBinding = bindingView(deterministicAndUnknown, "binding:OB-1->p2")
  assert.equal(unknownBinding.support_kind, "unknown")
  assert.equal(unknownBinding.evaluated, true)
  assert.deepEqual(unknownBinding.reason_codes, ["support_kind_unknown"])

  const allNone = resolveObligationRelevance(twoCandidates(c1("none"), c2("none")))
  const noneView = obligationView(allNone, "OB-1")
  assert.equal(noneView.state, "unsupported")
  assert.equal(noneView.support_kind, "none")
  assert.equal(noneView.semantic_only, false)
  assert.deepEqual(noneView.reason_codes, [])
  assert.equal(bindingView(allNone, "binding:OB-1->p1").evaluated, true)

  const omitted = resolveObligationRelevance({
    obligations: [obligation()],
    declarations: [declaration("p", true, "applicable")],
    predicate_results: [result("p", "pass", DIGEST_A)],
    candidates: [{ obligation: "OB-1", predicate: "p", confirmed: true, confirmedBy: "r" }],
  })
  const omittedBinding = bindingView(omitted, "binding:OB-1->p")
  assert.equal(omittedBinding.support_kind, "unknown")
  assert.equal(omittedBinding.evaluated, true)
  assert.deepEqual(omittedBinding.reason_codes, ["support_kind_unknown"])
  assert.equal(obligationView(omitted, "OB-1").state, "unknown")
  assert.equal(obligationView(omitted, "OB-1").support_kind, "unknown")
  assert.deepEqual(omitted.findings, [])

  const nullKind = resolveObligationRelevance({
    obligations: [obligation()],
    declarations: [declaration("p", true, "applicable")],
    predicate_results: [result("p", "pass", DIGEST_A)],
    candidates: [candidate({ support_kind: null })],
  })
  assert.equal(bindingView(nullKind, "binding:OB-1->p").support_kind, "unknown")
  assert.deepEqual(nullKind.findings, [])
})

test("all-not-applicable bindings resolve unsupported; not-applicable is excluded from evaluated support", () => {
  const allNotApplicable = resolveObligationRelevance({
    obligations: [obligation()],
    declarations: [declaration("p", true, "not-applicable")],
    predicate_results: [result("p", "pass", DIGEST_A)],
    candidates: [candidate()],
  })
  const binding = bindingView(allNotApplicable, "binding:OB-1->p")
  assert.equal(binding.state, "approved")
  assert.equal(binding.applicability, "not-applicable")
  assert.equal(binding.evaluated, false)
  const view = obligationView(allNotApplicable, "OB-1")
  assert.equal(view.state, "unsupported")
  assert.equal(view.support_kind, "none")
  assert.equal(view.semantic_only, false)
  assert.deepEqual(view.binding_refs, ["binding:OB-1->p"])
  assert.deepEqual(view.approved_binding_refs, ["binding:OB-1->p"])
  assert.deepEqual(view.evaluated_binding_refs, [])
  assert.deepEqual(view.reason_codes, ["predicate-not-applicable"])

  const mixedApplicability = resolveObligationRelevance({
    obligations: [obligation()],
    declarations: [
      declaration("p1", true, "not-applicable"),
      declaration("p2", true, "applicable"),
    ],
    predicate_results: [result("p1", "pass", DIGEST_A), result("p2", "pass", DIGEST_B)],
    candidates: [
      candidate({ predicate: "p1" }),
      candidate({ predicate: "p2" }),
    ],
  })
  const mixedView = obligationView(mixedApplicability, "OB-1")
  assert.equal(mixedView.state, "deterministic-supported")
  assert.equal(mixedView.support_kind, "deterministic")
  assert.deepEqual(mixedView.binding_refs, ["binding:OB-1->p1", "binding:OB-1->p2"])
  assert.deepEqual(mixedView.approved_binding_refs, ["binding:OB-1->p1", "binding:OB-1->p2"])
  assert.deepEqual(mixedView.evaluated_binding_refs, ["binding:OB-1->p2"])
})

test("binding ref subsets separate approved and evaluated refs while applicability is unknown", () => {
  const resultValue = resolveObligationRelevance({
    obligations: [obligation()],
    declarations: [
      declaration("p1", true, "applicable"),
      declaration("p2", true, "unknown"),
      declaration("p3", true, "applicable"),
    ],
    predicate_results: [
      result("p1", "pass", DIGEST_A),
      result("p2", "pass", DIGEST_B),
      result("p3", "pass", DIGEST_C),
    ],
    candidates: [
      candidate({ predicate: "p1" }),
      candidate({ predicate: "p2" }),
      candidate({ predicate: "p3", confirmed: false }),
    ],
  })
  const view = obligationView(resultValue, "OB-1")
  assert.equal(view.state, "unknown")
  assert.equal(view.support_kind, "unknown")
  assert.equal(view.semantic_only, false)
  assert.deepEqual(view.binding_refs, [
    "binding:OB-1->p1",
    "binding:OB-1->p2",
    "binding:OB-1->p3",
  ])
  assert.deepEqual(view.approved_binding_refs, [
    "binding:OB-1->p1",
    "binding:OB-1->p2",
  ])
  assert.deepEqual(view.evaluated_binding_refs, ["binding:OB-1->p1"])
  assert.deepEqual(view.reason_codes, [
    "predicate-applicability-unknown",
    "unconfirmed-binding",
  ])
  assert.equal(resultValue.summary.binding_count, 3)
  assert.equal(resultValue.summary.approved_binding_count, 2)
  assert.equal(resultValue.summary.evaluated_binding_count, 1)
  assert.equal(resultValue.summary.ineligible_binding_count, 1)
  assert.deepEqual(resultValue.summary.unknown_obligation_ids, ["OB-1"])
})

test("unknown obligations including criterion ids never create obligations or obligation views", () => {
  const criterion = { ...CRITERION_ONE, id: "AC-1" }
  const resultValue = resolveObligationRelevance({
    obligations: [obligation()],
    criteria: [criterion, CRITERION_TWO],
    declarations: [declaration("p", true, "applicable")],
    predicate_results: [result("p", "pass", DIGEST_A)],
    candidates: [
      candidate({ obligation: "AC-1" }),
      candidate({ obligation: "OB-missing" }),
    ],
  })
  assert.deepEqual(
    resultValue.obligations.views.map((view) => view.id),
    ["OB-1"],
  )
  assert.deepEqual(resultValue.criteria.items, [criterion, CRITERION_TWO])
  assert.deepEqual(
    resultValue.bindings.map((binding) => binding.ref),
    ["binding:AC-1->p", "binding:OB-missing->p"],
  )
  for (const ref of ["binding:AC-1->p", "binding:OB-missing->p"]) {
    const binding = bindingView(resultValue, ref)
    assert.equal(binding.state, "ineligible")
    assert.equal(binding.evaluated, false)
    assert.deepEqual(binding.reason_codes, ["unknown-obligation"])
  }
  const unknownFindings = findingsWithCode(resultValue, "unknown-obligation")
  assert.equal(unknownFindings.length, 2)
  assert.deepEqual(
    unknownFindings.map((finding) => finding.message),
    [
      "finding unknown-obligation for AC-1 predicate=p",
      "finding unknown-obligation for OB-missing predicate=p",
    ],
  )
  for (const finding of unknownFindings) {
    assert.equal(finding.level, "warning")
    assert.equal(finding.obligation_id === "AC-1" || finding.obligation_id === "OB-missing", true)
    assert.equal(finding.predicate, "p")
  }
  const own = obligationView(resultValue, "OB-1")
  assert.equal(own.state, "unknown")
  assert.equal(own.support_kind, "none")
  assert.deepEqual(own.reason_codes, ["no-candidate-bindings"])
  assert.deepEqual(own.binding_refs, [])
  assert.equal(resultValue.summary.obligation_count, 1)
  assert.equal(resultValue.summary.binding_count, 2)
  assert.equal(resultValue.summary.ineligible_binding_count, 2)
  assert.deepEqual(resultValue.summary.unknown_obligation_ids, ["OB-1"])

  const criterionMatchesOnly = resolveObligationRelevance({
    criteria: [criterion],
    declarations: [declaration("p", true, "applicable")],
    predicate_results: [result("p", "pass", DIGEST_A)],
    candidates: [candidate({ obligation: "AC-1" })],
  })
  assert.equal(criterionMatchesOnly.obligations.provided, false)
  assert.deepEqual(criterionMatchesOnly.obligations.views, [])
  assert.equal(bindingView(criterionMatchesOnly, "binding:AC-1->p").state, "ineligible")
})

test("criteria pass through unchanged and in supplied order, distinct from obligations", () => {
  const criteria = [CRITERION_TWO, CRITERION_ONE, CRITERION_TWO]
  const resultValue = resolveObligationRelevance({ criteria })
  assert.equal(resultValue.criteria.provided, true)
  assert.deepEqual(resultValue.criteria.items, criteria)
  assert.notStrictEqual(resultValue.criteria.items, criteria)
  assert.strictEqual(resultValue.criteria.items[0], CRITERION_TWO)
  resultValue.criteria.items.push(CRITERION_ONE)
  assert.equal(criteria.length, 3)
  assert.equal(resultValue.obligations.provided, false)
  assert.deepEqual(resultValue.obligations.items, [])
  assert.deepEqual(resultValue.summary.ineligible_obligation_ids, [])
  assert.notDeepEqual(resultValue.criteria.items, resultValue.obligations.items)
})

test("obligations deduplicate, sort verbatim, keep first on conflict and carry conflict reasons", () => {
  const first = obligation()
  const second = obligation({
    id: "OB-2",
    quote: "Second obligation.",
    text_digest: `sha256:${"2".repeat(64)}`,
    source: { path: "docs/specs/example.md", section: "Scope", line: 20 },
  })
  const third = obligation({
    id: "OB-10",
    quote: "Third obligation.",
    text_digest: `sha256:${"3".repeat(64)}`,
  })
  const reordered: Obligation = {
    verification: { criteria: ["AC-1"] },
    applicability: { profile: "feature", condition: null },
    authority: { status: "ready", kind: "spec" },
    source: { line: 12, section: "Contract", path: "docs/specs/example.md" },
    text_digest: first.text_digest,
    quote: first.quote,
    modality: "MUST",
    id: "OB-1",
  }
  const duplicateResult = resolveObligationRelevance({
    obligations: [third, first, reordered, second],
  })
  assert.deepEqual(
    duplicateResult.obligations.items.map((item) => item.id),
    ["OB-1", "OB-10", "OB-2"],
  )
  assert.strictEqual(duplicateResult.obligations.items[0], first)
  assert.deepEqual(
    duplicateResult.obligations.views.map((view) => view.id),
    ["OB-1", "OB-10", "OB-2"],
  )
  assert.strictEqual(obligationView(duplicateResult, "OB-1").definition, first)
  const duplicateFindings = findingsWithCode(duplicateResult, "duplicate-obligation")
  assert.equal(duplicateFindings.length, 1)
  assert.equal(duplicateFindings[0]?.level, "warning")
  assert.equal(duplicateFindings[0]?.obligation_id, "OB-1")
  assert.equal(duplicateFindings[0]?.predicate, null)
  assert.equal(duplicateFindings[0]?.message, "finding duplicate-obligation for OB-1")
  assert.equal(findingsWithCode(duplicateResult, "conflicting-obligation").length, 0)
  const sortResult = resolveObligationRelevance({
    obligations: [
      obligation({ id: "OB-2" }),
      obligation({ id: "OB-10" }),
      obligation({ id: "OB-1" }),
    ],
  })
  assert.deepEqual(
    sortResult.obligations.items.map((item) => item.id),
    ["OB-1", "OB-10", "OB-2"],
  )

  const conflicting = obligation({
    quote: "A conflicting obligation body.",
    text_digest: `sha256:${"9".repeat(64)}`,
  })
  const conflictResult = resolveObligationRelevance({
    obligations: [first, conflicting],
  })
  assert.equal(conflictResult.obligations.items.length, 1)
  assert.strictEqual(conflictResult.obligations.items[0], first)
  const view = obligationView(conflictResult, "OB-1")
  assert.strictEqual(view.definition, first)
  assert.deepEqual(view.reason_codes, ["conflicting-obligation", "no-candidate-bindings"])
  const conflictFindings = findingsWithCode(conflictResult, "conflicting-obligation")
  assert.equal(conflictFindings.length, 1)
  assert.equal(conflictFindings[0]?.level, "error")
  assert.equal(conflictFindings[0]?.obligation_id, "OB-1")
  assert.equal(conflictFindings[0]?.predicate, null)
  assert.equal(conflictFindings[0]?.message, "finding conflicting-obligation for OB-1")
})

test("ids are compared, matched, emitted and sorted verbatim without trimming", () => {
  const spacedObligation = obligation({ id: " OB-1 " })
  const resultValue = resolveObligationRelevance({
    obligations: [spacedObligation],
    declarations: [declaration(" p ", true, "applicable")],
    predicate_results: [result(" p ", "pass", DIGEST_A)],
    candidates: [
      {
        obligation: " OB-1 ",
        predicate: " p ",
        confirmed: true,
        confirmedBy: "reviewer",
        support_kind: "deterministic",
      },
      candidate({ obligation: "OB-1", predicate: "p" }),
    ],
  })
  assert.deepEqual(resultValue.obligations.items, [spacedObligation])
  const view = obligationView(resultValue, " OB-1 ")
  assert.equal(view.ref, "obligation: OB-1 ")
  assert.equal(view.state, "deterministic-supported")
  assert.equal(view.ref, "obligation: OB-1 ")
  const spacedPredicate = predicateView(resultValue, " p ")
  assert.equal(spacedPredicate.ref, "predicate: p ")
  assert.equal(spacedPredicate.declared, true)
  assert.equal(spacedPredicate.applicability, "applicable")
  const spacedBinding = bindingView(resultValue, "binding: OB-1 -> p ")
  assert.equal(spacedBinding.evaluated, true)
  const trimmedBinding = bindingView(resultValue, "binding:OB-1->p")
  assert.equal(trimmedBinding.state, "ineligible")
  assert.deepEqual(trimmedBinding.reason_codes, [
    "predicate-applicability-unknown",
    "predicate-result-missing",
    "undeclared-predicate",
    "unknown-obligation",
  ])
  const unknownFindings = findingsWithCode(resultValue, "unknown-obligation")
  assert.equal(unknownFindings.length, 1)
  assert.equal(unknownFindings[0]?.message, "finding unknown-obligation for OB-1 predicate=p")
  assert.deepEqual(
    resultValue.predicates.map((predicate) => predicate.predicate),
    [" p ", "p"],
  )
})

test("duplicate and conflicting bindings collapse per (obligation, predicate)", () => {
  const declarations = [declaration("p", true, "applicable")]
  const results = [result("p", "pass", DIGEST_A)]

  const duplicate = resolveObligationRelevance({
    obligations: [obligation()],
    declarations,
    predicate_results: results,
    candidates: [candidate(), candidate()],
  })
  assert.equal(duplicate.bindings.length, 1)
  assert.equal(bindingView(duplicate, "binding:OB-1->p").state, "approved")
  const duplicateFindings = findingsWithCode(duplicate, "duplicate-binding")
  assert.equal(duplicateFindings.length, 1)
  assert.equal(duplicateFindings[0]?.level, "warning")
  assert.equal(duplicateFindings[0]?.obligation_id, "OB-1")
  assert.equal(duplicateFindings[0]?.predicate, "p")
  assert.equal(duplicateFindings[0]?.message, "finding duplicate-binding for OB-1 predicate=p")
  assert.equal(duplicate.summary.binding_count, 1)

  const conflicting = resolveObligationRelevance({
    obligations: [obligation()],
    declarations,
    predicate_results: results,
    candidates: [candidate(), candidate({ confirmed: false })],
  })
  assert.equal(conflicting.bindings.length, 1)
  assert.deepEqual(bindingView(conflicting, "binding:OB-1->p"), {
    ref: "binding:OB-1->p",
    obligation: "OB-1",
    predicate: "p",
    state: "ineligible",
    manual_confirmed: false,
    confirmed_by: null,
    scope: null,
    support_kind: "unknown",
    applicability: "applicable",
    evaluated: false,
    semantic_only: false,
    reason_codes: ["conflicting-binding"],
  })
  const conflictFindings = findingsWithCode(conflicting, "conflicting-binding")
  assert.equal(conflictFindings.length, 1)
  assert.equal(conflictFindings[0]?.level, "error")
  assert.equal(conflictFindings[0]?.obligation_id, "OB-1")
  assert.equal(conflictFindings[0]?.predicate, "p")
  assert.equal(conflictFindings[0]?.message, "finding conflicting-binding for OB-1 predicate=p")
  assert.equal(conflicting.summary.binding_count, 1)
  assert.equal(conflicting.summary.ineligible_binding_count, 1)
  assert.equal(obligationView(conflicting, "OB-1").state, "ineligible")

  const conflictBlank = resolveObligationRelevance({
    obligations: [obligation()],
    declarations,
    candidates: [
      { obligation: "OB-1", predicate: " ", confirmed: true, confirmedBy: "r", support_kind: "deterministic" },
      { obligation: "OB-1", predicate: " ", confirmed: true, confirmedBy: "r", support_kind: "semantic" },
    ],
  })
  assert.equal(conflictBlank.bindings.length, 1)
  const blankView = bindingView(conflictBlank, "binding:OB-1-> ")
  assert.equal(blankView.applicability, "unknown")
  assert.equal(blankView.state, "ineligible")
  assert.deepEqual(blankView.reason_codes, ["conflicting-binding"])
  assert.deepEqual(conflictBlank.predicates.map((view) => view.predicate), ["p"])
  assert.equal(findingsWithCode(conflictBlank, "undeclared-predicate").length, 0)
})

test("eligibility reasons form the sorted unique closed union for a binding", () => {
  const resultValue = resolveObligationRelevance({
    obligations: [obligation()],
    declarations: [declaration("other", true, "applicable")],
    candidates: [
      {
        obligation: "OB-missing",
        predicate: "p",
        confirmed: false,
        confirmedBy: null,
        scope: ["src/x.ts"],
        support_kind: "unknown",
      },
    ],
  })
  const binding = bindingView(resultValue, "binding:OB-missing->p")
  assert.equal(binding.state, "ineligible")
  assert.equal(binding.applicability, "unknown")
  assert.equal(binding.evaluated, false)
  assert.deepEqual(binding.reason_codes, [
    "missing-current-scope",
    "predicate-applicability-unknown",
    "predicate-result-missing",
    "support_kind_unknown",
    "unconfirmed-binding",
    "undeclared-predicate",
    "unknown-obligation",
  ])
  const predicate = predicateView(resultValue, "p")
  assert.equal(predicate.declared, false)
  assert.equal(predicate.applicability, "unknown")
  assert.equal(predicate.state, "unknown")
  assert.deepEqual(predicate.reason_codes, [
    "predicate-applicability-unknown",
    "predicate-result-missing",
    "undeclared-predicate",
  ])
  const own = obligationView(resultValue, "OB-1")
  assert.equal(own.state, "unknown")
  assert.deepEqual(own.reason_codes, ["no-candidate-bindings"])
  assert.deepEqual(
    resultValue.findings.map((finding) => finding.message),
    [
      "finding undeclared-predicate for p",
      "finding unknown-obligation for OB-missing predicate=p",
    ],
  )
})

test("malformed request fields report one ordered finding and inputs become absent", () => {
  const fields = [
    ["obligations", "bad"],
    ["criteria", "bad"],
    ["declarations", "bad"],
    ["predicate_results", "bad"],
    ["candidates", "bad"],
    ["spec_scope", "bad"],
  ] as const
  for (const [field, badValue] of fields) {
    const resultValue = resolveRaw({ [field]: badValue })
    const malformed = findingsWithCode(resultValue, "malformed-caller-input")
    assert.equal(malformed.length, 1)
    assert.equal(malformed[0]?.level, "warning")
    assert.equal(malformed[0]?.obligation_id, null)
    assert.equal(malformed[0]?.predicate, null)
    assert.equal(malformed[0]?.message, `finding malformed-caller-input field=${field}`)
    assert.equal(resultValue.obligations.provided, false)
    assert.equal(resultValue.criteria.provided, false)
    assert.deepEqual(resultValue.bindings, [])
    assert.deepEqual(resultValue.predicates, [])
  }

  for (let start = 0; start < fields.length; start += 1) {
    const raw: Record<string, unknown> = {}
    for (let index = start; index < fields.length; index += 1) {
      const entry = fields[index]
      if (entry !== undefined) raw[entry[0]] = entry[1]
    }
    const resultValue = resolveRaw(raw)
    const malformed = findingsWithCode(resultValue, "malformed-caller-input")
    assert.equal(malformed.length, 1)
    assert.equal(
      malformed[0]?.message,
      `finding malformed-caller-input field=${fields[start]?.[0] ?? ""}`,
    )
  }

  const allMalformed = resolveRaw({
    obligations: {},
    criteria: {},
    declarations: {},
    predicate_results: {},
    candidates: {},
    spec_scope: {},
  })
  assert.equal(findingsWithCode(allMalformed, "malformed-caller-input").length, 1)
  assert.equal(
    findingsWithCode(allMalformed, "malformed-caller-input")[0]?.message,
    "finding malformed-caller-input field=obligations",
  )

  const candidateOptionalBeforeScope = resolveRaw({
    obligations: [obligation()],
    candidates: [
      {
        obligation: "OB-1",
        predicate: "p",
        confirmed: "yes",
      },
    ],
    spec_scope: "src/",
  })
  assert.equal(findingsWithCode(candidateOptionalBeforeScope, "malformed-caller-input").length, 1)
  assert.equal(
    findingsWithCode(candidateOptionalBeforeScope, "malformed-caller-input")[0]?.message,
    "finding malformed-caller-input field=candidates",
  )

  const earlierFieldWins = resolveRaw({
    predicate_results: "bad",
    candidates: [
      {
        obligation: "OB-1",
        predicate: "p",
        confirmed: "yes",
      },
    ],
  })
  assert.equal(
    findingsWithCode(earlierFieldWins, "malformed-caller-input")[0]?.message,
    "finding malformed-caller-input field=predicate_results",
  )
})

test("declaration and predicate-result shape guards reject malformed lists and items", () => {
  const invalidDeclarationLists: unknown[] = [
    "bad",
    42,
    [null],
    ["declaration"],
    [{ id: "", declared: true, applicability: "applicable" }],
    [{ id: "   ", declared: true, applicability: "applicable" }],
    [{ id: 7, declared: true, applicability: "applicable" }],
    [{ id: "p", declared: "yes", applicability: "applicable" }],
    [{ id: "p", declared: true, applicability: "maybe" }],
    [{ id: "p", declared: true }],
    [{ id: "p", declared: true, applicability: "applicable" }, { id: "q", declared: 1, applicability: "applicable" }],
  ]
  for (const declarations of invalidDeclarationLists) {
    const resultValue = resolveRaw({ declarations })
    const malformed = findingsWithCode(resultValue, "malformed-caller-input")
    assert.equal(malformed.length, 1)
    assert.equal(malformed[0]?.message, "finding malformed-caller-input field=declarations")
  }
  const emptyDeclarations = resolveObligationRelevance({ declarations: [] })
  assert.deepEqual(emptyDeclarations.findings, [])

  const invalidPredicateResults: unknown[] = [
    "bad",
    42,
    [null],
    ["result"],
    [{ check_id: "", outcome: "pass", fact_digest: DIGEST_A }],
    [{ check_id: "   ", outcome: "pass", fact_digest: DIGEST_A }],
    [{ check_id: 7, outcome: "pass", fact_digest: DIGEST_A }],
    [{ check_id: "p", outcome: "skipped", fact_digest: DIGEST_A }],
    [{ check_id: "p", outcome: "pass", fact_digest: "sha256:short" }],
    [{ check_id: "p", outcome: "pass", fact_digest: `sha256:${"A".repeat(64)}` }],
    [{ check_id: "p", outcome: "pass" }],
    [{ check_id: "p", outcome: "pass", fact_digest: DIGEST_A }, { check_id: "q", outcome: "pass", fact_digest: "bad" }],
  ]
  for (const predicate_results of invalidPredicateResults) {
    const resultValue = resolveRaw({ predicate_results })
    const malformed = findingsWithCode(resultValue, "malformed-caller-input")
    assert.equal(malformed.length, 1)
    assert.equal(malformed[0]?.message, "finding malformed-caller-input field=predicate_results")
    assert.deepEqual(resultValue.predicates, [])
  }

  const extraResultKeys = resolveRaw({
    predicate_results: [
      {
        check_id: "p",
        outcome: "pass",
        fact_digest: DIGEST_A,
        message: "ignored extra key",
        exit_status: 0,
        evidence_basis: "execution",
      },
    ],
  })
  assert.equal(findingsWithCode(extraResultKeys, "malformed-caller-input").length, 0)
  assert.equal(extraResultKeys.predicates.length, 1)
  assert.equal(predicateView(extraResultKeys, "p").outcome, "pass")
})

test("candidate shape guards accept blank predicates and reject missing or malformed required fields", () => {
  const invalidLists: unknown[] = [
    "bad",
    42,
    [null],
    ["candidate"],
    [{}],
    [{ obligation: "", predicate: "p" }],
    [{ obligation: "   ", predicate: "p" }],
    [{ obligation: 7, predicate: "p" }],
    [{ obligation: "OB-1" }],
    [{ obligation: "OB-1", predicate: 7 }],
    [{ obligation: "OB-1", predicate: null }],
    [{ obligation: "OB-1", predicate: "p" }, { obligation: "", predicate: "q" }],
  ]
  for (const candidates of invalidLists) {
    const resultValue = resolveRaw({ candidates })
    const malformed = findingsWithCode(resultValue, "malformed-caller-input")
    assert.equal(malformed.length, 1)
    assert.equal(malformed[0]?.message, "finding malformed-caller-input field=candidates")
    assert.deepEqual(resultValue.bindings, [])
  }

  const blankAccepted = resolveObligationRelevance({
    obligations: [obligation()],
    candidates: [{ obligation: "OB-1", predicate: "" }],
  })
  assert.equal(findingsWithCode(blankAccepted, "malformed-caller-input").length, 0)

  const blankAndInvalid = resolveRaw({
    obligations: [obligation()],
    candidates: [
      { obligation: "OB-1", predicate: "" },
      { obligation: "", predicate: "p" },
    ],
  })
  assert.equal(findingsWithCode(blankAndInvalid, "malformed-caller-input").length, 1)
  assert.deepEqual(blankAndInvalid.bindings, [])
})

test("obligation and criterion guards accept the plan shapes and reject malformed entries", () => {
  const valid = obligation()
  const ok = resolveObligationRelevance({
    obligations: [valid],
    criteria: [CRITERION_ONE],
  })
  assert.equal(ok.obligations.provided, true)
  assert.equal(ok.criteria.provided, true)
  assert.deepEqual(ok.obligations.items, [valid])
  assert.deepEqual(ok.criteria.items, [CRITERION_ONE])
  const variants = resolveRaw({
    obligations: [
      {
        ...obligation({
          applicability: { condition: "when risk is high", profile: "feature" },
          verification: { criteria: [] },
        }),
        extra: "ignored",
      },
    ],
    criteria: [{ ...CRITERION_ONE, id: "", extra: "ignored" }],
  })
  assert.equal(variants.obligations.provided, true)
  assert.equal(variants.criteria.provided, true)

  const baseObligation = obligation()
  const invalidObligations: unknown[] = [
    "bad",
    [],
    null,
    42,
    { ...baseObligation, id: "" },
    { ...baseObligation, id: "   " },
    { ...baseObligation, id: 7 },
    { ...baseObligation, modality: "SHALL" },
    { ...baseObligation, modality: 7 },
    { ...baseObligation, quote: 7 },
    { ...baseObligation, text_digest: 7 },
    { ...baseObligation, source: null },
    { ...baseObligation, source: { path: "p", section: "s", line: Number.NaN } },
    { ...baseObligation, source: { path: "p", section: "s", line: Number.POSITIVE_INFINITY } },
    { ...baseObligation, source: { path: "p", section: "s", line: "1" } },
    { ...baseObligation, source: { path: 7, section: "s", line: 1 } },
    { ...baseObligation, source: { path: "p", section: 7, line: 1 } },
    { ...baseObligation, authority: { kind: "human", status: "ready" } },
    { ...baseObligation, authority: { kind: "spec", status: 7 } },
    { ...baseObligation, applicability: { condition: 7, profile: "feature" } },
    { ...baseObligation, applicability: { condition: null, profile: 7 } },
    { ...baseObligation, verification: { criteria: "AC-1" } },
    { ...baseObligation, verification: { criteria: ["AC-1", 7] } },
  ]
  for (const item of invalidObligations) {
    const resultValue = resolveRaw({ obligations: [item] })
    assert.equal(resultValue.obligations.provided, false)
    assert.deepEqual(resultValue.obligations.items, [])
    assert.deepEqual(resultValue.obligations.views, [])
    assert.equal(
      findingsWithCode(resultValue, "malformed-caller-input")[0]?.message,
      "finding malformed-caller-input field=obligations",
    )
  }

  const baseCriterion = CRITERION_ONE
  const invalidCriteria: unknown[] = [
    "bad",
    [],
    null,
    42,
    { ...baseCriterion, id: 7 },
    { ...baseCriterion, text: 7 },
    { ...baseCriterion, text_digest: 7 },
    { ...baseCriterion, source: null },
    { ...baseCriterion, source: { line: Number.NaN } },
    { ...baseCriterion, source: { line: Number.POSITIVE_INFINITY } },
    { ...baseCriterion, source: { line: "1" } },
  ]
  for (const item of invalidCriteria) {
    const resultValue = resolveRaw({ criteria: [item] })
    assert.equal(resultValue.criteria.provided, false)
    assert.deepEqual(resultValue.criteria.items, [])
    assert.equal(
      findingsWithCode(resultValue, "malformed-caller-input")[0]?.message,
      "finding malformed-caller-input field=criteria",
    )
  }
})

test("findings deduplicate by key and sort with pinned levels and message formats", () => {
  const baseObligation = obligation()
  const conflictingObligation = obligation({
    quote: "A different obligation body.",
    text_digest: `sha256:${"8".repeat(64)}`,
  })
  const request: unknown = {
    obligations: [baseObligation, baseObligation, baseObligation, conflictingObligation],
    declarations: [
      declaration("p", true, "applicable"),
      declaration("p", true, "applicable"),
      declaration("q", true, "applicable"),
      declaration("q", false, "unknown"),
    ],
    predicate_results: [
      result("p", "pass", DIGEST_A),
      result("p", "pass", DIGEST_A),
      result("p", "pass", DIGEST_A),
      result("q", "pass", DIGEST_A),
      result("q", "fail", DIGEST_B),
    ],
    candidates: [
      candidate({ predicate: "p" }),
      candidate({ predicate: "p" }),
      candidate({ predicate: "q" }),
      candidate({ predicate: "q", confirmed: false }),
      candidate({ obligation: "OB-X", predicate: "p" }),
      candidate({ predicate: "u" }),
    ],
    spec_scope: "not-an-array",
  }
  const resultValue = resolveRaw(request)
  assert.deepEqual(
    resultValue.findings.map((finding) => [
      finding.code,
      finding.obligation_id,
      finding.predicate,
      finding.level,
      finding.message,
    ]),
    [
      [
        "conflicting-binding",
        "OB-1",
        "q",
        "error",
        "finding conflicting-binding for OB-1 predicate=q",
      ],
      [
        "conflicting-declaration",
        null,
        "q",
        "error",
        "finding conflicting-declaration for q",
      ],
      [
        "conflicting-obligation",
        "OB-1",
        null,
        "error",
        "finding conflicting-obligation for OB-1",
      ],
      [
        "duplicate-binding",
        "OB-1",
        "p",
        "warning",
        "finding duplicate-binding for OB-1 predicate=p",
      ],
      [
        "duplicate-declaration",
        null,
        "p",
        "warning",
        "finding duplicate-declaration for p",
      ],
      [
        "duplicate-obligation",
        "OB-1",
        null,
        "warning",
        "finding duplicate-obligation for OB-1",
      ],
      [
        "duplicate-predicate-result",
        null,
        "p",
        "warning",
        "finding duplicate-predicate-result for p",
      ],
      [
        "malformed-caller-input",
        null,
        null,
        "warning",
        "finding malformed-caller-input field=spec_scope",
      ],
      [
        "predicate-result-conflict",
        null,
        "q",
        "error",
        "finding predicate-result-conflict for q",
      ],
      [
        "undeclared-predicate",
        null,
        "u",
        "error",
        "finding undeclared-predicate for u",
      ],
      [
        "unknown-obligation",
        "OB-X",
        "p",
        "warning",
        "finding unknown-obligation for OB-X predicate=p",
      ],
    ],
  )
})

test("summary has exact keys, counts all views and lists code-unit sorted ids", () => {
  const resultValue = resolveObligationRelevance({
    obligations: [
      obligation({ id: "B", quote: "Obligation B." }),
      obligation({ id: "a", quote: "Obligation a." }),
      obligation({ id: "A", quote: "Obligation A." }),
    ],
    declarations: [
      declaration("A-p", true, "applicable"),
      declaration("B-p", true, "applicable"),
    ],
    predicate_results: [
      result("A-p", "pass", DIGEST_A),
      result("B-p", "pass", DIGEST_B),
      result("z-conflict", "pass", DIGEST_A),
      result("z-conflict", "fail", DIGEST_B),
    ],
    candidates: [
      candidate({ obligation: "A", predicate: "A-p", support_kind: "deterministic" }),
      candidate({ obligation: "B", predicate: "B-p", support_kind: "semantic" }),
      candidate({ obligation: "Z", predicate: "A-p", support_kind: "deterministic" }),
    ],
  })
  assert.deepEqual(Object.keys(resultValue).sort(), [
    "bindings",
    "criteria",
    "findings",
    "obligations",
    "predicates",
    "summary",
  ])
  assert.deepEqual(Object.keys(resultValue.obligations).sort(), ["items", "provided", "views"])
  assert.deepEqual(Object.keys(resultValue.criteria).sort(), ["items", "provided"])
  assert.deepEqual(Object.keys(resultValue.summary).sort(), [
    "approved_binding_count",
    "binding_count",
    "conflicting_predicate_ids",
    "deterministic_supported_obligation_ids",
    "evaluated_binding_count",
    "ineligible_binding_count",
    "ineligible_obligation_ids",
    "mixed_supported_obligation_ids",
    "obligation_count",
    "predicate_count",
    "semantic_supported_obligation_ids",
    "unknown_obligation_ids",
    "unsupported_obligation_ids",
  ])
  assert.deepEqual(resultValue.summary, {
    obligation_count: 3,
    predicate_count: 3,
    binding_count: 3,
    approved_binding_count: 2,
    evaluated_binding_count: 2,
    ineligible_binding_count: 1,
    deterministic_supported_obligation_ids: ["A"],
    semantic_supported_obligation_ids: ["B"],
    mixed_supported_obligation_ids: [],
    unsupported_obligation_ids: [],
    ineligible_obligation_ids: [],
    unknown_obligation_ids: ["a"],
    conflicting_predicate_ids: ["z-conflict"],
  })
  assert.deepEqual(
    resultValue.obligations.views.map((view) => view.id),
    ["A", "B", "a"],
  )
  assert.deepEqual(
    resultValue.predicates.map((view) => view.predicate),
    ["A-p", "B-p", "z-conflict"],
  )
  assert.deepEqual(
    resultValue.bindings.map((binding) => binding.ref),
    ["binding:A->A-p", "binding:B->B-p", "binding:Z->A-p"],
  )
  assert.equal(predicateView(resultValue, "z-conflict").state, "conflict")
  assert.equal(predicateView(resultValue, "z-conflict").outcome, null)
  assert.deepEqual(predicateView(resultValue, "z-conflict").fact_digests, [
    DIGEST_A,
    DIGEST_B,
  ])
})

test("repeated calls are deeply equal, inputs are not mutated and result copies are fresh", () => {
  const inputScope = ["src/a.ts"]
  const candidateInput: RelevanceCandidate = candidate({ scope: inputScope })
  Object.freeze(candidateInput)
  Object.freeze(inputScope)
  const declarationInput = declaration("p", true, "applicable")
  Object.freeze(declarationInput)
  const resultInput: RelevancePredicateResult = result("p", "pass", DIGEST_A)
  Object.freeze(resultInput)
  const request: RelevanceRequest = Object.freeze({
    obligations: Object.freeze([obligation(), obligation()]),
    criteria: Object.freeze([CRITERION_ONE]),
    declarations: Object.freeze([declarationInput]),
    predicate_results: Object.freeze([resultInput]),
    candidates: Object.freeze([candidateInput]),
    spec_scope: Object.freeze(["src/"]),
  })
  const before = JSON.stringify(request)
  const first = resolveObligationRelevance(request)
  const second = resolveObligationRelevance(request)
  assert.deepEqual(first, second)
  assert.equal(JSON.stringify(request), before)
  assert.deepEqual(inputScope, ["src/a.ts"])
  assert.equal(request.obligations?.length, 2)
  assert.equal(request.criteria?.length, 1)

  const obligationInput = obligation()
  const firstBinding = first.bindings[0]
  assert.ok(firstBinding)
  assert.deepEqual(firstBinding.scope, ["src/a.ts"])
  assert.notStrictEqual(firstBinding.scope, inputScope)
  firstBinding.scope?.push("mutated")
  assert.deepEqual(inputScope, ["src/a.ts"])
  first.obligations.items.push(obligationInput)
  first.criteria.items.push(CRITERION_ONE)
  first.predicates.push(predicateView(first, "p"))
  first.bindings.push(firstBinding)
  const firstFinding = first.findings[0]
  assert.ok(firstFinding)
  first.findings.push(firstFinding)
  first.summary.deterministic_supported_obligation_ids.push("mutated")
  assert.equal(request.obligations?.length, 2)
  assert.equal(request.criteria?.length, 1)
  assert.deepEqual(inputScope, ["src/a.ts"])
  assert.equal(JSON.stringify(request), before)
  const secondBinding = second.bindings[0]
  assert.ok(secondBinding)
  assert.deepEqual(secondBinding.scope, ["src/a.ts"])
  assert.deepEqual(second.summary.deterministic_supported_obligation_ids, ["OB-1"])
  assert.equal(second.obligations.items.length, 1)
  assert.equal(second.criteria.items.length, 1)
  assert.deepEqual(second.findings.map((finding) => finding.code), [
    "duplicate-obligation",
  ])
})
