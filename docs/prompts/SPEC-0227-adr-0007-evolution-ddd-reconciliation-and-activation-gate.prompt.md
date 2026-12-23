---
spec: SPEC-0227
spec_sha: 716de2c43d3b2e5a8ef1d25e754632ffb9af2018e9ad7a1e22377dd7ab6bdbd9
contract_sha: 54107a3d9fb24703b325c11f165d7e3d15ae4de7935d628ba5e4ca88a2b360ed
---

# Implementation Prompt: SPEC-0227 ADR-0007 evolution proposal, DDD reconciliation and activation gate evidence

## Source Spec

- docs/specs/active/SPEC-0227-adr-0007-evolution-ddd-reconciliation-and-activation-gate.md
- backlog/tasks/task-203 - architecture-strict-TypeScript-target-ADR-0007-evolution-and-migration-inventory.md
- backlog/tasks/task-204 - architecture-integrate-DDD-quality-attributes-public-interfaces-and-activation-decomposition-gate.md
- backlog/tasks/task-202 - activation-behavior-preserving-decomposition-into-pure-domain-modules-and-effect-adapters.md
- https://github.com/ricardowendell/peritia/issues/106
- https://github.com/ricardowendell/peritia/issues/121
- https://github.com/ricardowendell/peritia/issues/108
- https://github.com/ricardowendell/peritia/issues/91
- docs/milestones/V2.33.0.md
- docs/decisions/ADR-0007-modular-node-typescript-core.md

## Requirements

- [required] [OB-1] The implementation MUST produce `docs/analysis/architecture/typescript-target-proposal.md` as a proposal only: inventory current maintained TypeScript and legacy `.mjs` modules, tests, CLI entry points, consumers and compatibility wrappers at a pinned revision; dependency/cycle/boundary facts; exact target scope and exceptions (skill-local scripts, frozen/generated fixtures, isolated eval lab, historical files); wrapper lifetime/retirement conditions; rollout stages and rollback; CI `tsc` enforcement coordination with #91; and dependence on #108's no-adopt schema-tooling decision.. (source: SPEC-0227 OB-1).
- [required] [OB-2] It MUST preserve existing ADR-0007 as accepted until a separate human gate. (source: SPEC-0227 OB-2).
- [required] [OB-3] MUST NOT supersede or edit ADR-0007. (source: SPEC-0227 OB-3).
- [required] [OB-4] and MUST NOT prescribe or perform a flag-day conversion, bulk rename, build/bundler, new runtime dependency or generated-code step.. (source: SPEC-0227 OB-4).
- [required] [OB-5] The implementation MUST produce `docs/analysis/architecture/ddd-ownership-interfaces-reconciliation.md` that reconciles the evidence/verification/assurance/supporting context map with actual owners, the accepted glossary and public interfaces; records preconditions/postconditions and authority/effect boundaries; updates the quality-attribute scenarios/readiness gaps with observed status; and presents actual-versus-proposed dependency/ownership views with exact source/spec/ evidence citations.. (source: SPEC-0227 OB-5).
- [required] [OB-6] It MUST mark every item actual or proposed. (source: SPEC-0227 OB-6).
- [required] [OB-7] MUST preserve the authoritative glossary vocabulary without inventing terms. (source: SPEC-0227 OB-7).
- [required] [OB-8] and MUST NOT publish new normative architecture rules or diagrams.. (source: SPEC-0227 OB-8).
- [required] [OB-9] The implementation MUST record activation-gate evidence that verifies SPEC-0198/SPEC-0199 against their Results/evidence and current code/tests: ten pure strict-TS modules and the 97-export compatibility barrel, six typed effect adapters behind `scripts/lib/activation-io.mjs`, characterization and differential parity, purity/boundary rules, and the recorded evidence pages.. (source: SPEC-0227 OB-9).
- [required] [OB-10] It MUST state whether TASK-202's scope is satisfied, list any residual condition. (source: SPEC-0227 OB-10).
- [required] [OB-11] and MUST NOT change production code or claim performance/security improvements beyond observed evidence.. (source: SPEC-0227 OB-11).
- [required] [OB-12] The implementation MUST list the decisions that remain human gates (ADR-0007 evolution adoption, schema/type policy, check-harness retain/defer and any later migration). (source: SPEC-0227 OB-12).
- [required] [OB-13] MUST state that the follow-up schema/strict-type slices, pure #121 semantic projection/closure slice and separate StyleSeed comparison remain separately groomed and human-gated. (source: SPEC-0227 OB-13).
- [required] [OB-14] it MUST NOT adopt or implement any of them.. (source: SPEC-0227 OB-14).
- [required] [OB-15] The implementation MUST cross-reference the Phase 1A analysis page in the TypeScript/DDD analyses and state that the tiered schema/strict-type matrix and ADR-0007 target proposal are non-preempting proposals for separate human gates, with no conflicting deferral lists.. (source: SPEC-0227 OB-15).
- [required] [OB-16] The implementation MUST record exact read-only commands, results, counts, host and tool versions and honest limits in `docs/evals/architecture-governance-refresh.md`.. (source: SPEC-0227 OB-16).
- [required] [OB-17] The implementation MUST NOT change production code, schemas, contracts, fixtures, dependencies, package scripts, CI, policy, authority, ADR status, diagrams, historical records or the APSD repository. (source: SPEC-0227 OB-17).
- [required] [OB-18] and MUST NOT implement schema/strict-type slices, the #121 semantic/closure module, StyleSeed work, check-harness work or paid/model/network draws.. (source: SPEC-0227 OB-18).
- [required] [OB-19] The implementation MUST update this spec's Results and status to implemented only after the declared gates pass in the worktree.. (source: SPEC-0227 OB-19).
- [suggested] Read-only docs/evidence deliverable covering the TypeScript target proposal/migration inventory, DDD ownership/interfaces/authority-effect/quality reconciliation, activation-gate verification for SPEC-0198/SPEC-0199, and the still-pending human-gated decisions; no implementation or ADR adoption. (source: SPEC-0227 Prompt Notes Requirements).

