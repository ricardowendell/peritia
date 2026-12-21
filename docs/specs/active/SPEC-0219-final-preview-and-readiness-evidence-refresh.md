---
id: SPEC-0219
title: Refresh preview and readiness evidence after review-gate fixes
status: draft
priority: high
profile: feature
milestone: V2.31.0
task: TASK-245
capabilities:
  - release
  - evidence
  - evals
created_at: 2026-12-21
updated_at: 2026-12-21
source_docs:
  - backlog/tasks/task-245 - release-refresh-final-candidate-and-readiness-evidence.md
  - docs/evals/preview-release-readiness.md
  - docs/guides/preview-release.md
  - docs/specs/active/SPEC-0215-preview-release-1-1-0-preview-1-preparation.md
  - docs/specs/active/SPEC-0216-production-readiness-matrix-reconciliation.md
depends_on:
  - SPEC-0216-production-readiness-matrix-reconciliation
  - SPEC-0218-enforced-review-criterion-evidence-relevance
blocks: []
files:
  - docs/evals/preview-release-readiness.md
  - docs/guides/preview-release.md
  - docs/analysis/architecture/quality-attributes-and-readiness.md
  - docs/evals/readiness-reconciliation.md
  - docs/specs/active/SPEC-0219-final-preview-and-readiness-evidence-refresh.md
tests:
  - node --test scripts/lib/preview-release-readiness.test.mjs
  - node --test scripts/lib/release-archive.test.mjs
  - node --test scripts/lib/consumer-smoke.test.mjs
  - node scripts/check-consumer-smoke.mjs --json
  - node scripts/check-docs-assurance.mjs
---

# SPEC-0219: Refresh preview and readiness evidence after review-gate fixes

## Purpose

Review-gate implementation after SPEC-0215 can change the preview archive and
make candidate and readiness observations historical. Assign a separate owner
and bounded slice for remeasurement rather than treating older measurements as
evidence for a different subject.

## User Outcome

A maintainer can distinguish historical preview observations from freshly
measured evidence for an explicitly identified candidate, with release actions
remaining subject to the existing human gates.

## Scope

- After the prerequisite fixes and SPEC-0216 review, the implementation MUST
  identify the measured source subject and rerun affected archive,
  extracted-consumer, readiness and documentation checks model-free.
- The implementation MUST reconcile declared current evidence and runbook
  claims with observed outputs, preserving historical observations as
  historical and stating exact commands, subject identities and limitations.
- The implementation MUST NOT silently claim that evidence measured on one
  tree or commit applies to another. If changes needed to record evidence alter
  the measured subject, it MUST stop unless an approved reproducible binding
  procedure resolves the distinction without a self-reference claim.
- The implementation MUST name the measured code commit and separately identify
  any later evidence or bookkeeping commit; tagged and untagged archive
  measurements MUST remain distinct. A subsequent release-affecting change
  MUST trigger a rebuild and reverification against the resulting candidate.
- The implementation MUST NOT create, move, delete or push tags; create or
  publish a release; change runtime behavior, dependencies, archive contracts,
  policy or historical spec results; or claim live CI, admin or external outcomes.

## Acceptance Criteria

1. The evidence states the precise measured subject, commands, actual archive
   size and digest, manifest and consumer results, and limitations; the
   recorded binding procedure is reproducible and does not conflate subjects.
2. Current readiness and runbook claims are reconciled to measured results;
   historic evidence remains identifiable as historic and relative links resolve.
3. Declared tests and policy gates pass, only declared files change, and an
   independent review checks the evidence and subject binding.
4. No tag, release, external outcome, paid draw or production-readiness
   certification is created or asserted.

## Open Questions

- [blocking] Specify a reproducible final-candidate and evidence-binding
  procedure implementing the agreed measured-code versus later-evidence
  distinction, including how release-affecting files are identified.
- [blocking] Resolve overlapping write targets with SPEC-0216 after its
  independent re-review and establish whether additional current evidence or
  tests need explicit file scope.

## Prompt Notes

- **Approach:** Inspect the final reviewed subject, run the declared model-free
  checks and record only observations tied to the approved subject procedure.
- **Safeguards:** Preserve previous tag identity and historical records; do not
  mistake a local archive or green local checks for a live published release.

## Results

Pending implementation.
