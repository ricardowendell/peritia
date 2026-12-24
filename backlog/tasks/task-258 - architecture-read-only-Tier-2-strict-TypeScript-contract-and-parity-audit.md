---
id: TASK-258
title: 'architecture: read-only Tier 2 strict-TypeScript contract and parity audit'
status: Done
assignee: []
created_date: '2026-12-24T12:49:00Z'
updated_date: '2026-12-24T13:47:00Z'
labels:
  - v2
  - architecture
  - evidence
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/106
  - https://github.com/ricardowendell/peritia/issues/121
  - docs/decisions/ADR-0016-strict-typescript-target-for-maintained-runtime.md
  - docs/decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md
  - docs/analysis/architecture/contract-semantic-refresh.md
  - docs/analysis/architecture/typescript-target-proposal.md
  - docs/analysis/architecture/typescript-migration-rules.md
priority: high
type: enhancement
ordinal: 258000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.33.0 #106 read-only audit under ADR-0016/0017: enumerate every ADR-0017 Tier 2 family plus runtime-only ReviewGateDecision against actual current owners, language/type form (strict TS vs legacy .mjs/wrapper), schema/version, documented runtime contract/exported types, parity/golden/negative tests and counts, fixtures/immutability, authority/history boundaries and disposition; verify vs historical matrix with exact citations; produce prioritized gap register and bounded slice queue with dependencies/declared-file outlines, confirming or adjusting default DecisionFrontier -> DomainProjection -> DecisionContract/CorrectionProposal/replay and checking shared legacy helpers; reaffirm no new formal JSON Schema without concrete consumer, ReviewGateDecision runtime-only, no generated types/dependency/behavior/authority/policy change; docs/evidence only, no implementation or closure decision.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A groomed ready SPEC-0233 delivers a pinned read-only Tier 2 strict-TS contract/parity audit analysis and evidence page with verified per-family status/citations, gap register, bounded slice queue/order/helpers and policy boundaries across three declared docs/spec files with no code/schema/fixture/dependency/behavior/authority/paid-draw change.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-24T12:50:16.172Z

---

V2.33.0 #106 read-only Tier 2 audit grooming (SPEC-0233): enumerate every ADR-0017 Tier 2 family plus runtime-only ReviewGateDecision against actual repository state (owner/language form, schema/version, documented strict-TS/runtime contract/exported types, parity/golden/negative tests/counts, fixtures, authority/history, disposition/gap); verify historical matrix with exact citations; produce prioritized gap register and bounded slice queue confirming or adjusting default DecisionFrontier -> DomainProjection -> DecisionContract/CorrectionProposal/replay and shared legacy helper dependencies; reaffirm no new formal schema without consumer, ReviewGateDecision runtime-only, no generated types/build/dependency/behavior/policy/authority change; docs/evidence only across three declared files, no #106/horizon closure decision. Spec ready 5 AC/18 obligations, 0 findings; independent spec review pending.

---

created: 2026-12-24T12:55:45.308Z

---

SPEC-0233 grooming finalized after independent spec review REJECT -> APPROVE (no findings): removed live GitHub #106 input (repository-recorded refs only), corrected task ADR-0016 path, included F8/all non-legacy Tier 2 in slice decision, classified ReviewGateDecision as separate F3 runtime-only exception not Tier 2/schema gap, closed dispositions satisfied/gap with unverified gap reason, added layer separation and v1/frozen fixture byte-identity/no silent rehash constraints. Spec ready 5 AC/20 obligations 0 findings; pdlc groom consistent. No implementation started.

---

created: 2026-12-24T13:47:38.926Z

---

SPEC-0233 merged into main at 35e9853 (amended review-fix; base dd40e12; independent reviewer REJECT -> two factual fixes [tsc/boundaries actually run; F20d gap basis reworded, golden optional] -> re-review APPROVE; pdlc review APPROVE and verify passed). Delivered three declared docs/spec files: Tier 2 contract/parity audit at pinned dd40e12 covering all 11 ADR-0017 Tier 2 families + separate F3 runtime-only ReviewGateDecision exception with verified owners/tests/fixture hashes/citations and closed dispositions; outcomes satisfied F5/F7/F3 runtime-only, gaps F6/F8/F10/F11/F12/F17/F18/F19/F20d; P1–P9 gap register and S1–S9 bounded slice queue confirming DecisionFrontier -> DomainProjection -> DecisionContract/replay with helper/coupling evidence (F10 typed canonical; F11 decision-integrity glossary helper; F12 replay->contract + digest parity) and non-legacy S4–S9; policy reaffirmed; evidence exact commands/results/counts/limits. Gates: docs 0/0, catalog 20/4/8, evidence 6/0/0, spec-contract READY, spec-check holds, selftest exit 0, typecheck exit 0, boundaries 188/600/0. No code/test/schema/fixture/behavior/authority change, no #106/horizon closure, no paid/model/network draw. TASK-258 Done/AC checked; follow-up S1–S9 pending.

---
<!-- COMMENTS:END -->
