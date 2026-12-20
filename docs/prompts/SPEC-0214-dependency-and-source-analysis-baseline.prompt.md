---
spec: SPEC-0214
spec_sha: 8d6be0d88497958da169f715193d608828848edb6ea40ee9e7d7a109b8ac9896
contract_sha: 6c7efff5ce88a8c0d5a610380c0af9c3ae3542f6976436d654d40d7eed13f756
---

# Implementation Prompt: SPEC-0214 Dependency advisory and source-analysis security baseline

## Source Spec

- docs/specs/active/SPEC-0214-dependency-and-source-analysis-baseline.md

## Requirements

- [required] [OB-1] The implementation MUST add `scripts/check-dependency-baseline.mjs` as an offline, read-only, model-free fail-closed checker over `package.json`, `package-lock.json` and the declared runtime dependency allowlist (`commander@15.1.0` and its allowlisted closure from `scripts/lib/release-archive.mjs`), returning distinct usage/read exit 2, policy-violation exit 1 and clean exit 0 with deterministic output. (source: SPEC-0214 OB-1).
- [required] [OB-2] The implementation MUST make the checker validate exact root runtime/dev dependency pins (no range/tag), lockfileVersion 3 and root name/version/dependency parity, every non-root entry having a registry HTTPS resolved URL + `sha512-` integrity + non-empty permissive license (with no missing entry), runtime packages marked non-dev and dev closure marked dev, an explicit allowlist for any `hasInstallScript` entry (rejecting unexpected new install scripts), and exact runtime closure/version/license/integrity consistency with the archive allowlist. (source: SPEC-0214 OB-2).
- [required] [OB-3] The implementation MUST add package script `security:deps` and a mandatory `npm run security:deps` step to the Linux static CI job (from SPEC-0213), register it in `scripts/lib/check-catalog.mjs` as a required check with accurate metadata/profiles/files and update affected catalog/CI-platform/migration-rules parity tests with current counts. (source: SPEC-0214 OB-3).
- [required] [OB-4] The implementation MUST add model-free `scripts/lib/dependency-baseline.test.mjs` covering the real repository pass plus isolated temporary-fixture negatives for unpinned dependency, missing/dev-mismatched runtime package, missing integrity/license, non-registry or file/git resolved source, unexpected install script, root/lock mismatch, malformed JSON/usage and missing allowlist; temporary fixtures must be removed on every path. (source: SPEC-0214 OB-4).
- [required] [OB-5] The implementation MUST update `scripts/lib/property-baseline.test.mjs`'s exact package-script/catalog assertions for the approved `security:deps` script without weakening or removing its fast-check/pure-rand/Stryker closure, archive-exclusion or property-baseline assertions. (source: SPEC-0214 OB-5).
- [required] [OB-6] The implementation MUST record in `docs/evals/dependency-security-baseline.md` exact model-free commands/results, current dependency inventory (runtime/direct dev/transitive counts, licenses, install-script and optional-native posture, exact Oxlint pins and dev-only archive exclusion), a bounded observed advisory/source-analysis snapshot with command, timestamp/host and explicit non-clean-bill/time-varying limits (if network advisory data is unavailable, record unverified rather than inventing results), and a human-verified GitHub admin checklist that remains unexecuted. (source: SPEC-0214 OB-6).
- [required] [OB-7] The implementation MUST update `SECURITY.md`, `docs/security/threat-model.md`, `CONTRIBUTING.md`, `docs/evals/check-catalog.md` and `docs/evals/ci-platform-coverage.md` to describe the new gate, updated dependency/security posture, explicit no-scanner/SBOM/PKI/clean-bill limits, no macOS runner decision and unverified admin/branch-protection state truthfully. (source: SPEC-0214 OB-7).
- [required] [OB-8] The implementation MUST NOT add or change a runtime dependency, install any scanner/CodeQL/Dependabot/SBOM/signing tool, change `package-lock.json`, mutate GitHub admin/security settings or secrets, weaken existing workflow/archive/security gates, or claim independent verification of account settings or live CI. (source: SPEC-0214 OB-8).
- [required] [OB-9] The implementation MUST NOT change production/CLI/schema/authority behavior, release archive format/allowlist, policy files, historical evidence/ADRs earlier than current docs or `docs/README.md` (source: SPEC-0214 OB-9).
- [required] [OB-10] and MUST NOT edit files outside the declared list or leave temporary fixtures behind. (source: SPEC-0214 OB-10).

