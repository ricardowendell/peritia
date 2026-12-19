# Activation domain characterization baseline (SPEC-0193)

Status: **implemented characterization record** for `V2.28.0` (`SPEC-0193`,
`#120` slice 1). This is a read-only baseline of the current activation
domain and its effect adapter **before** any decomposition or extraction:
`src/capabilities/profiles/activation.ts` and
`scripts/lib/activation-io.mjs`. It records what the implementation and
serialized contract actually do, what existing tests cover, and which limits
remain unverified. It does not propose a schema change, refactor, extraction
or new behavior.

Frozen companion artifacts:

- machine-readable baseline/golden fixture:
  [`scripts/lib/fixtures/activation-characterization.json`](../../../scripts/lib/fixtures/activation-characterization.json)
- model-free characterization tests:
  [`scripts/lib/activation-characterization.test.mjs`](../../../scripts/lib/activation-characterization.test.mjs)
- commands, counts, fixture digest, timing baseline and limits:
  [`docs/evals/activation-characterization.md`](../../evals/activation-characterization.md)
- governing spec: [`SPEC-0193`](../../specs/active/SPEC-0193-activation-domain-characterization-baseline.md)

## 1. Reproducible baseline subject

| Item | Observed at baseline |
| --- | --- |
| Subject commit | `5b7beadef958d6267e056c68e77e7d7172ba083b` (`2026-12-19 13:24:47 -0300`, `chore(v2): activate V2.28.0 engineering foundation horizon`) |
| Characterization date | `2026-12-19` |
| Host / runtime | macOS `27.2.1` (Darwin `27.2.0`, arm64), Node `v24.22.3`, npm `11.19.1` |
| `src/capabilities/profiles/activation.ts` | 3,561 lines, 128,035 bytes, SHA-256 `6e84c8b9f2c9daa91cfca08f942d2d0bb34125ab0ef86ccbd43602cf3e61b080` |
| `scripts/lib/activation-io.mjs` | 3,874 lines, 132,460 bytes, SHA-256 `2fd814eeaf8d8be18d7a4721565ec1136d5d609a1bce77e97bb3dcf82bf3116b` |

Both file digests, line/byte counts, declared import specifiers, declared
export names and runtime export keys are asserted by the characterization
test against the baseline section of the fixture. Production files were read
only. The fixture's expected wire objects use fixed timestamps
(`2026-12-18T00:00:00.000Z` / `2026-12-18T00:00:01.000Z`) and fixed fixture
paths (`/repo/skills/...`); no fixture field contains a generated timestamp,
runtime PID, random token or secret.

## 2. Export surfaces and module responsibilities

Export categories below are the actual source/runtime surfaces verified by
`activation-characterization.test.mjs`. Runtime keys were imported read-only
from Node 24 type stripping for `activation.ts` and native ESM for
`activation-io.mjs`.

### 2.1 `src/capabilities/profiles/activation.ts` — 97 exports

Strict TypeScript module; imports only `node:crypto`, `./model.ts` and
`./resolver.ts`. It contains **no** filesystem, process, clock, randomness,
network or model access (the existing source-purity test and the
characterization source check both inspect this). Its only effect-adjacent
operation is deterministic SHA-256 hashing through `node:crypto` in
`activationDigest`; all facts, prior state and timestamps are supplied by
callers. It is therefore an effect-free pure domain model, not a filesystem
actor.

- **12 runtime constants** (exported values):
  `ACTIVATION_SCHEMA_VERSION = "1.0.0"`, `ACTIVATION_BACKUP_KIND =
  "activation-backup"`, `ACTIVATION_RECEIPT_KIND = "activation-receipt"`,
  `ACTIVATION_JOURNAL_KIND = "activation-journal"`,
  `ACTIVATION_JOURNAL_VERSION = ACTIVATION_SCHEMA_VERSION`,
  `ACTIVATION_BACKUP_PATH = ".peritia/activation/backup.json"`,
  `ACTIVATION_RECEIPT_PATH = ".peritia/activation/receipt.json"`,
  `ACTIVATION_JOURNAL_PATH = ".peritia/activation/journal.json"`,
  `ACTIVATION_LOCK_PATH = ".peritia/activation/lock"`,
  `ACTIVATION_LOCK_OWNER_FILE = "owner.json"`,
  `ACTIVATION_LOCK_KIND = "activation-lock"`,
  `ACTIVATION_LOCK_VERSION = ACTIVATION_SCHEMA_VERSION`.
