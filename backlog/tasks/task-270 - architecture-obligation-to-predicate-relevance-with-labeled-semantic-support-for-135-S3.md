---
id: TASK-270
title: >-
  architecture: obligation-to-predicate relevance with labeled semantic support
  for #135 S3
status: Done
assignee: []
created_date: '2026-12-25T06:45:00Z'
updated_date: '2026-12-25T08:01:00Z'
labels:
  - v2
  - harness
  - pipeline
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/135
  - docs/analysis/architecture/check-harness-owner-map.md
  - src/capabilities/spec/contract.ts
  - src/capabilities/evidence/semantic-projection.ts
modified_files:
  - src/capabilities/check/relevance.ts
  - src/capabilities/check/relevance.test.ts
priority: high
type: enhancement
ordinal: 270000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.34.0 #135 S3 (SPEC-0245): pure obligation-to-predicate relevance with labeled semantic support. Adds src/capabilities/check/relevance.ts (pure strict TS, no Node built-ins/fs/process/network) and relevance.test.ts producing candidate bindings between spec-contract Obligation definitions and declared checks/S2 predicate results: deterministic bindings require explicit caller confirmation (confirmed/confirmedBy/scope containment semantics reused from evidence context), semantic support stays explicitly labeled via reused semantic-projection support vocabulary and semantic_support_only semantics and never becomes deterministic proof, unknown support is explicit and never promoted, obligations remain distinct from AcceptanceCriterion, predicate outcomes stay separate from binding/applicability state, duplicate/conflicting predicates and bindings are deterministic with findings. No gate decision, execution/observation, CLI verb, wrapper, schema/contract version, glossary/contract/catalog/policy/horizon edit, store, dependency or model/network/paid draw.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 src/capabilities/check/relevance.ts is a pure strict-TS module (no node built-ins, scripts/adapters/CLI/package imports, no fs/process/clock/random/network; only the unchanged spec contract types, evidence semantic-projection support/predicate-state vocabulary and EvidenceOutcome type, context primitive helpers, facts PREDICATE_OUTCOMES and type-only ApplicabilityStatus from plan.ts) exporting frozen relevance constants (RELEVANCE_SUPPORT_KINDS reusing SEMANTIC_SUPPORT_KINDS, RELEVANCE_PREDICATE_STATES reusing SEMANTIC_PREDICATE_RESULT_STATES, RELEVANCE_BINDING_STATES, RELEVANCE_OBLIGATION_STATES, RELEVANCE_LOCAL_REASONS) and resolveObligationRelevance(request) per the spec Contract: obligations/criteria/declarations/predicate_results/candidates/spec_scope validation, deterministic binding evaluation reusing confirmed/confirmedBy/scope containment rules, semantic-only/unknown/mixed support never promoted, undeclared-predicate/unknown-obligation/duplicate/conflicting handling, predicate result views preserving all five outcomes separately, unchanged Obligation/Criterion pass-through, explicit unknown applicability with evaluated:false, deterministic code-unit ordering, findings and summary; repeated calls deep-equal and never mutate inputs.
- [x] #2 src/capabilities/check/relevance.test.ts is a model-free node:test suite (no filesystem, subprocess, .mjs import or model) covering confirmed vs unconfirmed bindings, missing/blank confirmedBy, supplied vs missing spec scope and scope containment (exact and directory-prefix), semantic-support-only label never promoted even when confirmed, mixed/unknown support labeled and ineligible, unknown applicability/outcome separation across all five PREDICATE_OUTCOMES, duplicate identical bindings collapsed with warning, conflicting bindings and conflicting approved predicates, undeclared predicates, unknown obligations including AcceptanceCriterion ids never becoming obligations, criteria pass-through distinctness, malformed caller inputs, deterministic ordering and input immutability, plus every case enumerated in SPEC-0245 AC-2.
- [x] #3 All declared gates pass in the worktree (node --test relevance/plan/facts suites, typecheck, boundaries, lint:code, check-catalog, check-docs-assurance, check-evidence, spec-contract, spec-check against main, full selftest); only the three declared files change (spec, relevance.ts, relevance.test.ts); wrapper scripts, existing tests, contracts, semantic projection, context, plan/facts, catalog, spec contract, glossary, policy, horizon manifest, prompts, fixtures, package/lockfile and CI stay unchanged.
- [x] #4 This spec's Results and status: implemented are updated only after all gates pass, and spec-check holds against the declared base.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-25T08:01:43.828Z

---

Closed SPEC-0245 (#135 S3): implemented in 6714e7b (three declared files; relevance.ts pure resolver 1258 lines, relevance.test.ts 27 tests), independent reviewer APPROVE, pdlc verify/merge passed. Declared gates green (relevance 27/27, plan 25/25, facts 14/14, typecheck, boundaries 198/621, lint:code 85 baseline/0 new/0 stale, catalog, docs-assurance, evidence, spec-contract READY, spec-check holds, selftest exit 0 with 99 typed tests, sensor parity 2/2); exact reuse of SEMANTIC_SUPPORT_KINDS/SEMANTIC_PREDICATE_RESULT_STATES and context primitives; semantic/mixed/unknown non-promotion pinned; no new schema/CLI/wrapper/outcome/store/dependency.

---
<!-- COMMENTS:END -->
