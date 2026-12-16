---
id: TASK-151
title: 'review: freeze the offline review packet and fail-closed gate contract'
status: Done
assignee: []
created_date: '2026-12-16T00:27:00Z'
updated_date: '2026-12-16T00:47:00Z'
labels:
  - v2
  - evidence
  - evals
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/38
  - docs/strategy/v2/reconciliation.md
  - docs/glossary.md
  - docs/milestones/V2.1.0.md
priority: high
type: feature
ordinal: 151000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Issue #38 (M1 P0), first bounded slice SPEC-0126: freeze portable ReviewPacket, ReviewFindings and ReviewVerdict artifacts and a pure fail-closed review gate using the existing SPEC-0121 evidence contract. Cover subject/spec/scope/AC digests, embedded receipts, fresh reuse, authorized exception boundary, gate decision precedence and deterministic fixtures. No skill, collector, git runner, pdlc or eval harness changes in this slice.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 ReviewPacket binds base/head/working-tree subject, spec digest, positional AcceptanceCriterion ids/text digests, scope files and embedded canonical EvidenceReceipts; it contains no findings or verdict, and its canonical digest is deterministic.
- [ ] #2 ReviewFindings carries packet digest/findings digest with blocking/should-fix/nit findings and AC dispositions; ReviewVerdict binds packet/findings digests and semantic APPROVE/REJECT/withheld without merge authority.
- [ ] #3 Pure evaluateReviewGate reuses evidence-contract validation/gate semantics, rejects stale/mismatched/untrusted/red/scope/missing-AC/unauthorized-exception/verdict-contradiction cases fail-closed, preserves all reason codes, and never allows a model verdict to override required evidence; authorized matching exception yields requires_approval.
- [ ] #4 Discriminating frozen fixtures cover healthy diff, red check plus model APPROVE, stale output, changed required subject/invalid reuse, scope violation, optional check, unauthorized and authorized exceptions, forged/untrusted receipt, missing AC coverage, valid reused receipt and semantic REJECT; all expect named decisions/reasons.
- [ ] #5 Deterministic tests prove digest binding, no I/O/network/model calls, every fixture expectation, reason precedence and determinism; no edits to existing helpers, skills, pdlc, eval harness or package dependencies.
<!-- AC:END -->
