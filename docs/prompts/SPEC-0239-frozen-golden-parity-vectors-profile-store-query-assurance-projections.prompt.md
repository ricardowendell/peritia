---
spec: SPEC-0239
spec_sha: 2835c803149ecbbf1a76a50bd0cc58b5501eaa47f7f99af6d1021f036ae72120
contract_sha: 6b7bea8215a9a4da23c300809f52c15ce56fa51e3123a827a8ca95201871cc66
---

# Implementation Prompt: SPEC-0239 Frozen golden parity vectors for profile, evidence-store query and assurance projections

## Source Spec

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

## Requirements

- [required] [OB-1] The implementation MUST add F6 frozen golden `scripts/lib/fixtures/capability-profile-parity.json` and model-free `scripts/lib/capability-profile-parity.test.mjs` covering fixed synthetic observation/profile/resolution/discovery/first-run vectors with exact expected outputs/digests/ordering, determinism, no input mutation, fixture SHA-256/case count and fail-closed drift/mutation checks against existing strict-TS owners (`model/resolver/discovery/first-run.ts`) and the read-only top-level CLI entry points (`scripts/{capability-profile,capability-discovery,profile-init,project-doctor}.mjs`) only where a vector uses them, with no temp/global state leakage. (source: SPEC-0239 OB-1).
- [required] [OB-2] The implementation MUST add F17 frozen golden `scripts/lib/fixtures/evidence-store-query-parity.json` and model-free `scripts/lib/evidence-store-query-parity.test.mjs` covering fixed synthetic store/query/context vectors with exact expected projection/output/digests, ordering, determinism, no input/state mutation, read-only/query-only/ authority boundaries, fixture SHA-256/case count and fail-closed drift/ mutation checks against existing strict-TS store/context owners and wrappers, using temp-only workspaces cleaned in `finally` where effects/reads are exercised. (source: SPEC-0239 OB-2).
- [required] [OB-3] The implementation MUST add F18 frozen golden `scripts/lib/fixtures/evidence-assurance-parity.json` and model-free `scripts/lib/evidence-assurance-parity.test.mjs` covering fixed synthetic assurance projection input facts with exact expected projection JSON/text/ digests/truncation/required-unknown behavior, determinism, no input mutation, `query_only: true`/`enforce_eligible: false`/`authorization === ASSURANCE_AUTHORIZATION` boundary, fixture SHA-256/case count and fail-closed drift/mutation checks against the existing strict-TS `src/capabilities/evidence/assurance-projection.ts` owner (`buildAssuranceProjection`/`renderAssuranceMarkdown`) and, only if a composition vector is included, `scripts/lib/evidence-assurance.mjs` over `queryEvidence` in a temp workspace; `review-ready.ts`, its composition, existing tests and `contracts/evidence/fixtures/review-ready-cross-repo.json` stay unchanged and are covered only by the unchanged existing focused suite, not re-covered here. (source: SPEC-0239 OB-3).
- [required] [OB-4] The implementation MUST create evidence pages `docs/evals/capability-profile-parity.md`, `docs/evals/evidence-store-query-parity.md` and `docs/evals/evidence-assurance-parity.md` recording pinned baseline/host/tool versions, exact model-free commands/results/counts, fixture paths/SHA-256/ case matrices, existing focused test results, parity/determinism/negative observations and honest limits (synthetic fixtures/temp workspaces only; no live external consumer, network/model/paid draw, behavior/schema/authority change or statistical claim). (source: SPEC-0239 OB-4).
- [required] [OB-5] The implementation MUST keep all existing production source/tests/fixtures/ docs unchanged; fixtures live under `scripts/lib/fixtures/` (no contracts fixture-count change), tests use existing modules only and, because lint:code only scans `src/**/*.ts` (source: SPEC-0239 OB-5).
- [required] [OB-6] MUST self-assert source-token absence in the new `.mjs` test files for the repo forbidden set (`any`, `as` assertions, non-null `!`, `@ts-ignore`/`@ts-expect-error` even in comments); all new fixtures are synthetic with an in-test scan rejecting secrets/absolute-path literals (`/Users`, `/home`, `/tmp`, `/private`, `/etc`) and expected outputs remain root-independent. (source: SPEC-0239 OB-6).
- [required] [OB-7] The implementation MUST NOT change runtime/CLI/validator/gate/collector/ reviewer/evidence/profile/store/first-run behavior, schemas, versions, frozen fixtures/E3/review fixtures/prompts/history/glossary/ADRs/policy/ authority, package/lockfile/CI or dependencies; no new formal schema/schema tooling/generated types/build step/new CLI/store/graph/kernel/authority or paid/model/network draw; only the ten declared files may change. (source: SPEC-0239 OB-7).
- [required] [OB-8] The implementation MUST update this spec's Results and `status: implemented` only after all declared gates pass in the worktree. (source: SPEC-0239 OB-8).
- [suggested] add three frozen synthetic golden fixtures + model-free parity tests for F6 profile/resolver/discovery/first-run, F17 store/query/context and F18 assurance projection, pinning exact outputs/digests/order/ determinism/no-mutation/authority boundaries, fixture SHA-256/case count and non-vacuous drift failure; add three evidence pages with exact commands/ results/counts/hashes/limits; existing source/tests/fixtures unchanged; ten declared files, no behavior/schema/version/dependency/authority/policy/history/ paid/model/network change. (source: SPEC-0239 Prompt Notes Requirements).

