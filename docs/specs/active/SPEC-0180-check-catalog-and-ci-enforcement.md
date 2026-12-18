---
id: SPEC-0180
title: Unified model-free check catalog with mandatory CI typecheck and NUL-safe changed-spec enforcement
status: implemented
priority: high
milestone: V2.23.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-206
profile: feature
created_at: 2026-12-18
updated_at: 2026-12-18
source_docs:
  - backlog/tasks/task-206 - ci-single-model-free-check-catalog-with-mandatory-typecheck-and-changed-spec-enforcement.md
  - https://github.com/ricardowendell/peritia/issues/110
  - https://github.com/ricardowendell/peritia/issues/91
  - docs/architecture.md
  - docs/pipeline.md
  - CONTRIBUTING.md
  - README.md
  - package.json
  - .github/workflows/skills.yml
  - .githooks/pre-commit
  - scripts/spec-check.mjs
depends_on:
  - SPEC-0179-activation-recovery-integrity
blocks: []
files:
  - scripts/lib/check-catalog.mjs
  - scripts/lib/check-catalog.test.mjs
  - scripts/check-catalog.mjs
  - scripts/check-changed-specs.mjs
  - package.json
  - .github/workflows/skills.yml
  - README.md
  - CONTRIBUTING.md
  - docs/evals/check-catalog.md
  - docs/specs/active/SPEC-0180-check-catalog-and-ci-enforcement.md
