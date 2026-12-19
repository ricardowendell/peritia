# Commander CLI pilot and self-contained archive evidence (SPEC-0195)

Model-free evidence for the bounded `V2.28.0` Commander TypeScript CLI pilot
and allowlisted self-contained archive distribution (`SPEC-0195`, issue #122
slices 2–3; depends `SPEC-0192`, `SPEC-0194`/ADR-0011). Base: `main` at
`6cc2440` plus the 26 declared worktree files. Observed on macOS arm64
(`Darwin 27.2.0`, macOS `27.2.1`, BuildVersion `26B131`, Apple M4 Max, 14
logical CPUs, 38,654,705,664 bytes memory) with Node `v24.22.3`, npm `11.19.1`,
pinned TypeScript `7.0.2` and dependency-cruiser `18.9.1`. No paid/model draw,
network call, npx download, release tag or publication was performed; every
test/fixture used temporary directories isolated from the repository and real
user directories and cleaned them up.

## Dependency metadata, license, integrity and provenance

The one approved runtime dependency (ADR-0011) was re-verified from the
committed lockfile, the installed `node_modules/commander` package and the
local npm cache tarball:

| Field | Observed value |
| --- | --- |
| Package / exact pin | `commander@15.1.0` (`package.json` `dependencies: { "commander": "15.1.0" }`; no other runtime dependency) |
| `package-lock.json` | lockfileVersion 3; root `packages[""].dependencies` matches; `packages["node_modules/commander"]` has version `15.1.0`, license `MIT`, engines node `>=22.12.0`, resolved `https://registry.npmjs.org/commander/-/commander-15.1.0.tgz`, integrity `sha512-cgnQ88TRrWcC7pVq46RzJVRMktu3W2RcbnoidnfBsl1bmDCBwJS/udcIZpKoCrbAYYaCqsz1yZCVIgbIaU3ddQ==`, and no `dev: true` flag; devDependencies unchanged |
| Installed package metadata | name `commander`, version `15.1.0`, license `MIT`, engines `node >=22.12.0`, repository `git+https://github.com/tj/commander.js.git`, no `dependencies`/`peerDependencies`/`optionalDependencies`, `type: "module"`, exports `.` → `./index.js`; no install script; 12 installed files / 207,052 bytes |
| Installed LICENSE | MIT License text; SHA-256 `04512a63dce4d2d506ad612dc0bd7681ccf6e3655f7b6eaef7dfac8323d1ec0b` (1,098 bytes) |
| Tarball integrity check | local npm cache content for the lock integrity was 52,575 bytes and its computed base64 SHA-512 equals the pinned integrity above (the registry tarball was not re-downloaded in this offline run) |
| Provenance limits | registry metadata/ADR-0011 records maintainers and registry signatures with **no `dist.attestations`/SLSA provenance observed**; this is metadata/license/integrity review, **not** a security scan or clean bill of health |

The installed archive closure is exactly 9 files / 129,880 bytes
(`node_modules/commander/{package.json,index.js,lib/*.js,LICENSE}`); the other
three installed package files (`Readme.md`, `typings/index.d.ts`,
`package-support.json`) are non-runtime and excluded. Lockfile entries stay 81
excluding the root (32 optional platform entries; only `@swc/core` has a
skipped install script); runtime dependency count is 1 and transitive runtime
dependencies are 0.

## Frozen CLI contract and Commander vs native control

The frozen fixture is unchanged: `scripts/lib/fixtures/cli-contract-v1.json`
SHA-256 `1d48e35c5c4d68b20e491da9b06853166d89a56426b9a47eb9ab8be300b8f955`
(43 help texts, 88 wrapper errors, 12 golden cases, 37 parity cases).
`scripts/lib/cli-contract.test.mjs` and `scripts/lib/cli.test.mjs` were not
weakened; the only `cli.test.mjs` assertion update records the exact Commander
dependency. `scripts/lib/cli-pilot.test.mjs` also asserts the fixture digest and
compares every frozen capability help/error/parity case directly against the
pure pilot outcome.

Observed local results:

