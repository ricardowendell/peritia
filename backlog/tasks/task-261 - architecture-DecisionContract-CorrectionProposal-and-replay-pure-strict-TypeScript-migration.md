---
id: TASK-261
title: >-
  architecture: DecisionContract, CorrectionProposal and replay pure
  strict-TypeScript migration
status: Done
assignee: []
created_date: '2026-12-24T14:07:00Z'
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
  - scripts/lib/decision-contract.mjs
  - scripts/lib/correction-proposal.mjs
  - scripts/lib/decision-replay.mjs
  - docs/decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md
  - docs/analysis/architecture/typescript-migration-rules.md
  - scripts/check-decision-corpus.mjs
  - scripts/check-decision-replay.mjs
  - scripts/check-correction-corpus.mjs
  - scripts/lib/decision-contract.test.mjs
  - scripts/lib/correction-proposal.test.mjs
  - scripts/lib/decision-replay.test.mjs
  - docs/analysis/semantic-decisions
  - docs/analysis/correction-learning
priority: high
type: enhancement
ordinal: 261000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.33.0 Tier 2 gap slice S3 (SPEC-0233) under ADR-0016/0017: extract three coupled pure legacy decision modules (decision-contract 607, correction-proposal 532, decision-replay 223 lines) into strict-TS owners with exact runtime constants/functions/defaults/types, only node:crypto + replay->contract imports; thin re-export wrappers same paths/exports/behavior; checkers/CLIs/57 tests/frozen corpora unchanged; typed + differential/purity tests with captured oracles + malformed/edge/throw cases; migration evidence exact commands/raw samples/limits; D3/D8 measured sync; fourteen declared files; no behavior/schema/version/corpus/dependency/authority change.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A groomed ready SPEC-0236 delivers F12 DecisionContract/CorrectionProposal/replay strict-TS owners with exact runtime/type surface behind compatible wrappers, typed/differential/purity parity tests, frozen corpora/tests preserved, migration evidence/cost/limits and measured D3/D8 sync across fourteen declared files with no behavior/schema/dependency/authority change.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-24T16:08:34.556Z

---

SPEC-0236 grooming approved with low findings addressed (task refs expanded, architecture typed-test-discovery clause added, canonical/context digest wording tightened, signatures/defaults enumerated): F12 DecisionContract/CorrectionProposal/replay strict-TS owners exact runtime/type surfaces, thin re-export wrappers, unchanged checkers/CLIs/frozen corpora/57 tests, typed/differential/purity tests, evidence/cost, D3/D8 sync; fourteen declared files, no behavior/schema/version/corpus/dependency/authority change.

---

created: 2026-12-24T18:43:41.384Z

---

SPEC-0236 merged on main at 147b05e (base 1be7ccd; independent reviewer APPROVE no findings; pdlc review APPROVE verify passed). Delivered F12 DecisionContract/CorrectionProposal/replay strict-TS owners + wrappers + typed/differential/purity tests + evidence/D3-D8 194 modules/607 deps/0; frozen corpora 202/9 files and 57 existing tests/checkers unchanged; oracle identical 80+12+60+60+8+4 checkers+311 edge cases; 958 lib/selftest green; follow-up main fix 343d415 normalized repo paths in checker parity oracles so pinned hashes are root-independent; TASK Done/AC checked.

---
<!-- COMMENTS:END -->
