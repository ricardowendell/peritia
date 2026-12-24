---
id: SPEC-0236
title: DecisionContract, CorrectionProposal and replay pure strict-TypeScript migration
status: implemented
priority: high
profile: refactor
milestone: V2.33.0
task: TASK-261
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-24
updated_at: 2026-12-24
source_docs:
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
depends_on: []
blocks: []
files:
  - docs/specs/active/SPEC-0236-decision-contract-correction-proposal-replay-strict-typescript-migration.md
  - src/capabilities/decisions/decision-contract.ts
  - src/capabilities/decisions/correction-proposal.ts
  - src/capabilities/decisions/decision-replay.ts
  - src/capabilities/decisions/decision-families.test.ts
  - scripts/lib/decision-contract.mjs
  - scripts/lib/correction-proposal.mjs
  - scripts/lib/decision-replay.mjs
  - scripts/lib/decision-contract-typed.test.mjs
  - scripts/lib/correction-proposal-typed.test.mjs
  - scripts/lib/decision-replay-typed.test.mjs
  - docs/evals/decision-families-migration.md
  - docs/architecture.md
  - docs/diagrams/README.md
tests:
  - node --test scripts/lib/decision-contract.test.mjs
  - node --test scripts/lib/correction-proposal.test.mjs
  - node --test scripts/lib/decision-replay.test.mjs
  - node --test scripts/lib/decision-contract-typed.test.mjs
  - node --test scripts/lib/correction-proposal-typed.test.mjs
  - node --test scripts/lib/decision-replay-typed.test.mjs
  - node --test src/capabilities/decisions/decision-families.test.ts
  - node --test scripts/lib/decision-frontier.test.mjs
  - node --test scripts/lib/domain-projection.test.mjs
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
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0236-decision-contract-correction-proposal-replay-strict-typescript-migration.md --base HEAD~1
---

# SPEC-0236: DecisionContract, CorrectionProposal and replay pure strict-TypeScript migration

> **V2.33.0 Tier 2 gap slice S3 under `ADR-0016`/`ADR-0017` from `SPEC-0233`.**
> Extract the three coupled pure legacy decision modules
> (`decision-contract.mjs`, `correction-proposal.mjs`, `decision-replay.mjs`)
> into strict Node 24 erasable TypeScript owners with exported runtime/type
> declarations behind thin compatibility wrappers, preserving exact contract/
> corpus/digest/checker/replay semantics, corpus bytes, `contractVersion`
> casing, `REPLAY_ENABLED = false` and all 57 existing tests. No schema,
> version, behavior, CLI, corpus, dependency, authority or F9/F10/F11/F19
> change.

## Purpose

`SPEC-0233` recorded `F12 DecisionContract`/`CorrectionProposal`/read-only replay
as gap P3/S3: three legacy `.mjs` owners (607 + 532 + 223 lines) with no
strict-TS owner/types, internal coupling `decision-replay.mjs ->
decision-contract.mjs`, duplicated behavior-defining canonical/digest helpers
and frozen corpora (`docs/analysis/semantic-decisions/` 202 files,
`docs/analysis/correction-learning/` 9 files). It is the third and largest
bounded legacy migration slice after F10/F11 and has no dependency on them.

## User Outcome

Consumers, checkers and existing tests import the same three
`scripts/lib/*.mjs` paths and receive identical exports, validation findings/
codes/messages, rules-arm decisions, proposals/analysis, replay behavior/
refusals, hashes/digests, JSON/text key orders, default-disabled replay and
throws; the single owners are strict TypeScript with exported domain types and
no effects, proven by typed/differential/purity tests over frozen corpora and
captured edge/malformed/throw oracles, with migration evidence, measured cost
and synced D3/D8 counts.

## Scope

- The implementation MUST create strict Node 24 native erasable TypeScript pure
  owners `src/capabilities/decisions/decision-contract.ts`,
  `src/capabilities/decisions/correction-proposal.ts` and
  `src/capabilities/decisions/decision-replay.ts` with no filesystem, process,
  git, network, clock, randomness, model or new dependency access, importing
  only `node:crypto` and each other in the same dependency direction
  (`decision-replay.ts` -> `decision-contract.ts`; no `scripts/lib/` import,
  no cycle).
