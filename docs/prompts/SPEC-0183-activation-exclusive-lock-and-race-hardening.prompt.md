---
spec: SPEC-0183
spec_sha: 672bb842c321a0b4a6e65115f6668924ed029e8c3a2127a81bed5a6c8e3cbc7a
contract_sha: 080d869bbb5f275a5d8a883e0af22bd6beb142eac82941fd4209491f3123f9ee
---

# Implementation Prompt: SPEC-0183 Activation exclusive project lock, stale-lock safety and race hardening

## Source Spec

- docs/specs/active/SPEC-0183-activation-exclusive-lock-and-race-hardening.md

## Requirements

- [required] [OB-1] MUST add minimal cooperative per-project exclusive locking for activation apply/rollback using atomic exclusive creation, versioned owner metadata/token and no shell/new dependencies, refusing a live/unreadable/malformed lock with exit 1 and zero writes and releasing only the invocation's own lock; `activation plan`/read-only doctor must not take the lock or mutate state (source: SPEC-0183 OB-1).
- [required] [OB-2] MUST make stale-lock recovery safe for live writers: verify owner liveness/token, never break a live owner's lock, reclaim only provably stale locks with atomic claim/recheck/restore (or fail closed), handle malformed/unknown-version/permission states by refusal, and test two real subprocesses, killed/interrupted holder and concurrent stale reclaimers (source: SPEC-0183 OB-2).
- [required] [OB-3] MUST revalidate the full path chain/realpath containment and exact target state immediately before every mutation, state write and compensation step; fail closed on parent swapped/symlink ancestor escape, target appearing/changed/drift, unexpected/unmanaged entries or unsupported semantics; use no-clobber/exclusive creation for create-link where supported, evaluate and document replace/rename residual semantics, never do arbitrary recursive removal, and never claim sandbox protection from a hostile same-user process (source: SPEC-0183 OB-3).
- [required] [OB-4] MUST add deterministic model-free pure, subprocess and race-injection tests asserting actual filesystem/journal/lock/receipt state in temp projects/isolated HOME while preserving normal apply/rollback/no-op/refused/drift/recovery/exit 0/1/2/doctor/plan/direct-vs-wrapper parity (source: SPEC-0183 OB-4).
- [required] [OB-5] MUST document lock path/schema/stale rules/refusal/race and platform limitations, update the runbook/state and sequence diagrams/README/CLI/getting-started/capabilities/service-blueprint truthfully, and record exact model-free commands/results/measured lock overhead/limits in `docs/evals/activation-concurrency.md` (source: SPEC-0183 OB-5).
- [required] [OB-6] MUST NOT add dependencies/lockfile changes, database/daemon/network/global/cross-user/distributed locks, new CLI commands, automatic retries on ambiguous state, schema migration, policy/CI/contract changes, activation decomposition, sandbox/PKI claims, paid/model/network draw or tag (source: SPEC-0183 OB-6).
- [suggested] [OB-7] SHOULD keep pure lock/revalidation decision helpers effect-free in `src/capabilities/profiles/activation.ts`, reuse existing observation/recovery/journal helpers, keep the protocol minimal/bounded and measure overhead honestly (source: SPEC-0183 OB-7).
- [required] Cover pure lock/revalidation model, exclusive lock/stale-lock safety, path/target revalidation/no-clobber/race handling, concurrency tests and truthful docs/runbook/evidence (source: SPEC-0183 Scope F0–F2).

## Entities

- [required] cooperative per-project lock `.peritia/activation/lock` (or declared equivalent), owner metadata (kind/schema version, pid/owner token/nonce, created/seen timestamps), live vs stale vs malformed/incompatible/unsafe lock state, atomic exclusive create/claim/rename/recheck, stale reclaim, lock-busy refusal exit 1, cooperative vs hostile same-user process residual limit, path-chain revalidation (lstat ancestors/realpath containment inside project native host roots), target state expected/observed (absent/symlink/file/directory/other/unreadable), no-clobber symlink create vs rename replace semantics, race injection (parent swapped, target appears, drift mid-operation, ancestor escape, compensation race), recovery-required/refusal facts, platform support (POSIX macOS/Linux; no NFS/cross-user guarantee), state/sequence diagrams, lock overhead measurement (source: SPEC-0183 Prompt Notes Entities).

