---
id: SPEC-0163
title: Existing-repo onboarding journey and measured onboarding guide
status: implemented
priority: high
milestone: V2.15.0
capabilities:
  - pipeline
  - evals
task: TASK-186
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-186 - onboarding-demonstrate-existing-repo-first-useful-outcome-across-priority-hosts.md
  - https://github.com/ricardowendell/peritia/issues/100
  - https://github.com/ricardowendell/peritia/issues/68
  - https://github.com/ricardowendell/peritia/issues/101
  - https://github.com/ricardowendell/peritia/issues/102
  - docs/product/vision.md
  - docs/product/principles.md
  - docs/product/service-blueprint.md
  - docs/product/value-and-evidence.md
  - docs/guides/getting-started.md
  - docs/glossary.md
  - docs/cli.md
  - docs/specs/active/SPEC-0157-micro-decision-discovery.md
  - docs/analysis/activation/README.md
depends_on:
  - SPEC-0162-activation-trials
blocks: []
files:
  - docs/analysis/onboarding/protocol.md
  - docs/evals/onboarding-adoption.md
  - docs/guides/getting-started.md
  - docs/specs/active/SPEC-0163-onboarding-journey.md
tests:
  - node scripts/check-evidence.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0163-onboarding-journey.md
---

# SPEC-0163: Existing-repo onboarding journey and measured onboarding guide

> **V2.15 onboarding acceptance slice (#100; depends on SPEC-0162/#68).**
> Demonstrates an existing-repo first useful outcome without bootstrap,
> scaffold or migration on priority hosts OpenCode -> GitHub Copilot CLI ->
> Claude; compares manual baseline against an updated guide + #68-selected
> activation method + existing-command diagnostic checklist; records measured
> time, steps, errors, recovery, preservation, rollback and limitations.

## Purpose

Developers adopting Peritia in an existing repository need a useful engineering
outcome quickly without migrating the repository or running a mandatory
bootstrap. The current getting-started guide documents manual symlinks, but
there is no measured journey acceptance across hosts, no verified rollback/
upgrade path evidence, and no assessment of whether existing read-only
commands offer enough diagnostics. This slice measures that journey, prioritizes
OpenCode, GitHub Copilot CLI and Claude, and publishes a reproducible guide
with honest limitations. Backend/CLI implementation remains in #68/#69/#89.

## User Outcome

A developer can follow the updated getting-started guide in an existing
repository, activate one or more Peritia skills with explicit authority, obtain
a first useful result with `find-blind-spots` (inspect the repo, surface one
material micro-decision, no writes) in OpenCode, GitHub Copilot CLI and Claude,
and safely remove or upgrade the activation. A maintainer can read the evidence
page for per-host elapsed wall-clock/active human time, manual steps,
interventions, errors/recovery, preservation and rollback results, whether the
≤5-minute hypothesis held, diagnostic findings from existing commands, and
whether a dedicated doctor command is justified for later work.

## Scope

- **F0 — frozen onboarding protocol (`docs/analysis/onboarding/protocol.md`).**
  Define before running sessions:
  - **Baseline vs candidate:** baseline is the current manual symlink
    activation using the existing getting-started steps; candidate is the
    updated getting-started guide plus the #68-selected activation method (or
    manual if no backend passed) plus a read-only pre-activation checklist
    composed from existing commands (for example `node bin/peritia.mjs skill
    lint --root <peritia>/skills`, path/symlink inspection, and
    `eval list --root <peritia>/skills --json` to confirm available skills);
    no new installer, CLI doctor or global mutation.
  - **Frozen existing-repo task:** one synthetic existing repository fixture
    (small TypeScript/Node project with existing files, a README and an
    ambiguous change request), preserved unmodified except for explicitly
    authorized activation artifacts. First useful task is `find-blind-spots` on
    that ambiguous request: inspect the project and ask one material
    micro-decision, with no product writes; record whether a useful outcome was
    reached. Provide frozen fixture seed commands and expected no-write check.
  - **Priority hosts:** OpenCode first, GitHub Copilot CLI second, Claude third;
    run live human-observed sessions on each installed priority host, with
    model/host/version/predeclared small model/cost cap recorded. These are
    onboarding journey sessions, not eval draws; do not claim model-behavior
    superiority. Record unavailable/unsupported hosts honestly.
  - **Isolation and preservation:** use temporary HOME/XDG/project roots or
    temporary activation targets so the operator's existing global skill roots
    are not mutated; if existing global config is deliberately tested, capture
    before/after digests and restore. Verify existing project files preserved
    and activation changes are reversible.
  - **Metrics and data sheet:** per host/arm record total elapsed wall-clock
    time, active human time/steps separately from model/tool wait, manual step
    count, interventions, errors and recovery, whether a useful first outcome
    was reached, skill discovery evidence, ≤5-minute hypothesis result and any
    miss, existing-file preservation, explicit activation authority, rollback/
    uninstall verification and upgrade guidance check. Report dimensions
    separately; no aggregate speed claim.
  - **Diagnostics evaluation:** evaluate minimal read-only diagnostics using
    existing command composition/manual checks for missing Node/tools,
    duplicate names, unsupported host and readiness; record whether the
    existing checklist is sufficient or a later doctor command is justified,
    without implementing a new command.
