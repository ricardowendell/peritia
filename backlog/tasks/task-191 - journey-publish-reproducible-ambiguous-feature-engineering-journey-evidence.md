---
id: TASK-191
title: 'journey: publish reproducible ambiguous-feature engineering journey evidence'
status: Done
assignee: []
created_date: '2026-12-17T20:19:00Z'
updated_date: '2026-12-17T20:57:00Z'
labels:
  - v2
  - evals
  - journey
dependencies:
  - TASK-189
references:
  - https://github.com/ricardowendell/peritia/issues/102
  - https://github.com/ricardowendell/peritia/issues/42
  - https://github.com/ricardowendell/peritia/issues/65
  - docs/evals/evaluation-protocol.md
  - docs/analysis/assurance/protocol.md
priority: high
type: feature
ordinal: 191000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #102 (P1 M0 PRODUCT3), agreed V2.17.0 verified-engineering slice; depends on SPEC-0167/#42 assurance slice and reuses SPEC-0159/#65 evaluation protocol. Freeze one existing-capability journey on a synthetic existing-repo fixture: ambiguous feature request through find-blind-spots -> write-implementation-prompt -> implement-from-prompt/receipt -> review-code, plus lightweight quick-change control to detect ceremony (no mandatory full lifecycle). Arms: matched baseline without Peritia vs hybrid Peritia composition (separate guidance-only/additional check-feedback arms predeclared if needed); same mandatory safeguards/final oracle; pin task/context/model/host/version/budget and held-out acceptance. Independent outcome rubric/metrics: correctness/defects, intent loss, rework, time, tokens, human interventions, verification latency, unnecessary blocking/false blocks, rejected attempts/unknown costs; E0-E4 labels, no aggregate superiority claim. Agreed mode: frozen protocol + reproducible model-free walkthrough evidence (E1, honest limits) with live baseline-vs-Peritia model screens budget-gated/not run; include negative/inconclusive observations. Publish consumer walkthrough guide and update use-case status; no new evaluation system/runner/schema or paid draw. Draft spec: SPEC-0166.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 docs/analysis/journeys/ambiguous-feature.md freezes the full ambiguous-feature journey/rubric, synthetic fixture, matched baseline vs hybrid arm definitions (optional guidance/check-feedback attribution), quick-change ceremony control, pinned provenance/budget/unknown policy, E0-E4 claim boundaries, per-dimension metrics and predeclared stop/promotion rules reusing evaluation-protocol; live model screens explicitly budget-gated.
- [x] #2 docs/evals/ambiguous-feature-journey.md and docs/guides/use-cases/verified-change.md publish a reproducible model-free walkthrough/inputs/commands/results/evidence links for the journey with E1 claim limits, quick-change control, negative/inconclusive findings and unknowns explicit; docs/guides/use-cases/README.md status updated; no aggregate superiority claim or paid draw.
- [x] #3 Only declared journey/evidence/guide/spec files change; no new runner/schema/evaluation system/runtime dependency, no live paid model arm, no policy change beyond horizon activation or tag; check-evidence, capability transparency, lib tests and spec-check pass.
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Delivered SPEC-0166 reproducible ambiguous-feature journey protocol and model-free E1 walkthrough with byte-exact artifacts/use-case guide; reviewer APPROVE after appendix fix.
<!-- SECTION:FINAL_SUMMARY:END -->