- **33 runtime functions** grouped by responsibility (source line ranges in
  parentheses; all are pure):
  - digest/path/source validation: `activationDigest`, `isSafeSkillId`,
    `isSafeNativeTarget`, `isSafeRelativeActivationTarget`,
    `isSafeActivationSource` (lines 406–440);
  - preimage/postimage observation conversion and matching:
    `preimageFromObservation`, `preimagesEqual`, `observationMatchesPreimage`,
    `postimageMatches`, `recoveryExpectedFromPreimage` (441–517);
  - recovery classification: `classifyActivationRecovery` (543–590) and
    `classifyActivationTargetObservation` (1503–1531);
  - backup/receipt parsing and validation: `parseActivationBackup` (662–763),
    `parseActivationReceipt` (903–1109);
  - journal construction, phase transition, parsing and assessment:
    `journalOperationsFromBackup`, `buildActivationJournal`,
    `withActivationJournalPhase`, `parseActivationJournal`,
    `assessActivationJournal` (1115–1495);
  - reconciliation and read-only doctor summary:
    `reconcileActivationJournal` (1541–1634), `summarizeActivationState`
    (1640–1960);
  - prior ownership / apply / rollback planning:
    `managedTargetsFromPrior`, `buildFailedActivationReceipt`,
    `evaluateActivationApply`, `rollbackTargetsFromState`,
    `planActivationRollback` (1962–2592);
  - cooperative lock model: `buildActivationLockOwner`,
    `parseActivationLockOwner`, `classifyActivationLockObservation`,
    `verifyActivationLockClaim` (2729–3043);
  - path-chain/target revalidation model: `classifyActivationPathChain`,
    `decideActivationCreateSemantics`,
    `classifyActivationTargetRevalidation` (3078–3561).
- **52 type-only exports** (erased at runtime, verified by source export
  inventory in the fixture/test):
  `ActivationAction`, `ActivationAncestorKind`, `ActivationAncestorObservation`,
  `ActivationApplyDecision`, `ActivationApplyInput`, `ActivationApplyTransaction`,
  `ActivationApproval`, `ActivationBackup`, `ActivationBackupTarget`,
  `ActivationCreateSemanticsDecision`, `ActivationDoctorInput`,
  `ActivationDoctorStatus`, `ActivationDoctorTarget`, `ActivationExpectedTarget`,
  `ActivationJournal`, `ActivationJournalAssessment`,
  `ActivationJournalOperation`, `ActivationJournalPhase`,
  `ActivationJournalPrevious`, `ActivationLockClaimDecision`,
  `ActivationLockClassification`, `ActivationLockEntryKind`,
  `ActivationLockObservation`, `ActivationLockOwner`,
  `ActivationLockOwnerObservation`, `ActivationLockState`, `ActivationParseResult`,
  `ActivationPathChainClassification`, `ActivationPathChainKind`,
  `ActivationPostimage`, `ActivationPreimage`, `ActivationPriorState`,
  `ActivationReceipt`, `ActivationReceiptOperation`,
  `ActivationReceiptOperationOutcome`, `ActivationReceiptStatus`,
  `ActivationReconciliationRecord`, `ActivationReconciliationTargetResult`,
  `ActivationRecoveryExpected`, `ActivationRecoveryObserved`,
  `ActivationRecoveryRecord`, `ActivationRecoveryTargetInput`,
  `ActivationRecoveryTargetResult`, `ActivationRevalidationKind`,
  `ActivationRevalidationRecord`, `ActivationRollbackDecision`,
  `ActivationRollbackInput`, `ActivationRollbackOperation`,
  `ActivationRollbackRecord`, `ActivationSummary`, `ActivationTargetOperation`,
  `SealedApproval`.

Total = 12 constants + 33 functions + 52 types = **97 exports**; runtime
import sees exactly the 45 value exports (constants + functions).

### 2.2 `scripts/lib/activation-io.mjs` — 10 exports

Explicit effect adapter. Imports `node:crypto`, `node:fs`, `node:os`,
`node:path`, `node:url`, `../../src/capabilities/profiles/activation.ts` and
`../../src/capabilities/profiles/model.ts`. It owns the filesystem/process
effects and passes observed facts into the pure model.

| Export | Kind | Responsibility |
| --- | --- | --- |
| `ActivationInputError` | class | usage/read/parse/invalid-timestamp input error; CLI maps to exit 2 |
| `ActivationRevalidationError` | class | carries a failed revalidation record from adapter path-chain checks |
| `acquireActivationLock` | function | create state dir chain, transition guard, exclusive lock dir/owner metadata, stale-lock reclaim; returns lock handle or refusal |
| `releaseActivationLock` | function | revalidate ancestor chain, remove only this invocation's `owner.json` and empty lock directory in a `finally` path |
| `resolveCreatedAt` | function | validate `--created-at` ISO-8601 timestamp; omitted uses local clock (`new Date().toISOString()`) |
| `readActivationObservation` | function | read profile/skills/index/prior state and observe project-local native roots read-only for resolver/plan/apply (`priorState.unsafe` reported, not written) |
| `runActivationApply` | async function | acquire/release lock, observe, validate current plan, write journal/backup/mutations/receipt, compensate and report observed recovery on failure |
| `runActivationRollback` | async function | acquire/release lock, read state, verify applied postimage, reconcile interrupted journals, restore/remove managed targets, finalize receipt/journal |
| `formatApplyText` | function | deterministic apply text renderer (CLI non-JSON output) |
| `formatRollbackText` | function | deterministic rollback text renderer (CLI non-JSON output) |

All non-exported helpers in this module are effect/IO helpers or projection
renderers; no test depends on private helpers. The 10 runtime keys are
asserted exactly against the fixture.

## 3. Callers, entry points, tests, docs and dependency direction

### 3.1 Dependency direction (actual edges)

