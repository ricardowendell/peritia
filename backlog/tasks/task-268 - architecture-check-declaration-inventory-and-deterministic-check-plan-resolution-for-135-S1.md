---
id: TASK-268
title: >-
  architecture: check declaration inventory and deterministic check-plan
  resolution for #135 S1
status: To Do
assignee: []
created_date: '2026-12-25T03:58:00Z'
labels:
  - v2
  - harness
  - pipeline
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/135
  - docs/analysis/architecture/check-harness-owner-map.md
  - scripts/lib/check-catalog.mjs
  - src/capabilities/spec/contract.ts
modified_files:
  - src/capabilities/check/plan.ts
  - src/capabilities/check/plan.test.ts
  - scripts/lib/check-plan.mjs
  - scripts/lib/check-plan.test.mjs
priority: high
type: enhancement
ordinal: 268000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.34.0 #135 S1 (SPEC-0243): pure check declaration inventory and deterministic check-plan resolution. Consumes canonical declarations from scripts/lib/check-catalog.mjs plus explicit caller inputs (activity/profile, policy, risk, diff, input dependencies) and returns a deterministic plan separating declared availability, applicability, required status and authority; unknown applicability stays explicit (never silently optional); unknown input closure conservatively requires the full subject or fresh execution; Obligation stays the spec/contract.ts term with Criterion kept distinct. No execution/observation, no gate/CLI verb, no schema/contract version, no new store/dependency, no catalog/glossary edit.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 src/capabilities/check/plan.ts is a pure strict-TS resolver (no I/O/process/clock/randomness, no scripts import) exposing frozen status constants, types and resolveCheckPlan(request) that deterministically returns entries sorted by id separating availability (declared|undeclared|invalid), applicability (applicable|not-applicable|unknown), required_status (required|not-required|unknown), caller-only authority, conservative closure (known changed-inputs vs unknown full-subject-or-fresh-execution), argv/effect/timeout/owner/prerequisites and sorted summary ids/findings; Obligation/Criterion imported type-only from spec/contract.ts and passed through unchanged and distinct.
- [ ] #2 scripts/lib/check-plan.mjs is a thin compatibility wrapper re-exporting the pure module plus resolveCatalogCheckPlan(request) that feeds CHECKS/PROFILES/EFFECT_CLASSES and uses argvFor(entry, profile) as the only profile-argv resolver; src/capabilities/check/plan.test.ts and scripts/lib/check-plan.test.mjs are model-free node:test suites covering availability/applicability/required/authority separation, unknown applicability never optional, precedence, conservative unknown closure, deterministic order/repeatability/immutability, obligation/criterion distinctness, canonical catalog coverage and argvFor override reuse; no live check execution.
- [ ] #3 Declared gates pass in the worktree (node --test on both new tests, typecheck, boundaries, lint:code, check-catalog, check-docs-assurance, full selftest, spec-contract and spec-check against main); only the five declared files change; catalog, glossary, policy, horizon, prompts, fixtures and existing contracts stay unchanged; spec Results updated and status: implemented only after gates pass.
<!-- AC:END -->