- `node --test scripts/lib/cli-pilot.test.mjs` — 6 tests, 6 pass, 0 fail
  (Commander pilot vs independent `node:util` `parseArgs`/static control over
  35 representative help/valid/invalid/prototype/path/comma/`--`/duplicate/
  option cases; direct `runCapabilityCli` checks with `process.exit` trapped and
  stdout/stderr writes captured as empty; handler purity and argv passthrough;
  source/static Commander confinement; dependency-cruiser positive/negative
  temp fixtures; bin launcher no-child errors/help and exact child argv;
  read-only snapshots and cleanup).
- `node --test scripts/lib/cli-contract.test.mjs` — 9 tests, 9 pass, 0 fail,
  unmodified oracle.
- `node --test scripts/lib/cli.test.mjs` — 32 tests, 32 pass, 0 fail.
- `node --test scripts/lib/release-archive.test.mjs` — 15 tests, 15 pass, 0 fail.
- `node --test scripts/lib/consumer-smoke.test.mjs` — 5 tests, 5 pass, 0 fail.
- `node --test scripts/lib/check-catalog.test.mjs` — 11 tests, 11 pass, 0 fail.
- `node --test scripts/lib/*.test.mjs` — 648 tests, 648 pass, 0 fail
  (`duration_ms` 73356.501125, single observed run).
- `npx tsc --noEmit` — `TypeScript: No errors found` (strict Node 24 erasable TS
  for `src/cli/{main,registry,errors,commands/capabilities}.ts`).
- `npm run --silent boundaries` — `✔ no dependency violations found (139
  modules, 412 dependencies cruised)`; `cli-library-confinement` allows
  `src/cli/**` → commander and rejects `scripts`/`bin`/`src/capabilities`
  importers in the temp fixture test.
- `node scripts/check-catalog.mjs` — `ok check catalog — 15 checks, 4 profiles,
  7 intentional differences; 0 errors, 0 warnings`.
- `node scripts/check-docs-assurance.mjs` — 6 documents, 2 SVG diagrams, 4
  Mermaid blocks, 3 external links advisory, 0 errors, 0 warnings.
- `node scripts/check-capability-transparency.mjs` — 6 documents checked.
- `node scripts/check-evidence.mjs` — 6 documents, 0 errors, 0 warnings.
- `node scripts/validate-skills.mjs --root skills` — 18 SKILL.md, all clear.
- `node scripts/eval.mjs check --root skills` — 137 cases (135 runnable, 2
  manual; 135 fixtures staged), no findings.

Behavior parity observed: help/usage/version, wrapper exit-2 stderr with empty
stdout, no-child invalid behavior, JSON/comma/path/`--` handling, duplicate/
missing option behavior and direct legacy-script stdout/stderr/exit parity all
match the frozen fixture and the native control; `capability show -- --help`
keeps the wrapper's help-anywhere precedence. Signal forwarding is implemented
by the existing wrapper (`process.kill(process.pid, signal)`) and remains
unverified by a deterministic test, matching the fixture's recorded
`signal-forwarding` limit.

## Archive closure, determinism and negative cases

Commands observed (temp output directory removed afterwards):

```sh
node scripts/release-archive.mjs build --out "$TMP/a.tar.gz" --json
node scripts/release-archive.mjs build --out "$TMP/b.tar.gz" --json
node scripts/release-archive.mjs verify --archive "$TMP/a.tar.gz" --tag v1.0.0
node scripts/check-consumer-smoke.mjs --json
```

Observed archive: **633,078 bytes**, manifest entries **232** (233 tar entries
including `release-manifest.json`), source file bytes **2,326,472**, SHA-256
`9f83433b80d33985827c825be0094cd2e9aafc05c1aadeb5dc459ae9b2d508ae`, same-
environment rebuild byte-identical (`true`), external checksum line
`9f83433b80d33985827c825be0094cd2e9aafc05c1aadeb5dc459ae9b2d508ae  a.tar.gz`.
Manifest `dependencies` records name `commander`, version `15.1.0`, license
`MIT`, lockfile integrity as above, resolved/registry/repository/engines/ADR
provenance and the 9 ordered pinned file digests/sizes; `allowlist` records the
explicit allowlist, 37 library files, 9 dependency files and exclusions.
Extracted archive contains only `node_modules/commander/{LICENSE,index.js,
lib/{argument,command,error,help,option,suggestSimilar}.js,package.json}` and no
other `node_modules`/dev dependency/Readme/typings/package-support.

