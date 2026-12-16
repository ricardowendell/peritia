# Bootstrap minimal plan — deterministic comparison (SPEC-0132 / #49)

> **Extended by SPEC-0133 (B3) and SPEC-0134 (B4).** The plan JSON now also
> carries a deterministic `knowledge` section (existing-path discovery and
> artifact triggers; see [`bootstrap-docs.md`](bootstrap-docs.md)) and additive
> `profile`/`questions`/`restrictions` plus present-risk safeguard operations
> (see [`bootstrap-readiness.md`](bootstrap-readiness.md)). B2 operation counts
> below remain unchanged when profile defaults to unknown risks.

Model-free B2 evidence for the `V2.2.0` evolutionary-bootstrap slice: a pure,
plan-only `BootstrapChangePlan` planner consuming the SPEC-0131
`RepositoryObservation`. No paid draws, no model/network calls, no repository
writes, no apply path and no template or SKILL.md changes.

## Commands and results

```sh
node --test skills/bootstrap-project-harness/scripts/*.test.mjs
# 55 tests, 55 pass, 0 fail (49 prior + 6 planner tests)

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 126 case(s): 124 runnable, 2 manual; 124 fixture(s) staged. No findings.

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings
```

## Planner contract

`skills/bootstrap-project-harness/scripts/bootstrap-plan.mjs` exports
`PLAN_SCHEMA_VERSION = "1.0.0"`, `PLANNER`, `ACTIVITIES`,
`planBootstrap(observation, { activity })` and `renderBootstrapPlan(plan)`.
It consumes the SPEC-0131 observation (`schema_version` 1.0.0, readable,
`stack: "python"` in this Python-first proof) and produces deterministic JSON:

- `schema_version`, `producer {name, version}`, `activity`, `scope`, `stack`,
  `input_observation_digest` (sha256 over canonical observation), ordered
  `requirements[]` (`id`, `capability`, `mandatory`, `status`, `reason`,
  `operation_refs[]`), ordered `operations[]` (`id`, `kind`
  `preserve|add|merge|defer|verify`, `capability`, `target`, `template`,
  `provider`, `evidence`, `requirement_refs[]`, `reason`), `deferred[]`,
  `verification[]` and `summary` counts.
- No inline content, no apply/write field, no filesystem/child-process/network
  imports, no policy DSL or dependency. `renderBootstrapPlan` emits deterministic
  human-readable text.
- Template-backed operations reference existing repository template fragments by
  path; tests prove every non-null template exists. Manual authoring operations
  with no shipped fragment (first experiment/behavioral test) have
  `template: null` and carry no content. Existing observed providers are
  preserved via `preserve`; a non-default/competing toolchain prevents adding a
  conflicting default provider for missing related tools (named `defer`).

## Frozen plan fixtures

`skills/bootstrap-project-harness/scripts/fixtures/plan-baseline.json` (compact
file maps materialized into temp dirs, observed with SPEC-0131 `observe`):

| Fixture | Files | Observation summary |
| --- | --- | --- |
| `python-empty` | minimal `pyproject.toml` | stack python; manifest `partial` (missing interpreter pin); linter/formatter/typecheck/test/hooks/ci/docs-sensor absent; unsupported/conflicts empty |
| `python-existing-tools` | `pyproject.toml` with `[tool.black]` + `[tool.pytest.ini_options]`, `.python-version` | stack python; manifest present (pyproject); formatter `black` present; test `pytest` present; linter/typecheck/docs-sensor absent; non-default toolchain preserved |

## Plans on the same empty Python stack

`python-empty` observation, same input digest for both activities:

