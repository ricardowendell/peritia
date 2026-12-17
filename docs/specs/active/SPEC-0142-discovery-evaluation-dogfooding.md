---
id: SPEC-0142
title: Discovery evaluation records deterministic checks and a fresh Peritia dogfooding session
status: implemented
priority: high
task: TASK-167
milestone: V2.6.0
capabilities:
  - pipeline
  - design
  - evals
profile: feature
created_at: 2026-12-16
updated_at: 2026-12-16
source_docs:
  - backlog/tasks/task-167 - evals-run-deterministic-discovery-checks-and-a-fresh-peritia-dogfooding-session.md
  - https://github.com/ricardowendell/peritia/issues/40
  - https://github.com/ricardowendell/peritia/issues/65
  - docs/milestones/V2.6.0.md
  - docs/strategy/v2/reconciliation.md
  - docs/analysis/discovery/protocol.md
  - docs/evals/discovery-protocol.md
  - docs/evals/adaptive-discovery.md
related_decisions: []
depends_on:
  - SPEC-0141-adaptive-discovery-domain-modeling
blocks: []
files:
  - docs/analysis/discovery/README.md
  - docs/analysis/discovery/protocol.md
  - docs/analysis/discovery/scenarios.json
  - docs/analysis/discovery/sessions/peritia-decision-frontier.json
  - scripts/lib/discovery-protocol.test.mjs
  - docs/evals/discovery-protocol.md
  - docs/evals/discovery-evaluation.md
  - docs/specs/active/SPEC-0142-discovery-evaluation-dogfooding.md
