---
id: TASK-164
title: >-
  pipeline: bind an implementation receipt to spec, prompt, scope, tests and
  honest exceptions
status: To Do
assignee: []
created_date: '2026-12-17T00:06:00Z'
updated_date: '2026-12-17T01:57:00Z'
labels:
  - v2
  - pipeline
  - evidence
  - evals
dependencies: []
references:
  - docs/milestones/V2.5.0.md
  - https://github.com/ricardowendell/peritia/issues/39
  - docs/milestones/V2.8.0.md
priority: high
type: enhancement
ordinal: 164000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: issue #39 and V2.5.0 M3. Record actual implementation evidence against spec/prompt/contract digests, exact scope, test outcomes and exceptions; reject fabricated or stale receipts, support red-green characterization/spike/docs/refactor paths, keep TDD chronology as evidence not quality, and make reuse from TASK-126 a reasoned default with bounded comparison.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 ImplementationReceipt binds spec/prompt/contract/subject digests, exact changed files and trusted evidence; fabricated or mismatched receipts fail closed.
- [ ] #2 Fixture coverage proves durable red-green, legacy characterization, docs-only/spike and behavior-preserving refactor paths; missing/failed/unknown test evidence never passes.
- [ ] #3 implement-from-prompt supports explicit exceptions, stops on stale/missing read dependency, records honest chronology and treats reuse as a reasoned default with bounded comparison.
- [ ] #4 Controlled-language arms are refreshed, staged eval case/coverage updated, evidence records exact gates and limits; no paid draws or mandatory gate.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-17T00:07:10.293Z

---

V2.5.0 M3 reconciliation: receives the reuse-as-reasoned-default and bounded-comparison criterion split from TASK-126, together with implementation receipt/closeout and honest TDD/exception evidence for SPEC-0142 (#39B).

---

created: 2026-12-17T00:40:41.417Z

---

V2.6.0 M3 re-scope (2026-12-16): deferred with #39 implementation receipt/closeout to a later verified-implementation horizon; remains To Do.

---

created: 2026-12-17T01:57:23.077Z

---

V2.8.0 activation (2026-12-16): this task owns SPEC-0145 implementation receipt/closeout. Dogfood: receipt on real S1/S2 diffs/tests then live on subsequent specs.

---
<!-- COMMENTS:END -->
