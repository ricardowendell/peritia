---
id: SPEC-0235
title: DomainProjection pure strict-TypeScript migration with glossary helper
status: implemented
priority: high
profile: refactor
milestone: V2.33.0
task: TASK-260
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-24
updated_at: 2026-12-24
source_docs:
  - backlog/tasks/task-260 - architecture-DomainProjection-pure-strict-TypeScript-migration-with-glossary-helper.md
  - https://github.com/ricardowendell/peritia/issues/106
  - docs/analysis/architecture/tier-2-contract-parity-audit.md
  - docs/decisions/ADR-0016-strict-typescript-target-for-maintained-runtime.md
  - docs/decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md
  - docs/analysis/architecture/typescript-migration-rules.md
  - scripts/lib/domain-projection.mjs
  - scripts/lib/decision-integrity.mjs
  - scripts/lib/domain-projection.test.mjs
  - scripts/lib/decision-integrity.test.mjs
  - scripts/lib/fixtures/domain-projections.json
  - scripts/lib/fixtures/decision-integrity.json
  - src/kernel/contracts/markdown.ts
depends_on: []
blocks: []
files:
  - docs/specs/active/SPEC-0235-domain-projection-pure-strict-typescript-migration.md
  - src/capabilities/decisions/domain-projection.ts
  - src/capabilities/decisions/glossary.ts
  - src/capabilities/decisions/domain-projection.test.ts
  - scripts/lib/domain-projection.mjs
  - scripts/lib/decision-integrity.mjs
  - scripts/lib/domain-projection-typed.test.mjs
  - docs/evals/domain-projection-migration.md
  - docs/architecture.md
  - docs/diagrams/README.md
tests:
  - node --test scripts/lib/domain-projection.test.mjs
  - node --test scripts/lib/domain-projection-typed.test.mjs
  - node --test src/capabilities/decisions/domain-projection.test.ts
  - node --test scripts/lib/decision-integrity.test.mjs
  - node --test scripts/lib/decision-frontier.test.mjs
  - node --test scripts/lib/spec-contract.test.mjs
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
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0235-domain-projection-pure-strict-typescript-migration.md --base HEAD~1
---

# SPEC-0235: DomainProjection pure strict-TypeScript migration with glossary helper

> **V2.33.0 Tier 2 gap slice S2 under `ADR-0016`/`ADR-0017` from `SPEC-0233`.**
> Extract the pure DomainProjection validator/parser/projector/renderer and the
> pure glossary parser/validator helpers it consumes into strict Node 24
> erasable TypeScript owner modules with exported types, keeping the existing
> `scripts/lib/domain-projection.mjs` and `scripts/lib/decision-integrity.mjs`
> compatibility paths, exports, behavior, digests and CLI unchanged. No schema,
> behavior, version, fixture, dependency, authority or F9 migration change.

## Purpose

`SPEC-0233` recorded `F11 DomainProjection` as gap P2/S2: its owner
`scripts/lib/domain-projection.mjs` (249 lines) is legacy `.mjs` with no
strict-TS owner/types, has a frozen 11/17/5 fixture and 5 tests, and imports
`parseGlossary`/`validateGlossaryDocument` from
`scripts/lib/decision-integrity.mjs` plus `parseFrontmatter` from the typed
kernel parser. Because capability purity forbids `src/capabilities/` importing
`scripts/lib/`, those pure glossary helpers must move to a strict-TS helper
consumed by both the new typed owner and the existing legacy export path.

## User Outcome

Consumers of `scripts/lib/domain-projection.mjs` and
`scripts/lib/decision-integrity.mjs` plus the read-only
`scripts/domain-projection.mjs` CLI observe identical exports, validation
findings, parsing, projection fields/digests, renders, throws and
`semantic_equivalence: "unknown"`; the pure owners are strict TypeScript with
exported domain types and no effects, proven by independent typed/differential/
purity tests over the frozen fixtures and captured edge/malformed/throw
oracles, with migration evidence, measured cost and synced D3/D8 counts.

