---
spec: SPEC-0226
spec_sha: 3bb877d6653729062fc90f5cb796361a96944ace65befc0d94690e3e2439b05c
contract_sha: d6e47ae8e04591018b6b1ebb6ce9cfd4ff8edd6ae60f044a11c7ee3188c52174
---

# Implementation Prompt: SPEC-0226 Refreshed contract/schema inventory, tiered matrix, semantic delta and APSD #32 handoff

## Source Spec

- docs/specs/active/SPEC-0226-refreshed-contract-schema-inventory-semantic-delta-and-apsd-handoff.md
- backlog/tasks/task-252 - architecture-refresh-contract-schema-inventory-semantic-delta-and-APSD-32-handoff.md
- https://github.com/ricardowendell/peritia/issues/106
- https://github.com/ricardowendell/peritia/issues/121
- https://github.com/ricardowendell/apsd/issues/32
- docs/milestones/V2.33.0.md

## Requirements

- [required] [OB-1] The implementation MUST pin the observed Peritia revision and tool versions. (source: SPEC-0226 OB-1).
- [required] [OB-2] MUST record exact read-only commands, results, counts and limits in `docs/evals/contract-semantic-refresh.md`.. (source: SPEC-0226 OB-2).
- [required] [OB-3] The implementation MUST inventory the published evidence/contract families in `docs/analysis/architecture/contract-semantic-refresh.md`.. (source: SPEC-0226 OB-3).
- [required] [OB-4] Each family MUST record exact source/test paths, versioning, owner, schema/TypeScript status, fixtures/golden vectors, consumers, effect/trust boundary, compatibility constraints and concrete gaps.. (source: SPEC-0226 OB-4).
- [required] [OB-5] The implementation MUST distinguish current-state facts from proposals. (source: SPEC-0226 OB-5).
- [required] [OB-6] MUST preserve the V2.22 inventory as a historical baseline rather than rewriting its recorded facts.. (source: SPEC-0226 OB-6).
- [required] [OB-7] The implementation MUST produce a tiered schema/strict-type target matrix: Tier 1 active wire families proposed for versioned JSON Schema 2020-12 + strict TypeScript + parity/golden tests; Tier 2 families proposed for documented strict TypeScript/runtime contracts plus parity where formal JSON Schema is not justified; Tier 3 explicit retained/deferred exceptions (Markdown-authoritative, frozen evaluation lab, skill-local bootstrap, external pdlc runs/metrics and historical/generated artifacts) with rationale and conditions for revisiting.. (source: SPEC-0226 OB-7).
- [required] [OB-8] Every listed family MUST be assigned to one tier. (source: SPEC-0226 OB-8).
- [required] [OB-9] and the matrix MUST remain a proposal pending human approval. (source: SPEC-0226 OB-9).
- [required] [OB-10] MUST NOT adopt tooling or migrate any artifact.. (source: SPEC-0226 OB-10).
- [required] [OB-11] The implementation MUST record a source/revision-linked semantic delta register that maps Peritia native terms to the candidate shared roles from Peritia PR #133 and APSD PR #55 / PDLC #96/#107 planning, classifying each as equivalent, specialization, decomposition, stronger native, partial, incompatible, local-only, missing or unknown.. (source: SPEC-0226 OB-11).
- [required] [OB-12] It MUST mark mappings as hypotheses requiring validation unless source-confirmed. (source: SPEC-0226 OB-12).
- [required] [OB-13] MUST map the #121 role distinctions (obligation definition, applicability decision, observed fact/observation, check execution, receipt eligibility and consumer authorization) onto existing canonical terms or name unresolved mappings explicitly. (source: SPEC-0226 OB-13).
- [required] [OB-14] and MUST NOT mechanically rename or promote candidate vocabulary.. (source: SPEC-0226 OB-14).
- [required] [OB-15] It MUST explicitly record the distinction between accepted `Evidence eligibility` and candidate `receipt eligibility`. (source: SPEC-0226 OB-15).
- [required] [OB-16] and MUST record candidate `fact` wording as rejected or unresolved under the accepted `Observation` term.. (source: SPEC-0226 OB-16).
- [required] [OB-17] The implementation MUST preserve accepted glossary terms as authoritative. (source: SPEC-0226 OB-17).
- [required] [OB-18] MUST record glossary candidates separately as unconfirmed working material or rejected terms. (source: SPEC-0226 OB-18).
- [required] [OB-19] it MUST NOT edit `docs/glossary.md` or invent accepted terms.. (source: SPEC-0226 OB-19).
- [required] [OB-20] The implementation MUST provide a Peritia-only APSD #32 handoff section that records the pinned Peritia revision, source/test paths, existing fixture inventory covering passing, failing, stale, unknown and contradictory states (naming uncovered gaps), public model-free regeneration references, native result/trust differences, lossy/unsupported mapping risks and sanitization/ redaction constraints.. (source: SPEC-0226 OB-20).
- [required] [OB-21] It MUST NOT create the cross-project fixture manifest, copy PDLC fixtures, add APSD interchange fields to Peritia payloads, edit the APSD repository or claim conformance.. (source: SPEC-0226 OB-21).
- [required] [OB-22] The implementation MUST NOT change production code, schemas, contracts, fixtures, dependencies, package scripts, CI, policy, authority, frozen artifacts or historical records. (source: SPEC-0226 OB-22).
- [required] [OB-23] and MUST NOT implement schema/strict-type slices, ADR adoption, the #121 semantic/closure module, StyleSeed work, check-harness work or paid/model/network draws.. (source: SPEC-0226 OB-23).
- [required] [OB-24] The implementation MUST update this spec's Results and status to implemented only after the declared gates pass in the worktree.. (source: SPEC-0226 OB-24).
- [suggested] Read-only docs/evidence deliverable: refreshed native inventory at a pinned revision, tiered schema/strict-type proposal with explicit deferrals, semantic delta/glossary candidates preserving accepted terms, and Peritia-only APSD #32 handoff; no implementation of any target item. (source: SPEC-0226 Prompt Notes Requirements).

