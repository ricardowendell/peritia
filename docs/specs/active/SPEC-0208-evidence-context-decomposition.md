---
id: SPEC-0208
title: Evidence context projections and analysis decomposition into typed modules
status: ready
priority: high
milestone: V2.30.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-234
profile: refactor
created_at: 2026-12-20
updated_at: 2026-12-20
source_docs:
  - backlog/tasks/task-234 - evidence-decompose-context-projections-into-typed-modules.md
  - 'https://github.com/ricardowendell/peritia/issues/121'
  - 'https://github.com/ricardowendell/peritia/issues/112'
  - docs/analysis/architecture/engineering-assessment.md
  - docs/analysis/architecture/typescript-migration-rules.md
  - docs/analysis/evidence/discovery-and-handover.md
  - docs/architecture.md
  - docs/diagrams/README.md
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/decisions/ADR-0010-project-local-evidence-store.md
  - src/capabilities/evidence/context.ts
  - scripts/lib/evidence-context.mjs
  - scripts/lib/evidence-context.test.mjs
  - scripts/lib/evidence-adapter-domains.test.mjs
  - scripts/lib/typescript-migration-rules.test.mjs
  - scripts/lib/test-integrity.test.mjs
  - scripts/lib/review-gate.mjs
  - docs/specs/active/SPEC-0207-test-integrity-and-typed-test-discovery.md
depends_on:
  - SPEC-0207-test-integrity-and-typed-test-discovery
blocks:
  - SPEC-0209-evidence-cli-family-commander-migration-and-retirement-criteria
files:
  - src/capabilities/evidence/context.ts
  - src/capabilities/evidence/context/contract.ts
  - src/capabilities/evidence/context/primitives.ts
  - src/capabilities/evidence/context/normalize.ts
  - src/capabilities/evidence/context/assess.ts
  - src/capabilities/evidence/context/analyze.ts
  - src/capabilities/evidence/context/projections.ts
  - src/capabilities/evidence/context/handover.ts
  - src/capabilities/evidence/context/render.ts
  - src/capabilities/evidence/context-decomposition.test.ts
  - scripts/lib/evidence-context.test.mjs
  - scripts/lib/evidence-adapter-domains.test.mjs
  - scripts/lib/typescript-migration-rules.test.mjs
  - scripts/lib/test-integrity.test.mjs
  - docs/analysis/architecture/typescript-migration-rules.md
  - docs/architecture.md
  - docs/diagrams/README.md
  - docs/evals/evidence-context-decomposition.md
  - docs/specs/active/SPEC-0208-evidence-context-decomposition.md
tests:
  - node --test scripts/lib/evidence-context.test.mjs
  - node --test scripts/lib/evidence-adapter-domains.test.mjs
  - node --test scripts/lib/typescript-migration-rules.test.mjs
  - node --test scripts/lib/test-integrity.test.mjs
  - node --test scripts/lib/evidence-vertical-journey.test.mjs
  - node --test "src/**/*.test.ts"
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0208-evidence-context-decomposition.md --base HEAD~1
---

# SPEC-0208: Evidence context projections and analysis decomposition into typed modules

> **V2.30.0 bounded slice.** Decompose `src/capabilities/evidence/context.ts`
> (3,528 lines) into coherent strict Node 24 erasable pure TypeScript modules
> under `src/capabilities/evidence/context/` re-exported by a compatibility
> barrel, preserving all existing exports, behavior, deterministic ordering,
> digests, budgets, rendering and exit semantics. `store.ts` remains a separate
> later slice; no behavior/schema/CLI/authority/dependency/policy change and no
> `docs/README.md` edit.

## Purpose

DR-7 in the engineering assessment and the V2.30.0 plan target the largest
maintained evidence modules for bounded decomposition after V2.29.0 stabilized
the evidence contract, assurance predicates and adapters. `context.ts` combines
deterministic primitives, untrusted-text handling, caller-input normalization,
receipt/exception/predicate/binding/obligation analysis, output shaping,
projection queries, bounded handover context and Markdown/JSON rendering in one
file. This slice splits that responsibility along existing section seams while
keeping the public module path and export surface unchanged, and records a
reasoned comparison of `evaluateReceipt()` with review-gate eligibility instead
of silently merging assurance policy.

## User Outcome

Maintainers and reviewers get the same `context.ts` exports and behavior with a
clear module ownership map, smaller reviewable pure modules, typed decomposition
tests and an explicit equivalence/ownership record for `evaluateReceipt()` versus
review-gate eligibility. Every existing query/context/rendering consumer and
test keeps working without output, exit, budget, ordering or authority changes.

## Scope

