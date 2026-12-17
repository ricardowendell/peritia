---
id: SPEC-0172
title: First-run init, project-focused doctor and onboarding documentation
status: implemented
priority: high
milestone: V2.19.0
capabilities:
  - pipeline
  - evals
task: TASK-195
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-195 - cli-add-first-run-init-and-project-focused-doctor-with-updated-onboarding-docs.md
  - https://github.com/ricardowendell/peritia/issues/89
  - https://github.com/ricardowendell/peritia/issues/100
  - https://github.com/ricardowendell/peritia/issues/71
  - https://github.com/ricardowendell/peritia/issues/101
  - docs/glossary.md
  - docs/cli.md
  - docs/guides/getting-started.md
  - docs/analysis/profiles/README.md
  - docs/analysis/onboarding/protocol.md
  - docs/capabilities.md
  - docs/product/service-blueprint.md
  - README.md
  - skills.index.json
depends_on: []
blocks: []
files:
  - bin/peritia.mjs
  - src/capabilities/profiles/first-run.ts
  - scripts/profile-init.mjs
  - scripts/project-doctor.mjs
  - scripts/lib/first-run.test.mjs
  - scripts/lib/cli.test.mjs
  - docs/cli.md
  - README.md
  - docs/guides/getting-started.md
  - docs/capabilities.md
  - docs/product/service-blueprint.md
  - scripts/lib/capability-transparency.mjs
  - scripts/lib/capability-transparency.test.mjs
  - scripts/check-capability-transparency.mjs
  - docs/evals/first-run.md
  - docs/specs/active/SPEC-0172-first-run-experience.md
tests:
  - node --test scripts/lib/first-run.test.mjs
  - node --test scripts/lib/cli.test.mjs
  - node --test scripts/lib/capability-transparency.test.mjs
  - node scripts/check-capability-transparency.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-evidence.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0172-first-run-experience.md
---

# SPEC-0172: First-run init, project-focused doctor and onboarding documentation

> **V2.19 installation-experience slice (first-run UX + docs; grilled installation/
> distribution plan).** Adds top-level `peritia init` and project-focused
> `peritia doctor` over existing profile/discovery logic, and fixes stale
> install documentation. No apply/symlink writes, installer, registry/npm,
> release tarball, runtime dependency or global mutation.

## Purpose

