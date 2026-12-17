---
id: TASK-189
title: 'assurance: deliver bounded architecture and documentation assurance slice'
status: Done
assignee: []
created_date: '2026-12-17T20:18:00Z'
updated_date: '2026-12-17T20:57:00Z'
labels:
  - v2
  - assurance
  - architecture
  - docs
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/42
  - https://github.com/ricardowendell/peritia/issues/102
  - https://github.com/ricardowendell/peritia/issues/52
  - docs/architecture.md
  - .dependency-cruiser.mjs
  - docs/evals/architecture-boundaries.md
priority: high
type: feature
ordinal: 189000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #42 (P1 M6/M9) with #102/#52 coordination, agreed V2.17.0 verified-engineering first slice. Evolve existing audit-code-quality and audit-docs skills/practices only (no new engine/schema/runtime dependency or generic policy framework): define read-only ArchitectureFacts/DebtRegister and DocumentationClaimSet/DriftReport boundaries using existing outputs. Pilot one accepted constraint with provenance/scope/existing tool binding: Peritia dependency-cruiser kernel-inward-only (or documented accepted invariant from ADR-0008/docs/architecture.md and .dependency-cruiser.mjs), with healthy/violating/irrelevant-change probes/cases, exact edge/rule actionable finding, corrective recheck and fresh evidence at review. Docs drift covers stale claim vs intentional evolution vs future intent with false-positive future-doc case. Distinguish missing/stale/error evidence as unknown, read-only findings, no overall score. Compare false positives, evidence completeness/rework and cost/latency vs review-only baseline using existing tools; no paid eval draws/installer/apply/policy mutation. Draft spec: SPEC-0167.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Audit skills/docs clearly separate ArchitectureFacts/DebtRegister and DocumentationClaimSet/DriftReport read-only outputs with accepted-constraint provenance/scope/tool binding, exact actionable edge/rule or stale-claim finding, future-intent filtering, missing/stale/error unknown handling, no overall score and no judgment-as-rule.
- [x] #2 docs/analysis/assurance/protocol.md and docs/evals/architecture-assurance.md record the frozen pilot protocol and evidence on a healthy, violating and irrelevant-change case plus stale-claim and false-positive future-doc case, using the existing dependency-cruiser boundary gate/audit tools, with detection timing/latency, false positives, evidence completeness/rework comparison vs review-only baseline and honest limitations; only skills/docs/evidence/spec change and gates/spec-check pass.
- [x] #3 No new engine/schema/runtime dependency, document scanner, generic rule framework, automatic policy promotion, paid/model evaluator or release tag is created.
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Delivered SPEC-0167 bounded architecture/docs assurance slice: audit skill boundaries, frozen kernel-inward-only protocol/evidence with healthy/violating/irrelevant/stale/future probes and review-only limits; reviewer APPROVE.
<!-- SECTION:FINAL_SUMMARY:END -->
