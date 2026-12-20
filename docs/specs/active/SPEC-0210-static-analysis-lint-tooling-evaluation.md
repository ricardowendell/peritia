---
id: SPEC-0210
title: Static-analysis lint tooling evaluation and adoption decision record
status: ready
priority: high
milestone: V2.30.0
capabilities:
  - pipeline
  - evals
task: TASK-235
profile: spike
created_at: 2026-12-20
updated_at: 2026-12-20
source_docs:
  - backlog/tasks/task-235 - architecture-evaluate-static-analysis-lint-tooling.md
  - 'https://github.com/ricardowendell/peritia/issues/91'
  - 'https://github.com/ricardowendell/peritia/issues/110'
  - docs/evals/architecture-tooling.md
  - docs/evals/architecture-assessment.md
  - docs/analysis/architecture/engineering-assessment.md
  - docs/analysis/architecture/typescript-migration-rules.md
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/decisions/ADR-0012-dev-only-property-and-mutation-testing-tooling.md
  - docs/decisions/ADR-0013-stryker-dev-only-evaluation-pilot.md
  - docs/analysis/architecture/schema-tooling-spike.md
  - docs/evals/schema-tooling.md
  - package.json
  - package-lock.json
  - .github/workflows/skills.yml
  - src/capabilities/evidence/context.ts
depends_on: []
blocks: []
files:
  - docs/analysis/architecture/static-analysis-evaluation.md
  - docs/analysis/architecture/static-analysis-fixtures.json
  - docs/evals/static-analysis-evaluation.md
  - scripts/lib/static-analysis-evaluation.test.mjs
  - docs/specs/active/SPEC-0210-static-analysis-lint-tooling-evaluation.md
tests:
  - node --test scripts/lib/static-analysis-evaluation.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0210-static-analysis-lint-tooling-evaluation.md --base HEAD~1
---

# SPEC-0210: Static-analysis lint tooling evaluation and adoption decision record

> **V2.30.0 bounded read-only evaluation.** Compare Biome, Oxlint, ESLint with
> TypeScript support and the owned `tsc`/review baseline against pre-declared
> measured criteria for Peritia's strict migration rules, using isolated
> temporary installs and a frozen seeded fixture. Deliver an evidence-backed
> decision matrix and recommendation/draft ADR direction only: no repository
> dependency, lockfile, config, package script, CI, policy, source or
> architecture change and no adoption. Any adoption remains a separate
> human-approved decision.

## Purpose

The engineering assessment and V2.29.0 retrospective left convention-only
rules (no explicit `any`/cast escapes/non-null assertions/`@ts-ignore`) as
review-checked, and the earlier `SPEC-0153` probe rejected Biome because of its
default formatting churn. Before any static-analysis tooling is adopted, the
V2.30.0 plan requires a bounded, reproducible evaluation that isolates
lint-only rule value from formatting churn, tests detection on seeded violations
and false positives on the current strict-TypeScript corpus, and records exact
supply-chain metadata and honest limits for a human decision.

## User Outcome

A maintainer can decide from measured evidence whether a dev-only static
analysis tool earns a place: candidate exact versions/licenses/engines/
integrity/provenance/footprint, lint-only rule detection on frozen seeded cases,
false positives and startup cost on the current `src` corpus, a reproducible
matrix with hard constraints and a no-adopt baseline, and a clear recommendation
or draft ADR direction. Nothing in the repository's package, lockfile, CI or
code changes in this slice.

## Scope

