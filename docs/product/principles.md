# Product principles

**Current emphasis:** small incremental decisions, low-friction capture, practical adoption and risk-proportionate assurance. Prefer existing tools and simple mechanisms; improve from observed engineering friction. Conformance evidence is not outcome evidence.

Status: proposed design baseline; existing repository policy and accepted ADRs
remain authoritative. On acceptance these principles guide product design, not
automatic execution authority.

| Principle | Design consequence |
| --- | --- |
| Outcome over mechanism | Name the engineering need and observable result before designing a capability. |
| Value before configuration | First useful interaction should need minimal setup. |
| Proportionality | Scale ceremony to activity, consequence and reversibility; never bypass mandatory controls. |
| Evidence over assertion | A model's confidence is not independent verification. |
| Intent continuity | Preserve obligations and REASONS; distinguish candidate, hypothesis and decision. |
| Composability | Do not require a fixed lifecycle or all capabilities. |
| Contextual expertise | Investigate the actual project; offer trade-offs rather than universal prescriptions. |
| Existing tools first | Reuse the consumer's stack and proven tools before creating replacements. |
| Honest degradation | Report unsupported, stale or unknown evidence, with recovery steps. |
| Human authority | Never infer consent or grant permissions from skill visibility. |
| Empirical improvement | Test alternatives, measure cost, simplify or retire ineffective mechanisms. |
| Portability | Keep the core independent of hosts, languages and optional domain extensions. |

A proposal should explicitly identify the affected principle, trade-off,
counterexample and validation method when it introduces a new contract, gate,
dependency or workflow requirement.
