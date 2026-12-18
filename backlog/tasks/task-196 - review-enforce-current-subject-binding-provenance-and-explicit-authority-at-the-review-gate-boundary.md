---
id: TASK-196
title: >-
  review: enforce current-subject binding, provenance and explicit authority at
  the review gate boundary
status: Done
assignee: []
created_date: '2026-12-18T00:21:00Z'
updated_date: '2026-12-18T01:54:00Z'
labels:
  - v2
  - evidence
  - review
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/107
  - https://github.com/ricardowendell/peritia/issues/106
  - https://github.com/ricardowendell/peritia/issues/38
  - docs/glossary.md
  - docs/decisions/ADR-0003-portable-review-gate.md
priority: high
type: feature
ordinal: 196000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #107 P0 evidence integrity (I1/I2/I5), split into SPEC-0173. Add an explicit enforced review boundary separate from the existing pure assessment gate: independently observe current subject/spec/policy/required checks and caller authority, classify producer receipt provenance, reject self-authored/embedded assumptions in enforced mode, restrict fixture --input to assessment, preserve assessment exit behavior while adding documented enforced-mode exits, and validate time/exception authority. Preserve existing frozen review fixtures and E3 artifacts. Spec: SPEC-0173.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0173 is implemented, independently reviewed/approved, declared gates/tests pass, and only its declared files change.
<!-- AC:END -->