```
bin/peritia.mjs (static dispatch only; no activation imports)
  ├─ spawns scripts/activation-apply.mjs
  ├─ spawns scripts/activation-rollback.mjs
  ├─ spawns scripts/capability-profile.mjs
  ├─ spawns scripts/profile-init.mjs
  └─ spawns scripts/project-doctor.mjs

scripts/activation-apply.mjs ──imports──> scripts/lib/activation-io.mjs
  (ActivationInputError, runActivationApply, formatApplyText)
scripts/activation-rollback.mjs ──imports──> scripts/lib/activation-io.mjs
  (ActivationInputError, runActivationRollback, formatRollbackText)
scripts/capability-profile.mjs ──imports──> scripts/lib/activation-io.mjs (readActivationObservation)
scripts/profile-init.mjs ──imports──> src/capabilities/profiles/first-run.ts (buildFirstRunProfile)
scripts/lib/activation-io.mjs ──imports──> src/capabilities/profiles/activation.ts
                               ──imports──> src/capabilities/profiles/model.ts
scripts/project-doctor.mjs ──imports──> src/capabilities/profiles/activation.ts (isSafeRelativeActivationTarget)
                            ──imports──> src/capabilities/profiles/first-run.ts
src/capabilities/profiles/first-run.ts ──imports──> ./activation.ts (summarizeActivationState)
src/capabilities/profiles/activation.ts ──imports──> ./model.ts, ./resolver.ts, node:crypto
```

There is no cycle and no effectful import in `activation.ts`.
`scripts/lib/activation-io.mjs` defines and exports `runActivationApply`,
`runActivationRollback`, the lock/release functions,
`readActivationObservation`, `resolveCreatedAt`, the two error classes and the
two text formatters. The thin `scripts/activation-apply.mjs` and
`scripts/activation-rollback.mjs` CLIs are the production importers of
`runActivationApply`/`runActivationRollback` and the text formatters (plus
`ActivationInputError`); `scripts/capability-profile.mjs` is the production
importer of `readActivationObservation`. `acquireActivationLock`,
`releaseActivationLock`, `resolveCreatedAt` and `ActivationRevalidationError`
are consumed inside the adapter's own run functions (and are public exports
imported directly by tests); no other production script imports them.
`project-doctor.mjs` imports only `isSafeRelativeActivationTarget` from the
pure model (and `first-run.ts`) and reads activation state files with its own
read-only helpers; it does not import `activation-io.mjs`. `profile-init.mjs`
imports `first-run.ts` only. `bin/peritia.mjs` only forwards argv to existing
scripts and does not import activation modules.

### 3.2 Callers and public entry points

- **`peritia activation apply`** → `bin/peritia.mjs` static dispatch →
  `scripts/activation-apply.mjs` → `runActivationApply` →
  `formatApplyText` or JSON; exits 0 applied/no-op, 1 refused/failed, 2
  usage/read/parse/invalid timestamp.
- **`peritia activation rollback`** → `bin/peritia.mjs` →
  `scripts/activation-rollback.mjs` → `runActivationRollback` →
  `formatRollbackText` or JSON; exits 0 rolled_back/no-op, 1 refused/failed,
  2 usage/read/parse/invalid timestamp.
- **`peritia activation plan`** → `bin/peritia.mjs` →
  `scripts/capability-profile.mjs` → `readActivationObservation` +
  `resolveCapabilityProfile`; read-only, exit 0/1/2.
- **`peritia doctor --json`** → `bin/peritia.mjs` →
  `scripts/project-doctor.mjs` → read-only activation state/target
  observation + `first-run.ts`/`summarizeActivationState`; read-only status
  values, exit 0/1/2 by profile/report rules.
- **`peritia init`** → `bin/peritia.mjs` → `scripts/profile-init.mjs` →
  `first-run.ts`; does not touch activation state.
- **Library consumers/tests** import `activation.ts` and
  `activation-io.mjs` directly (public exports only).

### 3.3 Tests and release allowlist

- `scripts/lib/activation.test.mjs` (4,992 lines at baseline) directly
  imports both modules and spawns direct CLIs; it is the primary safety
  suite (pure model, source purity/import assertion for `activation.ts` at
  lines 211-224, fault hooks, real `SIGKILL` children, stale-lock and race
  injections, and failed-rollback doctor assertions at lines 3304/3466).
- `scripts/lib/cli.test.mjs` imports `buildActivationLockOwner`, spawns the
  wrapper/direct scripts for parity/help/exit/code and lock refusal behavior.
- `scripts/lib/first-run.test.mjs` checks `first-run.ts` source purity/
  import list (including its `./activation.ts` import, lines 169-182), not
  `activation.ts` purity, and exercises read-only doctor activation status
  for applied/incomplete journal, broken/malformed state, verified recovery
  without a backup, and post-rollback journal state (lines 821, 923-935,
  941, 983). It has no failed-rollback doctor assertion; that coverage is in
  `scripts/lib/activation.test.mjs` lines 3304/3466.
- `scripts/lib/release-archive.mjs` allowlists
  `scripts/lib/activation-io.mjs` in `RUNTIME_LIBRARY_FILES` and
  `src/capabilities/profiles/activation.ts` in `REQUIRED_RUNTIME_FILES`;
  `scripts/lib/release-archive.test.mjs` pins that closure and excludes
  `.test.mjs`/fixtures. The new characterization fixture/test are test/dev
  artifacts and are excluded by those release rules.
