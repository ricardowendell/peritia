---
spec: SPEC-0236
spec_sha: 8497588a2a6452509bb39747cd53a5ea2ed37158c0ce882d0344eb8ae3f2249b
contract_sha: b23acb3accb8edc4c230b08781092a43a4ec90cc63698d9b3cee881dde3e0e91
---

# Implementation Prompt: SPEC-0236 DecisionContract, CorrectionProposal and replay pure strict-TypeScript migration

## Source Spec

- backlog/tasks/task-261 - architecture-DecisionContract-CorrectionProposal-and-replay-pure-strict-TypeScript-migration.md
- https://github.com/ricardowendell/peritia/issues/106
- docs/analysis/architecture/tier-2-contract-parity-audit.md
- docs/decisions/ADR-0016-strict-typescript-target-for-maintained-runtime.md
- docs/decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md
- docs/analysis/architecture/typescript-migration-rules.md
- scripts/lib/decision-contract.mjs
- scripts/lib/correction-proposal.mjs
- scripts/lib/decision-replay.mjs
- scripts/lib/decision-contract.test.mjs
- scripts/lib/correction-proposal.test.mjs
- scripts/lib/decision-replay.test.mjs

## Requirements

- [required] [OB-1] The implementation MUST create strict Node 24 native erasable TypeScript pure owners `src/capabilities/decisions/decision-contract.ts`, `src/capabilities/decisions/correction-proposal.ts` and `src/capabilities/decisions/decision-replay.ts` with no filesystem, process, git, network, clock, randomness, model or new dependency access, importing only `node:crypto` and each other in the same dependency direction (`decision-replay.ts` -> `decision-contract.ts`; no `scripts/lib/` import, no cycle). (source: SPEC-0236 OB-1).
- [required] [OB-2] The typed owners MUST export the exact existing runtime surfaces, values, frozen constants, defaults and functions of each pre-extraction module (`CONTRACT_VERSION`, `QUESTION_KINDS`, `FUNCTION_IDS`, `SPLITS`, `FEATURES`, `ABSTAIN_REASONS`, `ERROR_CODES`, `SCORE_TOLERANCE`, `RULES_PROVENANCE`, `digestOf`, `questionDigest`, `questionFor`, `validateQuestion`, `validateAnswer`, `validatePair`, `distributionFor`, `decide` in contract; `CONTRACT_VERSION`, `CLASSES`, `SPLITS`, `APPLICABILITY`, `RATIONALE_STATUSES`, `TARGETS`, `EVALUATION_KINDS`, `PROMOTION`, `ABSTAIN_REASONS`, `ERROR_CODES`, `RULES_PROVENANCE`, `contextDigest`, `analyze`, `proposeFor`, `validateProposal`, `validateProposals` in correction proposal; `REPLAY_ENABLED`, `DEFAULT_MAX_PAYLOAD_BYTES`, `MAX_ATTEMPTS`, `TRANSPORT_REASONS`, `REPLAY_PROVENANCE`, `transportReason`, `answerFrom`, `replay` in replay) (source: SPEC-0236 OB-2).
- [required] [OB-3] they MUST also export type-only declarations for their public domain shapes with no extra runtime export. (source: SPEC-0236 OB-3).
- [required] [OB-4] The typed owners MUST preserve exact behavior: validation/diagnostic codes/ paths/messages/order, rules-arm decisions and abstentions, proposal analysis/validation/context digests, hash algorithms/input framing, camelCase `contractVersion: "1.0.0"` fields, `PROMOTION = "none"`, replay disabled by default (`REPLAY_ENABLED = false`), transport classification, retry/attempt semantics, non-mutation, throws and JSON/text key order. (source: SPEC-0236 OB-4).
- [required] [OB-5] Internal canonical/context-digest helpers MUST migrate with their consumers keeping exact bytes; do not substitute a different module's canonical helper unless exact byte/behavior parity is proven. (source: SPEC-0236 OB-5).
- [required] [OB-6] The implementation MUST keep `scripts/lib/decision-contract.mjs`, `scripts/lib/correction-proposal.mjs` and `scripts/lib/decision-replay.mjs` as thin compatibility re-exports to the typed owners at the same paths with the same exports/behavior (no duplicate logic); read-only checkers `scripts/check-decision-corpus.mjs`, `scripts/check-decision-replay.mjs`, `scripts/check-correction-corpus.mjs` and all CLIs/consumers remain unchanged and green. (source: SPEC-0236 OB-6).
- [required] [OB-7] The implementation MUST add strict typed `src/capabilities/decisions/decision-families.test.ts` using `satisfies`/type-level assertions and runtime smoke checks across exported types, plus `scripts/lib/decision-contract-typed.test.mjs`, `scripts/lib/correction-proposal-typed.test.mjs` and `scripts/lib/decision-replay-typed.test.mjs` with captured pre-extraction behavior/digest/throw oracles over frozen corpora/checker outputs and additional malformed/edge/determinism/no-mutation cases, wrapper-vs-typed export identity/behavior parity, purity/import/forbidden-token checks and corpus/fixture hash preservation; tests use no casts/`any`/non-null/ `ts-ignore`/`ts-expect-error` tokens even in comments and no dependency/ network/model draw. (source: SPEC-0236 OB-7).
- [required] [OB-8] The implementation MUST keep all frozen corpora (`docs/analysis/ semantic-decisions/` 202 files and `docs/analysis/correction-learning/` 9 files), existing tests, checker expectations, contractVersion 1.0.0, `REPLAY_ENABLED = false`, promotion none/authority semantics and historical artifacts byte-identical; existing tests stay unchanged and green (no sanctioned hash edit is required for this slice). (source: SPEC-0236 OB-8).
- [required] [OB-9] The implementation MUST create `docs/evals/decision-families-migration.md` recording the pinned pre-extraction baseline (revision, host/platform/Node/ npm/tool versions, line counts/SHA-256, exports, corpus/test/checker hashes, existing results), captured parity matrix, exact measurement commands and raw single-host n=5 pre/post samples for typecheck, module import (specifying dynamic import versus Node startup) and focused tests with what each measures, honest limits (or explicit non-statistical/single-run limit; no speedup/performance claim), new/typed test counts, purity/boundary observations and gates. (source: SPEC-0236 OB-9).
- [required] [OB-10] The implementation MUST sync `docs/architecture.md` and `docs/diagrams/README.md` D3/D8 counts, accessible text, typed capability list, provenance/registry rows and debt/proposal boundaries to actual measured `npm run --silent boundaries` output for the new typed modules (including SPEC-0236/evidence provenance) (source: SPEC-0236 OB-10).
- [required] [OB-11] and MUST ensure the typed-test discovery wording in `docs/architecture.md` matches the existing quoted `src/**/*.test.ts` package/CI/catalog wiring (correcting it in place if still stale), without inventing counts, removing existing debt edges or presenting proposals as shipped. (source: SPEC-0236 OB-11).
- [required] [OB-12] The implementation MUST NOT change runtime/checker/CLI/validator/gate/ collector/bundle/review/evidence/contract behavior, schemas, versions, frozen corpora/fixtures/E3/review fixtures/prompts/specs/glossary/ADR/policy/ authority or package/lockfile/CI; no new formal schema, version casing change, corpus rewrite/rehash, replay enablement, new dependency, CLI/verb, wrapper path, store, graph engine, generic check harness, generated types/ build step, shared kernel extraction or paid/model/network draw. (source: SPEC-0236 OB-12).
- [required] [OB-13] The implementation MUST update this spec's Results and `status: implemented` only after all declared gates pass in the worktree; only the fourteen declared files may change. (source: SPEC-0236 OB-13).
- [suggested] migrate three coupled pure F12 decision modules into strict-TS owners with exact runtime exports/constants/defaults/signatures/behavior + type-only declarations, only node:crypto + replay->contract imports; thin re-export wrappers same paths/exports/behavior; checkers/CLIs/existing 57 tests/frozen corpora unchanged; typed + differential/purity tests with captured oracles over corpora/checker outputs + malformed/edge/throw cases; migration evidence exact commands/raw n=5 samples/limits; D3/D8 measured sync; fourteen declared files; no behavior/schema/version/corpus/dependency/ authority change. (source: SPEC-0236 Prompt Notes Requirements).

