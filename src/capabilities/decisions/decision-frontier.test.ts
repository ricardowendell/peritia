// decision-frontier.test.ts — strict TypeScript compile and runtime checks for
// the pure DecisionFrontier owner (SPEC-0234).
//
// Model-free and pure: representative typed frontiers and readiness reports are
// built with satisfies, exported type-only declarations are pinned with
// type-level assertions, and the validation, projection, readiness bridge and
// renderer paths are exercised at runtime. No cast, model, network, paid draw
// or repository write is involved.

import { test } from "node:test"
import assert from "node:assert/strict"
import {
  applyFrontierToReadiness,
  DISPOSITIONS,
  PRODUCER,
  projectUnresolvedQuestions,
  renderDecisionFrontier,
  SCHEMA_VERSION,
  shouldPersistFrontier,
  validateDecisionFrontier,
} from "./decision-frontier.ts"
import type {
  DecisionFrontier,
  DecisionFrontierDisposition,
  DecisionFrontierFinding,
  DecisionFrontierInput,
  DecisionFrontierNode,
  DecisionFrontierNodeInput,
  DecisionFrontierPersistenceFlags,
  DecisionFrontierPersistenceState,
  DecisionFrontierProjectionResult,
  DecisionFrontierReadinessAcceptedRisk,
  DecisionFrontierReadinessFinding,
  DecisionFrontierReadinessInput,
  DecisionFrontierReadinessOpenQuestion,
  DecisionFrontierReadinessReport,
  DecisionFrontierReadinessSpec,
  DecisionFrontierRenderFinding,
  DecisionFrontierRenderInput,
  DecisionFrontierRisk,
  DecisionFrontierValidationResult,
  OpenQuestionSet,
} from "./decision-frontier.ts"

type Equal<Left, Right> =
  (<Type>() => Type extends Left ? 1 : 2) extends (<Type>() => Type extends Right ? 1 : 2)
    ? true
    : false
type Expect<Condition extends true> = Condition
type RequiredKeys<Value> = {
  [Key in keyof Value]-?: {} extends Pick<Value, Key> ? never : Key
}[keyof Value]
type OptionalKeys<Value> = {
  [Key in keyof Value]-?: {} extends Pick<Value, Key> ? Key : never
}[keyof Value]

type SchemaVersionLiteral = Expect<Equal<typeof SCHEMA_VERSION, "1.0.0">>
type ProducerName = Expect<Equal<(typeof PRODUCER)["name"], "decision-frontier">>
type ProducerVersion = Expect<Equal<(typeof PRODUCER)["version"], "1.0.0">>
type DispositionLiteral = Expect<
  Equal<DecisionFrontierDisposition, "open" | "resolved" | "deferred" | "accepted_risk">
>
type DispositionsElement = Expect<Equal<(typeof DISPOSITIONS)[number], DecisionFrontierDisposition>>

type NodeKeys = Expect<
  Equal<
    keyof DecisionFrontierNode,
    | "id"
    | "question"
    | "options"
    | "blocking"
    | "depends_on"
    | "disposition"
    | "authority"
    | "answer"
    | "evidence"
    | "reason"
    | "owner"
    | "scope"
    | "spec_id"
  >
>
type NodeRequiredKeys = Expect<Equal<RequiredKeys<DecisionFrontierNode>, keyof DecisionFrontierNode>>
type NodeOptionalKeys = Expect<Equal<OptionalKeys<DecisionFrontierNode>, never>>
type NodeSpecIdType = Expect<Equal<DecisionFrontierNode["spec_id"], string | null>>

type NodeInputKeys = Expect<
  Equal<
    keyof DecisionFrontierNodeInput,
    | "id"
    | "question"
    | "options"
    | "blocking"
    | "depends_on"
    | "disposition"
    | "authority"
    | "answer"
    | "evidence"
    | "reason"
    | "owner"
    | "scope"
    | "spec_id"
    | "specId"
    | "risk"
  >
>
type NodeInputOptionalKeys = Expect<
  Equal<OptionalKeys<DecisionFrontierNodeInput>, keyof DecisionFrontierNodeInput>
