---
spec: SPEC-0155
spec_sha: 634565025e8449470c1867ad4d76e43f9862f386f5a83370a4c0fa8687c3bb78
contract_sha: 0130937d006cb80593d3230977e5a8fccb4c94511dfeb66b0cb29ae5a5fc510c
---

# Implementation Prompt: SPEC-0155 Peritia enforces architecture boundaries through a pinned dependency-cruiser gate

## Source Spec

- docs/specs/active/SPEC-0155-architecture-boundary-gate.md

## Requirements

- [required] [OB-1] MUST pin dependency-cruiser 18.9.1 with lockfile and a declarative `.dependency-cruiser.mjs` enforcing kernel purity/inward, no cycles, domain-to-eval-lab and skill boundaries with explicit per-edge exceptions for the 9 existing debt edges and removal notes (source: SPEC-0155 OB-1).
- [required] [OB-2] MUST wire the approved lint/CI/pre-commit gate with `npm ci` while keeping `selftest` dependency-free (source: SPEC-0155 OB-2).
- [required] [OB-3] MUST NOT add kernel code, a runtime dependency, a custom analyzer/framework, weaken tests/legacy scripts/package identity, add policy beyond the activation lint wiring, run paid/model draws or create a tag (source: SPEC-0155 OB-3).
- [suggested] [OB-4] SHOULD record negative probes, clean-checkout, install/latency and rollback/limitations in `docs/evals/architecture-boundaries.md` (source: SPEC-0155 OB-4).
- [required] [OB-5] MUST NOT edit kernel/parser or other runtime code, skills, evals/fixtures, historical evidence or `docs/pipeline.md` again; do not create a custom analyzer or generic framework; no temporary probes committed; no network/model/paid draw/tag; preserve `selftest` dependency-free (source: SPEC-0155 OB-5).
- [required] Scope F0: add `dependency-cruiser@18.9.1` as exact devDependency with updated `package-lock.json`, keep package identity/legacy scripts/bin/engines unchanged, add `boundaries` npm script running the pinned CLI with `.dependency-cruiser.mjs`, add `node_modules/` to `.gitignore`, keep runtime dependencies zero (source: SPEC-0155 Scope F0).
- [required] Scope F1: `.dependency-cruiser.mjs` declares error-severity rules with comments naming ADR-0008/docs/architecture.md for kernel purity/inward (only kernel-internal + allowed deterministic built-ins; forbids fs/process/network/OS/git/clock/random/model and capabilities/adapters/CLI/lab/non-kernel scripts/bin/skills), no cycles, domain non-lab→eval-lab with exactly the 9 per-edge baseline exceptions and removal notes (five speccheck edges scheduled for SPEC-0156, two eval-economics edges, one review-enforcement edge, one reverse skill import), skill self-containment/reverse-import boundary; scan production modules only (exclude tests/fixtures/templates/evals/docs/backlog/runs/.lane/node_modules), handle ESM/TS for Node 24 (source: SPEC-0155 Scope F1).
- [required] Scope F2: verify/keep the activation-commit `lint` gate (`validate-skills` then `npm ci --ignore-scripts --no-audit --no-fund --silent` then `npm run --silent boundaries`), add `npm ci --ignore-scripts --no-audit --no-fund` + `npm run boundaries` to `.github/workflows/skills.yml`, make `.githooks/pre-commit` install dependencies only when the tool is absent and run boundaries, update `CONTRIBUTING.md`/`README.md`/`docs/README.md` with the prerequisite/command, keep `selftest` dependency-free; do not edit `docs/pipeline.md` (source: SPEC-0155 Scope F2).
- [required] Scope F3: write `docs/evals/architecture-boundaries.md` with exact commands/results for clean `npm ci`/lockfile, clean baseline with rules and 9 exceptions, temporary negative probes removed (new domain→eval-lab import, forbidden kernel effect/outward import, dependency cycle, skill→repo import), clean-checkout behavior, install/footprint and gate latency, TS/ESM handling, tool version, rollback/stop status and limitations (source: SPEC-0155 Scope F3).
- [required] Non-goals: no kernel/parser implementation, evidence-contract/digest migration, `tdd-signature` move or other `.mjs` conversion; no runtime dependency, second runtime, bundler, workspace, custom AST/analysis framework/policy engine; no package identity/legacy scripts/CLI/skill/schema/historical-evidence change; no policy change beyond activation wiring, PR #96/product docs, paid/model/network draws or tag (source: SPEC-0155 Non-Goals).
- [required] Acceptance criteria: satisfy AC-1 through AC-4 with pinned tool/config/rules, wired gate, negative/positive probes, measurements and evidence, only declared files changed and listed gates green (source: SPEC-0155 Acceptance Criteria).

