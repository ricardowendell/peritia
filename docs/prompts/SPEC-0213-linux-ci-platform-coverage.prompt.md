---
spec: SPEC-0213
spec_sha: 4ec7f164bfc9baecdbb7bc4cdd93da164240c623960ee08e3450235f11d98541
contract_sha: a556cc50243aa5c606ef43b0c569a18432674496c983e2ee0bddf4274052f0cb
---

# Implementation Prompt: SPEC-0213 Linux CI platform coverage and fail-closed aggregate validate status

## Source Spec

- docs/specs/active/SPEC-0213-linux-ci-platform-coverage.md

## Requirements

- [required] [OB-1] The implementation MUST restructure `.github/workflows/skills.yml` into bounded parallel Linux-only jobs (static, tests and release groups) with every job pinned to `ubuntu-24.04`, Node 24 setup, minimal `contents: read` permissions, pinned action SHAs with version comments, timeout bounds, no path filters, no `continue-on-error`, no secrets, no `pull_request_target` and no macOS/Windows runner or matrix. (source: SPEC-0213 OB-1).
- [required] [OB-2] The implementation MUST preserve every existing mandatory command/check exactly once across the jobs (npm ci with `--ignore-scripts --no-audit --no-fund`, boundaries, typecheck, `npm run lint:code` from SPEC-0212, check-catalog, docs-assurance, validate-skills, eval check, PR-only changed-spec check, harness coverage/test suites, bootstrap/staleness/rust-luminary/typed tests, sensor parity, release consumer smoke and the inline third-party-skills guard), with per-job install steps where needed and no command silently skipped on a normal push or pull request. (source: SPEC-0213 OB-2).
- [required] [OB-3] The implementation MUST keep a single stable required aggregate job status named `validate` using `if: always()` and explicit `needs` over every work job, failing closed unless every needed result is exactly `success` (so failure, cancelled or skipped upstream jobs make the aggregate fail rather than disappear) and containing no untrusted event/input interpolation. (source: SPEC-0213 OB-3).
- [required] [OB-4] The implementation MUST extend `scripts/lib/check-catalog.mjs` (and its model-free tests) to parse/validate the multi-job Linux workflow, job ownership, exact command parity, aggregate-needs/results semantics and refusal of missing, duplicated, path-filtered, non-Linux or write-permission steps while preserving existing catalog checks and pure/text-in behavior. (source: SPEC-0213 OB-4).
- [required] [OB-5] The implementation MUST add `scripts/lib/ci-platform.test.mjs` with model-free positive checks and negative mutation fixtures proving non-Linux runners, missing/duplicated commands, path filters, `continue-on-error`, cancelled/skipped/failed needs, a non-always aggregate, missing read-only permissions or unpinned actions fail, and that no macOS runner is introduced. (source: SPEC-0213 OB-5).
- [required] [OB-6] The implementation MUST update `docs/evals/ci-platform-coverage.md` with exact static workflow/catalog evidence, job-command partition, Linux-only decision (human declined macOS runner; Windows unsupported/unclaimed), negative-control outcomes, local test results and honest limits (no live GitHub run, branch/ruleset/admin settings unverified). (source: SPEC-0213 OB-6).
- [required] [OB-7] The implementation MUST update `docs/evals/check-catalog.md`, `CONTRIBUTING.md` and the CI/runner reference in `docs/security/threat-model.md` so they describe the multi-job Linux workflow, stable aggregate status, catalog counts and unverified admin/live limits truthfully. (source: SPEC-0213 OB-7).
- [required] [OB-8] The implementation MUST NOT change package scripts beyond what already exists after SPEC-0212, dependencies, lockfile, `docs/pipeline.md`, `.github/workflows/release.yml`, release archive behavior/allowlists, production/CLI/schema/authority behavior, branch protection/rulesets or any GitHub admin setting. (source: SPEC-0213 OB-8).
- [required] [OB-9] The implementation MUST NOT edit `docs/README.md`, files outside the declared list, or create tags, pushes, paid/model draws or live workflow runs. (source: SPEC-0213 OB-9).

## Entities

- [required] A Linux-only parallel CI workflow behind one stable fail-closed aggregate `validate` status, with every mandatory command preserved once, multi-job catalog parity, model-free positive/negative workflow tests, and truthful evidence/about-unverified live/admin limits; no macOS runner or new dependency. (source: SPEC-0213 Prompt Notes Entities).
- [required] Files and evidence scope: `.github/workflows/skills.yml`, `scripts/lib/check-catalog.mjs`, `scripts/lib/check-catalog.test.mjs`, `scripts/lib/ci-platform.test.mjs`, `CONTRIBUTING.md`, `docs/security/threat-model.md`, `docs/evals/check-catalog.md`, `docs/evals/ci-platform-coverage.md`, `docs/specs/active/SPEC-0213-linux-ci-platform-coverage.md` (source: SPEC-0213 Prompt Notes Entities).

## Approach

