---
id: TASK-269
title: >-
  architecture: bounded check observation/execution facts and named predicate
  outcomes for #135 S2
status: Done
assignee: []
created_date: '2026-12-25T05:26:00Z'
updated_date: '2026-12-25T06:34:00Z'
labels:
  - v2
  - harness
  - pipeline
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/135
  - docs/analysis/architecture/check-harness-owner-map.md
  - src/adapters/evidence/git-observation.ts
  - src/capabilities/evidence/contract.ts
modified_files:
  - src/capabilities/check/facts.ts
  - src/capabilities/check/facts.test.ts
  - src/adapters/evidence/git-observation.ts
  - scripts/lib/review-collector.test.mjs
  - docs/analysis/evidence/collector-boundary.md
priority: high
type: enhancement
ordinal: 269000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.34.0 #135 S2 (SPEC-0244): bounded check observation/execution facts and named predicate outcomes. Extends the existing git-observation effect owner with an explicit per-descriptor environment allowlist, runtime approval enforcement, explicit isolation policy (none or required-unavailable, never a sandbox), observed environment/dependency/tool identity, a known per-check exit-code oracle, immutable execution facts/artifact references, separate preservation of the five existing outcomes plus explicit not-executed reasons through existing incomplete/reason mechanisms, and compatibility-based receipt reuse (tool/oracle/environment/inputs/accepted evidence basis). Adds a pure strict-TS facts helper for identity normalization, oracle evaluation, immutable fact creation and receipt compatibility. No new effect adapter, CLI verb, schema/contract version, outcome value, store, dependency, catalog/glossary/policy edit, gate decision or network/model/paid draw.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 src/capabilities/check/facts.ts is a pure strict-TS module (no fs/process/time/random/scripts/adapters access; only the unchanged contract/bundle helpers) exporting the unchanged five PREDICATE_OUTCOMES (no skipped sixth outcome), oracle/isolation/environment/not-executed/reuse-rejection constants, UNDECLARED_INPUT_IDENTITY, normalizeOracle, formatOracleAssertions, evaluateExitOracle, environmentIdentity, toolIdentity, inputIdentity, artifactReference, receiptIdentityInputs, deep-frozen createExecutionFact with exact-bytes artifact references and receiptCompatibility; facts.test.ts covers identity determinism/order, oracle default/custom, five-outcome separation, compatibility accept/reject (accepted basis, unknown identity, missing/mismatched inputs, identity fields) and immutability with no filesystem/subprocess.
- [x] #2 src/adapters/evidence/git-observation.ts (the only child-process owner) supports optional descriptor env_allowlist/oracle/isolation/dependency_paths/input_paths plus approved with closed validation, spawns descriptors with exactly the allowlisted effective environment (or explicit inherited disclosure), observes environment/tool/dependency/input identity and descriptor input failures without execution, enforces isolation-unavailable and approval-required-not-granted refusals without fabricating receipts or a sixth outcome, applies the declared exit-code oracle, records observed closure identity fields and reason codes, emits deep-frozen collection.facts with artifact refs, and reuses existing receipts only when receiptCompatibility holds (subject/policy/base inputs + tool/oracle/environment/isolation/dependency/input identity and accepted evidence basis); existing validateReceipt reason codes and frozen packet/receipt schemas stay unchanged; review-collector.test.mjs updates the pinned unknown-identity assertions and covers all new behavior with model-free temp Git fixtures; collector-boundary.md reflects the new semantics accurately.
- [x] #3 All declared gates pass in the worktree (node --test on facts.test.ts and review-collector.test.mjs, typecheck, boundaries, lint:code, check-catalog, check-docs-assurance, check-evidence, spec-contract, spec-check against main, full selftest); only the eleven declared files change (four frozen-hash suites update only authorized collector/integration/mutual pins; review-integration.test.mjs updates only the approval-refusal expectation); catalog, spec contract, eligibility/review-gate, glossary, policy, horizon, prompts, fixtures, package/lockfile and CI stay unchanged; spec Results and status: implemented are updated only after gates pass.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-25T06:35:02.915Z

---

Closed SPEC-0244 (#135 S2): implemented in 7e0d32f (11 declared files; scope amendments c9ecad9 and c4c53a4 added the pinned-suite mutual hash pins and the approval-refusal integration expectation), independent reviewer APPROVE, pdlc verify/merge passed. Declared gates and full selftest green (facts 14/14, collector 34/34, typecheck, boundaries 197/615, lint:code 85/85 baseline, catalog, docs-assurance, evidence, spec-contract, spec-check, selftest 1759 pass); review-gate approval-refusal now honestly reports incomplete with approval_required_not_granted; no new schema/CLI/outcome/store/dependency.

---
<!-- COMMENTS:END -->
