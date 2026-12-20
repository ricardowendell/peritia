# Preview release readiness verification and extracted-artifact dogfood (SPEC-0215 / V2.31.0)

Model-free evidence for the `V2.31.0` preview-release candidate
`1.1.0-preview.1`: package/lock-root/CHANGELOG preparation, current
documentation and test expectations, the deterministic release archive built
from the final candidate checkout, safe extraction, an isolated consumer
dogfood journey through the extracted archive (including the read-only evidence
queries), a non-vacuous negative control, timing samples and the human-gated
`v1.1.0-preview.1` runbook in
[`docs/guides/preview-release.md`](../guides/preview-release.md). The runbook
links from the [release archive guide](../guides/release-archive.md).

Scope notes:

- Exactly the 14 declared files changed: `package.json`,
  `package-lock.json`, `CHANGELOG.md`, `README.md`, `CONTRIBUTING.md`,
  `docs/cli.md`, `docs/guides/release-archive.md`,
  `docs/guides/preview-release.md`, `docs/evals/preview-release-readiness.md`,
  `scripts/lib/release-archive.test.mjs`,
  `scripts/lib/consumer-smoke.test.mjs`,
  `scripts/lib/preview-release-readiness.test.mjs`,
  `scripts/lib/dependency-baseline.test.mjs` and this spec's
  `docs/specs/active/SPEC-0215-preview-release-1-1-0-preview-1-preparation.md`.
- `package.json` and the `package-lock.json` top-level/root entries report
  `1.1.0-preview.1`; no dependency, nested lock entry, lockfile version or
  runtime closure changed. `CHANGELOG.md` gains the non-empty
  `## [1.1.0-preview.1] — 2026-12-20` section. Current docs and tests now
  expect the preview version/tag/filenames; the pre-existing `v1.0.0` tag was
  left untouched as historical state.
- The archive measurement in this page (268 manifest entries, 696,198 bytes,
  SHA-256 `f767e522…`) is for the **final candidate tree** at base commit
  `55d1491` plus the declared changes; it supersedes the historical `SPEC-0211`
  `1.0.0` observation on the older tree. Historical `docs/evals/*` pages are
  intentionally not rewritten.
- This slice prepared and verified a local candidate only: no tag was created,
  moved, deleted or pushed; no GitHub Release was created, drafted, uploaded or
  published; the release workflow was not triggered; no dependency or archive
  format/allowlist/runtime change was made; no paid/model/network draw occurred
  during verification. Every test/fixture used isolated OS temp directories and
  cleaned up.
- The local candidate archive measured here is untagged (manifest source
  `{ tag: null, commit: null, validated: false }`). A later human-approved
  tagged release is rebuilt by the workflow on the tagged commit with tag/commit
  source metadata and is expected to have different bytes/SHA-256; no live
  artifact or external outcome is claimed.

## Environment and observed prerequisites

Single host: macOS arm64 (`Darwin 27.2.0`, macOS `27.2.1` BuildVersion
`26B131`), Apple M4 Max, 14 logical CPUs, 38,654,705,664 bytes memory, host
`Ricardos-MacBook-Pro.local`; Node `v24.22.3`, npm `11.19.1`, npx `11.19.1`,
TypeScript `7.0.2`. Worktree branch
`pdlc/SPEC-0215-preview-release-1-1-0-preview-1-preparation` at base commit
`55d1491eadb38d81049a8a2e9f4c936e7a7985dd` (after `git merge --ff-only main`
took the scope amendment). Pinned dependencies were installed offline once with
`npm ci --ignore-scripts --no-audit --no-fund --offline` (`node_modules/`
gitignored, uncommitted).

Observed repository preconditions:

- `package.json`: `name: "agent-skills"`, `version: "1.1.0-preview.1"`,
  `private: true`, `bin: { peritia: "./bin/peritia.mjs" }`, `engines.node:
  ">=24"`, `dependencies: { commander: "15.1.0" }` only.
