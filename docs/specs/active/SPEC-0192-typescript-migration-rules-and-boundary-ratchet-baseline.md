---
id: SPEC-0192
title: TypeScript migration rules and boundary/type-ratchet baseline
status: implemented
priority: high
milestone: V2.28.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-218
profile: feature
created_at: 2026-12-19
updated_at: 2026-12-19
source_docs:
  - backlog/tasks/task-218 - architecture-TypeScript-migration-rules-and-boundary-ratchet-baseline.md
  - https://github.com/ricardowendell/peritia/issues/91
  - https://github.com/ricardowendell/peritia/issues/112
  - https://github.com/ricardowendell/peritia/issues/122
  - https://github.com/ricardowendell/peritia/issues/120
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/architecture.md
  - CONTRIBUTING.md
  - tsconfig.json
  - package.json
  - .dependency-cruiser.mjs
  - .github/workflows/skills.yml
  - scripts/lib/check-catalog.mjs
  - docs/evals/architecture-core.md
  - docs/evals/architecture-tooling.md
  - docs/evals/architecture-boundaries.md
  - docs/evals/architecture-assurance.md
  - docs/evals/architecture-kernel.md
depends_on: []
blocks:
  - SPEC-0194-cli-contract-inventory-and-commander-runtime-dependency-decision
  - SPEC-0195-commander-cli-pilot-and-self-contained-archive-distribution
  - SPEC-0196-architecture-engineering-assessment-quality-attributes-and-staged-roadmap
files:
  - docs/analysis/architecture/typescript-migration-rules.md
  - scripts/lib/typescript-migration-rules.test.mjs
  - docs/evals/typescript-migration-rules.md
  - docs/architecture.md
  - CONTRIBUTING.md
  - docs/specs/active/SPEC-0192-typescript-migration-rules-and-boundary-ratchet-baseline.md
tests:
  - node --test scripts/lib/typescript-migration-rules.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0192-typescript-migration-rules-and-boundary-ratchet-baseline.md --base HEAD~1
---

# SPEC-0192: TypeScript migration rules and boundary/type-ratchet baseline

> **V2.28.0 #91 P0 ARCH2 first bounded slice; foundation rules for #120/#122/#112.**
> Establishes the written migration rules, maintained-vs-exception inventory and
> model-free executable rule baseline without converting legacy `.mjs`, adding
> dependencies/lint tooling, creating a gate or changing production behavior.
> `typecheck` and the dependency-cruiser boundary gate already exist and stay
> mandatory; this slice makes the migration policy explicit and testable.

## Purpose

The repository mixes 11 maintained strict-TypeScript modules under `src/` with
legacy `.mjs` entry points, compatibility wrappers, portable skill helpers,
frozen eval corpora/fixtures and explicit boundary debt. ADR-0007/0008 set the
direction, but future contributors and migration workers need one precise
record of what is typed by default, what is an allowed exception, where new
code belongs, how tests/typecheck/native Node 24 execution work, which escapes
are prohibited for new typed code and how the boundary gate enforces kernel,
cycle, eval-lab and portable-skill rules. This slice records and verifies that
foundation before #120/#122 migrate any code.

## User Outcome

A contributor or worker can open one analysis document and know exactly how to
add or migrate TypeScript code: where it lives, which `tsconfig`/Node 24 native
execution/test rules apply, what wrapper/parity evidence is required, which
legacy/frozen/portable exceptions remain, and what will fail automatically
versus what remains review judgement. Model-free fixtures prove that the strict
typecheck and boundary configuration accept valid typed code and reject invalid
TypeScript/boundary cases, while current legacy exceptions stay explicit.
`CONTRIBUTING.md` and `docs/architecture.md` link the rules without adding a
second policy layer. No production `.mjs` file, dependency, lockfile, package
script, CI workflow or schema changes.

## Scope