Positive and negative archive checks all pass in
`release-archive.test.mjs`: missing required Commander file, tampered Commander
file (builder digest/size pin and archive-level integrity mismatch), unexpected
file or symlink in the dependency closure, root package dependency drift,
manifest license/provenance drift, missing/extra archive entries, extra
Commander metadata or other `node_modules`, forbidden/unsafe paths and unsafe
tar entry types, checksum/format/tamper failures, and deterministic byte-
identical builds. The builder remains Node-builtins-only and unsigned.

## Offline extracted-archive and runtime-only checkout smoke

`node scripts/check-consumer-smoke.mjs` observed `ok consumer smoke — archive
agent-skills@1.0.0 (1); checks 17; isolated HOME unchanged; workspace cleaned`.
The runner verifies checksum/manifest before extraction, asserts the extracted
`node_modules` contains only `commander` with the 9-file closure, and runs
isolated-HOME/minimal-PATH smoke (failing `npm`/`npx` stubs; no npm/global tool
invoked) for `peritia --version`/`--help`, `capability list|show|doctor`,
`init` → `doctor` → `activation plan` → `apply --plan-digest <digest> --yes
--created-at ...` → `rollback` and post-rollback doctor, plus standalone
skill copy/lint/show, archive copy/symlink, skill symlink,
upgrade/rollback between two temp versions and unsupported `formatVersion: 999`
refusal. It repeats the run from a fresh runtime-only checkout copy containing
no `.git`/`backlog`/`evals`/dev dependencies and staging exactly the installed
runtime closure from the already `npm ci`'d checkout. Prerequisite:
`npm ci --ignore-scripts --no-audit --no-fund` completed before
`release:check`/build; smoke itself performs no npm/network call. Offline here
means network-free commands with npm/global tools absent from PATH, not an
OS-level network namespace.

## Bounded #116-protocol measurements

Method: single host above; Node `v24.22.3`; monotonic `performance.now()` around
direct `spawnSync` child calls; fresh Node process per sample; fresh isolated
`HOME`/`XDG_*`/`TMPDIR`/project/skills/index fixture per sample for CLI
scenarios (OS page cache not flushed); `PATH` puts the observed Node directory
first, `NO_COLOR=1`, `LC_ALL/LANG=C`, `TZ=UTC`, and `OPENCODE*`/`AI_AGENT`/
tokens/`NODE_OPTIONS`/`NODE_PATH` cleared. 7 samples for CLI cold scenarios,
5 for developer feedback/typecheck/boundaries/cli-pilot, 3 for the
cli-contract oracle; the full library suite was one observed run. Raw samples
are retained in order; summaries use linear-interpolation-R7 (`p50`/`p95`),
`min`/`max`/arithmetic mean, rounded to 3 decimals. **No threshold, budget,
speedup or superiority claim is made.**

