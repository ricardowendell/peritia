---
id: SPEC-0216
title: Production readiness matrix reconciliation with V2.31 evidence
status: implemented
priority: medium
milestone: V2.31.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-242
profile: feature
created_at: 2026-12-20
updated_at: 2026-12-21
source_docs:
  - backlog/tasks/task-242 - docs-reconcile-production-readiness-matrix-with-V2.31-evidence.md
  - 'https://github.com/ricardowendell/peritia/issues/112'
  - docs/analysis/architecture/quality-attributes-and-readiness.md
  - docs/analysis/architecture/engineering-assessment.md
  - docs/evals/architecture-assessment.md
  - docs/evals/preview-release-readiness.md
  - docs/evals/check-catalog.md
  - docs/evals/quality-baselines.md
  - docs/analysis/quality/quality-attribute-baselines.md
  - docs/guides/preview-release.md
  - package.json
  - .github/workflows/skills.yml
  - scripts/lib/check-catalog.mjs
depends_on:
  - SPEC-0215-preview-release-1-1-0-preview-1-preparation
blocks: []
files:
  - docs/analysis/architecture/quality-attributes-and-readiness.md
  - docs/evals/readiness-reconciliation.md
  - docs/specs/active/SPEC-0216-production-readiness-matrix-reconciliation.md
tests:
  - node --test scripts/lib/docs-assurance.test.mjs
  - node --test scripts/lib/check-catalog.test.mjs
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0216-production-readiness-matrix-reconciliation.md --base HEAD~1
---

# SPEC-0216: Production readiness matrix reconciliation with V2.31 evidence

> **V2.31.0 docs-only reconciliation.** Update the `V2.28.0` production-readiness
> matrix to the measured current `V2.31.0` subject after the Oxlint, Linux CI,
> security-baseline and preview-candidate slices, and add a focused evidence
> page with exact commands/results/limits. Never self-certify readiness, claim
> admin/live/external verification, or change code, dependencies, policy or CI.

## Purpose

The quality-attributes and production-readiness matrix in
`docs/analysis/architecture/quality-attributes-and-readiness.md` still records
the `V2.28.0` baseline at commit `1430e91` (e.g. pre-decomposition activation,
unwired standalone tests, no typed-test discovery, no adopted lint, pre-preview
release state). Since then V2.29.0–V2.31.0 delivered decomposition, Commander
migration, test discovery, static-analysis adoption, CI restructuring, security
baseline and preview candidate preparation. Issue #112 asks for an
evidence-backed readiness status update so maintainers see the current gaps
honestly rather than stale counts.

## User Outcome

Maintainers can read one reconciled readiness matrix and evidence page that
reflects the actual `V2.31.0` tree with measured numbers, links and explicit
unknown/partial/unsupported states, and clearly states that production readiness,
live CI/release behavior, GitHub admin protections and external outcomes remain
unverified. No product behavior or policy changes.

## Scope

