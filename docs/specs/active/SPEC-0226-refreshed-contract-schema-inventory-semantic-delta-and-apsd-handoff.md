---
id: SPEC-0226
title: Refreshed contract/schema inventory, tiered matrix, semantic delta and APSD #32 handoff
status: implemented
priority: high
profile: feature
milestone: V2.33.0
task: TASK-252
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-23
updated_at: 2026-12-23
source_docs:
  - backlog/tasks/task-252 - architecture-refresh-contract-schema-inventory-semantic-delta-and-APSD-32-handoff.md
  - https://github.com/ricardowendell/peritia/issues/106
  - https://github.com/ricardowendell/peritia/issues/121
  - https://github.com/ricardowendell/apsd/issues/32
  - https://github.com/ricardowendell/peritia/pull/133
  - https://github.com/ricardowendell/apsd/pull/55
  - https://github.com/ricardowendell/pdlc/issues/96
  - https://github.com/ricardowendell/pdlc/issues/107
  - docs/milestones/V2.33.0.md
  - docs/glossary.md
  - docs/architecture.md
  - docs/analysis/architecture/schema-typing-inventory.md
  - docs/analysis/architecture/typescript-migration-rules.md
  - docs/analysis/evidence/domain-context-map.md
  - docs/analysis/architecture/quality-attributes-and-readiness.md
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - contracts/evidence/README.md
  - contracts/review/README.md
depends_on: []
blocks:
  - SPEC-0227-adr-0007-evolution-ddd-reconciliation-and-activation-gate
files:
  - docs/specs/active/SPEC-0226-refreshed-contract-schema-inventory-semantic-delta-and-apsd-handoff.md
  - docs/analysis/architecture/contract-semantic-refresh.md
  - docs/evals/contract-semantic-refresh.md
tests:
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-contract.mjs --spec docs/specs/active/SPEC-0226-refreshed-contract-schema-inventory-semantic-delta-and-apsd-handoff.md
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0226-refreshed-contract-schema-inventory-semantic-delta-and-apsd-handoff.md --base HEAD~1
  - npm run --silent selftest
---

# SPEC-0226: Refreshed contract/schema inventory, tiered matrix, semantic delta and APSD #32 handoff

> **V2.33.0 Phase 1A read-only slice (#106/#121, TASK-252).** Refresh the
> Peritia native contract/schema/TypeScript inventory at a pinned current-main
> revision, propose a tiered schema/strict-type target matrix with explicit
> deferrals, record a source/revision-linked semantic delta register and
> glossary candidates, and provide the Peritia-only APSD #32 handoff. Docs and
> evidence only: no code/schema/contract/dependency/CI/policy/authority change,
> no APSD repository edit, no interchange envelope in Peritia payloads and no
> schema/strict-type/semantic-closure implementation.

## Purpose

The V2.22 inventory (`docs/analysis/architecture/schema-typing-inventory.md`)
is pinned at `bdcd4d94…` and predates the V2.22–V2.32 deliveries (typed
evidence/review/implementation/context modules, activation decomposition,
bundle schema, bundle/assurance/review-ready projections, typed CLI, strict
TypeScript migration rules). Issues `#106` and `#121` still carry stale
whole-repository scope, and APSD issue `#32` needs Peritia-native
source-pinned facts without making Peritia own the cross-project fixture
manifest. This slice supplies the read-only, source-linked baseline and the
human decision inputs for later approved slices.

## User Outcome

A maintainer or human decision-maker can read one refreshed analysis page and
evidence page to see: every published Peritia evidence/contract family at a
pinned current-main revision with exact paths, versioning, validators/owners,
schema/TypeScript status, fixtures, consumers, trust/effect boundaries and
compatibility gaps; a tiered schema/strict-type target matrix with explicit
deferrals; a classification-linked semantic delta register and glossary
candidates that preserve accepted terms; and the Peritia-only handoff material
needed by an APSD #32 owner (pinned revision, source/test paths, existing
fixtures by state and regeneration references). No code, schema, dependency,
authority, policy or historical artifact changes, and no APSD repository change.

## Scope

