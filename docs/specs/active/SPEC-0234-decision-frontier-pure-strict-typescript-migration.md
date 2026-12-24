---
id: SPEC-0234
title: DecisionFrontier pure strict-TypeScript migration
status: implemented
priority: high
profile: refactor
milestone: V2.33.0
task: TASK-259
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-24
updated_at: 2026-12-24
source_docs:
  - backlog/tasks/task-259 - architecture-DecisionFrontier-pure-strict-TypeScript-migration.md
  - https://github.com/ricardowendell/peritia/issues/106
  - docs/analysis/architecture/tier-2-contract-parity-audit.md
  - docs/decisions/ADR-0016-strict-typescript-target-for-maintained-runtime.md
  - docs/decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md
  - docs/decisions/ADR-0006-decision-frontier-persistence.md
  - docs/analysis/architecture/typescript-migration-rules.md
  - scripts/lib/decision-frontier.mjs
  - scripts/lib/decision-frontier.test.mjs
  - scripts/lib/fixtures/decision-frontiers.json
  - scripts/decision-frontier.mjs
  - src/capabilities/evidence/contract.ts
depends_on: []
blocks: []
files:
  - docs/specs/active/SPEC-0234-decision-frontier-pure-strict-typescript-migration.md
  - src/capabilities/decisions/decision-frontier.ts
  - src/capabilities/decisions/decision-frontier.test.ts
  - scripts/lib/decision-frontier.mjs
  - scripts/lib/decision-frontier-typed.test.mjs
  - docs/evals/decision-frontier-migration.md
  - docs/architecture.md
  - docs/diagrams/README.md
  - scripts/lib/spec-contract-typed.test.mjs
  - scripts/lib/implementation-contract-typed.test.mjs
  - scripts/lib/implementation-schema-parity.test.mjs
tests:
  - node --test scripts/lib/decision-frontier.test.mjs
  - node --test scripts/lib/decision-frontier-typed.test.mjs
  - node --test src/capabilities/decisions/decision-frontier.test.ts
  - node --test scripts/lib/spec-contract.test.mjs
  - node --test scripts/lib/spec-contract-typed.test.mjs
  - node --test scripts/lib/implementation-contract-typed.test.mjs
  - node --test scripts/lib/implementation-contract.test.mjs
  - node --test scripts/lib/implementation-schema-parity.test.mjs
  - node --test scripts/lib/release-archive.test.mjs
  - node --test scripts/lib/cli.test.mjs
  - node --test "src/**/*.test.ts"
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
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0234-decision-frontier-pure-strict-typescript-migration.md --base HEAD~1
---

# SPEC-0234: DecisionFrontier pure strict-TypeScript migration

> **V2.33.0 Tier 2 gap slice S1 under `ADR-0016`/`ADR-0017` from `SPEC-0233`.**
> Extract the pure `scripts/lib/decision-frontier.mjs` validator, projection,
> readiness bridge and renderer into a strict Node 24 erasable TypeScript
> capability owner (`src/capabilities/decisions/decision-frontier.ts`) with
> exported runtime and type-only declarations, behind a thin compatibility
> wrapper at the same path with the same exports/behavior (re-export-only
> implementation). Preserve every export, value, behavior, digest,
> finding, renderer output and CLI behavior; add independent differential
> parity/type/purity tests, measured cost evidence and D3/D8 sync. No schema,
> version, behavior, CLI, dependency, authority or frozen-fixture change.

## Purpose

`SPEC-0233` audited every Tier 2 family against `ADR-0016`/`ADR-0017` and
recorded `F10 DecisionFrontier` as gap P1/S1: the owner
`scripts/lib/decision-frontier.mjs` (330 lines) is legacy `.mjs` with no
strict-TS owner or exported types, while it already has a frozen 25/4/6 fixture
and 5 tests. Its only non-builtin import is `canonical` from
`scripts/lib/evidence-contract.mjs`, whose typed owner already exists in
`src/capabilities/evidence/contract.ts`. This is the first bounded legacy
migration slice in the confirmed queue (F10 -> F11 -> F12).

## User Outcome

Consumers and the read-only `scripts/decision-frontier.mjs` CLI keep the exact
same `scripts/lib/decision-frontier.mjs` path and observe identical exports,
validation findings, OpenQuestionSet projections, readiness bridge
status/blocking/digests/authorization=false, renderer output/text/JSON and
throws; the single owner is strict TypeScript with exported domain types and
no effects, proven by independent parity/purity/type tests, measured
single-host cost evidence and synced D3/D8 architecture/diagram counts.

