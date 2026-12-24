---
id: TASK-262
title: >-
  architecture: SpecContract exported types and tdd-signature runtime contract
  evidence
status: Done
assignee: []
created_date: '2026-12-24T14:32:00Z'
updated_date: '2026-12-24T18:43:00Z'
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
- [x] #1 A groomed ready SPEC-0237 closes F8 exported-types/docs and F20d dedicated runtime-contract/golden-vector gaps across eight declared files with strict typed/golden parity tests, refreshed docs/evidence and no runtime/behavior/schema/dependency/authority/policy/history change.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-24T17:02:05.717Z

---

SPEC-0237 grooming approved: F8 SpecContract exported type-only declarations (exact enumerated types) + typed test + spec-contracts docs refresh, and F20d dedicated tdd-signature runtime-contract page + frozen golden fixture/test with SHA/case count/SIGNATURE_VERSION pinned; eight declared files, no runtime-value export/behavior/schema/dependency/authority/history change. Independent spec review REJECT->APPROVE.

---

created: 2026-12-24T18:43:41.734Z

---

SPEC-0237 merged on main at f3b1a97 (base 343d415 after path-normalization fix; independent reviewer APPROVE no findings; pdlc review APPROVE verify passed). Delivered F8 10 type-only exports + typed owner test + refreshed spec-contracts docs and F20d dedicated runtime-contract page + frozen golden fixture (21,643 B SHA 164050e9...) + parity/self-scan tests + evidence across 8 files; runtime exports/fixture/behavior unchanged; 966 lib/selftest green; no D3/D8 change; TASK Done/AC checked.

---
<!-- COMMENTS:END -->
