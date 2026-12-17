---
id: SPEC-0124
title: The offline decision corpus is extended with REASONS and Luminary cases
status: implemented
priority: P1
task: TASK-148
milestone: V2.0.0
capabilities:
  - evals
created_at: 2026-12-15
updated_at: 2026-12-15
source_docs:
  - backlog/tasks/task-148 - evals-extend-the-offline-bounded-decision-corpus-for-REASONS-and-Luminary-decisions.md
  - https://github.com/ricardowendell/peritia/issues/29
  - docs/strategy/v2/reconciliation.md
  - docs/milestones/V2.0.0.md
related_decisions: []
depends_on: []
blocks: []
files:
  - docs/analysis/semantic-decisions/extension/cases/ext-ambi-01.json
  - docs/analysis/semantic-decisions/extension/cases/ext-ambi-02.json
  - docs/analysis/semantic-decisions/extension/cases/ext-ambi-03.json
  - docs/analysis/semantic-decisions/extension/cases/ext-ambi-04.json
  - docs/analysis/semantic-decisions/extension/cases/ext-diag-01.json
  - docs/analysis/semantic-decisions/extension/cases/ext-diag-02.json
  - docs/analysis/semantic-decisions/extension/cases/ext-diag-03.json
  - docs/analysis/semantic-decisions/extension/cases/ext-diag-04.json
  - docs/analysis/semantic-decisions/extension/cases/ext-enta-01.json
  - docs/analysis/semantic-decisions/extension/cases/ext-enta-02.json
  - docs/analysis/semantic-decisions/extension/cases/ext-enta-03.json
  - docs/analysis/semantic-decisions/extension/cases/ext-enta-04.json
  - docs/analysis/semantic-decisions/extension/contexts/ext-ambi-01.md
  - docs/analysis/semantic-decisions/extension/contexts/ext-ambi-02.md
  - docs/analysis/semantic-decisions/extension/contexts/ext-ambi-03.md
  - docs/analysis/semantic-decisions/extension/contexts/ext-ambi-04.md
  - docs/analysis/semantic-decisions/extension/contexts/ext-diag-01.md
  - docs/analysis/semantic-decisions/extension/contexts/ext-diag-02.md
  - docs/analysis/semantic-decisions/extension/contexts/ext-diag-03.md
  - docs/analysis/semantic-decisions/extension/contexts/ext-diag-04.md
  - docs/analysis/semantic-decisions/extension/contexts/ext-enta-01.md
  - docs/analysis/semantic-decisions/extension/contexts/ext-enta-02.md
  - docs/analysis/semantic-decisions/extension/contexts/ext-enta-03.md
  - docs/analysis/semantic-decisions/extension/contexts/ext-enta-04.md
  - docs/analysis/semantic-decisions/extension/manifest.json
  - docs/analysis/semantic-decisions/extension/replay/manifest.json
  - docs/analysis/semantic-decisions/extension/replay/payloads/injected-text.json
  - docs/analysis/semantic-decisions/extension/replay/payloads/malformed.json
  - docs/analysis/semantic-decisions/extension/replay/payloads/stale-digest.json
  - docs/analysis/semantic-decisions/extension/replay/payloads/valid-abstain.json
  - docs/analysis/semantic-decisions/extension/replay/payloads/valid-entails.json
  - docs/analysis/semantic-decisions/README.md
  - docs/evals/semantic-decisions-extension.md
  - scripts/check-decision-corpus.mjs
  - scripts/lib/decision-contract.test.mjs
  - docs/specs/active/SPEC-0124-offline-semantic-decision-extension.md
tests:
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0124-offline-semantic-decision-extension.md
  - node scripts/check-decision-corpus.mjs docs/analysis/semantic-decisions/extension
  - node scripts/check-decision-replay.mjs docs/analysis/semantic-decisions/extension/replay
  - node --test scripts/lib/decision-contract.test.mjs scripts/lib/decision-replay.test.mjs
  - node scripts/eval.mjs check --root skills
---

