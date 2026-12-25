# Agent profile model and loop-budget pins (SPEC-0241 / #138)

Model-free, deterministic evidence for the `V2.34.0` profile-pin slice
(`SPEC-0241` / `TASK-266`). It records the explicit `model:`/`steps:` pins on the
three peritia subagent profiles, the local field-support and configuration
precedence evidence, the guard test and presence-check results, the published
`#138` sessions-DB context figures and the budget-gated `#138` A/B disposition.
No model call, paid draw, network request or global-config edit occurred.

## Pinned baseline and environment

- **Baseline commit:** `799ebf7` (`799ebf749ae88fb047f405ad0c5002da2bb2e26f`,
  2026-12-25), the base commit of the `SPEC-0241` branch/worktree and `main`.
- **Host:** macOS (Darwin) arm64, product version `27.2.1`.
- **Tool versions:** Node `v24.22.3`, npm `11.19.1`, git `2.56.1`, OpenCode
  `2.6.6` (on-disk application version file and `Info.plist`
  `CFBundleShortVersionString`), `@opencode-ai/plugin` `1.15.6` (with the
  bundled `@opencode-ai/sdk` type declarations). No absolute host path is
  recorded on this page.

## Profile pins: before and after

The "before" state at `799ebf7` declared `description`, `mode` and
`permissions` only; neither `model:` nor `steps:` existed in any of the three
profiles. The "after" state adds only those two frontmatter lines per file, in
the order shown; all existing frontmatter keys and all body instructions, roles,
permissions and output formats are unchanged.

| Profile | `model:` after | `steps:` after |
| --- | --- | --- |
| `.opencode/agents/worker.md` | `opencode-go/deepseek-v4.1-flash` | `220` (cap 220) |
| `.opencode/agents/reviewer.md` | `agentworks/deepseek-v4-1-flash` | `120` (cap 120) |
| `agents/spec-reviewer.md` | `agentworks/deepseek-v4-1-flash` | `120` (cap 120) |

Worker `220` is above the `#138` worker p90 (204) and below the max (282);
reviewer/spec-reviewer `120` is above the `#138` reviewer p90 (91) and below the
max (181). The placement is a design choice; compatibility with the documented
worker loop of at most 3 fix iterations is unmeasured.
`claude/agents/spec-reviewer.md` is a Claude-format profile (`tools:`, not the
OpenCode profile named by `#138`) and stays out of scope.

## Precedence location

The compact observed-precedence note is in `AGENTS.md` §Model and loop-budget
precedence: agent profile frontmatter `model:`/`steps:` (a subagent profile's
own declaration) > repo `.opencode/opencode.json` > global
`~/.config/opencode/opencode.json`; this repo pins its three subagent profiles
in frontmatter and does not edit the global config; this is configuration
precedence, not a policy change.

## Local field-support evidence

Read-only inspection of local files on disk (no network, no new dependency, no
model draw) confirms that OpenCode accepts both fields on agent profiles:

- **SDK type declarations** at
  `~/.opencode/node_modules/@opencode-ai/sdk/dist/v2/gen/types.gen.d.ts`
  (package `~/.opencode/package.json` pins `@opencode-ai/plugin` `1.15.6`)
  declare in `export type AgentConfig` (lines 677-699):
  `model?: string;`, `variant?: string;`, `mode?: "subagent" | "primary" | "all";`,
  `steps?: number;`, `maxSteps?: number;`, `permission?: PermissionConfig;`.
- **Bundled OpenCode `2.6.6` binary** at
  `<OpenCode.app>/Contents/Resources/opencode-cli` (version file
  `Contents/Resources/opencode-cli.version` contains `2.6.6`; `Info.plist`
  `CFBundleShortVersionString` is `2.6.6`): the `Config.Agent` schema defines
  `model: Ht(fI)` and `steps: Ht(Bn)`; the model validator `fI` requires a
  `providerID/modelID` string (optionally with `#variant`, regex
  `/^[^/#]+\/[^#]+(?:#[^#]+)?$/u`); the agent markdown loader accepts
  frontmatter keys from the `Config.Agent` fields (key set starts with `name`,
  `variant`, then `Object.keys(pS.fields)`) and scans `{agent,agents}/**/*.md`
  over the `agent`/`agents`/`mode`/`modes` directories; the config agent plugin
  applies `if (N.model !== void 0) j.model = ...` and
  `if (N.steps !== void 0) j.steps = N.steps` for each agent document.
- **Existing local configs** use the same model-id format and confirm the
  provider/model targets: global `~/.config/opencode/opencode.json` sets
  top-level `"model": "opencode-go/deepseek-v4.1-flash"`, its `agents` block has
  `build`/`plan` on `opencode-go/deepseek-v4.1-flash`, `title` on
  `openai/gpt-5.6-luna#none`, `compaction` on `agentworks/glm-5-3-flash` and
  `general: {disabled: true}`, with no `worker`/`reviewer`/`spec-reviewer`
  entries, and `providers.agentworks.models` includes `deepseek-v4-1-flash`.
  Repo `.opencode/opencode.json` contains only `$schema` and
  `"skills": ["./skills"]`.

## Local precedence evidence

The same read-only inspection of the bundled binary confirms the ordering used
in the `AGENTS.md` note:

- `ConfigDiscovery.discover` returns the global directory (`~/.config/opencode`)
  and project directories (`.opencode`).
