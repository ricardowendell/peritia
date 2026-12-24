# DecisionContract, CorrectionProposal and replay strict-TypeScript migration — model-free evidence (`SPEC-0236`)

Status: model-free evidence for `SPEC-0236` (`V2.33.0`, `TASK-261`, issue `#106`):
the bounded Tier 2 gap slice S3 from the `SPEC-0233` audit queue (`F12
DecisionContract`, `CorrectionProposal` and read-only replay). Observed on one
macOS arm64 host: `Darwin 27.2.0`, macOS `27.2.1`, Apple M4 Max, 14 logical
CPUs, `38654705664` bytes memory, Node `v24.22.3`, npm `11.19.1`, Git `2.56.1`,
TypeScript `7.0.2`, `dependency-cruiser@18.9.1`, `@swc/core@1.16.31`,
`@types/node@24.19.5`, `oxlint@1.98.0`, `oxlint-tsgolint@7.1.2000`,
`commander@15.1.0`. Model/API cost: **$0, 0 tokens, 0 paid/model calls** (all
commands are deterministic and model-free). No network call, paid run,
repository/global mutation, push, tag or publication is involved. The
worktree's gitignored `node_modules/` was populated with offline
`npm ci --offline --no-audit --no-fund` from the local pinned dependency cache;
`package.json` and `package-lock.json` were unchanged and no network download
ran. Test fixtures used only isolated OS temp directories that were removed;
the temporary oracle capture script also lived under the OS temp directory and
was removed.

Base revision: `1be7ccdfdd61f673479b479639e7a084413158fb` (`1be7ccd`, branch
`pdlc/SPEC-0236-decision-contract-correction-proposal-replay-strict-typescript-migration`).
Related records: [`docs/architecture.md`](../architecture.md),
[`docs/diagrams/README.md`](../diagrams/README.md),
[`ADR-0016`](../decisions/ADR-0016-strict-typescript-target-for-maintained-runtime.md),
[`ADR-0017`](../decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md),
[`docs/analysis/architecture/typescript-migration-rules.md`](../analysis/architecture/typescript-migration-rules.md),
[`docs/evals/tier-2-contract-parity-audit.md`](tier-2-contract-parity-audit.md),
[`docs/evals/decision-frontier-migration.md`](decision-frontier-migration.md),
[`docs/evals/domain-projection-migration.md`](domain-projection-migration.md),
[`SPEC-0236`](../specs/active/SPEC-0236-decision-contract-correction-proposal-replay-strict-typescript-migration.md),
and the frozen consumer surfaces `scripts/lib/decision-contract.mjs`,
`scripts/lib/correction-proposal.mjs`, `scripts/lib/decision-replay.mjs`,
`scripts/lib/decision-contract.test.mjs`,
`scripts/lib/correction-proposal.test.mjs`,
`scripts/lib/decision-replay.test.mjs`, `scripts/check-decision-corpus.mjs`,
`scripts/check-decision-replay.mjs`, `scripts/check-correction-corpus.mjs`,
`docs/analysis/semantic-decisions/` and
`docs/analysis/correction-learning/`.

## Frozen pre-extraction baseline (`1be7ccd`)

Before any edit, the three legacy modules, their frozen corpora, tests,
checkers and the shared toolchain were:

| Path | Lines | SHA-256 | Role |
| --- | ---: | --- | --- |
| `scripts/lib/decision-contract.mjs` | 607 | `de30b74bfc9dbeb60d4b3ef544a60e341492ed764ac271605afb65efe1d8f952` | Single pre-extraction DecisionContract implementation; 17 runtime exports; imports only `node:crypto`; internal `canonical`/`sha256` digest helpers. |
| `scripts/lib/correction-proposal.mjs` | 532 | `ba83034c13b5afbb6ecdeaf7aa9e8307a2f259ca20bc125fed2ca883fb9db1a6` | Single pre-extraction CorrectionProposal implementation; 16 runtime exports; imports only `node:crypto`; internal `contextDigest` helper. |
| `scripts/lib/decision-replay.mjs` | 223 | `bde091c5042d0922e9f21e80c807fee48c0ee1ee4e38dd77e6bb58724228d0fd` | Single pre-extraction replay adapter; 8 runtime exports; imports `CONTRACT_VERSION` and `validateAnswer` from `./decision-contract.mjs`. |
| `scripts/lib/decision-contract.test.mjs` | 420 | `12cba9c5af12f4bed59ed0850534527d9eee8c55c15827959a4ebbe0130c3afe` | Existing unmodified model-free test (19 tests). |
| `scripts/lib/correction-proposal.test.mjs` | 402 | `ac5a560b46021e280e90830965a245b535fbcfb91417b162cbde4a9942d0a536` | Existing unmodified model-free test (19 tests). |
| `scripts/lib/decision-replay.test.mjs` | 357 | `ba25a76c5c959ecb0bcc14eb9ecaf64281f4122ea2012a2cdf0777faf2da891a` | Existing unmodified model-free test (19 tests). |
| `scripts/check-decision-corpus.mjs` | 638 | `75147a5f0f49ffc56bed6fbe90f3721671b9e78ec4eaeaf7a23ae7a8f8f51ccb` | Unchanged read-only checker importing the compatibility path. |
| `scripts/check-decision-replay.mjs` | 412 | `26ba0684e1e65cc879645c936a9ae0cd8be057518a079506cb9dcdd8e2fc5100` | Unchanged read-only checker importing both compatibility paths. |
| `scripts/check-correction-corpus.mjs` | 610 | `e41dcf4a4a99e1c98dc003360f34441b07efd522aa32db271a0e6b73c7f38f15` | Unchanged read-only checker importing the compatibility path. |
| `docs/analysis/semantic-decisions/` | 202 files | tree `b99b424e33b35d23270a5d8c6ec19b4fdedb59e8cc7c5284772b67583a556b84` | Frozen 80-case corpus + 12-case extension + 8-payload replay + prose; byte-identical. |
| `docs/analysis/correction-learning/` | 9 files | tree `35e551348c08d0b4bb404cd155c3f861e3cf5bfbab4f78a50282dd42ffabe828` | Frozen 60-case corpus + manifest + prose; byte-identical. |
| `package.json` | 43 | `7ee94ebd78b1ec038bf97bfd184fc627801bbd927c7e2edc8d8cca354bca2475` | Unchanged dependency manifest. |
| `package-lock.json` | — | `de5fa46417df8c7f8367ec44c6393dd5c365f63b7de8084df937da99c0f9888f` | Unchanged lockfile. |
| `tsconfig.json` | 26 | `755ffdbe53ad3f3012f46da851b0e53999a442db427aa7471c133f76b01899e7` | Unchanged strict Node 24 erasable TypeScript config. |
| `.dependency-cruiser.mjs` | — | `48c480cca8244093358536601a0c676ed66fc7a7d720bfe225950851a2472a9f` | Unchanged boundary rules and four allowlisted debt edges. |
| `scripts/lib/fixtures/oxlint-baseline.json` | 904 | `66e2dbe0497b13cd466a556af0444b79c39fbbb2d0b468a34c2cf375449cf412` | Unchanged lint baseline (85 findings across 65 files). |
| `docs/architecture.md` | 848 | `3fd79fa93dfadefd7f5a41c49448e7a715007c7b507ed6d5b449c37706229862` | Pre-extraction D3/D8 and rules baseline. |
| `docs/diagrams/README.md` | 78 | `3928f9731e9ad13a5d734e5960644df5ae5304d69bdbd38c0fef66c8f6dbd5c5` | Pre-extraction registry baseline. |

