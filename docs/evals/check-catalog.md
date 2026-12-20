# Unified model-free check catalog and CI wiring (SPEC-0180 / #110)

Deterministic, model-free evidence for the first `V2.23.0` production-quality
slice: one static data-only check catalog with a parity validator, mandatory
CI `typecheck` and catalog validation, NUL-safe explicit-base changed-spec
enforcement, and negative/positive tests. Extended for `V2.25.0` (`SPEC-0184`)
with the `release-check` catalog entry, package `release:check` script and
mandatory validate-job clean-consumer smoke step; the release archive/draft
workflow evidence is in [`release-archive.md`](release-archive.md). Extended for
`V2.26.0` (`SPEC-0186`) with the `docs-check` catalog entry, package
`docs:check` script and mandatory validate-job docs-assurance step; diagram and
docs-assurance evidence is in [`diagrams-assurance.md`](diagrams-assurance.md).
Extended for `V2.28.0` (`SPEC-0195`/ADR-0011) with the catalog's truthful
tooling prerequisite for the one exact pinned runtime dependency
`commander@15.1.0` (MIT, confined to `src/cli/**`), the allowlisted
self-contained archive closure/license/provenance and the offline
extracted-archive/runtime-only consumer smoke; no new runner, package script,
CI job or catalog check were added (at that slice the catalog remained 15
checks, 4 profiles and 7 intentional differences; the validator stayed static
and never executes a check). Extended for `V2.29.0` (`SPEC-0203`/ADR-0012) with the exact pinned
dev-only `fast-check@5.0.1` and its transitive `pure-rand@8.4.2` dev closure
(MIT, Node `>=22.12.0`, pinned resolved/integrity, excluded from runtime,
release archive, runtime checkout and clean-consumer smoke) in
`TOOL_PREREQUISITES.devDependencies`/`devOnlyTooling`; property-testing
evidence is in [`property-testing.md`](property-testing.md). Extended for
`V2.29.0` (`SPEC-0206`/ADR-0013) with the exact dev-only evaluation-only
`@stryker-mutator/core@10.2.0` pin, its dev-only closure metadata (Apache-2.0,
Node `>=22.0.0`, pinned resolved/integrity, 187 added dev-only lock entries =
161 unique package names / 166 unique `name@version` pairs / 28 nested entries,
nested dev-only `commander@14.0.3`, excluded from runtime, release archive,
runtime checkout and clean-consumer smoke) and bounded `stryker.config.json`
metadata; targeted-mutation evidence is in
[`targeted-mutation.md`](targeted-mutation.md). No new runner, package script,
CI job or catalog check was added (at that slice 15 checks, 4 profiles and 7
intentional differences were unchanged).
Extended for `V2.30.0` (`SPEC-0207`) with three catalog checks and matching
package `selftest`, pre-commit hook, CI validate-job and pipeline-parity wiring:
`staleness-tests` runs the previously unwired tracked
`scripts/check-staleness.test.mjs`, `rust-luminary-tests` runs the previously
unwired `skills/rust-luminary/scripts/scan.test.mjs`, and `typed-tests` runs the
shell-safe quoted recursive `node --test "src/**/*.test.ts"` glob that discovers
the first real typed test `src/kernel/contracts/markdown.test.ts` under Node 24
native type stripping. Existing `.mjs` globs and their unquoted commands are
preserved; the catalog now validates safe repo-relative test globs, rejects
shell syntax in argv, quotes recursive glob arguments when rendering shell
commands and rejects duplicate discovery of any test file. Discovery/wiring
evidence and the failing-typed-test probe are in
[`test-integrity.md`](test-integrity.md). Extended for `V2.31.0`
(`SPEC-0212`/ADR-0014) with catalog check `code-lint`, package script
`lint:code`, mandatory CI `npm run lint:code`, the exact dev-only
`oxlint@1.98.0` + `oxlint-tsgolint@7.1.2000` pins and their 27-entry all-MIT
dev closure metadata, and the `code-lint-baseline` intentional difference;
lint-adoption evidence is in [`code-lint-adoption.md`](code-lint-adoption.md).
At that slice the catalog became 19 checks, 4 profiles and 8 intentional
differences. Extended for `V2.31.0` (`SPEC-0213`) with multi-job Linux parity: the workflow
is parsed as bounded parallel `static`, `tests` and `release` Linux-only jobs
on pinned `ubuntu-24.04`/Node 24 plus one stable fail-closed `validate`
aggregate (`if: always()`, explicit `needs`, every needed result must be
exactly `success`). `check-catalog` now validates job ownership, exact-once
mandatory commands across the work jobs, per-work-job install, pinned actions,
timeouts, read-only permissions and refusal of path filters, matrices,
non-Linux runners, write permissions, `continue-on-error` and aggregate drift;
model-free positive/negative workflow mutations live in
[`scripts/lib/ci-platform.test.mjs`](../../scripts/lib/ci-platform.test.mjs) and
the evidence/limits are in [`ci-platform-coverage.md`](ci-platform-coverage.md).
The catalog counts remained 19 checks, 4 profiles and 8 intentional differences
at that slice. Extended for `V2.31.0` (`SPEC-0214`) with the offline,
model-free fail-closed `dependency-baseline` catalog check, package script
`security:deps` and mandatory `npm run security:deps` step in the Linux
`static` job: it validates `package.json`/`package-lock.json` exact pins,
lockfileVersion 3 and root parity, HTTPS registry resolved URLs with `sha512-`
integrity and non-empty permissive licenses, the exact `commander@15.1.0`
runtime allowlist closure (non-dev) from `scripts/lib/release-archive.mjs`,
dev-only dev closure and the explicit `@swc/core` install-script allowlist.
The catalog is now 20 checks, 4 profiles and 8 intentional differences;
dependency/advisory and source-analysis evidence is in
[`dependency-security-baseline.md`](dependency-security-baseline.md).