- `scripts/lib/activation-characterization.test.mjs` (new, this slice) uses
  only public exports, the frozen fixture, temporary projects/skills with
  isolated `HOME`/temp dirs, and existing CLI scripts; cleanup is asserted.

### 3.4 Documentation map

- Protocol/authority/runbook: `docs/analysis/profiles/activation.md`,
  `docs/analysis/profiles/activation-recovery.md`.
- Historical evidence (unchanged by this slice):
  `docs/evals/activation-apply.md`, `activation-recovery.md`,
  `activation-recovery-protocol.md`, `activation-concurrency.md`.
- CLI/security/quality references: `docs/cli.md`,
  `docs/security/threat-model.md`,
  `docs/analysis/quality/quality-attribute-baselines.md`.
- Horizon/planning references: `docs/milestones/V2.28.0.md`,
  `docs/milestones/README.md`, `docs/roadmap.md`,
  `docs/strategy/v2/reconciliation.md`.

## 4. Frozen v1 wire/serialization/digest contract

All state is project-local under `.peritia/activation/`. The paths,
constants, field orders and digests below are asserted by the fixture and
tests.

### 4.1 Paths, kinds, versions and field order

- Schema version everywhere: `"1.0.0"` (`ACTIVATION_SCHEMA_VERSION`).
- `backup.json`: kind `"activation-backup"`, path
  `.peritia/activation/backup.json`, field order
  `kind, version, createdAt, planDigest, approval, targets, digest`.
  Target order fields: `target, host, skillId, action, source, preimage,
  managed` (`managed: true`).
- `receipt.json`: kind `"activation-receipt"`, path
  `.peritia/activation/receipt.json`, field order
  `kind, version, status, createdAt, planDigest, approval, backupPath,
  backupDigest, operations, summary, postimage, postimageDigest, rollback,
  error, digest`; failed receipts insert optional `recovery` before `digest`
  (`kind, ..., error, recovery, digest`). Statuses: `applied`,
  `rolled_back`, `failed`. Operation fields: `action, outcome, host, skillId,
  target, source, reason`; outcomes: `created`, `replaced`, `skipped`,
  `preserved`, `failed`; summary fields: `created, replaced, skipped,
  preserved`. Rollback record fields: `createdAt, operations, postimage,
  postimageDigest`; rollback operation fields: `target, host, skillId,
  action, source, outcome` (`removed`/`restored`).
- `journal.json`: kind `"activation-journal"`, path
  `.peritia/activation/journal.json`, field order
  `kind, version, createdAt, planDigest, approval, backupPath, backupDigest,
  phase, operations, postimage, postimageDigest, previous, digest`.
  Phases (ordered in fixture/test): `prepared, mutating, applied, failed,
  rolling-back, rolled-back`. Operation fields: `target, host, skillId,
  action, source, preimage, postimage`; `previous` fields:
  `receipt, backup`.
- Lock: directory `.peritia/activation/lock`, owner file `owner.json`,
  owner kind `"activation-lock"`, version `"1.0.0"`, field order
  `kind, version, pid, ownerToken, nonce, createdAt, seenAt, host, digest`.
  Owner `pid` positive integer; `ownerToken`/`nonce` match
  `^[A-Za-z0-9][A-Za-z0-9._:-]*$`; `host` non-empty string or `null`.
  Transition guard is an ephemeral symlink at `.peritia/activation/lock.guard`
  whose link target is compact JSON metadata with field order
  `version, pid, token, createdAt, host` (`version: 1`).
- Preimage variants: `missing` (`{kind}`), `symlink` (`kind, target,
  skillId, managed, dangling`), `directory` (`kind, skillId, unmanaged`),
  `file` (`kind, unmanaged`), `unknown` (`kind, reason`). Postimage shape:
  `{ targets: { <relative target>: preimage } }`, keys sorted
  lexicographically.
- Recovery records: expected `absent | symlink | unsupported`; observed
  `absent | symlink | file | directory | other | unreadable`; record fields
  `outcome, verified, expectedState, targets, affectedTargets, errors,
  nextSteps, message`; target fields `target, verified, expected, observed,
  error`. Reconciliation adds `decision` (`noop`/`restore`/
  `recovery-required`), `safeToRestore`, preimage/postimage/unexpected/
  unreadable target lists; doctor target fields `target, observed,
  expectedPreimage, expectedPostimage, state, verified, error`; doctor status
  fields `status, active, summary, journal, receipt, backup, targets,
  affectedTargets, errors, nextSteps, readOnly` (`readOnly: true`), with
  statuses `inactive, applied, rolled_back, failed, verified-recovery,
  recovery-required, incomplete-journal, broken`.
- Native host roots (fixed in `model.ts`, asserted through path helpers):
  `opencode -> .opencode/skills`, `copilot -> .github/skills`,
  `claude -> .claude/skills`; actions are only `create-link` and
  `replace-managed`.

### 4.2 Digest domains and ordering

