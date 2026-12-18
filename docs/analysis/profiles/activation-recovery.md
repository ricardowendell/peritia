# Activation recovery runbook (inspect first)

Status: `V2.24.0` (`SPEC-0182`/`SPEC-0183`) runbook for the bounded durable
activation transaction journal, cooperative exclusive project lock, recovery via
the existing `peritia activation apply` / `rollback` commands, and read-only
`peritia doctor` activation status. It builds on the protocol in
[`activation.md`](activation.md) and the security baseline in
[`../../security/threat-model.md`](../../security/threat-model.md).
It does **not** claim a sandbox, PKI/signature authority, power-loss durability
on unsupported filesystems/platforms, NFS/network/cross-user/distributed/global
lock or protection from a malicious same-user process that ignores the
cooperative lock or races outside it; same-user TOCTOU limits remain documented.

## What state exists

All activation state is project-local under `<project>/.peritia/activation/`:

| Path | Content |
| --- | --- |
| `journal.json` | Bounded latest-transaction intent/progress record (`kind: "activation-journal"`, schema `1.0.0`): phase, plan digest, ordered operations with expected preimage/postimage, backup digest, postimage digest, `previous` prior-state snapshot for failure ownership, and canonical digest. |
| `backup.json` | Preimage record for the latest transaction (`kind: "activation-backup"`, schema `1.0.0`). |
| `receipt.json` | Latest apply/rollback/failure receipt (`kind: "activation-receipt"`, schema `1.0.0`); optional additive `recovery` record is allowed only when `status: "failed"`. |
| `lock/owner.json` | Ephemeral cooperative exclusive lock (`kind: "activation-lock"`, schema `1.0.0`): positive `pid`, unique `ownerToken`/`nonce`, `createdAt`/`seenAt`, optional `host`, canonical digest. Created exclusively by `apply`/`rollback`, removed on release only for the invocation's own token with ancestor-chain revalidation; `plan` and read-only `doctor` never take it. A present lock may be live, a stale candidate (owner pid observed non-live on the same host, reclaimed under an exclusive transition guard with atomic claim/recheck/no-clobber restore), or refused if malformed/incompatible/unsafe/unreadable or liveness unknown. |
| `lock.guard` (ephemeral symlink) | Short-lived exclusive transition guard (`version: 1`, pid/token/timestamps/host metadata as the symlink target) serializing lock acquire and stale-reclaim transitions; removed before returning, refuses `lock-busy` while live/unknown, fail-closed on malformed/unsafe, and a crashed verified-stale guard is reclaimed atomically. |

Journal phases are `prepared`, `mutating`, `applied`, `failed`, `rolling-back`
and `rolled-back`. Older v1 receipts/backups without a journal remain readable.
Unknown/incompatible future versions/kinds fail closed without modifying or
deleting state. There is no history store: the backup/receipt/journal describe
the **latest transaction only** (plus the one prior-state snapshot needed for
failed-apply rollback ownership).

```mermaid
stateDiagram-v2
    [*] --> unlocked
    unlocked --> lock-acquiring: apply/rollback opens exclusive lock
    lock-acquiring --> lock-busy: live/unknown/unreadable/malformed/incompatible lock held
    lock-acquiring --> lock-reclaiming: stale candidate (dead pid, same host, token)
    lock-reclaiming --> lock-acquiring: claimed stale token removed; fresh exclusive create
    lock-reclaiming --> lock-busy: token differs/live/unknown/restore-failed (fail closed, restore)
    lock-busy --> [*]: exit 1, zero writes, no automatic retry
    lock-acquiring --> prepared: lock held; durable journal written
    prepared --> mutating: durable backup + progress
    mutating --> applied: receipt written (journal finalize best-effort)
    prepared --> failed: fail closed before mutation
    mutating --> failed: failure receipt + observation
    applied --> rolling-back: rollback intent journal written
    rolling-back --> rolled-back: rolled_back receipt + journal finalize
    rolling-back --> rolling-back: interruption detected on next rollback
    prepared --> rolled-back: recovery finds preimage already restored
    mutating --> rolled-back: recovery restores matching postimage targets
    applied --> rolled-back: recovery reconciles interrupted rollback
    mutating --> failed: revalidation/race refusal (expected/observed facts)
    rolling-back --> failed: revalidation/race refusal (expected/observed facts)
    failed --> unlocked: release own token lock
    applied --> unlocked: release own token lock
    rolled-back --> unlocked: release own token lock
    failed --> [*]
    rolled-back --> [*]
```

