---
spec: SPEC-0234
spec_sha: 1a35968076c299c78020558106ac4c5abdca9a60cb80ed3b0bb46d92ba983c6a
contract_sha: b187ad2f54d4cd79dfec34090d757ce0eaa075ec4fc87631eed8f1650c1cff09
---

# Implementation Prompt: SPEC-0234 DecisionFrontier pure strict-TypeScript migration

## Source Spec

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

## Requirements

- [required] [OB-1] The implementation MUST extract the pure `F10 DecisionFrontier` implementation into `src/capabilities/decisions/decision-frontier.ts` as strict Node 24 native erasable TypeScript with no filesystem, process, git, network, clock, randomness, model or new dependency access, importing only `node:crypto` and the existing typed `canonical` helper from `src/capabilities/evidence/contract.ts` (no `scripts/lib/` import, no cycle). (source: SPEC-0234 OB-1).
- [required] [OB-2] The typed owner MUST export the exact existing runtime surface `SCHEMA_VERSION`, `PRODUCER`, `DISPOSITIONS`, `shouldPersistFrontier`, `validateDecisionFrontier`, `projectUnresolvedQuestions`, `applyFrontierToReadiness` and `renderDecisionFrontier` with identical values, frozen objects/arrays, signatures, defaults, validation codes/paths/ messages, findings ordering, digest algorithm/domain, key insertion order, renderer text/JSON, non-mutating behavior, throws and `authorization: false` (source: SPEC-0234 OB-2).
- [required] [OB-3] it MUST also export type-only TypeScript declarations covering its public domain shapes (frontier/document/nodes/options, findings, validation result, OpenQuestionSet/projection result, readiness bridge input/output and renderer input) with no additional runtime export. (source: SPEC-0234 OB-3).
- [required] [OB-4] The implementation MUST keep `scripts/lib/decision-frontier.mjs` as a thin compatibility re-export to the typed owner preserving every existing export name, runtime value/identity, object/function behavior, error/throw shape and existing consumer behavior; `scripts/decision-frontier.mjs` CLI, help, exits (source: SPEC-0234 OB-4).
- [required] [OB-5] output MUST remain functionally unchanged. (source: SPEC-0234 OB-5).
- [required] [OB-6] The implementation MUST add an independent strict-typed `src/capabilities/decisions/decision-frontier.test.ts` using `satisfies`/ type-level assertions against exported types and runtime smoke checks, plus `scripts/lib/decision-frontier-typed.test.mjs` with captured pre-extraction behavior/digest oracles across the frozen 25 validation/4 projection/6 readiness cases and additional malformed/edge/throw/determinism/no-mutation cases, wrapper-vs-typed export identity/behavior parity, purity/import/ forbidden-token checks and frozen fixture-hash preservation; tests use no casts/`any`/non-null/ts-ignore tokens even in comments and no dependency/ network/model draw. (source: SPEC-0234 OB-6).
- [required] [OB-7] The implementation MUST keep `scripts/lib/fixtures/decision-frontiers.json` (25/4/6 cases), `scripts/lib/decision-frontier.test.mjs`, ADR-0006 semantics, schema version `1.0.0`, producer identity and all historical artifacts byte-identical; the existing 5 tests and fixture stay unchanged and green. (source: SPEC-0234 OB-7).
- [required] [OB-8] The implementation MUST update ONLY the sanctioned frozen hash entries required by the changed wrapper chain: the `"scripts/lib/decision-frontier.mjs"` entry in `scripts/lib/spec-contract-typed.test.mjs` `FROZEN_HASHES`, the `SPEC_CONTRACT_TYPED_HASH` constant in `scripts/lib/implementation-contract-typed.test.mjs`, and the `"scripts/lib/spec-contract-typed.test.mjs"` entry in `scripts/lib/implementation-schema-parity.test.mjs` `FROZEN_HASHES` (`b9b594840f39c9af89dae7a150d7d3369f922d07d5a9ad48287cbeb44362214c` -> `a3cca6e937e1a2f70830f70926a73c2d940c518c93787347373f8eaa12c558d3`), preserving every other hash/fixture oracle/ consumer assertion/test and leaving historical `docs/evals/spec-contract-migration-pilot.md` untouched; record the exact old/new hashes and reason in `docs/evals/decision-frontier-migration.md`. (source: SPEC-0234 OB-8).
- [required] [OB-9] The implementation MUST create `docs/evals/decision-frontier-migration.md` recording the pinned pre-extraction baseline (revision, host/platform/Node/npm/tool versions, line count/SHA-256, exports, frozen fixture/test hashes, existing results), captured parity matrix, exact measurement commands and raw single-host n=5 pre/post samples for typecheck, module import (specifying dynamic import versus Node startup) and focused tests with what each command measures, honest limits (or explicit non-statistical/single-run limit; no speedup or performance claim), new/typed test counts, purity/boundary observations, sanctioned hash old/new values and gates. (source: SPEC-0234 OB-9).
- [required] [OB-10] The implementation MUST sync `docs/architecture.md` and `docs/diagrams/README.md` D3/D8 counts, accessible text, typed capability list, provenance/registry rows and debt/proposal boundaries to the actual measured `npm run --silent boundaries` output for the new pure typed owner (including SPEC-0234/evidence provenance) (source: SPEC-0234 OB-10).
- [required] [OB-11] and MUST correct the existing false typed-test discovery wording in `docs/architecture.md` in place to state the actual existing `node --test "src/**/*.test.ts"` package/CI/catalog wiring (with no package/CI/catalog change), without inventing counts, removing existing debt edges or presenting proposals as shipped. (source: SPEC-0234 OB-11).
- [required] [OB-12] The implementation MUST NOT change runtime/CLI/validator/gate/collector/ bundle/review/evidence/contract behavior, schemas, versions, frozen fixtures/ E3/review fixtures/prompts/specs/glossary/ADR/policy/authority or package/ lockfile/CI; no new dependency, CLI/verb, wrapper path, store, graph engine, generic check harness, schema family, generated types/build step, unknown- field behavior or duplicate validation rules; no paid/model/network draw. (source: SPEC-0234 OB-12).
- [required] [OB-13] The implementation MUST update this spec's Results and `status: implemented` only after all declared gates pass in the worktree; only the eleven declared files may change. (source: SPEC-0234 OB-13).
- [suggested] extract F10 DecisionFrontier pure implementation into strict-TS `src/capabilities/decisions/decision-frontier.ts` with exact 8 runtime exports + type-only domain declarations, only node:crypto/typed canonical imports; thin compatibility wrapper at the same path with the same exports/behavior (re-export-only) `scripts/lib/decision-frontier.mjs`; typed + differential/purity tests using frozen 25/4/6 fixture and captured malformed/edge/throw oracles; migration evidence with measured single-host cost/honest limits; D3/D8 sync measured counts; sanctioned decision-frontier.mjs/spec-contract-typed hash entries + SPEC_CONTRACT_TYPED_HASH updates only; correct stale typed-test discovery wording; no behavior/schema/version/ CLI/fixture/dependency/authority/policy change. (source: SPEC-0234 Prompt Notes Requirements).

