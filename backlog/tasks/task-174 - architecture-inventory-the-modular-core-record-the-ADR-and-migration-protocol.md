---
id: TASK-174
title: >-
  architecture: inventory the modular core, record the ADR and migration
  protocol
status: Done
assignee: []
created_date: '2026-12-17T10:52:00Z'
updated_date: '2026-12-17T12:18:00Z'
labels:
  - v2
  - architecture
  - pipeline
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/90
  - docs/decisions/ADR-0001-peritia-identity.md
  - docs/decisions/ADR-0002-shared-evidence-kernel.md
  - docs/roadmap.md
priority: high
type: task
ordinal: 174000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: issue #90 (ARCH1, P0) / H1 product clarity and technical foundations. Produce a reproducible architecture inventory and baseline over scripts, skill-local helpers, tests, CLI dispatch, schemas, install paths and consumers; write the normative modular-core architecture and ADR (Node 24 ESM preserved, incremental strict TypeScript for new shared domain logic only, no blanket rewrite/runtime replacement); define the migration protocol and identify the first bounded typed vertical-slice candidate. Docs-only baseline slice; no runtime/dependency/code migration, policy change or horizon change implied. Groomed as draft SPEC-0152.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Architecture inventory and reproducible baseline cover scripts, skill-local helpers, tests, CLI dispatch, contracts/schemas, install paths, consumers, ownership, effects, dependency direction, duplication, gate/test duration, CLI startup and dependency count.
- [ ] #2 Normative docs/architecture.md defines the modular monolith, domain/pure-vs-effects boundaries, explicit public exports, thin CLI adapter, dependency direction and no generic kernel/plugin/npm workspace; AGENTS.md points to it without duplicating policy.
- [ ] #3 ADR-0007 records JS/JSDoc vs strict TypeScript vs Rust alternatives, trade-offs, migration stop/rollback, portability/installed-skill boundary and preserves Node 24 ESM plus SPEC-0125 evaluator decision.
- [ ] #4 Migration protocol and first typed vertical-slice candidate are documented with exact-path evidence and no runtime/code migration, dependency change, policy change or paid draw.
<!-- AC:END -->
