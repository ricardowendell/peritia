---
id: SPEC-0202
title: Evidence review collector and store IO typed adapters
status: implemented
priority: high
milestone: V2.29.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-228
profile: refactor
created_at: 2026-12-19
updated_at: 2026-12-19
source_docs:
  - backlog/tasks/task-228 - evidence-review-collector-and-store-IO-typed-adapters.md
  - 'https://github.com/ricardowendell/peritia/issues/121'
  - docs/specs/active/SPEC-0201-assurance-review-gate-and-implementation-receipt-pure-typed-predicates.md
  - docs/specs/active/SPEC-0199-activation-typed-effect-adapters-and-independent-differential-oracle.md
  - docs/architecture.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - docs/decisions/ADR-0010-project-local-evidence-store.md
  - docs/evals/evidence-store.md
  - docs/evals/evidence-context.md
  - scripts/lib/review-collector.mjs
  - scripts/lib/review-collector.test.mjs
  - scripts/lib/evidence-store-io.mjs
  - scripts/lib/evidence-store-io.test.mjs
  - scripts/lib/review-gate.mjs
  - scripts/lib/evidence-context.mjs
  - src/capabilities/evidence/context.ts
  - src/capabilities/evidence/store.ts
  - src/adapters/activation/filesystem.ts
  - .dependency-cruiser.mjs
depends_on:
  - SPEC-0201-assurance-review-gate-and-implementation-receipt-pure-typed-predicates
  - SPEC-0199-activation-typed-effect-adapters-and-independent-differential-oracle
blocks: []
files:
  - src/adapters/evidence/git-observation.ts
  - src/adapters/evidence/filesystem-io.ts
  - src/adapters/evidence/store-io.ts
  - scripts/lib/review-collector.mjs
  - scripts/lib/evidence-store-io.mjs
  - .dependency-cruiser.mjs
  - scripts/lib/evidence-adapter-domains.test.mjs
  - docs/evals/evidence-adapter-migration.md
  - docs/specs/active/SPEC-0202-evidence-review-collector-and-store-io-typed-adapters.md
tests:
  - node --test scripts/lib/evidence-adapter-domains.test.mjs
  - node --test scripts/lib/review-collector.test.mjs
  - node --test scripts/lib/evidence-store-io.test.mjs
  - node --test scripts/lib/evidence-adapter.test.mjs
  - node --test scripts/lib/evidence-context.test.mjs
  - node --test scripts/lib/evidence-store.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0202-evidence-review-collector-and-store-io-typed-adapters.md --base HEAD~1
---

# SPEC-0202: Evidence review collector and store IO typed adapters

> **V2.29.0 bounded slice.** Deliver #121 slice C2: migrate review collector Git/filesystem observation and project-local evidence store IO into bounded typed adapters under `src/adapters/evidence/` behind compatibility `review-collector.mjs` and `evidence-store-io.mjs`. Preserve bounded reads/writes/output/timeouts, Git subject observation, fault seams, path safety, storage format, authority and direct/stored behavior; keep context/query rendering pure and separate. No new storage format, DB/network/dependency/package/CI change.

## Purpose

After pure evidence/assurance contracts and adapters are separated, the collector and store IO modules still combine effects and orchestration in large legacy `.mjs` files. Slice C2 moves those effects into explicit typed adapters with narrow boundaries and bounded resource/fault behavior while preserving the existing compatibility exports, storage format and negative safety fixtures. Context/query rendering in `src/capabilities/evidence/context.ts` remains pure and separate; no new database/daemon/network/format is introduced.

## User Outcome

Review collector and evidence store IO effects are implemented in strict typed adapters (`git-observation`, `filesystem-io`, `store-io`) with bounded reads/writes/timeouts/fault detection and explicit unknown/refused states; compatibility modules preserve existing exports/tests/behavior/storage format/authority/direct-stored equivalence; adapter direction rules and fault-domain tests prove boundedness, cleanup and no trust/format change; evidence documents exact results/limits.

## Scope

