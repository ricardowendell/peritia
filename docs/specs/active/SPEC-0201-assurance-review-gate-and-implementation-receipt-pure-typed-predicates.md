---
id: SPEC-0201
title: Assurance review-gate and implementation-receipt pure typed predicates
status: ready
priority: high
milestone: V2.29.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-227
profile: refactor
created_at: 2026-12-19
updated_at: 2026-12-19
source_docs:
  - backlog/tasks/task-227 - assurance-review-gate-and-implementation-receipt-pure-typed-predicates.md
  - 'https://github.com/ricardowendell/peritia/issues/121'
  - docs/specs/active/SPEC-0200-evidence-contract-freeze-and-pure-typed-contract-extraction.md
  - docs/analysis/evidence/domain-context-map.md
  - docs/architecture.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/evals/architecture-assurance.md
  - docs/evals/evidence-context.md
  - scripts/lib/review-gate.mjs
  - scripts/lib/review-gate.test.mjs
  - scripts/lib/implementation-receipt.mjs
  - scripts/lib/implementation-receipt.test.mjs
  - scripts/lib/evidence-contract.mjs
  - src/capabilities/evidence/contract.ts
  - src/capabilities/evidence/eligibility.ts
  - src/capabilities/evidence/context.ts
  - docs/analysis/architecture/typescript-migration-rules.md
depends_on:
  - SPEC-0200-evidence-contract-freeze-and-pure-typed-contract-extraction
blocks: []
files:
  - src/capabilities/evidence/review-gate.ts
  - src/capabilities/evidence/implementation-receipt.ts
  - scripts/lib/review-gate.mjs
  - scripts/lib/implementation-receipt.mjs
  - scripts/lib/assurance-domain-typed.test.mjs
  - docs/evals/assurance-domain-migration.md
  - docs/specs/active/SPEC-0201-assurance-review-gate-and-implementation-receipt-pure-typed-predicates.md
tests:
  - node --test scripts/lib/assurance-domain-typed.test.mjs
  - node --test scripts/lib/review-gate.test.mjs
  - node --test scripts/lib/implementation-receipt.test.mjs
  - node --test scripts/lib/review-collector.test.mjs
  - node --test scripts/lib/review-enforcement-e3.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0201-assurance-review-gate-and-implementation-receipt-pure-typed-predicates.md --base HEAD~1
---

# SPEC-0201: Assurance review-gate and implementation-receipt pure typed predicates

> **V2.29.0 bounded slice.** Deliver #121 slice C1: migrate pure assurance eligibility/gate predicates and implementation-receipt relevance/typed obligations into strict pure TypeScript modules behind compatibility wrappers, with explicit discriminated states and no trust/authority uplift. Evidence validity/storage can never grant authority; skill/effect composition remains isolated outside pure capabilities.

## Purpose

Assurance enforcement and implementation-receipt projection contain pure predicates mixed with large legacy `.mjs` implementations and side-effecting composition. Before adapting collector/store IO (slice C2), the pure gate/eligibility/obligation logic must be expressed in strict TypeScript with explicit unknown/fail/semantic-support/current-observed/declared/verified states and compatibility re-exports, preserving all existing negative authority/provenance fixtures and never allowing storage/receipt validity to grant trust or authority.

## User Outcome

Pure review gate and implementation receipt relevance/obligation predicates live in strict pure TS modules with explicit discriminated states and no effect/skill imports; compatibility `scripts/lib/review-gate.mjs` and `implementation-receipt.mjs` preserve every existing export/behavior/error/negative fixture; new typed tests prove gate monotonicity, unknown/fail/current-observed/declared/verified distinctions and authority boundaries without weakening existing tests.

## Scope

