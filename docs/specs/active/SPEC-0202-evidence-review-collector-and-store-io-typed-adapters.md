---
id: SPEC-0202
title: Evidence review collector and store IO typed adapters
status: ready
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

## Prompt Notes

- **Entities:** Review collector and evidence store IO effects are implemented in strict typed adapters (`git-observation`, `filesystem-io`, `store-io`) with bounded reads/writes/timeouts/fault detection and explicit unknown/refused states; compatibility modules preserve existing exports/tests/behavior/storage format/authority/direct-stored equivalence; adapter direction rules and fault-domain tests prove boundedness, cleanup and no trust/format change; evidence documents exact results/limits.
- **Approach:** Read the declared source docs and current implementation, implement only this bounded slice, validate with isolated model-free fixtures and the declared gates, record exact evidence/results/limits, update this spec's Results and `status: implemented`, and commit locally without push or tag.
- **Norms:** Evidence over opinion; preserve compatibility, wire/digest/schema/authority/behavior contracts and existing tests; isolate temp fixtures, clean up, no global/real-project mutation, and distinguish observed from unverified claims.
- **Safeguards:** Never edit files outside the 9 declared files, change unapproved behavior/dependencies/policy/authority/CI, weaken tests, fabricate results/coverage/security claims, rewrite historical provenance, mutate global state or push/tag; stop and report a blocker rather than bypassing a hard constraint.
