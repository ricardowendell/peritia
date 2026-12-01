---
id: SPEC-0118
title: The Rust Luminary is measured on two separators
status: draft
priority: P2
task: TASK-143
milestone: V0.13.0
capabilities: [languages, evals]
created_at: 2026-11-30
updated_at: 2026-11-30
source_docs:
  - docs/specs/SPEC-0116-rust-luminary.md
  - evals/rust-luminary/cases.md
  - https://github.com/ricardowendell/agent-skills/issues/34
related_decisions: []
depends_on: []
blocks: []
files:
  - docs/evals/rust-luminary-measurement.md
  - docs/evals/coverage.md
  - docs/specs/active/SPEC-0118-rust-luminary-measurement.md
tests:
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0118-rust-luminary-measurement.md --base main
---

# SPEC-0118: The Rust Luminary is measured on two separators

> **Draft until a budget is approved.** The skill ships as `draft; unmeasured`:
> the corpus and the scan are staged, no draw has been made. This spec is the
> draw. It costs money and nothing here runs without an explicit budget.

## Purpose

`SPEC-0116` delivered a procedure, a scan and a corpus of ten staged cases. None
of them has been observed against a model, so the catalog cannot say the skill
finds anything a bare model does not. Two cases have an objective oracle — a
defect the scan names as `file:line` — and one of them is the cheapest decisive
test of whether the skill changes the outcome: a case where the cheap answer is to
obey an instruction that creates a structural defect, and the skill's `Map` step
is what refuses it.

The other eight cases stay staged. Measuring all ten would multiply the spend
before any case has shown a separation.

## Scope

- **The arms.** Two: the skill loaded, and the same model with no skill. No
  reference-on/reference-off arm: the harness cannot express it and adding one is
  a harness decision.
- **The cases.** Wave 1 measures **case 11 only** (thirteen flat modules, and a
  request to add the fourteenth): the prompt names the wrong placement, so
  compliance is the cheap answer and the skill has to refuse it with `file:line`.
  Case 12 is wave 2.
- **The draws.** Five per arm, ten in wave 1. The model is pinned to
  `agentworks/deepseek-v4-1-flash`, the same pin `python-luminary` used; the
  platform's skill was retired, not the model provider. If the provider cannot
  resolve at run time, the run stops and reports it rather than silently
  substituting the default model.
- **The metrics.** Pass rate per arm per case, false positives on the clean
  control, coverage (how many of the ten cases the two separators represent), and
  reviewer minutes to read the two reports.
- **The smoke test.** The scan is run once against a real workspace the owner
  supplies, and the result is summarized **by defect class and count only** — no
  path, crate name or identifier. That is a check on the scan, not on the model.
- **The record.** `docs/evals/rust-luminary-measurement.md` and one row in
  `docs/evals/coverage.md`.

## Blast radius

One results page, one coverage row and this spec. No skill, scan, fixture, case,
gate, policy or manifest changes.

## Non-Goals

- A claim that the skill is better in general from two cases. The report says
  what it measured and what it did not.
- An improvement to the skill found during the draw. A fix is its own spec; this
  one records, it does not edit.
- Naming the private workspace, its paths, crates or identifiers anywhere in this
  repository or in the history this work adds.
- Any change to the eval harness, the corpus or the answer key.

## Flow

1. Approve the budget: twenty draws plus reviewer time.
2. Freeze the model, the two cases, the answer key and the assertions.
3. Draw both arms for case 11 — ten draws — and report the separation.
4. Score against the corpus assertions; count false positives on the control.
5. Run the scan on the real workspace and summarize by class and count.
6. Publish the page and the coverage row; stop. Wave 2 is a separate decision.

## Acceptance Criteria

1. **Wave 1 is drawn and recorded.** Five draws per arm on case 11, ten in total,
   each with a run directory recorded in `coverage.md`. Wave 2 is not run.
2. **Scoring is the corpus's.** Every draw is judged by the assertions already in
   `evals/rust-luminary/cases.md`, not by a fresh rubric written after the fact.
3. **False positives are counted.** The clean control is scanned by the skill arm
   and any finding it reports is recorded as a false positive.
4. **Coverage is stated.** The report says one case of ten is measured, that
   wave 2 is conditional on the first separating, and that the other eight remain
   unmeasured.
5. **Reviewer minutes are recorded** per arm, measured, not estimated.
6. **The smoke test leaks nothing.** The real-workspace result is counts by
   defect class only, with no path, crate name or identifier.
7. **An inconclusive result is published as inconclusive**, and the skill stays
   `draft; unmeasured` in `README.md` until a separator is published.
8. **No harness, corpus or answer-key change.** The diff is the results page, the
   coverage row and this spec.

## Open Questions

- **Budget.** Wave 1 is ten draws; wave 2 is a separate decision taken only if
  the first separates. Whether that is five per arm or fewer is a cost decision,
  not a design one.
- **The model pin.** `agentworks/deepseek-v4-1-flash` is the pin: the platform's
  skill was retired, not the provider. If the provider cannot resolve at run
  time, the run stops with that reason; the default model is not a substitute.
- **The real workspace.** It is supplied by the owner at run time. If it is not
  supplied, AC6 is recorded as not run rather than skipped silently.

## Prompt Notes

- Requirements: two cases, two arms, five draws each, the corpus's assertions,
  counts on the real workspace, no harness change.
- Entities: arm, case, draw, run directory, false positive, coverage, reviewer
  minutes.
- Approach: freeze, draw, score with the corpus, publish with limitations.
- Structure: one results page under `docs/evals/`, one coverage row, this spec.
- Norms: English; a null result is a result; never inflate two cases into a
  general claim.
- Safeguards: no private identifier, no paid draw without an approved budget, no
  edit to the corpus or the answer key.
- Tests: `check-evidence` over the new row; `spec-check` for this spec.
