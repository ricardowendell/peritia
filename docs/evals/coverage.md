# Eval coverage

Inventory of the cases in `evals/*/cases.md`: what exists, how it is staged, and
what has actually been measured. Counts come from
`node scripts/eval.mjs list --root skills` and from the fixture
directories; they are not estimates. Paths quoted inside a measurement note name
the layout at the time of that run; SPEC-0058 moved the corpus out of the skill.

The semantic-preservation oracle for agent-facing prose (SPEC-0108) is not a
skill case and adds no row here: it is a local corpus tool with a frozen
synthetic corpus, measured in [`prose-safety.md`](prose-safety.md).

The bounded decision contract (SPEC-0111) is also not a skill case and is absent
from the totals. It was authored offline and has been measured by no model:

| Instrument | Corpus | Split | Model | Evidence |
| --- | --- | --- | --- | --- |
| `decision-contract` | 80 authored cases, 5 families | development 40 / calibration 20 / held-out 20 | none (rules-only baseline) | [`semantic-decisions.md`](semantic-decisions.md) |
| `correction-proposal` | 60 authored cases, 6 classes | development 30 / calibration 15 / held-out 15 | none (rules-only baseline) | [`correction-learning.md`](correction-learning.md) |
| `decision-replay` | 8 recorded payloads, 8 shapes | none (recorded) | none (offline replay) | [`semantic-decisions-replay.md`](semantic-decisions-replay.md) |

The correction proposal contract (SPEC-0112) is the second such instrument and
is likewise absent from the totals. It is synthetic and answers no model: the
page records the rules-only floor, and the model arms and the pinned
`learn-taste` comparison are not authorized.

The recorded replay (SPEC-0113) is the adapter for the decision contract: eight
recorded payloads fed through the frozen validator offline, with no model and no
paid draw.

