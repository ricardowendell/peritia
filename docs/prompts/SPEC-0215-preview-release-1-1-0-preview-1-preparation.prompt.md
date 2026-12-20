---
spec: SPEC-0215
spec_sha: 7bae77de7da1edbe31fa77ebbc9b08636acb7194941a63841716ce671e3667c2
contract_sha: 6643681d3469ee08806e1c4ed707a6fa6cf92b5ed9642ce293b798c7a94fbe84
---

# Implementation Prompt: SPEC-0215 Preview release 1.1.0-preview.1 preparation and fresh readiness evidence

## Source Spec

- docs/specs/active/SPEC-0215-preview-release-1-1-0-preview-1-preparation.md

## Requirements

- [required] [OB-1] The implementation MUST set `package.json` and `package-lock.json` root versions to exactly `1.1.0-preview.1` (without touching unrelated lock entries or dependencies), add a non-empty `CHANGELOG.md` section matching that exact version with accurate V2.31.0 changes and Keep-a-Changelog structure, and validate `v1.1.0-preview.1` through the existing release-archive tag/version/CHANGELOG validation. (source: SPEC-0215 OB-1).
- [required] [OB-2] The implementation MUST update current canonical/consumer documentation and examples that assert the package version, CLI version output, release tag or archive filenames (at minimum `README.md`, `CONTRIBUTING.md`, `docs/cli.md`, `docs/guides/release-archive.md`, `docs/guides/preview-release.md`) to `1.1.0-preview.1` / `v1.1.0-preview.1` truthfully while preserving the pre-existing `v1.0.0` tag as untouched historical state and making no published-release claim. (source: SPEC-0215 OB-2).
- [required] [OB-3] The implementation MUST update `scripts/lib/release-archive.test.mjs`, `scripts/lib/consumer-smoke.test.mjs` and `scripts/lib/preview-release-readiness.test.mjs` expectations for the exact preview version/tag/CHANGELOG/filenames and keep their real negative/tamper/upgrade/rollback/cleanup assertions intact (temporary fixture versions unrelated to the repo package may stay as intentional temp cases). (source: SPEC-0215 OB-3).
- [required] [OB-4] The implementation MUST update `scripts/lib/dependency-baseline.test.mjs`'s real-repository baseline expectation for the new package version `1.1.0-preview.1` without weakening its negative fixture assertions. (source: SPEC-0215 OB-4).
- [required] [OB-5] The implementation MUST re-run the deterministic archive build/verify/extract and isolated extracted-consumer dogfood from the final candidate tree and rewrite `docs/evals/preview-release-readiness.md` with exact commands/results/counts, current archive bytes/SHA-256/manifest/runtime-closure/package/CHANGELOG facts, dogfood journey at the preview version, negative-control outcome, timing samples and honest single-host/no-live-release limits; values must come from the final worktree, not the old 1.0.0 evidence. (source: SPEC-0215 OB-5).
- [required] [OB-6] The implementation MUST update `docs/guides/preview-release.md` as the human-gated runbook for the `v1.1.0-preview.1` candidate: exact preconditions/commands/filenames/expected outputs, explicit Gate A/B/C/D human approval boundaries, warning never to move/reuse `v1.0.0`, rollback/withdrawal, evidence checklist and unverified live/admin/external items. (source: SPEC-0215 OB-6).
- [required] [OB-7] The implementation MUST verify the candidate with the existing deterministic readiness/archive/consumer-smoke/CLI contract and declared repository gates (source: SPEC-0215 OB-7).
- [required] [OB-8] but MUST NOT create, move, delete, push or locally tag `v1.1.0-preview.1` or `v1.0.0`, create/edit/publish a GitHub Release, trigger the release workflow, or claim live publication/external-consumer outcomes. (source: SPEC-0215 OB-8).
- [required] [OB-9] The implementation MUST NOT change `.github/workflows/release.yml`, release archive format/allowlist/runtime dependency, dependencies/lock closure, production behavior, CLI contract files, policy, schema, skills, historical evidence/specs/ADRs or `docs/README.md` (source: SPEC-0215 OB-9).
- [required] [OB-10] and MUST NOT edit files outside the declared list or leave temporary artifacts behind. (source: SPEC-0215 OB-10).

## Entities

- [required] A prepared, verified `1.1.0-preview.1` release candidate with matching package/lock/CHANGELOG, refreshed current docs/tests/readiness evidence and updated human-gated `v1.1.0-preview.1` runbook; no tag, draft, publication, external outcome or archive-contract change. (source: SPEC-0215 Prompt Notes Entities).
- [required] Files and evidence scope: `package.json`, `package-lock.json`, `CHANGELOG.md`, `README.md`, `CONTRIBUTING.md`, `docs/cli.md`, `docs/guides/release-archive.md`, `docs/guides/preview-release.md`, `docs/evals/preview-release-readiness.md`, `scripts/lib/release-archive.test.mjs`, `scripts/lib/consumer-smoke.test.mjs`, `scripts/lib/preview-release-readiness.test.mjs`, `scripts/lib/dependency-baseline.test.mjs`, `docs/specs/active/SPEC-0215-preview-release-1-1-0-preview-1-preparation.md` (source: SPEC-0215 Prompt Notes Entities).

## Approach

