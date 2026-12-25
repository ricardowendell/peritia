---
spec: SPEC-0244
spec_sha: 08dc9885ae3e9eac2fbd711540a2512ff96c32532a8017814c571d3598ac7bbb
contract_sha: 59c2353f5361c7cc55b192e2be5e0119dadb58182c05bb388c9d5f347cab63cd
---

# Implementation Prompt: SPEC-0244 Bounded check observation/execution facts and named predicate outcomes for #135 S2

## Source Spec

- backlog/tasks/task-269 - architecture-bounded-check-observation-execution-facts-and-named-predicate-outcomes-for-135-S2.md
- https://github.com/ricardowendell/peritia/issues/135
- docs/analysis/architecture/check-harness-owner-map.md
- docs/analysis/evidence/collector-boundary.md
- src/adapters/evidence/git-observation.ts
- src/capabilities/evidence/contract.ts
- src/capabilities/evidence/eligibility.ts
- src/capabilities/evidence/review-gate.ts
- src/capabilities/evidence/bundle.ts

## Requirements

- [required] [OB-1] The implementation MUST add `src/capabilities/check/facts.ts` as a pure, effect-free strict Node 24 erasable-TypeScript capability module. (source: SPEC-0244 Scope).
- [required] [OB-2] It MUST NOT import `scripts/**`, `src/adapters/**`, `src/cli/**`, any Node built-in (`node:fs`, `node:child_process`, `node:crypto`, etc.) or any package dependency (source: SPEC-0244 Scope).
- [required] [OB-3] and MUST NOT read files, spawn processes, observe the subject, execute checks, use `Date`, timers or randomness. (source: SPEC-0244 Scope).
- [suggested] [OB-4] It MAY import `OUTCOMES`, `EVIDENCE_BASES` and the `EvidenceOutcome`/`EvidenceBasis` types from `../evidence/contract.ts` (without modifying or redefining them) and `exactBytesDigestOf`/`canonicalJsonDigestOf` from `../evidence/bundle.ts` (reusing bundle exact-bytes/canonical-JSON digests; no schema or store change). (source: SPEC-0244 Scope).
- [required] [OB-5] The implementation MUST extend `src/adapters/evidence/git-observation.ts` (the only child-process/effect owner; no new adapter or second child-process owner) with the closed descriptor fields and behavior pinned under **Contract** below. (source: SPEC-0244 Scope).
- [required] [OB-6] `src/adapters/evidence/filesystem-io.ts`, `src/capabilities/evidence/contract.ts`, `eligibility.ts`, `review-gate.ts`, `bundle.ts`, `store.ts`, `scripts/lib/review-collector.mjs`, `scripts/review-packet.mjs`, `scripts/check-review-gate.mjs` and all frozen fixtures MUST stay unchanged. (source: SPEC-0244 Scope).
- [required] [OB-7] The implementation MUST add model-free `node:test` suites in `src/capabilities/check/facts.test.ts` (pure module only; no filesystem, subprocess or `.mjs` import) and extend `scripts/lib/review-collector.test.mjs` (temp Git fixtures following the existing `makeRepo`/`nodeCheck` patterns) covering every rule under **Contract**, including missing vs unreadable, symlink/gitlink/ignored policies, shell refusal, timeout/output bounds, environment allowlist, approval refusal, isolation refusal, exit-code oracle default/custom, identity unknown-vs-observed, mutation re-observation limit, compatibility rejection of stale/mismatched/legacy receipts, accepted-basis rejection, outcome separation and not-executed reasons. (source: SPEC-0244 Scope).
- [suggested] [OB-8] The existing assertions that pin `environment_identity_unknown` for an executed check and the non-sandbox disclosure MAY be updated only where the new observed identity or reason set replaces them; all unaffected assertions stay. (source: SPEC-0244 Scope).
- [required] [OB-9] The implementation MUST update `docs/analysis/evidence/collector-boundary.md` so its boundary, environment/approval/isolation policy, identity, oracle, fact/artifact reference, reuse compatibility, consumer-visible `facts` disclosure (observed host `tool.resolved_path` as only host-specific path, digests only for environment values, no artifact content or store/bundle write) and non-sandbox statements match the implemented behavior exactly. (source: SPEC-0244 Scope).
- [required] [OB-10] The implementation MUST NOT change any other file; only the eleven declared files may change. (source: SPEC-0244 Scope).
- [required] [OB-11] The implementation MUST update this spec's Results and `status: implemented` only after all declared gates pass in the worktree. (source: SPEC-0244 Scope).
- [required] [OB-12] The module MUST export these frozen constants and types/values (no schema version, contract version or CLI mapping): (source: SPEC-0244 Pure facts helper (`src/capabilities/check/facts.ts`)).
- [required] [OB-13] `normalizeOracle(value?: unknown): OracleDeclaration`: `undefined` returns the frozen default; otherwise input MUST be a plain object with exact keys `kind` and `accepted_exit_codes`, `kind === "exit_codes"`, `accepted_exit_codes` a non-empty array of unique integers `0..255`; returns a deep-frozen declaration with codes sorted ascending (code-unit). (source: SPEC-0244 Pure facts helper (`src/capabilities/check/facts.ts`)).

