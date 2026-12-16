---
id: TASK-152
title: 'review: assemble review packets read-only with fresh receipt reuse'
status: Done
assignee: []
created_date: '2026-12-16T00:49:00Z'
updated_date: '2026-12-16T01:00:00Z'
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
ordinal: 152000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Issue #38 M1 slice SPEC-0127, depending on merged SPEC-0126: add a read-only review packet collector module and CLI that computes base/head/working-tree/reviewed-subject digests, parses spec id/digest/scope/criteria using existing speccheck semantics, accepts explicit check descriptors, executes only declared checks without shell interpolation/install/network, wraps command results as EvidenceReceipts, reuses fresh trusted compatible receipts, detects subject drift during checks, and emits the SPEC-0126 ReviewPacket plus collection status. No review-code, pdlc or eval-harness changes.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Collector and CLI produce deterministic ReviewPacket JSON for a real git repository: resolved base/head, working_tree_digest over tracked+untracked non-ignored contents/modes excluding .git, reviewed_subject_digest binding base/head/working tree/diff files, spec id/digest/positional AC criteria/text digests and scope via speccheck semantics.
- [ ] #2 Check descriptors are explicit {id,command,args,cwd,timeoutMs,required,approval?,accepted_bases?}; collector runs only them with bounded timeout, no shell interpolation, no install/network; command results become canonical EvidenceReceipts bound to reviewed subject/policy/trusted producer.
- [ ] #3 Existing trusted receipts are reused only when exact subject/policy/input/trust freshness passes; stale/mismatched/untrusted receipts are named and not reused; fresh receipt avoids duplicate command execution; evidence basis remains labeled.
- [ ] #4 Reviewed-subject/tracked change during a check is detected as subject_changed_during_check collection reason and produces an incomplete packet/receipt outcome, never a pass; ignored/temp artifacts remain allowed and disclosed.
- [ ] #5 Tests cover digests/determinism, spec/AC parsing, scope, descriptor validation, command failure/timeout, reuse/stale reuse, subject drift/read-only before-after state, CLI output/exit semantics; existing gates pass and no skill/pdlc/eval/helper/package edits.
<!-- AC:END -->