## Approach

- [required] Read SPEC-0182 journal/recovery implementation, activation.ts/activation-io/tests, threat model and runbook; write red pure/subprocess/race tests; implement pure lock/path revalidation helpers; integrate lock/stale handling/revalidation into adapter and thin CLI help; update docs/runbook/diagrams/evidence; run gates/spec-check; commit locally (source: SPEC-0183 Prompt Notes Approach).

## Structure

- [write] `src/capabilities/profiles/activation.ts` (source: SPEC-0183 files)
- [write] `scripts/lib/activation-io.mjs` (source: SPEC-0183 files)
- [write] `scripts/activation-apply.mjs` (source: SPEC-0183 files)
- [write] `scripts/activation-rollback.mjs` (source: SPEC-0183 files)
- [write] `scripts/lib/activation.test.mjs` (source: SPEC-0183 files)
- [write] `scripts/lib/cli.test.mjs` (source: SPEC-0183 files)
- [write] `bin/peritia.mjs` (source: SPEC-0183 files)
- [write] `README.md` (source: SPEC-0183 files)
- [write] `docs/cli.md` (source: SPEC-0183 files)
- [write] `docs/analysis/profiles/activation.md` (source: SPEC-0183 files)
- [write] `docs/analysis/profiles/activation-recovery.md` (source: SPEC-0183 files)
- [write] `docs/guides/getting-started.md` (source: SPEC-0183 files)
- [write] `docs/capabilities.md` (source: SPEC-0183 files)
- [write] `docs/product/service-blueprint.md` (source: SPEC-0183 files)
- [write] `docs/evals/activation-concurrency.md` (source: SPEC-0183 files)
- [write] `docs/specs/active/SPEC-0183-activation-exclusive-lock-and-race-hardening.md` (source: SPEC-0183 files)
- [read] `docs/architecture.md` (source: SPEC-0183 source docs)
- [read] `docs/decisions/ADR-0007-modular-node-typescript-core.md` (source: SPEC-0183 source docs)
- [read] `docs/decisions/ADR-0008-narrow-pure-kernel.md` (source: SPEC-0183 source docs)
- [read] `docs/glossary.md` (source: SPEC-0183 source docs)
- [read] `docs/evals/activation-recovery.md` (source: SPEC-0183 source docs)
- [read] `docs/specs/active/SPEC-0182-activation-durable-recovery-protocol.md` (source: SPEC-0183 source docs)
- [read] `backlog/tasks/task-209 - activation-exclusive-project-lock-stale-lock-safety-and-race-hardening.md` (source: SPEC-0183 source docs)

## Operations

