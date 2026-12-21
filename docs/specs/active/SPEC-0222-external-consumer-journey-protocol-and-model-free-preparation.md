---
id: SPEC-0222
title: External consumer journey protocol and model-free preparation
status: implemented
priority: high
profile: feature
milestone: V2.31.0
task: TASK-248
capabilities:
  - evidence
  - evals
created_at: 2026-12-21
updated_at: 2026-12-21
source_docs:
  - backlog/tasks/task-248 - journey-validate-external-consumer-with-published-Peritia-preview.md
  - https://github.com/ricardowendell/peritia/issues/102
  - docs/analysis/journeys/ambiguous-feature.md
  - docs/evals/ambiguous-feature-journey.md
  - docs/evals/preview-release-publication.md
  - docs/guides/use-cases/verified-change.md
  - docs/guides/use-cases/README.md
depends_on: []
blocks: []
files:
  - docs/analysis/journeys/external-consumer.md
  - docs/evals/external-consumer-preparation.md
  - docs/guides/use-cases/verified-change.md
  - docs/guides/use-cases/README.md
  - docs/specs/active/SPEC-0222-external-consumer-journey-protocol-and-model-free-preparation.md
tests:
  - node scripts/check-docs-assurance.mjs
  - node --test scripts/lib/docs-assurance.test.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - npm run --silent selftest
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0222-external-consumer-journey-protocol-and-model-free-preparation.md --base HEAD~1
---

# SPEC-0222: External consumer journey protocol and model-free preparation

## Purpose

Issue #102 needs a real external-consumer journey rather than only the
synthetic E1 walkthrough. The published `v1.1.0-preview.1` artifact and the
migrated `sas-to-dbx-accelerator` repository now exist. Before any paid or
live-model run, freeze one bounded real journey: its external subject snapshot,
task, matched arms, independent oracle, rubric, provenance, budget and stop
rules, and run only model-free preparation/validation.

## User Outcome

A maintainer can inspect one frozen protocol and model-free preparation record
for a real external task in `sas-to-dbx-accelerator` using the pinned Peritia
preview artifact. Live baseline-vs-Peritia outcome evidence remains explicitly
unrun and can later be authorized without changing the frozen protocol.

## Scope

- The protocol MUST freeze the installed Peritia preview artifact identity:
  release `v1.1.0-preview.1`, tag commit
  `6c9defb43874261be959be1914c39431f51b3311`, archive SHA-256
  `638068a3ab882c2846460d2b4f47477e97e9497d9ab8ed27a4fc3efc240b9321`,
  installed root `/Users/wendell/.local/share/peritia/1.1.0-preview.1`, binary
  and release-manifest digests, and the verified 14-skill activation state.
- The protocol MUST freeze the external subject snapshot as
  `sas-to-dbx-accelerator` commit
  `3c3e68df794700385c68cf2f031aa033e9da47b9` (tree
  `26d87bb863e69a188016a3a6bc7b1a9711e88a01`), selected tracked-file digests,
  and the exclusion of the current dirty working-tree WIP (modified
  `src/sas_accelerator/generate/emit.py`, `rules/catalog.py`, `rules/extract.py`,
  `rules/model.py` and untracked `SPEC-0065`/task-58 files). Live arms MUST use
  a fresh isolated clone or archive of the pinned commit and MUST NOT copy the
  dirty working tree into the subject.
- The protocol MUST freeze the real external task as external SPEC-0065 /
  TASK-58 "Prove one feed end to end" from the pinned pre-solution snapshot,
  including the identical task text, existing golden/input fixture digests, and
  independent acceptance oracle covering the headerless feed read/write shapes,
  byte-identical golden output, `just prove-feed` PASS evidence, benchmark
  18/74 complete with 5/20 dataset writers and accounted share unchanged, no
  feed regression/refusal behavior, and harness/benchmark docs updates.
- The protocol MUST freeze arms **B baseline** (no Peritia skills, contracts or
  helpers) and **H hybrid Peritia** (the composed installed skills and
  deterministic contract/receipt/review checks) with optional attribution arms
  predeclared only if a later human authorization adds them; both arms MUST
  share the identical task text, starting snapshot, mandatory safeguards,
  independent oracle, budget and provenance rules.
