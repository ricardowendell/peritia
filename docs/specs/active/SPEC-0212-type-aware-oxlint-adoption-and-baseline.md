---
id: SPEC-0212
title: Type-aware Oxlint adoption with explicit exception baseline
status: implemented
priority: high
milestone: V2.31.0
capabilities:
  - pipeline
  - evals
task: TASK-238
profile: feature
created_at: 2026-12-20
updated_at: 2026-12-20
source_docs:
  - backlog/tasks/task-238 - pipeline-adopt-type-aware-Oxlint-with-explicit-exception-baseline.md
  - 'https://github.com/ricardowendell/peritia/issues/91'
  - 'https://github.com/ricardowendell/peritia/issues/110'
  - docs/analysis/architecture/static-analysis-evaluation.md
  - docs/evals/static-analysis-evaluation.md
  - docs/analysis/architecture/static-analysis-fixtures.json
  - scripts/lib/static-analysis-evaluation.test.mjs
  - docs/decisions/ADR-0013-stryker-dev-only-evaluation-pilot.md
  - docs/analysis/architecture/typescript-migration-rules.md
  - scripts/lib/check-catalog.mjs
  - scripts/lib/check-catalog.test.mjs
  - scripts/lib/typescript-migration-rules.test.mjs
  - package.json
  - .github/workflows/skills.yml
  - CONTRIBUTING.md
  - docs/evals/check-catalog.md
depends_on: []
blocks:
  - SPEC-0213-linux-ci-platform-coverage
files:
  - package.json
  - package-lock.json
  - .oxlintrc.json
  - scripts/check-code-lint.mjs
  - scripts/lib/fixtures/oxlint-baseline.json
  - scripts/lib/code-lint.test.mjs
  - scripts/lib/property-baseline.test.mjs
  - scripts/lib/check-catalog.mjs
  - scripts/lib/check-catalog.test.mjs
  - scripts/lib/typescript-migration-rules.test.mjs
  - scripts/lib/static-analysis-evaluation.test.mjs
  - .github/workflows/skills.yml
  - CONTRIBUTING.md
  - docs/decisions/ADR-0014-type-aware-oxlint-dev-only-adoption.md
  - docs/decisions/README.md
  - docs/analysis/architecture/typescript-migration-rules.md
  - docs/evals/check-catalog.md
  - docs/evals/code-lint-adoption.md
  - docs/specs/active/SPEC-0212-type-aware-oxlint-adoption-and-baseline.md
tests:
  - npm run lint:code
  - node --test scripts/lib/code-lint.test.mjs
  - node --test scripts/lib/check-catalog.test.mjs
  - node --test scripts/lib/typescript-migration-rules.test.mjs
  - node --test scripts/lib/static-analysis-evaluation.test.mjs
  - node --test scripts/lib/release-archive.test.mjs
  - node --test scripts/lib/consumer-smoke.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0212-type-aware-oxlint-adoption-and-baseline.md --base HEAD~1
---

# SPEC-0212: Type-aware Oxlint adoption with explicit exception baseline

> **V2.31.0 bounded adoption slice.** Adopt the single qualifying static-analysis
> candidate from `SPEC-0210` (`oxlint@1.98.0` + `oxlint-tsgolint@7.1.2000`)
> dev-only through accepted ADR-0014, with lint-only rules, no formatter or
> auto-fix, a reassessed current-tree exception/remediation baseline, a
> fail-closed baseline runner and mandatory CI enforcement. No runtime
> dependency, archive change, CLI/production behavior change, broad source
> rewrite, tag or model draw.

## Purpose

`SPEC-0210` evaluated Biome, Oxlint, ESLint and the owned `tsc`/review baseline
against frozen criteria and recommended only `oxlint-typeaware`, with no
adoption, config or CI change. The human-approved V2.31.0 direction adopts
exactly that candidate dev-only after a separate ADR and bounded spec, but
requires reassessment of the historical 84 narrowing-assertion findings against
current source and an explicit exception/remediation baseline before mandatory
enforcement. This slice delivers the approved tooling and gate without
introducing auto-fix, formatting churn or an unapproved source rewrite.

## User Outcome

Maintainers get an exact-pinned dev-only type-aware lint gate over the
TypeScript source that detects explicit `any`, non-null assertions, unsafe type
assertions and forbidden/unjustified TypeScript directives, blocks new or
unexplained findings, keeps every pre-existing finding explicit and reviewable,
and leaves formatting, runtime dependencies, release archives and production
behavior unchanged. The evidence page records the actual current-tree finding
set rather than assuming the historical 84.

## Scope