- The typed owners MUST export the exact existing runtime surfaces, values,
  frozen constants, defaults and functions of each pre-extraction module
  (`CONTRACT_VERSION`, `QUESTION_KINDS`, `FUNCTION_IDS`, `SPLITS`, `FEATURES`,
  `ABSTAIN_REASONS`, `ERROR_CODES`, `SCORE_TOLERANCE`, `RULES_PROVENANCE`,
  `digestOf`, `questionDigest`, `questionFor`, `validateQuestion`,
  `validateAnswer`, `validatePair`, `distributionFor`, `decide` in contract;
  `CONTRACT_VERSION`, `CLASSES`, `SPLITS`, `APPLICABILITY`,
  `RATIONALE_STATUSES`, `TARGETS`, `EVALUATION_KINDS`, `PROMOTION`,
  `ABSTAIN_REASONS`, `ERROR_CODES`, `RULES_PROVENANCE`, `contextDigest`,
  `analyze`, `proposeFor`, `validateProposal`, `validateProposals` in
  correction proposal; `REPLAY_ENABLED`, `DEFAULT_MAX_PAYLOAD_BYTES`,
  `MAX_ATTEMPTS`, `TRANSPORT_REASONS`, `REPLAY_PROVENANCE`, `transportReason`,
  `answerFrom`, `replay` in replay); they MUST also export type-only
  declarations for their public domain shapes with no extra runtime export.
- The typed owners MUST preserve exact behavior: validation/diagnostic codes/
  paths/messages/order, rules-arm decisions and abstentions, proposal
  analysis/validation/context digests, hash algorithms/input framing,
  camelCase `contractVersion: "1.0.0"` fields, `PROMOTION = "none"`, replay
  disabled by default (`REPLAY_ENABLED = false`), transport classification,
  retry/attempt semantics, non-mutation, throws and JSON/text key order.
  Internal canonical/context-digest helpers MUST migrate with their consumers
  keeping exact bytes; do not substitute a different module's canonical helper
  unless exact byte/behavior parity is proven.
- The implementation MUST keep `scripts/lib/decision-contract.mjs`,
  `scripts/lib/correction-proposal.mjs` and `scripts/lib/decision-replay.mjs`
  as thin compatibility re-exports to the typed owners at the same paths with
  the same exports/behavior (no duplicate logic); read-only checkers
  `scripts/check-decision-corpus.mjs`, `scripts/check-decision-replay.mjs`,
  `scripts/check-correction-corpus.mjs` and all CLIs/consumers remain unchanged
  and green.
- The implementation MUST add strict typed
  `src/capabilities/decisions/decision-families.test.ts` using
  `satisfies`/type-level assertions and runtime smoke checks across exported
  types, plus `scripts/lib/decision-contract-typed.test.mjs`,
  `scripts/lib/correction-proposal-typed.test.mjs` and
  `scripts/lib/decision-replay-typed.test.mjs` with captured pre-extraction
  behavior/digest/throw oracles over frozen corpora/checker outputs and
  additional malformed/edge/determinism/no-mutation cases, wrapper-vs-typed
  export identity/behavior parity, purity/import/forbidden-token checks and
  corpus/fixture hash preservation; tests use no casts/`any`/non-null/
  `ts-ignore`/`ts-expect-error` tokens even in comments and no dependency/
  network/model draw.
- The implementation MUST keep all frozen corpora (`docs/analysis/
  semantic-decisions/` 202 files and `docs/analysis/correction-learning/` 9
  files), existing tests, checker expectations, contractVersion 1.0.0,
  `REPLAY_ENABLED = false`, promotion none/authority semantics and historical
  artifacts byte-identical; existing tests stay unchanged and green (no
  sanctioned hash edit is required for this slice).
