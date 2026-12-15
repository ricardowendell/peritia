# Evaluation economics — model-free audit (SPEC-0122 / #65)

Read-only audit of the recorded eval store before changing any evaluation
mechanism. No model, network, paid draw or historical result was touched. The
repository `runs/metrics/` records pdlc workflow stages (dispatch/review/verify),
not eval draws, and is explicitly out of scope here.

## Inventory of existing mechanisms (reused, not rebuilt)

| Mechanism | Existing code | Audit stance |
| --- | --- | --- |
| Eval levels | `scripts/eval.mjs` (`--level smoke/behavior/full`) | Manifest `level` counted; `full` not observed in this store |
| Parallel draw scheduling | `scripts/lib/evals/schedule.mjs` | Counted via recorded draw timing/identity; scheduling policy unchanged |
| Early stopping | `schedule.mjs` (`--stop`), `stoppedEarly` | Counted (`stoppedEarly` flags) |
| Resume | `scripts/lib/evals/runs.mjs`, `result.mjs` `resumeSkip` | Recorded artifacts read; no resume invoked |
| Compatible-arm reuse | `scripts/lib/evals/cache.mjs` (`armIdentity`, `reuseDecision`, `armReplayable`) | Identity groups computed with the same six inputs; no new cache/store schema |
| Transcript replay / regrading | `scripts/lib/evals/rejudge.mjs`, `cache.mjs` `gradingHashFromDraw` | Grading hash computed for identity; no judge call |
| Staleness | `scripts/check-staleness.mjs` | Not run as a gate here; phase/status fields inventoried |
| Isolation / contamination | `isolation.mjs`, `leak.mjs`, `runcheck.mjs` | Contamination/infrastructure classified with existing rules |
| Infrastructure classification | `runcheck.mjs` `infrastructureOf`, `result.mjs` | Kept separate from clean behavioural outcomes |

## Method and reproducible command

```sh
node --test scripts/lib/eval-economics.test.mjs
node scripts/audit-eval-economics.mjs --json
```

The CLI reads only `manifest.json` and `cases/*/result.json` (not transcripts),
emits deterministic aggregates and an inventory digest, marks unrecorded fields
`unknown` (never zero), and exits 0 even when the store is absent. The pure
module imports `runcheck` infrastructure rules and `cache` identity helpers
instead of duplicating them. Recording metadata for this report:

- **Store label:** `~/.local/share/opencode/evals/runs` (local machine store;
  absent in a clean clone, where the audit reports `eval-store-missing` and
  metrics `unknown`).
- **Observed:** 2026-12-15.
- **Inventory:** 561 runs (531 completed, 30 running), 561 manifest files, 658
  case result files, 0 unreadable files.
- **Inventory digest:** `sha256:0c7614890b8bda587d0b4a86e48893e048c28d21c9a783ba6d54f0fa3514b133`.
- **Cohorts:** levels `smoke=18`, `behavior=543`; arms `with-skill=404`,
  `without-skill=157`; models include 228 `default` and several explicit
  provider/model strings (see limitations below).
- **Published evidence:** derived aggregates only; no raw transcript data is
  committed. Historical runs are preserved unchanged.

## Observed economics

### Outcomes and infrastructure

| Metric | Observed | Denominator / note |
| --- | ---: | --- |
| Draws | 2,364 | 658 case results, repetitions flattened |
| Clean draws | 2,174 | infrastructure and contamination excluded |
| Passed / failed | 1,388 / 747 | clean passed + failed; remaining 39 clean draws are non-pass/fail (staged/unscored) |
| Infrastructure failures | 63 | reported separately from behaviour |
| Contaminated draws | 132 | reported separately; never counted as clean failure |
| Aborted draws | 63 | `execution.error` or timeout/stalled exit |
| Retried draws | 172 | 172 extra attempts over 2,364 draws (2,536 total attempts) |
| Early-stopped case results | 2 | recorded `stoppedEarly` |

### Duration and tokens

| Metric | Median | p95 | Min / max | n |
| --- | ---: | ---: | ---: | ---: |
| Draw execution duration (`execution.durationMs`) | 81,422 ms | 377,441 ms | 8 / 1,352,021 ms | 2,364 |
| Run wall time (`finishedAt - startedAt`, completed runs) | 172,528 ms | 1,089,884 ms | 13 / 259,014,540 ms | 531 |

Tokens are recorded for 2,325 draws and unavailable (`unknown`) for 39 draws.
Total recorded tokens: **610,013,730**:

| Field | Tokens |
| --- | ---: |
| input | 48,822,616 |
| output | 6,274,882 |
| reasoning | 6,679,333 |
| cacheRead | 546,661,906 |
| cacheWrite | 1,574,993 |

`cacheRead` is ~89.6% of recorded tokens. Sub-phase times (`stagingMs`,
`inferenceMs`, `toolExecutionMs`, `gradingMs`, `queueMs`) are **unknown**:
stored artifacts do not record them.

### Reuse and discriminating evidence

- Using the existing six identity inputs (`model`, `promptHash`, `fixtureHash`,
  `gradingHash`, `skillHash`, `isolation`) over all draws yields **468 unique
  identity groups**; **353 groups have more than one draw**, accounting for
  **1,896 extra draws** that share an identity with another recorded draw. This
  is potential compatible reuse, not a measured cache hit rate.
- Cache hits, misses, invalidation events and invalidation causes are **unknown**:
  stored artifacts do not log cache lookups.
- **66 cases** have clean draws in both `with-skill` and `without-skill` arms;
  **4 of those** recorded the same all-pass or all-fail outcome in both arms
  (low-discriminating on the recorded evidence):
  `implement-from-prompt#13` (5/5 vs 5/5),
  `python-luminary#8` (6/6 vs 3/3),
  `rust-luminary#6` (5/5 vs 5/5),
  `rust-luminary#11` (0/5 vs 0/3).

## Limitations and explicit unknowns

- **Sub-phase cost is unknown.** Staging, inference, tool-execution, grading and
  queue time cannot be separated from the recorded total draw duration; no
  estimate is fabricated.
- **Model identity is partially ambiguous.** 228 runs record `default` as the
  model and some historical runs use provider/model aliases; identity grouping
  therefore may over-group runs whose actual provider revision was not recorded.
- **39 draws lack token telemetry**, so token distributions have a non-zero
  unknown denominator; no zero-fill is used.
- **Local-store snapshot is not reproducible from a clean clone.** The digest
  pins the observed snapshot, but the store itself is machine-local and not in
  git. Re-running against another store may produce different observations.
- **No causal or speedup claim.** The numbers describe recorded history only;
  no comparison arm was run for this audit.

## Prioritized opportunities (observed cost first)

1. **Record effective model/provider revision and complete identity provenance.**
   Observed: 228 runs labelled `default` and historical aliases weaken the reuse
   identity and prevent safe regrading/reuse claims. Expected benefit: makes the
   353 repeated-identity groups (1,896 extra draws) trustworthy enough to reuse
   via the existing compatible-arm cache; also unlocks safe regrading under #37.
2. **Persist sub-phase timing and cache lookup outcomes.** Observed: draw time
   median 81 s / p95 377 s, but staging vs inference vs tool vs grading vs queue
   and cache hits/misses/invalidation reasons are unknown. Expected benefit:
   turns future audits from total-cost guesses into prioritized bottleneck
   evidence; do not optimize timing paths before this telemetry exists.
3. **Exploit existing compatible-arm reuse rather than adding a new cache.**
   Observed: 1,896 of 2,364 draws share an identity with another draw; existing
   `cache.mjs` already decides reuse. Expected benefit: fewer repeated paid
   draws where arms are compatible and fresh; no new cache framework.
4. **Reduce infrastructure waste and retries.** Observed: 63 infrastructure
   failures/aborts and 172 retried draws; run wall p95 is ~18 minutes with long
   outliers (max ~3 days). Expected benefit: lower wasted paid attempts and tail
   latency; investigate provider/backpressure and stopped-run cleanup using
   recorded error fields rather than assuming causes.
5. **Eliminate contamination costs at the source.** Observed: 132 contaminated
   draws (mostly historical unenforced runs); expected benefit: fewer paid draws
   excluded from evidence. Keep existing isolation enforcement; do not weaken it.
6. **Review low-discriminating cases for paid runs.** Observed: 4 of 66
   both-arm cases produced the same outcome in both arms; expected benefit:
   retire or demote them from paid draws after review while preserving them as
   regression/deterministic checks where appropriate. No automatic removal here.
7. **Handle long-tail/stopped runs.** Observed: 2 early-stopped case results and
   multi-day wall outliers; expected benefit: bound queue/tail cost once phase
   telemetry identifies whether the tail is staging, inference or provider wait.

No optimization was implemented and no speedup is claimed by this report;
subsequent changes need a bounded spec, comparison evidence and preserved
mandatory guarantees.
