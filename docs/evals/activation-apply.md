# Activation apply/rollback evidence (SPEC-0176)

Deterministic, model-free evidence for the `V2.21.0` authorized project-local
activation apply/rollback slice: pure approval/plan-digest validation,
deterministic apply transaction/backup/postimage/schema `1.0.0` receipt,
temp-project integration with preimage backup before mutation, atomic
create-link/replace-managed symlink writes, idempotent repeat and skip-only
no-ops, deterministic apply receipt, and failure-path compensation/reporting
(fault-injection verification of observed per-target state, verified restoration
vs `recovery-required`, receipt-write failure handling and legacy v1
compatibility), drift-refusing rollback, path-escape refusal and global
non-mutation. No behavioural/paid eval draw, model call,
network call, shell invocation from the tooling or global root mutation was
performed. Fixtures lived under temporary directories outside the repository
and were removed after recording; project and isolated `HOME` snapshots were
compared before/after.

Environment: macOS arm64, Node `v24.22.3`, TypeScript `7.0.2` (pinned dev
tooling, zero runtime dependency), package `agent-skills@1.0.0` from the
worktree. Node 24+ is required for the CLI and TypeScript checks.

Qualification note (`SPEC-0179`): this page records the `V2.21.0` apply/rollback
evidence. Where it describes "auto-restore"/"auto-restores" on failure, the
failure path is qualified by
[`activation-recovery.md`](activation-recovery.md): compensation is attempted
only on targets matching the produced state, actual per-target state is observed
and reported as verified restoration or `recovery-required`/partial with
affected targets/errors/next steps, and restoration is never claimed from
attempted writes alone.

## Commands and results

| Command | Result |
| --- | --- |
| `node --test scripts/lib/activation.test.mjs` | exit 0 — `tests 17`, `pass 17`, `fail 0` |
| `node --test scripts/lib/cli.test.mjs` | exit 0 — `tests 24`, `pass 24`, `fail 0` |
| `node --test scripts/lib/capability-transparency.test.mjs` | exit 0 — `tests 11`, `pass 11`, `fail 0` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `npx tsc --noEmit` | exit 0 — `TypeScript: No errors found` |
| `npm run --silent boundaries` | exit 0 — `✔ no dependency violations found (119 modules, 357 dependencies cruised)` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 448`, `pass 448`, `fail 0` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots. All clear.` |
| `node scripts/eval.mjs check --root skills` | exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.` (existing fixture warnings only) |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0176-activation-apply-rollback.md --base HEAD~1` | exit 0 — 9 `files-declared-untouched` warnings only for declared files untouched by the fix commit (no errors/undeclared files); `--base f27f2d2` branch diff touches exactly the 20 declared files |

Repository policy gates after implementation (worktree):

- `lint`: `node scripts/validate-skills.mjs --root skills && npm ci --ignore-scripts --no-audit --no-fund --silent && npm run --silent boundaries` → exit 0.
- `selftest`: `node scripts/eval.mjs check --root skills && node --test scripts/lib/evals/*.test.mjs && node --test scripts/lib/*.test.mjs && node --test skills/bootstrap-project-harness/scripts/*.test.mjs && node scripts/check-sensor-parity.mjs` → exit 0.

## Pure model coverage (`scripts/lib/activation.test.mjs`)

The pure `src/capabilities/profiles/activation.ts` tests cover:

- strict TypeScript/no-ambient-effects source scan (imports only `node:crypto`,
  local `model.ts`/`resolver.ts`; no fs/process/network/timers/clock/randomness/
  fetch) and identical input producing identical transactions/backup/receipt
  digests;
- exact `--plan-digest` + `--yes` approval: missing digest, missing
  confirmation, stale/mismatched digest, malformed/blocking resolution,
  unmanaged file conflict (`target-conflict`/`plan-conflict`) and
  `target-unknown` refusal all yield `refused` with no transaction;
- only `create-link`/`replace-managed` transactions, skip/preserve-only fresh
  plans returning the idempotent `skip-only` no-op with no transaction, and
  preserved unmanaged directories recorded as `preserved`;
