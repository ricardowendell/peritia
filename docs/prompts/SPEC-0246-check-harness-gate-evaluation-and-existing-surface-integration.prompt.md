---
spec: SPEC-0246
spec_sha: 77ee369ba90bc32d5c8e1882f004a3f82a1454e2d0d05b79f99a5ef3d092b7f5
contract_sha: 86dbd0dc8ad61fc03290332ca740f5b6fc1974e4317871d92f77d5f28f7d071a
---

# Implementation Prompt: SPEC-0246 Check-harness gate evaluation and existing-surface integration for #135 S4

## Source Spec

- backlog/tasks/task-271 - architecture-check-harness-gate-evaluation-and-existing-surface-integration-for-135-S4.md
- https://github.com/ricardowendell/peritia/issues/135
- docs/analysis/architecture/check-harness-owner-map.md
- src/capabilities/check/plan.ts
- src/capabilities/check/facts.ts
- src/capabilities/check/relevance.ts
- src/capabilities/evidence/eligibility.ts
- src/capabilities/evidence/review-gate.ts
- scripts/check-review-gate.mjs
- scripts/lib/check-plan.mjs
- src/adapters/evidence/git-observation.ts

## Requirements

- [required] [OB-1] The implementation MUST add `src/capabilities/check/gate.ts` as a pure, effect-free strict Node 24 erasable-TypeScript capability module. (source: SPEC-0246 Scope).
- [required] [OB-2] It MUST NOT import `scripts/**`, `src/adapters/**`, `src/cli/**`, any Node built-in (`node:fs`, `node:child_process`, etc.) or any package dependency (source: SPEC-0246 Scope).
- [required] [OB-3] and MUST NOT read files, spawn processes, observe the subject, execute checks, use `Date`, timers or randomness. (source: SPEC-0246 Scope).
- [suggested] [OB-4] It MAY import only: `evaluateGate` from `../evidence/eligibility.ts`; `evaluateReviewGate`, `evaluateEnforcedReviewBoundary` and their result types from `../evidence/review-gate.ts`; `PREDICATE_OUTCOMES` and type `ExecutionFact` from `./facts.ts`; and type `CheckPlanResult` from `./plan.ts` (transitive `node:crypto` through `review-gate.ts`/`bundle.ts` is accepted, as in S2/S3; direct `node:crypto` import is not). (source: SPEC-0246 Scope).
- [required] [OB-5] The implementation MUST export from `src/capabilities/check/gate.ts` exactly these runtime values: frozen `CHECK_GATE_DECISIONS`, frozen `CHECK_GATE_MODES`, frozen `CHECK_GATE_LOCAL_REASONS`, and `evaluateCheckGate`; plus the pinned type-only declarations under **Contract**. (source: SPEC-0246 Scope).
- [required] [OB-6] The implementation MUST add model-free `node:test` coverage in `src/capabilities/check/gate.test.ts` (pure module only; no filesystem, subprocess, `.mjs` import or model) covering every rule under **Contract**. (source: SPEC-0246 Scope).
- [required] [OB-7] The implementation MUST add `scripts/lib/check-gate.mjs` as a thin compatibility wrapper (no gate logic, filesystem, subprocess, network or mutation) binding the canonical catalog through `resolveCatalogCheckPlan` and re-exporting the frozen constants and `evaluateCheckGate`, plus model-free `scripts/lib/check-gate.test.mjs` covering the wrapper and the script surface (see **Contract: script surface**). (source: SPEC-0246 Scope).
- [required] [OB-8] The implementation MUST add only the optional `--check-harness <file>` flag and its validation/wiring to `scripts/check-review-gate.mjs`; existing assessment, `--input`, `--packet`, `--stored-packet`, `--enforce`, help phrases, stderr prefixes (source: SPEC-0246 Scope).
- [required] [OB-9] exit codes MUST stay byte-identical, and `bin/peritia.mjs`, `src/cli/**` (source: SPEC-0246 Scope).
- [required] [OB-10] every existing gate/review/evidence contract MUST stay unchanged. (source: SPEC-0246 Scope).
- [required] [OB-11] The implementation MUST update only the `scripts/lib` non-test `.mjs` module count pin in `scripts/lib/typescript-migration-rules.test.mjs` from `40` to `41` (for `scripts/lib/check-gate.mjs`); no other assertion or baseline fixture changes. (source: SPEC-0246 Scope).
- [required] [OB-12] `npm run --silent lint:code` MUST pass with zero new findings and NO edit to `scripts/lib/fixtures/oxlint-baseline.json`; write type-safe strict code (prefer type predicates over `as`/`!`) and record the expected pass line in Results. (source: SPEC-0246 Scope).
- [required] [OB-13] Only the seven declared files may change; the implementation MUST update this spec's Results and `status: implemented` only after all declared gates pass in the worktree. (source: SPEC-0246 Scope).
- [required] [OB-14] `evaluateCheckGate(request: CheckGateRequest): CheckGateResult` with an `unknown`/optional overload; it MUST NOT throw for malformed request structure and local validation (delegated gate owners are relied on fail-closed for their own arbitrary inputs, see Accepted Risks) (source: SPEC-0246 Exported frozen constants and types).
- [required] [OB-15] MUST NOT mutate any input; repeated calls on the same input return deep-equal results. (source: SPEC-0246 Exported frozen constants and types).
- [required] [OB-16] When defined it MUST be a plain object whose keys are a subset of `approved` (boolean), `trusted_producers` (string[] of non-blank strings), `authorized_exceptions` (array, entries arbitrary), `required_checks` (string[] of non-blank strings), `now` (string or null), `approval_required_check_ids` (string[] of non-blank strings), `semantic_authority` (plain object or null). (source: SPEC-0246 Request validation and short-circuits (fail closed)).
- [required] [OB-17] Relevance rules (only when `relevance` is defined and not null; absent/null skips): it MUST be a plain object with a `summary` plain object holding arrays of non-blank strings `deterministic_supported_obligation_ids`, `semantic_supported_obligation_ids`, `mixed_supported_obligation_ids`, `unsupported_obligation_ids`, `ineligible_obligation_ids`, `unknown_obligation_ids`, `conflicting_predicate_ids`, and a `findings` array whose entries are plain objects with `level` in `["error","warning"]`, non-blank string `code`, `obligation_id` string or null, `predicate` string or null and string `message`. (source: SPEC-0246 Plan, facts and relevance component).
- [required] [OB-18] When `evidence` is defined and not null it MUST be a plain object whose keys are a subset of `receipts` (array), `required_predicates` (array), `subject` (string, plain object, null or absent), `policy_digest` (any), `inputs` (any), `approval_required` (boolean); any other key or invalid type adds incomplete reason `{ code: "invalid_evidence_request" }` and skips the call. (source: SPEC-0246 Evidence gate delegation).
- [required] [OB-19] When `review` is defined and not null it MUST be a plain object with exactly the own keys `packet`, `findings`, `verdict` (any values); otherwise add incomplete reason `{ code: "invalid_review_request" }` and skip the call. (source: SPEC-0246 Review gate delegation).
- [required] [OB-20] Harness file validation (`readHarnessRequest`): `JSON.parse` of the file; the root MUST be a plain JSON object whose keys are a subset of `plan`, `plan_request`, `facts`, `relevance`, `evidence`, `review`. (source: SPEC-0246 Script surface `scripts/check-review-gate.mjs`).
- [required] Implement every pinned rule under **Contract** in the spec: exported frozen constants/types, ordered request/mode validation with fail-closed request-level incomplete reasons never dropped, plan/facts/relevance rules (including `missing_relevance`, `(outcome, fact_digest)` conflicts and distinct obligation state codes), evidence and review delegation (assessment/enforcement with `enforcement_without_review` and boundary `missing_authority`), decision/precedence/reason-disclosure mapping and sort/dedup rules, wrapper `evaluateCatalogCheckGate`, `--check-harness` script surface and harness-file validation. (source: SPEC-0246 Contract).
- [required] Only the seven declared files may change: this spec, `src/capabilities/check/gate.ts`, `src/capabilities/check/gate.test.ts`, `scripts/lib/check-gate.mjs`, `scripts/lib/check-gate.test.mjs`, `scripts/check-review-gate.mjs` and `scripts/lib/typescript-migration-rules.test.mjs`; no existing test, frozen-hash suite, contract, schema, eligibility/review-gate/plan/facts/relevance module, `bin/peritia.mjs`, `src/cli`, catalog, glossary, policy, horizon manifest, prompt, fixture, package/lockfile or CI file may change. (source: SPEC-0246 Scope).

