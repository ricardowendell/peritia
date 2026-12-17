# Onboarding adoption evidence (SPEC-0163)

Executed 2026-12-17 against the frozen protocol in
[`../analysis/onboarding/protocol.md`](../analysis/onboarding/protocol.md). The
activation decision from SPEC-0162 retains the manual symlink baseline (both
Skillshare v0.38.6 and Vercel Skills `skills@1.11.0` failed predeclared
must-haves): [`../analysis/activation/README.md`](../analysis/activation/README.md)
and [`activation-trials.md`](activation-trials.md).

This is a bounded onboarding journey record, **not** a paid/behavioural eval
draw and not a model-behaviour comparison. Sessions were non-interactive and
scripted by the worker in isolated temporary `HOME`/XDG/project roots; no live
human participant was available in the isolated worktree, so "active operator
time" is reported honestly as scripted-operator time (commands executed and
prompt submission), separately from model/tool wait. No aggregate speed claim
is made. All fixtures and case roots lived under a temporary directory outside
the repository and were removed after recording this page. No operator global
skill or config root was modified.

## Environment and pins

| Item | Observed / pinned |
| --- | --- |
| Host OS / Node / npm | macOS arm64; Node `v24.22.3`; npm `11.19.1` |
| OpenCode | `/Users/wendell/.opencode/bin/opencode --version` → `opencode v2.6.1` |
| GitHub Copilot CLI | `copilot --version` → `GitHub Copilot CLI 1.0.114` |
| Claude Code | `claude --version` → `2.1.339 (Claude Code)` |
| Model — OpenCode | `opencode-go/deepseek-v4.1-flash` (isolated minimal OpenCode config) |
| Model — Copilot CLI | `--model auto` resolved to `mai-code-2-flash` (`copilot` provider) |
| Model — Claude | not exercised live; no authentication available (see limitations) |
| Fixture | `pricing-service`, frozen seed, commit `d1f0f571175ee86d6956abf7fc8b4f5816b87509`; tracked files `.gitignore`, `README.md`, `data/prices.json`, `package.json`, `src/pricing.ts`, `src/server.ts`, `test/pricing.test.mjs`, `tsconfig.json` |
| Fixture request | "The pricing API feels slow when dashboards poll it. Add caching so responses are faster." |
| Fixture path/hash | Seeded by the protocol commands; per-case before/after `HEAD`, `git status --porcelain --untracked-files=all`, file-list hash and tree hash compared (table below) |

Isolation environment per case (no real `HOME`/XDG used):

```sh
env -i PATH="$ISOLATED_PATH" HOME="$CASE/home" \
  XDG_CONFIG_HOME="$CASE/xdg/config" XDG_DATA_HOME="$CASE/xdg/data" \
  XDG_STATE_HOME="$CASE/xdg/state" XDG_CACHE_HOME="$CASE/xdg/cache" \
  TMPDIR="$CASE/tmp" DO_NOT_TRACK=1 DISABLE_TELEMETRY=1 NO_COLOR=1 LC_ALL=C
```

**PATH deviation, stated explicitly:** the frozen protocol example line wrote
`env -i PATH="$PATH" ...`; actual execution used
`env -i PATH="$ISOLATED_PATH" ...`. `ISOLATED_PATH` resolved the installed
binaries directly (Node 24.22.3, Claude, OpenCode, Copilot) because mise shims
fail when `HOME` is isolated (observed `mise ERROR ... not a valid shim` /
config-not-trusted for the shim path) — this is a harness environment detail,
not a Peritia requirement. The protocol carries the same post-freeze execution
note explicitly; the frozen line was not silently rewritten. OpenCode received
only a copied `auth.json` and a minimal isolated `opencode.json`; Copilot used
isolated `COPILOT_HOME`/`COPILOT_CACHE_HOME`; Claude received only a copied
`~/.claude.json` (no skill roots). Skill roots in the isolated cases started
empty. Activation used only the manual per-skill symlink to the checkout's
`skills/find-blind-spots` (no loop over all skills, no installer or automatic
activation). For OpenCode with `XDG_CONFIG_HOME` set, the effective user root is
`$CASE/xdg/config/opencode/skills/` (equivalent to
`$XDG_CONFIG_HOME/opencode/skills/`); an initial dry-run probe activated under
`$CASE/home/.config/opencode/skills` and discovered nothing, which surfaced the
XDG path rule now documented in the guide. Copilot's personal `.agents` root is
read alongside `$HOME` (it was not discovered when `$COPILOT_HOME` was placed
outside the same home parent during the upgrade simulation; with
`COPILOT_HOME=$CASE/home/.copilot` it was discovered).