Environment: macOS arm64, Node `v24.22.3`, npm `11.19.1`, TypeScript `7.0.2`
(pinned dev tooling including dev-only `fast-check@5.0.1`/`pure-rand@8.4.2`,
evaluation-only `@stryker-mutator/core@10.2.0`, and lint-only
`oxlint@1.98.0`/`oxlint-tsgolint@7.1.2000` plus one exact pinned runtime
dependency, `commander@15.1.0` MIT), package `agent-skills@1.0.0` from the
worktree. `npm ci --ignore-scripts --no-audit --no-fund` installed 244 packages
(216 top-level + 28 nested; runtime `commander` plus pinned dev tooling);
`node_modules/` is ignored and `package-lock.json` holds the exact
commander runtime entry
(integrity preserved, no `dev: true`, root `dependencies` matching
`package.json`) plus the dev-only fast-check/pure-rand, Stryker and
Oxlint/tsgolint closure entries (`dev: true`; 298 lock entries including the
root; the 187 Stryker additions are 161 unique package names, 166 unique
`name@version` pairs and 28 nested entries; the 27 Oxlint/tsgolint additions
are 27 unique package names/versions, 0 nested, all MIT).

## Catalog, profiles and intentional differences

The single authority is [`scripts/lib/check-catalog.mjs`](../../scripts/lib/check-catalog.mjs):
data plus pure parsers/validators, importing nothing (no fs/process/network/
clock/model). [`scripts/check-catalog.mjs`](../../scripts/check-catalog.mjs) is
the read-only entry point. Profiles: `fast` (quick local checks needing no eval
store), `full` (local complete deterministic gate), `ci` (parallel Linux
`static`/`tests`/`release` GitHub Actions jobs behind the `validate` aggregate,
no eval store) and `hook` (`.githooks/pre-commit` subset). The `ci` profile is
partitioned by job: `static` owns boundaries, typecheck, `lint:code`,
`security:deps`/dependency-baseline, check-catalog, docs-check, validate-skills,
eval-check, the PR-only check-changed-specs step, sensor parity and the inline
third-party guard;
`tests` owns the harness coverage test, lib/bootstrap/staleness/rust-luminary
and typed test suites; `release` owns the clean-consumer smoke; the `validate`
aggregate runs no catalog command and fails closed on any non-`success` need.
Each work job runs one install (`npm ci --ignore-scripts --no-audit --no-fund`).

