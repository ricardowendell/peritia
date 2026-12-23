// review-contracts.test.ts — strict TypeScript compile/runtime checks for the
// SPEC-0229 ReviewPacket, ReviewFindings and ReviewVerdict artifact types
// exported by review-gate.ts.
//
// Model-free and pure: representative typed artifacts are constructed with
// satisfies and validated through the existing owner validators. Type-level
// assertions pin the exact required/optional key sets and enum unions against
// the runtime constants. No cast, runtime schema dependency or behavior change
// is involved; schema-literal assertions stay in the parity test.

import { test } from "node:test"
import assert from "node:assert/strict"
import {
  COVERAGE_STATUSES,
  SCHEMA_VERSION,
  SEVERITIES,
  VERDICT_STATES,
  findingsDigest,
  packetDigest,
  validateFindings,
  validatePacket,
  validateVerdict,
} from "./review-gate.ts"
import type {
  ReviewCheck,
  ReviewCriteriaCoverage,
  ReviewCriterion,
  ReviewDiff,
  ReviewEmbeddedEvidence,
  ReviewException,
  ReviewFinding,
  ReviewFindings,
  ReviewPacket,
  ReviewSpec,
  ReviewSubject,
  ReviewVerdict,
} from "./review-gate.ts"
import { EVIDENCE_BASES } from "./contract.ts"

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

// --- artifact schema_version, enums and key sets ---------------------------

type PacketSchemaVersion = Expect<Equal<ReviewPacket["schema_version"], typeof SCHEMA_VERSION>>
type FindingsSchemaVersion = Expect<Equal<ReviewFindings["schema_version"], typeof SCHEMA_VERSION>>
type VerdictSchemaVersion = Expect<Equal<ReviewVerdict["schema_version"], typeof SCHEMA_VERSION>>

type FindingSeverity = Expect<
  Equal<ReviewFinding["severity"], (typeof SEVERITIES)[number]>
>
type CoverageStatus = Expect<
  Equal<ReviewCriteriaCoverage["status"], (typeof COVERAGE_STATUSES)[number]>
>
type VerdictSemantic = Expect<
  Equal<ReviewVerdict["semantic"], (typeof VERDICT_STATES)[number]>
>
type AcceptedBasis = Expect<
  Equal<NonNullable<ReviewCheck["accepted_bases"]>[number], (typeof EVIDENCE_BASES)[number]>
>

type PacketKeys = Expect<
  Equal<
    keyof ReviewPacket,
    | "schema_version"
    | "id"
    | "created_at"
    | "subject"
    | "spec"
    | "policy_digest"
    | "diff"
    | "checks"
    | "evidence"
    | "exceptions"
  >
>
type PacketRequiredKeys = Expect<Equal<RequiredKeys<ReviewPacket>, keyof ReviewPacket>>
type PacketOptionalKeys = Expect<Equal<OptionalKeys<ReviewPacket>, never>>

type FindingsKeys = Expect<
  Equal<
    keyof ReviewFindings,
    "schema_version" | "packet_digest" | "findings" | "criteria_coverage" | "findings_digest"
  >
>
type FindingsRequiredKeys = Expect<Equal<RequiredKeys<ReviewFindings>, keyof ReviewFindings>>
type FindingsOptionalKeys = Expect<Equal<OptionalKeys<ReviewFindings>, never>>

type VerdictKeys = Expect<
  Equal<
    keyof ReviewVerdict,
    "schema_version" | "packet_digest" | "findings_digest" | "semantic" | "rationale"
  >
>
type VerdictRequiredKeys = Expect<
  Equal<
    RequiredKeys<ReviewVerdict>,
    "schema_version" | "packet_digest" | "findings_digest" | "semantic"
  >
>
type VerdictOptionalKeys = Expect<Equal<OptionalKeys<ReviewVerdict>, "rationale">>

type SubjectRequiredKeys = Expect<Equal<RequiredKeys<ReviewSubject>, keyof ReviewSubject>>
type SubjectOptionalKeys = Expect<Equal<OptionalKeys<ReviewSubject>, never>>
type CriterionRequiredKeys = Expect<Equal<RequiredKeys<ReviewCriterion>, keyof ReviewCriterion>>
type CriterionOptionalKeys = Expect<Equal<OptionalKeys<ReviewCriterion>, never>>
type SpecRequiredKeys = Expect<Equal<RequiredKeys<ReviewSpec>, keyof ReviewSpec>>
type SpecOptionalKeys = Expect<Equal<OptionalKeys<ReviewSpec>, never>>
type DiffRequiredKeys = Expect<Equal<RequiredKeys<ReviewDiff>, keyof ReviewDiff>>
type DiffOptionalKeys = Expect<Equal<OptionalKeys<ReviewDiff>, never>>

type CheckRequiredKeys = Expect<Equal<RequiredKeys<ReviewCheck>, "id" | "required">>
type CheckOptionalKeys = Expect<Equal<OptionalKeys<ReviewCheck>, "approval" | "accepted_bases">>
type ExceptionRequiredKeys = Expect<
  Equal<
    RequiredKeys<ReviewException>,
    | "predicate"
    | "subject_digest"
    | "spec_digest"
    | "scope"
    | "reason"
    | "authorized_by"
  >
>
type ExceptionOptionalKeys = Expect<Equal<OptionalKeys<ReviewException>, "expires_at">>
type FindingRequiredKeys = Expect<
  Equal<
    RequiredKeys<ReviewFinding>,
    "id" | "severity" | "file" | "line" | "evidence_refs" | "expected" | "observed" | "action"
  >
>
type FindingOptionalKeys = Expect<
  Equal<OptionalKeys<ReviewFinding>, "criterion_refs" | "rule_ref">