## Entities

- [suggested] `src/capabilities/evidence/eligibility.ts` (`evaluateGate`, `GateOptions.subject` type `string | Readonly<Record<string, unknown>> | null | undefined`, reason codes), `src/capabilities/evidence/review-gate.ts` (`evaluateReviewGate`, `evaluateEnforcedReviewBoundary`, `missing_authority` at `:1742-1751`, observation strictness at `:2156-2169`), `src/capabilities/check/plan.ts` (`CheckPlanResult`), `src/capabilities/check/facts.ts` (`PREDICATE_OUTCOMES`, `ExecutionFact`), `src/capabilities/check/relevance.ts` (summary ids/findings), `scripts/lib/check-plan.mjs` (`resolveCatalogCheckPlan`), `scripts/check-review-gate.mjs` (`printResult` semantic_support branch `:483-488`, `observeCurrentFacts`, `readSemanticAuthority`, `readExceptions`), `scripts/lib/typescript-migration-rules.test.mjs:423`, `docs/analysis/architecture/check-harness-owner-map.md`, `src/capabilities/check/gate.ts`, `src/capabilities/check/gate.test.ts`, `scripts/lib/check-gate.mjs`, `scripts/lib/check-gate.test.mjs`. (source: SPEC-0246 Prompt Notes Entities).

