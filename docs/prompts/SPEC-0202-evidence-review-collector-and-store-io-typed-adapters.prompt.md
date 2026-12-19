---
spec: SPEC-0202
spec_sha: 0b901a67ff584ebb493b4d9d1bbeceeb4b0c462ff8e429d91bc07ae7e6a8b442
contract_sha: b4f64646e7869de141422d3b7c8dbf08cef14e9013a92c910cd156f01386149c
---

# Implementation Prompt: SPEC-0202 Evidence review collector and store IO typed adapters

## Source Spec

- docs/specs/active/SPEC-0202-evidence-review-collector-and-store-io-typed-adapters.md

## Requirements

- [required] [OB-1] The implementation MUST migrate review collector Git/subprocess observation and filesystem scanning into `src/adapters/evidence/git-observation.ts` and `src/adapters/evidence/filesystem-io.ts`, and project-local evidence store filesystem read/write/lock/publication/cleanup effects into `src/adapters/evidence/store-io.ts`, as strict Node 24 erasable TypeScript with explicit bounded reads/writes/output/timeouts/fault outcomes and no unapproved built-ins/dependencies. (source: SPEC-0202 OB-1).
- [required] [OB-2] The implementation MUST preserve `scripts/lib/review-collector.mjs` and `scripts/lib/evidence-store-io.mjs` as compatibility interfaces preserving current exports/semantics, exact storage format/version/layout/path containment/no-clobber/fsync/conflict/incomplete/unsupported outcomes, Git subject observation/working-tree/ignored/config semantics, explicit error/refusal states and direct/stored behavior; context/query rendering in `src/capabilities/evidence/context.ts` must stay pure and unchanged. (source: SPEC-0202 OB-2).
- [required] [OB-3] The implementation MUST enforce/enable strict capability-to-adapter dependency direction and adapter allowed effect boundaries in `.dependency-cruiser.mjs` without weakening existing rules/debt, and add `scripts/lib/evidence-adapter-domains.test.mjs` proving bounded reads/outputs/timeouts, fault seams, path/symlink/traversal containment, corrupt/missing/truncated/conflict/unsupported handling, Git observation semantics, wrapper parity and cleanup using isolated temp fixtures. (source: SPEC-0202 OB-3).
- [required] [OB-4] The implementation MUST keep existing `review-collector.test.mjs`, `evidence-store-io.test.mjs`, `evidence-adapter.test.mjs`, `evidence-context.test.mjs`, `evidence-store.test.mjs` and downstream CLI/context tests green without editing/weakening them, and preserve all #107/enforced negative fixtures and authority/no-trust-uplift guarantees. (source: SPEC-0202 OB-4).
- [required] [OB-5] The implementation MUST create `docs/evals/evidence-adapter-migration.md` with exact model-free commands/results/counts, adapter/module/import map, fault/bounds/Git/format/negative outcomes, compatibility and cleanup evidence, measured cost where useful and honest observed-versus-unverified limits; no sandbox/offline/format/security claim beyond observations may be made. (source: SPEC-0202 OB-5).
- [required] [OB-6] The implementation MUST NOT change storage format/version/schema/authority/CLI/exit/output/query-rendering semantics, add a database/daemon/network/CAS/index/runtime or dev dependency/package script/CI/bundler, edit historical evidence/specs/ADRs/`docs/README.md`, or change files outside the nine declared files. (source: SPEC-0202 OB-6).
- [suggested] [OB-7] The implementation SHOULD record residual same-user/no-sandbox/fault-seam limits and remaining collector/store hotspots for the end-to-end journey and property-storage slices. (source: SPEC-0202 OB-7).

## Entities

- [required] Review collector and evidence store IO effects are implemented in strict typed adapters (`git-observation`, `filesystem-io`, `store-io`) with bounded reads/writes/timeouts/fault detection and explicit unknown/refused states; compatibility modules preserve existing exports/tests/behavior/storage format/authority/direct-stored equivalence; adapter direction rules and fault-domain tests prove boundedness, cleanup and no trust/format change; evidence documents exact results/limits. (source: SPEC-0202 Prompt Notes Entities).
- [required] Files and evidence scope: `src/adapters/evidence/git-observation.ts`, `src/adapters/evidence/filesystem-io.ts`, `src/adapters/evidence/store-io.ts`, `scripts/lib/review-collector.mjs`, `scripts/lib/evidence-store-io.mjs`, `.dependency-cruiser.mjs`, `scripts/lib/evidence-adapter-domains.test.mjs`, `docs/evals/evidence-adapter-migration.md`, `docs/specs/active/SPEC-0202-evidence-review-collector-and-store-io-typed-adapters.md` (source: SPEC-0202 Prompt Notes Entities).

## Approach

- [required] After pure evidence/assurance contracts and adapters are separated, the collector and store IO modules still combine effects and orchestration in large legacy `.mjs` files. Slice C2 moves those effects into explicit typed adapters with narrow boundaries and bounded resource/fault behavior while preserving the existing compatibility exports, storage format and negative safety fixtures. Context/query rendering in `src/capabilities/evidence/context.ts` remains pure and separate; no new database/daemon/network/format is introduced. (source: SPEC-0202 Prompt Notes Approach).
- [required] Read declared sources and current implementation, implement only this bounded slice, preserve compatibility/authority/format contracts, use isolated model-free fixtures and cleanup, record exact evidence/results/limits, run all declared gates/spec-check, commit locally without push or tag (source: SPEC-0202 Prompt Notes Approach).

