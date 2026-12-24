---
id: TASK-257
title: 'evidence: StyleSeed assurance comparison and missing regressions'
status: To Do
assignee: []
created_date: '2026-12-24T11:50:00Z'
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
  - docs/analysis/evidence/relevance-lineage.md
  - src/capabilities/evidence/review-gate.ts
  - src/capabilities/evidence/review-ready.ts
  - >-
    docs/specs/active/SPEC-0232-styleseed-assurance-comparison-and-missing-regressions.md
priority: high
type: enhancement
ordinal: 257000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.33.0 #121 Design skills research follow-up slice after SPEC-0226/0227/0230/0231: read-only comparison of the pinned StyleSeed evidence gate and gate-run schema (commit 6f890b33f7e0515370dda30f8016634981bc7aff; evidence-gate.mjs, gate-run.schema.json, evidence-contract.mjs bytes/lines/SHA-256) against the existing Peritia assurance slice; property-by-property mapping covering scoped source inventory, check method/tool/config/policy/context identity, report digest/bytes, required scenario completeness, historical integrity versus present eligibility, exact human acceptance binding/non-transfer, unknown dependency closure conservative fallback and explicit limitations; coverage matrix for the #121 named regression scenarios with existing test citations and only missing regressions; cost comparison and retain/remodel/defer rationale; no second kernel, no vendored/imported upstream code/schema, no runtime behavior/schema/store/graph/CLI/dependency/authority change, no paid/model/network draw.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A groomed ready SPEC-0232 delivers a pinned read-only StyleSeed assurance comparison with exact hashes/bytes/limits, scenario coverage matrix citing existing tests, only missing regression coverage, local cost comparison, evidence and spec Results/status across four declared files with no runtime/behavior/schema/dependency/authority/paid-draw change.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-24T11:51:06.080Z

---

V2.33.0 #121 grooming (SPEC-0232): read-only pinned StyleSeed assurance comparison (commit 6f890b33f7e0515370dda30f8016634981bc7aff; evidence-gate.mjs, gate-run.schema.json and imported evidence-contract.mjs bytes/lines/SHA-256) against existing Peritia collector/review-gate/review-ready/assurance/contract/eligibility/semantic-projection slice; property matrix covering scoped source inventory, check method/tool/config/policy/context identity, report digest/bytes, required scenario completeness, historical integrity versus present eligibility, exact human acceptance binding/no transfer, conservative unknown dependency closure and honest limits; coverage table for six #121 named regression scenarios plus unknown closure citing existing tests and adding only missing changed-check-method regression; static/local cost comparison and retain/remodel/defer rationale. No second kernel, no vendored/imported upstream code/schema, no runtime behavior/schema/store/graph/CLI/dependency/authority/glossary/ADR/fixture/prompt change, no paid/model/network draw; four declared files. Spec ready 5 AC/29 obligations, 0 findings; independent spec review pending.

---

created: 2026-12-24T11:59:33.226Z

---

SPEC-0232 grooming finalized after independent spec review REJECT -> APPROVE (no findings): removed upstream dependency-closure attribution (pinned StyleSeed files have none; Peritia-only / StyleSeed partial/not-applicable), accurately characterized opaque manifest hashes with no policy/tool/config/context preimage semantics, consolidated doc obligations and coverage labels (covered-by-existing/regression-added), fixed single-regression/blocker rule, reconciled four declared implementation files with backlog process metadata. Spec ready 5 AC/28 obligations, 0 findings; pdlc groom consistent. No implementation started.

---
<!-- COMMENTS:END -->
