---
id: TASK-252
title: >-
  architecture: refresh contract/schema inventory, semantic delta and APSD #32
  handoff
status: To Do
assignee: []
created_date: '2026-12-23T12:58:00Z'
updated_date: '2026-12-23T13:10:00Z'
labels:
  - v2
  - architecture
  - evidence
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/106
  - https://github.com/ricardowendell/peritia/issues/121
  - https://github.com/ricardowendell/apsd/issues/32
  - docs/analysis/architecture/schema-typing-inventory.md
priority: high
type: enhancement
ordinal: 252000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.33.0 Phase 1A read-only refresh under #106/#121: refresh the Peritia contract/schema/TypeScript inventory at a pinned current main revision, produce a tiered schema/strict-type target matrix with explicit deferrals, a source/revision-linked semantic delta register and glossary candidates preserving existing accepted terms, and a Peritia-native APSD #32 handoff section with pinned revision, source/test paths, existing fixtures and regeneration references. Docs/evidence only; no code/schema/dependency/authority/APS D repository change, no interchange envelope/fields in Peritia payloads and no conformance claim.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 SPEC-0226 is implemented, independently reviewed/approved, declared gates pass, and only the declared files change.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-23T13:10:40.941Z

---

V2.33.0 Phase 1A grooming (SPEC-0226): refreshed contract/schema/TypeScript inventory at a pinned revision, tiered schema/strict-type matrix with explicit deferrals, source/revision-linked semantic delta register and glossary candidates preserving accepted terms, and Peritia-only APSD #32 handoff (APSD owns cross-project fixture manifest/PR #55/#32; no APSD repo edit/interchange schema/conformance claim). Spec status ready; spec-contract readiness 0 findings (6 AC/24 obligations); independent spec review APPROVE after review-fix clarifications; pdlc groom consistent; horizon V2.33.0 active.

---
<!-- COMMENTS:END -->
