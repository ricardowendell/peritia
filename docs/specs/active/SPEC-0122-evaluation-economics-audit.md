---
id: SPEC-0122
title: The stored evaluation economics are audited model-free
status: implemented
priority: P0
task: TASK-147
milestone: V2.0.0
capabilities:
  - evals
created_at: 2026-12-15
updated_at: 2026-12-15
source_docs:
  - backlog/tasks/task-147 - evals-audit-the-existing-evaluation-economics-model-free.md
  - https://github.com/ricardowendell/peritia/issues/65
  - docs/strategy/v2/reconciliation.md
  - docs/milestones/V2.0.0.md
  - docs/glossary.md
  - docs/decisions/ADR-0002-shared-evidence-kernel.md
related_decisions: []
depends_on: []
blocks: []
files:
  - docs/evals/evaluation-economics.md
  - scripts/audit-eval-economics.mjs
  - scripts/lib/eval-economics.mjs
  - scripts/lib/eval-economics.test.mjs
  - docs/specs/active/SPEC-0122-evaluation-economics-audit.md
tests:
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0122-evaluation-economics-audit.md
  - node --test scripts/lib/eval-economics.test.mjs
  - node scripts/audit-eval-economics.mjs --json
  - node scripts/eval.mjs check --root skills
---

# SPEC-0122: The stored evaluation economics are audited model-free

> **First #65 P0 slice.** Groomed 2026-12-15 for horizon `V2.0.0` (issue #65,
> portfolio M0). Read-only audit of existing evaluation mechanisms and stored
> runs: no runner rewrite, no new evaluation framework, no paid draw.

## Purpose

The evaluation pyramid and the #37/#65 refinement require knowing where
evaluation effort actually goes before changing anything. The repository
already has a rich runner and a large historical store, but no consolidated
model-free view of its staging, inference, tool, grading, queue/wall time,
token, retry, abort, contamination, reuse and low-discriminating-case costs.
Building new infrastructure before reading that evidence would risk optimizing
assumptions instead of observed bottlenecks.

## User Outcome

A maintainer or later spec can read one deterministic audit report and its
read-only aggregation script, with exact commands, denominators, limitations
and explicit unknowns, and see a prioritized list of optimization opportunities
grounded in observed cost — without rerunning a model, mutating stored runs or
rebuilding existing mechanisms.

## Scope

- **A0 — inventory existing mechanisms.** Inspect `scripts/eval.mjs` and
  `scripts/lib/evals/{schedule,cache,rejudge,report,result,execute,fixture,
  isolation,leak,runcheck,runs}.mjs` read-only. Map smoke/behavior/full levels,
  parallel draw scheduling, early stopping, resume, compatible-arm reuse,
  transcript replay/regrading, staleness detection, isolation/contamination
  detection and infrastructure failure classification to what they already do,
  and list which cost fields are recorded vs unavailable. Do not rebuild or
  modify them.
- **A1 — pure aggregation.** Add `scripts/lib/eval-economics.mjs` with pure
  functions that consume eval run artifacts (manifest, summary, case results)
  and return deterministic aggregates. Import/reuse existing pure semantics
  (`scripts/lib/evals/runcheck.mjs` infrastructure/contamination
  classification, `scripts/lib/evals/cache.mjs` `armIdentity`/reuse identity,
  result/status vocabulary) instead of reimplementing them. Report directly
  recorded fields: median/p95 where supported for wall/clean-result and draw
  duration, token totals, provider aborts/retries, contaminated/unusable
  executions, repeated equivalent executions, cache hits/misses and
  invalidation causes where derivable, and low-discriminating cases. Mark
  staging, inference, tool-execution, grading, queue and other unrecorded
  sub-phase times `unknown` unless a recorded timestamp exists — never estimate
  or use zero. Separate clean behavioral outcomes from infrastructure failures;
  missing stores or fields are reported with reason and denominator. No
  network, clock-dependent ordering, filesystem writes or model calls.
- **A2 — read-only CLI.** Add `scripts/audit-eval-economics.mjs` accepting an
  explicit eval-store path and `--json`, defaulting to the local eval store
  (`~/.local/share/opencode/evals/runs`); it reads only, emits deterministic
  JSON/human summaries, handles absent directories gracefully and exits 0 when
  it produces a valid audit report (missing store/telemetry is an audit finding,
  not a crash). It does **not** read the repository `runs/` pdlc workflow
  metrics (those are delivery-process metrics, a different domain) and does not
  add flags/commands to `eval.mjs`.
- **A3 — report and priorities.** Write `docs/evals/evaluation-economics.md`
  recording the inventory, methodology, observed distributions with
  denominators and limitations, unknowns, repeated/little-discriminating
  evidence, and a prioritized list of optimization opportunities based on
  observed cost and expected benefit. Primary published evidence is a labeled
  local eval-store snapshot: store path, observation date, run/case counts and
  inventory digest, with derived aggregates only — never raw transcript data.
  Note that a clean clone without the local store reports `unknown`/not
  reproducible from committed files. Include separate note if pdlc delivery
  metrics are conceptually relevant, explicitly out of scope here. Make no
  speedup claim without a comparison, run no paid matrix, and preserve
  historical runs.
