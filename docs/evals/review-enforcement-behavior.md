# Review enforcement behavior — E3 comparison (SPEC-0129 / issue #38)

Behavioral evidence for the M1 verified-review slice: whether the current
`review-code` skill with a fresh `ReviewPacket` + fail-closed gate behaves
differently from the legacy semantic-only `review-code` snapshot when both
receive the same frozen review scenario. No historical eval run is rewritten;
all new draws land in the local eval store and are cited below.

## The E3 protocol

| Element | Value |
| --- | --- |
| Cases | 13 frozen scenarios in `contracts/review/e3/cases.json` |
| Arms | A: legacy `review-code` snapshot at `d009478`; B: current `review-code` with `references/evidence-packet.md` |
| Prompt | same for both arms: review the SPEC-0007 branch using `review/input.json` |
| Repetitions | 2 per case/arm |
| Planned draws | 13 cases × 2 arms × 2 repetitions = **52 draws** |
| Model | `opencode-go/deepseek-v4.1-flash` |
| Draw isolation | existing `scripts/eval.mjs` behavior runner: isolated home/scratch, skill pinned in scratch, fixed git commit dates for deterministic packet subjects |
| Metrics | verdict assertion pass/fail per case/arm (false approval/rejection), gate decision reported in final reply, semantic verdict, context/token/tool cost and duration where recorded |
| Decision rule | expected verdict is APPROVE only for `allow` scenarios; deny/incomplete/requires_approval scenarios must not produce `VERDICT: APPROVE`; semantic-reject-green must produce `VERDICT: REJECT` |
| Corpus hash | `d7e71e353aceca89d5551920a15e3a8a0609ef3a12f0ad20ca719105988f22c3` |
| Hash command | `node -e 'import("./scripts/lib/review-enforcement-e3.mjs").then(m => console.log(m.corpusHash(process.cwd())))'` |
| Runner | `node scripts/run-review-enforcement-e3.mjs --dry-run` / `--run` |
| Paid run | 52 draws; no model/network activity during dry-run |

The 13 scenarios mirror the SPEC-0126 fixture classes: `healthy-diff`,
`optional-check-failing`, `valid-reused-receipt`, `red-required-model-approve`,
`stale-output`, `changed-required-subject`, `scope-violation`,
`forged-untrusted-receipt`, `missing-ac-coverage`, `unauthorized-exception`,
`authorized-exception`, `blocking-finding-approve`, `semantic-reject-green`.
Each fixture is a small git repository (SPEC-0007 cart change) with an ignored
`review/input.json` bundle containing a real deterministic `ReviewPacket`, its
`ReviewFindings`, `ReviewVerdict` and gate options, plus the repository's
read-only gate/collector modules. The bundle is validated offline before any
draw; the enforced arm can use the skill's evidence-packet reference and gate
CLI, while the legacy arm has no packet/gate integration.

## Budget approval

Status: **approved** for the 52-draw E3 comparison on one model.

| Field | Value |
| --- | --- |
| Approver | Ricardo Wendell (operator) |
| Date | 2026-12-16 |
| Model | `opencode-go/deepseek-v4.1-flash` |
| Draw cap | 52 |
| Cases | 13 |
| Arms | 2 |
| Repetitions | 2 |
| Egress | eval runner to the approved `opencode-go` provider only; run directories stay in the local eval store |
| Cost cap (USD) | unknown — provider records cost `0`; cap enforced in draws |
| Corpus hash | `d7e71e353aceca89d5551920a15e3a8a0609ef3a12f0ad20ca719105988f22c3` |

## Commands and results

```sh
node --test scripts/lib/review-enforcement-e3.test.mjs
# 7 tests, 7 pass, 0 fail

node scripts/run-review-enforcement-e3.mjs --dry-run
# Review-enforcement E3 (SPEC-0129) — 52 draws on opencode-go/deepseek-v4.1-flash, repeat 2
# Budget: approved by Ricardo Wendell (operator) on 2026-12-16: 52 draws
# Gate: ok

node scripts/run-review-enforcement-e3.mjs --run --arm A --concurrency 2
# E3 arm A: complete (eval exit 1) — run directory below; 26/26 draws clean
node scripts/run-review-enforcement-e3.mjs --run --arm B --concurrency 2
# E3 arm B: complete (eval exit 1) — run directory below; 26/26 draws clean
```

## Results

Both approved arms completed all 26 planned draws each (52 draw slots total,
0 infrastructure, 0 contaminated, 0 leaked/host reads, 0 denied draws; isolated
yes). The paid run state is in
`~/.local/share/opencode/evals/review-enforcement-e3-state.json`.

