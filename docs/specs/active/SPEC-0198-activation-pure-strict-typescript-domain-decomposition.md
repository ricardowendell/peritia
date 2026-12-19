---
id: SPEC-0198
title: Activation pure strict TypeScript domain decomposition
status: implemented
priority: high
milestone: V2.29.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-224
profile: refactor
created_at: 2026-12-19
updated_at: 2026-12-19
source_docs:
  - backlog/tasks/task-224 - activation-pure-strict-TypeScript-domain-decomposition.md
  - 'https://github.com/ricardowendell/peritia/issues/120'
  - docs/analysis/architecture/activation-characterization.md
  - docs/evals/activation-characterization.md
  - scripts/lib/fixtures/activation-characterization.json
  - scripts/lib/activation-characterization.test.mjs
  - scripts/lib/activation.test.mjs
  - src/capabilities/profiles/activation.ts
  - src/capabilities/profiles/model.ts
  - src/capabilities/profiles/resolver.ts
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/analysis/architecture/typescript-migration-rules.md
  - docs/architecture.md
  - .dependency-cruiser.mjs
depends_on: []
blocks: []
files:
  - src/capabilities/profiles/activation/model.ts
  - src/capabilities/profiles/activation/contracts/backup.ts
  - src/capabilities/profiles/activation/contracts/receipt.ts
  - src/capabilities/profiles/activation/contracts/journal.ts
  - src/capabilities/profiles/activation/contracts/lock.ts
  - src/capabilities/profiles/activation/ownership.ts
  - src/capabilities/profiles/activation/apply-plan.ts
  - src/capabilities/profiles/activation/rollback-plan.ts
  - src/capabilities/profiles/activation/recovery.ts
  - src/capabilities/profiles/activation/safety-state.ts
  - src/capabilities/profiles/activation.ts
  - .dependency-cruiser.mjs
  - scripts/lib/activation-characterization.test.mjs
  - scripts/lib/fixtures/activation-characterization.json
  - scripts/lib/activation-domain-decomposition.test.mjs
  - docs/evals/activation-domain-decomposition.md
  - docs/specs/active/SPEC-0198-activation-pure-strict-typescript-domain-decomposition.md
tests:
  - node --test scripts/lib/activation-domain-decomposition.test.mjs
  - node --test scripts/lib/activation-characterization.test.mjs
  - node --test scripts/lib/activation.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0198-activation-pure-strict-typescript-domain-decomposition.md --base HEAD~1
---

# SPEC-0198: Activation pure strict TypeScript domain decomposition

> **V2.29.0 bounded slice.** Deliver the bounded #120 slice 2 behavior-preserving pure-domain decomposition of activation behind the compatibility `activation.ts` barrel, using strict Node 24 native erasable TypeScript, explicit discriminated states and an enforced pure-capability boundary. No effect extraction, semantic/digest/authority/UX change, bulk migration or new dependency.

## Purpose

After SPEC-0193 characterization, activation remains a 3,561-line mixed pure model inside one file. To make later adapter migration and independent differential verification tractable without semantic drift, the pure model must first be decomposed into cohesive strict-TypeScript modules with stable wire/authority contracts and compatibility re-exports, preserving the frozen characterization oracle and all existing safety tests.

## User Outcome

The pure activation domain lives in cohesive strict-TS modules under `src/capabilities/profiles/activation/` with explicit discriminated ownership/recovery/authorization/safety states, no ambient effects or cycles, and `activation.ts` remains a compatibility barrel preserving every public export, v1 field/order/digest, authority/precondition and CLI behavior. Characterization and purity/parity tests prove behavior is unchanged.

## Scope