| Check ID | Profiles | Class | Effect | Timeout | Owner |
| --- | --- | --- | --- | --- | --- |
| `validate-skills` | fast, full, ci, hook | required | read-only | 60s | skills-validator |
| `boundaries` | fast, full, ci, hook | required | read-only | 120s | architecture |
| `eval-check` | full, ci, hook | required | temp-fixture-write | 120s | eval-harness |
| `eval-harness-tests` | full, ci, hook | required | temp-fixture-write | 300s | eval-harness |
| `lib-tests` | full, ci, hook | required | temp-fixture-write | 300s | repository-libraries |
| `bootstrap-tests` | full, ci, hook | required | temp-fixture-write | 180s | bootstrap-project-harness |
| `staleness-tests` | full, ci, hook | required | temp-fixture-write | 180s | repository-libraries |
| `rust-luminary-tests` | full, ci, hook | required | temp-fixture-write | 300s | rust-luminary |
| `typed-tests` | full, ci, hook | required | temp-fixture-write | 180s | typescript-core |
| `check-sensor-parity` | fast, full, ci, hook | required | read-only | 60s | docs-check-sensors |
| `check-evidence` | full, hook | required | local-evidence-read | 120s | evidence |
| `typecheck` | fast, full, ci | required | read-only | 120s | typescript-core |
| `code-lint` | fast, full, ci | required | read-only | 120s | static-analysis |
| `dependency-baseline` | fast, full, ci | required | read-only | 60s | supply-chain |
| `check-catalog` | fast, full, ci | required | read-only | 60s | pipeline |
| `docs-check` | fast, full, ci | required | read-only | 60s | documentation |
| `spec-check` | full, ci (via `check-changed-specs`) | required | read-only | 60s | pipeline |
| `check-changed-specs` | full, ci | required | read-only | 120s | pipeline |
| `release-check` | full, ci | required | temp-fixture-write | 180s | release |
| `no-third-party-skills` | ci | required | read-only | 30s | ci |

Each entry also declares argv without shell syntax, prerequisites, exit/output
semantics, skip rules and its intentional differences. Behavioural/paid evals
(`eval.mjs run`, `eval.mjs compare`, `inspect --judge`) are `LOCAL_ONLY` with
`modality: paid-model`, `runs: local-only` and `requiredInCi: false`; they are
never catalog checks or CI gates.

`TOOL_PREREQUISITES` records the exact dependency inventory: `node: ">=24"`,
`dependencies: { commander: "15.1.0" }` with `runtimeDependency` metadata
(Commander, `15.1.0`, MIT, Node `>=22.12.0`, allowlisted self-contained archive
closure + offline smoke) and eight pinned `devDependencies` (`@stryker-mutator/core`,
`@swc/core`, `@types/node`, `dependency-cruiser`, `fast-check`, `oxlint`,
`oxlint-tsgolint`, `typescript`).
`devOnlyTooling.fast-check` records the exact `fast-check@5.0.1` dev pin,
`pure-rand@8.4.2` transitive closure, MIT license, Node `>=22.12.0`, resolved
tarball/integrity, ADR-0012 pointer, runtime/archive exclusion policy and
evaluation-only Stryker note. `devOnlyTooling["@stryker-mutator/core"]` records
the exact `@stryker-mutator/core@10.2.0` evaluation-only dev pin, Apache-2.0
license, Node `>=22.0.0`, resolved tarball/integrity, observed provenance
limits, 187 added dev-only lock entries (161 unique package names / 166 unique
`name@version` pairs / 28 nested entries)/license summary/nested dev-only
commander, ADR-0013 pointer, archive/runtime exclusion policy and
no-automatic-adoption/no-mandatory-gate note. `devOnlyTooling.oxlint` and
`devOnlyTooling["oxlint-tsgolint"]` record the exact lint-only dev pins
`oxlint@1.98.0` and `oxlint-tsgolint@7.1.2000`, MIT licenses, resolved
tarballs/integrities, observed SLSA provenance v1/signature limits, the joint
27-entry all-MIT dev-only closure (0 nested, optional platform bindings locked
per platform), ADR-0014 pointer, runtime/archive exclusion and
no-formatter/auto-fix/npx-fallback lint-only note. `validateCatalog` checks
`package.json` `dependencies` and `devDependencies` against these exact pins
and reports `package-drift` for missing, changed (including a range) or
unexpected runtime/dev dependencies; `check-catalog.test.mjs` also checks the
Stryker lock entry/nested commander/root runtime commander and bounded
`stryker.config.json`. `release-check`
describes the deterministic Node-builtins-only archive build/verify including
the exact commander closure/license/integrity/provenance, and its prerequisites
record that `npm ci --ignore-scripts --no-audit --no-fund` completed before
`release:check` so the runtime closure is installed for archive/checkout
staging; its effect remains `temp-fixture-write` with no npm/network in smoke.
`dependency-baseline` describes the offline read-only
`scripts/check-dependency-baseline.mjs` policy gate and package
`"security:deps": "node scripts/check-dependency-baseline.mjs"`; it validates
exact pins, lockfile v3/root parity, registry HTTPS/sha512/permissive license
metadata, exact commander runtime closure (non-dev), dev-only dev closure and
the explicit `@swc/core` install-script allowlist, with exit 0/1/2 and
deterministic output. It is a policy check, not a vulnerability scan/SBOM or
clean-bill claim; its evidence page records a bounded advisory snapshot and
unexecuted human admin checklist.