- `Config.load` merges documents in order with global documents before project
  documents, and within a directory the `opencode.json` document entry precedes
  the directory entry whose `{agent,agents}/**/*.md` files are scanned; the
  config read route describes its document list as ordered from lowest to
  highest priority.
- The config agent plugin iterates those documents in order and overwrites a
  field when the later document declares it (`if (N.model !== void 0) j.model =
  ...`, `if (N.steps !== void 0) j.steps = N.steps`), so later (project) entries
  win over earlier (global) ones, and project agent markdown wins over the repo
  JSON config.

Hence agent profile frontmatter > repo `.opencode/opencode.json` > global
`~/.config/opencode/opencode.json`. `agents/spec-reviewer.md` is linked into the
global agents directory (`~/.config/opencode/agents/spec-reviewer.md` →
`agents/spec-reviewer.md`) with no conflicting global or repo declaration, so
its own frontmatter pin applies.

## Guard test

`scripts/lib/agent-profiles.test.mjs` uses only Node built-ins (`node:test`,
`node:assert/strict`, `node:fs`, `node:path`; the repository root comes from
`import.meta.dirname`). It parses each profile's YAML-style frontmatter between
the first `---` lines, asserts the exact `model:` pins, the exact numeric
`steps:` pins at or below their caps (220/120), the absence of placeholder
tokens (`TODO`, `TBD`, `<...>`, `REPLACE`) in those values, and that the
reviewer still declares edit-deny and the spec-reviewer still denies shell. It
also exercises the validator with mutated frontmatter to prove it rejects
missing, wrong, non-numeric, over-cap, placeholder and permission drift.

Exact command and result in the worktree after the edits:

```sh
$ node --test scripts/lib/agent-profiles.test.mjs
✔ .opencode/agents/worker.md pins model opencode-go/deepseek-v4.1-flash and steps 220 (cap 220)
✔ .opencode/agents/reviewer.md pins model agentworks/deepseek-v4-1-flash and steps 120 (cap 120)
✔ agents/spec-reviewer.md pins model agentworks/deepseek-v4-1-flash and steps 120 (cap 120)
✔ guard rejects missing, wrong, non-numeric, over-cap, placeholder and permission drift
ℹ tests 4
ℹ suites 0
ℹ pass 4
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

The test is discovered by the existing `npm run --silent selftest` glob
(`node --test scripts/lib/*.test.mjs`) without any package-script change.

## Presence checks

Exact commands run in the worktree after the edits, with observed output:

```sh
$ grep -n "Model and loop-budget precedence" AGENTS.md
117:## Model and loop-budget precedence
$ grep -n "Observed precedence" AGENTS.md
119:Observed precedence, from highest to lowest: agent profile frontmatter
$ grep -n -A4 "action: edit" .opencode/agents/reviewer.md
7:  - action: edit
8-    resource: "*"
9-    effect: deny
10-  - action: shell
11-    resource: "git *"
$ grep -n -A4 "action: shell" agents/spec-reviewer.md
10:  - action: shell
11-    resource: "*"
12-    effect: deny
13-  - action: subagent
14-    resource: "*"
$ grep -n -A1 "^model:" .opencode/agents/worker.md .opencode/agents/reviewer.md agents/spec-reviewer.md
.opencode/agents/worker.md:4:model: opencode-go/deepseek-v4.1-flash
.opencode/agents/worker.md-5-steps: 220
--
.opencode/agents/reviewer.md:4:model: agentworks/deepseek-v4-1-flash
.opencode/agents/reviewer.md-5-steps: 120
--
agents/spec-reviewer.md:4:model: agentworks/deepseek-v4-1-flash
agents/spec-reviewer.md-5-steps: 120
```

Presence checks show that the statements and permission boundaries exist; they
are not proof of model behaviour.

## Sessions-DB tool-call context

Issue `#138` reports that worker sessions reach 282 tool calls and reviewer
sessions 181 (p50 126/39, p90 204/91). These figures are published context from
`#138` only; they are not re-measured in this spec.
`docs/evals/harness-guidance.md` supplies only the `#136`/`#137`
wait/shell/write context and does not supply these tool-call figures.

## `#138` A/B disposition

The live 1-day/multi-spec A/B (p50/p90 streaming latency, cycle time,
token/cost, rejection/rework rate) is **not run** here because it requires paid
model budget. `#138`'s A/B acceptance criterion therefore remains
open/budget-gated and is recorded as an explicit limitation; the issue closure
decision stays human.

## Limits

- Model-free and deterministic: no model call, paid draw, network request or
  latency measurement occurred; no quality-regression claim is made, and the
  global `~/.config/opencode/opencode.json` was not edited.
- Cap placement (`220`/`120`) is a design choice derived from the published
  `#138` p90/max context; compatibility with the documented worker loop of at
  most 3 fix iterations is unmeasured.
- `check-evidence` scans only its declared coverage/discriminating/matrix pages
  and `check-docs-assurance` exempts `docs/evals/**` and does not include
  `AGENTS.md`; the new evidence page, `AGENTS.md` note and profile pins
  therefore rest on the guard test plus the recorded presence-check
  commands/results above.
- Version evidence comes from the on-disk application version file and
  `Info.plist` (`2.6.6`); a single read-only `opencode --version` probe during
  investigation reported `v2.6.7` and is not used for the pins or baseline.
