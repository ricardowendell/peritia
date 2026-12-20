# Linux CI platform coverage and fail-closed aggregate validate status (`SPEC-0213`/`SPEC-0214`)

Model-free evidence for the `SPEC-0213` bounded `V2.31.0` CI slice: the single
serial `.github/workflows/skills.yml` `validate` job is restructured into three
bounded parallel Linux-only work jobs (`static`, `tests`, `release`) on pinned
`ubuntu-24.04` / Node 24, while one stable aggregate status named `validate`
fails closed unless every needed result is exactly `success`. Every existing
mandatory command and the `SPEC-0212` `npm run lint:code` gate still run exactly
once across the work jobs. `SPEC-0214` then adds only the offline, model-free
mandatory `npm run security:deps` dependency baseline step to the `static` job
(catalog check `dependency-baseline`, 20 checks/4 profiles/8 differences); no
runner, dependency, lockfile, archive, workflow action, runner matrix, path
filter, write permission, secret, `pull_request_target`, `continue-on-error` or
GitHub admin/branch-protection change is introduced, and no macOS or Windows
runner is added (the human declined macOS; Windows unsupported/unclaimed).

Related owners: [`scripts/lib/check-catalog.mjs`](../../scripts/lib/check-catalog.mjs),
[`scripts/lib/check-catalog.test.mjs`](../../scripts/lib/check-catalog.test.mjs),
[`scripts/lib/ci-platform.test.mjs`](../../scripts/lib/ci-platform.test.mjs),
[`scripts/lib/workflow-security.mjs`](../../scripts/lib/workflow-security.mjs),
[`.github/workflows/skills.yml`](../../.github/workflows/skills.yml),
[`docs/evals/check-catalog.md`](check-catalog.md) and
[`docs/security/threat-model.md`](../security/threat-model.md).

## Static workflow evidence

The workflow declares top-level `permissions: contents: read` (no write scope),
`on:` `push` (`branches: [main]`) and `pull_request` with no `paths` or
`paths-ignore` filters, and no `pull_request_target` or secrets reference.
Every job runs on pinned `ubuntu-24.04` with a bounded `timeout-minutes` and
pins both remote actions to verified immutable 40-hex commit SHAs with readable
version comments (the same pins used by `scripts/lib/workflow-security.test.mjs`):

- `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1` (`# v7.0.1`),
  `fetch-depth: 0`, `persist-credentials: false`;
- `actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` (`# v7.2.0`),
  `node-version: 24`.

| Job | Purpose | Runner / Node | Timeout | Notes |
| --- | --- | --- | --- | --- |
| `static` | Static checks, dependency baseline, docs, corpus, PR changed-spec and guard | `ubuntu-24.04` / Node 24 | 20 min | one `npm ci --ignore-scripts --no-audit --no-fund`; conditional only on the PR-only changed-spec step |
| `tests` | Harness and library test suites | `ubuntu-24.04` / Node 24 | 25 min | one `npm ci --ignore-scripts --no-audit --no-fund`; `node --version` informational output |
| `release` | Release archive/consumer smoke | `ubuntu-24.04` / Node 24 | 15 min | one `npm ci --ignore-scripts --no-audit --no-fund`; step timeout 10 min |
| `validate` | Stable required aggregate status | `ubuntu-24.04` / Node 24 | 5 min | `name: validate`, `if: always()`, `needs: [static, tests, release]`, fail-closed result check |

Each work job is independent (no `needs`, no job-level `if`) so they execute in
parallel; the `validate` aggregate contains no mandatory catalog command, no
matrix/runner drift and no untrusted event/input interpolation.

## Exact command partition (each mandatory command once)

Because parallel GitHub jobs do not share a workspace, each of the three work
jobs runs `npm ci --ignore-scripts --no-audit --no-fund` once before its checks
(the documented install variant in the catalog); all mandatory check commands
run exactly once overall.

| Job | Mandatory commands / checks |
| --- | --- |
| `static` | `npm ci --ignore-scripts --no-audit --no-fund`; `npm run boundaries`; `npm run typecheck`; `npm run lint:code`; `npm run security:deps`; `node scripts/check-catalog.mjs`; `node scripts/check-docs-assurance.mjs`; `node scripts/validate-skills.mjs --root skills`; `node scripts/eval.mjs check --root skills`; PR-only `node scripts/check-changed-specs.mjs --base "$BASE_SHA"` (with `BASE_SHA: ${{ github.event.pull_request.base.sha }}`); `node scripts/check-sensor-parity.mjs`; inline third-party-skills guard (`test -f LICENSE`, `git ls-files skills` pattern check) |
| `tests` | `npm ci --ignore-scripts --no-audit --no-fund`; `node --version` (informational); `node --test --experimental-test-coverage scripts/lib/evals/*.test.mjs`; `node --test scripts/lib/*.test.mjs`; `node --test skills/bootstrap-project-harness/scripts/*.test.mjs`; `node --test scripts/check-staleness.test.mjs`; `node --test skills/rust-luminary/scripts/scan.test.mjs`; `node --test "src/**/*.test.ts"` |
| `release` | `npm ci --ignore-scripts --no-audit --no-fund`; `node scripts/check-consumer-smoke.mjs` |
| `validate` | Fail-closed aggregate shell only; no catalog command duplicated |

