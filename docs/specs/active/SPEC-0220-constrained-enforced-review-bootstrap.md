---
id: SPEC-0220
title: Constrained caller-controlled enforced review bootstrap
status: paused
priority: high
profile: feature
milestone: V2.31.0
task: TASK-246
capabilities:
  - pipeline
  - evidence
created_at: 2026-12-21
updated_at: 2026-12-21
source_docs:
  - backlog/tasks/task-246 - review-specify-a-constrained-enforced-review-bootstrap.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - docs/analysis/evidence/enforcement-boundary.md
  - skills/review-code/SKILL.md
  - skills/review-code/references/evidence-packet.md
  - docs/specs/active/SPEC-0218-enforced-review-criterion-evidence-relevance.md
depends_on: []
blocks: []
files:
  - skills/review-code/SKILL.md
  - skills/review-code/references/evidence-packet.md
  - scripts/lib/review-integration.test.mjs
  - docs/specs/active/SPEC-0220-constrained-enforced-review-bootstrap.md
tests:
  - node --test scripts/lib/review-integration.test.mjs
  - node scripts/validate-skills.mjs --root skills
---

# SPEC-0220: Constrained caller-controlled enforced review bootstrap

> **Paused 2026-12-21:** The human chose a one-time human-reviewed repair
> transition instead of introducing a permanent adapter procedure. The human
> will independently review the repair and separately decide merge approval.
> That transition is not an enforced allow. Do not implement this candidate
> adapter amendment as part of the chosen transition.

## Purpose

The existing review skill names the CLI gate procedure, while the current CLI
cannot supply caller semantic authority. The V2.31 review fixes need an
independent enforced review without falsely presenting an advisory result as
an enforced allow.

## User Outcome

An independently reviewed, explicitly authorized bootstrap procedure can use
a caller-controlled direct-boundary adapter for a bounded review when the CLI
cannot yet express the required authority, without weakening or bypassing the
review gate.

## Scope

This is candidate scope, not approval to use or implement the procedure.

- The skill amendment MUST distinguish the normal enforced CLI path from an
  explicitly authorized, narrow bootstrap path. The latter MUST independently
  observe the current subject, spec, checks and receipts through a
  caller-controlled live protected handover, and MUST supply authority
  separately from packet and findings.
- The reference MUST label offline assessment separately from enforced review
  and identify the mode and computed decision, rather than treating exit status
  alone as an enforced gate result.
- The bootstrap MUST independently review the adapter, actual inputs and
  resulting decision; MUST run positive and negative controls against the
  candidate boundary; and MUST stop on a failed control, stale observation,
  semantic rejection or any non-allow decision.
- The procedure MUST NOT convert advisory assessment into enforced allow,
  fabricate eligibility or semantic judgments, grant merge authority, claim
  authenticated identity, or infer caller approval.
- The amendment MUST preserve the normal CLI path, frozen fixtures, policy
  gates and read-only reviewer behavior. Its scope MUST be bounded to the
  authorized bootstrap and MUST NOT introduce pdlc stages, dependencies,
  network or model calls.
- Skill changes MUST be validated and the canonical authored skill reinstalled
  after independent review and explicit approval, not before.

## Acceptance Criteria

1. The candidate procedure names the adapter's fresh-observation, separate
   caller-authority and independently reviewed handover requirements.
2. Stale subject, omitted coverage, missing or malformed authority, unrelated
   evidence, failed checks, semantic rejection and any non-allow decision stop
   real use; a positive synthetic control alone is insufficient.
3. Existing CLI review instructions and refusal boundaries remain intact;
   adapter use does not claim identity authentication, approval or merge power.
4. Declared checks and policy gates pass; only approved files change.

## Open Questions

- [blocking] Approve an independently scrutinized human-governed transition for
  reviewing and accepting this amendment itself without falsely recording an
  enforced allow. Identify the currently authoritative procedure, gate
  implementation and pdlc acceptance mechanism. If the existing required gates
  cannot be preserved, stop.
- [blocking] Independently review the exact adapter trust boundary, protected
  handover and test controls; current disposable proof fails two controls and
  has not been approved for real use.
- [blocking] Resolve the write overlap with draft SPEC-0217 and determine
  sequencing and pdlc ownership without changing the active pipeline policy.

## Prompt Notes

- **Approach:** Review the current skill, ADR-0009 and the candidate controls;
  propose minimal wording only after human approval of the transition.
- **Safeguards:** Neither adapter separation nor caller allowlisting establishes
  identity or reviewer independence. The reviewer is independent of the worker.

## Results

Pending design review.
