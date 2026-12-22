# Evidence domain context map and ownership inventory

Status: model-free, read-only analysis for `SPEC-0197` (`V2.29.0`, issue #121
slice A, TASK-223), observed at subject commit `14c1cf4` on 2026-12-19.
Current `#119` status note (`SPEC-0225`, 2026-12-22): the deterministic
read-only review-ready projection (`src/capabilities/evidence/review-ready.ts`,
additive detailed-facts helper in `bundle.ts`, read-only
`scripts/lib/evidence-review-ready.mjs`/`scripts/evidence-review-ready.mjs`)
and temp-only external-side consumer template
(`docs/guides/examples/evidence-external-consumer.py`) are implemented over the
`SPEC-0224` assurance projection (`assurance-projection.ts`,
`scripts/evidence-assurance.mjs`) plus documented bounded CI publishing
exemplar (`docs/guides/examples/evidence-publishing.yml`) and the `SPEC-0223`
bounded portable bundle export/read-only inspection slice
(`src/capabilities/evidence/bundle.ts`, `src/adapters/evidence/bundle-io.ts`,
1.0.0 manifest schema); `#119` import/archive and live external/native
integration remain queued/unverified. Historical observations below
are preserved at their recorded base. It records the actual evidence, verification, assurance and supporting domain
contexts and marks proposed work explicitly. Companion evidence (exact commands,
results, counts, host and limits) is
[`docs/evals/evidence-domain-map.md`](../../evals/evidence-domain-map.md). This
page changes no code, script, test, config, dependency, schema, contract, CLI,
activation, evidence format, policy, authority, diagram, registry or history.

**Read this page as an analysis, not a policy or model decision.** The labels
**Intent**, **Verification**, **Evidence** and **Assurance** are analytical
headings requested by #121; they are not accepted glossary terms, module names
or a new domain model. The map invents no universal schema, policy engine,
authority layer, requirement/authorization model or mandate. Where the
repository uses a term differently from an analytical heading, the actual term
and owner are named.

## 1. Method, labels and limits

- **Observed from the current checkout** at base `14c1cf4` by reading tracked
  source, contracts, fixtures, tests, skills, ADRs, analysis and evidence pages,
  plus the model-free commands recorded in the companion evidence page. Every
  path, line reference, count and fixture count below was checked against the
  checkout at that commit.
- **Actual versus proposed:** *Actual* means a file, type/helper, consumer or
  test exists in the checkout at `14c1cf4`. *Proposed* means named in accepted
  planning/assessment material or a queued `status: ready` V2.29.0 spec but not
  present in the checkout. The V2.29.0 horizon lists the #121 slices as ready,
  not delivered (`docs/milestones/V2.29.0.md:11-18`, `docs/milestones/README.md:3`).
- **Labels used only for navigation:**

  | Analytical heading | What this map surveys | Actual repository status |
  | --- | --- | --- |
  | Intent | Spec/prompt/decision/glossary/domain vocabulary and deterministic projections that carry outcome, scope, obligations and confirmed terms | Actual: Markdown is authoritative plus `scripts/lib/{spec-contract,implementation-contract,decision-frontier,decision-integrity,domain-projection}.mjs`; no `intent` module or unified intent schema |
  | Verification | Producer observation, collector, run checks, review/implementation/spec projections and the deterministic checks that evaluate claims | Actual: spread across `review-collector.mjs`, `review-gate.mjs`, `implementation-receipt.mjs`, `tdd-signature.ts`, eval-lab runcheck/citation checks and profile/activation checks; no single `verification` module |
  | Evidence | Shared receipt vocabulary, adapter, project-local store, immutable publication and read-only discovery/query/context | Actual: `contracts/evidence/*`, `evidence-contract.mjs`, `evidence-adapter.mjs`, `src/capabilities/evidence/{store,context}.ts`, `evidence-store-io.mjs`, `evidence-context.mjs`; the store is opt-in and filesystem-authoritative (ADR-0010) |
  | Assurance | Review gate/enforced boundary, implementation closeout, read-only assurance queries and published-claim/docs/catalog/sensor checks | Actual: `review-gate.mjs`, `implementation-receipt.mjs`, `evidence-context.mjs`, `docs-assurance.mjs`, `capability-transparency.mjs`, `check-catalog.mjs`, `check-evidence.mjs`, `check-sensor-parity.mjs`; "assurance" is also a service category and evidence-page term, not a module boundary |
  | Supporting: capability profiles/composition | Profile v1, pure resolver/discovery/first-run model, activation pure model/effect adapter and project-local state ownership | Actual: `src/capabilities/profiles/*`, `scripts/lib/activation-io.mjs`, profile/activation/doctor/discovery CLIs; `.peritia/profile.json` tracked, `.peritia/activation/*` separate (ADR-0010) |
  | Supporting: exploration/evaluation | Portable experiment contract, eval runner/local run store, frozen cases/fixtures and eval evidence pages | Actual: `src/capabilities/exploration/experiment-contract.ts`, `scripts/eval.mjs`, `scripts/lib/evals/*`, `evals/*`; experiment contract is not wired into the runner/store |
  | Supporting: portable skills | `skills/*/` directories, self-contained skill helpers and optional read-only helper references | Actual: 18 `SKILL.md` files; `implement-from-prompt`/`review-code` reference optional repository helpers while preserving standalone/manual paths |

- **No new policy or authority.** This map records existing boundaries (ADR-0002,
  ADR-0003, ADR-0005, ADR-0006, ADR-0008, ADR-0009, ADR-0010) and does not
  propose requirement, authorization, trust-uplift or schema policy. No
  requirement/authorization model exists in this slice and none is invented
  here.
- **Limits:** no external consumer artifacts, production bundles, remote runs or
  consumer outcome reports were available; no Linux/Windows behavior, paid/model
  draw, network fetch or behavioural evaluation was run. The prior
  `schema-typing-inventory.md` is a baseline snapshot at `bdcd4d9`, not a current
  count; its stale counts are noted only where relevant. D4/D6/D8 diagrams are
  not published in this slice.

## 2. Actual-versus-proposed context map

### 2.1 Compact map

| Context | Actual owners / artifacts | Actual consumers | Authority and effect boundary | Proposed (not delivered) |
| --- | --- | --- | --- | --- |
| Intent | Markdown specs/prompts/decisions/glossary; `src/kernel/contracts/markdown.ts`; `scripts/lib/spec-contract.mjs`; `scripts/lib/implementation-contract.mjs`; `scripts/lib/decision-frontier.mjs`; `scripts/lib/decision-integrity.mjs`; `scripts/lib/domain-projection.mjs`; `scripts/lib/decision-contract.mjs`; `scripts/lib/correction-proposal.mjs`; `scripts/lib/decision-replay.mjs` | `scripts/spec-contract.mjs`, `scripts/implementation-contract.mjs`, `scripts/decision-frontier.mjs`, `scripts/domain-projection.mjs`, `scripts/adr-transaction.mjs`, `bin/peritia.mjs`, skills (`write-implementation-prompt`, `implement-from-prompt`, `groom-backlog`, `find-blind-spots`, `record-decision`) via docs/references | Pure projections/read-only CLIs; Markdown authoritative (ADR-0005:19); human authority for accepted decisions/glossary; no status flip or approval; `decision-replay` disabled unless caller enables it | Schema/type extraction proposals in `schema-typing-inventory.md` Part B; no V2.29.0 Intent typed module listed |
| Verification | `scripts/lib/review-collector.mjs`; `scripts/lib/review-gate.mjs`; `scripts/review-packet.mjs`; `scripts/check-review-gate.mjs`; `scripts/lib/implementation-receipt.mjs`; `src/capabilities/evidence/tdd-signature.ts`; `scripts/lib/evidence-adapter.mjs`; `scripts/lib/evals/runcheck.mjs`; `scripts/check-eval-run.mjs`; `scripts/lib/evals/evidence.mjs`; `scripts/check-evidence.mjs` | Review/collector/gate CLIs, `bin/peritia.mjs`, `review-code` and `implement-from-prompt` skill references, docs/evals citation gate, tests | Collector reads git/fs and runs caller-authorized descriptors with `shell:false`; gate is pure assessment; enforced boundary requires separate observed facts/caller authority/protected handover; receipt validation is advisory, not a gate | SPEC-0201/0202 propose typed `src/capabilities/evidence/{review-gate,implementation-receipt}.ts` and `src/adapters/evidence/*` behind wrappers; not present at `14c1cf4` |
| Evidence | `contracts/evidence/evidence.schema.json` (v1.0.0) + `contracts/evidence/bundle.schema.json` (v1.0.0) + `contracts/evidence/README.md` + fixtures; `scripts/lib/evidence-contract.mjs`; `scripts/lib/evidence-adapter.mjs`; `src/capabilities/evidence/store.ts`; `scripts/lib/evidence-store-io.mjs`; `src/capabilities/evidence/context.ts`; `scripts/lib/evidence-context.mjs`; `scripts/evidence-context.mjs`; `src/capabilities/evidence/bundle.ts`, `src/capabilities/evidence/review-ready.ts`, `src/adapters/evidence/bundle-io.ts`, `scripts/lib/evidence-bundle.mjs`, `scripts/evidence-bundle.mjs`, `scripts/lib/evidence-review-ready.mjs`, `scripts/evidence-review-ready.mjs`; `.peritia/evidence` layout | `check-eval-run`, `review-gate`, `review-collector`, `implementation-receipt`, `review-packet --store-publish`, `check-review-gate --stored-packet`, `peritia evidence status|list|show|explain|pending|context|export|inspect-bundle`, skill references, tests | Schema/structure + pure validators never authenticate; `trustedProducers` is compatibility configuration; persistence/copy/bundle never uplifts trust; store and copied bundles are same-user mutable, unencrypted, no PKI/sandbox; queries/inspect are read-only and never approval; explicit export writes only a new allowlisted output directory | SPEC-0200 proposes `src/capabilities/evidence/{contract,eligibility}.ts`; SPEC-0202 proposes `src/adapters/evidence/{git-observation,filesystem-io,store-io}.ts`; #119 export/read-only inspect implemented by SPEC-0223; deterministic assurance projection and documented CI publishing exemplar implemented by SPEC-0224; deterministic review-ready projection and temp-only external consumer template implemented by SPEC-0225; #119 import/archive/live external-native integration queued |
| Assurance | `scripts/lib/review-gate.mjs`; `scripts/lib/implementation-receipt.mjs`; `src/capabilities/evidence/context.ts` + `scripts/lib/evidence-context.mjs` ("assurance queries"); `scripts/lib/docs-assurance.mjs` + `scripts/check-docs-assurance.mjs`; `scripts/lib/capability-transparency.mjs` + `scripts/check-capability-transparency.mjs`; `scripts/lib/check-catalog.mjs` + `scripts/check-catalog.mjs`; `scripts/check-evidence.mjs` + `scripts/lib/evals/evidence.mjs`; `scripts/check-sensor-parity.mjs` | Reviewers, implementers, maintainers, docs/CI gates, skills, tests | Assessment gates return decisions/findings only; doc/citation/claim checks are read-only and advisory or gate-local; no merge/approval authority; query output is assessment data only (`query_only:true`) | SPEC-0201 groups review-gate/implementation-receipt under "assurance" for typed extraction; not delivered |
| Supporting: profiles/composition | `src/capabilities/profiles/{model,resolver,builtins,discovery,first-run,activation}.ts`; `scripts/lib/activation-io.mjs`; `scripts/{profile-init,capability-profile,capability-discovery,project-doctor,activation-apply,activation-rollback}.mjs`; `.peritia/profile.json`; `.peritia/activation/{backup,receipt,journal}.json`; `store.ts` path classification imports | `bin/peritia.mjs` (`init`, `doctor`, `capability`, `activation`), scripts, tests; `evidence-store-io.mjs` and `review-collector.mjs` import store path classification | Pure TypeScript model/resolver/discovery/first-run/activation; `activation-io.mjs` owns effects; explicit plan digest + `--yes` for activation; tracked config vs ignored operational paths; activation stays separate from evidence store | SPEC-0198/0199 propose `src/capabilities/profiles/activation/*` and `src/adapters/activation/*` behind the barrel; not delivered |
| Supporting: exploration/evaluation | `src/capabilities/exploration/experiment-contract.ts` + `scripts/experiment-contract.mjs`; `scripts/eval.mjs`; `scripts/lib/evals/*`; `evals/*`; local `~/.local/share/opencode/evals/runs/*`; `scripts/lib/evidence-adapter.mjs`; `scripts/check-evidence.mjs` | Experiment-contract CLI, eval CLI/local runs, `check-eval-run`, `check-evidence`, docs/evals coverage/matrices, `evals` tests | Experiment verifier is pure/structural only (`scientific_validity:"not_assessed"`); eval runner writes local eval store only on explicit run/compare/paid paths; local run artifacts untrusted until checked; `evidence-adapter.mjs` reads a default wall-clock timestamp at line 44; no store migration | #119 export/read-only inspection implemented by SPEC-0223; deterministic assurance projection/CI publishing exemplar implemented by SPEC-0224; review-ready projection/temp-only external consumer template implemented by SPEC-0225; #119 import/archive/live external-native integration queued; experiment/evidence schema evolution owned by `#106`/proposals, not implemented |
| Supporting: pdlc run records (external process provenance) | `runs/README.md`; 71 top-level `runs/*.json` (70 `schema_version: 1`/executor `pdlc`; 1 legacy cycle file without those fields); 170 `runs/metrics/*.json` (`schema_version: 1`) | External pdlc harness/audit process owns these records; no repository eval/evidence script consumes them; `audit-eval-economics.mjs:5,18` excludes pdlc `runs/metrics`; `eval.mjs:183-193` names tracked `runs` only as a host-root leak-control exclusion | Recorded external process provenance, not an eval-lab manifest/store and not `.peritia/evidence`; no repository validator/schema; historical records not rewritten | None (external pdlc runs/metrics; not migrated) |
| Supporting: portable skills | `skills/*/SKILL.md` (18); skill-local `skills/*/scripts/*`; `skills/implement-from-prompt/{SKILL.md,references/implementation-receipt.md}`; `skills/review-code/{SKILL.md,references/evidence-packet.md}`; `skills/bootstrap-project-harness/scripts/*` | Host-loaded skills; optional repository helpers (`review-packet`, `check-review-gate`, `implementation-contract`, `implementation-receipt`, `evidence-context`, `spec-contract`, `decision-frontier`) when present | Skills are self-contained; repository helpers optional; manual/standalone fallback preserved; reverse repo→skill import (`implementation-receipt.mjs` → `bootstrap-operational.mjs`) is recorded architecture debt; skill guidance adds no authority or duplicate query model | No new skill is proposed by this slice; `#70` native host adapters remain queued |

