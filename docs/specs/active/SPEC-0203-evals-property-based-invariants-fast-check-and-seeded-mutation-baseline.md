---
id: SPEC-0203
title: Property-based invariants, pinned fast-check and seeded-mutation baseline
status: implemented
priority: high
milestone: V2.29.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-229
profile: feature
created_at: 2026-12-19
updated_at: 2026-12-19
source_docs:
  - backlog/tasks/task-229 - evals-property-based-invariants-pinned-fast-check-and-seeded-mutation-baseline.md
  - 'https://github.com/ricardowendell/peritia/issues/123'
  - docs/decisions/ADR-0012-dev-only-property-and-mutation-testing-tooling.md
  - docs/specs/active/SPEC-0198-activation-pure-strict-typescript-domain-decomposition.md
  - docs/specs/active/SPEC-0200-evidence-contract-freeze-and-pure-typed-contract-extraction.md
  - docs/specs/active/SPEC-0201-assurance-review-gate-and-implementation-receipt-pure-typed-predicates.md
  - docs/architecture.md
  - docs/evals/quality-baselines.md
  - docs/evals/architecture-assessment.md
  - docs/evals/check-catalog.md
  - docs/decisions/README.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - docs/decisions/ADR-0010-project-local-evidence-store.md
  - package.json
  - package-lock.json
  - scripts/lib/check-catalog.mjs
  - scripts/lib/check-catalog.test.mjs
  - scripts/lib/release-archive.test.mjs
  - src/capabilities/evidence/contract.ts
  - src/capabilities/evidence/eligibility.ts
  - src/capabilities/evidence/review-gate.ts
  - src/capabilities/evidence/implementation-receipt.ts
  - src/capabilities/profiles/activation/model.ts
depends_on:
  - SPEC-0198-activation-pure-strict-typescript-domain-decomposition
  - SPEC-0200-evidence-contract-freeze-and-pure-typed-contract-extraction
  - SPEC-0201-assurance-review-gate-and-implementation-receipt-pure-typed-predicates
blocks: []
files:
  - docs/decisions/ADR-0012-dev-only-property-and-mutation-testing-tooling.md
  - docs/decisions/README.md
  - package.json
  - package-lock.json
  - scripts/lib/check-catalog.mjs
  - scripts/lib/check-catalog.test.mjs
  - docs/evals/check-catalog.md
  - scripts/lib/property-baseline.test.mjs
  - scripts/lib/property-invariants.test.mjs
  - scripts/lib/fixtures/property-baseline-v1.json
  - scripts/lib/release-archive.test.mjs
  - docs/evals/property-testing.md
  - docs/specs/active/SPEC-0203-evals-property-based-invariants-fast-check-and-seeded-mutation-baseline.md
tests:
  - node --test scripts/lib/property-baseline.test.mjs
  - node --test scripts/lib/property-invariants.test.mjs
  - node --test scripts/lib/release-archive.test.mjs
  - node --test scripts/lib/check-catalog.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0203-evals-property-based-invariants-fast-check-and-seeded-mutation-baseline.md --base HEAD~1
---

# SPEC-0203: Property-based invariants, pinned fast-check and seeded-mutation baseline

> **V2.29.0 bounded slice.** Deliver #123 slices 1-2: freeze critical property invariants, add manual seeded-mutation controls with independent oracles, and adopt exact-pinned fast-check@5.0.1 as a dev-only tool through accepted human-approved ADR-0012 for bounded deterministic property tests over the pure activation/evidence/assurance modules. No runtime dependency, archive inclusion, mandatory new CI gate/script, schema/behavior/authority change or paid/model/network runtime draw.

## Purpose

Critical activation/evidence/assurance invariants are currently protected only by examples, so subtle regressions (gate accepting stale/unknown/forged evidence, removing obligations or mutating canonical permutations) can survive. #123 requires a seeded-mutation baseline proving independent oracles catch deliberately injected defects, then an approved dev-only fast-check pin to generate valid/invalid inputs with reproducible seeds/shrinking and bounded time budgets; the tooling decision must be recorded (fast-check adopted dev-only; Stryker evaluation-only in SPEC-0206, no automatic adoption) without changing runtime/archive behavior.

## User Outcome

Property invariants for evidence/assurance/activation pure logic are frozen in a machine-readable baseline plus manually seeded-mutant controls; exact-pinned fast-check 5.0.1 is a devDependency with verified metadata/license/engines/integrity/pure-rand dev-only closure, excluded from runtime/archive, recorded in accepted ADR-0012 and check-catalog prerequisites/tests/docs; deterministic bounded property suites cover valid/invalid inputs and meaningful outcomes with replayable seeds/counterexamples and exact reproducible evidence.

## Scope

