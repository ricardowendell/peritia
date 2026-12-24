---
spec: SPEC-0235
spec_sha: f4313b839b98748ba74e8a58978a2483eda27ce76f3b63a85b29d82916ec0e3a
contract_sha: 0acd862220f44cf835bef4da0b8e9b37ff0e1934ac7df488fa7ff0bd65932cb4
---

# Implementation Prompt: SPEC-0235 DomainProjection pure strict-TypeScript migration with glossary helper

## Source Spec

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

## Requirements

- [required] [OB-1] The implementation MUST create strict Node 24 native erasable TypeScript pure owners `src/capabilities/decisions/domain-projection.ts` and `src/capabilities/decisions/glossary.ts` with no filesystem, process, git, network, clock, randomness, model or new dependency access, importing only `node:crypto`/typed kernel `parseFrontmatter` and each other (no `scripts/lib/` import, no cycle). (source: SPEC-0235 OB-1).
- [required] [OB-2] The typed DomainProjection owner MUST export the exact existing runtime surface `SCHEMA_VERSION`, `PRODUCER`, `ITEM_TYPES`, `validateDomainItem`, `parseDomainMarkdown`, `validateDomainMarkdown`, `projectGlossaryTerms` and `renderDomainProjection` with identical values, frozen objects/arrays, signatures, defaults, findings codes/paths/messages, ordering, digests, key insertion order, renderer text/JSON, non-mutating behavior and throws (source: SPEC-0235 OB-2).
- [required] [OB-3] it MUST also export type-only declarations covering the public domain shapes (domain items/documents/options, glossary entries/reports, projection/render results) with no extra runtime export. (source: SPEC-0235 OB-3).
- [required] [OB-4] The typed glossary helper MUST export `parseGlossary` and `validateGlossaryDocument` with identical behavior/findings/order/throws plus type-only declarations (source: SPEC-0235 OB-4).
- [required] [OB-5] `scripts/lib/decision-integrity.mjs` MUST delegate/re-export those two helpers from the typed owner while preserving every existing export name, value/identity, behavior, error shape and all other F9 functions/CLI output unchanged (no full F9 migration). (source: SPEC-0235 OB-5).
- [required] [OB-6] The implementation MUST keep `scripts/lib/domain-projection.mjs` as a thin compatibility re-export to the typed owner at the same path with the same exports/behavior (no duplicate logic) and keep `scripts/domain-projection.mjs` CLI behavior/help/exits/output unchanged. (source: SPEC-0235 OB-6).
- [required] [OB-7] The implementation MUST add strict typed `src/capabilities/decisions/domain-projection.test.ts` using `satisfies`/type-level assertions and runtime smoke checks, and `scripts/lib/domain-projection-typed.test.mjs` with captured pre-extraction behavior/digest oracles across the frozen 11 item/17 domain/5 glossary cases plus malformed/edge/throw/determinism/no-mutation cases, wrapper-vs-typed export identity/behavior parity for both legacy modules, purity/import/ forbidden-token checks and frozen fixture-hash preservation; tests use no casts/`any`/non-null/ts-ignore tokens even in comments and no dependency/ network/model draw. (source: SPEC-0235 OB-7).
- [required] [OB-8] The implementation MUST keep `scripts/lib/fixtures/domain-projections.json` (11/17/5), `scripts/lib/fixtures/decision-integrity.json` (20/9/7), `scripts/lib/domain-projection.test.mjs`, `scripts/lib/decision-integrity.test.mjs`, ADR/glossary semantics, accepted 58-entry `docs/glossary.md`, schema versions/producers and all historical artifacts byte-identical; existing tests stay unchanged and green (no sanctioned hash edit is required for this slice). (source: SPEC-0235 OB-8).
- [required] [OB-9] The implementation MUST create `docs/evals/domain-projection-migration.md` recording the pinned pre-extraction baseline (revision, host/platform/Node/npm/tool versions, line counts/SHA-256, exports, frozen fixture/test hashes, existing results), captured parity matrix, exact measurement commands and raw single-host n=5 pre/post samples for typecheck, module import (specifying dynamic import versus Node startup) and focused tests with what each measures, honest limits (or explicit non-statistical/single-run limit; no speedup/performance claim), new/typed test counts, purity/boundary observations and gates. (source: SPEC-0235 OB-9).
- [required] [OB-10] The implementation MUST sync `docs/architecture.md` and `docs/diagrams/README.md` D3/D8 counts, accessible text, typed capability list, provenance/registry rows and debt/proposal boundaries to actual measured `npm run --silent boundaries` output for the new typed modules (including SPEC-0235/evidence provenance), without inventing counts, removing existing debt edges or presenting proposals as shipped. (source: SPEC-0235 OB-10).
- [required] [OB-11] The implementation MUST NOT change runtime/CLI/validator/gate/collector/ bundle/review/evidence/contract behavior, schemas, versions, frozen fixtures/ E3/review fixtures/prompts/specs/glossary/ADR/policy/authority or package/ lockfile/CI; no new dependency, CLI/verb, wrapper path, store, graph engine, generic check harness, schema family, generated types/build step or paid/ model/network draw. (source: SPEC-0235 OB-11).
- [required] [OB-12] The implementation MUST update this spec's Results and `status: implemented` only after all declared gates pass in the worktree; only the ten declared files may change. (source: SPEC-0235 OB-12).
- [suggested] extract F11 DomainProjection + pure glossary helper into strict-TS owners with exact runtime exports/type-only declarations; delegate decision-integrity glossary helpers preserving all other F9 behavior; thin re-export wrapper domain-projection same path/exports/behavior; unchanged CLIs; typed + differential/purity tests over frozen 11/17/5 and 20/9/7 fixtures + captured oracles; migration evidence exact commands/raw samples/ limits; D3/D8 measured sync; ten declared files, no behavior/schema/version/ fixture/dependency/authority change. (source: SPEC-0235 Prompt Notes Requirements).

