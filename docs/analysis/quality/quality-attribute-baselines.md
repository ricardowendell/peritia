# Model-free quality-attribute baseline protocol (SPEC-0185)

**Status:** active baseline protocol for V2.25.0 / #116 (first bounded slice).
This document defines ONE common, reproducible, model-free protocol over existing
CLI commands, scripts and tests. It does not introduce a new runner, framework,
dashboard, database, service, global metric store, package script, CI job or
dependency. The measured evidence produced with this protocol is in
[`docs/evals/quality-baselines.md`](../../evals/quality-baselines.md) and
machine-readable [`docs/evals/quality-baselines.json`](../../evals/quality-baselines.json),
validated by [`scripts/lib/quality-baselines.test.mjs`](../../../scripts/lib/quality-baselines.test.mjs).

**Non-readiness statement:** This protocol and its baselines are **not production readiness** and are **not a production certification**. They make
**no denial-of-service guarantee**, **no behavioral superiority** claim and no
universal performance claim. Measurements are single-host observations with
small sample counts; advisory budgets are not enforced.

## Frozen subject

Every baseline run freezes the subject before measuring:

- **Spec:** `SPEC-0185` (task `TASK-211`, milestone `V2.25.0`).
- **Commit:** `846ddb3a305ad586c1491034f1df650654c0201e` (subject base; the
  SPEC-0185 slice changes only documentation/evidence and one test, never
  runtime product code).
- **Tree:** `30d209fe82187a8699e8ffe10e8a3cfdea7744ce`.
- **Package:** `agent-skills@1.0.0` (`package.json`, `engines.node >=24`).
- **Explicit release archive:** built model-free from the worktree with
  `node scripts/release-archive.mjs build --tag v1.0.0 --source-commit
  846ddb3a305ad586c1491034f1df650654c0201e --out <temp>/archive/.../peritia-v1.0.0.tar.gz
  --notes <temp>/archive/.../notes.md --json`; filename
  `peritia-v1.0.0.tar.gz`, formatVersion `1`, manifest entries `217`
  (218 tar entries including `release-manifest.json`), decompressed tar bytes
  `2207744`, archive bytes `555460`, SHA-256
  `cfb58e26936dfc8c8f257baf73c51a0b2851aaae424aee615d14efdd84850518`.
  Same-host rebuilds must produce byte-identical bytes/checksum; cross-platform
  compressed-byte identity is not claimed (Node/zlib/platform can change gzip).

If runtime files change later, the commit/tree/archive metadata must be
re-frozen and all raw samples re-measured; old numbers are not reused under a
new subject.

## Tool versions

Record actual observed versions only (never inferred from PATH guesses):

| Tool | Version used in the frozen baseline | Notes |
| --- | --- | --- |
| Node.js | `v24.22.3` | `process.execPath` / `node -v`; satisfies `engines.node >=24` |
| npm | `11.19.1` | used for `npm run --silent lint/boundaries` and `npm ci --offline` |
| npx | `11.19.1` | used for `npx tsc --noEmit` (pinned local TypeScript) |
| TypeScript | `7.0.2` | pinned devDependency in `node_modules` |
| dependency-cruiser | `18.9.1` | pinned devDependency in `node_modules` |
| Python | not used | optional only if relevant; no Python baseline relies on it |

No runtime dependency is added; no lockfile change is permitted.

## Platform and hardware

Record the actual host/OS/architecture/CPU/memory facts from the machine that
ran the protocol:

- platform `darwin`, macOS `27.2.1` (BuildVersion `26B131`), kernel
  `Darwin 27.2.0`, architecture `arm64`.
- CPU `Apple M4 Max`, 14 logical / 14 physical CPUs, memory `38654705664` bytes.
- Hostname as observed; single-host facts are frozen with the evidence.
- **Supported/observed:** Node 24 patch observed above on current macOS arm64.
- **Linux:** no Linux runtime run is observed in this local slice (the CI
  workflow statically targets `ubuntu-24.04`/Node 24 only); Linux runtime
  baselines remain explicitly unmeasured until a Linux host or CI run actually
  executes the protocol.
- **Windows:** explicit decision: **unsupported/unclaimed**; the cooperative
  activation lock/revalidation and evidence conventions target POSIX
  macOS/Linux local project filesystems, and no Windows test exists.

