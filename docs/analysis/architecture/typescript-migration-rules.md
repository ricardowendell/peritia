# TypeScript migration rules and boundary/type-ratchet baseline

Status: **normative migration rules plus baseline-snapshot inventory** for
[`SPEC-0192`](../../specs/active/SPEC-0192-typescript-migration-rules-and-boundary-ratchet-baseline.md)
(`V2.28.0`, #91, TASK-218). This page records the exact maintained-versus-legacy
inventory and the rules new and migrated TypeScript code must follow. It adds
no production migration, dependency, lockfile, package script, CI workflow,
policy layer, gate, analyzer or formatting tool; the existing gates in
[`docs/architecture.md`](../../architecture.md), `tsconfig.json`,
`.dependency-cruiser.mjs`, `.github/workflows/skills.yml` and
[`scripts/lib/check-catalog.mjs`](../../../scripts/lib/check-catalog.mjs) stay
the executable authority. Reproducible commands, outputs, fixture outcomes and
limits are in
[`docs/evals/typescript-migration-rules.md`](../../evals/typescript-migration-rules.md).

Measured baseline: base commit `5b7beadef958d6267e056c68e77e7d7172ba083b`
(`5b7bead`, 2026-12-19), Node `v24.22.3`, npm `11.19.1`, macOS 27.2.1 arm64.
Pinned development tooling:
`typescript@7.0.2`, `@types/node@24.19.5`, `dependency-cruiser@18.9.1` and
`@swc/core@1.16.31`; runtime dependencies: zero at this baseline (any later
runtime dependency requires an accepted exact-pin ADR; see ADR-0011).

Inventory counts below are a **baseline snapshot** (SPEC-0192, updated for
SPEC-0193's characterization test/fixture, SPEC-0195's `src/cli/` pilot and the
SPEC-0198/SPEC-0199 typed activation modules/adapters, re-observed for
SPEC-0207's test discovery wiring and first typed test, and updated for
SPEC-0208's evidence-context decomposition and second typed test). Additive slices may add
strict `.ts` modules, test modules, fixtures, boundary rules or ADR-approved
runtime dependencies; the guardrail test enforces the baseline
modules/wrappers/debt edges/frozen corpora presence and exact legacy production
`.mjs` counts, not frozen additive totals.

## Baseline inventory (reproducible, model-free)

Commands:

```sh
rg --files src -g '*.ts' | LC_ALL=C sort
find scripts -maxdepth 1 -type f -name '*.mjs' ! -name '*.test.mjs' | LC_ALL=C sort
find scripts/lib -maxdepth 1 -type f -name '*.mjs' ! -name '*.test.mjs' | LC_ALL=C sort
find scripts/lib/evals -type f -name '*.mjs' ! -name '*.test.mjs' | LC_ALL=C sort
find scripts -type f -name '*.test.mjs' | LC_ALL=C sort
find skills -path '*/scripts/*' -type f | LC_ALL=C sort
find evals -type f | wc -l
```

### Maintained typed modules — 11 SPEC-0192 baseline modules, 50 current

`src/**/*.ts` is the complete `tsconfig.json` include (the only typed tree it
covers). All 50 current files are strict Node 24 native erasable TypeScript:
9 under `src/adapters/` (6 activation + 3 evidence), 33 under
`src/capabilities/<capability>/` (the 10 SPEC-0192 capability baseline files
plus the 10 pure activation modules from SPEC-0198, 4 later evidence modules,
the 8 SPEC-0208 project-local context decomposition modules and the SPEC-0208
typed decomposition test), 6 under `src/cli/` (SPEC-0195 and later CLI modules) and 2 under
`src/kernel/` (the pure contracts parser plus SPEC-0207's first typed test).
There are no `.tsx`, `.mts` or `.cts` files under `src/`; the two
`.test.ts` files there are `src/capabilities/evidence/context-decomposition.test.ts`
and `src/kernel/contracts/markdown.test.ts`, discovered by the configured
quoted `src/**/*.test.ts` glob.

The 11 SPEC-0192 baseline modules remain present (the guardrail test pins this
subset) together with the additive typed modules:

```text
src/adapters/activation/executor.ts
src/adapters/activation/filesystem.ts
src/adapters/activation/lock.ts
src/adapters/activation/observation.ts
src/adapters/activation/recovery.ts
src/adapters/activation/state-store.ts
src/adapters/evidence/filesystem-io.ts
src/adapters/evidence/git-observation.ts
src/adapters/evidence/store-io.ts
src/capabilities/evidence/context-decomposition.test.ts
src/capabilities/evidence/context.ts
src/capabilities/evidence/context/analyze.ts
src/capabilities/evidence/context/assess.ts
src/capabilities/evidence/context/contract.ts
src/capabilities/evidence/context/handover.ts
src/capabilities/evidence/context/normalize.ts
src/capabilities/evidence/context/primitives.ts
src/capabilities/evidence/context/projections.ts
src/capabilities/evidence/context/render.ts
src/capabilities/evidence/contract.ts
src/capabilities/evidence/eligibility.ts
src/capabilities/evidence/implementation-receipt.ts
src/capabilities/evidence/review-gate.ts
src/capabilities/evidence/store.ts
src/capabilities/evidence/tdd-signature.ts
src/capabilities/exploration/experiment-contract.ts
src/capabilities/profiles/activation.ts
src/capabilities/profiles/activation/apply-plan.ts
src/capabilities/profiles/activation/contracts/backup.ts
src/capabilities/profiles/activation/contracts/journal.ts
src/capabilities/profiles/activation/contracts/lock.ts
src/capabilities/profiles/activation/contracts/receipt.ts
src/capabilities/profiles/activation/model.ts
src/capabilities/profiles/activation/ownership.ts
src/capabilities/profiles/activation/recovery.ts
src/capabilities/profiles/activation/rollback-plan.ts
src/capabilities/profiles/activation/safety-state.ts
src/capabilities/profiles/builtins.ts
src/capabilities/profiles/discovery.ts
src/capabilities/profiles/first-run.ts
src/capabilities/profiles/model.ts
src/capabilities/profiles/resolver.ts
src/cli/commands/capabilities.ts
src/cli/errors.ts
src/cli/main.ts
src/cli/registry.ts
src/kernel/contracts/markdown.test.ts
src/kernel/contracts/markdown.ts
```

Other `.ts` files in the checkout are outside `src/**/*.ts` and outside this
typed baseline: one analysis candidate
(`docs/analysis/language-readiness/candidate.ts`, not production code and not
typechecked by `tsconfig.json`) and 13 frozen evaluation-fixture `.ts` files
under `evals/bootstrap-project-harness/fixtures/**` and
`evals/implement-from-prompt/fixtures/**` (64 `.ts` files total in the checkout
including the 50 under `src/`; dependency-cruiser excludes `/fixtures/` and
`/templates/`). 19 production `.mjs` files import or re-export typed modules
statically by `.ts` extension (the capability/experiment/profile/doctor/review
scripts plus `scripts/lib/activation-io.mjs`, the other domain libraries and
the `speccheck.mjs` wrapper); tests also import them. `bin/peritia.mjs`
additionally loads `../src/cli/main.ts` through a dynamic `import()`, so 20
production `.mjs` files reference typed modules directly by `.ts` extension
when that dynamic CLI entry is included. `src/capabilities/profiles/builtins.ts`
and several internal pure/CLI/activation-adapter modules have no direct
production `.mjs` importer; the activation adapters are reached through the
`scripts/lib/activation-io.mjs` compatibility facade and internal adapter
imports, and `builtins.ts` is reached through typed
`resolver.ts`/`first-run.ts` and tests.

### Legacy maintained `.mjs` entry points and libraries — 109 production modules

| Surface | Count | Notes |
| --- | --- | --- |
| `bin/peritia.mjs` | 1 | Thin static CLI dispatcher/help wrapper; no business rules. |
| Top-level `scripts/*.mjs` (non-test CLIs/adapters) | 49 | Legacy CLIs and effect adapters remain authoritative until migrated behind a thin wrapper; includes SPEC-0212's `check-code-lint.mjs` lint gate. |
| Top-level `scripts/lib/*.mjs` (non-test) | 35 | Domain, contract and effect-adapter modules; includes the `tdd-signature.mjs` compatibility wrapper. |
| `scripts/lib/evals/*.mjs` (non-test lab) | 24 | Isolated evaluation lab; includes the `speccheck.mjs` wrapper with remaining lab logic. |
| **Total repo-side legacy production `.mjs`** | **109** | `1 + 49 + 35 + 24`; no bulk `.mjs` conversion is authorized. |

Top-level `scripts/*.mjs` non-test entry points/adapters (49):

```text
activation-apply.mjs activation-rollback.mjs adr-transaction.mjs audit-eval-economics.mjs
backlog-comment.mjs capability-discovery.mjs capability-profile.mjs check-capability-transparency.mjs
check-catalog.mjs check-changed-specs.mjs check-code-lint.mjs check-consumer-smoke.mjs check-controlled-language.mjs
check-correction-corpus.mjs check-decision-corpus.mjs check-decision-replay.mjs check-discovery-protocol.mjs
check-docs-assurance.mjs check-eval-run.mjs check-evidence.mjs check-prose.mjs check-review-gate.mjs
check-sensor-parity.mjs check-staleness.mjs check-tdd-signature.mjs classify-eval.mjs compress-eval.mjs
compress.mjs decision-frontier.mjs deviant-eval.mjs domain-projection.mjs eval.mjs evidence-context.mjs
experiment-contract.mjs implementation-contract.mjs implementation-receipt.mjs profile-init.mjs
project-doctor.mjs related-eval.mjs related-log.mjs related.mjs release-archive.mjs review-packet.mjs
run-controlled-language-screen.mjs run-review-enforcement-e3.mjs spec-check.mjs spec-contract.mjs
stability-eval.mjs validate-skills.mjs
```

Non-test top-level `scripts/lib/*.mjs` (35):

```text
activation-io.mjs backlog-comment.mjs backlog-tasks.mjs capability-transparency.mjs check-catalog.mjs
classify.mjs compress-fixtures.mjs compress.mjs controlled-language-screen.mjs controlled-language.mjs
correction-proposal.mjs decision-contract.mjs decision-frontier.mjs decision-integrity.mjs
decision-replay.mjs discovery-protocol.mjs docs-assurance.mjs domain-projection.mjs eval-economics.mjs
evidence-adapter.mjs evidence-context.mjs evidence-contract.mjs evidence-store-io.mjs
implementation-contract.mjs implementation-receipt.mjs prose.mjs related-log.mjs related.mjs
release-archive.mjs review-collector.mjs review-enforcement-e3.mjs review-gate.mjs spec-contract.mjs
tdd-signature.mjs workflow-security.mjs
```

Non-test `scripts/lib/evals/*.mjs` (24):

```text
agent.mjs assertions.mjs cache.mjs commands.mjs events.mjs evidence.mjs execute.mjs fixture.mjs
glob.mjs interpreter.mjs isolation.mjs judge.mjs kinds.mjs leak.mjs parse.mjs rejudge.mjs report.mjs
result.mjs runcheck.mjs runs.mjs schedule.mjs speccheck.mjs transcript.mjs verdict.mjs
```

### Compatibility wrappers and legacy entry paths — 2

- `scripts/lib/tdd-signature.mjs` — 9-line thin re-export wrapper over
  `src/capabilities/evidence/tdd-signature.ts`; retains the legacy module path
  and all four public exports.
- `scripts/lib/evals/speccheck.mjs` — imports/re-exports `parseFrontmatter`,
  `section` and `asListForCorpus` from
  `src/kernel/contracts/markdown.ts` while retaining lab-owned spec-check
  helpers (`acceptanceCount`, `taskNumber`, `specRef`, `findSpec`,
  `checkSpec`). Removing the remaining wrapper requires moving those callers.

`bin/peritia.mjs` is the thin static CLI entry path over existing legacy
`scripts/*.mjs` operations, not a business-rule module.

### Test modules — 100 wired `.test.mjs`, 2 frozen fixture `.test.mjs` plus 2 discovered `.test.ts`

| Surface | Count | Discovery |
| --- | --- | --- |
| `scripts/lib/*.test.mjs` (top-level, including this slice's guardrail, SPEC-0193's characterization test, SPEC-0207's `test-integrity.test.mjs` and SPEC-0212's `code-lint.test.mjs`) | 63 | `node --test scripts/lib/*.test.mjs` in selftest/hook/CI and catalog `lib-tests`. |
| `scripts/lib/evals/*.test.mjs` | 26 | `node --test scripts/lib/evals/*.test.mjs` in selftest/hook; CI adds `--experimental-test-coverage` (report only). |
| `scripts/check-staleness.test.mjs` | 1 | `node --test scripts/check-staleness.test.mjs` in package selftest, pre-commit hook, CI validate job and catalog `staleness-tests` (wired by SPEC-0207; previously undiscovered). |
| `skills/bootstrap-project-harness/scripts/*.test.mjs` | 9 | `node --test skills/bootstrap-project-harness/scripts/*.test.mjs` in selftest/hook/CI and catalog `bootstrap-tests`. |
| `skills/rust-luminary/scripts/scan.test.mjs` | 1 | `node --test skills/rust-luminary/scripts/scan.test.mjs` in package selftest, pre-commit hook, CI validate job and catalog `rust-luminary-tests` (wired by SPEC-0207; previously undiscovered). |
| `src/**/*.test.ts` (currently `src/capabilities/evidence/context-decomposition.test.ts`, `src/kernel/contracts/markdown.test.ts`) | 2 | Quoted `node --test "src/**/*.test.ts"` in package selftest, pre-commit hook, CI validate job and catalog `typed-tests`; Node 24 expands `**` recursively and strips types natively (SPEC-0207; additive decomposition test SPEC-0208). |
| **Total wired `.mjs` test modules** | **100** | Every one of these tracked `.test.mjs` suites is matched by a configured package/hook/CI/catalog gate; no gate-tracked standalone test remains unwired. |

`git ls-files '*.test.mjs'` lists **102** tracked files: these 100 wired suites
plus 2 frozen bootstrap fixture copies
(`evals/bootstrap-project-harness/fixtures/14/test/index.test.mjs` and
`evals/bootstrap-project-harness/fixtures/15/test/index.test.mjs`), which are
example project content under `/fixtures/`, excluded by the boundary gate and
never discovered by the repository test runner.

Frozen evaluation fixtures contain `.test.mjs` (2), `.test.ts` (2) and
`.test.js` (10) files under `evals/*/fixtures/**`; those are example project
content for fixtures, excluded by the boundary gate and never discovered by the
repository test runner.

### Portable skill helpers — 3 skills, 17 non-test helpers

- `skills/bootstrap-project-harness/scripts/`: 6 non-test `.mjs` helpers
  (`bootstrap-apply.mjs`, `bootstrap-operational.mjs`, `bootstrap-plan.mjs`,
  `bootstrap-readiness.mjs`, `bootstrap-rust.mjs`, `harness-state.mjs`), 9
  `.test.mjs`, 6 baseline fixture JSON files.
- `skills/python-luminary/scripts/`: 10 Python files (`analyze.py` and
  `scan/*.py`).
- `skills/rust-luminary/scripts/`: 1 non-test `.mjs` helper (`scan.mjs`) and 1
  `.test.mjs`.

These are portable skill content, not repository-template modules. They must
remain self-contained: no repository-only imports (`scripts/`, `src/`, `bin/`,
`docs/`) and no assumption that the repository checkout is present.

### Frozen evaluation corpus, fixtures and historical evidence

| Surface | Count | Status |
| --- | --- | --- |
| `evals/` files | 514 | 17 `cases.md`, 493 fixture files (including 2 `.test.ts` + 10 `.test.js` fixture inputs), 4 workspace/baseline inputs; plus 137 parsed cases (135 runnable, 2 manual; 135 fixtures staged) at baseline. Frozen corpus; do not rewrite fixtures or historical digests. |
| `contracts/**/fixtures/` | 22 | Frozen contract fixtures under `contracts/evidence/fixtures/` and `contracts/review/fixtures/`. |
| `scripts/lib/fixtures/*.json` | 12 | Frozen contract/fixture data for model-free tests (includes SPEC-0193's `activation-characterization.json`, later contract/mutation/property fixtures and SPEC-0212's explicit `oxlint-baseline.json`). |
| `scripts/lib/evals/fixtures/stream.jsonl` | 1 | Frozen event transcript fixture. |
| Skill baseline fixtures | 6 | `skills/bootstrap-project-harness/scripts/fixtures/*.json`. |
| Tracked `runs/` records | 252 | Historical pdlc run provenance; never rewritten. |
| `docs/evals/` files | 201 | 173 markdown evidence pages (including SPEC-0207's `test-integrity.md`, SPEC-0208's `evidence-context-decomposition.md`, SPEC-0210's `static-analysis-evaluation.md` and SPEC-0212's `code-lint-adoption.md`) plus 28 other evidence/experiment inputs; historical evidence is provenance (the docs-assurance scope exempts `docs/evals/**`). |
| `docs/specs/` markdown | 216 | Historical/active specs; durable record, not a typed source tree. |
| `docs/decisions/` markdown | 15 | 14 ADRs (`ADR-0001`..`ADR-0014`) plus `README.md`; ADR record (supersede with new ADRs, never rewrite accepted history). |

### Generated/template surfaces

| Surface | Count | Status |
| --- | --- | --- |
| `skills/bootstrap-project-harness/templates/` | 46 | Consuming-project template files (including `tsconfig.json.template`, `tsconfig.build.json.template`, Python/Rust/TS templates); not Peritia runtime source and outside `tsconfig.json`. |
| `.github/ISSUE_TEMPLATE/` | 3 | Issue report/proposal templates. |
| `.github/PULL_REQUEST_TEMPLATE.md` | 1 | Public PR template. |
| Committed build/emit output | 0 | `tsconfig.json` has `noEmit: true`; no bundler/build step or committed generated JS/`.d.ts` output exists. |

## Verified current gates and compiler facts

### Strict `tsconfig.json` and Node 24 native execution

`tsconfig.json` compiler options verified from the file:

- `target: ES2024`, `module: NodeNext`, `moduleResolution: NodeNext`,
  `lib: ["ES2024"]`, `types: ["node"]`
- `strict: true`, `noEmit: true`, `verbatimModuleSyntax: true`,
  `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`,
  `erasableSyntaxOnly: true`, `noImplicitOverride: true`,
  `noFallthroughCasesInSwitch: true`, `forceConsistentCasingInFileNames: true`,
  `allowImportingTsExtensions: true`
- `include: ["src/**/*.ts"]`

`package.json` declares `"type": "module"`, `engines.node: ">=24"`, zero runtime
dependencies, and the exact pinned devDependencies listed above. Node 24
executes `.ts` natively without a build/bundler/emit step (files import `.ts`
extensions under NodeNext/ESM). `package.json` has scripts `typecheck`
(`tsc --noEmit`) and `boundaries` (`depcruise --config .dependency-cruiser.mjs
src scripts bin skills/*/scripts`); it has no `build` script and no bundler.

### Mandatory wiring

- **CI** (`.github/workflows/skills.yml`, `validate` job, Node 24 on
  `ubuntu-24.04`): runs the pinned `npm ci --ignore-scripts --no-audit
  --no-fund`, then `npm run boundaries`, `npm run typecheck`,
  `node scripts/check-catalog.mjs`, docs assurance, skill validation, eval
  `check`, PR-only changed-spec validation, harness tests (with report-only
  coverage), lib/bootstrap tests, the two previously unwired standalone suites,
  the quoted recursive `node --test "src/**/*.test.ts"` glob, sensor parity,
  consumer smoke and the third-party-skill guard. No required step has
  `continue-on-error: true`.
- **Check catalog** (`scripts/lib/check-catalog.mjs`):
  - `boundaries` — `model-free`, `required`, profiles `fast`/`full`/`ci`/`hook`,
    argv `["depcruise","--config",".dependency-cruiser.mjs","src","scripts","bin","skills/*/scripts"]`,
    owner `architecture`, file `.dependency-cruiser.mjs`, effect `read-only`.
  - `typecheck` — `model-free`, `required`, profiles `fast`/`full`/`ci` (not
    `hook`), argv `["tsc","--noEmit"]`, owner `typescript-core`, file
    `tsconfig.json`, effect `read-only`.
  - `code-lint` — `model-free`, `required`, profiles `fast`/`full`/`ci` (not
    `hook` or `selftest`), argv `["node","scripts/check-code-lint.mjs"]`
    (`npm run lint:code` in CI), owner `static-analysis`, files
    `.oxlintrc.json`, `scripts/check-code-lint.mjs`,
    `scripts/lib/fixtures/oxlint-baseline.json` and
    `scripts/lib/code-lint.test.mjs`, effect `read-only` (ADR-0014).
  - `staleness-tests`, `rust-luminary-tests` and `typed-tests` — `model-free`,
    `required`, profiles `full`/`ci`/`hook`, `temp-fixture-write`; exact argv
    `node --test scripts/check-staleness.test.mjs`,
    `node --test skills/rust-luminary/scripts/scan.test.mjs` and
    `node --test src/**/*.test.ts` (rendered shell-safe and quoted as
    `node --test "src/**/*.test.ts"` in package/hook/CI commands).
  - `package.json` scripts and CI workflow match the catalog: `boundaries` and
    `typecheck` are preserved aliases; `docs/pipeline.md` `lint` includes
    `npm run --silent boundaries`; `selftest` stays dependency-free and
    includes test/sensor/eval checks, not `typecheck`/`boundaries`; the
    pre-commit hook includes `boundaries` but not `typecheck` yet.
  - Catalog parity reports 19 checks, 4 profiles and 8 intentional
    differences with 0 errors/warnings (verified by the guardrail test and
    `node scripts/check-catalog.mjs`).

### Dependency-cruiser boundary rules — 12 strict `error` rules

`.dependency-cruiser.mjs` has 12 rules, all `severity: "error"`, no warnings or
ignore rules: the 9 SPEC-0192 baseline rules plus `capability-purity`
(SPEC-0198), `cli-library-confinement` (ADR-0011) and `adapter-purity`
(SPEC-0199), so there were 11 rules before the SPEC-0199 adapter rule. Options
use the pinned `@swc/core` parser (`parser: "swc"`), `tsConfig.fileName:
"tsconfig.json"`, and exclude tests (`.test.(mjs|js|ts)`), `/fixtures/`,
`/templates/`, `evals/`, `docs/`, `backlog/`, `runs/`, `.lane/`, `.pdlc/` and
`node_modules`.

| Rule | Invariant |
| --- | --- |
| `kernel-purity` | `src/kernel/` imports no filesystem, process, git, network, OS, clock, randomness or model built-ins. |
| `kernel-inward-only` | `src/kernel/` imports only `src/kernel/` modules plus the allowed deterministic built-ins (`crypto` / `node:crypto`); never capabilities, adapters, CLI, eval lab, scripts, bin or skills. |
| `capability-purity` | `src/capabilities/` imports only typed capability modules, `src/kernel/` and the deterministic `crypto`/`node:crypto` built-in; never adapters, effects, CLI, eval lab, scripts, bin, skills or package dependencies. |
| `cli-library-confinement` | The approved runtime dependency `commander` may be imported only from `src/cli/**`; kernel, capabilities, adapters, scripts, bin and skills may not import it. |
| `adapter-purity` | `src/adapters/` effect adapters import only adapters, pure capabilities, `src/kernel/` and their explicit allowed Node built-ins (`crypto`, `fs`, `os`, `path`, `url`); never CLI, eval lab, scripts, bin, skills, package dependencies, child processes or network modules. |
| `no-circular` | Production import graph has no cycles. |
| `domain-no-eval-lab` | Non-lab `scripts/lib/` modules do not import `scripts/lib/evals/`; the two legacy debt modules are excluded from the generic rule and constrained per-edge below. |
| `debt-eval-economics-lab` | `scripts/lib/eval-economics.mjs` may import only `evals/cache.mjs` and `evals/runcheck.mjs` from the lab. |
| `debt-review-enforcement-e3-verdict` | `scripts/lib/review-enforcement-e3.mjs` may import only `evals/verdict.mjs` from the lab. |
| `skill-scripts-self-contained` | `skills/*/scripts/` modules import only skill-local modules and Node core built-ins; never repository-only paths. |
| `repo-runtime-no-skills` | `src/`, `scripts/` and `bin/` modules do not import `skills/`; the single baseline `implementation-receipt` exception is constrained below. |
| `debt-implementation-receipt-bootstrap-operational` | `scripts/lib/implementation-receipt.mjs` may import only `skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs` from skills. |

Explicit baseline debt edges (4 edges, 3 modules; each rule carries a
`Removal note:` in `.dependency-cruiser.mjs` and each import is present in the
source):

| Edge | Rule | Owner | Reason | Removal condition |
| --- | --- | --- | --- | --- |
| `scripts/lib/eval-economics.mjs` → `scripts/lib/evals/cache.mjs` | `debt-eval-economics-lab` | `architecture` / eval-harness | Eval-economics still uses eval-lab identity/canonical helpers; ADR-0007/0008 debt retained as explicit exception. | Remove when the shared evidence vocabulary/canonical digest slice lands and these helpers move behind kernel/evidence. |
| `scripts/lib/eval-economics.mjs` → `scripts/lib/evals/runcheck.mjs` | `debt-eval-economics-lab` | `architecture` / eval-harness | Eval-economics still imports infrastructure/repetition helpers from the eval lab runcheck. | Remove with the same shared evidence/canonical digest slice. |
| `scripts/lib/review-enforcement-e3.mjs` → `scripts/lib/evals/verdict.mjs` | `debt-review-enforcement-e3-verdict` | `architecture` / review | Review-enforcement E3 imports the lab verdict `stance` vocabulary. | Remove when the review-enforcement verdict vocabulary moves out of the eval lab. |
| `scripts/lib/implementation-receipt.mjs` → `skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs` | `debt-implementation-receipt-bootstrap-operational` | `architecture` / evidence | Historic reverse import from repository runtime into a portable skill helper (`evaluateTestRun`). | Remove after the evidence-contract slice gives the receipt a repository-owned pure evaluator (or an explicit approved adapter/packaging decision). |

The five earlier `debt-speccheck-*` lab exceptions were already removed by
`SPEC-0156`; the remaining debt edges above are the only allowed exceptions.
Adding a new module or extra edge must fail the gate (`domain-no-eval-lab`,
`skill-scripts-self-contained`, `repo-runtime-no-skills` or the per-edge
allowlists).

## Normative migration rules

### 1. New code defaults to strict native erasable TypeScript

- New shared domain logic, shared effect adapters with real reuse and CLI
  command definitions use strict Node 24 native erasable TypeScript by default
  under the existing capability/domain layout:
  `src/capabilities/<capability>/`; `src/adapters/` only when a shared effect
  adapter has concrete reuse; `src/cli/` only when static dispatch outgrows
  `bin/peritia.mjs`. Follow the current `tsconfig.json` strict/NodeNext/
  `noEmit`/`erasableSyntaxOnly`/`verbatimModuleSyntax` flags and include.
- Use type-only imports, erasable syntax only and `.ts` extensions where the
  dependency is typed; no bundler, emit/build step, second runtime or new
  workspace. Do not add a generic framework, policy engine, schema or
  dependency without an accepted ADR and human decision.
- Pure modules receive facts/decisions and perform no filesystem, process,
  git, network, clock, randomness or model access; effects live in explicit
  adapters/entry points as in [`docs/architecture.md`](../../architecture.md).

### 2. Incremental migration of existing `.mjs` slices

- When touching an existing legacy `.mjs` slice, migrate **one coherent
  capability slice** at a time behind its legacy path as a thin
  wrapper/re-export (or record why migration is deferred). Never bulk-convert
  files.
- Characterize behavior first: preserve exports/signatures, serialized
  output, exit codes, JSON, digests and standalone-skill behavior; compare
  old/new before merge per the `ADR-0007` migration protocol. Keep the old path
  authoritative until the slice passes parity.
- Do not combine behavior changes with typing/location moves in one step;
  separate behavior edits and parity evidence. On failed parity or native
  execution, stop and restore the legacy implementation as authoritative; no
  build step or second runtime may hide a failure.
- Existing `.mjs` files, tests, wrappers and skill helpers are exceptions to
  the new-code default, not precedent; do not sweep or opportunistically
  rewrite them.

### 3. Type and escape-hatch discipline

- In new typed production code, do not add unchecked `any`, blanket
  `@ts-ignore` / `@ts-expect-error`, non-null assertion (`!`) escapes or `as`
  type-assertion escape hatches. Validate unknown/untrusted input at explicit
  boundaries and model outcomes with discriminated states/`unknown` values
  and narrowing instead of assertions.
- Existing legacy files/tests are exceptions to migrate deliberately, not
  precedent; test fixtures may remain `.mjs` unless intentionally migrated.
  If an existing wrapper must preserve a legacy API, keep the escape at the
  thin compatibility seam rather than spreading it into new domain code.
- These escape-hatch rules are lint-enforced by the adopted dev-only
  type-aware Oxlint gate (`ADR-0014`/`SPEC-0212`, `npm run lint:code`):
  `.oxlintrc.json` enables only the declared lint-only rules
  (`typescript/no-explicit-any`, `typescript/no-non-null-assertion`,
  `typescript/no-unsafe-type-assertion`, `typescript/ban-ts-comment`) with all
  rule categories disabled, no formatter and no auto-fix/`--fix`/`--write`.
  Existing findings are an explicit fingerprinted baseline (85 findings across
  16 files on the SPEC-0212 tree; historical SPEC-0210 baseline 84 across 12
  files at `d5a10f6`); new or changed findings and stale baseline entries fail.
  `tsc` still enforces only the strict compiler flags and erasable syntax, not
  the stylistic prohibition itself; removing the 85 baselined assertions is
  separate remediation debt, and judgment about a safer type guard remains
  review work (do not claim automatic rejection beyond the declared rules).

### 4. Tests, placement and discovery

- New typed modules need model-free `node:test` coverage (temporary fixtures,
  cleanup, no model/network or repository/global writes).
- Current executable discovery keeps the legacy `.mjs` globs unchanged:
  `node --test scripts/lib/evals/*.test.mjs`,
  `node --test scripts/lib/*.test.mjs` (including `test-integrity.test.mjs`)
  and `node --test skills/bootstrap-project-harness/scripts/*.test.mjs`.
  SPEC-0207 additionally wires the two previously uncovered standalone suites
  by exact path — `node --test scripts/check-staleness.test.mjs` and
  `node --test skills/rust-luminary/scripts/scan.test.mjs` — once each in
  package `selftest`, `.githooks/pre-commit`, the CI `validate` job and the
  catalog (`staleness-tests`, `rust-luminary-tests`). No tracked test suite is
  left unwired.
- Typed tests live under the existing `tsconfig.json` include `src/**/*.ts`
  and are discovered recursively by Node 24 through the shell-safe quoted
  glob `node --test "src/**/*.test.ts"` in package `selftest`, the pre-commit
  hook, CI and the catalog (`typed-tests`). The quoting is required so the
  shell hands the recursive pattern to Node; `cat`/package scripts must keep
  the quotes, and the catalog renderer quotes only recursive `**` glob
  arguments. The first tracked typed test was
  `src/kernel/contracts/markdown.test.ts`; SPEC-0208 adds
  `src/capabilities/evidence/context-decomposition.test.ts` and both are
  discovered by the same configured quoted glob. Node strips erasable types
  natively with no build/emit step. The SPEC-0207 typed-discovery guardrails in
  `scripts/lib/typescript-migration-rules.test.mjs` and
  `scripts/lib/test-integrity.test.mjs` assert the expected typed test files and
  additive totals instead of pinning exactly one file/six tests (SPEC-0208).
- Adding a test suite requires wiring it into package `selftest`, the
  pre-commit hook, the CI workflow and the catalog with matching `argv`,
  `files` and `testGlobs`, keeping existing `.mjs` globs intact and avoiding
  duplicate discovery. `scripts/lib/check-catalog.mjs` validates safe
  repo-relative globs, rejects shell syntax in argv and duplicate test-file
  discovery, and `scripts/lib/test-integrity.test.mjs` proves the wiring and
  the failing-typed-test exit behavior with temporary fixtures.
- Frozen `.test.ts`/`.test.js` files under `evals/*/fixtures/**` remain
  fixture data, not discovered tests; nothing outside the configured globs
  and wired paths runs automatically.

### 5. Preserved boundaries and future CLI-only confinement

- Preserve `ADR-0008`/`docs/architecture.md` boundaries: pure kernel and
  inward-only kernel imports, no cycles, no domain-to-eval-lab imports except
  the explicit per-edge debt list above, portable skills self-contained, and
  no repository-runtime imports of skills except the named debt edge; pure
  modules do not import effectful modules.
- New shared domain code goes to capability-named typed modules rather than
  adding new `scripts/lib/*.mjs` debt. Existing explicit debt is removed only
  by bounded migration that also updates the boundary config and evidence;
  never add a new debt exception to make a change pass.
- Future CLI-only runtime library confinement (if a later accepted decision
  such as #122/ADR-0011 introduces one) must be confined to `src/cli/` and
  must not leak into `src/capabilities/`, `src/kernel/`, `src/adapters/`,
  scripts, portable skills or the self-contained release closure. Until an
  explicit rule covers it, that confinement remains review-checked; do not
  create a bespoke AST scanner, analyzer or threshold framework to enforce it.

### 6. Exception taxonomy and progression

Every exception must name its kind, owner, reason and removal/exit condition;
the inventory above and its guardrail test keep the baseline explicit.

| Kind | Current baseline | Owner | Reason | Removal / exit condition |
| --- | --- | --- | --- | --- |
| Legacy maintained `.mjs` | 109 production `.mjs` modules (49 top-level CLIs/adapters, 35 `scripts/lib`, 24 eval-lab, 1 `bin/peritia.mjs`) | Capability/architecture maintainers | ADR-0007/SPEC-0125 retained Node ESM/`.mjs` baseline; shared code migrates incrementally. | Migrate one coherent slice behind a thin wrapper with old/new parity; no bulk conversion. |
| Compatibility wrapper | 2 (`scripts/lib/tdd-signature.mjs`, `scripts/lib/evals/speccheck.mjs`) | Capability/kernel owner + architecture | Preserve existing legacy module paths and exports during migration. | Retire when all callers import the typed owner directly and export/behavior parity is recorded; keep behavior unchanged until then. |
| Portable skill | 17 non-test helpers (7 `.mjs` + 10 `.py`) under `skills/*/scripts/` | Skill owner + architecture | Distributed skill directories must stay self-contained and work outside the checkout. | Change only with the skill owner via an explicit packaging/adapter decision; never import repository paths. |
| Frozen corpus/fixture | 514 `evals/` files (17 cases + 493 fixtures), 22 contract fixtures, 12 `scripts/lib/fixtures`, 1 stream fixture, 6 skill fixtures, 252 tracked `runs/` files, historical `docs/evals`/`docs/specs`/`docs/decisions` | Eval-harness/evidence/capability owners | Historical provenance and fixtures are immutable evidence; rehashing or rewriting destroys meaning. | Replace only by explicit new spec/ADR preserving provenance; tests use temp copies; fixtures stay `.mjs`/JSON unless intentionally migrated. |
| Generated/template | 46 bootstrap template files, 3 issue templates, 1 PR template; 0 committed emit/build outputs | Bootstrap/docs maintainers | Consuming-project template content or repository templates, not Peritia runtime modules; no build output exists. | Regenerate/update in the owning skill/docs change; never treat templates as typechecked source or add a build step for them. |

Deferred decisions (not adopted here, no silent expansion):

- **Biome / ESLint / formatter:** remain not adopted per the `SPEC-0153` pilot
  result ([`docs/evals/architecture-tooling.md`](../../evals/architecture-tooling.md))
  and the `SPEC-0210` evaluation
  ([`docs/analysis/architecture/static-analysis-evaluation.md`](../architecture/static-analysis-evaluation.md)):
  Biome 2.6.11 failed coverage/noise criteria and its `check` includes
  formatting; ESLint 10.17.0 + typescript-eslint 8.76.0 failed TypeScript 7
  peer compatibility and is heavier. `SPEC-0212`/`ADR-0014` adopts only the
  exact-pinned dev-only lint-only type-aware Oxlint gate (`npm run lint:code`)
  for the four declared escape-hatch rules with an explicit fingerprinted
  baseline; no Biome/ESLint config/dependency, formatter, auto-fix,
  `--fix`/`--write` or bulk formatting is authorized.
- **Property/mutation testing (#123):** remains a separate deferred decision;
  no property framework or mutation tool is added.
- **Coverage and arbitrary quotas:** no coverage floor, line/function quota or
  type-percentage threshold is created; CI's
  `--experimental-test-coverage` on the eval-harness suite is a report only.
  Quality ratchets require a measured baseline and human approval; no new
  gate/policy/agent layer, custom AST scanner or threshold framework.

## Executable versus review-only rules

| Rule area | Status at baseline |
| --- | --- |
| Strict flags, include, type errors, erasable syntax, verbatim type-only imports | Executable: `npm run typecheck` (`tsc --noEmit`, catalog required fast/full/ci; CI; not hook/selftest). Guardrail test exercises positive/negative temp fixtures. |
| Import boundaries (kernel purity/inward, no cycles, domain-no-eval-lab, skill self-containment, repo-runtime-no-skills, explicit per-edge debt allowlists) | Executable: `npm run boundaries` / `npm run --silent boundaries` (catalog required fast/full/ci/hook; CI, pipeline lint, pre-commit). Guardrail test exercises positive/negative fixtures with the pinned config/tool. |
| Catalog/package/CI/hook/pipeline wiring parity and packages pinned | Executable: `node scripts/check-catalog.mjs` (`npm run check:catalog`, catalog required fast/full/ci; CI) plus guardrail assertions. |
| Test discovery and coverage of tracked suites | Executable: package `selftest`, pre-commit hook, CI `validate` and catalog `lib-tests`/`staleness-tests`/`rust-luminary-tests`/`typed-tests`; `test-integrity.test.mjs` proves non-vacuous discovery and a failing typed fixture exits nonzero. |
| Model-free unit/harness tests and native Node 24 `.ts` execution | Executable: `node --test` suites (including quoted recursive `src/**/*.test.ts`) and direct Node 24 import/execution; no build. |
| No new `any`, `@ts-ignore`/`@ts-expect-error`, non-null or `as` escapes; explicit boundary validation/discriminated unknown states | Executable rules: `npm run lint:code` (catalog required fast/full/ci; CI mandatory; not hook/selftest) runs type-aware Oxlint lint-only `.oxlintrc.json` over `src/**/*.ts` against the explicit fingerprinted baseline (85 current findings across 16 files; historical 84/12 at `d5a10f6`); new/changed findings or stale entries fail closed, no formatter/auto-fix. `tsc` itself still does not reject them; baseline rationale quality and choosing a type guard remain review work. |
| Coherent-slice migration, thin-wrapper parity, no behavior+typing change in one move, stop/rollback protocol | Review-only change discipline backed by required evidence; not a gate. |
| Exception taxonomy/owner/removal accuracy and future CLI-only library confinement | Review-checked; inventory/config consistency is guarded, but new unsupported conventions are not automatically rejected beyond the existing import/lint rules. |
| Runtime value purity beyond import-graph rules, template/fixture immutability, deferred Biome/ESLint/formatter/property/coverage decisions | Review-only (some module-specific purity source tests exist, but there is no global analyzer); the adopted Oxlint gate is lint-only and makes no semantic/formatter/security claim. |

## Related records

- [`docs/architecture.md`](../../architecture.md) — normative layout, purity,
  dependency direction, kernel and thin-CLI rules.
- [`ADR-0007`](../../decisions/ADR-0007-modular-node-typescript-core.md) —
  incremental strict TypeScript adoption, migration protocol and rollback.
- [`ADR-0008`](../../decisions/ADR-0008-narrow-pure-kernel.md) — narrow pure
  kernel, dependency-cruiser gate and debt exceptions.
- [`SPEC-0192`](../../specs/active/SPEC-0192-typescript-migration-rules-and-boundary-ratchet-baseline.md)
  — this baseline slice.
- [`docs/evals/typescript-migration-rules.md`](../../evals/typescript-migration-rules.md)
  — commands, observed results, fixture outcomes and limits.
- [`ADR-0014`](../../decisions/ADR-0014-type-aware-oxlint-dev-only-adoption.md)
  — approved dev-only lint-only Oxlint adoption and explicit baseline.
- [`docs/evals/code-lint-adoption.md`](../../evals/code-lint-adoption.md) —
  SPEC-0212 commands, current/historical finding counts, baseline triage and
  negative-control evidence.
- [`docs/evals/test-integrity.md`](../../evals/test-integrity.md) — SPEC-0207
  wiring commands, counts, failing-typed-test probe and limits.
- [`docs/evals/architecture-tooling.md`](../../evals/architecture-tooling.md)
  — SPEC-0153 tooling pilot and Biome decision.
- [`docs/evals/architecture-boundaries.md`](../../evals/architecture-boundaries.md)
  and [`docs/evals/architecture-kernel.md`](../../evals/architecture-kernel.md)
  — boundary-gate and kernel baselines.
- [`CONTRIBUTING.md`](../../../CONTRIBUTING.md) — contributor-facing checks and
  migration pointer.