- The implementation MUST decompose `src/capabilities/evidence/context.ts` into the declared pure strict-TypeScript modules under `src/capabilities/evidence/context/` (`contract`, `primitives`, `normalize`, `assess`, `analyze`, `projections`, `handover`, `render`) with `context.ts` as a compatibility barrel re-exporting the complete previous export surface.
- The implementation MUST preserve every existing export (values and types), exported constant, normalization rule, diagnostic code/ordering, obligation/predicate/exception/binding derivation, bounded context budget/redaction behavior, Markdown/JSON rendering and exit-code mapping exactly.
- The implementation MUST keep the decomposed modules effect-free and dependency-free apart from relative imports between these context modules (capability-purity allows only capability/kernel relative imports and `node:crypto`; no filesystem, process, clock, randomness, network, model, adapter or eval-lab access).
- The implementation MUST add `src/capabilities/evidence/context-decomposition.test.ts` with typed model-free tests covering barrel export/type parity against the previous surface, direct module behavior/determinism, rendering/budget/diagnostic equivalence, purity/import-direction checks and non-vacuous assertions.
- The implementation MUST update the source-purity assertions in `scripts/lib/evidence-context.test.mjs` and `scripts/lib/evidence-adapter-domains.test.mjs` to follow the barrel and its context modules with the same forbidden-effect/import intent, without weakening or deleting their behavioral assertions.
- The implementation MUST analyze `evaluateReceipt()` (context receipt evaluation) against review-gate eligibility semantics and record equivalence/divergence findings; consolidation MUST be attempted only if behavior is proven identical, otherwise preserve current behavior and record the ownership decision.
- The implementation MUST sync `docs/architecture.md` (D3/D8 collapsed nodes, measured counts, accessible text), the D3/D8 rows in `docs/diagrams/README.md` and the typed-module inventory in `docs/analysis/architecture/typescript-migration-rules.md` with the actual layout and measured `npm run --silent boundaries` output from the worktree.
- The implementation MUST create `docs/evals/evidence-context-decomposition.md` with exact model-free commands/results, before/after file lines/module/export/dependency counts, equivalence and purity evidence, #116-style deterministic timing samples where recorded and honest limits.
- The implementation MUST NOT change query output, exit codes, CLI/bin behavior, schema, storage format, authority, dependencies, package.json, lockfile, CI workflow, policy, skills or historical evidence/specs/ADRs.
- The implementation MUST NOT edit `docs/README.md`, touch `src/capabilities/evidence/store.ts` or any file outside the declared list, or leave temporary fixtures behind.
- The implementation SHOULD keep each extracted module cohesive (single reason to change), document its responsibility/consumers at the top of the file, and avoid shared mutable state or cyclic imports between the context modules.
- The implementation MUST update `scripts/lib/typescript-migration-rules.test.mjs` and `scripts/lib/test-integrity.test.mjs` only to make the SPEC-0207 typed-test discovery assertions additive while keeping them non-vacuous (the expected typed test set includes `src/capabilities/evidence/context-decomposition.test.ts` and `src/kernel/contracts/markdown.test.ts`; the real typed glob still executes markdown.test.ts's six tests and reports the additive totals, with fail 0), instead of pinning exactly one typed file/six tests.

## Non-Goals

- Out of scope: decomposing `store.ts` or other evidence/assurance modules, changing the evidence contract or review-gate semantics, adding behavior or new query features, new runtime/dev dependencies, new boundary rules/policy/CI/scripts, rewriting historical evidence or `docs/README.md`, global mutation, paid/model draws, tags or pushes.
- The later CLI migration (SPEC-0209) and preview release (SPEC-0211) stay out of scope.

## Acceptance Criteria

1. `context.ts` is a compatibility barrel over the eight declared context modules with the complete existing export surface and identical behavior across existing context/evidence/adapter/journey tests and new typed decomposition tests.
2. The decomposed modules are strict Node 24 erasable TypeScript, pure/effect-free with allowed relative imports only, and pass `tsc --noEmit` plus the boundary gate.
3. Existing source-purity assertions are updated to follow the barrel/modules without weakening behavioral checks; the two SPEC-0207 typed-discovery guardrail tests are made additively tolerant while remaining non-vacuous; new typed tests are discovered and pass.
4. `evaluateReceipt()` versus review-gate eligibility analysis and ownership/consolidation decision are recorded honestly; no unproven consolidation occurs.
5. D3/D8/registry/accessible text and migration-rules inventory match the measured layout/counts, and `docs/evals/evidence-context-decomposition.md` records exact commands/results/limits.
6. Only the declared files change; no behavior/schema/CLI/authority/dependency/package/CI/policy/history/docs README edit; all declared gates pass and spec-check holds.

## Open Questions

None.

## Prompt Notes

- **Entities:** A compatibility-preserving decomposition of the evidence context module into eight cohesive pure strict-TypeScript modules with typed decomposition and purity tests, an explicit receipt-versus-review-gate equivalence record, synced architecture/registry/inventory docs and exact evidence.
- **Approach:** Read the declared sources and current `context.ts`, move code along its existing section seams without semantic edits, keep the barrel export-compatible, verify with model-free differential/behavior tests and the declared gates, record exact evidence/results/limits, update spec Results/status and commit locally without push or tag.
- **Norms:** Evidence over opinion; preserve compatibility, deterministic output, authority and existing tests; no behavior or boundary weakening; distinguish measured equivalence from unverified claims.
- **Safeguards:** Never edit files outside the declared list, change behavior/dependencies/policy/schema/CLI/CI, weaken tests, consolidate without proven equivalence, rewrite historical provenance, mutate global state or push/tag; stop and report a blocker rather than bypassing a hard constraint.