- **F1 — execute and record onboarding evidence
  (`docs/evals/onboarding-adoption.md`).** Run baseline and candidate journeys
  across the priority hosts in order; record exact commands, host/model/tool
  versions, fixture identity, timings, steps, errors/recovery, preservation,
  rollback and upgrade observations. Compare candidate vs manual baseline per
  host honestly; report misses, unavailable hosts or model/session limits as
  limitations. Verify no real global roots were mutated (or restored). State
  what was not measured and that live session cost is bounded/recorded, not an
  eval draw.
- **F2 — reproducible guide (`docs/guides/getting-started.md`).** Update the
  guide to prioritize OpenCode -> GitHub Copilot CLI -> Claude (with other
  documented hosts kept distinct where applicable), include explicit
  activation, verification/discovery check, first useful `find-blind-spots`
  interaction, preservation, cleanup/rollback and upgrade guidance, and link
  to the measured evidence/limitations. Keep manual installation simple and
  host-agnostic; no mandatory scaffold/bootstrap/migration; do not edit
  `docs/capabilities.md` or `docs/product/service-blueprint.md` (owned by
  SPEC-0161).

## Non-Goals

- New installer, distribution channel, registry, profile resolver, CLI doctor
  command, host adapter or runtime dependency; #69/#89/#70/#71 own later
  implementation.
- Changing skills, eval corpus/runner, policy/gates/active horizon semantics,
  canonical schemas or historical evidence; no paid eval draws or superiority
  claim; no release tag.
- Mandatory bootstrap, repository migration or global config mutation; hiding
  negative/inconclusive/unavailable sessions.

## Acceptance Criteria

1. `docs/analysis/onboarding/protocol.md` freezes baseline vs candidate, the
   synthetic existing-repo `find-blind-spots` task and no-write fixture, host
   priority OpenCode -> GitHub Copilot CLI -> Claude, timing data separating
   wall-clock/active human time from model/tool wait, predeclared live-session
   cap, isolation/preservation/rollback/upgrade checks and existing-command-
   only diagnostics evaluation.
2. `docs/evals/onboarding-adoption.md` records per-host baseline/candidate
   journeys with actual commands, host/model/tool versions, elapsed wall-clock
   and active human time, manual steps, interventions, errors/recovery,
   ≤5-minute hypothesis results/misses, useful first outcome, file preservation,
   explicit activation authority, reversible uninstall/rollback, upgrade
   guidance, no-global-mutation proof, diagnostics assessment and honest
   limitations; no aggregate speed claim or eval-draw claim is made.
3. `docs/guides/getting-started.md` provides a reproducible guide in priority
   host order with verification, first useful interaction, rollback/upgrade
   and measured limitations links; only declared files change, no installer/
   doctor/registry/runtime/paid-eval draw is created, bounded sessions stay
   within the predeclared cap, and all listed gates pass.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** freeze and run a baseline-vs-candidate onboarding
  protocol on an existing-repo synthetic fixture using `find-blind-spots` with
  no mandatory scaffold, covering priority hosts OpenCode -> GitHub Copilot CLI
  -> Claude; **MUST** record wall-clock and active human time separately from
  model/tool wait, steps/interventions/errors/recovery, ≤5-minute hypothesis
  misses, preservation, explicit activation authority, rollback/uninstall and
  upgrade guidance; **MUST** evaluate diagnostics through existing command
  composition only and publish a reproducible guide with limitations.
  **MUST NOT** create an installer/doctor/registry/profile/CLI/runtime, mutate
  real global roots, claim an aggregate speed improvement or count sessions as
  eval draws. **SHOULD** keep per-host results honest and replayable.
- Entities: baseline (manual symlink guide), candidate (updated guide + #68
  selected activation + existing-command checklist), synthetic existing-repo
  fixture, `find-blind-spots` first useful micro-decision, Host priority
  (OpenCode, GitHub Copilot CLI, Claude), wall-clock vs active human time,
  model/tool wait, ≤5-minute hypothesis, preservation, activation authority,
  uninstall/rollback, upgrade guidance, diagnostics composition, live-session
  cap.
