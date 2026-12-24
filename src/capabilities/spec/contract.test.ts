// contract.test.ts — strict TypeScript type and runtime checks for the
// exported SpecContract/readiness domain declarations (SPEC-0237).
//
// Model-free and pure: type-level assertions pin the exported type-only
// declarations against the typed owner's runtime constants and shapes, and
// typed `satisfies` samples plus runtime smoke checks exercise the 11 existing
// runtime exports. Type-only exports add no runtime value, signature, output,
// digest or behavior; wrapper parity stays in scripts/lib/spec-contract-typed.test.mjs
// (this test deliberately avoids a static .mjs import under no allowJs).

import test from "node:test"
import assert from "node:assert/strict"
import * as contractOwner from "./contract.ts"
import type {
  AcceptedRisk,
  Criterion,
  Finding,
  FindingLevel,
  Modality,
  Obligation,
  Question,
  ReadinessStatus,
  SpecContract,
  SpecReadinessReport,
} from "./contract.ts"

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

// --- exported type declarations -------------------------------------------

type ModalityUnion = Expect<Equal<Modality, (typeof contractOwner.MODALITIES)[number]>>
type FindingLevelUnion = Expect<Equal<FindingLevel, "blocked" | "incomplete" | "info">>
type ReadinessStatusUnion = Expect<Equal<ReadinessStatus, "ready" | "incomplete" | "blocked">>

type CriterionKeys = Expect<Equal<keyof Criterion, "id" | "text" | "text_digest" | "source">>
type CriterionRequiredKeys = Expect<Equal<RequiredKeys<Criterion>, keyof Criterion>>
type CriterionSourceKeys = Expect<Equal<keyof Criterion["source"], "line">>
type CriterionRequiredSourceKeys = Expect<
  Equal<RequiredKeys<Criterion["source"]>, keyof Criterion["source"]>
>

type ObligationKeys = Expect<
  Equal<
    keyof Obligation,
    | "id"
    | "modality"
    | "quote"
    | "text_digest"
    | "source"
    | "authority"
    | "applicability"
    | "verification"
  >
>
type ObligationRequiredKeys = Expect<Equal<RequiredKeys<Obligation>, keyof Obligation>>
type ObligationModality = Expect<Equal<Obligation["modality"], Modality>>
type ObligationSourceKeys = Expect<
  Equal<keyof Obligation["source"], "path" | "section" | "line">
>
type ObligationAuthorityKind = Expect<Equal<Obligation["authority"]["kind"], "spec">>
type ObligationAuthorityStatus = Expect<Equal<Obligation["authority"]["status"], string>>
type ObligationApplicabilityCondition = Expect<
  Equal<Obligation["applicability"]["condition"], string | null>
>
type ObligationVerificationCriteria = Expect<
  Equal<Obligation["verification"]["criteria"], string[]>
>

type QuestionKeys = Expect<
  Equal<keyof Question, "id" | "text" | "blocking" | "depends_on" | "source">
>
type QuestionRequiredKeys = Expect<Equal<RequiredKeys<Question>, keyof Question>>
type QuestionDependsOn = Expect<Equal<Question["depends_on"], string[]>>
type QuestionBlocking = Expect<Equal<Question["blocking"], boolean>>

type AcceptedRiskKeys = Expect<
  Equal<keyof AcceptedRisk, "id" | "statement" | "owner" | "scope" | "source">
>
type AcceptedRiskRequiredKeys = Expect<Equal<RequiredKeys<AcceptedRisk>, keyof AcceptedRisk>>
type AcceptedRiskOwner = Expect<Equal<AcceptedRisk["owner"], string | null>>
type AcceptedRiskScope = Expect<Equal<AcceptedRisk["scope"], string | null>>

type ContractKeys = Expect<
  Equal<
    keyof SpecContract,
    | "schema_version"
    | "producer"
    | "spec"
    | "profile"
    | "outcome"
    | "scope"
    | "non_goals"
    | "data"
    | "criteria"
    | "obligations"
    | "questions"
    | "accepted_risks"
    | "dependencies"
    | "source_docs"
    | "related_decisions"
  >
