---
id: TASK-202
title: >-
  activation: behavior-preserving decomposition into pure domain modules and
  effect adapters
status: To Do
assignee: []
created_date: '2026-12-18T10:36:00Z'
labels:
  - v2
  - architecture
  - activation
  - refactor
dependencies:
  - TASK-200
  - TASK-201
references:
  - https://github.com/ricardowendell/peritia/issues/106
  - docs/architecture.md
  - src/capabilities/profiles/activation.ts
  - scripts/lib/activation-io.mjs
priority: high
type: enhancement
ordinal: 202000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #106 architecture follow-up agreed during V2.22.0 planning. After SPEC-0177 inventory/#108 decision, decompose activation into src/capabilities/profiles/activation/{model,receipts,ownership,apply-plan,rollback-plan,transaction-state}.ts and src/adapters/activation/{observation,state-store,executor,recovery}.ts; keep scripts activation-apply/rollback and activation-io wrappers thin/compatible; split pure vs adapter/CLI tests; preserve behavior/digests/receipts/backups/exits/CLI outputs, dependency direction/zero cycles/boundaries, no runtime dependency/schema/contract/behavior change. Spec to be groomed after inventory/#108.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Follow-up SPEC implemented with behavior/digest/CLI parity, clean dependency boundaries and only declared files changed.
<!-- AC:END -->
