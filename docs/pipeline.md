---
mode: orchestrated      # direct | orchestrated
release_tier: A         # A (semver + CHANGELOG + tag) | B (bare tag)
retry_budget: 1         # retries before escalating
specs_dir: docs/specs/active
trees_dir: .lane/trees
state_dir: .pdlc
run_records_dir: runs
agents_dir: .opencode/agents
lint: node scripts/validate-skills.mjs --root skills && npm ci --ignore-scripts --no-audit --no-fund --silent && npm run --silent boundaries
selftest: node scripts/eval.mjs check --root skills && node --test scripts/lib/evals/*.test.mjs && node --test scripts/lib/*.test.mjs && node --test skills/bootstrap-project-harness/scripts/*.test.mjs && node scripts/check-sensor-parity.mjs && node scripts/check-evidence.mjs
pdlc_version: ">=1.9.0"
milestones:
  version: 1
  directory: docs/milestones
  active: V2.32.0
  require_explicit_ready: true
---

# Peritia pipeline

How Peritia (formerly `agent-skills`) does work with `pdlc`. This file is the
**policy**: it changes only through a human gate, and its evolution stays
versioned in git.

## What this repo is

A collection of authored skills and the harness that scores them. The manual is
`CONTRIBUTING.md`; the documentation map is `docs/README.md`. Historical specs
(`docs/specs/SPEC-*.md`) are the durable record. The pdlc work queue lives in
`docs/specs/active/` — a spec enters the plan only when it is `status: ready` and
declares `task:`, `files:`, `milestone:` and `capabilities:`.

## Mode selection

- **direct**: one task with no dependencies, no worktree. For adjustments that do
  not need a reviewer gate.
- **orchestrated** (default here): any spec that needs `dispatch`, `verify` and
  `merge`. `verify` requires a clean worktree in `.lane/trees/<slug>`, so even a
  single spec runs as a wave.

## Release horizons

The `milestones:` block in the frontmatter activates one horizon at a time
(today `V2.32.0`, closed 2026-12-22; the active slot stays on the closed
manifest so no scope is executable until a successor horizon is activated by a
separate human policy commit); the catalog, the capabilities and the runbook are
in `docs/milestones/README.md`. A `ready` spec declares the `milestone:` and
`capabilities:` of the active horizon. `plan` shows a future horizon without
scheduling it; `dispatch`, `resume` and `verify` refuse any spec outside the
active one, and a closed manifest refuses every spec targeting it. Advancing
the horizon is a human gate that changes this file — a tag alone advances
nothing.

## Stages

| Stage | Exit artifact | Gate | Evidence |
| --- | --- | --- | --- |
| backlog | task in Backlog.md | — | — |
| ready | spec in `docs/specs/active/` | human (groom) | `spec_sha` |
| in_progress | implementation in the worktree | — | — |
| verify | committed diff and green gates | read-only reviewer | APPROVE |
| merged | merge into the working branch | human (merge sign-off) | run record |
| released | tag | release gate | tag |

## Gates

- `lint` — skill validator; runs in the worktree.
- `selftest` — the same set as CI: `check` (parses, validates and stages every
  fixture, no model), harness tests, bootstrap tests, sensor parity, and
  `check-evidence` over the local store. CI does not have the store, so it runs
  the rest plus `spec-check` for the specs the pull request changes.
- **Behavioural evals are not a gate.** They call a model, cost money and stay
  local; the evidence is the run dir under
  `~/.local/share/opencode/evals/runs/` and the line published in `docs/evals/`.

## Harness freeze

Since 2026-11-11 (0.7.7 + SPEC-0081), new harness features are frozen. The
re-evaluation on that date showed the pattern: the investment was concentrated in
the evaluation mechanism, not in the capability of the skills. The freeze fixes
the surface SPEC-0081 had just reduced.

- **Frozen**: a new assertion kind or matcher, a new command or flag in
  `eval.mjs`, a new pdlc stage, a new isolation layer, a store schema change.
- **The only exception**: a measurement fix that misclassified a real paid run.
  The spec cites the run dir and the finding; without that evidence it is a
  feature and stays out.
- **Outside the freeze**: skill content, the eval corpus (cases, fixtures,
  measurements), operational documentation and compaction, and the fixes covered
  by the exception.
- **Reopening the freeze**: requires an explicit human gate with evidence that
  the current mechanism prevents a valid measurement. The exit criterion is the
  review's: demonstrate that a skill changed the decision or the artifact at a
  justifiable operational cost, consistently — not by calendar.

## Spec separation

- `docs/specs/active/` — the pdlc queue. `plan`, `prompt`, `verify` and `merge`
  read from here.
- `docs/specs/` — the durable record of implemented specs. The cycle does not
  touch it; an active spec may be moved here after the merge.

## Release tier

- **A** (semver): a release is a version in `package.json`, an entry in
  `CHANGELOG.md` and an annotated tag. The repo does not ship a package, but the
  artifact is the set of skills plus the evidence behind them, so the version
  names a claim: which skills, which cases, which measurements.
- Before cutting: `pdlc drift` and `pdlc preflight` green, `lint` and `selftest`
  green on `main`, and `docs/evals/coverage.md` updated. The `pdlc release` gate
  requires `package.json.version` and the matching entry in `CHANGELOG.md`; the
  tag push is a human gate.
- The move from B to A was a human gate on 2026-11-05, with `0.1.0` recorded
  retroactively for the three earlier milestones (the two matrices and the pdlc
  adoption). `pdlc release` creates a **lightweight** tag; every cut converts it
  to annotated (`git tag -d <v>` + `git tag -a <v> -m "<summary>"`) before the
  push — while the harness does not create an annotated tag, the conversion is a
  manual release step.
- `pdlc_version` is a **floor** (`>=1.9.0`), not an exact build: the harness is
  private and cuts several versions a day, and an exact pin made `preflight` fail
  on every cut without saying anything about compatibility. The floor names the
  oldest harness against which the policy was written; raising the floor is part
  of adopting a new harness capability, not of following releases. The floor
  rose from `>=1.0.0` to `>=1.4.0` on 2026-11-08 when adopting the
  `status: implemented` recorded on the land itself and the `Pdlc-Bookkeeping`
  trailer on manual commits to main during a wave; it rose from `>=1.4.0` to
  `>=1.9.0` on 2026-11-27 when adopting release horizons (milestones arrived in
  pdlc 1.9.0).

## Ways of working

- One spec per worker; the worker does not leave the worktree.
- The reviewer is read-only and returns APPROVE or REJECT with `file:line`
  findings.
- Push is a human gate; worktrees and branches stay local until a human decision.
- A policy change (this file) goes through retro and a human gate.
