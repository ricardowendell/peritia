---
spec: SPEC-0210
spec_sha: 2068c24549a76299c629e3a4c6f1cfc6fce06043839c6f2b6e1f6b5e5c8cebd6
contract_sha: 50c8e8c15e6bc7da7c6cc042b4307170273008e8e705e439923a9906e0dad727
---

# Implementation Prompt: SPEC-0210 Static-analysis lint tooling evaluation and adoption decision record

## Source Spec

- docs/specs/active/SPEC-0210-static-analysis-lint-tooling-evaluation.md

## Requirements

- [required] [OB-1] The implementation MUST evaluate at least Biome, Oxlint, ESLint with TypeScript lint support and the owned `tsc`/review baseline against a frozen fixture, verifying each candidate's exact version/license/engines/dependencies/resolved-integrity/provenance/footprint from registry metadata at evaluation time without guessing versions and installing candidates only in isolated OS temporary directories outside the repository. (source: SPEC-0210 OB-1).
- [required] [OB-2] The implementation MUST freeze the pre-declared hard constraints, measurable criteria, seeded positive/negative fixture cases (explicit `any`, non-null assertion, `@ts-ignore`/`@ts-expect-error`, unsafe double cast where a candidate supports it, clean baseline), candidate matrix skeleton and command manifest in `docs/analysis/architecture/static-analysis-fixtures.json` with SHA-256 digests of fixture inputs and measured repo baseline files. (source: SPEC-0210 OB-2).
- [required] [OB-3] The implementation MUST measure and record, for every candidate and the baseline, seeded-case detection true/false positives and negatives, false-positive findings on the current strict-TypeScript `src/**/*.ts` corpus with counts/examples, lint-only invocation behavior (no auto-fix, no formatting rewrite, no repo-wide churn), deterministic exit semantics, offline-after-install operation, runtime/dev/archive impact, bounded timing samples and license/engines/integrity/provenance observations. (source: SPEC-0210 OB-3).
- [required] [OB-4] The implementation MUST state explicit decision criteria before the results (dev-only exact pin possible, Node 24 TypeScript support, acceptable license, offline/scoped install, deterministic lint-only commands, zero or justified false positives, no formatting rewrite requirement, no runtime/archive/CI-weight regression) and apply them to recommend either a qualifying candidate or the no-adopt baseline, with a draft ADR direction and required human approval/adoption preconditions recorded in `docs/analysis/architecture/static-analysis-evaluation.md`. (source: SPEC-0210 OB-4).
- [required] [OB-5] The implementation MUST create `docs/evals/static-analysis-evaluation.md` with exact evaluation commands, candidate metadata, measured outputs/counts, #116-style timing samples with host/Node/npm details and limits (source: SPEC-0210 OB-5).
- [required] [OB-6] The implementation MUST add a model-free `scripts/lib/static-analysis-evaluation.test.mjs` validating fixture schema/digests, matrix/criteria consistency, repo-unchanged facts (no candidate in `package.json`, lockfile, configs, CI/scripts or boundary rules) and referenced files exist without invoking candidates, npx, network or paid/model draws. (source: SPEC-0210 OB-6).
- [required] [OB-7] The implementation MUST NOT change production code, tests outside the new evaluation test, dependencies, package.json, package-lock.json, scripts, CI workflows, policy, schemas, skills, accepted ADRs, historical evidence/specs or `docs/README.md` (source: SPEC-0210 OB-7).
- [required] [OB-8] The implementation MUST NOT adopt, configure or integrate any candidate. (source: SPEC-0210 OB-8).
- [required] [OB-9] The implementation MUST NOT edit files outside the declared list or leave temporary installs/fixtures/probes in the repository or user directories. (source: SPEC-0210 OB-9).
- [suggested] [OB-10] The implementation SHOULD explicitly record capabilities a candidate lacks or defers (for example formatting deliberately not adopted, type-aware rules unavailable in the free/fast mode), false-positive sources and stop/refine criteria so the matrix is not reduced to a single tool's marketing feature list. (source: SPEC-0210 OB-10).

## Entities

- [required] A read-only, isolated evaluation of Biome, Oxlint, ESLint with TypeScript support and the owned `tsc`/review baseline against frozen seeded cases and the current strict-TypeScript corpus, with exact verified candidate metadata, a frozen fixture, a measured matrix/decision recommendation and a model-free validation test confirming repository state unchanged. (source: SPEC-0210 Prompt Notes Entities).
- [required] Files and evidence scope: `docs/analysis/architecture/static-analysis-evaluation.md`, `docs/analysis/architecture/static-analysis-fixtures.json`, `docs/evals/static-analysis-evaluation.md`, `scripts/lib/static-analysis-evaluation.test.mjs`, `docs/specs/active/SPEC-0210-static-analysis-lint-tooling-evaluation.md` (source: SPEC-0210 Prompt Notes Entities).

## Approach

