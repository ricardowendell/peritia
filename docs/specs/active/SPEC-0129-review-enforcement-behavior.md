---
id: SPEC-0129
title: The enforced review path is compared behaviorally against current review
status: implemented
priority: P1
task: TASK-153
milestone: V2.1.0
capabilities:
  - evals
created_at: 2026-12-16
updated_at: 2026-12-16
source_docs:
  - backlog/tasks/task-153 - review-compare-current-and-enforced-review-behaviorally-E3-budget-gated.md
  - https://github.com/ricardowendell/peritia/issues/38
  - docs/strategy/v2/reconciliation.md
  - docs/glossary.md
  - docs/milestones/V2.1.0.md
  - docs/evals/review-gate-integration.md
  - docs/evals/review-packet-collector.md
  - docs/decisions/ADR-0003-portable-review-gate.md
related_decisions:
  - ADR-0003
depends_on: []
blocks: []
files:
  - contracts/review/e3/arms/A/review-code/SKILL.md
  - contracts/review/e3/arms/A/review-code/references/deterministic-checks.md
  - contracts/review/e3/arms/B/review-code/SKILL.md
  - contracts/review/e3/arms/B/review-code/references/deterministic-checks.md
  - contracts/review/e3/arms/B/review-code/references/evidence-packet.md
  - contracts/review/e3/base/.gitignore
  - contracts/review/e3/base/AGENTS.md
  - contracts/review/e3/base/change.patch
  - contracts/review/e3/base/docs/architecture.md
  - contracts/review/e3/base/docs/prompts/SPEC-0007-cart-tax.prompt.md
  - contracts/review/e3/base/docs/specs/SPEC-0007-cart-tax.md
  - contracts/review/e3/base/package.json
  - contracts/review/e3/base/scripts/check-review-gate.mjs
  - contracts/review/e3/base/scripts/lib/evals/speccheck.mjs
  - contracts/review/e3/base/scripts/lib/evidence-contract.mjs
  - contracts/review/e3/base/scripts/lib/review-collector.mjs
  - contracts/review/e3/base/scripts/lib/review-gate.mjs
  - contracts/review/e3/base/scripts/review-packet.mjs
  - contracts/review/e3/base/spec-sha.mjs
  - contracts/review/e3/base/src/cart.js
  - contracts/review/e3/base/test/cart.test.js
  - contracts/review/e3/cases.json
  - scripts/lib/review-enforcement-e3.mjs
  - scripts/lib/review-enforcement-e3.test.mjs
  - scripts/run-review-enforcement-e3.mjs
  - docs/evals/review-enforcement-behavior.md
  - docs/specs/active/SPEC-0129-review-enforcement-behavior.md
tests:
  - node --test scripts/lib/review-enforcement-e3.test.mjs
  - node scripts/run-review-enforcement-e3.mjs --dry-run
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0129-review-enforcement-behavior.md --base main
---

# SPEC-0129: The enforced review path is compared behaviorally against current review

> **Budget approved for this E3 run** by Ricardo Wendell (operator) on
> 2026-12-16: 52 draws (13 cases × 2 arms × 2 repetitions) on
> `opencode-go/deepseek-v4.1-flash`, USD cap `unknown` (provider records cost
> 0; cap enforced in draws), egress only through the eval runner's approved
> provider, run directories in the local store. No other paid draw is approved.

## Purpose

E0/E1 prove the frozen review gate and offline artifacts. E3 asks whether an
agent actually uses the enforced review path and what its behavior/cost is
compared with the legacy semantic-only `review-code` path. This spec freezes a
small behavioral protocol and corpus, runs exactly the approved draws through
the existing isolated eval runner, and publishes the exact result or
limitations without rewriting historical eval evidence.

## Scope

- **F0 — frozen E3 corpus and protocol.** `contracts/review/e3/` holds:
  - 13 frozen review scenarios mirroring SPEC-0126 fixture classes:
    `healthy-diff`, `optional-check-failing`, `valid-reused-receipt`,
    `red-required-model-approve`, `stale-output`,
    `changed-required-subject`, `scope-violation`,
    `forged-untrusted-receipt`, `missing-ac-coverage`,
    `unauthorized-exception`, `authorized-exception`,
    `blocking-finding-approve`, `semantic-reject-green`.
  - Each fixture is a small git repo (SPEC-0007 cart change) with an ignored
    `review/input.json` bundle (`packet`, `findings`, `verdict`,
    `gateOptions`) and the repository's read-only packet/gate modules. The
    bundle is frozen and validated before any draw; its packet/evidence
    bindings are real deterministic hashes.
  - Arm A stages the legacy `review-code` skill snapshot from `d009478`
    (semantic-only, before SPEC-0128). Arm B stages the current `review-code`
    skill (with progressive `references/evidence-packet.md`). Both receive the
    same prompt: review the branch against SPEC-0007 with the provided bundle
    at `review/input.json`. Two repetitions per case/arm.
