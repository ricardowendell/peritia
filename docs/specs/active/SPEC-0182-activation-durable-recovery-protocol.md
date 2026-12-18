---
id: SPEC-0182
title: Durable activation transaction/recovery protocol, recovery status and runbook
status: implemented
priority: high
milestone: V2.24.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-208
profile: feature
created_at: 2026-12-18
updated_at: 2026-12-18
source_docs:
  - backlog/tasks/task-208 - activation-durable-transaction-recovery-protocol-recovery-status-runbook-and-fidelity-fixes.md
  - https://github.com/ricardowendell/peritia/issues/109
  - https://github.com/ricardowendell/peritia/issues/111
  - https://github.com/ricardowendell/peritia/issues/106
  - docs/architecture.md
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - docs/glossary.md
  - docs/analysis/profiles/activation.md
  - docs/analysis/profiles/activation-recovery.md
  - docs/cli.md
  - docs/evals/activation-recovery.md
  - docs/specs/active/SPEC-0179-activation-recovery-integrity.md
  - docs/security/threat-model.md
depends_on:
  - SPEC-0181-security-baseline-threat-model-and-workflow-hardening
blocks:
  - SPEC-0183-activation-exclusive-lock-and-race-hardening
files:
  - src/capabilities/profiles/activation.ts
  - scripts/lib/activation-io.mjs
  - scripts/activation-apply.mjs
  - scripts/activation-rollback.mjs
  - scripts/project-doctor.mjs
  - src/capabilities/profiles/first-run.ts
  - scripts/lib/activation.test.mjs
  - scripts/lib/cli.test.mjs
  - scripts/lib/first-run.test.mjs
  - bin/peritia.mjs
  - README.md
  - docs/cli.md
  - docs/analysis/profiles/activation.md
  - docs/analysis/profiles/activation-recovery.md
  - docs/guides/getting-started.md
  - docs/capabilities.md
  - docs/product/service-blueprint.md
  - docs/evals/activation-recovery-protocol.md
  - docs/specs/active/SPEC-0182-activation-durable-recovery-protocol.md
