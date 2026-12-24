# Tier 2 strict-TypeScript contract and parity audit (`SPEC-0233`)

Status: **read-only pinned audit** for `SPEC-0233` (`V2.33.0`, issue `#106`,
`TASK-258`) under accepted [`ADR-0016`](../../decisions/ADR-0016-strict-typescript-target-for-maintained-runtime.md)
and [`ADR-0017`](../../decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md).
This page reports current repository state and recommends bounded slices for
separate grooming/human gates. It implements no slice, approves no migration,
changes no code/test/schema/fixture/policy/authority/ADR/CI/package/lock/history
artifact, and makes no `#106` or horizon closure decision.

- **Pinned baseline:** `dd40e1234e84b667d1769042b1d7e46108118510` (`dd40e12`),
  HEAD of worktree branch
  `pdlc/SPEC-0233-tier-2-strict-typescript-contract-parity-audit` at audit
  start. Every source, test, fixture and count below was observed at this
  checkout.
- **Companion evidence (exact commands, host/tool versions, results, counts
  and limits):** [`docs/evals/tier-2-contract-parity-audit.md`](../../evals/tier-2-contract-parity-audit.md).
- **Model/network/paid draws:** zero. All inspection and tests were local,
  model-free and deterministic; no live GitHub/issue state was fetched (only
  repository-recorded `#106`/`#121` references are inputs).

## 1. Method, disposition rule and limits

Inputs: accepted `ADR-0016`/`ADR-0017`, the historical
[`contract-semantic-refresh.md`](contract-semantic-refresh.md) inventory and
tiered matrix and its companion evidence, the
[`typescript-target-proposal.md`](typescript-target-proposal.md) inventory,
and the current repository source/tests/fixtures/docs listed in the evidence
page. Claims were verified against actual files and executed read-only,
model-free commands/tests; the historical matrix was compared and its stale
status is corrected in §2 rather than copied.

A family receives **`satisfied`** only when all of these hold at this revision:

1. its maintained contract/runtime logic is owned by strict TypeScript (or a
   strict-TS owner behind a thin compatibility wrapper/legacy CLI entry), and
   the owner form is recorded below;
2. the runtime/contract semantics are documented and the exported TypeScript
   type surface is present (or, for cross-cutting `F19`, the layer-ownership
   and canonical-identity parity target is satisfied);
3. passing model-free parity/golden/negative/compatibility tests with pinned
   expected outcomes/digests or a frozen fixture guard the behavior;
4. fixture/frozen-artifact immutability and authority/trust/history boundaries
   are preserved and reported; and
5. no formal JSON Schema is required by a concrete consumer (Tier 2 permits
   documented strict-TS/runtime contracts with parity/golden vectors; formal
   JSON Schema is added only for a concrete consumer).

Otherwise the closed disposition is **`gap`**. Any unverified item is `gap`
with the missing evidence and citation attempt recorded. No citation, count or
test name below is invented; host/test observations are in the companion
evidence page. Limits: one macOS arm64 host; no live external consumer,
network, paid/model draw or live GitHub issue state; no runtime behavior beyond
the existing model-free suites was exercised. Typecheck (`tsc --noEmit` against
pinned local `typescript@7.0.2`) and `boundaries` (`dependency-cruiser@18.9.1`)
were run locally as recorded in the evidence page: 188 modules, 600
dependencies cruised, 0 violations, exit 0.

## 2. Historical matrix corrections (`contract-semantic-refresh.md` at `bdccb06`)

The 2026-12-23 Phase 1A matrix is a historical proposal snapshot. At `dd40e12`
the following status items are stale and are explicitly corrected here (the
historical page, ADRs and specs are not rewritten):

1. **Published JSON Schemas: 2 → 7.** The historical page counted only
   `contracts/evidence/evidence.schema.json` and
   `contracts/evidence/bundle.schema.json` (lines 88–89, 1120). Current
   `git ls-files 'contracts/*/*.schema.json'` returns 7:
   `contracts/evidence/{evidence,bundle}.schema.json`,
   `contracts/review/{review-packet,review-findings,review-verdict}.schema.json`
   (SPEC-0229, F3) and
   `contracts/implementation/{implementation-contract,implementation-receipt}.schema.json`
   (SPEC-0230, F4). The F3/F4 additions are Tier 1 context, not Tier 2 work;
   `ReviewGateDecision` remains without a schema by the `ADR-0017` F3 exception
   (`contracts/review/README.md:137`).
2. **Tracked `src/**/*.ts`: 54 → 60.** The historical inventory recorded 54
   files = 52 non-test + 2 typed tests (lines 88–101, 1120–1126). Current
   counts are 60 = 55 non-test + 5 typed tests. Added since `bdccb06`:
   `src/capabilities/spec/contract.ts` (SPEC-0228),
   `src/capabilities/evidence/implementation-contract.ts` (SPEC-0230),
   `src/capabilities/evidence/semantic-projection.ts` (SPEC-0231), plus typed
   tests `src/capabilities/evidence/{implementation-contracts,review-contracts,semantic-projection}.test.ts`.
3. **F8 SpecContract/readiness moved from legacy `.mjs` to strict TS behind a
   wrapper.** The historical page described `scripts/lib/spec-contract.mjs`
   (553 lines, no TypeScript types) at lines 531–569. Current owner is
   `src/capabilities/spec/contract.ts` (777 lines, strict TS) with
   `scripts/lib/spec-contract.mjs` a 21-line compatibility re-export (SPEC-0228;
   see `docs/evals/spec-contract-migration-pilot.md:111-124` and
   `docs/architecture.md:195-198`). The frozen fixture
   `scripts/lib/fixtures/spec-contracts.json` remains byte-identical
   (SHA-256 `b1eefafc980f5b0497b8651e363e3f4e1827590830f034e0d5a6580cea5fafe2`).
   F8 still has no exported type-only TypeScript types, so it remains `gap`
   (§4/F8).
4. **F3 review schemas and F4 implementation schemas delivered after the
   matrix.** `contracts/review/README.md:69-103` and
   `scripts/lib/review-schema-parity.test.mjs` (7 tests, 50 fixture cases)
   cover ReviewPacket/ReviewFindings/ReviewVerdict with strict TS types and 13
   frozen review fixtures; `contracts/implementation/README.md` and
   `scripts/lib/implementation-schema-parity.test.mjs` (8 tests, 61 cases +
   17/56 frozen fixture references) cover ImplementationContract/Receipt.
   Neither changes the Tier 2 dispositions below. `ReviewGateDecision` stays
   runtime-only.
5. **New `#121` semantic projection module/fixture (SPEC-0231) changed the
   cross-cutting surface and fixture count.** `src/capabilities/evidence/semantic-projection.ts`
   is a pure strict-TS projection over existing sibling capabilities with a
   57-case fixture `contracts/evidence/fixtures/semantic-projection.json`
   (SHA-256 `30bf228d54d8f6a43b0ce657293e67a82ded6ce4f3af28549cc100e0d78f3685`)
   and `docs/evals/evidence-semantic-projection.md`. This is relevant to F19's
   canonical/digest and layer-ownership audit; it adds another family-local
   typed surface and does not create a shared canonical helper or kernel.
6. **Fixture/test counts changed.** `contracts/evidence/fixtures/` has 12 JSON
   files (11 historical + semantic-projection); `scripts/lib/fixtures/*.json`
   has 15 files (the historical 13 + `review-schema-parity.json` +
   `implementation-schema-parity.json`); direct `scripts/lib/*.test.mjs` files
   are 75 (historical 69), eval-lab test files remain 26, and typed
   `src/**/*.test.ts` files are 5 (historical 2). Legacy production `.mjs`
   count remains 117 = 53 top-level `scripts/*.mjs` + 39 direct
   `scripts/lib/*.mjs` + 24 `scripts/lib/evals/*.mjs` + `bin/peritia.mjs`; no
   bulk conversion occurred. Active specs count is 118 and `docs/glossary.md`
   has 58 `**Term**:` entries at this checkout.
7. **Tier assignments are governed by accepted ADR-0017, not the historical
   proposal table.** In particular, the historical matrix proposed F5/F6/F7
   under Tier 1 (lines 1216–1218), but ADR-0017 moved F5/F6/F7 to Tier 2
   (`ADR-0017:14`), where formal JSON Schema is not required without a concrete
   consumer. F10/F11/F12/F17/F18/F19/F20d remain Tier 2; F8 is Tier 2 and was
   migrated to strict TS after `bdccb06`. No `#106` closure follows from this
   audit.

## 3. Per-family audit summary

Validated layers below follow the four unchanged layers from the historical
page (structural — JSON shape/types/enums/digest syntax; cross-field semantic —
digest chains/duplicates/lineage/conditionals; contextual/trust — caller-
supplied observed facts, subject/policy/input binding, producer allowlists,
protected handover; policy/authority — readiness/gates/approvals never invented
or written by validators/projections). Each detailed card in §4 states the
family's layer separation and frozen/v1 preservation explicitly.

