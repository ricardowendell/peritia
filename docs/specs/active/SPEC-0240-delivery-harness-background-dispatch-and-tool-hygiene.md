---
id: SPEC-0240
title: Background worker/reviewer dispatch and tool-usage/context-hygiene guidance
status: implemented
priority: high
profile: feature
milestone: V2.34.0
task: TASK-265
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-24
updated_at: 2026-12-24
source_docs:
  - backlog/tasks/task-265 - harness-background-worker-reviewer-dispatch-and-tool-usage-context-hygiene-guidance.md
  - https://github.com/ricardowendell/peritia/issues/136
  - https://github.com/ricardowendell/peritia/issues/137
  - AGENTS.md
  - .opencode/agents/worker.md
  - .opencode/agents/reviewer.md
  - skills/implement-from-prompt/SKILL.md
  - docs/pipeline.md
depends_on: []
blocks: []
files:
  - docs/specs/active/SPEC-0240-delivery-harness-background-dispatch-and-tool-hygiene.md
  - AGENTS.md
  - .opencode/agents/worker.md
  - .opencode/agents/reviewer.md
  - skills/implement-from-prompt/references/dispatch-and-hygiene.md
  - docs/evals/harness-guidance.md
tests:
  - node scripts/eval.mjs check --root skills
  - node scripts/validate-skills.mjs --root skills
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - npm run --silent selftest
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0240-delivery-harness-background-dispatch-and-tool-hygiene.md --base main
---

# SPEC-0240: Background worker/reviewer dispatch and tool-usage/context-hygiene guidance

> **V2.34.0 `#136` + `#137` guidance slice (TASK-265).**
> Put the background-dispatch + idle-notification orchestration pattern and the
> tool-usage/context-hygiene rules into always-loaded/agent-facing guidance so
> orchestrated runs stop blocking the root turn in `subagents_wait` polling
> loops and stop doing bounded work through shell/large writes; keep policy,
> gates and behaviour unchanged.

## Purpose

Peritia's orchestrated runs block the root `build` turn inside `execute` →
`subagents_wait` instead of dispatching subagents in the background and resuming
on idle notifications (issue `#136`: 314 `subagents_wait` execute calls totaling
19.3 h, p50 236 s, 133 five-minute timeouts, 355 `subagent` calls with
`background` unset, max 2 concurrent workers), and tool calls repeatedly do work
that dedicated tools or programmatic composition handle faster and with bounded
context (issue `#137`: 14,957 shell calls including 603 file reads and 683
search/list calls, 82.3 MB of shell output in context, 3,437 outputs >8 KB,
10.4 MB of `write` content). Repo search finds no `subagents_wait` calls in
code/docs: this is model behaviour driven by orchestration instructions, so the
fix is explicit workflow guidance and a demonstrated sequence.

## User Outcome

Orchestrators and subagents working in this repository see one compact,
always-loaded description of how to dispatch independent workers/reviewers
asynchronously and how to keep tool usage and context bounded, worker/reviewer
profiles carry the same rules, the implementation flow has a compact reference note pointing
to that guidance without bloating the skill workflow, and a model-free evidence page records where the
guidance lives, the pinned read-only sessions-DB baseline and the dogfood
recording route. Existing gates, one-spec-per-worker isolation, review gates,
human merge gates and policy remain unchanged.

## Scope

- The implementation MUST add to `AGENTS.md` a compact
  **background dispatch** operation note stating: spawn independent subagents
  with `background: true` (including `tools.subagent({ ..., background: true })`
  in Code Mode); end the orchestrator turn after dispatch and resume from the
  subagent idle notification; do not run `subagents_wait` polling loops around
  active workers; dispatch eligible independent specs concurrently (one worktree
  per spec) and fan in after notifications. It MUST state that one-spec-per-worker,
  worktree isolation, review gates and human merge gates stay unchanged and that
  this is workflow/tooling guidance, not a policy change.
- The implementation MUST add to `AGENTS.md` a compact **tool usage** section
  covering: prefer `read`/`grep`/`glob` for file inspection and use shell only
  when a pipeline/command is needed; pipe/filter long command output and
  summarize in `execute` before returning (keep tool results bounded, target
  <8 KB); batch independent reads/searches in one assistant turn or one
  `execute` call; generate large docs/audit files programmatically in `execute`
  instead of streaming full content through `write`, and use `edit` for
  incremental changes; stay inside the assigned worktree and verify the path
  before writing to avoid external-directory permission asks. It MUST state
  that gates, scope rules and verification requirements do not change.
