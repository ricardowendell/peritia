---
id: SPEC-0148
title: Only human-confirmed domain knowledge projects for a named consumer while Markdown remains the source
status: implemented
priority: high
task: TASK-170
milestone: V2.9.0
capabilities:
  - pipeline
  - evidence
  - evals
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-170 - decisions-project-only-confirmed-domain-terms-invariants-examples-and-bounded-contexts.md
  - https://github.com/ricardowendell/peritia/issues/40
  - docs/milestones/V2.9.0.md
  - docs/glossary.md
  - docs/specs/active/SPEC-0146-decision-integrity-glossary-adr.md
  - docs/specs/active/SPEC-0147-decision-frontier-readiness.md
depends_on:
  - SPEC-0146-decision-integrity-glossary-adr
blocks: []
files:
  - scripts/lib/domain-projection.mjs
  - scripts/lib/domain-projection.test.mjs
  - scripts/lib/fixtures/domain-projections.json
  - scripts/domain-projection.mjs
  - skills/groom-backlog/SKILL.md
  - skills/groom-backlog/references/domain-projection.md
  - evals/groom-backlog/cases.md
  - evals/groom-backlog/fixtures/10/AGENTS.md
  - evals/groom-backlog/fixtures/10/docs/backlog/now-next-later.md
  - evals/groom-backlog/fixtures/10/docs/domain/retention.md
  - docs/evals/coverage.md
  - docs/evals/domain-projection.md
  - docs/specs/active/SPEC-0148-domain-projection.md
tests:
  - node --test scripts/lib/domain-projection.test.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0148-domain-projection.md
  - node scripts/check-sensor-parity.mjs
---

# SPEC-0148: Only human-confirmed domain knowledge projects for a named consumer while Markdown remains the source