## Entities

- [suggested] `src/adapters/evidence/git-observation.ts`, `filesystem-io.ts`, `src/capabilities/check/facts.ts`, `src/capabilities/check/facts.test.ts`, `src/capabilities/evidence/{contract,eligibility,review-gate,bundle}.ts`, `scripts/lib/review-collector.test.mjs`, `docs/analysis/evidence/collector-boundary.md`, `docs/analysis/architecture/check-harness-owner-map.md`. (source: SPEC-0244 Prompt Notes Entities).

## Approach

- [suggested] implement pure facts helper and tests; extend descriptor normalization and adapter execution/reuse/facts/closure; update boundary doc and collector/integration tests; update frozen hash pins; run all declared gates in the worktree; record exact Results and `status: implemented`; commit locally. (source: SPEC-0244 Prompt Notes Approach).

## Structure

- [write] `docs/specs/active/SPEC-0244-bounded-check-observation-execution-facts-and-named-predicate-outcomes.md` — allowed implementation path.
- [write] `src/capabilities/check/facts.ts` — allowed implementation path.
- [write] `src/capabilities/check/facts.test.ts` — allowed implementation path.
- [write] `src/adapters/evidence/git-observation.ts` — allowed implementation path.
- [write] `scripts/lib/review-collector.test.mjs` — allowed implementation path.
- [write] `docs/analysis/evidence/collector-boundary.md` — allowed implementation path.
- [write] `scripts/lib/review-integration.test.mjs` — allowed implementation path.
- [write] `scripts/lib/assurance-domain-typed.test.mjs` — allowed implementation path.
- [write] `scripts/lib/implementation-schema-parity.test.mjs` — allowed implementation path.
- [write] `scripts/lib/review-schema-parity.test.mjs` — allowed implementation path.
- [write] `scripts/lib/implementation-contract-typed.test.mjs` — allowed implementation path.

## Operations

- [suggested] Step 1 read owner-map GAP-3/4/5, collector and boundary doc; Step 2 pure facts helper + tests; Step 3 adapter normalization/context/execution/oracle/facts/reuse/closure; Step 4 boundary doc + temp-Git adapter tests + approval-refusal integration assertion; Step 5 update frozen hash pins to fixed point + gates + Results/status; Step 6 local commit. (source: SPEC-0244 Prompt Notes Operations).

## Norms

- [suggested] fail closed on unknown identity, no silent outcome conflation, no sandbox claim, deterministic code-unit sorting, frozen schemas untouched, explicit reason codes, honest boundary documentation. (source: SPEC-0244 Prompt Notes Norms).

## Safeguards

