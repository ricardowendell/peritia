---
id: SPEC-0147
title: A narrowly persisted DecisionFrontier feeds unresolved blockers into spec readiness
status: implemented
priority: high
task: TASK-169
milestone: V2.9.0
capabilities:
  - pipeline
  - evidence
  - evals
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-169 - decisions-persist-DecisionFrontier-and-project-confirmed-domain-into-readiness.md
  - https://github.com/ricardowendell/peritia/issues/40
  - docs/milestones/V2.9.0.md
  - docs/glossary.md
  - docs/analysis/discovery/sessions/peritia-decision-frontier.json
  - docs/specs/active/SPEC-0139-spec-contract-readiness.md
  - docs/decisions/ADR-0006-decision-frontier-persistence.md
depends_on:
  - SPEC-0139-spec-contract-readiness
blocks: []
files:
  - scripts/lib/decision-frontier.mjs
  - scripts/lib/decision-frontier.test.mjs
  - scripts/lib/fixtures/decision-frontiers.json
  - scripts/decision-frontier.mjs
  - skills/groom-backlog/SKILL.md
  - skills/groom-backlog/references/decision-frontier.md
  - evals/groom-backlog/cases.md
  - evals/groom-backlog/fixtures/9/AGENTS.md
  - evals/groom-backlog/fixtures/9/docs/backlog/now-next-later.md
  - evals/groom-backlog/fixtures/9/docs/decisions/frontier-retention.json
  - docs/evals/coverage.md
  - docs/evals/decision-frontier.md
  - docs/specs/active/SPEC-0147-decision-frontier-readiness.md
tests:
  - node --test scripts/lib/decision-frontier.test.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0147-decision-frontier-readiness.md
  - node scripts/check-sensor-parity.mjs
---

# SPEC-0147: A narrowly persisted DecisionFrontier feeds unresolved blockers into spec readiness

