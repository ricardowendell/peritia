---
spec: SPEC-0207
spec_sha: d32efd7b03af374cf05a7f4656e1be88d296613c32db744941ce11665ec28c72
contract_sha: a91d985ff8228d3a865660fcc84fc010429b2986e2f9064502b1fef8470baa4f
---

# Implementation Prompt: SPEC-0207 Test integrity and typed test discovery

## Source Spec

- docs/specs/active/SPEC-0207-test-integrity-and-typed-test-discovery.md

## Requirements

- [required] [OB-1] The implementation MUST wire both previously undiscovered suites (`scripts/check-staleness.test.mjs` and `skills/rust-luminary/scripts/scan.test.mjs`) into the model-free gates (`package.json` `selftest`, `.githooks/pre-commit`, the `.github/workflows/skills.yml` validate job and matching catalog entries with exact files/test globs), or remove a suite only when a concrete blocker is evidenced and recorded instead of leaving it silently unwired. (source: SPEC-0207 OB-1).
- [required] [OB-2] The implementation MUST add recursive typed test discovery for `src/**/*.test.ts` to package `selftest`, the pre-commit hook, CI and the catalog, preserving Node's recursive glob with shell-safe quoting/validation and keeping existing `.mjs` suite discovery unchanged and free of duplicate runs. (source: SPEC-0207 OB-2).
- [required] [OB-3] The implementation MUST make `scripts/check-catalog.mjs`/`scripts/lib/check-catalog.mjs` validate the added globs and new entries, and keep package scripts, hook, workflow and pipeline declarations in exact catalog parity with updated counts/docs. (source: SPEC-0207 OB-3).
- [required] [OB-4] The implementation MUST add a meaningful typed test `src/kernel/contracts/markdown.test.ts` (exercising the pure parser's frontmatter/list/section contract without duplication) and a model-free `scripts/lib/test-integrity.test.mjs` proving discovery of the previously unwired suites and typed tests is non-vacuous and that a deliberately failing typed test makes the configured invocation exit nonzero using only temporary fixtures that are cleaned up. (source: SPEC-0207 OB-4).
- [required] [OB-5] The implementation MUST update `scripts/lib/typescript-migration-rules.test.mjs`, `scripts/lib/check-catalog.test.mjs`, `docs/analysis/architecture/typescript-migration-rules.md` and `docs/evals/check-catalog.md` to state the actual test discovery wiring, counts and rules truthfully with no stale `.mjs`-only or unwired claims. (source: SPEC-0207 OB-5).
- [required] [OB-6] The implementation MUST NOT change production source, CLI behavior, skill-script runtime semantics, dependencies, `package-lock.json`, policy files, schemas, skills, historical evidence/specs/ADRs or `docs/README.md`. (source: SPEC-0207 OB-6).
- [required] [OB-7] The implementation MUST NOT add files outside the declared list or leave temporary probes/fixtures in the repository or user directories. (source: SPEC-0207 OB-7).
- [suggested] [OB-8] The implementation SHOULD record in `docs/evals/test-integrity.md` exact model-free commands, results, test counts, catalog counts, the failing-typed-test probe outcome, before/after discovery coverage and honest single-host/CI-unobserved limits. (source: SPEC-0207 OB-8).

## Entities

- [required] The repository's configured model-free gates discover every tracked repository test suite, including both previously unwired standalone suites and a first real `src/**/*.test.ts` typed test, with catalog/package/hook/CI parity validated statically and a documented failing-typed-test probe; no production code or dependency changes. (source: SPEC-0207 Prompt Notes Entities).
- [required] Files and evidence scope: `package.json`, `.githooks/pre-commit`, `.github/workflows/skills.yml`, `scripts/check-catalog.mjs`, `scripts/lib/check-catalog.mjs`, `scripts/lib/check-catalog.test.mjs`, `scripts/lib/typescript-migration-rules.test.mjs`, `scripts/lib/test-integrity.test.mjs`, `src/kernel/contracts/markdown.test.ts`, `docs/analysis/architecture/typescript-migration-rules.md`, `docs/evals/check-catalog.md`, `docs/evals/test-integrity.md`, `docs/specs/active/SPEC-0207-test-integrity-and-typed-test-discovery.md` (source: SPEC-0207 Prompt Notes Entities).

## Approach

- [required] Read the declared sources and current configuration, implement only this bounded wiring slice, keep production behavior and existing assertions intact, validate with model-free fixtures and all declared gates, record exact evidence/results/limits, update this spec's Results/status, and commit locally without push or tag. (source: SPEC-0207 Prompt Notes Approach).
- [required] Read declared sources and current implementation, implement only this bounded slice, preserve compatibility/authority/format contracts, use isolated model-free fixtures and cleanup, record exact evidence/results/limits, run all declared gates/spec-check, commit locally without push or tag (source: SPEC-0207 Prompt Notes Approach).

## Structure

- [write] `package.json` (source: SPEC-0207 files)
- [write] `.githooks/pre-commit` (source: SPEC-0207 files)
- [write] `.github/workflows/skills.yml` (source: SPEC-0207 files)
- [write] `scripts/check-catalog.mjs` (source: SPEC-0207 files)
- [write] `scripts/lib/check-catalog.mjs` (source: SPEC-0207 files)
- [write] `scripts/lib/check-catalog.test.mjs` (source: SPEC-0207 files)
- [write] `scripts/lib/typescript-migration-rules.test.mjs` (source: SPEC-0207 files)
- [write] `scripts/lib/test-integrity.test.mjs` (source: SPEC-0207 files)
- [write] `src/kernel/contracts/markdown.test.ts` (source: SPEC-0207 files)
- [write] `docs/analysis/architecture/typescript-migration-rules.md` (source: SPEC-0207 files)
- [write] `docs/evals/check-catalog.md` (source: SPEC-0207 files)
- [write] `docs/evals/test-integrity.md` (source: SPEC-0207 files)
- [write] `docs/specs/active/SPEC-0207-test-integrity-and-typed-test-discovery.md` (source: SPEC-0207 files)
- [read] `backlog/tasks/task-233 - pipeline-test-integrity-and-typed-test-discovery.md` (source: SPEC-0207 source docs)
- [read] `docs/analysis/architecture/typescript-migration-rules.md` (source: SPEC-0207 source docs)
- [read] `docs/decisions/ADR-0007-modular-node-typescript-core.md` (source: SPEC-0207 source docs)
- [read] `docs/evals/check-catalog.md` (source: SPEC-0207 source docs)
- [read] `scripts/lib/check-catalog.mjs` (source: SPEC-0207 source docs)
- [read] `scripts/check-catalog.mjs` (source: SPEC-0207 source docs)
- [read] `scripts/lib/check-catalog.test.mjs` (source: SPEC-0207 source docs)
- [read] `scripts/lib/typescript-migration-rules.test.mjs` (source: SPEC-0207 source docs)
- [read] `package.json` (source: SPEC-0207 source docs)
- [read] `.githooks/pre-commit` (source: SPEC-0207 source docs)
- [read] `.github/workflows/skills.yml` (source: SPEC-0207 source docs)
- [read] `scripts/check-staleness.test.mjs` (source: SPEC-0207 source docs)
- [read] `skills/rust-luminary/scripts/scan.test.mjs` (source: SPEC-0207 source docs)
- [read] `src/kernel/contracts/markdown.ts` (source: SPEC-0207 source docs)

## Operations

- [required] Step 1: read the declared specs/ADRs/source and inspect actual current behavior, boundaries and tests before editing (source: SPEC-0207 Scope).
- [required] Step 2: implement the bounded slice in the declared files with isolated temp fixtures/cleanup and no unrelated edits (source: SPEC-0207 Scope).
- [required] Step 3: verify every acceptance criterion and edge/negative case, write the evidence page with exact commands/results/limits and update this spec's Results/status (source: SPEC-0207 Scope).
- [required] Step 4: run all declared tests/gates, confirm exactly the declared files changed and worktree clean, and commit locally with a Conventional Commit without push/tag (source: SPEC-0207 Scope).

## Norms

- [required] Evidence over opinion; preserve existing `.mjs` discovery and behavior contracts; use isolated temporary fixtures with cleanup; distinguish observed results from unverified CI/host claims. (source: SPEC-0207 Prompt Notes Norms).

## Safeguards

- [required] Never edit files outside the declared list, add dependencies, change production behavior/policy/schema/CI policy beyond the declared wiring, weaken tests, fabricate results, rewrite historical provenance, mutate global state, or push/tag; stop and report a blocker rather than bypassing a hard constraint. (source: SPEC-0207 Prompt Notes Safeguards).

## Verification

- [required] Verify AC-1: Both previously unwired suites are wired into package selftest, the pre-commit hook, CI and the catalog and pass when run, and `test-integrity.test.mjs` proves discovery plus a failing typed test exits nonzero with clean temporary fixtures. (source: SPEC-0207 AC-1).
- [required] Verify AC-2: `src/kernel/contracts/markdown.test.ts` is discovered and executed through the `src/**/*.test.ts` globs in package selftest, hook, CI and catalog; catalog validation passes with updated entries/counts. (source: SPEC-0207 AC-2).
- [required] Verify AC-3: The migration-rules guardrail test/rule doc and check-catalog evidence reflect the actual wiring/counts truthfully; no stale `.mjs`-only/unwired statements remain. (source: SPEC-0207 AC-3).
- [required] Verify AC-4: `docs/evals/test-integrity.md` records exact commands/results/counts/probe evidence and honest limits. (source: SPEC-0207 AC-4).
- [required] Verify AC-5: Only the declared files change; no production behavior/dependency/policy/schema/CLI/history/docs README edit; all declared gates pass and spec-check holds. (source: SPEC-0207 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
