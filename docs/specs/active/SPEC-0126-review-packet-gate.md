---
id: SPEC-0126
title: The review packet and fail-closed gate are portable and model-independent
status: implemented
priority: P0
task: TASK-151
milestone: V2.1.0
capabilities:
  - evidence
  - evals
created_at: 2026-12-16
updated_at: 2026-12-16
source_docs:
  - backlog/tasks/task-151 - review-freeze-the-offline-review-packet-and-fail-closed-gate-contract.md
  - https://github.com/ricardowendell/peritia/issues/38
  - docs/strategy/v2/reconciliation.md
  - docs/glossary.md
  - docs/decisions/ADR-0002-shared-evidence-kernel.md
  - docs/milestones/V2.1.0.md
related_decisions: []
depends_on: []
blocks:
  - SPEC-0127-review-packet-collector
  - SPEC-0128-review-code-integration
files:
  - scripts/lib/review-gate.mjs
  - scripts/lib/review-gate.test.mjs
  - contracts/review/README.md
  - contracts/review/fixtures/authorized-exception.json
  - contracts/review/fixtures/blocking-finding-approve.json
  - contracts/review/fixtures/changed-required-subject.json
  - contracts/review/fixtures/forged-untrusted-receipt.json
  - contracts/review/fixtures/healthy-diff.json
  - contracts/review/fixtures/missing-ac-coverage.json
  - contracts/review/fixtures/optional-check-failing.json
  - contracts/review/fixtures/red-required-model-approve.json
  - contracts/review/fixtures/scope-violation.json
  - contracts/review/fixtures/semantic-reject-green.json
  - contracts/review/fixtures/stale-output.json
  - contracts/review/fixtures/unauthorized-exception.json
  - contracts/review/fixtures/valid-reused-receipt.json
  - docs/specs/active/SPEC-0126-review-packet-gate.md
tests:
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0126-review-packet-gate.md
  - node --test scripts/lib/review-gate.test.mjs
  - node scripts/eval.mjs check --root skills
  - node scripts/check-sensor-parity.mjs
---

# SPEC-0126: The review packet and fail-closed gate are portable and model-independent

> **First M1 spec.** Groomed 2026-12-16 for horizon `V2.1.0` (issue #38,
> portfolio M1), after the M0 evidence contract merged. It freezes the offline
> review artifacts and pure gate only; no collector, skill, pdlc or eval-harness
> edit. It reuses `scripts/lib/evidence-contract.mjs` rather than adding a
> second evidence framework.

## Purpose

Review currently mixes evidence gathering, interpretive findings and a merge
verdict in one agent turn. A model can approve a red or stale gate or invent a
verdict alongside a clean-looking reply. Before changing the collector or the
`review-code` skill, the portable artifacts need one boundary: a packet binds
the reviewed subject and receipts, findings carry interpreted issues and AC
dispositions, the verdict is only the reviewer's semantic decision, and a pure
gate decides whether authorization may follow.

## User Outcome

A maintainer or later consumer can validate a review packet, findings and
verdict offline and see the fail-closed gate decision with every contributing
reason — whether a red check, stale subject, untrusted receipt, scope
violation, missing AC coverage, blocking finding, semantic rejection or
unauthorized exception blocked approval — with no model, filesystem, network
or clock dependency in the gate.

## Scope

- **F0 — artifacts and digest chain.** Add pure validators/digest helpers in
  `scripts/lib/review-gate.mjs` (no runtime dependency) for the canonical
  artifacts defined in `contracts/review/README.md`:
  - `ReviewPacket`: `schema_version` (`1.0.0`), `id`, `created_at`,
    `subject` (`base`, `head`, `working_tree_digest`,
    `reviewed_subject_digest`), `spec` (`id`, `digest`, `scope` file paths,
    `criteria` with positional `AC-1..n` ids and AC text digests),
    `policy_digest`, `diff.files`, `checks` (`id` predicate, `required`,
    optional `approval`), embedded canonical `EvidenceReceipt` array
    `evidence`, and claimed `exceptions`. It contains **no** findings or
    verdict; its canonical SHA-256 `packet_digest` covers the whole packet.
  - `ReviewFindings`: `schema_version`, `packet_digest`, `findings` with unique
    ids, severity `blocking | should-fix | nit`, criterion/rule references,
    `file`/`line`, evidence refs, expected, observed and action (at least one of
    criterion_refs/rule_ref non-empty; no certainty/applicability taxonomy yet),
    `criteria_coverage` with exactly one disposition (`satisfied | violated |
    unknown`) and evidence refs per packet criterion, and its canonical
    `findings_digest`.
  - `ReviewVerdict`: `schema_version`, `packet_digest`, `findings_digest`,
    semantic `APPROVE | REJECT | withheld`, optional rationale; semantic verdict
    is not merge authority.
  - Validation names malformed/unknown fields, missing digest matches, duplicate
    finding/criterion ids, unsupported versions and invalid enums; canonical
    digests are deterministic and order-stable for maps/arrays as defined in the
    contract doc.
