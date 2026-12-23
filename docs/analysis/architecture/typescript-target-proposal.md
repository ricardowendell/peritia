# Strict-TypeScript target proposal and ADR-0007 evolution migration inventory

Status: **read-only proposal and current-state inventory** for `SPEC-0227`
(`V2.33.0` Phase 1B, issues `#106`/`#121`, `TASK-203`). This page is analysis
and evidence only. It records a proposal to evolve
[`ADR-0007`](../../decisions/ADR-0007-modular-node-typescript-core.md) toward
strict TypeScript as the target for maintained Node runtime code, with a
pinned current inventory and staged rollout. **ADR-0007 remains accepted,
unchanged and un-superseded until a separate human gate accepts an evolution.**
Nothing here adopts or performs a flag-day conversion, bulk rename, build step,
bundler, new runtime dependency, generated-code step, migration or production
configuration change.

- **Pinned observed Peritia revision:** `2fa90983b5fa5354de8c771c60b23fb42f3d5e3c`
  (`2fa9098`, base of the `SPEC-0227` worktree; every count and path below was
  observed at that checkout).
- **Observed host and tools:** Darwin `27.2.0` arm64 (single macOS host), Node
  `v24.22.3`, npm `11.19.1`, Git `2.56.1`. Pinned `devDependencies`:
  `typescript@7.0.2`, `@types/node@24.19.5`, `dependency-cruiser@18.9.1`,
  `@swc/core@1.16.31`, `fast-check@5.0.1`, `oxlint@1.98.0`,
  `oxlint-tsgolint@7.1.2000`, `@stryker-mutator/core@10.2.0`; runtime
  `dependencies`: `commander@15.1.0` only (`package.json`).
- **Companion evidence (commands, observed counts, gates and limits):**
  [`docs/evals/architecture-governance-refresh.md`](../../evals/architecture-governance-refresh.md).
- **Phase 1A cross-reference:**
  [`docs/analysis/architecture/contract-semantic-refresh.md`](contract-semantic-refresh.md)
  and its companion evidence
  [`docs/evals/contract-semantic-refresh.md`](../../evals/contract-semantic-refresh.md).
  The Phase 1A tiered schema/strict-type target matrix and this ADR-0007 target
  proposal are **non-preempting proposals for separate human gates**. Neither
  approves nor narrows the other; both use the same recorded deferral list
  below, so there are **no conflicting deferral lists**.

## 1. Method, actual-versus-proposed labels and limits

- **Actual (observed fact):** a file, count, rule, gate or module exists in the
  checkout at `2fa9098` and was observed by the read-only commands recorded in
  the companion evidence page.
- **Proposal:** a target, exception policy, stage or retirement condition
  described in §5–§10 below. A proposal is not adopted, scheduled or authorized
  by this page.
- **Proposal-only status:** the ADR-0007 evolution itself is a proposal awaiting
  a separate human decision. Existing accepted ADRs (`ADR-0007`, `ADR-0008`,
  `ADR-0009`, `ADR-0010`, `ADR-0011`, `ADR-0014`, `ADR-0015`) remain as written.
- **Limits:** static single-host inventory at `2fa9098`; no Linux/Windows
  execution, live CI run, timing/performance measurement, typecheck of legacy
  `.mjs`, compiler-cost measurement or semantic SOLID/cohesion analysis was run.
  Historical pages (including
  [`typescript-migration-rules.md`](typescript-migration-rules.md)) are snapshots
  at their recorded bases and are not rewritten here; where their counts differ
  from the current observed counts, this page records the current facts
  explicitly.

## 2. Current ADR-0007 and related decision baseline (Actual)

- [`ADR-0007`](../../decisions/ADR-0007-modular-node-typescript-core.md)
  (`Status: Accepted`, line 3) keeps one Node 24 ESM package, adopts strict
  TypeScript **incrementally for new shared domain logic only**, makes TypeScript
  a development-time `tsc --noEmit` boundary with no emit/build/bundler, keeps
  legacy entry points as thin wrappers during migration, organizes by
  capability/domain, and keeps the evaluation lab out of runtime dependencies
  (`ADR-0007` lines 29–64). It records a migration protocol and stop/rollback
  conditions (`ADR-0007` lines 103–127) and a portability/distribution boundary
  (`ADR-0007` lines 129–142).
- [`ADR-0008`](../../decisions/ADR-0008-narrow-pure-kernel.md) accepts the narrow
  pure `src/kernel/` and the dependency-cruiser boundary gate; it keeps pure
  kernel modules deterministic/effect-free and bounded, and treats remaining
  debt as explicit per-edge exceptions.
- [`ADR-0009`](../../decisions/ADR-0009-explicit-review-enforcement-and-provenance.md)
  separates pure assessment from the explicit enforced review boundary and
  producer provenance; [`ADR-0010`](../../decisions/ADR-0010-project-local-evidence-store.md)
  owns the project-local evidence store contract; [`ADR-0011`](../../decisions/ADR-0011-commander-cli-runtime-dependency.md)
  records `commander@15.1.0` as the single exact-pinned runtime CLI dependency
  confined to `src/cli/**`; [`ADR-0014`](../../decisions/ADR-0014-type-aware-oxlint-dev-only-adoption.md)
  records the dev-only lint-only type-aware Oxlint baseline; [`ADR-0015`](../../decisions/ADR-0015-additive-cli-contract-v2-for-evidence-bundle-verbs.md)
  records the additive CLI contract v2.