- `package-lock.json`: top-level and root-package version
  `1.1.0-preview.1`, `lockfileVersion: 3`, `packages[""].dependencies` and
  devDependencies unchanged; `git diff -- package-lock.json` shows only the two
  root version lines changed (no other lock entry touched).
- `CHANGELOG.md` has `## [1.1.0-preview.1] — 2026-12-20`
  (`Preview release candidate for V2.31.0`, 1,658 UTF-8 bytes for the extracted
  release notes); the next `## [1.0.0]` heading is excluded from the extracted
  notes.
- Observed local tag state: the pre-existing annotated tag `v1.0.0` (tag object
  `0e229dac50ba3e577c0b7a83d9a30dc79065d487`) dereferences to commit `88f517c`
  (`88f517ce3a8fcf4a219235fd30a2f37d3640b385`, an ancestor of this tree's
  base); `git tag -l v1.1.0-preview.1` is empty and HEAD was untagged. This
  slice did not create, move or push any tag and makes no claim about remote
  tags or releases.
- `node scripts/release-archive.mjs validate-tag --tag v1.1.0-preview.1 --json`
  exits 0 with `ok: true`, `package: { name: "agent-skills", version:
  "1.1.0-preview.1" }`, `findings: []`. This is pure local tag-string/package/
  CHANGELOG validation only; it does not read remote state or create a tag.
  Negative preconditions (tag without `v` (`1.1.0-preview.1`), `v9.9.9`
  mismatch/missing CHANGELOG section and `extractReleaseNotes` for absent
  version) are rejected deterministically by the same existing validation,
  including CLI exit 1 for `v9.9.9` with `tag-version-mismatch` and
  `changelog-missing`.

## Final-tree archive identity, manifest and runtime closure

Built once in the readiness test with
`buildReleaseArchive({ root: <final candidate checkout> })` at default options
(`tag: null`, `sourceCommit: null`, `archiveName: null`); the equivalent CLI
commands below produced byte-identical bytes and the same digest:

```sh
node scripts/release-archive.mjs build --out <temp>/peritia-1.1.0-preview.1.tar.gz --json
node scripts/release-archive.mjs verify --archive <temp>/peritia-1.1.0-preview.1.tar.gz --json
node scripts/release-archive.mjs extract --archive <temp>/peritia-1.1.0-preview.1.tar.gz --dest <temp>/extracted --json
node scripts/release-archive.mjs notes --tag v1.1.0-preview.1
```

Observed facts:

| Field | Observed value |
| --- | --- |
| Archive filename / format | `peritia-1.1.0-preview.1.tar.gz`; formatVersion `1`; format `peritia-release-archive` |
| Archive bytes / SHA-256 | **696,198 bytes**; SHA-256 `f767e522172d6b91cbf5c6a91c5b65ed9e0a9c7035670d9ff921a0b9b18bf7e0` |
| External checksum line | `f767e522172d6b91cbf5c6a91c5b65ed9e0a9c7035670d9ff921a0b9b18bf7e0  peritia-1.1.0-preview.1.tar.gz` |
| Package / source metadata | `agent-skills@1.1.0-preview.1`; default untagged source `{ tag: null, commit: null, validated: false }` (no tag/commit/publication state claimed) |
| Manifest entries / tar entries | **268** manifest entries; **269** tar entries including `release-manifest.json`; extracted **269** files |
| Source file bytes | **2,610,259** bytes |
| Gzip / limits | fixed header `1f8b08000000000002ff` (level 9, mtime 0, XFL 2, OS 255); `maxEntries: 4000`, `maxFileBytes: 2,000,000`, `maxTotalBytes: 20,000,000`, bounded decompression `25,144,576` |
| CLI build/verify/extract | all exit 0; CLI build bytes equal library build; verify `ok: true`, `entryCount: 268`, `findings: []`, `sha256` matches; extract `entries: 268`, `sha256` matches; notes exit 0, 1,658 bytes |
| Allowlist counts | `RUNTIME_SCRIPT_FILES`: **20**; `RUNTIME_LIBRARY_FILES`: **39**; `REQUIRED_RUNTIME_FILES`: **71**; `RUNTIME_DEPENDENCY_FILES`: **9** |
| Archive entries by location | top-level metadata files 7 (`package.json`, `skills.index.json`, `companion-skills.json`, `LICENSE`, `README.md`, `SECURITY.md`, `CHANGELOG.md`), `bin` 1, `src` 48, `scripts` 59 (20 scripts + 39 libraries), `skills` 141, `contracts` 3, `node_modules` 9 = 268 |
| Commander runtime closure | exactly **9** files (`node_modules/commander/{package.json,index.js,lib/*.js,LICENSE}`), **129,880** bytes; pinned digests/sizes and license `MIT`/version `15.1.0`/integrity unchanged; no other `node_modules`, `Readme.md`, typings, `package-support.json`, dev tooling or `.bin` |
| Excluded from extracted archive | `.git`, `backlog/`, `evals/`, `docs/`, `package-lock.json`, `tsconfig.json`, `.dependency-cruiser.mjs`, `.github/`, `.opencode/`, `.peritia/`, `*.test.mjs`, `**/fixtures/**`, dev dependencies and release tooling |

