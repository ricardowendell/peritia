---
id: TASK-167
title: >-
  evals: run deterministic discovery checks and a fresh Peritia dogfooding
  session
status: In Progress
assignee: []
created_date: '2026-12-17T00:39:00Z'
updated_date: '2026-12-17T00:55:00Z'
labels:
  - v2
  - pipeline
  - design
  - evals
dependencies: []
references:
  - docs/milestones/V2.6.0.md
  - https://github.com/ricardowendell/peritia/issues/40
  - https://github.com/ricardowendell/peritia/issues/65
priority: high
type: enhancement
ordinal: 167000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.6.0 slice C (M3 #40; coordinate #65). Run the pure discovery checker over scripted baseline/candidate scenarios and record deterministic results separately from unmeasured behavioral claims; hold a fresh real Peritia discovery session after the evolved skill lands (candidate topic: persistent DecisionFrontier) with human authority, and record a sanitized structured summary. Record evidence/limitations/promotion status; no paid A/B/C runs, external-repo dependency or use of the planning conversation as evidence.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Deterministic scripted baseline/candidate results are recorded with exact commands and no behavioral-rate or threshold-met claim.
- [ ] #2 Fresh human-reviewed Peritia session record captures questions, decisions/authority, alternatives, accepted risks/blockers and outcome in structured sanitized form; this planning conversation is not used.
- [ ] #3 Evidence doc records limitations/unknowns/promotion status, no paid draws or runner/harness changes; issue/roadmap updates and gates recorded.
<!-- AC:END -->
