---
spec: SPEC-0159
spec_sha: 0dcfdf76b6a4f1d19c2acd8b97474a443b2960fea11fe339767cd310a4169a6d
contract_sha: 7d91473f5882a55a4894919de675aaf08a23586e61aac3bffb1616b852737ea7
---

# Implementation Prompt: SPEC-0159 Shared minimal evaluation and promotion protocol slice

## Source Spec

- docs/specs/active/SPEC-0159-evaluation-protocol-promotion-slice.md

## Requirements

- [required] [OB-1] MUST provide one canonical minimal protocol covering E0–E4 boundaries, clean draws/screening, matched arms/provenance/oracles, negative/unknown retention and human promotion/stop rules (source: SPEC-0159 OB-1).
- [required] [OB-2] MUST preserve existing runner/schema/history and leave broader #65 open (source: SPEC-0159 OB-2).
- [required] [OB-3] MUST NOT create a new evaluation system, automatic promotion or policy change (source: SPEC-0159 OB-3).
- [suggested] [OB-4] SHOULD link the existing product value/evidence model to the protocol (source: SPEC-0159 OB-4).
- [required] [OB-5] MUST NOT edit coverage/matrix history, frozen discovery protocol/corpus, runner/schema, policies/milestones, prior evidence or active horizon (source: SPEC-0159 OB-5).
- [required] Scope F0: write `docs/evals/evaluation-protocol.md` as the canonical minimal protocol reconciling existing value-and-evidence, coverage, evaluation-economics, discriminating-cases and discovery-protocol conventions without duplicating inventories/history: E0–E4 layers and claim boundaries; matched arms/provenance/execution-grading identity/oracles/held-out/isolation/contamination/unknown telemetry; screening vs ≥5 clean draws/evidence classes and unknown/negative/stale retention; predeclared practical improvement criteria and critical regression guards, per-case tradeoffs/Pareto not fabricated aggregates, human promotion/policy authority, retain/iterate/stop behavior, no weakening mandatory controls; name #99/#102/#95 consumers and leave broader #65 economics/selection/runner work open (source: SPEC-0159 Scope F0).
- [required] Scope F1: add a concise link/route from `docs/product/value-and-evidence.md` to `docs/evals/evaluation-protocol.md` as the shared minimal protocol without duplicating its text or changing proposed-baseline status (source: SPEC-0159 Scope F1).
- [required] Non-goals: no runner/schema/coverage/matrix history/frozen discovery corpus/protocol/historical evidence/new evaluation system/store/judge/paid run rewrite; no broader #65 economics/execution-selection/runner work or promotion automation; no skill/runtime/dependency/plugin/generic schema; no policy/horizon/gate authority change or automatic promotion/activation/tag (source: SPEC-0159 Non-Goals).
- [required] Acceptance criteria: satisfy AC-1 through AC-4 with protocol layers/claims/draws/provenance/promotion/stop/retention rules, existing-doc relationship/consumers, product model link and all listed gates green with only declared docs/spec files changed (source: SPEC-0159 Acceptance Criteria).

## Entities

- [required] E0–E4 evaluation layers, screening vs clean draws, arm/baseline/control, provenance/execution/grading identity, independent oracle, held-out, contamination/leakage, negative/inconclusive/stale/unresolved, critical regression guard, Pareto/per-case tradeoffs, human promotion/stop decision, broader #65 remainder (source: SPEC-0159 Prompt Notes Entities).
- [required] Existing authority docs: `docs/evals/coverage.md`, `docs/evals/evaluation-economics.md`, `docs/evals/discriminating-cases.md`, `docs/analysis/discovery/protocol.md`, `docs/product/value-and-evidence.md`, `docs/decisions/ADR-0002-shared-evidence-kernel.md` (source: SPEC-0159 source docs).
- [suggested] New canonical doc `docs/evals/evaluation-protocol.md` and product-model link (source: SPEC-0159 Scope F0/F1).

## Approach

- [required] Read and reconcile existing evidence/economics/discriminating/discovery conventions first; extract a minimal shared protocol without rewriting their historical records or introducing new runner/schema (source: SPEC-0159 Scope F0).
- [suggested] Draft the canonical protocol with explicit sections for layers/claims, draws/evidence classes, arms/provenance/oracles, promotion/stop/retention and consumer/open-remainder notes; then add the one product-model link and verify links/gates (source: SPEC-0159 Scope F0/F1).
- [suggested] Use existing glossary/evidence vocabulary and avoid inventing measurements; state unknown/unmeasured explicitly and keep broader #65 open (source: SPEC-0159 Prompt Notes Norms/Safeguards).

