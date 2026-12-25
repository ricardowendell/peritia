---
spec: SPEC-0242
spec_sha: 6ed6cadc0150046869d851e46094094a5c5850d6fc529e053ef2f1fc4fe2777d
contract_sha: 6c10c539982d568d86dfbe6a0a984907837084b175d33d02b565fde8b4864976
---

# Implementation Prompt: SPEC-0242 Read-only check-harness design, owner map and bounded slice queue for #135

## Source Spec

- backlog/tasks/task-267 - architecture-read-only-check-harness-design-owner-map-and-bounded-slice-queue.md
- https://github.com/ricardowendell/peritia/issues/135
- https://github.com/ricardowendell/peritia/issues/106
- scripts/lib/check-catalog.mjs
- scripts/lib/evidence-adapter.mjs
- scripts/lib/review-collector.mjs
- src/adapters/evidence/git-observation.ts
- src/adapters/evidence/filesystem-io.ts
- src/adapters/evidence/store-io.ts
- src/adapters/evidence/bundle-io.ts
- src/capabilities/evidence/contract.ts
- src/capabilities/evidence/review-gate.ts
- src/capabilities/evidence/eligibility.ts
- src/capabilities/evidence/semantic-projection.ts
- docs/glossary.md
- docs/analysis/architecture/ddd-ownership-interfaces-reconciliation.md
- docs/pipeline.md

## Requirements

