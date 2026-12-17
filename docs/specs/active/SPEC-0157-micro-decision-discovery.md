---
id: SPEC-0157
title: find-blind-spots defaults to concise micro-decision discovery
status: implemented
priority: high
milestone: V2.14.0
capabilities:
  - pipeline
  - design
  - evals
task: TASK-179
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-179 - discovery-make-find-blind-spots-a-micro-decision-first-experience.md
  - https://github.com/ricardowendell/peritia/issues/97
  - https://github.com/ricardowendell/peritia/issues/40
  - docs/product/vision.md
  - docs/product/principles.md
  - docs/product/service-blueprint.md
  - docs/glossary.md
  - docs/analysis/discovery/protocol.md
  - docs/specs/active/SPEC-0140-discovery-baseline-protocol.md
  - docs/specs/active/SPEC-0141-adaptive-discovery-domain-modeling.md
  - docs/specs/active/SPEC-0142-discovery-evaluation-dogfooding.md
  - docs/specs/active/SPEC-0146-decision-integrity-glossary-adr.md
  - docs/specs/active/SPEC-0147-decision-frontier-readiness.md
  - docs/specs/active/SPEC-0148-domain-projection.md
related_decisions: []
depends_on: []
blocks:
  - SPEC-0158-proposal-only-capture-handoff
  - SPEC-0160-discovery-dx-evaluation
files:
  - skills/find-blind-spots/SKILL.md
  - skills/find-blind-spots/references/question-graph.md
  - skills/find-blind-spots/references/domain-modeling.md
  - evals/find-blind-spots/cases.md
  - evals/find-blind-spots/fixtures/7/AGENTS.md
  - evals/find-blind-spots/fixtures/7/plan.md
  - docs/evals/coverage.md
  - docs/evals/micro-decision-discovery.md
  - docs/specs/active/SPEC-0157-micro-decision-discovery.md
