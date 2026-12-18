# Quality-attribute baselines (SPEC-0185)

Model-free measured baselines for the frozen V2.25.0 subject, collected with the
common protocol in [`docs/analysis/quality/quality-attribute-baselines.md`](../analysis/quality/quality-attribute-baselines.md)
and machine-readable in [`quality-baselines.json`](quality-baselines.json). The
deterministic validation test is
[`scripts/lib/quality-baselines.test.mjs`](../../scripts/lib/quality-baselines.test.mjs).
No new runner/framework/dashboard/global metric/store, dependency/lockfile,
package script, CI job/workflow, policy change, tag, push, paid/model/network
draw or real user-project mutation was used.

## Non-readiness statement

This baseline is not production readiness and is not a production certification; it provides no production certification, no denial-of-service guarantee, no behavioral superiority claim and no universal performance claim. It is a single-host, small-sample, model-free baseline with advisory-only budgets that are not CI-enforced and require human approval before any future use.

This is explicitly **not production readiness**, **no production certification**,
**no denial-of-service guarantee**, **no behavioral superiority**, and a
**single-host** small-sample baseline. Advisory budgets are **not CI-enforced**,
require human approval and are never enforced by tests or CI.

## Frozen subject and environment

- Subject commit: `846ddb3a305ad586c1491034f1df650654c0201e`
- Subject tree: `30d209fe82187a8699e8ffe10e8a3cfdea7744ce`
- Package: `agent-skills@1.0.0`
- Frozen archive: `peritia-v1.0.0.tar.gz` — 555460 bytes, SHA-256 `cfb58e26936dfc8c8f257baf73c51a0b2851aaae424aee615d14efdd84850518`, formatVersion 1, manifest entries 217, tar entries 218, source commit `846ddb3a305ad586c1491034f1df650654c0201e`, tag `v1.0.0`
- Generated: 2026-12-18; schemaVersion 1.0.0; spec SPEC-0185

### Tool versions (observed)

| Tool | Version |
| --- | --- |
| Node.js | v24.22.3 |
| npm | 11.19.1 |
| npx | 11.19.1 |
| TypeScript | 7.0.2 |
| dependency-cruiser | 18.9.1 |
| Python | not used |

### Platform and hardware (observed)

- Platform: `darwin`, OS `macOS 27.2.1 (BuildVersion 26B131)`, kernel `Darwin 27.2.0`, arch `arm64`
- CPU: Apple M4 Max; logical CPUs 14; physical CPUs 14; memory 38654705664 bytes
- Host: Ricardos-MacBook-Pro.local

## Protocol summary (frozen rules)

- Quantile rule: **linear-interpolation-R7** — Linear interpolation (R-7 / numpy default): sort samples ascending, index=(n-1)*p, interpolate between floor/ceil neighbors; p50 uses p=0.5 and p95 uses p=0.95; min/max/mean are standard; samples and summaries rounded to 3 decimal places; test tolerance 0.001.
- Tolerance: 0.001; rounding: Raw numeric samples and summaries rounded to 3 decimal places (milliseconds fractional, bytes integer); count exact.
- Warm definition: For CLI scenarios: a fresh Node child process per sample reusing one prepared project fixture and one isolated HOME/XDG/TMPDIR after one untimed warm-up invocation; OS page cache warm; no persistent server or process reuse.
- Cold definition: For CLI scenarios: a fresh Node child process per sample on a freshly copied project fixture and fresh isolated HOME/XDG/TMPDIR (fixture setup excluded from timing); for archive/feedback scenarios, fresh output/extraction/node_modules destinations or fresh processes; OS page cache is not flushed or dropped.
- Timing method: performance.now() monotonic wall-clock in a model-free Node 24 measurement harness around spawnSync (direct argv, no shell) for each child command; durations include process startup and CLI/script wrapper overhead; no in-process microbenchmark or hardware-performance claim.
- Environment shape: CLI/activation/archive commands use per-sample isolated HOME/XDG_CONFIG_HOME/XDG_DATA_HOME/XDG_CACHE_HOME/TMPDIR/TMP/TEMP under the portable temp root, NO_COLOR=1, Node 24 bin first in PATH, and cleared OPENCODE*/AI_AGENT/GITHUB_TOKEN/GH_TOKEN/NODE_OPTIONS/NODE_PATH; smoke runner creates its own isolated HOME; check-evidence inherits HOME only for the read-only local eval store and npm ci inherits HOME only for the read-only offline npm cache as recorded per scenario; no real user project or global root mutation.
- Correctness oracle policy: Each scenario declares an independent oracle asserting exit code/status/JSON fields/symlink or file state/counts/digests/diagnostics; correctness.passed true means the oracle was satisfied (including expected refusals/failures), not that the command succeeded.
- Outlier policy: All raw numeric samples are retained in sample order including noise/outliers; failures are never silently dropped (the harness aborts on oracle mismatch); no trimming or filtering.
- Advisory budget policy: Budgets are advisory-only proposals with owner, scope, rationale, measurement prerequisite, approvalStatus pending-human or not-approved and notEnforced true; never wired into CI/config/package/scripts/policy; human owner approval required before any future numeric target; tests validate evidence consistency, never timing thresholds.
- Fixture cleanup: All synthetic fixtures and per-repetition isolated HOME/TMPDIR/project copies live under os.tmpdir()/peritia-quality-baselines-XXXXXX; per-repetition dirs are removed after each sample and the workspace is removed in finally; no global/personal/user project writes.

## Fixture digests and cleanup