- `activationDigest(value)` = `sha256:` + SHA-256 hex of `canonicalJson`
  (recursive lexicographic key sort, arrays in order, no whitespace).
- Backup digest = `activationDigest(backup without digest)`; receipt digest =
  `activationDigest(receipt without digest)`; journal digest =
  `activationDigest(journal without digest)`; lock-owner digest =
  `activationDigest(lock owner without digest)`.
- `postimageDigest = activationDigest(postimage)` on receipts and journal;
  `rollback.postimageDigest = activationDigest(rollback.postimage)` on
  rolled-back receipts. The rollback record itself has no separate digest;
  the receipt digest covers the rollback record and its postimage digest.
- `planDigest` is the resolver plan digest supplied/validated by the caller;
  `approval = { planDigest, yes: true }` is sealed into backup/receipt/journal.
  `backupDigest` in receipt/journal binds the exact backup; journal
  `previous` optionally snapshots the prior applied receipt/backup.
- Ordering is deterministic: operations follow resolver plan order (touched
  targets follow that order); postimage maps sort target keys; recovery and
  reconciliation target lists sort by target string; diagnostics are sorted
  by `sortDiagnostics` (code, subject, message, severity rank); state files
  are `JSON.stringify(value, null, 2) + "\n"`. All snapshot cases recompute
  to identical digests on repeat; no timestamp is generated by pure helpers.
- `resolveCreatedAt` validates `--created-at` as ISO-8601 with `Z` or
  `HH:MM` offset; omitted value uses the process clock. Invalid timestamps
  throw `ActivationInputError` and CLI exits 2.

## 5. State machine, authority and preconditions

- **Authority and approval:** a new (non-idempotent) apply requires the
  supplied `--plan-digest` to equal the current resolver plan digest and
  explicit `--yes`; missing/mismatched digest or unconfirmed approval refuses
  with no writes. The current resolution is always validated before
  idempotence: blocking/conflict/unknown/unsafe findings or any error
  diagnostics refuse even if a prior applied receipt matches an old digest.
  One deliberate exception precedes the plan-digest-mismatch check: when the
  approval digest equals a prior applied receipt's `planDigest`, the current
  resolution has no error diagnostics and no `create-link`/`replace-managed`
  operations, and observed targets match that prior receipt's postimage,
  `evaluateActivationApply` returns `noop` (`idempotent: true`, `planDigest`
  = prior receipt digest) even when the current `resolutionDigest` differs.
  The frozen `pureApply.idempotentRepeat` case records this: approval/prior
  receipt `planDigest` `sha256:1bdc8fe1...` versus current resolution
  `sha256:93b9cdb6...`; missing `--yes` still refuses that repeat input. A
  fresh skip/preserve-only plan returns `noop` only after exact current-digest
  approval.
- **Managed ownership:** `replace-managed` is authorized only when prior
  applied receipt operations (`created`/`replaced`) or managed postimage
  prove ownership, or (with no prior receipt) a prior backup target proves
  ownership; otherwise `managed-ownership-unproven` refuses. An unmanaged
  file/directory/symlink or unknown target is preserved/refused, never
  overwritten.
- **Apply progression (inside cooperative lock):** observe current facts
  and prior state → refuse unsafe state path / incomplete journal (no
  mutation, no retry) → evaluate current plan → resolve decision
  (`apply`/`noop`/`refused`) → preflight safety (safe native target/source,
  host root, preimage still matches) → durable journal `prepared` → durable
  backup → durable journal `mutating` → per target revalidate chain/target
  and mutate (`create-link` exclusive no-clobber symlink; `replace-managed`
  temp symlink + revalidated rename) → durable applied receipt → best-effort
  journal `applied`. Any failure after mutation starts compensates in
  reverse only targets matching produced state, observes every touched
  target, and reports `verified` only if all match expected preimage;
  otherwise `recovery-required` with expected/observed facts, errors and
  next steps. Failure writes a failed receipt when state dir/backup allows
  and finalizes journal `failed`; prior applied backup/receipt is restored on
  verified failure (`prior-state-restored`) or preserved in `previous` on
  recovery-required.
- **No-op rules:** repeat apply with matching applied receipt plan digest,
  no eligible operations and matching observed postimage returns `noop`
  (`idempotent: true`) with zero writes. A fresh plan with only
  `skip`/`preserve` operations still requires approval and returns `noop`
  (`skip-only`) with no backup/receipt/state directory write.
- **Rollback progression:** read receipt/backup; refuse missing/malformed/
  schema-incompatible receipt, missing/mismatched backup, unsafe
  target/preimage, `failed` receipt (`receipt-not-applied`), or postimage
  drift on an `applied` receipt with zero removals. A `rolled_back` receipt
  takes the idempotent path: it verifies the restored preimage state and
  returns `noop` (`idempotent: true`) when every target matches, or refuses
  `rollback-drift` with zero removals when restored state drifted (it is not
  treated as a `receipt-not-applied` error). Only for an `applied` receipt
  after verification: write journal `rolling-back`, remove `create-link`
  targets (matching applied postimage), restore `replace-managed` preimages
  via revalidated temp-symlink + rename, write `rolled_back` receipt with
  rollback record, finalize journal `rolled-back`.