>
type CoverageRequiredKeys = Expect<Equal<RequiredKeys<ReviewCriteriaCoverage>, "id" | "status">>
type CoverageOptionalKeys = Expect<
  Equal<OptionalKeys<ReviewCriteriaCoverage>, "finding_ids" | "evidence_refs">
>

const DIGEST_ONE = `sha256:${"1".repeat(64)}`
const DIGEST_TWO = `sha256:${"2".repeat(64)}`
const DIGEST_THREE = `sha256:${"3".repeat(64)}`
const DIGEST_FOUR = `sha256:${"4".repeat(64)}`
const DIGEST_SIX = `sha256:${"6".repeat(64)}`

const subject = {
  base: "b6bf02c",
  head: "c4a7617",
  working_tree_digest: DIGEST_ONE,
  reviewed_subject_digest: DIGEST_TWO,
} satisfies ReviewSubject

const criterion = {
  id: "AC-1",
  text_digest: DIGEST_FOUR,
} satisfies ReviewCriterion

const spec = {
  id: "SPEC-0229",
  digest: DIGEST_THREE,
  scope: ["src/"],
  criteria: [criterion],
} satisfies ReviewSpec

const diff = {
  files: ["src/example.ts"],
} satisfies ReviewDiff

const check = {
  id: "lint",
  required: true,
  approval: true,
  accepted_bases: ["execution", "replay"],
} satisfies ReviewCheck

const exception = {
  predicate: "lint",
  subject_digest: DIGEST_TWO,
  spec_digest: DIGEST_THREE,
  scope: ["src/"],
  reason: "documented waiver",
  authorized_by: "human",
  expires_at: null,
} satisfies ReviewException

const embeddedEvidence = {
  id: "receipt-contracts-001",
  results: [{ id: "lint", result: "pass" }],
} satisfies ReviewEmbeddedEvidence

const packet = {
  schema_version: SCHEMA_VERSION,
  id: "review-contracts-001",
  created_at: "2026-12-23T00:00:00.000Z",
  subject,
  spec,
  policy_digest: DIGEST_SIX,
  diff,
  checks: [check],
  evidence: [embeddedEvidence],
  exceptions: [exception],
} satisfies ReviewPacket

const finding = {
  id: "F-1",
  severity: "should-fix",
  criterion_refs: ["AC-1"],
  rule_ref: "rule-example",
  file: "src/example.ts",
  line: 1,
  evidence_refs: ["lint"],
  expected: "lint passes",
  observed: "lint failed",
  action: "fix lint",
} satisfies ReviewFinding

const coverage = {
  id: "AC-1",
  status: "satisfied",
  finding_ids: ["F-1"],
  evidence_refs: ["lint"],
} satisfies ReviewCriteriaCoverage

const findingsBase = {
  schema_version: SCHEMA_VERSION,
  packet_digest: packetDigest(packet),
  findings: [finding],
  criteria_coverage: [coverage],
} satisfies Omit<ReviewFindings, "findings_digest">

function findingsDigestOf(artifact: Omit<ReviewFindings, "findings_digest">): string {
  const digest = findingsDigest(artifact)
  if (digest === null) throw new Error("expected a findings digest")
  return digest
}

const findings = {
  ...findingsBase,
  findings_digest: findingsDigestOf(findingsBase),
} satisfies ReviewFindings

const verdict = {
  schema_version: SCHEMA_VERSION,
  packet_digest: packetDigest(packet),
  findings_digest: findings.findings_digest,
  semantic: "APPROVE",
  rationale: null,
} satisfies ReviewVerdict

test("representative strict typed review artifacts validate through the existing owner", () => {
  const packetResult = validatePacket(packet)
  const findingsResult = validateFindings(findings, { packet })
  const verdictResult = validateVerdict(verdict, { packet, findings })
  assert.equal(packetResult.ok, true, JSON.stringify(packetResult))
  assert.equal(findingsResult.ok, true, JSON.stringify(findingsResult))
  assert.equal(verdictResult.ok, true, JSON.stringify(verdictResult))
  assert.deepEqual(packetResult.errors, [])
  assert.deepEqual(findingsResult.errors, [])
  assert.deepEqual(verdictResult.errors, [])
  assert.equal(verdict.packet_digest, findings.packet_digest)
  assert.equal(verdict.findings_digest, findings.findings_digest)
})

test("optional artifact fields remain type-correct when omitted", () => {
  const minimalCheck = { id: "unit-tests", required: false } satisfies ReviewCheck
  const minimalException = {
    predicate: "unit-tests",
    subject_digest: DIGEST_TWO,
    spec_digest: DIGEST_THREE,
    scope: ["src/"],
    reason: "documented",
    authorized_by: "human",
  } satisfies ReviewException
  const minimalFinding = {
    id: "F-2",
    severity: "nit",
    rule_ref: "rule-only",
    file: "src/example.ts",
    line: 2,
    evidence_refs: ["unit-tests"],
    expected: "expected",
    observed: "observed",
    action: "act",
  } satisfies ReviewFinding
  const minimalCoverage = {
    id: "AC-2",
    status: "unknown",
  } satisfies ReviewCriteriaCoverage
  const minimalVerdict = {
    schema_version: SCHEMA_VERSION,
    packet_digest: packetDigest(packet),
    findings_digest: findingsDigestOf(findingsBase),
    semantic: "withheld",
  } satisfies ReviewVerdict

  assert.equal(minimalCheck.required, false)
  assert.equal(minimalException.scope.length, 1)
  assert.equal(minimalFinding.rule_ref, "rule-only")
  assert.equal(minimalCoverage.status, "unknown")
  assert.equal(minimalVerdict.semantic, "withheld")
})