- The implementation MUST add ADR-0014 as accepted human authority for the exact dev-only pins `oxlint@1.98.0` and `oxlint-tsgolint@7.1.2000` (with their locked platform closure), record the verified metadata/provenance/archive-exclusion limits from `SPEC-0210`, and index the ADR in `docs/decisions/README.md`.
- The implementation MUST add those two exact versions to `package.json` `devDependencies` only (no range/tag), update `package-lock.json` with integrity/license-resolution metadata, keep `dependencies` exactly `{ "commander": "15.1.0" }`, and keep all new packages excluded from runtime code, the release archive, the runtime-only checkout and clean-consumer smoke.
- The implementation MUST add `.oxlintrc.json` configuring type-aware lint-only rules for explicit `any`, non-null assertions, unsafe type assertions (`typescript/no-unsafe-type-assertion`), and `typescript/ban-ts-comment` that rejects `@ts-ignore`/`@ts-nocheck` and requires a meaningful description for `@ts-expect-error`; no formatter, auto-fix, `--fix`/`--write` or non-declared rule category is enabled.
- The implementation MUST add `scripts/check-code-lint.mjs` (invoked by package script `lint:code`) as a model-free, read-only fail-closed runner that executes the locally installed Oxlint closure on `src/**/*.ts`, compares diagnostics to the explicit checked-in baseline `scripts/lib/fixtures/oxlint-baseline.json`, fails with nonzero on new/unmatched findings, stale or malformed baseline entries, tool/config errors, or missing local tool (never falls back to npx/network), and performs no writes or fixes.
- The implementation MUST reassess the current `src/**/*.ts` findings under the adopted rules against the historical 84 findings across 12 files at `d5a10f6`, triage every current finding in the explicit baseline with an allowed source fingerprint (file/rule/source hash), rationale/category and review/remediation trigger, and record exact before/after counts per file; no wildcard path/rule suppression or blanket category disable is allowed.
- The implementation MUST add `scripts/lib/code-lint.test.mjs` with model-free positive and negative controls that prove the real current tree passes the baseline, a synthetic new/unbaselined finding fails, a changed source fingerprint or stale baseline entry fails, malformed baseline/tool absence fails closed, and no file is written; all temporary fixtures are removed on every path.
- The implementation MUST update `scripts/lib/property-baseline.test.mjs`'s exact package-script/catalog assertions for the approved `lint:code` script and dev pins without weakening or removing its fast-check/pure-rand/Stryker closure, archive-exclusion or property-baseline assertions.
- The implementation MUST add package script `lint:code` to `scripts/lib/check-catalog.mjs` (`PACKAGE_SCRIPTS`, check entry `code-lint`, dev-dependency metadata/tooling metadata and intentional-difference text) and wire a mandatory `npm run lint:code` step into `.github/workflows/skills.yml` without `continue-on-error`; update catalog tests/expected counts and all affected parity fixtures.
- The implementation MUST update `scripts/lib/static-analysis-evaluation.test.mjs` so the historical `SPEC-0210` fixture/evaluation facts remain intact while the live repository assertion accepts the approved ADR-0014 adoption exactly (exact pins/config/script/CI step and no Biome/ESLint/runtime/archive adoption) rather than failing on the old no-adoption snapshot.
- The implementation MUST update `scripts/lib/typescript-migration-rules.test.mjs`, `docs/analysis/architecture/typescript-migration-rules.md`, `docs/evals/check-catalog.md` and `CONTRIBUTING.md` to state the adopted lint gate, exact current counts and lint-only limits truthfully with no stale \"review-only\" claim for the enforced rules.
- The implementation MUST create `docs/evals/code-lint-adoption.md` recording exact model-free commands/results, current historical-vs-actual findings, baseline disposition summary, negative-control outcomes, timing/offline observations, archive exclusion and honest single-host/CI-unobserved limits.
- The implementation MUST NOT run auto-fix/formatter rewrites, reformat source, change production runtime behavior, CLI contract files, frozen fixtures, release archive metadata/allowlists, policy, schema, skills, ADRs earlier than ADR-0014 or historical evidence, and MUST NOT create/change tags, versions, CHANGELOG sections or releases.
- The implementation MUST NOT edit files outside the declared list or leave temporary fixtures/installs behind, apart from the exact dependency/lockfile update in the working tree.

## Non-Goals

- Out of scope: formatter/prettier/Biome adoption; auto-fix; repo-wide source or formatting rewrite; remediating all pre-existing findings in this slice (the explicit exception/remediation baseline is the authorized alternative until a later remediation slice); changing runtime dependencies, archive/runtime closure, CLI behavior, schemas or policy; macOS/Windows runners; tags, version bump, release publication or paid/model draws.
- Other V2.31.0 slices (CI platform parallelization, security baseline, preview version/CHANGELOG, readiness reconciliation) remain separate specs.

