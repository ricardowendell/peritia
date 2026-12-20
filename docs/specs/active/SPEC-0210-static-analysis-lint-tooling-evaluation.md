---
id: SPEC-0210
title: Static-analysis lint tooling evaluation and adoption decision record
status: implemented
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

## Results

Implemented bounded read-only evaluation for `V2.30.0` (TASK-235 / #91 / #110) in
exactly the five declared files. No candidate was adopted, configured or integrated;
no repository dependency/package/lockfile/config/CI/policy/source/history edit, no
tag/push and no paid/model draw occurred.

- **Frozen fixture:** `docs/analysis/architecture/static-analysis-fixtures.json`
  (SHA-256 `242f5e9ef61b4f76d251615e90544c1d9f7920f8d4516e2e60f034bb6dcf29c4`)
  freezes HC-1–HC-6, DC-1–DC-9, seven seeded cases (explicit-any, non-null-assertion,
  ts-ignore, ts-expect-error, unsafe-double-cast, clean-baseline, type-error-control)
  with source digests, exact candidate/rule manifest, 12 frozen evaluation-baseline
  repo input digests and the evaluation-baseline 38-file `src/**/*.ts` corpus
  digests/aggregate (`a0267718bd87e208b840369c0ccda784531d08e3350906c731b06d5eef97c1cf`) at
  `d5a10f6`, plus observed matrix/decision recorded after measurement.
- **Evaluation evidence:** `docs/evals/static-analysis-evaluation.md` records exact
  provisioning/metadata commands, candidate versions/licenses/engines/integrity/
  shasum/provenance/footprint, isolated temp dirs and cleanup, seeded/corpus results,
  lint-only/no-write/determinism/offline-exit checks, 7-sample timing raw data and
  limits. Analysis/recommendation/draft ADR direction (not written/accepted) is
  `docs/analysis/architecture/static-analysis-evaluation.md`.
- **Metadata (registry verified 2026-12-20, Node v24.22.3/npm 11.19.1, public npm no
  auth):** `@biomejs/biome@2.6.11` (MIT OR Apache-2.0, node >=14.21.3);
  `oxlint@1.98.0` (MIT, node ^20.19.0 || >=22.12.0); `oxlint-tsgolint@7.1.2000`
  (MIT, optional type-aware engine); `eslint@10.17.0` (MIT, node >=24 support);
  `typescript-eslint@8.76.0` (MIT, peer `typescript >=4.8.4 <6.1.0`, excluding
  repo `typescript@7.0.2`; temp harness pinned `typescript@6.0.3`). Each was
  installed exact-pinned with `--ignore-scripts --no-audit --no-fund --save-exact`
  in isolated OS temp dirs outside the repo; locks/closures had 0 missing license/
  integrity entries, 0 install-script entries, 0 npm-audit findings (metadata only);
  all temp work removed.
- **Seeded detection (5 escape categories; clean/type-error controls 0 for every
  candidate):** Biome 4/5 (misses `@ts-expect-error`; unsafe cast only nursery,
  2 diagnostics on double cast); Oxlint fast 4/5 (misses unsafe double cast without
  type-aware engine); Oxlint type-aware **5/5**; ESLint non-type-aware 4/5 (misses
  unsafe double cast); ESLint type-aware **5/5**; baseline `tsc@7.0.2` 0/5 automated
  (manual review convention 5/5; tsc caught only type-error-control TS2322).
- **Corpus (`src/**/*.ts`, 38 files):** baseline tsc exit 0/0 findings; Oxlint fast
  and non-type-aware ESLint 0 findings; Oxlint type-aware and type-aware ESLint 84
  identical `no-unsafe-type-assertion` findings in 12 files (pre-existing narrowing
  assertions, genuine convention violations needing triage, not clean-control false
  positives); Biome 122 `nursery/noUnsafeTypeAssertion` findings in 12 files (38
  beyond narrowing incl. 6 annotation-like noisy findings). Lint-only commands made
  no writes (all copy/repo hashes unchanged; Biome summary `changed:0`); separate
  read-only `biome check` reported 9 format diagnostics; no `--write`/`--fix` used.
  Repeat runs had identical normalized diagnostics; post-install sandboxed offline
  runs matched online counts/exits; timings (7 fresh samples/scenario) recorded in
  evidence (corpus medians: baseline tsc 131.949 ms, Biome 60.368 ms, Oxlint fast
  46.213 ms, Oxlint type-aware 107.855 ms, ESLint 693.978 ms, ESLint type-aware
  939.120 ms; single host, no p95/threshold claim).
- **Decision:** Applying pre-declared DC-1–DC-9, **`oxlint-typeaware`
  (`oxlint@1.98.0` + exact `oxlint-tsgolint@7.1.2000` dev-only) is the only
  qualifying candidate**; Biome fails DC-6/DC-9 (no `@ts-expect-error`, nursery/
  noisy assertion rule), fast Oxlint and non-type-aware ESLint fail DC-9, both ESLint
  arms fail DC-2 (typescript-eslint peer excludes TS 7.0.2). No adoption occurs;
  no-adopt baseline remains fallback; adoption requires a separate human-approved
  spec/ADR, exact pins, lint-only no-formatter/no-autofix config, runtime/archive
  exclusion and triage of the 84 pre-existing corpus findings before any gate.
- **Model-free validation:** `scripts/lib/static-analysis-evaluation.test.mjs`
  checks fixture schema/internal digests, frozen baseline record consistency and
  referenced path existence, exact pins/metadata/provisioning/closure completeness
  and cleanup, criteria/matrix/decision consistency, referenced docs and live
  repo-unchanged/no-candidate-adoption facts without invoking candidates, npx,
  network or model/paid draws.
- **Verification (exact commands/results on this commit tree):**
  `node --test scripts/lib/static-analysis-evaluation.test.mjs` → exit 0, tests 6,
  pass 6, fail 0 (duration_ms 47.37 first run; 67.03 post-commit rerun). `node --test scripts/lib/*.test.mjs` → exit 0,
  tests 729, pass 729, fail 0 (duration_ms 77406.97). `node --test
  scripts/lib/evals/*.test.mjs` → exit 0, tests 575, pass 575, fail 0 (duration_ms
  9304.37). `node --test skills/bootstrap-project-harness/scripts/*.test.mjs` →
  exit 0, 90/90 pass, 0 fail (duration_ms 1257.78). `npx tsc --noEmit` → exit 0.
  `npm run --silent boundaries` → exit 0, 162 modules / 524 dependencies, no
  violations. `node scripts/check-docs-assurance.mjs` → exit 0, 7 documents, 2 SVG
  diagrams, 7 Mermaid blocks, 3 external links advisory; 0 errors/warnings.
  `node scripts/check-capability-transparency.mjs` → exit 0, 6 documents.
  `node scripts/check-catalog.mjs` → exit 0, 15 checks, 4 profiles, 7 intentional
  differences, 0 errors/warnings. `node scripts/check-evidence.mjs` → exit 0,
  6 documents, 0 errors/warnings (local store; detector cf2e2e319d975a5b).
  `node scripts/validate-skills.mjs --root skills` → exit 0, 18 SKILL.md, all
  clear. `node scripts/eval.mjs check --root skills` → exit 0, parsed 137 cases
  (135 runnable, 2 manual), 135 fixtures staged, no findings (existing
  unverified-target warnings). Pipeline `lint` → exit 0 (wall 3.39 s); pipeline
  `selftest` → exit 0 (wall 1:34.64; includes eval check, 575 evals tests, 729 lib
  tests, 90 bootstrap tests, sensor parity 2/2, check-evidence). `git diff --check`
  → exit 0. Only the five declared files changed; worktree clean after commit.
- **Post-merge compatibility amendment (SPEC-0210 follow-up commit):** the
  evaluation baseline was frozen at `d5a10f6`; after SPEC-0207 (Wave 1 peer)
  merged and changed package/check-catalog/workflow/hook/migration docs and added
  `src/kernel/contracts/markdown.test.ts`, the validation test was scoped to
  fixture record integrity, path existence and live no-candidate-adoption facts
  rather than current-tree byte equality, and docs/evidence wording was scoped to
  the evaluation baseline. No candidate adoption, dependency/config/source change
  or evaluation result changed.
- **Limits:** single macOS 27.2.1 arm64 / Apple M4 Max host, Node v24.22.3, 7 timing
  samples/scenario (no p95/memory/portable claim), registry metadata/audit observed
  at one time without signing/PKI/SBOM verification, no Linux/Windows local run,
  84 corpus findings are pre-existing convention violations not measured production
  false-positive rates, type-aware ESLint uses temp TypeScript 6.0.3 because of its
  peer range, and no adoption/behavioural/paid/model claim is made.