- The implementation MUST create `docs/evals/decision-families-migration.md`
  recording the pinned pre-extraction baseline (revision, host/platform/Node/
  npm/tool versions, line counts/SHA-256, exports, corpus/test/checker hashes,
  existing results), captured parity matrix, exact measurement commands and raw
  single-host n=5 pre/post samples for typecheck, module import (specifying
  dynamic import versus Node startup) and focused tests with what each
  measures, honest limits (or explicit non-statistical/single-run limit; no
  speedup/performance claim), new/typed test counts, purity/boundary
  observations and gates.
- The implementation MUST sync `docs/architecture.md` and
  `docs/diagrams/README.md` D3/D8 counts, accessible text, typed capability
  list, provenance/registry rows and debt/proposal boundaries to actual
  measured `npm run --silent boundaries` output for the new typed modules
  (including SPEC-0236/evidence provenance), and MUST ensure the typed-test
  discovery wording in `docs/architecture.md` matches the existing quoted
  `src/**/*.test.ts` package/CI/catalog wiring (correcting it in place if
  still stale), without inventing counts, removing existing debt edges or
  presenting proposals as shipped.
- The implementation MUST NOT change runtime/checker/CLI/validator/gate/
  collector/bundle/review/evidence/contract behavior, schemas, versions,
  frozen corpora/fixtures/E3/review fixtures/prompts/specs/glossary/ADR/policy/
  authority or package/lockfile/CI; no new formal schema, version casing
  change, corpus rewrite/rehash, replay enablement, new dependency, CLI/verb,
  wrapper path, store, graph engine, generic check harness, generated types/
  build step, shared kernel extraction or paid/model/network draw.
- The implementation MUST update this spec's Results and `status: implemented`
  only after all declared gates pass in the worktree; only the fourteen
  declared files may change.

## Non-Goals

- No formal JSON Schema, no version/casing/`contractVersion` change, no corpus
  rewrite/rehash, no replay enablement, no new CLI/checker, no behavior/
  authority/policy change, no new dependency/package/CI, no generated types/
  build step, no F9/F10/F11/F19 migration or shared canonical kernel extraction
  and no paid/model/network draw.

## Contract

### Exported runtime surfaces (exact)

`decision-contract.ts`: `CONTRACT_VERSION = "1.0.0"`, `QUESTION_KINDS`,
`FUNCTION_IDS`, `SPLITS`, `FEATURES`, `ABSTAIN_REASONS`, `ERROR_CODES`,
`SCORE_TOLERANCE = 1e-6`, `RULES_PROVENANCE`, `digestOf`, `questionDigest`,
`questionFor(caseRecord, { rubric, budget } = {})`,
`validateQuestion(question, options = {})`,
`validateAnswer(question, answer, options = {})`,
`validatePair(question, answer, options = {})`,
`distributionFor(candidates, selectedId)`, `decide(caseRecord, contextText, { rubric, budget } = {})`
with pre-extraction behavior. `correction-proposal.ts`: `CONTRACT_VERSION =
"1.0.0"`, `CLASSES`, `SPLITS`, `APPLICABILITY`, `RATIONALE_STATUSES`,
`TARGETS`, `EVALUATION_KINDS`, `PROMOTION = "none"`, `ABSTAIN_REASONS`,
`ERROR_CODES`, `RULES_PROVENANCE`, `contextDigest(text)`,
`analyze(caseRecord, contextText)`, `proposeFor(caseRecord, contextText)`,
`validateProposal(proposal, options = {})`,
`validateProposals(proposals, { cases = [], knownSources } = {})`.
`decision-replay.ts`: `REPLAY_ENABLED = false`, `DEFAULT_MAX_PAYLOAD_BYTES =
2048`, `MAX_ATTEMPTS = 2`, `TRANSPORT_REASONS`, `REPLAY_PROVENANCE`,
`transportReason(body)`, `answerFrom(payload, body)`,
`replay(payload, question, options = {})`. Type-only declarations cover public
domain shapes; no extra runtime export.

### Compatibility, corpora and tests

Thin wrappers re-export owners only; checkers/CLIs/tests unchanged; frozen
corpora byte-identical; differential tests prove exact parity for all frozen
cases/checker outputs plus captured malformed/edge/throw inputs; typed tests
compile exported types; purity/import checks allow only `node:crypto` and
internal replay->contract edge.

### Evidence and D3/D8

