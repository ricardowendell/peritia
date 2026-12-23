---
spec: SPEC-0229
spec_sha: 0bd19c41353a4f7972edc75ab2811aafe83bef1191bd85ff8b0cbed1468b73f2
contract_sha: b651bb685a0e34e57375e00f90e2ee074c68bf80117bdcc2cf35e0cccea59fa6
---

# Implementation Prompt: SPEC-0229 ReviewPacket, ReviewFindings and ReviewVerdict schemas and strict-TypeScript parity

## Source Spec

- docs/specs/active/SPEC-0229-review-contracts-schemas-and-strict-type-parity.md
- backlog/tasks/task-254 - contracts-ReviewPacket-Findings-Verdict-JSON-Schema-and-strict-TypeScript-parity.md
- https://github.com/ricardowendell/peritia/issues/106
- https://github.com/ricardowendell/peritia/issues/121
- docs/decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md
- contracts/review/README.md
- src/capabilities/evidence/review-gate.ts

## Requirements

- [required] [OB-1] The implementation MUST publish versioned JSON Schema 2020-12 files `contracts/review/review-packet.schema.json`, `review-findings.schema.json` and `review-verdict.schema.json` with `$id` values matching `https://peritia.dev/contracts/review/1.0.0/<file>` and `schema_version` constraint `"1.0.0"`, closed objects (`additionalProperties: false` at every closed level), required fields, enums, digest patterns, non-empty strings, array/item bounds and all structural rules expressible from the existing `validatePacket`, `validateFindings` and `validateVerdict` behavior: empty arrays are allowed for `diff.files`, `checks`, `evidence`, `exceptions`, `findings.findings`, `criteria_coverage`, and optional `finding_ids`, `criteria_coverage.evidence_refs` and `criterion_refs`, while `spec.scope`, `exception.scope` and `finding.evidence_refs` require `minItems: 1` (parity cases cover at least one empty-allowed and one non-empty-required array).. (source: SPEC-0229 OB-1).
- [required] [OB-2] Timestamp fields MUST use structural `type: "string"` (`created_at`) and `type: ["string", "null"]` (`expires_at`); runtime parseability via `Date.parse` is explicitly runtime-owned, so unparseable strings are documented schema-valid/runtime-invalid boundary cases and no schema-invalid/runtime-valid ISO-pattern divergence is introduced.. (source: SPEC-0229 OB-2).
- [required] [OB-3] The implementation MUST NOT duplicate evidence receipt definitions inside the packet schema: `packet.evidence` is structurally an array of objects, and embedded receipt structure remains owned by `contracts/evidence/evidence.schema.json` and the runtime evidence contract; document this boundary explicitly.. (source: SPEC-0229 OB-3).
- [required] [OB-4] The implementation MUST export strict TypeScript artifact types from `src/capabilities/evidence/review-gate.ts` matching the three schemas (`ReviewPacket`, `ReviewFindings`, `ReviewVerdict` and nested subject/spec/criterion/check/exception/finding/coverage types as needed), with additive type-only declarations: no new runtime export keys, no new imports beyond the allowed `["./contract.ts","./eligibility.ts","node:crypto"]` set, no behavior/wrapper change, and no forbidden `any`/`as`/non-null/ `@ts-ignore`/`@ts-expect-error` tokens even in comments (existing typed- domain tests assert exact exports/imports and token absence).. (source: SPEC-0229 OB-4).
- [required] [OB-5] The implementation MUST add `scripts/lib/fixtures/review-schema-parity.json` (placed under the excluded `fixtures/` tree so it does not enter the runtime release archive) with a versioned deterministic set of focused differential cases covering valid artifacts, structural negatives (unknown/missing fields, wrong versions, types/enums/patterns/minItems, criterion_refs-or-rule_ref) and documented semantic boundaries (positional AC ids, duplicate check/finding/coverage ids, digest mismatches, packet/findings/verdict bindings, unparseable timestamp strings) with expected `schema_valid`, `runtime_valid`, runtime codes and boundary labels.. (source: SPEC-0229 OB-5).
- [required] [OB-6] The implementation MUST add `scripts/lib/review-schema-parity.test.mjs` with a model-free test-only JSON Schema reader (no new dependency) that fails closed on unsupported JSON Schema keywords, proving all 13 frozen `contracts/review/fixtures/*.json` packet/findings/verdict artifacts are schema-valid and runtime-valid; every parity case matches expected schema/runtime results and codes; schema `$id`/required/closed-object/enums include runtime constants (`SCHEMA_VERSION`, `SEVERITIES`, `VERDICT_STATES`, `COVERAGE_STATUSES`, `EVIDENCE_BASES`) and boundary comments are present, including the allowed-empty versus minItems rules; a deliberate structural negative/mutation fails both schema and runtime; frozen fixture/E3 hashes remain unchanged; the parity test asserts the package dependency map is unchanged and no schema-validator import was added (package/lock immutability is otherwise guaranteed by the declared-file scope and spec-check), and no runtime schema dependency or package/lock change is introduced.. (source: SPEC-0229 OB-6).
- [required] [OB-7] The implementation MUST add `src/capabilities/evidence/review-contracts.test.ts` strict-TS compile/runtime checks constructing representative typed `ReviewPacket`, `ReviewFindings` and `ReviewVerdict` values and validating them through the existing typed owner, and exact required/optional key-set and enum type-level assertions per artifact against runtime constants (non-trivial equality type, not `T extends T`; schema enumeration assertions stay in the parity test).. (source: SPEC-0229 OB-7).
- [required] [OB-8] It MUST pass `lint:code` with zero new diagnostics and no baseline change (prefer `satisfies`/type-level assertions, not casts).. (source: SPEC-0229 OB-8).
- [required] [OB-9] The implementation MUST update `contracts/review/README.md` to document the three schema files, `$id`/version/unknown-field rules, exported TS types (import type from `src/capabilities/evidence/review-gate.ts`; the `.mjs` wrapper cannot re-export erased types), structural-versus-semantic/contextual/ policy ownership, schema limits (timestamp parseability, positional AC ids, unique ids, digest/binding checks) and `ReviewGateDecision` remaining runtime-contract-only. (source: SPEC-0229 OB-9).
- [required] [OB-10] and MUST record exact model-free commands/results/ counts/hashes/limits in `docs/evals/review-schema-parity.md`.. (source: SPEC-0229 OB-10).
- [required] [OB-11] The implementation MUST NOT add a `ReviewGateDecision` schema, modify the 13 frozen review fixtures or E3 corpus, change runtime validator/gate/collector/ CLI behavior, add a JSON Schema/runtime dependency or generation step, change policy/authority, or alter files outside the ten declared files (the new `scripts/lib/fixtures/review-schema-parity.json` is an allowed new fixture, not a modification of a frozen fixture).. (source: SPEC-0229 OB-11).
- [required] [OB-12] The implementation MUST update this spec's Results and status to implemented only after all declared gates pass in the worktree.. (source: SPEC-0229 OB-12).
- [suggested] V2.33.0 F3 Review schema/strict-type slice under ADR-0017: publish JSON Schema 2020-12 for ReviewPacket/ReviewFindings/ReviewVerdict, export matching TS types from review-gate.ts without behavior change, add differential parity against 13 frozen fixtures + structural/semantic boundaries, README/evidence; keep ReviewGateDecision runtime-contract-only and change no runtime/dependency/E3/frozen-fixture/authority. (source: SPEC-0229 Prompt Notes Requirements).