## Entities

- [suggested] DecisionFrontier document/nodes/options/findings, SCHEMA_VERSION/ PRODUCER/DISPOSITIONS, shouldPersistFrontier/validateDecisionFrontier/ projectUnresolvedQuestions/applyFrontierToReadiness/renderDecisionFrontier, OpenQuestionSet, SpecReadinessReport bridge, canonical digests, frozen `decision-frontiers.json` 25/4/6, CLI `scripts/decision-frontier.mjs`, D3/D8. (source: SPEC-0234 Prompt Notes Entities).

## Approach

- [suggested] record pre-extraction baseline/oracles; implement strict-TS owner preserving exact behavior/order/messages/digests; thin wrapper re-export preserving path/exports/behavior; add typed and differential/purity tests; run gates; sync D3/D8 from measured boundaries; write evidence; update Results/status; commit locally. (source: SPEC-0234 Prompt Notes Approach).

## Operations

- [suggested] Step 1 capture baseline hashes/fixture/oracles/exports/cost; Step 2 implement owner + wrapper; Step 3 add typed/differential/purity tests; Step 4 write evidence, measure boundaries and sync D3/D8; Step 5 run all gates, update spec Results/status, commit locally without push. (source: SPEC-0234 Prompt Notes Operations).

## Norms

- [suggested] Model-free deterministic strict Node 24 erasable TS, no any/casts/ non-null/forbidden tokens even in comments, purity/import rules, truthful counts/hashes/limits, no speedup claim, no fixture rewrite/history. (source: SPEC-0234 Prompt Notes Norms).