- [suggested] only eleven declared files (four frozen-hash suites update only the collector/integration/mutual hash pins; integration suite updates only the approval-refusal assertion); never edit contracts, eligibility, review-gate, bundle, store, wrappers, CLI scripts, catalog, spec contract, glossary, policy, horizon, package/lockfile, CI, prompts or fixtures; stop and report if a frozen schema change appears required. (source: SPEC-0244 Prompt Notes Safeguards).

## Verification

- [required] AC-1: `src/capabilities/check/facts.ts` is a pure strict-TS module with no Node-built-in/scripts/adapter/CLI/dependency import, reusing the unchanged `OUTCOMES`/`EVIDENCE_BASES` and bundle exact-bytes/canonical-JSON digests, exporting the frozen oracle/environment/tool/input/isolation/artifact/fact constants and helpers per **Contract**, including `normalizeOracle`, `formatOracleAssertions`, `evaluateExitOracle`, `environmentIdentity`, `toolIdentity`, `inputIdentity`, `artifactReference`, `receiptIdentityInputs`, deep-frozen `createExecutionFact` and `receiptCompatibility`; `facts.test.ts` is model-free and covers determinism/order, default and custom oracle, five-outcome separation, artifact digests/bytes, immutability, undeclared vs observed identity, compatibility accept/reject cases (accepted basis, unknown identity, missing/mismatched inputs, identity fields) with no filesystem/subprocess. (source: SPEC-0244 AC-1).
- [required] AC-2: `src/adapters/evidence/git-observation.ts` validates the closed optional descriptor fields (`env_allowlist`, `oracle`, `isolation`, `dependency_paths`, `input_paths`) and `approved`, passes exactly the allowlisted environment in allowlist mode and inherits explicitly in inherit mode, observes environment/tool/dependency/input identity, applies the declared exit-code oracle, enforces runtime approval and isolation-unavailable refusals with `incomplete` status and no fabricated receipt/outcome, records `descriptor_input_missing|unreadable|unverified` failures without execution, emits observed closure identity fields and reason/disclosure codes, returns deep-frozen deterministic `collection.facts` with exact-bytes artifact references, and reuses receipts only when `receiptCompatibility` accepts subject/policy/base-inputs + tool/oracle/environment/isolation/dependency/input identity and accepted evidence basis; unrelated descriptor/fixture/ignored/symlink/gitlink/no- shell/timeout/output/re-observation semantics and frozen packet/receipt schemas stay unchanged. (source: SPEC-0244 AC-2).
- [required] AC-3: `scripts/lib/review-collector.test.mjs` stays model-free with temp Git fixtures exercising missing vs unreadable, symlink/gitlink/ignored policies, shell refusal, timeout/output bounds, environment allowlist and inheritance disclosure, approval refusal and granted execution, isolation refusal, custom/default oracle outcomes, identity unknown-vs-observed, mutation re-observation limit, stale/policy/identity/basis compatibility rejection and fresh re-execution, not-executed reasons with no sixth outcome, `collection.facts` artifact refs/digests and closure codes; `docs/analysis/evidence/collector-boundary.md` accurately documents all new semantics and limits (including no sandbox/change-and-restore). (source: SPEC-0244 AC-3).
- [required] AC-4: All declared gates pass in the worktree; only the eleven declared files change (the four frozen-hash suites update only the collector/integration/ mutual hash pins; the integration suite updates only the approval-refusal assertion); `contract.ts`, `eligibility.ts`, `review-gate.ts`, `bundle.ts`, `store.ts`, `filesystem-io.ts`, wrappers, CLI scripts, catalog, spec contract, glossary, policy, horizon manifest, prompts, fixtures, package/lockfile, CI and existing contracts stay unchanged. (source: SPEC-0244 AC-4).
- [required] AC-5: This spec carries updated Results and `status: implemented`, and `spec-check` holds against the declared base. (source: SPEC-0244 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the eleven declared files changed, and this spec's Results and status are updated.