## Scope

- The implementation MUST create strict Node 24 native erasable TypeScript pure
  owners `src/capabilities/decisions/domain-projection.ts` and
  `src/capabilities/decisions/glossary.ts` with no filesystem, process, git,
  network, clock, randomness, model or new dependency access, importing only
  `node:crypto`/typed kernel `parseFrontmatter` and each other (no
  `scripts/lib/` import, no cycle).
- The typed DomainProjection owner MUST export the exact existing runtime
  surface `SCHEMA_VERSION`, `PRODUCER`, `ITEM_TYPES`, `validateDomainItem`,
  `parseDomainMarkdown`, `validateDomainMarkdown`, `projectGlossaryTerms` and
  `renderDomainProjection` with identical values, frozen objects/arrays,
  signatures, defaults, findings codes/paths/messages, ordering, digests, key
  insertion order, renderer text/JSON, non-mutating behavior and throws; it
  MUST also export type-only declarations covering the public domain shapes
  (domain items/documents/options, glossary entries/reports, projection/render
  results) with no extra runtime export.
- The typed glossary helper MUST export `parseGlossary` and
  `validateGlossaryDocument` with identical behavior/findings/order/throws
  plus type-only declarations; `scripts/lib/decision-integrity.mjs` MUST
  delegate/re-export those two helpers from the typed owner while preserving
  every existing export name, value/identity, behavior, error shape and all
  other F9 functions/CLI output unchanged (no full F9 migration).
- The implementation MUST keep `scripts/lib/domain-projection.mjs` as a thin
  compatibility re-export to the typed owner at the same path with the same
  exports/behavior (no duplicate logic) and keep `scripts/domain-projection.mjs`
  CLI behavior/help/exits/output unchanged.
- The implementation MUST add strict typed
  `src/capabilities/decisions/domain-projection.test.ts` using
  `satisfies`/type-level assertions and runtime smoke checks, and
  `scripts/lib/domain-projection-typed.test.mjs` with captured pre-extraction
  behavior/digest oracles across the frozen 11 item/17 domain/5 glossary cases
  plus malformed/edge/throw/determinism/no-mutation cases, wrapper-vs-typed
  export identity/behavior parity for both legacy modules, purity/import/
  forbidden-token checks and frozen fixture-hash preservation; tests use no
  casts/`any`/non-null/ts-ignore tokens even in comments and no dependency/
  network/model draw.
- The implementation MUST keep `scripts/lib/fixtures/domain-projections.json`
  (11/17/5), `scripts/lib/fixtures/decision-integrity.json` (20/9/7),
  `scripts/lib/domain-projection.test.mjs`,
  `scripts/lib/decision-integrity.test.mjs`, ADR/glossary semantics, accepted
  58-entry `docs/glossary.md`, schema versions/producers and all historical
  artifacts byte-identical; existing tests stay unchanged and green (no
  sanctioned hash edit is required for this slice).
- The implementation MUST create
  `docs/evals/domain-projection-migration.md` recording the pinned
  pre-extraction baseline (revision, host/platform/Node/npm/tool versions,
  line counts/SHA-256, exports, frozen fixture/test hashes, existing results),
  captured parity matrix, exact measurement commands and raw single-host n=5
  pre/post samples for typecheck, module import (specifying dynamic import
  versus Node startup) and focused tests with what each measures, honest
  limits (or explicit non-statistical/single-run limit; no speedup/performance
  claim), new/typed test counts, purity/boundary observations and gates.
- The implementation MUST sync `docs/architecture.md` and
  `docs/diagrams/README.md` D3/D8 counts, accessible text, typed capability
  list, provenance/registry rows and debt/proposal boundaries to actual
  measured `npm run --silent boundaries` output for the new typed modules
  (including SPEC-0235/evidence provenance), without inventing counts,
  removing existing debt edges or presenting proposals as shipped.
