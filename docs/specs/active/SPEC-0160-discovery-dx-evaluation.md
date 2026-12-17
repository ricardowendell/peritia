---
id: SPEC-0160
title: Model-free micro-decision discovery DX evaluation protocol and dogfooding
status: implemented
priority: high
milestone: V2.14.0
capabilities:
  - pipeline
  - design
  - evals
task: TASK-182
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-182 - evals-define-model-free-micro-decision-discovery-DX-evaluation-and-dogfooding.md
  - https://github.com/ricardowendell/peritia/issues/99
  - https://github.com/ricardowendell/peritia/issues/40
  - https://github.com/ricardowendell/peritia/issues/65
  - docs/product/vision.md
  - docs/product/principles.md
  - docs/product/service-blueprint.md
  - docs/product/value-and-evidence.md
  - docs/analysis/discovery/protocol.md
  - docs/analysis/discovery/upstream.md
  - docs/analysis/discovery/README.md
  - docs/specs/active/SPEC-0157-micro-decision-discovery.md
  - docs/specs/active/SPEC-0159-evaluation-protocol-promotion-slice.md
  - docs/evals/discovery-protocol.md
  - docs/evals/discovery-evaluation.md
depends_on:
  - SPEC-0157-micro-decision-discovery
  - SPEC-0159-evaluation-protocol-promotion-slice
blocks: []
files:
  - docs/analysis/discovery/dx-protocol.md
  - docs/analysis/discovery/dx-tasks.md
  - docs/analysis/discovery/README.md
  - docs/evals/discovery-dx.md
  - docs/specs/active/SPEC-0160-discovery-dx-evaluation.md