Evidence-query runtime closure archived and required (re-measured on the
candidate tree; unchanged files):

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `scripts/evidence-context.mjs` | 6,655 | `27cf6f4aa90df7a3cc40d292e173ccb49ea67ae0fc1fccda8da1d1bfec221804` |
| `scripts/lib/evidence-context.mjs` | 31,721 | `f71f74b49599437f1d2519fa3c2cb4aa892c5dc288f8eff22a72aa3264076452` |
| `scripts/lib/evidence-store-io.mjs` | 1,057 | `314e05fab1f56d1b5ba63af96005f09b1dcf2c6bff81e9150527b59be77747e0` |

| Existing `src/cli` evidence modules | Bytes | SHA-256 |
| --- | ---: | --- |
| `src/cli/evidence-registry.ts` | 12,429 | `24ab6dc14782d160df27f445c658e165b62a4eb2cdd7ecd8f91a56aa7330b574` |
| `src/cli/commands/evidence.ts` | 3,129 | `020b08fe7566afc95b5341427dd1ca8dcdd26aeef6254a9096df9d23a2c92985` |
| `src/cli/main.ts` | 9,405 | `4a3906a4f64c9622c027020bac901fad1623633f2dbdb39109c02480ed690ff5` |

## Dogfood journey through the extracted preview archive

The readiness test extracts the verified archive into an isolated OS temp
workspace, creates isolated `HOME`/`XDG_*`/`TMPDIR`/project directories with a
minimal `PATH` containing only failing `npm`/`npx` stubs (logging to
`forbidden-tools.log` if invoked), and executes the extracted
`bin/peritia.mjs` for each step. A read-only test fixture project-local
evidence store (one `healthy-diff` packet seeded with `runId: preview-run-1`
via the existing store writer, plus an explicit `--current` JSON with
obligations `AC-1`/`OB-1` bound to `lint`/`unit-tests`) is staged **inside the
isolated project**; the CLI queries must not mutate it. All steps exit `0`
with empty stderr; `forbidden-tools.log` is absent; the isolated HOME,
extracted archive, dist files, standalone skill copy, top-level workspace
entries, staged project store and repository guard are unchanged; the temp
workspace is removed in a `finally` cleanup helper (a dedicated subtest proves
removal after both success and a thrown failure).

