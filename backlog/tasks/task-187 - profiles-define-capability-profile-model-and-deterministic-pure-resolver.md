---
id: TASK-187
title: 'profiles: define capability profile model and deterministic pure resolver'
status: Done
assignee: []
created_date: '2026-12-17T19:05:00Z'
updated_date: '2026-12-17T20:06:00Z'
labels:
  - v2
  - profiles
  - architecture
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/69
  - https://github.com/ricardowendell/peritia/issues/101
  - https://github.com/ricardowendell/peritia/issues/68
  - https://github.com/ricardowendell/peritia/issues/100
  - docs/glossary.md
  - docs/architecture.md
  - docs/analysis/activation/README.md
priority: high
type: feature
ordinal: 187000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #69 (P1 M5 C3-C4) plus #101 stable metadata coordination, agreed V2.16.0 first slice. Define glossary term Capability profile (distinct from bootstrap ProjectProfile, Service category, installed state and authority). Use JSON project profile at .peritia/profile.json (no YAML/parser dependency). Minimal non-mandatory built-in examples built only from existing skills (e.g. core/python/rust); defer research/data profiles and trait engine until consumer evidence. Pure strict TypeScript domain modules under src/capabilities/profiles (ADR-0007) with deterministic resolution/plan: profile resolution, enabled/disabled/manual/required entries, version pins using existing identity metadata without inventing per-skill versions, dependency/conflict/missing/unsupported diagnostics, distinct installed/enabled/discoverable/ready/required, unmanaged file preservation, explicit native project target roots (OpenCode .opencode/skills, GitHub Copilot CLI .github/skills, Claude .claude/skills; priority OpenCode > Copilot > Claude), no cross-host symlink coupling, no global roots, repeat plan idempotent, visibility never disables required gates. Thin read-only entry scripts/capability-profile.mjs reads profile/skills facts and emits deterministic plan JSON/text (0/1/2), no writes/apply/model/network; tests/docs/evidence. No installer/registry/schema engine/runtime dependency/new CLI command (CLI in SPEC-0165). Draft spec: SPEC-0164.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 docs/analysis/profiles/README.md documents .peritia/profile.json format, minimal non-mandatory core/python/rust examples from existing skills, host roots/priority, profile composition/enable/disable/manual/required/pins semantics, installed/enabled/discoverable/ready/required distinctions, visibility vs required gate authority, idempotence and no-global-mutation boundaries.
- [x] #2 Pure strict TypeScript model/builtins/resolver under src/capabilities/profiles produce deterministic resolution/plan with dependency/conflict/missing/unsupported/version-pin diagnostics, unmanaged preservation, repeat-plan idempotence and no IO/process/network/clock; scripts/capability-profile.mjs is a thin read-only entry (exit 0/1/2) with no writes/apply/model; tests cover positive/negative fixtures and real skills.
- [x] #3 docs/evals/capability-profiles.md records commands/results and honest limitations; only declared files change; typecheck, boundaries, lib tests and spec-check pass.
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Delivered SPEC-0164: .peritia/profile.json v1 model, minimal core/python/rust examples, pure strict TS deterministic resolver/planner with distinct states/required gates/native roots/unmanaged preservation/diagnostics/idempotence, thin read-only capability-profile entry, docs/evidence; reviewer APPROVE.
<!-- SECTION:FINAL_SUMMARY:END -->
