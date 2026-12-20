# Evidence review collector and store IO typed adapters — model-free verification (SPEC-0202)

Model-free evidence for `SPEC-0202` (`V2.29.0`, issue `#121` slice C2,
`TASK-228`). This slice migrates review collector Git/subprocess observation and
filesystem scanning into strict Node 24 erasable TypeScript adapters
(`src/adapters/evidence/git-observation.ts`, `src/adapters/evidence/filesystem-io.ts`)
and project-local evidence store IO into `src/adapters/evidence/store-io.ts`,
behind the compatibility interfaces `scripts/lib/review-collector.mjs` and
`scripts/lib/evidence-store-io.mjs`. No model, network, paid draw, run
directory, new runtime/dev dependency, package/lock/CI/policy/script change,
storage format/version/layout/schema/authority/CLI/exit/output/query-rendering
change, historical evidence/spec/ADR rewrite, `docs/README.md` edit, global or
real-project mutation, push or tag was made. Existing tests and fixtures were
not edited or weakened. Only the nine declared files changed.

Environment observed: base commit
`f128ede11546444c72b2fc8255355f5819f7392f` (`2026-12-19`), worktree
`SPEC-0202-evidence-review-collector-and-store-io-typed-adapters`; host
`Ricardos-MacBook-Pro.local`, Darwin `arm64` kernel `27.2.0`, macOS `27.2.1`,
Node `v24.22.3`, npm `11.19.1`, Git `2.56.1`, package version `1.0.0`; pinned
`typescript@7.0.2`, `@types/node@24.19.5`, `dependency-cruiser@18.9.1`,
`@swc/core@1.16.31`; runtime `commander@15.1.0` (unchanged). Worktree
dependencies were installed with the existing offline command
`npm ci --ignore-scripts --no-audit --no-fund --silent` (exit 0; `node_modules`
is ignored and not committed; no package/lockfile change).