The three pre-extraction modules exposed exactly these runtime exports
(17 + 16 + 8) and function lengths:

- `decision-contract.mjs` (17): `CONTRACT_VERSION`, `QUESTION_KINDS`,
  `FUNCTION_IDS`, `SPLITS`, `FEATURES`, `ABSTAIN_REASONS`, `ERROR_CODES`,
  `SCORE_TOLERANCE`, `RULES_PROVENANCE`, `digestOf`, `questionDigest`,
  `questionFor` (length 1), `validateQuestion` (1), `validateAnswer` (2),
  `validatePair` (2), `distributionFor` (2), `decide` (2).
- `correction-proposal.mjs` (16): `CONTRACT_VERSION`, `CLASSES`, `SPLITS`,
  `APPLICABILITY`, `RATIONALE_STATUSES`, `TARGETS`, `EVALUATION_KINDS`,
  `PROMOTION` (`"none"`), `ABSTAIN_REASONS`, `ERROR_CODES`,
  `RULES_PROVENANCE`, `contextDigest` (1), `analyze` (2), `proposeFor` (2),
  `validateProposal` (1), `validateProposals` (1).
- `decision-replay.mjs` (8): `REPLAY_ENABLED` (`false`),
  `DEFAULT_MAX_PAYLOAD_BYTES` (`2048`), `MAX_ATTEMPTS` (`2`),
  `TRANSPORT_REASONS`, `REPLAY_PROVENANCE`, `transportReason` (1),
  `answerFrom` (2), `replay` (2).

### Pre-extraction command observations (`1be7ccd`)

