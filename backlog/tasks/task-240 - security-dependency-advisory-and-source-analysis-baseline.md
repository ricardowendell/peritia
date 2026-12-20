---
id: TASK-240
title: 'security: dependency advisory and source-analysis baseline'
status: Done
assignee: []
created_date: '2026-12-20T16:01:00Z'
updated_date: '2026-12-20T18:07:00Z'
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
- [x] #1 #1 SPEC-0214 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; dependency baseline check is truthful/model-free, advisory snapshot is bounded with no clean-bill claim, admin settings remain human-gated.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-20T18:07:59.886Z

---

SPEC-0214 implemented in 92caaec + 8ac1273, reviewer REJECT fixed tsc empty-output quote then APPROVE, pdlc verify/merge ok: offline security:deps policy gate over package/lock/commander closure, 4/4 tests incl 33 temp-fixture negatives, static CI/catalog 20 checks/4 profiles/8 differences, advisory snapshot 4 moderate dev-only Stryker closure advisories/no clean-bill claim, 760 lib tests, boundaries 174/565.

---
<!-- COMMENTS:END -->