`check-evidence` stays local-only (no eval store in CI); `spec-check` stays
PR-only via `check-changed-specs` in `static`. Both remain declared catalog
intentional differences.

## Fail-closed aggregate `validate` semantics

```yaml
  validate:
    name: validate
    if: always()
    needs: [static, tests, release]
    runs-on: ubuntu-24.04
    timeout-minutes: 5
    steps:
      # pinned checkout/setup-node omitted here for brevity
      - name: Require every work job to succeed
        env:
          STATIC_RESULT: ${{ needs.static.result }}
          TESTS_RESULT: ${{ needs.tests.result }}
          RELEASE_RESULT: ${{ needs.release.result }}
        run: test "$STATIC_RESULT" = success && test "$TESTS_RESULT" = success && test "$RELEASE_RESULT" = success
```

`if: always()` keeps the aggregate present when an upstream job fails or is
skipped; explicit `needs` names every work job; the shell chain exits nonzero
unless every result is exactly `success` (so `failure`, `cancelled`, `skipped`
or a missing value fails closed). The values come only from trusted
`needs.<job>.result` expressions; there is no `github.event`/input
interpolation in the aggregate. The aggregate is the single stable status name
`validate`; branch protection/ruleset configuration that might require it is
not changed or verified here.

## Linux-only decision and bounds

- **Linux only:** every job is pinned to `ubuntu-24.04` with Node 24. No
  macOS runner is added (the human declined it), and Windows remains
  unsupported/unclaimed. No runner matrix or `strategy` exists.
- **No silent skips:** work jobs are unconditional; the only conditional step
  is the existing PR-only changed-spec step. No path filters, job/step
  `continue-on-error`, write permission, secret, `pull_request_target`, formatter,
  network fallback or new action/dependency/package script is added.
- **No policy/release/admin change:** `docs/pipeline.md`, `.github/workflows/release.yml`,
  release archive behavior/allowlists, production/CLI/schema/authority behavior,
  dependencies/lockfile and GitHub admin settings are outside this slice and
  unchanged.

## Catalog and validator extension

`scripts/lib/check-catalog.mjs` remains import-free, pure and text-in/text-out.
It now parses the multi-job workflow (`parseWorkflowJobs`), validates platform
and job invariants (`validateWorkflowPlatform`) and feeds the same findings into
`validateCatalog`/`scripts/check-catalog.mjs`; `parseWorkflowValidateJob`
remains compatible for callers/tests. The `WORKFLOW` catalog records the job
partition (`workJobs`, per-job `steps`, per-job installs), pinned runner/Node
requirement and aggregate `validate` contract (`if`, `needs`, result env names
and fail-closed shell run).

The validator rejects: missing/unexpected jobs; non-Linux runners or matrices;
missing/extra/non-read or write permissions; path filters or unexpected
triggers; missing/unpinned/version-comment-less/unexpected actions; missing
Node 24 setup, checkout `fetch-depth`/credential persistence drift; unbounded or
missing timeouts; `continue-on-error`; conditional work jobs/required steps;
missing, duplicated, wrong-job or unexpected commands; missing/duplicated
per-job installs; and aggregate non-`always()`, missing/duplicate `needs`,
untrusted/missing result env or weakened fail-closed run. Catalog counts are
**20 checks, 4 profiles and 8 intentional differences** after `SPEC-0214` adds
`dependency-baseline` (the existing catalog check and profile/difference entries
are extended, not increased; `SECURITY`/dependency evidence is in
[`dependency-security-baseline.md`](dependency-security-baseline.md)).

## Negative-control outcomes

`scripts/lib/ci-platform.test.mjs` mutates the real workflow text in memory
(precondition asserted before each mutation; no repository files are written)
and asserts the validator reports the expected error rule; it also executes the
aggregate shell with `sh` against synthetic result values. `check-catalog.test.mjs`
covers CLI exit-1 mutation scenarios in temporary fixture roots cleaned in
`finally`. Observed outcomes:

