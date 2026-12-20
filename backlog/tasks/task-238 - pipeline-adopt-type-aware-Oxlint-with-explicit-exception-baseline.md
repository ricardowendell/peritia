---
id: TASK-238
title: 'pipeline: adopt type-aware Oxlint with explicit exception baseline'
status: Done
assignee: []
created_date: '2026-12-20T16:01:00Z'
updated_date: '2026-12-20T16:58:00Z'
labels:
  - v2
  - pipeline
  - architecture
  - evals
dependencies: []
priority: high
type: enhancement
ordinal: 238000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #91/#110 (V2.31.0 Wave 1; SPEC-0212). Adopt exact-pinned dev-only `oxlint@1.98.0` and `oxlint-tsgolint@7.1.2000` via accepted ADR-0014 and lint-only `.oxlintrc.json` rules for explicit `any`, non-null assertions, unsafe type assertions and `@ts-ignore`/unjustified `@ts-expect-error`. Write a model-free baseline runner/test proving new or stale findings fail; reassess current narrowing-assertion findings (historical evaluation baseline 84 across 12 files at d5a10f6, not assumed current) and record explicit exceptions/remediation; wire mandatory `npm run lint:code` into CI and check catalog parity; no auto-fix, formatter or repo-wide rewrite. Spec: SPEC-0212.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 #1 SPEC-0212 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; exact pins/baseline/gate/catalog/docs are truthful and current-tree findings are enforced without auto-fix.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-20T16:58:43.579Z

---

SPEC-0212 implemented in 76346e8, independent reviewer APPROVE (low provenance/doc wording + config-surface hardening notes), pdlc verify/merge ok: exact dev-only oxlint@1.98.0 + oxlint-tsgolint@7.1.2000, 85 findings/16 files explicit baseline, npm run lint:code/CI/catalog 19 checks, 749 lib tests, boundaries 173/561/0, static SPEC-0210 fixture preserved.

---
<!-- COMMENTS:END -->
