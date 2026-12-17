# Peritia gate dogfood proposal: run the top-level test suite in every gate

**Status: `proposed` — NOT APPLIED.** This slice changes no policy, CI workflow,
hook, package script, source or test file. The exact proposed diff is below for
a separate human-gated change; no automatic promotion or policy mutation is
performed here.

- Date: 2026-12-17
- Base snapshot: `d54f0cf` (`docs(prompts): add stamped prompts for SPEC-0167 and SPEC-0168`)
- Host/runtime: macOS (`darwin`, arm64), Node `v24.22.3`, npm `11.19.1`
- Lifecycle state: `proposed` (operation: `introduce` a gate step for an
  existing test suite; not `observing`, `advisory` or `enforced`).

## Gate inventory inspected

Read-only inspection of `docs/pipeline.md`, `.github/workflows/skills.yml`,
`package.json`, `.githooks/pre-commit`, `.dependency-cruiser.mjs` and
`CONTRIBUTING.md` shows the current test-gate surfaces:

| Surface | Test commands present | Top-level `scripts/*.test.mjs`? |
| --- | --- | --- |
| `docs/pipeline.md` `selftest` | `scripts/lib/evals/*.test.mjs`, `scripts/lib/*.test.mjs`, `skills/bootstrap-project-harness/scripts/*.test.mjs`, sensor parity, evidence audit | No |
| `package.json` `selftest` | same test globs plus eval check and sensor parity | No |
| `.github/workflows/skills.yml` | `scripts/lib/evals/*.test.mjs` (coverage), `scripts/lib/*.test.mjs`, bootstrap tests, sensor parity | No |
| `.githooks/pre-commit` | eval check, `scripts/lib/evals/*.test.mjs`, `scripts/lib/*.test.mjs`, bootstrap tests, sensor parity, evidence audit | No |
| `CONTRIBUTING.md` "What CI enforces" | same list as workflow (plus PR-only `spec-check`) | No |

The repository has exactly one top-level test file, tracked and not referenced
by any of those surfaces:

```sh
$ git ls-files | grep -E '^scripts/[^/]+\.test\.mjs$'
scripts/check-staleness.test.mjs
$ rg -n "check-staleness" package.json docs/pipeline.md \
    .github/workflows/skills.yml .githooks/pre-commit \
    CONTRIBUTING.md docs/README.md README.md
# exit 1 (no output)
```

`docs/cli.md` notes that `check-staleness.test.mjs` is the one top-level
`*.test.mjs` and is a `node:test` file, not an entry point; it simply never
entered a gate. The CLI it tests (`scripts/check-staleness.mjs`) is a separate
question and is deliberately **not** proposed for gating (see rejected
alternatives).

## Measurements

All commands are model-free and read-only on the base snapshot; the temporary
HOME probe used the absolute Node binary and a temporary directory that was
removed. `git status --porcelain` was empty before and after.

### Baseline and headroom

```sh
$ node --test scripts/*.test.mjs
# tests 7 / suites 0 / pass 7 / fail 0 / duration_ms 312.212042
$ node --test scripts/lib/*.test.mjs
# tests 370 / pass 370 / fail 0 / duration_ms 35920.367667
$ node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear. (exit 0)
$ node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings (exit 0)
```

- **Baseline gap:** 1 tracked top-level test file / 7 passing tests, 0 of 4 gate
  surfaces invoking them.
- **Headroom:** 7/7 tests already pass; 0 current failures and 0 tracked files
  would fail the proposed step today. The headroom is gate coverage, not a
  threshold to lower; no new test or source fix is required.
- **HOME/store independence:** with a fresh temporary `HOME`, the suite still
  reported 7 tests / 7 pass / 0 fail (`duration_ms 247.794625`); it creates its
  own temp fixtures under the OS temp directory and cleans them in `finally`.

### Latency and cost

```sh
$ for i in 1 2 3; do /usr/bin/time -p node --test scripts/*.test.mjs >/dev/null; done
real 0,52
real 0,59
real 0,63
```

- Median wall time: **0.59 s** (range 0.52–0.63 s) on this host, including Node
  startup; the in-runner `duration_ms` measured `312.21 ms`.
