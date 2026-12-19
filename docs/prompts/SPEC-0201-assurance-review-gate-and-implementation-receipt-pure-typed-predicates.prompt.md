---
spec: SPEC-0201
spec_sha: fa2bd83178598fb781bd89d0273fdfb80d0e3dad71f2a132966fba1d54789ae7
contract_sha: 385e5a70ea49379ec5d4fbdca81bdc8390b706fd5077d707686c1f167d00bca0
---

# Implementation Prompt: SPEC-0201 Assurance review-gate and implementation-receipt pure typed predicates

## Source Spec

- docs/specs/active/SPEC-0201-assurance-review-gate-and-implementation-receipt-pure-typed-predicates.md

## Requirements

- [required] [OB-1] The implementation MUST extract pure review-gate packet/findings/verdict validation, digest, gate evaluation and enforced-boundary eligibility predicates into `src/capabilities/evidence/review-gate.ts` and implementation-receipt relevance/typed-obligation/projection logic into `src/capabilities/evidence/implementation-receipt.ts` as strict pure TypeScript with explicit discriminated unknown/fail/semantic-support/current-observed/declared/verified/waived states and no storage-granted authority or trust uplift. (source: SPEC-0201 OB-1).
- [required] [OB-2] The implementation MUST keep `scripts/lib/review-gate.mjs` and `scripts/lib/implementation-receipt.mjs` as compatibility interfaces preserving every current export, return/error shape, digest/verdict/obligation semantics, refusal reason and behavior; any skill evaluation or effect composition must remain in a wrapper/adapter outside pure capability modules without new skill imports under `src/capabilities/**`. (source: SPEC-0201 OB-2).
- [required] [OB-3] The implementation MUST preserve all existing negative/positive provenance, stale/forged/removed/unknown evidence, current-subject, declared/observed/verified and exception/waiver fixtures without modifying existing test expectations (source: SPEC-0201 OB-3).
- [required] [OB-4] and MUST add `scripts/lib/assurance-domain-typed.test.mjs` proving typed gate monotonicity/invariants, explicit state distinctions, ADR-0009 authority boundaries, wrapper export parity, direct/stored equivalence and no effect imports/cycles using isolated fixtures. (source: SPEC-0201 OB-4).
- [required] [OB-5] The implementation MUST create `docs/evals/assurance-domain-migration.md` documenting exact model-free commands/results/counts, module/import/export maps, type/state invariants, gate monotonicity/authority/negative-case outcomes and honest observed-versus-unverified limits; no behavioral/security/performance claim beyond observed evidence may be made. (source: SPEC-0201 OB-5).
- [required] [OB-6] The implementation MUST NOT change schema/field/version/digest/error/exit/CLI behavior, trust or authority semantics, add a runtime/dev dependency/package script/CI/bundler, move collector/store IO effects into pure capabilities, weaken existing tests, edit historical evidence/specs/ADRs/`docs/README.md`, or change files outside the seven declared files. (source: SPEC-0201 OB-6).
- [suggested] [OB-7] The implementation SHOULD record unresolved effect/injection seams for slice C2 and keep context/query rendering separate from gate/receipt predicates, with explicit rollback notes. (source: SPEC-0201 OB-7).

## Entities

- [required] Pure review gate and implementation receipt relevance/obligation predicates live in strict pure TS modules with explicit discriminated states and no effect/skill imports; compatibility `scripts/lib/review-gate.mjs` and `implementation-receipt.mjs` preserve every existing export/behavior/error/negative fixture; new typed tests prove gate monotonicity, unknown/fail/current-observed/declared/verified distinctions and authority boundaries without weakening existing tests. (source: SPEC-0201 Prompt Notes Entities).
- [required] Files and evidence scope: `src/capabilities/evidence/review-gate.ts`, `src/capabilities/evidence/implementation-receipt.ts`, `scripts/lib/review-gate.mjs`, `scripts/lib/implementation-receipt.mjs`, `scripts/lib/assurance-domain-typed.test.mjs`, `docs/evals/assurance-domain-migration.md`, `docs/specs/active/SPEC-0201-assurance-review-gate-and-implementation-receipt-pure-typed-predicates.md` (source: SPEC-0201 Prompt Notes Entities).

## Approach

- [required] Assurance enforcement and implementation-receipt projection contain pure predicates mixed with large legacy `.mjs` implementations and side-effecting composition. Before adapting collector/store IO (slice C2), the pure gate/eligibility/obligation logic must be expressed in strict TypeScript with explicit unknown/fail/semantic-support/current-observed/declared/verified states and compatibility re-exports, preserving all existing negative authority/provenance fixtures and never allowing storage/receipt validity to grant trust or authority. (source: SPEC-0201 Prompt Notes Approach).
- [required] Read declared sources and current implementation, implement only this bounded slice, preserve compatibility/authority/format contracts, use isolated model-free fixtures and cleanup, record exact evidence/results/limits, run all declared gates/spec-check, commit locally without push or tag (source: SPEC-0201 Prompt Notes Approach).