## Safe inspect-first steps

Run these read-only checks before any recovery command. Use the project's own
working directory and isolated paths in tests; never inspect or edit global/
personal roots or `.agents` unmanaged state as part of activation recovery.

1. **Confirm the project root and ownership.** Resolve the directory, check its
   permissions/owner and confirm `.peritia` and `.peritia/activation` are real
   directories inside the project (the adapter refuses symlinked state paths):

   ```sh
   pwd
   node -e 'const fs=require("fs"); console.log(fs.realpathSync("."))'
   ls -ld . .peritia .peritia/activation 2>/dev/null || true
   ```

2. **Inspect the state files read-only.** Check metadata and parse them without
   writing. Never follow symlinks for state files; a symlinked/non-regular state
   path is unsafe and must be investigated manually rather than edited blindly:

   ```sh
   ls -la .peritia/activation
   node -e 'const fs=require("fs"); for (const n of ["journal","backup","receipt"]) { try { const x=JSON.parse(fs.readFileSync(`.peritia/activation/${n}.json`,"utf8")); console.log(n, x.kind, x.version, x.phase ?? x.status, x.digest); } catch (e) { console.log(n, "unreadable:", e.message); } }'
   ```

   If a file is malformed or reports a version/kind-incompatible diagnostic,
   stop: `apply`/`rollback` exit 2 without writes. Preserve the files for
   inspection; do not delete or rewrite them blindly.

   Also inspect `.peritia/activation/lock` and any ephemeral `lock.guard`
   symlink read-only when present: a live owner or held transition guard means
   another apply/rollback is running (exit 1 `lock-busy`, zero writes);
   malformed/unknown-version/permission/unsafe lock state refuses
   (`lock-malformed`/`lock-incompatible`/`lock-unreadable`/`lock-unsafe`) and
   must not be deleted blindly. Only a lock/guard whose owner pid is provably
   not live on the same host (verified stale candidate) is reclaimed
   automatically with atomic claim/recheck/no-clobber restore under the
   transition guard, after which normal journal recovery applies. `plan` and
   read-only doctor never take the lock.

3. **Read the read-only doctor status.** `peritia doctor` reports activation
   status, journal phase/incomplete/recovery-required flags, receipt/backup
   digests, classified target states, affected targets, errors and next steps
   in text and JSON, without writing, recovering or following unsafe symlinks:

   ```sh
   node bin/peritia.mjs doctor --project . --json
   ```

   Possible `activation.status` values include `inactive`, `applied`,
   `rolled_back`, `failed`, `verified-recovery`, `recovery-required`,
   `incomplete-journal` and `broken`; the top-level `active` boolean/journal
   phase flags an in-progress/interrupted transaction. Doctor status is
   informational, not readiness or merge authority.

4. **Inspect the actual targets without following symlinks.** For each target
   listed by doctor/journal/backup, inspect the entry itself and its link
   target; compare with the expected preimage (`absent` for created links or
   the recorded symlink target for replace-managed) and applied postimage
   (symlink to the planned source):

   ```sh
   for t in .opencode/skills/* .github/skills/* .claude/skills/*; do
     [ -e "$t" ] || [ -L "$t" ] || continue
     printf '%s -> ' "$t"
     readlink "$t" 2>/dev/null || echo "(not a symlink)"
   done
   ```

   Treat files, directories, dangling links and links to unexpected targets as
   **unexpected** until proven otherwise. The activation protocol never
   overwrites, removes or repairs them.

## Using the existing commands to recover

There is no separate recovery command; recovery remains `activation apply`
(refusal) and `activation rollback` (observed reconciliation).