- deterministic backup contents (plan digest, sealed approval, fixed
  `createdAt`, preimage missing/symlink, managed target, canonical digest),
  postimage expectation and schema `1.0.0` receipt (operation outcomes,
  summary, postimage digest, receipt digest, parse round-trip);
- `replace-managed` requiring prior receipt/backup ownership proof (refused as
  `managed-ownership-unproven` without it) and recording the exact prior
  symlink preimage;
- idempotent repeat apply short-circuiting a matching applied receipt/postimage
  only after current-resolution validation (blocking/conflict diagnostics and
  new `create-link`/`replace-managed` actions refuse an old digest as
  `plan-blocking`/`plan-conflict`/`plan-digest-mismatch`), and still refusing a
  missing `--yes`;
- shared observation/managed-ownership model: public `activation plan --json`
  digest matches activation-apply computed digest for fresh apply, reports
  `replace-managed` for prior managed targets, and its plan digest drives a
  successful apply/replacement plus a repeat-plan skip-only no-op;
- rollback planning: postimage drift refuses with `rollback-drift` and zero
  operations/removals; matching applied postimage removes created links/restores
  replaced managed preimages; updated receipt status `rolled_back`, rollback
  record/digest and repeat `noop`; restored-state drift refusal; missing receipt,
  malformed receipt, failed/non-applied receipt, missing/mismatched backup and
  unsafe target (`.agents/...`) refusal;
- path helpers enforcing exact project-local native roots only
  (`.opencode/skills/<id>`, `.github/skills/<id>`, `.claude/skills/<id>`) and
  rejecting `.agents`, `..`, host mismatches and unsafe skill ids.

## Temp-project integration coverage (`scripts/lib/activation.test.mjs`)

Model-free temp-project tests run the real scripts with isolated `HOME` and
compare project/HOME snapshots:

- create-link: profile `core` + `activation plan` digest + `--yes` + fixed
  `--created-at` exits 0 `applied`, creates only `.opencode/skills/<id>`
  symlinks to `<repo>/skills/<id>`, writes `.peritia/activation/backup.json`
  (3 missing preimages) and `.peritia/activation/receipt.json` schema `1.0.0`
  with matching digests; repeat apply with the same digest is a byte-identical
  `noop` (snapshot unchanged); isolated global HOME root unchanged;
- preserve/unmanaged: existing unmanaged skill directory is preserved in
  operations and excluded from backup targets; rollback removes only the two
  created links and leaves the unmanaged directory/content intact;
- conflict/unknown: unmanaged file target and FIFO unknown target refuse with
  `plan-conflict`/`target-conflict` and `target-unknown` respectively, exit 1,
  zero writes and unchanged project snapshots;
- approval/read errors: missing digest, missing `--yes`, stale digest refuse
  exit 1 with zero writes; invalid `--created-at`, missing flag value, unknown
  option, missing/malformed profile exit 2; `--help` exits 0; symlinked
  `.peritia/activation` state path refuses `state-path-unsafe` with unchanged
  project/outside trees; symlinked `.opencode` host root refuses without
  touching outside or writing links;
- skip-only: unmanaged symlinks already pointing to all selected sources yield
  exit 0 `noop` with summary `skipped=3`, no backup/receipt/state directory;
- backup-before-write/auto-restore via `runActivationApply` hooks: the backup
  file exists with all preimages before the first mutation, the receipt is
  written only after mutations, and an injected failure at the second operation
  auto-restores the first created link, leaves no target symlinks, writes a
  `failed` receipt with the error and keeps the preimage backup; rollback of
  that failed receipt refuses `receipt-not-applied` exit 1;
- malformed state mapping: literal JSON `null`, arrays/primitives and
  schema-invalid receipt/backup files exit 2 with `malformed activation
  receipt`/`malformed activation backup` for both apply and rollback without
  changing files, while a truly missing rollback receipt remains exit 1
  `receipt-missing`;
- temp-collision safety: pre-existing unmanaged `<target>.peritia-tmp` and
  state `backup.json.tmp` files are preserved byte-for-byte across apply and
  rollback; uniquely named exclusive temp files leave no leftovers;