- Normative migration rules and the exception taxonomy live in
  [`docs/analysis/architecture/typescript-migration-rules.md`](typescript-migration-rules.md);
  the executable architecture rules live in
  [`docs/architecture.md`](../../architecture.md),
  [`tsconfig.json`](../../../tsconfig.json),
  [`.dependency-cruiser.mjs`](../../../.dependency-cruiser.mjs) and
  [`.github/workflows/skills.yml`](../../../.github/workflows/skills.yml).

## 3. Maintained TypeScript inventory (Actual, 54 tracked `src/**/*.ts`)

Observed command: `git ls-files 'src/**/*.ts'` → **54 files = 52 non-test
modules + 2 typed tests**. There are no `.tsx`, `.mts` or `.cts` files under
`src/`. `tsconfig.json` includes exactly `["src/**/*.ts"]` and enables strict
spelling; Node 24 executes these files natively without emit.

| Directory | Files | Non-test modules | Typed tests | Current content |
| --- | ---: | ---: | ---: | --- |
| `src/adapters/activation/` | 6 | 6 | 0 | `executor.ts`, `filesystem.ts`, `lock.ts`, `observation.ts`, `recovery.ts`, `state-store.ts` (SPEC-0199 typed effect adapters) |
| `src/adapters/evidence/` | 4 | 4 | 0 | `bundle-io.ts`, `filesystem-io.ts`, `git-observation.ts`, `store-io.ts` |
| `src/capabilities/evidence/` | 19 | 18 | 1 | evidence contract/eligibility/review-gate/implementation-receipt/tdd-signature/store/bundle/assurance-projection/review-ready/context barrel + eight `context/*` modules (`analyze`, `assess`, `contract`, `handover`, `normalize`, `primitives`, `projections`, `render`), plus `context-decomposition.test.ts` |
| `src/capabilities/exploration/` | 1 | 1 | 0 | `experiment-contract.ts` |
| `src/capabilities/profiles/` | 16 | 16 | 0 | `model.ts`, `resolver.ts`, `builtins.ts`, `discovery.ts`, `first-run.ts`, `activation.ts` barrel, ten pure modules under `activation/` (`model.ts`, `ownership.ts`, `apply-plan.ts`, `rollback-plan.ts`, `recovery.ts`, `safety-state.ts`, `contracts/{backup,receipt,journal,lock}.ts`) |
| `src/cli/` | 6 | 6 | 0 | `main.ts`, `errors.ts`, `registry.ts`, `evidence-registry.ts`, `commands/capabilities.ts`, `commands/evidence.ts` |
| `src/kernel/contracts/` | 2 | 1 | 1 | `markdown.ts`, `markdown.test.ts` |
| **Total** | **54** | **52** | **2** | |

Complete sorted `src/**/*.ts` inventory at `2fa9098`:

```text
src/adapters/activation/executor.ts
src/adapters/activation/filesystem.ts
src/adapters/activation/lock.ts
src/adapters/activation/observation.ts
src/adapters/activation/recovery.ts
src/adapters/activation/state-store.ts
src/adapters/evidence/bundle-io.ts
src/adapters/evidence/filesystem-io.ts
src/adapters/evidence/git-observation.ts
src/adapters/evidence/store-io.ts
src/capabilities/evidence/assurance-projection.ts
src/capabilities/evidence/bundle.ts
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
src/capabilities/evidence/review-ready.ts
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
src/cli/commands/evidence.ts
src/cli/errors.ts
src/cli/evidence-registry.ts
src/cli/main.ts
src/cli/registry.ts
src/kernel/contracts/markdown.test.ts
src/kernel/contracts/markdown.ts
```

Other tracked `.ts` files in the checkout are **outside** the typed baseline
(68 tracked `.ts` total = 54 under `src/` + 14 elsewhere): 13 frozen evaluation
fixture `.ts` files under `evals/bootstrap-project-harness/fixtures/**`
(`src/index.ts` and two `test/index.test.ts`) and
`evals/implement-from-prompt/fixtures/1/src/index.ts`, plus one analysis spike
candidate `docs/analysis/language-readiness/candidate.ts`. None is typechecked
by `tsconfig.json`; dependency-cruiser excludes `/fixtures/`, `/templates/`,
`evals/` and `docs/`.

The historical migration rules page
[`typescript-migration-rules.md`](typescript-migration-rules.md) records an
earlier baseline snapshot (for example 50 current modules at its last recorded
refresh). Its inventory is not rewritten here; this page's counts are the
current observed facts at `2fa9098`.

## 4. Legacy maintained `.mjs` inventory (Actual, 117 production modules)

Observed totals: **117 repo-side legacy production `.mjs` modules = 1 `bin` +
53 top-level `scripts/*.mjs` + 39 `scripts/lib/*.mjs` + 24
`scripts/lib/evals/*.mjs`**. No bulk conversion is authorized.

