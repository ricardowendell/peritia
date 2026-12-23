---
id: TASK-254
title: >-
  contracts: ReviewPacket/Findings/Verdict JSON Schema and strict TypeScript
  parity
status: Done
assignee: []
created_date: '2026-12-23T19:10:00Z'
updated_date: '2026-12-23T21:40:00Z'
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
- [x] #1 A groomed ready SPEC-0229 delivers ReviewPacket/Findings/Verdict versioned JSON Schemas, strict TS types, differential/golden parity tests and docs/evidence with frozen review fixtures/E3 untouched and no runtime dependency or behavior change.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-23T19:16:25.885Z

---

V2.33.0 F3 grooming (SPEC-0229): versioned JSON Schema 2020-12 for ReviewPacket/Findings/Verdict + matching strict TS artifact types in review-gate.ts (type-only, no runtime/export/behavior change), focused differential parity fixture under scripts/lib/fixtures (excluded from archive) + fail-closed test-only schema reader/parity tests against all 13 frozen fixtures and semantic/structural boundaries, strict typed contract test, README/evidence; ReviewGateDecision remains runtime-contract-only; no dependency/schema tooling/runtime/CLI/authority/E3/frozen fixture change. Spec ready; spec-contract 5 AC/12 obligations 0 findings; independent spec review APPROVE after timestamp/fixture-location/lint/assertion fixes; pdlc groom consistent.

---

created: 2026-12-23T21:40:16.573Z

---

SPEC-0229 merged into main at f85421c (implementation 8b4a0fb, README completion 6e3d5d3, evidence hash refresh f85421c; branch fast-forward over prompt 7f09781). Delivered exactly ten declared files: versioned JSON Schema 2020-12 review-packet/review-findings/review-verdict under contracts/review with exact ids/version/closed objects/structural rules + runtime semantic boundaries documented; type-only strict TS exports in src/capabilities/evidence/review-gate.ts with no runtime/export/import/behavior change; 50-case parity fixture under excluded scripts/lib/fixtures/review-schema-parity.json and fail-closed test-only schema reader/parity suite proving all 13 frozen fixtures (39 artifacts) schema+runtime valid, structural negatives, semantic boundaries, mutation negative, frozen hashes/package map/no schema import; typed contract test; README/evidence. Independent reviewer: APPROVE -> minor README omission fixed -> evidence hash stale fixed -> final APPROVE no findings; pdlc verify passed. Gates: parity 7/7, typed contract 2/2, focused 56/56, lib 829/829, selftest exit 0 (575+829+90+7+4+13 + parity 2/2), typecheck, lint:code 85/56 0 new/stale, boundaries 186/595/0, release:check, docs-assurance, catalog, evidence, skills, spec-check. ReviewGateDecision remains runtime-contract-only; no runtime/dependency/E3/frozen-fixture/authority/policy change. TASK-254 closed.

---
<!-- COMMENTS:END -->
