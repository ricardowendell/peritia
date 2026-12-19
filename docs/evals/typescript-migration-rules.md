# TypeScript migration rules and boundary/type-ratchet baseline — model-free evidence (SPEC-0192)

Status: **executed model-free evidence** for
[`SPEC-0192`](../specs/active/SPEC-0192-typescript-migration-rules-and-boundary-ratchet-baseline.md)
(`V2.28.0`, #91, TASK-218). Companion rules and inventory:
[`docs/analysis/architecture/typescript-migration-rules.md`](../analysis/architecture/typescript-migration-rules.md).
This slice records rules, verifies already-existing gates and adds the
model-free guardrail test/fixtures; it performs no production `.mjs` -> `.ts`
migration and changes no dependency, lockfile, package script, CI workflow,
catalog policy, skill, contract, schema, historical evidence or paid/model run.

Review remediation (follow-up to findings on `bb376d1`): corrected the
inventory to mark `skills/rust-luminary/scripts/scan.test.mjs` and
`scripts/check-staleness.test.mjs` as tracked but not wired into any package
script, CI workflow, pre-commit hook, pipeline gate or catalog entry (removed
the rust test from the architecture discovery statement and added regression
assertions); fixed the `skill-imports-repo` boundary fixture import to
`../../../scripts/lib/domain.mjs` and added resolved-edge/no-raw-relative-path
assertions (all boundary fixture paths audited); clarified that 10 of the 11
typed modules have direct production `.mjs` importers (`builtins.ts` is reached
through typed modules/tests); corrected the `docs/decisions` count to 10 ADRs
plus README; and recorded the observed eval-check warnings accurately.

Additive-baseline maintenance (post-merge `f7dd35b`): the guardrail tolerates
additive slices (strict `.ts` modules under `src/capabilities|kernel|cli`, test
modules, JSON fixtures, additional strict boundary rules and ADR-recorded
exact-pin runtime dependencies) while keeping exact legacy production `.mjs`,
wrapper, debt-edge, frozen-corpus and required-core-rule ratchets. Inventory
counts in this evidence page and the analysis are the SPEC-0192/0193 baseline
snapshot (e.g. SPEC-0194 adds `cli-contract.test.mjs`/`cli-contract-v1.json`,
making live counts 84/74/47/9 and full lib tests 641; SPEC-0195 adds `src/cli`
modules, a CLI confinement rule, runtime `commander@15.1.0` and further tests).

Post-merge baseline correction (after `47b0097`/SPEC-0193 merged): the shared
merged baseline now contains SPEC-0193's
`scripts/lib/activation-characterization.test.mjs` and
`scripts/lib/fixtures/activation-characterization.json`. Counts updated to
83 tracked `.test.mjs` modules (73 under `scripts/`: 46 top-level `scripts/lib`
tests + 26 eval-lab + 1 standalone `check-staleness`), 37 other frozen fixture
files (`scripts/lib/fixtures/*.json` now 8), and full lib tests 632/632; the
guardrail test asserts the merged counts and the presence of the
characterization test.

## Pinned inputs

| Field | Value |
| --- | --- |
| Base commit | `5b7beadef958d6267e056c68e77e7d7172ba083b` (`chore(v2): activate V2.28.0 engineering foundation horizon`) |
| Branch / worktree | `pdlc/SPEC-0192-typescript-migration-rules-and-boundary-ratchet-baseline` |
| Host | Darwin arm64, macOS 27.2.1 |
| Runtime | Node `v24.22.3`, npm `11.19.1` |
| Type tooling | `typescript@7.0.2`, `@types/node@24.19.5` (pinned devDependencies) |
| Boundary tooling | `dependency-cruiser@18.9.1`, `@swc/core@1.16.31` parser (pinned devDependencies) |
| Runtime dependencies | 0; `"type": "module"`; `engines.node: ">=24"` |
| `tsconfig.json` | `target: ES2024`, `module`/`moduleResolution: NodeNext`, `lib: ["ES2024"]`, `types: ["node"]`, `strict`, `noEmit`, `verbatimModuleSyntax`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `erasableSyntaxOnly`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `forceConsistentCasingInFileNames`, `allowImportingTsExtensions`; `include: ["src/**/*.ts"]` |
| New guardrail test | `scripts/lib/typescript-migration-rules.test.mjs` — 7 tests, temp fixtures only, cleanup, no network/npx/model |

## Reproducible inventory (observed)

Commands and counts at this baseline (the 11 typed modules include only
`src/**/*.ts`; the merged baseline includes the guardrail test and SPEC-0193's
characterization test in the 73 `.test.mjs` files under `scripts/`):

```sh
rg --files src -g '*.ts' | LC_ALL=C sort | wc -l                         # 11
find scripts -maxdepth 1 -type f -name '*.mjs' ! -name '*.test.mjs' | wc -l   # 48
find scripts/lib -maxdepth 1 -type f -name '*.mjs' ! -name '*.test.mjs' | wc -l # 35
find scripts/lib/evals -type f -name '*.mjs' ! -name '*.test.mjs' | wc -l  # 24
find scripts -type f -name '*.test.mjs' | wc -l                           # 73
find skills -path '*/scripts/*' -type f | wc -l                           # 33
find evals -type f | wc -l                                                # 514
find . -name '*.ts' -not -path './node_modules/*' -not -path './.git/*' \
  -not -path './.lane/*' -not -path './.pdlc/*' | wc -l                  # 25
```

| Category | Count | Notes |
| --- | --- | --- |
| Maintained strict-TS `src/**/*.ts` | 11 | 10 under `src/capabilities/<capability>/` + 1 `src/kernel/contracts/markdown.ts`; no `.tsx`/`.mts`/`.cts`/`.test.ts`. |
| Legacy repo-side production `.mjs` | 108 | `bin/peritia.mjs` 1 + top-level `scripts/*.mjs` 48 + `scripts/lib/*.mjs` 35 + `scripts/lib/evals/*.mjs` 24. |
| Compatibility wrappers | 2 | `scripts/lib/tdd-signature.mjs`, `scripts/lib/evals/speccheck.mjs` (re-export typed owners while retaining legacy path). |
| Test modules | 83 | 73 under `scripts/` (46 top-level lib + 26 eval lab + 1 top-level `check-staleness.test.mjs` tracked but not wired; includes the 7-test guardrail and SPEC-0193 characterization test) + 10 skill tests (9 bootstrap wired + 1 `rust-luminary/scripts/scan.test.mjs` tracked but not wired into any gate); all `.mjs`. |
| Portable skill helpers | 17 non-test | 7 `.mjs` + 10 `.py` under `skills/*/scripts/`; 10 skill tests and 6 fixture JSON files. |
| Frozen eval corpus/fixtures | 514 `evals/` files | 17 `cases.md`, 493 fixture files (including 2 `.test.ts` and 10 `.test.js` fixture inputs), 4 other inputs; 137 parsed cases (135 runnable, 2 manual; 135 fixtures staged). |
| Other frozen fixtures | 37 files | `contracts/**/fixtures` 22 + `scripts/lib/fixtures/*.json` 8 + `scripts/lib/evals/fixtures/stream.jsonl` 1 + skill fixtures 6. |
| Historical provenance | 237 `runs/` + 153 `docs/evals/*.md` + 196 `docs/specs/*.md` + 11 `docs/decisions/*.md` (10 ADRs + README) | Preserved; not rewritten. |
| Generated/template surfaces | 46 bootstrap templates + 3 issue templates + 1 PR template | No committed build/emit output (`noEmit: true`, no build script). |
| Boundary gate | 9 baseline strict error rules, 4 explicit debt edges (3 modules) | Kernel purity/inward, no-cycle, domain-no-eval-lab, skill self-contained, repo-runtime-no-skills + per-edge debt allowlists with removal notes; later strict error rules (e.g. CLI confinement) may add to the baseline. |

## Gates and observed results

All commands are model-free and were run with Node `v24.22.3` from the worktree;
the guardrail test resolves the pinned local TypeScript and dependency-cruiser
packages directly and does not use `npx`/network/model calls. `npx tsc --noEmit`
used the locally installed pinned `typescript@7.0.2` (no network install).

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/typescript-migration-rules.test.mjs` | exit 0 — tests 7, pass 7, fail 0 (duration `5321.5925 ms` on the recorded run). |
| `node --test scripts/lib/*.test.mjs` | exit 0 — tests 632, pass 632, fail 0 (merged baseline run; the SPEC-0192 worktree recorded 624/624 before SPEC-0193's 8 characterization tests merged). |
| `npx tsc --noEmit` | exit 0 — `TypeScript: No errors found`. |
| `npm run --silent boundaries` | exit 0 — `✔ no dependency violations found (134 modules, 404 dependencies cruised)`. |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `ok docs assurance — 6 documents, 2 SVG diagrams, 4 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings`. |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked`. |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 15 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings`. |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store ~/.local/share/opencode/evals/runs`. |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots. All clear.` |
| `node scripts/eval.mjs check --root skills` | exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged. No findings.` with 101 informational `warn:` lines for unverified targets (`the draw must create it`): 52 `filematch`, 48 `file`, and 1 `dir`, across `bootstrap-project-harness` (69), `capture-idea` (2), `groom-backlog` (9), `implement-from-prompt` (3), `record-decision` (5), `rust-luminary` (1) and `write-implementation-prompt` (12); unchanged, no findings. |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0192-typescript-migration-rules-and-boundary-ratchet-baseline.md --base 5b7bead` | exit 0 — contract holds; diff vs `5b7bead` is exactly the 6 declared files (verified after the local commit). |

## Executable fixture outcomes

All fixtures live under the OS temp directory (`mkdtempSync`) with `t.after`
`rmSync(..., { recursive: true, force: true })` cleanup. No fixture writes to
the repository or global state; the guardrail test copies the existing
`.dependency-cruiser.mjs`/`tsconfig.json` into temp roots and points only its
temp tsconfig `typeRoots` at the local installed `@types` directory (read-only).

| Fixture | Expected | Observed |
| --- | --- | --- |
| Positive strict TS project (`types.ts`, `use.ts` with actual tsconfig flags, NodeNext/ESM, `erasableSyntaxOnly`, `verbatimModuleSyntax`) + pinned local `tsc` | passes | exit 0, empty stdout/stderr. |
| Negative strict TS project (`bad-type.ts`, `bad-enum.ts`, `bad-import.ts`, `bad-index.ts`) + pinned local `tsc` | fails on type/erasable/verbatim rules | exit 1; diagnostics `TS2322` (`bad-type.ts`, `bad-index.ts`), `TS1294` (`bad-enum.ts`, `erasableSyntaxOnly`), `TS1484` (`bad-import.ts`, `verbatimModuleSyntax`). |
| Native Node 24 execution of positive temp `.ts` runner (`run.ts` importing `./use.ts`) | executes without build | exit 0, stdout `native:x`. |
| Native Node 24 import of actual `src/kernel/contracts/markdown.ts` (`parseFrontmatter`) | executes without build | exit 0, stdout `OK`. |
| Boundary positive fixture (valid kernel-internal and domain -> kernel imports, plus `bin`/skill placeholder self-contained files) with pinned local dependency-cruiser and copied actual config | passes | exit 0, `no dependency violations found`. |
| Boundary negative kernel-effect fixture (`src/kernel/contracts/effect.ts` imports `node:fs`) | rejects | exit non-zero; output names `kernel-purity` and `kernel-inward-only`. |
| Boundary negative domain-eval-lab fixture (`scripts/lib/domain.mjs` -> `./evals/lab.mjs`) | rejects | exit non-zero; output names `domain-no-eval-lab`. |
| Boundary negative debt-allowlist fixture (`eval-economics.mjs` -> `evals/verdict.mjs`, outside the per-edge allowlist) | rejects | exit non-zero; output names `debt-eval-economics-lab`. |
| Boundary negative cycle fixture (`cycle-a.mjs` <-> `cycle-b.mjs`) | rejects | exit non-zero; output names `no-circular`. |
| Boundary negative repo-imports-skill fixture (`scripts/lib/reverse.mjs` -> skill helper) | rejects | exit non-zero; output names `repo-runtime-no-skills`. |
| Boundary negative skill-imports-repo fixture (`skills/example/scripts/helper.mjs` -> `../../../scripts/lib/domain.mjs`, existing `scripts/lib/domain.mjs`) | rejects resolved repo import | exit non-zero; output names `skill-scripts-self-contained` and resolved edge `skills/example/scripts/helper.mjs → scripts/lib/domain.mjs` (asserts no raw `./`/`../` edge target). |

The boundary fixtures invoke the real pinned dependency-cruiser binary on
copied actual config/tsconfig; each negative case asserts its resolved edge
target (no raw relative `./`/`../` target), and the rule-contract assertions in
the guardrail test also verify the 9 rule names/structure, all-error severity,
exact per-edge debt allowlists, removal notes and options/exclusions against the
real config and actual debt import statements.

## Executable versus review-only rules

| Rule area | Automated / review-only | Evidence |
| --- | --- | --- |
| `tsconfig` strict/NodeNext/erasable/verbatim/noEmit flags, `src/**/*.ts` include and typed module discovery | Executable | Guardrail test reads actual config/files and `tsc` positive/negative fixtures above; `npm run typecheck` gate. |
| Mandatory `typecheck` and `boundaries` wiring in package, CI workflow and catalog | Executable | Guardrail test asserts actual package.json, `.github/workflows/skills.yml`, `scripts/lib/check-catalog.mjs` and runs `node scripts/check-catalog.mjs`; catalog gate. |
| Kernel/cycle/eval-lab/skill/debt import boundaries | Executable | `npm run boundaries`; guardrail fixture positive/negative runs; config structure assertions. |
| Model-free tests and native Node 24 `.ts` execution without build | Executable | `node --test` suites; guardrail native fixture/kernel import; `tsc --noEmit`; no `build` script/no emit. |
| Prohibiting new unchecked `any`, blanket `@ts-ignore`/`@ts-expect-error`, non-null `!` and `as` escape hatches; explicit boundary validation/discriminated unknown states | Review-only | Not enforced by `tsc`; guardrail test deliberately does not fake a `tsc` failure for these and records the limitation. |
| Coherent-slice migration behind thin wrapper with old/new export/output/exit/digest parity; no behavior+typing mixing; stop/rollback discipline | Review-only | Recorded rules; no migration performed/automated gate added. |
| Exception taxonomy owner/reason/removal accuracy, frozen-fixture/corpus immutability, deferred Biome/lint/format, property/mutation (#123) and coverage/quota decisions | Review-only (except import exceptions which the gate/config structure enforces) | Guardrail test checks current exception counts/wrappers/config consistency; no new policy/gate/analyzer added. |
| Future CLI-only library confinement (if later accepted) | Review-only until a rule covers it | Recorded in analysis/architecture; no bespoke AST scanner or framework. |

## Observed limitations and unverified items

- Observed on one host/platform only (Darwin arm64, macOS 27.2.1, Node
  `v24.22.3`, npm `11.19.1`) in this worktree; Linux/Windows behavior, CI
  execution of this branch and clean network clone/install were not observed.
- The guardrail fixtures are bounded synthetic projects, not the full repository
  runtime behavior; the actual repo graph is checked separately by
  `npm run --silent boundaries` (134 modules, 404 dependencies, 0 violations).
  Boundary fixtures check import graph rules, not runtime value flow, semantic
  correctness or every possible nested/aliased import.
- `tsc` positive/negative fixtures prove strict flags, `erasableSyntaxOnly` and
  `verbatimModuleSyntax` behavior; they do not prove automated enforcement of
  the review-only escape-hatch conventions (`any`/`as`/non-null/`@ts-ignore`).
- No coverage floor, line/quota, mutation/property (#123), Biome/lint/format
  adoption or performance benchmark was measured or claimed; `--experimental-test-coverage`
  in CI remains report-only and is not part of this local run.
- No paid/model/network draw was made; the guardrail test makes no network
  request and resolves pinned local tooling from `node_modules` (no `npx`).
- Tracked standalone tests `scripts/check-staleness.test.mjs` and
  `skills/rust-luminary/scripts/scan.test.mjs` are not wired into any package
  script, CI workflow, pre-commit hook, pipeline gate or catalog entry and were
  not run by the declared gates of this slice.
- No production `.mjs` migration, `src/**` edit, existing test/config gate
  change, dependency/lockfile/package script/CI workflow/policy/schema edit,
  historical rewrite or `docs/README.md` edit was made; only the 6 declared
  files changed. Temporary fixture directories were removed by test cleanup.

## Cleanup and scope confirmation

```sh
git diff --name-only 5b7bead
# docs/analysis/architecture/typescript-migration-rules.md
# scripts/lib/typescript-migration-rules.test.mjs
# docs/evals/typescript-migration-rules.md
# docs/architecture.md
# CONTRIBUTING.md
# docs/specs/active/SPEC-0192-typescript-migration-rules-and-boundary-ratchet-baseline.md

git status --short
# clean after the local commit; result commit not pushed/tagged
```