## Structure

- [write] `docs/evals/evaluation-protocol.md` (source: SPEC-0159 files)
- [write] `docs/product/value-and-evidence.md` (source: SPEC-0159 files)
- [write] `docs/specs/active/SPEC-0159-evaluation-protocol-promotion-slice.md` (source: SPEC-0159 files)
- [read] `docs/evals/coverage.md` (source: SPEC-0159 Scope F0)
- [read] `docs/evals/evaluation-economics.md` (source: SPEC-0159 Scope F0)
- [read] `docs/evals/discriminating-cases.md` (source: SPEC-0159 Scope F0)
- [read] `docs/analysis/discovery/protocol.md` (source: SPEC-0159 Scope F0)
- [read] `docs/product/value-and-evidence.md` (source: SPEC-0159 Scope F1)
- [read] `docs/decisions/ADR-0002-shared-evidence-kernel.md` (source: SPEC-0159 related decision)

## Operations

- [required] Step 1: read/reconcile existing evidence/economics/discriminating/discovery conventions and record the exact cross-references; verify `node scripts/check-evidence.mjs` baseline before edits (source: SPEC-0159 Scope F0).
- [required] Step 2: write `docs/evals/evaluation-protocol.md` with all required sections and minimal shared rules; add the concise link in `docs/product/value-and-evidence.md` without duplicating the protocol (source: SPEC-0159 Scope F0/F1, AC-1/AC-2/AC-3).
- [required] Step 3: inspect all cross-references/links and run `node scripts/check-evidence.mjs`, `node --test scripts/lib/evals/*.test.mjs`, `node --test scripts/lib/*.test.mjs`, `node scripts/check-sensor-parity.mjs` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0159-evaluation-protocol-promotion-slice.md`; fix findings (source: SPEC-0159 tests, AC-4).
- [required] Step 4: confirm only declared docs/spec files changed and no historical evidence/runner/schema/policy/milestones/active horizon changed; update Results/status with exact observed commands/results (source: SPEC-0159 tests, AC-4).

## Norms

- [suggested] Concise English docs using existing glossary/evidence vocabulary, no duplicate inventories or new measurement claims; design principles Evidence over assertion, Honest degradation, Proportionality, Human authority, Empirical improvement and Existing tools first respected (source: SPEC-0159 Prompt Notes Norms).
- [suggested] Keep `docs/product/value-and-evidence.md` proposed-baseline status and avoid adding policy/authority; link rather than duplicate the full protocol (source: SPEC-0159 Scope F1).

## Safeguards

- [required] Do not edit coverage/matrix history, frozen discovery protocol/corpus, runner/schema, policies/milestones, prior evidence or active horizon (source: SPEC-0159 Safeguards, Non-Goals).
- [required] Do not create a new evaluation system/store/judge, automatic promotion, promotion automation, policy/gate change or broader #65 economics/execution/runner implementation (source: SPEC-0159 Non-Goals).
- [required] Do not run paid/model/network draws, add runtime/dependency/plugin/schema or create a release tag; treat absent/unknown data as unknown (source: SPEC-0159 Safeguards, Non-Goals).

## Verification

- [required] [AC-1] Inspect `docs/evals/evaluation-protocol.md` for E0–E4 claim boundaries, screening/clean-draw rules, matched-arm/provenance/oracle/unknown/isolation rules and preserved negative/inconclusive/stale history without contradictions (source: SPEC-0159 AC-1).
- [required] [AC-2] Inspect promotion/stop rules: predeclared criteria/critical-regression guards, per-case/Pareto not fabricated aggregate, human promotion/policy authority, retain/iterate/stop and no mandatory-control weakening (source: SPEC-0159 AC-2).
- [required] [AC-3] Inspect relationship to existing docs/consumers (#99/#102/#95), broader #65 open note and product-model link without text duplication/status change (source: SPEC-0159 AC-3).
- [required] [AC-4] Run listed gates; confirm only declared docs/spec files changed and no historical evidence/runner/schema/policy/milestones/paid draw/dependency/tag changed; record exact results (source: SPEC-0159 AC-4).

Done when every acceptance criterion passes, listed gates are green with only declared files changed, and this spec's Results and status are updated.