- The implementation MUST NOT change runtime/CLI/validator/gate/collector/
  bundle/review/evidence/contract behavior, schemas, versions, frozen fixtures/
  E3/review fixtures/prompts/specs/glossary/ADR/policy/authority or package/
  lockfile/CI; no new dependency, CLI/verb, wrapper path, store, graph engine,
  generic check harness, schema family, generated types/build step or paid/
  model/network draw.
- The implementation MUST update this spec's Results and `status: implemented`
  only after all declared gates pass in the worktree; only the ten declared
  files may change.

## Non-Goals

- No full F9 DecisionRecord/ADR migration, no F10/F12/F19 work, no schema/
  formal JSON Schema/version bump, no behavior/CLI/output/digest/fixture/
  authority/policy change, no wrapper retirement, no new dependency/package/
  CI, no generated types/build step and no paid/model/network draw.

## Contract

### Exported runtime surface (exact)

DomainProjection: `SCHEMA_VERSION = "1.0.0"`; `PRODUCER = Object.freeze({
name: "domain-projection", version: "1.0.0" })`; `ITEM_TYPES = Object.freeze([
"term", "invariant", "example", "bounded_context" ])`;
`validateDomainItem(item)`; `parseDomainMarkdown(markdown)`;
`validateDomainMarkdown(markdown, { consumer = null } = {})`;
`projectGlossaryTerms(glossaryMarkdown, { consumer = null, confirmed_by = null,
source = null } = {})`; `renderDomainProjection(result)`. Types exported
type-only for domain/glossary/projection/render domain shapes; no extra runtime
export. Glossary helper: `parseGlossary(markdown)`;
`validateGlossaryDocument(markdown)` with identical results. All behavior,
codes/messages/order/digests/renders/non-mutation/throws match pre-extraction
modules and frozen fixtures.

### Compatibility and tests

`scripts/lib/domain-projection.mjs` re-exports the typed owner only;
`scripts/lib/decision-integrity.mjs` delegates only glossary helpers to the
typed owner while retaining all existing F9 exports/behavior; CLI scripts stay
unchanged. Differential parity proves wrapper/typed deep-equal results/digests/
renders across frozen cases and captured malformed/edge/throw inputs; purity/
import checks prove only allowed imports; type-only exports compile under
strict tsc/`satisfies` tests.

### Evidence and D3/D8

Migration evidence records pre/post baseline/hashes/fixture hashes/oracles,
exact cost commands/raw samples/limits and gates. D3/D8 match measured
boundaries output/counts/lists and record SPEC-0235 without claiming F10/F12/
F19 slices or wrapper retirement.

## Open Questions

None.

## Accepted Risks

None.

## Prompt Notes

- Requirements: extract F11 DomainProjection + pure glossary helper into
  strict-TS owners with exact runtime exports/type-only declarations; delegate
  decision-integrity glossary helpers preserving all other F9 behavior;
  thin re-export wrapper domain-projection same path/exports/behavior; unchanged
  CLIs; typed + differential/purity tests over frozen 11/17/5 and 20/9/7
  fixtures + captured oracles; migration evidence exact commands/raw samples/
  limits; D3/D8 measured sync; ten declared files, no behavior/schema/version/
  fixture/dependency/authority change.
- Entities: DomainProjection items/docs/options/projection/render,
  SCHEMA_VERSION/PRODUCER/ITEM_TYPES, validateDomainItem/parseDomainMarkdown/
  validateDomainMarkdown/projectGlossaryTerms/renderDomainProjection,
  parseGlossary/validateGlossaryDocument, glossary/ADR helpers boundary,
  accepted glossary, frozen fixtures, CLIs, D3/D8.
- Approach: capture baseline/oracles; extract glossary helper and domain owner
  with exact behavior; thin wrappers/delegation; typed and differential/purity
  tests; evidence/measurements; measured D3/D8 sync; gates/Results/status;
  local commit.
