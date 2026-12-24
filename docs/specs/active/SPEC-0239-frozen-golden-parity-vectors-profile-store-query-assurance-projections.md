---
id: SPEC-0239
title: Frozen golden parity vectors for profile, evidence-store query and assurance projections
status: implemented
priority: high
profile: feature
milestone: V2.33.0
task: TASK-264
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-24
updated_at: 2026-12-24
source_docs:
  - backlog/tasks/task-264 - architecture-frozen-golden-parity-vectors-for-profile-evidence-store-query-and-assurance-projections.md
  - https://github.com/ricardowendell/peritia/issues/106
  - docs/analysis/architecture/tier-2-contract-parity-audit.md
  - docs/decisions/ADR-0016-strict-typescript-target-for-maintained-runtime.md
  - docs/decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md
  - src/capabilities/profiles/model.ts
  - src/capabilities/profiles/resolver.ts
  - src/capabilities/profiles/discovery.ts
  - src/capabilities/profiles/first-run.ts
  - src/capabilities/evidence/store.ts
  - src/capabilities/evidence/context.ts
  - src/capabilities/evidence/assurance-projection.ts
  - docs/evals/capability-profiles.md
  - docs/evals/evidence-store.md
  - docs/evals/evidence-assurance.md
  - docs/evals/capability-discovery.md
  - docs/evals/first-run.md
  - docs/evals/evidence-context.md
  - docs/evals/evidence-review-ready.md
depends_on: []
blocks: []
files:
  - docs/specs/active/SPEC-0239-frozen-golden-parity-vectors-profile-store-query-assurance-projections.md
  - scripts/lib/fixtures/capability-profile-parity.json
  - scripts/lib/capability-profile-parity.test.mjs
  - docs/evals/capability-profile-parity.md
  - scripts/lib/fixtures/evidence-store-query-parity.json
  - scripts/lib/evidence-store-query-parity.test.mjs
  - docs/evals/evidence-store-query-parity.md
  - scripts/lib/fixtures/evidence-assurance-parity.json
  - scripts/lib/evidence-assurance-parity.test.mjs
  - docs/evals/evidence-assurance-parity.md
tests:
  - node --test scripts/lib/capability-profile-parity.test.mjs
  - node --test scripts/lib/evidence-store-query-parity.test.mjs
  - node --test scripts/lib/evidence-assurance-parity.test.mjs
  - node --test scripts/lib/profile-resolver.test.mjs
  - node --test scripts/lib/capability-discovery.test.mjs
  - node --test scripts/lib/first-run.test.mjs
  - node --test scripts/lib/evidence-store.test.mjs
  - node --test scripts/lib/evidence-store-io.test.mjs
  - node --test scripts/lib/evidence-context.test.mjs
  - node --test scripts/lib/evidence-assurance.test.mjs
  - node --test scripts/lib/evidence-review-ready.test.mjs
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
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0239-frozen-golden-parity-vectors-profile-store-query-assurance-projections.md --base HEAD~1
---

# SPEC-0239: Frozen golden parity vectors for profile, evidence-store query and assurance projections

> **V2.33.0 Tier 2 gap slices S6 + S7 + S8 under `ADR-0017` from `SPEC-0233`.**
> Add frozen golden fixture/parity-test/evidence sets for the existing strict-TS
> `F6 CapabilityProfile/resolver/discovery/first-run`, `F17 Evidence
> store/query/context` and `F18 Assurance/review-ready assurance projection`
> owners, pinning deterministic outputs/digests/read-only boundaries without
> any runtime/type/version/behavior/schema/dependency/authority change.

## Purpose

`SPEC-0233` recorded `F6` (gap P6/S6: no frozen golden observation/resolution/
discovery/first-run vectors), `F17` (gap P7/S7: no frozen golden store/query
projection vector) and `F18` (gap P8/S8: assurance projection lacks frozen
golden fixture/digest vector while review-ready has one). These are non-legacy
strict-TS families whose behavior/tests already exist; bounded closing of the remaining
parity gap with frozen synthetic golden vectors closes the audit gaps without
new schemas or production changes.

