---
id: TASK-180
title: 'discovery: capture micro-decision decisions with a proposal-only handoff'
status: Done
assignee: []
created_date: '2026-12-17T16:12:00Z'
updated_date: '2026-12-17T16:52:00Z'
labels:
  - v2
  - discovery
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/98
  - https://github.com/ricardowendell/peritia/issues/40
  - docs/glossary.md
  - docs/specs/active/SPEC-0157-micro-decision-discovery.md
  - docs/decisions/ADR-0006-decision-frontier-persistence.md
priority: medium
type: enhancement
ordinal: 180000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: issue #98 (P1 M3 DX2), parent #40; depends on SPEC-0157/#97 and settled grilling decisions (proposal-only first slice, no persistent draft files or apply until #88; keep #98 open for the persistence/apply remainder). Make discovery decisions capturable as a low-friction by-product of micro-decision discovery: maintain an ephemeral Conversation frontier in the conversation, preserve exact proposition/decision identity, evidence provenance, recommendation/trade-off, user acceptance/corrections/conditions, status and dependencies; distinguish agent-proposed vs accepted vs user-authored rationale and never invent rationale/owner. Produce a compact natural-stop handoff (accepted material decisions, confirmed domain terms, unresolved blockers, deferred items/accepted risks, recommended next activity) and distinguish ready-to-explore vs ready-to-implement. If the user requests persistence, propose an exact scoped patch to existing spec/glossary/ADR destinations using project conventions/evidence; canonical mutation requires separate explicit authorization and existing record-decision/approved transaction semantics; since the approved apply path is deferred in #88, stay proposal-only and never bypass it. Reconcile existing record-decision/groom-backlog and SPEC-0146-0148 behavior; no parallel knowledge model, session database, workflow engine, schema rewrite, automatic ADR or broad migration. Draft spec: SPEC-0158.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 find-blind-spots guidance/references maintain an ephemeral Conversation frontier and preserve exact micro-decision proposition, provenance, rationale authority, conditions, status and dependent reopening without inventing user rationale/owners or excluding candidates from accepted knowledge.
- [ ] #2 A natural-stop compact handoff reports accepted material decisions, confirmed domain terms, unresolved blockers, deferred items/accepted risks and recommended next activity, and distinguishes ready-to-explore from ready-to-implement without duplicate ADRs or a parallel knowledge model.
- [ ] #3 Persistence requests stay proposal-only: exact scoped patches target existing spec/glossary/ADR destinations, canonical mutation requires separate authorization and existing record-decision/approved transaction semantics, and #88's deferred apply path is not bypassed; default/decline/stop perform no writes.
- [ ] #4 Staged case/fixture 8 plus docs/evals/discovery-capture-handoff.md record behavior, exact commands/results, pinned inputs and limitations; existing decision/domain/groom/record-decision contracts and historical evidence stay intact; no schema/database/workflow engine/runner rewrite, paid draw or horizon change.
<!-- AC:END -->