## Scope

- The implementation MUST extract the pure `F10 DecisionFrontier`
  implementation into `src/capabilities/decisions/decision-frontier.ts` as
  strict Node 24 native erasable TypeScript with no filesystem, process, git,
  network, clock, randomness, model or new dependency access, importing only
  `node:crypto` and the existing typed `canonical` helper from
  `src/capabilities/evidence/contract.ts` (no `scripts/lib/` import, no cycle).
- The typed owner MUST export the exact existing runtime surface
  `SCHEMA_VERSION`, `PRODUCER`, `DISPOSITIONS`, `shouldPersistFrontier`,
  `validateDecisionFrontier`, `projectUnresolvedQuestions`,
  `applyFrontierToReadiness` and `renderDecisionFrontier` with identical
  values, frozen objects/arrays, signatures, defaults, validation codes/paths/
  messages, findings ordering, digest algorithm/domain, key insertion order,
  renderer text/JSON, non-mutating behavior, throws and `authorization: false`;
  it MUST also export type-only TypeScript declarations covering its public
  domain shapes (frontier/document/nodes/options, findings, validation result,
  OpenQuestionSet/projection result, readiness bridge input/output and renderer
  input) with no additional runtime export.
- The implementation MUST keep `scripts/lib/decision-frontier.mjs` as a thin
  compatibility re-export to the typed owner preserving every existing export
  name, runtime value/identity, object/function behavior, error/throw shape and
  existing consumer behavior; `scripts/decision-frontier.mjs` CLI, help, exits
  and output MUST remain functionally unchanged.
- The implementation MUST add an independent strict-typed
  `src/capabilities/decisions/decision-frontier.test.ts` using `satisfies`/
  type-level assertions against exported types and runtime smoke checks, plus
  `scripts/lib/decision-frontier-typed.test.mjs` with captured pre-extraction
  behavior/digest oracles across the frozen 25 validation/4 projection/6
  readiness cases and additional malformed/edge/throw/determinism/no-mutation
  cases, wrapper-vs-typed export identity/behavior parity, purity/import/
  forbidden-token checks and frozen fixture-hash preservation; tests use no
  casts/`any`/non-null/ts-ignore tokens even in comments and no dependency/
  network/model draw.
- The implementation MUST keep `scripts/lib/fixtures/decision-frontiers.json`
  (25/4/6 cases), `scripts/lib/decision-frontier.test.mjs`, ADR-0006 semantics,
  schema version `1.0.0`, producer identity and all historical artifacts
  byte-identical; the existing 5 tests and fixture stay unchanged and green.
- The implementation MUST update ONLY the sanctioned frozen hash entries
  required by the changed wrapper chain: the `"scripts/lib/decision-frontier.mjs"`
  entry in `scripts/lib/spec-contract-typed.test.mjs` `FROZEN_HASHES`, the
  `SPEC_CONTRACT_TYPED_HASH` constant in
  `scripts/lib/implementation-contract-typed.test.mjs`, and the
  `"scripts/lib/spec-contract-typed.test.mjs"` entry in
  `scripts/lib/implementation-schema-parity.test.mjs` `FROZEN_HASHES`
  (`b9b594840f39c9af89dae7a150d7d3369f922d07d5a9ad48287cbeb44362214c` ->
  `a3cca6e937e1a2f70830f70926a73c2d940c518c93787347373f8eaa12c558d3`), preserving every other hash/fixture oracle/
  consumer assertion/test and leaving historical
  `docs/evals/spec-contract-migration-pilot.md` untouched; record the exact
  old/new hashes and reason in `docs/evals/decision-frontier-migration.md`.
- The implementation MUST create
  `docs/evals/decision-frontier-migration.md` recording the pinned
  pre-extraction baseline (revision, host/platform/Node/npm/tool versions,
  line count/SHA-256, exports, frozen fixture/test hashes, existing results),
  captured parity matrix, exact measurement commands and raw single-host n=5
  pre/post samples for typecheck, module import (specifying dynamic import
  versus Node startup) and focused tests with what each command measures,
  honest limits (or explicit non-statistical/single-run limit; no speedup or
  performance claim), new/typed test counts, purity/boundary observations,
  sanctioned hash old/new values and gates.
