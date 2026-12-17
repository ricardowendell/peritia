# Evaluation and promotion protocol (minimal shared slice)

Status: canonical minimal evaluation/promotion protocol for evaluation-dependent
slices (#99, #102, #95), established by `SPEC-0159` for the agreed #65
prerequisite. It is not a new runner, schema, measurement or promotion of any
capability, and it does not complete the broader #65 economics,
execution-selection or runner work.

Existing authorities remain in place: [`coverage.md`](coverage.md) is the case
and evidence inventory, [`evaluation-economics.md`](evaluation-economics.md)
records the model-free economics audit,
[`discriminating-cases.md`](discriminating-cases.md) records measured
separators, [`../analysis/discovery/protocol.md`](../analysis/discovery/protocol.md)
is the frozen discovery instrument, and
[`../product/value-and-evidence.md`](../product/value-and-evidence.md) is the
product measurement model. This page extracts their shared rules for reuse; it
does not duplicate historical inventories or rewrite prior results.

## Evaluation layers and claim boundaries

| Layer | What it covers | What it can claim | What it cannot claim |
| --- | --- | --- | --- |
| **E0** | Deterministic contract/predicate/unit tests, validators, fixtures, negative cases | The mechanism obeys its deterministic contract on the recorded inputs | Agent behavior, human usability, engineering outcome or general correctness |
| **E1** | Model-free replay, recorded transcript checks and deterministic staging/citation checks | Recorded artifacts replay/validate under the protocol and provenance rules | Live model/agent behavior or an engineering outcome |
| **E2** | Bounded semantic decisions and classifier/sensor measurements | The bounded decision instrument agrees/differs against its recorded oracle at the stated scope | Full skill behavior or general semantic judgment |
| **E3** | Full skill behavior on isolated cases and control arms | Behavior differs appropriately/specifically on the evaluated cases and recorded model/settings/host | Engineering outcome, aggregate superiority or unmeasured hosts/tasks |
| **E4** | Cross-skill workflows, real-task/outcome studies and human-reviewed sessions | Bounded outcome evidence for the pinned task, context, model/host/version/budget and oracle | Universal outcome claims or validation beyond the sample |

Always preserve the E0–E4 label with a result. Never substitute a lower layer
for routing, integration or outcome evidence. Conformance is not behavior and
behavior is not outcome. A deterministic pass is not a behavioral measurement,
and a model judge cannot rescue a failed deterministic result. Distinguish
historical, stale, contaminated, inconclusive and currently supported results.

## Arms, provenance, oracles and isolation

Every comparison records:

- matched baseline/control/candidate arms and the exact question each answers;
- pinned model/provider/settings, host, repository snapshot, context/task
  budget, skill/contract/oracle hashes and relevant tool versions;
- execution identity and grading identity (a regrade does not create a new
  execution; a changed oracle/grading rule does not inherit an old pass);
- the independent oracle and predeclared rubric/criteria frozen before
  confirmatory runs, including held-out/confirmatory status;
- isolation/cleanliness and leakage checks using existing runner/evidence
  tools, preserving the cleanliness/denied-draw distinction: denied-only
  attempts under an enforced boundary are not leaks or host reads and remain
  clean/visible with their `deniedDraws` count (a denied-only draw can still be
  scored per the existing evidence rules), while contaminated runs (successful
  corpus/host reads) and stale, missing, failed or aborted runs are not passes
  and remain visible with their reason;
- `unknown` for unavailable telemetry such as cost or missing aggregates; never
  coerce missing data to zero or to a pass.

Scripted/recorded simulations and live human/model sessions are different
evidence classes. Semantic quality/rubric coverage needs independent human
review where deterministic checks cannot decide; word counts or syntax scores
are proxies, not proofs.

## Draws and evidence classes

- **Screening:** 1–4 draws per arm. Useful for cheap exploration and deciding
  whether a candidate deserves confirmatory work; screening is never evidence
  for promotion and never a rate claim.
- **Evidence:** at least **five clean draws per arm** on matched cases under
  the recorded protocol, with the per-draw results and failing assertions
  preserved. For a new claim, fewer than five clean draws makes an arm/cell
  `unresolved`/`inconclusive`, not a separator or a rate. Explicitly recorded
  historical cells published under a prior ruling remain cited history with
  their recorded scope — for example `bootstrap-project-harness` #19's
  replay-based 5/5 vs 0/4 base recorded under SPEC-0047 — and are not precedent
  for new claims.
- Report per-case results, sample size, exclusions, order/counterbalancing,
  learning effects, uncertainty and any model/provider infrastructure failures.
  Small or synthetic samples do not support precision, generalization or
  superiority claims. Negative, inconclusive, stale and withdrawn results stay
  recorded; corrections use replay/history rather than silent rewrites.
- Reuse recorded evidence only when execution/grading identity and
  comparability support the claim; unknown identity or stale hashes require
  fresh evidence or an explicit unresolved label.

## Promotion, stop and retention

Before candidate runs, predeclare practical improvement criteria and critical
regression guards. Practical criteria are proposed thresholds until agreed by
the owning human; a regression guard includes loss of a critical decision,
critical obligation/guarantee, consent/authorization, no-unauthorized-write
property or other required safeguard. Compare per-case tradeoffs and Pareto
results across dimensions (effect, burden, latency, tokens/cost); do not
fabricate one aggregate score or hide negative cases in a mean.

A candidate that separates in screening may proceed to confirmatory/held-out
evaluation only as explicitly authorized. Promotion requires the owning human
decision at the applicable policy/issue/horizon gate; evaluation results never
promote automatically and never change a mandatory control. If results are
inconclusive, regressing or non-separating, iterate, narrow the claim or retain
the baseline. Never weaken or skip a mandatory control to make an evaluation
pass. Narrowing or retiring a control requires separate explicit authorization
and evidence that required guarantees remain enforced.

## Consumers and open remainder

- **#99 (discovery DX):** use this protocol for screening/evidence classes and
  promotion/stop criteria; maintainer dogfooding and model-free checks stay
  distinct from a budget-gated live comparison.
- **#102 (end-to-end journey evidence):** pin one journey and baseline/control,
  predeclare outcome criteria/regression guards and report per-case/unknown
  outcomes with the E0–E4 label.
- **#95 (exploratory evaluation):** freeze confirmatory criteria/tasks/oracle
  before runs, keep negative/inconclusive trials and make a human
  keep/compose/extend/do-not-add decision.

Broader #65 work remains open for a later authorized slice: targeted
case-selection/impact analysis, deeper execution-economics/cache scheduling and
runner optimization, corpus tagging at scale, and further economics tooling.
This protocol changes none of those mechanisms.
