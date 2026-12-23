# ADR-0016: Strict TypeScript as the target for maintained Node runtime

- **Status:** Accepted
- **Date:** 2026-12-23
- **Authority:** human — Ricardo Wendell (human) in the 2026-12-23 grilled planning session
- **Source:** V2.33.0 Phase 1 review and grilled decisions 2026-12-23; docs/analysis/architecture/typescript-target-proposal.md, docs/evals/architecture-governance-refresh.md, docs/decisions/ADR-0007-modular-node-typescript-core.md

## Context

ADR-0007 adopted strict Node 24 native erasable TypeScript incrementally for new shared domain logic only. The V2.22-V2.33 deliveries grew that tree to 54 tracked src/**/*.ts files while 117 legacy production .mjs modules remain across scripts, libraries and the evaluation lab. SPEC-0227 recorded the current inventory, wrapper lifecycle, rollout/rollback and exceptions. The human confirmed that migrating to TypeScript is an accepted goal either way, not a conditional option decided by a pilot, while keeping the existing no-build, no-bundler, one-package and incremental-migration constraints.

## Decision

Adopt strict Node 24 native erasable TypeScript as the target language for maintained Node runtime code. Evolve ADR-0007's target scope rather than performing a flag-day conversion: migrate one bounded coherent slice at a time behind compatibility wrappers, preserve exports/behavior/output/exit/digest/authority and existing characterization fixtures, and retire a wrapper only after all retirement conditions pass. Keep ADR-0007's Node 24 ESM single-package runtime, no emit/build/bundler, no new runtime dependency (except separately approved ADRs), narrow pure kernel, dependency direction, migration protocol, stop/rollback rules and portability boundary in force. The target covers maintained src/**/*.ts, bin/peritia.mjs, top-level scripts/*.mjs and scripts/lib/*.mjs; scripts/lib/evals/*.mjs remains deferred until an explicit human harness decision, and skill-local scripts, frozen fixtures/corpora, templates, historical docs and the analysis spike remain explicit exceptions. The measured pilot is a cost/safety baseline and the first bounded slice, not a go/no-go veto on the migration goal; no bulk .mjs conversion, generated-code step or broad tsconfig expansion starts without its own approved spec.

## Alternatives considered

- **Keep ADR-0007's incremental-only rule for new shared domain logic:** Rejected because the human confirmed migration to TypeScript is an accepted goal and legacy .mjs still dominates maintained runtime surfaces.
- **Make migration conditional on a pilot veto:** Rejected because migration is a goal either way; the pilot remains measured as a baseline and first slice, not a go/no-go decision.
- **Bulk conversion or build/bundler migration:** Rejected to preserve Node 24 native execution, one package, no build step and bounded reviewable slices.

## Consequences

Accepts the wider cost of incremental migration slices, wrapper duality and eventually typechecking more maintained runtime code in exchange for making strict TypeScript the coherent target instead of an open-ended incremental option. No production file is migrated, no ADR-0007 body is rewritten, and existing wrappers, historical evidence and frozen lab surfaces remain intact until separately approved specs deliver each slice.
