---
spec: SPEC-0189
spec_sha: a551ff8945eab562d939ccb29c09f814910b2f64d1002730f274ce5241cbf6de
contract_sha: df962d3c19636af6741003bb66338188d731b203d05ee3dcdca773ba116ae761
---

# Implementation Prompt: SPEC-0189 Evidence lifecycle inventory, project-local store ADR and deterministic root contract

## Source Spec

- docs/specs/active/SPEC-0189-evidence-lifecycle-inventory-store-adr-and-root-contract.md

## Requirements

- [required] [OB-1] The implementation MUST write a truthful model-free `docs/analysis/evidence/lifecycle-inventory.md` inventory of current evidence producer/consumer paths, flags, schemas/versions, authority/trust, sensitivity/ redaction, lifecycle, mutations/effects, compatibility/disposition, with reproducible baseline scattered counts and fixture reproduction and explicit note that actual external consumer artifact inventory is unavailable (no fabricated counts/outcomes). (source: SPEC-0189 OB-1).
- [required] [OB-2] It MUST record an accepted ADR `docs/decisions/ADR-0010-project-local-evidence-store.md` under existing ADR conventions covering tracked `.peritia/profile.json` vs ignored operational `.peritia/{evidence,reports,state,cache}` and separate `.peritia/activation`, project knowledge separation, deterministic root resolution (nested cwd/ explicit/non-Git/worktree/nested repo/submodule isolation/whitespace/symlink safety/no global fallback), Git tracking/ignore policy with explicit approval preserving existing rules, immutable publication/exact-byte-vs-canonical digest/conflict/incomplete/corrupt/concurrency expectations, no trust uplift or ADR-0009 enforcement replacement, lifecycle/retention/dry-run explicit approval/no auto-GC, migration matrix and rejected alternatives (no DB/daemon/ CAS/index/network) (source: SPEC-0189 OB-2).
- [required] [OB-3] it MUST update `docs/decisions/README.md` and `docs/architecture.md` links without policy or normative architecture drift. (source: SPEC-0189 OB-3).
- [required] [OB-4] It MUST implement pure effect-free strict TypeScript `src/capabilities/evidence/store.ts` with deterministic layout/operational path classification (tracked profile vs operational evidence/reports/state/ cache/activation vs unmanaged), caller-observation root/scope resolution policy (nested cwd, explicit project, non-Git, linked worktrees, nested repos/ submodules isolate by default, whitespace, symlink/traversal/absolute/unmanaged safety, no global fallback) and bounded store-relative reference/layout validation (no duplicate receipt schema, no existing schema changes) with no filesystem/process/git/network/clock/randomness/model effects. (source: SPEC-0189 OB-4).
- [required] [OB-5] It MUST add unit/fixture tests in `scripts/lib/evidence-store.test.mjs` covering every positive/negative branch, deterministic repeated output and static purity without real repository/store writes. (source: SPEC-0189 OB-5).
- [required] [OB-6] It MUST create `docs/evals/evidence-lifecycle.md` with exact model-free commands/results/ limits/inventory summary/ADR/test counts/purity evidence and honest observed-vs-unverified limits (external consumer unavailable, no store implementation yet, no Linux/Windows/trust/PKI/sandbox/paid draw overclaim). (source: SPEC-0189 OB-6).
- [required] [OB-7] It MUST NOT implement store writes, publication adapter, migration/cleanup mutation, new CLI commands/flags/output/exit changes, duplicate evidence schemas, rewrite historical evidence/eval lab/activation/ADRs, add DB/vector/ graph/daemon/CAS/index/network, add dependencies/lockfile/package scripts/CI workflow/policy/agents, edit `docs/README.md`, mutate the real repository or global state, or make production/authority/paid/model/tag claims. (source: SPEC-0189 OB-7).
- [suggested] [OB-8] It SHOULD reuse existing terminology/contracts/ADR conventions, keep the pure module small and strict-TS, preserve existing commands/behavior exactly and document deliberate boundaries/alternatives honestly. (source: SPEC-0189 OB-8).

## Entities