### 2.2 Intent context — actual owners

There is no unified `intent` module. The actual intent-carrying surfaces are
authored Markdown and pure projections over it:

- **Authoritative authored sources:** specs under `docs/specs/`, prompts under
  `docs/prompts/` (68 tracked `*.prompt.md` at `14c1cf4`), accepted decisions
  under `docs/decisions/` and accepted terms in `docs/glossary.md`. ADR-0005
  keeps Markdown/frontmatter authoritative and contracts deterministic
  projections (`docs/decisions/ADR-0005-spec-contracts-are-provenance-bound-projections.md:19`).
- **Spec/implementation projections:** `scripts/lib/spec-contract.mjs` exports
  `projectSpecContract`, `evaluateSpecReadiness`, renderers and version/producer
  constants (`SPEC_CONTRACT_SCHEMA_VERSION`/`READINESS_SCHEMA_VERSION` `1.0.0`,
  lines 12–18; projection 362; readiness 419). `scripts/lib/implementation-contract.mjs`
  exports `projectImplementationContract`, `validateImplementationPrompt`,
  `stampContractSha` (lines 10–23, 179, 341–343) and reuses
  `projectSpecContract` plus the kernel Markdown parser (lines 6–8). Both are
  pure and read-only; `bin/peritia.mjs` forwards `spec contract`/`implementation`
  operations unchanged (for example `bin/peritia.mjs:157-158,220`).
- **Decision/domain/glossary families:** `scripts/lib/decision-integrity.mjs`
  owns accepted `DecisionRecord`, glossary and ADR model/dry-run planning
  (`SCHEMA_VERSION`/`PRODUCER` lines 11–12; validation/ADR planning at 61, 124,
  206, 304) with `scripts/adr-transaction.mjs:16` as the explicit apply helper.
  `scripts/lib/decision-frontier.mjs` validates/projects the narrow persisted
  frontier and bridges unresolved questions into spec readiness
  (`SCHEMA_VERSION`/`PRODUCER` 13–14; `validateDecisionFrontier` 128;
  `applyFrontierToReadiness` 279). `scripts/lib/domain-projection.mjs` projects
  only human-confirmed terms/invariants/examples/bounded contexts (12–14, 31,
  128). `scripts/lib/decision-contract.mjs` and
  `scripts/lib/correction-proposal.mjs` are bounded semantic-decision/correction
  contracts (`CONTRACT_VERSION` 1.0.0 at 21 and 23); `scripts/lib/decision-replay.mjs`
  is the offline replay adapter disabled by default (`REPLAY_ENABLED = false`,
  line 21).
- **Consumers:** `scripts/spec-contract.mjs`, `scripts/implementation-contract.mjs`,
  `scripts/decision-frontier.mjs`, `scripts/domain-projection.mjs`,
  `scripts/check-decision-corpus.mjs`, `scripts/check-decision-replay.mjs`,
  `scripts/check-correction-corpus.mjs`, `scripts/adr-transaction.mjs`, and
  `bin/peritia.mjs`; skills `groom-backlog`, `find-blind-spots`,
  `write-implementation-prompt`, `implement-from-prompt`, `record-decision`
  consume contracts/readiness through docs and optional helpers
  (`docs/capabilities.md:55,123,150-152`). No source file imports an
  `intent`-named module.
- **Proposed:** `docs/analysis/architecture/schema-typing-inventory.md` Part B
  (lines 888–1004) proposes future strict-TS/schema ownership for spec, decision,
  domain and implementation families; those are candidates only. `SPEC-0200`
  freezes the *evidence* contract, not an Intent module. No V2.29.0 listed spec
  adds an Intent domain schema or policy.

### 2.3 Verification context — actual owners

Verification work is split between observation/producers, pure validators/gates
and read-only checks; the actual modules remain the owners:

- **Collector and review artifacts/gate:** `scripts/lib/review-collector.mjs`
  reads git/fs, spec frontmatter and caller-authorized descriptors, produces a
  `ReviewPacket` and embedded canonical receipts (`COLLECTOR_VERSION`/`PRODUCER`
  and bounds lines 21–26; `collectReviewPacket` 835). `scripts/lib/review-gate.mjs`
  owns `validatePacket`, `validateFindings`, `validateVerdict`,
  `evaluateReviewGate` and `evaluateEnforcedReviewBoundary` (`SCHEMA_VERSION`
  and enums lines 18–21; validators 79/188/259; pure assessment 294; enforced
  boundary 931). The CLI/entry points are `scripts/review-packet.mjs`,
  `scripts/check-review-gate.mjs` and `bin/peritia.mjs` (`review packet`/`review
  gate`; `bin/peritia.mjs:22-23,63-65,580`). `contracts/review/README.md` is the
  prose contract (v1 artifact fields at 24–63; gate behavior at 69–163) with 13
  frozen fixtures and a 13-case E3 corpus (22 files under `contracts/review/e3/`).
- **Run-check/adapter and eval-run verification:** `scripts/lib/evidence-adapter.mjs`
  declares producer `runcheck@1.0.0`, `TRUSTED_PRODUCERS`, `SCHEMA_VERSION`
  `1.0.0`, `RUNCHECK_POLICY_DIGEST` (lines 11–23) and `receiptForRunCheck`
  (lines 39–97); it binds `checkRun` output into an `EvidenceReceipt`. Its
  default `createdAt = new Date().toISOString()` (line 44) reads the wall clock
  when the caller omits the timestamp, and `scripts/check-eval-run.mjs:140-145`
  calls it without `createdAt`. `scripts/check-eval-run.mjs` imports
  `checkRun`/adapter/evidence contract (`lines 11-13`) and validates the receipt
  in memory (`lines 140-160`). `scripts/check-evidence.mjs` and
  `scripts/lib/evals/evidence.mjs` verify published run citations against the local
  eval store; they do not use `EvidenceReceipt` (the export gate is separate).
- **Implementation closeout and chronology:** `scripts/lib/implementation-receipt.mjs`
  validates an `ImplementationReceipt` against caller context, binding spec/prompt/
  contract/subject/read-dependency digests, AC/OB dispositions and evidence through
  `validateReceipt`/`evaluateGate` (`SCHEMA_VERSION`/`PRODUCER` lines 19–20;
  statuses 27–29; `projectImplementationReceipt` 707; alias/render 1130–1132).
  It imports `evaluateTestRun` (defined in
  `skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs:239`)
  at `implementation-receipt.mjs:14` — the recorded reverse-skill debt — and
  `tdd-signature.ts` via the thin wrapper. `src/capabilities/evidence/tdd-signature.ts`
  is a pure transcript reader (`SIGNATURE_VERSION` 53; `classifyPath` 62;
  `parseEvents` 76; `signature` 167); it is evidence only, never a pass condition.
- **Portable experiment verification:** `src/capabilities/exploration/experiment-contract.ts`
  validates caller-supplied experiment contracts (`SCHEMA_VERSION`/`PRODUCER` 12–13;
  modes/outcomes/statuses 14–21; `validateExperimentContract` 201;
  `renderExperimentContract` 959) and `scripts/experiment-contract.mjs` exposes a
  read-only CLI. It executes no commands, writes nothing and reports
  `scientific_validity: "not_assessed"` in its result (type at lines 45–62).
- **Provenance/trust verification:** `scripts/lib/evidence-contract.mjs` supplies
  `validateReceiptStructure`, `validateReceipt`, `evaluateGate`,
  `regradeEligibility`, `createReceiptHandover`, `classifyProducerProvenance` and
  `classifyReceiptProvenance` (lines 62, 196, 241, 374, 487, 522, 531), plus
  `PROVENANCE_LEVELS`/`PROTECTED_HANDOVER_PROVENANCE` (15–24). Structural validity
  is explicitly separated from caller trust and context (`contracts/evidence/README.md:95-137`).

### 2.4 Evidence context — actual owners

- **Shared vocabulary and formal schema:** `contracts/evidence/evidence.schema.json`
  is the only published JSON Schema in the repository at `14c1cf4` (JSON Schema
  2020-12, `$id` `https://peritia.dev/contracts/evidence/1.0.0/evidence.schema.json`,
  `$defs` for `Digest`,
  `Observation`, `PredicateResult`, `ExecutionIdentity`, `GradingIdentity`,
  `EvidenceReceipt`). `contracts/evidence/README.md` owns the accessible
  lifecycle explanation (D5 at lines 11–75), shape/identity (77–93), structural
  vs contextual validation (95–137), trust/regrade limits (139–178), store
  actual/planned status (180–289) and migration route (321–330).
  `contracts/evidence/fixtures/` contains 9 JSON files (8 receipt vectors plus
  `schema-parity.json` with 16 differential cases, 17 golden vectors and 2 regrade
  cases, verified from the file).
- **Pure contract owner:** `scripts/lib/evidence-contract.mjs`
  (`SCHEMA_VERSION` 1.0.0 at 8; `OUTCOMES`/`EVIDENCE_BASES` 9–10; provenance
  15–24; structural validator 62; contextual validator 196; gate 241; regrade
  374; protected handover 487–509; provenance classification 522–531). It is
  effect-free, dependency-free and import-free (zero imports; no `node:crypto`
  or effect APIs; comment lines 4–6).
- **Producer adapter:** `scripts/lib/evidence-adapter.mjs` maps only the
  deterministic run-check producer (`runcheck@1.0.0`) to an `EvidenceReceipt`
  (`receiptForRunCheck` lines 39–97; helpers lines 15–37). It is pure
  computation except for its default wall-clock read:
  `createdAt = new Date().toISOString()` at line 44 when the caller omits the
  timestamp, and `scripts/check-eval-run.mjs:140-145` omits it.
  `contracts/evidence/README.md:310-319` records this as the first bound
  producer/consumer pair.
