---
id: TASK-266
title: >-
  harness: pin explicit model and bounded steps on worker/reviewer/spec-reviewer
  profiles
status: Done
assignee: []
created_date: '2026-12-24T21:12:00Z'
updated_date: '2026-12-25T03:52:00Z'
labels:
  - v2
  - harness
  - pipeline
dependencies: []
references:
  - https://github.com/ricardowendell/peritia/issues/138
  - .opencode/agents/worker.md
  - .opencode/agents/reviewer.md
  - agents/spec-reviewer.md
  - AGENTS.md
  - scripts/lib/agent-profiles.test.mjs
  - docs/evals/agent-profiles.md
priority: high
type: enhancement
ordinal: 266000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
V2.34.0 #138 (SPEC-0241): add explicit model: and bounded numeric steps: to the worker, reviewer and spec-reviewer profiles (worker opencode-go/deepseek-v4.1-flash, steps 220; reviewer and spec-reviewer agentworks/deepseek-v4-1-flash, steps 120), a compact precedence note in AGENTS.md (agent frontmatter > repo .opencode config > global config), a model-free drift guard scripts/lib/agent-profiles.test.mjs, and docs/evals/agent-profiles.md recording profile pins, local schema/support check, precedence and the budget-gated #138 live A/B disposition; no global config edit, no policy/gate/runtime/CLI change.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Worker, reviewer and spec-reviewer profiles declare explicit model: and exact numeric steps: (worker 220 <= cap 220, reviewer/spec-reviewer 120 <= cap 120) with no placeholders; AGENTS.md carries a compact observed-precedence note backed by local evidence; scripts/lib/agent-profiles.test.mjs is a model-free guard asserting exact pins; docs/evals/agent-profiles.md records the pins, local field-support/precedence evidence, presence-check commands/results and the budget-gated #138 A/B disposition; existing gates stay green and only the seven declared files change.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-25T03:52:28.021Z

---

Closed: SPEC-0241 merged at ebcf8f3 (verified; independent review APPROVE with one low non-blocking process note on the disclosed read-only opencode --version probe). Delivered explicit model:/steps: pins on worker (opencode-go/deepseek-v4.1-flash, 220), reviewer and spec-reviewer (agentworks/deepseek-v4-1-flash, 120); AGENTS.md observed-precedence note; Node-builtin drift guard scripts/lib/agent-profiles.test.mjs; docs/evals/agent-profiles.md with local field-support/precedence evidence, presence checks and the budget-gated #138 A/B limitation. Gates: guard, validate-skills, boundaries, docs-assurance, catalog, evidence, full selftest, spec-check green.

---
<!-- COMMENTS:END -->
