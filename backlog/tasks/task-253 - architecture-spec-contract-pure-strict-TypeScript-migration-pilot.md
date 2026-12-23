---
id: TASK-253
title: 'architecture: spec-contract pure strict-TypeScript migration pilot'
status: To Do
assignee: []
created_date: '2026-12-23T16:10:00Z'
labels:
  - v2
  - architecture
  - typescript
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/106
  - docs/decisions/ADR-0016-strict-typescript-target-for-maintained-runtime.md
  - docs/analysis/architecture/typescript-target-proposal.md
  - scripts/lib/spec-contract.mjs
  - scripts/lib/spec-contract.test.mjs
priority: high
type: enhancement
ordinal: 253000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.33.0 first bounded strict-TypeScript migration pilot after ADR-0016: extract the pure scripts/lib/spec-contract.mjs implementation into src/capabilities/spec/contract.ts as strict Node 24 native erasable TypeScript, preserve every export/behavior/digest/readiness result/throw through the unchanged compatibility wrapper, add independent parity/export/purity/digest tests and a model-free evidence page with measured typecheck/import/test cost baseline; no schema/runtime/dependency/behavior/policy/authority change.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A groomed ready SPEC-0228 implements the spec-contract pure strict-TypeScript migration pilot with unchanged wrapper behavior/digests/readiness, parity tests and measured single-host cost evidence, only declared files changed.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-23T16:15:56.238Z

---

V2.33.0 grooming (SPEC-0228): bounded first strict-TypeScript migration pilot after ADR-0016 — extract pure scripts/lib/spec-contract.mjs to strict TS src/capabilities/spec/contract.ts behind unchanged 11-export compatibility wrapper; independent full-output/digest/edge/drift purity parity tests + measured pre/post typecheck/import/focused-test cost baseline; sync architecture/diagrams; no schema/behavior/CLI/dependency/authority/policy/history change. Spec ready; spec-contract 5 AC/9 obligations 0 findings; independent spec review APPROVE after scope/gate/oracle/cost fixes; pdlc groom consistent.

---
<!-- COMMENTS:END -->
