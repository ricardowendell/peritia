# Preview release readiness verification and extracted-artifact dogfood (SPEC-0211 / V2.30.0)

Model-free evidence for the `V2.30.0` preview-release readiness slice:
release-precondition validation, the deterministic release archive built from
the hardened checkout, safe extraction, an isolated consumer dogfood journey
through the extracted preview archive (including the migrated read-only
evidence queries), a non-vacuous negative control, and the human-gated
preview-release runbook in
[`docs/guides/preview-release.md`](../guides/preview-release.md). The runbook
links from the [release archive guide](../guides/release-archive.md).

Scope notes:

- Exactly six declared files changed: `scripts/lib/release-archive.mjs`,
  `scripts/lib/preview-release-readiness.test.mjs` (new),
  `docs/evals/preview-release-readiness.md` (new),
  `docs/guides/preview-release.md` (new), `docs/guides/release-archive.md`
  (allowlist counts + preview-runbook link) and this spec's
  `docs/specs/active/SPEC-0211-preview-release-readiness-verification-and-dogfood.md`.
- `scripts/lib/release-archive.mjs` receives only the existing public
  evidence-query runtime closure: `scripts/evidence-context.mjs` in
  `RUNTIME_SCRIPT_FILES` and `REQUIRED_RUNTIME_FILES`, plus
  `scripts/lib/evidence-context.mjs` and `scripts/lib/evidence-store-io.mjs` in
  `RUNTIME_LIBRARY_FILES` (and therefore `REQUIRED_RUNTIME_FILES`). No archive
  format, manifest, checksum, rebuild, allowlist wildcard or unrelated helper
  changed.
- The archive measurement in this page (268 manifest entries, 694,052 bytes,
  SHA-256 `3028e188…`) is for the **current** tree after that closure fix and
  supersedes the historical `SPEC-0209` archive observation on the older tree;
  historical `docs/evals/cli-evidence-migration.md` and
  `docs/evals/release-archive.md` are intentionally not rewritten.
- No tag was created, moved or pushed; no GitHub Release was created, drafted,
  uploaded or published; the release workflow was not triggered; no version or
  `CHANGELOG.md` bump, dependency/package/CI/policy/schema change or
  `docs/README.md` edit occurred; no paid/model/network draw was made. Every
  test/fixture used isolated OS temp directories and cleaned up.

## Environment and observed prerequisites

Single host: macOS arm64 (`Darwin 27.2.0`, macOS `27.2.1` BuildVersion `26B131`),
Apple M4 Max, 14 logical CPUs, 38,654,705,664 bytes memory, host
`Ricardos-MacBook-Pro.local`; Node `v24.22.3`, npm `11.19.1`, npx `11.19.1`.
Worktree branch
`pdlc/SPEC-0211-preview-release-readiness-verification-and-dogfood` at base
commit `c9741aa` (after the human scope amendment; local commit added the six
files). Pinned dependencies were installed offline with
`npm ci --ignore-scripts --no-audit --no-fund --offline` (`node_modules/`
gitignored, uncommitted).

Observed repository preconditions:

- `package.json`: `name: "agent-skills"`, `version: "1.0.0"`, `private: true`,
  `bin: { peritia: "./bin/peritia.mjs" }`, `engines.node: ">=24"`,
  `dependencies: { commander: "15.1.0" }` only.
- `CHANGELOG.md` has `## [1.0.0] — 2026-12-15` (`First stable release`, 1.0.0
  section only; the next `## [0.10.1]` heading is excluded from the extracted
  notes).