| Intentional difference | Observable rule |
| --- | --- |
| `check-evidence-local-only` | runs in local full/hook and pipeline `selftest`; absent from package scripts and CI workflow (no eval store) |
| `spec-check-pr-only` | CI has no direct `spec-check` step; the `static` job runs the PR-only changed-spec step delegating to `check-changed-specs --base "$BASE_SHA"`; local pre-merge uses explicit `--base` |
| `hook-subset` | `.githooks/pre-commit` keeps `set -e` and runs validate-skills, boundaries, eval-check, eval/sensor/bootstrap tests, the two newly wired standalone suites, the quoted recursive typed test glob and check-evidence; omits typecheck, code-lint, dependency-baseline, catalog, docs assurance, release smoke, changed-spec and the inline CI third-party guard |
| `legacy-aliases-preserved` | package `lint`, `selftest`, `typecheck`, `boundaries` keep their alias names and commands; `selftest` extends only with the wired standalone suites and quoted recursive typed glob, and only `check:catalog`, `release:check`, `docs:check`, `lint:code` and `security:deps` are added |
| `code-lint-baseline` | `code-lint` (`npm run lint:code`) is mandatory read-only type-aware lint-only baseline enforcement in fast/full/ci and the `static` CI job; not wired into hook/selftest, keeps each existing finding explicit in `scripts/lib/fixtures/oxlint-baseline.json` without wildcard suppression, and adds no formatter, auto-fix or network fallback |
| `ci-coverage-flag` | CI `eval-harness-tests` runs `node --test --experimental-test-coverage scripts/lib/evals/*.test.mjs` in the `tests` job; report only, no floor |
| `paid-evals-local-only` | no `eval.mjs run` / `eval.mjs compare` / `inspect --judge` in workflow, package scripts, hook or pipeline gates |
| `install-variants` | each parallel Linux CI work job runs `npm ci --ignore-scripts --no-audit --no-fund` once, hook installs only when `.bin/depcruise` is absent, pipeline `lint` uses `--silent` `npm ci` |

## Commands and observed results

