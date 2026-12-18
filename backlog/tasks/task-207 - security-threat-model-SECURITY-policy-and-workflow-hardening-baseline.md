---
id: TASK-207
title: 'security: threat model, SECURITY policy and workflow hardening baseline'
status: Done
assignee: []
created_date: '2026-12-18T13:57:00Z'
updated_date: '2026-12-18T14:32:00Z'
labels:
  - v2
  - security
  - ci
  - architecture
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/111
  - https://github.com/ricardowendell/peritia/issues/110
  - https://github.com/ricardowendell/peritia/issues/106
priority: high
type: enhancement
ordinal: 207000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #111 P0 M5 PROD3 first bounded slice (V2.24.0). Document threat model/trust boundary/risk register (assets, actors, entrypoints, ADR-0009 authority, same-user race/TOCTOU limits, #117-#119 publication constraints) in docs/security/threat-model.md; publish SECURITY.md with honest support versions aligned to pending #71 and verified disclosure route only (no invented contacts/admin claims); harden .github/workflows/skills.yml with explicit minimal permissions, immutable SHA-pinned actions with readable comments, fork-safe no-secret/no-pull_request_target handling; inventory the 4 dev deps/lockfile and document supply-chain/license/advisory/update policy without new deps or unverified scanner claims; add model-free workflow-security tests/check and update SPEC-0180 catalog parity if a new check/entry is wired. No runtime/dev dependencies, admin/ruleset/security-setting changes, new CI jobs requiring credentials/scanners, PKI/sandbox claims, Dependabot/CodeQL automation, policy change, paid draw or tag. Spec: SPEC-0181.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0181 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; threat model/SECURITY.md/workflow hardening/supply-chain baseline documented with honest limits and verified by negative tests.
<!-- AC:END -->
