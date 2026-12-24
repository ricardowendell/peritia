---
id: TASK-263
title: >-
  architecture: cross-family canonical and digest parity vectors with
  validation-layer evidence
status: Done
assignee: []
created_date: '2026-12-24T14:45:00Z'
updated_date: '2026-12-24T18:43:00Z'
labels:
  - v2
  - architecture
  - evidence
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/106
  - docs/analysis/architecture/tier-2-contract-parity-audit.md
  - src/capabilities/evidence/contract.ts
  - scripts/lib/evidence-contract.mjs
  - scripts/lib/decision-contract.mjs
  - scripts/lib/correction-proposal.mjs
  - scripts/lib/decision-frontier.mjs
  - scripts/lib/domain-projection.mjs
  - src/capabilities/spec/contract.ts
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - src/capabilities/exploration/experiment-contract.ts
  - scripts/lib/evidence-adapter.mjs
  - scripts/lib/evals/cache.mjs
  - src/capabilities/profiles/resolver.ts
  - src/capabilities/evidence/bundle.ts
  - src/capabilities/evidence/store.ts
  - src/adapters/evidence/store-io.ts
priority: high
type: enhancement
ordinal: 263000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.33.0 Tier 2 gap slice S5 (SPEC-0233) under ADR-0017: add frozen cross-family canonical JSON/SHA-256 parity fixture + model-free test over existing strict-TS/legacy family helpers (evidence canonical, decision-contract digest functions, correction-proposal contextDigest, decision-frontier/spec-contract digests, domain-projection raw-text source_digest and documented-only owner inventory) and validation-layer ownership analysis + evidence page; pin fixture hash/case count, canonical agreement/raw-text-vs-canonical framing differences (no domain tag)/determinism/non-mutation; document four layer ownership and non-extraction boundary; five declared files, no production/helper/schema/dependency/behavior/authority change.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A groomed ready SPEC-0238 delivers the cross-family canonical/digest parity fixture/test, four-layer ownership analysis and evidence across five declared files with pinned vector/hash/determinism checks and no production/helper/schema/dependency/behavior/authority/paid-draw change.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-24T17:37:17.839Z

---

SPEC-0238 grooming approved after 4 spec-review rounds: S5 cross-family canonical/digest parity fixture+test over existing family helpers with exact framing/no-per-family-domain-tag, non-vacuous drift negative/input deep-compare, expanded owner inventory docs, four-layer ownership/non-extraction aligned ADR-0008; five declared files, no production/helper/schema/dependency/behavior/authority change.

---

created: 2026-12-24T18:43:42.174Z

---

SPEC-0238 merged on main at fffcf6d (base d5060a6; independent reviewer APPROVE no findings; pdlc review APPROVE verify passed). Delivered S5 cross-family canonical/digest parity fixture (16 cases SHA b46e7e9f...), model-free parity/drift/self-scan test, validation-layer ownership/framing analysis (explicit no per-family domain tag, ADR-0008 non-extraction boundary) and evidence across 5 files; no production/helper/schema/fixture/dependency/authority change; 973 lib/selftest green; TASK Done/AC checked.

---
<!-- COMMENTS:END -->
