---
id: SPEC-0141
title: find-blind-spots adapts its interview and adds progressive domain modeling
status: implemented
priority: high
task: TASK-166
milestone: V2.6.0
capabilities:
  - pipeline
  - design
  - evals
profile: feature
created_at: 2026-12-16
updated_at: 2026-12-16
source_docs:
  - backlog/tasks/task-166 - discovery-evolve-find-blind-spots-into-adaptive-discovery-with-progressive-domain-modeling.md
  - https://github.com/ricardowendell/peritia/issues/40
  - docs/milestones/V2.6.0.md
  - docs/strategy/v2/reconciliation.md
  - docs/analysis/discovery/protocol.md
  - docs/analysis/discovery/scenarios.json
  - docs/glossary.md
related_decisions: []
depends_on:
  - SPEC-0140-discovery-baseline-protocol
blocks: []
files:
  - skills/find-blind-spots/SKILL.md
  - skills/find-blind-spots/references/domain-modeling.md
  - skills/find-blind-spots/references/question-graph.md
  - evals/find-blind-spots/cases.md
  - evals/find-blind-spots/fixtures/6/AGENTS.md
  - evals/find-blind-spots/fixtures/6/plan.md
  - docs/evals/coverage.md
  - docs/evals/adaptive-discovery.md
  - docs/specs/active/SPEC-0141-adaptive-discovery-domain-modeling.md
tests:
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/check-discovery-protocol.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0141-adaptive-discovery-domain-modeling.md
  - node scripts/check-sensor-parity.mjs
---

# SPEC-0141: find-blind-spots adapts its interview and adds progressive domain modeling

> **V2.6.0 slice B.** Groomed 2026-12-16 after the baseline/protocol slice
> merged. Keeps the `find-blind-spots` skill id and adversarial triggers; adds
> adaptive interviewing and progressive domain-modeling guidance only in that
> skill. No new public skill, runtime, mandatory files or paid draw.

## Purpose

The baseline `find-blind-spots` is adversarial and one-question-at-a-time, but
does not explicitly recommend decisions with trade-offs, ground factual
questions in the repository first, stop proportionally or guide progressive
domain modeling. This slice evolves the skill users actually invoke, while
keeping its portable Markdown package and existing `record-decision` /
`groom-backlog` ownership boundaries.

## Scope

- **F0 — adaptive interview in `find-blind-spots`.** Update `SKILL.md` (keeping
  `name: find-blind-spots`, `stack-agnostic: true` and existing trigger phrases):
  - **Proportionality first**: a clear low-risk/reversible change answers
    directly with no interview, glossary or ADR ceremony; material ambiguity,
    risk or impact starts the interview.
  - **Repository grounding**: read relevant code, docs, decisions and known
    answers before asking a factual question; ask only what the repository and
    user together cannot answer; never invent facts.
  - **One material question per turn**: never a questionnaire; phrase a
    recommended answer with trade-off (yes/no/yes-with-conditions/defer or a
    concise recommendation) when a defensible recommendation exists, and use an
    open-ended question when actual intent is unknown. Preserve adversarial
    challenges, counterexamples/alternative approaches, cost-of-being-wrong and
    ownership gaps; revise a recommendation when the human supplies evidence or
    correction.
  - **Decision state and no inferred consent**: distinguish candidate,
    hypothesis and human-decided decision; silence, ambiguity, discussion or a
    request to stop never resolves a blocker or records a decision; an earlier
    decision changed by the human reopens/rechecks dependent branches; accepted
    risks need named human owner and bounded scope.
  - **Proportional stop and summary**: stop when every material branch is
    resolved or explicitly deferred with a reason, risks are accepted with
    owner/scope, or the trivial path applies; a user-requested early stop leaves
    unresolved blockers open; end with solid decisions, accepted vs unresolved
    risks and the one thing that would change the plan. Keep no file writes.
  - Keep the existing question-graph/spec readiness rules (`[blocking]`/
    `[non-blocking]`, `(depends on Q-n)`, owner/scope, optional host
    `spec-contract` helper read-only/advisory) without duplicating the helper.
- **F1 — progressive domain-modeling reference.** Add
  `skills/find-blind-spots/references/domain-modeling.md` and route to it when
  terminology, rules, examples or invariants are unclear:
  - detect overloaded/inconsistent terminology and ask which term is canonical
    in context; never invent definitions or business rules;
  - use concrete scenarios/examples/counterexamples and edge cases to test
    rules and invariants; record invariants only when confirmed;
  - distinguish bounded contexts/owners where the same word has different
    meanings; cross-check stated behavior against code/docs and surface
    conflicts as questions;
  - discover existing knowledge owners (existing glossary/domain docs/ADRs) and
    preserve them; do not create mandatory `GLOSSARY.md`, `CONTEXT.md`,
    context-map files or a new domain-modeling skill;
  - domain-modeling guidance lives in this discovery skill; `record-decision`
    and `groom-backlog` are not edited except for conceptual handoff.
