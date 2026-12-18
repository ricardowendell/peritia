---
id: SPEC-0174
title: Relevant evidence binding and evidence schema/lineage parity
status: draft
priority: high
milestone: V2.20.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-197
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-197 - evidence-bind-implementation-review-evidence-to-relevance-and-make-schema-lineage-parity-explicit.md
  - https://github.com/ricardowendell/peritia/issues/107
  - https://github.com/ricardowendell/peritia/issues/106
  - https://github.com/ricardowendell/peritia/issues/39
  - https://github.com/ricardowendell/peritia/issues/40
  - https://github.com/ricardowendell/peritia/issues/65
  - docs/glossary.md
  - docs/architecture.md
  - contracts/evidence/README.md
  - docs/evals/implementation-receipts.md
  - docs/evals/review-gate-integration.md
  - docs/specs/active/SPEC-0121-shared-evidence-contract.md
  - docs/specs/active/SPEC-0145-implementation-receipt.md
  - docs/specs/active/SPEC-0173-enforced-review-boundary.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
depends_on:
  - SPEC-0173-enforced-review-boundary
blocks: []
files:
  - scripts/lib/implementation-receipt.mjs
  - scripts/lib/implementation-receipt.test.mjs
  - scripts/lib/fixtures/implementation-receipts.json
  - scripts/lib/evidence-contract.mjs
  - scripts/lib/evidence-contract.test.mjs
  - scripts/lib/review-gate.mjs
  - scripts/lib/review-gate.test.mjs
  - contracts/evidence/evidence.schema.json
  - contracts/evidence/fixtures/schema-parity.json
  - contracts/evidence/README.md
  - docs/analysis/evidence/relevance-lineage.md
  - docs/evals/evidence-lineage.md
  - docs/specs/active/SPEC-0174-relevant-evidence-lineage.md
tests:
  - node --test scripts/lib/implementation-receipt.test.mjs
  - node --test scripts/lib/evidence-contract.test.mjs
  - node --test scripts/lib/review-gate.test.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0174-relevant-evidence-lineage.md
---

# SPEC-0174: Relevant evidence binding and evidence schema/lineage parity

> **V2.20 evidence-integrity slice (#107 I3/I6, split from #107; depends on
> SPEC-0173).** Binds implementation runs and review coverage evidence to
> current subject/policy/input/oracle and eligible obligation/AC predicates or
> explicit semantic judgment; aligns evidence JSON Schema/runtime and regrade
> lineage rules with fail-closed compatibility. Preserves historical artifacts
> and legacy advisory boundaries; no new schema family, engine, dependency or
> policy.

## Purpose

Two relevant-evidence gaps remain after the enforced review boundary:
`implementation-receipt.mjs` accepts passing `context.runs` from
`provider`/`command`/`exit`/`output` without intrinsic subject/policy/input/
oracle binding or AC/OB predicate relevance, so an unrelated green lint/test
run can satisfy a criterion. `review-gate.mjs` accepts `criteria_coverage`
`evidence_refs` mostly as strings and does not resolve them to packet
observations or distinguish deterministic from semantic support. Separately,
`contracts/evidence/evidence.schema.json` requires `subject.base` while the
runtime permits it absent, schema/runtime timestamp and conditional rules are
not covered by differential fixtures, and `regradeEligibility` treats the
parent digest check as optional without requiring a resolved immutable parent.
This slice closes those concrete findings while preserving old advisory paths
with honest limitations and without inventing stable obligation semantics
supplied by #40/#54.

## User Outcome

An implementer or reviewer can rely on pass/satisfied dispositions only when
the referenced run/evidence is bound to the current subject/policy/input/
oracle and eligible for that AC/OB, or when a semantic judgment is explicitly
marked as judgment rather than deterministic proof. Unrelated passing tests,
missing/stale/unresolved refs, schema/runtime drift, missing parent lineage or
unknown->equivalent regrades are rejected with named findings/reasons. Pure
assessment of frozen review fixtures and historical receipts remain readable,
and legacy advisory use reports its limits rather than pretending enforcement.

## Scope

