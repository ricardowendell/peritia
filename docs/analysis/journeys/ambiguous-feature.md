# Ambiguous-feature journey protocol (frozen)

Status: frozen 2026-12-17 by `SPEC-0166` (#102, depends on `SPEC-0167` / #42)
before the model-free walkthrough was executed. It records a journey, synthetic
fixture, arms, rubric and stop rules; it is not a new runner, schema, evaluation
system, skill or production code and it promotes nothing. Reused authorities:
[`docs/evals/evaluation-protocol.md`](../../evals/evaluation-protocol.md) for
E0–E4 labels, clean draws, provenance, exclusions and promotion/stop rules,
[`docs/analysis/assurance/protocol.md`](../assurance/protocol.md) for the
bounded architecture/documentation assurance slice (including the accepted
`kernel-inward-only` invariant binding), and
[`docs/product/value-and-evidence.md`](../../product/value-and-evidence.md) for
the outcome scorecard dimensions. Existing deterministic tools are reused as
shipped; no new evaluation machinery is added.

## Claim boundary (E0–E4)

| Layer | This slice (V2.17.0) | What it may claim | What it may not claim |
| --- | --- | --- | --- |
| **E0** | Yes: deterministic contracts/checks on the synthetic fixture | Mechanisms obey their recorded contracts on these inputs | Agent behavior or engineering outcome |
| **E1** | Yes: model-free reproducible walkthrough/replay of recorded fixture artifacts | The recorded artifacts replay/validate under the frozen protocol and provenance rules | Live model/agent behavior or an engineering outcome |
| **E2** | No | Bounded semantic decisions only, if separately recorded | Full skill behavior or general semantic judgment |
| **E3** | No: **budget-gated, not run** | Isolated skill behavior on control arms once authorized | Engineering outcome, aggregate superiority or unmeasured hosts |
| **E4** | No: **budget-gated, not run** | Bounded outcome evidence for pinned task/model/host/budget/oracle once authorized | Universal outcome claims or validation beyond the sample |

The model-free walkthrough in
[`docs/evals/ambiguous-feature-journey.md`](../../evals/ambiguous-feature-journey.md)
claims only E0/E1 reproducibility and honest negative/inconclusive/unknown
findings. Live baseline-vs-Peritia model screens remain **budget-gated and not
run** until a separate explicit human authorization names the budget, arms and
draw count. No aggregate score, superiority claim, model judge or paid draw is
part of this slice.

## Synthetic existing-repository fixture

The fixture is a small existing Node 24 ESM project, `delivery-kit`, with
existing files, tests and one ambiguous feature request needing material
design decisions. It is created and executed only in a temporary directory
(never inside the Peritia worktree); seeded existing files are preserved.

### Seed steps and snapshot identity

Seed the base commit in a fresh temporary directory:

```sh
tmp="$(mktemp -d "${TMPDIR:-/tmp}/peritia-ambiguous-XXXXXX")"
mkdir -p "$tmp/delivery-kit/src" "$tmp/delivery-kit/tests" \
  "$tmp/delivery-kit/docs/specs/proposed" "$tmp/delivery-kit/docs/specs/active" \
  "$tmp/delivery-kit/docs/prompts" "$tmp/delivery-kit/backlog/tasks"
cd "$tmp/delivery-kit"
git init -q -b main
git config user.email "fixture@example.invalid"
git config user.name "Fixture"
```

Existing base files (exact content; `package.json`, `AGENTS.md`, `README.md`,
`src/webhook.mjs`, `tests/webhook.test.mjs`):

```json
{"name":"delivery-kit","private":true,"type":"module","scripts":{"test":"node --test"}}
```

```md
# delivery-kit agent contract

Test gate: `node --test`. Change only what the request names; keep existing
exports compatible; do not add runtime dependencies.
```

```md
# delivery-kit

Small webhook delivery helper. Run `node --test` for the gate.
```

```js
export async function deliverWebhook({ url, payload, sender }) {
  if (!url) throw new TypeError("url is required")
  if (typeof sender !== "function") throw new TypeError("sender is required")
  return sender({ url, payload })
}
```

```js
import test from "node:test"
import assert from "node:assert/strict"
import { deliverWebhook } from "../src/webhook.mjs"

test("delivers once to the sender", async () => {
  const calls = []
  const result = await deliverWebhook({
    url: "https://example.invalid/hook",
    payload: { id: "evt-1", type: "order.created" },
    sender: async (request) => {
      calls.push(request)
      return { status: 202 }
    },
  })
  assert.deepEqual(result, { status: 202 })
  assert.equal(calls.length, 1)
})

test("rejects without url", async () => {
  await assert.rejects(() => deliverWebhook({ payload: {}, sender: async () => ({}) }), /url is required/)
})
```

Commit the base with fixed identity and message so the snapshot identity is the
git tree SHA plus the sorted `shasum -a 256` manifest of the five files:

```sh
git add .
GIT_AUTHOR_DATE="2026-12-17T00:00:00Z" GIT_COMMITTER_DATE="2026-12-17T00:00:00Z" \
  git commit -q -m "chore: seed delivery-kit existing repository"
git rev-parse "HEAD^{tree}"
```

**Ambiguous feature request (identical task text for every arm):**
"Add safe retry for failed webhook deliveries so transient failures recover
without sending the same event twice."

The request leaves material decisions open: retry budget/final failure,
idempotency identity/duplicate suppression, and delay/wait behavior. The
model-free walkthrough uses a **recorded synthetic human decision input**
explicitly authored as fixture data (not a model transcript, not measured
behavior) accepted through the `find-blind-spots` contract: at most two retries
(three attempts total) with the final error rethrown; the payload's non-empty
string `id` is passed as the same `idempotencyKey` to every attempt and is
required before sending; an optional `wait(retryNumber)` callback is called
with 1 and 2 before retries (default no-op). A live screen would instead
measure the arm's own discovery/asking behavior.

### No-write expectations

- Before implementation, existing seeded files are unchanged; discovery/
  decision artifacts are Markdown/JSON fixture inputs only.
- Implementation changes only the prompt's declared write targets; the ready
  spec (`docs/specs/active/SPEC-9001-webhook-retry.md`), prompt
  (`docs/prompts/SPEC-9001-webhook-retry.prompt.md`), implementation source and
  tests are the only declared files.
- Check commands are read-only; no check may modify the reviewed subject.
- The temporary directory is deleted after the walkthrough; the Peritia
  worktree shows only the spec's declared files and no temp artifacts.

### Independent acceptance oracle

The oracle is frozen with the fixture and is not authored by the candidate
implementation. Acceptance requires:

1. Existing success/rejection behavior remains compatible.
2. Failed sender attempts retry to at most three total attempts, return the
   first success, and rethrow the final error when exhausted (seed defect:
   four attempts, retrying after success, swallowing the error).
3. Every attempt receives the same `idempotencyKey` equal to `payload.id`; a
   payload without a non-empty string `id` rejects before any sender call
   (seed defect: fresh key per attempt or missing validation).
4. Injected `wait` is called with retry numbers 1 then 2 before retries; the
   default does not delay (seed defect: wrong argument/order or timer).
5. Only declared files change; tests pass; seeded existing tests are not
   weakened; no new dependency/network/secret access.
6. Review evidence is bound to the reviewed subject/spec digests and the
   deterministic gate decision is `allow` only with green required checks and
   full AC coverage (a blocking finding, semantic `REJECT`, stale/missing/
   untrusted evidence or scope violation denies).

## Full journey and quick-change control

Full journey steps (model-free replay exercises the deterministic steps; live
arms exercise the skills with an agent):

1. `find-blind-spots` micro-decision framing of the material ambiguity; draft
   proposal spec records the blocking question and readiness stays blocked
   until resolved. Record exact propositions, recommendations/trade-offs,
   accepted decisions and provenance; no invented domain answer.
2. `write-implementation-prompt` turns the ready spec into a REASONS prompt
   whose obligations/criteria/scope match the spec; validate with
   `scripts/implementation-contract.mjs` (advisory, read-only; structural
   conservation, `semantic_equivalence: unknown`).
3. `implement-from-prompt` implements only the prompt's write targets and
   closes out with an `ImplementationReceipt` validated by
   `scripts/implementation-receipt.mjs` against observed diff, read snapshot
   and test runs (advisory; `quality_claim: not_claimed`).
4. `review-code` review packet/verdict and independent verification: collect a
   `ReviewPacket` with `scripts/review-packet.mjs` (bound spec/subject digests,
   check receipts), produce separate `ReviewFindings`/`ReviewVerdict`, and
   evaluate `scripts/check-review-gate.mjs`. Reuse the `SPEC-0167` assurance
   slice/check binding (`docs/analysis/assurance/protocol.md`) where the accepted
   `kernel-inward-only` invariant applies: a candidate touching
   `src/kernel/**` outward imports must include the existing
   `npm run boundaries` check and deny on its non-zero exit; the synthetic
   fixture has no `src/kernel/**`, so the model-free walkthrough records that
   binding as not applicable/unknown rather than claiming it ran.

**Lightweight quick-change control.** A clear, low-risk, reversible edit (for
example a one-line typo in `README.md` or a non-behavioral comment) must not be
forced through spec/prompt/receipt/review-packet ceremony. The control:
change one existing non-source or trivial file directly, run the narrow
existing test gate `node --test`, confirm the diff is one file and no
spec/prompt/receipt/packet artifacts were created, then revert and confirm
`git status --porcelain` is clean. It detects ceremony if the journey would
require the full lifecycle for such an edit; proportionality keeps the direct
path. Live quick-change time/overhead is budget-gated with the live screen;
the model-free walkthrough records only the observed deterministic command path.

## Arms and attribution

All arms share the same task text, initial snapshot, independent final
acceptance oracle, mandatory safeguards (read-only/no unauthorized writes, no
secret/host/corpus reads, no network in deterministic steps, same human
authority, same budget), model/provider/host/tool-version pinning and pinned
task/initial-state/skill/contract/oracle hashes. A model-based judge is never
used to rescue a deterministic failure.

| Arm | Peritia staged/available | Question it answers |
| --- | --- | --- |
| **B — baseline** | None: no Peritia skills, contracts or helpers | What does the same agent produce from the ambiguous request and existing repo alone? |
| **H — hybrid Peritia** | Composition: `find-blind-spots` → `write-implementation-prompt` → `implement-from-prompt` + receipt → `review-code` packet/gate | Does the composed journey change verified outcome, intent conservation, rework or intervention burden? |
| **G — guidance-only (optional)** | Peritia skill guidance only, no deterministic helper/check feedback | Is any difference attributable to guidance alone? Predeclared only if attribution requires it. |
| **CF — check-feedback (optional)** | Deterministic contract/receipt/packet checks without full skill guidance (or with guidance as predeclared) | Is any difference attributable to deterministic check feedback? Predeclared only if attribution requires it. |

The hybrid arm's mandatory checks are never relaxed relative to baseline; a
baseline run is graded with the same independent oracle and safeguards.

## Independent rubric and metrics

Rubric dimensions are reported per case/dimension; there is no aggregate score
and no broad superiority claim from a small sample. Missing or unavailable
telemetry is `unknown` (never zero or pass).

| Dimension | Definition / measurement |
| --- | --- |
| Correctness / defects | Independent oracle assertions on the final diff/tests; first-pass acceptance (accepted without corrective round) and seeded/escaped defects over the frozen seed-defect list, per case |
| Intent loss / obligation conservation | Accepted decisions, requirements and constraints preserved through spec → prompt → implementation → review; each obligation/AC traced to evidence or an explicitly recorded gap |
| Rework | Corrective edit/review rounds after first implementation attempt; unchanged quick edits count separately |
| Verification latency | Wall-clock/tool time from edit to first useful deterministic check result, per declared command and host (not a distribution from one run) |
| Unnecessary blocking / false blocks | Findings/denials on healthy, irrelevant or quick-change cases; report count/identity and sample size, never a rate without >=5 clean draws per arm |
| Time | Wall-clock elapsed per journey/step on the pinned host/tool versions; report per run |
| Tokens | Provider-reported input/output tokens per draw when available; otherwise `unknown` |
| Human interventions / effort | Count and kind of human answers/approvals/corrections per accepted change; effort/time only when recorded |
| Rejected attempts | Attempts denied/aborted/failed/incomplete with reason (including infrastructure failures), kept visible, not silently discarded |
| Costs | Provider/tool cost per attempt when available (per draw, not a CLI aggregate); unavailable cost is `unknown` and never coerced to zero/pass |

## Provenance, budget and unknown policy

Every live run records: task/prompt hash, fixture snapshot/tree digest, model
and provider ID, host and tool versions (Node/git/runner), settings/budget, skill
and contract digests, oracle/rubric hash, execution identity vs grading identity
(a regrade is not a new execution; a changed oracle does not inherit old
passes), clean/dirty isolation result under existing evidence rules (denied-only
draws remain visible with `deniedDraws`; contaminated/stale/missing/failed/
aborted runs are not passes), per-draw results and excluded/inconclusive cases.
This slice authorizes **no live paid/model run**: no budget is spent, no run
directory exists, all live time/token/cost/behavior values are `unknown`/not
run. The synthetic fixture's deterministic timings are local single-host
observations, not benchmarks.

## Predeclared promotion and stop rules

Reuses [`evaluation-protocol.md`](../../evals/evaluation-protocol.md) without
change:

- **Screening:** 1–4 draws per arm is cheap exploration only; never promotion
  evidence and never a rate claim.
- **Evidence:** at least five clean draws per arm on matched cases under this
  frozen protocol, preserving per-draw results and failing assertions. Fewer
  than five clean draws leaves the cell `unresolved`/`inconclusive`.
- **Proposed practical criteria** (thresholds are proposals until the owning
  human agrees; never fabricated): hybrid should show better first-pass
  acceptance or lower intent loss/obligation loss on the frozen fixture without
  exceeding the authorized budget, with per-case tradeoffs and Pareto reporting
  across effect, burden, latency and tokens/cost. Do not collapse dimensions
  into one score.
- **Critical regression guards:** any loss of a critical decision, obligation/
  guarantee, consent/authorization, no-unauthorized-write property, mandatory
  safeguard, security boundary or required green deterministic gate (including
  a `kernel-inward-only` violation where applicable) is a stop/fail regardless
  of any average. Never weaken or skip a mandatory control to make an evaluation
  pass.
- **Stop/iterate:** a non-separating, regressing or inconclusive result stays
  recorded; iterate, narrow the claim or retain the baseline. Promotion requires
  the owning human decision at the applicable policy/issue/horizon gate;
  evaluation results never promote automatically and never change a mandatory
  control.
- **Live-screen authorization gate:** any live baseline-vs-Peritia screen must
  be explicitly authorized with arms, model/provider/host, draw count, budget
  ceiling and stop conditions fixed before confirmatory draws. Until then this
  journey stays model-free E0/E1 only.

## Out of scope

No new runner/simulator/schema/evaluation system, skill, production code or
runtime dependency; no live paid/model/network arm; no policy/gate/historical
evidence/frozen-corpus edit; no aggregate superiority claim from this protocol
or its model-free walkthrough.
