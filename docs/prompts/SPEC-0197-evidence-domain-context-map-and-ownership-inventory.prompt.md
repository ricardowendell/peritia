---
spec: SPEC-0197
spec_sha: 628b3566166fd681a4194aa0692f92a4c81c10e113e5b86817bfcb0fd46c78c5
contract_sha: e2845e36cd1601e68ca9932d702c13a28568399a0d95a161f626a78b320ef63d
---

# Implementation Prompt: SPEC-0197 Evidence domain context map and ownership inventory

## Source Spec

- docs/specs/active/SPEC-0197-evidence-domain-context-map-and-ownership-inventory.md

## Requirements

- [required] [OB-1] The implementation MUST create `docs/analysis/evidence/domain-context-map.md` mapping actual Intent, Verification, Evidence, Assurance and supporting contexts (capability profiles/composition, exploration/evaluation, portable skills) with exact current owners, files/types/schemas/contracts, consumers, authoritative sources, shared terms, translation relationships, authority/effect boundaries and explicit actual-versus-proposed labels, grounded in inspected source/config/ADRs. (source: SPEC-0197 OB-1).
- [required] [OB-2] The implementation MUST inventory duplicated or overlapping concepts, contract/schema ownership, direct-vs-stored/evidence/assurance consumers, stale or ambiguous terminology, and genuine open gaps without inventing new domain policy, universal schema, authority layer or requirement/authorization model. (source: SPEC-0197 OB-2).
- [required] [OB-3] The implementation MUST create `docs/evals/evidence-domain-map.md` with exact reproducible model-free commands/results/count references, inspected subject commit/host/limits, and explicit evidence links for material claims, distinguishing verified observations from proposals and unverified external/consumer outcomes. (source: SPEC-0197 OB-3).
- [required] [OB-4] The implementation MUST record D4 source relationships (Intent/Verification/Evidence/Assurance plus supporting contexts) in a form usable by the later bounded #114 diagram slice, without publishing D4/D6/D7/D8/D9/D10/D11 diagrams, editing `docs/diagrams/README.md` or changing architecture normative rules in this slice. (source: SPEC-0197 OB-4).
- [required] [OB-5] The implementation MUST NOT change production code, scripts, tests, configs, package/lockfile, dependencies, schemas, contracts, CLI, activation, evidence formats, policy, authority, diagrams/registry, historical specs/runs/evals/ADRs, `docs/README.md` or files outside the three declared files. (source: SPEC-0197 OB-5).
- [suggested] [OB-6] The implementation SHOULD cite existing canonical owners/ADRs/contracts and exact file or line evidence where practical so future #121/#120 slices and the #114 D4 source can verify and reuse the map without re-investigation. (source: SPEC-0197 OB-6).

## Entities

- [required] A maintainer and future implementer can read one evidence domain context map and evidence page to see actual versus proposed Intent, Verification, Evidence, Assurance and supporting contexts (capability profiles/composition, exploration/evaluation, portable skills), their owners/types/schemas/consumers, shared vocabulary and translation/authority boundaries, duplication and uncertainty, and D4 source material with explicit gaps. No production or policy behavior changes. (source: SPEC-0197 Prompt Notes Entities).
- [required] Files and evidence scope: `docs/analysis/evidence/domain-context-map.md`, `docs/evals/evidence-domain-map.md`, `docs/specs/active/SPEC-0197-evidence-domain-context-map-and-ownership-inventory.md` (source: SPEC-0197 Prompt Notes Entities).

## Approach

- [required] The repository has evidence contracts, store/context modules, review gate/collector/receipt logic, evals and assurance flows, but no consolidated domain context map showing who owns which concepts, which contracts/schemas are shared, which consumers rely on them, where duplication or gaps exist, and what is actual versus proposed. #121 requires this context map and precise ownership inventory before extracting typed vertical slices; #114 D4 needs source material. (source: SPEC-0197 Prompt Notes Approach).
- [required] Read declared sources and current implementation, implement only this bounded slice, preserve compatibility/authority/format contracts, use isolated model-free fixtures and cleanup, record exact evidence/results/limits, run all declared gates/spec-check, commit locally without push or tag (source: SPEC-0197 Prompt Notes Approach).

## Structure

