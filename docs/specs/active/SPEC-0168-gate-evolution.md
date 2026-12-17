---
id: SPEC-0168
title: Evolutionary gate lifecycle and dogfood proposal
status: implemented
priority: high
milestone: V2.17.0
capabilities:
  - pipeline
  - evals
task: TASK-190
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-190 - harness-define-evolutionary-gate-lifecycle-and-dogfood-one-unapplied-proposal.md
  - https://github.com/ricardowendell/peritia/issues/52
  - https://github.com/ricardowendell/peritia/issues/91
  - https://github.com/ricardowendell/peritia/issues/102
  - https://github.com/ricardowendell/peritia/issues/94
  - skills/tighten-harness/SKILL.md
  - docs/pipeline.md
  - .dependency-cruiser.mjs
  - docs/evals/evaluation-protocol.md
  - docs/product/value-and-evidence.md
  - docs/evals/architecture-boundaries.md
depends_on: []
blocks: []
files:
  - skills/tighten-harness/SKILL.md
  - skills/tighten-harness/references/gate-lifecycle.md
  - docs/analysis/gates/gate-evolution.md
  - docs/analysis/gates/peritia-proposal.md
  - docs/evals/gate-evolution.md
  - docs/specs/active/SPEC-0168-gate-evolution.md
tests:
  - node scripts/validate-skills.mjs --root skills
  - node scripts/check-evidence.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0168-gate-evolution.md
---

# SPEC-0168: Evolutionary gate lifecycle and dogfood proposal

