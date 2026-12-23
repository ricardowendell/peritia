---
id: TASK-254
title: >-
  contracts: ReviewPacket/Findings/Verdict JSON Schema and strict TypeScript
  parity
status: To Do
assignee: []
created_date: '2026-12-23T19:10:00Z'
labels:
  - v2
  - architecture
  - evidence
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/106
  - docs/decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md
  - contracts/review/README.md
  - src/capabilities/evidence/review-gate.ts
priority: high
type: enhancement
ordinal: 254000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.33.0 F3 Review schema/strict-type slice after ADR-0017: publish versioned JSON Schema 2020-12 files for ReviewPacket, ReviewFindings and ReviewVerdict, export matching strict TypeScript artifact types from the existing pure review gate owner, add a focused schema parity fixture and test-only schema reader/differential tests against all 13 frozen review fixtures plus structural/semantic boundary cases, update contracts/review README and evidence. Keep ReviewGateDecision runtime-contract-only for now; no behavior/CLI/dependency/schema-tooling/fixture/E3/authority change.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A groomed ready SPEC-0229 delivers ReviewPacket/Findings/Verdict versioned JSON Schemas, strict TS types, differential/golden parity tests and docs/evidence with frozen review fixtures/E3 untouched and no runtime dependency or behavior change.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-23T19:16:25.885Z

---

V2.33.0 F3 grooming (SPEC-0229): versioned JSON Schema 2020-12 for ReviewPacket/Findings/Verdict + matching strict TS artifact types in review-gate.ts (type-only, no runtime/export/behavior change), focused differential parity fixture under scripts/lib/fixtures (excluded from archive) + fail-closed test-only schema reader/parity tests against all 13 frozen fixtures and semantic/structural boundaries, strict typed contract test, README/evidence; ReviewGateDecision remains runtime-contract-only; no dependency/schema tooling/runtime/CLI/authority/E3/frozen fixture change. Spec ready; spec-contract 5 AC/12 obligations 0 findings; independent spec review APPROVE after timestamp/fixture-location/lint/assertion fixes; pdlc groom consistent.

---
<!-- COMMENTS:END -->
