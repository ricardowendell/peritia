---
id: TASK-209
title: 'activation: exclusive project lock, stale-lock safety and race hardening'
status: Done
assignee: []
created_date: '2026-12-18T13:57:00Z'
updated_date: '2026-12-18T17:10:00Z'
labels:
  - v2
  - architecture
  - activation
  - concurrency
dependencies:
  - TASK-208
references:
  - https://github.com/ricardowendell/peritia/issues/109
  - https://github.com/ricardowendell/peritia/issues/111
  - https://github.com/ricardowendell/peritia/issues/106
priority: high
type: enhancement
ordinal: 209000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #109 P0 M5 PROD1 slice D (V2.24.0) after SPEC-0182. Add minimal cooperative exclusive lock per project serializing apply/rollback; stale-lock recovery must never permit a concurrent live writer; test two real subprocesses and interruption; revalidate path chain and exact target immediately before mutation and during compensation; race-injection tests (parent swapped, target appears, drift mid-operation, symlink ancestor escape); evaluate no-clobber create semantics and OS support; document same-user hostile-race residual limitations; no arbitrary recursive removal; update docs/claims/capability transparency/state diagrams/evidence with measured overhead. No sandbox guarantee, global mutation, cross-user locks, deps/runtime, policy/CI change, blanket activation decomposition or tag. Spec: SPEC-0183.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0183 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; concurrent subprocess/stale-lock/race negative tests fail closed without clobbering unmanaged entries and residual same-user limits are documented.
<!-- AC:END -->
