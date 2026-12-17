---
id: TASK-194
title: 'exploration: define artifact disposition and explicit promotion protocol'
status: Done
assignee: []
created_date: '2026-12-17T21:21:00Z'
updated_date: '2026-12-17T22:02:00Z'
labels:
  - v2
  - exploration
  - governance
dependencies:
  - TASK-192
references:
  - https://github.com/ricardowendell/peritia/issues/94
  - https://github.com/ricardowendell/peritia/issues/92
  - https://github.com/ricardowendell/peritia/issues/39
  - https://github.com/ricardowendell/peritia/issues/52
  - docs/analysis/gates/gate-evolution.md
  - docs/evals/evaluation-protocol.md
priority: high
type: spike
ordinal: 194000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #94 (P1 M6 EXP3), agreed V2.18.0 exploratory-engineering slice; depends on SPEC-0169/#92. Deliver protocol + model-free fixtures/evidence only (no new skill/engine/duplicate lifecycle store). Define exploration disposition choices discard/iterate/retain evidence/promote with scope, owner, rationale and provenance; reuse #39 implementation receipts and #52 gate lifecycle/risk-based gates; separate reusable knowledge, fixtures, contracts, code and temporary resources; proportional inventory of debt/dependencies/licenses/security/missing tests/assumptions/operational gaps; promotion requires explicit authorization and durable readiness, may rewrite rather than adopt prototype; preserve rejected findings; cleanup only approved paths/resources, no implicit merge/production access. Demonstrate disposable prototype discard with retained findings, iteration, evidence-only retention and an explicitly approved durable slice; reject unauthorized promotion, stale artifacts, omitted obligations, unresolved critical risks and destructive cleanup; produce actionable minimal promotion plan linked to original evidence and existing spec workflow proving durable gates still apply. Docs/analysis/exploration/disposition.md and docs/evals/exploration-disposition.md. Draft spec: SPEC-0171.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 docs/analysis/exploration/disposition.md defines discard/iterate/retain-evidence/promote with scope/owner/rationale/provenance, reuse of receipts and gate lifecycle/risk controls, proportional debt/security/license/test/operation inventory, explicit promotion authorization and durable readiness/rewrite path, rejected-finding preservation, approved-path-only cleanup and minimal promotion plan linked to evidence/spec workflow with no duplicate lifecycle store.
- [x] #2 docs/evals/exploration-disposition.md records model-free fixtures/evidence for discard with retained findings, iteration, evidence-only retention and explicitly approved durable slice/minimal promotion plan; rejection cases for unauthorized promotion/stale artifacts/omitted obligations/unresolved critical risks/destructive cleanup and proof durable gates still apply; negative/inconclusive/unknown limits explicit.
- [x] #3 No new skill, executable code, engine, runtime dependency, automatic promotion, merge/production access, paid draw or tag; only declared docs/evidence/spec files change; evidence audit/lib tests/spec-check pass.
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Delivered SPEC-0171 exploration disposition/promotion protocol and model-free fixtures/rejections/durable-gate evidence; reviewer APPROVE.
<!-- SECTION:FINAL_SUMMARY:END -->