## Entities

- [required] An offline model-free dependency/lockfile policy checker with package/CI/catalog wiring and positive/negative tests, plus an evidence-backed dependency advisory/source-analysis snapshot and truthful security/admin-limit documentation; no new scanner, dependency, SBOM/PKI or admin action. (source: SPEC-0214 Prompt Notes Entities).
- [required] Files and evidence scope: `package.json`, `scripts/check-dependency-baseline.mjs`, `scripts/lib/dependency-baseline.test.mjs`, `scripts/lib/property-baseline.test.mjs`, `.github/workflows/skills.yml`, `scripts/lib/check-catalog.mjs`, `scripts/lib/check-catalog.test.mjs`, `scripts/lib/ci-platform.test.mjs`, `scripts/lib/typescript-migration-rules.test.mjs`, `scripts/lib/static-analysis-evaluation.test.mjs`, `SECURITY.md`, `docs/security/threat-model.md`, `CONTRIBUTING.md`, `docs/evals/check-catalog.md`, `docs/evals/ci-platform-coverage.md`, `docs/evals/dependency-security-baseline.md`, `docs/specs/active/SPEC-0214-dependency-and-source-analysis-baseline.md` (source: SPEC-0214 Prompt Notes Entities).

## Approach

- [required] Read the declared security/lock/catalog/workflow sources first; implement the pure policy checker and CLI; wire the package script, catalog and Linux static job; add temp-fixture tests; capture exact repo inventory and any bounded advisory snapshot with timestamps/limits; update docs/evidence, run declared gates, update spec Results/status and commit locally without push or tag. (source: SPEC-0214 Prompt Notes Approach).
- [required] Read declared sources and current implementation, implement only this bounded slice, preserve compatibility/authority/format contracts, use isolated model-free fixtures and cleanup, record exact evidence/results/limits, run all declared gates/spec-check, commit locally without push or tag (source: SPEC-0214 Prompt Notes Approach).

## Structure

- [write] `package.json` (source: SPEC-0214 files)
- [write] `scripts/check-dependency-baseline.mjs` (source: SPEC-0214 files)
- [write] `scripts/lib/dependency-baseline.test.mjs` (source: SPEC-0214 files)
- [write] `scripts/lib/property-baseline.test.mjs` (source: SPEC-0214 files)
- [write] `.github/workflows/skills.yml` (source: SPEC-0214 files)
- [write] `scripts/lib/check-catalog.mjs` (source: SPEC-0214 files)
- [write] `scripts/lib/check-catalog.test.mjs` (source: SPEC-0214 files)
- [write] `scripts/lib/ci-platform.test.mjs` (source: SPEC-0214 files)
- [write] `scripts/lib/typescript-migration-rules.test.mjs` (source: SPEC-0214 files)
- [write] `scripts/lib/static-analysis-evaluation.test.mjs` (source: SPEC-0214 files)
- [write] `SECURITY.md` (source: SPEC-0214 files)
- [write] `docs/security/threat-model.md` (source: SPEC-0214 files)
- [write] `CONTRIBUTING.md` (source: SPEC-0214 files)
- [write] `docs/evals/check-catalog.md` (source: SPEC-0214 files)
- [write] `docs/evals/ci-platform-coverage.md` (source: SPEC-0214 files)
- [write] `docs/evals/dependency-security-baseline.md` (source: SPEC-0214 files)
- [write] `docs/specs/active/SPEC-0214-dependency-and-source-analysis-baseline.md` (source: SPEC-0214 files)
- [read] `backlog/tasks/task-240 - security-dependency-advisory-and-source-analysis-baseline.md` (source: SPEC-0214 source docs)
- [read] `SECURITY.md` (source: SPEC-0214 source docs)
- [read] `docs/security/threat-model.md` (source: SPEC-0214 source docs)
- [read] `scripts/lib/workflow-security.mjs` (source: SPEC-0214 source docs)
- [read] `scripts/lib/workflow-security.test.mjs` (source: SPEC-0214 source docs)
- [read] `scripts/lib/check-catalog.mjs` (source: SPEC-0214 source docs)
- [read] `scripts/lib/check-catalog.test.mjs` (source: SPEC-0214 source docs)
- [read] `scripts/lib/typescript-migration-rules.test.mjs` (source: SPEC-0214 source docs)
- [read] `scripts/lib/static-analysis-evaluation.test.mjs` (source: SPEC-0214 source docs)
- [read] `scripts/lib/release-archive.mjs` (source: SPEC-0214 source docs)
- [read] `package.json` (source: SPEC-0214 source docs)
- [read] `package-lock.json` (source: SPEC-0214 source docs)
- [read] `.github/workflows/skills.yml` (source: SPEC-0214 source docs)
- [read] `CONTRIBUTING.md` (source: SPEC-0214 source docs)
- [read] `docs/evals/check-catalog.md` (source: SPEC-0214 source docs)

