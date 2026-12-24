---
id: TASK-265
title: >-
  harness: background worker/reviewer dispatch and tool-usage/context-hygiene
  guidance
status: Done
assignee: []
created_date: '2026-12-24T20:45:00Z'
updated_date: '2026-12-24T21:26:00Z'
labels:
  - v2
  - harness
  - pipeline
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/136
  - https://github.com/ricardowendell/peritia/issues/137
  - AGENTS.md
  - .opencode/agents/worker.md
  - .opencode/agents/reviewer.md
  - skills/implement-from-prompt/references/dispatch-and-hygiene.md
priority: high
type: enhancement
ordinal: 265000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.34.0 #136/#137 (SPEC-0240): add background worker/reviewer dispatch with idle-notification fan-in (no blocking subagents_wait polling) and tool-usage/context-hygiene guidance to always-loaded/agent-facing instructions (AGENTS.md, worker/reviewer profiles, minimal implement-from-prompt pointer), with a model-free evidence page documenting guidance presence and the #136/#137 dogfood; policy/review/merge gates and one-spec-per-worker/worktree isolation unchanged; no runtime/CLI/dependency/global config change.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Background-dispatch + idle-notification pattern and tool-usage/context-hygiene guidance are present in AGENTS.md, worker/reviewer profiles and a compact implement-from-prompt reference note (SKILL.md untouched due to deferred SPEC-0036 claim) with a dedicated evidence page; existing gates/tests remain green and policy/review/merge gates unchanged.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-24T21:26:34.244Z

---

Closed: SPEC-0240 merged at 2fbe7e7 (verified; independent review APPROVE). Delivered background-dispatch + tool-usage/context-hygiene guidance in AGENTS.md, worker/reviewer profiles and skills/implement-from-prompt/references/dispatch-and-hygiene.md (SKILL.md untouched due to deferred SPEC-0036), plus docs/evals/harness-guidance.md with pinned read-only sessions-DB baseline and the #136/#137 dogfood route (SPEC-0241+SPEC-0242 concurrent wave). Gates: eval check, validate-skills, check-docs-assurance, check-catalog, check-evidence, full selftest, spec-check green. Reference-file path substitution recorded in spec Results for horizon closure.

---
<!-- COMMENTS:END -->