- **Interrupted transactions:** journal phases `prepared`/`mutating` without
  a matching applied receipt, `rolling-back` without matching rolled-back
  receipt, or `applied` without matching receipt/backup are incomplete/
  recovery-required. `apply` refuses with `journal-incomplete`/
  `recovery-required` and zero writes. `rollback` observes journal targets
  and reconciles: preimage matching targets are already restored, postimage
  matching targets are restored, unexpected/unreadable targets produce
  `recovery-required` with zero mutations. Prior applied receipt/backup in
  `previous` is handled/continued; legacy v1 receipts/backups without journal
  remain readable.
- **Read-only doctor:** reports status from files and target observations
  without taking the lock, writing, recovering or following unsafe symlinks.
  Failed receipt with `recovery.outcome === "verified"` is reported
  `verified-recovery` (even without a backup file); malformed/unsupported
  state is an explicit `broken` finding. Doctor is informational, not
  readiness/authority.

## 6. Critical failure seams and coverage map

Coverage claims below refer to the existing tests at baseline plus the new
characterization test. Ranges/names are in `scripts/lib/activation.test.mjs`
unless another file is named.

| Seam | Actual behavior | Existing coverage | New characterization coverage | Gaps / unverified limits |
| --- | --- | --- | --- | --- |
| Cooperative lock live/malformed/unknown-version/unsafe/unreadable/permission refusal | `acquireTransitionGuard` + `acquireLockUnderGuard`; `classifyActivationLockObservation`; refusal diagnostics `lock-busy`/`lock-malformed`/`lock-incompatible`/`lock-unsafe`/`lock-unreadable` with zero writes, no retry | activation.test lock classification/config + live, malformed, unknown-version, unsafe/symlink, permission locks and subprocess contention (`3579`, `4063`, `4299`, `4623`+); cli.test lock refusals/wrapper parity (`1770`+) | pure owner build/parse/classify/claim cases; live `acquireActivationLock` refusal via `runActivationApply`; plan/doctor with live lock fixture unchanged | No cross-host/NFS/distributed/cross-user lock; same-user hostile process out of scope; platform coverage macOS only |
| Stale lock reclaim / no-clobber restore / transition guard | atomic rename claim, token/liveness/host recheck, remove only `owner.json` + empty dir, restore no-clobber if token differs/live/unsafe, exclusive mkdir guard | activation.test killed holder stale reclaim (`4147`), concurrent reclaimers (`4218`), guard serialization (`4623`+), stale guard (`4709`), partial cleanup (`4761`), empty-dir restore (`4803`), first-touch race (`4866`, `4897`), release revalidation (`4953`) | pure claim cases: matching dead reclaimed; `tokenDiffers` uses a valid digest for owner token `other-token` and asserts observed token/`differs from observed stale token` reason (not malformed); live-after-claim/malformed-digest/unavailable restore; pure lock classification live/unknown/host-mismatch/stale/unsafe/unreadable/malformed/incompatible | No platform clocks/PID wrap/namespace behavior; guard crash recovery only cooperative same-user |
| Path-chain (`lstat`/`realpath`) and target revalidation | `classifyActivationPathChain`/`classifyActivationTargetRevalidation`; parent swap, symlink ancestor, outside root, missing/not-dir/unreadable, target appeared/changed/drift/unmanaged/conflicting, unsupported create semantics; checks before mutations/state writes/release/compensation | activation.test pure revalidation (`3730`) and race injections parent swap/escape/target appearance/drift/no-clobber/compensation (`4416`+); existing mismatch tests (`1250` etc) | pure path-chain 8 cases, 5 create semantics, 9 target revalidation cases; CLI filesystem snapshots; rollback drift plan | Final-instant TOCTOU between final revalidation and unconditional rename/unlink is documented residual hostile same-user race; no kernel-level file identity (`openat`/`RENAME_NOREPLACE`) |
| Durable state write ordering (`temp` O_EXCL, file fsync, rename, parent fsync) | `writeStateFileAtomic`: same-directory unique exclusive temp, write+fsync+close, revalidate, rename, parent-dir fsync; unsupported parent fsync codes reported via `afterWrite`; unsupported doesn't claim power-loss durability | activation.test backup-before-mutation and journal ordering, ENOSPC/EACCES failures (`3125` etc), failure receipts/compensation (`1597` etc), real SIGKILL after backup/between mutations/before receipt (`2730`+), lock/atomic write tests | ENOSPC `beforeWrite` failure before mutation; mid-apply `afterOperation` interruption with compensation; normalized artifact digests/metadata; zero writes on refused calls | Parent-directory fsync unsupported-result path is not forced by a public hook on this host (no `EINVAL`/`ENOTSUP` injection); no power-loss/crash simulation; virtual/network filesystem and Windows/Linux runtime unobserved |
| No-clobber create / replace rename | `create-link` uses `symlinkSync` directly (EEXIST refuses; no overwrite); replace/restore uses `atomicSymlinkWrite` unique temp symlink + revalidated rename; only own temp cleaned | activation.test no-clobber create/race and temp-collision preserve (`1548`, `4416`+ etc), replace/rollback (`1702`, `1852`) | pure create semantics (exclusive vs unsupported), target appeared/unmanaged, replace drift/match; CLI apply snapshot | Rename/unlink unconditional after revalidation (documented residual race); no Windows support |
| Compensation and observed recovery (apply/rollback) | reverse-order compensation only matching produced state, observe all targets (`lstat`/`readlink`, no follow), classify verified vs recovery-required, preserve original+compensation errors, failed receipt/journal, prior ownership restore/preserve, idempotent recovery | activation.test compensation failures (`1992`, `2137`), receipt-write failure (`2089`), unexpected entries (`3182`), prior ownership (`2900`), rollback finalization and failed-rollback doctor (`3304`, `3466`); first-run doctor applied/incomplete/broken/verified-recovery/post-rollback (`821`, `923-935`, `941`, `983`) | pure recovery classification verified/required, failed receipt parse/tamper/version, reconcile noop/restore/unexpected/unreadable/missing observation, doctor statuses; mid-apply interruption result/artifacts/fs; rollback plan apply/noop/drift/failed/missing | Real `SIGKILL` interruption/recovery is covered by existing activation.test/first-run; new characterization uses public hook interruption and does not duplicate it; no hostile/unmanaged repair or automatic retry |
| Permissions / read errors / malformed state / unsupported versions | input/read errors throw `ActivationInputError` (exit 2); malformed receipt/backup/journal failure; unknown kind/version fails closed; state/read-only doctor reports broken; permission/ENOSPC fail closed | activation.test malformed/null/unsupported state (`1434`, `3034`), ENOSPC/EACCES (`3125`), permission CLI (`cli.test`), first-run broken/doctor (`941`+); docs runbook | future version journal/receipt/lock diagnostics, malformed journal duplicate/tamper, doctor broken, ENOSPC before mutation, refused zero-write | Some error-code-specific messages depend on OS error strings; not exhaustively enumerated per platform |
| Concurrent writers / process interruption / SIGKILL | lock refusal prevents concurrent writers; real child `SIGKILL` leaves `prepared`/`mutating`/`rolling-back` journals; next apply refuses; rollback reconciles verified/idempotent | activation.test subprocess contention/stale reclaim (`4063`+), SIGKILL apply/rollback (`2730`, `2842`), first-run interrupted doctor (`821`) | live lock refusal via public JS API; no new SIGKILL test | `SIGKILL`/concurrent-process behavior is mapped to existing tests/docs rather than re-run in the bounded characterization; no power-loss/OS crash guarantee |
| Read-only plan/doctor/refused calls | `capability-profile`, `project-doctor`, refused apply/rollback do not write state; plan/doctor never take lock | activation.test zero-write refusals/plan/doctor; cli.test lock-free plan/doctor parity; first-run doctor read-only | full before/after hash snapshots for plan, fresh doctor, applied doctor, repeat apply/rollback, refused apply/rollback, plan/doctor with live lock; normalized output/artifact/fs snapshots | Plan digest is path-dependent on absolute skill paths; CLI fixture normalizes `<temp>` paths and `<sha256>` values while separate pure fixture freezes exact digests and CLI tests assert digest relationships/recomputation |

