---
spec: SPEC-0160
spec_sha: 3c70f3cbebd0f946280b8c175902a7b5dd360a84dbbe93f13cd145c537916cf4
contract_sha: 83c5bdee14adf2f70cd038d378eee8ddf151203c06a335f30997a974e1b62050
---

# Implementation Prompt: SPEC-0160 Model-free micro-decision discovery DX evaluation protocol and dogfooding

## Source Spec

- docs/specs/active/SPEC-0160-discovery-dx-evaluation.md

## Requirements

- [required] [OB-1] MUST freeze a model-free DX protocol and separate task/rubric artifact mapped to the untouched 13-scenario corpus with held-out variants, pinned baseline/upstream/candidate arms, metrics/data collection, manual protocol and predeclared promotion/stop rules (source: SPEC-0160 OB-1).
- [required] [OB-2] MUST record model-free transcript checks and maintainer-dogfooding evidence/limitations honestly and preserve historical evidence (source: SPEC-0160 OB-2).
- [required] [OB-3] MUST NOT rewrite the frozen protocol/corpus/runner/schema or run paid/model inference/live comparison without separate budget authorization (source: SPEC-0160 OB-3).
- [required] [OB-4] MUST NOT claim measured superiority from unrun arms (source: SPEC-0160 OB-4).
- [suggested] [OB-5] SHOULD update discovery README and use `docs/evals/discovery-dx.md` for evidence (source: SPEC-0160 OB-5).
- [required] [OB-6] MUST NOT modify `docs/analysis/discovery/protocol.md`, `scenarios.json`, frozen/historical evidence, runner/schema, other skills, policy/milestones or active horizon (source: SPEC-0160 OB-6).
- [required] Scope F0: write `docs/analysis/discovery/dx-protocol.md` with status/authority and manual protocol rationale (existing runner lacks multi-turn sessions), pinned arms A current `find-blind-spots`, B pinned upstream `grill-with-docs` commit `1fffdf0c54d934d4cde43044cdf7477ec5284dfd` MIT with installed provenance unavailable unless verified, C `SPEC-0157` revision and D (`#98`) deferred until C screen; task/rubric link; full human-effort/interaction/engineering-outcome/economics metrics + data collection sheet; sample/exclusions/counterbalanced order/learning/uncertainty; predeclared promotion/stop rules and model-free/unmeasured boundaries (source: SPEC-0160 Scope F0).
- [required] Scope F1: write `docs/analysis/discovery/dx-tasks.md` freezing the task matrix and independent material decision/blind-spot rubric mapped to the untouched 13-scenario corpus plus held-out variants covering architecture dependency, domain vocabulary/conflicting terms, failure/invariant, known repo fact, trivial reversible fix, exploration/prototype, changed upstream answer, early stop, false-confidence traps and unnecessary-question traps; clearly not measured results or a new schema (source: SPEC-0160 Scope F1).
- [required] Scope F2: update `docs/analysis/discovery/README.md` to link the new artifacts without altering frozen protocol/corpus description, and write `docs/evals/discovery-dx.md` with pinned inputs/hashes, exact commands/results, model-free transcript checks, maintainer-dogfooding feedback/limitations, unmeasured items and retain/iterate/no-superiority promotion status (source: SPEC-0160 Scope F2).
- [required] Non-goals: no new eval runner/simulator/schema/metric engine/service/dashboard/workflow or rewrite of `protocol.md`/`scenarios.json`/existing 13 scenarios/other eval corpora; no paid/model/network inference or live multi-arm model/human comparison without explicit budget; no claiming measured usability/superiority from protocol/structure/dogfooding alone; no #98 persistence/apply before C screen, other-skill expansion, policy/horizon/authority change, runtime dependency/new skill/release tag/automatic promotion (source: SPEC-0160 Non-Goals).
- [required] Acceptance criteria: satisfy AC-1 through AC-4 with frozen DX protocol, task/rubric artifact, README/evidence mapping, untouched 13-scenario checker/tests and gates green, only declared files changed and no unapproved inference or superiority claim (source: SPEC-0160 Acceptance Criteria).

## Entities

- [required] Arms A/B/C/D, pinned baseline/upstream/candidate revisions, task/rubric artifact, held-out variants, material decision/blind-spot rubric, false-confidence/unnecessary-question traps, metrics/data collection sheet, screening/evidence threshold, predeclared promotion/stop rule, unmeasured arms, deferred #98 D arm (source: SPEC-0160 Prompt Notes Entities).
- [required] Existing discovery protocol/corpus/checker (`docs/analysis/discovery/protocol.md`, `scenarios.json`, `upstream.md`, `scripts/lib/discovery-protocol.mjs`), SPEC-0159 protocol and existing discovery evidence docs (source: SPEC-0160 Scope F0/F2).
- [suggested] New artifacts `dx-protocol.md`, `dx-tasks.md`, updated discovery README and `docs/evals/discovery-dx.md` (source: SPEC-0160 Scope F0–F2).

## Approach

- [required] Reconcile existing discovery protocol/upstream/evidence docs and SPEC-0159 protocol; preserve the frozen 13-scenario corpus and historical evidence untouched (source: SPEC-0160 Scope F0/F1).
- [suggested] Freeze arms/tasks/rubric/metrics/promotion criteria in the new protocol and task artifact before any candidate review; then record model-free transcript checks, maintainer-dogfooding feedback and honest unmeasured/limitation status in evidence (source: SPEC-0160 Scope F0–F2).
- [suggested] Use accessible Markdown tables and existing checker commands; no new runner/schema/automation and no paid inference without a separate budget decision (source: SPEC-0160 Prompt Notes Norms/Safeguards).

