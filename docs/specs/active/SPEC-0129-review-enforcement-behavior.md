---
id: SPEC-0129
title: The enforced review path is compared behaviorally against current review
status: draft
priority: P1
task: TASK-153
milestone: V2.1.0
capabilities:
  - evals
created_at: 2026-12-16
updated_at: 2026-12-16
source_docs:
  - backlog/tasks/task-153 - review-compare-current-and-enforced-review-behaviorally-E3-budget-gated.md
  - https://github.com/ricardowendell/peritia/issues/38
  - docs/strategy/v2/reconciliation.md
  - docs/glossary.md
  - docs/milestones/V2.1.0.md
  - docs/evals/review-gate-integration.md
  - docs/decisions/ADR-0003-portable-review-gate.md
related_decisions:
  - ADR-0003
depends_on: []
blocks: []
files:
  - docs/evals/review-enforcement-behavior.md
  - docs/specs/active/SPEC-0129-review-enforcement-behavior.md
tests:
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0129-review-enforcement-behavior.md --base main
---

# SPEC-0129: The enforced review path is compared behaviorally against current review

> **Draft until a paid-draw budget and a predeclared protocol are approved.**
> SPEC-0126–0128 and E0/E1 evidence ship the packet, collector, gate,
> `review-code` integration and deterministic replay. E3 asks whether agents
> actually use the enforced path and how its behavior/cost compares to current
> semantic-only review. No paid draw is authorized today; M1 closure records
> that limitation rather than claiming behavioral evidence.

## Purpose

E1 (`docs/evals/review-gate-integration.md`) proves the frozen gate's decision
delta deterministically, not that an agent discovers, collects and follows the
new skill/reference path under real review prompts. This slice is the
behavioral comparison that measures actual use, false approvals/rejections,
guarantee preservation and cost. It is a paid evaluation and cannot start
without a separate approved budget block and a predeclared protocol.

## User Outcome

A reader can see, with exact denominators and limitations, whether the enforced
review path reduces unsafe approvals or changes rejection/guarantee behavior
compared with current semantic-only review, and what it costs in context, tools
and latency — or that the result is inconclusive/unfunded.

## Scope

- **F0 — predeclared protocol.** Freeze cases (synthetic and seeded-defect
  review inputs), arms (current semantic-only `review-code` vs packet/gate
  enforced path), model, repetitions, draw cap/budget, runner settings and
  metrics before any draw. Include clean controls, red/stale/untrusted/scope/
  missing-AC/blocking-finding cases, semantic REJECT with green evidence and
  authorized-exception flows with an explicit caller authorization.
- **F1 — measurement.** Per arm: false approvals, false rejections, guarantee
  preservation (non-allow gate cannot be overridden, semantic REJECT preserved,
  exceptions require human approval, read-only boundary held), context/tool cost
  and latency, with exact counts/denominators and any aborted/superseded draws.
- **F2 — evidence report.** `docs/evals/review-enforcement-behavior.md` records
  the protocol, budget approval block, run directories, results, limitations
  and an honest verdict (positive, null or inconclusive). No unsupported rate
  and no claim about provider cost when the provider records zero/unknown.

## Blast radius

One evidence document and this spec (plus the task/backlog record). No skill,
script, gate, pdlc, eval-harness or historical-evidence change; no new runtime
dependency. If the protocol later needs runner code, that is a separate groomed
change to `files:` with a human gate.

## Non-Goals

- Running paid draws without budget approval or rewriting E1 historical
  evidence.
- Turning the skill/gate into production merge authority or duplicating the
  pdlc state machine.
- Claiming a rate from an unfunded, aborted or inconclusive run.
- Editing frozen fixtures or previous eval runs; reuse them read-only where the
  predeclared protocol allows.

## Flow

1. Obtain a separate human-approved budget block (model, draw cap, repetitions,
   cost/unknown fields) and confirm egress authorization on the evidence page.
2. Freeze the protocol/cases/arms and the acceptance/scoring oracle; run
   deterministic checks and one dry-run.
3. Draw the arms within the cap; store run dirs in the local eval store.
4. Score against the oracle, publish exact results and limitations; stop.
5. If budget is not approved, leave this spec draft and keep the M1
   pending-budget limitation recorded.

## Acceptance Criteria

1. **Protocol is predeclared and frozen** before the first paid draw, including
   cases, arms, model, repetitions, budget cap, metrics and decision rule.
2. **Per-arm results report false approvals, false rejections, guarantee
   preservation, context/tool cost and latency** with exact denominators,
   aborted/superseded draws named, and limitations stated.
3. **No paid draw starts without a separate approved budget block**, and the
   report states the actual draws used and cost or `unknown`.
4. **No unsupported claim or historical rewrite:** the report cites run
   directories, keeps E0/E1 evidence distinct, and does not edit existing eval
   runs or skill/fixture history.
5. **Scope is respected:** only the evidence report/spec (and task record)
   change unless a separate approved spec expands the runner scope.

## Open Questions

- **Budget.** No paid-draw budget exists for E3; SPEC-0129 stays draft and M1
  closure records the pending-budget limitation.
- **Protocol inputs.** Whether synthetic frozen review cases or a seeded real
  diff/corpus is the primary behavioral input, and the exact repeat count, must
  be fixed during grooming after budget approval.
- **Runner/egress.** The local eval store currently has provider cost recorded
  as zero/unknown for some runs; the budget block must state whether caps are in
  draws or USD and where egress is authorized.

## Prompt Notes

- Requirements: budget-gated E3 behavioral comparison, predeclared protocol,
  exact counts/denominators, guarantee preservation and honest limitations.
- Entities: arm, case, oracle, false approval, false rejection, guarantee
  preservation, draw cap, run dir, pending-budget limitation.
- Approach: budget gate → freeze protocol → deterministic dry-run → paid draws
  within cap → score/publish → stop.
- Structure: `docs/evals/review-enforcement-behavior.md`, this spec, TASK-153.
- Norms: English; no invented rates/costs; a null/inconclusive/unfunded result
  is valid; no historical rewrite.
- Safeguards: no draw without approved budget, no new gate/state machine, no
  pdlc/eval-harness edits, no historical-evidence rewrite.
- Tests: `check-evidence`, `spec-check`; paid runs are local evidence, not CI.
