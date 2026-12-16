---
id: TASK-154
title: 'review: align review-code skill output and guardrails with evidence packet'
status: Done
assignee: []
created_date: '2026-12-16T14:00:00Z'
updated_date: '2026-12-16T14:06:00Z'
labels:
  - v2
  - review
  - evals
dependencies:
  - TASK-130
references:
  - docs/specs/active/SPEC-0128-review-code-integration.md
  - docs/evals/review-gate-integration.md
  - docs/evals/review-enforcement-behavior.md
  - skills/review-code/SKILL.md
  - skills/review-code/references/evidence-packet.md
priority: high
type: bug
ordinal: 154000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
M1 follow-up cleanup: the review-code SKILL.md body/output template/guardrails did not carry the full packet/gate integration added by SPEC-0128 and its evidence-packet reference (GATE line, withheld verdict, gate/exception guardrails). Align the main skill text with the reference, refresh the frozen controlled-language review-code surface without rewriting the historical paid screen, and keep E3 frozen corpus/evidence historical. No paid draws.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 SKILL.md workflow, output contract and guardrails require packet verification, separate ReviewFindings/ReviewVerdict/ReviewGateDecision, GATE line, withheld verdict, semantic REJECT blocking, caller-only exceptions and read-only/no-self-approval boundaries.
- [ ] #2 Controlled-language review-code arms #06/#07 are refreshed (source hash, arm text, obligations/literals) and check-controlled-language reports 12 cases/0 findings while the historical screen hash/result stays documented.
- [ ] #3 Spec-check, controlled-language tests, review-integration tests, validate-skills, eval check, sensor parity and check-evidence pass; no paid draws or E3/historical evidence rewrite.
<!-- AC:END -->
