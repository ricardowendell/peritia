# Harness guidance: background dispatch and tool-usage/context hygiene (SPEC-0240 / #136, #137)

Model-free, deterministic evidence for the `V2.34.0` guidance slice (`SPEC-0240`
/ `TASK-265`). It records where the required guidance lives, the pinned
read-only sessions-DB baseline, the guidance-presence check commands/results and
the dogfood recording route. It changes no policy, gate, review boundary or
authority; no model, paid or network draw occurred and no live dogfood run
happened inside this spec.

## Pinned baseline and environment

- **Baseline commit:** `e6470ac` (`e6470acf6d54c7302dd5f53b9efb3a123f493d4d`,
  2026-12-24), the base commit of the `SPEC-0240` branch/worktree.
- **Host:** macOS (Darwin) arm64, product version `27.2.1`.
- **Tool versions:** Node `v24.22.3` (built-in `node:sqlite`), npm `11.19.1`,
  git `2.56.1`, SQLite `3.54.0`, package `agent-skills@1.1.0-preview.1`.
- **Sessions DB placeholder path:** `~/.local/share/opencode/opencode.db`
  (opened read-only; no absolute host path is recorded on this page).

## Guidance location matrix

Every required rule maps to a file and section; the reviewer carries an explicit
pointer to the `AGENTS.md` background-dispatch guidance instead of restating the
spawn mechanics, because it is a read-only gate that does not dispatch workers.

| Rule | Required statement | Location |
| --- | --- | --- |
| Background spawn | `background: true`, including `tools.subagent({ ..., background: true })` in Code Mode | `AGENTS.md` §Background dispatch (internal pdlc); `.opencode/agents/worker.md` §Inherited operation guidance; `skills/implement-from-prompt/references/dispatch-and-hygiene.md` |
| Idle resume | End the orchestrator turn after dispatch and resume from the subagent idle notification | `AGENTS.md` §Background dispatch; `.opencode/agents/worker.md` §Inherited operation guidance; reference note |
| No blocking poll | Do not run `subagents_wait` polling loops around active workers | `AGENTS.md` §Background dispatch; `.opencode/agents/worker.md`; `.opencode/agents/reviewer.md` (pointer); reference note |
| Concurrency/fan-in | Dispatch eligible independent specs concurrently (one worktree per spec) and fan in after notifications | `AGENTS.md` §Background dispatch; `.opencode/agents/worker.md`; reference note |
| Unchanged boundaries | One-spec-per-worker, worktree isolation, review gates and human merge gates unchanged; workflow/tooling guidance, not a policy change | `AGENTS.md` §Background dispatch; `.opencode/agents/worker.md`; `.opencode/agents/reviewer.md`; reference note |
| Dedicated tools | Prefer `read`/`grep`/`glob` for file inspection; shell only when a pipeline/command is needed | `AGENTS.md` §Tool usage and context hygiene; `.opencode/agents/worker.md`; `.opencode/agents/reviewer.md`; reference note |
| Bounded output | Pipe/filter long output and summarize in `execute`; keep tool results bounded (target `<8 KB`) | `AGENTS.md` §Tool usage and context hygiene; `.opencode/agents/worker.md`; `.opencode/agents/reviewer.md`; reference note |
| Batching | Batch independent reads/searches in one assistant turn or one `execute` call | `AGENTS.md` §Tool usage and context hygiene; `.opencode/agents/worker.md`; `.opencode/agents/reviewer.md`; reference note |
| Large writes/edit | Generate large docs/audit files programmatically in `execute` instead of streaming through `write`; use `edit` for incremental changes | `AGENTS.md` §Tool usage and context hygiene; `.opencode/agents/worker.md`; reference note (reviewer is read-only and never uses `write`/`edit`) |
| Path verification | Stay inside the assigned worktree and verify the path before writing/inspecting | `AGENTS.md` §Tool usage and context hygiene; `.opencode/agents/worker.md`; `.opencode/agents/reviewer.md`; reference note |
| Gates unchanged | Gates, scope rules and verification requirements do not change | `AGENTS.md` §Tool usage and context hygiene; `.opencode/agents/worker.md`; `.opencode/agents/reviewer.md`; reference note |
| Skill pointer | Compact pointer note under `references/`; `skills/implement-from-prompt/SKILL.md` untouched (deferred ready `SPEC-0036` claim) | `skills/implement-from-prompt/references/dispatch-and-hygiene.md` |

## Read-only sessions-DB baseline