| Command (from worktree root, `LC_ALL=C TZ=UTC`) | Observed result |
| --- | --- |
| `node --test scripts/lib/decision-contract.test.mjs scripts/lib/correction-proposal.test.mjs scripts/lib/decision-replay.test.mjs` | exit 0 — `tests 57`, `pass 57`, `fail 0`, `duration_ms 469.686625` |
| `node --test scripts/lib/decision-frontier.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0` |
| `node --test scripts/lib/domain-projection.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0` |
| `node --test scripts/lib/release-archive.test.mjs` | exit 0 — `tests 16`, `pass 16`, `fail 0` |
| `node --test scripts/lib/cli.test.mjs` | exit 0 — `tests 33`, `pass 33`, `fail 0` |
| `node --test "src/**/*.test.ts"` | exit 0 — `tests 27`, `pass 27`, `fail 0` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 933`, `pass 933`, `fail 0` |
| `npm run --silent typecheck` | exit 0 — empty stdout/stderr (TypeScript `7.0.2`) |
| `npm run --silent lint:code` | exit 0 — `85 findings across 65 files match 85 explicit baseline entries; 0 new, 0 stale` |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (191 modules, 604 dependencies cruised)` |
| `npm run --silent release:check` | exit 0 — `ok consumer smoke — archive agent-skills@1.1.0-preview.1 (1); checks 17; isolated HOME unchanged; workspace cleaned` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-catalog.mjs` | exit 0 — `20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots.` / `All clear.` |

### Captured pre-extraction oracles (`1be7ccd`)

A temporary (removed before the final gates and commit) model-free script
invoked the unmodified three modules before any edit and captured:

- exact `JSON.stringify` (including key insertion order) of 80 frozen
  semantic-decision cases across question build, question digest,
  `validateQuestion`, `decide`, `validateAnswer`, `validatePair` and
  `distributionFor` (8 JSON SHA-256 values per case);
- the same 8 values for all 12 frozen extension cases;
- exact analysis, `proposeFor` and `validateProposal` JSON SHA-256 values for
  all 60 frozen correction-learning cases plus the full 60-proposal
  `validateProposals` batch JSON;
- full recorded payload JSON and exact replay outcome JSON for all 8 frozen
  replay payloads;
- 155 DecisionContract edge/malformed/throw inputs, 87 CorrectionProposal
  edge/malformed/throw inputs and 69 replay edge/malformed/throw inputs
  (including `null`/`undefined`/array/primitive inputs, marker values for
  `undefined`/`NaN`/predicate options, score tolerance boundaries, budget and
  candidate ranges, invalid references, provenance/enum failures, duplicate
  and stale identifiers, payload size/attempt boundaries, transport
  classification priority, retry recovery/failure and native throw
  name/message pairs);
- checker status, root-normalized (`REPO` -> `<REPO>`) stdout byte count,
  stdout SHA-256 and stderr SHA-256 for the semantic root corpus (`84728ac4…`,
  53854 bytes), extension corpus (`2796f523…`, 18117 bytes), replay folder
  (`2d42687a…`, 5333 bytes, already path-independent) and correction corpus
  (`9bac9d51…`, 79198 bytes). Checker tests normalize the repo root before
  hashing so they remain valid in any checkout/worktree path; checker output
  and pinned bytes are unchanged.

The complete captured oracles are embedded in
`scripts/lib/decision-contract-typed.test.mjs`,
`scripts/lib/correction-proposal-typed.test.mjs` and
`scripts/lib/decision-replay-typed.test.mjs`; no new fixture file was added and
no corpus, test or checker was edited. Every captured oracle was then
re-captured through the migrated paths and compared byte for byte; the
pre/post oracle files were identical.

## What changed (the fourteen declared files)

- `src/capabilities/decisions/decision-contract.ts` (new, 941 lines, SHA-256
  `cd7c02d71d7e907984bf6e30058ff2cc572eecce6727582aaa0d727df21d15fe`):
  pure strict Node 24 native erasable TypeScript owner. Imports only
  `node:crypto` (`createHash`); keeps the internal byte-identical
  `canonical`/`sha256` helpers; no filesystem, process, git, network, clock,
  randomness, model access, `scripts/lib/` import, cycle, cast, `any`,
  non-null assertion or TypeScript-ignore token. Preserves all 17 runtime
  exports/values/frozen objects/frozen arrays/function lengths/signatures/
  defaults, validation codes/paths/messages/order, rules-arm decisions and
  abstentions, digests, JSON/text key order, non-mutation, throws and
  camelCase `contractVersion: "1.0.0"`; exports type-only domain declarations
  (`QuestionKind`, `DecisionFunctionId`, `DecisionSplit`, `DecisionFeature`,
  `DecisionAbstainReason`, `DecisionErrorCode`, `DecisionRulesProvenance`,
  `DecisionContractError`, `DecisionBudget`, `DecisionQuestionPolicy`,
  `DecisionCaseRecord`, `DecisionQuestionDraft`, `DecisionQuestion`,
  `DecisionQuestionInput`, `DecisionCorpusCase`,
  `DecisionValidationOptions`, `DecisionQuestionValidationResult`,
  `DecisionProvenance`, `DecisionAnswerInput`, `DecisionAnswer`,
  `DecisionAnswerValidationResult`, `DecisionPairValidationResult`,
  `DecisionDistribution`) with no extra runtime export.
- `src/capabilities/decisions/correction-proposal.ts` (new, 782 lines, SHA-256
  `ee373c815d4098d53348aa0a9e5eca6792ad0c4a81b0389e75192f8a3e4b3a6c`):
  pure strict TypeScript owner. Imports only `node:crypto` (`createHash`); keeps
  the internal `contextDigest` helper with identical digest framing; no
  effects, `scripts/lib/` import, cycle, cast, `any`, non-null or
  TypeScript-ignore token. Preserves all 16 runtime exports/values/frozen
  objects/arrays/function lengths/signatures/defaults, `PROMOTION = "none"`,
  `contractVersion: "1.0.0"`, class cue priority, analysis shapes, proposal
  build and validation findings/order/messages/normalization, key order,
  non-mutation and throws; exports type-only domain declarations
  (`ProposalClass`, `ProposalSplit`, `Applicability`, `RationaleStatus`,
  `ProposalTarget`, `EvaluationKind`, `ProposalPromotion`,
  `ProposalAbstainReason`, `ProposalErrorCode`,
  `CorrectionRulesProvenance`, `CorrectionContractError`,
  `CorrectionCaseRecord`, `CorrectionAnalysis`, `CorrectionEvaluation`,
  `CorrectionProvenance`, `CorrectionProposal`, `CorrectionProposalResult`,
  `CorrectionProposalValidationOptions`,
  `CorrectionProposalValidationResult`,
  `CorrectionProposalsValidationResult`, `CorrectionProposalBatchOptions`)
  with no extra runtime export.
- `src/capabilities/decisions/decision-replay.ts` (new, 392 lines, SHA-256
  `1b45ae78ec87f0f11369441f4128bfea0a3b9f3aa3803fb42f45c349d24d370d`):
  pure strict TypeScript owner. Imports only the typed DecisionContract owner
  in one directed `decision-replay.ts` -> `decision-contract.ts` edge; no
  `scripts/lib/` import, cycle, cast, `any`, non-null or TypeScript-ignore
  token; preserves `REPLAY_ENABLED = false`, `DEFAULT_MAX_PAYLOAD_BYTES = 2048`,
  `MAX_ATTEMPTS = 2`, frozen constants, transport classification priority,
  answer construction, disabled-by-default refusal, retry/attempt semantics,
  error/outcome key order, non-mutation and throws; exports type-only domain
  declarations (`TransportReason`, `ReplayRulesProvenance`, `ReplayPayload`,
  `ReplayBody`, `ReplayAnswer`, `ReplayOptions`, `ReplayOutcomeKind`,
  `ReplayRetry`, `ReplayError`, `ReplayOutcome`) with no extra runtime export.
- `scripts/lib/decision-contract.mjs` (27 lines, SHA-256
  `302e90c3c86aebc63d00105a32536f8ef6df5a40ef45c7f90173af66cb3f6061`),
  `scripts/lib/correction-proposal.mjs` (26 lines, SHA-256
  `27ae46a9f9cae93b052d9e6881d1837ed92333e099961c83ac140239ec3b1314`) and
  `scripts/lib/decision-replay.mjs` (19 lines, SHA-256
  `0b7d445156bbc420e84b1f96f0cc2f6b04a8453b0a2ab3ce0dceb1cb607ea770`):
  thin compatibility re-exports at the same paths with the same export names,
  runtime identities and behavior; no duplicate logic or effects.
- `src/capabilities/decisions/decision-families.test.ts` (new, 501 lines,
  SHA-256 `23549aacd690e825825e7c71652fde8d6bd8af9ce058c4a89c7871391c5d9903`):
  4 strict typed tests with `satisfies` and type-level assertions across all
  exported domain types, frozen constants, contract question/answer/rules,
  proposal analysis/proposal/validation and replay payload/answer/transport/
  disabled-default smoke checks; no cast, `any`, non-null or
  TypeScript-ignore token even in comments, no dependency/network/model draw.
- `scripts/lib/decision-contract-typed.test.mjs` (new, 6808 lines, SHA-256
  `4637499fcc8557a633cb32c8cf738b0dd75566e29b4cfbddd4cb389b35c7959f`):
  9 model-free tests embedding the captured pre-extraction oracle and covering
  wrapper/typed export identity and thinness, frozen hashes, all 80 + 12
  frozen cases with byte-level SHA-256 oracles, 155 edge/malformed/throw
  cases, determinism/non-mutation, deliberate drift negative control,
  purity/import/no-cycle/forbidden-token checks and read-only checker byte
  parity; no cast, `any`, non-null or TypeScript-ignore token even in
  comments, no dependency/network/model draw.
- `scripts/lib/correction-proposal-typed.test.mjs` (new, 3228 lines, SHA-256
  `b80a831480aca9e96591c303b187500d77e33657ddf9168f2bb605506b4d2fb6`):
  8 model-free tests covering wrapper/typed identity and thinness, frozen
  hashes, all 60 frozen cases and the 60-proposal batch, 87 edge/malformed/throw
  cases, determinism/non-mutation, drift negative control, purity/import/
  no-cycle/forbidden-token checks and read-only checker byte parity; no cast,
  `any`, non-null or TypeScript-ignore token even in comments, no dependency/
  network/model draw.
- `scripts/lib/decision-replay-typed.test.mjs` (new, 2854 lines, SHA-256
  `2f7d77ca6843e7bbfe1ec43c53a700997f941c0f0437795a8d7fdecba0815114`):
  8 model-free tests covering wrapper/typed identity and thinness, frozen
  hashes and replay folder hash, all 8 frozen payloads, 69 edge/malformed/throw
  cases, determinism/non-mutation, drift negative control, directed
  replay->contract purity/import/no-cycle/forbidden-token checks and
  read-only checker byte parity; no cast, `any`, non-null or
  TypeScript-ignore token even in comments, no dependency/network/model draw.
- `docs/evals/decision-families-migration.md` (this page).
- `docs/architecture.md` (889 lines, SHA-256
  `3b9235fd773b47f01d6ca83830aa613371a16b153504c9c6bdb404c27ab0be1c`): D3/D8
  layout/list/accessible text/provenance synced for the three typed modules,
  thin wrappers and directed replay->contract edge; D8 measured counts updated
  from `191 modules, 604 dependencies` to `194 modules, 607 dependencies`;
  repository modules 182 -> 185, capabilities 41 -> 44, scripts/lib -> typed
  capabilities imports 15 -> 18; typed-test discovery wording already matched
  the existing quoted `node --test "src/**/*.test.ts"` package/CI/catalog
  wiring; no new diagram, rule or debt edge.
- `docs/diagrams/README.md` (78 lines, SHA-256
  `02d8277402cdf7ab6120e77b6b8e1c2096a45de6c9444a00265ce25f11d902f7`): D3/D8
  registry provenance, underlying commit, regeneration counts (`194 modules,
  607 dependencies`) and review triggers updated for `SPEC-0236`; no new
  diagram or architecture rule.
- `docs/specs/active/SPEC-0236-decision-contract-correction-proposal-replay-strict-typescript-migration.md`:
  Results recorded and `status: implemented` only after all declared gates
  passed.

No schema/version/field, digest, finding, CLI contract, authority/policy,
dependency/package/lockfile, CI, frozen corpus/test/checker expectation,
historical evidence, ADR, glossary or skill changed. No sanctioned hash edit
was required for this slice.

## Module / import / ownership map

| Owner / surface | Module | Imports | Notes |
| --- | --- | --- | --- |
| Pure typed DecisionContract owner | `src/capabilities/decisions/decision-contract.ts` | `node:crypto` (`createHash`) | 17 runtime exports; effect-free; acyclic; type-only domain declarations; internal canonical/sha256 helpers kept; no local import. |
| Pure typed CorrectionProposal owner | `src/capabilities/decisions/correction-proposal.ts` | `node:crypto` (`createHash`) | 16 runtime exports; effect-free; acyclic; type-only domain declarations; internal contextDigest helper kept; no local import. |
| Pure typed replay owner | `src/capabilities/decisions/decision-replay.ts` | `./decision-contract.ts` (typed owner) | 8 runtime exports; effect-free; acyclic; type-only domain declarations; one directed replay->contract edge; no reverse edge. |
| Compatibility wrappers | `scripts/lib/decision-contract.mjs`, `scripts/lib/correction-proposal.mjs`, `scripts/lib/decision-replay.mjs` | `../../src/capabilities/decisions/<owner>.ts` | Re-export-only compatibility paths; no logic or effects; wrapper value `===` typed value for every export. |
| Read-only checkers | `scripts/check-decision-corpus.mjs`, `scripts/check-decision-replay.mjs`, `scripts/check-correction-corpus.mjs` | existing compatibility paths | Unchanged; byte-identical stdout/stderr hashes and status. |
| Frozen corpora/tests | `docs/analysis/semantic-decisions/` (202), `docs/analysis/correction-learning/` (9), three existing tests | fixture/test/checker hashes pinned in the differential tests | Unmodified and byte-identical. |
| Dependency graph | `npm run --silent boundaries` | three new modules + six new import edges replacing three | 194 modules, 607 dependencies, 0 violations, 0 cycles; no new debt edge or runtime dependency. |

## Old/new parity matrix

| Surface | Pre-extraction (`1be7ccd`) | Post-extraction compatibility paths and typed owners | Evidence / result |
| --- | --- | --- | --- |
| DecisionContract export names/identities | 17 named exports | Same 17 names; wrapper value `===` typed owner value for every export; function lengths unchanged | Differential test 1; typed test 1. |
| CorrectionProposal export names/identities | 16 named exports | Same 16 names; wrapper value `===` typed owner value for every export; function lengths unchanged | Differential test 1; typed test 1. |
| Replay export names/identities | 8 named exports | Same 8 names; wrapper value `===` typed owner value for every export; function lengths unchanged | Differential test 1; typed test 1. |
| Constants/values/frozen status | `CONTRACT_VERSION` `1.0.0`, frozen arrays/objects, `SCORE_TOLERANCE = 1e-6`, `PROMOTION = "none"`, `REPLAY_ENABLED = false`, `DEFAULT_MAX_PAYLOAD_BYTES = 2048`, `MAX_ATTEMPTS = 2` | Identical values and frozen status | Differential tests 1; typed test 1. |
| Question build/digest/validation | Captured JSON/digest SHA-256 per case | Byte-identical for all 80 semantic + 12 extension cases plus 155 edge cases | Embedded oracle; differential tests 3, 4, 5. |
| Rules-arm decisions/abstentions and answer validation | Captured decision/answer JSON SHA-256 per case | Byte-identical for all 80 + 12 cases; injection/conflict/rules/unknown paths preserved | Embedded oracle; differential tests 3, 4, 5. |
| Correction analysis/proposal/validation/context digest | Captured analysis/proposal/validation JSON SHA-256 per case | Byte-identical for all 60 frozen cases and 60-proposal batch plus 87 edge cases | Embedded oracle; differential tests 3, 5. |
| Replay payload/transport/attempt/disabled behavior | Captured outcomes and 69 edge cases | Byte-identical for all 8 frozen payloads, retry/attempt/disabled/transport paths | Embedded oracle; differential tests 3, 5. |
| camelCase `contractVersion` / `PROMOTION` / replay default | `"1.0.0"` fields, promotion `"none"`, `REPLAY_ENABLED = false` | Identical fields, values and disabled default | Differential tests 1, 3; typed test 1. |
| Thrown errors | Captured native error name/message pairs (`TypeError` on missing fields/objects/bad digest input) | Exact same names/messages and functions | Embedded oracle; differential tests 5. |
| Determinism/non-mutation | Repeated calls deep-equal; inputs unchanged | Wrapper/typed repeated outcomes equal; frozen inputs and all 311 edge inputs unchanged | Differential tests 3-7. |
| Checker output | Captured status/stdout bytes/stdout+stderr SHA-256 for four checker runs | Byte-identical and idempotent; corpus trees unchanged | Differential tests 9 (contract), 8 (correction), 8 (replay). |
| Wrapper thinness | Pre-extraction implementations | Single re-export statement, no functions/consts/effects/duplicate logic | Differential purity tests; wrapper hashes pinned in this page. |
| Purity/imports/no cycle | Legacy imports: crypto; replay->contract `.mjs` | Owners import only `node:crypto` or directed `./decision-contract.ts`; reachable local graph two files acyclic; no forbidden tokens | Differential purity tests; boundaries 194/607/0. |
| Drift negative control | Pre-extraction oracle | Mutated expected JSON/throw text rejected with `oracle drift` | Differential tests 6 (non-vacuous failure control). |
| Type-only domain surface | No exported types | 17 + 16 + 8 runtime exports only; exported types covered by `satisfies` and type-level assertions | Typed source test 1-4; typecheck exit 0. |
| Frozen surfaces | 202 + 9 corpus files, existing tests, checkers, manifests, lockfile | Byte-identical hashes (pinned in all three differential tests) | Frozen hash tests; typecheck/lint/boundaries unchanged baseline debt. |

## Post-migration model-free commands and observed results

Run from this worktree root with `LC_ALL=C TZ=UTC` after the changes above
(observed final runs):

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/decision-contract.test.mjs` | exit 0 — `tests 19`, `pass 19`, `fail 0` |
| `node --test scripts/lib/correction-proposal.test.mjs` | exit 0 — `tests 19`, `pass 19`, `fail 0` |
| `node --test scripts/lib/decision-replay.test.mjs` | exit 0 — `tests 19`, `pass 19`, `fail 0` |
| `node --test scripts/lib/decision-contract-typed.test.mjs` | exit 0 — `tests 9`, `pass 9`, `fail 0` |
| `node --test scripts/lib/correction-proposal-typed.test.mjs` | exit 0 — `tests 8`, `pass 8`, `fail 0` |
| `node --test scripts/lib/decision-replay-typed.test.mjs` | exit 0 — `tests 8`, `pass 8`, `fail 0` |
| `node --test src/capabilities/decisions/decision-families.test.ts` | exit 0 — `tests 4`, `pass 4`, `fail 0` |
| `node --test scripts/lib/decision-frontier.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0` |
| `node --test scripts/lib/domain-projection.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0` |
| `node --test scripts/lib/release-archive.test.mjs` | exit 0 — `tests 16`, `pass 16`, `fail 0` |
| `node --test scripts/lib/cli.test.mjs` | exit 0 — `tests 33`, `pass 33`, `fail 0` |
| `node --test "src/**/*.test.ts"` | exit 0 — `tests 31`, `pass 31`, `fail 0` (4 new typed tests) |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 958`, `pass 958`, `fail 0` (25 new differential/typed tests) |
| `npm run --silent typecheck` | exit 0 — empty stdout/stderr (TypeScript `7.0.2`) |
| `npm run --silent lint:code` | exit 0 — `85 findings across 69 files match 85 explicit baseline entries; 0 new, 0 stale` |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (194 modules, 607 dependencies cruised)` |
| `npm run --silent release:check` | exit 0 — `ok consumer smoke — archive agent-skills@1.1.0-preview.1 (1); checks 17; isolated HOME unchanged; workspace cleaned` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-catalog.mjs` | exit 0 — `20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots.` / `All clear.` |
| `npm run --silent selftest` | exit 0 — check, eval-lab, lib 958/958, bootstrap, staleness, rust-luminary, typed `src/**/*.test.ts` 31/31 and sensor parity `2/2 fixtures in parity` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0236-decision-contract-correction-proposal-replay-strict-typescript-migration.md --base 1be7ccd` | exit 0 after local commit — `contract holds`; diff touches exactly the fourteen declared files |

