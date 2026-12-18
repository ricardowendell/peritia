---
id: SPEC-0183
title: Activation exclusive project lock, stale-lock safety and race hardening
status: implemented
priority: high
milestone: V2.24.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-209
profile: feature
created_at: 2026-12-18
updated_at: 2026-12-18
source_docs:
  - backlog/tasks/task-209 - activation-exclusive-project-lock-stale-lock-safety-and-race-hardening.md
  - https://github.com/ricardowendell/peritia/issues/109
  - https://github.com/ricardowendell/peritia/issues/111
  - https://github.com/ricardowendell/peritia/issues/106
  - docs/architecture.md
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/glossary.md
  - docs/analysis/profiles/activation.md
  - docs/analysis/profiles/activation-recovery.md
  - docs/cli.md
  - docs/security/threat-model.md
  - docs/evals/activation-recovery-protocol.md
  - docs/specs/active/SPEC-0182-activation-durable-recovery-protocol.md
depends_on:
  - SPEC-0182-activation-durable-recovery-protocol
blocks: []
files:
  - src/capabilities/profiles/activation.ts
  - scripts/lib/activation-io.mjs
  - scripts/activation-apply.mjs
  - scripts/activation-rollback.mjs
  - scripts/lib/activation.test.mjs
  - scripts/lib/cli.test.mjs
  - bin/peritia.mjs
  - README.md
  - docs/cli.md
  - docs/analysis/profiles/activation.md
  - docs/analysis/profiles/activation-recovery.md
  - docs/guides/getting-started.md
  - docs/capabilities.md
  - docs/product/service-blueprint.md
  - docs/evals/activation-concurrency.md
  - docs/specs/active/SPEC-0183-activation-exclusive-lock-and-race-hardening.md
