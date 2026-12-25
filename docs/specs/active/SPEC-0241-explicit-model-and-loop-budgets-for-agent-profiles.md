---
id: SPEC-0241
title: Explicit model and bounded loop budgets for worker, reviewer and spec-reviewer profiles
status: implemented
priority: high
profile: feature
milestone: V2.34.0
task: TASK-266
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-24
updated_at: 2026-12-24
source_docs:
  - backlog/tasks/task-266 - harness-pin-explicit-model-and-bounded-steps-on-worker-reviewer-spec-reviewer-profiles.md
  - https://github.com/ricardowendell/peritia/issues/138
  - .opencode/agents/worker.md
  - .opencode/agents/reviewer.md
  - agents/spec-reviewer.md
  - AGENTS.md
  - docs/pipeline.md
depends_on: []
blocks: []
files:
  - docs/specs/active/SPEC-0241-explicit-model-and-loop-budgets-for-agent-profiles.md
  - .opencode/agents/worker.md
  - .opencode/agents/reviewer.md
  - agents/spec-reviewer.md
  - AGENTS.md
  - scripts/lib/agent-profiles.test.mjs
  - docs/evals/agent-profiles.md
tests:
  - node --test scripts/lib/agent-profiles.test.mjs
  - node scripts/validate-skills.mjs --root skills
  - npm run --silent boundaries
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - npm run --silent selftest
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0241-explicit-model-and-loop-budgets-for-agent-profiles.md --base main
---

# SPEC-0241: Explicit model and bounded loop budgets for worker, reviewer and spec-reviewer profiles

> **V2.34.0 `#138` profile pin slice (TASK-266).**
> Stop peritia's subagent profiles from inheriting the global default model and
> from running unbounded tool loops: pin explicit `model:` and bounded numeric
> `steps:` on the worker, reviewer and spec-reviewer profiles, document the
> config precedence in `AGENTS.md`, add a model-free drift guard and record the
> pins plus the budget-gated `#138` A/B disposition in an evidence page. No
> global config edit, no policy/gate/authority change.

## Purpose

Peritia's subagent profiles `.opencode/agents/worker.md`,
`.opencode/agents/reviewer.md` and `agents/spec-reviewer.md` declare neither
`model:` nor `steps:` (issue `#138`), so they inherit the global default
(`opencode-go/deepseek-v4.1-flash` in `~/.config/opencode/opencode.json`) and
have no explicit loop budget: the sessions DB shows worker sessions reaching 282
tool calls and reviewer sessions 181 (p50 126/39, p90 204/91). Issue `#138` asks
for explicit `model:` pins (at least `agentworks/deepseek-v4-1-flash` for
reviewers/spec-reviewers and, if A/B supports it, workers), bounded `steps:`
conservative enough to cut runaway sessions while allowing the documented worker
retry loop (at most 3 fix iterations), a documented precedence between agent
frontmatter, repo config and global config, and no global config edit. The
worker is pinned to its inherited global default
`opencode-go/deepseek-v4.1-flash` to make that existing default explicit
without a model switch; any switch to `agentworks/deepseek-v4-1-flash` for
workers stays A/B-gated. The live
1-day/multi-spec A/B latency measurement requires paid model budget, so it stays
an explicit budget-gated limitation recorded in evidence rather than a model
draw in this spec.

## User Outcome

All three peritia subagent profiles carry an explicit provider/model id and a
bounded numeric `steps:` cap; `AGENTS.md` states in a compact note how agent
frontmatter, repo `.opencode/opencode.json` and the global
`~/.config/opencode/opencode.json` relate; a model-free test fails if any of
the three profiles drops or mis-sets its pin or exceeds its cap; and
`docs/evals/agent-profiles.md` records the exact pins, the local field-support
and config evidence, the precedence basis and the `#138` A/B disposition as a
budget-gated limitation. Existing roles, permissions, review output format,
policy, gates and the global config remain unchanged.

## Scope

