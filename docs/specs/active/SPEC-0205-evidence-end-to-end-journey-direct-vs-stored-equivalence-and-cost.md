---
id: SPEC-0205
title: End-to-end evidence journey, direct-versus-stored equivalence and cost evidence
status: implemented
priority: high
milestone: V2.29.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-231
profile: feature
created_at: 2026-12-19
updated_at: 2026-12-19
source_docs:
  - backlog/tasks/task-231 - evidence-end-to-end-journey-direct-vs-stored-equivalence-and-cost-evidence.md
  - 'https://github.com/ricardowendell/peritia/issues/121'
  - docs/specs/active/SPEC-0202-evidence-review-collector-and-store-io-typed-adapters.md
  - docs/specs/active/SPEC-0204-architecture-minimal-d3-d4-d5-d6-d8-diagram-and-architecture-refresh.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - docs/decisions/ADR-0010-project-local-evidence-store.md
  - docs/evals/evidence-lifecycle.md
  - docs/evals/evidence-store.md
  - docs/evals/evidence-context.md
  - docs/evals/cli-commander-pilot.md
  - docs/evals/quality-baselines.md
  - docs/architecture.md
  - scripts/lib/review-collector.mjs
  - scripts/lib/review-gate.mjs
  - scripts/lib/evidence-store-io.mjs
  - scripts/lib/evidence-context.mjs
  - scripts/lib/implementation-receipt.mjs
  - scripts/lib/evidence-adapter.test.mjs
  - scripts/lib/evidence-context.test.mjs
  - scripts/lib/review-integration.test.mjs
  - scripts/lib/evidence-store-io.test.mjs
depends_on:
  - SPEC-0202-evidence-review-collector-and-store-io-typed-adapters
  - SPEC-0204-architecture-minimal-d3-d4-d5-d6-d8-diagram-and-architecture-refresh
blocks: []
files:
  - scripts/lib/evidence-vertical-journey.test.mjs
  - docs/evals/evidence-vertical-slice.md
  - docs/specs/active/SPEC-0205-evidence-end-to-end-journey-direct-vs-stored-equivalence-and-cost.md
tests:
  - node --test scripts/lib/evidence-vertical-journey.test.mjs
  - node --test scripts/lib/evidence-store-io.test.mjs
  - node --test scripts/lib/review-collector.test.mjs
  - node --test scripts/lib/review-gate.test.mjs
  - node --test scripts/lib/evidence-context.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0205-evidence-end-to-end-journey-direct-vs-stored-equivalence-and-cost.md --base HEAD~1
---

# SPEC-0205: End-to-end evidence journey, direct-versus-stored equivalence and cost evidence

> **V2.29.0 bounded slice.** Deliver #121 slice D: prove the migrated typed evidence/assurance vertical slice on a real model-free implementation-to-review and resumed-agent journey in isolated temp projects, including relevant post-green edits, direct-vs-stored packet equivalence, independent gate rerun and measured repeated validation/retrieval cost. Evidence/test only; #102 external outcomes and #119 export stay out of scope.

## Purpose

After the evidence contract, assurance predicates, collector and store IO adapters, the end-to-end journey must be validated on a realistic consumer flow rather than isolated unit cases. #121 requires a real implementation-to-review and resumed-agent journey including post-green edits that invalidate prior evidence, stale/forged/removed/unknown evidence refusals, direct-versus-stored equivalence and independent gate rerun, plus #116-protocol cost measurements. #102 owns external outcomes and #119 owns export; this slice records only observed journey evidence and limits.

## User Outcome

A reproducible model-free journey test in isolated temp project/HOME fixtures executes real implementation/review flows across the migrated vertical slice, demonstrates post-green invalidation, stale/forged/removal refusal, direct-vs-stored equivalence and independently rerun gates, cleans up without repo/global writes, and evidence records exact commands/results/counts/raw timing samples under the #116 protocol with honest external/real-consumer unverified limits.

## Scope

