---
id: SPEC-0164
title: Capability profile model and deterministic pure resolver
status: implemented
priority: high
milestone: V2.16.0
capabilities:
  - pipeline
  - evals
task: TASK-187
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-187 - profiles-define-capability-profile-model-and-deterministic-pure-resolver.md
  - https://github.com/ricardowendell/peritia/issues/69
  - https://github.com/ricardowendell/peritia/issues/101
  - https://github.com/ricardowendell/peritia/issues/68
  - https://github.com/ricardowendell/peritia/issues/100
  - docs/glossary.md
  - docs/architecture.md
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/analysis/activation/README.md
  - docs/evals/onboarding-adoption.md
  - docs/capabilities.md
  - skills.index.json
depends_on: []
blocks:
  - SPEC-0165-capability-discovery-cli
files:
  - docs/analysis/profiles/README.md
  - docs/evals/capability-profiles.md
  - docs/specs/active/SPEC-0164-capability-profile-resolver.md
  - scripts/capability-profile.mjs
  - scripts/lib/profile-resolver.test.mjs
  - src/capabilities/profiles/builtins.ts
  - src/capabilities/profiles/model.ts
  - src/capabilities/profiles/resolver.ts
tests:
  - node --test scripts/lib/profile-resolver.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-evidence.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0164-capability-profile-resolver.md
---

# SPEC-0164: Capability profile model and deterministic pure resolver