## Acceptance Criteria

1. ADR-0014 is accepted/indexed, `package.json`/`package-lock.json` add only exact dev dependencies `oxlint@1.98.0` and `oxlint-tsgolint@7.1.2000` (plus locked dev closure), runtime dependencies/archive closure are unchanged and the new tooling stays out of archive/consumer smoke.
2. `.oxlintrc.json`, `scripts/check-code-lint.mjs`, `scripts/lib/fixtures/oxlint-baseline.json` and `scripts/lib/code-lint.test.mjs` implement and prove the lint-only gate, current-tree reassessment/triage, fail-closed baseline behavior and no-write/no-auto-fix semantics with cleanup.
3. `npm run lint:code` is registered in package/catalog/CI exactly once, catalog parity/tests pass with updated counts, workflow security/catalog checks remain green, and no `continue-on-error` or network fallback is introduced.
4. `docs/evals/code-lint-adoption.md` and updated migration-rules/check-catalog/CONTRIBUTING docs record exact commands/results/current counts/limits; `static-analysis-evaluation.test.mjs` preserves historical evaluation integrity while validating approved adoption.
5. Only the declared files change; no runtime/archive/CLI/policy/schema/formatter/auto-fix/version/tag/CHANGELOG/history/docs README change; all declared gates pass and spec-check holds.

## Prompt Notes

- **Entities:** A human-approved dev-only type-aware Oxlint adoption with exact pins, lint-only rules, a reassessed explicit exception/remediation baseline for current existing findings, a fail-closed no-write baseline runner and model-free positive/negative tests, mandatory package/catalog/CI enforcement, updated guardrail/evidence docs, and no auto-fix/formatter/runtime/archive/tag change.
- **Approach:** Read the declared evaluation/ADR/catalog/guardrail sources and current tree first; install only the exact two dev pins and generate/verify the lockfile; run the current-tree lint to reassess findings; build the explicit baseline and runner/tests; wire package/catalog/CI and update the historical-evaluation test without weakening it; run all declared gates, record exact evidence/limits, update spec Results/status and commit locally without push or tag.
- **Norms:** Evidence over opinion; preserve the SPEC-0210 frozen fixture and historical no-adoption record; re-measure current counts from the final worktree; never hide findings via wildcard suppressions; use isolated temporary fixtures with cleanup; distinguish verified local results from unobserved Linux/CI/live release claims.
- **Safeguards:** Never edit files outside the declared list; never add runtime dependencies or archive entries; never enable formatter, auto-fix, `--fix`/`--write` or repo-wide rewrite; never modify frozen fixtures, earlier ADRs/history, policy, schemas, version/CHANGELOG or tags; never fabricate counts/outputs or bypass a red gate; stop and report a blocker instead of bypassing a constraint.

## Results

Implemented the declared slice in the dispatch worktree on Node `v24.22.3` /
npm `11.19.1` (macOS 27.2.1 arm64), including the human scope amendment
`1ad538d` for the `scripts/lib/property-baseline.test.mjs` parity update:

- **ADR-0014** added as accepted authority for exact dev-only
  `oxlint@1.98.0` + `oxlint-tsgolint@7.1.2000` with verified metadata/
  provenance/archive-exclusion limits and indexed in `docs/decisions/README.md`;
  `package.json` adds only those two exact `devDependencies` (root
  `dependencies` remains `{ "commander": "15.1.0" }`) and `package-lock.json`
  adds the 27-entry all-MIT dev-only closure (0 nested; optional platform
  bindings locked; 298 lock entries including root).
- **Lint-only config/gate:** `.oxlintrc.json` disables every rule category,
  enables only the `typescript` plugin, denies exactly
  `typescript/no-explicit-any`, `typescript/no-non-null-assertion`,
  `typescript/no-unsafe-type-assertion` and `typescript/ban-ts-comment`
  (`ts-ignore`/`ts-nocheck` rejected; `ts-expect-error` requires a >=10-char
  description), `denyWarnings: true`, no formatter/auto-fix. Read-only
  `scripts/check-code-lint.mjs` (`npm run lint:code`) executes only the local
  exact-pinned closure over `src/**/*.ts`, compares `(file, rule,
  source_sha256)` multisets to `scripts/lib/fixtures/oxlint-baseline.json`,
  and fails closed on new/stale/malformed/config/tool/missing-local-tool
  errors with no npx/network fallback and no writes.
