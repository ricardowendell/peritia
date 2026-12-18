# Activation durable recovery protocol evidence (SPEC-0182)

Deterministic, model-free evidence for the `V2.24.0` activation durable
transaction/recovery protocol: bounded versioned intent journal at
`.peritia/activation/journal.json`, pure journal/validation/reconciliation and
doctor-summary helpers, durable pre-mutation ordering (temp + file fsync +
atomic rename + parent-directory fsync where supported), prior rollback
ownership preservation, observed recovery through the existing apply/rollback
CLI, additive read-only activation status in `peritia doctor`, and folded
`SPEC-0179`/V2.23 fidelity fixes. No behavioural/paid eval draw, model call,
network call or global/personal root mutation was performed. Fault-injection
and termination fixtures ran under temporary directories outside the repository
with isolated `HOME` where relevant and were removed; project/file snapshots
were compared before/after where tests assert non-mutation. Prior
[`activation-recovery.md`](activation-recovery.md) remains the historical
`V2.23.0` record.

Review correction notes: the review-found gaps were fixed and regression-tested:
(1) an in-process rollback failure now finalizes the rollback journal
(`applied` on verified compensation, `failed` on recovery-required) instead of
leaving stale `rolling-back`, so doctor and next apply keep prior applied-state
semantics; (2) compensation error text is passed in one representation only and
no longer duplicated as both target-prefixed and raw text; (3) doctor reports
`verified-recovery` instead of `broken` for a failed receipt with verified
recovery when a pre-mutation backup write failed and no backup exists, while
genuinely missing backups remain broken; (4) stale docs/adapter-header claims
about no durable journal were corrected; (5) the unreachable `active` status
value was removed from the type/docs/help, keeping the separate `active`
boolean; (6) re-review scoped failed-rollback detection to a `failed` journal
matching the applied receipt (`planDigest`/`backupDigest`, empty `previous`) and
excluded failed-new-transaction-only targets, so doctor after
prior-applied-then-failed-apply (verified restoration of prior receipt/backup)
reports `applied` with no false recovery-required/failed-rollback next steps
and normal observed next-apply behavior.

Environment: macOS arm64 (`darwin 27.2.0`), Node `v24.22.3`, TypeScript
`7.0.2`, zero runtime dependencies, package `agent-skills@1.0.0` from the
worktree. Node 24+ is required.

## Protocol and durability decision

- **Journal**: `kind: "activation-journal"`, schema version `1.0.0`, bounded to
  the latest transaction attempt plus `previous` prior receipt/backup snapshot.
  Contains plan/approval digest, backup digest/path, phase (`prepared`,
  `mutating`, `applied`, `failed`, `rolling-back`, `rolled-back`), ordered
  operation targets with action/source/expected preimage/expected postimage,
  postimage digest and canonical digest. Strict validation fails closed on
  malformed or unknown/incompatible kind/version with an explicit
  `journal-version-incompatible` / `journal-malformed` diagnostic.
- **Ordering**: durable journal `prepared` → durable preimage `backup.json` →
  durable journal `mutating` → atomic target link create/replace (exclusive
  temp + rename inside exact project-local native root) → durable schema
  `1.0.0` receipt → best-effort journal `applied`. If durable preimage/journal
  cannot be established, apply fails closed **before any target mutation**.
- **Write primitive**: same-directory exclusive temp file, `writeSync`,
  `fsyncSync(fd)`, `closeSync`, `renameSync` over final path, `fsyncSync` on
  the parent directory where supported. Unsupported parent-directory fsync
  results (`EINVAL`/`ENOTSUP`/`ENOSYS`/`EPERM`/win32) are reported through
  test hooks, not claimed as power-loss durable.
- **Limits (honest)**: this protects against process termination and gives
  ordered visibility on filesystems that honor file+directory fsync and atomic
  rename. It does **not** claim power-loss durability on unsupported
  filesystems/platforms or virtual/network mounts, provides **no locks/lease or
  concurrent-writer serialization yet** (`SPEC-0183`) and no sandbox/PKI
  protection from a same-user hostile process (see
  [`../security/threat-model.md`](../security/threat-model.md)).
- **Recovery surface**: no new command. `peritia activation apply` detects an
  incomplete/inconsistent journal and refuses (exit 1, zero writes, no
  automatic retry) with `journal-incomplete`/`recovery-required`, per-target
  expected vs observed state and next steps. `peritia activation rollback`
  observes journal+backup+actual targets; matching preimage targets are already
  restored, matching applied-postimage targets are safely restored to preimage,
  unexpected/unreadable/ambiguous targets produce explicit
  `recovery-required` with **zero mutations**, prior applied ownership is
  continued/preserved, and repeated rollback/recovery is an idempotent
  verified no-op. `peritia doctor` exposes additive read-only activation status
  in text+JSON without writing/recovering/following unsafe symlinks.