| Activity | Requirements | Operations summary (preserve/add/merge/defer/verify) | Deferred | Verification |
| --- | --- | --- | --- | --- |
| `investigate_hypothesis` | 5 (manifest, test/experiment check, verification command, secret safety, experiment provenance) | 1/5/0/8/1 = 15 | linter, formatter, typecheck, docs-sensor, hooks, ci, full-product-docs, architecture-docs | `just test` |
| `implement_vertical_slice` | 9 (manifest, behavioral test, verification command, secret safety, product purpose/AGENTS routing, linter, formatter, typecheck, docs-sensor) | 1/7/1/4/2 = 15 | hooks, ci, full-product-docs, architecture-docs | `just test`, `just check` |

Material differences: research preserves the existing minimal manifest and adds
`.python-version`, `.gitignore`, `justfile`, `README.md` (experiment provenance)
and a manual `test/test_experiment.py`, while deferring lint/format/typecheck/
docs sensor/hooks/CI/product/architecture; durable additionally merges the
existing Python `pyproject.toml` template for lint/format/typecheck, adds
`docs_check.py`, `AGENTS.md` routing and a manual `tests/test_smoke.py`, and
emits the `just check` verification. Both plans reference only existing
template fragments and remain write-free.

Existing-provider preservation (`python-existing-tools`, durable): summary
`preserve 3 / add 5 / merge 0 / defer 6 / verify 1 = 15`; preserves
`manifest` (`pyproject`), `test` (`pytest`) and `formatter` (`black`) with
evidence, defers `linter` and `typecheck` (existing non-default toolchain
preserved, no conflicting default added), adds only missing routing/verification/
ignore/docs files, and keeps verification `just test` because the deferred
`just check` requirements are unmet.

## Deterministic baseline comparison

| Baseline | File targets | Capabilities/requirements | Activity deferrals | Verification commands | Intent-adaptive |
| --- | --- | --- | --- | --- | --- |
| Current full bootstrap (legacy Python template set) | 29 (`REQUIRED.python` 13 + `OPTIONAL.python` 16 unique) | 9 configured legacy slots | none (installs full template/docs suite) | template `justfile` recipes; no plan-only command | no |
| Static minimal baseline (comparison only) | 5 (`pyproject.toml`, `.python-version`, `.gitignore`, `justfile`, `tests/test_smoke.py`) | 4 (manifest, test, verification command, secret safety) | 0 explicit | 1 (`just test`) | no |
| Contextual research plan (`python-empty`) | 6 targets (`pyproject.toml`, `.python-version`, `.gitignore`, `justfile`, `README.md`, `test/test_experiment.py`) | 5 requirements | 8 | 1 | yes |
| Contextual durable plan (`python-empty`) | 8 targets (`pyproject.toml`, `.python-version`, `.gitignore`, `justfile`, `README.md`, `AGENTS.md`, `docs_check.py`, `tests/test_smoke.py`) | 9 requirements | 4 | 2 | yes |
| Contextual durable plan (`python-existing-tools`) | 6 unique targets (preserve `pyproject.toml`; add docs/routing/ignore/verification/test) | 9 requirements (3 preserved, 2 deferred) | 6 | 1 | yes |

The table is a deterministic file/control-set comparison, not a runtime or
behavioral outcome measurement. The full template set count is derived from the
existing `REQUIRED.python` + `OPTIONAL.python` lists; the static minimal baseline
is a comparison construct, not an implemented bootstrap.

## Limitations and unknowns

- Python-first proof only: `planBootstrap` fails closed for non-Python stacks;
  TS provider mapping is a follow-up without redesign of the activity rules.
- Plan-only: no file content is generated, no templates are modified and no
  plan is applied. Manual operations (`template: null`) require project-authored
  experiment/test/provenance content in a later approved action.
- The planner reasons from structural observation facts and template references,
  not from live execution or semantic project intent; verification/enforcement
  remains `unknown` until B4/B5.
- No paid draws, no behavioral rate, no setup-latency, context-footprint or
  time-to-first-task claim; those remain `unknown`.
- Existing provider preservation defers missing related tools when a
  non-default/competing toolchain is observed; resolving such gaps needs a
  project decision and is not automated here.
