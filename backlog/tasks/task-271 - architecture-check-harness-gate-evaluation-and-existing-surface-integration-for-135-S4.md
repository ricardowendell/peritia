---
id: TASK-271
title: >-
  architecture: check-harness gate evaluation and existing-surface integration
  for #135 S4
status: Done
assignee: []
created_date: '2026-12-25T09:30:00Z'
updated_date: '2026-12-25T09:06:00Z'
labels:
  - v2
  - harness
  - pipeline
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/135
  - docs/analysis/architecture/check-harness-owner-map.md
  - src/capabilities/check/plan.ts
  - src/capabilities/check/facts.ts
  - src/capabilities/check/relevance.ts
  - src/capabilities/evidence/eligibility.ts
  - src/capabilities/evidence/review-gate.ts
  - scripts/check-review-gate.mjs
modified_files:
  - src/capabilities/check/gate.ts
  - src/capabilities/check/gate.test.ts
  - scripts/lib/check-gate.mjs
  - scripts/lib/check-gate.test.mjs
  - scripts/check-review-gate.mjs
  - scripts/lib/typescript-migration-rules.test.mjs
priority: high
type: enhancement
ordinal: 271000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.34.0 #135 S4 (SPEC-0246): check-harness gate evaluation and existing-surface integration. Adds the pure strict-TS gate orchestrator src/capabilities/check/gate.ts (plus gate.test.ts) over S1's resolved CheckPlanResult, S2's ExecutionFact predicate outcomes and S3's RelevanceResult, reusing the existing evaluateGate / evaluateReviewGate / evaluateEnforcedReviewBoundary decisions without widening their contracts: local plan/fact/relevance reasons (unknown applicability, unknown required status, undeclared checks, unknown closure, plan-declared obligations without relevance incl. missing_relevance, missing/failed/unknown/error/not-applicable facts, conflicting (outcome, fact_digest) facts, approval-required checks, distinct obligation_ineligible/obligation_unknown/obligation_unsupported states, semantic/mixed support disclosed as obligation_semantic_support and requiring approval, relevance errors) combine with every request-level incomplete reason and the delegated evidence and assessment/enforcement review gates under deny > incomplete > requires_approval > allow precedence; caller authority is supplied separately and never read from plan/facts/relevance/review inputs; enforcement requires an independently observed complete observation snapshot and a review request (enforcement_without_review otherwise) and never treats packet claims as observations. Adds the thin scripts/lib/check-gate.mjs catalog wrapper and model-free check-gate.test.mjs, and exposes the gate through the existing scripts/check-review-gate.mjs surface with one optional --check-harness <file> flag in both assessment (exit 0 computed) and enforcement (exit 0 only allow, 1 otherwise, 2 errors) modes while leaving every existing path byte-identical. No new CLI verb, contract/schema version, renderer, store, dependency, model/network/paid draw, glossary/catalog/policy/horizon edit or #135 closure claim.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 src/capabilities/check/gate.ts is a pure strict-TS module (no node:fs/child_process/process/Date/timers/random/network, no scripts/adapters/CLI/package imports; may import evaluateGate from ../evidence/eligibility.ts and evaluateReviewGate/evaluateEnforcedReviewBoundary from ../evidence/review-gate.ts, PREDICATE_OUTCOMES/ExecutionFact from ./facts.ts and CheckPlanResult from ./plan.ts, with transitive node:crypto through review-gate/bundle accepted) exporting frozen CHECK_GATE_DECISIONS, CHECK_GATE_MODES, CHECK_GATE_LOCAL_REASONS and evaluateCheckGate(request) implementing every Contract rule: request/mode/plan/facts/relevance/evidence/review/observations/authority validation, plan-derived required-applicable defensive gating, plan obligations requiring relevance (missing_relevance), approval-required handling, distinct relevance state codes (obligation_ineligible/obligation_unknown/obligation_unsupported) with semantic/mixed support disclosed as obligation_semantic_support and never promoted to deterministic proof, (outcome, fact_digest) conflict rule, evidence subject narrowing and delegation to evaluateGate, review delegation to evaluateReviewGate (assessment) or evaluateEnforcedReviewBoundary (enforcement with caller-supplied observations, merged semantic/authority object, enforcement_without_review refused), every request-level incomplete reason entering the overall decision, deny > incomplete > requires_approval > allow precedence, sorted deduped reasons/disclosures, immutability and deterministic repeatability.
- [x] #2 src/capabilities/check/gate.test.ts is a model-free node:test suite (pure module only; no fs/subprocess/module loading/model) covering every Contract rule: allow/deny/incomplete/requires_approval with exact reason codes, malformed root/unknown key before invalid mode, invalid plan (including obligations/criteria), invalid facts/fact element/relevance/evidence request/review request/authority, each request-level incomplete code forcing incomplete, plan findings error vs warning, plan obligations with no relevance, unknown applicability/required status/undeclared check/unknown closure, required-applicable intersection and ignored not-required/not-applicable entries, missing/failed/unknown/error/not-applicable facts, duplicate facts disclosure vs (outcome, fact_digest) conflicting_facts, approval_required_check_ids with approved false/true, all six relevance obligation states with distinct ineligible/unknown/unsupported codes and semantic/mixed obligation_semantic_support disclosure + requires_approval with approved false/true, relevance error findings and conflicting predicate ids, evidence delegation passing caller authority/approval with subject accept/reject cases, review assessment delegation and enforcement-only refusals, enforcement missing/incomplete/malformed observations, enforcement_without_review, enforced boundary delegation with semantic_authority merge and missing_authority when absent, precedence across multiple components, non-string sort keys, sorted reasons/disclosures, input immutability and repeated-call deep equality.
- [x] #3 scripts/lib/check-gate.mjs is a thin wrapper (no gate logic, fs, subprocess, network or mutation) re-exporting CHECK_GATE_DECISIONS, CHECK_GATE_MODES, CHECK_GATE_LOCAL_REASONS, evaluateCheckGate and exporting evaluateCatalogCheckGate(request): own plan_request that is a plain object resolves through resolveCatalogCheckPlan and overrides any request.plan; null/undefined plan_request is treated as absent (key stripped, supplied plan preserved); any other defined non-plain plan_request strips plan_request and drops any plan so evaluateCheckGate returns invalid_plan; without plan_request it delegates unchanged; non-object requests pass through unchanged; no throw and no mutation; scripts/lib/check-gate.test.mjs is a model-free node:test suite covering constants, catalog override of plan_request over request.plan, plan_request absent pass-through, non-object request, and script-level spawns of scripts/check-review-gate.mjs --check-harness in assessment (JSON decision allow/deny and text output lines, exit 0 for computed deny/allow, exit 2 for malformed JSON/unknown field/forbidden authority/observations/mode with check-review-gate: stderr prefix) and enforcement (exit 0 allow, exit 1 non-allow, exit 2 errors, forbidden request fields refused, fresh observation via --repo/--base/--head/--spec/--checks, enforcement harness without review gives exit 1 enforcement_without_review, review harness without --semantic-authority gives exit 1 missing_authority, semantic authority/required-check/trusted-producer/exception/now supplied only via existing flags).
- [x] #4 scripts/check-review-gate.mjs adds only the optional --check-harness <file> flag and its request validation/observation wiring; existing assessment, --input, --packet, --stored-packet, --enforce, help-USAGE pinned phrases, stderr prefixes and exit codes remain byte-identical; no bin/peritia.mjs, src/cli/evidence-registry.ts or new verb change; the harness file accepts only plan, plan_request, facts, relevance, evidence, review keys (rejecting mode/observations/authority and any unknown key with exit 2), assessment builds authority only from --trusted-producer/--authorized-exception/--now and passes mode assessment, enforcement reads --semantic-authority, observes via existing observeCurrentFacts and passes mode enforcement with authority {trusted_producers, authorized_exceptions, required_checks, now, semantic_authority}; assessment prints via existing printResult and exits 0, enforcement exits 0 only allow else 1, errors prefix check-review-gate: and exit 2; --check-harness mutually exclusive with --input/--packet/--stored-packet/--findings/--verdict and assessment still rejects enforce-only flags.
- [x] #5 scripts/lib/typescript-migration-rules.test.mjs updates only the scripts/lib non-test .mjs module count pin from 40 to 41 for scripts/lib/check-gate.mjs; all declared gates pass in the worktree (gate, plan, facts, relevance, check-gate, check-plan, review-integration, cli, typescript-migration-rules, implementation-schema-parity suites, typecheck, boundaries, lint:code with zero new findings and no baseline edit, check-catalog, check-docs-assurance, check-evidence, spec-contract, spec-check against main, full selftest); only the seven declared files change (spec, gate.ts, gate.test.ts, check-gate.mjs, check-gate.test.mjs, check-review-gate.mjs, typescript-migration-rules.test.mjs); contracts, fixtures, catalog, spec contract, eligibility/review-gate, glossary, policy, horizon, prompts, package/lockfile, permissions/CI, bin/peritia.mjs and src/cli stay unchanged.
- [x] #6 This spec's Results and status: implemented are updated only after all gates pass.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->

created: 2026-12-25T09:06:22.827Z

---

Closed SPEC-0246 (#135 S4): implemented in 6b0f25b (seven declared files; gate.ts pure orchestrator, gate.test.ts 23 tests, check-gate.mjs wrapper, check-gate.test.mjs 5 tests, --check-harness wiring in check-review-gate.mjs, libModules 40->41 pin, Results/status). Independent reviewer APPROVE; pdlc review/verify/merge passed. Declared gates green (gate 23/23, plan/facts/relevance 66/66, check-gate 5/5, check-plan 7/7, review-integration 10/10, cli 33/33, typescript-migration-rules 8/8, implementation-schema-parity 8/8, typecheck, boundaries 200/629, lint:code 85 baseline/0 new/0 stale, catalog, docs-assurance, evidence, spec-contract READY, spec-check holds, selftest exit 0). Reviewer non-blocking notes recorded: enforcement path clears informational collection_reasons on a complete fresh observation before the gate's strict pre-check (disclosed in Results; Contract wording reconciliation remains a follow-up) and lazy --check-harness import preserves the existing CLI import closure. No new CLI verb, contract/schema, renderer, store, dependency or #135 closure claim.

---
<!-- COMMENTS:END -->