## Entities

- [suggested] DecisionContract question/answer/validation/rules arm/provenance, CorrectionProposal classes/analysis/proposal/validation/context digest, replay payload/transport/attempt/replay disabled, camelCase contractVersion, PROMOTION none, frozen corpora/checkers, wrappers, D3/D8. (source: SPEC-0236 Prompt Notes Entities).

## Approach

- [suggested] capture baseline/corpus/oracles; migrate contract then replay and correction preserving bytes/order; thin wrappers; typed/differential/purity tests; evidence/measurements; measured D3/D8 sync; gates/Results/status; local commit. (source: SPEC-0236 Prompt Notes Approach).

## Operations

- [suggested] Step 1 baseline/hashes/corpora/oracles/cost; Step 2 typed owners + wrappers; Step 3 tests; Step 4 evidence/measure boundaries/sync D3/D8; Step 5 gates/Results/status/commit locally. (source: SPEC-0236 Prompt Notes Operations).

## Norms

- [suggested] Model-free deterministic strict Node 24 erasable TS, no any/casts/ non-null/forbidden tokens even in comments, purity/import rules, truthful counts/hashes/limits, no speedup claim, no corpus/fixture/history rewrite. (source: SPEC-0236 Prompt Notes Norms).

## Safeguards

- [suggested] Never edit outside fourteen declared files; never alter frozen corpora/tests/checkers/CLIs/schema/version/behavior/authority or migrate F9/F10/F11/F19; stop/report blocker rather than bypass constraints. (source: SPEC-0236 Prompt Notes Safeguards).

