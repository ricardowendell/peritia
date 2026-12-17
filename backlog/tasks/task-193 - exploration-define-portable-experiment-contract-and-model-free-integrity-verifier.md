---
id: TASK-193
title: >-
  exploration: define portable experiment contract and model-free integrity
  verifier
status: Done
assignee: []
created_date: '2026-12-17T21:21:00Z'
updated_date: '2026-12-17T22:02:00Z'
labels:
  - v2
  - exploration
  - evals
dependencies:
  - TASK-192
references:
  - https://github.com/ricardowendell/peritia/issues/93
  - https://github.com/ricardowendell/peritia/issues/92
  - https://github.com/ricardowendell/peritia/issues/65
  - docs/evals/evaluation-protocol.md
  - docs/evals/evidence-contract.md
priority: high
type: feature
ordinal: 193000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Origin: #93 (P1 M6 EXP2), agreed V2.18.0 exploratory-engineering slice; depends on SPEC-0169/#92. Define portable Markdown brief plus smallest versioned structured experiment contract: question, falsifiable hypothesis, arms/baseline, inputs, controls, predeclared metrics/criteria, oracle provenance, budget, run identity/environment, observations, uncertainty and disposition. Freeze criteria/fixtures/oracle via digests before measurement when warranted; distinguish amendments and exploratory post-hoc findings from confirmatory evidence; capture actual command exits/artifacts/missing/failed/aborted runs/cost/limitations; outcome classes supported/rejected/inconclusive/invalid. Reuse existing #37 evidence primitives/#65 protocol; arbitrary project tools remain execution owners; no implicit execution, paid calls, generic runner or duplicate evidence store. Implement small pure strict TypeScript structural validator under src/capabilities/exploration plus thin read-only scripts/experiment-contract.mjs (deterministic JSON/text, 0/1/2 exits, no writes/apply/model/network) and fixtures/tests for positive/negative/inconclusive/malformed/stale/changed-oracle/unequal-inputs/post-hoc-threshold/missing/aborted/fabricated cases; explicit judgment-required/unknown; reproduce one local comparison from recorded inputs/commands/artifacts and measure overhead vs plain Markdown. Evidence docs/evals/experiment-contract.md. Draft spec: SPEC-0170.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 docs/analysis/exploration/experiment-contract.md defines the portable Markdown brief and versioned structured contract fields, freeze/amendment/post-hoc/confirmatory distinctions, outcome classes, actual vs missing/failed/aborted run capture, unknown/judgment-required boundaries and reuse of existing evidence primitives; arbitrary project tools remain execution owners with no implicit execution/generic runner/duplicate store.
- [x] #2 src/capabilities/exploration/experiment-contract.ts is pure strict TypeScript structural validation and scripts/experiment-contract.mjs is a thin read-only verifier (deterministic JSON/text, 0/1/2 exits, no writes/execution/model/network); fixtures/tests cover valid supported/rejected/inconclusive/invalid experiments plus malformed/stale/changed-oracle/unequal-inputs/post-hoc-threshold/missing/aborted/fabricated cases and never claim scientific validity or turn unknown into pass.
- [x] #3 docs/evals/experiment-contract.md records exact commands/results, one reproduced local comparison from recorded inputs/commands/artifacts and overhead vs plain Markdown, with limitations/unknowns; only declared files change, no new runtime dependency/skill/paid draw/runner/schema duplicate; typecheck/boundaries/lib tests/evidence/spec-check pass.
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Delivered SPEC-0170 portable experiment contract + pure TS model-free structural verifier, thin read-only script, fixtures/tests and local comparison/overhead evidence; reviewer APPROVE.
<!-- SECTION:FINAL_SUMMARY:END -->