- **Project-local store:** `src/capabilities/evidence/store.ts` is the pure
  strict-TS layout/classification/root/path contract (`STORE_CONTRACT_VERSION`
  and layout constants 12–32; lifecycle classes 34–42; path validation 89;
  project path classification 201; root resolution 631; subject observation
  classification 770; digest/publication decisions 821–1100; bounded read/list
  1118–1174; lineage/manifest/reference parsing 1317–1685; lifecycle/cleanup/
  migration/gitignore plans 1740–2108). `scripts/lib/evidence-store-io.mjs` is the
  thin effect adapter (`observeProjectRoot` 395; `putRecord` 1354; `getRecord`
  1432; `resolveRecord` 1446; `listRecords` 1481; `listRuns` 1574;
  `listOrphans` 1766; cleanup plans/apply 1842/1913; migration 2091/2229;
  gitignore 2408/2507; `publishReviewPacket` 2693; `loadStoredReviewPacket`
  2872). It imports `validateReceiptStructure`, `digestOf`, `validatePacket` and
  pure store helpers (lines 20–54). The filesystem is authoritative; there is no
  DB, CAS, index, daemon or network service (`docs/decisions/ADR-0010-project-local-evidence-store.md:67-89`).
- **Read-only discovery/query/context:** `src/capabilities/evidence/context.ts`
  is the pure, import-free projection/rendering module (`CONTEXT_CONTRACT_VERSION`
  1.0.0 at 13; `SUPPORTED_EVIDENCE_SCHEMA_VERSION` 1.0.0 at 14; budgets 15–18;
  untrusted-text sanitizers 313–341; projections `projectStatus` 2298,
  `projectList` 2331, `projectShow` 2350, `projectExplain` 2562,
  `projectPending` 2629, `buildBoundedContext` 3136; renderer/exit 3294/3526).
  `scripts/lib/evidence-context.mjs` is the read-only composition adapter
  (`queryEvidence` 850; `renderEvidenceQuery` 867; imports lines 11–35) and
  `scripts/evidence-context.mjs` is the thin CLI exposed as additive
  `peritia evidence status|list|show|explain|pending|context`
  (`bin/peritia.mjs:26,67-72`). It reuses store adapter reads and evidence/review
  validation; it never writes, initializes, executes checks or calls a model
  (`docs/analysis/evidence/discovery-and-handover.md:12-58,230-259`).
- **Actual stored/operational paths:** `.peritia/evidence/runs/<run-id>/manifest.json`,
  `artifacts/`, `receipts/`; `.peritia/reports/`, `.peritia/state/`, `.peritia/cache/`
  are distinct managed operational roots (`store.ts:16-27`; ADR-0010:41-65). At
  `14c1cf4` `.peritia/profile.json` is tracked and `.peritia/activation/*` is a
  separate operational context; no `.peritia/evidence` exists in the checkout
  until an explicit `--store-publish` or other authorized write
  (`docs/analysis/evidence/lifecycle-inventory.md:73-91`).

### 2.5 Assurance context — actual owners

"Assurance" is not one module. It names several existing read-only/assessment
surfaces and one service category:

- **Review/closeout assurance:** `review-gate.mjs` assessment and enforced
  boundary, `implementation-receipt.mjs`, and the read-only evidence query layer
  (`evidence-context.mjs`/`context.ts`) form the assurance-facing consumers of
  evidence. The query layer is described as "read-only evidence discovery,
  assurance queries and bounded handover context" (`docs/evals/evidence-context.md:1-13`;
  `docs/analysis/evidence/discovery-and-handover.md:1-10`) and always reports
  `query_only: true`/`authorization` data-only, never an enforced allow
  (`QueryResult` fields at `src/capabilities/evidence/context.ts:224-232`;
  `baseResult` sets them at lines 2125–2134; `EXCLUDED_BY_DEFAULT` at 21–26;
  `discovery-and-handover.md:251-259`).
- **Docs/claims/catalog assurance:**
  - `scripts/lib/docs-assurance.mjs` owns canonical-doc link/anchor/diagram/
    registry/availability checks (`SCOPED_DOCS` at 19–26 = 6 docs; historical
    exemptions at 28–32; required diagram IDs `D1,D2,D3,D5,BP` at 48;
    `checkDocsAssurance` 1102) with read-only CLI `scripts/check-docs-assurance.mjs`.
  - `scripts/lib/capability-transparency.mjs` owns capability claim/skills-index/
    CLI/host/link checks (`REQUIRED_CLAIM_FIELDS` 18; availability values 29;
    evidence maturity values 31; `checkTransparency` 636; `checkRelativeLinks`
    212) with CLI `scripts/check-capability-transparency.mjs`.
  - `scripts/lib/check-catalog.mjs` is the pure check catalog data/rules
    (`PROFILES` 14; `TOOL_PREREQUISITES` 39; `CHECKS` 60; `REQUIRED_CHECKS` 445;
    `INTENTIONAL_DIFFERENCES` 477; `validateCatalog` 834) consumed by
    `scripts/check-catalog.mjs`.
  - `scripts/check-evidence.mjs` + `scripts/lib/evals/evidence.mjs` check cited
    run directories in `docs/evals/coverage.md`, `discriminating-cases.md` and
    `docs/evals/*-matrix.md` (scope comments at `check-evidence.mjs:1-16`,
    `evals/evidence.mjs:1-11`).
  - `scripts/check-sensor-parity.mjs` checks JS/Python docs-check sensor parity
    (`scripts/check-sensor-parity.mjs:1-12`).
  - `docs/product/service-blueprint.md:48` names the **Assure** service category
    and `docs/capabilities.md:56,203-273` records its claims; these are
    presentation/doc claims, not runtime authority.
- **Assurance limits:** docs/claims checks are read-only; they report findings
  under their own exit contracts; gate assessments never merge/approve; no
  trust uplift. The docs assurance scope covers six canonical docs
  (`docs-assurance.mjs:19-26`); `HISTORICAL_EXEMPT` lists `docs/specs/**`,
  `runs/**`, `docs/evals/**` (`docs-assurance.mjs:28-32`). `docs/analysis/**`
  is outside `SCOPED_DOCS` (not in the exemption list), so analysis and new
  evidence pages are not automatically link-checked by that gate.
- **Proposed:** SPEC-0201 names the review-gate/implementation-receipt typed
  extraction as "assurance/review-gate and implementation-receipt pure typed
  predicates"; SPEC-0205 proposes an end-to-end journey/cost evidence slice.
  Both are `status: ready`, not implemented.

### 2.6 Supporting capability profiles, exploration/evaluation and portable skills

- **Capability profiles and composition (`src/capabilities/profiles/*`).**
  `model.ts` owns Capability profile v1 (`PROFILE_VERSION = 1`, `PROFILE_PATH =
  ".peritia/profile.json"` lines 13–14; supported hosts 16–39; `parseProfile`
  307). `resolver.ts` owns pure resolution/planning (`canonicalJson` 167;
  `resolveCapabilityProfile` 312; `applyCapabilityPlan` 946), `builtins.ts`
  the profile fragments, `discovery.ts` read-only discovery
  (`discoverCapabilities` 434; views 413/421/426), `first-run.ts` init/doctor
  projections (`buildFirstRunProfile` 168; `projectDoctor` 474) and
  `activation.ts` the pure apply/rollback model plus v1 artifact kinds
  (`ACTIVATION_SCHEMA_VERSION`/kinds/paths 36–43; 3,561 lines). The effect
  adapter is `scripts/lib/activation-io.mjs` (3,874 lines; explicit filesystem/
  symlink/lock/journal/recovery effects). `store.ts` classifies `.peritia/profile.json`
  as tracked config and `.peritia/activation` as the separate activation area
  (`docs/decisions/ADR-0010-project-local-evidence-store.md:43-58`); `review-collector.mjs:19`
  imports `classifySubjectObservationPath` so managed operational paths do not
  self-invalidate review observation. Consumers are `bin/peritia.mjs`
  (`init`, `doctor`, `capability`, `activation plan|apply|rollback`),
  `scripts/{profile-init,project-doctor,capability-profile,capability-discovery,
  activation-apply,activation-rollback}.mjs`, tests and docs. Proposed:
  SPEC-0198 decomposes activation pure modules under
  `src/capabilities/profiles/activation/`; SPEC-0199 moves activation effects to
  `src/adapters/activation/`; both are `status: ready` and absent from the tree.
- **Exploration/evaluation.** `src/capabilities/exploration/experiment-contract.ts`
  (987 lines) is a pure structural verifier and `scripts/experiment-contract.mjs`
  its read-only CLI; it is not wired into `bin/peritia.mjs`, the eval runner or
  the evidence store (`docs/analysis/exploration/experiment-contract.md:1-40`).
  The eval lab (`scripts/eval.mjs`, `scripts/lib/evals/*`, `evals/*`) owns local
  run artifacts under `~/.local/share/opencode/evals/runs/<run-id>/`; its local
  `manifest.json`/results have no `schema_version` (prior inventory A11; current
  `scripts/lib/evals/*` imports at `scripts/eval.mjs:24-41`). The only bridge
  into the evidence vocabulary is `scripts/lib/evidence-adapter.mjs` ↔
  `check-eval-run.mjs`; the experiment contract remains separate.
  `docs/analysis/architecture/engineering-assessment.md:168,171` records public
  surface/consumer and test baseline context, not policy.
- **Pdlc run records (separate external provenance).** `runs/README.md:1-9`
  states that `runs/` holds one pdlc run record per verified cycle written by
  `pdlc audit`, while behavioural eval artefacts live under
  `~/.local/share/opencode/evals/runs/` and are cited by `docs/evals/`. At
  `14c1cf4` there are 71 top-level `runs/*.json` (70 carry `schema_version: 1`
  and `executor.name: "pdlc"`; one legacy `2026-11-28T12-42-56-858Z-cycle.json`
  has only `cycle`/`ts`/`tasks`/`patterns`/`learn`) plus 170
  `runs/metrics/*.json` (all `schema_version: 1`). They are not eval-lab
  manifests, are not read by `eval.mjs`/`check-eval-run.mjs`/`check-evidence.mjs`
  as evidence, and have no repository validator; `scripts/audit-eval-economics.mjs:5,18`
  explicitly excludes pdlc `runs/metrics`, and `scripts/eval.mjs:183-193` names
  tracked `runs` only as a host-root leak-control exclusion. They are historical
  external process provenance and are not migrated into `.peritia/evidence`.
- **Portable skills (`skills/*`).** There are 18 tracked `skills/*/SKILL.md`
  directories. `skills/implement-from-prompt/SKILL.md:55-62` treats
  `scripts/implementation-contract.mjs` and `scripts/implementation-receipt.mjs`
  as optional advisory helpers and keeps Markdown/REASONS authoritative;
  `skills/implement-from-prompt/references/implementation-receipt.md:34-42,69-83`
  gives manual closeout and optional `evidence-context` query guidance.
  `skills/review-code/SKILL.md:26-33,192-205` and
  `skills/review-code/references/evidence-packet.md:7-26,65-79` require packet/
  gate checks when available, preserve standalone/manual review, require
  independent reviewer re-observation and forbid per-skill directory walking or
  a duplicate query model. `skills/bootstrap-project-harness/scripts/*` owns the
  bootstrap observation/plan/readiness/apply/operational artifacts; the single
  reverse import into it is a recorded debt edge (`.dependency-cruiser.mjs:15-20,127-136`;
  `docs/architecture.md:244-250` and fitness table 357). Skill directories do not
  import repository paths; repository helpers remain optional
  (`docs/architecture.md:264-278`).

## 3. Contract and schema ownership inventory

