---
id: SPEC-0136
title: Operational foundations distinguish runner signals and trigger domain knowledge from explicit rules
status: implemented
priority: P1
task: TASK-159
milestone: V2.4.0
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-16
updated_at: 2026-12-16
source_docs:
  - backlog/tasks/task-159 - bootstrap-operational-TDD-DDD-foundations.md
  - docs/strategy/v2/bootstrap-capability-reference.md
  - docs/decisions/ADR-0004-bootstrap-observation-plan-boundary.md
  - docs/milestones/V2.4.0.md
  - docs/glossary.md
  - docs/specs/active/SPEC-0133-progressive-documentation.md
  - docs/specs/active/SPEC-0135-bootstrap-bounded-apply.md
related_decisions:
  - ADR-0004
depends_on: []
blocks: []
files:
  - skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs
  - skills/bootstrap-project-harness/scripts/bootstrap-operational.test.mjs
  - skills/bootstrap-project-harness/scripts/fixtures/operational-baseline.json
  - skills/bootstrap-project-harness/references/operational-foundations.md
  - skills/bootstrap-project-harness/SKILL.md
  - docs/analysis/controlled-language/arms/10-bootstrap-project-harness-15.json
  - docs/evals/controlled-language.md
  - scripts/lib/controlled-language-screen.test.mjs
  - docs/evals/bootstrap-operational.md
  - docs/specs/active/SPEC-0136-bootstrap-operational-foundations.md
