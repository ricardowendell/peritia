---
id: TASK-200
title: >-
  architecture: inventory evidence schemas, TypeScript typing ownership and
  compatibility policy
status: Done
assignee: []
created_date: '2026-12-18T10:30:00Z'
updated_date: '2026-12-18T11:15:00Z'
labels:
  - v2
  - architecture
  - evidence
  - schema
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/106
  - https://github.com/ricardowendell/peritia/issues/107
  - https://github.com/ricardowendell/peritia/issues/108
  - docs/architecture.md
  - contracts/evidence/README.md
  - contracts/review/README.md
priority: high
type: feature
ordinal: 200000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #106 P0 architecture/schema-typing inventory follow-up from #107 grooming/V2.20 and baseline required by #108. Produce read-only, model-free inventory of all published evidence/contract families (EvidenceReceipt, ReviewPacket/Findings/Verdict/GateDecision, ImplementationContract/Receipt, ExperimentContract, CapabilityProfile v1, SpecContract/DecisionFrontier/domain projection/decision contract/controlled language/bootstrap/eval runs/metrics and other evidence artifacts): repo paths, versions, runtime validator/owner, existing JSON Schema/TS type status, fixtures/golden vectors, effect/trust boundary and compatibility notes; propose target schema/typing/ownership/compatibility policy and exact before/after map with no code/schema migration/adoption/runtime dependency. Docs/evidence/spec only; do not change normative code/contracts. Spec: SPEC-0177.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0177 is implemented, independently reviewed/approved, declared gates/tests pass, and only its declared files change.
<!-- AC:END -->
