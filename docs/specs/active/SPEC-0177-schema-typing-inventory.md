---
id: SPEC-0177
title: Evidence schema, TypeScript typing inventory and compatibility ownership policy
status: implemented
priority: high
milestone: V2.22.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-200
profile: feature
created_at: 2026-12-18
updated_at: 2026-12-18
source_docs:
  - backlog/tasks/task-200 - architecture-inventory-evidence-schemas-TypeScript-typing-ownership-and-compatibility-policy.md
  - https://github.com/ricardowendell/peritia/issues/106
  - https://github.com/ricardowendell/peritia/issues/107
  - https://github.com/ricardowendell/peritia/issues/108
  - docs/architecture.md
  - docs/glossary.md
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - contracts/evidence/README.md
  - contracts/review/README.md
  - docs/evals/architecture-core.md
  - docs/evals/implementation-receipts.md
  - docs/evals/review-gate-integration.md
  - docs/specs/active/SPEC-0121-shared-evidence-contract.md
  - docs/specs/active/SPEC-0144-implementation-contract-prompt.md
  - docs/specs/active/SPEC-0145-implementation-receipt.md
  - docs/specs/active/SPEC-0164-capability-profile-resolver.md
  - docs/specs/active/SPEC-0170-experiment-contract.md
depends_on: []
blocks:
  - SPEC-0178-schema-tooling-spike
files:
  - docs/analysis/architecture/schema-typing-inventory.md
  - docs/evals/schema-typing-inventory.md
  - docs/specs/active/SPEC-0177-schema-typing-inventory.md
tests:
  - node scripts/check-evidence.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0177-schema-typing-inventory.md
---

# SPEC-0177: Evidence schema, TypeScript typing inventory and compatibility ownership policy

