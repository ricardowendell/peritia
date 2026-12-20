---
id: SPEC-0215
title: Preview release 1.1.0-preview.1 preparation and fresh readiness evidence
status: ready
priority: high
milestone: V2.31.0
capabilities:
  - pipeline
  - release
  - evals
task: TASK-241
profile: feature
created_at: 2026-12-20
updated_at: 2026-12-20
source_docs:
  - backlog/tasks/task-241 - release-prepare-1.1.0-preview.1-candidate-and-evidence.md
  - 'https://github.com/ricardowendell/peritia/issues/71'
  - 'https://github.com/ricardowendell/peritia/issues/102'
  - CHANGELOG.md
  - docs/guides/release-archive.md
  - docs/guides/preview-release.md
  - docs/evals/preview-release-readiness.md
  - docs/cli.md
  - README.md
  - CONTRIBUTING.md
  - package.json
  - package-lock.json
  - scripts/lib/release-archive.mjs
  - scripts/lib/release-archive.test.mjs
  - scripts/lib/consumer-smoke.test.mjs
  - scripts/lib/preview-release-readiness.test.mjs
  - .github/workflows/release.yml
depends_on:
  - SPEC-0214-dependency-and-source-analysis-baseline
blocks:
  - SPEC-0216-production-readiness-matrix-reconciliation
files:
  - package.json
  - package-lock.json
  - CHANGELOG.md
  - README.md
  - CONTRIBUTING.md
  - docs/cli.md
  - docs/guides/release-archive.md
  - docs/guides/preview-release.md
  - docs/evals/preview-release-readiness.md
  - scripts/lib/release-archive.test.mjs
  - scripts/lib/consumer-smoke.test.mjs
  - scripts/lib/preview-release-readiness.test.mjs
  - scripts/lib/dependency-baseline.test.mjs
  - docs/specs/active/SPEC-0215-preview-release-1-1-0-preview-1-preparation.md
tests:
  - node --test scripts/lib/preview-release-readiness.test.mjs
  - node --test scripts/lib/release-archive.test.mjs
  - node --test scripts/lib/consumer-smoke.test.mjs
  - node --test scripts/lib/cli-contract.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/release-archive.mjs validate-tag --tag v1.1.0-preview.1 --json
  - node scripts/check-consumer-smoke.mjs --json
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0215-preview-release-1-1-0-preview-1-preparation.md --base HEAD~1
---

# SPEC-0215: Preview release 1.1.0-preview.1 preparation and fresh readiness evidence

> **V2.31.0 bounded release-preparation slice.** Set the package/lock-root
> version to `1.1.0-preview.1`, add the matching `CHANGELOG.md` release section,
> update current release/CLI/contributor docs and tests, and re-run/re-record
> fresh preview-release readiness, archive and extracted-consumer dogfood
> evidence from the candidate tree. Do not create, move or push any tag or
> GitHub Release, and leave the pre-existing `v1.0.0` tag untouched.

## Purpose

The V2.30.0 readiness slice proved the deterministic archive and human-gated
runbook at package version `1.0.0`, but the pre-existing `v1.0.0` tag points at
an old commit and cannot be reused. The human-approved V2.31.0 direction prepares
a new preview release `1.1.0-preview.1` (accepted by the existing tag validator)
so maintainers can review, tag, build and publish through explicit human gates.
This slice performs only release preparation and verification; actual tag push,
draft upload and publication remain human actions.

## User Outcome

A maintainer can validate `v1.1.0-preview.1` against package/CHANGELOG, run one
deterministic readiness test that builds/verifies/extracts the archive and
dogfoods the isolated consumer journey at the preview version, and follow the
updated runbook to tag/publish when approved. Current docs and tests consistently
report the preview version and fresh archive/readiness evidence; nothing is
tagged, published, or falsely claimed as a live release or external outcome.

## Scope