| Command | Result |
| --- | --- |
| `node --test scripts/lib/check-catalog.test.mjs` | exit 0 — `tests 11`, `pass 11`, `fail 0` (extended for SPEC-0207 safe-glob validation, duplicate-discovery rejection and standalone/typed-glob parity; SPEC-0212 catalog/count/code-lint parity scenarios; SPEC-0213 multi-job Linux partition, aggregate and negative platform drift scenarios; SPEC-0214 `dependency-baseline`/`security:deps` catalog, script, workflow and drift scenarios) |
| `node --test scripts/lib/dependency-baseline.test.mjs` | exit 0 — `tests 4`, `pass 4`, `fail 0` (real-repo pass/determinism, temporary-fixture negative policy scenarios with cleanup assertions, malformed/usage exit-2 and missing/invalid allowlist cases) |
| `node --test scripts/lib/ci-platform.test.mjs` | exit 0 — `tests 7`, `pass 7`, `fail 0` (SPEC-0213 positive Linux job/ownership/aggregate checks, fail-closed shell success/failure/cancelled/skipped/missing statuses and negative mutation fixtures; SPEC-0214 mandatory `npm run security:deps` static step and 18 catalog CI steps) |
| `npm run lint:code` | exit 0 — `ok code lint — 85 findings across 50 files match 85 explicit baseline entries; 0 new, 0 stale` (SPEC-0212 current-tree re-measurement; historical SPEC-0210 baseline 84 findings/12 files at `d5a10f6`) |
| `node --test scripts/lib/code-lint.test.mjs` | exit 0 — `tests 6`, `pass 6`, `fail 0` (real-tree pass, rule firing, clean fixture, new/stale/fingerprint drift, malformed baseline/config/tool-absence/no-npx and no-write/cleanup controls) |
| `node --test scripts/check-staleness.test.mjs` | exit 0 — `tests 7`, `pass 7`, `fail 0` (previously unwired standalone suite, now catalog `staleness-tests`) |
| `node --test skills/rust-luminary/scripts/scan.test.mjs` | exit 0 — `tests 4`, `pass 4`, `fail 0` (previously unwired standalone suite, now catalog `rust-luminary-tests`) |
| `node --test "src/**/*.test.ts"` | exit 0 — `tests 6`, `pass 6`, `fail 0` (recursive typed glob discovers `src/kernel/contracts/markdown.test.ts`, catalog `typed-tests`) |
| `node --test scripts/lib/test-integrity.test.mjs` | exit 0 — `tests 4`, `pass 4`, `fail 0` (wiring/duplicate-discovery proof and temporary failing-typed-test exit-1 probe) |
| `node --test scripts/lib/property-baseline.test.mjs` | exit 0 — `tests 3`, `pass 3`, `fail 0` |
| `node --test scripts/lib/property-invariants.test.mjs` | exit 0 — `tests 12`, `pass 12`, `fail 0` (default budget; deep mode passes identically) |
| `node --test scripts/lib/property-storage.test.mjs` | exit 0 — `tests 10`, `pass 10`, `fail 0` (default and `PERITIA_PROPERTY_DEEP=1` budgets) |
| `node --test scripts/lib/targeted-mutation.test.mjs` | exit 0 — `tests 4`, `pass 4`, `fail 0` (25 seeds: 22 detected, 1 equivalent, 2 excluded) |
| `node --test scripts/lib/release-archive.test.mjs` | exit 0 — `tests 16`, `pass 16`, `fail 0` (includes fast-check/pure-rand/Stryker/dev-tool archive/checkout/smoke exclusion) |
| `npm run security:deps` | exit 0 — `ok dependency baseline — package agent-skills@1.0.0; lockfileVersion 3; 1 runtime package; 296 dev-only; 297 non-root entries; 1 install-script entry (@swc/core); 0 errors` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-catalog.mjs --json` | exit 0 — `ok: true`, `summary.errors: 0`, `summary.checks: 20`, `summary.profiles: 4`, `summary.intentionalDifferences: 8`, `findings: []` |
| `node scripts/check-catalog.mjs --help` | exit 0 — usage text |
| `npx tsc --noEmit` | exit 0 — empty stdout (0 bytes), empty stderr (0 bytes) (`SPEC-0214` re-observation with pinned dev tooling) |
| `npm run --silent boundaries` | exit 0 — `✔ no dependency violations found (174 modules, 565 dependencies cruised)` (`SPEC-0214` re-observation; new baseline checker is a maintainer script not imported by runtime src) |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 760`, `pass 760`, `fail 0`, `duration_ms 82504.357083` (`SPEC-0214` re-observation including `dependency-baseline.test.mjs`, `ci-platform.test.mjs`, `test-integrity.test.mjs`, check-catalog and migration-rule tests) |
| `node scripts/eval.mjs check --root skills` | exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.` (existing fixture warnings only), `No findings.` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0180-check-catalog-and-ci-enforcement.md --base HEAD~1` | exit 0 — no errors; one warning `depends_on-asymmetric` (SPEC-0179 does not list SPEC-0180 in `blocks:`) (historical SPEC-0180 row) |

Rows labelled for other specs (for example the `SPEC-0180` spec-check row) are
historical observations retained from their slice. Catalog parity counts (20
checks, 4 profiles, 8 intentional differences), the SPEC-0214 offline
dependency-baseline gate and the SPEC-0213 multi-job Linux workflow partition,
aggregate and mutation results are current re-observations on this branch; the
exact full-suite and platform-evidence results are recorded in
[`ci-platform-coverage.md`](ci-platform-coverage.md) and
[`dependency-security-baseline.md`](dependency-security-baseline.md).

Warm single local timing for `node scripts/check-catalog.mjs` (macOS arm64):
`/usr/bin/time -p` → `real 0.30`, `user 0.03`, `sys 0.01` (one sample, not a
benchmark). The validator reads five repository inputs and glob expansions; it
never spawns a check, runs a model, touches the network or writes state.

`node scripts/check-catalog.mjs --json` order and keys are fixed by literal
construction, findings are sorted by rule/subject/message, and no timestamp or
random data is emitted. Running the text command twice produced byte-identical
output (covered by the test suite).

## Negative and positive fixtures