- [write] `docs/analysis/evidence/domain-context-map.md` (source: SPEC-0197 files)
- [write] `docs/evals/evidence-domain-map.md` (source: SPEC-0197 files)
- [write] `docs/specs/active/SPEC-0197-evidence-domain-context-map-and-ownership-inventory.md` (source: SPEC-0197 files)
- [read] `backlog/tasks/task-223 - evidence-domain-context-map-and-ownership-inventory.md` (source: SPEC-0197 source docs)
- [read] `docs/architecture.md` (source: SPEC-0197 source docs)
- [read] `docs/glossary.md` (source: SPEC-0197 source docs)
- [read] `docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md` (source: SPEC-0197 source docs)
- [read] `docs/decisions/ADR-0010-project-local-evidence-store.md` (source: SPEC-0197 source docs)
- [read] `docs/analysis/evidence/lifecycle-inventory.md` (source: SPEC-0197 source docs)
- [read] `docs/analysis/architecture/engineering-assessment.md` (source: SPEC-0197 source docs)
- [read] `docs/evals/evidence-context.md` (source: SPEC-0197 source docs)
- [read] `contracts/evidence/README.md` (source: SPEC-0197 source docs)
- [read] `scripts/lib/evidence-contract.mjs` (source: SPEC-0197 source docs)
- [read] `scripts/lib/evidence-store-io.mjs` (source: SPEC-0197 source docs)
- [read] `scripts/lib/review-gate.mjs` (source: SPEC-0197 source docs)
- [read] `scripts/lib/implementation-receipt.mjs` (source: SPEC-0197 source docs)
- [read] `scripts/lib/review-collector.mjs` (source: SPEC-0197 source docs)
- [read] `src/capabilities/evidence/context.ts` (source: SPEC-0197 source docs)
- [read] `src/capabilities/evidence/store.ts` (source: SPEC-0197 source docs)

## Operations

- [required] Step 1: read the declared specs/ADRs/source and inspect actual current behavior, boundaries and tests before editing (source: SPEC-0197 Scope).
- [required] Step 2: implement the bounded slice in the declared files with isolated temp fixtures/cleanup and no unrelated edits (source: SPEC-0197 Scope).
- [required] Step 3: verify every acceptance criterion and edge/negative case, write the evidence page with exact commands/results/limits and update this spec's Results/status implemented (source: SPEC-0197 Scope).
- [required] Step 4: run all declared tests/gates, confirm exactly the declared files changed and worktree clean, and commit locally with a Conventional Commit without push/tag (source: SPEC-0197 Scope).

## Norms

- [required] Evidence over opinion; preserve compatibility/authority/format/behavior and existing tests; isolate/clean temp fixtures; state observed versus unverified limits; no overclaim (source: SPEC-0197 Prompt Notes Norms).

## Safeguards

- [required] Never edit files outside the 3 declared files; never add unapproved dependencies/scripts/CI/policy/authority/schema behavior; never weaken tests or fabricate results; never rewrite historical evidence; never mutate global/real project state; no push/tag; stop/report on hard-constraint failure (source: SPEC-0197 Prompt Notes Safeguards).

## Verification

- [required] Verify AC-1: Evidence domain context map covers actual versus proposed Intent, Verification, Evidence, Assurance and supporting contexts with exact owners/types/contracts/consumers, shared vocabulary, translations and authority/effect boundaries grounded in inspected repository evidence. (source: SPEC-0197 AC-1).
- [required] Verify AC-2: Duplication, contract ownership, gaps and D4 source relationships are recorded truthfully with actual-versus-proposed labeling and no invented policy/schema/authority. (source: SPEC-0197 AC-2).
- [required] Verify AC-3: `docs/evals/evidence-domain-map.md` records exact model-free commands/results/limits/subject and evidence links with honest observed-versus-unverified limits. (source: SPEC-0197 AC-3).
- [required] Verify AC-4: Only the three declared files change; no code/tests/config/deps/schema/CLI/activation/evidence/diagram/registry/policy/history/docs README edit or global/paid draw. (source: SPEC-0197 AC-4).
- [required] Verify AC-5: All declared gates pass and spec-check confirms the declared scope and contract hold. (source: SPEC-0197 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
