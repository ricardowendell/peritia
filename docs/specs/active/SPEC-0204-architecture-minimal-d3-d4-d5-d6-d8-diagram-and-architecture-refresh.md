---
id: SPEC-0204
title: Minimal D3/D4/D5/D6/D8 diagram and architecture refresh
status: implemented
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

## Results

Implemented for `V2.29.0` (`TASK-230`; #114 minimal refresh) on a branch based
on `3d181b2` (approved scope amendment `docs(specs): add frozen D5 hash
expectation update to SPEC-0204`; D8 baseline observed at `6ed3790`) with
exactly the nine declared files changed and no code/runtime/schema/authority/
dependency/package/lock/CI/policy/history/`docs/README.md` change, global/real
project mutation, paid/model/network draw, push or tag.

- **D3/D4/D8 (`docs/architecture.md`):** refreshed D3 for actual strict-TS pure
  capabilities (`src/capabilities/{evidence,exploration,profiles}`), explicit
  effect adapters (`src/adapters/activation|evidence`), `src/cli` Commander
  pilot, `src/kernel`, legacy `scripts/lib` facades, eval lab, skills and the
  four known debt edges with a current-vs-proposed split and no orchestration;
  added D4 (`%% diagram-id: D4`) with analytical Intent/Verification/Evidence/
  Assurance plus supporting contexts, caller-authority/effect boundaries,
  current-vs-proposed labels and one canonical-source rule, using the #121
  domain context map/evidence as source reference while labelling delivered
  SPEC-0199/0200/0201/0202 modules actual; added D8 (`%% diagram-id: D8`) with
  collapsed observed graph, 162 modules/524 dependencies/0 violations baseline
  at `6ed3790`, dependency-cruiser 18.9.1/@swc 1.16.31/config provenance and
  regeneration rule; updated rules/fitness text only factually for the
  implemented layout and 13-rule boundary configuration.
- **D5 (`contracts/evidence/README.md`):** refreshed lifecycle for pure typed
  contract/eligibility/gate boundaries, collector/store adapters, read-only
  queries, store states/limits, separate pure assessment versus enforced
  boundary, never-trust-uplift and ADR-0009/ADR-0010 limits.
- **D6 (`docs/analysis/profiles/activation.md`):** added `%% diagram-id: D6`
  state machine and accessible legend covering exact plan digest/`--yes`,
  cooperative lock refusal, durable journal phases, verified observed
  restoration versus `recovery-required`, rollback drift refusal, interrupted
  reconciliation, no-op idempotence, unknown/refusal and durability limits.
- **Registry/docs-assurance:** updated D3/D5 rows and added D4/D6/D8 rows with
  all nine required columns, unique canonical sources, owner/source/accessible
  references and review/regeneration metadata; added
  `docs/analysis/profiles/activation.md` to `SCOPED_DOCS` (7 documents) and
  `D4,D6,D8` to `REQUIRED_DIAGRAM_IDS`; tests updated with positive/negative
  required-ID, source, accessible-reference and unregistered-ID coverage,
  preserving deterministic pure/no-dependency/no-render/no-network checks.
- **Scope amendment `3d181b2` / frozen hash:** changed only the expected
  SHA-256 of `contracts/evidence/README.md` in
  `scripts/lib/evidence-contract-typed.test.mjs` from
  `e2b3c62567cc2e2bb3e155fbf65fd4ff51605f1ec4021ba8aac4ed0b7b59bd10` to
  `4204276eb26d4fb79c4837bb52871315b726d0c8d40813d56d7ef39804d0e811`; every
  other frozen artifact hash, fixture oracle and behavior assertion is
  unchanged. The hash changed because the living contract README document's
  D5 diagram/accessible text was refreshed; no evidence-contract schema,
  version, fixture, digest, error code, authority or runtime behavior changed.
- **Evidence:** `docs/evals/diagrams-refresh.md` records exact commands,
  results, counts, scope, provenance, hash change, accessible/registry checks,
  observed-versus-unverified rendering/external limits and no visual approval
  claim.

**Gates observed (all exit 0):** `node --test scripts/lib/docs-assurance.test.mjs`
15/15; `node --test scripts/lib/evidence-contract-typed.test.mjs` 12/12;
`node --test scripts/lib/*.test.mjs` 705/705 (0 fail);
`node --test scripts/lib/evals/*.test.mjs` 575/575; `node --test
skills/bootstrap-project-harness/scripts/*.test.mjs` 90/90; `node
scripts/check-sensor-parity.mjs` 2/2; `node scripts/check-docs-assurance.mjs`
(7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 advisory external links not
fetched; 0 errors, 0 warnings); `npx tsc --noEmit` no errors; `npm run
--silent boundaries` 162 modules / 524 dependencies / 0 violations; `node
scripts/check-capability-transparency.mjs` 6 documents; `node
scripts/check-catalog.mjs` 15 checks / 4 profiles / 7 intentional differences;
`node scripts/check-evidence.mjs` 6 documents / 0 errors / 0 warnings; `node
scripts/validate-skills.mjs --root skills` 18 SKILL.md clear; `node
scripts/eval.mjs check --root skills` 137 cases / 135 runnable / 2 manual /
135 staged / no findings; `node scripts/spec-check.mjs --spec
docs/specs/active/SPEC-0204-architecture-minimal-d3-d4-d5-d6-d8-diagram-and-architecture-refresh.md
--base HEAD~1` and `--base main` hold (exit 0; one pre-existing
`depends_on-asymmetric` warning because SPEC-0202 does not list SPEC-0204 in
`blocks:`); `git diff --check` clean; `git diff --name-only 3d181b2` lists
exactly the nine declared files; normal pre-commit hook passed. No blockers.
Residual limits: static checks do not prove semantic diagram correctness;
browser/GitHub/Mermaid rendering, assistive technology, themes and external
consumers were not observed; external links are advisory and never fetched;
historical specs/runs/evals remain exempt provenance; D7/D9/D10/D11 remain
deferred.

## Prompt Notes

- **Entities:** `docs/architecture.md`, `contracts/evidence/README.md`, `docs/analysis/profiles/activation.md` and `docs/diagrams/README.md` show truthful D3/D4/D5/D6/D8 canonical diagrams/accessible descriptions with actual paths/import direction/boundaries and current-versus-proposed status; docs-assurance validates the scoped Mermaid/registry/source references; evidence records exact commands/results/accessibility/render limits without claiming visual/browser verification.
- **Approach:** Read the declared source docs and current implementation, implement only this bounded slice, validate with isolated model-free fixtures and the declared gates, record exact evidence/results/limits, update this spec's Results and `status: implemented`, and commit locally without push or tag.
- **Norms:** Evidence over opinion; preserve compatibility, wire/digest/schema/authority/behavior contracts and existing tests; isolate temp fixtures, clean up, no global/real-project mutation, and distinguish observed from unverified claims.
- **Safeguards:** Never edit files outside the 9 declared files, change unapproved behavior/dependencies/policy/authority/CI, weaken tests, fabricate results/coverage/security claims, rewrite historical provenance, mutate global state or push/tag; stop and report a blocker rather than bypassing a hard constraint.
