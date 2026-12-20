---
spec: SPEC-0216
spec_sha: 89e5c9fdebc5b099bb5b6af8e317b2cf5b4413853d0f9a0610410ccdb2d47118
contract_sha: dcf8def80ebb3957dd10606ad315362ca7050bbcb287a1a911041f8a48a12365
---

# Implementation Prompt: SPEC-0216 Production readiness matrix reconciliation with V2.31 evidence

## Source Spec

- docs/specs/active/SPEC-0216-production-readiness-matrix-reconciliation.md

## Requirements

- [required] [OB-1] The implementation MUST update `docs/analysis/architecture/quality-attributes-and-readiness.md` from the stale `V2.28.0`/`1430e91` snapshot to the measured current `V2.31.0` candidate subject, preserving the non-self-certification statement, readiness status vocabulary and honest limits while updating every affected quality-attribute row and readiness-table row (activation, CI/quality, security/supply chain, docs/diagrams, contributor, release/distribution, performance/measurement, #102 outcomes) with current evidence, gaps and next actions. (source: SPEC-0216 OB-1).
- [required] [OB-2] The implementation MUST measure current values from the final worktree before editing: commit/base identity, package version (`1.1.0-preview.1`), source/test/module inventory, full model-free test counts, `tsc`, boundaries modules/dependencies/violations, docs-assurance counts, catalog checks/profiles/differences, capability transparency, check-evidence, validate-skills/eval-check, preview archive/readiness/consumer-smoke bytes/SHA/counts, static Linux CI job/aggregate structure, Oxlint baseline count and security/admin limits. (source: SPEC-0216 OB-2).
- [required] [OB-3] The implementation MUST create `docs/evals/readiness-reconciliation.md` recording date/host/Node/npm, exact base/subject commits and commands with observed outputs/counts/durations, an explicit list of stale matrix claims corrected and the evidence replacing each, and honest limits (single macOS host, docs-only change, no live Linux CI run, no branch/ruleset/admin verification, no live tag/draft/publication, no external consumer/paid draw, no production-readiness certification). (source: SPEC-0216 OB-3).
- [required] [OB-4] The implementation MUST reconcile materially false/stale statements (for example unwired standalone suites, missing `.test.ts` discovery, unadopted lint, stale activation/file/module counts, old archive digest/version, outdated CI single-job wording and missing preview-candidate/security-baseline state) without rewriting historical `SPEC-0196` evidence pages, accepted ADRs or earlier specs. (source: SPEC-0216 OB-4).
- [required] [OB-5] The implementation MUST keep the matrix honest about remaining partial/unknown/unsupported items: no production readiness declaration; no live GitHub Actions run or required-check/branch-protection/account-settings verification; no macOS runner (human declined it) and Windows unsupported; no live tag/draft/publication; no external-consumer migration outcome or paid/model draw; unsigned archive and no PKI/SBOM/advisory-clean claim; performance samples descriptive only without thresholds. (source: SPEC-0216 OB-5).
- [required] [OB-6] The implementation MUST NOT change production code, scripts, tests, dependencies/lockfile, package scripts, workflows/CI, release archive, schema, contracts, policy, skills, accepted ADRs/history, preview candidate version/docs other than the declared matrix/evidence, or `docs/README.md` (source: SPEC-0216 OB-6).
- [required] [OB-7] and MUST NOT edit files outside the declared list. (source: SPEC-0216 OB-7).
- [required] [OB-8] The implementation MUST verify all relative links in the updated matrix/evidence and run the declared docs/catalog/spec gates model-free with no network/paid/model draw or temporary leftovers. (source: SPEC-0216 OB-8).

## Entities

- [required] A reconciled `V2.31.0` readiness matrix and evidence page with freshly measured counts/digests/statuses, explicit stale-claim corrections and unverified/human-gated limits; docs-only, no readiness certification or behavioral change. (source: SPEC-0216 Prompt Notes Entities).
- [required] Files and evidence scope: `docs/analysis/architecture/quality-attributes-and-readiness.md`, `docs/evals/readiness-reconciliation.md`, `docs/specs/active/SPEC-0216-production-readiness-matrix-reconciliation.md` (source: SPEC-0216 Prompt Notes Entities).

## Approach

- [required] Read the declared matrix/evidence/assessment/current-tree sources; run the model-free measurement commands against the final worktree; update the matrix and create the reconciliation evidence page with exact outputs/limits; verify links and declared docs gates; update spec Results/status and commit locally without push or tag. (source: SPEC-0216 Prompt Notes Approach).
- [required] Read declared sources and current implementation, implement only this bounded slice, preserve compatibility/authority/format contracts, use isolated model-free fixtures and cleanup, record exact evidence/results/limits, run all declared gates/spec-check, commit locally without push or tag (source: SPEC-0216 Prompt Notes Approach).

## Structure

- [write] `docs/analysis/architecture/quality-attributes-and-readiness.md` (source: SPEC-0216 files)
- [write] `docs/evals/readiness-reconciliation.md` (source: SPEC-0216 files)
- [write] `docs/specs/active/SPEC-0216-production-readiness-matrix-reconciliation.md` (source: SPEC-0216 files)
- [read] `backlog/tasks/task-242 - docs-reconcile-production-readiness-matrix-with-V2.31-evidence.md` (source: SPEC-0216 source docs)
- [read] `docs/analysis/architecture/quality-attributes-and-readiness.md` (source: SPEC-0216 source docs)
- [read] `docs/analysis/architecture/engineering-assessment.md` (source: SPEC-0216 source docs)
- [read] `docs/evals/architecture-assessment.md` (source: SPEC-0216 source docs)
- [read] `docs/evals/preview-release-readiness.md` (source: SPEC-0216 source docs)
- [read] `docs/evals/check-catalog.md` (source: SPEC-0216 source docs)
- [read] `docs/evals/quality-baselines.md` (source: SPEC-0216 source docs)
- [read] `docs/analysis/quality/quality-attribute-baselines.md` (source: SPEC-0216 source docs)
- [read] `docs/guides/preview-release.md` (source: SPEC-0216 source docs)
- [read] `package.json` (source: SPEC-0216 source docs)
- [read] `.github/workflows/skills.yml` (source: SPEC-0216 source docs)
- [read] `scripts/lib/check-catalog.mjs` (source: SPEC-0216 source docs)

## Operations

- [required] Step 1: read the declared specs/ADRs/source and inspect actual current behavior, boundaries and tests before editing (source: SPEC-0216 Scope).
- [required] Step 2: implement the bounded slice in the declared files with isolated temp fixtures/cleanup and no unrelated edits (source: SPEC-0216 Scope).
- [required] Step 3: verify every acceptance criterion and edge/negative case, write the evidence page with exact commands/results/limits and update this spec's Results/status (source: SPEC-0216 Scope).
- [required] Step 4: run all declared tests/gates, confirm exactly the declared files changed and worktree clean, and commit locally with a Conventional Commit without push/tag (source: SPEC-0216 Scope).

## Norms

- [required] Evidence over opinion; re-measure from the final worktree and never copy stale counts; preserve historical records; state unknown/partial/unsupported status honestly; do not equate green checks with readiness; clean any temporary fixtures. (source: SPEC-0216 Prompt Notes Norms).

## Safeguards

- [required] Never edit files outside the declared list; change no code/scripts/deps/workflows/policy/schema/release/admin settings/tags/history/docs README; never claim live CI, admin verification, production readiness, signed/SBOM/advisory-clean or external outcomes; stop and report a blocker rather than inventing data. (source: SPEC-0216 Prompt Notes Safeguards).

## Verification

- [required] Verify AC-1: `docs/analysis/architecture/quality-attributes-and-readiness.md` is reconciled to the measured current `V2.31.0` subject with truthful updated values, statuses, evidence links, gaps and next actions, no stale V2.28-only claims for changed surfaces and no production-readiness declaration. (source: SPEC-0216 AC-1).
- [required] Verify AC-2: New `docs/evals/readiness-reconciliation.md` records exact commands/results/counts/timings/base identity, corrected stale claims and honest unverified limits. (source: SPEC-0216 AC-2).
- [required] Verify AC-3: All relative links in changed docs resolve; docs-assurance, catalog, capability transparency, evidence, skills/eval checks and spec-check pass model-free. (source: SPEC-0216 AC-3).
- [required] Verify AC-4: Only the three declared docs/spec files change; no code/script/workflow/dependency/policy/schema/release/history/`docs/README.md` edit, admin action, tag, paid/model draw or temp leftover. (source: SPEC-0216 AC-4).
- [required] Verify AC-5: Spec-check holds and the review confirms no unverified readiness/admin/live/external claim is introduced. (source: SPEC-0216 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