## Deterministic test evidence

- **Pure journal/version/legacy model** (`scripts/lib/activation.test.mjs`):
  deterministic journal build/digest/round-trip, phase transitions, duplicate
  target/postimage/tamper rejection, future version/kind -> explicit
  `journal-version-incompatible` with null value, legacy v1 receipts/backups
  parse unchanged, future receipt/backup schema -> `receipt-version-incompatible`
  / `backup-version-incompatible`, recovery fields rejected on applied and
  rolled_back receipts with `receipt-malformed`, compensation error strings
  deduplicated.
- **Pure assessment/reconciliation/doctor summary**
  (`scripts/lib/activation.test.mjs`): `assessActivationJournal` for
  prepared/mutating/applied/failed/rolling-back/rolled-back and applied journal
  without matching receipt; `reconcileActivationJournal` classifies every
  operation target as preimage/applied-postimage/unexpected/unreadable with
  deterministic order-independent output, no-op/restore/recovery-required
  decisions, affected targets and next steps; `summarizeActivationState`
  reports inactive/applied/verified-recovery/recovery-required/
  incomplete-journal/broken, broken journal/version errors and next steps.
- **Real process termination** (`scripts/lib/activation.test.mjs`): a real
  Node child process kills itself with `SIGKILL` through adapter hooks (1)
  after the durable backup (journal `prepared`), (2) between mutations after
  operation 0 (journal `mutating`, one link present), (3) before the receipt
  write (journal `mutating`, all links present) and (4) during rollback after
  operation 0 (journal `rolling-back`, receipt still `applied`). Each asserts
  actual filesystem/journal/receipt state, then: the next apply refuses exit 1
  with no snapshot mutation; existing rollback recovers verified to preimage
  and finalizes the journal; repeated rollback is an exit-0 noop with identical
  snapshot; a fresh apply succeeds afterwards.
- **Prior applied ownership**: applying a new transaction over a prior applied
  receipt/backup with an injected post-mutation receipt failure and successful
  compensation restores the prior backup/receipt bytes exactly
  (`prior-state-restored`), and subsequent rollback still rolls back the prior
  transaction. With an injected compensation failure the result is
  `recovery-required`, the failure receipt records it, and the prior receipt/
  backup are preserved verbatim in `journal.previous`.
- **Corruption/version/permissions/ENOSPC/EACCES**: malformed journal JSON and
  future-version journal/receipt fail closed exit 2 with explicit stderr and
  zero snapshot changes; legacy v1 state without a journal still rolls back;
  injected `ENOSPC` on journal write and `EACCES` on backup write fail before
  any target mutation with a failed receipt carrying verified observed
  recovery; a read-only `.peritia/activation` directory (existing CLI test)
  exits 1 with `apply-failed`/`failure-receipt-failed` and zero target/state
  mutation; receipt-write failure reports observed verified restoration without
  masking it.
- **Folded fidelity fixes**: failure recovery observes all transaction targets
  (including the failed-mutation target); compensation errors are deduplicated;
  recovery fields rejected on non-failed receipts; a controlled child-process
  post-mutation compensation failure exits 1 with `failed` +
  `recovery-required` and the existing CLI rollback surfaces the same state as
  refused exit 1 with wrapper parity; adapters replace a touched target with an
  unexpected file, directory or conflicting symlink and verify it is left
  byte-for-byte/untouched while reported `recovery-required` with the other
  targets observed verified (rollback counterpart also leaves an unexpected
  file untouched and keeps receipt/backup bytes identical).
- **Read-only doctor integration** (`scripts/lib/first-run.test.mjs`):
  `peritia doctor --json` after apply reports `activation.status="applied"`,
  journal phase/digest, three `applied-postimage` verified targets and no
  mutation; after a real terminated child apply reports
  `activation.status="incomplete-journal"`, `active=true`,
  `journal.incomplete=true`, `recoveryRequired=true`, affected target and
  rollback next steps while leaving the snapshot byte-identical; text output
  contains the read-only activation section; after existing rollback doctor
  shows the finalized journal. Malformed and version-incompatible journal
  state is reported `activation.status="broken"` with explicit errors/next
  steps and exit semantics for the profile unchanged; a backup-write failure
  before mutation yields `activation.status="verified-recovery"` with
  `backup.exists=false`, no `backup-missing` error and normal recovery next
  steps rather than broken/manual-runbook guidance. No doctor invocation
  wrote, recovered or followed unsafe symlinks.
