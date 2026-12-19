---
id: SPEC-0200
title: Evidence contract freeze and pure typed evidence contract extraction
status: ready
priority: high
milestone: V2.29.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-226
profile: refactor
created_at: 2026-12-19
updated_at: 2026-12-19
source_docs:
  - backlog/tasks/task-226 - evidence-contract-freeze-and-strict-TypeScript-pure-evidence-contract-extraction.md
  - 'https://github.com/ricardowendell/peritia/issues/121'
  - docs/specs/active/SPEC-0197-evidence-domain-context-map-and-ownership-inventory.md
  - docs/analysis/evidence/domain-context-map.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - docs/evals/evidence-lifecycle.md
  - docs/evals/evidence-store.md
  - docs/evals/evidence-context.md
  - scripts/lib/evidence-contract.mjs
  - scripts/lib/evidence-contract.test.mjs
  - scripts/lib/evidence-adapter.mjs
  - scripts/lib/evidence-store-io.mjs
  - scripts/lib/review-gate.mjs
  - scripts/lib/review-collector.mjs
  - scripts/lib/implementation-receipt.mjs
  - src/capabilities/evidence/context.ts
  - src/capabilities/evidence/store.ts
  - docs/analysis/architecture/typescript-migration-rules.md
depends_on:
  - SPEC-0197-evidence-domain-context-map-and-ownership-inventory
blocks: []
files:
  - src/capabilities/evidence/contract.ts
  - src/capabilities/evidence/eligibility.ts
  - scripts/lib/evidence-contract.mjs
  - scripts/lib/evidence-contract-typed.test.mjs
  - docs/evals/evidence-contract-extraction.md
  - docs/specs/active/SPEC-0200-evidence-contract-freeze-and-pure-typed-contract-extraction.md
tests:
  - node --test scripts/lib/evidence-contract.test.mjs
  - node --test scripts/lib/evidence-contract-typed.test.mjs
  - node --test scripts/lib/evidence-adapter.test.mjs
  - node --test scripts/lib/evidence-store-io.test.mjs
  - node --test scripts/lib/review-gate.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0200-evidence-contract-freeze-and-pure-typed-contract-extraction.md --base HEAD~1
---

# SPEC-0200: Evidence contract freeze and pure typed evidence contract extraction

> **V2.29.0 bounded slice.** Deliver #121 slice B: freeze existing evidence artifacts/canonical digests/error codes/direct-vs-stored packet equivalence/ADR-0009 authority/fixture oracles, then extract the pure strict-TypeScript evidence contract from `scripts/lib/evidence-contract.mjs` into `src/capabilities/evidence/{contract,eligibility}.ts` with a compatibility wrapper. No canonical, schema, JCS, authority or behavioral change.

## Purpose

The evidence contract is the shared vocabulary used by evidence adapters, store IO, review gates, collectors and implementation receipts, but its 547-line `.mjs` module is not typed and mixes structural/semantic/context-policy concerns. As the first #121 typed vertical slice, this spec freezes the existing observable contract and oracle equivalence before extracting a pure strict-TS implementation behind the same wrapper, preserving v1 schema, canonical JSON/JCS behavior, error codes and ADR-0009 authority boundaries; neutral helpers are shared only where at least two real consumers use them.

## User Outcome

Evidence contract users import the same compatibility module and receive identical validation/gate/regrade/provenance/structural results for v1 artifacts; the pure implementation is strict typed under `src/capabilities/evidence/{contract,eligibility}.ts`, separated into structural versus semantic/context-policy functions with no effects/import cycles, and model-free tests document exact freeze/digest/direct-stored equivalence, error codes, negative cases and limits.

## Scope

