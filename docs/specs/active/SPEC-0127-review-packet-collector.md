---
id: SPEC-0127
title: Review packets are collected read-only with fresh reusable receipts
status: implemented
priority: P0
task: TASK-152
milestone: V2.1.0
capabilities:
  - evidence
  - evals
created_at: 2026-12-16
updated_at: 2026-12-16
source_docs:
  - backlog/tasks/task-152 - review-assemble-review-packets-read-only-with-fresh-receipt-reuse.md
  - https://github.com/ricardowendell/peritia/issues/38
  - docs/strategy/v2/reconciliation.md
  - docs/glossary.md
  - docs/decisions/ADR-0003-portable-review-gate.md
  - docs/specs/active/SPEC-0126-review-packet-gate.md
  - docs/milestones/V2.1.0.md
related_decisions: []
depends_on:
  - SPEC-0126-review-packet-gate
blocks:
  - SPEC-0128-review-code-integration
files:
  - scripts/lib/review-collector.mjs
  - scripts/lib/review-collector.test.mjs
  - scripts/review-packet.mjs
  - docs/evals/review-packet-collector.md
  - docs/specs/active/SPEC-0127-review-packet-collector.md
tests:
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0127-review-packet-collector.md
  - node --test scripts/lib/review-collector.test.mjs
  - node scripts/eval.mjs check --root skills
  - node scripts/check-sensor-parity.mjs
---

# SPEC-0127: Review packets are collected read-only with fresh reusable receipts

> **M1 second slice.** Groomed 2026-12-16 for horizon `V2.1.0` (issue #38,
> portfolio M1), after SPEC-0126 merged. It adds the real read-only collector
> that produces a frozen `ReviewPacket`; no `review-code`, pdlc or eval-harness
> edit.

## Purpose

SPEC-0126 froze the portable review artifacts and pure gate, but it intentionally
did not read git state, parse specs, run checks or reuse evidence. This slice
turns a real repository state and explicit check descriptors into that packet
without editing source files, without shell interpolation, and with exact
content-bound receipt reuse and subject-drift detection.

## User Outcome

A maintainer can run one read-only collector against a git range and spec and
get a deterministic, gate-valid `ReviewPacket`: resolved base/head,
working-tree and reviewed-subject digests, spec/AC/scope identity, declared
checks and canonical command receipts, reusing only fresh trusted receipts and
reporting stale/untrusted ones and any subject change during checks explicitly.

## Scope

- **F0 — subject, diff and spec identity (read-only).** Add
  `scripts/lib/review-collector.mjs` and CLI `scripts/review-packet.mjs`:
  - Resolve `base` and `head` to full commit SHAs with read-only git commands;
    reject unknown refs or an unresolvable spec (usage error exit 2).
  - `working_tree_digest`: deterministic SHA-256 over sorted repo-relative
    tracked and untracked non-ignored paths, each binding path, file/symlink
    mode and content digest; excludes `.git` and git-ignored paths; missing
    tracked paths are represented explicitly.
  - `diff.files`: sorted union of `git diff --name-only` for `base..head` plus
    working-tree changes relative to `head` and untracked non-ignored files.
  - `reviewed_subject_digest`: canonical digest binding `base`, `head`,
    `working_tree_digest` and `diff.files`.
  - Parse the spec inside the repo using `scripts/lib/evals/speccheck.mjs`
    (`parseFrontmatter`, `section`): `spec.id` from frontmatter `id`,
    `spec.digest` SHA-256 of exact spec bytes, `spec.scope` from `files:`,
    and positional `AC-1..AC-n` criteria from the `Acceptance Criteria`
    section (numbered or bullet/checkbox list items; continuation lines joined
    and whitespace-normalized; each gets `text_digest`). Missing id, scope or
    acceptance criteria is a named error (exit 2), never an empty packet.
  - Reject unknown fields and path/argument escapes in descriptors/spec options;
    never write into the reviewed repository.
