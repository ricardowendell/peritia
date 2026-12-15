---
id: TASK-146
title: 'v2: shared evidence contract and portable capability protocol'
status: To Do
assignee: []
created_date: '2026-12-15T14:00:00Z'
updated_date: '2026-12-15T18:02:00Z'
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
Issue #37 (portfolio M0, P0), amended 2026-12-15 after the V2 refinement: inventory the evidence helpers already in the repo, freeze one portable vocabulary for observations, predicate results and receipts, separate execution identity from grading identity, prove the contract rejects malformed/stale/forged/mismatched inputs and unsafe regrading, and bind one real existing producer/consumer through a thin adapter without changing existing helper output. This is the first v2 spec under horizon V2.0.0. It adapts toward the existing helpers without rewriting them and leaves the frozen eval harness (SPEC-0081) and stored runs unchanged: no new assertion, eval.mjs command/flag, pdlc stage, isolation layer or store schema. No new runtime dependency.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Existing evidence helpers and receipt shapes are inventoried with their vocabulary, execution/grading identity fields, gaps and reuse/defer disposition; tasks 129, 137 and 139 are reconciled.
- [ ] #2 One versioned evidence schema defines Observation, PredicateResult and EvidenceReceipt with distinct pass/fail/unknown/error/not_applicable outcomes and separate execution/grading identities with explicit unknown values.
- [ ] #3 Validator/gate fixtures reject malformed, stale, forged/untrusted, mismatched receipts, changed-execution reuse and unknown required predicates; changed grading identity alone permits derived regrading only when the immutable execution artifact is sufficient.
- [ ] #4 One real existing producer and consumer are connected through a thin adapter with deterministic negative tests; existing helper default output, exit codes, skills, eval harness and dependencies are unchanged.
- [ ] #5 The trust boundary, regrading limits and migration route are documented, including what schema validity cannot prove.
<!-- AC:END -->