## Structure

- [write] `docs/specs/active/SPEC-0236-decision-contract-correction-proposal-replay-strict-typescript-migration.md` — allowed implementation path.
- [write] `src/capabilities/decisions/decision-contract.ts` — allowed implementation path.
- [write] `src/capabilities/decisions/correction-proposal.ts` — allowed implementation path.
- [write] `src/capabilities/decisions/decision-replay.ts` — allowed implementation path.
- [write] `src/capabilities/decisions/decision-families.test.ts` — allowed implementation path.
- [write] `scripts/lib/decision-contract.mjs` — allowed implementation path.
- [write] `scripts/lib/correction-proposal.mjs` — allowed implementation path.
- [write] `scripts/lib/decision-replay.mjs` — allowed implementation path.
- [write] `scripts/lib/decision-contract-typed.test.mjs` — allowed implementation path.
- [write] `scripts/lib/correction-proposal-typed.test.mjs` — allowed implementation path.
- [write] `scripts/lib/decision-replay-typed.test.mjs` — allowed implementation path.
- [write] `docs/evals/decision-families-migration.md` — allowed implementation path.
- [write] `docs/architecture.md` — allowed implementation path.
- [write] `docs/diagrams/README.md` — allowed implementation path.

## Verification

- [required] AC-1: `src/capabilities/decisions/decision-contract.ts`, `correction-proposal.ts` and `decision-replay.ts` are pure effect-free strict-TS owners with exact existing runtime exports/values/signatures plus type-only domain declarations, preserving behavior/findings/decisions/ proposals/replay/digests/throws/non-mutation and frozen corpora. (source: SPEC-0236 AC-1).
- [required] AC-2: `scripts/lib/decision-contract.mjs`, `correction-proposal.mjs` and `decision-replay.mjs` are thin compatibility re-export wrappers at the same paths with the same exports/behavior; checkers/consumers/CLIs unchanged; frozen corpora and all 57 existing tests stay byte-identical/green. (source: SPEC-0236 AC-2).
- [required] AC-3: `src/capabilities/decisions/decision-families.test.ts`, the three typed differential/purity tests and `docs/evals/decision-families-migration.md` prove types, parity, captured oracles, measured cost with honest limits and gates. (source: SPEC-0236 AC-3).
- [required] AC-4: `docs/architecture.md` and `docs/diagrams/README.md` D3/D8 sync to measured boundaries counts/lists/provenance including SPEC-0236 with no invented counts/debt removal/proposal claims. (source: SPEC-0236 AC-4).
- [required] AC-5: Only the fourteen declared files change; all declared gates pass, spec-check holds, and this spec carries updated Results and `status: implemented`. (source: SPEC-0236 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
