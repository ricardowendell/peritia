---
id: SPEC-0165
title: Read-only capability discovery, doctor and activation plan CLI
status: implemented
priority: high
milestone: V2.16.0
capabilities:
  - pipeline
  - evals
task: TASK-188
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-188 - cli-expose-read-only-capability-discovery-doctor-and-activation-plan.md
  - https://github.com/ricardowendell/peritia/issues/89
  - https://github.com/ricardowendell/peritia/issues/101
  - https://github.com/ricardowendell/peritia/issues/69
  - https://github.com/ricardowendell/peritia/issues/68
  - docs/glossary.md
  - docs/architecture.md
  - docs/cli.md
  - docs/capabilities.md
  - docs/product/service-blueprint.md
  - docs/analysis/activation/README.md
  - docs/evals/onboarding-adoption.md
  - docs/specs/active/SPEC-0164-capability-profile-resolver.md
depends_on:
  - SPEC-0164-capability-profile-resolver
blocks: []
files:
  - README.md
  - bin/peritia.mjs
  - docs/capabilities.md
  - docs/cli.md
  - docs/evals/capability-discovery.md
  - docs/product/service-blueprint.md
  - docs/specs/active/SPEC-0165-capability-discovery-cli.md
  - scripts/capability-discovery.mjs
  - scripts/check-capability-transparency.mjs
  - scripts/lib/capability-discovery.test.mjs
  - scripts/lib/capability-transparency.mjs
  - scripts/lib/capability-transparency.test.mjs
  - scripts/lib/cli.test.mjs
  - src/capabilities/profiles/discovery.ts
tests:
  - node --test scripts/lib/capability-discovery.test.mjs
  - node --test scripts/lib/capability-transparency.test.mjs
  - node --test scripts/lib/cli.test.mjs
  - node scripts/check-capability-transparency.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-evidence.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0165-capability-discovery-cli.md
---

# SPEC-0165: Read-only capability discovery, doctor and activation plan CLI

> **V2.16 CLI read-only slice (#89 + #101 read-only discovery; depends on
> SPEC-0164).** Adds thin CLI4 noun+verb commands for read-only capability
> inventory/doctor and deterministic activation planning over the SPEC-0164
> resolver. No apply/write/global mutation, installer, registry, runtime
> dependency or paid draw.

## Purpose

After #68 retained manual activation and #100 measured manual onboarding, the
consumer needs a model-free way to see which skills are installed/discoverable
across priority hosts, what shadows/duplicates/conflicts/prerequisites affect
readiness, and what a project profile plan would do before touching any file.
This slice exposes the SPEC-0164 pure resolver and a new read-only discovery
rule set through the existing thin `peritia` CLI, preserving legacy behavior and
making capability availability/evidence claims truthful.

## User Outcome

A developer can run `peritia capability list`, `peritia capability show <id>`,
`peritia capability doctor` and `peritia activation plan` (with `--json` where
appropriate) model-free from an existing repository and understand resolved
paths/source, shadows/duplicates/cross-host overlaps, host availability/version/
unsupported status, prerequisites/readiness/recovery and the deterministic
plan for `.peritia/profile.json`. Nothing is written; apply/registry/
distribution remain visibly planned/unavailable.

## Scope

- **F0 — pure discovery rules (`src/capabilities/profiles/discovery.ts`).**
  Pure strict TypeScript functions over caller-supplied host availability/
  versions, project/global root observations and indexed skill metadata:
  - report per skill: resolved path/source/host, installed/discoverable state,
    ownership/managed vs unmanaged, duplicate/shadow/name collisions,
    cross-host overlaps and precedence (OpenCode -> GitHub Copilot CLI ->
    Claude), unsupported/unavailable host/version, prerequisites/readiness and
    actionable recovery text (advisory fallback, missing prerequisites,
    conflict, unsupported host);
  - inventory/list/show/doctor findings are deterministic; no I/O, clock,
    process, network or model inside pure rules; unknown/unavailable telemetry
    stays unknown, never pass.
- **F1 — read-only discovery entry point (`scripts/capability-discovery.mjs`).**
  Effect adapter that reads project root (`--project <dir>` or cwd), observed
  project/global host roots and skill metadata (skills index/skills directory),
  optional `--host <list>`, `--skill <id>`, `--json`, `--help`; calls the pure
  discovery rules and prints deterministic text or JSON with exit 0 (no errors),
  1 (findings/conflicts/unsupported), 2 (usage/read/parse error). Strictly
  read-only: no writes, apply, shell, model, network or global mutation.