## Operations

- [required] Step 1: read the declared specs/ADRs/source and inspect actual current behavior, boundaries and tests before editing (source: SPEC-0214 Scope).
- [required] Step 2: implement the bounded slice in the declared files with isolated temp fixtures/cleanup and no unrelated edits (source: SPEC-0214 Scope).
- [required] Step 3: verify every acceptance criterion and edge/negative case, write the evidence page with exact commands/results/limits and update this spec's Results/status (source: SPEC-0214 Scope).
- [required] Step 4: run all declared tests/gates, confirm exactly the declared files changed and worktree clean, and commit locally with a Conventional Commit without push/tag (source: SPEC-0214 Scope).

## Norms

- [required] Evidence over opinion; never present an offline policy check or one-time advisory snapshot as a clean vulnerability bill; record exact commands/host/time and what remains unverified; preserve existing security/archive gates; use isolated fixtures with cleanup. (source: SPEC-0214 Prompt Notes Norms).

## Safeguards

- [required] Never edit files outside the declared list; never add dependencies/scanners/actions, mutate lockfile/admin settings/secrets, change archive/policy/production behavior, touch release/version/tags, fabricate scan results or claim admin/live-CI verification; stop and report a blocker rather than bypassing a constraint. (source: SPEC-0214 Prompt Notes Safeguards).

## Verification

- [required] Verify AC-1: `scripts/check-dependency-baseline.mjs` implements the offline fail-closed dependency policy and exits 0/1/2 with deterministic output; `npm run security:deps` passes on the repository and is wired once into the Linux static CI job and catalog with parity. (source: SPEC-0214 AC-1).
- [required] Verify AC-2: `scripts/lib/dependency-baseline.test.mjs` proves positive and negative cases (including real repo pass) with isolated cleanup; all affected guardrail/CI-platform tests pass. (source: SPEC-0214 AC-2).
- [required] Verify AC-3: `docs/evals/dependency-security-baseline.md` records exact observed inventory/commands, bounded advisory/source-analysis snapshot (or explicit unavailable status) and honest non-clean-bill/time-varying/admin-unverified limits; updated SECURITY/threat-model/CONTRIBUTING/catalog/CI docs are consistent. (source: SPEC-0214 AC-3).
- [required] Verify AC-4: No runtime dependency, lockfile, scanner, SBOM/PKI, admin setting, archive behavior, policy, production behavior or historical record is changed; only declared files change. (source: SPEC-0214 AC-4).
- [required] Verify AC-5: All declared gates pass and spec-check holds. (source: SPEC-0214 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