## Entities

- [required] Pinned dependency-cruiser 18.9.1 devDependency and lockfile; `.dependency-cruiser.mjs` config with comments and error rules; scan roots `src`, `scripts`, `bin`, skill scripts; excludes tests/fixtures/templates/evals/docs/backlog/runs/`.lane`/`node_modules`; ESM/TS handling (source: SPEC-0155 Scope F0/F1).
- [required] Invariants: kernel purity/inward direction; no cycles; domain non-lab→eval-lab with the 9 explicit per-edge exceptions and removal notes; skill scripts self-contained; repository runtime→skill exception `implementation-receipt.mjs -> skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs` (source: SPEC-0155 Scope F1).
- [required] Gate wiring: `boundaries` script, activation `lint` command with self-contained `npm ci`, CI install/boundaries steps, pre-commit install-if-absent and boundaries, docs prerequisite; `selftest` remains dependency-free (source: SPEC-0155 Scope F2).
- [required] Evidence: clean install/baseline, negative probes, clean checkout, install/footprint/latency, tool version, rollback/limitations in `docs/evals/architecture-boundaries.md` (source: SPEC-0155 Scope F3).

## Approach

- [required] Install/pin tooling and inspect dependency-cruiser config/rules/CLI on Node 24 ESM/TS before finalizing rules; do not hand-roll an analyzer (source: SPEC-0155 Scope F0/F1).
- [suggested] Encode each invariant as a named error rule with explicit `pathNot`/exception edges and a comment naming ADR-0008/docs/architecture.md and the removal note; prove the rule catches a temporary violation (source: SPEC-0155 Scope F1/F3).
- [suggested] Run `npm ci`, `npm run boundaries`, negative probes, lint/full model-free gates and clean-checkout reproduction; record exact results and keep temporary files out of the commit (source: SPEC-0155 Scope F3, AC-4).

## Structure

- [write] `package.json` (source: SPEC-0155 files)
- [write] `package-lock.json` (source: SPEC-0155 files)
- [write] `.gitignore` (source: SPEC-0155 files)
- [write] `.dependency-cruiser.mjs` (source: SPEC-0155 files)
- [write] `.github/workflows/skills.yml` (source: SPEC-0155 files)
- [write] `.githooks/pre-commit` (source: SPEC-0155 files)
- [write] `docs/evals/architecture-boundaries.md` (source: SPEC-0155 files)
- [write] `CONTRIBUTING.md` (source: SPEC-0155 files)
- [write] `README.md` (source: SPEC-0155 files)
- [write] `docs/README.md` (source: SPEC-0155 files)
- [write] `docs/specs/active/SPEC-0155-architecture-boundary-gate.md` (source: SPEC-0155 files)
- [read] `docs/pipeline.md` (source: SPEC-0155 activation lint wiring)
- [read] `docs/decisions/ADR-0008-narrow-pure-kernel.md` (source: SPEC-0155 ADR rules)
- [read] `docs/architecture.md` (source: SPEC-0155 invariant source)
- [read] `docs/evals/architecture-core.md` (source: SPEC-0155 baseline)
- [read] `docs/milestones/V2.13.0.md` (source: SPEC-0155 horizon)
- [read] `scripts/lib/evals/speccheck.mjs` (source: SPEC-0155 exception target)
- [read] `scripts/lib/implementation-receipt.mjs` (source: SPEC-0155 exception source)
- [read] `skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs` (source: SPEC-0155 reverse-import exception target)

## Operations

