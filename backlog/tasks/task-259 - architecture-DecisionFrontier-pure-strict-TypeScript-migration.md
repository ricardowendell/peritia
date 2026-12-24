---
id: TASK-259
title: 'architecture: DecisionFrontier pure strict-TypeScript migration'
status: Done
assignee: []
created_date: '2026-12-24T13:49:00Z'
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
  - docs/decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md
  - scripts/lib/decision-frontier.mjs
  - scripts/lib/decision-frontier.test.mjs
  - scripts/lib/fixtures/decision-frontiers.json
priority: high
type: enhancement
ordinal: 259000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.33.0 Tier 2 gap slice S1 (SPEC-0233) under ADR-0016/0017: extract pure DecisionFrontier validator/projection/readiness bridge/renderer from scripts/lib/decision-frontier.mjs into strict-TS src/capabilities/decisions/decision-frontier.ts exporting exact 8 runtime names + type-only domain types, importing only node:crypto and typed canonical; thin compatibility wrapper at same path/exports/behavior (re-export-only) and unchanged CLI; add typed and differential/purity tests using frozen 25/4/6 fixture and captured oracles; migration evidence with measured single-host cost and honest limits; sync D3/D8 measured counts/correct stale typed-test discovery wording; sanction only decision-frontier.mjs hash entry in spec-contract-typed test, SPEC_CONTRACT_TYPED_HASH in implementation-contract-typed test and spec-contract-typed.test.mjs hash entry in implementation-schema-parity test (record old/new hashes); no behavior/schema/version/CLI/fixture/dependency/authority/policy change.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A groomed ready SPEC-0234 delivers the F10 DecisionFrontier strict-TS owner with exact runtime surface + exported types behind thin compatibility wrapper at same path/exports/behavior (re-export-only) and unchanged CLI, typed and differential/purity parity tests, frozen fixture preserved, migration evidence/cost/honest limits and measured D3/D8 sync across eleven declared files including only sanctioned decision-frontier.mjs hash entry in spec-contract-typed test, SPEC_CONTRACT_TYPED_HASH in implementation-contract-typed test and spec-contract-typed.test.mjs hash entry in implementation-schema-parity test with no behavior/schema/dependency/authority change.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-24T13:55:33.127Z

---

SPEC-0234 grooming approved: F10 DecisionFrontier strict-TS migration S1 with exact 8 runtime exports + type-only domain types, pure owner imports node:crypto + typed canonical, thin re-export wrapper same path/exports/behavior, unchanged CLI, typed + differential/purity tests over frozen 25/4/6 fixture + captured oracles, only sanctioned decision-frontier.mjs hash entry in spec-contract-typed test and SPEC_CONTRACT_TYPED_HASH in implementation-contract-typed test (old/new hashes in evidence), cost evidence exact commands/raw samples/honest limits, D3/D8 measured sync + stale typed-test discovery wording corrected, ten declared files. No behavior/schema/version/fixture/dependency/authority change. Independent spec review REJECT->REJECT->APPROVE.

---

created: 2026-12-24T18:43:40.680Z

---

SPEC-0234 merged on main at b089f9f (base a17914c; scope amendment added 11th file implementation-schema-parity.test.mjs for sanctioned spec-contract-typed hash chain; amended b089f9f after review fixed third hash entry; independent reviewer APPROVE no findings; pdlc review APPROVE verify passed). Delivered F10 DecisionFrontier strict-TS owner/typed/differential/purity tests/wrapper/evidence/D3-D8 189 modules/601 deps/0; frozen 25/4/6 fixture and existing tests unchanged; only three sanctioned wrapper-hash chain test entries updated; typecheck/lint/boundaries/release 17 checks/docs/catalog/evidence/skills/923 lib/selftest green; TASK Done/AC checked.

---
<!-- COMMENTS:END -->
