---
id: TASK-264
title: >-
  architecture: frozen golden parity vectors for profile, evidence-store query
  and assurance projections
status: Done
assignee: []
created_date: '2026-12-24T14:46:00Z'
updated_date: '2026-12-24T18:43:00Z'
labels:
  - v2
  - architecture
  - evidence
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/106
  - docs/analysis/architecture/tier-2-contract-parity-audit.md
  - src/capabilities/profiles/model.ts
  - src/capabilities/profiles/resolver.ts
  - src/capabilities/profiles/discovery.ts
  - src/capabilities/profiles/first-run.ts
  - src/capabilities/evidence/store.ts
  - src/capabilities/evidence/context.ts
  - src/capabilities/evidence/assurance-projection.ts
priority: high
type: enhancement
ordinal: 264000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.33.0 Tier 2 gap slices S6+S7+S8 (SPEC-0233) under ADR-0017: add frozen golden fixtures, model-free parity tests and evidence pages for F6 CapabilityProfile/resolver/discovery/first-run, F17 evidence store/query/context and F18 assurance projection; pin exact outputs/digests/order/determinism/no-mutation/authority flags, fixture SHA-256/case counts and non-vacuous drift failures; no existing source/test/fixture/doc/schema modified (only three new fixtures added); ten declared files, no behavior/schema/version/dependency/authority/policy/history/paid/model/network change.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A groomed ready SPEC-0239 delivers three frozen golden parity fixtures/tests/evidence sets for F6/F17/F18 across ten declared files with pinned outputs/digests/order/determinism/no-mutation/authority boundaries and non-vacuous drift checks with no production/behavior/schema/dependency/authority/paid-draw change.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-24T18:10:04.338Z

---

SPEC-0239 grooming approved after spec review REJECT->APPROVE: S6/S7/S8 frozen golden fixtures/tests/evidence for F6 profile/resolver/discovery/first-run, F17 store/query/context, F18 assurance projection; detailed per-family minimum case matrix, schema tag/version, fixture SHA-256/case counts, in-memory/temp drift negatives, authority flags/query_only/enforce_eligible assertions, root-independent/no-secret scan, forbidden-token self-scan, F6 CLI boundary clarified, no existing source/test/fixture/doc/schema modified; ten declared files, no production/behavior/schema/dependency/authority change.

---

created: 2026-12-24T18:43:42.509Z

---

SPEC-0239 merged on main at 5660d0f (base 843e64d; independent reviewer APPROVE no findings; pdlc review APPROVE verify passed). Delivered S6/S7/S8 frozen golden parity fixtures/tests/evidence for F6 profile-resolver (9 cases/99249 B/5409d290...), F17 store-query (16/79675/b8f3cb3d...), F18 assurance (4/120524/6424cb03...) across 10 files; existing source/tests/fixtures/review-ready golden unchanged; 988 lib/selftest green; TASK Done/AC checked.

---
<!-- COMMENTS:END -->