- [required] truthfulness of inventory paths/flags/schemas/authority/sensitivity/lifecycle/mutation/compatibility/disposition, reproducible baseline scattered counts and fixture reproduction, explicit actual external consumer inventory unavailable without fabricated counts/outcomes; accepted ADR-0010 tracked `.peritia/profile.json` vs ignored operational `.peritia/{evidence,reports,state,cache}` and separate `.peritia/activation`, project docs authored knowledge, deterministic root resolution nested cwd/explicit/non-Git/worktree/nested repo/submodule isolation/whitespace/symlink traversal/no global fallback, Git ignore plan explicit approval preserving existing rules, immutable publication/exact-byte-vs-canonical digest/conflict/incomplete/corrupt/concurrency, persistence never uplifts trust/ADR-0009 preserved, lifecycle/retention/dry-run explicit approval/no auto-GC/non-destructive migration, rejected alternatives no DB/daemon/CAS/index/network; pure strict-TS `src/capabilities/evidence/store.ts` layout/classification/root-scope/path-reference validation no effects; tests positive/negative/determinism/static-purity; `docs/evals/evidence-lifecycle.md` exact commands/results/limits/test counts/observed-vs-unverified limits; decisions README/architecture links; no store writes/migration/CLI changes/deps/schema changes/history rewrite/docs README edit/paid-model-tag claim (source: SPEC-0189 Prompt Notes Entities).

## Approach

- [required] Inspect existing evidence/review/receipt/collector/activation/eval producers/consumers and ADR/threat-model conventions; produce truthful inventory with reproducible baseline counts/fixture reproduction; write accepted ADR-0010 and index/architecture links; implement pure strict TypeScript store/scope/path contract and comprehensive tests red-first; record evidence; update spec Results/status implemented; run gates/spec-check; commit locally (source: SPEC-0189 Prompt Notes Approach).

## Structure

- [write] `docs/analysis/evidence/lifecycle-inventory.md` (source: SPEC-0189 files)
- [write] `docs/decisions/ADR-0010-project-local-evidence-store.md` (source: SPEC-0189 files)
- [write] `docs/decisions/README.md` (source: SPEC-0189 files)
- [write] `src/capabilities/evidence/store.ts` (source: SPEC-0189 files)
- [write] `scripts/lib/evidence-store.test.mjs` (source: SPEC-0189 files)
- [write] `docs/evals/evidence-lifecycle.md` (source: SPEC-0189 files)
- [write] `docs/architecture.md` (source: SPEC-0189 files)
- [write] `docs/specs/active/SPEC-0189-evidence-lifecycle-inventory-store-adr-and-root-contract.md` (source: SPEC-0189 files)
- [read] `docs/security/threat-model.md` (source: SPEC-0189 source docs)
- [read] `docs/analysis/evidence/collector-boundary.md` (source: SPEC-0189 source docs)
- [read] `docs/analysis/evidence/enforcement-boundary.md` (source: SPEC-0189 source docs)
- [read] `docs/analysis/evidence/relevance-lineage.md` (source: SPEC-0189 source docs)
- [read] `contracts/evidence/README.md` (source: SPEC-0189 source docs)
- [read] `docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md` (source: SPEC-0189 source docs)
- [read] `docs/decisions/README.md` (source: SPEC-0189 source docs)
- [read] `docs/architecture.md` (source: SPEC-0189 source docs)
- [read] `scripts/lib/evidence-contract.mjs` (source: SPEC-0189 source docs)
- [read] `scripts/lib/evidence-adapter.mjs` (source: SPEC-0189 source docs)
- [read] `scripts/lib/review-collector.mjs` (source: SPEC-0189 source docs)
- [read] `scripts/lib/review-gate.mjs` (source: SPEC-0189 source docs)
- [read] `scripts/check-eval-run.mjs` (source: SPEC-0189 source docs)
- [read] `scripts/review-packet.mjs` (source: SPEC-0189 source docs)
- [read] `scripts/check-review-gate.mjs` (source: SPEC-0189 source docs)
- [read] `scripts/implementation-receipt.mjs` (source: SPEC-0189 source docs)
- [read] `backlog/tasks/task-215 - evidence-lifecycle-inventory-project-local-store-ADR-and-deterministic-root-contract.md` (source: SPEC-0189 source docs)

## Operations

