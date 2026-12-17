---
id: SPEC-0146
title: Decision records only accept confirmed decisions and keep ADR supersession and glossary provenance atomic
status: implemented
priority: high
task: TASK-163
milestone: V2.9.0
capabilities:
  - pipeline
  - evidence
  - evals
profile: feature
created_at: 2026-12-16
updated_at: 2026-12-16
source_docs:
  - backlog/tasks/task-163 - decisions-preserve-accepted-decisions-supersession-and-confirmed-domain-vocabulary.md
  - https://github.com/ricardowendell/peritia/issues/40
  - docs/milestones/V2.9.0.md
  - docs/glossary.md
  - docs/decisions/README.md
  - docs/analysis/discovery/sessions/peritia-decision-frontier.json
depends_on: []
blocks: []
files:
  - scripts/lib/decision-integrity.mjs
  - scripts/lib/decision-integrity.test.mjs
  - scripts/lib/fixtures/decision-integrity.json
  - scripts/adr-transaction.mjs
  - skills/record-decision/SKILL.md
  - skills/record-decision/references/decision-integrity.md
  - evals/record-decision/cases.md
  - evals/record-decision/fixtures/6/AGENTS.md
  - evals/record-decision/fixtures/6/docs/architecture.md
  - evals/record-decision/fixtures/6/docs/decisions/ADR-0001-single-container-deployment.md
  - evals/record-decision/fixtures/6/docs/decisions/ADR-0002-message-queue.md
  - evals/record-decision/fixtures/6/docs/decisions/README.md
  - docs/decisions/ADR-0006-decision-frontier-persistence.md
  - docs/decisions/README.md
  - docs/evals/coverage.md
  - docs/evals/decision-integrity.md
  - docs/specs/active/SPEC-0146-decision-integrity-glossary-adr.md
tests:
  - node --test scripts/lib/decision-integrity.test.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0146-decision-integrity-glossary-adr.md
  - node scripts/check-sensor-parity.mjs
---

# SPEC-0146: Decision records only accept confirmed decisions and keep ADR supersession and glossary provenance atomic