- The implementation MUST migrate review collector Git/subprocess observation and filesystem scanning into `src/adapters/evidence/git-observation.ts` and `src/adapters/evidence/filesystem-io.ts`, and project-local evidence store filesystem read/write/lock/publication/cleanup effects into `src/adapters/evidence/store-io.ts`, as strict Node 24 erasable TypeScript with explicit bounded reads/writes/output/timeouts/fault outcomes and no unapproved built-ins/dependencies.
- The implementation MUST preserve `scripts/lib/review-collector.mjs` and `scripts/lib/evidence-store-io.mjs` as compatibility interfaces preserving current exports/semantics, exact storage format/version/layout/path containment/no-clobber/fsync/conflict/incomplete/unsupported outcomes, Git subject observation/working-tree/ignored/config semantics, explicit error/refusal states and direct/stored behavior; context/query rendering in `src/capabilities/evidence/context.ts` must stay pure and unchanged.
- The implementation MUST enforce/enable strict capability-to-adapter dependency direction and adapter allowed effect boundaries in `.dependency-cruiser.mjs` without weakening existing rules/debt, and add `scripts/lib/evidence-adapter-domains.test.mjs` proving bounded reads/outputs/timeouts, fault seams, path/symlink/traversal containment, corrupt/missing/truncated/conflict/unsupported handling, Git observation semantics, wrapper parity and cleanup using isolated temp fixtures.
- The implementation MUST keep existing `review-collector.test.mjs`, `evidence-store-io.test.mjs`, `evidence-adapter.test.mjs`, `evidence-context.test.mjs`, `evidence-store.test.mjs` and downstream CLI/context tests green without editing/weakening them, and preserve all #107/enforced negative fixtures and authority/no-trust-uplift guarantees.
- The implementation MUST create `docs/evals/evidence-adapter-migration.md` with exact model-free commands/results/counts, adapter/module/import map, fault/bounds/Git/format/negative outcomes, compatibility and cleanup evidence, measured cost where useful and honest observed-versus-unverified limits; no sandbox/offline/format/security claim beyond observations may be made.
- The implementation MUST NOT change storage format/version/schema/authority/CLI/exit/output/query-rendering semantics, add a database/daemon/network/CAS/index/runtime or dev dependency/package script/CI/bundler, edit historical evidence/specs/ADRs/`docs/README.md`, or change files outside the nine declared files.
- The implementation SHOULD record residual same-user/no-sandbox/fault-seam limits and remaining collector/store hotspots for the end-to-end journey and property-storage slices.

## Non-Goals

- Out of scope: code/runtime changes beyond the declared files, new policy or authority layers, unapproved dependencies or package scripts/CI/bundler, schema/storage/format/authority/CLI behavior changes, D4/D6/D7/D8/D9/D10/D11 publication unless explicitly declared, historical evidence/spec/ADR/run rewrites, `docs/README.md` edits, global/real-project mutation, paid/model/network runtime draws or tags.
- Deferred items named in the slice scope remain queued for later approved specs and carry no approval in this spec.

## Acceptance Criteria

1. Typed Git/filesystem/store IO adapters exist with bounded resource/fault handling and explicit refusal/unknown states; capability/context rendering stays pure and separate.
2. Compatibility wrappers preserve collector/store exports, storage format/authority/direct-stored behavior and all existing safety/negative tests; new adapter-domain tests prove bounds/fault/Git/containment/cleanup and boundary rules pass.
3. Evidence page records exact commands/results/counts/module maps/fault outcomes/cost and honest limits without overclaiming sandbox/format/security properties.
4. Only the nine declared files change; no storage format/schema/authority/CLI/dependency/package/CI/history/docs README edit or global/paid draw.
5. All declared gates pass, spec-check holds and the adapted collector/store IO is ready for the end-to-end journey and storage property/mutation slices.

## Open Questions

None.

## Results

