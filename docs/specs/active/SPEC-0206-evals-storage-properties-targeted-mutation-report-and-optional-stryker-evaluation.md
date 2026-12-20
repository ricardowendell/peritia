---
id: SPEC-0206
title: Storage properties, targeted mutation report and optional Stryker evaluation
status: implemented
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

## Results

Implemented model-free in the `SPEC-0206` worktree on base commit `1967e90`
(merged V2.29 slices `0197`–`0204`; host macOS arm64 `Darwin 27.2.0`, Node
`v24.22.3`, npm `11.19.1`, Git `2.56.1`, pinned `typescript@7.0.2`,
`fast-check@5.0.1`, evaluation-only `@stryker-mutator/core@10.2.0`, runtime
`commander@15.1.0` unchanged). Exactly the 14 declared files changed; no
runtime behavior/schema/storage/format/authority/CLI change, no new package
script/CI job/mandatory gate/runtime dependency, no `docs/README.md` edit, no
global/real-project mutation, no paid/model/network runtime draw, no push/tag.

- **Storage properties (`scripts/lib/property-storage.test.mjs`):** 10/10 tests
  pass default and deep (`PERITIA_PROPERTY_DEEP=1`), deterministic bounded
  fast-check over the real migrated adapter exports (`evidence-store-io.mjs`)
  and evidence contract wrapper with isolated OS-temp fixtures/cleanup and
  non-vacuity counters. Six properties use seeds `20401`–`20406` with runs
  `16/80`, `16/80`, `16/80`, `12/60`, `16/80`, `14/70` (default/deep) and
  reused budgets `30000/120000` ms: same-ID idempotence/conflict, corrupt/
  missing/truncated/tamper refusal, bounded read/list + path/symlink
  containment, direct-vs-stored equivalence/no trust uplift, invalid/
  unsupported version/layout refusal, and cleanup dry-run/approval/stale-plan/
  protection with cleanup/no repo-global writes. The shrink/replay control
  (seed `20412`, path `0:0:0:0`) records byte-identical failure, shrunk
  counterexample `{"payload":{},"tag":"a"}` and `Shrunk 0 time(s)` replay;
  default observed ~2.3–3.0 s, deep ~11.5 s.
- **Targeted mutation fixture/report
  (`scripts/lib/fixtures/mutation-seeds-v1.json`,
  `scripts/lib/targeted-mutation.test.mjs`,
  `docs/evals/targeted-mutation.md`):** 25 chosen seeds cover all required
  critical categories with independently implemented oracles and deterministic
  expected/actual results: 22 detected, 1 explicit equivalent survivor
  (`eligibility.ts:227` dead results fallback after structural validation,
  observed in the committed repository pilot range) and 2 explicit excluded
  survivors (`store.ts:1188` invalid-limit `truncated` flag and `store.ts:1190`
  non-authoritative detail text, observed in the isolated `store.ts` feasibility
  run); no silent survivor and no global threshold/score. The frozen SPEC-0203 baseline (`property-baseline-v1.json`
  SHA-256 `3fb2dcebad497292fe68277526d6a72ddb59f4853882d8c7b9aca90e4d71cc4b`,
  21 mutant IDs) is reused by reference/verified, not duplicated.
- **Optional Stryker evaluation (performed, evaluation-only):** verified
  `@stryker-mutator/core@10.2.0` metadata/license/engines/integrity/provenance
  (Apache-2.0, Node `>=22.0.0`, resolved/integrity match lock, SLSA v1
  attestation/signature observed not independently verified, no
  scanner/SBOM/PKI claim), 187 added dev-only lock entries = 161 unique package
  names / 166 unique `name@version` pairs / 28 nested entries (all `dev: true`,
  no missing license/integrity; licenses sum 187: MIT 158, Apache-2.0 14, ISC 9,
  BSD-3-Clause 3, BlueOak-1.0.0 1, 0BSD 1, CC-BY-4.0 1; nested dev-only
  `commander@14.0.3`, root runtime `commander@15.1.0` unchanged), and Node 24
  native TypeScript +
  `node:test` execution through Stryker's built-in `command` runner (no
  dedicated node:test runner; one synthetic test result, no per-test coverage/
  filtering; range-targeted to avoid source-purity instrumentation conflict
  without weakening tests). Accepted evaluation-only `ADR-0013` (no automatic
  adoption/mandatory gate/score threshold/runtime/archive inclusion), decisions
  README row, exact dev-only pin + lock closure, `TOOL_PREREQUISITES`/catalog
  tests/docs and `stryker.config.json` bounded to
  `src/capabilities/evidence/eligibility.ts:178:1-353:1` with
  `node --test scripts/lib/evidence-contract.test.mjs`,
  `coverageAnalysis:"off"`, `concurrency:1`, `timeoutMS:5000`,
  `timeoutFactor:1.5`, `thresholds.break:null`; repository pilot observed
  exit 0, 159 mutants: 83 killed, 76 survived, 0 timeout, 0 error (~19 s
  internal / ~21 s wall), raw counts only (no score/coverage/security claim).
  `release-archive.test.mjs` asserts Stryker/closure/config exclusion from
  archive, runtime checkout and clean-consumer smoke. Isolated feasibility runs
  also observed `store.ts:1174-1214` 58 mutants/38 killed/20 survived (~7 s)
  and `eligibility.ts:90-240` 157 mutants/100 killed/57 survived (~17 s).
