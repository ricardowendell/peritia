---
id: SPEC-0170
title: Portable experiment contract and model-free integrity verifier
status: implemented
priority: high
milestone: V2.18.0
capabilities:
  - pipeline
  - evals
task: TASK-193
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-193 - exploration-define-portable-experiment-contract-and-model-free-integrity-verifier.md
  - https://github.com/ricardowendell/peritia/issues/93
  - https://github.com/ricardowendell/peritia/issues/92
  - https://github.com/ricardowendell/peritia/issues/65
  - docs/evals/evaluation-protocol.md
  - docs/evals/implementation-contracts.md
  - docs/glossary.md
  - docs/architecture.md
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/specs/active/SPEC-0169-exploratory-routing.md
depends_on:
  - SPEC-0169-exploratory-routing
blocks: []
files:
  - docs/analysis/exploration/experiment-contract.md
  - docs/evals/experiment-contract.md
  - docs/specs/active/SPEC-0170-experiment-contract.md
  - src/capabilities/exploration/experiment-contract.ts
  - scripts/experiment-contract.mjs
  - scripts/lib/experiment-contract.test.mjs
  - scripts/lib/fixtures/experiment-contract.json
tests:
  - node --test scripts/lib/experiment-contract.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-evidence.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0170-experiment-contract.md
---

# SPEC-0170: Portable experiment contract and model-free integrity verifier

