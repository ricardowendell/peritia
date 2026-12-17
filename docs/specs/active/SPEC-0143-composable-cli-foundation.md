---
id: SPEC-0143
title: A local composable Peritia CLI exposes eval list/check and skill lint without changing legacy scripts
status: implemented
priority: high
task: TASK-168
milestone: V2.7.0
capabilities:
  - pipeline
  - evals
profile: feature
created_at: 2026-12-16
updated_at: 2026-12-16
source_docs:
  - backlog/tasks/task-168 - cli-establish-a-composable-local-Peritia-CLI-for-eval-list-check-and-skill-lint.md
  - https://github.com/ricardowendell/peritia/issues/85
  - docs/milestones/V2.7.0.md
  - docs/strategy/v2/reconciliation.md
  - docs/evals/implementation-languages.md
  - docs/specs/active/SPEC-0125-typed-readiness-evaluator-spike.md
related_decisions: []
depends_on: []
blocks: []
files:
  - bin/peritia.mjs
  - package.json
  - scripts/lib/cli.test.mjs
  - docs/cli.md
  - docs/README.md
  - docs/evals/cli-foundation.md
  - docs/specs/active/SPEC-0143-composable-cli-foundation.md
tests:
  - node --test scripts/lib/cli.test.mjs
  - node bin/peritia.mjs --help
  - node bin/peritia.mjs eval check --root skills
  - node bin/peritia.mjs skill lint --root skills
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0143-composable-cli-foundation.md
  - node scripts/check-sensor-parity.mjs
---

# SPEC-0143: A local composable Peritia CLI exposes eval list/check and skill lint without changing legacy scripts

> **V2.7.0 / CLI0 (#85).** Groomed 2026-12-16 under active horizon `V2.7.0`
> (`pipeline`, `evals`). Local-enabling slice only: Node 24 ESM, no registry
> release, global install, new runtime, gate/policy change or paid draw.

## Purpose

Peritia has many top-level `scripts/*.mjs` entry points with different flags,
outputs and exit conventions. Before adding more interface surface, CLI0
inventories the current entry points/callers and exposes the three smallest
model-free operations through one local `peritia` command that forwards to the
existing scripts without changing their behavior.

## Scope

- **F0 — inventory, contract and migration map (`docs/cli.md`).** Inventory all
  29 current non-test top-level `scripts/*.mjs` entry points (including M3
  additions): purpose, classification (`public capability` / `maintainer-only` /
  `experiment`), callers (skills/docs/hooks/CI/package scripts/tests/users),
  current flags, stdout/stderr/exit codes, side effects, root resolution and any
  model/network access; record legacy behavior before modification. Define:
  - a short noun+verb contract (`peritia <noun> <verb>`, static dispatch table,
    stable command-specific `--help`, model-free `--version`/help, diagnostics on
    stderr, child stdout/stderr inherited unchanged, no ANSI/prompt in machine
    mode, child exit codes and signals preserved, unknown/unsupported usage exit
    2 without running a child);
  - explicit path/root semantics: `eval` forwards all trailing arguments to
    `scripts/eval.mjs` unchanged (`--root <path>` selects a root; omitted root
    preserves legacy installed-root discovery); `skill lint` requires exactly
    `--root <path>` and forwards it to `scripts/validate-skills.mjs`; relative
    paths resolve from the caller cwd exactly as the legacy scripts do; absolute
    paths work from outside the repo;
  - first command set only: `peritia eval list [skill]` (`--root`, `--case`,
    `--tag`, `--level`, `--json` forwarded), `peritia eval check [skill]`
    (`--root`, `--case`, `--tag`, `--json` forwarded), `peritia skill lint
    --root <path>`; unsupported eval subcommands (`run`/`compare`/`inspect`) and
    other CLI1–CLI4 surfaces return a clear exit-2 diagnostic, not a fake
    wrapper or JSON;
  - migration map keeping legacy scripts authoritative/unchanged and mapping
    later CLI1–CLI4 to #86–#89 without implementing them; document Node 24
    runtime (matching CI) and retained ESM/Node toolchain from SPEC-0125/#56 (no
    Rust rewrite).
- **F1 — local CLI entry point (`bin/peritia.mjs`, `package.json`).** Add one
  dependency-free executable Node ESM entry point with static dispatch:
  - `peritia --help`/`-h` and `<command> --help` print stable model-free help to
    stdout and exit 0; `--version`/`-v` prints `peritia <package.version>` from
    local metadata without invoking a child;
  - resolve legacy script paths relative to the bin file, spawn the current
    Node executable with an argv array (`spawn`, no shell, stdio inherit) so
    paths with spaces/quoting are not reinterpreted; preserve stdout/stderr,
    exit code and signal termination; no extra banners/logs/ANSI;
  - `skill lint` validates its small wrapper options (`--root <path>` required,
    non-empty value, no unknown/duplicate option) before forwarding; eval
    forwards trailing args to `eval.mjs list|check`, preserving legacy exit
    codes/errors for invalid flags/inputs; wrapper-only errors exit 2 with usage
    on stderr;
  - add local `package.json` `bin` mapping (`peritia` → `./bin/peritia.mjs`) and
    `engines: { "node": ">=24" }`; keep package name/version/private/scripts and
    every legacy script unchanged; no registry publishing/global install.