## Exact model-free commands and observed results

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/evidence-adapter-domains.test.mjs` | exit 0 — `tests 9`, `pass 9`, `fail 0`, `cancelled 0`, `skipped 0` |
| `node --test scripts/lib/review-collector.test.mjs` | exit 0 — `tests 22`, `pass 22`, `fail 0` (existing suite unchanged) |
| `node --test scripts/lib/evidence-store-io.test.mjs` | exit 0 — `tests 19`, `pass 19`, `fail 0` (existing suite unchanged) |
| `node --test scripts/lib/evidence-adapter.test.mjs` | exit 0 — `tests 3`, `pass 3`, `fail 0` |
| `node --test scripts/lib/evidence-context.test.mjs` | exit 0 — `tests 20`, `pass 20`, `fail 0` |
| `node --test scripts/lib/evidence-store.test.mjs` | exit 0 — `tests 24`, `pass 24`, `fail 0` |
| `node --test scripts/lib/review-gate.test.mjs` | exit 0 — `tests 15`, `pass 15`, `fail 0` |
| `node --test scripts/lib/review-integration.test.mjs` | exit 0 — `tests 9`, `pass 9`, `fail 0` |
| `node --test scripts/lib/typescript-migration-rules.test.mjs` | exit 0 — `tests 7`, `pass 7`, `fail 0` (unmodified) |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 688`, `pass 688`, `fail 0`, `skipped 0` (`duration_ms 82512.88075`) |
| `node --test scripts/lib/evals/*.test.mjs` | exit 0 — `tests 575`, `pass 575`, `fail 0` |
| `node --test skills/bootstrap-project-harness/scripts/*.test.mjs` | exit 0 — `tests 90`, `pass 90`, `fail 0` |
| `node scripts/check-sensor-parity.mjs` | exit 0 — `2/2 fixtures in parity` (`ok clean`, `ok mixed`) |
| `npx tsc --noEmit` | exit 0 — `TypeScript: No errors found` |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (162 modules, 524 dependencies cruised)` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `6 documents, 2 SVG diagrams, 4 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 15 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots. All clear.` |
| `node scripts/eval.mjs check --root skills` | exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged. No findings.` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0202-evidence-review-collector-and-store-io-typed-adapters.md --base HEAD~1` | exit 0 — 0 errors; 2 pre-existing `depends_on-asymmetric` warnings (SPEC-0201 and SPEC-0199 do not list SPEC-0202 in `blocks:`); contract holds; diff is exactly the nine declared files |
| `git diff --check` | exit 0 — no output |

The two existing review/collector/store suites were also run together with the
new domains suite (`tests 50`, `pass 50`, `fail 0`). No behavioural model draw,
provider call or run directory was created. Every new test fixture lives under
an isolated OS temp directory and is removed in `finally`; each fixture test
asserts the temp root no longer exists, and the final test snapshots the real
repository `.peritia` tree before/after to confirm no repository write.

## Module, import and export map

Legacy baseline at base commit `f128ede`: `scripts/lib/review-collector.mjs`
1,264 lines / 45,348 bytes (SHA-256
`ca255227d107898ff1b0caa554c0761f61b7943542aa43685c90f6b6ca65a32d`);
`scripts/lib/evidence-store-io.mjs` 3,056 lines / 98,617 bytes (SHA-256
`5156659ab86f8e90fad9281f4052d7303129044c6244b1d5370576b4bd824811`).

Current typed adapters/facades (line/byte/SHA-256 measured from file bytes):

| Module | Lines / bytes / SHA-256 | Imports | Responsibility (bounded effects) |
| --- | --- | --- | --- |
| `src/adapters/evidence/filesystem-io.ts` | 284 / 9,927 / `7c6a37f81d20d9a809f8eed9cba28ceb1dab59b48e48ce0ec1ecf8213b902cab` | `node:crypto`, `node:fs`, `node:path`, `../../capabilities/evidence/store.ts` | Bounded chunked file reads (50 MiB cap), bounded symlink target reads (64 KiB cap), lstat/realpath/containment helpers, error-code classes (`EFBIG`/`EINVAL`), per-entry observation without following symlinks, managed operational subject exclusion |
| `src/adapters/evidence/git-observation.ts` | 1,536 / 51,805 / `b822a3c0717b00877346add673ede46340432ebf85705aaccd3c15050516ca4c` | `node:child_process`, `node:crypto`, `node:path`, `../../capabilities/evidence/{contract,eligibility,review-gate}.ts`, `../../kernel/contracts/markdown.ts`, `./filesystem-io.ts` | Single fixed-argument `spawnSync` Git/subprocess observation (locale `C`, no shell, 120 s timeout, bounded buffers), exact NUL path handling and code-unit ordering, working-tree/ignored/gitlink scans, commit/diff resolution, bounded check execution with explicit timeout/overflow/signal/spawn faults, spec parsing and ReviewPacket collection |
| `src/adapters/evidence/store-io.ts` | 3,852 / 117,472 / `7ddb571c25b77a6ad2155deb7c8ad14628e151d406bb19dc17663a6be6dcfe36` | `node:crypto`, `node:fs`, `node:path`, `../../capabilities/evidence/{contract,review-gate,store}.ts`, `./filesystem-io.ts`, `./git-observation.ts` | Project-local evidence store root observation, contained put/get/resolve/list, bounded reads/list bounds, immutable no-clobber publication (exclusive temp + file fsync + link + parent fsync + truthful rollback), corrupt/missing/unsupported/incomplete/conflict errors, cleanup/migration/gitignore dry-run planners and explicit-approval mutation, review packet publication/load and lineage/digest validation |
| `scripts/lib/review-collector.mjs` (facade) | 28 / 877 / `5c07a0676e7975086502d08e684fc8382a165ff4659fced5b93819ddfe780eb1` | `../../src/adapters/evidence/git-observation.ts` | Compatibility re-export only of the 17 existing collector exports; owns no behavior |
| `scripts/lib/evidence-store-io.mjs` (facade) | 31 / 1,057 / `314e05fab1f56d1b5ba63af96005f09b1dcf2c6bff81e9150527b59be77747e0` | `../../src/adapters/evidence/store-io.ts` | Compatibility re-export only of the 18 existing store IO exports; owns no behavior (header documents the pure store import and the single Git `spawnSync` boundary) |
| `scripts/lib/evidence-adapter-domains.test.mjs` | 1,403 / 57,037 / `d6d0b34da5f2f71451e21d00f958074378f96d30fe86184a62d08cec4a84908e` | test-only Node built-ins, both facades, all three typed adapters, evidence-contract wrapper, pure store constants | 9 model-free domain tests: facade exactness/purity, filesystem bounds/containment, subprocess/Git faults, Git subject/locale/managed exclusion, collector parity/direct-stored/no trust uplift, store bounds/refusals/containment/fault seams, planner approvals/revalidation, dependency-cruiser positive/negative boundaries, no repository mutation |
| `.dependency-cruiser.mjs` | 219 / 9,179 / `48c480cca8244093358536601a0c676ed66fc7a7d720bfe225950851a2472a9f` | configuration only | Preserves all 12 prior strict error rules/debt/options; adds least-privilege `evidence-git-observation-effects` and narrows `adapter-purity.from.pathNot` only for `git-observation.ts` |

Adapter total = 5,672 lines / 179,204 bytes; with facades = 5,731 lines /
181,138 bytes (legacy baseline 4,320 lines / 143,965 bytes). Strict TypeScript
types, explicit error/result types and documentation headers increased the
source size; no simplification, size or performance improvement is claimed.
The adapter import graph is acyclic; `node:child_process` is imported only by
`git-observation.ts`, `filesystem-io.ts` imports no adapter, and
`src/capabilities/evidence/context.ts` is unchanged and import-free (SHA-256
`2ecf3331c8453493d19647cee85d85f9b66460f03f8355cb1a809354f7ef5360`).

Frozen unmodified test/oracle hashes observed: `review-collector.test.mjs`
`d8d0b44f064bda191fd85994c20284fec4ac8b037b1bb26e969a6fd4f6bf688b`,
`evidence-store-io.test.mjs`
`a03cd15d541248aaec5c5feddb2da002b6aca4361498ebacbb94773caa5553f5`,
`evidence-adapter.test.mjs`
`277e82fed82e4a9210cda04fb4c00b1668468db681ee9d9e449233b6f746503b`,
`evidence-context.test.mjs`
`a2bec094cd007a5fba3516ab862afa851de6f846fb46d2b2869a10dd14fa2dd1`,
`evidence-store.test.mjs`
`8aebc137054ae33a5a35c8f8a8cc4a39add263afaff15a2547d73e8a041ef555`,
`review-gate.test.mjs`
`d74798bec4c136768aab836cde4c262df5856f712481cfd82b8777ab34280630`,
`review-integration.test.mjs`
`8e384ab125c976b06b1b534d4897865617acf93987fb4637781e2ac5ac070174`,
`typescript-migration-rules.test.mjs`
`2eb68b54d0caf499c20e23353731e61a1b786dc41969328d5082921fc348b48e`.

## Wrapper compatibility, format and direct-stored outcomes

- **Exact facades:** `Object.keys(review-collector.mjs)` equals the 17 expected
  names and every value is the same binding as the typed adapter;
  `Object.keys(evidence-store-io.mjs)` equals the 18 expected names and every
  value is the same binding. Both wrappers contain no `export function/class/const`
  implementations and no effects; `PRODUCER` and `EFFECT_CLASSES` remain frozen.
- **Storage format unchanged:** layout `1.0.0`, `review-packet` manifest keys
  and order, `.peritia/evidence/runs/<run-id>/{manifest.json, artifacts/packet.json, receipts/<id>.json}`,
  exact-byte vs canonical-json digest domains, same-directory exclusive
  temp + file fsync + atomic no-clobber `link` + parent fsync, rename/preimage
  rollback and truthful `recovery-required` states are preserved. Existing
  store/packet fixture tests and the implementation-to-review journey pass
  unchanged; no schema/version/storage behavior change was introduced.
- **Direct-stored parity and authority:** new tests publish a collected packet
  through the facade, load it back through the facade and assert packet equality;
  a trusted receipt validates, the same stored receipt without trusted producers
  fails with `untrusted_producer` (storage never supplies trust); packet
  tampering gives `digest-mismatch`, a missing receipt gives `missing`, and
  schema-version tampering fails closed. Existing journey/CLI/gate tests confirm
  identical direct-file and stored assessment/enforced outputs and exits.
- **Negative/#107/enforced fixtures:** existing review-collector (22),
  evidence-store-io (19), evidence-adapter (3), evidence-context (20),
  evidence-store (24), review-gate (15), review-integration (9) and full library
  (688) suites are green with no edits.
- **Wrapper source compatibility markers:** existing tests read the wrapper
  source directly; the `evidence-store-io.mjs` facade keeps the documented
  `from "../../src/capabilities/evidence/store.ts"` reference and one
  `spawnSync(` marker in its header comment while actual code lives in the
  adapters (verified by the existing 19-test suite and the new facade test).

## Bounds, faults, Git, containment and refusal outcomes

- **Bounds:** filesystem reads stream in 64 KiB chunks with a 50 MiB default
  cap (`MAX_OBSERVED_FILE_BYTES`) and symlink targets cap at 64 KiB
  (`MAX_SYMLINK_TARGET_BYTES`); exceeding a cap throws
  `EvidenceFilesystemError` with `EFBIG` (invalid cap throws `EINVAL`). Git
  commands use 50 MiB (`GIT_MAX_BUFFER`) for collector reads, 4 MiB for root
  observation, a 120 s timeout (`GIT_TIMEOUT_MS`), locale `C`, no shell and
  disabled terminal prompts. Check descriptors keep 1–600,000 ms timeout and
  1–10 MiB output caps with explicit timeout, max-buffer overflow, signal,
  spawn-error and non-zero outcomes. Store reads keep default 2 MiB / max
  16 MiB and list default 512 / max 5,000 bounds.
- **Filesystem/containment:** low-cap reads/links return `EFBIG`; missing and
  unreadable entries distinguish `ENOENT`/`EACCES`; realpath containment rejects
  outside symlinks and `..` traversal while missing descendants resolve inside
  the root; `isInside`/`isInsideRoot` reject prefix confusion. Store symlink
  target and symlinked `.peritia` root attempts are `unsafe-path` with outside
  state untouched.
- **Subprocess/Git:** pass/fail(exit 7)/timeout(30 ms)/overflow(1,024 bytes)/
  signal(SIGTERM)/spawn-error(ENOENT) outcomes are explicit; literal shell
  metacharacters pass as one argument (no shell); Git command success and
  non-zero status are explicit observations; locale `C`/`en_US.UTF-8`/
  `tr_TR.UTF-8` produce identical exact path ordering; odd paths with leading/
  trailing spaces, tabs, newlines and Unicode are preserved; ignored files are
  outside the working-tree digest but inside the ignored snapshot; managed
  operational `.peritia/evidence` etc are excluded while `.peritia/profile.json`
  remains subject; symlink identity hashes the link target string only; non-Git
  and missing-repository faults fail with the existing explicit messages.
- **Store refusals:** missing store is read-only with no implicit init and no
  HOME/project fallback; create/idempotent/`content-conflict` including
  same-canonical/different-exact-bytes; traversal/absolute/`.git`/unmanaged/
  symlink refusals; `invalid-json` with zero writes or temp residue;
  `size-exceeded` read/write; `list-limit-exceeded` with `truncated:true`;
  corrupt/truncated/missing/unsupported-version/invalid-lineage outcomes;
  injected `ENOSPC`→`no-space`, `EROFS`→`read-only-filesystem`,
  `EINVAL`→`durability-unsupported`, `EACCES`→`permission-denied` fail closed
  with no target or temp file left; orphans are reported, not auto-deleted.
- **Approval/revalidation:** cleanup, legacy migration and gitignore plans are
  dry-run/zero-write, refuse without `approved:true`
  (`approval-required`), reject stale plans (`plan-stale`), protect referenced/
  pinned/active/legacy/symlink/unmanaged entries, copy legacy sources
  non-destructively with idempotent skip and conflict refusal, preserve existing
  `.gitignore` content/comments and fail closed on broad/negation/anchored/
  nested/symlink hazards.

## Boundary rules and positive/negative evidence

`.dependency-cruiser.mjs` now contains **13 strict `error` rules** (the 12
delivered by SPEC-0192/0199 are preserved, including all debt exceptions and
options). `adapter-purity.from.path` remains `^src/adapters/` and its
`to.pathNot` allowlist remains byte-identical; `from.pathNot` excludes only
`^src/adapters/evidence/git-observation\.ts$`. The new
`evidence-git-observation-effects` rule applies only to that file and allows
adapters, pure capabilities, kernel and `child_process`/`crypto`/`fs`/`os`/
`path`/`url` built-ins while still rejecting CLI/scripts/bin/skills/eval lab/
network/package imports. `capability-purity` is unchanged, so capabilities
still cannot import adapters.

The new test runs the pinned local dependency-cruiser binary on temp fixtures:
positive fixture (git-observation importing `node:child_process`, `node:crypto`,
`node:path`, `filesystem-io`, and filesystem/store adapters importing allowed
modules) exits 0 with no violations; negative fixtures report
`adapter-purity` for `filesystem-io`→`child_process` and
`store-io`→`scripts/lib/domain.mjs`, `evidence-git-observation-effects` for
`git-observation`→`http` and →`scripts/lib/domain.mjs`, and `capability-purity`
for `store.ts`→`git-observation.ts`, each with resolved targets. Existing
activation adapter/domain boundary suites remain green (12/12); the unmodified
TypeScript migration guardrail remains 7/7.

## Measured import overhead (#116-style local observation)

Method: one temporary Node harness run outside the repository files (removed
after; no new script/dependency), fresh Node child per sample with direct argv
(no shell), monotonic `performance.now()` wall-clock around `spawnSync`,
isolated `HOME`/`XDG_CONFIG_HOME`/`XDG_DATA_HOME`/`XDG_CACHE_HOME`/`TMPDIR`,
`NO_COLOR=1`, no page-cache flush (cold means fresh process, not emptied
cache), identical oracle output asserted per child (exit 0, stderr empty,
deterministic stdout), 7 samples per scenario, all raw samples retained,
linear-interpolation-R7 p50/p95 summaries, no threshold enforced or proposed.
Host: macOS arm64 `Darwin 27.2.0`, Node `v24.22.3`, npm `11.19.1`, Git
`2.56.1`. Samples include Node startup; this is not a storage/IO microbenchmark.

| Scenario (fresh child import + pure call) | Raw samples (ms, in order) | min | mean | p50 | p95 | max |
| --- | --- | --- | --- | --- | --- | --- |
| collector wrapper import + `frameEntriesDigest` | `90.177, 78.285, 76.294, 78.176, 82.208, 78.612, 75.737` | 75.737 | 79.927 | 78.285 | 87.786 | 90.177 |
| collector typed adapter import + `frameEntriesDigest` | `84.448, 76.101, 75.255, 77.032, 74.378, 76.352, 75.308` | 74.378 | 76.982 | 76.101 | 82.223 | 84.448 |
| store wrapper import + `serializeStoreJson`/`exactBytesDigest` | `84.547, 76.718, 76.185, 77.114, 77.026, 79.700, 79.617` | 76.185 | 78.701 | 77.114 | 83.093 | 84.547 |
| store typed adapter import + `serializeStoreJson`/`exactBytesDigest` | `84.212, 74.719, 75.754, 74.411, 74.031, 74.071, 74.776` | 74.031 | 75.996 | 74.719 | 81.675 | 84.212 |

All children exited 0 with empty stderr and byte-identical stdout per scenario
(collector digest `sha256:af78eee28d269de73dde0f3535ce4d78ed34130a94979cc894f7a97f53ff39d5`,
store digest `sha256:5e36b6560513586ced65eca0e8b025fe88edbcab82ba2cb67a5fcb2d7b202383`).
The facade's extra module-load hop is within single-host startup noise; no
performance/direction claim, speedup or threshold is made, and no large-tree,
store-throughput or concurrency measurement is claimed.

## Observed versus unverified limits

**Observed (model-free, reproducible):**

- All commands/counts in the table above ran green on the final worktree; only
  the nine declared files changed; `git diff --check` clean; no paid/model/
  network draw, run directory, push or tag; real repository `.peritia` snapshot
  unchanged; every temp fixture removed and asserted absent.
- Existing review-collector/evidence-store-io/evidence-adapter/evidence-context/
  evidence-store/review-gate/review-integration/typescript-migration-rules and
  full library suites pass without modification; the new 9-test domains suite
  proves facade exactness, bounds, fault seams, containment/symlink/traversal,
  corrupt/missing/truncated/conflict/unsupported/incomplete refusals, Git
  subject/working-tree/ignored/locale behavior, approval/stale revalidation,
  direct-stored no-trust-uplift and dependency-cruiser positive/negative boundaries.
- The only `node:child_process` import/spawn is in `git-observation.ts`; fixed
  Git observation runs with no shell, bounded output/timeout and locale `C`;
  check commands keep explicit caller-supplied bounds and no shell.

**Unverified / not claimed (no guarantee beyond observations):**

- Runtime execution was measured only on macOS arm64 (`Darwin 27.2.0`, Node
  `24.22.3`); Linux/Windows and other filesystems were not executed.
- The 50 MiB file-read and 64 KiB symlink-target default caps were not
  exercised at their real limits (low injected caps verified `EFBIG`); any
  subject/spec file above 50 MiB or symlink target above 64 KiB now returns an
  explicit bounded/unreadable outcome rather than an unbounded read, and this
  behavior change at the boundary is not measured on large repositories. The
  new Git 120 s timeout and Git signal/ENOBUFS branches were not forced on this
  host; check-command timeout/overflow/signal/spawn faults were exercised.
- No power-loss/fsync/rename/link crash proof, network/NFS/distributed/
  cross-user locking, hostile same-user TOCTOU/symlink-swap resistance, sandbox,
  PKI/signature, encryption-at-rest or secure-erase property is claimed;
  persistence remains same-user mutable and never uplifts trust or authority.
- No storage format/version/schema/layout/digest/authority/CLI/exit/output/
  query-rendering change; no database, CAS, index, daemon, network or new
  dependency; no performance/security/offline-claim improvement. Timing samples
  are 7 fresh-child samples on one host including Node startup, with no
  threshold and no large-store or concurrency measurement.
- Residual hotspots: `store-io.ts` (3,852 lines) and `git-observation.ts`
  (1,536 lines) remain large by responsibility; no further decomposition,
  end-to-end journey slice or storage property/mutation slice was performed
  here. The wrapper compatibility source markers are documented comments only;
  no duplicate legacy implementation remains.

## Rollback and revert boundaries

`git revert` of this bounded slice restores the legacy
`scripts/lib/review-collector.mjs` and `scripts/lib/evidence-store-io.mjs`
implementations and removes the three `src/adapters/evidence/*.ts` adapters, the
new domain test file and evidence page while leaving the pure store/context
contracts, storage format/version/layout, CLI/wrappers, package/lock/CI and
existing fixtures untouched. Because exports, storage layout, digests and
direct/stored behavior are unchanged, reverting requires no data migration or
cleanup step; the normal pre-commit hook and all gates should be re-run after a
revert. No build step, bundler, second runtime, new dependency or schema shim
may be added to hide a failure.