## Safeguards

- [suggested] Never edit outside eleven declared files; never alter frozen fixture/existing tests other than the three sanctioned hash-entry updates/ CLI/schema/version/behavior/authority or migrate F11/F12/F9/F19; stop/report blocker rather than bypass constraints. (source: SPEC-0234 Prompt Notes Safeguards).

## Structure

- [write] `docs/specs/active/SPEC-0234-decision-frontier-pure-strict-typescript-migration.md` — allowed implementation path.
- [write] `src/capabilities/decisions/decision-frontier.ts` — allowed implementation path.
- [write] `src/capabilities/decisions/decision-frontier.test.ts` — allowed implementation path.
- [write] `scripts/lib/decision-frontier.mjs` — allowed implementation path.
- [write] `scripts/lib/decision-frontier-typed.test.mjs` — allowed implementation path.
- [write] `docs/evals/decision-frontier-migration.md` — allowed implementation path.
- [write] `docs/architecture.md` — allowed implementation path.
- [write] `docs/diagrams/README.md` — allowed implementation path.
- [write] `scripts/lib/spec-contract-typed.test.mjs` — allowed implementation path.
- [write] `scripts/lib/implementation-contract-typed.test.mjs` — allowed implementation path.
- [write] `scripts/lib/implementation-schema-parity.test.mjs` — allowed implementation path.

## Verification

- [required] AC-1: `src/capabilities/decisions/decision-frontier.ts` is a pure effect-free strict-TS owner exporting the exact 8 runtime names/values and type-only domain declarations; it imports only `node:crypto` and typed `canonical` and preserves all behavior/digests/messages/renders/throws/non-mutation of the pre-extraction module. (source: SPEC-0234 AC-1).
- [required] AC-2: `scripts/lib/decision-frontier.mjs` is a thin compatibility wrapper at the same path with the same exports/behavior (re-export-only implementation); `scripts/decision-frontier.mjs` CLI remains unchanged; frozen fixture (25/4/6), the existing 5 DecisionFrontier tests and all other existing tests stay byte-identical/green except only the three sanctioned hash-entry updates in `scripts/lib/spec-contract-typed.test.mjs`, `scripts/lib/implementation-contract-typed.test.mjs` and `scripts/lib/implementation-schema-parity.test.mjs`. (source: SPEC-0234 AC-2).
- [required] AC-3: `src/capabilities/decisions/decision-frontier.test.ts`, `scripts/lib/decision-frontier-typed.test.mjs` and `docs/evals/decision-frontier-migration.md` prove types, differential/edge/ purity parity, captured oracles, measured cost with honest limits and gates. (source: SPEC-0234 AC-3).
- [required] AC-4: `docs/architecture.md` and `docs/diagrams/README.md` D3/D8 sync to measured boundaries counts/lists/provenance including SPEC-0234 with the typed-test discovery wording corrected in place to match the existing quoted glob/ catalog wiring, and no invented counts/debt removal/proposal claims. (source: SPEC-0234 AC-4).
- [required] AC-5: Only the eleven declared files change; all declared gates pass, spec-check holds, and this spec carries updated Results and `status: implemented`. (source: SPEC-0234 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