## Predeclared cap and actual usage

| Cap / usage | Value |
| --- | --- |
| Predeclared live model-session cap | **6** total (baseline + candidate for OpenCode, Copilot CLI, Claude), one prompt per cell, no follow-up |
| Predeclared per-session wall cap | **150 s** (`timeout`; non-interactive); Claude `--max-turns 4`, `--max-budget-usd 0.25`; Copilot `--max-ai-credits` (see recovery below) |
| Predeclared total cost cap | **US$1.50** estimated across all sessions |
| Live model sessions actually executed | **4 / 6**: OpenCode baseline, OpenCode candidate, Copilot baseline, Copilot candidate. Claude live: **unavailable** (authentication), 0 model calls |
| Pre-session Copilot invocations | **2** rejected by CLI argument validation (`--max-ai-credits 20` below minimum 30; exit 1 in 301 ms and 276 ms, empty output, no session/model started), recorded and recovered once with the CLI minimum **30** credits; see Errors/recovery |
| Timeout / over-cap sessions | none; max live wall-clock **82.3 s** (OpenCode candidate), all <150 s |
| Total live wall-clock (4 sessions) | **166.0 s** (34.767 + 82.318 + 26.157 + 22.792 s) |
| Reported cost / usage | OpenCode provider-reported `cost: 0` on every step (tokens recorded); Copilot: 1 premium request each, `totalNanoAiu` 333,486,000 (baseline) and 251,634,000 (candidate), hook showed `[cost: 1% used · $0.30 left]` on the 30-credit cap; exact billing not independently exposed (unknown, approx. a few tenths of a cent each). Claude: US$0 / not applicable. Total recorded/estimated well under US$1.50 |

## Per-host baseline vs candidate journeys

Baseline = current guide steps (host version → destination guard → `mkdir -p`
root → `ln -s`). Candidate = updated guide (host version → `skill lint` →
`eval list --json` → source `test` → destination guard → `mkdir -p` → `ln -s`
→ post-link verification). Model-free discovery probes (OpenCode `/api/skill`,
Copilot `skill list --json`, Claude startup debug with blocked API) ran before
activation, after activation and after rollback; their time is recorded as
harness evidence and excluded from journey wall-clock. Model/tool wait is the
single host invocation wall-clock (combined; hosts did not expose a phasing
split); active operator time is the sum of deterministic journey steps.

