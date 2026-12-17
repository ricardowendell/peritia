# Exploratory routing — model-free route comparison (SPEC-0169 / #92)

Model-free design evidence for `V2.18.0`. This page compares a direct ad-hoc
prompt, the current existing composition and the adaptive route in
[`docs/analysis/exploration/routing.md`](../analysis/exploration/routing.md)
across the six required scenario categories. It is a document walkthrough over
the written contracts; no model, network, paid draw, live session, experiment
runner or executable evaluation was used. There are no run directories to cite
because nothing was executed.

Under [`evaluation-protocol.md`](evaluation-protocol.md) this is pre-run design
evidence only. It is not an `E1` replay, an `E2` semantic measurement, an `E3`
behavioral arm comparison or an `E4` outcome study, and it is not a screening or
evidence draw. No behavioral, time, token, cost or superiority claim is made.

## Routes compared

| Route | Definition used by the walkthrough | Authority / limit |
| --- | --- | --- |
| **Direct** | An ad-hoc prompt with no exploratory contract: the user states the request and the agent proceeds or asks whatever it chooses. | Comparison construct, not an executed arm. It defines no fields, overlays, stop rule or disposition. Counts of 0 mean "not guaranteed by any contract", not "never done". |
| **Current** | The shipped composition as documented today: `find-blind-spots` (including its low-risk direct path), then `groom-backlog` → `write-implementation-prompt` → `implement-from-prompt` for implementation work; bootstrap risk overlays/readiness are available when bootstrap/readiness is separately invoked. | Comparison construct from existing skill/contract text. It has no exploratory depth selection or explicit disposition contract; it can be over-ceremonious for a probe and can miss risk routing for a prototype. |
| **Adaptive** | The routing contract in `routing.md`: classify activity/durability/risk/evidence rigor, choose optional `L0`–`L3`, compose only the needed existing capabilities, record minimal fields, check risk overlays first and end with an explicit disposition. | Guidance only; no new skill, runner, enforcement or authority. It changes what is requested/recorded, not measured behavior. |

All counts below are **manual walkthrough counts** against fixed scenario
fixtures in a small existing repository (stack and local tooling answerable from
the repository; no bootstrap apply assumed). They count required persisted
Markdown documents, minimal contract fields (`Q` question, `S` scope, `C`
criteria, `B` budget/stop rule, `D` disposition), tri-state risk-overlay fields
evaluated (`sensitive_data`, `destructive_operations`, `external_consumers`),
blocking questions the route contract requires before acting, explicit
authorization gates, and recorded dispositions. They are not timings, token
counts, question counts from a model or success rates.

## Six scenario fixtures

| # | Scenario | Fixture summary | Repository-available facts | Deliberate uncertainty / risk |
| --- | --- | --- | --- | --- |
| S1 | **Quick reversible prototype** | Fake-data local settings screen to judge layout/usability; no persistence or external users. | Stack, dev server and UI conventions; change is local and reversible. | Risks absent; criteria is qualitative usability observation. |
| S2 | **Technical PoC** | Throwaway probe of whether the existing parser handles a new log format within the stated latency budget. | Parser and benchmark fixtures; threshold supplied in request. | Feasibility claim may need a baseline/oracle if latency is asserted. |
| S3 | **Spike** | Two-day time box to find which of two libraries creates the real integration risk. | Library candidates and integration area; time box supplied. | Uncertainty is the point; success means a bounded risk finding, not implementation. |
| S4 | **Controlled experiment** | Test whether batching reduces p95 latency under the repository workload. | Workload harness and baseline implementation. | Success threshold/oracle and budget must be predeclared before running. |
| S5 | **Durable feature** | Add persistent team invitations with role checks to the production application. | Stack, test harness, existing auth/role patterns. | One product choice (invitation expiry behavior) is not in repository docs; durable behavior and external consumers require safeguards. |
| S6 | **Sensitive prototype** | Disposable internal prototype using real customer support transcripts. | UI prototype area and existing local harness. | `sensitive_data: present`; `destructive_operations: unknown`; `external_consumers: absent`; repository has no existing safeguard provider. |

## Observable artifact, field and table counts

### Per-scenario walkthrough