Implemented model-free in the SPEC-0202 worktree on base commit
`f128ede11546444c72b2fc8255355f5819f7392f` (`2026-12-19`; host
`Ricardos-MacBook-Pro.local`, macOS `27.2.1`, Darwin arm64 kernel `27.2.0`,
Node `v24.22.3`, npm `11.19.1`, Git `2.56.1`, pinned `typescript@7.0.2`,
`@types/node@24.19.5`, `dependency-cruiser@18.9.1`, `@swc/core@1.16.31`,
runtime `commander@15.1.0` unchanged). Exactly the nine declared files changed;
no storage format/version/layout/schema/authority/CLI/exit/output/query-
rendering change, dependency/package/lockfile/script/CI/policy change,
historical evidence/spec/ADR/`docs/README.md` rewrite, global/real-project
mutation, paid/model/network draw, push or tag. No blockers.

- **Typed effect adapters (3 new):** strict Node 24 erasable TypeScript under
  `src/adapters/evidence/`: `filesystem-io.ts` (284 lines; bounded chunked file
  reads 50 MiB cap, symlink target 64 KiB cap, lstat/realpath/containment,
  `EFBIG`/`EINVAL` error class, symlink/traversal/disappearing-entry
  observation), `git-observation.ts` (1,536 lines; single `spawnSync` boundary
  with no shell, locale `C`, 120 s timeout and bounded buffers, exact NUL path
  handling and code-unit ordering, working-tree/ignored/gitlink scans,
  commit/diff resolution, bounded check execution with explicit
  timeout/overflow/signal/spawn/nonzero outcomes, spec parsing and ReviewPacket
  collection), and `store-io.ts` (3,852 lines; root observation through git-
  observation, contained put/get/resolve/list, bounded reads/list bounds,
  immutable exclusive-temp + fsync + no-clobber link + parent-fsync publication
  and truthful rollback, corrupt/missing/unsupported/incomplete/conflict
  outcomes, explicit-approval cleanup/migration/gitignore planners and
  mutation, review packet publication/load with digest/lineage checks). Import
  graph is acyclic; only `git-observation.ts` imports `node:child_process`; no
  scripts/bin/CLI/skills/eval-lab/network/package dependency; pure capabilities
  and `src/capabilities/evidence/context.ts` are unchanged and effect-free.
- **Compatibility facades:** `scripts/lib/review-collector.mjs` (28 lines) is a
  zero-behavior re-export preserving all 17 existing exports/functions/frozen
  constants; `scripts/lib/evidence-store-io.mjs` (31 lines) preserves all 18
  existing exports/functions. Every wrapper value is reference-identical to the
  typed adapter binding; no old implementation or duplicate logic remains.
  Existing callers/CLIs/tests keep the same paths, signatures, return/error
  shapes, ordering, storage format/version/layout, digests and authority.
- **Boundary rules:** `.dependency-cruiser.mjs` preserves all 12 prior strict
  error rules, debt exceptions, options and `capability-purity` (capabilities
  still cannot import adapters) and adds a 13th strict rule
  `evidence-git-observation-effects` restricted to
  `src/adapters/evidence/git-observation.ts` (allows `node:child_process` plus
  the existing allowed built-ins only there). `adapter-purity.from.path` stays
  `^src/adapters/` and its `to.pathNot` list is unchanged; only `from.pathNot`
  excludes the single git-observation adapter. Unmodified
  `scripts/lib/typescript-migration-rules.test.mjs` remains 7/7.
- **Domain tests:** `scripts/lib/evidence-adapter-domains.test.mjs` (1,403
  lines, 9 model-free tests, isolated OS-temp fixtures removed/asserted) proves
  facade exactness/static purity, bounded reads/links/subprocess/timeouts/
  signals/overflow/spawn faults, path/symlink/traversal/containment,
  corrupt/missing/truncated/conflict/unsupported/incomplete/refusal outcomes,
  Git subject/working-tree/ignored/locale behavior in temp repos, wrapper and
  direct-stored parity with no trust uplift, approval/stale revalidation and
  cleanup/migration/gitignore safety, pinned dependency-cruiser positive/
  negative boundary fixtures, zero temp leftovers and no repository `.peritia`
  mutation.
