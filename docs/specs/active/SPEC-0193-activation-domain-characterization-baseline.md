---
id: SPEC-0193
title: Activation domain characterization baseline
status: implemented
priority: high
milestone: V2.28.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-219
profile: feature
created_at: 2026-12-19
updated_at: 2026-12-19
source_docs:
  - backlog/tasks/task-219 - architecture-activation-domain-characterization-baseline.md
  - https://github.com/ricardowendell/peritia/issues/120
  - https://github.com/ricardowendell/peritia/issues/112
  - https://github.com/ricardowendell/peritia/issues/109
  - src/capabilities/profiles/activation.ts
  - scripts/lib/activation-io.mjs
  - scripts/activation-apply.mjs
  - scripts/activation-rollback.mjs
  - scripts/capability-profile.mjs
  - scripts/profile-init.mjs
  - scripts/project-doctor.mjs
  - scripts/lib/activation.test.mjs
  - scripts/lib/cli.test.mjs
  - scripts/lib/first-run.test.mjs
  - scripts/lib/release-archive.mjs
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/decisions/ADR-0010-project-local-evidence-store.md
  - docs/analysis/profiles/activation.md
  - docs/analysis/profiles/activation-recovery.md
  - docs/evals/activation-recovery.md
  - docs/evals/activation-apply.md
  - docs/evals/activation-concurrency.md
  - docs/evals/activation-recovery-protocol.md
  - docs/analysis/quality/quality-attribute-baselines.md
depends_on: []
blocks:
  - SPEC-0196-architecture-engineering-assessment-quality-attributes-and-staged-roadmap
files:
  - docs/analysis/architecture/activation-characterization.md
  - scripts/lib/fixtures/activation-characterization.json
  - scripts/lib/activation-characterization.test.mjs
  - docs/evals/activation-characterization.md
  - docs/specs/active/SPEC-0193-activation-domain-characterization-baseline.md
tests:
  - node --test scripts/lib/activation-characterization.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0193-activation-domain-characterization-baseline.md --base HEAD~1
---

# SPEC-0193: Activation domain characterization baseline

