---
spec: SPEC-0240
spec_sha: 91ec324a95d26e602f3a55cde398e7de3da54a04980520afafcdc9c1453e44b1
contract_sha: d306e1098f292c8e47a8c245323263254e599aff1b3a637f3c67d3fc4cdd7ad0
---

# Implementation Prompt: SPEC-0240 Background worker/reviewer dispatch and tool-usage/context-hygiene guidance

## Source Spec

- backlog/tasks/task-265 - harness-background-worker-reviewer-dispatch-and-tool-usage-context-hygiene-guidance.md
- https://github.com/ricardowendell/peritia/issues/136
- https://github.com/ricardowendell/peritia/issues/137
- AGENTS.md
- .opencode/agents/worker.md
- .opencode/agents/reviewer.md
- skills/implement-from-prompt/SKILL.md
- docs/pipeline.md

## Requirements

- [required] [OB-1] The implementation MUST add to `AGENTS.md` a compact **background dispatch** operation note stating: spawn independent subagents with `background: true` (including `tools.subagent({ ..., background: true })` in Code Mode); end the orchestrator turn after dispatch and resume from the subagent idle notification; do not run `subagents_wait` polling loops around active workers; dispatch eligible independent specs concurrently (one worktree per spec) and fan in after notifications. (source: SPEC-0240 OB-1).
- [required] [OB-2] It MUST state that one-spec-per-worker, worktree isolation, review gates and human merge gates stay unchanged and that this is workflow/tooling guidance, not a policy change. (source: SPEC-0240 OB-2).
- [required] [OB-3] The implementation MUST add to `AGENTS.md` a compact **tool usage** section covering: prefer `read`/`grep`/`glob` for file inspection and use shell only when a pipeline/command is needed; pipe/filter long command output and summarize in `execute` before returning (keep tool results bounded, target <8 KB); batch independent reads/searches in one assistant turn or one `execute` call; generate large docs/audit files programmatically in `execute` instead of streaming full content through `write`, and use `edit` for incremental changes; stay inside the assigned worktree and verify the path before writing to avoid external-directory permission asks. (source: SPEC-0240 OB-3).
- [required] [OB-4] It MUST state that gates, scope rules and verification requirements do not change. (source: SPEC-0240 OB-4).
- [required] [OB-5] The implementation MUST reflect the same guidance in `.opencode/agents/worker.md` and `.opencode/agents/reviewer.md` (concise inherited-operation sections: background dispatch where the agent dispatches subagents and the tool-usage/context-hygiene rules in both profiles), while preserving their existing role, read-only reviewer boundary, permissions and loop/gate rules. (source: SPEC-0240 OB-5).
- [required] [OB-6] The implementation MUST add a compact reference note at `skills/implement-from-prompt/references/dispatch-and-hygiene.md` that points to the `AGENTS.md` background-dispatch and tool-usage guidance and restates the spawn/idle-notification and bounded-tool patterns for the implementation flow. (source: SPEC-0240 OB-6).
- [required] [OB-7] `skills/implement-from-prompt/SKILL.md` MUST stay untouched because deferred ready `SPEC-0036` (`SPEC-0036:25`) claims that path (the SPEC-0191 precaution); no workflow rewrite, existing skill stages/ rules intact, and `validate-skills` plus `eval.mjs check --root skills` stay green. (source: SPEC-0240 OB-7).
- [required] [OB-8] The implementation MUST add `docs/evals/harness-guidance.md` recording: pinned baseline/commit and host/tool versions; a guidance location matrix mapping every required rule to its file/section; the exact read-only sessions-DB baseline query (open `~/.local/share/opencode/opencode.db` in read-only mode, `session_v2`/`session_message`/`session_part`, no writes) and observed pre-guidance values for `#136`/`#137` indicators (subagents_wait execute calls/wait time, `background` unset spawns, max concurrent workers; shell file-read/search share, >8 KB shell outputs, write bytes per spec) with honest descriptive limits; the dogfood recording route (the next concurrent wave, `SPEC-0241` + `SPEC-0242`, with before/after metrics recorded in the issue closure comments and `V2.34.0` horizon exit evidence, not as a new repo test); and exact commands/results for the guidance-presence checks (for example grep/line counts showing each required statement is present and the reviewer remains read-only) plus limits (no model/paid draw, no live dogfood run inside this spec). (source: SPEC-0240 OB-8).
- [required] [OB-9] The implementation MUST keep all other files unchanged: no code/CLI/runtime/script/test/schema/fixture/dependency/package/lockfile/CI/ policy/horizon-manifest/glossary/ADR/history/E3/prompt change and no global `~/.config/opencode` edit; only the six declared files may change. (source: SPEC-0240 OB-9).
- [required] [OB-10] The implementation MUST update this spec's Results and `status: implemented` only after all declared gates pass in the worktree. (source: SPEC-0240 OB-10).
- [suggested] add background-dispatch + idle-notification and tool-usage/ context-hygiene guidance to `AGENTS.md`, worker/reviewer profiles and a minimal `implement-from-prompt` reference note, plus `docs/evals/harness-guidance.md` with presence matrix, pinned read-only sessions-DB baseline and dogfood route; keep policy/gates/authority/review boundary unchanged; Results records the delivered reference-file path substitution (for deferred `SPEC-0036`/`SKILL.md`) for horizon closure. (source: SPEC-0240 Prompt Notes Requirements).

