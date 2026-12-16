---
id: SPEC-0137
title: A Rust bootstrap profile detects Cargo workspaces and crates and adds only missing harness pieces
status: implemented
priority: P2
task: TASK-160
milestone: V2.4.0
capabilities:
  - pipeline
  - evals
created_at: 2026-12-16
updated_at: 2026-12-16
source_docs:
  - backlog/tasks/task-160 - bootstrap-add-a-Rust-harness-profile.md
  - docs/strategy/v2/bootstrap-capability-reference.md
  - docs/decisions/ADR-0004-bootstrap-observation-plan-boundary.md
  - docs/milestones/V2.4.0.md
  - docs/glossary.md
  - docs/specs/active/SPEC-0133-progressive-documentation.md
related_decisions:
  - ADR-0004
depends_on: []
blocks: []
files:
  - skills/bootstrap-project-harness/scripts/bootstrap-rust.mjs
  - skills/bootstrap-project-harness/scripts/bootstrap-rust.test.mjs
  - skills/bootstrap-project-harness/scripts/fixtures/rust-baseline.json
  - skills/bootstrap-project-harness/scripts/template-parity.test.mjs
  - skills/bootstrap-project-harness/scripts/harness-state.mjs
  - skills/bootstrap-project-harness/templates/rust/rust-toolchain.toml.template
  - skills/bootstrap-project-harness/templates/rust/justfile.template
  - skills/bootstrap-project-harness/templates/rust/deny.toml.template
  - skills/bootstrap-project-harness/templates/rust/.github/workflows/ci.yml.template
  - skills/bootstrap-project-harness/references/rust.md
  - skills/bootstrap-project-harness/SKILL.md
  - docs/analysis/controlled-language/arms/10-bootstrap-project-harness-15.json
  - docs/evals/controlled-language.md
  - scripts/lib/controlled-language-screen.test.mjs
  - evals/bootstrap-project-harness/cases.md
  - evals/bootstrap-project-harness/fixtures/24/Cargo.toml
  - evals/bootstrap-project-harness/fixtures/24/src/lib.rs
  - docs/evals/coverage.md
  - docs/evals/bootstrap-rust.md
  - docs/specs/active/SPEC-0137-rust-bootstrap-profile.md