> **V2.22.0 architecture/schema-typing slice (#106 first bounded deliverable,
> required baseline for #108).** Produces a read-only, model-free inventory and
> proposed ownership/compatibility policy for every published evidence/contract
> family. Docs/evidence/spec only: no code, schema, dependency, migration,
> adoption, policy/CI change or tag.

## Purpose

V2.20 recorded that only `contracts/evidence/evidence.schema.json` is a formal
JSON Schema and it covers only `EvidenceReceipt`; review, implementation,
experiment, profile, spec/decision/domain, bootstrap and eval/metrics artifacts
use runtime JS/TS validators and fixtures with varied typing and ownership. #106
now requires an explicit inventory, ownership map, structural-vs-semantic/
contextual/policy separation and compatibility/versioning policy; #108 needs
the exact baseline before comparing schema tooling. This slice gathers that
baseline without migrating code or choosing a library.

## User Outcome

A maintainer can see every published evidence/contract family, its paths,
version, runtime validator/owner, formal schema or TypeScript type status,
fixtures/golden vectors, effect/trust boundary and compatibility constraints,
plus a proposed target ownership/policy map and concrete gaps. #108 can use the
inventory as its fixed baseline; no runtime behavior, schema, dependency or
historical artifact changes.

## Scope

- **F0 — inventory and ownership matrix
  (`docs/analysis/architecture/schema-typing-inventory.md`).**
  - Inventory at least: EvidenceReceipt/evidence schema + fixtures; ReviewPacket
    /ReviewFindings/ReviewVerdict/ReviewGateDecision; ImplementationContract/
    ImplementationReceipt + prompt/stage artifacts; ExperimentContract;
    CapabilityProfile v1 + resolver observations/plan/receipts from SPEC-0176;
    SpecContract/readiness; DecisionRecord/DecisionFrontier/domain projection/
    decision-contract/correction-proposal; controlled-language records; bootstrap
    observation/plan/readiness/apply/operational artifacts; review enforcement
    E3/frozen fixtures; eval runs/cases/manifests/metrics sidecars/evidence pages.
    For each record: exact repo paths, schema_version/versioning, runtime
    validator (module/function + owner), formal JSON Schema/TS type status,
    fixtures/golden vectors/evidence page, effect/trust boundary, structural vs
    semantic/cross-field vs contextual-trust vs policy validation ownership,
    consumers and known compatibility/migration constraints.
  - Separate current-state facts from proposed target state; identify the single
    existing JSON Schema, schema/runtime parity tests, missing schemas/types,
    historical/frozen artifacts, and gaps without inventing new stores/contracts.
  - Propose bounded target ownership and compatibility policy: which families
    need versioned JSON Schema 2020-12 + runtime parity/golden vectors and/or
    strict TypeScript contracts, canonical source per family, owner module,
    version/migration/unknown-field/error policy, no silent rehash, structural
    vs semantic/trust/policy separation, dev-only tooling/no runtime dependency,
    and exact before/after ownership map (no file moves/renames required here).
  - Include the proposed activation decomposition as a concrete #106 target-state
    candidate: current responsibilities in `src/capabilities/profiles/activation.ts`,
    `scripts/lib/activation-io.mjs` and `scripts/lib/activation.test.mjs`; target
    pure modules under `src/capabilities/profiles/activation/` (model, receipts,
    ownership, apply-plan, rollback-plan, transaction-state) and effect adapters
    under `src/adapters/activation/` (observation, state-store, executor,
    recovery); shared managed-ownership observation with `capability-profile.mjs`;
    allowed dependency direction, legacy script wrappers, test split and
    behavior-preserving refactor acceptance criteria. Mark it proposed/unadopted;
    implementation belongs in a separate bounded follow-up task/spec after the
    inventory and #108 decision.
- **F1 — model-free evidence (`docs/evals/schema-typing-inventory.md`).**
  - Record exact read-only commands/results used to derive counts/inventory
    (files/schema discovery, RG/ripgrep inventories, existing tests) and honest
    limits (static inspection, no live/paid runs, no behavior change proof).
  - Confirm only existing schema is `contracts/evidence/evidence.schema.json`;
    list current parity/golden-vector coverage and all gaps; note #108 owns
    candidate comparison and human decision, #106 owns adoption/versioning.

## Non-Goals

- No code/schema/contract/fixture changes, new JSON Schema/TS types, migration,
  rename/move, dependency install/adoption, policy/CI/hook change, extra
  store/registry/engine, runtime behavior change, skill/runner/model/network/
  paid draw or tag.
- No candidate library comparison or measurements (SPEC-0178/#108); no
  acceptance of an architecture/ADR or authoring tool; no rewrite of historical/
  frozen artifacts; no claim that inventory changes runtime guarantees.

## Acceptance Criteria

1. `docs/analysis/architecture/schema-typing-inventory.md` inventories every
   listed published evidence/contract family with exact paths, version,
   validator/owner, schema/TS status, fixtures/evidence, effect/trust boundary,
   validation-layer separation, consumers and compatibility constraints; it
   distinguishes facts from proposals, identifies all gaps and states current
   EvidenceReceipt-only schema status truthfully; includes the proposed activation
   decomposition target map and bounded follow-up constraints without moving code.
2. The proposal defines target ownership/authoring/compatibility policy, exact
   before/after ownership map without assuming migration, version/unknown-field/
   no-rehash rules, structural vs semantic/contextual/policy separation,
   dev-only tooling and concrete bounded next slices (including #108 baseline).
3. `docs/evals/schema-typing-inventory.md` records exact read-only commands/
   results/counts and honest limits; #108 baseline is explicit and no code,
   schema, dependency, policy, CI or historical artifact changed.
4. Only the 3 declared files change; `check-evidence`, full lib tests and
   `spec-check` pass; spec Results/status updated.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST produce a read-only, model-free
  inventory of all published evidence/contract families with exact paths,
  versions, runtime validators/owners, formal schema/TS type status,
  fixtures/golden vectors, effect/trust boundaries, validation-layer separation,
  consumers and compatibility constraints. It MUST distinguish current facts
  from proposed ownership/compatibility policy and provide an exact before/after
  ownership map without code moves, including the proposed activation pure/domain
  vs adapter decomposition, legacy wrapper/test split and follow-up acceptance
  constraints. It MUST record exact read-only commands/
  results/counts and honest limits in evidence. It MUST NOT change code/schema/
  contracts/fixtures/runtime behavior, install/adopt dependencies, migrate or
  rename files, change policy/CI, run paid/model/network draws or tag. It SHOULD
  reuse existing architecture/evidence vocabulary and leave candidate comparison
  to SPEC-0178/#108.
- Entities: EvidenceReceipt, ReviewPacket/Findings/Verdict/GateDecision,
  ImplementationContract/Receipt, ExperimentContract, CapabilityProfile v1 and
  activation backup/receipt, SpecContract/readiness, DecisionRecord/DecisionFrontier/
  domain projection/decision contract, controlled-language records, bootstrap
  observation/plan/readiness/apply/operational artifacts, E3/frozen fixtures,
  eval runs/cases/manifests/metrics/evidence pages, structural vs semantic vs
  contextual trust vs policy validation, schema/type owner, compatibility and
  migration/no-rehash policy.
- Approach: Inspect code/docs/contracts/specs/tests with read-only searches;
  build the matrix and proposed policy; record command outputs/counts and gaps
  in evidence; run gates/spec-check; no runtime or schema edits.
- Structure: `docs/analysis/architecture/schema-typing-inventory.md`,
  `docs/evals/schema-typing-inventory.md`, this spec.
- Operations: Step 1 inventory schema/type/validator files and docs with exact
  counts/paths. Step 2 enumerate artifact families and validation/trust layers,
  facts vs gaps. Step 3 write proposed ownership/compatibility policy and
  before/after map, mark decisions proposed and #108 inputs. Step 4 write
  evidence commands/results/limits, update spec Results/status implemented, run
  listed gates and spec-check `--base HEAD~1`, confirm only 3 files changed.
- Norms: Normative architecture/ADR boundaries per `docs/architecture.md`; pure
  read-only model-free; truthful counts/no fabricated coverage; concise docs;
  Conventional Commit locally, no push.
- Safeguards: Do not modify source/contracts/schema/fixtures/history or adopt
  tooling/dependencies; do not invent new runtime contracts or duplicate stores;
  do not overstate typed/schema coverage; restore temp artifacts.
- Tests: JSON/schema file discovery assertions, family inventory completeness,
  read-only command outputs/counts, evidence audit, full lib tests, spec-check.

## Results

Implemented docs/evidence/spec only; no code, schema, contract, fixture,
dependency, migration, policy/CI or historical artifact changed.

- Inventory and proposed (unadopted) target state:
  `docs/analysis/architecture/schema-typing-inventory.md` (Part A current-state
  facts for all listed families with paths, versions, validators/owners,
  schema/TS status, fixtures/golden vectors, effect/trust boundaries,
  validation-layer separation, consumers, compatibility constraints and gaps;
  Part B proposed ownership/compatibility policy, exact before/after map,
  bounded next slices/#108 baseline and the proposed activation pure/adapter
  decomposition with legacy wrappers, test split and behavior-preserving
  follow-up criteria; marked proposed/unadopted).
- Model-free evidence:
  `docs/evals/schema-typing-inventory.md` (exact read-only commands/results/
  counts, single-schema confirmation `contracts/evidence/evidence.schema.json`,
  parity/golden coverage, #108 baseline and honest limits).
- Gates run in the worktree:
  - `node scripts/check-evidence.mjs` -> exit 0, `6 documents, 0 errors, 0
    warnings; current detector cf2e2e319d975a5b`.
  - `node --test scripts/lib/*.test.mjs` -> exit 0, `tests 448`, `pass 448`,
    `fail 0`.
  - `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0177-schema-typing-inventory.md --base HEAD~1`
    -> exit 0, `ok docs/specs/active/SPEC-0177-schema-typing-inventory.md —
    contract holds` after the implementation commit.
- Scope check: only the three declared files changed
  (`docs/analysis/architecture/schema-typing-inventory.md`,
  `docs/evals/schema-typing-inventory.md`, this spec); no push, install,
  adoption, tag or historical rewrite.
- Review correction pass (same three files): corrected decision-family
  `schema_version` emission facts (`decision-frontier` and `domain-projection`
  emit it; `decision-integrity` normalized records and `validateDomainItem`
  items omit it), prompt `contract_sha` coverage (27/40; 13 historical prompts
  without it), pdlc run-file counts (222 tracked = 72 top-level [71 JSON +
  `runs/README.md`] + 150 metrics) and prose/controlled-language validator
  attribution (`compareFixture` is in `prose.mjs`, not
  `controlled-language.mjs`); gates/check-evidence/spec-check re-run green.
