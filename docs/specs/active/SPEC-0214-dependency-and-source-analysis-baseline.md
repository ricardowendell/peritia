---
id: SPEC-0214
title: Dependency advisory and source-analysis security baseline
status: ready
priority: high
milestone: V2.31.0
capabilities:
  - pipeline
  - evals
task: TASK-240
profile: feature
created_at: 2026-12-20
updated_at: 2026-12-20
source_docs:
  - backlog/tasks/task-240 - security-dependency-advisory-and-source-analysis-baseline.md
  - 'https://github.com/ricardowendell/peritia/issues/111'
  - SECURITY.md
  - docs/security/threat-model.md
  - scripts/lib/workflow-security.mjs
  - scripts/lib/workflow-security.test.mjs
  - scripts/lib/check-catalog.mjs
  - scripts/lib/check-catalog.test.mjs
  - scripts/lib/typescript-migration-rules.test.mjs
  - scripts/lib/static-analysis-evaluation.test.mjs
  - scripts/lib/release-archive.mjs
  - package.json
  - package-lock.json
  - .github/workflows/skills.yml
  - CONTRIBUTING.md
  - docs/evals/check-catalog.md
depends_on:
  - SPEC-0213-linux-ci-platform-coverage
blocks:
  - SPEC-0215-preview-release-1-1-0-preview-1-preparation
files:
  - package.json
  - scripts/check-dependency-baseline.mjs
  - scripts/lib/dependency-baseline.test.mjs
  - scripts/lib/property-baseline.test.mjs
  - .github/workflows/skills.yml
  - scripts/lib/check-catalog.mjs
  - scripts/lib/check-catalog.test.mjs
  - scripts/lib/ci-platform.test.mjs
  - scripts/lib/typescript-migration-rules.test.mjs
  - scripts/lib/static-analysis-evaluation.test.mjs
  - SECURITY.md
  - docs/security/threat-model.md
  - CONTRIBUTING.md
  - docs/evals/check-catalog.md
  - docs/evals/ci-platform-coverage.md
  - docs/evals/dependency-security-baseline.md
  - docs/specs/active/SPEC-0214-dependency-and-source-analysis-baseline.md
tests:
  - npm run security:deps
  - node --test scripts/lib/dependency-baseline.test.mjs
  - node --test scripts/lib/check-catalog.test.mjs
  - node --test scripts/lib/ci-platform.test.mjs
  - node --test scripts/lib/workflow-security.test.mjs
  - node --test scripts/lib/typescript-migration-rules.test.mjs
  - node --test scripts/lib/static-analysis-evaluation.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0214-dependency-and-source-analysis-baseline.md --base HEAD~1
---

# SPEC-0214: Dependency advisory and source-analysis security baseline

> **V2.31.0 bounded security slice.** Add an offline, model-free fail-closed
> dependency/lockfile baseline check as a package command and mandatory CI
> static step, record an observed advisory/source-analysis snapshot with exact
> time/limits and no scanner clean-bill claim, and update security/contributor
> docs. Human/admin GitHub settings and branch protection stay explicitly
> unverified; no new scanner, dependency, SBOM, signing/PKI or admin mutation.

## Purpose

The V2.24 security baseline inventoried the then-current supply chain but did
not establish a repeatable dependency policy gate or a current snapshot after
later dev-tooling adoption (`fast-check`, Stryker, Oxlint). Issue #111 asks for
a proportionate dependency/source-analysis baseline without claiming a clean
vulnerability scan or admin verification. This slice adds a deterministic
offline policy check over `package.json`/`package-lock.json`, wires it into the
existing Linux CI and catalog, and records a bounded observed advisory/source
analysis snapshot with truthful expiry/recheck limits.

## User Outcome

Maintainers get a mandatory, model-free dependency baseline gate that fails
closed on unpinned versions, non-registry sources, missing integrity/license,
unexpected runtime or install-script behavior and lock inconsistencies, plus a
concise evidence page documenting the observed current inventory and advisory/
source-analysis snapshot with explicit unverified GitHub admin items. The gate
does not claim absence of vulnerabilities or replace human security review.

## Scope

