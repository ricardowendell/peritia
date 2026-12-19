---
spec: SPEC-0203
spec_sha: 6f4c3695f415066719ff4005f8925ca847e40e7f9ca1402087a2e1600105d18e
contract_sha: b1bd035a0a55ae0afb49dff7fe7d8cef9832b1a0705610c68ecff39d77a27451
---

# Implementation Prompt: SPEC-0203 Property-based invariants, pinned fast-check and seeded-mutation baseline

## Source Spec

- docs/specs/active/SPEC-0203-evals-property-based-invariants-fast-check-and-seeded-mutation-baseline.md

## Requirements

- [required] [OB-1] The implementation MUST record the human-approved dev-only testing tooling decision in accepted `docs/decisions/ADR-0012-dev-only-property-and-mutation-testing-tooling.md` (fast-check exact pin dev-only; optional Stryker evaluation-only in SPEC-0206 with no automatic adoption; MIT/Node>=22.12/pure-rand dev-only closure/integrity/provenance verification; runtime/archive exclusion; deterministic seeds/replay/shrinking/time budget; no scanner/SBOM/advisory-clean/PKI claim) and add it to `docs/decisions/README.md`. (source: SPEC-0203 OB-1).
- [required] [OB-2] The implementation MUST add only exact `fast-check@5.0.1` plus its transitive `pure-rand` as dev-only dependencies with consistent `package.json`/`package-lock.json` metadata/integrity/license/engines, leaving runtime `dependencies` exactly `commander@15.1.0`; update `scripts/lib/check-catalog.mjs`, `scripts/lib/check-catalog.test.mjs` and `docs/evals/check-catalog.md` truthfully while preserving catalog parity 15 checks/4 profiles/7 intentional differences, and add archive exclusion assertions in `scripts/lib/release-archive.test.mjs`. (source: SPEC-0203 OB-2).
- [required] [OB-3] The implementation MUST create `scripts/lib/fixtures/property-baseline-v1.json`, `scripts/lib/property-baseline.test.mjs` and `scripts/lib/property-invariants.test.mjs` with frozen property invariants and manual seeded-mutation controls whose independent oracles must catch reversed authorization, omitted required evidence/check, stale/forged/irrelevant/unknown evidence acceptance, wrong canonical permutation, false recovery/restoration claim, unmanaged overwrite, idempotence/conflict/corrupt/missing/truncated acceptance and profile-visibility policy override. (source: SPEC-0203 OB-3).
- [required] [OB-4] The implementation MUST implement deterministic bounded fast-check properties over the pure activation/evidence/assurance modules with valid and invalid generators, explicit independent oracles, reproducible seed/replay/minimized-counterexample recording, bounded default runtime budget and opt-in deeper mode controlled by an explicit environment setting (no new package scripts or mandatory CI job), avoiding vacuous assertions and reaching all meaningful outcomes. (source: SPEC-0203 OB-4).
- [required] [OB-5] The implementation MUST create `docs/evals/property-testing.md` documenting exact model-free commands/results/counts, pinned tool metadata/integrity/lock closure, seeds/sample budgets/shrinking/counterexample handling, seeded-mutant detection outcomes, deep-mode controls, archive/runtime exclusion evidence and honest observed-versus-unverified limits. (source: SPEC-0203 OB-5).
- [required] [OB-6] The implementation MUST NOT add any runtime dependency, include fast-check/pure-rand/Stryker in the runtime/release archive, add package scripts/CI workflow/bundler/runner framework, change production behavior/schema/authority/digests/CLI, edit historical evidence/specs/ADRs/`docs/README.md`, or change files outside the 13 declared files. (source: SPEC-0203 OB-6).
- [suggested] [OB-7] The implementation SHOULD keep property suites bounded, deterministic/replayable and model-free with temp fixtures/cleanup/no global mutation, and record targets that remain example-only or scheduled for SPEC-0206 storage/mutation work. (source: SPEC-0203 OB-7).