| Family / concept | Actual canonical source and runtime owner | Version and schema/type status | Fixtures / evidence | Actual consumers |
| --- | --- | --- | --- | --- |
| `EvidenceReceipt` vocabulary | `contracts/evidence/evidence.schema.json`; `contracts/evidence/README.md`; pure `scripts/lib/evidence-contract.mjs` (547 lines; exports above) | JSON Schema 2020-12 v1.0.0 is the **only** published JSON Schema; runtime `SCHEMA_VERSION "1.0.0"` (`evidence-contract.mjs:8`); no TS input types; structural/semantic/context/policy layers separated | 9 JSON fixtures under `contracts/evidence/fixtures/` (8 receipt vectors + `schema-parity.json`: 16 cases, 17 golden vectors, 2 regrade cases); `evidence-contract.test.mjs` 13 tests; docs `docs/evals/evidence-{lineage,enforcement}.md`, `docs/analysis/evidence/relevance-lineage.md` | `evidence-adapter.mjs`, `review-gate.mjs`, `review-collector.mjs`, `implementation-receipt.mjs`, `evidence-store-io.mjs`, `evidence-context.mjs`, `check-eval-run.mjs`, `check-review-gate.mjs` (via `createReceiptHandover`), tests; contract prose D5 |
| Run-check producer adapter | `scripts/lib/evidence-adapter.mjs` (`PRODUCER runcheck@1.0.0`, `TRUSTED_PRODUCERS`, `RUNCHECK_POLICY_DIGEST` lines 11–23; `receiptForRunCheck` lines 39–97) | `SCHEMA_VERSION "1.0.0"` (line 13); pure computation except default wall-clock read `new Date().toISOString()` at line 44 when caller omits `createdAt`; `check-eval-run.mjs:140-145` omits it; caller may supply explicit timestamp; no fs/network/model | `evidence-adapter.test.mjs` 3 tests; `docs/analysis/evidence/lifecycle-inventory.md:61` | `scripts/check-eval-run.mjs:12-13,140-152` |
| Review artifacts and gate | `contracts/review/README.md`; pure `scripts/lib/review-gate.mjs`; read-only collector `scripts/lib/review-collector.mjs`; CLIs `scripts/review-packet.mjs`, `scripts/check-review-gate.mjs`, `scripts/run-review-enforcement-e3.mjs` | Prose contract v1.0.0; `SCHEMA_VERSION "1.0.0"` (`review-gate.mjs:18`); collector `COLLECTOR_VERSION "1.0.0"` (line 21); no JSON Schema, no TS types; packet/decisions validated in JS | `contracts/review/fixtures/` 13 frozen JSON fixtures; `contracts/review/e3/` 22 files / 13 cases; `review-gate.test.mjs` 15; `review-collector.test.mjs` 22; `review-integration.test.mjs` 9; `review-enforcement-e3.test.mjs` 8; analysis `collector-boundary.md`, `enforcement-boundary.md` | `check-review-gate`, `review-packet`, `run-review-enforcement-e3`, `bin/peritia.mjs` (`review packet/gate`), `evidence-store-io.mjs` (`validatePacket`/`digestOf`/`publishReviewPacket`/`loadStoredReviewPacket`), `evidence-context.mjs`, review-code docs, tests |
| Project-local evidence store contract | `src/capabilities/evidence/store.ts` (2,269 lines; pure, zero imports); `scripts/lib/evidence-store-io.mjs` (3,056 lines; effect adapter) | `STORE_CONTRACT_VERSION`/`STORE_LAYOUT_VERSION "1.0.0"` (`store.ts:12-14`); no duplicate receipt schema; layout constants/lifecycle classes at 16–45; ADR-0010 canonical policy | `evidence-store.test.mjs` 24; `evidence-store-io.test.mjs` 19; `docs/evals/evidence-store.md`; `docs/analysis/evidence/lifecycle-inventory.md:184-237` | `review-packet.mjs --store-publish`; `check-review-gate.mjs --stored-packet`; `evidence-context.mjs`; `review-collector.mjs` (subject path classification); tests |
| Read-only evidence queries/context | `src/capabilities/evidence/context.ts` (3,528 lines; import-free); `scripts/lib/evidence-context.mjs` (870 lines); `scripts/evidence-context.mjs`; `bin/peritia.mjs` evidence verbs | `CONTEXT_CONTRACT_VERSION`/`SUPPORTED_EVIDENCE_SCHEMA_VERSION "1.0.0"` (`context.ts:13-14`); strict TS; reuses evidence/review/store validators; no new store schema | `evidence-context.test.mjs` 20; `docs/analysis/evidence/discovery-and-handover.md`; `docs/evals/evidence-context.md` | `bin/peritia.mjs` evidence `status/list/show/explain/pending/context`; skill references (optional); tests |
| Implementation contract and receipt | `scripts/lib/implementation-contract.mjs` (369 lines); `scripts/lib/implementation-receipt.mjs` (1,156 lines); CLIs `scripts/implementation-contract.mjs`, `scripts/implementation-receipt.mjs` | Contract `SCHEMA_VERSION`/`PRODUCER` `1.0.0` (10–11); receipt `SCHEMA_VERSION`/`PRODUCER` `1.0.0` (19–20); no JSON Schema/TS; receipt reuses evidence contract/gate, kernel parser, skill-local `evaluateTestRun`, `tdd-signature` | `scripts/lib/fixtures/implementation-contracts.json` 17 cases; `implementation-receipts.json` 56 cases; tests 7/9; `docs/evals/{implementation-contracts,implementation-receipts}.md` | `bin/peritia.mjs:220`, `implement-from-prompt` skill docs/references, `docs/capabilities.md:150-152`, tests; advisory only, never a gate |
| SpecContract/readiness and decision/domain families | `scripts/lib/spec-contract.mjs` (553); `implementation-contract.mjs` (reuses spec); `decision-contract.mjs` (607); `decision-frontier.mjs` (330); `decision-integrity.mjs` (379); `domain-projection.mjs` (249); `correction-proposal.mjs` (532); `decision-replay.mjs` (223); CLIs under `scripts/*.mjs` | Spec contract/readiness `1.0.0` (12–15); frontier/integrity/domain `SCHEMA_VERSION "1.0.0"` (frontier 13; integrity 11; domain 12); decision/correction `CONTRACT_VERSION "1.0.0"` with `contractVersion` camelCase fields; replay disabled by default; no JSON Schema/TS; Markdown authoritative | `scripts/lib/fixtures/spec-contracts.json` 11; `decision-frontiers.json` 25/4/6; `decision-integrity.json` 20/9/7; `domain-projections.json` 11/17/5; `experiment-contract.json` 13; tests 14/19/5/8/5/19/19; frozen corpora under `docs/analysis/{semantic-decisions,correction-learning}/` | `bin/peritia.mjs` (`spec contract/frontier/project`, `implementation`, decision/domain scripts), `scripts/spec-check.mjs` (separate spec contract checks via eval-lab `speccheck`), skills `groom-backlog`/`find-blind-spots`/`record-decision`/`write-implementation-prompt`/`implement-from-prompt`, tests |
| Portable experiment contract | `src/capabilities/exploration/experiment-contract.ts` (987 lines; strict TS, pure) + `scripts/experiment-contract.mjs` | `SCHEMA_VERSION`/`PRODUCER` `1.0.0` (12–13); `contract_version "1.0.0"` (242); exported TS result types (23–62); no formal input JSON Schema | 13 cases (`scripts/lib/fixtures/experiment-contract.json`); `experiment-contract.test.mjs` 11; `docs/analysis/exploration/experiment-contract.md`; `docs/evals/experiment-contract.md` | `scripts/experiment-contract.mjs` only; not wired into runner/store/`bin/peritia.mjs` |
| Capability profile/activation artifacts | `src/capabilities/profiles/{model,resolver,builtins,discovery,first-run,activation}.ts`; `scripts/lib/activation-io.mjs`; profile/activation CLIs | Profile `version: 1` (`model.ts:13,94`); activation backup/receipt/journal/lock carry `kind` + `version: "1.0.0"` (not `schema_version`; types `activation.ts:119-127,175-192,217-230,2599-2609`; constants 36–43,2596–2597); strict TS pure model plus untyped effect adapter; no formal JSON Schema | Tests `profile-resolver.test.mjs`, `capability-discovery.test.mjs`, `first-run.test.mjs`, `activation.test.mjs` 48, `activation-characterization.test.mjs` 8, `cli.test.mjs` 32; docs `docs/analysis/profiles/*`, `docs/evals/activation-*.md`; ADR-0010:41-65 | `bin/peritia.mjs` (`init`, `doctor`, `capability`, `activation`), profile/activation/doctor/discovery scripts, `store.ts` path classification, `review-collector.mjs` subject exclusion |
| Eval lab and local eval run store | `scripts/eval.mjs`; `scripts/lib/evals/*`; `evals/*`; local host store `~/.local/share/opencode/evals/runs` outside tracked files | No `schema_version` on local eval manifests/results; runcheck/citation rules are JS; frozen harness per policy/SPEC-0081; per-case detector version (`cf2e2e319d975a5b` in current `check-evidence` output) | 137 declared cases (135 runnable, 2 manual, 135 staged fixtures); 26 eval-lab test files; docs/evals coverage/matrices | `eval.mjs`, `check-eval-run.mjs`, `check-evidence.mjs`, `evidence-adapter.mjs` (run verdict bridge), `audit-eval-economics.mjs`, `bin/peritia.mjs` eval/evidence legacy commands |
| Pdlc run records and metrics (tracked external provenance) | `runs/README.md`; 71 top-level `runs/*.json`; 170 `runs/metrics/*.json` | External pdlc `schema_version: 1` records (70/71 top-level with `executor.name: "pdlc"`; metrics all `schema_version: 1`; one legacy cycle file without those fields); no repository validator or schema; not eval-lab manifests/results | 71 top-level JSON + 170 metrics + README at `14c1cf4`; `docs/analysis/architecture/schema-typing-inventory.md:715-717` records prior pdlc sidecar ownership (historical counts); `docs/evals/evaluation-economics.md:5-6` notes `runs/metrics` records pdlc stages | External pdlc harness/audit; no repository eval/evidence script consumes them (`audit-eval-economics.mjs:5,18` excludes pdlc `runs/metrics`; `eval.mjs:183-193` lists `runs` only as host-root exclusion) |
| Assurance/claims checks | `scripts/lib/{docs-assurance,capability-transparency,check-catalog}.mjs`; `scripts/lib/evals/evidence.mjs`; `scripts/{check-docs-assurance,check-capability-transparency,check-catalog,check-evidence,check-sensor-parity}.mjs` | No `schema_version` for these checks; pure rule modules/tests plus read-only CLIs; catalog `15` checks/`4` profiles/`7` intentional differences observed | Tests `docs-assurance` 14, `capability-transparency` 11, `check-catalog` 11; evidence pages `docs/evals/{diagrams-assurance,capability-transparency,check-catalog,evidence-*.md}` | Package/CI/pre-commit gates and maintainers; docs-assurance scope 6 canonical docs; catalog/sensor/evidence exit contracts |

**Contract ownership facts.** (1) Only EvidenceReceipt has a published JSON
Schema; review, implementation, experiment, profile/activation, spec/decision/
domain, controlled-language, bootstrap and eval artifacts have JS/TS validators
or prose contracts only, and tracked pdlc run records/metrics have no
repository validator (verified by `git ls-files '*.schema.json'` = one file;
prior `schema-typing-inventory.md:822-830` records the same fact but its base
counts for TS modules are stale: the checkout has 15 `src/**/*.ts` files, not 9).
(2) No central schema/type registry or policy layer exists; ownership is by
capability module and prose contract. (3) ADR-0002 records the shared evidence
vocabulary as a boundary vocabulary, not a unified domain model
(`ADR-0002:19-40`); ADR-0003 owns the portable review boundary
(`ADR-0003:20-43`); ADR-0005 owns Markdown-intent projections; ADR-0009 owns
assessment vs enforcement/provenance; ADR-0010 owns store layout/lifecycle.

## 4. Shared vocabulary and translation boundaries

### 4.1 Accepted glossary vocabulary and actual expression

The accepted terms live in [`docs/glossary.md`](../../glossary.md); this map
does not add terms. The actual mapping is:

| Glossary term (line) | Actual expression/owner | Translation/consumption |
| --- | --- | --- |
| Evidence receipt (`glossary.md:9-13`) | `EvidenceReceipt` in `evidence.schema.json`, `evidence-contract.mjs` | Validated through `validateReceipt`/`evaluateGate`; embedded in review packets, implementation receipts and store records |
| Subject (`15-18`) | Receipt `subject {repo, base, tree}`; packet `subject {base, head, working_tree_digest, reviewed_subject_digest}`; implementation context subject; store root/run subject | Each family keeps local shape; `validateReceipt` compares caller context subject; review gate binds packet `reviewed_subject_digest`; store read-time metadata checks |
| Observation (`20-23`) | Receipt `inputs[] {ref,digest}`; collector/output observations; store artifacts | Receipt inputs are observations; review/implementation context supplies observed input closure; query context supplies `inputs` explicitly |
| Predicate result (`25-28`) | `PredicateResult {id, result, message?}` with outcomes `pass/fail/unknown/error/not_applicable`; receipt `results[]` | `evaluateGate`/`validateReceipt`; review coverage; implementation dispositions; query predicate states |
| Producer (`30-33`) | Receipt `producer {name,version}`; collector/adapters declare producer names/versions | `evidence-adapter` (`runcheck@1.0.0`), `review-collector` (`1.0.0`), `implementation-receipt` (`1.0.0`), `experiment-contract` (`1.0.0`), `spec-contract`/`spec-readiness` (`1.0.0`) |
| Producer provenance (`35-42`) | `PROVENANCE_LEVELS`/classification in `evidence-contract.mjs`; protected handover; `enforcement-boundary.md:74-96` | `declared`/`structurally_validated` vs protected `observed`/`independently_verified`; allowlist is compatibility metadata, never authentication; `attested` reserved |
| Execution identity / Grading identity (`44-54`) | Receipt fields with closed keys (`evidence-contract.mjs:25-26`; schema `$defs`) | Separate identities; regrade requires unchanged known execution identity and sufficient parent artifact; `grading_identity` is canonical term (`ADR-0002:28-31`) |
| Derived grading (`56-60`) | `evidence_basis: "derived_grading"` + one `derived_from` parent; `regradeEligibility` (`evidence-contract.mjs:374`) | Missing/multiple parent and unknown identity fail closed; historical fixtures remain readable but ineligible |
| Gate (`62-66`) | `evaluateGate` in evidence contract; `evaluateReviewGate` in review gate | Pure decision `allow|deny|incomplete|requires_approval`; assessment never current authorization |
| Enforcement boundary (`68-75`) | `evaluateEnforcedReviewBoundary` (`review-gate.mjs:931`); `check-review-gate.mjs --enforce`; protected handover | Requires separately supplied current observations, caller authority and fresh/observed handover; exits `0` allow only, `1` non-allow, `2` invalid; never merge/approval authority (`enforcement-boundary.md:10-27,132-155`) |
| AcceptanceCriterion (`77-81`) | Spec ACs; packet positional `AC-1..n` with `text_digest`; implementation/query obligations | Positional within one spec digest; no stable obligation IDs invented by this map |
| ReviewPacket / ReviewFinding / ReviewVerdict / ReviewGateDecision (`83-103`) | `review-gate.mjs` validators/evaluators; `contracts/review/README.md`; `review-collector.mjs` produces packet | Findings/verdict bind packet/findings digests; decision is independent, fail-closed; semantic REJECT blocks green evidence; packet contains no findings/verdict |
| Semantic support (`105-110`) | Review coverage `evidence_refs`/caller semantic judgments; implementation eligibility map (`relevance-lineage.md:55-97`) | Stays labelled judgment, never deterministic proof; `semantic_equivalence: "unknown"`; no synthetic test proof required for subjective criteria |
| Review exception (`112-116`) | Packet claims + caller-supplied authorized exceptions; `review-gate.mjs` validation/expiry | Match subject/spec/scope/predicate; valid exception yields `requires_approval`, never allow; missing time/expiry paths fail closed in enforced mode |
| Effect class (`118-123`) | Collector `EFFECT_CLASSES` (`review-collector.mjs:26`) and descriptor normalization; `collector-boundary.md:114-141` | Disclosure only, not sandbox; missing defaults to explicit `unknown`; declared `read_only` subject/ignored writes fail closed |
| Evidence maturity (`229-233`) | Capability claims `current|historical|stale|inconclusive|absent` (`capability-transparency.mjs:31`; `docs/capabilities.md:29-31`) | Distinct from availability; checked by capability-transparency; not a stored receipt status |
| Capability profile / Activation (`235-248`) | `src/capabilities/profiles/*`; `.peritia/profile.json`; `.peritia/activation/*`; ADR-0010 | Profile selects interfaces; activation placement grants visibility only, never gate waiver; tracked config vs operational store separation |
| Exploratory activity / Exploration disposition (`250-265`) | `experiment-contract.ts` modes/outcomes/dispositions (14–21); `docs/analysis/exploration/{routing,disposition,experiment-contract}.md` | Experiment verifier is structural/portable; promotion requires explicit authority; not wired into evidence store |
| SpecContract / Obligation (`269-281`) | `spec-contract.mjs`; Markdown/frontmatter authority | Contract/readiness projection reports findings/readiness only; never writes status or approves |
| DecisionRecord / DecisionFrontier / domain projection / candidate / hypothesis / glossary term (`309-353`) | `decision-integrity.mjs`, `decision-frontier.mjs`, `domain-projection.mjs`; accepted Markdown ADRs/glossary | Human authority required for acceptance; candidates/hypotheses/unconfirmed items never project; frontier persistence only when justified (`ADR-0006:14`) |
| ImplementationContract / Implementation receipt (`359-371`) | `implementation-contract.mjs`; `implementation-receipt.mjs`; prompt/oracle/context binding | Advisory, evidence-bound closeout; unknown/fabricated claims do not pass; TDD chronology is evidence only |

### 4.2 Translation relationships (actual edges)

1. **Run-check → EvidenceReceipt:** `scripts/lib/evals/runcheck.mjs::checkRun`
   (line 160) is mapped by `scripts/lib/evidence-adapter.mjs::receiptForRunCheck`
   (lines 39–97; default clock timestamp line 44) to a v1 receipt;
   `scripts/check-eval-run.mjs` reads run dirs and validates the receipt in
   memory (`check-eval-run.mjs:11-13,140-160`). Default run-check output/exit
   semantics are unchanged (`contracts/evidence/README.md:310-319`).
2. **Evidence contract → review artifacts/gate:** `review-gate.mjs` validates
   embedded/observed receipts through `validateReceipt`/`evaluateGate` and
   provenance through `classifyReceiptProvenance` (imports lines 6–16); packet
   policy/subject map to receipt context; `createReceiptHandover` brands protected
   observations (`evidence-contract.mjs:487-520`). Enforced mode never treats
   packet receipts as observed (`contracts/review/README.md:122-153`).
3. **Collector → EvidenceReceipt/ReviewPacket:** `review-collector.mjs` emits
   command receipts using `validateReceipt`/`EVIDENCE_BASES` and packet digests
   via `review-gate` (`review-collector.mjs:16-17`, 693–740); it also excludes
   managed operational paths using `store.ts` (`review-collector.mjs:19`).
4. **Evidence contract → implementation receipt:** `implementation-receipt.mjs`
   uses `validateReceipt`/`evaluateGate` (import line 15) with caller context
   binding AC/OB eligibility (`implementation-receipt.mjs:707-1130`; analysis
   `relevance-lineage.md:12-97`). Evidence refs are resolved to bound observed
   runs/receipts or explicit semantic support; untrusted/stale/invalid evidence
   fails closed.
5. **Store contract → store adapter → review producer/consumer and queries:**
   `store.ts` supplies pure path/classification/digest/publication/lineage
   decisions; `evidence-store-io.mjs` imports those and evidence/review
   validators (lines 20–54) to implement `publishReviewPacket`/`loadStoredReviewPacket`;
   `review-packet.mjs --store-publish` and `check-review-gate.mjs --stored-packet`
   are the first opt-in producer/consumer pair
   (`docs/analysis/evidence/lifecycle-inventory.md:177-178`);
   `evidence-context.mjs` reads through the same adapter and never writes
   (`evidence-context.mjs:1-26,850-867`).
6. **Store/evidence/review → query/context:** `evidence-context.mjs` imports
   `validateReceiptStructure`/`validateReceipt`/`classifyReceiptProvenance` from
   evidence contract, `isValidReviewTimestamp` from review-gate, `getRecord`/
   `listRuns`/`loadStoredReviewPacket` from store adapter, and pure store helpers
   (`evidence-context.mjs:11-35`), then delegates pure projections to
   `src/capabilities/evidence/context.ts:35`. The query layer adds no schema and
   reports historical validity as never current eligibility without explicit
   current facts (`discovery-and-handover.md:88-126,251-259`).
7. **Markdown/kernel → spec/implementation/decision projections:** `spec-contract.mjs:9-10`,
   `implementation-contract.mjs:6-8`, `implementation-receipt.mjs:15-17`,
   `domain-projection.mjs:9-10`, `review-collector.mjs:18` and
   `scripts/lib/evals/speccheck.mjs:26` consume `src/kernel/contracts/markdown.ts`
   (or its evaluator wrapper) for frontmatter/section parsing. `canonical` is
   reused from `evidence-contract.mjs` by `evidence-adapter`, `review-gate`,
   `spec-contract`, `implementation-contract`, `decision-frontier` and
   `evidence-store-io` via `review-gate`.
8. **Docs/evals/claims → check CLIs:** `docs-assurance.mjs` checks canonical docs,
   registry and diagram sources; `capability-transparency.mjs` checks capability
   value sheets against `skills.index.json`/`docs/cli.md`/glossary/README;
   `check-catalog.mjs` checks package/workflow/hook/pipeline declarations;
   `check-evidence.mjs` checks run-directory citations in specified `docs/evals`
   publications. These are separate rule modules with no shared receipt schema.
9. **Portable skill references → optional repository helpers:** skill Markdown
   names `scripts/review-packet.mjs`, `scripts/check-review-gate.mjs`,
   `scripts/implementation-contract.mjs`, `scripts/implementation-receipt.mjs`,
   `scripts/evidence-context.mjs` when present; without helpers the manual
   procedures remain (`skills/implement-from-prompt/SKILL.md:55-62` and
   `skills/implement-from-prompt/references/implementation-receipt.md:69-83`;
   `skills/review-code/SKILL.md:26-33,192-205`). No skill imports repository
   modules; the one reverse repository→skill import is debt
   (`.dependency-cruiser.mjs:15-20,127-136`).

## 5. Authority and effect boundaries

| Layer / modules | Actual effects | Authority/trust rule | Never does |
| --- | --- | --- | --- |
| Pure contract/projection modules (`evidence-contract.mjs`, `review-gate.mjs`, `spec-contract.mjs`, `implementation-contract.mjs`, `implementation-receipt.mjs`, `decision-*.mjs`, `domain-projection.mjs`, `correction-proposal.mjs`, `src/capabilities/evidence/{store,context,tdd-signature}.ts`, `src/capabilities/exploration/experiment-contract.ts`, pure profile modules, `src/kernel/contracts/markdown.ts`) | No fs/process/git/network/clock/randomness/model; deterministic crypto hashing of caller data; pure findings/decisions | Caller supplies facts, trust allowlists, authority, exceptions, time, observations; schema/structure validity never establishes trust (`contracts/evidence/README.md:95-147`; `ADR-0009:42-52`); readiness/gates never approve (`docs/architecture.md:192-205,280-287`) | No writes, clock/environment reads, inferred approval, status flip, unknown→pass, or authority beyond caller policy |
| Clock-reading run-check adapter (`scripts/lib/evidence-adapter.mjs`) | Deterministic digest/receipt mapping; default `createdAt = new Date().toISOString()` reads the wall clock at `evidence-adapter.mjs:44` when the caller omits it (`check-eval-run.mjs:140-145` omits it) | Producer identity fixed `runcheck@1.0.0`; caller may supply explicit `createdAt`; schema validity/trust still caller/contract; no fs/network/model | No trust uplift, no implicit model/network, no fs effects; clock read limited to default receipt timestamp |
| Effect adapters and entry points (`scripts/lib/review-collector.mjs`, `scripts/lib/evidence-store-io.mjs`, `scripts/lib/activation-io.mjs`, CLIs under `scripts/`, `bin/peritia.mjs`) | Read git/fs/env; collector may spawn caller-authorized descriptors (`shell:false`); store publishes immutably/plans explicit-approval cleanup/migration/gitignore; activation mutates authorized project symlinks/state; eval runner may call a model only on explicit `run/compare` | Caller-authorized commands; store root/path containment/refusals; activation requires exact plan digest + `--yes`; no implicit store init/write; persistence never trust uplift (`ADR-0010:133-161`; `discovery-and-handover.md:230-259`) | No implicit network/model, no global fallback, no auto-GC, no silent rewrite, no merge/push/approval write |
| Store/query surface (`.peritia/evidence` + `evidence-context`) | Filesystem-authoritative reads; explicit opt-in publication; explicit-approval lifecycle planners; read-only queries | Stored decisions remain tied to observed policy/spec/subject/time; query current facts must be explicitly supplied; read-time validation proves consistency/integrity only; same-user mutable/unencrypted/no PKI/sandbox claim (`ADR-0010:155-161,255-258`; `discovery-and-handover.md:279-295`) | No implicit lookup/fallback, no database/index/daemon/CAS, no enforced allow, no trust uplift, no automatic observation/check execution |
| Review gate vs enforced boundary | Assessment pure over supplied artifacts (`evaluateReviewGate`); enforcement requires fresh observation + separate caller authority + protected handover (`evaluateEnforcedReviewBoundary`) | Packet/fixture claims are not authority; caller supplies trusted producers, authorized exceptions, required checks, valid `now`; protected handover is process-local brand, not signature; residual same-user TOCTOU risk documented (`ADR-0009:23-52`; `enforcement-boundary.md:98-131`) | No PKI/signature/sandbox claim; no packet self-waiver/self-exemption; no merge/approval authority |
| Docs/claims/catalog/eval-citation checks | Read-only file scans and rule evaluation | Findings/advisory per command exit contract; source docs/registry/package/skills are input; no approval authority | No rendering/network/model execution, no writes, no trust from passing docs/citations |
| Portable skills | Self-contained instructions/scripts; optional repository helper invocation by the host/agent when present | Skill is an interface; no repository imports from skill scripts, no authority, no duplicate query model; host/agent owns side effects; standalone/manual fallback remains (`docs/architecture.md:264-278`; `skills/review-code/references/evidence-packet.md:65-79`) | No per-skill directory walking, implicit checks, writes, or replacement of reviewer re-observation |