## Fixture identity, creation, digest and cleanup

All fixtures are synthetic and confined to the portable temp root
`os.tmpdir()/peritia-quality-baselines-XXXXXX` with per-sample isolated
`HOME`, `XDG_CONFIG_HOME`, `XDG_DATA_HOME`, `XDG_CACHE_HOME`, `TMPDIR`, `TMP`
and `TEMP`. No real user project, credentials, global host root or personal
configuration is touched.

Each fixture records identity, creation procedure, file count, byte count,
SHA-256 tree digest (sorted relative paths + content/type) and cleanup rule:

| Fixture | Content | Cleanup |
| --- | --- | --- |
| `small-project` | `.peritia/profile.json` v1 core/OpenCode (1 file, 102 bytes) | per-repetition copy removed after sample; workspace removed in `finally` |
| `medium-project` | core + 10 extra indexed skills on 3 hosts + 200 representative source files (201 files) | same |
| `malformed-profile` | truncated malformed JSON profile | same |
| `large-profile-json` | 2 MiB profile JSON with unknown padding field | same |
| `permission-profile` | valid profile chmod `000` at measurement time, restored before cleanup | same |
| `missing-profile` | empty project directory without profile | same |
| `large-skill-tree` | 100 copies of existing `skills/review-code` (300 files) | same |
| `isolated-home-temp-root` | ephemeral isolated HOME/TMPDIR dirs | removed per sample / in `finally` |
| `frozen-implementation-receipts`, `frozen-spec-contracts`, `frozen-implementation-contracts` | existing repository frozen fixture JSON (read-only; copied cases written to temp files) | temp copies removed; repo fixtures unchanged |

A fixture digest is computed before measurement; permission-mode changes and
untimed setup/cleanup are described per scenario. Cleanup is verified by
removing per-repetition directories and the workspace in `finally`.

## Warm and cold definitions

- **Cold:** for CLI scenarios, a fresh Node child process per sample on a
  freshly copied project fixture and fresh isolated `HOME`/`TMPDIR` (fixture
  setup excluded from timing). For archive/feedback scenarios, fresh
  output/extraction/`node_modules` destinations or fresh processes. The OS
  page cache is **not** flushed/dropped (no privileged/host tool); "cold"
  means cold process/fixture state, not emptied page cache.
- **Warm:** for CLI scenarios, a fresh Node child process per sample reusing
  one prepared project fixture and one isolated `HOME`/`TMPDIR` after one
  untimed warm-up invocation; OS page cache warm; there is no persistent
  server or process reuse. Scenarios that repeatedly measure a read-only
  command on a prepared fixture (e.g. large skill tree, dev commands) are
  marked `warm` where applicable; non-timing unmeasured/unsupported scenarios
  use `not-applicable`.

## Timing method, commands and environment

- **Monotonic timing:** each measured command is launched with direct argv
  (`spawnSync`, no shell) from a model-free Node 24 measurement harness and
  timed with `performance.now()` monotonic wall-clock around the child call.
  Wall time includes Node startup and CLI/script wrapper overhead. No
  in-process microbenchmark or hardware-performance claim is made.
- **Exact commands:** every scenario records its `argv`, `cwd` shape
  (`<checkout-root>`, `<extracted-archive-root>`, `<temp>/...`) and environment
  shape. Commands are shown as `node ...`, executed with the observed Node
  24 executable; no network, model or extra dependency is invoked.
- **Environment shape:** isolated `HOME`/`XDG_*`/`TMPDIR`/`TMP`/`TEMP`,
  `NO_COLOR=1`, Node 24 bin directory first in `PATH`, cleared
  `OPENCODE*`/`AI_AGENT`/`GITHUB_TOKEN`/`GH_TOKEN`/`NODE_OPTIONS`/`NODE_PATH`.
  Smoke creates its own isolated HOME/project/temp and cleans it; the
  read-only evidence audit (`check-evidence`) and offline `npm ci` use the
  inherited HOME only for the read-only local eval store and local offline npm
  cache respectively, as recorded per scenario. `npm ci --offline
  --ignore-scripts --no-audit --no-fund` performs no network access, removes
  and reinstalls gitignored `node_modules` from the existing local cache, and
  leaves `package-lock.json` unchanged.
