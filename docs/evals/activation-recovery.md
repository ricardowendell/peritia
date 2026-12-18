# Activation recovery integrity evidence (SPEC-0179)

Deterministic, model-free evidence for the `V2.23.0` activation recovery
integrity slice: observed post-compensation reporting for failed apply and
rollback, pure recovery classification, per-target expected/observed state,
preserved original/compensation errors, failure-receipt handling, additive
schema `1.0.0` recovery fields with v1 compatibility, and preservation of
normal apply/rollback/no-op/refused/drift/CLI contracts. No behavioural/paid
eval draw, model call, network call, shell invocation from the tooling or
global root mutation was performed. Fault-injection fixtures ran under
temporary directories outside the repository and were removed; project and
isolated `HOME` snapshots were compared before/after where a test exercises
global non-mutation.

Environment: macOS arm64, Node `v24.22.3`, TypeScript `7.0.2` (pinned dev
tooling, zero runtime dependency), package `agent-skills@1.0.0` from the
worktree. Node 24+ is required for the CLI and TypeScript checks.

## Reproduced compensation-reporting defects and regression tests

Before the fix, `scripts/lib/activation-io.mjs` trusted attempted compensation:
`autoRestoreApplied` errors were only appended after a message that still said
`apply failed and was auto-restored`, and the rollback failure path swallowed
compensation errors inside `try {} catch {}` while always reporting
`rollback failed and was reverted`. The new tests were written first and failed
before implementation (`classifyActivationRecovery` was not exported and CLI
help still promised unconditional auto-restore); after implementation the
deterministic fault-injection tests assert actual filesystem state, receipt
bytes/contents and result/exit state rather than only message text:

- **Apply compensation failure** (`runActivationApply` hooks inject an
  operation failure at `beforeOperation` index 1 and a compensation failure at
  `beforeCompensation` for `.opencode/skills/find-blind-spots`): the first
  created link remains a real symlink to `<repo>/skills/find-blind-spots` while
  the later targets are absent, the unmanaged note file is byte-identical, the
  failure receipt records `status: "failed"`, the original error and the same
  `recovery` record (`outcome: "recovery-required"`, `expectedState: "preimage"`,
  expected `{kind:"absent"}`, observed `{kind:"symlink", target: ...}`, affected
  target, original+compensation errors, next steps); the result exits failed
  (`status: "failed"`, `ok: false`) with no `auto-restored`/`reverted` claim.
- **Apply receipt-write failure** (`beforeWrite` throws for `kind: "receipt"`):
  all three created links are removed before observation, the result carries
  `recovery.outcome: "verified"` with all three targets observed `absent`
  matching expected preimage, `apply-failed` and `failure-receipt-failed`
  diagnostics are both present, the backup remains, no receipt is left behind
  and the observed recovery outcome is not masked.
- **Rollback compensation failure** (`runActivationRollback` hooks fail at
  `beforeOperation` index 1 and fail compensation for the first target): the
  first target is observed absent versus its expected applied symlink, later
  targets remain applied, the unmanaged file is unchanged, the applied receipt
  and backup files are byte-identical (never updated to `rolled_back`), and the
  result reports `recovery-required` with expected/observed state, affected
  target, original+compensation errors and next steps, never `reverted`.
- **Rollback receipt-write failure with successful compensation**: all rollback
  removals complete, the receipt write fails, compensation recreates all three
  applied links, observation verifies the applied postimage (`outcome:
  "verified"`), and the applied receipt bytes remain unchanged.
- **CLI/wrapper failures** (`scripts/lib/cli.test.mjs`): apply/rollback help
  text reports observed recovery/`recovery-required` and no longer claims
  unconditional auto-restore; a read-only `.peritia/activation` directory makes
  apply fail before mutation with exit 1, `status: "failed"` and
  `apply-failed`/`failure-receipt-failed` diagnostics, direct-script and
  wrapper output matching after normalizing PID-bearing temp paths, zero
  project/state writes and unchanged isolated `HOME`.
- **Pure recovery classification and v1 compatibility**:
  `classifyActivationRecovery`/`recoveryExpectedFromPreimage` classify verified
  preimage/applied-postimage, absent, symlink mismatch, file, directory, other
  and unreadable observations deterministically and order-independently, with
  expected/observed kind/target, affected targets, read/compensation errors and
  next steps; receipts/backups without recovery fields parse unchanged, additive
  recovery records round-trip, tampered records fail the digest and malformed
  records produce `receipt-malformed`.

## Commands and results

| Command | Result |
| --- | --- |
| `node --test scripts/lib/activation.test.mjs` | exit 0 — `tests 22`, `pass 22`, `fail 0` |
| `node --test scripts/lib/cli.test.mjs` | exit 0 — `tests 25`, `pass 25`, `fail 0` |
| `npx tsc --noEmit` | exit 0 — `TypeScript: No errors found` |
| `npm run --silent boundaries` | exit 0 — `✔ no dependency violations found (119 modules, 357 dependencies cruised)` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 454`, `pass 454`, `fail 0` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0179-activation-recovery-integrity.md --base HEAD~1` | exit 0 — no errors/warnings; only the 16 declared files changed |

The scope diff was confirmed with
`git diff --name-only HEAD~1` listing exactly the 16 files declared in
`SPEC-0179` (pure model, adapter, two thin CLIs, wrapper, two test files, and
the eight documentation/evidence/spec files).

## Honest limitations

- Recovery reporting is observation-based for the attempted apply/rollback
  transaction only; it is not a durable transaction journal or progress/intent
  file, provides no fsync/power-loss crash-durability guarantee, and does not
  resume a crashed process.
- No locks, lease or concurrent-writer serialization exists; same-user hostile
  races are out of scope in this slice, and there is no automatic retry on
  ambiguous state.
- No `peritia activation recovery`/doctor command, cleanup/repair tool or
  schema/version migration exists; incomplete recovery exits 1 with manual
  inspect-first next steps and leaves unrelated/unmanaged/unknown/unexpected
  entries untouched. Recovery fields on failed receipts are optional additive
  schema `1.0.0` data.
- Effects are limited to POSIX symlinks in exact project-local native roots
  (`.opencode/skills`, `.github/skills`, `.claude/skills`) and
  `.peritia/activation/{backup,receipt}.json`; no global/personal root
  mutation, installer/registry/tarball/npm distribution, native adapters,
  contextual automatic activation, shell, model/network call or paid draw.
- The backup/receipt record the latest transaction only; rollback targets the
  latest applied receipt. Deterministic evidence relies on `--created-at`; this
  is model-free conformance evidence on fixtures and temp projects, not a
  paid behavioural outcome claim.