The baseline is descriptive local history, not a test and not causal proof. It
opens `~/.local/share/opencode/opencode.db` through Node `node:sqlite` with
`{ readOnly: true }` and `PRAGMA query_only = ON`, reads only `session_v2`,
`session_message` and `session_part`, and never writes. Sessions are scoped to
the main repository checkout (`session_v2.directory`, derived from
`git rev-parse --path-format=absolute --git-common-dir`) with `time_created`
before the pinned pre-guidance cutoff `2026-12-24T19:25:00Z`; that cutoff
reproduces issue `#137`'s reported 14,957 shell calls and issue `#136`'s
reported 355 direct background-unset spawns.

Exact query run from the repository (or a worktree) at the pinned baseline:

```sh
node <<'EOF'
const { DatabaseSync } = require("node:sqlite");
const { homedir } = require("node:os");
const { join, dirname } = require("node:path");
const { execFileSync } = require("node:child_process");
const repo = dirname(execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).trim());
const db = new DatabaseSync(join(homedir(), ".local/share/opencode/opencode.db"), { readOnly: true });
db.exec("PRAGMA query_only = ON");

const cutoff = Date.parse("2026-12-24T19:25:00Z");
const sessions = db.prepare("SELECT id FROM session_v2 WHERE directory = ? AND time_created < ?").all(repo, cutoff);
const ids = new Set(sessions.map((s) => s.id));

let waitCalls = 0, waitMs = 0, subDirect = 0, subDirectUnset = 0, subNested = 0, subNestedUnset = 0;
let shellCalls = 0, shellOutBytes = 0, shellOver8k = 0, readCalls = 0, searchCalls = 0;
let writeCalls = 0, writeBytes = 0, nonSpecWriteBytes = 0;
const waitDurations = [];
const spans = [];
const bySpec = new Map();
const READ = new Set(["cat", "head", "tail", "nl", "bat", "less", "more"]);
const SEARCH = new Set(["rg", "grep", "egrep", "fgrep", "find", "ls", "fd", "tree"]);

const parts = db.prepare("SELECT data, session_id FROM session_part WHERE type = 'tool' AND time_created < ?");
for (const row of parts.iterate(cutoff)) {
  if (!ids.has(row.session_id)) continue;
  const d = JSON.parse(row.data);
  const t = d.time || {};
  if (d.name === "execute") {
    for (const c of d.state?.metadata?.toolCalls || []) {
      if (c.tool === "subagents_wait") {
        waitCalls++;
        const dur = (t.completed ?? 0) - (t.created ?? 0);
        waitMs += dur;
        waitDurations.push(dur);
      }
      if (c.tool === "subagent") {
        subNested++;
        if (c.input?.background !== true) subNestedUnset++;
        if (t.created && t.completed) spans.push([t.created, t.completed]);
      }
    }
  } else if (d.name === "subagent") {
    subDirect++;
    if (d.state?.input?.background !== true) subDirectUnset++;
    if (t.created && t.completed) spans.push([t.created, t.completed]);
  } else if (d.name === "shell") {
    shellCalls++;
    const content = JSON.stringify(d.state?.content || []);
    const bytes = Buffer.byteLength(content, "utf8");
    shellOutBytes += bytes;
    if (bytes > 8192) shellOver8k++;
    let cmd = String(d.state?.input?.command || "").trim();
    while (/^cd\s+[^&;]+\s*(&&|;)\s*/.test(cmd)) cmd = cmd.replace(/^cd\s+[^&;]+\s*(&&|;)\s*/, "");
    cmd = cmd.replace(/^[A-Za-z_][A-Za-z0-9_]*=(?:'[^']*'|"[^"]*"|\S+)\s+/, "");
    const tokens = cmd.split(/\s+/);
    const first = tokens[0] || "";
    if (READ.has(first) || (first === "sed" && tokens.includes("-n"))) readCalls++;
    if (SEARCH.has(first)) searchCalls++;
  } else if (d.name === "write") {
    writeCalls++;
    const input = d.state?.input || {};
    const bytes = Buffer.byteLength(JSON.stringify(input), "utf8");
    writeBytes += bytes;
    const m = String(input.path || "").match(/SPEC-\d+/i);
    if (m) {
      const key = m[0].toUpperCase();
      bySpec.set(key, (bySpec.get(key) || 0) + bytes);
    } else nonSpecWriteBytes += bytes;
  }
}

const idle = db.prepare("SELECT COUNT(*) AS c FROM session_message m JOIN session_v2 s ON s.id = m.session_id WHERE s.directory = ? AND s.time_created < ? AND m.type = 'idle'").get(repo, cutoff).c;

waitDurations.sort((a, b) => a - b);
const events = [];
for (const [s, e] of spans) { events.push([s, 1]); events.push([e, -1]); }
events.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
let cur = 0, maxConcurrent = 0;
for (const [, delta] of events) { cur += delta; if (cur > maxConcurrent) maxConcurrent = cur; }
const specBytes = [...bySpec.values()];
const mb = (n) => (n / 1048576).toFixed(2);
const pct = (n) => ((n / shellCalls) * 100).toFixed(1);

console.log(JSON.stringify({
  cutoff: "2026-12-24T19:25:00Z",
  sessions: sessions.length,
  idle_messages: idle,
  issue_136: {
    subagents_wait_execute_calls: waitCalls,
    wait_hours: (waitMs / 3600000).toFixed(2),
    wait_p50_s: Math.round(waitDurations[Math.floor(waitDurations.length / 2)] / 1000),
    wait_timeouts_300s: waitDurations.filter((x) => x >= 300000).length,
    subagent_spawns_direct: subDirect,
    subagent_spawns_nested_execute: subNested,
    background_unset_direct: subDirectUnset,
    background_unset_nested: subNestedUnset,
    max_concurrent_subagent_calls: maxConcurrent,
  },
  issue_137: {
    shell_calls: shellCalls,
    shell_file_read_calls: readCalls,
    shell_file_read_share_pct: pct(readCalls),
    shell_search_list_calls: searchCalls,
    shell_search_list_share_pct: pct(searchCalls),
    shell_output_mb: mb(shellOutBytes),
    shell_outputs_over_8kb: shellOver8k,
    write_calls: writeCalls,
    write_mb: mb(writeBytes),
    write_specs: bySpec.size,
    write_mean_kb_per_spec: Math.round(specBytes.reduce((a, b) => a + b, 0) / specBytes.length / 1024),
    write_max_spec_kb: Math.round(Math.max(...specBytes) / 1024),
    write_non_spec_mb: mb(nonSpecWriteBytes),
  },
}, null, 2));
db.close();
EOF
```

