---
spec: SPEC-0176
spec_sha: df6ff6bcf12dab6c1787e30ba1bf73464393a3286d5dc3fe03eecbe06e0eb657
contract_sha: 9c5f8b4e99db2b1dcbd484a4b8ea612283e70459339f7f577203fbfe7af0bfe7
---

# Implementation Prompt: SPEC-0176 Authorized project-local activation apply with backups, receipts and rollback

## Source Spec

- docs/specs/active/SPEC-0176-activation-apply-rollback.md

## Requirements

- [required] [OB-1] MUST add explicit authorized project-local activation apply/rollback over the existing profile v1 resolver plan (source: SPEC-0176 OB-1).
- [required] [OB-2] MUST require exact `--plan-digest` plus `--yes` and refuse stale/mismatched/blocking/conflict plans with zero writes (source: SPEC-0176 OB-2).
- [required] [OB-3] MUST write a preimage backup before any mutation and an apply receipt, preserve unmanaged/unknown/preserved targets, and allow only exact project-local native roots (source: SPEC-0176 OB-3).
- [required] [OB-4] MUST make repeat apply idempotent and rollback verify postimage then remove/restore only applied/replaced managed targets, refusing drift with no removals (source: SPEC-0176 OB-4).
- [required] [OB-5] MUST auto-restore partial apply failures, keep pure helpers effect-free and scripts thin/no shell, and preserve `activation plan`/CLI parity (source: SPEC-0176 OB-5).
- [required] [OB-6] MUST update docs/claims truthfully and record model-free evidence (source: SPEC-0176 OB-6).
- [required] [OB-7] MUST NOT touch global/personal roots, installer/registry/tarball/npm/#70, unmanaged files, new runtime dependency/skill/model/network/paid draw/schema/policy/CI/tag (source: SPEC-0176 OB-7).
- [suggested] [OB-8] SHOULD reuse existing resolver/model/first-run helpers and accepted glossary terms (Activation, Capability profile, Approval, Apply receipt, Preimage, Change plan) (source: SPEC-0176 OB-8).
- [required] Cover pure apply/rollback model, thin IO/apply/rollback scripts, CLI dispatch/help, preimage backup `.peritia/activation/backup.json`, receipt `.peritia/activation/receipt.json`, project-local native roots only, auto-restore/drift refusal, docs/claims/transparency/evidence (source: SPEC-0176 Scope F0–F2).

## Entities

- [required] Activation, Capability profile v1, Approval (`--plan-digest` + `--yes`), Change plan/plan digest, Preimage/backup, Apply receipt, managed ownership, project-local native host roots `.opencode/skills`/`.github/skills`/`.claude/skills`, symlink create/replace, rollback/restore/drift refusal, idempotent no-op, auto-restore failure, receipt/backup paths `.peritia/activation/{backup,receipt}.json`, CLI exit codes (source: SPEC-0176 Prompt Notes Entities).

## Approach

- [required] Inspect `src/capabilities/profiles/{model,resolver,first-run}.ts`, `scripts/capability-profile.mjs`, `scripts/profile-init.mjs`, `bin/peritia.mjs`, CLI/transparency tests/docs; define pure apply/rollback helpers; add thin observation/transaction scripts and wrapper dispatch; update docs/claims and evidence; run all gates (source: SPEC-0176 Prompt Notes Approach).
- [suggested] SHOULD reuse existing resolver/model/first-run helpers (`resolveCapabilityProfile`, profile parsing/observations, skill digest, path containment patterns) and accepted glossary terms rather than adding a new engine (source: SPEC-0176 OB-8).

## Structure

