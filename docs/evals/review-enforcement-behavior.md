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
# pending

node scripts/run-review-enforcement-e3.mjs --dry-run
# pending
```

## Results

Pending the approved paid run. Nothing in this section is a result until the
run directories are cited.

## Limitations and unknowns

- E3 is behavioral evidence about the supplied frozen bundles and skill path,
  not production pdlc transitions, arbitrary projects or another model.
- The packet bundles are frozen deterministic artifacts built for the 13
  scenarios; they are not new live collector runs during the paid draws.
- USD cost is `unknown` because the provider records cost `0`; cap enforcement
  is in draws. Context/tool cost and latency are reported from stored run
  metadata only where recorded.
- Infrastructure/aborted or contaminated draws are named and excluded from
  denominators per the existing harness; if no clean draw remains, the result
  is reported as inconclusive, not a pass rate.
- E1 (`docs/evals/review-gate-integration.md`) remains the deterministic offline
  gate replay; E3 does not replace or rewrite it.
