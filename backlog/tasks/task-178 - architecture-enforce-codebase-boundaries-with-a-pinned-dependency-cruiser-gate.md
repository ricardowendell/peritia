---
id: TASK-178
title: >-
  architecture: enforce codebase boundaries with a pinned dependency-cruiser
  gate
status: Done
assignee: []
created_date: '2026-12-17T13:20:00Z'
updated_date: '2026-12-17T13:41:00Z'
labels:
  - v2
  - architecture
  - pipeline
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/91
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/architecture.md
priority: high
type: task
ordinal: 178000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: ADR-0008 narrow pure kernel and grilled design (Q15b/Q17/Q18/Q19), issue #91 groundwork. Add a pinned dependency-cruiser@18.9.1 dev dependency and declarative architecture rules (kernel purity/inward direction, no cycles, domain-to-eval-lab and skill boundary rules with explicit per-edge baseline exceptions for the 9 existing debt edges and removal notes), .gitignore node_modules, npm boundaries script, lint gate with self-contained npm ci, CI and pre-commit wiring, and docs/evals/architecture-boundaries.md evidence with negative probes and latency/install measurements. No runtime dependencies, kernel code, custom analyzer, policy changes beyond the approved boundary wiring, paid draws or tag. Groomed as draft SPEC-0155.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 dependency-cruiser is pinned as a dev dependency with lockfile and boundaries script; .gitignore excludes node_modules; runtime dependencies remain zero and legacy package/script identity is preserved.
- [ ] #2 Declarative invariant rules enforce kernel purity/inward direction, no dependency cycles, domain-to-eval-lab and skill self-containment, with explicit per-edge baseline exceptions and removal notes for the 9 existing debt edges rather than warning downgrades.
- [ ] #3 The boundary gate runs in the approved lint/CI/pre-commit wiring with npm ci handling, selftest stays dependency-free, and negative probes prove new forbidden imports/cycles fail while the baseline passes.
- [ ] #4 docs/evals/architecture-boundaries.md records exact commands/results, rules/exceptions, negative probes, clean-checkout behavior and install/latency measurements; only declared files change; gates pass; no kernel code, runtime dependency, custom analyzer, policy beyond approved wiring, paid draw or tag.
<!-- AC:END -->