- The implementation MUST add `scripts/check-dependency-baseline.mjs` as an offline, read-only, model-free fail-closed checker over `package.json`, `package-lock.json` and the declared runtime dependency allowlist (`commander@15.1.0` and its allowlisted closure from `scripts/lib/release-archive.mjs`), returning distinct usage/read exit 2, policy-violation exit 1 and clean exit 0 with deterministic output.
- The implementation MUST make the checker validate exact root runtime/dev dependency pins (no range/tag), lockfileVersion 3 and root name/version/dependency parity, every non-root entry having a registry HTTPS resolved URL + `sha512-` integrity + non-empty permissive license (with no missing entry), runtime packages marked non-dev and dev closure marked dev, an explicit allowlist for any `hasInstallScript` entry (rejecting unexpected new install scripts), and exact runtime closure/version/license/integrity consistency with the archive allowlist.
- The implementation MUST add package script `security:deps` and a mandatory `npm run security:deps` step to the Linux static CI job (from SPEC-0213), register it in `scripts/lib/check-catalog.mjs` as a required check with accurate metadata/profiles/files and update affected catalog/CI-platform/migration-rules parity tests with current counts.
- The implementation MUST add model-free `scripts/lib/dependency-baseline.test.mjs` covering the real repository pass plus isolated temporary-fixture negatives for unpinned dependency, missing/dev-mismatched runtime package, missing integrity/license, non-registry or file/git resolved source, unexpected install script, root/lock mismatch, malformed JSON/usage and missing allowlist; temporary fixtures must be removed on every path.
- The implementation MUST update `scripts/lib/property-baseline.test.mjs`'s exact package-script/catalog assertions for the approved `security:deps` script without weakening or removing its fast-check/pure-rand/Stryker closure, archive-exclusion or property-baseline assertions.
- The implementation MUST record in `docs/evals/dependency-security-baseline.md` exact model-free commands/results, current dependency inventory (runtime/direct dev/transitive counts, licenses, install-script and optional-native posture, exact Oxlint pins and dev-only archive exclusion), a bounded observed advisory/source-analysis snapshot with command, timestamp/host and explicit non-clean-bill/time-varying limits (if network advisory data is unavailable, record unverified rather than inventing results), and a human-verified GitHub admin checklist that remains unexecuted.
- The implementation MUST update `SECURITY.md`, `docs/security/threat-model.md`, `CONTRIBUTING.md`, `docs/evals/check-catalog.md` and `docs/evals/ci-platform-coverage.md` to describe the new gate, updated dependency/security posture, explicit no-scanner/SBOM/PKI/clean-bill limits, no macOS runner decision and unverified admin/branch-protection state truthfully.
- The implementation MUST NOT add or change a runtime dependency, install any scanner/CodeQL/Dependabot/SBOM/signing tool, change `package-lock.json`, mutate GitHub admin/security settings or secrets, weaken existing workflow/archive/security gates, or claim independent verification of account settings or live CI.
- The implementation MUST NOT change production/CLI/schema/authority behavior, release archive format/allowlist, policy files, historical evidence/ADRs earlier than current docs or `docs/README.md`, and MUST NOT edit files outside the declared list or leave temporary fixtures behind.

## Non-Goals

- Out of scope: enabling/configuring GitHub Dependabot, CodeQL, secret scanning, branch protection/rulesets or release environment protection; installing any scanner/SBOM/signing/attestation dependency; claiming a clean advisory scan or legal/license opinion; fixing or updating existing dependencies; paid/model draws; macOS/Windows runners; tags/releases/version bump.
- Other V2.31.0 slices remain separate specs.

## Acceptance Criteria

1. `scripts/check-dependency-baseline.mjs` implements the offline fail-closed dependency policy and exits 0/1/2 with deterministic output; `npm run security:deps` passes on the repository and is wired once into the Linux static CI job and catalog with parity.
2. `scripts/lib/dependency-baseline.test.mjs` proves positive and negative cases (including real repo pass) with isolated cleanup; all affected guardrail/CI-platform tests pass.
3. `docs/evals/dependency-security-baseline.md` records exact observed inventory/commands, bounded advisory/source-analysis snapshot (or explicit unavailable status) and honest non-clean-bill/time-varying/admin-unverified limits; updated SECURITY/threat-model/CONTRIBUTING/catalog/CI docs are consistent.
4. No runtime dependency, lockfile, scanner, SBOM/PKI, admin setting, archive behavior, policy, production behavior or historical record is changed; only declared files change.
5. All declared gates pass and spec-check holds.

## Prompt Notes

- **Entities:** An offline model-free dependency/lockfile policy checker with package/CI/catalog wiring and positive/negative tests, plus an evidence-backed dependency advisory/source-analysis snapshot and truthful security/admin-limit documentation; no new scanner, dependency, SBOM/PKI or admin action.
- **Approach:** Read the declared security/lock/catalog/workflow sources first; implement the pure policy checker and CLI; wire the package script, catalog and Linux static job; add temp-fixture tests; capture exact repo inventory and any bounded advisory snapshot with timestamps/limits; update docs/evidence, run declared gates, update spec Results/status and commit locally without push or tag.
- **Norms:** Evidence over opinion; never present an offline policy check or one-time advisory snapshot as a clean vulnerability bill; record exact commands/host/time and what remains unverified; preserve existing security/archive gates; use isolated fixtures with cleanup.
- **Safeguards:** Never edit files outside the declared list; never add dependencies/scanners/actions, mutate lockfile/admin settings/secrets, change archive/policy/production behavior, touch release/version/tags, fabricate scan results or claim admin/live-CI verification; stop and report a blocker rather than bypassing a constraint.

## Results

Pending implementation in the dispatch worktree.
