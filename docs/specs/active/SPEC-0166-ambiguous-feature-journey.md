---
id: SPEC-0166
title: Reproducible ambiguous-feature engineering journey and outcome evidence
status: implemented
priority: high
milestone: V2.17.0
capabilities:
  - pipeline
  - evals
task: TASK-191
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-191 - journey-publish-reproducible-ambiguous-feature-engineering-journey-evidence.md
  - https://github.com/ricardowendell/peritia/issues/102
  - https://github.com/ricardowendell/peritia/issues/42
  - https://github.com/ricardowendell/peritia/issues/65
  - docs/evals/evaluation-protocol.md
  - docs/analysis/assurance/protocol.md
  - docs/product/service-blueprint.md
  - docs/product/value-and-evidence.md
  - docs/capabilities.md
  - docs/guides/use-cases/README.md
  - docs/guides/use-cases/adaptive-discovery.md
  - docs/guides/getting-started.md
depends_on:
  - SPEC-0167-architecture-assurance
blocks: []
files:
  - docs/analysis/journeys/ambiguous-feature.md
  - docs/evals/ambiguous-feature-journey.md
  - docs/guides/use-cases/verified-change.md
  - docs/guides/use-cases/README.md
  - docs/specs/active/SPEC-0166-ambiguous-feature-journey.md
tests:
  - node scripts/check-evidence.mjs
  - node scripts/check-capability-transparency.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0166-ambiguous-feature-journey.md
---

# SPEC-0166: Reproducible ambiguous-feature engineering journey and outcome evidence

