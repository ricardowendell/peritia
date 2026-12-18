---
id: SPEC-0179
title: Activation recovery integrity with verified restoration reporting
status: implemented
priority: high
milestone: V2.23.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-205
profile: feature
created_at: 2026-12-18
updated_at: 2026-12-18
source_docs:
  - backlog/tasks/task-205 - activation-honest-recovery-reporting-and-verified-restoration-for-apply-rollback.md
  - https://github.com/ricardowendell/peritia/issues/109
  - https://github.com/ricardowendell/peritia/issues/89
  - https://github.com/ricardowendell/peritia/issues/69
  - docs/architecture.md
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/glossary.md
  - docs/analysis/profiles/activation.md
  - docs/cli.md
  - docs/evals/activation-apply.md
  - docs/specs/active/SPEC-0176-activation-apply-rollback.md
depends_on: []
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
  - docs/guides/getting-started.md
  - docs/capabilities.md
  - docs/product/service-blueprint.md
  - docs/evals/activation-recovery.md
  - docs/evals/activation-apply.md
  - docs/specs/active/SPEC-0179-activation-recovery-integrity.md
tests:
  - node --test scripts/lib/activation.test.mjs
  - node --test scripts/lib/cli.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node --test scripts/lib/*.test.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0179-activation-recovery-integrity.md
---

# SPEC-0179: Activation recovery integrity with verified restoration reporting

> **V2.23.0 #109 P0/M5 recovery-safety slice (delivery slices A–B).** Fixes the
> confirmed misleading recovery reporting in `scripts/lib/activation-io.mjs`:
> apply failure reports auto-restoration and rollback failure reports
> "was reverted" even when compensation writes/removals failed. Observes actual
> post-compensation state per touched target, distinguishes verified
> restoration from recovery-required/partial outcomes, keeps per-operation
> errors and actionable state, and preserves v1 receipts and normal-path
> behavior. No durable transaction journal, crash/power-loss protocol, locks/
> concurrency serialization, recovery CLI, dependency or policy change.

## Purpose

V2.21.0 delivered explicit project-local activation apply/rollback with
preimage backups, schema `1.0.0` receipts, auto-restore on mid-apply failure
and drift-refusing rollback. Its failure paths still trust attempted
compensation: `autoRestoreApplied` failures are caught into a message that
says the apply failed and was auto-restored, and rollback compensates inside
`try {} catch {}` and always reports `"rollback failed and was reverted"`.
A caller or receipt cannot distinguish verified restoration from a partial
state that still needs recovery. #109 records this confirmed source finding;
this bounded slice makes recovery claims observe-based and truthful without
expanding into durable multi-operation crash consistency.

## User Outcome

After a failed `peritia activation apply` or `peritia activation rollback`, a
developer or agent gets an exact outcome: either every touched target was
observed restored to its expected prior/applied state, or the result clearly
reports `recovery-required`/partial recovery with affected targets, expected
vs observed state, original and compensation errors, and next steps, exiting
nonzero and never claiming success or verified restoration. Existing v1
backup/receipt state remains readable; successful/normal-path apply, no-op,
refused and drift-refusing rollback behavior is unchanged.

## Scope

- **F0 — pure recovery verification and outcome model
  (`src/capabilities/profiles/activation.ts`).** Strict TypeScript, effect-free
  helpers (no filesystem/process/clock/randomness/network/model) reused by the
  adapter and tests:
  - Validate/describe recovery outcome fields additively without breaking
    existing schema `1.0.0` receipt/backup readers: existing receipts/backups
    without recovery fields stay valid; new failed results may carry a
    deterministic optional `recovery` record only when recovery was attempted.
  - Given an attempted operation's expected preimage (absent or symlink
    target) or expected applied postimage (created/restored symlink target)
    and observed per-target state (`absent`, `symlink` with target, `file`,
    `directory`, `other`, or `unreadable` with error), return a deterministic
    classification: `verified` only when every touched target matches expected
    state; otherwise `recovery-required` listing each mismatched target,
    expected vs observed state, and read/compensation error. No restoration
    claim is derived from attempted operations alone.
  - Keep types/exports cohesive and backwards compatible; no new state
    machine, identifier vocabulary or duplicate resolver/model logic.

- **F1 — observed compensation reporting in the activation adapter and CLIs
  (`scripts/lib/activation-io.mjs`, `scripts/activation-apply.mjs`,
  `scripts/activation-rollback.mjs`, `bin/peritia.mjs`).**
  - Apply failure after one or more mutations: attempt compensation only for
    targets touched by this apply (reverse order), preserve the original
    operation error and each compensation error, then observe each touched
    target with lstat/readlink without following symlinks and compare with
    the backup preimage/absent expectation. If verified, report failed +
    verified restoration (exit 1) and write an accurate failure receipt; if
    not verified, report failed + `recovery-required`/partial (exit 1) with
    per-target expected/observed/affected/error facts and actionable next
    steps, and write the failure receipt with the same recovery facts when
    receipt writing succeeds. A failure-receipt write error is reported as an
    additional diagnostic without masking the observed recovery outcome.
  - Rollback failure after a removal/restore attempt (including when the
    failure occurs during compensation): preserve the original error and
    compensation error, then observe each target touched by the attempted
    rollback against the applied postimage it must retain or restore. Never
    update the receipt to `rolled_back`; if verified back at the applied
    postimage, report rollback failed with verified prior-state restoration
    (exit 1) and keep the existing applied receipt; if not verified, report
    `recovery-required`/partial (exit 1) with per-target expected/observed/
    affected/error facts and next steps, never saying "reverted".
  - Compensation and verification must not overwrite, delete or "repair"
    unrelated, unmanaged, unknown or conflicting entries: touch only paths
    created/replaced by the attempted transaction and compensate only when
    the observed entry still matches the state that operation produced; an
    unexpected observed entry is left untouched and reported as a mismatch
    requiring recovery. Do not automatically retry on ambiguous state.
  - Freeze and preserve existing semantics: apply 0 applied/no-op, 1 refused/
    failure, 2 usage/read/parse/invalid timestamp; rollback 0 rolled_back/
    no-op, 1 missing/non-applied/drift/failure, 2 usage/read/parse/malformed;
    normal-path text/JSON fields, `--created-at` determinism, refusal with
    zero writes, drift-refusing rollback with zero removals, unmanaged
    preservation and project-local native-root containment. Add recovery
    fields/diagnostics only to failed outcomes and keep text messages truthful
    (update CLI help, wrapper help and usage text that currently promises
    unconditional auto-restore/revert).
  - No new CLI command or flag; no shell, global/personal root access, model,
    network, dependency or timer.

- **F2 — truthful docs, claims and model-free evidence (`README.md`,
  `docs/cli.md`, `docs/analysis/profiles/activation.md`,
  `docs/guides/getting-started.md`, `docs/capabilities.md`,
  `docs/product/service-blueprint.md`, `docs/evals/activation-recovery.md`,
  `docs/evals/activation-apply.md`).**
  - Update activation protocol/CLI/capability claims to say apply attempts
    restoration and reports verified restoration or `recovery-required` with
    observed state; rollback failure reports verified prior-state retention/
    restoration or `recovery-required`, never unverified reversion. Document
    recovery result fields, per-target expected/observed state, manual
    inspect-first next steps, supported POSIX symlink platform scope and
    explicit limits (no fsync/power-loss durability, no process-crash journal,
    no locking/concurrent-writer protection, same-user hostile races out of
    scope in this slice). Keep accepted glossary terms; introduce no invented
    glossary terms.
  - Record exact model-free commands/results/limits in
    `docs/evals/activation-recovery.md`: fault-injection tests that reproduce
    the compensation-failure defect before the fix and observe actual
    filesystem/receipt state after, normal-path CLI/wrapper parity, v1 legacy
    state compatibility, unmanaged/unknown preservation, receipt-write failure
    and full gates. Update `docs/evals/activation-apply.md` with a short note
    pointing to the recovery evidence where its auto-restore wording needs
    qualification.

## Non-Goals

- No durable transaction journal, progress/intent file, fsync/power-loss
  durability guarantee, process-crash recovery protocol, stale lock handling,
  exclusive locks/lease or concurrent mutation serialization (remain #109
  follow-up slices C–D).
- No new `peritia activation recovery`/doctor command or output schema, no
  automatic retries, no cleanup of unrelated/unmanaged entries, no rollback
  of an already-failed receipt, no state migration or schema version bump.
- No global/personal root mutation, `.agents` links, installer/registry/
  tarball/npm distribution (#71), native adapters (#70), automatic/contextual
  activation, shell invocation, model/network/paid draw, signing/PKI/sandbox
  claim, new runtime/dev dependency, arbitrary file copy, policy/CI/contract/
  frozen-artifact change or tag.

## Acceptance Criteria

1. Deterministic fault-injection tests reproduce the pre-fix defect: a
   rollback where one mutation succeeds, the next fails and a compensating
   write also fails; and an apply where compensation fails for a touched
   target. Tests assert actual filesystem state (links/preimages/unmanaged
   entries), receipt contents and exit codes, not only message text.
2. Pure recovery helpers in `src/capabilities/profiles/activation.ts` are
   strict, effect-free and deterministic; they classify verified vs
   `recovery-required` from expected vs observed per-target state, and tests
   cover matching symlink, absent preimage, mismatched target, file/dir/other
   and unreadable observations.
3. Failed apply/rollback compensation reports the actual observed outcome:
   no result, message or receipt claims restored/reverted/auto-restored when
   any touched target is unverified or unreadable; incomplete recovery exits 1
   with per-target expected/observed state, affected targets, per-operation
   and compensation errors and next steps; receipt-write failure is reported
   without masking the recovery outcome; v1 receipts/backups without recovery
   fields remain readable and unchanged.
4. Normal-path contracts remain green: apply 0/1/2, rollback 0/1/2, no-op/
   refused/drift behavior, `--created-at` determinism, `activation plan`
   parity, CLI direct/wrapper help and usage behavior, project-local native
   roots only and no writes/removals outside project state/native roots.
   Compensation never overwrites/deletes an unrelated/unmanaged/unknown or
   unexpected entry.
5. Docs/claims/evidence truthfully describe observed recovery reporting,
   manual next steps and limits; `docs/evals/activation-recovery.md` records
   exact commands/results/limits. Only the 16 declared files change; listed
   tests, full lib tests, `tsc --noEmit`, `boundaries`, `check-evidence` and
   `spec-check` pass.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST reproduce the compensation-failure
  defects with deterministic fault-injection tests before the fix, asserting
  actual filesystem/receipt state and exit codes. It MUST observe actual
  post-compensation state per touched target through pure verification helpers
  and classify verified restoration vs `recovery-required`/partial. It MUST
  never claim restored/reverted/auto-restored unless every touched target is
  verified against its expected preimage or applied postimage. It MUST
  preserve per-operation original and compensation errors, expected vs
  observed kind/target, affected targets and actionable next steps in failed
  results/receipts, exit nonzero (1) for incomplete recovery, and report
  receipt-write failures without masking the observed outcome. It MUST keep
  schema `1.0.0` receipts/backups and v1 readers backwards compatible with no
  migration. It MUST NOT overwrite, delete or repair unrelated/unmanaged/
  unknown/unexpected entries during compensation, must only touch attempted
  transaction targets matching the produced state, and must not auto-retry on
  ambiguous state. It MUST keep recovery helpers effect-free in
  `src/capabilities/profiles/activation.ts`, scripts thin/no shell/model/
  network, and preserve normal-path apply/rollback/no-op/refused/drift/CLI
  direct-vs-wrapper exit 0/1/2 contracts and `activation plan` parity. It MUST
  update docs/claims/evidence truthfully with accepted glossary terms and exact
  model-free commands/results/limits. It MUST NOT add durable transaction
  journals/fsync crash protocols, locks/concurrency protection, a recovery CLI/
  doctor command, global root mutation, installer/distribution/adapters, new
  dependencies, schema/version migration, policy/CI/contract changes or tag.
  It SHOULD reuse existing backup/receipt/preimage helpers and keep optional
  recovery fields deterministic under `--created-at`.
- Entities: Activation, Capability profile v1, Approval (`--plan-digest` +
  `--yes`), Change plan/plan digest, Preimage/backup, Apply receipt schema
  `1.0.0`, managed ownership, project-local native roots, observed target
  state (absent/symlink/file/directory/other/unreadable), expected preimage/
  applied postimage, compensation error, verified restoration,
  `recovery-required`/partial outcome, affected targets, failure receipt,
  exit codes 0/1/2, backup/receipt paths `.peritia/activation/{backup,receipt}.json`.
- Approach: Inspect `src/capabilities/profiles/activation.ts`,
  `scripts/lib/activation-io.mjs` (`runActivationApply`,
  `runActivationRollback`, `autoRestoreApplied`, result builders),
  `scripts/activation-apply.mjs`, `scripts/activation-rollback.mjs`,
  `bin/peritia.mjs`, existing tests/docs; add failing regression tests first;
  add pure expected/observed recovery classification; replace silent/swallowed
  compensation with observed reporting while preserving normal behavior; update
  help/docs/claims/evidence; run gates.
- Structure: `src/capabilities/profiles/activation.ts`,
  `scripts/lib/activation-io.mjs`, `scripts/activation-apply.mjs`,
  `scripts/activation-rollback.mjs`, `scripts/lib/activation.test.mjs`,
  `scripts/lib/cli.test.mjs`, `bin/peritia.mjs`, README/CLI/activation/
  getting-started/capabilities/service-blueprint docs,
  `docs/evals/activation-recovery.md`, `docs/evals/activation-apply.md`, this
  spec. No changes to resolver/model semantics, plan-only script, capability
  transparency checker, evidence contracts, CI/policy or historical specs.
- Operations: Step 1 write red fault-injection regression tests and pure
  recovery-classification tests. Step 2 implement pure recovery helpers/types
  in `activation.ts`. Step 3 wire adapter compensation/observation/result/
  receipt reporting and update thin CLI/wrapper help and messages, keeping
  normal-path contracts. Step 4 update docs/claims/evidence; update this spec
  Results/status implemented; run listed gates and `spec-check --base HEAD~1`;
  confirm only 16 declared files changed.
- Norms: Pure domain vs explicit effects (`docs/architecture.md`); strict TS
  for shared domain logic; model-free deterministic evidence; truthful
  recovery statements; preserve accepted glossary terms and ADR-0009 effect/
  authority boundaries; Conventional Commit locally, no push.
- Safeguards: Never mutate global/personal roots, `.agents`, unmanaged or
  unrelated entries; never follow symlinked state/host roots outside project;
  do not claim verified restoration from attempted writes; no shell/model/
  network/paid draw/new dependency/schema migration/lock/journal/CLI command/
  policy/CI change/tag; restore temporary projects/files and keep repo clean.
- Tests: red compensation-failure regression (apply compensation failure,
  rollback compensation failure, actual FS/receipt/exit); pure recovery
  classification positive/negative/unreadable; verified vs
  `recovery-required` message/fields/exit; receipt-write failure; v1 legacy
  receipt/backup and malformed read behavior; normal apply/no-op/refused/
  drift/rollback/no-op CLI + wrapper parity; no unrelated entry overwrite;
  transparency/docs/evidence/gates.

## Results

Implemented for V2.23.0 (`SPEC-0179`) across the 16 declared files:

- **Pure model (`src/capabilities/profiles/activation.ts`):** strict,
  effect-free `classifyActivationRecovery`, `recoveryExpectedFromPreimage` and
  additive `ActivationRecoveryRecord`/expected/observed types classify verified
  restoration only when every touched target matches its expected preimage or
  applied postimage with no read/compensation error; otherwise
  `recovery-required` with per-target expected/observed state, affected targets,
  errors and deterministic inspect-first next steps. Optional `recovery` fields
  on failed receipts are validated and hashed additively; existing schema
  `1.0.0` receipts/backups without recovery fields remain readable unchanged.
- **Adapter/CLIs (`scripts/lib/activation-io.mjs`, `scripts/activation-apply.mjs`,
  `scripts/activation-rollback.mjs`, `bin/peritia.mjs`):** apply/rollback
  failure paths attempt compensation only on targets matching the produced
  state, observe actual post-compensation state via `lstat`/`readlink` without
  following symlinks, preserve original and compensation errors, never claim
  restored/reverted/auto-restored unless every touched target is verified,
  report `recovery-required` with affected targets/next steps and exit 1, keep
  the applied receipt on rollback failure, report failure-receipt write errors
  as diagnostics without masking the outcome, never overwrite/delete/repair
  unexpected/unmanaged entries and never auto-retry. Normal-path apply/rollback
  0/1/2, no-op/refused/drift, `--created-at` determinism, `activation plan`
  parity and direct-vs-wrapper dispatch are preserved and help text updated.
- **Tests (`scripts/lib/activation.test.mjs`, `scripts/lib/cli.test.mjs`):**
  deterministic fault-injection tests reproduce pre-fix compensation-reporting
  defects and assert actual filesystem links/preimages/receipts/exit codes;
  pure classification covers verified, absent, symlink mismatch, file,
  directory, other and unreadable states; legacy receipt/backup compatibility,
  receipt-write failure, rollback compensation failure/verified recovery and
  CLI direct/wrapper failed-apply parity are covered.
- **Docs/evidence:** `README.md`, `docs/cli.md`,
  `docs/analysis/profiles/activation.md`, `docs/guides/getting-started.md`,
  `docs/capabilities.md`, `docs/product/service-blueprint.md` and
  `docs/evals/activation-apply.md` state observed recovery reporting and
  limits truthfully; `docs/evals/activation-recovery.md` records exact
  model-free commands/results and explicit limits (no durable journal/fsync
  crash durability, no locks/concurrency protection, no recovery CLI, no
  automatic retries; same-user hostile races out of scope in this slice).
- **Gates:** `node --test scripts/lib/activation.test.mjs`,
  `node --test scripts/lib/cli.test.mjs`, `npx tsc --noEmit`,
  `npm run --silent boundaries`, `node --test scripts/lib/*.test.mjs`,
  `node scripts/check-evidence.mjs` and
  `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0179-activation-recovery-integrity.md --base HEAD~1`
  pass; `git diff --name-only HEAD~1` lists only the 16 declared files.
