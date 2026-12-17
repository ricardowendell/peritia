# ADR-0008: Narrow pure kernel for shared contract primitives

- **Status:** Accepted
- **Date:** 2026-12-17
- **Authority:** human — user confirmed the narrow-kernel design in the grilled planning session on 2026-12-17 (Q4/Q6–Q9/Q15b/Q17–Q19)
- **Source:** docs/architecture.md, docs/evals/architecture-core.md, docs/decisions/ADR-0007-modular-node-typescript-core.md, docs/glossary.md

## Context

`ADR-0007` kept the single Node 24 ESM package and rejected a generic
kernel/framework while targeting `src/capabilities/`, `src/adapters/` and
`src/cli/`. The `SPEC-0152` baseline then found concrete shared-primitive
pressure: eight domain-to-eval-lab import edges (five through
`evals/speccheck.mjs`), one repo-to-skill reverse import
(`implementation-receipt.mjs` -> `bootstrap-operational.mjs`), duplicated
canonical/digest helpers across many modules, and neutral Markdown/frontmatter
parsing trapped inside the evaluation lab. Product/architecture review and the
subsequent design session found value in a `src/kernel/` layer, but only if it
stays a small, pure dependency root rather than becoming a generic framework or
policy engine. The `SPEC-0153` pilot proved strict Node 24 native TypeScript
behind a legacy wrapper and measured a real import cost; `dependency-cruiser`
was selected as the boundary-gate tool instead of a bespoke AST scanner.

## Decision

- **Adopt `src/kernel/` as a narrow pure shared-primitive layer.** Kernel
  modules are deterministic, capability-neutral and effect-free. Admission
  requires at least two real capability consumers or removal of an existing
  boundary violation, an explicit named public interface, and behavior/parity
  plus purity tests. Do not create empty speculative folders (`diagnostics/`,
  `obligations/` wait for a real shared consumer).
- **Kernel invariants:** no filesystem, process, git, network, clock,
  randomness or model access; allowed deterministic hashing is explicitly
  limited (for example `node:crypto` digests); no policy, authority, gate
  verdict or capability-specific semantics; imports only kernel-internal modules
  and the allowed built-in allowlist; no imports from `src/capabilities/`,
  `src/adapters/`, `src/cli/`, `scripts/lib/evals/`, non-kernel `scripts/`,
  `bin/` or `skills/`.
- **Dependency direction:** CLI/entry points -> capabilities/domain modules ->
  kernel; adapters implement effects used by capabilities/entry points; the
  evaluation lab may depend on kernel, never the reverse; portable skills remain
  self-contained and do not import kernel. Existing `scripts/` paths stay
  authoritative until migrated behind thin legacy wrappers.
- **No generic kernel:** this decision does not allow a generic kernel, plugin
  system, policy DSL, rule engine, dispatcher framework or npm workspace. No
  kernel module may decide authority or replace a capability contract; a
  candidate is admitted only by the rule above and its ownership is recorded in
  a spec/decision.
- **Target layout direction:** `src/kernel/<primitive>/` alongside
  `src/capabilities/<capability>/`, `src/adapters/` only for shared effect
  adapters and `src/cli/` only if static dispatch outgrows the wrapper. This is
  a bounded-migration direction, not a big-bang move of existing files.
- **Language and budget:** new kernel modules are strict Node 24 native
  erasable TypeScript under the existing `tsconfig.json`, with `.mjs` wrappers
  for existing callers where a legacy path must remain. Focused kernel import
  overhead is budgeted at ≤ 50 ms median over the equivalent `.mjs` import in
  the repository measurement probe, with `peritia --version`/`--help` medians
  staying within baseline host noise. If the budget or clean-checkout behavior
  fails, stop and keep/roll back to `.mjs`; no build step or second runtime is
  added.
- **Boundary gate:** encode the architecture invariants as declarative rules
  enforced by a pinned `dependency-cruiser` development dependency (not a
  runtime dependency), not a custom analyzer. Kernel, cycle and skill
  self-containment rules are strict from the start; existing debt edges are
  explicit per-edge exceptions with removal notes and must not become a blanket
  warning downgrade. The gate runs with `npm ci` in `lint`/CI/pre-commit and
  requires a human policy/CI change; `selftest` stays dependency-free.
- **Migration sequence:** first extract the neutral parsing primitives
  (`parseFrontmatter`, `section`, `asListForCorpus`) from the eval-lab
  `speccheck.mjs` into `src/kernel/contracts/` behind a re-export wrapper and
  switch the five domain consumers, removing five boundary edges; move
  `evidence-contract.mjs` as a whole into `src/kernel/evidence/` in a later
  bounded slice preserving `ADR-0002`; unify duplicated canonical/digest
  helpers only after per-module parity fixtures; keep `tdd-signature.ts` under
  `src/capabilities/evidence/`. The existing `implementation-receipt ->
  bootstrap-operational`, `eval-economics -> evals/*` and
  `review-enforcement-e3 -> evals/verdict` debt stays explicit until its own
  migration.

## Alternatives considered

- **No kernel / status quo:** preserves the current layout but leaves the known
  lab/service coupling, duplicated primitives and no shared home for neutral
  parsing/evidence vocabulary; rejected because extracting at least the neutral
  parser and evidence contract removes measurable debt.
- **Broad core library or generic kernel:** treating all shared domain models,
  policy/gate decisions or a generic rule engine as kernel would invite the
  framework creep `ADR-0007` rejected; rejected in favor of the narrow
  admission rule above.
- **Separate package/workspace for kernel:** adds packaging, versioning and
  distribution cost while `ADR-0007` requires one package and portable skills
  must stay self-contained; rejected.
- **Custom AST/import scanner:** duplicates purpose-built static analysis and
  risks a new analysis framework; `dependency-cruiser` is evaluated/adopted as
  the declared rules engine, with a minimal fallback only if the tool proves
  unsuitable. Reusing the bootstrap skill's `checkArchitectureFitness` directly
  would recreate the reverse skill dependency, so it is not imported repo-side.

## Consequences

- `docs/architecture.md` gains the narrow kernel direction, dependency rules and
  invariant baseline; `ADR-0007` remains accepted history and its prohibition on
  a *generic* kernel stays in force.
- `docs/glossary.md` distinguishes **Engineering capability** and **Service
  category** from the bootstrap-scoped **Capability**; **Kernel** is an
  architecture term recorded here and in `docs/architecture.md`, not a domain
  glossary entry.
- The boundary gate makes existing debt visible and blocks new violations while
  allowing bounded removal slices; gate latency, clean-checkout npm install and
  false positives are recorded as evidence with rollback to a minimal check if
  the tool is unsuitable.
- Migration stays incremental behind wrappers; no blanket conversion, runtime
  dependency, policy engine, second evidence engine, paid draw or release tag
  is created by this decision.

## Related records

- [`ADR-0002`](ADR-0002-shared-evidence-kernel.md) — shared evidence vocabulary.
- [`ADR-0007`](ADR-0007-modular-node-typescript-core.md) — Node 24 ESM,
  incremental strict TypeScript and migration protocol (qualified by this
  decision for the narrow kernel only).
- [`docs/architecture.md`](../architecture.md) — normative code architecture.
- [`docs/evals/architecture-core.md`](../evals/architecture-core.md) — baseline
  inventory and coupling exceptions.
