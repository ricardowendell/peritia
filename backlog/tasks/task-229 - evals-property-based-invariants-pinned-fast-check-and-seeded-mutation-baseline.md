---
id: TASK-229
title: >-
  evals: property-based invariants, pinned fast-check and seeded-mutation
  baseline
status: Done
assignee: []
created_date: '2026-12-19T22:12:00Z'
updated_date: '2026-12-20T01:42:00Z'
labels:
  - v2
  - architecture
  - evidence
  - evals
  - typescript
dependencies:
  - TASK-224
  - TASK-226
  - TASK-227
priority: high
type: enhancement
ordinal: 229000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #123 slices 1-2 (V2.29.0; depends TASK-224/226/227). Freeze property invariants for critical evidence/assurance/activation predicates (stale/unknown/forged/irrelevant cannot allow; removing required evidence/adding blocking finding cannot improve gate; canonical permutations stable; activation unmanaged not overwritten/restoration verified only by observation/journal/lock ownership/drift refusal; store idempotence/conflict/corrupt/missing/truncated never trusted; profile visibility not policy; archive tamper rejected); implement manually seeded-mutant controls/independent oracles and model-free fast-check property tests over activation/evidence/assurance pure modules with deterministic seeds/replay/shrinking/bounded budget/deep env mode; adopt exact-pinned fast-check@5.0.1 dev-only after verifying MIT/Node>=22.12/pure-rand closure/integrity/provenance and exclusion from runtime/archive, record accepted human-approved ADR-0012 and index; update check-catalog/tests/docs and package/lock; evidence exact commands/results/counts/seeds/mutants/limits. No runtime dependency, mandatory new CI gate, schema/behavior/authority change, docs/README edit, global mutation/paid draw/tag. Spec: SPEC-0203.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 #1 SPEC-0203 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; fast-check exact dev-only pin/lock/ADR/catalog truthful, seeded mutations caught by independent oracles, bounded deterministic property tests and evidence with honest limits.
<!-- AC:END -->
