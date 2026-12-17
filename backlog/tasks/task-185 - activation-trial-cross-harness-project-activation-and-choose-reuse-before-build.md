---
id: TASK-185
title: >-
  activation: trial cross-harness project activation and choose reuse before
  build
status: Done
assignee: []
created_date: '2026-12-17T17:25:00Z'
updated_date: '2026-12-17T18:38:00Z'
labels:
  - v2
  - activation
  - spike
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/68
  - https://github.com/ricardowendell/peritia/issues/100
  - https://github.com/ricardowendell/peritia/issues/69
  - https://github.com/ricardowendell/peritia/issues/89
  - https://github.com/ricardowendell/peritia/issues/70
  - docs/product/principles.md
  - README.md
  - docs/guides/getting-started.md
priority: high
type: spike
ordinal: 185000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: issue #68 (P0 M5 C0-C2), agreed V2.15.0 activation trial. Freeze a reproducible protocol and run actual trials comparing manual symlink baseline, Skillshare and Vercel Skills across three synthetic fixture projects (clean existing repo; existing repo with project skills; duplicate/precedence/disabled-skill case) under isolated temporary HOME/XDG/project roots. Priority hosts OpenCode, GitHub Copilot CLI, Claude; Pi optional discovery check; Codex recorded not installed/not claimed. Inspect native discovery roots, global library outside discovery roots, local activation, duplicate names, precedence, opt-out/disabled non-leak, dry-run, backups and rollback. External tools may be fetched/run ephemerally with recorded versions and cleanup; no global install or global config mutation. Predeclare must-have decision rule: choose reuse only if a backend meets project-local activation, no global mutation, duplicate/disabled non-leak, dry-run/backup/rollback and priority-host discovery; otherwise retain manual activation and record inputs for #69/#89. No installer. Draft spec: SPEC-0162.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 docs/analysis/activation/trial-protocol.md freezes the three synthetic fixture projects, isolated roots, manual/Skillshare/Vercel Skills arms, host priority OpenCode -> GitHub Copilot CLI -> Claude, must-have decision rule, data collection and cleanup/rollback procedure.
- [x] #2 docs/evals/activation-trials.md records actual trial commands, pinned tool/host versions, discovered skills per project/host, duplicates/precedence/opt-out/disabled behavior, dry-run/backup/rollback and errors/limitations without global mutation; uninstalled/unavailable hosts are reported honestly.
- [x] #3 docs/analysis/activation/README.md records the reuse-before-build decision (selected backend or manual baseline with gap inputs for #69/#89); no installer, profile resolver, CLI change, global mutation or paid eval draw; only declared files change; gates and spec-check pass.
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Delivered SPEC-0162 activation trial: isolated three-fixture protocol and evidence comparing manual symlink vs Skillshare v0.38.6 vs Vercel skills@1.11.0 across OpenCode/Copilot/Claude (+Pi optional, Codex absent); retained manual baseline with #69/#89 inputs; reviewer APPROVE.
<!-- SECTION:FINAL_SUMMARY:END -->