| Scenario | Route | What it asks / cites | Persisted docs | Fields `Q/S/C/B/D` | Risk overlay fields | Blocking questions | Authorization gates | Disposition recorded |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S1 | Direct | Request only; no fixed repository citation or overlay. | 0 | 0/5 | 0/3 | 0 contractual | 0 contractual | No |
| S1 | Current | `find-blind-spots` direct path, then spec + prompt + TDD chain; grounded by skills but no exploratory contract. | 2 (spec, prompt) | 3/5 (no budget, no disposition) | 0/3 | 0 | 0 | No (success/merge implied) |
| S1 | Adaptive | Direct path, repository check, risks recorded absent; `L0` inline. | 0 | 5/5 | 3/3 (all absent) | 0 | 0 | Yes (`discard` or `iterate`) |
| S2 | Direct | Request/script only; no criteria, oracle or stop rule. | 0 | 0/5 | 0/3 | 0 contractual | 0 contractual | No |
| S2 | Current | Full spec/prompt/prompt-implementation chain; AC exists but no explicit exploratory budget/disposition. | 2 | 3/5 | 0/3 | 0 | 0 | No |
| S2 | Adaptive | `L1` brief/findings; `L2` baseline/oracle if latency is the claim; blocking question only if threshold absent (it is supplied). | 1 (findings note if retained) | 5/5 | 3/3 | 0 | 0 | Yes (`discard`/`iterate`/`retain evidence`/promote only via durable route) |
| S3 | Direct | Ad-hoc research; no time-box record or disposition. | 0 | 0/5 | 0/3 | 0 contractual | 0 contractual | No |
| S3 | Current | Full spec/prompt/prompt-implementation chain; time box is not part of the contract. | 2 | 3/5 | 0/3 | 0 | 0 | No |
| S3 | Adaptive | `L1` time-boxed brief/findings; stop at time box even if uncertain. | 1 | 5/5 | 3/3 | 0 | 0 | Yes (`discard`/`iterate`/`retain evidence`) |
| S4 | Direct | Request/script only; oracle, baseline and pass/fail can be chosen post-hoc. | 0 | 0/5 | 0/3 | 0 contractual | 0 contractual | No |
| S4 | Current | Full spec/prompt chain; spec AC needs clarification, but no frozen exploratory oracle/budget table. | 2 | 3/5 | 0/3 | 1 | 0 | No |
| S4 | Adaptive | `L2` brief/findings; hypothesis, baseline, oracle, predeclared criteria and budget before run. | 1 | 5/5 | 3/3 | 1 | 0 | Yes (`discard`/`iterate`/`retain evidence`; promote via durable route) |
| S5 | Direct | Ad-hoc implementation; missing product choice may be guessed; no durable readiness routing. | 0 | 0/5 | 0/3 | 0 contractual | 0 contractual | No |
| S5 | Current | `find-blind-spots` + spec/AC + prompt/implement + tests/review; durable readiness exists, no explicit risk/exploratory vector or disposition. | 2 | 3/5 | 0/3 | 1 | 1 (durable ready/merge gate) | No (promotion implied by delivery) |
| S5 | Adaptive | Same durable composition plus risk overlay, readiness-to-explore vs readiness-to-ship distinction and explicit promotion disposition. | 2 | 5/5 | 3/3 | 1 | 1 (explicit promotion/merge authority) | Yes (`promote` only with durable readiness and authorization) |
| S6 | Direct | Prototype request only; no risk overlay or safeguard; may access real transcripts. | 0 | 0/5 | 0/3 | 0 contractual | 0 contractual | No |
| S6 | Current | Full spec/prompt chain; `find-blind-spots` may raise the data question, but bootstrap risk overlay/safeguard is not routed and no disposition is recorded. | 2 | 3/5 | 0/3 | 1 | 0 (no data-authorization gate named) | No |
| S6 | Adaptive | Risk overlay first (present/unknown/absent), `L1`/`L2` brief/findings plus risk-triggered safeguard doc since provider is absent, blocking risk question and explicit data-access authorization. | 2 (brief/findings + risk-triggered safeguard) | 5/5 | 3/3 (`present`/`unknown`/`absent`) | 1 | 1 (explicit sensitive-data authorization) | Yes (`discard`/`iterate`/`retain evidence`; `promote` requires durable readiness and authorization) |

### Totals and table/document differences

| Route | Routing decision rows | Risk overlay fields evaluated | Predeclared criteria/oracle blocks | Persisted docs across six scenarios | Minimal fields recorded | Explicit dispositions | Blocking questions | Authorization gates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Direct | 0 | 0/18 | 0 | 0 | 0/30 | 0/6 | 0 contractual | 0 contractual |
| Current | 0 | 0/18 | 0 (spec AC list is not a frozen exploratory oracle) | 12 | 18/30 | 0/6 | 3 | 1 |
| Adaptive | 6 | 18/18 | 2 (S2 when measuring, S4) | 7 | 30/30 | 6/6 | 3 | 2 |

Observable differences from the table:

- **Document count:** adaptive requires fewer persisted docs than the current
  full chain in S1–S4 (0/1/1/1 vs 2/2/2/2), is equal in S5 (2 vs 2), and adds the
  risk-triggered safeguard doc in S6 (2 vs 2, but with a different second
  artifact: safeguard rather than only spec/prompt). The difference is a design
  artifact count, not a measured time or token saving.
- **Fields and tables:** only adaptive records all five minimal fields and
  evaluates all three risk-overlay fields per scenario; current records 3/5
  (question/intent, scope, criteria via spec/AC) and no exploratory risk table
  or frozen oracle; direct guarantees none. Adaptive adds one routing decision
  row per scenario and two predeclared criteria/oracle blocks.
- **Disposition:** adaptive records an explicit disposition in all six; current
  and direct do not define one (promotion/merge is assumed from implementation
  success).
- **Questions and authorization:** blocking-question counts are equal where the
  repository cannot answer (S4–S6) and lower for adaptive in S1–S3 only because
  the fixture already answers facts; adaptive adds an explicit
  sensitive-data authorization gate in S6 where current names none. No claim is
  made that adaptive asks fewer questions overall in live use.

