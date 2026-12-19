# Activation domain characterization evidence (SPEC-0193)

Model-free evidence for the `V2.28.0` (#120 slice 1) activation-domain
characterization baseline. No paid/model draw, network call, shell-from-product,
global/personal-root mutation, dependency/lockfile/script/CI/policy change or
production activation/IO/wrapper/test/schema edit was made. All temporary
projects, skills fixtures, isolated `HOME`/`XDG_*`/`TMPDIR` roots and timing
workspaces lived under the system temporary directory and were removed in
`finally`; cleanup was asserted for the characterization fixtures.

Environment observed for this record:

- host `Ricardos-MacBook-Pro.local`, macOS `27.2.1` (Build `26B131`),
  Darwin `27.2.0` arm64 (`Darwin Kernel Version 27.2.0`), Apple M4 Max,
  14 logical CPUs, `38654705664` bytes memory.
- Node `v24.22.3`, npm `11.19.1`, TypeScript `7.0.2` (pinned dev tooling),
  package `agent-skills@1.0.0`, zero runtime dependencies.
- Subject commit `5b7beadef958d6267e056c68e77e7d7172ba083b`
  (`2026-12-19 13:24:47 -0300`), characterization date `2026-12-19`.
- `src/capabilities/profiles/activation.ts`: 3,561 lines, 128,035 bytes,
  SHA-256 `6e84c8b9f2c9daa91cfca08f942d2d0bb34125ab0ef86ccbd43602cf3e61b080`.
- `scripts/lib/activation-io.mjs`: 3,874 lines, 132,460 bytes,
  SHA-256 `2fd814eeaf8d8be18d7a4721565ec1136d5d609a1bce77e97bb3dcf82bf3116b`.

## Frozen artifacts

| Artifact | Facts |
| --- | --- |
| `scripts/lib/fixtures/activation-characterization.json` | schema `activation-characterization`, schemaVersion `1`, 7,372 lines, 256,336 bytes, SHA-256 `c44c5eda2179f4bead12a7eb4ce6b8163842f9968d8c88fc9dacac89de244640` |
| `scripts/lib/activation-characterization.test.mjs` | 1,246 lines, 49,986 bytes, SHA-256 `7dea468d4550d4a5b405330b620f0d4203ace475bc7aaf51aaf9356953ceb73c` |
| `docs/analysis/architecture/activation-characterization.md` | baseline map/export/inventory/failure-seam/coverage record |

The fixture freezes both export surfaces (97 declared exports on the pure
model = 45 runtime + 52 types; 10 runtime exports on the IO adapter), wire
constants/kinds/paths/host roots/key-order descriptors, digest domains,
authority/ordering/timestamp-validation descriptors, pure digest/path/preimage/
apply/journal/reconciliation/recovery/doctor/lock/claim/revalidation/ownership/
rollback snapshots, and isolated CLI output/artifact/filesystem/read-only
snapshots. It contains no generated timestamp, runtime PID, random token or
secret; only fixed fixture timestamps (`2026-12-18T00:00:00.000Z` /
`2026-12-18T00:00:01.000Z`) and fixed paths. CLI snapshots normalize temporary
root prefixes to `<temp>`, digest strings to `<sha256>` and runtime PIDs in
refusal text to `<pid>`, while exact digest constants are frozen in the pure
fixed-input snapshots.

## Exact model-free commands and results

Run from the worktree root on the environment above:

| Command | Result |
| --- | --- |
| `node --test scripts/lib/activation-characterization.test.mjs` | exit 0 — `tests 8`, `pass 8`, `fail 0` |
| `node --test scripts/lib/activation.test.mjs` | exit 0 — `tests 48`, `pass 48`, `fail 0` (existing safety suite unchanged) |
| `node --test scripts/lib/first-run.test.mjs scripts/lib/cli.test.mjs` | exit 0 — `tests 47`, `pass 47`, `fail 0` (existing wrapper/doctor suites unchanged) |
| `node --test scripts/lib/*.test.mjs` | exit 0 — 45 files, `tests 625`, `pass 625`, `fail 0` (`duration_ms 75031.960625`) |
| `npx tsc --noEmit` | exit 0 — `TypeScript: No errors found` |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (134 modules, 404 dependencies cruised)` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `ok docs assurance — 6 documents, 2 SVG diagrams, 4 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 15 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots. All clear.` |
| `node scripts/eval.mjs check --root skills` | exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.` (only pre-existing unverified-target warnings; `No findings.`) |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0193-activation-domain-characterization-baseline.md --base HEAD~1` | exit 0 — `ok ... — contract holds` after the local commit; declared files equal the 5-file diff (see final record below) |

## Coverage map (characterization vs existing safety tests)

Covered by the new model-free characterization test/fixture (8 tests):

- exact baseline file sizes/SHA-256/line counts/imports, declared export names
  and categories, runtime export surfaces and wire constants;
- canonical digest cases, path-safety/source rules, preimage conversion/
  matching/recovery-expectation, six pure apply decisions (create, replace,
  replace-unproven refusal, idempotent repeat, skip-only preserve, stale digest
  refusal) with exact backup/receipt digests and key order;
- journal build/digest/phase digests, strict parser valid/future-version/
  duplicate-target/tampered-digest cases, seven journal assessments, five
  reconciliation cases, recovery verification/required records, failed receipt
  round-trip/tamper/version, target observation classification, six doctor
  summary states;
- lock owner metadata build/parse/version/field validation, 12 lock
  classification cases, 5 claim decisions (including a digest-valid
  `tokenDiffers` claim that asserts token divergence restore/refusal, not
  malformed metadata), 8 path-chain cases, 5 create semantics cases, 9 target
  revalidation cases;
- managed ownership extraction and six rollback plans (apply/noop/drift/missing
  receipt/failed receipt/missing backup) with exact rolled-back receipt digest;
- adapter `resolveCreatedAt` valid/invalid/omitted behavior;
- isolated temporary project + skills fixture running existing
  `capability-profile`, `activation-apply`, `activation-rollback` and
  `project-doctor` scripts with fixed timestamps: normalized JSON outputs,
  artifacts/digests, filesystem shape, repeat no-op byte/snapshot identity,
  refused zero-write checks, and plan/doctor zero-write checks including a
  held live-lock fixture;
- public-hook fault cases: real acquired-lock `lock-busy` refusal with zero
  writes; `beforeWrite` ENOSPC on the first journal write failing closed
  before mutation with failed receipt and verified observed recovery;
  `afterOperation` interruption after operation 1 with reverse compensation,
  failed receipt/journal and verified observed recovery (no target symlinks
  left).

Mapped to existing suites rather than duplicated wholesale:

- `scripts/lib/activation.test.mjs` (48 tests, 4,992 lines): full pure model
  behavior, `activation.ts` source purity/import assertion (lines 211-224),
  fault-injection compensation/receipt failures, malformed/null/unsupported
  state, read-only state path/symlink escapes, temp-collision preservation,
  real `SIGKILL` child termination after backup/between mutations/before
  receipt/during rollback, incomplete-journal refusal, observed rollback/
  prior-ownership finalization, failed-rollback doctor semantics (lines
  3304/3466), real subprocess lock contention, killed-holder stale reclaim,
  concurrent stale reclaimers, transition-guard serialization/restore/cleanup
  races, first-touch state creation races, and release-chain revalidation.
- `scripts/lib/cli.test.mjs`: direct-vs-wrapper parity for help/usage/exit
  codes, apply/rollback JSON/text output and refusals, lock refusal wrapper
  parity, and live-lock plan/doctor read-only behavior.
- `scripts/lib/first-run.test.mjs`: `first-run.ts` purity/import assertion
  (including `./activation.ts`, lines 169-182) and read-only doctor activation
  status for applied/incomplete journal, broken/malformed state, verified
  recovery without a backup, and post-rollback journal state (lines 821,
  923-935, 941, 983); failed-rollback doctor coverage is in
  `activation.test.mjs` (lines 3304/3466), not here.
- `scripts/lib/release-archive.test.mjs`: activation runtime files remain in
  the release allowlist while tests/fixtures are excluded.

Observed-vs-unverified limits (honest):

- No power-loss/filesystem-crash simulation, no forced unsupported
  parent-directory `fsync` error (`EINVAL`/`ENOTSUP`/`ENOSYS`/`EPERM`) on this
  host, no Windows/Linux runtime execution, no NFS/network/cross-user/
  distributed lock, no sandbox/PKI/signature/authority claim, and no defense
  against a hostile same-user process racing the final revalidation-to-
  rename/unlink instant. These remain documented limits, not captured
  guarantees.
- No exhaustive or multi-minute fault/concurrency/large-tree suite was run
  here; the bounded characterization hook cases above are representative and
  existing safety/CLI/doctor suites supply the remaining deterministic fault
  and subprocess coverage.
- Plan/apply outputs depend on absolute skill paths, so normalized CLI
  snapshots use `<temp>`/`<sha256>` placeholders and assert recomputed digest
  relationships, determinism and cross-repeat identity; exact frozen digest
  values live in the fixed `/repo/skills/...` pure snapshots. Text formatter
  goldens are left to existing CLI tests.
- The omitted `--created-at` clock path is non-deterministic and only its ISO
  shape is asserted; deterministic records use fixed `--created-at` values.
- This is deterministic conformance characterization on synthetic temp
  fixtures, not a behavioral outcome, production-readiness, behavioral
  superiority, security-clean-scan or performance-guarantee claim.

## Bounded #116-protocol timing baseline (single host, no threshold)

This is a bounded local observation using the existing #116-style method: one
temporary Node harness outside the repository (removed after the run; no new
script/framework/dependency), `spawnSync(process.execPath, [script, ...args])`
with no shell, fresh Node child per sample, monotonic `performance.now()`
wall-clock around the child (includes Node startup and CLI overhead), fixture
setup excluded from timing, metadata/fixed `--created-at`, isolated
`HOME`/`XDG_CONFIG_HOME`/`XDG_DATA_HOME`/`XDG_CACHE_HOME`/`TMPDIR`/`TMP`/`TEMP`
with `NO_COLOR=1` and cleared model/session env vars, and cleanup in `finally`.
Fixture: the same small temporary project (`profile.json`, `notes.txt`), three
minimal `SKILL.md` files and `skills.index.json` materialized from the frozen
fixture config (not the repository skills tree). OS page cache was not flushed.

Definitions:

- **Cold:** fresh fixture copy + fresh isolated `HOME`/temp per sample. For
  apply/rollback, the prerequisite plan/apply setup was untimed per sample;
  timed work includes the command's own lock/journal/state writes.
- **Warm:** one prepared fixture/HOME after one untimed warm-up invocation,
  then repeated fresh Node child processes on that prepared state.
- **Samples:** 7 per CLI scenario; raw values in milliseconds in execution
  order; median is the middle value; range is `[min, max]`; no threshold,
  pass/fail criterion, outlier trimming or speedup claim.
- Commands (with `<temp>` per sample; `--plan-digest` from the untimed plan
  setup):
  - plan: `node scripts/capability-profile.mjs --project <temp>/project
    --skills <temp>/skills --skills-index <temp>/skills.index.json --json`
  - apply: `node scripts/activation-apply.mjs ... --plan-digest <sha256:...>
    --yes --created-at 2026-12-18T00:00:00.000Z --json`
  - rollback: `node scripts/activation-rollback.mjs ... --created-at
    2026-12-18T00:00:01.000Z --json`
  - doctor: `node scripts/project-doctor.mjs --project <temp>/project
    --skills <temp>/skills --skills-index <temp>/skills.index.json --json`
  - module import (cold-only): `node --input-type=module -e "await
    import(file://.../src/capabilities/profiles/activation.ts); await
    import(file://.../scripts/lib/activation-io.mjs)"`

| Scenario | Raw samples (ms, in order) | Median (ms) | Range (ms) |
| --- | --- | --- | --- |
| `cli-plan-cold` | `118.24, 128.529, 131.754, 125.935, 118.026, 131.779, 128.7` | 128.529 | `[118.026, 131.779]` |
| `cli-plan-warm` | `115.699, 118.147, 133.704, 106.795, 108.691, 116.437, 118.991` | 116.437 | `[106.795, 133.704]` |
| `cli-apply-cold` | `217.752, 177.564, 182.368, 171.282, 176.844, 176.45, 164.493` | 176.844 | `[164.493, 217.752]` |
| `cli-apply-noop-warm` | `112.797, 109.101, 111.293, 109.854, 107.064, 111.945, 131.007` | 111.293 | `[107.064, 131.007]` |
| `cli-rollback-cold` | `151.263, 151.892, 149.635, 152.036, 140.138, 140.816, 155.935` | 151.263 | `[140.138, 155.935]` |
| `cli-rollback-noop-warm` | `99.268, 96.636, 96.223, 105.495, 97.243, 99.585, 103.713` | 99.268 | `[96.223, 105.495]` |
| `cli-doctor-cold` | `107.18, 99.875, 108.285, 105.571, 101.364, 102.154, 99.757` | 102.154 | `[99.757, 108.285]` |
| `cli-doctor-applied-warm` | `91.212, 92.449, 93.067, 88.352, 89.734, 90.033, 91.536` | 91.212 | `[88.352, 93.067]` |
| `module-import-cold` | `90.485, 88.609, 86.044, 85.932, 84.653, 91.05, 85.515` | 86.044 | `[84.653, 91.05]` |

Unmeasured timing scenarios (not claimed): warm module import separate cost
(fresh child import each process; ESM cache is per-process), in-process pure
helper throughput, wrapper-vs-direct timing, large/long-path projects, lock
contention/fault-injection timing, Linux/Windows/other filesystems, network/
virtual filesystems, multi-host or concurrent workloads. Samples are few and
noisy on one host; values include Node startup (~80–100 ms floor observed in
import/doctor ranges) and must not be used as thresholds or general speed
claims. Any later subject change requires re-running measurement.

## Scope and safety confirmation

Only the five declared files changed (analysis, fixture, characterization
test, this evidence page, active spec). No production activation/IO/wrapper/
doctor/first-run code, existing test, schema, package/lockfile/script/CI/
policy/catalog/agent, historical evidence or `docs/README.md` was modified;
no tag/push/global mutation/paid draw occurred.