| Family | Actual owner/artifact form at `dd40e12` | Schema/version | Documented contract + exported types | Parity/golden/negative test evidence (observed) | Fixtures/immutability | Authority/history boundary | Disposition |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **F5 ExperimentContract** | Strict-TS pure owner `src/capabilities/exploration/experiment-contract.ts` (987 lines); read-only legacy CLI `scripts/experiment-contract.mjs` (88 lines) imports typed owner | `SCHEMA_VERSION = "1.0.0"`, producer `experiment-contract@1.0.0`, contract `contract_version: "1.0.0"`; no published JSON Schema | Documented in `docs/analysis/exploration/experiment-contract.md` and `docs/evals/experiment-contract.md`; exports enums/unions and `Finding`, `ComputedDigests`, `ValidationResult` types (`:12-47`) | 13 fixture cases + 11 tests in `scripts/lib/experiment-contract.test.mjs` (structural, negative, digest determinism, purity, read-only CLI) | `scripts/lib/fixtures/experiment-contract.json` (13 cases, SHA-256 `3f2968b70833b99da3b5b587ca0031dcba3da4f34b005da562a91d01ff47720a`) | Pure E0 structural evidence; records `scientific_validity: "not_assessed"`; no command execution/writes/model; promotion requires explicit authority | **satisfied** |
| **F6 CapabilityProfile / resolver / discovery / first-run** | Strict-TS pure owners `src/capabilities/profiles/{model,resolver,builtins,discovery,first-run}.ts`; legacy `.mjs` CLIs `scripts/{capability-profile,profile-init,project-doctor,capability-discovery}.mjs`; shared observation adapter `src/adapters/activation/observation.ts` | profile `version: 1`; resolution/discovery/first-run results `version: 1`; no published JSON Schema | `docs/analysis/profiles/README.md` documents profile format/state/plan; `docs/evals/{capability-profiles,capability-discovery,first-run}.md`; exported types across modules (`ProfileFragment`, `ProfileDocument`, `Plan`, `CapabilityProfileResolution`, `DiscoveryResult`, `FirstRunInitResult`, `ProjectDoctorResult`, etc.) | 48 tests across `profile-resolver.test.mjs` (22), `capability-discovery.test.mjs` (11), `first-run.test.mjs` (15); positive/negative/purity/read-only assertions | No frozen JSON fixture in `scripts/lib/fixtures/`; temp-project/inline facts only; tests use real indexed skills for some plan assertions | Pure plan-only resolver/projections; shared observation adapter reads supplied project facts; `authorization: false`-style non-authority; no writes unless explicit profile-init adapter | **gap** — no frozen golden observation/resolution/discovery/first-run vectors |
| **F7 Activation backup/receipt/journal/lock** | Strict-TS pure modules under `src/capabilities/profiles/activation.ts` + `activation/{model,ownership,apply-plan,rollback-plan,safety-state,recovery}.ts` + `activation/contracts/{backup,receipt,journal,lock}.ts`; 6 strict-TS adapters `src/adapters/activation/*.ts`; 28-line compatibility facade `scripts/lib/activation-io.mjs` | activation schema `1.0.0` shared by backup/receipt/journal/lock (`kind` + `version: "1.0.0"`); no published JSON Schema | `docs/analysis/profiles/{activation,activation-recovery}.md`, `docs/analysis/architecture/activation-characterization.md`, `docs/evals/activation-characterization.md`; exported types from pure barrel and contracts | 68 tests in `activation.test.mjs` (48), `activation-characterization.test.mjs` (8), `activation-domain-decomposition.test.mjs` (4), `activation-adapter-parity.test.mjs` (8) | Frozen `scripts/lib/fixtures/activation-characterization.json` (SHA-256 `a18181fad7406811046e970537e5f9d7e5cc421cf4c63f1cbac08446e3b4cffa`); snapshots/exports/wire observations preserved | Pure domain modules effect-free (`node:crypto` only); effects bounded to project-local native roots/state in adapters; explicit plan digest + `--yes`; no sandbox/PKI/global-root mutation | **satisfied** |
| **F8 SpecContract / readiness** | Strict-TS owner `src/capabilities/spec/contract.ts` (777 lines) behind 21-line compatibility re-export `scripts/lib/spec-contract.mjs`; legacy CLI `scripts/spec-contract.mjs` | `SPEC_CONTRACT_SCHEMA_VERSION = "1.0.0"`, `READINESS_SCHEMA_VERSION = "1.0.0"`, producers `spec-contract@1.0.0`/`spec-readiness@1.0.0`; no published JSON Schema | `docs/evals/spec-contract-migration-pilot.md` documents extraction/parity, `docs/architecture.md:195-198`; **no exported TypeScript types** (`rg 'export type|export interface'` returns none; runtime module keys are the 11 exports only); `docs/evals/spec-contracts.md:12,15` still names legacy owner and 14 tests | 25 tests across `spec-contract.test.mjs` (14) + `spec-contract-typed.test.mjs` (11; embedded pre-extraction oracle, drift negative control, purity/consumer parity) | Frozen `scripts/lib/fixtures/spec-contracts.json` (11 cases, SHA-256 `b1eefafc980f5b0497b8651e363e3f4e1827590830f034e0d5a6580cea5fafe2`), byte-identical per typed test hash assertions | Pure deterministic projection/readiness/rendering; Markdown/frontmatter authoritative (ADR-0005); `authorization: false` in readiness; never writes/flips status; replay/consumer outputs pinned | **gap** — missing exported TS types + stale owner/test docs |
| **F10 DecisionFrontier** | Legacy `.mjs` owner `scripts/lib/decision-frontier.mjs` (330 lines; `validateDecisionFrontier`, `projectUnresolvedQuestions`, `applyFrontierToReadiness`, `renderDecisionFrontier`); read-only CLI `scripts/decision-frontier.mjs` | `SCHEMA_VERSION = "1.0.0"`, producer `decision-frontier@1.0.0`; no TypeScript types; no published JSON Schema | `docs/evals/decision-frontier.md` and `docs/analysis/architecture/contract-semantic-refresh.md` describe behavior; no strict-TS owner/types | 5 tests in `scripts/lib/decision-frontier.test.mjs`; fixture kinds 25 validation / 4 projection / 6 readiness | Frozen `scripts/lib/fixtures/decision-frontiers.json` (SHA-256 `3360e5f650bf0a6b54afb10679ecba6140b0b887c855c4b90bcc812cecf950d4`); fixture stays frozen | Pure validator/projection/readiness bridge; `authorization: false`; no writes/clock/network/model; closing nodes requires human authority/support; persistence narrow (`shouldPersistFrontier`) | **gap** — legacy `.mjs`, no strict-TS owner/types |
| **F11 DomainProjection** | Legacy `.mjs` owner `scripts/lib/domain-projection.mjs` (249 lines; `validateDomainItem`, `parseDomainMarkdown`, `validateDomainMarkdown`, `projectGlossaryTerms`, `renderDomainProjection`); read-only CLI `scripts/domain-projection.mjs` | `SCHEMA_VERSION = "1.0.0"`, producer `domain-projection@1.0.0`; no TypeScript types; no published JSON Schema | `docs/evals/domain-projection.md` and `docs/analysis/architecture/contract-semantic-refresh.md`; imports glossary helpers from `scripts/lib/decision-integrity.mjs:160,206` and kernel `src/kernel/contracts/markdown.ts` | 5 tests in `scripts/lib/domain-projection.test.mjs`; fixture kinds 11 item / 17 domain / 5 glossary cases | Frozen `scripts/lib/fixtures/domain-projections.json` (SHA-256 `969cb0c1565dd18abeecb5313816d10e0eeb819ccbb182e03e02f2c08486722d`) | Pure projector; only human-confirmed items/invariants/examples/bounded contexts and accepted glossary terms; candidates/hypotheses/unconfirmed never project; no writes/model/network; `semantic_equivalence: "unknown"` | **gap** — legacy `.mjs`, no strict-TS owner/types; glossary-helper coupling |
| **F12 DecisionContract / CorrectionProposal / read-only replay** | Legacy `.mjs` owners `scripts/lib/decision-contract.mjs` (607 lines), `scripts/lib/correction-proposal.mjs` (532 lines), `scripts/lib/decision-replay.mjs` (223 lines); checkers `scripts/check-decision-corpus.mjs`, `scripts/check-decision-replay.mjs`, `scripts/check-correction-corpus.mjs` | `CONTRACT_VERSION = "1.0.0"` in contract/correction, `contractVersion: "1.0.0"` fields; corpus manifests `contractVersion`/`corpusVersion: "1.0.0"`; `REPLAY_ENABLED = false`; no TypeScript types; no published JSON Schema | `docs/evals/{semantic-decisions,semantic-decisions-extension,semantic-decisions-replay,correction-learning}.md`; contract/corpus shapes documented in prose/tests; no strict-TS owner | 57 tests across `decision-contract.test.mjs` (19), `correction-proposal.test.mjs` (19), `decision-replay.test.mjs` (19); frozen corpus checkers | Frozen corpora: `docs/analysis/semantic-decisions/` 202 files (161 corpus, 31 extension, 8 replay, README/cases), `docs/analysis/correction-learning/` 9 files (60 cases in 6 class files + manifest + README/cases); no new fixture written by this audit | Pure validators/analyzer/replay; replay disabled by default and copies recorded bodies as data; no network/model/clock; `promotion: "none"`; human authority for accepted decisions | **gap** — legacy `.mjs` ×3, no strict-TS owner/types |
| **F17 Evidence store / query / context** | Strict-TS pure owners `src/capabilities/evidence/store.ts` (2,269 lines), `src/capabilities/evidence/context.ts` (62-line barrel over eight `context/*.ts` modules); strict-TS adapters `src/adapters/evidence/store-io.ts` (3,852 lines), `bundle-io.ts`, `filesystem-io.ts`, `git-observation.ts`; facades `scripts/lib/{evidence-store-io,evidence-context}.mjs`; read-only CLI `scripts/evidence-context.mjs` | `STORE_CONTRACT_VERSION`/`STORE_LAYOUT_VERSION = "1.0.0"`, supported layout `["1.0.0"]`; `CONTEXT_CONTRACT_VERSION = "1.0.0"`, `SUPPORTED_EVIDENCE_SCHEMA_VERSION = "1.0.0"`; no published JSON Schema | `docs/evals/{evidence-store,evidence-context,evidence-context-decomposition}.md`; `docs/analysis/evidence/{lifecycle-inventory,discovery-and-handover,domain-context-map}.md`; exported types in `store.ts`, `context/contract.ts` and barrel (`QueryResult`, `Normalized*`, `Audit*`/`Store*`, `Projection` types) | 81 tests across `evidence-store.test.mjs` (24), `evidence-store-io.test.mjs` (19), `evidence-context.test.mjs` (20), `evidence-adapter-domains.test.mjs` (9), `evidence-vertical-journey.test.mjs` (4), `src/capabilities/evidence/context-decomposition.test.ts` (5); checker/negative/temp-fixture coverage; direct-vs-stored and decomposition parity | No frozen JSON golden store/query fixture in `scripts/lib/fixtures/`; tests synthesize temp projects/records and assert deterministic outcomes; existing fixtures/invariants untouched | Pure contract/query modules effect-free; adapter bounded project-local containment/immutable no-clobber publication; explicit approval for cleanup/migration/gitignore; queries `query_only: true`; persistence never uplifts trust/eligibility | **gap** — no frozen golden store/query projection vector fixture |
| **F18 Assurance / review-ready projections** | Strict-TS pure `src/capabilities/evidence/assurance-projection.ts` (849 lines) and `review-ready.ts` (1,127 lines); read-only compositions `scripts/lib/{evidence-assurance,evidence-review-ready}.mjs`; thin scripts `scripts/evidence-assurance.mjs`, `scripts/evidence-review-ready.mjs`; no new `peritia` CLI verb | Assurance schema `peritia/evidence-assurance-projection/1`, contract `1.0.0`, default `DEFAULT_ASSURANCE_MAX_BYTES = 8192`; review-ready schema `peritia/evidence-review-ready/1`, contract `1.0.0`; no formal JSON Schema for result envelopes | `docs/evals/{evidence-assurance,evidence-review-ready}.md`, `docs/analysis/evidence/{lifecycle-inventory,styleseed-assurance-comparison,domain-context-map}.md`; exported types `AssuranceProjection*`, `ReviewReadyProjection`, `ReviewReadyResult` | 39 tests across `evidence-assurance.test.mjs` (12), `evidence-review-ready.test.mjs` (11), `evidence-bundle.test.mjs` (16); temp-project/negative/determinism/CI exemplar checks; review-ready golden reconstruction | Frozen synthetic golden `contracts/evidence/fixtures/review-ready-cross-repo.json` (SHA-256 `3f72db68f718a43ca1a38ea3379c6574ec21a9a231f09d2017a89364ef52f4e2`); assurance has no frozen golden projection fixture (tests generate seeded temp data) | Assessment-only; `query_only: true`, `enforce_eligible: false`, authorization none; packet-embedded receipts untrusted; sanitized text; no approval/eligibility/enforced allow/merge authority; no actual CI workflow change | **gap** — assurance projection lacks frozen golden fixture/digest vector |
| **F19 Validation-layer ownership / canonical identity** | Cross-cutting, no single artifact owner; strict-TS family owners plus legacy `.mjs` decision/domain/spec/implementation modules; canonical/digest helpers duplicated across families (`src/capabilities/evidence/contract.ts:418`, `src/capabilities/exploration/experiment-contract.ts:136-147`, `src/capabilities/spec/contract.ts:43`, `scripts/lib/decision-contract.mjs:110-128`, `scripts/lib/correction-proposal.mjs:129-131`, `scripts/lib/decision-frontier.mjs:10-21`, `scripts/lib/domain-projection.mjs:26`, plus evidence adapter modules) | No single schema/version; each family owns its own version field (and version naming varies: `schema_version`, `contractVersion`, `version`, `kind`+`version`) | Layer separation rule documented in `docs/architecture.md`, `docs/analysis/evidence/{enforcement-boundary,relevance-lineage}.md`, `docs/decisions/ADR-0009`, `docs/analysis/architecture/{contract-semantic-refresh,ddd-ownership-interfaces-reconciliation}.md`; no shared canonical/digest parity vector set | 27 cross-family tests in `evidence-contract-typed.test.mjs`/`assurance-domain-typed.test.mjs`/`typescript-migration-rules.test.mjs` plus per-family suites above; golden canonical vectors exist only in `contracts/evidence/fixtures/schema-parity.json` (17 golden canonical vectors); no cross-family canonical parity file | Existing golden/frozen fixtures unchanged; no cross-family canonicalization/digest parity fixture exists; duplicated helpers remain in `.ts` and `.mjs` owners | Structural/semantic/contextual/policy layers stay separate; purity tests assert no ambient effects; `canonical`/SHA-256 helpers are deterministic over caller data; no generic schema engine/policy DSL/shared kernel extraction authorized | **gap** — no documented cross-family canonical/digest parity vector set; helpers duplicated |
| **F20d tdd-signature** | Strict-TS pure owner `src/capabilities/evidence/tdd-signature.ts` (231 lines; `signature`, `parseEvents`, `classifyPath`); 9-line compatibility wrapper `scripts/lib/tdd-signature.mjs`; read-only CLI `scripts/check-tdd-signature.mjs` | `SIGNATURE_VERSION` derived 16-hex constant (not a data-field schema version); no published JSON Schema; no `schema_version` field | `docs/evals/architecture-tooling.md` (historical pilot evidence), `docs/analysis/architecture/{schema-typing-inventory,typescript-migration-rules}.md` inventory mentions; exported types `PathClass`, `TranscriptEvent`, `TddSignature` (`:20-53`) | 11 tests in `scripts/lib/tdd-signature.test.mjs` (TDD/batch/piped/EXIT/JSONL/truncated/classification cases); historical old/new parity recorded; frozen golden fixture absent (optional parity strengthening) | No frozen golden signature vector fixture; tests use inline transcript data | Pure effect-free transcript reader (`node:crypto` only); no filesystem/clock/network/model; chronology is evidence not a pass condition; no assertion kind/store/flag change | **gap** — no dedicated current runtime-contract documentation page; frozen golden parity vector optional |
| **F3 exception: `ReviewGateDecision`** (not a Tier 2 family) | Strict-TS gear owner `src/capabilities/evidence/review-gate.ts` (2,293 lines) behind 25-line `scripts/lib/review-gate.mjs`; collector `src/adapters/evidence/git-observation.ts` behind `scripts/lib/review-collector.mjs` | ReviewPacket/ReviewFindings/ReviewVerdict have published 1.0.0 JSON Schemas (SPEC-0229); `ReviewGateDecision` has **no JSON Schema and no separate schema version** — runtime-only by `ADR-0017` F3 exception | `contracts/review/README.md` documents artifact chain/schemas/layers; exported `ReviewPacket`/`ReviewFindings`/`ReviewVerdict` plus `ReviewGateDecision`, `ReviewGateReason`, `ReviewGateDisclosure`, `ReviewGateResult` types (`:182-198`); README `:137` records runtime-only exception | 25 tests across `review-schema-parity.test.mjs` (7; 50 parity cases + 13 fixtures) and `review-gate.test.mjs` (18); 2 typed tests in `src/capabilities/evidence/review-contracts.test.ts`; 13 frozen fixtures + 22 E3 files | Frozen `contracts/review/fixtures/*.json` (13) and `contracts/review/e3/**` (22); parity test pins byte-identical hashes | Pure assessment vs explicit enforced boundary separated; exceptions only yield `requires_approval`, never allow; caller-supplied observations/authority/protected handover; no trust uplift | **satisfied (F3 runtime-only exception; not a Tier 2 family; no schema gap)** |

