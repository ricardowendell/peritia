---
spec: SPEC-0193
spec_sha: e04d83bd48a3beb4bd63d6079382d72721b7f0ac14f1baecebef85889ca47275
contract_sha: a98d3486a39b7950ed419c1aa8de6b25ee4363d4766d7dad845d4279cf9144d7
---

# Implementation Prompt: SPEC-0193 Activation domain characterization baseline

## Source Spec

- docs/specs/active/SPEC-0193-activation-domain-characterization-baseline.md

## Requirements

- [required] [OB-1] The implementation MUST create `docs/analysis/architecture/activation-characterization.md` describing the actual baseline from source/runtime inspection: `src/capabilities/profiles/ activation.ts` (3,561 lines, 97 exports) and `scripts/lib/activation-io.mjs` (3,874 lines, 10 exports), exact exported names/categories (not guessed; runtime-import/read-only check), all callers/entry points/tests/docs/dependency direction, v1 receipt/backup/journal/state/lock/guard kinds/versions/paths/ fields/digest/ordering/authority rules, state machine/authority/preconditions and critical failure seams (lock live/malformed/unsupported/stale reclaim/no- clobber, path/lstat/realpath revalidation, symlink/traversal/unmanaged refusal, temp/fsync/rename/parent-fsync durability, no-clobber creation, compensation/preimage-postimage observed recovery, permissions/ENOSPC/read errors, concurrent writer/SIGKILL/interruption), change-coupling/history hotspots, responsibility map and candidate seams as observations only, and a coverage map/gap against existing activation tests/docs. (source: SPEC-0193 OB-1).
- [required] [OB-2] It MUST create `scripts/lib/fixtures/activation-characterization.json` freezing export names, baseline schema/version/path/order/wire-contract descriptors and representative deterministic expected behavior/shape/digests (no generated timestamps/secrets) and model-free `scripts/lib/activation-characterization.test.mjs` with temporary project/skill fixture/isolated HOME/temp dirs and cleanup that: asserts exact export surfaces; exercises deterministic pure/state/ serialization/digest/version/preimage-postimage/ownership/recovery cases against the frozen fixture; exercises representative existing CLI or activation-io apply/plan/rollback/doctor behavior with fixed inputs/time capturing normalized stdout/JSON/exit/artifact keys/order/digests/filesystem state snapshots; exercises at least one fault/lock/interruption/revalidation/ unsupported-durability case via existing public hooks/fixtures or real subprocess, honestly mapping unexercised internals to existing coverage; proves doctor/plan/refused calls are read-only/zero-write via before/after snapshots; never modifies production files/existing tests/schemas, invents internals, leaves temp artifacts or writes the real repo/global state, and does not weaken/duplicate wholesale existing safety tests. (source: SPEC-0193 OB-2).
- [required] [OB-3] It MUST create `docs/evals/activation-characterization.md` with exact model-free commands/ results/counts/fixture hash/coverage map/gaps/observed-vs-unverified limits and a bounded #116-protocol raw timing baseline (host/platform/Node/npm, warm/cold raw samples/median/range, small temp fixtures, no threshold/pass- fail, no exhaustive long fault suite, honest unmeasured scenarios). (source: SPEC-0193 OB-3).
- [required] [OB-4] It MUST NOT extract/move/refactor activation files, change interfaces/types/schemas/ serialization/behavior/CLI/help/exits, alter existing tests or production code, add dependencies/lockfile/package scripts/CI/policy/catalog/agent entries, introduce a custom analyzer/framework, weaken/delete tests, publish D4/D6/D8 diagrams, implement #120 extraction slices 2-4/#112 assessment/ #123 property-mutation/#114 diagrams, mutate global/real project or leave temp fixtures, rewrite historical evidence, edit `docs/README.md`, or make paid/ model/network draw/tag. (source: SPEC-0193 OB-4).
- [suggested] [OB-5] It SHOULD reuse existing public exports/test fixtures/ commands and #116 protocol, report any discovered safety/doc discrepancy honestly as blocker instead of freezing a false claim, keep characterization bounded/deterministic, update spec Results/status implemented with exact counts and 5 declared files, run all gates/spec-check and commit locally Conventional Commit without push. (source: SPEC-0193 OB-5).