- Observed local tag state: the pre-existing annotated tag `v1.0.0` resolves
  to commit `88f517c` (an ancestor of this tree's base), while HEAD is
  untagged; this slice did not create, move or push any tag and makes no claim
  about remote tags or releases.
- `node scripts/release-archive.mjs validate-tag --tag v1.0.0 --json` exits 0
  with `ok: true`, `package: { name: "agent-skills", version: "1.0.0" }`,
  `findings: []`. This is pure local tag-string/package/CHANGELOG validation
  only; it does not read remote state or create a tag. Negative preconditions
  (malformed `1.0.0` tag, `v9.9.9` mismatch/missing CHANGELOG section and
  `extractReleaseNotes` for absent version) are rejected deterministically by
  the same existing validation, including CLI exit 1.

## Final-tree archive identity, manifest and runtime closure

Built once in the readiness test with
`buildReleaseArchive({ root: <hardened checkout> })` at default options
(`tag: null`, `sourceCommit: null`, `archiveName: null`); the equivalent CLI
command below produced byte-identical bytes and the same digest:

```sh
node scripts/release-archive.mjs build --out <temp>/peritia-1.0.0.tar.gz --json
node scripts/release-archive.mjs verify --archive <temp>/peritia-1.0.0.tar.gz --json
node scripts/release-archive.mjs extract --archive <temp>/peritia-1.0.0.tar.gz --dest <temp>/extracted --json
```

Observed facts:

| Field | Observed value |
| --- | --- |
| Archive filename / format | `peritia-1.0.0.tar.gz`; formatVersion `1`; format `peritia-release-archive` |
| Archive bytes / SHA-256 | **694,052 bytes**; SHA-256 `3028e18867ba3494c86f6df508c3da10904b62a615bf193c6d9754b98f404882` |
| External checksum line | `3028e18867ba3494c86f6df508c3da10904b62a615bf193c6d9754b98f404882  peritia-1.0.0.tar.gz` |
| Package / source metadata | `agent-skills@1.0.0`; default untagged source `{ tag: null, commit: null, validated: false }` (no tag/commit/publication state claimed) |
| Manifest entries / tar entries | **268** manifest entries; **269** tar entries including `release-manifest.json`; extracted **269** files |
| Source file bytes | **2,605,899** bytes |
| Gzip / limits | fixed header `1f8b08000000000002ff` (level 9, mtime 0, XFL 2, OS 255); `maxEntries: 4000`, `maxFileBytes: 2,000,000`, `maxTotalBytes: 20,000,000`, bounded decompression `25,144,576` |
| CLI build/verify/extract | all exit 0; CLI build bytes equal library build; verify `ok: true`, `entryCount: 268`, `findings: []`, `sha256` matches; extract `entries: 268`, `sha256` matches |
| Allowlist counts | `RUNTIME_SCRIPT_FILES`: **20**; `RUNTIME_LIBRARY_FILES`: **39**; `REQUIRED_RUNTIME_FILES`: **71**; `RUNTIME_DEPENDENCY_FILES`: **9** |
| Archive entries by root | `bin` 1, `src` 48, `scripts` 59 (20 scripts + 39 libraries), `skills` 141, `contracts` 3, `node_modules` 9, top-level metadata files 7 (`package.json`, `skills.index.json`, `companion-skills.json`, `LICENSE`, `README.md`, `SECURITY.md`, `CHANGELOG.md`) = 268 |
| Commander runtime closure | exactly **9** files (`node_modules/commander/{package.json,index.js,lib/*.js,LICENSE}`), 129,880 bytes; pinned digests/sizes and license `MIT`/version `15.1.0`/integrity unchanged; no other `node_modules`, `Readme.md`, typings, `package-support.json`, dev tooling or `.bin` |
| Excluded from extracted archive | `.git`, `backlog/`, `evals/`, `docs/`, `package-lock.json`, `tsconfig.json`, `.dependency-cruiser.mjs`, `.github/`, `.opencode/`, `.peritia/`, `*.test.mjs`, `**/fixtures/**`, dev dependencies and release tooling |

Evidence-query runtime closure now archived and required (the three new files
are exactly the missing public evidence-query closure):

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
entries and repository guard are unchanged; the temp workspace is removed in
a `finally` cleanup helper (a dedicated subtest proves removal after both
success and a thrown failure).

| Step (extracted `peritia`) | Observed exit / output/state |
| --- | --- |
| `--version` | 0; stdout `peritia 1.0.0\n`; stderr empty |
| `--help` | 0; stdout starts `Usage: peritia <noun> <verb> [options]` (7,449 UTF-8 bytes; 7,447 UTF-16 code units); stderr empty |
| `capability list --project <project> --json` | 0; JSON `command: "list"`, 3 hosts, 18 skills including `review-code` |
| `capability show review-code --project <project> --json` | 0; JSON `command: "show"`, 3 hosts, 1 resolved skill (`review-code`) |
| `capability doctor --project <project> --json` | 0; JSON `command: "doctor"`, 3 hosts, 18 skills |
| `init --project <project> --json` | 0; `ok: true`, `action: "created"`; writes only `<project>/.peritia/profile.json` (profile version 1, extends includes `core`); project root entries `[".peritia"]`, `.peritia` entries `["profile.json"]`; read-only commands before init left the project empty |
| `doctor --project <project> --json` | 0; `fatal: false`, profile name `project`, composed `["core","project"]`, readiness `true`, activation status `inactive` |
| `activation plan --project <project> --json` | 0; plan digest matches `sha256:[0-9a-f]{64}` (exact value is fixture/install-path-specific and not pinned by the test), 3 operations, readiness `true`; project unchanged |
| `evidence status --project <project> --current <current> --json` | 0; `kind: "status"`, `query_only: true`, `findings: []`, authorization contains `never approval`; store `{ present: true, empty: false }`; 1 run `preview-run-1` state `complete` |
| `evidence list --project <project> --current <current> --limit 10 --json` | 0; `kind: "list"`, `query_only: true`, `findings: []`; `limit: 10`, `total: 1`, `truncated: false`, runs `["preview-run-1"]` |
| `evidence show --run preview-run-1 --project <project> --current <current> --json` | 0; `kind: "show"`, `query_only: true`, `findings: []`; run `preview-run-1`, 1 receipt, `provenance.enforce_eligible: false` |
| `evidence explain --run preview-run-1 --project <project> --current <current> --obligation AC-1 --json` | 0; `kind: "explain"`, `query_only: true`, `findings: []`; 1 forward trace binding `binding:AC-1->lint`, 2 reverse entries, `assessment.authorization: "none"` |
| `evidence pending --run preview-run-1 --project <project> --current <current> --task task-1 --json` | 0; `kind: "pending"`, `query_only: true`, `findings: []`; 2 obligations `AC-1`/`OB-1` state `pass`, pending `false`, verified `true`, `enforce_eligible: false`; verified 2, pending `[]`, required predicates 2 (`lint`/`unit-tests` state `pass`); counts `{ obligations: 2, satisfied: 2, pending: 0, required_predicates: 2 }` |
| `evidence context --run preview-run-1 --project <project> --current <current> --max-bytes 6000 --json` | 0; `kind: "context"`, `query_only: true`, `findings: []`; stdout ≤ 6000 bytes; budget `{ max_bytes: 6000, cap_exceeded: false, required_unknowns_preserved: true, truncated: true, omitted_count: 5 }` |
| `skill lint --root <standalone-skill-copy>` | 0; stdout `Scanned 1 SKILL.md across 1 roots.\n\nAll clear.\n`; standalone copy unchanged |

Observed friction/limit recorded for follow-up `#102`/`#71` work (not claimed
delivered): prior to this slice the extracted archive lacked the public
evidence-query script/library closure even though the typed `src/cli` evidence
modules were archived; the readiness dogfood caught it. The closure fix is
minimal and does not include maintainer/eval helpers or dev tooling.

## Non-vacuous negative control

Same built archive (verified/extracted positively above), deterministic,
temp-only:

- **Tampered archive bytes** (flip final byte, original checksum): `verifyArchiveBytes`
  exits `1` with `checksum-mismatch`; `safeExtractArchive` throws `ArchiveError`
  (`exitCode: 1`) and creates no extraction destination.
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
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 742`, `pass 742`, `fail 0`, `duration_ms 81936.408709` |
| `npx tsc --noEmit` | exit 0 — no output (TypeScript 7.0.2) |
| `npm run --silent boundaries` | exit 0 — `✔ no dependency violations found (172 modules, 556 dependencies cruised)` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 18 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots.` / `All clear.` |
| `node scripts/eval.mjs check --root skills` | exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.` / `No findings.` (existing fixture-target warnings only) |
| `node scripts/check-sensor-parity.mjs` | exit 0 — `2/2 fixtures in parity` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0211-preview-release-readiness-verification-and-dogfood.md --base HEAD~1` | exit 0 after the local commit — contract holds |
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
`TZ=UTC`, and `OPENCODE*`/`AI_AGENT`/tokens/`NODE_OPTIONS`/`NODE_PATH`
cleared. 7 samples for CLI scenarios, 5 for archive/readiness; raw samples are
retained in order; summaries use linear-interpolation-R7 (`p50`/`p95`),
min/max/arithmetic mean rounded to 3 decimals. **No threshold, budget, speedup
or superiority claim is made.**

| Scenario (ms) | Raw samples (ms) | min | p50 | p95 | max | mean |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| node floor (`node --input-type=module -e ""`) | 48.55, 22.905, 21.684, 21.753, 21.023, 20.42, 21.443 | 20.42 | 21.684 | 40.856 | 48.55 | 25.397 |
| extracted `bin/peritia.mjs --help` | 32.639, 24.413, 27.009, 30.266, 26.749, 26.64, 30.401 | 24.413 | 27.009 | 31.968 | 32.639 | 28.302 |
| extracted `capability list --project … --json` | 208.546, 214.409, 193.909, 210.689, 225.717, 217.381, 200.269 | 193.909 | 210.689 | 223.216 | 225.717 | 210.131 |
| extracted `evidence status --project … --current … --json` | 227.504, 193.441, 208.272, 218.281, 221.305, 250.189, 204.633 | 193.441 | 218.281 | 243.383 | 250.189 | 217.661 |
| archive build CLI (5) | 186.404, 199.499, 157.825, 172.277, 165.837 | 157.825 | 172.277 | 196.88 | 199.499 | 176.368 |
| archive verify CLI (5) | 57.568, 44.829, 43.787, 45.635, 44.291 | 43.787 | 44.829 | 55.181 | 57.568 | 47.222 |
| archive extract CLI (5) | 109.303, 91.928, 97.139, 89.64, 90.595 | 89.64 | 91.928 | 106.87 | 109.303 | 95.721 |
| readiness test file (`node --test` full run, 5) | 3087.116, 3212.662, 3153.503, 3205.124, 3231.88 | 3087.116 | 3205.124 | 3228.036 | 3231.88 | 3178.057 |

A single deterministic CLI build observed on the final tree produced 694,052
bytes and SHA-256 `3028e188…`; all five timed builds reproduced the same
digest, so timing samples did not change archive identity.

## Observed vs unverified (honest limits)

**Observed locally (model-free):** package/CHANGELOG/tag preconditions;
deterministic archive build with the evidence-query closure
(`scripts/evidence-context.mjs`, `scripts/lib/evidence-context.mjs`,
`scripts/lib/evidence-store-io.mjs`) and exact 9-file Commander closure;
manifest/checksum/safe-extraction verification; extracted-archive consumer
journey including all six read-only evidence queries; isolated HOME/project/
temp, minimal PATH with failing npm/npx stubs, unchanged repository/extracted/
HOME/state snapshots and cleanup; negative control (tampered bytes, wrong
checksum, missing required evidence runtime file); existing release-archive,
consumer-smoke and full `scripts/lib/*.test.mjs` suites; typecheck, boundaries,
docs/assurance/catalog/evidence/skills/eval checks and spec-check.

**Not observed / not claimed:** no tag was created/moved/pushed; no GitHub
Actions release workflow run, draft Release upload, or GitHub publication
occurred; no remote tag/release state is claimed; no external consumer trial
or `#102` outcome is claimed; no npm/registry package, global installer,
platform binary, signing/PKI/attestation/SBOM or auto-update exists; no Linux/
Windows local run or cross-platform gzip byte identity is claimed; offline
smoke means network-free commands with npm/global tools absent from an
isolated PATH, not an OS network namespace/sandbox; heuristic credential/
content scanning is not exhaustive DLP; checksum/manifest integrity is not a
signature against a compromised account or same-user process. Timing samples
are single-host, small-sample descriptive observations, not thresholds or
general performance claims. GitHub admin protections (tag/environment
protection, rulesets, branch protection, scanners) remain unverified human
prerequisites.
