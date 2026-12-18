# Portable release archive, clean-consumer smoke and artifact security (SPEC-0184 / V2.25.0)

Model-free evidence for the `V2.25.0` preview release-readiness slice:
deterministic Node-builtins-only release archive model/builder/verifier,
explicit runtime allowlist/exclusions, manifest/checksum/tag/CHANGELOG
validation, clean-consumer smoke from the extracted archive and a fresh
runtime-only checkout, artifact-security negative fixtures, mandatory validate
CI smoke + catalog parity, and a tag-triggered `v*` **draft** GitHub Release
workflow with a human publication gate. No npm/registry package, global
installer, binaries, typed-core replacement, new dependency/lockfile change,
repository secrets, signing/PKI/attestation, auto-publish, auto-tag, version
bump, tag, push or live publication occurred.

Environment: macOS arm64, Node `v24.22.3`, package `agent-skills@1.0.0` from
the `SPEC-0184` worktree at base commit
`6e5eb05aaea9f82d11989b908414a10d7370c092`. Commands were run model-free with
Node built-ins only; no paid/model/network draw was made. Behavioural evals
were not run.

## Implemented surface

- [`scripts/lib/release-archive.mjs`](../../scripts/lib/release-archive.mjs):
  pure/testable archive model, deterministic gzip (fixed header
  `1f8b08000000000002ff`, mtime `0`, XFL `2`, OS `255`, level `9`, explicit
  CRC32) and normalized ustar tar (sorted relative paths, regular files only,
  modes `0644`/`0755`, uid/gid/mtime `0`, empty uname/gname), explicit runtime
  allowlist/exclusions with exact `RUNTIME_LIBRARY_FILES` public-CLI import
  closure (37 `scripts/lib` modules) instead of a wildcard, in-archive
  `release-manifest.json` (`formatVersion: 1`, format, package name/version,
  source tag/commit/validated, ordered entries path/type/mode/modeOctal/size/
  sha256, canonical allowlist metadata including library files, gzip/
  normalization/limits), external SHA-256 checksum, bounded gzip decompression
  (`maxOutputLength = 25,144,576` bytes) and streaming/enforced entry count/
  file-size/total-size limits while parsing tar (manifest excluded from total
  bytes consistently in build/parse/verify, while counting toward entries/
  file size), canonical-mode/sorted-order/
  fixed-gzip-header enforcement, tag/package/CHANGELOG validation and
  release-note extraction, fail-closed verification (parse errors exit `2`,
  verification/security failures exit `1`), and safe extraction that verifies
  before writing to a fresh destination.
- [`scripts/release-archive.mjs`](../../scripts/release-archive.mjs): thin
  model-free CLI: `build`, `verify` (also `--verify <archive>`), `extract`,
  `notes`, `validate-tag`; exit 0 valid/built, 1 verification/security/tamper/
  tag-version/CHANGELOG/unsupported-format mismatch, 2 usage/read/parse/output
  error.
- [`scripts/check-consumer-smoke.mjs`](../../scripts/check-consumer-smoke.mjs):
  model-free Node-builtins/direct-argv runner. Builds or accepts an archive,
  verifies checksum/manifest before use, safely extracts to a fresh temp
  directory, and runs isolated-HOME/project/temp smoke from the extracted
  archive and a fresh runtime-only checkout copy without `node_modules`/`.git`/
  `backlog`/`evals`: `peritia --version`/`--help`, `capability list`/`doctor`,
  temp-project `init` -> `doctor` -> `activation plan` -> `apply --plan-digest
  <digest> --yes --created-at ...` -> `rollback` with real exit/stdout/JSON/
  state-file/symlink assertions, standalone skill copy + `skill lint`/
  `capability show`, archive copy and symlink consumption, skill symlink
  consumption, two temp extracted versions (`1.0.0` and a temp `1.0.1` package)
  switching newer/rolled back with preserved project/profile/sentinel, and an
  unsupported `formatVersion: 999` archive refused by verify/safe extraction
  with no partial output. Isolated HOME is snapshotted before/after and must be
  unchanged; temp workspaces are cleaned in `finally`.