> **V2.17 verified-engineering slice (#52; coordinates #91 dogfooding and #42/
> #102 engineering evidence).** Evolves the existing `tighten-harness` skill
> and records the gate-evolution protocol, fixture examples and one real
> Peritia proposal. Skills/docs/evidence only: no new engine/validator, policy/
> CI/config mutation, automatic policy promotion, paid draw or tag.

## Purpose

`tighten-harness` currently assumes one small tightening ratchet per pass and
does not cover lifecycle states, coherent guarantee improvements, compound
boundary/CI changes, baseline comparability, false-positive/latency evidence,
weakening/retirement approval, risk override or rollback/churn. #52 requires
an evolutionary gate model that keeps mandatory controls intact while allowing
evidence-driven observe/advisory/enforce/retire changes. This slice updates
the skill and captures the lifecycle/decision rules with concrete examples and
a measured, explicitly unapplied Peritia dogfood proposal.

## User Outcome

A maintainer can evaluate an existing gate or proposed change through explicit
lifecycle states, a coherent attributable guarantee improvement (including
coupled config/predicate/CI wiring when needed), comparable baseline/headroom,
positive/negative fixtures, false-positive/latency/cost data, scoped risk
override, rollback/churn and separate approval/proof for weakening/retirement.
They can also read one real Peritia gate proposal with exact proposed diff,
measurements and rollback that was **not applied**, and see why stale
baselines, unauthorized diffs, unrelated changes, bypassed gates or concealed
failures are rejected. No policy mutation happens automatically.

## Scope

- **F0 — skill lifecycle contract (`skills/tighten-harness/SKILL.md`,
  `skills/tighten-harness/references/gate-lifecycle.md`).**
  - Explicitly supersede the literal "one ratchet per pass" wording with **one
    coherent, attributable guarantee improvement per approved change set**;
    related config/predicate/CI wiring may change together, unrelated thresholds
    stay separate. Preserve measurement, comparable baseline, exact approved
    diff, scope, reversibility, source remediation separate from policy changes,
    mandatory security/release gates and no weakening to conceal failures.
  - Lifecycle states `proposed` → `observing` / `advisory` → `enforced` →
    `retired` (with honest transitions and reversibility); operations
    observe/advisory, strengthen, introduce, replace, consolidate, retire and
    rebalance (for example expensive local check moved to enforced CI).
  - Evidence rules: positive/negative fixtures for new checks, false-positive
    and latency/cost data, baseline comparability/headroom, risk override with
    bounded scope and authority, rollback/churn record, mandatory controls
    preserved, separate explicit approval and proof required-guarantees remain
    enforced for weakening/retirement, no automatic policy mutation, incident/
    observed-friction discovery. Keep skill concise; put detailed protocol in
    the new reference file and preserve existing read-only/config-only/
    approval guardrails.
- **F1 — protocol and examples (`docs/analysis/gates/gate-evolution.md`).**
  Freeze the decision model and concrete cases:
  - one-value ratchet vs coherent change set in (a) a coupled boundary-policy
    example (config/predicate/CI wiring together) and (b) an independent
    threshold example;
  - acceptance/rejection cases: stale baseline rejected, unauthorized diff,
    unrelated changes, bypassed gate, concealed failure;
  - safe retirement demonstration/protocol with proof required guarantees remain
    enforced; risk-override scope/authority; rollback/churn/cost reporting;
  - no mandatory new engine/schema; policy/CI edits are named as human gates
    and never performed by the slice.
- **F2 — real unapplied Peritia dogfood proposal
  (`docs/analysis/gates/peritia-proposal.md`).** Inspect Peritia's actual gates
  (`docs/pipeline.md`, `.github/workflows/skills.yml`, package scripts, hooks,
  `.dependency-cruiser.mjs`); select one evidence-backed candidate improvement
  with real observed friction/headroom (for example promoting an existing
  validation to an earlier/explicit gate, consolidating/rebalancing a check, or
  narrowing/retiring a low-value check), measure current baseline/headroom/
  latency/false-positive or churn behavior with exact commands, state lifecycle
  state (proposed/observing/advisory/etc.), exact proposed change/diff, risk
  override, rollback and expected cost; mark it **not applied** and make no
  policy/CI/config edits. If measurement shows no justified change, record
  retain-baseline with evidence rather than inventing one.
- **F3 — evidence (`docs/evals/gate-evolution.md`).** Record exact commands/
  results for measured baseline/latency/headroom/churn/false-positive probes,
  fixture acceptance/rejection matrix, one-value vs coherent comparison, safe
  retirement proof/protocol, the unapplied proposal outcome and honest
  limitations/unknowns. Distinguish model-free measured facts from proposed
  thresholds; no aggregate score or automatic promotion.

## Non-Goals

- New validator/engine/framework/schema, automatic policy/gate mutation or
  promotion, changing `docs/pipeline.md`, CI workflows, hooks, package scripts,
  `.dependency-cruiser.mjs`, source code or skills beyond declared docs.
- Splitting/rewriting existing gates beyond a recorded proposal; weakening or
  retiring any control in this slice; paid/model evaluation, runtime dependency,
  installer, distribution or release tag.
- Replacing #42 architecture assurance probes or #102 journey evidence; avoid
  duplicate implementations and keep #91 dogfooding inputs reusable.

## Acceptance Criteria

1. `skills/tighten-harness/SKILL.md` and
   `references/gate-lifecycle.md` define lifecycle states, coherent guarantee
   change sets (explicitly superseding literal one-ratchet wording), comparable
   baselines, fixtures/false-positive/latency/cost evidence, risk override,
   mandatory-control preservation, rollback/churn, incident discovery, separate
   explicit approval/proof for weakening/retirement and no automatic policy
   mutation.
2. `docs/analysis/gates/gate-evolution.md` covers coupled boundary-policy and
   independent-threshold examples for one-value vs coherent change set plus
   stale-baseline/unauthorized-diff/unrelated-change/bypassed-gate/
   concealed-failure rejection cases and safe retirement/override rules;
   `docs/analysis/gates/peritia-proposal.md` records one real Peritia proposal
   with measured baseline/headroom/latency/false-positive/churn data, exact
   proposed diff, rollback and lifecycle state, explicitly not applied.
3. `docs/evals/gate-evolution.md` records exact commands/results, fixture matrix,
   measured vs proposed facts/unknowns and limitations. Only declared files
   change; no policy/CI/config mutation, new engine/validator/runtime
   dependency, automatic promotion, paid draw or tag; validate-skills, evidence
   audit, lib tests and spec-check pass.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** update `tighten-harness` skill/reference with lifecycle/
  coherent change-set/evidence/risk/rollback/no-automatic-mutation rules;
  **MUST** document coupled-boundary and independent-threshold examples,
  rejection cases, safe retirement and one real measured unapplied Peritia
  proposal; **MUST NOT** edit policy/CI/config/gates/source or auto-promote,
  weaken/retire a control, add engine/runtime dependency or paid draw. **SHOULD**
  keep existing skill guardrails and concise output.
- Entities: lifecycle proposed/observing/advisory/enforced/retired; operations
  observe/advisory/strengthen/introduce/replace/consolidate/retire/rebalance;
  coherent guarantee improvement/change set; comparable baseline/headroom;
  positive/negative fixtures; false positive/latency/cost; risk override;
  mandatory controls; separate weakening/retirement approval + proof; rollback/
  churn/source remediation; incident/observed friction; unapplied dogfood
  proposal.
- Approach: read skill/policy/CI/config/gate evidence; write lifecycle reference
  + concise SKILL update; freeze protocol/examples; measure a real candidate in
  Peritia with existing scripts/tools (no edits); record proposal/evidence;
  run gates and spec-check.
- Structure: `skills/tighten-harness/SKILL.md`,
  `skills/tighten-harness/references/gate-lifecycle.md`,
  `docs/analysis/gates/gate-evolution.md`,
  `docs/analysis/gates/peritia-proposal.md`,
  `docs/evals/gate-evolution.md` and this spec; no code/config/policy changes.
- Operations: inventory existing gates/harness; define lifecycle/protocol and
  fixtures; measure baseline/headroom/latency/churn with exact commands; create
  proposal doc with diff/rollback/state and no application; record evidence/
  limitations; update Results.
- Norms: concise English Markdown; existing glossary/evidence vocabulary; design
  principles Evidence over assertion, Honest degradation, Human authority,
  Proportionality, Empirical improvement, Existing tools first, Portability
  respected; no fabricated metrics; unknown stays unknown.
- Safeguards: **MUST NOT** modify `docs/pipeline.md`, `.github/**`,
  `package.json`, hooks, `.dependency-cruiser.mjs`, source or undeclared skills;
  no automatic approval/promotion/weakening/retirement; no new validator/engine/
  runtime dependency/model/network/paid draw; temporary probes removed/restored
  with clean baseline proof.
- Tests: `node scripts/validate-skills.mjs --root skills`,
  `node scripts/check-evidence.mjs`, `node --test scripts/lib/*.test.mjs`,
  `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0168-gate-evolution.md --base HEAD~1`;
  verify links, no policy/config mutations and only declared files changed.

## Results

Implemented 2026-12-17 as a skills/docs/evidence-only slice; no policy, CI
workflow, hook, package script, boundary config, source or undeclared skill was
edited, and no automatic promotion/weakening/retirement, new engine/validator,
runtime dependency, model/network call, paid draw or tag occurred.

- `skills/tighten-harness/SKILL.md` and
  `skills/tighten-harness/references/gate-lifecycle.md` define lifecycle states
  (`proposed` → `observing`/`advisory` → `enforced` → `retired`), honest
  transitions, operations (observe/advisory/strengthen/introduce/replace/
  consolidate/retire/rebalance), comparable baseline/headroom, positive and
  negative fixtures, false-positive/latency/cost evidence, bounded risk
  override with named authority, mandatory-control preservation, rollback/churn,
  incident/observed-friction discovery, separate explicit approval + proof for
  weakening/retirement, no automatic policy mutation, and the coherent
  attributable guarantee change set that explicitly supersedes the literal
  "one ratchet per pass" wording. Existing read-only/config-only/approval and
  silence-is-not-consent guardrails are preserved.
- `docs/analysis/gates/gate-evolution.md` freezes the decision model with a
  coupled boundary-policy example (config/predicate + wiring + evidence) and an
  independent threshold example, stale-baseline/unauthorized-diff/
  unrelated-change/bypassed-gate/concealed-failure rejections, and safe
  retirement/override rules; policy/CI edits remain human gates and were not
  performed.
- `docs/analysis/gates/peritia-proposal.md` records one measured, explicitly
  **unapplied** `proposed` Peritia candidate: wiring the already-tracked
  top-level `scripts/check-staleness.test.mjs` (7 tests, 7 pass, 0 fail,
  median 0.59 s wall, 0 churn/no repo writes, no store dependence) into
  `selftest`/hook/CI and command lists, with exact 6-file diff, expected cost,
  bounded-override rules and rollback. Rejected alternatives retain baseline:
  `check-staleness --check` is red (84 cited/72 stale/3 uncited, exit 1);
  description budget max is 483/500 chars (headroom 17) with `--max-desc 450`
  warning 2 but exiting 0.
- `docs/evals/gate-evolution.md` records exact baseline/probe commands and
  results, the fixture acceptance/rejection matrix (existing model-free tests
  and a temporary-root safe-retirement proof), the one-value vs coherent
  comparison, the unapplied proposal outcome, measured-vs-proposed distinctions
  and limitations/unknowns.
- Gates: `node scripts/validate-skills.mjs --root skills` (18 SKILL.md, all
  clear, exit 0); `node scripts/check-evidence.mjs` (6 documents, 0 errors,
  0 warnings, exit 0); `node --test scripts/lib/*.test.mjs` (370 pass, 0 fail,
  exit 0); `node scripts/spec-check.mjs --spec
  docs/specs/active/SPEC-0168-gate-evolution.md --base HEAD~1` (contract holds,
  exit 0). Temporary probes were removed and only the six declared files
  changed.
