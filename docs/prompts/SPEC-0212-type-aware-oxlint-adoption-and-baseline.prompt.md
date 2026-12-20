---
spec: SPEC-0212
spec_sha: 087fd4c8bb4fe1d2bb9f531691fddc0786cb6e44cabb01c4250712889f0654a4
contract_sha: 9779e2dad08395b94552aed8ccf1c1cc966c2ff55e66925dc10c2db4038f76f8
---

# Implementation Prompt: SPEC-0212 Type-aware Oxlint adoption with explicit exception baseline

## Source Spec

- docs/specs/active/SPEC-0212-type-aware-oxlint-adoption-and-baseline.md

## Requirements

- [required] [OB-1] The implementation MUST add ADR-0014 as accepted human authority for the exact dev-only pins `oxlint@1.98.0` and `oxlint-tsgolint@7.1.2000` (with their locked platform closure), record the verified metadata/provenance/archive-exclusion limits from `SPEC-0210`, and index the ADR in `docs/decisions/README.md`. (source: SPEC-0212 OB-1).
- [required] [OB-2] The implementation MUST add those two exact versions to `package.json` `devDependencies` only (no range/tag), update `package-lock.json` with integrity/license-resolution metadata, keep `dependencies` exactly `{ "commander": "15.1.0" }`, and keep all new packages excluded from runtime code, the release archive, the runtime-only checkout and clean-consumer smoke. (source: SPEC-0212 OB-2).
- [required] [OB-3] The implementation MUST add `.oxlintrc.json` configuring type-aware lint-only rules for explicit `any`, non-null assertions, unsafe type assertions (`typescript/no-unsafe-type-assertion`), and `typescript/ban-ts-comment` that rejects `@ts-ignore`/`@ts-nocheck` and requires a meaningful description for `@ts-expect-error`; no formatter, auto-fix, `--fix`/`--write` or non-declared rule category is enabled. (source: SPEC-0212 OB-3).
- [required] [OB-4] The implementation MUST add `scripts/check-code-lint.mjs` (invoked by package script `lint:code`) as a model-free, read-only fail-closed runner that executes the locally installed Oxlint closure on `src/**/*.ts`, compares diagnostics to the explicit checked-in baseline `scripts/lib/fixtures/oxlint-baseline.json`, fails with nonzero on new/unmatched findings, stale or malformed baseline entries, tool/config errors, or missing local tool (never falls back to npx/network), and performs no writes or fixes. (source: SPEC-0212 OB-4).
- [required] [OB-5] The implementation MUST reassess the current `src/**/*.ts` findings under the adopted rules against the historical 84 findings across 12 files at `d5a10f6`, triage every current finding in the explicit baseline with an allowed source fingerprint (file/rule/source hash), rationale/category and review/remediation trigger, and record exact before/after counts per file; no wildcard path/rule suppression or blanket category disable is allowed. (source: SPEC-0212 OB-5).
- [required] [OB-6] The implementation MUST add `scripts/lib/code-lint.test.mjs` with model-free positive and negative controls that prove the real current tree passes the baseline, a synthetic new/unbaselined finding fails, a changed source fingerprint or stale baseline entry fails, malformed baseline/tool absence fails closed, and no file is written; all temporary fixtures are removed on every path. (source: SPEC-0212 OB-6).
- [required] [OB-7] The implementation MUST update `scripts/lib/property-baseline.test.mjs`'s exact package-script/catalog assertions for the approved `lint:code` script and dev pins without weakening or removing its fast-check/pure-rand/Stryker closure, archive-exclusion or property-baseline assertions. (source: SPEC-0212 OB-7).
- [required] [OB-8] The implementation MUST add package script `lint:code` to `scripts/lib/check-catalog.mjs` (`PACKAGE_SCRIPTS`, check entry `code-lint`, dev-dependency metadata/tooling metadata and intentional-difference text) and wire a mandatory `npm run lint:code` step into `.github/workflows/skills.yml` without `continue-on-error`; update catalog tests/expected counts and all affected parity fixtures. (source: SPEC-0212 OB-8).
- [required] [OB-9] The implementation MUST update `scripts/lib/static-analysis-evaluation.test.mjs` so the historical `SPEC-0210` fixture/evaluation facts remain intact while the live repository assertion accepts the approved ADR-0014 adoption exactly (exact pins/config/script/CI step and no Biome/ESLint/runtime/archive adoption) rather than failing on the old no-adoption snapshot. (source: SPEC-0212 OB-9).
- [required] [OB-10] The implementation MUST update `scripts/lib/typescript-migration-rules.test.mjs`, `docs/analysis/architecture/typescript-migration-rules.md`, `docs/evals/check-catalog.md` and `CONTRIBUTING.md` to state the adopted lint gate, exact current counts and lint-only limits truthfully with no stale \"review-only\" claim for the enforced rules. (source: SPEC-0212 OB-10).
- [required] [OB-11] The implementation MUST create `docs/evals/code-lint-adoption.md` recording exact model-free commands/results, current historical-vs-actual findings, baseline disposition summary, negative-control outcomes, timing/offline observations, archive exclusion and honest single-host/CI-unobserved limits. (source: SPEC-0212 OB-11).
- [required] [OB-12] The implementation MUST NOT run auto-fix/formatter rewrites, reformat source, change production runtime behavior, CLI contract files, frozen fixtures, release archive metadata/allowlists, policy, schema, skills, ADRs earlier than ADR-0014 or historical evidence (source: SPEC-0212 OB-12).
- [required] [OB-13] and MUST NOT create/change tags, versions, CHANGELOG sections or releases. (source: SPEC-0212 OB-13).
- [required] [OB-14] The implementation MUST NOT edit files outside the declared list or leave temporary fixtures/installs behind, apart from the exact dependency/lockfile update in the working tree. (source: SPEC-0212 OB-14).

