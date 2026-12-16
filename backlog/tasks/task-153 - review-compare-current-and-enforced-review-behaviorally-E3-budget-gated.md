---
id: TASK-153
title: 'review: compare current and enforced review behaviorally (E3, budget-gated)'
status: To Do
assignee: []
created_date: '2026-12-16T01:18:00Z'
updated_date: '2026-12-16T01:18:00Z'
labels:
  - v2
  - review
  - evals
dependencies:
  - TASK-130
references:
  - docs/strategy/v2/reconciliation.md
  - docs/glossary.md
  - docs/milestones/V2.1.0.md
  - docs/specs/active/SPEC-0129-review-enforcement-behavior.md
priority: high
type: feature
ordinal: 153000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Budget-gated E3 behavioral comparison for M1/issue #38. SPEC-0129 compares current semantic-only review-code against the enforced ReviewPacket/ReviewFindings/ReviewVerdict/ReviewGateDecision path on frozen review cases, measuring false approvals/rejections, guarantee preservation, context/tool cost and latency. Draft until a separate paid-draw budget and predeclared protocol are approved; M1 closure records the pending-budget limitation instead of claiming E3 evidence.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A predeclared protocol freezes cases, arms, model, repetitions, budgets and measures before any paid draw.
- [ ] #2 If run, results report per-arm false approvals/rejections, guarantee preservation, context/tool cost and latency with exact denominators and limitations.
- [ ] #3 No paid draw starts without a separate approved budget block.
<!-- AC:END -->
