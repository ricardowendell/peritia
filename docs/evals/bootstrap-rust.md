# Rust bootstrap profile — detection, additive templates and staged fixture (SPEC-0137 / #35)

Model-free B8/Rust-profile evidence for the `V2.4.0` horizon. No paid draws, no
model/network calls, no Rust/toolchain/crate installation, no cargo execution by
the module, no forced nightly and no TypeScript/Python behavior change. Detection
is read-only; planning is pure and template-path-only.

## Pinned inputs

| Field | Value |
| --- | --- |
| Module | `skills/bootstrap-project-harness/scripts/bootstrap-rust.mjs` (schema `1.0.0`, producer `bootstrap-rust` 1.0.0) |
| Frozen fixture | `skills/bootstrap-project-harness/scripts/fixtures/rust-baseline.json` (schema `1.0.0`, six projects) |
| Reference guide | `skills/bootstrap-project-harness/references/rust.md` (78 lines) |
| Rust templates | `templates/rust/{rust-toolchain.toml,justfile,deny.toml,.github/workflows/ci.yml}.template` |
| Updated surface | `skills/bootstrap-project-harness/SKILL.md` (596 lines; new Rust profile section) |
| Controlled-language arm #10 | source `87d2b030ebb2cfeef24547ae0c4e7ddbc284b0428c3a927c56e36c395e337cd5`; 45 obligations (17 prior + 12 B3 + 8 B6 + 8 Rust) |
| Corpus `treeHash` | `ab2b746636c9e468dd28f839ed5bbd60e711386d9761fd721cd162b6fcc13130` (15 files); 2026-11-28 frozen screen hash untouched |
| Staged eval case | `evals/bootstrap-project-harness/cases.md` case 24 + `fixtures/24/` |
| Node | `v24.22.3` |

## Commands and results

```sh
node --test skills/bootstrap-project-harness/scripts/*.test.mjs
# 90 tests, 90 pass, 0 fail (85 prior + 5 Rust profile tests)

node --test scripts/lib/controlled-language.test.mjs scripts/lib/controlled-language-screen.test.mjs
# 46 tests, 46 pass, 0 fail (17 controlled-language + 29 screen)

node scripts/check-controlled-language.mjs docs/analysis/controlled-language
# exit 0; 12 cases, 0 findings (0 errors, 0 warnings)

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 127 case(s): 125 runnable, 2 manual; 125 fixture(s) staged. No findings.

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0137-rust-bootstrap-profile.md
# ok — contract holds
```

## Frozen Rust projects — detection and plan outcomes

`detectRustProject` is read-only and reports a versioned `RustProjectProfile`
(workspace/single crate, members, edition, package kind, external dependencies,
existing toolchain/justfile recipes/hooks/CI/deny/clippy/rustfmt/Cargo.lock/
ignore/README/AGENTS, named collisions and profile summary).
`planRustBootstrap(profile, { activity })` is pure/deterministic and returns
preserve/add/defer/verify operations referencing templates by path, with no
inline content/apply path and zero writes.

| Project | Detection highlights | Profile summary | Plan summary (preserve/add/merge/defer/verify/total) | Preserves | Adds | Named deferrals | Verification |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `single-crate-library` | single crate, edition 2021, package `demo`, library, no deps, no existing harness | `Rust (single crate demo; edition 2021; package library; preserved: Cargo.toml; toolchain: missing)` | `1/6/0/6/2/15` | `manifest:Cargo.toml` | toolchain `rust-toolchain.toml`, `justfile`, CI, `.gitignore`, `README.md`, `AGENTS.md` templates | lockfile, deny-config, hooks, docs-sensor, full-product-docs, architecture-docs | `just check`, `just deps` |
| `workspace-existing-tooling` | Cargo workspace members `crates/a`, `crates/b`; edition 2024; existing `rust-toolchain.toml` channel `1.80.0` (rustfmt/clippy), complete justfile, lefthook, CI, deny, clippy, Cargo.lock, README/AGENTS/.gitignore; no deps | Cargo workspace members/edition; preserved `.github/workflows/ci.yml`, Cargo.lock, Cargo.toml, deny.toml, justfile, lefthook.yml, rust-toolchain.toml; toolchain 1.80.0 | `10/0/0/3/2/15` | Cargo.toml, rust-toolchain.toml, Cargo.lock, justfile, CI, deny.toml, lefthook.yml, .gitignore, README, AGENTS | none | docs-sensor, full-product-docs, architecture-docs | `just check`, `just deps` |
| `external-dependency-workspace` | Cargo workspace member `crates/a`; edition 2021; external dependency `serde` in workspace/member dependency sections; no harness | workspace member; preserved Cargo.toml; toolchain missing | `1/7/0/5/2/15` | `manifest:Cargo.toml` | toolchain, justfile, CI, `deny.toml` template, `.gitignore`, README, AGENTS | lockfile, hooks, docs-sensor, full-product-docs, architecture-docs | `just check`, `just deps` |
| `collision-single-crate` | single binary crate edition 2024; both `rust-toolchain.toml`+`rust-toolchain` and `lefthook.yml`+`.pre-commit-config.yaml`; research activity | single crate `tool`; preserved hook/toolchain files; collisions named `hook manager: .pre-commit-config.yaml, lefthook.yml` and `toolchain: rust-toolchain, rust-toolchain.toml` | `5/4/0/6/2/17` | Cargo.toml, both toolchain files, both hook configs | justfile, CI, `.gitignore`, README (research provenance; no AGENTS) | lockfile, deny-config, collision, docs-sensor, full-product-docs, architecture-docs | `just check`, `just deps` |
| `partial-justfile` | single library crate; existing justfile only has `fmt-check`; durable | single crate `partial`; preserved Cargo.toml, justfile; toolchain missing | `2/5/0/9/0/16` | Cargo.toml, justfile | toolchain, CI, `.gitignore`, README, AGENTS | lockfile, just-recipe-clippy/test/deps, deny-config, hooks, docs-sensor, full-product-docs, architecture-docs | none (existing justfile missing recipes; preserved not overwritten) |
| `single-crate-research` | single library crate edition 2021, research activity | single crate `experiment`; preserved Cargo.toml; toolchain missing | `1/5/0/6/2/14` | `manifest:Cargo.toml` | toolchain, justfile, CI, `.gitignore`, README provenance (no AGENTS) | lockfile, deny-config, hooks, docs-sensor, full-product-docs, architecture-docs | `just check`, `just deps` |