| Mutation / control | Expected finding / outcome |
| --- | --- |
| `runs-on: macos-15`, `macos-latest`, `windows-latest`, `ubuntu-latest` | rejected by `workflow-runner`; real workflow has no macOS/Windows runner |
| `paths` / `paths-ignore` under `pull_request` or `push` | rejected by `workflow-path-filter` |
| `strategy`/`matrix` inserted in a work job | rejected by `workflow-matrix` |
| top-level `contents: write`, missing permissions, job-level write | rejected by `workflow-permissions` |
| unpinned action tag, missing version comment | rejected by `workflow-action-pin` |
| `continue-on-error: true` or `false`, conditional work job/step | rejected by `workflow-drift` |
| missing/zero job timeout | rejected by `workflow-timeout` |
| missing command, duplicated command (separate or same-run duplicate), missing/duplicate install | rejected by `workflow-drift` |
| command moved to another job, extra job | rejected by `workflow-drift` / `workflow-job-ownership` |
| missing `setup-node`, wrong Node version, checkout credentials persisted | rejected by `workflow-node-setup` / `workflow-drift` |
| unexpected command/job in aggregate; aggregate `if: success()`; missing/duplicate `needs`; missing/untrusted result env; weakened or accepting non-`success` run | rejected by `workflow-aggregate` / `workflow-drift` |
| aggregate shell with all three results `success` | exit `0` |
| aggregate shell with any result `failure`, `cancelled`, `skipped` or missing | nonzero exit (fail closed) |

## Observed local commands and results

Environment: macOS arm64, Node `v24.22.3`, npm `11.19.1`; dependencies installed
in the worktree with `npm ci --ignore-scripts --no-audit --no-fund --offline`
(244 packages). Results below were observed in this worktree; local host results
do not establish live GitHub runner behavior.

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/ci-platform.test.mjs` | exit 0 — `tests 7`, `pass 7`, `fail 0` |
| `node --test scripts/lib/check-catalog.test.mjs` | exit 0 — `tests 11`, `pass 11`, `fail 0` |
| `node --test scripts/lib/dependency-baseline.test.mjs` | exit 0 — `tests 4`, `pass 4`, `fail 0` |
| `node --test scripts/lib/workflow-security.test.mjs` | exit 0 — `tests 13`, `pass 13`, `fail 0` |
| `node --test scripts/lib/test-integrity.test.mjs` | exit 0 — `tests 4`, `pass 4`, `fail 0` |
| `node --test scripts/lib/typescript-migration-rules.test.mjs` | exit 0 — `tests 8`, `pass 8`, `fail 0` |
| `npm run security:deps` | exit 0 — `ok dependency baseline — package agent-skills@1.0.0; lockfileVersion 3; 1 runtime package; 296 dev-only; 297 non-root entries; 1 install-script entry (@swc/core); 0 errors` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 760`, `pass 760`, `fail 0`, `duration_ms 82504.357083` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-catalog.mjs --json` | exit 0 — `ok: true`, `summary.checks: 20`, `summary.profiles: 4`, `summary.intentionalDifferences: 8`, `findings: []` |
| `npx tsc --noEmit` | exit 0 — empty stdout (0 bytes), empty stderr (0 bytes) |
| `npm run --silent boundaries` | exit 0 — `✔ no dependency violations found (174 modules, 565 dependencies cruised)` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots.` / `All clear.` |
| `node scripts/eval.mjs check --root skills` | exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.` / `No findings.` (existing fixture warnings only) |
| `node --test scripts/lib/check-catalog.test.mjs` negative CLI scenarios | exit 1 on every mutated temporary fixture root; temp roots removed in `finally` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0213-linux-ci-platform-coverage.md --base HEAD~1` | exit 0 — no errors (checked after the local commit) |

## Honest limits

- **No live GitHub run observed.** Work stays local per policy (no push, tag or
  paid/model draw). The parallel Linux jobs, required aggregate check and a
  failing-PR scenario have not been observed on GitHub Actions; the workflow is
  verified statically here.
- **Admin settings unverified.** Branch protection, rulesets, required-status
  configuration for `validate`, Dependabot, CodeQL, secret scanning, release
  environment protection and other GitHub admin settings are not changed or
  verified by this slice; no live-CI or branch-protection claim is made.
- **Static validator limits.** `scripts/check-catalog.mjs` parses the YAML
  subset used by this workflow and never executes the workflow or any catalog
  check; it proves declared parity/structure, not GitHub runner semantics. The
  aggregate shell behavior is simulated locally with `sh` against synthetic
  `needs.*.result` values (including `failure`, `cancelled`, `skipped`), not a
  live runner cancellation event.
- **Linux-only decision.** macOS runner support was declined by the human and
  Windows remains unsupported/unclaimed; local verification ran on macOS arm64
  Node `v24.22.3`, while CI targets pinned `ubuntu-24.04` Node 24 and is
  statically wired only.
- **No scope expansion.** `SPEC-0214` adds only the offline dependency baseline
  package script `security:deps` and mandatory `static` CI step (no runner,
  dependency, lockfile, policy, release workflow, production/CLI/schema/authority
  behavior, scanner, SBOM, PKI or admin automation was added or claimed); the
  `SPEC-0213` job/aggregate contract is unchanged.
