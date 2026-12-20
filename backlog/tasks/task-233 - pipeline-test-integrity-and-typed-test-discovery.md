---
id: TASK-233
title: >-
  pipeline: test integrity and typed test discovery
status: To Do
assignee: []
created_date: '2026-12-20T04:10:00Z'
updated_date: '2026-12-20T04:10:00Z'
labels:
  - v2
  - pipeline
  - evals
  - typescript
dependencies: []
priority: high
type: enhancement
ordinal: 233000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #91/#110 (V2.30.0 Wave 1; issue #110 unified model-free harness and #91 boundary/quality ratchets). Wire the two tracked standalone suites currently discovered by no gate (`scripts/check-staleness.test.mjs`, `skills/rust-luminary/scripts/scan.test.mjs`) into package selftest, the pre-commit hook, the CI validate job and the static check catalog (or remove one only with evidenced blocker); add recursive typed test discovery for `src/**/*.test.ts` with quoting/validator support across package selftest, hook, CI and catalog; add a real typed test (`src/kernel/contracts/markdown.test.ts`) and a model-free `scripts/lib/test-integrity.test.mjs` proving discovery is non-vacuous and a deliberately failing typed test exits nonzero (temp fixture only); update the migration-rules guardrail test/doc and catalog docs truthfully. No production/CLI/dependency/policy/schema/history behavior change, no `docs/README.md` edit, no tag. Spec: SPEC-0207.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 #1 SPEC-0207 implemented, independently reviewed/approved, declared gates/tests pass and only declared files change; unwired suites and typed `.test.ts` tests are genuinely discovered and a failing typed test fails the gate with evidence recorded.
<!-- AC:END -->
