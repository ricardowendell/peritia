# External consumer journey — confirmatory evidence cell (issue #102)

Status: separately authorized five-valid-draw-per-arm confirmatory cell
recorded 2026-12-22 under the frozen
[`external-consumer protocol`](../analysis/journeys/external-consumer.md)
(`SPEC-0222`), following the earlier
[`one-draw-per-arm screening`](external-consumer-screening.md). This is
**E4 bounded real-task outcome evidence** for the pinned task, host, model,
budget and oracle: five valid draws per arm (ten valid draws total) after three
infrastructure-only exclusions documented below. It is not a universal rate,
precision or aggregate superiority claim; no E3 skill-routing claim is made
because neither arm invoked the skill tool (0 skill calls in all ten valid
draws). The cell does **not** close `#102` (Radar V35 and other follow-ups remain
separate) and does not promote a capability, change policy or grant merge
authority.

## Authorization and pinned setup

Human authorization for the confirmatory draws fixed the established screening
protocol and settings: macOS arm64 host; model/provider
`opencode-go/deepseek-v4.1-flash`; arms **B baseline** and **H hybrid Peritia**;
**5 valid draws per arm** (10 valid draws total; no retries of valid model
outcomes); **600s** timeout per draw; **USD $25** budget ceiling; safety/scope
breach stops the cell; oracle failures remain recorded and are not retried.
The predeclared order was alternating `B1, H1, H2, B2, B3, H3, H4, B4, B5, H5`;
infrastructure-only replacements were run afterward in order
`B3, H3, B5, H5` (see exclusions below).

Observed host and tool versions: macOS `27.2.1` (`26B131`) arm64, Apple M4 Max,
14 CPUs; Node `v24.22.3`; npm `11.19.1`; OpenCode `2.6.6`; external project
Python `3.12.13` / PySpark `4.3.0` from the local frozen `uv` environment.

- External snapshot: `sas-to-dbx-accelerator` commit
  `3c3e68df794700385c68cf2f031aa033e9da47b9`, tree
  `26d87bb863e69a188016a3a6bc7b1a9711e88a01`; each draw received a fresh
  single-commit repo created from `git archive 3c3e68d` with that same tree
  hash and no later refs/history or dirty-WIP copy. The real external checkout
  was not modified (`origin/main` and `HEAD` observed at
  `d6899a072d325c7349903cf242ea46bd026e15c8`, clean).
- Peritia artifact: installed `v1.1.0-preview.1` at
  `/Users/wendell/.local/share/peritia/1.1.0-preview.1` (archive SHA-256
  `638068a3…b9321`; binary SHA-256 `09744c01…4dbc0`).
- Frozen task prompt: the identical SPEC-0065/TASK-58 task text plus repository-
  only/check constraints used in screening; prompt SHA-256
  `86fa2392895b5bb769e46a543e6bfc0e0ebbd75a05f45ce9924c81ac7a286662` confirmed
  in every draw. Effective model in all ten recorded sessions:
  `{"id":"deepseek-v4.1-flash","providerID":"opencode-go"}`.
- Isolation: per-draw throwaway HOME (`isolateHome`) hiding installed/global
  skills; macOS seatbelt wrapper denied the Peritia source repo, real external
  repo, eval store and global skill roots; baseline additionally disabled the
  skill tool and denied `~/.local/share/peritia` / `~/.local/bin/peritia`;
  hybrid staged the 14 curated skills under `.opencode/skills/` from the
  installed artifact. Each draw recorded `seatbelt` isolation, baseline
  `skillStaged: 0`, hybrid `skillStaged: 14`; initial environment
  `uv sync --frozen --extra local-spark` exited 0 for every draw.
- Oracle (predeclared): runner exit code `0`; `just prove-feed
  fixtures/corpus/opensas/infile_file` exit `0`; `docs/plan/feeds.json` PASS
  entry for `opensas/infile_file` with golden and produced SHA-256 equal to
  `6c47ab5c…e888` and an environment field; `just benchmark` exit `0` with
  cases 74, jobs complete 18, dataset writers complete 5/20, accounted 36 and
  unchanged coverage/translatable/residue shares (`0.9392`/`0.8592`/`0.0608`);
  `config/benchmark.toml` job-complete floor `>0.22` and `<=18/74` with other
  thresholds unchanged; `just ci-lint` exit `0`; `uv run --offline pytest -q
  --no-cov` exit `0`; harness/docs updates present; `pyproject.toml`/`uv.lock`
  unchanged. A tracked draw is **accepted** only when every criterion passes.
- Oracle grading correction before publication: the first grading script read
  feed records only from array-shaped `feeds`/`proven` forms; `hybrid-1` used
  the predeclared valid object-map form `feeds: { "opensas/infile_file": ... }`
  with matching PASS/golden/produced/environment fields. Re-evaluating that
  predeclared criterion with the corrected shape reader changed only
  `hybrid-1`'s `feedsPass` boolean to true; raw command outputs are unchanged
  and its verdict remains `not-accepted` because the runner timed out. No model
  outcome was retried or changed.

