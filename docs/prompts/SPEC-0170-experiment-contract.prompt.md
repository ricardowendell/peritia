---
spec: SPEC-0170
spec_sha: 8e6146a4b7049b617324da57851102369bf9dd6a80de3d8585897c7d26a97de3
contract_sha: c641dcc2843b663c52b44d1bb1e26ab86d3822456aa7f241a20eedce4fa7b5da
---

# Implementation Prompt: SPEC-0170 Portable experiment contract and model-free integrity verifier

## Source Spec

- docs/specs/active/SPEC-0170-experiment-contract.md

## Requirements

- [required] [OB-1] MUST define Markdown brief/versioned experiment contract with predeclared criteria/oracle/freeze/amendment/post-hoc/outcome/actual run boundaries and reuse existing evidence/evaluation concepts (source: SPEC-0170 OB-1).
- [required] [OB-2] MUST implement pure strict TS structural verifier + thin read-only script with deterministic JSON/text and 0/1/2 exits (source: SPEC-0170 OB-2).
- [required] [OB-3] MUST cover positive/negative/inconclusive/invalid and malformed/stale/changed-oracle/unequal/post-hoc/missing/aborted/fabricated fixtures and never claim scientific validity (source: SPEC-0170 OB-3).
- [required] [OB-4] MUST NOT add execution runner/paid call/new skill/CLI subcommand/duplicate store/runtime dependency (source: SPEC-0170 OB-4).
- [suggested] [OB-5] SHOULD keep lightweight observation allowed and measure overhead vs plain Markdown (source: SPEC-0170 OB-5).
- [required] [OB-6] MUST NOT write files/execute commands/call model/network/modify policy/history/skills/existing contracts/runners or add runtime dependency/implicit execution/generic engine; treat missing/unknown/judgment-required honestly; clean temp artifacts and only declared files change (source: SPEC-0170 OB-6).
- [required] Scope: write `docs/analysis/exploration/experiment-contract.md`, `src/capabilities/exploration/experiment-contract.ts`, `scripts/experiment-contract.mjs`, `scripts/lib/experiment-contract.test.mjs`, `scripts/lib/fixtures/experiment-contract.json`, `docs/evals/experiment-contract.md`, and this spec's Results/status; exact 7 declared files only (source: SPEC-0170 Scope F0–F3).
- [required] Contract fields: question/falsifiable hypothesis, arms/baseline/inputs/controls, predeclared metric/criteria/oracle provenance/digests, budget, run identity/environment, observations/artifacts/exits/cost/limitations, amendments, post-hoc vs confirmatory, outcome classes, judgment-required/unknown, structural integrity vs scientific validity; reproduce one local comparison and measure overhead vs plain Markdown (source: SPEC-0170 Scope F0/F3).

## Entities

- [required] Experiment brief/contract v1, hypothesis/arms/inputs/controls, predeclared criteria/oracle/digests, budget, run identity/environment, observations/artifacts/exits/cost/limitations, amendments, post-hoc/confirmatory, supported/rejected/inconclusive/invalid, judgment-required/unknown, local comparison overhead (source: SPEC-0170 Prompt Notes Entities).

## Approach

- [required] Read existing evidence-contract/evaluation protocol/architecture/ADR-0007; write contract guidance; write tests/fixtures red first; implement pure validator/entry; reproduce local comparison/overhead; record evidence/limitations; run gates/spec-check (source: SPEC-0170 Prompt Notes Approach).
- [suggested] Keep lightweight observation valid without mandatory freezing and reuse existing evidence/evaluation vocabulary/concepts rather than duplicating a runner/store (source: SPEC-0170 Non-Goals).

## Structure

