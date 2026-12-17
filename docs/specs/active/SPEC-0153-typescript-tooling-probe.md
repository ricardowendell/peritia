---
id: SPEC-0153
title: A bounded Node 24 TypeScript tooling probe dogfoods the migration protocol on tdd-signature
status: implemented
priority: high
task: TASK-175
milestone: V2.12.0
capabilities:
  - pipeline
  - evals
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-175 - architecture-validate-Node-24-native-TypeScript-tooling-with-a-bounded-tdd-signature-pilot.md
  - https://github.com/ricardowendell/peritia/issues/90
  - docs/specs/active/SPEC-0152-architecture-core-baseline.md
  - docs/decisions/ADR-0001-peritia-identity.md
  - docs/specs/active/SPEC-0145-implementation-receipt.md
  - docs/roadmap.md
related_decisions:
  - docs/decisions/ADR-0001-peritia-identity.md
depends_on:
  - SPEC-0152-architecture-core-baseline
blocks: []
files:
  - package.json
  - package-lock.json
  - tsconfig.json
  - scripts/lib/tdd-signature.mjs
  - src/capabilities/evidence/tdd-signature.ts
  - docs/evals/architecture-tooling.md
  - docs/specs/active/SPEC-0153-typescript-tooling-probe.md
tests:
  - node --test scripts/lib/tdd-signature.test.mjs
  - node --test scripts/lib/implementation-receipt.test.mjs
  - node scripts/check-tdd-signature.mjs --help
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0153-typescript-tooling-probe.md
  - node scripts/check-sensor-parity.mjs
---

# SPEC-0153: A bounded Node 24 TypeScript tooling probe dogfoods the migration protocol on tdd-signature

> **#90 ARCH1 tooling slice (H1 product clarity and technical foundations).**
> Ready for the active `V2.12.0` H1 horizon; depends on SPEC-0152/ADR-0007.
> Bounded tooling and one pure-helper migration only: no blanket `.mjs`
> conversion, runtime dependency, second runtime, second evidence engine,
> policy change or paid draw.

## Purpose

After the architecture baseline/ADR (`SPEC-0152`), Peritia needs one bounded
experiment proving whether Node 24 native erasable TypeScript, strict
`tsc --noEmit` and existing `node:test`/legacy wrappers work in both a clean
checkout and installed-skill contexts without disrupting current callers. The
experiment also dogfoods the migration protocol on one small pure helper,
`scripts/lib/tdd-signature.mjs`, behind a behavior-preserving legacy wrapper.

## Scope

- **F0 — strict tooling and pinned development dependencies (`tsconfig.json`,
  `package.json`, `package-lock.json`).** Add the minimal strict TypeScript
  configuration for Node 24 ESM checkout execution: strict mode, `noEmit`,
  NodeNext module/resolution, `verbatimModuleSyntax`,
  `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` and
  `erasableSyntaxOnly` (or the exact equivalent supported by the pinned
  TypeScript version, documented in evidence). Pin development dependencies and
  lockfile (`typescript`, `@types/node` as needed); add no runtime dependency,
  second runtime, bundler or npm workspace. Evaluate Biome for new TypeScript
  only against the probe and record the evidence/decision; do not reformat or
  enforce it on legacy files or add it unless the evidence justifies it. Keep
  `package.json` identity (`agent-skills`, private, `1.0.0` per ADR-0001) and
  legacy scripts/selftest commands unchanged unless an equivalent typecheck
  command is added without breaking them.
