---
spec: SPEC-0208
spec_sha: 2cf6cfa9dc501eb0798b0b873ed097d410fd8f8d515a8b1d693cb8dca0124391
contract_sha: 0cc5595ef4001043609547ddf4afa9b7d5b73c463e8c3d10f77b10aba112ff30
---

# Implementation Prompt: SPEC-0208 Evidence context projections and analysis decomposition into typed modules

## Source Spec

- docs/specs/active/SPEC-0208-evidence-context-decomposition.md

## Requirements

- [required] [OB-1] The implementation MUST decompose `src/capabilities/evidence/context.ts` into the declared pure strict-TypeScript modules under `src/capabilities/evidence/context/` (`contract`, `primitives`, `normalize`, `assess`, `analyze`, `projections`, `handover`, `render`) with `context.ts` as a compatibility barrel re-exporting the complete previous export surface. (source: SPEC-0208 OB-1).
- [required] [OB-2] The implementation MUST preserve every existing export (values and types), exported constant, normalization rule, diagnostic code/ordering, obligation/predicate/exception/binding derivation, bounded context budget/redaction behavior, Markdown/JSON rendering and exit-code mapping exactly. (source: SPEC-0208 OB-2).
- [required] [OB-3] The implementation MUST keep the decomposed modules effect-free and dependency-free apart from relative imports between these context modules (capability-purity allows only capability/kernel relative imports and `node:crypto`; no filesystem, process, clock, randomness, network, model, adapter or eval-lab access). (source: SPEC-0208 OB-3).
- [required] [OB-4] The implementation MUST add `src/capabilities/evidence/context-decomposition.test.ts` with typed model-free tests covering barrel export/type parity against the previous surface, direct module behavior/determinism, rendering/budget/diagnostic equivalence, purity/import-direction checks and non-vacuous assertions. (source: SPEC-0208 OB-4).
- [required] [OB-5] The implementation MUST update the source-purity assertions in `scripts/lib/evidence-context.test.mjs` and `scripts/lib/evidence-adapter-domains.test.mjs` to follow the barrel and its context modules with the same forbidden-effect/import intent, without weakening or deleting their behavioral assertions. (source: SPEC-0208 OB-5).
- [required] [OB-6] The implementation MUST analyze `evaluateReceipt()` (context receipt evaluation) against review-gate eligibility semantics and record equivalence/divergence findings (source: SPEC-0208 OB-6).
- [required] [OB-7] Consolidation MUST be attempted only when behavior is proven identical; otherwise the current behavior stays and the ownership decision is recorded. (source: SPEC-0208 OB-7).
- [required] [OB-8] The implementation MUST sync `docs/architecture.md` (D3/D8 collapsed nodes, measured counts, accessible text), the D3/D8 rows in `docs/diagrams/README.md` and the typed-module inventory in `docs/analysis/architecture/typescript-migration-rules.md` with the actual layout and measured `npm run --silent boundaries` output from the worktree. (source: SPEC-0208 OB-8).
- [required] [OB-9] The implementation MUST create `docs/evals/evidence-context-decomposition.md` with exact model-free commands/results, before/after file lines/module/export/dependency counts, equivalence and purity evidence, #116-style deterministic timing samples where recorded and honest limits. (source: SPEC-0208 OB-9).
- [required] [OB-10] The implementation MUST NOT change query output, exit codes, CLI/bin behavior, schema, storage format, authority, dependencies, package.json, lockfile, CI workflow, policy, skills or historical evidence/specs/ADRs. (source: SPEC-0208 OB-10).
- [required] [OB-11] The implementation MUST NOT edit `docs/README.md`, touch `src/capabilities/evidence/store.ts` or any file outside the declared list, or leave temporary fixtures behind. (source: SPEC-0208 OB-11).
- [suggested] [OB-12] The implementation SHOULD keep each extracted module cohesive (single reason to change), document its responsibility/consumers at the top of the file, and avoid shared mutable state or cyclic imports between the context modules. (source: SPEC-0208 OB-12).
- [required] [OB-13] The implementation MUST update `scripts/lib/typescript-migration-rules.test.mjs` and `scripts/lib/test-integrity.test.mjs` only to make the SPEC-0207 typed-test discovery assertions additive while keeping them non-vacuous (the expected typed test set includes `src/capabilities/evidence/context-decomposition.test.ts` and `src/kernel/contracts/markdown.test.ts`; the real typed glob still executes markdown.test.ts's six tests and reports the additive totals, with fail 0), instead of pinning exactly one typed file/six tests. (source: SPEC-0208 OB-13).

## Entities

- [required] A compatibility-preserving decomposition of the evidence context module into eight cohesive pure strict-TypeScript modules with typed decomposition and purity tests, an explicit receipt-versus-review-gate equivalence record, synced architecture/registry/inventory docs and exact evidence. (source: SPEC-0208 Prompt Notes Entities).
- [required] Files and evidence scope: `src/capabilities/evidence/context.ts`, `src/capabilities/evidence/context/contract.ts`, `src/capabilities/evidence/context/primitives.ts`, `src/capabilities/evidence/context/normalize.ts`, `src/capabilities/evidence/context/assess.ts`, `src/capabilities/evidence/context/analyze.ts`, `src/capabilities/evidence/context/projections.ts`, `src/capabilities/evidence/context/handover.ts`, `src/capabilities/evidence/context/render.ts`, `src/capabilities/evidence/context-decomposition.test.ts`, `scripts/lib/evidence-context.test.mjs`, `scripts/lib/evidence-adapter-domains.test.mjs`, `scripts/lib/typescript-migration-rules.test.mjs`, `scripts/lib/test-integrity.test.mjs`, `docs/analysis/architecture/typescript-migration-rules.md`, `docs/architecture.md`, `docs/diagrams/README.md`, `docs/evals/evidence-context-decomposition.md`, `docs/specs/active/SPEC-0208-evidence-context-decomposition.md` (source: SPEC-0208 Prompt Notes Entities).

## Approach

- [required] Read the declared sources and current `context.ts`, move code along its existing section seams without semantic edits, keep the barrel export-compatible, verify with model-free differential/behavior tests and the declared gates, record exact evidence/results/limits, update spec Results/status and commit locally without push or tag. (source: SPEC-0208 Prompt Notes Approach).
- [required] Read declared sources and current implementation, implement only this bounded slice, preserve compatibility/authority/format contracts, use isolated model-free fixtures and cleanup, record exact evidence/results/limits, run all declared gates/spec-check, commit locally without push or tag (source: SPEC-0208 Prompt Notes Approach).

## Structure

- [write] `src/capabilities/evidence/context.ts` (source: SPEC-0208 files)
- [write] `src/capabilities/evidence/context/contract.ts` (source: SPEC-0208 files)
- [write] `src/capabilities/evidence/context/primitives.ts` (source: SPEC-0208 files)
- [write] `src/capabilities/evidence/context/normalize.ts` (source: SPEC-0208 files)
- [write] `src/capabilities/evidence/context/assess.ts` (source: SPEC-0208 files)
- [write] `src/capabilities/evidence/context/analyze.ts` (source: SPEC-0208 files)
- [write] `src/capabilities/evidence/context/projections.ts` (source: SPEC-0208 files)
- [write] `src/capabilities/evidence/context/handover.ts` (source: SPEC-0208 files)
- [write] `src/capabilities/evidence/context/render.ts` (source: SPEC-0208 files)
- [write] `src/capabilities/evidence/context-decomposition.test.ts` (source: SPEC-0208 files)
- [write] `scripts/lib/evidence-context.test.mjs` (source: SPEC-0208 files)
- [write] `scripts/lib/evidence-adapter-domains.test.mjs` (source: SPEC-0208 files)
- [write] `scripts/lib/typescript-migration-rules.test.mjs` (source: SPEC-0208 files)
- [write] `scripts/lib/test-integrity.test.mjs` (source: SPEC-0208 files)
- [write] `docs/analysis/architecture/typescript-migration-rules.md` (source: SPEC-0208 files)
- [write] `docs/architecture.md` (source: SPEC-0208 files)
- [write] `docs/diagrams/README.md` (source: SPEC-0208 files)
- [write] `docs/evals/evidence-context-decomposition.md` (source: SPEC-0208 files)
- [write] `docs/specs/active/SPEC-0208-evidence-context-decomposition.md` (source: SPEC-0208 files)
- [read] `backlog/tasks/task-234 - evidence-decompose-context-projections-into-typed-modules.md` (source: SPEC-0208 source docs)
- [read] `docs/analysis/architecture/engineering-assessment.md` (source: SPEC-0208 source docs)
- [read] `docs/analysis/architecture/typescript-migration-rules.md` (source: SPEC-0208 source docs)
- [read] `docs/analysis/evidence/discovery-and-handover.md` (source: SPEC-0208 source docs)
- [read] `docs/architecture.md` (source: SPEC-0208 source docs)
- [read] `docs/diagrams/README.md` (source: SPEC-0208 source docs)
- [read] `docs/decisions/ADR-0007-modular-node-typescript-core.md` (source: SPEC-0208 source docs)
- [read] `docs/decisions/ADR-0008-narrow-pure-kernel.md` (source: SPEC-0208 source docs)
- [read] `docs/decisions/ADR-0010-project-local-evidence-store.md` (source: SPEC-0208 source docs)
- [read] `src/capabilities/evidence/context.ts` (source: SPEC-0208 source docs)
- [read] `scripts/lib/evidence-context.mjs` (source: SPEC-0208 source docs)
- [read] `scripts/lib/evidence-context.test.mjs` (source: SPEC-0208 source docs)
- [read] `scripts/lib/evidence-adapter-domains.test.mjs` (source: SPEC-0208 source docs)
- [read] `scripts/lib/typescript-migration-rules.test.mjs` (source: SPEC-0208 source docs)
- [read] `scripts/lib/test-integrity.test.mjs` (source: SPEC-0208 source docs)
- [read] `scripts/lib/review-gate.mjs` (source: SPEC-0208 source docs)
- [read] `docs/specs/active/SPEC-0207-test-integrity-and-typed-test-discovery.md` (source: SPEC-0208 source docs)

## Operations

- [required] Step 1: read the declared specs/ADRs/source and inspect actual current behavior, boundaries and tests before editing (source: SPEC-0208 Scope).
- [required] Step 2: implement the bounded slice in the declared files with isolated temp fixtures/cleanup and no unrelated edits (source: SPEC-0208 Scope).
- [required] Step 3: verify every acceptance criterion and edge/negative case, write the evidence page with exact commands/results/limits and update this spec's Results/status (source: SPEC-0208 Scope).
- [required] Step 4: run all declared tests/gates, confirm exactly the declared files changed and worktree clean, and commit locally with a Conventional Commit without push/tag (source: SPEC-0208 Scope).

## Norms

- [required] Evidence over opinion; preserve compatibility, deterministic output, authority and existing tests; no behavior or boundary weakening; distinguish measured equivalence from unverified claims. (source: SPEC-0208 Prompt Notes Norms).

## Safeguards

- [required] Never edit files outside the declared list, change behavior/dependencies/policy/schema/CLI/CI, weaken tests, consolidate without proven equivalence, rewrite historical provenance, mutate global state or push/tag; stop and report a blocker rather than bypassing a hard constraint. (source: SPEC-0208 Prompt Notes Safeguards).

## Verification

- [required] Verify AC-1: `context.ts` is a compatibility barrel over the eight declared context modules with the complete existing export surface and identical behavior across existing context/evidence/adapter/journey tests and new typed decomposition tests. (source: SPEC-0208 AC-1).
- [required] Verify AC-2: The decomposed modules are strict Node 24 erasable TypeScript, pure/effect-free with allowed relative imports only, and pass `tsc --noEmit` plus the boundary gate. (source: SPEC-0208 AC-2).
- [required] Verify AC-3: Existing source-purity assertions are updated to follow the barrel/modules without weakening behavioral checks; the two SPEC-0207 typed-discovery guardrail tests are made additively tolerant while remaining non-vacuous; new typed tests are discovered and pass. (source: SPEC-0208 AC-3).
- [required] Verify AC-4: `evaluateReceipt()` versus review-gate eligibility analysis and ownership/consolidation decision are recorded honestly; no unproven consolidation occurs. (source: SPEC-0208 AC-4).
- [required] Verify AC-5: D3/D8/registry/accessible text and migration-rules inventory match the measured layout/counts, and `docs/evals/evidence-context-decomposition.md` records exact commands/results/limits. (source: SPEC-0208 AC-5).
- [required] Verify AC-6: Only the declared files change; no behavior/schema/CLI/authority/dependency/package/CI/policy/history/docs README edit; all declared gates pass and spec-check holds. (source: SPEC-0208 AC-6).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