Migration evidence records pre/post baseline/hashes/corpus hashes/oracles,
exact cost commands/raw samples/limits and gates. D3/D8 match measured
boundaries counts/lists and record SPEC-0236 without claiming other pending
slices or wrapper retirement.

## Open Questions

None.

## Accepted Risks

None.

## Prompt Notes

- Requirements: migrate three coupled pure F12 decision modules into strict-TS
  owners with exact runtime exports/constants/defaults/signatures/behavior +
  type-only declarations, only node:crypto + replay->contract imports; thin
  re-export wrappers same paths/exports/behavior; checkers/CLIs/existing 57
  tests/frozen corpora unchanged; typed + differential/purity tests with
  captured oracles over corpora/checker outputs + malformed/edge/throw cases;
  migration evidence exact commands/raw n=5 samples/limits; D3/D8 measured
  sync; fourteen declared files; no behavior/schema/version/corpus/dependency/
  authority change.
- Entities: DecisionContract question/answer/validation/rules arm/provenance,
  CorrectionProposal classes/analysis/proposal/validation/context digest,
  replay payload/transport/attempt/replay disabled, camelCase contractVersion,
  PROMOTION none, frozen corpora/checkers, wrappers, D3/D8.
- Approach: capture baseline/corpus/oracles; migrate contract then replay and
  correction preserving bytes/order; thin wrappers; typed/differential/purity
  tests; evidence/measurements; measured D3/D8 sync; gates/Results/status;
  local commit.
- Structure: spec, three typed owners, typed test, three wrappers, three
  differential tests, migration evidence, architecture/diagrams.
- Operations: Step 1 baseline/hashes/corpora/oracles/cost; Step 2 typed owners
  + wrappers; Step 3 tests; Step 4 evidence/measure boundaries/sync D3/D8;
  Step 5 gates/Results/status/commit locally.
- Norms: Model-free deterministic strict Node 24 erasable TS, no any/casts/
  non-null/forbidden tokens even in comments, purity/import rules, truthful
  counts/hashes/limits, no speedup claim, no corpus/fixture/history rewrite.
- Safeguards: Never edit outside fourteen declared files; never alter frozen
  corpora/tests/checkers/CLIs/schema/version/behavior/authority or migrate
  F9/F10/F11/F19; stop/report blocker rather than bypass constraints.
- Tests: three existing + three typed/differential suites, decision-families
  typed test, F10/F11 existing, cli/release archive, typed src tests, full lib/
  selftest, typecheck, lint:code, boundaries, release:check, docs/catalog/
  evidence/skills, spec-check.

## Acceptance Criteria

1. `src/capabilities/decisions/decision-contract.ts`,
   `correction-proposal.ts` and `decision-replay.ts` are pure effect-free
   strict-TS owners with exact existing runtime exports/values/signatures plus
   type-only domain declarations, preserving behavior/findings/decisions/
   proposals/replay/digests/throws/non-mutation and frozen corpora.
2. `scripts/lib/decision-contract.mjs`, `correction-proposal.mjs` and
   `decision-replay.mjs` are thin compatibility re-export wrappers at the same
   paths with the same exports/behavior; checkers/consumers/CLIs unchanged;
   frozen corpora and all 57 existing tests stay byte-identical/green.
3. `src/capabilities/decisions/decision-families.test.ts`, the three typed
   differential/purity tests and `docs/evals/decision-families-migration.md`
   prove types, parity, captured oracles, measured cost with honest limits and
   gates.
4. `docs/architecture.md` and `docs/diagrams/README.md` D3/D8 sync to measured
   boundaries counts/lists/provenance including SPEC-0236 with no invented
   counts/debt removal/proposal claims.
5. Only the fourteen declared files change; all declared gates pass,
   spec-check holds, and this spec carries updated Results and
   `status: implemented`.

## Results

Implemented the bounded pure F12 strict-TypeScript migration in the fourteen
declared files only, with model-free evidence in
[`docs/evals/decision-families-migration.md`](../../evals/decision-families-migration.md).

