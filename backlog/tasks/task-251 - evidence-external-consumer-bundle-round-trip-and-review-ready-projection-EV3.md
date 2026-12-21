---
id: TASK-251
title: >-
  evidence: external consumer bundle round-trip and review-ready projection
  (EV3)
status: To Do
assignee: []
created_date: '2026-12-21T20:49:00Z'
labels:
  - v2
  - evidence
  - evals
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/119
  - https://github.com/ricardowendell/peritia/issues/105
  - >-
    docs/specs/active/SPEC-0223-portable-evidence-bundle-manifest-export-inspect.md
priority: high
type: enhancement
ordinal: 251000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Issue #119 EV3 follow-up slice after SPEC-0223/TASK-250: one external consumer uses the public bundle/manifest contract without storage-layout coupling, plus Radar V35 review-ready cross-repo fixture coverage (criterion IDs, obligations, result/disposition, subject/dependency digests, policy/tool/config identity, trust basis, artifact refs, unknown coverage/omissions) and measured size/construction/inspection cost versus full context.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A ready spec and independent review define one external consumer round-trip plus review-ready projection/invalidation/smoke matrix, with measured costs and explicit limits; no direct store traversal, silent trust uplift or paid/model draw.
<!-- AC:END -->