> **V2.28.0 #120 P0 ARCH5 slice 1; characterization before decomposition.**
> Freezes the current activation domain/IO contract and an independent oracle
> without editing production activation code, moving modules, changing schemas,
> serialization, digests, outputs, exits or safety semantics. Later extraction
> slices (#120) must pass this characterization plus existing safety fixtures.

## Purpose

`src/capabilities/profiles/activation.ts` (3,561 lines, 97 exports) and
`scripts/lib/activation-io.mjs` (3,874 lines, 10 exports) carry the project's
highest-safety write path: durable journal/backup, cooperative project lock and
guard, path revalidation, no-clobber apply, rollback/recovery and verified
compensation. #120 requires a bounded decomposition, but moving code without a
frozen behavioral/serialization oracle risks weakening safety. This slice
records the actual public surface, callers, dependency direction, state/authority
contracts, failure seams and change coupling, and adds characterization
fixtures/tests that freeze the current observable behavior and baseline
performance. No production code changes.

## User Outcome

The maintainers and future refactor workers have one reviewable map of the
activation domain, every public export and consumer, all v1 artifact/serialization
fields and digest relationships, authority and state preconditions, and the
critical failure seams (lock, revalidation, durability, compensation, recovery).
A model-free characterization test and fixture freeze public export names,
representative serialized CLI/artifact/digest behavior, filesystem snapshots and
fault outcomes against temporary projects/isolated HOME without modifying the
repository. A baseline timing record exists for later before/after comparison,
with honest single-host/noisy/no-threshold limits. The existing safety tests and
all production modules remain untouched.

## Scope

- **F0 — domain/export/caller/dependency and failure-seam characterization
  (`docs/analysis/architecture/activation-characterization.md`).**
  - Record exact baseline subject commit/date, file sizes, export counts and
    actual export names by module (runtime-import the current modules read-only
    and compare to the documented list):
    * `src/capabilities/profiles/activation.ts` — 97 exports: constants/schema
      versions/kinds/paths, types/unions/records, pure state/ownership/plan/
      preimage/postimage/recovery/compensation functions; identify pure domain
      vs any effect/IO-adjacent responsibility (do not claim purity if imports
      or helpers contradict it).
    * `scripts/lib/activation-io.mjs` — 10 exports: error classes, lock
      acquire/release, revalidation error, timestamp resolution, observation,
      async apply/rollback, text renderers; effect adapters/ports/hook seams.
  - Map callers/entry points and dependency direction: `scripts/activation-apply.
    mjs`, `scripts/activation-rollback.mjs`, `scripts/capability-profile.mjs`,
    `scripts/profile-init.mjs`, `scripts/project-doctor.mjs`,
    `src/capabilities/profiles/first-run.ts`, tests (`activation.test.mjs`,
    `cli.test.mjs`, `first-run.test.mjs`), `scripts/lib/release-archive.mjs`
    allowlist/tests and docs; identify public surfaces vs internal helpers and
    avoid duplicate/incorrect import claims.
  - Freeze the v1 serialization/digest/authority contract inventory from source:
    activation receipt/backup/journal/lock/guard/state kinds/schema versions,
    exact paths, ordered operations, approval/plan digests, preimage/postimage
    representations, recovery fields, rollback ownership, lock owner metadata/
    token/pid/host/timestamps, timestamp validation, version refusal and
    idempotence/recovery-only-on-failed rules; identify which values are
    caller-supplied vs derived vs unknown and never authority.
  - Record state machine/authority/precondition map and critical failure seams:
    plan/prepare/applied/rolled-back/failed/recovery-required/incomplete journal,
    lock live/malformed/unsupported/stale reclaim/no-clobber restore, path/lstat/
    realpath ancestor/target revalidation, symlink/traversal/unmanaged refusal,
    atomic temp/fsync/rename/parent-fsync ordering and unsupported durability,
    no-clobber creation, compensation/preimage/postimage verification, partial
    restore/observed recovery, permission/ENOSPC/read errors, concurrent writers/
    SIGKILL/interruption. Mark what existing tests/oracles cover and gaps.
  - Record change coupling/commit-history hotspots and responsibility map
    (load-bearing functions/interfaces, candidate seams for later extraction) as
    observations/hypotheses only; no decomposition, schema proposal or source
    move in this slice.

- **F1 — frozen fixture and characterization tests
  (`scripts/lib/fixtures/activation-characterization.json`,
  `scripts/lib/activation-characterization.test.mjs`).**
  - Add a machine-readable golden fixture containing the frozen public export
    names, baseline schema/version/path/order metadata (fields/digests/state
    contract descriptors, not secrets/timestamps generated at test time) and
    representative expected artifact/CLI behavior snapshots derived from the
    current implementation with deterministic inputs.
  - Add model-free characterization tests using temporary project/skills
    fixtures and isolated HOME/temp dirs, cleanup, no repository/global mutation:
    * assert runtime exports of `activation.ts` and `activation-io.mjs` exactly
      match the frozen lists/classes (no missing/extra surface change silently);
    * exercise deterministic pure/domain state transitions and serialization/
      digest/version/preimage/postimage/ownership/recovery contract cases
      against the golden fixture or canonical descriptors (including v1 fields,
      unknown/unsupported version, duplicate/conflicting operations, invalid
      timestamps, ordering/determinism of stable outputs where pure);
    * exercise representative CLI/artifact/filesystem behavior in a temporary
      project with fixed `--created-at`/profile/skills fixture through existing
      commands or `activation-io` public APIs: init/profile/doctor/capability/
      activation plan/apply/rollback where feasible, capturing normalized stdout/
      JSON/exit/created receipts-backup-journal state digest/snapshot; assert
      frozen shape/keys/order/status semantics and deterministic digests for
      fixed inputs. Include at least one fault/lock/interruption/revalidation/
      unsupported-durability hook case exposed by current public test hooks or
      documented real-subprocess fixture; if a case cannot be exercised without
      private internals, record the coverage gap honestly and map existing
      `activation.test.mjs` coverage rather than inventing internals.
    * characterize safe read-only/non-mutating properties (doctor/plan no writes,
      invalid/refused calls zero writes) using before/after tree snapshots.
  - Tests must not modify `activation.ts`, `activation-io.mjs`, wrappers,
    existing tests/schemas or fixtures; no new dependency/script/package/CI;
    no weakening/duplicating wholesale existing safety tests; if current behavior
    reveals a genuine safety bug/document contradiction, do not silently freeze
    a false claim—document the observed reality and report blocker/limit.

- **F2 — performance baseline and evidence
  (`docs/evals/activation-characterization.md`).**
  - Record exact model-free commands/results/limits: inventory/export/caller
    checks, test fixture outcomes/counts, fixture hash/schema, coverage map
    against existing activation safety tests, observed-vs-unverified gaps.
  - Capture a bounded baseline timing set under the existing #116 protocol for
    the current host/Node version (raw samples/median/range, warm/cold, small
    temporary fixture, no threshold/pass-fail judgment): e.g. CLI `capability
    profile`/activation plan/apply no-op-rollback/doctor where deterministic
    temp fixture permits, plus pure import/require of activation modules; record
    host/platform/Node/npm and sample counts, cleanup, no global writes/network/
    model, and mark any scenario not measured honestly. Keep it bounded (avoid
    multi-minute exhaustive fault suite); existing performance evidence remains
    historical.
  - Evidence confirms no production behavior/file edits and no authority/trust/
    PKI/sandbox/power-loss claim.

## Non-Goals

- No activation decomposition/extraction, new modules, file moves, type/interface
  changes, schema/version changes, refactor, effect-adapter ports, shared
  transaction logic or changes to `activation.ts`/`activation-io.mjs`/wrappers/
  doctor/rollback/apply behavior.
- No new CLI command/flag/output/exit/help change, new dependency/devDependency/
  lockfile/package script/CI workflow/policy/agent/catalog entry, new
  global/project mutation or real-project/global state change.
- No weakening/deleting/renaming existing tests; no invented internals/private
  hook access; no fabricated fault claims or timing threshold; no property/
  mutation suite (#123), no architecture refactor/assessment (#112), no
  D4/D6/D8 diagram publication (#114), no schema/authority/compatibility or
  historical-evidence rewrite, no `docs/README.md` edit (activation/closure
  bookkeeping), no paid/model/network draw/tag.

## Acceptance Criteria

1. `docs/analysis/architecture/activation-characterization.md` accurately maps
   both modules (3,561/97 and 3,874/10 baseline verified), export names/
   categories, all callers/entry points/tests/docs and dependency direction,
   v1 serialization/digest fields and authority/state/precondition contracts,
   failure seams (lock/revalidation/durability/compensation/recovery/permissions/
   concurrency) and change-coupling/responsibility observations with coverage
   map/gaps and no extraction/behavior proposal.
2. `scripts/lib/fixtures/activation-characterization.json` and
   `scripts/lib/activation-characterization.test.mjs` freeze the public export
   surfaces and representative deterministic serialization/digest/state/CLI/
   filesystem/fault/read-only behavior on temporary isolated fixtures, with
   cleanup and zero repository/global writes; tests pass and honestly document
   any unexercised seam by mapping existing coverage rather than fabricating.
3. `docs/evals/activation-characterization.md` records exact reproducible
   model-free commands/results/counts/fixture digest/coverage limits and bounded
   #116-protocol raw timing baseline (host/Node/version/samples/no threshold,
   observed-vs-unverified) with no production-change/safety/PKI/sandbox/
   power-loss/platform claim.
4. Existing activation safety tests/configs and all production files are
   unchanged; docs-assurance/transparency/catalog/evidence/skills/eval checks and
   full lib suite remain green.
5. Only the 5 declared files change; `node --test
   scripts/lib/activation-characterization.test.mjs`, `node --test
   scripts/lib/*.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`,
   `node scripts/check-docs-assurance.mjs`, `node
   scripts/check-capability-transparency.mjs`, `node scripts/check-catalog.mjs`,
   `node scripts/check-evidence.mjs`, `node scripts/validate-skills.mjs --root
   skills`, `node scripts/eval.mjs check --root skills` and `node
   scripts/spec-check.mjs --spec
   docs/specs/active/SPEC-0193-activation-domain-characterization-baseline.md --base HEAD~1`
   pass.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST create
  `docs/analysis/architecture/activation-characterization.md` describing the
  actual baseline from source/runtime inspection: `src/capabilities/profiles/
  activation.ts` (3,561 lines, 97 exports) and `scripts/lib/activation-io.mjs`
  (3,874 lines, 10 exports), exact exported names/categories (not guessed;
  runtime-import/read-only check), all callers/entry points/tests/docs/dependency
  direction, v1 receipt/backup/journal/state/lock/guard kinds/versions/paths/
  fields/digest/ordering/authority rules, state machine/authority/preconditions
  and critical failure seams (lock live/malformed/unsupported/stale reclaim/no-
  clobber, path/lstat/realpath revalidation, symlink/traversal/unmanaged
  refusal, temp/fsync/rename/parent-fsync durability, no-clobber creation,
  compensation/preimage-postimage observed recovery, permissions/ENOSPC/read
  errors, concurrent writer/SIGKILL/interruption), change-coupling/history
  hotspots, responsibility map and candidate seams as observations only, and a
  coverage map/gap against existing activation tests/docs. It MUST create
  `scripts/lib/fixtures/activation-characterization.json` freezing export names,
  baseline schema/version/path/order/wire-contract descriptors and representative
  deterministic expected behavior/shape/digests (no generated timestamps/secrets)
  and model-free `scripts/lib/activation-characterization.test.mjs` with
  temporary project/skill fixture/isolated HOME/temp dirs and cleanup that:
  asserts exact export surfaces; exercises deterministic pure/state/
  serialization/digest/version/preimage-postimage/ownership/recovery cases
  against the frozen fixture; exercises representative existing CLI or
  activation-io apply/plan/rollback/doctor behavior with fixed inputs/time
  capturing normalized stdout/JSON/exit/artifact keys/order/digests/filesystem
  state snapshots; exercises at least one fault/lock/interruption/revalidation/
  unsupported-durability case via existing public hooks/fixtures or real
  subprocess, honestly mapping unexercised internals to existing coverage;
  proves doctor/plan/refused calls are read-only/zero-write via before/after
  snapshots; never modifies production files/existing tests/schemas, invents
  internals, leaves temp artifacts or writes the real repo/global state, and
  does not weaken/duplicate wholesale existing safety tests. It MUST create
  `docs/evals/activation-characterization.md` with exact model-free commands/
  results/counts/fixture hash/coverage map/gaps/observed-vs-unverified limits
  and a bounded #116-protocol raw timing baseline (host/platform/Node/npm,
  warm/cold raw samples/median/range, small temp fixtures, no threshold/pass-
  fail, no exhaustive long fault suite, honest unmeasured scenarios). It MUST
  NOT extract/move/refactor activation files, change interfaces/types/schemas/
  serialization/behavior/CLI/help/exits, alter existing tests or production
  code, add dependencies/lockfile/package scripts/CI/policy/catalog/agent
  entries, introduce a custom analyzer/framework, weaken/delete tests, publish
  D4/D6/D8 diagrams, implement #120 extraction slices 2-4/#112 assessment/
  #123 property-mutation/#114 diagrams, mutate global/real project or leave temp
  fixtures, rewrite historical evidence, edit `docs/README.md`, or make paid/
  model/network draw/tag. It SHOULD reuse existing public exports/test fixtures/
  commands and #116 protocol, report any discovered safety/doc discrepancy
  honestly as blocker instead of freezing a false claim, keep characterization
  bounded/deterministic, update spec Results/status implemented with exact
  counts and 5 declared files, run all gates/spec-check and commit locally
  Conventional Commit without push.
- Entities: actual activation.ts 3561 lines/97 exports + activation-io.mjs 3874
  lines/10 exports export/caller/dependency map and coverage/gaps; v1 receipt/
  backup/journal/state/lock/guard serialization/versions/paths/fields/digests/
  ordering/authority; state/authority/precondition map and failure seams lock/
  revalidation/fsync-rename durability/no-clobber/compensation/observed recovery/
  permissions-errors/SIGKILL-concurrency; change-coupling/history hotspots/
  responsibility map/candidate seams observations only; fixture golden export
  names/schema/version/path/order/wire descriptors/deterministic snapshots;
  model-free temp-project/isolated-HOME tests exact exports/pure-state/
  serialization-digests/CLI-artifact-filesystem snapshots/fault-lock-
  revalidation-unsupported-durability via public hooks/real subprocess/
  read-only zero-write doctor-plan-refused snapshots/cleanup/no real repo/global
  writes; honest coverage mapping for internals/no invented behavior; bounded
  #116-protocol timing raw samples/host/Node/npm/median-range/no-threshold/
  observed-vs-unverified; evidence exact commands/results/fixture hash/limits;
  only 5 files; no production/interface/schema/behavior/CLI/test changes, deps/
  scripts/CI/policy, paid draw/tag.
- Approach: Inspect source/exports/callers/tests/docs and runtime-import exports
  read-only; map contracts/failure seams/coverage/hotspots; design frozen
  fixture and bounded characterization tests; implement fixture/tests red-first
  where appropriate with temp/isolated fixtures and cleanup; run existing
  suites and bounded #116 measurements; record exact evidence/limits; update
  spec Results/status implemented; run gates/spec-check; confirm 5 files;
  commit locally.
- Structure: `docs/analysis/architecture/activation-characterization.md`,
  `scripts/lib/fixtures/activation-characterization.json`,
  `scripts/lib/activation-characterization.test.mjs`,
  `docs/evals/activation-characterization.md`, this spec. No changes to
  activation.ts/activation-io.mjs/wrappers/tests/configs/package/workflow/
  README.
- Operations: Step 1 inventory exports/callers/dependencies/state/serialization/
  authority/failure seams/history hotpots and test coverage gaps. Step 2 build
  frozen golden fixture and bounded characterization tests (export surface,
  deterministic pure/serialization/digest/state/artifact/CLI/fault/read-only
  behavior on temp isolated fixtures, cleanup/no repo writes). Step 3 run
  existing safety/full tests and bounded #116-protocol timing baseline; write
  analysis and evidence exact commands/results/limits; update spec Results/
  status implemented; run all gates/spec-check `--base HEAD~1`; confirm only 5
  declared files changed; commit locally Conventional Commit; no push/tag.
- Norms: Characterization before change, safety/authority preservation, exact
  current behavior vs hypotheses, deterministic isolated tests, honest
  unexercised gaps and unverified platform/performance limits, no weakening,
  no added ceremony/policy, Conventional Commit locally, no push.
- Safeguards: Never edit production activation/episode code, wrappers,
  schemas, existing tests; never fabricate exports/behavior/fault coverage or
  freeze a known false safety claim; never access private internals or invent
  test hooks; never add dependencies/lockfile/scripts/CI/policy/catalog/agent/
  analyzer/framework; never mutate global/real repo or leave temp fixtures;
  never rewrite historical evidence/docs README; only 5 declared files; no
  paid/model/network draw/tag; no #120 extraction/#112/#123/#114 work.
- Tests: model-free characterization test with actual export list/classes,
  golden fixture deterministic schema/version/state/serialization/digest
  assertions, temp isolated CLI/artifact/filesystem snapshot and read-only
  zero-write checks, at least one real fault/lock/interruption/revalidation/
  durability fixture, existing activation safety/full lib tests, tsc,
  boundaries, docs-assurance, transparency, catalog, evidence, skills/eval
  checks, spec-check; bounded raw #116 timing baseline recorded honestly.

## Results

Implemented 2026-12-19 on subject commit `5b7bead` with no paid/model draw,
network call, global mutation or production change. Declared files (exactly
5): `docs/analysis/architecture/activation-characterization.md`,
`scripts/lib/fixtures/activation-characterization.json`,
`scripts/lib/activation-characterization.test.mjs`,
`docs/evals/activation-characterization.md` and this spec.

- **Baseline verified from source/runtime read-only import:**
  `src/capabilities/profiles/activation.ts` 3,561 lines / 128,035 bytes /
  SHA-256 `6e84c8b9f2c9daa91cfca08f942d2d0bb34125ab0ef86ccbd43602cf3e61b080`;
  97 declared exports = 45 runtime values (12 constants + 33 functions) +
  52 type exports; imports only `node:crypto`, `./model.ts`, `./resolver.ts`.
  `scripts/lib/activation-io.mjs` 3,874 lines / 132,460 bytes / SHA-256
  `2fd814eeaf8d8be18d7a4721565ec1136d5d609a1bce77e97bb3dcf82bf3116b`;
  10 exports (2 error classes + 8 functions, including 2 async). Callers,
  entry points, dependency direction, docs map, v1 wire/field/digest/ordering/
  authority/state/precondition contracts, failure seams, history coupling,
  responsibility map/candidate seams (observations only) and coverage/gaps are
  recorded in `docs/analysis/architecture/activation-characterization.md`.
- **Frozen fixture and model-free characterization:** fixture schema
  `activation-characterization` v1, 7,372 lines / 256,336 bytes, SHA-256
  `c44c5eda2179f4bead12a7eb4ce6b8163842f9968d8c88fc9dacac89de244640`, no
  generated timestamps/secrets; test 1,246 lines / 49,986 bytes, SHA-256
  `7dea468d4550d4a5b405330b620f0d4203ace475bc7aaf51aaf9356953ceb73c`. It asserts exact export
  surfaces/wire descriptors, deterministic digest/preimage/apply/journal/
  reconciliation/recovery/doctor/lock/claim/path/revalidation/ownership/
  rollback snapshots, isolated temp CLI plan/apply/repeat/doctor/rollback/
  repeat outputs/artifacts/filesystem snapshots with fixed timestamps,
  read-only/zero-write before/after checks (including plan/doctor with live
  lock), and public-hook lock-busy/ENOSPC-before-mutation/mid-apply
  interruption compensation-recovery cases. Temporary/isolated `HOME`/temp
  fixtures are cleaned up in `finally`; no repo/global writes; existing
  safety tests untouched/share no wholesale duplication.
- **Exact commands/results:** `node --test
  scripts/lib/activation-characterization.test.mjs` exit 0 (`tests 8`,
  `pass 8`, `fail 0`); existing `node --test scripts/lib/activation.test.mjs`
  exit 0 (`tests 48`, `pass 48`, `fail 0`); `node --test
  scripts/lib/first-run.test.mjs scripts/lib/cli.test.mjs` exit 0 (`tests 47`,
  `pass 47`, `fail 0`); `node --test scripts/lib/*.test.mjs` exit 0 (45 files,
  `tests 625`, `pass 625`, `fail 0`); `npx tsc --noEmit` exit 0 (`TypeScript:
  No errors found`); `npm run --silent boundaries` exit 0 (`134 modules, 404
  dependencies`); `node scripts/check-docs-assurance.mjs` exit 0 (6 documents,
  2 SVG, 4 Mermaid, 3 advisory external links, 0 errors/warnings); `node
  scripts/check-capability-transparency.mjs` exit 0 (6 documents); `node
  scripts/check-catalog.mjs` exit 0 (15 checks, 4 profiles, 7 intentional
  differences, 0/0); `node scripts/check-evidence.mjs` exit 0 (6 documents,
  0/0, detector `cf2e2e319d975a5b`); `node scripts/validate-skills.mjs --root
  skills` exit 0 (18 SKILL.md, 1 root, all clear); `node scripts/eval.mjs
  check --root skills` exit 0 (`Parsed 137 case(s): 135 runnable, 2 manual;
  135 fixture(s) staged`, `No findings.`). `docs/evals/
  activation-characterization.md` records exact counts, fixture hash, coverage
  limits and the bounded single-host #116-protocol raw timing samples
  (7 samples/scenario: median plan cold/warm 128.529/116.437 ms, apply cold
  176.844 ms, apply noop warm 111.293 ms, rollback cold 151.263 ms, rollback
  noop warm 99.268 ms, doctor cold/applied warm 102.154/91.212 ms, module
  import cold 86.044 ms; no threshold/pass-fail claim, Linux/Windows power-loss/
  hostile-race/large-workload limits documented).
- **Safety/scope:** production activation/IO/wrappers/doctor/first-run,
  schemas/behavior/CLI/help/exits, existing tests/configs, package/lockfile/
  scripts/CI/policy/catalog/agents, historical evidence and `docs/README.md`
  are unchanged; no deps/paid draw/tag/push. Unverified limits (power loss,
  unsupported parent-fsync injection, Linux/Windows/network-fs, hostile
  same-user TOCTOU, long fault/large-scale timing) are stated rather than
  claimed. After the local commit, `node scripts/spec-check.mjs --spec
  docs/specs/active/SPEC-0193-activation-domain-characterization-baseline.md
  --base HEAD~1` exited 0 (`ok ... — contract holds`; 0 errors/warnings) and
  `git diff --name-only HEAD~1` listed exactly the 5 declared files above.
- **Review remediation (amended local commit):** fixed all 8 review findings:
  (1) `tokenDiffers` claim fixture now uses a valid digest for the
  `other-token` owner and exercises/asserts the token-divergence restore
  reason rather than malformed metadata; (2) history table/coupling text
  corrects `0cc648a` (pure model/tests/docs only, adapter untouched) and
  qualifies `48d6b5d` (adapter/tests/docs, pure model untouched); (3) caller
  graph and direction sentence now attribute exports to `activation-io.mjs`
  and importers to the wrappers/`capability-profile`, including the
  `bin/peritia.mjs -> profile-init.mjs` edge; (4) `first-run.test.mjs`
  purity/import check is attributed to `first-run.ts`, while `activation.ts`
  purity is attributed to `activation.test.mjs:211-224` and the baseline
  import check; (5) evidence/analysis doctor coverage maps failed-rollback
  doctor assertions to `activation.test.mjs:3304/3466`, not first-run;
  (6) authority/precondition map documents the idempotent-repeat prior-digest
  `noop` exception and the `rolled_back` receipt verified-noop/drift-refusal
  path instead of over-broad "matching current digest"/"non-applied" rules;
  (7) tautological rollback digest wrapper removed and replaced with
  rollback `postimageDigest`/no-own-digest/createdAt checks; (8) trailing
  whitespace removed (`git diff --check 5b7bead..HEAD` clean). Gates re-run
  after remediation:
  `node --test scripts/lib/activation-characterization.test.mjs` (8/8),
  `activation.test.mjs` (48/48), `first-run.test.mjs cli.test.mjs` (47/47),
  `scripts/lib/*.test.mjs` (625/625), `tsc --noEmit`, `boundaries`,
  docs-assurance, transparency, catalog, evidence, validate-skills, eval
  check, `spec-check --base 5b7bead` and `git diff --check` all pass; only
  the 5 declared files differ from base.