## Structure

- [write] `src/adapters/evidence/git-observation.ts` (source: SPEC-0202 files)
- [write] `src/adapters/evidence/filesystem-io.ts` (source: SPEC-0202 files)
- [write] `src/adapters/evidence/store-io.ts` (source: SPEC-0202 files)
- [write] `scripts/lib/review-collector.mjs` (source: SPEC-0202 files)
- [write] `scripts/lib/evidence-store-io.mjs` (source: SPEC-0202 files)
- [write] `.dependency-cruiser.mjs` (source: SPEC-0202 files)
- [write] `scripts/lib/evidence-adapter-domains.test.mjs` (source: SPEC-0202 files)
- [write] `docs/evals/evidence-adapter-migration.md` (source: SPEC-0202 files)
- [write] `docs/specs/active/SPEC-0202-evidence-review-collector-and-store-io-typed-adapters.md` (source: SPEC-0202 files)
- [read] `backlog/tasks/task-228 - evidence-review-collector-and-store-IO-typed-adapters.md` (source: SPEC-0202 source docs)
- [read] `docs/specs/active/SPEC-0201-assurance-review-gate-and-implementation-receipt-pure-typed-predicates.md` (source: SPEC-0202 source docs)
- [read] `docs/specs/active/SPEC-0199-activation-typed-effect-adapters-and-independent-differential-oracle.md` (source: SPEC-0202 source docs)
- [read] `docs/architecture.md` (source: SPEC-0202 source docs)
- [read] `docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md` (source: SPEC-0202 source docs)
- [read] `docs/decisions/ADR-0010-project-local-evidence-store.md` (source: SPEC-0202 source docs)
- [read] `docs/evals/evidence-store.md` (source: SPEC-0202 source docs)
- [read] `docs/evals/evidence-context.md` (source: SPEC-0202 source docs)
- [read] `scripts/lib/review-collector.mjs` (source: SPEC-0202 source docs)
- [read] `scripts/lib/review-collector.test.mjs` (source: SPEC-0202 source docs)
- [read] `scripts/lib/evidence-store-io.mjs` (source: SPEC-0202 source docs)
- [read] `scripts/lib/evidence-store-io.test.mjs` (source: SPEC-0202 source docs)
- [read] `scripts/lib/review-gate.mjs` (source: SPEC-0202 source docs)
- [read] `scripts/lib/evidence-context.mjs` (source: SPEC-0202 source docs)
- [read] `src/capabilities/evidence/context.ts` (source: SPEC-0202 source docs)
- [read] `src/capabilities/evidence/store.ts` (source: SPEC-0202 source docs)
- [read] `.dependency-cruiser.mjs` (source: SPEC-0202 source docs)

## Operations

- [required] Step 1: read the declared specs/ADRs/source and inspect actual current behavior, boundaries and tests before editing (source: SPEC-0202 Scope).
- [required] Step 2: implement the bounded slice in the declared files with isolated temp fixtures/cleanup and no unrelated edits (source: SPEC-0202 Scope).
- [required] Step 3: verify every acceptance criterion and edge/negative case, write the evidence page with exact commands/results/limits and update this spec's Results/status implemented (source: SPEC-0202 Scope).
- [required] Step 4: run all declared tests/gates, confirm exactly the declared files changed and worktree clean, and commit locally with a Conventional Commit without push/tag (source: SPEC-0202 Scope).

## Norms

- [required] Evidence over opinion; preserve compatibility/authority/format/behavior and existing tests; isolate/clean temp fixtures; state observed versus unverified limits; no overclaim (source: SPEC-0202 Prompt Notes Norms).

## Safeguards

- [required] Never edit files outside the 9 declared files; never add unapproved dependencies/scripts/CI/policy/authority/schema behavior; never weaken tests or fabricate results; never rewrite historical evidence; never mutate global/real project state; no push/tag; stop/report on hard-constraint failure (source: SPEC-0202 Prompt Notes Safeguards).

## Verification

- [required] Verify AC-1: Typed Git/filesystem/store IO adapters exist with bounded resource/fault handling and explicit refusal/unknown states; capability/context rendering stays pure and separate. (source: SPEC-0202 AC-1).
- [required] Verify AC-2: Compatibility wrappers preserve collector/store exports, storage format/authority/direct-stored behavior and all existing safety/negative tests; new adapter-domain tests prove bounds/fault/Git/containment/cleanup and boundary rules pass. (source: SPEC-0202 AC-2).
- [required] Verify AC-3: Evidence page records exact commands/results/counts/module maps/fault outcomes/cost and honest limits without overclaiming sandbox/format/security properties. (source: SPEC-0202 AC-3).
- [required] Verify AC-4: Only the nine declared files change; no storage format/schema/authority/CLI/dependency/package/CI/history/docs README edit or global/paid draw. (source: SPEC-0202 AC-4).
- [required] Verify AC-5: All declared gates pass, spec-check holds and the adapted collector/store IO is ready for the end-to-end journey and storage property/mutation slices. (source: SPEC-0202 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
