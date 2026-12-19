---
spec: SPEC-0200
spec_sha: c1bf2b352462c0a0ceda0fc27d984aaeee0be91924d77597e5a7822e1aecfdb3
contract_sha: ea41e0efea37569f580be60d58e0590318c1b3d1c7d86410942ac04579bf0125
---

# Implementation Prompt: SPEC-0200 Evidence contract freeze and pure typed evidence contract extraction

## Source Spec

- docs/specs/active/SPEC-0200-evidence-contract-freeze-and-pure-typed-contract-extraction.md

## Requirements

- [required] [OB-1] The implementation MUST freeze and document existing evidence contract behavior/artifacts/canonical digests/error codes/v1 schema/direct-vs-stored packet equivalence/ADR-0009 authority and fixture oracles in `docs/evals/evidence-contract-extraction.md` with exact commands/results/hashes/limits before or alongside extraction. (source: SPEC-0200 OB-1).
- [required] [OB-2] The implementation MUST extract the pure contract/structural/validation/canonical serialization logic into `src/capabilities/evidence/contract.ts` and semantic gate/eligibility/regrade/provenance logic into `src/capabilities/evidence/eligibility.ts` as strict Node 24 erasable TypeScript with explicit structural-versus-semantic/context-policy separation, no filesystem/process/clock/randomness/network/dependency imports, and no silent canonical/JCS/stringify behavior change. (source: SPEC-0200 OB-2).
- [required] [OB-3] The implementation MUST keep `scripts/lib/evidence-contract.mjs` as a compatibility re-export that preserves every existing export name, runtime value, error/return shape and TypeScript-checked usage across current consumers (evidence adapter/store IO/review gate/collector/implementation receipt/context/spec tooling). (source: SPEC-0200 OB-3).
- [required] [OB-4] The implementation MUST add `scripts/lib/evidence-contract-typed.test.mjs` with model-free temp/isolated fixtures proving v1 structural/semantic parity, canonical/JCS digest stability, direct-vs-stored packet equivalence, explicit unknown/fail/not_applicable behavior, error codes/refusals, negative stale/forged/removed/unsupported/tampered cases, export parity and no effect imports/cycles; existing `evidence-contract.test.mjs` and downstream wrapper tests must remain unmodified and green. (source: SPEC-0200 OB-4).
- [required] [OB-5] The implementation MUST create `docs/evals/evidence-contract-extraction.md` recording exact model-free commands/results/counts, frozen hashes/oracles, module responsibility/import map, parity/direct-vs-stored/negative outcomes, compatibility wrapper evidence and honest observed-versus-unverified limits. (source: SPEC-0200 OB-5).
- [required] [OB-6] The implementation MUST NOT add a schema/version/field/canonical-JCS behavior change, trust/authority uplift, new policy/engine/validator dependency, edit existing test expectations to weaken them, change runtime/package/lock/CI, edit historical evidence/specs/ADRs/`docs/README.md`, or change files outside the six declared files. (source: SPEC-0200 OB-6).
- [suggested] [OB-7] The implementation SHOULD keep helpers neutral and shared only where >=2 real consumers exist, record any remaining semantic/context-policy seam for slice C, and leave context/query rendering separate from this contract layer. (source: SPEC-0200 OB-7).

## Entities

- [required] Evidence contract users import the same compatibility module and receive identical validation/gate/regrade/provenance/structural results for v1 artifacts; the pure implementation is strict typed under `src/capabilities/evidence/{contract,eligibility}.ts`, separated into structural versus semantic/context-policy functions with no effects/import cycles, and model-free tests document exact freeze/digest/direct-stored equivalence, error codes, negative cases and limits. (source: SPEC-0200 Prompt Notes Entities).
- [required] Files and evidence scope: `src/capabilities/evidence/contract.ts`, `src/capabilities/evidence/eligibility.ts`, `scripts/lib/evidence-contract.mjs`, `scripts/lib/evidence-contract-typed.test.mjs`, `docs/evals/evidence-contract-extraction.md`, `docs/specs/active/SPEC-0200-evidence-contract-freeze-and-pure-typed-contract-extraction.md` (source: SPEC-0200 Prompt Notes Entities).

## Approach

- [required] The evidence contract is the shared vocabulary used by evidence adapters, store IO, review gates, collectors and implementation receipts, but its 547-line `.mjs` module is not typed and mixes structural/semantic/context-policy concerns. As the first #121 typed vertical slice, this spec freezes the existing observable contract and oracle equivalence before extracting a pure strict-TS implementation behind the same wrapper, preserving v1 schema, canonical JSON/JCS behavior, error codes and ADR-0009 authority boundaries; neutral helpers are shared only where at least two real consumers use them. (source: SPEC-0200 Prompt Notes Approach).
- [required] Read declared sources and current implementation, implement only this bounded slice, preserve compatibility/authority/format contracts, use isolated model-free fixtures and cleanup, record exact evidence/results/limits, run all declared gates/spec-check, commit locally without push or tag (source: SPEC-0200 Prompt Notes Approach).