- The implementation MUST reflect the same guidance in
  `.opencode/agents/worker.md` and `.opencode/agents/reviewer.md` (concise
  inherited-operation sections: background dispatch where the agent dispatches
  subagents and the tool-usage/context-hygiene rules in both profiles), while
  preserving their existing role, read-only reviewer boundary, permissions and
  loop/gate rules.
- The implementation MUST add a compact reference note at
  `skills/implement-from-prompt/references/dispatch-and-hygiene.md` that points
  to the `AGENTS.md` background-dispatch and tool-usage guidance and restates
  the spawn/idle-notification and bounded-tool patterns for the implementation
  flow. `skills/implement-from-prompt/SKILL.md` MUST stay untouched because
  deferred ready `SPEC-0036` (`SPEC-0036:25`) claims that path (the SPEC-0191
  precaution); no workflow rewrite, existing skill stages/
  rules intact, and `validate-skills` plus `eval.mjs check --root skills` stay
  green.
- The implementation MUST add `docs/evals/harness-guidance.md` recording:
  pinned baseline/commit and host/tool versions; a guidance location matrix
  mapping every required rule to its file/section; the exact read-only
  sessions-DB baseline query (open `~/.local/share/opencode/opencode.db` in
  read-only mode, `session_v2`/`session_message`/`session_part`, no writes) and
  observed pre-guidance values for `#136`/`#137` indicators (subagents_wait
  execute calls/wait time, `background` unset spawns, max concurrent workers;
  shell file-read/search share, >8 KB shell outputs, write bytes per spec) with
  honest descriptive limits; the dogfood recording route (the next concurrent
  wave, `SPEC-0241` + `SPEC-0242`, with before/after metrics recorded in the
  issue closure comments and `V2.34.0` horizon exit evidence, not as a new repo
  test); and exact commands/results for the guidance-presence checks (for
  example grep/line counts showing each required statement is present and the
  reviewer remains read-only) plus limits (no model/paid draw, no live dogfood
  run inside this spec).
- The implementation MUST keep all other files unchanged: no
  code/CLI/runtime/script/test/schema/fixture/dependency/package/lockfile/CI/
  policy/horizon-manifest/glossary/ADR/history/E3/prompt change and no global
  `~/.config/opencode` edit; only the six declared files may change.
- The implementation MUST update this spec's Results and `status: implemented`
  only after all declared gates pass in the worktree.

## Non-Goals

- No new policy/gate/authority/merge/approval rule, no change to
  `docs/pipeline.md`, no change to one-spec-per-worker, worktree isolation,
  review verdict contract or human gates.
- No runtime/CLI/code/helper/test change, no new dependency/package/CI, no
  schema/fixture/E3/prompt/glossary/ADR rewrite, no global OpenCode config edit,
  no edit to `skills/implement-from-prompt/SKILL.md` (claimed by deferred ready
  `SPEC-0036`; reference note goes under `references/`), no model/paid/network
  draw and no claim that the dogfood has already run.

## Contract

### Guidance content and placement

The four required rule groups must be present in `AGENTS.md`:

1. **Background dispatch:** `background: true` spawn (including Code Mode
   `tools.subagent({ ..., background: true })`), end orchestrator turn after
   dispatch, resume from idle notification, forbid blocking `subagents_wait`
   polling loops while workers are active, concurrent eligible independent
   specs (one worktree per spec) with fan-in after notifications.
2. **Unchanged boundaries:** one-spec-per-worker, worktree isolation, review
   gates and human merge gates unchanged; workflow/tooling guidance only.
3. **Tool usage:** dedicated `read`/`grep`/`glob` over shell for file
   inspection; shell only for pipeline/command; filter/summarize long output
   (target <8 KB); batch independent reads/searches per turn or `execute` call.
4. **Writes and paths:** generate large docs/audit files programmatically in
   `execute` instead of streaming through `write`, use `edit` for incremental
   changes, stay inside the assigned worktree and verify the path before writing.

Worker/reviewer profiles must carry the tool-usage/context-hygiene rules and the
background-dispatch note (or explicit pointer to it) without weakening their
existing role rules; reviewer permissions stay edit-deny and the output format
stays intact. `skills/implement-from-prompt/references/dispatch-and-hygiene.md`
is a new compact reference note (heading plus a few lines) pointing to the
`AGENTS.md` guidance; `skills/implement-from-prompt/SKILL.md` (claimed by
deferred ready `SPEC-0036`) remains untouched.

### Evidence page

`docs/evals/harness-guidance.md` must be model-free/deterministic evidence: no
secret or absolute-path literals in recorded commands/results beyond generic
placeholders, exact observed counts/outputs for the presence matrix and
baseline queries, explicit statement that sessions-DB measurement is read-only
and descriptive (sample, not causal proof), and honest limits (no live dogfood
run in this spec; dogfood results belong to the concurrent-wave closure/horizon
evidence; no model/paid/network draw; gates unchanged).

