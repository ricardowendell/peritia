---
id: TASK-155
title: >-
  bootstrap: characterize the baseline and expose a read-only capability
  inventory
status: Done
assignee: []
created_date: '2026-12-16T14:29:00Z'
updated_date: '2026-12-16T14:40:00Z'
labels:
  - v2
  - pipeline
  - evals
dependencies: []
references:
  - docs/strategy/v2/bootstrap-capability-reference.md
  - docs/decisions/ADR-0004-bootstrap-observation-plan-boundary.md
  - docs/milestones/V2.2.0.md
  - skills/bootstrap-project-harness/scripts/harness-state.mjs
priority: high
type: feature
ordinal: 155000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
M2 first slice B0+B1 (issue #49 / SPEC-0131). Characterize current bootstrap behavior on a compact frozen fixture corpus with baseline evidence, record known defects/unknowns without fixing legacy behavior, and add a pure versioned read-only RepositoryObservation via observe/--json while keeping legacy stateOf text/exit/smoke unchanged. No scripts/installs/network/writes during observation; no paid draws.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 B0 baseline evidence records reproducible fixtures, current behavior and known defects/unknowns without inventing historical metrics.
- [ ] #2 B1 observe/--json emits deterministic versioned RepositoryObservation with explicit observed/configured/unknown/unsupported/conflict facts and evidence sources; legacy text/exit/smoke remains unchanged.
- [ ] #3 Observation is read-only (no repo script execution, installs, network or writes), supports single scope with explicit ambiguity and --scope, and passes tests/gates.
<!-- AC:END -->
