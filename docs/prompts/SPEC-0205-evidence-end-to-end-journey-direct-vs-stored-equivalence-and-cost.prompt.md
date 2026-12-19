---
spec: SPEC-0205
spec_sha: 58e5854f77766c50e1ff6bcbb03ddcf415703a9acf328d2cf75e192dee8aaef6
contract_sha: 123a03636e74bcb334a8aff2c69007c8b4545be38e2db77d421b2f863c867930
---

# Implementation Prompt: SPEC-0205 End-to-end evidence journey, direct-versus-stored equivalence and cost evidence

## Source Spec

- docs/specs/active/SPEC-0205-evidence-end-to-end-journey-direct-vs-stored-equivalence-and-cost.md

## Requirements

- [required] [OB-1] The implementation MUST add `scripts/lib/evidence-vertical-journey.test.mjs` exercising a real model-free isolated temp-project implementation-to-review and resumed-agent journey over the migrated evidence/assurance CLI/adapters: produce evidence/receipts, collect/review, store/publish, load stored packet, independently rerun gate and confirm direct-versus-stored output/exit/authority equivalence with deterministic normalized snapshots. (source: SPEC-0205 OB-1).
- [required] [OB-2] The journey test MUST cover a relevant post-green edit invalidating prior evidence, stale/forged/removed/unknown evidence refusal, missing/corrupt/truncated stored artifacts, unauthorized/unmanaged writes refused, no trust uplift from storage/receipt validity, read-only query/context re-observation, cleanup and no repository/global mutation using isolated temp/HOME fixtures. (source: SPEC-0205 OB-2).
- [required] [OB-3] The implementation MUST keep existing evidence/store/collector/review-gate/context tests unmodified and green, use no paid/model/network/runtime draw and no new dependency/package/CI, and avoid implementation shortcuts that bypass the real public entry points exercised by the journey. (source: SPEC-0205 OB-3).
- [required] [OB-4] The implementation MUST create `docs/evals/evidence-vertical-slice.md` with exact model-free commands/results/counts, journey steps/outputs/exit codes, direct-vs-stored equivalence evidence, post-green/edit/negative outcomes, raw repeated validation/retrieval overhead samples under the existing #116 protocol (host/platform/Node/npm/tool versions/no threshold), cleanup/read-only evidence and honest observed-versus-unverified limits (no external consumer/#102 outcome/#119 export claim). (source: SPEC-0205 OB-4).
- [required] [OB-5] The implementation MUST NOT change production source/scripts/bin/skills/contracts/schemas/package/lock/CI/policy/authority/CLI/output/defaults/storage format, add tests that mutate the real repo/global state or leave temp files, rewrite historical evidence/specs/ADRs/`docs/README.md`, or change files outside the three declared files. (source: SPEC-0205 OB-5).
- [suggested] [OB-6] The implementation SHOULD include a trivial-change/no-change control or negative oracle proving the journey is not vacuous, and record stop/refine criteria or residual gaps for later #119/#102 work without claiming those outcomes. (source: SPEC-0205 OB-6).

## Entities

- [required] A reproducible model-free journey test in isolated temp project/HOME fixtures executes real implementation/review flows across the migrated vertical slice, demonstrates post-green invalidation, stale/forged/removal refusal, direct-vs-stored equivalence and independently rerun gates, cleans up without repo/global writes, and evidence records exact commands/results/counts/raw timing samples under the #116 protocol with honest external/real-consumer unverified limits. (source: SPEC-0205 Prompt Notes Entities).
- [required] Files and evidence scope: `scripts/lib/evidence-vertical-journey.test.mjs`, `docs/evals/evidence-vertical-slice.md`, `docs/specs/active/SPEC-0205-evidence-end-to-end-journey-direct-vs-stored-equivalence-and-cost.md` (source: SPEC-0205 Prompt Notes Entities).

## Approach

- [required] After the evidence contract, assurance predicates, collector and store IO adapters, the end-to-end journey must be validated on a realistic consumer flow rather than isolated unit cases. #121 requires a real implementation-to-review and resumed-agent journey including post-green edits that invalidate prior evidence, stale/forged/removed/unknown evidence refusals, direct-versus-stored equivalence and independent gate rerun, plus #116-protocol cost measurements. #102 owns external outcomes and #119 owns export; this slice records only observed journey evidence and limits. (source: SPEC-0205 Prompt Notes Approach).
- [required] Read declared sources and current implementation, implement only this bounded slice, preserve compatibility/authority/format contracts, use isolated model-free fixtures and cleanup, record exact evidence/results/limits, run all declared gates/spec-check, commit locally without push or tag (source: SPEC-0205 Prompt Notes Approach).

## Structure

