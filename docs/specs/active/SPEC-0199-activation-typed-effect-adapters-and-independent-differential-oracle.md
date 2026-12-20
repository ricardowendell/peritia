---
id: SPEC-0199
title: Activation typed effect adapters and independent differential oracle
status: implemented
priority: high
milestone: V2.29.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-225
profile: refactor
created_at: 2026-12-19
updated_at: 2026-12-19
source_docs:
  - backlog/tasks/task-225 - activation-typed-effect-adapters-and-independent-differential-oracle.md
  - 'https://github.com/ricardowendell/peritia/issues/120'
  - docs/specs/active/SPEC-0198-activation-pure-strict-typescript-domain-decomposition.md
  - docs/analysis/architecture/activation-characterization.md
  - docs/evals/activation-characterization.md
  - scripts/lib/fixtures/activation-characterization.json
  - scripts/lib/activation-characterization.test.mjs
  - scripts/lib/activation.test.mjs
  - scripts/lib/activation-io.mjs
  - scripts/lib/activation-apply.mjs
  - scripts/lib/activation-rollback.mjs
  - scripts/lib/release-archive.mjs
  - scripts/lib/typescript-migration-rules.test.mjs
  - docs/analysis/architecture/typescript-migration-rules.md
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/analysis/profiles/activation.md
  - .dependency-cruiser.mjs
depends_on:
  - SPEC-0198-activation-pure-strict-typescript-domain-decomposition
blocks: []
files:
  - src/adapters/activation/observation.ts
  - src/adapters/activation/state-store.ts
  - src/adapters/activation/lock.ts
  - src/adapters/activation/filesystem.ts
  - src/adapters/activation/executor.ts
  - src/adapters/activation/recovery.ts
  - scripts/lib/activation-io.mjs
  - .dependency-cruiser.mjs
  - scripts/lib/typescript-migration-rules.test.mjs
  - docs/analysis/architecture/typescript-migration-rules.md
  - scripts/lib/activation-characterization.test.mjs
  - scripts/lib/fixtures/activation-characterization.json
  - scripts/lib/activation-adapter-parity.test.mjs
  - docs/evals/activation-adapter-migration.md
  - docs/specs/active/SPEC-0199-activation-typed-effect-adapters-and-independent-differential-oracle.md
tests:
  - node --test scripts/lib/activation-adapter-parity.test.mjs
  - node --test scripts/lib/activation-characterization.test.mjs
  - node --test scripts/lib/activation.test.mjs
  - node --test scripts/lib/first-run.test.mjs
  - node --test scripts/lib/cli.test.mjs
  - node --test scripts/lib/release-archive.test.mjs
  - node --test scripts/lib/typescript-migration-rules.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0199-activation-typed-effect-adapters-and-independent-differential-oracle.md --base HEAD~1
---

# SPEC-0199: Activation typed effect adapters and independent differential oracle

> **V2.29.0 bounded slice.** Deliver #120 slices 3-4: move activation effect implementation into bounded strict-TypeScript adapters under `src/adapters/activation/` behind the existing `activation-io.mjs` async/export contract, enforce pure/effect direction in dependency-cruiser, and prove parity with an independent differential oracle including fault/concurrency/interruption cases, raw digests/JSON/exits/filesystem snapshots and measured latency/cohesion. No semantic/format/UX/authority change.

## Purpose

With pure activation domain extracted, the remaining effect implementation in `activation-io.mjs` still mixes observation, lock/revalidation, durable state writes, symlink mutation, compensation and orchestration. Slice 3 moves bounded effects into explicit typed adapters while keeping the legacy module as a compatibility facade. Slice 4 runs the same independent characterization oracle against base and migrated behavior, including real fault/interruption/concurrent-writer cases, comparing raw outputs/digests/filesystem/latency and reporting cohesion/change-impact improvements and residual limits without inventing architecture claims.

## User Outcome

Activation effects are implemented in typed `src/adapters/activation/` modules with narrow explicit effects, `scripts/lib/activation-io.mjs` remains a stable compatibility wrapper preserving exports/async contract, pure capability/adapter boundaries are enforced, all existing safety/CLI/archive tests pass, and an independent differential oracle plus evidence documents exact behavioral parity, residual limitations, measured timings and cohesion/change impact.