## Entities

- [suggested] DomainProjection items/docs/options/projection/render, SCHEMA_VERSION/PRODUCER/ITEM_TYPES, validateDomainItem/parseDomainMarkdown/ validateDomainMarkdown/projectGlossaryTerms/renderDomainProjection, parseGlossary/validateGlossaryDocument, glossary/ADR helpers boundary, accepted glossary, frozen fixtures, CLIs, D3/D8. (source: SPEC-0235 Prompt Notes Entities).

## Approach

- [suggested] capture baseline/oracles; extract glossary helper and domain owner with exact behavior; thin wrappers/delegation; typed and differential/purity tests; evidence/measurements; measured D3/D8 sync; gates/Results/status; local commit. (source: SPEC-0235 Prompt Notes Approach).

## Operations

- [suggested] Step 1 baseline/hashes/oracles/cost; Step 2 typed glossary + domain owners and wrappers; Step 3 tests; Step 4 evidence/measure boundaries/ sync D3/D8; Step 5 gates/Results/status/commit locally. (source: SPEC-0235 Prompt Notes Operations).

## Norms

- [suggested] Model-free deterministic strict Node 24 erasable TS, no any/casts/ non-null/forbidden tokens even in comments, purity/import rules, truthful counts/hashes/limits, no speedup claim, no fixture/history rewrite. (source: SPEC-0235 Prompt Notes Norms).

## Safeguards

- [suggested] Never edit outside ten declared files; never alter frozen fixtures/existing tests/CLIs/schema/version/behavior/authority/glossary or migrate full F9/F10/F12/F19; stop/report blocker rather than bypass. (source: SPEC-0235 Prompt Notes Safeguards).

## Structure

- [write] `docs/specs/active/SPEC-0235-domain-projection-pure-strict-typescript-migration.md` — allowed implementation path.
- [write] `src/capabilities/decisions/domain-projection.ts` — allowed implementation path.
- [write] `src/capabilities/decisions/glossary.ts` — allowed implementation path.
- [write] `src/capabilities/decisions/domain-projection.test.ts` — allowed implementation path.
- [write] `scripts/lib/domain-projection.mjs` — allowed implementation path.
- [write] `scripts/lib/decision-integrity.mjs` — allowed implementation path.
- [write] `scripts/lib/domain-projection-typed.test.mjs` — allowed implementation path.
- [write] `docs/evals/domain-projection-migration.md` — allowed implementation path.
- [write] `docs/architecture.md` — allowed implementation path.
- [write] `docs/diagrams/README.md` — allowed implementation path.

## Verification

- [required] AC-1: `src/capabilities/decisions/domain-projection.ts` and `src/capabilities/decisions/glossary.ts` are pure effect-free strict-TS owners with exact existing runtime exports/values plus type-only domain declarations, preserving behavior/findings/order/digests/renders/throws/ non-mutation of pre-extraction modules. (source: SPEC-0235 AC-1).
- [required] AC-2: `scripts/lib/domain-projection.mjs` is a thin compatibility re-export wrapper at the same path with the same exports/behavior; `scripts/lib/decision-integrity.mjs` preserves all existing exports/behavior while delegating only glossary helpers to typed `glossary.ts`; CLIs unchanged; frozen fixtures and existing tests stay byte-identical/green. (source: SPEC-0235 AC-2).
- [required] AC-3: `src/capabilities/decisions/domain-projection.test.ts`, `scripts/lib/domain-projection-typed.test.mjs` and `docs/evals/domain-projection-migration.md` prove types, differential/edge/ purity parity, captured oracles, measured cost with honest limits and gates. (source: SPEC-0235 AC-3).
- [required] AC-4: `docs/architecture.md` and `docs/diagrams/README.md` D3/D8 sync to measured boundaries counts/lists/provenance including SPEC-0235 with no invented counts/debt removal/proposal claims. (source: SPEC-0235 AC-4).
- [required] AC-5: Only the ten declared files change; all declared gates pass, spec-check holds, and this spec carries updated Results and `status: implemented`. (source: SPEC-0235 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
