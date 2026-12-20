---
id: TASK-240
title: 'security: dependency advisory and source-analysis baseline'
status: To Do
assignee: []
created_date: '2026-12-20T16:01:00Z'
labels:
  - v2
  - pipeline
  - security
dependencies:
  - TASK-239
priority: high
type: enhancement
ordinal: 240000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #111 (V2.31.0 Wave 3; SPEC-0214). Add a bounded model-free offline dependency/supply-chain baseline check over package.json/package-lock.json (exact pins, registry/integrity/license/native-install-script/runtime-closure invariants, dev-only exclusion), wire it into CI/catalog, and record an observed dependency/advisory/source-analysis snapshot with explicit timestamps/limits and no scanner clean-bill claim. Document human-verified GitHub admin/branch-protection items without changing settings or secrets. No new scanner/dependency/SBOM/PKI claim. Spec: SPEC-0214.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 #1 SPEC-0214 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; dependency baseline check is truthful/model-free, advisory snapshot is bounded with no clean-bill claim, admin settings remain human-gated.
<!-- AC:END -->