## Entities

- [required] A human-approved dev-only type-aware Oxlint adoption with exact pins, lint-only rules, a reassessed explicit exception/remediation baseline for current existing findings, a fail-closed no-write baseline runner and model-free positive/negative tests, mandatory package/catalog/CI enforcement, updated guardrail/evidence docs, and no auto-fix/formatter/runtime/archive/tag change. (source: SPEC-0212 Prompt Notes Entities).
- [required] Files and evidence scope: `package.json`, `package-lock.json`, `.oxlintrc.json`, `scripts/check-code-lint.mjs`, `scripts/lib/fixtures/oxlint-baseline.json`, `scripts/lib/code-lint.test.mjs`, `scripts/lib/property-baseline.test.mjs`, `scripts/lib/check-catalog.mjs`, `scripts/lib/check-catalog.test.mjs`, `scripts/lib/typescript-migration-rules.test.mjs`, `scripts/lib/static-analysis-evaluation.test.mjs`, `.github/workflows/skills.yml`, `CONTRIBUTING.md`, `docs/decisions/ADR-0014-type-aware-oxlint-dev-only-adoption.md`, `docs/decisions/README.md`, `docs/analysis/architecture/typescript-migration-rules.md`, `docs/evals/check-catalog.md`, `docs/evals/code-lint-adoption.md`, `docs/specs/active/SPEC-0212-type-aware-oxlint-adoption-and-baseline.md` (source: SPEC-0212 Prompt Notes Entities).

## Approach

- [required] Read the declared evaluation/ADR/catalog/guardrail sources and current tree first; install only the exact two dev pins and generate/verify the lockfile; run the current-tree lint to reassess findings; build the explicit baseline and runner/tests; wire package/catalog/CI and update the historical-evaluation test without weakening it; run all declared gates, record exact evidence/limits, update spec Results/status and commit locally without push or tag. (source: SPEC-0212 Prompt Notes Approach).
- [required] Read declared sources and current implementation, implement only this bounded slice, preserve compatibility/authority/format contracts, use isolated model-free fixtures and cleanup, record exact evidence/results/limits, run all declared gates/spec-check, commit locally without push or tag (source: SPEC-0212 Prompt Notes Approach).

## Structure

