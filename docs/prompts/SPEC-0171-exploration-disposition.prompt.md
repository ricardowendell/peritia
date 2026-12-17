---
spec: SPEC-0171
spec_sha: bbc2cbf85db3a542054d4783e0b62162594abd56be5099c4719516c322de530a
contract_sha: 2412ab9afd13d2ca1de75f26aa5f28c0b607741f3243892769461af11b47c34b
---

# Implementation Prompt: SPEC-0171 Exploration artifact disposition and explicit promotion protocol

## Source Spec

- docs/specs/active/SPEC-0171-exploration-disposition.md

## Requirements

- [required] [OB-1] MUST define all four dispositions with scope/owner/rationale/provenance/authority (source: SPEC-0171 OB-1).
- [required] [OB-2] MUST reuse receipts/#52 controls and existing spec workflow, proportionally inventory promotion gaps, require explicit authorization/durable readiness and link a minimal promotion plan to original evidence (source: SPEC-0171 OB-2).
- [required] [OB-3] MUST demonstrate discard/iterate/evidence-retention/approved durable slice and rejection cases model-free (source: SPEC-0171 OB-3).
- [required] [OB-4] MUST NOT add a new skill/engine/lifecycle store, auto-promote/merge/write production, allow destructive cleanup without approval or run paid/model inference (source: SPEC-0171 OB-4).
- [suggested] [OB-5] SHOULD keep protocol concise and reuse existing glossary/evidence terms (source: SPEC-0171 OB-5).
- [required] [OB-6] MUST NOT add skill/code/engine/lifecycle store, modify policies/receipts/gates/skills/history, grant merge/production/cleanup authority or run model/network/paid draw; only declared files change (source: SPEC-0171 OB-6).
- [required] Scope: write `docs/analysis/exploration/disposition.md`, `docs/evals/exploration-disposition.md`, and this spec's Results/status; exact three declared files only; protocol+fixtures/evidence only, no code/skill/runtime changes (source: SPEC-0171 Scope F0–F1).
- [required] Cover four dispositions, proportional inventory of debt/deps/licenses/security/tests/assumptions/operational gaps, reuse #39 receipts/#52 gate lifecycle, explicit authorization/durable readiness/rewrite path, rejected findings/approved-path cleanup, minimal promotion plan, rejection cases (unauthorized promotion/stale artifacts/omitted obligations/critical risks/destructive cleanup), durable gates still apply (source: SPEC-0171 Scope F0–F1).

## Entities

- [required] Exploration disposition (discard/iterate/retain evidence/promote), scope/owner/rationale/provenance/authority, reusable knowledge/fixtures/contracts/code/temporary resources, debt/dependency/license/security/tests/assumptions/operational gaps, #39 ImplementationReceipt, #52 gate lifecycle/risk override, durable readiness, minimal promotion plan, rejected findings, approved-path cleanup, durable gates, readiness to explore vs ship (source: SPEC-0171 Prompt Notes Entities).

## Approach

- [required] Read glossary/service blueprint/evaluation protocol/#52 gate-evolution/#39 receipt docs and SPEC-0169; write disposition protocol; construct model-free fixtures/walkthroughs for decisions/rejections; record exact evidence/limitations; run gates/spec-check (source: SPEC-0171 Prompt Notes Approach).
- [suggested] Keep protocol concise, reuse existing glossary/evidence vocabulary and existing receipt/spec workflow; do not create a duplicate lifecycle store (source: SPEC-0171 Non-Goals).

## Structure

- [write] `docs/analysis/exploration/disposition.md` (source: SPEC-0171 files)
- [write] `docs/evals/exploration-disposition.md` (source: SPEC-0171 files)
- [write] `docs/specs/active/SPEC-0171-exploration-disposition.md` (source: SPEC-0171 files)
- [read] `docs/analysis/gates/gate-evolution.md` (source: SPEC-0171 source docs)
- [read] `docs/evals/evaluation-protocol.md` (source: SPEC-0171 source docs)
- [read] `docs/product/service-blueprint.md` (source: SPEC-0171 source docs)
- [read] `docs/glossary.md` (source: SPEC-0171 source docs)
- [read] `docs/specs/active/SPEC-0169-exploratory-routing.md` (source: SPEC-0171 source docs)

## Operations

- [required] Step 1: Inspect glossary/blueprint/evaluation protocol/#52 gate-evolution/#39 receipt/SPEC-0169 guidance; draft disposition protocol with four choices, required fields, reuse mapping, proportional promotion gap inventory, authority/durable-readiness/rewrite/cleanup/rejected-findings/minimal-plan rules and rejection cases. (source: SPEC-0171 Scope F0)
- [required] Step 2: Build model-free fixture/evidence matrix covering discard with retained findings, iteration, evidence-only retention, explicitly approved durable slice/minimal promotion plan, unauthorized promotion/stale artifacts/omitted obligations/critical risks/destructive cleanup rejections and durable-gate proof; record exact inputs/results/limits in evidence page. (source: SPEC-0171 Scope F1)
- [required] Step 3: Update spec Results/status implemented; run check-evidence, lib tests and spec-check `--base HEAD~1`; confirm exact three declared files changed and no code/skill/engine/lifecycle-store/policy/paid changes. (source: SPEC-0171 AC-1–AC-3)

## Norms

- [suggested] Concise accessible Markdown using existing glossary/evidence vocabulary; design principles Proportionality, Human authority, Honest degradation, Evidence over assertion, Intent continuity, Existing tools first, Portability, Empirical improvement (source: SPEC-0171 Prompt Notes Norms).
- [required] Commit with Conventional Commits; no push (source: AGENTS.md, worker convention).

## Safeguards

- [required] Do not add skill/code/engine/lifecycle store, modify policies/receipts/gates/skills/history, grant merge/production/cleanup authority or run model/network/paid draw; only declared files change (source: SPEC-0171 Safeguards, Non-Goals).
- [required] Do not present cleanup, promotion or production mutation as automatic/authorized without explicit owner/scope/authority; preserve rejected findings/evidence-only retention and unknown/inconclusive limits (source: SPEC-0171 Safeguards).

## Verification

- [required] [AC-1] Inspect disposition.md for all four dispositions with scope/owner/rationale/provenance/authority, reuse #39 receipts/#52 controls/spec workflow, proportional gap inventory, explicit promotion authorization/durable readiness/rewrite path, rejected-finding preservation, approved-path cleanup and minimal promotion plan/no duplicate lifecycle store (source: SPEC-0171 AC-1).
- [required] [AC-2] Inspect exploration-disposition.md for model-free discard/iterate/evidence-retention/approved durable-slice fixtures and rejection cases plus durable-gate proof/limits (source: SPEC-0171 AC-2).
- [required] [AC-3] Run check-evidence, `node --test scripts/lib/*.test.mjs`, spec-check `--base HEAD~1`; confirm exact 3 files changed and no skill/code/engine/runtime/automatic-promotion/production/paid/tag changes (source: SPEC-0171 AC-3).

Done when every acceptance criterion passes, listed gates are green with only declared files changed, and this spec's Results and status are updated.