>
type NodeInputRiskType = Expect<Equal<DecisionFrontierNodeInput["risk"], DecisionFrontierRisk | undefined>>

type FrontierRequiredKeys = Expect<
  Equal<
    RequiredKeys<DecisionFrontier>,
    "schema_version" | "producer" | "id" | "persistence" | "nodes"
  >
>
type FrontierOptionalKeys = Expect<Equal<OptionalKeys<DecisionFrontier>, "session_id">>
type PersistenceStateRequiredKeys = Expect<
  Equal<
    RequiredKeys<DecisionFrontierPersistenceState>,
    "consequential_unresolved" | "needs_resume" | "justification"
  >
>
type PersistenceFlagsOptionalKeys = Expect<
  Equal<OptionalKeys<DecisionFrontierPersistenceFlags>, "consequentialUnresolved" | "needsResume">
>

type FindingKeys = Expect<
  Equal<keyof DecisionFrontierFinding, "level" | "code" | "path" | "message">
>
type FindingLevel = Expect<Equal<DecisionFrontierFinding["level"], "error">>
type ValidationSuccess = Extract<DecisionFrontierValidationResult, { ok: true }>
type ValidationFailure = Extract<DecisionFrontierValidationResult, { ok: false }>
type ValidationSuccessFrontier = Expect<Equal<ValidationSuccess["frontier"], DecisionFrontier>>
type ValidationFailureFrontier = Expect<Equal<ValidationFailure["frontier"], DecisionFrontier | null>>

type OpenQuestionKeys = Expect<
  Equal<keyof OpenQuestionSet, "blocking" | "open" | "blocked" | "deferred" | "accepted_risks">
>
type OpenQuestionValues = Expect<Equal<OpenQuestionSet["blocking"], string[]>>
type ProjectionSuccess = Extract<DecisionFrontierProjectionResult, { ok: true }>
type ProjectionFailure = Extract<DecisionFrontierProjectionResult, { ok: false }>
type ProjectionSuccessQuestions = Expect<Equal<ProjectionSuccess["open_questions"], OpenQuestionSet>>
type ProjectionFailureQuestions = Expect<Equal<ProjectionFailure["open_questions"], null>>

type ReadinessSpecType = Expect<Equal<DecisionFrontierReadinessInput["spec"], DecisionFrontierReadinessSpec>>
type ReadinessStatusType = Expect<Equal<DecisionFrontierReadinessInput["status"], string>>
type ReadinessFindingsType = Expect<
  Equal<DecisionFrontierReadinessInput["findings"], DecisionFrontierReadinessFinding[]>
>
type ReadinessBlockingType = Expect<
  Equal<DecisionFrontierReadinessInput["blocking_questions"], string[] | undefined>
>
type ReadinessOpenType = Expect<
  Equal<
    DecisionFrontierReadinessInput["open_questions"],
    DecisionFrontierReadinessOpenQuestion[] | undefined
  >
>
type ReadinessRiskType = Expect<
  Equal<
    DecisionFrontierReadinessInput["accepted_risks"],
    DecisionFrontierReadinessAcceptedRisk[] | undefined
  >
>
type ReadinessAuthorizationType = Expect<
  Equal<DecisionFrontierReadinessInput["authorization"], false | undefined>
>
type ReportAuthorizationType = Expect<Equal<DecisionFrontierReadinessReport["authorization"], false>>
type ReportBlockersType = Expect<Equal<DecisionFrontierReadinessReport["frontier_blockers"], string[]>>
type ReportFrontierPersistence = Expect<
  Equal<
    DecisionFrontierReadinessReport["frontier"]["persistence"],
    DecisionFrontierPersistenceState
  >
>

type RenderFindingKeys = Expect<
  Equal<keyof DecisionFrontierRenderFinding, "level" | "code" | "path" | "message">
>
type RenderRequiredKeys = Expect<Equal<RequiredKeys<DecisionFrontierRenderInput>, "findings">>
type RenderOptionalKeys = Expect<
  Equal<OptionalKeys<DecisionFrontierRenderInput>, "ok" | "frontier" | "readiness">
