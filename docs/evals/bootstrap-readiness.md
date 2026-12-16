# Risk overlays and scoped readiness — four-project comparison (SPEC-0134 / #50)

Model-free B4 evidence for the `V2.3.0` horizon. No paid draws, no
model/network calls, no repository script execution by the readiness/planner
modules, no writes and no apply path. This slice adds a scoped `ProjectProfile`,
tri-state risk overlays, activity-scoped `RequirementSet`/`Gap`/`ReadinessReport`
and a frozen four-project deterministic comparison for issue #50.

## Pinned inputs

| Field | Value |
| --- | --- |
| Contract module | `skills/bootstrap-project-harness/scripts/bootstrap-readiness.mjs` |
| Producer / schema | `bootstrap-readiness` 1.0.0 / readiness and profile schema `1.0.0` |
| Planner schema | `BootstrapChangePlan` `1.0.0` (additive `profile`, `questions`, `restrictions` and present-risk operations) |
| Frozen fixture | `skills/bootstrap-project-harness/scripts/fixtures/readiness-baseline.json` (schema `1.0.0`, four projects) |
| Baseline input | SPEC-0131 `RepositoryObservation` (`schema_version` `1.0.0`) via pure `observe` |
| Unchanged surfaces | `SKILL.md`, templates, controlled-language corpus, `harness-state.mjs`, observation fixtures, legacy `stateOf` |
| Node | `v24.22.3` |

## Commands and results

```sh
node --test skills/bootstrap-project-harness/scripts/*.test.mjs
# 72 tests, 72 pass, 0 fail (61 prior + 8 readiness + 3 planner tests)

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 126 case(s): 124 runnable, 2 manual; 124 fixture(s) staged. No findings.

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0134-bootstrap-readiness.md
# ok — contract holds
```

## Profile, overlays and readiness rules

`normalizeProfile` defaults missing profile/phase/archetype to `unknown`, every
missing risk key to `unknown`, and policy to an empty sorted unique list; closed
enums reject invalid phase/archetype/risk/schema/policy values, and input
objects are not mutated. Phase (`H0`–`H4`/`unknown`) and archetype (ten values
including `unknown`) are recorded independently and never replace or relax
activity/risk requirements (risk overlays apply at every phase).

Three explicit risk overlays use tri-state `present|absent|unknown`:

| Risk key | Mandatory safeguard capability / requirement | Provider evidence paths | Manual plan target | Absent | Unknown |
| --- | --- | --- | --- | --- | --- |
| `sensitive_data` | `sensitive-data-safeguard` / `REQ-RISK-SENSITIVE-DATA` | `SECURITY.md`, `PRIVACY.md`, `docs/security.md`, `docs/privacy.md`, `docs/sensitive-data.md` | `docs/sensitive-data.md` | `not_applicable`, no requirement | requirement `uncertain`, question + restriction, never ready |
| `destructive_operations` | `destructive-operation-safeguard` / `REQ-RISK-DESTRUCTIVE-OPS` | `docs/dry-run.md`, `docs/operations.md`, `docs/recovery.md` | `docs/dry-run.md` | `not_applicable`, no requirement | requirement `uncertain`, question + restriction, never ready |
| `external_consumers` | `external-consumer-safeguard` / `REQ-RISK-EXTERNAL-CONSUMERS` | `docs/compatibility.md`, `docs/versioning.md`, `CHANGELOG.md` | `docs/compatibility.md` | `not_applicable`, no requirement | requirement `uncertain`, question + restriction, never ready |

`present` applies the mandatory safeguard requirement (provider present ⇒
`present`, else `absent` gap). `RequirementSet` separates ordered `required[]`
(base + activity + risk + existing-policy, each with source/status/provider/
evidence/uncertain), `recommended[]` (non-blocking optional capabilities;
capabilities already required by policy or activity are not repeated),
`deferred[]` and `not_applicable[]`. Base requirements apply to every activity
(manifest, test, verification-command, secret-safety); activity additions are:
`investigate_hypothesis` → experiment-provenance; `implement_vertical_slice` →
product-purpose, linter, formatter, typecheck, docs-sensor; `release_artifact`
→ product-purpose, linter, formatter, typecheck, docs-sensor, CI. Existing
profile `policy` capabilities are always mandatory (source `existing-policy`)
and preserve already-required capabilities. Recommendation status has
`blocking: false`; optional gaps never block.

