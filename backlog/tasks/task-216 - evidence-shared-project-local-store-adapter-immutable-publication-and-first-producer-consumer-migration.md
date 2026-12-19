---
id: TASK-216
title: >-
  evidence: shared project-local store adapter, immutable publication and first
  producer/consumer migration
status: Done
assignee: []
created_date: '2026-12-19T10:43:00Z'
updated_date: '2026-12-19T12:35:00Z'
labels:
  - v2
  - evidence
  - developer-experience
dependencies:
  - TASK-215
references:
  - https://github.com/ricardowendell/peritia/issues/117
  - https://github.com/ricardowendell/peritia/issues/112
  - https://github.com/ricardowendell/peritia/issues/116
  - https://github.com/ricardowendell/peritia/issues/114
priority: high
type: enhancement
ordinal: 216000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #117 EV1 slices 2-5 (P0; V2.27.0; depends TASK-215). Implement thin shared pure/effect project-local evidence store adapter over the ADR (put/get/list/resolve as proven; deterministic root resolution; managed operational state excluded from subject observation without excluding relevant ignored policy/deps/fixtures preserving #107 negative fixtures; Git tracking/ignore plan with explicit approval idempotent preserving existing rules). Versioned immutable publication with atomic no-clobber writes, exact-byte vs canonical digest distinction, same-ID/different-content conflict, bounded reads, missing/corrupt/refusals, explicit incomplete runs, concurrent writers/interruption/crash recovery, permissions/ENOSPC/size limits, symlink/traversal/unmanaged protection; filesystem authoritative, no index/CAS/DB unless measured need; no trust uplift. Migrate one real deterministic evidence/review producer and one existing consumer (e.g. review-packet producer + review-gate consumer, exact pair selected from SPEC-0189 inventory and documented) with explicit opt-in flags preserving default stdout/exit/docs/legacy/standalone/no-store behavior; one implementation-to-review journey writes only approved paths. Scripted dry-run inventory/cleanup/migration protect pinned/referenced/active/unmanaged records; explicit approval for mutation; no auto-GC/deletes; docs/guide/evidence, threat-model reconciliation, D5 update, measured overhead per #116. Spec: SPEC-0190.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0190 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; adapter/publication/journey/lifecycle temp-fixture matrix verified model-free with no trust uplift/global mutation/paid draw.
<!-- AC:END -->
