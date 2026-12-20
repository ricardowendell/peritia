---
id: TASK-225
title: 'activation: typed effect adapters and independent differential oracle'
status: Done
assignee: []
created_date: '2026-12-19T22:12:00Z'
updated_date: '2026-12-20T00:18:00Z'
labels:
  - v2
  - architecture
  - activation
  - typescript
dependencies:
  - TASK-224
priority: high
type: enhancement
ordinal: 225000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #120 slices 3-4 (V2.29.0; depends TASK-224). Move activation effect implementation into bounded strict-TS adapters under src/adapters/activation/{observation,state-store,lock,filesystem,executor,recovery}.ts behind the existing scripts/lib/activation-io.mjs reexports/async contract; preserve path revalidation, durable fsync ordering, cooperative lock/stale reclaim/no-clobber, verified compensation and explicit unknown states; add capability purity/adapter dependency-cruiser rules with positive/negative evidence; update characterization baseline without rewriting historical provenance; independent old/new differential oracle including SIGKILL/interruption/concurrent lock/parent swaps/partial restore/disk/corrupt/stale/unmanaged with raw digest/JSON/exit/fsystem/latency, cohesion/change-impact measurements and evidence. No storage sharing with evidence without proof, dependency/package/CI/schema/authority/UI/UX/behavior change, docs/README edit, global mutation/paid draw/tag. Spec: SPEC-0199.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 #1 SPEC-0199 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; pure/effect boundaries enforced, activation-io compatibility/digests/async/behavior preserved, independent differential oracle and honest #116-protocol measurements/limits recorded.
<!-- AC:END -->
