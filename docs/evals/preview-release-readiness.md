# Preview release readiness verification and extracted-artifact dogfood (SPEC-0219 / V2.31.0 final candidate)

Model-free evidence for the final `V2.31.0` preview-release candidate
`1.1.0-preview.1`: package/lock-root/CHANGELOG preparation, current
documentation and test expectations, the deterministic release archive built
from the frozen candidate commit, safe extraction, an isolated consumer dogfood
journey through the extracted archive, negative controls, timing observations
and the human-gated `v1.1.0-preview.1` runbook in
[`docs/guides/preview-release.md`](../guides/preview-release.md). The runbook
links from the [release archive guide](../guides/release-archive.md).

> **Post-publication note (2026-12-21):** the measurements below remain the
> pre-publication candidate C/E evidence. The actual tagged workflow run,
> published prerelease and downloaded-asset verification are recorded in
> [`preview-release-publication.md`](preview-release-publication.md).

## Scope, subject binding and historical observation

- The frozen measured candidate commit is **C**
  `e2619354d884e7d651481b0b7cd1b3e984486756` (tree
  `dbdbdf89872da6e1459538994ea8f1750e340cb5`). It contains the release-affecting
  `CHANGELOG.md` repair entry plus the candidate documentation guides. All
  measurements below were taken from a clean worktree at C before the evidence
  files were edited.
- The evidence refresh is committed separately as evidence commit **E**, whose
  diff contains only `docs/` and spec paths excluded from the release archive;
  the rebuild check from clean E reproduced the same untagged archive bytes and
  digest recorded below. The later bookkeeping record identifies E's commit.
- The earlier `SPEC-0215` measurement on the prior `55d1491` candidate is
  historical and superseded: it recorded 696,198 bytes, SHA-256
  `f767e522172d6b91cbf5c6a91c5b65ed9e0a9c7035670d9ff921a0b9b18bf7e0`,
  268 manifest entries and 1,658-byte notes. Its timing-sample table is also
  historical and is not reused as current evidence. Historical
  `docs/evals/*` pages and accepted records are not rewritten.
- This slice prepared and verified a local candidate only: no tag was created,
  moved, deleted or pushed; no GitHub Release was created, drafted, uploaded or
  published; the release workflow was not triggered; no dependency or archive
  format change occurred; no paid/model/network draw occurred during
  verification. Every test/fixture used isolated OS temp directories and
  cleaned up.
- The local candidate archive measured here is untagged (manifest source
  `{ tag: null, commit: null, validated: false }`). A later human-approved
  tagged release is rebuilt by the workflow on the tagged commit with
  tag/commit source metadata and is expected to have different bytes/SHA-256;
  no live artifact or external outcome is claimed.

## Environment and observed prerequisites

Single host: macOS arm64 (`Darwin 27.2.0`, macOS `27.2.1` BuildVersion
`26B131`), host `Ricardos-MacBook-Pro.local`; Node `v24.22.3`, npm `11.19.1`,
TypeScript `7.0.2`. Observations were taken 2026-12-21 15:15 UTC on the
isolated `SPEC-0219` worktree at candidate commit C. Dependencies were
installed offline once with `npm ci --ignore-scripts --no-audit --no-fund
--offline` (`node_modules/` gitignored, uncommitted).

Observed repository preconditions:

- `package.json`: `name: "agent-skills"`, `version: "1.1.0-preview.1"`,
  `private: true`, `bin: { peritia: "./bin/peritia.mjs" }`, `engines.node:
  ">=24"`, `dependencies: { commander: "15.1.0" }` only.
- `package-lock.json`: top-level and root-package version
  `1.1.0-preview.1`, `lockfileVersion: 3`, dependency closure unchanged.
