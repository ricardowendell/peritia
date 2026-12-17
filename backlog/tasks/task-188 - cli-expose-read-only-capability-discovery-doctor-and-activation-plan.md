---
id: TASK-188
title: 'cli: expose read-only capability discovery, doctor and activation plan'
status: Done
assignee: []
created_date: '2026-12-17T19:05:00Z'
updated_date: '2026-12-17T20:06:00Z'
labels:
  - v2
  - cli
  - profiles
dependencies:
  - TASK-187
references:
  - https://github.com/ricardowendell/peritia/issues/89
  - https://github.com/ricardowendell/peritia/issues/101
  - https://github.com/ricardowendell/peritia/issues/69
  - https://github.com/ricardowendell/peritia/issues/68
  - docs/cli.md
  - docs/capabilities.md
  - docs/analysis/activation/README.md
priority: high
type: feature
ordinal: 188000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #89 (P1 CLI4) with #101 read-only discovery acceptance, agreed V2.16.0 second slice; depends on SPEC-0164/TASK-187. Add thin static CLI4 noun+verb commands in bin/peritia.mjs: capability list|show|doctor and activation plan, forwarding to new scripts/capability-discovery.mjs and existing scripts/capability-profile.mjs with wrapper-owned help/usage errors and preserved exit/stdout/stderr conventions. All commands model-free/read-only: inventory project/global skill roots for priority hosts OpenCode -> GitHub Copilot CLI -> Claude, report resolved paths/source, shadows/duplicates/cross-host overlaps, host availability/version/unsupported status, prerequisites/readiness/recovery; activation plan emits deterministic plan only. No apply/write/global mutation, no installer/registry/runtime dependency/model draw. Update docs/cli.md, static capability value sheets/service blueprint/README availability honestly (read-only discovery/doctor/plan now available; apply/registry/distribution still planned) and keep check-capability-transparency rules/tests truthful. Preserve CLI0-CLI3 parity and legacy scripts; process-level tests/evidence. Draft spec: SPEC-0165.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 bin/peritia.mjs static thin dispatch adds capability list|show|doctor and activation plan with help/usage errors (exit 2), wrappers add no shell/model/network/write or business rules, existing CLI0-CLI3 behavior/parity preserved; docs/cli.md documents commands, flags, outputs and read-only/plan-only authority boundaries.
- [x] #2 scripts/capability-discovery.mjs and pure discovery rules report resolved paths/source, shadows/duplicates/cross-host overlaps, host availability/version/unsupported status, prerequisites/readiness/recovery for priority hosts OpenCode -> Copilot CLI -> Claude using explicit native project roots and observed global roots; activation plan forwards to SPEC-0164 deterministic plan; no writes/apply/global mutation and tests cover help, parity, unsupported host, malformed inputs and read-only targets.
- [x] #3 Static capability transparency docs/checks are updated honestly (discovery/doctor/plan available; apply/registry/distribution remain planned), docs/evals/capability-discovery.md records evidence/limitations, and only declared files change; gates, typecheck, boundaries and spec-check pass.
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Delivered SPEC-0165: thin CLI4 capability list/show/doctor and activation plan, pure read-only discovery rules/adapter, truthful static availability and claim-check updates, docs/evidence; reviewer APPROVE.
<!-- SECTION:FINAL_SUMMARY:END -->
