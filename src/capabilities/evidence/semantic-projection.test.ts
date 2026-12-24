// semantic-projection.test.ts — strict TypeScript compile/runtime checks for
// the SPEC-0231 pure semantic projection and conservative affected-input
// closure module. Uses satisfies and type-level assertions only; no optional
// or unchecked type escapes are present in this file.

import { test } from "node:test"
import assert from "node:assert/strict"
import {
  SEMANTIC_APPLICABILITY_STATES,
  SEMANTIC_CLOSURE_SCOPES,
  SEMANTIC_CLOSURE_STATUSES,
  SEMANTIC_CONFLICT_KINDS,
  SEMANTIC_DEPENDENCY_KINDS,
  SEMANTIC_DEPENDENCY_STATES,
  SEMANTIC_OBLIGATION_STATES,
  SEMANTIC_PRESERVATION_STATUSES,
  SEMANTIC_PREDICATE_RESULT_STATES,
  SEMANTIC_PROJECTION_AUTHORIZATION,
  SEMANTIC_PROJECTION_BOUNDARY,
  SEMANTIC_PROJECTION_CONTRACT_VERSION,
  SEMANTIC_PROJECTION_SCHEMA,
  SEMANTIC_REASON_CODES,
  SEMANTIC_RESULT_OUTCOMES,
  SEMANTIC_ROLE_SOURCES,
  SEMANTIC_SUPPORT_KINDS,
  buildSemanticProjection,
} from "./semantic-projection.ts"
import type {
  SemanticClosureScope,
  SemanticClosureStatus,
  SemanticConflictKind,
  SemanticDependencyDeclaration,
  SemanticDependencyKind,
  SemanticObligationState,
  SemanticPreservationStatus,
  SemanticProjection,
  SemanticProjectionOptions,
  SemanticProjectionResult,
  SemanticReasonCode,
  SemanticRoleSource,
  SemanticSupportKind,
} from "./semantic-projection.ts"
import type {
  DetailedBundleFacts,
  DetailedBundlePacket,
  DetailedBundleReceipt,
  DetailedCurrentFacts,
  EvidenceBundleManifest,
  BundleInspectionResult,
} from "./bundle.ts"

const DIGEST_A = `sha256:${"a".repeat(64)}`
const DIGEST_B = `sha256:${"b".repeat(64)}`
const DIGEST_C = `sha256:${"c".repeat(64)}`
const DIGEST_D = `sha256:${"d".repeat(64)}`
const DIGEST_1 = `sha256:${"1".repeat(64)}`
const DIGEST_7 = `sha256:${"7".repeat(64)}`
const AUTHORIZATION_TEXT =
  "none — assessment data only; never approval, current eligibility, an enforced gate allow or consumer authorization"

type Equals<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends <Value>() => Value extends Right ? 1 : 2
    ? true
    : false
type Expect<Value extends true> = Value

