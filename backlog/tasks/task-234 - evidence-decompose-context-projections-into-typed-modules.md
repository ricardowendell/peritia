---
id: TASK-234
title: >-
  evidence: decompose context projections into typed modules
status: To Do
assignee: []
created_date: '2026-12-20T04:10:00Z'
updated_date: '2026-12-20T04:10:00Z'
labels:
  - v2
  - architecture
  - evidence
  - typescript
dependencies:
  - TASK-233
priority: high
type: enhancement
ordinal: 234000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #121 follow-up / #112 DR-7 (V2.30.0 Wave 2; depends TASK-233 for typed `.test.ts` discovery). Decompose `src/capabilities/evidence/context.ts` (3,528 lines) into strict Node 24 erasable pure TypeScript modules under `src/capabilities/evidence/context/` behind a compatibility barrel that preserves every existing export, behavior, digest/sort/rendering semantics and pure effect-free contract; add typed decomposition tests and update the existing source-purity assertions without weakening behavior tests; explicitly analyze `evaluateReceipt()` versus review-gate eligibility and consolidate only if equivalence is proven (otherwise record the ownership decision); sync architecture D3/D8 collapsed counts/accessible text/registry row and migration rules inventory; evidence page with exact commands/results/limits. `store.ts` remains a separate later slice. No behavior/schema/CLI/authority/dependency/policy/history change, no `docs/README.md` edit, no tag. Spec: SPEC-0208.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 #1 SPEC-0208 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; context decomposition preserves all exports/behavior/purity with truthful architecture/registry/evidence updates.
<!-- AC:END -->