| Surface | Count | Status / role |
| --- | ---: | --- |
| `bin/peritia.mjs` | 1 | Thin static CLI dispatcher/help wrapper; 942 lines; lazy import of typed `src/cli/` families; no business rules. |
| Top-level `scripts/*.mjs` (non-test) | 53 | Legacy CLIs, check/adapter entry points and compatibility entry points; remain authoritative until migrated behind thin wrappers. |
| Top-level `scripts/lib/*.mjs` (non-test) | 39 | Domain, contract and effect-adapter modules; includes eight compatibility wrappers/facades. |
| `scripts/lib/evals/*.mjs` (non-test lab) | 24 | Isolated evaluation lab; includes the `speccheck.mjs` Partial wrapper. |
| **Total repository-side legacy production `.mjs`** | **117** | `1 + 53 + 39 + 24`. |

Top-level `scripts/*.mjs` non-test entry points/adapters (53, sorted):

```text
activation-apply.mjs activation-rollback.mjs adr-transaction.mjs audit-eval-economics.mjs
backlog-comment.mjs capability-discovery.mjs capability-profile.mjs check-capability-transparency.mjs
check-catalog.mjs check-changed-specs.mjs check-code-lint.mjs check-consumer-smoke.mjs check-controlled-language.mjs
check-correction-corpus.mjs check-decision-corpus.mjs check-decision-replay.mjs check-dependency-baseline.mjs check-discovery-protocol.mjs check-docs-assurance.mjs check-eval-run.mjs check-evidence.mjs check-prose.mjs check-review-gate.mjs
check-sensor-parity.mjs check-staleness.mjs check-tdd-signature.mjs classify-eval.mjs compress-eval.mjs compress.mjs
deviant-eval.mjs domain-projection.mjs eval.mjs evidence-assurance.mjs evidence-bundle.mjs evidence-context.mjs
evidence-review-ready.mjs experiment-contract.mjs implementation-contract.mjs implementation-receipt.mjs profile-init.mjs
project-doctor.mjs related-eval.mjs related-log.mjs related.mjs release-archive.mjs review-packet.mjs
run-controlled-language-screen.mjs run-review-enforcement-e3.mjs spec-check.mjs spec-contract.mjs stability-eval.mjs
validate-skills.mjs
```

Non-test top-level `scripts/lib/*.mjs` (39, sorted):

```text
activation-io.mjs authority-json.mjs backlog-comment.mjs backlog-tasks.mjs capability-transparency.mjs
check-catalog.mjs classify.mjs compress-fixtures.mjs compress.mjs controlled-language-screen.mjs
controlled-language.mjs correction-proposal.mjs decision-contract.mjs decision-frontier.mjs decision-integrity.mjs
decision-replay.mjs discovery-protocol.mjs docs-assurance.mjs domain-projection.mjs eval-economics.mjs
evidence-adapter.mjs evidence-assurance.mjs evidence-bundle.mjs evidence-context.mjs evidence-contract.mjs
evidence-review-ready.mjs evidence-store-io.mjs implementation-contract.mjs implementation-receipt.mjs prose.mjs
related-log.mjs related.mjs release-archive.mjs review-collector.mjs review-enforcement-e3.mjs review-gate.mjs
spec-contract.mjs tdd-signature.mjs workflow-security.mjs
```

Non-test `scripts/lib/evals/*.mjs` (24, sorted):

```text
agent.mjs assertions.mjs cache.mjs commands.mjs events.mjs evidence.mjs execute.mjs fixture.mjs
glob.mjs interpreter.mjs isolation.mjs judge.mjs kinds.mjs leak.mjs parse.mjs rejudge.mjs report.mjs
result.mjs runcheck.mjs runs.mjs schedule.mjs speccheck.mjs transcript.mjs verdict.mjs
```

### 4.1 Compatibility wrappers/facades (Actual, 8)

These existing legacy paths are compatibility surfaces, not new typed owners.
They keep their legacy import paths/exports/behavior for current callers and
are exceptions under the migration rules:

| Wrapper path | Lines | Current behavior |
| --- | ---: | --- |
| `scripts/lib/tdd-signature.mjs` | 9 | Thin re-export over `src/capabilities/evidence/tdd-signature.ts` (4 exports). |
| `scripts/lib/evidence-contract.mjs` | 35 | Thin re-export over `src/capabilities/evidence/contract.ts` and `eligibility.ts`. |
| `scripts/lib/review-gate.mjs` | 25 | Thin re-export over `src/capabilities/evidence/review-gate.ts`. |
| `scripts/lib/review-collector.mjs` | 28 | Thin re-export over `src/adapters/evidence/git-observation.ts`. |
| `scripts/lib/implementation-receipt.mjs` | 31 | Injection wrapper over `implementation-receipt.ts`: injects `evaluateTestRun` from the portable skill helper and `tdd-signature` reader; still the single repo-to-skill debt edge. |
| `scripts/lib/evidence-store-io.mjs` | 31 | Thin re-export over `src/adapters/evidence/store-io.ts`. |
| `scripts/lib/activation-io.mjs` | 28 | Zero-behavior re-export facade over `src/adapters/activation/{executor,filesystem,lock,observation}.ts`; 10 existing exports and async/error identity preserved. |
| `scripts/lib/evals/speccheck.mjs` | 188 | Partial re-export of `asListForCorpus`, `parseFrontmatter`, `section` from `src/kernel/contracts/markdown.ts`; retains lab-owned spec-check helpers (`acceptanceCount`, `taskNumber`, `specRef`, `findSpec`, `checkSpec`). |

