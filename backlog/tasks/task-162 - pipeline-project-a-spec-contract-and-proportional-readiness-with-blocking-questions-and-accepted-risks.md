---
id: TASK-162
title: >-
  pipeline: project a spec contract and proportional readiness with blocking
  questions and accepted risks
status: In Progress
assignee: []
created_date: '2026-12-17T00:06:00Z'
updated_date: '2026-12-17T00:13:00Z'
labels:
  - v2
  - pipeline
  - evidence
  - evals
dependencies: []
references:
  - docs/milestones/V2.5.0.md
  - https://github.com/ricardowendell/peritia/issues/40
priority: high
type: enhancement
ordinal: 162000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: issue #40 and V2.5.0 M3. Project existing Markdown/frontmatter into a versioned SpecContract and SpecReadinessReport without a new DSL or sidecar; blocking questions/cycles prevent ready, accepted risks require owner/scope, trivial profiles avoid ceremony, and groom-backlog/find-blind-spots use stable AC/OB IDs, modality and confirmed domain language.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A deterministic SpecContract projection exposes AC/OB IDs, modality, provenance, applicability and verification bound to the spec digest.
- [ ] #2 SpecReadinessReport blocks unresolved blocking questions/cycles, enforces accepted-risk owner/scope and stays proportional by optional profile.
- [ ] #3 groom-backlog and find-blind-spots preserve REASONS, reject invented domain answers and keep trivial changes ceremony-free.
- [ ] #4 Fixtures/tests/evidence cover positive and negative cases; staged eval cases only, no paid draws or mandatory gate.
<!-- AC:END -->
