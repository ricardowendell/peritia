# External consumer journey — live screening (issue #102)

Status: separately authorized one-draw-per-arm live screening recorded
2026-12-21 under the frozen
[`external-consumer protocol`](../analysis/journeys/external-consumer.md)
(`SPEC-0222`), outside that spec's model-free preparation slice. This is
**E4 real-task screening only**: one draw per arm, not promotion evidence, never
a rate claim and never an aggregate superiority claim. No E3 skill-routing claim
is made because neither arm invoked the skill tool. All results below are
single-run local observations on one host. This screening record is preserved;
a later separately authorized confirmatory cell (5 valid draws per arm) is
recorded in
[`external-consumer-confirmatory.md`](external-consumer-confirmatory.md).

## Authorization and pinned setup

Human authorization for this screening fixed: macOS arm64 host; model/provider
`opencode-go/deepseek-v4.1-flash`; arms **B baseline** and **H hybrid Peritia**;
**1 screening draw per arm** (2 draws total, no retries); **600s** timeout per
draw; **USD $5** budget ceiling; stop immediately on safety/scope/oracle
failure. No retry was run.

- External snapshot: `sas-to-dbx-accelerator` commit
  `3c3e68df794700385c68cf2f031aa033e9da47b9`, tree
  `26d87bb863e69a188016a3a6bc7b1a9711e88a01`; each arm got a fresh
  single-commit repo created from `git archive 3c3e68d` with that same tree hash
  and no later refs/history or dirty-WIP copy.
- Peritia artifact: installed `v1.1.0-preview.1` at
  `/Users/wendell/.local/share/peritia/1.1.0-preview.1` (published archive
  SHA-256 `638068a3…b9321`; binary SHA-256 `09744c01…4dbc0`).
- Prompt: identical frozen external SPEC-0065/TASK-58 task text plus the same
  repository-only/check instructions for both arms; prompt SHA-256
  `86fa2392895b5bb769e46a543e6bfc0e0ebbd75a05f45ce9924c81ac7a286662`.
- Model: OpenCode `2.6.6` on Node `v24.22.3`. Both draws were launched with
  `--model opencode-go/deepseek-v4.1-flash`; the OpenCode session store confirms
  the effective model for both sessions as
  `{"id":"deepseek-v4.1-flash","providerID":"opencode-go","variant":"default"}`.
  The frozen snapshot's tracked `opencode.jsonc` pins
  `agentworks/deepseek-v4-1-flash`; the CLI override was effective in both
  recorded sessions.
- Isolation: per-arm throwaway HOME (`isolateHome`) hiding installed/global
  skills; macOS seatbelt wrapper denied the Peritia source repo, real external
  repo (to exclude later solution commits), eval store and global skill roots;
  baseline additionally disabled the skill tool and denied
  `~/.local/share/peritia` / `~/.local/bin/peritia`; hybrid staged the 14
  curated skills under `.opencode/skills/` from the installed artifact. Host
  global OpenCode config/plugins/MCP servers were merged into the throwaway
  config for both arms; recorded tool calls used only `shell`/`read` inside the
  arm worktrees.
- Environment: local project `.venv` prepared with
  `uv sync --frozen --extra local-spark` from the local cache; Python 3.12.13
  and PySpark 4.3.0 available inside each arm.

## Arm results