- [required] Step 1: inspect current in-repo producers/consumers/evidence paths/schemas/authority/threat-model R-09/#117–#119 constraints/ADR conventions; measure reproducible baseline scattered counts on a temp fixture/repo snapshot and reproduce one fixture; design inventory columns, ADR decisions, layout/root/scope/path contract. (source: SPEC-0189 Scope F0–F2, AC-1)
- [required] Step 2 (inventory/ADR/links): write `docs/analysis/evidence/lifecycle-inventory.md` truthful inventory/migration matrix/observed limits; write accepted `docs/decisions/ADR-0010-project-local-evidence-store.md` under existing conventions covering all required decisions/alternatives/consequences; update `docs/decisions/README.md` and `docs/architecture.md` related records/links without policy/normative drift. (source: SPEC-0189 Scope F0–F1, AC-1, AC-2)
- [required] Step 3 (red-first pure contract): add failing `scripts/lib/evidence-store.test.mjs` covering nested cwd/explicit/non-Git/linked worktree/nested repo-submodule/whitespace/symlink traversal/absolute-unmanaged safety, operational/tracked/unmanaged classification, store-relative validation, repeated determinism, static purity; implement pure effect-free strict TypeScript `src/capabilities/evidence/store.ts` with layout/classification, caller-observation root/scope resolution (no global fallback), bounded reference/layout validation (no duplicate receipt schema); run `node --test scripts/lib/evidence-store.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`. (source: SPEC-0189 Scope F2–F3, AC-3)
- [required] Step 4 (evidence/gates/commit): write `docs/evals/evidence-lifecycle.md` exact model-free commands/results/limits/inventory summary/ADR links/test counts/purity evidence/observed-vs-unverified limits; update spec Results/status implemented; run declared gates plus `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0189-evidence-lifecycle-inventory-store-adr-and-root-contract.md --base HEAD~1`; confirm `git diff --name-only HEAD~1` exactly 8 declared files; commit locally Conventional Commit; no push/tag. (source: SPEC-0189 Scope F3, AC-4, AC-5)

## Norms

- [required] Model-free truthful inventory/no fabricated external consumer claims, accepted recorded decisions with alternatives/consequences, strict incremental TS pure contract/determinism, preserve existing contracts/behavior/historical evidence/authority boundaries, honest observed-vs-unverified limits, Conventional Commit locally, no push (source: SPEC-0189 Prompt Notes Norms).

## Safeguards

- [required] Never write/modify real repository or global state or store in this slice; never fake counts/consumer outcomes or claim implementation/production readiness/trust uplift/PKI/sandbox; never add dependencies/lockfile/package scripts/CI/policy/agents/DB/daemon/network/CAS/index; never duplicate evidence schemas or rewrite ADRs/historical records/eval lab/activation; never change CLI/legacy outputs/exits/wrappers; never edit docs/README.md; only 8 declared files; no tag (source: SPEC-0189 Non-Goals/Prompt Notes Safeguards).

## Verification

- [required] [AC-1] Verify `docs/analysis/evidence/lifecycle-inventory.md` inventories current producers/consumers with all required columns, reproducible baseline counts/fixture reproduction, explicit external consumer unavailable; inspect inventory and rerun count/fixture commands. (source: SPEC-0189 AC-1)
- [required] [AC-2] Verify ADR-0010 is complete accepted ADR under conventions covering layout/tracked-vs-ignored/root-git ignore/immutability-digest-authority/lifecycle-retention/security-same-user/migration matrix/alternatives; decisions README/architecture links updated without normative drift; run docs-assurance. (source: SPEC-0189 AC-2)
- [required] [AC-3] Verify pure effect-free strict TypeScript `src/capabilities/evidence/store.ts` layout/classification/root-scope/path validation; `scripts/lib/evidence-store.test.mjs` covers full positive/negative/determinism/static-purity matrix without real repo/store writes; run `node --test scripts/lib/evidence-store.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`. (source: SPEC-0189 AC-3)
- [required] [AC-4] Verify `docs/evals/evidence-lifecycle.md` exact commands/results/limits/inventory summary/ADR links/test counts/purity evidence and honest observed-vs-unverified limits without overclaim; docs-assurance/capability-transparency/catalog/evidence checks green. (source: SPEC-0189 AC-4)
- [required] [AC-5] Verify only 8 declared files changed and gates green; run `node --test scripts/lib/evidence-store.test.mjs`, `node --test scripts/lib/*.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`, `node scripts/check-docs-assurance.mjs`, `node scripts/check-capability-transparency.mjs`, `node scripts/check-catalog.mjs`, `node scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0189-evidence-lifecycle-inventory-store-adr-and-root-contract.md --base HEAD~1`. (source: SPEC-0189 AC-5)

Done when every acceptance criterion passes, every listed gate is green with only the 8 declared files changed, and this spec's Results and status are updated.