- [write] `src/capabilities/profiles/activation.ts` (source: SPEC-0176 files)
- [write] `scripts/lib/activation-io.mjs` (source: SPEC-0176 files)
- [write] `scripts/capability-profile.mjs` (source: SPEC-0176 files)
- [write] `scripts/activation-apply.mjs` (source: SPEC-0176 files)
- [write] `scripts/activation-rollback.mjs` (source: SPEC-0176 files)
- [write] `scripts/lib/activation.test.mjs` (source: SPEC-0176 files)
- [write] `scripts/lib/cli.test.mjs` (source: SPEC-0176 files)
- [write] `bin/peritia.mjs` (source: SPEC-0176 files)
- [write] `README.md` (source: SPEC-0176 files)
- [write] `docs/guides/getting-started.md` (source: SPEC-0176 files)
- [write] `docs/cli.md` (source: SPEC-0176 files)
- [write] `docs/analysis/profiles/README.md` (source: SPEC-0176 files)
- [write] `docs/analysis/profiles/activation.md` (source: SPEC-0176 files)
- [write] `docs/capabilities.md` (source: SPEC-0176 files)
- [write] `docs/product/service-blueprint.md` (source: SPEC-0176 files)
- [write] `scripts/lib/capability-transparency.mjs` (source: SPEC-0176 files)
- [write] `scripts/lib/capability-transparency.test.mjs` (source: SPEC-0176 files)
- [write] `scripts/check-capability-transparency.mjs` (source: SPEC-0176 files)
- [write] `docs/evals/activation-apply.md` (source: SPEC-0176 files)
- [write] `docs/specs/active/SPEC-0176-activation-apply-rollback.md` (source: SPEC-0176 files)
- [read] `backlog/tasks/task-199 - activation-add-authorized-project-local-apply-backups-receipts-and-rollback.md` (source: SPEC-0176 source docs)
- [read] `docs/glossary.md` (source: SPEC-0176 source docs)
- [read] `docs/analysis/profiles/README.md` (source: SPEC-0176 source docs)
- [read] `docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md` (source: SPEC-0176 source docs)
- [read] `docs/architecture.md` (source: SPEC-0176 source docs)
- [read] `docs/cli.md` (source: SPEC-0176 source docs)
- [read] `docs/capabilities.md` (source: SPEC-0176 source docs)
- [read] `docs/product/service-blueprint.md` (source: SPEC-0176 source docs)
- [read] `docs/evals/capability-profiles.md` (source: SPEC-0176 source docs)
- [read] `docs/evals/first-run.md` (source: SPEC-0176 source docs)
- [read] `docs/specs/active/SPEC-0164-capability-profile-resolver.md` (source: SPEC-0176 source docs)
- [read] `docs/specs/active/SPEC-0165-capability-discovery-cli.md` (source: SPEC-0176 source docs)
- [read] `docs/specs/active/SPEC-0172-first-run-experience.md` (source: SPEC-0176 source docs)

## Operations