- The implementation MUST add `scripts/lib/evidence-vertical-journey.test.mjs` exercising a real model-free isolated temp-project implementation-to-review and resumed-agent journey over the migrated evidence/assurance CLI/adapters: produce evidence/receipts, collect/review, store/publish, load stored packet, independently rerun gate and confirm direct-versus-stored output/exit/authority equivalence with deterministic normalized snapshots.
- The journey test MUST cover a relevant post-green edit invalidating prior evidence, stale/forged/removed/unknown evidence refusal, missing/corrupt/truncated stored artifacts, unauthorized/unmanaged writes refused, no trust uplift from storage/receipt validity, read-only query/context re-observation, cleanup and no repository/global mutation using isolated temp/HOME fixtures.
- The implementation MUST keep existing evidence/store/collector/review-gate/context tests unmodified and green, use no paid/model/network/runtime draw and no new dependency/package/CI, and avoid implementation shortcuts that bypass the real public entry points exercised by the journey.
- The implementation MUST create `docs/evals/evidence-vertical-slice.md` with exact model-free commands/results/counts, journey steps/outputs/exit codes, direct-vs-stored equivalence evidence, post-green/edit/negative outcomes, raw repeated validation/retrieval overhead samples under the existing #116 protocol (host/platform/Node/npm/tool versions/no threshold), cleanup/read-only evidence and honest observed-versus-unverified limits (no external consumer/#102 outcome/#119 export claim).
- The implementation MUST NOT change production source/scripts/bin/skills/contracts/schemas/package/lock/CI/policy/authority/CLI/output/defaults/storage format, add tests that mutate the real repo/global state or leave temp files, rewrite historical evidence/specs/ADRs/`docs/README.md`, or change files outside the three declared files.
- The implementation SHOULD include a trivial-change/no-change control or negative oracle proving the journey is not vacuous, and record stop/refine criteria or residual gaps for later #119/#102 work without claiming those outcomes.

## Non-Goals

- Out of scope: code/runtime changes beyond the declared files, new policy or authority layers, unapproved dependencies or package scripts/CI/bundler, schema/storage/format/authority/CLI behavior changes, D4/D6/D7/D8/D9/D10/D11 publication unless explicitly declared, historical evidence/spec/ADR/run rewrites, `docs/README.md` edits, global/real-project mutation, paid/model/network runtime draws or tags.
- Deferred items named in the slice scope remain queued for later approved specs and carry no approval in this spec.

## Acceptance Criteria

1. Real isolated implementation-to-review/resumed-agent journey test passes through public migrated slice paths with direct-versus-stored equivalence, post-green edit invalidation, stale/forged/removed/unknown refusal, independent gate rerun, no trust uplift, cleanup and no repo/global writes.
2. Existing tests remain green and the new journey is non-vacuous with meaningful assertions/negative cases.
3. Evidence page records exact model-free commands/results/counts/raw #116-protocol samples/limits and does not claim external/#102 outcomes or #119 export.
4. Only the three declared files change; no production behavior/schema/authority/dependency/package/CI/history/docs README edit or global/paid draw.
5. All declared gates pass and spec-check holds.

## Open Questions

None.

## Results

Implemented model-free in the SPEC-0205 worktree on base commit
`1967e90` (`2026-12-19`; host `Ricardos-MacBook-Pro.local`, macOS `27.2.1`,
Darwin arm64 kernel `27.2.0`, Node `v24.22.3`, npm `11.19.1`, Git `2.56.1`,
pinned `typescript@7.0.2`, `@types/node@24.19.5`,
`dependency-cruiser@18.9.1`, `@swc/core@1.16.31`, runtime
`commander@15.1.0`). Exactly the three declared files changed; no production/
source/script/schema/storage/format/authority/CLI/policy/package/lockfile/CI
change, dependency, historical evidence/spec/ADR/`docs/README.md` rewrite,
global/real-project mutation, paid/model/network draw, push or tag. No
blockers.

- **Journey test:** `scripts/lib/evidence-vertical-journey.test.mjs` (4
  model-free tests) uses isolated temp project/HOME/XDG/TMPDIR/locale fixtures,
  removed and asserted absent after each test, and runs real public entry
  points/adapters: default collection and wrapper parity, implementation
  receipt validation, immutable store publication/idempotent repeat and stored
  packet loading, direct-vs-stored assessment/enforced gate equivalence with
  byte-identical stdout/stderr/exit plus deterministic normalized snapshots,
  fresh observation and independent `node --test` oracle, read-only queries/
  bounded context re-observation, a post-green edit that leaves checks green
  but invalidates prior evidence (`stale` evidence, enforced `deny`
  `stale_subject`, stale implementation receipt), resumed-agent no-current/
  stale/fresh context flow with second immutable run, interrupted/incomplete
  run refusal, stale/forged/removed/unknown evidence refusal, missing/corrupt/
  truncated artifact refusal, unauthorized/unmanaged write refusal, no trust
  uplift from storage/receipt validity, non-vacuous drift controls (oracle
  fails on feature drift; normalizer preserves allow/deny drift; no-binding
  control invents no pass), cleanup and unchanged repository/global fixtures
  (no `.peritia/{evidence,reports,cache}` in the real repo). All four cases
  pass (`tests 4`, `pass 4`, `fail 0`, `duration_ms 12695.699833`).