tests:
  - node --test skills/bootstrap-project-harness/scripts/*.test.mjs
  - node --test scripts/lib/controlled-language.test.mjs
  - node --test scripts/lib/controlled-language-screen.test.mjs
  - node scripts/check-controlled-language.mjs docs/analysis/controlled-language
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/check-sensor-parity.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0137-rust-bootstrap-profile.md
---

# SPEC-0137: A Rust bootstrap profile detects Cargo workspaces and crates and adds only missing harness pieces

> **M2 completion B8/Rust profile (issue #35).** Groomed 2026-12-16 under active
> horizon `V2.4.0` (capabilities `pipeline`, `evals`), after B5/B6 merged. Pure
> detection/planning plus additive Rust templates, SKILL/reference guidance,
> controlled-language refresh and a staged deterministic eval case; no installs,
> no forced nightly, no optional sensor as required gate, no paid draws, no
> TypeScript/Python behavior changes.

## Purpose

`bootstrap-project-harness` covers TypeScript/Node and Python only. Issue #35
asks for a Rust profile that recognises a Cargo workspace or single crate,
preserves existing toolchain/justfile/hook/CI choices, adds only missing
template-backed harness pieces for `fmt --check`, `clippy -D warnings`, tests and
dependency policy, and never installs a toolchain/tool or turns an optional
sensor into a required gate. This slice implements the pure Rust detector and
plan-only planner, templates, progressive reference and skill guidance, parity
tests and a staged Rust eval fixture without modifying the TypeScript/Python
state machines or existing frozen fixtures.

## Scope

- **F0 — pure Rust detection and planning (`bootstrap-rust.mjs`).**
  - Add `skills/bootstrap-project-harness/scripts/bootstrap-rust.mjs`
    (stdlib-only ESM; read-only detection plus pure planner; no writes,
    installs, child-process or network calls; no inline generated content or
    apply path) exporting `RUST_SCHEMA_VERSION = "1.0.0"`,
    `RUST_PRODUCER = { name: "bootstrap-rust", version: "1.0.0" }`,
    `RUST_TEMPLATES`, `detectRustProject(root)` and
    `planRustBootstrap(profile, { activity } = {})` and
    `renderRustProfileSummary(profile)`.
  - `detectRustProject(root)` requires a readable `Cargo.toml` and returns a
    deterministic versioned `RustProjectProfile`:
    `schema_version`, `producer`, `scope: "."`, `stack: "rust"`,
    `workspace { kind: "workspace"|"single-crate", members: [...sorted],
    edition: string|null, package_name: string|null }` parsed from
    `[workspace]`/members/edition/package name; `package_kind`
    (`library|binary|unknown` from `src/lib.rs` / `src/main.rs`);
    `external_dependencies` (entries under dependency sections in root/member
    Cargo.toml, false when empty); `toolchain { paths: [...sorted],
    channel: string|null, components: [...sorted] }` detecting existing
    `rust-toolchain.toml` / `rust-toolchain` and parsing channel/components
    without changing them; `existing { justfile, recipes {fmtCheck,clippy,test,
    deps}, ci: [...sorted existing workflow paths], hooks: [...sorted existing
    hook config paths], deny: boolean, clippy: boolean, rustfmt_config:
    [...sorted], cargo_lock: boolean }`; and `collisions[]` naming conflicting
    existing owners (for example both `rust-toolchain.toml` and `rust-toolchain`,
    or two hook managers) with preserve semantics, never overwrite. Missing
    `Cargo.toml`/unreadable root throws clear errors.
  - `planRustBootstrap(profile, { activity = "implement_vertical_slice" } = {})`
    is pure/deterministic over a validated Rust profile and returns a versioned
    plan JSON (`schema_version`, `producer`, `activity`, `stack: "rust"`,
    `input_profile_digest`, `profile_summary`, `requirements`, ordered
    `operations[]`, `deferred[]`, `verification[]`, `collisions[]`, `summary`)
    with operation kinds `preserve|add|defer|verify`, template-path references
    only (`template` null for manual content), and no writes/apply/inline
    content:
    - preserve existing `Cargo.toml`; preserve `Cargo.lock` when present, else
      defer lockfile with named reason (commit policy differs library/binary and
      is never generated/installed);
    - preserve existing toolchain path(s) or add `rust-toolchain.toml` from the
      Rust template; preserve existing `justfile` (with named deferrals for any
      missing `fmt-check`/`clippy`/`test`/`deps` recipes; never overwrite) or add
      `justfile` from template; preserve every existing CI path or add
      `.github/workflows/ci.yml` from template; preserve existing hook config or
      defer hooks as optional/not required; preserve `deny.toml` or add it only
      when `external_dependencies` is true, else defer dependency config with
      reason no external dependencies; preserve/add `.gitignore` and
      `README.md`, and `AGENTS.md` for durable implementation (research keeps
      experiment provenance README and defers product docs/architecture/hooks/
      docs-sensor).
    - required capabilities: toolchain, formatter (`rustfmt`), linter (`clippy`
      -D warnings), test (`cargo test`), commands/verification, dependency
      policy (`cargo deny check`), CI, secret-safety, experiment-provenance or
      product-purpose; optional/unsupported items (hooks, docs-sensor, rust
      docs suite, architecture docs, non-required sensors) are deferred or
      absent, never mandatory gates. Existing providers/collisions are
      preserved; toolchain add carries the Rust template components.
    - verification lists deterministic Rust commands/recipes matching the
      template: formatting check (`cargo fmt --all -- --check` / `just
      fmt-check`), `cargo clippy --workspace --all-targets -- -D warnings` /
      `just clippy`, `cargo test --workspace` / `just test`, `cargo deny check` /
      `just deps`, plus `just check`/`just deps` recipe contract when the
      justfile is template-complete; tests assert the template command set and
      CI invoke the same commands.
  - `renderRustProfileSummary(profile)` emits deterministic text naming
    `Rust`, workspace kind/members/edition or single crate and existing
    preserved owners/collisions for the `AGENTS.md` `## Stack` block.
- **F1 — Rust templates, template parity and TypeScript/Python compatibility.**
  - Add `skills/bootstrap-project-harness/templates/rust/`:
    `rust-toolchain.toml.template` (stable channel + `rustfmt`/`clippy`
    components; no nightly/install), `justfile.template` with recipes
    `fmt-check` (`cargo fmt --all -- --check`), `clippy` (`cargo clippy
    --workspace --all-targets -- -D warnings`), `test` (`cargo test --workspace`),
    `deps` (`cargo deny check`), `check: fmt-check clippy test`, `ci: check
    deps`; `deny.toml.template` minimal advisories/bans/sources policy;
    `.github/workflows/ci.yml.template` invoking the same cargo commands
    directly (no toolchain/dependency install command or mandatory optional
    sensor).
  - Extend `harness-state.mjs` additively with `REQUIRED.rust` / `OPTIONAL.rust`
    template classification lists (no change to `stateOf`, detection, default
    TS/Python slots, `observe` or frozen observation goldens) and update
    `template-parity.test.mjs` STACKS to include `rust` with the initialized
    set; existing TS/Python parity assertions remain unchanged.
  - Add `references/rust.md` documenting Rust detection/preservation rules,
    command recipes, template mapping, workspace/single-crate behavior, no
    installs/forced nightly/optional gates and preservation. Add a concise Rust
    profile section to `SKILL.md` (detect Cargo workspace/single crate, preserve
    existing toolchain/justfile/hook/CI, report profile in AGENTS.md, use
    `references/rust.md`, never install/force nightly/require optional sensor).
  - Because `SKILL.md` changes, refresh controlled-language arm #10 to the new
    source hash with appended Rust-section obligations/arms and current corpus
    `treeHash` note/test; keep the historical 2026-11-28 paid-screen result
    untouched.
- **F2 — frozen Rust fixtures, tests, eval case and evidence.**
  - Add `scripts/fixtures/rust-baseline.json` with deterministic cases: single
    crate (library, no deps), workspace (members/edition, existing
    `rust-toolchain.toml` channel/components), existing harness/tooling
    (existing justfile complete, lefthook.yml, CI workflow, deny.toml,
    Cargo.lock, README/AGENTS preserved), external-dependency workspace (deny
    template additive), collision case (both toolchain file names and two hook
    managers reported), research/durable activity variants, plus file maps for
    tests; materialize into temp dirs and detect/plan/assert.
  - Add `bootstrap-rust.test.mjs` proving detection of workspace members/edition
    vs single crate/package kind, external dependency detection, toolchain/hook/
    CI/justfile/deny/collision reporting, plan preservation/add/defer/verify
    behavior for every fixture and research vs durable, template paths exist,
    command set exact (`cargo fmt --all -- --check`, clippy `-D warnings`, cargo
    test workspace, cargo deny check, same in CI and justfile recipes),
    no installs/nightly/required optional sensor, determinism/repeat/temp-root/
    input non-mutation/zero writes/purity source scan (no child-process/network/
    write APIs except read-only detection fs), profile summary names workspace/
    edition/crate, invalid/missing Cargo.toml fails closed; existing B1–B6 tests
    and TS/Python parity stay green.
  - Add a staged Rust eval case (#24) in `evals/bootstrap-project-harness/cases.md`
    and fixture `evals/bootstrap-project-harness/fixtures/24/` (`Cargo.toml`
    single crate + `src/lib.rs`) asserting the agent writes `AGENTS.md`,
    `rust-toolchain.toml`, `justfile`, CI workflow, Rust stack marker, command
    recipes/CI cargo commands and preserves `Cargo.toml`; no new assertion kind
    or harness change; `eval.mjs check --root skills` stages 127 cases with no
    findings (not run with a model; no paid draw).
  - Add `docs/evals/bootstrap-rust.md` recording pinned inputs, commands/
    results (bootstrap test total, controlled-language tests/CLI, validate-
    skills, eval check 127 parsed/125 runnable/2 manual/no findings, sensor
    parity, check-evidence, spec-check), fixture detection/plan table,
    templates/commands, skill/arm/corpus hash move, eval case staged only and
    limitations/unknowns (no live Rust toolchain execution or behavioral rate,
    no install, no paid draws, TS/Python unchanged).
- **No paid draws, no new eval assertion/matcher/flag/store or eval-harness
  change, no installs/network/nightly, no mandatory optional sensor, no
  B1–B6 plan/apply/readiness/operational behavior change, no history/E3 edit.**

**Blast radius.** One new pure read-only detection/pure planner module, its
test and fixture; four additive Rust template files; additive
`REQUIRED/OPTIONAL.rust` classification + STACKS parity update; Rust reference,
small SKILL section and controlled-language arm #10 + hash note/test; staged
eval case #24 + fixture; one evidence doc and this spec. Rust module does not
modify legacy `stateOf`, TS/Python templates/slots, observation/plan/readiness/
apply modules or frozen fixtures.

## Non-Goals

- Executing cargo/rustfmt/clippy/deny locally, installing toolchains/crates,
  pinning nightly, CI install actions, Miri/nextest/cargo-mutants/loom or
  changing TS/Python profiles/templates.
- Rewriting or parsing arbitrary Cargo.toml features/dependencies fully,
  structured TOML merge or automatic recipe insertion into an existing
  justfile; preservation and named deferral replace overwriting.
- B7/#52 gate ratchets, M3 #40/#39/#32, release tag, paid draws or capability
  claims from deterministic fixtures.

## Flow

1. Implement `bootstrap-rust.mjs` detector/planner/renderer and frozen fixture.
2. Add Rust templates, additive REQUIRED/OPTIONAL.rust + parity test update,
   reference, SKILL section and controlled-language arm #10/hash refresh.
3. Add unit tests, staged eval case/fixture and evidence; run gates/reviewer/
   verify/merge; close M2 (#51/#35) and horizon with post-push issue review.

## Acceptance Criteria

1. Pure/read-only `bootstrap-rust.mjs` detects a Cargo workspace (members,
   edition) and single crate/package kind from `Cargo.toml`, existing
   toolchain/justfile/recipes/hooks/CI/deny/clippy/rustfmt/Cargo.lock paths,
   external dependencies and named collisions; profile summary names Rust
   workspace/single crate and preserved owners; missing/unreadable manifests
   fail closed.
2. `planRustBootstrap` produces deterministic operations for all frozen cases:
   preserves `Cargo.toml`, existing `Cargo.lock`/toolchain/justfile/CI/hooks/
   deny/README/AGENTS as applicable; adds template-backed `rust-toolchain.toml`,
   `justfile`, CI, `deny.toml` (only with external deps), `.gitignore`,
   README/AGENTS for durable; defers missing recipes/hooks/no-dep deny/lockfile/
   research docs with reasons; never overwrites existing configuration or turns
   optional sensors into required gates; verifies fmt/clippy/test/dependency
   commands matching templates and CI; no inline content/apply/write path.
3. Four Rust templates exist and encode the exact command set (fmt check,
   clippy `-D warnings`, workspace tests, `cargo deny check`, justfile
   check/ci recipes, CI same commands) with no install/nightly toolchain;
   additive `REQUIRED.rust`/`OPTIONAL.rust` and STACKS `rust` parity tests pass,
   TS/Python behavior/goldens unchanged; `references/rust.md` and SKILL Rust
   section document detection/preservation/commands/no-install/no-optional-gate;
   controlled-language arm #10 refreshed to new source hash/obligations with
   current corpus hash note/test and historical screen untouched.
4. Frozen `rust-baseline.json` cases and `bootstrap-rust.test.mjs` prove all
   detection/plan/collision/template/command/purity/determinism/refusal cases
   and that prior B1–B6 tests remain green; staged eval case #24 and fixture
   exist with Rust fixture assertions and no new assertion kind/harness change;
   `eval.mjs check` stages 127 cases clean; `docs/evals/bootstrap-rust.md`
   records exact commands/results, fixture table, hashes and limitations (no
   Rust execution/live eval/behavioral rate/install claim, no paid draws).
5. All listed tests/gates pass; only declared files change; no TS/Python
   behavior/template/golden, B1–B6 module/fixture, eval-harness, history/E3 or
   runtime dependency changes; no paid draws or tag.

## Open Questions

- Live Rust toolchain execution is not run in this environment; command recipes
  and CI shape are validated by templates/planner tests and a staged eval case
  only. A later environment with Rust can add execution evidence without
  changing the profile contract.
- Structured merge of missing recipes into an existing justfile is deferred;
  this slice preserves existing justfiles and names missing recipes rather than
  overwriting or guessing syntax.

## Prompt Notes

- Requirements: pure read-only Rust detector + pure planner/renderer + frozen
  fixture/tests; Rust templates exercising fmt/clippy/test/deny commands and CI;
  additive REQUIRED/OPTIONAL.rust/template parity STACKS; references/rust.md +
  SKILL Rust section + controlled-language arm #10/hash refresh; staged eval
  case #24/fixture; deterministic evidence; no installs/nightly/optional gates/
  paid draws/unrelated TS/Python or B1–B6 changes.
- Entities: RustProjectProfile, Cargo workspace/single-crate/edition/members/
  package kind, external dependencies, toolchain/commands/hooks/CI/deny
  preservation, collisions, preserve/add/defer/verify operations, staged case.
- Approach: parse minimal Cargo/toolchain/justfile text -> profile -> pure plan
  with template refs -> templates/SKILL/reference/arm refresh -> frozen fixtures/
  tests/eval case/evidence -> gates/review/merge.
- Structure: skill scripts `bootstrap-rust.mjs/.test.mjs`,
  `fixtures/rust-baseline.json`, `templates/rust/*`, `references/rust.md`,
  `SKILL.md`, parity/harness-state additive lists, arm #10 + controlled-language
  note/test, `evals/bootstrap-project-harness/cases.md` + `fixtures/24/`,
  `docs/evals/bootstrap-rust.md`, this spec.
- Norms: stdlib-only Node ESM, deterministic ordering, English, no unsupported
  measurements/rates; unknown stays unknown.
- Safeguards: never write/install/execute cargo/network in detection/planner;
  never overwrite existing toolchain/justfile/hooks/CI/config; never force
  nightly or required optional sensors; never rewrite historical screen/TS/
  Python evidence; no paid draws.
- Tests: bootstrap scripts tests, controlled-language tests/CLI, validate-skills,
  eval check, sensor parity, check-evidence, spec-check.

## Results

Implemented 2026-12-16 with no paid draws. Added pure/read-only
`bootstrap-rust.mjs` exporting versioned `detectRustProject` (Cargo workspace vs
single crate, members/edition/package name, package kind, external dependency
scan across root/member manifests, existing toolchain/justfile recipes/hooks/CI/
deny/clippy/rustfmt/Cargo.lock/ignore/README/AGENTS, named toolchain/hook/rustfmt
collisions), `planRustBootstrap` (preserve/add/defer/verify template-path
operations; preserve existing owners; add `rust-toolchain.toml`, `justfile`, CI,
`deny.toml` only with external deps, `.gitignore`/README/AGENTS as activity
requires; defer lockfile/hooks/docs-sensor/deny-config/research docs/missing
recipes/collisions; verify `just check`/`just deps`; no inline content/apply/
writes), `renderRustProfileSummary` and a small read-only CLI. Added four Rust
templates (stable rustfmt/clippy toolchain, justfile recipes with exact fmt-check/
clippy/test/deps/check/ci commands, deny policy, CI invoking the same cargo
commands), additive `REQUIRED.rust`/`OPTIONAL.rust` plus STACKS `rust` parity
update, `references/rust.md`, SKILL.md Rust profile section with 8 controlled
obligations and controlled-language arm #10 refresh (source `87d2b030…`, 45
obligations, current corpus hash `ab2b7466…`, historical screen intact), six-case
frozen `rust-baseline.json` + 5 Rust tests covering detection/plans/commands/CLI/
fail-closed/purity/reference, staged eval case #24/fixture, coverage count (127
total cases, 125 runnable/2 manual) and `docs/evals/bootstrap-rust.md`. All 90
bootstrap tests and 46 controlled-language tests pass, controlled-language CLI
12 cases/0 findings, validate-skills/eval check/sensor parity/check-evidence/
spec-check green; existing TS/Python/B1–B6 behavior/goldens unchanged; no
installs, nightly, Rust execution or paid draws.