## Entities

- [required] Property invariants for evidence/assurance/activation pure logic are frozen in a machine-readable baseline plus manually seeded-mutant controls; exact-pinned fast-check 5.0.1 is a devDependency with verified metadata/license/engines/integrity/pure-rand dev-only closure, excluded from runtime/archive, recorded in accepted ADR-0012 and check-catalog prerequisites/tests/docs; deterministic bounded property suites cover valid/invalid inputs and meaningful outcomes with replayable seeds/counterexamples and exact reproducible evidence. (source: SPEC-0203 Prompt Notes Entities).
- [required] Files and evidence scope: `docs/decisions/ADR-0012-dev-only-property-and-mutation-testing-tooling.md`, `docs/decisions/README.md`, `package.json`, `package-lock.json`, `scripts/lib/check-catalog.mjs`, `scripts/lib/check-catalog.test.mjs`, `docs/evals/check-catalog.md`, `scripts/lib/property-baseline.test.mjs`, `scripts/lib/property-invariants.test.mjs`, `scripts/lib/fixtures/property-baseline-v1.json`, `scripts/lib/release-archive.test.mjs`, `docs/evals/property-testing.md`, `docs/specs/active/SPEC-0203-evals-property-based-invariants-fast-check-and-seeded-mutation-baseline.md` (source: SPEC-0203 Prompt Notes Entities).

## Approach

- [required] Critical activation/evidence/assurance invariants are currently protected only by examples, so subtle regressions (gate accepting stale/unknown/forged evidence, removing obligations or mutating canonical permutations) can survive. #123 requires a seeded-mutation baseline proving independent oracles catch deliberately injected defects, then an approved dev-only fast-check pin to generate valid/invalid inputs with reproducible seeds/shrinking and bounded time budgets; the tooling decision must be recorded (fast-check adopted dev-only; Stryker evaluation-only in SPEC-0206, no automatic adoption) without changing runtime/archive behavior. (source: SPEC-0203 Prompt Notes Approach).
- [required] Read declared sources and current implementation, implement only this bounded slice, preserve compatibility/authority/format contracts, use isolated model-free fixtures and cleanup, record exact evidence/results/limits, run all declared gates/spec-check, commit locally without push or tag (source: SPEC-0203 Prompt Notes Approach).

## Structure

- [write] `docs/decisions/ADR-0012-dev-only-property-and-mutation-testing-tooling.md` (source: SPEC-0203 files)
- [write] `docs/decisions/README.md` (source: SPEC-0203 files)
- [write] `package.json` (source: SPEC-0203 files)
- [write] `package-lock.json` (source: SPEC-0203 files)
- [write] `scripts/lib/check-catalog.mjs` (source: SPEC-0203 files)
- [write] `scripts/lib/check-catalog.test.mjs` (source: SPEC-0203 files)
- [write] `docs/evals/check-catalog.md` (source: SPEC-0203 files)
- [write] `scripts/lib/property-baseline.test.mjs` (source: SPEC-0203 files)
- [write] `scripts/lib/property-invariants.test.mjs` (source: SPEC-0203 files)
- [write] `scripts/lib/fixtures/property-baseline-v1.json` (source: SPEC-0203 files)
- [write] `scripts/lib/release-archive.test.mjs` (source: SPEC-0203 files)
- [write] `docs/evals/property-testing.md` (source: SPEC-0203 files)
- [write] `docs/specs/active/SPEC-0203-evals-property-based-invariants-fast-check-and-seeded-mutation-baseline.md` (source: SPEC-0203 files)
- [read] `backlog/tasks/task-229 - evals-property-based-invariants-pinned-fast-check-and-seeded-mutation-baseline.md` (source: SPEC-0203 source docs)
- [read] `docs/specs/active/SPEC-0198-activation-pure-strict-typescript-domain-decomposition.md` (source: SPEC-0203 source docs)
- [read] `docs/specs/active/SPEC-0200-evidence-contract-freeze-and-pure-typed-contract-extraction.md` (source: SPEC-0203 source docs)
- [read] `docs/specs/active/SPEC-0201-assurance-review-gate-and-implementation-receipt-pure-typed-predicates.md` (source: SPEC-0203 source docs)
- [read] `docs/architecture.md` (source: SPEC-0203 source docs)
- [read] `docs/evals/quality-baselines.md` (source: SPEC-0203 source docs)
- [read] `docs/evals/architecture-assessment.md` (source: SPEC-0203 source docs)
- [read] `docs/evals/check-catalog.md` (source: SPEC-0203 source docs)
- [read] `docs/decisions/README.md` (source: SPEC-0203 source docs)
- [read] `docs/decisions/ADR-0008-narrow-pure-kernel.md` (source: SPEC-0203 source docs)
- [read] `docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md` (source: SPEC-0203 source docs)
- [read] `docs/decisions/ADR-0010-project-local-evidence-store.md` (source: SPEC-0203 source docs)
- [read] `package.json` (source: SPEC-0203 source docs)
- [read] `package-lock.json` (source: SPEC-0203 source docs)
- [read] `scripts/lib/check-catalog.mjs` (source: SPEC-0203 source docs)
- [read] `scripts/lib/check-catalog.test.mjs` (source: SPEC-0203 source docs)
- [read] `scripts/lib/release-archive.test.mjs` (source: SPEC-0203 source docs)