- **F1 — fresh embedded evidence.** `evaluateReviewGate` validates every
  embedded `EvidenceReceipt` through `validateReceipt` with caller-supplied
  `trustedProducers`, `subject.tree` equal to
  `packet.subject.reviewed_subject_digest`, and `policyDigest` equal to
  `packet.policy_digest`; duplicate/conflicting predicates and untrusted
  producers fail closed. All valid #37 bases (`execution`, `replay`,
  `derived_grading`) are accepted when fresh/trusted but the basis is recorded
  and never reported as a new execution. Subject/policy/execution binding is
  exact; `created_at` is disclosure only (no TTL); stale/mismatched receipts
  are named stale. A required predicate uses the #37 gate semantics: `pass`
  satisfies; `fail` denies unless covered by a valid exception; missing,
  `unknown`, `error` or self-exempted `not_applicable` yields `incomplete`.
  Optional check failures/unknowns are disclosed without blocking.
- **F2 — scope and AC coverage.** Scope matching reuses the existing
  `speccheck.mjs` `files:` semantics (exact path, trailing `/` subtree) with no
  new matcher; any `diff.files` entry outside `spec.scope` yields a
  `scope_violation` deny. Every packet criterion must have one disposition in
  `criteria_coverage`; missing or `unknown` yields `incomplete`
  (`missing_ac_coverage`/`ac_coverage_unknown`), and `violated` requires a
  blocking finding referencing that criterion (otherwise deny
  `blocking_finding_missing`).
- **F3 — verdict/finding consistency and precedence.**
  `evaluateReviewGate({packet, findings, verdict, trustedProducers,
  authorizedExceptions, now})` is pure (no I/O, filesystem, network, clock,
  randomness, model): digest mismatches or malformed artifacts deny
  (`invalid_packet`/`invalid_findings`/`invalid_verdict` and binding codes);
  any `blocking` finding denies; semantic `REJECT` denies even with green
  evidence; semantic `withheld` yields `incomplete`; semantic `APPROVE` cannot
  override any non-allow condition. Precedence is deterministic:
  deny conditions (invalid/stale/untrusted evidence, required fail, scope
  violation, blocking finding, semantic REJECT, unauthorized/mismatched/
  expired exception, verdict contradictions) → `deny`; otherwise incomplete
  conditions (missing/unknown/error evidence, missing/unknown AC coverage,
  withheld verdict) → `incomplete`; otherwise an authorized applicable
  exception or required approval → `requires_approval`; otherwise `allow`.
  Return every contributing reason object `{code, ...}` (plus `disclosures` for
  non-blocking optional outcomes/bases), not only the winning reason.
- **F4 — exception boundary.** A packet `exception` is a claimed record
  `{predicate, subject_digest, spec_digest, scope, reason, authorized_by,
  expires_at?}`; the gate accepts it only when `authorizedExceptions` supplied
  by the caller contains a matching record, it names a required check and its
  subject/spec/scope match the current packet. `expires_at` is checked only if
  `now` is supplied; otherwise the decision discloses `exception_expiry_unchecked`.
  Unauthorized/mismatched/expired exceptions deny (`unauthorized_exception`,
  `mismatched_exception`, `exception_expired`). A matching authorized exception
  replaces the denied required predicate's denial and yields
  `requires_approval`, never `allow`. No signature/identity verification is
  introduced in this slice; trust is the caller-supplied set/authorization.
- **F5 — frozen fixtures and contract note.** Add frozen fixture JSON files
  under `contracts/review/fixtures/` covering: healthy diff (`allow`), red
  required check + model APPROVE (`deny`, `required_predicate_failed`), stale
  output/stale subject (`deny`/`stale_subject`), changed required subject or
  invalid reuse (`deny`/`stale_subject`), scope violation (`deny`/
  `scope_violation`), optional check failing (`allow` + disclosure), forged/
  untrusted receipt (`deny`/`untrusted_producer`), missing AC coverage
  (`incomplete`/`missing_ac_coverage`), unauthorized exception (`deny`/
  `unauthorized_exception`), authorized narrow exception (`requires_approval`),
  valid reused fresh receipt (`allow`, basis recorded), green evidence + semantic
  REJECT (`deny`/`semantic_reject`), and blocking finding + APPROVE (`deny`/
  `blocking_finding`). `contracts/review/README.md` documents artifact fields,
  digest chain, scope/AC rules, trust/exception limits, optional expiry, basis
  labeling and the later collector/skill/pdlc boundaries without inventing a
  new framework.

**Blast radius.** New pure module, tests, contract doc and frozen fixtures only.
No edit to `scripts/eval.mjs`, `evidence-contract.mjs`, `speccheck.mjs`,
`review-code`, pdlc policy/state, existing helpers, skills or `package.json`.