- `CHANGELOG.md` has `## [1.1.0-preview.1] — 2026-12-20`
  (`Preview release candidate for V2.31.0`) including the SPEC-0218 review
  repair entry; extracted release notes are 2,018 UTF-8 bytes and the next
  `## [1.0.0]` heading is excluded.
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
  Negative preconditions (tag without `v`, `v9.9.9` mismatch/missing CHANGELOG
  section and `extractReleaseNotes` for absent version) remain covered by the
  existing release-archive tests.

## Final-tree archive identity, manifest and runtime closure

Built once from clean candidate C with
`buildReleaseArchive({ root: <candidate checkout> })` at default options
(`tag: null`, `sourceCommit: null`, `archiveName: null`); equivalent CLI
commands produced byte-identical bytes and the same digest:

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
| Archive bytes / SHA-256 | **703,565 bytes**; SHA-256 `819b6ef01981b8c9b883d1f1c6b9178f72c02f853fbb83d39fd87f789216096e` |
| External checksum line | `819b6ef01981b8c9b883d1f1c6b9178f72c02f853fbb83d39fd87f789216096e  peritia-1.1.0-preview.1.tar.gz` |
| Package / source metadata | `agent-skills@1.1.0-preview.1`; untagged source `{ tag: null, commit: null, validated: false }` |
| Manifest entries / tar entries | **269** manifest entries; **270** tar entries including `release-manifest.json`; **269** extracted entries |
| Manifest total file bytes | **2,639,113** bytes including 129,880-byte Commander closure |
| Gzip / limits | fixed header `1f8b08000000000002ff` (level 9, mtime 0, XFL 2, OS 255); `maxEntries: 4000`, `maxFileBytes: 2,000,000`, `maxTotalBytes: 20,000,000`, bounded decompression `25,144,576` |
| CLI build/verify/extract | all exit 0; build/verify/extract sha256 matches above; verify `ok: true`, `entryCount: 269`, `findings: []`; extract `entries: 269`; notes exit 0, 2,018 bytes |
| Allowlist counts | `RUNTIME_SCRIPT_FILES`: **20**; `RUNTIME_LIBRARY_FILES`: **40**; `REQUIRED_RUNTIME_FILES`: **72**; `RUNTIME_DEPENDENCY_FILES`: **9** |
| Archive entries by location | top-level metadata files 7 (`package.json`, `skills.index.json`, `companion-skills.json`, `LICENSE`, `README.md`, `SECURITY.md`, `CHANGELOG.md`), `bin` 1, `src` 48, `scripts` 60 (20 scripts + 40 libraries), `skills` 141, `contracts` 3, `node_modules` 9 = 269 |
| Commander runtime closure | exactly **9** files (`node_modules/commander/{package.json,index.js,lib/*.js,LICENSE}`), **129,880** bytes; license `MIT`/version `15.1.0`/integrity unchanged; no other `node_modules`, `Readme.md`, typings, `package-support.json`, dev tooling or `.bin` |
| Excluded from extracted archive | `.git`, `backlog/`, `evals/`, `docs/`, `package-lock.json`, `tsconfig.json`, `.dependency-cruiser.mjs`, `.github/`, `.opencode/`, `.peritia/`, `*.test.mjs`, `**/fixtures/**`, dev dependencies and release tooling |

Evidence-query runtime closure archived and required (re-measured on candidate
C; unchanged files):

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
minimal `PATH` containing only failing `npm`/`npx` stubs, stages a read-only
project-local evidence-store fixture and explicit `--current` JSON, and runs
the extracted `bin/peritia.mjs` for every step. All steps exit `0` with empty
stderr; no forbidden global tool is invoked; the isolated HOME, extracted
archive, dist files, standalone skill copy, staged project store and repository
guard remain unchanged; the temp workspace is removed in cleanup. The full
test asserts every field below.