Observed pre-guidance values at that pinned cutoff (exact output):

```json
{
  "cutoff": "2026-12-24T19:25:00Z",
  "sessions": 212,
  "idle_messages": 900,
  "issue_136": {
    "subagents_wait_execute_calls": 316,
    "wait_hours": "19.37",
    "wait_p50_s": 236,
    "wait_timeouts_300s": 133,
    "subagent_spawns_direct": 355,
    "subagent_spawns_nested_execute": 23,
    "background_unset_direct": 355,
    "background_unset_nested": 23,
    "max_concurrent_subagent_calls": 2
  },
  "issue_137": {
    "shell_calls": 14957,
    "shell_file_read_calls": 3189,
    "shell_file_read_share_pct": "21.3",
    "shell_search_list_calls": 2619,
    "shell_search_list_share_pct": "17.5",
    "shell_output_mb": "81.44",
    "shell_outputs_over_8kb": 3499,
    "write_calls": 690,
    "write_mb": "10.37",
    "write_specs": 116,
    "write_mean_kb_per_spec": 84,
    "write_max_spec_kb": 321,
    "write_non_spec_mb": "0.87"
  }
}
```

Indicator definitions and limits:

- `subagents_wait_execute_calls` counts `execute` tool parts whose
  `state.metadata.toolCalls` contains `subagents_wait`; wait time is
  `time.completed - time.created` of those parts; `wait_timeouts_300s` counts
  waits of at least 300,000 ms.
- `background_unset_*` counts direct `subagent` tool parts and Code Mode nested
  `subagent` calls whose `input.background` is not `true`.
- `max_concurrent_subagent_calls` is the peak overlap of `subagent` call spans.
- `shell_file_read_calls` counts shell commands whose first command (after
  stripping leading `cd … &&`/`;` chains and leading `VAR=…` assignments) is
  `cat`, `head`, `tail`, `nl`, `bat`, `less`, `more` or `sed -n`;
  `shell_search_list_calls` counts `rg`, `grep`, `egrep`, `fgrep`, `find`, `ls`,
  `fd` or `tree`. These are heuristic command-name classifiers, so their shares
  differ from the issue `#137` narrative counts (603 file reads / 683
  search-list calls), which used a different classifier; the issue figures are
  not claimed as reproduced here.
- `shell_output_mb` and `shell_outputs_over_8kb` measure UTF-8 bytes of
  `JSON.stringify(state.content)` per shell part; `write_mb` measures UTF-8
  bytes of `JSON.stringify(state.input)` per `write` part, grouped per spec by a
  `SPEC-####` match in `input.path` (116 distinct specs; 0.87 MB on non-spec
  paths). The observed values are close to the issue narrative (`82.3 MB`,
  `3,437` outputs, `10.4 MB` writes) but not identical because the DB is live,
  grows with every session, and the snapshot/classifier differs.
- This is a read-only descriptive sample of local history, not a causal proof
  that the guidance reduces wait/polling/tool waste; the DB grows and is
  machine-specific. No writes were made to the DB.

## Guidance-presence checks

Exact commands run in the worktree after the edits:

