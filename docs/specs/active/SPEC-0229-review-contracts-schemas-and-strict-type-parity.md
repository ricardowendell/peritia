---
id: SPEC-0229
title: ReviewPacket, ReviewFindings and ReviewVerdict schemas and strict-TypeScript parity
status: implemented
priority: high
profile: feature
milestone: V2.33.0
task: TASK-254
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-23
updated_at: 2026-12-23
source_docs:
  - backlog/tasks/task-254 - contracts-ReviewPacket-Findings-Verdict-JSON-Schema-and-strict-TypeScript-parity.md
  - https://github.com/ricardowendell/peritia/issues/106
  - https://github.com/ricardowendell/peritia/issues/121
  - docs/decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md
  - docs/decisions/ADR-0003-portable-review-gate.md
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/analysis/architecture/contract-semantic-refresh.md
  - docs/analysis/architecture/schema-tooling-spike.md
  - contracts/review/README.md
  - contracts/review/fixtures/healthy-diff.json
  - contracts/evidence/evidence.schema.json
  - contracts/evidence/bundle.schema.json
  - src/capabilities/evidence/review-gate.ts
  - scripts/lib/review-gate.test.mjs
  - scripts/lib/assurance-domain-typed.test.mjs
  - docs/evals/review-schema-parity.md
depends_on: []
blocks: []
files:
  - docs/specs/active/SPEC-0229-review-contracts-schemas-and-strict-type-parity.md
  - contracts/review/review-packet.schema.json
  - contracts/review/review-findings.schema.json
  - contracts/review/review-verdict.schema.json
  - scripts/lib/fixtures/review-schema-parity.json
  - contracts/review/README.md
  - src/capabilities/evidence/review-gate.ts
  - src/capabilities/evidence/review-contracts.test.ts
  - scripts/lib/review-schema-parity.test.mjs
  - docs/evals/review-schema-parity.md
tests:
  - node --test scripts/lib/review-schema-parity.test.mjs
  - node --test scripts/lib/review-gate.test.mjs
  - node --test scripts/lib/review-collector.test.mjs
  - node --test scripts/lib/assurance-domain-typed.test.mjs
  - node --test scripts/lib/release-archive.test.mjs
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
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0229-review-contracts-schemas-and-strict-type-parity.md --base HEAD~1
---

# SPEC-0229: ReviewPacket, ReviewFindings and ReviewVerdict schemas and strict-TypeScript parity

> **V2.33.0 F3 Review schema/strict-type slice under `ADR-0017`.** Publish
> versioned JSON Schema 2020-12 files for `ReviewPacket`, `ReviewFindings` and
> `ReviewVerdict`, export matching strict TypeScript artifact types from the
> existing pure review gate owner, and add differential/golden parity tests and
> evidence. Keep `ReviewGateDecision` as a documented strict-TypeScript/runtime
> contract for now; leave E3, frozen review fixtures, runtime behavior, CLI,
> dependencies and authority unchanged.

## Purpose

`ADR-0017` retains F1/F2 and queues F3 ReviewPacket/ReviewFindings/
ReviewVerdict as the next versioned schema and strict-type slice. The pure
review gate and its 13 frozen fixtures already validate these artifacts at
runtime, but no published JSON Schema or exported strict TypeScript artifact
types exist. This slice adds the structural schemas and types while keeping the
four validation layers separate: JSON Schema owns structural shape only;
runtime validators own cross-field semantics (digests, bindings, positional AC
ids, unique ids, coverage/finding rules); caller context owns trust; gate policy
owns decisions. No behavior, CLI, dependency or authority changes.

## User Outcome

A consumer can validate ReviewPacket, ReviewFindings and ReviewVerdict JSON
against three versioned `1.0.0` JSON Schema 2020-12 files and use matching
strict TypeScript artifact types from the existing `review-gate.ts` owner.
Model-free parity tests prove all 13 frozen review fixtures are schema-valid and
runtime-valid, structural negatives fail both schema and runtime, documented
semantic-only boundaries stay schema-valid/runtime-invalid, and E3/frozen
fixtures remain byte-identical. Documentation/evidence records exact commands,
results, schema ownership, compatibility rules and honest limits; no runtime
dependency or ReviewGateDecision schema is introduced.

## Scope