# SPEC-0124: The offline decision corpus is extended with REASONS and Luminary cases

> **Next offline #29 slice, groomed 2026-12-15 for `V2.0.0` (M0).** Reuses the
> frozen SPEC-0111 contract and SPEC-0113 replay adapter; no model call and no
> provider selection.

## Purpose

SPEC-0111 froze an 80-case bounded-decision contract and rules-only baseline;
SPEC-0113 added an offline replay adapter. Issue #29's V2 refinement now asks
for nonduplicative E2 fixtures covering compact REASONS obligation/modality
preservation, applicability, and Luminary fact-vs-judgment decisions, including
ambiguity/abstention, negation, conflicting authority and safeguard omission.
This slice extends the corpus without rewriting the historical frozen corpus and
without authorizing live inference.

## User Outcome

A reader can run the existing model-free decision checker and replay checker
over an extension corpus and see per-family outcomes, critical misses,
abstentions, repeatability and limitations for REASONS/Luminary semantic
decisions, with zero paid draws and an explicit statement that provider
selection and live evaluation remain unauthorized.

## Scope

- **F0 — extension corpus.** Add a sibling frozen corpus under
  `docs/analysis/semantic-decisions/extension/` with its own `manifest.json`,
  `cases/` and `contexts/`, reusing contract version `1.0.0`, the existing
  families (`diagnostic-classification`, `relevance-ranking`,
  `entailment-preservation`, `ambiguity-classification`,
  `correction-classification`), question kinds and existing `FEATURES`
  vocabulary only — no new contract version, families or feature labels. Do not
  edit the original corpus or `decision-contract.mjs`. Make the checker's
  case-count bounds additive/manifest-declared (`minCases`/`maxCases` or
  equivalent) with backward-compatible defaults 60–100 for the original corpus,
  and add a regression test proving original validation/messages behavior is
  preserved. Include at least 12 nonduplicative cases across at least three
  families and all three splits, with two independent annotations/adjudication
  per corpus rules; the extension manifest declares its matching bounds and
  required-feature coverage:
  - REASONS obligation vs preference and MUST/MUST_NOT modality preservation
    (e.g., entailment/diagnostic tasks where weakening a prohibition or
    promoting a suggestion changes the label);
  - applicability/ambiguity (does a requirement apply to this activity/scope,
    or is the right answer abstain/unknown?);
  - Luminary fact-versus-judgment (observed fact vs semantic judgment, scanner
    unknown/error vs finding, healthy vs defect);
  - adversarial cases for negation, conflicting authority, safeguard omission,
    stale/irrelevant evidence and prompt injection where nonduplicative.
  Each case freezes its context digest, provenance and expected label; the
  extension is frozen before baseline measurement.
- **F1 — offline baseline and replay.** Run the existing rules arm
  (`check-decision-corpus.mjs`) over the extension corpus and add an extension
  replay folder `extension/replay/{manifest.json,payloads/*.json}` with at least
  six recorded payload shapes (valid, abstain, malformed, stale digest,
  oversized/injected, transport error) exercised through the existing
  `check-decision-replay.mjs` adapter. Do not add provider clients, credentials,
  live calls or a new contract version.
- **F2 — report.** Add `docs/evals/semantic-decisions-extension.md` recording
  corpus hash, split/family counts, rules baseline outcomes/precision/recall
  (or named outcome table where labels do not support a rate), critical misses,
  abstentions, replay outcomes, repeatability check (two identical runs) and
  limitations; state zero paid draws and that no provider is selected. Update
  the semantic-decisions README to link the extension without altering the
  original frozen corpus hash/record; leave `docs/evals/coverage.md` unchanged to
  avoid overlapping file ownership with parked specs.
- **F3 — bounded tests/checks.** Existing checker/replay tests pass, including a
  new regression test for the manifest-declared count bounds; the extension
  validates through the existing CLIs; no changes to
  `scripts/lib/decision-contract.mjs`, `decision-replay.mjs`, corpus fixtures
  under `evals/`, `eval.mjs`, stored runs or dependencies.

