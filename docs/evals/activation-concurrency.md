# Activation exclusive project lock and concurrency evidence (SPEC-0183)

Deterministic, model-free evidence for the `V2.24.0` activation cooperative
exclusive project lock, stale-lock safety, path-chain/target revalidation,
no-clobber create-link and race-injection tests. No behavioural/paid eval draw,
model call, network call, dependency/lockfile change or global/personal root
mutation was performed. All subprocess, temporary-project and fault/race
fixtures ran under temp directories with isolated `HOME` where relevant and
were removed; snapshots before/after asserted zero/unexpected changes where
tests require non-mutation. Historical
[`activation-recovery-protocol.md`](activation-recovery-protocol.md) and earlier
evidence pages are not rewritten.

Review correction notes (post-review findings 1–6): lock acquire/stale-reclaim
transitions are now serialized by an exclusive transition guard; no-clobber
restore refuses any existing lock path including an empty directory;
partial-create cleanup removes only owner metadata matching this invocation's
token; first-touch state-directory creation `EEXIST` races retry/re-observe as
clean lock-busy instead of `state-path-unsafe`; release revalidates its
ancestor chain before unlink/rmdir; and `npx tsc --noEmit` evidence is corrected
to its actual empty-output success. Deterministic regression tests cover the
third-acquisition window, stale guard, partial cleanup, empty-directory restore
refusal, first-touch races and release revalidation.

Environment: macOS arm64 (`darwin 27.2.0`), Node `v24.22.3`, TypeScript
`7.0.2`, zero runtime dependencies, package `agent-skills@1.0.0` from the
worktree. Node 24+ is required. Single-host local-filesystem sample only: no
NFS/network/distributed, cross-user, Windows or multi-host coverage is claimed.

## Protocol implemented

- **Lock path/schema:** `<project>/.peritia/activation/lock/owner.json` inside
  the containment-checked `.peritia/activation` directory. Owner metadata is
  `kind: "activation-lock"`, schema version `1.0.0`, positive `pid`, unique
  `ownerToken`/`nonce`, `createdAt`/`seenAt`, optional `host` and canonical
  SHA-256 `digest` (validated strictly in
  `src/capabilities/profiles/activation.ts`).
- **Exclusive acquire/release:** acquire and stale-reclaim transitions are
  serialized by a short-lived exclusive transition guard
  `.peritia/activation/lock.guard` (atomic symlink carrying version/pid/token/
  timestamps/host metadata; removed before returning). Under the guard the lock
  directory is created with exclusive `mkdir` (`EEXIST` on contention; no
  shell, no new dependency, no blocking spin/long sleep/global lock), owner
  metadata is written exclusively, and release revalidates the ancestor path
  chain before unlink/rmdir and removes only the invocation's own token (known
  `owner.json` + empty lock directory) in a `finally` path. Concurrent
  first-touch state-directory creation retries/re-observes an `EEXIST`
  directory race as lock-busy/clean rather than misleading
  `state-path-unsafe`. Partial-create cleanup removes only owner metadata whose
  parsed token matches this invocation's generated token and only an empty lock
  directory. `activation plan` and read-only `peritia doctor` never take the
  lock or mutate state.
- **Refusal:** live owner, held transition guard, unknown liveness,
  permission/read error, missing/malformed owner metadata, unknown/incompatible
  kind/version or unsafe lock path (symlink/non-directory/outside chain)
  refuses apply/rollback exit 1 with `lock-busy`/`lock-unreadable`/
  `lock-malformed`/`lock-incompatible`/`lock-unsafe` diagnostics, next steps
  and zero writes; no automatic retry. Malformed/unsafe/unreadable guard state
  fails closed (`lock-guard-refused`, permission errors as `lock-unreadable`).
- **Stale-lock safety:** owner liveness uses an existence-only signal-0 check
  (never kills/signals unrelated processes; `EPERM`/unknown/host-mismatch fail
  closed as held). Under the exclusive transition guard only a lock observed
  stale-candidate is reclaimed through atomic `rename` to a unique claim path,
  owner token/liveness recheck, removal only of the claimed stale owner
  directory (`owner.json` only, no recursive deletion) and exclusive fresh lock
  creation before guard release. If the moved token differs or is
  live/unknown/malformed, the claimed lock is restored **no-clobber** via
  exclusive `mkdir` + exclusive owner write (any existing lock path including
  an empty directory is refusal and the claimed lock is preserved); a
  concurrent reclaimer or third acquirer cannot clobber a new live lock while
  the guard is held. A verified stale transition guard is reclaimed/deleted and
  a moved different guard is restored no-clobber; guard/claim leftovers are
  removed on normal paths.