> **V2.9.0 first slice (#40 remaining).** Groomed 2026-12-16 under active
> horizon `V2.9.0`. Adds pure decision/glossary validators and an optional
> transactional ADR/index helper; no paid draw, second ADR writer, mandatory
> ceremony, controlled-language arm change or review/pdlc/frozen-runner change.

## Purpose

`record-decision` already describes ADR recording and supersession, but there is
no deterministic gate that rejects candidate/hypothesis/trivial records, no
accepted-only glossary check with provenance, and supersession/index updates are
prose instructions rather than an atomic all-or-nothing helper. This slice adds
the pure `DecisionRecord` and glossary validators and an optional transactional
ADR/index helper, then updates the skill and dogfoods a real recorded decision.

## Scope

- **F0 — pure decision/glossary/ADR model.** Add
  `scripts/lib/decision-integrity.mjs` (stdlib-only ESM, no filesystem/network/
  clock/model) exporting schema/producer constants and:
  - `validateDecisionRecord(record)`: accepted decisions only (`status:
    accepted`) with nonempty question/title, context, decision, tradeoff and
    provenance (`authority: human`, `approved_by`, `source`); rejects
    candidate/hypothesis/proposed/open statuses or kinds (`candidate-not-
    decision`, `hypothesis-not-decision`, `unaccepted-status`), non-human
    authority (`missing-human-authority`), missing context/decision/tradeoff
    (`missing-context`, `missing-decision`, `missing-tradeoff`), missing
    provenance (`missing-provenance`) and trivial/reversible local choices
    (`ceremony-not-needed`, not an ADR);
  - `validateGlossaryTerm(entry)` and `parseGlossary(markdown)`/
    `validateGlossaryDocument(markdown)`: accepted glossary terms require a
    term, meaning, status `accepted`, human confirmation and provenance
    (`authority: human`, `confirmed_by`, `source`); candidates/hypotheses or
    unconfirmed terms never enter the accepted glossary (`candidate-not-
    accepted`, `hypothesis-not-accepted`, `missing-glossary-meaning`,
    `missing-glossary-provenance`, `duplicate-glossary-term`); accepted
    document validation rejects explicit candidate/hypothesis markers while
    accepting the existing accepted glossary form;
  - ADR model: `nextAdrNumber`, `parseAdrStatus`, `renderAdr`,
    `renderIndexRow` and pure `planAdrRecording({files, input, date})` where
    `files` maps decisions-directory filenames (`README.md`, `ADR-*.md`) to
    text; validates the DecisionRecord, computes the next `ADR-NNNN`, renders a
    new ADR with Status/Date/Authority/Source/Context/Decision/Alternatives/
    Consequences, verifies a `supersedes` target exists and is Accepted,
    plans updating only the old status line to `superseded by ADR-NNNN`
    (original body/wording untouched), and plans an append-only index row that
    preserves existing rows/order; findings for invalid input, missing/duplicate
    supersedes target, already-superseded target, missing index or unappendable
    index.
- **F1 — transactional ADR/index helper.** Add `scripts/adr-transaction.mjs`
  exposing `recordAdr({decisionsDir, input, date, fs?})` and a CLI
  (`--decisions-dir <dir> --input <path> [--date YYYY-MM-DD] [--apply] [--json]
  [--help]`): dry-run by default prints the plan/findings; `--apply` writes the
  new ADR first, updates the superseded old status second and appends the index
  last; on any write failure rolls back all earlier writes (removes the new
  file, restores old ADR and index bytes) and reports `rolled_back: true`.
  Exit 0 valid/dry-run, 1 findings, 2 usage/read errors; never calls a
  model/network and no hidden second writer.
- **F2 — skill, staged case and evidence.** Update `skills/record-decision/SKILL.md`
  and add progressive `references/decision-integrity.md`: decision warrant and
  human authority/trade-off; candidate/hypothesis/trivial choices stay out of
  ADRs; accepted-only glossary with provenance; optional helper for validation
  and transactional supersession/index (fallback by hand preserves the same
  order/all-or-nothing rule); no second writer and no ceremony. Add staged eval
  case 6 + fixture 6 (ready decisions fixture; candidate/decision recording)
  and update coverage counts. Add `docs/evals/decision-integrity.md` with
  pinned inputs, exact commands/results, fixture outcomes, rollback proof,
  dogfooding ADR-0006 from the fresh session decision + index update + accepted
  glossary validation, limitations (no paid/model run, no behavioral claim).
  Record `docs/decisions/ADR-0006-decision-frontier-persistence.md` and its
  append-only `docs/decisions/README.md` row via the helper as dogfooding.

## Non-Goals

- A second ADR writer, competing decision store, auto-accepting glossary terms
  or inventing rationale/alternatives/domain; rewriting accepted ADR bodies or
  renumbering existing entries.
- Mandatory ADR/glossary ceremony for trivial or reversible local choices;
  `record-decision` staying optional for those cases.
- Changing review/pdlc/frozen-eval-harness, `record-decision` eval trigger
  semantics, controlled-language arm corpus (record-decision has no frozen arm)
  or adding paid draws/multi-turn evaluation.
- Persistent `DecisionFrontier`, domain projection or readiness integration
  (next slice) and CLI1/other horizon work.

## Acceptance Criteria

1. Pure validators accept real accepted decisions/glossary terms and reject candidate/hypothesis/proposed/open authority, non-human authority, missing context/decision/tradeoff/provenance, trivial/reversible ceremony and unconfirmed/candidate glossary entries with stable finding codes; inputs are not mutated.
2. `planAdrRecording` produces deterministic new-ADR/status/index writes preserving old ADR bodies and append-only index rows, rejects invalid input/missing/duplicate/already-superseded targets/missing index.
3. Transactional helper applies new ADR → status update → index append on isolated fixtures, rolls back every earlier write on a forced failure (`rolled_back: true`), is dry-run by default, and CLI tests cover 0/1/2 exits, read-only dry-run, no model/network and source scan.
4. `record-decision` skill/reference document decision warrant, accepted-only glossary provenance, supersession/index atomicity and optional helper fallback without second writer; staged case 6/fixture/coverage and evidence doc record exact gates, rollback and dogfooding; all listed gates pass with only declared files changed and no paid draw.
5. Dogfooding records the fresh discovery session decision as ADR-0006 through the helper and updates the index append-only (existing rows unchanged), and validates the accepted glossary terms with zero candidate/unconfirmed entries.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** keep accepted decisions human-authorized with provenance and trade-off, **MUST** reject candidate/hypothesis/trivial/reversible as ADRs and unconfirmed glossary terms, and **MUST** keep supersession/index updates atomic without rewriting old ADR bodies. **MUST NOT** add a second ADR writer, mandatory ceremony, paid draws or review/pdlc changes. **SHOULD** keep the helper optional/advisory with a by-hand fallback.
- Entities: DecisionRecord, ADR, status `superseded by ADR-NNNN`, index row, Glossary term, provenance (human authority, confirmed_by, source), transaction plan, rollback, ADR-0006 dogfood decision.
- Approach: implement pure validators/planner and tests/fixtures first, then transactional helper/CLI, then update skill/reference/arms/case/evidence, run gates and dogfood the fresh session decision.
- Structure: `scripts/lib/decision-integrity.mjs` + tests/fixtures, `scripts/adr-transaction.mjs`, skill/reference, eval case 6/fixture, docs/decisions ADR-0006 + README, evidence + this spec.
- Operations: write failing fixtures/tests; implement pure module; transaction/CLI; dogfood ADR-0006 + glossary validation; update skill/case/coverage/evidence; run gates.
- Norms: stdlib ESM, deterministic JSON, stable finding codes, Conventional Commits.
- Safeguards: **MUST NOT** invent rationale/alternatives/domain, rewrite old ADR prose, merge glossary candidates, write partial updates on failure, or run paid/model draws.
- Tests: validators/fixtures, transaction success/rollback/CLI dry-run, validate-skills, eval check, spec-check, sensor parity.

## Results

Implemented 2026-12-16 with no paid draw, model call, dependency or
review/pdlc/frozen-runner change. Added pure
`scripts/lib/decision-integrity.mjs` (`validateDecisionRecord`,
`validateGlossaryTerm`, `parseGlossary`, `validateGlossaryDocument`,
`nextAdrNumber`, `parseAdrStatus`, `setAdrStatus`, `renderAdr`,
`renderIndexRow`, `planAdrRecording`) and transactional
`scripts/adr-transaction.mjs` (`recordAdr`, dry-run CLI with `--apply`);
20 decision/9 glossary-term/7 glossary-document frozen cases and 8 tests
including isolated-fixture success, byte-preserving supersession, append-only
index, forced-failure rollback on status and index writes, CLI 0/1/2 exits,
dry-run read-only, source-scan constraints and real repository glossary/ADR
checks. Updated `skills/record-decision/SKILL.md` and added
`references/decision-integrity.md` with decision warrant, human authority/
provenance, accepted-only glossary, atomic supersession/index and optional
helper fallback without a second writer. Added staged eval case 6/fixture 6 and
coverage counts (133 cases/131 runnable/2 manual/131 fixtures). Dogfooded the
fresh discovery session decision as `ADR-0006-decision-frontier-persistence.md`
and its append-only index row via the helper (dry-run then apply; prior ADR
rows/bodies unchanged); validated `docs/glossary.md` (43 accepted terms, 0
findings, no candidates). Added evidence `docs/evals/decision-integrity.md`.
Gates in the worktree: 8 decision-integrity tests, 299 lib, 575 eval-lib, 46
controlled-language tests; validate-skills clear; eval check 133/131/2/131 no
findings; sensor parity 2/2; spec-check ok. No controlled-language arm changed
(record-decision is not in the frozen corpus); no frontier/domain/readiness
work included.
