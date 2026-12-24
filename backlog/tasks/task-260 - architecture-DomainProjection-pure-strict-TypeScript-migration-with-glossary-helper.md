---
id: TASK-260
title: >-
  architecture: DomainProjection pure strict-TypeScript migration with glossary
  helper
status: Done
assignee: []
created_date: '2026-12-24T13:56:00Z'
updated_date: '2026-12-24T18:43:00Z'
labels:
  - v2
  - architecture
  - evidence
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/106
  - docs/analysis/architecture/tier-2-contract-parity-audit.md
  - docs/decisions/ADR-0016-strict-typescript-target-for-maintained-runtime.md
  - scripts/lib/domain-projection.mjs
  - scripts/lib/decision-integrity.mjs
  - scripts/lib/fixtures/domain-projections.json
priority: high
type: enhancement
ordinal: 260000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.33.0 Tier 2 gap slice S2 (SPEC-0233) under ADR-0016/0017: extract pure DomainProjection validator/parser/projector/renderer and pure glossary helpers into strict-TS src/capabilities/decisions/domain-projection.ts and glossary.ts with exact runtime exports + type-only declarations; thin re-export wrapper for domain-projection; decision-integrity delegates/re-exports only glossary helpers preserving all other F9 behavior; typed + differential/purity tests over frozen 11/17/5 and 20/9/7 fixtures + captured oracles; migration evidence with exact measurement commands/raw samples/limits; D3/D8 measured sync; ten declared files, no behavior/schema/version/fixture/dependency/authority change.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A groomed ready SPEC-0235 delivers F11 DomainProjection + pure glossary helper strict-TS owners with exact runtime/type surface behind compatible wrappers/CLI, typed/differential/purity parity tests, frozen fixtures/tests preserved, migration evidence/cost/limits and measured D3/D8 sync across ten declared files with no behavior/schema/dependency/authority change.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-24T15:02:25.441Z

---

SPEC-0235 grooming approved (independent spec review APPROVE, no findings): F11 DomainProjection + pure glossary helper strict-TS owners with exact runtime/type surface, thin re-export domain-projection wrapper, decision-integrity glossary-helper delegation preserving all other F9 behavior, unchanged CLIs/frozen 11/17/5 + 20/9/7 fixtures/tests, typed + differential/purity tests and migration evidence/measurements/limits, D3/D8 measured sync; ten declared files, no behavior/schema/dependency/authority change.

---

created: 2026-12-24T18:43:41.027Z

---

SPEC-0235 merged on main at 5f38876 (base a861e84; independent reviewer APPROVE after one low hash-typo fix d8dc; pdlc review APPROVE verify passed). Delivered F11 DomainProjection + glossary strict-TS owners/typed/differential/purity tests/thin wrappers/decision-integrity glossary delegation/evidence/D3-D8 191 modules/604 deps/0; frozen 11/17/5 + 20/9/7 fixtures/tests/glossary unchanged; 933 lib/selftest green; no behavior/schema/dependency/authority change; TASK Done/AC checked.

---
<!-- COMMENTS:END -->