>

type ValidateInput = Expect<Equal<Parameters<typeof validateDecisionFrontier>[0], unknown>>
type ValidateReturn = Expect<
  Equal<ReturnType<typeof validateDecisionFrontier>, DecisionFrontierValidationResult>
>
type ProjectInput = Expect<Equal<Parameters<typeof projectUnresolvedQuestions>[0], unknown>>
type ProjectReturn = Expect<
  Equal<ReturnType<typeof projectUnresolvedQuestions>, DecisionFrontierProjectionResult>
>
type PersistReturn = Expect<Equal<ReturnType<typeof shouldPersistFrontier>, boolean>>
type ApplyReturn = Expect<
  Equal<ReturnType<typeof applyFrontierToReadiness>, DecisionFrontierReadinessReport>
>
type RenderReturn = Expect<Equal<ReturnType<typeof renderDecisionFrontier>, string>>

const EXPECTED_RUNTIME_EXPORTS = [
  "DISPOSITIONS",
  "PRODUCER",
  "SCHEMA_VERSION",
  "applyFrontierToReadiness",
  "projectUnresolvedQuestions",
  "renderDecisionFrontier",
  "shouldPersistFrontier",
  "validateDecisionFrontier",
]

const frontierInput = {
  schema_version: SCHEMA_VERSION,
  id: "typed-frontier",
  session_id: "typed-session",
  persistence: {
    consequential_unresolved: true,
    needs_resume: false,
    justification: "A typed smoke frontier exercises the readiness bridge.",
  },
  nodes: [
    {
      id: "Q-1",
      question: "Which policy applies?",
      options: ["strict", "legacy"],
      blocking: true,
      depends_on: [],
      disposition: "open",
      spec_id: "SPEC-9100",
    },
    {
      id: "Q-2",
      question: "Is the fallback bounded?",
      options: ["yes", "no"],
      blocking: false,
      depends_on: ["Q-1"],
      disposition: "open",
      spec_id: "SPEC-9100",
    },
  ],
} satisfies DecisionFrontierInput

const normalizedNodeFixture = {
  id: "Q-1",
  question: "Which policy applies?",
  options: ["strict", "legacy"],
  blocking: true,
  depends_on: [],
  disposition: "open",
  authority: null,
  answer: null,
  evidence: [],
  reason: null,
  owner: null,
  scope: null,
  spec_id: "SPEC-9100",
} satisfies DecisionFrontierNode

const expectedOpenQuestions = {
  blocking: ["Q-1"],
  open: ["Q-1", "Q-2"],
  blocked: ["Q-2"],
  deferred: [],
  accepted_risks: [],
} satisfies OpenQuestionSet

const readinessInput = {
  schema_version: SCHEMA_VERSION,
  producer: { name: "spec-readiness", version: "1.0.0" },
  contract_digest: `sha256:${"a".repeat(64)}`,
  spec: {
    id: "SPEC-9100",
    status: "ready",
    digest: `sha256:${"b".repeat(64)}`,
    path: "docs/specs/SPEC-9100.md",
  },
  profile: "feature",
  status: "ready",
  findings: [],
  blocking_questions: [],
  open_questions: [],
  accepted_risks: [],
  authorization: false,
} satisfies DecisionFrontierReadinessInput

test("runtime module exposes exactly the eight declared export names and frozen constants", async () => {
  const owner = await import("./decision-frontier.ts")
  assert.deepEqual(Object.keys(owner).sort(), EXPECTED_RUNTIME_EXPORTS)
  assert.equal(SCHEMA_VERSION, "1.0.0")
  assert.deepEqual({ ...PRODUCER }, { name: "decision-frontier", version: "1.0.0" })
  assert.deepEqual([...DISPOSITIONS], ["open", "resolved", "deferred", "accepted_risk"])
  for (const value of [PRODUCER, DISPOSITIONS]) {
    assert.equal(Object.isFrozen(value), true)
  }
  assert.equal(Object.hasOwn(owner, "DecisionFrontier"), false)
  assert.equal(Object.hasOwn(owner, "OpenQuestionSet"), false)
  assert.equal(shouldPersistFrontier({ consequentialUnresolved: true }), true)
  assert.equal(shouldPersistFrontier({ needsResume: true }), true)
  assert.equal(shouldPersistFrontier({}), false)
  assert.equal(shouldPersistFrontier(), false)
})