## Structure

- [write] `src/capabilities/evidence/contract.ts` (source: SPEC-0200 files)
- [write] `src/capabilities/evidence/eligibility.ts` (source: SPEC-0200 files)
- [write] `scripts/lib/evidence-contract.mjs` (source: SPEC-0200 files)
- [write] `scripts/lib/evidence-contract-typed.test.mjs` (source: SPEC-0200 files)
- [write] `docs/evals/evidence-contract-extraction.md` (source: SPEC-0200 files)
- [write] `docs/specs/active/SPEC-0200-evidence-contract-freeze-and-pure-typed-contract-extraction.md` (source: SPEC-0200 files)
- [read] `backlog/tasks/task-226 - evidence-contract-freeze-and-strict-TypeScript-pure-evidence-contract-extraction.md` (source: SPEC-0200 source docs)
- [read] `docs/specs/active/SPEC-0197-evidence-domain-context-map-and-ownership-inventory.md` (source: SPEC-0200 source docs)
- [read] `docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md` (source: SPEC-0200 source docs)
- [read] `docs/evals/evidence-lifecycle.md` (source: SPEC-0200 source docs)
- [read] `docs/evals/evidence-store.md` (source: SPEC-0200 source docs)
- [read] `docs/evals/evidence-context.md` (source: SPEC-0200 source docs)
- [read] `scripts/lib/evidence-contract.mjs` (source: SPEC-0200 source docs)
- [read] `scripts/lib/evidence-contract.test.mjs` (source: SPEC-0200 source docs)
- [read] `scripts/lib/evidence-adapter.mjs` (source: SPEC-0200 source docs)
- [read] `scripts/lib/evidence-store-io.mjs` (source: SPEC-0200 source docs)
- [read] `scripts/lib/review-gate.mjs` (source: SPEC-0200 source docs)
- [read] `scripts/lib/review-collector.mjs` (source: SPEC-0200 source docs)
- [read] `scripts/lib/implementation-receipt.mjs` (source: SPEC-0200 source docs)
- [read] `src/capabilities/evidence/context.ts` (source: SPEC-0200 source docs)
- [read] `src/capabilities/evidence/store.ts` (source: SPEC-0200 source docs)
- [read] `docs/analysis/architecture/typescript-migration-rules.md` (source: SPEC-0200 source docs)

## Operations

- [required] Step 1: read the declared specs/ADRs/source and inspect actual current behavior, boundaries and tests before editing (source: SPEC-0200 Scope).
- [required] Step 2: implement the bounded slice in the declared files with isolated temp fixtures/cleanup and no unrelated edits (source: SPEC-0200 Scope).
- [required] Step 3: verify every acceptance criterion and edge/negative case, write the evidence page with exact commands/results/limits and update this spec's Results/status implemented (source: SPEC-0200 Scope).
- [required] Step 4: run all declared tests/gates, confirm exactly the declared files changed and worktree clean, and commit locally with a Conventional Commit without push/tag (source: SPEC-0200 Scope).

## Norms

- [required] Evidence over opinion; preserve compatibility/authority/format/behavior and existing tests; isolate/clean temp fixtures; state observed versus unverified limits; no overclaim (source: SPEC-0200 Prompt Notes Norms).

## Safeguards

- [required] Never edit files outside the 6 declared files; never add unapproved dependencies/scripts/CI/policy/authority/schema behavior; never weaken tests or fabricate results; never rewrite historical evidence; never mutate global/real project state; no push/tag; stop/report on hard-constraint failure (source: SPEC-0200 Prompt Notes Safeguards).

## Verification

- [required] Verify AC-1: Existing evidence contract wrapper surface/behavior/v1 schema/canonical digests/error/return semantics remain unchanged for current consumers, proven by unmodified existing tests plus new parity/digest/direct-stored/negative tests. (source: SPEC-0200 AC-1).
- [required] Verify AC-2: Pure strict-TS `contract.ts`/`eligibility.ts` separate structural versus semantic/context-policy concerns with no effects/cycles/dependency and clean tsc/boundaries. (source: SPEC-0200 AC-2).
- [required] Verify AC-3: Evidence page records exact freeze/oracle hashes/commands/results/counts/limits and module responsibility/import map without overclaiming external or stored-consumer verification. (source: SPEC-0200 AC-3).
- [required] Verify AC-4: Only the six declared files change; no schema/JCS/authority/policy/dependency/package/CI/history/docs README edit or global/paid draw. (source: SPEC-0200 AC-4).
- [required] Verify AC-5: All declared gates pass, spec-check holds and the wrapper-compatible pure contract is ready for SPEC-0201/0202 and property tests. (source: SPEC-0200 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