## 6. Duplication, overlapping concepts and terminology

### 6.1 Duplicated canonical/digest/timestamp helpers (measured, not unified)

The repository repeats canonical JSON/digest helpers across families with
different key-order/input domains; the engineering assessment records this as a
parity-first candidate (see `docs/analysis/architecture/engineering-assessment.md:194-215,381-383,540-575`).
Current observed locations include:

| Helper / role | Current location(s) |
| --- | --- |
| Shared evidence canonical JSON | `scripts/lib/evidence-contract.mjs:166` → reused by `evidence-adapter.mjs:15`, `review-gate.mjs:60`, `spec-contract.mjs:27`, `implementation-contract.mjs:6`, `decision-frontier.mjs:11`, `evidence-store-io.mjs:21` (via review-gate), `evidence-context.mjs` (via validators) |
| Family-local canonical/digest | `scripts/lib/decision-contract.mjs:110,122,127`; `src/capabilities/exploration/experiment-contract.ts:136,147`; `scripts/lib/implementation-contract.mjs:31-32`; `scripts/lib/implementation-receipt.mjs:61-63` (note `JSON.stringify` here, not canonical key sorting); `scripts/lib/spec-contract.mjs:26-27`; `scripts/lib/domain-projection.mjs:26`; `scripts/lib/correction-proposal.mjs:130`; `scripts/lib/decision-frontier.mjs:21`; `scripts/lib/evidence-adapter.mjs:15`; `scripts/lib/evidence-store-io.mjs:140` (`exactBytesDigest`) and `:202` (`serializeStoreJson`); `scripts/lib/review-collector.mjs:43` (`sha256Bytes`) and `:81` (`frameEntriesDigest`) |
| Strict TS profile/context helpers | `src/capabilities/profiles/resolver.ts:153,167,171` (`canonicalJson` reused by `activation.ts:28,407` and `first-run.ts:34,355-360`); `src/capabilities/profiles/discovery.ts:209,223` (local canonicalize/digest); `src/capabilities/evidence/context.ts:261` (`stableJson` for deterministic diagnostics/ordering) |
| Timestamp validators | `scripts/lib/evidence-contract.mjs:43,47` (strict ISO pattern + calendar validity) vs `scripts/lib/review-gate.mjs:43-47` (`isValidReviewTimestamp`, `Date.parse`) used by `evidence-context.mjs:17,218`; implementation receipt uses its own parseable-timestamp check at `implementation-receipt.mjs:311` (`created_at`); the 19–63 span there holds constants/digest helpers, not timestamp validation |

No shared canonical/digest parity fixture set for unifying these helpers exists
in this checkout (only the EvidenceReceipt golden vector at
`scripts/lib/evidence-contract.test.mjs:514`); ADR-0008 requires
≥2 consumers plus parity before admitting a shared kernel primitive
(`ADR-0008:26-47`). This map does not authorize a consolidation or a new helper.

### 6.2 Overlapping concepts and contract ownership

- **"Evidence" is overloaded across four actual shapes:** (1) `EvidenceReceipt`
  v1 contract (`contracts/evidence`, `evidence-contract.mjs`); (2) the
  project-local `.peritia/evidence` store and its read-only queries
  (`store.ts`/`store-io`/`context.ts`); (3) local eval-lab run artifacts and
  citations checked by `check-evidence.mjs` (`scripts/lib/evals/evidence.mjs`),
  which do not use `EvidenceReceipt` except through the separate `runcheck`
  adapter (tracked `runs/*` pdlc records are external process provenance, not
  eval-lab artifacts); and (4) review packet `evidence` arrays / implementation
  receipt `evidence` refs, which embed or reference receipts but have their own
  v1 validators. There is no single universal evidence family; ADR-0002
  intentionally chose a shared boundary vocabulary and local models
  (`ADR-0002:19-40`).
- **"Assurance" is overloaded across:** the `Assure` service category and
  capability claims (`docs/product/service-blueprint.md:48`;
  `docs/capabilities.md:56,203-273`), the evidence query layer's "assurance
  queries" (`docs/evals/evidence-context.md:1-13`), review/implementation gate
  assessments, and docs/catalog/evidence citation checks. They have separate
  owners, exits and tests; the map records them together only as an analytical
  grouping for #121.
- **"Verification" is overloaded across:** prompt/spec verification sections and
  checks (`docs/glossary.md:276-281`; `docs/capabilities.md:150`), implementation
  receipt verification output and contract/gate checks, review packet/gate
  checks, eval run verification (`check-eval-run`/`check-evidence`) and
  experiment-contract structural checks. No module owns a single "Verification"
  domain.
- **"Intent" is not an actual module:** `SpecContract`/`Obligation`/
  `ImplementationContract`/`DecisionRecord`/`DecisionFrontier`/`glossary` are
  separate accepted terms and projection families
  (`docs/glossary.md:269-371`); using "Intent" as a map heading does not merge
  them or create a new vocabulary term.
- **"Gate" vs "Enforcement boundary" vs "review gate":** `evaluateGate`
  (evidence predicate gate), `evaluateReviewGate` (pure review assessment) and
  `evaluateEnforcedReviewBoundary` (current authorization boundary) are distinct
  functions with different inputs/exits (`contracts/review/README.md:69-163`;
  `enforcement-boundary.md:10-27`). Collapsing them would misstate authority.
- **Multiple "receipt/fixture/version" families:** `EvidenceReceipt` (`schema_version
  1.0.0`), `ImplementationReceipt` (`1.0.0`, separate key set), `ReviewPacket/
  Findings/Verdict` (`schema_version 1.0.0`, no JSON Schema), `ExperimentContract`
  (`contract_version 1.0.0` + result `schema_version`), profile (`version: 1`),
  activation (`kind` + `version: "1.0.0"`), decision/correction (`contractVersion`),
  local eval-lab manifests/results (no version field), and tracked pdlc run
  records/metrics (external `schema_version: 1` except one legacy cycle file).
  There is no shared version field or universal schema; version consistency is
  per family.

### 6.3 Stale or ambiguous terminology observed

- **Stale architecture diagram list:** `docs/architecture.md:94` D3's typed
  capability examples list `src/capabilities/evidence/tdd-signature.ts`,
  `experiment-contract.ts` and `profiles/*`, but omit the existing
  `src/capabilities/evidence/context.ts` and `store.ts`; the Related records
  list (`docs/architecture.md:394-426`) omits `ADR-0009` while related records
  elsewhere cite it. This is recorded as DR-3 in the engineering assessment
  (`docs/analysis/architecture/engineering-assessment.md:410`) and is not
  rewritten here.
- **Stale snapshot wording in prior inventory:** `schema-typing-inventory.md`
  is labelled at base `bdcd4d9` (lines 10–13) but its Part A counts (9 typed
  modules, older fixture/line counts, line 830) no longer match the current
  checkout (15 typed modules, 648 lib tests, 3,561-line activation.ts, etc.).
  Treat its Part A as historical baseline and Part B as unadopted proposal; this
  map cites current counts verified at `14c1cf4` instead.
- **Terminology ambiguities:** "evidence maturity" (`current|historical|stale|
  inconclusive|absent`, glossary 229–233) is a documentation claim label, not
  the store freshness/availability states (`store_missing` finding,
  `store-empty` unknown, `stale`, `incomplete`, etc.; e.g.
  `context.ts:1756,2040`);
  "provenance" in receipt context is producer provenance
  (`declared|structurally_validated|observed|independently_verified|attested`),
  while decision/correction `RULES_PROVENANCE`/`REPLAY_PROVENANCE` describe
  rules/replay arm provenance (`decision-contract.mjs:76-84`,
  `correction-proposal.mjs:81-85`, `decision-replay.mjs:36-43`) and package/archive
  provenance is separate; "status" is used for eval run status, store run status,
  packet/collection status, receipt schema statuses and store lifecycle classes
  with different values; "unknown" is an explicit outcome/identity/state across
  families, never equivalent to pass/absent.
- **Historical evidence pages retain frozen points:** pages such as
  `docs/evals/evidence-lineage.md:13-15` retain earlier subject counts (for
  example "47 -> 56" receipt cases and historical detector/run references as
  recorded at their own subjects);
  they are provenance and are not rewritten here. Current fixture counts are
  verified in the companion evidence page.

## 7. Direct-versus-stored, evidence and assurance consumers