## Measured single-host pre/post cost baseline

Environment: the single macOS arm64 host above; exact commands below were run
from the worktree root with `LC_ALL=C TZ=UTC`. These are raw wall-clock samples
from one host, **not** a statistical study, warm-up-controlled experiment,
threshold or speedup claim. The import commands measure the dynamic import
inside an already-started Node process (`performance.now()` around
`await import(...)`), not Node startup (the Node process is already running and
startup is outside the timer); pre rows imported the legacy `.mjs` owners,
post rows import the same compatibility paths and the direct typed owners, both
of which now load native TypeScript. The focused-test and typecheck commands
measure an outer `spawnSync` wall duration that includes child process and tool
startup, with runner-reported `duration_ms` shown separately for focused tests.
Each row is `n = 5` sequential runs; raw samples are listed in order, no samples
were dropped.

### Pre-extraction (`1be7ccd`, old modules)

Commands:

```sh
# Old-module dynamic import (repeated 5 times; prints ms)
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { performance } from "node:perf_hooks"; const t = performance.now(); await import("./scripts/lib/decision-contract.mjs"); console.log((performance.now() - t).toFixed(3))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { performance } from "node:perf_hooks"; const t = performance.now(); await import("./scripts/lib/correction-proposal.mjs"); console.log((performance.now() - t).toFixed(3))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { performance } from "node:perf_hooks"; const t = performance.now(); await import("./scripts/lib/decision-replay.mjs"); console.log((performance.now() - t).toFixed(3))'

# Focused tests and typecheck samples via outer spawnSync harness (repeated 5 times each)
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "scripts/lib/decision-contract.test.mjs"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "scripts/lib/correction-proposal.test.mjs"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "scripts/lib/decision-replay.test.mjs"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("npm", ["run", "--silent", "typecheck"], { encoding: "utf8" }); samples.push({ ms: Number((performance.now() - t).toFixed(1)), status: r.status }) } console.log(JSON.stringify(samples))'
```

