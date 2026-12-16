---
id: TASK-157
title: 'bootstrap: progressive documentation and loaded-doc boundary'
status: Done
assignee: []
created_date: '2026-12-16T19:33:00Z'
updated_date: '2026-12-16T19:54:00Z'
labels:
  - v2
  - pipeline
  - evals
dependencies:
  - TASK-156
references:
  - docs/strategy/v2/bootstrap-capability-reference.md
  - docs/decisions/ADR-0004-bootstrap-observation-plan-boundary.md
  - docs/milestones/V2.3.0.md
  - skills/bootstrap-project-harness/SKILL.md
priority: high
type: feature
ordinal: 157000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
M2 continuation B3 (issue #50 / SPEC-0133), folding the parked SPEC-0103 loaded-doc rule into progressive documentation. In incremental mode, discover existing knowledge paths and create only triggered minimal README/AGENTS from observed commands/decisions; no mandatory canonical tree, no empty stubs, no invented product facts, no forced PDLC. Keep loaded docs accepted-constraints/recommendations split with no duplicate thresholds. Extend the pure planner/fixtures, refresh controlled-language arm #10/hash note when SKILL.md moves, and record deterministic evidence with no paid draws.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Incremental-mode SKILL.md and templates discover existing paths and create only triggered minimal docs with no canonical tree, empty stubs, invented product facts or forced PDLC; loaded-doc constraints separate accepted constraints from recommendations and remove threshold duplication.
- [ ] #2 Pure planner extends the B2 plan with deterministic knowledge/artifact-trigger discovery and preservation; existing docs/config owners are preserved and zero writes occur.
- [ ] #3 Controlled-language arm #10 and corpus hash note are refreshed if SKILL.md moves, preserving the historical screen; deterministic evidence/tests/gates pass with no paid draws.
<!-- AC:END -->
