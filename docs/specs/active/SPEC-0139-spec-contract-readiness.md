---
id: SPEC-0139
title: A spec contract and proportional readiness block unresolved questions without inventing domain
status: implemented
priority: high
task: TASK-162
milestone: V2.5.0
capabilities:
  - pipeline
  - evidence
  - evals
profile: feature
created_at: 2026-12-16
updated_at: 2026-12-16
source_docs:
  - backlog/tasks/task-162 - pipeline-project-a-spec-contract-and-proportional-readiness-with-blocking-questions-and-accepted-risks.md
  - https://github.com/ricardowendell/peritia/issues/40
  - docs/milestones/V2.5.0.md
  - docs/strategy/v2/reconciliation.md
  - docs/glossary.md
  - docs/decisions/ADR-0005-spec-contracts-are-provenance-bound-projections.md
related_decisions:
  - ADR-0005
depends_on: []
blocks: []
files:
  - scripts/lib/spec-contract.mjs
  - scripts/lib/spec-contract.test.mjs
  - scripts/lib/fixtures/spec-contracts.json
  - scripts/spec-contract.mjs
  - skills/groom-backlog/SKILL.md
  - skills/groom-backlog/references/spec-readiness.md
  - skills/find-blind-spots/SKILL.md
  - skills/find-blind-spots/references/question-graph.md
  - evals/groom-backlog/cases.md
  - evals/groom-backlog/fixtures/8/AGENTS.md
  - evals/groom-backlog/fixtures/8/docs/backlog/now-next-later.md
  - evals/find-blind-spots/cases.md
  - evals/find-blind-spots/fixtures/5/AGENTS.md
  - evals/find-blind-spots/fixtures/5/plan.md
  - docs/evals/coverage.md
  - docs/evals/spec-contracts.md
  - docs/specs/active/SPEC-0139-spec-contract-readiness.md
tests:
  - node --test scripts/lib/spec-contract.test.mjs
  - node scripts/spec-contract.mjs --spec docs/specs/active/SPEC-0139-spec-contract-readiness.md --json
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0139-spec-contract-readiness.md
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/check-sensor-parity.mjs
---

# SPEC-0139: A spec contract and proportional readiness block unresolved questions without inventing domain

