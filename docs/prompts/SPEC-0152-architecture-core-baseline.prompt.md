---
spec: SPEC-0152
spec_sha: b45c69c1c5a9ca65f644e801f26eb5290407c1dc60d669377a670a8ef08737e0
contract_sha: b4284673baff648a399620cb63952babe6031c0ccb8727ccd6ac85b057e5c2b9
---

# Implementation Prompt: SPEC-0152 Peritia records a reproducible modular-core inventory, architecture decision and migration protocol

## Source Spec

- docs/specs/active/SPEC-0152-architecture-core-baseline.md

## Requirements

- [required] [OB-1] MUST produce a reproducible, evidence-backed inventory and baseline covering scripts, skill-local helpers, tests, CLI dispatch, contracts/schemas, install paths, consumers, ownership, side effects, dependencies/cycles, duplication candidates and measured baseline values or explicit `unknown` values (source: SPEC-0152 OB-1).
- [required] [OB-2] MUST record the normative architecture and an ADR with explicit alternatives, trade-offs, stop/rollback, portability/distribution boundary and an append-only index entry through the existing decision process (source: SPEC-0152 OB-2).
- [required] [OB-3] MUST NOT migrate code or add runtime/dependency/tooling changes, policy changes, a generic framework or paid draws (source: SPEC-0152 OB-3).
- [suggested] [OB-4] SHOULD measure real gate/startup/dependency baselines and identify one bounded typed vertical-slice candidate (source: SPEC-0152 OB-4).
- [required] [OB-5] MUST NOT modify runtime code, dependencies, skills, evals, gates/policy, package identity or historical records; do not claim unmeasured speedups or invent architecture decisions; no paid/model/network action (source: SPEC-0152 OB-5).
- [required] Scope F0: write `docs/evals/architecture-core.md` with the reproducible inventory and baseline over top-level `scripts/*.mjs`, `scripts/lib/*.mjs`, skill-local helpers under `skills/*/scripts/*`, `bin/peritia.mjs`, tests, contracts/schemas, install paths and consumers, reconciled with `SPEC-0143`/CLI inventory and existing specs/tasks; record dependency count, representative outputs/exits, CLI startup latency, full model-free gate/test durations and any unavailable measurement as `unknown` (source: SPEC-0152 Scope F0).
- [required] Scope F1: write normative `docs/architecture.md` covering one Node 24 ESM package/modular monolith, domain-oriented capabilities/modules only where justified, pure domain vs explicit effect adapters, thin CLI with no business rules, explicit public module interfaces, dependency direction, shared contracts only with real consumers, no generic kernel/framework/plugin system/npm workspace, and legacy entry-point/installed-skill portability; update `AGENTS.md` to route to it without duplicating policy (source: SPEC-0152 Scope F1).
- [required] Scope F2: write `docs/decisions/ADR-0007-modular-node-typescript-core.md` and index it in `docs/decisions/README.md` with decision context, alternatives (JavaScript/JSDoc status quo, strict incremental TypeScript on Node 24 ESM, Rust replacement), trade-offs, target domain/capability layout as direction, dependency/adoption rules, migration stop and rollback criteria, portability and installed-skill distribution boundary, preserving Node 24 ESM and the retained `.mjs` evaluator decision (`SPEC-0125`), with no blanket rewrite, new runtime dependency or second evidence engine (source: SPEC-0152 Scope F2).
- [required] Scope F3: document the migration protocol (characterize before extracting, preserve old entry points via thin wrappers, no semantics change in mechanical refactors, one source of truth, compare legacy/new outputs and exit codes, reverse or stop when behavior/portability/cost evidence fails) and identify one bounded first typed vertical-slice candidate plus required evidence, without migrating code or adding tooling/dependencies in this slice (source: SPEC-0152 Scope F3).
- [required] Non-goals: do not perform runtime/code migration, file moves, new `src/` implementation, dependency installation, package rename/version change or TypeScript/Biome tooling configuration; do not change `docs/pipeline.md`, gates, CI, hooks, policy, skills, evals, historical evidence, package identity or active horizon; no paid/model draws, benchmark claims, release tag, generic kernel/plugin system/npm workspace/monorepo/rule framework, or evidence-engine rewrite (source: SPEC-0152 Non-Goals).
- [required] Acceptance criteria: satisfy AC-1 through AC-4 by producing the inventory/baseline, architecture/AGENTS routing, ADR/index and migration protocol/candidate, and passing the listed model-free gates with only declared files changed (source: SPEC-0152 Acceptance Criteria).

## Entities