## Structure

- [write] `docs/analysis/discovery/dx-protocol.md` (source: SPEC-0160 files)
- [write] `docs/analysis/discovery/dx-tasks.md` (source: SPEC-0160 files)
- [write] `docs/analysis/discovery/README.md` (source: SPEC-0160 files)
- [write] `docs/evals/discovery-dx.md` (source: SPEC-0160 files)
- [write] `docs/specs/active/SPEC-0160-discovery-dx-evaluation.md` (source: SPEC-0160 files)
- [read] `docs/analysis/discovery/protocol.md` (source: SPEC-0160 Scope F0)
- [read] `docs/analysis/discovery/upstream.md` (source: SPEC-0160 Scope F0)
- [read] `docs/analysis/discovery/scenarios.json` (source: SPEC-0160 frozen corpus)
- [read] `docs/analysis/discovery/README.md` (source: SPEC-0160 Scope F2)
- [read] `docs/evals/discovery-protocol.md` (source: SPEC-0160 source docs)
- [read] `docs/evals/discovery-evaluation.md` (source: SPEC-0160 source docs)
- [read] `scripts/lib/discovery-protocol.mjs` (source: SPEC-0160 existing checker)

## Operations

- [required] Step 1: pin baseline/candidate/upstream provenance and reconcile existing protocol/evidence; run baseline `node scripts/check-discovery-protocol.mjs --corpus docs/analysis/discovery/scenarios.json` and `node --test scripts/lib/discovery-protocol.test.mjs` before edits (source: SPEC-0160 Scope F0).
- [required] Step 2: write `docs/analysis/discovery/dx-protocol.md` and `docs/analysis/discovery/dx-tasks.md` covering all arms, metrics/data collection, manual protocol, held-out variants, traps, promotion/stop rules and frozen-corpus mapping; update discovery README; run checker/tests and link inspection to confirm frozen corpus untouched (source: SPEC-0160 Scope F0–F2, AC-1/AC-2).
- [required] Step 3: record model-free transcript checks and maintainer-dogfooding feedback/limitations in `docs/evals/discovery-dx.md`; explicitly state unmeasured paid/live comparison and no superiority claim; run `node scripts/check-evidence.mjs` and other listed gates until green (source: SPEC-0160 Scope F2, AC-3/AC-4).
- [required] Step 4: run eval-lib/lib suites, sensor parity and spec-check; confirm only declared files changed, no paid/model/network draw, runner/schema/policy/historical rewrite, new skill/runtime/dependency or tag; update Results/status with observed commands/results (source: SPEC-0160 tests, AC-4).

## Norms

- [suggested] Concise accessible Markdown/tables using existing glossary/evidence vocabulary and no new schema; design principles Evidence over assertion, Honest degradation, Human authority, Proportionality, Empirical improvement, Existing tools first and Portability respected (source: SPEC-0160 Prompt Notes Norms).
- [suggested] Treat unavailable provenance/telemetry as unknown, preserve negative/inconclusive notes and mark thresholds proposed until agreed; distinguish model-free checks from live human/model comparison (source: SPEC-0160 Prompt Notes Norms/Safeguards).

## Safeguards

- [required] Do not modify `docs/analysis/discovery/protocol.md`, `scenarios.json`, frozen/historical evidence, runner/schema, other skills, policy/milestones or active horizon (source: SPEC-0160 Safeguards, Non-Goals).
- [required] Do not run paid/model/network inference or live multi-arm model/human comparison without separate budget authorization; do not claim measured superiority/usability from unrun arms (source: SPEC-0160 Safeguards, Non-Goals).
- [required] Do not add a new runner/simulator/schema/metric engine/dashboard/workflow, hidden persistence/apply, automatic promotion or release tag; keep #98 D arm deferred and independent human promotion authority (source: SPEC-0160 Non-Goals).

## Verification

- [required] [AC-1] Inspect `dx-protocol.md` for pinned arms/provenance, upstream commit `1fffdf0c…`, deferred D arm, task/rubric link, metrics/data sheet, manual/model-free boundary, sample/order/exclusions/uncertainty, promotion/stop rules and SPEC-0159 consistency (source: SPEC-0160 AC-1).
- [required] [AC-2] Inspect `dx-tasks.md` for frozen task matrix/rubric mapped to untouched 13 scenarios plus held-out variants covering all required categories/traps and not claiming measured results/new schema (source: SPEC-0160 AC-2).
- [required] [AC-3] Inspect discovery README links and `docs/evals/discovery-dx.md` for pinned inputs/hashes, commands/results, model-free transcript checks, maintainer dogfooding/limitations, unmeasured items and retain/iterate/no-superiority status (source: SPEC-0160 AC-3).
- [required] [AC-4] Run discovery-protocol checker/tests, evidence audit, eval-lib/lib suites, sensor parity and spec-check; confirm untouched scenarios/corpus, only declared files changed and no unapproved inference/rewrite/policy/dependency/tag (source: SPEC-0160 AC-4).

Done when every acceptance criterion passes, listed gates are green with only declared files changed, and this spec's Results and status are updated.
