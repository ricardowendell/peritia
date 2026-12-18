---
id: SPEC-0176
title: Authorized project-local activation apply with backups, receipts and rollback
status: implemented
priority: high
milestone: V2.21.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-199
profile: feature
created_at: 2026-12-18
updated_at: 2026-12-18
source_docs:
  - backlog/tasks/task-199 - activation-add-authorized-project-local-apply-backups-receipts-and-rollback.md
  - https://github.com/ricardowendell/peritia/issues/89
  - https://github.com/ricardowendell/peritia/issues/69
  - https://github.com/ricardowendell/peritia/issues/71
  - https://github.com/ricardowendell/peritia/issues/100
  - docs/glossary.md
  - docs/analysis/profiles/README.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - docs/architecture.md
  - docs/cli.md
  - docs/capabilities.md
  - docs/product/service-blueprint.md
  - docs/evals/capability-profiles.md
  - docs/evals/first-run.md
  - docs/specs/active/SPEC-0164-capability-profile-resolver.md
  - docs/specs/active/SPEC-0165-capability-discovery-cli.md
  - docs/specs/active/SPEC-0172-first-run-experience.md
depends_on: []
blocks: []
files:
  - src/capabilities/profiles/activation.ts
  - scripts/lib/activation-io.mjs
  - scripts/activation-apply.mjs
  - scripts/activation-rollback.mjs
  - scripts/capability-profile.mjs
  - scripts/lib/activation.test.mjs
  - scripts/lib/cli.test.mjs
  - bin/peritia.mjs
  - README.md
  - docs/guides/getting-started.md
  - docs/cli.md
  - docs/analysis/profiles/README.md
  - docs/analysis/profiles/activation.md
  - docs/capabilities.md
  - docs/product/service-blueprint.md
  - scripts/lib/capability-transparency.mjs
  - scripts/lib/capability-transparency.test.mjs
  - scripts/check-capability-transparency.mjs
  - docs/evals/activation-apply.md
  - docs/specs/active/SPEC-0176-activation-apply-rollback.md