tests:
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/check-discovery-protocol.mjs --corpus docs/analysis/discovery/scenarios.json
  - node --test scripts/lib/discovery-protocol.test.mjs
  - node --test scripts/lib/evals/*.test.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/check-sensor-parity.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0157-micro-decision-discovery.md
---

# SPEC-0157: find-blind-spots defaults to concise micro-decision discovery

> **V2.14 developer-experience slice (#97, parent #40).** Makes atomic,
> independently approvable propositions the default `find-blind-spots`
> interaction, with recommendation-led brevity and explicit shortcut/consent
> semantics. No new skill, plugin, runtime, DSL or decision model; no canonical
> document writes during the interview; no paid draw.

## Purpose

The shipped adaptive-discovery skill (`SPEC-0140`–`SPEC-0142`) added
repository grounding, progressive domain modeling and question-graph
discipline, but maintainer dogfooding after `V2.6.0` found the interaction less
pleasant than the sequential, quick-to-review/approve `grill-with-docs`
experience. One question per turn is already required by `SKILL.md`, but it
does not guarantee low cognitive load or a consistently recommended, atomic
proposition. This slice makes the conversational surface concise and
micro-decision-first while keeping deep investigation, adversarial thinking and
domain modeling behind it, and reconciles the shipped discovery protocol,
checker and decision/domain contracts before changing behavior.

## User Outcome

A developer challenging a plan sees one concrete, independently approvable
proposition per turn (normally yes/no or small mutually exclusive options),
with the recommended answer, one trade-off/reason and a compact evidence
pointer when material. They can answer naturally or with `y`/`n`/`why`/
`skip`/`back`/`status`/`done`, reject without implying the inverse, reopen
dependent decisions with `back`, and leave with material blockers, deferred
items and the recommended next activity preserved. A clear low-risk reversible
change still gets a direct answer without interview ceremony; the interview
writes no files and never invents consent, rationale or domain facts.

## Scope

- **F0 — micro-decision interaction contract in `find-blind-spots`
  (`skills/find-blind-spots/SKILL.md` and relevant references).**
  Make the micro-decision-first style the default, not a separate lightweight
  mode:
  - ground material facts in relevant repository evidence incrementally (do not
    investigate exhaustively or ask what the repository answers); label
    uncertainty for missing/contradictory evidence and ask only when
    consequential;
  - ask one atomic question per turn, normally a concrete yes/no proposition
    (or small mutually exclusive options when genuinely necessary); no compound
    consent, multi-question questionnaires or long recap before each question;
    use a short open question when actual human intent is unknown;
  - lead with the question, then give the recommended answer, one trade-off or
    reason, and a compact evidence pointer when material. Target **40–80 words
    total** (shorter is good; longer only when needed for informed consent);
    avoid boilerplate, repeated process narration, decision-graph dumps and
    unnecessary ADR suggestions. State the recommendation explicitly without
    forcing a yes;
  - rank the frontier by blocking dependencies, cost of reversal,
    uncertainty/risk reduced and human effort; resolve upstream decisions before
    downstream ones; skip repository-answerable or immaterial questions; leave
    low-risk delegated details to the agent only within authorized scope. Do
    not invent a numerical priority engine;
  - reveal progressive domain modeling through concrete examples and
    counterexamples (ubiquitous language, boundaries, invariants, failure cases)
    without asking the user to build a domain model; load the progressive
    domain reference only when terminology/rules are unclear;
  - keep natural language primary and document optional shortcuts:
    `y`/`yes`, `n`/`no`, option number, `why`, `evidence`, `skip`/`defer`,
    `back`, `status`, `done`. Clarification commands never advance the frontier;
    `no` rejects rather than approving the inverse; `back` reopens affected
    dependent decisions; `done` never resolves blockers; defer retains blocking
    status and rationale when provided; acceptance binds only the exact
    presented proposition and stated conditions;
  - preserve the low-risk direct path, the existing candidate/hypothesis/decision
    and accepted-risk rules, no-file-writes boundary, question-graph/readiness
    markers and offer-only `record-decision`/domain-owner handoffs;
  - at exit report material unresolved blockers, deferred items and recommended
    next activity; distinguish ready to explore from ready to implement; do not
    force the whole decision tree to close if the user stops;
  - keep the skill id (`find-blind-spots`), description triggers,
    `stack-agnostic: true` and portable Markdown package. Reconcile (without
    rewriting) `SPEC-0140`, `SPEC-0141`, `SPEC-0142` and the
    `SPEC-0146`–`SPEC-0148` decision/domain contracts and existing references
    before changing wording; preserve shipped protocol guarantees and
    historical evidence.
- **F1 — demonstration and focused checks (`evals/find-blind-spots/cases.md`,
  `evals/find-blind-spots/fixtures/7`, `docs/evals/micro-decision-discovery.md`,
  `docs/evals/coverage.md`).**
  Add concise recommendation-led transcript examples in
  `docs/evals/micro-decision-discovery.md` for architecture, domain ambiguity,
  failure mode, correction, low-risk direct work and a prototype. Each example
  shows the atomic question, recommendation, trade-off/evidence pointer,
  concise user answer and state update, including `n`/`skip`/`back`/`done`
  semantics and candidate-vs-accepted boundaries. Add one staged single-prompt
  eval case 7/fixture 7 using existing eval machinery (e.g. a plan needing one
  micro-decision recommendation, no files written) and update
  `docs/evals/coverage.md`; do not rewrite the frozen discovery protocol,
  scenario corpus, checker schema or eval runner. Verify with existing
  model-free checks and map the examples to the existing protocol guarantees;
  capture first-use dogfood feedback and unresolved trade-offs honestly in the
  evidence doc.

## Non-Goals

- New plugin, MCP server, runtime, DSL, rule engine, persistent decision model,
  schema/runner rewrite or discovery-corpus rewrite; no new public skill.
- Canonical document writes during the interview, automatic ADR/glossary
  updates, invented rationale/owner/domain facts, hidden approval or inferred
  consent; no changes to `record-decision`/`groom-backlog` skills or
  validators.
- Editing frozen historical evidence/specs, `docs/analysis/discovery/protocol.md`
  baseline pins or scenarios; no paid/model/network draws, release horizon or
  tag; no claim of improved engineering outcomes without measured evidence
  (DX evaluation is a separate slice, #99).

## Acceptance Criteria

1. `skills/find-blind-spots/SKILL.md` keeps its id, trigger description,
   `stack-agnostic: true` and portable Markdown boundary while making
   micro-decision-first behavior the default: repository grounding, one atomic
   question per turn, recommendation/trade-off/evidence pointer, 40–80 word
   design target (not a hard gate), frontier ranking without a numeric engine,
   progressive domain modeling, explicit shortcut semantics and binding
   scope/conditions, low-risk direct path, exit summary and ready-to-explore
   versus ready-to-implement distinction, and the no-writes/no-invented-consent
   boundary.
2. Relevant references (`references/question-graph.md`,
   `references/domain-modeling.md`) are consistent with the contract: reject,
   defer, reconsider, `back`, `done` and stop semantics retain uncertainty and
   reopen dependent decisions; candidates/hypotheses never become accepted
   glossary or downstream obligations; existing `SPEC-0146`–`SPEC-0148`
   handoff/readiness/domain semantics are preserved without a parallel model.
3. `docs/evals/micro-decision-discovery.md` contains the six labeled concise
   recommendation-led transcript examples (architecture, domain ambiguity,
   failure mode, correction, low-risk direct work, prototype), including
   shortcut/rejection/back/done/defer behavior and state updates, with honest
   first-use feedback/limitations and no paid-run claim.
4. One staged eval case 7/fixture 7 (`evals/find-blind-spots/cases.md`,
   `fixtures/7/AGENTS.md`, `fixtures/7/plan.md`) and the updated
   `docs/evals/coverage.md` parse/stage cleanly with existing machinery; the
   frozen discovery corpus/checker and all listed gates pass with only
   declared files changed.
5. No new skill/plugin/runtime/DSL, schema/runner rewrite, canonical file
   write, paid/model/network draw, policy/horizon change or historical evidence
   rewrite is introduced; the change remains bounded to the declared files.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** make atomic, independently approvable propositions
  the default `find-blind-spots` interaction with recommendation/trade-off and
  explicit shortcut/consent semantics while keeping skill id/triggers/
  stack-agnostic boundary; **MUST** preserve the low-risk direct path,
  progressive domain modeling, candidate/decision boundary, no-file-writes and
  existing decision/domain contracts. **MUST NOT** add a plugin/runtime/DSL,
  rewrite the discovery protocol/corpus/checker/eval runner, write canonical
  files during the interview, infer consent/owner/rationale or run paid
  evaluations. **SHOULD** add six concise transcript examples, one staged eval
  case 7/fixture 7, coverage/evidence updates and first-use feedback.
- Entities: atomic micro-decision proposition, recommendation, trade-off,
  evidence pointer, shortcut/command (`y`/`n`/`why`/`skip`/`defer`/`back`/
  `status`/`done`), candidate/hypothesis/decision, blocking/non-blocking
  question, accepted risk, domain term/invariant, ready-to-explore vs
  ready-to-implement.
- Approach: reconcile existing discovery protocol/decision/domain contracts
  first; revise SKILL/references around the existing skill; demonstrate
  transcripts and add one staged case using existing eval machinery; run
  model-free gates and record evidence.
- Structure: only `skills/find-blind-spots/` Markdown files, `evals/
  find-blind-spots/` case/fixture 7, `docs/evals/coverage.md`, one new evidence
  doc `docs/evals/micro-decision-discovery.md` and this spec.
- Operations: update skill/references; add transcript examples/evidence and
  staged case/fixture; update coverage; run validate-skills, eval check,
  discovery-protocol checker/tests, eval/lib tests, sensor parity, evidence
  audit and spec-check; record Results.
- Norms: concise stack-agnostic skill prose (no hardcoded runtime command in
  validated SKILL text), no dependency, preserve historical specs/evidence;
  design principles: Outcome over mechanism, Value before configuration,
  Proportionality, Evidence over assertion, Intent continuity, Composability,
  Contextual expertise, Existing tools first, Honest degradation, Human
  authority, Empirical improvement and Portability are respected (no mandatory
  file, no effectful write, no model judgment as truth, no inferred consent).
- Safeguards: **MUST NOT** modify `record-decision`/`groom-backlog` skills or
  validators, frozen protocol/corpus/scenarios, eval runner/schema, skills
  other than `find-blind-spots`, policy/milestones or historical evidence; no
  hidden writes, no invented user rationale/owner, no paid/model/network draw
  or release/horizon authorization; note price/context limits honestly.
- Tests: validate-skills, eval check/coverage, discovery-protocol corpus and
  tests, eval/lib tests, sensor parity, evidence audit, spec-check; manual
  transcript/check review against each acceptance criterion.

## Results

Implemented 2026-12-17 without a paid/model run, new skill/runtime/plugin,
schema/runner rewrite, canonical write or change to frozen historical
protocol/corpus.

- `skills/find-blind-spots/SKILL.md` (105 lines; SHA-256 `2e759cf7…`) keeps the
  id, trigger description and `stack-agnostic: true` while making
  micro-decision-first behavior the default: repository grounding, one atomic
  proposition per turn, recommendation/trade-off/evidence pointer, 40–80 word
  design target (usability proxy), frontier ranking without numeric engine,
  progressive domain modeling, shortcut/consent semantics, low-risk direct
  path, exit blocker/next-activity summary and ready-to-explore vs
  ready-to-implement distinction. `references/question-graph.md` now records
  the ephemeral Conversation frontier and `y`/`n`/`why`/`evidence`/`skip`/
  `defer`/`back`/`status`/`done` consent/reopen semantics;
  `references/domain-modeling.md` frames terminology as micro-decisions.
- `docs/evals/micro-decision-discovery.md` records pinned inputs, exact
  commands/results, six labeled concise recommendation-led transcripts
  (architecture, domain ambiguity, failure mode, correction, low-risk direct
  work, prototype with defer/done), first-use author dogfooding notes and
  limitations; no paid/model or usability claim is made. Staged case 7 and
  fixture 7 were added with existing eval machinery; coverage is now 136 cases
  (134 runnable, 2 manual, 134 fixtures; find-blind-spots 7/2/0 trees 4–7).
  Frozen `docs/analysis/discovery/scenarios.json` remains 13 scenarios.
- Gates: validate-skills 18 SKILL.md all clear; eval check 136 cases no
  findings; discovery protocol checker 13 scenarios ok and 13 tests pass; 327
  lib tests and 575 eval-lib tests pass; sensor parity 2/2; evidence audit 6
  docs/0 errors/0 warnings; spec-check contract holds. Only declared files
  changed; no new dependency/runtime/paid draw/tag.
