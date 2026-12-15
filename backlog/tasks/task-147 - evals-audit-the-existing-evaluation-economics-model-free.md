---
id: TASK-147
title: 'evals: audit the existing evaluation economics model-free'
status: Done
assignee: []
created_date: '2026-12-15T18:02:00Z'
updated_date: '2026-12-15T19:38:00Z'
labels:
  - v2
  - evals
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/65
  - docs/strategy/v2/reconciliation.md
  - docs/milestones/V2.0.0.md
priority: high
type: task
ordinal: 147000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Issue #65 (portfolio M0, P0) refined 2026-12-15: inspect the existing evaluation runner, cache/replay/staleness/scheduling mechanisms and stored runs, then produce a model-free, read-only economics audit. Reuse existing mechanisms, report observed distributions and unknowns, and rank optimization opportunities by observed cost. No paid draws, no runner rewrite, no new evaluation framework, no changes to historical runs.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Existing evaluation mechanisms and available/unavailable telemetry are inventoried with code references; no mechanism is rebuilt.
- [ ] #2 A deterministic read-only script aggregates recorded runs into median/p95 timing where supported, unknown where unavailable, separates clean behavior from infrastructure failures, and counts tokens, retries, aborts, contamination and reuse/invalidation causes.
- [ ] #3 A report records observed distributions with denominators and limitations, low-discriminating cases and prioritized optimization opportunities based on observed cost, with no unmeasured speedup claim and historical runs preserved.
- [ ] #4 Tests prove deterministic output, unknown handling, infrastructure separation and no writes/network/model calls; existing harness and gates are unchanged.
<!-- AC:END -->
