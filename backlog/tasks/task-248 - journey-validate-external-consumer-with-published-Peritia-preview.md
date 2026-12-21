---
id: TASK-248
title: 'journey: validate external consumer with published Peritia preview'
status: Done
assignee: []
created_date: '2026-12-21T17:41:00Z'
updated_date: '2026-12-21T18:22:00Z'
labels:
  - v2
  - evals
  - journey
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/102
  - docs/evals/preview-release-publication.md
priority: high
type: enhancement
ordinal: 248000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Issue #102 follow-up after the 2026-12-21 sas-to-dbx-accelerator migration/activation: measure one real external ambiguous-feature or verification journey with the pinned v1.1.0-preview.1 artifact, frozen baseline vs Peritia arms, pinned provenance/budget, independent outcome rubric and observed rework/checks/unsupported completion/false allow; any paid model run requires separate approval. Existing synthetic E1 walkthrough remains historical.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A bounded external consumer journey records pinned artifact/subject/provenance, matched arms, independent oracle/rubric, observed metrics and truthful limits; no paid/model run occurs without separate human approval.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-21T18:22:26.274Z

---

SPEC-0222 merged (da0389f): frozen external-consumer protocol in docs/analysis/journeys/external-consumer.md and model-free preparation evidence in docs/evals/external-consumer-preparation.md against pinned v1.1.0-preview.1 and sas-to-dbx-accelerator commit 3c3e68d; B/H arms, SPEC-0065/TASK-58 task text, independent oracle, rubric, provenance/budget/stop rules frozen; Radar V35 refinement recorded as separate follow-up; no paid/live run or external-repo mutation.

---

created: 2026-12-21T19:06:55.525Z

---

Separately authorized #102 live screening (2026-12-21, 1 draw/arm, 600s timeout, $5 ceiling) recorded in docs/evals/external-consumer-screening.md. Hybrid: exit 0 in 598s; prove-feed PASS; benchmark 18/74 complete, 5/20 writers, 36 accounted; lint/tests green; config/docs/tests present; oracle accepted. Baseline: timed out at 600s; prove-feed PASS and benchmark moved, but 3 test failures, lint failures and missing floor/docs/test updates; oracle not accepted. Both sessions effective model opencode-go/deepseek-v4.1-flash; 0 skill tool calls in both arms; E4 screening only, no rate/promotion/superiority claim. Also clarified groom-backlog: related helper is optional and absent from installed preview, with docs/specs + backlog fallback.

---
<!-- COMMENTS:END -->