>
type ContractRequiredKeys = Expect<Equal<RequiredKeys<SpecContract>, keyof SpecContract>>
type ContractSchemaVersion = Expect<Equal<SpecContract["schema_version"], string>>
type ContractProducer = Expect<
  Equal<SpecContract["producer"], { name: string; version: string }>
>
type ContractSpec = Expect<
  Equal<
    SpecContract["spec"],
    {
      id: string | null
      title: string | null
      status: string | null
      path: string
      digest: string
    }
  >
>
type ContractProfile = Expect<
  Equal<SpecContract["profile"], { name: string; declared: boolean }>
>
type ContractOutcome = Expect<
  Equal<SpecContract["outcome"], { present: boolean; section: string | null; text: string }>
>
type ContractScope = Expect<Equal<SpecContract["scope"], { present: boolean; text: string }>>
type ContractNonGoals = Expect<
  Equal<SpecContract["non_goals"], { present: boolean; text: string }>
>
type ContractData = Expect<Equal<SpecContract["data"], { present: boolean; text: string }>>
type ContractDependencies = Expect<
  Equal<SpecContract["dependencies"], { depends_on: string[]; blocks: string[] }>
>

type FindingKeys = Expect<Equal<keyof Finding, "level" | "code" | "message" | "ref">>
type FindingRequiredKeys = Expect<
  Equal<RequiredKeys<Finding>, "level" | "code" | "message">
>
type FindingOptionalKeys = Expect<Equal<OptionalKeys<Finding>, "ref">>
type FindingLevelField = Expect<Equal<Finding["level"], FindingLevel>>
type FindingRef = Expect<Equal<Finding["ref"], unknown>>

type ReadinessKeys = Expect<
  Equal<
    keyof SpecReadinessReport,
    | "schema_version"
    | "producer"
    | "contract_digest"
    | "spec"
    | "profile"
    | "status"
    | "findings"
    | "blocking_questions"
    | "open_questions"
    | "accepted_risks"
    | "authorization"
  >
>
type ReadinessRequiredKeys = Expect<
  Equal<RequiredKeys<SpecReadinessReport>, keyof SpecReadinessReport>
>
type ReadinessSchemaVersion = Expect<Equal<SpecReadinessReport["schema_version"], string>>
type ReadinessSpec = Expect<
  Equal<
    SpecReadinessReport["spec"],
    { id: unknown; status: unknown; digest: unknown; path: unknown }
  >
>
type ReadinessProfile = Expect<Equal<SpecReadinessReport["profile"], unknown>>
type ReadinessStatusField = Expect<Equal<SpecReadinessReport["status"], ReadinessStatus>>
type ReadinessFindings = Expect<Equal<SpecReadinessReport["findings"], Finding[]>>
type ReadinessBlockingQuestions = Expect<Equal<SpecReadinessReport["blocking_questions"], unknown[]>>
type ReadinessOpenQuestions = Expect<
  Equal<
    SpecReadinessReport["open_questions"],
    { id: unknown; blocking: unknown; depends_on: unknown[] }[]
  >
>
type ReadinessAcceptedRisks = Expect<
  Equal<
    SpecReadinessReport["accepted_risks"],
    { id: unknown; owner: unknown; scope: unknown }[]
  >
>
type ReadinessAuthorization = Expect<Equal<SpecReadinessReport["authorization"], false>>

// --- typed samples through satisfies --------------------------------------

const criterionSample = {
  id: "AC-1",
  text: "A summary renders the period and item count.",
  text_digest: `sha256:${"1".repeat(64)}`,
  source: { line: 12 },
} satisfies Criterion

