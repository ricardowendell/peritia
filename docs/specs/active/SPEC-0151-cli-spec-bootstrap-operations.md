---
id: SPEC-0151
title: The local Peritia CLI exposes read-only spec and bootstrap inspection operations over existing scripts
status: implemented
priority: high
task: TASK-173
milestone: V2.11.0
capabilities:
  - pipeline
  - evidence
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-173 - cli-expose-read-only-spec-and-bootstrap-inspection-operations-through-the-local-Peritia-CLI.md
  - https://github.com/ricardowendell/peritia/issues/88
  - docs/cli.md
  - docs/milestones/V2.11.0.md
  - docs/specs/active/SPEC-0143-composable-cli-foundation.md
  - docs/specs/active/SPEC-0149-cli-evidence-review.md
  - docs/specs/active/SPEC-0139-spec-contract-readiness.md
  - docs/specs/active/SPEC-0144-implementation-contract-prompt.md
  - docs/specs/active/SPEC-0145-implementation-receipt.md
  - docs/specs/active/SPEC-0147-decision-frontier-readiness.md
  - docs/specs/active/SPEC-0148-domain-projection.md
  - docs/specs/active/SPEC-0131-bootstrap-baseline-inventory.md
  - docs/specs/active/SPEC-0137-rust-bootstrap-profile.md
related_decisions: []
depends_on:
  - SPEC-0150-cli-evaluation-operations
  - SPEC-0143-composable-cli-foundation
  - SPEC-0149-cli-evidence-review
  - SPEC-0139-spec-contract-readiness
  - SPEC-0144-implementation-contract-prompt
  - SPEC-0145-implementation-receipt
  - SPEC-0147-decision-frontier-readiness
  - SPEC-0148-domain-projection
  - SPEC-0131-bootstrap-baseline-inventory
  - SPEC-0137-rust-bootstrap-profile
blocks: []
files:
  - docs/cli.md
  - bin/peritia.mjs
  - scripts/lib/cli.test.mjs
  - docs/evals/cli-spec-bootstrap.md
  - docs/specs/active/SPEC-0151-cli-spec-bootstrap-operations.md