| Step (extracted `peritia`) | Observed outcome asserted by the passing test |
| --- | --- |
| `--version` | exit 0; stdout `peritia 1.1.0-preview.1\n`; stderr empty |
| `--help` | exit 0; top-level usage output; stderr empty |
| `capability list --project <project> --json` | exit 0; `command: "list"`, 3 hosts; skills list includes `review-code` |
| `capability show review-code --project <project> --json` | exit 0; `command: "show"`, 3 hosts; resolved skill includes `review-code` |
| `capability doctor --project <project> --json` | exit 0; `command: "doctor"`, 3 hosts |
| `init --project <project> --json` | exit 0; `ok: true`, `action: "created"`; writes only `.peritia/profile.json` with `version: 1` and `extends` including `core` |
| `doctor --project <project> --json` | exit 0; `fatal: false`, composed profile includes `core` |
| `activation plan --project <project> --json` | exit 0; `sha256:` plan digest; non-empty operations; project unchanged |
| `evidence status ... --json` | exit 0; query-only, never approval; `findings: []`; store present/non-empty; 1 complete `preview-run-1` run |
| `evidence list ... --limit 10 --json` | exit 0; `findings: []`; limit 10, total 1, not truncated |
| `evidence show --run preview-run-1 ... --json` | exit 0; `findings: []`; 1 receipt; `enforce_eligible: false` |
| `evidence explain ... --obligation AC-1 --json` | exit 0; query-only; forward binding `binding:AC-1->lint`; reverse 2; assessment authorization `none` |
| `evidence pending ... --task task-1 --json` | exit 0; 2 obligations pass/verified, pending `[]`, 2 required predicates pass; counts obligations 2, satisfied 2, pending 0 |
| `evidence context ... --max-bytes 6000 --json` | exit 0; query-only; `max_bytes: 6000`, cap not exceeded, required unknowns preserved; stdout ≤ 6000 bytes |
| `skill lint --root <standalone-skill-copy>` | exit 0; `Scanned 1 SKILL.md across 1 roots.` / `All clear.`; standalone copy unchanged |

The clean-consumer smoke also passes its upgrade/rollback journey between the
temp extracted versions `1.1.0-preview.1` and `1.1.1-preview.1`, preserving
project files/profile/state and isolated HOME, cleaning its workspace. The
archive and fresh-checkout modes each pass the same 14-step capability/evidence
journey with isolated HOME unchanged and no forbidden global tool invoked.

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
  `scripts/evidence-context.mjs`.

## Model-free commands and observed results

