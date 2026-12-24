# Diagram sources

The editable SVG [service blueprint](service-blueprint.svg) has its accessible
text equivalent in [service-blueprint.md](../product/service-blueprint.md). The
canonical product conceptual model is the editable SVG [product model](product-model.svg)
(D1), linked from [README](../../README.md); its accessible text equivalent is
kept in this owner document below and in the registry row.

Other diagrams use native Mermaid blocks in the document that owns the concept:
the capability model, system context (D2), component architecture (D3), domain
context map (D4) and actual dependency view (D8) in the canonical
[architecture rules](../architecture.md), the evidence lifecycle (D5) in the
[evidence contract](../../contracts/evidence/README.md), the activation state
machine (D6) in the [activation protocol](../analysis/profiles/activation.md)
and the consumer-facing journeys in the
[service blueprint](../product/service-blueprint.md). Capability
value sheets live in [docs/capabilities.md](../capabilities.md) and the skill
inventory is [`skills.index.json`](../../skills.index.json). The journey and
evidence matrices are maintained as accessible Markdown tables.

## Canonical source rule

Each diagram has exactly one canonical source, recorded in the registry below.
Use an editable static SVG under `docs/diagrams/` for the product conceptual
model and the service blueprint; use a native inline Mermaid block in the owning
document for system context, component architecture, domain context map,
evidence lifecycle, activation state machine, actual dependency view and other
flow/sequence/state diagrams that fit GitHub Markdown. Link to the canonical
source and its accessible text instead of copying a diagram or duplicating its
Mermaid block in another document. Registered Mermaid blocks carry their
canonical ID marker `%% diagram-id: <ID>`; registered SVGs carry the editable
source and accessible text referenced from the owner document. No rendering
dependency is required.

## D1 accessible text equivalent

D1 shows the Peritia product model as a five-step canonical flow, not a service
blueprint:

1. **Human intent and authority** — developer or maintainer supplies the goal,
   scope, trusted authority and approvals. Semantic judgment and symbolic
   decisions start here; tools receive no authority.
2. **Agent knowledge and symbolic contracts** — skills and judgment, plus specs,
   ADRs, glossary and review/evidence contracts carrying obligations, scope and
   provenance (without claiming semantic equivalence).
3. **Applicable checks and observations** — deterministic checks, sensors and
   observed execution; read-only by default. Missing, stale or unknown facts
   resolve to unknown or incomplete, never a silent pass.
4. **Evidence** — observations, predicate results, receipts, freshness and
   lineage. Structural validity never grants trust, current-subject match or
   authority.
5. **Decision and feedback** — the caller decides and approves; findings feed
   back to intent, knowledge and checks. Assessment is advisory; enforced gate
   exits stay explicit caller policy.

An optional risk-proportional path (dashed arrow) lets low-risk work skip
optional ceremony such as a new contract; applicable obligations, checks,
security and caller authority are never skipped. Effects are read-only by
default; writes, paid/model calls and network happen only on explicit caller
action. The legend in the SVG records the semantic, symbolic-contract,
deterministic-observation, evidence and effect meanings.

## Registry

Every canonical diagram is registered here with its owner document, canonical
source, current-or-proposed status, underlying model/ADR/test reference,
regeneration method and review trigger.

