---
id: TASK-251
title: >-
  evidence: external consumer bundle round-trip and review-ready projection
  (EV3)
status: To Do
assignee: []
created_date: '2026-12-21T20:49:00Z'
labels:
  - v2
  - evidence
  - evals
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/119
  - https://github.com/ricardowendell/peritia/issues/105
  - >-
    docs/specs/active/SPEC-0223-portable-evidence-bundle-manifest-export-inspect.md
priority: high
type: enhancement
ordinal: 251000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Issue #119 EV3 follow-up slice after SPEC-0223/TASK-250: one external consumer uses the public bundle/manifest contract without storage-layout coupling, plus Radar V35 review-ready cross-repo fixture coverage (criterion IDs, obligations, result/disposition, subject/dependency digests, policy/tool/config identity, trust basis, artifact refs, unknown coverage/omissions) and measured size/construction/inspection cost versus full context.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A ready spec and independent review define one external consumer round-trip plus review-ready projection/invalidation/smoke matrix, with measured costs and explicit limits; no direct store traversal, silent trust uplift or paid/model draw.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-22T19:26:41.067Z

---

Groomed SPEC-0225 (commit 834b268) as ready V2.32.0 follow-up: external-side Python temp-copy consumer round-trip in a throwaway git archive of pinned twlabs/sas-to-dbx-accelerator@3c3e68d via temp Justfile recipe over public bundle-manifest/CLI JSON contracts (no .peritia/evidence store, tracked profile.json never read, deny/incomplete/not-approved only), plus pure cross-repo review-ready projection (peritia/evidence-review-ready/1), additive bundle detailed-facts helper, golden fixture, outcome/disposition/exit and invalidation matrix, measured cost vs full context, docs/archive/evidence closure. Independent spec review APPROVEd after five rounds; no trust uplift, approval authority, new CLI contract/storage, actual workflow change or paid draw.

---
<!-- COMMENTS:END -->