`ReadinessReport` status precedence is: **blocked** when any required conflict
exists or a mandatory requirement for a risk whose state is `present` is
unsatisfied (missing mandatory safeguard), else **incomplete** when any
required requirement is not `present` or any applicable risk is `unknown`, else
**ready**. Reports carry `gaps[]` (unsatisfied required entries, blocking true),
`optional_gaps[]` (non-blocking), `questions[]` (`{risk, question}` for unknown
risks), `restrictions[]` (`{risk, text}` conservative restriction),
`verification: "unknown"`, `enforcement: "unknown"` and
`authorization: { execution: false, merge: false }`; ready is contextual
observed readiness, not verification/enforcement or execution/merge
authorization. The renderer is deterministic and read-only.

## Frozen four-project corpus

| Project | Activity | Phase / archetype | Risk states (sensitive / destructive / external) | Files summary |
| --- | --- | --- | --- | --- |
| `empty-research` | `investigate_hypothesis` | H0 / research | absent / absent / absent | minimal `pyproject.toml` only |
| `empty-durable` | `implement_vertical_slice` | H1 / cli | absent / absent / absent | minimal `pyproject.toml` only |
| `mature-non-default-toolchain` | `implement_vertical_slice` | H2 / library | absent / absent / absent | `.python-version`, `pyproject.toml` with `[tool.black]` + `[tool.pytest.ini_options]`, `README.md`, `docs/notes.md` |
| `sensitive-prototype` | `investigate_hypothesis` | H0 / research | present / unknown / absent | complete local Python harness (`pyproject.toml` with ruff/mypy/pytest config, `.python-version`, `.gitignore`, `justfile`, `README.md`, `AGENTS.md`, `docs_check.py`, `conftest.py`, `tests/test_smoke.py`) |

Every project is materialized in a temporary directory, observed with SPEC-0131
`observe`, and evaluated with `planBootstrap(observation, { activity,
existingPaths, profile })` and `assessReadiness(observation, profile, {
activity, existingPaths })`. Both calls are deterministic across repeats and
temporary roots; before/after tree digests are unchanged; both modules contain
no filesystem/child-process/network/write APIs, no inline file content and no
`apply` field.

## Readiness outcomes (four frozen projects)

| Project | Status | Required / present / gaps | Blocking gaps | Optional gaps | Deferred | Not applicable | Questions / restrictions | Exact gaps |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `empty-research` | `incomplete` | 5 / 0 / 5 | 5 | 2 | 6 | 3 | 0 / 0 | manifest `partial`, test/verification-command/secret-safety/experiment-provenance `absent` |
| `empty-durable` | `incomplete` | 9 / 0 / 9 | 9 | 2 | 2 | 3 | 0 / 0 | manifest `partial`, test/verify/secret/product-purpose/linter/formatter/typecheck/docs-sensor `absent` |
| `mature-non-default-toolchain` | `incomplete` | 9 / 3 / 6 | 6 | 2 | 2 | 3 | 0 / 0 | verification-command/secret-safety/linter/typecheck/docs-sensor `absent`, product-purpose `partial`; manifest/test/formatter present |
| `sensitive-prototype` | `blocked` | 7 / 5 / 2 | 2 | 2 | 6 | 1 | 1 / 1 | `sensitive-data-safeguard` `absent` (present risk), `destructive-operation-safeguard` `unknown` (unknown risk); external consumers `not_applicable` |

`blocked` precedence is exercised by `sensitive-prototype`: its local research
evidence is present (5/5 base+activity required present), yet the declared
`sensitive_data: "present"` risk is missing the mandatory safeguard and the
`destructive_operations: "unknown"` risk adds a focused question/restriction, so
the report cannot be ready. The tests additionally prove: a present risk with a
provider path yields `ready` only when no risk is unknown; unknown risk stays
`incomplete` even when a provider is present; required `conflict` or `partial`
never passes; optional/recommended gaps never block; binding policy (for example
`hooks`) is mandatory; the same `sensitive-prototype` files are `ready` for
`implement_vertical_slice` (risks absent) but `incomplete` for
`release_artifact` because CI is absent; phase H0/research and H4/agentic both
stay blocked by a present risk overlay; and the report always carries
`authorization` false and verification/enforcement `unknown`.

