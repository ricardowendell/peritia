---
id: SPEC-0197
title: Evidence domain context map and ownership inventory
status: ready
priority: high
milestone: V2.29.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-223
profile: feature
created_at: 2026-12-19
updated_at: 2026-12-19
source_docs:
  - backlog/tasks/task-223 - evidence-domain-context-map-and-ownership-inventory.md
  - 'https://github.com/ricardowendell/peritia/issues/121'
  - docs/architecture.md
  - docs/glossary.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - docs/decisions/ADR-0010-project-local-evidence-store.md
  - docs/analysis/evidence/lifecycle-inventory.md
  - docs/analysis/architecture/engineering-assessment.md
  - docs/evals/evidence-context.md
  - contracts/evidence/README.md
  - scripts/lib/evidence-contract.mjs
  - scripts/lib/evidence-store-io.mjs
  - scripts/lib/review-gate.mjs
  - scripts/lib/implementation-receipt.mjs
  - scripts/lib/review-collector.mjs
  - src/capabilities/evidence/context.ts
  - src/capabilities/evidence/store.ts
depends_on: []
blocks: []
files:
  - docs/analysis/evidence/domain-context-map.md
  - docs/evals/evidence-domain-map.md
  - docs/specs/active/SPEC-0197-evidence-domain-context-map-and-ownership-inventory.md
tests:
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0197-evidence-domain-context-map-and-ownership-inventory.md --base HEAD~1
---

# SPEC-0197: Evidence domain context map and ownership inventory

> **V2.29.0 bounded slice.** Deliver the bounded #121 slice A read-only domain context map for the evidence/verification/assurance space before any typed migration, with actual owners/types/contracts/consumers, duplication and gaps, and actual-vs-proposed boundaries as D4 source material. Docs only: no code, schema, policy, authority, diagram publication or history change.

## Purpose

The repository has evidence contracts, store/context modules, review gate/collector/receipt logic, evals and assurance flows, but no consolidated domain context map showing who owns which concepts, which contracts/schemas are shared, which consumers rely on them, where duplication or gaps exist, and what is actual versus proposed. #121 requires this context map and precise ownership inventory before extracting typed vertical slices; #114 D4 needs source material.

## User Outcome

A maintainer and future implementer can read one evidence domain context map and evidence page to see actual versus proposed Intent, Verification, Evidence, Assurance and supporting contexts (capability profiles/composition, exploration/evaluation, portable skills), their owners/types/schemas/consumers, shared vocabulary and translation/authority boundaries, duplication and uncertainty, and D4 source material with explicit gaps. No production or policy behavior changes.

## Scope

- The implementation MUST create `docs/analysis/evidence/domain-context-map.md` mapping actual Intent, Verification, Evidence, Assurance and supporting contexts (capability profiles/composition, exploration/evaluation, portable skills) with exact current owners, files/types/schemas/contracts, consumers, authoritative sources, shared terms, translation relationships, authority/effect boundaries and explicit actual-versus-proposed labels, grounded in inspected source/config/ADRs.
- The implementation MUST inventory duplicated or overlapping concepts, contract/schema ownership, direct-vs-stored/evidence/assurance consumers, stale or ambiguous terminology, and genuine open gaps without inventing new domain policy, universal schema, authority layer or requirement/authorization model.
- The implementation MUST create `docs/evals/evidence-domain-map.md` with exact reproducible model-free commands/results/count references, inspected subject commit/host/limits, and explicit evidence links for material claims, distinguishing verified observations from proposals and unverified external/consumer outcomes.
- The implementation MUST record D4 source relationships (Intent/Verification/Evidence/Assurance plus supporting contexts) in a form usable by the later bounded #114 diagram slice, without publishing D4/D6/D7/D8/D9/D10/D11 diagrams, editing `docs/diagrams/README.md` or changing architecture normative rules in this slice.
- The implementation MUST NOT change production code, scripts, tests, configs, package/lockfile, dependencies, schemas, contracts, CLI, activation, evidence formats, policy, authority, diagrams/registry, historical specs/runs/evals/ADRs, `docs/README.md` or files outside the three declared files.
- The implementation SHOULD cite existing canonical owners/ADRs/contracts and exact file or line evidence where practical so future #121/#120 slices and the #114 D4 source can verify and reuse the map without re-investigation.

## Non-Goals

- Out of scope: code/runtime changes beyond the declared files, new policy or authority layers, unapproved dependencies or package scripts/CI/bundler, schema/storage/format/authority/CLI behavior changes, D4/D6/D7/D8/D9/D10/D11 publication unless explicitly declared, historical evidence/spec/ADR/run rewrites, `docs/README.md` edits, global/real-project mutation, paid/model/network runtime draws or tags.
- Deferred items named in the slice scope remain queued for later approved specs and carry no approval in this spec.

## Acceptance Criteria

1. Evidence domain context map covers actual versus proposed Intent, Verification, Evidence, Assurance and supporting contexts with exact owners/types/contracts/consumers, shared vocabulary, translations and authority/effect boundaries grounded in inspected repository evidence.
2. Duplication, contract ownership, gaps and D4 source relationships are recorded truthfully with actual-versus-proposed labeling and no invented policy/schema/authority.
3. `docs/evals/evidence-domain-map.md` records exact model-free commands/results/limits/subject and evidence links with honest observed-versus-unverified limits.
4. Only the three declared files change; no code/tests/config/deps/schema/CLI/activation/evidence/diagram/registry/policy/history/docs README edit or global/paid draw.
5. All declared gates pass and spec-check confirms the declared scope and contract hold.

## Open Questions

None.

## Prompt Notes

- **Entities:** A maintainer and future implementer can read one evidence domain context map and evidence page to see actual versus proposed Intent, Verification, Evidence, Assurance and supporting contexts (capability profiles/composition, exploration/evaluation, portable skills), their owners/types/schemas/consumers, shared vocabulary and translation/authority boundaries, duplication and uncertainty, and D4 source material with explicit gaps. No production or policy behavior changes.
- **Approach:** Read the declared source docs and current implementation, implement only this bounded slice, validate with isolated model-free fixtures and the declared gates, record exact evidence/results/limits, update this spec's Results and `status: implemented`, and commit locally without push or tag.
- **Norms:** Evidence over opinion; preserve compatibility, wire/digest/schema/authority/behavior contracts and existing tests; isolate temp fixtures, clean up, no global/real-project mutation, and distinguish observed from unverified claims.
- **Safeguards:** Never edit files outside the 3 declared files, change unapproved behavior/dependencies/policy/authority/CI, weaken tests, fabricate results/coverage/security claims, rewrite historical provenance, mutate global state or push/tag; stop and report a blocker rather than bypassing a hard constraint.
