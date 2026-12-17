---
id: TASK-165
title: >-
  discovery: freeze a model-free baseline, protocol and scripted conversation
  checker
status: In Progress
assignee: []
created_date: '2026-12-17T00:39:00Z'
updated_date: '2026-12-17T00:42:00Z'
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
ordinal: 165000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.6.0 slice A (M3 #40 discovery; coordinate #65). Freeze the current find-blind-spots behavior/hash and known limits, pin relevant upstream grill-with-docs version/license as an external reference only if verifiable (otherwise record unavailable), define metrics/hard guarantees and candidate efficiency thresholds explicitly unmeasured, add the model-free scripted conversation corpus under docs/analysis/discovery with a pure validator/read-only checker in scripts/lib and scripts, tests and evidence. No skill behavior edit, frozen eval-runner change or paid draw.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Baseline pins current find-blind-spots hash/evals/limits and records upstream reference metadata or unavailable; protocol defines metrics, hard guarantees and candidate thresholds marked unmeasured.
- [ ] #2 Scripted corpus and pure read-only checker validate fixture shape and recorded-transcript dispositions: explicit human authority, no inferred consent, preserved blockers, accepted-risk owner/scope and seeded critical-risk coverage.
- [ ] #3 Tests/evidence record exact commands/results/limitations; no skill behavior edit, no runner/harness change and no paid draw.
<!-- AC:END -->