`bin/peritia.mjs` is the thin static CLI entry path over legacy `scripts/*.mjs`
operations, not a business-rule module; it additionally lazy-imports
`src/cli/main.ts`.

### 4.2 Test modules (Actual)

| Surface | Count | Discovery |
| --- | ---: | --- |
| `scripts/lib/*.test.mjs` | 69 | `node --test scripts/lib/*.test.mjs` in package/selftest, hook, CI and catalog `lib-tests`. |
| `scripts/lib/evals/*.test.mjs` | 26 | `node --test scripts/lib/evals/*.test.mjs` in selftest/hook; CI adds `--experimental-test-coverage` (report only). |
| `skills/bootstrap-project-harness/scripts/*.test.mjs` | 9 | `node --test skills/bootstrap-project-harness/scripts/*.test.mjs` in selftest/hook/CI/catalog `bootstrap-tests`. |
| `scripts/check-staleness.test.mjs` | 1 | Exact path in package selftest, hook, CI and catalog `staleness-tests`. |
| `skills/rust-luminary/scripts/scan.test.mjs` | 1 | Exact path in package selftest, hook, CI and catalog `rust-luminary-tests`. |
| `src/**/*.test.ts` | 2 | Quoted `node --test "src/**/*.test.ts"` in package selftest, hook, CI and catalog `typed-tests`; currently `src/capabilities/evidence/context-decomposition.test.ts` and `src/kernel/contracts/markdown.test.ts`. |
| **Total wired `.test.mjs`** | **106** | `69 + 26 + 9 + 1 + 1`; every tracked wired suite is matched by a configured gate. |
| **Total wired test modules (`.mjs` + `.ts`)** | **108** | `106 + 2`. |

`git ls-files '*.test.mjs'` lists **108** tracked files: the 106 wired suites
plus two frozen bootstrap fixture copies
(`evals/bootstrap-project-harness/fixtures/14/test/index.test.mjs` and
`.../15/test/index.test.mjs`). `git ls-files '*.test.ts'` lists 4 files: the 2
`src/` typed tests plus 2 frozen fixture `.test.ts` inputs under
`evals/bootstrap-project-harness/fixtures/{17,18}/test/index.test.ts`. Frozen
evaluation fixtures also contain 10 `.test.js` files. Fixture tests under
`evals/*/fixtures/**` are example project data, excluded by the boundary gate
and never discovered by the repository test runner.

## 5. Consumers and direct typed-module references (Actual)

