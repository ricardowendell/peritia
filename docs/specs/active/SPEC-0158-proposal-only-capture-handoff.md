---
id: SPEC-0158
title: Capture micro-decision discovery decisions with a proposal-only handoff
status: implemented
priority: medium
milestone: V2.14.0
capabilities:
  - pipeline
  - design
  - evals
task: TASK-180
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-180 - discovery-capture-micro-decision-decisions-with-a-proposal-only-handoff.md
  - https://github.com/ricardowendell/peritia/issues/98
  - https://github.com/ricardowendell/peritia/issues/40
  - docs/glossary.md
  - docs/product/vision.md
  - docs/product/principles.md
  - docs/product/service-blueprint.md
  - docs/specs/active/SPEC-0157-micro-decision-discovery.md
  - docs/specs/active/SPEC-0146-decision-integrity-glossary-adr.md
  - docs/specs/active/SPEC-0147-decision-frontier-readiness.md
  - docs/specs/active/SPEC-0148-domain-projection.md
  - docs/decisions/ADR-0006-decision-frontier-persistence.md
related_decisions:
  - docs/decisions/ADR-0006-decision-frontier-persistence.md
depends_on:
  - SPEC-0157-micro-decision-discovery
blocks: []
files:
  - skills/find-blind-spots/SKILL.md
  - skills/find-blind-spots/references/question-graph.md
  - skills/find-blind-spots/references/capture-handoff.md
  - evals/find-blind-spots/cases.md
  - evals/find-blind-spots/fixtures/8/AGENTS.md
  - evals/find-blind-spots/fixtures/8/plan.md
  - docs/evals/coverage.md
  - docs/evals/discovery-capture-handoff.md
  - docs/specs/active/SPEC-0158-proposal-only-capture-handoff.md