### Gates

`eval.mjs check --root skills`, `validate-skills`, `check-docs-assurance`,
`check-catalog`, `check-evidence`, full `selftest` and `spec-check` on the
declared diff must pass; `git diff` must show only the six declared files; the
active horizon manifest must be untouched. `check-evidence` scans only its
declared coverage/discriminating/matrix pages and `check-docs-assurance` exempts
`docs/evals/**` and does not include `AGENTS.md`, so the new evidence page and
`AGENTS.md` edits rest on the AC3 presence-check commands/results recorded in
the page.

## Open Questions

None.

## Accepted Risks

- The guidance changes model behaviour and cannot be proven causally by a
  deterministic test; the evidence page records guidance presence and the
  read-only baseline and defers dogfood measurement to the next concurrent wave
  (tracked in `#136`/`#137` closure comments and `V2.34.0` exit evidence);
  owner: @ricardowendell; scope: V2.34.0 guidance-only slice (dogfood deferred
  to the SPEC-0241+SPEC-0242 concurrent wave).

## Prompt Notes

- Requirements: add background-dispatch + idle-notification and tool-usage/
  context-hygiene guidance to `AGENTS.md`, worker/reviewer profiles and a
  minimal `implement-from-prompt` reference note, plus `docs/evals/harness-guidance.md`
  with presence matrix, pinned read-only sessions-DB baseline and dogfood
  route; keep policy/gates/authority/review boundary unchanged.
- Entities: `AGENTS.md` operation notes; `.opencode/agents/{worker,reviewer}.md`;
  `skills/implement-from-prompt/references/dispatch-and-hygiene.md`; `docs/evals/harness-guidance.md`;
  sessions-DB baseline indicators; dogfood route.
- Approach: read existing guidance and tests, make compact edits in the six
  files, run presence checks and declared gates, record exact evidence, update
  Results/status, commit locally. Results must state that the horizon
  exit-evidence wording (`docs/milestones/V2.34.0.md:13`, `SKILL.md` pointer)
  is delivered as `skills/implement-from-prompt/references/dispatch-and-hygiene.md`
  with `skills/implement-from-prompt/SKILL.md` untouched.
- Structure: spec, AGENTS.md, worker/reviewer profiles, skill reference note,
  evidence page.
- Operations: Step 1 baseline/presence protocol; Step 2 AGENTS.md; Step 3
  profiles; Step 4 skill reference note; Step 5 evidence page; Step 6 gates/Results/
  status/local commit.
- Norms: terse always-loaded guidance, no policy change, model-free truthful
  counts/citations, honest limits.
- Safeguards: only six declared files; never edit global config, policy,
  runtime/code/tests, schemas/fixtures/prompts/glossary/ADRs/history; stop and
  report blockers instead of bypassing.
- Tests: skill validator/eval structure, docs-assurance, catalog, evidence,
  full selftest, spec-check.

## Acceptance Criteria

1. `AGENTS.md` contains the background-dispatch + idle-notification pattern
   (`background: true` including Code Mode, end turn, resume on idle
   notification, forbid blocking `subagents_wait` polling loops, concurrent
   eligible independent specs/fan-in) and the tool-usage/context-hygiene rules
   (dedicated read/grep/glob, filtered/bounded output target <8 KB, batching,
   programmatic large writes/`edit`, in-worktree path verification), and states
   that one-spec-per-worker, worktree isolation, review and human merge gates
   are unchanged.
2. Worker and reviewer profiles carry the same guidance while keeping their
   existing roles, permissions and reviewer read-only/output contract;
   `skills/implement-from-prompt/references/dispatch-and-hygiene.md` carries
   the compact pointer to `AGENTS.md` while `skills/implement-from-prompt/SKILL.md`
   stays untouched (deferred `SPEC-0036` claim), and skill/eval structure checks
   stay green.
3. `docs/evals/harness-guidance.md` records pinned baseline/tools, a guidance
   presence matrix, exact read-only sessions-DB baseline queries/results for
   `#136`/`#137` indicators with descriptive limits, the dogfood recording
   route for the next concurrent wave (issue closures + horizon exit evidence)
   and exact guidance-presence check commands/results.
4. All declared gates pass in the worktree and only the six declared files
   change; no policy/runtime/CLI/test/schema/fixture/dependency/package/CI/
   global-config/glossary/ADR/history/E3/prompt change occurs.
5. This spec carries updated Results and `status: implemented`, and `spec-check`
   holds against the declared base.

## Results