A person adopting Peritia currently must clone a checkout, manually symlink
skills (README's quick start loops `ln -sfn` over all 18 skills without guard),
and recall several noun+verb commands. `getting-started.md` still claims profile
resolver/doctor are planned even though read-only capability discovery/doctor
and plan-only activation exist; `peritia capability doctor` also reports every
unrelated personal global skill, making it noisy as a first-run check. This
slice gives a safe, explicit first-run path: `peritia init` writes a compact
project profile, `peritia doctor` reports that project's readiness, and docs
describe the actual read-only/write boundaries.

## User Outcome

In an existing repository, a developer runs `peritia init` (defaults OpenCode +
`core`, or flags for hosts/profile/skills), gets `.peritia/profile.json`, then
runs `peritia doctor` to see only their project profile's skills, hosts,
readiness, overlaps/conflicts and recovery — without unrelated global skill
noise and without any symlink/global config mutation. README/getting-started/cli
docs explain the real current experience (profile-first, manual fallback,
plan-only activation, apply/distribution still planned). Later `--capability`
selection is not exposed yet because the profile `capabilities` field expands
indexed scope groups, not the canonical Engineering capability mapping.

## Scope

- **F0 — pure first-run helpers (`src/capabilities/profiles/first-run.ts`).**
  Strict TypeScript pure domain helpers (no fs/process/network/clock/randomness/
  model) that:
  - build a compact `.peritia/profile.json` v1 object from caller inputs:
    default host OpenCode and built-in profile `core`; validated supported hosts
    in priority order (OpenCode -> GitHub Copilot CLI -> Claude; reject unknown/
    unsupported Codex/Pi with explicit diagnostics), validated built-in profile
    names (`core`, `python`, `rust`), optional extra skill ids validated against
    the supplied skills index (dedupe/sort; unknown ids diagnostic), project
    `name` from sanitized basename; write only `version`, `name`, `extends`,
    `hosts`, and non-empty `enabled` extras (no `capabilities` field or globals);
  - project doctor projection/filtering over profile resolution/discovery facts:
    include only profile skill ids (enabled/disabled/manual/required entries)
    and their project host roots plus global duplicate/shadow/leak checks for
    those names; suppress unrelated global skills; report profile summary,
    hosts/roots, selected skill states/readiness/shadows/conflicts/recovery,
    plan summary and profile/parse diagnostics; deterministic results/digests.
  Reuse existing model/resolver/discovery types/behavior; do not duplicate or
  change their semantics.
- **F1 — thin read-only/write-scoped entry points
  (`scripts/profile-init.mjs`, `scripts/project-doctor.mjs`).**
  - `profile-init.mjs`: argv parsing/effects only. Flags `--project <dir>`
    (default cwd), `--host <list>` comma-separated/repeatable (default
    `opencode`), `--profile <name>` (default `core`), `--skill <id>` repeatable
    (optional extras), `--json`, `--force`, `--help`/`-h`; optional read paths
    `--skills`, `--skills-index` for validation (default repo skills/index).
    Refuse existing `<project>/.peritia/profile.json` without `--force` (exit 1
    with explicit message, zero writes); with `--force` overwrite only that
    profile file (no backups beyond explicit message? no links/global config).
    Create `.peritia` directory when needed; deterministic text/JSON summary of
    written profile path/contents and next commands (`peritia doctor`,
    `peritia activation plan`). Exit 0 written/already identical? Keep explicit:
    0 created/overwritten, 1 refused existing profile, 2 usage/read/validation
    error. No symlink creation, activation/apply, shell/model/network/global
    mutation.
  - `project-doctor.mjs`: read-only argv parsing/observation/formatting only.
    Flags `--project <dir>` (default cwd), `--profile <path>` (default
    `<project>/.peritia/profile.json`), `--skills`, `--skills-index`, `--json`,
    `--help`/`-h`. Missing/malformed/unreadable profile exits 2 with concise
    `peritia init` setup hint; read-only observations feed existing resolver/
    discovery + pure first-run projection. Deterministic text/JSON output; exit
    0 profile resolved/ready/no blocking findings, 1 findings/conflicts/not
    ready, 2 usage/read/parse error. Never writes, applies, installs, removes,
    invokes shell/model/network or mutates global roots.
- **F2 — thin CLI first-run dispatch (`bin/peritia.mjs`).** Add static
  top-level `init` and `doctor` handling with wrapper-owned help/usage errors
  (missing/unknown options or value exits 2 without child) forwarding to
  `profile-init.mjs`/`project-doctor.mjs`; document them separately from the
  noun+verb table. Preserve all CLI0–CLI4 commands/help/forwarding/parity;
  wrapper contains no business rules, shell, flag rewriting, JSON envelope,
  model/network or writes. `init --help`/`doctor --help` exit 0 stdout-only.
- **F3 — docs and truthful claims (`docs/cli.md`, `README.md`,
  `docs/guides/getting-started.md`, `docs/capabilities.md`,
  `docs/product/service-blueprint.md`,
  `scripts/lib/capability-transparency.mjs` + tests/check).**
  - Document `peritia init`/`peritia doctor` flags, outputs, write/read-only
    boundaries and examples in `docs/cli.md` (init writes only the project
    profile; doctor is read-only; apply/installer/sync/registry/distribution
    remain planned).
  - Replace README's unsafe all-skill `ln -sfn` quick start with the profile-first
    path (`clone`/CLI invocation -> `init` -> `doctor` -> `activation plan` ->
    manual activation fallback only with destination guard and rollback);
    remove stale "doctor/profile resolver planned" statements from
    getting-started, explain Node 24/checkout invocation, stable per-project
    profile/manual symlink behavior and deferred apply/distribution/tarball.
  - Refresh `docs/capabilities.md` Local CLI claim/limitations/evidence and
    `docs/product/service-blueprint.md` activation notes truthfully: init/doctor
    first-run supported as explicit profile write/read-only doctor; read-only
    capability discovery/doctor and plan-only activation available; apply/sync,
    installer, registry, distribution and npm/tarball packaging remain planned.
    Update transparency checker/usage/tests so new delivered first-run phrases
    are recognized truthfully without weakening planned-feature/false-
    availability guards.
- **F4 — evidence (`docs/evals/first-run.md`).** Record exact commands/results,
  init defaults/flags/force/refusal tests, doctor profile-scoped behavior with
  unrelated global skills suppressed, missing/malformed profile hints/exit
  codes, read-only snapshots/no writes for doctor, CLI help/usage/no-child and
  CLI0–CLI4 parity checks, docs/transparency results and honest limitations
  (no apply/symlink write, no tarball/npm, no live host sessions, Node 24+).

## Non-Goals

- Activation apply/symlink creation/removal/backup/rollback, installer, sync,
  release tarball/npm/registry publication, host adapters (#70), automatic
  global mutation or changing resolver/discovery semantics.
- `peritia init --capability`/capability-based selection in this slice (later
  after stable Engineering capability identity mapping; profile `capabilities`
  field expands index scopes and is not exposed by init).
- Interactive TTY prompts, browser UI/dashboard, paid/model/network runs, new
  skill/runner/eval change, policy/CI/config mutation or tag.

## Acceptance Criteria

1. `bin/peritia.mjs` dispatches top-level `init`/`doctor` with wrapper-owned
   help/usage errors (exit 2 no child) preserving CLI0–CLI4 parity; `init`
   defaults OpenCode+core, supports `--project`/`--host`/`--profile`/`--skill`/
   `--json`/`--force`, writes compact `.peritia/profile.json` with validation,
   refuses existing profile without `--force`, and never writes links/global
   config; `docs/cli.md` documents contracts.
2. `src/capabilities/profiles/first-run.ts` is pure strict TypeScript and
   `scripts/profile-init.mjs`/`scripts/project-doctor.mjs` are thin adapters;
   doctor is read-only profile-scoped (selected/disabled/profile skills, project
   host roots, relevant global shadows/duplicates, readiness/recovery/profile
   errors, unrelated global skills suppressed, missing/malformed profile exits 2
   with init hint); tests cover init defaults/overrides/overwrite/force/host/
   profile/skill validation/unsupported/read-only and doctor scope/findings/
   parity/exit codes.
3. README/getting-started/docs/cli/capabilities/service-blueprint and
   capability-transparency checker/tests are refreshed truthfully for init/
   doctor availability and boundaries (no destructive all-skill `ln -sfn`
   quickstart; apply/installer/registry/distribution remain planned);
   `docs/evals/first-run.md` records commands/results/limitations.
4. Only the 16 declared files change; no apply/symlink writes, global mutation,
   installer, tarball/npm/registry, new skill/runner/runtime dependency, paid
   draw or tag; typecheck/boundaries/lib tests/transparency/evidence/spec-check
   pass.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** add thin top-level `peritia init` and read-only
  profile-scoped `peritia doctor` over existing model/resolver/discovery with
  non-interactive flags/defaults/refusal/force validation; **MUST** update
  install docs and static availability/transparency truthfully; **MUST** keep
  CLI0–CLI4 parity and prove read-only/write boundaries with tests/evidence.
  **MUST NOT** implement apply/symlinks/global mutation/installer/tarball/npm/
  registry/new skill/runtime dependency/paid draw/capability init. **SHOULD**
  reuse existing model/discovery and accepted glossary terms (**Activation**).
- Entities: **Activation** (glossary), Capability profile v1, Host (OpenCode/
  Copilot/Claude), `peritia init`, `peritia doctor`, profile writer, profile-
  scoped discovery, selected/disabled/required entries, shadows/duplicates/
  readiness/recovery, bridge/error exit 0/1/2, manual fallback guard/rollback,
  planned apply/installer/registry/distribution/tarball.
- Approach: read existing model/resolver/discovery scripts/CLI/tests/docs/
  transparency rules; implement pure first-run helpers + adapters + bin
  dispatch/tests; update docs/claims/checker/tests; record evidence; run gates.
- Structure: `src/capabilities/profiles/first-run.ts`,
  `scripts/profile-init.mjs`, `scripts/project-doctor.mjs`,
  `bin/peritia.mjs`, tests `scripts/lib/first-run.test.mjs`/`cli.test.mjs`/
  transparency, docs cli/README/getting-started/capabilities/service-blueprint/
  eval, transparency checker/tests; no changes to other profiles/discovery/
  existing contracts/policy.
- Operations: implement pure helpers and adapters; write tests red first where
  practical; update bin dispatch/help; update docs/claims/checker; record
  evidence; run listed gates and spec-check `--base HEAD~1`.
- Norms: strict TypeScript/Node 24 erasable syntax/no ambient effects in src;
  thin CLI/adapters; concise docs; design principles Value before configuration,
  Existing tools first, Honest degradation, Human authority, Proportionality,
  Evidence over assertion, Portability/Composability respected; no fabricated
  metrics/live claims.
- Safeguards: **MUST NOT** write symlinks/apply/install/remove except explicit
  `.peritia/profile.json` by init; never mutate global roots/config; never
  borrow/overwrite unmanaged files; no new runtime dependency/skill/model/
  network/paid draw/policy change; restore temp artifacts and only 16 declared
  files change.
- Tests: first-run pure/adapters tests (defaults/host/profile/skill validation/
  force/refusal/unsupported/read-only snapshots/doctor scope/findings/missing
  profile/exit codes/JSON determinism), CLI tests (help/usage no-child/parity/
  init/doctor), transparency tests/check real repo, `npx tsc --noEmit`,
  boundaries, evidence audit, lib suite, spec-check with `--base HEAD~1`.

## Results

Implemented in `V2.19.0` across the 16 declared files:
`src/capabilities/profiles/first-run.ts` (pure strict TypeScript first-run
profile builder + profile-scoped doctor projection), `scripts/profile-init.mjs`
and `scripts/project-doctor.mjs` (thin write-scoped/read-only adapters),
top-level `init`/`doctor` dispatch/help/wrapper-owned usage validation in
`bin/peritia.mjs` (CLI0–CLI4 preserved), tests
`scripts/lib/first-run.test.mjs`/`cli.test.mjs`/`capability-transparency.test.mjs`,
refreshed `docs/cli.md`/`README.md`/`docs/guides/getting-started.md`/
`docs/capabilities.md`/`docs/product/service-blueprint.md`, updated
capability-transparency checker/tests, and evidence `docs/evals/first-run.md`.

Verification (model-free, worktree, Node `v24.22.3`, TypeScript `7.0.2`):

- `node --test scripts/lib/first-run.test.mjs` — exit 0, `tests 12`, `pass 12`, `fail 0` (includes symlinked/non-regular profile path refusal and validation-before-refusal regressions).
- `node --test scripts/lib/cli.test.mjs` — exit 0, `tests 22`, `pass 22`, `fail 0` (init/doctor help standalone-only/value-position parity, wrapper usage exit 2 no-child, parity, refusal/force, read-only snapshots, CLI0–CLI4 parity).
- `node --test scripts/lib/capability-transparency.test.mjs` — exit 0, `tests 10`, `pass 10`, `fail 0`.
- `node scripts/check-capability-transparency.mjs` — exit 0, `ok capability transparency — 6 documents checked`.
- `npx tsc --noEmit` — exit 0, `TypeScript: No errors found`.
- `npm run --silent boundaries` — exit 0, `✔ no dependency violations found (115 modules, 348 dependencies cruised)`.
- `node scripts/check-evidence.mjs` — exit 0, `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b`.
- `node --test scripts/lib/*.test.mjs` — exit 0, `tests 396`, `pass 396`, `fail 0`.
- `node scripts/validate-skills.mjs --root skills` — exit 0, `Scanned 18 SKILL.md across 1 roots. All clear.`
- `node scripts/eval.mjs check --root skills` — exit 0, `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.`
- `node scripts/check-sensor-parity.mjs` — exit 0, `2/2 fixtures in parity`.
- Policy gates: `lint` and `selftest` equivalents green (575 eval-harness tests, 396 lib tests, 90 bootstrap tests, sensor parity 2/2, evidence 0 errors/0 warnings).
- `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0172-first-run-experience.md --base 6e2d25b` (pre-task base) — exit 0, `contract holds`; full branch diff touches exactly the 16 declared files.
- `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0172-first-run-experience.md --base HEAD~1` (review-fix commit) — exit 0, only `files-declared-untouched` warnings for the 8 declared files not changed by that commit; no undeclared files.

Evidence with commands/results/fixture coverage/limitations is in
`docs/evals/first-run.md`. Review fixes: `init` validates flags before existing-profile refusal and refuses symlinked/non-directory `.peritia` or symlinked/non-regular profile paths (lstat + `O_NOFOLLOW`) with zero writes; wrapper treats `--help`/`-h` as standalone only (option-value positions/usage errors exit 2 preserving direct parity). Boundaries honored: `init` writes only
`<project>/.peritia/profile.json` (creating a real `.peritia`, refusing existing without `--force`); doctor is read-only and profile-scoped (unrelated global
skills suppressed); no apply/symlink writes, global mutation, installer,
tarball/npm/registry publication, new runtime dependency, skill/runner/eval
change, paid draw or tag; `docs/glossary.md`/`docs/pipeline.md`/manifest
unchanged.