- [required] Read the declared workflow/catalog/security/test sources and current command partition; restructure jobs and aggregate semantics; extend pure catalog parsing and add CI-platform tests with negative fixtures; update docs/evidence; run declared gates, record exact results/limits, update spec Results/status and commit locally without push or tag. (source: SPEC-0213 Prompt Notes Approach).
- [required] Read declared sources and current implementation, implement only this bounded slice, preserve compatibility/authority/format contracts, use isolated model-free fixtures and cleanup, record exact evidence/results/limits, run all declared gates/spec-check, commit locally without push or tag (source: SPEC-0213 Prompt Notes Approach).

## Structure

- [write] `.github/workflows/skills.yml` (source: SPEC-0213 files)
- [write] `scripts/lib/check-catalog.mjs` (source: SPEC-0213 files)
- [write] `scripts/lib/check-catalog.test.mjs` (source: SPEC-0213 files)
- [write] `scripts/lib/ci-platform.test.mjs` (source: SPEC-0213 files)
- [write] `CONTRIBUTING.md` (source: SPEC-0213 files)
- [write] `docs/security/threat-model.md` (source: SPEC-0213 files)
- [write] `docs/evals/check-catalog.md` (source: SPEC-0213 files)
- [write] `docs/evals/ci-platform-coverage.md` (source: SPEC-0213 files)
- [write] `docs/specs/active/SPEC-0213-linux-ci-platform-coverage.md` (source: SPEC-0213 files)
- [read] `backlog/tasks/task-239 - ci-linux-platform-coverage-and-aggregate-validate-status.md` (source: SPEC-0213 source docs)
- [read] `.github/workflows/skills.yml` (source: SPEC-0213 source docs)
- [read] `scripts/lib/check-catalog.mjs` (source: SPEC-0213 source docs)
- [read] `scripts/lib/check-catalog.test.mjs` (source: SPEC-0213 source docs)
- [read] `scripts/lib/workflow-security.mjs` (source: SPEC-0213 source docs)
- [read] `scripts/lib/workflow-security.test.mjs` (source: SPEC-0213 source docs)
- [read] `scripts/lib/test-integrity.test.mjs` (source: SPEC-0213 source docs)
- [read] `scripts/lib/typescript-migration-rules.test.mjs` (source: SPEC-0213 source docs)
- [read] `.githooks/pre-commit` (source: SPEC-0213 source docs)
- [read] `package.json` (source: SPEC-0213 source docs)
- [read] `docs/pipeline.md` (source: SPEC-0213 source docs)
- [read] `docs/security/threat-model.md` (source: SPEC-0213 source docs)
- [read] `docs/evals/check-catalog.md` (source: SPEC-0213 source docs)
- [read] `CONTRIBUTING.md` (source: SPEC-0213 source docs)

## Operations

- [required] Step 1: read the declared specs/ADRs/source and inspect actual current behavior, boundaries and tests before editing (source: SPEC-0213 Scope).
- [required] Step 2: implement the bounded slice in the declared files with isolated temp fixtures/cleanup and no unrelated edits (source: SPEC-0213 Scope).
- [required] Step 3: verify every acceptance criterion and edge/negative case, write the evidence page with exact commands/results/limits and update this spec's Results/status (source: SPEC-0213 Scope).
- [required] Step 4: run all declared tests/gates, confirm exactly the declared files changed and worktree clean, and commit locally with a Conventional Commit without push/tag (source: SPEC-0213 Scope).

## Norms

- [required] Evidence over opinion; statically prove workflow invariants rather than assuming GitHub behavior; preserve all existing mandatory commands once; record unobserved live CI/admin limits honestly; clean temporary fixtures; never weaken security or catalog assertions. (source: SPEC-0213 Prompt Notes Norms).

## Safeguards

- [required] Never edit files outside the declared list; never add macOS/Windows runners, path filters, write permissions, secrets, continue-on-error, new actions/dependencies or admin changes; never touch release workflow or policy; never push, run live CI, fabricate results or claim branch-protection verification; stop and report a blocker. (source: SPEC-0213 Prompt Notes Safeguards).

## Verification

- [required] Verify AC-1: `.github/workflows/skills.yml` defines parallel Linux-only work jobs plus the single `validate` aggregate job with explicit fail-closed needs/results handling; all prior mandatory commands and SPEC-0212 `lint:code` run exactly once with pinned actions, read-only permissions and no path filter/continue-on-error/secrets/macOS runner. (source: SPEC-0213 AC-1).
- [required] Verify AC-2: `check-catalog` parses/validates the multi-job workflow and preserves package/hook/pipeline parity; catalog tests pass with truthful counts and negative drift cases. (source: SPEC-0213 AC-2).
- [required] Verify AC-3: `scripts/lib/ci-platform.test.mjs` passes model-free and proves Linux-only jobs, command partition, aggregate fail-closed behavior and negative mutations. (source: SPEC-0213 AC-3).
- [required] Verify AC-4: `docs/evals/ci-platform-coverage.md` and updated catalog/threat-model/CONTRIBUTING docs record exact evidence and honest live/admin limits; no branch-protection or live-CI claim is made. (source: SPEC-0213 AC-4).
- [required] Verify AC-5: Only the declared files change; no dependency/package-script/policy/release-workflow/production behavior change; all declared gates pass and spec-check holds. (source: SPEC-0213 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
