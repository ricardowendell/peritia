---
spec: SPEC-0204
spec_sha: 05f610c7f0aef7d6e1a7e267667d513937e3ae04d2a8dc0093bd76c4ea8c4279
contract_sha: 14810a0f0f211107a30eeff835be36c1a471ad3030d61ee0e23ea826dda5b429
---

# Implementation Prompt: SPEC-0204 Minimal D3/D4/D5/D6/D8 diagram and architecture refresh

## Source Spec

- docs/specs/active/SPEC-0204-architecture-minimal-d3-d4-d5-d6-d8-diagram-and-architecture-refresh.md

## Requirements

- [required] [OB-1] The implementation MUST refresh D3 component architecture in `docs/architecture.md` for the actual `src/kernel`, `src/capabilities`, `src/adapters/activation|evidence`, `src/cli`, `scripts`, `bin`, skills/eval-lab boundaries and add D4 DDD context map source (using the #121 evidence domain context map as accessible/owned reference) with actual-versus-proposed labeling and explicit import/authority/effect direction. (source: SPEC-0204 OB-1).
- [required] [OB-2] The implementation MUST refresh D5 evidence lifecycle in `contracts/evidence/README.md` for typed contract/store/collector/gate boundaries and add D6 activation state-machine source in `docs/analysis/profiles/activation.md` (states/guards/authority/recovery/refusal distinctions without false success) and D8 actual dependency-view source with deterministic current baseline, tool/config/commit provenance and clear generated/current-versus-proposed labeling. (source: SPEC-0204 OB-2).
- [required] [OB-3] The implementation MUST register D4/D6/D8 and update D3/D5 rows in `docs/diagrams/README.md` using the existing registry columns/canonical-source rule/owner-source-accessible-text/status/model-ADR-test/regeneration/review-trigger conventions, ensure all registered Mermaid blocks carry `%% diagram-id: <ID>` and accessible text references, and avoid duplicating diagrams across owner docs. (source: SPEC-0204 OB-3).
- [required] [OB-4] The implementation MUST update `scripts/lib/docs-assurance.mjs` and `scripts/lib/docs-assurance.test.mjs` only as needed to validate the refreshed/new scoped diagram sources, required IDs and registry/source consistency (including `docs/analysis/profiles/activation.md` scope if added), preserving deterministic pure no-dependency/no-render/no-network checks and existing validation coverage. (source: SPEC-0204 OB-4).
- [required] [OB-5] The implementation MUST create `docs/evals/diagrams-refresh.md` with exact model-free commands/results/counts, changed diagram/registry/required-ID scope, docs-assurance outcomes, source/commit/tool provenance, accessible-text checks and honest visual/browser/GitHub/rendering/external-consumer unverified limits; no visual approval claim may be made. (source: SPEC-0204 OB-5).
- [required] [OB-6] The implementation MUST NOT change production code/scripts/bin/skills/contracts/schemas/package/lock/CI/policy/authority, publish D7/D9/D10/D11 or other deferred diagrams, rewrite historical specs/runs/evals/ADRs, edit `docs/README.md`, or change files outside the nine declared files. (source: SPEC-0204 OB-6).
- [suggested] [OB-7] The implementation SHOULD keep the refresh minimal and truthful to implemented V2.29.0 boundaries, name proposed changes explicitly, and leave historical diagram evidence pages untouched while linking current evidence. (source: SPEC-0204 OB-7).
- [required] [OB-8] The implementation MUST update only the frozen `contracts/evidence/README.md` hash expectation in `scripts/lib/evidence-contract-typed.test.mjs` to the refreshed D5 document's SHA-256, preserving every other frozen artifact hash, fixture oracle and behavior assertion in that test. (source: SPEC-0204 OB-8).

## Entities

- [required] `docs/architecture.md`, `contracts/evidence/README.md`, `docs/analysis/profiles/activation.md` and `docs/diagrams/README.md` show truthful D3/D4/D5/D6/D8 canonical diagrams/accessible descriptions with actual paths/import direction/boundaries and current-versus-proposed status; docs-assurance validates the scoped Mermaid/registry/source references; evidence records exact commands/results/accessibility/render limits without claiming visual/browser verification. (source: SPEC-0204 Prompt Notes Entities).
- [required] Files and evidence scope: `docs/architecture.md`, `contracts/evidence/README.md`, `docs/analysis/profiles/activation.md`, `docs/diagrams/README.md`, `scripts/lib/docs-assurance.mjs`, `scripts/lib/docs-assurance.test.mjs`, `scripts/lib/evidence-contract-typed.test.mjs`, `docs/evals/diagrams-refresh.md`, `docs/specs/active/SPEC-0204-architecture-minimal-d3-d4-d5-d6-d8-diagram-and-architecture-refresh.md` (source: SPEC-0204 Prompt Notes Entities).

## Approach

- [required] After activation and evidence domain slices establish new pure/adapter boundaries and typed contracts, the canonical architecture/diagram sources are stale and D4/D6/D8 are missing from the registry. #114 requires canonical diagrams owned by one source, truthful current-versus-proposed status, accessible text equivalents and executable docs assurance. This minimal slice refreshes only D3/D4/D5/D6/D8 and their registry/validation so the architecture documentation matches implemented modules without expanding into the rest of the diagram portfolio. (source: SPEC-0204 Prompt Notes Approach).
- [required] Read declared sources and current implementation, implement only this bounded slice, preserve compatibility/authority/format contracts, use isolated model-free fixtures and cleanup, record exact evidence/results/limits, run all declared gates/spec-check, commit locally without push or tag (source: SPEC-0204 Prompt Notes Approach).

## Structure

- [write] `docs/architecture.md` (source: SPEC-0204 files)
- [write] `contracts/evidence/README.md` (source: SPEC-0204 files)
- [write] `docs/analysis/profiles/activation.md` (source: SPEC-0204 files)
- [write] `docs/diagrams/README.md` (source: SPEC-0204 files)
- [write] `scripts/lib/docs-assurance.mjs` (source: SPEC-0204 files)
- [write] `scripts/lib/docs-assurance.test.mjs` (source: SPEC-0204 files)
- [write] `scripts/lib/evidence-contract-typed.test.mjs` (source: SPEC-0204 files)
- [write] `docs/evals/diagrams-refresh.md` (source: SPEC-0204 files)
- [write] `docs/specs/active/SPEC-0204-architecture-minimal-d3-d4-d5-d6-d8-diagram-and-architecture-refresh.md` (source: SPEC-0204 files)
- [read] `backlog/tasks/task-230 - architecture-minimal-D3-D4-D5-D6-D8-diagram-and-architecture-refresh.md` (source: SPEC-0204 source docs)
- [read] `docs/specs/active/SPEC-0202-evidence-review-collector-and-store-io-typed-adapters.md` (source: SPEC-0204 source docs)
- [read] `docs/specs/active/SPEC-0199-activation-typed-effect-adapters-and-independent-differential-oracle.md` (source: SPEC-0204 source docs)
- [read] `docs/specs/active/SPEC-0201-assurance-review-gate-and-implementation-receipt-pure-typed-predicates.md` (source: SPEC-0204 source docs)
- [read] `docs/architecture.md` (source: SPEC-0204 source docs)
- [read] `contracts/evidence/README.md` (source: SPEC-0204 source docs)
- [read] `docs/analysis/profiles/activation.md` (source: SPEC-0204 source docs)
- [read] `docs/diagrams/README.md` (source: SPEC-0204 source docs)
- [read] `scripts/lib/docs-assurance.mjs` (source: SPEC-0204 source docs)
- [read] `scripts/lib/docs-assurance.test.mjs` (source: SPEC-0204 source docs)
- [read] `scripts/check-docs-assurance.mjs` (source: SPEC-0204 source docs)
- [read] `docs/evals/diagrams-assurance.md` (source: SPEC-0204 source docs)
- [read] `docs/evals/architecture-assessment.md` (source: SPEC-0204 source docs)

## Operations

- [required] Step 1: read the declared specs/ADRs/source and inspect actual current behavior, boundaries and tests before editing (source: SPEC-0204 Scope).
- [required] Step 2: implement the bounded slice in the declared files with isolated temp fixtures/cleanup and no unrelated edits (source: SPEC-0204 Scope).
- [required] Step 3: verify every acceptance criterion and edge/negative case, write the evidence page with exact commands/results/limits and update this spec's Results/status implemented (source: SPEC-0204 Scope).
- [required] Step 4: run all declared tests/gates, confirm exactly the declared files changed and worktree clean, and commit locally with a Conventional Commit without push/tag (source: SPEC-0204 Scope).

## Norms

- [required] Evidence over opinion; preserve compatibility/authority/format/behavior and existing tests; isolate/clean temp fixtures; state observed versus unverified limits; no overclaim (source: SPEC-0204 Prompt Notes Norms).

## Safeguards

- [required] Never edit files outside the 9 declared files; never add unapproved dependencies/scripts/CI/policy/authority/schema behavior; never weaken tests or fabricate results; never rewrite historical evidence; never mutate global/real project state; no push/tag; stop/report on hard-constraint failure (source: SPEC-0204 Prompt Notes Safeguards).

## Verification

- [required] Verify AC-1: D3/D4/D5/D6/D8 canonical sources and registry rows are present, accurate to current implementation/target labels, use unique canonical Mermaid source IDs/accessible references and avoid duplicate owners/diagrams. (source: SPEC-0204 AC-1).
- [required] Verify AC-2: `docs/architecture.md` records the implemented pure/adapter direction/layout facts and D4 context map without inventing policy or publishing deferred D7/D9/D10/D11. (source: SPEC-0204 AC-2).
- [required] Verify AC-3: Updated docs-assurance checks/tests and required/source registry validation pass with deterministic read-only behavior; evidence records exact commands/results/limits and no unverified render claim. (source: SPEC-0204 AC-3).
- [required] Verify AC-4: Only the eight declared files change; no code/runtime/schema/authority/dependency/package/CI/history/docs README edit or global/paid draw. (source: SPEC-0204 AC-4).
- [required] Verify AC-5: All declared gates pass and spec-check holds for the bounded #114 refresh. (source: SPEC-0204 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