- **F2 — thin CLI4 integration (`bin/peritia.mjs`).** Add static dispatch and
  wrapper-owned help/usage errors (exit 2 without starting a child) for:
  - `peritia capability list|show|doctor` -> `scripts/capability-discovery.mjs`
  - `peritia activation plan` -> existing `scripts/capability-profile.mjs`
  Keep `bin/peritia.mjs` thin (no business rules, shell, flag rewriting, JSON
  envelope or model/network/write behavior). Preserve all CLI0–CLI3 commands,
  help, forwarding, outputs, exits and signal behavior (existing cli tests must
  still pass; add CLI4 parity/usage/read-only tests).
- **F3 — consumer docs and truthful static claims (`docs/cli.md`,
  `docs/capabilities.md`, `docs/product/service-blueprint.md`, `README.md`,
  `scripts/lib/capability-transparency.mjs` + tests/check).** Document the new
  commands, flags, outputs, read-only/plan-only authority and unsupported
  apply/registry/distribution boundaries in `docs/cli.md`. Update static value
  sheets/service map/README so delivered read-only discovery/doctor/plan are
  honestly available while apply, installer, registry and distribution remain
  `planned`/not available; refine the transparency claim checker/test so
  planned-feature detection stays truthful for the new availability without
  weakening its guard against false availability/dispatch.
- **F4 — evidence (`docs/evals/capability-discovery.md`).** Record exact
  commands/results, test counts, parity/read-only snapshots, priority host
  order, unsupported-host/malformed-profile behavior and honest limitations;
  model-free dogfooding on this repository (or fixture) with no writes.

## Non-Goals

