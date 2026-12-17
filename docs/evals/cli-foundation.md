# Composable CLI foundation (SPEC-0143 / #85 CLI0)

Model-free evidence for the local Peritia CLI slice. No legacy script, gate,
skill, eval or policy change; no registry/global install, paid draw or release
tag.

## Pinned inputs

| Field | Value |
| --- | --- |
| Entry point | `bin/peritia.mjs` (Node ESM, executable, static dispatch, no dependencies) |
| Package mapping | `package.json` `bin.peritia: "./bin/peritia.mjs"`, `engines.node: ">=24"`, `private: true`; name/version/scripts unchanged |
| Inventory/contract | `docs/cli.md` (29 non-test top-level `scripts/*.mjs`: 9 public, 10 maintainer-only, 10 experiment; callers/flags/IO/exit/side effects/root/model-network) |
| Tests | `scripts/lib/cli.test.mjs` (9 node:test cases) |
| Docs map | `docs/README.md` lists `cli.md` |
| Node | v24.22.3 |

## Commands and results

```sh
node --test scripts/lib/cli.test.mjs
# 9 tests, 9 pass, 0 fail

node --test scripts/lib/*.test.mjs
# 277 tests, 277 pass, 0 fail

node --test scripts/lib/evals/*.test.mjs
# 575 tests, 575 pass, 0 fail

node --test skills/bootstrap-project-harness/scripts/*.test.mjs
# 90 tests, 90 pass, 0 fail

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 130 case(s): 128 runnable, 2 manual; 128 fixture(s) staged. No findings.

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0143-composable-cli-foundation.md
# ok — contract holds

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity
```

## Parity and contract coverage

`scripts/lib/cli.test.mjs` proves:

- package mapping/engines/private/no-dependencies and executable mode; legacy
  package scripts/name/version untouched;
- help (`--help`, `-h`, `help`, eval/skill/subcommand help) and `--version`/`-v`
  are stdout-only, stable, model-free and exit 0;
- empty invocation, unknown noun/verb/option, missing `--root`/value, duplicate
  options and unsupported `eval run|compare|inspect`/`skill watch` fail on
  stderr with exit 2 and no child;
- exact process parity (status, stdout, stderr) between direct legacy scripts
  and the wrapper for `eval list --root skills --json`, `eval check --root
  skills`, `skill lint --root skills`, two invalid legacy eval invocations and
  nonzero broken-skill lint; child exit codes are preserved;
- a temp root path containing spaces works for both valid and broken skill lint,
  and absolute-root commands work from outside the repository;
- wrapper source imports only `node:child_process`, `node:fs`, `node:path`,
  `node:url`; no `fetch`, HTTP/net module, `--model`/opencode reference,
  `shell: true` or filesystem write API; `eval list/check` and `skill lint`
  leave a temp skill/evals target tree byte-for-byte unchanged, proving
  read-only/model-free behavior for the exposed commands.

Root semantics: `eval` forwards all trailing arguments unchanged (`--root`
selects a root; omission preserves legacy installed-root discovery); `skill
lint` requires exactly `--root <path>`; relative paths resolve from the caller
cwd; absolute paths work outside the repo. Wrapper diagnostics exit 2; legacy
errors/exit codes are forwarded untouched.

## Startup samples

Method: one warm-up then repeated `node` process invocations in the repo root
with stdout/stderr sent to `/dev/null`; wall-clock via Python `perf_counter`;
Node v24.22.3. Small samples only; no general speedup claim.

| Command | Runs | Direct samples (ms) | CLI samples (ms) | Direct median | CLI median | Delta median |
| --- | --- | --- | --- | --- | --- | --- |
| `eval list --root skills --json` | 10 | 85.5, 84.4, 88.9, 85.4, 81.6, 82.2, 88.7, 85.9, 88.9, 89.3 | 116.5, 112.1, 116.3, 117.7, 113.7, 115.3, 118.1, 123.8, 114.2, 114.1 | 85.7 ms | 115.8 ms | +30.1 ms |
| `skill lint --root skills` | 10 | 70.1, 70.6, 70.0, 68.6, 67.0, 68.1, 67.6, 65.2, 68.4, 68.8 | 110.7, 99.9, 98.0, 96.8, 99.2, 99.7, 96.3, 93.4, 97.1, 93.5 | 68.5 ms | 97.5 ms | +29.0 ms |
| `eval check --root skills` | 3 | 5229.1, 5210.3, 5364.1 | 5247.9, 5456.4, 5395.4 | 5229.1 ms | 5395.4 ms | +166.3 ms |

The wrapper adds one extra Node process; the observed ~29–30 ms overhead on the
fast commands is consistent with that spawn, while the 3-run check delta is
dominated by the 5s fixture workload and is not a stable estimate. No startup
speedup is claimed.

## Consumer and limits

Consumer example (documented in `docs/cli.md`): from a checkout, run
`node bin/peritia.mjs eval list --root skills --json`, `eval check --root
skills`, and `skill lint --root skills` without model/config/install; from
another directory pass an absolute `--root`.

Limits: local checkout only (no `npm link`/global install/registry publication);
CLI0 exposes only three commands; CLI1–CLI4 remain #86–#89; child-exit behavior
is tested through real nonzero legacy exits while the signal re-raise path is
code-reviewed rather than induced through fixed legacy commands; startup samples
are small and machine-specific; no paid/model/network run, legacy script edit,
gate/policy change or tag occurred.
