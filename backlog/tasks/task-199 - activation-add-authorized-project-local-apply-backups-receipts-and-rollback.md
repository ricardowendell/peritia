---
id: TASK-199
title: 'activation: add authorized project-local apply, backups, receipts and rollback'
status: Done
assignee: []
created_date: '2026-12-18T09:24:00Z'
updated_date: '2026-12-18T10:23:00Z'
labels:
  - v2
  - activation
  - apply
  - rollback
  - evidence
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/89
  - https://github.com/ricardowendell/peritia/issues/69
  - https://github.com/ricardowendell/peritia/issues/71
  - docs/glossary.md
  - docs/analysis/profiles/README.md
  - docs/cli.md
priority: high
type: feature
ordinal: 199000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: V2.19.0/installation grilling queued installation continuation and #89/#69 authority/apply remainder. Add explicit authorized project-local activation apply/rollback over the existing Capability profile v1 resolver plan: exact plan digest + --yes approval, project-local native roots only (.opencode/skills, .github/skills, .claude/skills), preimage snapshot/backup before writes, atomic deterministic creates/replace-managed, preserved unmanaged/conflicts, idempotent repeat apply, apply/rollback receipts, drift-refusing rollback restoring prior managed state, safe path containment/refusal of global/per-project escapes, no shell/model/network/global mutation/installer/registry/tarball/runtime dependency. Refresh CLI/profile docs, capabilities/service-blueprint/README/getting-started/transparency claims truthfully and record docs/evals/activation-apply.md evidence. Spec: SPEC-0176.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0176 is implemented, independently reviewed/approved, declared gates/tests pass, and only its declared files change.
<!-- AC:END -->