type _SchemaLiteral = Expect<Equals<typeof SEMANTIC_PROJECTION_SCHEMA, "peritia/evidence-semantic-projection/1">>
type _ContractVersion = Expect<Equals<typeof SEMANTIC_PROJECTION_CONTRACT_VERSION, "1.0.0">>
type _QueryOnly = Expect<Equals<SemanticProjection["query_only"], true>>
type _EnforceEligible = Expect<Equals<SemanticProjection["enforce_eligible"], false>>
type _ClosureEnforce = Expect<Equals<SemanticProjection["closure"]["enforce_eligible"], false>>
type _ResultShape = Expect<Equals<SemanticProjectionResult["projection"], SemanticProjection>>
type _DependencyKind = Expect<Equals<SemanticDependencyKind, (typeof SEMANTIC_DEPENDENCY_KINDS)[number]>>
type _SupportKind = Expect<Equals<SemanticSupportKind, (typeof SEMANTIC_SUPPORT_KINDS)[number]>>
type _ObligationState = Expect<Equals<SemanticObligationState, (typeof SEMANTIC_OBLIGATION_STATES)[number]>>
type _ReasonCode = Expect<Equals<SemanticReasonCode, (typeof SEMANTIC_REASON_CODES)[number]>>
type _ClosureScope = Expect<Equals<SemanticClosureScope, (typeof SEMANTIC_CLOSURE_SCOPES)[number]>>
type _ClosureStatus = Expect<Equals<SemanticClosureStatus, (typeof SEMANTIC_CLOSURE_STATUSES)[number]>>
type _Preservation = Expect<Equals<SemanticPreservationStatus, (typeof SEMANTIC_PRESERVATION_STATUSES)[number]>>
type _ConflictKind = Expect<Equals<SemanticConflictKind, (typeof SEMANTIC_CONFLICT_KINDS)[number]>>
type _RoleSource = Expect<Equals<SemanticProjection["role_sources"], readonly SemanticRoleSource[]>>
type _DependencyDeclaration = Expect<Equals<SemanticDependencyDeclaration["kind"], SemanticDependencyKind>>
type _ApplicabilityState = Expect<Equals<(typeof SEMANTIC_APPLICABILITY_STATES)[number], "match" | "mismatch" | "invalid" | "unknown">>
type _PredicateState = Expect<Equals<(typeof SEMANTIC_PREDICATE_RESULT_STATES)[number], "observed" | "conflict" | "unknown">>
type _Outcome = Expect<Equals<(typeof SEMANTIC_RESULT_OUTCOMES)[number], "pass" | "fail" | "unknown" | "error" | "not_applicable">>
type _DependencyStates = Expect<Equals<(typeof SEMANTIC_DEPENDENCY_STATES)[number], "match" | "mismatch" | "missing" | "unrelated" | "invalid" | "unknown">>

const RECEIPT_INPUTS = [{ ref: "src/app.ts", digest: DIGEST_1 }] satisfies readonly { readonly ref: string; readonly digest: string }[]

const MANIFEST: EvidenceBundleManifest = {
  schema_version: "1.0.0",
  kind: "peritia-evidence-bundle",
  bundle_id: DIGEST_D,
  created_at: "2026-12-23T00:00:00.000Z",
  producer: { name: "peritia-evidence-bundle", version: "1.0.0" },
  supported_versions: ["1.0.0"],
  original_provenance: {
    source_kind: "peritia-project-local-evidence-store",
    store_layout_version: "1.0.0",
    run_id: "run-typed-001",
    source_manifest: {
      path: "store-manifest.json",
      exact_bytes_digest: DIGEST_C,
      canonical_json_digest: DIGEST_C,
    },
    source_created_at: "2026-12-23T00:00:00.000Z",
    original_producers: [{ name: "checker", version: "1.0.0" }],
  },
  subject: {
    base: "base-001",
    head: "head-002",
    working_tree_digest: DIGEST_D,
    reviewed_subject_digest: DIGEST_A,
  },
  policy_digest: DIGEST_B,
  spec: { id: "SPEC-0231", digest: DIGEST_C, scope: ["src/app.ts"] },
  digest_algorithm: "sha256",
  digest_domains: ["exact-bytes", "canonical-json"],
  scope: {
    kind: "single-run-evidence",
    run_id: "run-typed-001",
    selection: "store-manifest-references-only",
    paths: ["artifacts/packet.json", "receipts/receipt-001.json", "store-manifest.json"],
  },
  artifacts: [],
  lineage: { status: "complete", parents: [], omissions: [] },
  omissions: [
    { code: "raw-logs-excluded", detail: "Raw logs excluded.", scope: "bundle" },
  ],
  unknowns: [],
  assessment_vs_enforced: {
    mode: "assessment",
    enforced: false,
    authorization: AUTHORIZATION_TEXT,
  },
  authorization: AUTHORIZATION_TEXT,
}

const PACKET: DetailedBundlePacket = {
  artifact_path: "artifacts/packet.json",
  valid: true,
  schema_version: "1.0.0",
  id: "packet-typed-001",
  created_at: "2026-12-23T00:00:00.000Z",
  subject: {
    base: "base-001",
    head: "head-002",
    working_tree_digest: DIGEST_D,
    reviewed_subject_digest: DIGEST_A,
  },
  spec: { id: "SPEC-0231", digest: DIGEST_C, scope: ["src/app.ts"] },
  policy_digest: DIGEST_B,
  criteria: [{ id: "AC-1", text_digest: DIGEST_7 }],
  checks: [{ id: "lint", required: true, approval: null, accepted_bases: ["execution"] }],
  receipt_claims: [],
}