## Entities

- [suggested] ADR-0007 incremental TypeScript; target strict TypeScript for maintained Node runtime; maintained `.ts` vs legacy `.mjs` modules/tests/entry points/wrappers; consumers; dependency/boundary graph; exceptions; wrapper retirement; rollout/rollback; CI tsc; #108 no-adopt; evidence/verification/assurance/supporting contexts; ownership; public interfaces; pre/postconditions; authority/effect boundaries; quality-attribute scenarios/readiness gaps; actual vs proposed; activation pure modules/barrel/adapters; TASK-202 gate; pending human-gated slices. (source: SPEC-0227 Prompt Notes Entities).

## Approach

- [suggested] Read current code/docs/specs/ADRs/evidence at a pinned revision, run read-only inventory commands, write the proposal/reconciliation analyses and evidence page, verify activation evidence/boundaries, mark proposals and limits truthfully, and change only the four declared files. (source: SPEC-0227 Prompt Notes Approach).

## Structure

- [write] `docs/specs/active/SPEC-0227-adr-0007-evolution-ddd-reconciliation-and-activation-gate.md` — allowed implementation path.
- [write] `docs/analysis/architecture/typescript-target-proposal.md` — allowed implementation path.
- [write] `docs/analysis/architecture/ddd-ownership-interfaces-reconciliation.md` — allowed implementation path.
- [write] `docs/evals/architecture-governance-refresh.md` — allowed implementation path.

## Operations