## Entities

- [suggested] F6 profile model/resolver/discovery/first-run outputs/digests; F17 evidence store/query/context projections/outputs/digests and temp workspace; F18 assurance projection JSON/text/digests/truncation/ required_unknowns/query_only/enforce_eligible/authorization; fixtures/tests/ evidence pages. (source: SPEC-0239 Prompt Notes Entities).

## Approach

- [suggested] capture exact current outputs/digests from existing strict-TS owners; build frozen fixtures/tests with drift negatives; write evidence; run gates; update Results/status; commit locally. (source: SPEC-0239 Prompt Notes Approach).

## Operations

- [suggested] Step 1 baseline/capture outputs/hashes; Step 2 F6 fixture/test; Step 3 F17 fixture/test; Step 4 F18 fixture/test + evidence; Step 5 gates/ Results/status/local commit. (source: SPEC-0239 Prompt Notes Operations).

## Norms

- [suggested] Model-free deterministic truthful counts/hashes/citations, strict test tokens no casts/any/forbidden, no production changes/history rewrite, honest limits. (source: SPEC-0239 Prompt Notes Norms).

## Safeguards

- [suggested] Only ten declared files; never change production behavior/ versions/existing tests/fixtures/schema/policy/authority; stop/report blocker rather than bypass. (source: SPEC-0239 Prompt Notes Safeguards).

## Structure

- [write] `docs/specs/active/SPEC-0239-frozen-golden-parity-vectors-profile-store-query-assurance-projections.md` — allowed implementation path.
- [write] `scripts/lib/fixtures/capability-profile-parity.json` — allowed implementation path.
- [write] `scripts/lib/capability-profile-parity.test.mjs` — allowed implementation path.
- [write] `docs/evals/capability-profile-parity.md` — allowed implementation path.
- [write] `scripts/lib/fixtures/evidence-store-query-parity.json` — allowed implementation path.
- [write] `scripts/lib/evidence-store-query-parity.test.mjs` — allowed implementation path.
- [write] `docs/evals/evidence-store-query-parity.md` — allowed implementation path.
- [write] `scripts/lib/fixtures/evidence-assurance-parity.json` — allowed implementation path.
- [write] `scripts/lib/evidence-assurance-parity.test.mjs` — allowed implementation path.
- [write] `docs/evals/evidence-assurance-parity.md` — allowed implementation path.

## Verification

- [required] AC-1: F6 golden fixture/test pins exact observation/profile/resolution/discovery/ first-run outputs/digests/order/determinism/no-mutation, fixture hash/case count and non-vacuous drift failure without changing existing owners/tests. (source: SPEC-0239 AC-1).
- [required] AC-2: F17 golden fixture/test pins exact store/query/context outputs/digests/ ordering/read-only-query-only boundaries/determinism/no-mutation, fixture hash/case count and non-vacuous drift failure with temp cleanup. (source: SPEC-0239 AC-2).
- [required] AC-3: F18 golden fixture/test pins exact assurance projection JSON/text/digests/ truncation/required unknowns/authority flags/determinism/no-mutation, fixture hash/case count and non-vacuous drift failure without rewriting the review-ready golden fixture. (source: SPEC-0239 AC-3).
- [required] AC-4: Three evidence pages record exact baseline/commands/results/counts/hashes/ matrix/limits; all declared gates pass. (source: SPEC-0239 AC-4).
- [required] AC-5: Only the ten declared files change; no existing source/test/fixture/doc/ schema/version/behavior/type/dependency/authority/policy/history/paid/model/ network is modified and this spec carries updated Results and `status: implemented`, spec-check holds, `#106` remains open for final closure audit. (source: SPEC-0239 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
