---
id: TASK-156
title: 'bootstrap: produce minimal activity-aware plan-only bootstrap plans'
status: Done
assignee: []
created_date: '2026-12-16T14:29:00Z'
updated_date: '2026-12-16T14:49:00Z'
labels:
  - v2
  - pipeline
  - evals
dependencies:
  - TASK-155
references:
  - docs/strategy/v2/bootstrap-capability-reference.md
  - docs/decisions/ADR-0004-bootstrap-observation-plan-boundary.md
  - docs/milestones/V2.2.0.md
  - skills/bootstrap-project-harness/scripts/harness-state.mjs
priority: high
type: feature
ordinal: 156000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
M2 first slice B2 (issue #49 / SPEC-0132). Pure plan-only minimal bootstrap for investigate_hypothesis and implement_vertical_slice consuming the B1 observation: deterministic BootstrapChangePlan JSON with preserve/add/merge/defer/verify operations plus small renderer, Python-first proof on empty research vs durable fixtures, existing template fragment references, preserved providers/policy, no apply/write path or paid draws.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Plan-only helper implements two activities with explicit requirements/deferrals, keeps rules stack-agnostic, references template fragments by path, and emits deterministic versioned BootstrapChangePlan JSON plus renderer.
- [ ] #2 Same empty Python stack with research vs durable intent produces materially different justified minimal plans; existing providers/binding policy preserved; zero writes/no apply path.
- [ ] #3 Deterministic evidence compares full bootstrap, static minimal baseline and contextual plan; tests/gates pass; no paid draws or behavioral-rate claim.
<!-- AC:END -->