- **Evidence page:** `docs/evals/evidence-adapter-migration.md` records exact
  model-free commands/results/counts, module/import/export map with line/byte/
  SHA-256 values, legacy-to-adapter size comparison, frozen test/oracle hashes,
  bounds/fault/Git/format/negative/wrapper outcomes, #116-style 7-sample
  single-host import overhead samples (no threshold/performance claim), honest
  observed-versus-unverified limits, residual hotspots and rollback boundaries.

**Gates observed (all exit 0):** `node --test
scripts/lib/evidence-adapter-domains.test.mjs` (9/9), `node --test
scripts/lib/review-collector.test.mjs` (22/22), `node --test
scripts/lib/evidence-store-io.test.mjs` (19/19), `node --test
scripts/lib/evidence-adapter.test.mjs` (3/3), `node --test
scripts/lib/evidence-context.test.mjs` (20/20), `node --test
scripts/lib/evidence-store.test.mjs` (24/24), `node --test
scripts/lib/review-gate.test.mjs` (15/15), `node --test
scripts/lib/review-integration.test.mjs` (9/9), `node --test
scripts/lib/typescript-migration-rules.test.mjs` (7/7), `node --test
scripts/lib/*.test.mjs` (688/688, 0 fail), `node --test
scripts/lib/evals/*.test.mjs` (575/575), `node --test
skills/bootstrap-project-harness/scripts/*.test.mjs` (90/90), `node
scripts/check-sensor-parity.mjs` (2/2), `npx tsc --noEmit` (no errors), `npm
run --silent boundaries` (162 modules, 524 dependencies, no violations),
`node scripts/check-docs-assurance.mjs` (0 errors/0 warnings), `node
scripts/check-capability-transparency.mjs` (6 docs), `node
scripts/check-catalog.mjs` (15 checks/4 profiles/7 intentional differences),
`node scripts/check-evidence.mjs` (0 errors/0 warnings), `node
scripts/validate-skills.mjs --root skills` (18 SKILL.md all clear), `node
scripts/eval.mjs check --root skills` (137 cases: 135 runnable, 2 manual,
135 staged, no findings), `git diff --check` (clean), and this spec's
`spec-check --base HEAD~1` (exit 0; 0 errors; 2 pre-existing
`depends_on-asymmetric` warnings because dependency specs SPEC-0201 and
SPEC-0199 do not list this spec in `blocks:`; diff is exactly the nine declared
files). Residual limits are
recorded in the evidence page (macOS-only execution, 50 MiB/64 KiB/120 s caps
not exercised at their full defaults and Git timeout/signal/ENOBUFS branches
not forced, no power-loss/sandbox/hostile same-user/network-filesystem proof,
no storage format/performance/security improvement claim, store-io/git-
observation remain large hotspots; end-to-end journey and property-storage
slices remain future work).

## Prompt Notes

- **Entities:** Review collector and evidence store IO effects are implemented in strict typed adapters (`git-observation`, `filesystem-io`, `store-io`) with bounded reads/writes/timeouts/fault detection and explicit unknown/refused states; compatibility modules preserve existing exports/tests/behavior/storage format/authority/direct-stored equivalence; adapter direction rules and fault-domain tests prove boundedness, cleanup and no trust/format change; evidence documents exact results/limits.
- **Approach:** Read the declared source docs and current implementation, implement only this bounded slice, validate with isolated model-free fixtures and the declared gates, record exact evidence/results/limits, update this spec's Results and `status: implemented`, and commit locally without push or tag.
- **Norms:** Evidence over opinion; preserve compatibility, wire/digest/schema/authority/behavior contracts and existing tests; isolate temp fixtures, clean up, no global/real-project mutation, and distinguish observed from unverified claims.
- **Safeguards:** Never edit files outside the 9 declared files, change unapproved behavior/dependencies/policy/authority/CI, weaken tests, fabricate results/coverage/security claims, rewrite historical provenance, mutate global state or push/tag; stop and report a blocker rather than bypassing a hard constraint.
