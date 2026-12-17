---
id: TASK-126
title: >-
  pipeline: the implementation prompt separates mandatory from suggested, and
  reuse becomes a reasoned default
status: To Do
assignee: []
created_date: '2026-11-19T14:01:00Z'
updated_date: '2026-12-17T01:57:00Z'
labels:
  - skills
dependencies: []
references:
  - skills/write-implementation-prompt/SKILL.md
  - skills/implement-from-prompt/SKILL.md
  - docs/inbox/2026-11-19-experimentos-para-resolver-incerteza.md
  - docs/milestones/V2.5.0.md
  - https://github.com/ricardowendell/peritia/issues/39
  - docs/milestones/V2.8.0.md
priority: medium
ordinal: 126000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: docs/inbox/2026-11-19-experimentos-para-resolver-incerteza.md (09:50). write-implementation-prompt prescribes detailed implementation operations before any code exists; implement-from-prompt requires reuse and says never duplicate. Split the prompt into Required (observable behavior, compatibility, data boundaries, verification) and Suggested (likely files, sequence, reusable helpers), each constraint marked with where it came from. An unresolved item does not enter the prompt: it returns to groom. Decision of 2026-11-19: the `status: ready` gate is preserved, so this is not a policy change. In implement-from-prompt, reuse is the default with a stated reason, and a scoped comparison is allowed when an abstraction's value is uncertain; existing project rules still bind.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The prompt distinguishes Required from Suggested and names the origin of each constraint.
- [ ] #2 A prompt is still generated only from a ready spec; an unresolved item blocks generation and names the return to groom.
- [ ] #3 Spec hashing, acceptance-criteria handling and the review boundary are unchanged.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-17T00:07:09.787Z

---

V2.5.0 M3 reconciliation: this task owns SPEC-0141 (#39A) prompt Required/Suggested with origin, ready gate and unchanged spec hash/AC/review boundary. The reuse-default plus bounded-comparison criterion moved to TASK-164/SPEC-0142 (#39B) so prompt and receipt surfaces stay separately reviewable.

---

created: 2026-12-17T00:40:41.357Z

---

V2.6.0 M3 re-scope (2026-12-16): deferred with #39 implementation-contract work to a later verified-implementation horizon; remains To Do. V2.5.0 closed as the #32/#40A readiness baseline.

---

created: 2026-12-17T01:57:22.909Z

---

V2.8.0 activation (2026-12-16): this task owns SPEC-0144 implementation contract/prompt conservation. Dogfood: updated write-implementation-prompt authors SPEC-0145 prompt and validates contract_sha.

---
<!-- COMMENTS:END -->
