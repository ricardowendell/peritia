---
id: TASK-267
title: >-
  architecture: read-only check-harness design, owner map and bounded slice
  queue
status: Done
assignee: []
created_date: '2026-12-24T21:14:00Z'
updated_date: '2026-12-25T03:52:00Z'
labels:
  - v2
  - harness
  - pipeline
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/135
  - https://github.com/ricardowendell/peritia/issues/106
  - scripts/lib/check-catalog.mjs
  - scripts/lib/evidence-adapter.mjs
  - scripts/lib/review-collector.mjs
  - src/capabilities/evidence/contract.ts
  - src/capabilities/evidence/review-gate.ts
  - src/capabilities/evidence/eligibility.ts
  - src/capabilities/evidence/semantic-projection.ts
  - docs/glossary.md
  - docs/analysis/architecture/check-harness-owner-map.md
  - docs/evals/check-harness-design.md
priority: high
type: enhancement
ordinal: 267000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.34.0 #135 read-only design/owner map (SPEC-0242, deferred from #106): inventory existing check-harness-relevant owners (scripts/lib/check-catalog.mjs canonical check declarations, evidence contract/adapters, review collector/review gate/enforcement, eligibility gate, semantic projection, store/bundle/context, assurance/review-ready projections, spec contract Obligation owner, declared pipeline gates) with exact paths/exports/tests/authority boundaries; map #135 concepts to accepted glossary terms without editing the glossary (Obligation confined to spec-contract); produce a verified gap register and confirmed ordered bounded implementation slice queue (candidate SPEC-0243+) with scope/non-goals/dependencies/declared files/reuse targets/CLI-verb decision/verification; docs/evidence only; no code/schema/fixture/policy/authority/horizon change and no live execution/network/model draw.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 docs/analysis/architecture/check-harness-owner-map.md inventories required owners with verified paths/exports/tests/authority boundaries, maps #135 concepts to accepted glossary terms (Obligation confined to spec-contract, glossary unedited) and carries a verified gap register plus confirmed ordered bounded slice queue; docs/evals/check-harness-design.md records pinned inputs, read-only commands/results and limits; declared gates green; only the three declared files change.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-25T03:52:29.199Z

---

Closed: SPEC-0242 merged at 7d9d24c/fd6b5f3 (verified; independent review APPROVE, no findings). Delivered docs/analysis/architecture/check-harness-owner-map.md (pinned baseline, owner inventory with authority boundaries, glossary mapping with F-1..F-6 findings, gap register GAP-1..GAP-9 covering #135 clauses a-i, proposed S1-S4 bounded slice queue with no new CLI verb/contract version in first slice) and docs/evals/check-harness-design.md (pinned inputs, read-only commands/results/counts, limits). Docs/evidence only; glossary, code, horizon untouched. Gates: docs-assurance, catalog, evidence, spec-contract, spec-check, full selftest green. Slice queue awaits separate grooming/human authorization.

---
<!-- COMMENTS:END -->
