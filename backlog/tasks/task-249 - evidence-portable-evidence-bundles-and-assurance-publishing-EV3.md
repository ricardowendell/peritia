---
id: TASK-249
title: 'evidence: portable evidence bundles and assurance publishing (EV3)'
status: Done
assignee: []
created_date: '2026-12-21T17:41:00Z'
updated_date: '2026-12-22T13:24:00Z'
labels:
  - v2
  - evidence
  - architecture
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/119
  - https://github.com/ricardowendell/peritia/issues/117
  - https://github.com/ricardowendell/peritia/issues/118
priority: high
type: enhancement
ordinal: 249000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Issue #119 candidate next horizon (V2.32.0 draft; requires human policy commit and grooming before ready). Define versioned bundle manifest and explicit export/inspect DX reusing #117 store, #118 queries and current portable contracts; no trust uplift, new store, daemon or silent rehash; coordinate #121 shared semantics and #122 typed CLI; negative/tamper/omission/version tests and one external consumer.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A groomed ready spec and independent review define bundle manifest/export/inspect, compatibility and negative controls without trust uplift or new storage; horizon activation remains a separate human policy commit.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-21T20:51:18.014Z

---

Grooming updated after independent spec review of SPEC-0223: added ADR-0015 (versioned cli-contract-v2 additive evidence verbs, mixed forward-read-only/forward-explicit-write classification, v1 fixture preserved as history), defined exact export/inspect flags/exits/deterministic JSON/text/current-facts contract, ADR-0010 export write-safety/partial-failure matrix, threat-model leak/redaction and label-preservation obligations, manifest version 1.0.0/schema-runtime parity, current #119 status-line updates in analysis/D3-D5-D8 docs, and dependency-risk notes. Deferred scope is tracked as TASK-250 (projection/CI exemplar) and TASK-251 (external consumer + Radar V35 review-ready fixture); #119 EV3 remains open after SPEC-0223. Horizon activation in docs/pipeline.md remains a separate human policy commit.

---

created: 2026-12-22T13:24:51.012Z

---

SPEC-0223 merged into main via pdlc merge (branch pdlc/SPEC-0223-portable-evidence-bundle-manifest-export-inspect fast-forwarded to c2a386f; main scope amendment 49cd230 first). Delivered versioned 1.0.0 bundle manifest schema/parity, peritia evidence export/inspect-bundle typed Commander verbs under ADR-0015 cli-contract-v2, ADR-0010 write-safety/redaction/label preservation, 15-test model-free negative/regression matrix and docs/evidence updates. Independent review initially REJECT then APPROVE after c2a386f; pdlc verify passed lint/selftest. TASK-250 (projection/CI exemplar) and TASK-251 (external consumer + Radar V35 review-ready coverage) remain follow-up slices; #119 EV3 stays open.

---
<!-- COMMENTS:END -->