- [write] `scripts/lib/evidence-vertical-journey.test.mjs` (source: SPEC-0205 files)
- [write] `docs/evals/evidence-vertical-slice.md` (source: SPEC-0205 files)
- [write] `docs/specs/active/SPEC-0205-evidence-end-to-end-journey-direct-vs-stored-equivalence-and-cost.md` (source: SPEC-0205 files)
- [read] `backlog/tasks/task-231 - evidence-end-to-end-journey-direct-vs-stored-equivalence-and-cost-evidence.md` (source: SPEC-0205 source docs)
- [read] `docs/specs/active/SPEC-0202-evidence-review-collector-and-store-io-typed-adapters.md` (source: SPEC-0205 source docs)
- [read] `docs/specs/active/SPEC-0204-architecture-minimal-d3-d4-d5-d6-d8-diagram-and-architecture-refresh.md` (source: SPEC-0205 source docs)
- [read] `docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md` (source: SPEC-0205 source docs)
- [read] `docs/decisions/ADR-0010-project-local-evidence-store.md` (source: SPEC-0205 source docs)
- [read] `docs/evals/evidence-lifecycle.md` (source: SPEC-0205 source docs)
- [read] `docs/evals/evidence-store.md` (source: SPEC-0205 source docs)
- [read] `docs/evals/evidence-context.md` (source: SPEC-0205 source docs)
- [read] `docs/evals/cli-commander-pilot.md` (source: SPEC-0205 source docs)
- [read] `docs/evals/quality-baselines.md` (source: SPEC-0205 source docs)
- [read] `docs/architecture.md` (source: SPEC-0205 source docs)
- [read] `scripts/lib/review-collector.mjs` (source: SPEC-0205 source docs)
- [read] `scripts/lib/review-gate.mjs` (source: SPEC-0205 source docs)
- [read] `scripts/lib/evidence-store-io.mjs` (source: SPEC-0205 source docs)
- [read] `scripts/lib/evidence-context.mjs` (source: SPEC-0205 source docs)
- [read] `scripts/lib/implementation-receipt.mjs` (source: SPEC-0205 source docs)
- [read] `scripts/lib/evidence-adapter.test.mjs` (source: SPEC-0205 source docs)
- [read] `scripts/lib/evidence-context.test.mjs` (source: SPEC-0205 source docs)
- [read] `scripts/lib/review-integration.test.mjs` (source: SPEC-0205 source docs)
- [read] `scripts/lib/evidence-store-io.test.mjs` (source: SPEC-0205 source docs)

## Operations

- [required] Step 1: read the declared specs/ADRs/source and inspect actual current behavior, boundaries and tests before editing (source: SPEC-0205 Scope).
- [required] Step 2: implement the bounded slice in the declared files with isolated temp fixtures/cleanup and no unrelated edits (source: SPEC-0205 Scope).
- [required] Step 3: verify every acceptance criterion and edge/negative case, write the evidence page with exact commands/results/limits and update this spec's Results/status implemented (source: SPEC-0205 Scope).
- [required] Step 4: run all declared tests/gates, confirm exactly the declared files changed and worktree clean, and commit locally with a Conventional Commit without push/tag (source: SPEC-0205 Scope).

## Norms

- [required] Evidence over opinion; preserve compatibility/authority/format/behavior and existing tests; isolate/clean temp fixtures; state observed versus unverified limits; no overclaim (source: SPEC-0205 Prompt Notes Norms).

## Safeguards

- [required] Never edit files outside the 3 declared files; never add unapproved dependencies/scripts/CI/policy/authority/schema behavior; never weaken tests or fabricate results; never rewrite historical evidence; never mutate global/real project state; no push/tag; stop/report on hard-constraint failure (source: SPEC-0205 Prompt Notes Safeguards).

## Verification

- [required] Verify AC-1: Real isolated implementation-to-review/resumed-agent journey test passes through public migrated slice paths with direct-versus-stored equivalence, post-green edit invalidation, stale/forged/removed/unknown refusal, independent gate rerun, no trust uplift, cleanup and no repo/global writes. (source: SPEC-0205 AC-1).
- [required] Verify AC-2: Existing tests remain green and the new journey is non-vacuous with meaningful assertions/negative cases. (source: SPEC-0205 AC-2).
- [required] Verify AC-3: Evidence page records exact model-free commands/results/counts/raw #116-protocol samples/limits and does not claim external/#102 outcomes or #119 export. (source: SPEC-0205 AC-3).
- [required] Verify AC-4: Only the three declared files change; no production behavior/schema/authority/dependency/package/CI/history/docs README edit or global/paid draw. (source: SPEC-0205 AC-4).
- [required] Verify AC-5: All declared gates pass and spec-check holds. (source: SPEC-0205 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
