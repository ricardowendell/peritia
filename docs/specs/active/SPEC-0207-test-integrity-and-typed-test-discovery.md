---
id: SPEC-0207
title: Test integrity and typed test discovery
status: implemented
priority: high
milestone: V2.30.0
capabilities:
  - pipeline
  - evals
task: TASK-233
profile: feature
created_at: 2026-12-20
updated_at: 2026-12-20
source_docs:
  - backlog/tasks/task-233 - pipeline-test-integrity-and-typed-test-discovery.md
  - 'https://github.com/ricardowendell/peritia/issues/91'
  - 'https://github.com/ricardowendell/peritia/issues/110'
  - docs/analysis/architecture/typescript-migration-rules.md
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/evals/check-catalog.md
  - scripts/lib/check-catalog.mjs
  - scripts/check-catalog.mjs
  - scripts/lib/check-catalog.test.mjs
  - scripts/lib/typescript-migration-rules.test.mjs
  - package.json
  - .githooks/pre-commit
  - .github/workflows/skills.yml
  - scripts/check-staleness.test.mjs
  - skills/rust-luminary/scripts/scan.test.mjs
  - src/kernel/contracts/markdown.ts
depends_on: []
blocks:
  - SPEC-0208-evidence-context-decomposition
files:
  - package.json
  - .githooks/pre-commit
  - .github/workflows/skills.yml
  - scripts/check-catalog.mjs
  - scripts/lib/check-catalog.mjs
  - scripts/lib/check-catalog.test.mjs
  - scripts/lib/typescript-migration-rules.test.mjs
  - scripts/lib/test-integrity.test.mjs
  - src/kernel/contracts/markdown.test.ts
  - docs/analysis/architecture/typescript-migration-rules.md
  - docs/evals/check-catalog.md
  - docs/evals/test-integrity.md
  - docs/specs/active/SPEC-0207-test-integrity-and-typed-test-discovery.md
tests:
  - node --test scripts/check-staleness.test.mjs
  - node --test skills/rust-luminary/scripts/scan.test.mjs
  - node --test scripts/lib/test-integrity.test.mjs
  - node --test "src/**/*.test.ts"
  - node --test scripts/lib/check-catalog.test.mjs
  - node --test scripts/lib/typescript-migration-rules.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-catalog.mjs
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0207-test-integrity-and-typed-test-discovery.md --base HEAD~1
---

# SPEC-0207: Test integrity and typed test discovery

> **V2.30.0 bounded slice.** Deliver the first hardening slice for #91/#110:
> wire the two tracked standalone test suites that no gate currently discovers,
> add recursive typed Node 24 `.test.ts` discovery across package selftest, the
> pre-commit hook, CI and the static catalog, and prove a failing typed test
> fails the gate. No production behavior/schema/CLI change, no new dependency,
> no broad `.mjs` conversion, no edited historical evidence or `docs/README.md`.

## Purpose

The engineering assessment (`SPEC-0196`, DR-2/DR-11) measured that
`scripts/check-staleness.test.mjs` and
`skills/rust-luminary/scripts/scan.test.mjs` are tracked repository tests but
are matched by no configured test glob, package script, CI workflow, pre-commit
hook, pipeline gate or catalog entry. It also measured that test discovery is
`.mjs`-only and that no `.test.ts` path is discovered or executed, even though
`tsconfig.json` includes `src/**/*.ts` and ADR-0007 adopts strict Node 24
erasable TypeScript for new shared modules. This slice closes both gaps with
bounded, reproducible, model-free wiring and evidence so future typed tests are
actually discovered and a red test actually blocks the gates.

## User Outcome

A maintainer gets a repository whose configured gates actually execute every
tracked model-free test suite, including a first typed `src/**/*.test.ts` test,
with catalog/package/hook/CI parity validated by the existing static check
catalog. A deliberately failing typed test is demonstrated to make the gate
exit nonzero, while the repository's production code, CLI behavior,
dependencies, policy, schema, skills and historical evidence remain unchanged.

## Scope

