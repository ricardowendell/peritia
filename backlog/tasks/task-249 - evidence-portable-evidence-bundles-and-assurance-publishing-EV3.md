---
id: TASK-249
title: 'evidence: portable evidence bundles and assurance publishing (EV3)'
status: To Do
assignee: []
created_date: '2026-12-21T17:41:00Z'
labels:
  - v2
  - evidence
  - architecture
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/119
  - https://github.com/ricardowendell/peritia/issues/117
  - https://github.com/ricardowendell/peritia/issues/118
priority: high
type: enhancement
ordinal: 249000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Issue #119 candidate next horizon (V2.32.0 draft; requires human policy commit and grooming before ready). Define versioned bundle manifest and explicit export/inspect DX reusing #117 store, #118 queries and current portable contracts; no trust uplift, new store, daemon or silent rehash; coordinate #121 shared semantics and #122 typed CLI; negative/tamper/omission/version tests and one external consumer.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A groomed ready spec and independent review define bundle manifest/export/inspect, compatibility and negative controls without trust uplift or new storage; horizon activation remains a separate human policy commit.
<!-- AC:END -->