## Structure

- [write] `src/capabilities/evidence/review-gate.ts` (source: SPEC-0201 files)
- [write] `src/capabilities/evidence/implementation-receipt.ts` (source: SPEC-0201 files)
- [write] `scripts/lib/review-gate.mjs` (source: SPEC-0201 files)
- [write] `scripts/lib/implementation-receipt.mjs` (source: SPEC-0201 files)
- [write] `scripts/lib/assurance-domain-typed.test.mjs` (source: SPEC-0201 files)
- [write] `docs/evals/assurance-domain-migration.md` (source: SPEC-0201 files)
- [write] `docs/specs/active/SPEC-0201-assurance-review-gate-and-implementation-receipt-pure-typed-predicates.md` (source: SPEC-0201 files)
- [read] `backlog/tasks/task-227 - assurance-review-gate-and-implementation-receipt-pure-typed-predicates.md` (source: SPEC-0201 source docs)
- [read] `docs/specs/active/SPEC-0200-evidence-contract-freeze-and-pure-typed-contract-extraction.md` (source: SPEC-0201 source docs)
- [read] `docs/architecture.md` (source: SPEC-0201 source docs)
- [read] `docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md` (source: SPEC-0201 source docs)
- [read] `docs/decisions/ADR-0008-narrow-pure-kernel.md` (source: SPEC-0201 source docs)
- [read] `docs/evals/architecture-assurance.md` (source: SPEC-0201 source docs)
- [read] `docs/evals/evidence-context.md` (source: SPEC-0201 source docs)
- [read] `scripts/lib/review-gate.mjs` (source: SPEC-0201 source docs)
- [read] `scripts/lib/review-gate.test.mjs` (source: SPEC-0201 source docs)
- [read] `scripts/lib/implementation-receipt.mjs` (source: SPEC-0201 source docs)
- [read] `scripts/lib/implementation-receipt.test.mjs` (source: SPEC-0201 source docs)
- [read] `scripts/lib/evidence-contract.mjs` (source: SPEC-0201 source docs)
- [read] `src/capabilities/evidence/context.ts` (source: SPEC-0201 source docs)
- [read] `docs/analysis/architecture/typescript-migration-rules.md` (source: SPEC-0201 source docs)

## Operations

- [required] Step 1: read the declared specs/ADRs/source and inspect actual current behavior, boundaries and tests before editing (source: SPEC-0201 Scope).
- [required] Step 2: implement the bounded slice in the declared files with isolated temp fixtures/cleanup and no unrelated edits (source: SPEC-0201 Scope).
- [required] Step 3: verify every acceptance criterion and edge/negative case, write the evidence page with exact commands/results/limits and update this spec's Results/status implemented (source: SPEC-0201 Scope).
- [required] Step 4: run all declared tests/gates, confirm exactly the declared files changed and worktree clean, and commit locally with a Conventional Commit without push/tag (source: SPEC-0201 Scope).

## Norms

- [required] Evidence over opinion; preserve compatibility/authority/format/behavior and existing tests; isolate/clean temp fixtures; state observed versus unverified limits; no overclaim (source: SPEC-0201 Prompt Notes Norms).

## Safeguards

- [required] Never edit files outside the 7 declared files; never add unapproved dependencies/scripts/CI/policy/authority/schema behavior; never weaken tests or fabricate results; never rewrite historical evidence; never mutate global/real project state; no push/tag; stop/report on hard-constraint failure (source: SPEC-0201 Prompt Notes Safeguards).

## Verification

- [required] Verify AC-1: Pure strict-TS review gate/receipt modules implement the declared predicates/states with no effects/skill imports/cycles and no storage-granted authority or trust uplift. (source: SPEC-0201 AC-1).
- [required] Verify AC-2: Compatibility wrappers preserve every existing export/behavior and unmodified existing review-gate/implementation-receipt/review-collector/review-enforcement tests pass alongside new typed invariant/monotonicity/authority/equivalence tests. (source: SPEC-0201 AC-2).
- [required] Verify AC-3: Evidence page records exact commands/results/counts/state/module maps and honest limits; no security/behavior/perf overclaim. (source: SPEC-0201 AC-3).
- [required] Verify AC-4: Only the seven declared files change; no schema/authority/behavior/dependency/package/CI/history/docs README edit or global/paid draw. (source: SPEC-0201 AC-4).
- [required] Verify AC-5: All declared gates pass, spec-check holds and the pure assurance/receipt layer is ready for collector/store adapter and end-to-end journey slices. (source: SPEC-0201 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