Raw samples:

| Measurement | n | Raw samples (ms) | Status |
| --- | ---: | --- | --- |
| Old-module dynamic import (`scripts/lib/decision-contract.mjs`) | 5 | `3.405, 3.433, 3.254, 3.544, 3.594` | all import OK |
| Old-module dynamic import (`scripts/lib/correction-proposal.mjs`) | 5 | `3.553, 3.443, 3.213, 3.576, 3.400` | all import OK |
| Old-module dynamic import (`scripts/lib/decision-replay.mjs`) | 5 | `3.642, 3.810, 3.643, 4.077, 3.668` | all import OK |
| Focused test wall (`scripts/lib/decision-contract.test.mjs`) | 5 | `383.0, 355.5, 365.0, 382.7, 370.2` (runner-reported `duration_ms`: `343.446375, 324.333166, 334.765167, 352.417084, 341.325542`) | all exit 0 |
| Focused test wall (`scripts/lib/correction-proposal.test.mjs`) | 5 | `221.8, 201.3, 219.0, 200.2, 197.9` (runner-reported `duration_ms`: `180.765917, 172.236708, 184.630959, 170.054375, 166.096792`) | all exit 0 |
| Focused test wall (`scripts/lib/decision-replay.test.mjs`) | 5 | `222.5, 207.9, 194.9, 198.0, 200.4` (runner-reported `duration_ms`: `182.640625, 178.449750, 165.252250, 168.192791, 171.682417`) | all exit 0 |
| Typecheck wall (`npm run --silent typecheck`) | 5 | `684.6, 302.3, 430.5, 296.4, 283.3` | all exit 0 |