- [required] Inventory surfaces: top-level `scripts/*.mjs` entry points, `scripts/lib/*.mjs` modules, `skills/*/scripts/*` helpers, `bin/peritia.mjs` static dispatch, tests, `contracts/` schemas, installed-skill paths and consumers in skills/scripts/hooks/CI/package scripts/docs/tests (source: SPEC-0152 Scope F0).
- [required] Ownership/effects map: domain responsibility, public exports, side effects (filesystem, process, git, network/model), dependency direction, cycles, duplication candidates, legacy wrapper surfaces and reconciliation with `SPEC-0143`/CLI inventory (source: SPEC-0152 Scope F0).
- [required] Baseline measurements: dependency count, representative outputs/exits, CLI startup latency, full model-free gate/test durations and denominators, with exact commands and `unknown` for unavailable values (source: SPEC-0152 Scope F0).
- [required] Normative concepts: modular monolith, domain-oriented capabilities, pure domain vs effect adapters, thin CLI, explicit public exports, dependency direction, shared contracts, legacy portability and the explicit anti-goals (source: SPEC-0152 Scope F1).
- [required] ADR decision record: `ADR-0007` context, alternatives, trade-offs, target layout direction, migration stop/rollback, portability/distribution boundary and `docs/decisions/README.md` index (source: SPEC-0152 Scope F2).
- [required] Migration protocol and candidate: characterize-before-extract, legacy thin wrappers, no mechanical semantic change, one source of truth, old/new output/exit comparison, stop/reverse criteria and one bounded first typed vertical-slice candidate with required evidence (source: SPEC-0152 Scope F3).

## Approach

- [suggested] Run the inventory and baseline commands first and keep the exact commands/results (sorted deterministically with `LC_ALL=C sort` where applicable) so the evidence document is reproducible from the recorded tree (source: SPEC-0152 Prompt Notes Approach).
- [suggested] Reuse existing records (`SPEC-0143`, `docs/cli.md`, `docs/evals/coverage.md`, ADRs, milestones, package manifest) rather than duplicating inventories; name exact repo paths and reconcile discrepancies (source: SPEC-0152 Scope F0/F2).
- [suggested] Write the normative architecture before the ADR rationale, then record the ADR/index through the existing decision process/tooling (`scripts/adr-transaction.mjs` flow or the documented manual format) and document the migration protocol/candidate (source: SPEC-0152 Scope F1–F3).
- [suggested] Keep `AGENTS.md` a routing contract: add a concise pointer to `docs/architecture.md` and do not repeat the architecture rules or change policy (source: SPEC-0152 Scope F1, Prompt Notes Structure).

## Structure

- [write] `docs/evals/architecture-core.md` (source: SPEC-0152 files)
- [write] `docs/architecture.md` (source: SPEC-0152 files)
- [write] `docs/decisions/ADR-0007-modular-node-typescript-core.md` (source: SPEC-0152 files)
- [write] `docs/decisions/README.md` (source: SPEC-0152 files)
- [write] `AGENTS.md` (source: SPEC-0152 files)
- [write] `docs/specs/active/SPEC-0152-architecture-core-baseline.md` (source: SPEC-0152 files)
- [read] `package.json` (source: SPEC-0152 Scope F0 dependency count/identity)
- [read] `bin/peritia.mjs` (source: SPEC-0152 Scope F0 CLI dispatch)
- [read] `docs/cli.md` (source: SPEC-0152 Scope F0 CLI inventory reconciliation)
- [read] `docs/pipeline.md` (source: SPEC-0152 Scope F0 gates/baseline)
- [read] `docs/decisions/README.md` (source: SPEC-0152 Scope F2 index format)
- [read] `docs/decisions/ADR-0001-peritia-identity.md` (source: SPEC-0152 Scope F2 identity)
- [read] `docs/decisions/ADR-0002-shared-evidence-kernel.md` (source: SPEC-0152 Scope F2 evidence kernel)
- [read] `docs/specs/active/SPEC-0125-typed-readiness-evaluator-spike.md` (source: SPEC-0152 Scope F2 retained evaluator decision)
- [read] `docs/specs/active/SPEC-0143-composable-cli-foundation.md` (source: SPEC-0152 Scope F0 CLI inventory)
- [read] `docs/evals/coverage.md` (source: SPEC-0152 Scope F0 evidence baseline)
- [read] `docs/integrations/opencode.md` (source: SPEC-0152 Scope F0 install paths)
- [read] `docs/roadmap.md` (source: SPEC-0152 Scope F0 existing task reconciliation)
- [read] `docs/milestones/README.md` (source: SPEC-0152 Scope F0 horizon/process context)
- [read] `scripts/adr-transaction.mjs` (source: SPEC-0152 Scope F2 decision tooling)
- [read] `scripts/implementation-contract.mjs` (source: SPEC-0152 Scope F0 inventory)
- [read] `scripts/spec-contract.mjs` (source: SPEC-0152 Scope F0 inventory)
- [read] `scripts/lib/review-gate.mjs` (source: SPEC-0152 Scope F0 pure-domain example)
- [read] `scripts/lib/tdd-signature.mjs` (source: SPEC-0152 Scope F3 candidate)
- [read] `skills/bootstrap-project-harness/scripts/bootstrap-plan.mjs` (source: SPEC-0152 Scope F0 skill-local helper)

