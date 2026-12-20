---
id: TASK-228
title: 'evidence: review collector and store IO typed adapters'
status: Done
assignee: []
created_date: '2026-12-19T22:12:00Z'
updated_date: '2026-12-20T01:50:00Z'
labels:
  - v2
  - architecture
  - evidence
  - typescript
dependencies:
  - TASK-227
  - TASK-225
priority: high
type: enhancement
ordinal: 228000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #121 slice C2 (V2.29.0; depends TASK-227 and TASK-225). Migrate review collector Git/filesystem observation and evidence-store IO into typed adapters under src/adapters/evidence/ behind scripts/lib/review-collector.mjs and scripts/lib/evidence-store-io.mjs compatibility contracts; bounded reads/writes/output/timeouts, fault seams, subject observation and path safety preserved; keep query/context rendering in src/capabilities/evidence/context.ts separate; preserve storage format/authority/negative fixtures and direct/stored behavior; update dependency-cruiser rules if needed; add adapter fault/bounds/compatibility tests and evidence. No schema/storage format change, new DB/daemon/network/dependency/package/CI, docs/README edit, global mutation/paid draw/tag. Spec: SPEC-0202.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 #1 SPEC-0202 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; bounded typed adapters preserve collector/store compatibility/faults/authority/format/negative fixtures with rendering separate and evidence.
<!-- AC:END -->
