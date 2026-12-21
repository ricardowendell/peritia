---
id: TASK-244
title: 'review: bind enforced coverage to authorized relevance'
status: Done
assignee: []
created_date: '2026-12-21T12:07:00Z'
updated_date: '2026-12-21T14:35:00Z'
labels:
  - v2
  - review
  - evidence
dependencies: []
priority: high
type: bug
ordinal: 244000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.31.0: address the unrelated-green and mixed-support gap in enforced acceptance-criterion coverage. Draft SPEC-0218 defines the bounded follow-up; design, independent review and bootstrap sequencing remain human gates.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0218 implemented and independently reviewed; unauthorized or unrelated passing evidence cannot establish criterion coverage and declared checks pass.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-21T12:50:05.988Z

---

Draft SPEC-0218 now combines relevance enforcement and the CLI semantic-authority handover atomically; SPEC-0217 is paused. The human selected a one-time independent human review and separate merge decision; no enforced-allow claim is made for the bootstrap.

---

created: 2026-12-21T14:35:36.912Z

---

SPEC-0218 implemented in 2c87659, independent human review APPROVE under the explicitly recorded V2.31 one-time bootstrap exception (no enforced-allow claim), pdlc verify and merge succeeded, and all declared/policy gates passed in the isolated worktree (1457 selftest cases).

---
<!-- COMMENTS:END -->