## Operations

- [required] Step 1: collect and record the reproducible inventory and measured baseline in `docs/evals/architecture-core.md` with exact commands, sorted output, denominators, ownership/effects/dependency/duplication notes, dependency count, representative outputs/exits, CLI startup and full model-free gate/test durations or explicit `unknown` (source: SPEC-0152 Scope F0, AC-1).
- [required] Step 2: write `docs/architecture.md` with the normative rules and update `AGENTS.md` to point to it without duplicating policy (source: SPEC-0152 Scope F1, AC-2).
- [required] Step 3: write `docs/decisions/ADR-0007-modular-node-typescript-core.md` using the existing ADR format/process with alternatives, trade-offs, target direction, stop/rollback, portability/installed-skill boundary and preserved Node 24 ESM/SPEC-0125 decision; append its index row in `docs/decisions/README.md` without editing prior rows (source: SPEC-0152 Scope F2, AC-3).
- [required] Step 4: document the migration protocol and one bounded first typed vertical-slice candidate with exact-path evidence in `docs/architecture.md`/`docs/evals/architecture-core.md`/ADR as appropriate without migrating code, adding dependencies/tooling or changing policy (source: SPEC-0152 Scope F3, AC-4).
- [required] Step 5: run `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0152-architecture-core-baseline.md`, `node scripts/validate-skills.mjs --root skills`, `node scripts/eval.mjs check --root skills`, `node scripts/check-sensor-parity.mjs` and `node scripts/check-evidence.mjs`; update this spec's Results and `status: implemented` with observed evidence and only declared files changed (source: SPEC-0152 tests, AC-4).

## Norms

- [suggested] Use Node 24 ESM reality, exact repository-relative paths, deterministic sorted output (`LC_ALL=C sort`), English docs, Conventional Commits and no new dependencies (source: SPEC-0152 Prompt Notes Norms).
- [suggested] Keep the baseline observational: report measured numbers and `unknown` honestly, with no speedup or superiority claims, and keep historical evidence intact (source: SPEC-0152 Prompt Notes Norms, Safeguards).
- [suggested] Preserve the repository's existing docs style and ADR format; route from `AGENTS.md` instead of duplicating long rules (source: SPEC-0152 Scope F1/F2).

## Safeguards

- [required] Do not modify runtime code, dependencies, skills, evals, gates/policy, package identity or historical records (source: SPEC-0152 Safeguards, Non-Goals).
- [required] Do not perform runtime/code migration, file moves, new `src/` implementation, dependency installation, package rename/version change, or TypeScript/Biome tooling configuration (source: SPEC-0152 Non-Goals).
- [required] Do not claim unmeasured speedups, invent architecture decisions, or run paid/model/network actions; preserve historical ADRs/specs/evidence and keep the ADR index append-only (source: SPEC-0152 Prompt Notes Safeguards).
- [required] Do not build a generic kernel, plugin system, npm workspace, monorepo or rule/security framework, and do not rewrite the `.mjs` evaluator/evidence engine (source: SPEC-0152 Non-Goals).

## Verification

- [required] [AC-1] Run the recorded inventory/baseline commands in `docs/evals/architecture-core.md` and confirm coverage of scripts, skill-local helpers, tests, CLI dispatch, contracts/schemas, install paths, consumers, ownership/effects/dependency direction/duplication notes, dependency count, representative outputs/exits, CLI startup and model-free gate/test durations or explicit `unknown` values (source: SPEC-0152 AC-1).
- [required] [AC-2] Inspect `docs/architecture.md` for all normative rules and `AGENTS.md` for a routing pointer without duplicated policy (source: SPEC-0152 AC-2).
- [required] [AC-3] Inspect `ADR-0007` for alternatives, trade-offs, target direction, stop/rollback, portability/distribution boundary, Node 24 ESM/SPEC-0125 preservation, and inspect the append-only `docs/decisions/README.md` index entry (source: SPEC-0152 AC-3).
- [required] [AC-4] Inspect the documented migration protocol and one bounded first typed vertical-slice candidate with exact-path evidence; run `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0152-architecture-core-baseline.md`, `node scripts/validate-skills.mjs --root skills`, `node scripts/eval.mjs check --root skills`, `node scripts/check-sensor-parity.mjs` and `node scripts/check-evidence.mjs`, and confirm only declared files changed with no runtime/code/dependency/policy/paid/tag change (source: SPEC-0152 AC-4).

Done when every acceptance criterion passes, the listed gates are green with only declared files changed, and this spec's Results and status are updated.