- [required] Read the declared release/readiness/test/runbook sources and current tree; update version/CHANGELOG/docs/tests; run the deterministic tag validation, archive/readiness/dogfood tests and consumer smoke from the final worktree; record exact new evidence/timings/limits; verify no tag exists for the new version and `v1.0.0` is untouched; update spec Results/status and commit locally without push or tag. (source: SPEC-0215 Prompt Notes Approach).
- [required] Read declared sources and current implementation, implement only this bounded slice, preserve compatibility/authority/format contracts, use isolated model-free fixtures and cleanup, record exact evidence/results/limits, run all declared gates/spec-check, commit locally without push or tag (source: SPEC-0215 Prompt Notes Approach).

## Structure

- [write] `package.json` (source: SPEC-0215 files)
- [write] `package-lock.json` (source: SPEC-0215 files)
- [write] `CHANGELOG.md` (source: SPEC-0215 files)
- [write] `README.md` (source: SPEC-0215 files)
- [write] `CONTRIBUTING.md` (source: SPEC-0215 files)
- [write] `docs/cli.md` (source: SPEC-0215 files)
- [write] `docs/guides/release-archive.md` (source: SPEC-0215 files)
- [write] `docs/guides/preview-release.md` (source: SPEC-0215 files)
- [write] `docs/evals/preview-release-readiness.md` (source: SPEC-0215 files)
- [write] `scripts/lib/release-archive.test.mjs` (source: SPEC-0215 files)
- [write] `scripts/lib/consumer-smoke.test.mjs` (source: SPEC-0215 files)
- [write] `scripts/lib/preview-release-readiness.test.mjs` (source: SPEC-0215 files)
- [write] `scripts/lib/dependency-baseline.test.mjs` (source: SPEC-0215 files)
- [write] `docs/specs/active/SPEC-0215-preview-release-1-1-0-preview-1-preparation.md` (source: SPEC-0215 files)
- [read] `backlog/tasks/task-241 - release-prepare-1.1.0-preview.1-candidate-and-evidence.md` (source: SPEC-0215 source docs)
- [read] `CHANGELOG.md` (source: SPEC-0215 source docs)
- [read] `docs/guides/release-archive.md` (source: SPEC-0215 source docs)
- [read] `docs/guides/preview-release.md` (source: SPEC-0215 source docs)
- [read] `docs/evals/preview-release-readiness.md` (source: SPEC-0215 source docs)
- [read] `docs/cli.md` (source: SPEC-0215 source docs)
- [read] `README.md` (source: SPEC-0215 source docs)
- [read] `CONTRIBUTING.md` (source: SPEC-0215 source docs)
- [read] `package.json` (source: SPEC-0215 source docs)
- [read] `package-lock.json` (source: SPEC-0215 source docs)
- [read] `scripts/lib/release-archive.mjs` (source: SPEC-0215 source docs)
- [read] `scripts/lib/release-archive.test.mjs` (source: SPEC-0215 source docs)
- [read] `scripts/lib/consumer-smoke.test.mjs` (source: SPEC-0215 source docs)
- [read] `scripts/lib/preview-release-readiness.test.mjs` (source: SPEC-0215 source docs)
- [read] `.github/workflows/release.yml` (source: SPEC-0215 source docs)

## Operations

- [required] Step 1: read the declared specs/ADRs/source and inspect actual current behavior, boundaries and tests before editing (source: SPEC-0215 Scope).
- [required] Step 2: implement the bounded slice in the declared files with isolated temp fixtures/cleanup and no unrelated edits (source: SPEC-0215 Scope).
- [required] Step 3: verify every acceptance criterion and edge/negative case, write the evidence page with exact commands/results/limits and update this spec's Results/status (source: SPEC-0215 Scope).
- [required] Step 4: run all declared tests/gates, confirm exactly the declared files changed and worktree clean, and commit locally with a Conventional Commit without push/tag (source: SPEC-0215 Scope).

## Norms

- [required] Evidence over opinion; re-measure final worktree values; distinguish local candidate archive from the later human-tagged release artifact; preserve all historical records and old `v1.0.0`; state unverified live/admin/external limits honestly; clean temp artifacts. (source: SPEC-0215 Prompt Notes Norms).

## Safeguards

- [required] Never create/move/push tags or GitHub Releases, trigger the release workflow, bump dependencies/archive contract, claim publication/external outcomes or edit undeclared files/history/policy/`docs/README.md`; never fabricate counts or reuse stale 1.0.0 measurements; stop and report a blocker. (source: SPEC-0215 Prompt Notes Safeguards).

## Verification

- [required] Verify AC-1: `package.json` and lock root report `1.1.0-preview.1`, `CHANGELOG.md` has a non-empty matching section, and `validate-tag --tag v1.1.0-preview.1` succeeds without creating a git tag; dependencies/runtime closure are unchanged. (source: SPEC-0215 AC-1).
- [required] Verify AC-2: Current README/CONTRIBUTING/CLI/release/preview-runbook docs and release/consumer/readiness tests consistently reflect the preview version, updated runbook and untouched `v1.0.0`; no live-publish claim is made. (source: SPEC-0215 AC-2).
- [required] Verify AC-3: `docs/evals/preview-release-readiness.md` records fresh exact commands/results/counts/archive identity/dogfood/negative-control/timing facts from the final candidate tree, and readiness/archive/consumer-smoke/CLI tests pass. (source: SPEC-0215 AC-3).
- [required] Verify AC-4: No tag/release/workflow trigger/publication/version publication claim occurs; `.github/workflows/release.yml`, archive format/allowlist, dependencies and production behavior are unchanged; only declared files change. (source: SPEC-0215 AC-4).
- [required] Verify AC-5: All declared gates pass and spec-check holds. (source: SPEC-0215 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