`scripts/lib/check-catalog.test.mjs` verifies the real repository exits 0 and
uses temporary fixture roots and in-memory catalog mutations (cleaned up in
`finally`) for:

- catalog integrity: duplicate ID (`duplicate-check-id`), unknown profile
  (`unknown-profile`), required check downgraded to advisory
  (`required-advisory-downgrade`), removed required check
  (`missing-required-check`/`unknown-check`);
- repository parity: changed/removed package script (`package-drift`), changed
  or unexpected runtime dependency pin (`package-drift`, added for the SPEC-0195
  Commander pin), changed exact dev dependency range and unexpected dev
  dependency (`package-drift`, added for the SPEC-0203 dev-only fast-check pin,
  SPEC-0206 `@stryker-mutator/core` version drift and SPEC-0212 `lint:code`
  script drift), removed/missing or `continue-on-error` `lint:code` workflow
  step (`workflow-drift`), removed
  or `continue-on-error` workflow step (`workflow-drift`), missing required
  `release` smoke step and `release:check` script drift (`workflow-drift`/
  `package-drift`), missing docs-assurance workflow step, `continue-on-error`
  on docs assurance, `docs:check` script drift and missing
  `scripts/check-docs-assurance.mjs` (`workflow-drift`/`package-drift`/
  `missing-file`), local-only `check-evidence` leaked into CI
  (`intentional-difference-mismatch`/`workflow-drift`), removed hook command
  (`hook-drift`), removed pipeline `selftest` command (`pipeline-drift`),
  missing referenced script (`missing-file`), empty test globs including the
  new typed/standalone globs (`empty-test-glob`), unsafe or quoted `testGlobs`
  and `argv` shell syntax (`unsafe-glob`/`shell-in-argv`, in-memory), and
  duplicate test-file discovery (`duplicate-test-discovery`, in-memory) — each
  CLI failure exits 1;
- multi-job Linux platform drift (SPEC-0213, temporary fixture roots cleaned in
  `finally`): PR path filter (`workflow-path-filter`), non-Linux runner
  (`workflow-runner`), matrix/strategy (`workflow-matrix`), top-level write or
  missing read-only permissions (`workflow-permissions`), unpinned action
  (`workflow-action-pin`), duplicated mandatory command (`workflow-drift`),
  aggregate not `always()` or weak/untrusted result env (`workflow-aggregate`);
  `scripts/lib/ci-platform.test.mjs` covers those plus missing commands/install,
  wrong job ownership, Node setup, timeout, `continue-on-error`, aggregate
  needs and fail-closed shell success/failure/cancelled/skipped/missing
  statuses;
- usage/read/parse: unknown option, malformed `package.json` and missing root
  input exit 2;
- workflow wiring: mandatory commands present exactly once across the
  `static`/`tests`/`release` work jobs without `continue-on-error` (with one
  `npm ci --ignore-scripts --no-audit --no-fund` per work job), legacy steps
  preserved, PR-only spec step delegates to
  `node scripts/check-changed-specs.mjs --base "$BASE_SHA"` in `static` and the
  inline shell loop is gone, and the single `validate` aggregate has
  `if: always()`, `needs: [static, tests, release]`, explicit `needs.*.result`
  env and a fail-closed `test ... = success` shell check with no untrusted
  event/input interpolation;
- dependency/lockfile baseline (SPEC-0214): `scripts/lib/dependency-baseline.test.mjs`
  proves the real repository passes deterministically and exercises isolated
  temporary fixtures for unpinned dependency, missing/dev-mismatched runtime
  package, runtime metadata/allowlist mismatch, runtime closure mismatch, dev
  closure not dev, missing/invalid integrity, missing/non-permissive license,
  file/git/http/missing resolved source, unexpected/stale install-script
  allowlist, root name/version/dependency mismatch, lockfileVersion mismatch,
  missing lock entry, invalid lock version/path, malformed JSON/usage exit 2
  and missing/invalid allowlist; temporary fixture roots are removed and
  asserted absent on every path;
- changed-spec helper in temporary git repositories: missing/empty/invalid
  `--base` and unknown option exit 2; valid base with no changed specs exits 0
  with `no changed specs against <base>`; a valid spec exits 0, a failing
  changed spec exits 1; a copied helper with stub `spec-check.mjs` records
  direct argv `--spec <path> --base <base>` for paths containing spaces, a
  newline and a rename intact.

The tests do not modify the real repository, CI configuration, dependencies or
the local evidence store; dependency-drift scenarios mutate only temporary
fixture copies.