- [required] Step 1 (test red): extend `scripts/lib/activation.test.mjs` and `scripts/lib/cli.test.mjs` with failing pure lock/revalidation classification tests, real-subprocess contention/killed-holder/concurrent stale-reclaim tests, race-injection fixtures (parent swapped, target appears, drift mid-operation, ancestor escape, compensation race), no-clobber checks and CLI direct-vs-wrapper parity. Run `node --test scripts/lib/activation.test.mjs scripts/lib/cli.test.mjs` and see the new tests fail before implementation. (source: SPEC-0183 Scope F0–F2, AC-1–AC-4)
- [required] Step 2 (pure helpers): implement strict effect-free lock/revalidation decision helpers/types in `src/capabilities/profiles/activation.ts` (lock version/token/liveness classification fail-closed on unknown, path-chain/target revalidation/no-clobber decisions, expected/observed/refusal facts) reusing existing helpers, without fs/process/clock/random/network/model. (source: SPEC-0183 Scope F0, AC-1)
- [required] Step 3 (lock adapter + race-hardened adapter/CLIs): implement atomic exclusive lock create/own-token/release-in-finally, live-lock refusal exit 1 with zero writes, safe stale reclaim with claim/recheck/restore, full path-chain/target revalidation immediately before every mutation/state write/compensation, no-clobber create-link semantics and fail-closed replace/restore races, no recursive deletion/unmanaged overwrite; update help/usage in `scripts/activation-apply.mjs`, `scripts/activation-rollback.mjs`, `bin/peritia.mjs`; preserve normal apply/rollback/no-op/refused/drift/recovery/plan/doctor/CLI 0/1/2 parity. Run `node --test scripts/lib/activation.test.mjs scripts/lib/cli.test.mjs` and see them pass. (source: SPEC-0183 Scope F1, AC-2, AC-3)
- [required] Step 4 (docs/runbook/diagrams/evidence/gates): update `docs/analysis/profiles/activation-recovery.md` runbook and Mermaid state/sequence diagrams with lock/stale/race behavior, activation protocol docs, README, CLI, getting-started, capabilities and service-blueprint truthfully with POSIX/platform and residual same-user hostile-race limits; create `docs/evals/activation-concurrency.md` with exact model-free commands/results/subprocess/race assertions/measured lock overhead/limits. Update this spec Results/status `implemented`. Run `node --test scripts/lib/activation.test.mjs`, `node --test scripts/lib/cli.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`, `node --test scripts/lib/*.test.mjs`, `node scripts/check-evidence.mjs`, `node scripts/check-catalog.mjs` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0183-activation-exclusive-lock-and-race-hardening.md --base HEAD~1`; confirm `git diff --name-only HEAD~1` lists only the 16 declared files; commit locally Conventional Commit, no push. (source: SPEC-0183 Scope F2, AC-5)

## Norms

- [required] Pure domain vs explicit effects; strict TS for shared helpers; cooperative model with honest hostile same-user limits; deterministic model-free evidence; no sandbox/PKI overclaim; accepted glossary terms; Conventional Commit locally, no push (source: SPEC-0183 Prompt Notes Norms).

## Safeguards

- [required] Never overwrite/delete unrelated/unmanaged/unexpected entries, follow symlinked state/host roots outside project, escape project native roots, delete recursively or touch global/personal roots; never break a live lock or claim stale when liveness unknown; never claim verified recovery without observation; no deps/database/daemon/new command/schema migration/policy/CI/paid draw/tag; temp projects/isolated HOME only; restore fixtures and keep worktree clean; only 16 declared files change (source: SPEC-0183 Non-Goals/Safeguards).

## Verification

- [required] [AC-1] Verify pure lock/revalidation helpers are strict/effect-free/deterministic with free/live/stale/malformed/incompatible/unsafe lock classification (unknown fails closed) and path-chain/target/no-clobber race classifications; run `node --test scripts/lib/activation.test.mjs` and `npx tsc --noEmit`. (source: SPEC-0183 AC-1)
- [required] [AC-2] Verify adapter exclusive project-local lock, owner release in finally, live/unreadable/malformed refusal exit 1 zero writes, safe stale reclaim without breaking a live owner/concurrent reclaimer, lock diagnostics/wrapper parity; run `node --test scripts/lib/activation.test.mjs scripts/lib/cli.test.mjs`. (source: SPEC-0183 AC-2)
- [required] [AC-3] Verify immediate path-chain/target revalidation before mutation/state write/compensation, fail-closed parent swap/symlink escape/target appearance/drift/compensation race with no outside/unmanaged overwrite/no recursive removal, documented no-clobber/rename residual limits; run `node --test scripts/lib/activation.test.mjs scripts/lib/cli.test.mjs`. (source: SPEC-0183 AC-3)
- [required] [AC-4] Verify model-free real-subprocess/fault/race tests pass with actual state assertions and temp projects/isolated HOME; normal apply/rollback/no-op/refused/drift/recovery/doctor/plan/CLI parity preserved; docs/runbook/diagrams/capabilities/README/CLI/evidence truthful with limits/measured overhead; run full `node --test scripts/lib/*.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`, `node scripts/check-catalog.mjs`, `node scripts/check-evidence.mjs`. (source: SPEC-0183 AC-4)
- [required] [AC-5] Verify only 16 declared files changed and gates pass; run `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0183-activation-exclusive-lock-and-race-hardening.md --base HEAD~1` and confirm `git diff --name-only HEAD~1`. (source: SPEC-0183 AC-5)

Done when every acceptance criterion passes, every listed gate is green with only the 16 declared files changed, and this spec's Results and status are updated.