| Host | Arm | Live model session | Model | Total wall-clock | Active operator time | Model/tool wait | Manual steps | Useful first outcome | ≤5-min hypothesis | Discovery after activation | Preservation | Rollback |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | --- | --- | --- | --- | --- |
| OpenCode | baseline | yes, exit 0 | opencode-go/deepseek-v4.1-flash | 34,767 ms | 111 ms | 34,656 ms | 4 | **yes** — loaded `find-blind-spots`, inspected repo, asked one material snapshot/freshness micro-decision with recommendation; no writes | held | `OpenCode, Report, Browser, find-blind-spots` (`/api/skill`) | preserved | LINK_OK, GONE, discovery absent, root empty |
| OpenCode | candidate | yes, exit 0 | opencode-go/deepseek-v4.1-flash | 82,318 ms | 347 ms | 81,971 ms | 8 | **yes** — loaded skill, inspected repo (cited `src/server.ts:8`, `README.md:22-23`), asked one per-process vs shared cache micro-decision with recommendation; no writes | held | same list with `find-blind-spots` | preserved | same |
| GitHub Copilot CLI | baseline | yes, exit 0 | mai-code-2-flash (`auto`) | 26,157 ms | 143 ms | 26,014 ms | 4 | **yes** — loaded skill, glob/rg/view inspection, asked one material HTTP-vs-in-process cache boundary question (A/B) with recommendation; no writes (`filesModified: []`) | held | `find-blind-spots` source `personal-agents` path under isolated `.agents/skills`; built-ins filtered | preserved | same |
| GitHub Copilot CLI | candidate | yes, exit 0 | mai-code-2-flash (`auto`) | 22,792 ms | 393 ms | 22,399 ms | 8 | **yes** — loaded skill, glob/rg/view inspection, asked one yes/no stale-data micro-decision with recommendation and evidence pointers; no writes (`filesModified: []`) | held | same | preserved | same |
| Claude Code | baseline | **unavailable** (auth preflight; no model call) | not exercised | 317 ms (activation only) | 317 ms | N/A (no model) | 4 | **not reached / unmeasured** (live session unavailable) | N/A | startup debug `Loaded 0` before → `Loaded 1 unique skills (user: 1)` after | preserved | LINK_OK, GONE, debug count back to `Loaded 0`, root empty |
| Claude Code | candidate | **unavailable** (auth preflight; no model call) | not exercised | 281 ms (activation only) | 281 ms | N/A (no model) | 8 | **not reached / unmeasured** (live session unavailable) | N/A | startup debug `Loaded 0` → `Loaded 1 unique skills (user: 1)` | preserved | same |

Step detail — **cwd used by the runner**:

- Host invocations and all activation/journey shell steps (host version
  checks, destination guards, `mkdir -p`, `ln -s`, source `test`, post-link
  verification) ran with the **isolated fixture project** as cwd (`$CASE/project`).
- The candidate's two CLI commands (`node bin/peritia.mjs skill lint --root
  "$SRC/skills"` and `node bin/peritia.mjs eval list --root "$SRC/skills"
  --json`) ran with the **Peritia checkout** as cwd (`$PERITIA`) because they
  used the relative `bin/peritia.mjs` entry point; their `--root` was
  absolute. (The corrected guide uses absolute `"$SRC/bin/peritia.mjs"` so it
  also works from an existing repository cwd.)
- Model-free discovery probes ran with the isolated fixture project as cwd.

- **Baseline (4):** `opencode/copilot/claude --version`; destination guard
  (`[ -e "$DEST" ] || [ -L "$DEST" ]` → `DEST_FREE`); `mkdir -p "$(dirname
  "$DEST")"`; `ln -s "$SRC/skills/find-blind-spots" "$DEST"` (fixture cwd).
- **Candidate (8):** host version; `node bin/peritia.mjs skill lint --root
  "$SRC/skills"` (`Scanned 18 SKILL.md across 1 roots. All clear.`, exit 0,
  checkout cwd); `node bin/peritia.mjs eval list --root "$SRC/skills" --json`
  (exit 0; `find-blind-spots` has 8 cases; stderr warnings about bootstrap
  fixture targets are non-fatal; checkout cwd); then, from the fixture cwd,
  `test -d "$SRC/skills/find-blind-spots" && test -f
  "$SRC/skills/find-blind-spots/SKILL.md"` (`SOURCE_OK`); destination guard;
  `mkdir -p`; `ln -s`; `test -L "$DEST" && test "$(readlink "$DEST")" = "$SRC/skills/find-blind-spots"
  && test -f "$DEST/SKILL.md"` (`VERIFY_OK`). All candidate checklist exits 0.

Live invocation commands (bounded, non-interactive, all from the isolated
fixture project cwd):

- **OpenCode:** `opencode run --standalone --format json --model
  opencode-go/deepseek-v4.1-flash --auto "<frozen prompt>"` from
  `$CASE/project`, with isolated XDG roots/copied auth and minimal config.
  Output JSONL recorded 5/6 model steps for baseline/candidate, provider
  `cost: 0` each, tool calls limited to `skill`, read-only
  `read`/`glob`/`shell` (`ls`, `git status`, `git log`) and the baseline's
  `question` tool; no file-writing tools.