## Entities

- [required] actual activation.ts (3561 lines/97 exports) + activation-io.mjs (3874 lines/10 exports) export/caller/dependency/entrypoint/tests/docs map and coverage/gaps; v1 receipt/backup/journal/state/lock/guard paths/kinds/versions/fields/digests/ordering/authority; state/precondition/failure-seam map lock live-malformed-unsupported-stale/no-clobber revalidation/lstat-realpath/symlink-traversal-unmanaged/temp-fsync-rename-parent-fsync/no-clobber-create/compensation-preimage-postimage-observed-recovery/permissions-errors/SIGKILL-concurrency; change-coupling/history/responsibility map/candidate seams observations only; frozen fixture export names/schema/version/path/order descriptors/deterministic expected shapes/digests; model-free temp-isolated-HOME characterization tests exact export surfaces/pure-state/serialization-digests/CLI or activation-io plan-apply-rollback-doctor with fixed inputs snapshots/at least one fault-lock-interruption-revalidation-durability public hook or subprocess/read-only zero-write snapshots/cleanup/no real repo-global writes/no weakening-existing-tests/no invented internals; bounded #116-protocol raw timing baseline host/Node/npm/warm-cold/samples/no threshold/observed-vs-unverified; evidence exact commands/results/counts/hash/limits; only 5 files; no production/interface/schema/behavior/CLI/test/deps/scripts/CI/policy/#120-extraction/#112/#123/#114/history/docs README/global mutation/paid draw/tag (source: SPEC-0193 Prompt Notes Entities).

## Approach

- [required] Inspect source/exports/callers/tests/docs and runtime-import exports read-only; map contracts/failure seams/coverage/history; design frozen fixture and bounded characterization tests; implement red-first where appropriate with temp/isolated HOME cleanup; run existing safety/full tests and bounded #116 timing baseline; record exact evidence/limits; update spec Results/status implemented; run gates/spec-check; confirm 5 files; commit locally (source: SPEC-0193 Prompt Notes Approach).

## Structure

- [write] `docs/analysis/architecture/activation-characterization.md` (source: SPEC-0193 files)
- [write] `scripts/lib/fixtures/activation-characterization.json` (source: SPEC-0193 files)
- [write] `scripts/lib/activation-characterization.test.mjs` (source: SPEC-0193 files)
- [write] `docs/evals/activation-characterization.md` (source: SPEC-0193 files)
- [write] `docs/specs/active/SPEC-0193-activation-domain-characterization-baseline.md` (source: SPEC-0193 files)
- [read] src/capabilities/profiles/activation.ts (source: SPEC-0193 source docs)
- [read] scripts/lib/activation-io.mjs (source: SPEC-0193 source docs)
- [read] scripts/activation-apply.mjs (source: SPEC-0193 source docs)
- [read] scripts/activation-rollback.mjs (source: SPEC-0193 source docs)
- [read] scripts/capability-profile.mjs (source: SPEC-0193 source docs)
- [read] scripts/profile-init.mjs (source: SPEC-0193 source docs)
- [read] scripts/project-doctor.mjs (source: SPEC-0193 source docs)
- [read] scripts/lib/activation.test.mjs (source: SPEC-0193 source docs)
- [read] scripts/lib/cli.test.mjs (source: SPEC-0193 source docs)
- [read] scripts/lib/first-run.test.mjs (source: SPEC-0193 source docs)
- [read] scripts/lib/release-archive.mjs (source: SPEC-0193 source docs)
- [read] docs/analysis/profiles/activation.md (source: SPEC-0193 source docs)
- [read] docs/analysis/profiles/activation-recovery.md (source: SPEC-0193 source docs)
- [read] docs/evals/activation-recovery.md (source: SPEC-0193 source docs)
- [read] docs/evals/activation-apply.md (source: SPEC-0193 source docs)
- [read] docs/evals/activation-concurrency.md (source: SPEC-0193 source docs)
- [read] docs/evals/activation-recovery-protocol.md (source: SPEC-0193 source docs)
- [read] docs/analysis/quality/quality-attribute-baselines.md (source: SPEC-0193 source docs)
- [read] `backlog/tasks/task-219 - architecture-activation-domain-characterization-baseline.md` (source: SPEC-0193 source docs)

