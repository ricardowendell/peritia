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

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-23T12:58:55.706Z

---

V2.33.0 Phase 1B consolidation: this task is the primary backlog item for SPEC-0227 (TASK-203), which combines the ADR-0007 strict-TypeScript target evolution proposal/migration inventory with the TASK-204 DDD/ownership/interface/quality reconciliation and the TASK-202 activation-gate verification. Human ADR/schema policy adoption remains a separate gate.

---

created: 2026-12-23T13:10:40.998Z

---

V2.33.0 Phase 1B grooming (SPEC-0227): ADR-0007 strict-TypeScript evolution proposal/migration inventory, DDD ownership/interface/authority-effect/quality reconciliation and activation-gate verification for TASK-202 (delivered by SPEC-0198/SPEC-0199), also covering TASK-204; proposal-only with human gates pending. Spec status ready; spec-contract readiness 0 findings (6 AC/19 obligations); independent spec review APPROVE after review-fix clarifications; pdlc groom consistent; horizon V2.33.0 active.

---
<!-- COMMENTS:END -->
