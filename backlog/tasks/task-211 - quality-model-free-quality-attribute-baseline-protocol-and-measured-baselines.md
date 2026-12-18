---
id: TASK-211
title: 'quality: model-free quality-attribute baseline protocol and measured baselines'
status: Done
assignee: []
created_date: '2026-12-18T17:25:00Z'
updated_date: '2026-12-18T19:39:00Z'
labels:
  - v2
  - quality
  - evals
  - performance
dependencies:
  - TASK-210
references:
  - https://github.com/ricardowendell/peritia/issues/116
  - https://github.com/ricardowendell/peritia/issues/110
  - https://github.com/ricardowendell/peritia/issues/71
  - https://github.com/ricardowendell/peritia/issues/112
priority: high
type: enhancement
ordinal: 211000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #116 first slice (V2.25.0; depends SPEC-0184 archive/consumer surface). Establish one common model-free baseline protocol over existing commands (no new runner/dashboard/global metric): freeze subject/tool versions, supported Node/platform/hardware, fixture digests, exact commands, warm/cold definition, repetitions, independent oracle. Measure and record raw samples/p50/p95 with honest single-host limits for cold CLI start/help/list/doctor/profile resolution, checkout vs extracted archive startup/package size/install-upgrade-rollback, activation plan/apply/rollback/doctor correctness/latency/state bytes/repeat no-op/recovery/concurrent invocation, compatibility of wrappers/JSON/exits/receipts/schemas across current/previous version, malformed/large input/resource diagnostics, developer feedback timings (typecheck/tests/catalog/install), reliability success/fail/refusal/recovery/no false green. Propose advisory budgets/thresholds only pending human approval (not CI-enforced); record protocol/commands/results/limits/evidence docs. No paid/model calls, no new runner/framework/deps, no policy/CI changes or tag. Spec: SPEC-0185.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0185 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; baseline protocol and reproducible raw-sample/p50/p95 measurements cover release/CLI/activation/compatibility/resources/developer/reliability scenarios with honest limits and advisory-only budgets.
<!-- AC:END -->