> **V2.9.0 second slice (#40 remaining).** Groomed 2026-12-17 under active
> horizon `V2.9.0`. Implements the narrow persistence decision recorded in
> ADR-0006 after the fresh discovery session; no mandatory per-conversation
> frontier, no invented decisions, no paid draw, and no review/pdlc/frozen-
> runner change.

## Purpose

The fresh discovery session decided to persist a `DecisionFrontier` only when a
session has consequential unresolved decisions or needs to be resumed
(ADR-0006). No deterministic validator or readiness bridge exists yet, so
unresolved frontier blockers cannot prevent a spec from becoming `ready` and
`groom-backlog` does not consult a persisted frontier. This slice adds the pure
frontier validator, unresolved OpenQuestionSet projection and readiness
integration, updates `groom-backlog`, and proves on a real spec copy that an
unresolved blocking frontier question keeps readiness blocked/draft.

## Scope

- **F0 — pure DecisionFrontier model.** Add
  `scripts/lib/decision-frontier.mjs` (stdlib-only ESM, no filesystem/network/
  clock/model) exporting schema/producer/disposition constants and:
  - `shouldPersistFrontier({consequentialUnresolved, needsResume})` returns
    true only when one is true; `validateDecisionFrontier(frontier, {specId})`
    requires `schema_version`, `id`, `persistence` with at least one of
    `consequential_unresolved`/`needs_resume` true and nonempty `justification`
    (otherwise `persistence-not-warranted` or `missing-justification`), nonempty
    unique nodes with stable `Q-n` ids, nonempty question, nonempty options,
    boolean `blocking`, `depends_on` references and no cycles/unknown/self
    dependencies (`dependency-cycle`, `unknown-dependency`), and closed
    dispositions `open|resolved|deferred|accepted_risk`;
  - closed dispositions require human authority and explicit support: resolved
    needs human `authority`, `answer` and `evidence` (`missing-human-authority`,
    `missing-answer`, `missing-evidence`); deferred needs human authority and
    `reason`; accepted_risk needs human authority plus `owner` and `scope`
    (`missing-risk-owner`, `missing-risk-scope`); an open dependency blocks
    closing a dependent (`unresolved-dependency`); no blocking node may be
    silently dropped (`blocker-dropped` when a blocking node is closed without
    the required human authority/support);
  - `projectUnresolvedQuestions(frontier)` returns the OpenQuestionSet view
    `{blocking, open, blocked, deferred, accepted_risks}` (unresolved blocking
    node ids in `blocking`), and never writes or invents answers;
  - readiness bridge `applyFrontierToReadiness(readiness, frontier, {specId})`
    validates the frontier, selects unresolved blocking nodes matching `specId`
    (or global nodes without `spec_id`), and without mutating either input
    returns a copy of the existing `SpecReadinessReport` forced to
    `status: "blocked"` with appended findings
    `{level:"blocked", code:"unresolved-frontier-blocker", ...}`,
    `frontier_blockers`, `frontier_digest`, `authorization:false`; when no
    matching blocker exists it returns the report unchanged except optional
    `frontier` metadata; it never flips spec status or writes files; existing
    `spec-contract.mjs` and `evaluateSpecReadiness` stay unchanged.
- **F1 — read-only CLI.** Add `scripts/decision-frontier.mjs`
  (`--frontier <path> [--spec <path>] [--json] [--help]`): reads JSON/spec
  files only; without `--spec` validates/prints projection; with `--spec`
  projects the spec contract, evaluates readiness and applies the frontier
  bridge, printing JSON/text; exit 0 valid (readiness status is data), 1
  findings, 2 usage/read errors; no writes/model/network.
- **F2 — skill, staged case and evidence.** Update `skills/groom-backlog/SKILL.md`
  and add progressive `references/decision-frontier.md`: consult a persisted
  frontier only when the project has one (narrow persistence, no mandatory
  per-conversation artifact); unresolved blocking frontier nodes keep the spec
  out of `ready`/draft just like blocking questions until a human resolves them
  or owns/scopes an accepted risk; never invent human answers/decisions,
  silently drop blockers or turn the frontier into a second store; optional
  helper read-only/advisory with manual fallback; no ceremony for trivial
  choices. Add staged eval case 9 + fixture 9 (ready backlog item + frontier
  with an unresolved blocking Q-1 that keeps the spec draft) and update
  coverage counts. Add `docs/evals/decision-frontier.md` with pinned inputs,
  exact commands/results, fixture outcomes (persistence boundary, open/
  resolved/deferred/accepted-risk dispositions, cycles/unknown deps, dropped
  blockers, readiness blocking/allow, CLI exits/read-only) and dogfooding on a
  real V2.9/V2.10 spec copy with an unresolved blocker proving it prevents
  `ready`; no paid/model draw or behavioral claim.

## Non-Goals

- Domain projection (terms/invariants/examples/bounded contexts) — next spec;
  no domain invention here.
- Mandatory persistence for every conversation, a competing open-questions
  store, auto-resolving questions, changing `spec-contract.mjs`/readiness
  schema or flipping status, review/pdlc/frozen-runner changes.
- Controlled-language arm changes (groom-backlog has no frozen arm), paid draws,
  multi-turn simulator/external-repo dogfooding, CLI1 or tag.

## Acceptance Criteria

1. `shouldPersistFrontier` and `validateDecisionFrontier` enforce the narrow persistence boundary, stable node/dependency validation, cycles/unknown deps, closed dispositions with human authority/answer/evidence/owner/scope/reason, unresolved dependency blocking and no dropped blockers with stable codes, never mutating inputs.
2. `projectUnresolvedQuestions` returns deterministic blocking/open/blocked/deferred/accepted-risk sets and `applyFrontierToReadiness` forces blocked status with findings only for matching unresolved blockers while leaving existing reports/inputs unchanged and never writing.
3. Read-only CLI and renderer are deterministic and tested for 0/1/2 exits, validation vs spec readiness modes, no writes/model/network and source-scan constraints.
4. `groom-backlog` skill/reference document consulting a persisted frontier, keeping unresolved blockers out of `ready`, no invented answers/ceremony and optional helper fallback; staged case 9/fixture/coverage and evidence doc record exact gates, dogfooding on a real spec with an unresolved blocker and limitations; all listed gates pass and only declared files change; no paid draws or review/pdlc/harness edit.
5. Fixtures cover valid resolution/deferral/owned accepted-risk, persistence-not-warranted, missing justification/authority/answer/evidence/owner/scope/reason, cycle, unknown dependency, unresolved dependency, dropped blocker and readiness blocked/allowed with no findings.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** persist a DecisionFrontier only when consequential unresolved decisions or resume need apply, **MUST** require human authority/support for resolved/deferred/accepted-risk nodes and reject silent blocker drops/cycles/unknown deps, and **MUST** feed unresolved matching blockers into readiness as blocked without mutating inputs or flipping status. **MUST NOT** invent answers, add mandatory per-conversation persistence, modify `spec-contract.mjs`/review/pdlc/frozen runner or run paid draws. **SHOULD** keep the CLI/helper read-only and advisory with a by-hand fallback.
- Entities: DecisionFrontier, persistence reason/consequential_unresolved/needs_resume, node Q-n, options, blocking/depends_on, dispositions open/resolved/deferred/accepted_risk, owner/scope, OpenQuestionSet projection, SpecReadinessReport bridge, frontier_digest.
- Approach: implement pure frontier model/readiness bridge and fixtures/tests first, then read-only CLI, then update groom-backlog skill/reference, staged case 9/fixture/coverage and evidence, run gates and dogfood on a real spec copy with an unresolved blocker.
- Structure: `scripts/lib/decision-frontier.mjs` + tests/fixtures, CLI, groom-backlog skill/reference, eval case 9/fixture, evidence + this spec.
- Operations: failing fixtures/tests first; pure model and readiness bridge; CLI; skill/reference/case/coverage/evidence; dogfood readiness block; run gates.
- Norms: stdlib ESM, deterministic JSON, stable codes, Conventional Commits.
- Safeguards: **MUST NOT** edit `spec-contract.mjs`, review/pdlc/frozen runner/historical evidence or change a real spec to ready/blocked in the repo; no invented domain/answers, no silent blocker drop, no paid draw.
- Tests: fixtures, readiness bridge, CLI read-only/exit, validate-skills, eval check, spec-check, sensor parity.

## Results

Implemented 2026-12-17 with no paid draw, model call, dependency or
review/pdlc/`spec-contract.mjs` change. Added pure
`scripts/lib/decision-frontier.mjs` (`shouldPersistFrontier`,
`validateDecisionFrontier`, `projectUnresolvedQuestions`,
`applyFrontierToReadiness`, `renderDecisionFrontier`) and read-only
`scripts/decision-frontier.mjs` CLI (`--frontier`, `--spec`, `--spec-id`,
`--json`, exits 0/1/2, no writes/model/network). It enforces narrow persistence
(consequential unresolved or resume need), stable Q-n nodes/options/dependencies
with cycle/unknown/self/unresolved-dependency checks, closed dispositions with
human authority/answer/evidence/owner/scope/reason, no silent blocker drops,
the OpenQuestionSet readiness view and a copy-only SpecReadinessReport bridge
that forces blocked status/findings for matching unresolved blockers without
mutating inputs or flipping spec status. Added 25 validation/4 projection/6
readiness frozen cases and 5 tests (fixtures, narrow persistence/bridge
immutability, deterministic renderer, CLI read-only/exits/source scan, real
spec dogfooding). Updated `skills/groom-backlog/SKILL.md` and added
`references/decision-frontier.md` documenting how to consult a persisted
frontier, keep unresolved blockers out of ready, never invent answers or
silently drop blockers, and use the optional helper/fallback. Added staged eval
case 9/fixture 9 and coverage counts (134 cases/132 runnable/2 manual/132
fixtures). Dogfooded the read-only CLI against the real active SPEC-0147 spec
with an unresolved blocking frontier question: readiness became `blocked` with
`frontier_blockers ["Q-1"]`, `blocking_questions ["Q-1"]`,
`unresolved-frontier-blocker` finding and `authorization: false`; a
non-blocking version stayed `ready`. Added evidence
`docs/evals/decision-frontier.md`. Gates in the worktree: 5 frontier tests, 304
lib, 575 eval-lib, 46 controlled-language tests; validate-skills clear; eval
check 134/132/2/132 no findings; sensor parity 2/2; spec-check ok
(depends_on asymmetry warning only). No controlled-language arm changed
(groom-backlog is not in the frozen corpus); no domain projection included
(next spec).