- [required] Step 1: pin dependency-cruiser 18.9.1 in `package.json` and `package-lock.json`, add `boundaries` script, add `node_modules/` to `.gitignore`, confirm `npm ci --ignore-scripts --no-audit --no-fund` succeeds and zero runtime dependencies remain (source: SPEC-0155 Scope F0, AC-1).
- [required] Step 2: create `.dependency-cruiser.mjs` with the named error rules, scan scope/ESM/TS handling and the 9 explicit per-edge baseline exceptions with removal notes; run `npm run boundaries` to confirm the clean baseline passes and inspect loaded modules/types (source: SPEC-0155 Scope F1, AC-2).
- [required] Step 3: update CI workflow with npm ci + boundaries steps and pre-commit hook with install-if-absent + boundaries; update `CONTRIBUTING.md`, `README.md`, `docs/README.md`; verify the activation `lint` command works and `selftest` needs no node_modules (source: SPEC-0155 Scope F2, AC-3).
- [required] Step 4: run temporary negative probes (new domain→eval-lab import, forbidden kernel effect/outward import, dependency cycle, skill→repo import), confirm each fails then delete the probes and re-confirm baseline passes; measure install/footprint/latency and clean checkout (source: SPEC-0155 Scope F3, AC-3/AC-4).
- [required] Step 5: write `docs/evals/architecture-boundaries.md` with exact commands/results, rules/exceptions, probes, measurements, rollback/limitations; run `node scripts/validate-skills.mjs --root skills`, `node scripts/eval.mjs check --root skills`, `node --test scripts/lib/evals/*.test.mjs`, `node --test scripts/lib/*.test.mjs`, `node --test skills/bootstrap-project-harness/scripts/*.test.mjs`, `node scripts/check-sensor-parity.mjs`, `node scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0155-architecture-boundary-gate.md`; update Results/status with observed evidence (source: SPEC-0155 tests, AC-4).

## Norms

- [suggested] Node 24 ESM, exact pin, deterministic config/output, English docs, Conventional Commits, no runtime dependencies; explicit rule comments and per-edge removal notes (source: SPEC-0155 Prompt Notes Norms).
- [suggested] Preserve `selftest` dependency-free and keep gate output clear; record exact tool version and measured footprint/latency without overclaiming (source: SPEC-0155 Prompt Notes Norms/Safeguards).

## Safeguards

- [required] Do not edit kernel/parser or other runtime code, skills, evals/fixtures, historical evidence or `docs/pipeline.md` again; no custom analyzer/framework; no runtime dependency, second runtime, bundler, workspace or policy engine (source: SPEC-0155 Safeguards, Non-Goals).
- [required] Do not weaken tests/legacy scripts/package identity, commit temporary probes, use blanket warning downgrade for debt, run network/model/paid draws or create a tag (source: SPEC-0155 Safeguards, Non-Goals).
- [required] Keep `selftest` dependency-free and do not add policy beyond the approved activation lint wiring (source: SPEC-0155 Safeguards).

## Verification

- [required] [AC-1] Inspect `package.json`/`package-lock.json` for exact `dependency-cruiser@18.9.1` devDependency and `boundaries` script, `.gitignore` `node_modules/`, unchanged package identity/legacy scripts/engines, zero runtime dependencies; run `npm ci --ignore-scripts --no-audit --no-fund` and `npm run boundaries` (source: SPEC-0155 AC-1).
- [required] [AC-2] Inspect `.dependency-cruiser.mjs` for the kernel/cycles/domain-lab/skill rules, production scan scope, ESM/TS handling and exactly 9 explicit per-edge exceptions with removal notes and no warning downgrade (source: SPEC-0155 AC-2).
- [required] [AC-3] Confirm lint policy/CI/pre-commit wiring and dependency-free `selftest`; reproduce positive baseline and temporary negative probes (each fails then baseline passes) and clean-checkout `npm ci`/boundaries (source: SPEC-0155 AC-3).
- [required] [AC-4] Inspect `docs/evals/architecture-boundaries.md` for exact commands/results, rules/exceptions, probes, clean checkout, measurements, rollback and limitations; run validate-skills, eval check, full eval/lib/bootstrap tests, sensor parity, evidence audit and spec-check; confirm only declared files changed with no kernel/runtime dependency/policy/paid/tag change (source: SPEC-0155 AC-4).

Done when every acceptance criterion passes, the listed gates are green with only declared files changed, and this spec's Results and status are updated.