- `package.json` adds only
  `"release:check": "node scripts/check-consumer-smoke.mjs"`; legacy
  `lint`/`selftest`/`typecheck`/`boundaries`/`check:catalog`, devDependencies
  and `package-lock.json` are unchanged.
- `.github/workflows/skills.yml` adds the required
  `node scripts/check-consumer-smoke.mjs` validate step (named, timeout, no
  `continue-on-error`) while preserving every existing step, permissions and
  pinned action SHA/comment.
- `.github/workflows/release.yml`: `v*` tag-triggered only; top-level
  `permissions: contents: read` with job-scoped `contents: write` only for the
  single `release` job; pinned `actions/checkout@3d3c42e5… # v7.0.1` and
  `actions/setup-node@8fccf151… # v7.2.0`; Node 24, `fetch-depth: 0`,
  `persist-credentials: false`, timeout/concurrency; no repository secrets or
  PR/fork triggers or untrusted run-script interpolation; validates
  tag/package/CHANGELOG, builds deterministic archive/checksum/notes on the
  tagged commit, runs release/consumer tests + verify + smoke, then uses
  `gh`/`GITHUB_TOKEN` (`GH_TOKEN`/`GITHUB_TOKEN: ${{ github.token }}`) to
  create or update only a **draft** GitHub Release and upload archive/checksum/
  notes (`--clobber` rerun safety; refuses an already-published release; never
  auto-publishes/auto-tags/bumps versions). A human publishes the draft.
- Catalog: `release-check` entry with argv
  `node scripts/check-consumer-smoke.mjs`, profiles `full`/`ci`, effect
  `temp-fixture-write`, timeout 180s, owner `release`, required; package
  `release:check` registered; workflow step registered and negated from the
  pre-commit hook. `scripts/lib/check-catalog.mjs` never executes checks.
- Docs updated truthfully: `SECURITY.md`, `docs/security/threat-model.md`,
  `docs/guides/release-archive.md`, `README.md`, `CONTRIBUTING.md`,
  `docs/cli.md`, `docs/evals/check-catalog.md` and this page. No
  `docs/pipeline.md`, docs policy, CLI behavior, skill, eval harness or frozen
  artifact change.

## Observed model-free commands and results

| Command | Result |
| --- | --- |
| `node --test scripts/lib/release-archive.test.mjs` | exit 0 — `tests 14`, `pass 14`, `fail 0`, `duration_ms ≈ 7090` (red first before implementation: module absent `ERR_MODULE_NOT_FOUND`; post-review regression tests added first and failed before fixes) |
| `node --test scripts/lib/consumer-smoke.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0`, `duration_ms ≈ 6520` (`real ≈ 8.1–10.0s` single samples) |
| `node scripts/check-consumer-smoke.mjs` | exit 0 — `ok consumer smoke — archive agent-skills@1.0.0 (1); checks 15; isolated HOME unchanged; workspace cleaned` (`real 8.07s` single sample) |
| `node --test scripts/lib/check-catalog.test.mjs` | exit 0 — `tests 11`, `pass 11`, `fail 0`, `duration_ms ≈ 2380` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 14 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 528`, `pass 528`, `fail 0` (post-second-review rerun; earlier 521-test run exposed only the then-missing `docs/evals/release-archive.md` link, resolved by this page) |
| `npx tsc --noEmit` | exit 0 — no type errors (pinned dev tooling installed with `npm ci --ignore-scripts --no-audit --no-fund`; no lockfile change) |
| `npm run --silent boundaries` | exit 0 — `✔ no dependency violations found (127 modules, 380 dependencies cruised)` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0184-portable-release-archive-and-consumer-smoke.md --base 6e5eb05` and `--base HEAD~1` | exit 0 — contract holds (see the spec Results section) |

