---
spec: SPEC-0180
spec_sha: 4c7ed9499e21c3490bf827fd602cfd04947d70b977dfffb1d38c68d236759249
contract_sha: 150ebec0278dfa93fc51ddcf516ca077dbd3ffd8a4950103d60b03c278809be2
---

# Implementation Prompt: SPEC-0180 Unified model-free check catalog with mandatory CI typecheck and NUL-safe changed-spec enforcement

## Source Spec

- docs/specs/active/SPEC-0180-check-catalog-and-ci-enforcement.md

## Requirements

- [required] [OB-1] MUST define one authoritative static data-only check catalog in `scripts/lib/check-catalog.mjs` covering every deterministic check currently run by package scripts, CI workflow, pre-commit hook and pipeline `lint`/`selftest` plus typecheck, catalog validation and changed-spec validation, with IDs, argv without shell, profiles, required/advisory, prerequisites, effects, timeouts, exit/output semantics, skip rules, owner and intentional differences, excluding paid/behavioural evals (source: SPEC-0180 OB-1).
- [required] [OB-2] MUST validate catalog integrity and parity in `scripts/check-catalog.mjs` with exit 0 valid, 1 drift/integrity failure and 2 usage/read error, rejecting duplicate IDs, unknown profiles, missing required checks, missing scripts, empty test globs and package/workflow/hook/pipeline drift, without executing checks or claiming unknown/skipped required checks pass (source: SPEC-0180 OB-2).
- [required] [OB-3] MUST wire mandatory `npm run typecheck` and catalog validation into the existing `.github/workflows/skills.yml` validate job without `continue-on-error`, preserving existing checks (source: SPEC-0180 OB-3).
- [required] [OB-4] MUST implement `scripts/check-changed-specs.mjs` requiring explicit valid `--base`, using NUL-safe `git diff -z` and direct argv to handle spaces/newlines/renames, and running `scripts/spec-check.mjs --spec <path> --base <base>` per changed spec with nonzero exit on any failure or missing/empty/invalid base (source: SPEC-0180 OB-4).
- [required] [OB-5] MUST add only the `check:catalog` script to `package.json` and preserve legacy `lint`/`selftest`/`typecheck`/`boundaries` behavior and unchanged `docs/pipeline.md` policy (source: SPEC-0180 OB-5).
- [required] [OB-6] MUST add negative fixtures proving catalog drift/missing script/empty glob/duplicate/unknown and failing changed spec/missing base/space/newline path failures, plus positive current parity (source: SPEC-0180 OB-6).
- [required] [OB-7] MUST update README/CONTRIBUTING and `docs/evals/check-catalog.md` with the catalog, profiles, intentional differences, exact model-free commands, results and honest limits (source: SPEC-0180 OB-7).
- [required] [OB-8] MUST NOT add dependencies/lockfile changes, new eval/check runners, extra CI jobs/permissions/security/release workflows, coverage/format/lint ratchets, paid evals, policy/contract/CLI changes or tag (source: SPEC-0180 OB-8).
- [suggested] [OB-9] SHOULD keep validator output deterministic and concise, reuse existing `spec-check.mjs`, and keep tests in temporary fixtures without modifying the real repository or evidence store (source: SPEC-0180 OB-9).
- [required] Cover static catalog and parity validator, mandatory CI typecheck/catalog wiring, NUL-safe explicit-base changed-spec helper, negative/positive fixtures, and truthful docs/evidence (source: SPEC-0180 Scope F0–F2).

## Entities

- [required] deterministic check, check ID, argv (no shell), profile (`fast`, `full`, `ci`, `hook`), required/advisory, prerequisite, effect class, timeout, exit/output semantics, skip reason, owner, intentional difference, catalog parity, missing script/empty glob/duplicate ID/unknown profile, existing `lint`/`selftest`/`typecheck`/`boundaries` scripts, CI `validate` job, PR-only changed-spec enforcement, explicit `--base`, NUL-safe `git diff -z`, space/newline/rename paths, `spec-check.mjs --spec <path> --base <base>`, local-only `check-evidence`, paid/behavioural evals excluded (source: SPEC-0180 Prompt Notes Entities).

## Approach

