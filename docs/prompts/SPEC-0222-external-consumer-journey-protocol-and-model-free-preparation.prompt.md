---
spec: SPEC-0222
spec_sha: b0cc9fb17590025f5ca840f40e1988a7a492ae5902be6b867fea481468eb76e3
contract_sha: 1dc48861bd16ed8192dcd5d17f1f82a1186bf5b2b73878a33315c56c63346c96
---

# Implementation Prompt: SPEC-0222 External consumer journey protocol and model-free preparation

## Source Spec

- docs/specs/active/SPEC-0222-external-consumer-journey-protocol-and-model-free-preparation.md
- backlog/tasks/task-248 - journey-validate-external-consumer-with-published-Peritia-preview.md
- https://github.com/ricardowendell/peritia/issues/102
- docs/analysis/journeys/ambiguous-feature.md
- docs/evals/ambiguous-feature-journey.md
- docs/evals/preview-release-publication.md

## Requirements

- [required] [OB-1] The protocol MUST freeze the installed Peritia preview artifact identity: release `v1.1.0-preview.1`, tag commit `6c9defb43874261be959be1914c39431f51b3311`, archive SHA-256 `638068a3ab882c2846460d2b4f47477e97e9497d9ab8ed27a4fc3efc240b9321`, installed root `/Users/wendell/.local/share/peritia/1.1.0-preview.1`, binary and release-manifest digests, and the verified 14-skill activation state. (source: SPEC-0222 OB-1).
- [required] [OB-2] The protocol MUST freeze the external subject snapshot as `sas-to-dbx-accelerator` commit `3c3e68df794700385c68cf2f031aa033e9da47b9` (tree `26d87bb863e69a188016a3a6bc7b1a9711e88a01`), selected tracked-file digests, and the exclusion of the current dirty working-tree WIP (modified `src/sas_accelerator/generate/emit.py`, `rules/catalog.py`, `rules/extract.py`, `rules/model.py` and untracked `SPEC-0065`/task-58 files). (source: SPEC-0222 OB-2).
- [required] [OB-3] Live arms MUST use a fresh isolated clone or archive of the pinned commit. (source: SPEC-0222 OB-3).
- [required] [OB-4] The implementation MUST NOT copy the dirty working tree into the subject. (source: SPEC-0222 OB-4).
- [required] [OB-5] The protocol MUST freeze the real external task as external SPEC-0065 / TASK-58 "Prove one feed end to end" from the pinned pre-solution snapshot, including the identical task text, existing golden/input fixture digests, and independent acceptance oracle covering the headerless feed read/write shapes, byte-identical golden output, `just prove-feed` PASS evidence, benchmark 18/74 complete with 5/20 dataset writers and accounted share unchanged, no feed regression/refusal behavior, and harness/benchmark docs updates. (source: SPEC-0222 OB-5).
- [required] [OB-6] The protocol MUST freeze arms **B baseline** (no Peritia skills, contracts or helpers) and **H hybrid Peritia** (the composed installed skills and deterministic contract/receipt/review checks) with optional attribution arms predeclared only if a later human authorization adds them. (source: SPEC-0222 OB-6).
- [required] [OB-7] Both arms MUST share the identical task text, starting snapshot, mandatory safeguards, independent oracle, budget and provenance rules. (source: SPEC-0222 OB-7).
- [required] [OB-8] The protocol MUST freeze the independent rubric and metrics reusing `docs/analysis/journeys/ambiguous-feature.md`: correctness/defects, intent and obligation conservation, rework, verification latency, unnecessary blocking/false blocks, time, tokens, human interventions/effort, rejected attempts, costs and unknown handling; no aggregate score or superiority claim from a small/one-draw sample. (source: SPEC-0222 OB-8).
- [required] [OB-9] The protocol MUST freeze provenance, unknown and budget policy: no paid, live-model or network run is authorized in this slice. (source: SPEC-0222 OB-9).
- [required] [OB-10] Any live baseline-vs-Peritia screen MUST wait for a separate explicit human authorization naming arms, model/provider/host, draw count, budget ceiling and stop conditions; unmeasured values stay `unknown` and are never zero. (source: SPEC-0222 OB-10).
- [required] [OB-11] The preparation evidence MUST record exact observed model-free commands and results for the pinned artifact, activation plan/doctor, external snapshot identity/file digests, absence of the solution files in the snapshot, read-only Peritia CLI checks against the external repo, dirty-WIP exclusion, and cleanup/no external-repo mutation. (source: SPEC-0222 OB-11).
- [required] [OB-12] The evidence MUST state the E0/E1 preparation claim boundary and that live E3/E4 behavior/outcome values were not run. (source: SPEC-0222 OB-12).
- [required] [OB-13] The slice MUST NOT claim to satisfy the 2026-12-21 Radar V35 refinement on #102; its discovery/UX scenario, targeted reference-excerpt comparison and PDLC #96/#108 coordination remain a separate follow-up that rechecks the active horizon and receives its own bounded spec before implementation. (source: SPEC-0222 OB-13).
- [required] [OB-14] The implementation MUST NOT modify the `sas-to-dbx-accelerator` working tree, create a live eval run, run paid/model calls, add a runner/schema/skill or runtime dependency, change `docs/pipeline.md`/active horizon policy, rewrite historical evidence, or push/tag/publish/release anything. (source: SPEC-0222 OB-14).
- [required] [OB-15] The use-case guides MUST link the frozen protocol and preparation evidence and state that live arms remain budget-gated. (source: SPEC-0222 OB-15).