const RECEIPT: DetailedBundleReceipt = {
  id: "receipt-001",
  bundle_path: "receipts/receipt-001.json",
  source_ref: "receipts/receipt-001.json",
  size: 512,
  exact_bytes_digest: DIGEST_C,
  canonical_json_digest: DIGEST_C,
  provenance: {
    source: "peritia-project-local-evidence-store",
    run_id: "run-typed-001",
    source_ref: "receipts/receipt-001.json",
  },
  status: "valid",
  validation_errors: [],
  schema_version: "1.0.0",
  created_at: "2026-12-23T00:00:00.000Z",
  producer: { name: "checker", version: "1.0.0" },
  subject: { repo: "ricardowendell/peritia", base: "base-001", tree: DIGEST_A },
  policy_digest: DIGEST_B,
  evidence_basis: "execution",
  inputs: RECEIPT_INPUTS,
  results: [{ id: "lint", result: "pass" }],
  lineage: { ok: true, detail: "lineage complete" },
}

const CURRENT: DetailedCurrentFacts = {
  supplied: true,
  supplied_fields: ["bindings", "inputs", "obligations", "policy_digest", "spec", "subject", "trusted_producers"],
  subject: {
    base: "base-001",
    head: "head-002",
    workingTreeDigest: DIGEST_D,
    reviewedSubjectDigest: DIGEST_A,
  },
  policy_digest: DIGEST_B,
  spec: { id: "SPEC-0231", digest: DIGEST_C, scope: ["src/app.ts"] },
  trusted_producers: ["checker@1.0.0"],
  required_checks: ["lint"],
  authorized_exceptions: [],
  obligations: [{ id: "OB-1", kind: "OB", statement: "Do the typed projection", task: null, spec: null }],
  bindings: [{ obligation: "OB-1", predicate: "lint", confirmed: true, confirmedBy: "caller", scope: null }],
  inputs: RECEIPT_INPUTS,
  now: "2026-12-23T00:00:00.000Z",
  recorded_inputs: RECEIPT_INPUTS,
  input_comparison: [
    { ref: "src/app.ts", recorded_digest: DIGEST_1, current_digest: DIGEST_1, state: "match" },
  ],
  recorded_producers: ["checker@1.0.0"],
  receipt_producers: ["checker@1.0.0"],
  manifest_producers: ["checker@1.0.0"],
  untrusted_producers: [],
  tool_manifest_mismatch: false,
  dependency_coverage: "complete",
  applicability: {
    status: "current",
    current_supplied: true,
    supplied_fields: ["bindings", "inputs", "obligations", "policy_digest", "spec", "subject", "trusted_producers"],
    states: { subject: "match", policy: "match", spec: "match", inputs: "match", tool_version: "match" },
  },
}

const INSPECTION: BundleInspectionResult = {
  schema: "peritia/evidence-bundle-result/1",
  contract_version: "1.0.0",
  verb: "inspect-bundle",
  outcome: "valid",
  exit_code: 0,
  query_only: true,
  authorization: AUTHORIZATION_TEXT,
  enforce_eligible: false,
  bundle: {
    schema_version: "1.0.0",
    kind: "peritia-evidence-bundle",
    bundle_id: DIGEST_D,
    created_at: "2026-12-23T00:00:00.000Z",
    producer: { name: "peritia-evidence-bundle", version: "1.0.0" },
    supported_versions: ["1.0.0"],
    original_provenance: MANIFEST.original_provenance,
    subject: MANIFEST.subject,
    policy_digest: DIGEST_B,
    spec: MANIFEST.spec,
    digest_algorithm: "sha256",
    digest_domains: ["exact-bytes", "canonical-json"],
    scope: MANIFEST.scope,
    lineage: MANIFEST.lineage,
    omissions: MANIFEST.omissions,
    unknowns: MANIFEST.unknowns,
    assessment_vs_enforced: MANIFEST.assessment_vs_enforced,
  },
  artifacts: [],
  integrity: "valid",
  recorded_provenance: {
    status: "recorded",
    level: "declared",
    authorization: AUTHORIZATION_TEXT,
    original_provenance: MANIFEST.original_provenance,
  },
  applicability: {
    status: "current",
    current_supplied: true,
    supplied_fields: ["bindings", "inputs", "obligations", "policy_digest", "spec", "subject", "trusted_producers"],
    states: { subject: "match", policy: "match", spec: "match", inputs: "match", tool_version: "match" },
  },
  authorization_status: AUTHORIZATION_TEXT,
  findings: [],
  error: null,
}