- **No new runner:** the protocol is executed with ordinary existing commands
  plus temporary shell/Node fixtures that are removed after measurement; no
  committed runner/framework/dashboard/global metric/store is added.

## Repetitions, raw samples, quantiles and outliers

- **Repetitions/sample counts:** CLI cold scenarios use 7 repetitions; CLI
  warm and most activation/archive/resource/compatibility/developer-feedback/
  reliability scenarios use 5; activation latency scenarios use 7; the long
  library test suite uses 3 repetitions (~51 s each); `dev-archive-size` uses
  3. Every raw sample is retained in order. At frozen subject base commit
  `846ddb3`, the top-level `scripts/lib/*.test.mjs` glob covers 39 test files
  (528 tests); after adding this slice's validation test it covers 40 files
  (533 tests). The validator cross-checks per-scenario Markdown report
  status/repetitions/raw samples/summaries against JSON and checks narrative
  counts against recorded facts, with a negative drift fixture proving mismatch
  fails; it never enforces timing thresholds.
- **Quantile rule (linear-interpolation-R7):** sort samples ascending; for
  probability `p`, `index = (n - 1) * p`; `p50` uses `p = 0.5`, `p95` uses
  `p = 0.95`; linearly interpolate between `floor(index)` and
  `ceil(index)`. `min`, `max` and arithmetic `mean` are standard. Raw samples
  and summaries are rounded to 3 decimal places; the validation test
  recomputes `p50`/`p95`/`min`/`max`/`mean` from recorded raw samples with an
  explicit tolerance of **0.001**.
- **Outliers/failures:** outliers and noise are retained, never trimmed or
  deleted. A harness oracle mismatch aborts the run rather than silently
  producing numbers. Expected refusals/failures are recorded only where the
  scenario oracle explicitly expects them.

## Independent correctness oracle

Each scenario has an independent oracle separate from timing: expected exit
code, status/JSON fields, symlink/file/state existence or absence, digest
stability, checked output counts/messages, refusal diagnostics, and zero-write
assertions where applicable. `correctness.passed: true` means the oracle
matched (including expected refusals/failures); it never means a refused
command succeeded. Correctness is reported separately from timing and is
always primary.

## Scenario matrix

The matrix covers all eight areas with explicit measured/unmeasured/unsupported
statuses; required scenario IDs are frozen in the deterministic validation
test:

1. **CLI startup (`cli-startup`) — measured plus unmeasured memory:** cold
   `--version`, `--help`, `capability list`, `doctor`, `activation plan`
   (profile resolution) on `small-project` and `medium-project` fixtures from
   the checkout and from the extracted archive, same Node/platform; four warm
   variants; exit/stdout/JSON correctness and stderr empty; `cli-memory-peak`
   explicitly unmeasured (no portable peak-RSS measurement without extra
   tools).
2. **Archive/package (`archive-package`) — measured:** archive build size and
   deterministic same-host rebuild bytes, build time, verified extraction time,
   verification time, clean-consumer smoke duration from extracted archive and
   fresh runtime-only checkout including upgrade/rollback between two temp
   versions and unsupported archive `formatVersion: 999` refusal, no dev
   dependencies/node_modules in smoke.
3. **Activation safety (`activation`) — measured:** plan/apply/rollback/doctor
   latency and correctness, state bytes (backup + journal + receipt), repeat
   apply no-op, interrupted-journal `recovery-required` refusal and verified
   rollback recovery via real SIGKILL termination child using existing
   `activation-io` hooks, and concurrent apply/rollback `lock-busy` refusal
   against a real Node subprocess holding the lock (existing test pattern).