## 7. Change coupling and history hotspots (observations only)

History available at baseline for these two modules (same-day sequence on
2026-12-18, all reachable from `5b7bead`):

| Commit | Subject | Observed co-change / volume |
| --- | --- | --- |
| `cb82866` | `feat(activation): add authorized project-local apply and rollback` | initial `activation.ts` + `activation-io.mjs` (1,327 + 1,332 lines), wrapper/CLI, `activation.test.mjs` (1,419 lines), profile protocol/evidence docs |
| `118d58e` | `fix(activation): validate current plan and share managed observation` | both modules + `activation.test.mjs` + profile docs; `capability-profile.mjs` shared observation |
| `efcd24a` | `fix(activation): report observed recovery on failed apply/rollback` | both modules + recovery tests + CLI help/evidence docs |
| `13a0aa6` | `feat(activation): add durable journal and recovery protocol` | both modules (975 + 964 lines), doctor/first-run/wrapper/tests and evidence docs |
| `3e76e7f` | `fix(activation): finalize rollback journal and fix recovery reporting` | both modules + rollback/first-run tests + docs |
| `0cc648a` | `fix(activation): scope doctor failed-rollback recovery to applied transaction` | `activation.ts` (+23/-8), `activation.test.mjs` (+111), profile protocol/recovery-protocol docs (+7/-1, +27/-15); `activation-io.mjs` unchanged |
| `efda4f1` | `feat(activation): add exclusive project lock and race hardening` | both modules (976 + 1,033 lines), tests (1,078 lines), CLI/wrapper/docs |
| `48d6b5d` | `fix(activation): serialize stale reclaim and harden lock cleanup` | `activation-io.mjs` (+563/-97), `activation.test.mjs` (+377), profile recovery/concurrency docs; `activation.ts` unchanged |