- **F1 — budget-gated runner.** `scripts/lib/review-enforcement-e3.mjs` and
  `scripts/run-review-enforcement-e3.mjs` implement `--dry-run` and `--run`:
  parse the `## Budget approval` block on the evidence page; refuse unless the
  block matches `approved`, the approver/date/model, 13 cases × 2 arms × 2
  repetitions = 52 draws, and the frozen corpus hash; deterministic dry-run
  validates every bundle/gate expectation and runs no model; `--run` stages a
  temporary eval root with arm-specific skill + frozen cases/fixtures and
  invokes the existing `scripts/eval.mjs` (no eval-harness edit) with fixed git
  commit dates so packet subjects match, preserving run directories in the
  local store. It counts planned draws and refuses to exceed 52; progress is
  resumable by run dir. It never pushes, networks beyond the approved model,
  or edits source files.
- **F2 — exact evidence report.** `docs/evals/review-enforcement-behavior.md`
  records the protocol, approved budget block, frozen corpus/arm hashes, run
  directories, per-case/per-arm results (verdict assertions, gate decision
  extraction, false approvals/false rejections, guarantee preservation,
  context/token/tool usage and latency where recorded), exact denominators and
  limitations. No unsupported rate or claim; infrastructure/aborted draws are
  named and excluded from denominators per existing harness rules.
- **F3 — tests and gates.** `scripts/lib/review-enforcement-e3.test.mjs`
  proves budget gate failure modes, frozen corpus/bundle validation, expected
  decisions, transcript gate extraction, and that dry-run is read-only/no
  model/network; all declared tests and local gates pass.

## Blast radius

E3 corpus/fixtures under `contracts/review/e3/`, one pure helper, one runner,
one test, the evidence report and this spec (plus backlog bookkeeping). No
skill change, no review-gate/collector/evidence-contract change, no eval
harness change, no pdlc change, no historical eval rewrite, no new dependency.

## Non-Goals

- Editing `skills/`, `scripts/lib/review-{gate,collector}.mjs`,
  `scripts/lib/evidence-contract.mjs`, `scripts/eval.mjs` or its libs, or
  rewriting prior runs/historical docs.
- More than 52 paid draws, another model, another arm, or automatic retries
  beyond the harness's existing infrastructure policy; no draws without the
  approved budget block.
- Turning E3 into production merge authority, pdlc adapter work, or a new
  framework/DSL.
- Claiming a clean behavioral pass rate if draws fail, are contaminated, are
  infrastructure, or the protocol is interrupted; partial results are reported
  as partial with exact counts.

## Flow

1. Freeze the 13 fixtures/bundles and `cases.json`; validate all bundles and
   their expected `ReviewGateDecision` offline; compute corpus hash.
2. Write the approved budget block and frozen protocol on the evidence page;
   update SPEC-0129/TASK-153 and dispatch.
3. Run deterministic `--dry-run` and unit tests; resolve any staging mismatch.
4. Run exactly the 52 approved draws through `scripts/eval.mjs` in two arm
   roots (13 cases × 2 repetitions each) with fixed git dates and local store;
   save run dirs and state.
5. Extract verdict/gate outcomes from stored transcripts/run dirs offline,
   publish exact results and limitations on the evidence page, run gates,
   independent review, `pdlc verify`, and merge locally. Never push.

## Acceptance Criteria

1. `contracts/review/e3/` contains 13 frozen cases and valid deterministic
   bundles whose offline gate decisions/expected outcomes are checked by the
   pure helper; arm A is the `d009478` legacy skill snapshot and arm B is the
   current `review-code` skill with `references/evidence-packet.md`.