- [required] [OB-1] The implementation MUST pin the read-only analysis to an exact current `main` base commit and record Node/TypeScript/tool versions plus the exact read-only commands/results used to inspect source, tests and docs (source: SPEC-0242 OB-1).
- [required] [OB-2] it MUST NOT run model/paid/network draws, run live check-harness/subject-check execution beyond the declared model-free repository gates in `tests:`, or change runtime behavior. (source: SPEC-0242 OB-2).
- [required] [OB-3] The implementation MUST inventory, with exact paths, exports/entry points, tests and authority boundaries, at least these existing owners: `scripts/lib/check-catalog.mjs` (`PROFILES`, `EFFECT_CLASSES`, `TOOL_PREREQUISITES`, `CHECKS`, `argvFor`, `renderShellCommand`, `validateCatalog`, etc.); the evidence contract and typed adapters (`src/capabilities/evidence/contract.ts`, `scripts/lib/evidence-contract.mjs`, `scripts/lib/evidence-adapter.mjs` runcheck receipt bridge, and the typed adapter owners `src/adapters/evidence/git-observation.ts`, `filesystem-io.ts`, `store-io.ts`, `bundle-io.ts` behind the wrappers `scripts/lib/review-collector.mjs` and `scripts/lib/evidence-store-io.mjs`); the review collector and review boundary (`scripts/lib/review-collector.mjs`, `src/adapters/evidence/git-observation.ts`, `src/capabilities/evidence/review-gate.ts`, `scripts/lib/review-gate.mjs`, `scripts/lib/review-enforcement-e3.mjs`); eligibility/gate (`src/capabilities/evidence/eligibility.ts`); semantic projection (`src/capabilities/evidence/semantic-projection.ts`); store/bundle/context (`src/capabilities/evidence/store.ts`, `bundle.ts`, `context.ts`); assurance/review-ready projections (`assurance-projection.ts`, `review-ready.ts`); the spec contract (`src/capabilities/spec/contract.ts`, `scripts/lib/spec-contract.mjs`/`spec-contract.mjs`) for the `Obligation` term and spec/policy inputs; and the declared pipeline gates/catalog checks (`docs/pipeline.md`, `package.json`). (source: SPEC-0242 OB-3).
- [required] [OB-4] For each owner it MUST state what it owns, what it explicitly does not own (for example `check-catalog.mjs` declares argv/profiles/effects and never executes checks), and its tests. (source: SPEC-0242 OB-4).
- [required] [OB-5] The implementation MUST map every `#135` concept to accepted vocabulary in `docs/glossary.md` (`Subject`, `Observation`, `Predicate result`, `Evidence receipt`, `Producer`, `Producer provenance`, `Execution identity`, `Gate`, `Enforcement boundary`, `Effect class`, `Semantic support`, `AcceptanceCriterion`, `Obligation`, `ReviewPacket`/`ReviewGateDecision` where relevant) (source: SPEC-0242 OB-5).
- [required] [OB-6] MUST keep `Obligation` confined to the spec-contract term (acceptance criteria are not renamed obligations). (source: SPEC-0242 OB-6).
- [required] [OB-7] It MUST NOT edit `docs/glossary.md`; any missing or loose concept is recorded as a finding for a separate human gate, not invented or silently redefined. (source: SPEC-0242 OB-7).
- [required] [OB-8] The implementation MUST produce a verified gap register against `#135`'s full scope text (quoting the issue clauses as recorded here): (a) read project-owned check definitions and applicable approved obligations, separating declared availability, applicability, required status and authority, with unknown applicability not silently optional; (b) resolve a deterministic check plan from activity, policy, risk, diff and input dependencies, with unknown input closure conservatively using the full subject or fresh execution; (c) observe the current subject and relevant inputs through a bounded effect adapter preserving exact Git paths, explicit missing versus unreadable, symlink/submodule/ignored input policies, tool/config/environment identity and no hidden ambient dependency in pure code; (d) execute only caller-authorized descriptors (argv, cwd, timeout, output bound, explicit effect class, environment allowlist), with no implicit shell or remote command ingestion, distinguishing observation from sandbox guarantees, detecting relevant state mutation and re-observing, and using isolated workspaces only where required and available; (e) store immutable execution facts/artifact references, derive named predicate outcomes with a known oracle, preserve `unknown`/`error`/`skipped`/ `not-applicable` separately, and reuse only when subject, policy, relevant inputs, tool/oracle identity and accepted evidence basis are compatible; (f) resolve obligation-to-predicate relevance with semantic support kept explicitly labeled and never treated as deterministic proof; (g) evaluate the gate against independently observed current subject facts with separately supplied caller authority, returning deny/incomplete/ requires_approval/allow with reasons; (h) expose composable CLI JSON/text and stable exit semantics, keep assessment backwards compatible (exit 0 means computed; enforcement explicitly returns nonzero unless allow), reuse review/evidence commands first and add no overlapping CLI verb without a real consumer; and (i) record the explicit non-goals/constraints: no generic rules engine, ontology platform, dynamic plugin discovery, second evidence kernel/store, schema family, new runtime dependency, paid/model/network draw, or change to existing collector/review-gate/evidence contracts without a concrete consumer and approved spec; reuse existing subject observation, evidence contracts, review collector and enforced review boundary. (source: SPEC-0242 OB-8).
- [required] [OB-9] Each gap MUST cite the owner inspection that establishes it (source: SPEC-0242 OB-9).
- [required] [OB-10] MUST NOT invent capabilities or claim unverified behavior. (source: SPEC-0242 OB-10).
- [required] [OB-11] The implementation MUST derive and confirm an ordered queue of bounded implementation slices (candidate `SPEC-0243+`) from the gap register and actual owner coupling. (source: SPEC-0242 OB-11).
- [required] [OB-12] Each slice MUST state: slice id/title, addressed `#135` gap(s), precise scope and explicit non-goals, dependencies/ordering, expected declared files, reuse targets (existing owners it must call rather than duplicate), whether any new CLI verb/contract version/schema is needed (default: none in the first slice; any proposed addition requires a named concrete consumer and stays a separate human decision), and the model-free verification approach. (source: SPEC-0242 OB-12).
- [required] [OB-13] The design MUST confirm or adjust the natural order (declarations/plan resolution first, then bounded observation/execution facts and predicate outcomes, then obligation mapping and gate/CLI surface) using coupling evidence (source: SPEC-0242 OB-13).
- [required] [OB-14] and MUST NOT implement, approve or dispatch any slice or change the horizon manifest. (source: SPEC-0242 OB-14).
- [required] [OB-15] The implementation MUST create `docs/analysis/architecture/check-harness-owner-map.md` containing the pinned baseline, method/limits, owner inventory with authority boundaries, glossary mapping, gap register, confirmed slice queue and retained/deferred boundaries (source: SPEC-0242 OB-15).
- [required] [OB-16] it MUST create `docs/evals/check-harness-design.md` containing the exact pinned inputs, read-only commands/results/counts/citations, host/tool versions and honest limits. (source: SPEC-0242 OB-16).
- [required] [OB-17] The implementation MUST NOT change code, tests, schemas, fixtures, prompts, glossary, ADRs, architecture normative docs, CI, package/lockfile, dependencies or historical records; only the three declared files may change and no network/model/paid draw is required by tests or gates. (source: SPEC-0242 OB-17).
- [required] [OB-18] The implementation MUST update this spec's Results and `status: implemented` only after all declared gates pass in the worktree. (source: SPEC-0242 OB-18).
- [required] [OB-19] The first slice MUST NOT introduce a new `peritia` CLI verb or contract version unless the design names a concrete consumer and marks it a separate human decision. (source: SPEC-0242 OB-19).
- [required] [OB-20] The queue MUST be derived from verified gaps, not speculative refactors. (source: SPEC-0242 OB-20).

