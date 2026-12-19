---
id: SPEC-0206
title: Storage properties, targeted mutation report and optional Stryker evaluation
status: ready
priority: high
milestone: V2.29.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-232
profile: feature
created_at: 2026-12-19
updated_at: 2026-12-19
source_docs:
  - backlog/tasks/task-232 - evals-storage-properties-targeted-mutation-report-and-optional-Stryker-evaluation.md
  - 'https://github.com/ricardowendell/peritia/issues/123'
  - docs/decisions/ADR-0012-dev-only-property-and-mutation-testing-tooling.md
  - docs/specs/active/SPEC-0202-evidence-review-collector-and-store-io-typed-adapters.md
  - docs/specs/active/SPEC-0203-evals-property-based-invariants-fast-check-and-seeded-mutation-baseline.md
  - docs/evals/evidence-store.md
  - docs/evals/evidence-adapter-migration.md
  - docs/evals/property-testing.md
  - docs/evals/quality-baselines.md
  - docs/evals/check-catalog.md
  - scripts/lib/evidence-store-io.mjs
  - scripts/lib/evidence-store-io.test.mjs
  - scripts/lib/property-invariants.test.mjs
  - scripts/lib/fixtures/property-baseline-v1.json
  - scripts/lib/check-catalog.mjs
  - scripts/lib/check-catalog.test.mjs
  - scripts/lib/release-archive.test.mjs
  - package.json
  - package-lock.json
depends_on:
  - SPEC-0202-evidence-review-collector-and-store-io-typed-adapters
  - SPEC-0203-evals-property-based-invariants-fast-check-and-seeded-mutation-baseline
  - SPEC-0204-architecture-minimal-d3-d4-d5-d6-d8-diagram-and-architecture-refresh
blocks: []
files:
  - scripts/lib/property-storage.test.mjs
  - scripts/lib/fixtures/mutation-seeds-v1.json
  - scripts/lib/targeted-mutation.test.mjs
  - docs/evals/targeted-mutation.md
  - docs/specs/active/SPEC-0206-evals-storage-properties-targeted-mutation-report-and-optional-stryker-evaluation.md
  - docs/decisions/ADR-0013-stryker-dev-only-evaluation-pilot.md
  - docs/decisions/README.md
  - package.json
  - package-lock.json
  - scripts/lib/check-catalog.mjs
  - scripts/lib/check-catalog.test.mjs
  - docs/evals/check-catalog.md
  - stryker.config.json
  - scripts/lib/release-archive.test.mjs
tests:
  - node --test scripts/lib/property-storage.test.mjs
  - node --test scripts/lib/targeted-mutation.test.mjs
  - node --test scripts/lib/evidence-store-io.test.mjs
  - node --test scripts/lib/evidence-adapter.test.mjs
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
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0206-evals-storage-properties-targeted-mutation-report-and-optional-stryker-evaluation.md --base HEAD~1
---

# SPEC-0206: Storage properties, targeted mutation report and optional Stryker evaluation

> **V2.29.0 bounded slice.** Deliver #123 slice 3: extend deterministic property tests to migrated storage/evidence adapters, add manual seeded-mutation controls and a targeted survivor/exclusion report per critical predicate, and optionally evaluate exact-pinned Stryker 10.2.0 dev-only only if Node 24 TS/node:test support, metadata/license/engines/integrity/provenance and bounded time budget verify. No automatic adoption/mandatory gate, no runtime/archive inclusion, no schema/authority behavior change, no paid draw.

## Purpose