- replace-managed + rollback: applying a second plan after removing one created
  target and repointing another to a different skill replaces only the managed
  target (with its exact symlink preimage) and creates the missing target;
  rollback removes the created link, restores the replaced preimage symlink,
  leaves skipped managed links and an unmanaged file untouched, writes
  `rolled_back` receipt/rollback record and repeats as an idempotent no-op with
  identical snapshots/output;
- rollback refusal: fresh project missing receipt refuses exit 1
  `receipt-missing` with zero writes; postimage drift in one target refuses
  `rollback-drift` exit 1 with zero removals and all other applied links/receipt
  unchanged; malformed JSON/schema receipt exits 2; missing backup refuses
  `backup-missing` exit 1 with no changes; usage/invalid timestamp exit 2,
  `--help` exits 0; a fresh successful rollback removes all applied created
  links.

`scripts/lib/cli.test.mjs` adds wrapper dispatch/help/usage and direct-vs-wrapper
parity for `peritia activation apply`/`rollback` (including fixed-timestamp
byte-identical stdout/stderr/status across apply/rollback/noop/refusal rounds),
wrapper-owned option-syntax/unknown-option/missing-value exit 2 without a child,
and unchanged isolated HOME snapshots; existing CLI0–CLI4 and first-run parity
tests remain green, and the wrapper source scan confirms no new imports/effects.

## Read-only/write-scoped model-free dogfooding

Temporary project/HOME roots were removed after recording; the CLI was invoked
through absolute Node/script paths with an isolated `HOME`:

1. Project with `.peritia/profile.json` `{"version":1,"extends":"core"}` and a
   space in its path: `capability-profile --project <dir> --json` reports
   `digest: sha256:...`; `activation-apply --project <dir> --plan-digest
   <digest> --yes --created-at 2026-12-18T00:00:00.000Z --json` exits 0 with
   `status: "applied"`, `summary: {created: 3, replaced: 0, skipped: 0,
   preserved: 0}`, `backupPath: ".peritia/activation/backup.json"`,
   `receiptPath: ".peritia/activation/receipt.json"`, schema `1.0.0` backup and
   receipt digests; symlinks point to `<repo>/skills/<id>`.
2. Repeat same command exits 0 `status: "noop"` with the same receipt/backup
   digests and unchanged project snapshot; text/JSON output stable.
3. `activation-rollback --project <dir> --created-at
   2026-12-18T00:00:01.000Z --json` exits 0 `status: "rolled_back"`, removes the
   3 applied links, writes `rolled_back` receipt with rollback postimage digest
   and retains backup; repeat exits 0 `status: "noop"` with unchanged snapshot.
4. Refusals observed with exit 1 and zero writes: stale/absent digest, absent
   `--yes`, unmanaged file conflict, FIFO unknown target, postimage drift,
   missing receipt/backup and failed receipt; exit 2 for malformed state/profile,
   usage and invalid timestamps.

## Honest limitations

- Project-local only: exact native roots `.opencode/skills`, `.github/skills`,
  `.claude/skills` and `.peritia/activation/{backup,receipt}.json`; no
  global/personal root mutation, `.agents` links, installer, registry
  distribution, release tarball/npm publication, native host adapters or
  contextual automatic activation.
- The backup/receipt record the latest transaction only; a later apply
  overwrites them, so rollback targets the latest applied receipt. No chained
  history or automatic pruning exists.
- Symlink creation/replacement requires the host root to be a real directory
  inside the project canonical root; symlinked state/host components are refused
  rather than followed. Unmanaged files/symlinks, conflicts, preserved
  directories and unknown states are never overwritten or removed.
- `replace-managed` requires prior receipt/backup ownership for the exact target
  and recorded preimage; the read-only `capability-profile` planner itself
  continues to report observations it sees without writing or granting managed
  state.
- `--created-at` is caller-supplied for deterministic evidence; without it the
  adapter uses the local clock. No PKI signing, sandbox claim, live host session
  or host CLI probe is involved.
- No paid/model/network evaluation was run; this is deterministic conformance
  evidence on fixtures and temp projects, not a behavioral outcome claim.