- **Revalidation/no-clobber:** immediately before every mutation, unlink,
  rename, backup/journal/receipt state write, lock release unlink/rmdir and
  each compensation step the adapter revalidates the full ancestor chain
  (`lstat` each ancestor, `realpath` containment inside the exact project root,
  no symlink ancestor escape) and exact target/state. `create-link` uses
  exclusive symlink create (`EEXIST` refuses rather than overwriting);
  replace/rollback restore revalidate managed state immediately before
  temp+rename. Failures report expected/observed/affected facts and
  recovery-required next steps, never write outside the project or overwrite
  unmanaged/unexpected entries and never delete recursively.
- **Scope/residual limits:** cooperative POSIX macOS/Linux local project-
  filesystem protocol only. No NFS/network/distributed, cross-user,
  global/personal-root lock, filesystem mandatory locking or sandbox/PKI/
  signature claim. A hostile same-user process that ignores the cooperative
  protocol or swaps a target/parent in the final instant between revalidation
  and unconditional rename/unlink is a documented residual TOCTOU limit; guard
  crash recovery uses the same bounded liveness/claim protocol, not an external
  daemon or distributed lease.

## Deterministic commands and observed results

Run from the worktree on the environment above:

- `node --test scripts/lib/activation.test.mjs` — 48 tests, 48 pass, 0 fail.
- `node --test scripts/lib/cli.test.mjs` — 27 tests, 27 pass, 0 fail.
- `npx tsc --noEmit` — exit 0, empty stdout/stderr (0 bytes) on TypeScript
  `7.0.2`; earlier `TypeScript: No errors found` text was not reproducible and
  is corrected here.
- `npm run --silent boundaries` — `✔ no dependency violations found (123
  modules, 366 dependencies cruised)`.
- `node --test scripts/lib/*.test.mjs` — 509 tests, 509 pass, 0 fail.
- `node scripts/check-catalog.mjs` — `ok check catalog — 13 checks, 4
  profiles, 7 intentional differences; 0 errors, 0 warnings`.
- `node scripts/check-evidence.mjs` — `6 documents, 0 errors, 0 warnings;
  current detector cf2e2e319d975a5b`.
- `node scripts/spec-check.mjs --spec
  docs/specs/active/SPEC-0183-activation-exclusive-lock-and-race-hardening.md
  --base HEAD~1` — `ok ... — contract holds` (16 declared files only; see
  Results in the spec).

## Pure model coverage (`scripts/lib/activation.test.mjs`)

- Lock owner build/parse/digest round-trip; tampered digest, empty/wrong token,
  missing kind/version -> `lock-malformed`; future/wrong kind/version ->
  `lock-version-incompatible`.
- Classification: free/acquire; live/refuse; unknown liveness/refuse; `EPERM`
  liveness error/refuse; host mismatch/refuse; dead same-host stale-candidate/
  reclaim; symlink/file/other lock path unsafe; unreadable entry/owner
  unreadable; missing/parse-error owner malformed; unknown version
  incompatible; malformed fields; `mayBreakLiveLock` always false; refusal
  diagnostics and next steps present.
- Claim verification: matching dead token reclaimed; different token, missing/
  malformed claimed owner, live/unknown after claim -> restore/refuse.
- Path/target revalidation: chain match; symlink ancestor escape; outside
  project; missing parent; non-directory parent; unreadable ancestor; swapped
  realpath; create-link match/target-appeared/unmanaged file+directory/
  unreadable; replace/remove/restore match/drift/target-changed/
  conflicting-kind; state-write match/appeared; chain failure propagation with
  affected target/next steps; create semantics symlink-exclusive (no-clobber)
  vs unsupported refusal vs atomic-rename residual TOCTOU risk.

## Real subprocess, stale-reclaim and race coverage

Tests spawn real Node child processes with direct argv and no shell, using temp
projects/isolated `HOME` and actual filesystem/journal/lock/receipt assertions:

- **Contention:** child holds the lock and pauses before its first mutation
  while a second `activation apply` and a second `activation rollback` are run.
  Both second invocations exit 1 with `lock-busy`, zero changes to project tree,
  and the holding child then completes `applied` and releases its lock; a
  subsequent rollback succeeds.
- **Killed holder stale reclaim:** child is `SIGKILL`ed while holding the lock
  after durable journal/backup/progress. The stale `owner.json`/lock exists with
  the dead child pid; the next invocation reclaims it and releases its own lock:
  apply refuses exit 1 `journal-incomplete`/`recovery-required` with only the
  stale lock removed, while rollback exits 0 with verified recovery/no-op and
  finalized `rolled-back` journal and absent targets.