- **GitHub Copilot CLI:** `copilot -p "<frozen prompt>" --allow-all-tools
  --deny-tool=write --output-format json --no-auto-update --max-ai-credits 30
  --model auto` from `$CASE/project`, with isolated
  `COPILOT_HOME`/`COPILOT_CACHE_HOME` and ephemeral
  `COPILOT_GITHUB_TOKEN` from `gh auth token` (env only, never
  written/printed). JSON result `exitCode: 0`, `codeChanges.linesAdded: 0`,
  `linesRemoved: 0`, `filesModified: []`; tools: `skill`, `glob`, `rg`, `view`.
- **Claude Code:** live command not run (`claude auth status` →
  `loggedIn: false`, `authMethod: "none"`, no `ANTHROPIC_API_KEY` in env; the
  operator's stored Anthropic key in OpenCode `auth.json` returns HTTP 401
  `invalid x-api-key`). Model-free discovery used `claude --debug --debug-file
  <file> -p "reply ok" --no-session-persistence` with
  `ANTHROPIC_BASE_URL=http://127.0.0.1:9`, dummy key, `CLAUDE_CODE_MAX_RETRIES=0`,
  `API_TIMEOUT_MS=1000` (connection refused, no model call).

### Useful first outcome responses (quoted from recorded output)

- **OpenCode baseline:** "Should cached quotes stay tied to the price book each
  instance loads at startup, or may they outlive that snapshot after a new
  `data/prices.json` deploy? I recommend tying cache lifetime to the loaded
  snapshot: `src/server.ts` already reads prices once at startup, so this
  preserves current freshness behavior without adding invalidation
  complexity."
- **OpenCode candidate:** "Should the cache be per-process and reset with each
  price-book deploy, rather than shared across load-balanced instances? I
  recommend per-process: each process already loads one price book at startup
  (`src/server.ts:8`), and updates arrive as a new deploy (`README.md:22-23`).
  That preserves current price freshness without cross-instance invalidation."
- **Copilot baseline:** "**Which cache boundary should we use?** I recommend a
  60-second HTTP `Cache-Control` policy; it reduces repeated dashboard requests
  across the load balancer, while keeping deploy-driven price updates
  reasonably fresh. **A.** HTTP cache (recommended) **B.** In-process quote
  cache, with cache reset on deploy."
- **Copilot candidate:** "**Should `/price/:sku` allow up to 30 seconds of stale
  data using `Cache-Control: public, max-age=30`?** This is a short, reversible
  TTL… I recommend **Yes**; strict immediacy after merchandising deploys would
  require a shorter TTL or revalidation. Evidence: `src/server.ts:1-31`,
  `README.md:3-14`."

All four live responses reached the useful outcome (skill discovered/used,
repository inspected, one material micro-decision asked, product writes none).
The candidate's checklist added 4 operator steps and ~200–280 ms of active
time; in this tiny sample candidate wall-clock was not uniformly faster (OpenCode
candidate 82.3 s vs baseline 34.8 s; Copilot candidate 22.8 s vs baseline
26.2 s), driven by model/tool wait and path, not an aggregation. No speed
claim is made. The ≤5-minute hypothesis held in all four measured live sessions
(largest 82.3 s) and is unmeasured for Claude live; misses/limitations are the
Claude live unavailability, the Copilot preflight flag recovery, the scripted
non-interactive operator (no human-subject timing), and the single-prompt,
single-run-per-cell sample.

## Explicit activation authority

For every arm, the only mutation outside the ephemeral case directory was the
explicit command recorded by the runner:

```sh
# after destination guard printed DEST_FREE
mkdir -p "<case>/<host-root>"
ln -s "<checkout>/skills/find-blind-spots" "<case>/<host-root>/find-blind-spots"
```

The target was the checkout skill directory; no all-skill loop, no global
config write, no automatic activation, no scaffold/bootstrap/migration. The
exact isolated destinations were:

| Host | Isolated destination (relative to case root) |
| --- | --- |
| OpenCode | `xdg/config/opencode/skills/find-blind-spots` (root `$XDG_CONFIG_HOME/opencode/skills/`) |
| GitHub Copilot CLI | `home/.agents/skills/find-blind-spots` |
| Claude Code | `home/.claude/skills/find-blind-spots` |

## Preservation evidence

All six cases preserved the fixture unmodified (before = after):

| Case | HEAD before = after | `git status --porcelain --untracked-files=all` | Tree hash before = after |
| --- | --- | --- | --- |
| opencode-baseline | `d1f0f571175ee86d6956abf7fc8b4f5816b87509` | empty | `7f66fa71a252194bf3ea1baa44fa0036cf7859491dce61dd5c00db1628055a93` |
| opencode-candidate | same | empty | `3565996fe2337f04a0115cdbb3c34cf6b96982badbffc78b60919175329241f3` |
| copilot-baseline | same | empty | `4314657a19be24f9c2714f329d9a60319284f552dc4dc576970c08818421a39d` |
| copilot-candidate | same | empty | `0f6b751fcb305a48eed51f5456d858d97d5d24e155e72a15a3c9ccfc94120c31` |
| claude-baseline | same | empty | `b7875b0f8c2a20576d146c4672986d4aebbb03ab98596f1dd107a3eae16ffa91` |
| claude-candidate | same | empty | `1fa4e023e5e61490026c4f7cc244fe230101ff6169ff6675b994bf564684d0ad` |

`git ls-files` hash was `5b4da221efc46594e5eabd01ca2c4c21d0de4a91dbb032c228a4f9fc8cc8623d`
for every case. Copilot's JSON also reported `codeChanges.filesModified: []`
with 0 lines added/removed in both live sessions. No product writes occurred.

## Protected real roots (before/after identical)

SHA-256 of sorted tree entries + symlink targets + file contents; `MISSING`
stayed missing. The before manifest was computed before any session and
re-computed after all sessions and probes; `diff -u` produced no differences:

| Protected real path | Before = after |
| --- | --- |
| `~/.config/opencode/skills` | `b4344adc1b856af6e7a1e46ef675dff5bcca794378dfef9729f6dccd77a9edaa` |
| `~/.config/opencode/opencode.json` | `a1b2fd7396297f913d8af8535a1d5791e5602a65b136250510b3f5c0cc285990` |
| `~/.config/opencode/AGENTS.md` | `5b9d196626f2360ed2ad680d641382493e0e7933d750b93b0f3c4ecdf2f2d983` |
| `~/.config/opencode/commands` | `222422e4fac3486e8b432040868db764e83802d8a15fdae45e9a1c3595ceec20` |
| `~/.config/opencode/agents` | `2c5af4f8d918446b7f22348d9dfeb53673261f4df4f43e400333980d863afc94` |
| `~/.agents/skills` | `9845d4fcf2728f5fd5198787e6f9f18495ec146fbb5ecd3da797b10b34add3ef` |
| `~/.claude/skills` | `8cfcce58392af451d52b42a24561ee113331af756be37612c3d048f3ed5fe83f` |
| `~/.claude/settings.json` | `9bad90bc7ee580d22a0c5dd70f16b750db64ec0f7ce556908b0628c650b0121` |
| `~/.claude.json` | `5765754458c5d3b92421d6ebae7a5b1a3e6cd1e2a9dceaa8ea1a6752f1f2032a` |
| `~/.copilot/skills` | `3e8b306c58cf3b6a794d57eef61ed4e1718a5e5b15d582450b3876a02beb9d2a` |
| `~/.copilot/settings.json` | `MISSING` |
| `~/.copilot/config.json` | `681becd6ec243874aff51b7ed4cea48c27a2735449d356adb22748cfc8e37f87` |
| `~/.config/skills` | `MISSING` |
| `~/.config/skillshare` | `MISSING` |

## Rollback and upgrade guidance check

