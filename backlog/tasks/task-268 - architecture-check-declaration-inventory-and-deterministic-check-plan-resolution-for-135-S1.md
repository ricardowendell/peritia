---
id: TASK-268
title: >-
  architecture: check declaration inventory and deterministic check-plan
  resolution for #135 S1
status: Done
assignee: []
created_date: '2026-12-25T03:58:00Z'
updated_date: '2026-12-25T05:05:00Z'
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
- [x] #1 src/capabilities/check/plan.ts is a pure strict-TS resolver (no I/O/process/clock/randomness, no scripts import) exposing frozen status constants, types and resolveCheckPlan(request) that deterministically returns entries sorted by id separating availability (declared|undeclared|invalid), applicability (applicable|not-applicable|unknown), required_status (required|not-required|unknown), caller-only authority, conservative closure (known changed-inputs vs unknown full-subject-or-fresh-execution), argv/effect/timeout/owner/prerequisites and sorted summary ids/findings; Obligation/Criterion imported type-only from spec/contract.ts and passed through unchanged and distinct.
- [x] #2 scripts/lib/check-plan.mjs is a thin compatibility wrapper re-exporting the pure module plus resolveCatalogCheckPlan(request) that feeds CHECKS/PROFILES/EFFECT_CLASSES and uses argvFor(entry, profile) as the only profile-argv resolver; src/capabilities/check/plan.test.ts and scripts/lib/check-plan.test.mjs are model-free node:test suites covering availability/applicability/required/authority separation, unknown applicability never optional, precedence, conservative unknown closure, deterministic order/repeatability/immutability, obligation/criterion distinctness, canonical catalog coverage and argvFor override reuse; no live check execution.
- [x] #3 Declared gates pass in the worktree (node --test on both new tests, typecheck, boundaries, lint:code, check-catalog, check-docs-assurance, full selftest, spec-contract and spec-check against main); only the five declared files change; catalog, glossary, policy, horizon, prompts, fixtures and existing contracts stay unchanged; spec Results updated and status: implemented only after gates pass.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-25T05:05:38.711Z

---

Closed: SPEC-0243 merged at 40445f9 (verified; independent review APPROVE, no blocking findings). Delivered src/capabilities/check/plan.ts (pure strict-TS check declaration inventory and deterministic resolver: five frozen constants, availability/applicability/required-status separation, caller-only authority, conservative closure, pass-through Obligation/Criterion distinct and unchanged), src/capabilities/check/plan.test.ts (25 model-free tests), scripts/lib/check-plan.mjs (thin catalog wrapper over CHECKS/PROFILES/EFFECT_CLASSES using argvFor as the only profile-argv resolver), scripts/lib/check-plan.test.mjs (7 wrapper tests incl. ci override reuse and non-mutation), scripts/lib/typescript-migration-rules.test.mjs (only libModules.length 39 -> 40). Scope amended at 450dd93 to declare the wrapper-count ratchet file (six declared files). Results updated and status: implemented. Gates: plan.test.ts 25/25, check-plan.test.mjs 7/7, typecheck, boundaries 196 modules/610 deps/0, lint:code 85 baseline/72 files 0 new 0 stale, check-catalog 20/4/8, check-docs-assurance, check-evidence, spec-contract READY, spec-check holds, full selftest 998 pass 0 fail. No catalog/glossary/policy/horizon/schema/CLI-verb change; no check execution or observation in this slice.

---
<!-- COMMENTS:END -->
