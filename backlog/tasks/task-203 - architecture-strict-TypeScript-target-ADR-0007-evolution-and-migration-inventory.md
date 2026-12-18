---
id: TASK-203
title: >-
  architecture: strict TypeScript target, ADR-0007 evolution and migration
  inventory
status: To Do
assignee: []
created_date: '2026-12-18T10:52:00Z'
labels:
  - v2
  - architecture
  - typescript
  - adr
dependencies:
  - TASK-200
  - TASK-201
references:
  - https://github.com/ricardowendell/peritia/issues/106
  - https://github.com/ricardowendell/peritia/issues/108
  - https://github.com/ricardowendell/peritia/issues/91
priority: high
type: enhancement
ordinal: 203000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #106 updated TypeScript target/selective infrastructure requirements (2026-12-18). After V2.22 inventory/#108, propose strict TypeScript as target for all maintained Node runtime (domain/adapters/CLI/lab-last), evolving ADR-0007 without superseding it before human approval: inventory current TS/JS modules, tests, entry points, consumer paths, wrapper lifetime/retirement, dependency graph, rollout/rollback, exact targets/exceptions (skill-local scripts/generated validators/frozen fixtures), CI tsc enforcement coordination #91, dependence on #108 decision; no flag-day/build/bundler/runtime dependency. Spec to be groomed after V2.22 inventory/#108.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Follow-up spec produces ADR-0007 evolution proposal/migration inventory with human decision pending and no code/config/dependency change.
<!-- AC:END -->