- The implementation MUST sync `docs/architecture.md` and
  `docs/diagrams/README.md` D3/D8 counts, accessible text, typed capability
  list, provenance/registry rows and debt/proposal boundaries to the actual
  measured `npm run --silent boundaries` output for the new pure typed owner
  (including SPEC-0234/evidence provenance), and MUST correct the existing
  false typed-test discovery wording in `docs/architecture.md` in place to
  state the actual existing `node --test "src/**/*.test.ts"` package/CI/catalog
  wiring (with no package/CI/catalog change), without inventing counts,
  removing existing debt edges or presenting proposals as shipped.
- The implementation MUST NOT change runtime/CLI/validator/gate/collector/
  bundle/review/evidence/contract behavior, schemas, versions, frozen fixtures/
  E3/review fixtures/prompts/specs/glossary/ADR/policy/authority or package/
  lockfile/CI; no new dependency, CLI/verb, wrapper path, store, graph engine,
  generic check harness, schema family, generated types/build step, unknown-
  field behavior or duplicate validation rules; no paid/model/network draw.
- The implementation MUST update this spec's Results and `status: implemented`
  only after all declared gates pass in the worktree; only the eleven declared
  files may change.

## Non-Goals

- No F11 DomainProjection/glossary-helper or F12 DecisionContract/Correction
  Proposal/replay migration, no full F9 DecisionRecord/ADR migration, no F19
  kernel extraction, no schema/formal JSON Schema or version bump.
- No behavior/CLI/output/digest/fixture/authority/policy change, no wrapper
  retirement, no new dependency/package/CI, no generated types/build step, no
  test weakening/replacement and no paid/model/network draw.

## Contract

### Exported runtime surface (exact)

`SCHEMA_VERSION = "1.0.0"`; `PRODUCER = Object.freeze({ name:
"decision-frontier", version: "1.0.0" })`; `DISPOSITIONS = Object.freeze([
"open", "resolved", "deferred", "accepted_risk" ])`;
`shouldPersistFrontier({ consequentialUnresolved = false, needsResume = false }
= {})`; `validateDecisionFrontier(frontier, { specId = null } = {})`;
`projectUnresolvedQuestions(frontier)`; `applyFrontierToReadiness(readiness,
frontier, { specId = null } = {})`; `renderDecisionFrontier(result)`.
Behavior, codes, default values, hashing, ordering, immutable/non-mutating
inputs, renderer text/JSON, exits/throws and `authorization: false` match the
pre-extraction module and frozen fixture exactly.

### Compatibility and tests

`scripts/lib/decision-frontier.mjs` re-exports the typed owner only (thin
wrapper, no duplicate logic). `scripts/decision-frontier.mjs` remains the
read-only CLI and its behavior is unchanged. Differential parity must prove
wrapper and typed owner produce deep-equal results/digests/renders for all
frozen cases plus captured malformed/edge/throw inputs; purity/no-effect and
import checks verify only `node:crypto` and typed `canonical`; type-only
exports are covered by strict typecheck/`satisfies` tests.

### Evidence and D3/D8

Migration evidence records pre/post baseline, hashes, fixture hashes,
captured oracles, cost samples and honest single-host limits. D3/D8 in
`docs/architecture.md` and `docs/diagrams/README.md` match actual measured
`npm run --silent boundaries` output/counts/lists and record SPEC-0234 without
claiming other pending slices or wrapper retirement.

## Open Questions

None.

## Accepted Risks

None.

## Prompt Notes

- Requirements: extract F10 DecisionFrontier pure implementation into strict-TS
  `src/capabilities/decisions/decision-frontier.ts` with exact 8 runtime exports
  + type-only domain declarations, only node:crypto/typed canonical imports;
  thin compatibility wrapper at the same path with the same exports/behavior
  (re-export-only) `scripts/lib/decision-frontier.mjs`; typed +
  differential/purity tests using frozen 25/4/6 fixture and captured
  malformed/edge/throw oracles; migration evidence with measured single-host
  cost/honest limits; D3/D8 sync measured counts; sanctioned decision-frontier.mjs/spec-contract-typed hash entries + SPEC_CONTRACT_TYPED_HASH updates only; correct stale typed-test discovery wording; no behavior/schema/version/
  CLI/fixture/dependency/authority/policy change.
