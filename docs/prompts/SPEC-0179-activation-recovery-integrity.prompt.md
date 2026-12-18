---
spec: SPEC-0179
spec_sha: 58e0be01489e6334f8d14a98a32ba79b994fb4f38771a523c4ff7a64fcff9a49
contract_sha: 7214645cdf34a68ad847b295704dbd3b0e011e2087282539dff049c6c3a749c1
---

# Implementation Prompt: SPEC-0179 Activation recovery integrity with verified restoration reporting

## Source Spec

- docs/specs/active/SPEC-0179-activation-recovery-integrity.md

## Requirements

- [required] [OB-1] MUST reproduce the compensation-failure defects with deterministic fault-injection tests before the fix, asserting actual filesystem/receipt state and exit codes (source: SPEC-0179 OB-1).
- [required] [OB-2] MUST observe actual post-compensation state per touched target through pure verification helpers and classify verified restoration vs `recovery-required`/partial (source: SPEC-0179 OB-2).
- [required] [OB-3] MUST never claim restored/reverted/auto-restored unless every touched target is verified against its expected preimage or applied postimage (source: SPEC-0179 OB-3).
- [required] [OB-4] MUST preserve per-operation original and compensation errors, expected vs observed kind/target, affected targets and actionable next steps in failed results/receipts, exit nonzero (1) for incomplete recovery, and report receipt-write failures without masking the observed outcome (source: SPEC-0179 OB-4).
- [required] [OB-5] MUST keep schema `1.0.0` receipts/backups and v1 readers backwards compatible with no migration (source: SPEC-0179 OB-5).
- [required] [OB-6] MUST NOT overwrite, delete or repair unrelated/unmanaged/unknown/unexpected entries during compensation, must only touch attempted transaction targets matching the produced state, and must not auto-retry on ambiguous state (source: SPEC-0179 OB-6).
- [required] [OB-7] MUST keep recovery helpers effect-free in `src/capabilities/profiles/activation.ts`, scripts thin/no shell/model/network, and preserve normal-path apply/rollback/no-op/refused/drift/CLI direct-vs-wrapper exit 0/1/2 contracts and `activation plan` parity (source: SPEC-0179 OB-7).
- [required] [OB-8] MUST update docs/claims/evidence truthfully with accepted glossary terms and exact model-free commands/results/limits (source: SPEC-0179 OB-8).
- [required] [OB-9] MUST NOT add durable transaction journals/fsync crash protocols, locks/concurrency protection, a recovery CLI/doctor command, global root mutation, installer/distribution/adapters, new dependencies, schema/version migration, policy/CI/contract changes or tag (source: SPEC-0179 OB-9).
- [suggested] [OB-10] SHOULD reuse existing backup/receipt/preimage helpers and keep optional recovery fields deterministic under `--created-at` (source: SPEC-0179 OB-10).
- [required] Cover pure recovery verification and outcome model, observed compensation reporting in the adapter and CLIs, truthful docs/claims/model-free evidence, and the bounded v1 compatibility/exit-code preservation (source: SPEC-0179 Scope F0–F2).

## Entities

- [required] Activation, Capability profile v1, Approval (`--plan-digest` + `--yes`), Change plan/plan digest, Preimage/backup, Apply receipt schema `1.0.0`, managed ownership, project-local native roots, observed target state (absent/symlink/file/directory/other/unreadable), expected preimage/applied postimage, compensation error, verified restoration, `recovery-required`/partial outcome, affected targets, failure receipt, exit codes 0/1/2, backup/receipt paths `.peritia/activation/{backup,receipt}.json` (source: SPEC-0179 Prompt Notes Entities).

## Approach

- [required] Inspect `src/capabilities/profiles/activation.ts`, `scripts/lib/activation-io.mjs` (`runActivationApply`, `runActivationRollback`, `autoRestoreApplied`, result builders), `scripts/activation-apply.mjs`, `scripts/activation-rollback.mjs`, `bin/peritia.mjs`, existing tests/docs; add failing regression tests first; add pure expected/observed recovery classification; replace silent/swallowed compensation with observed reporting while preserving normal behavior; update help/docs/claims/evidence; run gates (source: SPEC-0179 Prompt Notes Approach).