- **Failed rollback finalization regression** (`scripts/lib/activation.test.mjs`):
  after a verified-compensation rollback failure the journal is `applied`,
  doctor reports applied/not incomplete with no affected targets and the next
  same-digest apply is a no-op; after a recovery-required rollback failure the
  journal is `failed`, doctor reports recovery-required with the affected
  target and `journal.incomplete=false`, the old digest apply no longer reports
  `journal-incomplete`, and a fresh plan digest applies normally to repair the
  state. Compensation failure assertions verify a single raw compensation error
  text with no duplicate target-prefixed representation. A separate regression
  test applies core, enables `python-luminary`, fails the new apply at receipt
  write with verified compensation restoring the prior receipt/backup, asserts
  doctor reports `applied`, journal `failed` but not incomplete, no
  failed-rollback guidance, no failed-new-transaction-only target and only the
  three restored prior targets applied-postimage, then verifies the next apply
  with the same plan digest follows normal observed state and applies
  `python-luminary`, with doctor still `applied`.

## Commands and results

| Command | Result |
| --- | --- |
| `node --test scripts/lib/activation.test.mjs` | exit 0 — `tests 34`, `pass 34`, `fail 0` |
| `node --test scripts/lib/cli.test.mjs` | exit 0 — `tests 26`, `pass 26`, `fail 0` |
| `node --test scripts/lib/first-run.test.mjs` | exit 0 — `tests 15`, `pass 15`, `fail 0` |
| `npx tsc --noEmit` | exit 0 — `TypeScript: No errors found` |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (123 modules, 365 dependencies cruised)` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 494`, `pass 494`, `fail 0` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 13 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0182-activation-durable-recovery-protocol.md --base HEAD~1` | exit 0 — no errors; only the 19 declared files changed |

The scope diff was confirmed with `git diff --name-only HEAD~1` listing exactly
the 19 files declared in `SPEC-0182` (pure model, adapter, two thin CLIs, doctor
adapter, first-run projection, three test files, wrapper, seven docs/evidence/
runbook files and the spec).

## Measured overhead

Measured model-free on the local temp filesystem (`/var/folders/...`, APFS-like
local disk) with Node `v24.22.3` over 25 fresh temporary projects created,
planned, applied with fixed `--created-at`, and rolled back in-process via the
adapter, measuring `performance.now()` around the adapter calls after planning
and capturing `afterWrite` hook counts and final state bytes:

```json
{
  "runs": 25,
  "applyMsMedian": "49.74",
  "applyMsRange": ["48.43", "67.27"],
  "rollbackMsMedian": "27.00",
  "rollbackMsRange": ["24.90", "34.03"],
  "durableStateWritesPerApply": 5,
  "journalBytes": 3723,
  "backupBytes": 1575,
  "receiptBytes": 4498,
  "totalLatestStateBytes": 9796
}
```

Interpretation: the protocol adds three durable journal/inventory writes per
apply (5 state writes vs previously backup+receipt=2), one small bounded
journal file (~3.7 KiB for the 3-skill `core` fixture; no history) and the
corresponding file+parent fsync calls. These are local observations on one
machine/filesystem, not a performance guarantee; slower/network filesystems
will spend more in fsync/rename.

## Honest limitations

- Process termination and ordered visibility are tested with real `SIGKILL`
  child processes and byte/snapshot assertions; power-loss behavior of
  filesystem/journal caches is not claimed and parent-directory fsync
  unsupported results are explicitly degraded/reported. No fsync/power-loss
  guarantee is claimed beyond implemented fsync/atomic-rename behavior.
- No locks, leases, stale-lock recovery, concurrent-writer serialization or
  TOCTOU race hardening exists yet (`SPEC-0183`); same-user concurrent/hostile
  processes are out of scope per the threat model. There is no sandbox, PKI,
  signature or attestation.
- The journal/backup/receipt cover the latest transaction attempt only (plus
  one `previous` snapshot for failure ownership); no history/database/daemon/
  background recovery exists, and there is no new recovery CLI command.
- Effects remain bounded to POSIX symlinks in exact project-local native roots
  (`.opencode/skills`, `.github/skills`, `.claude/skills`) and
  `.peritia/activation/{journal,backup,receipt}.json`; unmanaged, conflict,
  preserved or unexpected entries and global/personal roots are never mutated.
- Doctor activation status is read-only/observational and never readiness or
  approval authority; tests and evidence are model-free temporary-project
  determinism, not a paid behavioural outcome claim.