- [required] Step 1 (test red): create `scripts/lib/activation.test.mjs` tests for pure approval/plan digest/readiness/conflict/escape validation, deterministic apply transaction/backup/postimage/receipt/rollback/idempotence, temp-project create-link/replace-managed/unmanaged preserve/conflict/unknown/escape/stale/missing-or-invalid approval, backup-before-write/apply receipt with fixed `--created-at`, repeat apply/skip-only no-op, rollback restore/remove/no-op/drift-refuse/missing receipt, mid-apply failure auto-restore, and global non-mutation; add CLI/wrapper tests in `scripts/lib/cli.test.mjs`. Run `node --test scripts/lib/activation.test.mjs scripts/lib/cli.test.mjs` and see the new tests fail before implementation. (source: SPEC-0176 AC-1–AC-3)
- [required] Step 2 (pure model): implement `src/capabilities/profiles/activation.ts` with strict TS pure approval/validation/apply/backup/receipt/rollback/idempotence helpers over existing resolver/model facts and caller-supplied timestamps/digests; no fs/process/clock/randomness/network/model. (source: SPEC-0176 Scope F0, AC-1)
- [required] Step 3 (effectful scripts + CLI): implement `scripts/lib/activation-io.mjs` with realpath containment, atomic backup/receipt/symlink writes, preimage-before-mutation, auto-restore, unmanaged preservation and rollback drift checks; implement thin `scripts/activation-apply.mjs`/`activation-rollback.mjs` argv parsing/output/exit contracts (0/1/2) and add static `peritia activation apply`/`rollback` dispatch/help in `bin/peritia.mjs` preserving `activation plan` and CLI0–CLI4 parity. (source: SPEC-0176 Scope F1, AC-2–AC-3)
- [required] Step 4 (docs/claims/evidence): write `docs/analysis/profiles/activation.md` and `docs/evals/activation-apply.md`; update README/getting-started/CLI/profile/capabilities/service-blueprint docs and capability transparency checker/tests/script truthfully (project-local apply/rollback available; installer/registry/tarball/npm/#70 planned); update spec Results/status implemented. (source: SPEC-0176 Scope F2, AC-4)
- [required] Step 5 (verify): run `node --test scripts/lib/activation.test.mjs`, `node --test scripts/lib/cli.test.mjs`, `node --test scripts/lib/capability-transparency.test.mjs`, `node scripts/check-capability-transparency.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`, `node --test scripts/lib/*.test.mjs`, `node scripts/check-evidence.mjs`, `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0176-activation-apply-rollback.md --base HEAD~1`; confirm only 20 declared files change and update spec Results/status. (source: SPEC-0176 AC-4)

## Norms

- [required] Pure domain vs explicit effects per `docs/architecture.md`; Node 24 ESM strict TS for new shared domain logic; deterministic model-free evidence; truthful availability claims; honest latest-receipt/backup limits; commit locally with Conventional Commits, no push (source: SPEC-0176 Prompt Notes Norms).
- [suggested] SHOULD reuse existing resolver/model/first-run helpers and accepted glossary terms rather than adding a new engine or state machine (source: SPEC-0176 OB-8).

## Safeguards

- [required] Never mutate global/personal roots or `.agents`; never overwrite/remove unmanaged files/symlinks or borrow unmanaged paths; never follow symlinked state/host roots outside project; no shell/network/model/paid draw/runtime dependency/schema/policy/CI/tag; restore temp projects/files; no signing/PKI/sandbox claim; preserve CLI0–CLI4 and existing plan behavior (source: SPEC-0176 Non-Goals/Safeguards).
- [required] Do not change resolver/model semantics, existing scripts/evidence contracts/schema or frozen artifacts; do not add installer/registry/tarball/npm/#70/runtime dependency, arbitrary file migration or automatic/contextual activation; only the 20 declared files change (source: SPEC-0176 Non-Goals).

## Verification

- [required] [AC-1] Verify pure `activation.ts` exact plan-digest + `--yes` + non-blocking/conflict-free validation, deterministic create-link/replace-managed transaction/backup/postimage/receipt/rollback/idempotence, stale/missing/approval/conflict/unmanaged/unknown/escape refusal, skip-only/repeat no-op, rollback postimage/drift/restoration rules, and effect-free/digest-stable behavior (source: SPEC-0176 AC-1).
- [required] [AC-2] Verify temp-project integration with `activation-io.mjs`/apply/rollback scripts creates/replaces only project-local native symlinks, writes preimage backup before mutation and deterministic receipt, preserves unmanaged/conflict targets, is idempotent, auto-restores partial failures, rollback removes/restores only applied/replaced managed targets, refuses drift/missing receipt, and never writes/removes outside project or global roots (source: SPEC-0176 AC-2).
- [required] [AC-3] Verify `bin/peritia.mjs` static dispatch/help/usage/parity for `activation apply`/`rollback` preserving `activation plan`/CLI0–CLI4; apply exits 0 applied/no-op, 1 refused/stale/conflict/failure, 2 usage/read/parse; rollback exits 0 restored/no-op, 1 missing/drift/failure, 2 usage/read/parse/malformed; fixed `--created-at` deterministic JSON/text; no shell/model/network/global mutation (source: SPEC-0176 AC-3).
- [required] [AC-4] Verify README/getting-started/CLI/profile/capabilities/service-blueprint/transparency checker/tests truthfully mark apply/rollback available vs distribution/adapters planned; verify `docs/analysis/profiles/activation.md` and `docs/evals/activation-apply.md` protocol/commands/results/limits; run listed tests, full lib tests, typecheck, boundaries, `check-evidence`, `spec-check`; confirm only 20 declared files change and update spec Results/status (source: SPEC-0176 AC-4).

Done when every acceptance criterion passes, listed gates are green with only declared files changed, and this spec's Results and status are updated.