| ID | Title | Owner | Source | Status | Underlying model / ADR / test / commit | Regeneration / update | Review trigger | Accessible text |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D1 | Product conceptual model | `docs/diagrams/README.md` | `docs/diagrams/product-model.svg` | current | `SPEC-0186`; `docs/architecture.md#capability-model`; `README.md#how-it-works`; `scripts/lib/docs-assurance.test.mjs` | Edit `docs/diagrams/product-model.svg` directly; keep title/desc, at most 7 major nodes, the legend and the accessible text in this document and README in sync. | Any change to product capabilities, intent/authority, checks/observations, evidence or the decision loop. | `docs/diagrams/README.md` |
| D2 | System context (C4-style) | `docs/architecture.md` | `docs/architecture.md` | current | `docs/architecture.md#context`; `ADR-0007`; `ADR-0008`; `scripts/lib/docs-assurance.test.mjs` | Edit the D2 Mermaid block in `docs/architecture.md` in place; keep the `%% diagram-id: D2` marker, legend and registry row in sync. | Any new documented host, integration, CLI surface, external boundary or network/model default change. | `docs/architecture.md` |
| D3 | Current component architecture | `docs/architecture.md` | `docs/architecture.md` | current | `docs/architecture.md#rules`; `docs/evals/architecture-core.md`; `SPEC-0199`; `SPEC-0200`; `SPEC-0201`; `SPEC-0202`; `SPEC-0204`; `SPEC-0208`; `SPEC-0209`; `SPEC-0223`; `SPEC-0224`; `SPEC-0225`; `SPEC-0228`; `SPEC-0230`; `SPEC-0231`; `SPEC-0234`; `SPEC-0235`; `SPEC-0236`; `docs/evals/cli-evidence-migration.md`; `docs/evals/evidence-bundle.md`; `docs/evals/evidence-assurance.md`; `docs/evals/evidence-review-ready.md`; `docs/evals/evidence-semantic-projection.md`; `docs/evals/spec-contract-migration-pilot.md`; `docs/evals/implementation-schema-parity.md`; `docs/evals/decision-frontier-migration.md`; `docs/evals/domain-projection-migration.md`; `docs/evals/decision-families-migration.md`; `ADR-0007`; `ADR-0008`; `ADR-0011`; `ADR-0015`; `scripts/lib/docs-assurance.test.mjs`; commit `006cb95` + SPEC-0223/SPEC-0224/SPEC-0225/SPEC-0228/SPEC-0230/SPEC-0231/SPEC-0234/SPEC-0235/SPEC-0236 changes | Edit the D3 Mermaid block in `docs/architecture.md` in place; keep the `%% diagram-id: D3` marker, typed pure-capability versus explicit-adapter layout (including evidence bundle, assurance projection, review-ready projection, semantic projection/closure, the decisions decision-contract, correction-proposal, decision-replay, decision-frontier, domain-projection and glossary owners behind their compatibility wrappers and the decision-integrity glossary delegation, the typed spec contract behind its compatibility wrapper and the typed implementation-contract owner behind its compatibility wrapper with additive receipt artifact types; the typed capability list includes decisions/{decision-contract,correction-proposal,decision-replay,decision-frontier,domain-projection,glossary}, review-ready and semantic-projection), current-vs-proposed split, legacy/debt arrows, accessible text and registry row in sync. | Any change to repository layout, import direction, kernel rules, TypeScript capability/adapter/CLI paths, evidence bundle/assurance/review-ready/semantic projection boundary, spec-contract typed owner/compatibility wrapper, decision-contract/correction-proposal/decision-replay typed owners/compatibility wrappers, decision-frontier typed owner/compatibility wrapper, domain-projection/glossary typed owner/compatibility wrapper or decision-integrity glossary delegation, implementation-contract typed owner/compatibility wrapper or receipt artifact types, runtime dependency confinement or known legacy/debt exceptions. | `docs/architecture.md` |
| D4 | Domain context map (analytical contexts) | `docs/architecture.md` | `docs/architecture.md` | current | `docs/analysis/evidence/domain-context-map.md`; `docs/evals/evidence-domain-map.md`; `docs/evals/evidence-bundle.md`; `docs/evals/evidence-assurance.md`; `SPEC-0204`; `SPEC-0223`; `SPEC-0224`; `SPEC-0225`; `docs/evals/evidence-review-ready.md`; `ADR-0002`; `ADR-0009`; `ADR-0010`; `ADR-0015`; `scripts/lib/docs-assurance.test.mjs`; commit `08e0e44` + SPEC-0223/SPEC-0224/SPEC-0225 changes | Edit the D4 Mermaid block in `docs/architecture.md` in place; keep the `%% diagram-id: D4` marker, actual-vs-proposed labels (bundle export/inspect, deterministic assurance projection/CI exemplar and review-ready projection/external template actual; #119 import/archive/live external-native integration and #70 proposed), caller-authority/effect boundaries, accessible text and registry row in sync; the #121 domain context map remains source reference, not a second diagram source. | Any change to evidence, verification, assurance or supporting contexts, typed capability/adapter ownership, evidence bundle/assurance projection boundary, authority/effect boundaries, store/query boundaries or proposed #119 follow-ups/#70 items. | `docs/architecture.md` |
| D5 | Evidence lifecycle | `contracts/evidence/README.md` | `contracts/evidence/README.md` | current | `contracts/evidence/README.md`; `docs/analysis/evidence/lifecycle-inventory.md`; `docs/evals/evidence-bundle.md`; `docs/evals/evidence-assurance.md`; `SPEC-0200`; `SPEC-0201`; `SPEC-0202`; `SPEC-0204`; `SPEC-0223`; `SPEC-0224`; `SPEC-0225`; `SPEC-0231`; `docs/evals/evidence-review-ready.md`; `docs/evals/evidence-semantic-projection.md`; `ADR-0002`; `ADR-0009`; `ADR-0010`; `ADR-0015`; `scripts/lib/docs-assurance.test.mjs`; commit `6ed3790` + SPEC-0223/SPEC-0224/SPEC-0225/SPEC-0231 changes | Edit the D5 Mermaid block in `contracts/evidence/README.md` in place; keep the `%% diagram-id: D5` marker, typed contract/store/context/bundle/assurance-projection/review-ready/semantic-projection/collector/gate boundaries, explicit export versus read-only inspection/projection, separate assessment/enforced exits, authority/lineage text, accessible text, semantic projection/closure contract tables and registry row in sync. | Any change to the evidence contract, typed contract/eligibility/store/context/bundle/assurance projection modules, semantic projection/closure contract or fixture, collector or store/bundle adapters, review assessment/enforced boundary, freshness/relevance/lineage rules, bundle export/inspection, assurance projection/CI exemplar, review-ready projection/external template or ADR-0009/ADR-0010/ADR-0015 limits. | `contracts/evidence/README.md` |
| D6 | Activation state machine | `docs/analysis/profiles/activation.md` | `docs/analysis/profiles/activation.md` | current | `docs/analysis/profiles/activation.md`; `SPEC-0176`; `SPEC-0182`; `SPEC-0183`; `SPEC-0199`; `SPEC-0204`; `ADR-0010`; `docs/evals/activation-recovery-protocol.md`; `scripts/lib/docs-assurance.test.mjs`; commit `6ed3790` | Edit the D6 Mermaid block in `docs/analysis/profiles/activation.md` in place; keep the `%% diagram-id: D6` marker, exact-digest/approval/lock guards, journal phases, observed restoration versus recovery-required, drift/interruption/unknown refusals, accessible text and registry row in sync. | Any change to activation apply/rollback states or transitions, guards, lock/journal/durability semantics, recovery/refusal behavior or caller approval authority. | `docs/analysis/profiles/activation.md` |
| D8 | Actual dependency view | `docs/architecture.md` | `docs/architecture.md` | current | `docs/architecture.md`; `docs/evals/evidence-context-decomposition.md`; `docs/evals/cli-evidence-migration.md`; `docs/evals/evidence-bundle.md`; `docs/evals/evidence-assurance.md`; `docs/evals/spec-contract-migration-pilot.md`; `docs/evals/implementation-schema-parity.md`; `.dependency-cruiser.mjs`; `src/kernel`; `src/capabilities`; `src/adapters`; `src/cli`; `scripts/lib/typescript-migration-rules.test.mjs`; `scripts/lib/evidence-adapter-domains.test.mjs`; `scripts/lib/docs-assurance.test.mjs`; `SPEC-0204`; `SPEC-0208`; `SPEC-0209`; `SPEC-0223`; `SPEC-0224`; `SPEC-0225`; `SPEC-0228`; `SPEC-0230`; `SPEC-0231`; `SPEC-0234`; `SPEC-0235`; `SPEC-0236`; `docs/evals/evidence-review-ready.md`; `docs/evals/evidence-semantic-projection.md`; `docs/evals/decision-frontier-migration.md`; `docs/evals/domain-projection-migration.md`; `docs/evals/decision-families-migration.md`; commit `006cb95` + SPEC-0223/SPEC-0224/SPEC-0225/SPEC-0228/SPEC-0230/SPEC-0231/SPEC-0234/SPEC-0235/SPEC-0236 changes; `dependency-cruiser@18.9.1`; `@swc/core@1.16.31` | Re-run `npm run --silent boundaries` at the recorded baseline commit, update the collapsed D8 Mermaid block, counts/provenance (194 modules, 607 dependencies), accessible text and this row in the same bounded change; never invent graph counts or present proposed migrations as shipped. | Any import-graph, boundary-rule, runtime dependency, module-layout, debt-edge, evidence bundle/assurance/review-ready/semantic projection module, spec-contract typed owner/compatibility wrapper, decision-contract/correction-proposal/decision-replay typed owners/compatibility wrappers, decision-frontier typed owner/compatibility wrapper, domain-projection/glossary typed owner/compatibility wrapper or decision-integrity glossary delegation, implementation-contract typed owner/compatibility wrapper or provenance baseline change. | `docs/architecture.md` |
| BP | Service blueprint (target state) | `docs/product/service-blueprint.md` | `docs/diagrams/service-blueprint.svg` | proposed | `docs/product/service-blueprint.md`; `docs/product/vision.md`; `SPEC-0186`; `scripts/lib/docs-assurance.test.mjs` | Edit `docs/diagrams/service-blueprint.svg` directly and keep the `docs/product/service-blueprint.md` text equivalent, tables and registry row in sync. | Any change to service categories, consumer journeys, touchpoints or availability claims. | `docs/product/service-blueprint.md` |