## User Outcome

Maintainers have three frozen synthetic golden fixtures and model-free parity
tests pinning exact profile/resolver/discovery/first-run outputs/digests,
store/query/context projections and assurance projection JSON/digests through
the existing typed owners (and, for F17/F18, existing readable facades/compositions as applicable; F6 has no scripts/lib wrapper), plus evidence pages recording
exact commands/counts/hashes/limits; existing behavior/versions/schemas/
fixtures and authority boundaries remain unchanged.

## Scope

- The implementation MUST add F6 frozen golden
  `scripts/lib/fixtures/capability-profile-parity.json` and model-free
  `scripts/lib/capability-profile-parity.test.mjs` covering fixed synthetic
  observation/profile/resolution/discovery/first-run vectors with exact
  expected outputs/digests/ordering, determinism, no input mutation, fixture
  SHA-256/case count and fail-closed drift/mutation checks against existing
  strict-TS owners (`model/resolver/discovery/first-run.ts`) and the read-only
  top-level CLI entry points (`scripts/{capability-profile,capability-discovery,profile-init,project-doctor}.mjs`)
  only where a vector uses them, with no temp/global state leakage.
- The implementation MUST add F17 frozen golden
  `scripts/lib/fixtures/evidence-store-query-parity.json` and model-free
  `scripts/lib/evidence-store-query-parity.test.mjs` covering fixed synthetic
  store/query/context vectors with exact expected projection/output/digests,
  ordering, determinism, no input/state mutation, read-only/query-only/
  authority boundaries, fixture SHA-256/case count and fail-closed drift/
  mutation checks against existing strict-TS store/context owners and wrappers,
  using temp-only workspaces cleaned in `finally` where effects/reads are
  exercised.
- The implementation MUST add F18 frozen golden
  `scripts/lib/fixtures/evidence-assurance-parity.json` and model-free
  `scripts/lib/evidence-assurance-parity.test.mjs` covering fixed synthetic
  assurance projection input facts with exact expected projection JSON/text/
  digests/truncation/required-unknown behavior, determinism, no input mutation,
  `query_only: true`/`enforce_eligible: false`/`authorization ===
  ASSURANCE_AUTHORIZATION` boundary, fixture SHA-256/case count and fail-closed
  drift/mutation checks against the existing strict-TS
  `src/capabilities/evidence/assurance-projection.ts` owner
  (`buildAssuranceProjection`/`renderAssuranceMarkdown`) and, only if a
  composition vector is included, `scripts/lib/evidence-assurance.mjs` over
  `queryEvidence` in a temp workspace; `review-ready.ts`, its composition,
  existing tests and `contracts/evidence/fixtures/review-ready-cross-repo.json`
  stay unchanged and are covered only by the unchanged existing focused suite,
  not re-covered here.
- The implementation MUST create evidence pages
  `docs/evals/capability-profile-parity.md`,
  `docs/evals/evidence-store-query-parity.md` and
  `docs/evals/evidence-assurance-parity.md` recording pinned baseline/host/tool
  versions, exact model-free commands/results/counts, fixture paths/SHA-256/
  case matrices, existing focused test results, parity/determinism/negative
  observations and honest limits (synthetic fixtures/temp workspaces only; no
  live external consumer, network/model/paid draw, behavior/schema/authority
  change or statistical claim).
- The implementation MUST keep all existing production source/tests/fixtures/
  docs unchanged; fixtures live under `scripts/lib/fixtures/` (no contracts
  fixture-count change), tests use existing modules only and, because lint:code only scans
  `src/**/*.ts`, MUST self-assert source-token absence in the new `.mjs` test
  files for the repo forbidden set (`any`, `as` assertions, non-null `!`,
  `@ts-ignore`/`@ts-expect-error` even in comments); all new fixtures are
  synthetic with an in-test scan rejecting secrets/absolute-path literals
  (`/Users`, `/home`, `/tmp`, `/private`, `/etc`) and expected outputs remain
  root-independent.
