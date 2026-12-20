# Authorized project-local activation apply and rollback (SPEC-0176)

Status: implemented for the `V2.21.0` horizon (`SPEC-0176`), with observed
failure-recovery reporting and verified restoration integrity added in
`V2.23.0` (`SPEC-0179`), a bounded durable transaction journal, observed
reconciliation and read-only doctor recovery status added in `V2.24.0`
(`SPEC-0182`), and a cooperative exclusive project lock, stale-lock safety and
race-hardened path/target revalidation added in `V2.24.0` (`SPEC-0183`). This
protocol adds
an explicit, authorized, project-local **Activation** apply and rollback over
the existing Capability profile v1 resolver plan (`SPEC-0164`). It is separate
from planning: `peritia activation plan` remains read-only/plan-only. Apply and
rollback are thin effect adapters (`src/adapters/activation/*`, re-exported by
the compatibility facade `scripts/lib/activation-io.mjs`) over the pure model
in `src/capabilities/profiles/activation.ts` and
`src/capabilities/profiles/activation/*`; no installer, registry, release
tarball/npm publication, global/personal root mutation or contextual automatic
activation is added (#70/#71 remain planned).

## Activation state machine (D6)

The state machine below summarizes the implemented activation protocol: exact
plan-digest/approval guards, cooperative exclusive lock refusal, durable journal
phases, observed restoration versus `recovery-required`, rollback drift
refusal and interrupted-transaction reconciliation. Solid transitions are
implemented paths; the diagram makes no claim of success from attempted writes
alone. The canonical source of D6 is the Mermaid block in this document.

```mermaid
%% diagram-id: D6
stateDiagram-v2
    state "Observed project state (plan and doctor read-only, no lock)" as Observed
    state "Refused (exit 1, zero writes)" as Refused
    state "Noop or idempotent (exit 0, no writes)" as Noop
    state "Cooperative exclusive project lock" as Locked
    state "Prepared (journal phase prepared, prior snapshot)" as Prepared
    state "Backup (durable preimage backup.json)" as Backup
    state "Mutating (journal phase mutating)" as Mutating
    state "Applied (receipt schema 1.0.0, journal applied, exit 0)" as Applied
    state "Failed (compensation attempted, exit 1)" as Failed
    state "Verified prior-state restored (observed, failed receipt)" as Verified
    state "Recovery required (manual inspect-first, exit 1)" as RecoveryRequired
    state "Interrupted or incomplete journal detected" as Interrupted
    state "Rollback verified against applied postimage" as RollbackCheck
    state "Rolled back (receipt status rolled_back, exit 0)" as RolledBack
    state "Unknown or malformed, incompatible or unsafe state" as Unknown
    [*] --> Observed
    Observed --> Refused: missing digest or --yes, stale plan digest, blocking or conflict or unsafe path
    Observed --> Noop: applied receipt same digest and postimage, or only skip/preserve
    Observed --> Locked: apply or rollback acquires lock
    Observed --> Unknown: malformed, version-incompatible or unknown state
    Unknown --> Refused: fail closed with zero writes or documented parse exit
    Locked --> Refused: lock-busy, lock-malformed, lock-incompatible, lock-unsafe or lock-unreadable
    Locked --> Prepared: apply eligible with exact plan digest and --yes
    Locked --> RollbackCheck: rollback has valid applied receipt and backup
    Prepared --> Backup: durable journal prepared written
    Prepared --> Interrupted: process termination before completion
    Backup --> Mutating: durable preimage backup written
    Backup --> Interrupted: process termination before mutation
    Mutating --> Applied: mutations succeed and durable receipt written
    Mutating --> Failed: mutation or receipt failure
    Mutating --> Interrupted: process termination or crash
    Applied --> RollbackCheck: rollback requested
    Interrupted --> Refused: apply refuses journal-incomplete, no new mutation or retry
    Interrupted --> RollbackCheck: rollback observes journal, backup and targets
    Interrupted --> RecoveryRequired: rollback reconciliation ambiguous, unexpected or unreadable, zero mutations
    RollbackCheck --> Refused: missing, non-applied, drifted or unsafe target, rollback-drift, no removals
    RollbackCheck --> RolledBack: exact postimage verified, preimage restored and created links removed
    RollbackCheck --> RecoveryRequired: rollback failure with ambiguous or partial observed state
    RollbackCheck --> Unknown: malformed or unsupported receipt or backup
    RolledBack --> Noop: repeat rollback verifies restored preimage
    Failed --> Verified: observed targets match preimage and compensation has no error
    Failed --> RecoveryRequired: observed state differs or compensation error recorded
```

Accessible text equivalent: `plan` and `doctor` observe project state without
taking the lock or mutating; apply/rollback acquire one cooperative exclusive
per-project lock and refuse `lock-busy`, `lock-malformed`, `lock-incompatible`,
`lock-unsafe` or `lock-unreadable` with zero writes. Apply requires the exact
caller-supplied plan digest (`--plan-digest`), explicit `--yes`, a non-blocking
resolution and eligible project-local native-root targets; missing, stale,
blocking, conflicting or unsafe input is refused (`refused`, exit 1, no write
plan). An applied receipt with the same plan digest and matching postimage, or a
plan containing only `skip`/`preserve`, returns idempotent `noop` (exit 0, no
writes). Otherwise apply writes durable journal `prepared`, durable preimage
`backup.json`, journal `mutating`, revalidates the path chain/target immediately
before each mutation, writes the receipt, and finalizes journal `applied`
(`applied`, exit 0). Failures after mutation starts attempt reverse-order
compensation only for verified targets changed by this transaction, then
observe every transaction target: `verified` restoration is reported only when
the preimage matches with no compensation error; otherwise the state is
`recovery-required` with expected versus observed facts, affected targets,
errors and next steps, never "restored" or "applied" from attempted writes
alone. Interrupted transactions (journal `prepared`, `mutating`, `rolling-back`
or `applied` without a matching applied receipt) make apply refuse
`journal-incomplete`/`recovery-required` with no automatic retry; rollback
observes journal/backup/targets and restores only preimage/postimage-proven
states, reporting ambiguous/unexpected/unreadable observations as
`recovery-required` with zero mutations. Rollback verifies every applied
postimage before mutating: missing, changed or drifted targets refuse
`rollback-drift` with no removals and no receipt change; exact postimage
verification removes created links, restores replaced managed preimages and
writes `rolled_back` (exit 0); repeat rollback verifies the restored preimage
and returns `noop`. Unknown, malformed, version-incompatible or unsafe state is
refused fail-closed (or parse/usage exit 2 where documented). Authority remains
caller-supplied approval and explicit command request; no model, host API or
unrelated file infers approval. Durability is ordered temp + file fsync + rename
+ parent-directory fsync where supported, with no power-loss claim on
unsupported filesystems or platforms; writes report observed state, not a
sandbox or hostile same-user guarantee.

## Approval and eligibility

`peritia activation plan` shares the same observation/managed-ownership model
as apply (`scripts/lib/activation-io.mjs`) and reads prior
`.peritia/activation/{receipt,backup}.json` read-only, so the public plan digest
matches the authorized apply/replace resolution when prior managed state
exists. Apply requires explicit caller **Approval**:

- `--plan-digest <sha256:...>` matching the recomputed resolution digest exactly
  (`plan-digest-mismatch` refuses stale/mismatched digests);
- `--yes` (`approval-not-confirmed` refuses a missing confirmation);
- a non-blocking resolution (`readiness.blocking === false`) with no
  `conflict` operation, no `target-unknown` operation and a readable source
  directory for every planned link.

Missing digest/approval, stale digest, blocking findings, unmanaged
conflicts/unknown targets, unreadable sources or unsafe paths refuse with exit
1 and produce no write plan. Nothing is inferred from model output, host APIs or
unrelated project files.

Eligible plan actions are only `create-link` and `replace-managed`. `skip` and
`preserve` are recorded as no-ops and never mutated. Every eligible target must
be an exact project-local native host root path:

| Host | Native project root |
| --- | --- |
| OpenCode | `.opencode/skills/<skill-id>` |
| GitHub Copilot CLI | `.github/skills/<skill-id>` |
| Claude | `.claude/skills/<skill-id>` |

`.agents` cross-host links, home/personal/global roots, absolute targets,
`..` segments and encoded/unsafe skill ids are refused. The symlink target is
the resolved skill directory on disk.

## Preimage backup (written before mutation)

Before the first target mutation the adapter writes
`<project>/.peritia/activation/backup.json` atomically (unique same-directory
temp file exclusive-create + rename, never deleting pre-existing temp-collision
entries and refusing symlinked/non-regular state paths). Its schema:

```json
{
  "kind": "activation-backup",
  "version": "1.0.0",
  "createdAt": "<iso-or-fixed --created-at>",
  "planDigest": "sha256:...",
  "approval": { "planDigest": "sha256:...", "yes": true },
  "targets": [
    {
      "target": ".opencode/skills/<id>",
      "host": "opencode",
      "skillId": "<id>",
      "action": "create-link",
      "source": "/resolved/skill/dir",
      "preimage": { "kind": "missing" },
      "managed": true
    }
  ],
  "digest": "sha256:..."
}
```

`preimage` records the observed target before mutation: `{kind:"missing"}` for
`create-link`, or the exact symlink observation (`target`, `skillId`,
`managed`, `dangling`) for `replace-managed`. `digest` is the canonical SHA-256
of the backup object without `digest`; it binds plan digest, approval,
timestamp, targets and preimages. The backup file is the preimage record and
is retained for audit on apply/rollback.

## Cooperative exclusive project lock (SPEC-0183)

`activation apply` and `activation rollback` take one minimal cooperative
exclusive per-project lock under
`<project>/.peritia/activation/lock/owner.json` (inside the same
containment-checked `.peritia/activation` directory) for the whole invocation:
observation, journal/reconciliation, mutations and compensation. `activation
plan` and read-only `peritia doctor` never take the lock or mutate state.

- **Creation:** acquire and stale-reclaim transitions are serialized by a
  short-lived exclusive transition guard `.peritia/activation/lock.guard`
  (atomic exclusive symlink carrying pid/token/timestamps/host metadata;
  removed before returning; a live/unknown guard refuses `lock-busy`, a
  malformed/unsafe guard refuses fail-closed, and a verified stale guard is
  reclaimed with atomic claim/recheck/removal or restored no-clobber). Under
  the guard the lock directory is created with exclusive `mkdir` (`EEXIST` on
  contention, no shell, no new dependency, no blocking spin/long sleep/global
  lock). Concurrent first-touch state-directory creation retries/re-observes
  an `EEXIST` directory creation race instead of reporting a misleading
  `state-path-unsafe`. Owner metadata is versioned/sealed
  (`kind: "activation-lock"`, schema `1.0.0`, positive `pid`, unique
  `ownerToken`/`nonce`, `createdAt`/`seenAt`, optional `host`, canonical
  SHA-256 `digest`). Partial-create cleanup removes only owner metadata whose
  parsed token matches this invocation's generated token and only an empty lock
  directory (never another invocation's owner/directory). Release revalidates
  the ancestor path chain before unlink/rmdir and removes only this
  invocation's own token lock (`owner.json` and the empty lock directory) in a
  `finally` path; it never removes another token's lock and never performs
  recursive deletion.
- **Refusal:** a live owner, unknown liveness, permission/read error, missing/
  malformed owner metadata, unknown/incompatible kind/version or unsafe path
  (symlink/non-directory/outside chain) refuses `apply`/`rollback` with exit 1,
  `lock-busy`/`lock-unreadable`/`lock-malformed`/`lock-incompatible`/
  `lock-unsafe` diagnostics, next steps and **zero writes**. A held transition
  guard refuses `lock-busy` immediately. There is no automatic retry on
  ambiguous lock state.
- **Stale-lock safety:** owner liveness is observed without signaling/killing
  (signal 0 existence check, same-host requirement; unknown/`EPERM` fails
  closed as held). Under the exclusive transition guard only a lock observed
  stale-candidate (non-live owner, same host, matching token) is reclaimed:
  atomic `rename` of the lock directory to a unique claim path, re-read/
  re-verify the claimed token and liveness, only remove the claimed directory
  when it still matches the stale token and contains only `owner.json` (no
  recursive deletion), then create a fresh exclusive lock before releasing the
  guard. If the moved token differs or is live/unknown/malformed, the claimed
  lock is restored **no-clobber** (exclusive `mkdir` + exclusive owner write;
  any existing lock path including an empty directory is refusal/preserved)
  and the invocation refuses, so a concurrent new live lock or third acquirer
  cannot be clobbered while a claim is in flight. An interrupted holder's
  stale lock (and a crashed transition guard) is reclaimed deterministically
  and the normal journal/recovery/reconciliation path then applies.
- **Scope limits:** cooperative POSIX macOS/Linux local project-filesystem
  serialization only. No NFS/network/distributed lock, no cross-user lock, no
  global/personal-root lock, no filesystem mandatory locking and no
  sandbox/PKI/signature claim. A malicious same-user process that ignores the
  cooperative protocol (or mutates project state while holding no lock) is out
  of scope; residual TOCTOU limits below remain.

## Path-chain/target revalidation and no-clobber races (SPEC-0183)

Immediately before every target mutation, unlink, rename, backup/journal/
receipt state write and each compensation step, the adapter revalidates the
full ancestor path chain (`lstat` each ancestor, `realpath` containment inside
the exact project root, no symlink ancestor escape) and exact target/state
against the expected preimage/postimage/produced state. Pure classification
helpers in `src/capabilities/profiles/activation.ts` return deterministic
match vs parent-missing/parent-swapped/symlink-ancestor-escape/outside-project/
parent-not-directory/unreadable/target-appeared/target-changed/drift/unmanaged/
conflicting-kind/unsupported facts with expected/observed/affected targets and
recovery-required next steps.

- `create-link` uses **no-clobber exclusive creation** (`symlinkSync` fails
  `EEXIST` rather than replacing a target that appeared); an appeared entry
  is preserved and the command fails closed.
- `replace-managed` and rollback restore revalidate the exact verified managed
  symlink immediately before temp+rename. The rename/unlink primitive itself is
  unconditional on POSIX, so a hostile same-user process that swaps the target
  in the final instant between revalidation and rename/unlink remains a
  documented residual TOCTOU limit, not a sandbox guarantee.
- Any parent swap, symlink escape, target appearance/change/drift, unmanaged/
  conflicting entry, unreadable state or unsupported no-clobber semantics fails
  closed without outside/unmanaged overwrite or arbitrary recursive removal;
  only exact known temp files/symlinks owned by this transaction are cleaned
  and recovery-required expected/observed/affected/next-step facts are reported.

## Durable transaction intent journal and durability decision

`SPEC-0182` adds a bounded durable intent journal at
`<project>/.peritia/activation/journal.json` for the latest transaction attempt
only (no unbounded history, database or background recovery). It is distinct
from the v1 backup/receipt (`kind: "activation-journal"`, schema version
`1.0.0`):

```json
{
  "kind": "activation-journal",
  "version": "1.0.0",
  "createdAt": "<iso-or-fixed --created-at>",
  "planDigest": "sha256:...",
  "approval": { "planDigest": "sha256:...", "yes": true },
  "backupPath": ".peritia/activation/backup.json",
  "backupDigest": "sha256:...",
  "phase": "prepared",
  "operations": [
    {
      "target": ".opencode/skills/<id>",
      "host": "opencode",
      "skillId": "<id>",
      "action": "create-link",
      "source": "/resolved/skill/dir",
      "preimage": { "kind": "missing" },
      "postimage": {
        "kind": "symlink",
        "target": "/resolved/skill/dir",
        "skillId": "<id>",
        "managed": true,
        "dangling": false
      }
    }
  ],
  "postimage": { "targets": { ".opencode/skills/<id>": { "kind": "symlink", "target": "/resolved/skill/dir", "skillId": "<id>", "managed": true, "dangling": false } } },
  "postimageDigest": "sha256:...",
  "previous": { "receipt": null, "backup": null },
  "digest": "sha256:..."
}
```

`phase` is one of `prepared`, `mutating`, `applied`, `failed`, `rolling-back`
or `rolled-back`. `operations` records every eligible transaction target in
order with its action, source, expected preimage and expected postimage;
`previous` snapshots the prior applied receipt/backup (or `null`) needed to
preserve prior rollback ownership on failure. `digest` is the canonical SHA-256
of the record without `digest`. Validation is strict and effect-free in
`src/capabilities/profiles/activation.ts`; unknown/incompatible future
versions/kinds fail closed with a version-incompatible diagnostic without
mutating or deleting existing state.

Ordering before mutation (inside the exclusive project lock):

1. durable journal `phase: "prepared"` (includes prior state snapshot);
2. durable preimage `backup.json`;
3. durable journal `phase: "mutating"`;
4. revalidate ancestor path chain/target immediately before each mutation;
   `create-link` exclusive no-clobber symlink create, or replace via exclusive
   temp + revalidated rename inside the exact project-local native host root;
5. durable schema `1.0.0` receipt;
6. best-effort durable journal `phase: "applied"` (a receipt written at step 5
   already confirms completion if step 6 is interrupted).

Each state write revalidates the state path chain/exact target after the
`beforeWrite` hook and again immediately before rename, then uses a
same-directory exclusive temp file, `writeSync`, `fsyncSync` on the file,
`closeSync`, `renameSync` over the final path, and `fsyncSync` on the parent
directory where supported. If a file fsync/rename or a required directory
write/fsync fails, apply fails closed **before any target mutation** (the
journal/preimage could not be established). Parent-directory fsync unsupported
results (`EINVAL`, `ENOTSUP`, `ENOSYS`, `EPERM` or platform equivalent) are
reported through test hooks without claiming power-loss durability. **Honest
limit:** this ordering gives deterministic protection against process
termination and ordered visibility on filesystems that honor file+directory
fsync and atomic rename; it does **not** claim power-loss durability on
filesystems, virtual filesystems, network mounts or platforms that do not
implement directory fsync semantics. Cooperative same-user locking/revalidation
(`SPEC-0183`) is bounded by the scope/residual TOCTOU limits above and does not
claim sandbox or hostile same-user protection.

## Managed ownership and no unmanaged overwrite

A target is **managed** only when prior applied receipt/backup state proves
ownership for that exact target: an applied receipt operation with outcome
`created`/`replaced`, an applied postimage entry with `managed: true`, or (with
no receipt) a backup target for that path. The adapter derives managed status
from that state before calling the resolver. Unmanaged files, unmanaged
symlinks, mismatched directories, preserved skill directories and unknown
states are never overwritten, removed or borrowed. `replace-managed` without
matching prior ownership is refused (`managed-ownership-unproven`).

## Atomic apply transaction and receipt

For each affected target, the adapter verifies the preimage again, then creates
or replaces the symlink atomically using a uniquely named exclusive temp
symlink in the same exact host root followed by rename; pre-existing
unmanaged temp-collision entries are never deleted or overwritten. Host root
directories are created only as real
directories inside the project canonical root; symlinked state or host-root
components are refused with zero writes.

After all mutations succeed the adapter writes
`<project>/.peritia/activation/receipt.json` atomically. Receipt schema
`1.0.0`:

```json
{
  "kind": "activation-receipt",
  "version": "1.0.0",
  "status": "applied",
  "createdAt": "<iso-or-fixed --created-at>",
  "planDigest": "sha256:...",
  "approval": { "planDigest": "sha256:...", "yes": true },
  "backupPath": ".peritia/activation/backup.json",
  "backupDigest": "sha256:...",
  "operations": [
    {
      "action": "create-link",
      "outcome": "created",
      "host": "opencode",
      "skillId": "<id>",
      "target": ".opencode/skills/<id>",
      "source": "/resolved/skill/dir",
      "reason": "target missing; link planned"
    }
  ],
  "summary": { "created": 1, "replaced": 0, "skipped": 0, "preserved": 0 },
  "postimage": {
    "targets": {
      ".opencode/skills/<id>": {
        "kind": "symlink",
        "target": "/resolved/skill/dir",
        "skillId": "<id>",
        "managed": true,
        "dangling": false
      }
    }
  },
  "postimageDigest": "sha256:...",
  "rollback": null,
  "error": null,
  "digest": "sha256:..."
}
```

`operations` records every resolver plan operation with outcome
`created`/`replaced`/`skipped`/`preserved`; only `created`/`replaced` targets
are in `backup.json`/`postimage`. `postimageDigest` hashes `postimage`; `digest`
hashes the receipt without `digest`. Timestamps come from the caller or the
adapter clock; with fixed `--created-at` output is byte-deterministic.

### Idempotence and no-op

- If an applied receipt with the same supplied plan digest exists, the current
  resolution is validated first (non-blocking/conflict-free, no errors and no
  new `create-link`/`replace-managed` operations), and current observations
  match its `postimage`, apply returns `noop` with exit 0 and writes nothing.
  A stale old digest after the current profile/plan becomes blocking,
  conflicting or requires new operations is refused, never a no-op.
- A fresh resolution containing only `skip`/`preserve` operations (and valid
  approval for its current digest) returns `noop` with exit 0 and writes no
  backup, receipt, state directory or link.
- Approval is still required for no-op invocations.

### Mid-apply failure and observed recovery

On any failure after mutation starts (including a failure writing the receipt),
the adapter attempts compensation in reverse order only for targets it mutated,
and only when the observed entry still matches the state that operation
produced: it removes only created links that still point to the planned source
and restores only replaced managed symlinks that still point to that source to
their exact preimage link target. It never overwrites, deletes or repairs an
unrelated, unmanaged, unknown or unexpected entry, and it never retries
automatically. Compensation errors are preserved per target rather than
swallowed.

After compensation it observes the actual post-compensation state of **every**
transaction target (including the target whose mutation failed and targets
never reached) with `lstat`/`readlink` without following symlinks (`absent`,
`symlink` with target, `file`, `directory`, `other` or `unreadable` with error)
and classifies it against the backup preimage through the pure helpers in
`src/capabilities/profiles/activation.ts`:

- `verified` only when every touched target matches its expected preimage (and
  no compensation error was recorded); the result and message report verified
  restoration.
- `recovery-required` otherwise, with the optional additive `recovery` record
  listing per-target expected vs observed state, affected targets, original and
  compensation errors deduplicated, and manual inspect-first next steps. No
  result, message or receipt claims restored/auto-restored from attempted
  writes alone.

A failed apply writes a schema `1.0.0` failure receipt (`status: "failed"`,
`backupDigest`, original `error`, optional additive `recovery` record; recovery
fields are rejected on applied/rolled_back receipts), keeps the preimage backup
for audit, updates the journal to `failed`, and the CLI exits 1. A
failure-receipt write error is reported as a diagnostic without masking the
observed recovery outcome.

If a prior applied receipt/backup existed when the new apply started: a
verified failed apply restores the prior backup/receipt durably (so rollback
still owns the prior applied transaction) and reports `prior-state-restored`; a
`recovery-required` failure preserves the prior receipt/backup values in the
journal `previous` snapshot and reports recovery-required rather than silently
losing old data.

## Rollback protocol

`peritia activation rollback` reads the project receipt/backup and:

1. Refuses a missing receipt (`receipt-missing`), malformed/schema-invalid
   receipt or backup (parse/malformed exits 2), non-applied receipt
   (`receipt-not-applied`, e.g. `failed`), missing backup (`backup-missing`),
   backup mismatch (`backup-mismatch`), unsafe target path (`target-unsafe`) or
   invalid preimage (`preimage-invalid`) with zero changes.
2. For an applied receipt, verifies every affected target still matches the
   applied `postimage` exactly (symlink target, skill id, dangling/managed
   expectation). Any missing/changed/drifted target refuses the whole rollback
   (`rollback-drift`) with **no removals and no receipt change**.
3. Only after all verifications pass, removes links created by that apply
   (`create-link` -> missing) and restores replaced managed preimages
   (`replace-managed` -> exact preimage symlink) via temp+rename inside the
   exact host root. Other/skipped/preserved/unmanaged entries are untouched.
4. Writes the receipt atomically with `status: "rolled_back"` and a `rollback`
   record (`createdAt`, operations, restored postimage/postimageDigest),
   preserving the original applied postimage and keeping `backup.json`.
5. A repeat rollback on a `rolled_back` receipt verifies the restored preimage
   state and returns `noop` with exit 0; drift in the restored state refuses
   (`rollback-drift`) with no removals.

On rollback failure after any target was changed, the adapter attempts
compensation only for those changed targets whose observed entry still matches
the state the rollback produced (recreating only an absent created link and
rewriting only a replaced target that still points to its rollback preimage),
preserving the original error and each compensation error, then observes each
touched target against the applied postimage. The receipt is never updated to
`rolled_back` and the existing applied receipt/backup stay intact. If every
touched target matches the applied postimage, the result reports rollback
failure with verified prior-state recovery (exit 1); otherwise it reports
`recovery-required`/partial (exit 1) with expected vs observed state, affected
targets, errors and next steps, never saying "reverted". On an in-process
rollback failure the rollback journal is finalized rather than left stale in
`rolling-back`: verified compensation finalizes to `applied` (matching the
applied receipt/backup, so doctor reports applied and repeat apply is an
idempotent no-op), while `recovery-required` finalizes to `failed` (doctor
reports recovery-required/affected targets/next steps, and the next apply
evaluates normal observed state instead of refusing with `journal-incomplete`).

Rollback never follows symlinked state/host roots outside the project, never
touches global/personal roots, never removes or overwrites unexpected/unmanaged
entries, never runs a shell or calls a model/network.

### Interrupted transaction detection and observed reconciliation

If a process terminates after the durable journal/backup, between mutations or
before the receipt (or during rollback), the journal phase remains `prepared`,
`mutating` or `rolling-back` (or `applied` without a matching applied receipt):

- the next `peritia activation apply` detects the incomplete/inconsistent
  journal and refuses with exit 1, no new mutation and no automatic retry,
  reporting `journal-incomplete`/`recovery-required`, per-target expected vs
  observed state, affected targets and next steps;
- `peritia activation rollback` observes journal+backup+actual target state for
  every journal target and uses the pure reconciliation model. Targets matching
  the recorded preimage are already restored; targets still matching the
  applied postimage are safely restored to the preimage; ambiguous, unexpected
  or unreadable observations produce explicit `recovery-required` with expected/
  observed kind/target, affected targets, errors and next steps with **zero
  mutations**;
- after recovery the journal phase is finalized and prior rollback ownership
  restored by a failed new apply is continued; repeated rollback/recovery is an
  idempotent verified no-op. Legacy v1 receipts/backups without a journal remain
  readable and roll back normally.

## Read-only recovery status in `peritia doctor`

`peritia doctor` adds an `activation` section (JSON and text) summarizing
status values inactive/applied/rolled_back/failed/verified-recovery/
recovery-required/incomplete-journal/broken plus an `active` boolean for an
in-progress/interrupted journal, journal/receipt/backup digests, per-target
observed/classified state, affected targets, errors and next steps. A failed
receipt whose recovery is verified from observations is reported as
`verified-recovery` even when a pre-mutation backup write failed and no backup
file exists (not misclassified as broken); genuinely missing backups for other
receipt states remain explicit broken findings. Failed-rollback recovery
detection is scoped to a `failed` journal describing the same applied
transaction (`planDigest`/`backupDigest` match the applied receipt and no
`previous` snapshot); a failed new apply over a prior applied receipt that
verified compensation restored is reported as `applied` with the restored prior
targets only (no false failed-rollback recovery or extra failed-transaction
target). The doctor
adapter reads state files and host roots with lstat/realpath containment checks,
never follows unsafe symlinks, never writes, never executes recovery and never
claims readiness authority; malformed/version-incompatible activation state is
reported as an explicit broken finding rather than crashing or modifying it.

## CLI surface and exit codes

```sh
peritia activation plan   --project <dir> [--profile <path>] [--json]
peritia activation apply  --project <dir> --plan-digest <sha256:...> --yes \
  [--profile <path>] [--skills <dir>] [--skills-index <path>] \
  [--created-at <iso>] [--json]
peritia activation rollback --project <dir> \
  [--profile <path>] [--skills <dir>] [--skills-index <path>] \
  [--created-at <iso>] [--json]
```

`peritia activation apply` exits 0 applied/no-op, 1 refused (including
lock-busy/malformed/incompatible/unsafe/unreadable lock, revalidation race,
stale/conflict/incomplete-journal) or failed (verified restoration or
`recovery-required`; inspect `recovery` on failed JSON/text), 2 usage/read/
parse/invalid timestamp. `peritia activation rollback` exits 0 rolled_back/
no-op, 1 refused (including lock-busy/malformed/incompatible/unsafe/unreadable
lock, revalidation race, missing/non-applied/drift/incomplete-journal) or
failed (including verified prior-state recovery or `recovery-required`), 2
usage/read/parse/malformed/invalid timestamp. `bin/peritia.mjs` statically
dispatches both verbs with wrapper-owned help/usage exit 2 and unchanged argv
forwarding; legacy scripts remain authoritative.

## Limits

- The journal/backup/receipt are the latest transaction attempt only: a
  successful new apply overwrites the previous backup/receipt and finalizes the
  journal (with one `previous` snapshot retained for failure ownership until
  handled), so rollback/recovery targets the latest transaction; older backups
  are not chained or archived.
- Only managed project-local native-root symlinks are written/restored/removed.
  No file copies, arbitrary migration, host-native config edit, installer,
  registry, tarball/npm distribution, contextual automatic activation or global
  configuration is performed.
- Host readiness/version is not probed; observations are project filesystem
  facts only and host discovery behaviour remains host-owned.
- Reads/refusals are model-free and deterministic; `--created-at` supplies a
  fixed timestamp for reproducible backups/receipts. No paid evaluation, PKI
  signing, sandbox or live host session is part of this slice.
- Supported effect scope is POSIX symlinks in exact project-local native roots
  with `lstat`/`readlink` observation (no symlink following); no global/personal
  root mutation. Same-user hostile races are out of scope in this slice.
- The bounded journal holds the latest transaction attempt only (plus one
  prior-state snapshot for failure ownership); there is no history/database,
  remote sync, daemon or background recovery. Recovery uses the existing
  `activation apply` (refusal) and `activation rollback` commands; a new
  recovery command is not added. Read-only status is in existing `peritia
  doctor`.
- Durability covers ordered temp+file-fsync+rename+parent-fsync writes **where
  supported** and process-termination detection via observed journal/backup/
  target state; no power-loss durability is claimed on unsupported filesystems
  or platforms. Cooperative lock/revalidation scope is POSIX macOS/Linux local
  project filesystems: no NFS/network/cross-user/distributed/global lock and no
  sandbox/PKI protection from a hostile same-user process (same-user race/TOCTOU
  limits are documented; see the [threat model](../../security/threat-model.md)).
- No automatic retries on ambiguous state, no cleanup/deletion of unrelated/
  unexpected/unmanaged entries, no arbitrary recursive removal, no state
  migration of older receipts/backups. v1 schema `1.0.0` receipts/backups
  without journal/recovery fields remain readable (journal/recovery fields are
  additive and optional where allowed).

Evidence, exact commands and results:
[`../../evals/activation-apply.md`](../../evals/activation-apply.md),
[`../../evals/activation-recovery.md`](../../evals/activation-recovery.md),
[`../../evals/activation-recovery-protocol.md`](../../evals/activation-recovery-protocol.md)
and [`../../evals/activation-concurrency.md`](../../evals/activation-concurrency.md).
Safe inspect-first manual runbook and diagrams:
[`activation-recovery.md`](activation-recovery.md).
