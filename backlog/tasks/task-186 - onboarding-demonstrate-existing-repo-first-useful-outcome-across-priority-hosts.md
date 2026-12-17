---
id: TASK-186
title: >-
  onboarding: demonstrate existing-repo first useful outcome across priority
  hosts
status: Done
assignee: []
created_date: '2026-12-17T17:25:00Z'
updated_date: '2026-12-17T18:38:00Z'
labels:
  - v2
  - onboarding
  - docs
dependencies:
  - TASK-185
references:
  - https://github.com/ricardowendell/peritia/issues/100
  - https://github.com/ricardowendell/peritia/issues/68
  - https://github.com/ricardowendell/peritia/issues/101
  - https://github.com/ricardowendell/peritia/issues/102
  - docs/guides/getting-started.md
  - docs/product/service-blueprint.md
priority: high
type: feature
ordinal: 186000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: issue #100 (P0 M5 PRODUCT1), agreed V2.15.0 onboarding slice; depends on SPEC-0162/#68 activation evidence. Freeze an existing-repo onboarding protocol comparing current manual symlink baseline with candidate (updated getting-started guide + #68-selected activation method or manual + read-only pre-activation checklist composed from existing commands). Use one frozen synthetic existing-repo task: find-blind-spots on an ambiguous change request, no writes. Priority hosts in order OpenCode, GitHub Copilot CLI, Claude; bounded human-observed live sessions allowed with predeclared model/cost cap and not counted as eval draws. Record total elapsed wall-clock and active human time/steps separately from model/tool wait, manual steps, interventions, errors/recovery, <=5 min hypothesis and every miss; verify existing files preserved, explicit activation authority, reversible uninstall/rollback and upgrade guidance. Evaluate diagnostics through existing command composition only; record whether doctor is justified without implementing it. Update docs/guides/getting-started.md and publish docs/evals/onboarding-adoption.md with measured limitations; no installer, CLI doctor, registry or new runtime. Draft spec: SPEC-0163.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 docs/analysis/onboarding/protocol.md freezes baseline vs candidate, the synthetic existing-repo find-blind-spots task, priority hosts OpenCode -> GitHub Copilot CLI -> Claude, timing/data collection separating wall-clock and active human time from model/tool wait, predeclared live-session cap, preservation/rollback/upgrade checks and existing-command-only diagnostic composition.
- [x] #2 docs/evals/onboarding-adoption.md records per-host journeys with elapsed wall-clock/active time, manual steps, interventions, errors/recovery, <=5 min hypothesis misses, file preservation, explicit activation authority, reversible uninstall/rollback, upgrade guidance and comparison against manual baseline; diagnostics assessment is included and no aggregate speed claim is made.
- [x] #3 docs/guides/getting-started.md provides a reproducible Copilot-prioritized guide (OpenCode -> GitHub Copilot CLI -> Claude) with measured limitations; no installer, doctor CLI, registry or new runtime; bounded sessions stay within predeclared cap and are not eval draws; only declared files change; gates and spec-check pass.
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Delivered SPEC-0163 onboarding journey: frozen protocol and evidence for existing-repo find-blind-spots across OpenCode/Copilot/Claude (Claude live unavailable), 4 live sessions within cap, guide priority order/copy-paste fixes, diagnostics assessment; reviewer APPROVE.
<!-- SECTION:FINAL_SUMMARY:END -->