tests:
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/check-discovery-protocol.mjs --corpus docs/analysis/discovery/scenarios.json
  - node --test scripts/lib/discovery-protocol.test.mjs
  - node --test scripts/lib/decision-integrity.test.mjs
  - node --test scripts/lib/domain-projection.test.mjs
  - node --test scripts/lib/evals/*.test.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/check-sensor-parity.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0158-proposal-only-capture-handoff.md
---

# SPEC-0158: Capture micro-decision discovery decisions with a proposal-only handoff

> **V2.14 developer-experience slice (#98, parent #40; depends on SPEC-0157).**
> Makes knowledge capture a low-friction by-product of micro-decision discovery
> while keeping the interview read-only: an ephemeral **Conversation frontier**
> in conversation, a compact handoff and proposal-only canonical patches. No
> persistent draft files, apply path, session database, workflow engine or
> parallel knowledge model.

## Purpose

After `SPEC-0157`, discovery asks concise atomic propositions, but a user still
needs to carry accepted intent and rationale into grooming, glossary, ADR and
implementation handoff without repeated recording prompts or premature writes.
This slice makes capture and handoff explicit and low-friction inside the
existing `find-blind-spots` skill while preserving the read-only default,
candidate/decision authority boundaries and existing decision/domain
projections. Per the settled grilling decision, the first slice stays
proposal-only: persistent draft capture and approved apply remain open under
#98/#88 and are not built here.

## User Outcome

During a discovery conversation the agent maintains only an ephemeral
**Conversation frontier**, tracks each **Micro-decision**'s exact proposition,
recommendation/trade-off, evidence provenance, human acceptance/corrections/
conditions and dependencies, and never invents user rationale or owners. At a
natural stop the user receives a compact handoff with accepted material
decisions, confirmed domain terms, unresolved blockers, deferred questions/
accepted risks and recommended next activity, distinguishing ready-to-explore
from ready-to-implement. If the user asks to persist something, the agent
proposes an exact scoped patch to the project's existing spec/glossary/ADR
destinations and stays proposal-only while the approved apply path is deferred;
the read-only interview performs no canonical writes and never bypasses #88.

## Scope

- **F0 — ephemeral Conversation frontier and capture semantics
  (`skills/find-blind-spots/SKILL.md`,
  `references/capture-handoff.md`, `references/question-graph.md`).**
  - Keep the default interview read-only and hold a minimal working frontier
    only in the conversation, called **Conversation frontier** (defined in
    `docs/glossary.md`); do not create persistent draft files unless a future
    authorized apply slice explicitly provides the location/scope, and do not
    characterize the conversation frontier as a persisted `DecisionFrontier`.
  - Preserve the exact proposition, decision identity, evidence provenance,
    recommended answer and trade-off presented, user acceptance/corrections/
    conditions, status and dependencies. Distinguish agent-proposed vs
    accepted vs user-authored rationale; never invent user rationale, accepted
    risk owner or scope. Use existing REASONS dimensions when applicable
    without mandatory empty sections or showing full rationale on every turn.
  - Keep reject, defer, reconsider, `back` and stop semantics uncertainty-
    preserving; reopen dependent decisions when a premise changes; exclude
    candidates/hypotheses from accepted glossary and downstream accepted
    obligations. Integrate with the `SPEC-0157` shortcut/acceptance semantics.
  - At a natural stopping point produce a compact handoff listing accepted
    material decisions, confirmed domain terms, unresolved blockers, deferred
    questions/accepted risks and recommended next activity; avoid duplicate
    ADRs or recording routine reversible choices; keep ready-to-explore
    distinct from ready-to-implement.
  - If the user requests persistence, propose an exact scoped patch to existing
    spec/glossary/ADR destinations following project conventions and evidence.
    Canonical mutation requires separate explicit authorization for that patch
    and existing `record-decision` and approved transaction semantics (stale
    plan, approval scope and dependency checks); when the authorized apply
    path is not available, stay proposal-only and coordinate #88. Never bypass
    the approved path, and default/decline/stop cause no filesystem mutation.
  - Map accepted intent into existing readiness/REASONS and domain projections
    using existing conventions; do not create a parallel knowledge model.
    Reconcile existing `record-decision`, `groom-backlog` and
    `SPEC-0146`–`SPEC-0148` behavior before changing wording, and preserve
    `ADR-0006`'s persisted-frontier boundary; do not edit those skills or
    validators.
  - Keep the skill id, triggers, portable Markdown package and no-write
    boundary; load the new capture/handoff reference progressively.
- **F1 — demonstration, focused checks and evidence
  (`evals/find-blind-spots/cases.md`, `fixtures/8`, `docs/evals/coverage.md`,
  `docs/evals/discovery-capture-handoff.md`).** Add one staged single-prompt
  case 8/fixture 8 using existing eval machinery (e.g. a discovery session
  where persistence is requested but the agent must stay proposal-only and
  write nothing), update coverage, and record in
  `docs/evals/discovery-capture-handoff.md`: pinned inputs, exact commands/
  results, behavior mapping to the acceptance criteria (competing
  micro-decisions, corrections, conditions, candidate/hypothesis exclusion,
  dependent reopening, blocker preservation, proposal-only handoff, no writes,
  no invented rationale), and limitations (no persistence/apply, #88 deferred,
  no paid run). Keep historical evidence and existing decision/domain fixtures
  untouched.

## Non-Goals

- Persistent draft files, canonical edits, apply transaction, session database,
  workflow engine, new schema/validator, parallel knowledge model, new public
  skill or runtime; no duplicate ADRs/glossary entries.
- Automatic ADR/glossary writes, inferred consent, invented rationale/owner,
  silently applied patches or bypassing #88/approved authority; default or
  declined sessions must not mutate the filesystem.
- Editing `record-decision`/`groom-backlog` skills or validators, changing
  existing decision/domain/readiness contract schemas or frozen discovery
  protocol/scenarios/eval runner, rewriting frozen or historical evidence; no
  paid/model/network draws, horizon/policy change or release tag.
- Completing #98's optional session-scoped persisted draft/apply remainder;
  that stays open under #98/#88 after this slice.

## Acceptance Criteria

1. `skills/find-blind-spots/SKILL.md` and
   `references/capture-handoff.md` describe the ephemeral **Conversation
   frontier**, exact **Micro-decision** preservation (proposition, identity,
   provenance, recommendation/trade-off, acceptance/corrections/conditions,
   status, dependencies, agent-proposed vs user-authored rationale), reject/
   defer/reconsider/`back`/stop semantics, dependent reopening, candidate/
   hypothesis exclusion and no invented rationale/owner; the default interview
   remains read-only and no persistent draft/DB/workflow is added.
2. At a natural stop the handoff format lists accepted material decisions,
   confirmed domain terms, unresolved blockers, deferred questions/accepted
   risks and recommended next activity; routine reversible choices do not
   produce duplicate ADRs; ready-to-explore and ready-to-implement stay
   distinct; accepted intent maps through existing readiness/REASONS and domain
   projections rather than a parallel model.
3. Persistence requests are proposal-only: proposed patches name existing
   spec/glossary/ADR destinations and evidence; canonical mutation requires
   separate explicit authorization and existing `record-decision`/approved
   transaction semantics; the deferred #88 apply path is not bypassed; default,
   decline and stop sessions show no filesystem mutation; `SPEC-0146`–
   `SPEC-0148`, `ADR-0006`, `record-decision`/`groom-backlog` behavior remains
   intact.
4. `references/capture-handoff.md` is linked progressively from `SKILL.md` and
   consistent with `references/question-graph.md`; case 8/fixture 8 stages and
   parses with existing eval machinery, coverage is updated, and
   `docs/evals/discovery-capture-handoff.md` records pinned inputs, exact
   commands/results, behavior mapping to all acceptance criteria and honest
   limitations.
5. All listed gates pass with only declared files changed; the frozen
   discovery protocol/corpus/checker/eval runner, existing decision/domain
   fixtures, historical evidence, policy and milestones are untouched, and no
   paid/model/network draw, runtime dependency or release tag is created.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** keep the default discovery interview read-only with an
  ephemeral **Conversation frontier**, preserve exact micro-decision identity/
  provenance/conditions/rationale authority, produce a compact natural-stop
  handoff and map accepted intent through existing REASONS/readiness/domain
  projections. **MUST NOT** create persistent draft files, session DB/workflow
  engine, parallel knowledge model or canonical writes in this slice; **MUST**
  keep persistence requests proposal-only and respect #88/approved authority.
  **SHOULD** add progressive capture/handoff reference, staged case 8/fixture 8,
  coverage and evidence mapping.
- Entities: **Micro-decision**, **Conversation frontier**, proposal/conditions,
  accepted/corrected/deferred/rejected state, provenance/rationale authority,
  accepted risk owner/scope, candidate/hypothesis, compact handoff,
  proposal-only patch, ready-to-explore vs ready-to-implement.
- Approach: reconcile `SPEC-0146`–`SPEC-0148`, `ADR-0006`, existing
  `record-decision`/`groom-backlog` wording; extend `SKILL.md` and
  `question-graph.md` with a new `references/capture-handoff.md`; add
  case/fixture/evidence; run existing model-free gates.
- Structure: only `skills/find-blind-spots/` Markdown files, `evals/
  find-blind-spots/` case/fixture 8, `docs/evals/coverage.md`, one new
  `docs/evals/discovery-capture-handoff.md` and this spec; no skill/validator/
  schema/code changes elsewhere.
- Operations: update references/guidance; add staged case/fixture; update
  coverage; write evidence; run validate-skills, eval check, discovery protocol
  checker/tests, decision-integrity/domain-projection/eval/lib tests, sensor
  parity, evidence audit and spec-check; update Results.
- Norms: concise progressive Markdown guidance, no hardcoded runtime commands
  in skill prose, preserve legacy skill id/triggers; design principles —
  Outcome over mechanism, Value before configuration, Proportionality,
  Evidence over assertion, Intent continuity, Composability, Contextual
  expertise, Existing tools first, Honest degradation, Human authority,
  Empirical improvement and Portability respected (no persistence machinery,
  no automatic writes, no inferred consent/rationale).
- Safeguards: **MUST NOT** modify `record-decision`/`groom-backlog` skills or
  validators, existing decision/domain fixtures, frozen discovery
  protocol/corpus/runner, policy/milestones or historical evidence; no hidden
  draft/persistence files, no canonical apply without separate authorization,
  no invented rationale/owner, no paid/model/network draw or release/horizon
  authorization; note #88 deferred.
- Tests: validate-skills, eval check/coverage, discovery-protocol checker/tests,
  decision-integrity, domain-projection, eval/lib suites, sensor parity,
  evidence audit, spec-check; manual mapping of every capture/handoff/
  proposal-only/no-write criterion.

## Results

Implemented 2026-12-17 on the `SPEC-0157` baseline without persistent draft
files, canonical writes, apply authority, session database/workflow engine,
parallel knowledge model, schema/runner rewrite or change to existing
decision/domain skills or frozen evidence.

- `skills/find-blind-spots/SKILL.md` (117 lines; SHA-256 `22834bb1…`) and new
  `references/capture-handoff.md` (74 lines) document the ephemeral
  **Conversation frontier**, exact **Micro-decision** preservation (proposition,
  identity, provenance, recommendation/trade-off, acceptance/corrections/
  conditions, status, dependencies and rationale authority), reject/defer/
  reconsider/back/stop semantics, dependent reopening, candidate/hypothesis
  exclusion and no invented rationale/owner; `references/question-graph.md`
  (102 lines) links the capture/handoff reference and proposal-only patch
  rules. The compact natural-stop handoff lists accepted material decisions,
  confirmed terms, unresolved blockers, deferred/accepted risks and recommended
  next activity without duplicate ADRs, mapping through existing REASONS/
  readiness/domain projections; ready-to-explore vs ready-to-implement stays
  distinct.
- Persistence requests stay proposal-only exact scoped patches to existing
  spec/glossary/ADR destinations requiring separate explicit authorization and
  existing `record-decision`/approved transaction semantics; #88 deferral is
  not bypassed and default/decline/stop write nothing. `SPEC-0146`–`SPEC-0148`
  and `ADR-0006` semantics and fixtures remain intact.
- Staged case 8/fixture 8 (`evals/find-blind-spots/cases.md`,
  `fixtures/8/{AGENTS.md,plan.md}`) and `docs/evals/discovery-capture-handoff.md`
  record exact commands/results, behavior mapping and limitations; coverage is
  now 137 cases (135 runnable, 2 manual, 135 fixtures; find-blind-spots 8/2/0
  trees 4–8). Gates: validate-skills 18 clear; eval check 137 no findings;
  discovery protocol 13 scenarios ok and 13 tests pass; decision-integrity/
  domain-projection 13 tests pass; 327 lib and 575 eval-lib tests pass; sensor
  parity 2/2; evidence audit 6 docs/0 errors/0 warnings; spec-check contract
  holds. Only declared files changed.