## Entities

- [suggested] ReviewPacket, ReviewFindings, ReviewFinding, ReviewVerdict, criteria_coverage; schema_version 1.0.0; digest patterns; structural schema rules; semantic boundaries (positional AC ids, unique check/finding/coverage ids, digest and binding checks, timestamp parseability); ReviewGateDecision deferral; 13 frozen review fixtures/E3 hashes; test-only schema reader. (source: SPEC-0229 Prompt Notes Entities).

## Approach

- [suggested] Read current runtime validators and fixtures; classify structural rules expressible in JSON Schema vs runtime-owned semantic boundaries; write schemas, type-only TS exports and focused parity fixture/test; verify fixtures/negatives; update docs/evidence; run gates; no dependency/tooling adoption. (source: SPEC-0229 Prompt Notes Approach).

## Structure

- [write] `docs/specs/active/SPEC-0229-review-contracts-schemas-and-strict-type-parity.md` — allowed implementation path.
- [write] `contracts/review/review-packet.schema.json` — allowed implementation path.
- [write] `contracts/review/review-findings.schema.json` — allowed implementation path.
- [write] `contracts/review/review-verdict.schema.json` — allowed implementation path.
- [write] `scripts/lib/fixtures/review-schema-parity.json` — allowed implementation path.
- [write] `contracts/review/README.md` — allowed implementation path.
- [write] `src/capabilities/evidence/review-gate.ts` — allowed implementation path.
- [write] `src/capabilities/evidence/review-contracts.test.ts` — allowed implementation path.
- [write] `scripts/lib/review-schema-parity.test.mjs` — allowed implementation path.
- [write] `docs/evals/review-schema-parity.md` — allowed implementation path.

