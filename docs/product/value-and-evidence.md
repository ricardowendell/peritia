# Value and evidence

Status: proposed product measurement baseline; not a change to evaluation policy.

| Evidence dimension | Question | Method |
| --- | --- | --- |
| Conformance | Does the mechanism obey its contract? | Unit, property, mutation, negative and compatibility checks |
| Behaviour | Does the agent act differently and appropriately? | Isolated A/B, held-out cases, routing and abstention |
| Engineering outcome | Is the result better? | Independent oracle, defect/rework comparison, real tasks |
| Consumer experience | Is it economical and usable? | Time to first value, intervention, latency, cost |

Preserve the existing evaluation harness, replay, isolation and provenance.
A deterministic pass is not a behavioural measurement; a behavioural separator
is not necessarily an engineering outcome. A model judge cannot rescue failed
deterministic evidence. Distinguish historical, stale, contaminated,
inconclusive and currently supported results.

## Public claims

Report capability/skill version, model, scenario, comparison arm, numerator and
denominator, cost/time when available, oracle and limitations. Link to the
actual evidence. Avoid generalizing from small or synthetic samples. Do not
convert a missing result into a pass or silently discard negative results.

## Evaluation economics

Run model-free conformance and replay frequently. Screen discriminating cases
before larger comparisons, freeze the protocol and independent oracle, and
use explicit budgets. Measure outcome-level dogfooding selectively. Reuse
recorded evidence only when its identity and comparability support the claim.
Retire non-discriminating cases or narrow claims; never relax a mandatory
control to make an evaluation pass.

## Outcome scorecard

Track defects found/escaped, obligations lost, architecture violations,
time-to-accepted-change, rework, human interventions, model/tool cost,
verification latency and unnecessary blocking. Do not collapse the dimensions
into one score. Establish thresholds from real baselines.

## Promotion

A capability can be authored, conformance-tested, behaviourally supported or
outcome-supported; availability and evidence maturity are separate. Promotion
requires the appropriate evidence and maintainer decision. Revisit stale
claims when implementation, oracle or environment changes. The shared minimal
protocol for evaluation layers, clean draws and promotion/stop rules is
[`evaluation-protocol.md`](../evals/evaluation-protocol.md).

Sources: [capability value sheets](../capabilities.md), [coverage](../evals/coverage.md), [V2 capability reference](../strategy/v2/agent-skills-capability-reference.md),
[evidence inventory](../strategy/v2/evidence-inventory.md) and [roadmap](../roadmap.md).