- **F1 — typed probe and migration pilot (`src/capabilities/evidence/tdd-signature.ts`,
  `scripts/lib/tdd-signature.mjs`).** Port the pure functions of
  `scripts/lib/tdd-signature.mjs` to a typed module at the ADR direction path,
  preserving behavior, exports (`SIGNATURE_VERSION`, `classifyPath`,
  `parseEvents`, `signature`) and dependency direction (no fs/network/process/
  clock). Replace `scripts/lib/tdd-signature.mjs` with a thin legacy wrapper
  that re-exports the typed module so existing callers (`implementation-receipt`,
  `check-tdd-signature.mjs`, tests) keep working without path changes. Prove
  Node 24 executes the native `.ts` module without a build step and that
  `tsc --noEmit` fails on a deliberately invalid contract probe (documented
  temp fixture/command; do not commit fixture outside declared files). Keep
  existing `scripts/lib/tdd-signature.test.mjs` behavior/assertions intact and
  verify old/new output and exit parity; do not migrate other `.mjs` files.
- **F2 — evidence and measurements (`docs/evals/architecture-tooling.md`).**
  Record exact commands and results for clean-checkout native TS execution,
  typecheck positive/negative probe, tsc/startup/test duration and dependency
  count versus the SPEC-0152 baseline, installed-skill/portability context,
  old/new wrapper parity, rollback/stop criteria and limitations. If Node 24
  native TS, tooling or installed-context behavior is unsuitable, stop the
  pilot, record the failure/rollback evidence, keep `.mjs` authoritative and
  report the blocker rather than hiding it. No paid/model/network claim.

## Non-Goals

- Blanket TypeScript conversion, moving other helpers, changing the `.mjs`
  evaluator or evidence engine, adding a build/bundler/second runtime,
  npm workspace, generic kernel/framework or new schema; editing legacy skill/
  eval/gate/policy files or historical evidence.
- New runtime dependencies beyond pinned dev tooling; package identity rename/
  version bump, registry publish, CI/pdlc policy enforcement, release tag or
  paid/model draw. Biome enforcement/formatting of existing code is out of
  scope.

## Acceptance Criteria

1. `tsconfig.json` enforces the strict Node 24 ESM/erasable settings, and
   pinned development tooling/lockfile is recorded in `package.json`/
   `package-lock.json` without runtime dependencies, a second runtime or a
   bundler.
2. The `tdd-signature` pilot preserves behavior/exports through
   `src/capabilities/evidence/tdd-signature.ts` plus a thin
   `scripts/lib/tdd-signature.mjs` wrapper; existing tests and caller
   behavior/serialized output/exit parity pass under Node 24 native execution.
3. `tsc --noEmit` passes on the typed module and fails on the documented
   deliberately invalid-contract probe; clean-checkout and installed-skill
   context behavior is recorded with exact commands/results.
4. `docs/evals/architecture-tooling.md` records measurements versus the
   SPEC-0152 baseline (tsc/test/startup/dependency count), Biome evaluation
   decision, migration-protocol observations, rollback/stop status and
   limitations; all listed gates pass with only declared files changed and no
   blanket conversion, second evidence engine, policy change, paid draw or tag.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** prove Node 24 native erasable TypeScript plus strict
  `tsc --noEmit` with pinned dev tooling/lockfile and one behavior-preserving
  `tdd-signature` pilot behind the legacy wrapper; **MUST NOT** add runtime
  dependencies/second runtime/bundler, migrate other `.mjs` files, change
  policies/gates/package identity or run paid/model draws. **SHOULD** evaluate
  Biome only for new TS and record exact baseline/rollback evidence.
- Entities: `tsconfig.json` strict options, pinned devDependencies/lockfile,
  `tdd-signature` typed module/legacy wrapper, existing callers/tests, tsc
  negative probe, clean-checkout and installed-skill contexts, cost/dependency
  baseline.
- Approach: confirm SPEC-0152/ADR direction; add minimal tooling; write typed
  module + wrapper preserving behavior; run Node 24/typecheck/negative/parity
  probes; record measurements/decision/rollback; if unsuitable stop and keep
  `.mjs`.
- Structure: `package.json`, `package-lock.json`, `tsconfig.json`,
  `src/capabilities/evidence/tdd-signature.ts`, `scripts/lib/tdd-signature.mjs`,
  `docs/evals/architecture-tooling.md`, this spec.