- The implementation MUST evaluate at least Biome, Oxlint, ESLint with TypeScript lint support and the owned `tsc`/review baseline against a frozen fixture, verifying each candidate's exact version/license/engines/dependencies/resolved-integrity/provenance/footprint from registry metadata at evaluation time without guessing versions and installing candidates only in isolated OS temporary directories outside the repository.
- The implementation MUST freeze the pre-declared hard constraints, measurable criteria, seeded positive/negative fixture cases (explicit `any`, non-null assertion, `@ts-ignore`/`@ts-expect-error`, unsafe double cast where a candidate supports it, clean baseline), candidate matrix skeleton and command manifest in `docs/analysis/architecture/static-analysis-fixtures.json` with SHA-256 digests of fixture inputs and measured repo baseline files.
- The implementation MUST measure and record, for every candidate and the baseline, seeded-case detection true/false positives and negatives, false-positive findings on the current strict-TypeScript `src/**/*.ts` corpus with counts/examples, lint-only invocation behavior (no auto-fix, no formatting rewrite, no repo-wide churn), deterministic exit semantics, offline-after-install operation, runtime/dev/archive impact, bounded timing samples and license/engines/integrity/provenance observations.
- The implementation MUST state explicit decision criteria before the results (dev-only exact pin possible, Node 24 TypeScript support, acceptable license, offline/scoped install, deterministic lint-only commands, zero or justified false positives, no formatting rewrite requirement, no runtime/archive/CI-weight regression) and apply them to recommend either a qualifying candidate or the no-adopt baseline, with a draft ADR direction and required human approval/adoption preconditions recorded in `docs/analysis/architecture/static-analysis-evaluation.md`.
- The implementation MUST create `docs/evals/static-analysis-evaluation.md` with exact evaluation commands, candidate metadata, measured outputs/counts, #116-style timing samples with host/Node/npm details and limits, and MUST add a model-free `scripts/lib/static-analysis-evaluation.test.mjs` validating fixture schema/digests, matrix/criteria consistency, repo-unchanged facts (no candidate in `package.json`, lockfile, configs, CI/scripts or boundary rules) and referenced files exist without invoking candidates, npx, network or paid/model draws.
- The implementation MUST NOT change production code, tests outside the new evaluation test, dependencies, package.json, package-lock.json, scripts, CI workflows, policy, schemas, skills, accepted ADRs, historical evidence/specs or `docs/README.md`, and MUST NOT adopt/configure/integrate any candidate.
- The implementation MUST NOT edit files outside the declared list or leave temporary installs/fixtures/probes in the repository or user directories.
- The implementation SHOULD explicitly record capabilities a candidate lacks or defers (for example formatting deliberately not adopted, type-aware rules unavailable in the free/fast mode), false-positive sources and stop/refine criteria so the matrix is not reduced to a single tool's marketing feature list.

## Non-Goals

- Out of scope: adopting or vendoring any lint/format tool, adding dev/runtime dependencies or lockfile entries, creating config files, changing package scripts/hooks/CI/policy, a repository-wide formatting or auto-fix rewrite, custom AST scanners, semantic/coverage/mutation/security claims, edits to historical tooling evidence/ADRs, `docs/README.md` edits, tags/pushes, paid/model draws or network use during validation.
- Any follow-up adoption implementation requires a separate human-approved spec and ADR decision.

## Acceptance Criteria

1. Frozen fixture and analysis doc declare criteria/hard constraints/seeded cases and evaluate Biome, Oxlint, ESLint with TypeScript support and the owned baseline using exact metadata verified at evaluation time in isolated temporary directories.
2. Evidence page records exact commands, results/counts, detection/false-positive/timing/provenance/limits and the analysis applies the pre-declared criteria to a truthful recommendation and draft ADR direction with no adoption or repository change.
3. `scripts/lib/static-analysis-evaluation.test.mjs` passes model-free and verifies fixture integrity/consistency, repo-unchanged facts and referenced files without using network/npx/candidates.
4. Only the five declared files change; no dependency/package/lock/config/CI/policy/source/schema/history/docs README edit or paid/model draw.
5. All declared gates pass and spec-check holds.

## Open Questions

- [non-blocking] Q: If the measured criteria identify a qualifying lint tool, should a later human-approved spec and accepted ADR adopt it exact-pinned dev-only with the recorded lint-only config and no repository-wide formatting rewrite?

## Prompt Notes

- **Entities:** A read-only, isolated evaluation of Biome, Oxlint, ESLint with TypeScript support and the owned `tsc`/review baseline against frozen seeded cases and the current strict-TypeScript corpus, with exact verified candidate metadata, a frozen fixture, a measured matrix/decision recommendation and a model-free validation test confirming repository state unchanged.
- **Approach:** Read the declared sources and current config/package/CI facts, freeze criteria/fixture first, measure candidates only in isolated temporary installs and remove them, validate with the new model-free test and declared gates, record exact evidence/results/limits and recommendation without adoption, update spec Results/status and commit locally without push or tag.
- **Norms:** Evidence over opinion; pre-declare criteria; preserve repository state and history; report false positives/unsupported rules and supply-chain provenance limits honestly; distinguish measured results from unverified or excluded claims.
- **Safeguards:** Never edit files outside the declared list, add/adopt dependencies or config/package/lock/CI/policy/source changes, use network or paid/model draws at validation time, fabricate results/clean-scan claims, leave temp installs behind, rewrite provenance or push/tag; stop and report a blocker rather than bypassing a hard constraint.
