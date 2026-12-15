# Peritia

**Knowledge into capability. Capability into evidence.**

A portable, composable, neuro-symbolic engineering capability library for AI agents.

[![skills](https://github.com/ricardowendell/peritia/actions/workflows/skills.yml/badge.svg)](https://github.com/ricardowendell/peritia/actions/workflows/skills.yml)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

> **Migration note:** Peritia was previously known as agent-skills. V1.0 represents the historical baseline, while the V2 initiative evolves the project into a composable neuro-symbolic engineering capability library.

Peritia gives agents engineering expertise through composable capabilities that
combine procedural knowledge, deterministic tools, symbolic contracts and
empirical verification across the product engineering lifecycle. Skills remain an
important interface for consuming capabilities, but they are not the architectural
boundary of the project. Peritia is independent of specific agent harnesses,
programming languages, orchestration frameworks and application domains.

## What it currently provides

The implemented V1.0 baseline in this repository is:

- **18 first-party Agent Skills** as plain Markdown (`SKILL.md` plus optional
  `references/`), grouped in [`skills.index.json`](skills.index.json) and usable
  from OpenCode, Claude Code, Codex, GitHub Copilot CLI or any host that loads
  `SKILL.md` files — see [Compatibility](#compatibility).
- **Deterministic helpers and sensors** that travel with the skills, plus
  repository checkers for skill validation, spec contracts, sensor parity,
  citations and evidence.
- **An evaluated capability process** — specs, prompt contracts, review and
  decision records — backed by the local evaluation harness and published
  evidence in [`docs/evals/coverage.md`](docs/evals/coverage.md).
- **V2 strategy references** under [`docs/strategy/v2/`](docs/strategy/v2/agent-skills-reference-index.md),
  clearly marked proposed; they are not implemented capabilities.

## Install and use

Install with symlinks, so `git pull` updates the skills in place:

```sh
git clone https://github.com/ricardowendell/peritia.git ~/src/peritia
SRC=~/src/peritia              # the path you cloned to

mkdir -p ~/.claude/skills
for s in "$SRC"/skills/*/; do
  ln -sfn "$s" ~/.claude/skills/"$(basename "$s")"
done
```

Other agents use the same pattern with a different directory — see
[Compatibility](#compatibility). If you cloned straight to `~/.agents`, the
`~/.agents/skills` tree is already the Copilot CLI path: no symlink is needed
for that agent. Commands are optional; the skills work when named in a request.
The full session walkthrough starts below under [What a session looks like](#what-a-session-looks-like).

## Roadmap and V2 direction

The V1.0 baseline is the historical release. The V2 initiative is a proposed
evolution toward a composable neuro-symbolic engineering capability library:
shared evidence semantics, an evaluation-economics audit, adaptive engineering
lenses, REASONS intent preservation and coherent guarantee improvements. Those
proposals — and related ideas such as capability profiles, a symbolic kernel, a
new CLI or domain extensions — are documented in
[`docs/strategy/v2/`](docs/strategy/v2/agent-skills-reference-index.md) and
[`docs/strategy/v2/reconciliation.md`](docs/strategy/v2/reconciliation.md); none
is implemented by this rename. Follow [`docs/roadmap.md`](docs/roadmap.md) and
GitHub issue #83 for planning; [`docs/decisions/`](docs/decisions/README.md)
records material decisions such as the naming transition.

## Contributing and verification

Start with [`CONTRIBUTING.md`](CONTRIBUTING.md); it covers layout, adding a skill
or case, measuring with the eval CLI, and the model-free checks below. Historical
specs and evidence remain under [`docs/specs/`](docs/specs/) and
[`docs/evals/`](docs/evals/); this README is the map and each `SKILL.md` is the
manual, and most skills read your `AGENTS.md` before acting.

## What a session looks like

> `/capture "users lose drafts when the tab closes"` → `/process-inbox` files it
> under backlog → `/groom` writes `docs/specs/SPEC-0007-draft-autosave.md`
> (`status: ready`) → `/prompt SPEC-0007` writes the implementation prompt →
> `/implement` builds it, adds `tests/draft-autosave.test.ts`, and sets the spec
> `implemented` → `/review-code` walks the acceptance criteria and approves the
> diff → `/docs-check` confirms nothing drifted.

Every stage between capture and audit can refuse. That is the design: a skill
that cannot refuse is just a prompt.

## Quickstart

Install using the snippet above, then open a session in a new or existing project.

**New project**

```sh
/bootstrap                      # docs tree, AGENTS.md, hooks, lint limits, CI
/capture "users lose drafts when the tab closes"
```

`/bootstrap` merges into existing config and reports collisions instead of
overwriting.

**Existing project**

```sh
/process-inbox                  # classify what you already have
```

If `docs/` already has material, `/bootstrap` stops and sends you here instead of
inventing product content. `/capture` is always safe — it only preserves your
wording.

## Skills

First-party skills are grouped by purpose in
[`skills.index.json`](skills.index.json): `pipeline`, `verify`, `observe`,
`maintain`, and `record`, with `data` reserved for measured additions.
The index is data for humans and tooling; agents route by each `SKILL.md`
`description`, so editing the index changes no `skillHash`.

| Skill | What it does | Call it with |
| --- | --- | --- |
| `bootstrap-project-harness` | Docs tree, `AGENTS.md`, hooks, lint limits and CI, for a new or existing repo | `/bootstrap` |
| `capture-idea` | Saves a raw idea in `docs/inbox`, with your wording preserved | `/capture` |
| `process-inbox` | Classifies raw notes into vision, principles, experience, system, decisions, backlog | `/process-inbox` |
| `groom-backlog` | Turns a backlog item into a small spec with acceptance criteria | `/groom` |
| `write-implementation-prompt` | Turns a `ready` spec into a scoped implementation prompt | `/prompt` |
| `implement-from-prompt` | Builds it, tests it, and flips the spec to `implemented` | `/implement` |
| `python-luminary` | Python implementation, refactoring and review with idiomatic data models and clear boundaries (draft; unmeasured) | name the skill |
| `rust-luminary` | Rust implementation, refactoring and review above the compiler: ownership, error policy, crate boundaries and `file:line` findings (draft; unmeasured) | name the skill |
| `review-code` | Reviews a diff or PR against its spec; returns APPROVE or REJECT with evidence | `/review-code` |
| `experience-review` | Read-only review of a built interface against DOM, axe or browser evidence; four certainty labels and partial coverage when no preview is reachable | `/experience-review` |
| `find-blind-spots` | Interviews you until every branch of a plan is closed | `/blind-spots` |
| `audit-docs` | Read-only drift and contradiction audit of the product docs | `/docs-check` |
| `record-decision` | Records a decision as an ADR, including what was traded away | `/record-decision` |
| `tighten-harness` | Tightens one gate, with evidence and no source changes | `/tighten-harness` |
| `survey-inflight-work` | Surveys branches, worktrees and PRs; reports overlap, blockers and landing order | `/inflight` |
| `sync-branch` | Brings a branch up to date with its base: fetch, ff/rebase/merge, stop on conflict | `/sync-branch` |
| `report-project-status` | One-page status from open issues, backlog, specs and CI; at most three next steps | `/status` |
| `audit-code-quality` | Read-only audit of coupling, duplication, tests and debt; ranked register, no score | `/quality-check` |

`python-luminary` is an authored draft for Python implementation judgment. Its
compact core routes to references for the data model, iteration, domain types,
architecture, resource ownership, concurrency, tooling and review tradeoffs.
It complements the implementation and review skills and preserves existing
project tools. Its six evaluation candidates are **unmeasured**; see
[`docs/evals/coverage.md`](docs/evals/coverage.md). It claims no demonstrated
advantage over an agent without the skill.

## The loop

| # | Stage | Reads | Writes | Refuses when |
| --- | --- | --- | --- | --- |
| 1 | Capture | your words | `docs/inbox/<date>-<slug>.md`, `status: unprocessed` | never — it only preserves |
| 2 | Process | inbox notes | edits under `product/`, `principles/`, `experience/`, `system/`, `decisions/`, `backlog/` | a note is still exploratory, or a product-doc change lacks your confirmation |
| 3 | Groom | backlog + product docs | `docs/specs/SPEC-NNNN-<slug>.md`, `status: ready` | intent is unclear, scope is too broad, or a gap blocks implementation |
| 4 | Prompt | the `ready` spec | `docs/prompts/SPEC-NNNN-<slug>.prompt.md` | the spec is not `ready` |
| 5 | Blind spots *(optional)* | the prompt | the prompt, with open branches resolved | the plan still has an open branch |
| 6 | Implement | prompt + spec | code, tests; spec moves `in_progress` → `implemented` | an acceptance criterion fails, or scope would change |
| 7 | Review | diff + spec | no files — a verdict with evidence | an AC lacks evidence, a gate fails, or the change cannot be isolated |
| 8 | Audit | all docs | findings + proposed edits | nothing — it is read-only |

Four skills sit outside this loop, because they answer questions or take actions
that span several specs rather than one change: `/inflight` before choosing what
to work on and before a merge fan-in, `/sync-branch` when a branch must catch up
with its base, and `/quality-check` at a milestone or before planning a refactor.
`tighten-harness` is the fourth, and it only touches config.

The spec status is the contract between stages:

- `/groom` only writes `ready` when acceptance criteria exist and nothing blocks
  implementation.
- `/prompt` refuses any other status, so a half-groomed spec cannot become code.
- `/implement` marks `in_progress` before editing, and `implemented` only after
  walking **every** acceptance criterion and populating `tests:`.
- `/review-code` never approves with a failing or unrun gate; it produces the
  evidence, and the project's gate records the transition.
- `/docs-check` catches drift after the fact — it never edits.

## Where files go

<details>
<summary>The docs tree created by <code>/bootstrap</code></summary>

```
docs/
  inbox/                    # raw captures (capture-idea)
  backlog/                  # now-next-later.md, release-plan.md
  product/                  # vision.md, scope.md, language.md
  principles/               # design.md, visual-design.md, voice.md, product-principles.md
  experience/               # user journeys
  system/                   # descriptions; links to architecture.md
  decisions/                # ADR-NNNN-*.md
  specs/                    # SPEC-NNNN-*.md
  prompts/                  # SPEC-NNNN-*.prompt.md
  architecture.md           # the normative architecture rules
  WORKFLOW.md               # one-page index of this loop, for the repo
```

`architecture.md` holds the rules; `system/` only describes and links to them.
Skills resolve literal paths from `AGENTS.md`, so a different layout still works
for them. The `docs-check` sensor is the exception: it expects `docs/specs/` and
`docs/prompts/`, and discovers prompts recursively, so a subfolder per prompt
kind is allowed but not required.

</details>

This repo's own `docs/` is not that tree: it records changes to these skills and
the harness, not a product. See [`docs/README.md`](docs/README.md).

## Compatibility

| Agent | Skills | Commands | Subagent |
| --- | --- | --- | --- |
| OpenCode | `~/.config/opencode/skills/` | `~/.config/opencode/commands/` | `~/.config/opencode/agents/` |
| Claude Code | `~/.claude/skills/` | `~/.claude/commands/` | `~/.claude/agents/` |
| Codex | `~/.codex/skills/` | call by name | — |
| GitHub Copilot CLI | `~/.agents/skills/` (native, no install) | call by name | custom agents, selected manually |

Copilot CLI discovers `~/.agents/skills` on its own — verified with
`copilot skill list`. Prompt files (`.github/prompts/`) and custom agents are
IDE-facing and not shipped here, and a skill cannot delegate to them; the skills
need no adapter.

Commands are optional: the skills work when named in a request. To install the
stubs and the read-only `spec-reviewer` subagent (with `$SRC` from the
Quickstart):

```sh
# OpenCode (`commands/` and `agents/` at the repo root)
cp "$SRC"/commands/*.md ~/.config/opencode/commands/
cp "$SRC"/agents/*.md   ~/.config/opencode/agents/

# Claude Code (`claude/` is the same set, Claude frontmatter)
cp "$SRC"/claude/commands/*.md ~/.claude/commands/
cp "$SRC"/claude/agents/*.md   ~/.claude/agents/
```

`claude/commands/` is the same set without the OpenCode-only frontmatter
(`agent:`, `subagent:`), and `claude/agents/spec-reviewer.md` uses Claude Code's
`tools:` field instead. Codex ships no command files: name the skill in the
request.

You can also ask in domain terms — "turn this into a spec" — and let the agent
match a skill's description. That works, but it is the least deterministic way
to invoke one.

## Troubleshooting

- **The agent ignores a skill.** It matches on `description`, which is loaded on
  every step — keep it under 500 characters and trigger-shaped. Check with
  `node scripts/validate-skills.mjs --root skills`.
- **`docs-check` cannot see my prompts.** The sensor expects `docs/specs/` and
  `docs/prompts/` (recursive). Skills are flexible about layout; the sensor is
  not.
- **Evals will not run.** They need the `opencode` binary and a model provider
  key. `eval.mjs list` and `eval.mjs check` work without either.
- **I edited a skill and nothing changed.** A symlinked install only needs
  `git pull`; a copied install has to be re-copied.

## Validate

The repo ships the same checks its CI runs:

```sh
node scripts/validate-skills.mjs --root skills
node scripts/eval.mjs check --root skills
node --test scripts/lib/evals/*.test.mjs
node scripts/check-sensor-parity.mjs
```

`validate-skills.mjs` checks frontmatter, the description budget, cross-tree
drift, and broken symlinks. `eval.mjs check` parses every case, validates it and
stages its fixture without a model: a case with no prompt, an unknown assertion
kind, a duplicate number, a `git.json` that does not resolve or an `unchanged`
target the fixture cannot satisfy exits non-zero. The unit tests cover the
runner itself — parser, globs, assertions, staging, the reuse predicate — and
need neither `opencode` nor a provider. The behavioural run stays local, since it
needs both.

### Case format

```md
1. **Review against SPEC-0007.**
   - prompt: Review this branch against SPEC-0007.
   - why: the diff satisfies every AC
   - expect: Runs the documented gate and reports the command and result.
   - assert: verdict APPROVE
   - gate: off
   - needs: gates
```

`prompt` is the only text sent to the agent. `why` records the scenario for a
reader and is never sent — before this split, the parenthetical note was appended
to the prompt, which told the agent the answer. `expect` lines stay
human-checked. `status: manual` keeps a case in the file (as design intent) while
excluding it from a run. `needs: gates` lets `--level behavior` skip an expensive
case; nothing is tagged today, so behaviour equals full until a case earns the
tag. `gate: off` releases a case from the provenance gate — required by trigger
cases, which ask whether a skill was chosen at all.

A case normally ships a fixture tree under `evals/<id>/fixtures/<n>/`. When the
skill needs history (a diff to review, a branch to compare), the case ships a
`git.json` manifest instead: the tree is committed as `main`, `change.patch` is
applied on a branch, and that branch is left checked out.

### Assertions

Every filesystem kind takes a glob (`*` inside a segment, `**` across them), and
a pattern that matches nothing fails — a wildcard with no effect must not read as
a pass.

| kind | passes when |
| --- | --- |
| `file` / `dir` | at least one file / directory matches |
| `nofile` / `nodir` | nothing matches |
| `filematch` | a matching file's content matches the regex |
| `unchanged` / `changed` | every match is identical / different from staging |
| `reply` / `noreply` | the assistant's own text matches / does not match |
| `verdict` | the reply's verdict line names the expected stance |
| `ran` / `ranpass` | a shell command matching the regex executed / exited 0 |
| `tool` / `notool` | the named tool was used / was not |
| `skill` / `notskill` | the id was loaded / was not (other skills may load) |
| `noskill` | no skill was loaded at all |

Pick the kind that matches what the skill may do. `unchanged` is for a file the
skill must never touch — code under review, prose being audited. For a file it
may annotate (a backlog item, an index row), assert that the original text
survives; byte-identity fails the first time the skill adds a useful pointer.

`verdict` reads a stance, not a token: `VERDICT: APPROVE`, `Veredicto: Aprovar`
and `Parecer: aprovado` all name APPROVE, because a case gates what the agent
decided and the agent answers in whatever language the conversation was in. The
vocabulary is a closed list in `assertions.mjs` — a word it does not know still
compares literally, so extending it is a case-and-harness change, made on
evidence, never a guess.

A free-form `reply`/`noreply` regex carries only the words its author wrote. A
reply in another language that the pattern does not list is invisible to it,
which is why the approval guard in `review-code` #3 spells out the stance in
both languages it has seen and reads it as a heading or in bold, not only after
a `Verdict:` label. That is a limitation, not a pass: a green case means
the listed words were absent, and `--judge` is the only reading that gets the
meaning. Nothing appends an instruction to make the agent answer in English,
since a run made cheaper or more convenient is a different test.

### What a run proves

Each case stages its fixture and a copy of the skill under review in a scratch
dir. The copy lands in `<scratch>/.opencode/skills/<id>/`, which shadows a global
install of the same id, and the transcript records its hash — otherwise a local
run could quietly test the installed skill and a CI run could test none. A case
counts as `passed` only when the process exits 0, at least one assertion ran,
every assertion passed, and that copy was the skill that ran — through the
`skill` tool or, for a behavioural case, read directly from the scratch dir; a
case with no assertions is `unscored` and fails the run. Nothing is appended to
the prompt to make a run cheaper: a cheaper run is a different test.

The scratch dir is not an OS sandbox — the agent can still write outside it. The
protection is `unchanged` plus the fixture's own `git status`.

The eval corpus is never staged. `evals/<id>/cases.md` holds every case's prompt,
expectations and assertions, and `evals/<id>/fixtures/<n>/` the fixtures of the
other cases; an agent that reads either can satisfy a case without exercising the
skill. Forty of the first 194 transcripts did exactly that, and closing the leak
moved one trigger near-miss from 3/3 to 0/3 — rerun anything measured before.

### Does the skill add value?

`compare` answers that in one screen, and the `none` arm is the control:

```sh
# one draw first: does the harness work on this case?
node scripts/eval.mjs run review-code 7
# none vs candidate, three draws per arm (screening)
node scripts/eval.mjs compare review-code 7
# plus the skill as it was at `main`
node scripts/eval.mjs compare review-code 7 --against main
# the control arm on its own
node scripts/eval.mjs run review-code 7 --arm without
# a second opinion over the expect: lines
node scripts/eval.mjs run review-code 7 --judge
# every trigger case, three times each
node scripts/eval.mjs run --tag trigger --repeat 3
```

The scorecard prints the numerator and denominator per arm and labels 1–3 draws
**screening** and 5+ **evidence**; `compare` prints `reused <dir>` or `ran <dir>`
so a reused arm is never mistaken for a fresh one, and `--refresh` forces a
rerun.

`--judge` records whether it graded its own homework: a judge that is also the
model under test is reported as `selfJudged`, and it may only cite text the run
actually produced — a quote it cannot find counts as `unverifiable`, never as
`met`.

`--arm without` stages the same fixture with the skill tool denied and no copy in
`.opencode/skills/`, and records `arm: without-skill`; the gate then requires
that no skill loaded. It measures whether the skill is *used and needed*, not
whether its text is unreachable — an agent can still read an installed copy from
disk, so treat a strong control-arm result as "this task may not need a skill",
not as proof that it ignored one.

`--judge [model]` scores every `expect:` line against the agent's reply and its
command log, with the system prompt in `scripts/lib/evals/judge.mjs`. It is
opt-in because it costs a model call per case, it never sees the `why:` line,
and its verdict can fail a case that passed deterministically but never rescue
one that failed. The threshold is `--judge-threshold` (default 0.8); an
expectation the judge cannot decide is `unverifiable`, and an unverifiable
expectation fails the case — a check that could not be performed is not evidence
that it passed. Treat the first runs as calibration: a case where both arms fail the same
expectation is usually a badly written expectation, not a regression. The first
review-code run did exactly that — both arms omitted the case's `Not verified`
line, which the deterministic assertions could not see.

 
### Selecting cases

`--tag <a,b>` keeps the cases carrying every listed tag; `--tag trigger` is the
routing set, and a filtered run is never compared against the implicit baseline
(a subset would report every unselected case as missing).

### Repetitions

One verdict from a non-deterministic agent is one draw. `--repeat <n>` runs each
selected case n times and writes `.r1.md`, `.r2.md`, … plus one JSON with the
full repetition list; the case passes only when every repetition does. Flakes are
therefore visible as a pass rate (`[4/5]` in the console, `passRate` and
`repetitions` in the artifact) instead of being averaged into a green run.
`--min-pass <ratio>` lowers that bar in writing when a known-flaky case needs to
land; it is never the default. Staging is deterministic, so `--level smoke`
ignores `--repeat`.

`--stop <passes>/<fails>` bounds a repeated cell. It defaults to `5/3` when
`--repeat` is above 5 and is off at or below it: stop after five clean passes
with zero failures, or after three failures. The rule is evaluated **between
waves**, so `--concurrency 4` can overshoot the pass target by up to one wave —
a clean 12-draw cell stops at 8, not 5. `reps` and `passed` name the draws that
actually ran; publish "8/8, stopped early", never "12/12" for a cell that
stopped. `--stop 12/0` (or any pass target at or above `n`) runs the full count:
the zero failure ceiling disables the failure arm.

`--stall-seconds <n>` (default 120) kills a draw whose event stream produced no
new chunk for that long and records `exit: "stalled"`; the hard `--timeout`
remains the ceiling and records `timeout`. Neither is behaviour: both become
`unscored` with `reason: "infrastructure: <kind>"`, get at most one automatic
retry, and are counted under `infrastructure` instead of as passes or
behavioural failures. A retry re-stages the fixture and the skill in a fresh
scratch, so it cannot inherit a dead draw's writes, and `execution.durationMs`
is the final attempt only (`attempts`/`retries` record the rest).
`check-eval-run` reports the draw as `infrastructure` (incomplete evidence) and
the run is not clean; the case verdict comes from the clean draws only, and a
case with no clean draw is `unscored`.

### Triggers

A trigger case pairs a prompt that should reach a skill with a near-miss that
should not, and asserts routing instead of artefacts:

```md
6. **Near-miss: a failure being debugged, not a change being reviewed.**
   - prompt: Why did my build fail on Node 20?
   - gate: off
   - assert: notskill review-code
```

`skill <id>` is routing evidence only; provenance (is it the checkout's copy?)
stays in the case gate, so a trigger case can assert that a *different* skill
was chosen. Near-misses assert the outcome, not the tool call, whenever
consulting a skill is the correct guardrail: `record-decision` answering
"Postgres or SQLite?" may load the skill to find its own rule, and the case
fails only if it files an ADR nobody decided.

Where no other skill owns the prompt, route on the outcome rather than the load:
`find-blind-spots` #4, `tighten-harness` #5 and `audit-docs` #3 may each load the
skill to check whether it applies, then decline the job. The load is recorded in
`skillGate.loaded` and never asserted; the cases pass or fail on whether the plan,
the lint threshold and the doc set were left alone. Measured 3/3 each, with the
skill loaded in 3/3, 0/3 and 3/3 runs respectively.

### Replay

```sh
node scripts/eval.mjs inspect <run-dir> --replay
```

Re-judges recorded transcripts without calling a model. `reply`, `noreply`,
`verdict`, `tool`, `ran`, `ranpass`, `skill` and `notskill` replay exactly;
`file`/`unchanged` need the scratch tree and are skipped. Use it to see what an
assertion change would do to the runs you already have, before paying for new
ones. A verdict that came from `--judge`, or a case whose assertions changed
after the run, will read as a difference — look, don't assume.

### Matrix runs

Repetition, a model × arm matrix and cost reporting are commodity work. The
published matrix — four cases, two models, both arms, five repetitions each —
is in [`docs/evals/review-code-matrix.md`](docs/evals/review-code-matrix.md),
including which assertion failed in every cell without the skill. Its
Promptfoo-based exporter was retired in SPEC-0058; `eval.mjs compare --repeat`
covers the same ground, and `evals/<id>/cases.md` remains the source.

### Artifacts and regressions

Every invocation writes its own directory,
`~/.local/share/opencode/evals/runs/<timestamp>--<label>[--<model>][--without-skill]/`:

- `manifest.json` — repo sha, agent, model, arm, level, start and finish, the
  scheduling parameters (`concurrency`, `repeat`, `stop`, `stallMs`), the skill
  hash pinned for each case, and the run's counts.
- `cases/<skill>--<n>/result.json` — status, per-assertion results, token and
  cost totals, duration, tool-call count, `infrastructure` and
  `execution.attempts`/`execution.retries`, `stoppedEarly` and the observed
  `sequence` for a repeated case, and the
  provenance triple `fixtureHash`, `promptHash` and `detectorVersion`.
- `cases/<skill>--<n>/transcript.md` (or `transcript.r<i>.md` per repetition).

No two runs share a directory, so a staging failure cannot be read as the
previous run's green, and a filtered run cannot leave stale cases beside fresh
ones. `last-run.json` holds the most recent summary. Regression is `compare`'s
job: the `none` arm is the control, the `candidate` arm the working tree, and
`--against <ref>` adds the skill at that commit, so "did this change anything"
is one command with the reuse decision printed next to each number.
`compare <run-dir-a> <run-dir-b>` diffs two stored runs cell by cell and exits 1
on a regression, for when the question is "did this wave break anything".

## Optional companion skills

Some instructions (notably the `bootstrap-project-harness` workflow template)
mention skills that are **not** part of this repo. They are third-party projects
with their own licenses; install them from the upstream source. The skills this
catalog measured are pinned in
[`companion-skills.json`](companion-skills.json) — a closed list with scope,
detection signals, license and evidence; `/bootstrap` reads it and only suggests
a companion when the repo carries the matching signals. Unmeasured upstream
skills are listed below, not in the manifest.

| Skill | Upstream |
| --- | --- |
| `graphify` | <https://github.com/Graphify-Labs/graphify> |
| `impeccable` | <https://github.com/pbakaus/impeccable> |
| `agent-browser` | <https://github.com/vercel-labs/agent-browser> |
| `orchestration` | <https://github.com/stablyai/orca> |
| `find-skills` | <https://github.com/vercel-labs/skills> |
| `datacontract-skills` | <https://github.com/datacontract/datacontract-skills> — `breaking-change-check`, `create-data-contract` and `datacontract-cli`, pinned at `dc06664` and measured in 0.9.0; see [`docs/integrations/datacontract.md`](docs/integrations/datacontract.md) |

No third-party skill content is redistributed here.

## License

MIT — see [LICENSE](LICENSE).
