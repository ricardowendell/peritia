# Bootstrap baseline and pure capability inventory (SPEC-0131 / #49)

Model-free B0 baseline characterization and B1 read-only observation evidence for
the first `V2.2.0` slice. No paid draws, no model/network calls, no repository
script execution by the observation path, and no repository mutations. Legacy
`stateOf` behavior is recorded, not changed.

## Pinned baseline

| Field | Value |
| --- | --- |
| Baseline commit | `a742e80554f8f683fc4403f8ed4dbed797c3f650` (tree of `skills/bootstrap-project-harness` before this slice; horizon commit `0f9b06f`) |
| Node | `v24.22.3` |
| Python | `3.15.2` |
| `just` | `1.59.0` (present on the baseline host; tests only use it when present) |
| git | `2.56.1` |
| Bootstrap skill files / templates | 66 files / 42 templates before this slice |
| `SKILL.md` / `harness-state.mjs` lines | 540 / 614 before this slice |
| Repository runtime dependencies | none (`package.json` has no dependencies/devDependencies) |
| Stored historical measurement for latency/context/first-task | `unknown` — not available for this slice; no value invented |

Baseline fixture corpus: `skills/bootstrap-project-harness/scripts/fixtures/observation-baseline.json`
(schema `1.0.0`, 10 cases; compact file maps materialized into system temp dirs
during tests, with `extends`/`remove` for compact derivation). Every fixture
freezes both legacy `stateOf` facts and the new `RepositoryObservation` golden.

## Commands and results

```sh
node --test skills/bootstrap-project-harness/scripts/*.test.mjs
# 49 tests, 49 pass, 0 fail (42 existing + 7 new observation tests)

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 126 case(s): 124 runnable, 2 manual; 124 fixture(s) staged. No findings.

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings
```

## B0 baseline matrix

| Fixture | Intent | Legacy state/code | Pure observation summary |
| --- | --- | --- | --- |
| `empty` | empty dir with a dotfile | `empty` / 2 | stack null, no stack markers unknown, no capabilities |
| `project-no-harness` | source without `AGENTS.md`/harness | `project-no-harness` / 3 | TS, manifest present, core/harness absent |
| `ts-complete` | default TS harness complete pre-install | `complete` / 0 | all 9 capabilities present, profile node/npm |
| `python-complete` | default Python harness complete pre-install | `complete` / 0 | core/manifest/hooks/ci/docs-sensor present; optional linter/formatter/typecheck/test absent; profile null |
| `ts-partial` | TS harness missing `.oxlintrc.json` | `partial` / 1 | linter `partial` (oxlint observed, configured false) |
| `competing-tools` | complete TS plus tslint + yarn | `partial` / 1 | unsupported `tslint`, `yarn` with evidence; no conflicts |
| `conflicting-choices` | TS with npm packageManager and pnpm lockfile | `conflict` / 5 | conflict `package manager: npm, pnpm`; capabilities still observed |
| `ambiguous-stack` | `package.json` + `pyproject.toml` | `ambiguous` / 4 | stack null, both markers, `ambiguous_stack` unknown |
| `existing-docs` | product docs and package metadata, no harness | `project-no-harness` / 3 | TS, core `partial`, manifest present, rest absent |
| `python-runtime-unavailable` | Python harness files with `python3` absent from `PATH` | `complete` / 0 | identical pure observation; legacy smoke says `python3 absent, syntax check skipped` |

Known legacy baseline facts/defects recorded (not fixed here):

- Legacy `stateOf` executes a smoke check (`just smoke` when present, otherwise
  `node --check`/`python3 -m py_compile`) as part of its `complete`/`partial`
  answer. Pure `observe` never runs these; it marks `verification` and
  `enforcement` `unknown`.
- Existing product docs/package metadata without `AGENTS.md` is still
  `project-no-harness`; the legacy state does not judge document knowledge.
- Unsupported/competing choices (`tslint`, `yarn`, competing Python managers or
  tools) are diagnostics in legacy state; the observation names them with
  evidence sources and never replaces them.
- Python optional slots (linter/formatter/typecheck/test) do not block legacy
  `complete`; the observation still reports them `absent` so B2 can select
  activity-specific requirements independently of template completeness.
- An empty directory ignores dotfiles for legacy `empty`; `ambiguous-stack`
  omits `stack` from the legacy result while observation always has explicit
  `stack: null` + `ambiguity` + `unknowns`.
- Setup latency, context footprint, readiness false positives/negatives and
  first-useful-task outcomes are `unknown` for this baseline; asserting them
  would require separate measurement/budget.

## B1 pure observation contract

`skills/bootstrap-project-harness/scripts/harness-state.mjs` now exports
`observe(root, { scope = "." })` and supports:

```sh
node skills/bootstrap-project-harness/scripts/harness-state.mjs --json [--scope <relative-dir>] [dir]
```

- Default mode (no `--json`) keeps the legacy `stateOf` text output, state
  names, exit codes `0–5/64` and smoke behavior unchanged.
- `--json` emits pretty deterministic JSON with `schema_version: "1.0.0"` and
  `producer {name: "bootstrap-observer", version: "1.0.0"}`. It exits `0` for
  any readable observation (including gaps/conflicts/ambiguity), `64` for a
  missing/unreadable directory (observation has `readable: false` and
  `unknowns: [{code:"unreadable_scope",...}]`), and `2` for usage/invalid scope
  (absolute/escaping scope, missing `--scope` value, unknown flags, extra
  positional).
- Observation fields: `scope` (relative POSIX path, `.` for the root),
  `readable`, `stack` (`ts|python|null`), `markers {ts[], python[]}`,
  `ambiguity` (`{kind,markers,detail}` or null), `profile` (`runtime`,
  `packageManager`, `workspaces` for TS; null for Python), ordered
  `capabilities[]` (`id`, `status` `present|partial|absent|conflict`,
  `providers[]` with `id/observed/configured/evidence[]`,
  `verification: "unknown"`, `enforcement: "unknown"`), `conflicts[]`,
  `unsupported[]` (`{id, evidence[]}` from legacy competing detectors) and
  `unknowns[]` (`{code, detail}`).
- Single scope root; multiple stack markers are explicit ambiguity, never a
  guess. `--scope <relative-dir>` inspects one chosen component; no recursive
  monorepo component map is attempted.
- Observation reads files/manifests only; it does not spawn repository
  scripts/commands, install, write or open the network. Tests prove identical
  JSON across repeats and temp roots, unchanged tree hashes, no smoke marker
  execution (while legacy smoke still creates the marker when `just` exists),
  and no network imports.

## Limitations and unknowns

- B0/B1 are model-free and cover only deterministic fixtures on Node/Python
  stacks; unavailable runtime examples beyond `python3` on `PATH` and other
  languages/providers are unknown.
- The observation reports structural facts/evidence sources, not semantic
  correctness, execution results or enforcement; verification/enforcement stay
  `unknown` until later readiness/evidence slices.
- `unknowns` is intentionally small: structural scope/stack issues and unreadable
  paths. External tool installation, hooks execution and remote CI state are not
  inspected.
- No `SKILL.md`/template/controlled-language/historical evidence/E3 change was
  made in this slice.