- **Evidence page:** `docs/evals/evidence-vertical-slice.md` records exact
  model-free commands/results/counts, fixture and public-path design, journey
  steps with outputs/exit codes, direct-vs-stored equivalence matrix, negative
  refusal matrix, cleanup/read-only/no-mutation evidence, exact `#116`-protocol
  raw 5-sample wall-clock timings for collection/publication/assessment/
  enforced/query/context/implementation-receipt scenarios with host/platform/
  Node/npm/Git/tool versions and no threshold, and honest observed-versus-
  unverified limits (no external consumer/`#102` outcome/`#119` export claim;
  macOS-only; no sandbox/hostile same-user/network-filesystem/power-loss/
  cross-platform proof; no performance superiority or task-time budget claim).
- **Gates observed (all exit 0):** `node --test
  scripts/lib/evidence-vertical-journey.test.mjs` (4/4), existing
  `evidence-store-io.test.mjs` (19/19), `review-collector.test.mjs` (22/22),
  `review-gate.test.mjs` (15/15), `evidence-context.test.mjs` (20/20),
  `implementation-receipt.test.mjs` (9/9), `evidence-adapter.test.mjs` (3/3),
  `evidence-adapter-domains.test.mjs` (9/9), `node --test
  scripts/lib/*.test.mjs` (709/709, 0 fail, `duration_ms 75920.849584`),
  `npx tsc --noEmit` (no errors), `npm run --silent boundaries` (162 modules,
  524 dependencies, no violations), `node scripts/check-docs-assurance.mjs`
  (7 documents, 0 errors/0 warnings), `node
  scripts/check-capability-transparency.mjs` (6 documents), `node
  scripts/check-catalog.mjs` (15 checks/4 profiles/7 intentional differences),
  `node scripts/check-evidence.mjs` (6 documents, 0 errors/0 warnings), `node
  scripts/validate-skills.mjs --root skills` (18 SKILL.md all clear), `node
  scripts/eval.mjs check --root skills` (137 cases: 135 runnable, 2 manual, 135
  staged, no findings), `git diff --check` (clean), and this spec's
  `spec-check --base HEAD~1` (exit 0; contract holds; diff is exactly the three
  declared files; 2 pre-existing `depends_on-asymmetric` warnings because
  SPEC-0202 and SPEC-0204 do not list SPEC-0205 in `blocks:`).
  Worktree dependencies were installed locally from the offline cache for the
  gates (`npm ci --ignore-scripts --no-audit --no-fund --offline --silent`,
  exit 0; `node_modules` ignored/not committed).
- **Residual limits:** recorded in the evidence page (real external consumer,
  live agent/human interruption and `#102` outcomes unobserved; `#119` export
  out of scope; macOS arm64 only; no sandbox/same-user race/network-fs/
  cross-platform/power-loss proof; timings are small single-host samples with
  no threshold or performance claim). No blockers.

## Prompt Notes

- **Entities:** A reproducible model-free journey test in isolated temp project/HOME fixtures executes real implementation/review flows across the migrated vertical slice, demonstrates post-green invalidation, stale/forged/removal refusal, direct-vs-stored equivalence and independently rerun gates, cleans up without repo/global writes, and evidence records exact commands/results/counts/raw timing samples under the #116 protocol with honest external/real-consumer unverified limits.
- **Approach:** Read the declared source docs and current implementation, implement only this bounded slice, validate with isolated model-free fixtures and the declared gates, record exact evidence/results/limits, update this spec's Results and `status: implemented`, and commit locally without push or tag.
- **Norms:** Evidence over opinion; preserve compatibility, wire/digest/schema/authority/behavior contracts and existing tests; isolate temp fixtures, clean up, no global/real-project mutation, and distinguish observed from unverified claims.
- **Safeguards:** Never edit files outside the 3 declared files, change unapproved behavior/dependencies/policy/authority/CI, weaken tests, fabricate results/coverage/security claims, rewrite historical provenance, mutate global state or push/tag; stop and report a blocker rather than bypassing a hard constraint.
