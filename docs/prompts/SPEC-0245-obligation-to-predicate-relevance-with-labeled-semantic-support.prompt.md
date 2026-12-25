---
spec: SPEC-0245
spec_sha: 97ec44a2a7362bfcdb7bc647bdf5d44b278562db4b83cef520f642edf1a2f7e0
contract_sha: a112b46333588e9aedcf5ad4ade78f51ae0b72130d97204fcf7b367c8dec06da
---

# Implementation Prompt: SPEC-0245 Obligation-to-predicate relevance with labeled semantic support for #135 S3

## Source Spec

- backlog/tasks/task-270 - architecture-obligation-to-predicate-relevance-with-labeled-semantic-support-for-135-S3.md
- https://github.com/ricardowendell/peritia/issues/135
- docs/analysis/architecture/check-harness-owner-map.md
- src/capabilities/spec/contract.ts
- src/capabilities/evidence/semantic-projection.ts
- src/capabilities/evidence/context/normalize.ts
- src/capabilities/evidence/context/analyze.ts
- src/capabilities/evidence/context/primitives.ts
- src/capabilities/check/plan.ts
- src/capabilities/check/facts.ts

## Requirements

- [required] [OB-1] The implementation MUST add `src/capabilities/check/relevance.ts` as a pure, effect-free strict Node 24 erasable-TypeScript capability module. (source: SPEC-0245 Scope).
- [required] [OB-2] It MUST NOT import `scripts/**`, `src/adapters/**`, `src/cli/**`, any Node built-in (`node:fs`, `node:child_process`, `node:crypto`, etc.) or any package dependency (source: SPEC-0245 Scope).
- [required] [OB-3] and MUST NOT read files, spawn processes, observe the subject, execute checks, use `Date`, timers or randomness. (source: SPEC-0245 Scope).
- [suggested] [OB-4] It MAY import only: `type { Criterion, Obligation }` from `../spec/contract.ts`; `SEMANTIC_SUPPORT_KINDS`, `SEMANTIC_PREDICATE_RESULT_STATES`, `type SemanticSupportKind` and `type SemanticPredicateResultState` from `../evidence/semantic-projection.ts`; `bindingRef`, `compareText`, `isRecord`, `isValidDigest`, `obligationRef`, `predicateRef`, `scopeContainsScopeEntry`, `sanitizeUntrustedText` and `stringOrNull` from `../evidence/context/primitives.ts`; `PREDICATE_OUTCOMES` from `./facts.ts`; `type EvidenceOutcome` from `../evidence/contract.ts`; and type-only `type ApplicabilityStatus` from `./plan.ts` (transitive `node:crypto` through `facts.ts`/`bundle.ts` is accepted, as in S2; direct `node:crypto` import is not). (source: SPEC-0245 Scope).
- [required] [OB-5] `plan.ts`'s `isObligation`/`isCriterion` guards are module-private; `relevance.ts` MUST re-declare equivalent local guards (no `plan.ts` edit), adding only the pinned non-blank obligation-id check, and `relevance.test.ts` pins the same accept/reject cases as `plan.test.ts`. (source: SPEC-0245 Scope).
- [required] [OB-6] The implementation MUST export from `src/capabilities/check/relevance.ts` exactly these runtime values: frozen `RELEVANCE_SUPPORT_KINDS` (the exact existing frozen `SEMANTIC_SUPPORT_KINDS` value/reference `["deterministic","semantic","mixed","none","unknown"]` — never a redefined copy), frozen `RELEVANCE_PREDICATE_STATES` (the exact existing frozen `SEMANTIC_PREDICATE_RESULT_STATES` value/reference — never a redefined copy), frozen `RELEVANCE_BINDING_STATES`, `RELEVANCE_OBLIGATION_STATES`, `RELEVANCE_LOCAL_REASONS`, and `resolveObligationRelevance`. (source: SPEC-0245 Scope).
- [required] [OB-7] The implementation MUST add model-free `node:test` coverage in `src/capabilities/check/relevance.test.ts` (pure module only; no filesystem, subprocess, `.mjs` import or model) covering every rule under **Contract**. (source: SPEC-0245 Scope).
- [required] [OB-8] `npm run --silent lint:code` MUST pass with zero new findings and NO edit to `scripts/lib/fixtures/oxlint-baseline.json`; write type-safe strict code (prefer type predicates over `as`/`!`), and record the expected pass line in Results as SPEC-0244 did. (source: SPEC-0245 Scope).
- [required] [OB-9] The implementation MUST update this spec's Results and `status: implemented` only after all declared gates pass in the worktree. (source: SPEC-0245 Scope).
- [required] [OB-10] Each entry MUST be a plain object satisfying the existing spec-contract `Obligation` shape (non-blank-after-trim `id` string, `modality` in `["MUST NOT","MUST","SHOULD NOT","SHOULD","MAY"]`, string `quote`/`text_digest`, `source {path: string, section: string, line: finite number}`, `authority {kind: "spec", status: string}`, `applicability {condition: string | null, profile: string}`, `verification {criteria: string[]}`). (source: SPEC-0245 Request shape and validation).
- [required] [OB-11] Each entry MUST be a plain object with string `id`, string `text`, string `text_digest` and `source {line: finite number}`. (source: SPEC-0245 Request shape and validation).
- [required] [OB-12] Each entry MUST be a plain object with non-blank-after-trim `check_id` string, `outcome` in the unchanged `PREDICATE_OUTCOMES` (`["pass","fail","unknown","error","not_applicable"]`) and `fact_digest` satisfying the existing `isValidDigest` (`sha256:` + 64 lowercase hex). (source: SPEC-0245 Request shape and validation).
- [required] Only the three declared files may change: this spec, `src/capabilities/check/relevance.ts` and `src/capabilities/check/relevance.test.ts`; no existing test, frozen-hash suite, wrapper script, CLI script, contract, schema, semantic-projection/context/plan/facts module, catalog, glossary, policy, horizon manifest, prompt, fixture, package/lockfile or CI file may change. (source: SPEC-0245 Scope).
- [required] Implement every pinned rule under **Contract** in the spec: exported frozen constants/types, request shape/validation (single ordered `malformed-caller-input` finding), obligation pass-through and duplicate/conflict rules, declaration/predicate resolution (including blank-predicate predicate-set exclusion), candidate binding resolution (confirmation/scope/declaration/obligation eligibility, applicability/evaluated/semantic-only separation), obligation state derivation/summary, findings/ordering/immutability. (source: SPEC-0245 Contract).