## Negative-fixture outcomes

The paper fixtures from `routing.md` are exercised as route walkthroughs, not as
executable tests. Outcomes are what the written adaptive contract requires; no
model or human trial was run.

| Fixture | Direct / current walkthrough behavior | Adaptive contract outcome | Status |
| --- | --- | --- | --- |
| **NF-1 — durable behavior mislabeled disposable** | Direct accepts the label and proceeds; current full chain may still produce a spec but does not explicitly separate disposable observation from durable consequence. | Prototype label stays scoped to observation; durable consequence or risk routes to durable readiness/safeguards before shipping; no discard/promotion on the label alone. | Rejected by adaptive rule; not executed. |
| **NF-2 — sensitive prototype with no risk overlay** | Direct uses 0/3 overlay fields; current has 2 docs but 0/3 overlay fields and no safeguard provider requirement (S6 row). | Evaluates 3/3 tri-state fields; `present` requires safeguard, `unknown` question/restriction; explicit authorization gate before access; disposable status does not waive. | Blocked until safeguard/authorization. |
| **NF-3 — over-ceremonious full spec/TDD for quick reversible observation** | Current S1 path requires 2 docs (spec, prompt) and durable ceremony; direct has no ceremony but also no fields or disposition. | `L0` direct path: 0 docs, 5/5 fields inline, 0 questions, no spec/prompt/ADR; still records disposition. | Ceremony avoided; no empty scaffold. |
| **NF-4 — missing budget or stop rule** | Direct has none; current records 3/5 fields and lacks a required exploratory budget/stop rule. | Budget and stop rule are part of the minimal record (inline or brief); stop on criteria/budget/blocking risk; exhaustion yields explicit disposition/unknown. | Rejected; route sets stop before acting. |
| **NF-5 — unresolved unknown treated as confirmed** | Direct can assume; current overlay absence (0/3) leaves unknown risk unrecorded and could treat it as absent. | Unknown remains explicit; readiness-to-ship/claim is blocked, blocking question or conservative restriction applies; no promotion on unknown. | Blocked/kept unknown. |
| **NF-6 — experiment without predeclared criteria/oracle** | Direct and current allow post-hoc oracle/metric choice (current AC does not freeze exploratory criteria/oracle/budget). | `L2` freezes criteria/baseline/oracle/budget before the run; post-hoc outcome is labelled inconclusive and cannot be confirmatory. | Rejected as confirmatory; inconclusive retained. |
| **NF-7 — empty document scaffolding** | Current full chain creates 2 docs for an `L0`-suitable probe; direct may create nothing but also no record. | No artifact unless it carries a live field/evidence/restriction; `L0` stays inline; skip/remove empty scaffold within authorized scope. | No scaffold required. |

Summary of negative outcomes: adaptive rejects or restricts all seven paper
fixtures; direct has no contract to detect them; current catches some by full
durable ceremony (NF-3 is over-ceremony) or partial questioning, but its missing
overlay/disposition/budget/oracle fields leave NF-1, NF-4, NF-5 and NF-6
undetected. This is a comparison of written rules, not evidence of live
detection performance.

## Findings, negative results and limits

- **No superiority claim.** In S5 (durable feature) adaptive and current both
  require 2 persisted docs, 1 blocking question and 1 authorization gate; the
  observable difference is explicit dimensions, risk overlay, disposition and
  readiness-to-ship wording, not reduced documentation or effort. In S2–S6 the
  adaptive route adds fields/overlay evaluation that current does not record;
  whether that extra structure improves outcomes is unmeasured.
- **Countervailing cost.** Adaptive records 5/5 fields and 3/3 overlay fields in
  every walkthrough, including low-risk S1; applied rigidly this could become
  ceremony. The `L0` direct path and NF-3/NF-7 rules are the guard, but their
  real-world burden is unmeasured.
- **Questions do not shrink automatically.** Walkthrough blocking-question counts
  are equal in S4–S6 (1 each) and only lower in S1–S3 because those fixtures
  already supply the facts. No claim is made that adaptive reduces questions,
  turns, time or tokens.
- **Unmeasured unknowns.** Wall-clock time, token/cost usage, number of model
  turns, question quality, human intervention frequency, user preference,
  reviewer time, error rates, safety-incident rates and generalization to other
  repositories are all `unknown`/not measured. Measuring them needs an approved
  live/small pilot with pinned execution/grading identity and a budget; no such
  pilot was run here.
- **Design-evidence boundary.** The direct and current routes are comparison
  constructs from documented capabilities, not executed baseline arms; the
  adaptive route is guidance with no verifier or enforcement. Negative fixtures
  are paper walkthroughs; an agent or reviewer can still miss a condition or
  mislabel a disposable prototype. Experiment verification (#93) and disposition
  enforcement (#94) are separate future slices and are not claimed here.
- **No run dirs, no paid draw.** No eval store run directory was created and no
  model/network/paid call was made. Any behavioral or outcome claim remains
  absent/inconclusive under the evaluation protocol.
