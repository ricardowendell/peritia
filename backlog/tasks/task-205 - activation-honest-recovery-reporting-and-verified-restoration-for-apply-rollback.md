---
id: TASK-205
title: >-
  activation: honest recovery reporting and verified restoration for
  apply/rollback
status: Done
assignee: []
created_date: '2026-12-18T12:37:00Z'
updated_date: '2026-12-18T13:22:00Z'
labels:
  - v2
  - architecture
  - activation
  - recovery
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/109
  - https://github.com/ricardowendell/peritia/issues/89
  - https://github.com/ricardowendell/peritia/issues/69
priority: high
type: enhancement
ordinal: 205000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #109 P0 M5 PROD1 delivery slice A-B (confirmed source finding: scripts/lib/activation-io.mjs L1313-1328 swallows compensation errors and reports reverted; apply L1038-1078 claims auto-restored despite restore errors). Reproduce with deterministic fault injection in temp project; freeze CLI 0/1/2 + v1 receipt/backup reader and normal-path invariants; add pure recovery verification helpers; observe actual post-compensation filesystem state per touched target and distinguish restored vs partial/recovery-required (never claim verified restoration without observation; nonzero exit; preserve per-operation errors/expected/observed/affected targets; never overwrite unrelated new entries). Update docs/claims/evidence. No durable journal/crash protocol/locking/recovery CLI (follow-up slices C-D-E), no global mutation/installer/dependency/model/network/paid draw/tag. Spec: SPEC-0179.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0179 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; compensation failures are reproduced and reported without false restoration claims.
<!-- AC:END -->
