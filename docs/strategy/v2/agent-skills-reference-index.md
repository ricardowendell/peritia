# Peritia V2 architectural reference index

Originally produced for the `agent-skills` project, these references now inform the Peritia V2 strategy. Consolidation of design discussions through 2026-12-15. These are proposed references, not an approved implementation backlog. Start with discriminating experiments and avoid implementing all target structures upfront.

| Document | Scope | Suggested first slice |
|---|---|---|
| [agent-skills-capability-reference.md](agent-skills-capability-reference.md) | General capability model, existing skills and lifecycle additions | Common evidence contract and independent code review |
| [bootstrap-capability-reference.md](bootstrap-capability-reference.md) | Evolutionary bootstrap and progressive harness | Inventory and plan-only activity-aware assessment |
| [executable-knowledge-coverage.md](executable-knowledge-coverage.md) | Prose-to-obligation-to-predicate traceability | Gold corpus and advisory candidate extraction |
| [capability-implementation-languages.md](capability-implementation-languages.md) | Polyglot implementation and protocol | Pure readiness evaluator comparison |
| [data-engineering-capability-extension.md](data-engineering-capability-extension.md) | Data product lifecycle and modernization | Local DuckDB transformation and independent oracle |
| [cross-harness-capability-management.md](cross-harness-capability-management.md) | Skill selection, profiles, distribution and readiness | Skillshare trial across three projects |
| [reconciliation.md](reconciliation.md) | Alignment of these proposals with roadmap #83, the V1.0 baseline and the existing implementation | Read before grooming any proposal |

## Shared architectural commitments

- Keep Peritia generic; domain extensions are optional.
- Reuse existing tools and portable contracts; preserve existing JS code.
- Separate knowledge, obligations, predicates, execution, evidence and authority.
- Bootstrap only the next useful activity; tighten based on evidence and risk.
- Skill visibility is independent of permissions and mandatory gates.
- NSDH may supply semantic intelligence but is not a required dependency.
- Validate one vertical slice before growing the infrastructure.

New documents are consolidations of prior discussion; references were not freshly verified and no tests or repository changes were made. The proposal bodies are kept as written; baseline corrections, label disambiguations, overlaps with roadmap #83 and the V1.0 state are recorded in [reconciliation.md](reconciliation.md). If older examples conflict with newer proposals, treat the disagreement as an architectural decision to resolve, not an automatic migration instruction.

## Product and service design synthesis

The proposed [product vision](../../product/vision.md), [product principles](../../product/principles.md), [service blueprint](../../product/service-blueprint.md) and [value and evidence model](../../product/value-and-evidence.md) synthesize these references for consumers and maintainers. They are an explicit proposed baseline; they do not replace detailed proposals, accepted ADRs, canonical [architecture rules](../../architecture.md), [capability value sheets](../../capabilities.md) or dispatch policy. The original reconciliation is historical; consult the roadmap and current CLI contract for shipped state.