- The implementation MUST update `docs/analysis/architecture/quality-attributes-and-readiness.md` from the stale `V2.28.0`/`1430e91` snapshot to the measured current `V2.31.0` candidate subject, preserving the non-self-certification statement, readiness status vocabulary and honest limits while updating every affected quality-attribute row and readiness-table row (activation, CI/quality, security/supply chain, docs/diagrams, contributor, release/distribution, performance/measurement, #102 outcomes) with current evidence, gaps and next actions.
- The implementation MUST measure current values from the final worktree before editing: commit/base identity, package version (`1.1.0-preview.1`), source/test/module inventory, full model-free test counts, `tsc`, boundaries modules/dependencies/violations, docs-assurance counts, catalog checks/profiles/differences, capability transparency, check-evidence, validate-skills/eval-check, preview archive/readiness/consumer-smoke bytes/SHA/counts, static Linux CI job/aggregate structure, Oxlint baseline count and security/admin limits.
- The implementation MUST create `docs/evals/readiness-reconciliation.md` recording date/host/Node/npm, exact base/subject commits and commands with observed outputs/counts/durations, an explicit list of stale matrix claims corrected and the evidence replacing each, and honest limits (single macOS host, docs-only change, no live Linux CI run, no branch/ruleset/admin verification, no live tag/draft/publication, no external consumer/paid draw, no production-readiness certification).
- The implementation MUST reconcile materially false/stale statements (for example unwired standalone suites, missing `.test.ts` discovery, unadopted lint, stale activation/file/module counts, old archive digest/version, outdated CI single-job wording and missing preview-candidate/security-baseline state) without rewriting historical `SPEC-0196` evidence pages, accepted ADRs or earlier specs.
- The implementation MUST keep the matrix honest about remaining partial/unknown/unsupported items: no production readiness declaration; no live GitHub Actions run or required-check/branch-protection/account-settings verification; no macOS runner (human declined it) and Windows unsupported; no live tag/draft/publication; no external-consumer migration outcome or paid/model draw; unsigned archive and no PKI/SBOM/advisory-clean claim; performance samples descriptive only without thresholds.
- The implementation MUST NOT change production code, scripts, tests, dependencies/lockfile, package scripts, workflows/CI, release archive, schema, contracts, policy, skills, accepted ADRs/history, preview candidate version/docs other than the declared matrix/evidence, or `docs/README.md`, and MUST NOT edit files outside the declared list.
- The implementation MUST verify all relative links in the updated matrix/evidence and run the declared docs/catalog/spec gates model-free with no network/paid/model draw or temporary leftovers.

## Non-Goals

- Out of scope: implementing remediation gaps found during reconciliation; changing code/CI/security/admin settings/release state; re-running the full `quality-baselines` protocol or activation timing suite; rewriting historical assessment/evidence/specs/ADRs; declaring production readiness or measuring external/#102 outcomes; updating `docs/README.md`/milestone/roadmap bookkeeping.
- Any code/CI/security/release change stays with its owning slice; this spec is docs-only reconciliation.

## Acceptance Criteria

1. `docs/analysis/architecture/quality-attributes-and-readiness.md` is reconciled to the measured current `V2.31.0` subject with truthful updated values, statuses, evidence links, gaps and next actions, no stale V2.28-only claims for changed surfaces and no production-readiness declaration.
2. New `docs/evals/readiness-reconciliation.md` records exact commands/results/counts/timings/base identity, corrected stale claims and honest unverified limits.
3. All relative links in changed docs resolve; docs-assurance, catalog, capability transparency, evidence, skills/eval checks and spec-check pass model-free.
4. Only the three declared docs/spec files change; no code/script/workflow/dependency/policy/schema/release/history/`docs/README.md` edit, admin action, tag, paid/model draw or temp leftover.
5. Spec-check holds and the review confirms no unverified readiness/admin/live/external claim is introduced.

## Prompt Notes

- **Entities:** A reconciled `V2.31.0` readiness matrix and evidence page with freshly measured counts/digests/statuses, explicit stale-claim corrections and unverified/human-gated limits; docs-only, no readiness certification or behavioral change.
- **Approach:** Read the declared matrix/evidence/assessment/current-tree sources; run the model-free measurement commands against the final worktree; update the matrix and create the reconciliation evidence page with exact outputs/limits; verify links and declared docs gates; update spec Results/status and commit locally without push or tag.
- **Norms:** Evidence over opinion; re-measure from the final worktree and never copy stale counts; preserve historical records; state unknown/partial/unsupported status honestly; do not equate green checks with readiness; clean any temporary fixtures.
- **Safeguards:** Never edit files outside the declared list; change no code/scripts/deps/workflows/policy/schema/release/admin settings/tags/history/docs README; never claim live CI, admin verification, production readiness, signed/SBOM/advisory-clean or external outcomes; stop and report a blocker rather than inventing data.

## Results

Reconciled the matrix against integration base
`eb41bcd2e5a3a63f8c5375552c8866e3f1536656` and measured worktree subject
`b680207570d7f6aea44f0f40d4ab4fcc03712c0f` (tree
`7bdeeea9e4df5bc7adf2df3ff4c9d185c4a221cf`) after merging SPEC-0218; exact
model-free measurements, historical corrections and unverified limits are in
`docs/evals/readiness-reconciliation.md`. Current observations include 1,457
selftest passes, 175/567/0 boundaries, 703,408-byte untagged archive with
SHA-256 `e3904862048d1f1859bfb658f79018097d41de1ae3293d359a0cc822626b62e2`,
269 manifest/270 tar entries, and passing smoke/docs/catalog/skills/evidence
checks. No production readiness, live CI/admin/publication or external outcome
is claimed. Independent review and merge remain human gates.