- The implementation MUST publish versioned JSON Schema 2020-12 files
  `contracts/review/review-packet.schema.json`, `review-findings.schema.json`
  and `review-verdict.schema.json` with `$id` values matching
  `https://peritia.dev/contracts/review/1.0.0/<file>` and `schema_version`
  constraint `"1.0.0"`, closed objects (`additionalProperties: false` at every
  closed level), required fields, enums, digest patterns, non-empty strings,
  array/item bounds and all structural rules expressible from the existing
  `validatePacket`, `validateFindings` and `validateVerdict` behavior: empty
  arrays are allowed for `diff.files`, `checks`, `evidence`, `exceptions`,
  `findings.findings`, `criteria_coverage`, and optional `finding_ids`,
  `criteria_coverage.evidence_refs` and `criterion_refs`, while `spec.scope`,
  `exception.scope` and `finding.evidence_refs` require `minItems: 1` (parity
  cases cover at least one empty-allowed and one non-empty-required array).
  The `criterion_refs`-or-`rule_ref` requirement is structural (schema `anyOf`
  and runtime reject). Timestamp fields MUST use structural `type: "string"`
  (`created_at`) and `type: ["string", "null"]` (`expires_at`); runtime
  parseability via `Date.parse` is explicitly runtime-owned, so unparseable
  strings are documented schema-valid/runtime-invalid boundary cases and no
  schema-invalid/runtime-valid ISO-pattern divergence is introduced.
- The implementation MUST NOT duplicate evidence receipt definitions inside
  the packet schema: `packet.evidence` is structurally an array of objects, and
  embedded receipt structure remains owned by `contracts/evidence/evidence.schema.json`
  and the runtime evidence contract; document this boundary explicitly.
- The implementation MUST export strict TypeScript artifact types from
  `src/capabilities/evidence/review-gate.ts` matching the three schemas
  (`ReviewPacket`, `ReviewFindings`, `ReviewVerdict` and nested
  subject/spec/criterion/check/exception/finding/coverage types as needed),
  with additive type-only declarations: no new runtime export keys, no new
  imports beyond the allowed `["./contract.ts","./eligibility.ts","node:crypto"]`
  set, no behavior/wrapper change, and no forbidden `any`/`as`/non-null/
  `@ts-ignore`/`@ts-expect-error` tokens even in comments (existing typed-
  domain tests assert exact exports/imports and token absence).
- The implementation MUST add
  `scripts/lib/fixtures/review-schema-parity.json` (placed under the excluded
  `fixtures/` tree so it does not enter the runtime release archive) with a
  versioned deterministic set of focused differential cases covering valid
  artifacts, structural negatives (unknown/missing fields, wrong versions,
  types/enums/patterns/minItems, criterion_refs-or-rule_ref) and documented
  semantic boundaries (positional AC ids, duplicate check/finding/coverage ids,
  digest mismatches, packet/findings/verdict bindings, unparseable timestamp
  strings) with expected `schema_valid`, `runtime_valid`, runtime codes and
  boundary labels.
- The implementation MUST add `scripts/lib/review-schema-parity.test.mjs` with a
  model-free test-only JSON Schema reader (no new dependency) that fails closed
  on unsupported JSON Schema keywords, proving all 13 frozen
  `contracts/review/fixtures/*.json` packet/findings/verdict artifacts are
  schema-valid and runtime-valid; every parity case matches expected
  schema/runtime results and codes; schema `$id`/required/closed-object/enums
  include runtime constants (`SCHEMA_VERSION`, `SEVERITIES`, `VERDICT_STATES`,
  `COVERAGE_STATUSES`, `EVIDENCE_BASES`) and boundary comments are present,
  including the allowed-empty versus minItems rules; a deliberate structural
  negative/mutation fails both schema and runtime; frozen fixture/E3 hashes
  remain unchanged; the parity test asserts the package dependency map is
  unchanged and no schema-validator import was added (package/lock immutability
  is otherwise guaranteed by the declared-file scope and spec-check), and no
  runtime schema dependency or package/lock change is introduced.
- The implementation MUST add `src/capabilities/evidence/review-contracts.test.ts`
  strict-TS compile/runtime checks constructing representative typed
  `ReviewPacket`, `ReviewFindings` and `ReviewVerdict` values and validating
  them through the existing typed owner, and exact required/optional key-set
  and enum type-level assertions per artifact against runtime constants
  (non-trivial equality type, not `T extends T`; schema enumeration assertions
  stay in the parity test). It MUST pass `lint:code` with zero new diagnostics
  and no baseline change (prefer `satisfies`/type-level assertions, not casts).
  Handwritten types (not generated) are recorded as an explicit limit.
