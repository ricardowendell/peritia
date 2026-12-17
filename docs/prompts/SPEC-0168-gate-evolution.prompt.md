---
spec: SPEC-0168
spec_sha: 644be0f3490a2915a8081699adad8b68e74ee3ce2e0705247f356e4f1d07a9ce
contract_sha: 7b1239ed98c3f419f60649a3836461ebec3946e372dd4abe6d724d123fda0b66
---

# Implementation Prompt: SPEC-0168 Evolutionary gate lifecycle and dogfood proposal

## Source Spec

- docs/specs/active/SPEC-0168-gate-evolution.md

## Requirements

- [required] [OB-1] MUST update `tighten-harness` skill/reference with lifecycle/coherent change-set/evidence/risk/rollback/no-automatic-mutation rules (source: SPEC-0168 OB-1).
- [required] [OB-2] MUST document coupled-boundary and independent-threshold examples, rejection cases, safe retirement and one real measured unapplied Peritia proposal (source: SPEC-0168 OB-2).
- [required] [OB-3] MUST NOT edit policy/CI/config/gates/source or auto-promote, weaken/retire a control, add engine/runtime dependency or paid draw (source: SPEC-0168 OB-3).
- [suggested] [OB-4] SHOULD keep existing skill guardrails and concise output (source: SPEC-0168 OB-4).
- [required] [OB-5] MUST NOT modify `docs/pipeline.md`, `.github/**`, `package.json`, hooks, `.dependency-cruiser.mjs`, source or undeclared skills; no automatic approval/promotion/weakening/retirement; no new validator/engine/runtime dependency/model/network/paid draw; temporary probes removed/restored with clean baseline proof (source: SPEC-0168 OB-5).
- [required] Scope: update `skills/tighten-harness/SKILL.md`; add `skills/tighten-harness/references/gate-lifecycle.md`; write `docs/analysis/gates/gate-evolution.md`, `docs/analysis/gates/peritia-proposal.md`, `docs/evals/gate-evolution.md`; update spec Results/status; exact 6 declared files only (source: SPEC-0168 Scope F0–F3).
- [required] Lifecycle proposed/observing/advisory/enforced/retired; coherent guarantee change set superseding literal one-ratchet wording; mandatory controls preserved; separate explicit approval/proof for weakening/retirement; real Peritia proposal explicitly not applied with exact diff/rollback/measured baseline/headroom/latency/false-positive/churn (source: SPEC-0168 Scope F0–F3).

## Entities

- [required] Lifecycle states/operations, coherent guarantee improvement/change set, comparable baseline/headroom, positive/negative fixtures, false-positive/latency/cost, risk override, mandatory controls, separate weakening/retirement approval+proof, rollback/churn/source remediation, incident/observed friction, unapplied dogfood proposal (source: SPEC-0168 Prompt Notes Entities).

## Approach

- [required] Read tighten-harness skill, pipeline, CI, package scripts, hooks and boundary gate evidence; update skill/reference; freeze protocol/examples; measure a real Peritia candidate using existing scripts/tools without editing; record proposal/evidence/limitations (source: SPEC-0168 Prompt Notes Approach).
- [suggested] Prefer a measured retain-baseline proposal over inventing a change if no improvement is justified; preserve existing skill guardrails/output (source: SPEC-0168 Scope F2).

## Structure

- [write] `skills/tighten-harness/SKILL.md` (source: SPEC-0168 files)
- [write] `skills/tighten-harness/references/gate-lifecycle.md` (source: SPEC-0168 files)
- [write] `docs/analysis/gates/gate-evolution.md` (source: SPEC-0168 files)
- [write] `docs/analysis/gates/peritia-proposal.md` (source: SPEC-0168 files)
- [write] `docs/evals/gate-evolution.md` (source: SPEC-0168 files)
- [write] `docs/specs/active/SPEC-0168-gate-evolution.md` (source: SPEC-0168 files)
- [read] `docs/pipeline.md` (source: SPEC-0168 source docs)
- [read] `.github/workflows/skills.yml` (source: SPEC-0168 existing gate read)
- [read] `package.json` (source: SPEC-0168 existing gate read)
- [read] `.dependency-cruiser.mjs` (source: SPEC-0168 source docs)
- [read] `docs/evals/architecture-boundaries.md` (source: SPEC-0168 source docs)
- [read] `docs/evals/evaluation-protocol.md` (source: SPEC-0168 source docs)
- [read] `docs/product/value-and-evidence.md` (source: SPEC-0168 source docs)

## Operations

- [required] Step 1: Inventory existing harness/gates/lifecycle wording; draft `references/gate-lifecycle.md` and concise SKILL.md update covering all states/operations/evidence/risk/rollback/no-auto-mutation rules. (source: SPEC-0168 Scope F0)
- [required] Step 2: Write `docs/analysis/gates/gate-evolution.md` with coupled-boundary vs independent-threshold examples, rejection cases, safe retirement/override rules and consent boundaries. (source: SPEC-0168 Scope F1)
- [required] Step 3: Select one real Peritia gate candidate, measure baseline/headroom/latency/false-positive/churn with exact commands (temp probes restored/removed; no policy/CI/config edits), write `docs/analysis/gates/peritia-proposal.md` with exact proposed diff/rollback/lifecycle state and explicitly not applied; record evidence/limits in `docs/evals/gate-evolution.md`. (source: SPEC-0168 Scope F2–F3)
- [required] Step 4: Update spec Results/status; run validate-skills, check-evidence, lib tests and spec-check `--base HEAD~1`; confirm only 6 declared files changed and no policy/CI/config mutation. (source: SPEC-0168 AC-1–AC-3)

## Norms

- [suggested] Concise accessible Markdown using existing glossary/evidence vocabulary and existing skill style; design principles Evidence over assertion, Honest degradation, Human authority, Proportionality, Empirical improvement, Existing tools first, Portability (source: SPEC-0168 Prompt Notes Norms).
- [required] Commit with Conventional Commits; no push (source: AGENTS.md, worker convention).

## Safeguards

- [required] Do not modify `docs/pipeline.md`, `.github/**`, `package.json`, hooks, `.dependency-cruiser.mjs`, source or undeclared skills; no automatic approval/promotion/weakening/retirement; no new validator/engine/runtime dependency/model/network/paid draw; temp probes removed/restored with clean baseline proof; only declared files change (source: SPEC-0168 Safeguards, Non-Goals).
- [required] Do not hide unknown/measurement gaps or present a proposal as applied; no fabricated metrics or aggregate score (source: SPEC-0168 Safeguards).

## Verification

- [required] [AC-1] Inspect `tighten-harness/SKILL.md` and `references/gate-lifecycle.md` for lifecycle states/operations, coherent change sets, baselines, fixtures/false-positive/latency/cost, risk override, mandatory controls, separate approval/proof for weakening/retirement, rollback/churn and no automatic mutation; verify legacy one-ratchet wording superseded (source: SPEC-0168 AC-1).
- [required] [AC-2] Inspect `gate-evolution.md` examples/rejections/safe retirement and `peritia-proposal.md` measured unapplied proposal with exact diff/rollback/state; inspect `gate-evolution.md` evidence commands/results/unknowns/limits (source: SPEC-0168 AC-2).
- [required] [AC-3] Run validate-skills, check-evidence, `node --test scripts/lib/*.test.mjs`, spec-check `--base HEAD~1`; confirm only declared files changed, temp probes cleaned and no policy/CI/config/runtime/paid changes (source: SPEC-0168 AC-3).

Done when every acceptance criterion passes, listed gates are green with only declared files changed, and this spec's Results and status are updated.
