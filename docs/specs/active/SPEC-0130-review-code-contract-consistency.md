---
id: SPEC-0130
title: review-code main skill text and guardrails match the evidence-packet contract
status: implemented
priority: P0
task: TASK-154
milestone: V2.1.0
capabilities:
  - evidence
  - evals
created_at: 2026-12-16
updated_at: 2026-12-16
source_docs:
  - backlog/tasks/task-154 - review-align-review-code-skill-output-and-guardrails-with-evidence-packet.md
  - docs/specs/active/SPEC-0128-review-code-integration.md
  - skills/review-code/references/evidence-packet.md
  - docs/evals/review-gate-integration.md
  - docs/evals/review-enforcement-behavior.md
  - docs/decisions/ADR-0003-portable-review-gate.md
related_decisions:
  - ADR-0003
depends_on: []
blocks: []
files:
  - skills/review-code/SKILL.md
  - docs/analysis/controlled-language/arms/06-review-code-3.json
  - docs/analysis/controlled-language/arms/07-review-code-4.json
  - docs/evals/controlled-language.md
  - scripts/lib/controlled-language-screen.test.mjs
  - docs/specs/active/SPEC-0130-review-code-contract-consistency.md
tests:
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0130-review-code-contract-consistency.md
  - node scripts/check-controlled-language.mjs docs/analysis/controlled-language
  - node --test scripts/lib/controlled-language.test.mjs
  - node --test scripts/lib/controlled-language-screen.test.mjs
  - node --test scripts/lib/review-integration.test.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/check-sensor-parity.mjs
  - node scripts/check-evidence.mjs
---

# SPEC-0130: review-code main skill text and guardrails match the evidence-packet contract

> **M1 cleanup after E3.** `SPEC-0128` merged the packet/gate reference and an
> appended controlled-language section, but a controlled-language surface
> refresh overwrote the earlier main-body edits: the Output block still lacked
> the `GATE:` line and `withheld` in its template, the workflow did not point to
> fresh-packet verification in step 2, and the guardrails did not name the
> non-allow gate/exception boundaries in the main list. This slice aligns the
> main skill text with `references/evidence-packet.md` without changing the
> frozen E3 corpus/evidence, the eval harness, the pure gate or the read-only
> reviewer boundary. No paid draws.

## Scope

- **F0 — main skill alignment.** Update `skills/review-code/SKILL.md`:
  - Workflow step 2: when a fresh packet is supplied or can be collected
    read-only with the review packet collector (`scripts/review-packet.mjs`),
    verify packet digest and current base/head/spec/working tree before reading
    code; load `references/evidence-packet.md`; stale, mismatched, untrusted or
    incomplete-collection packet blocks approval (withhold/reject and name why;
    never silently refresh/rewrite or edit code); without a fresh packet the
    legacy procedure is labeled advisory with `GATE: incomplete`.
  - Decision/output steps: keep structured `ReviewFindings` (severity,
    criterion/rule, file:line, evidence, expected/observed/action and AC
    dispositions) separate from `ReviewVerdict` and `ReviewGateDecision`; a
    non-allow gate prohibits `VERDICT: APPROVE`; semantic `REJECT` blocks green
    evidence; only caller-supplied authorized exceptions yield
    `requires_approval`, never model-minted; keep Markdown primary output.
  - Output template: `VERDICT: APPROVE|REJECT|withheld` and a `GATE:
    allow|deny|incomplete|requires_approval — <reason summary>` line, while
    preserving existing `SPEC:`, `RANGE:`, `GATES:`, `FINDINGS:`, `## Evidence`,
    `## Not verified` and refusal/no-spec/proportionality/read-only behavior.
  - Guardrails: add main-list bullets forbidding approval over stale,
    mismatched, untrusted, incomplete or non-allow evidence, forbidding
    self-minted exceptions, and keeping the model verdict separate from merge
    authorization; keep the read-only git-status proof.
  - Keep the existing `## Evidence packet and gate` controlled-language section
    and reference pointer consistent with the main body (no contradictory
    instructions or duplicate ambiguous output contract).
- **F1 — controlled-language surface refresh.** Refresh
  `docs/analysis/controlled-language/arms/06-review-code-3.json` and
  `07-review-code-4.json` to the new `SKILL.md` source hash and new
  literals/obligations while preserving existing obligations/literals and the
  frozen arm structure. Update the current-checkout corpus hash note in
  `docs/evals/controlled-language.md` while keeping the original screen-freeze
  hash and paid 2026-11-28 result visible, and update the hash assertion in
  `scripts/lib/controlled-language-screen.test.mjs`. The historical paid screen
  result is unchanged; `check-controlled-language` must report 12 cases / 0
  findings and controlled-language tests must pass.
