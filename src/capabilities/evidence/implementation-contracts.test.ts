// implementation-contracts.test.ts — strict TypeScript compile/runtime checks
// for the ImplementationContract and ImplementationReceipt artifact types
// exported by the strict TypeScript owners (SPEC-0230).
//
// Model-free and pure: representative typed artifacts are constructed with
// satisfies, the typed contract projection is exercised through its owner and
// validated receipts pass through projectImplementationReceipt. Type-level
// assertions pin exact required/optional key sets and enum unions against the
// runtime constants. Runtime-tolerated extra keys in open nested receipt
// objects are not expressed in the authored structural types. No cast, runtime
// schema dependency or behavior change is involved.

import { test } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import * as contractOwner from "./implementation-contract.ts"
import type {
  ImplementationContract,
  ImplementationContractConstraintItem,
  ImplementationContractCriterion,
  ImplementationContractException,
  ImplementationContractItem,
  ImplementationContractObligation,
  ImplementationContractPathItem,
  ImplementationContractPrompt,
  ImplementationContractReasons,
  ImplementationContractSource,
  ImplementationContractSpec,
  ImplementationExceptionKind,
  ImplementationFinding,
  ImplementationModality,
  ImplementationReasonSection,
} from "./implementation-contract.ts"
import * as receiptOwner from "./implementation-receipt.ts"
import type {
  ImplementationReceipt,
  ImplementationReceiptChronology,
  ImplementationReceiptContract,
  ImplementationReceiptCriterion,
  ImplementationReceiptEmbeddedEvidence,
  ImplementationReceiptException,
  ImplementationReceiptObligation,
  ImplementationReceiptProducer,
  ImplementationReceiptPrompt,
  ImplementationReceiptReadDependency,
  ImplementationReceiptSpec,
  ImplementationReceiptSubject,
} from "./implementation-receipt.ts"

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

// --- contract artifact keys, enums and types -------------------------------

type ContractKeys = Expect<
  Equal<
    keyof ImplementationContract,
    | "schema_version"
    | "producer"
    | "spec"
    | "prompt"
    | "reasons"
    | "items"
    | "obligations"
    | "criteria"
    | "read_dependencies"
    | "write_targets"
    | "exceptions"
    | "semantic_equivalence"
    | "contract_sha"
  >
>
type ContractRequiredKeys = Expect<Equal<RequiredKeys<ImplementationContract>, keyof ImplementationContract>>
type ContractOptionalKeys = Expect<Equal<OptionalKeys<ImplementationContract>, never>>
type ContractSchemaVersion = Expect<
  Equal<ImplementationContract["schema_version"], typeof contractOwner.SCHEMA_VERSION>
>
type ContractProducer = Expect<
  Equal<
    ImplementationContract["producer"],
    { name: "implementation-contract"; version: "1.0.0" }
  >
>
type ContractSemanticEquivalence = Expect<Equal<ImplementationContract["semantic_equivalence"], "unknown">>

type SpecKeys = Expect<Equal<keyof ImplementationContractSpec, "id" | "path" | "digest">>
type SpecRequiredKeys = Expect<Equal<RequiredKeys<ImplementationContractSpec>, keyof ImplementationContractSpec>>
type SpecIdType = Expect<Equal<ImplementationContractSpec["id"], string | null>>
type PromptKeys = Expect<Equal<keyof ImplementationContractPrompt, "path" | "body_digest">>
type PromptRequiredKeys = Expect<
  Equal<RequiredKeys<ImplementationContractPrompt>, keyof ImplementationContractPrompt>
>
type ReasonsKeys = Expect<Equal<keyof ImplementationContractReasons, "sections">>
type ReasonsRequiredKeys = Expect<
  Equal<RequiredKeys<ImplementationContractReasons>, keyof ImplementationContractReasons>
>
type ReasonsSectionsType = Expect<Equal<ImplementationContractReasons["sections"], string[]>>

type ModalityUnion = Expect<
  Equal<ImplementationModality, (typeof contractOwner.MODALITIES)[number]>
>
type ExceptionKindUnion = Expect<
  Equal<ImplementationExceptionKind, (typeof contractOwner.EXCEPTIONS)[number]>
>
type ReasonSectionUnion = Expect<
  Equal<ImplementationReasonSection, (typeof contractOwner.REASONS_SECTIONS)[number]>
>
type PathItemKeys = Expect<
  Equal<
    keyof ImplementationContractPathItem,
    "section" | "line" | "type" | "direction" | "path" | "origin" | "text"
  >
