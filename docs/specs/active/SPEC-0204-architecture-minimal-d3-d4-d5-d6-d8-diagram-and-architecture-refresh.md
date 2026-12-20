---
id: SPEC-0204
title: Minimal D3/D4/D5/D6/D8 diagram and architecture refresh
status: ready
priority: high
milestone: V2.29.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-230
profile: feature
created_at: 2026-12-19
updated_at: 2026-12-19
source_docs:
  - backlog/tasks/task-230 - architecture-minimal-D3-D4-D5-D6-D8-diagram-and-architecture-refresh.md
  - 'https://github.com/ricardowendell/peritia/issues/114'
  - docs/specs/active/SPEC-0202-evidence-review-collector-and-store-io-typed-adapters.md
  - docs/specs/active/SPEC-0199-activation-typed-effect-adapters-and-independent-differential-oracle.md
  - docs/specs/active/SPEC-0201-assurance-review-gate-and-implementation-receipt-pure-typed-predicates.md
  - docs/analysis/evidence/domain-context-map.md
  - docs/architecture.md
  - contracts/evidence/README.md
  - docs/analysis/profiles/activation.md
  - docs/diagrams/README.md
  - scripts/lib/docs-assurance.mjs
  - scripts/lib/docs-assurance.test.mjs
  - scripts/check-docs-assurance.mjs
  - docs/evals/diagrams-assurance.md
  - docs/evals/architecture-assessment.md
depends_on:
  - SPEC-0202-evidence-review-collector-and-store-io-typed-adapters
blocks: []
files:
  - docs/architecture.md
  - contracts/evidence/README.md
  - docs/analysis/profiles/activation.md
  - docs/diagrams/README.md
  - scripts/lib/docs-assurance.mjs
  - scripts/lib/docs-assurance.test.mjs
  - scripts/lib/evidence-contract-typed.test.mjs
  - docs/evals/diagrams-refresh.md
  - docs/specs/active/SPEC-0204-architecture-minimal-d3-d4-d5-d6-d8-diagram-and-architecture-refresh.md
tests:
  - node --test scripts/lib/docs-assurance.test.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0204-architecture-minimal-d3-d4-d5-d6-d8-diagram-and-architecture-refresh.md --base HEAD~1
---

# SPEC-0204: Minimal D3/D4/D5/D6/D8 diagram and architecture refresh

> **V2.29.0 bounded slice.** Deliver the bounded #114 minimal diagram/architecture refresh coordinated with V2.29.0: update D3 component architecture, add D4 DDD context map from the evidence domain analysis, refresh D5 evidence lifecycle, and register/update D6 activation state machine and D8 actual dependency view with canonical sources/registry/accessibility/docs-assurance validation and evidence. Docs/documentation-check only: no code/runtime/schema/policy/authority change or D7/D9/D10/D11 publication.

## Purpose

After activation and evidence domain slices establish new pure/adapter boundaries and typed contracts, the canonical architecture/diagram sources are stale and D4/D6/D8 are missing from the registry. #114 requires canonical diagrams owned by one source, truthful current-versus-proposed status, accessible text equivalents and executable docs assurance. This minimal slice refreshes only D3/D4/D5/D6/D8 and their registry/validation so the architecture documentation matches implemented modules without expanding into the rest of the diagram portfolio.

## User Outcome

`docs/architecture.md`, `contracts/evidence/README.md`, `docs/analysis/profiles/activation.md` and `docs/diagrams/README.md` show truthful D3/D4/D5/D6/D8 canonical diagrams/accessible descriptions with actual paths/import direction/boundaries and current-versus-proposed status; docs-assurance validates the scoped Mermaid/registry/source references; evidence records exact commands/results/accessibility/render limits without claiming visual/browser verification.

## Scope