- The implementation MUST update `contracts/review/README.md` to document the
  three schema files, `$id`/version/unknown-field rules, exported TS types
  (import type from `src/capabilities/evidence/review-gate.ts`; the `.mjs`
  wrapper cannot re-export erased types), structural-versus-semantic/contextual/
  policy ownership, schema limits (timestamp parseability, positional AC ids,
  unique ids, digest/binding checks) and `ReviewGateDecision` remaining
  runtime-contract-only; and MUST record exact model-free commands/results/
  counts/hashes/limits in `docs/evals/review-schema-parity.md`.
- The implementation MUST NOT add a `ReviewGateDecision` schema, modify the 13
  frozen review fixtures or E3 corpus, change runtime validator/gate/collector/
  CLI behavior, add a JSON Schema/runtime dependency or generation step, change
  policy/authority, or alter files outside the ten declared files (the new
  `scripts/lib/fixtures/review-schema-parity.json` is an allowed new fixture,
  not a modification of a frozen fixture).
- The implementation MUST update this spec's Results and status to implemented
  only after all declared gates pass in the worktree.

## Non-Goals

- No runtime/CLI/gate/collector behavior change, schema version bump, fixture
  rewrite, E3 modification, new code dependency, runtime schema validator or
  generated types/build step; #108 schema tooling remains no-adopt.
- No ReviewGateDecision schema, no ImplementationContract/Receipt schema
  (next F4 slice), no implementation/semantic-closure/StyleSeed migration work,
  no new policy/authority/trust uplift, docs README or architecture rule change,
  paid/model/network draw or tag/publication.

## Acceptance Criteria

1. `contracts/review/review-packet.schema.json`,
   `review-findings.schema.json` and `review-verdict.schema.json` exist as
   versioned 1.0.0 JSON Schema 2020-12 contracts with correct `$id`s, closed
   structural rules matching runtime structural validation, no duplicated
   evidence-receipt schema, and documented `$comment`/README separation of
   structural versus semantic/contextual/policy checks.
2. `src/capabilities/evidence/review-gate.ts` exports strict TypeScript types
   for the three artifacts and nested records with zero runtime/export behavior
   change; new typed `src/capabilities/evidence/review-contracts.test.ts`
   compiles under strict tsc and validates representative typed artifacts
   through the existing owner.
3. `scripts/lib/fixtures/review-schema-parity.json` and
   `scripts/lib/review-schema-parity.test.mjs` prove all 13 frozen review
   fixtures (39 artifacts) are schema-valid/runtime-valid, structural negatives
   fail both, semantic-only boundaries are schema-valid/runtime-invalid with
   exact codes (including unparseable timestamp strings), schema reader fails
   closed on unsupported keywords, schema enums/required fields include runtime
   constants, schema ids/definitions are non-vacuous, a deliberate mutation
   fails, no dependency is added, and E3/frozen hashes stay unchanged.
4. `contracts/review/README.md` and `docs/evals/review-schema-parity.md` record
   schema ownership, compatibility/unknown-field/version rules, validation-layer
   boundaries, handwritten-types-not-generated limit, ReviewGateDecision
   deferral, exact model-free commands/results/counts/hashes/limits and no
   unobserved external/conformance claims.
5. Only the ten declared files change; no runtime/CLI/gate/collector behavior,
   frozen review fixture/E3, package/lock/CI/policy/authority/dependency/history
   edit or paid/network draw occurs (the new parity fixture is allowed); all
   declared gates pass, spec-check holds and this spec carries updated Results
   and `status: implemented`.

## Open Questions

None.

## Accepted Risks

None.

## Prompt Notes

- Requirements: Publish JSON Schema 2020-12 for ReviewPacket/Findings/Verdict
  under contracts/review, export matching strict TS types from review-gate.ts
  without behavior change, add schema-parity fixture/test-only reader against
  all 13 frozen fixtures and structural/semantic boundary cases, update
  README/evidence; keep ReviewGateDecision runtime-contract-only and change no
  runtime/dependency/fixture/E3/authority.
- Entities: ReviewPacket, ReviewFindings, ReviewFinding, ReviewVerdict,
  criteria_coverage, schema_version 1.0.0, digest patterns, structural schema
  rules, cross-field semantic boundaries (positional AC ids, unique IDs,
  digest and binding checks, parseable timestamps), ReviewGateDecision deferral,
  frozen review fixtures/E3 hashes, test-only schema reader.