| Fixture | Digest | Files | Bytes | Creation | Cleanup |
| --- | --- | ---: | ---: | --- | --- |
| `small-project` | `sha256:549bad74d5786e04631363a902d7c47e3c94e4528c3a763cafd2d63e2f62954e` | 1 | 102 | write .peritia/profile.json (version 1, name small, extends core, hosts opencode) | removed with temp workspace in finally |
| `medium-project` | `sha256:011733201ba1c07c0f7938b75b29cf73fcdbc0db944a6a5cbb72713c08675b5c` | 201 | 5370 | write .peritia/profile.json (version 1, name medium, extends core, hosts opencode/copilot/claude, enabled 10 indexed skills) and 200 src/pkg-*/module-*.txt files | removed with temp workspace in finally |
| `malformed-profile` | `sha256:bac43d1fe049860e3a63ca2e10a7ebbc7e3a0a72e783580895cfe15d2655e56f` | 1 | 30 | write .peritia/profile.json with truncated JSON text | removed with temp workspace in finally |
| `large-profile-json` | `sha256:4a63f0fe152531929473a4a1ba124d758a2de251b517dbdca1576a1cdbb78180` | 1 | 2097233 | write .peritia/profile.json with a 2 MiB unknown padding string | removed with temp workspace in finally |
| `permission-profile` | `sha256:549bad74d5786e04631363a902d7c47e3c94e4528c3a763cafd2d63e2f62954e` | 1 | 102 | copy valid small profile then chmod 000 on .peritia/profile.json before measurement; restored before cleanup | removed with temp workspace in finally |
| `missing-profile` | `sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | 0 | 0 | mkdir project directory only | removed with temp workspace in finally |
| `large-skill-tree` | `sha256:000dc9d7a0a12631911d417ad285ca7bb708d4133122833aaa2543b4abec86f5` | 300 | 1834600 | cpSync skills/review-code to review-code-001..review-code-100 | removed with temp workspace in finally |
| `isolated-home-temp-root` | `not-a-fixture-tree (ephemeral per-repetition directories, removed after each sample)` | 0 | 0 | mkdtempSync(os.tmpdir()/peritia-quality-baselines-XXXXXX) and per-repetition home/tmp dirs | per-repetition temp dirs removed after measurement; workspace removed in finally |
| `frozen-implementation-receipts` | `sha256:4ab525da0e7e2ecbd6f72409a31c2a3d0da5787f723d6e337332abc0f69eba09` | 1 | 546648 | existing repository fixture; copied cases written to temp files for CLI checks | temp copies removed with temp workspace; repository fixture unchanged |
| `frozen-spec-contracts` | `sha256:b1eefafc980f5b0497b8651e363e3f4e1827590830f034e0d5a6580cea5fafe2` | 1 | 7198 | existing repository fixture; copied cases written to temp files for CLI checks | temp copies removed with temp workspace; repository fixture unchanged |
| `frozen-implementation-contracts` | `sha256:834a534559e2415757944f4f4a8b20d09601cc5a403619f49db10950a41517c9` | 1 | 38670 | existing repository fixture; copied cases written to temp files for CLI checks | temp copies removed with temp workspace; repository fixture unchanged |

## Scenario counts and measured-vs-unmeasured map

Scenario counts: total=65 measured=60 unmeasured=4 unsupported=1

- Measured (60): `activation-apply-latency`, `activation-concurrent-apply-lock-busy`, `activation-concurrent-rollback-lock-busy`, `activation-doctor-latency`, `activation-plan-latency`, `activation-recovery-required`, `activation-recovery-verified`, `activation-repeat-noop`, `activation-rollback-latency`, `activation-state-bytes`, `archive-build-duration`, `archive-build-size`, `archive-extract-duration`, `archive-smoke-duration`, `archive-verify-duration`, `cli-cold-activation-plan-archive-medium`, `cli-cold-activation-plan-archive-small`, `cli-cold-activation-plan-checkout-medium`, `cli-cold-activation-plan-checkout-small`, `cli-cold-capability-list-archive-medium`, `cli-cold-capability-list-archive-small`, `cli-cold-capability-list-checkout-medium`, `cli-cold-capability-list-checkout-small`, `cli-cold-doctor-archive-medium`, `cli-cold-doctor-archive-small`, `cli-cold-doctor-checkout-medium`, `cli-cold-doctor-checkout-small`, `cli-cold-help-archive-medium`, `cli-cold-help-archive-small`, `cli-cold-help-checkout-medium`, `cli-cold-help-checkout-small`, `cli-cold-version-archive-medium`, `cli-cold-version-archive-small`, `cli-cold-version-checkout-medium`, `cli-cold-version-checkout-small`, `cli-warm-activation-plan-archive-medium`, `cli-warm-activation-plan-checkout-medium`, `cli-warm-doctor-archive-small`, `cli-warm-doctor-checkout-small`, `compatibility-archive-version-refusal`, `compatibility-implementation-contract-fixtures`, `compatibility-legacy-profile-receipt`, `compatibility-node24-macos`, `compatibility-receipt-fixtures`, `compatibility-spec-contract-fixtures`, `compatibility-wrapper-parity`, `dev-archive-size`, `dev-boundaries`, `dev-check-catalog`, `dev-lib-tests`, `dev-lint`, `dev-npm-ci-cold`, `dev-typecheck`, `reliability-activation-flow`, `reliability-exact-exits`, `resource-large-path-tree`, `resource-large-profile-json`, `resource-malformed-profile`, `resource-permission-profile`, `verification-collector-check-evidence`
- Unmeasured (4): `cli-memory-peak`, `compatibility-platform-linux`, `resource-subprocess-timeout-output-cap`, `verification-collector-revalidation`
- Unsupported (1): `compatibility-platform-windows`

## Results summary table

| Scenario | Area | Status | Temp | Reps | p50 | p95 | Min | Max | Mean | Units | Oracle |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |
| `archive-build-size` | archive-package | measured | cold | 5 | 555460 | 555460 | 555460 | 555460 | 555460 | bytes | pass |
| `archive-build-duration` | archive-package | measured | cold | 5 | 149.123 | 161.359 | 133.657 | 163.271 | 149.445 | ms | pass |
| `archive-extract-duration` | archive-package | measured | cold | 5 | 86.659 | 97.277 | 84.294 | 97.443 | 90.077 | ms | pass |
| `archive-verify-duration` | archive-package | measured | cold | 5 | 46.038 | 55.29 | 43.861 | 57.208 | 47.725 | ms | pass |
| `archive-smoke-duration` | archive-package | measured | cold | 5 | 6295.076 | 6418.94 | 5982.345 | 6428.411 | 6275.796 | ms | pass |
| `cli-cold-version-checkout-small` | cli-startup | measured | cold | 7 | 27.237 | 39.44 | 25.132 | 40.473 | 30.555 | ms | pass |
| `cli-cold-version-checkout-medium` | cli-startup | measured | cold | 7 | 26.352 | 28.088 | 25.569 | 28.29 | 26.666 | ms | pass |
| `cli-cold-version-archive-small` | cli-startup | measured | cold | 7 | 26.254 | 34.156 | 25.016 | 37.364 | 27.729 | ms | pass |
| `cli-cold-version-archive-medium` | cli-startup | measured | cold | 7 | 25.501 | 27.337 | 25.162 | 27.837 | 25.83 | ms | pass |
| `cli-cold-help-checkout-small` | cli-startup | measured | cold | 7 | 25.617 | 41.311 | 25.341 | 47.846 | 28.842 | ms | pass |
| `cli-cold-help-checkout-medium` | cli-startup | measured | cold | 7 | 25.643 | 26.755 | 24.631 | 26.963 | 25.698 | ms | pass |
| `cli-cold-help-archive-small` | cli-startup | measured | cold | 7 | 28.182 | 38.85 | 26.665 | 43.046 | 29.982 | ms | pass |
| `cli-cold-help-archive-medium` | cli-startup | measured | cold | 7 | 25.279 | 26.236 | 24.819 | 26.278 | 25.48 | ms | pass |
| `cli-cold-capability-list-checkout-small` | cli-startup | measured | cold | 7 | 137.621 | 141.843 | 134.211 | 142.42 | 138.119 | ms | pass |
| `cli-cold-capability-list-checkout-medium` | cli-startup | measured | cold | 7 | 128.834 | 142.686 | 116.962 | 145.098 | 129.995 | ms | pass |
| `cli-cold-capability-list-archive-small` | cli-startup | measured | cold | 7 | 135.758 | 140.089 | 121.348 | 140.397 | 135.212 | ms | pass |
| `cli-cold-capability-list-archive-medium` | cli-startup | measured | cold | 7 | 130.745 | 135.438 | 121.087 | 135.747 | 129.416 | ms | pass |
| `cli-cold-doctor-checkout-small` | cli-startup | measured | cold | 7 | 146.017 | 149.114 | 131.911 | 149.442 | 143.772 | ms | pass |
| `cli-cold-doctor-checkout-medium` | cli-startup | measured | cold | 7 | 144.856 | 146.805 | 125.117 | 146.893 | 140.214 | ms | pass |
| `cli-cold-doctor-archive-small` | cli-startup | measured | cold | 7 | 137.975 | 143.968 | 127.988 | 144.217 | 136.909 | ms | pass |
| `cli-cold-doctor-archive-medium` | cli-startup | measured | cold | 7 | 145.829 | 152.68 | 140.878 | 153.225 | 146.851 | ms | pass |
| `cli-cold-activation-plan-checkout-small` | cli-startup | measured | cold | 7 | 140.252 | 142.12 | 135.86 | 142.407 | 139.437 | ms | pass |
| `cli-cold-activation-plan-checkout-medium` | cli-startup | measured | cold | 7 | 144.768 | 150.84 | 136.102 | 151.771 | 144.601 | ms | pass |
| `cli-cold-activation-plan-archive-small` | cli-startup | measured | cold | 7 | 141.406 | 148.672 | 124.078 | 149.614 | 138.636 | ms | pass |
| `cli-cold-activation-plan-archive-medium` | cli-startup | measured | cold | 7 | 139.569 | 145.336 | 125.035 | 145.449 | 137.784 | ms | pass |
| `cli-warm-doctor-checkout-small` | cli-startup | measured | warm | 5 | 127.334 | 128.683 | 115.301 | 128.803 | 123.02 | ms | pass |
| `cli-warm-doctor-archive-small` | cli-startup | measured | warm | 5 | 122.117 | 132.97 | 120.854 | 133.658 | 125.614 | ms | pass |
| `cli-warm-activation-plan-checkout-medium` | cli-startup | measured | warm | 5 | 119.031 | 123.596 | 117.173 | 123.852 | 120.185 | ms | pass |
| `cli-warm-activation-plan-archive-medium` | cli-startup | measured | warm | 5 | 115.21 | 121.903 | 112.424 | 122.907 | 116.553 | ms | pass |
| `activation-plan-latency` | activation | measured | cold | 7 | 132.545 | 140.92 | 123.099 | 141.014 | 133.121 | ms | pass |
| `activation-apply-latency` | activation | measured | cold | 7 | 195.321 | 201.227 | 188.967 | 202.349 | 195.742 | ms | pass |
| `activation-rollback-latency` | activation | measured | cold | 7 | 185.98 | 200.805 | 175.867 | 206.419 | 187.402 | ms | pass |
| `activation-doctor-latency` | activation | measured | cold | 7 | 160.407 | 165.702 | 155.158 | 165.968 | 160.976 | ms | pass |
| `activation-state-bytes` | activation | measured | cold | 5 | 8100 | 8100 | 8100 | 8100 | 8100 | bytes | pass |
| `activation-repeat-noop` | activation | measured | cold | 5 | 144.516 | 169.628 | 133.522 | 170.735 | 150.674 | ms | pass |
| `activation-recovery-required` | activation | measured | cold | 5 | 166.324 | 168.398 | 159.253 | 168.868 | 164.221 | ms | pass |
| `activation-recovery-verified` | activation | measured | cold | 5 | 156.825 | 167.157 | 154.816 | 169.082 | 159.358 | ms | pass |
| `activation-concurrent-apply-lock-busy` | activation | measured | cold | 5 | 106.164 | 140.984 | 103.867 | 149.327 | 114.391 | ms | pass |
| `activation-concurrent-rollback-lock-busy` | activation | measured | cold | 5 | 105.897 | 142.397 | 103.922 | 151.295 | 114.706 | ms | pass |
| `compatibility-node24-macos` | compatibility | measured | warm | 5 | 12.354 | 32.627 | 12.043 | 37.535 | 17.423 | ms | pass |
| `compatibility-wrapper-parity` | compatibility | measured | cold | 5 | 153.979 | 154.795 | 134.496 | 154.84 | 150.189 | ms | pass |
| `compatibility-receipt-fixtures` | compatibility | measured | cold | 5 | 191.688 | 242.384 | 190.972 | 254.956 | 204.181 | ms | pass |
| `compatibility-spec-contract-fixtures` | compatibility | measured | cold | 5 | 91.112 | 126.454 | 90.231 | 135.12 | 99.708 | ms | pass |
| `compatibility-implementation-contract-fixtures` | compatibility | measured | cold | 5 | 93.116 | 127.979 | 88.769 | 136.468 | 100.252 | ms | pass |
| `compatibility-legacy-profile-receipt` | compatibility | measured | cold | 5 | 184.681 | 187.416 | 181.118 | 187.759 | 184.456 | ms | pass |
| `compatibility-archive-version-refusal` | compatibility | measured | cold | 5 | 44.234 | 70.571 | 42.944 | 77.144 | 50.544 | ms | pass |
| `resource-malformed-profile` | resources | measured | cold | 5 | 144.983 | 165.872 | 120.399 | 170.349 | 145.694 | ms | pass |
| `resource-large-profile-json` | resources | measured | cold | 5 | 151.122 | 155.237 | 147.563 | 155.7 | 151.214 | ms | pass |
| `resource-permission-profile` | resources | measured | cold | 5 | 146.879 | 152.475 | 137.249 | 152.931 | 146.861 | ms | pass |
| `resource-large-path-tree` | resources | measured | warm | 5 | 95.251 | 153.5 | 91.84 | 167.895 | 108.95 | ms | pass |
| `dev-check-catalog` | developer-feedback | measured | warm | 5 | 28.721 | 40.318 | 27.195 | 43.189 | 31.259 | ms | pass |
| `dev-lint` | developer-feedback | measured | warm | 5 | 160.89 | 415.371 | 154.486 | 477.135 | 223.145 | ms | pass |
| `dev-typecheck` | developer-feedback | measured | warm | 5 | 250.311 | 362.571 | 240.58 | 388.95 | 276.097 | ms | pass |
| `dev-boundaries` | developer-feedback | measured | warm | 5 | 484.058 | 601.128 | 474.733 | 630.375 | 511.389 | ms | pass |
| `dev-lib-tests` | developer-feedback | measured | warm | 3 | 51152.23 | 51207.925 | 51138.772 | 51214.113 | 51168.372 | ms | pass |
| `dev-archive-size` | developer-feedback | measured | cold | 3 | 555460 | 555460 | 555460 | 555460 | 555460 | bytes | pass |
| `dev-npm-ci-cold` | developer-feedback | measured | cold | 5 | 628.163 | 731.364 | 494.851 | 753.169 | 610.168 | ms | pass |
| `verification-collector-check-evidence` | verification-collector | measured | warm | 5 | 69.479 | 383.04 | 64.188 | 461.121 | 146.181 | ms | pass |
| `reliability-activation-flow` | reliability | measured | cold | 5 | 828.588 | 879.615 | 762.118 | 892.198 | 815.756 | ms | pass |
| `reliability-exact-exits` | reliability | measured | cold | 5 | 704.807 | 752.593 | 697.621 | 763.668 | 715.327 | ms | pass |
| `cli-memory-peak` | cli-startup | unmeasured | not-applicable | 0 | — | — | — | — | — | — | n/a |
| `verification-collector-revalidation` | verification-collector | unmeasured | not-applicable | 0 | — | — | — | — | — | — | n/a |
| `compatibility-platform-linux` | compatibility | unmeasured | not-applicable | 0 | — | — | — | — | — | — | n/a |
| `compatibility-platform-windows` | compatibility | unsupported | not-applicable | 0 | — | — | — | — | — | — | n/a |
| `resource-subprocess-timeout-output-cap` | resources | unmeasured | not-applicable | 0 | — | — | — | — | — | — | n/a |

## Measured scenario details: exact commands, raw samples, summaries and correctness

### `archive-build-size` — Release archive size and deterministic rebuild bytes

- Area: `archive-package`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `bytes`
- Commands / env:
  - `node scripts/release-archive.mjs build --tag v1.0.0 --source-commit 846ddb3a305ad586c1491034f1df650654c0201e --out <temp>/archive/build-<i>/peritia-v1.0.0.tar.gz --notes <temp>/archive/build-<i>/notes.md --json` (cwd `<checkout-root>`; env isolated temp HOME/TMPDIR; Node 24 bin first in PATH; direct argv no shell)
- Correctness oracle: Every build exits 0 with ok true, formatVersion 1, agent-skills@1.0.0, manifest.entries 217 (218 tar entries with release-manifest.json), source commit/tag validated, checksum matches SHA-256, and all five rebuilds produce byte-identical size and SHA-256.
- Correctness observed: 5/5 exit 0; size 555460 bytes; sha256 cfb58e26936dfc8c8f257baf73c51a0b2851aaae424aee615d14efdd84850518; manifest entries 217; rebuild identical
- Raw samples: `[555460,555460,555460,555460,555460]`
- Summary: p50=555460, p95=555460, min=555460, max=555460, mean=555460, count=5
- Facts: `{"archiveSha256":"cfb58e26936dfc8c8f257baf73c51a0b2851aaae424aee615d14efdd84850518","archiveBytes":555460,"manifestEntries":217,"tarEntries":218,"sourceCommit":"846ddb3a305ad586c1491034f1df650654c0201e","tag":"v1.0.0","package":"agent-skills@1.0.0","tarDecompressedBytes":2207744}`
- Notes: Explicit frozen subject archive built with --tag v1.0.0 --source-commit 846ddb3...; 217 manifest entries plus release-manifest.json = 218 tar entries; same-host rebuilds byte-identical, cross-platform byte identity not claimed.
- Advisory budgets: `advisory-budget-archive-release`

### `archive-build-duration` — Release archive deterministic build duration

- Area: `archive-package`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node scripts/release-archive.mjs build --tag v1.0.0 --source-commit 846ddb3a305ad586c1491034f1df650654c0201e --out <temp>/archive/build-<i>/peritia-v1.0.0.tar.gz --notes <temp>/archive/build-<i>/notes.md --json` (cwd `<checkout-root>`; env isolated temp HOME/TMPDIR; Node 24 bin first in PATH; direct argv no shell)
- Correctness oracle: Same build oracle as archive-build-size: exit 0, deterministic manifest/checksum and valid notes for v1.0.0.
- Correctness observed: 5/5 exit 0; deterministic sha256 match; notes start with 1.0.0 CHANGELOG section
- Raw samples: `[163.271,133.657,147.464,153.709,149.123]`
- Summary: p50=149.123, p95=161.359, min=133.657, max=163.271, mean=149.445, count=5
- Facts: `{"entries":217,"sha256":"cfb58e26936dfc8c8f257baf73c51a0b2851aaae424aee615d14efdd84850518"}`
- Notes: Single-host local sample; archive compressed bytes can vary by Node/zlib/platform; smoke uses its own untagged archive; no benchmark universality or gzip byte-identity claim; timings are descriptive, not thresholds.
- Advisory budgets: `advisory-budget-archive-release`

### `archive-extract-duration` — Verified release archive extraction duration

- Area: `archive-package`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node scripts/release-archive.mjs extract --archive <temp>/archive/build-0/peritia-v1.0.0.tar.gz --dest <temp>/archive/extract-<i> --json` (cwd `<checkout-root>`; env isolated temp HOME/TMPDIR; direct argv no shell)
- Correctness oracle: Each extraction exits 0 with ok true, entries 217, extracted package agent-skills@1.0.0, bin/peritia.mjs present, 218 extracted files including release-manifest.json; each destination fresh and removed after measurement.
- Correctness observed: 5/5 exit 0; entries 217; 218 files per extraction; fresh destination each sample
- Raw samples: `[97.443,86.659,96.614,84.294,85.374]`
- Summary: p50=86.659, p95=97.277, min=84.294, max=97.443, mean=90.077, count=5
- Facts: `{"entries":217,"extractedFiles":218,"extractedRoot":"<temp>/archive/extracted"}`
- Notes: Single-host local sample; archive compressed bytes can vary by Node/zlib/platform; smoke uses its own untagged archive; no benchmark universality or gzip byte-identity claim; timings are descriptive, not thresholds.
- Advisory budgets: `advisory-budget-archive-release`

### `archive-verify-duration` — Release archive verification duration (checksum + manifest + content)

- Area: `archive-package`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node scripts/release-archive.mjs verify --archive <temp>/archive/build-0/peritia-v1.0.0.tar.gz --checksum <temp>/archive/build-0/peritia-v1.0.0.tar.gz.sha256 --json` (cwd `<checkout-root>`; env isolated temp HOME/TMPDIR; direct argv no shell)
- Correctness oracle: Each verify exits 0 with ok true, formatVersion 1, agent-skills@1.0.0, source commit 846ddb3 validated, zero findings; read-only.
- Correctness observed: 5/5 exit 0; zero findings; source commit/tag validated
- Raw samples: `[57.208,47.618,43.861,46.038,43.9]`
- Summary: p50=46.038, p95=55.29, min=43.861, max=57.208, mean=47.725, count=5
- Facts: `{"entryCount":217,"formatVersion":1,"sha256":"cfb58e26936dfc8c8f257baf73c51a0b2851aaae424aee615d14efdd84850518"}`
- Notes: Single-host local sample; archive compressed bytes can vary by Node/zlib/platform; smoke uses its own untagged archive; no benchmark universality or gzip byte-identity claim; timings are descriptive, not thresholds.
- Advisory budgets: `advisory-budget-archive-release`

### `archive-smoke-duration` — Clean-consumer smoke duration (archive + fresh runtime-only checkout, upgrade/rollback, format refusal)

