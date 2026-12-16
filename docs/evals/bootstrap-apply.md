# Bounded provisioning — reviewed additive apply and rollback (SPEC-0135 / #51)

Model-free B5 evidence for the `V2.4.0` horizon. No paid draws, no
model/network/install calls, no automatic approval, no destructive repair and no
changes to the B2–B4 planner, readiness, skill/template or eval-harness
surfaces. The module emits only deterministic prepared plans and auditable
apply receipts over isolated temporary repositories.

## Pinned inputs

| Field | Value |
| --- | --- |
| Module | `skills/bootstrap-project-harness/scripts/bootstrap-apply.mjs` |
| Schemas | apply `1.0.0`, approval `1.0.0`, receipt `1.0.0`; source plan `BootstrapChangePlan` `1.0.0` |
| Producer | `bootstrap-applier` 1.0.0 |
| Frozen fixture | `skills/bootstrap-project-harness/scripts/fixtures/apply-baseline.json` (4 project shapes) |
| Legacy/plan surfaces | `harness-state.mjs`, `bootstrap-plan.mjs`, `bootstrap-readiness.mjs`, `SKILL.md`, templates, controlled-language corpus, eval harness unchanged |
| Node | `v24.22.3` |

## Commands and results

```sh
node --test skills/bootstrap-project-harness/scripts/*.test.mjs
# 78 tests, 78 pass, 0 fail (72 prior + 6 apply tests)

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 126 case(s): 124 runnable, 2 manual; 124 fixture(s) staged. No findings.

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0135-bootstrap-bounded-apply.md
# ok — contract holds
```

## Prepared apply plan and approval boundary

`prepareApply(root, plan, patches)` consumes a schema `1.0.0`
`BootstrapChangePlan` plus explicit reviewed patches and never writes:

- Each `add`/`merge` operation requires exactly one matching patch record
  (`operation_id`, exact normalized target, matching kind): `add` carries string
  `content`; `merge` carries non-empty string `append`. Missing, extra,
  duplicate, kind/target mismatch or invalid content throws. `preserve`,
  `defer` and `verify` operations are never writable and accept no patch.
- Targets must be relative paths inside the root: no absolute path/drive
  prefix, `..`, empty segment or trailing slash, and no symlink at the target
  or any parent. Duplicate mutating targets are rejected.
- Snapshot digests are byte-accurate `sha256`: `add` requires an absent target
  (or already-identical content marked `already_applied`); `merge` requires an
  existing regular file and computes `existing + ("\n" if needed) + append`
  preserving every existing byte (or marks `already_applied` if the file already
  ends with `append`). Conflicting existing content throws.

The deterministic `BootstrapApplyPlan` records `plan_digest` (canonical source
plan digest), `prepared_digest` (canonical digest of the prepared object),
sorted `allowed_paths`, ordered operations (`preimage_digest|
postimage_digest`, `already_applied`, `effect`, reviewed patch digest,
template), `external_effects: []`, `verification[]` and `prerequisites[]`
(`target-must-not-exist`, `target-must-match-preimage`,
`verification-command`). Repeated prepare calls return identical JSON and leave
the tree and input arrays unmodified.

**Approval trust boundary.** The module exports no approval-minting helper. An
approval is explicitly caller-supplied authority:
`schema_version: "1.0.0"`, `authority` in `human|operator`, non-empty
`approved_by`, exact `plan_digest`, exact `prepared_digest`, and `scope` whose
unique sorted values exactly equal `allowed_paths`. Missing approval or
model/assistant/agent/llm/empty authority is refused `approval_unauthorized`
with zero writes; digest/schema/scope mismatch is refused `approval_mismatch`;
a tampered prepared object is refused `prepared_mismatch`. The module never
infers, signs or mints approval; a future trusted adapter/signing service is a
separate decision.

## Bounded apply, refusals, idempotence and rollback

`applyBootstrapPlan(root, prepared, { approval, failAtOperationId })`:

1. Validates the prepared schema and recomputed `prepared_digest`, then approval.
2. Preflights every target against the real root before any write: rejects
   traversal/absolute/out-of-scope paths (`path_escape`/`out_of_scope`), symlink
   at target or any parent (`symlink_escape`), non-regular existing targets
   (`conflict`), existing differing add targets (`conflict`) and changed merge
   preimages or disappeared add targets (`stale_preimage`). A refusal returns
   `status: "refused"`, stable `reason_code`, `changed: []`, `rollback.performed:
   false`, operation statuses `skipped`/`not_started` and zero writes.
