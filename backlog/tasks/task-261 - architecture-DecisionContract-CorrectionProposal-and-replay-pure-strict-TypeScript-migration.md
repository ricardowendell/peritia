---
id: TASK-261
title: >-
  architecture: DecisionContract, CorrectionProposal and replay pure
  strict-TypeScript migration
status: To Do
assignee: []
created_date: '2026-12-24T14:07:00Z'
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
- [ ] #1 A groomed ready SPEC-0236 delivers F12 DecisionContract/CorrectionProposal/replay strict-TS owners with exact runtime/type surface behind compatible wrappers, typed/differential/purity parity tests, frozen corpora/tests preserved, migration evidence/cost/limits and measured D3/D8 sync across fourteen declared files with no behavior/schema/dependency/authority change.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-24T16:08:34.556Z

---

SPEC-0236 grooming approved with low findings addressed (task refs expanded, architecture typed-test-discovery clause added, canonical/context digest wording tightened, signatures/defaults enumerated): F12 DecisionContract/CorrectionProposal/replay strict-TS owners exact runtime/type surfaces, thin re-export wrappers, unchanged checkers/CLIs/frozen corpora/57 tests, typed/differential/purity tests, evidence/cost, D3/D8 sync; fourteen declared files, no behavior/schema/version/corpus/dependency/authority change.

---
<!-- COMMENTS:END -->