- The implementation MUST record the human-approved dev-only testing tooling decision in accepted `docs/decisions/ADR-0012-dev-only-property-and-mutation-testing-tooling.md` (fast-check exact pin dev-only; optional Stryker evaluation-only in SPEC-0206 with no automatic adoption; MIT/Node>=22.12/pure-rand dev-only closure/integrity/provenance verification; runtime/archive exclusion; deterministic seeds/replay/shrinking/time budget; no scanner/SBOM/advisory-clean/PKI claim) and add it to `docs/decisions/README.md`.
- The implementation MUST add only exact `fast-check@5.0.1` plus its transitive `pure-rand` as dev-only dependencies with consistent `package.json`/`package-lock.json` metadata/integrity/license/engines, leaving runtime `dependencies` exactly `commander@15.1.0`; update `scripts/lib/check-catalog.mjs`, `scripts/lib/check-catalog.test.mjs` and `docs/evals/check-catalog.md` truthfully while preserving catalog parity 15 checks/4 profiles/7 intentional differences, and add archive exclusion assertions in `scripts/lib/release-archive.test.mjs`.
- The implementation MUST create `scripts/lib/fixtures/property-baseline-v1.json`, `scripts/lib/property-baseline.test.mjs` and `scripts/lib/property-invariants.test.mjs` with frozen property invariants and manual seeded-mutation controls whose independent oracles must catch reversed authorization, omitted required evidence/check, stale/forged/irrelevant/unknown evidence acceptance, wrong canonical permutation, false recovery/restoration claim, unmanaged overwrite, idempotence/conflict/corrupt/missing/truncated acceptance and profile-visibility policy override.
- The implementation MUST implement deterministic bounded fast-check properties over the pure activation/evidence/assurance modules with valid and invalid generators, explicit independent oracles, reproducible seed/replay/minimized-counterexample recording, bounded default runtime budget and opt-in deeper mode controlled by an explicit environment setting (no new package scripts or mandatory CI job), avoiding vacuous assertions and reaching all meaningful outcomes.
- The implementation MUST create `docs/evals/property-testing.md` documenting exact model-free commands/results/counts, pinned tool metadata/integrity/lock closure, seeds/sample budgets/shrinking/counterexample handling, seeded-mutant detection outcomes, deep-mode controls, archive/runtime exclusion evidence and honest observed-versus-unverified limits.
- The implementation MUST NOT add any runtime dependency, include fast-check/pure-rand/Stryker in the runtime/release archive, add package scripts/CI workflow/bundler/runner framework, change production behavior/schema/authority/digests/CLI, edit historical evidence/specs/ADRs/`docs/README.md`, or change files outside the 13 declared files.
- The implementation SHOULD keep property suites bounded, deterministic/replayable and model-free with temp fixtures/cleanup/no global mutation, and record targets that remain example-only or scheduled for SPEC-0206 storage/mutation work.

## Non-Goals

- Out of scope: code/runtime changes beyond the declared files, new policy or authority layers, unapproved dependencies or package scripts/CI/bundler, schema/storage/format/authority/CLI behavior changes, D4/D6/D7/D8/D9/D10/D11 publication unless explicitly declared, historical evidence/spec/ADR/run rewrites, `docs/README.md` edits, global/real-project mutation, paid/model/network runtime draws or tags.
- Deferred items named in the slice scope remain queued for later approved specs and carry no approval in this spec.

## Acceptance Criteria

1. Accepted ADR-0012 and decisions index truthfully record fast-check 5.0.1 dev-only approval and Stryker evaluation-only/no automatic adoption after metadata/license/engines/integrity/provenance verification.
2. package/package-lock/check-catalog/tests/docs/archive-exclusion assertions reflect exact dev-only fast-check+pure-rand closure with runtime dependencies unchanged and catalog parity green.
3. Frozen property baseline/seeded mutants are independently detected by oracles; deterministic bounded fast-check suites with reproducible seeds/replay/shrinking cover the declared activation/evidence/assurance invariants and pass with meaningful assertions.
4. Evidence page records exact commands/results/counts/tool metadata/seeds/budgets/limits without fabricated coverage/performance/security claims.
5. Only the 13 declared files change and all declared gates/spec-check pass; no runtime/archive/package script/CI/behavior/authority/history/docs README edit or global/paid draw.

## Open Questions

None.

## Prompt Notes

- **Entities:** Property invariants for evidence/assurance/activation pure logic are frozen in a machine-readable baseline plus manually seeded-mutant controls; exact-pinned fast-check 5.0.1 is a devDependency with verified metadata/license/engines/integrity/pure-rand dev-only closure, excluded from runtime/archive, recorded in accepted ADR-0012 and check-catalog prerequisites/tests/docs; deterministic bounded property suites cover valid/invalid inputs and meaningful outcomes with replayable seeds/counterexamples and exact reproducible evidence.
- **Approach:** Read the declared source docs and current implementation, implement only this bounded slice, validate with isolated model-free fixtures and the declared gates, record exact evidence/results/limits, update this spec's Results and `status: implemented`, and commit locally without push or tag.
- **Norms:** Evidence over opinion; preserve compatibility, wire/digest/schema/authority/behavior contracts and existing tests; isolate temp fixtures, clean up, no global/real-project mutation, and distinguish observed from unverified claims.
- **Safeguards:** Never edit files outside the 13 declared files, change unapproved behavior/dependencies/policy/authority/CI, weaken tests, fabricate results/coverage/security claims, rewrite historical provenance, mutate global state or push/tag; stop and report a blocker rather than bypassing a hard constraint.

