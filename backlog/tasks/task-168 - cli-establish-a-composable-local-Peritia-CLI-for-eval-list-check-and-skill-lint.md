---
id: TASK-168
title: >-
  cli: establish a composable local Peritia CLI for eval list/check and skill
  lint
status: In Progress
assignee: []
created_date: '2026-12-17T01:24:00Z'
updated_date: '2026-12-17T01:26:00Z'
labels:
  - v2
  - pipeline
  - evals
dependencies: []
references:
  - docs/milestones/V2.7.0.md
  - https://github.com/ricardowendell/peritia/issues/85
priority: high
type: enhancement
ordinal: 168000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: issue #85 CLI0 (M5 portfolio; V2.7.0 horizon). Inventory existing scripts/callers/exit/root/side-effect/model boundaries, define a small noun+verb CLI contract, add dependency-free Node 24 ESM bin/peritia.mjs + local package bin mapping, and migrate only eval list/check and skill lint via argv forwarding without shell. Keep legacy scripts, gates, exits and package scripts intact; document inventory/migration map, one consumer example and startup samples; no registry/global install, new runtime, paid/model/network behavior or full CLI surface.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Inventory of all top-level scripts with callers, flags, stdout/stderr/exit, side effects, root semantics and model/network access, classified public/maintainer/experiment; CLI contract and migration map documented.
- [ ] #2 bin/peritia.mjs and local package bin/engines mapping expose peritia eval list [skill], peritia eval check [skill], peritia skill lint --root <path>, stable command help and model-free version/help through a static dispatch table and argv forwarding without shell.
- [ ] #3 Process-level parity tests cover legacy vs CLI behavior, stdout/stderr, nonzero exits, unknown commands/options, missing input, paths with spaces, invocation from outside repo, read-only/no model/network and child exit semantics.
- [ ] #4 One documented real consumer example and startup samples recorded without speedup claims; validate-skills/eval check/selftest/spec-check green; no legacy scripts, gates, skills, paid evals, registry/global installs or release policy changes.
<!-- AC:END -->
