---
id: SPEC-0231
title: Pure read-only semantic projection and conservative affected-input closure
status: ready
priority: high
profile: feature
milestone: V2.33.0
task: TASK-256
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-23
updated_at: 2026-12-23
source_docs:
  - backlog/tasks/task-256 - evidence-pure-read-only-semantic-projection-and-conservative-affected-input-closure.md
  - https://github.com/ricardowendell/peritia/issues/121
  - https://github.com/ricardowendell/peritia/issues/106
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/decisions/ADR-0009-advisory-review-and-enforced-boundary-separation.md
  - docs/decisions/ADR-0010-project-local-evidence-store-contract.md
  - docs/analysis/architecture/contract-semantic-refresh.md
  - docs/analysis/architecture/ddd-ownership-interfaces-reconciliation.md
  - docs/analysis/evidence/relevance-lineage.md
  - docs/glossary.md
  - contracts/evidence/README.md
  - contracts/evidence/fixtures/review-ready-cross-repo.json
  - src/capabilities/evidence/bundle.ts
  - src/capabilities/evidence/review-ready.ts
  - src/capabilities/evidence/context.ts
  - scripts/lib/evidence-contract-typed.test.mjs
  - scripts/lib/typescript-migration-rules.test.mjs
  - scripts/lib/evidence-review-ready.test.mjs
  - scripts/lib/property-invariants.test.mjs
  - docs/evals/evidence-review-ready.md
depends_on: []
blocks: []
files:
  - docs/specs/active/SPEC-0231-evidence-semantic-projection-and-conservative-affected-input-closure.md
  - src/capabilities/evidence/semantic-projection.ts
  - src/capabilities/evidence/semantic-projection.test.ts
  - contracts/evidence/fixtures/semantic-projection.json
  - scripts/lib/evidence-semantic-projection.test.mjs
  - docs/evals/evidence-semantic-projection.md
  - contracts/evidence/README.md
  - scripts/lib/evidence-contract-typed.test.mjs
  - scripts/lib/typescript-migration-rules.test.mjs
  - docs/architecture.md
  - docs/diagrams/README.md