>
type PathItemRequiredKeys = Expect<
  Equal<RequiredKeys<ImplementationContractPathItem>, keyof ImplementationContractPathItem>
>
type PathItemType = Expect<Equal<ImplementationContractPathItem["type"], "path">>
type PathItemDirection = Expect<Equal<ImplementationContractPathItem["direction"], "read" | "write">>
type PathItemOrigin = Expect<Equal<ImplementationContractPathItem["origin"], string | null>>
type ConstraintItemKeys = Expect<
  Equal<
    keyof ImplementationContractConstraintItem,
    | "section"
    | "line"
    | "type"
    | "classification"
    | "text"
    | "origin"
    | "modality"
    | "obligations"
    | "criteria"
  >
>
type ConstraintItemRequiredKeys = Expect<
  Equal<RequiredKeys<ImplementationContractConstraintItem>, keyof ImplementationContractConstraintItem>
>
type ConstraintItemType = Expect<Equal<ImplementationContractConstraintItem["type"], "constraint">>
type ConstraintClassification = Expect<
  Equal<ImplementationContractConstraintItem["classification"], "required" | "suggested" | null>
>
type ConstraintModality = Expect<
  Equal<ImplementationContractConstraintItem["modality"], ImplementationModality | null>
>
type ItemUnion = Expect<
  Equal<ImplementationContractItem, ImplementationContractPathItem | ImplementationContractConstraintItem>
>

type SourceKeys = Expect<Equal<keyof ImplementationContractSource, "path" | "section" | "line">>
type SourceRequiredKeys = Expect<
  Equal<RequiredKeys<ImplementationContractSource>, keyof ImplementationContractSource>
>
type ObligationKeys = Expect<Equal<keyof ImplementationContractObligation, "id" | "modality" | "source">>
type ObligationRequiredKeys = Expect<
  Equal<RequiredKeys<ImplementationContractObligation>, keyof ImplementationContractObligation>
>
type CriterionKeys = Expect<
  Equal<keyof ImplementationContractCriterion, "id" | "text_digest">
>
type CriterionRequiredKeys = Expect<
  Equal<RequiredKeys<ImplementationContractCriterion>, keyof ImplementationContractCriterion>
>
type ExceptionKeys = Expect<
  Equal<
    keyof ImplementationContractException,
    "kind" | "authority" | "approved_by" | "reason"
  >
>
type ExceptionRequiredKeys = Expect<
  Equal<RequiredKeys<ImplementationContractException>, keyof ImplementationContractException>
>
type ExceptionAuthority = Expect<Equal<ImplementationContractException["authority"], "human">>
type ExceptionKind = Expect<
  Equal<ImplementationContractException["kind"], ImplementationExceptionKind>
>
type FindingKeys = Expect<Equal<keyof ImplementationFinding, "level" | "code" | "path" | "message">>
type FindingLevelType = Expect<Equal<ImplementationFinding["level"], "error" | "info">>

// --- receipt artifact keys, enums and types --------------------------------

// Runtime-tolerated extra keys in open nested receipt objects stay outside the
// authored structural key sets asserted below.
type ReceiptKeys = Expect<
  Equal<
    keyof ImplementationReceipt,
    | "schema_version"
    | "producer"
    | "id"
    | "created_at"
    | "spec"
    | "prompt"
    | "contract"
    | "subject"
    | "changed_files"
    | "read_dependencies"
    | "criteria"
    | "obligations"
    | "exceptions"
    | "evidence"
    | "chronology"
  >
>
type ReceiptRequiredKeys = Expect<
  Equal<RequiredKeys<ImplementationReceipt>, Exclude<keyof ImplementationReceipt, "chronology">>
>
type ReceiptOptionalKeys = Expect<Equal<OptionalKeys<ImplementationReceipt>, "chronology">>
type ReceiptSchemaVersion = Expect<
  Equal<ImplementationReceipt["schema_version"], typeof receiptOwner.SCHEMA_VERSION>
>
type ReceiptProducerKeys = Expect<
  Equal<keyof ImplementationReceiptProducer, "name" | "version">
>
type ReceiptProducerRequiredKeys = Expect<
  Equal<RequiredKeys<ImplementationReceiptProducer>, keyof ImplementationReceiptProducer>
