---
id: TASK-150
title: >-
  languages: compare JS/TS and bounded Rust readiness evaluators on shared JSON
  contracts
status: Done
assignee: []
created_date: '2026-12-15T18:07:00Z'
updated_date: '2026-12-15T19:47:00Z'
labels:
  - v2
  - languages
  - evals
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/56
  - docs/strategy/v2/reconciliation.md
  - docs/milestones/V2.0.0.md
priority: medium
type: spike
ordinal: 150000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Issue #56 (P1, portfolio M0): bounded comparative spike for the portable execution protocol and typed readiness evaluator. Keep existing .mjs sensors/tests; compare the current JS readiness/assessment path against a typed JS/TS or bounded Rust pure assessor on the same JSON inputs and frozen conformance fixtures. Publish implementation effort, startup, packaging, invalid-state/conformance results, decision and stop criteria; do not rewrite or install a required runtime.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Existing .mjs readiness/assessment behavior is inventoried and used as baseline; shared JSON conformance fixtures cover valid, malformed, unknown-required, contradictory, stale and invalid-digest inputs.
- [ ] #2 Bounded comparative candidates (typed JS/TS and/or pure Rust assessor) are evaluated on identical fixtures; invalid-state rejection, unknown-never-ready, determinism and ordering invariance are checked.
- [ ] #3 Report compares implementation effort, startup latency, packaging/distribution friction, conformance and maintenance; publishes keep/replace/defer decision and stop criteria without assuming Rust or adding a required dependency.
- [ ] #4 No wholesale rewrite, new runtime requirement, mandatory NSDH dependency or frozen eval harness change; existing tests/gates pass.
<!-- AC:END -->
