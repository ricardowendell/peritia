---
id: TASK-215
title: >-
  evidence: lifecycle inventory, project-local store ADR and deterministic root
  contract
status: Done
assignee: []
created_date: '2026-12-19T10:43:00Z'
updated_date: '2026-12-19T11:32:00Z'
labels:
  - v2
  - evidence
  - architecture
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/117
  - https://github.com/ricardowendell/peritia/issues/118
  - https://github.com/ricardowendell/peritia/issues/112
  - https://github.com/ricardowendell/peritia/issues/114
priority: high
type: enhancement
ordinal: 215000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #117 EV1 slice 1 (P0; V2.27.0). Inventory current producers/consumers of evidence artifacts (eval runs, activation state, review packets/gates, implementation receipts, experiments, bootstrap observations, docs citations) with paths, schemas/versions, authority/trust, sensitivity, lifecycle, explicit output flags and compatibility; reproduce a fixture and honestly note actual external consumer inventory unavailable. Record accepted ADR decisions for a project-local `.peritia/evidence` layout (tracked profile config vs ignored operational evidence/reports/state/cache; project docs remain authored knowledge), exact-path migration and Git tracking/ignore policy, immutability/digest domain/authority (persistence never uplifts trust per ADR-0009), retention/security/recovery and alternatives (no DB/daemon/network/new deps). Add pure deterministic strict TypeScript store contract/root/scope/path policy module and fixtures/tests (nested cwd, explicit project, non-Git, worktree, nested repo/submodule isolation, whitespace, symlink/traversal, unmanaged targets; read-only/no-store behavior; purity/determinism). No store writes/migration/CLI behavior changes yet. Spec: SPEC-0189.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0189 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; inventory/ADR/root contract truthful model-free with no writes/new deps/paid draw.
<!-- AC:END -->