After property baseline (#123 slices 1-2) and migrated storage/collector adapters (#121 C2), properties must cover storage semantics and mutation testing must report actual survivor/exclusion evidence per critical predicate rather than a global score. #123 slice 3 requires extending property tests to storage, seeding manual mutants with independent oracles, and optionally evaluating pinned Stryker if it supports native Node 24 TypeScript/node:test within a bounded budget; any adoption remains a separate human decision. This slice records honest mutation results/limits and does not add a mandatory mutation gate.

## User Outcome

Storage/evidence adapters are covered by deterministic bounded fast-check properties and manual seeded-mutant controls with a machine-readable seed fixture and targeted survivor/exclusion report per critical predicate; every chosen seed is detected or explicitly justified as equivalent/excluded. An optional bounded Stryker evaluation is either completed with exact pinned dev-only metadata/config/docs/tests and honest results (no automatic adoption/required gate/runtime/archive inclusion) or explicitly blocked with evidence when hard constraints fail; no production semantics change.

## Scope

- The implementation MUST add `scripts/lib/property-storage.test.mjs` with deterministic bounded fast-check properties over the migrated storage/evidence adapters covering identical same-ID idempotence, same-ID different-content conflict rejection, corrupt/missing/truncated/tamper never trusted, bounded read/list/truncation and path/containment/symlink safety, direct-vs-stored equivalence/no authority uplift, invalid/unsupported versions/layouts refused and cleanup/no repo-global writes with reproducible seeds/replay/shrinking and no vacuous assertions.
- The implementation MUST add `scripts/lib/fixtures/mutation-seeds-v1.json` and `scripts/lib/targeted-mutation.test.mjs` implementing manual seeded-mutant controls/independent oracles for critical predicates (authorization/required evidence/gate monotonicity/stale or forged acceptance/recovery/restoration/unmanaged overwrite/lock-or-store conflict/corruption/truncation/profile visibility/archive tamper) and reporting per-predicate survivors/exclusions/equivalence justifications without a global threshold or weakening existing tests.
- The implementation MUST create `docs/evals/targeted-mutation.md` recording exact model-free commands/results/counts, fast-check seeds/budgets/counterexamples for storage properties, each seeded mutant target/expected-detection/actual-detection/survivor-or-exclusion rationale, stop/refine criteria and honest limits (no global mutation score/coverage/security claim).
- The implementation MUST evaluate optional `@stryker-mutator/core@10.2.0` dev-only only after verifying Node 24 native TypeScript/node:test support, license/engines/integrity/provenance and bounded time budget: if constraints pass and a bounded targeted pilot is feasible, record accepted `ADR-0013` (evaluation-only, no automatic adoption/mandatory gate), add exact dev-only pin/lock/check-catalog/docs/`stryker.config.json` and archive-exclusion test, run a bounded pilot and report results/limits/survivors; if any hard constraint/budget fails, do not add the dependency and record the blocker/evidence honestly.
- The implementation MUST NOT otherwise change runtime dependencies/archive content/required scripts/CI jobs/mandatory gates, schema/storage format/authority/CLI behavior or production code, and MUST NOT modify files outside the declared files/optional Stryker files when the pilot is not performed.
- The implementation SHOULD reuse the previously frozen property baseline/invariants and existing evidence store fixtures, keep the targeted mutation report honest about equivalent mutants/exclusions and sealed/opaque branches, and explicitly state that no adoption/mutation threshold/security guarantee is claimed.

## Non-Goals

- Out of scope: code/runtime changes beyond the declared files, new policy or authority layers, unapproved dependencies or package scripts/CI/bundler, schema/storage/format/authority/CLI behavior changes, D4/D6/D7/D8/D9/D10/D11 publication unless explicitly declared, historical evidence/spec/ADR/run rewrites, `docs/README.md` edits, global/real-project mutation, paid/model/network runtime draws or tags.
- Deferred items named in the slice scope remain queued for later approved specs and carry no approval in this spec.

## Acceptance Criteria

1. Storage/evidence property suite passes deterministically with meaningful independent oracles covering idempotence/conflict/corruption/missing/truncation/tamper/cleanup and no repo/global writes.
2. Manual seeded-mutation fixture/test detects or explicitly justifies every chosen seed and targeted report records per-predicate survivors/exclusions/limits without global threshold or test weakening.
3. Optional Stryker evaluation is either executed with verified exact dev-only pin/metadata/license/integrity/provenance, bounded pilot results, no automatic adoption/mandatory gate/runtime/archive inclusion and truthful docs/tests, or honestly blocked with hard-constraint evidence and no package change.
4. Evidence page records exact commands/results/counts/seeds/survivors/exclusions/limits and no fabricated mutation score/coverage/security claim.
5. Only the declared files (and only optional Stryker files when actually performed) change; all declared gates pass and spec-check holds with no behavior/authority/format change.

## Open Questions

None.

## Prompt Notes

- **Entities:** Storage/evidence adapters are covered by deterministic bounded fast-check properties and manual seeded-mutant controls with a machine-readable seed fixture and targeted survivor/exclusion report per critical predicate; every chosen seed is detected or explicitly justified as equivalent/excluded. An optional bounded Stryker evaluation is either completed with exact pinned dev-only metadata/config/docs/tests and honest results (no automatic adoption/required gate/runtime/archive inclusion) or explicitly blocked with evidence when hard constraints fail; no production semantics change.
- **Approach:** Read the declared source docs and current implementation, implement only this bounded slice, validate with isolated model-free fixtures and the declared gates, record exact evidence/results/limits, update this spec's Results and `status: implemented`, and commit locally without push or tag.
- **Norms:** Evidence over opinion; preserve compatibility, wire/digest/schema/authority/behavior contracts and existing tests; isolate temp fixtures, clean up, no global/real-project mutation, and distinguish observed from unverified claims.
- **Safeguards:** Never edit files outside the 14 declared files, change unapproved behavior/dependencies/policy/authority/CI, weaken tests, fabricate results/coverage/security claims, rewrite historical provenance, mutate global state or push/tag; stop and report a blocker rather than bypassing a hard constraint.