- Structure: spec, two typed owners, typed test, two legacy wrappers,
  differential/purity test, migration evidence, architecture/diagrams.
- Operations: Step 1 baseline/hashes/oracles/cost; Step 2 typed glossary +
  domain owners and wrappers; Step 3 tests; Step 4 evidence/measure boundaries/
  sync D3/D8; Step 5 gates/Results/status/commit locally.
- Norms: Model-free deterministic strict Node 24 erasable TS, no any/casts/
  non-null/forbidden tokens even in comments, purity/import rules, truthful
  counts/hashes/limits, no speedup claim, no fixture/history rewrite.
- Safeguards: Never edit outside ten declared files; never alter frozen
  fixtures/existing tests/CLIs/schema/version/behavior/authority/glossary or
  migrate full F9/F10/F12/F19; stop/report blocker rather than bypass.
- Tests: domain-projection existing/typed/differential, decision-integrity,
  decision-frontier, spec-contract, typed src tests, cli/release archive,
  full lib/selftest, typecheck, lint:code, boundaries, release:check, docs/
  catalog/evidence/skills, spec-check.

## Acceptance Criteria

1. `src/capabilities/decisions/domain-projection.ts` and
   `src/capabilities/decisions/glossary.ts` are pure effect-free strict-TS
   owners with exact existing runtime exports/values plus type-only domain
   declarations, preserving behavior/findings/order/digests/renders/throws/
   non-mutation of pre-extraction modules.
2. `scripts/lib/domain-projection.mjs` is a thin compatibility re-export wrapper at the same path with the same
   exports/behavior; `scripts/lib/decision-integrity.mjs` preserves all
   existing exports/behavior while delegating only glossary helpers to typed
   `glossary.ts`; CLIs unchanged; frozen fixtures and existing tests stay
   byte-identical/green.
3. `src/capabilities/decisions/domain-projection.test.ts`,
   `scripts/lib/domain-projection-typed.test.mjs` and
   `docs/evals/domain-projection-migration.md` prove types, differential/edge/
   purity parity, captured oracles, measured cost with honest limits and gates.
4. `docs/architecture.md` and `docs/diagrams/README.md` D3/D8 sync to measured
   boundaries counts/lists/provenance including SPEC-0235 with no invented
   counts/debt removal/proposal claims.
5. Only the ten declared files change; all declared gates pass, spec-check
   holds, and this spec carries updated Results and `status: implemented`.

## Results

Implemented the F11 DomainProjection plus shared glossary-helper pure
strict-TypeScript migration across the ten declared files. No schema, version,
behavior, CLI, fixture, dependency, package/lockfile, CI, authority, policy,
glossary, ADR or historical artifact changed; no sanctioned hash edit was
required; no push, paid draw, network or model call occurred.

- **Typed owners, wrapper and delegation:** `src/capabilities/decisions/domain-projection.ts`
  (517 lines, SHA-256 `9144b50d…`) and `src/capabilities/decisions/glossary.ts`
  (154 lines, `ca5906a9…`) are strict Node 24 native erasable TypeScript pure
  owners. The DomainProjection owner imports only `node:crypto`, kernel
  `parseFrontmatter` and `./glossary.ts`; the glossary owner imports nothing;
  no `scripts/lib/` import, cycle, cast, `any`, non-null or TypeScript-ignore
  token exists. DomainProjection exports the exact 8 runtime names/values
  (`SCHEMA_VERSION`, `PRODUCER`, `ITEM_TYPES`, `validateDomainItem`,
  `parseDomainMarkdown`, `validateDomainMarkdown`, `projectGlossaryTerms`,
  `renderDomainProjection`) plus type-only domain declarations covering items,
  documents, options, findings, projections and renders; the glossary owner
  exports `parseGlossary` and `validateGlossaryDocument` plus type-only
  glossary declarations. Behavior, findings codes/paths/messages/order,
  digests, key order, renderer text/JSON, throws and non-mutation match the
  pre-extraction modules and captured oracles.
  `scripts/lib/domain-projection.mjs` (24 lines, `4e54fd0a…`) remains the thin
  compatibility re-export of the typed owner with the same exports; its
  side-effect import of the pure legacy `decision-integrity.mjs` keeps that
  module in the public CLI runtime closure/release-archive allowlist without
  archive policy change. `scripts/lib/decision-integrity.mjs` (311 lines,
  `14c0c32e…`) delegates/re-exports only `parseGlossary` and
  `validateGlossaryDocument` from the typed glossary owner while preserving
  every other F9 export/value/behavior and source purity (no full F9
  migration). `scripts/domain-projection.mjs` CLI is unchanged.
