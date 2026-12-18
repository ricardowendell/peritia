---
id: TASK-212
title: 'diagrams: baseline architecture diagrams, registry and docs assurance checks'
status: Done
assignee: []
created_date: '2026-12-18T20:35:00Z'
updated_date: '2026-12-18T21:27:00Z'
labels:
  - v2
  - documentation
  - architecture
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/114
  - https://github.com/ricardowendell/peritia/issues/113
  - https://github.com/ricardowendell/peritia/issues/110
  - https://github.com/ricardowendell/peritia/issues/112
priority: high
type: enhancement
ordinal: 212000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #114 P1 PROD6 slice A (V2.26.0). Add canonical diagram D1 product conceptual model (editable SVG with accessible title/desc/text equivalent), D2 C4-style system context and D3 component architecture Mermaid in docs/architecture.md (actual paths/import direction/known legacy exceptions; current-vs-proposed legend; local boundary/no network-model by default; supported hosts), D5 evidence lifecycle Mermaid in contracts/evidence/README.md (obligation/policy->eligible predicate->observed execution->observation/receipt->freshness/relevance/lineage->review/gate, assessment vs enforced gate/authority boundaries); update docs/diagrams/README.md registry with ID/owner/source/current-vs-proposed/underlying model-ADR-test/regeneration/review trigger and README links; correct service-blueprint V2.18/21 drift; add model-free scripts/lib/docs-assurance.mjs + check-docs-assurance.mjs + tests for internal relative links/anchors/image paths, registry/reference drift, SVG well-formedness/accessibility/security(no scripts/external assets), Mermaid structural validity, duplicate/missing canonical sources; add docs:check package script only, wire required validate-job step without continue-on-error, update check-catalog parity/tests/docs; record model-free evidence/render review notes/limits. No new dependencies/docs site/renderer, no architecture/ADR changes/activation code/global mutation/policy/tag; defer D4 context map until after #112/TASK-204 and D6-D11 slices. Spec: SPEC-0186.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0186 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; D1/D2/D3/D5 diagrams + registry + docs:check mandatory CI step/catalog parity/negative fixtures verified model-free, no unsupported claims/new deps.
<!-- AC:END -->