const obligationSample = {
  id: "OB-1",
  modality: "MUST",
  quote: "The summary MUST include the period label.",
  text_digest: `sha256:${"2".repeat(64)}`,
  source: { path: "spec", section: "Scope", line: 8 },
  authority: { kind: "spec", status: "draft" },
  applicability: { condition: null, profile: "feature" },
  verification: { criteria: ["AC-1"] },
} satisfies Obligation

const questionSample = {
  id: "Q-1",
  text: "Should the label use the user timezone?",
  blocking: false,
  depends_on: [],
  source: { line: 16 },
} satisfies Question

const riskSample = {
  id: "R-1",
  statement: "Large exports may be slow",
  owner: "@ops",
  scope: "weekly summaries over one year",
  source: { line: 20 },
} satisfies AcceptedRisk

const contractSample = {
  schema_version: contractOwner.SPEC_CONTRACT_SCHEMA_VERSION,
  producer: { ...contractOwner.CONTRACT_PRODUCER },
  spec: {
    id: "SPEC-9301",
    title: "Typed contract smoke",
    status: "draft",
    path: "spec",
    digest: `sha256:${"3".repeat(64)}`,
  },
  profile: { name: "feature", declared: true },
  outcome: { present: true, section: "User Outcome", text: "A teammate can inspect a summary." },
  scope: { present: true, text: "- The summary MUST include the period label." },
  non_goals: { present: false, text: "" },
  data: { present: false, text: "" },
  criteria: [criterionSample],
  obligations: [obligationSample],
  questions: [questionSample],
  accepted_risks: [riskSample],
  dependencies: { depends_on: [], blocks: [] },
  source_docs: [],
  related_decisions: [],
} satisfies SpecContract

const readinessSample = {
  schema_version: contractOwner.READINESS_SCHEMA_VERSION,
  producer: { ...contractOwner.READINESS_PRODUCER },
  contract_digest: `sha256:${"4".repeat(64)}`,
  spec: { id: "SPEC-9301", status: "draft", digest: contractSample.spec.digest, path: "spec" },
  profile: "feature",
  status: "ready",
  findings: [{ level: "info", code: "non-blocking-question", message: "Q-1 is open", ref: "Q-1" }],
  blocking_questions: [],
  open_questions: [{ id: "Q-1", blocking: false, depends_on: [] }],
  accepted_risks: [{ id: "R-1", owner: "@ops", scope: "weekly summaries over one year" }],
  authorization: false,
} satisfies SpecReadinessReport

const specText = [
  "---",
  "id: SPEC-9301",
  "title: Typed contract smoke",
  "status: draft",
  "profile: feature",
  "---",
  "# SPEC-9301: Typed contract smoke",
  "",
  "## User Outcome",
  "A teammate can inspect a summary.",
  "",
  "## Scope",
  "- The summary MUST include the period label.",
  "",
  "## Acceptance Criteria",
  "1. A summary renders the period and item count.",
  "",
  "## Open Questions",
  "- [non-blocking] Should the label use the user timezone?",
  "",
  "## Accepted Risks",
  "- Large exports may be slow; owner: @ops; scope: weekly summaries over one year",
  "",
].join("\n")

// --- runtime smoke and export surface -------------------------------------

