---
id: TASK-201
title: >-
  architecture: evaluate schema tooling and commodity libraries against
  evidence/review contracts
status: Done
assignee: []
created_date: '2026-12-18T10:30:00Z'
updated_date: '2026-12-18T12:25:00Z'
labels:
  - v2
  - architecture
  - evidence
  - schema
  - spike
dependencies:
  - TASK-200
references:
  - https://github.com/ricardowendell/peritia/issues/108
  - https://github.com/ricardowendell/peritia/issues/106
  - https://github.com/ricardowendell/peritia/issues/107
  - docs/architecture.md
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
priority: high
type: spike
ordinal: 201000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #108 P0/M5 ARCH4 spike, depends on #106 SPEC-0177 inventory. Perform reproducible model-free A/B/C comparison on frozen EvidenceReceipt and small ReviewPacket fixtures: A current JSON Schema + handwritten JS/TS validators; B JSON Schema-first generated TS types + Ajv 2020-12; C TypeBox inferred types/emitted schema + Ajv; plus canonical JSON vs RFC 8785 JCS golden vectors and independent implementation check. Record exact candidate versions/licenses/footprint/import closure/startup/throughput/owned LOC/diagnostics/limitations, isolated temp installs without modifying repo dependencies, no coercion/remote schema fetch/dynamic code from untrusted sources, no adoption/runtime dependency/schema change/policy/tag. Produce decision matrix and draft ADR recommendation; defer optional fast-check/Commander/mdast/Execa/Biome mini-spikes. Docs/fixtures/evidence/spec only. Spec: SPEC-0178.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0178 is implemented, independently reviewed/approved, declared gates/tests pass, and only its declared files change.
<!-- AC:END -->
