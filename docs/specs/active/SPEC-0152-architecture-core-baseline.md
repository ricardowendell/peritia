---
id: SPEC-0152
title: Peritia records a reproducible modular-core inventory, architecture decision and migration protocol
status: ready
priority: high
task: TASK-174
milestone: V2.12.0
capabilities:
  - pipeline
  - evals
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-174 - architecture-inventory-the-modular-core-record-the-ADR-and-migration-protocol.md
  - https://github.com/ricardowendell/peritia/issues/90
  - https://github.com/ricardowendell/peritia/issues/83
  - docs/decisions/ADR-0001-peritia-identity.md
  - docs/decisions/ADR-0002-shared-evidence-kernel.md
  - docs/specs/active/SPEC-0125-typed-readiness-evaluator-spike.md
  - docs/roadmap.md
related_decisions:
  - docs/decisions/ADR-0001-peritia-identity.md
  - docs/decisions/ADR-0002-shared-evidence-kernel.md
depends_on: []
blocks:
  - SPEC-0153-typescript-tooling-probe
files:
  - docs/evals/architecture-core.md
  - docs/architecture.md
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/decisions/README.md
  - AGENTS.md
  - docs/specs/active/SPEC-0152-architecture-core-baseline.md
tests:
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0152-architecture-core-baseline.md
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/check-sensor-parity.mjs
  - node scripts/check-evidence.mjs
---

# SPEC-0152: Peritia records a reproducible modular-core inventory, architecture decision and migration protocol

> **#90 ARCH1 baseline slice (H1 product clarity and technical foundations).**
> Ready for the active `V2.12.0` H1 horizon. Docs-only architecture baseline;
> no runtime, dependency, migration, policy or paid-draw change.

## Purpose

Peritia has grown from a skill catalog into a library of capabilities with
deterministic helpers, contracts, review gates, decision/readiness projections,
evaluation tooling and a unified CLI. The behavior and evidence are stronger
than the public product story and the physical code organization: there is no
reproducible ownership/consumer/dependency baseline, no normative architecture
document for new shared logic, and no recorded decision comparing JavaScript/
JSDoc, strict TypeScript and Rust for the next increments. Without these, the
next slices risk accidental coupling, duplicated mechanisms and a CLI that
becomes the de facto business-logic layer.

## Scope

- **F0 — reproducible inventory and baseline (`docs/evals/architecture-core.md`).**
  Inspect the actual tree and record a reproducible map of:
  - top-level `scripts/*.mjs` entry points and `scripts/lib/*.mjs` modules,
    skill-local helpers under `skills/*/scripts/*`, `bin/peritia.mjs`, tests,
    contracts/schemas, installed-skill paths (`docs/integrations/opencode.md`,
    README/install instructions) and consumers (skills, scripts, hooks, CI,
    package scripts, docs, tests).
  - ownership/domain responsibility, public exports, side effects (filesystem,
    process, git, network/model), dependencies/direction, cycles, duplication
    candidates and legacy wrapper surfaces; reconcile with `SPEC-0143`/CLI
    inventory and existing specs/tasks.
  - recorded baseline measurements with exact commands and denominators:
    dependency count, representative outputs/exits, CLI startup latency,
    full model-free test/gate durations and any unavailable measurements
    marked `unknown`. The baseline is observational, not a speedup claim.
- **F1 — normative architecture (`docs/architecture.md`).**
  Record the architecture principles future changes must follow: one Node 24
  ESM package/modular monolith; domain-oriented capabilities/modules only where
  a real consumer and reuse justify them; pure domain functions receive facts
  and policy and effects live at explicit adapters; CLI is a thin adapter with
  no business rules; explicit public module interfaces/exports; dependency
  direction; shared contracts only when actual consumers justify them; no
  generic kernel/framework/plugin system/npm workspace; preserve legacy entry
  points and installed-skill portability. Keep `AGENTS.md` a routing contract
  that points to `docs/architecture.md` rather than repeating its rules.
- **F2 — architecture decision (`docs/decisions/ADR-0007-modular-node-typescript-core.md`
  + index).**
  Record the accepted or explicitly proposed decision context, alternatives
  (JavaScript/JSDoc status quo, strict incremental TypeScript on Node 24 ESM,
  Rust replacement), trade-offs, target domain/capability layout as a direction
  rather than a big-bang move, dependency/adoption rules, migration stop and
  rollback criteria, portability and installed-skill distribution boundary.
  Preserve the Node 24 ESM runtime and the retained `.mjs` evaluator decision
  (`SPEC-0125`); no blanket rewrite, no new runtime dependency and no second
  evidence engine. Use the existing decision process/tooling for the human-
  accepted ADR record and keep the index append-only.