- Applying/syncing/project-local writes, backup/rollback, installer,
  distribution, registry/schema framework, native host adapters (#70),
  per-project global mutation or runtime dependency.
- Paid/model/network eval draws, model behavior claims, or automatic
  authorization/promotion; no new legacy script replacing existing scripts;
  no policy change/tag.
- Changing skills, eval corpus/runner, historical evidence, architecture rules
  or the SPEC-0164 pure resolver/model unless a small integration bugfix is
  demonstrated (prefer keeping its files unchanged).

## Acceptance Criteria

1. `bin/peritia.mjs` dispatches `capability list|show|doctor` and
   `activation plan` with wrapper-owned help/usage errors (exit 2 no child),
   preserves CLI0–CLI3 behavior/parity and adds no business rules, shell,
   model/network/write or JSON envelope; `docs/cli.md` documents all commands,
   flags, outputs and read-only/plan-only authority boundaries.
2. `src/capabilities/profiles/discovery.ts` is pure strict TypeScript and
   `scripts/capability-discovery.mjs` emits deterministic text/JSON (0/1/2)
   reporting resolved paths/source, installed/discoverable state,
   shadows/duplicates/cross-host overlaps, host availability/version/
   unsupported status (priority OpenCode -> GitHub Copilot CLI -> Claude),
   prerequisites/readiness/recovery; `activation plan` uses the SPEC-0164
   deterministic plan; tests cover list/show/doctor/plan, help/usage, malformed
   inputs, unsupported hosts, priority ordering and unchanged target/global
   trees (read-only snapshots).
3. Static transparency docs/checks are updated honestly: delivered read-only
   discovery/doctor/plan are `available`, while apply/installer/registry/
   distribution stay `planned`/not available; claim checker/tests pass on the
   real docs and negative fixtures; no existing guard is weakened.
4. `docs/evals/capability-discovery.md` records commands/results, dogfooding
   and limitations; only declared files change; typecheck, boundaries, all
   listed gates and spec-check pass; no apply/write/global mutation, installer,
   registry, runtime dependency, model draw or tag is created.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** add thin CLI4 noun+verb dispatch for capability list/
  show/doctor and activation plan over read-only discovery/resolver modules;
  **MUST** report paths/source/shadows/duplicates/cross-host overlaps/host
  availability/version/unsupported/readiness/recovery deterministically with
  0/1/2 exits; **MUST** keep all commands read-only/plan-only and preserve
  CLI0-CLI3 parity; **MUST** update static availability claims and claim-check
  tests truthfully. **MUST NOT** add apply/installer/registry/runtime
  dependency/model/network/global mutation or weaken existing controls.
- Entities: CLI4 nouns `capability` (list/show/doctor) and `activation`
  (plan); pure discovery rules; host priority OpenCode -> GitHub Copilot CLI
  -> Claude; resolved path/source; installed/discoverable; managed/unmanaged;
  shadows/duplicates/cross-host overlaps; host availability/version/
  unsupported; prerequisites/readiness/recovery; SPEC-0164 plan; availability
  vs planned apply/registry/distribution; read-only snapshots.
- Approach: read SPEC-0164/CLI conventions/#68/#100 evidence; implement pure
  discovery rules/entry script; add static CLI dispatch+help and tests; update
  docs/transparency checker; dogfood commands on repo/fixtures; run gates and
  evidence; record Results.
- Structure: `src/capabilities/profiles/discovery.ts`,
  `scripts/capability-discovery.mjs`, `bin/peritia.mjs` minimal additions,
  tests `scripts/lib/capability-discovery.test.mjs`/existing `cli.test.mjs`/
  transparency tests, docs `cli.md`/`capabilities.md`/service-blueprint/README/
  evals page; no changes to skills/runner/policy.
- Operations: implement pure rules then adapter; add dispatch/help/usage;
  update docs/claim checker; test read-only snapshots/parity/malformed/
  unsupported; run full gates; write evidence/Results.
- Norms: strict TypeScript/erasable syntax for new shared domain code; thin
  CLI/help style consistent with existing nouns; concise docs; design
  principles — Existing tools first, Honest degradation, Human authority,
  Evidence over assertion, Proportionality, Portability, Empirical improvement
  respected; output actionable recovery, not authority.
- Safeguards: **MUST NOT** write files/global roots, add shell/model/network/
  runtime dependency, alter legacy scripts' behavior, hide unsupported/unknown
  states or mark planned features available; no apply or automatic activation;
  treat conflicts/unknown as diagnostics.
- Tests: pure discovery tests (roots/precedence/duplicates/shadows/cross-host/
  unsupported/malformed/readiness/recovery/json deterministic), CLI tests
  (help/usage exit 2 no child/parity/read-only snapshots/plan forwarding),
  transparency tests/check real repo, `npx tsc --noEmit`, boundaries, evidence
  audit, lib suite, spec-check with `--base HEAD~1`.

## Results

Implemented the read-only capability discovery/doctor and plan-only activation
CLI4 slice, changing only the 14 declared files:

- `src/capabilities/profiles/discovery.ts` — pure strict TypeScript deterministic
  discovery rules over caller-supplied host telemetry/roots and indexed skill
  metadata: host priority OpenCode -> GitHub Copilot CLI -> Claude, unsupported
  `codex`/`pi` and unknown hosts, resolved occurrence path/source,
  installed/discoverable, managed/unmanaged/mixed ownership, project-over-global
  shadows, cross-host duplicates and name collisions, prerequisites/missing
  prerequisites/readiness/recovery, unindexed info, unknown telemetry stays
  `unknown`/`ready=null`, unsupported/unavailable never pass; list/show/doctor
  view projections and stable digest; only `node:crypto` over caller data (no
  fs/process/network/clock/model).
- `scripts/capability-discovery.mjs` — thin read-only adapter for
  `list`/`show`/`doctor` (`--project`, `--host`, `--skill`, `--skills`,
  `--skills-index`, `--json`, `--help`), observing project/global native roots
  and indexed metadata, deterministic text/JSON, exits 0/1/2, no writes, apply,
  shell, model, network, installer, registry, distribution or global mutation.
- `bin/peritia.mjs` — thin static CLI4 dispatch/help/usage: `capability
  list|show|doctor` -> discovery script and `activation plan` -> existing
  SPEC-0164 capability-profile script; wrapper-owned help/usage exit 2 without a
  child (missing/unknown verbs, missing show id/option values); preserves
  CLI0–CLI3 behavior/parity and adds no business rules, shell, flag rewriting,
  JSON envelope, model/network/write behavior.
- `scripts/lib/capability-discovery.test.mjs` — 11 model-free pure/adapter tests
  written first (red before implementation) covering priority/unsupported/
  unknown hosts, paths/source/ownership/states, shadows/duplicates/name
  collisions/unindexed, prerequisites/readiness/recovery, unknown/unavailable
  never passing, deterministic views/digest, purity source scan, adapter
  determinism/read-only snapshots/exits/help/metadata fixture.
- `scripts/lib/cli.test.mjs` — CLI4 help/usage exit-2 no-child, wrapper/direct
  parity for capability list/show/doctor and activation plan, priority order,
  unsupported host and malformed-profile exit 2 parity, read-only snapshots.
- `scripts/lib/capability-transparency.mjs` — refined planned-feature detection:
  delivered read-only discovery/doctor/activation-plan phrases masked truthfully
  while unqualified profiles/resolver/doctor and apply/installer/registry/
  distribution/contextual activation remain rejected; no existing guard removed.
- `scripts/lib/capability-transparency.test.mjs` — positive delivered
  read-only/plan-only availability fixture and negative fixtures for unqualified
  doctor/profiles/resolver, apply, installer, registry, distribution,
  contextual activation and CLI4 profiles/activation; real repo still passes.
- `scripts/check-capability-transparency.mjs` — documents the refined
  availability/planned rule in header/usage; behavior unchanged.
- `docs/cli.md` — CLI4 status, help inventory, forwarding/shape/root semantics,
  CLI4 command table with flags/outputs/read-only-plan-only authority, consumer
  examples, legacy helper note and migration map; apply/installer/registry/
  distribution/contextual activation documented as unavailable.
- `docs/capabilities.md` — value sheets/coverage map/claims updated honestly:
  read-only capability discovery/doctor/activation plan and plan-only profile
  resolver available; apply/sync, installer, registry, distribution and
  contextual activation planned; Local CLI section/claim/evidence updated.
- `docs/product/service-blueprint.md` — service-category availability, activation
  cross-cutting layer and gaps updated truthfully.
- `README.md` — Try it, capability table, Local CLI, Integration, Limitations
  and Active horizon updated; CLI4 read-only commands and evidence listed.
- `docs/evals/capability-discovery.md` — exact commands/results, test coverage,
  priority order, unsupported/malformed behavior, model-free dogfooding
  (isolated HOME repo, clean/duplicate fixture and real-HOME read-only check),
  read-only snapshots and honest limitations.
- `docs/specs/active/SPEC-0165-capability-discovery-cli.md` — status
  `implemented` and this Results record.

Gates run in the worktree before commit (all exit 0):

- `node --test scripts/lib/capability-discovery.test.mjs` — 11 tests, 11 pass.
- `node --test scripts/lib/capability-transparency.test.mjs` — 9 tests, 9 pass.
- `node --test scripts/lib/cli.test.mjs` — 20 tests, 20 pass.
- `node scripts/check-capability-transparency.mjs` — 6 documents, ok.
- `npx tsc --noEmit` — `TypeScript: No errors found`.
- `npm run --silent boundaries` — `no dependency violations found (110 modules,
  327 dependencies cruised)`.
- `node scripts/check-evidence.mjs` — 6 documents, 0 errors, 0 warnings.
- `node --test scripts/lib/*.test.mjs` — 370 tests, 370 pass, 0 fail.
- `lint`: `node scripts/validate-skills.mjs --root skills && npm ci
  --ignore-scripts --no-audit --no-fund --silent && npm run --silent
  boundaries` — 18 skills all clear, boundaries clean.
- `selftest`: `eval check` (137 cases, 135 runnable, no findings), evals tests
  575 pass, lib tests 370 pass, bootstrap tests 90 pass, sensor parity 2/2,
  `check-evidence` 0 errors/0 warnings.

After the local commit, `node scripts/spec-check.mjs --spec
docs/specs/active/SPEC-0165-capability-discovery-cli.md --base HEAD~1` confirmed
the commit touches exactly the 14 declared files with no errors or warnings. No
apply/write/global mutation, installer, registry, distribution, runtime
dependency, model draw, skill/runner/policy/milestone change or tag was created;
nothing was pushed. Honest limitations are recorded in
`docs/evals/capability-discovery.md` (read-only/plan-only; host version unknown
without a process probe; global/parent non-leak not claimed; unmanaged ownership
from the adapter; synthetic dependency metadata; path-sensitive digest).