tests:
  - node --test scripts/lib/evidence-semantic-projection.test.mjs
  - node --test src/capabilities/evidence/semantic-projection.test.ts
  - node --test scripts/lib/evidence-contract-typed.test.mjs
  - node --test scripts/lib/typescript-migration-rules.test.mjs
  - node --test scripts/lib/evidence-review-ready.test.mjs
  - node --test scripts/lib/evidence-bundle.test.mjs
  - node --test scripts/lib/evidence-context.test.mjs
  - node --test scripts/lib/evidence-contract.test.mjs
  - node --test scripts/lib/evidence-vertical-journey.test.mjs
  - node --test scripts/lib/property-invariants.test.mjs
  - node --test scripts/lib/release-archive.test.mjs
  - node --test scripts/lib/review-schema-parity.test.mjs
  - node --test "src/**/*.test.ts"
  - node --test scripts/lib/*.test.mjs
  - npm run --silent typecheck
  - npm run --silent lint:code
  - npm run --silent boundaries
  - npm run --silent release:check
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - npm run --silent selftest
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0231-evidence-semantic-projection-and-conservative-affected-input-closure.md --base HEAD~1
---

# SPEC-0231: Pure read-only semantic projection and conservative affected-input closure

> **V2.33.0 `#121` semantic projection/closure slice under `ADR-0008`/`ADR-0009`.**
> Add a pure effect-free strict-TypeScript projection over existing
> `DetailedBundleFacts` that maps existing obligation, criterion,
> observation/predicate-result, receipt, input, subject, policy, spec and
> tool/producer identifiers to canonical source contracts, keeps the `#121`
> role distinctions explicit without promoting unresolved glossary labels,
> separates unknown/not-applicable/failed/missing/stale/conflict/ineligible
> states and receipt-eligibility decomposition with no aggregate score, and
> computes conservative affected-input closure with stable identifiers, closed
> reason codes and explicit unknown scope. Add a portable fixture, model-free
> and typed regression tests, documentation/evidence and D3/D5/D8 sync. Keep
> all native contracts, runtime behavior, CLI, storage, schema families,
> authority and historical artifacts unchanged.

## Purpose

`SPEC-0226`/`SPEC-0227` refreshed the contract/schema/semantic inventory and
recorded the `#121` role distinctions: `Obligation` and `Observation` are
accepted terms, while `applicability decision`, `check execution`, `receipt
eligibility` and `consumer authorization` remain unresolved or decomposed
working labels that must not be promoted or collapsed. Issue `#121`'s planning
refinement asks for a minimal semantic model with pure direct projections,
explicit observed/declared/derived and unknown/incomplete states, stable IDs,
conservative affected-input closure over source/config/test/tool/policy and
declared dependencies, and regression coverage only for new behavior (reusing
the `#123` invariants). Existing `bundle.ts` detailed facts and `review-ready.ts`
already normalize bundle manifest/packet/receipt/current facts and conservative
invalidation; no pure semantic projection over those facts exists. This slice
adds that pure read-only projection and closure computation. It adds no CLI,
storage, graph engine, schema family, dependency, authority or behavior change.

## User Outcome

A maintainer or future consumer can call one pure typed function over existing
read-only `DetailedBundleFacts` and receive a deterministic semantic projection
that: maps existing IDs to canonical source contracts; keeps each `#121` role
distinction and its accepted/unresolved label status explicit; separates
unknown, not-applicable, failed, missing, stale, conflict, error and ineligible
states without a score or single pass boolean; decomposes receipt eligibility
into structural/contextual/derived-grading/assessment/authorization facts instead
of one eligibility flag; computes affected-input closure over subject, policy,
spec/config, tool/producer, source/config/test/declared inputs and declared
dependencies with stable IDs, reason codes and explicit dynamic-scope handling;
and never treats unknown scope, unrelated green evidence, invalidated/tampered
evidence or semantic-only support as complete, deterministic proof or
authorization. A portable synthetic fixture and model-free/typed tests prove
the projection model, closure semantics, determinism, sanitization and
conservative regressions; documentation and evidence record exact commands,
results, hashes, ownership, limitations and non-claims. No runtime dependency,
CLI/verb, schema family, storage, graph engine, authority uplift or paid/model
draw is introduced.

## Scope

- The implementation MUST add the pure effect-free strict Node 24 erasable
  TypeScript module `src/capabilities/evidence/semantic-projection.ts` with no
  filesystem, process, git, network, clock, randomness, model or new dependency
  access, importing only existing pure capability/kernel helpers (for example
  `bundle.ts` types, existing pure review-ready/context helpers and constants),
  and exporting the exact constants, types, closed arrays and
  `buildSemanticProjection(facts: DetailedBundleFacts, options?:
  SemanticProjectionOptions): SemanticProjectionResult` defined in the
  **Contract** section below; the module, output and helper functions MUST be
  read-only, deterministic, sanitized, non-mutating and MUST NOT add a CLI,
  script wrapper, `peritia` verb, persistence, bundle export/inspect change,
  new schema family or exported mutation.
- The implementation MUST keep the six `#121` role distinctions from
  `contract-semantic-refresh.md` §5.4 plus the explicit accepted
  `AcceptanceCriterion` mapping in `SEMANTIC_ROLE_SOURCES` exactly as specified
  in the Contract section, without promoting working labels or editing
  `docs/glossary.md`: `obligation_definition` maps to accepted `Obligation`
  (descriptive role only; canonical source contracts SpecContract/
  ImplementationContract), `criterion` is an explicit accepted
  `AcceptanceCriterion` mapping (not a seventh `#121` role distinction and
  never an `Obligation`), `observation` maps to accepted `Observation` and
  `Predicate result`, `applicability_decision` and `check_execution` are
  unresolved working labels with no invented accepted term,
  `receipt_eligibility` is decomposed/unresolved and explicitly NOT equivalent
  to accepted `Evidence eligibility`, and `consumer_authorization` is
  unresolved/decomposed onto adjacent caller authority terms and is always
  `none` in the projection. The accepted 58-entry glossary, candidate `fact`
  rejection, no `fact` role/alias and historical records MUST remain unchanged.
- The implementation MUST project existing IDs from `DetailedBundleFacts` into
  the deterministic sorted sections and exact fields/IDs specified in the
  Contract section: `role_sources`, `source`, `obligations` (only
  caller-supplied accepted `Obligation` definitions mapped through the existing
  review-ready disposition/trust rules; packet-criterion fallback entries are
  NEVER promoted into `obligations` and remain under `criteria`),
  `criteria` (accepted `AcceptanceCriterion` only), `observations` (accepted
  `Observation` input/digest records), `predicate_results` (accepted
  `Predicate result` outcomes from valid receipts only), `receipts` (accepted
  `Evidence receipt` decomposition), `findings`, `unknowns`, `omissions`,
  `claim_comparisons`, `conflicts`, `closure` and `consumer_authorization`;
  existing source facts must be reused via pure helpers (such as
  `buildReviewReadyProjection` for obligation disposition/reasons and existing
  canonical/validation helpers) without duplicating validation, trust or
  precedence rules, re-reading/re-parsing/re-validating artifacts or inventing
  identifiers absent from the source facts (for example oracle identity or
  protected property are explicitly unknown/not modeled, never invented).
- The implementation MUST decompose receipt eligibility per receipt exactly as
  specified in the Contract section and MUST NOT emit a single
  `eligible`/`pass` boolean: structural validity from the supplied fact
  `status`/`validation_errors`; provenance trust from the caller-supplied
  trusted-producers compatibility allowlist (explicitly not authentication);
  bundle-level applicability copied from `current.applicability` (never
  recomputed per receipt); derived-grading evidence basis and existing lineage
  status; explicit `gate_assessment: "not_projected"`; explicit
  `evidence_eligibility: "not_supplied"` (caller assertion only, never
  inferred); `consumer_authorization: "none"`; `enforce_eligible: false`.
  Invalid receipts' results MUST be retained only in `receipts[].results` with
  `accepted: false` and MUST NOT appear as passing/valid `predicate_results`;
  the projection MUST NOT infer eligibility, approval, trust or authority from
  persistence, structure, relabeling or projection.
- The implementation MUST model explicit states separately exactly as specified
  in the Contract section and MUST NOT emit a numeric score, pass rate or
  single aggregate pass/verified boolean that hides a mandatory gap; it MUST
  preserve `unknown`, `not-applicable`, `failed`, `missing`, `stale`, `conflict`,
  `error`, `ineligible` and `unresolved` as distinct states, preserve
  unsupported/unmapped values conservatively as explicit unknown/conflict
  rather than silently normalizing to pass, include sorted closed `reason_codes`
  per item/closure and keep all gaps visible in `closure` and
  `closure.conservative_rerun_required` (whose exact rule is intentionally
  stricter than review-ready's top-level flag and MUST be computed
  independently as specified).
- The implementation MUST support optional caller-supplied predicate support
  annotations `options.support` keyed by predicate id with closed values
  `deterministic`/`semantic`/`mixed`, and label each predicate result and
  obligation with `support_kind` from `SEMANTIC_SUPPORT_KINDS` exactly as
  specified in the Contract section: absent/invalid annotations are `unknown`
  with `support_kind_unknown` (never assumed deterministic); `none` is emitted
  only when an obligation has no associated predicate/result; `semantic` on a
  passing result carries `semantic_only: true` and `semantic_support_only`
  disclosure and is never promoted to deterministic proof or a quality claim;
  `mixed` stays mixed; `support_kind`/`semantic_only` are disclosure fields
  only and MUST NOT change closure/dependency status or
  `conservative_rerun_required`.
- The implementation MUST compute conservative affected-input closure exactly
  as specified in the Contract section over fixed nodes
  (`subject:reviewed`, `policy:reviewed`, `spec:reviewed`,
  `tool:<name@version>` or `tool:unknown`), observed input refs
  (`input:<ref>` or the stable id of exactly one valid declaration bound to
  that ref) and caller-supplied declared dependencies
  (`{id, kind, ref, digest}`, `kinds` from `SEMANTIC_DEPENDENCY_KINDS`, default
  `options.dependencies` empty array and `options.dependency_scope` `"unknown"`);
  dependency kinds MUST NOT be inferred from path/name (undeclared inputs stay
  `unknown` with `dependency_kind_unknown`); caller declarations bind kinds to
  observed input refs through the exact one-way matching/conflict/digest rules
  in the Contract section, with no silent merge or graph traversal; every
  dependency node MUST expose its stable id, kind, state, recorded/current
  values, source (`fixed`/`observed`/`declared`) and sorted closed reason
  codes; malformed option containers (`options` non-object/null/array,
  `dependencies` non-array/null, `support` non-object/null/array) from untyped
  JS callers normalize fail-closed without throwing to safe defaults (`{}`,
  `[]`, `{}`) without adding a conflict or closure reason; invalid
  `dependency_scope` normalizes to `"unknown"` + `dependency_scope_unknown`;
  invalid declaration elements/values normalize to explicit
  `dependency:invalid` conflict/`dependency_invalid_declaration` (+
  `dependency_kind_unknown` for invalid kind) and invalid support annotation
  values to `unknown` + `support_kind_unknown` (typed tests use only valid
  typed values; the model-free test exercises malformed plain objects without
  casts).
- The implementation MUST derive closure scope/status and preservation with
  explicit precedence as specified in the Contract section: `unknown` whenever
  current facts, manifest, current inputs or complete lineage are absent/unknown
  or scope is absent/`unknown`; `partial` when scope is `partial` or any
  dependency is non-`match`, unknown-kind, unmatched/duplicate/invalid/digest
  mismatched, or whenever receipt structural invalidity, `facts.findings`,
  `claim_findings`/claim-comparison mismatches, required unknown coverage
  (reused review-ready classification; default documented omissions and
  informational unknowns do not block), scope conflicts or non-complete
  dependency coverage exist; `complete` ONLY when scope is `complete`, current
  facts/manifest/complete inputs/complete lineage are present, every observed
  input is bound by exactly one valid known-kind declaration and every
  declaration matches an observed input, every fixed node matches, and there
  are no closure conflicts/findings/invalid receipts/required unknowns/
  reasons. The closure MUST expose exact `scope`, `status`,
  sorted `reason_codes`, `dependencies`, `unaffected_preservation`
  (`preserved` only for `complete`, `not_preserved` for `partial`, `unknown`
  for `unknown`; explicitly NOT `Evidence eligibility` or authorization),
  `conservative_rerun_required` and `enforce_eligible: false`; unknown scope
  MUST NEVER be inferred complete or preserved.
- The implementation MUST detect and report conflicting identities strictly
  over the supplied fact arrays and option declarations using the exact scopes,
  stable IDs and closed reasons in the Contract section (duplicate raw
  `current.obligations`/`packet.criteria`/`receipts[].results`/`receipts`/
  declaration ids or refs); conflicts MUST be listed deterministically in
  `conflicts`, MUST prevent promotion (conflicted obligation disposition is
  `conflict` with `conflicting_identity` even if review-ready said pass) and
  force closure non-complete; multiple receipts legitimately sharing a producer
  identity are NOT a conflict and duplicate records already collapsed inside
  `bundle.ts` are documented as unrecoverable limitations (not claimed
  detected).
- The implementation MUST sanitize untrusted text and paths locally with the
  exact bounded patterns documented in the Contract section (mirroring the
  existing review-ready path/URI redaction and dangerous-key omission because
  those helpers are private), use existing `sanitizeUntrustedText`/`stableJson`
  helpers, exclude raw logs/source/transcripts/credentials/absolute paths/
  active dangerous URIs/dangerous keys, never follow embedded instructions,
  never mutate inputs, construct objects in the documented fixed key order and
  arrays in deterministic sorted order so `json` is stable under input array
  permutations, and fail closed to explicit unknown/missing values rather than
  throwing for absent/partial valid typed facts (manifest/packet/current null
  or unsupplied, empty arrays, null optional fields) and malformed option
  values.
- The implementation MUST add the model-free fixture
  `contracts/evidence/fixtures/semantic-projection.json` (portable fixture
  under the excluded `contracts/evidence/fixtures/` tree; no bundle schema/
  export change) with versioned deterministic synthetic facts/cases and
  expected projection fields/closure states/reason codes or golden digest,
  covering at minimum every case and assertion listed in the Contract section;
  add `scripts/lib/evidence-semantic-projection.test.mjs` (model-free) and
  `src/capabilities/evidence/semantic-projection.test.ts` (strict typed
  compile/runtime) proving the matrix, constants/closed vocabularies/IDs/role
  sources, states/receipt decomposition/no aggregate score/closure precedence/
  conflict/support/determinism/sanitization/no-mutation/new regressions while
  existing `#123` property invariants/tests remain unchanged and green; typed
  tests use `satisfies`/type-level assertions and no casts or forbidden tokens;
  and update ONLY the existing contracts fixtures-count assertion in
  `scripts/lib/typescript-migration-rules.test.mjs` from `24` to `25` (keeping
  every other assertion/fixture baseline/hash unchanged) because the new
  `contracts/evidence/fixtures/semantic-projection.json` increments the
  contracts fixture count.
- The implementation MUST update `contracts/evidence/README.md` with the exact
  semantic projection/closure contract tables mirroring this spec (schema/
  version/authorization/boundary constants, role sources/statuses, closed
  vocabularies/reason codes, stable IDs, entity/canonical mappings, state
  source mapping, receipt decomposition, closure rules, fixture path, limits/
  non-claims), add `docs/evals/evidence-semantic-projection.md` with exact
  model-free commands/results/counts/host/tool versions/fixture and golden
  hashes/matrices/regression evidence/honest limits, and update ONLY the
  sanctioned frozen `contracts/evidence/README.md` hash entry in
  `scripts/lib/evidence-contract-typed.test.mjs` (every other hash/fixture
  oracle/assertion unchanged) because `bundle.ts`/README behavior is unchanged.
- The implementation MUST sync `docs/architecture.md` and
  `docs/diagrams/README.md` D3/D8/D5 registry provenance sync (D3/D5/D8) as follows: D3/D8 collapsed counts, accessible text, typed
  capability list (including correcting the existing `review-ready.ts` list
  omission and adding `semantic-projection.ts`), provenance/registry rows and
  D5 registry provenance (because `contracts/evidence/README.md` changes) to
  the actual measured `npm run --silent boundaries` output for the new pure
  typed module, without inventing counts, removing debt edges or presenting
  proposals as shipped; evidence records the exact measured counts.
- The implementation MUST NOT change runtime/CLI/validator/gate/collector/
  bundle/review-ready behavior, schema versions, frozen fixtures/E3/review
  fixtures, historical prompts or artifacts, glossary/ADR/policy/authority or
  package/lockfile/CI; MUST NOT add a runtime dependency, store, database,
  graph engine, second evidence kernel, generic check harness, new CLI/verb,
  `.mjs` wrapper, public schema family, interchange envelope/APSD fields/
  repository change, generated types/build step or duplicate existing
  validation rules; and MUST update this spec's Results and `status:
  implemented` only after all declared gates pass in the worktree.

## Contract

This section is normative for the exact module contract, exported names and
closed values the implementation, README, fixture and tests must share.

### Exported constants and closed vocabularies

- `SEMANTIC_PROJECTION_SCHEMA = "peritia/evidence-semantic-projection/1"`
- `SEMANTIC_PROJECTION_CONTRACT_VERSION = "1.0.0"`
- `SEMANTIC_PROJECTION_AUTHORIZATION = "none — assessment data only; never approval, current eligibility, an enforced gate allow or consumer authorization"`
- `SEMANTIC_PROJECTION_BOUNDARY = "Assessment only: this projection is read-only semantic/closure data over existing bundle facts; it is never approval, Evidence eligibility, current eligibility, authorization, an enforced gate allow or merge authority. Unresolved role labels are working labels only, not accepted glossary terms; conflicts, unknown scope, invalid or semantic-only support are never promoted."`
- Output `query_only` MUST be literal `true`, `enforce_eligible` literal `false`,
  and `untrusted_data_notice` MUST equal the existing `UNTRUSTED_DATA_NOTICE`
  constant in `src/capabilities/evidence/context.ts`.
- `SEMANTIC_ROLE_SOURCES` MUST be a frozen ordered array of exactly seven
  entries with keys `{ role, accepted_terms, label_status, adjacent_terms,
  canonical_sources, note }` and closed `label_status` values
  `accepted_equivalent` | `accepted_distinct` | `unresolved_working_label` |
  `decomposed_unresolved`:
  1. `role: "obligation_definition"`, `accepted_terms: ["Obligation"]`,
     `label_status: "accepted_equivalent"`, `adjacent_terms: []`,
     `canonical_sources: ["docs/glossary.md (Obligation)", "src/capabilities/spec/contract.ts", "src/capabilities/evidence/implementation-contract.ts"]`;
     note: descriptive `#121` role only, not a new term.
  2. `role: "criterion"`, `accepted_terms: ["AcceptanceCriterion"]`,
     `label_status: "accepted_distinct"`, `adjacent_terms: []`,
     `canonical_sources: ["docs/glossary.md (AcceptanceCriterion)", "contracts/review/review-packet.schema.json"]`;
     note: explicit accepted mapping, not one of the six `#121` distinctions,
     never promoted to `Obligation`.
  3. `role: "observation"`, `accepted_terms: ["Observation", "Predicate result"]`,
     `label_status: "accepted_equivalent"`, `adjacent_terms: []`,
     `canonical_sources: ["docs/glossary.md (Observation)", "docs/glossary.md (Predicate result)", "contracts/evidence/evidence.schema.json"]`;
     note: recorded value/artifact reference distinct from named outcome;
     candidate `fact` wording explicitly rejected with no entry/alias.
  4. `role: "applicability_decision"`, `accepted_terms: []`,
     `label_status: "unresolved_working_label"`, `adjacent_terms:
     ["Requirement", "Readiness", "SpecReadinessReport"]`,
     `canonical_sources: ["docs/analysis/architecture/contract-semantic-refresh.md", "src/capabilities/evidence/context/assess.ts"]`;
     note: no invented accepted term or glossary edit.
  5. `role: "check_execution"`, `accepted_terms: []`,
     `label_status: "unresolved_working_label"`, `adjacent_terms:
     ["Producer", "Predicate result", "Execution identity", "Effect class"]`,
     `canonical_sources: ["docs/analysis/architecture/contract-semantic-refresh.md", "contracts/evidence/evidence.schema.json"]`;
     note: unresolved working label only.
  6. `role: "receipt_eligibility"`, `accepted_terms: []`,
     `label_status: "decomposed_unresolved"`, `adjacent_terms:
     ["Evidence eligibility", "Derived grading", "Gate", "Enforcement boundary", "Producer provenance"]`,
     `canonical_sources: ["docs/analysis/architecture/contract-semantic-refresh.md", "contracts/evidence/README.md", "src/capabilities/evidence/eligibility.ts"]`;
     note: NOT equivalent to accepted `Evidence eligibility`; decomposed into
     structural/contextual/derived-grading/gate/enforcement/store validation.
  7. `role: "consumer_authorization"`, `accepted_terms: []`,
     `label_status: "unresolved_working_label"`, `adjacent_terms:
     ["Approval", "Review exception", "Enforcement boundary"]`,
     `canonical_sources: ["docs/analysis/architecture/contract-semantic-refresh.md", "src/capabilities/evidence/review-gate.ts"]`;
     note: decomposed onto adjacent caller authority terms; projection always
     `none`, no authority created.
- Closed frozen arrays (exact order shown; tests compare exact arrays):
  `SEMANTIC_DEPENDENCY_KINDS = ["source", "config", "test", "tool", "policy", "subject", "spec", "declared_dependency", "unknown"]`;
  `SEMANTIC_DEPENDENCY_STATES = ["match", "mismatch", "missing", "unrelated", "invalid", "unknown"]`;
  `SEMANTIC_SUPPORT_KINDS = ["deterministic", "semantic", "mixed", "none", "unknown"]`;
  `SEMANTIC_OBLIGATION_STATES = ["recorded-pass", "ineligible", "unknown", "stale", "unresolved", "missing", "conflict", "failed", "error", "not-applicable"]`;
  `SEMANTIC_RESULT_OUTCOMES = ["pass", "fail", "unknown", "error", "not_applicable"]`;
  `SEMANTIC_PREDICATE_RESULT_STATES = ["observed", "conflict", "unknown"]`;
  `SEMANTIC_APPLICABILITY_STATES = ["match", "mismatch", "invalid", "unknown"]`;
  `SEMANTIC_CLOSURE_SCOPES = ["complete", "partial", "unknown"]`;
  `SEMANTIC_CLOSURE_STATUSES = ["complete", "partial", "unknown"]`;
  `SEMANTIC_PRESERVATION_STATUSES = ["preserved", "not_preserved", "unknown"]`;
  `SEMANTIC_CONFLICT_KINDS = ["obligation", "criterion", "receipt", "predicate_result", "dependency"]`.
- `SEMANTIC_REASON_CODES` MUST be a frozen closed array equal to this exact
  sorted set (42 entries):
  `bundle_findings`, `claim_mismatch`, `conflicting_identity`,
  `conflicting_results`, `current_facts_absent`, `dependency_coverage_partial`,
  `dependency_coverage_unknown`, `dependency_declared_unmatched`,
  `dependency_digest_mismatch`, `dependency_duplicate_id`,
  `dependency_invalid_declaration`, `dependency_kind_unknown`,
  `dependency_scope_partial`, `dependency_scope_unknown`,
  `embedded_receipt_claim_mismatch`, `input_mismatch`, `input_missing`,
  `input_unrelated`, `inputs_mismatch`, `inputs_missing`, `integrity_ineligible`,
  `lineage_unknown`, `manifest_missing`, `missing_result`,
  `no_confirmed_binding`, `policy_mismatch`, `policy_missing`,
  `producer_not_trusted`, `required_unknown`, `result_error`, `result_failed`,
  `result_not_applicable`, `result_unknown`, `semantic_support_only`,
  `spec_mismatch`, `spec_missing`, `subject_mismatch`, `subject_missing`,
  `support_kind_unknown`, `tool_version_mismatch`, `tool_version_missing`,
  `trust_ineligible`. (The exported array is compared as an exact array by
  tests and mirrored in README/evidence.)
- Typed contract: `SemanticDependencyDeclaration = { id: string; kind:
  SemanticDependencyKind; ref: string | null; digest: string | null }`,
  `SemanticProjectionOptions = { dependency_scope?: "complete" | "partial" |
  "unknown" | null; dependencies?: readonly SemanticDependencyDeclaration[] |
  null; support?: Readonly<Record<string, "deterministic" | "semantic" |
  "mixed">> | null }`, `SemanticProjectionResult = { projection:
  SemanticProjection; json: string }`, and exported `SemanticProjection` type
  matching the top-level and section shapes below; `buildSemanticProjection(facts:
  DetailedBundleFacts, options?: SemanticProjectionOptions)` defaults options
  to `{}`, `dependencies` to `[]`, `dependency_scope` to `"unknown"` and
  `support` to `{}`. Strict typing stays on the typed signature; malformed
  container/element values from untyped JS callers normalize fail-closed:
  non-object/null/array `options` -> `{}` (no conflict/reason); non-array/null
  `dependencies` -> `[]` (no conflict/reason; invalid elements still reach
  element validation below); non-object/null/array `support` -> `{}` (no
  conflict/reason); non-string/invalid `dependency_scope` -> `"unknown"` +
  `dependency_scope_unknown`; invalid declaration element -> `dependency:invalid`
  conflict `dependency_invalid_declaration` (+ `dependency_kind_unknown` for
  invalid kind); invalid/unknown support annotation value -> ignored/`unknown`
  + `support_kind_unknown`; extra support keys ignored. These are tested in
  `.mjs` without casts; typed `.ts` tests use only valid typed values.

### Stable IDs, shapes and source-to-projection mapping

- Top-level projection key insertion order (and `json` stable content) MUST be:
  `schema`, `contract_version`, `query_only`, `authorization`,
  `enforce_eligible`, `boundary`, `untrusted_data_notice`, `role_sources`,
  `source`, `obligations`, `criteria`, `observations`, `predicate_results`,
  `receipts`, `findings`, `unknowns`, `omissions`, `claim_comparisons`,
  `conflicts`, `closure`, `consumer_authorization`.
- `source`: `{ bundle_present, bundle_id, subject: { recorded, current, state,
  current_supplied }, policy: { recorded_digest, current_digest, state }, spec:
  { recorded: {id,digest,scope}|null, current: {id,digest,scope}|null, state },
  applicability: { status, current_supplied, supplied_fields, states:
  {subject, policy, spec, inputs, tool_version} } }`. `recorded` values come
  from `facts.manifest` (null when absent); `current` from `facts.current`;
  `states`/`status`/`supplied_fields` are exact copies of
  `facts.current.applicability` / `facts.current.supplied` sanitized; no
  recomputation. When `facts.current.supplied` is false or manifest null,
  corresponding values are null/empty and dependency/closure states use
  `unknown`/`missing` with `current_facts_absent`/`manifest_missing`.
- `obligations`: only caller-supplied definitions from `facts.current.obligations`
  (raw duplicates conflict-detected first), matched by ID to the existing
  `buildReviewReadyProjection(facts)` obligation disposition/binding/result
  when its definition source is `caller-supplied` (review-ready's
  packet-criterion fallback entries are NEVER included in `obligations` and
  remain `criteria` only). Output emits ONE entry per raw supplied obligation
  definition (raw `facts.current.obligations`, whose fields are id/kind/
  statement/task/spec and whose output `source` is constant
  `"caller-supplied"`), sorted by id then stable serialized definition tuple
  (id, kind, statement, spec, task); duplicate ids are NOT merged/dropped and all
  entries sharing a duplicated id receive `disposition: "conflict"` and reason
  `conflicting_identity`. Each entry key order `{ id, ref: "obligation:"+id,
  kind, statement_untrusted, source, spec, task, definition_status: "declared",
  canonical_source: "Obligation", binding, predicate, result, disposition,
  support_kind, semantic_only, reason_codes }`. `disposition` is from
  `SEMANTIC_OBLIGATION_STATES` (exact review-ready vocabulary); `result` from
  `SEMANTIC_RESULT_OUTCOMES` or `missing`/`conflict` per review-ready;
  `reason_codes` is the sorted unique closed reason code list mapped from
  review-ready reasons (unknown codes conservatively mapped to
  `bundle_findings`). Obligation `support_kind` is derived from the associated
  valid `predicate_results` whose predicate equals the review-ready binding
  predicate (when predicate/binding absent or no associated result ->
  `"none"`): any unknown result support -> `"unknown"` (+
  `support_kind_unknown`), all results same annotation -> that kind, otherwise
  `"mixed"`; `semantic_only` is true iff disposition is `recorded-pass` and
  support_kind is `semantic` (+ `semantic_support_only`); support fields are
  disclosure-only and never change disposition/closure/rerun; conflicted IDs
  override `disposition` to `"conflict"` with `conflicting_identity`.
- `criteria`: emits ONE entry per raw packet criterion from
  `facts.packet.criteria`, sorted by id then text_digest then stable serialized
  tuple, keys `{ id, ref: "criterion:"+id, text_digest, canonical_source:
  "AcceptanceCriterion", definition_status: "declared", reason_codes }` (no
  obligation disposition/support promoted here); duplicate criterion ids are
  not dropped, all keep entries, and add one `conflicting_identity` conflict
  entry/reason per duplicated id.
- `observations`: sorted from `facts.current.input_comparison` (unique refs;
  recorded/current digest and comparison state reused verbatim) with keys `{
  id: "input:"+ref, ref: "observation:"+ref, canonical_source: "Observation",
  kind, state, recorded_digest, current_digest, source: "recorded" |
  "current_only" | "unknown", recorded_in, reason_codes }`. `kind` equals
  `declaration.kind` when exactly one valid declaration has `ref === ref` (the
  declaration id becomes the closure dependency node id; the observation `id`
  remains `"input:"+ref`); zero declarations -> `kind: "unknown"`
  with reasons `dependency_kind_unknown` only; multiple declarations binding
  the same ref -> `kind: "unknown"` with reasons `dependency_kind_unknown`
  and `dependency_duplicate_id` plus conflict entry.
  `source` is `"recorded"` when recorded_digest != null, else `"current_only"`
  when current_digest != null, else `"unknown"`. State is the supplied
  comparison state verbatim; reasons map `match` none, `mismatch` ->
  `input_mismatch`, `missing` -> `input_missing`, `unrelated` ->
  `input_unrelated`, `unknown` -> `current_facts_absent` when
  !current.supplied else `input_missing`; kind unknown adds
  `dependency_kind_unknown`; `recorded_in` is sorted unique `receipt:<id>`
  refs for all supplied receipts (including invalid receipts) whose `inputs`
  declare the ref.
- `predicate_results`: only from receipts whose supplied `status === "valid"`,
  sorted by id/ref/outcome, keys `{ id:
  "predicate-result:"+receipt.id+"#"+result.id, ref: "predicate:"+result.id,
  predicate, receipt_ref: "receipt:"+receipt.id, artifact_path, outcome, state,
  support_kind, semantic_only, evidence_basis, lineage_ok, lineage_detail,
  producer, reason_codes, canonical_source: "Predicate result" }`; outcome
  maps supplied result strings to `pass|fail|unknown|error|not_applicable`
  (unrecognized -> `unknown` + `result_unknown`); state is `observed` for valid
  recognized outcomes, `unknown` for unrecognized, `conflict` for duplicate
  result IDs/outcomes (duplicate/conflicting entries also listed in
  `conflicts`); support_kind from `options.support[result.id]` when valid else
  `unknown` + `support_kind_unknown`; `semantic_only` true iff state is
  `observed`, outcome `pass` and support_kind `semantic` (+
  `semantic_support_only`); invalid receipts' results are NOT emitted here.
- `receipts`: sorted by receipt id/artifact_path, keys `{ id:
  "receipt:"+receipt.id, ref same, bundle_path, canonical_source: "Evidence
  receipt", producer: "name@version"|null, evidence_basis,
  structural_validity: "valid"|"invalid", validation_errors, results: [
  { id, result_untrusted, accepted } ] sorted, provenance_trust:
  "trusted"|"untrusted"|"unknown", applicability: <bundle-level source
  applicability copy>, derived_grading: { evidence_basis, lineage_ok,
  lineage_detail }, gate_assessment: "not_projected", evidence_eligibility:
  "not_supplied", consumer_authorization: "none", enforce_eligible: false,
  reason_codes }`; `results[].accepted` is true only when
  `structural_validity === "valid"`; `provenance_trust` is `unknown` when
  producer is null or `current.trusted_producers` is null, `untrusted` when
  producer not in trusted list (+ `producer_not_trusted`/`trust_ineligible`),
  else `trusted`; invalid receipts add `integrity_ineligible`; no per-receipt
  applicability recomputation occurs.
- `findings` (sorted `facts.findings` + `facts.claim_findings` with `source:
  "bundle"|"claim"`, sanitized `code`/`message`/`path`), `unknowns` (sorted
  `manifest.unknowns` with `{code, detail, ref, source: "manifest",
  classification: "required"|"informational"}`, where classification reuses
  the existing review-ready `unknown_coverage.required_refs` membership;
  `ref === null` or not in required_refs is informational),
  `omissions` (sorted `manifest.omissions` with `{code, detail, scope, source:
  "manifest"}`), and `claim_comparisons` (sorted `facts.claim_comparisons`
  sanitized fields `{receipt_id, claim_index, artifact_path, artifact_status,
  status, mismatched_fields}`) MUST all be projected; absent manifest yields
  empty arrays. Default documented bundle omissions and informational manifest
  unknowns are projected as informational and do NOT block closure `complete`;
  required unknowns are identified by reusing the existing
  `buildReviewReadyProjection(facts)` `unknown_coverage.required_count > 0`
  and block closure with `required_unknown` (no duplicated classification
  rule). Non-empty `facts.findings` (`bundle_findings`), `facts.claim_findings`
  (`claim_mismatch`), invalid receipts (`integrity_ineligible`), or any
  `claim_comparisons` entry with `status !== "match"`, `artifact_status ===
  "invalid"` or non-empty `mismatched_fields` (`claim_mismatch`) block closure
  `complete`.
- Dependency nodes (`closure.dependencies`): sorted by id, kind, state,
  recorded_digest, current_digest, source, reason_codes, keys `{ id, kind,
  state, recorded_digest, current_digest, source: "fixed"|"observed"|"declared",
  reason_codes }`:
  * fixed `subject:reviewed` (kind `subject`), `policy:reviewed` (kind
    `policy`), `spec:reviewed` (kind `spec`): recorded digests are
    `manifest.subject.reviewed_subject_digest`, `manifest.policy_digest`,
    `manifest.spec.digest` (null when absent); current digests are
    `current.subject.reviewedSubjectDigest`, `current.policy_digest`,
    `current.spec.digest` (null when absent). State is `unknown` +
    `current_facts_absent` when !current.supplied; else `missing` +
    `manifest_missing` when manifest absent; else the exact
    `current.applicability.states.<subject|policy|spec>` value (copied, no
    recomputation), with reason mapping: `match` none, `unknown` ->
    `subject_missing`/`policy_missing`/`spec_missing`, `mismatch` or `invalid`
    -> `subject_mismatch`/`policy_mismatch`/`spec_mismatch`.
  * fixed tool nodes are built from the sorted unique producer keys in
    `facts.current.recorded_producers` (the authoritative union of manifest and
    receipt producers in detailed facts) as id `tool:<name@version>`; when the
    list is empty emit one node `tool:unknown` kind `tool`. All tool nodes have
    `recorded_digest: null`, `current_digest: null`, and use ONE state equal to
    the copied source applicability state `current.applicability.states.tool_version`
    (never a divergent state) when current supplied and manifest present, else
    the same unknown/missing base rule above. Reason precedence for every tool
    node is exact: (1) !current supplied -> `current_facts_absent`; (2)
    manifest absent -> `manifest_missing`; (3) `trusted_producers === null` ->
    `tool_version_missing`; (4) node producer key in
    `facts.current.untrusted_producers` -> `producer_not_trusted`; (5)
    `facts.current.tool_manifest_mismatch === true` -> `tool_version_mismatch`;
    (6) copied state `unknown` -> `tool_version_missing`, `mismatch`/`invalid`
    -> `tool_version_mismatch`, `match` -> none (for `tool:unknown`, `unknown`
    state always adds `tool_version_missing`). State is always copied from
    source applicability; no separate invalid state is invented, and the
    reason precedence table remains deterministic even when an individual
    trusted producer shares an aggregate mismatch state caused by another
    producer or tool-manifest mismatch.
  * observed input refs from `facts.current.input_comparison`: each ref is
    bound by exactly one valid declaration with `ref === observed ref` (node
    id = declaration.id, kind = declaration.kind, source `"declared"`,
    recorded/current digests copied from the comparison) or otherwise emits
    node `id: "input:"+ref`, kind `unknown`, source `"observed"`, same digests,
    reason `dependency_kind_unknown`. Base state mapping from comparison state
    is exact: `match` -> `match` no reason; `mismatch` -> `mismatch` +
    `input_mismatch`; `missing` -> `missing` + `input_missing`; `unrelated` ->
    `unrelated` + `input_unrelated`; `unknown` -> `unknown` +
    (`current_facts_absent` if !current.supplied else `input_missing`). A
    bound declaration with non-null `digest` and non-null `recorded_digest`
    that differ overrides state to `mismatch` and adds
    `dependency_digest_mismatch` alongside the comparison reason; non-null
    declaration digest with null recorded_digest overrides state to `missing`
    and adds `dependency_declared_unmatched`.
  * declarations not matching any observed input ref (including `ref: null`;
    multiple `ref: null` declarations remain distinct unmatched declarations,
    not duplicate refs, while duplicate ids still conflict) and not matching
    a fixed node id -> node id = declaration.id, kind = declaration.kind,
    source `"declared"`, `recorded_digest: null`, `current_digest: null`,
    state `missing`, reason `dependency_declared_unmatched`. Declarations
    whose `ref` equals a fixed node id (`subject:reviewed`,
    `policy:reviewed`, `spec:reviewed`, `tool:<name@version>` or
    `tool:unknown`) MUST NOT emit a dependency node and do not replace fixed
    nodes; each produces a conflict entry kind `"dependency"`, `id:
    declaration.id`, `ref: declaration.id`, `reason_codes:
    ["dependency_declared_unmatched", "dependency_duplicate_id"]` (plus
    `dependency_kind_unknown` when kind invalid).
  * declarations with `ref`/`digest` either string or `null` are valid typed
    inputs; invalid declarations are non-object entries, missing/empty-string
    id, invalid kind, or non-string-and-non-null ref/digest. Invalid
    declarations produce stable conflict id `dependency:invalid` kind
    `dependency` reason `dependency_invalid_declaration` (invalid kind also
    adds `dependency_kind_unknown`), no node, and never throw. Duplicate
    declaration ids or multiple declarations binding the same observed input
    ref are conflicts (`conflicts` kind `dependency`, id duplicated id or
    `input:<ref>` for duplicate ref, reason `dependency_duplicate_id`); no
    first/last-wins drop occurs: every valid declaration entry emits its own
    node (duplicate ids share id but sort deterministically by full key), its
    state follows the observed comparison as above, and closure cannot be
    complete.
- Closure (`closure`) keys: `{ scope, status, reason_codes, dependencies,
  unaffected_preservation, conservative_rerun_required, enforce_eligible:
  false }`. `scope` is normalized `options.dependency_scope` (`complete`/
  `partial`/`unknown`, default/invalid -> `unknown`). `reason_codes` is sorted
  unique union of dependency/source/receipt/findings/scope reasons from the
  closed set. Precedence: `unknown` if !current.supplied
  (`current_facts_absent`), manifest null (`manifest_missing`),
  current.inputs null (`inputs_missing`), lineage status != "complete" or
  lineage.omissions non-empty (`lineage_unknown`), or scope absent/unknown
  (`dependency_scope_unknown`); else `partial` if scope partial
  (`dependency_scope_partial`), any dependency state != `match` (map each to
  its reason), any `dependency_kind_unknown`/`dependency_declared_unmatched`/
  `dependency_digest_mismatch`/`dependency_duplicate_id`/
  `dependency_invalid_declaration`/`conflicting_identity`, any `facts.findings`
  (`bundle_findings`), `facts.claim_findings` (`claim_mismatch`), invalid
  receipt (`integrity_ineligible`), required unknown coverage from the reused
  review-ready projection (`required_unknown`), any `facts.claim_findings`
  mismatch or `claim_comparisons` entry with `status !== "match"`,
  `artifact_status === "invalid"` or non-empty mismatched fields
  (`claim_mismatch`), non-complete `dependency_coverage`
  (`dependency_coverage_partial`/`dependency_coverage_unknown`), or any
  closure conflict; else `complete` only when scope is `complete`, all fixed/
  observed/declared dependencies have known non-unknown kind and `match` state,
  every observed input is bound by exactly one valid declaration, every
  declaration matches an observed input, no required unknown coverage exists,
  and there are no closure reasons/conflicts/findings/invalid receipts/
  mismatched claim comparisons. `unaffected_preservation`
  is `preserved` iff status `complete`, `not_preserved` iff `partial`,
  `unknown` iff `unknown`; it is an assessment closure label only, never
  `Evidence eligibility` or authorization. `conservative_rerun_required` is
  computed independently (not copied from review-ready) and is true unless
  closure status is `complete`, `conflicts` is empty, every obligation
  disposition is `recorded-pass`, and no predicate result has outcome
  `fail`/`error`/`unknown` or state `conflict`/`unknown`; it is intentionally
  stricter than review-ready's top-level flag.
- `conflicts` entries keys `{ kind, id, ref, reason_codes }` sorted by kind,
  id, ref, reason_codes; `kind` from `SEMANTIC_CONFLICT_KINDS`; exact mapping
  is: duplicate raw `facts.current.obligations` ids -> one entry kind
  `"obligation"`, id raw id, ref `"obligation:"+id`, reason_codes
  `["conflicting_identity"]`; duplicate raw `facts.packet.criteria` ids ->
  kind `"criterion"`, id raw id, ref `"criterion:"+id`,
  `["conflicting_identity"]`; duplicate supplied `facts.receipts` ids -> kind
  `"receipt"`, id raw id, ref `"receipt:"+id`, `["conflicting_identity"]`;
  duplicate result ids within one supplied receipt -> kind
  `"predicate_result"`, id `"predicate-result:"+receipt_id+"#"+result_id`,
  ref `"predicate:"+result_id`, reason_codes `["conflicting_identity"]` when
  normalized outcomes are equal or `["conflicting_identity",
  "conflicting_results"]` when they differ; duplicate/invalid declarations and
  fixed-id declaration bindings -> kind `"dependency"` with id duplicated id
  (or `"input:"+ref` for duplicate refs, or `"dependency:invalid"` for invalid
  entries), ref equal to id (null only for `dependency:invalid`), and
  reason_codes sorted from `dependency_duplicate_id`/`dependency_invalid_declaration`/
  `dependency_kind_unknown`. Duplicate obligation/criterion/receipt entries
  keep all raw entries in output deterministically (no first/last-wins drop)
  and affected obligations cannot be promoted to pass. Supplied fact arrays are
  authoritative; duplicates already collapsed by `bundle.ts` before
  `DetailedBundleFacts` (for example normalized receipt-by-id maps, recorded
  input dedupe and producer set lists) are NOT recoverable and are recorded as
  a documented limitation; shared producer identity across separate receipts
  is normal and is not a conflict.
- `consumer_authorization`: `{ status: "none", authorization:
  SEMANTIC_PROJECTION_AUTHORIZATION, note: "projection never grants approval,
  current eligibility, enforcement or consumer authorization" }`.
- Sanitization: module MUST locally implement bounded safe text matching the
  review-ready behavior (max 400 chars; redact absolute-path pattern and
  `javascript:`/`data:`/`vbscript:` active URIs; drop dangerous keys
  `__proto__`/`constructor`/`prototype`; use existing
  `sanitizeUntrustedText` for base escaping) and document/test drift coverage;
  `stableJson` requires fixed key order from the shapes above and sorted arrays,
  tested across input array permutations. No untrusted text is ever executed
  or used as an instruction; prototype keys in input are ignored.

## Non-Goals

- No runtime/CLI/verb/wrapper/script, evidence-contract/review-gate/
  implementation-receipt/context/bundle/review-ready behavior or output change;
  no new storage, database, index, daemon, graph engine, query DSL, check
  harness or second evidence kernel.
- No new JSON Schema family, schema/version bump, interchange envelope, bundle
  manifest/export/inspect change, APSD fields/repository change or conformance
  claim; no prompt/historical/glossary/ADR/policy/authority edit; no generated
  types/build step/bundler or new dependency/package/lockfile/CI change.
- No oracle/protected-property model invented outside existing source facts;
  no accepted-term promotion of unresolved working labels; no score, pass
  rate, single eligibility boolean or authority grant; no paid/model/network
  draw or tag/publication.

## Acceptance Criteria

1. `src/capabilities/evidence/semantic-projection.ts` is a pure effect-free
   strict TypeScript module exporting the exact Contract constants/closed
   vocabularies/role sources/reason codes/stable IDs/typed options and
   `buildSemanticProjection(facts, options)` with deterministic sanitized JSON;
   no CLI/wrapper/store/graph/schema/dependency/behavior change; typed
   `src/capabilities/evidence/semantic-projection.test.ts` compiles under
   strict tsc with representative `satisfies` types/type-level assertions, no
   casts/forbidden tokens and no lint baseline change; model-free tests cover
   untyped malformed options fail-closed without casts.
2. The projection maps existing subject/policy/spec/obligation/criterion/
   observation/predicate-result/receipt/input/producer/findings/unknowns/
   omissions/claim-comparison IDs to canonical source contracts, keeps the six
   `#121` role distinctions plus explicit `AcceptanceCriterion` mapping with
   closed label statuses and no glossary/fact changes, separates caller
   `Obligation` definitions from packet `AcceptanceCriterion` entries, decomposes
   receipt eligibility (validity/trust/bundle-level applicability/derived-
   grading/gate-not-projected/evidence-eligibility-not-supplied/authorization-
   none, invalid results never valid predicates), preserves unknown/
   not-applicable/failed/missing/stale/conflict/error/ineligible states with
   visible gaps, no aggregate score/single pass/eligibility boolean and no
   promoted conflicted identities.
3. Conservative affected-input closure covers fixed subject/policy/spec/tool,
   observed input refs and declared dependencies with exact stable IDs, closed
   kinds/states/reasons, declaration matching/digest/ref/invalid/duplicate
   rules, conflict scopes and documented unrecoverable collapse limits; exact
   scope/status precedence including integrity/findings/claim mismatches/
   required unknowns/informational omissions;
   `unaffected_preservation` preserved/not_preserved/unknown is not Evidence
   eligibility; `conservative_rerun_required` is independently stricter;
   unknown/partial/complete precedence and no inferred completeness are proven;
   semantic-only support is labeled disclosure-only and never deterministic
   proof or closure override.
4. `contracts/evidence/fixtures/semantic-projection.json`,
   `scripts/lib/evidence-semantic-projection.test.mjs` and
   `docs/evals/evidence-semantic-projection.md` prove the full case matrix
   (healthy/complete with all known kinds and declarations, unknown/partial
   scope, stale/mismatch/missing/unrelated, untrusted/lineage/invalidated/
   relabel/tamper/claim mismatch, outcome states, semantic-only/mixed/none/
   unknown support, conflicts/unrecoverable duplicates, empty/malformed valid
   facts and malformed JS options, determinism/sanitization/no-mutation), the
   new regression invariants (monotonic blocking, unrelated green
   insufficiency, invalidated evidence non-eligibility, unknown scope
   conservative) and existing `#123` properties unchanged/green; docs record
   exact model-free commands/results/counts/hashes/limits and
   closure tables; only the sanctioned README-hash entry in
   `scripts/lib/evidence-contract-typed.test.mjs` and the single contracts
   fixtures-count assertion (`24` -> `25`) in
   `scripts/lib/typescript-migration-rules.test.mjs` change; D3/D5/D8 counts/
   lists/provenance match measured boundaries.
5. Only the eleven declared files change (including the two sanctioned baseline
   updates above); no runtime/CLI/behavior/schema version/dependency/package/
   lock/CI/policy/authority/glossary/ADR/frozen fixture/E3/review-fixture/
   prompt rewrite or paid/model/network draw occurs; all declared gates pass,
   spec-check holds and this spec carries updated Results and
   `status: implemented`.

## Results

Implementation of the ten declared files is present and verified model-free on
macOS arm64 (Node `v24.22.3`, TypeScript `7.0.2`, `dependency-cruiser@18.9.1`,
`@swc/core@1.16.31`), except for one baseline-test conflict reported below.
Status remains `ready` because not every declared gate is green.

- `node --test scripts/lib/evidence-semantic-projection.test.mjs` -> exit 0
  (67 tests, 67 pass, 0 fail; 57 fixture cases plus constants/role/source/
  golden/determinism/sanitization/malformed/regression tests).
- `node --test src/capabilities/evidence/semantic-projection.test.ts` -> exit 0
  (5 tests, 5 pass, 0 fail).
- `node --test scripts/lib/evidence-contract-typed.test.mjs` -> exit 0 (12
  tests, 12 pass, only README hash entry changed).
- `node --test scripts/lib/evidence-review-ready.test.mjs` -> exit 0 (11/11).
- `node --test scripts/lib/evidence-bundle.test.mjs` -> exit 0 (16/16).
- `node --test scripts/lib/evidence-context.test.mjs` -> exit 0 (20/20).
- `node --test scripts/lib/evidence-contract.test.mjs` -> exit 0 (13/13).
- `node --test scripts/lib/evidence-vertical-journey.test.mjs` -> exit 0
  (4/4).
- `node --test scripts/lib/property-invariants.test.mjs` -> exit 0 (12/12;
  existing #123 invariants unchanged).
- `node --test scripts/lib/release-archive.test.mjs` -> exit 0 (16/16).
- `node --test scripts/lib/review-schema-parity.test.mjs` -> exit 0 (7/7).
- `node --test "src/**/*.test.ts"` -> exit 0 (20/20).
- `npm run --silent typecheck` -> exit 0.
- `npm run --silent lint:code` -> exit 0 (`85 findings across 60 files match 85
  explicit baseline entries; 0 new, 0 stale`).