## 4. Per-family cards

### F5 ExperimentContract — `satisfied`

- **Owner/form:** strict-TS pure validator
  `src/capabilities/exploration/experiment-contract.ts` (987 lines),
  `validateExperimentContract` at `:201`, `renderExperimentContract` at `:959`;
  the only other entry is the thin read-only CLI `scripts/experiment-contract.mjs`
  (88 lines) importing the typed owner. No untyped contract logic remains.
- **Schema/version:** `SCHEMA_VERSION = "1.0.0"` (`:12`),
  `PRODUCER = { name: "experiment-contract", version: "1.0.0" }` (`:13`),
  contract field `contract_version: "1.0.0"` (`:242-247`), result
  `schema_version` (`:939`). No JSON Schema is published; no concrete external
  schema consumer exists (ADR-0017 deferral).
- **Documented contract/exported types:** `docs/analysis/exploration/experiment-contract.md`
  documents Portable Markdown brief, versioned v1 fields (`:81-170`), freeze/
  amendment/post-hoc rules and E0 boundaries; `docs/evals/experiment-contract.md`
  records fixture matrix and limits. Exported TS types:
  `Severity`, `ExperimentMode`, `OutcomeClass`, `RunStatus`, `ArmRole`,
  `AmendmentKind`, `AmendmentTarget`, `DispositionDecision`, `Finding`,
  `ComputedDigests`, `ValidationResult` (`:23-47`). Input is runtime-validated
  as `unknown`; no exported input interface is claimed by the source.