- Approach: read #68/SPEC-0162 decision and existing guides; freeze protocol/
  fixture/data sheet; create isolated fixture/project roots; run baseline and
  candidate sessions per priority host under predeclared cap; capture timing/
  steps/errors/preservation/rollback; analyze existing-command diagnostics;
  update guide/evidence; run gates and spec-check.
- Structure: new `docs/analysis/onboarding/protocol.md`,
  `docs/evals/onboarding-adoption.md`, updated
  `docs/guides/getting-started.md` and this spec; no skill/CLI/source edits.
- Operations: record host/model/tool versions and cap; seed fixture; execute
  baseline/candidate journeys; verify discovery and no-write; rollback/cleanup;
  compare results; document diagnostics sufficiency and next-issue inputs;
  update Results.
- Norms: concise Markdown/tables, reproducible commands, honest limitations;
  design principles — Value before configuration, Existing tools first, Honest
  degradation, Evidence over assertion, Human authority, Portability,
  Proportionality and Empirical improvement respected; no fabricated timing or
  aggregate score.
- Safeguards: **MUST NOT** edit real global roots without restore proof, edit
  historical/frozen docs/skills/runner/schema/policy or SPEC-0161-owned docs;
  no paid eval draws, external installer or automatic activation; unknown/
  unavailable data stays unknown; record all misses.
- Tests: verify protocol/evidence/guide links and commands; evidence audit,
  lib test suite, spec-check; confirm protected roots/preservation and only
  declared files changed.

## Results

Implemented as documentation/evidence only (no installer, CLI doctor,
activation backend, runtime, schema, skill or policy change; no paid eval draw).
Exact four declared files changed:

- `docs/analysis/onboarding/protocol.md` — frozen before live sessions:
  baseline vs candidate (manual symlink baseline retained per SPEC-0162 decision;
  candidate adds updated guide + existing-command checklist), synthetic
  `pricing-service` TypeScript/Node fixture with frozen ambiguous caching request
  and no-write checks, host priority OpenCode → GitHub Copilot CLI → Claude,
  timing/data sheet separating scripted-operator active time from model/tool
  wait, predeclared 6-session / 150 s / US$1.50 cap, isolation/preservation/
  rollback/upgrade checks, and existing-command-only diagnostics evaluation.
- `docs/evals/onboarding-adoption.md` — executed evidence: host/tool versions
  (OpenCode v2.6.1, Copilot CLI 1.0.114, Claude Code 2.1.339, Node v24.22.3),
  4 live model sessions within cap (OpenCode and Copilot baseline/candidate,
  all exit 0, useful first `find-blind-spots` micro-decision, no writes,
  discovery verified model-free, rollback verified); Claude live sessions
  unavailable due to missing authentication (model-free activation/discovery/
  rollback verified); two Copilot pre-session flag rejections preserved as
  error/recovery; per-case timings/steps and file preservation, protected real
  root before/after hashes identical, simulated upgrade check, diagnostics
  assessment (existing checklist sufficient for this journey; later doctor
  justified for cross-host inventory/duplicates/readiness as #69/#89 input),
  and honest non-interactive/single-sample/single-prompt limitations. No
  aggregate speed claim.
- `docs/guides/getting-started.md` — reproduced guide in host priority order
  with explicit pre-activation checklist, destination guard (avoids `ln -s`
  into an existing directory), verification/discovery, first useful
  `find-blind-spots` interaction, preservation, rollback/upgrade guidance and
  links to evidence/limitations; other hosts kept distinct; no mandatory
  scaffold/bootstrap/migration.
- `docs/specs/active/SPEC-0163-onboarding-journey.md` — status and Results.

Gates run in the worktree before commit:
`node scripts/validate-skills.mjs --root skills && npm ci --ignore-scripts --no-audit --no-fund --silent && npm run --silent boundaries` → 18 skills all clear, boundaries clean (exit 0);
`selftest` (`eval check` 137 cases/135 runnable, lib/evals + lib + bootstrap tests, sensor parity 2/2, `check-evidence` 6 documents 0 errors 0 warnings) → exit 0.
`node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0163-onboarding-journey.md --base HEAD~1` and the listed `check-evidence`/`node --test scripts/lib/*.test.mjs` were verified after the local commit. No real global roots were mutated; all temporary fixtures/cases were removed; no push performed.

Reviewer follow-up (2026-12-17): the guide's checklist/upgrade/CLI commands now use absolute `"$SRC/bin/peritia.mjs"` with `SRC` defined in every copy-paste block so they work from an existing repository cwd; the evidence distinguishes fixture-project cwd (host/journey steps) from Peritia-checkout cwd (candidate lint/eval commands); and the protocol/evidence record the post-freeze `PATH="$PATH"` vs executed `PATH="$ISOLATED_PATH"` deviation explicitly.
