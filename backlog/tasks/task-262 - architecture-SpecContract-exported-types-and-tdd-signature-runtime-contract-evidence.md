---
id: TASK-262
title: >-
  architecture: SpecContract exported types and tdd-signature runtime contract
  evidence
status: To Do
assignee: []
created_date: '2026-12-24T14:32:00Z'
labels:
  - v2
  - architecture
  - evidence
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/106
  - docs/analysis/architecture/tier-2-contract-parity-audit.md
  - src/capabilities/spec/contract.ts
  - src/capabilities/evidence/tdd-signature.ts
  - scripts/lib/tdd-signature.test.mjs
  - docs/evals/spec-contracts.md
priority: high
type: enhancement
ordinal: 262000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.33.0 Tier 2 gap slices S4+S9 (SPEC-0233) under ADR-0016/0017: close F8 gap by adding type-only exported declarations to existing strict-TS spec contract owner + strict typed test + refreshed stale docs owner/test counts with no runtime/behavior/digest/fixture change; close F20d gap by adding dedicated tdd-signature runtime-contract analysis page, frozen golden signature fixture + wrapper/typed parity test and evidence page with no behavior/version/schema/history change; eight declared files, no dependency/authority/paid/model/network change.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A groomed ready SPEC-0237 closes F8 exported-types/docs and F20d dedicated runtime-contract/golden-vector gaps across eight declared files with strict typed/golden parity tests, refreshed docs/evidence and no runtime/behavior/schema/dependency/authority/policy/history change.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-24T17:02:05.717Z

---

SPEC-0237 grooming approved: F8 SpecContract exported type-only declarations (exact enumerated types) + typed test + spec-contracts docs refresh, and F20d dedicated tdd-signature runtime-contract page + frozen golden fixture/test with SHA/case count/SIGNATURE_VERSION pinned; eight declared files, no runtime-value export/behavior/schema/dependency/authority/history change. Independent spec review REJECT->APPROVE.

---
<!-- COMMENTS:END -->