- Approach: Read current runtime validators and fixtures; enumerate
  structural rules expressible in JSON Schema and semantic boundaries that
  remain runtime-owned; write the three schemas, TS types and focused parity
  fixture/test; verify all fixtures and negative/boundary cases; update docs/
  evidence; run all declared gates; no dependency/tooling adoption.
- Structure: three `contracts/review/*.schema.json`,
  `scripts/lib/fixtures/review-schema-parity.json`, `contracts/review/README.md`,
  `src/capabilities/evidence/review-gate.ts`,
  `src/capabilities/evidence/review-contracts.test.ts`,
  `scripts/lib/review-schema-parity.test.mjs`,
  `docs/evals/review-schema-parity.md`, this spec.
- Operations: Step 1 record baseline hashes of the 13 frozen fixtures/E3 and
  existing review-gate test hashes. Step 2 write schemas/types and focused
  parity fixture/negative boundary cases (timestamp fields type-string only;
  parseability runtime-owned). Step 3 write fail-closed test-only schema reader
  and parity tests against all fixtures/cases, with mutation/non-vacuity,
  exact key-set type assertions and frozen-hash/no-dependency checks. Step 4
  update README/evidence, run all declared gates (including lint:code zero new
  diagnostics), update Results/status, commit locally without push/tag.
- Norms: Model-free, deterministic, strict TS/type-only additive edits, closed
  structural schemas with exact empty-allowed/minItems rules, explicit layer
  separation, no new dependency/generation, no frozen review fixture/E3
  changes, truthful commands/counts/limits.
- Safeguards: Never edit outside the ten declared files; never add runtime
  schema dependency/generated types or change runtime behavior/authority/policy;
  never modify frozen review fixtures/E3 or rewrite history; do not add
  ReviewGateDecision/Implementation schemas; the new parity fixture is allowed;
  stop and report a blocker rather than bypassing constraints.
- Tests: Schema id/structure/closed-object checks; 13-fixture x3 artifact schema
  and runtime parity; structural negatives fail both; semantic boundaries
  (including unparseable timestamp strings/runtime parseability) schema-valid/
  runtime-invalid with codes; empty-allowed vs minItems cases; mutation negative
  control; frozen fixture/E3/test hashes; dependency-map/no-validator-import
  check; typed TS artifact compile/runtime/key-set/enum test; full focused/full
  suites, tsc, lint:code, boundaries, release:check, docs-assurance, catalog,
  evidence, validate-skills, selftest, spec-check.

## Results

Implemented within exactly the ten declared files; no runtime/CLI/gate/collector
behavior change, schema version bump, dependency/package/lockfile/CI/policy/
authority edit, frozen review fixture/E3 rewrite, generation/build step or
ReviewGateDecision/Implementation schema occurred.

- **Published schemas:** `contracts/review/review-packet.schema.json`
  (`$id` `https://peritia.dev/contracts/review/1.0.0/review-packet.schema.json`),
  `review-findings.schema.json` and `review-verdict.schema.json` are JSON Schema
  2020-12 with `schema_version` `const` `"1.0.0"`, closed objects
  (`additionalProperties: false`) at every closed level, exact required/optional
  keys matching the runtime key lists, digest pattern
  `^sha256:[a-f0-9]{64}$`, enums equal to `SCHEMA_VERSION`/`SEVERITIES`/
  `VERDICT_STATES`/`COVERAGE_STATUSES`/`EVIDENCE_BASES`, all structural bounds
  expressible from `validatePacket`/`validateFindings`/`validateVerdict`
  (empty-allowed arrays for `diff.files`, `checks`, `evidence`, `exceptions`,
  `findings.findings`, `criteria_coverage`, `finding_ids`,
  `criteria_coverage.evidence_refs`, `criterion_refs`; `minItems: 1` for
  `spec.scope`, `exception.scope`, `finding.evidence_refs`, `spec.criteria`,
  present `accepted_bases`; structural `criterion_refs`-or-`rule_ref` `anyOf`).
  Timestamps are structural `type: "string"` (`created_at`) and
  `["string", "null"]` (`expires_at`) only with `$comment` documenting runtime
  `Date.parse` ownership. `packet.evidence` is an array of open objects only;
  receipt structure is not duplicated and remains owned by
  `contracts/evidence/evidence.schema.json` and the runtime evidence contract.
  Root `$comment`s document structural versus semantic/contextual/policy limits
  and the `ReviewGateDecision` deferral.
