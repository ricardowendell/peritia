---
spec: SPEC-0157
spec_sha: 31ddb91d9c9f595834d72c540ca0a29e079a2bf0e0bf5a04f83cfd0a0a192fc6
contract_sha: bd6a15247e6b9d488c1f378028bb6c93aa1f7d654babb179884f5d3e060d7013
---

# Implementation Prompt: SPEC-0157 find-blind-spots defaults to concise micro-decision discovery

## Source Spec

- docs/specs/active/SPEC-0157-micro-decision-discovery.md

## Requirements

- [required] [OB-1] MUST make atomic, independently approvable propositions the default `find-blind-spots` interaction with recommendation/trade-off and explicit shortcut/consent semantics while keeping skill id/triggers/stack-agnostic boundary (source: SPEC-0157 OB-1).
- [required] [OB-2] MUST preserve the low-risk direct path, progressive domain modeling, candidate/decision boundary, no-file-writes and existing decision/domain contracts (source: SPEC-0157 OB-2).
- [required] [OB-3] MUST NOT add a plugin/runtime/DSL, rewrite the discovery protocol/corpus/checker/eval runner, write canonical files during the interview, infer consent/owner/rationale or run paid evaluations (source: SPEC-0157 OB-3).
- [suggested] [OB-4] SHOULD add six concise transcript examples, one staged eval case 7/fixture 7, coverage/evidence updates and first-use feedback (source: SPEC-0157 OB-4).
- [required] [OB-5] MUST NOT modify `record-decision`/`groom-backlog` skills or validators, frozen protocol/corpus/scenarios, eval runner/schema, skills other than `find-blind-spots`, policy/milestones or historical evidence (source: SPEC-0157 OB-5).
- [required] Scope F0: revise `skills/find-blind-spots/SKILL.md` and relevant references for repository-grounded micro-decision-first behavior: one atomic yes/no or small-option proposition per turn, lead with question plus recommended answer, trade-off/reason and compact evidence pointer, 40–80 word target (usability proxy not hard gate), frontier ranking by blocking dependencies/reversal cost/uncertainty/human effort without numeric engine, natural-language primary with optional y/yes, n/no, option number, why, evidence, skip/defer, back, status and done semantics, exact binding acceptance/conditions, low-risk direct path, progressive domain modeling, exit blockers/deferred/next activity and ready-to-explore vs ready-to-implement (source: SPEC-0157 Scope F0).
- [required] Scope F1: add `docs/evals/micro-decision-discovery.md` with six labeled concise recommendation-led transcripts (architecture, domain ambiguity, failure mode, correction, low-risk direct work, prototype) showing atomic question, recommendation, trade-off/evidence pointer, concise user answer and state update including rejection/defer/back/done semantics and candidate-vs-accepted boundaries; add staged eval case 7/fixture 7 via existing machinery, update `docs/evals/coverage.md`, keep frozen discovery corpus/checker unchanged, and capture honest first-use dogfood feedback/limitations (source: SPEC-0157 Scope F1).
- [required] Non-goals: no plugin/MCP/runtime/DSL/rule engine/persistent decision model or new public skill; no canonical document writes, automatic ADR/glossary updates, invented rationale/owner/domain facts, hidden approval/inferred consent or changes to `record-decision`/`groom-backlog`; no editing frozen historical evidence/specs/protocol baseline pins/scenarios; no paid/model/network draws, release horizon/tag or outcome-superiority claim (source: SPEC-0157 Non-Goals).
- [required] Acceptance criteria: satisfy AC-1 through AC-5 with concise micro-decision contract/default behavior in skill/references, consistent existing decision/domain semantics, six transcript examples, staged case 7/fixture 7 and coverage/evidence, all listed gates green and only declared files changed (source: SPEC-0157 Acceptance Criteria).

## Entities

- [required] **Micro-decision** and **Conversation frontier** as defined in `docs/glossary.md`; atomic proposition, recommendation, trade-off, evidence pointer, shortcut/command semantics, candidate/hypothesis/decision, blocking/non-blocking question, accepted risk, domain term/invariant, ready-to-explore vs ready-to-implement (source: SPEC-0157 Prompt Notes Entities).
- [required] Existing discovery/decision/domain contracts: SPEC-0140/0141/0142 protocol guarantees, SPEC-0146/0147/0148 decision integrity/frontier/domain projection, question-graph and progressive domain-modeling references (source: SPEC-0157 Scope F0).
- [suggested] Evidence/check artifacts: `docs/evals/micro-decision-discovery.md`, staged eval case 7 + `evals/find-blind-spots/fixtures/7/{AGENTS.md,plan.md}`, `docs/evals/coverage.md` (source: SPEC-0157 Scope F1).

## Approach

- [required] Reconcile SPEC-0140–SPEC-0142 and SPEC-0146–SPEC-0148 plus existing SKILL/references before changing wording; preserve shipped protocol guarantees and historical evidence (source: SPEC-0157 Scope F0).
- [suggested] Write the staged case 7/fixture and evidence examples first, run the existing gate/checker and observe the new case/transcripts absent or incomplete before updating the skill, then revise SKILL/references and re-run to green (source: SPEC-0157 Scope F1).
- [suggested] Keep deep investigation, adversarial thinking and progressive domain modeling behind the concise conversational surface; use existing eval/protocol machinery without schema changes (source: SPEC-0157 Scope F0/F1).

## Structure