- The implementation MUST pin the observed Peritia revision and tool versions
  and MUST record exact read-only commands, results, counts and limits in
  `docs/evals/contract-semantic-refresh.md`.
- The implementation MUST inventory the published evidence/contract families
  in `docs/analysis/architecture/contract-semantic-refresh.md`. The inventory
  universe is the V2.22 inventory A1–A13 families plus the V2.22–V2.32
  additions; it covers at least EvidenceReceipt, evidence bundle, ReviewPacket/
  Findings/Verdict/GateDecision, ImplementationContract/Receipt,
  ExperimentContract, CapabilityProfile/resolver/discovery/first-run and
  activation backup/receipt/journal, SpecContract/readiness,
  DecisionRecord/glossary/ADR, DecisionFrontier, DomainProjection,
  DecisionContract/CorrectionProposal/replay, controlled-language/prose,
  bootstrap artifacts, eval runs/cases/manifests/metrics and external pdlc
  runs/metrics, and names adjacent/out-of-scope families already inspected in
  V2.22 (discovery-protocol, capability-transparency, eval-economics,
  tdd-signature, language-readiness and CLI contract v1/v2). Each family MUST
  record exact source/test paths, versioning, owner, schema/TypeScript status,
  fixtures/golden vectors, consumers, effect/trust boundary, compatibility
  constraints and concrete gaps.
- The implementation MUST distinguish current-state facts from proposals and
  MUST preserve the V2.22 inventory as a historical baseline rather than
  rewriting its recorded facts.
- The implementation MUST produce a tiered schema/strict-type target matrix:
  Tier 1 active wire families proposed for versioned JSON Schema 2020-12 +
  strict TypeScript + parity/golden tests; Tier 2 families proposed for
  documented strict TypeScript/runtime contracts plus parity where formal JSON
  Schema is not justified; Tier 3 explicit retained/deferred exceptions
  (Markdown-authoritative, frozen evaluation lab, skill-local bootstrap,
  external pdlc runs/metrics and historical/generated artifacts) with rationale
  and conditions for revisiting. Every listed family MUST be assigned to one
  tier, and the matrix MUST remain a proposal pending human approval and MUST
  NOT adopt tooling or migrate any artifact.
- The implementation MUST record a source/revision-linked semantic delta
  register that maps Peritia native terms to the candidate shared roles from
  Peritia PR #133 and APSD PR #55 / PDLC #96/#107 planning, classifying each as
  equivalent, specialization, decomposition, stronger native, partial,
  incompatible, local-only, missing or unknown. It MUST mark mappings as
  hypotheses requiring validation unless source-confirmed, MUST map the #121
  role distinctions (obligation definition, applicability decision, observed
  fact/observation, check execution, receipt eligibility and consumer
  authorization) onto existing canonical terms or name unresolved mappings
  explicitly, and MUST NOT mechanically rename or promote candidate vocabulary.
  It MUST explicitly record the distinction between accepted `Evidence
  eligibility` and candidate `receipt eligibility`, and MUST record candidate
  `fact` wording as rejected or unresolved under the accepted `Observation`
  term.
- The implementation MUST preserve accepted glossary terms as authoritative and
  MUST record glossary candidates separately as unconfirmed working material or
  rejected terms; it MUST NOT edit `docs/glossary.md` or invent accepted terms.
- The implementation MUST provide a Peritia-only APSD #32 handoff section that
  records the pinned Peritia revision, source/test paths, existing fixture
  inventory covering passing, failing, stale, unknown and contradictory states
  (naming uncovered gaps), public model-free regeneration references, native
  result/trust differences, lossy/unsupported mapping risks and sanitization/
  redaction constraints. It MUST NOT create the cross-project fixture manifest,
  copy PDLC fixtures, add APSD interchange fields to Peritia payloads, edit the
  APSD repository or claim conformance.
- The implementation MUST NOT change production code, schemas, contracts,
  fixtures, dependencies, package scripts, CI, policy, authority, frozen
  artifacts or historical records, and MUST NOT implement schema/strict-type
  slices, ADR adoption, the #121 semantic/closure module, StyleSeed work,
  check-harness work or paid/model/network draws.
- The implementation MUST update this spec's Results and status to implemented
  only after the declared gates pass in the worktree.