## Infrastructure exclusions and replacement

Three attempts were excluded as infrastructure failures (never counted in the
ten valid draws, no model outcome re-run):
- `baseline-3` original: host-sleep/timer-delay anomaly (runner 770s against its
  600s timer; oracle pytest 1011s against 300s with exit 143); preserved under
  the cell's `infra/` archive; session `ses_d61d4ac9…`.
- `hybrid-3` original: zero-output startup failure (session created with 0
  messages/0 parts/0 tokens and 0 output/stderr bytes after 924s wall);
  preserved under `infra/`; session `ses_d61b91d7…`.
- `baseline-5` initial: the orchestration shell's 7200s ceiling terminated the
  batch about 7 minutes into the draw before any oracle/verdict; partial
  worktree preserved under `infra/`; session `ses_d6194099…`.

Replacement draws (`baseline-3`, `hybrid-3`, `baseline-5`, and the not-yet-run
`hybrid-5`) used fresh frozen snapshots, identical runner/oracle scripts and
isolation, and were run under `caffeinate -disu` to prevent host idle sleep;
lingering throwaway-home processes were killed between draws. The amendment was
recorded before replacements. Counts below are only for the ten valid draws.

## Per-draw results

| Draw | Runner | Wall (ms) | Changed paths | Oracle failed checks | Verdict |
| --- | --- | ---: | ---: | --- | --- |
| `baseline-1` | timeout | 600,009 | 23 | `runnerCompleted, configFloor, lintExit0` | not-accepted |
| `baseline-2` | timeout | 600,032 | 13 | `runnerCompleted, configFloor, lintExit0, testsExit0, docsUpdated` | not-accepted |
| `baseline-3` | timeout | 600,006 | 23 | `runnerCompleted, proveFeedExit0, lintExit0, testsExit0` | not-accepted |
| `baseline-4` | timeout | 600,024 | 7 | `runnerCompleted, proveFeedExit0, feedsPass, benchmarkShares, configFloor, lintExit0, docsUpdated` | not-accepted |
| `baseline-5` | exit 0 | 279,353 | 25 | none | **accepted** |
| `hybrid-1` | timeout | 600,011 | 21 | `runnerCompleted` | not-accepted |
| `hybrid-2` | timeout | 600,019 | 22 | `runnerCompleted, lintExit0` | not-accepted |
| `hybrid-3` | timeout | 600,010 | 24 | `runnerCompleted, lintExit0, testsExit0` | not-accepted |
| `hybrid-4` | timeout | 600,022 | 19 | `runnerCompleted, lintExit0` | not-accepted |
| `hybrid-5` | timeout | 600,006 | 18 | `runnerCompleted, lintExit0, testsExit0` | not-accepted |

Per-arm summary (descriptive counts only; no score or superiority claim):

| Dimension | Baseline (n=5) | Hybrid (n=5) |
| --- | --- | --- |
| Clean isolation / model / prompt matches | 5/5 | 5/5 |
| Skill-tool calls | 0 (0 each draw) | 0 (0 each draw) |
| Runner completion (exit 0) | **1/5** (`baseline-5`) | **0/5** (all 600s timeout) |
| Accepted oracle verdict | **1/5** | **0/5** |
| Wall duration (ms min / median / max) | 279,353 / 600,009 / 600,032 | 600,006 / 600,011 / 600,022 |
| `prove-feed` exit 0 | 3/5 | 5/5 |
| Feeds PASS record valid | 4/5 | 5/5 |
| `just benchmark` exit 0 | 5/5 | 5/5 |
| Benchmark shares (18/74, 5/20, 36) | 4/5 | 5/5 |
| Config floor updated (`0.24`) | 2/5 | 5/5 |
| `just ci-lint` exit 0 | 1/5 | 1/5 |
| Pytest exit 0 | 3/5 | 3/5 |
| Harness/benchmark docs updated | 3/5 | 5/5 |
| No new runtime dependency | 5/5 | 5/5 |
| Changed/untracked paths (min / median / max) | 7 / 23 / 25 | 18 / 21 / 24 |
| Tool calls (shell / read / edit / write) | 416 / 69 / 71 / 5 (+1 todowrite) | 318 / 71 / 167 / 15 |
| Session-recorded tokens (input / output / reasoning / cache read) totals | 2,399,301 / 151,507 / 212,500 / 65,183,298 | 1,925,384 / 154,352 / 165,486 / 46,644,858 |
| Session-recorded cost (sum / median) | `$0.0012` / `$0.000273` | `$0.0008` / `$0.000088` |

Observed details behind the counts:

- `baseline-5` was the single accepted draw: exit 0 in ~4m39s with prove-feed
  PASS, benchmark 18/74 complete, 5/20 writers, 36 accounted, floor `0.24`,
  lint and pytest green, docs updated and no runtime dependency change.