## Entities

- [suggested] EvidenceReceipt; evidence bundle; ReviewPacket/Findings/Verdict/GateDecision; ImplementationContract/Receipt; ExperimentContract; CapabilityProfile/resolver/discovery/first-run; activation backup/receipt/journal; SpecContract/readiness; DecisionRecord/glossary/ADR; DecisionFrontier; DomainProjection; DecisionContract/CorrectionProposal/replay; controlled-language/prose; bootstrap artifacts; eval and pdlc runs/metrics; validation layers; tiered schema/strict-type tiers; semantic delta classifications; accepted glossary terms, candidates and rejected renames; Peritia-only APSD #32 handoff. (source: SPEC-0226 Prompt Notes Entities).

## Approach

- [suggested] Read the V2.22 inventory and current architecture/contracts/validators/tests/evidence at a pinned revision; derive the family inventory, tier assignment, semantic register and Peritia-only APSD #32 handoff; record reproducible commands and honest limits; write only the three declared files. (source: SPEC-0226 Prompt Notes Approach).

## Structure

- [write] `docs/specs/active/SPEC-0226-refreshed-contract-schema-inventory-semantic-delta-and-apsd-handoff.md` — allowed implementation path.
- [write] `docs/analysis/architecture/contract-semantic-refresh.md` — allowed implementation path.
- [write] `docs/evals/contract-semantic-refresh.md` — allowed implementation path.

## Operations

- [suggested] Step 1: Record the pinned Peritia revision/tool versions and run read-only commands to enumerate the V2.22 A1–A13 plus V2.22–V2.32 family universe, adjacent/out-of-scope families, source/test paths, validators and fixtures. (source: SPEC-0226 Prompt Notes Operations).
- [suggested] Step 2: Write current-state family facts, exact commands/counts, gaps and historical-baseline preservation in the analysis and evidence pages. (source: SPEC-0226 Prompt Notes Operations).
- [suggested] Step 3: Write the tiered schema/strict-type proposal matrix, semantic delta classifications, glossary candidates and Peritia-only APSD #32 handoff without editing glossary/history or APSD. (source: SPEC-0226 Prompt Notes Operations).
- [suggested] Step 4: Run docs-assurance, check-evidence, spec-contract, full selftest and spec-check --base HEAD~1; update Results/status only after all pass; commit locally without push. (source: SPEC-0226 Prompt Notes Operations).

## Norms

- [suggested] Model-free, read-only, deterministic, source-cited; existing accepted glossary terms remain authoritative; distinguish facts, proposals, hypotheses and unverified limits; no new runtime/schema/authority/policy claim; conventional local commit, no push. (source: SPEC-0226 Prompt Notes Norms).

## Safeguards

- [suggested] Do not edit files outside the declared set; do not modify historical V2.22 evidence or frozen fixtures; do not adopt tooling, build schemas/types, implement semantic closure or touch APSD; do not claim conformance, trust uplift, approval or authority; stop and report a blocker instead of bypassing constraints. (source: SPEC-0226 Prompt Notes Safeguards).

## Verification

- [required] AC-1: `docs/analysis/architecture/contract-semantic-refresh.md` records the pinned Peritia revision and tool versions; inventories every listed published family with exact source/test paths, versioning, owner, schema/TypeScript status, fixtures/golden vectors, consumers, effect/trust boundary, compatibility constraints and gaps; and labels current facts versus proposals without altering the historical V2.22 baseline. (source: SPEC-0226 AC-1).
- [required] AC-2: The analysis contains a tiered schema/strict-type target matrix assigning every listed family to Tier 1, Tier 2 or Tier 3, with proposed target artifacts/tests, deferral rationale and revisiting conditions, explicitly marked as a proposal requiring human approval and changing no artifact. (source: SPEC-0226 AC-2).
- [required] AC-3: The analysis contains a source/revision-linked semantic delta register with the nine mapping classifications and confirmed-versus-hypothesis labels; maps the #121 role distinctions onto existing canonical terms or records them as unresolved, including the explicit `Evidence eligibility` versus candidate `receipt eligibility` distinction and candidate `fact` wording rejected/unresolved under `Observation`; preserves existing accepted glossary terms; and lists glossary candidates separately as unconfirmed or rejected without editing `docs/glossary.md`. (source: SPEC-0226 AC-3).
- [required] AC-4: The analysis contains a Peritia-only APSD #32 handoff with pinned revision, source/test paths, existing fixtures by pass/fail/stale/unknown/ contradictory state (including uncovered gaps), model-free regeneration references, native result/trust differences, lossy/unsupported risks and sanitization/redaction constraints; it creates no cross-project manifest, no interchange schema/fields, no APSD repository change and no conformance claim. (source: SPEC-0226 AC-4).
- [required] AC-5: `docs/evals/contract-semantic-refresh.md` records the exact read-only commands, observed results/counts, host/tool versions and honest limits; only the three declared files change; `check-docs-assurance`, `check-evidence`, `spec-contract`, full `selftest` and this spec's `spec-check --base HEAD~1` pass; and this spec carries updated Results and `status: implemented`. (source: SPEC-0226 AC-5).
- [required] AC-6: No production code, schema, contract, fixture, dependency, package/CI/ policy, authority, frozen artifact or APSD repository file changed. (source: SPEC-0226 AC-6).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