const FACTS: DetailedBundleFacts = {
  inspection: INSPECTION,
  manifest: MANIFEST,
  packet: PACKET,
  receipts: [RECEIPT],
  current: CURRENT,
  findings: [],
  claim_comparisons: [],
  claim_findings: [],
}

const DEPENDENCY = {
  id: "dep-source",
  kind: "source",
  ref: "src/app.ts",
  digest: DIGEST_1,
} satisfies SemanticDependencyDeclaration

const OPTIONS = {
  dependency_scope: "complete",
  dependencies: [DEPENDENCY],
  support: { lint: "deterministic" },
} satisfies SemanticProjectionOptions

const ROLE_CHECK = SEMANTIC_ROLE_SOURCES satisfies readonly SemanticRoleSource[]

test("typed constants, closed vocabularies and role sources match the contract", () => {
  assert.equal(SEMANTIC_PROJECTION_SCHEMA, "peritia/evidence-semantic-projection/1")
  assert.equal(SEMANTIC_PROJECTION_CONTRACT_VERSION, "1.0.0")
  assert.equal(SEMANTIC_PROJECTION_AUTHORIZATION, AUTHORIZATION_TEXT)
  assert.ok(SEMANTIC_PROJECTION_BOUNDARY.startsWith("Assessment only:"))
  assert.equal(Object.isFrozen(SEMANTIC_DEPENDENCY_KINDS), true)
  assert.equal(Object.isFrozen(SEMANTIC_REASON_CODES), true)
  assert.equal(SEMANTIC_REASON_CODES.length, 42)
  assert.equal(ROLE_CHECK.length, 7)
  assert.equal(SEMANTIC_ROLE_SOURCES.some((entry) => entry.role === "fact"), false)
  assert.equal(SEMANTIC_ROLE_SOURCES.some((entry) => entry.accepted_terms.includes("fact")), false)
  assert.deepEqual([...SEMANTIC_DEPENDENCY_KINDS], [
    "source", "config", "test", "tool", "policy", "subject", "spec", "declared_dependency", "unknown",
  ])
  assert.deepEqual([...SEMANTIC_REASON_CODES], [...SEMANTIC_REASON_CODES].sort((left, right) => compareText(left, right)))
})

function compareText(left: string, right: string): number {
  return left === right ? 0 : left < right ? -1 : 1
}

test("typed projection returns complete preserved healthy closure with decomposed receipt eligibility", () => {
  const result: SemanticProjectionResult = buildSemanticProjection(FACTS, OPTIONS)
  const projection: SemanticProjection = result.projection
  assert.equal(projection.schema, SEMANTIC_PROJECTION_SCHEMA)
  assert.equal(projection.contract_version, SEMANTIC_PROJECTION_CONTRACT_VERSION)
  assert.equal(projection.query_only, true)
  assert.equal(projection.enforce_eligible, false)
  assert.equal(projection.closure.scope, "complete")
  assert.equal(projection.closure.status, "complete")
  assert.equal(projection.closure.unaffected_preservation, "preserved")
  assert.equal(projection.closure.conservative_rerun_required, false)
  assert.equal(projection.closure.enforce_eligible, false)
  assert.equal(projection.closure.reason_codes.length, 0)
  assert.equal(projection.obligations.length, 1)
  assert.equal(projection.obligations[0]?.disposition, "recorded-pass")
  assert.equal(projection.obligations[0]?.support_kind, "deterministic")
  assert.equal(projection.obligations[0]?.semantic_only, false)
  assert.equal(projection.criteria.length, 1)
  assert.equal(projection.criteria[0]?.canonical_source, "AcceptanceCriterion")
  assert.equal(projection.observations.length, 1)
  assert.equal(projection.observations[0]?.kind, "source")
  assert.equal(projection.predicate_results.length, 1)
  assert.equal(projection.predicate_results[0]?.outcome, "pass")
  assert.equal(projection.predicate_results[0]?.state, "observed")
  assert.equal(projection.receipts.length, 1)
  assert.equal(projection.receipts[0]?.structural_validity, "valid")
  assert.equal(projection.receipts[0]?.provenance_trust, "trusted")
  assert.equal(projection.receipts[0]?.gate_assessment, "not_projected")
  assert.equal(projection.receipts[0]?.evidence_eligibility, "not_supplied")
  assert.equal(projection.receipts[0]?.consumer_authorization, "none")
  assert.equal(projection.receipts[0]?.enforce_eligible, false)
  assert.equal(projection.receipts[0]?.results[0]?.accepted, true)
  assert.equal(projection.consumer_authorization.status, "none")
  assert.equal(projection.consumer_authorization.authorization, SEMANTIC_PROJECTION_AUTHORIZATION)
  assert.equal(result.json.endsWith("\n"), true)
  assert.deepEqual(
    projection.closure.dependencies.map((entry) => entry.id).sort(compareText),
    ["dep-source", "policy:reviewed", "spec:reviewed", "subject:reviewed", "tool:checker@1.0.0"],
  )
})