**Blast radius.** New extension corpus/replay files, one report, a README link
and an additive backward-compatible manifest count-bound change plus test in
`scripts/check-decision-corpus.mjs`/`scripts/lib/decision-contract.test.mjs`. No
skill, harness, policy, coverage table, contract version or historical corpus
change.

## Non-Goals

- Live/paid inference, provider adapter activation, credentials or network
  calls; no provider selection or pricing claim.
- Changing contract version `1.0.0`, existing families/features or the original
  80-case corpus.
- A new evaluation framework, assertion kind, runner command/flag or dependency.
- Implementing full REASONS evolution (#40/#39) or adaptive Luminary behavior
  (#43); this only adds discriminating decision fixtures.

## Flow

1. Read existing contract/manifest/replay formats and original corpus; choose
   nonduplicative REASONS/Luminary cases.
2. Freeze extension manifest, cases/contexts and provenance; record tree hash.
3. Run rules baseline offline; record exact command and output.
4. Add extension replay payloads/manifest; run replay checker.
5. Write report with outcomes, critical misses, abstentions, repeatability and
   limits; add README link.
6. Run named checks/gates; confirm original corpus tree hash unchanged.

## Acceptance Criteria

1. Extension corpus is frozen with own manifest/cases/contexts/provenance,
   reuses contract `1.0.0` and existing family/feature vocabulary only, has at
   least 12 cases across at least three families and three splits, and covers
   REASONS obligation/modality/safeguard, applicability/ambiguity and Luminary
   fact-vs-judgment plus negation/conflicting-authority/injection cases.
2. `scripts/check-decision-corpus.mjs` accepts manifest-declared case-count
   bounds with original defaults 60–100 preserved, and the regression test
   proves original corpus validation is unchanged.
3. `node scripts/check-decision-corpus.mjs docs/analysis/semantic-decisions/extension`
   passes and reports deterministic rules-only outcomes; two runs match.
4. Extension replay folder validates through `check-decision-replay.mjs` with
   valid/abstain/malformed/stale/oversized/injected/transport shapes and no
   model/network call.
5. Report records corpus hash, counts, per-family outcomes/critical misses/
   abstentions, replay outcome table, repeatability and limitations, with zero
   paid draws and no provider claim; README link is added and `coverage.md` is
   untouched.
6. Original corpus files/hash, `decision-contract.mjs`, `decision-replay.mjs`,
   `eval.mjs`, stored runs and `package.json` are unchanged; named tests and
   `eval.mjs check` pass.

## Open Questions

- **How many cases is enough for this screen?** Twelve is the minimum to cover
  the mandated classes and splits; adding more is allowed only if they are
  nonduplicative and remain synthetic/frozen.
- **Should extension labels support precision/recall?** Report per-family rates
  where labels are class labels; otherwise publish an exact outcome table and
  say why a rate is not claimed.
- **When do provider/live arms run?** Never under this spec; separate budget and
  authorization are required later.

## Prompt Notes

- Requirements: reuse frozen contract/replay, extend corpus offline, no
  rewriting original corpus, explicit zero-paid/no-provider claim, additive
  manifest-declared checker bounds.
- Entities: extension manifest, cases, contexts, labels, splits, replay
  payloads, rules baseline, report.
- Approach: additive checker bounds/test → freeze corpus → rules baseline →
  replay → report → checks.
- Structure: `docs/analysis/semantic-decisions/extension/`,
  `docs/evals/semantic-decisions-extension.md`, README link,
  `scripts/check-decision-corpus.mjs`, `scripts/lib/decision-contract.test.mjs`.
- Norms: Node stdlib only; deterministic sorted output; English; no invented
  measurements; no new deps.
- Safeguards: never modify original corpus, `decision-contract.mjs`,
  `decision-replay.mjs`, eval harness or stored runs; never call a
  model/network; never claim provider/live evidence.
- Tests: both existing decision CLIs over the extension, decision unit tests
  (including count-bound regression), `spec-check`, `eval.mjs check --root
  skills`.