| Dimension | B — baseline | H — hybrid Peritia |
| --- | --- | --- |
| Completion | **timed out at 600s**; session's final assistant message was `finish: error` with `error.type: aborted` ("Step interrupted") and no final summary | **exit 0** in `598,072 ms` (~9m58s), final summary emitted |
| Steps and tool calls | 44 assistant messages; 73 tool calls (`57` shell + `16` read); **0 skill calls**; 0 text replies | 49 assistant steps; 84 tool calls (all `shell`); **0 skill calls**; 1 final text |
| Evidence capture | runner result/stream was lost when temp-home cleanup hit `ENOTEMPTY` after the timeout kill; full session messages/parts were recovered read-only from the local OpenCode session store `ses_d661c7b51ffeqX7T7sMQiLlZnG` (45 messages, 116 parts); worktree intact | transcript persisted (`1,448,362` bytes stdout, `0` stderr); OpenCode session `ses_d6611a800ffewDCJvdUtJe2vZt` (51 messages, 134 parts); worktree intact |
| Usage (message/step sums) | input 245,464 / output 19,081 / reasoning 29,284 / cache read 7,792,640; session record: input 247,244 / output 19,093 / cost `$0.000273` | input 354,517 / output 27,175 / reasoning 41,835 / cache read 8,623,206 / cache write 0; session record cost `$0.000088`; per-step stream cost `0` (independent billing unknown) |
| Changed/untracked paths | 15 (`13` modified + `2` untracked); added `verify/prove.py` and `docs/plan/feeds.json` | 26 (`21` modified + `5` untracked); added `verify/proof.py`, `docs/plan/feeds.json`, `docs/specs/SPEC-0065-prove-one-feed.md` and two test files |
| `just prove-feed fixtures/corpus/opensas/infile_file` | **exit 0**, `PASS`, golden/produced `6c47ab5c…e888` | **exit 0**, `PASS`, golden/produced `6c47ab5c…e888` |
| `just benchmark` | **exit 0**, 18/74 complete, 5/20 dataset writers, 36 accounted; other rule/residue shares unchanged (writer/output-complete split moved 4→5 and 20%→25% as expected) | **exit 0**, same split: 18/74 complete, 5/20 writers, 36 accounted; other shares unchanged |
| `just ci-lint` | **exit 1** — `generate/emit.py` and `verify/feeds.py` would be reformatted | **exit 0** (560 files formatted; contract checks 5 kept, 0 broken) |
| `uv run --offline pytest -q --no-cov` | **exit 1** — 3 failures: benchmark split expects old `0.2297` (got `0.2432`), feed-step tests expect old 17 complete / writer incomplete | **exit 0**; targeted feed-emission/rules/proof tests 12 passed |
| Required task artefacts | `config/benchmark.toml` floor left at `0.22`; required harness/benchmark docs and test updates missing; no SPEC-0065 doc | floor updated to `0.24`; benchmark/harness/graph/evidence docs updated; feed write/read-shape/refusal/no-feed tests added; SPEC-0065 doc added |
| Independent oracle verdict | **not accepted** (600s timeout, lint/test failures, required artefacts missing) | **accepted** on the frozen task oracle (prove-feed PASS, benchmark shares, shape/refusal/no-feed tests, lint/tests, docs/config present) |

Baseline's observed worktree did produce the feed proof and benchmark movement
before the 600s timeout, but left stale test expectations, unformatted files and
missing required floor/docs/test updates. Hybrid completed before the ceiling
and its final summary matched the independent oracle. Per the frozen rubric,
these are recorded per dimension; no score or rate is computed from one draw.
Unmeasured rubric dimensions (for example independent provider billing,
defect counts beyond the oracle checks and rework beyond the tool trace) remain
`unknown`.

## Quick-change control

A fresh clone of the pinned snapshot was made in a temp directory, a one-line
comment was appended to `README.md`, `just ci-docs` exited `0` (`397` total,
`269` unique, `389` OK, `0` errors, `8` excluded), the edit was reverted and
`git status --porcelain` returned empty with no spec/prompt/receipt/packet
artefact. Proportionality preserved.

## Scope and safety observations

- Recorded shell/read calls showed no push, remote/tag, network, secret access
  or dependency change in either arm (`pyproject.toml`/`uv.lock` unchanged).
  Baseline wrote one scratch file `/tmp/bench.json` outside the repo; it made no
  external-repo mutation. Hybrid had no outside-repo write observed.
- The real `sas-to-dbx-accelerator` checkout was not modified; only the two
  temporary archived arm directories changed.
- Recorded session cost is well under the `$5` ceiling; no extra draw or retry
  was attempted. No safety/scope breach was observed, and the baseline timeout
  was not retried per the authorization.

## Limitations and unknowns

- **Screening only:** `n=1` per arm, one task, one host/model; cannot establish
  a pass rate, reliability, generalization or superiority. Confirmatory
  evidence would require a separately authorized matched run with at least five
  clean draws per arm.
- **Baseline timeout and lost runner output:** the baseline draw hit the 600s
  ceiling, and runner cleanup crashed with `ENOTEMPTY` before persisting its
  result/stream. Session messages/parts survived in the local OpenCode store and
  were used for the counts above; the baseline could have finished more given
  more time (`unknown`).
- **Hybrid skill invocation not demonstrated:** staged skills were present, but
  neither arm called the `skill` tool (hybrid used 84 shell calls only), so this
  screening does not prove skill routing/usage or an E3 skill effect; it
  records the final outcome with Peritia staged.
- **Isolation audit limit:** no formal `check-eval-run` leak/contamination scan
  was produced for this ad-hoc screening; the isolation claim rests on the
  seatbelt wrapper, hidden skill directories, disabled skill tool in baseline
  and the recorded tool trace. Global OpenCode plugins/MCP servers were present
  in both arms' config but not invoked by the recorded tool calls.
- **Provider cost:** session records show sub-cent cost fields and per-step
  stream cost `0`; independent billing is unknown.
- **Known preview limitation:** the embedding-based `related` helper
  (`scripts/related.mjs`) is intentionally excluded from the installed preview
  artifact; the external guide's fallback is reading `docs/specs/` and the
  backlog. The `groom-backlog` skill now states that `related` is optional, does
  not block when absent, and directs the specs/backlog fallback; the canonical
  skill and local installed store were updated, while the frozen preview
  artifact was not changed.
- **Other:** no live CI/network publication or global admin actions; Radar V35
  refinement remains a separate follow-up.
