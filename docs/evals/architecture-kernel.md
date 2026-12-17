# Architecture kernel — Markdown/frontmatter parser extraction (SPEC-0156 / #91)

Model-free evidence for the first bounded kernel slice in `V2.13.0`, following
[`ADR-0008`](../decisions/ADR-0008-narrow-pure-kernel.md),
[`docs/architecture.md`](../architecture.md) and the boundary gate from
[`SPEC-0155`](architecture-boundaries.md). The neutral `parseFrontmatter`,
`section` and `asListForCorpus` primitives moved from the eval-lab
`scripts/lib/evals/speccheck.mjs` into strict pure TypeScript
`src/kernel/contracts/markdown.ts`; the legacy path is a re-export wrapper, five
domain consumers import the kernel directly, and five baseline gate exceptions
were removed. No behavior change, other `.mjs` migration, evidence-contract or
digest move, runtime dependency, second runtime/bundler, policy change,
paid/model/network draw or release tag was added.

## Pinned inputs

| Field | Value |
| --- | --- |
| Base | `main` at `004bc30` (`chore(specs): record SPEC-0155 task and metrics`) |
| Runtime | Node `v24.22.3`, macOS `27.2.1` arm64 |
| Kernel module | `src/kernel/contracts/markdown.ts` — strict Node 24 native TypeScript under existing `tsconfig.json` (`strict`, `NodeNext`, `noEmit`, `erasableSyntaxOnly`, `allowImportingTsExtensions`); zero imports |
| Public kernel exports | `parseFrontmatter`, `section`, `asListForCorpus` (plus `FrontmatterResult` type); `LIST_KEYS`/`stripQuotes` behavior kept internal |
| Legacy wrapper | `scripts/lib/evals/speccheck.mjs` imports and re-exports the three primitives; keeps `acceptanceCount`, `taskNumber`, `specRef`, `findSpec`, `checkSpec` |
| Switched consumers | `scripts/lib/spec-contract.mjs`, `implementation-contract.mjs`, `implementation-receipt.mjs`, `review-collector.mjs`, `domain-projection.mjs` import `../../src/kernel/contracts/markdown.ts`; the `implementation-receipt -> bootstrap-operational` debt edge is unchanged |
| Boundary gate | `.dependency-cruiser.mjs`: 9 error rules (removed the five `debt-speccheck-*` rules from the SPEC-0155 baseline of 14); 4 remaining baseline debt edges (`eval-economics -> evals/cache.mjs`, `eval-economics -> evals/runcheck.mjs`, `review-enforcement-e3 -> evals/verdict.mjs`, `implementation-receipt -> bootstrap-operational.mjs`) with removal notes; kernel/cycle/skill rules strict |
| Dev tooling | `dependency-cruiser@18.9.1`, `@swc/core@1.16.31` parser, `typescript@7.0.2`, `@types/node@24.19.5` (from `npm ci --ignore-scripts --no-audit --no-fund`) |
| Test file | `scripts/lib/kernel-contracts.test.mjs` — 8 tests (parity, edge cases, re-export identity, kernel purity source scan) |

## Parity and purity

Pre-change outputs were captured from the original `speccheck.mjs` over a
fixture set covering missing frontmatter, CRLF, basic scalars, quotes, comments,
empty values, block lists, inline lists/`[]`, invalid lines, `section` present/
missing/multiple headings/trimming and `asListForCorpus` arrays/strings/empty/
`[]`/non-strings:

```sh
node /tmp/capture-old.mjs > /tmp/old-parser-outputs.json
# 2320 bytes; SHA-256 ed9731ae8f7de6417a46e0e46b2ce5e94e2f722fe6741fe761c4caa320476794
node /tmp/capture-new.mjs > /tmp/new-parser-outputs.json
# identical bytes and SHA-256 ed9731ae8f7de6417a46e0e46b2ce5e94e2f722fe6741fe761c4caa320476794
```

The module keeps the exact regexes, string coercion (`String(value ?? "")`),
trim/quote behavior, `LIST_KEYS` list handling, `"missing YAML frontmatter"`
error string and return shapes. `scripts/lib/kernel-contracts.test.mjs` checks
the kernel directly and through the `speccheck.mjs` re-export:

```sh
node --test scripts/lib/kernel-contracts.test.mjs scripts/lib/evals/speccheck.test.mjs
# tests 34, pass 34, fail 0 (8 new kernel-contracts + existing speccheck suite)
```

The purity test scans `markdown.ts` for forbidden effects (`writeFile`,
`readFile`, `node:fs`, `child_process`, `process.env`, `fetch(`, `Date.now`,
`Math.random`, network imports) and asserts there are no imports or dynamic
imports; the boundary gate independently applies `kernel-purity` and
`kernel-inward-only` to the module.

## Typecheck and boundary negative verification

```sh
npm run typecheck
# > tsc --noEmit; exit 0
```

A temporary invalid typed probe (never committed) was added at
`src/kernel/contracts/__tmp_type_probe.ts`:

```ts
export const wrong: number = "not a number"
```

```sh
npm run typecheck
# exit 1: src/kernel/contracts/__tmp_type_probe.ts(1,14): error TS2322:
#   Type 'string' is not assignable to type 'number'.
rm src/kernel/contracts/__tmp_type_probe.ts && npm run typecheck
# exit 0
```

A temporary kernel effect probe (never committed) at
`src/kernel/contracts/__tmp_boundary_probe.ts` imported `readFileSync` from
`node:fs`:

