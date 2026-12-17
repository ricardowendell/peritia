---
id: TASK-175
title: >-
  architecture: validate Node 24 native TypeScript tooling with a bounded
  tdd-signature pilot
status: In Progress
assignee: []
created_date: '2026-12-17T10:53:00Z'
updated_date: '2026-12-17T12:18:00Z'
labels:
  - v2
  - architecture
  - pipeline
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/90
  - docs/decisions/ADR-0001-peritia-identity.md
  - docs/specs/active/SPEC-0145-implementation-receipt.md
  - docs/roadmap.md
priority: high
type: task
ordinal: 175000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: issue #90 (ARCH1 slice 3, P0) / H1 product clarity and technical foundations; depends on SPEC-0152/ADR-0007. Add a minimal strict TypeScript tooling experiment (tsconfig, pinned dev dependencies/lockfile as justified, no runtime dependencies/second runtime/bundler), prove Node 24 native erasable TypeScript checkout execution and tsc --noEmit catches a deliberate invalid contract, and dogfood the migration protocol on one bounded pure helper: scripts/lib/tdd-signature.mjs behind a behavior-preserving legacy wrapper to src/capabilities/evidence/tdd-signature.ts with the existing tests and gates green. Measure startup/test/dependency cost against SPEC-0152 baseline; no blanket conversion, no second evidence engine, no policy/paid draw. Groomed as draft SPEC-0153.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Strict tsconfig and pinned development tooling/lockfile prove Node 24 native erasable TypeScript execution and a failing typecheck on a deliberate invalid-contract probe, with no runtime dependencies, second runtime or bundler.
- [ ] #2 The bounded tdd-signature pilot migrates behavior to the typed module while keeping the legacy scripts/lib/tdd-signature.mjs wrapper/consumers and all existing tests/gates green with old/new output and exit parity.
- [ ] #3 Evidence records exact commands, clean-checkout/installed-skill context, test/startup/dependency measurements versus the SPEC-0152 baseline, migration protocol observations and rollback/stop notes.
- [ ] #4 No blanket .mjs conversion, no second evidence engine, no policy/gate change, no paid draw or release tag; only declared files change and spec-check/gates pass.
<!-- AC:END -->
