---
id: TASK-208
title: >-
  activation: durable transaction/recovery protocol, recovery status/runbook and
  fidelity fixes
status: Done
assignee: []
created_date: '2026-12-18T13:57:00Z'
updated_date: '2026-12-18T15:46:00Z'
labels:
  - v2
  - architecture
  - activation
  - recovery
dependencies:
  - TASK-207
references:
  - https://github.com/ricardowendell/peritia/issues/109
  - https://github.com/ricardowendell/peritia/issues/111
  - https://github.com/ricardowendell/peritia/issues/106
priority: high
type: enhancement
ordinal: 208000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #109 P0 M5 PROD1 slices C+E (V2.24.0) after SPEC-0179 A-B; depends TASK-207 threat model. Add bounded persistent transaction/recovery protocol (durable preimage before mutation, explicit intent/journal/reconciliation state, observe actual state before recovery, fsync/atomic-rename decision distinguishing process crash vs power-loss, versioned/legacy reader compatibility or explicit refusal, no silent backup loss, prior-applied-then-failed-apply). Test process termination after backup/between mutations/before receipt, repeated recovery, receipt-write/permission/ENOSPC/EACCES/read-only/corrupt state; expose recovery status via existing activation CLI/doctor (no new command unless justified), manual inspect-first runbook, state/sequence diagrams, capability transparency, measured overhead, supported filesystem/platform/threat model. Fold V2.23.0 activation fidelity cleanups: observe failed-mutation target or qualify claims; dedupe compensation error text; restrict optional recovery field to failed receipts; add CLI exit-1 post-mutation test and unexpected file/dir/conflicting-symlink guard integration tests. No locks/concurrency (slice D), global mutation/deps/shell/model/network/tag/blanket decomposition. Spec: SPEC-0182.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0182 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; interruption points reported recoverably or recovery-required without false success, legacy behavior preserved, runbook/diagrams/evidence recorded.
<!-- AC:END -->