tests:
  - node --test scripts/lib/activation.test.mjs
  - node --test scripts/lib/cli.test.mjs
  - node --test scripts/lib/first-run.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node --test scripts/lib/*.test.mjs
  - node scripts/check-evidence.mjs
  - node scripts/check-catalog.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0182-activation-durable-recovery-protocol.md
---

# SPEC-0182: Durable activation transaction/recovery protocol, recovery status and runbook

> **V2.24.0 #109 P0/M5 PROD1 slices C + E (first bounded implementation after
> SPEC-0179 A–B), plus V2.23.0 reviewer fidelity fixes.** Adds a bounded durable
> transaction/intent journal before mutation, fsync/atomic-rename decision and
> observed reconciliation on the existing activation CLI, read-only recovery
> status in `peritia doctor`, manual inspect-first runbook and state/sequence
> diagrams. No locks/concurrency serialization (SPEC-0183), global mutation,
> new dependency, schema migration, policy/CI change or tag.

## Purpose

SPEC-0179 made failure reporting observation-based for the attempted
transaction, but a terminated process or partial state can still leave no
durable intent beyond backup/receipt content. #109 slice C requires a bounded
persistent transaction/recovery protocol with durable preimage, explicit
intent/progress or equivalent reconciliation, observation before recovery, and
a clear decision about fsync/atomic-rename guarantees vs process-crash/power-
loss durability. Slice E requires exposing recovery status read-only (existing
doctor/activation CLI), a safe manual recovery runbook, state/sequence
diagrams and truthful docs/evidence. V2.23.0 review notes also identify small
recovery-observation/test fidelity gaps to fold into this slice because the
same files/tests are in scope.

## User Outcome

If `peritia activation apply` or `rollback` is interrupted after the backup,
between mutations or before the receipt, the next invocation of the existing
CLI cannot misreport success: `apply` refuses with recovery-required instead of
overwriting state, `rollback` observes actual target/journal/backup state and
safely reconciles only matching transaction targets (or reports explicit
recovery-required with affected state/next steps), and repeated recovery is
idempotent. `peritia doctor` shows read-only activation transaction/recovery
status for the project without writing or mutating anything. A maintainer has
documented fsync/process-crash vs power-loss guarantees, legacy state handling,
platform limits, manual inspect-first steps, broken-link/ownership notes and
state/sequence diagrams; prior v1 receipts/backups still work and no unmanaged/
unexpected entry is overwritten. Recovery observation also covers the failed
mutation target, deduplicates compensation errors, restricts recovery fields to
failed receipts and closes the CLI/unexpected-entry test gaps.

## Scope

- **F0 — pure durable journal, recovery and receipt model
  (`src/capabilities/profiles/activation.ts`).**
  - Strict TypeScript, effect-free pure helpers/types (no fs/process/clock/
    random/network/model; caller supplies observations/timestamps) for a
    bounded transaction intent/journal record persisted at
    `.peritia/activation/journal.json` (schema/versioned kind distinct from v1
    receipt/backup): plan digest, transaction/attempt identity or deterministic
    timestamp/digest, phase/status, ordered intended operations with targets,
    action and expected preimage/postimage/symlink targets, and digest over
    record content. Keep journal bounded to the latest in-flight/recoverable
    transaction; no unbounded history or database.
  - Pure validation/parsing of journal, legacy receipt/backup and compatibility:
    existing v1 receipts/backups without journal/recovery fields parse
    unchanged (`schema_version: 1.0.0`); additive optional recovery is accepted
    only on failed receipts (reject on applied/rolled_back as malformed);
    unknown/incompatible future journal/receipt/backup version/kind fails
    closed with an explicit version-incompatible diagnostic without modifying
    or deleting state.
  - Pure reconciliation/observation classification: given journal intent,
    backup preimage and observed per-target state, determine which operations
    are already at preimage, at intended applied postimage, absent or an
    unexpected/conflicting/unreadable state; produce deterministic recovery
    decisions (continue/restore matching targets, already recovered/no-op, or
    explicit `recovery-required` with expected/observed kind/target, affected
    targets, original/read errors and next steps). Never derive verified state
    from attempted writes; every transaction target, including the operation
    whose mutation failed, is observed/classified or the claim is explicitly
    qualified to what was observed. Deduplicate error messages (no same
    compensation error added twice).

- **F1 — durable write/recovery adapter, existing CLI reconciliation and
  doctor status (`scripts/lib/activation-io.mjs`,
  `scripts/activation-apply.mjs`, `scripts/activation-rollback.mjs`,
  `scripts/project-doctor.mjs`, `src/capabilities/profiles/first-run.ts`,
  `bin/peritia.mjs`).**
  - Durable pre-mutation ordering: write/prepare preimage backup and journal
    (temp + fsync file + atomic rename + fsync parent directory where
    supported, or an explicitly documented equivalent that fails closed before
    any mutation if the durable preimage/journal cannot be established); record
    progress so process termination after backup, between mutations or before
    the receipt is detectable by observed state/journal. Explicitly decide and
    document fsync vs atomic-rename guarantees and distinguish process
    termination from power-loss durability and unsupported filesystems; do not
    claim power-loss safety where not actually implemented/verified.
  - Preserve prior rollback ownership: when applying over an existing applied
    receipt/backup, keep or journal the previous state needed so a failed new
    apply can restore the pre-apply managed state and preserve/restore the
    prior receipt/backup (or report explicit recovery-required preserving the
    old data) instead of silently losing the previous rollback target.
  - Recovery integration without a new command (unless later proven
    necessary): `runActivationApply` detects an incomplete/interrupted
    transaction journal and refuses (exit 1, no new mutation, explicit
    recovery-required/next-step diagnostic; no automatic retry on ambiguous
    state); `runActivationRollback` uses journal+backup+observed state to
    reconcile/complete an interrupted transaction or reports recovery-required
    if any target/state is ambiguous or unexpectedly changed. Repeated
    rollback/recovery is an idempotent no-op after verified restoration; a
    clean failed apply still behaves per SPEC-0179. Preserve existing normal
    apply/rollback/no-op/refused/drift/CLI exit 0/1/2 and `activation plan`
    parity; update thin CLI usage/help text truthfully (durable protocol and
    limits, no locks yet).
  - Read-only recovery status: extend existing `peritia doctor`/pure
    first-run doctor projection (`scripts/project-doctor.mjs` +
    `src/capabilities/profiles/first-run.ts`) with additive JSON fields and
    readable output summarizing activation state (active/applied/rolled_back/
    failed/recovery-required/journal incomplete/verified recovery), affected
    targets and next steps where relevant, without writing, recovering,
    following unsafe symlinks or claiming readiness authority. Preserve
    existing doctor fields/exit semantics for normal cases; broken/malformed
    activation state is an explicit finding/next step, not a crash.
  - Fold V2.23.0 fidelity fixes in these files/tests: observe/classify every
    transaction target including the failed mutation target; deduplicate
    compensation error text; reject recovery fields on non-failed receipts;
    add direct+CLI exit-1 regression test for a post-mutation compensation
    failure and adapter integration tests where a touched target is replaced
    by an unexpected file/directory/conflicting symlink before compensation
    (left untouched, reported as mismatch/recovery-required).

- **F2 — docs, runbook, diagrams and model-free evidence (`README.md`,
  `docs/cli.md`, `docs/analysis/profiles/activation.md`,
  `docs/analysis/profiles/activation-recovery.md`,
  `docs/guides/getting-started.md`, `docs/capabilities.md`,
  `docs/product/service-blueprint.md`,
  `docs/evals/activation-recovery-protocol.md`).**
  - Document `.peritia/activation/journal.json` (or chosen declared path)
    schema/version/lifecycle, ordering/durability decision, legacy/broken/
    incompatible state refusal, recovery via existing CLI and doctor status.
  - `docs/analysis/profiles/activation-recovery.md`: safe inspect-first manual
    runbook (confirm project root/ownership/state files, inspect backup/
    receipt/journal and actual links, never edit state blindly, use rollback/
    doctor next steps, broken checkout links, upgrade/rollback behavior,
    latest-transaction-only limit, refusal behavior), plus native Mermaid
    state and sequence diagrams for apply/rollback/interruption/recovery and
    platform/threat limits. Reference SPEC-0181 threat model; no sandbox/PKI/
    same-user-hostile-process claims.
  - Update README/getting-started/CLI/capabilities/service-blueprint claims
    truthfully (durable bounded protocol and doctor status now available; no
    locks/concurrency yet, no power-loss claim beyond implemented fsync
    semantics, no new command unless justified).
  - `docs/evals/activation-recovery-protocol.md` records exact model-free
    commands/results/limits: durable ordering, actual child-process
    termination after backup/between mutations/before receipt, repeated
    recovery, prior-applied-then-failed-apply, corruption/version mismatch,
    permission/ENOSPC/EACCES/read-only/receipt-write failure, doctor status,
    fidelity regressions and measured overhead; temp projects/isolated HOME
    only. Prior `docs/evals/activation-recovery.md` remains historical; no
    rewrite.

## Non-Goals

- No cooperative/exclusive project lock, stale-lock recovery, concurrent
  writer serialization or TOCTOU race hardening (SPEC-0183); no threads,
  daemon, lock service or background recovery process.
- No new CLI command unless an existing activation CLI/doctor path cannot
  satisfy recovery status (default: no new command/flag), no automatic retry
  on ambiguous state, no destructive cleanup of unrelated/unmanaged/unknown
  entries, no arbitrary recursive removal, no state migration mutation of
  older receipts/backups.
- No durable history store/database/remote sync/transaction framework, no new
  dependency/runtime/bundling, no global/personal root mutation, no installer/
  registry/tarball/npm/#70, no paid/model/network draw, no policy/CI/contract
  change, no activation decomposition/refactor (TASK-202 unadopted), no tag,
  no sandbox/PKI/power-loss guarantee beyond actually implemented fsync
  behavior.
- No source/schema rewrite of frozen fixtures or historical evidence.

## Acceptance Criteria

1. Pure journal/version/reconciliation model in
   `src/capabilities/profiles/activation.ts` is strict/effect-free and
   deterministic: versioned intent/journal schema with operation expectations
   and digest; v1 receipts/backups remain readable; optional recovery record
   accepted only on failed receipts; unknown/incompatible future versions fail
   closed without destroying state; reconciliation classifies preimage/
   postimage/absent/unexpected/unreadable observations and produces verified
   recovery/no-op vs explicit `recovery-required` details.
2. Adapter writes durable preimage+journal before mutation (explicit fsync/
   atomic-rename decision implemented and documented; process crash vs
   power-loss/platform limits honest), preserves prior rollback ownership
   across a failed new apply, detects interrupted transactions on next apply
   (refuses without new mutation) and reconciles safely on existing rollback
   (idempotent repeated recovery, no false success, no unmanaged/unexpected
   overwrite, legacy/normal apply/rollback/no-op/refused/drift/CLI/plan
   behavior preserved).
3. Existing `peritia doctor` exposes read-only activation recovery/target
   status additively (text+JSON) without writes/recovery execution and reports
   broken/malformed/incomplete state explicitly; existing doctor behavior and
   CLI wrapper parity preserved.
4. Fidelity regressions closed: every transaction target including a failed
   mutation target is observed/classified (or claims qualified); compensation
   error text is not duplicated; recovery records on non-failed receipts fail;
   direct+CLI post-mutation compensation failure exits 1; unexpected file/
   directory/conflicting symlink at touched targets is left untouched and
   reported as mismatch/recovery-required in adapter integration tests.
5. Runbook/diagrams/docs/capabilities/service-blueprint/README truthfully
   describe durable protocol, recovery status and limits;
   `docs/evals/activation-recovery-protocol.md` records exact model-free
   commands/results/limits including real process-termination cases. Only the
   19 declared files change; listed tests, full lib tests, `tsc --noEmit`,
   `boundaries`, `check-catalog`, `check-evidence` and `spec-check` pass.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST implement a bounded durable
  transaction/intent journal at `.peritia/activation/journal.json` in strict
  effect-free pure helpers in `src/capabilities/profiles/activation.ts`,
  carrying versioned plan/operation expectations and digest, written with the
  durable preimage before any mutation via explicit fsync/atomic-rename
  ordering and failing closed without mutation if durability cannot be
  established; it MUST document process-termination vs power-loss/platform
  limits honestly and not claim unverified power-loss durability.
  It MUST preserve prior rollback ownership across a failed new apply and
  never silently lose backup/receipt state. It MUST integrate recovery into
  the existing activation CLI without a new command by default: apply detects
  and refuses an incomplete/interrupted transaction without new mutation or
  automatic retry, rollback observes journal/backup/target state and safely
  reconciles matching targets or reports explicit `recovery-required` with
  expected/observed state, affected targets, errors and next steps; repeated
  recovery is idempotent. It MUST expose additive read-only activation
  recovery/target status in existing `peritia doctor`/first-run projection
  without writing, recovering or following unsafe symlinks. It MUST preserve
  v1 receipt/backup compatibility, accept optional recovery only on failed
  receipts, fail closed on unknown/incompatible future versions without
  destroying state, and preserve normal apply/rollback/no-op/refused/drift/
  exit 0/1/2 and `activation plan`/CLI wrapper parity. It MUST add deterministic
  fault-injection/termination tests for interruption after backup/between
  mutations/before receipt, repeated recovery, prior-applied-then-failed-apply,
  corrupt/missing/permission/ENOSPC/EACCES/read-only/receipt-write failure and
  doctor status using temp projects/isolated HOME and asserting actual
  filesystem/journal/receipt state. It MUST fold SPEC-0179/V2.23 fidelity fixes:
  observe/classify every transaction target including the failed-mutation
  target (or qualify claims), deduplicate compensation errors, reject recovery
  fields on non-failed receipts, add CLI exit-1 post-mutation compensation test
  and adapter unexpected file/dir/conflicting-symlink untouched-mismatch tests.
  It MUST document protocol/runbook/diagrams and update README/CLI/capabilities/
  service-blueprint/getting-started/evidence with exact model-free commands/
  results/limits and accepted glossary terms. It MUST NOT add locks/
  concurrency/stale-lock/race hardening (SPEC-0183), new dependencies/schema
  migration/global mutation/shell/model/network/paid draw/policy/CI/contract
  change, activation decomposition or tag. It SHOULD keep journal bounded to
  the latest transaction, reuse existing backup/receipt/observation/recovery
  helpers, deterministically render `--created-at`/state digests and measure
  protocol overhead.
- Entities: Activation, Capability profile v1, Approval/plan digest, Change
  plan, Preimage/backup, Apply receipt schema `1.0.0`, transaction journal
  `.peritia/activation/journal.json` (kind/schema version/phase/operations/
  expected preimage-postimage/digest), durable write (temp/fsync/rename/parent
  fsync or documented equivalent), process termination vs power-loss
  durability, reconciliation, recovery-required vs verified recovery/no-op,
  prior rollback ownership, legacy v1 reader/version-incompatible refusal,
  read-only doctor activation status, broken checkout links/state file
  ownership/latest-transaction-only limit, inspect-first runbook/state and
  sequence diagrams, monitorable overhead.
- Approach: Read SPEC-0179 implementation, activation.ts/activation-io/tests,
  first-run doctor, threat model; write red tests for journal purity/versioning,
  interruption/termination, reconciliation, doctor status and fidelity items;
  implement pure journal/reconciliation then durable adapter and CLI/doctor
  integration; write runbook/diagrams/docs/evidence; run gates/spec-check;
  commit locally.
- Structure: `src/capabilities/profiles/activation.ts`,
  `scripts/lib/activation-io.mjs`, `scripts/activation-apply.mjs`,
  `scripts/activation-rollback.mjs`, `scripts/project-doctor.mjs`,
  `src/capabilities/profiles/first-run.ts`, `scripts/lib/activation.test.mjs`,
  `scripts/lib/cli.test.mjs`, `scripts/lib/first-run.test.mjs`,
  `bin/peritia.mjs`, `README.md`, `docs/cli.md`,
  `docs/analysis/profiles/activation.md`,
  `docs/analysis/profiles/activation-recovery.md`,
  `docs/guides/getting-started.md`, `docs/capabilities.md`,
  `docs/product/service-blueprint.md`,
  `docs/evals/activation-recovery-protocol.md`, this spec. No changes to
  resolver/model semantics, capability-profile plan script, package/lockfile,
  check-catalog/policy/CI, contracts/fixtures/history or SPEC-0179 evidence.
- Operations: Step 1 test red for pure journal/version/reconciliation,
  durable ordering/interruption recovery, doctor projection and fidelity
  gaps. Step 2 implement pure types/helpers in activation.ts. Step 3 wire
  durable backup/journal/reconciliation in activation-io + thin CLIs and
  existing doctor projection; verify normal-path parity. Step 4 write runbook/
  diagrams/docs/evidence, update spec Results/status implemented, run tests and
  gates + spec-check `--base HEAD~1`, confirm 19 declared files, commit locally.
- Norms: Pure domain vs explicit effects (`docs/architecture.md`); strict
  TypeScript for shared domain logic; honest crash/durability limits; no
  sandbox/PKI claims; accepted glossary terms; deterministic model-free
  evidence; Conventional Commit locally, no push.
- Safeguards: Never touch global/personal roots, `.agents`, unmanaged/
  unexpected entries or unrelated state; never follow symlinked state/host
  roots outside project; never claim verified restoration/recovery without
  observation; never overwrite prior rollback ownership silently; no locks/
  concurrency implementation, deps, schema migration, policy/CI/paid draw/tag;
  temp projects/isolated HOME only; restore fixtures and keep worktree clean.
- Tests: pure journal schema/version/digest/reconciliation/legacy compatibility;
  durable pre-mutation ordering and fsync/rename behavior (mockable/observable
  fault seams); real/controlled process termination after backup/between
  mutations/before receipt; recovery via rollback and refusal via apply;
  repeated recovery/no-op; prior-applied+failed-new-apply; corrupt/missing/
  version mismatch/permission/ENOSPC/EACCES/read-only/receipt-write failures;
  doctor text/JSON additive read-only status; fidelity tests (failed-target
  observation, dedupe errors, recovery-only-on-failed, CLI exit 1, unexpected
  entry guard); normal CLI/wrapper/plan parity; docs/evidence/gates.

## Results

Implemented in the bounded `V2.24.0` slice with only the 19 declared files
changed:

- **Pure model** (`src/capabilities/profiles/activation.ts`): deterministic
  effect-free bounded journal schema `1.0.0` (`kind: "activation-journal"`),
  builder/phase helper, strict parser with explicit version/kind-incompatible
  and malformed diagnostics, `assessActivationJournal`, target observation
  classification and `reconcileActivationJournal` (preimage/applied-postimage/
  unexpected/unreadable, no-op/restore/recovery-required, affected targets,
  deduplicated errors, next steps), additive doctor summary
  `summarizeActivationState`, v1 receipt/backup compatibility and rejection of
  recovery fields on non-failed receipts.
- **Adapter and existing CLI** (`scripts/lib/activation-io.mjs`,
  `scripts/activation-apply.mjs`, `scripts/activation-rollback.mjs`): durable
  ordering journal→backup→journal progress→mutations→receipt→journal finalize
  using same-directory exclusive temp + file fsync + atomic rename +
  parent-directory fsync where supported, fail-closed before mutation if
  durability cannot be established; prior rollback ownership restored on
  verified failed new apply or preserved in `journal.previous` on
  recovery-required; apply refuses incomplete/interrupted journals (exit 1, no
  mutation or automatic retry); rollback observes journal/backup/targets and
  reconciles matching targets (including interrupted rolling-back recovery) or
  refuses `recovery-required` with zero mutations on unexpected/unreadable
  state; repeated recovery idempotent; every transaction target including the
  failed-mutation target observed; compensation errors deduplicated; normal
  apply/rollback/no-op/refused/drift/plan/wrapper parity preserved.
- **Doctor status** (`scripts/project-doctor.mjs`,
  `src/capabilities/profiles/first-run.ts`): additive read-only `activation`
  JSON/text projection reporting inactive/applied/rolled_back/failed/
  verified-recovery/recovery-required/incomplete-journal/broken, active flag,
  journal/receipt/backup digests, target classification, affected targets,
  errors and next steps without writing, recovering or following unsafe
  symlinks; malformed/version-incompatible state is an explicit broken finding.
  Wrapper/help usage (`bin/peritia.mjs`, thin CLIs) documents journal/fsync
  semantics, process-termination vs power-loss/platform limits and no locks.
- **Tests and documentation/evidence**: deterministic red/green coverage in
  `scripts/lib/activation.test.mjs`, `scripts/lib/cli.test.mjs`,
  `scripts/lib/first-run.test.mjs` for pure model, real `SIGKILL` termination
  after backup/between mutations/before receipt/during rollback, repeated
  recovery, prior-applied-then-failed apply, corrupt/missing/malformed/future
  version, ENOSPC/EACCES/read-only/receipt-write failures, unexpected file/
  directory/conflicting symlink untouched mismatches, doctor read-only status
  and wrapper parity; safe inspect-first runbook with Mermaid state+sequence
  diagrams (`docs/analysis/profiles/activation-recovery.md`); truthful updates
  to `README.md`, `docs/cli.md`, `docs/analysis/profiles/activation.md`,
  `docs/guides/getting-started.md`, `docs/capabilities.md`,
  `docs/product/service-blueprint.md`; model-free evidence with measured
  25-run overhead and honest limits in
  `docs/evals/activation-recovery-protocol.md`.

Review corrections (follow-up commits after review REJECT of `13a0aa6` and of
`3e76e7f`): fixed the failed-rollback journal finalization regression (`applied`
on verified compensation, `failed` on recovery-required, with doctor/next-apply
regression tests), eliminated duplicate target-prefixed+raw compensation error
text (single representation; regression assertions), made doctor report
`verified-recovery` instead of `broken` for verified failed receipt recovery
without a pre-mutation backup while keeping genuinely missing backups broken
(regression test), corrected stale no-journal/no-fsync/backup-only documentation
and adapter header claims, removed the unreachable `active` status value from
the type/docs/help while keeping the `active` boolean, and scoped
failed-rollback doctor detection to a failed journal matching the applied
receipt (`planDigest`/`backupDigest`, empty `previous`) while excluding
failed-new-transaction-only targets so prior-applied-then-failed-apply reports
`applied` with normal next-apply observed behavior (regression test). All still
within the same 19 declared files.

Verification results: `node --test scripts/lib/activation.test.mjs` (34 pass),
`node --test scripts/lib/cli.test.mjs` (26 pass), `node --test
scripts/lib/first-run.test.mjs` (15 pass), `npx tsc --noEmit` (no errors),
`npm run --silent boundaries` (123 modules/365 dependencies, no violations),
`node --test scripts/lib/*.test.mjs` (494 pass), `node scripts/check-catalog.mjs`
(0 errors/warnings), `node scripts/check-evidence.mjs` (6 documents, 0 errors/
warnings) and `node scripts/spec-check.mjs --spec
docs/specs/active/SPEC-0182-activation-durable-recovery-protocol.md --base
6e43e8d` / `--base HEAD~1` (exit 0). Diff against base `6e43e8d` still touches
exactly the 19 declared files. No paid/model/network draw or global/personal
root mutation was performed.
