---
id: TASK-177
title: >-
  architecture: extract neutral Markdown and frontmatter parsing into the pure
  kernel
status: Done
assignee: []
created_date: '2026-12-17T13:20:00Z'
updated_date: '2026-12-17T13:52:00Z'
labels:
  - v2
  - architecture
  - pipeline
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/91
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/specs/active/SPEC-0155-architecture-boundary-gate.md
priority: high
type: task
ordinal: 177000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: ADR-0008 narrow pure kernel and grilled design (Q8/Q14/Q18), depends on SPEC-0155 boundary gate. Move parseFrontmatter, section and asListForCorpus from scripts/lib/evals/speccheck.mjs into strict TypeScript src/kernel/contracts/markdown.ts; keep speccheck.mjs as a re-export wrapper for legacy/lab callers and keep spec-specific functions there; switch the five domain consumers to import the kernel directly; remove the five speccheck exceptions from .dependency-cruiser.mjs leaving four explicit debt edges. Add kernel parity/purity tests and docs/evals/architecture-kernel.md with old/new parity, clean-checkout/typecheck, import startup budget and gate evidence. No behavior change, runtime dependencies, second runtime/bundler, evidence-contract/digest move, other .mjs migration, policy change, paid draw or tag. Groomed as draft SPEC-0156.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 src/kernel/contracts/markdown.ts is strict pure TypeScript exporting parseFrontmatter, section and asListForCorpus with exact old behavior and no ambient effects or imports outside the kernel; tsc passes.
- [ ] #2 scripts/lib/evals/speccheck.mjs re-exports the neutral primitives and keeps spec-specific logic; the five domain modules import the kernel directly; five boundary exceptions are removed leaving four explicit debt edges; existing tests/callers pass with old/new parity.
- [ ] #3 scripts/lib/kernel-contracts.test.mjs proves parser/section/list parity and kernel purity; the boundary gate and typecheck are green with the kernel rules enforcing the new layer.
- [ ] #4 docs/evals/architecture-kernel.md records exact commands/results, old/new parity, clean-checkout/native Node 24 execution, tsc, import overhead within the 50ms median budget, CLI startup noise, exceptions 9->4, rollback/limitations; only declared files change; gates pass; no runtime dependency, second runtime/bundler, blanket migration, policy change, paid draw or tag.
<!-- AC:END -->