### Post-migration (typed owners + compatibility paths)

Commands (same import/measurement shapes; direct typed paths and the new typed
differential/source tests added for the post rows):

```sh
# Wrapper and direct typed dynamic imports (each repeated 5 times; prints ms)
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { performance } from "node:perf_hooks"; const t = performance.now(); await import("./scripts/lib/decision-contract.mjs"); console.log((performance.now() - t).toFixed(3))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { performance } from "node:perf_hooks"; const t = performance.now(); await import("./scripts/lib/correction-proposal.mjs"); console.log((performance.now() - t).toFixed(3))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { performance } from "node:perf_hooks"; const t = performance.now(); await import("./scripts/lib/decision-replay.mjs"); console.log((performance.now() - t).toFixed(3))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { performance } from "node:perf_hooks"; const t = performance.now(); await import("./src/capabilities/decisions/decision-contract.ts"); console.log((performance.now() - t).toFixed(3))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { performance } from "node:perf_hooks"; const t = performance.now(); await import("./src/capabilities/decisions/correction-proposal.ts"); console.log((performance.now() - t).toFixed(3))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { performance } from "node:perf_hooks"; const t = performance.now(); await import("./src/capabilities/decisions/decision-replay.ts"); console.log((performance.now() - t).toFixed(3))'

# Focused tests and typecheck via the same outer spawnSync harness used pre (repeated 5 times each)
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "scripts/lib/decision-contract.test.mjs"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "scripts/lib/correction-proposal.test.mjs"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "scripts/lib/decision-replay.test.mjs"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "scripts/lib/decision-contract-typed.test.mjs"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "scripts/lib/correction-proposal-typed.test.mjs"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "scripts/lib/decision-replay-typed.test.mjs"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "src/capabilities/decisions/decision-families.test.ts"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("npm", ["run", "--silent", "typecheck"], { encoding: "utf8" }); samples.push({ ms: Number((performance.now() - t).toFixed(1)), status: r.status }) } console.log(JSON.stringify(samples))'
```