>
type ReceiptProducerName = Expect<Equal<ImplementationReceiptProducer["name"], "implementation-receipt">>
type ReceiptProducerVersion = Expect<Equal<ImplementationReceiptProducer["version"], "1.0.0">>
type ReceiptSpecKeys = Expect<
  Equal<keyof ImplementationReceiptSpec, "id" | "digest">
>
type ReceiptSpecRequiredKeys = Expect<
  Equal<RequiredKeys<ImplementationReceiptSpec>, keyof ImplementationReceiptSpec>
>
type ReceiptPromptKeys = Expect<
  Equal<keyof ImplementationReceiptPrompt, "path" | "body_digest">
>
type ReceiptPromptRequiredKeys = Expect<
  Equal<RequiredKeys<ImplementationReceiptPrompt>, keyof ImplementationReceiptPrompt>
>
type ReceiptContractKeys = Expect<Equal<keyof ImplementationReceiptContract, "digest">>
type ReceiptContractRequiredKeys = Expect<
  Equal<RequiredKeys<ImplementationReceiptContract>, keyof ImplementationReceiptContract>
>
type ReceiptSubjectKeys = Expect<
  Equal<keyof ImplementationReceiptSubject, "base" | "tree">
>
type ReceiptSubjectRequiredKeys = Expect<
  Equal<RequiredKeys<ImplementationReceiptSubject>, keyof ImplementationReceiptSubject>
>
type ReceiptSubjectBase = Expect<Equal<ImplementationReceiptSubject["base"], string | null>>
type ReceiptReadDependencyKeys = Expect<
  Equal<keyof ImplementationReceiptReadDependency, "path" | "digest">
>
type ReceiptReadDependencyRequiredKeys = Expect<
  Equal<RequiredKeys<ImplementationReceiptReadDependency>, keyof ImplementationReceiptReadDependency>
>
type ReceiptCriterionKeys = Expect<
  Equal<keyof ImplementationReceiptCriterion, "id" | "status" | "evidence_refs">
>
type ReceiptCriterionRequiredKeys = Expect<
  Equal<RequiredKeys<ImplementationReceiptCriterion>, keyof ImplementationReceiptCriterion>
>
type ReceiptCriterionStatus = Expect<
  Equal<
    ImplementationReceiptCriterion["status"],
    (typeof receiptOwner.CRITERION_STATUSES)[number]
  >
>
type ReceiptObligationKeys = Expect<
  Equal<
    keyof ImplementationReceiptObligation,
    "id" | "disposition" | "evidence_refs" | "reason"
  >
>
type ReceiptObligationRequiredKeys = Expect<
  Equal<
    RequiredKeys<ImplementationReceiptObligation>,
    "id" | "disposition" | "evidence_refs"
  >
>
type ReceiptObligationOptionalKeys = Expect<
  Equal<OptionalKeys<ImplementationReceiptObligation>, "reason">
>
type ReceiptObligationDisposition = Expect<
  Equal<
    ImplementationReceiptObligation["disposition"],
    (typeof receiptOwner.OBLIGATION_DISPOSITIONS)[number]
  >
>
type ReceiptObligationReason = Expect<Equal<ImplementationReceiptObligation["reason"], unknown>>
type ReceiptExceptionKeys = Expect<
  Equal<
    keyof ImplementationReceiptException,
    "kind" | "authority" | "approved_by" | "reason" | "scope" | "covers"
  >
>
type ReceiptExceptionRequiredKeys = Expect<
  Equal<
    RequiredKeys<ImplementationReceiptException>,
    "kind" | "authority" | "approved_by" | "reason"
  >
>
type ReceiptExceptionOptionalKeys = Expect<
  Equal<OptionalKeys<ImplementationReceiptException>, "scope" | "covers">
>
type ReceiptExceptionKind = Expect<
  Equal<ImplementationReceiptException["kind"], (typeof receiptOwner.EXCEPTION_KINDS)[number]>
>
type ReceiptExceptionAuthority = Expect<Equal<ImplementationReceiptException["authority"], "human">>
type ReceiptEmbeddedEvidence = Expect<
  Equal<ImplementationReceiptEmbeddedEvidence, Record<string, unknown>>
>
type ReceiptChronologyKeys = Expect<
  Equal<keyof ImplementationReceiptChronology, "test_first" | "red_before_implementation">
>
type ReceiptChronologyOptionalKeys = Expect<
  Equal<
    OptionalKeys<ImplementationReceiptChronology>,
    "test_first" | "red_before_implementation"
  >
