---
spec: SPEC-0182
spec_sha: 2074ab894985ef3357e171f73da9461c10220fb15ed426a14c6c8fe5cfb59111
contract_sha: 05d21cc5a9fd2cbcdbc0db421b4cf2aee12f663e16d5bd15741ec1a3a4846d24
---

# Implementation Prompt: SPEC-0182 Durable activation transaction/recovery protocol, recovery status and runbook

## Source Spec

- docs/specs/active/SPEC-0182-activation-durable-recovery-protocol.md

## Requirements

- [required] [OB-1] MUST implement a bounded durable transaction/intent journal at `.peritia/activation/journal.json` in strict effect-free pure helpers in `src/capabilities/profiles/activation.ts`, carrying versioned plan/operation expectations and digest, written with the durable preimage before any mutation via explicit fsync/atomic-rename ordering and failing closed without mutation if durability cannot be established; document process-termination vs power-loss/platform limits honestly and do not claim unverified power-loss durability (source: SPEC-0182 OB-1).
- [required] [OB-2] MUST preserve prior rollback ownership across a failed new apply and never silently lose backup/receipt state (source: SPEC-0182 OB-2).
- [required] [OB-3] MUST integrate recovery into the existing activation CLI without a new command by default: apply detects and refuses an incomplete/interrupted transaction without new mutation or automatic retry, rollback observes journal/backup/target state and safely reconciles matching targets or reports explicit `recovery-required` with expected/observed state, affected targets, errors and next steps; repeated recovery is idempotent (source: SPEC-0182 OB-3).
- [required] [OB-4] MUST expose additive read-only activation recovery/target status in existing `peritia doctor`/first-run projection without writing, recovering or following unsafe symlinks (source: SPEC-0182 OB-4).
- [required] [OB-5] MUST preserve v1 receipt/backup compatibility, accept optional recovery only on failed receipts, fail closed on unknown/incompatible future versions without destroying state, and preserve normal apply/rollback/no-op/refused/drift/exit 0/1/2 and `activation plan`/CLI wrapper parity (source: SPEC-0182 OB-5).
- [required] [OB-6] MUST add deterministic fault-injection/termination tests for interruption after backup/between mutations/before receipt, repeated recovery, prior-applied-then-failed-apply, corrupt/missing/permission/ENOSPC/EACCES/read-only/receipt-write failure and doctor status using temp projects/isolated HOME and asserting actual filesystem/journal/receipt state (source: SPEC-0182 OB-6).
- [required] [OB-7] MUST fold SPEC-0179/V2.23 fidelity fixes: observe/classify every transaction target including the failed-mutation target (or qualify claims), deduplicate compensation errors, reject recovery fields on non-failed receipts, add CLI exit-1 post-mutation compensation test and adapter unexpected file/dir/conflicting-symlink untouched-mismatch tests (source: SPEC-0182 OB-7).
- [required] [OB-8] MUST document protocol/runbook/diagrams and update README/CLI/capabilities/service-blueprint/getting-started/evidence with exact model-free commands/results/limits and accepted glossary terms (source: SPEC-0182 OB-8).
- [required] [OB-9] MUST keep pure durable/journal/classification helpers in `src/capabilities/profiles/activation.ts` effect-free/deterministic strict TS, scripts thin/no shell/model/network, no locks/concurrency, no global mutation, no deps/schema migration/policy/CI/paid draw/tag (source: SPEC-0182 OB-9).
- [required] [OB-10] MUST NOT add locks/concurrency/stale-lock/race hardening (SPEC-0183), new dependencies/schema migration/global mutation/shell/model/network/paid draw/policy/CI/contract change, activation decomposition or tag (source: SPEC-0182 OB-10).
- [suggested] [OB-11] SHOULD keep journal bounded to the latest transaction, reuse existing backup/receipt/observation/recovery helpers, deterministically render `--created-at`/state digests and measure protocol overhead (source: SPEC-0182 OB-11).
- [required] Cover durable journal/recovery model, fsync/atomic-rename decision and prior ownership, existing-CLI reconciliation and doctor status, fidelity fixes, runbook/diagrams/docs/evidence (source: SPEC-0182 Scope F0–F2).

## Entities

- [required] Activation, Capability profile v1, Approval/plan digest, Change plan, Preimage/backup, Apply receipt schema `1.0.0`, transaction journal `.peritia/activation/journal.json` (kind/schema version/phase/operations/expected preimage-postimage/digest), durable write (temp/fsync/rename/parent fsync or documented equivalent), process termination vs power-loss durability, reconciliation, recovery-required vs verified recovery/no-op, prior rollback ownership, legacy v1 reader/version-incompatible refusal, read-only doctor activation status, broken checkout links/state file ownership/latest-transaction-only limit, inspect-first runbook/state and sequence diagrams, monitorable overhead (source: SPEC-0182 Prompt Notes Entities).

