---
spec: SPEC-0199
spec_sha: 00a3b480e5aca3875f0e00ac90ab1ca218e61802e4b6529b9fdec1fa6f388d36
contract_sha: 71ff600a88e6665b00f04752a797da028652ac2c2a559f685d7f53060ff0a1c9
---

# Implementation Prompt: SPEC-0199 Activation typed effect adapters and independent differential oracle

## Source Spec

- docs/specs/active/SPEC-0199-activation-typed-effect-adapters-and-independent-differential-oracle.md

## Requirements

- [required] [OB-1] The implementation MUST move bounded activation effect implementation into strict Node 24 erasable TS adapters under `src/adapters/activation/{observation,state-store,lock,filesystem,executor,recovery}.ts` while keeping `scripts/lib/activation-io.mjs` as a compatible re-export/async facade whose exports, signatures, promises, error shapes, ordering and behaviors remain unchanged for all current callers. (source: SPEC-0199 OB-1).
- [required] [OB-2] The implementation MUST preserve path-chain/revalidation safety, durable temp/file-fsync/rename/parent-fsync ordering and unsupported-durability reporting, cooperative exclusive locking/stale-owner reclaim/no-clobber restore, verified compensation/observed recovery, explicit unknown/refused states and authority preconditions; no storage/transaction logic may be shared with evidence unless equivalence is proven. (source: SPEC-0199 OB-2).
- [required] [OB-3] The implementation MUST update `.dependency-cruiser.mjs` with strict error rules for the pure capability/adapter direction (adapters may import pure capabilities/kernel/allowed built-ins; capabilities/CLI direction cannot import adapters/effects/skills/scripts inappropriately) and update the TypeScript migration guardrail/doc baseline for the approved `src/adapters` target layout while preserving existing rules, explicit debt edges and positive/negative evidence. (source: SPEC-0199 OB-3).
- [required] [OB-4] The implementation MUST update `scripts/lib/activation-characterization.test.mjs`/fixture to follow the adapter/module layout without rewriting historical frozen wire/behavior provenance (source: SPEC-0199 OB-4).
- [required] [OB-5] and MUST add `scripts/lib/activation-adapter-parity.test.mjs` with independent old/base-vs-new/differential oracles covering representative plan/apply/rollback/doctor/idempotent/refused flows plus fault cases (SIGKILL/interruption where observable via existing hooks/temp subprocess, concurrent lock, parent swap/symlink escape, partial restoration, ENOSPC/permissions/unsupported durability, corrupt/missing/unsupported state, stale receipt, unmanaged targets), asserting raw normalized digests/JSON/exit/stdout/stderr/filesystem snapshots and cleanup. (source: SPEC-0199 OB-5).
- [required] [OB-6] The implementation MUST create `docs/evals/activation-adapter-migration.md` with exact model-free commands/results/counts, base-vs-new differential outcomes, raw startup/timing samples under the existing #116 protocol (host/platform/Node/npm/version/no threshold), archive/smoke compatibility, cohesion/change-impact observations, residual limits and observed-versus-unverified statements; no guarantee beyond what was measured may be claimed. (source: SPEC-0199 OB-6).
- [required] [OB-7] The implementation MUST NOT change activation schema/version/field order/digests/authority/CLI/help/output/defaults, change other command families, add runtime/dev dependencies or package scripts/CI/bundler, weaken existing tests, rewrite historical evidence/specs/ADRs/`docs/README.md`, leave temp fixtures, or change files outside the 15 declared files. (source: SPEC-0199 OB-7).
- [suggested] [OB-8] The implementation SHOULD keep adapters narrowly scoped so module responsibilities/import graph are clearer than the legacy adapter, document any remaining hotspots, and record explicit rollback/revert boundaries for the migration in evidence. (source: SPEC-0199 OB-8).

## Entities

- [required] Activation effects are implemented in typed `src/adapters/activation/` modules with narrow explicit effects, `scripts/lib/activation-io.mjs` remains a stable compatibility wrapper preserving exports/async contract, pure capability/adapter boundaries are enforced, all existing safety/CLI/archive tests pass, and an independent differential oracle plus evidence documents exact behavioral parity, residual limitations, measured timings and cohesion/change impact. (source: SPEC-0199 Prompt Notes Entities).
- [required] Files and evidence scope: `src/adapters/activation/observation.ts`, `src/adapters/activation/state-store.ts`, `src/adapters/activation/lock.ts`, `src/adapters/activation/filesystem.ts`, `src/adapters/activation/executor.ts`, `src/adapters/activation/recovery.ts`, `scripts/lib/activation-io.mjs`, `.dependency-cruiser.mjs`, `scripts/lib/typescript-migration-rules.test.mjs`, `docs/analysis/architecture/typescript-migration-rules.md`, `scripts/lib/activation-characterization.test.mjs`, `scripts/lib/fixtures/activation-characterization.json`, `scripts/lib/activation-adapter-parity.test.mjs`, `docs/evals/activation-adapter-migration.md`, `docs/specs/active/SPEC-0199-activation-typed-effect-adapters-and-independent-differential-oracle.md` (source: SPEC-0199 Prompt Notes Entities).

## Approach

- [required] With pure activation domain extracted, the remaining effect implementation in `activation-io.mjs` still mixes observation, lock/revalidation, durable state writes, symlink mutation, compensation and orchestration. Slice 3 moves bounded effects into explicit typed adapters while keeping the legacy module as a compatibility facade. Slice 4 runs the same independent characterization oracle against base and migrated behavior, including real fault/interruption/concurrent-writer cases, comparing raw outputs/digests/filesystem/latency and reporting cohesion/change-impact improvements and residual limits without inventing architecture claims. (source: SPEC-0199 Prompt Notes Approach).
- [required] Read declared sources and current implementation, implement only this bounded slice, preserve compatibility/authority/format contracts, use isolated model-free fixtures and cleanup, record exact evidence/results/limits, run all declared gates/spec-check, commit locally without push or tag (source: SPEC-0199 Prompt Notes Approach).