3. Classifies operations `skipped` when current bytes already equal expected
   postimage (second apply of the same prepared plan or re-prepared
   already-applied tree), `pending` when current bytes match preimage, or
   refuses. A plan with only preserve/defer/verify or only skipped operations
   returns `status: "noop"` with `changed: []`.
4. Applies pending reviewed `add`/append-only `merge` operations in plan order:
   creates only missing parent directories inside the root, writes via a unique
   temp file in the target directory with `wx` then atomic rename, rechecks
   symlinks/non-regular targets and merge preimages immediately before each
   write, and postflight-hashes every target against `postimage_digest`.
5. On a write/fault/postflight error, rolls back applied operations in reverse:
   removes created files, restores merged/replaced preimage bytes atomically,
   removes created directories only if empty, preserves unrelated dirty files,
   and returns `status: "rolled_back"`, `reason_code: "partial_failure"`,
   statuses `applied -> rolled_back`, failing op `failed`, remaining `not_started`
   and rollback lists of actually removed/restored paths. The optional
   `failAtOperationId` is a deterministic test seam, not a production control.

The deterministic `ApplyReceipt` carries no inline file content and no apply
authorization: `schema_version`, `producer`, `status`
`applied|noop|refused|rolled_back`, `reason_code`, `reason`, `plan_digest`,
`prepared_digest`, approval metadata, ordered operation outcomes with
pre/postimage digests, `changed[]`, `verification[]`, `rollback`
`{performed, removed, restored, directories_removed}` and
`external_effects: []`. `renderApplyReceipt(receipt)` is stable text and rejects
unversioned input.

## Frozen four-shape fixture outcomes

| Scenario | Shape | Plan operations / patches | Result | Preserved |
| --- | --- | --- | --- | --- |
| `empty-project` | empty repo, nested test directory | add `README.md` + add `test/test_experiment.py` | `applied`; changed `README.md`, `test/test_experiment.py`; second apply & re-prepare `noop` | nothing existed |
| `partial-harness` | partial Python harness + unrelated dirty note | merge `pyproject.toml` append-only + add `.gitignore` | `applied`; pyproject keeps existing prefix byte-for-byte then appends tool config; changed `pyproject.toml`, `.gitignore`; second/re-prepare `noop` | `.python-version`, `notes/dirty.txt`, pyproject prefix |
| `complete-harness` | complete harness, no mutation needed | preserve only; patches `[]`; prepared operations `[]`; verification copied | `noop`; changed `[]`; tree digest identical | all existing harness files |
| `competing-tools` | existing black + pytest providers, two deferred slots | preserve manifest/test/formatter, defer linter/typecheck, add `.gitignore` + `README.md` | `applied`; changed `.gitignore`, `README.md`; deferred tools never resolved or written | `pyproject.toml`, `docs/legacy.md` |

Additional apply tests prove 14 approval refusal cases (missing/unauthorized/
mismatch/scope) and tampered prepared refusal; missing/duplicate/extra/wrong
patch records and merge-missing-target at prepare; traversal/absolute/duplicate
targets and symlink-parent prepare refusal; stale preimage, conflicting add
target, symlink target and symlink parent after prepare; crafted valid-digest
out-of-scope/path-escape prepared plan refusal; partial failure on merge+add
restores `pyproject.toml` and returns rolled_back; nested-add failure removes
`nested/dir/file.txt` plus created dirs `nested/dir`, `nested`; unrelated dirty
files survive every rollback; zero writes for prepare/refused/noop; source
scan contains no child-process/network/install APIs.

## Limitations and unknowns

- Approval is a caller-supplied JSON object; this repository has no signed
  approval service, remote reviewer integration or hardware key. The trust
  boundary is explicit and no approval-minting helper is exported, but a caller
  that can construct any object can assert authority; independent verification
  of the caller belongs to a trusted adapter outside this slice.
- Patches are limited to reviewed additive `add` content and append-only
  `merge` append text. Structured config key-level parsing/merge, binary
  patches, template rendering and deletion/rename operations are out of scope.
  The source `BootstrapChangePlan` remains content-free; review of patch content
  itself is human responsibility.
- Rollback is scoped to applied operations and created empty directories; it
  does not restore unrelated user changes made concurrently during apply, and
  concurrent modification between preflight and write is rechecked before each
  write but filesystem operations are not transactional across files.
- Deterministic temporary-fixture evidence only; no paid draws, no behavioral
  rate, no latency or time-to-first-task claim. Apply receipts are not merge or
  release authorization.
