---
id: TASK-179
title: 'discovery: make find-blind-spots a micro-decision-first experience'
status: Done
assignee: []
created_date: '2026-12-17T14:39:00Z'
updated_date: '2026-12-17T16:41:00Z'
labels:
  - v2
  - discovery
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/97
  - https://github.com/ricardowendell/peritia/issues/40
  - docs/product/service-blueprint.md
  - docs/product/principles.md
  - docs/analysis/discovery/protocol.md
priority: high
type: enhancement
ordinal: 179000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: issue #97 (P0 M3 DX1), parent #40, progression Developer experience after V2.12/V2.13 foundation. Make atomic, independently approvable propositions the default find-blind-spots interaction: concrete yes/no or small options, one question per turn, recommendation + trade-off/evidence pointer, 40-80 word target (usability proxy, not hard gate), lowercase shortcuts y/n/why/skip/back/status/done, explicit rejection/defer/stop/back semantics, proportional low-risk direct path, progressive domain modeling and preserved blockers. Reconcile shipping discovery protocol/corpus/checker and decision/domain contracts before changing; preserve historical evidence. Demonstrate six concise recommendation-led transcripts (architecture, domain ambiguity, failure mode, correction, low-risk direct work, prototype); add focused model-free checks with existing machinery; no runner/schema rewrite, no canonical document writes in the interview, no new skill/runtime/plugin/DSL, no paid draws or active-horizon change implied. Draft spec: SPEC-0157.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 find-blind-spots SKILL.md and relevant references default to one atomic probe per turn with recommendation/trade-off/evidence pointer, clear shortcut and reject/defer/back/done semantics, low-risk direct path, and no hidden approval or invented rationale.
- [ ] #2 Progressive domain modeling and preserved blockers continue to respect candidate/hypothesis/decision boundaries and existing question-graph/readiness/handoff contracts.
- [ ] #3 Six concise recommendation-led transcript examples cover architecture, domain ambiguity, failure mode, correction, low-risk direct work and a prototype; relevant model-free checks stay green without runner/schema rewrite.
- [ ] #4 Evidence records exact commands/results, pinned inputs, first-use dogfood feedback/limitations; only declared files change; no canonical writes, paid runs or release/horizon authorization.
<!-- AC:END -->