## Operations

- [suggested] Step 1: Record baseline hashes of 13 frozen review fixtures/E3 and existing review-gate test hashes. (source: SPEC-0229 Prompt Notes Operations).
- [suggested] Step 2: Write schemas/type-only types and focused parity fixture/negative boundary cases (timestamp fields string/string|null only; parseability runtime-owned). (source: SPEC-0229 Prompt Notes Operations).
- [suggested] Step 3: Write fail-closed test-only schema reader and parity tests against fixtures/cases with mutation/non-vacuity, exact key-set type assertions and frozen-hash/no-dependency checks. (source: SPEC-0229 Prompt Notes Operations).
- [suggested] Step 4: Update README/evidence, run all declared gates including lint:code zero new diagnostics, update Results/status, commit locally without push/tag. (source: SPEC-0229 Prompt Notes Operations).

## Norms

- [suggested] Model-free, deterministic, strict TS/type-only additive edits, closed structural schemas with exact empty-allowed/minItems rules, explicit layer separation, no new dependency/generation, no frozen review fixture/E3 changes, truthful commands/counts/limits. (source: SPEC-0229 Prompt Notes Norms).

## Safeguards

- [suggested] Never edit outside the ten declared files; never add runtime schema dependency/generated types or change runtime behavior/authority/policy; never modify frozen review fixtures/E3 or rewrite history; do not add ReviewGateDecision/Implementation schemas; the new parity fixture is allowed; stop and report a blocker instead of bypassing constraints. (source: SPEC-0229 Prompt Notes Safeguards).

## Verification

- [required] AC-1: `contracts/review/review-packet.schema.json`, `review-findings.schema.json` and `review-verdict.schema.json` exist as versioned 1.0.0 JSON Schema 2020-12 contracts with correct `$id`s, closed structural rules matching runtime structural validation, no duplicated evidence-receipt schema, and documented `$comment`/README separation of structural versus semantic/contextual/policy checks. (source: SPEC-0229 AC-1).
- [required] AC-2: `src/capabilities/evidence/review-gate.ts` exports strict TypeScript types for the three artifacts and nested records with zero runtime/export behavior change; new typed `src/capabilities/evidence/review-contracts.test.ts` compiles under strict tsc and validates representative typed artifacts through the existing owner. (source: SPEC-0229 AC-2).
- [required] AC-3: `scripts/lib/fixtures/review-schema-parity.json` and `scripts/lib/review-schema-parity.test.mjs` prove all 13 frozen review fixtures (39 artifacts) are schema-valid/runtime-valid, structural negatives fail both, semantic-only boundaries are schema-valid/runtime-invalid with exact codes (including unparseable timestamp strings), schema reader fails closed on unsupported keywords, schema enums/required fields include runtime constants, schema ids/definitions are non-vacuous, a deliberate mutation fails, no dependency is added, and E3/frozen hashes stay unchanged. (source: SPEC-0229 AC-3).
- [required] AC-4: `contracts/review/README.md` and `docs/evals/review-schema-parity.md` record schema ownership, compatibility/unknown-field/version rules, validation-layer boundaries, handwritten-types-not-generated limit, ReviewGateDecision deferral, exact model-free commands/results/counts/hashes/limits and no unobserved external/conformance claims. (source: SPEC-0229 AC-4).
- [required] AC-5: Only the ten declared files change; no runtime/CLI/gate/collector behavior, frozen review fixture/E3, package/lock/CI/policy/authority/dependency/history edit or paid/network draw occurs (the new parity fixture is allowed); all declared gates pass, spec-check holds and this spec carries updated Results and `status: implemented`. (source: SPEC-0229 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
