---
id: TASK-148
title: >-
  evals: extend the offline bounded decision corpus for REASONS and Luminary
  decisions
status: Done
assignee: []
created_date: '2026-12-15T18:07:00Z'
updated_date: '2026-12-15T19:39:00Z'
labels:
  - v2
  - evals
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/29
  - docs/strategy/v2/reconciliation.md
  - docs/milestones/V2.0.0.md
priority: high
type: feature
ordinal: 148000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Issue #29 next bounded offline slice (P1, portfolio M0), after SPEC-0111/SPEC-0113. Extend the frozen bounded-decision contract/corpus with compact REASONS obligation/modality preservation, applicability and Luminary fact-vs-judgment tasks, reusing existing decision-replay fixtures. Keep it model-free: no live/paid provider calls, no adapter/provider activation beyond offline replay, no new dependency. Add discriminating fixtures for ambiguity/abstention, negation, conflicting authority and critical safeguard omission; update the rules baseline and replay report without changing historical evidence.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 New cases/labels and replay payloads extend the existing decision contract/corpus with REASONS obligation/modality, applicability and Luminary fact-vs-judgment questions, plus ambiguity/abstention, negation, conflicting authority and safeguard-omission cases; existing frozen cases are not rewritten.
- [ ] #2 Offline rules baseline and recorded replay produce deterministic named outcomes; malformed/stale/injected/contradictory inputs abstain or reject without model calls.
- [ ] #3 Report records per-family precision/recall or outcome table, critical misses, repeatability and limitations with zero paid draws; no provider is selected and no live inference is authorized.
- [ ] #4 Tests and existing decision/replay checks pass; no eval.mjs, evals/corpus fixture, stored run or package dependency changes.
<!-- AC:END -->