>
type ReceiptChronologyField = Expect<
  Equal<ImplementationReceiptChronology["test_first"], boolean | undefined>
>

const DIGEST_ONE = `sha256:${"1".repeat(64)}`
const DIGEST_TWO = `sha256:${"2".repeat(64)}`
const DIGEST_THREE = `sha256:${"3".repeat(64)}`
const DIGEST_FOUR = `sha256:${"4".repeat(64)}`
const SHA_ONE = "a".repeat(64)
const SHA_TWO = "b".repeat(64)

const sha256 = (text: string): string =>
  createHash("sha256").update(text, "utf8").digest("hex")

const pathItem = {
  section: "Structure",
  line: 12,
  type: "path",
  direction: "write",
  path: "src/demo.mjs",
  origin: "SPEC-9300 files",
  text: "[write] `src/demo.mjs` (source: SPEC-9300 files)",
} satisfies ImplementationContractPathItem

const constraintItem = {
  section: "Requirements",
  line: 4,
  type: "constraint",
  classification: "required",
  text: "[OB-1] MUST keep output stable (source: SPEC-9300 Scope)",
  origin: "SPEC-9300 Scope",
  modality: "MUST",
  obligations: ["OB-1"],
  criteria: [],
} satisfies ImplementationContractConstraintItem

const typedContract = {
  schema_version: contractOwner.SCHEMA_VERSION,
  producer: { ...contractOwner.PRODUCER },
  spec: { id: null, path: "", digest: DIGEST_ONE },
  prompt: { path: "", body_digest: DIGEST_TWO },
  reasons: { sections: ["Source Spec", ""] },
  items: [pathItem, constraintItem],
  obligations: [
    { id: "OB-1", modality: "MUST", source: { path: "spec", section: "User Outcome", line: 1 } },
  ],
  criteria: [{ id: "AC-1", text_digest: DIGEST_THREE }],
  read_dependencies: [],
  write_targets: ["src/demo.mjs"],
  exceptions: [
    {
      kind: "documentation_only",
      authority: "human",
      approved_by: "maintainer",
      reason: "docs only",
    },
  ],
  semantic_equivalence: "unknown",
  contract_sha: SHA_ONE,
} satisfies ImplementationContract

const specText = [
  "---",
  "id: SPEC-9300",
  "status: ready",
  "files:",
  "  - src/demo.mjs",
  "---",
  "# SPEC-9300: Demo",
  "",
  "## User Outcome",
  "Output stays stable for callers.",
  "",
  "## Scope",
  "- The feature MUST keep output stable.",
  "",
  "## Acceptance Criteria",
  "1. Output is stable.",
  "",
].join("\n")

const specDigest = `sha256:${sha256(specText)}`

function promptTextFor(contractSha: string): string {
  return [
    "---",
    "spec: SPEC-9300",
    `spec_sha: ${specDigest}`,
    `contract_sha: ${contractSha}`,
    "---",
    "# Implementation Prompt: SPEC-9300 Demo",
    "",
    "## Source Spec",
    "- docs/specs/SPEC-9300-demo.md",
    "",
    "## Requirements",
    "- [required] [OB-1] MUST keep output stable (source: SPEC-9300 Scope)",
    "",
    "## Entities",
    "- [suggested] Demo context (source: SPEC-9300 Scope)",
    "",
    "## Approach",
    "- [suggested] Keep the change small (source: SPEC-9300 Approach)",
    "",
    "## Structure",
    "- [write] `src/demo.mjs` (source: SPEC-9300 files)",
    "- [read] `src/shared.mjs` (source: SPEC-9300 shared)",
    "",
    "## Operations",
    "- [required] Add a failing test first (source: SPEC-9300 Flow)",
    "",
    "## Norms",
    "- [suggested] Follow existing style (source: SPEC-9300 Norms)",
    "",
    "## Safeguards",
    "- [required] Keep reads inside the root (source: SPEC-9300 Non-Goals)",
    "",
    "## Verification",
    "- [required] [AC-1] Verify stable output (source: SPEC-9300 AC-1)",
    "",
  ].join("\n")
}

const receiptSubject = {
  base: DIGEST_ONE,
  tree: DIGEST_TWO,
} satisfies ImplementationReceiptSubject

const receiptException = {
  kind: "documentation_only",
  authority: "human",
  approved_by: "maintainer",
  reason: "docs only",
  scope: [],
  covers: [],
} satisfies ImplementationReceiptException

