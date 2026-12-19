---
id: TASK-218
title: 'architecture: TypeScript migration rules and boundary ratchet baseline'
status: Done
assignee: []
created_date: '2026-12-19T16:16:00Z'
updated_date: '2026-12-19T18:18:00Z'
labels:
  - v2
  - architecture
  - developer-experience
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/91
  - https://github.com/ricardowendell/peritia/issues/112
  - https://github.com/ricardowendell/peritia/issues/122
  - https://github.com/ricardowendell/peritia/issues/120
priority: high
type: enhancement
ordinal: 218000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #91 P0 ARCH2 first bounded slice (V2.28.0). Establish normative TypeScript migration/architecture code rules and baseline without bulk conversion or new runtime dependency: inventory maintained TS src modules vs legacy .mjs, compatibility wrappers, portable skill scripts, frozen evals/fixtures/generated surfaces and known boundary debt/CI gates (typecheck already required in skills.yml and catalog; dependency-cruiser kernel/eval/cycle/skill rules with explicit exceptions). Publish docs/analysis/architecture/typescript-migration-rules.md: new shared domain/adapters/CLI strict Node 24 native erasable TS by default; migrate a coherent slice when touched, keep legacy entry wrappers/export/output/exit parity; no bundler/build step/second runtime; pure/effect/eval-lab/portable-skill boundaries; no unchecked any/as/non-null escapes/ts-ignore for new typed code; exception classes; strict tsconfig/typecheck/test discovery/native TS execution; Biome/lint-format deferred per SPEC-0153 unless separate evidence; property/mutation #123 and coverage deferred. Add executable model-free guardrail/fixture test proving tsconfig/CI/catalog/boundary rules, valid/invalid TS positive/negative typecheck and native Node 24 TS execution, no real-repo writes. Update docs/architecture.md and CONTRIBUTING.md links/checklist; record docs/evals/typescript-migration-rules.md exact commands/results/limits/inventory. No source migration, new gate/policy/dependency/lockfile/package/CI change, bulk format, paid draw or tag. Spec: SPEC-0192.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0192 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; rules/inventory/guardrail fixtures factual and enforceable with no new dependency/policy or source migration.
<!-- AC:END -->