tests:
  - node --test scripts/lib/activation.test.mjs
  - node --test scripts/lib/cli.test.mjs
  - node --test scripts/lib/capability-transparency.test.mjs
  - node scripts/check-capability-transparency.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node --test scripts/lib/*.test.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0176-activation-apply-rollback.md
---

# SPEC-0176: Authorized project-local activation apply with backups, receipts and rollback

> **V2.21.0 installation-experience continuation (#89/#69 apply/rollback; follows
> V2.19 first-run init/doctor and V2.16 plan-only resolver).** Adds explicit
> authorized project-local activation `apply` and `rollback` over the existing
> Capability profile v1 resolver plan, with exact plan-digest + `--yes`
> approval, preimage snapshot before writes, apply/rollback receipts, drift
> detection and native project-root symlinks only. No global roots, installer,
> registry, tarball/npm publication, runtime dependency, shell, model/network or
> merge authority.

## Purpose

V2.16 delivered a pure resolver/planner and `peritia activation plan`; V2.19
delivered explicit `peritia init` and read-only `peritia doctor`. Activation
apply/rollback stayed planned so no unguarded write path existed, while README
and getting-started still require guarded manual symlinks for real use. The
grilled installation plan queued authorized project-local apply/rollback next.
This slice makes that transition safe and explicit: callers inspect the plan,
pass its exact digest and `--yes`, get preimage backups and an apply receipt,
and can roll back to the prior managed state without touching unmanaged or
global files.

## User Outcome

In an existing project with `.peritia/profile.json`, a developer runs
`peritia activation plan --project <dir> --json`, then
`peritia activation apply --project <dir> --plan-digest <digest> --yes` to
create missing project-local host symlinks for selected ready skills and
replace only previously managed links, after a preimage snapshot is recorded.
A second apply is an idempotent no-op; unmanaged files/symlinks and conflicts
are never overwritten; drift/stale/blocking plans are refused with no writes.
`peritia activation rollback --project <dir>` verifies the current state matches
the applied receipt's postimage, removes only applied links and restores
replaced managed targets, returns the prior managed state, is an idempotent
no-op after rollback, and refuses drift rather than deleting unmanaged work.

## Scope

- **F0 — pure activation apply/rollback model
  (`src/capabilities/profiles/activation.ts`).** Strict TypeScript pure domain
  helpers (no filesystem/process/clock/randomness/network/model; caller supplies
  observed facts/timestamps/approval) reusing existing `resolver.ts`/`model.ts`
  types without changing resolver semantics:
  - Validate explicit approval `{planDigest, yes: true}` against the current
    resolution's exact digest and require a non-blocking plan
    (`readiness.blocking === false`, no `conflict`/`target-unknown` operations);
    stale/missing/mismatched digest, missing `--yes`, block/conflict or
    unreadable source refuses with named diagnostics and no write plan.
  - Compute deterministic apply transaction only for `create-link` and
    `replace-managed` (managed targets only when ownership is proven by prior
    receipt/backup state matching that target) plus `skip`/`preserve` no-writes;
    source symlink target is the resolved skill directory, target paths are
    exactly project-relative native roots (`.opencode/skills/<id>`,
    `.github/skills/<id>`, `.claude/skills/<id>`), never `.agents`,
    home/global or escaping paths. Preserve all unmanaged/conflict/preserved
    targets as no-ops/refusals.
  - Produce deterministic preimage snapshot/backup data before mutation
    (affected target kind/existence/symlink target/ownership + plan digest/
    approval), postimage expected state, apply receipt schema `1.0.0` with
    operation outcomes and stable digest, and an idempotence predicate: if an
    applied receipt for the same plan digest exists and current postimage
    matches it, return no-op; fresh plan with only `skip`/`preserve` returns
    no-op.
  - Produce pure rollback planning from the apply receipt/backup: requires
    receipt status `applied` (or already `rolled_back` no-op when preimage
    matches), verifies every touched target still matches the applied
    postimage before changing anything, removes only links created by that
    apply, restores only replaced managed preimages, refuses missing/changed/
    drifted targets or malformed receipts, and emits deterministic rollback
    outcomes/receipt update. No silent cleanup of unknown/unmanaged targets.
  - Keep pure helpers effect-free and deterministic/digest-stable; no new
    scheduler/state machine beyond the project-local receipt/backup files.
- **F1 — thin effectful adapter and CLIs (`scripts/lib/activation-io.mjs`,
  `scripts/activation-apply.mjs`, `scripts/activation-rollback.mjs`).**
  - `activation-io.mjs` owns read-only observation (profile v1, indexed skills,
    project roots/targets, skills digests/identities), path containment via
    realpath (no symlinked `.peritia`/host-root escape; require project-local
    resolved paths), and bounded transactional writes:
    - preimage backup `.peritia/activation/backup.json` written atomically
      before first mutation; create `.peritia/activation` only as a real
      directory, refuse symlinked/non-directory state paths;
    - apply/rollback receipt `.peritia/activation/receipt.json` written
      atomically with supplied `--created-at`/clock; preserve backup for audit
      (latest apply is the rollback target; document overwrite limitation);
    - create symlinks via safe temp+atomic rename inside the exact host root,
      replace managed links only after verifying observed target, remove
      rollback-created links/restore preimages; on any mid-apply failure
      restore preimages/clean partial created links and report failure receipt/
      exit 1; no shell, global root, unmanaged overwrite, deletion beyond
      applied links, model/network or runtime dependency.
  - `activation-apply.mjs`: flags `--project <dir>` (default cwd), `--plan-digest
    <sha256:...>`, `--yes`, `--profile <path>`, `--skills <dir>`,
    `--skills-index <path>`, `--created-at <iso>` (optional deterministic),
    `--json`, `--help`/`-h`. Recomputes current plan/observations, requires
    exact digest + `--yes`, returns deterministic text/JSON with status
    (`applied`/`noop`/`refused`/`failed`), receipt/backup paths/digests,
    operations and plan/postimage digests. Exits: 0 applied or idempotent/
    skip-only no-op; 1 refused stale/mismatched digest/blocking/conflict/
    unmanaged drift or apply failure (auto-restored); 2 usage/read/parse/
    invalid timestamp. Never mutates global roots or writes outside project.
  - `activation-rollback.mjs`: flags `--project <dir>`, `--profile`,
    `--skills`, `--skills-index`, `--created-at <iso>`, `--json`,
    `--help`/`-h`. Reads project receipt/backup, recomputes/validates current
    state and returns deterministic text/JSON status (`rolled_back`/`noop`/
    `refused`/`failed`); exits 0 restored or idempotent no-op, 1 missing/
    no-applied receipt, drift or unrestorable/write failure, 2 usage/read/
    parse/malformed receipt/invalid timestamp. Rollback never removes
    unmanaged/unknown targets, never touches
    global roots and is repeatable.
  - Add static `peritia activation apply`/`rollback` dispatch/help in
    `bin/peritia.mjs` preserving `activation plan`, CLI0-CLI4 parity, argv
    forwarding and wrapper-owned help/usage error behavior; legacy scripts
    remain authoritative. No new shell, JSON envelope, flag rewriting or
    business rules in the wrapper.
- **F2 — docs, availability claims and model-free evidence
  (`README.md`, `docs/guides/getting-started.md`, `docs/cli.md`,
  `docs/analysis/profiles/README.md`, `docs/analysis/profiles/activation.md`,
  `docs/capabilities.md`, `docs/product/service-blueprint.md`,
  `scripts/lib/capability-transparency.mjs`,
  `scripts/lib/capability-transparency.test.mjs`,
  `scripts/check-capability-transparency.mjs`,
  `docs/evals/activation-apply.md`).**
  - Document exact `peritia activation apply`/`rollback` contracts, flags,
    receipt/backup paths (`<project>/.peritia/activation/backup.json`,
    `receipt.json`), approval/plan digest, managed ownership, idempotence,
    drift/conflict refusal and exit codes; replace stale "apply/symlink writes
    unavailable/planned" statements with truthful status (project-local
    apply/rollback available; installer/registry/tarball/npm/#70 adapters remain
    planned).
  - Add `docs/analysis/profiles/activation.md` defining preimage/backup,
    approval, apply receipt, managed ownership, no-unmanaged-overwrite,
    rollback drift verification, atomic failure rollback and latest-receipt
    limits; preserve canonical glossary terms and ADR-0009 boundaries.
  - Refresh `docs/capabilities.md`, service blueprint,
    `docs/lib/capability-transparency.mjs`/tests/check and README/getting-started
    truthfully (available activation apply/rollback vs planned distribution/
    adapters/installer; no false availability); update CLI/profile docs.
  - Record exact model-free commands/results/limitations in
    `docs/evals/activation-apply.md`: plan digest approval/mismatch/missing yes,
    create-link/replace-managed/unmanaged conflict/unknown path refusal,
    preimage backup and apply receipt (`created_at` fixed), idempotent repeat
    apply/no-op, mid-apply failure auto-restore, rollback restore/remove/no-op/
    drift refusal, path escape/symlink-root refusal, global-root non-mutation,
    CLI/wrapper parity, transparency and full gates; no live host sessions,
    paid draw or model/network claim.

## Non-Goals

- No installer, package registry, versioned release tarball/npm publication,
  native host adapters (#70), automatic/contextual activation, global/personal
  root mutation, `.agents` cross-host links, profile editing, skill edits,
  arbitrary file copies or file-content migration beyond managed symlinks.
- No new runtime dependency, shell invocation, model/network call, paid draw,
  signing/PKI/sandbox, pdlc/review/evidence contract change, schema version
  migration, capability-oriented init, distribution (#71) or release tag.
- No overwrite/removal of unmanaged files, symlinks or directories; no cleanup
  outside applied receipt paths; no background service/store or duplicate
  registry; no live behavioral/paid evaluation.

## Acceptance Criteria

1. Pure `activation.ts` validates exact plan digest + explicit `--yes` and
   non-blocking/conflict-free plan; computes deterministic project-local
   create-link/replace-managed apply transactions, preimage backup, postimage
   expectation and receipt/rollback plans; refuses stale/missing digest/missing
   yes/conflicts/unmanaged/unknown/escaping paths; idempotent repeat and
   skip-only no-op; rollback requires matching postimage and restores only
   applied/replaced managed targets; effect-free/digest-stable tests cover
   positive/negative paths and no new state machine.
2. `scripts/lib/activation-io.mjs`, `scripts/activation-apply.mjs` and
   `scripts/activation-rollback.mjs` implement real project-local symlink
   apply/rollback with realpath containment, atomic backup/receipt writes and
   symlink operations, preimage backup before writes, auto-restore on failure,
   duplicate/idempotent apply, drift-refusing rollback/no-op, unmanaged/conflict
   preservation and no writes/removals outside project native roots/state;
   tests use temp repos/projects to prove creates/replacements/backup/receipt/
   rollback/failure/path-safety/global non-mutation.
3. `bin/peritia.mjs` statically dispatches `activation apply`/`rollback` with
   wrapper-owned help/usage exit-2 behavior and preserved `activation plan` and
   CLI0-CLI4 parity; documented exit codes are tested: apply 0 applied/no-op,
   1 refused/stale/conflict/failure, 2 usage/read/parse; rollback 0
   restored/no-op, 1 missing/drift/failure, 2 usage/read/parse; JSON/text
   deterministic with fixed `--created-at`; no shell/model/network/global
   mutation.
4. README/getting-started/CLI/profile docs/capabilities/service blueprint and
   capability-transparency checker/tests truthfully mark project-local
   activation apply/rollback available and installer/registry/tarball/npm/#70
   planned; `docs/analysis/profiles/activation.md` and
   `docs/evals/activation-apply.md` record protocol, exact commands/results,
   backup/receipt/drift/limits. Only the 20 declared files change; listed
   tests, full lib tests, typecheck, boundaries, `check-evidence`,
   `spec-check` and transparency pass.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST add explicit authorized project-local
  activation apply/rollback over the existing profile v1 resolver plan. It MUST
  require exact `--plan-digest` plus `--yes` and refuse stale/mismatched/
  blocking/conflict plans with zero writes. It MUST write a preimage backup
  before any mutation and an apply receipt, preserve unmanaged/unknown/
  preserved targets, and allow only exact project-local native roots.
  It MUST make repeat apply idempotent and rollback verify postimage then
  remove/restore only applied/replaced managed targets, refusing drift with no
  removals. It MUST auto-restore partial apply failures, keep pure helpers
  effect-free and scripts thin/no shell, and preserve `activation plan`/CLI
  parity. It MUST update docs/claims truthfully and record model-free evidence.
  It MUST NOT touch global/personal roots, installer/registry/tarball/npm/#70,
  unmanaged files, new runtime dependency/skill/model/network/paid draw/schema/
  policy/CI/tag. It SHOULD reuse existing resolver/model/first-run helpers and
  accepted glossary terms (Activation, Capability profile, Approval, Apply
  receipt, Preimage, Change plan).
- Entities: Activation, Capability profile v1, Approval (`--plan-digest` +
  `--yes`), Change plan/plan digest, Preimage/backup, Apply receipt, managed
  ownership, project-local native host roots, symlink create/replace, rollback/
  restore/drift refusal, idempotent no-op, auto-restore failure, receipt/backup
  paths `.peritia/activation/{backup,receipt}.json`, CLI exit codes.
- Approach: Inspect `src/capabilities/profiles/{model,resolver,first-run}.ts`,
  `scripts/capability-profile.mjs`, `scripts/profile-init.mjs`, `bin/peritia.mjs`,
  CLI/transparency tests/docs; define pure apply/rollback helpers; add thin
  observation/transaction scripts and wrapper dispatch; update docs/claims and
  evidence; run all gates.
- Structure: `src/capabilities/profiles/activation.ts`,
  `scripts/lib/activation-io.mjs`, `scripts/activation-apply.mjs`,
  `scripts/activation-rollback.mjs`, `scripts/capability-profile.mjs` (shared
  observation), `scripts/lib/activation.test.mjs`,
  `scripts/lib/cli.test.mjs`, `bin/peritia.mjs`, README/getting-started/CLI/
  profile/activation/capabilities/service-blueprint docs,
  capability-transparency checker/tests/script, `docs/evals/activation-apply.md`,
  this spec. No changes to resolver/model semantics, existing scripts, evidence
  contracts/schema or frozen artifacts.
- Operations: Step 1 test red for pure apply/rollback model and CLI temp-repo
  create/replace/unmanaged/conflict/stale/approval/idempotence/backup/receipt/
  rollback/drift/failure/escape cases. Step 2 implement `activation.ts` pure
  helper/types/validation/digests/rollback planning. Step 3 implement
  `activation-io.mjs` path observation/containment/transactional backup/
  receipt/symlink apply/rollback and thin apply/rollback scripts; expose
  `bin/peritia.mjs` dispatch/help. Step 4 update README/getting-started/CLI/
  profile/capabilities/service-blueprint/capability-transparency/tests; write
  protocol/evidence docs; update spec Results/status implemented; run listed
  gates and `spec-check --base HEAD~1`; confirm only 20 files changed.
- Norms: Pure domain vs explicit effects per `docs/architecture.md`; Node 24
  ESM strict TS for new shared domain logic; deterministic model-free evidence;
  truthful availability claims; honest latest-receipt/backup limits; local
  Conventional Commit, no push.
- Safeguards: Never mutate global/personal roots or `.agents`; never overwrite/
  remove unmanaged files/symlinks or borrow unmanaged paths; never follow
  symlinked state/host roots outside project; no shell/network/model/paid draw/
  runtime dependency/schema/policy/CI/tag; restore temp projects/files; no
  signing/PKI/sandbox claim; preserve CLI0-CLI4 and existing plan behavior.
- Tests: pure apply validation/approval/digest/plan/transaction/backup/receipt/
  rollback/idempotence/path safety/digest determinism; temp project integration
  create-link/replace-managed/unmanaged preserve/conflict/unknown/escape/stale/
  missing/or invalid approval; backup-before-write/apply-receipt/created-at
  deterministic; repeat apply no-op/skip-only no-op; rollback restore/remove/
  repeat no-op/drift-refuse/missing receipt; mid-apply failure auto-restore;
  wrapper help/usage/parity; transparency checker/tests; full lib tests,
  typecheck, boundaries, check-evidence, spec-check.

## Results

Implemented the authorized project-local activation apply/rollback slice over
the existing Capability profile v1 resolver plan.

- **Pure model (`src/capabilities/profiles/activation.ts`).** Strict TypeScript,
  effect-free (no fs/process/clock/random/network/model; only `node:crypto` over
  caller data): exact plan-digest + `--yes` approval validation, current
  resolution non-blocking/conflict-free validation before any idempotent no-op
  (stale digests after profile/state changes refuse), exact project-local
  native-root target checks, deterministic `create-link`/`replace-managed`
  transactions with managed ownership proof from prior receipt/backup, preimage
  backup data, postimage expectations, schema `1.0.0` apply receipt with stable
  digest, idempotent repeat/skip-only no-op, and postimage-verified rollback
  planning with drift refusal and repeat no-op.
- **Shared observation + effect adapter + CLIs.** `scripts/capability-profile.mjs`
  (read-only plan) and `scripts/lib/activation-io.mjs` share one observation/
  managed-ownership model (`readActivationObservation`), so public
  `peritia activation plan --json` digests exactly match apply for fresh,
  replace-managed and repeat flows while plan stays read-only. The adapter
  performs lstat/realpath containment (refusing symlinked state/host-root
  escapes), observes profile/index/skills/targets and prior state, rejects
  malformed/null prior receipt/backup as exit 2 (missing rollback receipt stays
  exit 1), writes atomic `.peritia/activation/backup.json` with unique exclusive
  temp files before mutation (never deleting unmanaged temp-collision entries),
  creates/replaces symlinks via unique temp+rename inside exact native project
  roots, writes atomic `.peritia/activation/receipt.json`, auto-restores
  mid-apply failures with a failure receipt, preserves unmanaged/conflict/
  preserved targets and global roots, and rolls back only applied/replaced
  managed targets (drift refuses with no removals). Thin
  `scripts/activation-apply.mjs` and `scripts/activation-rollback.mjs` validate
  argv/timestamps, emit deterministic text/JSON and map exits 0/1/2 per
  contract.
- **Wrapper.** `bin/peritia.mjs` statically dispatches `activation apply` and
  `activation rollback` with wrapper-owned help/usage exit 2 without a child,
  preserves `activation plan` and CLI0–CLI4 parity, and adds no shell/flag
  rewriting/JSON envelope/write behavior.
- **Tests.** `scripts/lib/activation.test.mjs` (17 tests) covers pure model and
  temp-project integration: fixed `--created-at` backup/receipt, create/replace
  managed, unmanaged preserve, conflict/unknown, stale/missing approval and old
  digest after blocking/conflict change, escape/symlink refusal (project,
  outside and isolated HOME snapshots unchanged), repeat apply and skip-only
  no-ops, shared plan->apply/replace/repeat digest flow, backup-before-write
  ordering, injected mid-apply failure auto-restore, rollback restore/remove/
  no-op/drift-refusal/missing/malformed/null/failed/backup-mismatch, temp
  collision preservation and fresh rollback. `scripts/lib/cli.test.mjs`
  (24 tests) adds wrapper help/usage/dispatch and direct-vs-wrapper parity with
  fixed timestamps; `scripts/lib/capability-transparency.test.mjs` (11 tests)
  covers delivered activation apply/rollback claims while rejecting unqualified
  planned terms.
- **Docs/claims/evidence.** Added `docs/analysis/profiles/activation.md`
  (approval, preimage backup, schema `1.0.0` receipt, managed ownership,
  idempotence, auto-restore, rollback drift verification, latest-receipt
  limits) and `docs/evals/activation-apply.md` (exact model-free commands,
  results and limits). Updated README, getting-started, CLI, profile README,
  capabilities, service blueprint, capability-transparency checker/tests/script
  truthfully: explicit project-local activation apply/rollback available;
  sync/installer/registry/distribution/npm-tarball/native adapters/#70/contextual
  automatic activation remain planned/not available.
- **Gates (worktree).** `node --test scripts/lib/activation.test.mjs` 17/17;
  `node --test scripts/lib/cli.test.mjs` 24/24; `node --test
  scripts/lib/capability-transparency.test.mjs` 11/11; `node
  scripts/check-capability-transparency.mjs` ok over 6 documents; `npx tsc
  --noEmit` no errors; `npm run --silent boundaries` 0 violations (119 modules,
  357 dependencies); `node --test scripts/lib/*.test.mjs` 448/448; `node
  scripts/check-evidence.mjs` 6 documents, 0 errors; `node
  scripts/validate-skills.mjs --root skills` all clear (18 skills); `node
  scripts/eval.mjs check --root skills` 137 cases staged (135 runnable, 2
  manual); `node scripts/spec-check.mjs --spec
  docs/specs/active/SPEC-0176-activation-apply-rollback.md --base f27f2d2`
  contract holds with the branch diff touching exactly the 20 declared files;
  on the fix commit `--base HEAD~1` also exits 0 with only
  `files-declared-untouched` warnings for declared files untouched by that
  commit (no errors or undeclared files). No live host session,
  paid/model draw, network call, shell invocation, global root mutation,
  installer/registry/tarball/npm/#70 or runtime dependency was introduced.
