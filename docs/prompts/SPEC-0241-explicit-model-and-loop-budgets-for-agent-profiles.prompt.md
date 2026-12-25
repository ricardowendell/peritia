---
spec: SPEC-0241
spec_sha: 583c637137e38d1d3f047b5e30161b6b896ec2897f5d34310c739a5652fff2da
contract_sha: 2684aef5108377766fe37aa8415ff59a85ee862716184ef2f8d100168182317d
---

# Implementation Prompt: SPEC-0241 Explicit model and bounded loop budgets for worker, reviewer and spec-reviewer profiles

## Source Spec

- backlog/tasks/task-266 - harness-pin-explicit-model-and-bounded-steps-on-worker-reviewer-spec-reviewer-profiles.md
- https://github.com/ricardowendell/peritia/issues/138
- .opencode/agents/worker.md
- .opencode/agents/reviewer.md
- agents/spec-reviewer.md
- AGENTS.md
- docs/pipeline.md

## Requirements

- [required] [OB-1] The implementation MUST add explicit frontmatter to each of the three profiles: `.opencode/agents/worker.md` gets `model: opencode-go/deepseek-v4.1-flash` and `steps: 220`; `.opencode/agents/reviewer.md` and `agents/spec-reviewer.md` each get `model: agentworks/deepseek-v4-1-flash` and `steps: 120`. (source: SPEC-0241 OB-1).
- [required] [OB-2] All existing frontmatter keys (`description`, `mode`, `permissions`) and all body instructions, roles, permissions and output formats MUST stay intact. (source: SPEC-0241 OB-2).
- [required] [OB-3] Before finalizing the pins, the implementation MUST confirm model-free by read-only file inspection of local evidence on disk that agent frontmatter accepts `model:` and an integer `steps:` field and record the observed evidence in `docs/evals/agent-profiles.md`: the installed OpenCode version file/bundled schema or docs on disk (for example under the OpenCode application resources or install directory), existing local configs (`~/.config/opencode/opencode.json`, `.opencode/opencode.json`) and existing profile frontmatter, using no network draw and no new CLI invocation beyond the worker's allowed `git *`/`node *`/`bun *` commands. (source: SPEC-0241 OB-3).
- [required] [OB-4] If local evidence is absent, unreadable, inconclusive or shows a field is not accepted, the worker MUST stop and report the blocker instead of guessing or inventing another mechanism. (source: SPEC-0241 OB-4).
- [required] [OB-5] The implementation MUST confirm the observed configuration precedence from the same local evidence (existing repo/global config contents, agent frontmatter semantics documented in local OpenCode docs/schema, or a local doc that explicitly states the ordering); if local evidence contradicts or cannot confirm the ordering (source: SPEC-0241 OB-5).
- [required] [OB-6] the worker MUST stop and report instead of asserting it. (source: SPEC-0241 OB-6).
- [required] [OB-7] It MUST then add a compact **model and loop-budget precedence** note to `AGENTS.md` stating the observed ordering: agent profile frontmatter `model:`/`steps:` (a subagent profile's own declaration) overrides repo `.opencode/opencode.json`, which overrides global `~/.config/opencode/opencode.json` (source: SPEC-0241 OB-7).
- [required] [OB-8] the note MUST state that this repo pins its three subagent profiles in frontmatter and does not edit the global config (source: SPEC-0241 OB-8).
- [required] [OB-9] and MUST NOT claim a policy/gate change. (source: SPEC-0241 OB-9).
- [required] [OB-10] The implementation MUST add the model-free guard test `scripts/lib/agent-profiles.test.mjs` (Node built-in test runner and `node:fs`/`node:path` only; no new dependency, no network, no model draw) asserting for all three profile paths: the file parses YAML-style frontmatter (between the first `---` lines); `model:` is a non-empty `provider/model`-like string matching the expected exact pin (worker `opencode-go/deepseek-v4.1-flash`; reviewer and spec-reviewer `agentworks/deepseek-v4-1-flash`); `steps:` is a positive integer equal to the declared exact pin (worker 220, reviewer/spec-reviewer 120) and asserted at or below its cap (220/120); no placeholder tokens (`TODO`, `TBD`, `<...>`, `REPLACE`) appear in the `model:`/`steps:` values; and the reviewer still declares edit-deny and the spec-reviewer still denies shell. (source: SPEC-0241 OB-10).
- [required] [OB-11] The test MUST be discovered by `npm run --silent selftest` via the existing `scripts/lib/*.test.mjs` glob without changing package scripts. (source: SPEC-0241 OB-11).
- [required] [OB-12] The implementation MUST add `docs/evals/agent-profiles.md` recording: pinned baseline commit and host/tool versions; the exact before/after frontmatter values for the three profiles; the guidance/precedence location (AGENTS.md section); the local field-support and precedence evidence used; the exact guard test command and its result; exact presence-check commands/results showing the `AGENTS.md` precedence note is present and the reviewer edit-deny / spec-reviewer shell-deny lines remain; the sessions-DB tool-call context figures published in issue `#138` (282/181/p50 126/39/p90 204/91), cited to `#138` only and marked as context, not re-measured (and noting `docs/evals/harness-guidance.md` supplies only the `#136`/`#137` wait/shell/write context); and the `#138` A/B disposition: the live 1-day/multi-spec A/B (p50/p90 streaming latency, cycle time, token/cost, rejection/rework rate) is NOT run here because it requires paid model budget, so `#138`'s A/B acceptance criterion remains open/budget-gated and is recorded as an explicit limitation (issue closure decision stays human). (source: SPEC-0241 OB-12).
- [required] [OB-13] The implementation MUST keep all other files unchanged: no policy/ `docs/pipeline.md`/horizon-manifest change, no runtime/CLI/script other than the new test, no schema/fixture/dependency/package/lockfile/CI/global-config/ glossary/ADR/history/E3/prompt change; only the seven declared files may change. (source: SPEC-0241 OB-13).
- [required] [OB-14] The implementation MUST update this spec's Results and `status: implemented` only after all declared gates pass in the worktree. (source: SPEC-0241 OB-14).

## Entities

- [suggested] `.opencode/agents/{worker,reviewer}.md`; `agents/spec-reviewer.md`; `AGENTS.md` precedence note; `scripts/lib/agent-profiles.test.mjs`; `docs/evals/agent-profiles.md`. (source: SPEC-0241 Prompt Notes Entities).

## Approach

- [suggested] inspect existing profiles, global/local config and local OpenCode version evidence; make minimal frontmatter/note/test/evidence edits in the seven files; run declared gates; record exact results; update Results/status; commit locally. (source: SPEC-0241 Prompt Notes Approach).

## Operations

- [suggested] Step 1 local field-support/config evidence; Step 2 profile pins; Step 3 AGENTS.md precedence note; Step 4 guard test; Step 5 evidence page; Step 6 gates/Results/status/local commit. (source: SPEC-0241 Prompt Notes Operations).

## Norms

- [suggested] compact note, model-free truthful evidence, honest A/B limitation, no policy/gate/authority change. (source: SPEC-0241 Prompt Notes Norms).

## Safeguards

- [suggested] only seven declared files; never edit global config, policy, runtime/CLI/schemas/fixtures/prompts/glossary/ADRs/history; stop and report blockers instead of bypassing. (source: SPEC-0241 Prompt Notes Safeguards).

## Structure

- [write] `docs/specs/active/SPEC-0241-explicit-model-and-loop-budgets-for-agent-profiles.md` — allowed implementation path.
- [write] `.opencode/agents/worker.md` — allowed implementation path.
- [write] `.opencode/agents/reviewer.md` — allowed implementation path.
- [write] `agents/spec-reviewer.md` — allowed implementation path.
- [write] `AGENTS.md` — allowed implementation path.
- [write] `scripts/lib/agent-profiles.test.mjs` — allowed implementation path.
- [write] `docs/evals/agent-profiles.md` — allowed implementation path.

## Verification

- [required] AC-1: `.opencode/agents/worker.md` declares `model: opencode-go/deepseek-v4.1-flash` and exact `steps: 220` (<= cap 220); `.opencode/agents/reviewer.md` and `agents/spec-reviewer.md` each declare `model: agentworks/deepseek-v4-1-flash` and exact `steps: 120` (<= cap 120); existing descriptions, modes, permissions, roles, bodies and reviewer/spec-reviewer output and read-only boundaries are intact. (source: SPEC-0241 AC-1).
- [required] AC-2: `AGENTS.md` carries the compact observed-precedence note (agent frontmatter > repo `.opencode/opencode.json` > global `~/.config/opencode/opencode.json`, repo pins in frontmatter, no global edit, not a policy change), backed by local evidence or a stop/report blocker. (source: SPEC-0241 AC-2).
- [required] AC-3: `scripts/lib/agent-profiles.test.mjs` is a model-free Node-builtin guard that passes on the pinned profiles and fails on missing/wrong/over-cap/placeholder pins; it is discovered by the existing selftest glob. (source: SPEC-0241 AC-3).
- [required] AC-4: `docs/evals/agent-profiles.md` records baseline/host/tool versions, the before/after pins, the precedence and local field-support evidence, exact guard command/result, exact presence-check commands/results for the `AGENTS.md` note and reviewer/spec-reviewer permission lines, sessions-DB tool-call context figures cited to `#138` only, the budget-gated `#138` A/B limitation, and honest limits. (source: SPEC-0241 AC-4).
- [required] AC-5: All declared gates pass in the worktree and only the seven declared files change; no global-config, policy, runtime/CLI, dependency, schema/fixture, E3, glossary, ADR, history or prompt change occurs. (source: SPEC-0241 AC-5).
- [required] AC-6: This spec carries updated Results and `status: implemented`, and `spec-check` holds against the declared base. (source: SPEC-0241 AC-6).

Done when every acceptance criterion passes, every listed gate is green with only the seven declared files changed, and this spec's Results and status are updated.