- The implementation MUST NOT change runtime/CLI/validator/gate/collector/
  reviewer/evidence/profile/store/first-run behavior, schemas, versions,
  frozen fixtures/E3/review fixtures/prompts/history/glossary/ADRs/policy/
  authority, package/lockfile/CI or dependencies; no new formal schema/schema
  tooling/generated types/build step/new CLI/store/graph/kernel/authority or
  paid/model/network draw; only the ten declared files may change.
- The implementation MUST update this spec's Results and `status: implemented`
  only after all declared gates pass in the worktree.

## Non-Goals

- No runtime/type/version/behavior/output/digest/CLI/schema/fixture rewrite/
  authority/policy change, no new formal JSON Schema or schema tooling, no
  generated types/build step, no new dependency/package/CI, no production
  module/helper extraction, no new CLI/store/graph/DB/CAS/daemon and no paid/
  model/network draw.

## Contract

### Fixtures, tests and evidence

Each fixture has a versioned schema tag and fixed synthetic inputs/case ids with
exact expected outputs/digests; each test pins exact fixture SHA-256 and case
count constants, schema tag/version, asserts exact deep-equal results/order/
determinism/no input mutation (deep compare before/after), rejects secrets/
absolute-path literals in fixture text, checks root-independent expected
outputs, clean temp directories in `finally`, imports existing owner/facade
modules without production edits, and includes a matrix self-scan for forbidden
tokens (`any`, `as`, non-null `!`, `@ts-ignore`/`@ts-expect-error`) in its own
source. Non-vacuous drift failure is mechanical: deep-copy a loaded expected
vector in memory and/or mutate one expected field/digest/case count/schema
version in a temp copy, and assert the comparison fails while the repository
fixture remains untouched.

Minimum case matrix:

- **F6:** `parseProfile` accept/reject (wrong version, unknown field);
  `resolveCapabilityProfile` deterministic plan/digest with a blocked required
  gate and a pin/observation state; `applyCapabilityPlan` idempotence;
  `discoverCapabilities`/`listCapabilities`/`showCapability`/
  `doctorCapabilities`; `buildFirstRunProfile` defaults/override;
  `projectDoctor` filtered digest; input facts (including `ObservedState`) not
  mutated.
- **F17:** `store.ts` classification/digest -> `decidePublication`/
  `planGitignoreUpdate`/`buildCleanupPlan` vectors; `publishReviewPacket` ->
  `loadStoredReviewPacket` round-trip in an isolated temp project cleaned in
  `finally`; `queryEvidence` `status`/`list`/`show`/`explain`/`pending`/
  `context` deterministic outputs with `query_only: true`, no-mutation checks
  and temp-only workspaces.
- **F18:** `buildAssuranceProjection({pending, context})` over fixture
  `QueryResult`-shaped facts: clean exit 0, findings exit 1, default `8192`
  cap, truncation with `omitted_refs`/`budget.truncated`, tiny cap
  `cap_exceeded_by_required_unknowns: true`/`required_unknowns_preserved`,
  JSON/Markdown/SHA-256 expectations, `query_only: true`,
  `enforce_eligible: false`, `authorization === ASSURANCE_AUTHORIZATION`, and
  fixture facts not fabricating caller authorization.

Evidence pages record exact commands/results/counts/fixture hashes/matrix/
existing-suite counts and honest limits. All fixtures remain under
`scripts/lib/fixtures/`.

## Open Questions

None.

## Accepted Risks

None.

## Prompt Notes

- Requirements: add three frozen synthetic golden fixtures + model-free parity
  tests for F6 profile/resolver/discovery/first-run, F17 store/query/context
  and F18 assurance projection, pinning exact outputs/digests/order/
  determinism/no-mutation/authority boundaries, fixture SHA-256/case count and
  non-vacuous drift failure; add three evidence pages with exact commands/
  results/counts/hashes/limits; existing source/tests/fixtures unchanged; ten
  declared files, no behavior/schema/version/dependency/authority/policy/history/
  paid/model/network change.
