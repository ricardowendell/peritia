---
id: SPEC-0227
title: ADR-0007 evolution proposal, DDD reconciliation and activation gate evidence
status: implemented
priority: high
profile: feature
milestone: V2.33.0
task: TASK-203
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-23
updated_at: 2026-12-23
source_docs:
  - backlog/tasks/task-203 - architecture-strict-TypeScript-target-ADR-0007-evolution-and-migration-inventory.md
  - backlog/tasks/task-204 - architecture-integrate-DDD-quality-attributes-public-interfaces-and-activation-decomposition-gate.md
  - backlog/tasks/task-202 - activation-behavior-preserving-decomposition-into-pure-domain-modules-and-effect-adapters.md
  - https://github.com/ricardowendell/peritia/issues/106
  - https://github.com/ricardowendell/peritia/issues/121
  - https://github.com/ricardowendell/peritia/issues/108
  - https://github.com/ricardowendell/peritia/issues/91
  - https://github.com/ricardowendell/peritia/issues/112
  - https://github.com/ricardowendell/peritia/issues/114
  - docs/milestones/V2.33.0.md
  - docs/architecture.md
  - docs/glossary.md
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - docs/analysis/architecture/schema-typing-inventory.md
  - docs/analysis/architecture/typescript-migration-rules.md
  - docs/analysis/architecture/engineering-assessment.md
  - docs/analysis/architecture/quality-attributes-and-readiness.md
  - docs/analysis/evidence/domain-context-map.md
  - docs/specs/active/SPEC-0197-evidence-domain-context-map-and-ownership-inventory.md
  - docs/specs/active/SPEC-0198-activation-pure-strict-typescript-domain-decomposition.md
  - docs/specs/active/SPEC-0199-activation-typed-effect-adapters-and-independent-differential-oracle.md
  - docs/specs/active/SPEC-0204-architecture-minimal-d3-d4-d5-d6-d8-diagram-and-architecture-refresh.md
  - docs/evals/activation-domain-decomposition.md
  - docs/evals/activation-adapter-migration.md
depends_on:
  - SPEC-0226-refreshed-contract-schema-inventory-semantic-delta-and-apsd-handoff
blocks: []
files:
  - docs/specs/active/SPEC-0227-adr-0007-evolution-ddd-reconciliation-and-activation-gate.md
  - docs/analysis/architecture/typescript-target-proposal.md
  - docs/analysis/architecture/ddd-ownership-interfaces-reconciliation.md
  - docs/evals/architecture-governance-refresh.md
tests:
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-contract.mjs --spec docs/specs/active/SPEC-0227-adr-0007-evolution-ddd-reconciliation-and-activation-gate.md
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0227-adr-0007-evolution-ddd-reconciliation-and-activation-gate.md --base HEAD~1
  - npm run --silent selftest
---

# SPEC-0227: ADR-0007 evolution proposal, DDD reconciliation and activation gate evidence