- The implementation MUST refresh D3 component architecture in `docs/architecture.md` for the actual `src/kernel`, `src/capabilities`, `src/adapters/activation|evidence`, `src/cli`, `scripts`, `bin`, skills/eval-lab boundaries and add D4 DDD context map source (using the #121 evidence domain context map as accessible/owned reference) with actual-versus-proposed labeling and explicit import/authority/effect direction.
- The implementation MUST refresh D5 evidence lifecycle in `contracts/evidence/README.md` for typed contract/store/collector/gate boundaries and add D6 activation state-machine source in `docs/analysis/profiles/activation.md` (states/guards/authority/recovery/refusal distinctions without false success) and D8 actual dependency-view source with deterministic current baseline, tool/config/commit provenance and clear generated/current-versus-proposed labeling.
- The implementation MUST register D4/D6/D8 and update D3/D5 rows in `docs/diagrams/README.md` using the existing registry columns/canonical-source rule/owner-source-accessible-text/status/model-ADR-test/regeneration/review-trigger conventions, ensure all registered Mermaid blocks carry `%% diagram-id: <ID>` and accessible text references, and avoid duplicating diagrams across owner docs.
- The implementation MUST update `scripts/lib/docs-assurance.mjs` and `scripts/lib/docs-assurance.test.mjs` only as needed to validate the refreshed/new scoped diagram sources, required IDs and registry/source consistency (including `docs/analysis/profiles/activation.md` scope if added), preserving deterministic pure no-dependency/no-render/no-network checks and existing validation coverage.
- The implementation MUST create `docs/evals/diagrams-refresh.md` with exact model-free commands/results/counts, changed diagram/registry/required-ID scope, docs-assurance outcomes, source/commit/tool provenance, accessible-text checks and honest visual/browser/GitHub/rendering/external-consumer unverified limits; no visual approval claim may be made.
- The implementation MUST NOT change production code/scripts/bin/skills/contracts/schemas/package/lock/CI/policy/authority, publish D7/D9/D10/D11 or other deferred diagrams, rewrite historical specs/runs/evals/ADRs, edit `docs/README.md`, or change files outside the nine declared files.
- The implementation SHOULD keep the refresh minimal and truthful to implemented V2.29.0 boundaries, name proposed changes explicitly, and leave historical diagram evidence pages untouched while linking current evidence.
- The implementation MUST update only the frozen `contracts/evidence/README.md` hash expectation in `scripts/lib/evidence-contract-typed.test.mjs` to the refreshed D5 document's SHA-256, preserving every other frozen artifact hash, fixture oracle and behavior assertion in that test.

## Non-Goals

- Out of scope: code/runtime changes beyond the declared files, new policy or authority layers, unapproved dependencies or package scripts/CI/bundler, schema/storage/format/authority/CLI behavior changes, D4/D6/D7/D8/D9/D10/D11 publication unless explicitly declared, historical evidence/spec/ADR/run rewrites, `docs/README.md` edits, global/real-project mutation, paid/model/network runtime draws or tags.
- Deferred items named in the slice scope remain queued for later approved specs and carry no approval in this spec.

## Acceptance Criteria

1. D3/D4/D5/D6/D8 canonical sources and registry rows are present, accurate to current implementation/target labels, use unique canonical Mermaid source IDs/accessible references and avoid duplicate owners/diagrams.
2. `docs/architecture.md` records the implemented pure/adapter direction/layout facts and D4 context map without inventing policy or publishing deferred D7/D9/D10/D11.
3. Updated docs-assurance checks/tests and required/source registry validation pass with deterministic read-only behavior; evidence records exact commands/results/limits and no unverified render claim.
4. Only the nine declared files change; no code/runtime/schema/authority/dependency/package/CI/history/docs README edit or global/paid draw.
5. All declared gates pass and spec-check holds for the bounded #114 refresh.

## Open Questions

None.

## Prompt Notes

- **Entities:** `docs/architecture.md`, `contracts/evidence/README.md`, `docs/analysis/profiles/activation.md` and `docs/diagrams/README.md` show truthful D3/D4/D5/D6/D8 canonical diagrams/accessible descriptions with actual paths/import direction/boundaries and current-versus-proposed status; docs-assurance validates the scoped Mermaid/registry/source references; evidence records exact commands/results/accessibility/render limits without claiming visual/browser verification.
- **Approach:** Read the declared source docs and current implementation, implement only this bounded slice, validate with isolated model-free fixtures and the declared gates, record exact evidence/results/limits, update this spec's Results and `status: implemented`, and commit locally without push or tag.
- **Norms:** Evidence over opinion; preserve compatibility, wire/digest/schema/authority/behavior contracts and existing tests; isolate temp fixtures, clean up, no global/real-project mutation, and distinguish observed from unverified claims.
- **Safeguards:** Never edit files outside the 9 declared files, change unapproved behavior/dependencies/policy/authority/CI, weaken tests, fabricate results/coverage/security claims, rewrite historical provenance, mutate global state or push/tag; stop and report a blocker rather than bypassing a hard constraint.
