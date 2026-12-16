---
id: SPEC-0131
title: Bootstrap baseline is characterized and a pure capability inventory is exposed
status: implemented
priority: P0
task: TASK-155
milestone: V2.2.0
capabilities:
  - pipeline
  - evals
created_at: 2026-12-16
updated_at: 2026-12-16
source_docs:
  - backlog/tasks/task-155 - bootstrap-characterize-the-baseline-and-expose-a-read-only-capability-inventory.md
  - docs/strategy/v2/bootstrap-capability-reference.md
  - docs/decisions/ADR-0004-bootstrap-observation-plan-boundary.md
  - docs/milestones/V2.2.0.md
  - docs/glossary.md
  - skills/bootstrap-project-harness/scripts/harness-state.mjs
  - skills/bootstrap-project-harness/scripts/harness-state.test.mjs
related_decisions:
  - ADR-0004
depends_on: []
blocks: []
files:
  - skills/bootstrap-project-harness/scripts/harness-state.mjs
  - skills/bootstrap-project-harness/scripts/harness-state-observation.test.mjs
  - skills/bootstrap-project-harness/scripts/fixtures/observation-baseline.json
  - docs/evals/bootstrap-baseline.md
  - docs/specs/active/SPEC-0131-bootstrap-baseline-inventory.md
