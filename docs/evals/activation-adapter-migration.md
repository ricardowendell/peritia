# Activation typed effect adapters and independent differential oracle evidence (SPEC-0199)

Model-free evidence for the `V2.29.0` (#120 slices 3-4) bounded migration of
activation effect implementation from `scripts/lib/activation-io.mjs` into
strict Node 24 erasable TypeScript adapters under
`src/adapters/activation/{observation,state-store,lock,filesystem,executor,recovery}.ts`,
behind a compatibility re-export facade, plus an independent differential
oracle. No paid/model/network draw, schema/version/authority/UX/behavior
change, dependency/package/CI/policy change, global/real-project mutation or
push/tag was made. Every temporary fixture lived under the OS temp directory
and was removed; cleanup was asserted. Only the 15 declared files changed.

Environment observed for this record:

- Subject base commit `c54c2948adba61239779ad535cc71f9d3d63c48d` (`2026-12-19`),
  worktree `SPEC-0199-activation-typed-effect-adapters-and-independent-differential-oracle`;
  host `Ricardos-MacBook-Pro.local`, `Darwin arm64`, kernel release `27.2.0`,
  Node `v24.22.3`, npm `11.19.1`, package version `1.0.0`; pinned
  `typescript@7.0.2`, `@types/node@24.19.5`, `dependency-cruiser@18.9.1`,
  `@swc/core@1.16.31`; runtime `commander@15.1.0` (unchanged).
- Fresh worktree setup used the existing offline command
  `npm ci --ignore-scripts --no-audit --no-fund --silent` (exit 0; no
  package/lockfile change; `node_modules` is ignored and not committed).

## Exact model-free commands and observed results

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/activation-adapter-parity.test.mjs` | exit 0 — `tests 8`, `pass 8`, `fail 0`, `cancelled 0`, `skipped 0` |
| `node --test scripts/lib/activation-characterization.test.mjs` | exit 0 — `tests 8`, `pass 8`, `fail 0` |
| `node --test scripts/lib/activation.test.mjs` | exit 0 — `tests 48`, `pass 48`, `fail 0` (existing safety suite unchanged) |
| `node --test scripts/lib/first-run.test.mjs scripts/lib/cli.test.mjs scripts/lib/release-archive.test.mjs` | exit 0 — `tests 62`, `pass 62`, `fail 0` (with the separate 48-test activation suite, the combined four-file run was `tests 110`, `pass 110`) |
| `node --test scripts/lib/typescript-migration-rules.test.mjs` | exit 0 — `tests 7`, `pass 7`, `fail 0` |
| `node --test scripts/lib/activation-domain-decomposition.test.mjs` | exit 0 — `tests 4`, `pass 4`, `fail 0` (SPEC-0198 capability purity remains green; included in full lib run) |
| `node --test scripts/lib/*.test.mjs` | exit 0 — 50 files, `tests 660`, `pass 660`, `fail 0` (`duration_ms 70407.858916`) |
| `npx tsc --noEmit` | exit 0 — no diagnostics printed (clean typecheck) |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (155 modules, 505 dependencies cruised)` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `6 documents, 2 SVG diagrams, 4 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 15 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots. All clear.` |
| `node scripts/eval.mjs check --root skills` | exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged. No findings.` |
| `node --test scripts/lib/evals/*.test.mjs` | exit 0 — `tests 575`, `pass 575`, `fail 0` |
| `node --test skills/bootstrap-project-harness/scripts/*.test.mjs` | exit 0 — `tests 90`, `pass 90`, `fail 0` |
| `node scripts/check-sensor-parity.mjs` | exit 0 — `2/2 fixtures in parity` (`ok clean`, `ok mixed`) |
| `npm run --silent release:check` | exit 0 — `ok consumer smoke — archive agent-skills@1.0.0 (1); checks 17; isolated HOME unchanged; workspace cleaned` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0199-activation-typed-effect-adapters-and-independent-differential-oracle.md --base HEAD~1` | exit 0 — 0 errors, 1 warning `depends_on-asymmetric` (SPEC-0198 does not list SPEC-0199 in `blocks:`; existing cross-spec record, this slice's diff is exactly the 15 declared files; `--json` reports `ok: true`, `errors: 0`, `warnings: 1`) |
| `git diff --check` | exit 0 — no output |

## Compatibility facade and adapter/module map

`scripts/lib/activation-io.mjs` is now a 28-line, 1,000-byte zero-behavior
re-export facade (no `export class/function/const` declarations; four
re-export clauses). It preserves exactly the 10 existing runtime exports:
classes `ActivationInputError`, `ActivationRevalidationError`; functions
`acquireActivationLock`, `formatApplyText`, `formatRollbackText`,
`readActivationObservation`, `releaseActivationLock`, `resolveCreatedAt`,
`runActivationApply`, `runActivationRollback`. Existing callers, CLIs, tests,
hooks and promise/async contracts import the same path and names; error class
identity is shared through the adapters. Wire fields/order/versions/digests,
authority preconditions, refusal reasons, ordering and CLI/help/output are
unchanged.

Legacy baseline (pre-migration, preserved in the frozen fixture historical
section): `scripts/lib/activation-io.mjs` 3,874 lines / 132,460 bytes /
SHA-256 `2fd814eeaf8d8be18d7a4721565ec1136d5d609a1bce77e97bb3dcf82bf3116b`,
10 exports, 7 import specifiers.

Current adapter/facade files (line counts measured with `wc -l`; bytes and
SHA-256 from file bytes):

| Module | Lines / bytes / SHA-256 | Import specifiers | Responsibility (bounded effects) |
| --- | --- | --- | --- |
| `scripts/lib/activation-io.mjs` (facade) | 28 / 1,000 / `3d53507af903cc0d085e84a11efcf755d1f10a8beb1b32ab80593a2f3537ab26` | `../../src/adapters/activation/executor.ts`, `.../filesystem.ts`, `.../lock.ts`, `.../observation.ts` | Compatibility re-exports only; owns no behavior |
| `src/adapters/activation/filesystem.ts` | 474 / 14,278 / `1d96dab517471244dfe2054d64dc30aa7adb05cf621cdf68acad2f705bce31cb` | `../../capabilities/profiles/activation.ts`, `node:fs`, `node:path` | Errors, project resolution, containment directory chains, lstat/realpath ancestor observation, immediate path/target revalidation, non-colliding temp paths and exclusive/atomic symlink writes |
| `src/adapters/activation/observation.ts` | 517 / 15,888 / `93f094cce1d5d2da747b1731ef4a5921023ac150ba4c4557a4286f1a4476ef2f` | activation barrel, profiles model/resolver, `./filesystem.ts`, `./state-store.ts`, `node:crypto`, `node:fs`, `node:path`, `node:url` | Read-only project/profile/skills index/skill digests/prior-state reads and project-local target/recovery observations (symlink/dir/file/missing/unknown/unreadable) |
| `src/adapters/activation/state-store.ts` | 192 / 5,952 / `978ae1f002d0c7aab7c347126abd7f3801127127f0462b5b4ececd7eca4d1869` | activation barrel, `./filesystem.ts`, `node:fs`, `node:path` | State paths, state-directory ensure, same-directory exclusive temp + file fsync + close + revalidate + atomic rename + parent-dir fsync with unsupported reporting |
| `src/adapters/activation/lock.ts` | 1,184 / 40,891 / `02dde24e9b7d5de9e0aff1394b602a066e7367b2529fde5ef2c161f3071583e6` | activation barrel, profiles model, `./filesystem.ts`, `node:crypto`, `node:fs`, `node:os`, `node:path` | Cooperative exclusive lock/owner metadata, transition guard, PID liveness observation, atomic stale-owner claim/recheck/restore no-clobber and own-token release |
| `src/adapters/activation/recovery.ts` | 866 / 28,749 / `047928eaee1a7c51650fc14f266105dda0c426e5dad2877ac50e9d55176cfbee` | activation barrel, profiles model, `./filesystem.ts`, `./observation.ts`, `./state-store.ts`, `node:fs`, `node:path` | Verified compensation (applied/rollback), journal reconciliation verification, rollback postimage safety diagnostics and interrupted-journal recovery orchestration |
| `src/adapters/activation/executor.ts` | 1,504 / 50,393 / `cd306850cd0dbba717ad911d708c27618f6740af90f3fcb9052f02a8dc6ee5cf` | activation barrel, profiles model/resolver, `./filesystem.ts`, `./lock.ts`, `./observation.ts`, `./recovery.ts`, `./state-store.ts`, `node:fs`, `node:path` | Apply/rollback orchestration, result envelopes, `resolveCreatedAt` and deterministic text formatters |

Adapter total = 4,737 lines / 156,151 bytes; with facade = 4,765 lines /
157,151 bytes. The effect import graph is acyclic and every adapter imports
only the pure activation barrel/model/resolver plus allowed Node built-ins
(`crypto`, `fs`, `os`, `path`, `url`); there are no imports of scripts, bin,
CLI, skills, eval lab, network, child_process or package dependencies.
Storage/target/revalidation logic is not shared with `evidence-store-io`,
`evidence-contract`, `review-collector` or any evidence module (separate
`.peritia/activation/` state paths and contracts unchanged).

## Boundary rules and positive/negative evidence

`.dependency-cruiser.mjs` now has **12 strict `error` rules** (11 before this
slice: 9 SPEC-0192 baseline rules plus `capability-purity` and
`cli-library-confinement`): it adds `adapter-purity` for `src/adapters/` with
`to.pathNot` allowing `src/adapters/`, `src/capabilities/`, `src/kernel/`,
`crypto`/`node:crypto`, `fs`/`node:fs`, `os`/`node:os`, `path`/`node:path`
and `url`/`node:url`. `capability-purity` remains exactly as delivered by
SPEC-0198 (capabilities may not import adapters/effects/scripts/CLI/skills).
All existing rule names, debt exceptions with `Removal note:`, options and
capability purity are preserved.

Evidence from
`scripts/lib/activation-adapter-parity.test.mjs` (pinned local
`node_modules/dependency-cruiser/bin/dependency-cruiser.mjs`, no npx/network,
temp fixtures removed/asserted):

- Positive fixture: adapter importing a pure capability module, `model.ts`,
  a kernel module, `node:crypto`, `node:fs` and `node:path`, plus a second
  adapter importing the first → exit 0, `no dependency violations found`.
- Negative fixtures with resolved edges and `error adapter-purity`:
  adapter → `scripts/lib/domain.mjs`, adapter → `src/cli/errors.ts`, adapter →
  `skills/example/scripts/helper.mjs` (also reports
  `repo-runtime-no-skills`), adapter → `scripts/lib/evals/lab.mjs`, adapter →
  `node:http` (`→ http`).
- Negative capability purity fixture: capability → `src/adapters/activation/shared.ts`
  reports `error capability-purity` (resolved edge).
- `scripts/lib/typescript-migration-rules.test.mjs` updated its approved
  layout allow check to include `src/adapters/**`, and pins all 12 required
  rules in `EXPECTED_RULES` (9 SPEC-0192 baseline rules + `capability-purity`
  + `cli-library-confinement` + `adapter-purity`) plus the 11 baseline
  typed modules; 7/7 pass. Existing
  `activation-domain-decomposition.test.mjs` capability boundary fixtures
  remain 4/4 green.

## Independent differential oracle and old/base-vs-new comparison

`scripts/lib/activation-adapter-parity.test.mjs` (8 tests, model-free,
isolated temp fixtures, cleanup asserted) contains:

1. A test-owned independent observer/facts builder and independent canonical
   JSON SHA-256 digest implementation (recomputed for every receipt, backup,
   journal, postimage and rollback record; also checked against the pure
   `activationDigest`) and fresh-plan comparison against the pure
   `resolveCapabilityProfile` result.
2. Frozen normalized exit/stdout/stderr/JSON/artifact/filesystem snapshots
   for plan, apply, repeat apply no-op, doctor fresh/applied, rollback, repeat
   rollback no-op, refused wrong digest/no-yes/missing receipt, corrupt and
   future-version state, stale receipt mismatch, drift, unsafe state path,
   unmanaged preserve/conflict, ENOSPC/EACCES before mutation, mid-apply
   interruption, compensation failure, partial rollback restoration failure,
   parent swap/symlink escape, real SIGKILL child interruption + stale lock
   reclaim, and real concurrent lock-holder subprocess lock-busy refusals.
3. Boundary positive/negative fixtures using the pinned dependency-cruiser
   binary.

Old/base-vs-new differential method (model-free; temp sources only, no
permanent CI/git-history dependence): `git archive c54c294 | tar -x -C
<temp>/base` extracted the base commit source, the same parity test was copied
into that temp tree, and the 7 behavior tests were run there with
`node --test --test-name-pattern "independent plan oracle|refused, missing|corrupt, incompatible|injected ENOSPC|parent swap|real subprocess SIGKILL|concurrent holder"
scripts/lib/activation-adapter-parity.test.mjs` (base has no `adapter-purity`
rule, so the 8th boundary test is new-only). Base result: 7/7 pass. Migrated
worktree result: the same 7 behavior tests 7/7 pass (plus the boundary test,
8/8 total). Both sides emitted the same normalized snapshot payload:
**126,838 bytes, SHA-256
`742d1feb14877d19ba2687cb8e8e2b900965776ec0f6b4c25cc42147175a05bc`,
byte-identical** (`cmp` 0 differences). The snapshots are frozen inline in
the permanent test, so CI does not depend on git history; temp base tree and
harness files were removed after the run.

## Bounded #116-protocol raw timing baseline (single host, no threshold)

Method follows the existing #116-style bounded local observation (matching
the earlier activation-characterization method): one temporary Node harness
outside the repository (removed after the run; no new script/framework/
dependency), `spawnSync(process.execPath, [script, ...args])` with no shell,
fresh Node child per sample, monotonic `performance.now()` wall-clock around
the child (includes Node startup and CLI overhead), fixture setup excluded
from timing, metadata/fixed `--created-at`, isolated
`HOME`/`XDG_CONFIG_HOME`/`XDG_DATA_HOME`/`XDG_CACHE_HOME`/`TMPDIR`/`TMP`/
`TEMP` with `NO_COLOR=1` and cleared model/session env vars, and temp cleanup
in `finally`. Fixture: the same small temporary project/skills/index as the
frozen characterization CLI fixture (three minimal `SKILL.md` files, profile
`extends: ["core"]`, isolated temp dirs), not the repository skills tree. OS
page cache was not flushed.

Definitions: **cold** = fresh fixture copy + fresh isolated HOME/temp per
sample; for apply/rollback the prerequisite plan/apply setup was untimed per
sample. **Warm** = one prepared fixture/HOME after one untimed warm-up
invocation, then repeated fresh Node child processes on that prepared state.
**Samples** = 7 per scenario, raw milliseconds in execution order; median is
the middle value; range is `[min, max]`; no threshold, pass/fail criterion,
outlier trimming or speedup claim. Environment: host `Ricardos-MacBook-Pro.local`,
Darwin `arm64` kernel `27.2.0`, Node `v24.22.3`, npm `11.19.1`,
`typescript@7.0.2`, `@types/node@24.19.5`, `dependency-cruiser@18.9.1`,
`@swc/core@1.16.31`, `commander@15.1.0`.

| Scenario | Raw samples (ms, in order) | Median (ms) | Range (ms) |
| --- | --- | --- | --- |
| `cli-plan-cold` | `99.217, 96.264, 97.403, 95.388, 92.898, 93.643, 93.5` | 95.388 | `[92.898, 99.217]` |
| `cli-plan-warm` | `87.491, 85.083, 84.788, 85.52, 84.494, 86.302, 85.028` | 85.083 | `[84.494, 87.491]` |
| `cli-apply-cold` | `158.495, 153.912, 147.358, 147.323, 151.369, 154.67, 153.7` | 153.7 | `[147.323, 158.495]` |
| `cli-apply-noop-warm` | `97.464, 96.469, 95.638, 95.314, 96.133, 96.986, 99.194` | 96.469 | `[95.314, 99.194]` |
| `cli-rollback-cold` | `147.234, 147.858, 148.884, 139.871, 144.82, 136.232, 142.561` | 144.82 | `[136.232, 148.884]` |
| `cli-rollback-noop-warm` | `93.432, 114.625, 94.73, 94.083, 94.942, 94.85, 93.63` | 94.73 | `[93.432, 114.625]` |
| `cli-doctor-cold` | `94.987, 88.638, 88.809, 87.224, 93.5, 91.066, 99.996` | 91.066 | `[87.224, 99.996]` |
| `cli-doctor-applied-warm` | `95.427, 83.565, 83.316, 81.058, 81.725, 82.882, 82.904` | 82.904 | `[81.058, 95.427]` |
| `module-import-cold` | `90.742, 77.086, 84.856, 87.655, 78.207, 80.04, 78.112` | 80.04 | `[77.086, 90.742]` |

Unmeasured timing scenarios (not claimed): warm module import separate cost,
in-process adapter throughput, wrapper-vs-direct timing, large/long-path
projects, lock contention/fault timing, Linux/Windows/other filesystems,
network/virtual filesystems, multi-host/concurrent workloads. Samples are few
and noisy on one host, include Node startup (~77–100 ms floor observed in
import/doctor ranges), and must not be used as thresholds or general speed
claims. Any later subject change requires re-measuring; the historical
SPEC-0193 timing table is a different subject and is not a speed comparison.

## Cohesion and change-impact observations

- **Observed structure:** one 3,874-line mixed pure/effect adapter became a
  28-line zero-behavior facade over six bounded effect modules (observation,
  state-store, lock, filesystem, recovery, executor). Each module has one
  effect family and an explicit import list; the pure capability model and
  barrel (`src/capabilities/profiles/activation*`) are untouched. Observed
  complexity trade-off: total adapter+facade source increased to 4,765 lines
  / 157,151 bytes (+891 lines / +24,691 bytes vs legacy 3,874 / 132,460)
  because strict TypeScript types, named hook/option/result types, explicit
  error helpers, documentation headers and the generic recovery continuation
  seam are explicit source; no size, performance or simplification-size
  improvement is claimed.
- **Remaining hotspots:** `executor.ts` (1,504 lines: apply/rollback
  orchestration, result envelopes, formatters) and `lock.ts` (1,184 lines:
  guard/claim/restore lifecycle) remain large by responsibility; `recovery.ts`
  is 866 lines. They are narrower and separately testable than the legacy
  mixed module, but not claimed to be small or further decomposed.
- **Change impact:** existing callers, wrappers, CLIs, hooks, tests and the
  pure capability model require no changes; the compatibility facade keeps
  the legacy import path/exports/async contract. The only boundary/config
  change is one strict `adapter-purity` rule plus updated migration guardrail
  layout allow-check/docs snapshot. The characterization fixture now records
  the current barrel + 10 pure modules + 6 adapters/facade layout while
  preserving the original SPEC-0193 historical activation baseline and old
  activation-io baseline under `baseline.historical`, and leaving all
  `snapshots`, `wireContract` and `runtimeExports` values unchanged.
- **Isolation:** activation state/adapters remain a separate operational
  context from the evidence store; no storage/transaction/revalidation logic
  is shared with evidence modules.

## Rollback and revert boundaries

- Normal `git revert` of this bounded slice restores the legacy
  `scripts/lib/activation-io.mjs` implementation and removes the six
  `src/adapters/activation/*.ts` files without touching the pure model, CLI
  wrappers, schema, on-disk v1 state or package/CI/dependencies. Because the
  facade kept all 10 exports and the wire format/digests are unchanged,
  reverting is safe for existing `.peritia/activation/{backup,receipt,journal}.json`
  and lock state; no data migration or cleanup step is needed.
- Revert order if the migration fails its gates/parity: restore the legacy
  `.mjs` implementation as authoritative first (ADR-0007 stop/rollback
  boundary), then revert `.dependency-cruiser.mjs` `adapter-purity`,
  characterization fixture/test baseline, migration guardrail/doc update,
  parity test, evidence page and spec Results updates. No build step,
  bundler, second runtime, new dependency or schema compatibility shim may be
  added to hide a failure.

## Observed-versus-unverified

**Observed (model-free, reproducible):**

- All commands/counts in the table above ran green on the final worktree;
  only the 15 declared files changed; `git diff --check` clean; spec-check
  exits 0 after the local commit (0 errors; one pre-existing
  `depends_on-asymmetric` warning for SPEC-0198 `blocks:`).
- Independent digest/facts oracle plus frozen normalized snapshots and
  base-vs-new differential match (7 behavior tests each side; 126,838-byte
  snapshot payload byte-identical); existing 48 activation safety tests,
  8 characterization tests and 62 first-run/CLI/release-archive tests pass;
  parity boundary positive/negative fixtures pass with the pinned
  dependency-cruiser.
- Real Node subprocess cases ran: SIGKILL interruption leaves durable
  mutating journal/backup/stale lock, doctor is read-only, rollback recovers
  and repeat is no-op; concurrent holder subprocess refuses apply/rollback
  with `lock-busy` exit 1 and zero writes, then completes and releases.
- Injected public-hook ENOSPC/EACCES before mutation, mid-apply interruption,
  compensation failure, partial rollback restoration failure, parent
  swap/symlink escape, corrupt/future/stale/missing/unsafe state and
  unmanaged target preserve/conflict are covered with independent digest and
  filesystem snapshots. Archive/smoke compatibility passes
  (`release:check` 17 checks; `release-archive.test.mjs` included in the 62).
- Raw single-host timing samples above were observed for the documented
  scenarios; no threshold or improvement is asserted.

**Not verified / residual limits (no guarantee claimed):**

- Runtime execution was measured only on macOS arm64 (`Darwin 27.2.0`, Node
  24.22.3); Linux and Windows were not executed. The unsupported
  parent-directory fsync error branches (`EINVAL`/`ENOTSUP`/`ENOSYS`/`EPERM`)
  were not forced/injected through public hooks on this host; `afterWrite`
  durability flags were observed, but no claim is made that unsupported
  parent fsync was exercised.
- No power-loss/filesystem-crash proof; ordering relies on implemented
  fsync/rename semantics as before and claims no more. No NFS/network/
  distributed/cross-user lock, no sandbox/PKI/signature/authority layer, no
  defense against a hostile same-user process racing the final
  revalidation-to-rename/unlink or guard/claim instant (documented TOCTOU
  residual limits remain).
- The differential oracle is deterministic conformance/parity on fixed
  synthetic fixtures and hook/subprocess cases, not a behavioral-UX,
  production-readiness, security-clean-scan or real-consumer journey claim
  beyond the existing archive smoke. It does not test large trees, sustained
  contention, crash recovery beyond the observed SIGKILL cases, or
  multi-host behavior.
- Timing is 7 fresh-child samples per scenario on one host, page cache not
  flushed, memory unmeasured; no CI timing ratchet, no performance
  guarantee, no speedup/comparison claim, and line/byte counts increased.
- No paid/model/network draw, global/real-project mutation, history rewrite,
  `docs/README.md` edit, package/lock/CI/policy change, push or tag occurred;
  only the 15 declared files changed.