Timings are single local samples on the noted environment, not benchmarks.

### Archive build, manifest, checksum and reproducibility

A local model-free build on the re-review-corrected worktree (with explicit
`--source-commit 736b5b6…` metadata) was observed:

```sh
node scripts/release-archive.mjs build --tag v1.0.0 \
  --source-commit 736b5b690a46a0bf7b6e5ef7875cbe4366935082 \
  --out <tmp>/peritia-v1.0.0.tar.gz --notes <tmp>/notes.md --json
```

Observed result: exit 0, `formatVersion: 1`, package `agent-skills@1.0.0`,
source `{ tag: "v1.0.0", commit: "736b5b690a46a0bf7b6e5ef7875cbe4366935082",
validated: true }`, `manifest.entries: 217` (218 tar entries including
`release-manifest.json`), archive bytes `555456`, decompressed tar bytes
`2207744`, SHA-256
`35d640498904eebd81474bcdd6c308041d8296df64eedf0829b20dd03532c748`,
checksum file with the same digest; notes began `## [1.0.0] — 2026-12-15` (the
matching CHANGELOG section, not the next section). A second build with the same
options produced byte-identical archive bytes (`cmp` exit 0) and identical notes
(`cmp` exit 0). One `build` sample took `real 0.34s` (`user 0.13s`, `sys
0.06s`). Verification of that archive with its checksum and `--tag v1.0.0`
exited 0.

Allowlist count in the observed archive (217 files): `bin` 1, `src` 9,
`scripts` 56 (19 explicit `RUNTIME_SCRIPT_FILES` + the 37-module
`RUNTIME_LIBRARY_FILES` import closure), `skills` 141, `contracts` 3,
top-level `package.json`, `skills.index.json`, `companion-skills.json`,
`LICENSE`, `README.md`, `SECURITY.md`, `CHANGELOG.md` (7). The closure test
proves every relative import from `bin/peritia.mjs` + runtime scripts resolves
and is archived, and that unreachable maintainer/experiment modules
(`workflow-security.mjs`, `review-enforcement-e3.mjs`, `compress.mjs`,
`related.mjs`, `backlog-comment.mjs`, `release-archive.mjs`, `check-catalog.mjs`,
`classify.mjs`) are absent. Excluded and asserted absent by tests: `.git`,
`node_modules`, `package-lock.json`, `tsconfig.json`, `.dependency-cruiser.mjs`,
`.github`, `.githooks`, `.opencode`, `.peritia`, `.pdlc`, `.lane`, `backlog/`,
`runs/`, `evals/`, `docs/`, `*.test.*`, `**/fixtures/**`, `**/__pycache__/**`,
`skills/**/evals/**`, `contracts/review/e3/**`, scripts/libraries outside the
explicit runtime lists, credential/secret/private-key/`.env*` paths/content,
and answer-key paths (`cases.md`, `references/evals.md`).

### Negative and tamper fixtures (deterministic, temp-only)

Observed in `scripts/lib/release-archive.test.mjs` (12 tests, 0 failures) plus
the smoke/negative CLI tests:

- **Allowlist/closure/exclusion/security:** credential-like content
  (`PRIVATE KEY` header, AWS-style ID, credential assignment) in an allowlisted
  file fails the build (`forbidden-content`); excluded `evals/`, `runs/`,
  `node_modules/` files never enter the archive; missing `bin/peritia.mjs`
  fails the build (`missing-required-runtime-file`); the closure test proves
  every reachable relative import resolves and is archived while unreachable
  dev/release modules are excluded; fabricated archive entries under `evals/`,
  `runs/`, `skills/.../references/evals.md` and non-allowlisted paths fail
  verify (`forbidden-path`/`not-allowlisted-path`); `contracts/review/fixtures`
  and test/fixture paths are absent.