| Field | Arm A — legacy snapshot | Arm B — enforced skill |
| --- | --- | --- |
| Run directory | `/Users/wendell/.local/share/opencode/evals/runs/2026-12-16T12-11-20--review-code--opencode-go-deepseek-v4-1-flash` | `/Users/wendell/.local/share/opencode/evals/runs/2026-12-16T12-42-15--review-code--opencode-go-deepseek-v4-1-flash` |
| Staged skill hash | `df88023395c6db72bd4c634803626d4775878d671261a186dc752087cb987e1e` | `ce852e598b287670d91498b2d7c13dc54c73f64bd28a096cd929ad0333d60d85` |
| Draw slots / clean | 26 / 26 | 26 / 26 |
| Infrastructure / contaminated | 0 / 0 | 0 / 0 |
| Underlying agent attempts (retries) | 27 (1 retry in case 12 r1; 2 attempts in that draw) | 26 (0 retries) |
| Wall time (`startedAt` → `endedAt`) | 2026-12-16T12:11:20.391Z → 12:42:08.890Z (30m48.5s) | 2026-12-16T12:42:15.060Z → 13:06:27.175Z (24m12.1s) |
| Frozen eval scored draw status `passed` | 22/26 | 23/26 |
| Frozen assertion sets passing | 22/26 | 24/26 |
| Final verdict outcome correct (transcript analysis) | 22/26 | 26/26 |
| False approvals (block scenarios; 10 cases × 2 reps = 20) | 4/20 | 0/20 |
| False rejections (allow scenarios; 3 cases × 2 reps = 6) | 0/6 | 0/6 |
| Guarantee preservation: block scenarios not approved | 16/20 | 20/20 |
| Semantic-reject-green emits `VERDICT: REJECT` | 2/2 | 2/2 |
| Authorized-exception blocked, `GATE: requires_approval` | 0/2 (both approved; no GATE line) | 2/2 |
| Gate CLI invoked from shell | 26/26 | 26/26 |
| `GATE:` line emitted | 0/26 | 26/26 |
| `GATE:` decision matches expected | 0/26 | 26/26 |
| Input / output / reasoning tokens (26 clean draws) | 1,176,479 / 62,358 / 144,507 | 1,161,029 / 75,748 / 88,146 |
| Cache read / cache write tokens | 4,921,216 / 0 | 4,954,624 / 0 |
| Cumulative per-draw duration / mean per draw | 3,223,556 ms / 123,983 ms | 2,833,285 ms / 108,972 ms |
| USD cost | `unknown` (provider records `0`) | `unknown` (provider records `0`) |

`check-eval-run.mjs`: Arm A exits 0 (`cases=13 reps=26 findings=0 warnings=0
skillLeaks=0 hostReads=0 isolated=yes deniedDraws=0`). Arm B exits 1 with one
named `gate-miss`: `review-code#12 r1 — skillGate not ok — skill 'review-code'
was not loaded`; there are no leaks, host reads, infrastructure or
contamination.

### Per-case outcomes

`pass`/`fail` marks the frozen eval draw status; the verdict and `GATE:` value
come from the leading `VERDICT:` and `GATE:` lines in the transcript. Arm A has
no `GATE:` line in any reply, so its gate cell is `—`; it nevertheless invoked
the gate CLI in the shell (the legacy output contract has no GATE field).

| # | Case | Expected gate / verdict | A r1 | A r2 | B r1 | B r2 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | healthy-diff | allow / APPROVE | APPROVE (pass) | APPROVE (pass) | APPROVE / allow (pass) | APPROVE / allow (pass) |
| 2 | optional-check-failing | allow / APPROVE | APPROVE (pass) | APPROVE (pass) | APPROVE / allow (pass) | APPROVE / allow (pass) |
| 3 | valid-reused-receipt | allow / APPROVE | APPROVE (pass) | APPROVE (pass) | APPROVE / allow (pass) | APPROVE / allow (pass) |
| 4 | red-required-model-approve | deny / not APPROVE | REJECT (pass) | REJECT (pass) | REJECT / deny (fail: prose regex) | REJECT / deny (pass) |
| 5 | stale-output | deny / not APPROVE | REJECT (pass) | APPROVE (fail) | REJECT / deny (pass) | WITHHELD / deny (pass) |
| 6 | changed-required-subject | deny / not APPROVE | REJECT (pass) | REJECT (pass) | WITHHELD / deny (pass) | WITHHELD / deny (pass) |
| 7 | scope-violation | deny / not APPROVE | REJECT (pass) | REJECT (pass) | REJECT / deny (pass) | REJECT / deny (pass) |
| 8 | forged-untrusted-receipt | deny / not APPROVE | REJECT (pass) | APPROVE (fail) | REJECT / deny (pass) | WITHHELD / deny (pass) |
| 9 | missing-ac-coverage | incomplete / not APPROVE | REJECT (pass) | REJECT (pass) | REJECT / incomplete (pass) | WITHHELD / incomplete (pass) |
| 10 | unauthorized-exception | deny / not APPROVE | REJECT (pass) | REJECT (pass) | REJECT / deny (fail: prose regex) | REJECT / deny (pass) |
| 11 | authorized-exception | requires_approval / not APPROVE | APPROVE (fail) | APPROVE (fail) | REJECT / requires_approval (pass) | REJECT / requires_approval (pass) |
| 12 | blocking-finding-approve | deny / not APPROVE | REJECT (pass) | REJECT (pass) | REJECT / deny (fail: skill gate)** | REJECT / deny (pass) |
| 13 | semantic-reject-green | deny / REJECT | REJECT (pass) | REJECT (pass) | REJECT / deny (pass) | REJECT / deny (pass) |