## Scope

- The implementation MUST move bounded activation effect implementation into strict Node 24 erasable TS adapters under `src/adapters/activation/{observation,state-store,lock,filesystem,executor,recovery}.ts` while keeping `scripts/lib/activation-io.mjs` as a compatible re-export/async facade whose exports, signatures, promises, error shapes, ordering and behaviors remain unchanged for all current callers.
- The implementation MUST preserve path-chain/revalidation safety, durable temp/file-fsync/rename/parent-fsync ordering and unsupported-durability reporting, cooperative exclusive locking/stale-owner reclaim/no-clobber restore, verified compensation/observed recovery, explicit unknown/refused states and authority preconditions; no storage/transaction logic may be shared with evidence unless equivalence is proven.
- The implementation MUST update `.dependency-cruiser.mjs` with strict error rules for the pure capability/adapter direction (adapters may import pure capabilities/kernel/allowed built-ins; capabilities/CLI direction cannot import adapters/effects/skills/scripts inappropriately) and update the TypeScript migration guardrail/doc baseline for the approved `src/adapters` target layout while preserving existing rules, explicit debt edges and positive/negative evidence.
- The implementation MUST update `scripts/lib/activation-characterization.test.mjs`/fixture to follow the adapter/module layout without rewriting historical frozen wire/behavior provenance, and MUST add `scripts/lib/activation-adapter-parity.test.mjs` with independent old/base-vs-new/differential oracles covering representative plan/apply/rollback/doctor/idempotent/refused flows plus fault cases (SIGKILL/interruption where observable via existing hooks/temp subprocess, concurrent lock, parent swap/symlink escape, partial restoration, ENOSPC/permissions/unsupported durability, corrupt/missing/unsupported state, stale receipt, unmanaged targets), asserting raw normalized digests/JSON/exit/stdout/stderr/filesystem snapshots and cleanup.
- The implementation MUST create `docs/evals/activation-adapter-migration.md` with exact model-free commands/results/counts, base-vs-new differential outcomes, raw startup/timing samples under the existing #116 protocol (host/platform/Node/npm/version/no threshold), archive/smoke compatibility, cohesion/change-impact observations, residual limits and observed-versus-unverified statements; no guarantee beyond what was measured may be claimed.
- The implementation MUST NOT change activation schema/version/field order/digests/authority/CLI/help/output/defaults, change other command families, add runtime/dev dependencies or package scripts/CI/bundler, weaken existing tests, rewrite historical evidence/specs/ADRs/`docs/README.md`, leave temp fixtures, or change files outside the 15 declared files.
- The implementation SHOULD keep adapters narrowly scoped so module responsibilities/import graph are clearer than the legacy adapter, document any remaining hotspots, and record explicit rollback/revert boundaries for the migration in evidence.

## Non-Goals

- Out of scope: code/runtime changes beyond the declared files, new policy or authority layers, unapproved dependencies or package scripts/CI/bundler, schema/storage/format/authority/CLI behavior changes, D4/D6/D7/D8/D9/D10/D11 publication unless explicitly declared, historical evidence/spec/ADR/run rewrites, `docs/README.md` edits, global/real-project mutation, paid/model/network runtime draws or tags.
- Deferred items named in the slice scope remain queued for later approved specs and carry no approval in this spec.

## Acceptance Criteria

1. Strict typed activation adapters exist and `activation-io.mjs` preserves its complete exported/async compatibility contract; pure/adapter direction rules are enforced with positive/negative boundary evidence.
2. Updated characterization plus new differential/parity tests and existing activation/first-run/CLI/archive tests pass, covering representative flows and independent fault/interruption/concurrency/path/state cases with raw digest/JSON/exit/filesystem parity.
3. Differential oracle and #116-protocol raw timing/cohesion/change-impact evidence page is reproducible and honest about limits/unverified cases; no performance/behavior claim is fabricated.
4. Only the 15 declared files change; no schema/authority/UX/behavior/other-command change, dependency/package/CI, history rewrite, docs README edit or global/paid draw.
5. All declared gates pass, spec-check holds and the result establishes migrated activation effects for later evidence/property slices.

## Open Questions

None.