## Results

Implemented for `V2.29.0` (`TASK-229`, issue `#123` slices 1–2) with exactly the
thirteen declared files changed against base `f128ede`: accepted ADR-0012 and
decisions README index row, `package.json`/`package-lock.json` adding only exact
dev-only `fast-check@5.0.1` plus transitive `pure-rand@8.4.2` closure metadata,
`scripts/lib/check-catalog.mjs`/`test.mjs`/`docs/evals/check-catalog.md`
prerequisites/assertions (parity preserved: 15 checks, 4 profiles, 7
intentional differences), `scripts/lib/release-archive.test.mjs` dev-tool
archive/checkout/consumer-smoke exclusion assertions, frozen
`scripts/lib/fixtures/property-baseline-v1.json` (SHA-256
`3fb2dcebad497292fe68277526d6a72ddb59f4853882d8c7b9aca90e4d71cc4b`),
`scripts/lib/property-baseline.test.mjs`, `scripts/lib/property-invariants.test.mjs`,
`docs/evals/property-testing.md` and this spec. No runtime dependency, package
script, CI workflow, release-archive implementation, production source
behavior/schema/authority/digest/CLI or `docs/README.md` change was made.

- **Human-approved dev-only tooling (ADR-0012):** accepted record and README
  index entry document verified `fast-check@5.0.1` (MIT, Node `>=22.12.0`,
  resolved/integrity/shasum/provenance observed), dev-only `pure-rand@8.4.2`
  closure, runtime/archive exclusion, deterministic seeds/replay/shrinking and
  bounded default/deep budgets (`PERITIA_PROPERTY_DEEP=1`, no new script/CI),
  plus Stryker evaluation-only in SPEC-0206 with no automatic adoption,
  mandatory gate or runtime/archive inclusion and no scanner/SBOM/advisory-clean/
  PKI claim. Runtime dependencies remain exactly `{ "commander": "15.1.0" }`.
- **Frozen baseline and independent oracles:** fixture schema `1`/`property-
  baseline-v1`, 10 invariants with fixed seeds/budgets and 21 manually seeded
  mutants; `property-baseline.test.mjs` (3/3) asserts the frozen fixture hash/
  schema/metadata, package-lock/install metadata and archive/smoke exclusion
  context, and proves every seeded mutant detected/minimized by separately
  implemented independent oracles against production results, with deterministic
  minimization to the frozen minimal witnesses.
- **Bounded fast-check properties:** `property-invariants.test.mjs` (12/12
  default; 12/12 deep) exercises real pure activation/evidence/assurance/store
  functions and the deterministic release-archive verifier with fixed seeds
  20301–20312, explicit independent oracles, non-vacuity branch counters and
  seed/path/counterexample reporting; the control test records a shrinkable
  reproducible minimal counterexample (`"unknown"`) and seed/path replay with
  zero further shrinking. Default suite observed ~726 ms, deep ~2243 ms on one
  host; default/deep budgets asserted from the fixture.
- **Observed model-free gates:** `property-baseline.test.mjs` 3/3;
  `property-invariants.test.mjs` 12/12 default and deep;
  `release-archive.test.mjs` 16/16; `check-catalog.test.mjs` 11/11;
  `node --test scripts/lib/*.test.mjs` 695/695; `npx tsc --noEmit` no errors;
  `npm run --silent boundaries` no violations (159 modules, 515 dependencies);
  docs assurance (6 docs, 0 errors/warnings), capability transparency (6 docs),
  catalog (`15 checks, 4 profiles, 7 intentional differences; 0 errors, 0
  warnings`), check-evidence (6 docs), validate-skills (18 skills) and eval
  check (137 cases: 135 runnable, 2 manual; no findings) clear;
  `spec-check --base HEAD~1` exit 0 with 0 errors (three pre-existing
  `depends_on-asymmetric` warnings for SPEC-0198/SPEC-0200/SPEC-0201 not listing
  SPEC-0203 in `blocks`), `git diff --check` clean, `pdlc preflight` ready, and
  exactly the 13 declared files changed. No push or tag.
- **Limits:** observed on Darwin arm64 Node `v24.22.3`/npm `11.19.1` only;
  property sampling with fixed seeds is not formal/exhaustive proof; no mutation
  score/coverage claim; Stryker is not installed or evaluated (SPEC-0206);
  registry attestations/signatures are metadata observation, not independently
  verified PKI/SBOM/advisory-clean evidence; no paid/model/network draw or Linux/
  Windows run. Full exact commands, counts, seeds/budgets, mutant outcomes,
  exclusion evidence and limits are in
  [`docs/evals/property-testing.md`](../../evals/property-testing.md).