- **F2 — historical E3 boundary.** Do not edit `contracts/review/e3/**`,
  `docs/evals/review-enforcement-behavior.md`, or any historical run evidence;
  the frozen E3 Arm B snapshot (`ce852e…`) remains the recorded behavioral
  evidence for the pre-cleanup skill. No paid draw or E3 rerun is made here.

**Blast radius.** One skill file, two frozen controlled-language review-code arm
records, the controlled-language evidence page hash note, its screen-test hash
assertion, and this spec. No review-gate/collector/evidence-contract change, no
eval-harness change, no pdlc change, no historical E3/screen rewrite, no new
dependency.

## Non-Goals

- Changing `references/evidence-packet.md`, the pure review gate, collector,
  evidence contract, `check-review-gate.mjs`, pdlc or the frozen eval harness.
- Rerunning E3 or any paid draw; rewriting E3/screen history.
- Weakening the existing Markdown verdict contract, refusal conditions,
  read-only guardrails or risk proportionality.

## Flow

1. Patch the `review-code` SKILL.md workflow, output template and guardrails to
   match the evidence-packet reference.
2. Refresh the two controlled-language review-code arm JSON records and the
   current corpus hash note/assertion; keep the historical screen result.
3. Run the named gates, independent review, `pdlc verify` and local merge.

## Acceptance Criteria

1. `skills/review-code/SKILL.md` requires fresh-packet verification and
   advisory no-packet fallback, separates `ReviewFindings`/`ReviewVerdict`/
   `ReviewGateDecision`, emits `VERDICT: APPROVE|REJECT|withheld` and a `GATE:`
   line, blocks approval over non-allow gates/stale/untrusted/incomplete
   evidence, preserves semantic `REJECT`, forbids model-minted exceptions and
   keeps read-only/refusal/proportionality guardrails; it is consistent with
   `references/evidence-packet.md`.
2. `check-controlled-language.mjs docs/analysis/controlled-language` reports
   12 cases / 0 findings; the two review-code arm records match the current
   source hash, obligations/literals and profile rules; historical paid-screen
   corpus hash/result remain documented; `controlled-language` and
   `controlled-language-screen` tests pass.
3. `review-integration.test.mjs`, `validate-skills`, `eval.mjs check --root
   skills`, `spec-check`, `check-sensor-parity`, `check-evidence` and local
   gates pass; only files in this spec's scope change; E3
   `contracts/review/e3/**` and `docs/evals/review-enforcement-behavior.md`
   are untouched.

## Open Questions

- None blocking. Whether to rerun E3 on the cleaned skill is a separate
  budget/spec decision; this cleanup records E3 as historical evidence for the
  pre-cleanup snapshot.

## Prompt Notes

- Requirements: align main SKILL.md body/output/guardrails with evidence-packet
  reference; refresh controlled-language review-code arms + hash notes without
  rewriting historical screen/E3 evidence; no paid draws.
- Entities: ReviewFindings, ReviewVerdict, ReviewGateDecision, GATE, withheld,
  controlled-language arms #06/#07, corpus hash.
- Approach: patch skill → refresh corpus records/notes → gates → review/verify/merge.
- Structure: `skills/review-code/SKILL.md`,
  `docs/analysis/controlled-language/arms/06-review-code-3.json`,
  `docs/analysis/controlled-language/arms/07-review-code-4.json`,
  `docs/evals/controlled-language.md`,
  `scripts/lib/controlled-language-screen.test.mjs`, this spec.
- Norms: English; preserve existing contract phrases; no invented claims.
- Safeguards: never edit `contracts/review/e3/**` or E3 evidence; no paid draw;
  no eval-harness/gate/collector/pdlc changes; keep read-only reviewer boundary.
- Tests: spec-check, check-controlled-language, controlled-language tests,
  review-integration, validate-skills, eval check, sensor parity, check-evidence.

## Results

Implemented 2026-12-16 with no paid draws. `skills/review-code/SKILL.md`
workflow/output/guardrails now match `references/evidence-packet.md` (fresh
packet verification and advisory no-packet fallback, separated
`ReviewFindings`/`ReviewVerdict`/`ReviewGateDecision`, `withheld` and `GATE:`
output lines, non-allow gate/semantic-REJECT/exception guardrails). Controlled-
language arms #06/#07 were refreshed to source SHA `2a38690b…` with relocated
source obligation lines and appended controlled output literals; current corpus
hash `4079443f39bd…` is recorded on `docs/evals/controlled-language.md` while
the historical screen freeze hash/result stays visible.
`check-controlled-language` reports 12 cases/0 findings; controlled-language 17
tests, screen tests 29, review-integration 5 tests, validate-skills, eval check,
sensor parity, check-evidence and spec-check pass. E3 `contracts/review/e3/**`
and `docs/evals/review-enforcement-behavior.md` were not touched.