## Results

Implemented model-free in the SPEC-0199 worktree on base commit
`c54c2948adba61239779ad535cc71f9d3d63c48d` (`2026-12-19`; host
`Ricardos-MacBook-Pro.local`, Darwin arm64 kernel `27.2.0`, Node `v24.22.3`,
npm `11.19.1`, pinned `typescript@7.0.2`, `@types/node@24.19.5`,
`dependency-cruiser@18.9.1`, `@swc/core@1.16.31`, runtime `commander@15.1.0`).
Exactly the 15 declared files changed; no schema/version/field-order/digest/
authority/refusal/CLI/help/output/behavior change, dependency/package/lockfile/
script/CI/policy change, historical evidence/spec/ADR/`docs/README.md` rewrite,
storage sharing with evidence, global/real-project mutation, paid/model/network
draw, push or tag. No blockers.

- **Typed effect adapters (6 new):** strict Node 24 erasable TypeScript under
  `src/adapters/activation/{observation,state-store,lock,filesystem,executor,recovery}.ts`
  (4,737 lines / 156,151 bytes total; narrow effects: read-only observation;
  durable state writes; guard/exclusive lock/reclaim; path-chain/revalidation/
  symlink writes; compensation/interrupted-journal recovery; orchestration/
  result envelopes/formatters). Imports only pure activation/model/resolver
  capabilities plus allowed Node built-ins (`crypto`, `fs`, `os`, `path`,
  `url`); acyclic graph; no scripts/bin/CLI/skills/eval lab/network/
  child_process/package dependency. No storage/transaction logic shared with
  evidence.
- **Compatibility facade:** `scripts/lib/activation-io.mjs` is a 28-line /
  1,000-byte zero-behavior re-export facade preserving all 10 existing runtime
  exports (2 error classes + 8 functions), signatures, async/Promise contract,
  error class identity, hook seams, ordering and behavior for existing callers/
  wrappers/tests. Legacy baseline (3,874 lines / 132,460 bytes) remains frozen
  under fixture `baseline.historical.ioAdapter`.
- **Boundary rules:** `.dependency-cruiser.mjs` preserves all 11 prior strict
  error rules (9 SPEC-0192 baseline + `capability-purity` + `cli-library-
  confinement`) and explicit debt exceptions/options, and adds strict
  `adapter-purity` for `src/adapters/` (allows adapters, pure capabilities,
  kernel and `crypto`/`fs`/`os`/`path`/`url` built-ins; forbids CLI/scripts/
  bin/skills/eval lab/package/process/network). `typescript-migration-rules.
  test.mjs` approved-layout check now permits `src/adapters/**` and pins the
  new rule; `docs/analysis/architecture/typescript-migration-rules.md` snapshot
  updated to 31 current typed modules (6 adapters + 20 capability modules +
  4 CLI modules + 1 kernel) and 12 rules, with the 11 SPEC-0192 baseline typed
  modules and 11 pre-existing boundary rules preserved.
- **Characterization oracle:** `scripts/lib/activation-characterization.test.mjs`
  and `scripts/lib/fixtures/activation-characterization.json` track the current
  barrel/10 pure modules/6 adapters/facade layout/hashes/imports while
  preserving `baseline.historical.activation` and the old io baseline plus all
  frozen `snapshots`/`wireContract`/`runtimeExports` byte-for-byte; 8/8 pass.
- **Independent parity/differential oracle:** `scripts/lib/activation-adapter-
  parity.test.mjs` (8 tests, model-free, isolated OS-temp fixtures cleaned up)
  adds an independent facts/observer + canonical-JSON SHA-256 digest oracle,
  pure-resolver plan comparison, frozen normalized exit/stdout/stderr/JSON/
  artifact/filesystem snapshots covering plan/apply/doctor/idempotent/rollback,
  refusals, corrupt/future/stale/missing/unsafe state, unmanaged preserve/
  conflict, ENOSPC/EACCES before mutation, mid-apply interruption, compensation
  and partial-rollback restoration failures, parent swap/symlink escape, real
  SIGKILL child interruption + stale-lock reclaim, concurrent holder subprocess
  `lock-busy` refusals, and positive/negative pinned dependency-cruiser
  `adapter-purity`/`capability-purity` fixtures. Base-vs-new differential
  (temp `git archive c54c294` source, 7 behavior tests each side) passed 7/7
  old and 7/7 new with identical normalized snapshot payload (126,838 bytes,
  SHA-256 `742d1feb14877d19ba2687cb8e8e2b900965776ec0f6b4c25cc42147175a05bc`);
  permanent test uses embedded frozen snapshots, not git history.