- **F0 — relevant evidence binding for implementation receipts and review
  coverage (`scripts/lib/implementation-receipt.mjs`,
  `scripts/lib/review-gate.mjs`).**
  - Bind observed run/evidence records in implementation-receipt validation to
    the current subject, policy digest, relevant inputs and oracle/command
    identity rather than trusting self-reported provider/command/exit/output
    alone. Normalize references through a compatible observation shape;
    stale/mismatched/unverified run records cannot satisfy a pass/satisfied
    disposition.
  - Require caller-supplied obligation/AC eligibility binding for
    pass/satisfied claims: each AC/OB maps to eligible deterministic predicate/
    run IDs or an explicitly identified semantic judgment. The caller/observed
    context owns this eligibility map (not self-declared receipt/findings
    artifacts). Passing unrelated
    lint/test/evidence does not satisfy an AC/OB; missing/unresolved/ineligible
    references fail with named findings; semantic judgment stays labeled as
    semantic support and is never promoted to deterministic proof. Preserve
    explicit semantic/advisory paths with honest limitations and keep existing
    receipt/schema versions and fields readable (no silent rehash, schema
    rewrite or version change pending #106).
  - Extend review-coverage validation so enforced review resolves
    `criteria_coverage.evidence_refs` to actual packet observations/checks/
    receipt results (or explicit observed handover) rather than arbitrary
    strings; distinguish deterministic support vs semantic support vs unknown;
    validate criterion/finding references and relationships including
    subjective ACs that may be supported by explicit semantic judgment without
    requiring synthetic test proof. Missing/unresolved/invalid
    deterministic-coverage evidence makes an enforced decision incomplete/
    deny; preserve frozen assessment fixture outputs and legacy advisory mode
    with disclosures/limits.
- **F1 — schema/runtime parity, golden vectors and lineage
  (`scripts/lib/evidence-contract.mjs`,
  `contracts/evidence/evidence.schema.json`,
  `contracts/evidence/fixtures/schema-parity.json`).**
  - Make structural JSON Schema and `validateReceipt` rules agree explicitly
    and testably for: absent `subject.base` (choose and document canonical rule
    matching schema's explicit `base: null|digest` requirement and reject
    absent with an explicit structural diagnostic), timestamps (`created_at`
    parseable/format rule), `derived_from` conditional rules, unknown fields
    and duplicate predicate ids/results. Separate structural validity from
    semantic/contextual trust/subject/policy checks and document both.
  - Add `schema-parity.json` differential fixtures plus golden vectors for
    canonical ordering/digest inputs covering those cases; tests compare schema
    rules and runtime acceptance/rejection and ensure no new runtime JSON
    Schema dependency is introduced.
  - Tighten `regradeEligibility`: consequential reuse requires a resolved
    immutable parent and sufficient execution artifact, verifies parent
    digest/identity and rejects missing/incorrect parent, changed relevant
    execution/identity, unknown->equivalent inference or unverifiable parent.
    Preserve historical artifacts readable with compatibility notes; version
    any incompatible schema change only through #106 coordination (this slice
    does not silently rehash historical receipts).
- **F2 — protocol and model-free evidence
  (`docs/analysis/evidence/relevance-lineage.md`,
  `docs/evals/evidence-lineage.md`, `contracts/evidence/README.md`).**
  - Define eligibility mapping, deterministic vs semantic support, run/evidence
    binding fields, review-coverage resolution, schema/runtime rule matrix,
    lineage/regrade rules, legacy advisory boundary, compatibility notes and
    #106 coordination. Update `contracts/evidence/README.md` truthfully for the
    clarified structural/contextual boundary and lineage rules.
  - Record exact model-free commands/results and limitations: unrelated green
    evidence rejection, missing/unresolved/stale refs, semantic-judgment
    acceptance without synthetic tests, coverage ref resolution, schema/runtime
    differential fixtures/golden vectors, parent digest/identity/artifact
    sufficiency cases, preserved historical readability and frozen assessment
    outputs.
  - Update the implementation-receipt fixture corpus
    (`scripts/lib/fixtures/implementation-receipts.json`) to cover the new
    observations/eligibility branches while preserving existing scenario
    meaning and coverage where applicable; document any fixture schema
    additions and legacy advisory cases.

## Non-Goals

- No new obligation semantics, REASONS formalization, stable OB-ID redesign or
  semantic judge/LLM; reuse existing AC/OB IDs and caller-supplied eligibility
  mapping from #40/#54 work.
- No full #106 architecture/layout/schema version migration, generalized check
  harness, new policy engine or generic DSL; no schema version bump without
  #106 coordination.
- No changes to enforcement CLI/provenance classification (SPEC-0173), review
  collector internals (SPEC-0175), frozen review fixtures/E3 artifacts,
  historical run records or old evidence pages beyond additive compatibility
  docs; no new runtime dependency/skill/runner/model/network/paid draw/policy/
  CI/tag.

## Acceptance Criteria

1. Implementation-receipt validation rejects pass/satisfied claims backed only
   by unrelated passing runs/tests or stale/mismatched/unverified run records;
   requires current subject/policy/input/oracle binding plus AC/OB eligibility
   mapping to deterministic predicates/runs or explicit semantic judgment;
   missing/unresolved/ineligible refs fail with named findings; legitimate
   evidenced and explicit-semantic/advisory cases pass with honest labels;
   receipt schema readability and coverage of existing scenarios are preserved
   with expanded fixtures.
2. Enforced review-coverage validation resolves `evidence_refs` to actual
   packet observations/checks/receipt results or explicit observed handover,
   distinguishes deterministic vs semantic vs unknown support, validates
   criterion/finding relationships, rejects unresolved/invalid deterministic
   coverage, permits subjective ACs via explicit semantic judgment without
   synthetic tests, and preserves frozen assessment behavior/fixture outputs
   plus legacy advisory limits.
