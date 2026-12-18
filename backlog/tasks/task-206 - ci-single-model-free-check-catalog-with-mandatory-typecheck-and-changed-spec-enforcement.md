---
id: TASK-206
title: >-
  ci: single model-free check catalog with mandatory typecheck and changed-spec
  enforcement
status: Done
assignee: []
created_date: '2026-12-18T12:37:00Z'
updated_date: '2026-12-18T13:49:00Z'
labels:
  - v2
  - architecture
  - ci
  - developer-experience
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/110
  - https://github.com/ricardowendell/peritia/issues/91
priority: high
type: enhancement
ordinal: 206000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #110 P0 M5 PROD2 delivery slice 1 + first CI wiring. Inventory deterministic checks across package.json, skills.yml, .githooks/pre-commit, docs/pipeline.md and scripts into one static catalog module/validation script (no parallel runner; existing npm scripts/CLI keep executing). Add mandatory CI typecheck + catalog parity; replace fragile shell loop for changed specs with NUL-safe helper requiring explicit non-empty base; negative fixtures for failing spec/explicit base/catalog drift/missing required command; document intentional local/CI/PDLC/hook differences and update contributor/README docs. No dependency/lockfile/deps/policy change, no new eval runner/paid evals, no security workflow/admin changes, no release workflow. Spec: SPEC-0180.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0180 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; typecheck and catalog parity are mandatory in CI and changed-spec base handling is explicit/NUL-safe.
<!-- AC:END -->