## Entities

- [suggested] `src/capabilities/spec/contract.ts` (`Obligation`/`Criterion`), `src/capabilities/evidence/semantic-projection.ts` (`SEMANTIC_SUPPORT_KINDS`, `SEMANTIC_PREDICATE_RESULT_STATES`), `src/capabilities/evidence/context/primitives.ts` (`bindingRef`, `compareText`, `isRecord`, `isValidDigest`, `obligationRef`, `predicateRef`, `scopeContainsScopeEntry`, `sanitizeUntrustedText`, `stringOrNull`), `src/capabilities/evidence/contract.ts` (`EvidenceOutcome`), `src/capabilities/check/facts.ts` (`PREDICATE_OUTCOMES`), `src/capabilities/check/plan.ts` (`ApplicabilityStatus`, private guard accept/reject cases), `src/capabilities/evidence/context/analyze.ts` (`evaluateBindings` rules), `docs/analysis/architecture/check-harness-owner-map.md`, `src/capabilities/check/relevance.ts`, `src/capabilities/check/relevance.test.ts`. (source: SPEC-0245 Prompt Notes Entities).

## Approach

- [suggested] Implement the pure relevance resolver and model-free suite from the pinned Contract; run all declared gates in the worktree; record exact Results and `status: implemented`; commit locally. (source: SPEC-0245 Prompt Notes Approach).

## Structure

