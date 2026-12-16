---
id: TASK-158
title: 'bootstrap: risk overlays, scoped readiness and four-project comparison'
status: Done
assignee: []
created_date: '2026-12-16T19:33:00Z'
updated_date: '2026-12-16T20:12:00Z'
labels:
  - v2
  - pipeline
  - evidence
  - evals
dependencies:
  - TASK-156
references:
  - docs/strategy/v2/bootstrap-capability-reference.md
  - docs/decisions/ADR-0004-bootstrap-observation-plan-boundary.md
  - docs/milestones/V2.3.0.md
  - docs/glossary.md
priority: high
type: feature
ordinal: 158000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
M2 continuation B4 (issue #50 / SPEC-0134). Add scoped ProjectProfile with tri-state risk overlays (sensitive data, destructive operations, external consumers), activity-scoped RequirementSet/Gap/ReadinessReport, and fail-closed readiness where unknown risk triggers a focused question/restriction and missing mandatory safeguard blocks/incompletes. Integrate with the pure planner so a sensitive high-risk prototype gets safeguards immediately even for exploratory research; prove readiness/activity separation and preserve existing providers/binding policy. Produce the frozen four-project deterministic comparison against full bootstrap and static minimal baseline with no paid draws or rate claims.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Pure ProjectProfile validation defaults missing/unknown risk to unknown, applies sensitive-data/destructive-operation/external-consumer overlays, produces activity-scoped RequirementSet/Gap/ReadinessReport, and never reports unknown/absent required evidence as ready.
- [ ] #2 Missing mandatory risk safeguard blocks/incompletes; unknown applicable risk yields a focused question/restriction and never ready; optional gaps do not block; same project can differ by activity and readiness is not execution/merge authorization; existing binding policy/providers are preserved.
- [ ] #3 Planner adds immediate safeguards for a sensitive high-risk prototype even in exploratory research; frozen four-project comparison (empty research, empty durable, mature non-default toolchain, sensitive prototype) vs full/static-minimal/contextual is recorded deterministically and gates pass with no paid draws.
<!-- AC:END -->
