# Portable release archive and consumer smoke

Status: **V2.25.0 preview release-readiness slice** (`SPEC-0184`; issue #71
first slice, coordinating #110 consumer smoke and #111 release-artifact
security), extended by `V2.28.0` `SPEC-0195`/ADR-0011 with the exact-pinned
allowlisted `commander@15.1.0` runtime dependency closure (offline zero-install
consumption preserved). This guide documents the deterministic, model-free release archive
builder/verifier, its explicit runtime allowlist and exclusions, the clean
consumer smoke, and the tag-triggered **draft** GitHub Release workflow. It is
a local preview: there is no npm package, registry publication, global
installer, binary distribution, typed-core replacement, signing/PKI/attestation
or automatic publication, and no release artifact is claimed published or
available until a human publishes a draft GitHub Release.

Model-free evidence for the commands and results below is in
[`docs/evals/release-archive.md`](../evals/release-archive.md). The human-gated
preview-release runbook/checklist (preconditions, approval gates, rollback and
unverified items) is in [`docs/guides/preview-release.md`](preview-release.md).
Security policy and residual risk are in [`SECURITY.md`](../../SECURITY.md) and
the [threat model](../security/threat-model.md).

## Package identity and distribution

This section holds the package identity and distribution detail relocated from
the [README](../../README.md#package-identity-and-distribution); the README
keeps the concise status summary and backlink.

`package.json` currently says `"name": "agent-skills"`, `"version": "1.1.0-preview.1"`,
`"private": true`, with `"bin": { "peritia": "./bin/peritia.mjs" }` and
`"engines": { "node": ">=24" }`. The name is the deliberate compatibility state
recorded in [`ADR-0001`](../decisions/ADR-0001-peritia-identity.md): renaming
published package/command surfaces is deferred until external-consumer evidence
justifies a breaking change; the version is the `V2.31.0` preview release
candidate and no tag or published release is claimed. The repository is the
only source; there is no
registry package, global installer, marketplace distribution or claimed
published release artifact. The single runtime dependency is one exact pin,
`commander@15.1.0` (MIT, zero transitive runtime dependencies, lockfile
integrity), confined to `src/cli/**` by ADR-0011 and shipped in the archive as
the allowlisted runtime closure with pinned license/provenance; there is no
consumer npm install or network requirement at runtime.

Pinned development tooling is separate: V2.12.0 added
`typescript`/`@types/node` for the bounded TypeScript core pilot (and the
later typed profile/activation core), and V2.13.0 added
`dependency-cruiser` with `@swc/core` as its TypeScript parser for the
architecture boundary gate. V2.25.0 added this deterministic Node-builtins-only
preview archive builder/verifier, clean-consumer smoke and tag-triggered
**draft** GitHub Release workflow with a human publication gate (no npm
publication, registry release, tarball distribution or automatic publish).
V2.28.0 (`SPEC-0195`) promoted `commander@15.1.0` to the sole exact runtime
dependency for the bounded read-only `capability list|show|doctor` CLI pilot;
`V2.30.0` (`SPEC-0209`) added the read-only `evidence` family (`run|audit|
status|list|show|explain|pending|context` and the evidence noun) to the same
confined typed Commander registry without adding a dependency; `V2.32.0`
(`SPEC-0223`/`ADR-0015`) adds the additive `evidence export` (explicit write)
and `evidence inspect-bundle` (read-only) verbs, the pure/effect bundle modules
and thin `scripts/evidence-bundle.mjs`, with the active frozen
`cli-contract-v2` fixture (historical `cli-contract-v1.json` preserved
byte-identical) and no new dependency; `V2.32.0` (`SPEC-0224`) also adds the
read-only deterministic assurance projection runtime script
`scripts/evidence-assurance.mjs` with composition
`scripts/lib/evidence-assurance.mjs` and pure typed module
`src/capabilities/evidence/assurance-projection.ts` (no new `peritia` CLI verb
or contract version); `V2.32.0` (`SPEC-0225`) adds the separate read-only
review-ready projection runtime script `scripts/evidence-review-ready.mjs`
with composition `scripts/lib/evidence-review-ready.mjs`, pure
`src/capabilities/evidence/review-ready.ts` and the additive detailed-facts
helper in `src/capabilities/evidence/bundle.ts` (also no new `peritia` CLI
verb/option or contract version; the external-side Python template lives under
`docs/guides/examples/` and is not shipped in the runtime archive); `npm ci --ignore-scripts
--no-audit --no-fund` installs it with the pinned dev tooling, and
`scripts/lib/release-archive.mjs` archives only its allowlisted runtime closure. The [roadmap](../roadmap.md) tracks horizon status and history.

## What the archive is

`node scripts/release-archive.mjs build` writes a deterministic `.tar.gz` and an
external SHA-256 checksum file using **Node built-ins only** for the builder
(no system `tar`, no shell, no model, no network; the builder has no runtime
dependency of its own, independent of the allowlisted Commander closure it
ships):

- **Normalized ustar tar + fixed-header gzip.** Entries are sorted
  lexicographically by relative POSIX path; only regular files are allowed;
  `uid`/`gid`/`mtime` are `0`, `uname`/`gname` are empty; modes are normalized
  to `0644` (`0755` when the source file has an execute bit); no traversal,
  absolute paths, symlinks, hardlinks, devices or FIFOs. Gzip uses fixed header
  bytes `1f8b08000000000002ff` (mtime `0`, XFL `2`, OS `255`) and level `9` via
  `zlib.deflateRawSync` plus an explicit CRC32. Rebuilding the same committed
  tree/version/options in the same Node environment produces byte-identical
  archive bytes and an identical manifest.
- **In-archive manifest** `release-manifest.json` (at archive root, sorted with
  the other entries) with `formatVersion: 1`, format
  `peritia-release-archive`, package `name`/`version`, `source` metadata
  (`tag`, `commit`, `validated`), additive `dependencies` metadata for the
  allowlisted runtime dependency (name, exact version, MIT license, lockfile
  integrity, registry/resolved/repository/engines/ADR provenance and ordered
  pinned file digests/sizes), ordered `entries` (`path`, `type`, `mode`,
  `modeOctal`, `size`, `sha256`), canonical `allowlist` metadata
  (entries + dependency file allowlist + exclusions + rationale) and archive
  gzip/normalization/limits metadata. The manifest does not list its own digest;
  verification requires exactly one manifest entry and compares every other
  archive entry to it.
- **External checksum** `<archive>.sha256` in the standard
  `<64-hex-sha256>  <filename>` single-line format.
- **Release tag and notes validation.** A release tag must be `vX.Y.Z`
  matching `package.json` `version` and an existing `CHANGELOG.md` section for
  that version. `notes` / `build --notes` extracts that section deterministically.

## Allowlist and exclusions

The allowlist is explicit and canonical in
[`scripts/lib/release-archive.mjs`](../../scripts/lib/release-archive.mjs)
(`RUNTIME_ALLOWLIST`, `RUNTIME_EXCLUSIONS`, `REQUIRED_RUNTIME_FILES`). The
archive carries only runtime files needed for the public `peritia` CLI/skills
and public metadata:

| Included path/root | Why |
| --- | --- |
| `bin/peritia.mjs` | Public CLI entry point (thin launcher routing the `capability` and `evidence` Commander families through `src/cli/**` plus static dispatch/help/version for other commands; source-built at release from an `npm ci` checkout because the Commander closure is archived). |
| `src/` | Strict TypeScript capability/profile/contract runtime (including the pure evidence bundle contract `src/capabilities/evidence/bundle.ts`, deterministic assurance projection module `src/capabilities/evidence/assurance-projection.ts`, pure review-ready projection module `src/capabilities/evidence/review-ready.ts` and bounded adapter `src/adapters/evidence/bundle-io.ts`) plus the confined `src/cli/**` Commander registry/handlers for the `capability` and mixed `evidence` families imported by CLI scripts through Node 24 type stripping. |
| `scripts/` (`RUNTIME_SCRIPT_FILES`: 23 wrapped public CLI scripts, including `scripts/evidence-context.mjs` for the read-only evidence queries, `scripts/evidence-bundle.mjs` for explicit bundle export and read-only inspection, `scripts/evidence-assurance.mjs` for the read-only deterministic assurance projection and `scripts/evidence-review-ready.mjs` for the read-only deterministic review-ready projection; `RUNTIME_LIBRARY_FILES`: the explicit 43-module transitive import closure under `scripts/lib`, including the evidence query/bundle/assurance/review-ready closure `scripts/lib/evidence-context.mjs`, `scripts/lib/evidence-bundle.mjs`, `scripts/lib/evidence-assurance.mjs`, `scripts/lib/evidence-review-ready.mjs`, `scripts/lib/evidence-store-io.mjs` and the bounded review-authority JSON parser `scripts/lib/authority-json.mjs`) | Public CLI forwards to these thin scripts; only shared pure/effect helpers reachable from their relative imports are included. Maintainer/experiment libraries outside that import closure — including `workflow-security.mjs`, `review-enforcement-e3.mjs`, `compress.mjs`, `related.mjs`, `backlog-comment.mjs`, `check-catalog.mjs` and the release-archive tooling itself — are explicitly excluded rather than admitted by a wildcard. |
| `skills/` | First-party authored skills, references, bundled skill-local scripts and templates. Tests, eval corpora and fixture trees are excluded. |
| `contracts/` | Public evidence/review contract READMEs and JSON schemas (including the versioned 1.0.0 portable bundle manifest schema `contracts/evidence/bundle.schema.json`); fixture and E3 experimental corpora are excluded. |
| `skills.index.json`, `companion-skills.json`, `package.json` | Profile/init/doctor/capability metadata and the package name/version/one pinned runtime dependency read by `peritia --version` and CLI scripts. |
| `LICENSE`, `README.md`, `SECURITY.md`, `CHANGELOG.md` | Public license, overview, security policy and release-notes source. |
| `node_modules/commander/{package.json,index.js,lib/*.js,LICENSE}` | Exact allowlisted runtime dependency closure for `commander@15.1.0` (MIT, zero transitive runtime deps): 9 files with pinned SHA-256/size, license, lockfile integrity and registry/repository provenance in the manifest. `Readme.md`, `typings/index.d.ts`, `package-support.json` and every other `node_modules`/dev dependency are excluded. |

Explicit exclusions (documented with reasons in manifest metadata and matched
by path/content rules):

| Excluded | Why |
| --- | --- |
| `.git/`, `node_modules/` (except the exact allowlisted Commander closure), `package-lock.json`, `tsconfig.json`, `.dependency-cruiser.mjs`, `.github/`, `.githooks/`, `.opencode/`, `.peritia/`, `.pdlc/`, `.lane/` | VCS/development tooling and local repository/project state are not consumer runtime; the lockfile is not shipped and its single runtime dependency integrity/provenance is recorded in the archive manifest. |
| `backlog/`, `runs/`, `evals/`, `docs/` | Working queue, local run/private store, eval answer keys/fixtures and repository docs/evidence are not needed by the consumer CLI/skills. |
| `**/*.test.*`, `**/fixtures/**`, `**/__pycache__/**`, `skills/**/evals/**`, `contracts/review/e3/**`, `scripts/lib/*` outside `RUNTIME_LIBRARY_FILES` | Tests, fixture trees (including `contracts/evidence/fixtures/bundle-schema-parity.json`), bytecode caches, experimental answer-key corpora, unreachable dev/maintainer helpers and release tooling itself are development-only. |
| `.env*`, `credentials*`, `secrets*`, `answers*`, `cases.md`, `references/evals.md`, `*.pem`, `*.key` and credential-like content heuristics | Answer-key/credential material must never ship; builds and verification fail closed on credential-like content (`PRIVATE KEY` headers, AWS/GitHub/API/Slack-style tokens, credential assignments). |

Heuristic secret scanning is a high-confidence guard, **not** a substitute for
human review, a DLP product, signing or attestation. Limits:
`maxEntries: 4000` (total tar entries including `release-manifest.json`, so the
source limit reserves one slot and is 3999 files), `maxFileBytes: 2,000,000`,
`maxTotalBytes: 20,000,000` (source/content file bytes; the in-archive
`release-manifest.json` is excluded from the total-byte limit consistently in
build, parse and verify, while still counting toward `maxEntries` and
`maxFileBytes`), and bounded gzip decompression
`maxOutputLength = MAX_DECOMPRESSED_BYTES = 20,000,000 + 4000 * 1024 + 1,048,576 = 25,144,576`
bytes. Entry count/file-size/total-byte limits are enforced as the tar stream
is parsed, and gzip decompression passes an explicit output bound before
parsing, so a crafted count/size/gzip-bomb archive fails closed before
unbounded allocation. Verification also enforces canonical file modes
(`0644`/`0755` only), strictly sorted tar entry paths, normalized metadata and
the fixed gzip header bytes.

## Commands (all model-free)

**Prerequisite for `build`/`release:check`:** run
`npm ci --ignore-scripts --no-audit --no-fund` once in the checkout so the
exact runtime `commander@15.1.0` closure and pinned dev tooling are installed.
The archive builder/verifier and smoke then run offline with Node built-ins
only; the runtime-only checkout stages the already-installed runtime closure
and never copies dev dependencies or runs npm/network in smoke.

```sh
# Validate a release tag against package.json and CHANGELOG.md
node scripts/release-archive.mjs validate-tag --tag v1.1.0-preview.1

# Build deterministic archive + external checksum + matching CHANGELOG notes
mkdir -p dist
node scripts/release-archive.mjs build \
  --tag v1.1.0-preview.1 \
  --source-commit "$(git rev-parse HEAD)" \
  --out dist/peritia-v1.1.0-preview.1.tar.gz \
  --notes dist/RELEASE-NOTES.md \
  --json

# Verify checksum, manifest, allowlist/content security, tag/version/CHANGELOG
node scripts/release-archive.mjs verify --archive dist/peritia-v1.1.0-preview.1.tar.gz --tag v1.1.0-preview.1

# Print deterministic release notes for a tag's CHANGELOG section
node scripts/release-archive.mjs notes --tag v1.1.0-preview.1

# Verify first, then safely extract into a fresh destination (never partial)
node scripts/release-archive.mjs extract \
  --archive dist/peritia-v1.1.0-preview.1.tar.gz \
  --dest /tmp/peritia-v1.1.0-preview.1

# Clean-consumer smoke: build/accept archive, safe extract, isolated HOME/project
node scripts/check-consumer-smoke.mjs
# or against an explicit verified archive:
node scripts/check-consumer-smoke.mjs --archive dist/peritia-v1.1.0-preview.1.tar.gz --json
# package script alias:
npm run release:check
```

Exit codes: `0` valid/built/extracted/smoke passed; `1`
verification/security/checksum/tamper/manifest/unsupported-format/non-canonical-
mode/order/gzip-header/tag-version/CHANGELOG mismatch or smoke failure; `2`
usage, unreadable input, gzip/tar parse error (for example junk/corrupt/truncated
archive) or output/temp-write error. When tamper-type findings coexist with a
parse failure (for example a changed byte with a stale checksum), the
verification failure exits `1`. `verify` and `extract` never execute archive
code; `extract` verifies checksum and manifest before writing and refuses an
existing destination, leaving no partial trusted output. `check-consumer-smoke`
refuses a tampered archive before extraction and cleans its temporary workspace
in `finally` (`--keep` retains it for inspection).

## Consuming the archive

1. Obtain the `.tar.gz` and its `.sha256` checksum (when a draft is published
   by a human, from the GitHub Release assets; locally from the build command).
2. Compare the checksum with `sha256sum`/`shasum -a 256` or
   `node scripts/release-archive.mjs verify --archive <path>` before use.
3. Extract with `node scripts/release-archive.mjs extract --archive <path>
   --dest <fresh-dir>` (or after verifying manually, your own archive tool; the
   archive contains only normalized regular files).
4. Run the public CLI from the extracted or copied tree with Node 24+:
   `node <dir>/bin/peritia.mjs --version`, `--help`, `capability list|show|doctor`,
   `init`, `doctor`, `activation plan|apply --plan-digest <digest> --yes|rollback`.
5. Skills can be consumed by copying a standalone skill directory (for example
   `skills/review-code`) into a host skill root, or by symlinking the extracted
   skill directory into a project-local native root. The archive is
   self-contained without a full `node_modules` tree, `.git`, `backlog` or dev
   tooling: it contains only the exact allowlisted `node_modules/commander`
   runtime closure (`package.json`, `index.js`, `lib/*.js`, `LICENSE`).

`scripts/check-consumer-smoke.mjs` proves these flows model-free:

- extracts the archive into a fresh temp directory after checksum/manifest
  verification and asserts the exact allowlisted Commander closure (no
  `Readme.md`/typings/dev dependencies or other `node_modules`);
- runs `peritia --version`/`--help`, read-only `capability list`/`show`/`doctor`,
  and a temp project `init` -> `doctor` -> `activation plan` ->
  `apply --plan-digest <digest> --yes --created-at ...` -> `rollback` with
  actual exit/stdout/JSON/state-file assertions;
- repeats the same smoke from a fresh **runtime-only checkout copy** (no
  `.git`/`backlog`/`evals`/dev tooling) that stages exactly the installed
  runtime dependency closure from the already-`npm ci`'d checkout; no dev
  dependencies are copied;
- uses isolated `HOME`/`XDG_*`/`TMPDIR`/project directories and a minimal
  isolated `PATH` containing only failing `npm`/`npx` stubs, so smoke proves no
  global tools/npm are invoked (the stubs log and fail closed if called); it
  snapshots the isolated HOME before/after and asserts it is unchanged (no
  global/personal root mutation, no real user project touched); temp workspaces
  are removed in `finally`. This is offline execution of network-free commands,
  not an OS-level network namespace/sandbox claim;
- copies a standalone skill and runs `skill lint` / `capability show`, consumes
  the extracted archive via copy and via symlink, and consumes a skill via a
  project-local host-root symlink;
- builds/extracts two temporary versions (current and a temp `1.0.1` copy),
  switches the active extracted version to the newer one, checks preserved
  project profile/sentinel/state, rolls back to the previous version, and runs
  `activation rollback`;
- crafts an archive with an unsupported `formatVersion: 999`, confirms
  verification reports `unsupported-format-version`, and confirms safe
  extraction refuses without creating output;
- uses isolated `HOME`/`XDG_*`/`TMPDIR`/project directories, snapshots the
  isolated HOME before/after and asserts it is unchanged (no global/personal
  root mutation, no real user project touched). Temp workspaces are removed in
  `finally`.

## Upgrade, rollback and uninstall

There is no global installer or background update service. An "upgrade" is a
new verified extracted/copied archive directory (or a refreshed checkout); a
"rollback" is switching back to the previous extracted/copied directory and/or
running `peritia activation rollback` for project-local activation links. The
consumer smoke exercises two temp extracted versions (`1.1.0-preview.1` and
`1.1.1-preview.1`) switching and rolling back while project files/profile/state
stay preserved.
Uninstall by removing the directory you extracted or copied and any
project-local links you created (`peritia activation rollback` removes managed
links; manual symlinks/copies are removed only after inspecting their targets).
Unsupported archive format versions (anything other than `formatVersion: 1`)
are refused before extraction; there is no migration or auto-upgrade.

## Supported runtime and platforms

- Node 24+ (uses ESM, `node:zlib`, `node:crypto`, `node:fs`; verified locally on
  macOS arm64 Node `v24.22.3`, CI pinned to `ubuntu-24.04`/Node 24). The
  extracted archive ships the allowlisted `commander@15.1.0` MIT closure
  (engines Node `>=22.12.0`) at `node_modules/commander`; no other runtime
  dependency exists.
- POSIX-like local filesystems (macOS/Linux); no Windows-specific path,
  ACL/xattr, NFS/cross-user/distributed lock or network filesystem guarantee is
  claimed. No platform binaries, native adapters, npm/registry package or
  global installer exist.
- `activation apply`/`rollback` retain their documented POSIX local
  cooperative lock and same-user TOCTOU residual limits; archive verification
  is not a sandbox and does not execute archive code.

## Tag-triggered draft GitHub Release workflow

[`.github/workflows/release.yml`](../../.github/workflows/release.yml) runs on
pushed `v*` tags only, with top-level `permissions: contents: read` and
job-scoped `permissions: contents: write` only for the single `release` job.
It pins `actions/checkout` and `actions/setup-node` to verified immutable
40-hex commit SHAs with readable version comments, sets Node 24,
`fetch-depth: 0`, `persist-credentials: false`, job timeout and concurrency,
and uses no repository secrets, PR/fork triggers or untrusted expression
interpolation in run scripts. Steps:

1. `npm ci --ignore-scripts --no-audit --no-fund` installs the pinned
   `node_modules/commander@15.1.0` runtime dependency closure on the clean
   runner once, before tag validation and archive build;
2. `validate-tag` verifies the tag matches `package.json` version and
   `CHANGELOG.md`;
3. build writes the deterministic archive, external checksum and release notes
   on the tagged commit;
4. `release-archive.test.mjs`, `consumer-smoke.test.mjs`,
   `release-archive.mjs verify` and `check-consumer-smoke.mjs --archive ...`
   run artifact-security/allowlist/tamper and clean-consumer checks before any
   upload;
5. `gh` with the job's `GITHUB_TOKEN` (`GH_TOKEN: ${{ github.token }}`) creates
   or updates only a **draft** GitHub Release and uploads the archive,
   checksum and notes (`--clobber` for reruns). It refuses to modify an
   already-published release, never auto-publishes, never creates/pushes tags
   and never bumps versions. A human reviews the draft and publishes it in the
   GitHub UI.

**Observed vs unobserved.** Local model-free archive/smoke/static workflow
tests are observed in [`docs/evals/release-archive.md`](../evals/release-archive.md).
The live workflow run, tag creation, draft upload and GitHub publication were
**not** executed in this slice (no push/tag/publish), so they are not claimed
observed. Human admin prerequisites — tag protection/ruleset, release
environment protection, branch protection, least-privilege token policy,
Dependabot/CodeQL/secret scanning — are proposed follow-ups and are **not**
auto-configured or verified here. There is no signing, PKI, attestation, SBOM
service or automated publication; trust in a downloaded archive rests on the
human-published GitHub Release plus checksum comparison and this verifier.

## Troubleshooting

- `checksum-mismatch` / `checksum-missing` / `checksum-malformed`: re-fetch the
  archive and `.sha256`; do not extract. `verify` requires the checksum file.
- `manifest-invalid`, `unsupported-format-version`, `missing-entry`,
  `extra-entry`, `entry-digest-mismatch`, `entry-mode-mismatch`,
  `non-canonical-mode`, `archive-entry-order`, `gzip-header-mismatch`,
  `decompressed-size-exceeded`, `entry-count-exceeded`, `size-limit-exceeded`,
  `total-size-exceeded`, `missing-required-runtime-file`,
  `manifest-dependency-metadata-mismatch`, `dependency-metadata-mismatch`,
  `dependency-file-integrity-mismatch`, `unexpected-dependency-file`: the
  archive is tampered, incomplete, non-normalized, has dependency
  license/version/provenance or file digest drift, or is from an unsupported
  format; rebuild from the exact pinned `commander@15.1.0` `npm ci` checkout.
  Gzip/tar parse failures on junk/corrupt/truncated input exit `2`.
- `unsafe-path`, `unsafe-entry-type`, `archive-metadata-unnormalized`,
  `forbidden-path`, `forbidden-content`, `not-allowlisted-path`: refuse the
  archive; it contains a path/entry/content outside the runtime allowlist or
  credential-like material.
- `tag-version-mismatch`, `changelog-missing`: make the release tag `vX.Y.Z`
  match `package.json` version and add the matching `CHANGELOG.md` section.
- `extraction-destination-exists`: extract to a fresh directory; the verifier
  never overwrites an existing destination or leaves partial files.
- Smoke fails under a restricted environment: ensure Node 24+, a writable temp
  directory and no dependence on global/personal skill roots; the smoke uses
  isolated `HOME`/`XDG_*` and removes its temp workspace.

## Honest limits

- No npm package, registry release, global installer, native binary or
  marketplace distribution; no typed-core replacement or architecture redesign
  (#113/#115/#70 remain out of scope). Only the confined read-only
  `capability list|show|doctor` and mixed `evidence` family (read-only
  `run|audit|status|list|show|explain|pending|context|inspect-bundle` plus the
  explicit-write `export` verb) use the typed Commander registry under
  `src/cli/**`; the remaining CLI families
  (`eval`, `skill`, `review`, `spec`, `implementation`, `bootstrap`,
  `activation`, top-level `init`/`doctor`) stay on static dispatch. Evidence
  and capability-pilot retirement criteria are recorded in
  [`docs/cli.md`](../cli.md) and
  [`docs/evals/cli-evidence-migration.md`](../evals/cli-evidence-migration.md).
- No cryptographic signing, PKI, attestation, provenance service or SBOM; the
  checksum/manifest detect accidental corruption/tampering relative to the
  trusted source, not a compromised GitHub account or same-user process. The
  pinned Commander license/integrity/registry metadata is review evidence, not
  a scanner clean bill of health.
- Offline smoke means network-free model-free commands with no npm/global tools
  on an isolated PATH; it does not create an OS network namespace/sandbox and
  does not test every host integration or Linux/Windows locally.
- Heuristic credential/content scans are high-confidence but not exhaustive;
  human review remains required before publication.
- Admin settings (tag/release environment protection, rulesets, scanners) are
  unverified human prerequisites; live workflow execution/publication is not
  observed in this slice.
- `activation apply`/`rollback` remain project-local; no global mutation,
  background service, auto-update or automatic install.