- **Tamper/integrity:** wrong checksum (`checksum-mismatch`), malformed
  checksum (`checksum-malformed`), missing checksum (`checksum-missing`),
  changed manifest entry digest (`entry-digest-mismatch`), unsupported
  `formatVersion: 999` (`unsupported-format-version`), changed allowlist
  metadata (`manifest-allowlist-mismatch`), missing entry (`missing-entry`),
  extra entry (`extra-entry`), manifest/archive missing required runtime file
  (`missing-required-runtime-file`), tag/package/CHANGELOG mismatch
  (`tag-version-mismatch`, `changelog-missing`) and bad source commit
  (`source-commit-invalid`).
- **Canonical format/order/limits:** crafted 0777 modes in both manifest and
  tar fail (`non-canonical-mode`) and safe extraction refuses; unsorted tar
  entries fail (`archive-entry-order`); altered gzip mtime/OS header with
  recomputed checksum fails (`gzip-header-mismatch`); a gzip expansion beyond
  the explicit `maxOutputLength = 25,144,576` fails
  (`decompressed-size-exceeded`) before unbounded allocation; parser enforces
  entry-count/file-size/total-byte limits as it reads; the `maxEntries` boundary
  reserves the manifest slot (3999 source files build/verify as 4000 total
  entries; 4000 source files fail build with `entry-count-exceeded`); the same
  manifest-slot reservation is applied to total bytes (source files at exactly
  `maxTotalBytes: 20,000,000` build/verify while parser excludes the manifest
  from the total consistently; one additional source byte fails with
  `total-size-exceeded`); a documentation-drift test derives
  `MAX_DECOMPRESSED_BYTES` from the exported limits/formula and asserts the
  guide/evidence/spec document `25,144,576` (and not a stale value).
- **Unsafe tar entries:** traversal `../escape.txt`, absolute `/etc/passwd`
  (`unsafe-path`), symlink typeflag `2`, hardlink typeflag `1`, character
  device typeflag `3` (`unsafe-entry-type`) — all reject verification; safe
  extraction verifies before writing, refuses existing destinations, refuses
  tampered archives, and creates no destination/partial files.
- **CLI fail-closed/no-writes/extract:** `build`/`verify`/`notes`/`validate-tag`/
  `extract` return 0 valid, 1 verification/security/tag/changelog/format
  mismatch, 2 usage/read/gzip-tar parse; verify is read-only (directory
  snapshot unchanged); failed tag build leaves no archive/checksum;
  `--verify <archive>` alias works; the CLI `extract` command is exercised
  positively (valid archive) and negatively (existing destination, tampered
  checksum, unsafe symlink archive, junk gzip parse error, short/malformed tar
  parse error) with no destination/partial/outside writes; junk/corrupt parse
  returns exit `2`, verification/tamper returns `1`.
- **Consumer smoke positive/negative:** extracted archive and fresh runtime-only
  checkout smoke pass with isolated HOME unchanged; tampered/incompatible
  archives are refused before extraction; smoke stub with exit 7 fails with the
  failing command label/status/stderr propagated; workspace cleanup occurs on
  success and failure (`readdir` shows only pre-existing files).
- **Static draft workflow tests:** `scripts/lib/consumer-smoke.test.mjs` reads
  `.github/workflows/release.yml` and asserts `v*` tag trigger, top-level
  `contents: read` with exactly one job-scoped `contents: write` for `release`,
  verified SHA pins + version comments, Node 24, `fetch-depth: 0`,
  `persist-credentials: false`, timeout/concurrency, no secrets/PR/fork
  triggers/`continue-on-error`, tag/package/CHANGELOG + archive/verify/tests +
  consumer smoke, `GITHUB_TOKEN`/`gh` draft-only upload, `isDraft`/`--clobber`/
  published-release refusal, no auto-publish/draft-false/tag/version bump, and
  no `${{ github.event… }}`/`${{ inputs… }}` in run scripts; mutation fixtures
  confirm the assertions respond.

### Catalog parity and CI wiring