- **Concurrent stale reclaimers:** two child reclaimer processes start against
  a stale lock fixture; exactly one acquires a live lock and holds it, the other
  refuses with `lock-busy`/`lock-reclaim-refused`, the lock owner token/pid
  matches the live reclaimer, and release by its owner removes lock/claim
  entries; no new live lock clobbered.
- **Guard/serialization/regression additions:**
  - hook-driven third acquisition during the stale-reclaim claim/restore window:
    the transition guard makes the third apply refuse exit 1 `lock-busy` with
    zero snapshot changes; a newly appeared live lock is restored no-clobber
    and no `lock.guard`/`lock.claim-*` leftovers remain;
  - stale transition guard + stale lock reclaimed deterministically and
    released cleanly;
  - partial lock-create cleanup preserves a different-token `owner.json` and
    lock directory (token-checked cleanup);
  - no-clobber restore refuses an existing empty lock directory and preserves
    the claimed locked owner metadata (no rename-over-empty-dir clobber);
  - first-touch concurrent state-directory creation (`EEXIST` hook race and two
    real child processes) reports one live owner and `lock-busy` refusal, never
    `state-path-unsafe`, with no leftovers;
  - release revalidates the ancestor chain before unlink/rmdir (swapped parent
    leaves the outside directory untouched and preserves own lock under the
    moved state directory) while normal own-token release succeeds.
- **Live/malformed/unknown/unsafe/permission refusal:** live owner, malformed
  JSON, missing owner, unknown version, tampered digest, symlink lock path to an
  outside directory and permission-denied lock all refuse apply exit 1 with
  zero project/outside changes; wrapper parity verified for lock-busy,
  malformed, unknown-version and permission-denied cases.
- **Race injections (all fail closed):**
  - parent `.opencode/skills` swapped to symlink/outside before mutation ->
    `revalidation-failed`, recovery-required, outside snapshot unchanged, lock
    released;
  - target appears before create as unmanaged file -> file preserved, no
    overwrite, recovery-required;
  - target appears at exclusive create hook -> `EEXIST` no-clobber preserves
    unmanaged file, no overwrite, recovery-required;
  - target drift mid-rollback operation -> drifted symlink kept untouched,
    recovery-required, lock released;
  - immediate-before-rename drift on replace-managed -> injected target not
    overwritten, only own temp symlink cleaned, recovery-required;
  - compensation race: parent swapped to symlink/outside during compensation ->
    compensation-failed, no outside writes, recovery-required, lock released.
- **CLI/wrapper parity and read-only:** apply/rollback wrapper matches direct
  scripts for lock refusals (status/stdout/stderr) and unchanged argv/help;
  `activation plan` and `doctor` run with a live lock fixture without taking/
  changing it, refuse nothing and leave the project tree unchanged; existing
  normal apply/rollback/no-op/refused/drift/recovery/doctor/plan exit 0/1/2
  behaviors remain covered by the activation and CLI suites.

## Measured lock overhead (single-host sample only)

Measured with `performance.now()` on the environment above in a temp project
under an isolated `HOME`:

- Direct adapter lock acquire+release (`acquireActivationLock` +
  `releaseActivationLock` including the short-lived transition guard, 200
  samples): mean **5.938 ms**, median **5.149 ms**, p95 **12.204 ms**, max
  **15.379 ms** (includes transition guard symlink create/remove, exclusive
  directory create, owner metadata write+fsync, ancestor-chain release
  revalidation and own-token release).
- Direct live-lock refusal (`acquireActivationLock` against a held lock, 200
  samples): mean **0.295 ms**, median **0.270 ms**, p95 **0.446 ms**, max
  **0.548 ms** (transition guard create/remove plus refusal; no lock mutation,
  no retry).
- Full CLI wall time via child `node` processes (5 samples on fresh temp
  projects, fixed `--created-at`): `activation apply` mean **169.0 ms**
  (min 152.0, max 193.4); `activation rollback` mean **140.8 ms** (min 123.8,
  max 151.0). These include Node startup/observation/planning/journal/receipt
  I/O and are not a benchmark claim; lock acquire/release is a small fraction
  of the command and refusal is immediate.

These are honest single-host local-filesystem samples, not a distributed/network
filesystem or cross-user performance claim; fsync/lock latency varies by
filesystem/OS and a hostile same-user process is outside the cooperative
protocol.
