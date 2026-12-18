---
id: TASK-197
title: >-
  evidence: bind implementation/review evidence to relevance and make
  schema/lineage parity explicit
status: Done
assignee: []
created_date: '2026-12-18T00:21:00Z'
updated_date: '2026-12-18T01:54:00Z'
labels:
  - v2
  - evidence
  - review
  - schema
dependencies:
  - TASK-196
references:
  - https://github.com/ricardowendell/peritia/issues/107
  - https://github.com/ricardowendell/peritia/issues/106
  - https://github.com/ricardowendell/peritia/issues/39
  - https://github.com/ricardowendell/peritia/issues/40
  - docs/glossary.md
  - contracts/evidence/README.md
priority: high
type: feature
ordinal: 197000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #107 P0 evidence integrity (I3/I6), split into SPEC-0174; depends on SPEC-0173. Bind implementation runs and review coverage evidence refs to current subject/policy/input/oracle and eligible AC/OB predicates or explicit semantic judgment; reject unrelated passing evidence while preserving explicit semantic/advisory paths. Add differential schema/runtime parity fixtures and golden vectors for absent base, timestamps, derived_from, unknown fields and duplicate predicates; require resolved immutable parent/artifact sufficiency for regrades and reject missing/incorrect lineage. Preserve historical artifacts and old advisory contracts; schema version changes coordinate with #106. Spec: SPEC-0174.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0174 is implemented, independently reviewed/approved, declared gates/tests pass, and only its declared files change.
<!-- AC:END -->