```sh
npm run --silent boundaries
# exit 2:
#   error kernel-purity: src/kernel/contracts/__tmp_boundary_probe.ts → fs
#   error kernel-inward-only: src/kernel/contracts/__tmp_boundary_probe.ts → fs
# x 2 dependency violations (2 errors, 0 warnings). 103 modules, 305 dependencies cruised.
rm src/kernel/contracts/__tmp_boundary_probe.ts && npm run --silent boundaries
# exit 0: ✔ no dependency violations found (102 modules, 304 dependencies cruised)
```

The clean baseline before/after the probes is 102 modules, 304 dependencies,
0 violations. Temporary probes were removed before commit.

## Clean-checkout native Node 24 execution

A clean copy was created with `rsync` excluding `node_modules` and `.git`,
then initialized as an empty git repository (`git init -q`) so the existing
git-dependent active-spec test has a repository context:

```sh
node --input-type=module -e "import { parseFrontmatter, section, asListForCorpus } from './src/kernel/contracts/markdown.ts'; console.log(JSON.stringify([parseFrontmatter('---\nid: X\n---\nbody').data.id, section('## Acceptance Criteria\n1. x', 'Acceptance Criteria'), asListForCorpus(['a'])]))"
# ["X","1. x",["a"]]
node --test scripts/lib/kernel-contracts.test.mjs scripts/lib/evals/speccheck.test.mjs
# tests 34, pass 34, fail 0 (no node_modules installed)
node --test scripts/lib/kernel-contracts.test.mjs
# tests 8, pass 8, fail 0
```

Then the same clean copy was installed and gated:

```sh
/usr/bin/time -p npm ci --ignore-scripts --no-audit --no-fund
# added 51 packages in 500ms; exit 0; real 0.65 s
npm run typecheck   # exit 0
npm run --silent boundaries
# ✔ no dependency violations found (102 modules, 304 dependencies cruised); exit 0
```

The temporary copy was removed after measurement. No build step is needed for
Node 24 to execute the kernel `.ts` module; typechecking and the boundary gate
need the pinned dev tooling.

## Import overhead and CLI startup

Ten runs per measurement using `python3` `time.perf_counter` around
`node --input-type=module -e "await import(...)"` (warm host, same session):

| Measurement | Pre-change `speccheck.mjs` median | Post-change median | Delta |
| --- | --- | --- | --- |
| `scripts/lib/evals/speccheck.mjs` import | 48.8 ms | 72.8 ms (wrapper -> kernel `.ts`) | +24.0 ms |
| `src/kernel/contracts/markdown.ts` direct import | — | 73.9 ms | +25.1 ms vs pre path |
| `node bin/peritia.mjs --version` | 50.9 ms | 49.0 ms | −1.9 ms |
| `node bin/peritia.mjs --help` | 54.0 ms | 48.3 ms | −5.7 ms |

The focused import overhead is +24.0 ms median (wrapper) / +25.1 ms median
(direct kernel) over the pre-change path, within the `ADR-0008` ≤ 50 ms median
budget. `peritia --version`/`--help` stay within baseline host noise (both
post medians are slightly lower); no CLI behavior changed.

## Gates

- `node scripts/validate-skills.mjs --root skills` — 18 SKILL.md, all clear.
- `node scripts/eval.mjs check --root skills` — 135 cases parsed (133 runnable,
  2 manual; 133 fixtures staged), no findings.
- `node --test scripts/lib/kernel-contracts.test.mjs scripts/lib/evals/speccheck.test.mjs`
  — 34 tests, 34 pass, 0 fail.
- `node --test scripts/lib/evals/*.test.mjs` — 575 tests, 575 pass, 0 fail.
- `node --test scripts/lib/*.test.mjs` — 327 tests, 327 pass, 0 fail (319
  baseline + 8 new kernel-contracts tests).
- `node --test skills/bootstrap-project-harness/scripts/*.test.mjs` — 90 tests,
  90 pass, 0 fail.
- `node scripts/check-sensor-parity.mjs` — 2/2 fixtures in parity.
- `node scripts/check-evidence.mjs` — 6 documents, 0 errors, 0 warnings.
- `npm run typecheck` — exit 0.
- `npm run boundaries` — 102 modules, 304 dependencies, 0 violations; exceptions
  reduced 9 -> 4 with kernel/cycle/skill rules active.
- `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0156-kernel-markdown-parser-extraction.md`
  — contract holds.

## Rollback, stop criteria and limitations

- **Budget/rollback:** if focused import overhead exceeded the ≤50 ms median
  budget or clean-checkout native execution failed, the slice would roll back to
  `.mjs`; measured +24.0 ms median is within budget and native/clean execution
  passed, so no rollback was triggered.
- **Scope boundary:** only the three neutral parsing primitives moved. The
  evidence-contract/digest helpers, `review-gate`, `spec-contract`,
  `implementation-contract`, `tdd-signature` and all other `.mjs` files stay in
  place; no behavior change or second evidence engine was introduced.
- **Gate semantics:** the five removed speccheck exceptions are gone, leaving
  four explicit debt edges (two `eval-economics` lab edges, one
  `review-enforcement-e3 -> evals/verdict.mjs` edge and one
  `implementation-receipt -> bootstrap-operational.mjs` reverse skill edge). The
  gate checks the import graph and kernel rules, while the kernel purity test
  scans source for effects; neither is a value-flow or runtime policy proof.
- **TypeScript/Node contract:** consumers import the `.ts` kernel via Node 24
  native type stripping (`allowImportingTsExtensions`); the legacy `speccheck`
  path and all callers keep working. The dependency-cruiser TypeScript parser is
  `@swc/core` (see [`architecture-boundaries.md`](architecture-boundaries.md)).
- **Not verified here:** GitHub Actions execution of the workflow and a release
  tag (none was created); local CI-equivalent commands and clean-copy runs are
  the evidence. Temporary parity/probe files were removed; only the declared
  files changed.