test("typed spec contract owner exposes exactly the 11 runtime exports and no type-only values", () => {
  const expectedExports = [
    "CONTRACT_PRODUCER",
    "DEFAULT_PROFILE",
    "MODALITIES",
    "PROFILES",
    "READINESS_PRODUCER",
    "READINESS_SCHEMA_VERSION",
    "SPEC_CONTRACT_SCHEMA_VERSION",
    "evaluateSpecReadiness",
    "projectSpecContract",
    "renderSpecContract",
    "renderSpecReadiness",
  ]
  assert.deepEqual(Object.keys(contractOwner).sort(), expectedExports)
  assert.equal(Object.keys(contractOwner).length, 11)
  for (const name of [
    "Modality",
    "Criterion",
    "Obligation",
    "Question",
    "AcceptedRisk",
    "SpecContract",
    "FindingLevel",
    "Finding",
    "ReadinessStatus",
    "SpecReadinessReport",
  ]) {
    assert.equal(name in contractOwner, false, `${name} is type-only`)
  }
  assert.equal(contractOwner.SPEC_CONTRACT_SCHEMA_VERSION, "1.0.0")
  assert.equal(contractOwner.READINESS_SCHEMA_VERSION, "1.0.0")
  assert.equal(contractOwner.DEFAULT_PROFILE, "standard")
  assert.deepEqual([...contractOwner.PROFILES], [
    "trivial",
    "bug",
    "feature",
    "refactor",
    "spike",
    "data-migration",
  ])
  assert.deepEqual([...contractOwner.MODALITIES], ["MUST NOT", "MUST", "SHOULD NOT", "SHOULD", "MAY"])
  assert.deepEqual({ ...contractOwner.CONTRACT_PRODUCER }, {
    name: "spec-contract",
    version: "1.0.0",
  })
  assert.deepEqual({ ...contractOwner.READINESS_PRODUCER }, {
    name: "spec-readiness",
    version: "1.0.0",
  })
  for (const value of [
    contractOwner.CONTRACT_PRODUCER,
    contractOwner.READINESS_PRODUCER,
    contractOwner.PROFILES,
    contractOwner.MODALITIES,
  ]) {
    assert.ok(Object.isFrozen(value))
  }
})

test("typed samples project, evaluate and render deterministically without mutating input", () => {
  const before = specText.slice()
  const first = contractOwner.projectSpecContract(specText, { path: "spec" })
  const second = contractOwner.projectSpecContract(specText, { path: "spec" })
  assert.deepEqual(first, second)
  assert.equal(specText, before)
  assert.equal(first.schema_version, contractSample.schema_version)
  assert.equal(first.spec.id, "SPEC-9301")
  assert.equal(first.profile.name, "feature")
  assert.deepEqual(first.criteria.map((item) => item.id), ["AC-1"])
  assert.deepEqual(first.obligations.map((item) => item.modality), ["MUST"])
  assert.deepEqual(first.questions.map((item) => item.blocking), [false])
  assert.deepEqual(first.accepted_risks.map((item) => item.owner), ["@ops"])

  const report = contractOwner.evaluateSpecReadiness(first)
  const reportAgain = contractOwner.evaluateSpecReadiness({ ...first })
  assert.deepEqual(report, reportAgain)
  assert.equal(report.status, readinessSample.status)
  assert.equal(report.authorization, false)
  assert.equal(report.schema_version, contractOwner.READINESS_SCHEMA_VERSION)
  assert.match(report.contract_digest, /^sha256:[a-f0-9]{64}$/)
  assert.deepEqual(report.findings, [
    {
      level: "info",
      code: "non-blocking-question",
      message: "Q-1 is open and non-blocking",
      ref: "Q-1",
    },
  ])
  assert.deepEqual(report.blocking_questions, [])
  assert.deepEqual(report.open_questions, [{ id: "Q-1", blocking: false, depends_on: [] }])
  assert.deepEqual(report.accepted_risks, [
    { id: "R-1", owner: "@ops", scope: "weekly summaries over one year" },
  ])

  assert.equal(
    contractOwner.renderSpecContract(first),
    contractOwner.renderSpecContract(second),
  )
  assert.match(contractOwner.renderSpecContract(first), /^SpecContract SPEC-9301 — Typed contract smoke\n/)
  assert.match(contractOwner.renderSpecReadiness(report), /^SpecReadiness SPEC-9301: READY\n/)
  assert.throws(
    () => contractOwner.projectSpecContract(specText.replace("profile: feature", "profile: platform")),
    /spec contract: invalid profile "platform"/,
  )
  assert.throws(
    () => contractOwner.evaluateSpecReadiness({ schema_version: "0.9.0" }),
    /spec readiness requires a versioned spec contract/,
  )
})