- **Strict TypeScript parity:** `src/capabilities/evidence/review-gate.ts`
  exports type-only `ReviewPacket`, `ReviewFindings`, `ReviewVerdict` and
  nested `ReviewSubject`, `ReviewCriterion`, `ReviewSpec`, `ReviewDiff`,
  `ReviewCheck`, `ReviewException`, `ReviewEmbeddedEvidence`, `ReviewFinding`
  and `ReviewCriteriaCoverage`; no new runtime export key, import specifier
  (imports remain `./contract.ts`, `./eligibility.ts`, `node:crypto`) or
  behavior changed. New `src/capabilities/evidence/review-contracts.test.ts`
  constructs representative typed artifacts with `satisfies`, validates them
  through the existing owner (2 tests pass) and pins exact required/optional key
  sets and enum unions to runtime constants with non-trivial equality type
  assertions; no casts or forbidden tokens.
- **Parity fixture/test:** `scripts/lib/fixtures/review-schema-parity.json`
  (under the excluded `fixtures/` tree, outside `contracts/review/`) contains
  50 versioned deterministic cases (19 schema-valid, 9 runtime-valid, 40
  structural parity, 10 semantic schema-valid/runtime-invalid boundaries:
  positional AC id, duplicate check/finding/coverage ids, digest mismatch,
  packet/findings/verdict bindings, unparseable `created_at`/`expires_at`).
  `scripts/lib/review-schema-parity.test.mjs` uses a model-free test-only
  fail-closed JSON Schema reader with no dependency and proves: schema
  metadata/closed objects/enums/boundaries; all 13 frozen fixtures x 3 = 39
  artifacts schema-valid and runtime-valid; all 50 parity cases match expected
  `schema_valid`/`runtime_valid`/`runtime_codes`/`boundary`; empty-allowed versus
  `minItems` rules; non-vacuous mutation negative (weakened schema accepts the
  mutation); fail-closed reader on unsupported keywords/external refs; frozen
  fixture/E3/test hashes unchanged; package dependency map unchanged and no
  schema-validator import added. 7 tests pass.
- **Docs:** `contracts/review/README.md` documents the three schemas,
  `$id`/version/unknown-field rules, type-only imports from the `.ts` owner
  (the `.mjs` wrapper cannot re-export erased types), structural versus
  semantic/contextual/policy ownership, schema limits and `ReviewGateDecision`
  remaining runtime-contract-only. `docs/evals/review-schema-parity.md` records
  exact model-free commands/results/counts/hashes, parity matrix, boundary
  description, handwritten-not-generated limit, deferral, release archive
  effect (schemas ship; parity fixture/test excluded) and honest limits.

Model-free gates observed in this worktree (Node `v24.22.3`, npm `11.19.1`,
Git `2.56.1`, Darwin 27.2.0 arm64; base `7f09781`): focused
`review-schema-parity` 7 pass, `review-gate` 18 pass, `review-collector` 22
pass, `assurance-domain-typed` 7 pass, `release-archive` 16 pass, typed
`review-contracts` 2 pass, `node --test scripts/lib/*.test.mjs` 829 pass;
`npm run --silent typecheck` exit 0; `npm run --silent lint:code` exit 0 (85
baseline findings across 56 files, 0 new, 0 stale); `npm run --silent
boundaries` exit 0 (186 modules, 595 dependencies, 0 violations); `npm run
--silent release:check` exit 0 (consumer smoke checks 17); `check-docs-assurance`
exit 0 (7 docs, 2 SVG, 7 Mermaid, 3 advisory external links, 0/0);
`check-catalog` exit 0 (20 checks, 4 profiles, 8 intentional differences);
`check-evidence` exit 0 (6 documents, 0/0); `validate-skills --root skills` exit
0 (18 SKILL.md, all clear); `npm run --silent selftest` exit 0 (eval check 137
cases/135 runnable/2 manual/135 staged; eval-lab 575; lib 829; bootstrap 90;
staleness 7; rust-luminary 4; typed 13; sensor parity 2/2); `git diff --check`
exit 0; `spec-check --base 7f09781` contract holds on the committed ten-file
change. `node_modules` was provisioned locally/offline and is ignored;
`package.json`/`package-lock.json` and all frozen fixtures/E3 remain unchanged.
No paid/model/network draw occurred.