Raw samples:

| Measurement | n | Raw samples (ms) | Status |
| --- | ---: | --- | --- |
| Wrapper dynamic import (`scripts/lib/decision-contract.mjs`) | 5 | `39.589, 45.257, 37.683, 35.933, 38.081` | all import OK |
| Wrapper dynamic import (`scripts/lib/correction-proposal.mjs`) | 5 | `38.978, 40.366, 35.245, 35.766, 35.758` | all import OK |
| Wrapper dynamic import (`scripts/lib/decision-replay.mjs`) | 5 | `40.887, 38.058, 38.236, 39.294, 39.957` | all import OK |
| Direct typed dynamic import (`src/capabilities/decisions/decision-contract.ts`) | 5 | `36.641, 36.608, 37.821, 38.213, 39.285` | all import OK |
| Direct typed dynamic import (`src/capabilities/decisions/correction-proposal.ts`) | 5 | `35.478, 35.234, 35.263, 35.138, 35.120` | all import OK |
| Direct typed dynamic import (`src/capabilities/decisions/decision-replay.ts`) | 5 | `37.793, 37.085, 38.571, 39.587, 37.539` | all import OK |
| Focused test wall (`scripts/lib/decision-contract.test.mjs`) | 5 | `697.3, 613.9, 624.1, 605.3, 625.6` (runner-reported `duration_ms`: `628.864167, 581.691416, 591.919334, 574.553, 591.843459`) | all exit 0 |
| Focused test wall (`scripts/lib/correction-proposal.test.mjs`) | 5 | `392.3, 357.8, 379.3, 360.3, 384.5` (runner-reported `duration_ms`: `343.540292, 326.241041, 346.889125, 329.861833, 349.353250`) | all exit 0 |
| Focused test wall (`scripts/lib/decision-replay.test.mjs`) | 5 | `391.4, 424.3, 382.2, 366.7, 363.1` (runner-reported `duration_ms`: `336.710583, 392.714834, 349.889750, 333.426792, 332.061458`) | all exit 0 |
| Typed differential test wall (`scripts/lib/decision-contract-typed.test.mjs`) | 5 | `681.2, 616.3, 557.0, 554.9, 565.9` (runner-reported `duration_ms`: `600.455916, 583.213333, 524.023542, 523.268542, 528.361958`) | all exit 0 |
| Typed differential test wall (`scripts/lib/correction-proposal-typed.test.mjs`) | 5 | `408.7, 308.7, 295.3, 293.3, 305.3` (runner-reported `duration_ms`: `330.582375, 278.281, 262.074708, 262.646542, 273.100458`) | all exit 0 |
| Typed differential test wall (`scripts/lib/decision-replay-typed.test.mjs`) | 5 | `344.8, 371.5, 314.9, 310.6, 356.2` (runner-reported `duration_ms`: `285.627458, 341.533333, 283.320166, 280.3505, 323.0905`) | all exit 0 |
| Typed source test wall (`src/capabilities/decisions/decision-families.test.ts`) | 5 | `160.4, 224.0, 135.2, 140.1, 155.2` (runner-reported `duration_ms`: `106.766125, 189.323792, 90.93575, 107.228833, 101.65075`) | all exit 0 |
| Typecheck wall (`npm run --silent typecheck`) | 5 | `670.2, 323.3, 304.5, 341.5, 322.9` | all exit 0 |

These samples are reported observations only; no threshold, ratio, speedup,
variance, significance or general performance claim is made. First samples
show warm/cold outliers, process/tool startup is included in wall rows, Node
startup is not included in the dynamic-import rows, post rows load native
TypeScript through Node type stripping while pre rows loaded plain `.mjs`, and
host load varied between the pre and post batches, so the batches are not a
comparison.

## New/typed test counts and purity/boundary observations

- `src/capabilities/decisions/decision-families.test.ts`: 4 tests (type-level
  assertions compile-time plus runtime smoke checks).
- `scripts/lib/decision-contract-typed.test.mjs`: 9 tests (wrapper/export
  identity/thinness, frozen hashes, 80 semantic + 12 extension cases, 155
  edge/throw cases, determinism/non-mutation, drift control, purity/import
  graph and checker read-only byte parity).
- `scripts/lib/correction-proposal-typed.test.mjs`: 8 tests (wrapper/export
  identity/thinness, frozen hashes, 60 frozen cases + 60-proposal batch, 87
  edge/throw cases, determinism/non-mutation, drift control, purity/import
  graph and checker read-only byte parity).
- `scripts/lib/decision-replay-typed.test.mjs`: 8 tests (wrapper/export
  identity/thinness, frozen hashes and replay tree hash, 8 frozen payloads, 69
  edge/throw cases, determinism/non-mutation, drift control, directed
  replay->contract purity/import graph and checker read-only byte parity).
- Existing `scripts/lib/decision-contract.test.mjs` (19), 
  `correction-proposal.test.mjs` (19) and `decision-replay.test.mjs` (19) stay
  unchanged and green: 57 existing tests. `node --test "src/**/*.test.ts"` now
  has 31 tests (27 + 4) and `node --test scripts/lib/*.test.mjs` now has 958
  tests (933 + 25).