const receiptSpecText = "---\nid: SPEC-9300\n---\n# SPEC-9300\n"
const receiptPromptText = "Prompt body for receipt projection.\n"
const receiptSpecDigest = `sha256:${sha256(receiptSpecText)}`
const receiptPromptDigest = `sha256:${sha256(receiptPromptText)}`
const receiptPromptPath = "docs/prompts/SPEC-9300-demo.prompt.md"

const typedReceipt = {
  schema_version: receiptOwner.SCHEMA_VERSION,
  producer: { ...receiptOwner.PRODUCER },
  id: "receipt-9300",
  created_at: "2026-12-23T00:00:00Z",
  spec: { id: "SPEC-9300", digest: receiptSpecDigest },
  prompt: { path: receiptPromptPath, body_digest: receiptPromptDigest },
  contract: { digest: SHA_TWO },
  subject: receiptSubject,
  changed_files: ["docs/note.md"],
  read_dependencies: [],
  criteria: [],
  obligations: [],
  exceptions: [receiptException],
  evidence: [],
  chronology: null,
} satisfies ImplementationReceipt

const receiptContext = {
  specText: receiptSpecText,
  promptText: receiptPromptText,
  contract: {
    spec: { id: "SPEC-9300", path: "docs/specs/SPEC-9300-demo.md", digest: receiptSpecDigest },
    prompt: { path: receiptPromptPath, body_digest: receiptPromptDigest },
    contract_sha: SHA_TWO,
    criteria: [],
    obligations: [],
    write_targets: ["docs/note.md"],
    read_dependencies: [],
  },
  subject: receiptSubject,
  changedFiles: ["docs/note.md"],
  readSnapshot: {},
  runs: [],
  trustedProducers: [],
}

test("typed contract artifacts project and render through the strict owner", () => {
  const first = contractOwner.projectImplementationContract({
    specText,
    specPath: "docs/specs/SPEC-9300-demo.md",
    promptText: promptTextFor("0".repeat(64)),
    promptPath: "docs/prompts/SPEC-9300-demo.prompt.md",
    snapshot: { files: ["src/shared.mjs"] },
  })
  const projected = contractOwner.projectImplementationContract({
    specText,
    specPath: "docs/specs/SPEC-9300-demo.md",
    promptText: promptTextFor(first.contract.contract_sha),
    promptPath: "docs/prompts/SPEC-9300-demo.prompt.md",
    snapshot: { files: ["src/shared.mjs"] },
  })
  const projectedContract: ImplementationContract = projected.contract
  assert.equal(projected.ok, true, JSON.stringify(projected.findings))
  assert.deepEqual(projected.findings, [])
  assert.equal(projectedContract.spec.id, "SPEC-9300")
  assert.equal(projectedContract.schema_version, contractOwner.SCHEMA_VERSION)
  assert.equal(projectedContract.semantic_equivalence, "unknown")
  assert.match(projectedContract.contract_sha, /^[a-f0-9]{64}$/)
  assert.equal(
    contractOwner.validateImplementationPrompt,
    contractOwner.projectImplementationContract,
  )

  const rendered = contractOwner.renderImplementationContract(projected)
  assert.match(rendered, /^ImplementationContract SPEC-9300 — OK\n/)
  assert.match(rendered, /semantic_equivalence: unknown/)
  assert.match(rendered, /no findings/)
  assert.equal(rendered, contractOwner.renderImplementationContract(projected))
  assert.equal(typedContract.spec.id, null)
  assert.deepEqual(typedContract.reasons.sections, ["Source Spec", ""])
  assert.equal(typedContract.items.length, 2)
})

test("typed receipt artifact validates through the strict owner", () => {
  assert.equal(
    receiptOwner.validateImplementationReceipt,
    receiptOwner.projectImplementationReceipt,
  )
  const result = receiptOwner.projectImplementationReceipt({
    receipt: typedReceipt,
    context: receiptContext,
  })
  assert.equal(result.ok, true, JSON.stringify(result.findings))
  assert.deepEqual(result.findings, [])
  if (result.receipt === null) throw new Error("expected projected canonical receipt")
  assert.equal(result.receipt.schema_version, receiptOwner.SCHEMA_VERSION)
  assert.equal(result.receipt.quality_claim, "not_claimed")
  assert.equal(result.receipt.semantic_equivalence, "unknown")
  assert.deepEqual(result.receipt.changed_files, ["docs/note.md"])
  assert.deepEqual(result.receipt.subject, receiptSubject)
})