- **Reassessment:** historical `SPEC-0210` baseline 84 findings across 12 files
  at `d5a10f6`; current re-measured tree has **85 findings across 16 files**,
  all `typescript/no-unsafe-type-assertion`: the 26 historical `context.ts`
  findings moved into `context/analyze.ts` (3), `context/handover.ts` (1),
  `context/normalize.ts` (2) and `context/render.ts` (20), the other 11 files
  keep 58 findings unchanged, and `context-decomposition.test.ts` adds 1
  existing test-fixture assertion. Every finding is an explicit baseline entry
  with fingerprint, line/column context, category (31 unknown-boundary, 31
  validated-field, 18 union-guard, 4 array-element, 1 test-fixture),
  rationale and remediation trigger; no wildcard/blanket suppression.
- **Tests/catalog/CI/docs:** `scripts/lib/code-lint.test.mjs` has 6 passing
  model-free positive/negative controls (real tree pass/no-write, rule firing,
  clean fixture, new finding, fingerprint drift/stale, malformed baseline/
  config/tool absence with npx sentinel, cleanup). `property-baseline.test.mjs`
  was updated only for the approved `lint:code` script and `oxlint`/
  `oxlint-tsgolint` dev pins while preserving its fast-check/pure-rand/Stryker
  closure, archive-exclusion and property assertions.
  `check-catalog.mjs`/`check-catalog.test.mjs` register `code-lint`/`lint:code`,
  dev/tooling metadata and `code-lint-baseline` (19 checks, 4 profiles, 8
  intentional differences); `.github/workflows/skills.yml` runs mandatory
  `npm run lint:code` without `continue-on-error`.
  `static-analysis-evaluation.test.mjs` preserves the historical SPEC-0210
  fixture/evidence facts and validates the exact ADR-0014 adoption while still
  rejecting Biome/ESLint/runtime/archive adoption. Migration-rules doc/test,
  `docs/evals/check-catalog.md`, `CONTRIBUTING.md` and the new
  `docs/evals/code-lint-adoption.md` state the enforced lint-only gate, exact
  current counts and limits with no stale review-only claim for the enforced
  rules.
- **Observed gates:** `npm run lint:code` exit 0 (`ok code lint — 85 findings
  across 50 files match 85 explicit baseline entries; 0 new, 0 stale`);
  `code-lint.test` 6/6; `property-baseline.test` 3/3;
  `check-catalog.test` 11/11; `typescript-migration-rules.test` 8/8;
  `static-analysis-evaluation.test` 6/6; `release-archive.test` 16/16;
  `consumer-smoke.test` 5/5; `node --test scripts/lib/*.test.mjs` exit 0
  (tests 749, pass 749, fail 0); `npx tsc --noEmit` exit 0 with empty
  stdout/stderr (0 bytes each, no errors); `npm run --silent boundaries` exit 0 (173 modules, 561
  dependencies, no dependency violations); `check-docs-assurance.mjs` exit 0;
  `check-capability-transparency.mjs` exit 0; `check-catalog.mjs` exit 0
  (19 checks, 4 profiles, 8 intentional differences); `check-evidence.mjs`
  exit 0; `validate-skills.mjs --root skills` exit 0 (18 SKILL.md, All clear);
  `eval.mjs check --root skills` exit 0 (137 cases, 135 runnable/2 manual, 135
  staged, No findings). Offline sandbox run under `sandbox-exec ... (deny
  network*)` with isolated HOME/XDG/TMPDIR matched the same exit 0/output;
  7-sample timing raw `[216.908, 127.709, 140.626, 130.536, 120.254, 122.501,
  120.362]` ms (min 120.254, median 127.709, max 216.908, single host);
  archive/runtime checkout contain only `node_modules/commander` (no
  Oxlint/tsgolint).
- **Final verification:** `node scripts/spec-check.mjs --spec
  docs/specs/active/SPEC-0212-type-aware-oxlint-adoption-and-baseline.md --base
  HEAD~1` exit 0 — `ok /Users/wendell/code/personal/public/peritia/.lane/trees/SPEC-0212-type-aware-oxlint-adoption-and-baseline/docs/specs/active/SPEC-0212-type-aware-oxlint-adoption-and-baseline.md — contract holds`;
  `git diff --name-only HEAD~1` lists exactly the 19 declared files; local
  commit made normally (pre-commit hook passed, no `--no-verify`), no push or
  tag. No auto-fix/formatter/source rewrite, runtime/archive/CLI/policy/
  schema/skill/tag/version/CHANGELOG or earlier-ADR change was made.
