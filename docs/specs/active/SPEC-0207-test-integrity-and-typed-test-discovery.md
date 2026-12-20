---
id: SPEC-0207
title: Test integrity and typed test discovery
status: ready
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
