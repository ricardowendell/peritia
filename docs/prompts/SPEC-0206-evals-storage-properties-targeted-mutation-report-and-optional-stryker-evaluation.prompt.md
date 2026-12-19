---
spec: SPEC-0206
spec_sha: f423544a13f46f0ab8bd7a87d85c1433c34616c27eb9e049ea114d88b38a4a75
contract_sha: e772a0a7882cb4f3a66d86f5b0d3db85046119d9843f78eb0caa1967c7c621ae
---

# Implementation Prompt: SPEC-0206 Storage properties, targeted mutation report and optional Stryker evaluation

## Source Spec

- docs/specs/active/SPEC-0206-evals-storage-properties-targeted-mutation-report-and-optional-stryker-evaluation.md

## Requirements

- [required] [OB-1] The implementation MUST add `scripts/lib/property-storage.test.mjs` with deterministic bounded fast-check properties over the migrated storage/evidence adapters covering identical same-ID idempotence, same-ID different-content conflict rejection, corrupt/missing/truncated/tamper never trusted, bounded read/list/truncation and path/containment/symlink safety, direct-vs-stored equivalence/no authority uplift, invalid/unsupported versions/layouts refused and cleanup/no repo-global writes with reproducible seeds/replay/shrinking and no vacuous assertions. (source: SPEC-0206 OB-1).
- [required] [OB-2] The implementation MUST add `scripts/lib/fixtures/mutation-seeds-v1.json` and `scripts/lib/targeted-mutation.test.mjs` implementing manual seeded-mutant controls/independent oracles for critical predicates (authorization/required evidence/gate monotonicity/stale or forged acceptance/recovery/restoration/unmanaged overwrite/lock-or-store conflict/corruption/truncation/profile visibility/archive tamper) and reporting per-predicate survivors/exclusions/equivalence justifications without a global threshold or weakening existing tests. (source: SPEC-0206 OB-2).
- [required] [OB-3] The implementation MUST create `docs/evals/targeted-mutation.md` recording exact model-free commands/results/counts, fast-check seeds/budgets/counterexamples for storage properties, each seeded mutant target/expected-detection/actual-detection/survivor-or-exclusion rationale, stop/refine criteria and honest limits (no global mutation score/coverage/security claim). (source: SPEC-0206 OB-3).
- [required] [OB-4] The implementation MUST evaluate optional `@stryker-mutator/core@10.2.0` dev-only only after verifying Node 24 native TypeScript/node:test support, license/engines/integrity/provenance and bounded time budget: if constraints pass and a bounded targeted pilot is feasible, record accepted `ADR-0013` (evaluation-only, no automatic adoption/mandatory gate), add exact dev-only pin/lock/check-catalog/docs/`stryker.config.json` and archive-exclusion test, run a bounded pilot and report results/limits/survivors; if any hard constraint/budget fails, do not add the dependency and record the blocker/evidence honestly. (source: SPEC-0206 OB-4).
- [required] [OB-5] The implementation MUST NOT otherwise change runtime dependencies/archive content/required scripts/CI jobs/mandatory gates, schema/storage format/authority/CLI behavior or production code (source: SPEC-0206 OB-5).
- [required] [OB-6] and MUST NOT modify files outside the declared files/optional Stryker files when the pilot is not performed. (source: SPEC-0206 OB-6).
- [suggested] [OB-7] The implementation SHOULD reuse the previously frozen property baseline/invariants and existing evidence store fixtures, keep the targeted mutation report honest about equivalent mutants/exclusions and sealed/opaque branches, and explicitly state that no adoption/mutation threshold/security guarantee is claimed. (source: SPEC-0206 OB-7).

## Entities

- [required] Storage/evidence adapters are covered by deterministic bounded fast-check properties and manual seeded-mutant controls with a machine-readable seed fixture and targeted survivor/exclusion report per critical predicate; every chosen seed is detected or explicitly justified as equivalent/excluded. An optional bounded Stryker evaluation is either completed with exact pinned dev-only metadata/config/docs/tests and honest results (no automatic adoption/required gate/runtime/archive inclusion) or explicitly blocked with evidence when hard constraints fail; no production semantics change. (source: SPEC-0206 Prompt Notes Entities).
- [required] Files and evidence scope: `scripts/lib/property-storage.test.mjs`, `scripts/lib/fixtures/mutation-seeds-v1.json`, `scripts/lib/targeted-mutation.test.mjs`, `docs/evals/targeted-mutation.md`, `docs/specs/active/SPEC-0206-evals-storage-properties-targeted-mutation-report-and-optional-stryker-evaluation.md`, `docs/decisions/ADR-0013-stryker-dev-only-evaluation-pilot.md`, `docs/decisions/README.md`, `package.json`, `package-lock.json`, `scripts/lib/check-catalog.mjs`, `scripts/lib/check-catalog.test.mjs`, `docs/evals/check-catalog.md`, `stryker.config.json`, `scripts/lib/release-archive.test.mjs` (source: SPEC-0206 Prompt Notes Entities).

## Approach