## Entities

- [suggested] `AGENTS.md` operation notes; `.opencode/agents/{worker,reviewer}.md`; `skills/implement-from-prompt/references/dispatch-and-hygiene.md`; `docs/evals/harness-guidance.md`; sessions-DB baseline indicators; dogfood route. (source: SPEC-0240 Prompt Notes Entities).

## Approach

- [suggested] read existing guidance and tests, make compact edits in the six files, run presence checks and declared gates, record exact evidence, update Results/status, commit locally; record the delivered reference-file path substitution in Results. (source: SPEC-0240 Prompt Notes Approach).

## Operations

- [suggested] Step 1 baseline/presence protocol; Step 2 AGENTS.md; Step 3 profiles; Step 4 skill reference note; Step 5 evidence page; Step 6 gates/Results/ status/local commit. (source: SPEC-0240 Prompt Notes Operations).

## Norms

- [suggested] terse always-loaded guidance, no policy change, model-free truthful counts/citations, honest limits. (source: SPEC-0240 Prompt Notes Norms).

## Safeguards

- [suggested] only six declared files; never edit global config, policy, runtime/code/ tests, schemas/fixtures/prompts/glossary/ADRs/history; stop and report blockers instead of bypassing. (source: SPEC-0240 Prompt Notes Safeguards).

## Structure

- [write] `docs/specs/active/SPEC-0240-delivery-harness-background-dispatch-and-tool-hygiene.md` — allowed implementation path.
- [write] `AGENTS.md` — allowed implementation path.
- [write] `.opencode/agents/worker.md` — allowed implementation path.
- [write] `.opencode/agents/reviewer.md` — allowed implementation path.
- [write] `skills/implement-from-prompt/references/dispatch-and-hygiene.md` — allowed implementation path.
- [write] `docs/evals/harness-guidance.md` — allowed implementation path.

## Verification

- [required] AC-1: `AGENTS.md` contains the background-dispatch + idle-notification pattern (`background: true` including Code Mode, end turn, resume on idle notification, forbid blocking `subagents_wait` polling loops, concurrent eligible independent specs/fan-in) and the tool-usage/context-hygiene rules (dedicated read/grep/glob, filtered/bounded output target <8 KB, batching, programmatic large writes/`edit`, in-worktree path verification), and states that one-spec-per-worker, worktree isolation, review and human merge gates are unchanged. (source: SPEC-0240 AC-1).
- [required] AC-2: Worker and reviewer profiles carry the same guidance while keeping their existing roles, permissions and reviewer read-only/output contract; `skills/implement-from-prompt/references/dispatch-and-hygiene.md` carries the compact pointer to `AGENTS.md` while `skills/implement-from-prompt/SKILL.md` stays untouched (deferred `SPEC-0036` claim), and skill/eval structure checks stay green. (source: SPEC-0240 AC-2).
- [required] AC-3: `docs/evals/harness-guidance.md` records pinned baseline/tools, a guidance presence matrix, exact read-only sessions-DB baseline queries/results for `#136`/`#137` indicators with descriptive limits, the dogfood recording route for the next concurrent wave (issue closures + horizon exit evidence) and exact guidance-presence check commands/results. (source: SPEC-0240 AC-3).
- [required] AC-4: All declared gates pass in the worktree and only the six declared files change; no policy/runtime/CLI/test/schema/fixture/dependency/package/CI/ global-config/glossary/ADR/history/E3/prompt change occurs. (source: SPEC-0240 AC-4).
- [required] AC-5: This spec carries updated Results and `status: implemented`, and `spec-check` holds against the declared base. (source: SPEC-0240 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
