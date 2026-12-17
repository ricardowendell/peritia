---
id: TASK-182
title: 'evals: define model-free micro-decision discovery DX evaluation and dogfooding'
status: Done
assignee: []
created_date: '2026-12-17T16:13:00Z'
updated_date: '2026-12-17T16:53:00Z'
labels:
  - v2
  - evals
  - discovery
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/99
  - https://github.com/ricardowendell/peritia/issues/40
  - https://github.com/ricardowendell/peritia/issues/65
  - docs/product/value-and-evidence.md
  - docs/product/service-blueprint.md
  - docs/analysis/discovery/protocol.md
  - docs/analysis/discovery/upstream.md
priority: high
type: enhancement
ordinal: 182000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: issue #99 (P0 M3 DX3), parent #40, depends on SPEC-0157/#97 and the minimal #65 protocol slice (SPEC-0159); settled grilling decisions Q2/Q4/Q5: first slice is model-free protocol, frozen rubric/tasks, recorded transcript checks and maintainer dogfooding only; live multi-arm model/human comparison requires separate explicit budget. Preserve frozen docs/analysis/discovery/scenarios.json (13 scenarios) untouched; add a separate DX task/rubric artifact referencing those scenarios plus held-out variants for architecture dependency, domain ambiguity, failure/invariant, known repo fact, trivial reversible fix, exploration/prototype, changed upstream answer, early stop, false-confidence traps and unnecessary questions. Pin current baseline find-blind-spots and upstream grill-with-docs reference commit 1fffdf0c from docs/analysis/discovery/upstream.md (MIT); record maintainer installed-build provenance as unavailable unless verifiable, no silent substitution. Use existing protocol/evidence/runner mechanisms or documented manual protocol; no new runner/schema rewrite; capture metrics, sample/exclusions/order/uncertainty, first-use dogfood feedback and limitations. Draft spec: SPEC-0160.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A pinned DX protocol/runbook and frozen rubric/tasks artifact define baseline/candidate/upstream arms, held-out variants, manual/model-free collection, metrics, sample/exclusions/order/uncertainty and explicit model-free versus live-screen boundaries; original 13-scenario corpus and historical evidence remain untouched.
- [ ] #2 Recorded reproducible transcript checks and maintainer-dogfooding evidence follow the minimal #65 protocol and existing evidence docs, report exact commands/results/limitations and negative/inconclusive outcomes honestly, and make no paid/model compared-run claim without separate budget approval.
- [ ] #3 Baseline find-blind-spots and upstream grill-with-docs reference are pinned with provenance (verifiable installed build or unavailable label); no new runner/schema rewrite, no silent substitution, no canonical writes, no changes outside declared files; gates and spec-check pass.
<!-- AC:END -->
