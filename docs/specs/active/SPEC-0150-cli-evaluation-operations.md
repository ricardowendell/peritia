---
id: SPEC-0150
title: The local Peritia CLI exposes eval run/compare/inspect and economics operations with explicit paid boundaries
status: implemented
priority: high
task: TASK-172
milestone: V2.11.0
capabilities:
  - pipeline
  - evals
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-172 - cli-expose-eval-run-compare-inspect-and-economics-through-the-local-Peritia-CLI.md
  - https://github.com/ricardowendell/peritia/issues/87
  - docs/cli.md
  - docs/milestones/V2.11.0.md
  - docs/specs/active/SPEC-0143-composable-cli-foundation.md
  - docs/specs/active/SPEC-0149-cli-evidence-review.md
  - docs/specs/active/SPEC-0122-evaluation-economics-audit.md
  - docs/evals/evaluation-economics.md
related_decisions: []
depends_on:
  - SPEC-0143-composable-cli-foundation
  - SPEC-0149-cli-evidence-review
  - SPEC-0122-evaluation-economics-audit
blocks:
  - SPEC-0151-cli-spec-bootstrap-operations
files:
  - docs/cli.md
  - bin/peritia.mjs
  - scripts/lib/cli.test.mjs
  - docs/evals/cli-evaluation-operations.md
  - docs/specs/active/SPEC-0150-cli-evaluation-operations.md
tests:
  - node --test scripts/lib/cli.test.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0150-cli-evaluation-operations.md
  - node scripts/check-sensor-parity.mjs
---

# SPEC-0150: The local Peritia CLI exposes eval run/compare/inspect and economics operations with explicit paid boundaries