test("typed frontier and readiness inputs satisfy exported domain types and run smoke checks", () => {
  assert.equal(normalizedNodeFixture.spec_id, "SPEC-9100")
  const frontierBefore = JSON.stringify(frontierInput)
  const readinessBefore = JSON.stringify(readinessInput)
  const checked = validateDecisionFrontier(frontierInput)
  if (checked.ok) {
    assert.equal(checked.findings.length, 0)
    assert.equal(checked.frontier.id, "typed-frontier")
    assert.equal(checked.frontier.nodes.length, 2)
    const firstNode = checked.frontier.nodes[0]
    assert.ok(firstNode)
    assert.equal(firstNode.id, "Q-1")
    const projection = projectUnresolvedQuestions(checked.frontier)
    if (projection.ok) {
      assert.deepEqual(projection.open_questions, expectedOpenQuestions)
      assert.equal(projection.findings.length, 0)
    } else {
      assert.fail("expected a valid projection")
    }
    const applied = applyFrontierToReadiness(readinessInput, frontierInput, { specId: "SPEC-9100" })
    assert.equal(applied.status, "blocked")
    assert.deepEqual(applied.frontier_blockers, ["Q-1"])
    assert.deepEqual(applied.blocking_questions, ["Q-1"])
    assert.equal(applied.authorization, false)
    assert.equal(applied.frontier.id, "typed-frontier")
    assert.match(applied.frontier.digest, /^sha256:[a-f0-9]{64}$/)
    const finding = applied.findings.find((item) => item.code === "unresolved-frontier-blocker")
    assert.ok(finding)
    assert.equal(finding.level, "blocked")
    assert.equal(finding.ref, "Q-1")
    const renderInput = {
      ok: true,
      findings: [],
      frontier: checked.frontier,
      readiness: applied,
    } satisfies DecisionFrontierRenderInput
    const rendered = renderDecisionFrontier(renderInput)
    assert.equal(rendered, renderDecisionFrontier(renderInput))
    assert.match(rendered, /DecisionFrontier typed-frontier — OK/)
    assert.match(rendered, /blocking open: Q-1/)
    assert.match(rendered, /readiness: blocked \| frontier blockers: Q-1/)
    assert.match(rendered, /no findings/)
  } else {
    assert.fail("expected the typed frontier to validate")
  }
  assert.equal(JSON.stringify(frontierInput), frontierBefore)
  assert.equal(JSON.stringify(readinessInput), readinessBefore)
})

test("malformed input smoke checks keep findings, null projections and bridge throws", () => {
  const invalid = validateDecisionFrontier(null)
  if (invalid.ok) {
    assert.fail("expected null to be rejected")
  } else {
    assert.equal(invalid.frontier, null)
    const firstFinding = invalid.findings[0]
    assert.ok(firstFinding)
    assert.equal(firstFinding.level, "error")
    assert.equal(firstFinding.code, "malformed-frontier")
    assert.equal(firstFinding.path, "frontier")
  }
  const projection = projectUnresolvedQuestions(null)
  if (projection.ok) {
    assert.fail("expected null projection to fail")
  } else {
    assert.equal(projection.open_questions, null)
    const firstFinding = projection.findings[0]
    assert.ok(firstFinding)
    assert.equal(firstFinding.code, "malformed-frontier")
  }
  assert.throws(
    () => applyFrontierToReadiness({}, frontierInput),
    /applyFrontierToReadiness requires a versioned readiness report/,
  )
  const invalidFrontier = { ...frontierInput, persistence: { consequential_unresolved: false } }
  assert.throws(
    () => applyFrontierToReadiness(readinessInput, invalidFrontier),
    /applyFrontierToReadiness requires a valid decision frontier/,
  )
})
