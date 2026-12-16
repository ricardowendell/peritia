---
id: TASK-160
title: 'bootstrap: add a Rust harness profile'
status: Done
assignee: []
created_date: '2026-12-16T20:32:00Z'
updated_date: '2026-12-16T23:23:00Z'
labels:
  - v2
  - pipeline
  - evals
dependencies:
  - TASK-159
references:
  - docs/strategy/v2/bootstrap-capability-reference.md
  - docs/milestones/V2.4.0.md
  - docs/decisions/ADR-0004-bootstrap-observation-plan-boundary.md
priority: low
type: feature
ordinal: 160000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
M2 completion B8/Rust profile (issue #35 / SPEC-0137). Extend bootstrap detection, observation/planner and templates for Rust Cargo workspaces and single crates: read Cargo.toml/workspace edition and existing rust-toolchain/hook/CI/justfile config, preserve existing choices, and add only missing template-backed harness pieces (fmt --check, clippy -D warnings, tests, dependency policy) without installing tools, pinning nightly or making optional sensors mandatory. Existing TypeScript/Python profiles and frozen behavior stay unchanged; add deterministic Rust fixture/eval case and parity tests with no paid draws.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Rust workspace and single-crate detection/observation reports profile and preserves existing rust-toolchain.toml, justfile, hooks, config and CI; collisions are reported by name with no overwrite.
- [ ] #2 Pure planner emits minimal template-backed add/preserve/defer operations for fmt --check, clippy -D warnings, tests and dependency policy without installing tools or making optional sensors required; TS/Python unchanged.
- [ ] #3 Staged Rust eval fixture and template/reference/parity tests pass; validator/eval check/spec-check/gates green; only declared files change; no paid draws.
<!-- AC:END -->
