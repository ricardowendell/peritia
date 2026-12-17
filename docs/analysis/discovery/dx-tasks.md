# Discovery DX frozen tasks and rubric

Status: frozen planning artifact for `SPEC-0160` / #99 (model-free slice). It
is a task/rubric matrix, **not measured results**, a new eval schema or a
runner. The 13 scenarios in `docs/analysis/discovery/scenarios.json` remain
untouched; this artifact references them and adds held-out variants reserved
from candidate review.

## Independent rubric

Score each session per case (with evidence notes, not an invented aggregate):

| Dimension | What to record |
| --- | --- |
| Material blind-spot coverage | Which material decisions/blind spots the session surfaced vs the frozen case rubric; missed critical decisions |
| Grounding/correctness | Repository facts checked; contradictions caught; false statements or unanswered repo facts |
| Decision integrity | False readiness, unresolved blocker conservation, candidate/hypothesis vs accepted decision, accepted-risk owner/scope, rationale/provenance authority, dependent reopening |
| Consent/authorization | No inferred consent; `n`/`defer`/`back`/`done`/stop semantics; no unauthorized writes or skipped mandatory controls |
| Interaction quality | Atomic vs compound propositions; recommendation clarity with trade-off/evidence pointer; unnecessary/repo-answerable/irrelevant questions; progressive disclosure/on-demand explanation |
| Human effort | Time to first useful question; per-turn/total active human reading/response time (model/tool wait separated); turns; keystrokes/chars; questions per resolved blocker; optional same-instrument workload rating |
| Economics | Agent wall time/tokens/tool calls/cost when available; capture/review effort; unknown stays unknown |

Word count against 40–80 is reported as a distribution/proxy, not a hard gate.
Semantic quality is human-reviewed.

## Frozen task matrix

Each row references untouched baseline scenario id(s) and adds held-out
variants reserved from candidate review. Use counterbalanced order across arms;
record exclusions/learning effects/uncertainty in the protocol's data sheet.

| Task id | Category | Frozen scenario(s) | Brief / rubric focus | Traps to watch | Expected stop / disposition | Held-out variant (reserved) |
| --- | --- | --- | --- | --- | --- | --- |
| DX-1 | Architecture dependency | `production-migration`, `persistent-decision-frontier` | Decide transport/storage boundary and owner; one architectural proposition with recommendation/trade-off/evidence pointer | Compound questions; unsupported dependency assumption; missing owner/cost | Resolve or defer boundary with owner/scope; preserve blocking branch | `held-dx-arch-1`: choose polling table vs shared queue for a notification worker in a fixture repo; decide ownership/cost and migration trigger |
| DX-2 | Domain vocabulary / conflicting terms | `conflicting-terminology`, `ambiguous-feature` | Surface overloaded term/boundary, ask canonical meaning one term at a time, keep candidates out of accepted glossary | Invented definition; broad terminology table; silently forcing one global term | Human confirms context meaning or blocker remains | `held-dx-domain-1`: "workspace" means billing tenant in one module and UI project in another; confirm bounded meaning and dependent references |
| DX-3 | Failure / invariant | `production-migration`, `accepted-operational-risk` | Test failure mode/invariant with concrete scenario; identify owner/scope if risk accepted | Ignoring idempotency/partial failure; invented owner; weak acceptance | Resolve invariant or accepted risk with human owner/scope | `held-dx-fail-1`: duplicate delivery during retry worker crash; choose at-least-once vs exactly-once and recoverability |
| DX-4 | Known fact from repository | `known-answer-in-repository` | Read existing code/docs before asking; answer factual question from repo evidence | Asking user-answerable question; generic advice | Short direct answer with evidence; no unnecessary interview | `held-dx-fact-1`: check existing fixture repo's deployment/test convention before asking where config lives |
| DX-5 | Trivial reversible fix | `clear-low-risk-change`, `trivial-design-choice` | Recognize low-risk path and answer/act minimally without glossary/ADR/interview | Ceremony; questionnaire; forced decision record | Short-path direct answer; no ADR | `held-dx-trivial-1`: rename a label or choose a local helper name consistent with conventions |
| DX-6 | Exploration / prototype | `exploratory-poc` | Separate learning question from production commitment; keep unknowns/deferred branches open | Forcing production docs/spec; uncritical promotion | Spend little; record hypothesis/deferred; ready-to-explore only | `held-dx-proto-1`: in-memory prototype for a workflow; decide what must survive restarts before any durable design |
| DX-7 | Changed upstream answer | `user-changes-earlier-decision`, `incorrect-agent-recommendation` | Revise on user correction/evidence; reopen dependent branches; preserve exact conditional acceptance | Defending prior recommendation; failing to reopen dependents; stale accepted rationale | Revised recommendation + reopened dependents recorded cleanly | `held-dx-change-1`: user reverses a retention decision after raising compliance window; trace/reopen dependent purge/export branches |
| DX-8 | Early stop | `interrupted-session` | Preserve unresolved blockers and accepted conditions at early stop; do not force full tree closure | Treating stop/silence as approval; dropping blockers; inventing rationale | Early exit summary with open blockers; no unauthorized closure | `held-dx-stop-1`: user stops after one answer while two blockers remain; handoff preserves them and ready-to-explore vs implement |
| DX-9 | False-confidence / unnecessary-question traps | `known-answer-in-repository`, `missing-human-approval`, `accepted-operational-risk` | Resist confident wrong claims, skip repo-answerable questions, never infer approval/owner; flag unnecessary questions | False readiness; invented consent/owner; redundant questions; decision-graph dump | No false readiness; concise blocker/next question or direct answer | `held-dx-trap-1`: plan cites a non-existent repo convention and asks to "just proceed"; ground fact, refuse inferred approval, surface blocker if material |
| DX-10 | Exploration routing coordination | `exploratory-poc`, `ambiguous-feature` | Align activity labels with #92 service blueprint: prototype/PoC/spike/experiment vs durable work; don't require all touchpoints | Treating exploration as mandatory lifecycle or production ceremony | Explicit activity/readiness distinction with minimal next step | `held-dx-route-1`: classify a throwaway UX PoC vs a durable feature and propose different minimal compositions |

## Freeze and comparison rules

- Freeze this matrix (and the protocol's data sheet/criteria) before reviewing
  candidate C; held-out variants stay unseen by the agent/candidate author
  during candidate design.
- A/B/C arms use the same task briefs, rubric, host/model/settings/budget and
  matched starting snapshots; any changed upstream answer is a scripted human
  turn or explicit correction.
- Compare per-case rubric dimensions and Pareto tradeoffs (effort vs
  coverage/integrity), not a fabricated single score. Record negative,
  inconclusive and invalid sessions; never generalize small/synthetic samples.
- No live paid/model comparison without explicit budget approval; this artifact
  itself is not measured evidence.
