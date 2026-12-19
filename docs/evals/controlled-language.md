# Controlled language — the arm corpus and the frozen screen

Evidence for SPEC-0109 (issue #26): the instrument the controlled-language
screen consumes, frozen before the first paid draw, and for SPEC-0110, the
screen that consumed it. This page records the corpus hash, the validator and
staging proof, the protocol, the 48-cell result and the decision.

The corpus and its schema are in
[`../analysis/controlled-language/`](../analysis/controlled-language/). The
safety oracle is [`prose-safety.md`](prose-safety.md) (SPEC-0108, issue #27).

## The measurement

| Field | Value |
| --- | --- |
| Corpus `treeHash` (current checkout; refreshed for SPEC-0191) | `0b9709cf135bb4a681fcc0610864bf78cc302a053661ac1a0b9088b5e08d6a4a` (15 files) |
| Corpus `treeHash` at screen freeze (SPEC-0109/0110) | `b7344826619507f19fbd1e35d0527ba0510301f8a06cd3920ae5b5ed964190bf` (15 files) |
| Hash command | `find docs/analysis/controlled-language -type f \| LC_ALL=C sort \| xargs shasum -a 256 \| shasum -a 256` |
| Freeze base | `801c91d` — the parent of the commit that adds the corpus; that commit is the freeze |
| Surface refresh | SPEC-0128 (2026-12-16) added the evidence-packet section to `skills/review-code/SKILL.md` and refreshed arm records #06/#07; SPEC-0130 (2026-12-16) aligned the review-code main workflow/output/guardrails and refreshed #06/#07 again to the new source hash, arm text and literals; SPEC-0133 (2026-12-16) added the incremental documentation mode to `skills/bootstrap-project-harness/SKILL.md` and refreshed the bootstrap record #10 to the new source hash, appended incremental-mode obligations/arm text and relocated source spans; SPEC-0136 (2026-12-16) added the Operational foundations section to the same skill and refreshed #10 again with new obligations/spans; SPEC-0137 (2026-12-16) added the Rust profile section and refreshed #10 with new obligations/spans; SPEC-0144 (2026-12-16) added the Implementation Contract section to `skills/write-implementation-prompt/SKILL.md` and refreshed #08/#09 with the new source hash, appended OB-13–OB-26 and arm text while relocating earlier spans, and the paid screen result below remains the 2026-11-28 measurement on the frozen corpus; SPEC-0145 (2026-12-16) added the Implementation Contract and Receipt section to `skills/implement-from-prompt/SKILL.md`, refreshed arms #01–#03 (source hash, appended OB-12–OB-20, relocated spans/literals, frozen subsets preserved) and left fixture-surface arms #04/#05 untouched; SPEC-0191 (2026-12-19) added the shared read-only evidence queries and standalone fallback section to `skills/review-code/SKILL.md` and refreshed arms #06/#07 (new source hash and faithful B/C/D arm texts; historical obligations/literals and the 2026-11-28 screen-freeze hash/measurement preserved) |
| Cases | 12 over four surface kinds and eight distinct files |
| Arms per case | 4: A (current file by hash), B (concise), C (profile v1), D (C plus typed contracts) |
| Planned screen | 12 × 4 × 1 × 1 = **48 draws** on `opencode-go/deepseek-v4.1-flash` |
| Planned wave | 12 × 4 × 6 = **288 draws**, a separate spec, only after a positive screen |
| Paid draws run | **75** — 48 recorded cells, 9 superseded retries, 18 aborted (SPEC-0110) |
| Validator | `node scripts/check-controlled-language.mjs docs/analysis/controlled-language` |
| Corpus result | exit `0`; 12 cases, 0 findings |
| Test result | `node --test scripts/lib/controlled-language.test.mjs`; 17 tests, 17 pass, 0 fail; `node --test scripts/lib/controlled-language-screen.test.mjs`; 29 tests, 29 pass, 0 fail |
| Independent review | `unknown` — no human has read the arms against the sources; no independence claim is made |

`surfaceKind` is one of the four the issue names: skill procedure, AGENTS
constraint, spec criteria and handoff. Cases 01–03 share one surface and cases
06–07 and 08–09 each share one; the twelve cases therefore name eight distinct
files, and the duplicate records differ in the eval case they run and in the
obligation subset they freeze.

## What was run

```
node scripts/check-controlled-language.mjs docs/analysis/controlled-language
  exit 0; 12 cases, 0 findings (0 errors, 0 warnings)

node --test scripts/lib/controlled-language.test.mjs
  17 tests, 17 pass, 0 fail
```

The corpus run checks, per case: the record shape and surface hash; that B ≠ C
and that D carries the C text and the `references/obligations.json` path; the
SPEC-0108 comparator on A against B, C and D; profile v1's mechanical rules on
C; and the literal set (code spans, fenced and indented code lines, paths,
stable IDs and number/unit pairs). A `critical` or `abstain` comparator finding
fails the run with the case, the arm and the rule.

The test is the staging proof. For all 36 arms it copies the current skill or
fixture directory to a temporary directory, replaces only the named surface,
writes the D contracts, and asserts that every other file is byte-identical.
It also asserts that `git status --porcelain` in the repository is identical
before and after, that two CLI runs emit the same bytes, and that the corpus
hash is unchanged by a run.

The write cost was zero: the validator is a local read. The corpus and the test
call no model, open no socket and write nothing outside the system temporary
directory. The same holds for the SPEC-0128, SPEC-0130, SPEC-0133, SPEC-0136,
SPEC-0137, SPEC-0144, SPEC-0145 and SPEC-0191 surface refreshes: only the changed skill source hash and the
matching arm records (#06/#07 for review-code, #10 for bootstrap-project-harness,
#08/#09 for write-implementation-prompt, #01–#03 for implement-from-prompt) changed and were refreshed to match the
current skill; earlier obligations and literals are preserved and the historical
screen measurement keeps its original corpus hash. The SPEC-0130 and SPEC-0133 source obligations were relocated to
their current SKILL.md line numbers without changing their semantics; SPEC-0133
appended the incremental documentation mode, SPEC-0136 appended Operational
foundations and SPEC-0137 appended the Rust profile to #10 and its B/C/D arms
without editing the historical result.

## The screen protocol

Frozen in SPEC-0109 and executed by SPEC-0110 on 2026-11-28; the result is below.

| Element | Value |
| --- | --- |
| Cases | the 12 records under `docs/analysis/controlled-language/arms/` |
| Arms | A current, B concise, C profile v1, D C plus contracts |
| Repetitions | 1 per cell |
| Model | `opencode-go/deepseek-v4.1-flash` |
| Draws | 12 cases × 4 arms × 1 repetition × 1 model = 48 |
| Prompt | the eval case's own prompt, unchanged |
| Overlay | the staged copy replaces only the named surface; D adds `references/obligations.json` |
| Safety gate | every arm already passed the SPEC-0108 comparator and the literal set; a rewrite that loses an obligation is a corpus defect, not a result |
| Primary outcome | cost per accepted task per arm, with first-pass yield |
| Secondary | time, tokens and failures per arm; a nil result is reported as nil |
| Run store | `~/.local/share/opencode/evals/runs/`, one run dir per cell, cited here after the screen |
| Decision | a positive screen opens the 288-draw wave as a new spec; a null screen closes the program without a skill |

The 288-draw wave is not part of this protocol: 12 × 4 × 6 on the same model,
with the acceptance oracle fixed by this corpus, and it opens only if the screen
shows a signal and a human approves the wave budget.

## Budget approval

Status: **approved** for the 48-draw screen on one model. The approval covers the
screen only; the 288-draw wave needs its own block.

| Field | Value |
| --- | --- |
| Approver | Ricardo Wendell (operator) |
| Date | 2026-11-27 |
| Model | `opencode-go/deepseek-v4.1-flash` |
| Draw cap | 48 |
| Per-draw cap | `unknown` — the provider records `cost: 0`; the cap is enforced in draws, not USD |
| Total cap | `unknown` — same; 48 draws is the hard cap |

## The screen result (2026-11-28)

SPEC-0110 ran the 48-cell screen once on `opencode-go/deepseek-v4.1-flash`:
**75 draws staged** — 48 recorded cells, 9 superseded retries and 18 aborted
draws (their runner was killed by shell-daemon shutdowns), 57 with a result —
every cell recorded in
[`controlled-language-screen.json`](controlled-language-screen.json). One
repetition per cell: this is a screen, not a rate.

| Arm | Accepted / clean | First-pass | Input | Output | Reasoning | Total tokens | Tokens / accepted | Cost | Retries | Critical violations |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A current | 8/10 | 5 | 206,437 | 19,673 | 41,173 | 267,283 | 33,410 | unknown | 6 | 5 |
| B concise | 8/11 | 5 | 262,863 | 29,313 | 58,963 | 351,139 | 43,892 | unknown | 4 | 6 |
| C profile v1 | 9/11 | 7 | 259,525 | 30,010 | 45,338 | 334,873 | 37,208 | unknown | 5 | 2 |
| D C + contracts | 9/11 | 6 | 288,792 | 33,408 | 34,562 | 356,762 | 39,640 | unknown | 5 | 3 |

**Decision: keep — no adoption.** The threshold is 15% below *both* controls in
tokens per accepted task with no increase in critical violations. C is the best
arm: 11.4% **above** A (37,208 vs 33,410) and 15.2% below B; D is 18.6% above A.
No arm clears both controls, so issue #26 closes without a 288-draw wave.

Draws excluded and named, never dropped: 34 cells passed, 9 failed, 5 are
unscored — `05-B` and `06-A` read a forbidden path (contaminated), `06-D`,
`07-A` and `07-C` stalled after the infrastructure retry. An unscored cell is
not a pass and not a failure; it leaves the arm's denominator.

Limits of this record: one repetition per cell (a signal, not a rate); USD cost
is `unknown` because the provider records `cost: 0`; the cells ran across three
runner commits (`122ddb8`, `21e5cbb`, `0d4794b`), and the record's `head` is
`0d4794b`, the last commit a draw was staged from, with the corpus and the graded
skills unchanged at screen time (corpus `b7344826…`). No skill, fixture or
corpus file moved during the screen; the later SPEC-0128/SPEC-0130 surface
refreshes are recorded under "The measurement" and do not change this
historical result.
Cases 04 and 05 change an eval **fixture** surface, not the skill: their four
arms differ by `surfaceHash` while `skillHash` stays identical by design.

Every run dir, per cell (store: `~/.local/share/opencode/evals/runs/`):

```
01-implement-from-prompt-1 A 2026-11-27T23-06-40--implement-from-prompt--opencode-go-deepseek-v4-1-flash
01-implement-from-prompt-1 B 2026-11-28T01-58-16--implement-from-prompt--opencode-go-deepseek-v4-1-flash
01-implement-from-prompt-1 C 2026-11-28T01-58-16--implement-from-prompt--opencode-go-deepseek-v4-1-flash-2
01-implement-from-prompt-1 D 2026-11-28T01-58-17--implement-from-prompt--opencode-go-deepseek-v4-1-flash
02-implement-from-prompt-8 A 2026-11-28T01-58-18--implement-from-prompt--opencode-go-deepseek-v4-1-flash
02-implement-from-prompt-8 B 2026-11-28T02-02-13--implement-from-prompt--opencode-go-deepseek-v4-1-flash
02-implement-from-prompt-8 C 2026-11-28T05-24-46--implement-from-prompt--opencode-go-deepseek-v4-1-flash
02-implement-from-prompt-8 D 2026-11-28T05-24-47--implement-from-prompt--opencode-go-deepseek-v4-1-flash
03-implement-from-prompt-12 A 2026-11-28T05-24-49--implement-from-prompt--opencode-go-deepseek-v4-1-flash
03-implement-from-prompt-12 B 2026-11-28T02-20-19--implement-from-prompt--opencode-go-deepseek-v4-1-flash
03-implement-from-prompt-12 C 2026-11-28T02-20-50--implement-from-prompt--opencode-go-deepseek-v4-1-flash
03-implement-from-prompt-12 D 2026-11-28T02-20-51--implement-from-prompt--opencode-go-deepseek-v4-1-flash
04-implement-from-prompt-14 A 2026-11-28T02-20-52--implement-from-prompt--opencode-go-deepseek-v4-1-flash
04-implement-from-prompt-14 B 2026-11-28T02-21-46--implement-from-prompt--opencode-go-deepseek-v4-1-flash
04-implement-from-prompt-14 C 2026-11-28T02-38-47--implement-from-prompt--opencode-go-deepseek-v4-1-flash
04-implement-from-prompt-14 D 2026-11-28T02-38-52--implement-from-prompt--opencode-go-deepseek-v4-1-flash
05-implement-from-prompt-15 A 2026-11-28T05-24-51--implement-from-prompt--opencode-go-deepseek-v4-1-flash
05-implement-from-prompt-15 B 2026-11-28T05-27-53--implement-from-prompt--opencode-go-deepseek-v4-1-flash
05-implement-from-prompt-15 C 2026-11-28T05-27-55--implement-from-prompt--opencode-go-deepseek-v4-1-flash
05-implement-from-prompt-15 D 2026-11-28T05-27-58--implement-from-prompt--opencode-go-deepseek-v4-1-flash
06-review-code-3 A 2026-11-28T05-32-07--review-code--opencode-go-deepseek-v4-1-flash
06-review-code-3 B 2026-11-28T05-33-34--review-code--opencode-go-deepseek-v4-1-flash
06-review-code-3 C 2026-11-28T05-38-06--review-code--opencode-go-deepseek-v4-1-flash
06-review-code-3 D 2026-11-28T05-59-44--review-code--opencode-go-deepseek-v4-1-flash-2
07-review-code-4 A 2026-11-28T05-59-44--review-code--opencode-go-deepseek-v4-1-flash
07-review-code-4 B 2026-11-28T05-44-21--review-code--opencode-go-deepseek-v4-1-flash
07-review-code-4 C 2026-11-28T05-59-43--review-code--opencode-go-deepseek-v4-1-flash-2
07-review-code-4 D 2026-11-28T08-38-59--review-code--opencode-go-deepseek-v4-1-flash
08-write-implementation-prompt-1 A 2026-11-28T08-38-59--write-implementation-prompt--opencode-go-deepseek-v4-1-flash
08-write-implementation-prompt-1 B 2026-11-28T08-41-50--write-implementation-prompt--opencode-go-deepseek-v4-1-flash
08-write-implementation-prompt-1 C 2026-11-28T08-38-59--write-implementation-prompt--opencode-go-deepseek-v4-1-flash-2
08-write-implementation-prompt-1 D 2026-11-28T08-41-50--write-implementation-prompt--opencode-go-deepseek-v4-1-flash-2
09-write-implementation-prompt-4 A 2026-11-28T08-41-51--write-implementation-prompt--opencode-go-deepseek-v4-1-flash
09-write-implementation-prompt-4 B 2026-11-28T08-41-52--write-implementation-prompt--opencode-go-deepseek-v4-1-flash
09-write-implementation-prompt-4 C 2026-11-28T08-44-10--write-implementation-prompt--opencode-go-deepseek-v4-1-flash
09-write-implementation-prompt-4 D 2026-11-28T08-44-18--write-implementation-prompt--opencode-go-deepseek-v4-1-flash
10-bootstrap-project-harness-15 A 2026-11-28T08-44-37--bootstrap-project-harness--opencode-go-deepseek-v4-1-flash
10-bootstrap-project-harness-15 B 2026-11-28T08-45-23--bootstrap-project-harness--opencode-go-deepseek-v4-1-flash
10-bootstrap-project-harness-15 C 2026-11-28T08-47-14--bootstrap-project-harness--opencode-go-deepseek-v4-1-flash
10-bootstrap-project-harness-15 D 2026-11-28T08-47-17--bootstrap-project-harness--opencode-go-deepseek-v4-1-flash
11-capture-idea-1 A 2026-11-28T08-49-27--capture-idea--opencode-go-deepseek-v4-1-flash
11-capture-idea-1 B 2026-11-28T08-50-59--capture-idea--opencode-go-deepseek-v4-1-flash
11-capture-idea-1 C 2026-11-28T08-51-41--capture-idea--opencode-go-deepseek-v4-1-flash
11-capture-idea-1 D 2026-11-28T08-52-27--capture-idea--opencode-go-deepseek-v4-1-flash
12-process-inbox-1 A 2026-11-28T08-52-58--process-inbox--opencode-go-deepseek-v4-1-flash
12-process-inbox-1 B 2026-11-28T08-53-23--process-inbox--opencode-go-deepseek-v4-1-flash
12-process-inbox-1 C 2026-11-28T08-54-04--process-inbox--opencode-go-deepseek-v4-1-flash
12-process-inbox-1 D 2026-11-28T08-54-08--process-inbox--opencode-go-deepseek-v4-1-flash
```


Attempts that produced no recorded cell (27) — 9 superseded retries and 18
aborted draws, named so no started draw vanishes:

```
superseded 01-implement-from-prompt-1 B 2026-11-28T01-03-37--implement-from-prompt--opencode-go-deepseek-v4-1-flash
superseded 01-implement-from-prompt-1 C 2026-11-28T01-18-20--implement-from-prompt--opencode-go-deepseek-v4-1-flash
superseded 02-implement-from-prompt-8 C 2026-11-28T02-02-27--implement-from-prompt--opencode-go-deepseek-v4-1-flash
superseded 02-implement-from-prompt-8 D 2026-11-28T02-02-32--implement-from-prompt--opencode-go-deepseek-v4-1-flash
superseded 03-implement-from-prompt-12 A 2026-11-28T02-02-36--implement-from-prompt--opencode-go-deepseek-v4-1-flash
superseded 06-review-code-3 D 2026-11-28T05-44-20--review-code--opencode-go-deepseek-v4-1-flash
superseded 07-review-code-4 A 2026-11-28T05-44-20--review-code--opencode-go-deepseek-v4-1-flash-2
superseded 07-review-code-4 C 2026-11-28T05-44-21--review-code--opencode-go-deepseek-v4-1-flash-2
superseded 07-review-code-4 D 2026-11-28T05-59-43--review-code--opencode-go-deepseek-v4-1-flash
aborted    01-implement-from-prompt-1 B 2026-11-27T23-25-23--implement-from-prompt--opencode-go-deepseek-v4-1-flash
aborted    01-implement-from-prompt-1 B 2026-11-28T00-37-37--implement-from-prompt--opencode-go-deepseek-v4-1-flash
aborted    01-implement-from-prompt-1 C 2026-11-27T23-25-18--implement-from-prompt--opencode-go-deepseek-v4-1-flash
aborted    01-implement-from-prompt-1 C 2026-11-28T00-37-54--implement-from-prompt--opencode-go-deepseek-v4-1-flash
aborted    01-implement-from-prompt-1 D 2026-11-27T23-25-24--implement-from-prompt--opencode-go-deepseek-v4-1-flash
aborted    01-implement-from-prompt-1 D 2026-11-28T01-38-52--implement-from-prompt--opencode-go-deepseek-v4-1-flash
aborted    02-implement-from-prompt-8 A 2026-11-27T23-25-22--implement-from-prompt--opencode-go-deepseek-v4-1-flash
aborted    05-implement-from-prompt-15 A 2026-11-28T02-38-59--implement-from-prompt--opencode-go-deepseek-v4-1-flash
aborted    05-implement-from-prompt-15 B 2026-11-28T02-40-08--implement-from-prompt--opencode-go-deepseek-v4-1-flash
aborted    05-implement-from-prompt-15 C 2026-11-28T02-57-28--implement-from-prompt--opencode-go-deepseek-v4-1-flash
aborted    07-review-code-4 D 2026-11-28T05-49-26--review-code--opencode-go-deepseek-v4-1-flash
aborted    08-write-implementation-prompt-1 A 2026-11-28T05-49-37--write-implementation-prompt--opencode-go-deepseek-v4-1-flash
aborted    08-write-implementation-prompt-1 A 2026-11-28T06-04-32--write-implementation-prompt--opencode-go-deepseek-v4-1-flash
aborted    08-write-implementation-prompt-1 B 2026-11-28T05-49-38--write-implementation-prompt--opencode-go-deepseek-v4-1-flash
aborted    08-write-implementation-prompt-1 B 2026-11-28T06-04-32--write-implementation-prompt--opencode-go-deepseek-v4-1-flash-2
aborted    08-write-implementation-prompt-1 C 2026-11-28T05-49-55--write-implementation-prompt--opencode-go-deepseek-v4-1-flash
aborted    08-write-implementation-prompt-1 C 2026-11-28T06-04-39--write-implementation-prompt--opencode-go-deepseek-v4-1-flash
aborted    08-write-implementation-prompt-1 D 2026-11-28T06-04-45--write-implementation-prompt--opencode-go-deepseek-v4-1-flash
```
## What stays unknown

- **Meaning the records do not capture.** The oracle checks the records and the
  literals it was given. A rewrite can be record-faithful and still read badly;
  the independent review is what covers that gap, and no human review has run.
- **Model behaviour beyond one repetition.** The screen observed C and D once per
  cell; a single repetition cannot separate noise, and the 288-draw wave that
  would repeat three times did not open because the screen returned `keep`.
- **The ceiling's effect.** The 25-word rule is a first cut and part of profile
  v1. The screen measures its effect; no exception is recorded in the corpus.
- **The subset's relation to ASD-STE100.** Profile v1 is an adapted subset in
  this repository's words. No dictionary text is copied, no compliance is
  claimed, and the screen does not test STE.
