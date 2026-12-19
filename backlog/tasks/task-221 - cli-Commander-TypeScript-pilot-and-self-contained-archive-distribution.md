---
id: TASK-221
title: 'cli: Commander TypeScript pilot and self-contained archive distribution'
status: Done
assignee: []
created_date: '2026-12-19T16:16:00Z'
updated_date: '2026-12-19T20:14:00Z'
labels:
  - v2
  - architecture
  - developer-experience
dependencies:
  - TASK-218
  - TASK-220
references:
  - https://github.com/ricardowendell/peritia/issues/122
  - https://github.com/ricardowendell/peritia/issues/71
  - https://github.com/ricardowendell/peritia/issues/91
  - https://github.com/ricardowendell/peritia/issues/111
priority: high
type: enhancement
ordinal: 221000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #122 P0 ARCH7 slices 2-3 (V2.28.0; depends TASK-218 rules + TASK-220 ADR-0011). Implement the bounded Commander TypeScript pilot confined to src/cli for the representative read-only capability list|show|doctor family with a native util.parseArgs/static-registry control; thin bin/peritia.mjs launcher delegation preserving exact frozen CLI contract outputs/help/usage/exit/stdout/stderr/no-child/argv/direct-script parity (no uncontrolled help or process.exit; use exitOverride/configureOutput or equivalent; no domain policy/filesystem effects in parser callbacks; no duplicate command registry in bin). Admit the one exact pinned runtime dependency per ADR-0011 (package.json dependencies + package-lock integrity; verify version/license/Node/vulnerability limits/provenance), enforce CLI-only Commander imports in .dependency-cruiser.mjs and pure/CLI dependency direction. Update deterministic Node-builtins archive allowlist/required files/manifest/verification/tests to include only exact Commander runtime closure + LICENSE/provenance/checksum; keep dev deps excluded; update consumer smoke + tests to prove clean checkout after npm ci and extracted archive run offline/isolated HOME without npm/network/global tools and preserve standalone skills. Update truthful runtime-dependency/distribution claims in README/CONTRIBUTING/SECURITY/docs/security/threat-model/docs/guides/release-archive/docs/architecture/docs/cli/docs/evals/check-catalog/check-catalog code+tests. Add pilot/native comparison tests and docs/evals/cli-commander-pilot.md exact commands/results/limits/measurements cold startup/archive bytes/owned code/dependency footprint/observed-vs-unverified platform limits, rollback. No full command-family migration/flags UX drift/new package scripts/CI workflow/policy/activation/schema changes/paid draw/tag. Spec: SPEC-0195.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0195 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; Commander pilot matches frozen CLI contract with native control, archive/clean-checkout offline smoke and truthful docs/security/manifest verified; full migration deferred.
<!-- AC:END -->