3. Evidence schema and runtime agree for absent `subject.base`, timestamp
   validity, `derived_from` conditionals, unknown fields and duplicate
   predicates; `schema-parity.json` differential fixtures and canonical golden
   vectors prove parity without a new runtime dependency; `regradeEligibility`
   requires resolved immutable parent + sufficient artifact + digest/identity
   match, rejects missing/incorrect parent, changed execution and unknown->
   equivalent inference; historical artifacts remain readable and no silent
   rehash occurs.
4. `docs/analysis/evidence/relevance-lineage.md`,
   `docs/evals/evidence-lineage.md` and `contracts/evidence/README.md` record
   protocol, exact commands/results/compatibility/limits. Only the 13 declared
   files change; listed tests, full lib tests, `check-evidence` and
   `spec-check` pass.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST bind implementation runs/evidence to
  current subject/policy/input/oracle and reject unrelated passing evidence as
  proof of an AC/OB. It MUST require an explicit eligibility mapping owned by
  caller/observed context (not self-declared receipt/findings artifacts) to
  deterministic predicates/runs or an explicitly identified semantic judgment.
  It MUST keep existing artifact schema versions unchanged pending #106.
  It MUST validate review-coverage evidence refs against actual packet
  observations/support types and reject unresolved deterministic support while
  permitting explicit semantic judgment for subjective ACs. It MUST align
  JSON Schema and runtime structural rules for absent base, timestamps,
  derived_from, unknown fields and duplicate predicates with differential
  fixtures/golden vectors. It MUST require resolved immutable parent + artifact
  sufficiency + digest/identity match for regrades and reject unknown->
  equivalent inference. It MUST preserve historical artifact readability,
  frozen assessment fixture outputs and legacy advisory limits with honest
  labels. It MUST NOT introduce a new schema family/version without #106
  coordination, new obligation semantics/engine, runtime dependency, frozen
  artifact rewrite, model/network/paid draw, policy/CI change or tag. It SHOULD
  reuse existing AC/OB IDs, evidence/review vocabulary and pure modules.
- Entities: Implementation receipt, Evidence receipt, Subject, Predicate
  result, Execution identity, Grading identity, Derived grading, ReviewPacket,
  ReviewFindings, AcceptanceCriterion, obligation/AC eligibility binding,
  deterministic support, semantic judgment, observed run, evidence reference,
  schema/runtime parity, canonical golden vector, immutable parent lineage,
  artifact sufficiency, legacy advisory mode.
- Approach: Inspect current implementation-receipt, review-gate coverage,
  evidence-contract/schema, regrade eligibility, fixtures and docs; define
  explicit observation/eligibility/support rules preserving compatibility;
  implement pure changes and differential fixtures/tests; update docs/README/
  evidence; run gates and spec-check.
- Structure: `scripts/lib/implementation-receipt.mjs` + test + fixture JSON,
  `scripts/lib/evidence-contract.mjs` + test,
  `scripts/lib/review-gate.mjs` + test,
  `contracts/evidence/evidence.schema.json` +
  `contracts/evidence/fixtures/schema-parity.json` +
  `contracts/evidence/README.md`, `docs/analysis/evidence/relevance-lineage.md`,
  `docs/evals/evidence-lineage.md`, this spec. No collector/enforcement CLI/
  provenance classification changes.
- Operations: Step 1 inspect current behaviors/fixture corpus and define
  compatibility constraints (pure assessment frozen fixtures, schema v1,
  historical artifacts). Step 2 implement run/evidence binding and AC/OB/
  coverage relevance with semantic support separation and failure findings;
  update implementation fixtures/tests. Step 3 align schema/runtime parity,
  differential fixtures, canonical golden vectors and regrade lineage rules;
  tests. Step 4 write protocol/README/evidence docs with exact commands/results/
  limits; run listed gates and `spec-check --base HEAD~1`; confirm only 13
  files changed.
- Norms: Pure deterministic modules per `docs/architecture.md`; explicit
  structural vs semantic/contextual trust boundaries; concise truthful docs; no
  fabricated schema/crypto claims; Conventional Commits locally, no push.
- Safeguards: Do not rewrite frozen review fixtures/E3, historical receipts/runs
  or old evidence pages; no silent historical rehash or schema version change;
  no synthetic test proof requirement for subjective ACs; no new dependency/
  skill/runner/model/network/paid draw; restore temp artifacts.
- Tests: Implementation-receipt unrelated-green/stale-run/missing-map/invalid-
  map/semantic-support/legacy-advisory cases; review enforced coverage ref
  resolution/support-type/criterion-relationship/assessment-compat cases;
  schema/runtime differential absent-base/timestamp/derived_from/unknown-field/
  duplicate-predicate cases and canonical golden vectors; regrade missing/
  incorrect parent/artifact/identity/unknown-equivalence/valid cases; full lib
  tests; `check-evidence`; `spec-check`.

## Results

Pending implementation.
