---
id: SPEC-0145
title: Implementation receipts bind spec prompt scope evidence and honest closeout
status: implemented
priority: high
task: TASK-164
milestone: V2.8.0
capabilities:
  - pipeline
  - evidence
  - evals
profile: feature
created_at: 2026-12-16
updated_at: 2026-12-16
source_docs:
  - backlog/tasks/task-164 - pipeline-bind-an-implementation-receipt-to-spec-prompt-scope-tests-and-honest-exceptions.md
  - https://github.com/ricardowendell/peritia/issues/39
  - docs/milestones/V2.8.0.md
  - docs/decisions/ADR-0005-spec-contracts-are-provenance-bound-projections.md
  - docs/glossary.md
  - docs/specs/active/SPEC-0144-implementation-contract-prompt.md
related_decisions:
  - ADR-0005
depends_on:
  - SPEC-0144-implementation-contract-prompt
blocks: []
files:
  - scripts/lib/implementation-receipt.mjs
  - scripts/lib/implementation-receipt.test.mjs
  - scripts/lib/fixtures/implementation-receipts.json
  - scripts/implementation-receipt.mjs
  - skills/implement-from-prompt/SKILL.md
  - skills/implement-from-prompt/references/implementation-receipt.md
  - docs/analysis/controlled-language/arms/01-implement-from-prompt-1.json
  - docs/analysis/controlled-language/arms/02-implement-from-prompt-8.json
  - docs/analysis/controlled-language/arms/03-implement-from-prompt-12.json
  - docs/evals/controlled-language.md
  - scripts/lib/controlled-language-screen.test.mjs
  - evals/implement-from-prompt/cases.md
  - evals/implement-from-prompt/fixtures/16/AGENTS.md
  - evals/implement-from-prompt/fixtures/16/docs/specs/SPEC-0002-greet.md
  - evals/implement-from-prompt/fixtures/16/docs/prompts/SPEC-0002-greet.prompt.md
  - docs/evals/coverage.md
  - docs/evals/implementation-receipts.md
  - docs/specs/active/SPEC-0145-implementation-receipt.md
tests:
  - node --test scripts/lib/implementation-receipt.test.mjs
  - node --test scripts/lib/controlled-language.test.mjs scripts/lib/controlled-language-screen.test.mjs
  - node scripts/check-controlled-language.mjs docs/analysis/controlled-language
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0145-implementation-receipt.md
  - node scripts/check-sensor-parity.mjs
---

# SPEC-0145: Implementation receipts bind spec prompt scope evidence and honest closeout