- **F3 — migration protocol and first typed vertical-slice candidate.**
  Document the migration protocol: characterize before extracting; preserve
  old entry points via thin wrappers; no semantics change in mechanical
  refactors; one source of truth; compare legacy/new outputs and exit codes;
  reverse or stop when behavior, portability or cost evidence fails. Identify
  one bounded first typed vertical-slice candidate and the evidence required
  to prove it; do not migrate code, add tooling/dependencies or implement a
  second engine in this slice. Since #86/#87 already shipped in `.mjs`, the
  candidate is a future bounded slice rather than a retroactive rewrite.

## Non-Goals

- Runtime/code migration, file moves, new `src/` implementation, dependency
  installation, package rename/version change or TypeScript/Biome tooling
  configuration (owned by `SPEC-0153` after this baseline).
- Changing `docs/pipeline.md`, gates, CI, hooks, policy, skills, evals,
  historical evidence, package identity or active horizon; paid/model draws,
  benchmark claims or release tag.
- Building a generic kernel, plugin system, npm workspace, monorepo or rule/
  security framework; rewriting the legacy `.mjs` evaluator or evidence engine.

## Acceptance Criteria

1. `docs/evals/architecture-core.md` records a reproducible inventory of the
   actual scripts, skill-local helpers, tests, CLI dispatch, contracts/schemas,
   install paths and consumers with ownership/effects/dependency direction/
   duplication notes, plus baseline dependency count, representative
   outputs/exits, CLI startup and full model-free gate/test durations or
   explicit `unknown` values.
2. `docs/architecture.md` states the modular-monolith, domain/pure-vs-effects,
   thin-CLI, explicit-public-export, dependency-direction, no-generic-kernel/
   plugin/npm-workspace and legacy-portability rules, and `AGENTS.md` routes to
   it without duplicating policy.
3. `ADR-0007` records the alternatives, trade-offs, target direction, migration
   stop/rollback and portability/distribution boundary while preserving Node 24
   ESM and the `.mjs` evaluator decision; `docs/decisions/README.md` indexes it
   append-only through the existing decision process.
4. The migration protocol and one bounded first typed vertical-slice candidate
   are documented with exact-path evidence and no runtime/code migration,
   dependency/tooling change, policy change, paid draw or tag; `spec-check` and
   the listed model-free gates pass.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** produce a reproducible, evidence-backed inventory and
  baseline; **MUST** record the normative architecture and an ADR with explicit
  alternatives/stop/rollback/portability; **MUST NOT** migrate code or add
  runtime/dependency/tooling changes, policy changes, a generic framework or
  paid draws. **SHOULD** measure real gate/startup/dependency baselines and
  identify one bounded typed vertical-slice candidate.
- Entities: scripts/skill helpers/tests/contracts/consumers; baseline
  measurements; pure domain vs effects/adapters; thin CLI; explicit public
  exports; dependency direction; modular monolith; migration protocol; first
  typed vertical-slice candidate; ADR-0007/index.
- Approach: inventory + reproducible baseline first; write normative
  architecture and ADR with the existing decision process; document migration
  protocol/candidate; run model-free gates and record evidence.
- Structure: `docs/evals/architecture-core.md`, `docs/architecture.md`,
  `docs/decisions/ADR-0007-modular-node-typescript-core.md`,
  `docs/decisions/README.md`, `AGENTS.md`, this spec.
- Operations: collect inventory/baseline commands; draft architecture rules;
  record ADR/index; define migration protocol/candidate; verify docs and gates.
- Norms: Node 24 ESM reality, exact repo paths, deterministic sorted output,
  English docs, Conventional Commits, no new dependencies, preserve legacy and
  historical evidence.
- Safeguards: **MUST NOT** modify runtime code, dependencies, skills, evals,
  gates/policy, package identity or historical records; do not claim unmeasured
  speedups or invent architecture decisions; no paid/model/network action.
- Tests: spec-check on this spec, validate-skills, eval check, sensor parity,
  check-evidence, plus explicit baseline command outputs recorded in the
  evidence doc.
