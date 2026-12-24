---
id: TASK-256
title: >-
  evidence: pure read-only semantic projection and conservative affected-input
  closure
status: To Do
assignee: []
created_date: '2026-12-23T23:42:00Z'
updated_date: '2026-12-23T23:57:00Z'
labels:
  - v2
  - architecture
  - evidence
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/121
  - https://github.com/ricardowendell/peritia/issues/106
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/decisions/ADR-0009-advisory-review-and-enforced-boundary-separation.md
  - docs/decisions/ADR-0010-project-local-evidence-store-contract.md
  - docs/analysis/architecture/contract-semantic-refresh.md
  - docs/analysis/evidence/relevance-lineage.md
  - src/capabilities/evidence/bundle.ts
  - src/capabilities/evidence/review-ready.ts
  - docs/specs/active/SPEC-0231-evidence-semantic-projection-and-conservative-affected-input-closure.md
priority: high
type: enhancement
ordinal: 256000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.33.0 #121 follow-up slice after ADR-0008/0009 and SPEC-0226/0227/0230: add a pure effect-free strict-TypeScript semantic projection over existing DetailedBundleFacts (peritia/evidence-semantic-projection/1, contract 1.0.0) that maps existing obligation, criterion, observation/predicate result, receipt, input, subject, policy, spec and tool/producer IDs to canonical source contracts, keeps the #121 role distinctions explicit without promoting unresolved glossary labels, separates unknown/not-applicable/failed/missing/stale/conflict/ineligible states and receipt eligibility decomposition with no aggregate score, and computes conservative affected-input closure over source/config/test/tool/policy/subject/spec/declared dependencies with stable IDs, closed reason codes, scope declarations and no inferred completeness when dynamic scope/current facts/lineage/inputs are unknown. Add excluded portable fixture, model-free and typed tests for healthy/stale/mismatch/missing/unrelated/untrusted/lineage/invalidated/relabel/semantic-only/conflicting-ID/unknown-scope cases, #123 regression checks, docs/evidence and D3/D5/D8 sync across ten declared files. No runtime behavior/CLI/verb/schema family/store/graph/interchange/APSD change, no paid/model/network draw.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A groomed ready SPEC-0231 delivers a pure read-only semantic projection with role distinctions, conservative affected-input closure, portable fixture, model-free/typed regression tests, docs/evidence and D3/D5/D8 sync across ten declared files, preserving runtime/native contracts and caller authority with no new CLI/schema/store/graph/dependency or paid/model draw.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-24T00:10:43.084Z

---

V2.33.0 #121 grooming (SPEC-0231): add pure read-only strict-TS semantic projection over existing DetailedBundleFacts (peritia/evidence-semantic-projection/1, contract 1.0.0) with exact constants/role sources (six #121 role distinctions plus explicit AcceptanceCriterion mapping; unreolved working labels not promoted, no glossary/fact changes), canonical ID/stable-ID mappings, explicit closed vocabularies/42 reason codes and no aggregate score, decomposed receipt eligibility with bundle-level applicability and invalid-result exclusion, semantic-support disclosure non-promotion, conservative affected-input closure over fixed subject/policy/spec/tool, input refs and declared dependencies with declaration binding/conflict/digest/scope/complete-partial-unknown precedence and independently stricter conservative_rerun_required, conflicts/unrecoverable-collapse limits, local sanitizer/fixed-key-order stable JSON, typed strict signature + JS malformed-options fail-closed; add portable fixture, model-free and typed tests for complete healthy incl default omissions/informational unknowns, unknown/partial scope, stale/mismatch/missing/unrelated, untrusted/lineage/invalidated/relabel/tamper/claim mismatch, outcome states, semantic-only/mixed/none/unknown support, conflicts, determinism/sanitization/no-mutation, new regressions reusing #123 invariants; update contracts/evidence README/evidence and D3/D5/D8 sync, with only sanctioned README-hash entry in evidence-contract-typed.test.mjs; ten declared files. Prompt/stage Markdown authoritative, projection at runtime-owned, no CLI/schema/store/graph/dependency/behavior/authority/history/paid draw. Spec ready; spec-contract 5 AC/40 obligations 0 findings; independent spec review APPROVE after three fix rounds (locked-hash scope, role/state/reason/ID contract closure, dependency-kind/declaration/closure precedence, default omissions/informational unknowns, conflicts/limits, malformed options, D3/D5/D8, task refs); pdlc groom consistent. No implementation started.

---
<!-- COMMENTS:END -->
