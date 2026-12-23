# ADR-0007: Modular Node/TypeScript core with incremental strict TypeScript

- **Status:** superseded by ADR-0016
- **Date:** 2026-12-17
- **Authority:** human — user confirmed the H1 plan (SPEC-0152/SPEC-0153/SPEC-0154) on 2026-12-17
- **Source:** docs/specs/active/SPEC-0152-architecture-core-baseline.md, issue #90, docs/evals/architecture-core.md

## Context

Peritia is one private Node 24 ESM package (`agent-skills`, `1.0.0` per
`ADR-0001`) containing portable skills, deterministic helpers, contracts,
review/decision projections, a local CLI and an evaluation lab. The
`SPEC-0152` baseline records 96 non-test modules, 34 non-test top-level
scripts, a 554-line static CLI adapter, zero dependency cycles and zero npm
dependencies, plus coupling exceptions: eight domain-to-eval-lab import edges
(`speccheck.mjs`, `cache.mjs`, `runcheck.mjs`, `verdict.mjs`) and
`implementation-receipt.mjs` importing a skill-local bootstrap helper (full
list in the baseline).

The repository needs a recorded direction for future shared code before more
extraction (deferred CLI authority/apply, fitness checks, data/domain
capabilities) increases coupling. The bounded language spike (`SPEC-0125`)
retained `.mjs` as the default for the readiness-evaluator boundary and did not
adopt a new runtime; the critical product/architecture review (2026-12-17)
recommended keeping Node, adopting strict incremental TypeScript for the core
and organizing by capability rather than by file type. Neither Rums nor a
monorepo is justified by current evidence.

## Decision

- **Keep Node 24 ESM as the runtime and single package.** No second runtime, no
  npm workspace/monorepo, no bundler as a default, and no published package or
  registry release in this horizon. Preserve the `SPEC-0125` decision for the
  retained `.mjs` evaluator/evidence boundary and the Node 24 `node:test`
  harness.
- **Adopt strict TypeScript incrementally for new shared domain logic only.**
  New shared capability/domain modules may be authored as Node 24 native
  erasable TypeScript with strict compiler checking (`tsc --noEmit` over
  `tsconfig.json` with NodeNext/ESM and strict flags). TypeScript is a
  development-time typecheck boundary, not a build step: no emit/bundler, no
  conversion of existing `.mjs` files in bulk, and no second evidence engine.
- **Keep legacy entry points as thin wrappers during migration.** When a pure
  `.mjs` helper is migrated, its original path remains a thin re-export wrapper
  so existing callers keep working; behavior, exports, outputs and exits stay
  identical and are compared old/new before merge.
- **Organize by capability/domain, not by file type.** The target direction is
  `src/capabilities/<capability>/` for migrated shared domain logic,
  `src/adapters/` only for shared effect adapters with real reuse and
  `src/cli/` only if static dispatch outgrows the wrapper. Do not create a
  generic kernel/plugin system/schema/policy DSL; shared primitives require
  actual consumers and may be extracted when the migration needs them. This is
  a direction for bounded slices, not a big-bang move of `scripts/`.
- **Keep the evaluation lab out of runtime dependencies.** Migrated domain
  modules must not import `scripts/lib/evals/*`; extract neutral primitives
  (for example frontmatter/spec parsing) when a real migration touches the
  existing `speccheck.mjs` importers. Skill-local helpers remain self-contained
  for portable skill distribution; remove the reverse import
  `implementation-receipt.mjs` -> `skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs`
  when the affected module is migrated.
- **Record dependencies and configuration explicitly.** Any new runtime
  dependency needs an ADR and lockfile review. TypeScript and Node type
  declarations may be added as pinned development dependencies with a lockfile
  only for the bounded pilot (`SPEC-0153`); if the pilot fails its checks,
  remove the tooling and keep `.mjs` authoritative.

## Alternatives considered

- **Status quo JavaScript/JSDoc only:** lowest cost and preserves the current
  pure `.mjs` contracts, but leaves shared domain types implicit and gives no
  static contract check for new shared core code. It remains the fallback and
  the right form for the frozen evaluator boundary; rejected as the only
  direction for future core modules because a bounded pilot can test strict
  TypeScript cheaply.