Implemented in the `SPEC-0240` worktree on base `e6470ac` with only the six
declared files changed.

- **`AGENTS.md`** — added compact `## Background dispatch (internal pdlc)` and
  `## Tool usage and context hygiene` sections: `background: true` spawn
  (including Code Mode `tools.subagent({ ..., background: true })`), end turn /
  resume on idle notification, no `subagents_wait` polling loops, concurrent
  eligible independent specs (one worktree per spec) with fan-in, unchanged
  one-spec-per-worker/worktree-isolation/review/human-merge gates and
  workflow/tooling-guidance-only framing; `read`/`grep`/`glob` over shell,
  shell only for a pipeline/command, filtered/summarized `execute` output
  (target `<8 KB`), batching, programmatic large writes/`edit`, in-worktree path
  verification, gates/scope/verification unchanged.
- **`.opencode/agents/worker.md` / `.opencode/agents/reviewer.md`** — added
  concise inherited-operation guidance carrying the same rules (reviewer gets
  the tool-usage rules and explicit pointer to the `AGENTS.md`
  background-dispatch guidance, and stays read-only). Roles, permissions
  (reviewer `edit` deny), loop/gate rules and reviewer output format unchanged.
- **`skills/implement-from-prompt/references/dispatch-and-hygiene.md`** — new
  compact pointer note restating the spawn/idle-notification and bounded-tool
  patterns and pointing to the `AGENTS.md` sections. The horizon exit-evidence
  wording (`docs/milestones/V2.34.0.md:13`, `SKILL.md` pointer) is delivered as
  `skills/implement-from-prompt/references/dispatch-and-hygiene.md` with
  `skills/implement-from-prompt/SKILL.md` untouched (deferred ready `SPEC-0036`
  claim; `git diff --name-only main -- skills/implement-from-prompt/SKILL.md`
  prints nothing).
- **`docs/evals/harness-guidance.md`** — new model-free evidence page with
  pinned baseline commit/host/tool versions, guidance location matrix, exact
  read-only sessions-DB baseline query (`node:sqlite` `readOnly` +
  `PRAGMA query_only = ON` over `~/.local/share/opencode/opencode.db`,
  `session_v2`/`session_message`/`session_part`, cutoff
  `2026-12-24T19:25:00Z`), observed pre-guidance values (`#136`: 316
  `subagents_wait` execute calls, 19.37 h, p50 236 s, 133 ≥300 s timeouts, 355
  direct + 23 nested `background` unset spawns, max 2 concurrent; `#137`:
  14,957 shell calls, 3,189 file-read calls / 21.3%, 2,619 search/list calls /
  17.5%, 81.44 MB output, 3,499 >8 KB outputs, 690 `write` calls / 10.37 MB over
  116 specs), descriptive limits, guidance-presence check commands/results, the
  `SPEC-0241` + `SPEC-0242` dogfood route (issue closure comments + `V2.34.0`
  exit evidence, not a new test), and limits (no model/paid/network draw, no
  live dogfood run).
- **Presence checks** — required statements present in `AGENTS.md`, worker and
  reference note; reviewer keeps `action: edit` + `effect: deny`, read-only
  wording and `VERDICT/SPEC/TESTS/FINDINGS` output format.
- **Gates** (all run in the worktree after `npm ci --ignore-scripts
  --no-audit --no-fund`): `node scripts/eval.mjs check --root skills` — 137
  cases, 135 runnable, 2 manual, no findings; `node
  scripts/validate-skills.mjs --root skills` — 18 skills, all clear; `node
  scripts/check-docs-assurance.mjs` — 7 docs / 2 SVG / 7 Mermaid / 0 errors /
  0 warnings; `node scripts/check-catalog.mjs` — 20 checks / 4 profiles / 8
  differences, 0 errors; `node scripts/check-evidence.mjs` — 6 documents, 0
  errors, 0 warnings; `npm run --silent selftest` — pass (575 + 988 + 90 + 7 +
  4 + 33 tests, 0 fail, parity 2/2); `node scripts/spec-check.mjs --spec
  docs/specs/active/SPEC-0240-delivery-harness-background-dispatch-and-tool-hygiene.md
  --base main` — ok, contract holds. `git diff --name-only main...HEAD` shows
  only the six declared paths and `docs/milestones/V2.34.0.md` is untouched.
- **Left out:** no policy/gate/authority/runtime/CLI/test/schema/fixture/
  dependency/package/CI/global-config/glossary/ADR/history/E3/prompt change; the
  live dogfood measurement is deferred to the `SPEC-0241` + `SPEC-0242`
  concurrent wave and recorded in `#136`/`#137` closure comments and `V2.34.0`
  exit evidence.
