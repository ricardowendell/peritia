---
id: TASK-239
title: 'ci: linux platform coverage and aggregate validate status'
status: To Do
assignee: []
created_date: '2026-12-20T16:01:00Z'
labels:
  - v2
  - pipeline
  - ci
dependencies:
  - TASK-238
priority: high
type: enhancement
ordinal: 239000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #110 (V2.31.0 Wave 2; SPEC-0213). Replace the single serial Linux validate job with bounded parallel Linux-only jobs on pinned `ubuntu-24.04`/Node 24, preserving every existing mandatory command exactly once and keeping one stable required aggregate `validate` status that fails on any job failure, cancellation or skip. Do not add macOS or Windows runners (human declined macOS runner; Windows remains unsupported/unclaimed), path filters, new dependencies or admin/branch-protection claims. Add model-free CI-platform/workflow tests with negative fixtures, update catalog parity and docs; live GitHub CI remains unobserved until authorized push. Spec: SPEC-0213.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 #1 SPEC-0213 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; Linux jobs preserve all mandatory checks with a fail-closed aggregate status, no macOS runner, no false live-protection claim.
<!-- AC:END -->