- **Strict incremental TypeScript on Node 24 ESM (chosen):** adds static
  checking for new shared domain logic without changing runtime, packaging or
  existing entry points. Costs: pinned `typescript`/`@types/node` dev tooling,
  a `tsconfig.json`, typecheck time and migration discipline. Node 24 native
  erasable TypeScript keeps the no-build property; the `SPEC-0153` pilot
  measures the real cost and can stop the rollout.
- **Rust replacement:** measured advantage in the `SPEC-0125` spike was
  process startup for a synthetic fixture only; it adds a toolchain,
  distribution/packaging work and parser surface, and would require rewriting
  working `.mjs` boundaries with no measured consumer benefit now. Rejected
  for this horizon; may be re-proposed only with a concrete consumer and
  distribution requirement.

## Consequences

- `docs/architecture.md` becomes the normative rule set for module boundaries,
  purity, thin CLI, dependency direction and portability.
- Existing paths remain authoritative until migrated behind wrappers; the
  first bounded typed pilot is `scripts/lib/tdd-signature.mjs` ->
  `src/capabilities/evidence/tdd-signature.ts` with the legacy wrapper kept.
- New shared domain code can use strict TypeScript once `SPEC-0153` proves
  clean-checkout and installed-skill behavior, typecheck positive/negative,
  and measured cost; no blanket rewrite is authorized.
- The coupling exceptions in the baseline become explicit debt for bounded
  migrations rather than implicit architecture; #91 can later add fitness
  checks from the documented invariants.
- No runtime dependency, package identity change, policy change, paid draw or
  release tag is created by this decision.

## Migration protocol

1. **Characterize before extracting.** Record current behavior, callers,
   exports, outputs/exits and timing; add or preserve tests before moving code.
2. **One bounded slice at a time.** Move pure domain behavior to the target
   capability path, keep the legacy path as a thin wrapper, and make one source
   of truth.
3. **No semantic change in mechanical moves.** A migration commit changes
   location/typing, not behavior; separate behavior changes if needed later.
4. **Compare old and new.** Verify export parity, serialized output/exit parity
   on representative and fixture inputs, existing tests, and all listed gates.
5. **Respect boundaries.** No effect imports in pure modules, no runtime imports
   from the eval lab, no skill-helper reverse imports; keep portable skill
   helpers self-contained.
6. **Stop and roll back on failed evidence.** Restore the `.mjs` implementation
   as authoritative, remove the failed tooling/typed module, keep the recorded
   failure evidence, and do not add a build step or second runtime to hide it.
7. **Stop/rollback criteria:** stop the pilot if Node 24 native TypeScript
   execution fails in a clean checkout or installed-skill context, if strict
   typecheck cannot be scoped to the migrated module and legacy errors cannot
   be contained, if typecheck/test/startup/dependency cost outweighs the benefit
   against the `SPEC-0152` baseline, if a bundler/build step or new runtime
   dependency becomes necessary, or if the migration would require blanket
   `.mjs` conversion. Rollback is a normal revert of the pilot files; legacy
   `.mjs` stays the reference and historical evidence is preserved.

## Portability and distribution boundary

Skills are distributed as self-contained directories (`skills/<id>/` with
`SKILL.md`, optional references and optional scripts) and installed by
symlinks/copies into host roots as documented in
[`docs/integrations/opencode.md`](../integrations/opencode.md). Repository-side
modules (`src/`, `scripts/`, `bin/`) are not implicitly shipped with a skill. A
migrated shared module used by repository workflows stays repo-side; if a
portable skill ever needs the same behavior, it must either keep its own
self-contained helper or add an explicit packaging/adapter decision (no
absolute checkout paths, no assumption of repository root or global install).
Node 24 native erasable TypeScript has no build artifact to distribute, but
`.ts` files are not assumed to be copied into skill directories without a
recorded packaging decision.

## Related records

- [`ADR-0001`](ADR-0001-peritia-identity.md) — package/repository identity.
- [`ADR-0002`](ADR-0002-shared-evidence-kernel.md) — evidence vocabulary.
- [`SPEC-0125`](../specs/active/SPEC-0125-typed-readiness-evaluator-spike.md) —
  retained `.mjs` evaluator decision.
- [`SPEC-0152`](../specs/active/SPEC-0152-architecture-core-baseline.md)
  — baseline and normative architecture record.
- [`SPEC-0153`](../specs/active/SPEC-0153-typescript-tooling-probe.md) —
  bounded tooling/pilot proving this decision.