## Operations

- [required] Step 1: inspect actual modules/exports/callers/dependencies/test/docs/state-serialization/authority/failure seams/history hotspots/coverage gaps. (source: SPEC-0193 Scope F0, AC-1)
- [required] Step 2: create frozen golden fixture + model-free characterization tests (export surface/pure-state/serialization-digests/CLI-artifact-filesystem snapshots/representative fault-lock-revalidation-durability/read-only zero-write/cleanup/no repo writes/no invented internals). (source: SPEC-0193 Scope F1, AC-2)
- [required] Step 3: run existing safety/full lib tests and bounded #116-protocol raw timing baseline on isolated temp fixtures; write analysis/evidence exact commands/results/counts/hash/limits/coverage gaps/observed-vs-unverified. (source: SPEC-0193 Scope F2, AC-1, AC-3)
- [required] Step 4: update spec Results/status implemented; run all declared gates/spec-check `--base HEAD~1`; confirm only 5 declared files changed; commit locally Conventional Commit; no push/tag. (source: SPEC-0193 AC-4, AC-5)

## Norms

- [required] Characterization before change/safety/authority preservation, exact current behavior vs hypotheses, deterministic isolated tests, honest unexercised gaps/unverified limits, no weakening/new policy, Conventional Commit locally, no push (source: SPEC-0193 Prompt Notes Norms).

## Safeguards

- [required] Never edit production activation/io/wrappers/schemas/existing tests; never fabricate exports/behavior/fault coverage or freeze known false safety claim; never access private internals/invent test hooks; never add dependencies/lockfile/scripts/CI/policy/catalog/agent/analyzer/framework; never mutate global/real repo/leave temp fixtures; never rewrite historical evidence/docs README; only 5 declared files; no paid/model/network draw/tag; no #120 extraction/#112/#123/#114 work (source: SPEC-0193 Prompt Notes Safeguards).

## Verification

- [required] [AC-1] Verify analysis maps both modules/counts/exports/callers/dependencies/v1 serialization-digests/authority-states/preconditions/failure seams/history/coverage gaps without extraction/behavior proposals; inspect docs/source. (source: SPEC-0193 AC-1)
- [required] [AC-2] Verify frozen fixture + `scripts/lib/activation-characterization.test.mjs` cover export surfaces, deterministic serialization/digests/state/CLI/filesystem/fault/read-only behavior on temp isolated fixtures with cleanup/no repo writes; run test and inspect. (source: SPEC-0193 AC-2)
- [required] [AC-3] Verify evidence exact commands/results/counts/hash/coverage limits and bounded #116 raw timing baseline with host/Node/version/samples/no threshold/observed-vs-unverified and no overclaim; inspect page. (source: SPEC-0193 AC-3)
- [required] [AC-4] Verify no production/tests/config changes and docs-assurance/transparency/catalog/evidence/skills/eval/full lib tests remain green. (source: SPEC-0193 AC-4)
- [required] [AC-5] Verify only 5 declared files changed and all listed gates/spec-check pass. (source: SPEC-0193 AC-5)

Done when every acceptance criterion passes, every listed gate is green with only the 5 declared files changed, and this spec's Results and status are updated.