- **`apply` after interruption:** detects an incomplete/inconsistent journal
  and exits 1 with `journal-incomplete` / `recovery-required`, per-target
  expected vs observed state and next steps. It performs **no new mutation and
  no automatic retry**.
- **`rollback` after interruption:** observes journal+backup+actual targets for
  every journal operation. Targets matching the recorded preimage are already
  restored; targets still matching the applied postimage are safely restored to
  the preimage (created links removed, replaced links written back atomically
  via temp+rename). If any target is unexpected/unreadable, rollback refuses
  with `recovery-required` and **zero mutations**, leaving all unrelated/
  unexpected entries untouched.
- **Prior rollback ownership:** if a new apply ran over an existing applied
  receipt/backup and failed with verified compensation, the prior receipt and
  backup are restored so rollback still owns that prior transaction. If the
  failure is `recovery-required`, the prior receipt/backup snapshot is preserved
  in `journal.previous` and reported explicitly.
- **Failed rollback finalization:** an in-process rollback failure does not
  leave a stale `rolling-back` journal. Verified compensation finalizes the
  journal to `applied` (doctor reports applied; repeat apply is a no-op), and
  `recovery-required` finalizes it to `failed` (doctor reports recovery-required
  with affected targets; next apply evaluates observed state normally rather
  than refusing as an incomplete journal).
- **Repeated recovery is idempotent:** after verified restoration, repeating
  `activation rollback` returns `noop` with exit 0 and changes nothing.

```mermaid
sequenceDiagram
    participant U as Caller
    participant L as .peritia/activation/lock
    participant A as activation apply
    participant J as journal/backup/receipt
    participant T as project-local targets
    participant R as activation rollback
    U->>A: apply (exact digest + --yes)
    A->>L: exclusive mkdir lock + owner metadata/token
    alt live or unknown/malformed/incompatible/unreadable lock
        A-->>U: exit 1 refused (lock-busy/lock-*, zero writes, no retry)
    else stale candidate (dead pid, same host, token)
        A->>L: atomic rename claim + recheck token/liveness
        alt claimed token differs or live
            A->>L: restore claimed lock if path free; refuse exit 1
        else verified stale
            A->>L: remove claimed stale owner dir; exclusive fresh lock
        end
    end
    A->>J: durable journal prepared (fsync+rename+parent fsync)
    A->>J: durable backup preimage
    A->>J: durable journal mutating
    A->>T: revalidate chain/target; no-clobber create or revalidated temp+rename
    Note over A,L: process killed while holding lock leaves stale owner.json
    Note over A,T: process terminated between mutations / before receipt
    A->>L: release own token lock in finally
    U->>A: apply again
    A->>L: reclaim verified stale lock from killed holder
    A->>J: read incomplete journal
    A-->>U: exit 1 refused (no mutation, no automatic retry)
    U->>R: rollback
    R->>L: acquire lock (refuse if live; reclaim verified stale)
    R->>J: read journal + backup
    R->>T: observe every target (lstat/readlink, no follow)
    alt targets match preimage or applied postimage only
        R->>T: revalidate chain/target; restore matching targets (no-clobber/unlink/temp+rename)
        R->>J: finalize journal rolled-back (+ restore prior state if any)
        R-->>U: exit 0 verified recovery (or noop)
    else unexpected/file/directory/unreadable target or race
        R-->>U: exit 1 recovery-required/race refusal, zero mutations
    end
    R->>L: release own token lock in finally
    U->>R: repeat rollback
    R-->>U: exit 0 noop (idempotent)
```

## Broken checkout links and state ownership

- A managed link may point to a skill source in a checkout that was moved or
  deleted, leaving a dangling symlink. Do not delete it merely because it is
  dangling. Check `backup.json`/`receipt.json`/`journal.json` ownership for that
  exact target first.
- If the link still matches the recorded applied postimage, `activation
  rollback` may remove (created link) or restore (replaced link) it. If the link
  no longer matches any recorded preimage/postimage, it is unexpected/drift:
  rollback refuses with no removals and doctor reports the mismatch.