## Non-Goals

- No code, schema, contract, fixture, validation, migration, rename, package,
  dependency, CI, policy, authority or ADR change; no runtime dependency,
  schema-validator adoption, build step or bulk `.mjs` conversion.
- No implementation of the formal schemas/strict types, semantic projection,
  affected-input closure, StyleSeed comparison or check harness; no acceptance
  of the tiered matrix, semantic mappings or glossary candidates by this slice.
- No APSD repository change, PR #55 merge, cross-project fixture manifest,
  PDLC fixture copy, interchange envelope, conformance claim or mandatory
  APSD/PDLC dependency; no PDLC/APSD runtime import.
- No rewrite of the historical V2.22 inventory or frozen artifacts, no new
  store/database/CAS/graph engine or generic check harness, no trust uplift,
  authority/merge/approval grant, paid/model draw or external outcome claim.

## Acceptance Criteria

1. `docs/analysis/architecture/contract-semantic-refresh.md` records the pinned
   Peritia revision and tool versions; inventories every listed published
   family with exact source/test paths, versioning, owner, schema/TypeScript
   status, fixtures/golden vectors, consumers, effect/trust boundary,
   compatibility constraints and gaps; and labels current facts versus
   proposals without altering the historical V2.22 baseline.
2. The analysis contains a tiered schema/strict-type target matrix assigning
   every listed family to Tier 1, Tier 2 or Tier 3, with proposed target
   artifacts/tests, deferral rationale and revisiting conditions, explicitly
   marked as a proposal requiring human approval and changing no artifact.
3. The analysis contains a source/revision-linked semantic delta register with
   the nine mapping classifications and confirmed-versus-hypothesis labels;
   maps the #121 role distinctions onto existing canonical terms or records
   them as unresolved, including the explicit `Evidence eligibility` versus
   candidate `receipt eligibility` distinction and candidate `fact` wording
   rejected/unresolved under `Observation`; preserves existing accepted
   glossary terms; and lists glossary candidates separately as unconfirmed or
   rejected without editing `docs/glossary.md`.
4. The analysis contains a Peritia-only APSD #32 handoff with pinned revision,
   source/test paths, existing fixtures by pass/fail/stale/unknown/
   contradictory state (including uncovered gaps), model-free regeneration
   references, native result/trust differences, lossy/unsupported risks and
   sanitization/redaction constraints; it creates no cross-project manifest,
   no interchange schema/fields, no APSD repository change and no conformance
   claim.
5. `docs/evals/contract-semantic-refresh.md` records the exact read-only
   commands, observed results/counts, host/tool versions and honest limits;
   only the three declared files change; `check-docs-assurance`,
   `check-evidence`, `spec-contract`, full `selftest` and this spec's
   `spec-check --base HEAD~1` pass; and this spec carries updated Results and
   `status: implemented`.
6. No production code, schema, contract, fixture, dependency, package/CI/
   policy, authority, frozen artifact or APSD repository file changed.

## Open Questions

None.

## Accepted Risks

None.

## Prompt Notes

- Requirements: Produce one self-contained refreshed analysis and companion
  evidence page at the pinned current-main revision. Record exact counts and
  paths, keep facts and proposals separate, assign every family to a tier,
  classify semantic mappings and preserve glossary authority, and provide only
  the Peritia-side APSD #32 handoff. Do not implement any target matrix item or
  modify historical/frozen material.
- Entities: EvidenceReceipt; evidence bundle; ReviewPacket/Findings/Verdict/
  GateDecision; ImplementationContract/Receipt; ExperimentContract;
  CapabilityProfile/resolver/discovery/first-run; activation
  backup/receipt/journal; SpecContract/readiness; DecisionRecord/glossary/ADR;
  DecisionFrontier; DomainProjection; DecisionContract/CorrectionProposal/
  replay; controlled-language/prose; bootstrap artifacts; eval and pdlc
  runs/metrics; validation layers (structural, cross-field semantic,
  contextual trust, policy/authority); tiered schema/strict-type target;
  semantic delta classifications; accepted glossary terms, candidates and
  rejected renames; Peritia-only APSD #32 handoff.
