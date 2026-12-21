---
id: SPEC-0219
title: Refresh preview and readiness evidence after review-gate fixes
status: implemented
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
  - CHANGELOG.md
  - docs/evals/preview-release-readiness.md
  - docs/guides/preview-release.md
  - docs/guides/release-archive.md
  - docs/analysis/architecture/quality-attributes-and-readiness.md
  - docs/evals/readiness-reconciliation.md
  - docs/specs/active/SPEC-0219-final-preview-and-readiness-evidence-refresh.md
tests:
  - node --test scripts/lib/preview-release-readiness.test.mjs
  - node --test scripts/lib/release-archive.test.mjs
  - node --test scripts/lib/consumer-smoke.test.mjs
  - node --test scripts/lib/docs-assurance.test.mjs
  - node --test scripts/lib/check-catalog.test.mjs
  - node scripts/check-consumer-smoke.mjs --json
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0219-final-preview-and-readiness-evidence-refresh.md --base HEAD~1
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
- The implementation MUST update the `CHANGELOG.md` `1.1.0-preview.1` section
  with the SPEC-0218 review-authority/relevance repair and update
  `docs/guides/release-archive.md` runtime-library allowlist facts and the
  preview runbook for that repair; the frozen `v1.0.0` tag and version
  `1.1.0-preview.1` MUST remain unchanged.
- The implementation MUST use this reproducible binding procedure: first commit
  every release-affecting change (including `CHANGELOG.md` and any path included
  by the release archive, plus any guide/docs edits that do not depend on
  measurement) as the frozen candidate commit C; from clean C run the archive
  build/verify/extract, consumer smoke, preview readiness test and declared
  model-free checks; then record the measured docs, readiness reconciliation and
  spec Results in a separate evidence commit E containing only paths excluded
  from the release archive. It MUST rebuild/verify after E and confirm identical
  untagged archive bytes/digest; if any release-affecting file changes after C
  or the digest differs, stop and repeat from a new C. It MUST name C and E
  separately and MUST NOT claim the later tagged workflow artifact has the same
  bytes/digest.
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

None

## Prompt Notes

- **Entities:** Final V2.31 preview candidate measurements, measured candidate
  commit C, separate evidence commit E, archive identity and historical
  observations.
- **Approach:** Update CHANGELOG/guides, commit candidate C, measure from clean
  C, write evidence docs and commit E, rebuild/verify at E; reconcile current
  readiness links and preserve historical values.
- **Safeguards:** Preserve previous tag identity and historical records; do not
  mistake a local archive or green local checks for a live published release;
  never edit runtime code, dependencies, workflows, policy, frozen fixtures or
  historical spec results. Refresh only declared files.

## Results

Measured frozen candidate commit C
`e2619354d884e7d651481b0b7cd1b3e984486756` (tree
`dbdbdf89872da6e1459538994ea8f1750e340cb5`) with the SPEC-0218
review-authority/relevance repair included and the candidate `CHANGELOG.md`
entry committed. The later docs-only evidence commit E contains this Results
update and the refreshed evidence pages (paths excluded from the archive);
rebuild/verify from clean E reproduced untagged archive 703,565 bytes and
SHA-256 `819b6ef01981b8c9b883d1f1c6b9178f72c02f853fbb83d39fd87f789216096e`
with 269 manifest / 270 tar entries. Exact commands, counts, timings, historical
observations and hardware/limits are in `docs/evals/readiness-reconciliation.md`
and `docs/evals/preview-release-readiness.md`. All declared model-free tests
and policy checks passed locally (selftest 1,457 pass; 175/567 boundaries;
docs/catalog/evidence/skills/eval/sensor parity; typecheck/lint/security).
No tag, draft, publication, live CI/admin or external consumer outcome is
claimed. Independent review and merge remain human gates.
