---
spec: SPEC-0174
spec_sha: 25d3d85e2747484a33be60b9769d4b7a7d891cf6decf36dc07bfeccb50b41484
contract_sha: e8ac17dc7b6b14356960d753e0868107017afbbc05223a14d98e7c52605413c0
---

# Implementation Prompt: SPEC-0174 Relevant evidence binding and evidence schema/lineage parity

## Source Spec

- docs/specs/active/SPEC-0174-relevant-evidence-lineage.md

## Requirements

- [required] [OB-1] MUST bind implementation runs/evidence to current subject/policy/input/oracle and reject unrelated passing evidence as proof of an AC/OB (source: SPEC-0174 OB-1).
- [required] [OB-2] MUST require an explicit eligibility mapping owned by caller/observed context (not self-declared receipt/findings artifacts) to deterministic predicates/runs or an explicitly identified semantic judgment (source: SPEC-0174 OB-2).
- [required] [OB-3] MUST keep existing artifact schema versions unchanged pending #106 (source: SPEC-0174 OB-3).
- [required] [OB-4] MUST validate review-coverage evidence refs against actual packet observations/support types and reject unresolved deterministic support while permitting explicit semantic judgment for subjective ACs (source: SPEC-0174 OB-4).
- [required] [OB-5] MUST align JSON Schema and runtime structural rules for absent base, timestamps, derived_from, unknown fields and duplicate predicates with differential fixtures/golden vectors (source: SPEC-0174 OB-5).
- [required] [OB-6] MUST require resolved immutable parent + artifact sufficiency + digest/identity match for regrades and reject unknown->equivalent inference (source: SPEC-0174 OB-6).
- [required] [OB-7] MUST preserve historical artifact readability, frozen assessment fixture outputs and legacy advisory limits with honest labels (source: SPEC-0174 OB-7).
- [required] [OB-8] MUST NOT introduce a new schema family/version without #106 coordination, new obligation semantics/engine, runtime dependency, frozen artifact rewrite, model/network/paid draw, policy/CI change or tag (source: SPEC-0174 OB-8).
- [suggested] [OB-9] SHOULD reuse existing AC/OB IDs, evidence/review vocabulary and pure modules (source: SPEC-0174 OB-9).
- [required] Cover implementation run/evidence binding, AC/OB deterministic/semantic support, review coverage resolution, schema/runtime differential fixtures/golden vectors and regrade immutable-parent lineage (source: SPEC-0174 Scope F0–F2).

## Entities

- [required] Implementation receipt, Evidence receipt, Subject, Predicate result, Execution identity, Grading identity, Derived grading, ReviewPacket, ReviewFindings, AcceptanceCriterion, obligation/AC eligibility binding, deterministic support, semantic judgment, observed run, evidence reference, schema/runtime parity, canonical golden vector, immutable parent lineage, artifact sufficiency, legacy advisory mode (source: SPEC-0174 Prompt Notes Entities).

## Approach

- [required] Inspect current implementation-receipt, review-gate coverage, evidence-contract/schema, regrade eligibility, fixtures and docs; define explicit observation/eligibility/support rules preserving compatibility; implement pure changes and differential fixtures/tests; update docs/README/evidence; run gates and spec-check (source: SPEC-0174 Prompt Notes Approach).
- [suggested] SHOULD reuse existing AC/OB IDs, evidence/review vocabulary, `projectImplementationReceipt`, `validateReceipt`, `regradeEligibility`, `evaluateReviewGate`, canonical/digest helpers and pure modules (source: SPEC-0174 OB-9).

## Structure

- [write] `scripts/lib/implementation-receipt.mjs` (source: SPEC-0174 files)
- [write] `scripts/lib/implementation-receipt.test.mjs` (source: SPEC-0174 files)
- [write] `scripts/lib/fixtures/implementation-receipts.json` (source: SPEC-0174 files)
- [write] `scripts/lib/evidence-contract.mjs` (source: SPEC-0174 files)
- [write] `scripts/lib/evidence-contract.test.mjs` (source: SPEC-0174 files)
- [write] `scripts/lib/review-gate.mjs` (source: SPEC-0174 files)
- [write] `scripts/lib/review-gate.test.mjs` (source: SPEC-0174 files)
- [write] `contracts/evidence/evidence.schema.json` (source: SPEC-0174 files)
- [write] `contracts/evidence/fixtures/schema-parity.json` (source: SPEC-0174 files)
- [write] `contracts/evidence/README.md` (source: SPEC-0174 files)
- [write] `docs/analysis/evidence/relevance-lineage.md` (source: SPEC-0174 files)
- [write] `docs/evals/evidence-lineage.md` (source: SPEC-0174 files)
- [write] `docs/specs/active/SPEC-0174-relevant-evidence-lineage.md` (source: SPEC-0174 files)
- [read] `backlog/tasks/task-197 - evidence-bind-implementation-review-evidence-to-relevance-and-make-schema-lineage-parity-explicit.md` (source: SPEC-0174 source docs)
- [read] `docs/glossary.md` (source: SPEC-0174 source docs)
- [read] `docs/architecture.md` (source: SPEC-0174 source docs)
- [read] `contracts/evidence/README.md` (source: SPEC-0174 source docs)
- [read] `docs/evals/implementation-receipts.md` (source: SPEC-0174 source docs)
- [read] `docs/evals/review-gate-integration.md` (source: SPEC-0174 source docs)
- [read] `docs/specs/active/SPEC-0121-shared-evidence-contract.md` (source: SPEC-0174 source docs)
- [read] `docs/specs/active/SPEC-0145-implementation-receipt.md` (source: SPEC-0174 source docs)
- [read] `docs/specs/active/SPEC-0173-enforced-review-boundary.md` (source: SPEC-0174 source docs)
- [read] `docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md` (source: SPEC-0174 source docs)