- The implementation MUST add explicit frontmatter to each of the three
  profiles: `.opencode/agents/worker.md` gets `model:
  opencode-go/deepseek-v4.1-flash` and `steps: 220`;
  `.opencode/agents/reviewer.md` and `agents/spec-reviewer.md` each get
  `model: agentworks/deepseek-v4-1-flash` and `steps: 120`. All existing
  frontmatter keys (`description`, `mode`, `permissions`) and all body
  instructions, roles, permissions and output formats MUST stay intact.
- Before finalizing the pins, the implementation MUST confirm model-free by
  read-only file inspection of local evidence on disk that agent frontmatter
  accepts `model:` and an integer `steps:` field and record the observed
  evidence in `docs/evals/agent-profiles.md`: the installed OpenCode version
  file/bundled schema or docs on disk (for example under the OpenCode
  application resources or install directory), existing local configs
  (`~/.config/opencode/opencode.json`, `.opencode/opencode.json`) and existing
  profile frontmatter, using no network draw and no new CLI invocation beyond
  the worker's allowed `git *`/`node *`/`bun *` commands. If local evidence is
  absent, unreadable, inconclusive or shows a field is not accepted, the
  worker MUST stop and report the blocker instead of guessing or inventing
  another mechanism.
- The implementation MUST confirm the observed configuration precedence from
  the same local evidence (existing repo/global config contents, agent
  frontmatter semantics documented in local OpenCode docs/schema, or a local
  doc that explicitly states the ordering); if local evidence contradicts or
  cannot confirm the ordering, the worker MUST stop and report instead of
  asserting it. It MUST
  then add a compact **model and loop-budget precedence** note to `AGENTS.md`
  stating the observed ordering: agent profile frontmatter `model:`/`steps:` (a
  subagent profile's own declaration) overrides repo `.opencode/opencode.json`,
  which overrides global `~/.config/opencode/opencode.json`; the note MUST
  state that this repo pins its three subagent profiles in frontmatter and
  does not edit the global config, and MUST NOT claim a policy/gate change.
- The implementation MUST add the model-free guard test
  `scripts/lib/agent-profiles.test.mjs` (Node built-in test runner and
  `node:fs`/`node:path` only; no new dependency, no network, no model draw)
  asserting for all three profile paths: the file parses YAML-style frontmatter
  (between the first `---` lines); `model:` is a non-empty `provider/model`-like
  string matching the expected exact pin (worker
  `opencode-go/deepseek-v4.1-flash`; reviewer and spec-reviewer
  `agentworks/deepseek-v4-1-flash`); `steps:` is a positive integer equal to
  the declared exact pin (worker 220, reviewer/spec-reviewer 120) and asserted
  at or below its cap (220/120); no placeholder tokens (`TODO`, `TBD`, `<...>`,
  `REPLACE`) appear in the `model:`/`steps:` values; and the reviewer still
  declares edit-deny and the spec-reviewer still denies shell. The test MUST be discovered by
  `npm run --silent selftest` via the existing `scripts/lib/*.test.mjs` glob
  without changing package scripts.
- The implementation MUST add `docs/evals/agent-profiles.md` recording: pinned
  baseline commit and host/tool versions; the exact before/after frontmatter
  values for the three profiles; the guidance/precedence location (AGENTS.md
  section); the local field-support and precedence evidence used; the exact
  guard test command and its result; exact presence-check commands/results
  showing the `AGENTS.md` precedence note is present and the reviewer
  edit-deny / spec-reviewer shell-deny lines remain; the sessions-DB
  tool-call context figures published in issue `#138` (282/181/p50 126/39/p90
  204/91), cited to `#138` only and marked as context, not re-measured (and
  noting `docs/evals/harness-guidance.md` supplies only the `#136`/`#137`
  wait/shell/write context); and the `#138` A/B disposition: the live
  1-day/multi-spec A/B (p50/p90 streaming latency, cycle time, token/cost,
  rejection/rework rate) is NOT run here because it requires paid model budget,
  so `#138`'s A/B acceptance criterion remains open/budget-gated and is
  recorded as an explicit limitation (issue closure decision stays human).
  Honest limits: no model call, no latency measurement, no quality-regression
  claim, no global config edit.
- The implementation MUST keep all other files unchanged: no policy/
  `docs/pipeline.md`/horizon-manifest change, no runtime/CLI/script other than
  the new test, no schema/fixture/dependency/package/lockfile/CI/global-config/
  glossary/ADR/history/E3/prompt change; only the seven declared files may
  change.
- The implementation MUST update this spec's Results and `status: implemented`
  only after all declared gates pass in the worktree.

## Non-Goals

- No global `~/.config/opencode/opencode.json` edit, no project
  `.opencode/opencode.json` change, no change to other agents or to global
  `agents` block defaults.
- No live A/B run, model call, paid/network draw, latency/cost/quality claim or
  adoption decision beyond the recorded budget-gated limitation.
- No policy/gate/authority/merge/approval change, no change to review verdict
  contract, worktree isolation or one-spec-per-worker, no new dependency or CI
  job, no rewrite of frozen fixtures/E3/glossary/ADR/history/prompts.
- `claude/agents/spec-reviewer.md` (Claude-format frontmatter with `tools:`,
  not the OpenCode profile named by `#138`) stays out of scope and unpinned.

## Contract

### Profile pins

| Profile | `model:` | `steps:` cap |
| --- | --- | --- |
| `.opencode/agents/worker.md` | `opencode-go/deepseek-v4.1-flash` | 220 |
| `.opencode/agents/reviewer.md` | `agentworks/deepseek-v4-1-flash` | 120 |
| `agents/spec-reviewer.md` | `agentworks/deepseek-v4-1-flash` | 120 |

Worker `220` sits above the observed worker p90 (204) and below the max (282);
reviewer/spec-reviewer `120` sits above the observed reviewer p90 (91) and
below the max (181). This placement is a design choice; compatibility with the
documented worker loop of at most 3 fix iterations is unmeasured. Existing
profile bodies, roles, permissions and the reviewer output format are preserved
verbatim apart from any frontmatter/instruction text strictly needed for the
pins.

### Precedence note

`AGENTS.md` gets a short section (a heading plus a few lines) stating the
observed ordering agent profile frontmatter `model:`/`steps:` > repo
`.opencode/opencode.json` > global `~/.config/opencode/opencode.json`, that
this repo pins its three subagent profiles in frontmatter without editing the
global config, and that this is configuration precedence, not a policy change;
if local evidence cannot confirm the ordering, the worker stops and reports
rather than writing an unverified claim.

### Guard test

`scripts/lib/agent-profiles.test.mjs` uses only Node built-ins, resolves the
three profile paths relative to the repository root, parses frontmatter
without a new YAML dependency, asserts the pins/caps/no-placeholders and the
existing reviewer/spec-reviewer permission boundaries, and fails on drift
(missing field, wrong model, non-numeric/non-exact/over-cap `steps:`,
placeholder).
It runs under `node --test scripts/lib/agent-profiles.test.mjs` and is picked
up by the existing selftest glob.

### Gates

`node --test scripts/lib/agent-profiles.test.mjs`,
`node scripts/validate-skills.mjs --root skills`, `npm run --silent
boundaries`, `check-docs-assurance`, `check-catalog`, `check-evidence`, full
`selftest` and `spec-check` on the declared diff must pass; `git diff` must show only the seven declared files;
the active horizon manifest must be untouched. `check-evidence` scans only its
declared coverage/discriminating/matrix pages and `check-docs-assurance`
exempts `docs/evals/**` and does not include `AGENTS.md`, so the new evidence
page, `AGENTS.md` note and profile pins rest on the guard test plus the
recorded presence-check commands/results in the evidence page.

## Open Questions

None.

## Accepted Risks

- The `#138` live A/B latency/cost/quality comparison is not run because it
  requires paid model budget; the evidence page records the pins, guard and
  budget-gated limitation, and the issue's A/B criterion stays open for a
  human decision; owner: @ricardowendell; scope: V2.34.0 model-free profile-pin
  slice (live A/B deferred as budget-gated limitation).

## Prompt Notes

- Requirements: pin explicit `model:` and bounded numeric `steps:` on
  worker/reviewer/spec-reviewer profiles, add compact precedence note in
  `AGENTS.md`, add model-free guard `scripts/lib/agent-profiles.test.mjs`,
  add `docs/evals/agent-profiles.md` with pins, local field-support check,
  precedence basis, guard result, presence-check commands/results and
  budget-gated `#138` A/B disposition; no global config, policy or runtime
  change.
- Entities: `.opencode/agents/{worker,reviewer}.md`; `agents/spec-reviewer.md`;
  `AGENTS.md` precedence note; `scripts/lib/agent-profiles.test.mjs`;
  `docs/evals/agent-profiles.md`.
- Approach: inspect existing profiles, global/local config and local OpenCode
  version evidence; make minimal frontmatter/note/test/evidence edits in the
  seven files; run declared gates; record exact results; update Results/status;
  commit locally.
- Structure: spec, three profiles, AGENTS.md, guard test, evidence page.
- Operations: Step 1 local field-support/config evidence; Step 2 profile pins;
  Step 3 AGENTS.md precedence note; Step 4 guard test; Step 5 evidence page;
  Step 6 gates/Results/status/local commit.
- Norms: compact note, model-free truthful evidence, honest A/B limitation, no
  policy/gate/authority change.
- Safeguards: only seven declared files; never edit global config, policy,
  runtime/CLI/schemas/fixtures/prompts/glossary/ADRs/history; stop and report
  blockers instead of bypassing.
- Tests: guard test, validate-skills, boundaries, docs-assurance, catalog,
  evidence, full selftest, spec-check.

## Acceptance Criteria

1. `.opencode/agents/worker.md` declares `model: opencode-go/deepseek-v4.1-flash`
   and exact `steps: 220` (<= cap 220); `.opencode/agents/reviewer.md` and
   `agents/spec-reviewer.md` each declare `model: agentworks/deepseek-v4-1-flash`
   and exact `steps: 120` (<= cap 120); existing descriptions, modes,
   permissions, roles, bodies and reviewer/spec-reviewer output and read-only
   boundaries are intact.
2. `AGENTS.md` carries the compact observed-precedence note (agent frontmatter
   > repo `.opencode/opencode.json` > global `~/.config/opencode/opencode.json`,
   repo pins in frontmatter, no global edit, not a policy change), backed by
   local evidence or a stop/report blocker.
3. `scripts/lib/agent-profiles.test.mjs` is a model-free Node-builtin guard that
   passes on the pinned profiles and fails on missing/wrong/over-cap/placeholder
   pins; it is discovered by the existing selftest glob.
4. `docs/evals/agent-profiles.md` records baseline/host/tool versions, the
   before/after pins, the precedence and local field-support evidence, exact
   guard command/result, exact presence-check commands/results for the
   `AGENTS.md` note and reviewer/spec-reviewer permission lines, sessions-DB
   tool-call context figures cited to `#138` only, the budget-gated `#138` A/B
   limitation, and honest limits.
5. All declared gates pass in the worktree and only the seven declared files
   change; no global-config, policy, runtime/CLI, dependency, schema/fixture,
   E3, glossary, ADR, history or prompt change occurs.
6. This spec carries updated Results and `status: implemented`, and `spec-check`
   holds against the declared base.

## Results

Implemented in the `SPEC-0241` worktree on base `799ebf7` with only the seven
declared files changed.

- **`.opencode/agents/worker.md`** — added `model: opencode-go/deepseek-v4.1-flash`
  and `steps: 220`; existing description, `mode: subagent`, permissions
  (including `git push *` deny and `git *`/`node *`/`bun *` allow) and body
  unchanged.
- **`.opencode/agents/reviewer.md`** — added
  `model: agentworks/deepseek-v4-1-flash` and `steps: 120`; existing
  description, mode, edit-deny permission, read-only body and `VERDICT` output
  format unchanged.
- **`agents/spec-reviewer.md`** — added `model: agentworks/deepseek-v4-1-flash`
  and `steps: 120`; existing description, mode, edit/shell/subagent deny
  permissions and body unchanged.
- **`AGENTS.md`** — added the compact `## Model and loop-budget precedence`
  section: agent profile frontmatter `model:`/`steps:` > repo
  `.opencode/opencode.json` > global `~/.config/opencode/opencode.json`; the
  repo pins its three subagent profiles in frontmatter without editing the
  global config; configuration precedence, not a policy change. Backed by
  read-only local evidence (bundled OpenCode `2.6.6` binary schema/merge order,
  `@opencode-ai/sdk` `AgentConfig` declarations `1.15.6`, and existing global/
  repo config contents) recorded in the evidence page.
- **`scripts/lib/agent-profiles.test.mjs`** — new model-free guard using only
  Node built-ins (`node:test`, `node:assert/strict`, `node:fs`, `node:path`);
  parses the frontmatter between the first `---` lines, asserts the exact
  `model:` and numeric `steps:` pins at or below caps 220/220, 120/120, no
  placeholder tokens (`TODO`, `TBD`, `<...>`, `REPLACE`), reviewer edit-deny and
  spec-reviewer shell-deny, and exercises mutated frontmatter to prove drift
  rejection. Discovered by the existing `scripts/lib/*.test.mjs` selftest glob
  without a package-script change.
- **`docs/evals/agent-profiles.md`** — new model-free evidence page with pinned
  baseline commit/host/tool versions, before/after pins for the three profiles,
  the `AGENTS.md` precedence location, the local field-support and precedence
  evidence, the exact guard command/result, presence-check commands/results
  (`AGENTS.md` note and reviewer edit-deny / spec-reviewer shell-deny lines),
  the `#138` sessions-DB tool-call context figures (282/181, p50 126/39, p90
  204/91) cited to `#138` only, the budget-gated `#138` A/B limitation and
  honest limits.
- **Gates** (all run in the worktree after `npm ci --ignore-scripts
  --no-audit --no-fund`; `node_modules` remains ignored/untracked):
  `node --test scripts/lib/agent-profiles.test.mjs` — 4 tests, 4 pass, 0 fail;
  `node scripts/validate-skills.mjs --root skills` — 18 `SKILL.md` across 1
  root, all clear; `npm run --silent boundaries` — no dependency violations
  (194 modules, 607 dependencies cruised); `node scripts/check-docs-assurance.mjs`
  — 7 documents, 2 SVG, 7 Mermaid, 3 external links advisory, 0 errors,
  0 warnings; `node scripts/check-catalog.mjs` — 20 checks, 4 profiles, 8
  intentional differences, 0 errors, 0 warnings; `node
  scripts/check-evidence.mjs` — 6 documents, 0 errors, 0 warnings; `npm run
  --silent selftest` — pass (575 + 992 + 90 + 7 + 4 + 33 tests, 0 fail, parity
  2/2); `node scripts/spec-check.mjs --spec
  docs/specs/active/SPEC-0241-explicit-model-and-loop-budgets-for-agent-profiles.md
  --base main` — ok, contract holds. `git diff --name-only main...HEAD` shows
  only the seven declared paths and `docs/milestones/V2.34.0.md` is untouched.
- **Left out:** no live A/B run, model call, paid/network draw or
  latency/cost/quality claim — the live 1-day/multi-spec `#138` A/B remains
  open/budget-gated and the issue closure decision stays human; no policy/
  gate/authority/runtime/CLI/schema/fixture/dependency/package/lockfile/CI/
  global-config/glossary/ADR/history/E3/prompt change; `claude/agents/spec-reviewer.md`
  untouched; TASK-266 and spec move stay post-merge.