- **F0 — inventory and baseline
  (`docs/analysis/architecture/typescript-migration-rules.md`).**
  - Record reproducible counts/commands and classification for maintained
    code as of the activation baseline: typed strict-TS modules under
    `src/` (11 modules at baseline; confirm actual list/count with `rg --files`
    and command results), top-level legacy `.mjs` CLIs, non-test `scripts/lib`
    modules, test modules, compatibility wrappers/legacy entry paths, portable
    `skills/*/scripts/` helpers, frozen eval corpus/fixtures (`evals/`, fixtures,
    historical evidence/runs) and generated/template surfaces.
  - Record the existing executable gates and their ownership: `npm run
    typecheck` (`tsc --noEmit`) in `.github/workflows/skills.yml` and the check
    catalog; `npm run boundaries` dependency-cruiser rules (kernel purity/
    inward-only, no cycles, domain-no-eval-lab, skill self-containment,
    repo-runtime-no-skills, explicit debt edges with removal notes); native Node
    24 `.ts` execution (no build/bundler); current strict compiler flags
    (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
    `erasableSyntaxOnly`, `noImplicitOverride`, `noFallthroughCasesInSwitch`,
    `verbatimModuleSyntax`, NodeNext, `noEmit`) and current `include`
    (`src/**/*.ts`). Verify facts from files; do not rely on stale issue text.
  - Classify known debt/exceptions explicitly (current domain->eval-lab edges,
    reverse implementation-receipt -> bootstrap-operational import if still
    present, legacy `.mjs` maintained modules, frozen/historical fixtures,
    portable skill helpers that must stay self-contained) with owner/reason/
    removal condition. Record the existing SPEC-0153 Biome/lint-format decision
    (deferred/no dependency) as still in force; no formatting rewrite.

