---
id: TASK-255
title: >-
  contracts: ImplementationContract/Receipt JSON Schema and strict TypeScript
  parity
status: Done
assignee: []
created_date: '2026-12-23T21:52:00Z'
updated_date: '2026-12-23T23:25:00Z'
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
- [x] #1 A groomed ready SPEC-0230 delivers ImplementationContract/ImplementationReceipt versioned JSON Schemas, strict TypeScript artifact types (including extracted implementation-contract owner behind the unchanged wrapper), differential/schema parity tests and docs/evidence with frozen fixtures/E3/prompts untouched and no runtime dependency, behavior or schema-tooling change.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-23T22:03:34.612Z

---

V2.33.0 F4 grooming (SPEC-0230): publish versioned JSON Schema 2020-12 files for ImplementationContract and ImplementationReceipt under contracts/implementation, extract the pure implementation-contract validator into strict TypeScript src/capabilities/evidence/implementation-contract.ts behind the unchanged 9-export compatibility wrapper with exported contract types, export type-only ImplementationReceipt artifact types from implementation-receipt.ts, add typed contract test, captured pre-extraction differential parity test across 17 frozen contract cases plus malformed/edge inputs, excluded implementation-schema-parity fixture/test-only fail-closed reader covering all 17/56 frozen fixtures and structural/semantic/normalization boundaries, contracts README, evidence page and D3/D8 architecture/diagram sync (15 declared files including only the sanctioned FROZEN_HASHES wrapper-digest entry in spec-contract-typed.test.mjs). Prompt/stage Markdown authoritative, projection/result envelopes and ReviewGateDecision runtime-owned; no behavior/CLI/dependency/schema-tooling/fixture/E3/prompt-rewrite/authority change. Spec ready; spec-contract 5 AC/27 obligations 0 findings; independent spec review APPROVE after fixing locked-hash scope, REASONS_SECTIONS scope, receipt array bounds, subject digest normalization/coercion limits, path-validation layers, output-only labels, typed-test wording, frozen-receipt fixture classification and obligations[].modality enum site; pdlc groom consistent. No implementation started.

---

created: 2026-12-23T23:25:27.539Z

---

SPEC-0230 merged into main at a8a42cf (implementation 89b4843, cleanup a8a42cf; branch fast-forward over prompt 5b762c3; governing base 5b762c3). Delivered exactly fifteen declared files: versioned JSON Schema 2020-12 contracts/implementation/implementation-{contract,receipt}.schema.json with exact 1.0.0 ids/root refs/closed contract objects and closed receipt root with runtime-matching open nested objects, exact requires/optional/enums/digest normalization/array bounds/raw path/created_at/evidence/no-duplication rules + README boundaries and coercion limits; strict TS src/capabilities/evidence/implementation-contract.ts owner importing only node:crypto/canonical/projectSpecContract/kernel markdown, exporting type-only ImplementationContract types behind unchanged thin 9-export compatibility wrapper (3 wrapper/identity/digests/throws/render/stamp preserved); type-only ImplementationReceipt types in implementation-receipt.ts with no runtime/import/behavior change; captured pre-extraction differential oracle over 17 frozen contract cases + 18 malformed/edge inputs + 5 native throws; excluded 61-case fixture (27 contract, 34 receipt incl 2 String coercion limits) + fail-closed test-only schema reader proving 17/17 frozen contract projections schema-valid with matching runtime codes, 56 frozen receipts 8 schema-valid/runtime-valid + 44 schema-valid/runtime-invalid + 4 both-invalid incl unauthorized-exception, boundaries 12 structural/42 semantic/2 path, empty-array/normalization/negative/mutation/frozen-hash/package-map/no-validator checks; typed contract test 2 pass; evidence with verified hashes/counts; D3/D8 sync 187 modules/596 deps/0 violations; only sanctioned spec-contract-typed.test.mjs wrapper-hash entry update among locked tests. Independent reviewer APPROVE -> 4 low findings fixed in a8a42cf -> final APPROVE no findings; pdlc verify passed. Gates: parity 8/8, differential 6/6, typed contract 2/2, focused suites 94 pass, typed 15/15, lib 843/843, selftest exit 0 (575+843+90+7+4+15+sensor 2/2), typecheck, lint:code 85 baseline/58 files 0 new/stale, boundaries 187/596/0, release:check 17, docs-assurance 7/2/7/3 0/0, catalog 20/4/8, evidence 6/0/0, validate-skills 18, spec-check holds. Frozen contract/receipt/review fixtures/E3/prompts/runtime/CLI/package/lock/CI/policy/authority unchanged; ReviewGateDecision remains runtime-contract-only; no paid/model/network draw. TASK-255 closed.

---
<!-- COMMENTS:END -->