## Entities

- [suggested] Pinned Peritia artifact, external snapshot, real external task, B/H arms, independent oracle, rubric/metrics, provenance/budget/unknown, and E0/E1 preparation versus budget-gated E3/E4 live screen. (source: SPEC-0222 Prompt Notes Entities).

## Approach

- [required] Reuse the frozen ambiguous-feature protocol shape; freeze the real external subject/task and run only model-free commands; record exact observed results without simulating live arms. Preserve historical synthetic evidence and do not modify the external repo or copy its dirty WIP into the snapshot. (source: SPEC-0222 Prompt Notes Approach).

## Structure

- [write] `docs/analysis/journeys/external-consumer.md` — frozen real external journey protocol.
- [write] `docs/evals/external-consumer-preparation.md` — model-free preparation and validation evidence.
- [write] `docs/guides/use-cases/verified-change.md` — link the external protocol/evidence and budget-gated status.
- [write] `docs/guides/use-cases/README.md` — link the external protocol/evidence and budget-gated status.
- [write] `docs/specs/active/SPEC-0222-external-consumer-journey-protocol-and-model-free-preparation.md` — Results and status only after verification.

## Operations

- [required] Step 1: Read the existing journey protocol/evidence and pinned artifact/subject facts; write the external protocol and preparation evidence from observed commands only. (source: SPEC-0222 Prompt Notes Operations order).
- [required] Step 2: The slice MUST NOT claim Radar V35 coverage; link the use-case guides and preserve the follow-up as separate and budget-gated. (source: SPEC-0222 OB-13).
- [required] Step 3: Run declared docs/spec/evidence gates, update SPEC-0222 Results/status, and commit locally; the implementation MUST NOT push or modify the external repo. (source: SPEC-0222 OB-14).

## Norms

- [suggested] Match existing journey/evidence/guide prose style, preserve historical evidence and use exact observed outputs/hashes with honest unknown limits. (source: SPEC-0222 Prompt Notes Safeguards).

## Safeguards

- [required] The implementation MUST NOT modify the `sas-to-dbx-accelerator` working tree, create a live eval run, run paid/model calls, add a runner/schema/skill or runtime dependency, change policy/horizon, rewrite historical evidence, or push/tag/publish/release. (source: SPEC-0222 OB-14).
- [required] The slice MUST NOT claim Radar V35 coverage, live behavioral/outcome results, or external outcome superiority. (source: SPEC-0222 OB-13).

## Verification

- [required] AC-1: The frozen protocol identifies the pinned external consumer snapshot, artifact, task, B/H arms, independent oracle, rubric, provenance, budget and stop/promotion rules, with dirty WIP explicitly excluded. (source: SPEC-0222 AC-1).
- [required] AC-2: The preparation evidence records observed model-free commands, hashes, read-only checks and limits, separates preparation from unrun live outcome measurement, and confirms no external-repo mutation or paid/model draw. (source: SPEC-0222 AC-2).
- [required] AC-3: Guide links and declared docs/evidence/spec gates pass with only declared files changed; no policy/horizon, external-repo, runtime code or release change occurs. (source: SPEC-0222 AC-3).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