## Operations

- [required] Step 1 (test red): add tests in `implementation-receipt.test.mjs`, `review-gate.test.mjs`, `evidence-contract.test.mjs` for unrelated green run rejection, missing/stale/unverified run binding, caller-context eligibility map deterministic vs explicit semantic judgment, coverage evidence-ref resolution/support types/subjective AC semantic support, schema/runtime differential absent-base/timestamp/derived_from/unknown-field/duplicate-predicate fixtures + canonical golden vectors, regrade missing/incorrect parent/artifact/identity/unknown-equivalence vs valid cases, and preserved frozen assessment readability; run the tests and see them fail before implementation. (source: SPEC-0174 AC-1–AC-3)
- [required] Step 2 (implementation): update `scripts/lib/implementation-receipt.mjs` to bind observed runs/evidence to current subject/policy/input/oracle, require caller/observed AC/OB eligibility mapping and preserve explicit semantic/advisory labels; update `scripts/lib/review-gate.mjs` enforced coverage evidence-ref/support resolution without changing pure assessment/frozen outputs; keep schema versions unchanged. (source: SPEC-0174 Scope F0, AC-1–AC-2)
- [required] Step 3 (schema/lineage): update `scripts/lib/evidence-contract.mjs` runtime structural rules (reject absent `subject.base` matching schema v1 explicit null|digest; timestamps, conditional derived_from, unknown fields, duplicate predicates), add `contracts/evidence/fixtures/schema-parity.json` differential fixtures + golden vectors and tests reading `evidence.schema.json` for parity without a runtime dependency; tighten `regradeEligibility` immutable-parent/digest/identity/artifact rules; update `contracts/evidence/README.md`. (source: SPEC-0174 Scope F1, AC-3)
- [required] Step 4 (fixtures/docs/evidence): update `scripts/lib/fixtures/implementation-receipts.json` coverage while preserving existing scenario meaning and historical readability; write `docs/analysis/evidence/relevance-lineage.md` and `docs/evals/evidence-lineage.md` with protocol/exact commands/results/compatibility/limits; update spec Results/status implemented. (source: SPEC-0174 Scope F2, AC-1–AC-4)
- [required] Step 5 (verify): run all listed tests, `node --test scripts/lib/*.test.mjs`, `node scripts/check-evidence.mjs`, `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0174-relevant-evidence-lineage.md --base HEAD~1`; confirm only the 13 declared files change and no frozen artifacts/schema version changes. (source: SPEC-0174 AC-4)

## Norms

- [required] Pure deterministic modules per `docs/architecture.md`; explicit structural vs semantic/contextual trust boundaries; concise truthful docs; no fabricated schema/crypto claims; commit locally with Conventional Commits, no push (source: SPEC-0174 Prompt Notes Norms).
- [suggested] SHOULD reuse existing AC/OB IDs, evidence/review vocabulary and existing pure modules (source: SPEC-0174 OB-9).

## Safeguards

- [required] Do not rewrite frozen review fixtures/E3, historical receipts/runs or old evidence pages; do not silently rehash historical artifacts or bump schema versions without #106 coordination; no new schema family, obligation semantics, runtime JSON Schema dependency, skill, runner, model/network/paid draw, policy/CI change or tag (source: SPEC-0174 Non-Goals/Safeguards).
- [required] Do not require synthetic test proof for subjective ACs; keep semantic judgment explicitly labeled and never promote it to deterministic proof; do not change collector/enforcement CLI/provenance classification from SPEC-0173; restore temporary artifacts (source: SPEC-0174 Non-Goals/Safeguards).

## Verification

- [required] [AC-1] Verify implementation-receipt rejects pass/satisfied backed only by unrelated passing runs/tests or stale/mismatched/unverified runs, requires current subject/policy/input/oracle binding and caller/observed eligible mapping to deterministic predicates/runs or explicit semantic judgment, fails unresolved/ineligible refs with named findings, and permits valid evidenced + explicit semantic/advisory cases with honest labels; verifies receipt readability/existing scenario coverage preserved (source: SPEC-0174 AC-1).
- [required] [AC-2] Verify enforced review-coverage resolves evidence_refs to actual packet observations/checks/receipt results, distinguishes deterministic/semantic/unknown support, validates criterion/finding relationships, rejects unresolved/invalid deterministic support, permits subjective AC explicit semantic judgment without synthetic tests, and preserves frozen assessment behavior/fixture outputs + legacy advisory limits (source: SPEC-0174 AC-2).
- [required] [AC-3] Verify evidence schema/runtime agree for absent `subject.base`, timestamp validity, derived_from conditionals, unknown fields and duplicate predicates via `schema-parity.json` differential fixtures/golden vectors reading the published schema without runtime dependency; verify regrade requires resolved immutable parent + sufficient artifact + digest/identity match and rejects missing/incorrect parent, changed execution and unknown-to-equivalent inference; historical artifacts readable/no silent rehash (source: SPEC-0174 AC-3).
- [required] [AC-4] Verify `docs/analysis/evidence/relevance-lineage.md`, `docs/evals/evidence-lineage.md`, `contracts/evidence/README.md` record protocol/exact commands/results/compatibility/limits; run listed tests, full lib tests, `check-evidence`, `spec-check`; confirm only 13 declared files change and update spec Results/status (source: SPEC-0174 AC-4).

Done when every acceptance criterion passes, listed gates are green with only declared files changed, and this spec's Results and status are updated.
