# ADR-0004: Bootstrap observation and plan-only boundary

- **Status:** Accepted
- **Date:** 2026-12-16

## Context

`skills/bootstrap-project-harness/scripts/harness-state.mjs` already provides
deterministic slot detection and `stateOf`, but its legacy text output and exit
codes include a smoke check (`just smoke` or syntax checks) and are consumed by
existing eval cases and skill instructions. The M2 bootstrap slice needs a
read-only capability inventory that never executes repository scripts, and a
minimal activity-aware plan that produces no writes. Changing legacy semantics
or mixing plan generation with apply authority would break existing consumers
and bypass the approval/preimage seam needed for provisioning.

## Decision

- Keep the legacy `harness-state.mjs` default mode, `stateOf`, text output, exit
  codes and smoke behavior unchanged.
- Add a pure observation entry point (`observe(root)` / `--json`) producing a
  versioned, deterministic `RepositoryObservation` with explicit observed,
  configured, unknown, unsupported and conflict facts and evidence sources. It
  never executes repository scripts, installs, writes or opens the network.
  Configured or observed facts are not verification or enforcement.
- Put the B2 planner in a separate pure module (`bootstrap-plan.mjs`) consuming
  the observation and returning a versioned `BootstrapChangePlan` with
  `preserve`, `add`, `merge`, `defer` and `verify` operations plus a small
  renderer. It has no apply/write path and may not replace existing providers
  or binding policy.
- Use plain JavaScript/ESM and ordinary structural validators inside the skill
  scripts; do not add a policy DSL, schema library or runtime dependency.
- Leave bounded apply, preimage/authority checks and idempotency to the later B5
  provisioning slice.

## Alternatives considered

- **Make `stateOf` pure and drop smoke:** rejected — would silently change
  legacy `complete`/`partial` and exit-code semantics for existing consumers.
- **Build a generic policy/requirement engine or JSON Schema framework:** rejected
  — M2 needs two small activities and a deterministic plan, not a new platform.
- **Have the B2 planner apply its own plan:** rejected — no approval/preimage
  boundary exists yet; plan-only must be provably write-free.

## Consequences

Legacy bootstrap consumers keep working; B0/B1/B2 are deterministic and
model-free with zero paid draws. Observation, planning and provisioning stay
distinct so B4/B5 can add readiness and authorized apply later. Glossary terms
and future specs must use the same distinctions.