```sh
for f in AGENTS.md .opencode/agents/worker.md .opencode/agents/reviewer.md skills/implement-from-prompt/references/dispatch-and-hygiene.md; do
  printf '%s: background=%s idle=%s wait=%s concurrent=%s unchanged=%s read=%s bounded=%s batch=%s edit=%s path=%s\n' \
    "$f" \
    "$(grep -ci 'background: true' "$f")" \
    "$(grep -ci 'idle notification' "$f")" \
    "$(grep -ci 'subagents_wait' "$f")" \
    "$(grep -ci 'concurrent' "$f")" \
    "$(grep -ci 'unchanged' "$f")" \
    "$(grep -ci 'read`/`grep`/`glob' "$f")" \
    "$(grep -ci '<8 KB' "$f")" \
    "$(grep -ci 'batch' "$f")" \
    "$(grep -ci 'edit' "$f")" \
    "$(grep -ci 'verify the path' "$f")"
done
grep -nE 'action: edit|effect: deny|read-only|VERDICT: APPROVE\|REJECT' .opencode/agents/reviewer.md
git diff --name-only main -- skills/implement-from-prompt/SKILL.md
wc -l AGENTS.md .opencode/agents/worker.md .opencode/agents/reviewer.md skills/implement-from-prompt/references/dispatch-and-hygiene.md
```

Observed results:

```text
AGENTS.md: background=2 idle=1 wait=1 concurrent=1 unchanged=1 read=1 bounded=1 batch=1 edit=2 path=1
.opencode/agents/worker.md: background=1 idle=1 wait=1 concurrent=1 unchanged=1 read=1 bounded=1 batch=1 edit=3 path=1
.opencode/agents/reviewer.md: background=0 idle=0 wait=1 concurrent=0 unchanged=1 read=1 bounded=1 batch=1 edit=3 path=1
skills/implement-from-prompt/references/dispatch-and-hygiene.md: background=2 idle=1 wait=1 concurrent=1 unchanged=2 read=1 bounded=1 batch=1 edit=1 path=1
5:  - action: edit
7:    effect: deny
19:You are the **reviewer**, a **read-only** quality gate. You do NOT edit anything.
39:read-only and must not leave an artifact in the worktree.
50:  inspecting. You stay read-only: never use `write` or `edit`, and do not
60:VERDICT: APPROVE|REJECT
122 AGENTS.md
68 .opencode/agents/worker.md
65 .opencode/agents/reviewer.md
22 skills/implement-from-prompt/references/dispatch-and-hygiene.md
277 total
```

The reviewer's `background=0`/`concurrent=0` is the explicit pointer to the
`AGENTS.md` guidance (it does not dispatch workers); its `action: edit` +
`effect: deny` permissions, read-only boundary and output format remain intact.
`git diff --name-only main -- skills/implement-from-prompt/SKILL.md` printed
nothing, confirming `SKILL.md` is untouched. Presence counts are a check that
the statements exist, not proof of model behaviour.

## Dogfood recording route

The next concurrent wave (`SPEC-0241` + `SPEC-0242`) is the `#136`/`#137`
dogfood; it is not a new repository test and no dogfood result is claimed here.
Record the before/after metrics in:

1. the `#136` and `#137` issue closure comments (before = the pinned baseline
   above; after = the same read-only query re-run with a post-wave cutoff over
   the concurrent wave's sessions, reporting the same indicators), and
2. the `V2.34.0` horizon exit evidence (`docs/milestones/V2.34.0.md` closure
   bullet: background dispatch and the `SPEC-0241` + `SPEC-0242` concurrent wave
   as the `#136`/`#137` dogfood with read-only sessions-DB before/after
   metrics).

## Limits

- Model-free and deterministic: no model call, paid draw, network request or
  live dogfood run occurred inside this spec; no claim that the dogfood has
  already run.
- No policy/gate/authority/merge/approval change: `docs/pipeline.md`,
  one-spec-per-worker, worktree isolation, review verdict contract, human gates,
  runtime/CLI/scripts/tests/schemas/fixtures/dependencies/package/CI/glossary/
  ADRs/history/E3 prompts and global `~/.config/opencode` are unchanged.
- `skills/implement-from-prompt/SKILL.md` stays untouched because deferred ready
  `SPEC-0036` claims that path; the horizon exit-evidence wording that names a
  `SKILL.md` pointer is delivered as
  `skills/implement-from-prompt/references/dispatch-and-hygiene.md`.
- `check-evidence` scans only its declared coverage/discriminating/matrix pages
  and `check-docs-assurance` exempts `docs/evals/**` and does not include
  `AGENTS.md`; this page and the `AGENTS.md` edits therefore rest on the
  presence-check commands/results recorded above.