- [suggested] Step 1: Record the pinned revision, host/tool versions and read-only inventory commands for maintained `.ts`/`.mjs` modules, tests, entry points, consumers, wrappers, boundaries and dependency facts. (source: SPEC-0227 Prompt Notes Operations).
- [suggested] Step 2: Write the ADR-0007 evolution proposal and migration inventory with target scope, exceptions, wrapper retirement, rollout/rollback, CI tsc coordination, #108 dependence and explicit proposal-only/human-gate status. (source: SPEC-0227 Prompt Notes Operations).
- [suggested] Step 3: Write the DDD ownership/interfaces/pre-postconditions/authority-effect/quality reconciliation with exact citations and actual-vs-proposed labels, and verify SPEC-0198/SPEC-0199 activation-gate evidence and TASK-202 status. (source: SPEC-0227 Prompt Notes Operations).
- [suggested] Step 4: Write the evidence page, cross-reference SPEC-0226 as non-preempting, list pending human-gated decisions/slices, run declared gates and spec-check, update Results/status, and commit locally without push. (source: SPEC-0227 Prompt Notes Operations).

## Norms

- [suggested] Model-free, read-only, deterministic and source-cited; preserve accepted glossary terms and ADR-0007; distinguish observed facts, proposals, hypotheses and human-gated decisions; no new dependency/runtime/schema/authority claims; conventional local commit, no push. (source: SPEC-0227 Prompt Notes Norms).

## Safeguards

- [suggested] Do not edit files outside the declared set; do not accept or amend any ADR, change architecture/glossary/diagrams, migrate code, adopt tooling or touch APSD; do not claim migration/performance/security improvement; do not implement schema/type/closure/StyleSeed/check-harness work or run paid/model/network draws; stop and report a blocker rather than bypassing constraints. (source: SPEC-0227 Prompt Notes Safeguards).

## Verification

- [required] AC-1: `docs/analysis/architecture/typescript-target-proposal.md` contains a pinned-revision inventory of maintained `.ts`/legacy `.mjs` modules, tests, entry points, consumers, wrappers and dependency/boundary facts; exact target scope/exceptions; wrapper lifetime/retirement, rollout/rollback, CI `tsc` coordination and #108 dependence; and clearly states ADR-0007 evolution is a proposal pending a separate human decision with no code/config/dependency change. (source: SPEC-0227 AC-1).
- [required] AC-2: `docs/analysis/architecture/ddd-ownership-interfaces-reconciliation.md` reconciles context owners and accepted glossary terms with actual code/ public interfaces, pre/postconditions, authority/effect boundaries and quality-attribute scenarios/readiness gaps; labels actual versus proposed; cites exact paths/specs/evidence; and does not edit the glossary, normative architecture or diagrams. (source: SPEC-0227 AC-2).
- [required] AC-3: Activation-gate evidence in the evidence page verifies the SPEC-0198/ SPEC-0199 deliverables (pure modules/barrel exports, typed adapters, characterization/parity, boundary/purity and evidence pages), states whether TASK-202 is satisfied and records any residual condition without production edits or unobserved improvement claims. (source: SPEC-0227 AC-3).
- [required] AC-4: The analysis/evidence records the human-gated decisions left pending (ADR-0007 evolution, schema/type policy, check-harness retain/defer, later migration and the separately groomed schema/strict-type, #121 semantic/closure and StyleSeed slices), cross-references the Phase 1A analysis as non-preempting and implements/adopts none of them. (source: SPEC-0227 AC-4).
- [required] AC-5: `docs/evals/architecture-governance-refresh.md` records exact read-only commands, observed results/counts, revisions, host/tool versions and honest limits; only the four declared files change; `check-docs-assurance`, `check-evidence`, `spec-contract`, full `selftest` and this spec's `spec-check --base HEAD~1` pass; and this spec carries updated Results and `status: implemented`. (source: SPEC-0227 AC-5).
- [required] AC-6: No production code, schema, contract, fixture, dependency, package/CI/ policy, authority, ADR status, glossary, diagram, historical artifact or APSD repository file changed. (source: SPEC-0227 AC-6).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