tests:
  - node --test skills/bootstrap-project-harness/scripts/*.test.mjs
  - node --test scripts/lib/controlled-language.test.mjs
  - node --test scripts/lib/controlled-language-screen.test.mjs
  - node scripts/check-controlled-language.mjs docs/analysis/controlled-language
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/check-sensor-parity.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0136-bootstrap-operational-foundations.md
---

# SPEC-0136: Operational foundations distinguish runner signals and trigger domain knowledge from explicit rules

> **M2 completion B6 (issue #51).** Groomed 2026-12-16 under active horizon
> `V2.4.0` (capabilities `pipeline`, `evidence`, `evals`), after B5 merged. Pure
> deterministic helpers, isolated runner fixtures, references and skill guidance;
> no installs, new runtime dependency, mandatory skill calls, policy DSL, paid
> draws or eval-harness change.

## Purpose

The bootstrap skill can plan/apply bounded changes but still lacks the B6
operational edge: a green runner exit must not be mistaken for passing tests,
TDD chronology or behavioral completeness; domain language, accepted invariants
and consequential ADRs need lightweight triggers without mandatory ceremonies;
and architecture rules must come from explicit accepted constraints, with
advisory size metrics staying non-blocking. This slice adds the pure
`bootstrap-operational.mjs` evaluator, frozen/isolated fixtures, the
`references/operational-foundations.md` guide and a short skill section, then
refreshes the controlled-language record if `SKILL.md` changes.

## Scope

- **F0 — pure operational evaluators (`bootstrap-operational.mjs`).**
  - Add `skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs`
    (stdlib-only ESM; no filesystem/child-process/network imports or writes)
    exporting `OPERATIONAL_SCHEMA_VERSION = "1.0.0"`,
    `OPERATIONAL_PRODUCER = { name: "bootstrap-operational", version: "1.0.0" }`,
    `TEST_PROVIDERS = ["node:test", "pytest"]`,
    `TEST_OUTCOMES = ["passed", "failed", "no_tests", "collection_error",
    "timeout", "invalid", "unknown"]`, `evaluateTestRun(input)`,
    `KNOWLEDGE_TRIGGERS`, `evaluateKnowledgeSignals(signals)`,
    `checkArchitectureFitness({ rule, edges })`, `checkInvariant({ id,
    description, records, holds })` and `evaluateAdvisoryMetrics({ module,
    lines, advisory_limit, cohesive })`.
  - `evaluateTestRun({ provider, command, exitCode, stdout, stderr, timeout })`
    is pure over an observed execution record and returns a versioned
    `TestRunObservation`:
    `schema_version`, `producer`, `provider`, `command`, `exit_code`,
    `outcome`, `passed` (`outcome === "passed"` only), `counts`
    `{tests, passed, failed, skipped, cancelled, errors}` (numbers or null),
    `detail`, `behavioral_completeness: "unknown"` and
    `tdd_signature: "not_evaluated"` (it never claims TDD chronology/quality):
    - `node:test`: parse the `ℹ tests/pass/fail/skipped/cancelled` summary
      lines; `timeout: true` → `timeout`; missing summary → `unknown`; tests 0
      or zero passing tests (all skipped) → `no_tests`; import/module/syntax
      failure markers (`ERR_MODULE_NOT_FOUND`, `Cannot find module`,
      `SyntaxError`, `ERR_UNSUPPORTED_DIR_IMPORT`) → `collection_error`;
      fail/cancelled/nonzero exit → `failed`; exit 0 with tests>0 and pass>0
      and no fail/cancel → `passed`. A green exit alone is never enough.
    - `pytest`: timeout → `timeout`; exit 5 or `no tests ran` → `no_tests`;
      exit 2 or collection markers (`ERROR collecting`, `ImportError while
      importing`, `ModuleNotFoundError`, `SyntaxError`) → `collection_error`;
      exit 3/4 or malformed summary → `invalid`; parse the last `=== ... in
      ...s ===` summary for passed/failed/skipped/errors; nonzero exit or
      failed/errors>0 → `failed`; exit 0 with passed>0 and no failed/errors →
      `passed`; otherwise `unknown`. Invalid provider/arguments fail closed with
      clear errors. Unknown/error/timeout never pass.
  - `KNOWLEDGE_TRIGGERS` is a closed small table for `domain_language`
    (operator-confirmed/renamed/multiple-spelling product term), `accepted_invariant`
    (rule across valid states or known violation), `consequential_adr`
    (public-contract/boundary/reversibility decision with alternatives) and
    `architecture_fitness` (explicit accepted dependency rule); each carries
    owner hint, optional suggested existing skill names (`groom-backlog`,
    `record-decision`, `audit-docs`, `review-code`) with `mandatory: false` and
    a plain reason. `evaluateKnowledgeSignals(signals)` maps closed signal kinds
    (`term-renamed`, `term-multiple-spellings`, `invariant-crosses-states`,
    `invariant-violation`, `consequential-decision`,
    `explicit-dependency-rule`, plus non-trigger `one-off-identifier`) to an
    ordered deduplicated `{schema_version, producer, triggers}` result with
    `mandatory: false`, rejecting unknown kinds. Empty/no-trigger signals return
    `triggers: []`; nothing invokes a skill automatically.
  - `checkArchitectureFitness({ rule, edges })` evaluates one explicit accepted
    dependency rule (`{id, source, from_prefix, forbidden_prefix, reason}`;
    `source` names the accepted constraint) against `{from, to}` import edges;
    returns versioned `{rule_id, source, checked_edges, violations[], satisfied,
    blocking}` where only edges from `from_prefix` to `forbidden_prefix` are
    violations with `{from, to, rule_id, reason, source}`; reversible or
    unrelated edges pass. Invalid rule/edges throw; no glob DSL/parser is added.
  - `checkInvariant({ id, description, records, holds })` applies one explicit
    boolean project invariant predicate to records and returns versioned
    `{invariant_id, description, checked, violated_indices[], satisfied,
    blocking}`; only strict `holds(record) === true` passes, false/undefined
    fails closed, invalid args throw; it never claims universal proof from
    finite records.
  - `evaluateAdvisoryMetrics({ module, lines, advisory_limit, cohesive })`
    returns versioned `{module, lines, advisory_limit, status:
    "ok"|"advisory", blocking: false, reason}`; exceeding the advisory limit on
    a cohesive healthy module is `advisory` with `blocking: false`, never an
    architectural failure or universal threshold violation.
- **F1 — reference guide, skill triggers and controlled-language refresh.**
  - Add `skills/bootstrap-project-harness/references/operational-foundations.md`
    explaining the runner-signal table (node:test/pytest exit semantics, no
    tests/collection failure/timeout never pass, green runner ≠ TDD/behavioral
    completeness), knowledge trigger table and how to connect existing skills
    without mandatory calls, one explicit-rule architecture fitness example,
    explicit domain invariant example, and advisory-cohesion size rule. This is
    progressive reference material, not always-loaded ceremony.
  - Add a compact **Operational foundations** section to `SKILL.md` pointing at
    `references/operational-foundations.md` and stating controlled obligations:
    record confirmed domain terms in the existing owner; treat known invariant
    violations as failing checks; record consequential decisions in existing
    ADR convention; base architecture fitness on explicit accepted constraints;
    do not promote advisory size metrics without evidence; never claim TDD
    chronology/behavioral completeness/quality from a green runner alone.
  - Because `SKILL.md` changes, refresh controlled-language arm
    `docs/analysis/controlled-language/arms/10-bootstrap-project-harness-15.json`
    to the new `sourceSha256`, append the new section/extracted obligations
    consistently to source and B/C/D arms, relocate existing spans, keep the
    validator green and update the current corpus `treeHash` note in
    `docs/evals/controlled-language.md` plus the matching assertion in
    `scripts/lib/controlled-language-screen.test.mjs`; preserve the historical
    2026-11-28 paid-screen result untouched.
- **F2 — frozen fixtures, tests and deterministic evidence.**
  - Add `scripts/fixtures/operational-baseline.json` with observed test-run
    records for both providers (node:test pass/fail/no-tests/import-error/
    timeout/unknown/skip-only; pytest pass/fail/no-tests/collection-error/
    invalid/unknown), knowledge trigger signals, explicit fitness rule with
    allowed/forbidden edges, invariant example, advisory module and cohesive
    example.
  - Add `bootstrap-operational.test.mjs` proving: frozen runner records map to
    exact outcomes/counts and invalid/unrecognized outputs never pass; real
    isolated Node `node --test` runs in temp dirs (pass, failing assertion,
    empty/no-tests, import error) match the evaluator; pytest recorded shapes
    and unknown/error/timeout/invalid exit behavior; knowledge trigger mapping,
    dedupe, non-trigger empty result, `mandatory:false` and unknown-kind
    rejection; fitness allowed/forbidden edges, explicit rule source and
    satisfied/blocking; known domain invariant violation and valid pass,
    nonboolean fail-closed; healthy cohesive module over advisory size non-
    blocking and under-limit ok; purity/source scan (no fs/child-process/network
    imports, no writes) and deterministic repeat; reference document table
    markers; SKILL mentions the reference and controlled obligations.
  - Add `docs/evals/bootstrap-operational.md` with pinned inputs, commands/
    results (bootstrap test total, controlled-language tests/CLI, validate-
    skills, eval check, sensor parity, check-evidence, spec-check), frozen
    fixture outcome table, actual isolated Node runner evidence vs unavailable
    pytest binary (recorded shapes only; live pytest execution not run), skill/
    arm hash/corpus hash move, limitations/unknowns and no paid draws/rates.
- **No paid draws, no new eval assertion/matcher/flag/store or eval-harness
  change, no template changes, no installs/network, no mandatory skill call,
  no new dependency/policy DSL, no B5 apply/plan/readiness or history/E3 edit.**

**Blast radius.** One pure operational module, one test, one frozen fixture, one
reference guide, a small SKILL section, controlled-language arm #10 + current
hash note/test, one evidence doc and this spec. B1–B5 modules/fixtures,
templates and eval harness are unchanged.

## Non-Goals

- Running or installing real Python pytest in this environment; installs,
  network, new test framework, universal test-quality metric or TDD chronology
  proof from a runner signal.
- A generic policy/rule DSL, arbitrary glob parser, automatic architecture
  enforcement gate, invented SOLID/domain rules, or blocking universal line
  thresholds; no mandatory calls to groom/review/decision skills.
- B8/Rust profile (#35) and M3 #40/#39/#32 work; no release tag or paid draw.

## Flow

1. Implement `bootstrap-operational.mjs` evaluators and `operational-baseline.json`.
2. Add reference guide and SKILL Operational foundations section; refresh
   controlled-language arm #10/hash note/test.
3. Add tests and evidence; run gates/reviewer/verify/merge; then groom #35.

## Acceptance Criteria

1. `bootstrap-operational.mjs` is pure/deterministic and exports versioned
   `evaluateTestRun`, `evaluateKnowledgeSignals`, `checkArchitectureFitness`,
   `checkInvariant` and `evaluateAdvisoryMetrics`; test-run outcomes map valid,
   failed, no-tests, collection/import error, timeout, invalid and unknown
   observations for `node:test`/`pytest`, never pass on absent/failed/unknown
   evidence, and always leave behavioral completeness/TDD chronology unknown.
2. Knowledge signals produce optional non-mandatory triggers for confirmed/
   renamed domain terms, accepted invariants and consequential ADRs (and no
   trigger for one-off identifiers/empty input); fitness checks violations only
   for explicit accepted rule prefixes with source/id, allowed edges pass;
   explicit invariant predicate catches known violations and nonboolean results
   fail closed; cohesive healthy module over advisory size returns `advisory`
   with `blocking:false`.
3. `references/operational-foundations.md` documents runner semantics,
   knowledge triggers, explicit-rule fitness example, invariant example and
   advisory metrics; `SKILL.md` adds a concise Operational foundations section
   with the controlled obligations and reference pointer; controlled-language
   arm #10 validates at the new source hash with new obligations/arms and
   updated current corpus hash note/test; historical paid-screen result intact.
4. Frozen `operational-baseline.json` and `bootstrap-operational.test.mjs`
   cover frozen node/pytest outcomes, real isolated Node runner runs, trigger/
   fitness/invariant/advisory cases, determinism/purity/reference checks; prior
   B1–B5 tests remain green; `docs/evals/bootstrap-operational.md` records exact
   commands/results, fixture table, skill/arm/corpus hashes and limitations
   (no live pytest run, no behavior/TDD/quality claim, no paid draws).
5. All listed tests/gates pass; only declared files change; no
   plan/apply/readiness/template/eval-harness/history/E3 edits and no runtime
   dependency.

## Open Questions

- Live pytest execution is unavailable on this host (no `pytest` binary); this
  slice validates pytest semantics from frozen recorded output shapes while
  actually running `node:test` fixtures. A later environment with the provider
  can add live pytest evidence without changing the parser contract.
- Whether any trigger should become an enforced gate is deferred to evidence
  and explicit human policy; this slice only surfaces optional guidance.

## Prompt Notes

- Requirements: pure `bootstrap-operational.mjs` runner signal parser (node/
  pytest outcomes never pass on no-tests/import-error/timeout/invalid/unknown),
  non-mandatory knowledge triggers, explicit fitness rule checker, invariant
  predicate checker, non-blocking advisory size helper; frozen fixture, tests
  incl real Node temp runs, reference doc, SKILL section + controlled-language
  arm #10/hash refresh, evidence; no paid draws/no unrelated edits.
- Entities: TestRunObservation/outcomes/counts, TDD/behavioral completeness
  unknown, knowledge triggers, explicit architecture fitness rule, domain
  invariant, advisory metric.
- Approach: pure parsers/tables -> fixtures/tests -> skill/reference -> controlled
  language refresh -> evidence/gates/review.
- Structure: skill scripts `bootstrap-operational.mjs/.test.mjs`,
  `fixtures/operational-baseline.json`, `references/operational-foundations.md`,
  `SKILL.md`, arm #10 + controlled-language note/test, `docs/evals/bootstrap-operational.md`,
  this spec.
- Norms: stdlib-only Node ESM, deterministic ordering, English, no unsupported
  measurements/rates, unknown stays unknown.
- Safeguards: no installs/network/writes in module; no auto skill calls; no
  universal thresholds/SOLID verdicts; no false TDD/quality claim; no
  historical screen rewrite; no paid draws.
- Tests: bootstrap scripts tests, controlled-language tests/CLI, validate-skills,
  eval check, sensor parity, check-evidence, spec-check.

## Results

Implemented 2026-12-16 with no paid draws. Added pure
`bootstrap-operational.mjs` exporting versioned `evaluateTestRun` (node:test and
pytest outcome/count parsing with fail-closed `passed|failed|no_tests|
collection_error|timeout|invalid|unknown`, `behavioral_completeness:"unknown"`,
`tdd_signature:"not_evaluated"`), `KNOWLEDGE_TRIGGERS` and
`evaluateKnowledgeSignals` (four closed optional `mandatory:false` triggers,
dedupe, one-off/empty no-trigger, unknown-kind refusal),
`checkArchitectureFitness` (explicit accepted rule prefixes/source over edges),
`checkInvariant` (strict boolean predicate, violations, nonboolean fail-closed)
and `evaluateAdvisoryMetrics` (healthy cohesive module over advisory limit is
`advisory` with `blocking:false`). Added frozen `operational-baseline.json` (13
runner records, signals, rule, invariant/advisory examples),
`references/operational-foundations.md`, and the SKILL.md Operational
foundations section with 8 controlled obligations; refreshed controlled-language
arm #10 to source `7f148fee…`/37 obligations and updated current corpus hash
`ddbcceaa…`/screen test while preserving the historical 2026-11-28 result. Added
7 operational tests including real isolated Node runner fixtures (pass/fail/no
tests/import error) and pytest frozen-shape plus purity/reference checks; 85
bootstrap tests and 46 controlled-language tests pass, `check-controlled-language`
reports 12 cases/0 findings, validate-skills, eval check, sensor parity,
check-evidence and spec-check green. `docs/evals/bootstrap-operational.md`
records commands/results, fixture outcomes, live-vs-frozen provider limits and
no behavioral/quality/rate claim; only declared files changed.
