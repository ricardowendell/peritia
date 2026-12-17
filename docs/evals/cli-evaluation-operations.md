# CLI2 — evaluation operations through the local Peritia CLI (SPEC-0150 / #87)

Model-free integration evidence for forwarding existing evaluation commands
through `bin/peritia.mjs`. No runner, economics helper, store schema, fixture or
policy changed; no real model or network call was made.

## Wrapped commands and boundaries

| Command | Forwards to | Boundary |
| --- | --- | --- |
| `peritia eval run <skill> [n] [options]` | `scripts/eval.mjs run [...]` | explicit paid/model draw; legacy flags, isolation, resume, cache, early stop, artifacts and exits unchanged; `--level smoke` is staging-only; wrapper adds no model/auth/budget/cost behavior |
| `peritia eval compare <skill> <n> [options]` | `scripts/eval.mjs compare [...]` | explicit paid/model arm comparison; legacy flags/reuse/cache/outputs/exits unchanged; single-case arm form exits 0 as legacy |
| `peritia eval compare <run-dir-a> <run-dir-b> [--json]` | `scripts/eval.mjs compare [...]` | model-free regression diff over stored run directories; only `--json` allowed on this form; exits 0/1/2 preserved; read-only |
| `peritia eval inspect <run-dir>... [options]` | `scripts/eval.mjs inspect [...]` | status/`--replay`/`--leaks` model-free and read-only; `--judge <model|default>` explicit model use; legacy flags/exits 0/1/2 preserved |
| `peritia eval economics [options]` | `scripts/audit-eval-economics.mjs [...]` | model-free, read-only economics audit; `--store <dir>`, `--json`; default local store; missing store is an audit finding with exit 0 |

The wrapper performs static dispatch only: argv arrays to the existing scripts
through `process.execPath`, no shell, no flag rewriting and no JSON wrapper.
Unsupported eval verbs exit 2 on stderr without starting a child: CLI0–CLI2 now
supports `list`, `check`, `run`, `compare`, `inspect` and `economics` only.
Forwarded legacy failures preserve their exit/stderr (including usage exit 2).

## Cost and unknown boundary

The legacy runner records per-draw `execution.cost` and token fields in JSON run
artifacts; its text scorecard shows clean tokens median and duration but not a
cost aggregate. The legacy economics audit aggregates recorded tokens and timing
and marks sub-phase and cache lookup telemetry `unknown`. CLI2 adds no cost
aggregation, pricing, estimation or unknown-to-zero conversion and does not
change either legacy script.

## Pinned commands and observed results (worktree, 2026-12-17)

| Command | Result |
| --- | --- |
| `node --test scripts/lib/cli.test.mjs` | 17 tests, 17 pass, 0 fail (14 prior CLI0/CLI1 + 3 CLI2) |
| `node --test scripts/lib/*.test.mjs` | 317 tests, 317 pass, 0 fail |
| `node scripts/validate-skills.mjs --root skills` | 18 SKILL.md scanned; `All clear.` |
| `node scripts/eval.mjs check --root skills` | parsed 135 cases (133 runnable, 2 manual); 133 fixtures staged; no findings |
| `node scripts/check-sensor-parity.mjs` | 2/2 fixtures in parity |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0150-cli-evaluation-operations.md` | exit 0; only expected `depends_on-asymmetric` warnings for implemented dependencies |

## Test coverage and dogfooding

- **Model-free legacy parity:** `eval inspect` status text/JSON and `--leaks`,
  `inspect --replay` (`--verbose`/`--changed`), run-directory `eval compare`
  text/JSON (exit 1 regression), and `eval economics` `--store` JSON/text for a
  populated store and a missing store (exit 0) all matched direct legacy
  `stdout`/`stderr`/status exactly. Run directories and stores lived under paths
  with spaces and were invoked from outside the repository with absolute paths;
  snapshot trees were unchanged before/after.
- **Paid-code paths without a model:** a temporary-`PATH` `opencode` stub
  handles `auth list`/`models` and emits controlled stream JSONL. `eval run`
  with `--model demo/model --arm without --level behavior --json` matched the
  direct legacy result shape, produced a real run directory (`manifest.json`,
  `cases/demo--01/result.json`, `transcript.md`), and recorded stub cost `0.25`
  and token input `10`. The stub emits a staged-skill event only when
  `.opencode/skills/demo/SKILL.md` exists in the scratch directory, so
  `eval compare demo 1` exercised both control and candidate arms; both arms
  passed and matched direct legacy shape.
- **Resume/cache/replay:** `eval run ... --resume <run-dir>` on the completed
  stub run reported `resume: reusing 1 draw(s), 0 re-run` and made no new stub
  draw; a second identical `eval compare` reused both stored arms with no new
  draw; `eval inspect <run-dir> --replay --root <temp-root>` matched the direct
  legacy replay output/exit.
- **Invalid inputs:** invalid run/compare/inspect/economics invocations matched
  legacy exit 2 and stderr, and the stub spawn log stayed absent (no child/model
  started).
- **Read-only and source guarantees:** the wrapper source scan proves no
  network modules, `fetch`, shell, writes or model invocation and only the four
  existing Node imports; CLI0/CLI1 tests remain green; wrapper tests never
  reach a real model/network.

## Consumer dogfooding

The documented consumer examples are model-free unless the explicit paid block
is chosen. Running the model-free economics consumer against the local store:

```sh
node bin/peritia.mjs eval economics --json
```

observed on 2026-12-17: store present, 563 runs (563 manifest files, 684 case
result files), inventory digest
`sha256:6d5d56b387d7a2e5a741232301fa3c4287fb6e97929880ef11b82bba7d09ec2e`;
outcomes draws 2416, clean 2226, passed 1433, failed 754, infrastructure 63,
contaminated 132; unknowns `tokens-unavailable-for-some-draws`,
`staging-inference-tool-grading-queue-times-not-recorded` and
`cache-hits-misses-and-invalidation-causes-not-recorded`. This is a local-store
snapshot label, not reproducible from a clean clone and not raw transcript data;
the store was not modified.

## Limitations

- CLI2 is interface integration only: no new eval command/flag/runner rule,
  economics analysis, cost aggregation, schema, store change or policy change.
- Tests use a model-free stub for paid-code paths; they do not measure real
  provider behavior, cost accuracy, cache hit rates or efficiency. No paid draw
  was run and no behavioral/efficiency/cost claim is made.
- Behavior-run stdout includes timestamps and run-directory names, so parity for
  those paths is asserted structurally (exit/status/counts/result shape/artifact)
  rather than byte-exact; byte-exact parity is asserted for the model-free
  inspect, compare-diff, economics and invalid paths.
- The local-store economics snapshot is machine-local and changes as new runs
  are written; deterministic CI evidence is the temp-store and stub tests.
- Spec-check reports only pre-existing `depends_on-asymmetric` warnings because
  implemented dependency specs do not list reverse `blocks`.