- Compared with the measured `scripts/lib/*.test.mjs` baseline (`duration_ms
  35920.37`), the added step is roughly 1.6% of that run (derived arithmetic;
  not a CI runner claim).
- Cost: no new dependency, install, network, model/provider call or paid draw.
  It uses the existing `node --test` runner. CI runner latency is unknown until
  a real workflow run after approval.

### False positives and churn

- The 7 tests use only OS temporary directories and explicit fixture paths; on
  this snapshot the suite fails 0/7 and leaves `git status --porcelain` empty
  (no repository writes, no store dependency).
- Observed false-positive count at this scope: **0**; the sample is this repo's
  current snapshot, not a universal claim. The tests' stale-cell/fresh-cell
  fixtures are positive/negative fixtures for the staleness logic itself; the
  proposed wiring adds the existing suite to the gate, and the suite's own
  negative fixtures remain green.
- **Churn:** 0 test/source changes; 7 tests already pass; proposed wiring edits
  6 files (one line/step each). Rollback is reverting those wiring edits.
- **Negative boundary:** `node scripts/check-staleness.mjs` currently reports
  `84 cited cell(s), 72 stale, 3 uncited citation(s)` on this checkout and
  `node scripts/check-staleness.mjs --check` exits `1`. Its CLI is not part of
  this proposal; the test suite proves the checker logic without gating the
  intentionally-red report.

## Proposed exact diff (unapplied)

Apply only after explicit human approval of this exact diff, in a separate
change. It adds the same guarantee — every tracked top-level test suite runs in
`selftest`, the pre-commit hook, CI and the documented command lists — as one
coherent wiring change set. No predicate or source change is needed; the
existing top-level test is the predicate.

```diff
--- a/docs/pipeline.md
+++ b/docs/pipeline.md
@@ -8,7 +8,7 @@
 run_records_dir: runs
 agents_dir: .opencode/agents
 lint: node scripts/validate-skills.mjs --root skills && npm ci --ignore-scripts --no-audit --no-fund --silent && npm run --silent boundaries
-selftest: node scripts/eval.mjs check --root skills && node --test scripts/lib/evals/*.test.mjs && node --test scripts/lib/*.test.mjs && node --test skills/bootstrap-project-harness/scripts/*.test.mjs && node scripts/check-sensor-parity.mjs && node scripts/check-evidence.mjs
+selftest: node scripts/eval.mjs check --root skills && node --test scripts/lib/evals/*.test.mjs && node --test scripts/lib/*.test.mjs && node --test scripts/*.test.mjs && node --test skills/bootstrap-project-harness/scripts/*.test.mjs && node scripts/check-sensor-parity.mjs && node scripts/check-evidence.mjs
 pdlc_version: ">=1.9.0"
 milestones:
   version: 1
--- a/package.json
+++ b/package.json
@@ -18,7 +18,7 @@
   },
   "scripts": {
     "lint": "node scripts/validate-skills.mjs --root skills",
-    "selftest": "node scripts/eval.mjs check --root skills && node --test scripts/lib/evals/*.test.mjs && node --test scripts/lib/*.test.mjs && node --test skills/bootstrap-project-harness/scripts/*.test.mjs && node scripts/check-sensor-parity.mjs",
+    "selftest": "node scripts/eval.mjs check --root skills && node --test scripts/lib/evals/*.test.mjs && node --test scripts/lib/*.test.mjs && node --test scripts/*.test.mjs && node --test skills/bootstrap-project-harness/scripts/*.test.mjs && node scripts/check-sensor-parity.mjs",
     "typecheck": "tsc --noEmit",
     "boundaries": "depcruise --config .dependency-cruiser.mjs src scripts bin skills/*/scripts"
   },
--- a/.github/workflows/skills.yml
+++ b/.github/workflows/skills.yml
@@ -59,6 +59,8 @@
       # Harness-side helpers that are not about evals, e.g. the backlog comment
       # append that works around the CLI's lossy parser (TASK-55).
       - run: node --test scripts/lib/*.test.mjs
+      # Top-level maintainer helpers (check-staleness.test.mjs) run in CI too.
+      - run: node --test scripts/*.test.mjs
       # The state script decides "complete" for every repo the bootstrap touches,
       # so its list and the templates must agree.
       - run: node --test skills/bootstrap-project-harness/scripts/*.test.mjs
--- a/.githooks/pre-commit
+++ b/.githooks/pre-commit
@@ -27,6 +27,7 @@
 node scripts/eval.mjs check --root skills > /dev/null
 node --test scripts/lib/evals/*.test.mjs > /dev/null
 node --test scripts/lib/*.test.mjs > /dev/null
+node --test scripts/*.test.mjs > /dev/null
 node --test skills/bootstrap-project-harness/scripts/*.test.mjs > /dev/null
 node scripts/check-sensor-parity.mjs > /dev/null
 node scripts/check-evidence.mjs > /dev/null
--- a/CONTRIBUTING.md
+++ b/CONTRIBUTING.md
@@ -400,6 +400,7 @@
 node scripts/spec-check.mjs --spec <changed spec> --base <PR base sha>   # pull requests only
 node --test scripts/lib/evals/*.test.mjs
 node --test scripts/lib/*.test.mjs
+node --test scripts/*.test.mjs
 node --test skills/bootstrap-project-harness/scripts/*.test.mjs
 node scripts/check-sensor-parity.mjs
 ```