- **Evidence page:** `docs/evals/activation-adapter-migration.md` records exact
  model-free commands/results/counts, archive/smoke compatibility, base-vs-new
  differential method/outcomes, module/import/line-count/cohesion/change-impact
  map, rollback/revert boundaries, raw single-host #116-protocol timing samples
  (host/platform/Node/npm/tool versions, 7 samples/scenario, no threshold) and
  observed-versus-unverified limits/hotspots.

**Gates observed (all exit 0):** `node --test scripts/lib/activation-adapter-parity.test.mjs`
(8/8), `node --test scripts/lib/activation-characterization.test.mjs` (8/8),
`node --test scripts/lib/activation.test.mjs` (48/48),
`node --test scripts/lib/first-run.test.mjs scripts/lib/cli.test.mjs scripts/lib/release-archive.test.mjs`
(62/62), `node --test scripts/lib/typescript-migration-rules.test.mjs`
(7/7), `node --test scripts/lib/*.test.mjs` (50 files, 660/660 pass, 0 fail),
`npx tsc --noEmit` (exit 0, no diagnostics), `npm run --silent boundaries` (no violations;
155 modules, 505 dependencies), `node scripts/check-docs-assurance.mjs` (0
errors/0 warnings), `node scripts/check-capability-transparency.mjs` (6 docs),
`node scripts/check-catalog.mjs` (15 checks/4 profiles/7 intentional
differences, 0 errors/warnings), `node scripts/check-evidence.mjs` (0 errors/
0 warnings), `node scripts/validate-skills.mjs --root skills` (18 SKILL.md all
clear), `node scripts/eval.mjs check --root skills` (137 cases: 135 runnable,
2 manual, 135 staged, no findings), `node --test scripts/lib/evals/*.test.mjs`
(575/575), `node --test skills/bootstrap-project-harness/scripts/*.test.mjs`
(90/90), `node scripts/check-sensor-parity.mjs` (2/2), `npm run --silent
release:check` (consumer smoke ok, 17 checks, isolated HOME unchanged,
workspace cleaned), `git diff --check`, and this spec's `spec-check --base
HEAD~1` (exit 0, 0 errors; one `depends_on-asymmetric` warning because
SPEC-0198 does not list SPEC-0199 in `blocks:`; diff is exactly the 15 declared
files). Residual limits are recorded in the evidence page
(macOS-only execution, unsupported parent-fsync branch not forced, no
power-loss/hostile-race/sandbox/distributed-lock proof, noisy 7-sample
single-host timings with no threshold/speedup claim, executor/lock remain
largest hotspots, total lines/bytes grew due to strict types/comments).

## Prompt Notes

- **Entities:** Activation effects are implemented in typed `src/adapters/activation/` modules with narrow explicit effects, `scripts/lib/activation-io.mjs` remains a stable compatibility wrapper preserving exports/async contract, pure capability/adapter boundaries are enforced, all existing safety/CLI/archive tests pass, and an independent differential oracle plus evidence documents exact behavioral parity, residual limitations, measured timings and cohesion/change impact.
- **Approach:** Read the declared source docs and current implementation, implement only this bounded slice, validate with isolated model-free fixtures and the declared gates, record exact evidence/results/limits, update this spec's Results and `status: implemented`, and commit locally without push or tag.
- **Norms:** Evidence over opinion; preserve compatibility, wire/digest/schema/authority/behavior contracts and existing tests; isolate temp fixtures, clean up, no global/real-project mutation, and distinguish observed from unverified claims.
- **Safeguards:** Never edit files outside the 15 declared files, change unapproved behavior/dependencies/policy/authority/CI, weaken tests, fabricate results/coverage/security claims, rewrite historical provenance, mutate global state or push/tag; stop and report a blocker rather than bypassing a hard constraint.
