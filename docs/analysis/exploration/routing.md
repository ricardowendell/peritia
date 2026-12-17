# Exploratory activity contracts and adaptive routing (SPEC-0169 / #92)

Status: model-free design contract for `V2.18.0`. This document composes
existing capabilities only; it adds no skill, executable, runner, schema,
mandatory lifecycle or authority. It uses the accepted glossary terms
**Exploratory activity** and **Exploration disposition** and keeps them distinct
from bootstrap **ProjectActivity**, **Hypothesis** and **Risk overlay**.

## Purpose and boundary

Exploratory work needs enough structure to learn defensibly and enough
proportionality to avoid production ceremony. This contract defines:

- five **Exploratory activity** intents (`prototype`, `PoC`, `spike`,
  `experiment`, `durable work`) and a sixth routing scenario, `sensitive
  prototype`, where a prototype carries a **Risk overlay**;
- four independent dimensions — activity, durability, risk and evidence rigor —
  with mixed activities allowed;
- the minimal **question / scope / criteria / budget / disposition** contract
  and optional `L0`–`L3` depth;
- how existing capabilities compose for each scenario, what they do not do, and
  when no artifact or skill is warranted at all;
- explicit unknowns, stop rules, safety/authorization boundaries and the
  distinction between **readiness to explore** and **readiness to ship**;
- routing examples and negative fixtures.

This is guidance and routing, not a gate implementation. Existing repository
policy, human authority, security rules and required safeguards remain in
force. A disposable label never waives them.

## Activity, durability, risk and evidence rigor are independent

`Exploratory activity` names the primary intent of the work; it does not choose
the controls, artifact size or validation depth by itself. A prototype can carry
sensitive data; a spike can produce a durable decision; an experiment can use
only throwaway code while its evidence must be reproducible.

| Dimension | What it answers | Values / questions | Not determined by |
| --- | --- | --- | --- |
| **Activity** | What are we primarily trying to learn or deliver? | `prototype` (value/usability), `PoC` (feasibility), `spike` (uncertainty), `experiment` (hypothesis), `durable work` (reliable delivery). Mixed values are allowed (for example a `PoC` that is also a `spike`, or a `prototype` with a durable promotion target). | Lifecycle phase, document names, time spent, or the words "throwaway" / "temporary". |
| **Durability** | How long must the result or behavior survive? | `ephemeral` (observed then discarded), `retain evidence`, `promotable slice`, `durable behavior`. | The activity label. A "prototype" that changes persistent data or production behavior has durable consequences. |
| **Risk** | Which applicable risk overlays are `present`, `absent` or `unknown`? | Existing **Risk overlay** conditions, including `sensitive_data`, `destructive_operations` and `external_consumers`; missing answers are `unknown`, never `absent`. | Disposable status, local-only assumption, or confidence. Safety and authorization are never waived by disposable status. |
| **Evidence rigor** | What observation is strong enough for the decision being made? | Optional depth `L0`–`L3` below, chosen per claim: quick observation, structured brief/findings, controlled baseline/oracle, or held-out/replication/uncertainty. | Activity name. A feasibility claim based on measured latency may need `L2`; a usability look may need only `L0`/`L1`. |