- [required] After property baseline (#123 slices 1-2) and migrated storage/collector adapters (#121 C2), properties must cover storage semantics and mutation testing must report actual survivor/exclusion evidence per critical predicate rather than a global score. #123 slice 3 requires extending property tests to storage, seeding manual mutants with independent oracles, and optionally evaluating pinned Stryker if it supports native Node 24 TypeScript/node:test within a bounded budget; any adoption remains a separate human decision. This slice records honest mutation results/limits and does not add a mandatory mutation gate. (source: SPEC-0206 Prompt Notes Approach).
- [required] Read declared sources and current implementation, implement only this bounded slice, preserve compatibility/authority/format contracts, use isolated model-free fixtures and cleanup, record exact evidence/results/limits, run all declared gates/spec-check, commit locally without push or tag (source: SPEC-0206 Prompt Notes Approach).

## Structure

- [write] `scripts/lib/property-storage.test.mjs` (source: SPEC-0206 files)
- [write] `scripts/lib/fixtures/mutation-seeds-v1.json` (source: SPEC-0206 files)
- [write] `scripts/lib/targeted-mutation.test.mjs` (source: SPEC-0206 files)
- [write] `docs/evals/targeted-mutation.md` (source: SPEC-0206 files)
- [write] `docs/specs/active/SPEC-0206-evals-storage-properties-targeted-mutation-report-and-optional-stryker-evaluation.md` (source: SPEC-0206 files)
- [write] `docs/decisions/ADR-0013-stryker-dev-only-evaluation-pilot.md` (source: SPEC-0206 files)
- [write] `docs/decisions/README.md` (source: SPEC-0206 files)
- [write] `package.json` (source: SPEC-0206 files)
- [write] `package-lock.json` (source: SPEC-0206 files)
- [write] `scripts/lib/check-catalog.mjs` (source: SPEC-0206 files)
- [write] `scripts/lib/check-catalog.test.mjs` (source: SPEC-0206 files)
- [write] `docs/evals/check-catalog.md` (source: SPEC-0206 files)
- [write] `stryker.config.json` (source: SPEC-0206 files)
- [write] `scripts/lib/release-archive.test.mjs` (source: SPEC-0206 files)
- [read] `backlog/tasks/task-232 - evals-storage-properties-targeted-mutation-report-and-optional-Stryker-evaluation.md` (source: SPEC-0206 source docs)
- [read] `docs/specs/active/SPEC-0202-evidence-review-collector-and-store-io-typed-adapters.md` (source: SPEC-0206 source docs)
- [read] `docs/specs/active/SPEC-0203-evals-property-based-invariants-fast-check-and-seeded-mutation-baseline.md` (source: SPEC-0206 source docs)
- [read] `docs/evals/evidence-store.md` (source: SPEC-0206 source docs)
- [read] `docs/evals/quality-baselines.md` (source: SPEC-0206 source docs)
- [read] `docs/evals/check-catalog.md` (source: SPEC-0206 source docs)
- [read] `scripts/lib/evidence-store-io.mjs` (source: SPEC-0206 source docs)
- [read] `scripts/lib/evidence-store-io.test.mjs` (source: SPEC-0206 source docs)
- [read] `scripts/lib/check-catalog.mjs` (source: SPEC-0206 source docs)
- [read] `scripts/lib/check-catalog.test.mjs` (source: SPEC-0206 source docs)
- [read] `scripts/lib/release-archive.test.mjs` (source: SPEC-0206 source docs)
- [read] `package.json` (source: SPEC-0206 source docs)
- [read] `package-lock.json` (source: SPEC-0206 source docs)

## Operations

- [required] Step 1: read the declared specs/ADRs/source and inspect actual current behavior, boundaries and tests before editing (source: SPEC-0206 Scope).
- [required] Step 2: implement the bounded slice in the declared files with isolated temp fixtures/cleanup and no unrelated edits (source: SPEC-0206 Scope).
- [required] Step 3: verify every acceptance criterion and edge/negative case, write the evidence page with exact commands/results/limits and update this spec's Results/status implemented (source: SPEC-0206 Scope).
- [required] Step 4: run all declared tests/gates, confirm exactly the declared files changed and worktree clean, and commit locally with a Conventional Commit without push/tag (source: SPEC-0206 Scope).

## Norms

- [required] Evidence over opinion; preserve compatibility/authority/format/behavior and existing tests; isolate/clean temp fixtures; state observed versus unverified limits; no overclaim (source: SPEC-0206 Prompt Notes Norms).

## Safeguards

- [required] Never edit files outside the 14 declared files; never add unapproved dependencies/scripts/CI/policy/authority/schema behavior; never weaken tests or fabricate results; never rewrite historical evidence; never mutate global/real project state; no push/tag; stop/report on hard-constraint failure (source: SPEC-0206 Prompt Notes Safeguards).

## Verification

- [required] Verify AC-1: Storage/evidence property suite passes deterministically with meaningful independent oracles covering idempotence/conflict/corruption/missing/truncation/tamper/cleanup and no repo/global writes. (source: SPEC-0206 AC-1).
- [required] Verify AC-2: Manual seeded-mutation fixture/test detects or explicitly justifies every chosen seed and targeted report records per-predicate survivors/exclusions/limits without global threshold or test weakening. (source: SPEC-0206 AC-2).
- [required] Verify AC-3: Optional Stryker evaluation is either executed with verified exact dev-only pin/metadata/license/integrity/provenance, bounded pilot results, no automatic adoption/mandatory gate/runtime/archive inclusion and truthful docs/tests, or honestly blocked with hard-constraint evidence and no package change. (source: SPEC-0206 AC-3).
- [required] Verify AC-4: Evidence page records exact commands/results/counts/seeds/survivors/exclusions/limits and no fabricated mutation score/coverage/security claim. (source: SPEC-0206 AC-4).
- [required] Verify AC-5: Only the declared files (and only optional Stryker files when actually performed) change; all declared gates pass and spec-check holds with no behavior/authority/format change. (source: SPEC-0206 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