## Non-Goals

- No collector, git/working-tree digest computation, command runner or spec
  parser rewrite in this slice; those belong to SPEC-0127.
- No `review-code` skill output/behavior change or E1/E3 experiment; those
  belong to SPEC-0128/SPEC-0129.
- No pdlc adapter, review state machine or mandatory pdlc dependency.
- No signature/attestation/identity verification for exceptions, no time-based
  TTL, no new policy engine, universal DSL or evaluation framework.
- No new runtime dependency, assertion/matcher/eval command/flag, or
  modification of historical evidence.

## Flow

1. Read `contracts/evidence/evidence.schema.json`,
   `scripts/lib/evidence-contract.mjs`, `scripts/lib/evals/speccheck.mjs` scope
   semantics, `docs/glossary.md`, ADR-0002 and issue #38.
2. Freeze artifact fields/digest rules in `contracts/review/README.md` and
   implement structural validators/digest helpers in
   `scripts/lib/review-gate.mjs`.
3. Implement `evaluateReviewGate` reusing `evidence-contract` for embedded
   receipts and #37 evidence gate semantics, then scope, AC coverage,
   findings/verdict consistency and exception precedence.
4. Freeze fixture JSON cases and expected gate outcomes; write pure tests
   proving every fixture, precedence/reason preservation, digest binding,
   determinism and absence of I/O/network/model calls.
5. Run the named tests and existing gates; confirm no existing file changed.

## Acceptance Criteria

1. `ReviewPacket`, `ReviewFindings` and `ReviewVerdict` validators and canonical
   digest helpers exist in `scripts/lib/review-gate.mjs`; malformed/unknown
   fields, digest mismatches, duplicate ids and invalid enums are rejected, and
   the packet contains no findings or verdict.
2. The gate validates embedded receipts through the existing evidence contract
   with caller-supplied trust, exact subject/policy/freshness binding, records
   evidence basis without claiming replay/regraded evidence as new execution,
   and enforces #37 outcome semantics for required and optional checks.
3. Scope uses `speccheck.mjs` semantics (exact paths and trailing `/` subtree),
   AC coverage requires every criterion disposition with violated criteria
   backed by blocking findings, and blocking findings/semantic REJECT cannot be
   overridden by model APPROVE or green evidence.
4. Exception handling matches caller-supplied authorized records against
   predicate/subject/spec/scope, checks optional expiry only with caller
   `now`, denies unauthorized/mismatched/expired exceptions and returns
   `requires_approval` (never `allow`) for a valid authorized exception.
5. All 13 fixture cases in F5 are present with expected decision/reason/disclosure
   outcomes; `node --test scripts/lib/review-gate.test.mjs` passes and proves
   digest chain, reason precedence/preservation, determinism, pure module (no
   I/O/network/clock/model) and no mutation.
6. Existing gates pass (`spec-check`, `eval.mjs check --root skills`,
   `check-sensor-parity.mjs`); no existing helper, skill, pdlc file, eval
   harness file or dependency is edited.

## Open Questions

- None blocking for this slice; collector/git subject computation is SPEC-0127,
  skill integration is SPEC-0128, E3 comparison is SPEC-0129 and pdlc adapter
  decision follows E1 evidence.

## Prompt Notes

- Requirements: portable review artifacts, pure fail-closed gate, model verdict
  never overrides evidence, explicit exception boundary, reuse evidence
  contract, frozen fixtures, no new framework.
- Entities: ReviewPacket, ReviewFinding(s), ReviewVerdict, ReviewGateDecision,
  AcceptanceCriterion, EvidenceReceipt, Review exception.
- Approach: document fields/digest chain → pure module/validators → gate →
  fixtures/tests → gates.
- Structure: `scripts/lib/review-gate.mjs`, `scripts/lib/review-gate.test.mjs`,
  `contracts/review/README.md`, `contracts/review/fixtures/*.json`.
- Norms: stdlib-only Node ESM; deterministic canonical JSON/digests; English;
  no invented rates/claims; `grading_identity` canonical; positional AC ids only.
- Safeguards: no edits to eval/harness/helpers/skills/pdlc/package; no I/O/clock/
  model in gate; never auto-allow on exception; never let semantic APPROVE hide
  deny/incomplete; preserve all reasons.
- Tests: `node --test scripts/lib/review-gate.test.mjs`, `spec-check`,
  `eval.mjs check --root skills`, `check-sensor-parity.mjs`.

## Results

Implemented and merged 2026-12-16. `scripts/lib/review-gate.mjs`,
`scripts/lib/review-gate.test.mjs`, six frozen validators/gate tests, 13
frozen E0 fixtures under `contracts/review/fixtures/` and
`contracts/review/README.md`; local tests/gates passed and an independent
review approved before merge. Downstream slices: SPEC-0127 collector,
SPEC-0128 `review-code` integration/E1, and draft budget-gated SPEC-0129 for E3.
