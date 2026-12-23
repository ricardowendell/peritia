---
id: SPEC-0228
title: Spec contract pure strict-TypeScript migration pilot
status: implemented
priority: high
profile: refactor
milestone: V2.33.0
task: TASK-253
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-23
updated_at: 2026-12-23
source_docs:
  - backlog/tasks/task-253 - architecture-spec-contract-pure-strict-TypeScript-migration-pilot.md
  - https://github.com/ricardowendell/peritia/issues/106
  - docs/decisions/ADR-0016-strict-typescript-target-for-maintained-runtime.md
  - docs/decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md
  - docs/analysis/architecture/typescript-target-proposal.md
  - docs/analysis/architecture/typescript-migration-rules.md
  - docs/analysis/architecture/contract-semantic-refresh.md
  - docs/decisions/ADR-0005-spec-contracts-are-provenance-bound-projections.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - scripts/lib/spec-contract.mjs
  - scripts/lib/spec-contract.test.mjs
  - scripts/lib/fixtures/spec-contracts.json
  - scripts/lib/implementation-contract.mjs
  - scripts/decision-frontier.mjs
  - scripts/spec-contract.mjs
  - docs/evals/spec-contract-migration-pilot.md
depends_on: []
blocks: []
files:
  - docs/specs/active/SPEC-0228-spec-contract-pure-strict-typescript-migration-pilot.md
  - src/capabilities/spec/contract.ts
  - scripts/lib/spec-contract.mjs
  - scripts/lib/spec-contract-typed.test.mjs
  - docs/evals/spec-contract-migration-pilot.md
  - docs/architecture.md
  - docs/diagrams/README.md
tests:
  - node --test scripts/lib/spec-contract.test.mjs
  - node --test scripts/lib/spec-contract-typed.test.mjs
  - node --test scripts/lib/implementation-contract.test.mjs
  - node --test scripts/lib/decision-frontier.test.mjs
  - node --test scripts/lib/release-archive.test.mjs
  - node --test scripts/lib/cli.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npm run --silent typecheck
  - npm run --silent lint:code
  - npm run --silent boundaries
  - npm run --silent release:check
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - npm run --silent selftest
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0228-spec-contract-pure-strict-typescript-migration-pilot.md --base HEAD~1
---

# SPEC-0228: Spec contract pure strict-TypeScript migration pilot

> **V2.33.0 first bounded strict-TypeScript migration slice after `ADR-0016`.**
> Extract the pure `scripts/lib/spec-contract.mjs` implementation into
> `src/capabilities/spec/contract.ts` as strict Node 24 native erasable
> TypeScript behind the unchanged compatibility wrapper, preserving every
> export, behavior, digest, readiness outcome and throw. Add independent
> parity/purity tests and measured single-host cost evidence. No schema,
> behavior, CLI, dependency, authority or policy change.

## Purpose

`ADR-0016` makes strict TypeScript the target for maintained Node runtime code
and requires bounded incremental slices behind compatibility wrappers with
measured cost/safety evidence. `scripts/lib/spec-contract.mjs` is a
553-line pure deterministic projection consumed by `implementation-contract`,
`decision-frontier`, the `spec-contract` CLI and tests, with frozen fixture
oracles (`scripts/lib/fixtures/spec-contracts.json`) and no effect imports. It
is the first bounded pilot: extract the pure implementation to the
capability-oriented typed tree while keeping its legacy path and observable
contract identical.

## User Outcome

A maintainer or automated consumer imports the same `scripts/lib/spec-contract.mjs`
path and receives identical exports, contract/readiness JSON, Markdown
rendering, schema versions, digests, findings and exceptions; the single source
of truth is strict TypeScript under `src/capabilities/spec/contract.ts` with no
ambient effects or cycles, and independent tests plus evidence record exact
parity and single-host typecheck/import/test cost baseline. No CLI, gate,
fixture, schema, package or authority behavior changes.

## Scope

- The implementation MUST freeze and record the pre-extraction baseline in
  `docs/evals/spec-contract-migration-pilot.md`: exact revision, host/tool
  versions, `scripts/lib/spec-contract.mjs` line count and SHA-256, the 11
  exported names/surface, fixture/test file digests, existing command results
  and measured single-host pre-migration typecheck/focused-test/old-module
  import timing baseline (exact commands, sample count and raw samples or
  explicit single-run/non-statistical label).