- **F2 — tests, consumer example and evidence.** Add `scripts/lib/cli.test.mjs`
  (node:test, temp fixtures, `spawnSync`) proving: help/version model-free and
  stdout-only; unknown root/noun/verb/option, missing `--root`/value and
  duplicate option exit 2 with stderr; direct-vs-CLI process parity (stdout,
  stderr, status) for `eval list --root skills --json`, `eval check --root
  skills`, `skill lint --root skills`, invalid-flag legacy exit parity; paths
  containing spaces; invocation from outside the repo with absolute root;
  nonzero legacy exit (broken skill root); `skill lint`/eval read-only behavior
  and source scan proving no model/network/paid call or shell in the wrapper;
  package bin/engines mapping. Document one real consumer example in
  `docs/cli.md` (maintainer/agent running local catalog discovery + validation
  from repo). Add `docs/evals/cli-foundation.md` with pinned files, exact
  commands/results, parity test counts and startup samples comparing legacy vs
  CLI over repeated invocations (report samples/median/p95 honestly; no general
  speedup claim). Add `docs/cli.md` to `docs/README.md` map.

## Non-Goals

- Registry/global install, package rename/publish, new runtime/dependency, Rust
  rewrite, generic CLI framework/engine or commands beyond CLI0.
- Changing `scripts/eval.mjs`, `validate-skills.mjs`, any legacy script flag/
  output/exit, package scripts, hooks, CI, skills, evals, docs gates, pdlc or
  review policy.
- CLI1 evidence/review commands, CLI2 full eval run/compare/inspect/economics,
  CLI3 bootstrap/spec operations, CLI4 profiles/activation or paid/model calls.
- New evidence schema, fake JSON for unverified operations or release tag.

## Acceptance Criteria

1. `docs/cli.md` inventories all 29 non-test top-level scripts with
   classification/callers/flags/stdout-stderr-exit/side effects/root/model-
   network notes; the noun+verb contract, root semantics, unsupported-command
   behavior and migration map are documented; no duplicate tool/schema.
2. `bin/peritia.mjs` is dependency-free Node 24 ESM with static dispatch for
   `eval list`, `eval check` and `skill lint --root <path>`, stable help and
   package-version output, no-shell argv forwarding preserving child stdout/
   stderr/exit/signal, wrapper errors exit 2, and `package.json` has the local
   bin/engines mapping with legacy name/scripts unchanged.
3. `scripts/lib/cli.test.mjs` proves model-free help/version, invalid
   commands/options/input, paths with spaces, outside-repo invocation,
   nonzero legacy exit parity, stdout/stderr separation, read-only/no
   model/network/shell behavior and exact legacy-vs-CLI parity for all three
   commands and at least one invalid legacy flag; all tests pass.
4. One real consumer example and startup samples are recorded in docs/evidence
   without a general speedup claim; `validate-skills`, `eval check`, `selftest`,
   `spec-check` and sensor parity stay green; only declared files change, no
   legacy script/gate/skill/paid/registry/policy change.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** preserve legacy scripts/behavior/exits; wrapper
  **MUST NOT** use shell, model, network, registry or broad CLI surface.
  **MUST** expose explicit root semantics and model-free help/version.
- Entities: CLI noun/verb, static dispatch, argv forwarding, legacy parity,
  root path, child exit/signal, consumer, startup sample.
- Approach: write inventory/contract first; implement bin/static dispatch and
  package mapping; add tests; run consumer/parity/startup samples/evidence.
- Structure: `bin/peritia.mjs`, `package.json`, `scripts/lib/cli.test.mjs`,
  `docs/cli.md`, `docs/README.md`, `docs/evals/cli-foundation.md`, this spec.
- Operations: inventory scripts; implement wrapper; test parity/failures; run
  gates/samples; record Results.
- Norms: Node 24 ESM, stdlib only, no ANSI/banner, Conventional Commits.
- Safeguards: **MUST NOT** edit legacy scripts, hooks, CI, package scripts,
  skills, evals/gates or publish/install; **MUST NOT** fake JSON or claim
  speedups from small samples.
- Tests: help/version, invalid usage, parity, spaces, outside repo, nonzero,
  no model/network/shell, package mapping.

## Results

Implemented 2026-12-16 with no paid draws, new dependencies, registry/global
install or legacy script/gate change. Added `docs/cli.md` inventory (29
non-test top-level scripts: 9 public, 10 maintainer-only, 10 experiment) with
callers/flags/IO/exit/side effects/root/model-network and noun+verb CLI contract,
root semantics and CLI0→CLI1–CLI4 migration map; linked it from `docs/README.md`.
Added dependency-free executable Node 24 ESM `bin/peritia.mjs` with static
dispatch for `eval list`, `eval check` and `skill lint --root <path>`, help/
package-version output, no-shell argv forwarding, inherited stdio, preserved
exits and signal re-raise; added local `package.json` bin/engines mapping
(name/version/scripts unchanged). Added 9 node:test parity/contract tests
(help/version, invalid usage/options/input, exact eval/lint parity, spaces,
outside-repo absolute roots, nonzero legacy exits, read-only/no model/network/
shell/write source scan, unchanged temp target tree, package/executable
checks). Added evidence
`docs/evals/cli-foundation.md` with pinned inputs, consumer example, exact
commands and startup samples (eval list median 85.7→115.8 ms, lint 68.5→97.5 ms,
check 3-run 5229.1→5395.4 ms; small samples, no speedup claim). Gates: 9 new
tests, 277 lib, 575 eval-lib, 90 bootstrap tests; validate-skills clear; eval
check 130 clean; sensor parity 2/2; spec-check ok. No legacy callers, scripts,
skills, paid eval, policy or release change.