- Entities: F6 profile model/resolver/discovery/first-run outputs/digests;
  F17 evidence store/query/context projections/outputs/digests and temp
  workspace; F18 assurance projection JSON/text/digests/truncation/
  required_unknowns/query_only/enforce_eligible/authorization; fixtures/tests/
  evidence pages.
- Approach: capture exact current outputs/digests from existing strict-TS
  owners; build frozen fixtures/tests with drift negatives; write evidence;
  run gates; update Results/status; commit locally.
- Structure: spec, three fixture/test pairs, three evidence pages.
- Operations: Step 1 baseline/capture outputs/hashes; Step 2 F6 fixture/test;
  Step 3 F17 fixture/test; Step 4 F18 fixture/test + evidence; Step 5 gates/
  Results/status/local commit.
- Norms: Model-free deterministic truthful counts/hashes/citations, strict
  test tokens no casts/any/forbidden, no production changes/history rewrite,
  honest limits.
- Safeguards: Only ten declared files; never change production behavior/
  versions/existing tests/fixtures/schema/policy/authority; stop/report blocker
  rather than bypass.
- Tests: three new parity tests, existing F6/F17/F18 focused suites, full lib/
  selftest, typecheck, lint:code, boundaries, release:check, docs/catalog/
  evidence/skills, spec-check.

## Acceptance Criteria

1. F6 golden fixture/test pins exact observation/profile/resolution/discovery/
   first-run outputs/digests/order/determinism/no-mutation, fixture hash/case
   count and non-vacuous drift failure without changing existing owners/tests.
2. F17 golden fixture/test pins exact store/query/context outputs/digests/
   ordering/read-only-query-only boundaries/determinism/no-mutation, fixture
   hash/case count and non-vacuous drift failure with temp cleanup.
3. F18 golden fixture/test pins exact assurance projection JSON/text/digests/
   truncation/required unknowns/authority flags/determinism/no-mutation,
   fixture hash/case count and non-vacuous drift failure without rewriting the
   review-ready golden fixture.
4. Three evidence pages record exact baseline/commands/results/counts/hashes/
   matrix/limits; all declared gates pass.
5. Only the ten declared files change; no existing source/test/fixture/doc/
   schema/version/behavior/type/dependency/authority/policy/history/paid/model/
   network is modified and
   this spec carries updated Results and `status: implemented`, spec-check
   holds, `#106` remains open for final closure audit.

## Results

Implemented for `V2.33.0` (`TASK-264`, issue `#106`) as the `F6` + `F17` +
`F18` Tier 2 frozen golden parity closure. Exact model-free commands,
host/tool versions, counts, fixture SHA-256/case matrices, focused existing
suite counts and limits are in
[`docs/evals/capability-profile-parity.md`](../../evals/capability-profile-parity.md),
[`docs/evals/evidence-store-query-parity.md`](../../evals/evidence-store-query-parity.md)
and
[`docs/evals/evidence-assurance-parity.md`](../../evals/evidence-assurance-parity.md).

- **F6 fixture/test (AC-1):** added frozen synthetic
  `scripts/lib/fixtures/capability-profile-parity.json` (`schema` tag
  `peritia/capability-profile-parity/1`, `schema_version` `1.0.0`,
  `case_count` 9, 99249 bytes, SHA-256
  `5409d290350355f903ea0785218490e0b0e68bb31a951220fab0f601bce0cc31`; 3 profile,
  1 resolver, 1 discovery, 3 first-run and 1 doctor vectors) and model-free
  `scripts/lib/capability-profile-parity.test.mjs` (5/5 pass). The test pins
  schema/count/hash, verifies exact outputs/digests/order through the strict-TS
  model/resolver/discovery/first-run owners (no `scripts/lib` wrapper), proves
  a blocked required gate plus verified pin/observation state,
  `applyCapabilityPlan` idempotence, deterministic discovery views,
  defaults/override first-run and profile-scoped filtered doctor digest, asserts
  determinism and input non-mutation (including `ObservedState`) with
  before/after deep compares, runs a temp-only four-mutation drift negative and
  self-scans source/fixture.