- The implementation MUST extract the pure projection/readiness/rendering
  logic into `src/capabilities/spec/contract.ts` as strict Node 24 native
  erasable TypeScript under `tsconfig.json`, with explicit types, no
  filesystem/process/git/network/clock/randomness/model dependency, no cycles,
  only deterministic imports (existing kernel markdown parser,
  `canonical` from `src/capabilities/evidence/contract.ts`, and `node:crypto`
  for deterministic SHA-256; no duplicated canonical helper),
  the repository type-aware lint/escape-hatch discipline (no `any`, non-null
  assertions, unsafe `as` assertions or `@ts-ignore`/`@ts-expect-error`; validate
  unknown inputs at the explicit boundary), and no semantic, ordering,
  error-code, message or digest change.
- The implementation MUST keep `scripts/lib/spec-contract.mjs` as a thin
  compatibility re-export of the single typed source, preserving all 11 export
  names (`SPEC_CONTRACT_SCHEMA_VERSION`, `READINESS_SCHEMA_VERSION`,
  `CONTRACT_PRODUCER`, `READINESS_PRODUCER`, `PROFILES`, `DEFAULT_PROFILE`,
  `MODALITIES`, `projectSpecContract`, `evaluateSpecReadiness`,
  `renderSpecContract`, `renderSpecReadiness`), runtime values/identity,
  argument handling, thrown errors, return shapes, deterministic output and
  existing CLI/consumer behavior.
- The implementation MUST add `scripts/lib/spec-contract-typed.test.mjs` with
  model-free tests proving: wrapper export parity and thinness; the exact
  11-export surfaces from both wrapper and typed owner; full serialized
  `contract`, `readiness`, rendered Markdown text and canonical digests across
  every frozen fixture case plus explicit edge/error inputs (missing
  frontmatter, invalid/array profile, unversioned contract/readiness, question
  cycles, CRLF/fences), asserting wrapper outputs equal recorded pre-extraction
  oracle outputs and digests captured from the baseline revision (embedded in
  `scripts/lib/spec-contract-typed.test.mjs` and/or the evidence page; no new
  fixture file and `scripts/lib/fixtures/spec-contracts.json` stays frozen); a
  deliberate drift negative control that fails when an output/digest changes;
  frozen fixture/test hashes; purity/no-effect/no-cycle imports; CLI JSON/text parity;
  wrapper compatibility for implementation-contract/decision-frontier consumers;
  and no writes/network/model access.
- The implementation MUST record exact model-free commands/results/counts,
  old/new parity matrix, module/import/ownership map and measured single-host
  cost evidence in `docs/evals/spec-contract-migration-pilot.md`: pre-migration
  old-module import, focused-test and `npm run --silent typecheck` baseline;
  post-migration wrapper import, direct typed import, focused-test and
  typecheck samples; exact commands, sample counts, host/platform/Node/npm
  versions, raw samples or explicit single-run/non-statistical limit and no
  threshold or speedup claim.
- The implementation MUST update `docs/architecture.md` and
  `docs/diagrams/README.md` in the same bounded change for the changed module
  layout/import graph (D3/D8 module counts, accessible text, registry
  provenance/regeneration notes) per the normative architecture rule, without
  publishing new diagrams or changing architecture rules.
- The implementation MUST leave ADR-0007/modern historical ADRs, historical
  evidence and frozen artifacts untouched; the pilot outcome is recorded only
  in `docs/evals/spec-contract-migration-pilot.md` and this spec.
- The implementation MUST NOT change any schema/version/field, canonical JSON
  algorithm, digest, readiness finding, CLI contract, authority/policy,
  dependency/package/lock, CI, frozen fixture/test expectation, historical
  evidence, `docs/README.md`, skill or file outside the seven declared files.
- The implementation MUST update this spec's Results and status to implemented
  only after all declared gates pass in the worktree.

## Non-Goals

- No bulk `.mjs` conversion, second migration slice, build step, bundler,
  second runtime, new dependency, generated types, schema adoption, wrapper
  retirement, new diagram publication or tsconfig expansion.
- No behavior/CLI/schema/canonical/digest/error/readiness/authority/policy
  change; no fixture rewrite or historical evidence/spec/ADR rewrite; no
  `docs/README.md`, skill, global/real-project mutation, paid/model/network
  draw or tag/publication.
- Horizon catalog/manifest bookkeeping (`docs/milestones/README.md`,
  `docs/milestones/V2.33.0.md`, roadmap/reconciliation status) remains separate
  maintainer activation/grooming/closure bookkeeping outside this slice; this
  spec changes no milestone or policy file.

## Acceptance Criteria

1. `src/capabilities/spec/contract.ts` is the pure strict-TypeScript single
   source, passes `tsc --noEmit` and boundaries with no effects/cycles, and
   `scripts/lib/spec-contract.mjs` is a thin compatibility re-export preserving
   all 11 exports, runtime values, behavior, outputs, digests, readiness
   findings and thrown errors.