- **A4 — tests.** Add `scripts/lib/eval-economics.test.mjs` using only
  `node:test`/`node:assert` over synthetic records/fixtures: percentile and
  median calculations, unknown-vs-zero handling, infrastructure separated from
  clean behavior, retry/abort/contamination/reuse accounting, deterministic
  ordering, and no filesystem mutation/network/model call. Exercise the CLI
  against a temporary synthetic store/read-only path; do not require the local
  eval store for CI.

**Blast radius.** One report, one read-only CLI, one pure aggregation module
and its test. No edit to `scripts/eval.mjs`, any existing eval/evidence helper,
skills, stored eval runs, repo `runs/` pdlc metrics, pdlc policy or
`package.json`.

## Non-Goals

- **No runner rewrite or harness unfreeze.** No new assertion/matcher, eval
  command/flag, pdlc stage, isolation layer, store schema or cache
  implementation. Reuse existing mechanisms; audit before optimizing.
- **No new evaluation framework or trait/profile engine.**
- **No paid, live or model calls and no large evaluation matrix.**
- **No optimization implementation in this slice.** Results only prioritize
  future bounded work.
- **No historical rewrites or silent reclassification.** Stored results and
  published evidence remain untouched; audit output is a derived report.
- **No conflation with pdlc delivery economics.** Repository `runs/metrics`
  stages (dispatch/review/verify) are out of scope for this eval audit.
- **No mandatory PDLC/NSDH dependency or new runtime dependency.**

## Flow

1. Inventory existing eval mechanisms and recorded fields with concrete
   file/function references; mark unavailable telemetry unknown.
2. Implement the pure aggregator reusing existing classification/identity
   helpers with explicit unknown/infrastructure/reuse semantics and tests.
3. Implement the read-only CLI over an explicit eval store or local default.
4. Run the CLI on the available eval store; record snapshot metadata and write
   the report with exact commands, denominators, distributions, limitations and
   unknowns.
5. Rank optimization opportunities by observed cost; state no unmeasured
   speedup claim.
6. Run the named tests and existing gates.

## Acceptance Criteria

1. `docs/evals/evaluation-economics.md` inventories existing eval mechanisms
   (smoke/behavior/full, parallel draws, early stopping, resume, compatible-arm
   reuse, replay/regrade, staleness, isolation/contamination, infrastructure
   classification) with code references and available/unavailable telemetry;
   nothing is rebuilt and pdlc `runs/metrics` are excluded.
2. `scripts/lib/eval-economics.mjs` imports/reuses existing classification and
   identity helpers; with `scripts/audit-eval-economics.mjs` it aggregates
   recorded eval runs read-only and deterministically, emits median/p95 where
   supported, marks unavailable measurements (including unrecorded sub-phases)
   `unknown` (never zero/estimated), separates clean behavior from infrastructure
   failures, and accounts for tokens, retries/aborts, contamination, repeated
   equivalent runs and cache hits/misses/invalidation causes where derivable.
3. The report records the local-store snapshot metadata (path label, date,
   counts, inventory digest), derived aggregates only with denominators and
   limitations, low-discriminating or repeated evidence, explicit unknowns and
   fresh-clone reproducibility limits, and prioritized optimization
   opportunities based on observed cost; no speedup is claimed without
   comparison and no raw transcript data is committed.
4. `node --test scripts/lib/eval-economics.test.mjs` passes and proves
   deterministic output, unknown handling, infrastructure separation,
   reuse/retry accounting and no writes/network/model calls; the CLI handles an
   absent store as an audit finding with exit 0.
5. The change adds no edit to `scripts/eval.mjs`, existing helpers, skills,
   stored historical runs, `runs/` pdlc metrics, pdlc policy or `package.json`;
   `node scripts/eval.mjs check --root skills` and `spec-check` pass.

## Open Questions

- **Which optional telemetry can be recovered from existing streams versus
  unavailable?** The audit records per-field provenance and unknown; it does not
  estimate timings that were never recorded.
- **How should repeated equivalent executions be identified?** Use existing
  recorded identity fields (model/prompt/fixture/grading/skill/isolation) and
  record the exact heuristic and its limitations rather than inventing a new
  identity store.
- **Should the audit become a recurring report later?** Out of scope here; a
  later #65 slice decides cadence and any gate only from evidence.

## Prompt Notes

- Requirements: model-free, read-only, reuse existing eval mechanisms/rules,
  explicit unknowns, observed-cost priority, no historical mutation, eval store
  only (no pdlc `runs/`).
- Entities: evaluation levels, eval run artifacts, cost fields, clean vs
  infrastructure outcomes, reuse/cache identity, report.
- Approach: inventory → pure aggregator/tests → read-only CLI → report.
- Structure: `scripts/lib/eval-economics.mjs`,
  `scripts/lib/eval-economics.test.mjs`, `scripts/audit-eval-economics.mjs`,
  `docs/evals/evaluation-economics.md`.
- Norms: stdlib-only; reuse existing pure helpers; deterministic sorted output;
  English; no invented measurements; no new deps.
- Safeguards: never modify `eval.mjs`, existing helpers, stored runs, local
  store or `runs/`; mark missing data unknown; no paid/model/network calls; no
  raw transcript commit; make no unmeasured speedup claim.
- Tests: `node --test scripts/lib/eval-economics.test.mjs`, `spec-check`,
  `node scripts/audit-eval-economics.mjs --json`,
  `node scripts/eval.mjs check --root skills`.
