---
id: TASK-253
title: 'architecture: spec-contract pure strict-TypeScript migration pilot'
status: Done
assignee: []
created_date: '2026-12-23T16:10:00Z'
updated_date: '2026-12-23T18:56:00Z'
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
- [x] #1 A groomed ready SPEC-0228 implements the spec-contract pure strict-TypeScript migration pilot with unchanged wrapper behavior/digests/readiness, parity tests and measured single-host cost evidence, only declared files changed.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-23T16:15:56.238Z

---

V2.33.0 grooming (SPEC-0228): bounded first strict-TypeScript migration pilot after ADR-0016 — extract pure scripts/lib/spec-contract.mjs to strict TS src/capabilities/spec/contract.ts behind unchanged 11-export compatibility wrapper; independent full-output/digest/edge/drift purity parity tests + measured pre/post typecheck/import/focused-test cost baseline; sync architecture/diagrams; no schema/behavior/CLI/dependency/authority/policy/history change. Spec ready; spec-contract 5 AC/9 obligations 0 findings; independent spec review APPROVE after scope/gate/oracle/cost fixes; pdlc groom consistent.

---

created: 2026-12-23T18:56:55.510Z

---

SPEC-0228 merged into main at e233091 (implementation 87932e8, parity-fix e233091; branch fast-forward over prompt 006cb95). Delivered exactly seven declared files: pure strict-TS src/capabilities/spec/contract.ts (777 lines, 11 exports), thin 21-line compatibility wrapper scripts/lib/spec-contract.mjs preserving base behavior/outputs/digests/native malformed-input TypeErrors/evaluation order, independent 11-test parity/purity/drift suite with pre-extraction full oracles + 36 captured malformed-input cases, docs/evals/spec-contract-migration-pilot.md measured pre/post cost baseline, and D3/D8 docs/architecture.md/docs/diagrams/README.md sync (186 modules/595 deps). Independent reviewer REJECTed malformed-input behavior changes -> e233091 -> APPROVE (0 differences across 85 malformed/edge differential inputs); pdlc verify passed. Gates: focused 25/25, lib 822/822, selftest 1,509 tests (575+822+90+7+4+11) + parity 2/2, typecheck, lint:code 85/55 baseline 0 new/stale, boundaries 186/595/0, release:check, docs-assurance, catalog, evidence, skills, spec-check. No schema/behavior/CLI/dependency/policy/history change. TASK-253 closed.

---
<!-- COMMENTS:END -->
