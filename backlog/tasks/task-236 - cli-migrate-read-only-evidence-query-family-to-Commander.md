---
id: TASK-236
title: >-
  cli: migrate read-only evidence query family to Commander
status: To Do
assignee: []
created_date: '2026-12-20T04:10:00Z'
updated_date: '2026-12-20T04:10:00Z'
labels:
  - v2
  - architecture
  - evidence
  - cli
  - typescript
dependencies:
  - TASK-234
priority: high
type: enhancement
ordinal: 236000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #122 remaining CLI family slices (V2.30.0 Wave 3; depends TASK-234 evidence context stabilization). Migrate the read-only evidence query family (`peritia evidence status|list|show|explain|pending|context`, keeping `evidence run|audit` forwarding and the full evidence noun behavior) to Commander-owned typed definitions/handlers under `src/cli/**` following the capability pilot pattern, with thin `bin/peritia.mjs` routing and no Commander imports outside `src/cli/`. Preserve the frozen `cli-contract-v1` fixture exactly (digest unchanged, all evidence help/error/parity/golden/prototype/no-child/path/comma/`--` cases identical); add model-free typed/pure tests and a native control; document explicit retirement criteria for the capability pilot's transitional wrapping (`allowUnknownOption`/`allowExcessArguments`, fallback forwarding, `validateCapabilityShowSyntax`/frozen-string handling) without retiring them yet; update release-archive required-file metadata, CLI/architecture/diagram-sync docs and evidence with exact commands/results/limits. No new verbs/options/behavior/dependency/package/CI/policy/schema/history change, no `docs/README.md` edit, no tag. Spec: SPEC-0209.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 #1 SPEC-0209 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; the evidence family is Commander-owned with frozen contract parity preserved and explicit pilot retirement criteria documented.
<!-- AC:END -->