## Deterministic comparison vs full and static minimal baselines

Baselines are comparison constructs, not executed bootstrap runs: **current
full bootstrap** installs the legacy Python template set (29 targets: 13
`REQUIRED.python` + 16 unique `OPTIONAL.python`), has no activity/risk
adaptation and no plan-only command; **static minimal baseline** has 5 files
(`pyproject.toml`, `.python-version`, `.gitignore`, `justfile`,
`tests/test_smoke.py`), 4 capabilities (manifest, test, verification command,
secret safety), 0 explicit deferrals, 1 verification command and no intent
adaptation.

| Contextual project | Plan summary (preserve/add/merge/defer/verify/total) | Requirements | Unique targets | Deferred controls | Risk safeguards | Plan questions/restrictions | Readiness |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `empty-research` | `1/5/0/8/1/15` | 5 | 6 (`pyproject.toml`, `.python-version`, `test/test_experiment.py`, `justfile`, `.gitignore`, `README.md`) | linter, formatter, typecheck, docs-sensor, hooks, ci, full-product-docs, architecture-docs | none | 0 / 0 | `incomplete` (5 gaps) |
| `empty-durable` | `1/7/1/4/2/15` | 9 | 8 (`pyproject.toml`, `.python-version`, `tests/test_smoke.py`, `docs_check.py`, `justfile`, `.gitignore`, `README.md`, `AGENTS.md`) | hooks, ci, full-product-docs, architecture-docs | none | 0 / 0 | `incomplete` (9 gaps) |
| `mature-non-default-toolchain` | `4/4/0/6/1/15` | 9 | 6 (`pyproject.toml` preserved for manifest/test/formatter, `README.md` preserved, plus missing `docs_check.py`, `justfile`, `.gitignore`, `AGENTS.md`) | linter, typecheck, hooks, ci, full-product-docs, architecture-docs | none; black/pytest preserve | 0 / 0 | `incomplete` (6 gaps) |
| `sensitive-prototype` | `5/1/0/8/1/15` | 6 | 5 (`pyproject.toml`, `justfile`, `.gitignore`, `README.md`, plus safeguard `docs/sensitive-data.md`) | linter, formatter, typecheck, docs-sensor, hooks, ci, full-product-docs, architecture-docs | `add:sensitive-data-safeguard:docs/sensitive-data.md` immediately for exploratory research | 1 / 1 (destructive-operation unknown) | `blocked` (2 gaps: safeguard absent; destructive safeguard unknown) |

Comparison shows the intended differences: empty research and durable plans on
the same empty stack differ in requirements (5 vs 9), targets (6 vs 8), deferrals
(8 vs 4) and verification commands (1 vs 2); the mature non-default project
preserves `black` and `pytest` (`preserve 4`) and adds no conflicting ruff/mypy
or pyproject merge (linter/typecheck deferred), rather than replacing its
toolchain; the sensitive prototype receives its mandatory safeguard operation
immediately even for `investigate_hypothesis`, preserves existing docs/tools,
explains the unknown destructive-operation scope through a focused question and
restriction, records the absent external-consumer overlay as `not_applicable`,
and adds no canonical docs tree or placeholder stubs (only the risk-triggered
`docs/sensitive-data.md`). Existing B2/B3 fixtures keep their operation
summaries when profile defaults to unknown risks (only questions/restrictions
are added).

## Limitations and unknowns

- Python-first proof only: readiness and planning fail closed for non-Python
  stacks; TS/other provider adapters are a later slice.
- Safeguard provider evidence is path-based (`SECURITY.md`, `docs/dry-run.md`,
  `docs/compatibility.md`, etc.); semantic review of safeguard content and
  arbitrary host policy formats are not performed. Phase/archetype are recorded
  independently but this slice does not add archetype-specific requirement
  tables beyond the three activities/overlays.
- Observation reports configured/observed facts, not execution, verification or
  enforcement: `verification` and `enforcement` stay `unknown` and readiness is
  never execution/merge authorization.
- Deterministic fixture/control-set counts only; no paid draws, no behavioral
  rate, no setup-latency/context-footprint/time-to-first-task claim. Those stay
  `unknown`.
- The static minimal and current-full baselines are comparison constructs from
  the existing template lists, not implemented contextual plans; no claim that
  the contextual plan outperforms them in human outcomes is made.