## Approach

- [required] Read SPEC-0179 implementation, activation.ts/activation-io/tests, first-run doctor, threat model; write red tests for journal purity/versioning, interruption/termination, reconciliation, doctor status and fidelity items; implement pure journal/reconciliation then durable adapter and CLI/doctor integration; write runbook/diagrams/docs/evidence; run gates/spec-check; commit locally (source: SPEC-0182 Prompt Notes Approach).

## Structure

- [write] `src/capabilities/profiles/activation.ts` (source: SPEC-0182 files)
- [write] `scripts/lib/activation-io.mjs` (source: SPEC-0182 files)
- [write] `scripts/activation-apply.mjs` (source: SPEC-0182 files)
- [write] `scripts/activation-rollback.mjs` (source: SPEC-0182 files)
- [write] `scripts/project-doctor.mjs` (source: SPEC-0182 files)
- [write] `src/capabilities/profiles/first-run.ts` (source: SPEC-0182 files)
- [write] `scripts/lib/activation.test.mjs` (source: SPEC-0182 files)
- [write] `scripts/lib/cli.test.mjs` (source: SPEC-0182 files)
- [write] `scripts/lib/first-run.test.mjs` (source: SPEC-0182 files)
- [write] `bin/peritia.mjs` (source: SPEC-0182 files)
- [write] `README.md` (source: SPEC-0182 files)
- [write] `docs/cli.md` (source: SPEC-0182 files)
- [write] `docs/analysis/profiles/activation.md` (source: SPEC-0182 files)
- [write] `docs/analysis/profiles/activation-recovery.md` (source: SPEC-0182 files)
- [write] `docs/guides/getting-started.md` (source: SPEC-0182 files)
- [write] `docs/capabilities.md` (source: SPEC-0182 files)
- [write] `docs/product/service-blueprint.md` (source: SPEC-0182 files)
- [write] `docs/evals/activation-recovery-protocol.md` (source: SPEC-0182 files)
- [write] `docs/specs/active/SPEC-0182-activation-durable-recovery-protocol.md` (source: SPEC-0182 files)
- [read] `docs/architecture.md` (source: SPEC-0182 source docs)
- [read] `docs/decisions/ADR-0007-modular-node-typescript-core.md` (source: SPEC-0182 source docs)
- [read] `docs/decisions/ADR-0008-narrow-pure-kernel.md` (source: SPEC-0182 source docs)
- [read] `docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md` (source: SPEC-0182 source docs)
- [read] `docs/glossary.md` (source: SPEC-0182 source docs)
- [read] `docs/evals/activation-recovery.md` (source: SPEC-0182 source docs)
- [read] `docs/specs/active/SPEC-0179-activation-recovery-integrity.md` (source: SPEC-0182 source docs)
- [read] `backlog/tasks/task-208 - activation-durable-transaction-recovery-protocol-recovery-status-runbook-and-fidelity-fixes.md` (source: SPEC-0182 source docs)

## Operations