## Structure

- [write] `src/capabilities/profiles/activation.ts` (source: SPEC-0179 files)
- [write] `scripts/lib/activation-io.mjs` (source: SPEC-0179 files)
- [write] `scripts/activation-apply.mjs` (source: SPEC-0179 files)
- [write] `scripts/activation-rollback.mjs` (source: SPEC-0179 files)
- [write] `scripts/lib/activation.test.mjs` (source: SPEC-0179 files)
- [write] `scripts/lib/cli.test.mjs` (source: SPEC-0179 files)
- [write] `bin/peritia.mjs` (source: SPEC-0179 files)
- [write] `README.md` (source: SPEC-0179 files)
- [write] `docs/cli.md` (source: SPEC-0179 files)
- [write] `docs/analysis/profiles/activation.md` (source: SPEC-0179 files)
- [write] `docs/guides/getting-started.md` (source: SPEC-0179 files)
- [write] `docs/capabilities.md` (source: SPEC-0179 files)
- [write] `docs/product/service-blueprint.md` (source: SPEC-0179 files)
- [write] `docs/evals/activation-recovery.md` (source: SPEC-0179 files)
- [write] `docs/evals/activation-apply.md` (source: SPEC-0179 files)
- [write] `docs/specs/active/SPEC-0179-activation-recovery-integrity.md` (source: SPEC-0179 files)
- [read] `docs/architecture.md` (source: SPEC-0179 source docs)
- [read] `docs/decisions/ADR-0007-modular-node-typescript-core.md` (source: SPEC-0179 source docs)
- [read] `docs/decisions/ADR-0008-narrow-pure-kernel.md` (source: SPEC-0179 source docs)
- [read] `docs/glossary.md` (source: SPEC-0179 source docs)
- [read] `docs/analysis/profiles/activation.md` (source: SPEC-0179 source docs)
- [read] `docs/cli.md` (source: SPEC-0179 source docs)
- [read] `docs/evals/activation-apply.md` (source: SPEC-0179 source docs)
- [read] `docs/specs/active/SPEC-0176-activation-apply-rollback.md` (source: SPEC-0179 source docs)
- [read] `backlog/tasks/task-205 - activation-honest-recovery-reporting-and-verified-restoration-for-apply-rollback.md` (source: SPEC-0179 source docs)

## Operations

- [required] Step 1 (test red): in `scripts/lib/activation.test.mjs` add deterministic fault-injection regression tests that call `runActivationApply`/`runActivationRollback` with hooks to make (a) an apply compensation write/removal fail for a touched target and (b) a rollback where one mutation succeeds, the next fails and a compensating write also fails; assert actual filesystem links/preimages/unmanaged entries, receipt contents and result/exit state, not just messages. Add pure recovery-classification tests (verified/absent/symlink/mismatch/file/dir/other/unreadable) in `scripts/lib/activation.test.mjs`; add CLI/wrapper help and exit/JSON parity tests in `scripts/lib/cli.test.mjs`. Run `node --test scripts/lib/activation.test.mjs scripts/lib/cli.test.mjs` and see the new tests fail before implementation. (source: SPEC-0179 AC-1, AC-2)
- [required] Step 2 (pure model): implement strict effect-free deterministic recovery helpers/types in `src/capabilities/profiles/activation.ts` that compare expected preimage/applied postimage with observed per-target state and return verified vs `recovery-required` details, keeping schema `1.0.0` receipt/backup readers and v1 shapes backwards compatible with additive optional recovery fields. Reuse existing preimage/receipt/backup helpers and keep all helpers free of fs/process/clock/random/network/model. (source: SPEC-0179 Scope F0, AC-2, AC-3)
- [required] Step 3 (adapter + thin CLIs): update `scripts/lib/activation-io.mjs` apply/rollback failure paths to attempt compensation only on transaction-touched targets matching produced state, preserve original and compensation errors, observe actual post-compensation state via lstat/readlink without following symlinks, never claim restored/reverted/auto-restored unless every touched target is verified, exit 1 for incomplete recovery, report receipt-write failures without masking the outcome, never overwrite/delete unexpected/unmanaged entries and never auto-retry. Update help/usage/claims in `scripts/activation-apply.mjs`, `scripts/activation-rollback.mjs` and `bin/peritia.mjs` preserving normal-path 0/1/2 exits, no-op/refused/drift behavior, `activation plan` parity and CLI direct-vs-wrapper parity. Run `node --test scripts/lib/activation.test.mjs scripts/lib/cli.test.mjs` and see them pass. (source: SPEC-0179 Scope F1, AC-3, AC-4)
- [required] Step 4 (docs/evidence/gates): update README, CLI, activation protocol, getting-started, capabilities and service-blueprint docs truthfully for observed recovery reporting, `recovery-required` result fields/next steps, supported POSIX symlink scope and explicit non-goals/limits; create `docs/evals/activation-recovery.md` with exact model-free commands/results/limits and add a qualification note in `docs/evals/activation-apply.md`. Update this spec's Results/status `implemented`; run listed tests, `npx tsc --noEmit`, `npm run --silent boundaries`, full lib tests, `node scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0179-activation-recovery-integrity.md --base HEAD~1`; confirm `git diff --name-only` touches only the 16 declared files; commit locally with a Conventional Commit, no push. (source: SPEC-0179 Scope F2, AC-5)

