---
id: TASK-232
title: >-
  evals: storage properties, targeted mutation report and optional Stryker
  evaluation
status: Done
assignee: []
created_date: '2026-12-19T22:12:00Z'
updated_date: '2026-12-20T03:19:00Z'
labels:
  - v2
  - architecture
  - evidence
  - evals
  - typescript
dependencies:
  - TASK-228
  - TASK-229
  - TASK-230
priority: high
type: enhancement
ordinal: 232000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #123 slice 3 (V2.29.0; depends TASK-228/229/230). Extend fast-check properties to migrated storage/evidence adapters (same-ID identical idempotent/conflict rejected/corrupt/missing/truncated/tamper never trusted/lineage/bounds/authorization not granted); add manual seeded-mutation control and targeted survivor/exclusion report per critical predicate (no global threshold) with evidence/stop-refine criteria; optionally evaluate exact-pinned @stryker-mutator/core@10.2.0 dev-only only if Node24 TS/node:test support, license/engines/integrity/provenance and time budget verify; bounded pilot/config/devDependency/check-catalog/docs updates only when hard checks pass, no automatic adoption or mandatory gate, runtime/archive exclusion verified, otherwise record blocker honestly. No schema/runtime/authority behavior change, docs/README edit, global mutation/paid draw/tag. Spec: SPEC-0206.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 #1 SPEC-0206 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; storage properties/seed-mutation survivor-exclusion report and optional Stryker evaluation outcome are honest, bounded and evidence-backed with no automatic adoption.
<!-- AC:END -->