- [required] Inspect `package.json`, `.github/workflows/skills.yml`, `.githooks/pre-commit`, `docs/pipeline.md`, `scripts/spec-check.mjs`, README/CONTRIBUTING and script inventory; define catalog entries/differences; implement validator + changed-spec helper; wire package/CI; add tests first for negative fixtures; update docs/evidence; run gates (source: SPEC-0180 Prompt Notes Approach).

## Structure

- [write] `scripts/lib/check-catalog.mjs` (source: SPEC-0180 files)
- [write] `scripts/lib/check-catalog.test.mjs` (source: SPEC-0180 files)
- [write] `scripts/check-catalog.mjs` (source: SPEC-0180 files)
- [write] `scripts/check-changed-specs.mjs` (source: SPEC-0180 files)
- [write] `package.json` (source: SPEC-0180 files)
- [write] `.github/workflows/skills.yml` (source: SPEC-0180 files)
- [write] `README.md` (source: SPEC-0180 files)
- [write] `CONTRIBUTING.md` (source: SPEC-0180 files)
- [write] `docs/evals/check-catalog.md` (source: SPEC-0180 files)
- [write] `docs/specs/active/SPEC-0180-check-catalog-and-ci-enforcement.md` (source: SPEC-0180 files)
- [read] `docs/architecture.md` (source: SPEC-0180 source docs)
- [read] `docs/pipeline.md` (source: SPEC-0180 source docs)
- [read] `CONTRIBUTING.md` (source: SPEC-0180 source docs)
- [read] `README.md` (source: SPEC-0180 source docs)
- [read] `package.json` (source: SPEC-0180 source docs)
- [read] `.github/workflows/skills.yml` (source: SPEC-0180 source docs)
- [read] `.githooks/pre-commit` (source: SPEC-0180 source docs)
- [read] `scripts/spec-check.mjs` (source: SPEC-0180 source docs)
- [read] `backlog/tasks/task-206 - ci-single-model-free-check-catalog-with-mandatory-typecheck-and-changed-spec-enforcement.md` (source: SPEC-0180 source docs)

## Operations

- [required] Step 1 (test red): create `scripts/lib/check-catalog.test.mjs` with failing tests for catalog integrity/parity negative fixtures (duplicate ID, unknown profile, required downgraded to advisory, missing script, empty test glob, missing required check, package/workflow/hook/pipeline drift) and for `scripts/check-changed-specs.mjs` (failing changed spec exits nonzero in a temp git repo, missing/empty/invalid base exits nonzero, valid base with no changed specs exits 0 explicitly, space/newline/renamed paths passed intact). Run `node --test scripts/lib/check-catalog.test.mjs` and see the new tests fail before implementation. (source: SPEC-0180 Scope F2, AC-2, AC-4, AC-5)
- [required] Step 2 (catalog + validator): implement the data-only static catalog in `scripts/lib/check-catalog.mjs` covering every deterministic check currently declared in package scripts, `.github/workflows/skills.yml`, `.githooks/pre-commit` and `docs/pipeline.md` `lint`/`selftest`, plus `typecheck`, `check:catalog` and changed-spec validation, with all required fields and documented intentional differences (local-only `check-evidence`, PR-only CI spec-check, hook subset, legacy aliases; paid/behavioural evals excluded). Implement `scripts/check-catalog.mjs` to validate catalog integrity and parity (ID uniqueness, profiles, modality, scripts exist, test globs non-empty, drift) with exit 0 valid/1 violation/2 usage/read error, deterministic concise output, no check execution, model, network or state writes. Run `node --test scripts/lib/check-catalog.test.mjs` for catalog tests and `node scripts/check-catalog.mjs`; see them pass on the current repository. (source: SPEC-0180 Scope F0, AC-1, AC-2)
- [required] Step 3 (package/CI/changed-spec helper): add only `check:catalog` in `package.json`; wire mandatory `npm run typecheck` and catalog validation into the existing `.github/workflows/skills.yml` `validate` job without `continue-on-error`, preserving existing steps; replace the inline changed-spec shell loop with `node scripts/check-changed-specs.mjs --base "$BASE_SHA"` retaining the PR-only step and job. Implement `scripts/check-changed-specs.mjs` requiring explicit valid `--base`, using `git diff -z --name-only --diff-filter=ACMR <base>...HEAD -- docs/specs docs/specs/active`, splitting on NUL, direct argv invocation of `node scripts/spec-check.mjs --spec <path> --base <base>` per path (no shell interpolation), failing nonzero on any failing spec or missing/empty/invalid base and exiting 0 explicitly for a valid base with no changed specs. Run `node --test scripts/lib/check-catalog.test.mjs` and `node scripts/check-catalog.mjs`; see all tests pass. (source: SPEC-0180 Scope F1, AC-3, AC-4)
- [required] Step 4 (docs/evidence/gates): update README.md and CONTRIBUTING.md command sections to point at the single catalog/validator and CI mandatory typecheck/catalog/changed-spec behavior with intentional local/CI/PDLC/hook differences and local-only paid evals; create `docs/evals/check-catalog.md` with exact model-free commands/results, test counts, profile/difference matrix, baseline timing if actually captured and honest limits (do not claim CI negative-PR evidence unless observed). Update this spec's Results/status `implemented`; run `node --test scripts/lib/check-catalog.test.mjs`, `node scripts/check-catalog.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`, full `node --test scripts/lib/*.test.mjs`, `node scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0180-check-catalog-and-ci-enforcement.md --base HEAD~1`; confirm `git diff --name-only` touches only the 10 declared files; commit locally with a Conventional Commit, no push. (source: SPEC-0180 Scope F2, AC-5)

