---
spec: SPEC-0169
spec_sha: b4a7d2bb12b003f435590657eb4dc443ce42eb4a9681e9964c875c5912a343e3
contract_sha: e87773a9a411ff1b53ee205103e73222a305406ba80c735f66bb3725d1dc9612
---

# Implementation Prompt: SPEC-0169 Exploratory activity contracts and adaptive routing

## Source Spec

- docs/specs/active/SPEC-0169-exploratory-routing.md

## Requirements

- [required] [OB-1] MUST define exploratory activity rules and adaptive routing using existing capabilities only, covering six activity scenarios, independent activity/durability/risk/rigor, optional L0-L3 depth, no mandatory stages or empty scaffolding, explicit unknowns/stop/safety rules and readiness-to-explore vs readiness-to-ship (source: SPEC-0169 OB-1).
- [required] [OB-2] MUST include routing examples/negative fixtures and model-free direct/current/adaptive comparison evidence with honest limits (source: SPEC-0169 OB-2).
- [required] [OB-3] MUST NOT add a new skill/engine/runner/runtime dependency/mandatory lifecycle, run paid/live comparisons or claim superiority (source: SPEC-0169 OB-3).
- [suggested] [OB-4] SHOULD use the accepted glossary terms and existing composition (source: SPEC-0169 OB-4).
- [required] [OB-5] MUST NOT add skill/code/runtime dependency, modify skills/runner/frozen corpus/policy/history, run model/network/paid session or claim measured behavior/outcome; restore any temp probes and only declared files change (source: SPEC-0169 OB-5).
- [required] Scope: write `docs/analysis/exploration/routing.md`, `docs/evals/exploratory-routing.md`, and this spec's Results/status; exact three declared files only; no code/skill/policy/runtime changes (source: SPEC-0169 Scope F0–F1).
- [required] Cover quick prototype, technical PoC, spike, controlled experiment, durable feature, sensitive prototype; model-free route comparison/table/artifact counts; time/tokens/human behavior honestly unmeasured without approved live pilot (source: SPEC-0169 Scope F0–F1).

## Entities

- [required] Exploratory activity (prototype/PoC/spike/experiment/durable work), Exploration disposition, independent activity/durability/risk/evidence-rigor dimensions, mixed activities, optional L0-L3 depth, minimal question/scope/criteria/budget/disposition, readiness to explore vs ship, negative fixtures, direct/current/adaptive routes (source: SPEC-0169 Prompt Notes Entities).

## Approach

- [required] Read glossary/service blueprint/principles/#87 protocol/#97 discovery/bootstrap readiness evidence; write routing contract and model-free comparison/negative fixtures; record limits/unknowns; run gates/spec-check (source: SPEC-0169 Prompt Notes Approach).
- [suggested] Compose existing capabilities and accepted glossary terms instead of introducing a new skill or mandatory lifecycle; keep evidence explicitly model-free and non-superiority (source: SPEC-0169 Non-Goals).

## Structure

- [write] `docs/analysis/exploration/routing.md` (source: SPEC-0169 files)
- [write] `docs/evals/exploratory-routing.md` (source: SPEC-0169 files)
- [write] `docs/specs/active/SPEC-0169-exploratory-routing.md` (source: SPEC-0169 files)
- [read] `docs/glossary.md` (source: SPEC-0169 source docs)
- [read] `docs/product/service-blueprint.md` (source: SPEC-0169 source docs)
- [read] `docs/product/principles.md` (source: SPEC-0169 source docs)
- [read] `docs/evals/evaluation-protocol.md` (source: SPEC-0169 source docs)
- [read] `docs/specs/active/SPEC-0157-micro-decision-discovery.md` (source: SPEC-0169 source docs)

## Operations

- [required] Step 1: Read existing glossary/blueprint/principles/evaluation protocol/discovery/bootstrap docs; draft routing contract with activity matrix, independent dimensions, optional depth, minimal artifacts, safety/unknown/stop/readiness rules and negative fixtures. (source: SPEC-0169 Scope F0)
- [required] Step 2: Build model-free direct/current/adaptive comparison table across six scenarios with observable artifacts/questions/tables, negative results and unmeasured time/tokens/behavior limits; write evidence page. (source: SPEC-0169 Scope F1)
- [required] Step 3: Update spec Results/status implemented; verify links/claims/no live or superiority claim; run check-evidence, lib tests and spec-check `--base HEAD~1`; confirm only three declared files changed. (source: SPEC-0169 AC-1–AC-3)

## Norms

- [suggested] Concise accessible Markdown using glossary/evidence vocabulary; design principles Proportionality, Human authority, Honest degradation, Empirical improvement, Existing tools first, Intent continuity, Portability, Composability (source: SPEC-0169 Prompt Notes Norms).
- [required] Commit with Conventional Commits; no push (source: AGENTS.md, worker convention).

## Safeguards

- [required] Do not add skill/code/runtime dependency, modify skills/runner/frozen corpus/policy/history, run model/network/paid session or claim measured behavior/outcome; restore temp probes and only declared files change (source: SPEC-0169 Safeguards, Non-Goals).
- [required] Do not fabricate metrics/timings or turn design evidence into a live superiority claim; time/tokens/behavior remain explicitly unknown/not run (source: SPEC-0169 Safeguards).

## Verification

- [required] [AC-1] Inspect routing.md for all six activity scenarios, independent dimensions/mixed activities, optional L0-L3 depth, minimal contracts, no mandatory stages/scaffolding, explicit unknowns/stop/safety, readiness distinction, examples/negative fixtures (source: SPEC-0169 AC-1).
- [required] [AC-2] Inspect exploratory-routing.md for model-free direct/current/adaptive comparison, observable artifact/question/table differences, negative-fixture outcomes and honest limits/unknowns with no paid/live/superiority claim (source: SPEC-0169 AC-2).
- [required] [AC-3] Run check-evidence, `node --test scripts/lib/*.test.mjs`, spec-check `--base HEAD~1`; confirm exact 3 files changed and no code/skill/runtime/policy/paid changes (source: SPEC-0169 AC-3).

Done when every acceptance criterion passes, listed gates are green with only declared files changed, and this spec's Results and status are updated.