- **F1 — explicit check descriptors and command receipts.** Accept a JSON file
  of descriptors (array or `{checks:[...]}`), each with exactly
  `{id, command, args, cwd?, timeoutMs?, required, approval?, accepted_bases?}`:
  non-empty unique predicate `id`; non-empty executable string; `args` array of
  strings; `cwd` relative path inside the repo (default `.`); integer timeout
  1..600000 ms (default 120000); boolean `required`; optional boolean
  `approval`; optional `accepted_bases` drawn from #37 bases. Execute with
  `shell:false`/argument arrays, no install/network performed by the collector,
  bounded by the timeout; record exit status/error, stdout/stderr digests and
  command identity. Wrap each result as a canonical `EvidenceReceipt` using
  producer `review-collector@1.0.0`, subject tree equal to
  `reviewed_subject_digest`, packet `policy_digest` equal to the canonical
  digest of `{spec_digest, normalized check descriptors}` (export
  `reviewPolicyDigest`/`collectReviewPacket`), result predicate id = check
  id, outcome `pass` (exit 0), `fail` (non-zero exit) or `error`
  (timeout/spawn failure), and explicit `unknown`/`not_applicable` identity
  values where not applicable. Receipts are deterministic for identical
  inputs and command outputs (no timing in the receipt digest; duration may be
  in collection diagnostics).
- **F2 — fresh receipt reuse and stale/untrusted naming.** Accept existing
  receipt files/objects (`--receipt` repeatable; `existingReceipts` option)
  and caller-supplied `trustedProducers`. A receipt is reused only when
  `validateReceipt` passes with the current `reviewed_subject_digest`,
  `policy_digest`, trusted set and exact content binding; a valid receipt that
  contains a predicate result for a descriptor satisfies that check without
  executing the command again, and is embedded in `packet.evidence` with its
  `evidence_basis` preserved/labeled. Stale/mismatched/untrusted receipts are
  not reused; collection reasons name the underlying reason code and receipt id
  (`stale_subject`, `policy_mismatch`, `untrusted_producer`, etc.) and the
  descriptor runs fresh instead. No TTL is applied; `created_at` is disclosure.
  A fresh receipt that has no matching check predicate is disclosed/ignored,
  not silently dropped as if reused.
- **F3 — subject drift during checks.** Capture the reviewed subject before
  running a descriptor and recompute it after each executed check. If the
  reviewed subject or any tracked/untracked non-ignored content changed during
  the check, record collection reason `subject_changed_during_check` with the
  predicate and before/after digests, mark that receipt result `error` with
  message `subject_changed_during_check`, set collection status `incomplete`,
  and stop executing further checks. A check may write git-ignored/temporary
  artifacts (disclosed in collection diagnostics) without failing; a changed
  tracked/non-ignored subject never becomes a pass.
- **F4 — CLI and collection wrapper.** `scripts/review-packet.mjs` accepts:
  `--repo <dir> --base <rev> --head <rev> --spec <repo-relative path>
  --checks <descriptor-json> [--receipt <file>]... [--trusted-producer
  <name@version>]... [--created-at <iso>] [--id <packet-id>] [--json]`.
  Output JSON wrapper `{packet, collection: {status: "complete"|"incomplete",
  reasons: [...]}, trusted_producers: [...]}` where `packet` is a valid
  SPEC-0126 ReviewPacket (validated with `validatePacket` before output).
  Exit 0 when collection is complete, 1 when status is incomplete (packet still
  emitted for gate inspection), 2 for usage/read/unreadable errors. Human output
  summarizes packet id/digests/status/reasons.
- **F5 — tests and evidence record.** Add
  `scripts/lib/review-collector.test.mjs` (node:test, temp git repositories,
  no network/model) covering: deterministic packet/digests and SPEC-0126
  `validatePacket` pass; base/head resolution and diff/untracked/ignored
  handling; spec/AC/scope parsing; descriptor validation and no-shell argument
  passing; pass/fail/timeout receipts; fresh receipt reuse avoids re-running the
  command and labels basis; stale/untrusted receipts are named and re-run;
  subject drift during check yields `subject_changed_during_check` and
  incomplete; ignored temp write is allowed; before/after repository tracked
  state unchanged; CLI wrapper/exit codes. Record commands/results/limitations
  in `docs/evals/review-packet-collector.md` (E0/E1 evidence, zero paid draws).

**Blast radius.** New collector module, CLI, test and evidence record only; one
update to the active spec queue. No edit to `review-gate.mjs`,
`evidence-contract.mjs`, `speccheck.mjs`, `review-code`, pdlc, eval harness,
other helpers or `package.json`.

## Non-Goals

- No SKILL behavior change, E1/E3 behavioral comparison or packet-driven
  `review-code` integration (SPEC-0128/SPEC-0129).