- **Observed model-free gates (all exit 0):**
  `node --test scripts/lib/property-storage.test.mjs` (10/10 default;
  `PERITIA_PROPERTY_DEEP=1` 10/10), `node --test
  scripts/lib/targeted-mutation.test.mjs` (4/4),
  `node --test scripts/lib/evidence-store-io.test.mjs` (19/19),
  `node --test scripts/lib/evidence-adapter.test.mjs` (3/3),
  `node --test scripts/lib/release-archive.test.mjs` (16/16),
  `node --test scripts/lib/check-catalog.test.mjs` (11/11),
  `node --test scripts/lib/*.test.mjs` (719/719, `duration_ms 85567.792917`),
  `npx tsc --noEmit` (no errors), `npm run --silent boundaries` (162 modules,
  524 dependencies, no violations), `node scripts/check-docs-assurance.mjs`
  (7 documents, 2 SVG diagrams, 7 Mermaid blocks, 0 errors/0 warnings),
  `node scripts/check-capability-transparency.mjs` (6 documents),
  `node scripts/check-catalog.mjs` (15 checks, 4 profiles, 7 intentional
  differences, 0 errors/0 warnings), `node scripts/check-evidence.mjs` (6
  documents, 0 errors/0 warnings), `node scripts/validate-skills.mjs --root
  skills` (18 SKILL.md all clear), `node scripts/eval.mjs check --root skills`
  (137 cases: 135 runnable, 2 manual; no findings), `git diff --check` clean
  (`HEAD~1..HEAD`), and this spec's `spec-check --spec ... --base HEAD~1`
  (exit 0; 0 errors; 3 pre-existing `depends_on-asymmetric` warnings for
  SPEC-0202/SPEC-0203/SPEC-0204 not listing SPEC-0206 in `blocks`; diff is
  exactly the 14 declared files). Worktree clean after the local commit. No
  push or tag.
- **Limits:** single macOS arm64/Node `v24.22.3` host; no Linux/Windows, CI,
  external consumer, registry re-download, independent signature/SLSA/legal
  review or paid/model/network draw; property sampling and bounded mutation
  are not exhaustive proof/formal verification; no global mutation score,
  coverage, performance or security claim; Stryker command-runner coverage is
  coarse and 76 pilot survivors were not all individually classified; baseline
  fixture/historical provenance and `docs/README.md` were not rewritten.

## Prompt Notes

- **Entities:** Storage/evidence adapters are covered by deterministic bounded fast-check properties and manual seeded-mutant controls with a machine-readable seed fixture and targeted survivor/exclusion report per critical predicate; every chosen seed is detected or explicitly justified as equivalent/excluded. An optional bounded Stryker evaluation is either completed with exact pinned dev-only metadata/config/docs/tests and honest results (no automatic adoption/required gate/runtime/archive inclusion) or explicitly blocked with evidence when hard constraints fail; no production semantics change.
- **Approach:** Read the declared source docs and current implementation, implement only this bounded slice, validate with isolated model-free fixtures and the declared gates, record exact evidence/results/limits, update this spec's Results and `status: implemented`, and commit locally without push or tag.
- **Norms:** Evidence over opinion; preserve compatibility, wire/digest/schema/authority/behavior contracts and existing tests; isolate temp fixtures, clean up, no global/real-project mutation, and distinguish observed from unverified claims.
- **Safeguards:** Never edit files outside the 14 declared files, change unapproved behavior/dependencies/policy/authority/CI, weaken tests, fabricate results/coverage/security claims, rewrite historical provenance, mutate global state or push/tag; stop and report a blocker rather than bypassing a hard constraint.