| Consumer | Direct input path | Stored path | Evidence/authority behavior |
| --- | --- | --- | --- |
| `scripts/check-eval-run.mjs` | Caller run directories (`manifest.json`, `cases/*/result.json`) | None; in-memory receipt only | Validates derived `EvidenceReceipt` in memory; no file written; default `createdAt` omitted at line 140-145 reads the wall clock via `evidence-adapter.mjs:44`; exit/finding behavior unchanged (`check-eval-run.mjs:11-13,140-160`; lifecycle-inventory:61) |
| `scripts/lib/review-collector.mjs` / `scripts/review-packet.mjs` | Git range, spec file, caller descriptors and existing receipts; stdout/file packet | Opt-in `--store-publish [--store-run-id]` writes `.peritia/evidence/runs/<run-id>/{manifest.json,artifacts/packet.json,receipts/}` | Default stdout-only and exits unchanged; publication is immutable/no-clobber/idempotent; publication never uplifts trust (`review-packet.mjs:1-40`; lifecycle-inventory:64,177) |
| `scripts/check-review-gate.mjs` | `--input` fixture (assessment only), or `--packet`/`--findings`/`--verdict` files; `--enforce` fresh local observation | `--stored-packet <run-id>/<artifact-ref>` with `--store-project` (assessment) or `--repo`/`--store-project` (enforce), read via shared adapter | Stored read validates version/digest/integrity/lineage/containment; decisions/outputs/exits/caller authority/fresh observation identical to direct; no implicit lookup/write/trust uplift; `--input` rejected under `--enforce` (`check-review-gate.mjs:25-61,187-210`; lifecycle-inventory:65,178) |
| `scripts/evidence-context.mjs` / `peritia evidence status|list|show|explain|pending|context` | No arbitrary direct file path; explicit `--current <json>` facts plus read-only store adapter | Reads `.peritia/evidence` runs via `listRuns`/`getRecord`/`loadStoredReviewPacket`; missing store is explicit finding and creates nothing | Read-only query projections; exits 0/1/2 are data/findings/usage, never approval or gate decision; `query_only:true`, `enforce_eligible:false`; historical validity not current eligibility (`discovery-and-handover.md:230-259`) |
| `scripts/implementation-receipt.mjs` | `--receipt <file> --context <file>` (and optional contract/spec/prompt/context input) | None; implementation receipt is not stored in `.peritia` (`lifecycle-inventory.md:63`) | Advisory validation only; caller context binding, trusted evidence gate, explicit exceptions; unknown/forged/stale evidence fails closed; never a gate/approval |
| `scripts/check-evidence.mjs` / `scripts/lib/evals/evidence.mjs` | Published docs (`coverage.md`, `discriminating-cases.md`, `*-matrix.md`) | Reads local eval store `~/.local/share/opencode/evals/runs` (not `.peritia`); not tracked `runs/*.json` pdlc records | Separate citation check using `checkRun` rules; does not use `.peritia` store or `EvidenceReceipt`; no writes/model/network (`check-evidence.mjs:1-16`) |
| pdlc run records (`runs/*.json`, `runs/metrics/*.json`) | None by repository eval/evidence scripts; written/owned by external `pdlc audit` process (`runs/README.md:1-9`) | None; not the eval-lab store and not `.peritia/evidence`; `audit-eval-economics.mjs:5,18` excludes pdlc metrics; `eval.mjs:183-193` uses `runs` only as a host-root leak exclusion | Historical external process provenance; no repository validator/schema; not read as accepted evidence (`runs/README.md:7-9`) |
| `scripts/check-review-gate.mjs` assessment/enforced decision (assurance consumer) | Supplied packet/findings/verdict or observed current facts | Stored packet via adapter as above | Assessment/advisory vs enforced fail-closed differentiation per ADR-0009; never merge/push/approve |
| `scripts/check-docs-assurance.mjs`, `check-capability-transparency.mjs`, `check-catalog.mjs`, `check-sensor-parity.mjs` | Canonical docs/registry/package/workflows/skills/fixtures | None (read-only repository files; no evidence store) | Read-only findings; docs assurance scopes six canonical docs (`docs/analysis/**` is outside scope, not in `HISTORICAL_EXEMPT`; historical specs/runs/evals are exempt); claims/catalog checks separate; no approval authority |
| Skill references (`implement-from-prompt`, `review-code`) | Host/agent manual or optional repository helper invocation (`review-packet`, `check-review-gate`, `implementation-receipt`, `evidence-context`) | Optional project-local store only when helper present; no mandatory store | Standalone/manual fallback; reviewer must re-observe/re-run; query/truncated/missing context is never approval; no per-skill directory walking (`skills/review-code/references/evidence-packet.md:65-79`; `skills/implement-from-prompt/references/implementation-receipt.md:69-83`) |

## 8. Genuine gaps and open items (observed, not invented policy)

1. **No formal schema for non-EvidenceReceipt families.** Only
   `contracts/evidence/evidence.schema.json` exists; review, implementation,
   experiment, profile/activation, spec/decision/domain and eval artifacts are
   validated by JS/TS code or prose, with no differential JSON Schema parity.
   `schema-typing-inventory.md:822-840` records this; current `git ls-files
   '*.schema.json'` confirms one schema file.
2. **No typed extraction delivered yet.** The V2.29.0 typed-module/adapters
   listed in the active horizon are proposals: `src/capabilities/evidence/{contract,eligibility}.ts`
   (SPEC-0200), `src/capabilities/evidence/{review-gate,implementation-receipt}.ts`
   (SPEC-0201), `src/adapters/evidence/{git-observation,filesystem-io,store-io}.ts`
   (SPEC-0202), and the `src/capabilities/profiles/activation/*` / `src/adapters/activation/*`
   splits (SPEC-0198/0199) do not exist at `14c1cf4`; those specs are
   `status: ready` (`docs/specs/active/SPEC-0200-evidence-contract-freeze-and-pure-typed-contract-extraction.md:4`
   and the declared V2.29.0 specs; `docs/milestones/V2.29.0.md:14-18`).
3. **D4/D6/D8 diagrams are not published.** The registry contains D1/D2/D3/D5/BP
   rows (`docs/diagrams/README.md:67-71`) and docs-assurance requires
   `["D1","D2","D3","D5","BP"]` (`docs-assurance.mjs:48`); D4 (domain context
   map) and #114's later diagrams are deferred to SPEC-0204 / later slices. This
   page supplies source relationships only and edits no registry.
4. **#119 portable export/bundles/import status.** Historical baseline
   `14c1cf4`: store work stopped at `.peritia/evidence` publication/read/query,
   explicit-approval lifecycle planners and the selected review packet
   producer/consumer; portable export/bundles/CI publishing were queued
   (`contracts/evidence/README.md:285-289`;
   `docs/analysis/evidence/lifecycle-inventory.md:233-237`; ADR-0010:184-204).
   Current `SPEC-0223`/`SPEC-0224`/`SPEC-0225` status: the bounded export +
   read-only inspection slice (1.0.0 manifest, exact-byte allowlist, staged
   atomic no-clobber publication, read-only inspect), deterministic assurance
   projection and documented bounded CI publishing exemplar, and deterministic
   review-ready projection plus temp-only external-side consumer template are
   implemented; import/import authority, archive/zip/tar formats and live
   external/native integration remain queued/unverified.
5. **Evidence queries require explicit current facts; no implicit observation.**
   `evidence-context` cannot re-observe git/spec/checks or execute predicates;
   pending obligations use first-slice manual confirmed bindings and never invent
   requirements, authorization or model verdicts (`discovery-and-handover.md:88-126,146-186`).
6. **Separate stores/contexts remain by design.** Local eval-lab runs
   (`~/.local/share/opencode/evals/runs`) and project-local `.peritia/evidence`
   are not merged; tracked `runs/*` and `runs/metrics/*` are external pdlc
   process provenance, not an eval-lab store or `.peritia/evidence`, and have no
   repository consumer; historical/eval-lab/fixture/activation/bootstrap/
   portable-knowledge migrations are out of scope/queued (ADR-0010:55-65,179-182;
   lifecycle-inventory:167-182; `runs/README.md:1-9`).
7. **Duplication/coupling debt remains explicit.** Family-local canonical/digest
   helpers and timestamp validators differ; the duplicate-predicate Standard
   JSON Schema boundary is documented (`contracts/evidence/README.md:118-137`);
   `implementation-receipt.mjs` imports a skill-local evaluator; `eval-economics`
   and `review-enforcement-e3` import eval-lab modules; the boundary gate keeps
   these four debt edges explicit rather than silently widening them
   (`.dependency-cruiser.mjs:78-100,127-136`; `docs/architecture.md:356-357`).
8. **No external consumer or outcome evidence.** Repository tests/commands are
   model-free/synthetic/temp-fixture evidence; external consumer artifacts,
   production bundles, live CI/admin, Linux/Windows and human/agent behavioral
   outcomes are unobserved and not claimed (`engineering-assessment.md:59-68`;
   `lifecycle-inventory.md:11-48,239-253`).
9. **Docs assurance coverage excludes these analysis/evidence pages.** Its
   `SCOPED_DOCS` list covers six canonical docs (`docs-assurance.mjs:19-26`);
   `HISTORICAL_EXEMPT` lists `docs/specs/**`, `runs/**` and `docs/evals/**`
   (`docs-assurance.mjs:28-32`); `docs/analysis/**` is outside scope (not in the
   exemption list), and link validity on this map is checked by the companion
   evidence command and human review, not by that gate.

## 9. D4 source relationships (source material, not a published diagram)

These relationships are recorded as structured source material for the later
bounded #114 D4 slice; this section is **not** a D4 diagram, carries no
`%% diagram-id: D4` marker, edits no registry and changes no architecture rule.
All nodes/edges are actual unless labelled **proposed**, and all authority
constraints remain those of ADR-0009/ADR-0010.

### 9.1 Nodes

| Node id | Context / owner (actual unless marked) | Source evidence |
| --- | --- | --- |
| `INTENT-SPEC` | Spec/prompt/decision/glossary Markdown; projections `SpecContract`, `ImplementationContract`, `DecisionFrontier`, `DecisionRecord`, `DomainProjection` | `docs/decisions/ADR-0005-spec-contracts-are-provenance-bound-projections.md:19`; `scripts/lib/spec-contract.mjs:362`; `implementation-contract.mjs:179`; `decision-frontier.mjs:128`; `decision-integrity.mjs:61,304`; `domain-projection.mjs:128` |
| `INTENT-AC-OB` | Positional AC criteria + obligations/REASONS-style obligations projected by spec/implementation/query layers | `contracts/review/README.md:28-35`; `implementation-receipt.mjs:707`; `discovery-and-handover.md:146-174` |
| `OBS-COLLECT` | Git/spec/check observation collector (`review-collector.mjs`) and eval-run `checkRun` producer | `review-collector.mjs:835`; `evals/runcheck.mjs:160`; `evidence-adapter.mjs:39-97` |
| `VERIFY-CHECK` | Deterministic checks/tests/tools and eval-lab runner/citation checks; caller-authorized descriptors | `review-collector.mjs:693-740`; `scripts/eval.mjs`; `scripts/lib/evals/evidence.mjs`; `docs/architecture.md:124-149` |
| `EVID-CONTRACT` | `EvidenceReceipt` v1 vocabulary/validator/gate/provenance (`evidence-contract.mjs`, schema, fixtures) | `contracts/evidence/evidence.schema.json`; `evidence-contract.mjs:62,196,241,374,522`; ADR-0002 |
| `EVID-ADAPTER` | Run-check adapter mapping producer output to receipt; clock-reading default timestamp at line 44 | `evidence-adapter.mjs:39-97`; `check-eval-run.mjs:140-145` |
| `REVIEW-ASSESS` | Pure review assessment gate (`evaluateReviewGate`) + packet/findings/verdict validators | `review-gate.mjs:18-79,294`; `contracts/review/README.md:69-120` |
| `REVIEW-ENFORCE` | Explicit enforced review boundary (`evaluateEnforcedReviewBoundary`/CLI `--enforce`) with fresh observation, caller authority, protected handover | `review-gate.mjs:931`; `check-review-gate.mjs:25-61`; ADR-0009; `enforcement-boundary.md` |
| `IMPL-RECEIPT` | Implementation contract/receipt validation and advisory closeout | `implementation-contract.mjs:179`; `implementation-receipt.mjs:707,1130`; `docs/decisions/ADR-0005-spec-contracts-are-provenance-bound-projections.md:19` |
| `STORE-CONTRACT` | Pure project-local store layout/root/path/lifecycle decisions | `store.ts:12-45,631,954,1317,1740,2108`; ADR-0010 |
| `STORE-IO` | Filesystem effect adapter: immutable publication, bounded reads/lists, explicit-approval cleanup/migration/gitignore | `evidence-store-io.mjs:395,1354,1432,1481,1842,1913,2091,2229,2408,2507,2693,2872` |
| `ACC-PROFILE` | Capability profile v1/resolution/discovery/first-run and activation pure model/effect adapter; `.peritia/profile.json` tracked, `.peritia/activation/*` separate | `src/capabilities/profiles/*`; `activation.ts:36-43`; `activation-io.mjs`; `docs/decisions/ADR-0010:43-58` |
| `ACC-EXPLORE` | Exploration/evaluation: portable experiment contract and isolated eval lab/local eval run store (not tracked `runs/*`) | `experiment-contract.ts:201`; `scripts/eval.mjs`; `docs/analysis/exploration/experiment-contract.md:1-40` |
| `PDLC-RUNS` | Tracked pdlc run records/metrics: external pdlc `audit` process provenance, not an eval-lab store and not `.peritia/evidence`; no repository eval/evidence consumer | `runs/README.md:1-9`; 71 top-level `runs/*.json` (70 `schema_version: 1`/executor pdlc; 1 legacy cycle file); 170 `runs/metrics/*.json` (`schema_version: 1`); `docs/evals/evaluation-economics.md:5-6` |
| `ACC-QUERY` | Read-only evidence queries/context: pure `src/capabilities/evidence/context.ts` + read-only `scripts/lib/evidence-context.mjs` + `scripts/evidence-context.mjs` + `bin/peritia.mjs` evidence verbs; read-only store adapter reads, explicit current facts, `query_only:true`, never approval/enforced allow | `src/capabilities/evidence/context.ts:13-14,224-232,2298,2331,2350,2562,2629,3136`; `scripts/lib/evidence-context.mjs:850-867`; `bin/peritia.mjs:26,67-72`; `discovery-and-handover.md:230-259` |
| `ACC-SKILL` | Portable skills (`skills/*/SKILL.md`, skill-local helpers), including `implement-from-prompt`, `review-code`, `bootstrap-project-harness` | `skills/implement-from-prompt/SKILL.md:55-62`; `skills/review-code/SKILL.md:26-33,192-205`; `skills/bootstrap-project-harness/scripts/*` |
| `CHECKS-ASSURANCE` | Docs/claims/catalog/citation/sensor checks (`docs-assurance`, `capability-transparency`, `check-catalog`, `check-evidence`, `check-sensor-parity`) | `docs-assurance.mjs:19-48,1102`; `capability-transparency.mjs:18-31,636`; `check-catalog.mjs:60,445,834`; `check-evidence.mjs:1-16` |
| `PROPOSED-TYPED` (**proposed**, not present) | V2.29.0 candidate typed pure modules/adapters behind compatibility wrappers | `SPEC-0200`–`SPEC-0202`, `SPEC-0198`–`SPEC-0199`; `docs/milestones/V2.29.0.md:14-18`; absent from `src/` at `14c1cf4` |