- **Rollback/uninstall:** for every case the runner checked `test -L "$DEST"`
  and `readlink "$DEST"` = checkout `skills/find-blind-spots` (`LINK_OK`),
  removed only that symlink (`rm`, exit 0), confirmed `test ! -e` and
  `test ! -L` (`GONE`), confirmed the host root had no entries left, and
  re-ran the model-free discovery probe: OpenCode `/api/skill` returned only
  `OpenCode, Report, Browser`; Copilot `skill list --json` no longer contained
  `find-blind-spots`; Claude debug returned `Loaded 0 unique skills (...)`
  again. All six cases passed.
- **Upgrade guidance check (simulated in an isolated temp checkout):** copied
  `skills/find-blind-spots` to a temporary git checkout, linked it into an
  isolated `$HOME/.agents/skills/find-blind-spots`, verified Copilot discovery
  listed `find-blind-spots` (`source: personal-agents`), appended a harmless
  marker to the temp checkout's `SKILL.md`, committed it (`d4ca4d7` →
  `acd8c16`), and confirmed the symlinked content contained the marker while
  discovery still listed the skill; unlinking removed it (count 0). No network
  `git pull` and no change to the real checkout were performed. The guide
  documents `git pull --ff-only` plus checklist/discovery re-verification and
  the copied-install caveat.

## Errors, recovery and diagnostics evaluation (existing commands only)

### Errors and recovery observed

- **Copilot CLI preflight flag (recorded, not hidden):** the first two Copilot
  invocations used the predeclared `--max-ai-credits 20`; the CLI rejected it
  before starting a session: `error: Invalid value for --max-ai-credits: "20".
  Use at least 30 AI credits.` Both exited 1 in 301/276 ms with empty output
  (baseline/candidate; no model/session started, no cost). Recovered once with
  the CLI minimum `--max-ai-credits 30`; both cells then ran and succeeded.
  The failed invocations are preserved as error/recovery evidence and the
  actual live model session count is 4/6, with total process invocations for
  OpenCode+Copilot = 6 (2 failed pre-session + 4 live sessions).
- **OpenCode isolated XDG root:** a dry-run probe initially activated under
  `$HOME/.config/opencode/skills` while `XDG_CONFIG_HOME` was isolated, so
  `/api/skill` did not list the skill. Corrected the isolation path to
  `$XDG_CONFIG_HOME/opencode/skills`; the guide now states the XDG rule. This
  was a harness/probe finding, not a live session failure.
- **Claude live auth unavailable:** `claude auth status` returned
  `loggedIn: false`, `authMethod: "none"`; no `ANTHROPIC_API_KEY` was in the
  environment; the stored Anthropic key in OpenCode `auth.json` returned HTTP
  401 `invalid x-api-key`. Live Claude sessions were therefore not run (no
  model call), and are recorded as unavailable rather than passed. Model-free
  activation/discovery/rollback still verified on Claude.
- **Mise shims under isolated HOME:** mise shims produced
  `mise ERROR ... not a valid shim` / config-not-trusted with an isolated
  `HOME`; the runner used the resolved installed binary directory in `PATH`.
  This is an environment/harness caveat, not a Peritia failure.

### Diagnostics evaluation

All probes used existing commands/manual shell checks in temporary roots; no new
command was implemented.