- Operations: inspect baseline/tool versions; configure strict tooling; port
  pure helper with wrapper; run existing tests, Node native TS, tsc positive/
  negative and parity checks; measure costs/dependencies; write evidence and
  run gates.
- Norms: Node 24 ESM, no runtime deps, stdlib-only code, deterministic
  outputs, Conventional Commits, preserve legacy callers/evidence and package
  identity (ADR-0001).
- Safeguards: **MUST NOT** edit unrelated legacy scripts/skills/evals/gates/
  policy/historical records; no blanket conversion, second engine, paid/model/
  network action or hidden build step; keep rollback path to `.mjs`.
- Tests: existing `tdd-signature`/`implementation-receipt` tests,
  `check-tdd-signature` CLI, validate-skills, eval check, spec-check, sensor
  parity, plus exact Node 24/tsc/parity measurements in evidence.

## Results

Implemented 2026-12-17 in the batch worktree for SPEC-0153 + SPEC-0154 without a
blanket `.mjs` conversion, runtime dependency, second runtime/bundler, second
evidence engine, policy/gate change, paid draw or release tag.

- `tsconfig.json` enables strict NodeNext/ESM typechecking with no emit:
  `strict`, `noEmit`, `module`/`moduleResolution: NodeNext`, `target: ES2024`,
  `verbatimModuleSyntax`, `noUncheckedIndexedAccess`,
  `exactOptionalPropertyTypes`, `erasableSyntaxOnly`,
  `allowImportingTsExtensions`, `noImplicitOverride`,
  `noFallthroughCasesInSwitch` and `forceConsistentCasingInFileNames`, scoped
  to `src/**/*.ts`. `package.json` keeps identity `agent-skills`/`1.0.0`/
  `private: true` and legacy `lint`/`selftest` scripts, adds `"type": "module"`
  (required for strict NodeNext/verbatim ESM and to remove the Node
  typeless-package warning), pinned devDependencies `typescript: 7.0.2` and
  `@types/node: 24.19.5`, a `typecheck` script and `package-lock.json`
  (lockfileVersion 3; zero runtime dependencies).
- `src/capabilities/evidence/tdd-signature.ts` ports the pure
  `SIGNATURE_VERSION`, `classifyPath`, `parseEvents` and `signature` behavior
  with only `node:crypto` (no fs/process/network/clock/model).
  `scripts/lib/tdd-signature.mjs` is now a thin re-export wrapper so existing
  callers (`implementation-receipt.mjs`, `check-tdd-signature.mjs` and tests)
  work unchanged. Old/new parity matched across 17 comparisons/10 transcript
  scenarios and a synthetic CLI run-dir check; 11 tdd-signature tests and 7
  implementation-receipt tests pass unchanged; the old module output digest was
  `89df6ca523f988ed66781b8ffd1aaa3915b3a147e9f30759385f10d5dfb83f03`.
- Node 24 native execution works from a clean copy without `node_modules`
  (`native-ts 016465e7d7743734 0`), `tsc --noEmit` exits 0 (0.72 s worktree /
  0.70 s clean copy) and fails on the documented temporary invalid-contract
  probe with `TS2322`; installed-skill copy of bootstrap/rust helpers ran
  without repository imports or errors; full model-free gates stayed green
  (18 SKILL.md clear, eval check 135 cases/133 runnable/2 manual/133 fixtures,
  575 eval-lib, 319 lib, 90 bootstrap, sensor parity 2/2, evidence audit 6
  docs/0 errors/0 warnings). Biome 2.6.11 check was evaluated and not adopted
  because its default style conflicts with repo formatting; no Biome dependency
  or legacy reformat was added.
- `docs/evals/architecture-tooling.md` records exact commands/results, clean
  checkout and installed-skill context, measurements versus the SPEC-0152
  baseline (dependency count, tsc/import/test costs), Biome decision,
  migration-protocol observations, rollback/stop status and limitations. Only
  the declared files changed; no policy/paid/tag change.
