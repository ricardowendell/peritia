---
id: TASK-241
title: 'release: prepare 1.1.0-preview.1 candidate and evidence'
status: To Do
assignee: []
created_date: '2026-12-20T16:01:00Z'
labels:
  - v2
  - release
  - pipeline
dependencies:
  - TASK-240
priority: high
type: enhancement
ordinal: 241000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #71/#102 (V2.31.0 Wave 4; SPEC-0215). Prepare the preview release candidate version `1.1.0-preview.1`: bump package.json and lock-root version, add an accurate matching CHANGELOG section, refresh current release/readiness docs and test expectations (including preview release readiness/archive evidence from the candidate tree), and document human-gated tag/push/draft/publish instructions for the new tag without creating/moving/pushing any tag, drafting/publishing a GitHub Release, or touching existing `v1.0.0`. No package publication, external consumer outcome or production-readiness claim. Spec: SPEC-0215.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 #1 SPEC-0215 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; 1.1.0-preview.1 package/CHANGELOG/readiness/archive evidence and human-gated runbook are accurate, no tag/release created.
<!-- AC:END -->