- Purity: the DecisionContract and CorrectionProposal owners import only
  `node:crypto`; the replay owner imports only `./decision-contract.ts` and the
  contract owner has no reverse replay import; the reachable local graph is two
  files, acyclic; source scans reject effect/network/clock/model tokens and
  cast/`any`/non-null/TypeScript-ignore tokens even in comments. Each wrapper
  is one re-export statement from its typed owner with no implementation
  tokens; wrapper value `===` typed owner value for every export.
- Boundaries: `npm run --silent boundaries` reports 194 modules, 607
  dependencies, 0 violations, 0 cycles; the slice adds three repository
  modules (capabilities 41 -> 44, repository modules 182 -> 185) and three
  net import-graph dependencies (604 -> 607): `scripts/lib` -> typed
  capabilities 15 -> 18 and one internal `decision-replay.ts` ->
  `decision-contract.ts` capability edge, with the pre-existing two
  `scripts/lib` -> `node:crypto` edges moving to the typed owners. No new
  runtime dependency, layer, cycle or allowlisted debt edge (the four known
  debt edges are unchanged). `npm run --silent lint:code` reports 85 baseline
  findings across 69 files, 0 new and 0 stale. No package/lockfile/CI/schema/
  version/behavior/authority/policy/corpus/replay-enablement change.

## D3/D8 measured sync observations

`docs/architecture.md` and `docs/diagrams/README.md` updated in the same
bounded change from the measured `npm run --silent boundaries` output
(`194 modules, 607 dependencies cruised, 0 violations, 0 cycles`): D3/D8
legends, typed capability list
(`decisions/{decision-contract,correction-proposal,decision-replay,decision-frontier,domain-projection,glossary}`),
accessible text, capability/module counts (44 capabilities, 185 repository
modules, 194 total), edge groups (scripts/lib -> typed capabilities 18,
capabilities -> kernel parser 4 unchanged), provenance for `SPEC-0236` and
this evidence page. Existing debt edges remain exactly the four allowlisted
edges and the remaining-migration node stays proposed (not shipped). The
typed-test discovery wording in `docs/architecture.md` already matched the
existing quoted `node --test "src/**/*.test.ts"` package/CI/catalog wiring and
was kept unchanged. No counts, debt removal or shipped claims were invented.

## Frozen hashes preserved

| File | SHA-256 (pre and post) |
| --- | --- |
| `docs/analysis/semantic-decisions/` tree (202 files) | `b99b424e33b35d23270a5d8c6ec19b4fdedb59e8cc7c5284772b67583a556b84` |
| `docs/analysis/correction-learning/` tree (9 files) | `35e551348c08d0b4bb404cd155c3f861e3cf5bfbab4f78a50282dd42ffabe828` |
| `scripts/lib/decision-contract.test.mjs` | `12cba9c5af12f4bed59ed0850534527d9eee8c55c15827959a4ebbe0130c3afe` |
| `scripts/lib/correction-proposal.test.mjs` | `ac5a560b46021e280e90830965a245b535fbcfb91417b162cbde4a9942d0a536` |
| `scripts/lib/decision-replay.test.mjs` | `ba25a76c5c959ecb0bcc14eb9ecaf64281f4122ea2012a2cdf0777faf2da891a` |
| `scripts/check-decision-corpus.mjs` | `75147a5f0f49ffc56bed6fbe90f3721671b9e78ec4eaeaf7a23ae7a8f8f51ccb` |
| `scripts/check-decision-replay.mjs` | `26ba0684e1e65cc879645c936a9ae0cd8be057518a079506cb9dcdd8e2fc5100` |
| `scripts/check-correction-corpus.mjs` | `e41dcf4a4a99e1c98dc003360f34441b07efd522aa32db271a0e6b73c7f38f15` |
| `package.json` | `7ee94ebd78b1ec038bf97bfd184fc627801bbd927c7e2edc8d8cca354bca2475` |
| `package-lock.json` | `de5fa46417df8c7f8367ec44c6393dd5c365f63b7de8084df937da99c0f9888f` |
| `tsconfig.json` | `755ffdbe53ad3f3012f46da851b0e53999a442db427aa7471c133f76b01899e7` |
| `.dependency-cruiser.mjs` | `48c480cca8244093358536601a0c676ed66fc7a7d720bfe225950851a2472a9f` |
| `scripts/lib/fixtures/oxlint-baseline.json` | `66e2dbe0497b13cd466a556af0444b79c39fbbb2d0b468a34c2cf375449cf412` |

## Honest limits and non-goals

- This is a single-host, sequential `n = 5` raw timing snapshot; first samples
  show warm/cold outliers, process/tool startup is included in wall rows, Node
  startup is not included in the dynamic-import rows, post rows include
  native TypeScript loading, and no statistical inference or speedup claim is
  supported.
- The parity oracle covers the 80 semantic + 12 extension decisions, 60
  correction + 60-proposal batch cases, 8 replay payloads, four checker
  outputs and 311 captured malformed/edge/throw cases (including exact key
  order, digests, scores, validation findings/order/messages, replay outcomes
  and native error text). It is behavioral equality for those captured inputs
  and existing consumers, not a formal proof over arbitrary JavaScript values
  (for example getters/proxies, other engines or untested malformed shapes).
  One internal manual-edit cue alternation was spelled `a(?:ny)?` for the
  equivalent `a|any` wording to keep the source free of the forbidden token;
  the full frozen corpus, captured edges and checker output parity confirm the
  same behavior.
- The compatibility wrappers remain in place; wrapper retirement and further
  `.mjs` migrations (`F9`, `F10`, `F11`, `F19`) are out of scope.
  `decision-contract.ts`, `correction-proposal.ts` and `decision-replay.ts` are
  the only new typed modules; no tsconfig, package, lockfile, CI, schema, CLI,
  policy, authority, corpus, test, ADR, glossary, skill or historical evidence
  change was made. Replay stays disabled by default and `PROMOTION` stays
  `"none"`.
- The frozen corpora, fixtures, existing tests and checkers remain
  byte-identical; no new fixture file, model/network draw, global/real-project
  mutation, push, tag or release occurred.