## Norms

- [required] Model-free deterministic checks only; respect architecture boundary rules in `docs/architecture.md`; Node 24 ESM new scripts, no shell interpolation for path handling, deterministic concise output; truthful evidence/limits; preserve legacy `lint`/`selftest`/`typecheck`/`boundaries` and `docs/pipeline.md` policy; Conventional Commit locally, no push (source: SPEC-0180 Prompt Notes Norms).

## Safeguards

- [required] Do not change `docs/pipeline.md`, dependencies/`package-lock.json`, eval harness, frozen artifacts, CLI or contracts; do not add a parallel runner, new CI job/permissions/workflow, coverage/format/lint ratchet, secrets, network/model/paid draw, global mutation or tag; tests use temp directories/git repos and clean up; only the 10 declared files change (source: SPEC-0180 Non-Goals/Safeguards).

## Verification

- [required] [AC-1] Verify `scripts/lib/check-catalog.mjs` is deterministic data-only (no execution/shell) with stable entries/fields covering all current deterministic checks plus typecheck/catalog/changed-spec and excluding paid evals; run `node --test scripts/lib/check-catalog.test.mjs`. (source: SPEC-0180 AC-1)
- [required] [AC-2] Verify `node scripts/check-catalog.mjs` exits 0 on the current repo, nonzero (1) on drift/integrity failure and 2 on usage/read error, detecting duplicate IDs, unknown profiles, required→advisory downgrade, missing required check/script/empty glob and package/workflow/hook/pipeline drift without executing checks; run `node scripts/check-catalog.mjs` and `node --test scripts/lib/check-catalog.test.mjs`. (source: SPEC-0180 AC-2)
- [required] [AC-3] Verify `.github/workflows/skills.yml` mandates `npm run typecheck` and catalog validation in the existing validate job without `continue-on-error`, preserves existing steps and delegates changed-spec validation to `scripts/check-changed-specs.mjs --base "$BASE_SHA"`; `package.json` adds only `check:catalog` and legacy scripts remain; run `node --test scripts/lib/check-catalog.test.mjs` and inspect workflow/package diff. (source: SPEC-0180 AC-3)
- [required] [AC-4] Verify `scripts/check-changed-specs.mjs` requires explicit valid `--base`, uses NUL-safe `git diff -z`/argv for spaces/newlines/renames, fails nonzero on failing changed spec or missing/empty/invalid base, exits 0 explicitly with no changes and reuses `scripts/spec-check.mjs --spec <path> --base <base>`; run `node --test scripts/lib/check-catalog.test.mjs`. (source: SPEC-0180 AC-4)
- [required] [AC-5] Verify negative/positive tests pass; README/CONTRIBUTING/docs evidence accurately describe catalog, profiles, differences, commands/results/limits; only 10 declared files changed; run `node --test scripts/lib/*.test.mjs`, `node scripts/check-catalog.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`, `node scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0180-check-catalog-and-ci-enforcement.md --base HEAD~1`. (source: SPEC-0180 AC-5)

Done when every acceptance criterion passes, every listed gate is green with only the 10 declared files changed, and this spec's Results and status are updated.
