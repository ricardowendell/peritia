---
id: SPEC-0135
title: Bounded provisioning prepares reviewed additive patches and applies only fresh authorized plans
status: implemented
priority: P1
task: TASK-128
milestone: V2.4.0
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-16
updated_at: 2026-12-16
source_docs:
  - backlog/tasks/task-128 - bootstrap-turn-harness-state-observations-into-a-bounded-change-plan.md
  - docs/strategy/v2/bootstrap-capability-reference.md
  - docs/decisions/ADR-0004-bootstrap-observation-plan-boundary.md
  - docs/milestones/V2.4.0.md
  - docs/glossary.md
  - docs/specs/active/SPEC-0132-bootstrap-minimal-plan.md
  - docs/evals/bootstrap-plan.md
  - docs/evals/bootstrap-readiness.md
related_decisions:
  - ADR-0004
depends_on: []
blocks: []
files:
  - skills/bootstrap-project-harness/scripts/bootstrap-apply.mjs
  - skills/bootstrap-project-harness/scripts/bootstrap-apply.test.mjs
  - skills/bootstrap-project-harness/scripts/fixtures/apply-baseline.json
  - docs/evals/bootstrap-apply.md
  - docs/specs/active/SPEC-0135-bootstrap-bounded-apply.md
tests:
  - node --test skills/bootstrap-project-harness/scripts/*.test.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/check-sensor-parity.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0135-bootstrap-bounded-apply.md
---

# SPEC-0135: Bounded provisioning prepares reviewed additive patches and applies only fresh authorized plans

> **M2 completion B5 (issue #51).** Groomed 2026-12-16 under active horizon
> `V2.4.0` (capabilities `pipeline`, `evidence`, `evals`), after B2–B4 merged.
> Pure ESM plus a bounded filesystem apply on isolated fixtures; no installs,
> network, model self-approval, new runtime dependency, policy DSL or paid
> draws. The existing B2–B4 planner stays content-free and write-free.

## Purpose

B2–B4 produce deterministic content-free `BootstrapChangePlan`s and contextual
readiness, but nothing can yet turn an authorized reviewed patch into a safe
write. This slice adds the B5 provisioning seam: versioned preimage digests,
exact allowed path scope, explicit caller-supplied approval, deterministic
rejection of stale/unauthorized/conflicting/escaping plans, bounded additive
file `add` and append-only `merge` application on isolated fixtures, atomic
postflight verification, idempotent repeat apply and scoped rollback with an
observable partial-failure receipt. It never installs tools, accesses the
network, auto-approves, repairs destructively or touches files outside the
approved target set.

## Scope

- **F0 — versioned prepared apply plan (`bootstrap-apply.mjs`).**
  - Add `skills/bootstrap-project-harness/scripts/bootstrap-apply.mjs`
    (stdlib-only Node ESM; no child-process/network/install APIs; explicit
    bounded filesystem reads/writes only in `applyBootstrapPlan`) exporting
    `APPLY_SCHEMA_VERSION = "1.0.0"`, `APPROVAL_SCHEMA_VERSION = "1.0.0"`,
    `RECEIPT_SCHEMA_VERSION = "1.0.0"`, `APPLIER = { name: "bootstrap-applier",
    version: "1.0.0" }`, `prepareApply(root, plan, patches)`,
    `applyBootstrapPlan(root, prepared, { approval, failAtOperationId } = {})`
    and `renderApplyReceipt(receipt)`.
  - `prepareApply` consumes a `schema_version` `1.0.0` `BootstrapChangePlan`
    and an array of explicit reviewed patch records, reads only the target
    snapshot and never writes:
    - every plan operation with kind `add` or `merge` requires exactly one
      matching patch record (`operation_id`, exact `target`, same `kind`):
      `add` requires string `content`; `merge` requires non-empty string
      `append`. Missing, extra, duplicate, mismatched target/kind or invalid
      content throws with a clear error. Operations of kind `preserve`, `defer`
      and `verify` are not writable and must not receive patches.
    - target paths must be normalized relative paths inside the root with no
      absolute path, drive prefix, `..`, empty segment or symlink component
      (target or any existing parent); escaping/symlinked targets are refused
      before any plan is returned. Duplicate mutating targets in one plan are
      rejected.
    - computes exact preimage/postimage digests (`sha256` over bytes) per
      operation: `add` requires target absent at first prepare (or already
      identical to reviewed content, marked `already_applied`); `merge` requires
      an existing regular file and computes an additive result `existing + ("\n"
      if needed) + append` preserving all existing bytes (or marks
      `already_applied` when the file already ends with `append`). Conflicting
      existing content throws.
    - returns deterministic `BootstrapApplyPlan` JSON:
      `schema_version`, `producer`, `source_plan_schema`, `plan_digest`
      (canonical digest of the source plan), `prepared_digest` (canonical digest
      of the prepared plan excluding this field), `activity`, `scope`,
      ordered `allowed_paths` (sorted unique mutating targets), ordered
      `operations[]` (`operation_id`, `kind` `add|merge`, `target`,
      `preimage_digest|null`, `postimage_digest`, `already_applied`, `effect`
      `create|append`, reviewed `patch` `{kind, content|append, digest}`,
      `template`), `external_effects: []`, `verification[]` copied from plan
      verification and `prerequisites[]` (`target-must-not-exist`,
      `target-must-match-preimage` or `verification-command`). Field order and
      repeated calls are deterministic; the source plan and patch inputs are
      not mutated.
  - **Approval is explicit caller-supplied input, never auto-created.** The
    module exports no approval minting helper. An approval object has
    `schema_version` `1.0.0`, `authority` in `human|operator` (model/assistant/
    agent/llm/empty refused as `approval_unauthorized`), non-empty
    `approved_by`, exact `plan_digest`, exact `prepared_digest`, and `scope`
    whose sorted unique values exactly equal `allowed_paths`. Missing or
    malformed approval is refused with no writes; mismatched digest/scope is
    refused as `approval_mismatch`. The trust boundary is documented: the
    caller supplies authority; this module never infers, signs or mints it.
- **F1 — bounded apply, idempotence, rollback and receipt.**
  - `applyBootstrapPlan` validates the prepared schema and recomputes
    `prepared_digest` (tampering -> refused `prepared_mismatch`), validates the
    approval and root, then preflights every mutating target before writing:
    - rejects any target escaping the real root through `..`, absolute paths or
      a symlink at target/any parent (`path_escape` / `symlink_escape`), any
      non-regular existing target (`conflict`), and any current state matching
      neither preimage nor expected postimage (`stale_preimage` when existing
      content changed; `conflict` when an expected-absent add target now exists
      with different content).
    - each operation is classified `pending` (current matches preimage),
      `skipped` (current already matches postimage, including a second apply of
      the same prepared plan or a re-prepared already-applied tree) or refused.
      A refused preflight returns `status: "refused"` with one stable
      `reason_code`, operation statuses `skipped`/`not_started`, `changed: []`,
      no `rollback` and zero filesystem mutation. A plan with only
      preserve/defer/verify or only skipped operations returns `status: "noop"`
      with `changed: []`.
    - applies pending operations in plan order using write-to-temp-in-target-
      directory then rename (atomic per file), creating missing parent
      directories inside the root only, preserving unrelated files and never
      changing files outside `allowed_paths`. For `merge`, existing bytes stay
      a prefix of the resulting content; symlink/type checks are repeated
      immediately before each write. Optional `failAtOperationId` is a
      deterministic test-only fault seam that fails before writing that
      operation after previous writes succeeded.
    - postflight verifies every target's digest equals its postimage; any
      write/fault/postflight error rolls back in reverse: created files are
      removed, replaced/merged files restored to exact preimage bytes, created
      directories removed only when empty, temporary files removed, and
      unrelated dirty files untouched. Returns `status: "rolled_back"` with
      `reason_code: "partial_failure"`, the failed/rolled-back/not-started
      operation statuses and rollback details; never leaves a partial write
      reported as success.
    - returns deterministic `ApplyReceipt` JSON:
      `schema_version`, `producer`, `status`
      `applied|noop|refused|rolled_back`, `reason_code` (null or stable code
      above), `reason`, `plan_digest`, `prepared_digest`,
      `approval` `{authority, approved_by, scope}`, ordered `operations[]`
      (`operation_id`, `kind`, `target`, `status`
      `applied|skipped|not_started|failed|rolled_back`, `preimage_digest`,
      `postimage_digest`), `changed[]` applied paths, `verification[]`,
      `rollback` `{performed, removed[], restored[], directories_removed[]}`
      and `external_effects: []`. The receipt contains no inline file content
      and no authorization to repeat without a fresh check; the source plan is
      digest-bound and remains read-only.
  - `renderApplyReceipt(receipt)` renders deterministic human-readable text
    (status/reason, plan/prepared digests, operation statuses, verification,
    rollback) and rejects unversioned input. Invalid prepared/approval schema
    or malformed arguments fail closed with clear errors or stable refusal;
    invalid patches/paths fail prepare.
- **F2 — frozen apply fixtures, tests and evidence.**
  - Add `skills/bootstrap-project-harness/scripts/fixtures/apply-baseline.json`
    covering four project shapes required by TASK-128: `empty-project` (only
    additive template-backed file), `partial-harness` (existing `pyproject.toml`
    merged append-only plus missing additive files), `complete-harness`
    (preserve/verify only with no mutating operations -> noop) and
    `competing-tools` (existing black/pytest-style config preserved; only
    missing additive `.gitignore`/README-style files written, two tools in one
    slot recorded preserve/defer and never resolved). Include unrelated dirty
    file and deterministic expected patches.
  - Add `bootstrap-apply.test.mjs` proving: four fixture scenarios plus
    empty-directory/parent creation and verification command preservation;
    prepare determinism/no writes/no input mutation/plan content-free and
    patched content separate; approval missing/wrong authority (model/
    assistant/agent/llm)/wrong digest/scope refused; tampered prepared refused;
    stale preimage/conflict refused with zero writes; symlink in target or
    parent and `..`/absolute/out-of-scope paths refused (`path_escape`/
    `symlink_escape`); add required/missing/extra/duplicate patch errors; merge
    additive preservation and target-must-exist; tryApply twice -> second `noop`
    and tree unchanged; re-prepare already-applied -> noop; partial failure via
    fake seam rolls back created/merged files+directories to exact pre-apply
    digest while preserving unrelated dirty file; receipt renderer stable and
    content-free; malformed prepared/root errors; source scan proves no
    child-process/network/install calls and only bounded local fs operations.
    Existing B1–B4 tests remain green (72 bootstrap tests prior).
  - Add `docs/evals/bootstrap-apply.md` recording pinned inputs/commands/results,
    fixture table (four shapes, operations, before/postimage paths, refusal/
    noop/rollback outcomes), approval and digest-bounded apply contract,
    explicit trust boundary (caller-supplied approval; no model self-approval),
    exact tests count, and limitations/unknowns: deterministic fixture evidence
    only, no real external approval service/signing, no network/install/repair,
    no paid draws or behavioral/time claims; apply receipt is not merge
    authority. No SKILL/template/controlled-language/ADR/history/E3 changes.

**Blast radius.** One new pure/prepare + bounded apply module, one new test,
one new fixture JSON, one new evidence doc and this spec. No changes to
`harness-state.mjs`, `bootstrap-plan.mjs`, `bootstrap-readiness.mjs`,
`SKILL.md`, templates, controlled-language corpus, eval harness, pdlc, legacy
contracts or historical evidence; no runtime dependency.

## Non-Goals

- Automatic installs, network calls, destructive repair, unattended merge/push,
  model self-approval, signed/remote approval service or policy engine.
- Rendering template content or inventing product facts: patches are explicit
  reviewed caller input; the plan stays content-free.
- Applying arbitrary binary/key semantics beyond additive `add`/append-only
  `merge` file operations; structured config parsing/replacement or non-additive
  edits wait for a later slice.
- B6 operational foundations, #35 Rust profile or M3 #40/#39/#32 work; no tag,
  no paid draws and no behavioral/rate/latency claim.

## Flow

1. Implement `bootstrap-apply.mjs` prepared-plan digest/preimage/approval and
   bounded apply/receipt/renderer with path/symlink and rollback guards.
2. Add frozen `apply-baseline.json` fixtures and `bootstrap-apply.test.mjs`;
   run all bootstrap tests and gates.
3. Record deterministic evidence in `docs/evals/bootstrap-apply.md`; independent
   review; verify; merge; then groom B6 `SPEC-0136`.

## Acceptance Criteria

1. `prepareApply(root, plan, patches)` validates a versioned plan, accepts only
   reviewed `add` content and append-only `merge` patches matching plan
   operations exactly, computes deterministic preimage/postimage digests,
   `plan_digest`/`prepared_digest`, sorted `allowed_paths`, prerequisites,
   verification and `external_effects: []`, writes nothing, rejects
   missing/extra/duplicate/out-of-scope/symlink/escape/conflicting targets, and
   stays pure/read-only/deterministic.
2. Approval is explicit caller-supplied only (no approval-minting export);
   missing, model/assistant/agent/llm authority, wrong digests or wrong scope
   and tampered prepared plans are refused with stable reason codes and zero
   writes; the trust boundary is stated in the module/evidence.
3. `applyBootstrapPlan` preflights and refuses stale preimage, conflict,
   path/symlink escape and out-of-scope targets with `status: "refused"`,
   `changed: []` and unchanged tree; applies accepted `add`/append-only `merge`
   operations with atomic writes/postflight verification; a second apply or
   already-applied re-prepare is `status: "noop"` with zero changes; partial
   write failure and postflight mismatch roll back to exact pre-apply content
   and remove only created files/directories, preserving unrelated dirty work
   and reporting `status: "rolled_back"`.
4. Receipt JSON is deterministic, contains no inline content/apply authority
   and records operations/changed/verification/rollback/approval metadata;
   `renderApplyReceipt` is deterministic and rejects unversioned input;
   four frozen project-shape fixtures and tests cover approval/refusal/idempotence/
   rollback/purity/path guards and all prior B1–B4 tests remain green.
5. `docs/evals/bootstrap-apply.md` records exact commands/results (including
   all bootstrap test counts), fixture outcomes and limitations/unknowns with no
   paid draws or behavioral/time claim; only declared files change; no
   SKILL/template/controlled-language/plan/readiness/ADR/history/E3 edits and
   all listed gates including `spec-check` pass.

## Open Questions

- Trusted approval signing/remote integration is unavailable in-repo; the
  caller-supplied approval object is the documented trust boundary until a
  consumer requires signing.
- Binary files, structured config key-level merge and template rendering from
  plan references remain manual reviewed patch input in this slice; whether a
  later slice generates patch content is undecided and out of scope.

## Prompt Notes

- Requirements: new `bootstrap-apply.mjs` prepared plan (digests/preimages/
  scope/external effects/prerequisites/verification), explicit caller-supplied
  approval (no minting/model self-approval), bounded additive `add`/append-only
  `merge` apply with preflight refusals, atomic writes, postflight, idempotence,
  scoped rollback/receipt/renderer; frozen four-shape fixture/tests; deterministic
  evidence; no paid draws/no plan/SKILL/template/history/E3 edits.
- Entities: `BootstrapApplyPlan`, preimage/postimage digests, `plan_digest`,
  `prepared_digest`, approval authority/scope, `ApplyReceipt`, rollback scope,
  additive merge, stale/conflict/symlink_escape/path_escape/partial_failure.
- Approach: pure prepare snapshot -> exact match approval -> preflight state
  machine -> temp+rename additive writes -> postflight/rollback -> receipt ->
  fixtures/tests/evidence.
- Structure: `skills/bootstrap-project-harness/scripts/bootstrap-apply.mjs`,
  `bootstrap-apply.test.mjs`, `fixtures/apply-baseline.json`,
  `docs/evals/bootstrap-apply.md`, this spec.
- Norms: stdlib-only Node ESM, deterministic JSON/text ordering, English, no
  unsupported measurements/rates; unknown stays unknown.
- Safeguards: never auto-approve or mint approval; never write outside exact
  allowed paths; never follow symlinks or escape root; never install/network/
  delete unrelated work; never report partial write as success.
- Tests: bootstrap scripts tests, validate-skills, eval check, sensor parity,
  check-evidence, spec-check.

## Results

Implemented 2026-12-16 with no paid draws. Added `bootstrap-apply.mjs` with
schema `1.0.0` prepared `BootstrapApplyPlan` (canonical `plan_digest`/
`prepared_digest`, sorted `allowed_paths`, per-operation preimage/postimage
digests and reviewed `add`/append-only `merge` patches, prerequisites,
verification and `external_effects: []`; pure read-only snapshot prepare with
deterministic output/input non-mutation), explicit caller-supplied approval
validation with no minting helper (`human|operator` + `approved_by` + digest/
scope matching; model/assistant/agent/llm refused), and bounded
`applyBootstrapPlan` preflight/atomic temp+rename apply/postflight/idempotent
noop/scoped reverse rollback with stable `ApplyReceipt` (refusal codes
`approval_unauthorized`, `approval_mismatch`, `prepared_mismatch`,
`stale_preimage`, `conflict`, `symlink_escape`, `path_escape`, `out_of_scope`,
and `partial_failure`) plus deterministic content-free renderer. Added frozen
`apply-baseline.json` with four project shapes (`empty-project`,
`partial-harness`, `complete-harness`, `competing-tools`) and 6 apply tests
proving prepare validation, approval/tamper refusal, stale/conflict/symlink/
escape/out-of-scope refusal, merge-prefix preservation, empty/partial/complete/
competing application, idempotent second apply and re-prepare noop, partial
failure rollback (created/merged files and dirs, dirty files preserved),
renderer determinism and source purity; existing 72 bootstrap tests stay green
(78 total). `docs/evals/bootstrap-apply.md` records exact commands/results,
fixture outcomes, trust boundary, rollback scope and limitations; only declared
files changed with no SKILL/template/plan/readiness/controlled-language/
history/E3 edits and no runtime dependency.