| Step (extracted `peritia`) | Observed exit / output/state |
| --- | --- |
| `--version` | 0; stdout `peritia 1.1.0-preview.1\n`; stderr empty |
| `--help` | 0; stdout starts `Usage: peritia <noun> <verb> [options]` (7,449 UTF-8 bytes; 7,447 UTF-16 code units); stderr empty |
| `capability list --project <project> --json` | 0; JSON `command: "list"`, 3 hosts, 18 skills including `review-code` |
| `capability show review-code --project <project> --json` | 0; JSON `command: "show"`, 3 hosts, 1 resolved skill (`review-code`) |
| `capability doctor --project <project> --json` | 0; JSON `command: "doctor"`, 3 hosts, 18 skills |
| `init --project <project> --json` | 0; `ok: true`, `action: "created"`; writes only `<project>/.peritia/profile.json` (profile version 1, extends includes `core`); project root entries `[".peritia"]`, `.peritia` entries `["profile.json"]`; read-only commands before init left the project empty |
| `doctor --project <project> --json` | 0; `fatal: false`, profile name `project`, composed `["core","project"]`, `readiness.ready: true`, activation status `inactive` |
| `activation plan --project <project> --json` | 0; plan digest matches `sha256:[0-9a-f]{64}` (exact value is fixture/install-path-specific and not pinned by the test), 3 operations; project unchanged |
| `evidence status --project <project> --current <current> --json` | 0; `kind: "status"`, `query_only: true`, `findings: []`, authorization `none — assessment data only; never approval or an enforced gate allow` (contains `never approval`); store `{ present: true, empty: false }`; 1 run `preview-run-1` state `complete` |
| `evidence list --project <project> --current <current> --limit 10 --json` | 0; `kind: "list"`, `query_only: true`, `findings: []`; `limit: 10`, `total: 1`, `truncated: false`, runs `["preview-run-1"]` |
| `evidence show --run preview-run-1 --project <project> --current <current> --json` | 0; `kind: "show"`, `query_only: true`, `findings: []`; run `preview-run-1`, 1 receipt, `provenance.enforce_eligible: false` |
| `evidence explain --run preview-run-1 --project <project> --current <current> --obligation AC-1 --json` | 0; `kind: "explain"`, `query_only: true`, `findings: []`; 1 forward trace binding `binding:AC-1->lint`, 2 reverse entries, `assessment.authorization: "none"` |
| `evidence pending --run preview-run-1 --project <project> --current <current> --task task-1 --json` | 0; `kind: "pending"`, `query_only: true`, `findings: []`; 2 obligations `AC-1`/`OB-1` state `pass`, pending `false`, verified `true`, `enforce_eligible: false`; verified 2, pending `[]`, required predicates 2 (`lint`/`unit-tests` state `pass`); counts `{ obligations: 2, satisfied: 2, pending: 0, required_predicates: 2 }` |
| `evidence context --run preview-run-1 --project <project> --current <current> --max-bytes 6000 --json` | 0; `kind: "context"`, `query_only: true`, `findings: []`; stdout 5,876 bytes ≤ 6000; budget `{ max_bytes: 6000, cap_exceeded: false, required_unknowns_preserved: true, truncated: true, omitted_count: 5 }`; `required_unknowns: []` |
| `skill lint --root <standalone-skill-copy>` | 0; stdout `Scanned 1 SKILL.md across 1 roots.\n\nAll clear.\n`; standalone copy unchanged |

The clean-consumer smoke also passes its upgrade/rollback journey between the
temp extracted versions `1.1.0-preview.1` and `1.1.1-preview.1`, preserving
project files/profile/state and the isolated HOME, cleaning its workspace.

## Non-vacuous negative control

Same built archive (verified/extracted positively above), deterministic,
temp-only:

- **Tampered archive bytes** (flip final byte, original checksum):
  `verifyArchiveBytes` exits `1` with findings rules `archive-parse-error` and
  `checksum-mismatch`; `safeExtractArchive` throws `ArchiveError`
  (`exitCode: 1`, the same rules) and creates no extraction destination.
- **Wrong checksum** (`000…` digest for the built archive): `verifyArchiveBytes`
  exits `1` with `checksum-mismatch`.
- **Missing required evidence-query runtime file**: removing
  `scripts/evidence-context.mjs` from both manifest entries and archive files
  and re-encoding with its recomputed checksum fails `verifyArchiveBytes`
  (`exitCode: 1`) with `missing-required-runtime-file` naming
  `scripts/evidence-context.mjs`. The positive build above contains that file,
  so the assertion is not tautological.

## Model-free commands and observed results

