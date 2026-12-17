---
id: TASK-163
title: >-
  decisions: preserve accepted decisions, supersession and confirmed domain
  vocabulary
status: To Do
assignee: []
created_date: '2026-12-17T00:06:00Z'
updated_date: '2026-12-17T02:45:00Z'
labels:
  - v2
  - pipeline
  - evidence
  - evals
dependencies: []
references:
  - docs/milestones/V2.5.0.md
  - https://github.com/ricardowendell/peritia/issues/40
  - docs/milestones/V2.9.0.md
priority: high
type: enhancement
ordinal: 163000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: issue #40 and V2.5.0 M3. DecisionRecord records accepted decisions only, candidates/hypotheses stay in OpenQuestionSet/spec text, ADR supersession and index updates are atomic and preserved, and docs/glossary.md accepts only confirmed terms with provenance. Update record-decision and add deterministic tests/helper without mandatory ceremony.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 DecisionRecord validates real human decisions and rejects candidate/hypothesis as decision authority.
- [ ] #2 ADR recording preserves old records, supersedes explicitly and updates the index atomically with rollback on failure in isolated fixtures.
- [ ] #3 Glossary terms require human confirmation and provenance; candidate terms never enter the accepted glossary.
- [ ] #4 Trivial reversible choices require no ADR; fixtures/tests/evidence and staged eval case record results without paid draws.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-17T00:40:41.296Z

---

V2.6.0 M3 re-scope (2026-12-16): deferred with TASK-163 from V2.5.0 after the readiness baseline closed. Remains To Do for a later verified-specification/decision-formalization horizon; no work lost.

---

created: 2026-12-17T02:45:39.734Z

---

V2.9.0 activation (2026-12-16): owns SPEC-0146 DecisionRecord/accepted-only glossary/atomic ADR supersession. Dogfood: record fresh discovery decision as a real ADR and invalidate/validate glossary terms.

---
<!-- COMMENTS:END -->