- **F1 — normative migration rules and architecture/contributor links
  (`docs/analysis/architecture/typescript-migration-rules.md`,
  `docs/architecture.md`, `CONTRIBUTING.md`).**
  - Rules to write:
    * **Default:** new shared domain logic, shared effect adapters with real
      reuse and CLI command definitions use strict Node 24 native erasable
      TypeScript under the existing capability/domain layout (`src/capabilities/
      <capability>/`, `src/adapters/` only when justified, `src/cli/` only when
      CLI dispatch grows) with no bundler/build step/second runtime.
    * **Incremental migration:** when touching an existing legacy `.mjs` slice,
      migrate one coherent capability slice behind its legacy path (thin
      wrapper/export parity) or record why migration is deferred; never
      bulk-convert files or change behavior and typing in the same step; keep
      outputs/exits/JSON/digests/standalone-skill behavior identical and compare
      old/new before merge per ADR-0007 protocol.
    * **Type/exception discipline:** no new unchecked `any`, blanket
      `@ts-ignore`/`@ts-expect-error`, non-null assertion or `as` escape hatch in
      new typed production code; validate unknown/untrusted data at explicit
      boundaries; explicit discriminated states/unknown values; type-only
      imports and erasable syntax only; test fixtures may remain `.mjs` unless
      migrated intentionally. Existing legacy files/tests are exceptions, not
      precedent; do not sweep them.
    * **Tests and discovery:** typed modules have model-free `node:test`
      coverage; document where `.mjs` vs typed tests live and how
      `scripts/lib/*.test.mjs` / `src/**/*.ts` config discovery behaves today;
      do not claim `.ts` tests are discovered unless actually wired; any future
      typed test path requires a separate approved change to scripts/CI/catalog.
    * **Boundaries/purity:** preserve kernel inward-only/no-effect rules, no
      domain imports from `scripts/lib/evals/*`, no repo imports from portable
      skills, explicit effect adapters, no cycles; CLI-only library imports
      (after #122 ADR) and pure/domain effects remain review-checked until the
      gate covers them; do not create bespoke AST scanners/frameworks.
    * **Exceptions and progression:** explicit taxonomy (legacy maintained
      `.mjs`, compatibility wrapper, portable skill, frozen corpus/fixture,
      generated/template), required reason/owner/exit; no arbitrary coverage or
      line quotas; quality ratchets only with measured baseline and human
      approval; property/mutation (#123), Biome/lint-format and broader test
      coverage remain separate deferred decisions.
  - Replace/accelerate `docs/architecture.md` rule text minimally so it states
    these precise rules and links the analysis; update `CONTRIBUTING.md` with a
    concise contributor-facing migration/TS subsection and links; no new policy
    layer/agent rules or invented commands.

- **F2 — executable guardrail fixtures/test and evidence
  (`scripts/lib/typescript-migration-rules.test.mjs`,
  `docs/evals/typescript-migration-rules.md`).**
  - Add a model-free `node:test` guardrail file that verifies and demonstrates
    the baseline (temporary fixtures only, cleanup, never edits the repo):
    * repository tsconfig retains the strict/erasable/NodeNext/noEmit flags and
      includes the migrated `src/**/*.ts` set; the current typed module list is
      discovered; CI (`skills.yml`) and check-catalog require `typecheck` and
      boundaries; dependency-cruiser contains the kernel/eval-lab/cycle/skill/
      explicit-debt rules (assert structural configuration, not brittle prose).
    * **positive/negative TypeScript fixture:** using the repository's pinned
      local TypeScript (no npx/network) in a temp dir/config, a valid strict
      erasable TS fixture passes and an invalid type/`any`-forbidden-by-rule or
      syntax fixture fails typecheck as expected; exercise Node 24 native `.ts`
      execution/import for the valid fixture (no build step) and clean up.
      Keep this bounded/fast and deterministic; if a specific negative cannot
      be represented purely by `tsc` (e.g. review-only convention), clearly
      mark it review-only instead of faking an automated failure.
    * **boundary positive/negative fixture:** prove the existing dependency-
      cruiser gate/rule configuration accepts a valid pure/kernel import shape
      and rejects/forbids a new forbidden effect/eval-lab/cycle/skill reverse
      import shape using the pinned local tool/config on temp fixtures, or, if
      invoking the full tool on fixtures is impractical, a deterministic parsed
      rule-contract assertion plus documented limitation; never claim a new
      custom analyzer or gate was added. Preserve current gate behavior and
      existing explicit exceptions; no new CI/policy entry without approval.
    * explicit exception inventory assertions match the actual config/files
      (no stale debt claim); assert no production file/dependency/lockfile/
      package-script/CI change is required by the test.
  - Evidence page records exact commands/results/limits/counts, fixture
    positive/negative outcomes, current gate coverage vs review-only rules,
    observed-vs-unverified limits (no external participant, no Linux/Windows
    unless observed, no coverage/mutation/Biome adoption claim), and confirms no
    production migration/dependency/policy change.

## Non-Goals

- No bulk or opportunistic `.mjs` -> `.ts` conversion; no changes to
  `src/capabilities/**`, `src/kernel/**`, `scripts/**`, `bin/**`, skills,
  contracts, schemas or existing tests in this slice.
- No new dependency/devDependency, lockfile/package-script/CI workflow/catalog
  entry/policy/agent change, no Biome/ESLint/Prettier adoption or formatting
  pass, no arbitrary coverage/line/type-percentage quota.
- No custom AST scanner/new analyzer/threshold framework; reuse existing
  `tsc`, dependency-cruiser, Node 24 native TS and node:test. No change to
  existing explicit debt exceptions except truthful inventory; no claim that
  review-only conventions are automatically enforced.
- No property/mutation tests (#123), activation/CLI migration (#120/#122),
  architecture assessment/refactor (#112), D4/D8 diagrams (#114), schema/
  authority/compatibility or historical-evidence rewrite, no `docs/README.md`
  edit (activation/closure bookkeeping), no global/real-repo mutation or
  paid/model/network draw/tag.

## Acceptance Criteria

1. `docs/analysis/architecture/typescript-migration-rules.md` records a
   reproducible inventory of typed modules, legacy `.mjs` CLIs/libs/wrappers,
   portable skills and frozen exceptions; verified existing typecheck/boundary
   gates and strict compiler flags/include; explicit debt/exception taxonomy
   with owner/reason/removal condition; no stale count/claim.
2. The rules cover new-TS default, coherent-slice migration with thin wrappers
   and old/new parity, prohibited new escapes/`any`/`@ts-ignore`/non-null/`as`,
   native Node 24/erasable/no-build execution, test discovery/placement (no
   false `.ts` test discovery claim), kernel/eval/cycle/portable boundaries,
   CLI-only future dependency rules, exceptions and deferred Biome/lint/
   property/coverage decisions; `docs/architecture.md` and `CONTRIBUTING.md`
   link them concisely without new policy/commands.
3. `scripts/lib/typescript-migration-rules.test.mjs` is model-free and passes:
   verifies repo strict tsconfig flags/include/discovery and mandatory
   typecheck/boundary CI+catalog wiring and boundary rule config; runs bounded
   temp-fixture positive/negative `tsc` and native Node 24 `.ts` execution plus
   a real boundary fixture/rule-contract check proving valid passes and
   forbidden cases fail; asserts exception/config consistency; writes only
   temp dirs with cleanup and no network/npx/model.
4. `docs/evals/typescript-migration-rules.md` records exact commands/results/
   counts/fixtures/limits, distinguishes executable vs review-only rules,
   honest observed-vs-unverified limits and confirms no production source/
   dependency/scripts/workflow/policy migration; docs-assurance/transparency/
   catalog/evidence/skills/eval checks remain green.
5. Only the 6 declared files change; `node --test
   scripts/lib/typescript-migration-rules.test.mjs`, `node --test
   scripts/lib/*.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`,
   `node scripts/check-docs-assurance.mjs`, `node
   scripts/check-capability-transparency.mjs`, `node scripts/check-catalog.mjs`,
   `node scripts/check-evidence.mjs`, `node scripts/validate-skills.mjs --root
   skills`, `node scripts/eval.mjs check --root skills` and `node
   scripts/spec-check.mjs --spec
   docs/specs/active/SPEC-0192-typescript-migration-rules-and-boundary-ratchet-baseline.md --base HEAD~1`
   pass.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST create
  `docs/analysis/architecture/typescript-migration-rules.md` with a
  reproducible model-free inventory of the actual baseline: strict-TypeScript
  modules under `src/` (list/count discovered from files), legacy top-level
  `.mjs` CLIs and non-test `scripts/lib` modules, tests, compatibility
  wrappers/legacy entry points, portable `skills/*/scripts` helpers, frozen
  eval corpus/fixtures and generated/template surfaces; verified current
  typecheck command/wiring (`npm run typecheck` in `.github/workflows/skills.yml`
  and check catalog), dependency-cruiser kernel purity/inward, no-cycle,
  domain-no-eval-lab, skill self-containment, repo-runtime-no-skills and
  explicit debt-edge rules, Node 24 native TS execution and actual strict
  `tsconfig.json` flags/include (`src/**/*.ts`). It MUST write explicit
  migration rules covering: new shared domain/effect-adapter/CLI code uses
  strict Node 24 native erasable TypeScript by default; incremental
  coherent-slice migration behind legacy wrappers with old/new output/exit/
  export parity and no behavior+typing changes in one move; prohibition on new
  unchecked `any`, blanket `@ts-ignore`/`@ts-expect-error`, non-null escapes
  and `as` escape hatches in typed production code with explicit boundary
  validation/discriminated unknown states; test placement/discovery truthfully
  documenting `.mjs` test discovery and that typed test paths are not
  automatically discovered without approved wiring; preserved kernel/eval/
  cycle/portable-skill/effect-adapter boundaries and future CLI-only library
  confinement; explicit exception taxonomy (legacy maintained `.mjs`,
  compatibility wrapper, portable skill, frozen corpus/fixture, generated/
  template) with owner/reason/removal condition; deferred decisions for
  Biome/lint-format (unmodified SPEC-0153 pilot result), property/mutation
  #123, coverage and arbitrary quotas. It MUST update `docs/architecture.md`
  and `CONTRIBUTING.md` concisely to state/link the exact rules and checklist
  without a new policy layer, invented commands or contradiction. It MUST add
  model-free `scripts/lib/typescript-migration-rules.test.mjs` using only
  temp fixtures with cleanup that verifies tsconfig flags/include/typed module
  discovery, mandatory typecheck/boundary wiring in workflow/catalog and
  dependency-cruiser rule structure, runs bounded positive/negative `tsc`
  fixtures with the pinned local TypeScript (valid passes, invalid/forbidden
  fixture fails; no npx/network), exercises native Node 24 `.ts` execution/import
  without build, and proves a valid boundary shape passes while a forbidden
  effect/eval-lab/cycle/skill-reverse shape fails via the pinned local tool or
  a truthful deterministic rule-contract assertion with stated limitation; it
  must assert explicit exception/config consistency and never write the real
  repository/global state. It MUST NOT perform `.mjs` source migration, modify
  `src/**`, `scripts` production modules, skills, contracts, schemas or
  existing tests; MUST NOT add dependencies/devDependencies/lockfile/package
  scripts/CI workflow/catalog policy changes, Biome/lint/format tooling or
  bulk formatting, custom AST scanner/threshold framework, coverage/line quota,
  new gate/policy/agent layer, D4/D8 diagrams, historical rewrite or
  `docs/README.md` edit (closure bookkeeping); MUST NOT mutate global/real
  projects, leave temp files or make paid/model/network draws/tag. It MUST
  create `docs/evals/typescript-migration-rules.md` with exact commands/
  results/inventory/fixture outcomes/executable-vs-review-only limits/
  observed-vs-unverified limits and update this spec Results/status
  implemented with exact counts and only 6 declared files changed. It SHOULD
  keep rules concise/current, reuse existing tooling/config/tests without
  duplication, preserve historical evidence and commit locally
  Conventional Commit without push.
- Entities: actual 11 strict-TS `src` modules vs legacy `.mjs` CLIs/libs/tests/
  wrappers/portable skills/frozen evals exceptions; verified strict tsconfig
  flags/include/NodeNext/noEmit/erasableSyntaxOnly and Node 24 native TS no
  build/bundler; mandatory `typecheck` in skills.yml/check-catalog and
  dependency-cruiser kernel/no-cycle/eval-lab/skill/debt rules; migration
  rules new-TS default/coherent-slice/thin-wrapper/parity/no behavior mix,
  prohibited new any/ts-ignore/non-null/as escapes/unknown boundary
  validation, test discovery truthfulness, explicit exception taxonomy owner/
  reason/removal, future CLI-only library confinement, deferred Biome/lint/
  property/coverage/quotas; architecture/CONTRIBUTING concise links; executable
  test tsconfig/workflow/catalog/depcruise structure + temp positive/negative
  tsc fixtures using pinned local TypeScript + native Node24 .ts execution +
  boundary positive/negative fixture/rule-contract with honest limitation;
  cleanup/no repo/global writes/no network; evidence exact commands/results/
  counts/limits/executable-vs-review-only/observed-vs-unverified; only 6 files;
  no production migration/dependency/lockfile/scripts/workflow/policy/schema/
  historical rewrite/docs README edit/paid draw/tag.
- Approach: Inspect actual files/config/workflow/catalog/architecture records
  and count/discover categories; write inventory + precise normative migration
  rules and link them from architecture/CONTRIBUTING; add the model-free
  guardrail test fixtures (tsconfig/typecheck/native runtime/boundary positive
  and negative) red-first where applicable; run repo gates and record exact
  evidence/limits; update spec Results/status implemented; confirm exact file
  scope; commit locally.
- Structure: `docs/analysis/architecture/typescript-migration-rules.md`,
  `scripts/lib/typescript-migration-rules.test.mjs`,
  `docs/evals/typescript-migration-rules.md`, `docs/architecture.md`,
  `CONTRIBUTING.md`, this spec. No changes to src/scripts production code/tests/
  package/lockfile/workflow/boundary config/skills/contracts/docs README.
- Operations: Step 1 inspect current code/config/gates and compute reproducible
  counts/category exceptions; design rules/inventory. Step 2 write analysis
  rules/inventory and minimal architecture/CONTRIBUTING updates. Step 3
  (red-first fixture where applicable) add model-free guardrail test verifying
  config/CI/catalog/boundary rules, positive/negative tsc temp fixtures, native
  Node24 TS execution and boundary positive/negative fixture/rule-contract;
  run test/tsc/boundaries. Step 4 write evidence exact commands/results/limits;
  update spec Results/status implemented; run all declared gates/spec-check
  `--base HEAD~1`; confirm only 6 declared files changed; commit locally
  Conventional Commit; no push/tag.
- Norms: Truthful baseline/exceptions, reuse existing tools/config without
  custom analyzer/duplication, explicit executable-vs-review-only distinction,
  preserve historical evidence and current behavior, honest observed-vs-
  unverified limits, Conventional Commit locally, no push.
- Safeguards: Never migrate/bulk-convert production `.mjs` or change existing
  behavior/tests/config gates; never add dependencies/lockfile/package scripts/
  CI workflow/policy/agent/Biome/lint/format or custom AST scanner/threshold;
  never claim `.ts` tests are auto-discovered or review-only rules are enforced;
  never fake fixture results/network/npx/model/coverage/mutation/policy claims;
  never mutate real repo/global state/leave temp files; never edit
  docs/README.md or files outside 6 declared; never perform #120/#122/#112
  migration/assessment/diagram work or paid draw/tag.
- Tests: model-free rule/config assertions on actual files, temp positive/
  negative `tsc` using pinned local binary, native Node24 `.ts` import/execute,
  boundary positive/negative fixture via pinned tool/rule contract, exception
  consistency, cleanup/no writes; repo tsc/boundaries/docs-assurance/
  capability-transparency/catalog/evidence/validate-skills/eval check/full lib
  tests and spec-check; recorded evidence counts/limits.

## Results

Implemented in `V2.28.0` as the bounded SPEC-0192 slice (base
`5b7beadef958d6267e056c68e77e7d7172ba083b`; Node `v24.22.3`, npm `11.19.1`,
macOS 27.2.1 arm64; pinned development tooling only: `typescript@7.0.2`,
`@types/node@24.19.5`, `dependency-cruiser@18.9.1`, `@swc/core@1.16.31`; zero
runtime dependencies).

- **Analysis and rules
  (`docs/analysis/architecture/typescript-migration-rules.md`):** reproducible
  model-free inventory at the baseline: 11 maintained strict-TS modules under
  `src/**/*.ts` (10 capabilities + 1 kernel), 108 legacy repo-side production
  `.mjs` modules (`bin/peritia.mjs` 1 + top-level `scripts/*.mjs` 48 +
  `scripts/lib/*.mjs` 35 + `scripts/lib/evals/*.mjs` 24), 2 compatibility
  wrappers (`scripts/lib/tdd-signature.mjs`, `scripts/lib/evals/speccheck.mjs`),
  83 tracked `.test.mjs` modules in the merged baseline (73 under `scripts/`
  including the new guardrail and SPEC-0193 characterization test + 10 skill
  tests: 9 bootstrap wired + 1 `rust-luminary` tracked but not wired into any
  gate; the slice worktree had 82/72 before SPEC-0193 merged; zero
  discoverable `.test.ts`), 17 non-test
  portable skill helpers (7 `.mjs` + 10 `.py`), frozen `evals/` corpus (514
  files: 17 `cases.md`, 493 fixtures incl. 2 `.test.ts` + 10 `.test.js` fixture
  inputs), 37 other frozen fixture files (36 before SPEC-0193's fixture
  merged), 237 tracked `runs/` files, 153
  `docs/evals/*.md` + 196 specs + 11 `docs/decisions/*.md` (10 ADRs +
  README), and 46 bootstrap template files + 3 issue templates + 1 PR template.
  Ten of the 11 typed modules have direct production `.mjs` importers
  (`builtins.ts` is reached through typed `resolver.ts`/`first-run.ts` and
  tests). Verified `tsconfig.json` flags/include
  (`strict`, NodeNext, `noEmit`, `verbatimModuleSyntax`,
  `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
  `erasableSyntaxOnly`, `noImplicitOverride`, `noFallthroughCasesInSwitch`,
  `forceConsistentCasingInFileNames`, `allowImportingTsExtensions`;
  `include: ["src/**/*.ts"]`), Node 24 native `.ts` execution with no
  build/bundler, mandatory `typecheck`/`boundaries` wiring in
  `.github/workflows/skills.yml` and `scripts/lib/check-catalog.mjs`, and 9
  strict error dependency-cruiser rules with 4 explicit per-edge debt exceptions
  (3 lab edges + 1 reverse skill edge) and removal notes. Normative rules cover
  new strict TS default, coherent-slice wrapper parity migration, prohibited
  new unchecked `any`/blanket `@ts-ignore`/`@ts-expect-error`/non-null/`as`
  escapes and explicit boundary validation, truthful `.mjs`-only test discovery
  (no typed test auto-discovery), preserved kernel/eval-lab/cycle/skill
  boundaries and future CLI-only confinement, exception taxonomy
  (owner/reason/removal), and deferred Biome/lint-format, #123
  property/mutation, coverage and arbitrary quotas.
- **Architecture/contributor links:** `docs/architecture.md` adds concise
  TypeScript adoption/migration/exception rules, invariant rows, checklist
  items and related-record links; `CONTRIBUTING.md` adds a concise
  contributor migration/typing subsection, checklist item and clarified
  typecheck/boundaries rows, without a new policy layer, agent or invented
  command.
- **Guardrail test (`scripts/lib/typescript-migration-rules.test.mjs`):**
  model-free 7-test suite (temp fixtures only with `t.after` cleanup; no
  network/npx/model/repo/global writes) verifies actual tsconfig flags/include
  and 11-module discovery, mandatory typecheck/boundaries package/CI/catalog
  wiring + catalog parity, truthful `.mjs` test discovery, legacy/wrapper/debt
  config+source exception consistency, pinned local `tsc` positive and
  negative fixtures (TS2322/TS1294/TS1484), native Node 24 `.ts` execution
  (temp fixture and actual kernel module) without build, and pinned
  dependency-cruiser positive + 6 negative fixtures (kernel effect,
  domain-eval-lab, disallowed debt target, cycle, repo->skill reverse,
  resolved skill->repo self-containment with resolved-edge and no-raw-relative
  assertions). Discovery assertions confirm `scripts/check-staleness.test.mjs`
  and `skills/rust-luminary/scripts/scan.test.mjs` are tracked standalone tests
  not wired into any gate.
- **Evidence (`docs/evals/typescript-migration-rules.md`):** exact commands,
  results, inventory counts, fixture outcomes, executable-vs-review-only rules,
  observed-vs-unverified limits (single macOS host, no Linux/Windows, no CI/
  clean-clone run, no paid/model draw, review-only escape rules not faked as
  tsc failures) and scope confirmation. No production `.mjs` source/config/test
  migration, dependency/lockfile/package-script/CI-workflow/catalog-policy/
  schema/skill/contract/historical-evidence change and no `docs/README.md` edit.
- **Gates (all exit 0, final worktree):**
  - `node --test scripts/lib/typescript-migration-rules.test.mjs` — 7 tests,
    7 pass, 0 fail (`5321.5925 ms`).
  - `node --test scripts/lib/*.test.mjs` — 624 tests, 624 pass, 0 fail in the
    SPEC-0192 worktree (`72734.946959 ms`); 632 tests, 632 pass, 0 fail after
    merging SPEC-0193's 8 characterization tests.
  - `npx tsc --noEmit` — `TypeScript: No errors found`.
  - `npm run --silent boundaries` — `✔ no dependency violations found (134
    modules, 404 dependencies cruised)`.
  - `node scripts/check-docs-assurance.mjs` — 6 documents, 2 SVG, 4 Mermaid,
    3 external advisory, 0 errors, 0 warnings.
  - `node scripts/check-capability-transparency.mjs` — 6 documents checked.
  - `node scripts/check-catalog.mjs` — 15 checks, 4 profiles, 7 intentional
    differences, 0 errors, 0 warnings.
  - `node scripts/check-evidence.mjs` — 6 documents, 0 errors, 0 warnings.
  - `node scripts/validate-skills.mjs --root skills` — 18 SKILL.md, all clear.
  - `node scripts/eval.mjs check --root skills` — 137 cases (135 runnable, 2
    manual; 135 fixtures staged), no findings.
  - `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0192-typescript-migration-rules-and-boundary-ratchet-baseline.md --base 5b7bead`
    — contract holds; `git diff --name-only 5b7bead` is exactly the 6 declared
    files (`docs/analysis/architecture/typescript-migration-rules.md`,
    `scripts/lib/typescript-migration-rules.test.mjs`,
    `docs/evals/typescript-migration-rules.md`, `docs/architecture.md`,
    `CONTRIBUTING.md`, this spec), committed locally with Conventional Commit;
    no push or tag.
- **Review remediation (follow-up to findings on `bb376d1`):** corrected the
  discovery inventory to mark `skills/rust-luminary/scripts/scan.test.mjs` and
  `scripts/check-staleness.test.mjs` as tracked but not wired into any package
  script, CI workflow, pre-commit hook, pipeline gate or catalog entry (removed
  rust from the architecture discovery claim and added regression assertions
  that gate text/config does not reference them); fixed the `skill-imports-repo`
  fixture import to `../../../scripts/lib/domain.mjs` and added resolved-edge
  and no-raw-relative-path assertions across all boundary fixtures; clarified
  10/11 typed modules have direct production `.mjs` importers (`builtins.ts`
  via typed modules/tests); corrected the decisions count to 10 ADRs + README;
  and documented the 101 observed `eval check` informational warnings across
  seven skills. Re-ran all declared gates and the pre-commit hook green; still
  exactly the 6 declared files vs `5b7bead`.
- **Approval follow-up (after review of `b05ff833`):** fixed the evidence
  remediation path typo to `skills/rust-luminary/scripts/scan.test.mjs` and
  clarified the 101 `eval check` informational warnings as 52 `filematch`, 48
  `file`, and 1 `dir` targets (all `unverified target: the draw must create
  it`); reran gates/hook green with exactly the 6 declared files vs `5b7bead`.

- **Post-merge baseline correction (after SPEC-0193 `47b0097` merged):** the
  guardrail test's shared-baseline assertions now expect 73 `.test.mjs` modules
  under `scripts/` and 46 top-level `scripts/lib/*.test.mjs` modules (including
  `activation-characterization.test.mjs`); the analysis/evidence inventory
  records 83 tracked `.test.mjs` and 37 other frozen fixtures (8
  `scripts/lib/fixtures/*.json`). Full `scripts/lib/*.test.mjs` suite on merged
  `main`: 632 tests, 632 pass, 0 fail.

- **Additive-slice guardrail maintenance (post-merge `f7dd35b`):** the guardrail
  test now keeps exact ratchets for legacy production `.mjs` counts, baseline
  typed modules presence, wrappers, debt edges, frozen corpora and required
  baseline rules, while allowing additive strict `.ts` modules under
  `src/capabilities|kernel|cli`, test modules, JSON fixtures, additional strict
  error boundary rules and exact-pin runtime dependencies recorded in an
  accepted ADR (ADR-0011). Inventory counts in the analysis/evidence remain the
  SPEC-0192/0193 baseline snapshot; additive slices (SPEC-0194/SPEC-0195) grow
  the live counts and full lib test total.
