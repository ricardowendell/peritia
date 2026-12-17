---
id: TASK-166
title: >-
  discovery: evolve find-blind-spots into adaptive discovery with progressive
  domain modeling
status: In Progress
assignee: []
created_date: '2026-12-17T00:39:00Z'
updated_date: '2026-12-17T00:50:00Z'
labels:
  - v2
  - pipeline
  - design
  - evals
dependencies: []
references:
  - docs/milestones/V2.6.0.md
  - https://github.com/ricardowendell/peritia/issues/40
priority: high
type: enhancement
ordinal: 166000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.6.0 slice B (M3 #40). Keep the find-blind-spots skill id, broaden its description and evolve the interaction: one material question per turn, investigate repo/docs/decisions before factual questions, recommendation with trade-off when defensible, open-ended when intent unknown, preserve adversarial challenges/counterexamples, proportional stop and no inferred consent. Add progressive domain-modeling reference (ubiquitous language, examples, invariants, bounded contexts, existing knowledge owners; no mandatory files/new skill/ontology) and explicit offer to record a real accepted trade-off via existing record-decision without auto-writing; leave record-decision/groom-backlog unchanged. Portable Markdown with advisory optional helper use.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 find-blind-spots description/SKILL and references cover adaptive questioning, recommended answers/trade-offs, repo grounding, adversarial counterexamples, proportional stop, explicit consent and stale-owner/risk rules while preserving triggers/no-file-writes.
- [ ] #2 Progressive domain-modeling reference covers terms/examples/invariants/bounded contexts and existing knowledge owners without mandatory files, new public skill or invented domain.
- [ ] #3 Decision handoff offers record-decision only for real accepted trade-offs (never auto-write; none for candidates/hypotheses/reversible/trivial); portable fallback advisory; record-decision/groom-backlog unchanged.
- [ ] #4 Staged eval cases/coverage/evidence updated; validate-skills/gates pass; no paid draws or frozen-harness change.
<!-- AC:END -->