> **V2.33.0 Phase 1B read-only slice (#106/#121, TASK-203, also TASK-204).**
> Produce the ADR-0007 strict-TypeScript evolution proposal and migration
> inventory, reconcile the DDD ownership/interface/authority-effect/quality
> records against actual code and accepted vocabulary, and verify the activation
> decomposition gate delivered by SPEC-0198/SPEC-0199. Docs and evidence only:
> no ADR acceptance, code/config/dependency/CI/policy/authority change, bulk
> migration or APSD repository edit.

## Purpose

TASK-203 and TASK-204 remain open #106 architecture follow-ups after the V2.22
inventory and the V2.29–V2.32 typed evidence/activation deliveries. The
repository needs a current, human-reviewable proposal to evolve ADR-0007 from
incremental shared-domain TypeScript toward strict TypeScript as the target for
maintained Node runtime, plus a reconciled DDD/interface/quality view and an
explicit activation-gate decision. This slice records those proposals and facts
without adopting them or changing code.

## User Outcome

A maintainer or human decision-maker can read the TypeScript target proposal
and migration inventory to decide whether to evolve ADR-0007 without a
flag-day conversion; read the reconciled DDD ownership/interfaces/authority-
effect/quality analysis to see exact owners, public interfaces, pre/post
conditions, gaps and actual-versus-proposed dependencies; and read the
activation-gate evidence confirming TASK-202's delivery by SPEC-0198/SPEC-0199
with any residual conditions. No code, configuration, dependency, CI, policy,
authority, ADR status or historical artifact changes.

## Scope

- The implementation MUST produce
  `docs/analysis/architecture/typescript-target-proposal.md` as a proposal only:
  inventory current maintained TypeScript and legacy `.mjs` modules, tests, CLI
  entry points, consumers and compatibility wrappers at a pinned revision;
  dependency/cycle/boundary facts; exact target scope and exceptions
  (skill-local scripts, frozen/generated fixtures, isolated eval lab, historical
  files); wrapper lifetime/retirement conditions; rollout stages and rollback;
  CI `tsc` enforcement coordination with #91; and dependence on #108's no-adopt
  schema-tooling decision. It MUST preserve existing ADR-0007 as accepted until a
  separate human gate, MUST NOT supersede or edit ADR-0007, and MUST NOT
  prescribe or perform a flag-day conversion, bulk rename, build/bundler, new
  runtime dependency or generated-code step.
- The implementation MUST produce
  `docs/analysis/architecture/ddd-ownership-interfaces-reconciliation.md` that
  reconciles the evidence/verification/assurance/supporting context map with
  actual owners, the accepted glossary and public interfaces; records
  preconditions/postconditions and authority/effect boundaries; updates the
  quality-attribute scenarios/readiness gaps with observed status; and presents
  actual-versus-proposed dependency/ownership views with exact source/spec/
  evidence citations. It MUST mark every item actual or proposed, MUST preserve
  the authoritative glossary vocabulary without inventing terms, and MUST NOT
  publish new normative architecture rules or diagrams.
- The implementation MUST record activation-gate evidence that verifies
  SPEC-0198/SPEC-0199 against their Results/evidence and current code/tests:
  ten pure strict-TS modules and the 97-export compatibility barrel, six typed
  effect adapters behind `scripts/lib/activation-io.mjs`, characterization and
  differential parity, purity/boundary rules, and the recorded evidence pages.
  It MUST state whether TASK-202's scope is satisfied, list any residual
  condition, and MUST NOT change production code or claim performance/security
  improvements beyond observed evidence.
- The implementation MUST list the decisions that remain human gates (ADR-0007
  evolution adoption, schema/type policy, check-harness retain/defer and any
  later migration) and MUST state that the follow-up schema/strict-type slices,
  pure #121 semantic projection/closure slice and separate StyleSeed comparison
  remain separately groomed and human-gated; it MUST NOT adopt or implement any
  of them.
- The implementation MUST cross-reference the Phase 1A analysis page in the
  TypeScript/DDD analyses and state that the tiered schema/strict-type matrix
  and ADR-0007 target proposal are non-preempting proposals for separate human
  gates, with no conflicting deferral lists.
- The implementation MUST record exact read-only commands, results, counts, host
  and tool versions and honest limits in
  `docs/evals/architecture-governance-refresh.md`.
- The implementation MUST NOT change production code, schemas, contracts,
  fixtures, dependencies, package scripts, CI, policy, authority, ADR status,
  diagrams, historical records or the APSD repository, and MUST NOT implement
  schema/strict-type slices, the #121 semantic/closure module, StyleSeed work,
  check-harness work or paid/model/network draws.
- The implementation MUST update this spec's Results and status to implemented
  only after the declared gates pass in the worktree.

## Non-Goals

- No code, schema, contract, fixture, dependency, package/CI, policy, authority,
  ADR acceptance, diagram or historical artifact change; no migration, rename,
  bulk `.mjs` conversion, build step, bundler or new runtime dependency.
- No implementation of the tiered schema matrix, strict-type migrations,
  semantic projection/closure, StyleSeed comparison, check harness or APSD
  fixture work; no acceptance of the ADR-0007 evolution or schema policy by
  this slice.
- No APSD repository change or interchange/conformance claim, no new
  store/database/CAS/graph engine or generic check harness, no trust uplift,
  authority/merge/approval grant, paid/model draw or external outcome claim.

## Acceptance Criteria

1. `docs/analysis/architecture/typescript-target-proposal.md` contains a
   pinned-revision inventory of maintained `.ts`/legacy `.mjs` modules, tests,
   entry points, consumers, wrappers and dependency/boundary facts; exact target
   scope/exceptions; wrapper lifetime/retirement, rollout/rollback, CI `tsc`
   coordination and #108 dependence; and clearly states ADR-0007 evolution is a
   proposal pending a separate human decision with no code/config/dependency
   change.
2. `docs/analysis/architecture/ddd-ownership-interfaces-reconciliation.md`
   reconciles context owners and accepted glossary terms with actual code/
   public interfaces, pre/postconditions, authority/effect boundaries and
   quality-attribute scenarios/readiness gaps; labels actual versus proposed;
   cites exact paths/specs/evidence; and does not edit the glossary, normative
   architecture or diagrams.
3. Activation-gate evidence in the evidence page verifies the SPEC-0198/
   SPEC-0199 deliverables (pure modules/barrel exports, typed adapters,
   characterization/parity, boundary/purity and evidence pages), states whether
   TASK-202 is satisfied and records any residual condition without production
   edits or unobserved improvement claims.
4. The analysis/evidence records the human-gated decisions left pending
   (ADR-0007 evolution, schema/type policy, check-harness retain/defer, later
   migration and the separately groomed schema/strict-type, #121
   semantic/closure and StyleSeed slices), cross-references the Phase 1A
   analysis as non-preempting and implements/adopts none of them.
5. `docs/evals/architecture-governance-refresh.md` records exact read-only
   commands, observed results/counts, revisions, host/tool versions and honest
   limits; only the four declared files change; `check-docs-assurance`,
   `check-evidence`, `spec-contract`, full `selftest` and this spec's
   `spec-check --base HEAD~1` pass; and this spec carries updated Results and
   `status: implemented`.
6. No production code, schema, contract, fixture, dependency, package/CI/
   policy, authority, ADR status, glossary, diagram, historical artifact or
   APSD repository file changed.

## Open Questions

None.

## Accepted Risks

None.

## Results

Implemented as a read-only docs/evidence slice at pinned base
`2fa90983b5fa5354de8c771c60b23fb42f3d5e3c` (`2fa9098`; Darwin 27.2.0 arm64,
Node `v24.22.3`, npm `11.19.1`, Git `2.56.1`) with only the four declared files
changed:

- `docs/analysis/architecture/typescript-target-proposal.md` — proposal-only
  strict-TypeScript target for maintained Node runtime and migration inventory
  at `2fa9098`: 54 tracked `src/**/*.ts` (52 non-test + 2 typed tests), 117
  legacy production `.mjs` (1 bin + 53 top-level + 39 `scripts/lib` + 24 eval
  lab), 106 wired `.test.mjs` + 2 frozen fixture copies + 2 discovered typed
  tests, 23 production `.mjs` direct typed references, 33 `.test.mjs` typed
  references, 8 compatibility wrappers/facades, 185-module/594-dependency/0-
  violation boundary graph, 13 strict dependency-cruiser rules and 4 explicit
  debt edges. Records exact target scope/exceptions (skill-local scripts,
  frozen/generated fixtures, isolated/frozen eval lab, historical files),
  wrapper lifetime/retirement conditions, staged rollout and rollback, CI
  `tsc` coordination with `#91` and `#108` no-adopt schema-tooling dependence.
  ADR-0007 remains accepted and unedited; no flag-day/bulk conversion/build/
  bundler/generated-code step/new runtime dependency is proposed or done.
- `docs/analysis/architecture/ddd-ownership-interfaces-reconciliation.md` —
  reconciles the Intent/Verification/Evidence/Assurance/supporting context map
  with actual owners/public interfaces/pre/postconditions/authority-effect
  boundaries at `2fa9098`, maps accepted glossary terms to actual expressions
  without adding terms, updates quality-attribute scenarios and readiness gaps
  with observed status (185/594/0 boundaries, typecheck clean, 1,498 local
  selftest tests pass, docs assurance 7/2/7, catalog 20/4/8, code-lint 85/54
  baseline), marks every item Actual or Proposed, and gives actual-vs-proposed
  dependency/ownership views with source/spec/evidence citations. No glossary,
  normative architecture or diagram edit.
- `docs/evals/architecture-governance-refresh.md` — exact read-only commands,
  observed results/counts, revisions, host/tool versions and honest limits;
  verifies SPEC-0198/SPEC-0199 activation-gate deliverables (10 pure strict-TS
  modules + 97-export barrel = 45 runtime + 52 types, six typed adapters behind
  the 28-line/10-export `scripts/lib/activation-io.mjs` facade,
  characterization 8/8, decomposition 4/4, differential parity 8/8, activation
  48/48, purity/boundary rules and recorded evidence pages), states TASK-202's
  scope is satisfied with residual verification limits listed, cross-references
  Phase 1A `docs/analysis/architecture/contract-semantic-refresh.md` as a
  non-preempting proposal with no conflicting deferral lists, and lists pending
  human gates (ADR-0007 evolution adoption, schema/type policy, check-harness
  retain/defer, later migration, separately groomed schema/strict-type, `#121`
  semantic projection/closure and StyleSeed slices) without adopting or
  implementing any.
- This spec — Results and `status: implemented` after gates passed.

Model-free gates observed in the worktree: `check-docs-assurance` exit 0
(7 documents, 2 SVG, 7 Mermaid, 3 advisory external links, 0 errors/warnings);
`check-evidence` exit 0 (6 documents, 0/0); `spec-contract` exit 0 (6
criteria, 19 obligations, no findings); full `npm run --silent selftest` exit 0
(137 eval cases: 135 runnable/2 manual/135 staged no findings; 811 lib, 575
eval-lab, 90 bootstrap, 7 staleness, 4 rust-luminary, 11 typed tests pass;
sensor parity 2/2); `git diff --check` exit 0; `spec-check --base HEAD~1`
(implementation commit) and `spec-check --base 2fa9098` (final four-file
diff) exit 0. Additional read-only observations:
typecheck exit 0, boundaries 185/594/0, catalog 20/4/8, code-lint 85/54
baseline 0 new/stale, dependency baseline 0 errors. No production code,
schema, contract, fixture, dependency, package/lockfile/CI, policy, authority,
ADR status, glossary, diagram, historical artifact or APSD file changed; no
model/network/paid draw or unobserved improvement claim. `node_modules` was
provisioned locally/offline (ignored; package/lock unchanged) for selftest.
Residual activation verification limits and all human-gated decisions are
recorded in the evidence page.

## Prompt Notes

- Requirements: Produce the strict-TypeScript target ADR-0007 evolution
  proposal/migration inventory, the DDD ownership/interface/quality
  reconciliation and the activation-gate verification as read-only analysis and
  evidence. Keep adoption and implementation decisions pending human gates;
  preserve accepted vocabulary and historical records.
- Entities: ADR-0007 incremental TS; target strict TS for maintained Node
  runtime; maintained `.ts` vs legacy `.mjs` modules/tests/entry points/wrappers;
  consumers; dependency/boundary graph; exceptions; wrapper retirement; rollout/
  rollback; CI `tsc`; #108 no-adopt; evidence/verification/assurance/supporting
  contexts; ownership; public interfaces; pre/postconditions; authority/effect
  boundaries; quality-attribute scenarios/readiness gaps; actual vs proposed;
  activation pure modules/barrel/adapters; TASK-202 gate.
- Approach: Read current code/docs/specs/ADRs/evidence at a pinned revision;
  run read-only inventory commands; write the two analysis documents and the
  evidence page; verify activation evidence and boundaries; mark proposals and
  limits truthfully; update only the four declared files.
- Structure: `docs/analysis/architecture/typescript-target-proposal.md`,
  `docs/analysis/architecture/ddd-ownership-interfaces-reconciliation.md`,
  `docs/evals/architecture-governance-refresh.md`, this spec.
- Operations: Step 1 record revision/tool versions and read-only inventory
  commands. Step 2 write the TypeScript proposal/inventory. Step 3 write the DDD
  ownership/interface/quality reconciliation and activation-gate evidence. Step
  4 write the evidence page, run gates and spec-check, update Results/status,
  commit locally without push.
- Norms: Model-free, read-only, deterministic; cite exact paths; preserve
  glossary and ADR-0007; distinguish observed facts, proposals and human-gated
  decisions; no new dependency/runtime/schema/authority claims.
- Safeguards: Never edit files outside the declared set; never accept/amend an
  ADR, change architecture/glossary/diagrams, migrate code, adopt tooling or
  touch APSD; never claim migration/performance/security improvement; stop and
  report a blocker rather than bypassing a constraint.
- Tests: Inventory count/reproducibility checks, DDD citation/actual-vs-proposed
  checks, activation evidence/parity checks, pending-decision/scope checks,
  docs-assurance/evidence checks, selftest, spec-contract and spec-check.