> **V2.18 exploratory-engineering slice (#93, EXP2; depends on SPEC-0169/#92;
> reuses SPEC-0159/#65 protocol and existing evidence primitives).** Adds a
> portable Markdown brief + smallest versioned structured experiment contract,
> a pure strict TypeScript structural verifier and a thin read-only script with
> fixtures/tests/evidence. No execution runner, new skill, paid call or
> duplicate evidence store.

## Purpose

Exploratory experiments need portable methodology for arbitrary engineering
projects, independent of Peritia's internal skill-eval runner. Existing
evidence contracts and the minimal evaluation protocol define vocabulary and
claim boundaries, but there is no small structural contract/verifier for
falsifiable hypotheses, predeclared criteria/oracles, run outcomes, amendments
and disposition. This slice defines the Markdown brief and minimal versioned
structured contract where verification helps, plus a read-only model-free
verifier that detects structural integrity violations without claiming
scientific validity.

## User Outcome

A developer can keep a plain Markdown experiment brief and optionally attach a
small versioned structured contract covering question, falsifiable hypothesis,
arms/baseline, inputs, controls, predeclared metrics/criteria, oracle
provenance, budget, run identity/environment, observations, uncertainty and
disposition. A model-free command validates structure/digests/outcome
consistency, flags malformed/stale/changed-oracle/unequal-input/post-hoc/
missing/aborted/fabricated evidence cases and distinguishes
supported/rejected/inconclusive/invalid outcomes and judgment-required/
unknown items without executing tools or claiming scientific truth. Arbitrary
project tools remain the execution owners; lightweight observation stays allowed
without mandatory freezing.

## Scope

- **F0 — contract and brief guidance
  (`docs/analysis/exploration/experiment-contract.md`).**
  - Define the portable Markdown experiment brief and the smallest versioned
    structured contract (JSON) covering question, falsifiable hypothesis,
    arms/baseline, inputs, controls, predeclared metric/criteria, oracle
    provenance, budget, run identity/environment, observations/artifacts,
    uncertainty and disposition. State clearly when freezing criteria/fixtures/
    oracle digests before measurement is warranted, how amendments are
    distinguished, and that exploratory post-hoc findings cannot become
    confirmatory evidence; lightweight observation may skip freezing.
  - Outcome classes: supported, rejected, inconclusive, invalid (plus explicit
    unknown/judgment-required where structural verification cannot decide);
    capture actual command exit/artifacts, missing/failed/aborted runs, cost if
    available and limitations; reuser concepts from existing evidence contract/
    evaluation protocol without creating a duplicate store/runner. Arbitrary
    project tools remain execution owners; no implicit execution/paid calls.
  - Define structural-integrity rules vs judgment-required/scientific-validity
    boundaries so the verifier never overclaims.
- **F1 — pure verifier (`src/capabilities/exploration/experiment-contract.ts`).**
  Strict TypeScript pure domain module (no fs/process/git/network/clock/
  randomness/model; deterministic hashing over caller data allowed) validating
  contract version/fields/types, digest/freeze consistency, arm/baseline/input
  equality or declared differences, predeclared vs post-hoc threshold/oracle
  changes, required runs/observations/outcomes/unknowns/amendments, and
  structural integrity for positive/negative/inconclusive/invalid cases. It
  reports findings with stable codes/severity but does not assert scientific
  validity or convert unknown to pass.
- **F2 — thin read-only entry (`scripts/experiment-contract.mjs`).** Parse argv
  and read contract/fixture JSON only; deterministic JSON/text output; exit 0
  valid/no blocking findings, 1 structural findings, 2 usage/read/parse errors;
  optional `--json`, `--help`, contract/run paths; no writes/freeze-file
  creation/execution/shell/model/network or `peritia` CLI addition. May emit
  computed digests to stdout but never writes files.
- **F3 — fixtures/tests/evidence (`scripts/lib/fixtures/experiment-contract.json`,
  `scripts/lib/experiment-contract.test.mjs`,
  `docs/evals/experiment-contract.md`).** Cover valid supported/rejected/
  inconclusive/invalid experiments and malformed, stale/changed oracle, unequal
  inputs/arms, post-hoc threshold, missing/aborted run, fabricated evidence
  cases; reproduce one local model-free comparison from recorded inputs/
  commands/artifacts through the verifier and measure overhead versus plain
  Markdown honestly; record exact commands/results, judgment-required/unknown
  items and limitations.

## Non-Goals

- Generic experiment runner/executor, paid/model/network execution, implicit
  command execution, new skill/CLI subcommand, analytics platform, generic
  schema framework or duplicate evidence store/runner rewrite.
- Claiming scientific validity or causal truth from structural validation;
  changing evaluation protocol/coverage/history, skills, policy/milestones
  beyond activation, or release tag; production code changes elsewhere.
- Automatic promotion/disposition (#94 owns disposition workflow); arbitrary
  project tool integration beyond caller-supplied recorded evidence.

## Acceptance Criteria

1. `docs/analysis/exploration/experiment-contract.md` defines the portable
   Markdown brief and smallest versioned structured contract fields, freeze/
   amendment/post-hoc/confirmatory boundaries, outcome classes, actual vs
   missing/failed/aborted run capture, unknown/judgment-required boundaries and
   reuse of existing evidence/evaluation concepts with no duplicate runner/
   store or implicit execution.
2. `src/capabilities/exploration/experiment-contract.ts` is pure strict
   TypeScript structural verification and `scripts/experiment-contract.mjs` is
   a thin read-only entry with deterministic JSON/text and 0/1/2 exits, no
   writes/execution/model/network; fixtures/tests cover valid supported/
   rejected/inconclusive/invalid experiments plus malformed/stale/changed-
   oracle/unequal-input/post-hoc-threshold/missing/aborted/fabricated cases
   without claiming scientific validity or coercing unknown to pass.
3. `docs/evals/experiment-contract.md` records exact commands/results, one
   reproduced local comparison from recorded inputs/commands/artifacts and
   measured overhead vs plain Markdown with honest limitations/unknowns; only
   the 7 declared files change; no new runtime dependency/skill/runner/paid
   draw; typecheck/boundaries/lib tests/evidence/spec-check pass.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** define Markdown brief/versioned experiment contract
  with predeclared criteria/oracle/freeze/amendment/post-hoc/outcome/actual run
  boundaries and reuse existing evidence/evaluation concepts; **MUST** implement
  pure strict TS structural verifier + thin read-only script with deterministic
  JSON/text and 0/1/2 exits; **MUST** cover positive/negative/inconclusive/
  invalid and malformed/stale/changed-oracle/unequal/post-hoc/missing/aborted/
  fabricated fixtures and never claim scientific validity. **MUST NOT** add
  execution runner/paid call/new skill/CLI subcommand/duplicate store/runtime
  dependency. **SHOULD** keep lightweight observation allowed and measure
  overhead vs plain Markdown.
- Entities: experiment brief/contract v1, question/falsifiable hypothesis,
  arms/baseline/inputs/controls, predeclared metric/criteria/oracle provenance/
  digests, budget, run identity/environment, observations/artifacts/exit/cost/
  limitations, amendments, post-hoc vs confirmatory, outcome classes
  supported/rejected/inconclusive/invalid, judgment-required/unknown, structural
  integrity vs scientific validity, local reproduced comparison.
- Approach: read existing evidence-contract/evaluation protocol/architecture/
  ADR-0007; write contract guidance; implement pure checker/types/tests/fixtures;
  implement thin read-only adapter; reproduce local comparison/overhead; record
  evidence/limitations; run gates/spec-check.
- Structure: `docs/analysis/exploration/experiment-contract.md`,
  `src/capabilities/exploration/experiment-contract.ts`,
  `scripts/experiment-contract.mjs`, `scripts/lib/experiment-contract.test.mjs`,
  `scripts/lib/fixtures/experiment-contract.json`,
  `docs/evals/experiment-contract.md`, this spec; no changes to existing
  runners/contracts/skills/policy.
- Operations: define schema/fixture matrix; write tests red first; implement
  pure module/entry; run tests/typecheck/boundaries; reproduce local comparison
  and measure overhead; document results; update Results.
- Norms: strict TypeScript/Node 24 erasable syntax, named exports, no ambient
  effects in src; thin entry/read-only; concise Markdown; design principles
  Evidence over assertion, Honest degradation, Existing tools first,
  Proportionality, Human authority, Empirical improvement, Portability
  respected; no fabricated metrics.
- Safeguards: **MUST NOT** write files/execute commands/call model/network/
  modify policy/history/skills/existing contracts/runners or add runtime
  dependency/implicit execution/generic engine; treat missing/unknown/judgment-
  required honestly; clean temp artifacts and only declared files change.
- Tests: `node --test scripts/lib/experiment-contract.test.mjs` (pure/adapter
  positive/negative matrix/read-only snapshot), `npx tsc --noEmit`,
  `npm run --silent boundaries`, evidence audit, lib suite, spec-check with
  `--base HEAD~1` proving exact 7 files; inspect local comparison/overhead.

## Results

Implemented with the exact 7 declared files:

- `docs/analysis/exploration/experiment-contract.md` — portable Markdown
  experiment brief and versioned structured contract v1 fields (question,
  falsifiable hypothesis, arms/baseline/inputs/controls, predeclared
  criteria/oracle with provenance and digests, freeze, budget, run
  identity/environment/command/exit/observations/artifacts/cost, amendments,
  outcome classes supported/rejected/inconclusive/invalid,
  judgment-required/unknown, limitations/uncertainty/disposition), freeze vs
  amendment vs post-hoc/confirmatory boundaries, lightweight observation
  without mandatory freezing, structural-integrity vs scientific-validity
  boundary, reuse of existing evidence/evaluation concepts without a duplicate
  runner/store or implicit execution.
- `src/capabilities/exploration/experiment-contract.ts` — pure strict
  TypeScript validator (only `node:crypto` over caller data; no
  fs/process/git/network/clock/randomness/model) returning deterministic sorted
  findings with stable codes/severity, computed digests, `scientific_validity:
  "not_assessed"`, no coercion of unknown/missing/aborted items to pass.
- `scripts/experiment-contract.mjs` — thin read-only entry (contract/run JSON
  paths, `--json`, `--help`; deterministic text/JSON; computed digests print
  only; exits 0/1/2; no writes/execution/shell/model/network).
- `scripts/lib/fixtures/experiment-contract.json` — 13 frozen cases: valid
  supported/rejected/inconclusive/invalid/lightweight plus malformed, stale,
  changed-oracle, unequal-inputs, post-hoc-threshold, missing-run, aborted-run
  and fabricated findings.
- `scripts/lib/experiment-contract.test.mjs` — 11 tests covering the fixture
  matrix, additional structural mutations, deterministic digests/rendering,
  pure-module/CLI source scans, read-only snapshot and CLI 0/1/2 exits.
- `docs/evals/experiment-contract.md` — exact commands/results, reproduced
  local model-free canonical-digest comparison from recorded inputs/commands/
  artifacts through the verifier, honest overhead vs plain Markdown and
  limitations/unknowns.
- `docs/specs/active/SPEC-0170-experiment-contract.md` — status implemented and
  this Results record.

Verification:

- `node --test scripts/lib/experiment-contract.test.mjs` — 11 tests, 11 pass,
  0 fail.
- `npx tsc --noEmit` — `TypeScript: No errors found` (strict TypeScript).
- `npm run --silent boundaries` — no dependency violations found (112 modules,
  331 dependencies cruised).
- `node scripts/check-evidence.mjs` — 6 documents, 0 errors, 0 warnings; exit 0.
- `node --test scripts/lib/*.test.mjs` — 381 tests, 381 pass, 0 fail.
- `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0170-experiment-contract.md --base HEAD~1`
  — passed after the implementation commit, confirming only the 7 declared
  files change.
- No new skill, CLI subcommand, runner, duplicate evidence store, runtime
  dependency, policy/milestone/skill/history change or paid/model/network draw;
  temporary local comparison directory removed.