- [write] `docs/specs/active/SPEC-0245-obligation-to-predicate-relevance-with-labeled-semantic-support.md` — allowed implementation path.
- [write] `src/capabilities/check/relevance.ts` — allowed implementation path.
- [write] `src/capabilities/check/relevance.test.ts` — allowed implementation path.

## Operations

- [suggested] Step 1 read owner-map GAP-6/S3 and the reused rules; Step 2 implement `relevance.ts` constants/types/resolver; Step 3 implement `relevance.test.ts` covering every Contract rule; Step 4 run all declared gates; Step 5 update Results/status; Step 6 local commit. (source: SPEC-0245 Prompt Notes Operations).

## Norms

- [suggested] conservative unknown handling, no promotion of semantic/mixed/unknown/the five outcomes, deterministic code-unit ordering, exact reuse of existing constants/helpers, no input mutation, no new vocabulary. (source: SPEC-0245 Prompt Notes Norms).

## Safeguards

- [suggested] only three declared files; never edit contracts, semantic projection, context, plan/facts, wrappers, CLI scripts, catalog, spec contract, glossary, policy, horizon, prompts, fixtures, package/lockfile, CI or existing tests; stop and report if a frozen contract change appears required. (source: SPEC-0245 Prompt Notes Safeguards).

## Verification

- [required] AC-1: `src/capabilities/check/relevance.ts` is a pure strict-TS module with only the allowed imports and no Node-built-in/scripts/adapter/CLI/package access (local re-declared obligation/criterion guards; no `plan.ts` edit), exporting the exact frozen relevance constants (`RELEVANCE_SUPPORT_KINDS` strictly equal to `SEMANTIC_SUPPORT_KINDS`, `RELEVANCE_PREDICATE_STATES` strictly equal to `SEMANTIC_PREDICATE_RESULT_STATES`, `RELEVANCE_BINDING_STATES`, `RELEVANCE_OBLIGATION_STATES`, `RELEVANCE_LOCAL_REASONS`) and `resolveObligationRelevance` implementing every Contract rule: request validation, unchanged `Obligation`/`Criterion` pass-through and distinctness, declaration/predicate resolution, confirmation/`confirmedBy`/scope containment eligibility, applicability/evaluated/outcome separation, semantic/mixed/unknown non-promotion, duplicate/conflict handling, findings, summary, ordering, immutability and repeatability. (source: SPEC-0245 AC-1).
- [required] AC-2: `src/capabilities/check/relevance.test.ts` is a model-free `node:test` suite covering confirmed vs unconfirmed bindings, missing/blank `confirmedBy`, exact/prefix scope containment and missing vs malformed spec scope, declaration-unknown/undeclared/conflicting declarations, blank-predicate exclusion from predicate views and blank-predicate binding applicability/reason pinning, semantic-only labeling never promoted even when confirmed, mixed/unknown/none support labeled honestly, unknown applicability/outcome separation across all five `PREDICATE_OUTCOMES`, all-`not-applicable` -> `unsupported`, duplicate identical obligations/declarations/bindings/results collapsed with warnings, conflicting bindings/declarations/obligations/predicate results, unknown obligations including `AcceptanceCriterion` ids never becoming obligations, criteria pass-through distinctness, `undefined`/`null`/non-object request roots and malformed caller inputs with the single ordered `malformed-caller-input` finding, `result_count` and sorted `fact_digests`, the three binding-ref subsets, the exact summary keys, deterministic code-unit ordering, input immutability, repeated-call equality and findings. (source: SPEC-0245 AC-2).
- [required] AC-3: All declared gates pass in the worktree (including zero new `lint:code` findings with no baseline edit); only the three declared files change; wrappers, existing tests, frozen-hash suites, contracts, semantic projection, context, plan/facts, catalog, spec contract, glossary, policy, horizon manifest, prompts, fixtures, package/lockfile and CI stay unchanged. (source: SPEC-0245 AC-3).
- [required] AC-4: This spec carries updated Results and `status: implemented`, and `spec-check` holds against the declared base. (source: SPEC-0245 AC-4).

Done when every acceptance criterion passes, every listed gate is green with only the three declared files changed, and this spec's Results and status are updated.
