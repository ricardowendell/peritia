---
id: TASK-159
title: 'bootstrap: operational TDD/DDD foundations'
status: Done
assignee: []
created_date: '2026-12-16T20:32:00Z'
updated_date: '2026-12-16T23:08:00Z'
labels:
  - v2
  - pipeline
  - evidence
  - evals
dependencies:
  - TASK-128
references:
  - docs/strategy/v2/bootstrap-capability-reference.md
  - docs/milestones/V2.4.0.md
  - docs/decisions/ADR-0004-bootstrap-observation-plan-boundary.md
priority: medium
type: feature
ordinal: 159000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
M2 completion B6 (issue #51 / SPEC-0136). Reuse existing tdd-signature and evidence helpers to validate test-runner positive/negative behavior (failing tests, no tests, import/collection failure, exit semantics), add minimal knowledge triggers for domain language, accepted invariants and consequential ADRs, and provide one architecture fitness-function example based on an explicit project rule. Keep narrow to avoid duplicating M3 #39/#40 contracts; no mandatory external tools, installs, network, new runtime or paid draws.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Deterministic isolated fixtures prove current test-runner positive/negative behavior: failing test, no tests, import/collection error and valid run; runner success is not TDD or behavioral completeness.
- [ ] #2 Minimal knowledge triggers for domain language, accepted invariants and ADRs plus one explicit-rule architecture fitness example reuse existing skills/contracts without mandatory calls or speculative thresholds.
- [ ] #3 Tests/gates pass, only declared files change, no paid draws or behavioral-rate claims, and evidence records limitations.
<!-- AC:END -->