- `npm run --silent boundaries` -> exit 0 (`188 modules, 600 dependencies
  cruised, 0 violations`; D3/D8/D5 synced to measured counts).
- `npm run --silent release:check` -> exit 0 (`consumer smoke ... checks 17;
  isolated HOME unchanged; workspace cleaned`).
- `node scripts/check-docs-assurance.mjs` -> exit 0 (7 documents, 2 SVG, 7
  Mermaid blocks, 3 advisory external links, 0 errors/warnings).
- `node scripts/check-catalog.mjs` -> exit 0 (20 checks, 4 profiles, 8
  intentional differences, 0 errors/warnings).
- `node scripts/check-evidence.mjs` -> exit 0 (6 documents, 0 errors/warnings).
- `node scripts/validate-skills.mjs --root skills` -> exit 0 (18 SKILL.md, all
  clear).
- `git diff --check` -> exit 0.
- `node --test scripts/lib/*.test.mjs` -> **exit 1**: one failing existing
  baseline test, `scripts/lib/typescript-migration-rules.test.mjs`
  ("legacy inventory, wrappers and dependency-cruiser exceptions match the
  baseline files"), asserts `contracts/**/fixtures` file count 24 while the
  Contract-mandated new fixture `contracts/evidence/fixtures/semantic-projection.json`
  makes it 25. That test is not in this spec's declared `files:` and the
  worker constraint forbids editing any other tracked file/existing test; editing
  it would also fail spec-check and AC-5. `npm run --silent selftest` fails via
  the same assertion (910 tests, 909 pass, 1 fail). This is a reported
  spec/scope blocker, not bypassed; see
  `docs/evals/evidence-semantic-projection.md`. Status stays `ready` until a
  human/spec decision adds the baseline-count update to scope.

## Open Questions

None.

## Accepted Risks

None.

## Prompt Notes

- Requirements: Add a pure read-only strict-TS semantic projection over
  existing `DetailedBundleFacts` (`peritia/evidence-semantic-projection/1`,
  contract 1.0.0) with exact Contract constants/role sources (six `#121`
  distinctions plus explicit AcceptanceCriterion mapping; accepted vs
  unresolved/decomposed closed label statuses; no glossary/fact changes),
  canonical ID mapping/stable IDs/section shapes, explicit closed state/
  outcome/disposition/reason vocabularies and no aggregate score, decomposed
  receipt eligibility with bundle-level applicability and invalid-result
  exclusion, semantic-support non-promotion disclosure-only, conservative
  affected-input closure with declaration binding/conflict/digest/scope/
  precedence rules and stricter independent conservative_rerun_required,
  conflict detection scope/limits, local mirror sanitization, fixed key order
  stable JSON, pure resilient typed facts/malformed JS options; add portable
  fixture, model-free and typed tests, README/evidence and D3/D5/D8 sync plus
  only the sanctioned README hash update in evidence-contract-typed test; no
  CLI/schema/store/graph/dependency/behavior/authority/history change.
- Entities: `DetailedBundleFacts` (manifest/packet/receipts/current/findings/
  claim findings/claim comparisons/unknowns/omissions/lineage/applicability/
  input_comparison/producers), `SEMANTIC_PROJECTION_SCHEMA`/version/
  authorization/boundary, seven `SEMANTIC_ROLE_SOURCES` entries,
  dependency kinds/states, support kinds, obligation dispositions/result
  outcomes/predicate-result states/applicability/closure/preservation/conflict
  vocabularies, 42-code closed `SEMANTIC_REASON_CODES`, stable IDs, typed
  options/defaults, dependency declarations, closure precedence, portable
  fixture, D3/D5/D8 counts.
- Approach: Read existing `bundle.ts` detailed facts and `review-ready.ts`
  existing disposition/applicability/invalidation/trust logic and existing
  property invariants/sanitizers; write exact Contract tables into README;
  define immutable typed input/option/output contracts and static role/kind/
  state/reason constants; implement pure deterministic projection reusing
  existing helpers without duplicating validation/precedence; add fixture and
  model-free/typed tests for full matrix/regressions; update evidence and
  D3/D5/D8 measured sync; run all gates; update Results/status; commit locally
  without push.
- Structure: `src/capabilities/evidence/semantic-projection.ts`,
  `src/capabilities/evidence/semantic-projection.test.ts`,
  `contracts/evidence/fixtures/semantic-projection.json`,
  `scripts/lib/evidence-semantic-projection.test.mjs`,
  `docs/evals/evidence-semantic-projection.md`,
  `contracts/evidence/README.md`,
  `scripts/lib/evidence-contract-typed.test.mjs` (only README hash entry),
  `scripts/lib/typescript-migration-rules.test.mjs` (only contracts
  fixtures-count assertion 24 -> 25), `docs/architecture.md`,
  `docs/diagrams/README.md`, this spec.
- Operations: Step 1 record baseline hashes/counts and inspect existing
  `DetailedBundleFacts`/review-ready behavior, fixture conventions, sanitizers
  and property tests. Step 2 define/implement Contract constants/types/IDs/
  helpers, projection sections, receipt decomposition, conflicts, closure,
  support annotations and sanitization. Step 3 add portable fixture and
  model-free/typed tests covering every case/state/role/closure/regression/
  determinism/sanitization/no-mutation/invalid-JS-option invariant and verify
  existing #123 properties/tests unchanged/green and update only the single
  contracts fixtures-count assertion 24 -> 25 in
  `typescript-migration-rules.test.mjs`. Step 4 update
  `contracts/evidence/README.md` and only its frozen hash in
  `evidence-contract-typed.test.mjs`, write evidence with exact commands/
  results/hashes/limits; run `npm run --silent boundaries` and sync D3/D5/D8
  docs from measured counts. Step 5 run every declared gate, update Results/
  status, commit locally without push.
- Norms: Model-free, deterministic, strict Node 24 erasable TypeScript, no
  `any`/casts/non-null/ts-ignore/ts-expect-error tokens even in comments, pure
  effect-free capability imports only, existing helpers reused, untrusted text
  sanitized with bounded local patterns, truthful counts/hashes/limits, no
  silent rehash/history rewrite, no unobserved claims, explicit unknowns never
  inferred complete.
- Safeguards: Never edit outside the eleven declared files (only sanctioned
  README-hash entry in evidence-contract-typed test and single contracts
  fixtures-count assertion 24 -> 25 in typescript-migration-rules test); never
  alter glossary/ADR/policy/history/frozen fixtures/E3/review fixtures/prompts/
  existing tests other than those entries; never add CLI/verb/wrapper/store/graph/schema/
  interchange/dependency/package/CI/behavior/authority change; never promote
  unresolved role labels or `fact`, claim semantic support is deterministic
  proof, infer eligibility from structure/storage/export/relabel, treat
  unrelated green evidence as obligation support, reuse review-ready packet-
  criterion fallback as Obligation, or claim completeness when scope/inputs/
  current/lineage/findings/unknowns are unknown/blocking; stop and report a
  blocker rather than bypassing constraints.
- Tests: Existing/new contract/bundle/context/review-ready/vertical-journey/
  property/release/review-schema suites; semantic projection fixture matrix and
  exact constants/role/state/closure/reason-code/stable-ID/conflict/support/
  determinism/sanitization/no-mutation/malformed-JS-option checks; typed
  projection compile/runtime/type assertions; #123 property invariants
  unchanged/green plus new regressions for monotonic blocking, unrelated green
  insufficiency, invalidated non-eligibility/relabel/export, unknown scope
  conservative; full lib/typed suites; typecheck; lint:code zero new/no
  baseline change; boundaries with measured D3/D5/D8 sync; release:check;
  docs-assurance; catalog; evidence; validate-skills; selftest; spec-check.