All commands ran in this worktree on Node `v24.22.3` with pinned tooling
installed offline once before validation; validation made no network call,
npm install, model or paid draw.

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/preview-release-readiness.test.mjs` | exit 0 — `tests 4`, `pass 4`, `fail 0` (preconditions, allowlist closure, success/thrown-failure workspace cleanup helper, and archive build/extract/dogfood/negative control) |
| `node --test scripts/lib/release-archive.test.mjs` | exit 0 — `tests 16`, `pass 16`, `fail 0` |
| `node --test scripts/lib/consumer-smoke.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0` |
| `node --test scripts/lib/cli-contract.test.mjs` | exit 0 — `tests 9`, `pass 9`, `fail 0` |
| `node --test scripts/lib/dependency-baseline.test.mjs` | exit 0 — `tests 4`, `pass 4`, `fail 0` |
| `node --test scripts/lib/evals/*.test.mjs` | exit 0 — `tests 575`, `pass 575`, `fail 0` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 760`, `pass 760`, `fail 0`, `duration_ms 85985.2885` |
| `node --test skills/bootstrap-project-harness/scripts/*.test.mjs` | exit 0 — `tests 90`, `pass 90`, `fail 0` |
| `node --test scripts/check-staleness.test.mjs` | exit 0 — `tests 7`, `pass 7`, `fail 0` |
| `node --test skills/rust-luminary/scripts/scan.test.mjs` | exit 0 — `tests 4`, `pass 4`, `fail 0` |
| `node --test "src/**/*.test.ts"` | exit 0 — `tests 11`, `pass 11`, `fail 0` |
| `npx tsc --noEmit` | exit 0 — empty stdout (0 bytes), empty stderr (0 bytes), no errors (TypeScript 7.0.2) |
| `npm run --silent boundaries` | exit 0 — `✔ no dependency violations found (174 modules, 565 dependencies cruised)` |
| `npm run --silent lint:code` | exit 0 — `ok code lint — 85 findings across 50 files match 85 explicit baseline entries; 0 new, 0 stale` |
| `npm run --silent security:deps` | exit 0 — `ok dependency baseline — package agent-skills@1.1.0-preview.1; lockfileVersion 3; 1 runtime package; 296 dev-only; 297 non-root entries; 1 install-script entry (@swc/core); 0 errors` |
| `node scripts/check-consumer-smoke.mjs --json` | exit 0 — archive package `agent-skills@1.1.0-preview.1`; `extractedSha256` `f767e522…`; `isolatedHomeUnchanged: true`; `cleaned: true`; `keptWorkspace: null` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots.` / `All clear.` |
| `node scripts/eval.mjs check --root skills` | exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.` / `No findings.` (existing fixture-target warnings only) |
| `node scripts/check-sensor-parity.mjs` | exit 0 — `2/2 fixtures in parity` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0215-preview-release-1-1-0-preview-1-preparation.md --base HEAD~1` | exit 0 after the local commit — contract holds |
| `git diff --check` | exit 0 — no output |

Timings in the table above are single observed runs on the noted host, not
benchmarks.

## Bounded #116-style timing samples

Method: single host/environment above; monotonic `performance.now()` around
direct `spawnSync` child calls (no shell); fresh Node child per sample; CLI
scenarios use fresh isolated `HOME`/`XDG_*`/`TMPDIR`/project directories per
sample (evidence-status uses a fresh copy of the prepared isolated fixture);
archive build samples use fresh output directories, verify uses the same
verified archive, extract uses fresh destinations; OS page cache not flushed;
`PATH` puts the observed Node directory first, `NO_COLOR=1`, `LC_ALL`/`LANG=C`,
`TZ=UTC`, and `OPENCODE*`/`AI_AGENT`/tokens/`NODE_OPTIONS`/`NODE_PATH` cleared.
7 samples for CLI scenarios, 5 for archive/readiness; raw samples are retained
in order; summaries use linear-interpolation-R7 (`p50`/`p95`),
min/max/arithmetic mean rounded to 3 decimals. **No threshold, budget, speedup
or superiority claim is made.**

| Scenario (ms) | Raw samples (ms) | min | p50 | p95 | max | mean |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| node floor (`node --input-type=module -e ""`) | 51.387, 26.401, 23.866, 23.376, 21.14, 21.529, 23.87 | 21.14 | 23.866 | 43.892 | 51.387 | 27.367 |
| extracted `bin/peritia.mjs --help` | 49.393, 64.354, 26.507, 26.495, 25.617, 25.704, 26.277 | 25.617 | 26.495 | 59.866 | 64.354 | 34.907 |
| extracted `capability list --project … --json` | 173.325, 174.351, 178.881, 170.858, 189.334, 183.479, 184.931 | 170.858 | 178.881 | 188.013 | 189.334 | 179.308 |
| extracted `evidence status --project … --current … --json` | 204.352, 204.355, 197.043, 204.269, 205.045, 199.829, 189.505 | 189.505 | 204.269 | 204.838 | 205.045 | 200.628 |
| archive build CLI (5) | 181.29, 174.33, 181.838, 181.317, 181.176 | 174.33 | 181.29 | 181.734 | 181.838 | 179.99 |
| archive verify CLI (5) | 72.028, 47.215, 45.872, 46.446, 47.931 | 45.872 | 47.215 | 67.209 | 72.028 | 51.898 |
| archive extract CLI (5) | 104.783, 89.214, 89.277, 97.127, 87.588 | 87.588 | 89.277 | 103.252 | 104.783 | 93.598 |
| readiness test file (`node --test` full run, 5) | 3188.939, 3167.626, 3139.95, 3174.415, 3179.335 | 3139.95 | 3174.415 | 3187.018 | 3188.939 | 3170.053 |

A single deterministic CLI build observed on the final candidate tree
produced 696,198 bytes and SHA-256 `f767e522…`; all five timed builds
reproduced the same digest, so timing samples did not change archive identity.

## Observed vs unverified (honest limits)

**Observed locally (model-free):** package/lock/CHANGELOG/tag preconditions for
`1.1.0-preview.1`/`v1.1.0-preview.1`; deterministic archive build with the
evidence-query closure (`scripts/evidence-context.mjs`,
`scripts/lib/evidence-context.mjs`, `scripts/lib/evidence-store-io.mjs`) and
exact 9-file Commander closure; manifest/checksum/safe-extraction
verification; extracted-archive consumer journey including all six read-only
evidence queries at the preview version; isolated HOME/project/temp, minimal
PATH with failing npm/npx stubs, unchanged repository/extracted/HOME/state
snapshots and cleanup; negative control (tampered bytes, wrong checksum,
missing required evidence runtime file); existing release-archive,
consumer-smoke, CLI-contract, dependency-baseline and full
`scripts/lib/*.test.mjs` suites; Oxlint baseline, dependency baseline,
typecheck, boundaries, docs/assurance/catalog/evidence/skills/eval/sensor-parity
checks and spec-check.

**Not observed / not claimed:** no tag was created/moved/deleted/pushed (the
candidate tag `v1.1.0-preview.1` does not exist locally; pre-existing `v1.0.0`
at commit `88f517c` is untouched); no GitHub Actions release workflow run,
draft Release upload, or GitHub publication occurred; no remote tag/release
state is claimed; no external consumer trial or `#102` outcome is claimed; no
npm/registry package, global installer, platform binary, signing/PKI/
attestation/SBOM or auto-update exists; no Linux/Windows local run or
cross-platform gzip byte identity is claimed; offline smoke means network-free
commands with npm/global tools absent from an isolated PATH, not an OS network
namespace/sandbox; heuristic credential/content scanning is not exhaustive DLP;
checksum/manifest integrity is not a signature against a compromised account or
same-user process. The local candidate archive is not the later human-tagged
release artifact: the workflow rebuilds on the tagged commit with source
tag/commit metadata and its bytes/SHA-256 are expected to differ and remain
unobserved. Timing samples are single-host, small-sample descriptive
observations, not thresholds or general performance claims. GitHub admin
protections (tag/environment protection, rulesets, branch protection, scanners)
remain unverified human prerequisites.
