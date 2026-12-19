---
spec: SPEC-0198
spec_sha: 8b46b43180590c3bfb2928fde2a945214b3f3d0ad79ae89a0e541019e9a8f68d
contract_sha: 9394b6fce6be82b9be4d837bc302756b9de75a1e6e3b5caa87c56da7c229c94c
---

# Implementation Prompt: SPEC-0198 Activation pure strict TypeScript domain decomposition

## Source Spec

- docs/specs/active/SPEC-0198-activation-pure-strict-typescript-domain-decomposition.md

## Requirements

- [required] [OB-1] The implementation MUST extract the pure activation model into cohesive strict Node 24 erasable TS modules under `src/capabilities/profiles/activation/{model,contracts/{backup,receipt,journal,lock},ownership,apply-plan,rollback-plan,recovery,safety-state}.ts` and keep `src/capabilities/profiles/activation.ts` as a compatibility barrel preserving every existing public export, type surface and runtime behavior; avoid empty/pass-through modules and new generic kernel abstractions. (source: SPEC-0198 OB-1).
- [required] [OB-2] The implementation MUST preserve all v1 wire field names/order/versions/canonical digest domains/authority preconditions/refusal reasons/ordering and explicit discriminated recovery/ownership/authorization/safety states without adding semantic changes, new schema/version, implicit trust or ambient effects (filesystem, process, clock, network, randomness, child processes or skill imports) in the extracted pure modules. (source: SPEC-0198 OB-2).
- [required] [OB-3] The implementation MUST add a strict dependency-cruiser error rule enforcing the pure capability boundary (no effects/adapters/scripts/CLI/skills imports from `src/capabilities/**` beyond allowed pure built-ins/kernel/typed capability imports) with positive and negative fixture evidence, while preserving all existing strict rules and explicit debt exceptions. (source: SPEC-0198 OB-3).
- [required] [OB-4] The implementation MUST update `scripts/lib/activation-characterization.test.mjs` and `scripts/lib/fixtures/activation-characterization.json` to track the new pure module/barrel layout while preserving the historical frozen wire/behavior snapshots and all oracle cases (source: SPEC-0198 OB-4).
- [required] [OB-5] and MUST add `scripts/lib/activation-domain-decomposition.test.mjs` proving module purity/import graph, barrel export parity and deterministic pure behavior on isolated fixtures. (source: SPEC-0198 OB-5).
- [required] [OB-6] The implementation MUST create `docs/evals/activation-domain-decomposition.md` with exact model-free commands/results/counts, module/export/import map, parity and characterization results, boundary rule positive/negative evidence and honest observed-versus-unverified limits; no behavior/performance improvement may be fabricated. (source: SPEC-0198 OB-6).
- [required] [OB-7] The implementation MUST NOT move or change effect implementation in `scripts/lib/activation-io.mjs` or wrappers in this slice, change CLI/help/exit/JSON/stderr behavior, weaken existing activation tests, add a dependency/runtime/package script/CI/bundler, edit historical evidence/specs/ADRs/`docs/README.md`, or change files outside the 17 declared files. (source: SPEC-0198 OB-7).
- [suggested] [OB-8] The implementation SHOULD keep existing activation callers/tests importing the same compatibility symbols and record remaining candidate seams or coverage gaps truthfully for slices 3-4. (source: SPEC-0198 OB-8).

## Entities

- [required] The pure activation domain lives in cohesive strict-TS modules under `src/capabilities/profiles/activation/` with explicit discriminated ownership/recovery/authorization/safety states, no ambient effects or cycles, and `activation.ts` remains a compatibility barrel preserving every public export, v1 field/order/digest, authority/precondition and CLI behavior. Characterization and purity/parity tests prove behavior is unchanged. (source: SPEC-0198 Prompt Notes Entities).
- [required] Files and evidence scope: `src/capabilities/profiles/activation/model.ts`, `src/capabilities/profiles/activation/contracts/backup.ts`, `src/capabilities/profiles/activation/contracts/receipt.ts`, `src/capabilities/profiles/activation/contracts/journal.ts`, `src/capabilities/profiles/activation/contracts/lock.ts`, `src/capabilities/profiles/activation/ownership.ts`, `src/capabilities/profiles/activation/apply-plan.ts`, `src/capabilities/profiles/activation/rollback-plan.ts`, `src/capabilities/profiles/activation/recovery.ts`, `src/capabilities/profiles/activation/safety-state.ts`, `src/capabilities/profiles/activation.ts`, `.dependency-cruiser.mjs`, `scripts/lib/activation-characterization.test.mjs`, `scripts/lib/fixtures/activation-characterization.json`, `scripts/lib/activation-domain-decomposition.test.mjs`, `docs/evals/activation-domain-decomposition.md`, `docs/specs/active/SPEC-0198-activation-pure-strict-typescript-domain-decomposition.md` (source: SPEC-0198 Prompt Notes Entities).

## Approach

- [required] After SPEC-0193 characterization, activation remains a 3,561-line mixed pure model inside one file. To make later adapter migration and independent differential verification tractable without semantic drift, the pure model must first be decomposed into cohesive strict-TypeScript modules with stable wire/authority contracts and compatibility re-exports, preserving the frozen characterization oracle and all existing safety tests. (source: SPEC-0198 Prompt Notes Approach).
- [required] Read declared sources and current implementation, implement only this bounded slice, preserve compatibility/authority/format contracts, use isolated model-free fixtures and cleanup, record exact evidence/results/limits, run all declared gates/spec-check, commit locally without push or tag (source: SPEC-0198 Prompt Notes Approach).