tests:
  - node --test skills/bootstrap-project-harness/scripts/*.test.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/check-sensor-parity.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0131-bootstrap-baseline-inventory.md
---

# SPEC-0131: Bootstrap baseline is characterized and a pure capability inventory is exposed

> **M2 first slice (B0+B1, issue #49).** Groomed 2026-12-16 under active horizon
> `V2.2.0` (capabilities `pipeline`, `evals`). No paid draws, no write/apply
> path, no new dependency, and no silent change to the legacy collector
> contract. `ADR-0004` records the legacy-facade/pure-observation boundary.

## Purpose

`bootstrap-project-harness/scripts/harness-state.mjs` already answers a legacy
completeness question (`empty`, `project-no-harness`, `partial`, `complete`,
`ambiguous`, `conflict`) and runs a smoke check as part of that answer. M2
needs two different things before any planning or provisioning: a reproducible
baseline of what the current collector actually does (B0), and a versioned,
pure, read-only capability inventory (B1) that never executes repository
scripts, installs, writes or uses the network. This slice records the baseline
without fixing legacy behavior and adds the new observation contract beside the
unchanged legacy facade.

## Scope

- **F0 — reproducible baseline corpus and evidence.**
  - Add a compact checked-in fixture-definition JSON under
    `skills/bootstrap-project-harness/scripts/fixtures/observation-baseline.json`:
    each case has an id, short intent, deterministic file map (relative paths
    and contents; no repo writes) and frozen expected legacy/observation facts.
    Cases cover at least: `empty`, `project-no-harness`, `ts-complete`,
    `python-complete`, `ts-partial`, `competing-tools`, `conflicting-choices`,
    `ambiguous-stack`, `existing-docs`, and `python-runtime-unavailable`.
  - Materialize fixtures in system temporary directories from the JSON during
    tests; assert legacy `stateOf` state/code/selected fields and the pure
    observation golden snapshot for every case.
  - `docs/evals/bootstrap-baseline.md` records the pinned baseline commit/tool
    versions, exact commands/results, fixture matrix, file/dependency/line
    counts, known legacy defects/unknowns (including that legacy `stateOf`
    executes smoke commands), and explicitly marks unavailable historical
    measurements as `unknown` — no invented latency/rate claims and no new paid
    draws. Defects are recorded, not fixed.
- **F1 — pure versioned observation contract.**
  - Export `observe(root, { scope = "." } = {})` from
    `skills/bootstrap-project-harness/scripts/harness-state.mjs` and add CLI
    mode `node scripts/harness-state.mjs --json [--scope <relative-dir>] [dir]`.
  - Observation schema `schema_version: "1.0.0"` is deterministic and plain JS:
    `producer {name,version}`, `scope`, `readable`, `stack`, `markers {ts,python}`,
    `ambiguity` (or null), `profile` (TS runtime/package-manager/workspaces or
    null), ordered `capabilities` entries (`id`, `status`
    `present|partial|absent|conflict`, `providers[]` with
    `id/observed/configured/evidence[]`, `verification: "unknown"`,
    `enforcement: "unknown"`), `conflicts[]`, `unsupported[]` (e.g. yarn,
    tslint, husky, pre-commit, poetry/pdm/Pipfile, Python competing tools),
    and `unknowns[]` (`{code,detail}` e.g. unreadable scope, no stack markers,
    ambiguous stack). `Slot` stays only as legacy vocabulary; capabilities are
    named by meaningful ability.
  - `observe` is strictly pure read-only: reads files/manifests only, never
    spawns repository scripts/commands, installs, writes, or opens the network;
    marks verification/enforcement `unknown` everywhere. It must not judge
    activity readiness or modify fallback/template behavior.
  - Single scope root; multiple TS/Python markers are explicit ambiguity, never
    guessed. `--scope <relative-dir>` inspects one chosen component inside the
    root; absolute/escaping scopes are usage errors (exit 2) and missing or
    unreadable paths exit 64 with an explicit unreadable observation; `--json`
    exits 0 for any readable observation including gaps/conflicts. Invalid
    arguments/flags exit 2. No recursive monorepo map.
- **F2 — legacy compatibility and tests.**
  - Default `node scripts/harness-state.mjs [dir]` keeps the existing text
    output lines, state names, exit codes 0–5/64 and smoke behavior; export
    `stateOf`, `CODES`, `SLOTS`, `DEFAULT`, `REQUIRED`, `OPTIONAL`, `installPaths`,
    `detectStack`, `competingFor` unchanged.
  - Add `skills/bootstrap-project-harness/scripts/harness-state-observation.test.mjs`
    covering: every frozen fixture (legacy + observation goldens), JSON CLI
    determinism across repeated runs and differing temp roots, explicit
    ambiguity/conflicts/unsupported/unknowns, `--scope` success/escape/missing,
    exit codes, and a spy/mutation proof that observation does not spawn
    scripts or modify the tree (file listing/hash before and after; no repo
    writes; no network code).

**Blast radius.** `harness-state.mjs`, one new test file, one fixture JSON, one
evidence doc and this spec. No template, SKILL.md, controlled-language arm,
eval harness, gate/collector, pdlc or package change; no historical evidence
rewrite; no paid draws.

## Non-Goals

- Fixing legacy `stateOf` defects, changing smoke execution, or redefining
  `complete`/`partial` for existing consumers.
- Activity requirement selection, gaps, readiness or plans (B2/B4); no apply or
  write path (B5); no policy DSL, JSON Schema dependency, daemon, MCP/agent-host
  integration or network/install during inspect.
- Recursive monorepo topology or provider expansion (#35/B8); no template
  replacement; no SKILL.md update (legacy default instructions remain valid).
- Paid behavioral evaluation or claims about setup latency/first-task outcomes.

## Flow

1. Build the compact fixture-definition JSON and baseline evidence doc; record
   current legacy behavior/defects without changing `stateOf`.
2. Add pure `observe` and `--json`/`--scope` to `harness-state.mjs` alongside
   the unchanged legacy CLI; freeze observation snapshots in the fixture JSON.
3. Add tests for goldens, determinism, ambiguity/conflict/unknown/unsupported,
   scope/exit behavior, read-only/no-execution/no-mutation proof and legacy
   compatibility.
4. Run named gates; independent review; `pdlc verify` and local merge.

## Acceptance Criteria

1. `observation-baseline.json` defines the required deterministic fixture cases
   (including the ten named scenarios) and tests materialize them in temp dirs;
   `docs/evals/bootstrap-baseline.md` records pinned baseline commit/tool
   versions, exact commands/results, file/dependency/line counts, fixture
   legacy/observation outcomes and known defects/unknowns without invented
   metrics or paid draws.
2. `observe(root,{scope})` and `harness-state.mjs --json [--scope] [dir]`
   return the versioned deterministic `RepositoryObservation` with ordered
   capabilities/providers/evidence, distinct observed/configured/
   verification-unknown/enforcement-unknown fields, explicit markers,
   ambiguity, conflicts, unsupported and unknowns; no recursive monorepo map.
3. Pure observation never executes repo scripts/commands, writes, installs or
   opens the network; tests prove no tree mutation and no child-process/script
   invocation, and differing temp roots/repeats produce identical JSON.
4. Legacy default CLI text/exit/smoke behavior and existing exports remain
   unchanged; `--scope` accepts only safe relative paths (exit 2 otherwise),
   readable observations exit 0 under `--json`, unreadable paths exit 64;
   unknown/invalid flags exit 2.
5. `node --test skills/bootstrap-project-harness/scripts/*.test.mjs`,
   `validate-skills`, `eval.mjs check --root skills`, `check-sensor-parity`,
   `check-evidence` and `spec-check` pass; only files in this spec's scope
   change; no SKILL.md/controlled-language/history edits; no paid draws.

## Open Questions

- None blocking for B0+B1. B2 consumes `observe`/observation digest in its own
  spec; readiness/gaps and apply remain B4/B5.

## Prompt Notes

- Requirements: B0 frozen fixture JSON + baseline evidence doc; B1 pure
  `observe`/`--json`/`--scope` versioned deterministic observation; legacy
  facade unchanged; no scripts/installs/network/writes in observation; no
  paid draws.
- Entities: Capability, Provider, RepositoryObservation, Observation/evidence
  sources, scope/ambiguity/conflicts/unsupported/unknowns, legacy state/exit.
- Approach: fixture JSON + legacy characterization → pure observation beside
  legacy CLI → goldens/determinism/read-only tests → gates/review/merge.
- Structure: `skills/bootstrap-project-harness/scripts/harness-state.mjs`,
  `harness-state-observation.test.mjs`,
  `scripts/fixtures/observation-baseline.json`,
  `docs/evals/bootstrap-baseline.md`, this spec.
- Norms: stdlib-only Node ESM; deterministic JSON ordering; English; unknown
  never becomes a pass; no invented measurements.
- Safeguards: never change legacy `stateOf`/CLI text/exit/smoke; never execute
  repo scripts during observation; never write/install/network; never edit
  SKILL.md/templates/eval harness/history; no paid draws.
- Tests: bootstrap scripts tests, validate-skills, eval check, sensor parity,
  check-evidence, spec-check.

## Results

Implemented 2026-12-16 with no paid draws. Added the 10-case frozen
`observation-baseline.json` (compact file maps + extends/remove + legacy and
observation goldens), pure `observe(root,{scope})` plus `--json`/`--scope` CLI
and plain-JS observation contract in `harness-state.mjs` while keeping legacy
`stateOf`/text/exit/smoke unchanged; recorded baseline commit `a742e80`, tool
versions, matrix, counts and known defects/unknowns in
`docs/evals/bootstrap-baseline.md`. New observation tests cover goldens,
determinism across temp roots, explicit ambiguity/conflicts/unsupported/
unknowns, scope/exit behavior, no script execution/no tree mutation, and
Python runtime-unavailable legacy/pure parity. All 49 bootstrap script tests,
validate-skills, eval check, sensor parity, check-evidence and spec-check pass;
only declared files changed and no SKILL.md/controlled-language/history/E3 files
were touched.
