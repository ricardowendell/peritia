---
id: TASK-224
title: 'activation: pure strict-TypeScript domain decomposition'
status: Done
assignee: []
created_date: '2026-12-19T22:12:00Z'
updated_date: '2026-12-19T23:03:00Z'
labels:
  - v2
  - architecture
  - activation
  - typescript
  - refactor
dependencies: []
priority: high
type: enhancement
ordinal: 224000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #120 slice 2 (V2.29.0; independent code slice, parallel with TASK-223 docs map). Extract cohesive strict Node24-erasable TS pure modules under src/capabilities/profiles/activation/{model,contracts/*,ownership,apply-plan,rollback-plan,recovery,safety-state}.ts behind a compatibility activation.ts barrel; explicit discriminated recovery/ownership/safety states; preserve every export, v1 digest/field/order, authority/precondition and frozen characterization behavior; no ambient effects/cycles/new generic kernel/semantic changes; update characterization baseline/oracle and add decomposition purity/parity tests; evidence. No bulk rewrite, dependency/package/CI/schema/authority/behavior change, docs/README edit, global mutation/paid draw/tag. Spec: SPEC-0198.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 #1 SPEC-0198 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; pure module boundaries/no effects enforced and activation compatibility/characterization oracle/digests/exports/exits preserved with evidence.
<!-- AC:END -->