## Norms

- [required] Pure domain vs explicit effects per `docs/architecture.md`; strict TypeScript for shared domain logic in `src/capabilities/profiles/activation.ts`; thin ESM Node 24 scripts with no shell/model/network; model-free deterministic evidence; truthful recovery claims and accepted glossary terms (Activation, Capability profile v1, Preimage, Apply receipt); preserve ADR-0009 effect/authority boundaries; Conventional Commit locally, no push (source: SPEC-0179 Prompt Notes Norms).

## Safeguards

- [required] Do not mutate global/personal roots, `.agents`, unmanaged or unrelated entries; do not follow symlinked state/host roots outside project; do not claim verified restoration from attempted writes; do not add shell/model/network/paid draw/dependencies/schema migration/journal/locks/recovery CLI command/policy/CI changes/tag; restore temporary projects/files and keep the repo clean; no changes outside the 16 declared files (source: SPEC-0179 Non-Goals/Safeguards).

## Verification

- [required] [AC-1] Verify deterministic fault-injection tests reproduce the pre-fix compensation failures and assert actual filesystem links/preimages/unmanaged entries, receipt contents and exit codes; run `node --test scripts/lib/activation.test.mjs`. (source: SPEC-0179 AC-1)
- [required] [AC-2] Verify pure recovery helpers are strict, effect-free and deterministic with verified vs `recovery-required` classification for matching symlink, absent preimage, mismatch, file/dir/other and unreadable observations; run `node --test scripts/lib/activation.test.mjs` and `npx tsc --noEmit`. (source: SPEC-0179 AC-2)
- [required] [AC-3] Verify failed apply/rollback compensation never claims restored/reverted/auto-restored when any touched target is unverified, exits 1 with per-target expected/observed state, affected targets/errors/next steps, reports receipt-write failure without masking outcome, and keeps v1 receipts/backups readable; run `node --test scripts/lib/activation.test.mjs scripts/lib/cli.test.mjs` and `node scripts/check-evidence.mjs`. (source: SPEC-0179 AC-3)
- [required] [AC-4] Verify normal-path apply/rollback 0/1/2, no-op/refused/drift, `--created-at` determinism, `activation plan` parity, direct/wrapper CLI help/usage, project-local roots only and no unrelated entry overwrite during compensation; run `node --test scripts/lib/activation.test.mjs scripts/lib/cli.test.mjs` and `npm run --silent boundaries`. (source: SPEC-0179 AC-4)
- [required] [AC-5] Verify docs/claims/evidence describe observed recovery reporting, next steps and limits; only 16 declared files changed; run full `node --test scripts/lib/*.test.mjs`, `node scripts/check-evidence.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0179-activation-recovery-integrity.md --base HEAD~1`. (source: SPEC-0179 AC-5)

Done when every acceptance criterion passes, every listed gate is green with only the 16 declared files changed, and this spec's Results and status are updated.
