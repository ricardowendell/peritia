---
spec: SPEC-0158
spec_sha: e4d6571c34cbcb75760be519f05b4045efa7fe331091ad1cefa1a079cae3cddb
contract_sha: a9ed18ff123a46267c06926a385401ec1fb6bf36cacbedf1e7b7719edb1709d3
---

# Implementation Prompt: SPEC-0158 Capture micro-decision discovery decisions with a proposal-only handoff

## Source Spec

- docs/specs/active/SPEC-0158-proposal-only-capture-handoff.md

## Requirements

- [required] [OB-1] MUST keep the default discovery interview read-only with an ephemeral **Conversation frontier**, preserve exact micro-decision identity/provenance/conditions/rationale authority, produce a compact natural-stop handoff and map accepted intent through existing REASONS/readiness/domain projections (source: SPEC-0158 OB-1).
- [required] [OB-2] MUST NOT create persistent draft files, session DB/workflow engine, parallel knowledge model or canonical writes in this slice (source: SPEC-0158 OB-2).
- [required] [OB-3] MUST keep persistence requests proposal-only and respect #88/approved authority (source: SPEC-0158 OB-3).
- [suggested] [OB-4] SHOULD add progressive capture/handoff reference, staged case 8/fixture 8, coverage and evidence mapping (source: SPEC-0158 OB-4).
- [required] [OB-5] MUST NOT modify `record-decision`/`groom-backlog` skills or validators, existing decision/domain fixtures, frozen discovery protocol/corpus/runner, policy/milestones or historical evidence (source: SPEC-0158 OB-5).
- [required] Scope F0: extend `skills/find-blind-spots/SKILL.md` and `references/question-graph.md` with `references/capture-handoff.md`: ephemeral Conversation frontier, exact Micro-decision preservation (proposition, decision identity, evidence provenance, recommendation/trade-off, user acceptance/corrections/conditions, status/dependencies, agent-proposed vs accepted vs user-authored rationale), reject/defer/reconsider/back/stop semantics, dependent reopening, candidate/hypothesis exclusion, no invented rationale/owner/scope, optional REASONS without mandatory empty sections, compact natural-stop handoff (accepted material decisions, confirmed domain terms, unresolved blockers, deferred questions/accepted risks, recommended next activity), ready-to-explore vs ready-to-implement, proposal-only exact scoped patches to existing spec/glossary/ADR destinations with separate canonical authorization/existing record-decision/approved transaction semantics, stale plan/scope/dependency checks and no bypass of #88 (source: SPEC-0158 Scope F0).
- [required] Scope F1: add staged eval case 8/fixture 8 using existing eval machinery (for example a persistence request that must remain proposal-only with no writes), update `docs/evals/coverage.md`, and write `docs/evals/discovery-capture-handoff.md` with pinned inputs, exact commands/results, behavior mapping to all acceptance criteria and honest limitations (no persistence/apply, #88 deferred, no paid run); keep historical evidence and existing decision/domain fixtures untouched (source: SPEC-0158 Scope F1).
- [required] Non-goals: no persistent draft files/canonical edits/apply transaction/session database/workflow engine/new schema/validator/parallel knowledge model/new public skill/runtime; no automatic ADR/glossary writes or inferred consent/rationale; no bypassing #88; no editing record-decision/groom-backlog or frozen discovery/contract fixtures/evidence; no #98 persistence/apply completion, paid draw, policy/horizon change or tag (source: SPEC-0158 Non-Goals).
- [required] Acceptance criteria: satisfy AC-1 through AC-5 with ephemeral Conversation frontier and Micro-decision capture/handoff semantics, proposal-only persistence behavior, no writes/default decline/stop, case/fixture 8 and evidence, listed gates green and only declared files changed (source: SPEC-0158 Acceptance Criteria).

## Entities

- [required] **Micro-decision** and **Conversation frontier** from `docs/glossary.md`; accepted/corrected/deferred/rejected state, provenance/rationale authority, accepted risk owner/scope, candidate/hypothesis, compact handoff, proposal-only patch, ready-to-explore vs ready-to-implement (source: SPEC-0158 Prompt Notes Entities).
- [required] Existing `SPEC-0146`–`SPEC-0148` decision/domain/readiness behavior and `ADR-0006` persisted-frontier boundary; `record-decision`/`groom-backlog` remain read dependencies, not edits (source: SPEC-0158 Scope F0).
- [suggested] Evidence/check artifacts: staged case 8/fixture 8, `docs/evals/coverage.md`, `docs/evals/discovery-capture-handoff.md` (source: SPEC-0158 Scope F1).

## Approach

- [required] Reconcile existing decision/domain contracts, ADR-0006 and record-decision/groom-backlog behavior before changing skill wording; preserve existing semantics without a parallel model (source: SPEC-0158 Scope F0).
- [suggested] Write staged case 8/fixture 8 and evidence skeleton first, run `node scripts/eval.mjs check --root skills` and observe the new case absent/failing until implemented (red), then add `references/capture-handoff.md`, update SKILL/question-graph and re-run to green (source: SPEC-0158 Scope F0/F1).
- [suggested] Keep the default interview read-only and every persistence request proposal-only; never claim or implement #88 authority/apply in this slice (source: SPEC-0158 Scope F0, AC-3).

## Structure

- [write] `skills/find-blind-spots/SKILL.md` (source: SPEC-0158 files)
- [write] `skills/find-blind-spots/references/question-graph.md` (source: SPEC-0158 files)
- [write] `skills/find-blind-spots/references/capture-handoff.md` (source: SPEC-0158 files)
- [write] `evals/find-blind-spots/cases.md` (source: SPEC-0158 files)
- [write] `evals/find-blind-spots/fixtures/8/AGENTS.md` (source: SPEC-0158 files)
- [write] `evals/find-blind-spots/fixtures/8/plan.md` (source: SPEC-0158 files)
- [write] `docs/evals/coverage.md` (source: SPEC-0158 files)
- [write] `docs/evals/discovery-capture-handoff.md` (source: SPEC-0158 files)
- [write] `docs/specs/active/SPEC-0158-proposal-only-capture-handoff.md` (source: SPEC-0158 files)
- [read] `docs/glossary.md` (source: SPEC-0158 Entities)
- [read] `docs/decisions/ADR-0006-decision-frontier-persistence.md` (source: SPEC-0158 source docs)
- [read] `docs/specs/active/SPEC-0146-decision-integrity-glossary-adr.md` (source: SPEC-0158 source docs)
- [read] `docs/specs/active/SPEC-0147-decision-frontier-readiness.md` (source: SPEC-0158 source docs)
- [read] `docs/specs/active/SPEC-0148-domain-projection.md` (source: SPEC-0158 source docs)
- [read] `skills/record-decision/SKILL.md` (source: SPEC-0158 handoff behavior)
- [read] `skills/groom-backlog/SKILL.md` (source: SPEC-0158 handoff behavior)
- [read] `skills/find-blind-spots/references/question-graph.md` (existing handoff rules)

## Operations

- [required] Step 1: reconcile SPEC-0146–0148, ADR-0006 and existing record-decision/groom-backlog handoff semantics; add staged case 8/fixture 8 first, run `node scripts/eval.mjs check --root skills` and see the new case red/absent until implemented (source: SPEC-0158 Scope F1, AC-4).
- [required] Step 2: write `references/capture-handoff.md` and update `SKILL.md`/`question-graph.md` for ephemeral Conversation frontier, exact Micro-decision capture, reject/defer/back/stop/dependent reopening, candidate exclusion, compact handoff and proposal-only canonical patches without file writes/apply; run `node scripts/validate-skills.mjs --root skills` until green (source: SPEC-0158 Scope F0, AC-1/AC-2/AC-3).
- [required] Step 3: update `docs/evals/coverage.md` and write `docs/evals/discovery-capture-handoff.md` mapping every AC to evidence/limitations; run discovery-protocol checker/tests, decision-integrity/domain-projection tests and eval check until green (source: SPEC-0158 Scope F1, AC-4).
- [required] Step 4: run all listed gates, including `node --test scripts/lib/evals/*.test.mjs`, `node --test scripts/lib/*.test.mjs`, sensor parity, evidence audit and spec-check; update Results/status and confirm only declared files changed (source: SPEC-0158 tests, AC-5).

## Norms

- [suggested] Concise progressive Markdown guidance, no hardcoded runtime commands in skill prose, preserve legacy skill id/triggers; design principles Outcome over mechanism, Value before configuration, Proportionality, Evidence over assertion, Intent continuity, Composability, Contextual expertise, Existing tools first, Honest degradation, Human authority, Empirical improvement and Portability respected (source: SPEC-0158 Prompt Notes Norms).
- [suggested] Use existing decision/domain/readiness vocabulary and evidence conventions; never invent rationale/owner or claim #88 persistence/apply exists (source: SPEC-0158 Prompt Notes Norms/Safeguards).

## Safeguards

- [required] Do not modify record-decision/groom-backlog skills or validators, existing decision/domain fixtures, frozen discovery protocol/corpus/runner, policy/milestones or historical evidence (source: SPEC-0158 Safeguards, Non-Goals).
- [required] Do not create persistent draft files, canonical edits/apply transaction, session database/workflow engine, parallel knowledge model, inferred consent/rationale/owner or bypass #88/approved authority (source: SPEC-0158 Non-Goals).
- [required] Do not run paid/model/network draws, create a release tag or claim completion of #98 persistence/apply remainder; default/decline/stop must show no filesystem mutation (source: SPEC-0158 Safeguards, Non-Goals).

## Verification

- [required] [AC-1] Inspect `SKILL.md` and `references/capture-handoff.md` for ephemeral Conversation frontier, exact Micro-decision preservation, reject/defer/reconsider/back/stop semantics, dependent reopening, candidate/hypothesis exclusion, no invented rationale/owner and read-only default (source: SPEC-0158 AC-1).
- [required] [AC-2] Inspect compact natural-stop handoff, no duplicate ADRs, ready-to-explore vs ready-to-implement distinction and existing REASONS/readiness/domain mapping (source: SPEC-0158 AC-2).
- [required] [AC-3] Inspect proposal-only persistence behavior, canonical authorization/record-decision semantics, #88 deferral/no bypass, no filesystem mutation for default/decline/stop and preserved SPEC-0146–0148/ADR-0006 behavior (source: SPEC-0158 AC-3).
- [required] [AC-4] Run validate-skills, eval check, discovery-protocol checker/tests, decision-integrity/domain-projection tests, evidence checks and spec-check; inspect case 8/fixture 8, coverage evidence and limitations mapping (source: SPEC-0158 AC-4).
- [required] [AC-5] Run remaining listed gates; confirm only declared files changed, frozen protocol/corpus/runner/decision fixtures/historical evidence/policy/milestones untouched and no paid/model/network draw, dependency or tag created (source: SPEC-0158 AC-5).

Done when every acceptance criterion passes, listed gates are green with only declared files changed, and this spec's Results and status are updated.
