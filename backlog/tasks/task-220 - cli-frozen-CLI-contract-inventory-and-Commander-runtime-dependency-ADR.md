---
id: TASK-220
title: 'cli: frozen CLI contract inventory and Commander runtime dependency ADR'
status: Done
assignee: []
created_date: '2026-12-19T16:16:00Z'
updated_date: '2026-12-19T19:33:00Z'
labels:
  - v2
  - architecture
  - developer-experience
dependencies:
  - TASK-218
references:
  - https://github.com/ricardowendell/peritia/issues/122
  - https://github.com/ricardowendell/peritia/issues/91
  - https://github.com/ricardowendell/peritia/issues/112
  - https://github.com/ricardowendell/peritia/issues/111
  - https://github.com/ricardowendell/peritia/issues/71
priority: high
type: enhancement
ordinal: 220000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #122 P0 ARCH7 slices 1 + distribution decision (V2.28.0; depends TASK-218). Freeze the actual current CLI contract in model-free golden tests/fixture before touching the launcher: all bin/peritia.mjs commands/nested verbs/aliases, help texts/option defaults/repeatability/unknown/duplicate/missing args/--/comma lists/paths with spaces/JSON/no-child-on-invalid/passthrough/direct-script parity/exit/stdout/stderr and where feasible signal/env behavior; inventory exact counts/hash/reproducible commands; no behavior change. Record human-approved ADR-0011 under docs/decisions conventions for one exact pinned runtime CLI dependency confined to src/cli (Commander preferred; verify current registry exact version/lock integrity/license MIT/Node24 compatibility/transitive footprint/security/advisory limits; Commander 15.1.0 observed candidate, confirm at implementation; no version guessed) and distribution decision: allowlisted pinned runtime dependency closure with LICENSE/provenance in the self-contained release archive preserving offline zero-install consumer workflow, versus rejected npm ci --omit=dev/bundler/native fallback rules; rollback, upgrade/advisory review, supply-chain/security #111 constraints, #71 archive ownership. No commander import/runtime dependency/package/lockfile/archive changes or CLI implementation yet (SPEC-0195 implements after ADR merged); update decisions README. Docs/analysis/architecture/cli-contract-inventory.md + docs/evals/cli-contract-inventory.md exact commands/results/limits/golden fixture digest. No source migration/new package scripts/deps/policy/CI/paid draw/tag. Spec: SPEC-0194.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0194 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; frozen golden CLI contract truthful and ADR-0011 records exact vetted Commander dependency/distribution policy before runtime import with no dependency addition yet.
<!-- AC:END -->
