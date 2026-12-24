---
id: TASK-257
title: 'evidence: StyleSeed assurance comparison and missing regressions'
status: Done
assignee: []
created_date: '2026-12-24T11:50:00Z'
updated_date: '2026-12-24T12:36:00Z'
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
- [x] #1 A groomed ready SPEC-0232 delivers a pinned read-only StyleSeed assurance comparison with exact hashes/bytes/limits, scenario coverage matrix citing existing tests, only missing regression coverage, local cost comparison, evidence and spec Results/status across four declared files with no runtime/behavior/schema/dependency/authority/paid-draw change.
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

created: 2026-12-24T12:36:49.452Z

---

SPEC-0232 merged into main at 80c4ba6 (implementation/amended review-fix 80c4ba6; branch fast-forward over prompt 507ec29; governing base 507ec29). Delivered exactly four declared files: docs/analysis/evidence/styleseed-assurance-comparison.md with pinned bitjaru/styleseed commit 6f890b33f7e0515370dda30f8016634981bc7aff and exact evidence-gate.mjs (18,413 B/358 lines/94d5e8df…), gate-run.schema.json (1,738 B/33/6327078f…), evidence-contract.mjs (16,257 B/278/ec432e45…) hashes, accurate mechanism matrix (sourceRoots inventory with symlink/hardlink/case-collision/caps; opaque manifest hashes equality/staleness with no policy field or observable preimage/tool/config/context semantics; report digest/bytes and output agreement; per-gate required scenario completeness; historical integrity vs present eligibility; human acceptance evidenceHash JSON.stringify(bound)+newline fixed key order non-transferable; explicit no pinned dependency-closure/unknown fallback, Peritia-only closure), Peritia owner/test citations, 7-row #121 coverage table (six covered-by-existing, changed check method regression-added), static/local cost comparison, retain/remodel/defer rationale, limitations; scripts/lib/evidence-assurance-comparison.test.mjs exactly one deterministic model-free changed-check-method regression (policy_mismatch rejection, no reused_receipt, fresh execution temp counter orig->origchanged/executed lint, new policy digest/receipt distinct, finally cleanup); docs/evals/styleseed-assurance-comparison.md exact commands/results/counts (156 focused runtime tests; 99 top-level declarations vs 101 raw grep), pinned hashes, timings/cost, matrix/limits/no-runtime/no-paid-draw; spec Results/status implemented. Independent reviewer REJECT -> two low findings fixed in 80c4ba6 (counts 156/99/101; exact JSON.stringify+newline serialization) -> re-review APPROVE no findings; pdlc review APPROVE and verify passed. Gates: regression 1/1, focused 156/156, property 12, release archive 16, review parity 7, src 20/20, lib 913/913, selftest exit 0 (sensor 2/2), typecheck, lint 85 baseline/60 files 0 new/stale, boundaries 188/600/0, release:check 17, docs-assurance 7/2/7/3 0/0, catalog 20/4/8, evidence 6/0/0, validate-skills 18, spec-check --base 507ec29 holds. No upstream file copied/vendored/imported/executed; no runtime/behavior/CLI/schema/store/graph/dependency/package/lock/CI/policy/authority/glossary/ADR/fixture/prompt/history or paid/model/network change. TASK-257 Done/AC checked; run metrics recorded. #121/#106 closure remains a human decision.

---
<!-- COMMENTS:END -->
