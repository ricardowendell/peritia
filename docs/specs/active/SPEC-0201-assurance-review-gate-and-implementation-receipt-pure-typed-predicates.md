---
id: SPEC-0201
title: Assurance review-gate and implementation-receipt pure typed predicates
status: implemented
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

## Results

Implemented for `V2.29.0` (`TASK-227`, issue `#121` slice C1) with exactly the
seven declared files changed against base
`67a6262` (`chore(specs): record SPEC-0200 task and metrics`):
`src/capabilities/evidence/review-gate.ts` (1864 lines),
`src/capabilities/evidence/implementation-receipt.ts` (1999 lines),
`scripts/lib/review-gate.mjs` (25-line compatibility re-export),
`scripts/lib/implementation-receipt.mjs` (31-line compatibility wrapper),
`scripts/lib/assurance-domain-typed.test.mjs` (7 model-free tests),
`docs/evals/assurance-domain-migration.md` and this spec. No schema, version,
field, canonical/digest, error-code, authority/trust, policy, dependency,
package, lock, CI, historical evidence/spec/ADR, `docs/README.md`, skill or CLI
change was made; existing review-gate (15), implementation-receipt (9),
review-collector (22), review-enforcement-e3 (8), review-integration (9) and
all frozen fixtures remain unmodified and green.

- **Pure extraction and explicit states:** All packet/findings/verdict
  validation, digest, assessment gate, enforced-boundary eligibility and
  coverage/exception/provenance predicates live in import-pure strict TS
  `review-gate.ts` (imports only `node:crypto`, `./contract.ts`,
  `./eligibility.ts`). All receipt parsing, digest/scope/read-snapshot binding,
  caller-context eligibility, AC/OB typed-obligation/support projection,
  exception/chronology and rendering logic live in strict TS
  `implementation-receipt.ts` (imports only `node:crypto`,
  `../../kernel/contracts/markdown.ts`, `./eligibility.ts`). Explicit
  discriminated states cover validation ok/errors, outcomes
  pass/fail/unknown/error/not_applicable, decisions
  allow/deny/incomplete/requires_approval, coverage
  deterministic/semantic/mixed/unknown, exceptions
  authorized/unauthorized/mismatched/expired/expiry-unchecked,
  observations/provenance current-observed/unknown/forged/incomplete and
  declared/structurally_validated/observed/independently_verified, and receipt
  criteria/obligations verified/failed/unknown/waived with semantic support
  labelled and never promoted to deterministic proof. All declared state unions
  are wired into internal helpers/return types/predicate tables (not
  declaration-only); wrapper exports/runtime shapes are unchanged. Top-level
  function/symbol `digestOf` edge inputs preserve the native
  `ERR_INVALID_ARG_TYPE` error shape via the native hash update, asserted in
  the new test. Storage, structural validity, allowlisting or packet-embedded
  receipts never grant trust or enforcement authority.
- **Compatibility wrappers and composition seams:** `review-gate.mjs` is a
  pure re-export of all 14 frozen names with reference-identical bindings.
  `implementation-receipt.mjs` re-exports all 9 frozen names, keeps constants
  and renderer reference-identical, preserves
  `validateImplementationReceipt === projectImplementationReceipt`, and injects
  the legacy `evaluateTestRun` skill adapter plus `tdd-signature.mjs` reader
  into the pure projector. The single existing reverse-skill debt edge
  (`implementation-receipt.mjs -> bootstrap-operational.mjs`) is unchanged;
  `src/capabilities/**` imports no effects or skills and the import graph is
  acyclic. Unresolved effect/injection seams for slice C2 and rollback notes
  are recorded in the evidence page.
- **New model-free evidence:** `assurance-domain-typed.test.mjs` (7/7) proves
  frozen unmodified test/fixture/ADR hashes, wrapper/typed export parity,
  all-56-fixture typed-vs-wrapper projection/render parity without input
  mutation (8 accepted, 48 rejected), module import purity/no skill
  effects/no escape hatches/no cycles, validation error shapes and deterministic
  digests, assessment and enforced-boundary gate monotonicity (removing
  evidence/checks, stale/forged/unknown/fail/not_applicable/removed cannot
  allow; blocking findings deny), semantic/mixed/unknown support and
  authorized/unauthorized/mismatched/expired/unchecked exception states,
  implementation receipt verified/failed/unknown/waived/semantic/chronology and
  untrusted/stale/gate states, and isolated temp direct-vs-stored packet
  equivalence with no storage trust uplift, plus native digest edge-error
  parity. No repo-global writes, network, npx, model or paid draw.
- **Observed model-free gates:** `assurance-domain-typed.test.mjs` 7/7;
  `review-gate.test.mjs` 15/15; `implementation-receipt.test.mjs` 9/9;
  `review-collector.test.mjs` 22/22; `review-enforcement-e3.test.mjs` 8/8;
  `review-integration.test.mjs` 9/9; `evidence-adapter.test.mjs` 3/3;
  `evidence-store-io.test.mjs` 19/19; `evidence-context.test.mjs` 20/20;
  `evidence-contract.test.mjs` 13/13; `evidence-contract-typed.test.mjs` 12/12;
  `release-archive.test.mjs` 15/15; `node --test scripts/lib/*.test.mjs`
  671/671; evals tests 575/575; bootstrap tests 90/90; sensor parity 2/2;
  `npx tsc --noEmit` no errors; `npm run --silent boundaries` no violations
  (153 modules, 478 dependencies); docs assurance, capability transparency,
  catalog (15 checks/4 profiles/7 differences), check-evidence (6 docs),
  validate-skills (18) and eval check (137 cases: 135 runnable, 2 manual) clear;
  `lint` and `selftest` green; `git diff --check` clean;
  `spec-check --base HEAD~1` exit 0 (0 errors; one pre-existing
  `depends_on-asymmetric` warning targeting SPEC-0201's `depends_on` on
  SPEC-0200, which does not list SPEC-0201 in `blocks`) in one local commit
  with the normal pre-commit hook; exactly the seven files changed and worktree
  clean. No push or tag.
- **Limits:** observed on Darwin arm64 with Node `v24.22.3`; Linux/Windows,
  external consumers, production bundles, a full collector/reviewer journey,
  formal property/mutation suites (`SPEC-0203/0206`) and behavioural/paid evals
  were not run/verified. Protected handover remains a process-local WeakMap
  boundary, not signatures/PKI/sandbox; `context.ts` query/context rendering
  stays separate; semantic support stays an explicit judgment. Exact hashes,
  module/import/export maps, state invariants and command results are in
  [`docs/evals/assurance-domain-migration.md`](../../evals/assurance-domain-migration.md).