tests:
  - node --test scripts/lib/activation.test.mjs
  - node --test scripts/lib/cli.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node --test scripts/lib/*.test.mjs
  - node scripts/check-evidence.mjs
  - node scripts/check-catalog.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0183-activation-exclusive-lock-and-race-hardening.md
---

# SPEC-0183: Activation exclusive project lock, stale-lock safety and race hardening

> **V2.24.0 #109 P0/M5 PROD1 slice D (after SPEC-0182 C+E).** Serializes
> cooperative project-local activation apply/rollback with a minimal exclusive
> lock, safe stale-lock handling, and immediate path-chain/target revalidation
> with race-injection tests. No dependency, database, daemon, global lock,
> sandbox/PKI claim or blanket decomposition; same-user hostile-process races
> remain documented limitations, not solved guarantees.

## Purpose

SPEC-0179/0182 make failure reporting observed and add a bounded durable
transaction/recovery protocol, but concurrent `apply`/`rollback` processes on
the same project can still mutate the same symlinks/backup/journal/receipt
simultaneously, and check-then-write validation can race a parent swap, target
appearance or drift. #109 slice D asks for cooperative per-project exclusion
whose stale-lock recovery cannot admit a concurrent live writer, immediate
revalidation before every mutation/compensation, no-clobber create semantics
evaluation, race-injection negative tests and honest same-user threat limits.

## User Outcome

While one `peritia activation apply` or `rollback` is operating on a project,
a second process refuses nonzero with a clear lock-held diagnostic and performs
no writes; once the first releases/exits, the next invocation proceeds or, if
the holder died, deterministically reclaims a verified-stale lock without
breaking a live owner's lock and reconciles incomplete state through the
existing recovery path. Mutations and compensation revalidate the exact path
chain/target immediately before acting: if a parent was swapped, a target
appeared/changed or drift occurs mid-operation, the command fails closed
without escaping the project, overwriting unmanaged/unexpected content or
claiming success. Docs/runbook/diagrams/evidence state the cooperative scope
and residual same-user hostile-race limits.

## Scope

- **F0 — pure lock/race decision helpers (`src/capabilities/profiles/activation.ts`).**
  - Strict TypeScript, effect-free/deterministic helpers (no fs/process/clock/
    random/network/model) for loading/validating lock owner metadata
    (versioned kind/schema, pid/owner identity, unique token/nonce, created/seen
    timestamps, optional host) and classifying lock state from caller-supplied
    observations: free, held-by-live-owner, stale-candidate, malformed/
    incompatible, unsafe path. Never authorize breaking a live lock; unknown
    liveness/permission errors fail closed as held/refuse, not stale.
  - Pure target/path revalidation state machine: given expected parent chain/
    target observation before and immediately before operation (and during
    compensation), classify match vs parent-swapped/symlink-ancestor escape,
    target appeared/changed/unmanaged/conflicting kind, drift, or unreadable;
    include no-clobber create decision (symlink-exclusive create vs atomic
    rename support) and explicit refusal/mismatch facts. Reuse existing
    backup/receipt/journal/recovery types without a new state machine or
    duplicate path helpers; add only bounded lock/revalidation helpers.
  - Keep deterministic canonical lock/receipt/journal digests and legacy v1/
    existing normal behavior compatible; no schema migration; no new command.

- **F1 — exclusive lock adapter, stale-lock safety and race-hardened mutations
  (`scripts/lib/activation-io.mjs`, `scripts/activation-apply.mjs`,
  `scripts/activation-rollback.mjs`, `bin/peritia.mjs`).**
  - Minimal cooperative exclusive lock under project state
    (`.peritia/activation/lock` or documented equivalent inside the same
    containment-checked `.peritia/activation` directory): create exclusively
    without shell (`mkdir`/exclusive create or symlink-based atomic create),
    write owner metadata/token, fail nonzero (exit 1) without mutation when a
    live/unreadable lock is held, and release only the lock this invocation
    owns in a `finally` path. No blocking spin/long sleep or global/personal
    lock; bounded immediate refusal (optional tiny bounded retry only if
    measured/documented, otherwise immediate).
  - Stale-lock recovery must not permit a concurrent live writer: inspect
    owner liveness/token without signaling/killing unrelated processes; only
    reclaim when the owner is provably not live (pid/lock token checks and
    documented platform limits); use an atomic claim/rename/recheck (or safe
    refusal) so a new live lock or concurrent reclaimer is never silently
    removed, restoring/refusing if the moved lock token differs. Malformed/
    unknown-version/permission-denied/unreadable lock refuses recovery;
    interrupted holder lock can be reclaimed deterministically, after which
    normal journal/recovery reconciliation applies. Preserve lock diagnostic/
    next steps; no automatic retry on ambiguous lock state.
  - Apply/rollback hold the lock across observation, durable journal/
    reconciliation and mutations/compensation; normal no-op/refused paths
    preserve existing exit 0/1/2 and outputs except documented lock-busy
    refusal; `activation plan`/doctor remain read-only and do not mutate or
    take the lock (doctor may report held/stale if already implemented as
    read-only status without requiring new files beyond this spec).
  - Revalidate the full path chain (`lstat` ancestors, realpath containment
    inside the exact project root/native host root, no symlink ancestor
    escape) and exact target state immediately before every mutation, unlink,
    rename, backup/journal/receipt write and during each compensation step;
    re-observe after failures. For `create-link`, use no-clobber/exclusive
    creation semantics (e.g. symlink create fails `EEXIST`) where supported;
    for replace/rollback restore, target must still match the verified managed
    state immediately before rename/write; if parent chain/target changed or
    unsupported no-clobber/rename semantics are detected, fail closed without
    overwriting/unmanaged deletion and report observed/expected state,
    affected targets and recovery-required next steps. Never perform arbitrary
    recursive removal; only exact known symlink paths owned by this
    transaction; document same-user hostile race/TOCTOU residual limitations
    instead of claiming a sandbox.
  - Update thin script/wrapper help/usage for lock-busy/stale/race semantics
    and limits; preserve CLI direct-vs-wrapper parity, argv validation and
    no shell/model/network; add no dependency/package/policy/CI change.

- **F2 — concurrency/race tests, docs, runbook/diagrams and evidence
  (`scripts/lib/activation.test.mjs`, `scripts/lib/cli.test.mjs`, `README.md`,
  `docs/cli.md`, `docs/analysis/profiles/activation.md`,
  `docs/analysis/profiles/activation-recovery.md`,
  `docs/guides/getting-started.md`, `docs/capabilities.md`,
  `docs/product/service-blueprint.md`, `docs/evals/activation-concurrency.md`).**
  - Deterministic model-free tests: pure lock state/revalidation classification
    positive/negative/unknown/version/permission cases; real subprocess tests
    (spawn Node children, no shell) where one holds the lock and mutates while
    a second apply/rollback refuses exit 1 with zero changes/consistent state;
    interrupted/killed holder leaves a stale lock that the next invocation
    reclaims safely; concurrent stale-lock reclaimers cannot both hold or
    clobber a new live lock; malformed/live/unknown lock refuses; race-injection
    (parent directory swapped to symlink/outside, target appears, target drift
    mid-operation, compensation race, symlink ancestor escape) fails closed
    with no outside writes/unmanaged overwrite; create-link no-clobber and
    replace/rollback revalidation checked; temp projects/isolated HOME, actual
    filesystem/journal/lock/receipt assertions, no real user project mutation.
  - Document cooperative lock protocol/path/schema, liveness/stale recovery
    rules, lock-busy/refusal behavior, supported POSIX/macOS/Linux filesystem
    limits (no NFS/network/cross-user/distributed lock or sandbox claim),
    revalidation/no-clobber behavior and residual same-user hostile-race
    limitations. Update `docs/analysis/profiles/activation-recovery.md` runbook
    and Mermaid state/sequence diagrams with lock acquisition/refusal/stale
    reclaim/race failure; update README/CLI/getting-started/capabilities/
    service-blueprint claims truthfully. `docs/evals/activation-concurrency.md`
    records exact model-free commands/results, subprocess/race cases, actual
    pre/post state, supported platform coverage and measured lock overhead/
    wait/refusal cost with honest single-host sample limits. No new eval page
    rewrites historical evidence.

## Non-Goals

- No new runtime/dev dependency (no lockfile libraries), database/daemon/
  service/remote/network lock, cross-user/host/NFS/distributed lock,
  filesystem-level mandatory locking or sandbox/seccomp/PKI/signing claim; no
  defense against a malicious same-user process that ignores the cooperative
  protocol or races outside it (document residual limits).
- No Windows mandatory support claim; POSIX macOS/Linux behavior tested or
  explicit unsupported/documented limitation; no unbounded platform matrix.
- No locks for `activation plan`/`doctor` read-only queries, no global/personal
  root lock/mutation, no new CLI command (reuse existing apply/rollback/doctor
  behavior), no automatic retries on ambiguous lock/race state, no arbitrary
  recursive delete/cleanup, no unrelated/unmanaged overwrite.
- No durable protocol redesign beyond SPEC-0182 (only concurrency/race
  hardening and minimal lock state), no dependency adoption/schema migration/
  policy/CI/contract change, no activation decomposition (TASK-202 unadopted),
  no paid/model/network draw, no tag.

## Acceptance Criteria

1. Pure helpers in `src/capabilities/profiles/activation.ts` validate lock
   metadata/version/token and classify free/live/stale/malformed/incompatible/
   unsafe states deterministically without effects; unknown liveness or errors
   fail closed as held/refuse. Pure path-chain/target revalidation classifies
   match vs parent-swapped/escape/target-appeared/drift/unexpected/unreadable
   and returns deterministic refusal/mismatch facts.
2. Adapter takes an exclusive project-local lock for apply/rollback (atomic
   exclusive creation, owner metadata, release only own lock in `finally`),
   refuses a live/unreadable/malformed lock with exit 1 and zero writes, and
   safely reclaims verified-stale locks without breaking a live owner or
   clobbering a concurrent reclaimer; lock diagnostics/next steps and wrapper
   parity are tested.
3. Mutations/compensation revalidate the exact ancestor chain/path/target
   immediately before acting; parent swaps/symlink escape, target appearance,
   drift mid-operation and compensation races fail closed with no outside/
   unmanaged/conflict writes, no recursive removal and explicit expected/
   observed/recovery-required details; no-clobber create semantics and
   documented replace/rename residual limits are covered.
4. Model-free real-subprocess and fault/race tests pass with actual filesystem/
   journal/lock/receipt assertions and temp projects/isolated HOME (one of two
   concurrent processes refuses; killed holder leaves reclaimable stale lock;
   concurrent stale reclaimers safe; normal apply/rollback/no-op/refused/drift/
   recovery/doctor/plan/CLI 0/1/2 behavior preserved); docs/runbook/diagrams/
   capability transparency/README/CLI/evidence record protocol, utility
   platform limits, residual same-user race limits and measured overhead.
5. Only the 16 declared files change; listed tests, full lib tests,
   `tsc --noEmit`, `boundaries`, `check-catalog`, `check-evidence` and
   `spec-check` pass.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST add minimal cooperative per-project
  exclusive locking for activation apply/rollback using atomic exclusive
  creation, versioned owner metadata/token and no shell/new dependencies,
  refusing a live/unreadable/malformed lock with exit 1 and zero writes and
  releasing only the invocation's own lock; `activation plan`/read-only doctor
  must not take the lock or mutate state. It MUST make stale-lock recovery safe
  for live writers: verify owner liveness/token, never break a live owner's
  lock, reclaim only provably stale locks with atomic claim/recheck/restore (or
  fail closed), handle malformed/unknown-version/permission states by refusal,
  and test two real subprocesses, killed/interrupted holder and concurrent
  stale reclaimers. It MUST revalidate the full path chain/realpath containment
  and exact target state immediately before every mutation, state write and
  compensation step; fail closed on parent swapped/symlink ancestor escape,
  target appearing/changed/drift, unexpected/unmanaged entries or unsupported
  semantics; use no-clobber/exclusive creation for create-link where supported,
  evaluate and document replace/rename residual semantics, never do arbitrary
  recursive removal, and never claim sandbox protection from a hostile same-user
  process. It MUST add deterministic model-free pure, subprocess and
  race-injection tests asserting actual filesystem/journal/lock/receipt state
  in temp projects/isolated HOME while preserving normal apply/rollback/no-op/
  refused/drift/recovery/exit 0/1/2/doctor/plan/direct-vs-wrapper parity. It
  MUST document lock path/schema/stale rules/refusal/race and platform
  limitations, update the runbook/state and sequence diagrams/README/CLI/
  getting-started/capabilities/service-blueprint truthfully, and record exact
  model-free commands/results/measured lock overhead/limits in
  `docs/evals/activation-concurrency.md`. It MUST NOT add dependencies/
  lockfile changes, database/daemon/network/global/cross-user/distributed
  locks, new CLI commands, automatic retries on ambiguous state, schema
  migration, policy/CI/contract changes, activation decomposition, sandbox/PKI
  claims, paid/model/network draw or tag. It SHOULD keep pure lock/
  revalidation decision helpers effect-free in
  `src/capabilities/profiles/activation.ts`, reuse existing observation/
  recovery/journal helpers, keep the protocol minimal/bounded and measure
  overhead honestly.
- Entities: cooperative per-project lock `.peritia/activation/lock` (or
  declared equivalent), owner metadata (kind/schema version, pid/owner token/
  nonce, created/seen timestamps), live vs stale vs malformed/incompatible/
  unsafe lock state, atomic exclusive create/claim/rename/recheck, stale
  reclaim, lock-busy refusal exit 1, cooperative vs hostile same-user process
  residual limit, path-chain revalidation (lstat ancestors/realpath containment
  inside project native host roots), target state expected/observed (absent/
  symlink/file/directory/other/unreadable), no-clobber symlink create vs
  rename replace semantics, race injection (parent swapped, target appears,
  drift mid-operation, ancestor escape, compensation race), recovery-required/
  refusal facts, platform support (POSIX macOS/Linux; no NFS/cross-user
  guarantee), state/sequence diagrams, lock overhead measurement.
- Approach: Read SPEC-0182 journal/recovery implementation, activation.ts/
  activation-io/tests, threat model and runbook; write red pure/subprocess/
  race tests; implement pure lock/path revalidation helpers; integrate lock/
  stale handling/revalidation into adapter and thin CLI help; update docs/
  runbook/diagrams/evidence; run gates/spec-check; commit locally.
- Structure: `src/capabilities/profiles/activation.ts`,
  `scripts/lib/activation-io.mjs`, `scripts/activation-apply.mjs`,
  `scripts/activation-rollback.mjs`, `scripts/lib/activation.test.mjs`,
  `scripts/lib/cli.test.mjs`, `bin/peritia.mjs`, `README.md`, `docs/cli.md`,
  `docs/analysis/profiles/activation.md`,
  `docs/analysis/profiles/activation-recovery.md`,
  `docs/guides/getting-started.md`, `docs/capabilities.md`,
  `docs/product/service-blueprint.md`, `docs/evals/activation-concurrency.md`,
  this spec. No changes to resolver/model/plan semantics, project-doctor/
  first-run, package/lockfile/dependencies, check-catalog/policy/CI, contracts/
  fixtures/history, or SPEC-0179/0182 evidence files.
- Operations: Step 1 test red for pure lock/revalidation classification,
  subprocess contention/stale reclaim/race injection and CLI parity. Step 2
  implement pure lock/path helpers in activation.ts. Step 3 wire exclusive
  lock/stale safety/revalidation/no-clobber into activation-io & thin CLIs,
  keeping normal behavior; run tests. Step 4 update docs/runbook/diagrams/
  evidence/spec Results/status implemented; run listed tests and gates plus
  spec-check `--base HEAD~1`; confirm 16 declared files; commit locally.
- Norms: Pure domain vs explicit effects; strict TS for shared helpers;
  cooperative model with honest hostile same-user limits; deterministic
  model-free evidence; no sandbox/PKI overclaim; accepted glossary terms;
  Conventional Commit locally, no push.
- Safeguards: Never overwrite/delete unrelated/unmanaged/unexpected entries,
  follow symlinked state/host roots outside project, escape project native
  roots, delete recursively or touch global/personal roots; never break a live
  lock or claim stale when liveness unknown; never claim verified recovery
  without observation; no deps/database/daemon/new command/schema migration/
  policy/CI/paid draw/tag; temp projects/isolated HOME only; restore fixtures
  and keep worktree clean.
- Tests: pure lock metadata/version/token/live-stale-unknown/unsafe states;
  pure path/target revalidation and race classifications, no-clobber decisions;
  two real subprocess apply/rollback contention (one exit 1 zero writes, one
  succeeds); killed/interrupted holder stale reclaim; concurrent stale
  reclaimer safety/live owner preserved; malformed/unknown/permission lock
  refusal; parent swap/symlink escape, target appears, drift mid-operation,
  compensation race, unmanaged preserved, no outside writes/recursive delete;
  normal apply/rollback/no-op/refused/drift/recovery/doctor/plan/CLI direct-vs-
  wrapper exit 0/1/2; docs/runbook/diagrams/evidence/gates.

## Results

Implemented the bounded V2.24.0 `SPEC-0183` slice with exactly the 16 declared
files changed and no dependency/lockfile/policy/CI/new-command/schema-migration
change:

Review correction notes: after reviewer rejection of the first implementation
commit, all code/test/evidence findings were fixed in this worktree on the same
16 declared files: (1 high) acquire/stale-reclaim transitions are serialized by
an exclusive transition guard so a third acquirer cannot create a lock while a
stale-reclaim claim/restore moves a newer live lock, with deterministic
third-acquisition-window/stale-guard tests and no guard/claim leftovers;
(2 medium) partial lock-create cleanup removes only owner metadata whose parsed
token matches this invocation's generated token and only an empty lock
directory; (3 low) restore is no-clobber (exclusive mkdir + exclusive owner
write; any existing lock path including an empty directory is refusal and the
claimed lock is preserved); (4 low) concurrent first-touch state-directory
`EEXIST` creation races re-observe/retry cleanly as `lock-busy` instead of
misleading `state-path-unsafe`, covered by hook and two-process tests;
(5 low) lock release revalidates the ancestor chain before unlink/rmdir;
(6 low) `npx tsc --noEmit` evidence corrected to its actual exit-0/empty-output
result on TypeScript 7.0.2. The out-of-scope threat-model note remains untouched
in the 16-file scope.

- **Pure helpers (`src/capabilities/profiles/activation.ts`)**: strict
  effect-free/deterministic lock owner metadata build/parse (`kind:
  "activation-lock"`, schema `1.0.0`, pid/token/nonce/timestamps/host/canonical
  digest), lock observation classification (free/live/stale-candidate/
  malformed/incompatible/unsafe/unreadable; unknown liveness/host/`EPERM`
  fail closed as held/refuse; `mayBreakLiveLock: false`), stale claim
  verification (matching dead token reclaimed; differing/live/unknown/malformed
  restored/refused), path-chain classification (match/parent-missing/
  parent-swapped/symlink-ancestor-escape/outside-project/parent-not-directory/
  unreadable), target revalidation (match/target-appeared/target-changed/drift/
  unmanaged/conflicting-kind/unsupported/unreadable with expected/observed/
  affected targets/next steps) and create semantics (exclusive symlink
  no-clobber vs atomic-rename residual TOCTOU vs unsupported refusal).
- **Adapter/CLIs (`scripts/lib/activation-io.mjs`, `scripts/activation-apply.mjs`,
  `scripts/activation-rollback.mjs`, `bin/peritia.mjs`)**: cooperative
  exclusive project lock `.peritia/activation/lock/owner.json` serialized by an
  ephemeral exclusive transition guard `.peritia/activation/lock.guard`
  (atomic symlink metadata; live guard refuses `lock-busy`, stale guard
  reclaimed/restored no-clobber), atomic exclusive `mkdir` create, owner
  metadata/token with token-checked partial cleanup, live/unknown/malformed/
  unknown-version/permission/unsafe refusal exit 1 zero writes, atomic rename
  claim/recheck/no-clobber restore stale reclaim (never breaking a live owner or
  clobbering a concurrent reclaimer/third acquirer, own token released in
  `finally` with ancestor-chain revalidation), full
  ancestor-chain/target revalidation immediately before every mutation/unlink/
  rename/state write/compensation, exclusive no-clobber create-link,
  revalidated replace/restore rename, fail-closed race refusals without
  outside/unmanaged overwrite or recursive deletion; `activation plan` and
  read-only doctor never take the lock; thin script/wrapper help truthfully
  documents lock/stale/revalidation/POSIX same-user limits with direct-vs-wrapper
  parity preserved.
- **Tests (`scripts/lib/activation.test.mjs`, `scripts/lib/cli.test.mjs`)**:
  deterministic pure lock/revalidation/no-clobber cases, real-subprocess
  contention (second apply/rollback exit 1 `lock-busy` zero writes, holder
  completes), killed-holder stale reclaim with normal refusal/recovery,
  concurrent stale reclaimers (exactly one live owner, no clobber), live/
  malformed/unknown-version/unsafe/permission lock refusal, parent-swap/symlink
  escape/target appearance/no-clobber/drift/compensation race injections with
  actual filesystem/journal/lock/receipt assertions and temp projects/isolated
  HOME, and CLI/wrapper parity + lock-free read-only plan/doctor.
- **Docs/evidence**: updated `README.md`, `docs/cli.md`,
  `docs/analysis/profiles/activation.md`,
  `docs/analysis/profiles/activation-recovery.md` (runbook + Mermaid state/
  sequence diagrams with lock acquire/refusal/stale reclaim/race failure),
  `docs/guides/getting-started.md`, `docs/capabilities.md`,
  `docs/product/service-blueprint.md`; created
  `docs/evals/activation-concurrency.md` with exact model-free commands/results,
  subprocess/race cases, actual state assertions, platform coverage and
  measured lock overhead (acquire+release mean 5.938 ms / refusal mean
  0.295 ms / full CLI apply mean 169.0 ms, rollback mean 140.8 ms on the
  single host sample), with honest single-host/POSIX/same-user TOCTOU residual
  limits and no sandbox/PKI/NFS/cross-user/distributed/global lock claim.
- **Observed gates (worktree, Node v24.22.3, macOS arm64)**: `node --test
  scripts/lib/activation.test.mjs` 48/48 pass; `node --test
  scripts/lib/cli.test.mjs` 27/27 pass; `npx tsc --noEmit` exit 0 with empty
  output (0 bytes); `npm run --silent boundaries` no violations (123 modules,
  366 deps); `node --test scripts/lib/*.test.mjs` 509/509 pass;
  `node scripts/check-catalog.mjs`
  ok (13 checks, 4 profiles, 7 intentional differences, 0 errors/warnings);
  `node scripts/check-evidence.mjs` 6 documents, 0 errors/warnings;
  `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0183-activation-exclusive-lock-and-race-hardening.md --base HEAD~1`
  contract holds with only the 16 declared files changed. No paid/model/network
  draw, no push/tag, no dependency/schema migration, no new CLI command.

Residual limits recorded honestly: cooperative POSIX macOS/Linux local project-
filesystem lock/revalidation only (no NFS/network/distributed/cross-user/global
lock or sandbox/PKI claim); a hostile same-user process ignoring the protocol or
racing the final unconditional rename/unlink instant after revalidation remains
a documented TOCTOU limit; power-loss durability remains unclaimed on
unsupported filesystems/platforms.
