---
spec: SPEC-0221
spec_sha: e1878e64d00b76d6a8820a80ddc9cf50e5acfd9aadf975ef4bd365e3020dac35
contract_sha: c0c8b99ccb967895fbb682bc0b693aab29f308594067c8dea23c7d705c3c273f
---

# Implementation Prompt: SPEC-0221 Install pinned dependencies before release archive build

## Source Spec

- docs/specs/active/SPEC-0221-install-pinned-dependencies-before-release-archive-build.md
- backlog/tasks/task-247 - release-install-pinned-dependency-closure-before-archive-build.md

## Requirements

- [required] [OB-1] The release job MUST run `npm ci --ignore-scripts --no-audit --no-fund` exactly once, after `actions/setup-node` (Node 24) and before `validate-tag` and the archive build. (source: SPEC-0221 OB-1).
- [required] [OB-2] The change MUST NOT alter permissions, triggers, action pins, archive format/allowlist/runtime closure, verification/smoke commands, draft-only upload behavior, package version, CHANGELOG, tags, releases or any other workflow step. (source: SPEC-0221 OB-2).
- [required] [OB-3] `scripts/lib/consumer-smoke.test.mjs` MUST assert the exact install command, single occurrence and ordering before build, and include negative mutation cases proving removal, duplication and reordering after build are rejected. (source: SPEC-0221 OB-3).
- [required] [OB-4] `docs/guides/release-archive.md` MUST document the dependency-install step in the release workflow sequence. (source: SPEC-0221 OB-4).

## Entities

- [suggested] Release workflow job, pinned runtime dependency closure (`node_modules/commander@15.1.0`), deterministic release archive build, draft release upload. (source: SPEC-0221 Prompt Notes Entities).

## Approach

- [required] Work in the supplied isolated worktree. Read the spec, `.github/workflows/release.yml`, `scripts/lib/consumer-smoke.test.mjs` and `docs/guides/release-archive.md` before editing. Preserve all existing workflow assertions and human-gated release controls. (source: SPEC-0221 Prompt Notes Approach).
- [required] Add the exact install step after `setup-node` before `validate-tag`, update the workflow test with positive and negative ordering/occurrence assertions, and update the release-archive guide step list. (source: SPEC-0221 Prompt Notes Approach).
- [required] The implementation MUST NOT change package version, CHANGELOG, archive allowlist/runtime closure, permissions, triggers, action pins, upload logic or any other file. (source: SPEC-0221 OB-2).
- [required] Do not create, move, delete or push tags; do not create/upload/publish a GitHub Release. This slice only fixes the workflow and tests. (source: SPEC-0221 Scope).

## Structure

- [write] `.github/workflows/release.yml` — add exactly one pinned `npm ci` step after setup-node and before validate-tag/build.
- [write] `scripts/lib/consumer-smoke.test.mjs` — add exact install presence/occurrence/ordering assertions and mutation cases for missing, duplicate and after-build order.
- [write] `docs/guides/release-archive.md` — document the dependency-install step in the release workflow sequence.
- [write] `docs/specs/active/SPEC-0221-install-pinned-dependencies-before-release-archive-build.md` — record Results and final status only after verification.

## Operations

- [required] Step 1: Read spec/source files and reproduce the missing-install state with a focused assertion/test red before editing the workflow. Record the observed red result honestly. (source: SPEC-0221 Prompt Notes Approach).
- [required] Step 2: Implement the workflow install step and regression assertions/mutations; update guide docs. (source: SPEC-0221 Prompt Notes Approach).
- [required] Step 3: Run declared tests and policy gates from the clean worktree: consumer-smoke, release-archive, workflow-security, ci-platform, catalog, docs-assurance, validate-skills, full selftest, spec-check; verify frozen fixtures are untouched and only declared files changed. (source: SPEC-0221 AC-3).
- [required] Step 4: Update SPEC-0221 Results with exact observed results/limits, set status implemented, commit locally with a Conventional Commit; do not push, tag or release. (source: SPEC-0221 Prompt Notes Safeguards).

## Norms

- [suggested] Match surrounding workflow/test/documentation style; minimal scoped diff; English prose and Conventional Commits. (source: SPEC-0221 Prompt Notes Safeguards).

## Safeguards

- [required] Keep the release workflow draft-only and human-published; never touch `v1.0.0`, `v1.1.0-preview.1`, archive format/allowlist, package/lock versions or unrelated workflows. (source: SPEC-0221 Scope).
- [required] Report exact commands and observed outcomes; a red gate is not almost ready. If blocked, stop and report without bypass. (source: SPEC-0221 Prompt Notes Safeguards).

## Verification

- [required] AC-1: Clean-checkout release job has the pinned npm ci closure before archive build and retains all existing draft-release security and human-publication controls. (source: SPEC-0221 AC-1).
- [required] AC-2: Regression tests fail when install is missing, duplicated or ordered after build; real workflow passes. (source: SPEC-0221 AC-2).
- [required] AC-3: Documentation names the install step; only declared files change and all declared tests/policy gates pass. (source: SPEC-0221 AC-3).
- [required] AC-4: No tag or release state is mutated by the implementation. (source: SPEC-0221 AC-4).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
