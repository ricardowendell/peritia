---
id: TASK-231
title: 'evidence: end-to-end journey, direct-vs-stored equivalence and cost evidence'
status: Done
assignee: []
created_date: '2026-12-19T22:12:00Z'
updated_date: '2026-12-20T02:59:00Z'
labels:
  - v2
  - architecture
  - evidence
  - evals
dependencies:
  - TASK-228
  - TASK-230
priority: high
type: enhancement
ordinal: 231000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #121 slice D (V2.29.0; depends TASK-228 and TASK-230). Add a real model-free isolated temp-project implementation-to-review and resumed-agent journey test including a relevant post-green edit, stale/forged/removed/unknown evidence, direct-vs-stored packet equivalence, independently rerun gate and no trust uplift; measure repeated validation/retrieval/overhead under #116 protocol with raw samples/host/Node/npm/limits; write evidence. No external outcomes (#102 owns), portable export (#119 owns), schema/behavior/authority change, new dependency/package/CI, docs/README edit, global mutation/paid draw/tag. Spec: SPEC-0205.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 #1 SPEC-0205 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; real journey/equivalence/independent rerun/negative cases and measured cost limits are evidenced truthfully.
<!-- AC:END -->
