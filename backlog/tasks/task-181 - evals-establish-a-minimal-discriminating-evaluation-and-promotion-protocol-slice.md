---
id: TASK-181
title: >-
  evals: establish a minimal discriminating evaluation and promotion protocol
  slice
status: Done
assignee: []
created_date: '2026-12-17T16:13:00Z'
updated_date: '2026-12-17T16:42:00Z'
labels:
  - v2
  - evals
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/65
  - https://github.com/ricardowendell/peritia/issues/99
  - docs/product/value-and-evidence.md
  - docs/evals/coverage.md
priority: high
type: task
ordinal: 181000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: issue #65 (P0 M0) minimal prerequisite slice agreed in the Developer experience grilling (Q3): provide one shared protocol for #99/#102/#95 covering clean draws, promotion/stop rules and E0-E4 evaluation-layer boundaries, while leaving broader #65 economics/execution/selection work open. Reconcile existing evidence docs (value-and-evidence, coverage, evaluation-economics, discriminating-cases, discovery protocol) and existing runner conventions before writing; do not duplicate or rewrite them. Draft spec: SPEC-0159.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A canonical protocol document defines E0-E4 evaluation layers and the distinct claim each supports, clean-draw/screening thresholds, matched-arm/provenance/oracle/unknown-telemetry rules, and preservation of negative/inconclusive/stale results without claiming precision beyond the evidence.
- [ ] #2 Promotion and stop rules require predeclared practical improvement criteria and critical-regression guards, per-case tradeoffs/Pareto comparison rather than fabricated aggregates, human promotion/policy authority, and retain/iterate/stop behavior when inconclusive or regressing.
- [ ] #3 The protocol reuses existing evidence/runner conventions and links to existing docs as authority for inventories/economics without rewriting historical evidence, code, schemas, runner or policy; spec-check/evidence/parity and link checks pass; only declared files change.
<!-- AC:END -->