- The implementation MUST extract the pure activation model into cohesive strict Node 24 erasable TS modules under `src/capabilities/profiles/activation/{model,contracts/{backup,receipt,journal,lock},ownership,apply-plan,rollback-plan,recovery,safety-state}.ts` and keep `src/capabilities/profiles/activation.ts` as a compatibility barrel preserving every existing public export, type surface and runtime behavior; avoid empty/pass-through modules and new generic kernel abstractions.
- The implementation MUST preserve all v1 wire field names/order/versions/canonical digest domains/authority preconditions/refusal reasons/ordering and explicit discriminated recovery/ownership/authorization/safety states without adding semantic changes, new schema/version, implicit trust or ambient effects (filesystem, process, clock, network, randomness, child processes or skill imports) in the extracted pure modules.
- The implementation MUST add a strict dependency-cruiser error rule enforcing the pure capability boundary (no effects/adapters/scripts/CLI/skills imports from `src/capabilities/**` beyond allowed pure built-ins/kernel/typed capability imports) with positive and negative fixture evidence, while preserving all existing strict rules and explicit debt exceptions.
- The implementation MUST update `scripts/lib/activation-characterization.test.mjs` and `scripts/lib/fixtures/activation-characterization.json` to track the new pure module/barrel layout while preserving the historical frozen wire/behavior snapshots and all oracle cases, and MUST add `scripts/lib/activation-domain-decomposition.test.mjs` proving module purity/import graph, barrel export parity and deterministic pure behavior on isolated fixtures.
- The implementation MUST create `docs/evals/activation-domain-decomposition.md` with exact model-free commands/results/counts, module/export/import map, parity and characterization results, boundary rule positive/negative evidence and honest observed-versus-unverified limits; no behavior/performance improvement may be fabricated.
- The implementation MUST NOT move or change effect implementation in `scripts/lib/activation-io.mjs` or wrappers in this slice, change CLI/help/exit/JSON/stderr behavior, weaken existing activation tests, add a dependency/runtime/package script/CI/bundler, edit historical evidence/specs/ADRs/`docs/README.md`, or change files outside the 17 declared files.
- The implementation SHOULD keep existing activation callers/tests importing the same compatibility symbols and record remaining candidate seams or coverage gaps truthfully for slices 3-4.

## Non-Goals

- Out of scope: code/runtime changes beyond the declared files, new policy or authority layers, unapproved dependencies or package scripts/CI/bundler, schema/storage/format/authority/CLI behavior changes, D4/D6/D7/D8/D9/D10/D11 publication unless explicitly declared, historical evidence/spec/ADR/run rewrites, `docs/README.md` edits, global/real-project mutation, paid/model/network runtime draws or tags.
- Deferred items named in the slice scope remain queued for later approved specs and carry no approval in this spec.

## Acceptance Criteria

1. Pure activation modules exist under the declared activation paths, contain no ambient effects/cycles/unapproved imports and preserve the compatibility barrel export surface/data/digests/authority/refusals/behavior.
2. Strict dependency-cruiser purity rule plus new decomposition/parity tests and updated characterization oracle pass; existing activation and full lib tests pass without weakening intent.
3. Evidence page records exact commands/results/counts/module/import/export map and honest limits; no semantic/UX/perf claim beyond observed evidence.
4. Only the 17 declared files change; no effects extraction, dependency/package/CI/schema/policy/history/docs README edit or global/paid draw.
5. All declared gates pass, spec-check holds and the compatibility/oracle results establish the prerequisite for SPEC-0199 adapter migration.

## Open Questions

None.

## Results

Implemented model-free in the SPEC-0198 worktree on base commit
`14c1cf42435033f236276920e453a7ad08d12f46` (`2026-12-19`; Darwin arm64, Node
`v24.22.3`, npm `11.19.1`, pinned `typescript@7.0.2`, `@types/node@24.19.5`,
`dependency-cruiser@18.9.1`, `@swc/core@1.16.31`, runtime `commander@15.1.0`).
Exactly the 17 declared files changed; no effects extraction, dependency/
package/lockfile/script/CI/policy/schema/version/authority/CLI/UX change,
historical evidence/spec/ADR/`docs/README.md` rewrite, global/real-project
mutation, paid/model/network draw, push or tag.

- **New pure modules (10):** `src/capabilities/profiles/activation/{model,contracts/{backup,receipt,journal,lock},ownership,apply-plan,rollback-plan,recovery,safety-state}.ts`
  with strict Node 24 native erasable TS, `.ts` imports under NodeNext, no
  ambient effects (only allowed deterministic `node:crypto` plus pure
  capability/kernel imports), no cycles, no empty/pass-through modules and
  preserved explicit discriminated recovery/ownership/authorization/safety
  states and v1 wire/authority/refusal behavior.
- **Compatibility barrel:** `src/capabilities/profiles/activation.ts` re-exports
  exactly the frozen public surface **97 exports = 45 runtime (12 constants +
  33 functions) + 52 types**; existing callers/tests keep the same import path.