- The protocol MUST freeze the independent rubric and metrics reusing
  `docs/analysis/journeys/ambiguous-feature.md`: correctness/defects, intent and
  obligation conservation, rework, verification latency, unnecessary
  blocking/false blocks, time, tokens, human interventions/effort, rejected
  attempts, costs and unknown handling; no aggregate score or superiority claim
  from a small/one-draw sample.
- The protocol MUST freeze provenance, unknown and budget policy: no paid,
  live-model or network run is authorized in this slice; any live
  baseline-vs-Peritia screen MUST wait for a separate explicit human
  authorization naming arms, model/provider/host, draw count, budget ceiling
  and stop conditions. Unmeasured values stay `unknown` and are never zero.
- The preparation evidence MUST record exact observed model-free commands and
  results for the pinned artifact, activation plan/doctor, external snapshot
  identity/file digests, absence of the solution files in the snapshot,
  read-only Peritia CLI checks against the external repo, dirty-WIP exclusion,
  and cleanup/no external-repo mutation. It MUST state the E0/E1 preparation
  claim boundary and that live E3/E4 behavior/outcome values were not run.
- The slice MUST NOT claim to satisfy the 2026-12-21 Radar V35 refinement on
  #102; its discovery/UX scenario, targeted reference-excerpt comparison and
  PDLC #96/#108 coordination remain a separate follow-up that must recheck the
  active horizon and receive its own bounded spec before implementation.
- The implementation MUST NOT modify the `sas-to-dbx-accelerator` working tree,
  create a live eval run, run paid/model calls, add a runner/schema/skill or
  runtime dependency, change `docs/pipeline.md`/active horizon policy, rewrite
  historical evidence, or push/tag/publish/release anything.
- The use-case guides MUST link the frozen protocol and preparation evidence
  and state that live arms remain budget-gated.

## Acceptance Criteria

1. The frozen protocol identifies the pinned external consumer snapshot,
   artifact, task, B/H arms, independent oracle, rubric, provenance, budget and
   stop/promotion rules, with dirty WIP explicitly excluded.
2. The preparation evidence records observed model-free commands, hashes,
   read-only checks and limits, separates preparation from unrun live outcome
   measurement, and confirms no external-repo mutation or paid/model draw.
3. Guide links and declared docs/evidence/spec gates pass with only declared
   files changed; no policy/horizon, external-repo, runtime code or release
   change occurs.

## Open Questions

None

## Prompt Notes

- **Entities:** pinned Peritia artifact, external snapshot, real external task,
  B/H arms, independent oracle, rubric/metrics, provenance/budget/unknown, E0/E1
  preparation vs budget-gated E3/E4 live screen.
- **Approach:** Reuse the frozen ambiguous-feature protocol shape; freeze the
  real external subject/task and run only model-free commands; record exact
  observed results without simulating live arms.
- **Safeguards:** Preserve the historical synthetic evidence; never modify the
  external repo or copy its dirty WIP into the snapshot; never claim live
  behavioral or outcome results; no new runner/schema/dependency/policy/release
  action.
- **Operations order:** Read the existing journey protocol/evidence and pinned
  artifact/subject facts; write the external protocol and preparation evidence;
  link the use-case guides; run declared docs/spec/evidence gates; update this
  spec Results/status and commit locally.

## Results

Frozen the real external-consumer protocol in
`docs/analysis/journeys/external-consumer.md` and recorded model-free
preparation evidence in `docs/evals/external-consumer-preparation.md`, linking
both from `docs/guides/use-cases/verified-change.md` and
`docs/guides/use-cases/README.md`. Observed model-free gates in the isolated
worktree: docs assurance 7/2/7/0; docs-assurance tests 15/15; capability
transparency 6 documents; catalog 20/4/8; check-evidence 6/0/0; validate-skills
18 clear; selftest 1,457 pass (575+770+90+7+4+11); `git diff --check` clean.
No paid/live-model run, external-repo modification, runtime/policy/release
change or Radar V35 claim was made.