- **F2 — decision/domain handoff and evidence.** Make the handoff explicit in
  `SKILL.md` and references: when a real human decision with a trade-off is
  accepted, **offer** recording it through the existing `record-decision` skill
  (or the user's existing decision process); do not write an ADR, update the
  accepted glossary or invent rationale yourself. No suggestion for candidates,
  hypotheses, reversible local or trivial choices. Confirmed domain terms may
  be recorded only after human confirmation and provenance, in the project's
  existing glossary/domain document; otherwise leave them in working text/open
  questions. Update `references/question-graph.md` with the handoff/no-auto-write
  wording. Append one staged single-prompt eval case/fixture (case 6,
  conflicting terminology) and update `docs/evals/coverage.md`; add
  `docs/evals/adaptive-discovery.md` with pinned skill hash, commands/results,
  behavior mapping to protocol guarantees and limitations (no paid/model run, no
  multi-turn behavioral claim). Keep `scripts/check-discovery-protocol.mjs`
  corpus passing; do not edit the frozen baseline/protocol files.

## Non-Goals

- New public domain-modeling skill, mandatory glossary/context files, ontology
  or persistent `DecisionFrontier`; changing `record-decision`/`groom-backlog`.
- Automatic ADR/glossary writes, inferred consent, invented domain/rationale,
  model/assistant approval, or any file writes during the interview.
- Editing the frozen eval runner, discovery protocol/corpus or baseline pin;
  paid A/B/C or multi-turn behavioral evaluation.
- External-repo dogfooding or recording this planning conversation as evidence.

## Acceptance Criteria

1. `skills/find-blind-spots/SKILL.md` keeps its id, stack-agnostic flag and
   adversarial triggers while explicitly covering the proportional trivial
   path, repository-before-factual-question grounding, one material question
   per turn with recommended answer/trade-off or open-ended choice, preserved
   counterexamples/challenges, revision on correction, changed-decision reopen,
   candidate/hypothesis/decision distinction, no inferred consent/stop closure,
   owner/scope accepted risks, proportional stop and no file writes.
2. `references/domain-modeling.md` covers overloaded/conflicting terminology,
   canonical term questions, concrete scenarios/examples/counterexamples,
   confirmed invariants, bounded contexts/owners, code/docs cross-checks and
   existing knowledge owners without mandatory files, invented domain or a new
   public skill; `SKILL.md` links it progressively.
3. `SKILL.md` and references make decision recording an offer-only handoff to
   existing `record-decision` for real accepted trade-offs, forbid automatic
   ADR/glossary writes and avoid suggesting records for candidate/hypothesis/
   reversible/trivial outcomes; `record-decision` and `groom-backlog` are
   byte-identical.
4. One staged case/fixture (case 6) and coverage update are added; the discovery
   protocol corpus remains valid; `docs/evals/adaptive-discovery.md` records
   pinned inputs, exact commands/results and limitations; all listed gates pass
   and only declared files change.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** preserve the skill id and portable Markdown package;
  the interview **MUST NOT** write files or infer consent. Decision recording
  **MUST** be an offer to existing `record-decision`, never automatic.
- Entities: adaptive question, recommendation/trade-off, candidate/hypothesis/
  decision, blocking question, accepted risk, domain term, invariant, bounded
  context, existing knowledge owner.
- Approach: update SKILL and domain reference first, align question-graph
  handoff wording, add staged case/coverage, record evidence.
- Structure: only `skills/find-blind-spots/` files plus eval case/fixture,
  coverage and one evidence doc.
- Operations: write behavior/reference; validate-skills; add case/fixture;
  update coverage; run gates; record Results.
- Norms: concise stack-agnostic skill prose, no hardcoded node command in
  validator-scanned SKILL (use optional helper wording), no dependency.
- Safeguards: **MUST NOT** modify `record-decision`/`groom-backlog`, discovery
  baseline/protocol files, runner or external repos; **MUST NOT** claim paid or
  measured behavior.
- Tests: validate-skills, eval check/coverage, discovery corpus checker,
  spec-check, sensor parity.

## Results

Implemented 2026-12-16 with no paid draws or model run. Rewrote
`skills/find-blind-spots/SKILL.md` (107 lines; new SHA-256 `42af16e8…`) keeping
the skill id, `stack-agnostic`, adversarial triggers and no-write boundary while
adding proportionality/trivial path, repository-before-factual-question
grounding, one material question per turn with recommended answer/trade-off or
open-ended intent discovery, preserved counterexamples and revision on
correction, changed-decision reopen, candidate/hypothesis/decision distinction,
no inferred consent/stop closure, accepted-risk owner/scope, proportional stop
and offer-only `record-decision`/confirmed-term handoff. Added progressive
`references/domain-modeling.md` (terminology, concrete scenarios, invariants,
bounded contexts, code/docs cross-check, existing knowledge owners; no mandatory
files/new skill/invented domain); updated `references/question-graph.md` with
decision/domain handoff and no-auto-write rules. Appended staged case 6/fixture
6 (conflicting terminology) and updated coverage to 130 cases (128 runnable,
2 manual, 128 fixtures). Added evidence `docs/evals/adaptive-discovery.md`;
`record-decision`/`groom-backlog` and the frozen protocol/corpus untouched.
Gates: validate-skills all clear, eval check 130 clean, discovery corpus 12
scenarios ok, 267 lib tests, 575 eval-lib tests, sensor parity 2/2, spec-check
contract holds (one asymmetric depends_on warning against frozen SPEC-0140
blocks). No runner, protocol, paid draw or behavioral claim.
