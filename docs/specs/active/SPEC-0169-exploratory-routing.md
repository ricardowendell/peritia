---
id: SPEC-0169
title: Exploratory activity contracts and adaptive routing
status: implemented
priority: high
milestone: V2.18.0
capabilities:
  - pipeline
  - evals
task: TASK-192
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-192 - exploration-define-exploratory-activity-contracts-and-adaptive-routing.md
  - https://github.com/ricardowendell/peritia/issues/92
  - https://github.com/ricardowendell/peritia/issues/44
  - https://github.com/ricardowendell/peritia/issues/97
  - docs/glossary.md
  - docs/product/service-blueprint.md
  - docs/product/principles.md
  - docs/evals/evaluation-protocol.md
  - docs/specs/active/SPEC-0157-micro-decision-discovery.md
depends_on: []
blocks:
  - SPEC-0170-experiment-contract
  - SPEC-0171-exploration-disposition
files:
  - docs/analysis/exploration/routing.md
  - docs/evals/exploratory-routing.md
  - docs/specs/active/SPEC-0169-exploratory-routing.md
tests:
  - node scripts/check-evidence.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0169-exploratory-routing.md
---

# SPEC-0169: Exploratory activity contracts and adaptive routing

> **V2.18 exploratory-engineering slice (#92, EXP1; composes #40/#97 and
> shipped #49–#51 bootstrap/readiness).** Defines minimal exploratory activity
> guidance and adaptive routing using existing capabilities; no new skill,
> executable code, mandatory lifecycle or paid/live comparison.

## Purpose

Exploratory work — prototypes, PoCs, spikes and experiments — is currently
forced into either full durable spec/TDD ceremony or ad-hoc prompting with no
explicit scope, evidence rigor or disposition. #92 makes exploratory engineering
a first-class path while reusing `find-blind-spots`, `groom-backlog`,
`write-implementation-prompt`/`implement-from-prompt` and bootstrap
docs/readiness risk overlays. This slice freezes the activity/routing contract,
negative cases and model-free comparison evidence before adding any executable
or skill surface.

## User Outcome

A developer can classify a request as quick prototype, technical PoC, spike,
controlled experiment, durable feature or sensitive prototype (including mixed
activities), see the minimal existing composition and question/scope/criteria/
budget/disposition artifacts warranted at the chosen optional depth (L0–L3),
and avoid empty document scaffolding or unnecessary production ceremony. Safety
and authorization remain mandatory; readiness to explore is explicitly distinct
from readiness to ship. Negative fixtures show when a route is wrong or when a
disposable label cannot waive risk.

## Scope

- **F0 — exploratory activity and routing contract
  (`docs/analysis/exploration/routing.md`).**
  - Reuse the glossary terms **Exploratory activity** (distinct from bootstrap
    `ProjectActivity`, `Hypothesis`, `Risk overlay`) and **Exploration
    disposition**; compose existing capabilities only: `find-blind-spots`
    (micro-decision questions), `groom-backlog` (only for durable/promotable
    slice), `write-implementation-prompt`/`implement-from-prompt` (when durable
    scope warranted), bootstrap docs/readiness/risk overlays for activity/risk
    checks, and existing evidence/evaluation protocol. Do **not** create a new
    skill, wrapper engine or mandatory PDLC/NSDH/Tessere flow.
  - Distinguish **prototype** (value/usability), **PoC** (feasibility), **spike**
    (uncertainty), **experiment** (hypothesis) and **durable work** (reliable
    delivery); state activity, durability, risk and evidence rigor are
    independent dimensions; mixed activities are allowed.
  - Define minimal question/scope/criteria/budget/disposition fields and
    optional depth: L0 quick observation; L1 structured brief/findings; L2
    controlled baseline/oracle; L3 held-out/replication/uncertainty when
    relevant. These are not mandatory stages or profiles; no empty document
    scaffolding; ask only blocking questions; preserve user intent; allow
    explicit unknowns, stop rules and low-risk direct path; safety and
    authorization never waived by disposable status; distinguish readiness to
    explore from readiness to ship.
  - Provide routing matrix/examples for the six required cases and explicit
    negative fixtures (for example: durable behavior mislabeled disposable to
    skip safeguards; sensitive prototype with no risk overlay; over-ceremonious
    full spec/TDD for quick reversible observation; missing budget/stop rule;
    treating unresolved unknown as confirmed).
- **F1 — model-free comparison evidence (`docs/evals/exploratory-routing.md`).**
  Record a model-free comparison of direct prompting, current existing
  composition and the adaptive route across the six scenario categories:
  what each route would ask/cite, minimal artifacts/docs it would require,
  questions and human interventions estimated/recorded by walkthrough,
  negative-fixture outcomes and limitations. Keep this explicitly model-free/
  design evidence (no live model/session or paid benchmark); measure/report
  observable table/document counts, route/artifact differences and honest
  unknowns (time/tokens/behavior unmeasured without an approved live pilot).
  Publish limitations and any negative/inconclusive finding rather than a
  superiority claim.

## Non-Goals

- New skill, runtime, CLI command, experiment runner/engine, schema framework,
  mandatory lifecycle/profile, installer or production code.
- Paid/model/network/live comparison or behavioral/outcome claims; changing
  `find-blind-spots`/other skills or frozen discovery corpus; changing policy/
  milestones beyond activation or release tag.
- Replacing #93 experiment contract/verifier, #94 disposition or #95 live
  evaluation; duplicating existing capabilities or scaffolding empty docs.

## Acceptance Criteria

1. `docs/analysis/exploration/routing.md` defines the exploratory activity
   contract/routing using existing capabilities only: six activity types with
   independent activity/durability/risk/evidence-rigor dimensions and mixed
   activities, minimal question/scope/criteria/budget/disposition, optional
   L0–L3 depth and no mandatory stages/scaffolding, explicit unknowns/stop
   rules, safety/authorization preserved, readiness-to-explore vs
   readiness-to-ship distinction, routing examples and negative fixtures.
2. `docs/evals/exploratory-routing.md` records a model-free comparison of
   direct/current/adaptive routes across the required scenarios, observable
   artifact/question/table differences, negative-fixture outcomes and honest
   limitations/unknowns with no paid/live comparison or superiority claim.
3. No new skill/executable code/runner/runtime dependency/mandatory lifecycle,
   paid draw, policy change beyond horizon activation or tag; only the three
   declared files change; evidence audit, lib tests and spec-check pass.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** define exploratory activity rules and adaptive routing
  using existing capabilities only, covering six activity scenarios, independent
  activity/durability/risk/rigor, optional L0-L3 depth, no mandatory stages or
  empty scaffolding, explicit unknowns/stop/safety rules and readiness-to-explore
  vs readiness-to-ship; **MUST** include routing examples/negative fixtures and
  model-free direct/current/adaptive comparison evidence with honest limits.
  **MUST NOT** add a new skill/engine/runner/runtime dependency/mandatory
  lifecycle, run paid/live comparisons or claim superiority; **SHOULD** use the
  accepted glossary terms and existing composition.
- Entities: Exploratory activity (prototype/PoC/spike/experiment/durable work),
  Exploration disposition (discard/iterate/retain evidence/promote),
  activity/durability/risk/evidence-rigor dimensions, L0-L3 optional depth,
  minimal question/scope/criteria/budget/disposition, readiness to explore vs
  ship, negative fixtures, direct/current/adaptive route comparison.
- Approach: read glossary/service blueprint/principles/#87 protocol/#97
  discovery/bootstrap readiness evidence; write routing contract and evidence
  tables; exercise negative cases and model-free route walkthroughs; record
  limits/unknowns; run gates/spec-check.
- Structure: `docs/analysis/exploration/routing.md`,
  `docs/evals/exploratory-routing.md`, this spec; no code/skill/runtime files.
- Operations: define activity taxonomy/routing matrix/minimal contracts; map
  existing composition per scenario; write negative fixtures and comparison
  evidence; verify links/claims, update Results; run gates.
- Norms: concise accessible Markdown using accepted glossary/evidence
  vocabulary; design principles Proportionality, Human authority, Honest
  degradation, Empirical improvement, Existing tools first, Intent continuity,
  Portability and Composability respected; no fabricated metrics or live claim.
- Safeguards: **MUST NOT** add skill/code/runtime dependency, modify skills/
  runner/frozen corpus/policy/history, run model/network/paid session or claim
  measured behavior/outcome; restore any temp probes and only declared files
  change.
- Tests: `node scripts/check-evidence.mjs`, `node --test scripts/lib/*.test.mjs`,
  `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0169-exploratory-routing.md --base HEAD~1`;
  inspect links/negative fixtures/model-free boundaries.

## Results

Implemented as docs/evidence only with the exact three declared files:

- `docs/analysis/exploration/routing.md` — exploratory activity contract and
  adaptive routing using existing capabilities only: prototype/PoC/spike/
  experiment/durable distinction plus sensitive prototype scenario; independent
  activity/durability/risk/evidence-rigor dimensions and mixed activities;
  minimal question/scope/criteria/budget/disposition; optional `L0`–`L3` depth
  with no mandatory stages or empty scaffolding; explicit unknowns/stop/safety/
  authorization rules; readiness-to-explore vs readiness-to-ship; composition
  mapping to `find-blind-spots`, bootstrap risk overlays/docs readiness,
  `groom-backlog`, `write-implementation-prompt`/`implement-from-prompt` and the
  existing evidence/evaluation protocol; six worked routes and seven negative
  fixtures (including durable-mislabeled-disposable, sensitive prototype without
  overlay, over-ceremony, missing budget/stop, unresolved unknown treated as
  confirmed, experiment without predeclared oracle and empty scaffolding).
- `docs/evals/exploratory-routing.md` — model-free direct/current/adaptive
  comparison across all six scenarios with observable persisted-doc, field,
  risk-overlay, question, authorization and disposition counts; table/document
  differences; negative-fixture outcomes; honest limits and unmeasured
  unknowns/time/tokens/human behavior without an approved live pilot; no
  paid/live/draw or superiority claim.
- `docs/specs/active/SPEC-0169-exploratory-routing.md` — status implemented and
  this Results record.

Verification:

- `node scripts/check-evidence.mjs` — passed (no run dirs or paid/live session
  added; eval document not a run citation).
- `node --test scripts/lib/*.test.mjs` — passed.
- `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0169-exploratory-routing.md --base HEAD~1`
  — passed after commit, confirming exact three declared files.
- No new skill, executable code, runner, runtime dependency, policy/horizon
  change or paid draw; only the three declared files change. Negative finding
  kept honest: adaptive does not reduce walkthrough questions/docs on the
  durable feature case and adds contract fields/overlay checks whose real burden
  and outcome benefit remain unmeasured without an authorized live pilot.