tests:
  - node --test scripts/lib/cli.test.mjs
  - node --test scripts/lib/*.test.mjs
  - node --test skills/bootstrap-project-harness/scripts/*.test.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0151-cli-spec-bootstrap-operations.md
  - node scripts/check-sensor-parity.mjs
---

# SPEC-0151: The local Peritia CLI exposes read-only spec and bootstrap inspection operations over existing scripts

> **CLI3 read-only (#88), implemented for `V2.11.0` (`pipeline`, `evidence`).**
> One read-only static-dispatch slice over eight existing CLI entry points; no
> new schema, PDLC/workflow engine, write/apply command, policy change,
> dependency or paid/model draw. #88 stays open for the deferred authority/apply
> slice.

## Purpose

The V2.5, V2.8 and V2.9 helpers plus the bootstrap observer already expose
model-free, read-only spec/decision/implementation and harness inspection
operations as separate scripts, but they are not reachable through the
`peritia` noun+verb surface documented in `docs/cli.md`. CLI3 adds the static
dispatch/help and parity tests for the existing read-only operations while
keeping write/apply/authority operations out of this slice.

## User Outcome

A maintainer or agent can run the read-only spec, implementation, decision/
domain and bootstrap inspection operations through `peritia` with the same
outputs, exit codes, paths and read-only behavior as the legacy scripts, and can
see in `docs/cli.md` exactly which existing operations are wrapped, which
authority/write operations remain deferred, and that assessments are data, not
authorization.

## Scope

- **F0 — inventory, contracts and deferred authority (`docs/cli.md`).** Update
  `docs/cli.md` to CLI3:
  - document the eight commands and their forwarding targets:
    `peritia spec check [...]` → `scripts/spec-check.mjs [...]`,
    `peritia spec contract [...]` → `scripts/spec-contract.mjs [...]`,
    `peritia spec frontier [...]` → `scripts/decision-frontier.mjs [...]`,
    `peritia spec project [...]` → `scripts/domain-projection.mjs [...]`,
    `peritia implementation contract [...]` →
    `scripts/implementation-contract.mjs [...]`,
    `peritia implementation receipt [...]` →
    `scripts/implementation-receipt.mjs [...]`,
    `peritia bootstrap state --json [...]` →
    `skills/bootstrap-project-harness/scripts/harness-state.mjs [...]` (wrapper
    requires `--json`; legacy default text mode is not exposed),
    `peritia bootstrap rust [...]` →
    `skills/bootstrap-project-harness/scripts/bootstrap-rust.mjs [...]`;
  - record each wrapped script's verified flags, arguments, stdout/stderr,
    exit codes and path semantics without inventing aliases, stdin protocols,
    flags or a JSON wrapper: `spec check` (`--spec`, `--base`, `--json`; exit
    0/1/2), `spec contract` (`--spec`, `--json`; exit 0 for a valid projection
    including blocked/not-ready assessments, 2 for usage/read/malformed spec),
    `spec frontier` (`--frontier`, `--spec`, `--spec-id`, `--json`; exit 0/1/2),
    `spec project` (`--glossary` or `--domain`, `--consumer`, optional
    `--confirmed-by`/`--source`, `--json`; exit 0/1/2), `implementation
    contract` (`--spec`, `--prompt`, `--root`, `--json`, `--stamp`; exit 0/1/2;
    `--stamp` prints to stdout and never writes), `implementation receipt`
    (`--receipt`, `--context`, `--json`; exit 0/1/2), `bootstrap state` (`--json
    [--scope <relative-dir>] [dir]` only; wrapper requires `--json`; exit 0
    readable/64 unreadable; legacy default text mode is excluded because it can
    execute repository smoke commands such as `just smoke` or `py_compile`) and
    `bootstrap rust` (`[--json] [--plan] [--activity <activity>] [dir]`; exit
    0/2/64; `--plan` is plan-only/read-only);
  - record the **cwd/git-root semantics**: legacy `spec check` derives the
    repository root from the caller's current directory (git), and `--base`
    reads that repo's diff; absolute paths work for reading a spec but invoking
    `spec check` from outside a git repository/valid cwd preserves the legacy
    error rather than being silently reinterpreted. Other scripts resolve paths
    from the caller cwd exactly as legacy; bootstrap script paths are resolved
    relative to the `peritia` entry point in the checkout;
  - distinguish assessment data from authority: spec contracts/readiness,
    receipt validation, frontier/domain projection, bootstrap state/Rust plans
    are read-only assessments/observations, never merge/execution approval,
    policy change or write authority; the wrapper adds no trust, writes, model
    or network;
  - state explicitly what remains deferred: bootstrap `apply` and adapters for
    pure-module `bootstrap-plan`/`bootstrap-readiness`/`bootstrap-operational`
    (no existing CLI entry point), `adr-transaction --apply` and any
    approval/stale-plan authority operation; #88 stays open for a later slice
    only when an existing authority contract/CLI is exposed. Update the
    migration map (`CLI3` marks this read-only slice shipped; CLI4 remains
    later) and consumer examples.
- **F1 — static dispatch/help extension (`bin/peritia.mjs`).**
  - add static dispatch entries and wrapper-owned model-free help for the new
    nouns/verbs: `spec check`, `spec contract`, `spec frontier`, `spec project`,
    `implementation contract`, `implementation receipt`, `bootstrap state`,
    `bootstrap rust`; update root help and noun-level help;
  - forward argv arrays unchanged to the resolved legacy script paths (no
    shell, string interpolation, flag rewriting or JSON wrapper); inherit child
    stdio and preserve child exit codes and signals; a child failure prints no
    wrapper banner;
  - for `bootstrap state`, require `--json` at the wrapper before forwarding:
    when `--json` is absent, print a wrapper diagnostic to stderr and exit 2
    without starting a child; when present, forward `--json`, `--scope` and the
    optional `dir` unchanged (legacy validation/exit stays legacy); do not
    expose or execute legacy default text smoke mode through the wrapper;
  - unknown nouns/verbs still fail with wrapper exit 2 on stderr without
    starting a child; unknown options/arguments are forwarded to the legacy
    script and preserve its validation, stderr and exit code (including 64);
  - keep the wrapper's imports limited to its existing Node stdlib modules
    (`node:child_process`, `node:fs`, `node:path`, `node:url`); the wrapper
    itself performs no writes, model invocation, network access, shell or
    authority granting.
- **F2 — tests, evidence and dogfooding.**
  - extend `scripts/lib/cli.test.mjs`: help/version cases for all new nouns and
    verbs; wrapper-invalid usage cases for unknown nouns/verbs; keep existing
    CLI0/CLI1 tests green;
  - add exact legacy parity tests (status, stdout, stderr) using existing
    frozen fixtures/temp fixtures:
    - `spec check` on a clean spec (exit 0), a temp violation spec (exit 1),
      missing/invalid option/unreadable input (exit 2), `--json` parity and
      read-only target snapshot; verify cwd/git-root behavior including the
      legacy error outside a git repository;
    - `spec contract` on ready and blocked/unknown/malformed temp specs
      (`--json` parity; blocked/not-ready is exit-0 data, malformed/read error
      exit 2);
    - `spec frontier` on fixture frontier/spec inputs including unresolved
      blocker and `--json`; `spec project` on fixture glossary/domain inputs
      including accepted-only projection and `--json`;
    - `implementation contract` on fixture spec/prompt pairs including valid,
      stale/lost-obligation/unauthorized-exception findings, exit 0/1/2 parity
      and `--stamp` stdout parity with no file write;
    - `implementation receipt` on fixture receipt/context pairs including valid,
      fabricated/missing-evidence findings, exit 0/1/2 parity;
    - `bootstrap state` on temp fixtures with `--json` (including `--scope` and
      readable/unreadable exit 0/64) plus wrapper rejection exit 2 without a
      child when `--json` is missing; do not invoke legacy default text smoke
      mode; `bootstrap rust` on a temp Cargo fixture in default/`--json`/
      `--plan` modes and unreadable dir exit 64; prove target trees are
      unchanged/read-only;
  - cover paths with spaces and invocation from outside the repo where legacy
    supports it; retain source-scan tests proving no writes/model/network/shell
    and unchanged imports; ensure no real model/network/write operation.
  - add `docs/evals/cli-spec-bootstrap.md` with pinned inputs, exact commands
    and results/test counts, fixture decision tables, assessment-not-authority
    boundaries, consumer example and deferred-scope limitations.

## Non-Goals

- Bootstrap `apply`, `bootstrap-plan`/`bootstrap-readiness`/
  `bootstrap-operational` adapters or any new CLI input/schema for them;
  `adr-transaction --apply` or any write/approval/stale-plan authority
  operation; a new PDLC, workflow engine, decision store, policy engine or
  automatic policy change.
- Changing legacy scripts, their flags/outputs/exits/read-only behavior,
  fixtures, skills, evals/gates, hooks/CI, package scripts or pdlc/review
  policy; exposing legacy `harness-state` default text smoke execution
  (`just smoke`, `node --check`, `python3 -m py_compile`) through the wrapper.
- New schemas, aliases, JSON wrappers, stdin protocols, trust/approval grants,
  paid/model/network calls, dependencies, registry/global install, new runtime,
  CLI4/profile commands or release tag.

## Flow

1. Inventory each existing read-only script's verified flags/stdio/exit/path
   semantics and deferred authority operations; update `docs/cli.md` first.
2. Extend `bin/peritia.mjs` static dispatch/help for the eight commands without
   changing legacy behavior.
3. Add parity/negative/read-only/source-scan tests and evidence; run the gates.
4. Dogfood the commands over frozen fixtures and a consumer example; make no
   write, model/network call or authority claim.

## Acceptance Criteria

1. `docs/cli.md` records CLI3 status, the eight wrapped read-only commands and
   verified legacy scripts/flags/stdio/exit/root-cwd semantics, the
   assessment-not-authority boundary, the cwd/git-root behavior of `spec check`,
   the `--json`-only `bootstrap state` wrapper requirement with legacy text
   smoke excluded, plan-only behavior of `bootstrap rust --plan`, consumer
   examples and the explicitly deferred apply/authority operations.
2. `bin/peritia.mjs` statically dispatches the eight commands with
   wrapper-owned model-free help and unchanged argv forwarding (no shell/flag
   rewriting/JSON wrapper), inherited stdio and preserved exits/signals;
   `bootstrap state` rejects missing `--json` with exit 2 without a child while
   supported `--json`/`--scope`/`dir` forwarding preserves legacy exits
   including 64; unsupported wrapper usage exits 2 without starting a child,
   forwarded legacy errors preserve legacy exits/stderr; source scan proves no
   writes/model/network/shell and existing imports only.
3. `scripts/lib/cli.test.mjs` proves exact legacy parity across spec-contract,
   implementation-contract, implementation-receipt, decision-frontier and
   domain-projection fixtures/temp inputs and bootstrap state/rust fixtures;
   blocked/unknown assessments, stale/invalid findings, `--stamp` no-write,
   missing-`--json` wrapper rejection, `--json`/`--scope`/exit-64 parity, paths
   with spaces/outside repo where allowed, unchanged read-only targets,
   help/version and source scan are covered; all existing CLI0/CLI1 tests
   remain green.
4. `docs/evals/cli-spec-bootstrap.md` records exact commands/results, fixture
   decisions, assessment boundaries, deferred scope and limitations; all
   listed gates pass with only declared files changed and no legacy/schema/
   policy/authority/paid/tag change.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** expose only the eight existing read-only commands
  through static argv forwarding with exact legacy flags/stdout/stderr/exit/
  signal preservation and no shell/flag rewriting/JSON wrapper, limiting
  `bootstrap state` to the `--json` observation interface (wrapper requires
  `--json`, missing exits 2 without a child) and excluding legacy default text
  smoke mode. **MUST NOT**
  add write/apply/authority behavior, adapters for pure module-only helpers,
  schemas, aliases, policy/PDLC changes or model/network calls; keep the
  wrapper no-write/model/network/shell. **SHOULD** document assessment-vs-
  authority, `spec check` cwd/git-root semantics, bootstrap plan-only scope,
  deferred operations and dogfooding over existing fixtures.
- Entities: eight CLI3 read-only commands; SpecContract/SpecReadinessReport,
  ImplementationContract, Implementation receipt, DecisionFrontier/Open
  QuestionSet, domain projection, RepositoryObservation/harness state, Rust
  profile/plan; legacy parity; assessment vs authority; deferred apply slice.
- Approach: inventory/update docs first, extend static dispatch/help, add
  fixture parity/negative/read-only tests and evidence.
- Structure: `docs/cli.md`, `bin/peritia.mjs`, `scripts/lib/cli.test.mjs`,
  `docs/evals/cli-spec-bootstrap.md`, this spec.
- Operations: inventory contracts/deferrals; add dispatch/help; run parity tests
  over fixtures/temp inputs; dogfood; write evidence; run gates.
- Norms: Node 24 ESM stdlib only, no ANSI/banner, deterministic temp fixtures,
  exact fixture paths, Conventional Commits, English docs, no new schema.
- Safeguards: **MUST NOT** modify legacy scripts/fixtures/skills/evals/policy,
  add apply/write operations or authority, hide legacy errors/outputs, or call
  a model/network; preserve read-only target trees; no fake JSON/trust.
- Tests: `node --test scripts/lib/cli.test.mjs`, full lib/bootstrap tests,
  `node scripts/validate-skills.mjs --root skills`,
  `node scripts/eval.mjs check --root skills`, spec-check on this spec, sensor
  parity.

## Results

Implemented 2026-12-17 in the `pdlc/SPEC-0151-cli-spec-bootstrap-operations`
worktree without changing legacy scripts, fixtures, schemas, policy,
authority/apply behavior or any paid/model draw.

- `docs/cli.md` now records CLI3 read-only status and the eight commands
  (`spec check/contract/frontier/project`, `implementation contract/receipt`,
  `bootstrap state --json`, `bootstrap rust`) with verified legacy flags,
  stdio, exits, path/cwd semantics, `spec check` git-root behavior, `--json`-only
  `bootstrap state` (legacy default text smoke excluded), plan-only
  `bootstrap rust --plan`, assessment-not-authority boundaries, deferred
  authority/apply operations, consumer examples, updated helper note and
  migration map.
- `bin/peritia.mjs` statically dispatches all eight commands with wrapper-owned
  model-free help, unchanged argv forwarding (no shell/flag rewriting/JSON
  wrapper), inherited stdio, preserved exits/signals including 64, unsupported
  nouns/verbs exit 2 without a child, wrapper-owned `bootstrap state --json`
  requirement (missing exits 2 without a child), and only the existing four
  Node imports/no write/model/network/shell behavior.
- `scripts/lib/cli.test.mjs` now has 19 tests (14 prior CLI0/CLI1 + 3 CLI2 + 2
  CLI3): exact legacy parity over spec-contract/spec-check/frontier/domain,
  implementation-contract (`--stamp` no-write)/receipt fixtures (valid, stale,
  missing dependency, unauthorized exception, lost obligation, fabricated/
  missing/invalid/unverified evidence), blocked/unknown/malformed spec cases,
  frontier unresolved-blocker readiness bridge, bootstrap state
  `--json`/`--scope`/exit-64 and missing-`--json` rejection, bootstrap rust
  default/`--json`/`--plan`/exit-64, paths with spaces/outside repo where
  allowed, unchanged read-only targets, help/version and source scan; all
  existing tests remain green.
- `docs/evals/cli-spec-bootstrap.md` records pinned inputs, exact commands and
  results, fixture decision table, consumer dogfooding and deferred-scope
  limitations.
- Gates: 19 CLI tests, 319 lib tests, 575 eval-lib tests, 90 bootstrap tests,
  validate-skills clear (18 SKILL.md), eval check 135 cases (133 runnable/2
  manual/133 fixtures) no findings, sensor parity 2/2, spec-check exit 0 with
  only expected `depends_on-asymmetric` warnings. No paid draw, real model/
  network call, new schema, legacy script change, authority/apply operation,
  policy change or tag.