- **Tests/fixtures:** 11 passing tests in `scripts/lib/experiment-contract.test.mjs`
  (including "the frozen fixtures cover every required positive and negative
  experiment case" `:33`, "every fixture matches its expected structural
  outcome and never claims scientific validity" `:60`, "negative fixtures flag
  malformed, stale, changed oracle, unequal inputs, post-hoc, missing, aborted
  and fabricated evidence" `:128`, "canonical digests are deterministic..."
  `:204`, "the pure module has no ambient effects..." `:222`, "the CLI is
  read-only, deterministic..." `:231`). Frozen fixture
  `scripts/lib/fixtures/experiment-contract.json` has 13 cases with expected
  `ok`/`outcome`/`codes` and computed freeze digests (SHA-256
  `3f2968b70833b99da3b5b587ca0031dcba3da4f34b005da562a91d01ff47720a`).
- **Layer separation / authority:** structural checks and E0 evidence only;
  `scientific_validity: "not_assessed"` always; pure `node:crypto` hashing over
  caller data; no command execution/writes/filesystem/network/clock/model;
  promotion requires explicit human authority; recorded commands/artifacts are
  data. Frozen fixture/version not rewritten.
- **Disposition:** `satisfied`; no slice. Residual note: no formal schema or
  exported input interface is a permitted Tier 2 deferral, not a gap.

### F6 CapabilityProfile / resolver / discovery / first-run — `gap`

- **Owner/form:** strict-TS pure modules
  `src/capabilities/profiles/model.ts` (parseProfile `:307`,
  `PROFILE_VERSION = 1` `:13`; exported profile/observation types `:16-417`),
  `resolver.ts` (resolveCapabilityProfile `:312`, applyCapabilityPlan `:946`,
  canonicalJson `:167`, exported resolver/plan/readiness types `:36-133`),
  `builtins.ts` (built-in profiles), `discovery.ts`
  (discoverCapabilities `:434`, exported discovery types `:19-188`), and
  `first-run.ts` (buildFirstRunProfile `:168`, projectDoctor `:474`, exported
  result/doctor types `:62-327`). Read-only/effect adapters/CLIs remain legacy
  `.mjs` (`scripts/{capability-profile,profile-init,project-doctor,capability-discovery}.mjs`);
  shared observation is `src/adapters/activation/observation.ts`.
- **Schema/version:** profile `version: 1` is a hard gate
  (`model.ts:320-325`, `profile-version`); resolution/discovery/first-run
  outputs carry `version: 1`; no published JSON Schema.
- **Documented contract/exported types:** `docs/analysis/profiles/README.md`
  documents profile v1 format (`:14-60`), hosts (`:77-96`), states (`:98-123`),
  pins (`:125-135`), diagnostics, plan operations and read-only CLI; evals
  pages `docs/evals/{capability-profiles,capability-discovery,first-run}.md`
  record commands and behavior. Exported types are present across all five
  modules (listed above).
- **Tests:** 48 passing tests across `scripts/lib/profile-resolver.test.mjs`
  (22; e.g. "parseProfile accepts a minimal v1 profile and normalizes lists"
  `:100`, "python builtin resolves deterministically against real indexed
  skills and a repeat plan is idempotent" `:168`, "operation ordering,
  diagnostics and digest are deterministic across calls" `:641`),
  `capability-discovery.test.mjs` (11; e.g. "list, show and doctor views are
  deterministic..." `:301`, "the pure discovery module has no ambient effects"
  `:347`), and `first-run.test.mjs` (15; e.g. "first-run builder defaults..."
  `:93`, "first-run module is pure strict TypeScript with no ambient effects"
  `:169`, "project doctor projection is profile-scoped..." `:239`). These
  assert relative determinism/idempotence (`first.digest === second.digest`),
  regex `^sha256:...$`, and behavior, but **no pinned digest literal/frozen
  golden vector** exists.
- **Fixtures/immutability:** no frozen JSON fixture in `scripts/lib/fixtures/`
  for profile/resolution/discovery/first-run; tests build temp projects and
  inline facts (some use the real indexed skills). Existing frozen/evidence
  pages untouched.
- **Layer separation / authority:** pure model/resolver/discovery/first-run
  use only `node:crypto` and no fs/process/network/clock/randomness/model;
  observation adapter owns caller/project reads; resolver is plan-only and
  never grants authority; required gates survive disable/manual; no global
  installation/registry/mutation. Profile v1 semantics/unknown-field refusals
  preserved.
- **Gap detail:** Tier 2 target (historical matrix `:1217`) calls for
  parity/golden resolution vectors; current tests only assert digest
  determinism/regex, not fixed golden observation/resolution/discovery/
  first-run outputs or digests, and have no frozen fixture. This is a parity
  gap, not a schema or behavioral defect. Exact missing evidence: a frozen
  golden observation/resolution/discovery/first-run vector fixture (with
  fixed digests/outputs) and parity test; see queue slice S6.

### F7 Activation backup/receipt/journal/lock — `satisfied`

- **Owner/form:** strict-TS pure barrel `src/capabilities/profiles/activation.ts`
  (178 lines) re-exporting ten pure modules under
  `src/capabilities/profiles/activation/` and `activation/contracts/`
  (`model.ts:17` `ACTIVATION_SCHEMA_VERSION = "1.0.0"`; contracts
  `backup.ts`/`receipt.ts`/`journal.ts`/`lock.ts` with version checks at
  `backup.ts:67`, `receipt.ts:267`, `journal.ts:37`, `lock.ts:22`); six
  strict-TS effect adapters `src/adapters/activation/*.ts`; 28-line
  compatibility facade `scripts/lib/activation-io.mjs`.
- **Schema/version:** activation schema `1.0.0` shared by backup (`kind:
  "activation-backup"`), receipt (`activation-receipt`), journal
  (`activation-journal`), lock (`activation-lock`); wire objects carry
  `version: "1.0.0"` rather than `schema_version`; paths
  `.peritia/activation/{backup,receipt,journal}.json` and lock owner file.
  No published JSON Schema; no concrete consumer for one.
- **Documented contract/exported types:** `docs/analysis/profiles/activation.md`
  (state machine, approval/eligibility, bounds), `activation-recovery.md`,
  `docs/analysis/architecture/activation-characterization.md` (export/wire
  baseline), `docs/evals/activation-characterization.md`; 52 type-only exports
  in pure barrel (e.g. `ActivationApproval`, `ActivationBackup`,
  `ActivationReceipt`, `ActivationJournal`, `ActivationLockOwner`,
  `ActivationApplyDecision`, `ActivationRollbackDecision`, doctor/recovery
  types) plus runtime constants/functions.
- **Tests/fixtures:** 68 passing tests across `activation.test.mjs` (48;
  e.g. "pure activation module is strict, effect-free and digest-stable"
  `:211`, "pure apply requires exact digest and yes..." `:239`, "pure
  rollback plan restores/removes only applied targets, refuses drift..."
  `:531`, "pure activation journal is deterministic, versioned, bounded..."
  `:2322`), `activation-characterization.test.mjs` (8; e.g. "activation modules
  match the frozen export surfaces, imports and file baseline" `:275`,
  "pure activation digest, path, preimage and apply decisions match frozen
  snapshots" `:404`, "lock, claim, path-chain and target revalidation contracts
  match frozen snapshots" `:713`), `activation-domain-decomposition.test.mjs`
  (4; purity/acyclic/export surface) and `activation-adapter-parity.test.mjs`
  (8; independent oracle/snapshot/fault/race/SIGKILL/lock-busy). Frozen
  `scripts/lib/fixtures/activation-characterization.json` SHA-256
  `a18181fad7406811046e970537e5f9d7e5cc421cf4c63f1cbac08446e3b4cffa`.
- **Layer separation / authority:** pure modules are strict TS/effect-free
  (`node:crypto` only), adapters own bounded project-local native-root/state
  effects with containment, temp+rename/fsync best-effort, symlink refusal,
  explicit `--plan-digest` + `--yes`, compensation/recovery observation and
  no sandbox/PKI/global mutation claim. Historical characterization oracle and
  v1 fields/order/digest/authority/refusals preserved byte-for-byte.
- **Disposition:** `satisfied`; no slice. No per-artifact schema is required by
  Tier 2; characterization fixture + parity tests provide golden/parity
  coverage.

### F8 SpecContract / readiness — `gap`

- **Owner/form:** strict-TS pure owner `src/capabilities/spec/contract.ts`
  (777 lines; `projectSpecContract` `:565`, `evaluateSpecReadiness` `:636`,
  `renderSpecContract` `:740`, `renderSpecReadiness` `:765`) behind the 21-line
  compatibility re-export `scripts/lib/spec-contract.mjs` (`:1-21`, tested as
  one re-export of 11 runtime exports). This is a correction to the historical
  matrix's legacy `.mjs` statement (§2 item 3).
- **Schema/version:** `SPEC_CONTRACT_SCHEMA_VERSION = "1.0.0"` (`:19`),
  `READINESS_SCHEMA_VERSION = "1.0.0"` (`:20`), producers
  `spec-contract@1.0.0`/`spec-readiness@1.0.0` (`:21-22`); fixture/result
  `schema_version: "1.0.0"`; no published JSON Schema.
- **Documented contract/exported types:** migration evidence
  `docs/evals/spec-contract-migration-pilot.md` records owner/import map,
  frozen pre-extraction baseline and parity; `docs/architecture.md:195-198`
  records the typed owner/wrapper. **Missing exported types:** the owner
  contains internal `type` declarations (`SpecContract` `:91`,
  `SpecReadinessReport` `:126`, `Criterion` `:57`, `Obligation` `:64`,
  `Finding` `:117`, etc.) but `rg 'export type|export interface'` returns none;
  the runtime module exposes only the 11 value exports. Stale documentation:
  `docs/evals/spec-contracts.md:12` still names `scripts/lib/spec-contract.mjs`
  as the projection/readiness owner and `:15` records 14 tests only (there are
  now 14 + 11 typed tests = 25).
- **Tests/fixtures:** 25 passing tests: `scripts/lib/spec-contract.test.mjs`
  (14; fixture/readiness/CLI tests) and
  `scripts/lib/spec-contract-typed.test.mjs` (11; "wrapper is a thin
  compatibility re-export preserving all 11 exports and runtime identity"
  `:1091`, "frozen fixture, existing test, consumer and parser hashes match
  the captured baseline" `:1129`, "every frozen fixture case matches the
  captured pre-extraction contract, readiness, render and digest oracle"
  `:1152`, "explicit edge inputs match captured oracles..." `:1174`,
  "malformed versioned inputs preserve captured base outputs..." `:1243`,
  "deliberate drift negative control fails..." `:1310`, "typed source is pure:
  deterministic imports only, no cycles, no effects..." `:1340`,
  "implementation-contract and decision-frontier consumers stay compatible"
  `:1448`). Frozen fixture `scripts/lib/fixtures/spec-contracts.json` (11
  cases, SHA-256 `b1eefafc980f5b0497b8651e363e3f4e1827590830f034e0d5a6580cea5fafe2`).
- **Layer separation / authority:** pure deterministic projection/readiness/
  rendering importing only `node:crypto`, evidence contract `canonical` and
  kernel markdown parser; Markdown/frontmatter authoritative (ADR-0005);
  readiness reports `authorization: false`; never writes/flips status;
  historical specs/fixtures not rewritten; embedded pre-extraction oracle
  guards behavior.
- **Gap detail:** (a) no exported TypeScript types on the strict-TS owner
  despite Tier 2 requiring exported types; (b) stale `docs/evals/spec-contracts.md`
  owner/test count lines. Parity/golden coverage itself is strong and frozen
  fixture unchanged. Queue slice S4 addresses only type-only exports plus docs/
  evidence refresh, with no runtime/behavior change. No new JSON Schema is
  required.

### F10 DecisionFrontier — `gap`

- **Owner/form:** legacy `.mjs` pure module `scripts/lib/decision-frontier.mjs`
  (330 lines; `SCHEMA_VERSION` `:13`, `PRODUCER` `:14`,
  `shouldPersistFrontier` `:26`, `validateDecisionFrontier` `:128`,
  `projectUnresolvedQuestions` `:239`, `applyFrontierToReadiness` `:279`,
  `renderDecisionFrontier` `:316`); read-only CLI `scripts/decision-frontier.mjs`.
  No strict-TS owner and no TypeScript types.
- **Schema/version:** `schema_version`/`producer` emitted by normalized
  frontier (`SCHEMA_VERSION "1.0.0"`, `decision-frontier@1.0.0`); readiness
  bridge returns `authorization: false`; no published JSON Schema.
- **Documented contract/exported types:** `docs/evals/decision-frontier.md`
  records pinned inputs/commands/behavior/fixture outcomes; behavior is also
  described in `docs/analysis/architecture/contract-semantic-refresh.md` and
  ADR-0006 persistence boundary. No TS types are exported (`.mjs`).
- **Tests/fixtures:** 5 passing tests in `scripts/lib/decision-frontier.test.mjs`
  ("the frozen frontier fixtures cover validation, projection and readiness
  cases" `:25`, "persistence is narrow and readiness force-blocks without
  changing inputs" `:69`, "the renderer is deterministic..." `:91`, "the
  read-only CLI validates, applies to a spec and exits 0/1/2 without writes"
  `:105`, "the current repository spec can be dogfooded read-only..." `:169`).
  Frozen `scripts/lib/fixtures/decision-frontiers.json` 25 validation / 4
  projection / 6 readiness cases (SHA-256
  `3360e5f650bf0a6b54afb10679ecba6140b0b887c855c4b90bcc812cecf950d4`).
- **Layer separation / authority:** pure validator/projection/readiness bridge;
  structural/semantic validation stays in runtime; caller-supplied human
  authority required for resolved/deferred/accepted-risk and blocker closure;
  no writes/invented answers/status flip; no model/network/clock. Frozen
  fixture/case shapes preserved.
- **Gap detail:** strict-TS owner/types missing; migration must preserve exact
  330-line module exports/behavior/digest (`sha256` over canonical frontier) and
  frozen fixture; queue slice S1.

### F11 DomainProjection — `gap`

- **Owner/form:** legacy `.mjs` pure module `scripts/lib/domain-projection.mjs`
  (249 lines; `SCHEMA_VERSION` `:12`, `PRODUCER` `:13`, `validateDomainItem`
  `:31`, `parseDomainMarkdown` `:76`, `validateDomainMarkdown` `:128`,
  `projectGlossaryTerms` `:200`, `renderDomainProjection` `:236`); read-only
  CLI `scripts/domain-projection.mjs`. Coupled imports:
  `parseGlossary`/`validateGlossaryDocument` from
  `scripts/lib/decision-integrity.mjs:160,206`, and `parseFrontmatter` from
  `src/kernel/contracts/markdown.ts` (`domain-projection.mjs:8-10`). No
  strict-TS owner/types.
- **Schema/version:** `schema_version`/`producer` `1.0.0` emitted for valid
  domain/glossary projections (`domain-projection@1.0.0`); no published JSON
  Schema.
- **Documented contract/exported types:** `docs/evals/domain-projection.md`
  documents fixture cases/behavior/limits; historical matrix describes
  behavior; no TS types exported (`.mjs`).
- **Tests/fixtures:** 5 passing tests in `scripts/lib/domain-projection.test.mjs`
  ("the frozen domain fixtures accept confirmed items and reject candidates or
  unconfirmed views" `:25`, "domain Markdown parses all four confirmed
  sections deterministically" `:78`, "the real accepted glossary projects
  terms only with provenance and no mutation" `:95`, "the renderer is
  deterministic" `:112`, "the read-only CLI supports glossary and domain modes
  with 0/1/2 exits" `:120`). Frozen
  `scripts/lib/fixtures/domain-projections.json` 11 item / 17 domain / 5
  glossary cases (SHA-256
  `969cb0c1565dd18abeecb5313816d10e0eeb819ccbb182e03e02f2c08486722d`).
- **Layer separation / authority:** pure projection; structural/semantic
  checks reject candidate/hypothesis/unconfirmed/non-human-authority/missing
  provenance/consumer/malformed/duplicate; only accepted glossary terms and
  confirmed items project; `semantic_equivalence: "unknown"`; no writes/
  status flip/model/network. Markdown/glossary authoritative and frozen.
- **Gap detail:** legacy `.mjs`/no strict-TS owner/types; additionally its
  typed move must account for the capability-purity rule (capabilities cannot
  import `scripts/lib/`), so the pure glossary parser/validator helpers it
  consumes must be extracted/migrated with this consumer (limited helper
  scope, not full F9). Queue slice S2.

### F12 DecisionContract / CorrectionProposal / read-only replay — `gap`

- **Owner/form:** three legacy `.mjs` modules:
  `scripts/lib/decision-contract.mjs` (607 lines; `CONTRACT_VERSION` `:21`,
  `digestOf` `:127`, `questionDigest` `:136`, `validateQuestion` `:240`,
  `validateAnswer` `:378`, `validatePair` `:499`, `decide` `:578`),
  `scripts/lib/correction-proposal.mjs` (532 lines; `CONTRACT_VERSION` `:23`,
  `contextDigest` `:129`, `validateProposal` `:400`,
  `validateProposals` `:510`), `scripts/lib/decision-replay.mjs` (223 lines;
  `REPLAY_ENABLED = false` `:21`, `transportReason` `:69`, `answerFrom` `:90`,
  `replay` `:147`). `decision-replay.mjs:18` imports
  `CONTRACT_VERSION`/`validateAnswer` from `decision-contract.mjs`; checkers
  `scripts/check-{decision-corpus,decision-replay,correction-corpus}.mjs`
  import these legacy paths. No strict-TS owner/types.
- **Schema/version:** `CONTRACT_VERSION = "1.0.0"`, record `contractVersion:
  "1.0.0"` (camelCase, distinct from `schema_version`), corpus/manifests
  `contractVersion`/`corpusVersion: "1.0.0"`; replay provenance `1.0.0`;
  replay disabled by default; no published JSON Schema.
- **Documented contract/exported types:** `docs/evals/semantic-decisions.md`,
  `semantic-decisions-extension.md`, `semantic-decisions-replay.md`,
  `correction-learning.md` document frozen corpora, contract behavior,
  validators and limits; no TS types exported (`.mjs`).
- **Tests/fixtures:** 57 passing tests across
  `decision-contract.test.mjs` (19; e.g. "a well-formed question/answer pair
  is accepted and normalized" `:104`, "every frozen case validates..." `:329`,
  "the extension corpus uses manifest-declared bounds..." `:384`),
  `correction-proposal.test.mjs` (19; e.g. "the rules arm builds a proposal
  the validator accepts" `:77`, "the corpus is frozen: 60 cases..." `:280`) and
  `decision-replay.test.mjs` (19; e.g. "the replay corpus is frozen: eight
  declared payloads, one hash" `:99`, "the adapter is disabled by default"
  `:297`, "the adapter imports no network or provider module..." `:317`).
  Frozen corpora: `docs/analysis/semantic-decisions/` 202 files (161 corpus,
  31 extension, 8 replay files plus README/cases) and
  `docs/analysis/correction-learning/` 9 files (60 cases: 10 per class in 6
  JSON class files + `manifest.json` + README/cases); checkers are read-only
  and offline (`scripts/check-decision-corpus.mjs:35`, etc.).
- **Layer separation / authority:** pure validators/analyzer/replay; structural
  and semantic/version/digest rules in runtime; caller supplies case/context
  and recorded payload; replay copies recorded bodies as data, never opens a
  socket/reads clock/credentials, is disabled by default; no auto-promotion
  (`PROMOTION = "none"`); human authority owns decisions. Frozen corpora and
  hashes are immutable and not rewritten.
- **Gap detail:** three legacy `.mjs` owners with no strict-TS types; internal
  canonical/digest helpers duplicated (decision-contract `:110-128`,
  correction-proposal `contextDigest` `:129-131`) and replay coupled to
  decision-contract. Queue slice S3 migrates all three behind thin wrappers
  preserving exact outputs/digests/corpus hashes, camelCase version fields and
  default-disabled replay.

### F17 Evidence store / query / context — `gap`

- **Owner/form:** strict-TS pure `src/capabilities/evidence/store.ts` (2,269
  lines; `STORE_CONTRACT_VERSION`/`STORE_LAYOUT_VERSION` `:12-13`,
  `SUPPORTED_LAYOUT_VERSIONS` `:14`, lifecycle/publication/path/digest types
  and functions), strict-TS `src/capabilities/evidence/context.ts` (62-line
  compatibility barrel over eight `context/*.ts` modules: `contract.ts`,
  `primitives.ts`, `normalize.ts`, `assess.ts`, `analyze.ts`, `projections.ts`,
  `handover.ts`, `render.ts`; `CONTEXT_CONTRACT_VERSION`/types re-exported
  `:15-43`), strict-TS adapters `src/adapters/evidence/store-io.ts` (3,852
  lines), `bundle-io.ts`, `filesystem-io.ts`, `git-observation.ts`; facades
  `scripts/lib/evidence-store-io.mjs` (31 lines) and
  `scripts/lib/evidence-context.mjs` (870 lines composition); read-only CLI
  `scripts/evidence-context.mjs`.
- **Schema/version:** `STORE_CONTRACT_VERSION`/`STORE_LAYOUT_VERSION = "1.0.0"`,
  supported layout `["1.0.0"]`; `CONTEXT_CONTRACT_VERSION = "1.0.0"`,
  `SUPPORTED_EVIDENCE_SCHEMA_VERSION = "1.0.0"`; store manifest versioned in
  `.peritia/evidence/runs/<run-id>/manifest.json`; query output
  `query_only: true`; no published store/query JSON Schema.
- **Documented contract/exported types:** `docs/evals/evidence-store.md`
  (commands, pure contract matrix, adapter behavior, limits),
  `docs/evals/evidence-context.md` (query/context behavior, negative matrix,
  fixtures), `docs/evals/evidence-context-decomposition.md` (barrel/8-module
  decomposition parity), and `docs/analysis/evidence/{lifecycle-inventory,
  discovery-and-handover,domain-context-map}.md`; exported types in
  `store.ts` (42 type exports including path/publication/digest/lineage/
  manifest classifications), `context/contract.ts` (`QueryResult`,
  `Normalized*`, `ContextBudget`, etc.) and barrel.
- **Tests/fixtures:** 81 passing tests: `evidence-store.test.mjs` (24; purity
  test `:690`, fixture/digest/publication/lineage/lifecycle tests),
  `evidence-store-io.test.mjs` (19), `evidence-context.test.mjs` (20; purity
  `:281`, negative matrix `:877`, CLI/read-only tests),
  `evidence-adapter-domains.test.mjs` (9), `evidence-vertical-journey.test.mjs`
  (4; direct-vs-stored equivalence and non-vacuous checker) and
  `src/capabilities/evidence/context-decomposition.test.ts` (5). No frozen
  JSON golden store/query fixture exists; tests create isolated temp fixtures
  and clean them up.
- **Layer separation / authority:** pure contract/query modules static-effect-
  free (source-scan tests); adapter owns bounded project-local fs effects with
  path containment/symlink refusal/immutable no-clobber publication; cleanup/
  migration/gitignore require explicit plans/approval; queries read-only and
  `query_only: true`; historical validity never current eligibility; no DB/
  CAS/daemon/encryption/PKI/sandbox claim; no model/network/clock.
- **Gap detail:** historical matrix target and current evidence both lack a
  frozen golden store/query projection vector fixture (tests assert
  deterministic behavior/property/equivalence but no pinned golden digest/
  output file). Queue slice S7 adds a frozen golden vector fixture + parity
  test without behavior/schema/store change.

### F18 Assurance / review-ready projections — `gap`

- **Owner/form:** strict-TS pure
  `src/capabilities/evidence/assurance-projection.ts` (849 lines; schema
  `peritia/evidence-assurance-projection/1` `:26`, contract `1.0.0` `:27`,
  `DEFAULT_ASSURANCE_MAX_BYTES = 8192` `:28`, `buildAssuranceProjection` `:717`,
  `renderAssuranceMarkdown` `:509`, exported projection/budget/input/result
  types `:35-86`) and strict-TS `review-ready.ts` (1,127 lines; schema
  `peritia/evidence-review-ready/1` `:32`, contract `1.0.0` `:33`,
  `buildReviewReadyProjection` `:741`, `renderReviewReadyMarkdown` `:483`,
  exported types `:95-97`); read-only compositions
  `scripts/lib/{evidence-assurance,evidence-review-ready}.mjs` and thin scripts
  `scripts/evidence-assurance.mjs`/`scripts/evidence-review-ready.mjs`. No new
  `peritia` CLI verb.
- **Schema/version:** runtime schema tags + contract versions above; no formal
  JSON Schema for result envelopes; CLI/flags/exits unchanged; no dependency.
- **Documented contract/exported types:** `docs/evals/evidence-assurance.md`
  and `docs/evals/evidence-review-ready.md` record inputs/commands/behavior/
  golden fixture/limits; analysis `docs/analysis/evidence/` lifecycle and
  StyleSeed comparison supply boundaries; exported types listed above.
- **Tests/fixtures:** 39 passing tests:
  `evidence-assurance.test.mjs` (12; deterministic/projection/read-only/
  negative/CLI/CI-exemplar checks; e.g. "projection is deterministic,
  schema-tagged, query-only and maps all existing records" `:347`, "every
  existing state is exposed explicitly with no score, green or approval
  aggregate" `:565`), `evidence-review-ready.test.mjs` (11; golden fixture
  reconstruction `:337`, invalidation/negative/sanitization/CLI checks) and
  `evidence-bundle.test.mjs` (16; bundle parity/detailed-facts). Frozen
  synthetic golden `contracts/evidence/fixtures/review-ready-cross-repo.json`
  (SHA-256 `3f72db68f718a43ca1a38ea3379c6574ec21a9a231f09d2017a89364ef52f4e2`);
  assurance tests generate seeded temp data and assert properties/outputs but
  have no frozen golden projection fixture.
- **Layer separation / authority:** assessment-only projections; `query_only:
  true`, `enforce_eligible: false`, explicit none authorization/boundary string;
  bundled packet-embedded receipts are untrusted and sanitized; no approval/
  eligibility/merge authority; no writes/execution/extraction; no live CI
  workflow change (exemplar only) and no external live consumer observed.
- **Gap detail:** acceptance-state assurance projection lacks a frozen golden
  fixture/pinned digest vector (review-ready half has one); historical matrix
  gap confirms "no frozen assurance projection fixture". Queue slice S8 adds a
  frozen golden assurance projection fixture/parity test; no behavior/schema/
  dependency change.

### F19 Validation-layer ownership / canonical identity — `gap`

- **Owner/form:** cross-cutting rule and distributed implementations; no single
  owner. Validation layers exist across strict-TS owners
  (`src/capabilities/evidence/{contract,eligibility,review-gate,implementation-receipt,store,bundle,assurance-projection,review-ready,semantic-projection}.ts`,
  `src/capabilities/spec/contract.ts`, `src/capabilities/exploration/experiment-contract.ts`,
  `src/capabilities/profiles/**`) and legacy `.mjs` owners
  (`scripts/lib/{decision-integrity,decision-frontier,domain-projection,decision-contract,correction-proposal,decision-replay,implementation-contract,spec-contract}.mjs`),
  plus kernel parser `src/kernel/contracts/markdown.ts`. Canonical/digest
  logic remains duplicated across families: canonical in
  `src/capabilities/evidence/contract.ts:418`,
  `src/capabilities/exploration/experiment-contract.ts:136`,
  `scripts/lib/decision-contract.mjs:110`, `scripts/lib/evals/cache.mjs:31`;
  family-specific canonical/digest wrappers at
  `src/capabilities/profiles/resolver.ts:167-171`,
  `src/capabilities/evidence/bundle.ts:536-541`,
  `src/capabilities/evidence/store.ts`/`src/adapters/evidence/store-io.ts:269`,
  `scripts/lib/decision-frontier.mjs:10-21`,
  `scripts/lib/domain-projection.mjs:26`,
  `scripts/lib/correction-proposal.mjs:129-131`,
  `scripts/lib/evidence-adapter.mjs:15-16`, etc.
- **Schema/version:** none (cross-cutting rule; each family owns its version
  field). Version naming/emission is non-uniform (`schema_version`,
  `contractVersion`, numeric `version`, `kind`+`version`, projection tags).
- **Documented contract/exported types:** four-layer separation is documented
  in `docs/architecture.md`, `docs/analysis/evidence/{enforcement-boundary,
  relevance-lineage}.md`, `ADR-0009`, and the historical matrix §1; no single
  exported type/registry exists, and no cross-family canonical/digest parity
  vector set is present. The only golden canonical vectors are 17 in
  `contracts/evidence/fixtures/schema-parity.json` (F1), not cross-family.
- **Tests/fixtures:** per-family suites above plus 27 cross-family tests in
  `scripts/lib/{evidence-contract-typed,assurance-domain-typed,typescript-migration-rules}.test.mjs`;
  all pass; no canonical/digest parity fixture exists across modules.
  Fixtures/frozen artifacts remain untouched.
- **Layer separation / authority:** structural (schema/runtime shape),
  semantic (runtime cross-field/digest/lineage rules), contextual/trust
  (caller-supplied facts/allowlists/handover), and policy/authority
  (human/gate/policy decisions never inferred) stay separate in code/docs;
  validators/projections are pure and never grant authority or turn unknown
  into pass. No generic schema engine/DSL or shared kernel extraction is
  authorized.
- **Gap detail:** no shared cross-family canonical/digest parity vector set or
  consolidated layer-ownership parity evidence; duplicated helpers remain and
  could drift silently. This is a documentation/parity gap, not a demand for a
  shared library/kernel (ADR-0017/ADR-0008 forbid speculative extraction).
  Queue slice S5 creates the parity vector set and layer-ownership evidence
  only (no production helper migration).

### F20d tdd-signature — `gap`

- **Owner/form:** strict-TS pure owner
  `src/capabilities/evidence/tdd-signature.ts` (231 lines; `PathClass` `:20`,
  `TranscriptEvent` `:21`, `TddSignature` `:39`, `SIGNATURE_VERSION` `:53`,
  `classifyPath` `:62`, `parseEvents` `:76`, `signature` `:167`) behind 9-line
  compatibility re-export `scripts/lib/tdd-signature.mjs`; read-only checker
  `scripts/check-tdd-signature.mjs` and caller `scripts/lib/implementation-receipt.mjs`.
- **Schema/version:** `SIGNATURE_VERSION` derived 16-hex constant (not a data
  schema version field); no `schema_version` field; no JSON Schema.
- **Documented contract/exported types:** strict TS types are exported
  (`PathClass`, `TranscriptEvent`, `TddSignature`); historical/inventory docs
  mention the module (`docs/evals/architecture-tooling.md`,
  `docs/analysis/architecture/{schema-typing-inventory,typescript-migration-rules}.md`,
  `docs/architecture.md:514`), but there is no dedicated current runtime
  contract/evidence page documenting the transcript input contract, signature
  fields and classification rules. The historical Tier 2 target
  ("documented strict TS runtime contract + exported types + existing parity
  tests; no JSON Schema") is therefore only partially met: exported types and
  the 11 existing parity/behavior tests are present, and migration old/new
  parity is recorded historically (`docs/evals/architecture-tooling.md`); the
  documented runtime contract is the missing item.
- **Tests/fixtures:** 11 passing tests in `scripts/lib/tdd-signature.test.mjs`
  ("the batch pattern writes a test and never sees it red" `:35`, "the TDD
  pattern is red before the source and green after it" `:51`, "a piped or
  echoed test run is red from the output the wrapper kept" `:68`, "an explicit
  EXIT marker..." `:80`, "a green run that mentions fail 0 is not red" `:92`,
  "a pre-existing red suite before any write is not a TDD red" `:103`, "lines
  added are counted per class..." `:114`, "only code files are classified..."
  `:129`, "a raw JSONL stream..." `:137`, "a truncated frame..." `:144`,
  "parseEvents sees the fenced block..." `:150`). Fixtures are inline
  transcripts; adding a frozen JSON golden vector would be an optional
  parity-strengthening addition, not a replacement for the existing 11 tests.
- **Layer separation / authority:** pure effect-free (`node:crypto` only; no
  filesystem/process/clock/randomness/model/network); transcript chronology is
  evidence only, never a pass condition; no assertion kind/store/flag/schema
  added; wrapper preserves legacy path/exports. Historical prompt/test data
  not rewritten.
- **Gap detail:** the gap rests primarily on the missing dedicated documented
  runtime-contract/evidence page; exported types and 11 existing parity/
  behavior tests are already present. A frozen golden signature fixture is an
  optional parity-strengthening addition, not required to close the documented
  contract gap. Queue slice S9 scopes the required documentation/evidence page
  and optionally adds frozen golden vectors; no behavior change.

### F3 exception: `ReviewGateDecision` (runtime-only contract; not a Tier 2 family) — `satisfied`

- **Owner/form:** strict-TS pure review owner
  `src/capabilities/evidence/review-gate.ts` (2,293 lines;
  `validatePacket`/`validateFindings`/`validateVerdict`/`evaluateReviewGate`
  `:604`/`evaluateEnforcedReviewBoundary`; exported `ReviewGateDecision`
  `:182`, `ReviewGateReason` `:184`, `ReviewGateDisclosure` `:185`,
  `ReviewGateResult` `:187`), collector strict-TS adapter
  `src/adapters/evidence/git-observation.ts` (1,536 lines) behind 28-line
  `scripts/lib/review-collector.mjs`; legacy wrapper `scripts/lib/review-gate.mjs`
  (25 lines).
- **Schema/version:** ReviewPacket/ReviewFindings/ReviewVerdict have published
  1.0.0 JSON Schemas (`contracts/review/review-*.schema.json`;
  `contracts/review/README.md:69-103`), matching strict TS artifact types in
  `review-gate.ts:59-142` and typed tests
  `src/capabilities/evidence/review-contracts.test.ts` (2 tests). The F3
  exception **`ReviewGateDecision`** has no schema and no separate schema
  version; it remains a documented strict-TS/runtime contract by ADR-0017
  (`contracts/review/README.md:137`) and is **not** a gap by policy.
- **Documented contract/exported types:** `contracts/review/README.md`
  documents artifact chain, strict fields, schema files, TS type-only exports
  and layer limits; exported types include all review artifacts plus
  `ReviewGateDecision`/reason/disclosure/result.
- **Tests/fixtures:** 25 passing tests across
  `review-schema-parity.test.mjs` (7; 50 parity cases, 13 frozen fixture /
  39 artifact validation, byte-identical fixture/E3/test hashes, deliberate
  mutation and schema-reader negative controls) and
  `review-gate.test.mjs` (18; assessment/deny/stale/exception/enforced-boundary
  cases), plus 2 typed tests in `review-contracts.test.ts`. Frozen
  `contracts/review/fixtures/*.json` (13) and `contracts/review/e3/**` (22
  files) are pinned byte-identical by tests.
- **Layer separation / authority:** pure gate assessment separated from the
  explicit enforced boundary and provenance; packet-embedded claims are never
  authority; exceptions require separately supplied caller authority/current
  observations and yield only `requires_approval` (never allow); no trust
  uplift/schema dependency; `--input` fixture path assessment-only; E3 paid
  history referenced only, not re-run.
- **Disposition:** `satisfied` as the ADR-0017 F3 runtime-only exception (not a
  Tier 2 family); lack of a formal `ReviewGateDecision` JSON Schema is not a
  gap. No slice.

## 5. Prioritized gap register

| Priority | Family | Gap (verified) | Evidence/citation attempt |
| --- | --- | --- | --- |
| P1 | F10 DecisionFrontier | Legacy `.mjs` owner; no strict-TS owner/exported types | `scripts/lib/decision-frontier.mjs:10-316`; no `src/capabilities/**` decision-frontier owner; 5 tests/frozen fixture exist |
| P2 | F11 DomainProjection | Legacy `.mjs` owner; no strict-TS owner/types; glossary-helper coupling to `decision-integrity.mjs` | `scripts/lib/domain-projection.mjs:8-236`; `scripts/lib/decision-integrity.mjs:160,206`; no typed owner |
| P3 | F12 DecisionContract/CorrectionProposal/replay | Three legacy `.mjs` owners; no strict-TS owner/types; duplicated internal canonical/digest; replay imports contract | `scripts/lib/{decision-contract,correction-proposal,decision-replay}.mjs`; `decision-replay.mjs:18`; `decision-contract.mjs:110-128`; `correction-proposal.mjs:129-131` |
| P4 | F8 SpecContract/readiness | Strict-TS owner behind wrapper but **no exported TS types**; stale owner/test-count docs | `src/capabilities/spec/contract.ts` has 0 `export type`; `docs/evals/spec-contracts.md:12,15`; parity/fixture already present |
| P5 | F19 Validation-layer/canonical identity | No cross-family canonical/digest parity vector set; duplicate helpers across `.ts`/`.mjs` families | Duplicate helper citations in §4/F19; only 17 F1 golden canonical vectors in `contracts/evidence/fixtures/schema-parity.json` |
| P6 | F6 CapabilityProfile/resolver/discovery/first-run | No frozen golden observation/resolution/discovery/first-run vectors (tests assert relative determinism/regex only) | `scripts/lib/{profile-resolver,capability-discovery,first-run}.test.mjs`; no frozen fixture; `scripts/lib/fixtures/` has no profile fixture |
| P7 | F17 Evidence store/query/context | No frozen golden store/query projection vector fixture (temp fixtures only) | `scripts/lib/evidence-*.test.mjs`; no frozen golden fixture in `scripts/lib/fixtures/` or `contracts/evidence/fixtures/`; docs/evals/evidence-store.md |
| P8 | F18 Assurance/review-ready projections | Assurance projection lacks frozen golden fixture/digest vector (review-ready has golden) | `scripts/lib/evidence-assurance.test.mjs` temp data; `contracts/evidence/fixtures/review-ready-cross-repo.json` only |
| P9 | F20d tdd-signature | No dedicated current runtime-contract/evidence page (exported types and 11 parity tests present); frozen golden vector optional parity-strengthening | `docs/evals/architecture-tooling.md` historical only; `src/capabilities/evidence/tdd-signature.ts` exports/types; 11 inline tests |

Satisfied families F5 and F7 and the F3 runtime-only exception receive **no
speculative slice** (OB-20).

## 6. Bounded recommended slice queue

**Order decision:** the default order **DecisionFrontier (F10) → DomainProjection
(F11) → DecisionContract/CorrectionProposal/read-only replay (F12) is
confirmed** as the three legacy migration slices, based on coupling/import and
size evidence:

- F10 (`scripts/lib/decision-frontier.mjs`, 330 lines) imports only
  `node:crypto` and `canonical` from `./evidence-contract.mjs` (`:10-11`); the
  typed `canonical` owner already exists in
  `src/capabilities/evidence/contract.ts:418`. No shared legacy helper must
  migrate before it. Smallest surface (5 tests, frozen 25/4/6 fixture).
- F11 (`scripts/lib/domain-projection.mjs`, 249 lines) imports
  `parseGlossary`/`validateGlossaryDocument` from `scripts/lib/decision-integrity.mjs:160,206`
  (`:8-10`) and `parseFrontmatter` from the kernel parser. Because
  `capability-purity` forbids `src/capabilities/` from importing `scripts/lib/`,
  the pure glossary parser/validator helpers **must migrate/extract together
  with this consumer** (or `decision-integrity.mjs` must delegate to the typed
  helper while keeping its exports); this is a bounded helper extraction, not
  a full F9 Tier 3 migration. No other F10/F12 dependency exists.
- F12 (`decision-contract.mjs` 607 + `correction-proposal.mjs` 532 +
  `decision-replay.mjs` 223 lines) has internal coupling
  `decision-replay.mjs:18` → `decision-contract.mjs` (`validateAnswer`,
  `CONTRACT_VERSION`) and checkers/tests consuming the legacy paths; it has no
  import from F10/F11/decision-integrity but carries frozen corpora and
  duplicated internal canonical/digest helpers that must migrate with their
  consumers (`decision-contract`/`correction-proposal`) without changing
  digests. Its three-module/1,362-line surface + frozen corpora make it the
  largest coupled slice, so it remains third after the smaller F10/F11
  surfaces. No helper must move from F10 into F12 or vice versa.

External evidence on shared helpers: `scripts/lib/evidence-contract.mjs` is
only a thin re-export of the already-typed evidence contract (`:1-35`); F10
can import `src/capabilities/evidence/contract.ts` directly, and the wrapper
itself remains unchanged. F12's local `canonical`/`digestOf` and
`contextDigest` are behavior-defining and must stay byte-identical; do **not**
swap them to the evidence helper unless parity proves exact bytes in a later
slice. F19's cross-family canonical/digest parity slice (S5) is a separate
documentation/parity follow-up and does not block or authorize kernel
extraction.

Non-legacy gaps (F8, F19, F6, F17, F18, F20d) map to bounded docs/parity or
type-export slices below; they may be groomed independently after/alongside
the legacy queue. Each slice is proposed only — none is implemented or
approved by this audit.

### S1 — F10 DecisionFrontier strict-TS owner migration

- **Family:** F10 DecisionFrontier (and shared canonical import owner
  evidence-contract stays unchanged).
- **Scope:** extract pure validator/projection/readiness/rendering from
  `scripts/lib/decision-frontier.mjs` into a strict-TS capability owner (e.g.
  `src/capabilities/decisions/decision-frontier.ts` or another groomed
  capability path) with exported types, keeping `scripts/lib/decision-frontier.mjs`
  a thin compatibility re-export preserving all exports/behavior/digests/
  exits; add typed/parity tests and sync owner/evidence docs.
- **Non-goals:** no schema, version bump, behavior/authority change, new CLI,
  persistence engine, dependency, kernel extraction, or F11/F12 work.
- **Dependencies:** existing typed `src/capabilities/evidence/contract.ts`
  (`canonical`); frozen fixture; no helper migration prerequisite.
- **Likely declared files:** new typed owner
  (`src/capabilities/.../decision-frontier.ts`), `scripts/lib/decision-frontier.mjs`,
  typed parity test (e.g. `scripts/lib/decision-frontier-typed.test.mjs`),
  existing `scripts/lib/decision-frontier.test.mjs` / fixture unchanged,
  `docs/evals/decision-frontier.md`, `docs/architecture.md` +
  `docs/diagrams/README.md` (D3/D8 if module/edge counts change), future spec.
- **Frozen artifacts must not change:** `scripts/lib/fixtures/decision-frontiers.json`
  (25/4/6 cases; SHA-256 `3360e5f6…`), existing test expectations, CLI
  help/exit/JSON/text output, schema/producer/digests, ADR-0006 semantics.
- **Verification approach:** model-free typed owner + wrapper export identity,
  frozen fixture parity/negative tests, purity/no-effect/typecheck, existing
  test suite, docs/evidence/spec-check gates; no paid/model/network draw.

### S2 — F11 DomainProjection strict-TS owner migration with glossary helper

- **Family:** F11 DomainProjection (plus bounded shared glossary helper needed
  by the consumer; F9 stays Tier 3 outside full migration).
- **Scope:** extract pure domain projection from
  `scripts/lib/domain-projection.mjs` and the pure glossary
  parser/validator helpers it uses (`parseGlossary`/`validateGlossaryDocument`
  from `scripts/lib/decision-integrity.mjs`) into strict-TS owner module(s)
  with exported types; keep `scripts/lib/domain-projection.mjs` and
  `scripts/lib/decision-integrity.mjs` compatibility paths/exports/behavior
  intact; add typed/parity tests and docs/evidence sync.
- **Non-goals:** no full F9 DecisionRecord/ADR migration, no schema/version
  bump, no behavior/authority/glossary change, no new CLI/dependency/kernel.
- **Dependencies:** kernel markdown parser `src/kernel/contracts/markdown.ts`;
  frozen `domain-projections.json` and `decision-integrity.json`; S1 may land
  independently (no shared code dependency).
- **Likely declared files:** new typed domain projection + typed glossary
  helper under `src/capabilities/.../`, compatibility wrappers
  `scripts/lib/domain-projection.mjs` and (if needed for delegation)
  `scripts/lib/decision-integrity.mjs`, typed/parity tests, docs/evidence
  (`docs/evals/domain-projection.md` etc.), D3/D8 docs if counts change.
- **Frozen artifacts must not change:** `scripts/lib/fixtures/domain-projections.json`
  (11/17/5, SHA-256 `969cb0c1…`), `scripts/lib/fixtures/decision-integrity.json`
  (20/9/7; untouched), accepted glossary `docs/glossary.md`, existing CLI/
  exports/digests/status semantics.
- **Verification approach:** model-free export/behavior/digest parity against
  frozen fixtures + existing tests, purity/typecheck/boundaries, docs/evidence/
  spec-check gates; no network/model draw.

### S3 — F12 DecisionContract/CorrectionProposal/replay strict-TS migration

- **Family:** F12 DecisionContract/CorrectionProposal/read-only replay.
- **Scope:** migrate the three pure legacy modules behind unchanged thin
  wrappers into strict-TS owner module(s) with exported types, preserving
  exact contract/corpus/digest/replay behavior, camelCase `contractVersion`
  fields, default-disabled replay, checker outputs and frozen corpora;
  migrate internal canonical/context-digest helpers with their consumers
  (keep bytes identical); add typed/parity tests and docs/evidence sync.
- **Non-goals:** no new formal schema, no version casing/change, no corpus
  rewrite/rehash, no replay enablement, no new CLI/behavior/authority,
  dependency, kernel extraction or F9/F10/F11 work.
- **Dependencies:** none on F10/F11; internal dependency `decision-replay.mjs`
  → `decision-contract.mjs`; frozen corpora/checkers; typed canonical helper
  reuse only after exact byte/semantic parity proof.
- **Likely declared files:** typed owners (e.g.
  `src/capabilities/decisions/{decision-contract,correction-proposal,decision-replay}.ts`),
  compatibility wrappers `scripts/lib/{decision-contract,correction-proposal,decision-replay}.mjs`,
  typed parity/differential tests, docs/evals pages and D3/D8 docs if counts
  change; checkers/tests stay compatible.
- **Frozen artifacts must not change:** `docs/analysis/semantic-decisions/`
  202 files and `docs/analysis/correction-learning/` 9 files (including corpus
  hashes), fixture/checker expectations, 57 existing tests, contractVersion
  1.0.0, `REPLAY_ENABLED = false`, promotion none/authority semantics.
- **Verification approach:** model-free export/behavior/digest/corpus-hash
  parity, checkers idempotence/exit parity, frozen hash assertions via tests,
  purity/typecheck/boundaries, docs/evidence/spec-check gates; no paid/model/
  network draw.

### S4 — F8 exported types and owner-documentation refresh

- **Family:** F8 SpecContract/readiness (non-legacy docs/parity/type gap).
- **Scope:** add exported type-only TypeScript types to
  `src/capabilities/spec/contract.ts` for the contract/readiness/finding/
  criterion/obligation surface, prove typecheck/import parity and no runtime
  export/behavior change, and refresh stale owner/test-count docs
  (`docs/evals/spec-contracts.md:12,15`, and migration evidence references if
  needed).
- **Non-goals:** no runtime/behavior/export/JSON/digest change, new schema,
  wrapper/CLI change, fixture rewrite, dependency or authority change.
- **Dependencies:** existing typed owner/wrapper and frozen fixture; none on
  S1–S3.
- **Likely declared files:** `src/capabilities/spec/contract.ts`,
  `scripts/lib/spec-contract-typed.test.mjs` (type-only/source assertions),
  possibly a typed test under `src/capabilities/spec/` for type imports,
  `docs/evals/spec-contracts.md`, `docs/evals/spec-contract-migration-pilot.md`
  (only if needed), future spec.
- **Frozen artifacts must not change:** `scripts/lib/fixtures/spec-contracts.json`
  (11 cases, SHA-256 `b1eefafc…`), `scripts/lib/spec-contract.test.mjs`,
  runtime 11-export parity, captured pre-extraction oracles/digests, historical
  specs/prompts.
- **Verification approach:** `tsc --noEmit`/type-only import checks, wrapper
  identity/runtime tests, frozen fixture/oracle tests, docs/evidence/spec
  gates; model-free only.

### S5 — F19 cross-family canonical/digest parity vectors and layer evidence

- **Family:** F19 Validation-layer/canonical identity (docs/parity only).
- **Scope:** add a cross-family canonical/digest parity fixture and
  model-free test that pins identical canonical JSON/SHA-256 outputs and
  distinct digest domains across existing family implementations, plus an
  analysis/evidence page recording layer ownership and the non-extraction
  boundary. No production helper changes or shared library/kernel.
- **Non-goals:** no shared canonical library/kernel/package, no schema engine/
  policy DSL, no module signature/behavior change, no fixture rewrite or
  dependency/generated types, no forced uniformity of version field names.
- **Dependencies:** current family-local helpers (strict-TS and legacy
  modules); can run independently of S1–S3, and its fixture should stay valid
  if/when S1–S3 migrate (pin algorithm vectors, not paths).
- **Likely declared files:** new fixture (e.g.
  `scripts/lib/fixtures/canonical-digest-parity.json`), new model-free test
  (`scripts/lib/canonical-digest-parity.test.mjs`), new analysis/evidence
  markdown page(s) (e.g.
  `docs/analysis/architecture/validation-layer-canonical-parity.md`,
  `docs/evals/canonical-digest-parity.md`), future spec; no production source
  changes.
- **Frozen artifacts must not change:** all existing golden/frozen fixtures
  and historical pages; existing digest algorithms/domain tags; no
  rehash/rewrite.
- **Verification approach:** model-free parity tests across modules (including
  direct typed vs legacy wrappers), purity/no-effect checks, docs/evidence/
  spec gates; no network/model draw.

### S6 — F6 frozen golden vectors for profile/resolver/discovery/first-run

- **Family:** F6 CapabilityProfile/resolver/discovery/first-run (non-legacy
  parity/docs follow-up).
- **Scope:** add a frozen golden observation/resolution/discovery/first-run
  vector fixture (fixed digest/output expectations) and a model-free parity
  test against the existing strict-TS owners; update evidence page to cite
  the fixture.
- **Non-goals:** no runtime/type/version/behavior change, schema, new CLI,
  dependency, global-state write, or registry.
- **Dependencies:** existing typed modules and docs; none on S1–S5.
- **Likely declared files:** fixture
  (e.g. `scripts/lib/fixtures/capability-profile-parity.json`), parity test
  (`scripts/lib/capability-profile-parity.test.mjs` or focused extension),
  `docs/evals/capability-profiles.md`/`capability-discovery.md`/`first-run.md`
  update, future spec.
- **Frozen artifacts must not change:** existing profile `version: 1`
  semantics/unknown-field diagnostics/digest algorithm, existing tests,
  `.peritia/profile.json` dogfooding file, docs/glossary/ADR history.
- **Verification approach:** model-free fixture parity/determinism tests,
  purity/no-effect checks, existing 48 tests, docs/evidence/spec gates; no
  paid/model/network draw.

### S7 — F17 frozen golden store/query projection vectors

- **Family:** F17 Evidence store/query/context (non-legacy parity follow-up).
- **Scope:** add a frozen golden store/query projection vector fixture and
  model-free parity test over existing typed store/context modules (and
  wrappers), pinning output/digests and read-only/query-only boundaries;
  update evidence docs.
- **Non-goals:** no behavior/store layout/version/schema change, fs effect
  change, new CLI/store/DB/CAS/daemon, dependency, trust uplift or fixture
  rewrite.
- **Dependencies:** existing strict-TS store/context owners and temp-fixture
  test helpers; none on S1–S6.
- **Likely declared files:** frozen golden fixture
  (e.g. `scripts/lib/fixtures/evidence-store-query-parity.json`), parity test
  (`scripts/lib/evidence-store-query-parity.test.mjs` or extension),
  `docs/evals/evidence-store.md`/`evidence-context.md` update, future spec.
- **Frozen artifacts must not change:** `scripts/lib/fixtures/*` existing
  files, `contracts/evidence/fixtures/*`, store layout/contract `1.0.0`,
  managed operational path rules, all existing store/context tests/fixtures.
- **Verification approach:** model-free golden/determinism/negative tests,
  existing 81-test suite, purity/no-effect checks, docs/evidence/spec gates;
  no network/model/paid draw.

### S8 — F18 frozen golden assurance projection vector

- **Family:** F18 Assurance/review-ready projections (non-legacy parity
  follow-up).
- **Scope:** add a frozen golden fixture/digest vector for
  `assurance-projection.ts` alongside the existing review-ready golden
  fixture and a model-free parity test; update evidence page. No schema/
  behavior change.
- **Non-goals:** no behavior/version/schema change, new CLI verb/flag,
  dependency, workflow change, trust/eligibility/approval authority, or
  rewrite of existing review-ready golden fixture.
- **Dependencies:** existing strict-TS assurance/review-ready owners; existing
  review-ready golden fixture; none on S1–S7.
- **Likely declared files:** new frozen golden fixture (e.g.
  `contracts/evidence/fixtures/assurance-projection-parity.json` or
  `scripts/lib/fixtures/evidence-assurance-parity.json`), parity test,
  `docs/evals/evidence-assurance.md` update, future spec.
- **Frozen artifacts must not change:** `contracts/evidence/fixtures/review-ready-cross-repo.json`
  (SHA-256 `3f72db68…`), existing review-ready/assurance tests, runtime
  schemas `peritia/evidence-assurance-projection/1` and
  `peritia/evidence-review-ready/1`, contract `1.0.0`, `query_only`/
  `enforce_eligible: false`/authorization none and `DEFAULT_ASSURANCE_MAX_BYTES`
  behavior.
- **Verification approach:** model-free golden/parity/negative tests, existing
  39-test suite, purity/no-effect checks, docs/evidence/spec gates; no
  network/model/paid draw.

### S9 — F20d runtime contract documentation (optional golden parity strengthening)

- **Family:** F20d tdd-signature (non-legacy documentation follow-up).
- **Scope:** required — add a dedicated model-free runtime-contract/evidence
  page documenting transcript input/signature fields/classification rules;
  optional — add a frozen golden signature vector fixture + parity test as
  parity-strengthening; no runtime behavior change.
- **Non-goals:** no assertion kind/flag/stage/store/schema/dependency change,
  no behavior/API change, no historical prompt/evidence rewrite, no model
  draw.
- **Dependencies:** existing strict-TS owner/wrapper/tests; none on S1–S8.
- **Likely declared files:** new analysis/evidence markdown page(s) (required);
  optional frozen fixture (e.g. `scripts/lib/fixtures/tdd-signature-golden.json`)
  and optional parity test (or focused extension of
  `scripts/lib/tdd-signature.test.mjs`); future spec.
- **Frozen artifacts must not change:** `src/capabilities/evidence/tdd-signature.ts`
  behavior/`SIGNATURE_VERSION`, `scripts/lib/tdd-signature.mjs` wrapper
  contract, existing 11 tests and historical evidence/pilot pages; no fixture
  rewrite/rehash.
- **Verification approach:** model-free documentation/contract review, existing
  11 tests, purity/no-effect checks, docs/evidence/spec gates; optional golden
  parity test if added; no model/network/paid draw.

## 7. Retained/deferred boundaries and policy reaffirmation

- **ADR-0017 Tier 2 policy:** Tier 2 families target documented
  strict-TypeScript/runtime contracts with parity/golden vectors and exported
  types; formal JSON Schema is added only for a concrete consumer. No new
  formal JSON Schema is proposed by any slice above.
- **`ReviewGateDecision` exception:** remains a documented strict-TS/runtime
  contract (no schema) unless a concrete consumer justifies a schema; this is
  explained by the ADR-0017 F3 exception, not by the Tier 2 policy. Its lack
  of a formal JSON Schema is not a gap.
- **#108 no-adopt retained:** no schema/type-generation tooling, formatter/
  linter adoption, runtime schema dependency, generated types, build step,
  bundler, new runtime dependency or package/lockfile change.
- **Layer separation retained:** structural, semantic, contextual/trust and
  policy/authority layers stay separate; no generic schema engine/DSL/policy
  layer; validators/projections never write status, infer approval or turn
  `unknown` into `pass`.
- **v1 schemas and frozen fixtures:** all existing published schemas
  (`evidence` v1.0.0, `bundle` v1.0.0, `review-packet`/`review-findings`/
  `review-verdict` 1.0.0, `implementation-contract`/`implementation-receipt`
  1.0.0), frozen fixtures/corpora, prompts/specs/ADRs/glossary/run records stay
  byte-identical with no silent rehash; this audit changed none.
- **No new second kernel/store/graph/CLI:** no new kernel, generic helper
  extraction, store/database/CAS/daemon/index, graph engine, CLI verb/flag,
  schema family or blanket `.mjs` conversion; compatibility wrappers/facades
  remain until their own approved retirement slices pass `ADR-0007`/`ADR-0016`
  conditions.
- **Out-of-scope retained context:** F9 DecisionRecord/glossary/ADR and other
  Tier 3 families are not re-audited as gaps; `#106`/horizon closure and
  approval of any recommended slice remain human gates for separate
  grooming; no live external GitHub state was fetched or claimed.