Mixed activities are routed as a vector; do not collapse them into one label.
For example, "prototype a UI with real customer data to decide whether to
promote it" is `prototype + sensitive_data: present + durability: promotable
slice + evidence rigor L1/L2`. The prototype portion can be lightweight; the
sensitive-data and promotion portions keep their mandatory safeguards.

## Minimal contract: question, scope, criteria, budget, disposition

Record only the fields that bound the work. They may live inline in the
conversation for `L0` or in one brief/findings note for `L1`–`L3`; do not create
an empty document template just to hold them. If the work is clear, low-risk and
reversible, the direct path records only what is needed to proceed and no new
file is required.

| Field | What to record | When it matters most |
| --- | --- | --- |
| **Question** | The user intent and the specific uncertainty, feasibility, value, hypothesis or delivery outcome. Keep a **Hypothesis** visibly unconfirmed. | Every route; experiments state a falsifiable hypothesis. |
| **Scope** | Bounded files, systems, data, users, environment and allowed side effects; what is explicitly excluded. | Any action beyond local reversible observation; sensitive data; destructive or external effects. |
| **Criteria** | What observation would answer the question: usability observation, feasibility result, decision-changing finding, predeclared pass/fail criterion, oracle or expected behavior. | Any claim beyond a quick look; always predeclare for an experiment or performance PoC. |
| **Budget** | Time box, attempt limit, cost/data-volume envelope and the **stop rule** when exhausted or inconclusive. | Bounded exploration; spikes and experiments; any open-ended investigation. |
| **Disposition** | Explicit outcome — `discard`, `iterate`, `retain evidence` or `promote` — with scope, owner, rationale/provenance and applicable authority. Promotion requires explicit authorization and durable readiness; rejected findings stay preserved; nothing promotes automatically. | At every stop; required before calling a result retained or promoting any slice. |

### Explicit unknowns, stop rules and safety

- **Preserve unknowns.** Label what repository evidence does not establish as
  `unknown`; never convert an unknown, assumption or **Hypothesis** into a
  confirmed fact or `absent` risk without evidence. Ask only a blocking
  question — one that changes action, safety or disposition — and prefer
  repository inspection first.
- **Low-risk direct path.** A clear, local, reversible observation with no
  material ambiguity, risk or external effect is answered directly: no
  interview, spec, prompt, ADR or document scaffolding. The result still gets
  an explicit disposition (often `discard` or `iterate`).
- **Stop rules.** Stop when the criteria are met, the budget is exhausted, a
  blocking unknown or risk appears, the user stops, or the work turns durable.
  On stop, record unresolved blockers and the disposition; never present an
  exhausted or inconclusive probe as a confirmed result. Cleanup or deletion
  stays within authorized scope and approved paths; do not treat disposition as
  cleanup permission or promotion.
- **Safety and authorization first.** Determine applicable risk overlays before
  acting on real data, destructive operations, external consumers, secrets,
  production systems or permissions. Use the existing bootstrap **Risk
  overlay** tri-state: `present` applies its mandatory safeguard, `unknown`
  produces a focused question and conservative restriction, and `absent`
  needs evidence. Explicit authorization is required for side effects,
  sensitive-data access, destructive operations and promotion. Disposable
  status changes none of this.

## Optional depth L0–L3

Depth is chosen to support the claim, not to advance through mandatory stages.
Skip up or down as the question, risk and unknowns require. These are not
profiles and never create empty scaffolding.

| Depth | Use when | Minimal record | Evidence/oracle expectation | Typical route |
| --- | --- | --- | --- | --- |
| **L0 — quick observation** | A quick, low-risk, reversible look answers the question (for example UI usability with fake data or a local script). | Inline answer; no new document required. | What was observed and any limit; no formal oracle. | Direct path or `find-blind-spots` only if a blocking micro-decision appears. |
| **L1 — structured brief/findings** | A bounded PoC, spike, sensitive prototype or exploration needs shared scope and findings. | One brief/findings record (conversation note or existing destination) with the minimal fields; retained only when useful or required by disposition. | Explicit criteria and what was observed; unknowns kept visible. | Existing `find-blind-spots` for blocking questions; bootstrap risk overlay when risk is present/unknown. |
| **L2 — controlled baseline/oracle** | A feasibility, performance, experiment or risk claim needs comparison or reproducible observation. | Brief plus predeclared criteria, baseline and oracle (or explicit oracle substitute) before the run; findings and disposition afterwards. | Frozen criteria/oracle/budget before running; negative, inconclusive and failed observations retained. | Existing `find-blind-spots` for blocking questions; evaluation protocol for claim boundaries; `groom-backlog` only if promoting a durable slice. |
| **L3 — held-out/replication/uncertainty** | A generalization, reliability or durable-delivery claim extends beyond one observation. | L2 record plus held-out split, replication or uncertainty/limitation analysis as relevant. | Evidence of stability/generalization and stated uncertainty; cannot be inferred from a single `L2` run. | Durable composition below plus existing evidence/evaluation protocol; promotion remains an explicit human gate. |

## Existing capability composition

Use these shipped capabilities as they are. Do not add a new skill, wrapper
engine, experiment runner or mandatory PDLC/NSDH/Tessere flow.

| Existing capability | Use in exploratory work | Do not use it for | Boundary it preserves |
| --- | --- | --- | --- |
| `find-blind-spots` | Resolve material, blocking micro-decisions one proposition at a time; repository grounding; low-risk direct path; handoff distinguishes ready to explore from ready to implement. | Interviewing a clear low-risk change; producing specs or files. | Writes no files; one atomic question per turn; candidate/hypothesis/decision separation and consent rules. |
| Bootstrap docs/readiness **Risk overlay** and readiness checks (`bootstrap-project-harness`) | Check applicable risk conditions as tri-state, surface unknown-risk questions/restrictions and activity-scoped readiness/gaps; expose documentation readiness. | Granting execution/merge authority; inferring risk absent; applying changes without authorization. | `present`/`absent`/`unknown`; `unknown` is never `absent`; readiness is not authorization. |
| `groom-backlog` | Turn a durable or promotable slice into a spec with scope, acceptance criteria and applicable safeguards. | Quick prototype/PoC/spike observation that will be discarded or kept only as evidence; creating a spec for empty ceremony. | Updates existing spec first; preserves open questions; spec must be ready for durable implementation. |
| `write-implementation-prompt` → `implement-from-prompt` | Author the executable prompt and implement only when durable scope is warranted. | Coercing exploratory probes into TDD/durable delivery; experiments needing only measurement. | Prompt requires ready spec; exact scope; safeguards; evidence-bound closeout; no silent scope growth. |
| Existing evidence/evaluation protocol (`docs/evals/evaluation-protocol.md`) | Label claim boundaries (`E0`–`E4`), predeclare criteria/regression guards, preserve negative/inconclusive results, keep promotion human-gated. | Replacing the model-free experiment contract/verifier (#93) or disposition protocol (#94); making paid/live claims without authorization. | Evidence layer must match claim; no superiority or behavior claim from design evidence; human promotion gate. |
| `record-decision` (offer only) | Offer to record a real accepted human trade-off with alternatives and authority. | Recording candidates, hypotheses, trivial or reversible local choices. | Never writes ADR/glossary automatically; no invented rationale or owner. |

## Routing matrix and worked examples

Route in this order, as a decision procedure rather than a lifecycle:

1. Check safety/authorization and applicable **Risk overlay**s first; resolve or
   restrict blocking unknown risk before touching real data or side effects.
2. Classify the activity vector: activity, durability, risk, evidence rigor.
3. Choose the lowest optional depth that supports the claim; skip to a higher
   depth only when risk, uncertainty or the decision requires it.
4. Compose only the existing capabilities needed; use the direct path when it
   applies; ask only blocking questions.
5. Record the minimal required fields inline or in one note; create no empty
   document scaffolding; preserve unknown/stop rules.
6. End with an explicit **Exploration disposition** and state whether the result
   is ready to explore, ready to learn, or ready to ship.

| Scenario | Activity / durability / risk / rigor (default) | Suggested depth (optional) | Minimal existing composition | Minimal record | Stop and disposition boundary |
| --- | --- | --- | --- | --- | --- |
| **1. Quick reversible prototype** | `prototype` / likely ephemeral / risks absent / `L0` or `L1` | `L0` inline; `L1` brief only if shared | Direct path; `find-blind-spots` only for a blocking decision; no spec/prompt. | Inline fields, findings optionally in conversation; no new doc required. | Stop after observation; disposition `discard` or `iterate`; ready to explore, not ship. |
| **2. Technical PoC** | `PoC` (possibly mixed with `spike`) / ephemeral or retain evidence / risks absent or evaluated / `L1`, `L2` if measured claim | `L1`; `L2` for performance/feasibility oracle | Direct or `find-blind-spots` for blocking question; bootstrap overlay only if risk; no durable spec unless promoting. | One brief/findings note if retained, with question/scope/criteria/budget/disposition. | Stop at feasibility criterion or budget; disposition `discard`, `iterate`, `retain evidence` or `promote` (requires durable route). |
| **3. Spike** | `spike` / ephemeral or retain evidence / risks absent unless touched / `L1` | `L1` time-boxed brief/findings; `L2` only if evidence contested | Direct reasoning/code probe; `find-blind-spots` only if a blocking decision changes the probe. | Time-box and stop rule recorded inline or in one note; findings and unknowns. | Stop at budget even if uncertain, explicitly; `discard` or `retain evidence` (including negative findings). |
| **4. Controlled experiment** | `experiment` / ephemeral or retain evidence / risks evaluated / `L2`, `L3` if generalizing | `L2` baseline/oracle; `L3` held-out/replication when claim broader | Existing evaluation protocol; `find-blind-spots` for blocking criteria question; bootstrap overlay if risk; no new runner. | One brief/findings record with hypothesis, scope, predeclared criteria/oracle, budget, raw observations and disposition. | Predeclare criteria/oracle/budget before run; inconclusive/negative retained; `discard`, `iterate` or `retain evidence`; no auto-promotion. |
| **5. Durable feature** | `durable work` / durable behavior / risks evaluated (`unknown` never absent) / `L2` or `L3` | `L2`/`L3` as required by durability and risk | `find-blind-spots` blocking questions; bootstrap risk/readiness overlay; `groom-backlog` spec+AC; `write-implementation-prompt` → `implement-from-prompt`; existing review/evidence. | Existing durable spec and prompt only; no separate exploratory report required unless evidence merits it. | Ready to explore is separate from ready to ship; ship requires durable readiness, safeguards and explicit promotion/merge authority; disposition `promote`. |
| **6. Sensitive prototype** | `prototype` plus risk overlay (for example `sensitive_data: present`, `destructive_operations: unknown`, `external_consumers: absent`) / ephemeral or retain evidence / mandatory overlay / `L1` or `L2` | `L1`/`L2` plus risk overlay | Bootstrap risk overlay first (questions/restrictions); `find-blind-spots` for a blocking risk/data question; minimal direct probe; `groom-backlog` only for durable promotion. | One brief/findings note plus the risk-triggered safeguard provided by the existing bootstrap contract when its provider is absent; no generic docs skeleton. | Unauthorized data access/side effect stops the route; blocking unknown risk stays restricted; disposable label cannot waive safeguards; `discard`/`iterate`/`retain evidence`; `promote` requires durable readiness and explicit authorization. |

Worked route examples (the minimal fields are recorded inline unless a note is
named):

- **Quick reversible prototype** — "Make a fake-data settings screen to see if
  the layout is understandable." Repo inspection establishes local UI,
  reversible change, risks absent. Route: direct path, `L0`, no spec/prompt/ADR,
  no new doc; criteria is observed usability, budget is one session, disposition
  `discard` or `iterate`. No question is asked because the repository and
  request answer what is needed.
- **Technical PoC** — "Can the existing parser handle the new log format within
  the stated latency budget?" Route: `L1` brief with feasibility criteria and
  time box; if latency is the claim, `L2` with a predeclared baseline/oracle and
  measured observations in one findings note; no durable spec unless a
  promotable slice is requested. Disposition `retain evidence` or `promote` only
  through the durable route.
- **Spike** — "Two days to find which of two libraries creates the real
  integration risk." Route: `L1` time-boxed brief; one blocking question only if
  the success criterion is absent from the request/repo; stop at the time box
  even with open uncertainty; keep negative findings with `retain evidence`.
- **Controlled experiment** — "Test whether batching reduces p95 latency under
  the repository workload." Route: `L2`; hypothesis, baseline, oracle,
  predeclared pass/fail criteria and budget frozen before observation; one
  findings record; inconclusive or negative results are retained; no new runner
  or deduplicated evidence store is introduced. `L3` only when a broader
  generalization/replication claim is made.
- **Durable feature** — "Add persistent team invitations with role checks."
  Route: classify as durable behavior, evaluate risk overlays, ask only blocking
  micro-decisions through `find-blind-spots`, use `groom-backlog` for the
  spec/AC and `write-implementation-prompt` → `implement-from-prompt` for
  delivery; readiness to explore is not readiness to ship; promotion/merge
  requires explicit authority.
- **Sensitive prototype** — "Prototype a summarizer using real support
  transcripts." Route: prototype intent stays lightweight, but risk overlay is
  mandatory: `sensitive_data: present` requires the safeguard (for example the
  bootstrap contract's safeguard path when absent), `destructive_operations:
  unknown` yields a focused question and restriction, `external_consumers:
  absent` only after checking. A blocking micro-decision covers the data/access
  scope; explicit authorization is required before access; one brief/findings
  note records observations and disposition.

## Readiness to explore versus readiness to ship

These are different claims with different authorities.

| Question | **Readiness to explore** | **Readiness to ship** |
| --- | --- | --- |
| What is established? | The question, scope, criteria, budget, stop rule and unknowns are explicit enough for a bounded, authorized probe; applicable safety/risk restrictions for the probe are known or restricted; a disposition path is agreed. | Every applicable durable requirement and mandatory safeguard is established with current evidence; durable spec/AC, implementation, verification, review/evidence conditions and risk overlays are satisfied. |
| What artifacts are needed? | None or one minimal brief/findings note; inline fields are valid for `L0`; no empty scaffolding. | Existing durable artifacts required by repository policy (for example ready spec, prompt, tests, review/evidence receipts); exploratory artifacts are not production assets by default. |
| What authority exists? | Permission for the bounded probe and its side effects only; no permission to promote, merge or bypass policy. | Explicit promotion/merge authority where required; exploratory success never promotes automatically and never converts artifacts into production assets. |
| What is still allowed? | Open unknowns, bounded uncertainty, negative findings, stopping early and choosing `discard`/`iterate`/`retain evidence`. | No unresolved blocking question, mandatory gap, unknown risk treated as absent, or missing authorization; promotion preserves rejected findings and follows the approved path. |

## Negative fixtures

These cases show when a route is wrong or when a label cannot waive risk. They
are paper fixtures for review and walkthrough, not executable tests; the
model-free outcomes are recorded in
[`docs/evals/exploratory-routing.md`](../../evals/exploratory-routing.md).

| Fixture | Wrong behavior | Detection rule | Required adaptive response |
| --- | --- | --- | --- |
| **NF-1 — durable behavior mislabeled disposable** | A change to persistent data, permissions or production behavior is called a "prototype" to skip durable safeguards. | Durable consequence, `external_consumers`/`destructive_operations`/`sensitive_data` risk, or promotion target is present despite the label. | Keep prototype label only for bounded observation; route the durable portion through durable readiness and risk safeguards before shipping; do not discard or promote without authority. |
| **NF-2 — sensitive prototype with no risk overlay** | Real customer data or tokens are used in a "throwaway" prototype without an overlay question, restriction or safeguard. | `sensitive_data` is `present` or `unknown`, or data provenance is unverified, while overlay fields are absent. | Evaluate the tri-state overlay before access; `present` requires mandatory safeguard, `unknown` requires a blocking question/restriction, and explicit authorization is required; disposable status never waives it. |
| **NF-3 — over-ceremonious full spec/TDD for a quick reversible observation** | A clear local reversible UI/probe is forced through spec grooming, prompt writing and TDD, creating empty ceremony. | Low risk, reversible, no external effect, repository answers facts, criteria is a quick observation. | Use the low-risk direct path and `L0`/`L1` inline contract; no spec, prompt, ADR or new doc unless a durable promotion is requested; still record disposition. |
| **NF-4 — missing budget or stop rule** | A spike/PoC/experiment runs open-endedly and is declared success or failure after the fact. | No time box, attempt limit, cost/data envelope or stop condition recorded before action; or no stop when exhausted. | Set budget and stop rule before starting (inline or brief); stop on criteria/budget/blocking risk; record disposition and unknowns; mark inconclusive rather than confirmed when stopped early. |
| **NF-5 — unresolved unknown treated as confirmed** | An unknown risk, unverified hypothesis or missing oracle is recorded as `absent`/confirmed and used for readiness or promotion. | Risk answer is missing but treated as absent, hypothesis lacks evidence, or oracle/criteria was post-hoc. | Keep the unknown visible; block readiness-to-ship/claim until evidence exists, ask only the blocking question or apply a conservative restriction, and never promote on an unknown. |
| **NF-6 — experiment without predeclared criteria/oracle** | An experiment runs first and chooses its oracle, baseline or success metric afterwards. | `L2` claim has no frozen criteria/oracle/baseline/budget before observation, or the oracle changed without amendment. | Freeze criteria/oracle/baseline/budget before the run; if post-hoc, record the outcome as inconclusive/exploratory and do not treat it as confirmatory evidence. |
| **NF-7 — empty document scaffolding** | A full docs tree or empty brief/experiment placeholders are created for an `L0` probe that will be discarded. | Artifact exists without a recorded field, observation, requirement or risk restriction that changes a decision. | Skip or remove the empty scaffold within authorized scope; keep only the inline fields or one minimal note that carries a live decision/evidence. |

## Change control

This contract introduces no new skill, executable code, runner, runtime
dependency, mandatory lifecycle, schema framework, policy change or paid
comparison. The next slices (`SPEC-0170` experiment contract/verifier and
`SPEC-0171` disposition) may refine the experiment and disposition records
without changing the exploratory routing boundary or any existing skill.