> **V2.17 verified-engineering slice (#102; depends on SPEC-0167/#42; reuses
> SPEC-0159/#65 evaluation protocol).** Freezes one existing-capability journey
> from an ambiguous feature request through verified implementation/review and
> publishes a reproducible model-free walkthrough plus matched-arm outcome
> protocol. Live baseline-vs-Peritia model screens stay explicitly
> budget-gated; no new evaluation system, runner, schema or paid draw.

## Purpose

Peritia has deterministic capability contracts and historical skill-level
evidence, but lacks a reproducible end-to-end journey that shows how its
capabilities compose on a real existing repository, with matched baseline,
independent outcome rubric, E0–E4 claim boundaries, negative/inconclusive
outcomes and a quick-change control against ceremony. This slice freezes that
journey/protocol and publishes a model-free walkthrough (E1) with honest
limits; live outcome screens remain separately authorized.

## User Outcome

A developer or evaluator can open one journey protocol and one consumer
walkthrough, reproduce the synthetic existing-repo fixture and per-capability
steps (`find-blind-spots` → `write-implementation-prompt` →
`implement-from-prompt`/receipt → `review-code`) using existing repository
scripts, see exact inputs/commands/results/evidence links, understand the
quick-change control and what is measured/unknown, and read the matched
baseline-vs-Peritia arm protocol/rubric that a later approved live screen would
execute. The walkthrough claims only E0/E1 model-free reproducibility and
honest negative/inconclusive findings, not outcome superiority or live agent
behavior.

## Scope

- **F0 — frozen journey protocol (`docs/analysis/journeys/ambiguous-feature.md`).**
  Define before executing:
  - **Synthetic existing-repo fixture:** a small existing Node/TypeScript
    project with existing files/tests and an ambiguous feature request needing
    one or more material design decisions (for example bounded retry/idempotency
    or explicit state/failure behavior); include exact seed steps/snapshot
    identity and no-write expectations outside declared source changes.
  - **Full journey:** `find-blind-spots` micro-decision(s) framing the material
    ambiguity → `write-implementation-prompt` contract/spec prompt →
    `implement-from-prompt` implementation + `ImplementationReceipt` closeout →
    `review-code`/review packet or independent verification; reuse
    `SPEC-0167` assurance slice/check binding where the accepted invariant
    applies. Include the **lightweight quick-change control** (small reversible
    edit path with no mandatory full lifecycle) to detect ceremony.
  - **Arms:** matched baseline without Peritia vs hybrid Peritia composition
    (and, if attribution needs it, separate guidance-only and additional
    check-feedback arms predeclared); all arms retain mandatory safeguards and
    share the same independent final acceptance oracle. Pin task, initial state,
    model/provider/host/tool versions, budgets, held-out acceptance and
    provenance; no model-based judge to rescue deterministic failure.
  - **Independent rubric/metrics:** correctness/defects (first-pass acceptance,
    seeded/escaped defects), intent loss/obligation conservation, rework,
    verification latency, unnecessary blocking/false blocks, time, tokens,
    human interventions/effort per accepted change, rejected attempts and
    costs (unknown explicit, never zero/pass). Use `docs/evals/evaluation-protocol.md`
    for E0–E4 labels, clean draws/screening, matched arms, exclusions/order/
    uncertainty and predeclared promotion/stop rules; no aggregate score or
    broad superiority claim from a small sample; record negative/inconclusive
    outcomes and preserve mandatory safeguards.
  - **Claim boundary:** this slice executes a **model-free reproducible
    walkthrough (E0/E1)** only; live model baseline-vs-Peritia screens remain
    budget-gated/not run until separate explicit authorization.
- **F1 — reproducible model-free walkthrough and evidence
  (`docs/evals/ambiguous-feature-journey.md`).** Execute a documented
  walkthrough on the synthetic fixture using existing scripts/tools without
  model/network calls: create fixture/artifact inputs, run deterministic
  contract/checks (`spec-check`/`implementation-contract`/`implementation-receipt`/
  `review` checks or equivalent existing deterministic fixtures as appropriate),
  record exact commands/exit/results, quick-change control demonstration,
  negative/inconclusive observations (for example unmeasured live behavior,
  gaps discovered in deterministic steps) and evidence links/limitations; show
  no unauthorized writes beyond declared fixture/probe artifacts and restore/
  cleanup temp state. Do not invent behavior/outcome measurements; report
  `unknown`/not run honestly.
- **F2 — consumer walkthrough and use-case status
  (`docs/guides/use-cases/verified-change.md`,
  `docs/guides/use-cases/README.md`).** Publish a concise reproducible guide
  for the ambiguous-feature-to-verified-change journey, linking the protocol,
  evidence, capability value sheets and assurance slice; update the use-cases
  table so Verified implementation status says model-free walkthrough
  delivered/E1, live outcome comparison budget-gated, and does not present
  pending demonstrations as measured outcomes.

## Non-Goals

- New evaluation runner/simulator/schema/system, new skill or production code,
  new runtime dependency, generic rule engine or mandatory lifecycle/PDLC/NSDH
  requirement.
- Live paid/model baseline-vs-Peritia screens or claiming E3/E4 behavioral/
  outcome superiority/rates from the model-free walkthrough; no aggregate
  score, fabricated metrics or model judge.
- Changing policy/gates/active horizon beyond this activation, installer/
  distribution, data/PoC/exploration expansion or release tag; rewriting
  historical evidence or frozen discovery corpus.

## Acceptance Criteria

1. `docs/analysis/journeys/ambiguous-feature.md` freezes the full ambiguous-
   feature journey/rubric, synthetic existing-repo fixture, matched baseline vs
   hybrid Peritia arms (optional guidance/check-feedback attribution), quick-
   change ceremony control, pinned provenance/budget/unknown policy, E0–E4 claim
   boundaries, per-dimension metrics and predeclared stop/promotion rules reusing
   `docs/evals/evaluation-protocol.md`; live model screens are explicitly
   budget-gated/not run.
2. `docs/evals/ambiguous-feature-journey.md` and
   `docs/guides/use-cases/verified-change.md` publish a reproducible model-free
   walkthrough with inputs/commands/results/evidence links, quick-change
   control, negative/inconclusive findings and unknown limits explicit;
   `docs/guides/use-cases/README.md` is updated truthfully with no aggregate
   superiority claim or paid draw.
3. Only the five declared files change; no new runner/schema/evaluation system/
   runtime dependency/skill/production code, no live paid model arm, no policy
   change beyond horizon activation or tag; `check-evidence`,
   `check-capability-transparency`, lib tests and spec-check pass.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** freeze full journey/rubric/fixture/arms/quick-change
  control/E0-E4 limits/metrics/provenance/promotion-stop reusing
  evaluation-protocol and keeping live screens budget-gated; **MUST** publish
  reproducible model-free E1 walkthrough/evidence/guide with negative/
  inconclusive/unknown honesty and update use-case status; **MUST NOT** add a
  runner/schema/evaluation system/runtime dependency/skill/code, run live paid
  model arms or claim aggregate outcome superiority. **SHOULD** link the SPEC-
  0167 assurance slice and canonical value sheets.
- Entities: ambiguous-feature journey; synthetic existing-repo fixture;
  `find-blind-spots` micro-decisions, `write-implementation-prompt`,
  `implement-from-prompt` + ImplementationReceipt, `review-code`/review packet;
  quick-change ceremony control; baseline vs hybrid Peritia arms (guidance-only/
  check-feedback attribution); independent outcome rubric; first-pass
  acceptance/defects/intent loss/rework/time/tokens/interventions/verification
  latency/false blocks/rejected attempts/unknown costs; E0–E4; budget-gated
  live screen; model-free walkthrough.
- Approach: read evaluation-protocol/assurance protocol/service blueprint/
  capabilities/guides/existing deterministic fixtures; freeze protocol; run a
  reproducible model-free walkthrough on a temp fixture; record exact results/
  negatives/limits in evidence and consumer guide; run gates/spec-check.
- Structure: `docs/analysis/journeys/ambiguous-feature.md`,
  `docs/evals/ambiguous-feature-journey.md`,
  `docs/guides/use-cases/verified-change.md`,
  `docs/guides/use-cases/README.md` and this spec; no code/skill/runner edits.
- Operations: define fixture/seed/oracle/arms/rubric/metrics/stop rules and
  freeze before walkthrough; create temp fixture/probe and execute deterministic
  steps with existing scripts; capture commands/results/negative gaps; clean up
  temp state; write evidence and guide; update Results.
- Norms: concise accessible Markdown/tables using existing glossary/evidence
  vocabulary; design principles Evidence over assertion, Honest degradation,
  Proportionality, Human authority, Empirical improvement, Existing tools first
  and Portability respected; label E0/E1 honestly and keep unknown explicit.
- Safeguards: **MUST NOT** run model/network/paid draws, add runner/schema/
  evaluation system/skill/code/runtime dependency, modify policy/gates/
  historical evidence/frozen discovery corpus or claim behavioral/outcome
  superiority; restore/cleanup temp probes and preserve existing files; only
  the five declared files change.
- Tests: `node scripts/check-evidence.mjs`,
  `node scripts/check-capability-transparency.mjs`,
  `node --test scripts/lib/*.test.mjs`,
  `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0166-ambiguous-feature-journey.md --base HEAD~1`;
  inspect links/guides for honest E1/no paid draw limits.

## Results

Implemented in the five declared files: frozen journey protocol
(`docs/analysis/journeys/ambiguous-feature.md`), executed model-free E1
walkthrough (`docs/evals/ambiguous-feature-journey.md`), consumer guide and
use-case status (`docs/guides/use-cases/verified-change.md`,
`docs/guides/use-cases/README.md`) and this spec.

- Protocol freezes the synthetic existing-repo fixture, full
  discovery → prompt → implementation/receipt → review journey, quick-change
  ceremony control, matched baseline vs hybrid Peritia arms (optional
  guidance-only/check-feedback attribution), independent rubric/metrics,
  provenance/budget/unknown policy, E0–E4 boundaries and promotion/stop reuse;
  live model screens are budget-gated/not run.
- Model-free walkthrough executed on a temporary `delivery-kit` Node 24 fixture
  using existing read-only scripts (no model/network/paid draw): spec-contract
  BLOCKED→READY; implementation-contract OK with `contract_sha
  8321c2f8…37c` and negative missing-OB-3 rejection; implementation-receipt OK
  (red 3/4 fail → green 7/7 pass; negative failing-run and out-of-scope
  rejections); spec-check OK; review-packet complete with both required checks
  passing and gate `allow` (negative blocking/REJECT gate `deny`); quick-change
  README edit passed direct `node --test` with no lifecycle artifacts and
  reverted cleanly; temp directory removed and worktree preserved.
- Gates: `node scripts/check-evidence.mjs`,
  `node scripts/check-capability-transparency.mjs`,
  `node --test scripts/lib/*.test.mjs`, and
  `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0166-ambiguous-feature-journey.md --base HEAD~1`
  (see the committed diff for the exact five declared files).
- Limitations: E0/E1 only; live behavior/outcome, tokens, cost, human effort,
  latency/false-block rates and `kernel-inward-only` on this fixture are
  unknown/not run (no paid draw or aggregate superiority claim).