- **Tests and evidence:** `src/capabilities/decisions/domain-projection.test.ts`
  (4 tests) uses `satisfies`/type-level assertions and runtime smoke checks;
  `scripts/lib/domain-projection-typed.test.mjs` (10 tests) embeds the captured
  pre-extraction oracle over all 11 item / 17 domain / 5 glossary frozen cases,
  7 decision glossary document fixtures, the 58-term accepted glossary and 131
  captured malformed/edge/throw/renderer cases, plus wrapper/legacy identity
  and parity, determinism/non-mutation, drift negative control,
  purity/import/no-cycle/forbidden-token checks, decision-integrity delegation
  boundary and read-only CLI JSON/text parity. `docs/evals/domain-projection-migration.md`
  records the pinned pre-extraction baseline/hashes/oracles, exact measurement
  commands, raw single-host n=5 pre/post typecheck/import/focused-test samples
  with honest limits, parity matrix, test counts, purity/boundary observations
  and gates.
- **Frozen surfaces:** `scripts/lib/fixtures/domain-projections.json` (11/17/5,
  `969cb0c1…`), `scripts/lib/fixtures/decision-integrity.json` (20/9/7,
  `60f8f5a4…`), `scripts/lib/domain-projection.test.mjs` (5 tests,
  `e090eb68…`), `scripts/lib/decision-integrity.test.mjs` (8 tests,
  `ab8779fa…`), `scripts/domain-projection.mjs` (`38bdc596…`),
  `src/kernel/contracts/markdown.ts` (`517e46d1…`) and the 58-term
  `docs/glossary.md` (`2105f895…`) stay byte-identical; existing tests remain
  green.
- **D3/D8 sync:** `docs/architecture.md` and `docs/diagrams/README.md` reflect
  the measured `npm run --silent boundaries` output (`191 modules, 604
  dependencies cruised, 0 violations, 0 cycles`; 182 repository modules,
  capabilities 39 -> 41; scripts/lib -> typed capabilities imports 13 -> 15,
  capabilities -> kernel parser 3 -> 4, scripts/lib -> kernel 1 -> 0), add
  `SPEC-0235` and the evidence provenance, type-only module lists and
  regeneration text, preserve the exact four allowlisted debt edges and keep
  remaining migrations proposed (not shipped). No counts, debt removal or
  shipped claims were invented.
- **Gates observed green:** existing domain-projection 5, decision-integrity 8,
  decision-frontier 5, spec-contract 14, release-archive 16, cli 33; new typed
  differential 10 and typed source 4; typed `src/**/*.test.ts` 27; full
  `scripts/lib/*.test.mjs` 933/933; `npm run --silent selftest` exit 0;
  `npm run --silent typecheck` exit 0; `npm run --silent lint:code` 85 baseline
  findings across 65 files, 0 new/stale; `npm run --silent boundaries`
  191/604/0; `npm run --silent release:check` 17 checks; docs-assurance 7
  documents, 2 SVG, 7 Mermaid, 0 errors/warnings; catalog 20/4/8;
  check-evidence 6/0/0; validate-skills 18; `git diff --check` clean;
  `spec-check --base a861e84` holds with the diff touching exactly the ten
  declared files.
