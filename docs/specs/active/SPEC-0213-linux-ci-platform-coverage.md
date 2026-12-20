---
id: SPEC-0213
title: Linux CI platform coverage and fail-closed aggregate validate status
status: ready
priority: high
milestone: V2.31.0
capabilities:
  - pipeline
  - evals
task: TASK-239
profile: feature
created_at: 2026-12-20
updated_at: 2026-12-20
source_docs:
  - backlog/tasks/task-239 - ci-linux-platform-coverage-and-aggregate-validate-status.md
  - 'https://github.com/ricardowendell/peritia/issues/110'
  - .github/workflows/skills.yml
  - scripts/lib/check-catalog.mjs
  - scripts/lib/check-catalog.test.mjs
  - scripts/lib/workflow-security.mjs
  - scripts/lib/workflow-security.test.mjs
  - scripts/lib/test-integrity.test.mjs
  - scripts/lib/typescript-migration-rules.test.mjs
  - .githooks/pre-commit
  - package.json
  - docs/pipeline.md
  - docs/security/threat-model.md
  - docs/evals/check-catalog.md
  - CONTRIBUTING.md
depends_on:
  - SPEC-0212-type-aware-oxlint-adoption-and-baseline
blocks:
  - SPEC-0214-dependency-and-source-analysis-baseline
files:
  - .github/workflows/skills.yml
  - scripts/lib/check-catalog.mjs
  - scripts/lib/check-catalog.test.mjs
  - scripts/lib/ci-platform.test.mjs
  - CONTRIBUTING.md
  - docs/security/threat-model.md
  - docs/evals/check-catalog.md
  - docs/evals/ci-platform-coverage.md
  - docs/specs/active/SPEC-0213-linux-ci-platform-coverage.md
tests:
  - node --test scripts/lib/ci-platform.test.mjs
  - node --test scripts/lib/check-catalog.test.mjs
  - node --test scripts/lib/workflow-security.test.mjs
  - node --test scripts/lib/test-integrity.test.mjs
  - node --test scripts/lib/typescript-migration-rules.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0213-linux-ci-platform-coverage.md --base HEAD~1
---

# SPEC-0213: Linux CI platform coverage and fail-closed aggregate validate status

> **V2.31.0 bounded CI slice.** Split the single serial Linux `validate` job
> into parallel Linux-only jobs on pinned `ubuntu-24.04` / Node 24 while
> preserving every mandatory command exactly once and keeping one stable
> required aggregate status named `validate` that fails closed on failure,
> cancellation or skip. No macOS runner (human declined it), no Windows runner,
> no path filters, no new dependency or admin/branch-protection claim.

## Purpose

The V2.30.0 check catalog made the mandatory model-free commands explicit, but
`.github/workflows/skills.yml` still executes them serially in one job and has
no model-free proof of platform limits or aggregate-status behavior. The
human-approved V2.31.0 direction keeps Linux as the remote CI platform, adds no
macOS runner, and moves to bounded parallel Linux jobs behind one stable
required aggregate status without silently dropping or skipping checks.

## User Outcome

Maintainers get faster, clearly partitioned Linux CI work (static checks, tests
and release smoke) plus one stable `validate` aggregate status that cannot pass
when any upstream job fails, is cancelled or skipped. Every existing mandatory
command still runs exactly once, catalog/workflow/security parity stays truthful,
and documentation states that live GitHub behavior and branch/ruleset settings
remain unobserved/human-verified rather than claiming green protection.

## Scope