> **M3 second slice (#40A).** Groomed 2026-12-16 under active horizon `V2.5.0`.
> Markdown/frontmatter remains authoritative; the projection is deterministic and
> read-only, no new DSL or sidecar, and no mandatory gate or paid draw is added.

## Purpose

`groom-backlog` and `find-blind-spots` currently describe readiness and prompt
notes in prose but have no deterministic way to show unresolved blocking
questions, missing accepted-risk ownership or proportional dimensions, and
requirements are not identified by stable modality-bearing obligations. This
slice adds a pure spec projection and readiness report, then teaches both skills
to use it when present without inventing domain facts or forcing ceremony on
small changes.

## Scope

- **F0 — pure spec contract projection.** Add `scripts/lib/spec-contract.mjs`
  (stdlib-only ESM, no filesystem/network/clock/model) exporting schema/producer
  constants, `projectSpecContract`, `evaluateSpecReadiness` and deterministic
  renderers:
  - `projectSpecContract(text, { path })` parses existing frontmatter/sections
    (reusing `speccheck.mjs` helpers) and returns a versioned `SpecContract`
    with raw spec digest (`sha256` of the text), id/title/status/path, optional
    `profile` (`trivial|bug|feature|refactor|spike|data-migration`; absence is
    `standard` minimal core; invalid unknown profile throws), outcome/purpose,
    scope/non-goals, positional `AC-1..n` criteria with text digests,
    deterministic `OB-1..n` obligations extracted from closed-modality
    sentences (`MUST`, `MUST NOT`, `SHOULD`, `SHOULD NOT`, `MAY`) with
    modality, quote, source section/line, authority (spec status), applicability
    (leading `When <condition>,` when present) and any AC references, open
    questions (`Q-1..n` with blocking flag, dependency refs and source line),
    accepted risks (`R-1..n` with owner/scope fields and source line), and
    frontmatter dependency links.
  - Authoring stays in existing Markdown: no JSON sidecar and no inline ID
    annotations are needed. IDs are deterministic for one raw spec digest.
    Open Questions list items use `[blocking]` or `[non-blocking]`; unmarked
    list items default blocking; `(depends on Q-n)` records the question graph;
    an empty/`None` section has no questions. Accepted Risks is an optional
    `## Accepted Risks` section whose bullets carry `owner:` and `scope:`
    labels. `spike` requires at least one recorded question; `data-migration`
    requires a non-empty `Data` section; trivial profile requires only the core
    outcome/scope/AC fields; absent optional sections are never invented.
  - `evaluateSpecReadiness(contract)` returns a versioned
    `SpecReadinessReport` (`ready|incomplete|blocked`) with stable finding
    codes: missing core outcome/scope/criteria are `incomplete`; any unresolved
    blocking question or question dependency cycle/unknown ref is `blocked`;
    accepted risk missing owner or scope is `blocked`; profile-specific missing
    question/data are `incomplete`; a spec claiming `status: ready` while the
    report is not ready records `status-ready-unmet`. Non-blocking questions
    are reported without blocking. The report always records
    `authorization: false` and never writes or changes spec status.
  - Add a read-only CLI `scripts/spec-contract.mjs --spec <path> [--json]`
    that projects/evaluates and prints; exit 0 for a valid projection (status
    is data), 2 for usage/read/malformed errors; never writes.
- **F1 — proportional skill workflow.** Update `skills/groom-backlog/SKILL.md`
  and add progressive `references/spec-readiness.md` covering the optional
  profile, closed modality/stable IDs, blocking question markers/dependencies,
  accepted-risk owner/scope, confirmed-only domain vocabulary, trivial path,
  and optional helper invocation; add the readiness checks to the existing gate
  without mandatory ceremony. Update `skills/find-blind-spots/SKILL.md` and add
  `references/question-graph.md` covering blocking/non-blocking mapping, owner
  and scope for accepted risks, candidate/hypothesis versus decision, stop
  conditions, trivial short path and no invented domain definitions. Skills
  remain stack-agnostic: helpers are optional when the host repo provides them;
  without one, follow the same procedure manually and label it advisory.
- **F2 — fixtures, tests, staged cases and evidence.** Add
  `scripts/lib/fixtures/spec-contracts.json` and
  `scripts/lib/spec-contract.test.mjs` covering ready feature obligations/IDs/
  modality/applicability/AC refs, blocking question with ready claim, question
  cycle/unknown dependency, accepted risk missing owner/scope, trivial
  ceremony-free spec, spike without question, data-migration without Data,
  invalid profile, determinism/no mutation/no writes, renderers and CLI JSON.
  Append one staged case and fixture to `evals/groom-backlog` and
  `evals/find-blind-spots` (no execution/paid draw), update
  `docs/evals/coverage.md` counts, and record commands/results/limitations in
  `docs/evals/spec-contracts.md`, including a read-only run over real active
  specs and the no-gate/no-status-write boundary.

## Non-Goals

- New mandatory `spec-check`, CI or pdlc gate; no status flipping by helpers.
- Sidecar JSON/DSL or duplicate spec authoring; no rewriting existing specs to
  retrofit profiles or IDs.
- Domain modeling decisions or glossary acceptance (the next #40 slice), paid
  behavioral arms, model calls, network or runtime dependency.
- Changing frozen eval harness, review-code, review packet/gate or historical
  evidence.

## Acceptance Criteria

1. `projectSpecContract` deterministically projects existing Markdown without a
   sidecar, exposing raw spec digest, optional profile (`trivial|bug|feature|
   refactor|spike|data-migration`; absence standard), AC/OB IDs, closed
   modality, provenance/authority/applicability and AC refs, open questions and
   accepted-risk fields; invalid profile throws and input text is not mutated.
2. `evaluateSpecReadiness` returns `blocked` for unresolved blocking questions,
   question cycles/unknown dependencies and accepted risks missing owner or
   scope; returns `incomplete` for missing core fields or profile-required
   question/data; never requires empty optional sections or trivial ceremony;
   reports `status-ready-unmet` for a ready claim that is not ready and always
   returns `authorization: false` without writing or flipping status.
3. `groom-backlog` and `find-blind-spots` teach proportional profile use,
   closed-modality obligations, blocking question graph markers, accepted-risk
   owner/scope, confirmed-only vocabulary and optional helper use, preserving
   stack-agnostic manual fallback and the trivial path; validate-skills passes.
4. Frozen fixtures/tests cover every readiness branch, determinism, renderers
   and CLI; one staged case/fixture per skill updates coverage with no paid
   runs; `docs/evals/spec-contracts.md` records exact commands/results,
   active-spec sample limitations and no-gate boundary; all listed gates pass
   and only declared files change.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** keep Markdown authoritative and **MUST NOT** add a
  sidecar DSL or mandatory gate. The helper **MUST** report readiness and
  **MUST NOT** write status or authorize execution. A blocking question
  **MUST** prevent `ready`.
- Entities: SpecContract, SpecReadinessReport, Obligation, Task profile,
  OpenQuestionSet, Risk acceptance (see `docs/glossary.md`).
- Approach: implement pure module and CLI first, then skills/references, then
  fixtures/eval cases/evidence.
- Structure: `scripts/lib/spec-contract.mjs`, `scripts/spec-contract.mjs`,
  two skill procedures plus references, fixture JSON and staged eval fixtures.
- Operations: test projection/readiness red first; implement; run CLI on the
  real current spec; update skills; add staged cases; run gates; record Results.
- Norms: stdlib-only ESM, deterministic output, stable finding codes, no
  dependency, Conventional Commits.
- Safeguards: **MUST NOT** invent domain definitions or risk owners; **MUST**
  preserve existing REASONS/groom workflows and the no-ceremony trivial path;
  no paid draws, network or status write.
- Tests: pure unit cases for every branch, CLI JSON, active-spec sample and
  skill validation.

## Results

Implemented 2026-12-16 with no paid draws. Added pure `scripts/lib/spec-contract.mjs`
with versioned SpecContract/SpecReadinessReport projection and renderers:
raw-digest binding, optional profile (`standard` default; trivial/bug/feature/
refactor/spike/data-migration), AC/OB IDs, closed modality, source provenance/
authority, applicability/condition, AC refs, blocking/dependency questions,
accepted-risk owner/scope, profile-specific spike/data checks, status-ready
mismatch and `authorization:false` with no writes/status flips. Added read-only
CLI `scripts/spec-contract.mjs`, 11 frozen fixture cases and 14 tests covering
all branches, wrapped multi-modality clauses, determinism/no mutation, renderers
and read-only CLI unchanged-file assertions. Updated
`groom-backlog` with a readiness/contract section, gate checks and
`references/spec-readiness.md`; updated `find-blind-spots` with question-graph/
accepted-risk rules and `references/question-graph.md`; both stay portable with
optional helper use. Added staged eval cases/fixtures for both skills (not
executed), coverage now 129 cases/127 runnable/2 manual/127 fixtures, and
evidence `docs/evals/spec-contracts.md` including a read-only sample of all 24
active specs (2 ready, 22 legacy blocked by unmarked questions/one missing
outcome, not retrofitted). Gates: 14 new tests, 255 lib tests, 575 eval-lib
tests, validate-skills all clear, eval check 129 clean, sensor parity 2/2,
spec-check ok. No mandatory gate, pdlc/review/harness change or paid draw.