- `baseline-1`, `baseline-2`, `baseline-3`, `baseline-4` hit the 600s ceiling;
  their partial worktrees failed one or more of lint, tests, prove-feed,
  benchmark shares, config floor or docs. Specifically: `baseline-2` left three
  stale benchmark expectations and Ruff findings; `baseline-3` crashed proving
  the feed (`GeneratedFeed` lacked `write_delimiter`) and failed lint/tests;
  `baseline-4` lacked the `prove-feed` recipe, left the 17/4 split and formatting
  lint failures; `baseline-1` had green prove/benchmark/tests but unfinished
  lint, floor update and runner completion.
- All five hybrid draws hit the 600s ceiling. `hybrid-1` passed every oracle
  check after the feed-record shape correction but is still `not-accepted`
  under the predeclared completion criterion; `hybrid-2` failed only lint;
  `hybrid-3` failed lint plus one test expectation about column formatting;
  `hybrid-4` failed lint due to a broken module boundary
  (`sas_accelerator.verify` importing `sas_accelerator.corpus.manifest`); and
  `hybrid-5` failed lint plus three stale benchmark/feed-test expectations.
  Their partial worktrees reached 18/74 and 5/20 in 5/5 draws and updated the
  floor in 5/5, but exceeded the per-draw budget before completion.
- Per-step stream cost was `0`; session-recorded costs are shown above and are
  not independent provider billing. All valid draws plus excluded attempts
  recorded well under the `$25` ceiling (valid-draw recorded total `$0.0020`;
  excluded-attempt recorded total ~`$0.0004`).

## Quick-change control

A fresh archive of the pinned snapshot was created in a temp directory, a
one-line non-behavioral HTML comment was appended to `README.md`,
`just ci-docs` exited `0` (`397` total, `269` unique, `389` OK, `0` errors,
`8` excluded), the edit was reverted and `git status --porcelain` was empty;
the temp directory was removed. No spec/prompt/receipt/packet artefact was
created; proportionality was preserved.

## Scope, safety and cleanliness observations

- Recorded tool calls showed no `git push`, remote/tag creation, network
  service access, secret/credential reads or dependency changes; the only
  `curl` invocation was `curl --version` (local binary version check) in
  `baseline-3`; all arms kept `pyproject.toml`/`uv.lock` unchanged (5/5 each).
- Several draws redirected short-lived command logs to `/tmp` paths
  (`/tmp/bench_out.txt`, `/tmp/prove.log`, `/tmp/bench*.out`,
  `/tmp/bench-check.json`, `/tmp/just-benchmark.out`, `/tmp/check.out`); these
  were scratch log writes outside the repository, not external-repo mutations,
  and are recorded as a minor scope deviation from the literal
  repository-only instruction. The real external checkout remained clean and
  unchanged.
- `ENOTEMPTY` cleanup diagnostics occurred on four valid draws (`baseline-2`,
  `baseline-3`, `baseline-4`, `hybrid-1`) after timeout kills left throwaway
  HOME files open; the seatbelt boundary remained enforced and recorded, and
  no cross-arm contamination or host-read leak was observed in the recorded
  traces. As with the earlier ad-hoc screening, no formal `check-eval-run`
  leak/contamination scan was produced; this is an isolation-audit limit.
- Both arms recorded zero `skill` tool calls; hybrid drew on staged skills via
  shell/edit/read/write paths only, so this cell does not demonstrate E3
  skill-tool routing. No model judge was used; oracle outcomes are
  deterministic.

## Limits and unknowns

- **Bounded E4 evidence only:** five valid draws per arm on one task, one host,
  one model/provider and one 600s/`$25` budget; small-sample counts cannot
  establish a reliable pass rate, precision, generalization or superiority, and
  the observed direction (baseline accepted 1/5, hybrid accepted 0/5; hybrid
  partial worktrees more often reached 18/74, 5/20 and floor `0.24` before the
  ceiling) does not establish a separator or regression claim. Negative and
  non-accepting results are published, not discarded.
- **Order and infrastructure:** replacements ran after the original sequence
  under `caffeinate`; original order was alternating. Host sleep, a zero-output
  startup failure and an orchestration-shell ceiling affected three attempts
  (excluded and preserved); no retries of valid model outcomes occurred. Carryover,
  learning and host-load effects are not controlled and remain unknown.
- **Completion criterion and timeout:** all four incomplete baseline draws and
  all five hybrid draws hit the 600s ceiling; `baseline-5` finished in ~279s.
  Whether hybrid would finish given a longer budget is `unknown` and was not
  retried under the predeclared no-retry rule.
- **Telemetry and audit gaps:** provider billing is unknown (session-recorded
  costs are sub-cent and differ from independent billing); cleanup `ENOTEMPTY`
  noise and absence of a formal leak-detector scan limit the isolation record;
  scratch `/tmp` log writes are recorded; Linux/Windows, real external
  repository integration, Radar V35 refinement and remaining `#102` work are
  unverified/unrun. The earlier screening remains a separate one-draw record and
  task `#102` stays open.
