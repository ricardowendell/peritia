---
spec: SPEC-0177
spec_sha: 2822e94783b92536472c076cba72cff9536e5f4497ca5e526c9f1a87fa41e2a2
contract_sha: 4d19deebe792ac7052b2813baec81eaa10cd1b207b90a5c75936e215fa0bd07e
---

# Implementation Prompt: SPEC-0177 Evidence schema, TypeScript typing inventory and compatibility ownership policy

## Source Spec

- docs/specs/active/SPEC-0177-schema-typing-inventory.md

## Requirements

- [required] [OB-1] MUST produce a read-only model-free inventory of all published evidence/contract families with exact paths, versions, runtime validators/owners, schema/TS type status, fixtures/golden vectors, effect/trust boundaries, validation-layer separation, consumers and compatibility constraints (source: SPEC-0177 OB-1).
- [required] [OB-2] MUST distinguish facts from proposed ownership/compatibility policy and provide exact before/after ownership map without code moves, including proposed activation pure-domain vs adapter decomposition and follow-up acceptance constraints (source: SPEC-0177 OB-2).
- [required] [OB-3] MUST record exact read-only commands/results/counts and honest limits in evidence (source: SPEC-0177 OB-3).
- [required] [OB-4] MUST NOT change code/schema/contracts/fixtures/runtime behavior, install/adopt dependencies, migrate/rename files, change policy/CI, run paid/model/network draws or tag (source: SPEC-0177 OB-4).
- [suggested] [OB-5] SHOULD reuse existing architecture/evidence vocabulary and leave candidate comparison to SPEC-0178/#108 (source: SPEC-0177 OB-5).
- [required] Cover all families incl EvidenceReceipt, review, implementation, experiment, profile/activation, spec/decision/domain/controlled-language/bootstrap/eval artifacts, facts vs gaps, compatibility policy and activation decomposition candidate (source: SPEC-0177 Scope F0–F1).

## Entities

- [required] EvidenceReceipt, ReviewPacket/Findings/Verdict/GateDecision, ImplementationContract/Receipt, ExperimentContract, CapabilityProfile v1 and activation backup/receipt, SpecContract/readiness, DecisionRecord/DecisionFrontier/domain projection/decision contract, controlled-language, bootstrap observation/plan/readiness/apply/operational artifacts, E3/frozen fixtures, eval runs/cases/manifests/metrics/evidence pages, validation layers, owner, compatibility policy, activation decomposition modules/adapters (source: SPEC-0177 Prompt Notes Entities).

## Approach

- [required] Inspect code/docs/contracts/specs/tests read-only; build family matrix and proposed ownership/compatibility/decomposition policy; record exact commands/results/counts/gaps in evidence; run gates/spec-check; no runtime or schema edits (source: SPEC-0177 Prompt Notes Approach).

## Structure

- [write] `docs/analysis/architecture/schema-typing-inventory.md` (source: SPEC-0177 files)
- [write] `docs/evals/schema-typing-inventory.md` (source: SPEC-0177 files)
- [write] `docs/specs/active/SPEC-0177-schema-typing-inventory.md` (source: SPEC-0177 files)
- [read] `docs/architecture.md` (source: SPEC-0177 source docs)
- [read] `contracts/evidence/README.md` (source: SPEC-0177 source docs)
- [read] `contracts/review/README.md` (source: SPEC-0177 source docs)
- [read] `docs/glossary.md` (source: SPEC-0177 source docs)
- [read] `docs/decisions/ADR-0007-modular-node-typescript-core.md` (source: SPEC-0177 source docs)
- [read] `docs/decisions/ADR-0008-narrow-pure-kernel.md` (source: SPEC-0177 source docs)
- [read] `docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md` (source: SPEC-0177 source docs)
- [read] `docs/specs/active/SPEC-0177-schema-typing-inventory.md` (source: SPEC-0177 spec)
- [read] `backlog/tasks/task-200 - architecture-inventory-evidence-schemas-TypeScript-typing-ownership-and-compatibility-policy.md` (source: SPEC-0177 source docs)

## Operations

- [required] Step 1: Read-only inventory of schema/type/validator files, code/docs/specs/fixtures with exact commands/counts. Step 2: Enumerate families and validation/trust layers, record facts vs gaps and activation decomposition target map. Step 3: Write proposed ownership/compatibility policy and before/after map. Step 4: Write evidence commands/results/limits, update spec Results/status implemented, run listed gates and spec-check `--base HEAD~1`, confirm only 3 files changed. (source: SPEC-0177 Scope F0–F1, AC-1–AC-4)

## Norms

- [required] Pure read-only model-free; truthful counts/no fabricated coverage; reuse architecture/evidence vocabulary; Conventional Commit locally, no push (source: SPEC-0177 Prompt Notes Norms).

## Safeguards

- [required] Do not modify source/contracts/schema/fixtures/history or adopt tooling/dependencies; no new runtime contracts/stores; do not overstate typed/schema coverage; restore temp artifacts; no policy/CI/paid model/network/tag (source: SPEC-0177 Non-Goals/Safeguards).

## Verification

- [required] [AC-1] Verify `docs/analysis/architecture/schema-typing-inventory.md` inventories every listed family with paths/versions/validators/owners/schema/TS status/fixtures/trust boundaries/validation layers/consumers/compatibility and facts vs gaps, including activation pure/adapter target decomposition. (source: SPEC-0177 AC-1)
- [required] [AC-2] Verify proposed target ownership/authoring/compatibility policy, exact before/after map without migration, version/unknown-field/no-rehash rules, separation and bounded next slices/#108 baseline. (source: SPEC-0177 AC-2)
- [required] [AC-3] Verify `docs/evals/schema-typing-inventory.md` records exact read-only commands/results/counts/limits; no code/schema/dependency/policy/CI/history changed. (source: SPEC-0177 AC-3)
- [required] [AC-4] Run listed tests/gates and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0177-schema-typing-inventory.md --base HEAD~1`; confirm only 3 declared files change and update spec Results/status (source: SPEC-0177 AC-4).

Done when every acceptance criterion passes, listed gates are green with only declared files changed, and this spec's Results and status are updated.