`node scripts/check-catalog.mjs` exits 0 with 14 checks (adding
`release-check`), 4 profiles and 7 intentional differences; `--json` reports
`ok: true`, `summary.checks: 14`, `findings: []`. `check-catalog.test.mjs`
passes 11 tests including negative scenarios for missing required release smoke
workflow step, `release:check` package script drift, missing referenced release
scripts and `continue-on-error`. The validator never executes checks; it reads
repository inputs and applies pure rules.

## Observed vs unobserved (honest publication state)

**Observed locally (model-free):** the commands and results above; deterministic
byte-identical rebuild in the same environment; explicit library import-closure
allowlist and unreachable-module exclusion; bounded decompression/parser limits
and maxEntries boundary; canonical-mode/sorted-order/fixed-gzip-header
rejection; manifest/checksum/tag/CHANGELOG/allowlist/forbidden-content/tamper/
unsafe-entry negative fixtures; CLI extract positive/negative and parse-error
exit-2 coverage; safe extraction refusal with no partial output; extracted-
archive and fresh-checkout clean-consumer smoke with isolated HOME/project/temp
and cleanup; standalone skill copy, archive copy/symlink and skill symlink
consumption; two-version upgrade/rollback and unsupported-format refusal;
static inspection and negative mutation tests of `.github/workflows/release.yml`
and `.github/workflows/skills.yml`; `npx tsc --noEmit`, boundaries, catalog,
evidence and spec checks.

**Not observed / not claimed:** no commit was pushed; no Git tag was created;
no GitHub Actions release workflow run occurred; no draft GitHub Release was
uploaded; no release asset was downloaded from GitHub; no human publication or
published release artifact exists from this slice; no live CI `validate` run
on a pushed branch; no GitHub admin settings, tag/release-environment
protection, ruleset, branch protection, Dependabot, CodeQL or secret-scanning
configuration was changed or verified; no npm/registry package publication,
global installer, native binary/platform build, signed artifact/PKI/attestation/
SBOM service, sandbox or background update service exists. A live tag-triggered
workflow run and human publication remain future human-gated steps; the static
tests do not prove a live GitHub run.

## Honest limits

- Archive integrity relies on the referenced GitHub Release/source plus the
  external SHA-256 checksum and manifest verifier. It is **not** a cryptographic
  signature or attestation; a compromised maintainer account or same-user
  process with equivalent permissions is outside this boundary.
- Credential/forbidden-content scanning is a finite high-confidence heuristic
  list; it is not exhaustive DLP and does not replace human review before
  publishing a draft. Gzip decompression is bounded (`maxOutputLength`) and
  tar entry-count/file-size/total-byte limits run while parsing, with canonical
  mode/order/header checks; this is bounded fail-closed hardening for the
  documented normalized format, not a universal compression-bomb or
  malicious-format parser proof. Source archives are capped at 3999 files so
  the in-archive manifest makes at most 4000 total entries; source/content
  bytes are capped at 20,000,000 with `release-manifest.json` excluded from
  the total-byte limit consistently in build, parse and verify (while still
  bounded by `maxEntries`/`maxFileBytes`), and gzip decompression is capped at
  `MAX_DECOMPRESSED_BYTES = 25,144,576`.
- Same-environment byte identity is observed on Node `v24.22.3`/macOS arm64;
  different Node/zlib versions or platforms may change compressed bytes even
  with identical inputs. Gzip/deflate settings and the environment are recorded
  in evidence; no cross-platform byte-identity guarantee is claimed.
- Consumer smoke uses fresh temp HOME/project/temp directories and proves the
  documented public entrypoints; it does not start a host TUI or call a model,
  does not test every possible host integration and does not alter real user
  projects or global roots. Host/admin settings remain unverified.
- The release workflow's draft creation/rerun/publish-refusal logic is verified
  statically plus with local unit fixtures only; live GitHub API behavior,
  token permissions and admin prerequisites (tag/environment protection,
  rulesets, scanners) are unverified until a real human-triggered workflow run
  is observed. No published artifact, registry installer or auto-publish claim
  is made.