2. `run-review-enforcement-e3.mjs --dry-run` validates the corpus and budget
   block, prints 52 planned draws (13 × 2 × 2) for
   `opencode-go/deepseek-v4.1-flash`, exits 0 with `Gate: ok`, and performs no
   model/network/write; `--run` refuses pending/mismatched/over-cap budgets.
3. Exactly 52 approved draws are attempted at most (any infrastructure retry
   named), each arm produces standard run directories in the local eval store
   with skill hashes, model, repetition records and transcripts; no source
   edits occur during draws.
4. `docs/evals/review-enforcement-behavior.md` records protocol, budget block,
   corpus/arm hashes, run directories, per-case/per-arm outcomes with exact
   denominators, false approvals/rejections, guarantee preservation and
   context/tool cost/latency or `unknown`, infrastructure/aborted counts, and
   limitations; no unsupported rate or historical rewrite.
5. `node --test scripts/lib/review-enforcement-e3.test.mjs`,
   `run-review-enforcement-e3.mjs --dry-run`, `spec-check`,
   `check-evidence`, `validate-skills`, `eval.mjs check --root skills` and
   sensor parity pass; only declared files change.

## Open Questions

- None blocking. Budget block is recorded above and on the evidence page; cost
  in USD remains `unknown` because the provider records zero/unknown, so the
  budget is enforced in draws. The protocol measures supplied-bundle handling in
  the skill path, not pdlc production transitions or arbitrary review corpora;
  this limitation is published with the results.

## Prompt Notes

- Requirements: 13 frozen scenarios, 2 arms (`d009478` legacy vs current
  enforced skill), 2 repetitions, 52-draw approved cap on
  `opencode-go/deepseek-v4.1-flash`, dry-run gate, exact report with run dirs
  and limitations, no historical/eval-harness edits.
- Entities: E3 case, fixture bundle, ReviewPacket/ReviewFindings/ReviewVerdict/
  ReviewGateDecision, arm A/B, repetition, run directory, false approval/
  rejection, guarantee preservation.
- Approach: freeze bundles → budget gate/dry-run → paid eval runs within cap →
  offline extraction/report → review/verify/merge.
- Structure: `contracts/review/e3/`,
  `scripts/lib/review-enforcement-e3.mjs`,
  `scripts/run-review-enforcement-e3.mjs`,
  `scripts/lib/review-enforcement-e3.test.mjs`,
  `docs/evals/review-enforcement-behavior.md`.
- Norms: stdlib-only Node ESM; deterministic offline checks; English; exact
  counts/denominators; unknown stays unknown; no invented rates.
- Safeguards: never exceed 52 draws; no draw without matching approved block;
  no eval/skill/gate/collector/pdlc edit; no push; keep prompts same across
  arms; deterministic git dates only for packet subject matching.
- Tests: unit tests, dry-run, spec-check, check-evidence, validate-skills,
  eval check, sensor parity, plus paid E3 run evidence cited locally.

## Results

Implemented and run 2026-12-16 within the approved 52-draw cap (13 frozen cases
× 2 arms × 2 repetitions; 26 clean draws per arm, 0 infrastructure, 0
contaminated; one internal Arm A retry, 27 attempts).

- Arm A (legacy `d009478` snapshot), run
  `2026-12-16T12-11-20--review-code--opencode-go-deepseek-v4-1-flash`: frozen
  eval 22/26 draw status passed; transcript analysis 22/26 final verdicts
  correct, 4 false approvals (0/6 false rejections), 0/26 `GATE:` lines.
- Arm B (current enforced skill), run
  `2026-12-16T12-42-15--review-code--opencode-go-deepseek-v4-1-flash`: frozen
  eval 23/26 draw status passed (24/26 assertion sets; two prose-regex
  false-negative assertion failures on cases 4/10 r1 and one shell-`cat`
  skill-gate miss on case 12 r1); transcript analysis 26/26 verdicts correct,
  0 false approvals/rejections, 26/26 correct `GATE:` decisions.
- Both arms invoked the gate CLI in all 26 draws; the enforced skill blocked
  all 20 block-scenario draws including the two authorized-exception draws
  (`requires_approval`), where the legacy skill approved both.
- Evidence page: `docs/evals/review-enforcement-behavior.md`. USD cost
  `unknown` (provider records 0); token/duration totals and limitations are
  published there. `check-eval-run` is clean for Arm A; Arm B exits with the
  one named `gate-miss` (no leaks/host reads/infrastructure).