Observed coupling: most domain slices co-changed the pure model and adapter
together (`cb82866`, `118d58e`, `efcd24a`, `13a0aa6`, `3e76e7f`, `efda4f1`)
plus `activation.test.mjs` and protocol/evidence docs. Two slices are
deliberately narrower: `0cc648a` changed only `activation.ts`,
`activation.test.mjs` and docs (adapter untouched), while `48d6b5d` changed
`activation-io.mjs`, `activation.test.mjs` and docs (pure model untouched).
Some lock/recovery slices also co-changed `cli.test.mjs`/`first-run.test.mjs`
(e.g. `efcd24a`, `13a0aa6`, `3e76e7f`, `efda4f1`); not every commit touched
all four files. There is no circular dependency and no test-only private hook
export in the modules. High-churn areas are the adapter lock/run
orchestration and the pure journal/recovery/lock/revalidation validators.
This is descriptive history, not a refactor recommendation.

## 8. Responsibility map and candidate seams (observations only)

Pure module:

- **Wire/schema & digest helpers** (`activation.ts` 36–1109): constants,
  canonical digest, path/source predicates, preimage/postimage helpers,
  backup/receipt parsers and validators.
- **Journal & recovery/doctor projection** (1111–1960): journal builders,
  strict parser/version refusal, phase assessment, reconciliation, recovery
  target classification, read-only doctor summary.
- **Apply/rollback decision planning** (1962–2592): managed ownership proof,
  apply decision/transaction sealing, failed receipt builder, rollback
  target extraction and rollback/noop/refusal planning.
- **Cooperative lock model** (2594–3043): owner build/parse/classify,
  ignore-live guarantees, stale-candidate classification and claim
  restore/reclaim verification.
- **Path-chain/target revalidation model** (3045–3561): ancestor chain
  classification, create/rename/unlink semantics, expected vs observed
  revalidation records and messages.

Effect adapter:

- **Path/lock lifecycle** (`activation-io.mjs` 100–1176): containment chain,
  transition guard, stale claim/restore/removal, lock refusal and
  release-only-own-token.
- **Revalidation/state IO** (1178–1693): lstat/realpath ancestor
  observation, revalidation error class, timestamp validation, prior state
  reading, atomic temp/fsync/rename state writes.
- **Observation and result builders** (1695–2034): project facts/skills
  digest observation, read-only observation API, apply/rollback result
  structures.
- **Symlink mutation and compensation** (2036–2200): no-clobber/atomic
  symlink write, reverse compensation for apply/rollback entries.
- **Apply orchestration** (2202–2759): lock, preflight, journal/backup/
  mutation/receipt ordering, failure compensation and prior ownership
  restoration.
- **Rollback/recovery orchestration** (2761–3774): expected postimage
  synthesis, safety checks, interrupted-journal recovery, rollback
  mutation/finalization and failure handling.
- **Text formatting** (3776–3874): apply/rollback text renderers.

These clusters are **observations** of current load-bearing boundaries and
existing internal seams; no extraction, new schema, interface change,
adapter port or move is proposed in this slice. Any later decomposition must
pass this characterization fixture/test plus the existing safety suite.

## 9. Characterization test and fixture coverage

`scripts/lib/activation-characterization.test.mjs` (8 model-free tests,
temporary fixtures only, isolated `HOME`/XDG/TMP and cleanup assertion)
asserts:

1. exact baseline file line/byte/SHA-256, imports, declared exports and
   runtime export surfaces for both modules, plus all wire constants;
2. canonical digest, path-safety, preimage/recovery-expected, and six pure
   apply decisions including create, replace-managed, unproven refusal,
   idempotent no-op, skip-only preserve and stale-digest refusal, with exact
   backup/receipt digests and field order;
3. journal build/phase digests, strict parse/version/duplicate/tamper
   refusals, phase assessments, five reconciliation cases, recovery
   classification, failed receipt round-trip/tamper, target observation and
   six doctor summary states;
4. lock owner build/parse/round-trip/version/field validation, 12 lock
   classification cases, 5 claim decisions (including a digest-valid
   `tokenDiffers` claim asserting the token-difference restore/refusal
   reason, not malformed metadata), 8 path-chain cases, 5 create semantics
   cases and 9 target revalidation cases;
5. ownership extraction and six rollback planning cases (apply/noop/drift/
   missing receipt/failed receipt/missing backup) with exact rolled-back
   receipt digest;
6. `resolveCreatedAt` valid/invalid/omitted behavior;
7. isolated temporary project + temp skills fixture running existing
   `capability-profile`, `activation-apply`, `activation-rollback` and
   `project-doctor` CLIs with fixed timestamps, comparing normalized
   outputs, artifacts, filesystem shape, repeat no-op identity, refused
   zero-write, and plan/doctor read-only zero-write including a held live
   lock fixture;
8. public-hook cases: real acquired lock busy refusal (zero writes), ENOSPC
   on first journal write (fails closed before mutation, failed receipt with
   verified observed recovery), and interruption after operation 1 via
   `afterOperation` (compensation, failed receipt/journal, verified recovery,
   no remaining target symlinks).

The fixture is deterministic: no generated timestamps/secrets; temp roots
appear only as normalized `<temp>` tokens and digests as `<sha256>` in CLI
snapshots, while pure fixed-input snapshots retain exact digest values.
Unverified/duplicate-coverage limits are documented in
[`docs/evals/activation-characterization.md`](../../evals/activation-characterization.md).