- The implementation MUST wire both previously undiscovered suites (`scripts/check-staleness.test.mjs` and `skills/rust-luminary/scripts/scan.test.mjs`) into the model-free gates (`package.json` `selftest`, `.githooks/pre-commit`, the `.github/workflows/skills.yml` validate job and matching catalog entries with exact files/test globs), or remove a suite only when a concrete blocker is evidenced and recorded instead of leaving it silently unwired.
- The implementation MUST add recursive typed test discovery for `src/**/*.test.ts` to package `selftest`, the pre-commit hook, CI and the catalog, preserving Node's recursive glob with shell-safe quoting/validation and keeping existing `.mjs` suite discovery unchanged and free of duplicate runs.
- The implementation MUST make `scripts/check-catalog.mjs`/`scripts/lib/check-catalog.mjs` validate the added globs and new entries, and keep package scripts, hook, workflow and pipeline declarations in exact catalog parity with updated counts/docs.
- The implementation MUST add a meaningful typed test `src/kernel/contracts/markdown.test.ts` (exercising the pure parser's frontmatter/list/section contract without duplication) and a model-free `scripts/lib/test-integrity.test.mjs` proving discovery of the previously unwired suites and typed tests is non-vacuous and that a deliberately failing typed test makes the configured invocation exit nonzero using only temporary fixtures that are cleaned up.
- The implementation MUST update `scripts/lib/typescript-migration-rules.test.mjs`, `scripts/lib/check-catalog.test.mjs`, `docs/analysis/architecture/typescript-migration-rules.md` and `docs/evals/check-catalog.md` to state the actual test discovery wiring, counts and rules truthfully with no stale `.mjs`-only or unwired claims.
- The implementation MUST NOT change production source, CLI behavior, skill-script runtime semantics, dependencies, `package-lock.json`, policy files, schemas, skills, historical evidence/specs/ADRs or `docs/README.md`.
- The implementation MUST NOT add files outside the declared list or leave temporary probes/fixtures in the repository or user directories.
- The implementation SHOULD record in `docs/evals/test-integrity.md` exact model-free commands, results, test counts, catalog counts, the failing-typed-test probe outcome, before/after discovery coverage and honest single-host/CI-unobserved limits.

## Non-Goals

- Out of scope: production behavior changes, new runtime or dev dependencies, a new test runner/framework/coverage floor, bulk conversion of legacy `.mjs` tests, editing test assertions outside the named migration-rule/catalog/doc truth sync, historical evidence/spec/ADR rewrites, `docs/README.md` edits, tags, pushes, paid model draws or network calls during validation.
- The second decomposition target (`src/capabilities/evidence/store.ts`) and all remaining V2.30.0 slices stay out of scope.

## Acceptance Criteria

1. Both previously unwired suites are wired into package selftest, the pre-commit hook, CI and the catalog and pass when run, and `test-integrity.test.mjs` proves discovery plus a failing typed test exits nonzero with clean temporary fixtures.
2. `src/kernel/contracts/markdown.test.ts` is discovered and executed through the `src/**/*.test.ts` globs in package selftest, hook, CI and catalog; catalog validation passes with updated entries/counts.
3. The migration-rules guardrail test/rule doc and check-catalog evidence reflect the actual wiring/counts truthfully; no stale `.mjs`-only/unwired statements remain.
4. `docs/evals/test-integrity.md` records exact commands/results/counts/probe evidence and honest limits.
5. Only the declared files change; no production behavior/dependency/policy/schema/CLI/history/docs README edit; all declared gates pass and spec-check holds.

## Open Questions

None.

## Prompt Notes

- **Entities:** The repository's configured model-free gates discover every tracked repository test suite, including both previously unwired standalone suites and a first real `src/**/*.test.ts` typed test, with catalog/package/hook/CI parity validated statically and a documented failing-typed-test probe; no production code or dependency changes.
- **Approach:** Read the declared sources and current configuration, implement only this bounded wiring slice, keep production behavior and existing assertions intact, validate with model-free fixtures and all declared gates, record exact evidence/results/limits, update this spec's Results/status, and commit locally without push or tag.
- **Norms:** Evidence over opinion; preserve existing `.mjs` discovery and behavior contracts; use isolated temporary fixtures with cleanup; distinguish observed results from unverified CI/host claims.
- **Safeguards:** Never edit files outside the declared list, add dependencies, change production behavior/policy/schema/CI policy beyond the declared wiring, weaken tests, fabricate results, rewrite historical provenance, mutate global state, or push/tag; stop and report a blocker rather than bypassing a hard constraint.

## Results

Implemented in this worktree on Node `v24.22.3` / npm `11.19.1` (macOS arm64,
base `d5a10f6`), only the 13 declared files changed, no push or tag.

- Wired the two previously undiscovered standalone suites once each:
  `node --test scripts/check-staleness.test.mjs` and
  `node --test skills/rust-luminary/scripts/scan.test.mjs` in package
  `selftest`, `.githooks/pre-commit`, `.github/workflows/skills.yml` validate
  job and catalog entries `staleness-tests` / `rust-luminary-tests` (exact
  `files` and `testGlobs`).
- Added recursive typed discovery `node --test "src/**/*.test.ts"` (shell-safe
  quoted command; Node expands `**`) to package `selftest`, hook, CI and
  catalog `typed-tests`; existing `.mjs` commands are unchanged, rendered once,
  and no test file is discovered by two catalog entries.
- Extended `scripts/check-catalog.mjs` / `scripts/lib/check-catalog.mjs` to
  expand recursive globs, quote recursive `**` args shell-safely, validate
  safe repo-relative globs/argv/`testGlobs`, and reject duplicate discovery;
  catalog parity is 18 checks, 4 profiles, 7 intentional differences, 0
  errors/0 warnings.
- Added `src/kernel/contracts/markdown.test.ts` (6 meaningful edge-contract
  tests, no duplication of the existing kernel contract suite) and
  `scripts/lib/test-integrity.test.mjs` (4 tests proving wiring, real
  non-vacuous recursive discovery, and a temporary failing typed test exits 1
  with fixture cleanup).
- Updated `scripts/lib/typescript-migration-rules.test.mjs`,
  `scripts/lib/check-catalog.test.mjs`,
  `docs/analysis/architecture/typescript-migration-rules.md` and
  `docs/evals/check-catalog.md`; recorded full commands/results/counts/probe/
  limits in `docs/evals/test-integrity.md`.

Observed gates: `node --test scripts/check-staleness.test.mjs` 7/7 pass;
`node --test skills/rust-luminary/scripts/scan.test.mjs` 4/4 pass;
`node --test "src/**/*.test.ts"` 6/6 pass;
`node --test scripts/lib/test-integrity.test.mjs` 4/4 pass;
`node --test scripts/lib/check-catalog.test.mjs` 11/11 pass;
`node --test scripts/lib/typescript-migration-rules.test.mjs` 7/7 pass;
`node --test scripts/lib/*.test.mjs` 727/727 pass; `npx tsc --noEmit` exit 0;
`npm run --silent boundaries` exit 0 (162 modules, 524 dependencies);
`node scripts/check-catalog.mjs` exit 0 (18 checks, 4 profiles, 7 differences);
`node scripts/check-docs-assurance.mjs` exit 0; check-capability-transparency
exit 0; `node scripts/check-evidence.mjs` exit 0; validate-skills exit 0 (18
SKILL.md); `node scripts/eval.mjs check --root skills` exit 0 (137 cases,
135 runnable, 2 manual); `node scripts/spec-check.mjs --spec
docs/specs/active/SPEC-0207-test-integrity-and-typed-test-discovery.md --base
HEAD~1` exit 0 contract holds; `git diff --check` clean.

Limits: single-host macOS observation; CI workflow was not executed and no
push/tag/model/network call occurred; shell glob quoting was verified
statically and by direct argv spawn, not an interactive matrix; frozen
`evals/*/fixtures/**` `.test.ts/.test.js` files remain fixture data; no new
runner, dependency, coverage or mutation floor; `docs/pipeline.md` was not in
scope and its declarations remain in exact catalog parity.