- The implementation MUST extract pure review-gate packet/findings/verdict validation, digest, gate evaluation and enforced-boundary eligibility predicates into `src/capabilities/evidence/review-gate.ts` and implementation-receipt relevance/typed-obligation/projection logic into `src/capabilities/evidence/implementation-receipt.ts` as strict pure TypeScript with explicit discriminated unknown/fail/semantic-support/current-observed/declared/verified/waived states and no storage-granted authority or trust uplift.
- The implementation MUST keep `scripts/lib/review-gate.mjs` and `scripts/lib/implementation-receipt.mjs` as compatibility interfaces preserving every current export, return/error shape, digest/verdict/obligation semantics, refusal reason and behavior; any skill evaluation or effect composition must remain in a wrapper/adapter outside pure capability modules without new skill imports under `src/capabilities/**`.
- The implementation MUST preserve all existing negative/positive provenance, stale/forged/removed/unknown evidence, current-subject, declared/observed/verified and exception/waiver fixtures without modifying existing test expectations, and MUST add `scripts/lib/assurance-domain-typed.test.mjs` proving typed gate monotonicity/invariants, explicit state distinctions, ADR-0009 authority boundaries, wrapper export parity, direct/stored equivalence and no effect imports/cycles using isolated fixtures.
- The implementation MUST create `docs/evals/assurance-domain-migration.md` documenting exact model-free commands/results/counts, module/import/export maps, type/state invariants, gate monotonicity/authority/negative-case outcomes and honest observed-versus-unverified limits; no behavioral/security/performance claim beyond observed evidence may be made.
- The implementation MUST NOT change schema/field/version/digest/error/exit/CLI behavior, trust or authority semantics, add a runtime/dev dependency/package script/CI/bundler, move collector/store IO effects into pure capabilities, weaken existing tests, edit historical evidence/specs/ADRs/`docs/README.md`, or change files outside the seven declared files.
- The implementation SHOULD record unresolved effect/injection seams for slice C2 and keep context/query rendering separate from gate/receipt predicates, with explicit rollback notes.

## Non-Goals

- Out of scope: code/runtime changes beyond the declared files, new policy or authority layers, unapproved dependencies or package scripts/CI/bundler, schema/storage/format/authority/CLI behavior changes, D4/D6/D7/D8/D9/D10/D11 publication unless explicitly declared, historical evidence/spec/ADR/run rewrites, `docs/README.md` edits, global/real-project mutation, paid/model/network runtime draws or tags.
- Deferred items named in the slice scope remain queued for later approved specs and carry no approval in this spec.

## Acceptance Criteria

1. Pure strict-TS review gate/receipt modules implement the declared predicates/states with no effects/skill imports/cycles and no storage-granted authority or trust uplift.
2. Compatibility wrappers preserve every existing export/behavior and unmodified existing review-gate/implementation-receipt/review-collector/review-enforcement tests pass alongside new typed invariant/monotonicity/authority/equivalence tests.
3. Evidence page records exact commands/results/counts/state/module maps and honest limits; no security/behavior/perf overclaim.
4. Only the seven declared files change; no schema/authority/behavior/dependency/package/CI/history/docs README edit or global/paid draw.
5. All declared gates pass, spec-check holds and the pure assurance/receipt layer is ready for collector/store adapter and end-to-end journey slices.

## Open Questions

None.

## Prompt Notes

- **Entities:** Pure review gate and implementation receipt relevance/obligation predicates live in strict pure TS modules with explicit discriminated states and no effect/skill imports; compatibility `scripts/lib/review-gate.mjs` and `implementation-receipt.mjs` preserve every existing export/behavior/error/negative fixture; new typed tests prove gate monotonicity, unknown/fail/current-observed/declared/verified distinctions and authority boundaries without weakening existing tests.
- **Approach:** Read the declared source docs and current implementation, implement only this bounded slice, validate with isolated model-free fixtures and the declared gates, record exact evidence/results/limits, update this spec's Results and `status: implemented`, and commit locally without push or tag.
- **Norms:** Evidence over opinion; preserve compatibility, wire/digest/schema/authority/behavior contracts and existing tests; isolate temp fixtures, clean up, no global/real-project mutation, and distinguish observed from unverified claims.
- **Safeguards:** Never edit files outside the 7 declared files, change unapproved behavior/dependencies/policy/authority/CI, weaken tests, fabricate results/coverage/security claims, rewrite historical provenance, mutate global state or push/tag; stop and report a blocker rather than bypassing a hard constraint.