## Approach

- [suggested] Implement pure gate orchestration and fused reason/disclosure sorting from the pinned Contract; keep every request-level incomplete reason in the fail-closed decision; use distinct local disclosure/reason codes; add the wrapper and script flag; run all declared gates; update Results and `status: implemented`; commit locally. (source: SPEC-0246 Prompt Notes Approach).

## Structure

- [write] `docs/specs/active/SPEC-0246-check-harness-gate-evaluation-and-existing-surface-integration.md` — allowed implementation path.
- [write] `src/capabilities/check/gate.ts` — allowed implementation path.
- [write] `src/capabilities/check/gate.test.ts` — allowed implementation path.
- [write] `scripts/lib/check-gate.mjs` — allowed implementation path.
- [write] `scripts/lib/check-gate.test.mjs` — allowed implementation path.
- [write] `scripts/check-review-gate.mjs` — allowed implementation path.
- [write] `scripts/lib/typescript-migration-rules.test.mjs` — allowed implementation path.

## Operations

- [suggested] Step 1 read owner-map GAP-7/GAP-8/S4 and the reused owner contracts; Step 2 implement `gate.ts` constants/types/validation/delegation/decision; Step 3 implement `gate.test.ts` covering every Contract rule including each request-level incomplete code; Step 4 add `check-gate.mjs` wrapper and `--check-harness` wiring in `scripts/check-review-gate.mjs`; Step 5 add `check-gate.test.mjs` wrapper/script spawn tests; Step 6 update the `libModules` 40→41 pin; Step 7 run all declared gates; Step 8 update Results/status; Step 9 local commit. (source: SPEC-0246 Prompt Notes Operations).

## Norms

- [suggested] Fail closed, never drop request-level incomplete reasons, keep caller authority separate, never promote semantic/mixed support to deterministic proof, reuse existing gate decisions and renderer without modifying them, deterministic code-unit/JSON-text ordering, immutability, no new vocabulary. (source: SPEC-0246 Prompt Notes Norms).

## Safeguards

- [suggested] Only the seven declared files may change; never edit `evaluateGate`, `evaluateReviewGate`, `evaluateEnforcedReviewBoundary`, review/evidence contracts, plan/facts/relevance, `bin/peritia.mjs`, `src/cli/**`, `git-observation.ts`, catalog, spec contract, glossary, policy, horizon, prompts, fixtures, package/lockfile, CI or `oxlint-baseline.json`; stop and report if a frozen contract change appears required. (source: SPEC-0246 Prompt Notes Safeguards).

## Verification

