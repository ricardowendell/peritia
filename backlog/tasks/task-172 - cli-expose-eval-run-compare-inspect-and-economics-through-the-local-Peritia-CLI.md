---
id: TASK-172
title: >-
  cli: expose eval run, compare, inspect and economics through the local Peritia
  CLI
status: Done
assignee: []
created_date: '2026-12-17T08:19:00Z'
updated_date: '2026-12-17T09:02:00Z'
labels:
  - v2
  - pipeline
  - evals
  - cli
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/87
  - docs/cli.md
  - docs/specs/active/SPEC-0143-composable-cli-foundation.md
priority: high
type: enhancement
ordinal: 172000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: issue #87 / CLI2 (portfolio M0; M5 CLI conventions). Extend bin/peritia.mjs static dispatch/help with peritia eval run, compare and inspect forwarding to scripts/eval.mjs, and peritia eval economics forwarding to scripts/audit-eval-economics.mjs. Preserve legacy flags, outputs, exits/signals, isolation, resume, replay, cache, early stopping and execution/grading identity; keep paid/model operations explicit and model-free operations free of paid calls. No cost aggregation change in this slice: document that recorded execution.cost lives in legacy JSON artifacts and economics reports tokens/duration. Keep the wrapper static/no-shell/no-write/no-model/no-network. Tests cover legacy parity for model-free paths and paid paths via a temp-PATH opencode stub, invalid inputs, paths with spaces/outside repo, run artifacts and cache/replay, read-only targets and source scan; update docs/cli.md and add an evidence doc. No runner/economics/schema/policy/legacy-script edits, paid draws, new dependencies or tag. Groomed as draft SPEC-0150; no active-horizon change.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 docs/cli.md records the CLI2 wrapped scripts, verified flags/stdout-exit contracts, paid-vs-model-free boundary and the cost/unknown limitation without claiming new cost aggregation.
- [ ] #2 bin/peritia.mjs statically dispatches eval run/compare/inspect and eval economics with wrapper-owned model-free help, no shell/flag rewriting/JSON wrapping, inherited stdio and preserved exits/signals; unknown verbs exit 2 without a child.
- [ ] #3 scripts/lib/cli.test.mjs proves legacy parity for model-free paths, temp-PATH opencode stub coverage for paid-code paths including run artifacts and cache/replay, invalid-input parity, spaces/outside-repo paths, read-only targets and source scan; no model/network/paid call.
- [ ] #4 Evidence docs/evals/cli-evaluation-operations.md records exact commands/results, fixture/consumer dogfooding and limitations; gates pass with only declared files changed and no legacy script/economics/policy/schema/paid change or tag.
<!-- AC:END -->
