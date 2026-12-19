---
id: TASK-219
title: 'architecture: activation domain characterization baseline'
status: Done
assignee: []
created_date: '2026-12-19T16:16:00Z'
updated_date: '2026-12-19T18:15:00Z'
labels:
  - v2
  - architecture
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/120
  - https://github.com/ricardowendell/peritia/issues/112
  - https://github.com/ricardowendell/peritia/issues/109
priority: high
type: enhancement
ordinal: 219000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #120 P0 ARCH5 slice 1 (V2.28.0). Freeze an independent characterization oracle before any activation decomposition: inventory src/capabilities/profiles/activation.ts (3561 lines, 97 exports) and scripts/lib/activation-io.mjs (3874 lines, 10 exports), callers/wrappers/entry points/import graph; v1 receipt/backup/journal/state/lock/guard serialization, versions, digest domains and artifact fields; states/authority/preconditions/revalidation/durability/compensation/failure seams; change coupling/hotspot history; responsibility map and candidate seams without extraction or production edits. Add model-free characterization test/fixtures (temporary project/isolated HOME, deterministic timestamps/inputs) freezing public export names/surfaces, CLI outputs/exits, serialized JSON/digests, filesystem snapshots and representative fault/lock/interruption/recovery contracts, mapping existing activation.test.mjs (4992 lines) coverage; do not weaken existing safety tests or duplicate wholesale. Record #116-protocol baseline timings/latency for plan/apply/rollback/doctor/CLI invocations where feasible with host/Node/versions/limits/no threshold. Create docs/analysis/architecture/activation-characterization.md and docs/evals/activation-characterization.md exact commands/results/limits; no production activation/io/wrapper edits, schema/behavior change, new deps/script/policy, global mutation or paid draw; extraction/adapters #120 slices 2-4 deferred. Spec: SPEC-0193.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0193 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; characterization inventory/fixtures/performance baseline truthful, read-only safety preserved and no production activation change.
<!-- AC:END -->