> **V2.9.0 third slice (#40 remaining).** Groomed 2026-12-17 under active horizon
> `V2.9.0`. Split from TASK-169 after SPEC-0147 so the projection stays a small
> pure helper; no invented domain, mandatory domain-doc ceremony, paid draw or
> review/pdlc/frozen-runner change.

## Purpose

Domain terms, invariants, examples and bounded contexts are useful only when a
human confirmed them with provenance and a named consumer benefits; otherwise a
projection would turn candidates or assumptions into apparent truth. This slice
adds a pure confirmed-domain projector (Markdown source, terms from accepted
glossary or a confirmed domain Markdown view), a read-only CLI and `groom-backlog`
guidance, and proves candidate/unconfirmed items never project.

## Scope

- **F0 — pure confirmed-domain projection.** Add
  `scripts/lib/domain-projection.mjs` (stdlib-only ESM, no filesystem/network/
  clock/model) exporting schema/producer/type constants and:
  - `validateDomainItem(item)` for structured items: `type` in `term`,
    `invariant`, `example`, `bounded_context`; nonempty name/statement; status
    `confirmed` (reject candidate/hypothesis/unconfirmed/proposed with
    `candidate-not-confirmed`, `hypothesis-not-confirmed`,
    `unconfirmed-domain-item`); `authority: human` and provenance
    (`confirmed_by`, `source`) (`missing-human-authority`,
    `missing-domain-provenance`); nonempty `consumer` benefit
    (`missing-consumer-benefit`);
  - `parseDomainMarkdown(markdown)`/`validateDomainMarkdown(markdown, {consumer})`
    for a human-confirmed Markdown domain view with frontmatter (`domain`,
    `consumer`, `status: confirmed`, `authority: human`, `confirmed_by`,
    `source`) and sections `Terms`, `Invariants`, `Examples`, `Bounded
    contexts`; each bullet must carry explicit `[confirmed]`,
    `- [confirmed] **Name** — statement`, and candidate/hypothesis/unconfirmed
    or unmarked bullets fail closed (`candidate-not-confirmed`,
    `hypothesis-not-confirmed`, `unconfirmed-domain-item`); missing metadata,
    no items, malformed bullets, empty meanings and duplicate names fail with
    stable codes (`malformed-domain`, `missing-domain`, `missing-domain-
    provenance`, `missing-human-authority`, `missing-consumer-benefit`,
    `consumer-mismatch`, `missing-domain-items`, `malformed-domain-item`,
    `missing-domain-meaning`, `duplicate-domain-item`); return a deterministic
    projection `{schema_version, producer, source: "markdown", source_digest,
    domain, consumer, authority: "human", confirmed_by, source_document,
    terms, invariants, examples, bounded_contexts, semantic_equivalence:
    "unknown"}` without mutating input; Markdown stays the source and nothing
    is written;
  - `projectGlossaryTerms(glossaryMarkdown, {consumer, confirmed_by, source})`
    validates the existing accepted glossary through
    `scripts/lib/decision-integrity.mjs` (`validateGlossaryDocument`/
    `parseGlossary`) and requires nonempty consumer benefit and provenance
    (`missing-consumer-benefit`, `missing-domain-provenance`); projects only
    accepted terms with their meanings/avoids and provenance into the same
    projection shape (empty invariants/examples/bounded contexts); candidate
    documents/terms fail closed; returns `{ok, findings, projection}`;
  - `renderDomainProjection(result)` deterministic text renderer.
- **F1 — read-only CLI.** Add `scripts/domain-projection.mjs`
  (`--glossary <path> --consumer <name> [--confirmed-by <who>] [--source <path>]
  [--json]` or `--domain <path> [--consumer <name>] [--json] [--help]`):
  reads Markdown only, prints projection/findings, exits 0 valid, 1 findings,
  2 usage/read errors; no writes/model/network.
- **F2 — skill, staged case and evidence.** Update
  `skills/groom-backlog/SKILL.md` and add progressive
  `references/domain-projection.md`: use only human-confirmed terms,
  invariants, examples and bounded contexts with provenance and a named
  consumer benefit; candidate/hypothesis vocabulary never enters specs or
  projections; Markdown remains authoritative and the helper is optional/
  read-only/advisory with manual fallback; no invented domain or mandatory
  ceremony for trivial work. Add staged eval case 10 + fixture 10 (backlog item
  + confirmed domain Markdown with consumer/provenance; no candidates) and
  update coverage counts. Add `docs/evals/domain-projection.md` with pinned
  inputs, exact commands/results, fixture outcomes, real accepted-glossary
  projection dogfooding (43 terms, provenance/consumer recorded), and
  limitations (no paid/model draw, no behavioral claim).

## Non-Goals

- Inventing or expanding domain knowledge, auto-confirming glossary entries,
  writing/updating domain Markdown, mandatory domain docs for trivial work,
  changing `docs/glossary.md`/`spec-contract.mjs`/`decision-integrity.mjs` or
  adding a second decision/glossary store.
- DecisionFrontier persistence/readiness bridge changes (SPEC-0147), review/
  pdlc/frozen-runner changes, controlled-language arm changes (groom-backlog has
  no frozen arm), paid draws, multi-turn simulation, CLI1 or tag.

## Acceptance Criteria

1. `validateDomainItem` and `validateDomainMarkdown` accept only human-confirmed items with provenance and named consumer benefit, parse a Markdown source into terms/invariants/examples/bounded contexts deterministically, and reject candidates/hypotheses/unconfirmed/unmarked items, missing metadata/provenance/consumer/meanings, malformed items, duplicates and consumer mismatch with stable codes without mutating input.
2. `projectGlossaryTerms` reuses the accepted glossary validator, projects only accepted terms with provenance/consumer benefit, rejects candidate/unconfirmed documents and missing provenance/consumer, and returns deterministic `source_digest`/`semantic_equivalence: "unknown"`.
3. The read-only CLI and renderer are deterministic and tested for 0/1/2 exits, glossary and domain modes, no writes/model/network and source-scan constraints.
4. `groom-backlog` skill/reference document confirmed-only domain use, Markdown authority, consumer benefit, no invented domain/ceremony and optional helper fallback; staged case 10/fixture/coverage and evidence doc record exact gates, real glossary dogfooding and limitations; all listed gates pass with only declared files changed and no paid draw.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** project only human-confirmed terms/invariants/examples/bounded contexts with provenance and a named consumer benefit, **MUST** reject candidate/hypothesis/unconfirmed/unmarked items and keep Markdown authoritative without writing, and **MUST** reuse the accepted glossary validator for term projection. **MUST NOT** invent domain, auto-confirm terms, modify decision/frontier modules, review/pdlc/frozen runner or run paid draws. **SHOULD** keep the CLI/helper read-only and advisory with a by-hand fallback.
- Entities: DomainProjection, term/invariant/example/bounded_context, confirmed status, authority human, confirmed_by, source, consumer benefit, source_digest, accepted glossary projection, semantic_equivalence unknown.
- Approach: implement pure item/Markdown/glossary projection and fixtures/tests first, then read-only CLI, then update groom-backlog skill/reference, staged case 10/fixture/coverage and evidence; dogfood the real accepted glossary projection; run gates.
- Structure: `scripts/lib/domain-projection.mjs` + tests/fixtures, `scripts/domain-projection.mjs`, groom-backlog skill/reference, eval case 10/fixture, evidence + this spec.
- Operations: failing fixtures/tests first; pure projector; CLI; skill/reference/case/coverage/evidence; dogfood analysis of `docs/glossary.md`; run gates.
- Norms: stdlib ESM, deterministic JSON/text, stable codes, Conventional Commits.
- Safeguards: **MUST NOT** edit `docs/glossary.md`, `decision-integrity.mjs`, `decision-frontier.mjs`, `spec-contract.mjs`, review/pdlc/frozen runner/historical evidence or write files from helpers; no invented/auto-confirmed domain, no paid draw.
- Tests: fixtures, real glossary projection, CLI read-only/exit, validate-skills, eval check, spec-check, sensor parity.

## Results

Implemented 2026-12-17 with no paid draw, model call, dependency or
review/pdlc/`spec-contract.mjs`/`decision-integrity.mjs`/`decision-frontier.mjs`
change. Added pure `scripts/lib/domain-projection.mjs`
(`validateDomainItem`, `parseDomainMarkdown`, `validateDomainMarkdown`,
`projectGlossaryTerms`, `renderDomainProjection`) and read-only
`scripts/domain-projection.mjs` CLI (`--glossary`/`--domain`, `--consumer`,
`--confirmed-by`, `--source`, `--json`, exits 0/1/2, no writes/model/network).
It projects only explicit `[confirmed]` human-authority items (terms,
invariants, examples, bounded contexts) with provenance and named consumer
benefit from Markdown, rejects candidate/hypothesis/unconfirmed/unmarked
documents/items, missing metadata/provenance/consumer/meanings, malformed
items, duplicates and consumer mismatch, and reuses the accepted glossary
validator for accepted-term projections with `source_digest` and
`semantic_equivalence: "unknown"`. Added 11 item/17 domain/5 glossary frozen
cases and 5 tests (fixtures, parser/projection, real accepted-glossary
projection, deterministic renderer, CLI read-only/exits/source scan). Updated
`skills/groom-backlog/SKILL.md` and added
`references/domain-projection.md` documenting confirmed-only domain use,
Markdown authority, consumer benefit, no invented domain/ceremony and optional
helper fallback (avoiding stack-specific prose in the skill). Added staged
eval case 10/fixture 10 and coverage counts (135 cases/133 runnable/2 manual/133
fixtures). Dogfooded the real accepted glossary projection: 43 terms for
consumer `groom-backlog`, `authority: human`, source digest `0a9ea3f9…`,
semantic equivalence unknown, `docs/glossary.md` unchanged. Added evidence
`docs/evals/domain-projection.md`. Gates in the worktree: 5 domain-projection
tests, 309 lib, 575 eval-lib, 46 controlled-language tests; validate-skills
clear; eval check 135/133/2/133 no findings; sensor parity 2/2; spec-check ok
(depends_on asymmetry warning only). No controlled-language arm changed
(groom-backlog is not in the frozen corpus).