- [write] `package.json` (source: SPEC-0212 files)
- [write] `package-lock.json` (source: SPEC-0212 files)
- [write] `.oxlintrc.json` (source: SPEC-0212 files)
- [write] `scripts/check-code-lint.mjs` (source: SPEC-0212 files)
- [write] `scripts/lib/fixtures/oxlint-baseline.json` (source: SPEC-0212 files)
- [write] `scripts/lib/code-lint.test.mjs` (source: SPEC-0212 files)
- [write] `scripts/lib/property-baseline.test.mjs` (source: SPEC-0212 files)
- [write] `scripts/lib/check-catalog.mjs` (source: SPEC-0212 files)
- [write] `scripts/lib/check-catalog.test.mjs` (source: SPEC-0212 files)
- [write] `scripts/lib/typescript-migration-rules.test.mjs` (source: SPEC-0212 files)
- [write] `scripts/lib/static-analysis-evaluation.test.mjs` (source: SPEC-0212 files)
- [write] `.github/workflows/skills.yml` (source: SPEC-0212 files)
- [write] `CONTRIBUTING.md` (source: SPEC-0212 files)
- [write] `docs/decisions/ADR-0014-type-aware-oxlint-dev-only-adoption.md` (source: SPEC-0212 files)
- [write] `docs/decisions/README.md` (source: SPEC-0212 files)
- [write] `docs/analysis/architecture/typescript-migration-rules.md` (source: SPEC-0212 files)
- [write] `docs/evals/check-catalog.md` (source: SPEC-0212 files)
- [write] `docs/evals/code-lint-adoption.md` (source: SPEC-0212 files)
- [write] `docs/specs/active/SPEC-0212-type-aware-oxlint-adoption-and-baseline.md` (source: SPEC-0212 files)
- [read] `backlog/tasks/task-238 - pipeline-adopt-type-aware-Oxlint-with-explicit-exception-baseline.md` (source: SPEC-0212 source docs)
- [read] `docs/analysis/architecture/static-analysis-evaluation.md` (source: SPEC-0212 source docs)
- [read] `docs/evals/static-analysis-evaluation.md` (source: SPEC-0212 source docs)
- [read] `docs/analysis/architecture/static-analysis-fixtures.json` (source: SPEC-0212 source docs)
- [read] `scripts/lib/static-analysis-evaluation.test.mjs` (source: SPEC-0212 source docs)
- [read] `docs/decisions/ADR-0013-stryker-dev-only-evaluation-pilot.md` (source: SPEC-0212 source docs)
- [read] `docs/analysis/architecture/typescript-migration-rules.md` (source: SPEC-0212 source docs)
- [read] `scripts/lib/check-catalog.mjs` (source: SPEC-0212 source docs)
- [read] `scripts/lib/check-catalog.test.mjs` (source: SPEC-0212 source docs)
- [read] `scripts/lib/typescript-migration-rules.test.mjs` (source: SPEC-0212 source docs)
- [read] `package.json` (source: SPEC-0212 source docs)
- [read] `.github/workflows/skills.yml` (source: SPEC-0212 source docs)
- [read] `CONTRIBUTING.md` (source: SPEC-0212 source docs)
- [read] `docs/evals/check-catalog.md` (source: SPEC-0212 source docs)

## Operations

- [required] Step 1: read the declared specs/ADRs/source and inspect actual current behavior, boundaries and tests before editing (source: SPEC-0212 Scope).
- [required] Step 2: implement the bounded slice in the declared files with isolated temp fixtures/cleanup and no unrelated edits (source: SPEC-0212 Scope).
- [required] Step 3: verify every acceptance criterion and edge/negative case, write the evidence page with exact commands/results/limits and update this spec's Results/status (source: SPEC-0212 Scope).
- [required] Step 4: run all declared tests/gates, confirm exactly the declared files changed and worktree clean, and commit locally with a Conventional Commit without push/tag (source: SPEC-0212 Scope).

## Norms

- [required] Evidence over opinion; preserve the SPEC-0210 frozen fixture and historical no-adoption record; re-measure current counts from the final worktree; never hide findings via wildcard suppressions; use isolated temporary fixtures with cleanup; distinguish verified local results from unobserved Linux/CI/live release claims. (source: SPEC-0212 Prompt Notes Norms).

## Safeguards

- [required] Never edit files outside the declared list; never add runtime dependencies or archive entries; never enable formatter, auto-fix, `--fix`/`--write` or repo-wide rewrite; never modify frozen fixtures, earlier ADRs/history, policy, schemas, version/CHANGELOG or tags; never fabricate counts/outputs or bypass a red gate; stop and report a blocker instead of bypassing a constraint. (source: SPEC-0212 Prompt Notes Safeguards).

## Verification

- [required] Verify AC-1: ADR-0014 is accepted/indexed, `package.json`/`package-lock.json` add only exact dev dependencies `oxlint@1.98.0` and `oxlint-tsgolint@7.1.2000` (plus locked dev closure), runtime dependencies/archive closure are unchanged and the new tooling stays out of archive/consumer smoke. (source: SPEC-0212 AC-1).
- [required] Verify AC-2: `.oxlintrc.json`, `scripts/check-code-lint.mjs`, `scripts/lib/fixtures/oxlint-baseline.json` and `scripts/lib/code-lint.test.mjs` implement and prove the lint-only gate, current-tree reassessment/triage, fail-closed baseline behavior and no-write/no-auto-fix semantics with cleanup. (source: SPEC-0212 AC-2).
- [required] Verify AC-3: `npm run lint:code` is registered in package/catalog/CI exactly once, catalog parity/tests pass with updated counts, workflow security/catalog checks remain green, and no `continue-on-error` or network fallback is introduced. (source: SPEC-0212 AC-3).
- [required] Verify AC-4: `docs/evals/code-lint-adoption.md` and updated migration-rules/check-catalog/CONTRIBUTING docs record exact commands/results/current counts/limits; `static-analysis-evaluation.test.mjs` preserves historical evaluation integrity while validating approved adoption. (source: SPEC-0212 AC-4).
- [required] Verify AC-5: Only the declared files change; no runtime/archive/CLI/policy/schema/formatter/auto-fix/version/tag/CHANGELOG/history/docs README change; all declared gates pass and spec-check holds. (source: SPEC-0212 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