- The implementation MUST freeze and document existing evidence contract behavior/artifacts/canonical digests/error codes/v1 schema/direct-vs-stored packet equivalence/ADR-0009 authority and fixture oracles in `docs/evals/evidence-contract-extraction.md` with exact commands/results/hashes/limits before or alongside extraction.
- The implementation MUST extract the pure contract/structural/validation/canonical serialization logic into `src/capabilities/evidence/contract.ts` and semantic gate/eligibility/regrade/provenance logic into `src/capabilities/evidence/eligibility.ts` as strict Node 24 erasable TypeScript with explicit structural-versus-semantic/context-policy separation, no filesystem/process/clock/randomness/network/dependency imports, and no silent canonical/JCS/stringify behavior change.
- The implementation MUST keep `scripts/lib/evidence-contract.mjs` as a compatibility re-export that preserves every existing export name, runtime value, error/return shape and TypeScript-checked usage across current consumers (evidence adapter/store IO/review gate/collector/implementation receipt/context/spec tooling).
- The implementation MUST add `scripts/lib/evidence-contract-typed.test.mjs` with model-free temp/isolated fixtures proving v1 structural/semantic parity, canonical/JCS digest stability, direct-vs-stored packet equivalence, explicit unknown/fail/not_applicable behavior, error codes/refusals, negative stale/forged/removed/unsupported/tampered cases, export parity and no effect imports/cycles; existing `evidence-contract.test.mjs` and downstream wrapper tests must remain unmodified and green.
- The implementation MUST create `docs/evals/evidence-contract-extraction.md` recording exact model-free commands/results/counts, frozen hashes/oracles, module responsibility/import map, parity/direct-vs-stored/negative outcomes, compatibility wrapper evidence and honest observed-versus-unverified limits.
- The implementation MUST NOT add a schema/version/field/canonical-JCS behavior change, trust/authority uplift, new policy/engine/validator dependency, edit existing test expectations to weaken them, change runtime/package/lock/CI, edit historical evidence/specs/ADRs/`docs/README.md`, or change files outside the six declared files.
- The implementation SHOULD keep helpers neutral and shared only where >=2 real consumers exist, record any remaining semantic/context-policy seam for slice C, and leave context/query rendering separate from this contract layer.

## Non-Goals

- Out of scope: code/runtime changes beyond the declared files, new policy or authority layers, unapproved dependencies or package scripts/CI/bundler, schema/storage/format/authority/CLI behavior changes, D4/D6/D7/D8/D9/D10/D11 publication unless explicitly declared, historical evidence/spec/ADR/run rewrites, `docs/README.md` edits, global/real-project mutation, paid/model/network runtime draws or tags.
- Deferred items named in the slice scope remain queued for later approved specs and carry no approval in this spec.

## Acceptance Criteria

1. Existing evidence contract wrapper surface/behavior/v1 schema/canonical digests/error/return semantics remain unchanged for current consumers, proven by unmodified existing tests plus new parity/digest/direct-stored/negative tests.
2. Pure strict-TS `contract.ts`/`eligibility.ts` separate structural versus semantic/context-policy concerns with no effects/cycles/dependency and clean tsc/boundaries.
3. Evidence page records exact freeze/oracle hashes/commands/results/counts/limits and module responsibility/import map without overclaiming external or stored-consumer verification.
4. Only the six declared files change; no schema/JCS/authority/policy/dependency/package/CI/history/docs README edit or global/paid draw.
5. All declared gates pass, spec-check holds and the wrapper-compatible pure contract is ready for SPEC-0201/0202 and property tests.

## Open Questions

None.

## Prompt Notes

- **Entities:** Evidence contract users import the same compatibility module and receive identical validation/gate/regrade/provenance/structural results for v1 artifacts; the pure implementation is strict typed under `src/capabilities/evidence/{contract,eligibility}.ts`, separated into structural versus semantic/context-policy functions with no effects/import cycles, and model-free tests document exact freeze/digest/direct-stored equivalence, error codes, negative cases and limits.
- **Approach:** Read the declared source docs and current implementation, implement only this bounded slice, validate with isolated model-free fixtures and the declared gates, record exact evidence/results/limits, update this spec's Results and `status: implemented`, and commit locally without push or tag.
- **Norms:** Evidence over opinion; preserve compatibility, wire/digest/schema/authority/behavior contracts and existing tests; isolate temp fixtures, clean up, no global/real-project mutation, and distinguish observed from unverified claims.
- **Safeguards:** Never edit files outside the 6 declared files, change unapproved behavior/dependencies/policy/authority/CI, weaken tests, fabricate results/coverage/security claims, rewrite historical provenance, mutate global state or push/tag; stop and report a blocker rather than bypassing a hard constraint.