## Structure

- [write] `src/capabilities/profiles/activation/model.ts` (source: SPEC-0198 files)
- [write] `src/capabilities/profiles/activation/contracts/backup.ts` (source: SPEC-0198 files)
- [write] `src/capabilities/profiles/activation/contracts/receipt.ts` (source: SPEC-0198 files)
- [write] `src/capabilities/profiles/activation/contracts/journal.ts` (source: SPEC-0198 files)
- [write] `src/capabilities/profiles/activation/contracts/lock.ts` (source: SPEC-0198 files)
- [write] `src/capabilities/profiles/activation/ownership.ts` (source: SPEC-0198 files)
- [write] `src/capabilities/profiles/activation/apply-plan.ts` (source: SPEC-0198 files)
- [write] `src/capabilities/profiles/activation/rollback-plan.ts` (source: SPEC-0198 files)
- [write] `src/capabilities/profiles/activation/recovery.ts` (source: SPEC-0198 files)
- [write] `src/capabilities/profiles/activation/safety-state.ts` (source: SPEC-0198 files)
- [write] `src/capabilities/profiles/activation.ts` (source: SPEC-0198 files)
- [write] `.dependency-cruiser.mjs` (source: SPEC-0198 files)
- [write] `scripts/lib/activation-characterization.test.mjs` (source: SPEC-0198 files)
- [write] `scripts/lib/fixtures/activation-characterization.json` (source: SPEC-0198 files)
- [write] `scripts/lib/activation-domain-decomposition.test.mjs` (source: SPEC-0198 files)
- [write] `docs/evals/activation-domain-decomposition.md` (source: SPEC-0198 files)
- [write] `docs/specs/active/SPEC-0198-activation-pure-strict-typescript-domain-decomposition.md` (source: SPEC-0198 files)
- [read] `backlog/tasks/task-224 - activation-pure-strict-TypeScript-domain-decomposition.md` (source: SPEC-0198 source docs)
- [read] `docs/analysis/architecture/activation-characterization.md` (source: SPEC-0198 source docs)
- [read] `docs/evals/activation-characterization.md` (source: SPEC-0198 source docs)
- [read] `scripts/lib/fixtures/activation-characterization.json` (source: SPEC-0198 source docs)
- [read] `scripts/lib/activation-characterization.test.mjs` (source: SPEC-0198 source docs)
- [read] `scripts/lib/activation.test.mjs` (source: SPEC-0198 source docs)
- [read] `src/capabilities/profiles/activation.ts` (source: SPEC-0198 source docs)
- [read] `src/capabilities/profiles/model.ts` (source: SPEC-0198 source docs)
- [read] `src/capabilities/profiles/resolver.ts` (source: SPEC-0198 source docs)
- [read] `docs/decisions/ADR-0007-modular-node-typescript-core.md` (source: SPEC-0198 source docs)
- [read] `docs/decisions/ADR-0008-narrow-pure-kernel.md` (source: SPEC-0198 source docs)
- [read] `docs/analysis/architecture/typescript-migration-rules.md` (source: SPEC-0198 source docs)
- [read] `docs/architecture.md` (source: SPEC-0198 source docs)
- [read] `.dependency-cruiser.mjs` (source: SPEC-0198 source docs)

## Operations

- [required] Step 1: read the declared specs/ADRs/source and inspect actual current behavior, boundaries and tests before editing (source: SPEC-0198 Scope).
- [required] Step 2: implement the bounded slice in the declared files with isolated temp fixtures/cleanup and no unrelated edits (source: SPEC-0198 Scope).
- [required] Step 3: verify every acceptance criterion and edge/negative case, write the evidence page with exact commands/results/limits and update this spec's Results/status implemented (source: SPEC-0198 Scope).
- [required] Step 4: run all declared tests/gates, confirm exactly the declared files changed and worktree clean, and commit locally with a Conventional Commit without push/tag (source: SPEC-0198 Scope).

## Norms

- [required] Evidence over opinion; preserve compatibility/authority/format/behavior and existing tests; isolate/clean temp fixtures; state observed versus unverified limits; no overclaim (source: SPEC-0198 Prompt Notes Norms).

## Safeguards

- [required] Never edit files outside the 17 declared files; never add unapproved dependencies/scripts/CI/policy/authority/schema behavior; never weaken tests or fabricate results; never rewrite historical evidence; never mutate global/real project state; no push/tag; stop/report on hard-constraint failure (source: SPEC-0198 Prompt Notes Safeguards).

## Verification

- [required] Verify AC-1: Pure activation modules exist under the declared activation paths, contain no ambient effects/cycles/unapproved imports and preserve the compatibility barrel export surface/data/digests/authority/refusals/behavior. (source: SPEC-0198 AC-1).
- [required] Verify AC-2: Strict dependency-cruiser purity rule plus new decomposition/parity tests and updated characterization oracle pass; existing activation and full lib tests pass without weakening intent. (source: SPEC-0198 AC-2).
- [required] Verify AC-3: Evidence page records exact commands/results/counts/module/import/export map and honest limits; no semantic/UX/perf claim beyond observed evidence. (source: SPEC-0198 AC-3).
- [required] Verify AC-4: Only the 17 declared files change; no effects extraction, dependency/package/CI/schema/policy/history/docs README edit or global/paid draw. (source: SPEC-0198 AC-4).
- [required] Verify AC-5: All declared gates pass, spec-check holds and the compatibility/oracle results establish the prerequisite for SPEC-0199 adapter migration. (source: SPEC-0198 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