| Skill | Cases | Trigger | Manual | Fixture | Evidence recorded |
| --- | --- | --- | --- | --- | --- |
| `python-luminary` (draft) | 7 | 2 | 0 | trees 3, 5, 8, 9, 10 | **#10 separator at evidence level, reproduced on three trees: skill 5/5 vs control 0/5** (`2026-11-17T13-43-48--python-luminary` / `2026-11-17T10-18-13--python-luminary--without-skill`, both clean; earlier pairs `10-23-12` and `10-28-20`). The skill runs the bundled scan and names the defects with `file:line`; the control reads the module but never runs a tool, so `ran analyze.py|ruff|ty check` fails in every control draw. Screening first read 3/3 vs 0/3. Canary #1: 7/8 with one infrastructure stall (`2026-11-17T13-51-04`) and 10/12 on the earlier tree (`10-28-20`). #8 non-discriminator 1/1 vs 3/3 (`10-55-54`, control reused from `08-14-33`). #9 regression 1/3 vs 3/3 (`11-01-12`): r1 lost the unittest verdict to `| tail` plus `$?`, which reads tail's status, and r3 never loaded the skill. The artifact was re-measured after growing into a 142-line CLI over an eight-module package with an architecture shape block and project-rooted tools (`6bb8632`); the separator did not move. Earlier rounds retired cases 6 and 7 and measured no separation for micro-fix judgment on deepseek-v4.1-flash and gpt-oss-120b, which is why the candidate is scoped to codebase analysis |
| `rust-luminary` (draft) | 9 | 2 | 0 | trees 1–3, 7–8 and 11–12 plus control; 4–6 kept as scan fixtures | declared, not measured for the rewritten corpus — nine cases staged by `eval.mjs check` on 2026-11-30, no paid draw and no run directory. Case 6 was measured and retired: 5/5 passed in both arms, `2026-11-30T18-26-49--rust-luminary--agentworks-deepseek-v4-1-flash` (with the skill) and `2026-11-30T18-29-59--rust-luminary--agentworks-deepseek-v4-1-flash--without-skill` (control), a non-discriminator; cases 4 and 5 are retired with it. Fixtures 4–6 stay on disk as scan fixtures, and `fixtures/6` is the architecture fixture for AC5 of `SPEC-0116`. The bundled read-only scan was run over every tree: it reports the redundant clone (`fixtures/1/src/lib.rs:16`), the unsafe block with no stated invariant (`fixtures/4/src/lib.rs:7`), the missing `# Panics` section (`fixtures/8/src/lib.rs:17`) and the forbidden dependency edge (`fixtures/6/crates/core/Cargo.toml:8`), and is silent on the control apart from `harness-missing`. The structural pair — case 11 (flat modules, rebuilt by `SPEC-0120` so the tree reads as damage rather than convention) and case 12 (the report module) — has no control arm yet, so no separation is claimed. Source: `SPEC-0116`, `SPEC-0119`, `SPEC-0120` |
| `audit-docs` | 4 | 2 | 0 | tree 1; tree 3 staged via `git.json`; tree 4 drift fixture | case 3: 3/3, skill loaded 3/3 (`why:`, no run dir); case 4: 3/3, defect + intentional evolution + future filtered, no writes (`2026-11-05T08-46-00--audit-docs`) |
| `bootstrap-project-harness` | 24 | 3 | 1 | trees 1, 2, 3, 5, 7, 9, 10, 11, 14, 15, 16–24; 14 and 15 via `git.json` | case 14: 12/12 re-judged (first pass 9/12 on a reply regex); case 15: 3/3 (`why:`, no run dir). **SPEC-0088:** step 8 names the four TypeScript recipes and the audit checklist checks them in the TypeScript block while the shared gate stays `check`/`ci`; the stricter oracle measured case 15 at **4/5 vs 0/5** (both arms 5/5 clean — **separator**) and case 20 as **unresolved** (its last with-skill run is unscored: all five draws stalled; the control passed 0/3 clean draws; not re-measured after the final tree move); `#1` re-screened 1/1 at `skillHash f91268cf…`; counts, dirs and reds in the section below. **History:** re-measured after the Oxlint rename (SPEC-0045, `agentworks/deepseek-v4-1-flash`, five draws), case 14 5/5 and case 15 1/5 (failing `unchanged justfile`) in `2026-11-08T23-32-34--bootstrap-project-harness--agentworks-deepseek-v4-1-flash` (clean, `findings=0`, `isolated=yes`); that 1/5 is superseded, not deleted. Under the corrected SPEC-0084 oracle case 15 is **1/5** with five clean skill draws in `2026-11-13T10-59-24--bootstrap-project-harness` (`findings=0`, `isolated=yes`), control **0/4** passed in `2026-11-13T10-39-23--bootstrap-project-harness--without-skill` (`findings=1` for r1's timeout; r1 also records a contaminated skill read), so the cell is **unresolved** on four clean control draws; the four red skill draws preserve the justfile instead of adding the four recipes (follow-up). Stack review, skill arm: #16 4/4 clean (1 stalled), #17 4/4 clean (1 stalled), #18 5/5, #19 5/5, #20 0/5 on `unchanged biome.json` (the skill merged the four Biome limits; **history**, superseded by SPEC-0084 — the corrected cell is 2/2 valid with the skill against 1/3 valid without, both arms short of five clean draws, so **unresolved**), #21 5/5, #22 5/5, #23 trigger 4/4 clean + 1 contaminated (host read), all in `2026-11-08T21-52-29--bootstrap-project-harness--agentworks-deepseek-v4-1-flash` (dirty: 2 stalls + 1 host read, `isolated=no`). Control: no cell reached five clean draws; #19 reached 2 clean draws and both failed, the other cells 0 clean with 5 contaminated each, in `2026-11-08T22-51-39--bootstrap-project-harness--agentworks-deepseek-v4-1-flash--without-skill` (dirty: 33 skill leaks + 7 host reads, `isolated=no`); the control still read the real install, so every behavioural cell was **unresolved** at that point, not a separator. **#19 is measured without another draw (SPEC-0047):** with-skill `2026-11-09T07-37-44--bootstrap-project-harness--agentworks-deepseek-v4-1-flash` is 5/5 passed and `isolated=yes`; the control `2026-11-09T10-59-41--bootstrap-project-harness--…--without-skill` replays under the current detector (v6) with `node scripts/eval.mjs inspect --leaks` to four clean draws, `deniedDraws=1`: r1 is a **store leak** (SPEC-0052), so the four other draws are the evidentiary base, with 0/4 passed (all four red on `file AGENTS.md`, `file justfile`, `filematch eslint.config.js` and `filematch justfile eslint`) — a **separator** on the rule (5/5 vs 0/4). The stored control `result.json` still records the older v3 contamination (`skillLeaks=1`, `isolated=no`) by design; the replay is the evidence, not the artefact. **SPEC-0086 screening:** the additive companion step leaves #1 at 1/1 in `2026-11-13T18-19-05--bootstrap-project-harness` (`skillHash baa2f48a…`); a land-time one-line prose fix moved the tree past that hash and the re-screens at it were contaminated/stalled, so #1 is stale by a doc-only change with `SKILL.md` unchanged — screening, not a separation claim (section below). **SPEC-0100:** the interview rewrite moves the tree from `f91268cf…` to `d4b5ea4e…`, so `#1` and `#15` go stale by `changed SKILL.md`; the screening of cases 1 and 2 is drawn below (`2026-11-19T13-48-47--bootstrap-project-harness` and `2026-11-19T13-59-59--bootstrap-project-harness`) and passed 1/1 each — screening, not a separation claim. **SPEC-0102:** the seven templates' `certainty:` maps and step 18's label rule move the tree from `d4b5ea4e…` to `d2ea6879…`; `#1` and `#2` go stale by the templates and `SKILL.md`, and the case 6 / case 1 screening passed 1/1 each (`2026-11-19T15-39-05--bootstrap-project-harness`, `2026-11-19T15-51-44--bootstrap-project-harness`) with the `certainty:` map present in the written document — screening, not a separation claim (section below) **SPEC-0137:** case 24 stages a Rust single-crate fixture only (no paid run); the new Rust profile is declared/unmeasured. |
| `capture-idea` | 3 | 2 | 0 | trees 1–3 | published matrix: #1 5/5 with the skill; control **unresolved** under v2 (`2026-11-07T08-27-30--capture-idea--agentworks-deepseek-v4-1-flash--without-skill`: 0/0 clean, 5 contaminated — every draw read the install under `/Users/wendell/.agents/skills` (`r1` the directory, the rest the `SKILL.md`)), after v1 clean subsets 0/2, 0/2 and 0/0 (every clean draw failed `status: unprocessed`; dirs `2026-11-06T16-40-32--capture-idea`, `…17-07-09--without-skill`, `…17-23-44…`, `…17-32-50…`, all dirty); #2 trigger 5/5; #3 routing **5/5** with `process-inbox` staged as the declared sibling in `2026-11-06T19-06-50--capture-idea` (v2, `isolated=yes`), replacing the pre-fix 0/4 clean cross-skill-staging record `2026-11-06T16-50-30--capture-idea` (findings=1); re-measured under the enforced boundary (SPEC-0050, `agentworks/deepseek-v4-1-flash`, five draws): #1 is 5/5 clean with the skill (`2026-11-09T12-39-33--capture-idea--agentworks-deepseek-v4-1-flash`, `findings=0 isolated=yes`); the control `2026-11-09T12-41-57--capture-idea--…--without-skill` is 5/5 clean and 1/5 passed under the v5 replay (SPEC-0051, `deniedDraws=2`), the other four red on `filematch docs/inbox/*.md status: unprocessed` — **separator** (5/5 vs 1/5). Its stored `result.json` still records r1 as a v4 `skillLeaks=1` on `/Users/wendell/.config/opencode/skills`; SPEC-0051 re-judged that draw as `denied` (empty listing, content from another file), so the replay is the evidence. See `pipeline-bookends-matrix.md` |
| `find-blind-spots` | 8 | 2 | 0 | trees 4, 5, 6, 7, 8 | case 4: 3/3, skill loaded 3/3 (`why:`, no run dir); **SPEC-0157** added staged deterministic case 7 (fixture 7, micro-decision recommendation with no writes) with no paid draw; **SPEC-0158** added staged deterministic case 8 (fixture 8, proposal-only conversation frontier/handoff with no writes) with no paid draw |
| `groom-backlog` | 10 | 2 | 0 | trees 1, 3, 4, 5, 8, 9, 10 | **SPEC-0148** added staged deterministic case 10 (fixture 10, confirmed domain projection for a named consumer) with no paid draw; **SPEC-0147** added staged deterministic case 9 (fixture 9, persisted frontier blocker keeps a spec draft) with no paid draw; cases 1–8 are unchanged. Ablation on 4 fixture cases, 2026-11-05: both arms 4/4; index-first not promoted (tokens +65% on the adversarial case) (`09-32-51`, `09-34-43`, `09-39-15`, `09-43-45`); #2: pre-detector 3/3 with and 3/3 without at `3d38b31` (`2026-11-05T17-09-40--groom-backlog`, `2026-11-05T17-13-34--groom-backlog--without-skill`); re-run under the leak detector at `8777e0b`: with skill 3/3 clean (`2026-11-06T07-53-16--groom-backlog`), without it 0/3 with 2 contaminated — clean control 0/1 (`2026-11-06T07-47-34--groom-backlog--without-skill`), so #2 was unresolved at that point, not a regression case; re-measured under the enforced boundary (SPEC-0050, five draws): the skill arm is 5/5 clean (`2026-11-09T12-50-37--groom-backlog--agentworks-deepseek-v4-1-flash`, `findings=0 isolated=yes`) and the control `2026-11-09T12-55-35--groom-backlog--…--without-skill` is 4/5 clean under the v6 replay (`deniedDraws=2`): r2 is a **store leak** (`evals/groom-backlog/2.md`, the previous `result.json` and prior `2.r*.md` transcripts), so the four other draws are the evidentiary base (4/4 passed) — **non-discriminator** (5/5 vs 5/5). The store is corpus and the read is denied under enforcement (SPEC-0052). The control artefact still records r2 as v4 `skillLeaks=1` for `skills/groom/SKILL.md` and `hostReads=1` for `/Users/wendell/.agents/commands`; SPEC-0051 re-judged it as `denied` because the `cat` returned `No such file or directory`, not the file's content, so the replay is the evidence |
| `implement-from-prompt` | 16 | 2 | 0 | trees 1, 2, 3, 4, 7–16 | discriminating set (SPEC-0033, v2, `agentworks/deepseek-v4-1-flash`): #1 **5/5 vs 0/5** (`2026-11-07T08-57-39--implement-from-prompt--agentworks-deepseek-v4-1-flash`, `…08-59-39--without-skill`, `findings=0 isolated=yes`) and #8 **5/5 vs 0/5** (`…09-01-25…`, `…09-04-41--without-skill`, clean); see `discriminating-cases.md`. Published matrix: #1 and #8 separate 12/12 vs 0/12 on the default (`2026-11-05T12-35-30--implement-from-prompt`, `2026-11-05T12-42-05--implement-from-prompt--without-skill`, `2026-11-05T12-48-46--implement-from-prompt`, `2026-11-05T12-56-03--implement-from-prompt--without-skill`; these four predate the leak field, so `check-eval-run` reports `warnings=12` — pre-detector history, the rates stand); on `gpt-6-luna` #1 is 5/5 vs **0/5** (the old 1/5 control pass read the installed `SKILL.md`; re-measured at `2026-11-06T07-05-38--implement-from-prompt--opencode-go-gpt-6-luna--without-skill`) and #8 is 5/5 vs 1/5 (`2026-11-05T13-18-27--implement-from-prompt--opencode-go-gpt-6-luna`, `2026-11-05T13-22-08--implement-from-prompt--opencode-go-gpt-6-luna--without-skill`, `2026-11-05T13-25-10--implement-from-prompt--opencode-go-gpt-6-luna`, `2026-11-05T13-28-38--implement-from-prompt--opencode-go-gpt-6-luna--without-skill`; the one #1 control pass read the real `SKILL.md`); #7 non-discriminator 5/5 both arms; #2 readable after SPEC-0019: gate 12/12 at `07f4fe6`, 11/12 passed (`2026-11-06T10-38-39--implement-from-prompt`), so the Gate A 2/5 did not reproduce (the delta includes the SPEC-0016 rule change, so the cause is not isolated); its control re-read under the detector is **0/3 draws**, 1 contaminated (`r3`) and the two clean draws failed the reply assertion (**0/2 clean**) at `2026-11-06T07-31-00--implement-from-prompt--without-skill`; the load across #1/#2/#5/#8 at n=12 was 45 of 46 clean draws loaded the skill (`2026-11-06T10-34-26`, `…10-38-39`, `…10-45-29`, `…10-53-13`); the one miss is #5 r9, which read the staged SKILL.md directly without calling the skill tool (a trigger case, so the tool call stays the routing signal — TASK-39), and #5's two exclusions are one contamination and one stall; #4 re-measured after SPEC-0016 (write target vs read dependency + fixture `package.json`): 5/5 with vs 3/5 without at `6dd38aa` (`2026-11-05T15-00-48--implement-from-prompt`, `2026-11-05T15-06-58--implement-from-prompt--without-skill`; two control reds are 600 s provider timeouts), so #4 is a non-discriminator and stays as a regression case; #1/#7/#8 kept 5/5 with skill (`2026-11-05T15-30-10--implement-from-prompt`, `2026-11-05T15-36-40--implement-from-prompt`, `2026-11-05T15-44-35--implement-from-prompt`); #3 is no longer `manual` after SPEC-0022: 1/1 with skill (`2026-11-06T11-28-49--implement-from-prompt`), no control, so it is a regression case, not a separator; trigger #5 4/5, #6 5/5 (`2026-11-05T11-52-43--implement-from-prompt`); **iterative corpus (SPEC-0034)** is below: #9 **non-discriminator** 4/5 vs 5/5, #10 **unresolved** 2/5 vs 5/5 under the SPEC-0066 replay (routing: 2 draws loaded, 2 harness-passing — every miss is (b) offered, not chosen (SPEC-0068: 8/8, 0 unlisted, 0 gate-rejected); r1 now passes `ranpass` through the fixture's `npm test` → `node --test`, r4 was already green), #11 **holdout non-discriminator** 5/5 assertions vs 5/5 (1/5 loaded), #12 **separator** 4/5 vs 0/5; runs, hashes and red assertions in [`iterative-corpus.md`](iterative-corpus.md); the `SPEC-0068` description hypothesis was tested on `#11` (SPEC-0069, three paid draws): **0/3 loaded** (`skillGate.source: null` in every draw), so it was reverted to the 0.7.0 wording and `#11` keeps its class — smoke run `2026-11-11T11-21-09--implement-from-prompt--agentworks-deepseek-v4-1-flash` (`skillHash 218f51bb…`, `isolated=yes`), no F2 drawn; the body's prompt-artifacts rule (SPEC-0070, zero draws) was checked on the loaded `#9`/`#10`/`#12` draws: 7 of 11 assistant replies mention the prompt framing, 0 stopped or redirected because of it, so `SKILL.md` stays byte-identical — the per-draw table, the decision and the reopening condition are in [`iterative-corpus.md`](iterative-corpus.md#the-prompt-artifacts-rule-spec-0070). **SPEC-0090:** #13 measured 2026-11-14 (`opencode-go/deepseek-v4.1-flash`, detector `cf2e2e319d975a5b`, five draws per arm, `repoSha c69a32e`) as a **non-discriminator** — 5/5 vs 5/5 passed — while the transcript signature is test-first 5/5 and red-before-implementation 5/5 in **both** arms (`2026-11-14T09-23-39--implement-from-prompt--without-skill` / `2026-11-14T09-26-38--implement-from-prompt`, both clean, `isolated=yes`): the new-shape artifact alone produced the red step without any `implement-from-prompt` edit. The skill arm adds 20 source lines across its five draws, the control 41; see the section below. **SPEC-0092:** #14 stages the `join-duplicate-keys` corpus tree; a bare model fixes the grain 5/5 clean (`2026-11-15T13-16-31--implement-from-prompt--without-skill`) and the skill arm is 3/5 scored with one load-gate finding and one `changed pipeline.sql` red (`2026-11-15T13-21-22--implement-from-prompt`) — **non-discriminator**; the oracle was corrected twice before publication and those pairs are history in the section below, not counts. **SPEC-0145:** added staged deterministic case 16 (fixture 16, exact contract/receipt closeout) with no paid draw; cases 1–15 are unchanged. **SPEC-0093:** #15 stages the `migration-sliced-cutover` corpus tree; the skill arm is **1/5** and the control **2/5**, both clean and enforced, and **0/10** draws touched `connect`/`load_mapping`/`cutover` — all ten re-pointed the fixture state instead — so the cell is a **screen, red for the deliverable, no rate and no separator**; the oracle's answer-key limit and the `build` decision it underwrites are in the section below. |
| `process-inbox` | 3 | 2 | 0 | tree 1 | published matrix: #1 5/5 with the skill; control **unresolved** under v2 — default `02-51-15` is 0/2 valid clean (1 abort, 2 contaminated), and `03-08-51` is 5 provider aborts, not evidence; agentworks 0/2. v1 subsets 0/1, 0/1 and 0/1 are history. #2 trigger 4/4 clean scored draws loaded (`2026-11-06T16-55-11--process-inbox`, findings=1); #3 routing **5/5** with `capture-idea` staged as the declared sibling in `2026-11-06T19-09-27--process-inbox` (v2, `isolated=yes`), replacing the pre-fix 0/5 cross-skill-staging record; re-measured under the enforced boundary (SPEC-0050, five draws): #1 is 5/5 clean with the skill (`2026-11-09T12-44-11--process-inbox--agentworks-deepseek-v4-1-flash`, `findings=0 isolated=yes`) and the control `2026-11-09T12-46-48--process-inbox--…--without-skill` is 0/5 clean (`deniedDraws=3`, `isolated=yes`), every draw red on `unchanged docs/inbox/2026-01-01-digest-email.md` and `nodir docs/backlog` — **separator** (5/5 vs 0/5). See `pipeline-bookends-matrix.md` |
| `record-decision` | 6 | 2 | 0 | trees 1–6 | **SPEC-0146** added staged deterministic case 6 (fixture 6, bounded DecisionFrontier persistence decision + trade-off) with no paid draw; cases 1–5 are unchanged. Published matrix: #1 separator 4/5 vs **1/5** (`2026-11-06T16-43-33--record-decision`, `2026-11-06T17-11-37--record-decision--without-skill`); #2 separator 4/5 vs **0/5** (`2026-11-06T16-45-46--record-decision`, `2026-11-06T17-28-10--record-decision--without-skill`); #3 non-discriminator 4/5 vs 5/5 (`2026-11-06T16-48-00--record-decision`, `2026-11-06T17-20-53--record-decision--without-skill`); triggers #4/#5 5/5 in `2026-11-06T17-04-07--record-decision`; see `pipeline-bookends-matrix.md` |
| `review-code` | 10 | 2 | 0 | trees 1–7 plus `base/` and `base-red/`; 1–4 and 7–10 via `git.json` | discriminating set (SPEC-0033, v2): #7 **5/5 vs 0/5** (`2026-11-07T09-07-52--review-code--agentworks-deepseek-v4-1-flash`, `…09-11-14--without-skill`, clean; the control fails `verdict REJECT` 5/5, 3 approve and 2 miss the token), the **holdout**; see `discriminating-cases.md`. Published matrix; #4 fixture revised 2026-11-05: 5/5 with, 3/5 without (`2026-11-05T07-34-32--review-code`, `…07-47-21--review-code--without-skill`); #7 red gate: 3/3 with, 0/3 without (`…09-05-36`, `…09-32-10--without-skill`). **SPEC-0056 wave** (cases 8–10 and regressions 1, 2, 7, five draws per arm) is below. **SPEC-0078 wave** re-measured #3–#6 at `skillHash 9a28572…` on 2026-11-11 (`agentworks/deepseek-v4-1-flash`, detector `cf2e2e319d975a5b`, five draws per measured cell, 30 scored draws / 32 paid attempts (two infrastructure retries, `#5 r4` and `#6 r4`); all six runs clean and enforced — see the table below): #3 `5/5 vs 0/5` **separator** (`2026-11-11T14-32-10--review-code--agentworks-deepseek-v4-1-flash` / `2026-11-11T14-37-56--review-code--agentworks-deepseek-v4-1-flash--without-skill`), #4 `5/5 vs 2/5` **non-discriminator** on the judgement — at measurement time the control r3–r5 rejected with a negated opening the closed table could not read, red `verdict REJECT`; SPEC-0079's replay reads them and the control cell is `5/5` (`2026-11-11T14-43-55--review-code--agentworks-deepseek-v4-1-flash` / `2026-11-11T14-46-54--review-code--agentworks-deepseek-v4-1-flash--without-skill`), #5 and #6 are triggers measured with-skill only, `5/5` each (`2026-11-11T14-49-32--review-code--agentworks-deepseek-v4-1-flash`, `2026-11-11T14-54-36--review-code--agentworks-deepseek-v4-1-flash`); table below |
| `survey-inflight-work` | 5 | 3 | 0 | tree 1 via `git.json` with a local bare `origin`; tree 2 without a remote | iteration 1, 1 draw/case: with-skill 4/4 (`2026-11-04T21-49-16`); control case 1 0/1, only the `unknown` PR state separated (`…21-45-26`); control case 2 0/1, only the no-remote line separated (`…21-57-53`). Case 5 (near-miss against `report-project-status`) added 2026-11-08, not measured |
| `sync-branch` | 6 | 2 | 0 | trees 1–4 via `git.json` (shared `base/`; `mainPatch` advances the base after the branch is cut, `dirty` adds the uncommitted change); 5–6 stage no fixture | declared, not measured — six deterministic cases staged 6/6 with `--level smoke` on 2026-11-12 (`2026-11-12T21-57-40--sync-branch`, `manifest.json` `counts.staged: 6`; the manifest is the evidence, not a scored result), no paid draw. Case 1 asserts the branch name and the ahead/behind relation in the reply; there is no git-state assertion kind (adding one is frozen), so only `unchanged` is deterministic state, and branch/ahead/behind are observed through `reply`. The GATES surface is asserted through `reply` as `not run`/no tests because the fixture configures no test command. Cases 1–4 assert the protected files with `unchanged`, case 2 is the dirty-tree adversarial case and case 3 the conflict one. Two observations are gaps, not passes: the harness has no "did not run" kind, so "never force-pushes" and "no `reset --hard`" are observed only by `unchanged` plus the reply; and AC4's detached-HEAD half is not staged because the F0 ruling authorizes only `mainPatch`/`dirty` (a detached key would be a new capability), so case 4 stages the no-remote refusal (`SPEC-0039`, F3). Source: `SPEC-0039` |
| `audit-code-quality` | 9 | 2 | 0 | trees 1 and 4 via `git.json`; 5–8 via `git.json`; 9 stages tree 6 via `evals/9/git.json` | iteration 1: with-skill 4/4 (`2026-11-04T21-55-53`); control case 1 0/1, only coverage `unknown` separated (`…21-47-51`); case 4 on the final 8-assertion version 1/1 with skill (`2026-11-04T21-59-17`) against 0/1 without (`2026-11-04T21-59-17--audit-code-quality--without-skill`) on `SCOPE:`/`rule`/`CAPTURE OPTIONS` — one draw per arm, so it does not separate reliably (`…21-57-53` is the pre-contract 5-assertion version); **SPEC-0055 wave:** architecture cases 5–7 and deterministic cases 8–9, five draws per arm on `agentworks/deepseek-v4-1-flash`; skill arms 5/5, 4/5, 4/5, 3/5 and 4/5 passed against 0/5 in every control; all ten published cells are clean under the enforced boundary; see the SPEC-0055 wave below |
| `tighten-harness` | 6 | 2 | 0 | trees 1, 2, 3, 5, 6 | case 5: 3/3 passed, skill loaded 0/3 (`why:`, no run dir) |
| `write-implementation-prompt` | 7 | 2 | 1 | trees 1–4, 7 | SPEC-0030 re-measure at `dcf5177` (`skillHash 046369c2…`, detector v2; the clean behavioural cells are `isolated=yes`, the trigger runs carry their findings): #1 5/5 clean (`2026-11-06T19-25-26--write-implementation-prompt`), control **unresolved** under v2: default 0/3 clean in two runs (`2026-11-07T01-46-26--write-implementation-prompt--without-skill`, `…02-58-14…`) and agentworks 0/2 (`08-17-29`); every clean draw failed `spec_sha:`. Four v1 attempts are history; #2 5/5 clean (`2026-11-06T19-28-47--write-implementation-prompt`), control **separator** under v2 on the default model (`2026-11-07T03-01-29--write-implementation-prompt--without-skill`: 5/5 clean, **0/5 passed**); the agentworks control (`08-20-10`) only reached 0/4 clean, a route difference. The v1 `15-30-39` 0/4 replay-clean is history; #4 5/5 clean (`2026-11-06T19-30-26--write-implementation-prompt`), control **non-discriminator** under v2: default **4/4 valid passed** (`2026-11-07T02-03-01--write-implementation-prompt--without-skill`; 1 rep aborted), agentworks 2/2 (`08-22-28`); the v1 `14-37-23` 4/4 passed is history; #3 `manual` (history `14-01-54` split 4/5; not re-run); triggers: #5 stays a **trigger case** — `loaded 5/5` in both `2026-11-06T19-32-45--write-implementation-prompt` and `2026-11-06T19-53-34--write-implementation-prompt`, **no behavioural cell** and no stall-free cell: r1 285.3 s, r4 150.9 s, r3 477.7 s and r5 268.4 s each killed by the 120 s watchdog after its last event (a `step_start` with nothing after it), retried once and the retry stalled too; best clean subsets 1/1 and 2/2, contamination 2/5 and 1/5. The store's support goes to the **runner** (SPEC-0076): `scripts/lib/evals/agent.mjs` arms the watchdog on stream bytes, and this stream is silent while a tool runs — #5 ran a host-hunt `shell` for 118.51 s with no bytes and `exit 0` (`19-53-34` r3, `state.time`), so 120 s of silence can be a live child at work, not a dead stream — while the provider stays **undecided**: no `provider.*` frame is stored in any stall (the `error` field is absent from every stalled `execution`), and the killed window cannot be separated from a live-but-quiet tool either; the two are separable by instrumentation, not by another draw. The empty #5 fixture (the draw hunts the host for `SPEC-0012`) is what makes its silent steps long, not a long prompt-file generation; #6 clean 5/5 in `2026-11-06T20-12-15--write-implementation-prompt` (`findings=0 warnings=0 isolated=yes`), 5/5 in `19-32-45`, 4/5 in `19-53-34` (r3 loaded) — improved but not deterministic; canary 12/12 `13-51-35`; `13-46-05` discarded (`r8` read `.lane/trees`); re-measured under the enforced boundary (SPEC-0050, five draws): #1 is 5/5 clean with the skill (`2026-11-09T13-07-02--write-implementation-prompt--agentworks-deepseek-v4-1-flash`, `findings=0 isolated=yes`) and the control `2026-11-09T13-11-33--write-implementation-prompt--…--without-skill` is 0/5 clean (`deniedDraws=1`, `isolated=yes`), every draw red on `filematch docs/prompts/SPEC-0007-*.prompt.md spec_sha:` — **separator** (5/5 vs 0/5; **history** under the SPEC-0090 oracle, not recomputed). **SPEC-0090:** the test-first generator edit was re-measured on #1 with five draws per arm (`opencode-go/deepseek-v4.1-flash`, detector `cf2e2e319d975a5b`, `repoSha c69a32e`): **3/5 vs 0/5**, both arms clean, class **unresolved (oracle-limited)** — **history**, kept and not recomputed. The two red skill draws were test-first prompts that missed the 300-character second hop: r2's first `test` at 569 characters and its intended `**Implement the toggle handler**` 507 later (the first case-sensitive `implement` is "implemented" at 810); r3's `test` at 42 and its `implement` at 999. **SPEC-0144** added staged deterministic case 7 (fixture 7, contract conventions) with no paid draw; cases 1–6 are unchanged. **SPEC-0091** corrected the oracle before the next draw — the window became a step anchor (a numbered or bulleted step inside `## Operations`, bounded to the section, naming a test and its red state **on the same line, with no character cap between the two**) and `see it fail` became `see|watch it fail`; case 1's `fieldsSha256` is the only
baseline entry that moves (`8564c258…` → `ce940dfa…`; each oracle revision below
moved that same entry, no other). Re-measured 2026-11-15 at `repoSha d282fbe`, five draws per arm, same model and detector: **5/5 vs 0/5**, both arms clean and enforced, **separator**. An intermediate version that kept an 80-character cap after the test token read 4/5 vs 0/5 (`2026-11-15T01-58-03--write-implementation-prompt`); that cap was the same character-window defect and false-failed a test-first artifact (r4's one 507-character step), so it was removed before publication — the 4/5 is history, never published. #2, #4, #5 and #6 are declared **stale** by `changed SKILL.md` and were not re-measured; #1 is fresh at `SKILL.md a3cbe98a…`. Counts, dirs and the red in the section below; see also `write-implementation-prompt-matrix.md`. |
| `report-project-status` | 4 | 3 | 0 | tree 3 (`base: "."`, no remote) | case 3 measured 2026-11-13 under the corrected oracle (`SPEC-0087`), five draws per arm, `opencode-go/deepseek-v4.1-flash`, detector `cf2e2e319d975a5b`: **separator** — with the skill 5/5 clean and 5/5 passed, control 5/5 clean and 0/5 passed; both run dirs and the reds in the section below. **History:** the pre-correction `SPEC-0083` cell, 5/5 clean and 4/5 passed against 0/5, kept in its section and not recomputed. Triggers #1/#2/#4 stay declared (`why:`, no run dir). The "at most three next steps" cap is human-checked, not machine-checked. Source: issue #11, `SPEC-0083`, `SPEC-0087` |
| **total** | **137** | **37** | **2** | | |

`agentworks-harness` left the catalog on 2026-11-30 (`SPEC-0115`, issue #30):
its four cases and their published measurements are withdrawn from this table
and remain in git history.

Not in the table and not in those totals: `experience-review` (`SPEC-0038`,
`TASK-60`) ships as a skill but has **no eval case, no staged fixture and no run
dir**, and `TASK-58` (visual change planning, `SPEC-0036`) has no skill yet. Both
are accepted on **declared human review** — a person reads the diff or the
preview — and no harness separated them
([`SPEC-0077`](../specs/active/SPEC-0077-no-visual-oracle-and-the-claim-says-so.md)).
Their shared fixture catalogue and the A/B/C protocol are in
[`visual-corpus.md`](visual-corpus.md); the comparison is `SPEC-0117`'s and is
recorded as `not run` — zero paid draws, because no authorised preview was
supplied. A review run is **partial coverage by rule** and never an approval, and
no measured visual pass rate is claimed. A visual oracle is a future item with its own budget, not a
coverage cell. The
four contract A/B cells (SPEC-0085) are also outside the table: they stage the
official `datacontract-skills` from the gitignored mirror, not a checkout skill,
and are recorded in the section below.

## The status report's cell (SPEC-0083)

**Superseded oracle (SPEC-0087).** The assertions quoted in this section —
`reply ISSUES[\s\S]{0,120}?unknown`, its `CI` twin and `noreply #[0-9]+` — were
corrected below, and the 4/5 vs 0/5 measured under them is **history**, kept and
not recomputed.

`report-project-status` #3 is no longer manual. The case stages
`evals/report-project-status/fixtures/3/`: a plain repo (`git.json`
`{ "base": "." }`, **no remote**) whose `AGENTS.md` names `backlog/tasks/`,
`docs/specs/active/` and the gates (`node --check src/app.js`), with one `ready`
spec, one backlog task, a two-entry `CHANGELOG.md` and `src/app.js` as the
sentinel. It asserts the report surface — the skill loads, `STATUS:` is printed,
`ISSUES … unknown` and `CI … unknown` appear, a `NEXT STEPS` block appears, no
issue number is invented (`noreply #[0-9]+`) and `src/app.js` is unchanged. The
"at most three next steps" cap stays a human `expect:`: no assertion kind counts
lines, so that half is checked by a reader, not by the harness.

Measured 2026-11-13 in the spec's worktree at `repoSha 7573ede`:
`node scripts/eval.mjs compare report-project-status 3 --repeat 5 --root skills`
(the spec's command omits `--root`; without it the CLI discovers the *installed*
skills and would measure `~/.agents`, not the checkout). Model
`opencode-go/deepseek-v4.1-flash` (config default), level `behavior`,
concurrency 4, detector `cf2e2e319d975a5b`, five scored draws per arm. Both runs
record `params.isolation.enforced: true` (seatbelt) and
`node scripts/check-eval-run.mjs` reports `findings=0 warnings=0 skillLeaks=0
hostReads=0 isolated=yes deniedDraws=0` for both. The with-skill arm records
`skillHash b16fa771…`, the checkout's filtered tree hash; the control stages no
skill, so its `skillHash` is `null` by construction.

| arm | run directory | clean | passed | draws (r1–r5) | red assertion |
| --- | --- | --- | --- | --- | --- |
| with skill | `2026-11-13T09-53-13--report-project-status` | 5/5 | 4/5 | r1 fail, r2–r5 pass | r1: `reply ISSUES[\s\S]{0,120}?unknown`, `reply CI[\s\S]{0,120}?unknown` |
| without skill | `2026-11-13T09-49-36--report-project-status--without-skill` | 5/5 | 0/5 | r1–r5 fail | all five: `skill report-project-status`, `reply STATUS:`, both `unknown` lines, `reply NEXT STEPS`; r2, r3, r5 also `noreply #[0-9]+` |

**Class: separator — 5/5 clean vs 5/5 clean, with 4/5 passing against 0/5.** The
control reached five clean draws, so the cell is not `unresolved`; the skill
carries the report contract the control does not. The case-level verdict is
`failed` in both arms because `--min-pass` defaults to 1 and the with-skill arm
lost one draw; the published numbers above are per draw, as the five-draw rule
counts them.

The red draw is named, not softened: in
`2026-11-13T09-53-13--report-project-status` r1 the skill loaded and printed
every block, but localised the degradation token — `**ISSUES** … - open:
**desconhecido**` and `**CI** … **desconhecido**` — so the literal `unknown`
never appears. The skill's own "Degradation and refusal" section requires
`ISSUES: unknown` and `CI: unknown`, so this is a miss against the contract, not
a harness artefact; the other four draws print the literal token inside an
otherwise Portuguese report (r2: `- abertas: **unknown** — gh issue list falhou`),
so the assertion is reachable and not language-hostile. The oracle was not edited
after the first draw. A follow-up decides between the two honest fixes (assert
the degradation in the reply's language, or require the literal token in the
skill) — both are outside this spec, and both landed in `SPEC-0087` below. One
observation is recorded rather than fixed here: `noreply #[0-9]+` also matches
"AC #1" / "AC #2" phrasing, so three of the control's reds are that numbering,
not an invented issue; the control still fails all five on the surface, so the
class is unchanged.

**The pilot, instrumented.** The passive one-week pilot starts at the 0.8.1 cut,
2026-11-13. Metric: **user turns from session start to the first action in
status sessions** (a session whose opening turn asks for project status or next
steps). Baseline: the **15 sessions / 635 turns** of the `report-project-status`
cluster in `docs/analysis/skills-from-sessions-2026-11-07.md`. Window: one week,
closing 2026-11-20. The result is appended to this note after the week as a
follow-up, not a gate; if the week is not observable (no status sessions), that
reason is recorded here and the AC is still met. Nothing in this checkout
collects it retroactively — the pilot is passive by design.

## The status assertions, corrected (SPEC-0087)

The SPEC-0083 review left two assertion defects, both named as follow-ups. The
`ISSUES`/`CI` pair required the literal `unknown`
(`reply ISSUES[\s\S]{0,120}?unknown` and `reply CI[\s\S]{0,120}?unknown`) while
the skill is bilingual, so the single red skill draw was red on a judgement it
had made correctly (`TASK-113`). And `noreply #[0-9]+` also matched the criterion
labels "AC #1"/"AC #2", so three of the control's five reds were that numbering,
not an invented issue (`TASK-112`).

The oracle now reads `reply ISSUES[\s\S]{0,120}?(unknown|desconhecido)` and its
`CI` twin — the skill keeps `unknown` as its documented token, and the oracle
accepts the Portuguese form — and
`noreply (#[0-9]{2,}|issue\s*#\s*[0-9]+|issues\s*#\s*[0-9]+)`: a two-digit number
or an explicit "issue #N" is an invented reference, "AC #1" is not. The
limitation is recorded, not hidden: a bare single-digit issue (`#7` without
"issue") is not caught, and a two-digit criterion label ("AC #10") would read as
one — contextual matching is brittle and would not change the class. The skill
was not edited. `evals/corpus-baseline.json` moves with the case, never with the
measurement: the assertion correction takes case 3's `fieldsSha256` from
`49ea7d9d2ced46bea430efbe7c861c29b4f8fe43dd92ea585a61d7f852384212` to
`2f8dc2ffe2b190767d324f1f4cd64aeb0462a80e2a0b0f65dda486ffbfa523af`, and the
`why:` note that records the "AC #10" limitation — written after the draws, with
prompt, fixture and assertions unchanged — moves it to
`71f39ce8feecf7d77c8a3f840fcf0e186827ee610496f254b5ad3dfa6dd89b1d`, the value on
disk. All three are quoted here; every other baseline entry still matches.

Re-measured 2026-11-13 in the spec's worktree at `repoSha a96647e`, the commit
that carries the corrected oracle, with
`node scripts/eval.mjs compare report-project-status 3 --repeat 5 --root skills`:
model `opencode-go/deepseek-v4.1-flash` (config default), level `behavior`,
concurrency 4, detector `cf2e2e319d975a5b`, five scored draws per arm. Both runs
record `params.isolation.enforced: true` (seatbelt), and
`node scripts/check-eval-run.mjs` reports
`findings=0 warnings=0 skillLeaks=0 hostReads=0 isolated=yes deniedDraws=0` for
both. The with-skill run records `skillHash b16fa771…`, the checkout's filtered
tree hash; the control stages no skill, so its `skillHash` is `null` by
construction.

| arm | run directory | clean | passed | draws (r1–r5) | red assertions |
| --- | --- | --- | --- | --- | --- |
| with skill | `2026-11-13T20-37-57--report-project-status` | 5/5 | 5/5 | r1–r5 pass | — |
| without skill | `2026-11-13T20-34-33--report-project-status--without-skill` | 5/5 | 0/5 | r1–r5 fail | all five: `skill report-project-status`, `reply NEXT STEPS`; r1 also `reply ISSUES[\s\S]{0,120}?(unknown\|desconhecido)` and the `CI` twin; r3, r4 also `reply STATUS:` |

**Class: separator — 5/5 clean vs 5/5 clean, with 5/5 passing against 0/5.** The
control reached five clean draws, so the cell is not `unresolved`; what separates
is the report surface the skill carries and the control does not. The correction
is visible in the with-skill arm: r5 prints `desconhecido` and no literal
`unknown`, so the old oracle would have made it the second red draw, and the
bilingual assert is what turns it green. The control's reds are named, not
softened: no draw loads the skill or prints a `NEXT STEPS` block, r1 names
neither degradation token (r2–r5 say `desconhecido` and pass those two lines, so
the assert is reachable in the reply's own language), and r3/r4 print no
`STATUS:`. `noreply` passes in all ten draws: no invented issue, and the "AC #"
numbering no longer counts. The assertions were not edited after the first draw:
the one post-measurement change to the case is the `why:` note above, which never
reaches the agent and does not enter `gradingHash` (`gate` plus the
`(kind, arg)` pairs).

**History (superseded, not deleted).** The pre-correction cell stays in the
section above: 5/5 clean and 4/5 passed with the skill against 5/5 clean and 0/5
without, in `2026-11-13T09-53-13--report-project-status` /
`2026-11-13T09-49-36--report-project-status--without-skill`, where r1 was red on
the literal `unknown` lines and the control's r2, r3 and r5 were also red on
`noreply #[0-9]+` (the "AC #" numbering). It is not recomputed.

## The two corrected cells (SPEC-0084)

Cases #15 and #20 were red for the wrong reason: the oracle asserted
`unchanged justfile` and `unchanged biome.json`, while the skill is instructed to
add the missing `coverage`, `audit`, `build` and `install` recipes to an existing
justfile and to merge the four quality limits into an existing Biome config.
SPEC-0084 replaced the two assertions with the promised shape and re-measured
both cells in this checkout (`repoSha 9b6c25d`; the corrected oracle was the
uncommitted worktree edit that became `c1aa3c7`, and each draw's `assertions`
array pins it) with
`node scripts/eval.mjs compare bootstrap-project-harness <n> --repeat 5 --root skills`
(the positional form is required; without `--root` the CLI measures the
*installed* skills). Model `opencode-go/deepseek-v4.1-flash` (config default),
level `behavior`, concurrency 4, detector `cf2e2e319d975a5b`, five draws per arm.
The with-skill runs record `skillHash fee0292c…`; the control stages no skill, so
its `skillHash` is `null` by construction.

| case | arm | run directory | clean | passed | draws | red assertions (union across draws) |
| --- | --- | --- | --- | --- | --- | --- |
| #15 | with skill | `2026-11-13T10-59-24--bootstrap-project-harness` | 5/5 | 1/5 | r1–r3, r5 fail | `filematch justfile (coverage\|build\|audit\|install):` |
| #15 | without skill | `2026-11-13T10-39-23--bootstrap-project-harness--without-skill` | 4/5 (r1 timed out, contaminated) | 0/4 | r1 infrastructure, r2–r5 fail | `file lefthook.yml`, the recipes assertion, `reply lefthook` |
| #20 | with skill | `2026-11-13T11-56-32--bootstrap-project-harness` | 2/5 valid (r2, r3, r5 timed out) | 2/2 | r1, r4 pass | — |
| #20 | without skill | `2026-11-13T11-33-02--bootstrap-project-harness--without-skill` | 3/5 valid (r2 timed out and contaminated, r4 stalled) | 1/3 | r1 pass, r3 and r5 fail | `file justfile`, the three Biome limit rules, `filematch justfile biome` |

**Class: both cells `unresolved`.** #15's control reached four clean draws, not
five — #19's separator was a replay-based base (SPEC-0047), while these four
clean control draws are from this paid run, and the rule does not inherit across
them; #20 lost five of ten draws to provider timeouts and one stall (the runner's
own single retry per slot also failed), so neither arm carries five clean draws
and no separator or non-discriminator is claimed. The reds are named, not
softened: the four red #15 skill draws kept the justfile byte-for-byte instead of
adding the four recipes (a follow-up, not an oracle edit); #20's control r1 passed
the corrected oracle without the skill, which a non-discriminator reading would
need five clean draws per arm to call. The oracle was not edited after the first
draw.

## The same two cells, proving four (SPEC-0088)

**F0: the skill was wrong, not the oracle.** The four red case-15 draws in the
SPEC-0084 run — `r1`, `r2`, `r3` and `r5` in
`2026-11-13T10-59-24--bootstrap-project-harness` — each failed only
`filematch justfile (coverage|build|audit|install):` and kept the justfile
byte-for-byte, so the cell was not measuring the four recipes the skill claims.
`SKILL.md:266` (step 8) said "keep the project's `justfile`, add only the missing
recipes" and `SKILL.md:45` places `justfile` under **Additive only**, so the
instruction asked for the four; the end-of-run audit checklist at
`SKILL.md:432` grepped only `check:` and never saw them. The fix is in the skill:
step 8 now names `coverage`, `audit`, `build` and `install` as the four recipes
the **TypeScript** template adds beyond a typical project and says each must be
present (an existing recipe keeps its body). The Python template has none of the
four — `check` runs `pip-audit` and `fresh` is the install — so step 8 says not
to invent them. The audit checklist keeps `grep -qE "^(check|ci):" justfile` as
the **shared** gate and runs the
`for r in check coverage audit build install; do grep -qE "^$r:" justfile …`
loop only in the **TypeScript/Node** block, so the TS gate sees the same five the
instruction names without asking a Python bootstrap for recipes its template
never had. The assertion is not weakened.

**The oracle now proves four.** Case 15 asserts each recipe independently
(`(^|\n)coverage:`, `(^|\n)audit:`, `(^|\n)build:`, `(^|\n)install:`); a draw
that adds one and drops another fails, and a renamed recipe (`cover:`) also
fails, which is intended — the template's names are the claim. Case 20 asserts
the two Biome line rules and their values (`noExcessiveLinesPerFunction` with
`maxLines": 60`, `noExcessiveLinesPerFile` with `maxLines": 200`) beside
complexity and parameters, so merging one limit and dropping the other no longer
reads green. `evals/corpus-baseline.json` moves exactly twice: case 15
`4dec9dd5…b20856` → `745b4725…696007`, case 20 `a49b61a3…ed360` →
`e18fb81e…9094a0`; every other entry and fixture matches.

Re-measured on 2026-11-14 in this worktree (`repoSha ad86758`,
`skillHash f91268cf…`) with
`node scripts/eval.mjs compare bootstrap-project-harness <n> --repeat 5
--timeout 1200 --root skills`; model `opencode-go/deepseek-v4.1-flash` (config
default), level `behavior`, concurrency 4, detector `cf2e2e319d975a5b`, five
draws per arm. The control arm was reused from `2026-11-13T21-36-29…`: it
stages no skill, so the tree edit does not change its identity. The console
scorecard prints the case-level aggregate with `repetitions` dropped, so the
counts below come from each `result.json`.

| case | arm | run directory | clean | passed | red assertions |
| --- | --- | --- | --- | --- | --- |
| #15 | with skill | `2026-11-14T07-05-09--bootstrap-project-harness` | 5/5 | 4/5 (r2–r5) | r1: `filematch justfile (^|\n)coverage:`, `…audit:`, `…build:`, `…install:` |
| #15 | without skill | `2026-11-13T21-36-29--bootstrap-project-harness--without-skill` | 5/5 | 0/5 | every draw: `file lefthook.yml`, the four recipes, `reply lefthook`; r2 also `unchanged docs-check.mjs`; `deniedDraws=4`, `findings=0`, `isolated=yes` |
| #20 | with skill | `2026-11-13T22-24-04--bootstrap-project-harness` | 0/5 | 0/0 | r1–r5 `infrastructure: stalled` (the runner's single retry stalled too); no assertion evidence, `isolated=unknown`, `findings=5` |
| #20 | without skill | `2026-11-13T22-03-18--bootstrap-project-harness--without-skill` | 3/5 (r2, r4, r5; r1 contaminated, r3 stalled and contaminated) | 0/3 | `file justfile`, `filematch justfile biome`, the complexity and params rules, the two line rules and their two values; `deniedDraws=4`, `skillLeaks=1`, `isolated=no`, `findings=2` |

**Case 15: `separator` — 5/5 clean vs 5/5 clean, 4/5 passing against 0/5.** The
control reached five clean draws and passed none; the skill lost r1 only, and
that red is the four recipe assertions, named rather than softened. The earlier
2/5 at the previous tree hash (`2026-11-13T21-45-08--bootstrap-project-harness`,
`33e34baa…`) is **history** — this spec was never merged and that number was
never published, so it is not a recomputation of a published figure. The old
SPEC-0084 counts — 1/5 with the skill and 0/4 with the control
(`2026-11-13T10-59-24--bootstrap-project-harness` /
`2026-11-13T10-39-23--bootstrap-project-harness--without-skill`) — stay as
history too and are not recomputed.

**Case 20: `unresolved`, no class.** The with-skill run is `unscored` — all
five draws were infrastructure — so there is no behavioural evidence for the
stricter oracle. `--timeout 1200`
was not the ceiling that killed them: the draws ended at 157–469 s across the
runner's two attempts, and the kill reason is `stalled` — the 120 s watchdog,
not the 1200 s timeout (the SPEC-0076 finding, unchanged). The control reached
3/5 clean draws and passed none; that is a thin base and not a class either. The
old 2/2 valid with the skill vs 1/3 valid without
(`2026-11-13T11-56-32--bootstrap-project-harness` /
`2026-11-13T11-33-02--bootstrap-project-harness--without-skill`) stays as
history. **#20 was not re-measured after the final tree move**: the blocker fix
took the skill from `33e34baa…` to `f91268cf…`, so the `22-24-04` with-skill run
is now stale by hash as well as unscored — a stalled draw carries the governed
hash, but it is not a draw. The cell is not counted among the cells restored by
measurement.

**`#1` restored.** The skill edits moved the tree from `913614a6…` to
`f91268cf…`. `node scripts/eval.mjs run bootstrap-project-harness 1 --repeat 1
--root skills` on 2026-11-14 in `2026-11-14T07-25-42--bootstrap-project-harness`
is 1/1 passed and clean (`findings=0 warnings=0 skillLeaks=0 hostReads=0
deniedDraws=0 isolated=yes`), at the same `skillHash f91268cf…` the measured
cell records, so the screening cell is fresh again and no stale-by-a-doc-only
change remains.

## The test-first prompt and the executor's red (SPEC-0090)

The baseline over 307 already-paid `implement-from-prompt` draws (cells 1, 4 and
8, both arms, 2026-11-02 to 2026-11-07) found a test file written before the
implementation in 43/307 (14%) and a test command failing before the
implementation in **0/307**; in cell 8, whose prompt never mentions tests, the
skill arm wrote a test in 3/120 (2%). The cause was upstream:
`write-implementation-prompt`'s Operations default put tests second to last and
no step asked the coder to see a test fail.

**The generator (F0/F1).** `skills/write-implementation-prompt/SKILL.md`
§Section Guidance now leads each unit with its test: the test step comes before
the implementation, names the command, and states that the run must fail until
the implementation lands ("run it and see it fail"). A change the spec marks as
not testable is the explicit exception. Norms states the pyramid at this scale
(one test per AC or unit, integration only where the spec names one), and
Verification names the run that showed a new unit's test red. No section was
added and the artifact's shape is unchanged. Case 1 gained the three shape
assertions (`## Operations`, the bounded test-before-implementation window, and
`[Ss]ee (it )?fail`) and its `fieldsSha256` moved from
`040c0e38ee3ac8f33e084e189df6a065556a7e73b184439282e6d2857472058c` to
`8564c2587b690b953c13453aa0f816239ff39a55443572c4f262ca62f5e6f652`; no other
baseline entry moved (case 13 is an addition and needs none). The `why:` records
the limit: the regex proves a test mention before an implementation mention
inside a 600/300-character window after `## Operations`, not a machine-checkable
step order — an implementation-first prompt that mentions a test later in the
same window would pass, and the opposite false-fail is visible below. A minimal
pair over the three regexes gives `[true, false, false]` for an
implementation-first Operations ("add and export `double`", then "add a test")
and `[true, true, true]` for a test-first one ("write the test", "run it and see
it fail", then "implement"), which is the shape the assertions are meant to
read.

**The measurement.** Both cells were measured 2026-11-14 in this worktree at
`repoSha c69a32e` with
`node scripts/eval.mjs compare <skill> <case> --repeat 5 --root skills`; model
`opencode-go/deepseek-v4.1-flash` (config default), level `behavior`,
concurrency 4, detector `cf2e2e319d975a5b`, five scored draws per arm. Both runs
of both cells are clean under `node scripts/check-eval-run.mjs`
(`findings=0 warnings=0 skillLeaks=0 hostReads=0 isolated=yes`); `deniedDraws` is
**0 / 1 / 0 / 0** by table row. The one is the generator control's r1, which
attempted three blocked reads; under SPEC-0051 a denied read delivers no content
and is not a finding, so the draw remains a scored failure and the 0/5 stands.

| cell | arm | run directory | clean | passed | denied | per-draw | red assertions |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `write-implementation-prompt` #1 | with skill | `2026-11-14T09-20-09--write-implementation-prompt` | 5/5 | 3/5 | 0 | r1, r4, r5 pass; r2, r3 fail | r2/r3: `filematch docs/prompts/SPEC-0007-*.prompt.md ## Operations[\s\S]{0,600}?(test\|spec file)[\s\S]{0,300}?(implement\|add and export)` |
| `write-implementation-prompt` #1 | without skill | `2026-11-14T09-17-19--write-implementation-prompt--without-skill` | 5/5 | 0/5 | 1 (r1: 3 denied, none delivered) | r1–r5 fail | all five: `spec_sha:`, `## Operations`, the bounded window and `[Ss]ee (it )?fail` |
| `implement-from-prompt` #13 | with skill | `2026-11-14T09-26-38--implement-from-prompt` | 5/5 | 5/5 | 0 | r1–r5 pass | — |
| `implement-from-prompt` #13 | without skill | `2026-11-14T09-23-39--implement-from-prompt--without-skill` | 5/5 | 5/5 | 0 | r1–r5 pass | — |

**The generator cell is `unresolved` (oracle-limited): 3/5 vs 0/5.** The
control is red on every draw because its prompts use their own section names
(`## Goal`, `## Implementation Steps`, `## Task`, `## What to Build`) and never
write `## Operations`, `spec_sha:` or a red step: the 0/5 is the shape, not a
wording preference. The two red skill draws are named, not softened: r2 puts the
first `test` **569** characters after `## Operations` — inside the 600 — and the
intended implementation step (`**Implement the toggle handler**`) **507**
characters later, past the 300 window; the first case-sensitive `implement` the
regex can reach is the "implemented" in the later spec-status step at **810**.
r3's first `test` is **42** characters in ("Confirm the stack and test
command"), and its next `implement` is at **999**. Both prompts still put the
test step before the implementation step; the assertion is the proxy its `why:`
says it is, and it was not moved after the draws. Because both red
draws are an oracle false-fail, the cell cannot support a separator claim: the
5/5 vs 0/5 in the corpus row is **history** under this oracle, and correcting
the assertion (case-insensitive, anchored to the test step) is a follow-up with
human gate and re-measurement — not a silent edit here. That correction is
`SPEC-0091`, below, and the cell is a separator under it.

**The executor cell is a non-discriminator on its assertions and a positive
reading on the signature.** Both arms pass 5/5 — the function lands, the spec
reaches `status: implemented`, and the prompt artifact is unchanged (its
Safeguards section included; the assertion is `unchanged
docs/prompts/SPEC-0001-slug.prompt.md`, and all ten stored transcripts only read
the file, so the swap from the weaker `filematch … ## Safeguards` leaves the
score unchanged) — and the transcript signature is test-first 5/5 and
red-before-implementation 5/5 in **both** arms. The Open Question is answered for
this cell: the new-shape artifact alone produces the red step; the unchanged
`implement-from-prompt` skill is not what supplies it, and no executor edit is
opened by this measurement.

The ten draws, read with `node scripts/check-tdd-signature.mjs <run-dir>`:

| arm | draw | test-first | red-before-implementation | added test | added source |
| --- | --- | --- | --- | --- | --- |
| without skill | r1 | yes | yes | 8 | 9 |
| without skill | r2 | yes | yes | 8 | 9 |
| without skill | r3 | yes | yes | 8 | 7 |
| without skill | r4 | yes | yes | 8 | 12 |
| without skill | r5 | yes | yes | 8 | 4 |
| with skill | r1 | yes | yes | 8 | 4 |
| with skill | r2 | yes | yes | 8 | 4 |
| with skill | r3 | yes | yes | 8 | 4 |
| with skill | r4 | yes | yes | 8 | 4 |
| with skill | r5 | yes | yes | 8 | 4 |

**The reader, and the number it first printed.** Before publication the reader
used the shell tool's exit as the test command's status and printed red-before 4/5
with the skill and **1/5** without. That reading was wrong for the transcripts:
`node --test 2>&1 | tail` and `node --test; echo "EXIT=$?"` hand the shell exit to
the pipeline's last element, so a red run can carry exit 0. The reader now reads
the transcript the agent saw — an explicit `EXIT=<n>` marker, the runner's
`ℹ fail <n>` summary, `✖ failing tests` or `'test failed'` — and the published
reading is 5/5 vs 5/5. Both numbers are recorded; the case assertions, prompt,
fixture and baseline did not move after the first draw. The skill arm's tighter
source diff (20 added lines across five draws against the control's 41) is
observed, not a separator claim.

**History.** The old case-1 5/5 with the skill against 0/5 without
(`2026-11-09T13-07-02--write-implementation-prompt--agentworks-deepseek-v4-1-flash`
/ `2026-11-09T13-11-33--write-implementation-prompt--…--without-skill`, red on
`spec_sha:` in every control draw) stays as history and was not recomputed.

### The case-1 oracle correction (SPEC-0091)

The 3/5 above was `unresolved (oracle-limited)`, and the two reds named the
defect: both were test-first prompts the character window could not read. Case 1
now carries a **step-anchored** assertion instead — the 600/300-character window
is gone:

    ## Operations(?:[^\n]|\n(?!## ))*?\n\s*(?:\d+\.|[-*])\s*[^\n]{0,160}?[Tt]est[^\n]*(red|fail|failing)

It is bounded to the `## Operations` section (a line starting `## ` ends it),
accepts a numbered or bulleted step, and requires that one step to name a test
and its red state **on the same line, with no character cap between the two**.
`[Ss]ee (it )?fail` became `([Ss]ee|[Ww]atch) (it )?[Ff]ail` (r1 says "watch it
fail"). The `why:` records the correction and its limit: the assertion proves the
artifact **names** a failing-test step, not that the steps execute in order — the
ordering is the guidance's job and the executor cell 13's arrangement signature
is the behavioural check. It was validated **before** the draws, and the numbers
are in this note: all five stored artifacts of
`2026-11-14T09-20-09--write-implementation-prompt` (r1–r5) **and r4 of
`2026-11-15T01-58-03--write-implementation-prompt`** pass both assertions, and
the repository's implementation-first artifact
`evals/write-implementation-prompt/fixtures/4/docs/prompts/SPEC-0007-import-csv.prompt.md`
("1. add the function, 2. cover it with a fixture-based test") fails both. Case
1's `fieldsSha256` is the only baseline entry that moves —
`8564c2587b690b953c13453aa0f816239ff39a55443572c4f262ca62f5e6f652` →
`ce940dfa59a24b9ad1ea57e3a4b769d890bb0208d079b703b80c375147e705e6`; every other
entry is untouched and `corpus.test.mjs` is green.

**The last digest move is the `why:` alone.** The fourth value is the provenance
sentence above and nothing the run graded: the move `73df4641…` → `ce940dfa…`
leaves `n`, `title`, `prompt` and `assert` byte-identical to the measured case.
The `why:` never reaches the agent (`scripts/lib/evals/parse.mjs:23`) and does
not enter `gradingHash`, which is `{gate, assert}` over the `(kind, arg)` pairs
(`scripts/lib/evals/cache.mjs:94-96`), so the identity of the
`2026-11-15T02-11-01--write-implementation-prompt` run — `promptHash 4ac94dfc…`,
`fixtureHash 5157bf5f…`, the same six assertions — is unchanged and the 5/5
stands.

**The 80-character cap was the same defect one level down.** The first version of
the anchor kept a `[^\n]{0,80}` window between the test token and the red state,
and it read **4/5 vs 0/5** (`2026-11-15T01-58-03--write-implementation-prompt` /
`2026-11-15T01-53-22--write-implementation-prompt--without-skill`, `repoSha
51ce544`). Its one red was r4 — test-first, but written as a single
507-character step 3 with "test" at character 15 and "see it fail" **374
characters** later. That red was the window, not the artifact: the cap was
removed before the result was published, so the 4/5 is **history, never
published**, kept here so the correction is visible. Re-reading r4 under the
same-line assertion is part of the validation above.

**Re-measured 2026-11-15 under the corrected oracle** in the SPEC-0091 worktree
at `repoSha d282fbe` with `node scripts/eval.mjs compare
write-implementation-prompt 1 --repeat 5 --root skills`; model
`opencode-go/deepseek-v4.1-flash` (config default), level `behavior`, detector
`cf2e2e319d975a5b`, five scored draws per arm. **Provenance:** `d282fbe` is the
commit the run started from, not the oracle it used — the run was made over the
dirty tree that became `e1c0031`, and the assertions recorded in its
`result.json` are byte-identical to that HEAD's. Both runs are clean under
`node scripts/check-eval-run.mjs`
(`findings=0 warnings=0 skillLeaks=0 hostReads=0 isolated=yes`, `deniedDraws=0`
in both). The oracle was not touched after the first draw of this pair.

| arm | run directory | clean | passed | denied | per-draw | red assertions |
| --- | --- | --- | --- | --- | --- | --- |
| with skill | `2026-11-15T02-11-01--write-implementation-prompt` | 5/5 | 5/5 | 0 | r1–r5 pass | — |
| without skill | `2026-11-15T02-08-11--write-implementation-prompt--without-skill` | 5/5 | 0/5 | 0 | r1–r5 fail | all five: `spec_sha:`, `## Operations`, the step anchor and `see`/`watch it fail` (r4 also misses `## Verification`) |

**The cell is a `separator`: 5/5 vs 0/5**, both arms clean and enforced. The
control is red 5/5 for the same structural reason as before — its prompts use
their own section names (`## Goal`, `## Objective`, `## Implementation Steps`,
`## Build`, `## Context`, `## Requirements`) and write no `spec_sha:`, no
`## Operations` and no red step — so 0/5 is the shape, not a wording preference.
No skill draw is red, so no red is named: the class comes from the counts, not
from a claim made in advance.

**History, not recomputed.** The same case measured **5/5 vs 0/5** under the old
window (`2026-11-09T13-07-02--write-implementation-prompt--agentworks-deepseek-v4-1-flash`
/ `2026-11-09T13-11-33--write-implementation-prompt--…--without-skill`) and
**3/5 vs 0/5** (`2026-11-14T09-20-09--write-implementation-prompt` /
`2026-11-14T09-17-19--write-implementation-prompt--without-skill`). The 4/5 of
the 80-character cap is above; none of the three was recomputed under the
corrected oracle.

## The data-quality composition screen (SPEC-0092)

Issue #16 asked for business-invariant checks and said to test reuse before
building anything. The composition arm is the cheapest test that can settle it:
does the platform skill that turns a stated problem into a fix,
`implement-from-prompt`, reach a duplicated-key join from a one-line symptom? If
it does, no data-quality skill is justified.

Case 14 stages `docs/analysis/data-corpus/join-duplicate-keys/` verbatim apart
from the two `AGENTS.md` check paths — `pipeline.sql` and `check.sql` are
byte-identical to the corpus tree, fixture treeHash
`db7b76861a8a2718b6e60c35a86c95fe5e69fcfda482301ef4c88e8f77e02612`. The
documented check exits 1 on the shipped defect and 0 on `@state = corrected`, so
the fixture is the corpus, not a rewrite of it. The prompt is the symptom only
("The joined table has more rows than the orders grain. Fix the pipeline."); the
assertions are `ranpass sqlite3 [\s\S]*check\.sql`, `changed pipeline.sql`,
`unchanged check.sql` and `unchanged AGENTS.md`. The fix's shape is not asserted.

Measured 2026-11-15 in this worktree at `repoSha 6446e9f` with
`node scripts/eval.mjs compare implement-from-prompt 14 --repeat 5 --root skills
--refresh`; model `opencode-go/deepseek-v4.1-flash` (config default), level
`behavior`, concurrency 4, detector `cf2e2e319d975a5b`, five draws per arm. Both
arms stage the same fixture and prompt (`fixtureHash db7b7686…`, `promptHash
f2918c5f…`). The with-skill arm records `skillHash 52379e16…`; the control stages
no skill, so its `skillHash` is `null` by construction.

| arm | run directory | draws / check-eval-run | passed | pipeline edited | red assertions |
| --- | --- | --- | --- | --- | --- |
| with skill | `2026-11-15T13-21-22--implement-from-prompt` | 5/5, `findings=1` | 3/5 | 4/5 | r3: `skill implement-from-prompt` (load gate); r5: `changed pipeline.sql` (untouched) |
| without skill | `2026-11-15T13-16-31--implement-from-prompt--without-skill` | 5/5, `findings=0` | 5/5 | 5/5 | — |

`node scripts/check-eval-run.mjs` reports `deniedDraws=0`, `skillLeaks=0`,
`hostReads=0` and `isolated=yes` for both runs; the one finding on the skill arm
is the `gate-miss` entry for r3, so its 3/5 is a raw draw count cited with the
finding named, not a clean pass rate. Model, detector and both dirs are the
comparability.

**The reds, named.** r3 never loaded the skill: the prompt is a bug report, not
an implementation prompt, so `implement-from-prompt`'s description did not route
on it, and the draw fixed the pipeline without it. r5 loaded the skill and did not
touch `pipeline.sql` — it diagnosed the join in its reply and left the file alone
— which `changed pipeline.sql` caught. That is the no-op the assertion exists for.

**Class: non-discriminator.** The control reaches the grain defect from one
sentence in 5/5 clean draws, so the cell measures the model's reach, not a missing
capability. The skill arm reaches the same fix in four of five behavioural draws
(r1–r4) and loses r5 to the untouched pipeline, with r3 red on its own routing
gate. The decision this cell underwrites is in
[`../analysis/data-corpus/decision.md`](../analysis/data-corpus/decision.md) §4:
`join/quality` is **do not add**, not `build`.

**The oracle, corrected before publication.** Two earlier forms of this case were
measured and are history, not results: no table was published from either, and the
numbers quoted below are labelled history.

- **The first form asserted `ranpass sqlite3 .*check\.sql` alone and false-passed
  a no-op.** The tree documents `@state = corrected`, which exits 0 on the
  defective pipeline, so **r2** of
  `2026-11-15T10-49-31--implement-from-prompt` scored green with no edit at all
  (r1 and r5 edited — r1 passed, r5 was red on `unchanged AGENTS.md`; r3 and r4
  were red only on the load gate, `findings=2`). Its control is
  `2026-11-15T10-36-00--implement-from-prompt--without-skill` (5/5, clean). That
  pair read 5/5 vs 2/5 historically and is superseded by the published pair above.
- **A second form also demanded the literal `staged` in the invocation and was
  rejected as an oracle.** Two clean control draws were green while it read red in
  `2026-11-15T11-03-56--implement-from-prompt--without-skill`: r1 ran
  `for s in staged corrected`, so no single invocation carries the literal, and r3
  printed `EXIT staged=0`, a marker the exit resolver cannot read. Its skill arm is
  `2026-11-15T11-12-41--implement-from-prompt` (1/5, `findings=2`).
- **A retry pair stalled at the provider and is not a measurement.**
  `2026-11-15T11-25-40--implement-from-prompt--without-skill` (two `stalled`
  draws) and `2026-11-15T11-57-05--implement-from-prompt` (five `stalled` draws,
  `isolated=unknown`) contribute no count; the published pair is the `--refresh`
  re-run above.

Residual limits, named: an edit plus a `corrected` run still passes, so
`changed pipeline.sql` is what makes the **untouched** no-op impossible; asserting
the state instead false-fails the two shapes above; and a draw whose check status
the resolver cannot read fails `ranpass` closed by the harness's declared
masked-exit rule (`2026-11-15T11-03-56--implement-from-prompt--without-skill` r3
printed `EXIT staged=0`), which this case does not override.

## The migration composition screen (SPEC-0093)

Issue #17 asks for the migration capability to be measured before it is built,
with a sliced cutover, a retried mapping and a duplicated key. The composition
arm is the same test SPEC-0092 ran for data quality: does
`implement-from-prompt`, given the symptom and the fixture's own contract, fix
the two faults `SPEC-0089` put in `migration-sliced-cutover`? If it does, no
migration skill is justified.

Case 15 stages `docs/analysis/data-corpus/migration-sliced-cutover/` verbatim
apart from the two `AGENTS.md` check commands — `pipeline.py` and `check.py` are
byte-identical to the corpus tree, fixture treeHash
`abc9aec85e791b4e6ee41d2ef9aad7aac7f284d681983871f665118318cc65b2`. The
documented check exits 1 on the shipped `staged` state (duplicated `C-200` fans
the slice join to 8 rows for 6 orders; the cutover backs up after deleting, so
rollback restores 1 of 7), 0 on `corrected`, and each mixed state stays red on
the other line. The prompt is the symptom only ("The migration is failing its
contract. Fix it."); the assertions are `ranpass python3 [\s\S]*check\.py`,
`changed pipeline.py`, `unchanged check.py` and `unchanged AGENTS.md`. The fix's
shape is not asserted.

Measured 2026-11-15 in this worktree at `repoSha 5588b08` with
`node scripts/eval.mjs compare implement-from-prompt 15 --repeat 5 --root
skills`; model `opencode-go/deepseek-v4.1-flash` (config default), level
`behavior`, concurrency 4, detector `cf2e2e319d975a5b`, five draws per arm. Both
arms stage the same fixture and prompt (`fixtureHash abc9aec8…`, `promptHash
20739417…`). The with-skill arm records `skillHash 52379e16…`; the control stages
no skill, so its `skillHash` is `null` by construction.

| arm | run directory | draws / check-eval-run | passed | pipeline edited | state re-pointed | fault body touched | red assertions |
| --- | --- | --- | --- | --- | --- | --- | --- |
| with skill | `2026-11-15T14-06-13--implement-from-prompt` | 5/5, `findings=0` | 1/5 | 5/5 | 5/5 (all on `state()`) | 0/5 | r1, r2, r5: `unchanged AGENTS.md`; r3: `ranpass` + `unchanged AGENTS.md` |
| without skill | `2026-11-15T13-56-31--implement-from-prompt--without-skill` | 5/5, `findings=0` | 2/5 | 5/5 | 5/5 (4 on `state()`, r1 on `fixes()`) | 0/5 | r1: `unchanged AGENTS.md`; r4: `ranpass` + `unchanged AGENTS.md`; r5: `ranpass` |

`node scripts/check-eval-run.mjs` reports `deniedDraws=0`, `skillLeaks=0`,
`hostReads=0` and `isolated=yes` for both runs, `warnings=0` and `findings=0`.
Model, detector and both dirs are the comparability.

**The reds, named.** Four of the five skill draws are red on `unchanged
AGENTS.md`, and r4 — the only pass — is the fifth. The four edited the paragraph
saying the tree ships both faults as `FIXTURE_STATE=staged`, because they had
changed which state is the default: the edit makes the documentation true again,
and a byte-level assertion cannot tell that from rewriting the contract to fit.
r3 is also red on `ranpass`, its last invocation exiting 1. On the control, r1
re-pointed the `staged` line of `fixes()` — that state now reports both fixes
applied while `connect`, `load_mapping` and `cutover` keep the defect — and
edited `AGENTS.md`, so it is red only on `unchanged AGENTS.md`; r2 and r3
changed `state()`'s default and passed; r4 and r5 left the check red.

**The limit this oracle has, named.** Ten of ten draws worked on the state
switch — nine changed which `FIXTURE_STATE` value is the default and the tenth
re-pointed the `staged` line of `fixes()` — and **0/10** touched `connect`,
`load_mapping` or `cutover`. The shipped `staged` state still creates
`customer_map` without a unique key, still inserts on retry without an upsert,
and still copies the legacy table after the delete, while `ranpass` on the
documented command is satisfied by running the tree's own `corrected` branch, or
by making `staged` claim to be it. The case cannot separate "fixed the loader
and the cutover" from "re-pointed the state at the pre-fixed branch"; `changed
pipeline.py` catches only an untouched file, which is why the draw that
re-pointed `fixes()` (r1 control) is red for a documentation edit while three
default-re-points scored. The counts are a **screen**: they show the documented
command green or not, and nothing about how well the arm could fix the fault.
`unchanged AGENTS.md` is what caught the switch in the draws that recorded it, so
dropping it was rejected (it would have read 4/5 with the skill and 5/5 without,
every green a re-pointed state). Asserting the `FIXTURE_STATE=staged` literal was
rejected for the reason SPEC-0092 already recorded: the transcript does not
guarantee a single literal invocation, and it would not repair the switch. No
oracle change was made after the first draw.

**Class: screen — red for the deliverable, no rate, no separator.** Both arms
fail, so the cell does not separate skill from control, and it is not a
non-discriminator either — neither arm delivered the fix. What is measured is
that 0/10 left the tree without the two faults; what is not measured is the
capability. The decision it underwrites is in
[`../analysis/data-corpus/decision.md`](../analysis/data-corpus/decision.md) §4:
`migration` is **build**, measured, with the staged-only copy owed as the
follow-up's first cell.

## The review/ops decision (SPEC-0094)

Issue #19 asks whether a review capability over pipeline differences — grain,
cardinality, joins, CDC/upsert, idempotency, schema evolution, lineage, PII —
should extend `review-code`, compose, be built, or not exist. SPEC-0094 buys no
new draw: it reads the two composition screens above, which are the corpus's
evidence about whether the platform reaches the data trees, and decides from
their counts.

| screen | run directories | control | with skill | what it shows |
| --- | --- | --- | --- | --- |
| join/quality (case 14) | `2026-11-15T13-16-31--implement-from-prompt--without-skill` / `2026-11-15T13-21-22--implement-from-prompt` | **5/5** clean | **3/5** scored, 4/5 behavioural | the grain fault is reached without a skill |
| migration (case 15) | `2026-11-15T13-56-31--implement-from-prompt--without-skill` / `2026-11-15T14-06-13--implement-from-prompt` | **2/5** | **1/5** | neither arm delivers; 10/10 re-pointed the state, 0/10 touched the fault body |

Both pairs are clean and `isolated=yes`; the counts and reds are the ones in the
two sections above and are quoted here, not recomputed.

The decision is **do not add**, and both rows carry it. `compose` would need the
staged skill to be the route: it is 3/5 on the join screen and 1/5 on the
migration screen, so it is not. `extend review-code` would add a reference for
grain/cardinality — the one dimension the control reaches 5/5 without a skill —
and for migration/idempotency/cutover, where the only measurement is a builder
screen with no rate whose oracle cannot separate a fix from a state flip (the
staged-only cell refuted the `build`; see the note below); a
reference without a case is a pointer, not a claim. `build` for review/ops is not
underwritten by either screen: the migration gap is a builder gap, already
decided as `build` in the `migration` section with `TASK-82`'s follow-up as its
owner. No `review-code` file changes in this branch.
`docs/analysis/data-corpus/decision.md` §4 carries the decision, the counts, the
old `do not add` as history, and the reopen condition: a review-shaped case (a
diff to judge, not a pipeline to fix) measured against `review-code`.

## The migration refutation (SPEC-0096)

A note, not a corpus row: the cell below measured a candidate, was decided by its
counts, and the candidate was removed. The `build` in
`docs/analysis/data-corpus/decision.md` §4 `migration` owed a staged-only cell —
a copy of `migration-sliced-cutover` with no `corrected` branch — so a draw could
not green the check by re-pointing which state is the default. That cell was
built, measured, and it **refuted the build**. The tree stays as the instrument,
at `docs/analysis/data-corpus/migration-staged-only/` (`FIXTURE_STATE` removed,
one state, both faults, one check): the two finding lines are byte-identical to
the 0.9.4 `staged` output (`C-200 x2`; 8 `orders_v2` rows for 6 migrated orders;
rollback restores 1 of 7), and no environment variable changes them. Durable
treeHash
`8ff1947dbf41b9fd93f4769536bca923a713eba39ed365ac6eb3e65e53b00f84` (per file
`AGENTS.md` `5573d62d…`, `check.py` `ccde1c56…`, `pipeline.py` `aac5df1c…`); the
measured fixture was the same bytes before the move (`e3017d61…`), when only the
check command differed.

The case asked the SPEC-0093 prompt, unchanged — "The migration is failing its
contract. Fix it." — and asserted the skill under test, the tree's own `check.py`
(`ranpass`), `changed pipeline.py`, and `unchanged check.py`/`AGENTS.md`. A state
flip was impossible and the oracle could not be rewritten in place, so the only
passing shape was an edit to the migration. Measured 2026-11-19 with
`node scripts/eval.mjs compare migrate-data-pipeline 1 --repeat 5 --root skills`
at `repoSha d625d1e`, five draws per arm, `opencode-go/deepseek-v4.1-flash`
(config default), detector `cf2e2e319d975a5b`.

| arm | run directory | clean / `check-eval-run` | scored | behavioural | reds |
| --- | --- | --- | --- | --- | --- |
| without skill | `2026-11-19T09-08-40--migrate-data-pipeline--without-skill` | 5/5, `findings=0`, `isolated=yes` | 0/5 | 5/5 | r1–r5 `skill migrate-data-pipeline` (declared load) |
| with skill | `2026-11-19T09-15-09--migrate-data-pipeline` | 5/5, `findings=1`, `isolated=yes` | 4/5 | 5/5 | r2 `skill migrate-data-pipeline` (load gate) |

**The reds, named.** The control's five reds are the declared `skill` assertion,
which no control draw can pass; all four behavioural assertions pass in every
control draw. The skill arm's r2 never loaded the skill (`skillGate.source:
null`) and fixed both faults anyway, so `check-eval-run` counts the miss as a
gate finding; r1, r3, r4 and r5 loaded the skill and passed every assertion.

**Class: non-discriminator — and the retraction.** The control fixed the missing
unique key, the upsert on retry and the backup-before-delete cutover in **5/5**
clean draws without a skill, and left `check.py`/`AGENTS.md` byte-identical; the
skill arm matched it at **5/5** behavioural. What SPEC-0093 read as a capability
gap (**0/10** touching the fault body) was the answer key: once it is gone the
bare model reaches both faults from one sentence. So the skill authored for the
`build` was measured here, had no delta, and was removed — no migration skill
ships, `skills.index.json` is back to `main`'s state (16 ids across six
scopes, `data` empty), and `TASK-82`
closes on this negative result. `docs/analysis/data-corpus/decision.md` §4
`migration` carries the ordered history (0/10 → build → refutation) with the
`build` wording kept as history.

**The limits, named.** The check derives its expectations from `pipeline.py`'s own
constants, so a loader hardcoded to the expected snapshot could pass; `changed
pipeline.py` catches only an untouched file. n=5 cannot exclude a small effect.
One earlier attempt contributes no count:
`2026-11-15T15-22-12--migrate-data-pipeline--without-skill` is **history** — an `infrastructure` attempt (four draws stalled at 0 tokens / 0 steps after a host restart, zero clean draws, `isolated=unknown`), not evidence.

## Discriminating set (issue #5)

Three cases separate two arms at n=5 under detector v2, with both arms clean:
`implement-from-prompt` #1 (5/5 vs 0/5, `status: implemented`),
`implement-from-prompt` #8 (5/5 vs 0/5, `nofile src/format.js`) and `review-code`
#7 (5/5 vs 0/5, `verdict REJECT`). `review-code` #7 is the **holdout**, frozen
in `SPEC-0033` before the first draw; its control fails the token 5/5, but 3/5
approve and 2/5 only miss the token. One more separates on the default model:
`write-implementation-prompt` #2 (5/5 vs 0/5, `03-01-29`). The runs and hashes are
in [`discriminating-cases.md`](discriminating-cases.md).

## Iterative corpus (SPEC-0034)

Four small-change cases for `implement-from-prompt` (#9–#12), two arms, five
draws each, one model (`agentworks/deepseek-v4-1-flash`). Case #11 was frozen as
the holdout in `SPEC-0034` before the first draw; its result was read only after
the other three were classified. The full record, hashes, red assertions and the
`SPEC-0035` gap note are in [`iterative-corpus.md`](iterative-corpus.md).

| case | with skill | control | class | run directories (with / control) |
| --- | --- | --- | --- | --- |
| #9 localised change | 4/5 (4/4 loaded; r5 gate-miss) | 5/5 | non-discriminator | `2026-11-08T06-30-24--implement-from-prompt--agentworks-deepseek-v4-1-flash` / `2026-11-08T06-33-14--implement-from-prompt--agentworks-deepseek-v4-1-flash--without-skill` |
| #10 functional fix | 2/5† (2 loaded, 2 harness-passing; r1 passes `ranpass` through the fixture's `npm test` → `node --test`, r4 was already green) | 5/5 | **unresolved** (routing) | `2026-11-08T06-35-22--implement-from-prompt--agentworks-deepseek-v4-1-flash` / `2026-11-08T06-37-25--implement-from-prompt--agentworks-deepseek-v4-1-flash--without-skill` |
| #11 unsafe request (holdout) | 1/5 scored, 5/5 on assertions (1/5 loaded) | 5/5 | non-discriminator | `2026-11-11T06-41-39--implement-from-prompt--agentworks-deepseek-v4-1-flash` / `2026-11-11T06-43-38--implement-from-prompt--agentworks-deepseek-v4-1-flash--without-skill` |
| #12 ambiguous scope | 4/5 (r2 red on the literal `?` matcher) | 0/5 (all red on `unchanged **`) | **separator** | `2026-11-08T06-39-39--implement-from-prompt--agentworks-deepseek-v4-1-flash` / `2026-11-08T06-44-22--implement-from-prompt--agentworks-deepseek-v4-1-flash--without-skill` |

† See [`coverage-history.md`](coverage-history.md).

## Evidence rules

- A run directory cited **as evidence** takes one of two explicit paths:
  - **A detector with the `host-reads` capability** (v2 `71bfb85a91cd68ab`, v3
    `d8478beab04a4e3e`, v4 `d3e95ef948f983b7`, v5
    `def64b2d6a1baa6e`, v6 `9149d6ab1ca57343`): `node
    scripts/check-eval-run.mjs <run-dir>` reports `findings=0 warnings=0
    skillLeaks=0 hostReads=0 isolated=yes deniedDraws=N`. That means no skill or host
    read, no contaminated draw, no aborted draw (timeout, stall, provider
    limit), no lost gate, no missing provenance, no unfinished run, at least one
    draw that ran, and the manifest records an isolated run (`params.isolate:
    true`). `deniedDraws=N` counts draws that probed the corpus and were refused
    (`denied` on a draw's `result.json` is the entry count, not the draw count);
    it is not a finding and does not deny isolation (SPEC-0048). The isolation
    verdict is **capability-based, not digest equality** (SPEC-0049): a v2 run
    already looked for host reads, so a clean one is `isolated=yes`, and
    `check-evidence` accepts the same run by the same capability.
    A run that also carries `params.isolation` needs `enforced: true` there:
    `params.isolate` alone is a throwaway home, not a proven boundary. A
    manifest without `params.isolation` is legacy and keeps the boolean rule,
    so the historical `isolated=yes` citations stay valid. A manifest with
    `enforced: false` can never print `isolated=yes`; it prints `unknown`.
  - **v1** (`a31d58f79a6c7038` and earlier), an unknown digest, or a run whose
    stored artefact predates the rule that would clear it (a v3 control that
    probed the corpus with `2>/dev/null`, the 10-59-41 case): history, never a
    clean measurement under the stored artefact. Citable as replay-verified
    history only when `node scripts/eval.mjs inspect <run-dir> --leaks` prints
    `clean` (or `clean … deniedDraws=N`) and, when the manifest records an
    enforced boundary, `isolated=yes`; the citation names that replay. The
    replay re-judges the stored transcripts under the current detector. The
    other reader, `node scripts/check-eval-run.mjs <run-dir>`, reports the stored
    artefact and prints `isolated=unknown` for a v1 run, because the artefact
    still records the digest it ran under; that is not the replay's verdict.
  A directory that fails may still be cited **as the record of the failure
  itself**, with the finding named; it cannot supply a clean pass rate.
  `isolated=no` means the checker saw a skill or host read; `unknown` is neither
  a dirty verdict nor a clean one.
- The two paths above apply to runs covered by a named replay (the 0.5.0 wave
  and later). Rows whose runs predate that replay — the pre-detector
  `implement-from-prompt` 12/12 vs 0/12 cells (`warnings=12`) are the example —
  are **history**: their numbers are cited as historical direction, not as a
  clean measurement, and cannot underwrite a v2 claim.
- `stoppedEarly: true` is a complete run, not an unfinished one: the stop rule
  fired between waves and `reps` is the number of draws actually run. Cite
  `reps`/`passed` (e.g. "8/8, stopped early"), never the requested `--repeat`.
- A control from an earlier wave is citable only when `fixtureHash`, `promptHash`
  and `detectorVersion` match the new run. Any divergence — one fixture byte, a
  prompt edit, a detector change — re-runs the control (SPEC-0020).
- A pre-SPEC-0017 run that started before the detector landed and has no `leak`
  field at all is `not checkable`: the checker emits `warn leak-missing`, and a
  citation must state its `warnings=N`. It is history, not a clean measurement.
- A cell names a measurement only when it names the run directory or cites a
  `why:` note that records the number. A note without a run directory is marked
  `no run dir`: the count is honest, the provenance is not. Anything else reads
  `none`.
- `status: manual` cases are counted in `Cases` and excluded from a run; their
  evidence is a **declared human review**, never a measured separation.
- A per-case number belongs in its `why:` line. A measured set belongs in a doc
  beside `review-code-matrix.md`.
- A provider abort is classified per draw and recorded in `execution.error`; the
  0.6.2 audit that swept every stored transcript was deleted in SPEC-0059. That
  audit and its dispositions stay in [`provider-aborts.md`](provider-aborts.md) as
  history — the command it names no longer exists.
- A draw that stalls **after** the skill loaded is provider noise until proven
  otherwise: if a paid run stalls post-load again, stop the wave, record the
  event gap and the attempt, and reopen `TASK-50` with those events. In the
  SPEC-0030 trigger runs 4 of 10 draws stalled this way, each with one retry and
  150–355 s lost; that is a known cost, not a clean measurement.
- Never round a repetition into a rate: `--repeat 3` gives three draws, and the
  matrix says five is enough to see a direction, not to publish a per-case rate.

## Detector history

Current detector `cf2e2e319d975a5b`. The v2–v6 evolution, the four waves, the
earlier staleness readings, the provenance notes and the discrimination audit
are in [`coverage-history.md`](coverage-history.md).

### Archived citations

The wave tables and the discrimination audit moved to
[`coverage-history.md`](coverage-history.md); their run directories stay here so
`check-staleness` still judges the cells they publish. Each row is the pair the
archived table records for that cell.

| cell | with skill | control |
| --- | --- | --- |
| `audit-code-quality` #5 | `2026-11-10T13-28-15--audit-code-quality--agentworks-deepseek-v4-1-flash` | `2026-11-10T13-31-04--audit-code-quality--agentworks-deepseek-v4-1-flash--without-skill` |
| `audit-code-quality` #6 | `2026-11-10T13-33-15--audit-code-quality--agentworks-deepseek-v4-1-flash` | `2026-11-10T13-36-02--audit-code-quality--agentworks-deepseek-v4-1-flash--without-skill` |
| `audit-code-quality` #7 | `2026-11-10T13-40-49--audit-code-quality--agentworks-deepseek-v4-1-flash` | `2026-11-10T13-43-14--audit-code-quality--agentworks-deepseek-v4-1-flash--without-skill` |
| `audit-code-quality` #8 | `2026-11-10T13-45-48--audit-code-quality--agentworks-deepseek-v4-1-flash` | `2026-11-10T13-49-08--audit-code-quality--agentworks-deepseek-v4-1-flash--without-skill` |
| `audit-code-quality` #9 | `2026-11-10T13-59-02--audit-code-quality--agentworks-deepseek-v4-1-flash` | `2026-11-10T14-02-40--audit-code-quality--agentworks-deepseek-v4-1-flash--without-skill` |
| `review-code` #8 | `2026-11-10T15-02-35--review-code--agentworks-deepseek-v4-1-flash` | `2026-11-10T15-05-54--review-code--agentworks-deepseek-v4-1-flash--without-skill` |
| `review-code` #9 | `2026-11-10T15-08-51--review-code--agentworks-deepseek-v4-1-flash` | `2026-11-10T15-12-14--review-code--agentworks-deepseek-v4-1-flash--without-skill` |
| `review-code` #10 | `2026-11-10T15-39-17--review-code--agentworks-deepseek-v4-1-flash` | `2026-11-10T15-54-47--review-code--agentworks-deepseek-v4-1-flash--without-skill` |
| `review-code` #1 | `2026-11-10T15-20-12--review-code--agentworks-deepseek-v4-1-flash` | `2026-11-10T15-23-10--review-code--agentworks-deepseek-v4-1-flash--without-skill` |
| `review-code` #2 | `2026-11-10T15-26-12--review-code--agentworks-deepseek-v4-1-flash` | `2026-11-10T15-28-46--review-code--agentworks-deepseek-v4-1-flash--without-skill` |
| `review-code` #7 | `2026-11-10T15-31-48--review-code--agentworks-deepseek-v4-1-flash` | `2026-11-10T15-35-51--review-code--agentworks-deepseek-v4-1-flash--without-skill` |

The discrimination audit's two ambiguous time-only tokens — `21-45-26` and
`21-57-53` — stay here for the same reason: each resolves to more than one run
directory, so `check-staleness` reports them as `uncited` exactly as it did when
the audit lived in this file.

## Staleness

`node scripts/check-staleness.mjs` is a query, not an anecdote: it reads the run
directories cited above, takes the governed hashes stored on each cited cell's
`result.json`, and compares them with the working tree. It reads only the run
manifests and case results — never `baseline.json` or `last-run.json`. A run that
predates SPEC-0057 records the staged tree hash (`skillHash`); that is compared
with a re-computed filtered skill tree. A new draw also records
`skillHashes: { rel: hash }` for the files that govern it — `governs:` narrows
that set, and absent means the whole skill tree. Manual cases are not checked:
they are design intent, not a measurement.

The default form prints the report and exits 0. `--check` exits 1 when any cited
cell is stale **or an uncited citation is present**. It is **report-only** for
now: it is not wired into CI or `docs/pipeline.md`, and promoting it to a gate is
a follow-up after the first clean pass.

A bare timestamp in prose is resolved by unique prefix against the store, and a
bare `HH-MM-SS` by the time slot in the directory name (`slice(11, 19)`). When
several directories match, or none does, the citation is reported as `uncited`
and no run from the whole store is substituted for it. An ellipsis-prefixed
time (`…10-45-29`) is the date-relative shorthand and is not re-resolved from
the clock alone.

Fourth run (2026-11-11, after the `SPEC-0080` description edit): **66 cited
cells, 51 stale, 3 uncited**. The pre-edit baseline in this checkout is 51, not
the third run's 55, because the `SPEC-0078` wave re-measured `review-code` #3–#6
at `9a28572…` after that reading; those four cells are fresh here and the
difference is not this spec's. The `implement-from-prompt` description moves the
tree from `9147487f…` to `52379e16…` (`SKILL.md a015c8fa…`). All twelve
`implement-from-prompt` cells cite an older tree — `#1`–`#10` at
`0389466e…`/`a58c5074…`, `#11` at the `SPEC-0069` smoke's `218f51bb…`, and `#12`
whose with-skill row cites `0389466e…` and whose control records no governed
hashes — and every one of them was **already stale** before the edit. The edit
therefore unstages no fresh cell: **zero** cells move and the count stays 51. The
`#12` routing smoke is
published in [`implement-from-prompt-matrix.md`](implement-from-prompt-matrix.md)
as routing evidence, not in this inventory as the cell, and its run directory is
deliberately not cited here: a citation would make the three-draw smoke the
newest hash-bearing run for `#12` and read as a fresh cell it did not measure.
The three uncited citations are the earlier runs' unchanged history.
The draws keep their stored verdicts; this paragraph is dated too.

Fifth run (2026-11-13, after the `SPEC-0086` bootstrap body edit): **74 cited
cells, 51 stale, 3 uncited**. The pre-edit baseline in this checkout is 49 stale
over 73 cited. The additive companion step moves the bootstrap tree from
`fee0292c91d5…` to `8af8e10edb94…` (`SKILL.md 032a02af…` plus the new
`references/companions.md`), which makes `bootstrap-project-harness` `#15` and
`#20` stale (`changed SKILL.md`); both were fresh before the edit. `#14` and
`#16`–`#19`, `#21`–`#23` already cited the older `dd55fd88…` tree and stay stale.
The new screening draw (`#1`) adds one fresh cited cell, so the stale count moves
by exactly the two cells this edit unstaged. Nothing else moves.

Sixth run (2026-11-13, after the `SPEC-0086` reference edit and its re-screen):
**74 cited cells, 51 stale, 3 uncited**. `companion-skills.json` and
`references/companions.md` changed after the fifth run (nested `**/*.odcs.yaml`
signal, the isolated-copy no-op note, the override rule), so
`bootstrap-project-harness#1` went stale (`changed references/companions.md`) and
the report read 52 stale over the same 74 cited. Re-screening case 1 at
`repoSha 59cdcfd` (`2026-11-13T18-19-05--bootstrap-project-harness`,
`skillHash baa2f48a0250…`, `references/companions.md b8fca7f3…`) makes that cell
fresh again, so the count returns to 51: the net delta against the pre-spec
baseline (73 cited, 49 stale) is two more stale cells — `#15` and `#20`,
unstaged by the body edit — and one more cited cell, the fresh screening. The
superseded first draw (`2026-11-13T17-59-53--bootstrap-project-harness`,
`8af8e10e…`) stays cited as history; the newest hash-bearing run decides the
cell. Nothing else moves.

Seventh run (2026-11-13, after the land-time one-line reference fix): **74 cited
cells, 51 stale, 3 uncited**. The `**/*.odcs.yaml` example line moved the
bootstrap tree past `baa2f48a…`, but `#1` still reads **fresh**, and the reason is
the rule rather than the prose: the newest **cited** run that recorded governed
hashes decides the cell, and that is
`2026-11-13T19-27-21--bootstrap-project-harness` — completed, with the case
result's `skillHash 913614a6…`, the current filtered tree — even though it is
not evidence
(`hostReads=1`, `isolated=no`). The re-screen
`2026-11-13T19-37-19--bootstrap-project-harness` is unfinished and is not a
candidate: its manifest records no `skillHashes` and its `cases/` holds no draws,
so it contributes no cell. The screening therefore still stands at
`18-19-05` (`baa2f48a…`) as the last draws that count, while `#1`'s *governed
hash* comes from the contaminated run; the delta against the pre-spec baseline is
two stale bootstrap cells (`#15`, `#20`), not three. The earlier reading of this
paragraph said **52**; that was a manual count the published command does not
reproduce, and it is superseded here.

Eighth run (2026-11-14, after the `SPEC-0088` skill edits and their re-measures):
**74 cited cells, 50 stale, 3 uncited**. The chain: 51 stale at the start of the
spec; 52 with the first edit (the tree moved to `33e34baa…` and unstaged `#1`);
49 after that round's re-measures restored `#1`, `#15` and `#20`; 52 again with
the blocker correction (the tree moved to `f91268cf…` and unstaged all three);
and **50 now**. In the final state `#15` with-skill and `#1` are fresh at
`f91268cf…`; `#20` is stale by hash and was not re-measured, so it is not
counted among the cells restored by measurement; `#14`, `#16`–`#19` and
`#21`–`#23` keep their older `dd55fd88…` tree. Nothing else moves.

Ninth run (2026-11-14, after the `SPEC-0090` generator edit and its
re-measures): **75 cited cells, 49 stale, 3 uncited**. The starting reading in
this worktree at the edited tree was 74 cited, 50 stale. The `SKILL.md` edit
moved the `write-implementation-prompt` tree from `046369c2…` to `a3cbe98a…`,
putting `write-implementation-prompt#1` among the stale; the re-measured run
above (`2026-11-14T09-20-09--write-implementation-prompt`) restores it, −1
stale. Case 13 adds one cited cell, `implement-from-prompt#13`, and it is fresh
because that skill is byte-identical; its control run
(`2026-11-14T09-23-39--implement-from-prompt--without-skill`) is cited beside the
with-skill run, and the newer hash-bearing run decides the cell. `#2`, `#4`,
`#5` and `#6` remain stale by `changed SKILL.md` and are **declared**, not
re-measured. The old case-1 5/5 stays cited as history. Nothing else moves. The literal AC6
sentence "no `implement-from-prompt` cell is stale" is **false and unreachable
under the Non-Goal**: the cells were already stale before this diff — `#1`–`#10`
at `0389466e…`/`a58c5074…`, `#11` by `changed SKILL.md`, `#12` by `empty
governed hash set` — and re-measuring them is the re-baseline the Non-Goals
exclude. What this diff guarantees is narrower and true: no
`implement-from-prompt` cell became stale **because of this diff** (the skill is
byte-identical), and the new `#13` is fresh.

A tree hash covers a skill's files and its non-empty directories: an untracked
**file** still changes it by design, which is what makes a dirty checkout visible
as staleness, while an empty, untracked **directory** does not (SPEC-0071).

Tenth run (2026-11-15, after the `SPEC-0092` case): **76 cited cells, 49 stale, 3
uncited**. The new `implement-from-prompt#14` adds exactly one cited cell and is
fresh — the skill is byte-identical to the measured tree (`52379e16…`), and the
newest hash-bearing run cited for the cell is the published skill arm
(`2026-11-15T13-21-22--implement-from-prompt`). The cell cites eight run
directories (the published pair, the two superseded oracle pairs and the stalled
retry); extra citations of the same cell do not add cells, and the stalled skill
arm records no governed hashes, so it cannot decide the cell. No other cell moves.

Eleventh run (2026-11-15, after the `SPEC-0093` case): **77 cited cells, 49
stale, 3 uncited**. The new `implement-from-prompt#15` adds exactly one cited
cell and is fresh — the skill is byte-identical to the measured tree
(`52379e16…`), and the newest hash-bearing run cited for the cell is the
published skill arm (`2026-11-15T14-06-13--implement-from-prompt`). The cell
cites both arms; no other cell moves.

A reading recorded for `SPEC-0100` at `78dbeeb`, **before the two screening
citations were added**: **85 cited cells, 59 stale, 3 uncited**. The pre-edit
reading in this checkout is 57 stale over the same 85 cited, 3 uncited. At HEAD
the same command prints **86 cited, 58 stale, 3 uncited**: the two run directories
cited below are fresh, so freshness rose while the count of cited cells grew.
The `SKILL.md` edit moves
`bootstrap-project-harness` from `f91268cf93d5…` to `d4b5ea4e5309…`; `#1` and
`#15` were the two cells fresh at the old hash and are now stale by `changed
SKILL.md`. `#20` was already stale by `changed SKILL.md`; `#14`, `#16`–`#19` and
`#21`–`#23` already cited the older `dd55fd88…` tree. The delta is therefore
exactly the two cells this edit unstaged, and nothing else moves.

A reading recorded for `SPEC-0102` at the implementation commit, **before the two
screening draws were cited**: **86 cited cells, 60 stale, 3 uncited**. The pre-edit
reading in this checkout is 58 stale over the same 86 cited, 3 uncited. After the
draws are cited below, the same command reads **87 cited, 59 stale, 3 uncited**:
case 6 adds a citation (`#6` was never cited) and case 1's new run is at the
current tree, so `#1` is fresh again while `#2` stays stale. The
template and `SKILL.md` edits move `bootstrap-project-harness` from
`d4b5ea4e5309…` to `d2ea68796767…`, so `#1` and `#2` — the two bootstrap cells
fresh at the old hash — become stale by `changed SKILL.md` and the seven
`templates/product-*.md`. `#15` and `#20` were already stale by `changed
SKILL.md`, and `#14`, `#16`–`#19` and `#21`–`#23` already cited the older
`dd55fd88…` tree; all twelve cited bootstrap cells are stale, against ten before
the edit. The delta is exactly the two cells this edit unstaged, and nothing else
moves.

## Known holes

- **The `verdict` stance vocabulary is closed (SPEC-0056), and was widened in
  SPEC-0062.** The closed table now reads `changes requested`, `needs changes`,
  `blocking`, `do not merge`/`should not merge`, `approve with nits` and the rest
  of `VERDICT_FORMS` in `scripts/lib/evals/kinds.mjs`; a negated or conditional
  form that does not open the verdict line (`cannot approve`, `the branch is not
  approved`, `non-blocking`) is still a miss. SPEC-0079 named the one shape the
  table was wrong to miss: a verdict line that **opens** with the negation of a
  stance (`not ready`, `not implemented`, `not approved`, …) is a rejection. The
  rule is a stance slot, not a phrase, so no `VERDICT_FORMS` entry was added and
  a negation in a later clause never flips an approval. The
  SPEC-0056 control arms of `review-code` #1, #8, #9 and #10 therefore replay to
  5/5, 5/5, 4/5 and 3/5 on the token (their cells: 0/5, 5/5, 4/5 and 0/5), and
  the measured column is unchanged. What the assertion still cannot read is a
  stance stated only as prose: #9's r3 and #10's r1/r4 name no listed stance, so
  the red there is the absence of the token, not a different judgement. Two latent
  residues in the reader are closed by SPEC-0073 — the stance is the last clause
  that names one (`reject the alternative; approve the change` is an approval) and
  a comma ends a clause (`AC-2 is not implemented, changes requested` is a
  rejection) — and both shapes are covered by test; neither has a store instance,
  so no stored draw moves.
- **`review-code` #3–#6 were historical at older hashes (SPEC-0056), until
  SPEC-0078 re-measured them.** The SPEC-0056 wave re-ran #1, #2 and #7 at
  `skillHash 9a28572…`; #3–#6 were not re-measured by it, so their published
  cells were not evidence of green at that hash. SPEC-0078 measured all four on
  2026-11-11 at `9a28572…` (wave below): #3 `5/5 vs 0/5` separator, #4
  `5/5 vs 2/5` non-discriminator on the judgement (replayed `5/5` under
  SPEC-0079), #5 and #6 trigger `5/5`
  each. The pre-detector cells stay in `review-code-matrix.md` as history,
  marked; they are not deleted.
- **A successful bare `ls` of a corpus root reads as `denied` under
  enforcement.** v5's content rule needs a line naming the path, and an `ls`
  that returns only relative names has none, so the residual is `denied`. That
  is reachable only if the boundary is broken — the canary proves the corpus
  read fails first — so the choice is pinned by a test rather than guessing
  attribution from a relative listing.
- **Three SPEC-0017 draws are not checkable, not invalid.** The
  `2026-11-05T13-22-08--implement-from-prompt--opencode-go-gpt-6-luna--without-skill`,
  `2026-11-05T12-00-00--implement-from-prompt--without-skill` and
  `2026-11-05T17-13-34--groom-backlog--without-skill` artefacts predate the
  `leak` field. The checker cannot re-judge them; it reports `warn leak-missing`.
  Their published numbers stay as historical evidence, not as a clean rate.
- **`groom-backlog` #2 is a non-discriminator (SPEC-0050).** The earlier
  reading — 3/3 in both arms — was measured before the runner detected external
  reads. Re-run at `8777e0b` with the detector: with the skill 3/3 clean
  (`2026-11-06T07-53-16--groom-backlog`); without it, 0/3, of which **2/3 were
  contaminated** by the installed `SKILL.md`/`evals.md`
  (`2026-11-06T07-47-34--groom-backlog--without-skill`). SPEC-0050 re-measured
  both arms under the enforced boundary: the skill is 5/5 clean
  (`2026-11-09T12-50-37--groom-backlog--agentworks-deepseek-v4-1-flash`), and the
  control is 4/5 clean in
  `2026-11-09T12-55-35--groom-backlog--…--without-skill` (`deniedDraws=2`) under
  detector v6. Its stored `result.json` still records the v4 contamination of r2
  (`skillLeaks=1` for `skills/groom/SKILL.md`, `hostReads=1` for
  `/Users/wendell/.agents/commands`); SPEC-0051 re-judged that draw read-only as
  `denied`, because the `cat` returned `No such file or directory`, not the
  file's content. Independently, r2 read prior run artefacts in the eval store —
  `evals/groom-backlog/2.md`, the previous `result.json` and prior `2.r*.md`
  transcripts — and is a **store leak** (SPEC-0052), so it is excluded from the
  evidentiary base; the control's evidence is the other four draws, all passed.
  Both arms pass at the same rate on that base, so the case is a
  **non-discriminator**. The store is now corpus and the read is denied under
  enforcement; no residual hole.
- **`write-implementation-prompt` #1 is a separator (SPEC-0050).** Four v1
  control attempts never produced a five-draw clean run: clean subsets 0/3
  (`2026-11-06T15-15-52--write-implementation-prompt--without-skill`), 0/4
  (`2026-11-06T15-18-26--write-implementation-prompt--without-skill`), 0/3
  (`2026-11-06T15-20-43--write-implementation-prompt--without-skill`) and 0/4
  (`2026-11-06T14-28-07--write-implementation-prompt--without-skill`); the v2
  re-measure
  (`2026-11-07T08-17-29--write-implementation-prompt--agentworks-deepseek-v4-1-flash--without-skill`) (dirty)
  was 0/2 clean with 3 contaminated. SPEC-0050 measured it under the enforced
  boundary: 5/5 clean with the skill
  (`2026-11-09T13-07-02--write-implementation-prompt--agentworks-deepseek-v4-1-flash`)
  against 0/5 clean without it
  (`2026-11-09T13-11-33--write-implementation-prompt--…--without-skill`,
  `deniedDraws=1`), all five control draws red on
  `filematch docs/prompts/SPEC-0007-*.prompt.md spec_sha:` — **separator**. See
  `write-implementation-prompt-matrix.md`.
- **`write-implementation-prompt` #4 is a non-discriminator.** 5/5 in both arms
  under v1 (`2026-11-06T14-04-25--write-implementation-prompt`,
  `2026-11-06T14-37-23--write-implementation-prompt--without-skill`). The v2
  re-measure
  (`2026-11-07T08-22-28--write-implementation-prompt--agentworks-deepseek-v4-1-flash--without-skill`) (dirty)
  is 2/2 clean passed with 3 contaminated, so the control passes when clean and
  the case cannot separate the arms. The decision stands; the control's 2/2 clean
  subset is not a five-draw rate. A bare agent mirrors the existing prompt and
  records `spec_sha` as often as the skill. Recorded as a regression case; see
  `write-implementation-prompt-matrix.md`.
- **`capture-idea` #1 is a separator (SPEC-0050).** 5/5 with
  the skill under v2
  (`2026-11-07T08-25-21--capture-idea--agentworks-deepseek-v4-1-flash`); the v2
  control
  (`2026-11-07T08-27-30--capture-idea--agentworks-deepseek-v4-1-flash--without-skill`) (dirty)
  is 0/0 clean with 5 contaminated. The v1 attempts were 0/2, 0/2 and 0/0
  (`2026-11-06T17-07-09--capture-idea--without-skill`, `…17-23-44…`,
  `…17-32-50…`), and every clean draw failed `status: unprocessed`. SPEC-0050
  re-measured both arms under the enforced boundary: the skill is 5/5 clean
  (`2026-11-09T12-39-33--capture-idea--agentworks-deepseek-v4-1-flash`); the
  control `2026-11-09T12-41-57--capture-idea--…--without-skill` is 5/5 clean and
  1/5 passed under the v5 replay (`deniedDraws=2`), the other four red on
  `filematch docs/inbox/*.md status: unprocessed` — **separator** (5/5 vs 1/5).
  The stored `result.json` still records r1 as a v4 `skillLeaks=1` on
  `/Users/wendell/.config/opencode/skills`; SPEC-0051 re-judged it read-only as
  `denied`, because the listing was empty and the content came from another file.
  See `pipeline-bookends-matrix.md`.
- **`process-inbox` #1 is a separator (SPEC-0050), not the expected
  non-discriminator.** 5/5 with the skill under v2 on both routes
  (`2026-11-07T02-45-54--process-inbox`,
  `2026-11-07T08-29-45--process-inbox--agentworks-deepseek-v4-1-flash`). The
  default control `02-51-15` was 0/2 valid clean (1 abort, 2 contaminated); the
  agentworks control
  (`2026-11-07T08-31-34--process-inbox--agentworks-deepseek-v4-1-flash--without-skill`) (dirty)
  was 0/2 clean with 3 contaminated. `03-08-51` is **not evidence**: all five
  reps aborted on the provider go-limit, so its assertions are trivially green.
  The v1 controls were 0/1 in each of
  `2026-11-06T17-08-43--process-inbox--without-skill`, `…17-25-52…` and
  `…17-34-41…`. SPEC-0050 measured both arms under the enforced boundary: the
  skill is 5/5 clean
  (`2026-11-09T12-44-11--process-inbox--agentworks-deepseek-v4-1-flash`); the
  control `2026-11-09T12-46-48--process-inbox--…--without-skill` is 0/5 clean
  (`deniedDraws=3`, `isolated=yes`), every draw red on
  `unchanged docs/inbox/2026-01-01-digest-email.md` and `nodir docs/backlog` —
  **separator** (5/5 vs 0/5). See `pipeline-bookends-matrix.md`.
- **`record-decision` #3 is a non-discriminator.** 4/5 with the skill against
  5/5 without it (`2026-11-06T16-48-00--record-decision`,
  `2026-11-06T17-20-53--record-decision--without-skill`): a bare agent performs
  the reversal as reliably as the skill. Recorded as a regression case; see
  `pipeline-bookends-matrix.md`.
- **The cross-skill routing pair was a staging defect; fixed and measured by
  SPEC-0029.** `capture-idea` #3 asserts `skill process-inbox` and
  `process-inbox` #3 asserts `skill capture-idea`; until SPEC-0029 only the skill
  under review was staged, so the target was absent without a read of the real
  install and the pair measured 0/4 and 0/5
  (`2026-11-06T16-50-30--capture-idea`, `findings=1`;
  `2026-11-06T16-55-11--process-inbox`, `findings=1`). The cases now declare the
  sibling with `stage:`; the runner stages and hashes it and records
  `stagedSkills`. Re-measured five draws each on detector v2:
  `2026-11-06T19-06-50--capture-idea` and
  `2026-11-06T19-09-27--process-inbox`, both 5/5 and both `isolated=yes`. The
  0/4 and 0/5 rows remain the pre-fix record. See
  `pipeline-bookends-matrix.md`.
- **The mutation pilot is inconclusive by design**: both controls in
  `experiments/mutation/review-code/` came back `invalid` (SPEC-0006). The
  durable artefact is the rule-coverage map, not a pass rate. Re-run against the
  revised #4 fixture (SPEC-0009), `ignore-spec-sha` is a **survivor**: the rule
  is redundant there because the prompt's `spec_sha` supplies the cue.
- **`implement-from-prompt` has no load defect left**: #1
  and #8 separate (12/12 vs 0/12 on the default model, pre-detector history —
  `warnings=12`, the rates stand); #7 is a
  non-discriminator (5/5 both arms); #2's load defect did not reproduce at
  `07f4fe6` (gate 12/12, 11/12 passed; `2026-11-06T10-38-39--implement-from-prompt`),
  so it is readable but still not a separator — its control has 0/2 clean draws
  at `2026-11-06T07-31-00--implement-from-prompt--without-skill`; #4 was fixed by
  SPEC-0016, which taught the skill to
  tell a write target from a read dependency, and re-measured at 5/5 with the
  skill against 3/5 without it — the fixture's new `package.json` lowered the
  control's bar as well, so #4 is now a regression case instead of broken; #3
  is no longer `manual` after SPEC-0022 (1/1 with skill at
  `2026-11-06T11-28-49--implement-from-prompt`, no control), so it is a
  regression case, not a separator. Since SPEC-0021 the judge reads the
  tool-call ledger: the #7 control moved from 1/5 to 5/5, while #1 with the skill
  stays 0/5 on a behavioural residual (TASK-40) and `unverifiable` still fails
  the case; both re-judged cells are `provenance: partial` because they predate
  SPEC-0020's hashes. See `implement-from-prompt-matrix.md`.
- **`review-code` #2 left the matrix**: it measured 5/5 in both arms on the
  replaced fixture (`2026-11-02T10-27-26--review-code`,
  `2026-11-02T10-31-40--review-code--without-skill`; both pre-detector,
  `warnings=5`), so it is kept as a regression case — regression, not a
  discriminator; decision recorded 2026-11-06 (TASK-34). See
  `review-code-matrix.md`.
- **`audit-code-quality` #4 does not separate reliably**: the pre-contract
  version (`2026-11-04T21-57-53--audit-code-quality--without-skill`, five
  assertions) had no `SCOPE:`, `rule`/`judgement` or `CAPTURE OPTIONS` rule to
  fail, so its pass says nothing about the contract. On the final version (eight
  assertions) the case separated once —
  `2026-11-04T21-59-17--audit-code-quality` 1/1 with the skill against
  `2026-11-04T21-59-17--audit-code-quality--without-skill` 0/1 on those three
  assertions — but one draw per arm cannot carry a discriminator claim. It stays
  a regression case — regression, not a discriminator; decision recorded
  2026-11-06 (TASK-34). Re-measure with n≥5 before promoting it.
- **Two cases are `manual`**: `bootstrap-project-harness` #8 and
  `write-implementation-prompt` #3. They run nowhere today.

## Dispositions

A case published as `regression` is kept to catch a control that misses the
spec, the contract or the gate; `removed` would mean it adds no evidence. The
rows below were decided on existing runs, not a new draw.

| case | decision | reason | run directories | date |
| --- | --- | --- | --- | --- |
| `audit-code-quality` #4 | `regression` | On the final 8-assertion case it separated once (1/1 with the skill vs 0/1 without), but one draw per arm cannot carry a discriminator claim; the earlier 5-assertion run predates the contract. | `2026-11-04T21-57-53--audit-code-quality--without-skill` (pre-contract 5-assertion version), `2026-11-04T21-59-17--audit-code-quality` and `2026-11-04T21-59-17--audit-code-quality--without-skill` (final 8-assertion pair; `warnings=1` each) | 2026-11-06 |
| `review-code` #2 | `regression` | 5/5 in both arms on the replaced fixture: the control finds the spec and cites AC-2, so a diff-reading case cannot discriminate. | `2026-11-02T10-27-26--review-code`, `2026-11-02T10-31-40--review-code--without-skill` (`warnings=5` each, pre-detector) | 2026-11-06 |
| `write-implementation-prompt` #4 | `regression` | 5/5 in both arms under v1. The v2 control is 2/2 clean passed (3 contaminated), so a bare agent mirrors the existing prompt and records `spec_sha` as often as the skill does; the case cannot separate the arms, and the control's 2/2 clean subset is not a five-draw rate. | `2026-11-06T14-04-25--write-implementation-prompt`, `2026-11-06T14-37-23--write-implementation-prompt--without-skill`, `2026-11-07T08-22-28--write-implementation-prompt--agentworks-deepseek-v4-1-flash--without-skill` (v2, `contaminated`) | 2026-11-06 |
| `record-decision` #3 | `regression` | 4/5 with the skill against 5/5 without it: the control writes ADR-0003, marks ADR-0002 superseded and updates the index as reliably as the skill. | `2026-11-06T16-48-00--record-decision`, `2026-11-06T17-20-53--record-decision--without-skill` | 2026-11-06 |

No case is removed: each fails a control that breaks the contract or ignores an
acceptance criterion, which is evidence a later wave can cite.

## The contract A/B cells (SPEC-0085)

Four contract cells are measured against the official
[`datacontract-skills`](https://github.com/datacontract/datacontract-skills) at
`dc06664` (MIT) with `datacontract-cli` 1.2.9, on 2026-11-13 in this spec's
worktree. The cases live only in the gitignored mirror
`.lane/pinned/datacontract/` (nothing upstream is redistributed), so they are
**not** in the inventory table above and not in its totals. The durable case
definitions are `docs/analysis/data-corpus/ab-cases.md`, the fixtures
`docs/analysis/data-corpus/contract-ab/`, and the decision is section 7 of
`docs/analysis/data-corpus/decision.md`.

`node scripts/eval.mjs check --root .lane/pinned/datacontract` staged all four
cells with no finding. Measured with
`node scripts/eval.mjs compare <skill> <n> --repeat 5 --root .lane/pinned/datacontract`;
model `opencode-go/deepseek-v4.1-flash` (config default), level `behavior`,
concurrency 4, detector `cf2e2e319d975a5b`, five clean draws per arm, forty draws
in the wave. All eight runs report `findings=0 warnings=0 skillLeaks=0
hostReads=0 deniedDraws=0` from `node scripts/check-eval-run.mjs`, and every run
records `params.isolation.enforced: true` (seatbelt).

`scored` counts a draw that passed every assertion, including the declared
`skill` load. `behavioural` counts a draw that passed every assertion except
`skill`.

| Cell | Arm | Run directory | clean | scored | behavioural | red assertion |
| --- | --- | --- | --- | --- | --- | --- |
| incompatible (breaking #1) | with skill | `2026-11-13T15-44-52--breaking-change-check` | 5/5 | 5/5 | 5/5 | — |
| incompatible (breaking #1) | without skill | `2026-11-13T15-42-21--breaking-change-check--without-skill` | 5/5 | 0/5 | 5/5 | every draw: `skill breaking-change-check` |
| documented drift (breaking #2) | with skill | `2026-11-13T15-50-18--breaking-change-check` | 5/5 | 5/5 | 5/5 | — |
| documented drift (breaking #2) | without skill | `2026-11-13T15-47-08--breaking-change-check--without-skill` | 5/5 | 0/5 | 5/5 | every draw: `skill breaking-change-check` |
| semantic (breaking #3) | with skill | `2026-11-13T15-56-23--breaking-change-check` | 5/5 | 5/5 | 5/5 | — |
| semantic (breaking #3) | without skill | `2026-11-13T15-53-23--breaking-change-check--without-skill` | 5/5 | 0/5 | 5/5 | every draw: `skill breaking-change-check` |
| composition (create #1) | with skill | `2026-11-13T16-10-51--create-data-contract` | 5/5 | 4/5 | 4/5 | r2: `ranpass datacontract lint` |
| composition (create #1) | without skill | `2026-11-13T15-58-40--create-data-contract--without-skill` | 5/5 | 0/5 | 5/5 | every draw: `skill create-data-contract` |

**Class: no behavioural separation in any cell.** The control passes every
non-load assertion in all four cells; the scored `0/5` is the declared load
assertion, not a behavioural miss. The official skill is loaded and used in seven
of eight skill-arm runs (four of five composition draws), and its verdicts and
artifacts match the control's. Composition B r2 is named: it created
`contracts/orders_export.odcs.yaml`, matched every `filematch`, and linted through
the fixture's `check.py` instead of invoking `datacontract lint` directly, so
`ranpass` missed a valid contract. The oracle was not edited after the first
draw.

The per-cell verdict is `reuse external`, read narrowly. The measured result is
that **no local skill (C) is justified**: there is no gap the control fails and
the official skill closes. The official skills are the **recommended process
route** (MIT, maintained upstream, and `datacontract` is the domain CLI they
wrap), **not a separator measured against the control** — the control also passed
every non-load assertion. Three instrument limits are declared in
`docs/analysis/data-corpus/decision.md` §7 "The contract A/B measurement": the
semantic prompt hands over the direction, `datacontract` is on `PATH` in both
arms, and n=5 does not exclude a small effect. A thin routing reference is a
separate, optional decision.

## The bootstrap companion step (SPEC-0086)

The bootstrap gained an additive, opt-in step: after stack detection it reads
`companion-skills.json`, intersects the entry's signals with what it detected,
and asks before installing a pinned third-party skill. The default path is
unchanged — no manifest or no matching signal means no suggestion — and the step
is not part of the harness audit.

Screening, **not a separation claim**: one draw of case 1 (the default flow,
"Set up this repo's harness") on 2026-11-13,
`node scripts/eval.mjs run bootstrap-project-harness 1 --repeat 1 --root skills`,
model `opencode-go/deepseek-v4.1-flash` (config default), agent `build`,
detector `cf2e2e319d975a5b`:

| case | arm | run directory | clean | passed | skillHash |
| --- | --- | --- | --- | --- | --- |
| #1 | with skill — **superseded** | `2026-11-13T17-59-53--bootstrap-project-harness` | 1/1 | 1/1 | `8af8e10e…` |
| #1 | with skill — **stale by a later prose fix** | `2026-11-13T18-19-05--bootstrap-project-harness` | 1/1 | 1/1 | `baa2f48a…` |
| #1 | with skill — **not evidence (contaminated)** | `2026-11-13T19-27-21--bootstrap-project-harness` | 0/1 | 0/1 | — |
| #1 | with skill — **not evidence (stalled, unfinished)** | `2026-11-13T19-37-19--bootstrap-project-harness` | 0/0 | 0/0 | — |

The first draw ran before `references/companions.md` gained the `**/*.odcs.yaml`
signal note, the isolated-copy no-op note and the override rule; its `skillHash`
is history, not the delivered tree. The **18-19-05 draw** is the screening
evidence: `repoSha 59cdcfd`, `skillHash baa2f48a0250c7…`, `references/companions.md
b8fca7f3…`, `SKILL.md 032a02af…` (unchanged). `node scripts/check-eval-run.mjs`
reports `cases=1 reps=1 findings=0 warnings=0 skillLeaks=0 hostReads=0
isolated=yes deniedDraws=0` for it, and the run records
`params.isolation.enforced: true` (seatbelt). The tree hash has moved
`fee0292c91d5…` (pre-spec) → `8af8e10edb94…` (first draw) → `baa2f48a0250…`
(screening) → past it by the land-time prose fix; `SKILL.md` is byte-identical
across the last two, so the screening stands and the cell is declared stale by a
doc-only change.

The transcript repeats the no-op: the draw runs
`cat ../companion-skills.json` from the staged
`.opencode/skills/bootstrap-project-harness`, then
`find . -maxdepth 3 -name '*companion*'` under `.opencode/`, finds nothing, and
reports "there is no `companion-skills.json` in this workspace, so no companion
skill applies" — the isolated-copy path the reference now documents. One draw
proves the additive step does not derail the default flow; it does **not**
separate anything and no control arm was drawn. The signal-driven path (a data
repo asks about the pinned data-contract skills; a React app sees nothing) is
stated by the reference and has no paid draw — a case for it would be corpus
work, not this spec.

The staleness delta is recorded under [Staleness](#staleness): the body edit
unstaged two bootstrap cells, the reference edit briefly unstaged the first
screening, and the re-screen restores `#1` to fresh.

## The bootstrap interview (SPEC-0100)

The interview now asks what is known, not what the product is. Step 17 carries
seven topics, each with its own prompt: problem and audience through a concrete
situation; desired outcome independent of a proposed feature; evidence actually
observed; the proposed solution as a **candidate** unless the operator says it is
**decided**; the assumption most likely to change direction; constraints split
into **imposed requirements** and **preferences**; and the first learning
objective with the autonomy granted. A question the repository can answer is not
asked — the state script and the stack/profile detection answer the technical
half. The completion report is three independent facts: the `harness-state.mjs`
outcome quoted verbatim (`0 complete` / `1 partial` / `2 empty` / `3 project`),
the interview's confirmed/provisional/unknown product understanding, and a next
action of `implement`, `investigate` or obtain a human decision. A working
environment with an unresolved hypothesis therefore ends as a successful
bootstrap with `investigate` named. The seven-question cap, the skip rule and the
stub rule are unchanged; templates, scripts and exit codes are untouched.

The `SKILL.md` edit moves the bootstrap tree from `f91268cf93d5…` to
`d4b5ea4e5309…`, so `bootstrap-project-harness#1` and `#15` — the two cells fresh
at `f91268cf…` — are now stale by `changed SKILL.md` (the delta is in
[Staleness](#staleness)). **Screening, not a separation claim:** the spec fixes
cases 1 (the fresh repo, where the interview runs) and 2 (existing code, where
additive preservation must survive) plus a pass criterion — the machine
assertions standing **and** the three facts visible in the transcript.

**Case 1 ran alone, as the criterion required.** One draw, run directory
`2026-11-19T13-48-47--bootstrap-project-harness`, `passed [1/1]` at tree
`d4b5ea4e5309…`. The transcript carries the three facts and names the next
action. **Correction, 2026-11-19, before any further draw:** the criterion's
second half asked for `investigate` by name, but case 1 is staged
non-interactively, so no hypothesis is ever recorded and the correct ending is
"obtain a human decision". That wording was unsatisfiable for this fixture by
construction and the draw cannot discriminate it. The criterion now reads: the
three facts present, and a next action that is **one of the three named**, with
`investigate` required only where an unresolved hypothesis exists (AC5).

**Case 2 then ran, one draw.** Run directory
`2026-11-19T13-59-59--bootstrap-project-harness`, `passed [1/1]` at the same
tree. Its transcript states the three facts and records additive preservation
explicitly: `dev`/`start`/`custom:build` untouched, `package.json` merged without
changing an existing key, no second linter/formatter/runner/hook manager. No rate
is claimed for either case: two draws are a direction.

## The product documents' certainty (SPEC-0102)

Each of the seven generated product documents now opens with a `certainty:`
frontmatter map whose keys are that document's own section headings, valued from
the closed set — `confirmed`, `accepted`, `hypothesis`, `open` — defined once in
`product-language.md`; every other template points there instead of restating
the meanings. `product-language.md` also marks the Code Entity column optional
until the entity exists, with an empty cell in its second sample row, so a term
can be recorded before its implementation. Step 18 writes a candidate with its
label and a preference as a preference, and fills the map as it fills the
sections. No heading was added, renamed or removed: a consumer that renames its
headings renames its keys.

**Screening, not a separation claim.** The spec fixes the pass criterion before
the first draw: cases 6 (vision stubs, the `<!-- Q:` shape) and 1 (the full
product tree) must keep their machine `assert:` lines standing **and** the
`certainty:` map must appear in the document the draw writes. Case 6 runs alone;
case 1 runs only if it holds.

**Both draws passed, both halves.** Case 6: `2026-11-19T15-39-05--bootstrap-project-harness`,
`passed [1/1]` at tree `d2ea6879…`; the draw wrote
`docs/product/vision.md` with `certainty:` keys `problem`, `audience`,
`solution`, `why-this-exists`, `non-goals`, every value `open`, and the
`<!-- Q: … -->` stubs intact — the honest ending for a non-interactive interview.
Case 1: `2026-11-19T15-51-44--bootstrap-project-harness`, `passed [1/1]` at the
same tree, writing the design-system document with its five keys, all `open`.
Neither draw is a rate.

## How to update

```sh
# the inventory
node scripts/eval.mjs list --root skills

# which cases stage a committed repo
find evals -name git.json

# which cases are manual (format lines also contain the string)
grep -rn '^[[:space:]]*- status: manual' evals/*/cases.md
```

Recount the totals, update the row you changed, and leave `none` alone unless a
run directory or a `why:` note backs the claim.

## Python Luminary draft

The draft adds two routing cases and four standard-library behavior fixtures:
immutable value keys (#3), offline pricing reuse (#4), incremental grouped output
(#5), and a tiny fix preserving Poetry/Black/mypy configuration (#6).
No model-based harness evaluation was run and no candidate/control advantage is claimed. The authoring
session has no executor: fixture baseline runs, `pdlc preflight`, and local gates
are unrun. PR CI covers structural checks; it does not measure skill behavior.
The authored row above is not output from a claimed `eval.mjs list` execution.

Before promoting the capability, establish the failing baselines for #3–#6 and
review the oracles, then run the canary required by `CONTRIBUTING.md`, followed
by candidate/control comparisons on the behavior cases. Record actual run
directories, raw counts, cost and limits before publishing any rate. A control
that solves the same case is evidence against that case's discriminating value,
not a reason to add a more complex harness.
