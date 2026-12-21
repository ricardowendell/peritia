---
id: SPEC-0221
title: Install pinned dependencies before release archive build
status: implemented
priority: high
profile: bug
milestone: V2.31.0
task: TASK-247
capabilities:
  - release
  - pipeline
created_at: 2026-12-21
updated_at: 2026-12-21
source_docs:
  - backlog/tasks/task-247 - release-install-pinned-dependency-closure-before-archive-build.md
  - .github/workflows/release.yml
  - docs/guides/release-archive.md
  - docs/guides/preview-release.md
  - docs/evals/release-archive.md
depends_on: []
blocks: []
files:
  - .github/workflows/release.yml
  - scripts/lib/consumer-smoke.test.mjs
  - docs/guides/release-archive.md
  - docs/specs/active/SPEC-0221-install-pinned-dependencies-before-release-archive-build.md
tests:
  - node --test scripts/lib/consumer-smoke.test.mjs
  - node --test scripts/lib/release-archive.test.mjs
  - node --test scripts/lib/workflow-security.test.mjs
  - node --test scripts/lib/ci-platform.test.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-docs-assurance.mjs
  - node scripts/validate-skills.mjs --root skills
  - npm run --silent selftest
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0221-install-pinned-dependencies-before-release-archive-build.md --base HEAD~1
---

# SPEC-0221: Install pinned dependencies before release archive build

## Purpose

The tag-triggered `release.yml` workflow builds the deterministic archive from
a fresh checkout. The archive build requires the pinned 9-file
`node_modules/commander@15.1.0` runtime closure, but the job never installs it,
so the workflow fails at build with `missing-required-runtime-file` and creates
no draft release. Add the pinned install step and a regression test that makes
its presence and ordering mandatory.

## User Outcome

A pushed `v*` tag for an approved candidate can build, verify and upload its
draft release archive on the clean Linux runner without relying on local
`node_modules`, while all existing draft-only and human-publication controls
remain unchanged.

## Scope

- The release job MUST run `npm ci --ignore-scripts --no-audit --no-fund`
  exactly once, after `actions/setup-node` (Node 24) and before `validate-tag`
  and the archive build.
- The change MUST NOT alter permissions, triggers, action pins, archive
  format/allowlist/runtime closure, verification/smoke commands, draft-only
  upload behavior, package version, CHANGELOG, tags, releases or any other
  workflow step.
- `scripts/lib/consumer-smoke.test.mjs` MUST assert the exact install command,
  single occurrence and ordering before build, and include negative mutation
  cases proving removal, duplication and reordering after build are rejected.
- `docs/guides/release-archive.md` MUST document the dependency-install step in
  the release workflow sequence.
- No tag creation, movement, deletion or push; no GitHub Release draft,
  publication or upload; no live CI claim beyond tests actually observed.

## Acceptance Criteria

1. A clean-checkout release job has the pinned `npm ci` closure installed before
   the archive build, and the workflow still preserves the existing static
   draft-release security and human-publication assertions.
2. Regression tests fail when the install is missing, duplicated or ordered
   after the build; the real workflow passes.
3. Documentation names the install step; only declared files change and all
   declared tests and policy gates pass.
4. No tag or release state is mutated by this spec's implementation.

## Open Questions

None

## Prompt Notes

- **Entities:** Release workflow job, pinned runtime dependency closure,
  deterministic release archive build, draft release upload.
- **Approach:** Add the install step after setup-node in `release.yml`, add
  ordering/mutation assertions beside the existing release workflow test, and
  update the release-archive guide sequence.
- **Safeguards:** Keep the release workflow draft-only and human-published;
  never touch `v1.0.0`, `v1.1.0-preview.1`, archives, package/lock versions or
  unrelated workflows. Run declared tests and policy gates in the isolated
  worktree and report observed results.

## Results

Added the pinned `npm ci --ignore-scripts --no-audit --no-fund` step to the
release job after `setup-node` and before `validate-tag`/archive build in
`.github/workflows/release.yml`. Added positive and negative ordering/
occurrence assertions to `scripts/lib/consumer-smoke.test.mjs` and documented
the install step in `docs/guides/release-archive.md`. Red-before-green:
consumer-smoke failed before the workflow edit with the expected missing
install findings, then passed 5/5 after the fix. Observed model-free gates:
consumer-smoke 5/5, release-archive 16/16, workflow-security 13/13, ci-platform
7/7, catalog 20/4/8, docs assurance 7/2/7, validate-skills 18 clear,
selftest 1,457 pass (575+770+90+7+4+11), typecheck/lint/security/boundaries
pass (175 modules/567 dependencies), and `git diff --check` clean. No tag,
Release, push or live-workflow claim is made by this slice.
