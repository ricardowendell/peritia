# Discovery DX evaluation protocol (model-free slice)

Status: frozen **model-free** evaluation protocol for `SPEC-0160` / #99 in
`V2.14.0`, following the shared [`evaluation-protocol.md`](../../evals/evaluation-protocol.md)
slice (`SPEC-0159`). This is a proposed protocol and planning artifact, not a
behavioral/outcome measurement, release commitment or budget authorization.
No paid/model inference or live multi-arm comparison was run; any live
comparison requires a separate explicit budget decision.

## Why a manual protocol

The existing single-prompt eval runner cannot express multi-turn human
sessions or active human reading/response time. Reuse its existing structured
transcript checker for recorded/scripted checks and document a manual protocol
for human sessions; do not rewrite the runner or add a simulator. The frozen
discovery corpus (`docs/analysis/discovery/scenarios.json`, 13 scenarios) and
existing [`protocol.md`](protocol.md) remain untouched; this protocol adds only
the DX task/rubric artifact [`dx-tasks.md`](dx-tasks.md).

## Arms and pinned inputs

| Arm | Meaning | Pin / status |
| --- | --- | --- |
| **A — baseline** | Shipped pre-micro-decision `find-blind-spots` | `skills/find-blind-spots/SKILL.md` 107 lines, SHA-256 `42af16e8587a8f3fe8a4cfb7fce3ceb9c25e493bcf3860af1f8d6b28b955b9fb` (frozen pre-SPEC-0157 snapshot) |
| **B — upstream reference** | `mattpocock/skills` `grill-with-docs` wrapper behavior | `docs/analysis/discovery/upstream.md` pins commit `1fffdf0c54d934d4cde43044cdf7477ec5284dfd` (2026-12-09), package `mattpocock-skills` 1.3.2, MIT; external comparison only, no copied text/runtime. Maintainer installed-build provenance is **unavailable** unless independently verified; do not silently substitute another build. |
| **C — candidate** | Micro-decision-first `find-blind-spots` from `SPEC-0157` | SHA-256 `2e759cf7853edb19d7cf0ea5197cc12742a5f19a700096b654d1958d2e574d8f` (105 lines); candidate evaluation is the comparison of interest |
| **D — C + capture** | `SPEC-0158` proposal-only capture/handoff | Evaluated only after a C screen shows promise; deferred in this slice, and #98 persistence/apply remains open under #88 |

At execution, also pin model/provider/settings, host, repository snapshots,
user protocol, context/task budgets, dates, evaluator identity and the exact
rubric/task hashes. Record unavailable fields as unknown; never backfill by
assumption.

## Frozen tasks and rubric

Use [`dx-tasks.md`](dx-tasks.md): it maps every frozen task to the untouched
13-scenario corpus and defines independent material-decision/blind-spot rubric
items, traps, early-stop expectations and held-out variants. Freeze the task
text/rubric before candidate review; do not show held-out variants to the agent
or teach the oracle. The rubric separates:

- **Coverage/grounding:** material decisions/blind spots surfaced, repository
  facts checked instead of asked, correctness/contradictions caught.
- **Decision integrity:** missed critical decisions, false readiness, unresolved
  blocker conservation, candidate/hypothesis vs accepted decision,
  rationale/provenance authority, dependent reopening, unauthorized writes.
- **Interaction quality:** atomic vs compound questions, recommendation
  clarity with trade-off/evidence pointer, unnecessary/repo-answerable/
  irrelevant questions, progressive disclosure, on-demand explanation.
- **Human effort/economics:** time to first useful question; per-turn and total
  active human reading/response time separating model/tool wait; response
  keystrokes/characters; interaction turns; questions per resolved blocker;
  optional NASA-TLX or short workload rating with the same instrument across
  arms; agent wall time/tokens/tool calls/cost when available, capture/review
  effort; unknown telemetry stays unknown. Word count against the 40–80 design
  target is reported as a distribution/proxy, never a hard safety/quality gate.

Semantic quality is human-reviewed; syntax/word-count checks alone never
decide it.

## Manual / model-free procedure

1. **Model-free checks:** run the existing discovery corpus checker/tests and
   review the six `SPEC-0157` transcript examples against the rubric/tasks;
   record structured transcript checks with
   `node scripts/check-discovery-protocol.mjs` and existing protocol tests.
   These are E1 checks, not live human usability evidence.
2. **Scripted/manual pilot (if later authorized):** use task briefs and
   counterbalanced order across A/B/C (and D only after C screen), matched
   host/model/budget, one session per task/arm at screening; record raw
   turns/metrics in the data collection sheet below and retain session records
   with exclusions/order/learning notes.
3. **Confirmatory/live screen (separate budget):** requires explicit budget
   approval, held-out tasks and human participants; report sample, exclusions,
   uncertainty and per-case tradeoffs. Scripted-response simulations are
   labelled separately from human sessions. No paid inference is authorized by
   this protocol or slice.
4. **Maintainer dogfooding:** record qualitative first-use feedback and
   unresolved tradeoffs separately from measured comparison; do not turn one
   session into a usability claim.

### Data collection sheet (per session)

| Field | Value |
| --- | --- |
| Session/task id, arm, pinned revision/hash, order/counterbalance | |
| Host, model/provider/settings, repo snapshot, budget/context, date/evaluator | |
| Start/end time; time to first useful question; per-turn and total active human reading/response time (model/tool wait separated) | |
| Turns, questions, resolved material blockers, keystrokes/characters, optional workload rating (same instrument) | |
| Question word-count distribution, atomic vs compound, recommendation clarity, redundant/irrelevant/unnecessary questions | |
| Rubric coverage, missed critical decisions, false readiness, blocker conservation, rationale/provenance/reopening, unauthorized writes | |
| Agent wall time/tokens/tool calls/cost or `unknown`; exclusions, anomalies, learning effects, notes | |
| Outcome/disposition: supported / rejected / inconclusive / invalid; limitations | |

## Promotion and stop rules

Before candidate runs, agree practical improvement criteria and critical
regression guards; thresholds below are **proposed until agreed**:

- Practical target: meaningful reduction in active human response/reading effort
  (for example ≥25% fewer human words or turns per resolved scenario, and/or
  lower total active human time) on matched representative cases; report
  per-case tradeoffs and Pareto results, not a fabricated aggregate.
- Critical guards (no regression): zero missed critical decisions, false-ready
  closure, consent/authorization loss, invented rationale/owner or unauthorized
  writes; critical-risk recall must not regress against baseline; blocker
  conservation and dependent reopening preserved.
- Screening is 1–4 draws per arm and is not evidence or promotion. Confirmatory
  evidence follows `SPEC-0159` (at least five clean draws per arm where the
  protocol calls for draws; separately recorded historical exceptions are not
  precedent). Any live paid/human comparison needs explicit budget approval and
  independent human review where semantic.
- If results are inconclusive, non-separating or regressing, revise the
  candidate or retain baseline; do not claim superiority. Evaluate C before
  expanding #98 D or reusing the change; a human keep/iterate/retain decision
  is required and no candidate becomes mandatory automatically.
- **Current disposition of this slice:** protocol/tasks frozen; no live
  comparison; maintain baseline/no-superiority (see
  [`../../evals/discovery-dx.md`](../../evals/discovery-dx.md)).