- [write] `docs/analysis/exploration/experiment-contract.md` (source: SPEC-0170 files)
- [write] `src/capabilities/exploration/experiment-contract.ts` (source: SPEC-0170 files)
- [write] `scripts/experiment-contract.mjs` (source: SPEC-0170 files)
- [write] `scripts/lib/experiment-contract.test.mjs` (source: SPEC-0170 files)
- [write] `scripts/lib/fixtures/experiment-contract.json` (source: SPEC-0170 files)
- [write] `docs/evals/experiment-contract.md` (source: SPEC-0170 files)
- [write] `docs/specs/active/SPEC-0170-experiment-contract.md` (source: SPEC-0170 files)
- [read] `docs/evals/evaluation-protocol.md` (source: SPEC-0170 source docs)
- [read] `docs/evals/implementation-contracts.md` (source: SPEC-0170 source docs)
- [read] `docs/glossary.md` (source: SPEC-0170 source docs)
- [read] `docs/architecture.md` (source: SPEC-0170 source docs)
- [read] `docs/decisions/ADR-0007-modular-node-typescript-core.md` (source: SPEC-0170 source docs)
- [read] `docs/specs/active/SPEC-0169-exploratory-routing.md` (source: SPEC-0170 source docs)

## Operations

- [required] Step 1: Inspect existing evidence/evaluation/architecture/ADR conventions and SPEC-0169 routing; define contract/brief fields, structural rules, outcome/judgment boundaries and fixture matrix; write tests/fixtures first and see failures. (source: SPEC-0170 Scope F0, AC-1/AC-3)
- [required] Step 2: Implement pure strict TypeScript validator `src/capabilities/exploration/experiment-contract.ts` and thin read-only `scripts/experiment-contract.mjs` with deterministic JSON/text, 0/1/2 exits; run tests/typecheck/boundaries until green. (source: SPEC-0170 Scope F1/F2, AC-2)
- [required] Step 3: Exercise positive/negative/inconclusive/invalid and malformed/stale/changed-oracle/unequal/post-hoc/missing/aborted/fabricated fixtures; reproduce one local model-free comparison from recorded inputs/commands/artifacts and measure overhead vs plain Markdown; write `docs/evals/experiment-contract.md` with exact commands/results/limits. (source: SPEC-0170 Scope F3, AC-3)
- [required] Step 4: Update spec Results/status; run listed gates and spec-check `--base HEAD~1` proving exact 7 files changed; confirm no writes/execution/model/network/new runtime dependency/runner/skill/paid draw. (source: SPEC-0170 Safeguards, AC-3)

## Norms

- [suggested] Strict TypeScript/Node 24 erasable syntax, named exports, no ambient effects in src; thin read-only entry; concise Markdown; design principles Evidence over assertion, Honest degradation, Existing tools first, Proportionality, Human authority, Empirical improvement, Portability (source: SPEC-0170 Prompt Notes Norms).
- [required] Commit with Conventional Commits; no push (source: AGENTS.md, worker convention).

## Safeguards

- [required] Do not write files/execute commands/call model/network/modify policy/history/skills/existing contracts/runners or add runtime dependency/implicit execution/generic engine; treat missing/unknown/judgment-required honestly; clean temp artifacts and only declared files change (source: SPEC-0170 Safeguards, Non-Goals).
- [required] Do not overclaim scientific validity or coerce unknown/missing/aborted/fabricated evidence into pass; do not duplicate evidence store/schema framework or add a `peritia` CLI subcommand (source: SPEC-0170 Non-Goals/Safeguards).

## Verification

- [required] [AC-1] Inspect experiment-contract.md for brief/versioned fields, freeze/amendment/post-hoc/confirmatory outcomes/actual run/unknown/judgment boundaries and reuse of existing concepts with no duplicate runner/store (source: SPEC-0170 AC-1).
- [required] [AC-2] Run `node --test scripts/lib/experiment-contract.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`; inspect pure/adapter coverage of all required positive/negative/inconclusive/invalid fixtures, deterministic 0/1/2 exits, no writes/execution/model/network and no validity overclaim (source: SPEC-0170 AC-2).
- [required] [AC-3] Inspect `docs/evals/experiment-contract.md`; run check-evidence, lib tests, spec-check `--base HEAD~1`; confirm exact 7 declared files, reproduced local comparison/overhead, honest limits and no runtime dependency/skill/runner/paid changes (source: SPEC-0170 AC-3).

Done when every acceptance criterion passes, listed gates are green with only declared files changed, and this spec's Results and status are updated.