## CI wiring and changed-spec enforcement

`.github/workflows/skills.yml` now runs three bounded parallel Linux work jobs
(`static`, `tests`, `release`) on pinned `ubuntu-24.04`/Node 24 with top-level
`permissions: contents: read`, SHA-pinned checkout/setup-node actions with
version comments, `fetch-depth: 0`/`persist-credentials: false` and one
`npm ci --ignore-scripts --no-audit --no-fund` per work job. `static` runs the
boundary, typecheck, `lint:code`, `security:deps` dependency baseline, catalog,
docs-assurance, validate-skills, eval-check, PR-only changed-spec,
sensor-parity and inline third-party-guard steps; `tests` runs the coverage
harness tests plus lib/bootstrap/staleness/rust-luminary/typed test suites;
`release` runs `check-consumer-smoke`. Every
mandatory command appears exactly once; there is no `continue-on-error`, path
filter, matrix, macOS/Windows runner or write permission. The single stable
aggregate job named `validate` runs `if: always()` with
`needs: [static, tests, release]` and a fail-closed check that each needed
result is exactly `success` (failure, cancellation or skip fails the
aggregate); it contains no mandatory catalog command and no untrusted
event/input interpolation. The PR-only step lives in `static` and is:

```yaml
- name: Spec contract for changed specs
  if: github.event_name == 'pull_request'
  env:
    BASE_SHA: ${{ github.event.pull_request.base.sha }}
  run: node scripts/check-changed-specs.mjs --base "$BASE_SHA"
```

`scripts/check-changed-specs.mjs` requires a non-empty `--base <ref>`, verifies
it with `git rev-parse --verify --quiet <ref>^{commit}`, collects paths with
`git diff -z --name-only --diff-filter=ACMR <base>...HEAD -- docs/specs
docs/specs/active`, splits on NUL, sorts deterministically, and runs
`node scripts/spec-check.mjs --spec <path> --base <base>` per path with direct
argv (no shell). It exits 1 on any failing spec, 2 on usage/invalid-base/git
errors, and 0 with an explicit message for a valid base with no changed specs.
It reuses `scripts/spec-check.mjs` and duplicates none of its logic.

`package.json` gains `"check:catalog": "node scripts/check-catalog.mjs"`,
(for `SPEC-0184`) `"release:check": "node scripts/check-consumer-smoke.mjs"`,
(for `SPEC-0186`) `"docs:check": "node scripts/check-docs-assurance.mjs"` and
(for `SPEC-0212`/ADR-0014) `"lint:code": "node scripts/check-code-lint.mjs"`
plus the exact dev-only `oxlint@1.98.0`/`oxlint-tsgolint@7.1.2000` pins and
(for `SPEC-0214`) `"security:deps": "node scripts/check-dependency-baseline.mjs"`.
`.github/workflows/skills.yml` adds the mandatory `npm run lint:code` step
(`SPEC-0212`) and mandatory `npm run security:deps` static step (`SPEC-0214`)
without `continue-on-error`; `.githooks/pre-commit` and `docs/pipeline.md` are
unchanged by `SPEC-0212`/`SPEC-0214` (intentional difference).
The SPEC-0207 extension changes only the body of the existing `selftest`
script: it appends `node --test scripts/check-staleness.test.mjs`,
`node --test skills/rust-luminary/scripts/scan.test.mjs` and the quoted
recursive `node --test "src/**/*.test.ts"` while preserving every existing
`.mjs` glob and script name. `.githooks/pre-commit` and the CI `validate` job
add the same three test commands; `.github/workflows/skills.yml` keeps every
existing mandatory step and adds no `continue-on-error`. No new package script,
CI job or catalog executable was added by SPEC-0207 (the three new catalog
checks are entries in the existing validator).
`SPEC-0195` added no package script, CI job or catalog check at its slice; it
adds only the declared exact `dependencies: { "commander": "15.1.0" }` entry
and matching `package-lock.json` root/commander runtime metadata (no package
scripts, devDependencies or workflows change). `SPEC-0203` adds only the exact dev-only
`devDependencies: { "fast-check": "5.0.1" }` entry and matching lock entries for
`fast-check@5.0.1` plus transitive `pure-rand@8.4.2` (both `"dev": true`, MIT,
integrity/resolved matched; no package scripts, workflows or runtime
dependency change; see [`property-testing.md`](property-testing.md)). `SPEC-0206`
adds only the exact dev-only `devDependencies: { "@stryker-mutator/core": "10.2.0" }`
entry and matching lock entries for its 187-entry dev-only closure (161 unique
package names, 166 unique `name@version` pairs, 28 nested entries; nested
`commander@14.0.3` dev-only; root runtime `commander@15.1.0` unchanged; no
package scripts, workflows or runtime dependency change; see
[`targeted-mutation.md`](targeted-mutation.md)). In `SPEC-0195` no
`docs/pipeline.md`,
`scripts/spec-check.mjs`, eval harness, contract, CLI or frozen artifact was
changed except the declared 26-file scope. `.github/workflows/skills.yml` adds the mandatory
`node scripts/check-consumer-smoke.mjs` validate step (SPEC-0184) and
`node scripts/check-docs-assurance.mjs` validate step (SPEC-0186) without
`continue-on-error` (SPEC-0207 adds its three test steps without
`continue-on-error`); the separate tag-triggered draft workflow and its static
checks are recorded in [`release-archive.md`](release-archive.md).