> **CLI2 (#87), implemented for `V2.11.0` (`pipeline`, `evals`).** Extends only
> the static dispatch/help table in `bin/peritia.mjs` over `scripts/eval.mjs`
> and `scripts/audit-eval-economics.mjs`; no runner, economics, store, policy or
> schema change and no paid draw in tests.

## Purpose

`docs/cli.md` currently exposes only the model-free CLI0 commands
(`eval list`, `eval check`, `skill lint`) and the CLI1 review/evidence
operations. `scripts/eval.mjs` already owns `run`, `compare` and `inspect`, and
`scripts/audit-eval-economics.mjs` owns the model-free evaluation-economics
audit, but they remain separate entry points with different flag conventions.
CLI2 forwards those existing operations through the same local `peritia`
entry point without duplicating the runner, changing artifacts, or hiding which
operations can call a paid model.

## User Outcome

A maintainer or agent can invoke `peritia eval run|compare|inspect` and
`peritia eval economics` from one local checkout and get the same stdout,
stderr, exit status, signal behavior, artifacts and flag semantics as the
legacy scripts, while `docs/cli.md` clearly separates model-free operations
from explicit paid/model operations and records the existing cost/unknown
boundary without claiming new cost aggregation.

## Scope

- **F0 — inventory, paid boundary and cost/unknown documentation
  (`docs/cli.md`).** Update `docs/cli.md` to CLI2:
  - document the four commands and their forwarding targets:
    `peritia eval run [...]` → `scripts/eval.mjs run [...]`,
    `peritia eval compare [...]` → `scripts/eval.mjs compare [...]`,
    `peritia eval inspect [...]` → `scripts/eval.mjs inspect [...]`,
    `peritia eval economics [...]` → `scripts/audit-eval-economics.mjs [...]`;
  - record the verified legacy flags/arguments, stdout/stderr/exit/signal
    contracts and root/path semantics copied from the legacy scripts rather
    than inventing aliases, flags or a JSON wrapper: `run` accepts its existing
    flags (including `--root`, `--model`, `--agent`, `--case`, `--tag`,
    `--level`, `--timeout`, `--stall-seconds`, `--judge`, `--judge-threshold`,
    `--json`, `--verbose`, `--resume`, `--repeat`, `--min-pass`, `--stop`,
    `--concurrency`, `--arm`); `compare` accepts its existing flags
    (`--root`, `--model`, `--agent`, `--case`, `--tag`, `--level`, `--timeout`,
    `--stall-seconds`, `--judge`, `--judge-threshold`, `--json`, `--verbose`,
    `--repeat`, `--min-pass`, `--stop`, `--concurrency`, `--against`,
    `--refresh`) for `<skill> <n>` and only `--json` for the two-run-directory
    regression diff; `inspect` accepts its existing flags (`--root`, `--skill`,
    `--case`, `--json`, `--verbose`, `--judge`, `--judge-threshold`, `--dir`,
    `--replay`, `--leaks`, `--all`, `--changed`, `--host-root`); `economics`
    accepts `--store <dir>`, `--json`, `--help`;
  - define the boundary explicitly: `eval run` and `eval compare <skill> <n>`
    are **explicit paid/model operations** whose model/auth/isolation/resume/
    cache/early-stop/execution-and-grading-identity behavior is inherited from
    `scripts/eval.mjs`; `eval run --level smoke` is staging-only in the legacy
    script and does not call a model; `eval compare <run-dir-a> <run-dir-b>` is
    the model-free run-directory regression diff; `eval inspect` status,
    `--replay` and `--leaks` are model-free, while `inspect --judge` is an
    explicit model operation only when requested; `eval economics` is a
    model-free, read-only audit over stored eval runs (default store
    `~/.local/share/opencode/evals/runs`, missing store is an audit finding
    with exit 0);
  - record the cost/unknown limitation without changing behavior: legacy
    run/compare JSON artifacts record per-draw `execution.cost` and token data,
    the legacy text scorecard displays clean tokens median and duration rather
    than a cost aggregate, and the economics audit aggregates recorded tokens
    and timing while phases and cache lookup telemetry remain `unknown`; CLI2
    adds no cost aggregation, pricing, estimation or undocumented unknown-to-
    zero conversion;
  - update help/command tables, consumer examples and the migration map
    (`CLI2` marks this slice shipped, CLI3/CLI4 remain later), and state that
    the wrapper adds no shell, flag rewriting, JSON wrapping, trust, approval or
    merge authority.
- **F1 — static dispatch/help extension (`bin/peritia.mjs`).**
  - extend the static table and wrapper-owned help for the root command,
    `eval`, and the new verbs `eval run`, `eval compare`, `eval inspect`,
    `eval economics`; help/version remain model-free stdout output; keep
    existing CLI0/CLI1 commands and help working;
  - dispatch `eval run|compare|inspect` to `scripts/eval.mjs` with the verb and
    remaining argv unchanged (`run`/`compare`/`inspect` only; do not re-parse
    or rewrite legacy flags), and dispatch `eval economics` to
    `scripts/audit-eval-economics.mjs` with the remaining argv unchanged;
  - inherit child stdio, preserve child exit codes and re-raise child signals;
    a child failure prints no wrapper banner; unsupported eval verbs and
    unsupported nouns still fail with wrapper exit 2 on stderr without starting
    a child; unknown options are forwarded to the legacy script and preserve
    its validation, stderr and exit code (including exit 2 usage and exit 1
    findings/regressions);
  - keep the wrapper's imports limited to its existing Node stdlib modules
    (`node:child_process`, `node:fs`, `node:path`, `node:url`); the wrapper
    itself performs no writes, model invocation, network access or shell.
- **F2 — tests, evidence and dogfooding.**
  - update `scripts/lib/cli.test.mjs` for the new command surface: replace the
    CLI0/CLI1 expectations that `eval run/compare/inspect` are unsupported
    wrapper usage; add help/version cases for all new commands and invalid
    wrapper usage cases for unknown eval verbs/nouns; keep existing CLI0/CLI1
    tests green;
  - add process-level parity tests (status, stdout, stderr) against the legacy
    scripts for model-free paths:
    - `eval inspect` on isolated synthetic run directories (stored status text
      and `--json`, `--replay`, `--replay --changed`, `--leaks`) with no model;
    - `eval compare <run-dir-a> <run-dir-b>` text and `--json` regression diff
      (exit 0/1 parity) on synthetic run directories;
    - `eval economics --store <temp-store> --json` and text mode for missing,
      empty and synthetic stores (exit 0/2 parity), asserting the store tree is
      unchanged;
  - add model-free paid-code-path coverage with a temporary-`PATH` `opencode`
    stub executable (handles `auth list`/`models` as the legacy probe expects
    and emits controlled stream JSONL for a temp fixture; no real provider,
    network or model call): `eval run` on a temp skill root with an isolated
    temp `HOME`, `eval compare <skill> <n>`, reuse/resume cache behavior where
    the legacy runner reuses stored draws, and `eval inspect --replay` on the
    resulting artifacts; assert wrapper/legacy parity, artifact shape and that
    tests never reach a real provider; test invalid-input parity (missing
    args, unknown flags, unreadable run directory, invalid store) without
    starting a model;
  - cover paths with spaces and invocation from outside the repository with
    absolute paths as the legacy scripts allow; snapshot temp target trees to
    prove read-only `inspect`/`economics` unchanged; retain a source-scan test
    proving the wrapper has no writes/model/network/shell and unchanged
    imports;
  - add `docs/evals/cli-evaluation-operations.md` with pinned inputs, exact
    commands and observed results/test counts, the model-free vs paid boundary,
    the temp-stub test scope, fixture/artifact parity, a real consumer example
    and limitations (no new cost aggregation/schema/runner/economics/policy,
    no paid draw, no behavioral or efficiency claim).

## Non-Goals

- Changing `scripts/eval.mjs`, `scripts/lib/evals/*`,
  `scripts/audit-eval-economics.mjs`, `scripts/lib/eval-economics.mjs`, eval
  fixtures/corpus, stored runs/store schema, assertions/matchers, isolation,
  caching, scheduling, early stopping, resume or run artifact formats.
- Adding new eval commands/flags, new economics analysis/cost aggregation,
  pricing, unknown-to-zero conversion, automatic model/paid invocation,
  network access, a parallel evaluator or a new schema/wrapper protocol.
- Running any real paid/model draw in tests, CI, wrapper or evidence; claiming
  behavioral, efficiency or cost improvements from this interface slice.
- Editing skills, gates, hooks, pdlc/review policy, legacy script outputs or
  exits; CLI3/CLI4 commands (spec/bootstrap collection or profiles/activation);
  registry/global install, dependencies, new runtime or release tag.

## Flow

1. Inventory the existing `eval.mjs` run/compare/inspect and
   `audit-eval-economics.mjs` contracts, including the paid/model boundary and
   recorded cost/unknown fields; update `docs/cli.md` first.
2. Extend `bin/peritia.mjs` static dispatch/help with the four commands and
   preserve forwarding/stdio/exit/signal behavior.
3. Add parity, paid-code-path stub, invalid-input, path, read-only and source-
   scan tests; run the gates; record exact commands/results and limitations in
   `docs/evals/cli-evaluation-operations.md`.
4. Dogfood the CLI over synthetic model-free artifacts and a real consumer
   example; make no paid draw or cost/behavioral claim.

## Acceptance Criteria

1. `docs/cli.md` records CLI2 status, the four wrapped commands and verified
   legacy scripts/flags/stdio/exit/root semantics, the explicit paid-vs-
   model-free boundary (including `inspect --judge` and `run --level smoke`),
   the recorded cost/unknown limitation with no new cost-reporting claim, a
   consumer example and the updated migration map.
2. `bin/peritia.mjs` statically dispatches `eval run`, `eval compare`,
   `eval inspect` to `scripts/eval.mjs` and `eval economics` to
   `scripts/audit-eval-economics.mjs` with wrapper-owned model-free help,
   unchanged argv forwarding (no shell/flag rewriting/JSON wrapper), inherited
   stdio and preserved exits/signals; unsupported wrapper usage exits 2 without
   starting a child, while forwarded legacy errors preserve legacy exits/stderr;
   source scan proves no writes/model/network/shell and existing imports only.
3. `scripts/lib/cli.test.mjs` proves exact legacy parity on model-free run
   artifacts/economics/inspect/compare-diff paths, model-free paid-code-path
   coverage through a temp-`PATH` `opencode` stub including run artifacts and
   cache/resume/replay behavior, invalid-input parity, paths with spaces/outside
   repo, unchanged read-only targets, help/version and source scan; all
   existing CLI0/CLI1 tests remain green and no test calls a real model or
   network.
4. `docs/evals/cli-evaluation-operations.md` records exact commands/results,
   parity and stub-test scope, consumer dogfooding and limitations; all listed
   gates pass with only declared files changed and no runner/economics/schema/
   policy/paid/tag change.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** preserve legacy `eval run/compare/inspect` and
  `audit-eval-economics` flags, outputs, exits/signals, artifacts, identity and
  paid/model boundaries without new runner/economics logic, schemas, aliases or
  flag rewriting. **MUST** make model-free operations never trigger paid calls
  and keep paid operations explicit. **MUST NOT** add cost aggregation, change
  legacy scripts/store/economics/tests' target outputs beyond the declared CLI
  files, add dependencies, run paid draws or claim behavioral/efficiency
  improvements. **SHOULD** cover the four commands, paid boundaries, paths,
  read-only guarantees and a real consumer example in docs/tests/evidence.
- Entities: CLI2 noun+verb commands, `eval.mjs` run/compare/inspect, run
  artifacts (`manifest.json`, case results, transcripts), run-directory
  regression diff, paid/model operation boundary, `audit-eval-economics`
  report, recorded `execution.cost`/tokens and explicit unknowns, legacy
  stdout/stderr/exit/signal parity.
- Approach: inventory/update docs first, then extend static dispatch/help,
  then parity and temp-`opencode`-stub tests/evidence; no new runtime logic.
- Structure: `docs/cli.md`, `bin/peritia.mjs`, `scripts/lib/cli.test.mjs`,
  `docs/evals/cli-evaluation-operations.md`, this spec.
- Operations: record legacy contracts and cost/unknown boundary; add dispatch
  and help; implement temp-PATH stub harness and parity/read-only tests;
  dogfood; write evidence; run gates.
- Norms: Node 24 ESM stdlib only, no ANSI/banner, deterministic temp fixtures,
  fixed env/HOME in tests, Conventional Commits, English docs, no new schema.
- Safeguards: **MUST NOT** edit legacy `scripts/eval.mjs`, `scripts/lib/evals/*`,
  `scripts/audit-eval-economics.mjs`, `scripts/lib/eval-economics.mjs`, eval
  corpus/fixtures, stored runs, gates/policy or skills; wrapper grants no
  trust/approval/merge; no real model/network or paid budget use; tests use
  stub only; no raw transcript commit or fake cost inference.
- Tests: `node --test scripts/lib/cli.test.mjs`, full lib tests,
  `node scripts/validate-skills.mjs --root skills`,
  `node scripts/eval.mjs check --root skills`, spec-check on this spec,
  sensor parity.

## Results

Implemented 2026-12-17 in the `pdlc/SPEC-0150-cli-evaluation-operations`
worktree without changing legacy scripts, the eval runner/economics logic,
schemas, fixtures, policy, dependencies or paid/model calls.

- `docs/cli.md` now records CLI2 status and the four commands
  (`eval run|compare|inspect|economics`) with verified legacy flags, stdio,
  exits, root/path semantics, the explicit paid/model-vs-model-free boundary
  (including staging-only `run --level smoke` and explicit `inspect --judge`),
  the recorded cost/unknown limitation (no new cost aggregate), consumer
  examples and updated migration map.
- `bin/peritia.mjs` statically dispatches `eval run|compare|inspect` to
  `scripts/eval.mjs` and `eval economics` to `scripts/audit-eval-economics.mjs`
  with wrapper-owned model-free help for all new verbs, unchanged argv
  forwarding (no shell/flag rewriting/JSON wrapper), inherited stdio,
  preserved exits/signals, wrapper exit 2 for unsupported verbs without a child
  and only the existing four Node imports/no write/model/network/shell behavior.
- `scripts/lib/cli.test.mjs` now has 17 tests (14 prior CLI0/CLI1 green plus 3
  CLI2 tests): exact legacy parity on model-free `inspect`
  text/JSON/`--leaks`/`--replay`, run-directory `compare` text/JSON and
  `economics` store/missing-store paths with spaces/outside repo and unchanged
  read-only trees; temp-`PATH` `opencode`-stub tests for paid-code `run`,
  `compare`, artifacts (`execution.cost` 0.25/tokens), resume reuse, cache
  reuse and replay; invalid-input exit 2 parity with no stub spawn; source
  scan. Updated the obsolete CLI0 expectation that `eval run/compare/inspect`
  were unsupported wrapper verbs.
- `docs/evals/cli-evaluation-operations.md` records pinned inputs, exact
  commands/results, parity/stub scope, local-store economics snapshot,
  consumer examples and limitations.
- Gates: 17 CLI tests, 317 lib tests, validate-skills clear (18 SKILL.md), eval
  check 135 cases (133 runnable/2 manual/133 fixtures) no findings, sensor
  parity 2/2, spec-check exit 0 with only expected `depends_on-asymmetric`
  warnings. No paid draw, real model/network call, new schema, cost aggregate,
  legacy script change, policy change or tag.