- No prose auto-discovery of check commands, no package installation or network
  access, no sandbox/daemon/new runtime; descriptors are explicit caller input.
- No new evidence schema, review schema, policy engine or pdlc adapter.
- No signature verification of receipts beyond the existing trusted-producer set;
  no TTL; no historical rewrite.
- No source edits by the collector itself; declared checks may run project
  tooling under the bounded contract.

## Flow

1. Validate CLI options and descriptor JSON; resolve repo/base/head/spec.
2. Compute working-tree/reviewed-subject digests and parse spec/scope/ACs.
3. Validate existing receipts against current subject/policy/trust; reuse fresh
   matching predicates and name stale/untrusted ones.
4. Run remaining descriptors read-only with bounded timeout; check subject drift
   after each; wrap results as EvidenceReceipts.
5. Build ReviewPacket + policy digest; validate with SPEC-0126 `validatePacket`;
   emit wrapper and exit status.
6. Add tests and evidence record; run named gates.

## Acceptance Criteria

1. Collector/CLI produce a deterministic, `validatePacket`-valid ReviewPacket
   for a real temp git repository with resolved base/head, working-tree and
   reviewed-subject digests covering tracked/untracked non-ignored content and
   diff files, and spec id/digest/scope/positional AC criteria from the
   `speccheck.mjs` semantics.
2. Descriptor validation rejects unknown/invalid fields/timeout/escapes; checks
   run only through explicit command/args with no shell interpolation and no
   collector-performed install/network; command receipts are canonical
   `EvidenceReceipt`s bound to the subject/policy/producer and distinguish
   pass/fail/timeout error.
3. Fresh trusted existing receipts are reused without re-executing the command
   and preserve/label basis; stale/mismatched/untrusted receipts are named by
   reason and not reused; fresh unmatched predicates are disclosed or ignored
   explicitly.
4. Subject drift during a check yields `subject_changed_during_check`, an error
   receipt, status `incomplete` and stops further checks; ignored temp writes
   are allowed/disclosed; tracked repo state before/after is unchanged.
5. CLI wrapper/exit codes (0 complete, 1 incomplete, 2 usage/read error) work and
   output JSON validates as a SPEC-0126 packet; all tests in
   `review-collector.test.mjs` pass with determinism and no model/network.
6. Evidence record exists in `docs/evals/review-packet-collector.md`; named
   existing gates pass; no file outside the declared blast radius is changed.

## Open Questions

- None blocking; check-command auto-discovery and pdlc/v1 adapters are later
  explicit slices, and E3 behavioral comparison remains budget-gated.

## Prompt Notes

- Requirements: read-only packet assembly, exact digests, explicit descriptors,
  bounded command receipts, fresh reuse, stale naming, subject drift fail-closed.
- Entities: ReviewPacket, AcceptanceCriterion, Subject digests, EvidenceReceipt,
  Collection result/wrapper, check descriptor.
- Approach: repo/spec identity → receipt reuse → bounded check execution →
  packet validation/wrapper → tests/report.
- Structure: `scripts/lib/review-collector.mjs`, `scripts/review-packet.mjs`,
  `scripts/lib/review-collector.test.mjs`,
  `docs/evals/review-packet-collector.md`.
- Norms: stdlib-only Node ESM; no shell interpolation/install/network/model;
  deterministic digests; English; no invented measurements; positional AC ids.
- Safeguards: never write source; stop on subject drift; stale/untrusted
  receipts never reused; no review-code/pdlc/eval-harness/dependency edits.
- Tests: `node --test scripts/lib/review-collector.test.mjs`, `spec-check`,
  `eval.mjs check --root skills`, `check-sensor-parity.mjs`.

## Results

Implemented and merged 2026-12-16. `scripts/lib/review-collector.mjs`,
`scripts/review-packet.mjs` and `scripts/lib/review-collector.test.mjs` (8
tests) collect valid read-only packets with exact subject/spec/AC digests,
shell-free literal-argument checks, stdout/stderr/exit digests, ignored-artifact
disclosure for creation and modification, explicit caller-supplied producer
trust, fresh trusted receipt reuse and fail-closed subject-drift handling.
Evidence is recorded in `docs/evals/review-packet-collector.md`; an independent
review approved the follow-up fixes at `f00b01c` before merge.
