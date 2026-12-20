---
id: TASK-235
title: >-
  architecture: evaluate static analysis lint tooling
status: To Do
assignee: []
created_date: '2026-12-20T04:10:00Z'
updated_date: '2026-12-20T04:10:00Z'
labels:
  - v2
  - architecture
  - evals
  - pipeline
dependencies: []
priority: high
type: enhancement
ordinal: 235000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #91/#110 (V2.30.0 Wave 1; read-only evaluation). Evaluate static-analysis/lint candidates (Biome, Oxlint, ESLint with typescript-eslint, and an owned-tsc/no-tool baseline) against pre-declared hard and measured criteria for Peritia's strict migration rules (explicit `any`, non-null assertions, ts-ignore/expect-error, unsafe cast/diagnostic coverage where supported, false positives on current src, license/engines/integrity/provenance, dev-only/offline-only/archive exclusion, deterministic lint-only mode with no repo-wide formatting rewrite, bounded cost). Use isolated OS temp installs only; record exact versions/metadata/commands/results/limits, a frozen fixture oracle and matrix, an adoption recommendation and draft ADR direction, with NO repository dependency/config/CI/script/package/policy change in this slice. Adoption remains a separate human-approved decision. No production behavior/schema/CLI/policy/history change, no `docs/README.md` edit, no paid/model draw/network at validation, no tag. Spec: SPEC-0210.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 #1 SPEC-0210 completed, independently reviewed/approved, declared gates/tests pass and only declared files change; the evaluation is reproducible, honest about criteria/results/limits and makes no unapproved adoption or repository dependency/config/CI change.
<!-- AC:END -->