- **F17 fixture/test (AC-2):** added frozen synthetic
  `scripts/lib/fixtures/evidence-store-query-parity.json` (`schema` tag
  `peritia/evidence-store-query-parity/1`, `schema_version` `1.0.0`,
  `case_count` 16, 79675 bytes, SHA-256
  `b8f3cb3dd402d87ac8b3f4e65431350d7b3837d9df4caaf7c81421884df581d3`; 9 store, 1
  publish/load and 6 query vectors) and model-free
  `scripts/lib/evidence-store-query-parity.test.mjs` (5/5 pass). The test pins
  schema/count/hash, verifies classification/digest and
  `decidePublication`/`planGitignoreUpdate`/`buildCleanupPlan` vectors,
  `publishReviewPacket` -> `loadStoredReviewPacket` round-trip and
  `queryEvidence` status/list/show/explain/pending/context exact outputs/stdout
  SHA-256/determinism with `query_only: true`, read-only workspace snapshots
  and temp-only workspaces cleaned in `finally`, plus temp-only five-mutation
  drift negative and source/fixture self-scans.
- **F18 fixture/test (AC-3):** added frozen synthetic
  `scripts/lib/fixtures/evidence-assurance-parity.json` (`schema` tag
  `peritia/evidence-assurance-parity/1`, `schema_version` `1.0.0`,
  `case_count` 4, 120524 bytes, SHA-256
  `6424cb03a110d394ec1631e82c9b14af8396a9954a7d6e8c2a220450a8048623`) and
  model-free `scripts/lib/evidence-assurance-parity.test.mjs` (5/5 pass). The
  test pins exact `buildAssuranceProjection` JSON/Markdown/SHA-256/exit
  semantics for clean exit 0/default `8192` cap, findings exit 1 dedup/order,
  truncation with omitted refs/preserved required unknowns and tiny cap
  `cap_exceeded_by_required_unknowns: true`, asserts `query_only: true`,
  `enforce_eligible: false`, projection `authorization ===
  ASSURANCE_AUTHORIZATION` while fixture facts carry no fabricated authorization,
  direct `renderAssuranceMarkdown` parity, determinism/no input mutation,
  temp-only five-mutation drift negative and source/fixture self-scans.
  `review-ready.ts`, its composition/tests and
  `contracts/evidence/fixtures/review-ready-cross-repo.json` remain unchanged
  and are not re-covered.
- **Evidence/gates (AC-4, AC-5):** added three evidence pages with baseline
  `843e64d`, host/tool versions, exact commands/results/counts, fixture
  paths/hashes/case matrices and honest limits. New parity suites 5+5+5=15
  tests; existing focused suites `profile-resolver` 22, `capability-discovery`
  11, `first-run` 15, `evidence-store` 24, `evidence-store-io` 19,
  `evidence-context` 20, `evidence-assurance` 12, `evidence-review-ready` 11
  all pass; `node --test scripts/lib/*.test.mjs` 988/988;
  `npm run --silent selftest` exit 0; `typecheck` exit 0; `lint:code` exit 0
  (85 baseline findings, 0 new/stale); `boundaries` exit 0 (194 modules, 607
  dependencies, 0 violations); `release:check` exit 0 (17 checks);
  `check-docs-assurance`/`check-catalog`/`check-evidence`/`validate-skills`
  exit 0; `spec-check --base 843e64d` exit 0. Only the ten declared files
  changed; no existing source/test/fixture/doc/schema/version/behavior/type/
  dependency/authority/policy/history/paid/model/network change, no fixture
  count change in `contracts/`, and no `#106` closure claim.