- Approach: Read the existing V2.22 inventory, current architecture/contracts/
  validators/tests/evidence, `rg`/file counts and fixture mappings at a pinned
  revision; build the matrix, semantic register and handoff; run the declared
  model-free gates; record limits truthfully; update only the three declared
  files.
- Structure: `docs/analysis/architecture/contract-semantic-refresh.md`,
  `docs/evals/contract-semantic-refresh.md`, this spec.
- Operations: Step 1 record revision/commands and enumerate families/files
  with exact counts. Step 2 write facts by family and explicit gaps. Step 3
  write the tiered matrix, semantic delta/glossary candidates and APSD #32
  handoff. Step 4 run gates and spec-check, update Results/status, commit
  locally without push.
- Norms: Model-free, read-only, deterministic; cite source paths; keep
  existing glossary terms authoritative; truthful observed-versus-unverified
  limits; no new runtime/schema/authority/policy claims; no APSD edits.
- Safeguards: Never edit files outside the declared set; never modify
  historical V2.22 evidence or frozen fixtures; never adopt tooling, build
  schemas/types, implement closure or touch APSD; never claim conformance,
  trust uplift or approval; stop and report a blocker rather than bypassing a
  constraint.
- Tests: Inventory completeness/count checks, tier assignment completeness,
  semantic classification and glossary preservation checks, APSD handoff
  source/regeneration/fixture-state checks, docs-assurance/evidence checks,
  selftest, spec-contract and spec-check.

## Results

Implemented as a read-only docs/evidence slice at pinned base
`bdccb0609c2b3360ad3b4e0fb42b8d5cf81b985b` (Node `v24.22.3`, npm `11.19.1`,
Git `2.56.1`, Darwin `27.2.0` arm64), changing only the three declared files:

- `docs/analysis/architecture/contract-semantic-refresh.md` — refreshed
  current-state inventory of the V2.22 A1–A13 families plus V2.22–V2.32
  additions (EvidenceReceipt, bundle, review, implementation, experiment,
  profile/activation, spec/decision/domain, controlled-language/prose,
  bootstrap, E3/frozen, eval/pdlc, store/query/context, assurance/review-ready)
  with exact paths, versions, owners, schema/TS status, fixtures/goldens,
  consumers, effect/trust boundaries, compatibility constraints and gaps;
  preserved historical V2.22 baseline; every listed family assigned to a tiered
  unadopted schema/strict-type proposal matrix (Tier 1/2/3 with rationale and
  revisit conditions); source/revision-linked semantic delta register with the
  nine classifications, confirmed-vs-hypothesis labels, #121 role mappings,
  `Evidence eligibility` vs candidate `receipt eligibility`, rejected/unresolved
  `fact` wording under `Observation`, preserved accepted glossary terms and
  separately listed glossary candidates; Peritia-only APSD #32 handoff with
  pinned revision, source/test paths, fixture states and uncovered gaps,
  model-free regeneration references, native trust differences, lossy/
  unsupported risks and sanitization/redaction constraints. No APSD repository
  edit, cross-project fixture manifest, interchange schema/fields or conformance
  claim.
- `docs/evals/contract-semantic-refresh.md` — exact read-only commands,
  observed results/counts, host/tool versions, gate results and honest limits.
- This spec — Results and `status: implemented` after gates passed.

Model-free gates observed in the worktree: `check-docs-assurance` exit 0
(7 docs, 2 SVG, 7 Mermaid, 0 errors/warnings); `check-evidence` exit 0
(6 documents, 0/0); `spec-contract` exit 0 (6 criteria, 24 obligations,
readiness no findings); `npm run --silent selftest` exit 0 (eval check 137
cases/135 runnable/2 manual; eval-lab 575, lib 811, bootstrap 90, staleness 7,
rust 4, typed 11 tests pass; sensor parity 2/2); `git diff --check` exit 0;
`spec-check --base HEAD~1` exit 0 (contract holds) on the committed three-file
change. `node_modules` was provisioned locally/offline for selftest only
(ignored; package/lock unchanged). No model/network/paid draw, code/schema/
contract/fixture/dependency/package/CI/policy/authority/history change or
glossary edit was made; no tier/mapping/candidate is adopted by this slice.
