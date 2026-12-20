---
id: SPEC-0214
title: Dependency advisory and source-analysis security baseline
status: implemented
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

Implemented in the isolated worktree as a local commit (not pushed or tagged).

- **Checker/gate:** `scripts/check-dependency-baseline.mjs` is an offline,
  read-only, model-free fail-closed policy checker over `package.json`,
  `package-lock.json` and the exact `scripts/lib/release-archive.mjs` runtime
  allowlist (`commander@15.1.0` only). It validates exact root runtime/dev
  pins, lockfileVersion 3/root name/version/dependency parity, registry HTTPS
  resolved URLs + `sha512-` integrity + non-empty permissive licenses for all
  297 non-root entries, runtime closure metadata/non-dev posture, dev-only dev
  closure and the explicit `@swc/core` install-script allowlist; exit 0/1/2
  output is sorted/deterministic and has no timestamp/host/random data.
  `package.json` adds `"security:deps": "node scripts/check-dependency-baseline.mjs"`;
  the Linux `static` CI job runs it once as the mandatory `npm run security:deps`
  step; catalog registers required check `dependency-baseline`
  (`fast/full/ci`, read-only, owner `supply-chain`) with package/workflow parity.
- **Tests:** `scripts/lib/dependency-baseline.test.mjs` proves the real repo
  passes deterministically and covers 33 temporary-fixture negative scenarios
  (unpinned dependency, missing/dev-mismatched runtime package, missing/invalid
  integrity, missing/non-permissive license, file/git/http/missing resolved
  source, unexpected/stale install script, runtime metadata/allowlist mismatch,
  root/lock mismatch, lockfileVersion mismatch, missing lock entry/invalid
  version/path, malformed JSON/usage exit 2) plus missing/invalid allowlist
  pure-validator cases; every fixture root is removed in `finally` and asserted
  absent. `property-baseline.test.mjs`, `check-catalog.test.mjs`,
  `ci-platform.test.mjs`, `typescript-migration-rules.test.mjs` and
  `static-analysis-evaluation.test.mjs` update exact package-script, catalog
  (20 checks/4 profiles/8 differences/18 CI steps), workflow and top-level
  script assertions without weakening existing fast-check/pure-rand/Stryker/
  archive or property-baseline assertions.
- **Evidence/docs:** `docs/evals/dependency-security-baseline.md` records the
  exact model-free commands/results, current inventory (package
  `agent-skills@1.0.0`, lock SHA-256
  `b8fe70061a3f06910705b2e2a93198093185dbf8d1e3b3c2a22d95460d0ad3ca`,
  1 runtime + 296 dev-only = 297 non-root entries, 8 direct devDependencies,
  57 optional entries, license distribution, only `@swc/core` install script,
  exact Oxlint/tsgolint/fast-check/pure-rand/Stryker dev-only archive
  exclusions) and a bounded observed advisory/source snapshot (`npm audit --json
  --fetch-retries=0 --fetch-timeout=10000`, `2026-12-20T17:37:01Z`–`17:37:03Z`,
  host `Ricardos-MacBook-Pro.local`; 4 moderate dev-only advisories in the
  evaluation-only `@stryker-mutator/core` closure, 0 low/high/critical, no
  runtime commander named; time-varying, not a clean bill) with an unexecuted
  human-verified GitHub admin checklist. `SECURITY.md`,
  `docs/security/threat-model.md`, `CONTRIBUTING.md`,
  `docs/evals/check-catalog.md` and `docs/evals/ci-platform-coverage.md` were
  updated truthfully for the gate, current inventory/limits, no scanner/SBOM/
  PKI/clean-bill claim, no macOS runner (human declined; Windows
  unsupported/unclaimed) and unverified admin/branch-protection state.
- **Verification (observed in worktree, macOS arm64, Node `v24.22.3`, npm
  `11.19.1`):**
  - `npm run security:deps` exit 0 — `ok dependency baseline — package agent-skills@1.0.0; lockfileVersion 3; 1 runtime package; 296 dev-only; 297 non-root entries; 1 install-script entry (@swc/core); 0 errors`
  - `node --test scripts/lib/dependency-baseline.test.mjs` exit 0 — `tests 4`, `pass 4`, `fail 0`
  - `node --test scripts/lib/check-catalog.test.mjs` exit 0 — `tests 11`, `pass 11`, `fail 0`
  - `node --test scripts/lib/ci-platform.test.mjs` exit 0 — `tests 7`, `pass 7`, `fail 0`
  - `node --test scripts/lib/workflow-security.test.mjs` exit 0 — `tests 13`, `pass 13`, `fail 0`
  - `node --test scripts/lib/typescript-migration-rules.test.mjs` exit 0 — `tests 8`, `pass 8`, `fail 0`
  - `node --test scripts/lib/static-analysis-evaluation.test.mjs` exit 0 — `tests 6`, `pass 6`, `fail 0`
  - `node --test scripts/lib/property-baseline.test.mjs` exit 0 — `tests 3`, `pass 3`, `fail 0`
  - `node --test scripts/lib/*.test.mjs` exit 0 — `tests 760`, `pass 760`, `fail 0`, `duration_ms 82504.357083`
  - `npx tsc --noEmit` exit 0 — empty stdout (0 bytes), empty stderr (0 bytes)
  - `npm run --silent boundaries` exit 0 — `✔ no dependency violations found (174 modules, 565 dependencies cruised)`
  - `node scripts/check-docs-assurance.mjs` exit 0 — `ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings`
  - `node scripts/check-capability-transparency.mjs` exit 0 — `ok capability transparency — 6 documents checked`
  - `node scripts/check-catalog.mjs` exit 0 — `ok check catalog — 20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings`
  - `node scripts/check-evidence.mjs` exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs`
  - `node scripts/validate-skills.mjs --root skills` exit 0 — `Scanned 18 SKILL.md across 1 roots.` / `All clear.`
  - `node scripts/eval.mjs check --root skills` exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.` / `No findings.` (existing fixture warnings only)
  - `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0214-dependency-and-source-analysis-baseline.md --base HEAD~1` exit 0 — contract holds (run after the local commit)
- **Scope and limits:** Only the declared files changed; `package-lock.json`,
  dependencies, scanners/SBOM/PKI, archive behavior/allowlist, policy,
  production/CLI/schema/authority behavior, `docs/pipeline.md`, `.github/
  workflows/release.yml`, runner/matrix/macOS configuration and GitHub
  admin/branch-protection settings were not changed. No model or paid run,
  push, tag or live GitHub CI observation occurred; live CI/admin state remains
  unverified and the advisory snapshot is bounded/time-varying, not a clean
  bill. Evidence page:
  [`docs/evals/dependency-security-baseline.md`](../../evals/dependency-security-baseline.md).