- The implementation MUST restructure `.github/workflows/skills.yml` into bounded parallel Linux-only jobs (static, tests and release groups) with every job pinned to `ubuntu-24.04`, Node 24 setup, minimal `contents: read` permissions, pinned action SHAs with version comments, timeout bounds, no path filters, no `continue-on-error`, no secrets, no `pull_request_target` and no macOS/Windows runner or matrix.
- The implementation MUST preserve every existing mandatory command/check exactly once across the jobs (npm ci with `--ignore-scripts --no-audit --no-fund`, boundaries, typecheck, `npm run lint:code` from SPEC-0212, check-catalog, docs-assurance, validate-skills, eval check, PR-only changed-spec check, harness coverage/test suites, bootstrap/staleness/rust-luminary/typed tests, sensor parity, release consumer smoke and the inline third-party-skills guard), with per-job install steps where needed and no command silently skipped on a normal push or pull request.
- The implementation MUST keep a single stable required aggregate job status named `validate` using `if: always()` and explicit `needs` over every work job, failing closed unless every needed result is exactly `success` (so failure, cancelled or skipped upstream jobs make the aggregate fail rather than disappear) and containing no untrusted event/input interpolation.
- The implementation MUST extend `scripts/lib/check-catalog.mjs` (and its model-free tests) to parse/validate the multi-job Linux workflow, job ownership, exact command parity, aggregate-needs/results semantics and refusal of missing, duplicated, path-filtered, non-Linux or write-permission steps while preserving existing catalog checks and pure/text-in behavior.
- The implementation MUST add `scripts/lib/ci-platform.test.mjs` with model-free positive checks and negative mutation fixtures proving non-Linux runners, missing/duplicated commands, path filters, `continue-on-error`, cancelled/skipped/failed needs, a non-always aggregate, missing read-only permissions or unpinned actions fail, and that no macOS runner is introduced.
- The implementation MUST update `docs/evals/ci-platform-coverage.md` with exact static workflow/catalog evidence, job-command partition, Linux-only decision (human declined macOS runner; Windows unsupported/unclaimed), negative-control outcomes, local test results and honest limits (no live GitHub run, branch/ruleset/admin settings unverified).
- The implementation MUST update `docs/evals/check-catalog.md`, `CONTRIBUTING.md` and the CI/runner reference in `docs/security/threat-model.md` so they describe the multi-job Linux workflow, stable aggregate status, catalog counts and unverified admin/live limits truthfully.
- The implementation MUST NOT change package scripts beyond what already exists after SPEC-0212, dependencies, lockfile, `docs/pipeline.md`, `.github/workflows/release.yml`, release archive behavior/allowlists, production/CLI/schema/authority behavior, branch protection/rulesets or any GitHub admin setting.
- The implementation MUST NOT edit `docs/README.md`, files outside the declared list, or create tags, pushes, paid/model draws or live workflow runs.

## Non-Goals

- Out of scope: macOS or Windows GitHub-hosted runners/matrix; branch protection/ruleset/Dependabot/secret-scanning admin configuration; cache/artifact uploads or third-party CI actions; splitting into more jobs than the bounded static/tests/release partition; changing evaluation/harness runtime, release workflow or policy; observing a live GitHub Actions run without a separately authorized push.
- Other V2.31.0 slices remain separate specs.

## Acceptance Criteria

1. `.github/workflows/skills.yml` defines parallel Linux-only work jobs plus the single `validate` aggregate job with explicit fail-closed needs/results handling; all prior mandatory commands and SPEC-0212 `lint:code` run exactly once with pinned actions, read-only permissions and no path filter/continue-on-error/secrets/macOS runner.
2. `check-catalog` parses/validates the multi-job workflow and preserves package/hook/pipeline parity; catalog tests pass with truthful counts and negative drift cases.
3. `scripts/lib/ci-platform.test.mjs` passes model-free and proves Linux-only jobs, command partition, aggregate fail-closed behavior and negative mutations.
4. `docs/evals/ci-platform-coverage.md` and updated catalog/threat-model/CONTRIBUTING docs record exact evidence and honest live/admin limits; no branch-protection or live-CI claim is made.
5. Only the declared files change; no dependency/package-script/policy/release-workflow/production behavior change; all declared gates pass and spec-check holds.

## Prompt Notes

- **Entities:** A Linux-only parallel CI workflow behind one stable fail-closed aggregate `validate` status, with every mandatory command preserved once, multi-job catalog parity, model-free positive/negative workflow tests, and truthful evidence/about-unverified live/admin limits; no macOS runner or new dependency.
- **Approach:** Read the declared workflow/catalog/security/test sources and current command partition; restructure jobs and aggregate semantics; extend pure catalog parsing and add CI-platform tests with negative fixtures; update docs/evidence; run declared gates, record exact results/limits, update spec Results/status and commit locally without push or tag.
- **Norms:** Evidence over opinion; statically prove workflow invariants rather than assuming GitHub behavior; preserve all existing mandatory commands once; record unobserved live CI/admin limits honestly; clean temporary fixtures; never weaken security or catalog assertions.
- **Safeguards:** Never edit files outside the declared list; never add macOS/Windows runners, path filters, write permissions, secrets, continue-on-error, new actions/dependencies or admin changes; never touch release workflow or policy; never push, run live CI, fabricate results or claim branch-protection verification; stop and report a blocker.

## Results

Pending implementation in the dispatch worktree.