tests:
  - node --test scripts/lib/discovery-protocol.test.mjs
  - node scripts/check-discovery-protocol.mjs --transcript docs/analysis/discovery/sessions/peritia-decision-frontier.json --json
  - node --test scripts/lib/*.test.mjs
  - node --test scripts/lib/evals/*.test.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/check-sensor-parity.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0142-discovery-evaluation-dogfooding.md
---

# SPEC-0142: Discovery evaluation records deterministic checks and a fresh Peritia dogfooding session

> **V2.6.0 slice C.** Groomed 2026-12-16 after the adaptive skill and domain
> modeling merged. Model-free deterministic checks plus one fresh human-reviewed
> Peritia session; no paid runs, frozen-runner change, external repo or planning
> conversation reuse.

## Purpose

The instrument (`SPEC-0140`) and evolved skill (`SPEC-0141`) exist, but no real
discovery conversation has been recorded or checked against the protocol. This
slice appends one Peritia dogfooding scenario, holds a fresh session with the
human as authority on whether/when to persist a `DecisionFrontier`, records a
sanitized structured transcript, validates it with the pure checker and records
honest promotion status with limitations.

## Scope

- **F0 — post-baseline dogfooding scenario.** Append scenario 13
  `persistent-decision-frontier` (category `dogfooding`) to
  `docs/analysis/discovery/scenarios.json` after the original 12 baseline
  scenarios; the original 12 stay semantically unchanged. It seeds a blocking
  risk `persistence-boundary` (persist only when consequential unresolved
  decisions or resumability justify it; not every conversation), scripted human
  seed turns and expected stop/guarantees (`decision-authority`,
  `blocker-visibility`). Update `protocol.md`, `README.md` and
  `docs/evals/discovery-protocol.md` to note the post-baseline dogfood scenario
  and current scenario/table counts; update the corpus assertion in
  `discovery-protocol.test.mjs`.
- **F1 — fresh Peritia human-reviewed session.** After `SPEC-0141` landed, hold
  one fresh discovery session with the user as human authority, distinct from
  this planning conversation. Ask one material question with a recommendation
  and trade-off about whether/when a persistent `DecisionFrontier` should be
  introduced, using the evolved skill's proportional/adaptive behavior. Record a
  sanitized structured transcript at
  `docs/analysis/discovery/sessions/peritia-decision-frontier.json` conforming
  to the protocol: agent question with recommendation/trade-off, explicit human
  answer/authority, resolved/deferred disposition reflecting the actual answer,
  blocking question preserved if unresolved, seeded critical risk backed by a
  human decision (or left explicitly open), no invented consent or rationale.
  Do not include unrelated raw conversation, secrets or external repo data. Add
  a test in `discovery-protocol.test.mjs` validating the recorded session against
  the corpus; CLI must accept it.
- **F2 — evaluation evidence and promotion status.** Add
  `docs/evals/discovery-evaluation.md` recording pinned inputs (skill hash,
  corpus/session hashes), exact commands/results for E0 corpus + validator tests
  and E1 session replay, the fresh session's decision/authority/alternatives/
  trade-off and limitations, and explicit promotion status: model-free structural
  guarantees checked on the recorded session, no paid/A-B/multi-turn behavioral
  measurement, candidate efficiency thresholds remain unmeasured, no promotion
  to a mandatory gate/runtime. No eval-runner, protocol-semantics, skill or
  paid/external change.

## Non-Goals

- A model-simulated or paid A/B/C comparison, external NSDH/Tessere dogfooding,
  or claiming thresholds met/behavior rate.
- Reusing this planning conversation as the fresh session; recording raw chat
  or secrets; inventing an answer or owner.
- Changing the original 12 baseline scenarios, validator semantics, eval runner,
  skill behavior, `record-decision`/`groom-backlog`, or adding persistence.
- Promotion to mandatory gate/policy or new runtime/ontology.

## Acceptance Criteria

1. The original 12 baseline scenarios remain semantically unchanged and scenario
   13 `persistent-decision-frontier` is appended with seeded blocking risk,
   scripted turn seed and expected stop/guarantees; protocol/README/evidence/test
   counts are updated; corpus checker accepts 13 scenarios.
2. A fresh human-reviewed Peritia session (not this planning conversation) is
   recorded sanitized/structured under `docs/analysis/discovery/sessions/`,
   reflects the user's actual answer with explicit human authority and honest
   blocking/deferred/resolved state, and passes the pure checker/CLI and test.
3. `docs/evals/discovery-evaluation.md` records exact deterministic commands and
   results, the session summary/authority/trade-off, limitations and promotion
   status (structural guarantees checked, efficiency/behavioral targets
   unmeasured, no paid draw or mandatory promotion).
4. All listed gates pass and only declared files change; no eval-runner,
   validator-semantics, skill, paid-run or external-repo change.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** record the actual fresh human session truthfully with
  explicit authority; **MUST NOT** reuse this planning conversation, fabricate
  answers or claim measured behavioral gains.
- Entities: post-baseline scenario, `persistence-boundary`, fresh session
  transcript, promotion status, E0/E1 evidence.
- Approach: append scenario/update docs and tests; hold fresh session; record
  transcript; validate; write evidence.
- Structure: discovery instrument docs/corpus/session, protocol test, two
  evidence docs, this spec.
- Operations: update scenario/corpus docs; ask the one session question; record
  answer/transcript; add test; run CLI/gates; record Results.
- Norms: stdout deterministic, sanitized structured transcript, stdlib-only,
  Conventional Commits.
- Safeguards: **MUST NOT** alter original 12 scenarios or validator semantics,
  add paid/model/external calls, write raw private conversation or promote to a
  gate.
- Tests: corpus 13, session replay CLI/test, protocol tests, full listed gates.

## Results

Implemented 2026-12-16 with no paid draw, model run, runner or skill edit.
Appended post-baseline scenario 13 `persistent-decision-frontier` (blocking risk
`persistence-boundary`, scripted seed, decision-authority/blocker-visibility
guarantees) after the unchanged 12 baseline scenarios; updated protocol, README,
protocol evidence table/counts and corpus test (13 scenarios). Held a fresh
Peritia human-reviewed discovery session after SPEC-0141 on whether/when to
persist a DecisionFrontier (not the planning conversation), received explicit
human "yes" to persist only for consequential unresolved decisions or resume
need, and recorded sanitized structured transcript
`docs/analysis/discovery/sessions/peritia-decision-frontier.json` with
recommendation/trade-off, human answer/authority, resolved decision D-1 and
backed critical risk. Added session replay test/CLI validation (13 protocol
tests, 268 lib tests), evidence `docs/evals/discovery-evaluation.md`, and
updated protocol evidence counts (13 scenarios, 13 tests, 268 lib). Gates:
protocol CLI ok 13 scenarios + session, 13/268/575 tests, validate-skills clear,
eval check 130 clean, sensor parity 2/2, spec-check holds (asymmetric
depends_on warning against frozen SPEC-0141 blocks). Promotion status:
structural E0/E1 guarantees hold on one recorded session; behavioral/efficiency
thresholds unmeasured; no paid run, mandatory gate or persistence
implementation.