> **V2.16 capability-resolution slice (#69 + #101 stable metadata; depends on
> V2.15 #68 activation evidence and #100 onboarding evidence).** Defines
> `.peritia/profile.json`, minimal non-mandatory built-in examples, a pure
> strict TypeScript resolver/planner and one thin read-only entry point.
> Plan-only: no installer, apply, registry, schema engine, CLI command,
> runtime dependency or global mutation.

## Purpose

The #68 trial retained manual symlinks and recorded that a future resolver
needs project-local activation, safe conflict/duplicate handling, unmanaged-file
preservation, explicit host roots and visibility/authority separation. #100
showed existing diagnostics suffice for manual onboarding while a structured
read-only inventory is justified. This slice defines the declarative
**Capability profile** model and deterministic pure resolution/planning so the
later CLI (`SPEC-0165`) can expose read-only discovery/plan without embedding
business rules in `bin/peritia.mjs` or duplicating a registry.

## User Outcome

A maintainer can write `.peritia/profile.json`, run one read-only command to
resolve it against the existing skills index/skills directory and project root
observations, and receive a stable machine-readable/text plan with distinct
`installed`, `enabled`, `discoverable`, `ready` and `required` states, clear
dependency/conflict/missing/unsupported/version diagnostics, explicit native
target roots for OpenCode/Copilot/Claude, preserved unmanaged files and
idempotent repeat plans. Required gates remain reported even when visibility is
disabled; no file is written.

## Scope

- **F0 — profile model and minimal examples (`src/capabilities/profiles/model.ts`,
  `src/capabilities/profiles/builtins.ts`).**
  - Use the accepted glossary term **Capability profile** (distinct from
    bootstrap `ProjectProfile`, `Service category`, installed state and
    authority). Project file path is `.peritia/profile.json`, JSON only (no
    YAML parser/dependency).
  - Model a small versioned declarative profile (`version: 1`) supporting:
    profile inclusion/extends or named starting profiles; `hosts` from
    `opencode`, `copilot`, `claude` (unknown/unsupported host reports an
    explicit diagnostic, including Codex/Pi as unsupported/unclaimed);
    enabled/disabled/manual/required selections over existing skill IDs;
    capability selection (an Engineering capability can select its indexed
    skills/interfaces without a new registry); and optional version pins
    compared against caller-supplied existing identity metadata (for example
    package version and/or skill content digest computed by the entry point).
    If pin metadata is absent/not comparable, report `version-unknown`/
    unverified rather than inventing per-skill versions. Keep fields minimal and
    reject unknown/malformed fields with clear diagnostics.
  - Built-in examples are minimal, non-mandatory and built only from existing
    skills (`core`, `python`, `rust` are the expected examples; e.g. `python`
    extends `core` plus `python-luminary`, `rust` extends `core` plus
    `rust-luminary`). No `research`/`data`/`modernization` profile requirements
    and no trait engine in this slice (trait concepts stay deferred until
    evidence).
  - Resolver inputs are caller-supplied facts (profile data, indexed skill
    metadata, observed project/global roots and existing target files). Pure
    modules do no filesystem, process, git, network, clock, randomness or
    model access; `node:crypto` over caller-supplied data is allowed if needed
    for deterministic digests.
- **F1 — deterministic resolution and plan (`src/capabilities/profiles/resolver.ts`).**
  - Resolve profile composition deterministically: stable ordering, profile
    dependency/inheritance, conflict detection (same capability/skill enabled
    and disabled, incompatible pins, unsupported host, missing skill, missing
    dependency), unknown profile/skill diagnostics and honest readiness.
  - Keep states distinct: `installed` (observed target/root state),
    `enabled` (selected for visibility), `discoverable` (expected host
    discovery/root precedence and shadows), `ready` (required prerequisites
    satisfied without blocking conflict), and `required` (declared mandatory
    gate/obligation metadata). Disabling or marking a skill `manual` changes
    visibility/planning only and **MUST NOT** drop or waive a required
    entry/gate; report it as required/enforced separately.
  - Plan explicit native project target roots only: OpenCode
    `.opencode/skills`, GitHub Copilot CLI `.github/skills`, Claude
    `.claude/skills` (priority order OpenCode -> GitHub Copilot CLI -> Claude);
    no `.agents` cross-host symlink coupling, no personal/global roots as
    targets. Plan operations (for example link/create/replace-managed/skip/
    preserve/conflict) are deterministic and never overwrite unmanaged files or
    user-created directories; report target path, shadow/duplicate/precedence
    and reason. Repeat resolution/plan against the planned state is idempotent
    (no new operations) and produces stable ordering/hashes; no apply/write.
- **F2 — thin read-only entry point (`scripts/capability-profile.mjs`).**
  Adapter entry that reads `.peritia/profile.json` (default from project root,
  explicit `--profile <path>`/`--project <dir>`/`--skills <dir>`/`--skills-index
  <path>`/`--host <list>`/`--json`/`--help` as appropriate), computes observed
  facts and skill metadata, calls the pure resolver and prints deterministic
  JSON or text with exit 0 (resolved/no blocking findings), 1 (findings/
  conflicts), 2 (usage/read/parse errors). Read-only only: no writes, apply,
  shell, model, network, global mutation or dynamic dependency; do not add a
  `peritia` CLI command here (SPEC-0165 owns CLI integration).
- **F3 — docs and evidence (`docs/analysis/profiles/README.md`,
  `docs/evals/capability-profiles.md`).** Document the JSON format, built-in
  examples, host roots/priority, state semantics, pin/conflict behavior,
  idempotence/unmanaged-file/required-gate rules, commands, results and honest
  limitations. Update the evidence page with exact commands/outputs and tests.

## Non-Goals

- Applying/syncing files, installer, backup/rollback writes, global root
  mutation, activation backend selection or distribution; plan-only now.
- New CLI commands/help in `bin/peritia.mjs` (SPEC-0165), per-host adapters
  (#70), registry/schema framework/rule engine, separate trait engine, new
  runtime dependency, model/network/paid draw or policy change/tag.
- Moving/changing existing skills, eval runner/corpus, canonical architecture
  or historical evidence; no second catalogue/authority store.

## Acceptance Criteria

1. `src/capabilities/profiles/model.ts` and `builtins.ts` implement the
   `.peritia/profile.json` v1 model and minimal non-mandatory `core`/`python`/
   `rust` examples using existing skills only; `docs/analysis/profiles/README.md`
   documents format, host priority/native roots, enable/disable/manual/required,
   pins, installed/enabled/discoverable/ready/required distinctions, required
   gate vs visibility, idempotence and no-global-mutation boundaries.
2. `src/capabilities/profiles/resolver.ts` is pure strict TypeScript and
   produces deterministic resolution/plans with dependency/conflict/missing/
   unsupported-host/version diagnostics, unmanaged-file preservation, explicit
   native project roots, shadow/precedence reporting and repeat-plan
   idempotence; tests in `scripts/lib/profile-resolver.test.mjs` cover positive
   and negative cases plus real skills; `npx tsc --noEmit` and boundaries pass.
3. `scripts/capability-profile.mjs` is a thin read-only entry point with
   deterministic `--json`/text output and 0/1/2 exits, no writes/model/network/
   global mutation; `docs/evals/capability-profiles.md` records commands/results
   and honest limitations.
4. Only declared files change; no installer/apply/registry/CLI command/runtime
   dependency/policy change or paid draw is introduced; all listed gates and
   spec-check pass.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** define `.peritia/profile.json` v1 and minimal existing-
  skill examples; **MUST** implement pure deterministic strict TypeScript
  resolution/planning with distinct installed/enabled/discoverable/ready/required
  states, diagnostics, native host roots, unmanaged preservation and idempotence;
  **MUST** keep required gates independent of visibility/disable/manual; **MUST**
  keep the entry point read-only and plan-only. **MUST NOT** add apply/installer/
  registry/schema engine/CLI command/trait engine/runtime dependency/global
  mutation/model draw. **SHOULD** reuse existing skill IDs/index and model
  conventions without changing canonical skills/runner.
- Entities: Capability profile (glossary), `.peritia/profile.json`, profile
  v1, built-in `core`/`python`/`rust`, profiles/extends, hosts (OpenCode,
  GitHub Copilot CLI, Claude; unsupported Codex/Pi reported), enabled/disabled/
  manual/required, version pins/unknown metadata, installed/enabled/
  discoverable/ready/required, native roots `.opencode/skills`,
  `.github/skills`, `.claude/skills`, shadows/duplicates/precedence, unmanaged
  preservation, deterministic plan/idempotence, diagnostics.
- Approach: read glossary/architecture/ADR-0007/#68/#100 evidence/skills index;
  write model/builtins/resolver pure TS; add read-only entry script and tests;
  document profile format and evidence; run typecheck/boundaries/lib tests/
  evidence/spec-check; record Results.
- Structure: `src/capabilities/profiles/{model,builtins,resolver}.ts`,
  `scripts/capability-profile.mjs`, `scripts/lib/profile-resolver.test.mjs`,
  `docs/analysis/profiles/README.md`, `docs/evals/capability-profiles.md` and
  this spec; no changes to bin/peritia, docs/capabilities, skills or runner.
- Operations: define types/validation/diagnostics deterministically; encode
  built-ins; implement resolution/plan; implement adapter reading caller paths
  and observed target state without writes; add fixtures/tests; run gates;
  write evidence/Results.
- Norms: strict TypeScript/erasable syntax/no emit, named exports, no ambient
  effects in src, concise docs; design principles — Existing tools first,
  Honest degradation, Proportionality, Human authority, Evidence over
  assertion, Portability, Empirical improvement respected; no invented skill
  versions or authority.
- Safeguards: **MUST NOT** write/apply/install/remove files, touch real global
  roots, weaken mandatory gates, add shell/model/network/runtime dependency,
  modify skills/runner/policy/history, or add CLI commands in this slice; treat
  unknown pin/runtime/target state as unknown/diagnostic, never pass.
- Tests: `node --test scripts/lib/profile-resolver.test.mjs` (parsing/
  composition/conflicts/pins/host roots/unmanaged/idempotence/CLI exits/read-
  only snapshot), `npx tsc --noEmit`, `npm run --silent boundaries`, evidence
  audit, lib suite, spec-check with `--base HEAD~1` proving exact files.

## Results

Implemented the plan-only Capability profile slice, changing only the 8
declared files:

- `src/capabilities/profiles/model.ts` — `.peritia/profile.json` v1 types and
  strict parser (`PROFILE_VERSION`, `PROFILE_PATH`, supported/unsupported hosts,
  explicit native roots with priority, profile fragments/extends/local
  `profiles`, required entries, pins, diagnostics; unknown/malformed fields
  rejected fail-closed).
- `src/capabilities/profiles/builtins.ts` — minimal non-mandatory `core`/
  `python`/`rust` starting profiles from existing indexed skills only (`core`
  enabled skills, `python` extends `core` + `python-luminary`, `rust` extends
  `core` + `rust-luminary`; empty required/pins; no research/data/modernization
  or trait engine).
- `src/capabilities/profiles/resolver.ts` — pure strict TypeScript deterministic
  composition/plan (`resolveCapabilityProfile`, `applyCapabilityPlan`,
  `canonicalJson`) with distinct installed/enabled/discoverable/ready/required
  states, required gates surviving disable/manual, conflicts/dependency/pin/
  host/missing diagnostics, native project roots OpenCode `.opencode/skills` →
  Copilot `.github/skills` → Claude `.claude/skills`, unmanaged-file/directory
  preservation, managed-only replacement, shadow/duplicate precedence reporting,
  target-unknown honesty and stable sort/digest/repeat-plan idempotence; only
  `node:crypto` hashing over caller data, no fs/process/git/network/clock/
  randomness/model access.
- `scripts/capability-profile.mjs` — thin read-only adapter (`--profile`,
  `--project`, `--skills`, `--skills-index`, `--host`, `--json`, `--help`),
  deterministic JSON/text output, exits 0/1/2, no writes/apply/shell/model/
  network/global mutation and no `bin/peritia` CLI command; computes skill
  content digests and observed project-root facts read-only.
- `scripts/lib/profile-resolver.test.mjs` — 22 model-free tests (written first,
  red before implementation) covering model/validation, builtins against real
  indexed skills, composition/conflicts/pins/dependencies/host roots/unmanaged
  preservation/shadow precedence/idempotence and CLI JSON/text/exit/read-only
  snapshot behavior.
- `docs/analysis/profiles/README.md` — format, built-ins, host roots/priority,
  state and required-gate semantics, pins, conflicts, plan operations,
  idempotence, read-only boundary and honest limitations.
- `docs/evals/capability-profiles.md` — exact commands/results, sample
  deterministic output, no-write/boundary observations and limitations.
- `docs/specs/active/SPEC-0164-capability-profile-resolver.md` — status
  `implemented` and this Results record.

Gates run in the worktree before commit (all exit 0):

- `node --test scripts/lib/profile-resolver.test.mjs` — 22 tests, 22 pass, 0 fail.
- `npx tsc --noEmit` — `TypeScript: No errors found`.
- `npm run --silent boundaries` — `no dependency violations found (108 modules,
  319 dependencies cruised)`.
- `node scripts/check-evidence.mjs` — `6 documents, 0 errors, 0 warnings`.
- `node --test scripts/lib/*.test.mjs` — 357 tests, 357 pass, 0 fail.
- `lint`: `node scripts/validate-skills.mjs --root skills && npm ci
  --ignore-scripts --no-audit --no-fund --silent && npm run --silent
  boundaries` — 18 skills all clear, boundaries clean.
- `selftest`: `eval check` (137 cases, 135 runnable, no findings), evals tests
  575 pass, lib tests 357 pass, bootstrap tests 90 pass, sensor parity 2/2,
  `check-evidence` 0 errors/0 warnings.

After the local commit, `node scripts/spec-check.mjs --spec
docs/specs/active/SPEC-0164-capability-profile-resolver.md --base HEAD~1`
confirmed the commit touches exactly the 8 declared files with no errors or
warnings. No apply/installer/registry/schema engine/CLI command/trait engine/
runtime dependency/policy change/paid draw was added; no skill, runner, policy,
milestone or historical evidence changed; no global root was read as a target or
mutated; nothing was pushed.

Honest limitations (also recorded in the docs): plan-only (no apply/backup/
rollback), no live host adapter/API check, entry identity uses repository
package version plus skill content digest rather than per-skill versions,
capability groups come from existing `skills.index.json` scopes rather than a
new registry, existing skill metadata declares no dependencies (synthetic test
metadata covers that path), global/parent same-name skills are not suppressed,
unmanaged symlinks are never marked managed, and no paid/behavioural eval was
drawn.
