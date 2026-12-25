# Peritia documentation

This tree records Peritia's proposed product/service design baseline,
capabilities, contracts, CLI, architecture and eval harness. The `product/`
tree is the proposed product/service-design baseline for Peritia itself, not
the product docs `/bootstrap` generates in a consuming project; `architecture.md`
documents Peritia's own code architecture and is not a consuming project's
product architecture. The canonical authorities remain
[`architecture.md`](architecture.md), [`capabilities.md`](capabilities.md) and
[`glossary.md`](glossary.md); the product baseline links to them rather than
replacing them. The specs below describe edits to `skills/`, `scripts/`,
`bin/`, `src/` and the templates.

Current state: the repository ships 18 skills and the delivered V2 slices
through `V2.32.0` (closed 2026-12-22). `V2.34.0` is **closed** on 2026-12-25 (activated 2026-12-24) after
**Delivery harness and deterministic check execution** (`SPEC-0240`/TASK-265 #136/#137, `SPEC-0241`/TASK-266 #138, `SPEC-0242`/TASK-267 #135 design, `SPEC-0243`–`SPEC-0246`/TASK-268–TASK-271 #135 S1–S4 bounded implementation; all seven specs delivered; capabilities `pipeline`, `evidence`, `evals`); `#135`/`#136`/`#137`/`#138` are closed (`#138` under written acceptance of its budget-gated A/B limitation), the active policy slot stays on the closed horizon until a successor horizon policy commit, and issue #139 parks the check-harness domain-model follow-ups; `#99`/`#69`/`#134`/`#122`/`#110`–`#112`/`#129`–`#132` stay parked outside it. `V2.33.0` is closed on 2026-12-24 (activated 2026-12-23) after
**Contract, schema and semantic alignment**, and both Phase 1 read-only slices
are delivered: `SPEC-0226`/`TASK-252` (refreshed contract/schema/typing
inventory, tiered unadopted matrix, nine-classification semantic delta/glossary
candidates and Peritia-only APSD #32 handoff; merged at `852ad36`) and
`SPEC-0227`/`TASK-203`/`TASK-204` (ADR-0007 evolution proposal/migration
inventory, DDD/interface/authority-effect/quality reconciliation and
TASK-202 activation-gate evidence; merged at `ae77550`); `SPEC-0228`/`TASK-253`
(first bounded strict-TypeScript migration pilot, extracting
`scripts/lib/spec-contract.mjs` into pure `src/capabilities/spec/contract.ts`
behind the unchanged 11-export wrapper with measured cost baseline) is
delivered and merged at `e233091`; `SPEC-0229`/`TASK-254` (ReviewPacket,
ReviewFindings and ReviewVerdict versioned JSON Schema + strict type-only TS
types + 50-case differential parity against 13 frozen fixtures, 39 artifacts;
merged at `f85421c`) is delivered; `SPEC-0230`/`TASK-255` (ImplementationContract
and ImplementationReceipt versioned JSON Schema + strict TypeScript types,
contract owner extraction and differential/schema parity; 17 contract / 56
receipt frozen cases and 61 focused parity cases; merged at `a8a42cf`) is
delivered; `SPEC-0231`/`TASK-256` (pure read-only `#121` semantic projection over
`DetailedBundleFacts` and conservative affected-input closure; 57-case fixture,
69 model-free + 5 typed tests, 188 modules/600 deps/0 violations; merged at
`a849c7c`) is delivered; `SPEC-0232`/`TASK-257` (pinned read-only StyleSeed
assurance comparison, coverage matrix and single missing check-method-change
regression under `#121`; 7-row coverage table, 1 new regression, 188 modules/600
deps/0 violations; merged at `80c4ba6`) is delivered; capabilities
`pipeline`, `evidence`, `evals`. `SPEC-0233`/`TASK-258` (read-only Tier 2 strict-TypeScript contract and parity audit under `#106`; 11 Tier 2 families + F3 runtime-only ReviewGateDecision audited, 3 satisfied/8 gap, S1–S9 bounded queue; merged at `35e9853`) is delivered; all S1–S9 follow-up slices are delivered: `SPEC-0234`/TASK-259 DecisionFrontier strict-TS migration (`b089f9f`), `SPEC-0235`/TASK-260 DomainProjection + glossary helper (`5f38876`), `SPEC-0236`/TASK-261 DecisionContract/CorrectionProposal/replay (`147b05e`, checker path normalization `343d415`), `SPEC-0237`/TASK-262 SpecContract exported types + tdd-signature contract/evidence (`f3b1a97`), `SPEC-0238`/TASK-263 canonical/digest parity vectors + layer evidence (`fffcf6d`), `SPEC-0239`/TASK-264 frozen golden vectors for profile/store-query/assurance (`5660d0f`); #106 and #121 are closed, V2.33.0 is closed, generic check-harness is deferred to #135, live #105 native integration remains unverified, and APSD
owns its PR #55 and issue #32 work. `V2.32.0` delivered **Portable
evidence bundles and developer-facing assurance publishing** (`SPEC-0223`,
`TASK-249`; `SPEC-0224`, `TASK-250`; `SPEC-0225`, `TASK-251`; capabilities
`pipeline`, `evidence`, `evals`); its manifest is closed. `V2.31.0` was **Quality enforcement and
preview publication preparation** (`SPEC-0212`–`SPEC-0216`, `SPEC-0218`,
`SPEC-0219`; `TASK-238`–`TASK-242`, `TASK-244`–`TASK-245`): accepted exact
dev-only Oxlint adoption with explicit reassessed baseline and mandatory
package/CI/catalog gate (#91/#110), Linux-only parallel CI behind a fail-closed
`validate` status with no macOS runner (#110), offline dependency/lockfile
baseline and bounded advisory snapshot without clean-bill/admin claim (#111),
atomic enforced-review authority/eligibility repair with strict parser and CLI
handover under the recorded one-time human-review bootstrap (SPEC-0218; paused
SPEC-0217 design record, paused SPEC-0220 adapter amendment), preview
`1.1.0-preview.1` candidate preparation with fresh final archive/readiness
evidence (SPEC-0219 C `e261935`/E `aea1ba4`; archive 703,565 bytes SHA-256
`819b6ef0…`, 269 manifest/270 tar entries; prior measurements historical) and
human-gated tag/draft/publication leaving `v1.0.0` untouched (#71/#102), and
docs-only readiness-matrix reconciliation to measured V2.31 facts (#112).
Independent reviews, `pdlc verify` and `pdlc merge` completed for all seven
delivered specs; final gates: full selftest 1,457 pass, boundaries 175/567/0,
docs-assurance 7/2/7/0, catalog 20/4/8, evidence 6/0/0, consumer smoke 17 ok.
The later published prerelease is recorded in
[preview release publication evidence](evals/preview-release-publication.md)
(`v1.1.0-preview.1` at `6c9defb`, published 2026-12-21). No external consumer
outcome, admin setting or paid draw is claimed for those V2.31.0 slices. A
separately authorized one-draw-per-arm live screening under #102 is recorded in
[external consumer screening evidence](evals/external-consumer-screening.md)
(E4 screening only; not a rate or promotion claim). A later separately
authorized five-valid-draw-per-arm confirmatory cell is recorded in
[external consumer confirmatory evidence](evals/external-consumer-confirmatory.md)
(E4 bounded evidence only: baseline accepted 1/5 vs hybrid 0/5 under the 600s
ceiling; no rate or superiority claim). Deterministic assurance projection and
CI publishing exemplar evidence is in
[evidence assurance verification](evals/evidence-assurance.md); the
review-ready projection and external-side consumer round-trip (`SPEC-0225`,
`TASK-251`) evidence is in
[evidence review-ready verification](evals/evidence-review-ready.md) (temp-copy
model-free external-side invocation; live Ordito/`#105` native integration
remains unverified). The latest closed prior
horizon is `V2.30.0`
(2026-12-20): **Codebase rehabilitation and engineering quality** — wired both
previously undiscovered standalone test suites and recursive `src/**/*.test.ts`
discovery with non-vacuous guardrails, first typed test, failing-typed-test
evidence and catalog 18 checks (SPEC-0207; #91/#110), read-only evaluated
Biome/Oxlint/ESLint/baseline against frozen criteria with no adoption (SPEC-0210;
#91/#110), decomposed evidence `context.ts` into eight pure strict-TS modules
behind a compatibility barrel preserving 23 runtime + 15 type exports/behavior
with typed tests and explicit no-consolidation receipt-vs-review-gate decision,
synced D3/D8/registry/inventory (SPEC-0208; 19 files after scope amendment),
migrated the full evidence CLI family to typed Commander registry/handlers
preserving frozen `cli-contract-v1` bytes and documenting capability-pilot
retirement criteria (SPEC-0209; 12 files), and verified preview-release
readiness plus extracted-artifact dogfood with minimal evidence-query archive
closure and a human-gated runbook (SPEC-0211; 6 files after scope amendment;
archive 694,052 bytes SHA-256 `3028e188…`; 55 declared file scopes across five
specs; reviewer rejection rounds fixed counts/citations/links/archive
measurement/cleanup/guidance; final gates full lib 742/742, typed 11/11,
boundaries 172 modules/556 deps/0, docs-assurance 7/2/7/0, catalog 18/4/7; no
adoption/new dependency/schema-storage-authority-CLI-contract change/tag/draft/
publication/version bump/paid draw). `V2.29.0` delivered **Typed domain rehabilitation** — activation pure decomposition into
10 strict TS modules behind the compatibility barrel (97 exports preserved) and
6 typed effect adapters behind a compatible `activation-io.mjs` facade with
independent base-vs-new differential/fault/race parity and #116 evidence
(SPEC-0198–SPEC-0199; #120 slices 2–4), the evidence domain context map,
pure typed evidence contract, typed assurance/review-gate and implementation-
receipt predicates, bounded typed collector/store IO adapters and a real
isolated implementation-to-review/resumed-agent journey with direct-vs-stored
equivalence and cost evidence (SPEC-0197/0200–0202/0205; #121 slices A–D),
deterministic property invariants with exact-pinned dev-only
`fast-check@5.0.1`, manually seeded-mutation controls, storage properties,
a 25-seed targeted mutation survivor/exclusion report and evaluation-only
ADR-0013 dev-only `@stryker-mutator/core@10.2.0` bounded pilot with no
automatic adoption/runtime/archive inclusion or mandatory gate (SPEC-0203/
0206; #123 slices 1–3), and minimal canonical D3/D4/D5/D6/D8 diagrams/registry/
docs-assurance refresh (SPEC-0204; #114; 96 declared file scopes across 10
specs/10 tasks; reviewer rejection rounds fixed domain-map/adapter/evidence/
scope/Stryker-report issues). `V2.28.0`
closed on 2026-12-19 after delivering the engineering foundation — TypeScript
migration rules, reproducible
typed/legacy/exception inventory and model-free guardrail fixtures
(SPEC-0192, #91), an independent activation-domain characterization oracle and
bounded timing baseline without production edits (SPEC-0193, #120 slice 1), a
frozen `cli-contract-v1` golden contract and human-approved `ADR-0011` for one
exact-pinned MIT runtime dependency (`commander@15.1.0`) and self-contained
allowlisted archive distribution (SPEC-0194, #122 slices 1 + decision), the
bounded strict-TS `src/cli` Commander pilot for `capability list|show|doctor`
with thin launcher, CLI-only confinement, 9-file archive closure/provenance/
license/tamper tests/deterministic rebuild and offline consumer smoke
(SPEC-0195, #122 slices 2–3), and a read-only engineering assessment,
quality-attribute scenarios, truthful readiness matrix and staged unapproved
roadmap (SPEC-0196, #112; 49 declared files across the five specs; reviewer
rejection rounds fixed fixture/inventory/claim/base/coverage/validator/
assessment issues). `V2.27.0` delivered the truthful evidence producer/consumer inventory, accepted
`ADR-0010` project-local evidence layout/authority/tracking decisions, pure
strict-TS store/root/scope contract, thin shared pure/effect evidence-store
adapter with immutable no-clobber publication/bounded reads/
conflict-corruption-concurrency-recovery safety/explicit-approval lifecycle and
gitignore plans, opt-in ReviewPacket producer publication + ReviewGate stored-
packet loading preserving defaults/authority (no trust uplift), collector
managed operational-state exclusion, read-only `peritia evidence status|list|
show|explain|pending|context` discovery/assurance queries with bounded handover
context, additive skill guidance with preserved standalone fallback, and the
synchronized controlled-language refresh (SPEC-0189–SPEC-0191, #117 EV1/#118
EV2; 22 declared files for the final scope-corrected EV2 spec; #119 EV3
portable bundles/export remains queued). `V2.26.0` closed on 2026-12-18 after
delivering canonical baseline diagrams (D1 product-model SVG; D2/D3 architecture
and D5 evidence-lifecycle Mermaid), the diagram registry, mandatory model-free
docs-assurance checks (`npm run docs:check`; catalog 15 checks/4 profiles),
reproducible public contributor onboarding/templates/support (`CONTRIBUTING.md`,
`AGENTS.md`, `SUPPORT.md`, `CODE_OF_CONDUCT.md`) and the concise README/consumer
documentation information architecture with relocated detail, backlinks and
verified snippets (SPEC-0186–SPEC-0188, #114 slice A/#115/#113); `V2.25.0`
closed portable release readiness (SPEC-0184–SPEC-0185, #71/#110/#111/#116
first slices); `V2.24.0` closed the security baseline, durable activation
recovery protocol and cooperative project lock/race hardening
(SPEC-0181–SPEC-0183, #111/#109). Earlier delivered horizons through
`V2.23.0` include activation recovery integrity and model-free check
catalog/CI enforcement, schema/typing inventory and tooling evaluation,
project-local activation apply/rollback, evidence integrity, first-run
`init`/`doctor`, exploratory contracts, static capability/evidence
transparency, discovery, dependency-boundary and architecture baselines, and
CLI0–CLI4 operations including project-local profiles and activation
plan/apply/rollback. The latest horizon `V2.34.0` (delivery harness and deterministic check execution; #135–#138; all SPEC-0240–SPEC-0246 delivered) was active on 2026-12-24 and is **closed** on 2026-12-25 with the active policy slot kept on the closed horizon until a successor horizon policy commit; `V2.33.0` is closed on 2026-12-24 (`SPEC-0226`–`SPEC-0239` delivered); `V2.32.0` is closed; #106/#121 are closed, #135/#136/#137/#138 are closed (`#138` under written acceptance of its budget-gated A/B limitation), issue #139 parks the check-harness domain-model follow-ups, and live #105 remains unverified. The product
vision, principles, service blueprint and focused guides are an explicit
proposed baseline for maintainer review, not policy or a release claim. `docs/roadmap.md` is the working plan, `docs/milestones/` is the horizon
catalog and `docs/decisions/` holds accepted decisions.

## Map

| Path | Holds |
| --- | --- |
| `product/` | proposed product/service-design baseline: vision, principles, service blueprint with service-category map and value/evidence model |
| `guides/` | focused consumer guides (getting started, use cases, release archive, preview release, manual fallback/recovery, evidence lifecycle queries/context); the former README reference/history detail lives in canonical `guides/`, `cli.md`, `capabilities.md` and `roadmap.md` owners |
| `diagrams/` | canonical diagram sources (D1 editable product-model SVG; D2/D3/D4/D5/D6/D8 Mermaid owned by `architecture.md`, `contracts/evidence/README.md` and `docs/analysis/profiles/activation.md` plus retained BP), [`README.md`](diagrams/README.md) registry with accessible text and regeneration/review metadata, checked by `npm run docs:check` (7 documents) |
| `architecture.md` | canonical normative architecture rules for this repository's code (modular monolith, narrow pure kernel, purity/effects, thin CLI, dependency direction, portability) |
| `capabilities.md` | canonical static capability value sheets: problem, when to use, neural judgment, symbolic constraints, verification, result, limitations and evidence links |
| `glossary.md` | accepted domain terms, including Capability, Engineering capability and Service category |
| `roadmap.md` | the release order and its claims; not a policy |
| `decisions/` | ADRs for material project and architecture decisions, including ADR-0011 Commander runtime dependency, ADR-0012 dev-only property/mutation tooling and ADR-0013 Stryker evaluation-only pilot (`docs/decisions/README.md`) |
| `strategy/v2/` | proposed V2 strategy references, index and reconciliation against roadmap #83; not approved policy |
| `milestones/` | release horizons: the pdlc manifest catalog, capability vocabulary and activation runbook |
| `inbox/` | raw analyses, processed in place (`status: processed`) |
| `specs/` | `SPEC-NNNN-*.md` — the durable record of why the harness changed |
| `specs/active/` | the pdlc work queue; `plan`, `prompt`, `verify` and `merge` read here |
| `analysis/` | the instruments (data-pipeline defect/contract corpus, frozen prose corpus, controlled-language arm corpus), architecture analyses (`analysis/architecture/`: TypeScript migration rules/baseline, activation characterization, CLI contract inventory, engineering assessment, quality attributes/readiness, static-analysis lint tooling evaluation) and evidence analyses (`analysis/evidence/`: lifecycle inventory, domain context map) |
| `prompts/` | implementation prompts generated from `ready` specs |
| `evals/` | the `review-code`, `implement-from-prompt`, `write-implementation-prompt` and `pipeline-bookends` matrices, experiment records, `discriminating-cases.md`, `coverage.md`, `visual-corpus.md`, `provider-aborts.md` and V2 evidence pages including `architecture-*.md`, `implementation-contracts.md`, `implementation-receipts.md`, `spec-contracts.md`, `decision-*.md`, `bootstrap-*.md`, `cli-*.md`, `diagrams-assurance.md`, `contributor-onboarding.md`, `readme-information-architecture.md`, `evidence-lifecycle.md`, `evidence-store.md`, `evidence-context.md`, `typescript-migration-rules.md`, `activation-characterization.md`, `cli-contract-inventory.md`, `cli-commander-pilot.md`, `architecture-assessment.md`, `evidence-domain-map.md`, `activation-domain-decomposition.md`, `activation-adapter-migration.md`, `evidence-contract-extraction.md`, `assurance-domain-migration.md`, `evidence-adapter-migration.md`, `property-testing.md`, `diagrams-refresh.md`, `evidence-vertical-slice.md`, `targeted-mutation.md`, `test-integrity.md`, `evidence-context-decomposition.md`, `cli-evidence-migration.md`, `static-analysis-evaluation.md`, `preview-release-readiness.md`, `readiness-reconciliation.md` and the refreshed `controlled-language.md` |
| `../evals/` | the case corpus: `evals/<id>/cases.md` and `evals/<id>/fixtures/<n>/`, beside the skill roots and never staged |
| `cli.md` | local composable Peritia CLI contract (CLI0–CLI4, including project-local activation plan/apply/rollback, additive read-only `evidence status|list|show|explain|pending|context` queries and the bounded `capability list|show|doctor` plus read-only `evidence` Commander families in `src/cli` with one exact-pinned runtime dependency), entry-point inventory, paid/read-only and authority boundaries and migration map |
| `../CONTRIBUTING.md`, `../AGENTS.md`, `../SUPPORT.md`, `../CODE_OF_CONDUCT.md`, `../SECURITY.md` | public contributor onboarding and agent router, solo-maintainer support/conduct routes, and private vulnerability reporting |
| `../scripts/eval.mjs` | the one eval CLI: `list`, `check`, `run`, `compare`, `inspect` |
| `integrations/` | how each agent host is wired; `opencode.md` is this kit's canonical-vs-link map and `datacontract.md` records the measured companion |
| `../runs/` | pdlc run records, one per verified cycle |

`evals/coverage.md` is the inventory: cases per skill, how each is staged, and
what has actually been measured.

## Two backlogs

- `docs/backlog/` is what `/process-inbox` and `/groom` read and write in a
  consuming project. It does not exist here.
- `backlog/` at the repo root is the working queue used to build this repo
  (`config.yml`, `tasks/task-N …`). A task becomes a spec under `docs/specs/`,
  and the spec names its source task in `source_docs`.

## The pdlc cycle

The process policy is [`pipeline.md`](pipeline.md): mode, release tier, retry
budget and the `lint`/`selftest` gates. The `lint` gate runs
`validate-skills` followed by a self-contained `npm ci` and `npm run
boundaries`, which enforces the declarative architecture rules in
`.dependency-cruiser.mjs` (ADR-0008); `selftest` runs eval check, eval-harness/
lib/bootstrap tests and sensor parity (the pipeline `selftest` adds local
`check-evidence`) and requires the installed pinned dependencies for archive/
runtime-checkout tests plus Python for sensor parity. A spec enters the queue as
`specs/active/SPEC-NNNN-*.md` with `status: ready`, a `task:` binding and a
`files:` list, plus `milestone:` and `capabilities:` under the active release
horizon ([`milestones/README.md`](milestones/README.md)); `pdlc plan` sees only
that queue and schedules only the active horizon. After `verify` and `merge`,
the task closes and the run record lands in `runs/`. Specs already implemented
move to `specs/` as the durable record, untouched by the cycle.
`npm run docs:check` (`scripts/check-docs-assurance.mjs`) is the model-free
docs gate for relative links/anchors/images, the diagram registry, SVG
accessibility/security and Mermaid structure; external links are advisory and
never fetched.

## Where to start

1. [`README.md`](../README.md) — what Peritia provides, how to try it, the
   capability map, evidence and limitations.
2. [`capabilities.md`](capabilities.md) — the canonical value sheets for each
   core capability, with evidence links and limits.
3. [`guides/getting-started.md`](guides/getting-started.md) and
   [`product/service-blueprint.md`](product/service-blueprint.md) — focused
   onboarding and the proposed product/service-design baseline.
4. [`cli.md`](cli.md) — the local CLI contract and boundaries.
5. [`CONTRIBUTING.md`](../CONTRIBUTING.md) — clean-checkout path, contributor
   paths, actual model-free commands and PR expectations, with
   [`SUPPORT.md`](../SUPPORT.md), [`CODE_OF_CONDUCT.md`](../CODE_OF_CONDUCT.md)
   and [`SECURITY.md`](../SECURITY.md).
6. [`evals/coverage.md`](evals/coverage.md) — which cases exist and which have
   evidence.
7. [`evals/review-code-matrix.md`](evals/review-code-matrix.md),
   [`evals/implement-from-prompt-matrix.md`](evals/implement-from-prompt-matrix.md),
   [`evals/write-implementation-prompt-matrix.md`](evals/write-implementation-prompt-matrix.md)
   and [`evals/pipeline-bookends-matrix.md`](evals/pipeline-bookends-matrix.md)
   — the published matrices.
8. [`architecture.md`](architecture.md) — how this repository's code is
   organized and which dependency/purity rules apply (D2/D3 diagrams).
9. [`diagrams/README.md`](diagrams/README.md) — the diagram registry (D1 product
   model, D2/D3 architecture, D5 evidence lifecycle, retained blueprint) and
   accessible text ownership.
10. [`guides/evidence-lifecycle.md`](guides/evidence-lifecycle.md) — the
    project-local evidence store, read-only queries, pending obligations,
    bounded handover, portable export/inspection, deterministic assurance
    projection and documented CI publishing exemplar, review-ready projection
    and external-side consumer round-trip (temp-copy model-free round-trip;
    live Ordito/`#105` native integration unverified).