tests:
  - node scripts/check-discovery-protocol.mjs --corpus docs/analysis/discovery/scenarios.json
  - node --test scripts/lib/discovery-protocol.test.mjs
  - node scripts/check-evidence.mjs
  - node --test scripts/lib/evals/*.test.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/check-sensor-parity.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0160-discovery-dx-evaluation.md
---

# SPEC-0160: Model-free micro-decision discovery DX evaluation protocol and dogfooding

> **V2.14 developer-experience evaluation slice (#99, parent #40; depends on
> SPEC-0157 and SPEC-0159).** Defines a frozen DX protocol, task/rubric
> artifact and model-free transcript/dogfood evidence comparing baseline
> `find-blind-spots` with the micro-decision candidate and the pinned
> `grill-with-docs` reference. Live multi-arm model/human comparison stays
> explicitly budget-gated; the frozen 13-scenario corpus and historical
> evidence are untouched; no new runner or schema.

## Purpose

The micro-decision change (`SPEC-0157`) needs a reproducible way to test
whether it reduces human interaction burden without losing discovery
effectiveness, blind-spot coverage or approval integrity. Existing discovery
scenarios and protocol cover guarantees but not the full DX rubric, task matrix
and held-out variants; the #65 minimal protocol (`SPEC-0159`) supplies shared
draw/promotion rules. This slice freezes the protocol, tasks, rubric, metrics
and manual/model-free procedure so later evaluation is honest and repeatable,
and records initial model-free transcript checks and maintainer-dogfooding
feedback. No paid inference or full live comparison is authorized here.

## User Outcome

A maintainer can open one DX protocol and frozen task/rubric artifact, see the
pinned baseline, pinned upstream reference and candidate expectations, the exact
metrics and data collection sheet, the held-out variants and the
promotion/stop rules, and reproduce the model-free transcript checks and
maintainer-dogfooding notes recorded in evidence. The original 13-scenario
corpus and historical results remain intact; unknown/unmeasured arms are
explicitly unavailable rather than implied.

## Scope

- **F0 — frozen DX protocol (`docs/analysis/discovery/dx-protocol.md`).**
  - Status/authority: proposed evaluation protocol for the #99 slice, not a
    behavioral claim, release commitment or paid authorization; follows
    `SPEC-0159`/`docs/evals/evaluation-protocol.md` and existing discovery
    evidence conventions. State why existing runner lacks multi-turn session
    support and select a documented manual protocol plus existing transcript
    checks instead of rewriting the runner.
  - Pinned arms/baseline: A current `find-blind-spots` at the pinned commit/
    blob hash before candidate evaluation, B pinned upstream `grill-with-docs`
    from `docs/analysis/discovery/upstream.md` (`mattpocock/skills` commit
    `1fffdf0c54d934d4cde43044cdf7477ec5284dfd`, MIT) as external comparison
    reference only, C micro-decision candidate (`SPEC-0157` revision/hash), and
    D C + authorized capture (#98) only after a C screen (deferred/not run
    here). Record the exact maintainer installed-build provenance as
    unavailable unless verifiable; never silently substitute an unverified
    build. Record model/provider/settings, host, repository snapshots, user
    protocol and context budgets at execution; no live paid inference without
    separate budget approval.
  - Tasks/rubric reference: link `docs/analysis/discovery/dx-tasks.md`; require
    frozen representative tasks and independent material decision/blind-spot
    rubric before candidate review, reserving held-out variants not shown to
    the agent and mapping to the untouched frozen scenario IDs. Include
    architecture dependency, domain vocabulary/conflicting terms,
    failure/invariant, known repo fact, trivial reversible fix,
    exploration/prototype, changed upstream answer and early stop, plus
    false-confidence traps and unnecessary-question traps. Freeze before
    candidate runs; no oracle leakage or task teaching.
  - Metrics/data collection: human effort (time to first useful question,
    per-turn and total active human reading/response time separating
    model/tool wait, response keystrokes/characters, interaction turns,
    questions per resolved material blocker, optional NASA-TLX or short
    post-session workload rating with the same instrument across arms);
    interaction (question word-count distribution vs the 40–80 design target as
    a non-hard proxy, atomic vs compound, recommendation clarity, redundant/
    repo-answerable and irrelevant questions, progressive disclosure and
    on-demand explanations); engineering outcomes (rubric coverage of material
    blind spots, correctness/grounding, missed critical decisions, false
    readiness, unresolved blocker conservation, accepted rationale/provenance
    and dependency reopening, no unauthorized writes; independent human review
    for semantic quality, not syntax only); economics (total agent wall time/
    tokens/tool calls, cost if available, capture/review effort, unknown
    telemetry remains unknown, automatic/screen-model runs separated from
    human sessions). Include sample, exclusions, counterbalanced order,
    learning effects, individual cases and uncertainty.
  - Promotion/stop rule: predeclare practical improvement criteria before
    candidate runs (for example meaningful reduction in human response/reading
    effort on matched cases with no critical blind-spot, false-ready, consent or
    unauthorized-write regression); mark thresholds proposed until agreed;
    compare per-case tradeoffs and Pareto results rather than a fabricated
    aggregate; if inconclusive or regressing revise or retain baseline and do
    not claim superiority; evaluate C before expanding #98/reuse; follow
    `SPEC-0159` for screening/evidence and separate authorization for any
    confirmatory/live paid run.
  - Model-free boundary: recorded reproducible transcript checks use existing
    structured protocol/checker rules; maintainer dogfooding is qualitative
    first-use feedback and is not a paid/model comparison; state what remains
    unmeasured until an explicitly budgeted live screen.
- **F1 — frozen task/rubric artifact (`docs/analysis/discovery/dx-tasks.md`).**
  Define the task matrix and independent rubric: left column task/category,
  referenced frozen scenario id(s) from the untouched 13-scenario corpus,
  brief/context, material decisions/blind spots to surface, recommendation/
  evidence traps, expected early stop/trivial path, and held-out variants
  reserved from candidate review. Cover architecture dependency, domain
  vocabulary with conflicting terms, failure/invariant, known repo fact,
  trivial reversible fix, exploration/prototype, changed upstream answer and
  early stop, with false-confidence and unnecessary-question traps; include
  held-out variants for at least architecture, domain ambiguity,
  failure/invariant, changed answer and early stop. Mark clearly that this
  artifact is a frozen planning rubric, not measured results or a new runner
  schema.
- **F2 — evidence and navigation (`docs/analysis/discovery/README.md`,
  `docs/evals/discovery-dx.md`).** Update the discovery README map to list the
  new DX protocol/tasks and their relationship to frozen protocol/corpus.
  Record in `docs/evals/discovery-dx.md`: pinned inputs and hashes,
  exact commands/results, model-free transcript checks, maintainer-dogfooding
  feedback and verdict (including negative/inconclusive notes), what remains
  unmeasured (live multi-arm model/human comparison, #98 D arm), limitations
  and the promotion/stop decision (retain/iterate baseline if no evidence).
  Preserve all historical evidence and the 13-scenario corpus.

## Non-Goals

- New eval runner, simulator, schema, metric engine, service, dashboard or
  workflow; rewriting `docs/analysis/discovery/protocol.md`, `scenarios.json`
  or the existing 13 scenarios; modifying the frozen eval runner or corpus of
  other skills.
- Paid/model/network inference, live multi-arm model/human comparison without
  explicit budget authorization, or claiming measured superiority/usability
  improvements from protocol/structure/dogfooding alone.
- Building or evaluating #98 persistence/apply before a C screen, expanding
  other skills, or changing policy/horizon/authority; no runtime dependency,
  new skill, release tag or automatic promotion.

## Acceptance Criteria

1. `docs/analysis/discovery/dx-protocol.md` records pinned arms/baseline
   (current `find-blind-spots`, upstream `grill-with-docs` commit `1fffdf0c…`
   with unverifiable installed provenance marked unavailable, candidate
   `SPEC-0157` revision, #98 D arm deferred), task/rubric reference, metrics
   and data collection sheet, manual/model-free protocol with existing-runner
   boundary, sample/order/exclusions/uncertainty, and predeclared
   promotion/stop rules, citing `SPEC-0159` protocol without contradicting it.
2. `docs/analysis/discovery/dx-tasks.md` freezes the task matrix and
   independent material decision/blind-spot rubric mapped to the untouched
   13-scenario corpus plus held-out variants covering architecture dependency,
   domain vocabulary with conflicting terms, failure/invariant, known repo
   fact, trivial reversible fix, exploration/prototype, changed upstream
   answer, early stop, false-confidence traps and unnecessary-question traps;
   it is clearly not measured results or a new schema.
3. `docs/analysis/discovery/README.md` links the new artifacts without altering
   the frozen protocol/corpus description; `docs/evals/discovery-dx.md` records
   pinned inputs/hashes, exact commands/results, model-free transcript checks,
   maintainer-dogfooding feedback/limitations, what remains unmeasured and a
   retain/iterate/no-superiority promotion status; no paid/model comparison is
   claimed.
4. The untouched 13-scenario corpus still validates through
   `check-discovery-protocol.mjs`, existing discovery-protocol tests and all
   listed gates pass, only declared files change, and no runner/schema/policy/
   historical-evidence rewrite, paid/model/network draw, new skill/runtime/
   dependency or release tag is created.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** freeze a model-free DX protocol and separate task/
  rubric artifact mapped to the untouched 13-scenario corpus with held-out
  variants, pinned baseline/upstream/candidate arms, metrics/data collection,
  manual protocol and predeclared promotion/stop rules; **MUST** record
  model-free transcript checks and maintainer-dogfooding evidence/limitations
  honestly and preserve historical evidence. **MUST NOT** rewrite the frozen
  protocol/corpus/runner/schema or run paid/model inference/live comparison
  without separate budget authorization; **MUST NOT** claim measured
  superiority from unrun arms. **SHOULD** update discovery README and use
  `docs/evals/discovery-dx.md` for evidence.
- Entities: A/B/C/D arms, baseline/upstream/candidate revisions, task/rubric
  artifact, held-out variants, material decision/blind-spot rubric,
  false-confidence/unnecessary-question traps, metrics/data collection sheet,
  screening/evidence threshold, promotion/stop rule, unmeasured arms, #98
  deferred D arm.
- Approach: reconcile existing protocol/upstream/evidence docs and #65
  slice; write protocol and task/rubric artifact; update README/evidence;
  validate corpus and gates; record Results.
- Structure: `docs/analysis/discovery/dx-protocol.md`,
  `docs/analysis/discovery/dx-tasks.md`, modified discovery `README.md`,
  `docs/evals/discovery-dx.md` and this spec; no code/schema/runner changes.
- Operations: freeze arms/tasks/rubric and metrics; write manual/model-free
  protocol and collection sheet; link artifacts; run existing checks; record
  evidence/limitations; update Results.
- Norms: concise accessible Markdown/tables, use existing glossary terms and
  evidence vocabulary, no new schema; design principles — Evidence over
  assertion, Honest degradation, Human authority, Proportionality,
  Empirical improvement, Existing tools first and Portability respected (no
  fabricated metrics, no paid run, preserve negative results).
- Safeguards: **MUST NOT** modify `docs/analysis/discovery/protocol.md`,
  `scenarios.json`, frozen/historical evidence, runner/schema, other skills,
  policy/milestones or active horizon; no paid/model/network draw or live
  comparison without separate budget; mark unavailable provenance/telemetry
  unknown; no hidden persistence/apply or automatic promotion; no release tag.
- Tests: discovery-protocol corpus checker and tests, evidence audit, eval-lib/
  lib suites, sensor parity, spec-check; inspect links/protocol/task artifact
  for required categories/held-out variants and only declared files changed.

## Results

Implemented 2026-12-17 without paid/model inference, live comparison, runner/
schema rewrite, frozen corpus/protocol edit or superiority claim.

- `docs/analysis/discovery/dx-protocol.md` (SHA-256 `3d13e861…`) defines the
  model-free DX protocol: manual-protocol rationale; arms A pre-micro-decision
  baseline (`42af16e8…`), B pinned upstream `grill-with-docs` commit `1fffdf0c…`
  MIT with unavailable installed provenance, C `SPEC-0157` candidate
  (`2e759cf7…`) and D (`#98`) deferred; task/rubric link; human-effort/
  interaction/outcome/economics metrics and collection sheet; sample/order/
  exclusions/uncertainty; predeclared promotion/stop rules with proposed
  thresholds/critical guards; model-free vs live boundary.
- `docs/analysis/discovery/dx-tasks.md` (SHA-256 `13ae5c15…`) freezes ten DX
  tasks mapped to the untouched 13-scenario corpus plus held-out variants and
  independent rubric covering architecture dependency, domain vocabulary/
  conflicting terms, failure/invariant, known repo fact, trivial reversible
  fix, exploration/prototype, changed upstream answer, early stop,
  false-confidence/unnecessary-question traps and exploration routing; it is
  explicitly planning rubric, not measured results or a schema.
- `docs/analysis/discovery/README.md` links the new artifacts without changing
  the frozen protocol/corpus description; `docs/evals/discovery-dx.md` records
  pinned hashes, commands/results, model-free corpus/session transcript checks
  (13 scenarios ok; existing session ok; 13 tests pass), author dogfood notes,
  absent maintainer live dogfooding, unmeasured dimensions, limitations and
  retain-baseline/no-superiority disposition.
- Gates: corpus checker 13 scenarios ok; transcript checker ok; discovery
  protocol 13 tests; 327 lib and 575 eval-lib tests; sensor parity 2/2;
  evidence audit 6 docs/0 errors/0 warnings; spec-check contract holds. Only
  declared files changed.