- [write] `skills/find-blind-spots/SKILL.md` (source: SPEC-0157 files)
- [write] `skills/find-blind-spots/references/question-graph.md` (source: SPEC-0157 files)
- [write] `skills/find-blind-spots/references/domain-modeling.md` (source: SPEC-0157 files)
- [write] `evals/find-blind-spots/cases.md` (source: SPEC-0157 files)
- [write] `evals/find-blind-spots/fixtures/7/AGENTS.md` (source: SPEC-0157 files)
- [write] `evals/find-blind-spots/fixtures/7/plan.md` (source: SPEC-0157 files)
- [write] `docs/evals/coverage.md` (source: SPEC-0157 files)
- [write] `docs/evals/micro-decision-discovery.md` (source: SPEC-0157 files)
- [write] `docs/specs/active/SPEC-0157-micro-decision-discovery.md` (source: SPEC-0157 files)
- [read] `docs/glossary.md` (source: SPEC-0157 Entities)
- [read] `docs/analysis/discovery/protocol.md` (source: SPEC-0157 Scope F0)
- [read] `docs/product/principles.md` (source: SPEC-0157 Prompt Notes Norms)
- [read] `docs/product/service-blueprint.md` (source: SPEC-0157 source docs)
- [read] `evals/find-blind-spots/cases.md` (existing cases before append)
- [read] `scripts/lib/discovery-protocol.mjs` (existing guarantees/checker contract)

## Operations

- [required] Step 1: reconcile protocol/decision/domain contracts and existing skill/references; add the staged case 7/fixture 7 and transcript/evidence fixture first, run `node scripts/eval.mjs check --root skills` and observe the new case absent/failing until implemented (red) (source: SPEC-0157 Scope F1, AC-4).
- [required] Step 2: revise `SKILL.md` and consistent references for the micro-decision-first contract while preserving id/triggers/stack-agnostic boundary, low-risk path, candidate/decision/no-write rules and existing handoffs; run `node scripts/validate-skills.mjs --root skills` until green (source: SPEC-0157 Scope F0, AC-1/AC-2).
- [required] Step 3: write `docs/evals/micro-decision-discovery.md` six labeled transcripts and first-use feedback/limitations; update `docs/evals/coverage.md`; run `node scripts/eval.mjs check --root skills`, `node scripts/check-discovery-protocol.mjs --corpus docs/analysis/discovery/scenarios.json` and `node --test scripts/lib/discovery-protocol.test.mjs` until green (source: SPEC-0157 Scope F1, AC-3/AC-4).
- [required] Step 4: run full listed gates (`node --test scripts/lib/evals/*.test.mjs`, `node --test scripts/lib/*.test.mjs`, `node scripts/check-sensor-parity.mjs`, `node scripts/check-evidence.mjs`, `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0157-micro-decision-discovery.md`); update Results/status with observed evidence and confirm only declared files changed (source: SPEC-0157 tests, AC-4/AC-5).

## Norms

- [suggested] Concise stack-agnostic skill prose (no hardcoded runtime command in validated SKILL text), no dependency, preserve historical specs/evidence; design principles Outcome over mechanism, Value before configuration, Proportionality, Evidence over assertion, Intent continuity, Composability, Contextual expertise, Existing tools first, Honest degradation, Human authority, Empirical improvement and Portability respected (source: SPEC-0157 Prompt Notes Norms).
- [suggested] Use existing eval machinery and checker conventions; keep word count a usability proxy, not a hard safety/quality gate, and make no outcome-superiority claim without measured evidence (source: SPEC-0157 Prompt Notes Norms/Safeguards).

## Safeguards

- [required] Do not modify `record-decision`/`groom-backlog` skills or validators, frozen protocol/corpus/scenarios, eval runner/schema, other skills, policy/milestones or historical evidence (source: SPEC-0157 Safeguards, Non-Goals).
- [required] Do not add a plugin/runtime/DSL/rule engine/persistent decision model/new public skill; do not write canonical files during the interview, infer consent/owner/rationale or bypass existing decision/domain contracts (source: SPEC-0157 Non-Goals).
- [required] Do not run paid/model/network draws, create a release tag or claim outcome improvement without measured evidence (source: SPEC-0157 Safeguards, Non-Goals).

## Verification

- [required] [AC-1] Inspect `SKILL.md` for the default micro-decision contract, 40–80 word design target, frontier ranking, progressive domain modeling, shortcut/consent semantics, low-risk direct path, exit summary and no-write boundary; `validate-skills` passes (source: SPEC-0157 AC-1).
- [required] [AC-2] Inspect references for consistent reject/defer/reconsider/back/done/stop semantics, dependent reopening, candidate/hypothesis exclusion and preserved SPEC-0146–SPEC-0148 handoff/readiness/domain semantics (source: SPEC-0157 AC-2).
- [required] [AC-3] Inspect `docs/evals/micro-decision-discovery.md` for six labeled transcript examples, shortcut/back/done/defer behavior, state updates, honest first-use feedback/limitations and no paid-run claim (source: SPEC-0157 AC-3).
- [required] [AC-4] Run `eval check`, discovery-protocol corpus checker/tests, spec-check and listed gates; confirm case 7/fixture 7 stages, coverage updated and only declared files changed (source: SPEC-0157 AC-4).
- [required] [AC-5] Confirm no new skill/plugin/runtime/DSL, schema/runner rewrite, canonical write, paid/model/network draw, policy/horizon change or historical evidence rewrite; report exact commands/results and state any unrun check (source: SPEC-0157 AC-5).

Done when every acceptance criterion passes, listed gates are green with only declared files changed, and this spec's Results and status are updated.