- Only remove an unmanaged manual symlink yourself after verifying its target
  and that no activation receipt/backup owns it. Never delete state files,
  temp-collision entries or unmanaged directories to "fix" recovery.
- The latest-transaction-only limit means older receipts/backups are not
  chained or archived; recovery never invents a transaction history.

## Refusal behavior

| Situation | Command | Result |
| --- | --- | --- |
| Incomplete/interrupted journal (`prepared`/`mutating`/`rolling-back`, or `applied` without matching applied receipt) | `activation apply` | exit 1, refused, `journal-incomplete` / `recovery-required`, zero writes |
| Incomplete journal with recoverable matching targets | `activation rollback` | exit 0 verified recovery/reconciliation, idempotent repeat no-op |
| Incomplete journal with unexpected/unreadable target | `activation rollback` | exit 1, refused/recovery-required, zero writes, untouched unexpected entry |
| Applied receipt with target drift | `activation rollback` | exit 1, refused `rollback-drift`, zero removals |
| Malformed or version/kind-incompatible journal/receipt/backup | `apply`/`rollback` | exit 2, error on stderr, existing files untouched |
| Failed receipt (`status: "failed"`) | `activation rollback` | exit 1, refused `receipt-not-applied` (manual recovery next steps) |
| Live/unknown/unreadable/malformed/unknown-version/unsafe lock held | `apply`/`rollback` | exit 1, refused `lock-busy`/`lock-unreadable`/`lock-malformed`/`lock-incompatible`/`lock-unsafe`, zero writes, no automatic retry |
| Killed holder leaves verified stale lock (dead pid, same host, token) | next `apply`/`rollback` | stale lock reclaimed via atomic claim/recheck/restore; normal journal refusal/recovery then applies; own lock released in finally |
| Live/concurrent lock token differs during stale reclaim | reclaiming `apply`/`rollback` | moved lock restored where possible and exit 1 `lock-reclaim-refused`; live lock never deleted |
| Parent swapped/symlink escape/target appears/changes/drifts mid-operation or compensation | `apply`/`rollback` | exit 1 failure with `revalidation-failed`, expected/observed/affected facts, recovery-required next steps, no outside/unmanaged overwrite or recursive delete |
| Broken/malformed activation state | `peritia doctor` | read-only explicit `broken` activation finding, exit/readiness semantics for the profile unchanged |

## Durability, platform and race limits

State writes use a same-directory exclusive temp file, file `fsync`, atomic
`rename` and parent-directory `fsync` where supported, ordered before mutation.
If the durable preimage/journal cannot be established, apply fails closed before
any target mutation. Parent-directory fsync unsupported results are documented
and not claimed as power-loss durable. This guards process termination and
ordered visibility on filesystems honoring these semantics; it does not claim
power-loss durability on unsupported filesystems, virtual/network mounts or
platforms.

`apply`/`rollback` cooperative exclusion uses the project-local lock
`.peritia/activation/lock/owner.json` with exclusive directory creation,
versioned owner metadata/token, live/unknown/malformed/unknown-version/
permission lock refusal (exit 1, zero writes), atomic rename claim/recheck/
restore stale reclaim, and finally release only for the invocation's own token.
`activation plan` and read-only `peritia doctor` never take the lock. Before
every mutation/unlink/rename/state write/compensation step the full ancestor
path chain (`lstat`/`realpath` containment inside exact project root, no
symlink ancestor escape) and exact target/state are revalidated; `create-link`
uses exclusive no-clobber creation and replace/rollback restore revalidate
managed state immediately before atomic rename. Supported scope is POSIX
macOS/Linux local project filesystems: no NFS/network/distributed, cross-user,
global/personal-root lock, filesystem mandatory locking or sandbox/PKI claim.
A hostile same-user process that ignores the cooperative protocol or swaps a
target/parent between final revalidation and rename/unlink remains a documented
residual TOCTOU limit; nothing is deleted recursively and unmanaged/unexpected
entries are never overwritten. See
[`../../security/threat-model.md`](../../security/threat-model.md) and
[`../../evals/activation-concurrency.md`](../../evals/activation-concurrency.md).