- [required] Read the declared sources and current config/package/CI facts, freeze criteria/fixture first, measure candidates only in isolated temporary installs and remove them, validate with the new model-free test and declared gates, record exact evidence/results/limits and recommendation without adoption, update spec Results/status and commit locally without push or tag. (source: SPEC-0210 Prompt Notes Approach).
- [required] Read declared sources and current implementation, implement only this bounded slice, preserve compatibility/authority/format contracts, use isolated model-free fixtures and cleanup, record exact evidence/results/limits, run all declared gates/spec-check, commit locally without push or tag (source: SPEC-0210 Prompt Notes Approach).

## Structure

- [write] `docs/analysis/architecture/static-analysis-evaluation.md` (source: SPEC-0210 files)
- [write] `docs/analysis/architecture/static-analysis-fixtures.json` (source: SPEC-0210 files)
- [write] `docs/evals/static-analysis-evaluation.md` (source: SPEC-0210 files)
- [write] `scripts/lib/static-analysis-evaluation.test.mjs` (source: SPEC-0210 files)
- [write] `docs/specs/active/SPEC-0210-static-analysis-lint-tooling-evaluation.md` (source: SPEC-0210 files)
- [read] `backlog/tasks/task-235 - architecture-evaluate-static-analysis-lint-tooling.md` (source: SPEC-0210 source docs)
- [read] `docs/evals/architecture-tooling.md` (source: SPEC-0210 source docs)
- [read] `docs/evals/architecture-assessment.md` (source: SPEC-0210 source docs)
- [read] `docs/analysis/architecture/engineering-assessment.md` (source: SPEC-0210 source docs)
- [read] `docs/analysis/architecture/typescript-migration-rules.md` (source: SPEC-0210 source docs)
- [read] `docs/decisions/ADR-0007-modular-node-typescript-core.md` (source: SPEC-0210 source docs)
- [read] `docs/decisions/ADR-0012-dev-only-property-and-mutation-testing-tooling.md` (source: SPEC-0210 source docs)
- [read] `docs/decisions/ADR-0013-stryker-dev-only-evaluation-pilot.md` (source: SPEC-0210 source docs)
- [read] `docs/analysis/architecture/schema-tooling-spike.md` (source: SPEC-0210 source docs)
- [read] `docs/evals/schema-tooling.md` (source: SPEC-0210 source docs)
- [read] `package.json` (source: SPEC-0210 source docs)
- [read] `package-lock.json` (source: SPEC-0210 source docs)
- [read] `.github/workflows/skills.yml` (source: SPEC-0210 source docs)
- [read] `src/capabilities/evidence/context.ts` (source: SPEC-0210 source docs)

## Operations

- [required] Step 1: read the declared specs/ADRs/source and inspect actual current behavior, boundaries and tests before editing (source: SPEC-0210 Scope).
- [required] Step 2: implement the bounded slice in the declared files with isolated temp fixtures/cleanup and no unrelated edits (source: SPEC-0210 Scope).
- [required] Step 3: verify every acceptance criterion and edge/negative case, write the evidence page with exact commands/results/limits and update this spec's Results/status (source: SPEC-0210 Scope).
- [required] Step 4: run all declared tests/gates, confirm exactly the declared files changed and worktree clean, and commit locally with a Conventional Commit without push/tag (source: SPEC-0210 Scope).

## Norms

- [required] Evidence over opinion; pre-declare criteria; preserve repository state and history; report false positives/unsupported rules and supply-chain provenance limits honestly; distinguish measured results from unverified or excluded claims. (source: SPEC-0210 Prompt Notes Norms).

## Safeguards

- [required] Never edit files outside the declared list, add/adopt dependencies or config/package/lock/CI/policy/source changes, use network or paid/model draws at validation time, fabricate results/clean-scan claims, leave temp installs behind, rewrite provenance or push/tag; stop and report a blocker rather than bypassing a hard constraint. (source: SPEC-0210 Prompt Notes Safeguards).

## Verification

- [required] Verify AC-1: Frozen fixture and analysis doc declare criteria/hard constraints/seeded cases and evaluate Biome, Oxlint, ESLint with TypeScript support and the owned baseline using exact metadata verified at evaluation time in isolated temporary directories. (source: SPEC-0210 AC-1).
- [required] Verify AC-2: Evidence page records exact commands, results/counts, detection/false-positive/timing/provenance/limits and the analysis applies the pre-declared criteria to a truthful recommendation and draft ADR direction with no adoption or repository change. (source: SPEC-0210 AC-2).
- [required] Verify AC-3: `scripts/lib/static-analysis-evaluation.test.mjs` passes model-free and verifies fixture integrity/consistency, repo-unchanged facts and referenced files without using network/npx/candidates. (source: SPEC-0210 AC-3).
- [required] Verify AC-4: Only the five declared files change; no dependency/package/lock/config/CI/policy/source/schema/history/docs README edit or paid/model draw. (source: SPEC-0210 AC-4).
- [required] Verify AC-5: All declared gates pass and spec-check holds. (source: SPEC-0210 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