- The implementation MUST set `package.json` and `package-lock.json` root versions to exactly `1.1.0-preview.1` (without touching unrelated lock entries or dependencies), add a non-empty `CHANGELOG.md` section matching that exact version with accurate V2.31.0 changes and Keep-a-Changelog structure, and validate `v1.1.0-preview.1` through the existing release-archive tag/version/CHANGELOG validation.
- The implementation MUST update current canonical/consumer documentation and examples that assert the package version, CLI version output, release tag or archive filenames (at minimum `README.md`, `CONTRIBUTING.md`, `docs/cli.md`, `docs/guides/release-archive.md`, `docs/guides/preview-release.md`) to `1.1.0-preview.1` / `v1.1.0-preview.1` truthfully while preserving the pre-existing `v1.0.0` tag as untouched historical state and making no published-release claim.
- The implementation MUST update `scripts/lib/release-archive.test.mjs`, `scripts/lib/consumer-smoke.test.mjs` and `scripts/lib/preview-release-readiness.test.mjs` expectations for the exact preview version/tag/CHANGELOG/filenames and keep their real negative/tamper/upgrade/rollback/cleanup assertions intact (temporary fixture versions unrelated to the repo package may stay as intentional temp cases).
- The implementation MUST update `scripts/lib/dependency-baseline.test.mjs`'s real-repository baseline expectation for the new package version `1.1.0-preview.1` without weakening its negative fixture assertions.
- The implementation MUST re-run the deterministic archive build/verify/extract and isolated extracted-consumer dogfood from the final candidate tree and rewrite `docs/evals/preview-release-readiness.md` with exact commands/results/counts, current archive bytes/SHA-256/manifest/runtime-closure/package/CHANGELOG facts, dogfood journey at the preview version, negative-control outcome, timing samples and honest single-host/no-live-release limits; values must come from the final worktree, not the old 1.0.0 evidence.
- The implementation MUST update `docs/guides/preview-release.md` as the human-gated runbook for the `v1.1.0-preview.1` candidate: exact preconditions/commands/filenames/expected outputs, explicit Gate A/B/C/D human approval boundaries, warning never to move/reuse `v1.0.0`, rollback/withdrawal, evidence checklist and unverified live/admin/external items.
- The implementation MUST verify the candidate with the existing deterministic readiness/archive/consumer-smoke/CLI contract and declared repository gates, but MUST NOT create, move, delete, push or locally tag `v1.1.0-preview.1` or `v1.0.0`, create/edit/publish a GitHub Release, trigger the release workflow, or claim live publication/external-consumer outcomes.
- The implementation MUST NOT change `.github/workflows/release.yml`, release archive format/allowlist/runtime dependency, dependencies/lock closure, production behavior, CLI contract files, policy, schema, skills, historical evidence/specs/ADRs or `docs/README.md`, and MUST NOT edit files outside the declared list or leave temporary artifacts behind.

## Non-Goals

- Out of scope: running `git tag`, pushing any tag/branch, creating/editing/publishing a GitHub Release or running the release workflow; bumping to a stable release; touching `v1.0.0`; changing archive format/allowlist, release workflow semantics or dependencies; external consumer migration/outcome evidence; registry/npm packaging, signing/PKI/SBOM; paid/model draws.
- Readiness-matrix reconciliation (#112) and all other V2.31.0 slices remain separate specs.

## Acceptance Criteria

1. `package.json` and lock root report `1.1.0-preview.1`, `CHANGELOG.md` has a non-empty matching section, and `validate-tag --tag v1.1.0-preview.1` succeeds without creating a git tag; dependencies/runtime closure are unchanged.
2. Current README/CONTRIBUTING/CLI/release/preview-runbook docs and release/consumer/readiness tests consistently reflect the preview version, updated runbook and untouched `v1.0.0`; no live-publish claim is made.
3. `docs/evals/preview-release-readiness.md` records fresh exact commands/results/counts/archive identity/dogfood/negative-control/timing facts from the final candidate tree, and readiness/archive/consumer-smoke/CLI tests pass.
4. No tag/release/workflow trigger/publication/version publication claim occurs; `.github/workflows/release.yml`, archive format/allowlist, dependencies and production behavior are unchanged; only declared files change.
5. All declared gates pass and spec-check holds.

## Prompt Notes

- **Entities:** A prepared, verified `1.1.0-preview.1` release candidate with matching package/lock/CHANGELOG, refreshed current docs/tests/readiness evidence and updated human-gated `v1.1.0-preview.1` runbook; no tag, draft, publication, external outcome or archive-contract change.
- **Approach:** Read the declared release/readiness/test/runbook sources and current tree; update version/CHANGELOG/docs/tests; run the deterministic tag validation, archive/readiness/dogfood tests and consumer smoke from the final worktree; record exact new evidence/timings/limits; verify no tag exists for the new version and `v1.0.0` is untouched; update spec Results/status and commit locally without push or tag.
- **Norms:** Evidence over opinion; re-measure final worktree values; distinguish local candidate archive from the later human-tagged release artifact; preserve all historical records and old `v1.0.0`; state unverified live/admin/external limits honestly; clean temp artifacts.
- **Safeguards:** Never create/move/push tags or GitHub Releases, trigger the release workflow, bump dependencies/archive contract, claim publication/external outcomes or edit undeclared files/history/policy/`docs/README.md`; never fabricate counts or reuse stale 1.0.0 measurements; stop and report a blocker.

## Results

Pending implementation in the dispatch worktree.