> **V2.8.0 second slice (#39B).** Groomed 2026-12-16 under active horizon
> `V2.8.0`. Reuses the existing evidence contract, runner outcome evaluator and
> TDD signature reader; the helper is pure/read-only and advisory, the review
> boundary and frozen eval harness stay unchanged, and no paid draw is run.

## Purpose

`SPEC-0144` proves a prompt preserves the spec contract; `implement-from-prompt`
still has no deterministic, evidence-bound record of what was actually changed,
which tests ran, how each criterion/obligation was satisfied or waived, and
whether the TDD chronology is observed or simply claimed. This slice adds an
`ImplementationReceipt` validator and a closeout workflow that fails closed on
fabricated, stale, untrusted or unknown evidence while supporting durable
red-green, legacy characterization, documentation-only/spike and
behavior-preserving refactor paths. It also makes reuse a reasoned default with
a bounded comparison and stops before editing on stale prompts, missing read
dependencies or unresolved blockers.

## Scope

- **F0 — pure receipt validator.** Add `scripts/lib/implementation-receipt.mjs`
  (stdlib-only ESM, no filesystem/network/clock/model) exporting
  schema/producer/kind/finding constants and
  `projectImplementationReceipt(input)`/`validateImplementationReceipt(input)`,
  plus deterministic renderer `renderImplementationReceipt(result)`. The
  validator consumes a candidate receipt plus observed context (the SPEC-0144
  contract projection, raw spec and prompt text, observed changed files,
  read-dependency snapshot, observed test runs, evidence-contract receipts,
  trusted-producer list, optional transcript and required predicates):
  - the receipt binds `spec` id/digest, prompt path/body digest, contract
    digest, subject `base`/`tree`, exact `changed_files`, read-dependency
    snapshot (`path` + digest), AC and OB dispositions, exceptions, evidence
    refs and optional chronology claim; re-derive the digests from the observed
    context and reject missing/mismatched spec (`stale-spec`), prompt
    (`stale-prompt`), contract (`contract-mismatch`), subject (`stale-subject`)
    and observed change set (`mismatched-changes`);
  - reject directory, glob or escaping paths in changed files or read
    dependencies (`directory-or-glob-scope`, `path-escape`), changes outside the
    contract write targets (`out-of-scope-change`), missing/changed existing
    read dependencies (`missing-read-dependency`, `stale-read-dependency`) and
    unverified read snapshots (`unverified-read-dependency`);
  - every contract criterion needs a disposition (`missing-criterion-
    disposition`); `pass` requires at least one resolved evidence reference from
    a validated run or trusted evidence receipt, otherwise
    `self-asserted-success`/`unresolved-evidence`; fail/unknown/unsatisfied
    dispositions return stable errors (`criterion-failed`, `criterion-unknown`,
    `obligation-violated`, `obligation-unknown`, `missing-obligation-
    disposition`, `unknown-obligation`); a waived criterion or obligation
    requires a human-authorized exception (`documentation_only` or `spike` only
    may waive test evidence; `legacy_characterization` and `behavioral_refactor`
    keep test evidence required) with kind, authority `human`, approver and
    reason (`unauthorized-exception`, `unauthorized-waiver`);
  - reuse `scripts/lib/evidence-contract.mjs` (`validateReceipt`,
    `evaluateGate`) for embedded evidence receipts, trusted producers,
    subject/policy/input binding and required predicates; reject
    untrusted/invalid/stale/denied/incomplete evidence (`untrusted-evidence`,
    `invalid-evidence`, `stale-evidence`, `gate-denied`, `gate-incomplete`,
    `requires-approval`);
  - reuse `evaluateTestRun` from
    `skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs` for
    every observed run and never treat `failed`, `no_tests`, `collection_error`,
    `timeout`, `invalid` or `unknown` as passing (`failing-test`, `no-tests`,
    `collection-error`, `test-timeout`, `invalid-evidence`,
    `unknown-test-outcome`); a passing receipt needs at least one observed
    passing run or trusted evidence predicate unless a documentation-only/spike
    exception waives it (`missing-test-evidence`);
  - reuse `scripts/lib/tdd-signature.mjs` when a transcript is supplied: record
    observed `test_first`/`red_before_implementation` as chronology evidence
    only (`quality_claim: "not_claimed"`, `semantic_equivalence: "unknown"`),
    reject a chronology claim that contradicts the transcript
    (`mismatched-chronology`) or has no transcript (`unverified-chronology`),
    never treat chronology as an AC pass condition, and support durable
    red-green, legacy characterization, documentation-only/spike and
    behavior-preserving refactor fixtures (the refactor path may pass with
    pre-existing tests and no red-before-demo, still requiring passing evidence);
  - return versioned `{ok, findings, receipt}` with schema/producer, bound
    digests, normalized changed files/read snapshot/dispositions/exceptions,
    evidence summary, observed chronology and `quality_claim: "not_claimed"`;
    never mutate inputs.
- **F1 — read-only helper CLI.** Add `scripts/implementation-receipt.mjs`
  (`--receipt <path> --context <path> [--json] [--help]`): reads JSON files
  only, validates through F0, prints deterministic JSON or text, exits 0 valid,
  1 findings, 2 usage/read errors; never writes, calls a model or network.
- **F2 — skill, reuse, arms, staged case and evidence.** Update
  `skills/implement-from-prompt/SKILL.md` and add progressive
  `references/implementation-receipt.md`:
  - validate the prompt/contract before editing when the optional helper is
    present; stop on a stale prompt/spec, missing existing read dependency or
    unresolved blocking question instead of guessing;
  - implement only the exact `[write]` targets from the prompt, treat `[read]`
    paths as existing dependencies, and keep missing-test changes in the
    explicit authorized exception kinds;
  - make reuse a reasoned default with bounded comparison: search for existing
    functions/helpers, compare at most three candidates on behavior/fit, reuse
    or extend the best fit, and record in the closeout why a new helper was
    needed when none fit; never duplicate without the comparison note;
  - close out honestly with an ImplementationReceipt when the helper is
    available (optional/advisory fallback by hand otherwise): exact changed
    files, read-dependency snapshot, AC/OB dispositions with trusted evidence
    refs, authorized exceptions with human authority/approver/reason, real test
    outcomes (never claiming a run that was not observed), and TDD chronology
    as evidence not a quality grade; report red and green runs when observed and
    state what was not run;
  - refresh controlled-language arms 01–03 for the changed skill source
    (source hash, appended obligations, relocated spans/literals; each arm's
    frozen obligation subset preserved) and update the current corpus `treeHash`
    note/test while leaving the historical 2026-11-28 screen hash/result
    untouched; arms 04–05 keep their unchanged fixture AGENTS surfaces;
  - append staged eval case 16 and fixture 16 for exact scope/receipt closeout
    (declared, no paid draw) and update coverage counts;
  - add `docs/evals/implementation-receipts.md` with pinned files, exact
    commands/results, positive/negative fixture table (durable red-green,
    legacy characterization, docs-only, spike, behavior-preserving refactor,
    stale prompt/spec/contract/subject, out-of-scope change, missing/changed
    read dependency, missing/no-tests/collection-error/timeout/invalid/unknown
    evidence, fabricated/self-asserted success, untrusted/denied/incomplete
    evidence, unauthorized exception/waiver, mismatched/unverified chronology),
    `quality_claim: "not_claimed"` disclosure, real dogfooding on SPEC-0145's
    diff/test runs and limitations (no paid/model run, no review/pdlc gate).

## Non-Goals

- Changing review-packet/gate/review-code, pdlc, frozen single-prompt eval
  runner/harness, legacy script flags or `spec-contract.mjs`/`implementation-contract.mjs`
  beyond reuse.
- Mandatory receipt JSON/DSL or auto-writing receipts; helper is optional and
  advisory, never flips spec status, never substitutes for tests or review.
- Claiming behavioral completeness, universal quality or TDD chronology as a
  quality grade; semantic equivalence remains `unknown`.
- Paid draws/multi-turn evaluation, persistent frontier/domain projection,
  CLI1 or receipt auto-closeout of other horizons.
- Changing fixture AGENTS arms 04–05; no directory/glob scope.

## Acceptance Criteria

1. `projectImplementationReceipt`/`validateImplementationReceipt` deterministically bind spec/prompt/contract/subject digests, exact changed files, read-dependency snapshot, AC/OB dispositions and trusted evidence, reuse the existing evidence contract/runner outcome/TDD signature modules, fail closed on stale/mismatched/out-of-scope/missing-dependency/fabricated/untrusted/unknown evidence and unauthorized exceptions, never mutate inputs, and report chronology as evidence with `quality_claim: "not_claimed"`.
2. Fixtures prove durable red-green, legacy characterization, docs-only, spike and behavior-preserving refactor paths pass only with their required evidence/authorized exceptions; missing/no-tests/collection-error/timeout/invalid/unknown and self-asserted success never pass.
3. The read-only CLI and renderer are deterministic and tested for 0/1/2 exits, no writes/model/network and source-scan constraints.
4. `implement-from-prompt` skill/reference document validate-before-edit, stop conditions, exact scope, reasoned reuse with bounded comparison and honest receipt closeout with optional fallback; controlled-language arms 01–03/corpus hash/test refresh pass (historical screen untouched; CLI 12 cases/0 findings).
5. Staged case 16/fixture/coverage and evidence doc record exact commands/results, fixture outcomes, dogfooding on real SPEC-0145 diff/test evidence and limitations; all listed gates pass and only declared files change; no paid draws or review/pdlc/harness edit.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** keep Markdown/REASONS and prompts authoritative, the receipt pure/read-only/optional and advisory. **MUST** reject fabricated/stale/untrusted/unknown claims and self-asserted success; **MUST NOT** change review/pdlc/frozen runner or write receipts automatically. **SHOULD** treat reuse as a reasoned default with bounded comparison and report TDD chronology as evidence only.
- Entities: ImplementationReceipt, subject digest, changed files, read dependency snapshot, AC/OB disposition, evidence receipt, trusted producer, exception (`documentation_only`, `spike`, `legacy_characterization`, `behavioral_refactor`), test outcome, TDD chronology, quality claim not claimed.
- Approach: implement pure validator/CLI/fixtures first, then update skill/reference and arms 01–03, staged case/coverage and evidence, run gates and dogfood on the real diff/test runs.
- Structure: `scripts/lib/implementation-receipt.mjs` + tests/fixtures, CLI, skill/reference, arms 01–03 and corpus docs/test, eval case 16/fixture, evidence + this spec.
- Operations: test red first; implement validator; CLI; update skill/arms/case/evidence; run gates and Results.
- Norms: stdlib ESM, deterministic JSON, stable finding codes, no dependency, Conventional Commits.
- Safeguards: **MUST NOT** edit review/pdlc/frozen runner/historical screen or claim chronology as quality; no paid draw and no sidecar-as-source-of-truth.
- Tests: positive/negative fixtures, chronology, CLI read-only, controlled-language tests/CLI, validate-skills, eval check, spec-check, sensor parity.

## Results

Implemented 2026-12-16 with no paid draw, model call, dependency or
review/pdlc/frozen-harness change. Added pure `scripts/lib/implementation-receipt.mjs`
(schema `1.0.0`, producer `implementation-receipt`) reusing
`evidence-contract.mjs` (`validateReceipt`/`evaluateGate`), `evaluateTestRun`
from `bootstrap-operational.mjs`, `tdd-signature.mjs` and `speccheck.mjs`
`parseFrontmatter`. It binds spec/prompt/contract/subject digests, exact changed
files against contract write targets and observed diff, read-dependency snapshot,
AC/OB dispositions with trusted run/evidence references, human-authorized
exceptions (`documentation_only`, `spike`, `legacy_characterization`,
`behavioral_refactor`), observed runner outcomes and optional TDD chronology as
evidence with `quality_claim: "not_claimed"` and `semantic_equivalence: "unknown"`.
Added read-only `scripts/implementation-receipt.mjs` (`--receipt`, `--context`,
`--json`, `--help`, exits 0/1/2, no writes/network/model), 47 frozen fixture cases
covering durable red-green, legacy characterization, docs-only/spike,
behavior-preserving refactor, stale digest/scope/read-dependency cases,
missing/no-tests/collection-error/timeout/invalid/unknown evidence,
self-assertion, untrusted/denied/incomplete evidence, unauthorized
exceptions/waivers, disposition failures, malformed/non-object receipts, non-documentation `documentation_only` paths and chronology claims, plus 7 tests
(fixtures, valid receipt binding, exception paths, trusted evidence gate,
chronology evidence/unknown, deterministic renderer, CLI read-only/exit/source
scan). Updated `skills/implement-from-prompt/SKILL.md` and added
`references/implementation-receipt.md` with validate-before-edit/stop
conditions, exact `[write]`/`[read]` scope, reasoned reuse as a bounded
comparison default and honest evidence-bound closeout with optional fallback;
refreshed controlled-language arms #01–#03 (source hash `aafdf955…`; OB-12–OB-20
appended, frozen subsets preserved: 20/12/13 obligations; arms #04–#05
unchanged), updated the current corpus hash note/test (`84058851…`; historical
`b7344826…` screen untouched), added staged eval case 16/fixture 16 and coverage
counts (132 cases/130 runnable/2 manual/130 fixtures), and added evidence
`docs/evals/implementation-receipts.md`. Dogfooding: `write-implementation-prompt`
authored `docs/prompts/SPEC-0145-implementation-receipt.prompt.md` validated by
`implementation-contract.mjs` (`ImplementationContract SPEC-0145 — OK`,
`contract_sha 3d1322c2…`); receipt validator self-checked this slice's real diff,
read snapshot and observed test runs with chronology unknown (self-check only,
not a gate). Gates in the worktree: 7 receipt tests, 291 lib, 575 eval-lib, 46
controlled-language tests; controlled-language CLI 12 cases/0 findings;
validate-skills clear; eval check 132/130/2/130 no findings; sensor parity 2/2;
spec-check ok (depends_on asymmetry warning only).