2. Existing unmodified `scripts/lib/spec-contract.test.mjs` and downstream
   implementation-contract/decision-frontier/CLI tests stay green, and new
   `scripts/lib/spec-contract-typed.test.mjs` covers all frozen fixture cases
   plus explicit edge/error inputs against captured pre-extraction full
   outputs/digests, export parity/thinness, frozen hashes, determinism,
   deliberate-drift negative control, purity/no-cycle/effect checks, CLI/
   consumer parity and non-vacuous failure checks.
3. `docs/evals/spec-contract-migration-pilot.md` records the exact pinned
   baseline (revision/host/tools/line/hash/exports/fixture hashes), exact
   model-free commands/results/counts, old/new parity matrix, module/import map
   and measured single-host pre/post-migration typecheck/import/focused-test
   cost baseline with raw samples or explicit single-run limit, honest limits
   and no unobserved performance claim.
4. Only the seven declared files change; no schema/canonical/behavior/CLI/
   authority/policy/dependency/package/CI/fixture/historical/ADR/README/skill
   edit or global/paid/network draw occurs; wrapper retirement and further
   migration remain out of scope.
5. All declared gates pass (`selftest`, focused and full tests, `typecheck`,
   `lint:code`, boundaries, release archive/consumer smoke, docs-assurance,
   catalog, check-evidence, validate-skills, spec-check holds), architecture/
   diagram records are synced truthfully, and this spec carries updated Results
   and `status: implemented`.

## Open Questions

None.

## Accepted Risks

None.

## Prompt Notes

- Requirements: Extract only the pure `scripts/lib/spec-contract.mjs` behavior
  into strict Node 24 TypeScript at `src/capabilities/spec/contract.ts` behind a
  thin compatible wrapper, add independent parity/purity/consumer tests and a
  measured evidence page. Preserve every export/result/digest/readiness/throw
  and all historical/frozen material.
- Entities: `SpecContract`/`SpecReadinessReport`, schema/readiness versions,
  producer identities, profiles, modalities, projection/readiness/render
  functions, 11-export compatibility surface, frozen `spec-contracts.json`
  fixture, canonical SHA-256 digests, pure capability boundary, measured
  typecheck/import/test cost.
- Approach: Freeze baseline hashes/counts/behavior first; port logic to strict
  TS with explicit types and deterministic imports; keep wrapper as re-export
  only; write parity/purity tests before/alongside extraction; run declared
  gates; record exact evidence/limits; update Results/status only after green.
- Structure: `src/capabilities/spec/contract.ts`,
  `scripts/lib/spec-contract.mjs`, `scripts/lib/spec-contract-typed.test.mjs`,
  `docs/evals/spec-contract-migration-pilot.md`, `docs/architecture.md`,
  `docs/diagrams/README.md` and this spec; historical ADRs/evidence remain
  untouched.
- Operations: Step 1 freeze baseline revision/hashes/exports/command results
  and capture full pre-extraction outputs/digests and pre-migration timings.
  Step 2 write failing parity/export/purity/drift-oracle tests that demonstrate
  the intended typed-owner delegation. Step 3 implement
  `src/capabilities/spec/contract.ts` and thin wrapper. Step 4 run focused and
  full gates including `typecheck`, `lint:code`, release archive/consumer smoke,
  and measured post-migration cost samples. Step 5 sync architecture/diagram
  records, write evidence/Results, update status, commit locally without
  push/tag.
- Norms: Evidence over opinion; preserve behavior/digests/errors/ordering;
  strict erasable TS under the type-aware lint/escape-hatch rules, pure
  capability, no effects/cycles/new deps; reuse the kernel parser and typed
  `canonical`; isolate temp fixtures and clean up; distinguish observed from
  unverified claims; conventional local commit.
- Safeguards: Never edit outside the seven declared files; never retire the
  wrapper, bulk-convert `.mjs`, change schema/canonical/digest/readiness/CLI or
  weaken/delete existing tests/fixtures; never edit historical ADRs/evidence or
  add dependency/build/bundler/policy/authority changes or paid/network/model/
  global mutation; stop and report a blocker rather than bypassing constraints.
- Tests: Frozen fixture/golden digest and rendering parity against captured
  pre-extraction oracles, edge/error cases, drift negative control, export/
  thin-wrapper checks, downstream implementation-contract/decision-frontier/CLI
  parity, purity/import/cycle checks, non-vacuous negative cases, release
  archive/consumer smoke, architecture/diagram truthfulness, full selftest and
  spec-check.

## Results

Implemented the complete declared SPEC-0228 slice within exactly the seven
declared files; no schema/version/field, canonical algorithm, digest,
readiness finding, CLI contract, authority/policy, dependency/package/lockfile,
CI, frozen fixture/test expectation, historical evidence, ADR, `docs/README.md`,
skill or wrapper-retirement/bulk-migration change occurred.