- **Boundary rule:** `.dependency-cruiser.mjs` adds strict `error`
  `capability-purity` for `src/capabilities/**` allowing only
  `src/capabilities/**`, `src/kernel/**`, `crypto`/`node:crypto`; all 10
  baseline rules (11 total including `capability-purity`)/debt/options are
  preserved and `typescript-migration-rules.test.mjs` 7/7 green.
- **Review remediation:** corrected the evidence baseline rule count from a
  stale `9` to the actual `10` baseline rules (`11` total including
  `capability-purity`) after independent review; config behavior is unchanged.
- **Characterization baseline/oracle:** fixture tracks the current barrel +
  10-module layout/hashes/imports under `baseline.layout`/`baseline.modules`
  while preserving the historical SPEC-0193 activation baseline under
  `baseline.historical.activation` and keeping `snapshots`, `wireContract`,
  `runtimeExports` and `activation-io.mjs` baseline byte-for-byte equal; test
  updated to verify historical facts, new layout, imports and export-surface
  parity without weakening any behavior oracle. 8/8 characterization tests
  pass.
- **New decomposition test:** `scripts/lib/activation-domain-decomposition.test.mjs`
  (model-free, temp fixtures cleaned up) proves pure import graph/no effects/no
  cycles/no pass-through modules, barrel export parity vs the frozen surface,
  deterministic digest/apply/journal/recovery/lock/ownership samples, and
  positive/negative `capability-purity` fixture evidence with the pinned local
  dependency-cruiser binary. 4/4 tests pass.
- **Evidence page:** `docs/evals/activation-domain-decomposition.md` records
  exact commands/results/counts, module/export/import map, oracle/parity and
  boundary positive/negative evidence, historical baseline handling and honest
  observed-versus-unverified limits (no behavior/performance improvement claim).

**Gates observed (all exit 0):** `node --test scripts/lib/activation-domain-decomposition.test.mjs`
(4/4), `node --test scripts/lib/activation-characterization.test.mjs` (8/8),
`node --test scripts/lib/activation.test.mjs` (48/48),
`node --test scripts/lib/first-run.test.mjs scripts/lib/cli.test.mjs scripts/lib/release-archive.test.mjs`
(62/62), `node --test scripts/lib/typescript-migration-rules.test.mjs` (7/7),
`node --test scripts/lib/*.test.mjs` (49 files, 652/652 pass, 0 fail),
`npx tsc --noEmit` (`TypeScript: No errors found`), `npm run --silent boundaries`
(149 modules, 468 dependencies, no violations),
`node scripts/check-docs-assurance.mjs` (0 errors/0 warnings),
`node scripts/check-capability-transparency.mjs` (6 documents),
`node scripts/check-catalog.mjs` (15 checks/4 profiles/7 intentional
differences, 0 errors/0 warnings), `node scripts/check-evidence.mjs` (0 errors/
0 warnings), `node scripts/validate-skills.mjs --root skills` (18 SKILL.md all
clear), `node scripts/eval.mjs check --root skills` (137 cases: 135 runnable,
2 manual, 135 fixtures staged, no findings), `node --test scripts/lib/evals/*.test.mjs`
(575/575), `node --test skills/bootstrap-project-harness/scripts/*.test.mjs`
(90/90), `node scripts/check-sensor-parity.mjs` (2/2), `git diff --check`, and
this spec's `spec-check --base HEAD~1` (`contract holds`).

## Prompt Notes

- **Entities:** The pure activation domain lives in cohesive strict-TS modules under `src/capabilities/profiles/activation/` with explicit discriminated ownership/recovery/authorization/safety states, no ambient effects or cycles, and `activation.ts` remains a compatibility barrel preserving every public export, v1 field/order/digest, authority/precondition and CLI behavior. Characterization and purity/parity tests prove behavior is unchanged.
- **Approach:** Read the declared source docs and current implementation, implement only this bounded slice, validate with isolated model-free fixtures and the declared gates, record exact evidence/results/limits, update this spec's Results and `status: implemented`, and commit locally without push or tag.
- **Norms:** Evidence over opinion; preserve compatibility, wire/digest/schema/authority/behavior contracts and existing tests; isolate temp fixtures, clean up, no global/real-project mutation, and distinguish observed from unverified claims.
- **Safeguards:** Never edit files outside the 17 declared files, change unapproved behavior/dependencies/policy/authority/CI, weaken tests, fabricate results/coverage/security claims, rewrite historical provenance, mutate global state or push/tag; stop and report a blocker rather than bypassing a hard constraint.
