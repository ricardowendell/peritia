---
id: TASK-146
title: 'v2: shared evidence contract and portable capability protocol'
status: To Do
assignee: []
created_date: '2026-12-15T14:00:00Z'
labels:
  - v2
  - evidence
dependencies: []
references:
  - https://github.com/ricardowendell/agent-skills/issues/37
  - docs/strategy/v2/reconciliation.md
  - docs/strategy/v2/agent-skills-capability-reference.md
  - docs/strategy/v2/capability-implementation-languages.md
  - docs/milestones/V2.0.0.md
priority: high
type: task
ordinal: 146000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Issue #37 (portfolio M0, P0): inventory the evidence helpers already in the repo, freeze one portable vocabulary for observations, predicate results and receipts, prove the contract rejects malformed/stale/forged/mismatched inputs, and record the trust boundary and migration route. This is the first v2 spec under horizon V2.0.0. It adapts toward the existing helpers without rewriting them and leaves the frozen eval harness (SPEC-0081) unchanged: no new assertion, eval.mjs command/flag, pdlc stage, isolation layer or store schema. No new runtime dependency.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Existing evidence helpers and receipt shapes are inventoried with their vocabulary, gaps and reuse/defer disposition; tasks 129, 137 and 139 are reconciled.
- [ ] #2 One versioned evidence schema defines Observation, PredicateResult and EvidenceReceipt with distinct pass/fail/unknown/error/not_applicable outcomes.
- [ ] #3 Validator fixtures reject malformed, stale, forged/untrusted and mismatched receipts and no unknown required predicate passes a gate.
- [ ] #4 The trust boundary and migration route are documented; no existing helper, skill, eval harness or dependency is changed.
<!-- AC:END -->