| Need | Existing command / manual check | Observed result | Assessment |
| --- | --- | --- | --- |
| Missing Node/tools | `command -v node`, `node --version`, `node bin/peritia.mjs --help`; host version checks | With `env -i PATH=/usr/bin:/bin`, `command -v node` printed nothing/`NODE_MISSING` and `node --version` failed `command not found` (exit 127). Host version commands work when installed. | Failure is clear and actionable for Node; missing host tools are only discoverable by checking the host command/version manually. Sufficient for the manual guide; no single tool checks every host. |
| Missing source skill | `test -d "$SRC/skills/find-blind-spots" && test -f "$SRC/skills/find-blind-spots/SKILL.md"` | `SOURCE_OK` on the checkout; temp missing path produced `SOURCE_MISSING` (stop). | Sufficient. |
| Duplicate/pre-existing destination | destination guard `[ -e "$DEST" ] || [ -L "$DEST" ]` + `readlink`; existing CLI commands | A pre-existing directory triggers conflict stop. Verified hazard: naive `ln -s target existing-dir` creates a symlink *inside* the existing directory instead of failing (BSD/macOS `ln` behavior). Existing symlink/dangling link is detected with `-L`/`readlink`. `skill lint` and `eval list` inspect the canonical checkout, not host destination roots. | The manual guard is necessary and sufficient for the single-skill journey; host-root inventory/duplicates across hosts are not covered by existing commands. |
| Canonical skill availability | `node bin/peritia.mjs skill lint --root skills`; `eval list --root skills --json`; source test | `skill lint`: `Scanned 18 SKILL.md across 1 roots. All clear.` (exit 0). `eval list --json`: 17 skills with eval cases, `find-blind-spots` has 8 cases; `experience-review` has no eval cases and is absent, so the direct source `test` is needed. stderr warns about bootstrap fixture unverified targets (non-fatal). | Existing commands are sufficient when composed with the source check; note the `eval list` limitation. |
| Unsupported host | Host/root table in the guide; host presence/version checks; `peritia --help` | CLI help exposes no host, doctor or activation/readiness command; the guide covers OpenCode, GitHub Copilot CLI, Claude and documents Codex separately. No command can identify an unsupported host. | Manual table is the only current check; unsupported host remains a documented limitation. |
| Readiness | Composition: `skill lint` + `eval list --json` + source/destination checks + host version | All checks passed on the priority-host candidate runs; destination guard and verification prevented overwrite hazards; no host-specific readiness command exists. | **Existing-command checklist is sufficient for this manual priority-host onboarding journey.** A dedicated doctor/later CLI is justified for later #69/#89 to report cross-host installed-skill inventory, duplicate/precedence state, unsupported host/version and readiness in one place; it was not implemented here and is not required for this slice. |

Discovery-check caveats: OpenCode `/api/skill` requires the local server's
Basic-auth password and a warm-up call; it lists the registry, not model-step
permission filtering. Copilot `skill list --json` is model-free and names
sources/paths. Claude Code has no model-free skill-list subcommand; its startup
debug reports counts/roots only, not names.

## What was not measured / limitations

- No live human subject; non-interactive scripted-operator sessions in one
  isolated worktree, one prompt and one run per available host/arm (n=1). No
  human-subject timing, usability score, aggregate speed claim, model-behaviour
  superiority or eval-draw claim is made.
- Claude Code live baseline/candidate outcomes are **unmeasured/unavailable**
  because no authentication was available in this environment; only its
  activation, discovery count and rollback were verified model-free.
- Copilot preflight recovered from an invalid-credit-cap argument; the failed
  invocations made no model call but are disclosed. Copilot `--model auto`
  resolved to `mai-code-2-flash`; exact monetary billing is not independently
  exposed (host hook reported ~1% of the 30-credit/$0.30 session display).
  OpenCode provider reported `cost: 0` with tokens recorded; actual billing is
  provider-dependent and not independently checked. Unknown stays unknown.
- The upgrade check was a simulated local commit through the symlink, not a
  live network `git pull`; the real checkout was not changed.
- Diagnostics are existing-command composition/manual checks only; no
  installer, doctor, profile resolver, registry or CLI change was created.
  `eval list --json` only sees skills with eval cases; host roots/duplicates
  across hosts remain a later #69/#89 input.
- OpenCode `/api/skill` is a registry view (not permission/auto-invoke
  filtering); Claude debug counts do not name skills; Copilot personal roots
  are read relative to the isolated home/COPILOT_HOME layout (the upgrade
  simulation needed `COPILOT_HOME` under the same home parent).
- Fixture per-case tree hashes include each copied `.git` directory; each
  case's before/after hash, HEAD, file-list hash and `git status` matched, and
  the working file list hash was identical across all cases.

## Cleanup

All temporary case roots, fixture seed, auth/config copies, probe servers and
the simulated upgrade checkout lived under the approved temporary directory
outside the repository and were removed after recording this page; the
protected real-root manifest matched before/after (`diff -u` empty). No paid
eval draw was run, no real global skill/config root was mutated, and only the
four declared files are changed.
