---
id: TASK-243
title: 'review: expose explicit semantic authority to enforced gate'
status: To Do
assignee: []
created_date: '2026-12-21T10:47:00Z'
labels:
  - v2
  - review
  - evidence
dependencies: []
priority: high
type: bug
ordinal: 243000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.31.0: resolve the missing caller semantic authority handover exposed by the independent SPEC-0216 review. Scope and safeguards are in draft SPEC-0217; no implementation until design and readiness gates are satisfied. Re-review SPEC-0216 and refresh preview evidence after the fix.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 SPEC-0217 implemented and independently reviewed; caller semantic authority reaches the enforced boundary without weakening fail-closed checks, and declared gates pass.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-21T12:50:01.253Z

---

Paused SPEC-0217 is retained as a design record; the semantic-authority handover is being consolidated into draft SPEC-0218/TASK-244 for atomic implementation. Do not mark this task complete until the combined work is independently reviewed and recorded.

---
<!-- COMMENTS:END -->
