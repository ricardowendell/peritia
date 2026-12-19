---
id: TASK-226
title: >-
  evidence: contract freeze and strict-TypeScript pure evidence contract
  extraction
status: Done
assignee: []
created_date: '2026-12-19T22:12:00Z'
updated_date: '2026-12-19T23:58:00Z'
labels:
  - v2
  - architecture
  - evidence
  - typescript
dependencies:
  - TASK-223
priority: high
type: enhancement
ordinal: 226000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #121 slice B (V2.29.0; depends TASK-223). Freeze existing evidence artifacts, canonical digests, error codes, direct-vs-stored packet equivalence, ADR-0009 authority and fixture oracles; extract the pure strict-TS evidence contract from scripts/lib/evidence-contract.mjs into src/capabilities/evidence/{contract,eligibility}.ts separating structural/semantic/context-policy concerns, retaining v1 schema, canonical stringify behavior and the compatible scripts/lib/evidence-contract.mjs wrapper; neutral helpers only with >=2 real consumers; add model-free typed extraction parity/digest/direct-stored/negative tests and evidence. No canonical/schema behavior change, new policy/authority, dependency/package/CI, docs/README edit, global mutation/paid draw/tag. Spec: SPEC-0200.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 #1 SPEC-0200 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; pure typed contract separated/reexported with exact v1/digest/direct-stored/authority/oracle parity and no behavior change.
<!-- AC:END -->