## Operations

- [required] Step 1: read the declared specs/ADRs/source and inspect actual current behavior, boundaries and tests before editing (source: SPEC-0203 Scope).
- [required] Step 2: implement the bounded slice in the declared files with isolated temp fixtures/cleanup and no unrelated edits (source: SPEC-0203 Scope).
- [required] Step 3: verify every acceptance criterion and edge/negative case, write the evidence page with exact commands/results/limits and update this spec's Results/status implemented (source: SPEC-0203 Scope).
- [required] Step 4: run all declared tests/gates, confirm exactly the declared files changed and worktree clean, and commit locally with a Conventional Commit without push/tag (source: SPEC-0203 Scope).

## Norms

- [required] Evidence over opinion; preserve compatibility/authority/format/behavior and existing tests; isolate/clean temp fixtures; state observed versus unverified limits; no overclaim (source: SPEC-0203 Prompt Notes Norms).

## Safeguards

- [required] Never edit files outside the 13 declared files; never add unapproved dependencies/scripts/CI/policy/authority/schema behavior; never weaken tests or fabricate results; never rewrite historical evidence; never mutate global/real project state; no push/tag; stop/report on hard-constraint failure (source: SPEC-0203 Prompt Notes Safeguards).

## Verification

- [required] Verify AC-1: Accepted ADR-0012 and decisions index truthfully record fast-check 5.0.1 dev-only approval and Stryker evaluation-only/no automatic adoption after metadata/license/engines/integrity/provenance verification. (source: SPEC-0203 AC-1).
- [required] Verify AC-2: package/package-lock/check-catalog/tests/docs/archive-exclusion assertions reflect exact dev-only fast-check+pure-rand closure with runtime dependencies unchanged and catalog parity green. (source: SPEC-0203 AC-2).
- [required] Verify AC-3: Frozen property baseline/seeded mutants are independently detected by oracles; deterministic bounded fast-check suites with reproducible seeds/replay/shrinking cover the declared activation/evidence/assurance invariants and pass with meaningful assertions. (source: SPEC-0203 AC-3).
- [required] Verify AC-4: Evidence page records exact commands/results/counts/tool metadata/seeds/budgets/limits without fabricated coverage/performance/security claims. (source: SPEC-0203 AC-4).
- [required] Verify AC-5: Only the 13 declared files change and all declared gates/spec-check pass; no runtime/archive/package script/CI/behavior/authority/history/docs README edit or global/paid draw. (source: SPEC-0203 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
