---
spec: SPEC-0233
spec_sha: 1b96782fbf32a9262bc016ecb1b8045ff60e5e0ead7c4472c855eeedf4d996d2
contract_sha: 75ab2ba01b92ebb7aa017e37ea199ec9e91dad93ec1d1924743c19e4fc3da10f
---

# Implementation Prompt: SPEC-0233 Read-only Tier 2 strict-TypeScript contract and parity audit

## Source Spec

- backlog/tasks/task-258 - architecture-read-only-Tier-2-strict-TypeScript-contract-and-parity-audit.md
- https://github.com/ricardowendell/peritia/issues/106
- https://github.com/ricardowendell/peritia/issues/121
- docs/decisions/ADR-0016-strict-typescript-target-for-maintained-runtime.md
- docs/decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md
- docs/analysis/architecture/contract-semantic-refresh.md
- docs/analysis/architecture/typescript-target-proposal.md
- docs/analysis/architecture/typescript-migration-rules.md
- docs/architecture.md
- docs/pipeline.md
- scripts/lib/evidence-contract-typed.test.mjs
- scripts/lib/implementation-schema-parity.test.mjs
- scripts/lib/review-schema-parity.test.mjs

## Requirements

- [required] [OB-1] The implementation MUST pin this read-only audit to an exact current `main` base commit and record Node/TypeScript/tool versions and the exact observed commands/results used to inspect source, tests and fixtures (source: SPEC-0233 OB-1).
- [required] [OB-2] it MUST NOT run paid/model/network draws or mutate repository/runtime behavior. (source: SPEC-0233 OB-2).
- [required] [OB-3] The audit MUST enumerate every ADR-0017 Tier 2 family: `F5 ExperimentContract`, `F6 CapabilityProfile/resolver/discovery/first-run`, `F7 activation backup/receipt/journal/lock`, `F8 SpecContract/readiness`, `F10 DecisionFrontier`, `F11 DomainProjection`, `F12 DecisionContract`/`CorrectionProposal`/read-only replay, `F17 Evidence store/query/context`, `F18 Assurance/review-ready projections`, `F19 Validation-layer/canonical identity`, `F20d tdd-signature`. (source: SPEC-0233 OB-3).
- [required] [OB-4] In addition it MUST examine `ReviewGateDecision` as the ADR-0017 F3 exception retained as a runtime-only strict-TS/runtime contract, not as a Tier 2 family; its lack of a formal JSON Schema is not itself a gap. (source: SPEC-0233 OB-4).
- [required] [OB-5] For each audited family the analysis MUST record: family id/name; actual artifact/owner paths and current language/type owner form (strict TS owner, strict TS re-exported through legacy wrapper, or legacy `.mjs`); published schema/version status; documented strict-TS/runtime contract and exported types status; parity/golden/negative/compatibility test paths, test names and observed counts/cases; fixture paths/hash or immutability status where applicable; authority/trust boundary and historical exception; and an explicit disposition `satisfied` or `gap` (closed set; any unverified item is `gap` with its reason/citation attempt) and the exact missing evidence for a gap. (source: SPEC-0233 OB-5).
- [required] [OB-6] The analysis MUST verify claims against actual files and executed read-only commands/tests rather than copying the historical matrix; where the matrix is stale, record the current observed state with exact `file:line`/test citations and state what changed. (source: SPEC-0233 OB-6).
- [required] [OB-7] It MUST NOT invent citations, counts, test names, gaps or conformance claims; unverified items stay explicit `unknown`/`gap` with the reason. (source: SPEC-0233 OB-7).
- [required] [OB-8] The audit MUST produce a prioritized gap register and bounded slice queue for every `gap` family. (source: SPEC-0233 OB-8).
- [required] [OB-9] It MUST confirm or adjust the default order `DecisionFrontier` -> `DomainProjection` -> `DecisionContract`/ `CorrectionProposal`/read-only replay, explicitly checking shared legacy dependencies (for example `decision-integrity.mjs`, canonical/digest helpers and `evidence-contract` wrappers), coupling/risk and whether any non-legacy Tier 2 family (`F5`, `F6`, `F7`, `F8`, `F17`, `F18`, `F19`, `F20d`) needs a documentation/parity slice beyond the three legacy families. (source: SPEC-0233 OB-9).
- [required] [OB-10] Each recommended slice MUST state its precise scope, dependencies, expected declared files and frozen-artifact/authority constraints (source: SPEC-0233 OB-10).
- [required] [OB-11] the audit MUST NOT implement or approve any slice. (source: SPEC-0233 OB-11).
- [required] [OB-12] The audit MUST reaffirm the ADR-0017 policy boundary: Tier 2 families target documented strict-TS/runtime contracts with parity/golden vectors and exported types; no new formal JSON Schema is added without a concrete consumer; `ReviewGateDecision` stays runtime-contract-only unless a concrete consumer justifies a schema (its status is explained by this ADR-0017 F3 exception, not by the Tier 2 policy); `#108` schema-tooling no-adopt remains; structural, semantic, contextual and policy validation layers stay separate; existing v1 schemas and frozen fixtures stay byte-identical with no silent rehash; no generated types/build step, new runtime dependency, second kernel/store/graph engine, CLI/verb, schema family or blanket `.mjs` conversion is introduced. (source: SPEC-0233 OB-12).
- [required] [OB-13] The audit MUST report per-family layer separation and v1/frozen-fixture preservation or explicitly confirm them. (source: SPEC-0233 OB-13).
- [required] [OB-14] The implementation MUST create `docs/analysis/architecture/tier-2-contract-parity-audit.md` containing the pinned baseline, method/limits, per-family audit table/cards, gap register, recommended slice queue/order with dependencies and declared-file outlines, and explicit retained/deferred boundaries (source: SPEC-0233 OB-14).
- [required] [OB-15] it MUST create `docs/evals/tier-2-contract-parity-audit.md` containing exact pinned inputs, commands/results/counts, test/fixture observations, host/tool versions and honest limits. (source: SPEC-0233 OB-15).
- [required] [OB-16] The implementation MUST NOT change code, tests, schemas, fixtures, prompts, glossary, ADRs, architecture normative docs, CI, package/lockfile, dependencies or historical records; only the three declared docs/spec files may change and no network/model/paid draw is required by tests or gates. (source: SPEC-0233 OB-16).
- [required] [OB-17] The implementation MUST update this spec's Results and `status: implemented` only after all declared gates pass in the worktree. (source: SPEC-0233 OB-17).
- [required] [OB-18] Each `gap` MUST map to one bounded recommended slice (or explicitly no slice if pure documentation/evidence follow-up) with: family ids, scope, explicit non-goals, dependencies, likely declared files, frozen artifacts must not change and expected verification approach. (source: SPEC-0233 OB-18).
- [required] [OB-19] The default order `DecisionFrontier` -> `DomainProjection` -> `DecisionContract`/ `CorrectionProposal`/read-only replay` MUST be confirmed or changed with evidence from coupling/import inspection and shared legacy helpers (`decision- integrity.mjs` and canonical/digest helpers); the queue MUST state whether any helper must migrate with its consumer. (source: SPEC-0233 OB-19).
- [required] [OB-20] Satisfied families MUST NOT receive speculative slices. (source: SPEC-0233 OB-20).
- [suggested] read-only pinned audit of every ADR-0017 Tier 2 family and the separate F3 exception ReviewGateDecision (runtime-only contract, not a Tier 2 family) against actual repository state; per-family owner form, schema/ version, documented strict-TS/runtime contract/exported types, parity/golden/ negative tests and counts, fixtures/immutability, authority/history boundary, closed disposition satisfied/gap (unverified stays gap with reason), verified citations; gap register and bounded slice queue confirming or adjusting default DecisionFrontier -> DomainProjection -> DecisionContract/replay while checking shared legacy helpers and non-legacy Tier 2 families including F8; reaffirm ADR-0017 Tier 2 policy/no new formal schema without concrete consumer/ReviewGateDecision runtime-only/no generated types/dependency/ behavior/layer separation (structural/semantic/contextual/policy)/v1 schemas and frozen fixtures byte-identical no silent rehash; no live GitHub state fetch; docs/evidence only; no #106/horizon closure decision in this slice. (source: SPEC-0233 Prompt Notes Requirements).

## Entities

- [suggested] ADR-0016/ADR-0017, historical contract-semantic-refresh matrix, typescript-target-proposal inventory, Tier 2 families F5/F6/F7/F8/F10/F11/ F12/F17/F18/F19/F20d and ReviewGateDecision, actual owners/tests/fixtures, gap register, slice queue/dependencies/declared-file outlines. (source: SPEC-0233 Prompt Notes Entities).

## Approach

- [suggested] inspect source/tests/docs/fixtures with pinned baseline; run read-only grep/file/test commands (no code edits) to verify counts/citations; compare against historical matrix; record current status; derive gap register and recommended slices with dependencies/coupling evidence; write analysis/evidence; update spec Results/status after gates; commit locally. (source: SPEC-0233 Prompt Notes Approach).

## Operations

- [suggested] Step 1 pin baseline/versions and gather inputs; Step 2 inspect each family's owner/tests/fixtures and verify historical matrix differences; Step 3 classify satisfied/gap, build gap register and queue/coupling/deps; Step 4 write evidence with exact commands/results/counts/limits; Step 5 run gates, update spec Results/status, commit locally. (source: SPEC-0233 Prompt Notes Operations).

## Norms

- [suggested] Model-free, deterministic, truthful citations/counts, explicit unknowns/limits, no unobserved claims, no code/schema/fixture/behavior/ policy/authority change, no paid/model/network draw. (source: SPEC-0233 Prompt Notes Norms).

## Safeguards

- [suggested] Only three declared files; never edit code/tests/schemas/ fixtures/prompts/glossary/ADR/architecture normative docs/CI/package/lock; never implement or approve a migration slice or close #106/horizon; stop and report a blocker rather than bypassing constraints. (source: SPEC-0233 Prompt Notes Safeguards).

## Structure

- [write] `docs/specs/active/SPEC-0233-tier-2-strict-typescript-contract-parity-audit.md` — allowed implementation path.
- [write] `docs/analysis/architecture/tier-2-contract-parity-audit.md` — allowed implementation path.
- [write] `docs/evals/tier-2-contract-parity-audit.md` — allowed implementation path.

## Verification

- [required] AC-1: `docs/analysis/architecture/tier-2-contract-parity-audit.md` pins the baseline and audits every required Tier 2 family plus runtime-only `ReviewGateDecision` against actual repository owners, documented contracts/types, parity/golden/negative tests and fixtures with exact verified citations, dispositions and no invented/overclaimed status. (source: SPEC-0233 AC-1).
- [required] AC-2: The audit contains a prioritized gap register and bounded slice queue with scope, dependencies, declared-file outlines and coupling/helper evidence; it confirms or adjusts the default `DecisionFrontier` -> `DomainProjection` -> `DecisionContract`/replay order, gives no speculative slice for satisfied families, and reasserts ADR-0017 Tier 2/no-new-schema/ReviewGateDecision runtime-only constraints without implementing anything. (source: SPEC-0233 AC-2).
- [required] AC-3: `docs/evals/tier-2-contract-parity-audit.md` records exact pinned baseline, host/tool versions, read-only commands/results/counts, test/fixture observations and honest limits; docs/evidence/spec gates pass. (source: SPEC-0233 AC-3).
- [required] AC-4: Only the three declared docs/spec files change; no code/test/schema/ fixture/prompt/glossary/ADR/architecture normative/CI/package/lock/policy/ authority/history change and no paid/model/network draw occurs. (source: SPEC-0233 AC-4).
- [required] AC-5: This spec carries updated Results and `status: implemented`, spec-check holds, and `#106` remains open for separately groomed slices. (source: SPEC-0233 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