--- a/README.md
+++ b/README.md
@@ -196,6 +196,7 @@
 node scripts/eval.mjs check --root skills         # parse/validate/stage all eval cases
 node --test scripts/lib/evals/*.test.mjs          # eval harness unit tests (575)
 node --test scripts/lib/*.test.mjs                # repository/capability tests (370)
+node --test scripts/*.test.mjs                    # top-level script tests (7)
 node --test skills/bootstrap-project-harness/scripts/*.test.mjs  # bootstrap tests (90)
 node scripts/check-sensor-parity.mjs              # JS/Python docs sensor parity
 node scripts/check-capability-transparency.mjs    # capability claims, host order and local links
@@ -509,6 +510,7 @@
 node scripts/eval.mjs check --root skills
 node --test scripts/lib/evals/*.test.mjs
 node --test scripts/lib/*.test.mjs
+node --test scripts/*.test.mjs
 node --test skills/bootstrap-project-harness/scripts/*.test.mjs
 node scripts/check-sensor-parity.mjs
 node scripts/check-evidence.mjs
```

## Risk override, rollback and expected cost

- **Risk override:** none proposed as default. If an emergency needs a bounded
  exception to skip the new step, it must name the exact commit/branch, reason,
  human authority, a compensating local `node --test scripts/*.test.mjs` run,
  expiry and follow-up — never a blanket or permanent bypass, and never a bypass
  of a mandatory security/release gate.
- **Rollback:** revert the six wiring/documentation hunks in one commit (or
  `git revert <commit>`); no state, cache, schema or data cleanup exists. The
  previous gates return to their measured baseline.
- **Expected cost:** ~0.6 s local/CI runner time per invocation, no dependency
  or network/model cost; 7 tests already pass; 0 tracked test/source churn.
- **Lifecycle:** currently `proposed`. On human approval it may move to
  `enforced` directly because the predicate already has zero churn and
  positive/negative fixtures, or first run `observing`/`advisory` if the owner
  wants a trial; either transition is recorded, never automatic.

## Rejected alternatives (retain baseline)

1. **Gate `node scripts/check-staleness.mjs --check`.** Rejected for now:
   `node scripts/check-staleness.mjs` reports 84 cited / 72 stale / 3 uncited
   and `--check` exits 1 on this checkout. Retain baseline (report-only) until
   the stale debt is remediated or a separate scoped risk override is approved.
2. **Make the `validate-skills` description budget warning fatal / lower it.**
   Rejected: maximum description is 483 chars (`scripts/validate-skills.mjs`
   default 500; headroom 17 chars); `node scripts/validate-skills.mjs --root
   skills --max-desc 450` prints 2 warnings for `python-luminary` (477) and
   `rust-luminary` (483) but still exits 0. Zero current violations and no
   observed friction; tightening 17 chars of headroom would make small
   description edits brittle. Retain baseline.
3. **Wire the CI third-party-skills guard locally.** An existing CI-only guard
   could be promoted to a local gate, but it has no measured current failure and
   is a smaller guarantee than running an already-tracked test suite; left as a
   future candidate, not measured/applied here.

No policy/CI/config file was edited by this slice; the proposal is explicitly
**not applied**.