- **Pre-extraction baseline frozen first** (`006cb95acb4fedeb95597c0d7c67b576aace8da1`):
  `scripts/lib/spec-contract.mjs` 553 lines / SHA-256
  `9764950c9ed3c30e54b825c96fb6d55be4057b97bdad8a24b77ba51aa56f043d`, 11
  exports; frozen fixture
  `scripts/lib/fixtures/spec-contracts.json` SHA-256
  `b1eefafc980f5b0497b8651e363e3f4e1827590830f034e0d5a6580cea5fafe2`;
  existing test SHA-256
  `84688545e6ca278b98c071b50569a584a56012f7b344e1914dc1cdec371c7091`;
  consumer/parser hashes and pre-migration command results/timing raw samples
  recorded in [`docs/evals/spec-contract-migration-pilot.md`](../../evals/spec-contract-migration-pilot.md).
  A full pre-extraction oracle (serialized contract/readiness, rendered
  Markdown, canonical/rendered digests) was captured for all 11 frozen fixture
  cases plus 9 explicit edge inputs, 6 unversioned error inputs and one
  minimal versioned contract before editing.
- **Pure typed owner and thin wrapper**:
  `src/capabilities/spec/contract.ts` is strict Node 24 native erasable
  TypeScript with explicit types, unknown-boundary validation, no escape
  hatches, only deterministic imports (`node:crypto`, `canonical` from
  `src/capabilities/evidence/contract.ts`, kernel markdown parser), no
  effects/cycles and no duplicated canonical helper;
  `scripts/lib/spec-contract.mjs` is a 21-line re-export-only compatibility
  wrapper preserving all 11 export names, runtime identities, values,
  key/order, digests, readiness outcomes, rendered output and captured
  error/native TypeError text and evaluation order (including 36 malformed
  versioned-input differential cases against the base module).
- **Independent tests**: `scripts/lib/spec-contract-typed.test.mjs` (11
  model-free tests, 11 pass) covers wrapper export parity/thinness, typed owner
  11-export surface, captured full outputs/digests for every fixture/edge/error
  input, captured malformed versioned-input outputs and native TypeError
  messages/order across evaluate/render contract/render readiness boundaries,
  frozen fixture/test/consumer hashes, determinism/non-mutation, deliberate
  drift negative control, purity/no-effect/no-cycle/escape checks, CLI
  JSON/text parity without writes, downstream
  implementation-contract/decision-frontier compatibility, and temp-only
  cleanup. Existing unmodified `scripts/lib/spec-contract.test.mjs` stays
  14/14 green.
- **Architecture/diagram records synced**: `docs/architecture.md` D3/D8 and
  `docs/diagrams/README.md` D3/D8 registry/provenance now truthfully describe
  `src/capabilities/spec/contract.ts` and the thin wrapper, with measured
  `npm run --silent boundaries` result `186 modules, 595 dependencies cruised,
  0 violations` and 0 cycles; no new diagram, rule, layer or dependency.
- **Model-free gates observed green in this worktree** (details and counts in
  the evidence page): focused `spec-contract`, `spec-contract-typed`,
  `implementation-contract`, `decision-frontier`, `release-archive` and `cli`
  suites; `node --test scripts/lib/*.test.mjs` 822/822;
  `npm run --silent typecheck` exit 0; `npm run --silent lint:code` (85
  baseline findings across 55 files, 0 new, 0 stale);
  `npm run --silent boundaries` (186 modules, 595 dependencies, 0 violations);
  `npm run --silent release:check` exit 0; `check-docs-assurance`,
  `check-catalog`, `check-evidence`, `validate-skills --root skills`, `npm run
  --silent selftest` and `git diff --check` exit 0; `spec-check --base HEAD~1`
  confirms only the seven declared files changed and the implemented spec
  contract holds.
- **Single-host cost baseline** (raw `n = 5`, non-statistical, no speedup or
  threshold claim): pre old-module import `40.477–44.627 ms`, focused test
  wall `419.0–510.2 ms`, typecheck wall `276.4–753.1 ms`; post wrapper import
  `48.257–79.880 ms`, direct typed import `50.053–75.490 ms`, focused test
  wall `566.2–660.7 ms`, new typed test wall `337.4–476.1 ms`, typecheck wall
  `383.7–938.1 ms`, with all raw samples and exact commands in the evidence
  page.
- **Scope preserved**: only these seven files changed; ADR-0007/historical
  ADRs, historical evidence/specs, frozen fixture/test, package/lockfile, CI,
  docs README and skills were untouched; no wrapper retirement, bulk `.mjs`
  conversion, tsconfig expansion, new dependency, network/model/paid draw or
  push occurred.