- [required] AC-1: `src/capabilities/check/gate.ts` is a pure strict-TS module with only the allowed imports and no Node-built-in/scripts/adapter/CLI/package access, exporting the exact frozen `CHECK_GATE_MODES`, `CHECK_GATE_DECISIONS`, `CHECK_GATE_LOCAL_REASONS` (including `enforcement_without_review`, `missing_relevance`, `obligation_ineligible`, `obligation_unknown`, `obligation_unsupported`) and `evaluateCheckGate` implementing every Contract rule: ordered request/mode validation, plan/facts/relevance/evidence/review/observations/authority validation, plan-derived gating with the required∩applicable defensive guard, plan obligations requiring relevance, approval handling, distinct relevance state codes with semantic/mixed support disclosed as `obligation_semantic_support` and never promoted, `(outcome, fact_digest)` conflict rule, evidence `subject` narrowing and delegation to `evaluateGate`, review delegation to `evaluateReviewGate` or `evaluateEnforcedReviewBoundary` with enforcement-without-review refused, request-level incomplete reasons always in the overall decision, precedence, sorted deduped reasons/disclosures, immutability and repeatability. (source: SPEC-0246 AC-1).
- [required] AC-2: `src/capabilities/check/gate.test.ts` is a model-free `node:test` suite covering every Contract rule: all four decisions with exact reason codes; malformed root/unknown key first vs invalid mode precedence (`{mode:"x", bogus:1}` → `malformed_request`); invalid plan (including missing/malformed obligations/criteria), invalid facts, invalid fact element, invalid relevance, invalid evidence request, invalid review request, missing/incomplete observations, invalid authority, each request-level incomplete code producing `incomplete` even with an otherwise passing plan; plan findings error vs warning; plan with `obligations.provided: true` and no relevance, and with an all-empty valid relevance summary → `missing_relevance`; unknown applicability/required status/undeclared check/unknown closure; required∩applicable guard; ignored not-required/not-applicable entries; missing/failed/unknown/error/not-applicable facts; duplicate fact disclosure vs `(outcome, fact_digest)` `conflicting_facts`; approval-required checks with approved false/true; all six relevance obligation states mapped to deterministic (nothing), semantic/mixed disclosure + approval, and distinct `obligation_ineligible`/`obligation_unknown`/`obligation_unsupported`; relevance error findings and conflicting predicate ids; evidence delegation with caller authority/approval and subject accept/reject cases (string, plain object, null/absent, invalid number/array); assessment review delegation and enforcement-only refusals; enforcement missing/incomplete/malformed observations; enforcement without review → `enforcement_without_review`; enforced-boundary delegation with semantic-authority merge and `missing_authority` when absent; precedence across components; sort with non-string primitive keys; dedupe; input immutability and repeated-call deep equality. (source: SPEC-0246 AC-2).
- [required] AC-3: `scripts/lib/check-gate.mjs` is the thin catalog wrapper with `evaluateCatalogCheckGate` (own `plan_request` plain object resolved and overriding any `plan`; `null`/`undefined` treated as absent preserving `plan`; other defined non-plain values drop `plan` → `invalid_plan`; `plan_request` stripped, non-object request pass-through, no throw, no mutation) and re-exports; the pinned `scripts/lib/typescript-migration-rules.test.mjs` count updates from 40 to 41; `scripts/lib/check-gate.test.mjs` covers wrapper and script-level assessment/enforcement JSON/text output and exit codes (assessment 0 for computed allow and deny, 2 for errors; enforcement 0 only allow, 1 otherwise, 2 for errors), text output pinned exactly for a local `obligation_semantic_support` disclosure (no `semantic support:` line and no `undefined`), review-gate semantic-support text unchanged, forbidden harness fields (`mode`, `observations`, `authority`, unknown) rejected with exit 2 and `check-review-gate:` prefix, `--check-harness` mutual exclusivity with `--input`/`--packet`/`--stored-packet`/`--findings`/`--verdict`, enforcement harness without `review` → exit 1 `enforcement_without_review`, with `review` and no `--semantic-authority` → exit 1 `missing_authority`, and fresh observation through the existing adapter. (source: SPEC-0246 AC-3).
- [required] AC-4: `scripts/check-review-gate.mjs` adds only `--check-harness` and its wiring with existing invocations byte-identical, no `bin/peritia.mjs`/`src/cli` change and no new verb; help/USAGE wording keeps every existing pinned phrase. (source: SPEC-0246 AC-4).
- [required] AC-5: All declared gates pass in the worktree (including zero new `lint:code` findings with no baseline edit); only the seven declared files change; contracts, fixtures, catalog, spec contract, eligibility/review-gate, glossary, policy, horizon, prompts, package/lockfile and CI stay unchanged. (source: SPEC-0246 AC-5).
- [required] AC-6: This spec carries updated Results and `status: implemented`, and `spec-check` holds against the declared base. (source: SPEC-0246 AC-6).

Done when every acceptance criterion passes, every listed gate is green with only the seven declared files changed, and this spec's Results and status are updated.