- **Typed owners and wrappers:** created
  `src/capabilities/decisions/decision-contract.ts` (17 runtime exports,
  imports only `node:crypto`),
  `src/capabilities/decisions/correction-proposal.ts` (16 runtime exports,
  imports only `node:crypto`) and
  `src/capabilities/decisions/decision-replay.ts` (8 runtime exports, imports
  only `./decision-contract.ts`), with type-only domain declarations and no
  casts/`any`/non-null/TypeScript-ignore tokens. `scripts/lib/decision-contract.mjs`,
  `scripts/lib/correction-proposal.mjs` and `scripts/lib/decision-replay.mjs`
  are thin single re-exports at the same paths with identical wrapper/typed
  identities and observable behavior; read-only checkers and CLIs are
  unchanged.
- **Parity/corpora:** captured pre-extraction oracles at base `1be7ccd` for all
  80 semantic-decision cases, 12 extension cases, 60 correction cases plus the
  60-proposal batch, 8 replay payloads, four checker outputs and 311 edge/
  malformed/throw inputs; pre/post oracle bytes were identical. Preserved all
  runtime exports, frozen constants, signatures/lengths, defaults, validation
  findings/codes/paths/messages/order, decisions/abstentions, proposals/
  analysis/digests, replay transport/retry/disabled default, camelCase
  `contractVersion: "1.0.0"`, `PROMOTION = "none"`, `REPLAY_ENABLED = false`,
  throws, non-mutation and JSON/text key order. Frozen corpora
  (`docs/analysis/semantic-decisions/` 202 files, tree
  `b99b424e33b35d23270a5d8c6ec19b4fdedb59e8cc7c5284772b67583a556b84`;
  `docs/analysis/correction-learning/` 9 files, tree
  `35e551348c08d0b4bb404cd155c3f861e3cf5bfbab4f78a50282dd42ffabe828`),
  existing tests, checkers and lockfile stayed byte-identical; no sanctioned
  hash edit was required.
- **Tests/evidence:** added strict
  `src/capabilities/decisions/decision-families.test.ts` (4 type/runtime tests)
  and `scripts/lib/decision-contract-typed.test.mjs` (9),
  `scripts/lib/correction-proposal-typed.test.mjs` (8) and
  `scripts/lib/decision-replay-typed.test.mjs` (8) differential/purity tests;
  existing 57 tests stay green. Recorded baseline/host/tool versions, corpus/
  test/checker hashes, parity matrix, exact measurement commands, raw
  single-host n=5 pre/post samples for typecheck, dynamic imports (not Node
  startup) and focused tests, honest limits with no speedup claim, and gates
  in `docs/evals/decision-families-migration.md`.
- **D3/D8 sync:** `docs/architecture.md` and `docs/diagrams/README.md` reflect
  measured `npm run --silent boundaries` output (`194 modules, 607 dependencies
  cruised, 0 violations, 0 cycles`; repository modules 182 -> 185,
  capabilities 41 -> 44; scripts/lib -> typed capabilities imports 15 -> 18;
  one directed replay->contract capability edge), add `SPEC-0236` and evidence
  provenance, preserve the exact four allowlisted debt edges and keep
  remaining migrations proposed (not shipped). Typed-test discovery wording
  already matched the existing quoted `node --test "src/**/*.test.ts"`
  package/CI/catalog wiring.
- **Gates observed green:** existing decision-contract 19, correction-proposal
  19, decision-replay 19; new typed differential 9 + 8 + 8; typed source
  decision-families 4; decision-frontier 5; domain-projection 5;
  release-archive 16; cli 33; typed `src/**/*.test.ts` 31; full
  `scripts/lib/*.test.mjs` 958/958; `npm run --silent selftest` exit 0;
  `npm run --silent typecheck` exit 0; `npm run --silent lint:code` 85 baseline
  findings across 69 files, 0 new/stale; `npm run --silent boundaries`
  194/607/0; `npm run --silent release:check` 17 checks; docs-assurance 7
  documents, 2 SVG, 7 Mermaid, 0 errors/warnings; catalog 20/4/8;
  check-evidence 6/0/0; validate-skills 18; `spec-check --base 1be7ccd` holds
  with the diff touching exactly the fourteen declared files.