- Entities: DecisionFrontier document/nodes/options/findings, SCHEMA_VERSION/
  PRODUCER/DISPOSITIONS, shouldPersistFrontier/validateDecisionFrontier/
  projectUnresolvedQuestions/applyFrontierToReadiness/renderDecisionFrontier,
  OpenQuestionSet, SpecReadinessReport bridge, canonical digests, frozen
  `decision-frontiers.json` 25/4/6, CLI `scripts/decision-frontier.mjs`, D3/D8.
- Approach: record pre-extraction baseline/oracles; implement strict-TS owner
  preserving exact behavior/order/messages/digests; thin wrapper re-export preserving path/exports/behavior;
  add typed and differential/purity tests; run gates; sync D3/D8 from measured
  boundaries; write evidence; update Results/status; commit locally.
- Structure: spec, typed owner/test, wrapper, typed differential test,
  migration evidence, architecture/diagrams, and the three sanctioned hash-entry
  updates in spec-contract-typed/implementation-contract-typed/implementation-schema-parity tests.
- Operations: Step 1 capture baseline hashes/fixture/oracles/exports/cost; Step
  2 implement owner + wrapper; Step 3 add typed/differential/purity tests; Step
  4 write evidence, measure boundaries and sync D3/D8; Step 5 run all gates,
  update spec Results/status, commit locally without push.
- Norms: Model-free deterministic strict Node 24 erasable TS, no any/casts/
  non-null/forbidden tokens even in comments, purity/import rules, truthful
  counts/hashes/limits, no speedup claim, no fixture rewrite/history.
- Safeguards: Never edit outside eleven declared files; never alter frozen
  fixture/existing tests other than the three sanctioned hash-entry updates/
  CLI/schema/version/behavior/authority or migrate
  F11/F12/F9/F19; stop/report blocker rather than bypass constraints.
- Tests: decision-frontier existing + typed/differential, typed `src/**/*.test.ts`,
  spec-contract suites, cli/release archive, full lib/selftest, typecheck,
  lint:code, boundaries, release:check, docs/catalog/evidence/skills, spec-check.

## Acceptance Criteria

1. `src/capabilities/decisions/decision-frontier.ts` is a pure effect-free
   strict-TS owner exporting the exact 8 runtime names/values and type-only
   domain declarations; it imports only `node:crypto` and typed `canonical` and
   preserves all behavior/digests/messages/renders/throws/non-mutation of the
   pre-extraction module.
2. `scripts/lib/decision-frontier.mjs` is a thin compatibility wrapper at the
   same path with the same exports/behavior (re-export-only implementation);
   `scripts/decision-frontier.mjs` CLI remains unchanged; frozen fixture
   (25/4/6), the existing 5 DecisionFrontier tests and all other existing
   tests stay byte-identical/green except only the three sanctioned hash-entry
   updates in `scripts/lib/spec-contract-typed.test.mjs`,
   `scripts/lib/implementation-contract-typed.test.mjs` and
   `scripts/lib/implementation-schema-parity.test.mjs`.
3. `src/capabilities/decisions/decision-frontier.test.ts`,
   `scripts/lib/decision-frontier-typed.test.mjs` and
   `docs/evals/decision-frontier-migration.md` prove types, differential/edge/
   purity parity, captured oracles, measured cost with honest limits and gates.
4. `docs/architecture.md` and `docs/diagrams/README.md` D3/D8 sync to measured
   boundaries counts/lists/provenance including SPEC-0234 with the typed-test
   discovery wording corrected in place to match the existing quoted glob/
   catalog wiring, and no invented counts/debt removal/proposal claims.
5. Only the eleven declared files change; all declared gates pass, spec-check
   holds, and this spec carries updated Results and `status: implemented`.

## Results

Implemented the F10 DecisionFrontier pure strict-TypeScript migration across
the amended eleven declared files (including the main `a17914c` scope amendment
adding `scripts/lib/implementation-schema-parity.test.mjs` solely for the
third sanctioned wrapper-hash-chain entry). No schema, version, behavior, CLI,
fixture, dependency, package/lockfile, CI, authority, policy or historical
artifact changed; no push, paid draw, network or model call occurred.

