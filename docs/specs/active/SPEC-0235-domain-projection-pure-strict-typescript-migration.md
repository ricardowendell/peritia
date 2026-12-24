---
id: SPEC-0235
title: DomainProjection pure strict-TypeScript migration with glossary helper
status: ready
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
