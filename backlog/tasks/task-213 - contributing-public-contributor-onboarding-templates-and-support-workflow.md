---
id: TASK-213
title: 'contributing: public contributor onboarding, templates and support workflow'
status: Done
assignee: []
created_date: '2026-12-18T20:35:00Z'
updated_date: '2026-12-19T01:43:00Z'
labels:
  - v2
  - documentation
  - developer-experience
dependencies:
  - TASK-212
references:
  - https://github.com/ricardowendell/peritia/issues/115
  - https://github.com/ricardowendell/peritia/issues/110
  - https://github.com/ricardowendell/peritia/issues/113
  - https://github.com/ricardowendell/peritia/issues/71
priority: high
type: enhancement
ordinal: 213000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #115 P1 PROD7 (V2.26.0; sequenced after TASK-212 for docs-assurance checks). Reorganize CONTRIBUTING.md around Node24/Git/dev setup, clean-checkout 5-minute path, actual current canonical commands from package/catalog (lint/selftest/typecheck/boundaries/check:catalog/release:check/docs:check/node --test; do not invent nonexistent check:fast/check/test/docs scripts or add deps), test scope/troubleshooting, TDD/characterization/differential tests, strict TS/domain-effect boundaries, contract versioning, public PR steps, separate skill-author/runtime/docs paths; keep detailed eval/PDLC/backlog guide linked not required. Keep AGENTS.md short router separating external contributor path from internal governed workflow (no fabricated backlog/spec/run requirements; substantial architecture/security/contract changes need design discussion/ADR/independent review, not ritual for typo). Add standard .github issue templates (bug with sanitized repro/version/OS/Node/command/exit/effects/regression; feature/architecture proposal problem/consumer/alternatives/constraints/validation/compatibility; docs/feedback; vulnerabilities to SECURITY, no secrets/raw sessions), PR template (problem/scope/behavior/design/compatibility/effects/checks run/current commit/TDD or characterization/known limitations), SUPPORT.md/maintenance expectations appropriate for solo maintainer with no invented SLA/contacts; CODEOWNERS only if real multiple ownership. Record model-free contributor-onboarding evidence/command/link verification/limits. No policy layer/deps/history rewrite/global mutation/tag. Spec: SPEC-0187.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 SPEC-0187 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; CONTRIBUTING/AGENTS/templates/SUPPORT are truthful, reproducible, no invented contacts/SLA, actual commands/catalog/docs links verified.
<!-- AC:END -->
