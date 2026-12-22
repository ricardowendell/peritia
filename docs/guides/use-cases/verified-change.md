# Verified change

## Problem

An ambiguous feature request in an existing repository needs material design
decisions kept through specification, implementation and review. You want a
reproducible way to see the existing capabilities compose without adding a new
runner or claiming an unmeasured outcome.

## Prerequisites

An agent host with the Peritia skills listed below installed as described in
[getting started](../getting-started.md), or a disposable checkout plus Node 24
and git for the model-free deterministic walkthrough. The frozen protocol is
[ambiguous-feature](../../analysis/journeys/ambiguous-feature.md); the executed
model-free evidence is
[ambiguous-feature journey](../../evals/ambiguous-feature-journey.md). The
canonical capability claims are in
[capability value sheets](../../capabilities.md), the measurement model in
[value and evidence](../../product/value-and-evidence.md), and the assurance
slice in
[architecture assurance](../../evals/architecture-assurance.md) /
[assurance protocol](../../analysis/assurance/protocol.md).

## Full journey

1. **Discover material ambiguity.** Use
   [find-blind-spots](../../../skills/find-blind-spots/SKILL.md) with the
   existing repository request. Ask one concrete micro-decision at a time,
   keep unresolved blocking questions open, and record accepted decisions with
   their trade-offs and provenance. In the model-free walkthrough,
   `scripts/spec-contract.mjs` reports `BLOCKED` while blocking questions
   remain and `READY` after the recorded synthetic decisions.
2. **Write the implementation prompt.** Use
   [write-implementation-prompt](../../../skills/write-implementation-prompt/SKILL.md)
   from the `ready` spec, then check the prompt read-only with
   `scripts/implementation-contract.mjs --spec <spec> --prompt <prompt> --root <repo>`
   (`--stamp` prints the digest-bound prompt without writing). It conserves
   obligations, ACs and exact write/read scope; `semantic_equivalence` stays
   `unknown`.
3. **Implement and close out.** Use
   [implement-from-prompt](../../../skills/implement-from-prompt/SKILL.md)
   within the prompt's declared write targets, run the project test gate, and
   validate an `ImplementationReceipt` against observed diff, read snapshot and
   test runs with
   `scripts/implementation-receipt.mjs --receipt <receipt> --context <context>`.
   It is advisory, reports `quality_claim: not_claimed`, and rejects failing or
   out-of-scope evidence.
4. **Review with bound evidence.** Use
   [review-code](../../../skills/review-code/SKILL.md) with a fresh
   `ReviewPacket` collected read-only by `scripts/review-packet.mjs` (bound
   spec/subject digests and check receipts) and evaluate separate
   `ReviewFindings`/`ReviewVerdict` with `scripts/check-review-gate.mjs`. A
   blocking finding, semantic `REJECT`, stale/missing/untrusted evidence or
   scope violation yields a non-allow decision. Where the change touches
   `src/kernel/**`, include the accepted `kernel-inward-only` check
   (`npm run boundaries`) from the assurance slice; a non-zero exit denies.
5. **Keep quick reversible edits light.** A small clear edit (for example a
   one-word README fix) takes direct targeted verification (`node --test`),
   creates no spec/prompt/receipt/packet, and reverts cleanly. The full journey
   does not force lifecycle ceremony onto it.

## Reproduce the model-free walkthrough

Follow the fixture seed in the
[protocol](../../analysis/journeys/ambiguous-feature.md#synthetic-existing-repository-fixture)
in a temporary directory, then run the existing deterministic scripts from this
checkout against that temp fixture. The evidence page records exact inputs,
commands, outputs and digests; no model, network or paid draw is used. Confirm
the temp directory is removed and the worktree is clean afterwards.

## Evidence and comparison

The model-free walkthrough claims **E0/E1 reproducibility only**: the
deterministic contracts and checks behaved as specified on the recorded
synthetic fixture, including negative probes (blocked readiness, missing
obligation, failing evidence, out-of-scope change, denied gate). It does not
claim live agent behavior or outcome superiority. The frozen protocol predeclares
matched baseline vs hybrid Peritia arms (plus optional guidance-only and
check-feedback attribution), an independent rubric, per-dimension metrics,
budget/unknown policy and promotion/stop rules reusing
[evaluation-protocol](../../evals/evaluation-protocol.md); live
baseline-vs-Peritia model screens are **budget-gated and not run** until a
separate explicit human authorization. Unmeasured time, tokens, cost, human
intervention, false-block and outcome values stay `unknown`.

The [use-cases index](README.md) tracks status; pending live demonstrations are
not measured outcomes.

## External consumer preparation

A real external-consumer journey in `sas-to-dbx-accelerator` is frozen in the
[external consumer protocol](../../analysis/journeys/external-consumer.md)
against pinned `v1.1.0-preview.1`; the model-free preparation and validation
record is
[external consumer preparation](../../evals/external-consumer-preparation.md).
It covers the pinned artifact, frozen external snapshot/task, baseline vs
hybrid-Peritia arms, independent oracle, rubric and budget policy. Only
model-free preparation is recorded on that preparation page. A later separately
authorized one-draw-per-arm live screening is recorded in
[`external-consumer-screening.md`](../../evals/external-consumer-screening.md):
hybrid completed with the task oracle green; baseline hit the 600s ceiling with
lint/test failures and missing required artefacts. It is E4 screening only — not
a rate claim, promotion evidence or aggregate superiority claim. A later
separately authorized five-valid-draw-per-arm confirmatory cell is recorded in
[`external-consumer-confirmatory.md`](../../evals/external-consumer-confirmatory.md):
after three infrastructure-only exclusions, baseline accepted 1/5 (one exit-0
draw in ~279s) and hybrid accepted 0/5 (all five timed out at 600s); E4 bounded
evidence only, not a rate, separator or superiority claim. The Radar V35
refinement (discovery/UX scenario and reference-excerpt comparison) is a
separate follow-up.