- **Typed owner, wrapper and types:** `src/capabilities/decisions/decision-frontier.ts`
  (661 lines, SHA-256 `ab2b84ae…`) is strict Node 24 native erasable TypeScript
  importing only `node:crypto` and typed `canonical` from
  `src/capabilities/evidence/contract.ts`, exporting the exact 8 runtime
  names/values (`SCHEMA_VERSION`, `PRODUCER`, `DISPOSITIONS`,
  `shouldPersistFrontier`, `validateDecisionFrontier`,
  `projectUnresolvedQuestions`, `applyFrontierToReadiness`,
  `renderDecisionFrontier`) plus type-only domain declarations. It preserves
  frozen constants/arrays, signatures/defaults, validation codes/paths/messages,
  finding order, digest algorithm/domain, key insertion order, renderer
  text/JSON, non-mutation, throws and `authorization: false`.
  `scripts/lib/decision-frontier.mjs` (18 lines, `83b72b77…`) is a thin
  re-export-only compatibility wrapper; `scripts/decision-frontier.mjs` CLI is
  unchanged.
- **Tests and evidence:** `src/capabilities/decisions/decision-frontier.test.ts`
  (3 tests) uses `satisfies`/type-level assertions plus runtime smoke checks;
  `scripts/lib/decision-frontier-typed.test.mjs` (10 tests) embeds the captured
  pre-extraction oracle over all 25 validation / 4 projection / 6 readiness
  cases plus 107 malformed/edge/throw/renderer cases, wrapper/typed identity
  and parity, determinism/non-mutation, drift negative control,
  purity/import/no-cycle/forbidden-token checks and read-only CLI parity.
  `docs/evals/decision-frontier-migration.md` records pinned pre-extraction
  baseline, filenames/line counts/SHA-256, exact commands, raw single-host
  n=5 pre/post typecheck/import/focused-test samples with honest limits, parity
  matrix, test counts, purity/boundary observations, old/new hashes and gates.
  Frozen `scripts/lib/fixtures/decision-frontiers.json` (25/4/6, `3360e5f6…`) and
  `scripts/lib/decision-frontier.test.mjs` (5 tests, `afa23cf5…`) stay
  byte-identical and green.
- **Sanctioned hash chain (three entries only):**
  `scripts/lib/spec-contract-typed.test.mjs` `FROZEN_HASHES["scripts/lib/decision-frontier.mjs"]`
  `ea528040…` -> `83b72b77…`;
  `scripts/lib/implementation-contract-typed.test.mjs` `SPEC_CONTRACT_TYPED_HASH`
  `b9b59484…` -> `a3cca6e9…`;
  `scripts/lib/implementation-schema-parity.test.mjs`
  `FROZEN_HASHES["scripts/lib/spec-contract-typed.test.mjs"]` `b9b59484…` ->
  `a3cca6e9…` (main's refreshed prompt-corpus digest constant preserved). Every
  other hash, fixture oracle, consumer assertion and test is unchanged;
  `docs/evals/spec-contract-migration-pilot.md` stays untouched.
- **D3/D8 sync:** `docs/architecture.md` and `docs/diagrams/README.md` reflect
  the measured `npm run --silent boundaries` result (`189 modules, 601
  dependencies, 0 violations, 0 cycles`), typed capability list, SPEC-0234
  provenance, unchanged four-edge debt list and proposed-vs-shipped boundary;
  stale typed-test discovery wording corrected in place to the existing quoted
  `node --test "src/**/*.test.ts"` package/pre-commit/CI/catalog wiring with no
  package/CI/catalog change.
- **Gates observed green:** decision-frontier existing 5 + typed differential 10
  + typed source 3; typed `src/**/*.test.ts` 23; spec-contract 14; spec-contract
  typed 11; implementation-contract typed 6; implementation-contract 7;
  implementation-schema-parity 8; release-archive 16; cli 33; full
  `scripts/lib/*.test.mjs` 923/923; `npm run --silent selftest` exit 0;
  `npm run --silent typecheck` exit 0; `npm run --silent lint:code` 85 baseline
  findings across 62 files, 0 new/stale; `npm run --silent boundaries` 189/601/0;
  `npm run --silent release:check` 17 checks; docs-assurance 7 documents, 2 SVG,
  7 Mermaid, 0 errors/0 warnings; catalog 20/4/8; check-evidence 6/0/0;
  validate-skills 18; `git diff --check` clean; `spec-check --base a17914c`
  holds with the diff touching exactly the eleven declared files.