## Templates and command contract

| Template | Required destination | Command/content contract |
| --- | --- | --- |
| `rust-toolchain.toml.template` | `rust-toolchain.toml` | `channel = "stable"`, `components = ["rustfmt", "clippy"]`; no nightly; only added when no existing toolchain file |
| `justfile.template` | `justfile` | `fmt-check`: `cargo fmt --all -- --check`; `clippy`: `cargo clippy --workspace --all-targets -- -D warnings`; `test`: `cargo test --workspace`; `deps`: `cargo deny check`; `check: fmt-check clippy test`; `ci: check deps`; no installs |
| `deny.toml.template` | `deny.toml` | advisories/licenses/bans/sources policy; added only when external dependencies exist and no existing deny.toml |
| `.github/workflows/ci.yml.template` | `.github/workflows/ci.yml` | invokes the same four cargo commands; no toolchain install action/curl/nightly/optional sensor |
| root `.gitignore.template`, `README.template`, `AGENTS.md.template` | `.gitignore`, `README.md`, `AGENTS.md` | only added when missing; existing files preserved |

Template tests read the actual files and assert every command above, absence of
`cargo install`/`rustup`/`curl`/`nightly`/package-manager installs, deny sections,
and that every non-null plan template path exists. Additive `REQUIRED.rust` /
`OPTIONAL.rust` in `harness-state.mjs` and `STACKS = ["ts","python","rust"]` in
template parity make every new template classified without touching legacy
`stateOf`, TS/Python slots, observation goldens or planning behavior (all 85
prior bootstrap tests stay green).

## Skill, reference, controlled language and staged eval case

`references/rust.md` (78 lines) documents detection/preservation, exact command
recipes, template mapping, no-install/no-nightly/no-optional-gate rules and
unchanged TS/Python profiles. `SKILL.md` adds a concise Rust profile section with
the detector CLI (`--json`/`--plan`), profile summary in `AGENTS.md` `## Stack`,
collision/preservation obligations and the same command/CI/no-install/no-optional
rules.

Controlled-language arm #10 was refreshed to source `87d2b030…` with 8 appended
Rust obligations (45 total) and matching B/C/D arm text/spans; CLI reports 12
cases/0 findings and both controlled-language test files pass (46 tests). The
current corpus `treeHash` is `ab2b7466…`; the historical 2026-11-28 frozen screen
hash/result are untouched.

`evals/bootstrap-project-harness/cases.md` adds case 24 plus staged fixture
`fixtures/24/Cargo.toml` and `src/lib.rs` (Rust single crate edition 2021),
asserting written `AGENTS.md`, `rust-toolchain.toml`, `justfile`,
`.github/workflows/ci.yml`, exact cargo fmt/clippy/test/deny commands in justfile
and CI, Rust/Cargo stack marker, unchanged `Cargo.toml`, and no
`package.json`/`pyproject.toml`. `eval.mjs check` stages all 127 cases (125
runnable, 2 manual) with no findings; case 24 is declared/staged only and was
not executed with a model (no paid draw). `docs/evals/coverage.md` updates the
bootstrap case count/total accordingly and notes case 24 is unmeasured.

## Limitations and unknowns

- No Rust toolchain or cargo binary execution was run in this environment; the
  detector/planner are tested over frozen Rust project files and template text,
  and the eval case is staged only. Command recipes are shapes for the agent/CI,
  not executed evidence that rustfmt/clippy/test/deny pass on a real crate.
- Cargo.toml parsing is intentionally minimal textual detection (workspace
  members/edition/package name, dependency section entries, package kind from
  `src/lib.rs`/`src/main.rs`); arbitrary workspace inheritance, target-specific
  dependency tables, feature/lockfile policy and structured justfile merges are
  not implemented. Existing justfiles are preserved with missing recipes named,
  never overwritten or auto-edited.
- No toolchain/tool/crate/network install occurs; no nightly is forced; optional
  sensors (Miri, Loom, nextest, mutants, semver-checks, docs sensor, coverage)
  are not required gates. External dependency policy uses a minimal `deny.toml`
  template only when dependency entries are detected.
- No paid draws, no behavioral-rate, latency, first-task or cargo-run quality
  claim; TypeScript/Node and Python profiles/tests/goldens remain unchanged.