## Entities

- [suggested] `scripts/lib/check-catalog.mjs`; evidence contract/adapters (`src/adapters/evidence/*.ts`, wrappers, `evidence-adapter.mjs`); review collector/gate/enforcement; eligibility gate; semantic projection; store/bundle/context; assurance/review-ready projections; spec contract `Obligation` owner; glossary terms; #135 scope clauses; gap register; slice queue. (source: SPEC-0242 Prompt Notes Entities).

## Approach

- [suggested] pin baseline/versions; inspect owners/tests/exports with read-only commands; map glossary; derive verified gaps; confirm slice order from coupling; write analysis and evidence; run declared gates; update spec Results/status; commit locally. (source: SPEC-0242 Prompt Notes Approach).

## Operations

- [suggested] Step 1 pin baseline/versions; Step 2 owner inventory; Step 3 glossary mapping; Step 4 gap register; Step 5 slice queue; Step 6 evidence page, gates, Results/status, local commit. (source: SPEC-0242 Prompt Notes Operations).

## Norms

- [suggested] model-free deterministic truthful citations/counts, explicit unknowns/limits, no unobserved claims, no glossary/schema/authority change, no implementation approval. (source: SPEC-0242 Prompt Notes Norms).

## Safeguards

- [suggested] only three declared files; never edit code/tests/schemas/fixtures/prompts/glossary/ADRs/architecture normative docs/CI/package/lock/horizon manifest; never implement or approve a slice; stop and report a blocker rather than bypassing constraints. (source: SPEC-0242 Prompt Notes Safeguards).

## Structure

- [write] `docs/specs/active/SPEC-0242-check-harness-design-and-owner-map.md` — allowed implementation path.
- [write] `docs/analysis/architecture/check-harness-owner-map.md` — allowed implementation path.
- [write] `docs/evals/check-harness-design.md` — allowed implementation path.

## Verification

- [required] AC-1: `docs/analysis/architecture/check-harness-owner-map.md` pins the baseline and inventories the required existing owners with exact paths, exports, tests, ownership/not-owned boundaries and authority boundaries, verified against actual repository files. (source: SPEC-0242 AC-1).
- [required] AC-2: The analysis maps every `#135` concept to accepted glossary vocabulary without editing `docs/glossary.md`, keeping `Obligation` confined to the spec-contract term and recording any missing/loose term as a finding. (source: SPEC-0242 AC-2).
- [required] AC-3: The analysis contains a verified gap register covering every `#135` scope bullet and a confirmed ordered queue of bounded implementation slices with scope, non-goals, dependencies, expected declared files, reuse targets, the first-slice CLI-verb/contract-version decision and verification approach. (source: SPEC-0242 AC-3).
- [required] AC-4: `docs/evals/check-harness-design.md` records pinned inputs, read-only commands/results/counts/citations, host/tool versions and honest limits (no live execution, network or model draw). (source: SPEC-0242 AC-4).
- [required] AC-5: All declared gates pass in the worktree and only the three declared files change; no code/test/schema/fixture/dependency/package/CI/policy/authority/ glossary/ADR/horizon-manifest change occurs. (source: SPEC-0242 AC-5).
- [required] AC-6: This spec carries updated Results and `status: implemented`, and `spec-check` holds against the declared base. (source: SPEC-0242 AC-6).

Done when every acceptance criterion passes, every listed gate is green with only the three declared files changed, and this spec's Results and status are updated.
