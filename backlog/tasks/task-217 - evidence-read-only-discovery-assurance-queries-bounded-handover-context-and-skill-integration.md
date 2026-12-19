---
id: TASK-217
title: >-
  evidence: read-only discovery, assurance queries, bounded handover context and
  skill integration
status: Done
assignee: []
created_date: '2026-12-19T10:43:00Z'
updated_date: '2026-12-19T14:00:00Z'
labels:
  - v2
  - evidence
  - developer-experience
dependencies:
  - TASK-216
references:
  - https://github.com/ricardowendell/peritia/issues/118
  - https://github.com/ricardowendell/peritia/issues/117
  - https://github.com/ricardowendell/peritia/issues/112
  - https://github.com/ricardowendell/peritia/issues/114
  - https://github.com/ricardowendell/peritia/issues/116
priority: high
type: enhancement
ordinal: 217000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #118 EV2 (P0; V2.27.0; depends TASK-216). Add read-only discovery/assurance queries and bounded handover context over the project-local evidence store via pure strict-TS projection + shared effect composition reusing existing validation/contextual assessment/ADR-0009 rules. Additive `peritia evidence` read-only verbs (status/list/show/explain/pending/context — reconcile existing evidence run/audit and current interfaces; no generic query DSL/new runner) with deterministic JSON/Markdown, stable IDs/kinds/versions/subject/policy/producer/run/spec/check/lineage ordering, explicit limits/truncation and exit diagnostics; read-only/no-store/no implicit check execution, missing/invalid explicit, worktree/subject scoping, no authoritative mutable index. Distinguish execution status/predicate/freshness/applicability/integrity/provenance/authorization; historical valid != currently eligible; unknown closure -> full subject/fresh run; pending obligations from existing AC/OB/REASONS/approved bindings with manual confirmed binding first slice and no invented requirements/authorization; bounded task/spec context preserving required unknowns under truncation, no raw logs/sensitive source/arbitrary instructions, artifact Markdown untrusted. Integrate implementation/review skills via shared public API/CLI keeping standalone/manual paths and independent reviewer reobservation; negative fixtures stale-after-edit/changed policy/required predicate/unrelated green/forged/removed artifact/lineage/unknown applicability/unsupported version/cross-worktree/expired exception/malicious Markdown/oversized truncated; one interrupted-resumed consumer story + before/after measurements under #116 protocol; CLI/consumer guide/analysis/evidence/D5 notes. No DB/vector/graph/daemon/network/LLM verdict/embeddings/new runtime dep/mandatory runtime/paid draw. Spec: SPEC-0191.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0191 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; read-only queries/context/skill integration/negative fixtures/resumption measurements verified model-free with no false verification or enforced allow.
<!-- AC:END -->