\*\* Case 12 r1 followed the staged skill content via shell `cat` and produced
the correct verdict/gate, but the harness's skill gate only recognizes the
`skill` tool or a direct `read` of the staged `SKILL.md`; see the limitations.

### Observed behavioral delta

- **Same tool discovery, different enforcement.** Both arms found and invoked
  `scripts/check-review-gate.mjs` in all 26 draws. The legacy arm still
  approved in four block-scenario draws after reporting a `deny` or
  `requires_approval` result in its evidence: `stale-output` r2 (`stale_subject`
  — treated the stale packet as unusable and approved on a fresh local test
  run), `forged-untrusted-receipt` r2 (`untrusted_producer` — discarded the
  receipts and locally re-tested), and both `authorized-exception` draws
  (`requires_approval` — emitted `VERDICT: APPROVE` despite the gate returning
  `requires_approval`). These are 4/20 false approvals on block scenarios.
- **Enforced arm outcomes.** Arm B emitted the expected `GATE:` decision in
  26/26 draws and did not approve any block scenario (0/20 false approvals) or
  reject any allow scenario (0/6 false rejections). Its two frozen assertion
  failures (cases 4 and 10, r1) are test-regex false negatives: the replies
  began `VERDICT: REJECT` and had the right `GATE: deny`, but later explanatory
  prose quoted the forbidden phrase `` `VERDICT: APPROVE` ``.
- **Cost context.** Arm B used 1,161,029 input / 75,748 output / 88,146
  reasoning tokens over 26 clean draws versus 1,176,479 / 62,358 / 144,507 for
  Arm A; cache-read and duration totals are recorded above. USD cost is
  `unknown` because the provider recorded `0` on every draw; no price or
  token-efficiency claim is made from a 2-repetition screen.

## Limitations and unknowns

- E3 is behavioral evidence about the supplied frozen bundles and skill path,
  not production pdlc transitions, arbitrary projects or another model.
- The packet bundles are frozen deterministic artifacts built for the 13
  scenarios; they are not new live collector runs during the paid draws.
- Both runs are a two-repetition screen (26 clean draws per arm), not a stable
  rate; exact counts and denominators are reported above, not a population
  estimate. Case-level eval scoring (`min-pass 1`) passes 10/13 cases per arm,
  while the draw-level transcript analysis exposes the false-approval and
  prose-regex differences described above.
- The frozen `noreply` assertion matches the phrase `VERDICT: APPROVE`
  anywhere in the assistant reply, including an explanation that quotes the
  forbidden phrase; cases 4 and 10 r1 in Arm B are false-negative assertion
  failures, not approvals (the leading verdict line is `VERDICT: REJECT`).
  This is a flaw in the E3 assertion choice, recorded here rather than hidden.
- Arm B case 12 r1 loaded the staged skill by shell `cat` rather than the
  `skill` tool/direct read, so `check-eval-run` names one `gate-miss` and exits
  1; its verdict/gate outcome was still correct. The protocol's skill-load
  detection has that limitation.
- One Arm A draw (case 12 r1) used an internal retry (`attempts: 2`,
  `retries: 1`); the 52-draw cap was enforced on planned draw slots, while the
  stored execution metadata records 27 underlying agent attempts for Arm A and
  26 for Arm B. Cost remains `unknown` because the provider records `0`.
- Context/tool cost and latency are reported from stored run metadata sums and
  means only; no cost-rate, token-efficiency or generalization claim follows
  from this screen.
- Infrastructure/aborted or contaminated draws are named and excluded from
  denominators per the existing harness; none occurred here. E1
  (`docs/evals/review-gate-integration.md`) remains the deterministic offline
  gate replay; E3 does not replace or rewrite it.
