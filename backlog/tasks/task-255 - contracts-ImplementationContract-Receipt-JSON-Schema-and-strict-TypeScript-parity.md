---
id: TASK-255
title: >-
  contracts: ImplementationContract/Receipt JSON Schema and strict TypeScript
  parity
status: To Do
assignee: []
created_date: '2026-12-23T21:52:00Z'
labels:
  - v2
  - architecture
  - evidence
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/106
  - https://github.com/ricardowendell/peritia/issues/121
  - docs/decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md
  - docs/decisions/ADR-0016-strict-typescript-target-for-maintained-runtime.md
  - docs/analysis/architecture/contract-semantic-refresh.md
  - scripts/lib/implementation-contract.mjs
  - src/capabilities/evidence/implementation-receipt.ts
priority: high
type: enhancement
ordinal: 255000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.33.0 F4 Implementation schema/strict-type slice after ADR-0017/ADR-0016: publish versioned JSON Schema 2020-12 files for ImplementationContract and ImplementationReceipt under contracts/implementation, extract the pure implementation-contract validator into strict TypeScript behind the unchanged 9-export compatibility wrapper with matching exported artifact types, export type-only ImplementationReceipt artifact types from the existing strict-TS owner, add captured pre-extraction differential parity tests plus a focused schema parity fixture and fail-closed test-only schema reader against all 17 contract and 56 receipt frozen fixtures and structural/semantic boundary cases, update contracts/implementation README, docs/evals evidence and architecture D3/D8 sync. Keep prompt/stage Markdown authoritative, projection/result envelopes and ReviewGateDecision runtime-owned; no behavior/CLI/dependency/schema-tooling/fixture/E3/prompt-rewrite/authority change.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A groomed ready SPEC-0230 delivers ImplementationContract/ImplementationReceipt versioned JSON Schemas, strict TypeScript artifact types (including extracted implementation-contract owner behind the unchanged wrapper), differential/schema parity tests and docs/evidence with frozen fixtures/E3/prompts untouched and no runtime dependency, behavior or schema-tooling change.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-23T22:03:34.612Z

---

V2.33.0 F4 grooming (SPEC-0230): publish versioned JSON Schema 2020-12 files for ImplementationContract and ImplementationReceipt under contracts/implementation, extract the pure implementation-contract validator into strict TypeScript src/capabilities/evidence/implementation-contract.ts behind the unchanged 9-export compatibility wrapper with exported contract types, export type-only ImplementationReceipt artifact types from implementation-receipt.ts, add typed contract test, captured pre-extraction differential parity test across 17 frozen contract cases plus malformed/edge inputs, excluded implementation-schema-parity fixture/test-only fail-closed reader covering all 17/56 frozen fixtures and structural/semantic/normalization boundaries, contracts README, evidence page and D3/D8 architecture/diagram sync (15 declared files including only the sanctioned FROZEN_HASHES wrapper-digest entry in spec-contract-typed.test.mjs). Prompt/stage Markdown authoritative, projection/result envelopes and ReviewGateDecision runtime-owned; no behavior/CLI/dependency/schema-tooling/fixture/E3/prompt-rewrite/authority change. Spec ready; spec-contract 5 AC/27 obligations 0 findings; independent spec review APPROVE after fixing locked-hash scope, REASONS_SECTIONS scope, receipt array bounds, subject digest normalization/coercion limits, path-validation layers, output-only labels, typed-test wording, frozen-receipt fixture classification and obligations[].modality enum site; pdlc groom consistent. No implementation started.

---
<!-- COMMENTS:END -->