- [required] Step 1 (test red): extend `scripts/lib/activation.test.mjs` with failing tests for pure journal schema/version/digest/reconciliation/legacy/v1 compatibility and recovery-on-failed-only plus the four fidelity fixes; add durable ordering/interruption/termination/recovery/prior-ownership failure tests; extend `scripts/lib/first-run.test.mjs` and `scripts/lib/cli.test.mjs` with red tests for doctor activation status and CLI exit-1 post-mutation compensation failure. Run `node --test scripts/lib/activation.test.mjs scripts/lib/first-run.test.mjs scripts/lib/cli.test.mjs` and see new tests fail before implementation. (source: SPEC-0182 Scope F0–F2, AC-1–AC-4)
- [required] Step 2 (pure model): implement strict effect-free types/helpers in `src/capabilities/profiles/activation.ts` for the versioned bounded journal, validation/parsing/version refusal, legacy v1 compatibility, verdict-only-on-failed-recovery restriction, prior ownership tracking and deterministic reconciliation/classification (including failed-mutation target); keep no fs/process/clock/random/network/model and reuse existing helpers. (source: SPEC-0182 Scope F0, AC-1)
- [required] Step 3 (durable adapter + CLI/doctor): implement durable backup/journal ordering (temp+fsync+rename+parent fsync or documented fail-closed equivalent) and failure handling in `scripts/lib/activation-io.mjs`; preserve prior rollback ownership across failed new apply; detect incomplete journal in apply (refuse, no mutation/auto-retry) and reconcile safely via existing rollback; add additive read-only activation status to `scripts/project-doctor.mjs`/`src/capabilities/profiles/first-run.ts`; update thin CLI/wrapper help/usage in `scripts/activation-apply.mjs`, `scripts/activation-rollback.mjs`, `bin/peritia.mjs`; preserve normal 0/1/2/drift/plan/CLI parity. Run `node --test scripts/lib/activation.test.mjs scripts/lib/first-run.test.mjs scripts/lib/cli.test.mjs` and see them pass. (source: SPEC-0182 Scope F1, AC-2–AC-4)
- [required] Step 4 (runbook/docs/evidence/gates): create `docs/analysis/profiles/activation-recovery.md` with safe inspect-first runbook, broken-link/ownership/latest-history/upgrade/refusal details and Mermaid state/sequence diagrams; update activation protocol, README, CLI, getting-started, capabilities, service-blueprint and `docs/evals/activation-recovery-protocol.md` with exact commands/results/limits/measured overhead; update this spec Results/status `implemented`. Run `node --test scripts/lib/activation.test.mjs`, `node --test scripts/lib/cli.test.mjs`, `node --test scripts/lib/first-run.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`, `node --test scripts/lib/*.test.mjs`, `node scripts/check-evidence.mjs`, `node scripts/check-catalog.mjs` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0182-activation-durable-recovery-protocol.md --base HEAD~1`; confirm `git diff --name-only HEAD~1` lists only the 19 declared files; commit locally Conventional Commit, no push. (source: SPEC-0182 Scope F2, AC-5)

## Norms

- [required] Pure domain vs explicit effects (`docs/architecture.md`); strict TypeScript for shared domain logic; honest crash/durability limits; no sandbox/PKI claims; accepted glossary terms; deterministic model-free evidence; Conventional Commit locally, no push (source: SPEC-0182 Prompt Notes Norms).

## Safeguards

- [required] Never touch global/personal roots, `.agents`, unmanaged/unexpected entries or unrelated state; never follow symlinked state/host roots outside project; never claim verified restoration/recovery without observation; never overwrite prior rollback ownership silently; no locks/concurrency implementation, deps, schema migration, policy/CI/paid draw/tag; temp projects/isolated HOME only; restore fixtures and keep worktree clean; only 19 declared files change (source: SPEC-0182 Non-Goals/Safeguards).

## Verification

- [required] [AC-1] Verify pure journal/version/reconciliation model is strict/effect-free/deterministic with versioned intent/digest, v1 compatibility, recovery-on-failed-only, version-incompatible refusal and preimage/postimage/absent/unexpected/unreadable classification; run `node --test scripts/lib/activation.test.mjs` and `npx tsc --noEmit`. (source: SPEC-0182 AC-1)
- [required] [AC-2] Verify durable preimage+journal before mutation, documented fsync/atomic-rename decision and process-vs-power-loss limits, preserved prior rollback ownership, interrupted-apply refusal without mutation, safe idempotent rollback reconciliation/no false success/no unmanaged overwrite and normal behavior parity; run `node --test scripts/lib/activation.test.mjs scripts/lib/cli.test.mjs`. (source: SPEC-0182 AC-2)
- [required] [AC-3] Verify existing `peritia doctor` exposes additive read-only activation recovery/target status in text+JSON without writes/recovery execution and reports broken/malformed/incomplete state explicitly; run `node --test scripts/lib/first-run.test.mjs scripts/lib/cli.test.mjs`. (source: SPEC-0182 AC-3)
- [required] [AC-4] Verify fidelity regressions: failed-mutation target observed/claims qualified, deduped compensation errors, recovery fields rejected on non-failed receipts, direct+CLI exit-1 post-mutation compensation test and unexpected file/dir/conflicting-symlink adapter tests; run `node --test scripts/lib/activation.test.mjs scripts/lib/cli.test.mjs`. (source: SPEC-0182 AC-4)
- [required] [AC-5] Verify runbook/diagrams/docs/capabilities/README truthfulness and `docs/evals/activation-recovery-protocol.md` exact commands/results/limits including real termination cases; only 19 declared files changed; run full `node --test scripts/lib/*.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`, `node scripts/check-catalog.mjs`, `node scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0182-activation-durable-recovery-protocol.md --base HEAD~1`. (source: SPEC-0182 AC-5)

Done when every acceptance criterion passes, every listed gate is green with only the 19 declared files changed, and this spec's Results and status are updated.
