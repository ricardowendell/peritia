---
id: TASK-184
title: >-
  docs: make capability discovery and evidence transparency explicit and
  checkable
status: Done
assignee: []
created_date: '2026-12-17T17:25:00Z'
updated_date: '2026-12-17T18:38:00Z'
labels:
  - v2
  - docs
  - product
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/101
  - https://github.com/ricardowendell/peritia/issues/100
  - https://github.com/ricardowendell/peritia/issues/69
  - https://github.com/ricardowendell/peritia/issues/89
  - docs/capabilities.md
  - docs/product/service-blueprint.md
  - docs/glossary.md
priority: high
type: docs
ordinal: 184000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: issue #101 (P0 M5 PRODUCT2), agreed V2.15.0 static transparency slice. Extend existing SPEC-0154 static value sheets in docs/capabilities.md and the service-category map in docs/product/service-blueprint.md; preserve canonical glossary distinctions (Engineering capability, Service category, Host, Evidence maturity) and never use 'offering' as a canonical term. For each Engineering capability expose real interfaces, prerequisites, observable outcome, effect/authority, recovery limitations, availability and evidence maturity (current/historical/stale/inconclusive/absent) with provenance. Keep planned functionality visibly unavailable. Add a model-free claim/inventory check against skills.index.json, docs/cli.md and evidence pages, plus a documented three-need selection walkthrough including an unsupported capability. Host priority order is OpenCode, GitHub Copilot CLI, Claude; no resolver/metadata registry/schema, no new CLI command, no duplicate catalogue. Draft spec: SPEC-0161.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 docs/capabilities.md and the service-category map expose per-Engineering-capability interfaces, prerequisites, observable outcome, effect/authority, recovery limitations, and separate availability/evidence-maturity labels with provenance; Host and Evidence maturity glossary terms are recorded and planned features never appear available.
- [x] #2 A model-free claim/inventory check verifies skill/CLI references, required claim fields, evidence-maturity values and local links against skills.index.json, docs/cli.md and evidence records without adding a registry, schema, runtime dependency or CLI command; host priority order OpenCode -> GitHub Copilot CLI -> Claude is consistent.
- [x] #3 docs/evals/capability-transparency.md records the deterministic check results and a model-free human/agent selection walkthrough for at least three needs including an unsupported capability (effort/errors reported); no paid/model draws; only declared files change; gates and spec-check pass.
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Delivered SPEC-0161 static capability transparency: per-Engineering-capability claim tables with availability/evidence maturity and provenance, README host priority order, model-free claim/inventory check + 8 tests, and four-need selection evidence; reviewer APPROVE.
<!-- SECTION:FINAL_SUMMARY:END -->