test("typed default options keep unknown scope conservative and never infer completeness", () => {
  const result: SemanticProjectionResult = buildSemanticProjection(FACTS)
  assert.equal(result.projection.closure.scope, "unknown")
  assert.equal(result.projection.closure.status, "unknown")
  assert.equal(result.projection.closure.unaffected_preservation, "unknown")
  assert.equal(result.projection.closure.conservative_rerun_required, true)
  assert.equal(result.projection.closure.reason_codes.includes("dependency_scope_unknown"), true)
})

test("typed semantic support is disclosure only and never promotes deterministic proof", () => {
  const options: SemanticProjectionOptions = {
    dependency_scope: "complete",
    dependencies: [DEPENDENCY],
    support: { lint: "semantic" },
  }
  const result = buildSemanticProjection(FACTS, options)
  assert.equal(result.projection.closure.status, "complete")
  assert.equal(result.projection.closure.unaffected_preservation, "preserved")
  assert.equal(result.projection.closure.conservative_rerun_required, false)
  assert.equal(result.projection.obligations[0]?.support_kind, "semantic")
  assert.equal(result.projection.obligations[0]?.semantic_only, true)
  assert.equal(result.projection.obligations[0]?.reason_codes.includes("semantic_support_only"), true)
  assert.equal(result.projection.predicate_results[0]?.support_kind, "semantic")
  assert.equal(result.projection.predicate_results[0]?.semantic_only, true)
})

test("typed absent manifest and unsupplied current facts fail closed to unknown closure", () => {
  const emptyCurrent: DetailedCurrentFacts = {
    supplied: false,
    supplied_fields: [],
    subject: null,
    policy_digest: null,
    spec: null,
    trusted_producers: null,
    required_checks: null,
    authorized_exceptions: null,
    obligations: [],
    bindings: [],
    inputs: null,
    now: null,
    recorded_inputs: [],
    input_comparison: [],
    recorded_producers: [],
    receipt_producers: [],
    manifest_producers: [],
    untrusted_producers: [],
    tool_manifest_mismatch: false,
    dependency_coverage: "unknown",
    applicability: {
      status: "unknown",
      current_supplied: false,
      supplied_fields: [],
      states: { subject: "unknown", policy: "unknown", spec: "unknown", inputs: "unknown", tool_version: "unknown" },
    },
  }
  const emptyFacts: DetailedBundleFacts = {
    inspection: INSPECTION,
    manifest: null,
    packet: null,
    receipts: [],
    current: emptyCurrent,
    findings: [],
    claim_comparisons: [],
    claim_findings: [],
  }
  const result = buildSemanticProjection(emptyFacts, {
    dependency_scope: "complete",
    dependencies: [],
    support: {},
  })
  assert.equal(result.projection.closure.status, "unknown")
  assert.equal(result.projection.closure.unaffected_preservation, "unknown")
  assert.equal(result.projection.closure.conservative_rerun_required, true)
  assert.equal(result.projection.closure.reason_codes.includes("manifest_missing"), true)
  assert.equal(result.projection.closure.reason_codes.includes("current_facts_absent"), true)
  assert.equal(result.projection.source.bundle_present, false)
  assert.equal(result.projection.obligations.length, 0)
  assert.equal(result.projection.predicate_results.length, 0)
})