tests:
  - node --test scripts/lib/check-catalog.test.mjs
  - node scripts/check-catalog.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node --test scripts/lib/*.test.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0180-check-catalog-and-ci-enforcement.md
---

# SPEC-0180: Unified model-free check catalog with mandatory CI typecheck and NUL-safe changed-spec enforcement

> **V2.23.0 #110 P0/M5 production-quality first slice (delivery slice 1 + first
> CI wiring).** Inventories deterministic checks duplicated across
> `package.json`, `.github/workflows/skills.yml`, `.githooks/pre-commit` and
> `docs/pipeline.md` into one static model-free catalog with a parity validator,
> makes `npm run typecheck` and catalog parity mandatory in CI, and replaces the
> brittle shell loop for changed-spec checks with an explicit-base, NUL-safe
> helper. No new runner, dependency, lockfile, coverage ratchet, security/
> release workflow or policy change.

## Purpose

Baseline `2b039c9` runs one Linux Node 24 CI validate job (~87s) and a local
pre-commit hook that duplicates command lists from `package.json`,
`docs/pipeline.md` and README. The existing `typecheck` script is never run in
CI, and the PR-only changed-spec step iterates shell-expanded paths where
whitespace/newlines/renames are unsafe and empty base silently emits "skipped".
#110 requires one authoritative catalog with intentional profiles and observed
enforcement. This bounded slice delivers the static catalog/parity contract and
the first mandatory CI wiring; coverage ratchets, cross-platform/macOS matrix,
security workflow, rulesets and release workflow remain follow-up #110 slices.

## User Outcome

A maintainer runs `node scripts/check-catalog.mjs` and gets a deterministic
pass/fail report that every deterministic check across package scripts, CI,
pre-commit hook and pipeline policy matches the single catalog, with intentional
local/CI/hook differences documented; drift, missing scripts, empty test globs,
unknown checks/profiles or duplicate IDs fail nonzero. A contributor submitting
a PR sees mandatory `npm run typecheck` and catalog validation in CI, and
changed-spec validation fails closed on missing/invalid base and reports every
changed spec path safely (including spaces, newlines and renames). Local
`lint`/`selftest` aliases and `docs/pipeline.md` policy behave unchanged.

## Scope

- **F0 — static check catalog and parity validator
  (`scripts/lib/check-catalog.mjs`, `scripts/check-catalog.mjs`).**
  - Export a deterministic, data-only catalog (no check execution, no shell, no
    new runner) of every deterministic check currently declared in
    `package.json`, `.github/workflows/skills.yml`, `.githooks/pre-commit` and
    `docs/pipeline.md` (`lint`/`selftest`), plus `typecheck`,
    `check:catalog` and the changed-spec helper. Each entry declares stable ID,
    argv array (no shell string), source command/script, applicable profiles
    (`fast`, `full`, `ci`, `hook`), required/advisory classification,
    prerequisites (e.g. pinned dev install), effect class (for example
    read-only check, local evidence store read, temp-fixture/test writes),
    timeout, exit/output semantics, skip-reason rules, owner and intentional
    profile differences. Behavioural/paid evals stay explicitly outside the
    catalog as local-only, never required CI checks.
  - `scripts/check-catalog.mjs` validates catalog integrity and parity:
    unique IDs; known profiles; required checks present with correct modality;
    every referenced script path exists; every referenced test glob expands to
    at least one existing file (empty glob fails); required checks in
    `package.json`, CI workflow, pre-commit hook and pipeline `lint`/`selftest`
    are represented; documented intentional differences (for example
    `check-evidence` is local-only and excluded from CI; spec-check is PR-only in
    CI; hook is a subset; legacy `lint`/`selftest` aliases preserved) exactly
    match the actual files. It prints deterministic concise output (stable
    ordering, no timestamps), may support `--json`, and exits 0 valid, 1 parity/
    integrity violation, 2 usage/read/parse error. It never executes catalog
    checks, runs a model, touches the network or writes project state.
  - Missing mandatory tools, unknown required results, skipped required checks
    or stale/unparseable inputs must fail nonzero, never pass.

- **F1 — mandatory CI wiring and NUL-safe changed-spec enforcement
  (`package.json`, `.github/workflows/skills.yml`,
  `scripts/check-changed-specs.mjs`).**
  - `package.json`: add only the `check:catalog` script
    (`node scripts/check-catalog.mjs`); keep existing `lint`, `selftest`,
    `typecheck` and `boundaries` scripts and their behavior unchanged; no
    dependency, devDependency or lockfile change.
  - `.github/workflows/skills.yml`: in the existing mandatory `validate` job,
    run `npm run typecheck` and `node scripts/check-catalog.mjs` (or
    `npm run check:catalog`) as required steps without `continue-on-error`, and
    preserve existing validate steps. Replace the inline shell loop in the
    PR-only "Spec contract for changed specs" step with
    `node scripts/check-changed-specs.mjs --base "$BASE_SHA"` using the existing
    explicit PR base environment; do not add new jobs, permissions, triggers,
    caching, security/release workflows or admin/ruleset changes.
  - `scripts/check-changed-specs.mjs`: require a non-empty `--base <sha>`
    argument; validate it resolves as a git commit (`git rev-parse --verify`);
    fail nonzero (never silently pass/skip) when base is missing, empty,
    invalid or git diff fails. Collect added/copied/modified/renamed spec paths
    with `git diff -z --name-only --diff-filter=ACMR <base>...HEAD -- docs/specs
    docs/specs/active` and split on NUL bytes; pass each exact path and the
    explicit base as argv to `node scripts/spec-check.mjs` without shell
    interpolation, so spaces/newlines/renames are preserved. A legitimately
    empty changed-spec set exits 0 with an explicit message after a valid base;
    any failing/invalid changed spec makes the helper exit nonzero; usage/input
    errors exit 2. No duplicate spec-check logic.

- **F2 — negative/positive fixtures, docs and model-free evidence
  (`scripts/lib/check-catalog.test.mjs`, `README.md`, `CONTRIBUTING.md`,
  `docs/evals/check-catalog.md`).**
  - Tests verify catalog integrity/parity against the real repository and
    negative fixtures in temp dirs/memory: removed/renamed required check or
    workflow step, missing script file, empty test glob, duplicate ID, unknown
    profile, required marked advisory, pipeline/hook/package drift all fail
    nonzero with actionable diagnostics; current repository exits 0. Changed-
    spec helper tests create temp git repos/fixtures proving: a failing changed
    spec exits nonzero; a missing/empty/invalid base exits nonzero; base
    without changes exits 0 explicitly; paths with spaces and newlines and a
    renamed spec path are passed intact to spec-check and verified. Tests do
    not modify the real repository, CI, dependencies or evidence store.
  - Update `README.md` and `CONTRIBUTING.md` command sections to point at the
    single catalog/validator and the CI mandatory typecheck/catalog/changed-spec
    behavior, documenting intentional local/CI/PDLC/hook differences and that
    behavioural/paid evals remain local. The declared dependency on SPEC-0179
    sequences the shared `README.md` edit only; do not modify activation
    behavior or recovery code/tests. Update `docs/pipeline.md` references in
    docs only if truthful; do not edit `docs/pipeline.md` itself.
  - `docs/evals/check-catalog.md` records exact model-free commands/results,
    test counts, catalog/profile/difference matrix, measured baseline wall time
    if captured and honest limits (CI negative PR evidence only if actually
    observed; otherwise say pending until pushed; Linux-only current workflow;
    no coverage/security/macOS matrix yet).

## Non-Goals

- No new evaluation/check runner, verifier framework, orchestration, parallel
  task runner, remote service or execution of checks by `check-catalog.mjs`;
  no replacement of `spec-check.mjs`, `eval.mjs` or existing scripts.
- No coverage floor/ratchet, Biome/format/lint introduction, property/mutation/
  performance suite, security workflow, Dependabot, release workflow, code
  scanning, GitHub rulesets/branch-protection changes, admin ops, macOS/Windows
  CI matrix or caching (follow-up #110/#111/#116 slices).
- No dependency/devDependency/lockfile change, package publication (#71),
  native adapter (#70), paid/behavioural evaluation in CI, secret/provider
  dependency, model/network call, global mutation or tag.
- No change to `docs/pipeline.md` policy/lint/selftest commands, eval harness
  freeze, CLI behavior/contracts, frozen fixtures/evidence contracts/historical
  artifacts or active-horizon policy.

## Acceptance Criteria

1. `scripts/lib/check-catalog.mjs` is a deterministic data-only catalog (no
   execution/shell) with stable entries covering every deterministic check
   currently in package scripts, CI validate job, pre-commit hook and pipeline
   `lint`/`selftest`, plus typecheck, catalog validation and changed-spec
   validation, each with ID/argv/profiles/modality/prerequisites/effect/timeout/
   exit semantics/skip rules/owner/intentional differences; paid/behavioural
   evals excluded as local-only.
2. `node scripts/check-catalog.mjs` validates catalog integrity/parity and exits
   0 on the current repository, 1 on drift/integrity failure and 2 on usage/read
   errors; it detects duplicate IDs, unknown profiles, required→advisory
   downgrade, missing required check/script/empty glob and package/workflow/
   hook/pipeline drift, and never executes a check or a model.
3. `.github/workflows/skills.yml` mandates `npm run typecheck` and catalog
   validation in the existing validate job without `continue-on-error`,
   preserves existing validate steps, and delegates changed-spec validation to
   `scripts/check-changed-specs.mjs --base "$BASE_SHA"`; `package.json` adds
   only `check:catalog` with no dependency/lockfile change and legacy scripts
   preserved.
4. `scripts/check-changed-specs.mjs` requires explicit valid `--base`, uses
   NUL-safe `git diff -z` and argv (never shell interpolation), handles spaces/
   newlines/renames, fails nonzero on a failing changed spec or missing/empty/
   invalid base, exits 0 explicitly when valid base has no changed specs, and
   reuses `scripts/spec-check.mjs --spec <path> --base <base>`.
5. Negative and positive tests in `scripts/lib/check-catalog.test.mjs` pass;
   README/CONTRIBUTING/docs evidence accurately describe catalog, profiles,
   intentional differences, commands, results and limits. Only the 10 declared
   files change; listed tests, `tsc --noEmit`, `boundaries`, full lib tests,
   `check-evidence` and `spec-check` pass.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST define one authoritative static
  data-only check catalog in `scripts/lib/check-catalog.mjs` covering every
  deterministic check currently run by package scripts, CI workflow, pre-commit
  hook and pipeline `lint`/`selftest` plus typecheck, catalog validation and
  changed-spec validation, with IDs, argv without shell, profiles,
  required/advisory, prerequisites, effects, timeouts, exit/output semantics,
  skip rules, owner and intentional differences, excluding paid/behavioural
  evals. It MUST validate catalog integrity and parity in
  `scripts/check-catalog.mjs` with exit 0 valid, 1 drift/integrity failure and 2
  usage/read error, rejecting duplicate IDs, unknown profiles, missing required
  checks, missing scripts, empty test globs and package/workflow/hook/pipeline
  drift, without executing checks or claiming unknown/skipped required checks
  pass. It MUST wire mandatory `npm run typecheck` and catalog validation into
  the existing `.github/workflows/skills.yml` validate job without
  `continue-on-error`, preserving existing checks. It MUST implement
  `scripts/check-changed-specs.mjs` requiring explicit valid `--base`, using
  NUL-safe `git diff -z` and direct argv to handle spaces/newlines/renames, and
  running `scripts/spec-check.mjs --spec <path> --base <base>` per changed spec
  with nonzero exit on any failure or missing/empty/invalid base. It MUST add
  only the `check:catalog` script to `package.json` and preserve legacy
  `lint`/`selftest`/`typecheck`/`boundaries` behavior and unchanged
  `docs/pipeline.md` policy. It MUST add negative fixtures proving catalog
  drift/missing script/empty glob/duplicate/unknown and failing changed spec/
  missing base/space/newline path failures, plus positive current parity. It
  MUST update README/CONTRIBUTING and `docs/evals/check-catalog.md` with the
  catalog, profiles, intentional differences, exact model-free commands,
  results and honest limits. It MUST NOT add dependencies/lockfile changes,
  new eval/check runners, extra CI jobs/permissions/security/release workflows,
  coverage/format/lint ratchets, paid evals, policy/contract/CLI changes or
  tag. It SHOULD keep validator output deterministic and concise, reuse
  existing `spec-check.mjs`, and keep tests in temporary fixtures without
  modifying the real repository or evidence store.
- Entities: deterministic check, check ID, argv (no shell), profile (`fast`,
  `full`, `ci`, `hook`), required/advisory, prerequisite, effect class, timeout,
  exit/output semantics, skip reason, owner, intentional difference, catalog
  parity, missing script/empty glob/duplicate ID/unknown profile, existing
  `lint`/`selftest`/`typecheck`/`boundaries` scripts, CI `validate` job,
  PR-only changed-spec enforcement, explicit `--base`, NUL-safe `git diff -z`,
  space/newline/rename paths, `spec-check.mjs --spec <path> --base <base>`,
  local-only `check-evidence`, paid/behavioural evals excluded.
- Approach: Inspect `package.json`, `.github/workflows/skills.yml`,
  `.githooks/pre-commit`, `docs/pipeline.md`, `scripts/spec-check.mjs`,
  README/CONTRIBUTING and script inventory; define catalog entries/differences;
  implement validator + changed-spec helper; wire package/CI; add tests first
  for negative fixtures; update docs/evidence; run gates.
- Structure: `scripts/lib/check-catalog.mjs`,
  `scripts/check-catalog.mjs`, `scripts/check-changed-specs.mjs`,
  `scripts/lib/check-catalog.test.mjs`, `package.json`,
  `.github/workflows/skills.yml`, `README.md`, `CONTRIBUTING.md`,
  `docs/evals/check-catalog.md`, this spec. No changes to dependencies/
  lockfile, `docs/pipeline.md`, `spec-check.mjs` behavior, eval harness,
  contracts, CLI, hooks or frozen artifacts (hook and pipeline are read for
  parity only).
- Operations: Step 1 write red negative/positive tests for catalog validation
  and changed-spec helper. Step 2 implement catalog data module and validator.
  Step 3 add `check:catalog`, wire workflow typecheck/catalog/changed-spec
  steps. Step 4 implement NUL-safe helper; run tests; update docs/evidence;
  update this spec Results/status implemented; run listed gates and
  `spec-check --base HEAD~1`; confirm only 10 declared files changed.
- Norms: Model-free deterministic checks only; architecture boundary rules
  (`docs/architecture.md`), no shell interpolation in new scripts, Node 24 ESM,
  deterministic concise output, truthful evidence/limits, Conventional Commit
  locally, no push.
- Safeguards: Do not alter `docs/pipeline.md`, dependencies/lockfile, eval
  harness or existing check semantics; do not introduce a parallel runner, new
  CI job/permissions/workflow, coverage/format ratchet, secrets, network/model/
  paid draw, global mutation or tag; tests use temp dirs/git repos and clean up;
  keep regular checks' existing gates green.
- Tests: catalog integrity positive/negative (duplicate, unknown profile,
  required downgrade, missing script, empty glob, package/workflow/hook/pipeline
  drift); validator CLI exit 0/1/2 and deterministic output; workflow mandatory
  typecheck/catalog step presence and no continue-on-error; changed-spec helper
  temp git repo failing spec nonzero, missing/empty/invalid base nonzero, empty
  change exit 0 explicit, paths with spaces/newlines and rename preserved;
  current repo `node scripts/check-catalog.mjs` 0; full lib tests, typecheck,
  boundaries, check-evidence, spec-check; README/CONTRIBUTING/evidence
  accuracy.

## Results

Implemented the static model-free check catalog and parity validator:
`scripts/lib/check-catalog.mjs` is a data-only catalog (13 checks, profiles
`fast`/`full`/`ci`/`hook`, required classification, prerequisites, effect
classes, timeouts, exit/output semantics, skip rules, owner, intentional
differences and explicit local-only paid exclusions) with pure parsers and
validators; `scripts/check-catalog.mjs` validates integrity and exact parity
with `package.json`, `.github/workflows/skills.yml`, `.githooks/pre-commit` and
`docs/pipeline.md` (`--root`, `--json`, `--help`; exit 0 valid, 1 integrity or
parity violation, 2 usage/read/parse error without executing checks). Added
only `check:catalog` to `package.json`, wired mandatory `npm run typecheck` and
`node scripts/check-catalog.mjs` into the existing CI `validate` job without
`continue-on-error`, and replaced the PR-only inline shell spec loop with
`node scripts/check-changed-specs.mjs --base "$BASE_SHA"`.
`scripts/check-changed-specs.mjs` requires an explicit valid `--base`, uses
NUL-safe `git diff -z` and direct argv to `scripts/spec-check.mjs` per changed
spec, exits 1 on a failing spec, 2 on usage/invalid-base/git errors and 0
explicitly when a valid base has no changed specs. `scripts/lib/check-catalog.test.mjs`
adds 11 positive/negative fixture and temp-git-repo tests (red first, then
green). Updated `README.md`, `CONTRIBUTING.md` and
[`docs/evals/check-catalog.md`](../../evals/check-catalog.md) with catalog,
profiles, intentional differences, exact model-free commands/results and honest
limits (CI negative-PR and Linux-run evidence pending until pushed; static
parity does not execute checks; paid evals stay local).

Observed gates: `node --test scripts/lib/check-catalog.test.mjs` exit 0
(`tests 11, pass 11, fail 0`); `node scripts/check-catalog.mjs` exit 0
(`ok check catalog — 13 checks, 4 profiles, 7 intentional differences; 0 errors,
0 warnings`); `npx tsc --noEmit` exit 0 (`TypeScript: No errors found`);
`npm run --silent boundaries` exit 0
(`no dependency violations found (122 modules, 363 dependencies cruised)`);
`node --test scripts/lib/*.test.mjs` exit 0 (`tests 465, pass 465, fail 0`);
`node scripts/check-evidence.mjs` exit 0 (`6 documents, 0 errors, 0 warnings`);
`node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0180-check-catalog-and-ci-enforcement.md --base HEAD~1`
after the commit exits 0 with only the pre-existing `depends_on-asymmetric`
warning (SPEC-0179 does not list SPEC-0180 in `blocks:`) and no errors; and
`git diff --name-only HEAD~1` lists exactly the 10 declared files. Only the 10
declared files changed; no dependency, lockfile, `docs/pipeline.md`,
`spec-check.mjs` behavior, eval harness, CLI/contract, frozen artifact or push
was touched.