## Structure

- [write] `src/adapters/activation/observation.ts` (source: SPEC-0199 files)
- [write] `src/adapters/activation/state-store.ts` (source: SPEC-0199 files)
- [write] `src/adapters/activation/lock.ts` (source: SPEC-0199 files)
- [write] `src/adapters/activation/filesystem.ts` (source: SPEC-0199 files)
- [write] `src/adapters/activation/executor.ts` (source: SPEC-0199 files)
- [write] `src/adapters/activation/recovery.ts` (source: SPEC-0199 files)
- [write] `scripts/lib/activation-io.mjs` (source: SPEC-0199 files)
- [write] `.dependency-cruiser.mjs` (source: SPEC-0199 files)
- [write] `scripts/lib/typescript-migration-rules.test.mjs` (source: SPEC-0199 files)
- [write] `docs/analysis/architecture/typescript-migration-rules.md` (source: SPEC-0199 files)
- [write] `scripts/lib/activation-characterization.test.mjs` (source: SPEC-0199 files)
- [write] `scripts/lib/fixtures/activation-characterization.json` (source: SPEC-0199 files)
- [write] `scripts/lib/activation-adapter-parity.test.mjs` (source: SPEC-0199 files)
- [write] `docs/evals/activation-adapter-migration.md` (source: SPEC-0199 files)
- [write] `docs/specs/active/SPEC-0199-activation-typed-effect-adapters-and-independent-differential-oracle.md` (source: SPEC-0199 files)
- [read] `backlog/tasks/task-225 - activation-typed-effect-adapters-and-independent-differential-oracle.md` (source: SPEC-0199 source docs)
- [read] `docs/specs/active/SPEC-0198-activation-pure-strict-typescript-domain-decomposition.md` (source: SPEC-0199 source docs)
- [read] `docs/analysis/architecture/activation-characterization.md` (source: SPEC-0199 source docs)
- [read] `docs/evals/activation-characterization.md` (source: SPEC-0199 source docs)
- [read] `scripts/lib/fixtures/activation-characterization.json` (source: SPEC-0199 source docs)
- [read] `scripts/lib/activation-characterization.test.mjs` (source: SPEC-0199 source docs)
- [read] `scripts/lib/activation.test.mjs` (source: SPEC-0199 source docs)
- [read] `scripts/lib/activation-io.mjs` (source: SPEC-0199 source docs)
- [read] `scripts/lib/release-archive.mjs` (source: SPEC-0199 source docs)
- [read] `scripts/lib/typescript-migration-rules.test.mjs` (source: SPEC-0199 source docs)
- [read] `docs/analysis/architecture/typescript-migration-rules.md` (source: SPEC-0199 source docs)
- [read] `docs/decisions/ADR-0007-modular-node-typescript-core.md` (source: SPEC-0199 source docs)
- [read] `docs/decisions/ADR-0008-narrow-pure-kernel.md` (source: SPEC-0199 source docs)
- [read] `docs/analysis/profiles/activation.md` (source: SPEC-0199 source docs)
- [read] `.dependency-cruiser.mjs` (source: SPEC-0199 source docs)

## Operations

- [required] Step 1: read the declared specs/ADRs/source and inspect actual current behavior, boundaries and tests before editing (source: SPEC-0199 Scope).
- [required] Step 2: implement the bounded slice in the declared files with isolated temp fixtures/cleanup and no unrelated edits (source: SPEC-0199 Scope).
- [required] Step 3: verify every acceptance criterion and edge/negative case, write the evidence page with exact commands/results/limits and update this spec's Results/status implemented (source: SPEC-0199 Scope).
- [required] Step 4: run all declared tests/gates, confirm exactly the declared files changed and worktree clean, and commit locally with a Conventional Commit without push/tag (source: SPEC-0199 Scope).

## Norms

- [required] Evidence over opinion; preserve compatibility/authority/format/behavior and existing tests; isolate/clean temp fixtures; state observed versus unverified limits; no overclaim (source: SPEC-0199 Prompt Notes Norms).

## Safeguards

- [required] Never edit files outside the 15 declared files; never add unapproved dependencies/scripts/CI/policy/authority/schema behavior; never weaken tests or fabricate results; never rewrite historical evidence; never mutate global/real project state; no push/tag; stop/report on hard-constraint failure (source: SPEC-0199 Prompt Notes Safeguards).

## Verification

- [required] Verify AC-1: Strict typed activation adapters exist and `activation-io.mjs` preserves its complete exported/async compatibility contract; pure/adapter direction rules are enforced with positive/negative boundary evidence. (source: SPEC-0199 AC-1).
- [required] Verify AC-2: Updated characterization plus new differential/parity tests and existing activation/first-run/CLI/archive tests pass, covering representative flows and independent fault/interruption/concurrency/path/state cases with raw digest/JSON/exit/filesystem parity. (source: SPEC-0199 AC-2).
- [required] Verify AC-3: Differential oracle and #116-protocol raw timing/cohesion/change-impact evidence page is reproducible and honest about limits/unverified cases; no performance/behavior claim is fabricated. (source: SPEC-0199 AC-3).
- [required] Verify AC-4: Only the 15 declared files change; no schema/authority/UX/behavior/other-command change, dependency/package/CI, history rewrite, docs README edit or global/paid draw. (source: SPEC-0199 AC-4).
- [required] Verify AC-5: All declared gates pass, spec-check holds and the result establishes migrated activation effects for later evidence/property slices. (source: SPEC-0199 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
