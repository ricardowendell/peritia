---
id: TASK-130
title: 'review: assemble the evidence packet before the semantic verdict'
status: In Progress
assignee: []
created_date: '2026-11-19T14:01:00Z'
updated_date: '2026-12-16T01:02:00Z'
labels:
  - skills
  - evals
dependencies:
  - TASK-129
  - TASK-151
  - TASK-152
references:
  - skills/review-code/SKILL.md
  - docs/inbox/2026-11-19-experimentos-priorizados-survey-bootstrap-review.md
  - docs/strategy/v2/reconciliation.md
  - docs/glossary.md
  - docs/milestones/V2.1.0.md
priority: medium
ordinal: 130000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
M1 verified-review slice SPEC-0128 (issue #38): review-code consumes a fresh ReviewPacket and emits ReviewFindings and ReviewVerdict separately while preserving the existing Markdown APPROVE/REJECT/withheld contract, refusal conditions and read-only boundary. Legacy fallback without a packet/runtime is explicitly advisory/incomplete. Depends on SPEC-0126 (offline packet/gate contract) and SPEC-0127 (read-only collector); E3 behavioral comparison is separate SPEC-0129 under budget approval. Canonical packet/gate logic lives in scripts/lib/review-gate.mjs and the collector, not duplicated in the skill. Original task origin and acceptance criteria below are preserved.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The packet carries the range, the spec hash, and per tool the version, command, exit status and findings, with failures explicit.
- [ ] #2 The APPROVE/REJECT contract, the verdict format and the read-only boundary are unchanged.
- [ ] #3 A packet is reused only for the same commit; a stale packet is named as stale, never silently reused.
- [ ] #4 The eight-case experiment is recorded in docs/evals as cases or declared human review, with no unsupported rate.
<!-- AC:END -->