All commands ran at clean candidate C on Node `v24.22.3` with pinned tooling
installed offline once before validation; validation made no network call,
npm install, model or paid draw. Targeted test durations are single-run
observations, not thresholds.

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/preview-release-readiness.test.mjs` | exit 0 — `tests 4`, `pass 4`, `fail 0`, `duration_ms 3187.131208` |
| `node --test scripts/lib/release-archive.test.mjs` | exit 0 — `tests 16`, `pass 16`, `fail 0`, `duration_ms 15352.325334` |
| `node --test scripts/lib/consumer-smoke.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0`, `duration_ms 8064.9505` |
| `node --test scripts/lib/cli-contract.test.mjs` | exit 0 — `tests 9`, `pass 9`, `fail 0`, `duration_ms 23999.536125` |
| `node --test scripts/lib/dependency-baseline.test.mjs` | exit 0 — `tests 4`, `pass 4`, `fail 0`, `duration_ms 3538.067333` |
| `node --test scripts/lib/docs-assurance.test.mjs` | exit 0 — `tests 15`, `pass 15`, `fail 0`, `duration_ms 489.480625` |
| `node --test scripts/lib/check-catalog.test.mjs` | exit 0 — `tests 11`, `pass 11`, `fail 0`, `duration_ms 4989.200125` |
| `node --test scripts/lib/evals/*.test.mjs` | exit 0 — `tests 575`, `pass 575`, `fail 0`, `duration_ms 10524.779625` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 770`, `pass 770`, `fail 0`, `duration_ms 83970.932084` |
| `node --test skills/bootstrap-project-harness/scripts/*.test.mjs` | exit 0 — `tests 90`, `pass 90`, `fail 0`, `duration_ms 1218.354` |
| `node --test scripts/check-staleness.test.mjs` | exit 0 — `tests 7`, `pass 7`, `fail 0`, `duration_ms 234.166708` |
| `node --test skills/rust-luminary/scripts/scan.test.mjs` | exit 0 — `tests 4`, `pass 4`, `fail 0`, `duration_ms 8155.259542` |
| `node --test "src/**/*.test.ts"` | exit 0 — `tests 11`, `pass 11`, `fail 0`, `duration_ms 111.256333` |
| `npm run --silent selftest` | exit 0 — all six suites above combined: **1,457 pass, 0 fail**; wall time about 110.4 s |
| `npm run --silent typecheck` | exit 0 — empty stdout/stderr, no diagnostics (TypeScript 7.0.2) |
| `npm run --silent boundaries` | exit 0 — `175 modules, 567 dependencies cruised`, no violations |
| `npm run --silent lint:code` | exit 0 — `85 findings across 50 files match 85 explicit baseline entries; 0 new, 0 stale` |
| `npm run --silent security:deps` | exit 0 — package `agent-skills@1.1.0-preview.1`; lockfileVersion 3; 1 runtime package; 296 dev-only; 297 non-root entries; 1 install-script entry (@swc/core); 0 errors |
| `node scripts/check-consumer-smoke.mjs --json` | exit 0 — 17 checks, 0 findings, 703,565 bytes, `extractedSha256` `819b6ef01981b8c9b883d1f1c6b9178f72c02f853fbb83d39fd87f789216096e`, `isolatedHomeUnchanged: true`, `cleaned: true`, `keptWorkspace: null` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory, 0 errors/warnings |
| `node scripts/check-capability-transparency.mjs` | exit 0 — 6 documents checked |
| `node scripts/check-catalog.mjs` | exit 0 — 20 checks, 4 profiles, 8 intentional differences; 0 errors/warnings |
| `node scripts/check-evidence.mjs` | exit 0 — 6 documents, 0 errors, 0 warnings; current detector `cf2e2e319d975a5b`; local store observed |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots.` / `All clear.` |
| `node scripts/eval.mjs check --root skills` | exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.` / `No findings.` (existing fixture-target warnings only) |
| `node scripts/check-sensor-parity.mjs` | exit 0 — `2/2 fixtures in parity` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0219-final-preview-and-readiness-evidence-refresh.md --base HEAD~1` | expected exit 0 after evidence commit E — contract holds |
| `git diff --check` | exit 0 — no output |

Timing observations are single-host single-run durations, not benchmarks or
thresholds. The earlier bounded timing-sample table from SPEC-0215 is
historical (candidate `55d1491`) and is not reused as current evidence.

## Observed vs unverified (honest limits)

**Observed locally (model-free):** package/lock/CHANGELOG/tag preconditions for
`1.1.0-preview.1`/`v1.1.0-preview.1`; deterministic archive build with the
40-module runtime library closure including
`scripts/lib/authority-json.mjs`, evidence-query closure and exact 9-file
Commander closure; manifest/checksum/safe-extraction verification;
extracted-archive consumer journey including all six read-only evidence queries
at the preview version; isolated HOME/project/temp, minimal PATH with failing
npm/npx stubs, unchanged repository/extracted/HOME/state snapshots and cleanup;
negative controls (tampered bytes, wrong checksum, missing required evidence
runtime file); release-archive, consumer-smoke, CLI-contract, dependency-baseline,
docs/catalog and full `scripts/lib/*.test.mjs` suites; selftest 1,457 pass;
Oxlint baseline, dependency baseline, typecheck, boundaries,
docs/assurance/catalog/evidence/skills/eval/sensor-parity checks and spec-check.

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
unobserved. Timing observations are single-host descriptive samples, not
thresholds or general performance claims. GitHub admin protections
(tag/environment protection, rulesets, branch protection, scanners) remain
unverified human prerequisites.
