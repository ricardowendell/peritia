---
id: TASK-192
title: 'exploration: define exploratory activity contracts and adaptive routing'
status: Done
assignee: []
created_date: '2026-12-17T21:21:00Z'
updated_date: '2026-12-17T22:02:00Z'
labels:
  - v2
  - exploration
  - discovery
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/92
  - https://github.com/ricardowendell/peritia/issues/44
  - https://github.com/ricardowendell/peritia/issues/97
  - docs/glossary.md
  - docs/product/service-blueprint.md
priority: high
type: spike
ordinal: 192000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #92 (P0 M6 EXP1), agreed V2.18.0 exploratory-engineering slice. Compose existing capabilities first (find-blind-spots, groom-backlog, write-implementation-prompt, implement-from-prompt, bootstrap docs/readiness risk overlays) without adding a new skill or runtime code. Define exploratory activity guidance: distinguish prototype (value/usability), PoC (feasibility), spike (uncertainty), experiment (hypothesis), durable work (reliable delivery); activity, durability, risk and evidence rigor independent dimensions; mixed activities allowed; minimal question/scope/criteria/budget/disposition; level 0 quick observation / L1 structured brief+findings / L2 controlled baseline+oracle / L3 held-out/replication/uncertainty when relevant, not mandatory stages; no empty doc scaffolding; preserve intent, ask only blocking questions, explicit unknowns/stop rules; safety/authorization never waived. Publish routing examples and negative fixtures/limitations plus model-free comparison evidence across quick prototype, technical PoC, spike, controlled experiment, durable feature, sensitive prototype (direct prompt vs current composition vs adaptive route; measure time/questions/artifacts/docs model-free; no live paid screen). Update docs/analysis/exploration/routing.md and docs/evals/exploratory-routing.md. Draft spec: SPEC-0169.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 docs/analysis/exploration/routing.md defines minimal exploratory activity contracts/routing using existing capabilities (no new skill/code): prototype/PoC/spike/experiment/durable distinction, independent activity/durability/risk/evidence rigor, L0-L3 optional depth, minimal questions/scope/criteria/budget/disposition, no empty scaffolding, explicit unknowns/stop rules and unchanged safety/authorization.
- [x] #2 Routing examples and negative fixtures cover a quick prototype, technical PoC, spike, controlled experiment, durable feature and sensitive prototype, showing minimal artifacts and distinguishable readiness-to-explore vs readiness-to-ship; docs/evals/exploratory-routing.md records model-free direct/current/adaptive route comparison, time/questions/artifacts/overhead observations and honest limits/negative results without paid/live comparison.
- [x] #3 No new skill, executable code, runner, runtime dependency, paid draw, policy change or tag; only declared docs/evidence/spec files change; relevant gates and spec-check pass.
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Delivered SPEC-0169 exploratory activity contracts/adaptive routing (model-free, existing composition, six scenarios, negative fixtures, honest comparison limits); reviewer APPROVE.
<!-- SECTION:FINAL_SUMMARY:END -->
