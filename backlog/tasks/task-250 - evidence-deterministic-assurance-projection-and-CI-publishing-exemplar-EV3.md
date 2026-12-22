---
id: TASK-250
title: 'evidence: deterministic assurance projection and CI publishing exemplar (EV3)'
status: Done
assignee: []
created_date: '2026-12-21T20:49:00Z'
updated_date: '2026-12-22T18:03:00Z'
labels:
  - v2
  - evidence
  - architecture
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/119
  - >-
    docs/specs/active/SPEC-0223-portable-evidence-bundle-manifest-export-inspect.md
priority: high
type: enhancement
ordinal: 250000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Issue #119 EV3 follow-up slice after SPEC-0223: deterministic Markdown/JSON assurance projection from #118 queries plus bounded CI publishing exemplar/dogfood, sanitized artifact/job summary, explicit assessment-vs-enforcement and retention limits; no trust uplift, new store/daemon/model calls/secrets or merge authority.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A ready spec and independent review define deterministic assurance projection, CI exemplar/dogfood, sanitized outputs, failure separation and honest limits; delivery keeps #119 scoped to public contracts without new storage or authority.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-22T16:45:05.214Z

---

Groomed SPEC-0224-deterministic-assurance-projection-and-ci-publishing-exemplar (ready, V2.32.0 active) and completed independent spec review: rounds REJECT -> REJECT -> APPROVE -> APPROVE after moving the stale docs/README.md wording to separate closure bookkeeping (pdlc groom 109 consistent; preflight ready). Scope: read-only deterministic Markdown/JSON assurance projection over existing #118 pending/context query results with projection-owned --max-bytes/required-unknown preservation, no new peritia CLI verb/contract, documented pinned GitHub Actions exemplar with fresh independent checks/gate, job-local review-packet/export/inspect, sanitized summary vs leak-guarded exact-byte bundle, explicit retention and check-vs-publish/upload failure separation, positive/injected-failure dogfood tests, release archive/docs/evidence updates. Awaiting human prompt/dispatch; #119 EV3 stays open with TASK-251.

---

created: 2026-12-22T18:03:40.548Z

---

SPEC-0224 merged on main (187db4c; branch fast-forward from 175420e with review fixes bf60e96/187db4c; independent review REJECT 7 findings -> REJECT 2 findings -> APPROVE; pdlc verify lint/selftest passed). Delivered pure strict-TS deterministic assurance projection over existing #118 pending/context queries, read-only scripts/evidence-assurance.mjs, bounded pinned GitHub Actions publishing exemplar (fresh checks/real enforced gate, job-local review packet/store publish/export/inspect, guarded projection exits, sanitized summary vs exact-byte bundle, explicit retention and check-vs-upload failure separation), 12-test model-free dogfood/negative suite, archive/docs/threat-model/architecture/analysis/evidence-assurance measurements and honest limits. TASK-251 (external consumer + Radar V35 review-ready coverage) remains the final V2.32.0 follow-up; #119 EV3 stays open.

---
<!-- COMMENTS:END -->