- Area: `archive-package`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node scripts/check-consumer-smoke.mjs --json` (cwd `<checkout-root>`; env inherited process env shape; runner creates its own isolated HOME/project/temp and cleans workspace)
- Correctness oracle: Each smoke exits 0, ok true, 15 checks, no findings, archive and fresh-checkout modes without node_modules, fresh checkout without .git/backlog/evals, upgrade:switch-to-newer-and-rollback and format:unsupported-version-refusal checks present, isolated HOME unchanged, workspace cleaned.
- Correctness observed: 5/5 exit 0; 15/15 checks; upgrade/rollback and format-version refusal covered; isolated HOME unchanged; workspace cleaned
- Raw samples: `[6381.057,5982.345,6428.411,6292.093,6295.076]`
- Summary: p50=6295.076, p95=6418.94, min=5982.345, max=6428.411, mean=6275.796, count=5
- Facts: `{"checks":["archive-verified","archive-extracted-safely","archive:peritia-version-and-help","archive:capability-read-only","archive:init-doctor-plan-apply-rollback","fresh-checkout:peritia-version-and-help","fresh-checkout:capability-read-only","fresh-checkout:init-doctor-plan-apply-rollback","archive:standalone-skill-copy","archive:copy-consumption","archive:symlink-consumption","archive:skill-symlink-consumption","upgrade:switch-to-newer-and-rollback","format:unsupported-version-refusal","security:isolated-home-unchanged"],"checkCount":15,"upgradedRolledBack":true,"formatRefusal":true,"isolatedHomeUnchanged":true,"cleaned":true,"archiveNoNodeModules":true,"freshCheckoutNoNodeModules":true,"freshCheckoutHasGit":false,"freshCheckoutHasBacklog":false,"freshCheckoutHasEvals":false,"smokeArchiveBytes":555433,"smokeArchiveSha256":"50374d5745f080d25c95f844782f5bcfa941fdaa46ddd9b963c6d5cc9f73f90f","smokeFormatVersion":1}`
- Notes: Smoke runner builds its own untagged archive and covers archive + fresh runtime-only checkout smoke, upgrade/rollback and format-999 refusal; duration includes all 15 checks; isolated HOME unchanged and workspace cleaned.
- Advisory budgets: `advisory-budget-archive-release`

### `cli-cold-version-checkout-small` — CLI cold version (checkout, small fixture)

- Area: `cli-startup`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node <checkout>/bin/peritia.mjs --version` (cwd `<checkout-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; project fixture copy prepared untimed; direct argv no shell)
- Correctness oracle: exit 0, stdout exactly 'peritia 1.0.0', empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":14,"version":"peritia 1.0.0"}
- Raw samples: `[37.029,40.473,30.171,27.216,27.237,26.627,25.132]`
- Summary: p50=27.237, p95=39.44, min=25.132, max=40.473, mean=30.555, count=7
- Facts: `{"environment":"checkout","fixture":"small","fixtureDigest":"sha256:549bad74d5786e04631363a902d7c47e3c94e4528c3a763cafd2d63e2f62954e","fixtureFiles":1,"fixtureBytes":102,"observed":{"exit":0,"stdoutBytes":14,"version":"peritia 1.0.0"}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-cold-version-checkout-medium` — CLI cold version (checkout, medium fixture)

- Area: `cli-startup`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node <checkout>/bin/peritia.mjs --version` (cwd `<checkout-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; project fixture copy prepared untimed; direct argv no shell)
- Correctness oracle: exit 0, stdout exactly 'peritia 1.0.0', empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":14,"version":"peritia 1.0.0"}
- Raw samples: `[28.29,26.168,26.159,25.569,27.615,26.507,26.352]`
- Summary: p50=26.352, p95=28.088, min=25.569, max=28.29, mean=26.666, count=7
- Facts: `{"environment":"checkout","fixture":"medium","fixtureDigest":"sha256:011733201ba1c07c0f7938b75b29cf73fcdbc0db944a6a5cbb72713c08675b5c","fixtureFiles":201,"fixtureBytes":5370,"observed":{"exit":0,"stdoutBytes":14,"version":"peritia 1.0.0"}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-cold-version-archive-small` — CLI cold version (archive, small fixture)

- Area: `cli-startup`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node <extracted-archive>/bin/peritia.mjs --version` (cwd `<extracted-archive-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; project fixture copy prepared untimed; direct argv no shell)
- Correctness oracle: exit 0, stdout exactly 'peritia 1.0.0', empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":14,"version":"peritia 1.0.0"}
- Raw samples: `[37.364,25.958,26.233,26.254,26.67,26.61,25.016]`
- Summary: p50=26.254, p95=34.156, min=25.016, max=37.364, mean=27.729, count=7
- Facts: `{"environment":"archive","fixture":"small","fixtureDigest":"sha256:549bad74d5786e04631363a902d7c47e3c94e4528c3a763cafd2d63e2f62954e","fixtureFiles":1,"fixtureBytes":102,"observed":{"exit":0,"stdoutBytes":14,"version":"peritia 1.0.0"}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-cold-version-archive-medium` — CLI cold version (archive, medium fixture)

- Area: `cli-startup`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node <extracted-archive>/bin/peritia.mjs --version` (cwd `<extracted-archive-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; project fixture copy prepared untimed; direct argv no shell)
- Correctness oracle: exit 0, stdout exactly 'peritia 1.0.0', empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":14,"version":"peritia 1.0.0"}
- Raw samples: `[25.501,25.577,26.169,27.837,25.213,25.162,25.35]`
- Summary: p50=25.501, p95=27.337, min=25.162, max=27.837, mean=25.83, count=7
- Facts: `{"environment":"archive","fixture":"medium","fixtureDigest":"sha256:011733201ba1c07c0f7938b75b29cf73fcdbc0db944a6a5cbb72713c08675b5c","fixtureFiles":201,"fixtureBytes":5370,"observed":{"exit":0,"stdoutBytes":14,"version":"peritia 1.0.0"}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-cold-help-checkout-small` — CLI cold help (checkout, small fixture)

- Area: `cli-startup`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node <checkout>/bin/peritia.mjs --help` (cwd `<checkout-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; project fixture copy prepared untimed; direct argv no shell)
- Correctness oracle: exit 0, stdout starts 'Usage: peritia', >1000 bytes, empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":6901,"usage":true}
- Raw samples: `[47.846,25.617,25.954,25.526,25.341,25.548,26.062]`
- Summary: p50=25.617, p95=41.311, min=25.341, max=47.846, mean=28.842, count=7
- Facts: `{"environment":"checkout","fixture":"small","fixtureDigest":"sha256:549bad74d5786e04631363a902d7c47e3c94e4528c3a763cafd2d63e2f62954e","fixtureFiles":1,"fixtureBytes":102,"observed":{"exit":0,"stdoutBytes":6901,"usage":true}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-cold-help-checkout-medium` — CLI cold help (checkout, medium fixture)

- Area: `cli-startup`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node <checkout>/bin/peritia.mjs --help` (cwd `<checkout-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; project fixture copy prepared untimed; direct argv no shell)
- Correctness oracle: exit 0, stdout starts 'Usage: peritia', >1000 bytes, empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":6901,"usage":true}
- Raw samples: `[25.739,26.963,25.238,25.404,26.27,24.631,25.643]`
- Summary: p50=25.643, p95=26.755, min=24.631, max=26.963, mean=25.698, count=7
- Facts: `{"environment":"checkout","fixture":"medium","fixtureDigest":"sha256:011733201ba1c07c0f7938b75b29cf73fcdbc0db944a6a5cbb72713c08675b5c","fixtureFiles":201,"fixtureBytes":5370,"observed":{"exit":0,"stdoutBytes":6901,"usage":true}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-cold-help-archive-small` — CLI cold help (archive, small fixture)

- Area: `cli-startup`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node <extracted-archive>/bin/peritia.mjs --help` (cwd `<extracted-archive-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; project fixture copy prepared untimed; direct argv no shell)
- Correctness oracle: exit 0, stdout starts 'Usage: peritia', >1000 bytes, empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":6901,"usage":true}
- Raw samples: `[43.046,26.665,27.693,26.763,28.463,29.061,28.182]`
- Summary: p50=28.182, p95=38.85, min=26.665, max=43.046, mean=29.982, count=7
- Facts: `{"environment":"archive","fixture":"small","fixtureDigest":"sha256:549bad74d5786e04631363a902d7c47e3c94e4528c3a763cafd2d63e2f62954e","fixtureFiles":1,"fixtureBytes":102,"observed":{"exit":0,"stdoutBytes":6901,"usage":true}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-cold-help-archive-medium` — CLI cold help (archive, medium fixture)

- Area: `cli-startup`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node <extracted-archive>/bin/peritia.mjs --help` (cwd `<extracted-archive-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; project fixture copy prepared untimed; direct argv no shell)
- Correctness oracle: exit 0, stdout starts 'Usage: peritia', >1000 bytes, empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":6901,"usage":true}
- Raw samples: `[26.139,26.278,25.405,25.24,25.279,25.197,24.819]`
- Summary: p50=25.279, p95=26.236, min=24.819, max=26.278, mean=25.48, count=7
- Facts: `{"environment":"archive","fixture":"medium","fixtureDigest":"sha256:011733201ba1c07c0f7938b75b29cf73fcdbc0db944a6a5cbb72713c08675b5c","fixtureFiles":201,"fixtureBytes":5370,"observed":{"exit":0,"stdoutBytes":6901,"usage":true}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-cold-capability-list-checkout-small` — CLI cold capability-list (checkout, small fixture)

- Area: `cli-startup`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node <checkout>/bin/peritia.mjs capability list --project <temp>/runs/<scenario>/<rep>/project --json` (cwd `<checkout-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; project fixture copy prepared untimed; direct argv no shell)
- Correctness oracle: exit 0, parseable JSON with hosts>=1 and skills>=3, empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":19093,"hosts":3,"skills":18}
- Raw samples: `[134.898,137.026,134.211,140.156,140.498,137.621,142.42]`
- Summary: p50=137.621, p95=141.843, min=134.211, max=142.42, mean=138.119, count=7
- Facts: `{"environment":"checkout","fixture":"small","fixtureDigest":"sha256:549bad74d5786e04631363a902d7c47e3c94e4528c3a763cafd2d63e2f62954e","fixtureFiles":1,"fixtureBytes":102,"observed":{"exit":0,"stdoutBytes":19093,"hosts":3,"skills":18}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-cold-capability-list-checkout-medium` — CLI cold capability-list (checkout, medium fixture)

- Area: `cli-startup`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node <checkout>/bin/peritia.mjs capability list --project <temp>/runs/<scenario>/<rep>/project --json` (cwd `<checkout-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; project fixture copy prepared untimed; direct argv no shell)
- Correctness oracle: exit 0, parseable JSON with hosts>=1 and skills>=3, empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":19099,"hosts":3,"skills":18}
- Raw samples: `[130.275,137.057,145.098,128.834,127.236,116.962,124.5]`
- Summary: p50=128.834, p95=142.686, min=116.962, max=145.098, mean=129.995, count=7
- Facts: `{"environment":"checkout","fixture":"medium","fixtureDigest":"sha256:011733201ba1c07c0f7938b75b29cf73fcdbc0db944a6a5cbb72713c08675b5c","fixtureFiles":201,"fixtureBytes":5370,"observed":{"exit":0,"stdoutBytes":19099,"hosts":3,"skills":18}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-cold-capability-list-archive-small` — CLI cold capability-list (archive, small fixture)

- Area: `cli-startup`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node <extracted-archive>/bin/peritia.mjs capability list --project <temp>/runs/<scenario>/<rep>/project --json` (cwd `<extracted-archive-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; project fixture copy prepared untimed; direct argv no shell)
- Correctness oracle: exit 0, parseable JSON with hosts>=1 and skills>=3, empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":19339,"hosts":3,"skills":18}
- Raw samples: `[121.348,135.647,140.397,138.929,135.758,139.371,135.035]`
- Summary: p50=135.758, p95=140.089, min=121.348, max=140.397, mean=135.212, count=7
- Facts: `{"environment":"archive","fixture":"small","fixtureDigest":"sha256:549bad74d5786e04631363a902d7c47e3c94e4528c3a763cafd2d63e2f62954e","fixtureFiles":1,"fixtureBytes":102,"observed":{"exit":0,"stdoutBytes":19339,"hosts":3,"skills":18}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-cold-capability-list-archive-medium` — CLI cold capability-list (archive, medium fixture)

- Area: `cli-startup`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node <extracted-archive>/bin/peritia.mjs capability list --project <temp>/runs/<scenario>/<rep>/project --json` (cwd `<extracted-archive-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; project fixture copy prepared untimed; direct argv no shell)
- Correctness oracle: exit 0, parseable JSON with hosts>=1 and skills>=3, empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":19345,"hosts":3,"skills":18}
- Raw samples: `[127,132.912,135.747,130.745,134.718,123.703,121.087]`
- Summary: p50=130.745, p95=135.438, min=121.087, max=135.747, mean=129.416, count=7
- Facts: `{"environment":"archive","fixture":"medium","fixtureDigest":"sha256:011733201ba1c07c0f7938b75b29cf73fcdbc0db944a6a5cbb72713c08675b5c","fixtureFiles":201,"fixtureBytes":5370,"observed":{"exit":0,"stdoutBytes":19345,"hosts":3,"skills":18}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-cold-doctor-checkout-small` — CLI cold doctor (checkout, small fixture)

- Area: `cli-startup`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node <checkout>/bin/peritia.mjs doctor --project <temp>/runs/<scenario>/<rep>/project --json` (cwd `<checkout-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; project fixture copy prepared untimed; direct argv no shell)
- Correctness oracle: exit 0, parseable JSON with profileResolved true, readiness.ready true, activation.status inactive, empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":10754,"profileResolved":true,"ready":true,"skills":3}
- Raw samples: `[148.349,131.911,149.442,147.929,146.017,141.785,140.968]`
- Summary: p50=146.017, p95=149.114, min=131.911, max=149.442, mean=143.772, count=7
- Facts: `{"environment":"checkout","fixture":"small","fixtureDigest":"sha256:549bad74d5786e04631363a902d7c47e3c94e4528c3a763cafd2d63e2f62954e","fixtureFiles":1,"fixtureBytes":102,"observed":{"exit":0,"stdoutBytes":10754,"profileResolved":true,"ready":true,"skills":3}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-cold-doctor-checkout-medium` — CLI cold doctor (checkout, medium fixture)

- Area: `cli-startup`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node <checkout>/bin/peritia.mjs doctor --project <temp>/runs/<scenario>/<rep>/project --json` (cwd `<checkout-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; project fixture copy prepared untimed; direct argv no shell)
- Correctness oracle: exit 0, parseable JSON with profileResolved true, readiness.ready true, activation.status inactive, empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":46224,"profileResolved":true,"ready":true,"skills":13}
- Raw samples: `[144.856,146.599,141.31,125.117,130.581,146.139,146.893]`
- Summary: p50=144.856, p95=146.805, min=125.117, max=146.893, mean=140.214, count=7
- Facts: `{"environment":"checkout","fixture":"medium","fixtureDigest":"sha256:011733201ba1c07c0f7938b75b29cf73fcdbc0db944a6a5cbb72713c08675b5c","fixtureFiles":201,"fixtureBytes":5370,"observed":{"exit":0,"stdoutBytes":46224,"profileResolved":true,"ready":true,"skills":13}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-cold-doctor-archive-small` — CLI cold doctor (archive, small fixture)

- Area: `cli-startup`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node <extracted-archive>/bin/peritia.mjs doctor --project <temp>/runs/<scenario>/<rep>/project --json` (cwd `<extracted-archive-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; project fixture copy prepared untimed; direct argv no shell)
- Correctness oracle: exit 0, parseable JSON with profileResolved true, readiness.ready true, activation.status inactive, empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":10794,"profileResolved":true,"ready":true,"skills":3}
- Raw samples: `[144.217,138.942,127.988,131.59,137.975,134.267,143.386]`
- Summary: p50=137.975, p95=143.968, min=127.988, max=144.217, mean=136.909, count=7
- Facts: `{"environment":"archive","fixture":"small","fixtureDigest":"sha256:549bad74d5786e04631363a902d7c47e3c94e4528c3a763cafd2d63e2f62954e","fixtureFiles":1,"fixtureBytes":102,"observed":{"exit":0,"stdoutBytes":10794,"profileResolved":true,"ready":true,"skills":3}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-cold-doctor-archive-medium` — CLI cold doctor (archive, medium fixture)

- Area: `cli-startup`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node <extracted-archive>/bin/peritia.mjs doctor --project <temp>/runs/<scenario>/<rep>/project --json` (cwd `<extracted-archive-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; project fixture copy prepared untimed; direct argv no shell)
- Correctness oracle: exit 0, parseable JSON with profileResolved true, readiness.ready true, activation.status inactive, empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":46400,"profileResolved":true,"ready":true,"skills":13}
- Raw samples: `[145.829,153.225,147.151,151.408,144.153,145.315,140.878]`
- Summary: p50=145.829, p95=152.68, min=140.878, max=153.225, mean=146.851, count=7
- Facts: `{"environment":"archive","fixture":"medium","fixtureDigest":"sha256:011733201ba1c07c0f7938b75b29cf73fcdbc0db944a6a5cbb72713c08675b5c","fixtureFiles":201,"fixtureBytes":5370,"observed":{"exit":0,"stdoutBytes":46400,"profileResolved":true,"ready":true,"skills":13}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-cold-activation-plan-checkout-small` — CLI cold activation-plan (checkout, small fixture)

- Area: `cli-startup`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node <checkout>/bin/peritia.mjs activation plan --project <temp>/runs/<scenario>/<rep>/project --json` (cwd `<checkout-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; project fixture copy prepared untimed; direct argv no shell)
- Correctness oracle: exit 0, parseable JSON with readiness.ready true, blocking false, sha256 plan digest, createLink>=3, empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":3793,"digest":"sha256:dbfe90de66ae4e60ca71773cf1f0c0f1b8eb9178db3441c31c2c97f8b79025f8","createLink":3,"readiness":true}
- Raw samples: `[136.664,138.917,142.407,141.451,140.51,135.86,140.252]`
- Summary: p50=140.252, p95=142.12, min=135.86, max=142.407, mean=139.437, count=7
- Facts: `{"environment":"checkout","fixture":"small","fixtureDigest":"sha256:549bad74d5786e04631363a902d7c47e3c94e4528c3a763cafd2d63e2f62954e","fixtureFiles":1,"fixtureBytes":102,"observed":{"exit":0,"stdoutBytes":3793,"digest":"sha256:dbfe90de66ae4e60ca71773cf1f0c0f1b8eb9178db3441c31c2c97f8b79025f8","createLink":3,"readiness":true}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-cold-activation-plan-checkout-medium` — CLI cold activation-plan (checkout, medium fixture)

- Area: `cli-startup`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node <checkout>/bin/peritia.mjs activation plan --project <temp>/runs/<scenario>/<rep>/project --json` (cwd `<checkout-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; project fixture copy prepared untimed; direct argv no shell)
- Correctness oracle: exit 0, parseable JSON with readiness.ready true, blocking false, sha256 plan digest, createLink>=3, empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":31144,"digest":"sha256:1c4704ccc395f9cb7cd2246e997a6348ff4e9c2b09677d89b949dc277339403f","createLink":39,"readiness":true}
- Raw samples: `[151.771,142.809,144.768,148.668,141.09,136.102,146.997]`
- Summary: p50=144.768, p95=150.84, min=136.102, max=151.771, mean=144.601, count=7
- Facts: `{"environment":"checkout","fixture":"medium","fixtureDigest":"sha256:011733201ba1c07c0f7938b75b29cf73fcdbc0db944a6a5cbb72713c08675b5c","fixtureFiles":201,"fixtureBytes":5370,"observed":{"exit":0,"stdoutBytes":31144,"digest":"sha256:1c4704ccc395f9cb7cd2246e997a6348ff4e9c2b09677d89b949dc277339403f","createLink":39,"readiness":true}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-cold-activation-plan-archive-small` — CLI cold activation-plan (archive, small fixture)

- Area: `cli-startup`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node <extracted-archive>/bin/peritia.mjs activation plan --project <temp>/runs/<scenario>/<rep>/project --json` (cwd `<extracted-archive-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; project fixture copy prepared untimed; direct argv no shell)
- Correctness oracle: exit 0, parseable JSON with readiness.ready true, blocking false, sha256 plan digest, createLink>=3, empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":3835,"digest":"sha256:b611dddd42e4fc07450106467eccfe5ef804c45e307b07e9b399604ccf6f6037","createLink":3,"readiness":true}
- Raw samples: `[144.529,149.614,138.332,146.474,141.406,126.021,124.078]`
- Summary: p50=141.406, p95=148.672, min=124.078, max=149.614, mean=138.636, count=7
- Facts: `{"environment":"archive","fixture":"small","fixtureDigest":"sha256:549bad74d5786e04631363a902d7c47e3c94e4528c3a763cafd2d63e2f62954e","fixtureFiles":1,"fixtureBytes":102,"observed":{"exit":0,"stdoutBytes":3835,"digest":"sha256:b611dddd42e4fc07450106467eccfe5ef804c45e307b07e9b399604ccf6f6037","createLink":3,"readiness":true}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-cold-activation-plan-archive-medium` — CLI cold activation-plan (archive, medium fixture)

- Area: `cli-startup`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node <extracted-archive>/bin/peritia.mjs activation plan --project <temp>/runs/<scenario>/<rep>/project --json` (cwd `<extracted-archive-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; project fixture copy prepared untimed; direct argv no shell)
- Correctness oracle: exit 0, parseable JSON with readiness.ready true, blocking false, sha256 plan digest, createLink>=3, empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":31690,"digest":"sha256:a1e128a7f78b001644fe1119a45ee7fbc55d27bda0921b8c3a0aca61ddb1581e","createLink":39,"readiness":true}
- Raw samples: `[125.035,139.569,129.044,145.073,143.133,137.184,145.449]`
- Summary: p50=139.569, p95=145.336, min=125.035, max=145.449, mean=137.784, count=7
- Facts: `{"environment":"archive","fixture":"medium","fixtureDigest":"sha256:011733201ba1c07c0f7938b75b29cf73fcdbc0db944a6a5cbb72713c08675b5c","fixtureFiles":201,"fixtureBytes":5370,"observed":{"exit":0,"stdoutBytes":31690,"digest":"sha256:a1e128a7f78b001644fe1119a45ee7fbc55d27bda0921b8c3a0aca61ddb1581e","createLink":39,"readiness":true}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-warm-doctor-checkout-small` — CLI warm doctor (checkout, small fixture)

- Area: `cli-startup`; status: **measured**; temperature: `warm`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node <checkout>/bin/peritia.mjs doctor --project <temp>/runs/<scenario>/<rep>/project --json` (cwd `<checkout-root>`; env one prepared fixture + isolated HOME/XDG/TMPDIR reused after one untimed warm-up invocation; direct argv no shell)
- Correctness oracle: exit 0, parseable JSON with profileResolved true, readiness.ready true, activation.status inactive, empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":10752,"profileResolved":true,"ready":true,"skills":3}
- Raw samples: `[115.301,115.462,127.334,128.202,128.803]`
- Summary: p50=127.334, p95=128.683, min=115.301, max=128.803, mean=123.02, count=5
- Facts: `{"environment":"checkout","fixture":"small","fixtureDigest":"sha256:549bad74d5786e04631363a902d7c47e3c94e4528c3a763cafd2d63e2f62954e","fixtureFiles":1,"fixtureBytes":102,"observed":{"exit":0,"stdoutBytes":10752,"profileResolved":true,"ready":true,"skills":3}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-warm-doctor-archive-small` — CLI warm doctor (archive, small fixture)

- Area: `cli-startup`; status: **measured**; temperature: `warm`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node <extracted-archive>/bin/peritia.mjs doctor --project <temp>/runs/<scenario>/<rep>/project --json` (cwd `<extracted-archive-root>`; env one prepared fixture + isolated HOME/XDG/TMPDIR reused after one untimed warm-up invocation; direct argv no shell)
- Correctness oracle: exit 0, parseable JSON with profileResolved true, readiness.ready true, activation.status inactive, empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":10792,"profileResolved":true,"ready":true,"skills":3}
- Raw samples: `[130.216,120.854,121.225,122.117,133.658]`
- Summary: p50=122.117, p95=132.97, min=120.854, max=133.658, mean=125.614, count=5
- Facts: `{"environment":"archive","fixture":"small","fixtureDigest":"sha256:549bad74d5786e04631363a902d7c47e3c94e4528c3a763cafd2d63e2f62954e","fixtureFiles":1,"fixtureBytes":102,"observed":{"exit":0,"stdoutBytes":10792,"profileResolved":true,"ready":true,"skills":3}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-warm-activation-plan-checkout-medium` — CLI warm activation-plan (checkout, medium fixture)

- Area: `cli-startup`; status: **measured**; temperature: `warm`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node <checkout>/bin/peritia.mjs activation plan --project <temp>/runs/<scenario>/<rep>/project --json` (cwd `<checkout-root>`; env one prepared fixture + isolated HOME/XDG/TMPDIR reused after one untimed warm-up invocation; direct argv no shell)
- Correctness oracle: exit 0, parseable JSON with readiness.ready true, blocking false, sha256 plan digest, createLink>=3, empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":31144,"digest":"sha256:1c4704ccc395f9cb7cd2246e997a6348ff4e9c2b09677d89b949dc277339403f","createLink":39,"readiness":true}
- Raw samples: `[119.031,122.571,123.852,117.173,118.3]`
- Summary: p50=119.031, p95=123.596, min=117.173, max=123.852, mean=120.185, count=5
- Facts: `{"environment":"checkout","fixture":"medium","fixtureDigest":"sha256:011733201ba1c07c0f7938b75b29cf73fcdbc0db944a6a5cbb72713c08675b5c","fixtureFiles":201,"fixtureBytes":5370,"observed":{"exit":0,"stdoutBytes":31144,"digest":"sha256:1c4704ccc395f9cb7cd2246e997a6348ff4e9c2b09677d89b949dc277339403f","createLink":39,"readiness":true}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `cli-warm-activation-plan-archive-medium` — CLI warm activation-plan (archive, medium fixture)

- Area: `cli-startup`; status: **measured**; temperature: `warm`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node <extracted-archive>/bin/peritia.mjs activation plan --project <temp>/runs/<scenario>/<rep>/project --json` (cwd `<extracted-archive-root>`; env one prepared fixture + isolated HOME/XDG/TMPDIR reused after one untimed warm-up invocation; direct argv no shell)
- Correctness oracle: exit 0, parseable JSON with readiness.ready true, blocking false, sha256 plan digest, createLink>=3, empty stderr
- Correctness observed: {"exit":0,"stdoutBytes":31690,"digest":"sha256:a1e128a7f78b001644fe1119a45ee7fbc55d27bda0921b8c3a0aca61ddb1581e","createLink":39,"readiness":true}
- Raw samples: `[115.21,117.885,122.907,114.338,112.424]`
- Summary: p50=115.21, p95=121.903, min=112.424, max=122.907, mean=116.553, count=5
- Facts: `{"environment":"archive","fixture":"medium","fixtureDigest":"sha256:011733201ba1c07c0f7938b75b29cf73fcdbc0db944a6a5cbb72713c08675b5c","fixtureFiles":201,"fixtureBytes":5370,"observed":{"exit":0,"stdoutBytes":31690,"digest":"sha256:a1e128a7f78b001644fe1119a45ee7fbc55d27bda0921b8c3a0aca61ddb1581e","createLink":39,"readiness":true}}`
- Notes: Wall time includes Node 24 process startup and CLI wrapper; cold samples use a fresh project fixture copy and isolated HOME/TMPDIR per sample (setup untimed); warm samples reuse one prepared fixture after an untimed warm-up; OS page cache not flushed; single-host local sample, not a universal benchmark.
- Advisory budgets: `advisory-budget-cli-startup`

### `activation-plan-latency` — Activation plan latency and deterministic digest

- Area: `activation`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node bin/peritia.mjs activation plan --project <temp>/.../project --json` (cwd `<checkout-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; project fixture copy prepared untimed; direct argv no shell)
- Correctness oracle: Each plan exits 0 with empty stderr, readiness ready/not blocking, createLink 3, deterministic sha256 plan digest across identical fixtures, and zero project modifications.
- Correctness observed: {"exit":0,"digest":"sha256:dbfe90de66ae4e60ca71773cf1f0c0f1b8eb9178db3441c31c2c97f8b79025f8","createLink":3,"stdoutBytes":3793}
- Raw samples: `[123.099,127.079,132.545,131.586,140.699,135.824,141.014]`
- Summary: p50=132.545, p95=140.92, min=123.099, max=141.014, mean=133.121, count=7
- Facts: `{"digest":"sha256:dbfe90de66ae4e60ca71773cf1f0c0f1b8eb9178db3441c31c2c97f8b79025f8","createLink":3,"projectUnchanged":true}`
- Notes: Correctness/refusal/recovery semantics are primary; timing is a single-host local-filesystem sample; cooperative POSIX lock/revalidation scope (no NFS/distributed/Windows claim); outliers retained; no advisory threshold enforced.
- Advisory budgets: `advisory-budget-activation`

### `activation-apply-latency` — Activation apply latency and project-local link correctness

- Area: `activation`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node bin/peritia.mjs activation apply --project <temp>/.../project --plan-digest <sha256-digest> --yes --created-at 2026-12-18T00:00:00.000Z --json` (cwd `<checkout-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; plan digest computed untimed; direct argv no shell)
- Correctness oracle: Each apply exits 0 with status applied, ok true, exactly 3 project-local symlinks pointing to checkout skills for core profile, receipt/backup/journal present, lock directory released, zero global writes (isolated HOME).
- Correctness observed: {"exit":0,"status":"applied","symlinks":3,"stateFiles":3,"receiptSchema":"1.0.0","stdoutBytes":2542}
- Raw samples: `[195.321,194.137,194.365,188.967,202.349,196.45,198.608]`
- Summary: p50=195.321, p95=201.227, min=188.967, max=202.349, mean=195.742, count=7
- Facts: `{"exit":0,"status":"applied","symlinks":3,"stateFiles":3,"receiptSchema":"1.0.0","stdoutBytes":2542,"profile":"core","targetHost":"opencode"}`
- Notes: Correctness/refusal/recovery semantics are primary; timing is a single-host local-filesystem sample; cooperative POSIX lock/revalidation scope (no NFS/distributed/Windows claim); outliers retained; no advisory threshold enforced.
- Advisory budgets: `advisory-budget-activation`

### `activation-rollback-latency` — Activation rollback latency and restoration correctness

- Area: `activation`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node bin/peritia.mjs activation rollback --project <temp>/.../project --created-at 2026-12-18T00:00:01.000Z --json` (cwd `<checkout-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; setup apply untimed; direct argv no shell)
- Correctness oracle: Each rollback exits 0 with status rolled_back, all 3 applied symlinks removed, receipt status rolled_back, lock released.
- Correctness observed: {"exit":0,"status":"rolled_back","symlinksRemoved":3,"receiptStatus":"rolled_back"}
- Raw samples: `[185.309,187.707,184.501,206.419,186.03,185.98,175.867]`
- Summary: p50=185.98, p95=200.805, min=175.867, max=206.419, mean=187.402, count=7
- Facts: `{"exit":0,"status":"rolled_back","symlinksRemoved":3,"receiptStatus":"rolled_back"}`
- Notes: Correctness/refusal/recovery semantics are primary; timing is a single-host local-filesystem sample; cooperative POSIX lock/revalidation scope (no NFS/distributed/Windows claim); outliers retained; no advisory threshold enforced.
- Advisory budgets: `advisory-budget-activation`

### `activation-doctor-latency` — Read-only project doctor latency and activation status correctness

- Area: `activation`; status: **measured**; temperature: `cold`; repetitions: 7; sampleCount: 7; units: `ms`
- Commands / env:
  - `node bin/peritia.mjs doctor --project <temp>/.../project --json` (cwd `<checkout-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; setup apply untimed; direct argv no shell)
- Correctness oracle: Each doctor exits 0 with readiness.ready true, activation.status applied, and read-only behavior (no lock, no state change).
- Correctness observed: {"exit":0,"activationStatus":"applied","active":false,"targets":3}
- Raw samples: `[165.968,156.273,163.994,165.081,159.949,155.158,160.407]`
- Summary: p50=160.407, p95=165.702, min=155.158, max=165.968, mean=160.976, count=7
- Facts: `{"exit":0,"activationStatus":"applied","active":false,"targets":3,"readOnly":true}`
- Notes: Correctness/refusal/recovery semantics are primary; timing is a single-host local-filesystem sample; cooperative POSIX lock/revalidation scope (no NFS/distributed/Windows claim); outliers retained; no advisory threshold enforced.
- Advisory budgets: `advisory-budget-activation`

### `activation-state-bytes` — Activation state bytes after apply (backup + journal + receipt JSON)

- Area: `activation`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `bytes`
- Commands / env:
  - `node bin/peritia.mjs activation apply --project <temp>/.../project --plan-digest <sha256-digest> --yes --created-at 2026-12-18T00:00:00.000Z --json` (cwd `<checkout-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; plan digest computed untimed; state files measured after exit 0)
- Correctness oracle: Each apply exits 0; backup.json, journal.json and receipt.json exist, parse as JSON, total bytes constant across identical fixtures; state confined to .peritia/activation.
- Correctness observed: {"exit":0,"files":[{"name":"backup.json","bytes":1548},{"name":"journal.json","bytes":3638},{"name":"receipt.json","bytes":2914}],"totalBytes":8100}
- Raw samples: `[8100,8100,8100,8100,8100]`
- Summary: p50=8100, p95=8100, min=8100, max=8100, mean=8100, count=5
- Facts: `{"perFile":[{"name":"backup.json","bytes":1548},{"name":"journal.json","bytes":3638},{"name":"receipt.json","bytes":2914}],"totalBytes":8100,"files":3}`
- Notes: Deterministic backup/journal/receipt UTF-8 JSON byte lengths after fixed --created-at apply; identical state bytes across identical fixtures; includes journal/backup/receipt only, not symlink bytes.
- Advisory budgets: `advisory-budget-activation`

### `activation-repeat-noop` — Repeat activation apply idempotent no-op latency

- Area: `activation`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node bin/peritia.mjs activation apply --project <temp>/.../project --plan-digest <sha256-digest> --yes --created-at 2026-12-18T00:00:05.000Z --json` (cwd `<checkout-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; first apply untimed; repeat apply measured; direct argv no shell)
- Correctness oracle: Repeat apply with matching applied postimage exits 0 with status noop, activation state tree digest unchanged, lock released.
- Correctness observed: {"exit":0,"status":"noop","stateUnchanged":true}
- Raw samples: `[165.198,170.735,139.4,133.522,144.516]`
- Summary: p50=144.516, p95=169.628, min=133.522, max=170.735, mean=150.674, count=5
- Facts: `{"exit":0,"status":"noop","stateUnchanged":true}`
- Notes: Correctness/refusal/recovery semantics are primary; timing is a single-host local-filesystem sample; cooperative POSIX lock/revalidation scope (no NFS/distributed/Windows claim); outliers retained; no advisory threshold enforced.
- Advisory budgets: `advisory-budget-activation`

### `activation-recovery-required` — Interrupted activation journal refusal latency (recovery-required)

- Area: `activation`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node --input-type=module -e <existing activation-io runActivationApply hook: SIGKILL after first operation>` (cwd `<checkout-root>`; env isolated HOME/XDG/TMPDIR; termination child uses existing scripts/lib/activation-io.mjs hooks)
  - `node bin/peritia.mjs activation apply --project <temp>/.../project --plan-digest <sha256-digest> --yes --created-at 2026-12-18T00:00:00.000Z --json` (cwd `<checkout-root>`; env same isolated HOME/XDG/TMPDIR; measured command)
- Correctness oracle: After SIGKILL between mutations leaves a mutating journal, mutated target and stale lock, apply exits 1 with status refused, diagnostics journal-incomplete and recovery-required, recovery record with 3 targets, stale lock reclaimed/released and no new mutation.
- Correctness observed: {"exit":1,"status":"refused","codes":["journal-incomplete","recovery-required"],"targets":3,"staleLockReclaimed":true}
- Raw samples: `[168.868,166.517,159.253,166.324,160.143]`
- Summary: p50=166.324, p95=168.398, min=159.253, max=168.868, mean=164.221, count=5
- Facts: `{"exit":1,"status":"refused","codes":["journal-incomplete","recovery-required"],"targets":3,"staleLockReclaimed":true}`
- Notes: Real Node termination child uses existing scripts/lib/activation-io.mjs hooks (same pattern as activation tests) to SIGKILL after the first mutation, leaving a mutating journal, one symlink and stale lock; measured apply refusal reclaims lock only and writes no new mutation.
- Advisory budgets: `advisory-budget-activation`

### `activation-recovery-verified` — Interrupted activation journal rollback recovery latency (verified)

- Area: `activation`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node --input-type=module -e <existing activation-io runActivationApply hook: SIGKILL after first operation>` (cwd `<checkout-root>`; env isolated HOME/XDG/TMPDIR; termination child uses existing scripts/lib/activation-io.mjs hooks)
  - `node bin/peritia.mjs activation rollback --project <temp>/.../project --created-at 2026-12-18T00:00:01.000Z --json` (cwd `<checkout-root>`; env same isolated HOME/XDG/TMPDIR; measured command)
- Correctness oracle: Rollback reconciles the interrupted mutating journal, exits 0 with status rolled_back, recovery.outcome verified, zero affected targets, all symlinks removed, journal finalized rolled-back, no receipt invented, and repeat rollback exits 0 status noop with unchanged tree.
- Correctness observed: {"exit":0,"status":"rolled_back","recoveryOutcome":"verified","repeatedStatus":"noop","symlinksRemoved":3,"journalPhase":"rolled-back"}
- Raw samples: `[156.825,159.457,154.816,156.609,169.082]`
- Summary: p50=156.825, p95=167.157, min=154.816, max=169.082, mean=159.358, count=5
- Facts: `{"exit":0,"status":"rolled_back","recoveryOutcome":"verified","repeatedStatus":"noop","symlinksRemoved":3,"journalPhase":"rolled-back"}`
- Notes: Real Node termination child leaves an interrupted mutating journal; rollback reconciles with recovery.outcome verified, then repeat rollback is an idempotent noop; single-host sample.
- Advisory budgets: `advisory-budget-activation`

### `activation-concurrent-apply-lock-busy` — Concurrent apply refusal against real subprocess live lock (lock-busy)

- Area: `activation`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node <temp>/lock-holder.mjs <temp>/.../project <sha256-digest> <ready> <release> 2026-12-18T00:00:00.000Z` (cwd `<checkout-root>`; env existing scripts/lib/activation-io.mjs runActivationApply with beforeOperation hold hook; isolated HOME/XDG/TMPDIR)
  - `node bin/peritia.mjs activation apply --project <temp>/.../project --plan-digest <sha256-digest> --yes --created-at 2026-12-18T00:00:00.000Z --json` (cwd `<checkout-root>`; env same isolated HOME/XDG/TMPDIR; measured command while live subprocess holds lock)
- Correctness oracle: A real Node subprocess acquires the project lock and pauses at first mutation via existing activation-io hook; each measured apply/rollback invocation exits 1 with status refused and diagnostic lock-busy, empty stderr, zero project tree changes; holder then completes applied and lock is released.
- Correctness observed: {"exit":1,"status":"refused","code":"lock-busy","repetitionsWithoutMutation":5,"holderStatus":"applied","holderLockReleased":true}
- Raw samples: `[149.327,106.164,107.611,103.867,104.984]`
- Summary: p50=106.164, p95=140.984, min=103.867, max=149.327, mean=114.391, count=5
- Facts: `{"exit":1,"status":"refused","code":"lock-busy","repetitionsWithoutMutation":5,"holderStatus":"applied","holderLockReleased":true}`
- Notes: Real Node subprocess holds the project lock via existing activation-io beforeOperation hook; five lock-busy apply refusals observe empty stderr, zero project tree changes and lock-busy diagnostic; holder later completes applied and releases lock. This is deterministic held-lock contention, not a high-contention stress benchmark.
- Advisory budgets: `advisory-budget-activation`

### `activation-concurrent-rollback-lock-busy` — Concurrent rollback refusal against real subprocess live lock (lock-busy)

- Area: `activation`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node <temp>/lock-holder.mjs <temp>/.../project <sha256-digest> <ready> <release> 2026-12-18T00:00:00.000Z` (cwd `<checkout-root>`; env existing scripts/lib/activation-io.mjs runActivationApply with beforeOperation hold hook; isolated HOME/XDG/TMPDIR)
  - `node bin/peritia.mjs activation rollback --project <temp>/.../project --created-at 2026-12-18T00:00:01.000Z --json` (cwd `<checkout-root>`; env same isolated HOME/XDG/TMPDIR; measured command while live subprocess holds lock)
- Correctness oracle: A real Node subprocess acquires the project lock and pauses at first mutation via existing activation-io hook; each measured apply/rollback invocation exits 1 with status refused and diagnostic lock-busy, empty stderr, zero project tree changes; holder then completes applied and lock is released.
- Correctness observed: {"exit":1,"status":"refused","code":"lock-busy","repetitionsWithoutMutation":5,"holderStatus":"applied","holderLockReleased":true}
- Raw samples: `[151.295,105.897,106.807,103.922,105.61]`
- Summary: p50=105.897, p95=142.397, min=103.922, max=151.295, mean=114.706, count=5
- Facts: `{"exit":1,"status":"refused","code":"lock-busy","repetitionsWithoutMutation":5,"holderStatus":"applied","holderLockReleased":true}`
- Notes: Real Node subprocess holds the project lock via existing activation-io beforeOperation hook; five lock-busy rollback refusals observe empty stderr, zero project tree changes and lock-busy diagnostic; holder later completes applied and releases lock. Cooperative POSIX local-filesystem scope only.
- Advisory budgets: `advisory-budget-activation`

### `compatibility-node24-macos` — Supported Node 24 and current macOS host observed

- Area: `compatibility`; status: **measured**; temperature: `warm`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node -v` (cwd `<checkout-root>`; env isolated temp HOME/TMPDIR; direct argv no shell)
  - `node bin/peritia.mjs --version` (cwd `<checkout-root>`; env isolated temp HOME/TMPDIR; direct argv no shell)
- Correctness oracle: node -v exits 0 and prints v24.22.3 matching process.version, satisfies engines.node >=24; package is agent-skills@1.0.0; platform darwin arm64 is the tested host; peritia --version covered by cli scenarios.
- Correctness observed: {"exit":0,"nodeVersion":"v24.22.3","engineRequirement":">=24","platform":"darwin","arch":"arm64"}
- Raw samples: `[37.535,12.996,12.354,12.186,12.043]`
- Summary: p50=12.354, p95=32.627, min=12.043, max=37.535, mean=17.423, count=5
- Facts: `{"exit":0,"nodeVersion":"v24.22.3","engineRequirement":">=24","platform":"darwin","arch":"arm64","testedHost":"macOS arm64 (darwin 27.2.1, Darwin kernel 27.2.0)","package":"agent-skills@1.0.0"}`
- Notes: Observed Node v24.22.3 satisfies engines >=24 on macOS arm64 Apple M4 Max; platform/Node facts are frozen for this baseline; no Linux runtime sample and Windows unsupported.
- Advisory budgets: `advisory-budget-resource-reliability`

### `compatibility-wrapper-parity` — CLI wrapper parity with existing direct scripts (stdout/stderr/exit)

- Area: `compatibility`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node bin/peritia.mjs activation plan --project <temp>/.../project --json` (cwd `<checkout-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; direct argv no shell)
  - `node scripts/capability-profile.mjs --project <temp>/.../project --json` (cwd `<checkout-root>`; env same isolated HOME/XDG/TMPDIR; direct argv no shell)
  - `node bin/peritia.mjs capability list --project <temp>/.../project --json` (cwd `<checkout-root>`; env same isolated HOME/XDG/TMPDIR; direct argv no shell)
  - `node scripts/capability-discovery.mjs --project <temp>/.../project --json` (cwd `<checkout-root>`; env same isolated HOME/XDG/TMPDIR; direct argv no shell)
  - `node bin/peritia.mjs implementation receipt --receipt <temp>/frozen-receipts/valid.receipt.json --context <temp>/frozen-receipts/valid.context.json --json` (cwd `<checkout-root>`; env same isolated HOME/XDG/TMPDIR; direct argv no shell)
  - `node scripts/implementation-receipt.mjs --receipt <temp>/frozen-receipts/valid.receipt.json --context <temp>/frozen-receipts/valid.context.json --json` (cwd `<checkout-root>`; env same isolated HOME/XDG/TMPDIR; direct argv no shell)
- Correctness oracle: For activation plan, capability list and implementation receipt, wrapper and direct script produce identical status, stdout and stderr, all exit 0 on valid fixtures; raw sample measures wrapper activation-plan invocation wall time.
- Correctness observed: {"activation-plan":{"status":0,"stdoutEqual":true,"stderrEqual":true,"stdoutBytes":3793},"capability-list":{"status":0,"stdoutEqual":true,"stderrEqual":true,"stdoutBytes":19027},"implementation-receipt":{"status":0,"stdoutEqual":true,"stderrEqual":true,"stdoutBytes":2763}}
- Raw samples: `[154.617,153.979,134.496,154.84,153.014]`
- Summary: p50=153.979, p95=154.795, min=134.496, max=154.84, mean=150.189, count=5
- Facts: `{"parity":{"activation-plan":{"status":0,"stdoutEqual":true,"stderrEqual":true,"stdoutBytes":3793},"capability-list":{"status":0,"stdoutEqual":true,"stderrEqual":true,"stdoutBytes":19027},"implementation-receipt":{"status":0,"stdoutEqual":true,"stderrEqual":true,"stdoutBytes":2763}},"rawSampleScope":"wrapper activation plan wall time per repetition"}`
- Notes: Wrapper and direct scripts compared byte-for-byte on status/stdout/stderr for activation plan, capability list and implementation receipt; raw sample measures wrapper activation-plan wall time.
- Advisory budgets: `advisory-budget-resource-reliability`

### `compatibility-receipt-fixtures` — Frozen implementation-receipt JSON/schema fixtures and exact exits

- Area: `compatibility`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node bin/peritia.mjs implementation receipt --receipt <temp>/frozen-receipts/valid.receipt.json --context <temp>/frozen-receipts/valid.context.json --json` (cwd `<checkout-root>`; env isolated HOME/TMPDIR; frozen fixture copies; direct argv no shell)
  - `node bin/peritia.mjs implementation receipt --receipt <temp>/frozen-receipts/stale.receipt.json --context <temp>/frozen-receipts/stale.context.json --json` (cwd `<checkout-root>`; env isolated HOME/TMPDIR; frozen fixture copies; direct argv no shell)
- Correctness oracle: Frozen valid-red-green receipt fixture exits 0 with ok true, zero findings, schema_version 1.0.0; frozen stale-spec fixture exits 1 with ok false and diagnostic code stale-spec; raw sample is combined duration of both commands.
- Correctness observed: {"validExit":0,"validOk":true,"schemaVersion":"1.0.0","staleExit":1,"staleCodes":["stale-spec"]}
- Raw samples: `[254.956,190.972,191.688,191.194,192.096]`
- Summary: p50=191.688, p95=242.384, min=190.972, max=254.956, mean=204.181, count=5
- Facts: `{"validExit":0,"validOk":true,"schemaVersion":"1.0.0","staleExit":1,"staleCodes":["stale-spec"],"rawSampleScope":"combined valid+stale command wall time per repetition"}`
- Notes: Frozen repository fixture cases valid-red-green and stale-spec copied to temp files; valid exits 0 schema_version 1.0.0, stale exits 1 with stale-spec; raw sample is combined duration of both commands.
- Advisory budgets: `advisory-budget-resource-reliability`

### `compatibility-spec-contract-fixtures` — Frozen spec-contract fixture projection and malformed-spec refusal

- Area: `compatibility`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node bin/peritia.mjs spec contract --spec <temp>/frozen-receipts/ready-feature.spec.md --json` (cwd `<checkout-root>`; env isolated HOME/TMPDIR; frozen fixture copy; direct argv no shell)
  - `node bin/peritia.mjs spec contract --spec <temp>/frozen-receipts/malformed.spec.md --json` (cwd `<checkout-root>`; env isolated HOME/TMPDIR; malformed input fixture; direct argv no shell)
- Correctness oracle: Frozen ready-feature spec fixture exits 0 with SpecContract schema_version 1.0.0 and spec id SPEC-9001; malformed spec input exits 2; raw sample measures valid invocation wall time.
- Correctness observed: {"validExit":0,"schemaVersion":"1.0.0","specId":"SPEC-9001","malformedExit":2}
- Raw samples: `[135.12,91.112,90.231,91.789,90.287]`
- Summary: p50=91.112, p95=126.454, min=90.231, max=135.12, mean=99.708, count=5
- Facts: `{"validExit":0,"schemaVersion":"1.0.0","specId":"SPEC-9001","malformedExit":2,"rawSampleScope":"valid spec-contract command wall time per repetition"}`
- Notes: Frozen ready-feature spec fixture projects to SPEC-9001 schema_version 1.0.0 exit 0; no-frontmatter input exits 2; raw sample measures valid invocation wall time.
- Advisory budgets: `advisory-budget-resource-reliability`

### `compatibility-implementation-contract-fixtures` — Frozen implementation-contract fixture validation

- Area: `compatibility`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node bin/peritia.mjs implementation contract --spec <temp>/frozen-receipts/contract/spec.md --prompt <temp>/frozen-receipts/contract/prompt.md --root <temp>/frozen-receipts/contract/root --json` (cwd `<checkout-root>`; env isolated HOME/TMPDIR; frozen fixture copies; direct argv no shell)
- Correctness oracle: Frozen valid implementation-contract fixture exits 0 with ok true, zero findings and contract schema_version 1.0.0.
- Correctness observed: {"exit":0,"ok":true,"schemaVersion":"1.0.0","findings":0}
- Raw samples: `[136.468,93.116,94.022,88.769,88.887]`
- Summary: p50=93.116, p95=127.979, min=88.769, max=136.468, mean=100.252, count=5
- Facts: `{"exit":0,"ok":true,"schemaVersion":"1.0.0","findings":0}`
- Notes: Frozen valid implementation-contract fixture with temp snapshot root exits 0 ok true zero findings schema_version 1.0.0.
- Advisory budgets: `advisory-budget-resource-reliability`

### `compatibility-legacy-profile-receipt` — Previous-version v1 profile and applied receipt/backup compatibility without journal

- Area: `compatibility`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node bin/peritia.mjs activation rollback --project <temp>/.../project --created-at 2026-12-18T00:00:01.000Z --json` (cwd `<checkout-root>`; env isolated HOME/TMPDIR; v1 profile + applied receipt/backup with journal removed untimed; measured rollback)
- Correctness oracle: Legacy v1 profile applies; v1 applied receipt/backup remain readable with journal absent; rollback exits 0 status rolled_back and removes all 3 symlinks.
- Correctness observed: {"exit":0,"status":"rolled_back","legacyProfileVersion":1,"receiptVersion":"1.0.0","journalAbsentReadable":true}
- Raw samples: `[181.118,186.045,182.677,184.681,187.759]`
- Summary: p50=184.681, p95=187.416, min=181.118, max=187.759, mean=184.456, count=5
- Facts: `{"exit":0,"status":"rolled_back","legacyProfileVersion":1,"receiptVersion":"1.0.0","journalAbsentReadable":true}`
- Notes: Legacy v1 profile and v1 applied receipt/backup without journal remain readable and rollback succeeds; measured rollback latency after setup/removal untimed.
- Advisory budgets: `advisory-budget-resource-reliability`

### `compatibility-archive-version-refusal` — Archive unsupported formatVersion 999 refusal and no silent rehash

- Area: `compatibility`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node scripts/release-archive.mjs verify --archive <temp>/format999/peritia-v1.0.0.tar.gz --checksum <temp>/format999/peritia-v1.0.0.tar.gz.sha256 --json` (cwd `<checkout-root>`; env isolated HOME/TMPDIR; crafted formatVersion 999 archive with matching recomputed checksum; direct argv no shell)
- Correctness oracle: Archive with manifest formatVersion 999 and matching recomputed checksum is refused with exit 1, ok false and finding rule unsupported-format-version; no silent rehash/acceptance.
- Correctness observed: {"exit":1,"ok":false,"formatVersion":999,"rules":["unsupported-format-version"]}
- Raw samples: `[77.144,44.28,44.234,44.119,42.944]`
- Summary: p50=44.234, p95=70.571, min=42.944, max=77.144, mean=50.544, count=5
- Facts: `{"exit":1,"ok":false,"formatVersion":999,"rules":["unsupported-format-version"],"noSilentRehash":true}`
- Notes: Archive manifest formatVersion 999 with matching recomputed checksum is refused exit 1 with unsupported-format-version; no silent rehash/acceptance; fixture created via existing release-archive module.
- Advisory budgets: `advisory-budget-archive-release`

### `resource-malformed-profile` — Malformed profile JSON diagnostic, exit 2 and duration

- Area: `resources`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node bin/peritia.mjs doctor --project <temp>/.../project --json` (cwd `<checkout-root>`; env isolated HOME/XDG/TMPDIR; fresh fixture copy; direct argv no shell)
- Correctness oracle: doctor exits 2 with empty stdout, stderr containing "cannot parse profile", bounded wall time and zero project writes. 
- Correctness observed: {"exit":2,"stderrContains":"cannot parse profile","stdoutBytes":0,"stderrBytes":487,"projectUnchanged":true,"diagnosticExcerpt":"project-doctor: cannot parse profile <temp>/runs/resource-malformed-profile/rep-4/project/.peritia/profile.json: Expected ',' or ']' after array element in JSON at position 30 (line 1 column 31); run 'peritia init --project <temp>/runs/resource-malformed-profile/rep-4/project' to create .peritia/profile.json (or --force to rewrite it)"}
- Raw samples: `[147.965,144.983,170.349,120.399,144.773]`
- Summary: p50=144.983, p95=165.872, min=120.399, max=170.349, mean=145.694, count=5
- Facts: `{"exit":2,"stderrContains":"cannot parse profile","stdoutBytes":0,"stderrBytes":487,"projectUnchanged":true,"diagnosticExcerpt":"project-doctor: cannot parse profile <temp>/runs/resource-malformed-profile/rep-4/project/.peritia/profile.json: Expected ',' or ']' after array element in JSON at position 30 (line 1 column 31); run 'peritia init --project <temp>/runs/resource-malformed-profile/rep-4/project' to create .peritia/profile.json (or --force to rewrite it)"}`
- Notes: Truncated malformed profile JSON exits 2 with parse diagnostic and empty stdout; zero project writes.
- Advisory budgets: `advisory-budget-resource-reliability`

### `resource-large-profile-json` — Large 2 MiB profile JSON bounded diagnostic, exit 2 and duration

- Area: `resources`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node bin/peritia.mjs doctor --project <temp>/.../project --json` (cwd `<checkout-root>`; env isolated HOME/XDG/TMPDIR; fresh fixture copy; direct argv no shell)
- Correctness oracle: doctor exits 2 with empty stdout, stderr containing "profile-unknown-field", bounded wall time and zero project writes. No timing threshold or DoS claim is made from this single-host sample.
- Correctness observed: {"exit":2,"stderrContains":"profile-unknown-field","stdoutBytes":0,"stderrBytes":460,"projectUnchanged":true,"diagnosticExcerpt":"project-doctor: invalid profile <temp>/runs/resource-large-profile-json/rep-4/project/.peritia/profile.json"}
- Raw samples: `[153.383,147.563,148.303,151.122,155.7]`
- Summary: p50=151.122, p95=155.237, min=147.563, max=155.7, mean=151.214, count=5
- Facts: `{"exit":2,"stderrContains":"profile-unknown-field","stdoutBytes":0,"stderrBytes":460,"projectUnchanged":true,"diagnosticExcerpt":"project-doctor: invalid profile <temp>/runs/resource-large-profile-json/rep-4/project/.peritia/profile.json"}`
- Notes: 2 MiB profile JSON with unknown padding field exits 2 with profile-unknown-field; no timing threshold or denial-of-service guarantee is inferred from one host.
- Advisory budgets: `advisory-budget-resource-reliability`

### `resource-permission-profile` — Permission-denied profile diagnostic (EACCES), exit 2 and duration

- Area: `resources`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node bin/peritia.mjs doctor --project <temp>/.../project --json` (cwd `<checkout-root>`; env isolated HOME/XDG/TMPDIR; fresh fixture copy; direct argv no shell; profile chmod 000 before measurement, restored before cleanup)
- Correctness oracle: doctor exits 2 with empty stdout, stderr containing "EACCES", bounded wall time and zero project writes. 
- Correctness observed: {"exit":2,"stderrContains":"EACCES","stdoutBytes":0,"stderrBytes":386,"projectUnchanged":true,"diagnosticExcerpt":"project-doctor: cannot read profile <temp>/runs/resource-permission-profile/rep-4/project/.peritia/profile.json: EACCES; run 'peritia init --project <temp>/runs/resource-permission-profile/rep-4/project' to create .peritia/profile.json"}
- Raw samples: `[137.249,152.931,150.652,146.594,146.879]`
- Summary: p50=146.879, p95=152.475, min=137.249, max=152.931, mean=146.861, count=5
- Facts: `{"exit":2,"stderrContains":"EACCES","stdoutBytes":0,"stderrBytes":386,"projectUnchanged":true,"diagnosticExcerpt":"project-doctor: cannot read profile <temp>/runs/resource-permission-profile/rep-4/project/.peritia/profile.json: EACCES; run 'peritia init --project <temp>/runs/resource-permission-profile/rep-4/project' to create .peritia/profile.json"}`
- Notes: Profile chmod 000 exits 2 with EACCES diagnostic and empty stdout; mode restored before cleanup; zero project writes.
- Advisory budgets: `advisory-budget-resource-reliability`

### `resource-large-path-tree` — Large path tree (100 skill directories) bounded scan, exit 0 and duration

- Area: `resources`; status: **measured**; temperature: `warm`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node bin/peritia.mjs skill lint --root <temp>/templates/large-skill-tree` (cwd `<checkout-root>`; env isolated HOME/XDG/TMPDIR; prepared 100-skill fixture; direct argv no shell)
- Correctness oracle: skill lint over 100 generated skill directories exits 0, prints 'Scanned 100 SKILL.md' and 'All clear.'; non-fatal git not-a-repository probe stderr is recorded; bounded completion, no DoS claim.
- Correctness observed: {"exit":0,"scannedSkills":100,"stdoutBytes":49,"stderrBytes":79,"stderrNote":"validate-skills git probe prints a non-fatal not-a-git-repository line for a temp root outside git; exit remains 0","stderrExcerpt":"fatal: não é um repositório git (ou qualquer um dos diretórios pais): .git"}
- Raw samples: `[167.895,93.843,91.84,95.919,95.251]`
- Summary: p50=95.251, p95=153.5, min=91.84, max=167.895, mean=108.95, count=5
- Facts: `{"exit":0,"scannedSkills":100,"stdoutBytes":49,"stderrBytes":79,"stderrNote":"validate-skills git probe prints a non-fatal not-a-git-repository line for a temp root outside git; exit remains 0","stderrExcerpt":"fatal: não é um repositório git (ou qualquer um dos diretórios pais): .git","fixtureDigest":"sha256:000dc9d7a0a12631911d417ad285ca7bb708d4133122833aaa2543b4abec86f5","fixtureFiles":300,"fixtureBytes":1834600}`
- Notes: 100 skill directories / 300 files; validate-skills git probe emits a non-fatal not-a-git-repository line for the temp root outside git while exiting 0; bounded scan observed only on this host, no denial-of-service guarantee.
- Advisory budgets: `advisory-budget-resource-reliability`

### `dev-check-catalog` — Catalog validation command duration (node scripts/check-catalog.mjs)

- Area: `developer-feedback`; status: **measured**; temperature: `warm`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node scripts/check-catalog.mjs` (cwd `<checkout-root>`; env isolated HOME/TMPDIR; direct argv no shell)
- Correctness oracle: check-catalog exits 0 with output 'ok check catalog — 14 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings'.
- Correctness observed: {"exit":0,"stdout":"ok check catalog — 14 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings"}
- Raw samples: `[43.189,27.195,28.835,28.721,28.355]`
- Summary: p50=28.721, p95=40.318, min=27.195, max=43.189, mean=31.259, count=5
- Facts: `{"exit":0,"stdout":"ok check catalog — 14 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings"}`
- Notes: Existing package scripts/tests measured as-is on one host; no new runner/dependency/policy/CI change and no arbitrary threshold/ratchet; single-host sample with outliers retained.
- Advisory budgets: `advisory-budget-developer-feedback`

### `dev-lint` — Package lint script duration (npm run --silent lint)

- Area: `developer-feedback`; status: **measured**; temperature: `warm`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `npm run --silent lint` (cwd `<checkout-root>`; env isolated HOME/TMPDIR; Node 24 bin first in PATH; npm invokes existing lint script)
- Correctness oracle: npm run --silent lint exits 0, prints 'Scanned 18 SKILL.md across 1 roots.' and 'All clear.'
- Correctness observed: {"exit":0,"scanned":18,"stdout":"Scanned 18 SKILL.md across 1 roots.\n\nAll clear."}
- Raw samples: `[477.135,168.314,154.486,160.89,154.898]`
- Summary: p50=160.89, p95=415.371, min=154.486, max=477.135, mean=223.145, count=5
- Facts: `{"exit":0,"scanned":18,"stdout":"Scanned 18 SKILL.md across 1 roots.\n\nAll clear."}`
- Notes: Existing package scripts/tests measured as-is on one host; no new runner/dependency/policy/CI change and no arbitrary threshold/ratchet; single-host sample with outliers retained.
- Advisory budgets: `advisory-budget-developer-feedback`

### `dev-typecheck` — TypeScript typecheck duration (npx tsc --noEmit)

- Area: `developer-feedback`; status: **measured**; temperature: `warm`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `npx tsc --noEmit` (cwd `<checkout-root>`; env isolated HOME/TMPDIR; Node 24 bin first in PATH; pinned typescript 7.0.2 from local node_modules)
- Correctness oracle: npx tsc --noEmit exits 0 with empty stdout and stderr (TypeScript 7.0.2).
- Correctness observed: {"exit":0,"stdoutBytes":0,"stderrBytes":0,"typescript":"7.0.2"}
- Raw samples: `[388.95,240.58,243.588,257.056,250.311]`
- Summary: p50=250.311, p95=362.571, min=240.58, max=388.95, mean=276.097, count=5
- Facts: `{"exit":0,"stdoutBytes":0,"stderrBytes":0,"typescript":"7.0.2"}`
- Notes: Existing package scripts/tests measured as-is on one host; no new runner/dependency/policy/CI change and no arbitrary threshold/ratchet; single-host sample with outliers retained.
- Advisory budgets: `advisory-budget-developer-feedback`

### `dev-boundaries` — Architecture boundaries duration (npm run --silent boundaries)

- Area: `developer-feedback`; status: **measured**; temperature: `warm`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `npm run --silent boundaries` (cwd `<checkout-root>`; env isolated HOME/TMPDIR; Node 24 bin first in PATH; pinned dependency-cruiser 18.9.1 from local node_modules)
- Correctness oracle: npm run --silent boundaries exits 0 with 'no dependency violations found (127 modules, 380 dependencies cruised)'.
- Correctness observed: {"exit":0,"modules":127,"dependencies":380,"output":"✔ no dependency violations found (127 modules, 380 dependencies cruised)"}
- Raw samples: `[630.375,484.139,483.638,484.058,474.733]`
- Summary: p50=484.058, p95=601.128, min=474.733, max=630.375, mean=511.389, count=5
- Facts: `{"exit":0,"modules":127,"dependencies":380,"output":"✔ no dependency violations found (127 modules, 380 dependencies cruised)"}`
- Notes: Existing package scripts/tests measured as-is on one host; no new runner/dependency/policy/CI change and no arbitrary threshold/ratchet; single-host sample with outliers retained.
- Advisory budgets: `advisory-budget-developer-feedback`

### `dev-lib-tests` — Repository library test suite duration (node --test scripts/lib/*.test.mjs)

- Area: `developer-feedback`; status: **measured**; temperature: `warm`; repetitions: 3; sampleCount: 3; units: `ms`
- Commands / env:
  - `node --test scripts/lib/*.test.mjs` (cwd `<checkout-root>`; env isolated HOME/TMPDIR; shell glob equivalent passed as sorted explicit direct argv; no shell)
- Correctness oracle: node --test scripts/lib/*.test.mjs exits 0 with tests >= 500, pass == tests, fail 0 (subject baseline 528 tests over 39 test files before adding SPEC-0185 test).
- Correctness observed: {"exit":0,"testFiles":39,"tests":528,"pass":528,"fail":0}
- Raw samples: `[51152.23,51214.113,51138.772]`
- Summary: p50=51152.23, p95=51207.925, min=51138.772, max=51214.113, mean=51168.372, count=3
- Facts: `{"exit":0,"testFiles":39,"tests":528,"pass":528,"fail":0,"repetitionNote":"3 repetitions for a long suite (~51s each at subject base); single-host sample, not a benchmark"}`
- Notes: Baseline measured at frozen subject base before adding the SPEC-0185 test file; 528 tests over 39 test files; 3 repetitions because each run is ~51s; single-host sample, not a benchmark.
- Advisory budgets: `advisory-budget-developer-feedback`

### `dev-archive-size` — Package/archive size from package release build

- Area: `developer-feedback`; status: **measured**; temperature: `cold`; repetitions: 3; sampleCount: 3; units: `bytes`
- Commands / env:
  - `node scripts/release-archive.mjs build --tag v1.0.0 --source-commit 846ddb3a305ad586c1491034f1df650654c0201e --out <temp>/dev-archive/peritia-v1.0.0.tar.gz --json` (cwd `<checkout-root>`; env isolated HOME/TMPDIR; direct argv no shell)
- Correctness oracle: Each package release-archive build exits 0, matches the frozen subject archive SHA-256 and size, package agent-skills@1.0.0, 217 manifest entries.
- Correctness observed: {"exit":0,"archiveBytes":555460,"sha256":"cfb58e26936dfc8c8f257baf73c51a0b2851aaae424aee615d14efdd84850518","entries":217}
- Raw samples: `[555460,555460,555460]`
- Summary: p50=555460, p95=555460, min=555460, max=555460, mean=555460, count=3
- Facts: `{"exit":0,"archiveBytes":555460,"sha256":"cfb58e26936dfc8c8f257baf73c51a0b2851aaae424aee615d14efdd84850518","entries":217,"packageName":"agent-skills","packageVersion":"1.0.0"}`
- Notes: Package/archive size from explicit release build matches frozen subject archive SHA-256 and bytes; compressed bytes vary across Node/zlib/platform.
- Advisory budgets: `advisory-budget-developer-feedback`

### `dev-npm-ci-cold` — Cold pinned npm ci offline duration (existing locked dev tooling)

- Area: `developer-feedback`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `npm ci --offline --ignore-scripts --no-audit --no-fund` (cwd `<checkout-root>`; env inherited HOME for local offline npm cache (no network); isolated TMPDIR; Node 24 bin first in PATH; node_modules removed before each sample)
- Correctness oracle: Each cold npm ci exits 0, reports added 51 packages from the existing local offline cache with no network, leaves node_modules/.bin/tsc present, and does not modify package-lock.json.
- Correctness observed: {"exit":0,"packages":51,"offline":true,"network":false,"lockfileChanged":false}
- Raw samples: `[628.163,753.169,644.143,530.516,494.851]`
- Summary: p50=628.163, p95=731.364, min=494.851, max=753.169, mean=610.168, count=5
- Facts: `{"exit":0,"packages":51,"offline":true,"network":false,"lockfileChanged":false}`
- Notes: Pinned npm ci uses existing local offline npm cache (no network), removes/reinstalls gitignored node_modules per sample and leaves it installed for later gates; package-lock.json unchanged.
- Advisory budgets: `advisory-budget-developer-feedback`

### `verification-collector-check-evidence` — Evidence collector full audit duration (node scripts/check-evidence.mjs)

- Area: `verification-collector`; status: **measured**; temperature: `warm`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node scripts/check-evidence.mjs` (cwd `<checkout-root>`; env inherited HOME (read-only local eval store at ~/.local/share/opencode/evals/runs); Node 24 bin first in PATH; read-only)
- Correctness oracle: check-evidence exits 0 with '6 documents, 0 errors, 0 warnings' and current detector cf2e2e319d975a5b; read-only audit of existing evidence documents.
- Correctness observed: {"exit":0,"documents":6,"errors":0,"warnings":0,"detector":"cf2e2e319d975a5b"}
- Raw samples: `[461.121,70.716,69.479,65.399,64.188]`
- Summary: p50=69.479, p95=383.04, min=64.188, max=461.121, mean=146.181, count=5
- Facts: `{"exit":0,"documents":6,"errors":0,"warnings":0,"detector":"cf2e2e319d975a5b","readOnly":true,"incrementalRevalidation":false}`
- Notes: Read-only full evidence document audit using inherited HOME for the local eval store (~/.local/share/opencode/evals/runs); 6 documents, 0 errors, 0 warnings; no incremental revalidation measured.
- Advisory budgets: `advisory-budget-developer-feedback`

### `reliability-activation-flow` — Reliability flow: apply, repeat no-op, drift refusal, repaired rollback, repeat no-op

- Area: `reliability`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node bin/peritia.mjs activation apply --project <temp>/.../project --plan-digest <sha256-digest> --yes --created-at 2026-12-18T00:00:00.000Z --json` (cwd `<checkout-root>`; env fresh isolated HOME/XDG/TMPDIR per sample; digest computed untimed; direct argv no shell)
  - `node bin/peritia.mjs activation rollback --project <temp>/.../project --created-at 2026-12-18T00:00:02.000Z --json` (cwd `<checkout-root>`; env same isolated HOME/XDG/TMPDIR; drift injected untimed before refusal; direct argv no shell)
  - `node bin/peritia.mjs activation rollback --project <temp>/.../project --created-at 2026-12-18T00:00:03.000Z --json` (cwd `<checkout-root>`; env same isolated HOME/XDG/TMPDIR; target repaired untimed before rollback; direct argv no shell)
- Correctness oracle: Each flow observes exact exits/statuses: apply 0/applied, repeat apply 0/noop, drift rollback 1/refused with rollback-drift and other targets untouched, repaired rollback 0/rolled_back with all symlinks removed, repeat rollback 0/noop; no false green.
- Correctness observed: {"steps":[{"step":"apply","exit":0,"status":"applied"},{"step":"repeat-apply","exit":0,"status":"noop"},{"step":"drift-rollback-refusal","exit":1,"status":"refused","code":"rollback-drift"},{"step":"repaired-rollback","exit":0,"status":"rolled_back"},{"step":"repeat-rollback","exit":0,"status":"noop"}],"noFalseGreen":true}
- Raw samples: `[766.595,829.281,828.588,892.198,762.118]`
- Summary: p50=828.588, p95=879.615, min=762.118, max=892.198, mean=815.756, count=5
- Facts: `{"steps":[{"step":"apply","exit":0,"status":"applied"},{"step":"repeat-apply","exit":0,"status":"noop"},{"step":"drift-rollback-refusal","exit":1,"status":"refused","code":"rollback-drift"},{"step":"repaired-rollback","exit":0,"status":"rolled_back"},{"step":"repeat-rollback","exit":0,"status":"noop"}],"noFalseGreen":true,"rawSampleScope":"sum of five activation CLI command wall times per repetition"}`
- Notes: Flow oracle asserts apply applied, repeat apply noop, drift rollback refused exit 1 with other targets untouched, repaired rollback rolled_back exit 0, repeat rollback noop exit 0; no false green.
- Advisory budgets: `advisory-budget-resource-reliability`

### `reliability-exact-exits` — Reliability exact exit/diagnostic contract across usage, refusal, success and failure

- Area: `reliability`; status: **measured**; temperature: `cold`; repetitions: 5; sampleCount: 5; units: `ms`
- Commands / env:
  - `node bin/peritia.mjs --wat` (cwd `<checkout-root>`; env isolated HOME/TMPDIR; direct argv no shell)
  - `node bin/peritia.mjs doctor --project <temp>/.../missing --json` (cwd `<checkout-root>`; env isolated HOME/TMPDIR; missing-profile fixture)
  - `node bin/peritia.mjs activation apply --project <temp>/.../project --plan-digest sha256:00...00 --yes --json` (cwd `<checkout-root>`; env isolated HOME/TMPDIR; wrong digest refusal)
  - `node bin/peritia.mjs activation apply --project <temp>/.../project --json` (cwd `<checkout-root>`; env isolated HOME/TMPDIR; missing required digest/approval refusal)
  - `node bin/peritia.mjs implementation receipt --receipt <temp>/frozen-receipts/valid.receipt.json --context <temp>/frozen-receipts/valid.context.json --json` (cwd `<checkout-root>`; env isolated HOME/TMPDIR; frozen fixture)
  - `node bin/peritia.mjs implementation receipt --receipt <temp>/frozen-receipts/stale.receipt.json --context <temp>/frozen-receipts/stale.context.json --json` (cwd `<checkout-root>`; env isolated HOME/TMPDIR; frozen fixture)
  - `node bin/peritia.mjs spec check --help` (cwd `<checkout-root>`; env isolated HOME/TMPDIR; read-only help)
- Correctness oracle: Exact exits: unknown command 2, missing profile doctor 2, wrong plan digest apply 1, missing required apply digest/approval refusal 1, valid receipt 0, stale receipt 1, spec-check help 0; no false green and zero writes on refusals.
- Correctness observed: {"outcomes":[{"name":"unknown-command","exit":2,"expected":2},{"name":"missing-profile-doctor","exit":2,"expected":2},{"name":"apply-wrong-digest","exit":1,"expected":1},{"name":"apply-missing-required","exit":1,"expected":1},{"name":"receipt-valid","exit":0,"expected":0},{"name":"receipt-invalid","exit":1,"expected":1},{"name":"spec-check-help","exit":0,"expected":0}],"noFalseGreen":true}
- Raw samples: `[763.668,704.807,697.621,708.295,702.243]`
- Summary: p50=704.807, p95=752.593, min=697.621, max=763.668, mean=715.327, count=5
- Facts: `{"outcomes":[{"name":"unknown-command","exit":2,"expected":2},{"name":"missing-profile-doctor","exit":2,"expected":2},{"name":"apply-wrong-digest","exit":1,"expected":1},{"name":"apply-missing-required","exit":1,"expected":1},{"name":"receipt-valid","exit":0,"expected":0},{"name":"receipt-invalid","exit":1,"expected":1},{"name":"spec-check-help","exit":0,"expected":0}],"noFalseGreen":true,"rawSampleScope":"sum of seven CLI command wall times per repetition"}`
- Notes: Oracle asserts exact exits: unknown command 2, missing-profile doctor 2, wrong-digest apply 1, missing-required apply 1, valid receipt 0, stale receipt 1, spec-check help 0; no false green, refusals write nothing.
- Advisory budgets: `advisory-budget-resource-reliability`

## Unmeasured and unsupported scenarios (honest gaps)

### `cli-memory-peak` — CLI peak memory (explicitly unmeasured)

- Area: `cli-startup`; status: **unmeasured**; owner: #110/#112 (runtime/quality owner)
- Reason: Peak memory was not measured: portable Node 24 spawnSync built-ins expose no per-child peak RSS measurement, and adding a profiler/host-specific tool or dependency is out of scope for this model-free slice. No memory number is invented or claimed.
- Oracle: not measured: no model-free measurement was taken; see reason and owner
- Notes: Wall time and exit/output correctness are measured for CLI scenarios, but memory peak remains explicitly unmeasured with no memory budget.
- Advisory budgets: `advisory-budget-cli-startup`

### `verification-collector-revalidation` — Affected/incremental revalidation and tracked-input reuse (explicitly unmeasured)

- Area: `verification-collector`; status: **unmeasured**; owner: #52/#110 (verification/collector owners)
- Reason: No public CLI command exposes affected/incremental revalidation, tracked-input hashing/reuse counters or partial verification; only full evidence audit and full gates exist. SPEC-0052/#52 coordination is required before such interfaces exist.
- Oracle: not measured: no model-free measurement was taken; see reason and owner
- Notes: Full check-evidence audit is measured as verification-collector-check-evidence; no unsafe speed optimization or new runner/collector was added.
- Advisory budgets: `advisory-budget-developer-feedback`

### `compatibility-platform-linux` — Linux runtime compatibility baseline (explicitly unmeasured)

- Area: `compatibility`; status: **unmeasured**; owner: #110/#112 (CI/quality owners)
- Reason: No Linux host or live GitHub Actions run was observed in this local slice; the repository workflow statically targets ubuntu-24.04 and Node 24, but no Linux timing or runtime correctness sample exists to report. Not inferred from macOS samples.
- Oracle: not measured: no model-free measurement was taken; see reason and owner
- Notes: Static workflow configuration is not a runtime baseline; a future pushed CI run or Linux host must reproduce the protocol before Linux claims are made.
- Advisory budgets: `advisory-budget-resource-reliability`

### `compatibility-platform-windows` — Windows compatibility decision (explicitly unsupported)

- Area: `compatibility`; status: **unsupported**; owner: #112 (architecture/quality owner)
- Reason: Explicit support decision: Windows is unsupported/unclaimed in this slice. Cooperative activation lock/revalidation and evidence target POSIX macOS/Linux local project filesystems, and no Windows runtime or CI testing exists; no Windows support or performance claim is made.
- Oracle: not measured: no model-free measurement was taken; see reason and owner
- Notes: Unsupported is a documented decision, not a measured pass or failure; no Windows binary/platform claim exists.
- Advisory budgets: `advisory-budget-resource-reliability`

### `resource-subprocess-timeout-output-cap` — Subprocess timeout/output-cap resource limit (explicitly unmeasured)

- Area: `resources`; status: **unmeasured**; owner: #110 (orchestration/runtime owner)
- Reason: No public CLI flag exposes configurable subprocess timeout/output-cap limits for direct measurement without fault-injection fixtures; existing runner constants (for example smoke runner timeout/maxBuffer) are tested by existing suites, not benchmarked or claimed as a universal boundary here.
- Oracle: not measured: no model-free measurement was taken; see reason and owner
- Notes: Malformed/large profile inputs and a large skill tree were measured for bounded diagnostics/exit; no denial-of-service guarantee is derived from unmeasured timeout/output-cap behavior.
- Advisory budgets: `advisory-budget-resource-reliability`

## Advisory budgets (advisory-only, human approval required, not CI-enforced)

All entries below have `notEnforced: true`, require human owner approval
before any future numeric target and are **not CI-enforced**; no CI/config/
package/script/policy wiring exists and tests never enforce timing thresholds.

| Budget | Owner | Scope | Approval | notEnforced | Rationale | Measurement prerequisite | Scenario IDs |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `advisory-budget-cli-startup` | maintainer runtime/CLI owner (#110) | Advisory regression review only for cli-cold-* and cli-warm-* p50/p95 wall-time scenario families on the frozen subject; not a pass/fail or CI gate. | pending-human | true | Samples come from one macOS arm64 host and one Node 24 build with small sample counts; no numeric threshold may be proposed as enforced until a human owner approves a margin backed by repeated multi-host data. | Re-run the documented protocol on the target host/Node build, compare raw samples/p50/p95 to this frozen baseline, and record human approval before any numeric target exists. | `cli-cold-version-checkout-small`, `cli-cold-version-checkout-medium`, `cli-cold-version-archive-small`, `cli-cold-version-archive-medium`, `cli-cold-help-checkout-small`, `cli-cold-help-checkout-medium`, `cli-cold-help-archive-small`, `cli-cold-help-archive-medium`, `cli-cold-capability-list-checkout-small`, `cli-cold-capability-list-checkout-medium`, `cli-cold-capability-list-archive-small`, `cli-cold-capability-list-archive-medium`, `cli-cold-doctor-checkout-small`, `cli-cold-doctor-checkout-medium`, `cli-cold-doctor-archive-small`, `cli-cold-doctor-archive-medium`, `cli-cold-activation-plan-checkout-small`, `cli-cold-activation-plan-checkout-medium`, `cli-cold-activation-plan-archive-small`, `cli-cold-activation-plan-archive-medium`, `cli-warm-doctor-checkout-small`, `cli-warm-doctor-archive-small`, `cli-warm-activation-plan-checkout-medium`, `cli-warm-activation-plan-archive-medium`, `cli-memory-peak` |
| `advisory-budget-activation` | activation owner (#109) | Advisory review of activation plan/apply/rollback/doctor/no-op/recovery/concurrent-lock wall time and state bytes; correctness/refusal/recovery semantics remain primary and are never traded for speed. | pending-human | true | Activation timing is a single-host local-filesystem sample including Node startup; fsync/lock latency varies by filesystem/OS and concurrent measurement is deterministic held-lock contention rather than a stress benchmark. | Reproduce on the target filesystem/host and compare correctness/exit/refusal outcomes first; human approval required before any latency or state-byte target. | `activation-plan-latency`, `activation-apply-latency`, `activation-rollback-latency`, `activation-doctor-latency`, `activation-state-bytes`, `activation-repeat-noop`, `activation-recovery-required`, `activation-recovery-verified`, `activation-concurrent-apply-lock-busy`, `activation-concurrent-rollback-lock-busy` |
| `advisory-budget-archive-release` | release owner (#71) | Advisory review of release archive size, build/extract/verify/smoke duration, clean-consumer upgrade/rollback and archive format-version refusal on the frozen subject; no enforced bytes/time threshold. | pending-human | true | Compressed archive bytes and smoke duration depend on Node/zlib/platform and fixture setup; release security and correctness checks are independent of any advisory timing/bytes target. | Re-build and verify on the target platform/Node build, confirm deterministic same-host bytes and smoke correctness, then obtain human owner approval before any numeric target. | `archive-build-size`, `archive-build-duration`, `archive-extract-duration`, `archive-verify-duration`, `archive-smoke-duration`, `compatibility-archive-version-refusal` |
| `advisory-budget-developer-feedback` | pipeline/CI owner (#110) | Advisory review of developer feedback timings (lint, catalog, typecheck, boundaries, library tests, offline npm ci, archive size) and full evidence audit; no blanket latency percentage, coverage floor or CI ratchet. | pending-human | true | Existing commands/scripts are measured as-is; test suite duration is dominated by 528 tests and 3 samples; imposing arbitrary percentages or coverage thresholds without multi-host baseline and human approval is explicitly disallowed. | Repeat on the target runner/host, separate test-count changes from timing changes, and obtain human owner approval before any advisory target becomes a future policy proposal. | `dev-check-catalog`, `dev-lint`, `dev-typecheck`, `dev-boundaries`, `dev-lib-tests`, `dev-archive-size`, `dev-npm-ci-cold`, `verification-collector-check-evidence`, `verification-collector-revalidation` |
| `advisory-budget-resource-reliability` | quality/evidence owner (#112/#65) | Explicitly not-approved advisory review of resource diagnostics, reliability exit/refusal/recovery matrix and compatibility evidence; no denial-of-service, coverage or production-readiness threshold is proposed or enforced. | not-approved | true | Resource bounds were measured only on single-host synthetic fixtures, Windows is unsupported, and no DoS proof exists; reliability correctness is evidenced without any timing threshold, so no numeric budget is approved. | Requires human owner approval plus multi-host/adversarial measurement before any future resource/reliability budget could even be proposed; existing repo policies remain unchanged. | `compatibility-node24-macos`, `compatibility-wrapper-parity`, `compatibility-receipt-fixtures`, `compatibility-spec-contract-fixtures`, `compatibility-implementation-contract-fixtures`, `compatibility-legacy-profile-receipt`, `resource-malformed-profile`, `resource-large-profile-json`, `resource-permission-profile`, `resource-large-path-tree`, `reliability-activation-flow`, `reliability-exact-exits`, `compatibility-platform-linux`, `compatibility-platform-windows`, `resource-subprocess-timeout-output-cap` |

## Honest limits

- Single host local observations only: all samples were collected on one macOS arm64 Apple M4 Max host with Node v24.22.3; no multi-host, multi-CPU, VM or container comparison exists.
- Sample sizes are small (3-7 repetitions per timing scenario) and wall time includes Node process startup, wrapper spawn and OS scheduling noise; p50/p95 are descriptive samples, not confidence intervals; outliers are retained, never deleted.
- Subject commit 846ddb3a305ad586c1491034f1df650654c0201e, tree 30d209fe82187a8699e8ffe10e8a3cfdea7744ce and explicit archive cfb58e26936dfc8c8f257baf73c51a0b2851aaae424aee615d14efdd84850518 (555460 bytes) are frozen; later commits will drift and require a new baseline.
- No Linux runtime baseline was observed; Linux CI is only statically configured (ubuntu-24.04/Node 24); Windows is explicitly unsupported/unclaimed because cooperative activation lock/revalidation and evidence target POSIX macOS/Linux local project filesystems.
- Archive compressed bytes and extraction/smoke timing can vary across Node/zlib builds and platforms even with identical inputs; only same-host deterministic rebuild byte-identity was observed; gzip variation is recorded as a limit, not hidden.
- Peak memory was not measured: portable Node 24 built-ins provide no per-child peak-RSS measurement without extra profiling tools/dependencies; memory remains explicitly unmeasured and no memory budget is claimed.
- No denial-of-service guarantee is made: malformed/large-input diagnostics and archive parser limits were observed on single-host synthetic fixtures only; no adversarial/fuzz/multihost or universal resource-limit proof exists.
- No production certification and no production readiness is claimed; these baselines record observations, correctness outcomes and advisory proposals only and do not certify external outcomes or product behavior.
- No behavioral superiority, model quality or paid-model/network benchmark claim is made; no paid/model/network behavioral draw was executed in this slice.
- No universal performance, regression-prevention ratchet or coverage floor exists; CI/policy/package scripts are unchanged and advisory budgets are not enforced; incremental/affected verification revalidation is unmeasured because no public CLI exposes it.
- Concurrent lock measurement uses a real Node subprocess holder invoking existing activation-io hooks (existing test pattern) plus lock-busy CLI refusals, not a high-contention stress benchmark; hostile same-user TOCTOU remains a documented residual limit.
- Fixture scope is synthetic project/skill/frozen-fixture data under temp HOME/TMPDIR; no real user projects, global settings, network or model were touched, temp workspaces were removed, and isolated HOME was unchanged where asserted.

## Coordination

- **#109:** Activation latency/state/no-op/recovery/concurrent-lock baselines inform activation safety review; correctness/refusal/recovery remains primary and no activation decomposition is in scope.
- **#110:** Developer-feedback, catalog, smoke and future CI integration/job redesign can consume these baselines later; this slice adds no CI gate/job/runner and budgets remain advisory/not enforced.
- **#112:** Quality/platform/fixture/limit facts support later architecture assessment; no full architecture assessment or refactor is performed here.
- **#71:** Release archive size/extract/verify/smoke, upgrade/rollback and format-version refusal baselines inform release/installer work; no archive format or release publication change.
- **#65:** Deterministic evidence validation and honest reporting align with quality/evidence conventions; no new store/dashboard/global metric.
- **#102:** No behavioral-superiority or external-outcome claim is made; paid/model/behavioral draws are absent and remain separate.

## Reproduce and deterministic validation

All observations were produced model-free on Node 24 with existing commands
and temp fixtures under the portable temp root; no new runner or dependency
exists. Typical commands are recorded per scenario above (for example

- `node scripts/release-archive.mjs build --tag v1.0.0 --source-commit 846ddb3a305ad586c1491034f1df650654c0201e --out <temp>/archive/build-0/peritia-v1.0.0.tar.gz --notes <temp>/archive/build-0/notes.md --json`
- `node scripts/check-consumer-smoke.mjs --json`
- `node bin/peritia.mjs doctor --project <temp>/.../project --json`
- `node bin/peritia.mjs activation plan|apply|rollback ...`
- `node scripts/check-catalog.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`
- `node --test scripts/lib/*.test.mjs`, `node scripts/check-evidence.mjs`
- `npm ci --offline --ignore-scripts --no-audit --no-fund`

Fixture digests, env shapes and exact argv are frozen in JSON.

The deterministic validation test is model-free Node builtins only and reads
the JSON, this report and the protocol; it recomputes p50/p95/min/max/mean
from raw samples against the documented linear-interpolation-R7 rule and
tolerance 0.001, validates frozen metadata/required scenario IDs/commands/
sample counts/correctness/nonempty limits/matching counts and advisory-budget
ownership/approval/notEnforced labels, rejects tampered/placeholder/
inconsistent/advisory-enforced fixtures in memory, and never enforces timing
thresholds. The validator also cross-checks every scenario's Markdown summary
table row and detail block against JSON (area/status/temperature/repetitions/
raw samples/summary p50/p95/min/max/mean/units/oracle/observed/notes) and checks
numeric facts such as `facts.testFiles` against narrative oracle/notes counts,
so report/JSON numeric drift fails deterministically.

### Validation and gates observed for this slice

Recorded in `docs/specs/active/SPEC-0185-quality-attribute-baselines.md` Results:

- `node --test scripts/lib/quality-baselines.test.mjs` — red first before evidence (missing evidence file), then green after evidence; post-review correction adds the report/JSON numeric cross-check and drift regression fixture (5 tests passing).
- `node --test scripts/lib/*.test.mjs`, `node scripts/check-catalog.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`, `node scripts/check-evidence.mjs`, and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0185-quality-attribute-baselines.md --base 846ddb3` / `--base HEAD~1` — run after final evidence; see spec Results for exact outputs.

### Correction note (post-review)

Review of commit `ceaaa69` found the `dev-lib-tests` subject baseline text said
"528 tests over 42 files" while `facts.testFiles`/`correctness.observed` recorded
39 top-level `scripts/lib/*.test.mjs` files at base commit `846ddb3` (verified:
39 at base, 40 after adding this slice's test). The oracle and notes now say 39
test files (`facts.testFiles: 39` remains the single source of truth), the stale
"~55s each" repetition note was corrected to the measured ~51s, and the
validator/test now cross-check report/JSON numeric and per-scenario detail
consistency (status, repetitions, raw samples, summaries) plus facts-vs-notes
count agreement, with negative drift fixtures asserting mismatch fails. No
timing threshold is enforced.