- **23 production `.mjs` modules reference a `.ts` module directly** (static
  imports/re-exports or `bin/peritia.mjs`'s lazy dynamic import):
  `bin/peritia.mjs`; `scripts/capability-discovery.mjs`,
  `scripts/capability-profile.mjs`, `scripts/check-review-gate.mjs`,
  `scripts/experiment-contract.mjs`, `scripts/profile-init.mjs`,
  `scripts/project-doctor.mjs`, `scripts/review-packet.mjs`; and the
  wrappers/composition modules `scripts/lib/activation-io.mjs`,
  `scripts/lib/domain-projection.mjs`, `scripts/lib/evals/speccheck.mjs`,
  `scripts/lib/evidence-assurance.mjs`, `scripts/lib/evidence-bundle.mjs`,
  `scripts/lib/evidence-context.mjs`, `scripts/lib/evidence-contract.mjs`,
  `scripts/lib/evidence-review-ready.mjs`, `scripts/lib/evidence-store-io.mjs`,
  `scripts/lib/implementation-contract.mjs`,
  `scripts/lib/implementation-receipt.mjs`, `scripts/lib/review-collector.mjs`,
  `scripts/lib/review-gate.mjs`, `scripts/lib/spec-contract.mjs`,
  `scripts/lib/tdd-signature.mjs`.
- **33 `.test.mjs` modules reference `.ts` modules** in their imports/assertions
  (model-free tests remain `.mjs` except the two `src/**/*.test.ts` suites).
- **27 non-test typed modules have no direct production `.mjs` importer** and
  are reached through typed barrels/internal imports/tests: the ten pure modules
  under `src/capabilities/profiles/activation/` (the barrel
  `activation.ts` is the public path); the eight `evidence/context/*` internals;
  `src/adapters/activation/recovery.ts`, `src/adapters/activation/state-store.ts`,
  `src/adapters/evidence/filesystem-io.ts`; `src/capabilities/profiles/builtins.ts`;
  and `src/cli/{commands/capabilities,commands/evidence,errors,evidence-registry,registry}.ts`
  (`src/cli/main.ts` is reached by the lazy import from `bin/peritia.mjs`).
- **CLI entry points:** `bin/peritia.mjs` (942 lines) is the single executable
  `bin` entry point; it statically dispatches legacy `scripts/*.mjs` targets and
  lazy-loads the typed Commander families in `src/cli/`. The 53 top-level
  `scripts/*.mjs` files are direct executable/CLI/check entry points (listed in
  §4), and `scripts/lib/evals/speccheck.mjs` is consumed by
  `scripts/spec-check.mjs`.
- **Portable skill consumers:** `skills/` has 18 `SKILL.md` directories, 33
  files under `skills/*/scripts/` (7 non-test `.mjs` helpers: 6 under
  `skills/bootstrap-project-harness/scripts/` and
  `skills/rust-luminary/scripts/scan.mjs`; 10 `.test.mjs`; 10 Python files under
  `skills/python-luminary/scripts/`; and 6 fixture JSON files). Portable helpers
  are self-contained and do not import repository paths; the single reverse
  repository→skill import is the recorded debt edge in
  `scripts/lib/implementation-receipt.mjs` →
  `skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs`.

## 6. Dependency, cycle and boundary facts (Actual)

- **Boundary graph observed at `2fa9098`:** `npm run --silent boundaries`
  reports **185 modules, 594 dependencies cruised, 0 violations** and no
  circular dependency. The 185 nodes are 176 repository production modules
  (1 kernel, 35 capabilities, 10 adapters, 6 CLI, 1 `bin`, 53 top-level
  scripts, 39 `scripts/lib`, 24 eval lab, 7 skill `.mjs`) plus 9 external nodes
  (8 Node built-ins and `node_modules/commander/index.js`).
- **Rules:** [`.dependency-cruiser.mjs`](../../../.dependency-cruiser.mjs) has
  **13 strict `severity: "error"` rules**, no warnings/ignores: 10 general
  boundary/purity/confinement/cycle/skill rules (`kernel-purity`,
  `kernel-inward-only`, `capability-purity`, `adapter-purity`,
  `evidence-git-observation-effects`, `cli-library-confinement`, `no-circular`,
  `domain-no-eval-lab`, `skill-scripts-self-contained`,
  `repo-runtime-no-skills`) plus 3 per-edge debt allowlists
  (`debt-eval-economics-lab`, `debt-review-enforcement-e3-verdict`,
  `debt-implementation-receipt-bootstrap-operational`).
- **Explicit debt (4 edges, 3 modules):**
  `scripts/lib/eval-economics.mjs` → `scripts/lib/evals/cache.mjs` and
  `scripts/lib/evals/runcheck.mjs`;
  `scripts/lib/review-enforcement-e3.mjs` → `scripts/lib/evals/verdict.mjs`;
  `scripts/lib/implementation-receipt.mjs` →
  `skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs`.
  Each has a `Removal note:` in the config; there are no other debt edges.
- **TypeScript compiler/gate facts:** `tsconfig.json` uses `target: ES2024`,
  `module`/`moduleResolution: NodeNext`, `strict`, `noEmit`,
  `verbatimModuleSyntax`, `noUncheckedIndexedAccess`,
  `exactOptionalPropertyTypes`, `erasableSyntaxOnly`, `noImplicitOverride`,
  `noFallthroughCasesInSwitch`, `forceConsistentCasingInFileNames`,
  `allowImportingTsExtensions`, and includes only `src/**/*.ts`.
  `package.json` has `"type": "module"`, `engines.node >=24`, scripts
  `typecheck` (`tsc --noEmit`) and `boundaries`
  (`depcruise --config .dependency-cruiser.mjs src scripts bin skills/*/scripts`),
  no `build` script and no bundler. Committed build/emit output is zero.
- **Gate wiring:** CI `.github/workflows/skills.yml` (`ubuntu-24.04`, Node 24)
  runs `npm ci --ignore-scripts --no-audit --no-fund`, `npm run boundaries`,
  `npm run typecheck`, catalog, docs assurance, skills validation, eval check,
  changed-spec validation, tests (including the quoted typed test glob), sensor
  parity, consumer smoke and third-party-skill guard; no required step has
  `continue-on-error`. The check catalog has **20 checks, 4 profiles, 8
  intentional differences**; `typecheck` is required in `fast`/`full`/`ci` but
  not `hook` or `selftest`; `boundaries` is required in
  `fast`/`full`/`ci`/`hook` and in pipeline `lint`; `selftest` does not include
  `typecheck` or `boundaries`. `scripts/lib/typescript-migration-rules.test.mjs`
  (8/8 tests) verifies tsconfig flags/include, package/CI/catalog wiring and
  boundary fixtures. The older "selftest stays dependency-free" wording in
  `ADR-0008` and historical pages remains a recorded docs debt (DR-1) and is not
  rewritten here.

## 7. Exact target scope and exceptions (Proposal only)

**Target scope (proposal; requires human approval):** strict Node 24 erasable
TypeScript becomes the **target language for maintained Node runtime code** —
the existing `src/**/*.ts` tree plus the repository-side runtime surfaces that
remain maintained today: `bin/peritia.mjs`, top-level `scripts/*.mjs` (53),
`scripts/lib/*.mjs` (39) and, **last and only after the harness gate**,
`scripts/lib/evals/*.mjs` (24). Migration is incremental by coherent slice
behind compatibility wrappers; target placement follows the accepted
capability-oriented layout (`src/capabilities/<capability>/`, `src/adapters/`
only for shared reuse effect adapters, `src/cli/` only where static dispatch
is replaced, `src/kernel/` only for admitted shared pure primitives). Existing
`.ts` modules and their tests remain where they are. Academic or historical
material is not target source.

| Surface | Current actual count at `2fa9098` | Proposal status | Reason / exit condition |
| --- | ---: | --- | --- |
| Maintained `src/**/*.ts` | 54 tracked (52 non-test + 2 typed tests) | **In target (already strict TS)** | Existing typed baseline; continue strict/erasable/no-emit and parity tests. |
| `bin/peritia.mjs` | 1 file, 942 lines | **Target, last CLI stage** | Thin dispatcher; change only with frozen CLI contract parity and a bounded CLI slice; never a business-rule module. |
| Top-level `scripts/*.mjs` | 53 non-test CLIs/adapters | **Target, staged slices** | Move coherent domain/CLI behavior to typed modules behind legacy path/wrapper; keep CLI/help/exit/JSON identical. |
| `scripts/lib/*.mjs` | 39 non-test modules (includes 8 wrappers) | **Target, staged pure/effect slices** | Coherent capability slices with old/new export, serialized output/exit/digest parity; wrappers remain until retirement conditions. |
| `scripts/lib/evals/*.mjs` | 24 non-test lab modules + 26 tests | **Deferred / exception until harness gate** | Isolated evaluation lab is frozen by `docs/pipeline.md` Harness freeze (since SPEC-0081); convert only after an explicit human harness decision and new approved spec; lab may import kernel, never reverse. |
| Skill-local scripts `skills/*/scripts/*` | 7 non-test `.mjs` + 10 Python + 10 `.test.mjs` + 6 fixture JSON; 18 skill directories | **Exception (not target)** | Portable skill directories must stay self-contained and work outside the checkout; no repository imports; change only with skill owner and explicit packaging/adapter decision (`ADR-0007` lines 129–142; `docs/architecture.md` rule 7). |
| Frozen/fixture corpora | `evals/` 514 files (17 `cases.md`, 493 fixtures, incl. 13 `.ts`, 10 `.js`, 2 `.test.mjs`, 2 `.test.ts`); `contracts/**/fixtures/` 24 (11 evidence + 13 review); `scripts/lib/fixtures/` 13 JSON; skill fixtures 6 JSON; stream fixture 1; tracked `runs/` 273 files (75 top-level files incl. README + 198 metrics) | **Exception (never converted in place)** | Historical provenance and fixtures are immutable evidence; replace only by explicit new spec/ADR preserving provenance; tests use temp copies; fixtures stay as data unless intentionally migrated by a slice. |
| Historical documentation/specs/evals/ADRs | `docs/evals/` 212 tracked files (113 top-level `.md` + 2 JSON + 97 experiment files); `docs/specs/` historical/active (112 active specs); `docs/decisions/` 16 Markdown (15 ADRs + README); `docs/analysis/` 481 files | **Exception (not runtime source)** | Durable historical record/prose; never made typechecked runtime source; never rewritten for migration. |
| Templates/generated surfaces | 46 bootstrap template files; 3 issue templates; 1 PR template; 0 committed emit/build outputs | **Exception (not source)** | Consuming-project/template content, not Peritia runtime; never typechecked as repository source; no build step is added. |
| Analysis spike candidate | `docs/analysis/language-readiness/candidate.ts` | **Exception (historical/spike)** | Not production code and outside `tsconfig.json`; retained as analysis material. |
| Dependency boundary | `commander@15.1.0` runtime; 8 pinned dev tooling packages; zero other runtime deps | **Unchanged** | `commander` remains confined to `src/cli/**` (`ADR-0011`); no bundler/build step/new runtime dependency/generated-code step in this proposal. |

## 8. Compatibility wrapper lifetime and retirement conditions (Proposal)

Every wrapper stays authoritative at its existing path until **all** of the
following hold for a bounded, approved slice:

1. all callers/tests import the typed owner directly (no remaining production
   import of the legacy path);
2. export-surface parity, behavior/output/exit/digest parity and existing
   characterization fixtures are recorded green (ADR-0007 protocol);
3. the slice's boundary/configuration, guardrail test, catalog/CI/docs wiring
   and archive/consumer checks are updated together without rewriting frozen
   fixtures or historical evidence;
4. the owning capability and architecture reviewer approve the retirement in a
   separate ready spec; and
5. no reverse-skill or eval-lab boundary is introduced (existing debt edges are
   removed only by their own bounded migration).

Per-wrapper proposal notes:

- **Pure re-export facades** (`tdd-signature.mjs`, `evidence-contract.mjs`,
  `review-gate.mjs`, `review-collector.mjs`, `evidence-store-io.mjs`,
  `activation-io.mjs`): may be retired only after the direct-caller condition
  above; until then they remain thin compatibility paths, with the typed owner
  as the single source of truth. `activation-io.mjs` additionally preserves the
  10 runtime exports, async contract and error class identity for activation
  callers.
- **`implementation-receipt.mjs`**: retirement/removal of its reverse-skill
  import requires the separate repository-owned test-run evaluator/adapter
  decision recorded in the debt removal note and `ADR-0007`; this proposal does
  not add a new debt edge or change that contract.
- **`scripts/lib/evals/speccheck.mjs`**: the kernel parser re-exports already
  live in `src/kernel/contracts/markdown.ts`; the wrapper remains for its
  lab-owned spec-check helpers until those callers move behind the harness
  decision/approved slice.
- **`bin/peritia.mjs`**: not a wrapper around one module; remains the thin
  launcher until any bounded CLI migration preserves the frozen CLI contract,
  help/exit/JSON behavior and archive/consumer smoke.

No wrapper is retired by this spec. Wrapper lifetime is governed by the
existing accepted migration rules and ADR-0007 until a human gate accepts an
ADR evolution and a later spec implements each bounded slice.

## 9. Rollout stages and rollback (Proposal only)

**Approval boundary:** every stage below is a candidate; none is adopted,
started or scheduled by `SPEC-0227`. Each stage requires its own `status: ready`
spec, exact declared files, normal review/verification and the applicable
human gate. There is **no flag-day conversion, bulk rename, build/bundler,
second runtime, new runtime dependency or generated-code step**.

| Stage | Proposed work (if separately approved) | Exit / stop condition |
| --- | --- | --- |
| **0. Decision gates** | Human decision on ADR-0007 evolution adoption (this proposal), schema/type policy (Phase 1A matrix if relevant), check-harness retain/defer and #91 coordination. No code change. | ADR/decision explicitly accepted or rejected; this spec changes nothing. |
| **1. Pure domain/infrastructure slices** | One coherent pure `.mjs` slice at a time behind its legacy path (start with shared contract/validation candidates only after parity fixtures; existing debt removal only in its own slice; keep kernel admission rule ≥2 consumers). Characterize exports/behavior first; compare old/new. | Export/output/exit/digest parity, existing tests + focused tests, boundaries/typecheck green; stop and restore `.mjs` on failure. |
| **2. Shared effect adapters** | Move reusable effect composition behind explicit `src/adapters/` only where concrete reuse justifies it; keep legacy paths as facades; preserve authorization/lock/journal/backup/receipt semantics and fault behavior. | Boundary rules green with positive/negative fixtures, parity/differential evidence, no storage sharing without proven equivalence. |
| **3. CLI/dispatcher slices** | Migrate one CLI family/entry script at a time with the frozen CLI contract oracle and help/exit/JSON/archive parity; expand `src/cli/` only where a bounded family justifies it. | Frozen contract tests, archive/consumer smoke, read-only/no-child/signal behavior preserved; no CLI UX change without human decision. |
| **4. Remaining maintained runtime and wrapper retirement** | Complete top-level/scripts-lib slices in dependency order; retire wrappers only per §8; keep all frozen fixtures/historical records untouched. | All declared gates and parity for each slice; wrapper has zero callers and recorded parity before removal. |
| **5. Evaluation lab (last, gated)** | Convert isolated lab modules only after a human harness retain/reopen decision; the lab may depend on kernel only, never the reverse. | Harness policy/decision, above §8 conditions, and no new lab/runtime dependency edge. |

**Rollback and stop protocol (ADR-0007 lines 103–127):**

- A failed slice is reverted normally; restore the legacy `.mjs` implementation
  as authoritative, remove the failed typed module/tooling and preserve the
  recorded failure evidence. Do not add a build step, bundler, second runtime or
  compatibility shim to hide a failure.
- Stop criteria remain those recorded in ADR-0007: Node 24 native TypeScript
  execution failure in a clean checkout/installed-skill context; strict typecheck
  that cannot be scoped to migrated modules with legacy errors contained;
  typecheck/test/startup/dependency cost outweighing the benefit against the
  baseline; a necessary bundler/build/new runtime dependency; or any blanket
  `.mjs` conversion requirement.
- Frozen characterization/golden fixtures and historical evidence remain
  unchanged during rollback; rollback is a normal revert of the approved slice.

## 10. CI `tsc` enforcement coordination with `#91` and dependence on `#108`

### 10.1 CI `tsc` coordination with `#91` (Proposal)

- **Actual current state:** `tsconfig.json` checks only `src/**/*.ts`;
  `npm run typecheck` is required in catalog profiles `fast`/`full`/`ci` and in
  CI `validate`, but not in the hook/selftest; `npm run boundaries` is in
  pipeline `lint`, the hook, CI and catalog; migration rules/guardrail tests and
  exception taxonomy are recorded under `#91`
  ([`typescript-migration-rules.md`](typescript-migration-rules.md),
  [`typescript-migration-rules.test.mjs`](../../../scripts/lib/typescript-migration-rules.test.mjs)).
- **Proposal:** if a human gate accepts the strict-TS target, any later slice
  that changes tsconfig `include`, adds a typechecked surface, changes the
  `typecheck`/`boundaries` profile/CI/hook placement, or updates the migration
  guardrail must be coordinated with `#91`'s recorded rules and baseline, in one
  bounded change with its own spec and human approval. Preserve the no-emit/
  no-build/no-bundler properties, keep typecheck a development-time boundary,
  and do not create a bespoke AST scanner, analyzer, threshold framework or new
  policy layer. `selftest` dependency behavior and the stale "dependency-free
  selftest" wording (DR-1) are not silently changed here. No gate/config change
  is made by `SPEC-0227`.

### 10.2 Dependence on `#108` no-adopt schema-tooling decision (Actual then Proposal)

- **Actual decision record:** the bounded `SPEC-0178`/`#108` spike
  [`schema-tooling-spike.md`](schema-tooling-spike.md) recommends **no-adopt /
  retain Arm A** for runtime validators and schema engines: keep the existing
  single 2020-12 `EvidenceReceipt` schema and handwritten dependency-free
  validators; retain sorted-key canonical JSON + SHA-256; do not adopt Ajv,
  TypeBox, json-schema-to-typescript or `canonicalize` now
  (`schema-tooling-spike.md` lines 395–423). Any future dev-only TypeBox/Ajv
  pilot would be a separate human-approved, bounded, pinned dependency decision.
  `SPEC-0226` explicitly did not re-decide it
  (`contract-semantic-refresh.md` §4 note, lines 1190–1208).
- **Dependence (Proposal):** the strict-TS target must not assume generated
  TypeScript types from JSON Schema, a runtime schema validator, schema-first
  code generation or a canonicalization package. Validated input types remain
  handwritten strict-TS types (where a later approved slice adds them), schema
  parity stays test-only/model-free with pinned existing fixtures, and any
  future dev-only schema/type tooling would require its own human gate. No
  dependency, schema, validator or generator is adopted here.

## 11. Pending human-gated decisions and deferral consistency

This proposal is **non-preempting** with respect to the Phase 1A analysis
[`contract-semantic-refresh.md`](contract-semantic-refresh.md). The following
decisions remain human gates and are not adopted or implemented by `SPEC-0227`:

1. **ADR-0007 evolution adoption** — whether to evolve ADR-0007 to strict
   TypeScript as the target for maintained Node runtime; requires a separate
   human decision/ADR process (existing ADR-0007 remains accepted and is not
   edited or superseded here).
2. **Schema/type policy** — whether to adopt any tiered schema/strict-type
   target or formal schema from the Phase 1A matrix; no tier, schema or type is
   adopted here.
3. **Check-harness retain/defer** — whether to retain the frozen evaluation/
   check harness as-is or defer/reopen any harness feature; the harness remains
   frozen and unchanged here (`docs/pipeline.md`).
4. **Later migration** — any strict-TypeScript migration slice, wrapper
   retirement or `.mjs` conversion after ADR evolution; none is started here.
5. **Separately groomed slices** — schema/strict-type slices (including the
   bounded Review then Implementation schema/strict-type parity slices),
   the pure `#121` semantic projection/affected-input closure slice and the
   separate StyleSeed comparison remain separately groomed and human-gated; none
   is adopted or implemented here.

**Shared deferral list (matching Phase 1A; no conflicts):** Biome/ESLint/
formatter are not adopted (SPEC-0153 pilot/SPEC-0210/SPEC-0212); property/
mutation testing (`#123`) and coverage floors/arbitrary quotas remain deferred;
schema tooling remains no-adopt per `#108` (separate dev-only pilot only if
human-approved); no new runtime dependency, build step, bundler, new
store/database/CAS/graph engine, generic check harness, interchange schema or
APSD repository change is proposed; no paid/model/network draw.

## Related records

- [`docs/analysis/architecture/contract-semantic-refresh.md`](contract-semantic-refresh.md)
  and [`docs/evals/contract-semantic-refresh.md`](../../evals/contract-semantic-refresh.md)
  — Phase 1A refreshed inventory, tiered matrix and semantic delta (non-preempting).
- [`docs/analysis/architecture/typescript-migration-rules.md`](typescript-migration-rules.md)
  and [`docs/evals/typescript-migration-rules.md`](../../evals/typescript-migration-rules.md)
  — normative migration rules and historical baseline evidence.
- [`docs/analysis/architecture/schema-tooling-spike.md`](schema-tooling-spike.md)
  — `#108` no-adopt decision record.
- [`docs/analysis/architecture/ddd-ownership-interfaces-reconciliation.md`](ddd-ownership-interfaces-reconciliation.md)
  — companion DDD ownership/interface/authority-effect/quality reconciliation.
- [`docs/evals/architecture-governance-refresh.md`](../../evals/architecture-governance-refresh.md)
  — exact read-only commands, observed counts, gates and limits.
- [`ADR-0007`](../../decisions/ADR-0007-modular-node-typescript-core.md),
  [`ADR-0008`](../../decisions/ADR-0008-narrow-pure-kernel.md),
  [`ADR-0009`](../../decisions/ADR-0009-explicit-review-enforcement-and-provenance.md),
  [`docs/architecture.md`](../../architecture.md) and
  [`docs/glossary.md`](../../glossary.md).