`SPEC-0213` restructures only the declared `.github/workflows/skills.yml` plus
the catalog/tests and evidence/doc scope: no package script, dependency,
lockfile, `docs/pipeline.md`, `.github/workflows/release.yml`, release archive
behavior, production/CLI/schema/authority behavior, branch protection/ruleset
or GitHub admin setting was changed; at that slice the catalog counts remained
19 checks, 4 profiles and 8 intentional differences. `SPEC-0214` adds only the
offline dependency-baseline checker/package script/static CI step/catalog
entry, its model-free positive/negative tests and the evidence/doc updates: no
dependency, lockfile, scanner/SBOM/PKI, archive, policy, production behavior,
runner or GitHub admin change; catalog counts are now 20 checks, 4 profiles and
8 intentional differences.

## Honest limits

- **CI negative-PR evidence is pending.** Work per policy stays local (no push,
  no GitHub Actions run), so the workflow wiring is verified statically by
  tests and inspection; the actual parallel Linux jobs, fail-closed aggregate
  status and a failing-PR check remain unobserved until the branch is pushed.
- **Linux-only current workflow.** `.github/workflows/skills.yml` pins
  `ubuntu-24.04` / Node 24 for the three parallel work jobs and the `validate`
  aggregate; no macOS runner was added (human declined it), Windows remains
  unsupported/unclaimed, and there is no matrix, path filter, caching, coverage
  floor/ratchet, formatter/format ratchet, Dependabot or
  ruleset/branch-protection change in this slice. A required-status setting for
  `validate` and GitHub admin/branch protection are unverified human follow-ups.
  The `SPEC-0212` lint gate is lint-only against an explicit baseline and is
  verified locally on macOS arm64; its Linux CI step is wired statically and
  remains unobserved until push. The separate `v*`-tag-triggered
  `.github/workflows/release.yml` draft-release workflow is statically tested
  in `scripts/lib/consumer-smoke.test.mjs` and recorded in
  [`release-archive.md`](release-archive.md), not a live CI/publication run.
- **Release workflow publication is unobserved.** The release archive/draft
  workflow static checks and catalog parity are local; no push/tag/workflow run
  or GitHub publication occurred in this slice (`SPEC-0184`). See
  [`release-archive.md`](release-archive.md) for observed vs unobserved limits.
- **Static parity only.** `check-catalog.mjs` never executes any catalog check;
  it validates structure, declarations, referenced files/globs and source
  parity. Timeouts/effects/exit semantics are declared catalog metadata, not
  enforced by a new runner. It cannot prove a check passes its own logic; the
  separate gates above do that.
- **Local evidence store.** `check-evidence` remains local-only because CI has
  no `~/.local/share/opencode/evals/runs`; its missing-store warning behavior is
  unchanged and the catalog makes the local/CI difference explicit.
- **Dependency baseline limits.** `dependency-baseline`/`security:deps` is an
  offline read-only policy check over package/lock metadata, not a vulnerability
  scanner, SBOM, signing/PKI or clean-bill claim; its one bounded `npm audit`
  advisory snapshot and unexecuted human GitHub admin checklist are recorded in
  [`dependency-security-baseline.md`](dependency-security-baseline.md), and
  GitHub admin/branch-protection state remains unverified.
- **Paid evaluations excluded.** No model call, network call, paid draw or
  behavioural evidence was produced; paid evals remain explicit local actions.