### 9.2 Directed relationships

All edge endpoints below resolve to node ids in §9.1 (including `ACC-QUERY`
and `PDLC-RUNS`); the table is self-contained for the later #114 D4 source
without publishing a diagram.

| From | To | Relation (what flows) | Status / constraint |
| --- | --- | --- | --- |
| `INTENT-SPEC` | `INTENT-AC-OB` | Projects outcome/scope/AC/OB/decisions as deterministic projections; Markdown remains authoritative | Actual; pure, no status write (`spec-contract.mjs:362-419`; ADR-0005:19) |
| `INTENT-SPEC` | `REVIEW-ASSESS` / `REVIEW-ENFORCE` | Review packet carries spec digest/scope/criteria; enforced boundary compares observed current spec facts | Actual; matching/staleness fails closed (`review-gate.mjs:79,931`; `review-collector.mjs:539`) |
| `INTENT-SPEC` | `IMPL-RECEIPT` | Caller context binds spec/prompt/contract digests and provides AC/OB obligations/eligibility | Actual; stale/mismatch findings (`implementation-receipt.mjs:707`) |
| `OBS-COLLECT` | `EVID-CONTRACT` | Collects observations and emits canonical receipts through shared validator/provenance rules | Actual; collection is read-only except caller-authorized descriptors (`review-collector.mjs:835`; `evidence-adapter.mjs:39-97`) |
| `VERIFY-CHECK` | `OBS-COLLECT` | Deterministic check outcomes become predicate results/receipts (runcheck adapter or collector command receipts) | Actual; check execution is explicit caller action; no model/network implicit (`review-collector.mjs:693-740`; `evidence-adapter.mjs:39-97`) |
| `EVID-ADAPTER` | `EVID-CONTRACT` | Translates `checkRun` output to `EvidenceReceipt` without new trust | Actual; producer `runcheck@1.0.0`; missing fields `unknown`; default clock timestamp at line 44 (`evidence-adapter.mjs:39-97`) |
| `EVID-CONTRACT` | `REVIEW-ASSESS`, `REVIEW-ENFORCE`, `IMPL-RECEIPT` | Pure validation/gate/provenance predicates over receipts and caller context | Actual; structural validity never grants trust; protected handover only for observed/verified (`evidence-contract.mjs:487-531`; ADR-0009) |
| `OBS-COLLECT` | `REVIEW-ASSESS` / `REVIEW-ENFORCE` | `ReviewPacket` (subject/spec/scope/checks/embedded receipt claims/exceptions) | Actual; packet contains no findings/verdict; collector status complete/incomplete gates review (`review-collector.mjs:835`; `contracts/review/README.md:22-44`) |
| `REVIEW-ASSESS` | `REVIEW-ENFORCE` | Assessment stays pure/archived; enforcement takes separately observed current facts + caller authority | Actual; assessment exits 0/2, enforced exits 0/1/2; no shared authority source (`enforcement-boundary.md:10-27`) |
| `EVID-CONTRACT` / `REVIEW-ASSESS` | `STORE-CONTRACT` | Store classifies evidence/packet records and validates lineage/version/digest; no second receipt schema | Actual; store never uplifts trust (`store.ts:12-45,1317-1685`; ADR-0010:133-161) |
| `STORE-CONTRACT` | `STORE-IO` | Pure decisions called by effect adapter | Actual; purity boundary (`evidence-store-io.mjs:54`; ADR-0010:187-204) |
| `STORE-IO` | `EVID-CONTRACT` / `REVIEW-ASSESS` | Publishes/validates exact packet/receipt artifacts; reads validate manifest/packet/receipt via shared validators | Actual; immutable/no-clobber/explicit opt-in only (`evidence-store-io.mjs:20-54,2693,2872`) |
| `REVIEW-ASSESS` / `STORE-IO` | `REVIEW-ENFORCE` | `--stored-packet` resolves a stored packet through the adapter with identical authority/fresh-observation semantics | Actual (SPEC-0190); no implicit lookup/fallback/trust uplift (`lifecycle-inventory.md:178`; `docs/evals/evidence-store.md`) |
| `STORE-IO` / `STORE-CONTRACT` | `ACC-QUERY` | Read-only run listing/show/explain/pending/context over stored artifacts plus explicit current facts | Actual; `query_only:true`, no writes/checks/model, never enforced allow (`discovery-and-handover.md:230-259`; `context.ts:2125-2134`) |
| `ACC-PROFILE` | `STORE-CONTRACT` | Store classifies `.peritia/profile.json` tracked config and `.peritia/activation/*` separate; review collector excludes managed operational paths from subject observation | Actual; separation per ADR-0010 (`store.ts:16-27,201`; `review-collector.mjs:19`) |
| `ACC-EXPLORE` | `EVID-ADAPTER` | Eval-lab `checkRun` supplies the bound producer mapped to `EvidenceReceipt`; experiment contract remains separate | Actual; one adapter pair only (`check-eval-run.mjs:11-13`; `contracts/evidence/README.md:310-319`) |
| `ACC-SKILL` | `REVIEW-ASSESS` / `REVIEW-ENFORCE` / `IMPL-RECEIPT` / `ACC-QUERY` | Optional helper invocation/reference by host/agent; manual fallback preserved | Actual optional boundary; no repository import from skills, no new authority (`skills/review-code/references/evidence-packet.md:65-79`; `docs/architecture.md:264-278`) |
| `CHECKS-ASSURANCE` | `INTENT-SPEC` / `EVID-CONTRACT` / `ACC-QUERY` / `ACC-PROFILE` | Read-only checks of canonical docs/registry/claims/citations/sensors; no schema/authority creation | Actual; separate rule modules and exit contracts (`docs-assurance.mjs:19-48`; `check-evidence.mjs:1-16`) |
| `PROPOSED-TYPED` | `EVID-CONTRACT`, `REVIEW-ASSESS`, `IMPL-RECEIPT`, `STORE-IO`, `ACC-PROFILE` | Proposed bounded typed pure modules/adapters behind compatibility wrappers, preserving behavior/exports/exits/authority | **Proposed only**; requires later approved specs; not in current tree (`docs/milestones/V2.29.0.md:14-18`) |

### 9.3 Boundary annotations for D4 source

- Mark `EVID-CONTRACT`, `REVIEW-ASSESS`, `IMPL-RECEIPT`, `STORE-CONTRACT`,
  `ACC-QUERY` pure projections and pure profile/experiment modules as
  **pure/effect-free**; mark `STORE-IO`, `review-collector`, `activation-io`,
  eval runner and CLIs as **explicit effect/entry boundaries**
  (`docs/architecture.md:192-205`; `.dependency-cruiser.mjs:26-49`). Mark
  `EVID-ADAPTER` as a **clock-reading adapter boundary** for its default
  `new Date().toISOString()` (`evidence-adapter.mjs:44`).
- Mark `PDLC-RUNS` as **external pdlc historical provenance**, separate from
  `ACC-EXPLORE`'s eval-lab local store and from `.peritia/evidence`, with no
  repository eval/evidence consumer (`runs/README.md:1-9`).
- Draw caller authority (trusted producers, authorized exceptions, required
  checks, valid `now`, human approval) as a **separate input** to assessment/
  enforcement/activation/store mutations, never as an edge from packet/fixture/
  stored artifact (`ADR-0009:34-52`; `ADR-0010:155-161`).
- Mark **persistence** as a sink/evidence reference with explicit "never trust
  uplift / never replaces fresh observation" annotation; `.peritia/profile.json`
  and `.peritia/activation/*` sit beside, not inside, the evidence store
  (`ADR-0010:41-65`).
- Mark **read-only queries** (`evidence-context`) as assessment data only; their
  exits are not gate decisions (`discovery-and-handover.md:251-259`).
- Mark **proposed V2.29.0 typed extractions** as dashed/proposed, never current;
  the SPEC-0223 bundle export/inspect slice is current actual while #119
  import/archive/CI publishing/external consumer remain proposed (D4 is now
  published in `docs/architecture.md`, `SPEC-0204`; historical note from the
  `14c1cf4` baseline is preserved above).

## Related records

- [`docs/evals/evidence-domain-map.md`](../../evals/evidence-domain-map.md) —
  reproducible model-free commands, results, counts, host and limits for this map.
- [`docs/architecture.md`](../../architecture.md) — normative code layout, purity,
  CLI and authority rules.
- [`docs/glossary.md`](../../glossary.md) — accepted evidence, bootstrap,
  capability and specification vocabulary (this map adds no terms).
- [`docs/decisions/ADR-0002-shared-evidence-kernel.md`](../../decisions/ADR-0002-shared-evidence-kernel.md),
  [`ADR-0003-portable-review-gate.md`](../../decisions/ADR-0003-portable-review-gate.md),
  [`ADR-0005-spec-contracts-are-provenance-bound-projections.md`](../../decisions/ADR-0005-spec-contracts-are-provenance-bound-projections.md),
  [`ADR-0006-decision-frontier-persistence.md`](../../decisions/ADR-0006-decision-frontier-persistence.md),
  [`ADR-0007-modular-node-typescript-core.md`](../../decisions/ADR-0007-modular-node-typescript-core.md),
  [`ADR-0008-narrow-pure-kernel.md`](../../decisions/ADR-0008-narrow-pure-kernel.md),
  [`ADR-0009-explicit-review-enforcement-and-provenance.md`](../../decisions/ADR-0009-explicit-review-enforcement-and-provenance.md),
  [`ADR-0010-project-local-evidence-store.md`](../../decisions/ADR-0010-project-local-evidence-store.md)
  — accepted decisions behind these boundaries.
- [`contracts/evidence/README.md`](../../../contracts/evidence/README.md) and
  [`contracts/review/README.md`](../../../contracts/review/README.md) — current
  prose contracts (v1.0.0).
- [`docs/analysis/evidence/lifecycle-inventory.md`](./lifecycle-inventory.md),
  [`discovery-and-handover.md`](./discovery-and-handover.md),
  [`relevance-lineage.md`](./relevance-lineage.md),
  [`enforcement-boundary.md`](./enforcement-boundary.md),
  [`collector-boundary.md`](./collector-boundary.md) — detailed evidence analyses.
- [`docs/analysis/architecture/engineering-assessment.md`](../architecture/engineering-assessment.md)
  and [`schema-typing-inventory.md`](../architecture/schema-typing-inventory.md) —
  prior read-only assessments (the latter records a historical base snapshot and
  an unadopted Part B proposal).
- [`docs/specs/active/SPEC-0200-evidence-contract-freeze-and-pure-typed-contract-extraction.md`](../../specs/active/SPEC-0200-evidence-contract-freeze-and-pure-typed-contract-extraction.md),
  [`SPEC-0201`](../../specs/active/SPEC-0201-assurance-review-gate-and-implementation-receipt-pure-typed-predicates.md),
  [`SPEC-0202`](../../specs/active/SPEC-0202-evidence-review-collector-and-store-io-typed-adapters.md),
  [`SPEC-0204`](../../specs/active/SPEC-0204-architecture-minimal-d3-d4-d5-d6-d8-diagram-and-architecture-refresh.md)
  — queued `status: ready` V2.29.0 proposals (not delivered here).
- [`docs/milestones/V2.29.0.md`](../../milestones/V2.29.0.md) — horizon context
  (planning only; no approval by this analysis).
