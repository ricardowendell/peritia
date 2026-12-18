# Diagram sources

The editable SVG [service blueprint](service-blueprint.svg) has its accessible
text equivalent in [service-blueprint.md](../product/service-blueprint.md). The
canonical product conceptual model is the editable SVG [product model](product-model.svg)
(D1), linked from [README](../../README.md); its accessible text equivalent is
kept in this owner document below and in the registry row.

Other diagrams use native Mermaid blocks in the document that owns the concept:
the capability model and system context/component architecture in the canonical
[architecture rules](../architecture.md), the evidence lifecycle in the
[evidence contract](../../contracts/evidence/README.md) and the consumer-facing
journeys in the [service blueprint](../product/service-blueprint.md). Capability
value sheets live in [docs/capabilities.md](../capabilities.md) and the skill
inventory is [`skills.index.json`](../../skills.index.json). The journey and
evidence matrices are maintained as accessible Markdown tables.

## Canonical source rule

Each diagram has exactly one canonical source, recorded in the registry below.
Use an editable static SVG under `docs/diagrams/` for the product conceptual
model and the service blueprint; use a native inline Mermaid block in the owning
document for system context, component architecture, the evidence lifecycle and
other flow/sequence/state diagrams that fit GitHub Markdown. Link to the
canonical source and its accessible text instead of copying a diagram or
duplicating its Mermaid block in another document. Registered Mermaid blocks
carry their canonical ID marker `%% diagram-id: <ID>`; registered SVGs carry the
editable source and accessible text referenced from the owner document. No
rendering dependency is required.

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
| D3 | Current component architecture | `docs/architecture.md` | `docs/architecture.md` | current | `docs/architecture.md#rules`; `docs/evals/architecture-core.md`; `ADR-0007`; `ADR-0008`; `scripts/lib/docs-assurance.test.mjs` | Edit the D3 Mermaid block in `docs/architecture.md` in place; keep the `%% diagram-id: D3` marker, current-vs-proposed split, legacy-exception arrows and registry row in sync. | Any change to repository layout, import direction, kernel rules, TypeScript capability paths or known legacy exceptions. | `docs/architecture.md` |
| D5 | Evidence lifecycle | `contracts/evidence/README.md` | `contracts/evidence/README.md` | current | `contracts/evidence/README.md`; `ADR-0002`; `ADR-0009`; `scripts/lib/docs-assurance.test.mjs` | Edit the D5 Mermaid block in `contracts/evidence/README.md` in place; keep the `%% diagram-id: D5` marker, authority/gate boundary text and registry row in sync. | Any change to the evidence contract, review gate or enforced boundary, freshness/relevance/lineage rules or ADR-0009 limits. | `contracts/evidence/README.md` |
| BP | Service blueprint (target state) | `docs/product/service-blueprint.md` | `docs/diagrams/service-blueprint.svg` | proposed | `docs/product/service-blueprint.md`; `docs/product/vision.md`; `SPEC-0186`; `scripts/lib/docs-assurance.test.mjs` | Edit `docs/diagrams/service-blueprint.svg` directly and keep the `docs/product/service-blueprint.md` text equivalent, tables and registry row in sync. | Any change to service categories, consumer journeys, touchpoints or availability claims. | `docs/product/service-blueprint.md` |