4. **Verification/collector (`verification-collector`) — one measured, one
   explicitly unmeasured:** full `node scripts/check-evidence.mjs` read-only
   audit measured; affected/incremental revalidation and tracked-input reuse
   unmeasured because no public CLI exposes them (#52 coordination).
5. **Public compatibility (`compatibility`) — measured, unmeasured, unsupported:**
   Node 24/macOS observed; wrapper-vs-direct stdout/stderr/exit parity;
   frozen implementation-receipt, spec-contract and implementation-contract
   fixtures; legacy v1 profile + v1 applied receipt/backup without journal;
   archive `formatVersion: 999` refusal/no silent rehash; Linux explicitly
   unmeasured; Windows explicitly unsupported.
6. **Resource limits (`resources`) — measured plus unmeasured timeout/output cap:**
   malformed profile, 2 MiB large profile JSON, permission-denied profile,
   large path tree (100 skill directories) observed diagnostics/exits/time/
   output bytes; subprocess timeout/output-cap explicitly unmeasured with no
   denial-of-service guarantee.
7. **Developer feedback (`developer-feedback`) — measured:** existing
   `npm run --silent lint`, `node scripts/check-catalog.mjs`, `npx tsc --noEmit`,
   `npm run --silent boundaries`, `node --test scripts/lib/*.test.mjs`, cold
   offline pinned `npm ci`, and package/archive size; no new `check:fast`
   command is invented and no arbitrary threshold/ratchet is imposed.
8. **Reliability (`reliability`) — measured:** apply → repeat no-op → drift
   refusal (other targets untouched) → repaired rollback → repeat no-op flow
   and exact-exit matrix (usage/refusal/success/failure), no false green.

Scenarios that cannot be measured model-free with current interfaces are
recorded as `unmeasured` or `unsupported` with reason and owner in the JSON and
markdown evidence; they are never fabricated or silently omitted.

## Advisory budgets policy

- Any proposed budget/target is **advisory-only** documentation/evidence with
  explicit `owner`, `scope`, `rationale`, `measurementPrerequisite`,
  `approvalStatus` (`pending-human` or `not-approved`) and `notEnforced: true`.
- All advisory budgets require **human approval** before any future numeric
  target or policy proposal; none are approved, wired into CI/config/package
  scripts/policy, or enforced by tests/CI. The validation test checks evidence
  consistency and quantile math, **never timing thresholds**.
- No blanket 90% coverage floor or arbitrary latency percentage is imposed;
  existing repository policies/configs/flows remain unchanged.
- Two-part discipline: (1) measurement/correctness first, (2) human owner
  approval on a target host after reproducing the baseline; advisory labels in
  evidence are explicitly **not CI-enforced**.

## Honest limits

- **Single-host, single-OS/Node build:** observations come from one macOS arm64
  host and Node `v24.22.3`; no multi-host, VM, container or CI-runner
  comparison exists.
- **Small samples and timing noise:** 3–7 repetitions are descriptive, not
  confidence intervals; wall time includes Node startup, wrapper spawn and OS
  noise; outliers are retained.
- **Platform coverage:** Linux runtime is unmeasured; Windows is unsupported;
  no universal platform claim is made. Gzip compressed bytes vary across
  Node/zlib/platform; only same-host deterministic rebuild byte identity is
  observed.
- **Memory:** peak memory is unmeasured (no portable built-in per-child
  peak-RSS without extra tooling).
- **No denial-of-service guarantee:** malformed/large-input and archive parser
  limits are single-host fixture observations, not an adversarial/fuzz/DoS
  proof. **No production certification**, no production-readiness claim, no
  external-outcome or behavioral-superiority claim, and no paid/model/network
  behavioral draw is made.
- **No ratchet/runner:** no new runner/framework/dashboard/global metric/store,
  no CI gate or policy change; #110 CI integration, #112 architecture/readiness
  assessment, #71 release/installer work and #65 evidence conventions consume
  these baselines later.

## Coordination

- **#109 (activation):** correctness/refusal/recovery/latency/state baselines
  inform activation safety work; no activation decomposition or redesign here.
- **#110 (CI/catalog/jobs):** developer-feedback, catalog, smoke and future CI
  integration/job redesign can compare against these baselines later; this
  slice adds no CI gate, job, workflow or runner and budgets stay advisory and
  not CI-enforced.
- **#112 (architecture):** platform/fixture/limit facts support a later full
  architecture/readiness assessment; no refactor or assessment expansion occurs
  here.
- **#71 (release):** archive size/extract/verify/smoke, upgrade/rollback and
  format-version refusal baselines inform release/installer work; no archive
  format or publication change.
- **#65 (evidence quality):** deterministic validation and honest reporting
  align with evidence-quality conventions; no new store/dashboard/global
  metric.
- **#102 (outcomes):** no behavioral-superiority or external-outcome claim is
  made; paid/model/behavioral evaluations remain separate and absent here.