| Scenario (ms) | Raw samples (ms) | min | p50 | p95 | max | mean |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| node floor (`node --input-type=module -e ""`) | 32.632, 25.173, 24.094, 24.913, 26.338, 24.913, 24.977 | 24.094 | 24.977 | 30.744 | 32.632 | 26.149 |
| static root help (`bin/peritia.mjs --help`) | 25.966, 25.141, 25.827, 25.826, 25.341, 24.734, 25.377 | 24.734 | 25.377 | 25.925 | 25.966 | 25.459 |
| pre-change capability help (base `6cc2440` bin) | 38.683, 25.568, 25.937, 27.21, 25.974, 25.285, 26.96 | 25.285 | 25.974 | 35.241 | 38.683 | 27.945 |
| pilot capability help (`capability --help`) | 73.359, 59.388, 62.006, 59.68, 58.946, 59.661, 59.306 | 58.946 | 59.661 | 69.953 | 73.359 | 61.764 |
| pre-change capability invalid (`capability show`) | 56.779, 26.889, 26.761, 29.414, 27.286, 28.3, 29.332 | 26.761 | 28.3 | 48.569 | 56.779 | 32.108 |
| pilot capability invalid (`capability show`) | 71.069, 60.019, 58.917, 61.724, 58.349, 59.164, 60.037 | 58.349 | 60.019 | 68.266 | 71.069 | 61.325 |
| pre-change capability list (read-only, JSON fixture) | 134.77, 129.735, 125.688, 126.038, 126.548, 129.347, 129.361 | 125.688 | 129.347 | 133.259 | 134.77 | 128.784 |
| pilot capability list (wrapper + child) | 177.229, 156.075, 177.354, 171.317, 164.449, 179.081, 174.229 | 156.075 | 174.229 | 178.563 | 179.081 | 171.39 |
| direct capability-discovery list (child only) | 65.807, 66.908, 64.845, 66.447, 65.657, 66.036, 67.344 | 64.845 | 66.036 | 67.213 | 67.344 | 66.149 |
| native `parseArgs` control (cold process) | 44.795, 49.055, 46.233, 45.74, 46.557, 44.64, 43.936 | 43.936 | 45.74 | 48.306 | 49.055 | 45.851 |
| typecheck (`tsc --noEmit`, 5 samples) | 395.573, 92.365, 91.218, 91.619, 95.962 | 91.218 | 92.365 | 335.651 | 395.573 | 153.347 |
| boundaries (`depcruise …`, 5 samples) | 477.756, 368.365, 362.973, 365.375, 362.08 | 362.08 | 365.375 | 455.878 | 477.756 | 387.31 |
| cli-pilot tests (5 samples) | 2154.684, 1877.271, 1834.794, 1891.269, 1928.906 | 1834.794 | 1891.269 | 2109.528 | 2154.684 | 1937.385 |
| cli-contract oracle (3 samples) | 21194.87, 17346.96, 17392.139 | 17346.96 | 17392.139 | 20814.597 | 21194.87 | 18644.656 |

Observed interpretation (descriptive only): the Commander pilot adds roughly
34 ms p50 to `capability --help` and ~31 ms to invalid `capability show` over
the static pre-change wrapper on this host, close to the native `parseArgs`
cold-process startup (~46 ms) plus Node module loading; list adds ~45 ms over
the pre-change wrapper because the wrapper now loads the typed registry before
forwarding, while the child script is unchanged (wrapper + child 174 ms vs child
only 66 ms). Size alone is not a benefit: owned parser code in `bin/peritia.mjs`
fell from 1,126 to 1,058 lines (-68), while `src/cli` adds 510 lines / 17,511
bytes across the 4 typed modules; the benefit claim is contract preservation,
typed validation/confinement and a measured migration pattern, not speed or
less code.

## Observed vs unverified limits

- Observed: single macOS arm64 host/Node `v24.22.3`; model-free tests, native
  control, frozen contract, archive build/verify/extract, offline isolated-HOME
  smoke and runtime-only checkout smoke, confinement rule positive/negative
  fixtures, dependency metadata/license/integrity review.
- Not observed / unverified: no Linux or Windows local run (CI workflow and
  Linux are static only); no live GitHub Release workflow/draft upload/tag or
  publication; no external consumer trial; no full command-family migration
  (only read-only `capability list|show|doctor`); no security/advisory scanner,
  SBOM, CodeQL/Dependabot or clean bill-of-health claim; no OS-level network
  namespace/sandbox; no signal-forwarding test; no cross-platform gzip byte
  identity or performance threshold; no claim that temporary cleanup proves
  crash durability.
- Historical/undeclared documentation outside the 26 declared files still
  carries older zero-runtime-dependency phrasing (for example
  `docs/README.md`, `docs/analysis/architecture/typescript-migration-rules.md`,
  `docs/evals/security-baseline.md` and earlier milestone/evidence pages); those
  files were intentionally not edited in this slice and are not current
  dependency claims. The declared docs in this slice were updated truthfully.
