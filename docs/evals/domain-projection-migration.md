# DomainProjection pure strict-TypeScript migration — model-free evidence (`SPEC-0235`)

Status: model-free evidence for `SPEC-0235` (`V2.33.0`, `TASK-260`, issue `#106`):
the bounded Tier 2 gap slice S2 from the `SPEC-0233` audit queue (`F11
DomainProjection` plus the pure glossary helper it consumes). Observed on one
macOS arm64 host: `Darwin 27.2.0`, macOS `27.2.1`, Apple M4 Max, 14 logical
CPUs, `38654705664` bytes memory, Node `v24.22.3`, npm `11.19.1`, Git `2.56.1`,
TypeScript `7.0.2`, `dependency-cruiser@18.9.1`, `@swc/core@1.16.31`,
`@types/node@24.19.5`, `oxlint@1.98.0`, `oxlint-tsgolint@7.1.2000`,
`commander@15.1.0`. Model/API cost: **$0, 0 tokens, 0 paid/model calls** (all
commands are deterministic and model-free). No network call, paid run,
repository/global mutation, push, tag or publication is involved. The
worktree's gitignored `node_modules/` was populated from the already-installed
pinned dependency tree; `package.json` and `package-lock.json` were unchanged
and no network download ran. Test fixtures used only isolated OS temp
directories that were removed.

Base revision: `a861e84e5a306e20145ce708741d874dfbb77619` (`a861e84`, branch
`pdlc/SPEC-0235-domain-projection-pure-strict-typescript-migration`).
Related records: [`docs/architecture.md`](../architecture.md),
[`docs/diagrams/README.md`](../diagrams/README.md),
[`ADR-0016`](../decisions/ADR-0016-strict-typescript-target-for-maintained-runtime.md),
[`ADR-0017`](../decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md),
[`docs/analysis/architecture/typescript-migration-rules.md`](../analysis/architecture/typescript-migration-rules.md),
[`docs/evals/decision-frontier-migration.md`](decision-frontier-migration.md),
[`docs/evals/tier-2-contract-parity-audit.md`](tier-2-contract-parity-audit.md),
[`SPEC-0235`](../specs/active/SPEC-0235-domain-projection-pure-strict-typescript-migration.md),
and the frozen fixture/consumer surfaces
`scripts/lib/fixtures/domain-projections.json`,
`scripts/lib/fixtures/decision-integrity.json`,
`scripts/lib/domain-projection.test.mjs`,
`scripts/lib/decision-integrity.test.mjs`,
`scripts/domain-projection.mjs` and `docs/glossary.md`.

## Frozen pre-extraction baseline (`a861e84`)

Before any edit, the legacy modules and their frozen surfaces were:

| Path | Lines | SHA-256 | Role |
| --- | ---: | --- | --- |
| `scripts/lib/domain-projection.mjs` | 249 | `f87df6ecf6658eb3aabd31ee4034f92e3b08dd9e8ed50c93cab9fb6513ca2eda` | Single pre-extraction DomainProjection implementation; 8 runtime exports; imports `node:crypto`, `./decision-integrity.mjs` and the kernel `parseFrontmatter`. |
| `scripts/lib/decision-integrity.mjs` | 379 | `7576cca787ec6f34fd6aa51eb8905cd4081c6e645c3a366321e2232f2436d8dc` | Legacy F9 module; 16 runtime exports including `parseGlossary` and `validateGlossaryDocument`; no imports. |
| `scripts/lib/fixtures/domain-projections.json` | 495 | `969cb0c1565dd18abeecb5313816d10e0eeb819ccbb182e03e02f2c08486722d` | Frozen 11 item / 17 domain / 5 glossary fixture (`schema_version` `1.0.0`); stays byte-identical. |
| `scripts/lib/fixtures/decision-integrity.json` | 739 | `60f8f5a4effcb291c176da74ea706b3651e5161edfcbbc242c43284056ab3be8` | Frozen 20 decision / 9 glossary-term / 7 glossary-document fixture (`schema_version` `1.0.0`); stays byte-identical. |
| `scripts/lib/domain-projection.test.mjs` | 176 | `e090eb683067140c6fc6c18d889eed68286d860a053984a2985f6a21dd8703fe` | Existing unmodified model-free test (5 tests pre-extraction). |
| `scripts/lib/decision-integrity.test.mjs` | 346 | `ab8779faf659122121d526034509737ce7387fb5aa8e15ac9e9257a9389c32ea` | Existing unmodified model-free test (8 tests pre-extraction). |
| `scripts/domain-projection.mjs` | 68 | `38bdc596eed3577f836d0ee686a7b45e65472d49a0010f87f459e756c02d31c3` | Unchanged read-only CLI importing the wrapper. |
| `src/kernel/contracts/markdown.ts` | 85 | `517e46d1413ed1c976a11e6d6993933085569438c8e6be0e30c4438b88eb22e1` | Typed kernel `parseFrontmatter` reused by the typed owner. |
| `docs/glossary.md` | 381 | `2105f8955ee7e1ca849aef57f2fb893b461e466a232bbd855c850897e8d765fe` | Accepted 58-term glossary; stays byte-identical and validates with 0 findings. |

The pre-extraction DomainProjection module exposed exactly 8 runtime exports:
`SCHEMA_VERSION` (`"1.0.0"`), `PRODUCER` (frozen
`{name:"domain-projection",version:"1.0.0"}`), `ITEM_TYPES` (frozen
`["term","invariant","example","bounded_context"]`), `validateDomainItem`,
`parseDomainMarkdown`, `validateDomainMarkdown`, `projectGlossaryTerms` and
`renderDomainProjection` (all five functions length 1). The legacy
decision-integrity module exposed 16 runtime exports (sorted):
`ACCEPTED_STATUS`, `CANDIDATE_STATUSES`, `GLOSSARY_STATUSES`,
`HYPOTHESIS_STATUSES`, `PRODUCER`, `SCHEMA_VERSION`, `nextAdrNumber`,
`parseAdrStatus`, `parseGlossary`, `planAdrRecording`, `renderAdr`,
`renderIndexRow`, `setAdrStatus`, `validateDecisionRecord`,
`validateGlossaryDocument`, `validateGlossaryTerm`.

### Pre-extraction command observations (`a861e84`)

| Command (from worktree root, `LC_ALL=C TZ=UTC`) | Observed result |
| --- | --- |
| `node --test scripts/lib/domain-projection.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0`, `duration_ms 712.999042` |
| `node --test scripts/lib/decision-integrity.test.mjs` | exit 0 — `tests 8`, `pass 8`, `fail 0`, `duration_ms 296.360875` |
| `node --test scripts/lib/decision-frontier.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0` |
| `node --test scripts/lib/spec-contract.test.mjs` | exit 0 — `tests 14`, `pass 14`, `fail 0` |
| `node --test scripts/lib/release-archive.test.mjs` | exit 0 — `tests 16`, `pass 16`, `fail 0` |
| `node --test scripts/lib/cli.test.mjs` | exit 0 — `tests 33`, `pass 33`, `fail 0` |
| `node --test "src/**/*.test.ts"` | exit 0 — `tests 23`, `pass 23`, `fail 0` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 923`, `pass 923`, `fail 0` |
| `npm run --silent typecheck` | exit 0 — empty stdout/stderr (TypeScript `7.0.2`) |
| `npm run --silent lint:code` | exit 0 — `85 findings across 62 files match 85 explicit baseline entries; 0 new, 0 stale` |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (189 modules, 601 dependencies cruised)` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-catalog.mjs` | exit 0 — `20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots.` / `All clear.` |

### Captured pre-extraction oracles (`a861e84`)

A temporary (removed before commit) model-free script invoked the unmodified
`scripts/lib/domain-projection.mjs` and
`scripts/lib/decision-integrity.mjs` before any edit and captured exact
`JSON.stringify` results (including key insertion order), exact rendered text,
and native error name/message pairs for:

- all 11 frozen `item_cases` through `validateDomainItem`;
- all 17 frozen `domain_cases` through `parseDomainMarkdown`,
  `validateDomainMarkdown` (with the fixture consumer) and
  `renderDomainProjection`;
- all 5 frozen `glossary_cases` through `projectGlossaryTerms`,
  `renderDomainProjection`, `parseGlossary` and `validateGlossaryDocument`;
- all 7 frozen `decision-integrity.json` `glossary_document_cases` through
  `parseGlossary` and `validateGlossaryDocument`;
- the accepted `docs/glossary.md` through `parseGlossary` (58 terms, JSON
  SHA-256 `30d2b2660fa12d352fbba6dd95a7878a185027d1d93d4c9270e4860798621e80`)
  and `validateGlossaryDocument` (ok, 0 findings, 58 terms, JSON SHA-256
  `4d8080356e5deb9d8a0c904d75f59b436a17fbc66448d0645e1a8fc58172a705`);
- 131 extra malformed, edge, throw, renderer and glossary edge cases covering
  non-object/null/undefined inputs, normalization, whitespace, markers,
  separators, CRLF, duplicate keys, status variants, missing provenance,
  renderer throw paths and glossary directives.

The complete captured oracle is embedded in
`scripts/lib/domain-projection-typed.test.mjs`; no new fixture file was added
and neither frozen fixture was edited.

## What changed (the ten declared files)

- `src/capabilities/decisions/domain-projection.ts` (new, 517 lines, SHA-256
  `9144b50df01b4a81a8c3a05cb79b825a9e252c7bee7b0c5a74d951bbf50bb60b`):
  pure strict Node 24 native erasable TypeScript single source of truth for
  validation, parsing, projection and rendering. Imports only `node:crypto`
  (`createHash`), `parseFrontmatter` from
  `../../kernel/contracts/markdown.ts` and `parseGlossary`/
  `validateGlossaryDocument` from `./glossary.ts`; no filesystem, process, git,
  network, clock, randomness, model access, `scripts/lib/` import, cycle, cast,
  `any`, non-null assertion or TypeScript-ignore token. Preserves the exact 8
  runtime exports/values/frozen objects/frozen arrays/function lengths/signatures/
  defaults, findings codes/paths/messages/order, sha256 digest domain and key
  insertion order, renderer text/JSON, non-mutation and throws; exports
  type-only domain declarations (`DomainItemType`, `DomainItemProvenance`,
  `DomainItem`, `DomainItemInput`, `DomainFinding`,
  `DomainItemValidationResult`, `DomainParsedItem`, `DomainMalformedItem`,
  `DomainMarkdownFrontmatter`, `ParsedDomainMarkdown`,
  `DomainMarkdownOptions`, `DomainGlossaryOptions`, `DomainProjectionEntry`,
  `DomainProjectionTerm`, `DomainProjection`, `DomainProjectionResult`,
  `DomainRenderFinding`, `DomainRenderInput`) with no extra runtime export.
- `src/capabilities/decisions/glossary.ts` (new, 154 lines, SHA-256
  `ca5906a902bb8b3bbb3a5452e2b8daa3dd6eec2d0a130a36cdd0f79d5a07b6b2`): pure
  strict TypeScript parser/validator exporting `parseGlossary` and
  `validateGlossaryDocument` with identical behavior/findings/order/throws
  plus type-only declarations (`GlossaryEntry`, `GlossaryFinding`,
  `GlossaryDocumentTerm`, `GlossaryDocumentReport`). Imports nothing and has
  no effects.
- `scripts/lib/domain-projection.mjs` (24 lines, SHA-256
  `4e54fd0acf2c2fb4e4026d0dd1520d84c6d1ebc1fc51a20548721e5001ebea4a`): thin compatibility re-export of the typed owner; same path,
  8 export names and runtime identities; no logic or effects. Its side-effect
  import of `./decision-integrity.mjs` keeps that pure legacy module reachable
  in the public CLI runtime import closure and release-archive allowlist while
  its glossary helpers delegate to the typed glossary owner.
- `scripts/lib/decision-integrity.mjs` (311 lines, SHA-256
  `14c0c32e6a65419f467a298ac51b8f8669563ac735bed8c9e58176b71d0dcb35`):
  delegates/re-exports only `parseGlossary` and `validateGlossaryDocument`
  from `../../src/capabilities/decisions/glossary.ts`; every other F9 export,
  value, behavior, error shape, CLI output and source-purity expectation stays
  unchanged (no node:fs/writeFile/network/Date.now token added; no full F9
  migration).
- `src/capabilities/decisions/domain-projection.test.ts` (new, 464 lines,
  SHA-256 `6e9f2e6520d466d13849eca6c39acd83bafcd93926b04fe977f42037323696b5`):
  4 strict typed tests with `satisfies` and type-level assertions covering all
  exported domain/glossary types, runtime export names/frozen constants,
  item/parser/projection/glossary/render smoke checks, malformed-input findings
  and non-mutation; no cast, `any`, non-null or TypeScript-ignore token even in
  comments, no dependency/network/model draw.
- `scripts/lib/domain-projection-typed.test.mjs` (new, 2977 lines, SHA-256
  `1e011cdc5ef5679dc244b566aa96672a1e1f9f6ce7ce42dde50eeee138213686`): 10
  model-free tests embedding the captured pre-extraction oracle and covering
  wrapper/legacy-export identity and thinness, frozen hashes, all 11/17/5
  frozen cases, 7 decision glossary fixture cases, the 58-term accepted
  glossary, all 131 captured edge/malformed/throw/renderer cases,
  determinism/non-mutation, deliberate drift negative control,
  purity/import/no-cycle/forbidden-token checks, decision-integrity delegation
  boundary and read-only CLI JSON/text parity; no cast, `any`, non-null or
  TypeScript-ignore token even in comments, no dependency/network/model draw.
- `docs/evals/domain-projection-migration.md` (this page).
- `docs/architecture.md` (848 lines, SHA-256
  `3fd79fa93dfadefd7f5a41c49448e7a715007c7b507ed6d5b449c37706229862`): D3/D8
  layout, typed capability list, accessible text and provenance synced for the
  two typed modules, thin wrapper, glossary delegation and preserved legacy
  module closure; D8 measured counts
  updated from `189 modules, 601 dependencies` to `191 modules, 604
  dependencies` at base `006cb95`; typed capabilities 39 -> 41, scripts/lib ->
  typed capabilities imports 13 -> 15, capabilities -> kernel parser 3 -> 4,
  scripts/lib -> kernel 1 -> 0; no new diagram, rule or debt edge.
- `docs/diagrams/README.md` (78 lines, SHA-256
  `3928f9731e9ad13a5d734e5960644df5ae5304d69bdbd38c0fef66c8f6dbd5c5`): D3/D8
  registry provenance, underlying commit, regeneration counts (`191 modules,
  604 dependencies`) and review triggers updated for `SPEC-0235`; no new
  diagram or architecture rule.
- `docs/specs/active/SPEC-0235-domain-projection-pure-strict-typescript-migration.md`:
  Results recorded and `status: implemented` only after all declared gates
  passed.

No schema/version/field, digest, finding, CLI contract, authority/policy,
dependency/package/lockfile, CI, frozen fixture/test expectation, historical
evidence, ADR, accepted glossary or skill changed. No sanctioned hash edit was
required for this slice.

## Module / import / ownership map

| Owner / surface | Module | Imports | Notes |
| --- | --- | --- | --- |
| Pure typed DomainProjection owner | `src/capabilities/decisions/domain-projection.ts` | `node:crypto` (`createHash`), `../../kernel/contracts/markdown.ts` (`parseFrontmatter`), `./glossary.ts` | 8 runtime exports; effect-free; acyclic; type-only domain declarations; no `scripts/lib` import. |
| Pure typed glossary helper | `src/capabilities/decisions/glossary.ts` | none | 2 runtime exports; effect-free; acyclic; type-only glossary declarations; no `scripts/lib` import. |
| Compatibility wrapper | `scripts/lib/domain-projection.mjs` | `../../src/capabilities/decisions/domain-projection.ts` and side-effect `./decision-integrity.mjs` | Re-export-only compatibility path; no logic; the side-effect import keeps the pure legacy module in the public CLI import closure/archive allowlist. |
| Legacy F9 glossary delegation | `scripts/lib/decision-integrity.mjs` | `../../src/capabilities/decisions/glossary.ts` only | Re-exports only the two glossary helpers; all other F9 exports/behavior/source purity preserved. |
| Read-only CLI consumer | `scripts/domain-projection.mjs` | `./lib/domain-projection.mjs` | Unchanged; JSON/text parity observed against wrapper and typed owners. |
| Frozen fixtures/tests/glossary | `scripts/lib/fixtures/*.json`, `scripts/lib/*.test.mjs`, `docs/glossary.md`, `src/kernel/contracts/markdown.ts` | fixture/test hashes pinned in the differential test | Unmodified and byte-identical. |
| Dependency graph | `npm run --silent boundaries` | two new modules + three new import edges | 191 modules, 604 dependencies, 0 violations, 0 cycles; no new debt edge or runtime dependency. |

## Old/new parity matrix

| Surface | Pre-extraction (`a861e84`) | Post-extraction compatibility paths and typed owners | Evidence / result |
| --- | --- | --- | --- |
| DomainProjection export names/identities | 8 named exports | Same 8 names; wrapper value `===` typed owner value for every export | Differential test 1; sorted `Object.keys` exact. |
| Constants/values/frozen status | Schema `1.0.0`, frozen producer object and item-types array | Identical values and frozen owner objects/arrays | Differential tests 1 and 2; typed test 1. |
| Validation findings/order/messages/normalized item | Captured full `JSON.stringify` per case | Byte-identical for all 11 frozen item cases plus malformed/edge cases | Embedded oracle; differential tests 3 and 6. |
| Domain parse/validate output and digest | Captured parse, validate and full projection JSON per case | Byte-identical for all 17 frozen domain cases plus edge cases; `semantic_equivalence: "unknown"` and sha256 digest preserved | Embedded oracle; differential tests 4 and 6. |
| Glossary projection/render | Captured full result and render text per case | Byte-identical for all 5 frozen glossary cases; 58-term accepted glossary projects 58 terms | Embedded oracle; differential tests 5 and 6. |
| Glossary helper parse/validate | Captured parse/validate JSON for 5 glossary cases, 7 decision glossary document fixtures and 58-term accepted glossary | Byte-identical through both `scripts/lib/decision-integrity.mjs` and typed `glossary.ts` | Embedded oracle; differential test 5. |
| Renderer text | Captured exact strings and malformed renderer throws | Identical text and native TypeError names/messages | Embedded oracle; differential tests 4-6. |
| Thrown errors | Captured native error name/message pairs | Exact same names/messages and functions | Embedded oracle; differential test 6. |
| Determinism/non-mutation | Repeated calls deep-equal; inputs unchanged | Wrapper/typed repeated outcomes equal; inputs unchanged across frozen and 131 edge cases | Differential tests 3-7. |
| Decision-integrity F9 surface | 16 runtime exports and function lengths | Same 16 names/lengths/values; only two helpers delegate to typed glossary owner | Differential tests 1, 5, 6, 9; existing decision-integrity tests unchanged. |
| CLI JSON/text | Pre-extraction CLI output through wrapper | CLI JSON/text equals typed owner output; temp targets unchanged | Differential test 10; existing 5 domain tests unchanged. |
| Unmodified existing tests/fixtures | 5 domain-projection + 8 decision-integrity + 923 lib tests pass | Same tests/fixtures pass byte-identical (fixture/test/CLI/kernel/glossary hashes pinned) | Post command results below. |
| Purity/imports/no cycle | Legacy imported crypto + decision-integrity + kernel parser | Typed owner imports exactly `node:crypto`, kernel `parseFrontmatter`, `./glossary.ts`; glossary imports nothing; reachable local graph three files acyclic; no forbidden tokens | Differential test 9; boundaries 0 violations. |
| Drift negative control | Pre-extraction oracle | Mutated expected JSON/text/throw rejected with `oracle drift` | Differential test 8 (non-vacuous failure control). |
| Type-only domain surface | No exported types | 8 DomainProjection runtime exports + 2 glossary runtime exports only; exported types covered by `satisfies` and type-level assertions | Typed tests 1-4; typecheck exit 0. |

## Post-migration model-free commands and observed results

Run from this worktree root with `LC_ALL=C TZ=UTC` after the changes above
(observed final runs):

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/domain-projection.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0` |
| `node --test scripts/lib/domain-projection-typed.test.mjs` | exit 0 — `tests 10`, `pass 10`, `fail 0` |
| `node --test src/capabilities/decisions/domain-projection.test.ts` | exit 0 — `tests 4`, `pass 4`, `fail 0` |
| `node --test scripts/lib/decision-integrity.test.mjs` | exit 0 — `tests 8`, `pass 8`, `fail 0` |
| `node --test scripts/lib/decision-frontier.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0` |
| `node --test scripts/lib/spec-contract.test.mjs` | exit 0 — `tests 14`, `pass 14`, `fail 0` |
| `node --test scripts/lib/release-archive.test.mjs` | exit 0 — `tests 16`, `pass 16`, `fail 0` |
| `node --test scripts/lib/cli.test.mjs` | exit 0 — `tests 33`, `pass 33`, `fail 0` |
| `node --test "src/**/*.test.ts"` | exit 0 — `tests 27`, `pass 27`, `fail 0` (4 new typed tests) |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 933`, `pass 933`, `fail 0` (10 new differential tests) |
| `npm run --silent typecheck` | exit 0 — empty stdout/stderr (TypeScript `7.0.2`) |
| `npm run --silent lint:code` | exit 0 — `85 findings across 65 files match 85 explicit baseline entries; 0 new, 0 stale` |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (191 modules, 604 dependencies cruised)` |
| `npm run --silent release:check` | exit 0 — `ok consumer smoke — archive agent-skills@1.1.0-preview.1 (1); checks 17; isolated HOME unchanged; workspace cleaned` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-catalog.mjs` | exit 0 — `20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots.` / `All clear.` |
| `npm run --silent selftest` | exit 0 — check, eval-lab, lib 933/933, bootstrap, staleness, rust-luminary, typed `src/**/*.test.ts` 27/27 and sensor parity `2/2 fixtures in parity` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0235-domain-projection-pure-strict-typescript-migration.md --base a861e84` | exit 0 after local commit — `contract holds`; diff touches exactly the ten declared files |

## Measured single-host pre/post cost baseline

Environment: the single macOS arm64 host above; exact commands below were run
from the worktree root with `LC_ALL=C TZ=UTC`. These are raw wall-clock samples
from one host, **not** a statistical study, warm-up-controlled experiment,
threshold or speedup claim. The import commands measure the dynamic import
inside an already-started Node process (`performance.now()` around
`await import(...)`), not Node startup (the Node process is already running and
startup is outside the timer); the focused-test and typecheck commands measure
an outer `spawnSync` wall duration that includes child process and tool
startup, with runner-reported `duration_ms` shown separately for focused tests.
Each row is `n = 5` sequential runs; raw samples are listed in order, no samples
were dropped.

### Pre-extraction (`a861e84`, old modules)

Commands:

```sh
# Old-module import (repeated 5 times; prints ms)
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { performance } from "node:perf_hooks"; const t = performance.now(); await import("./scripts/lib/domain-projection.mjs"); console.log((performance.now() - t).toFixed(3))'

# Focused tests and typecheck samples via outer spawnSync harness (repeated 5 times each)
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "scripts/lib/domain-projection.test.mjs"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "scripts/lib/decision-integrity.test.mjs"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("npm", ["run", "--silent", "typecheck"], { encoding: "utf8" }); samples.push({ ms: Number((performance.now() - t).toFixed(1)), status: r.status }) } console.log(JSON.stringify(samples))'
```

Raw samples:

| Measurement | n | Raw samples (ms) | Status |
| --- | ---: | --- | --- |
| Old-module dynamic import (`scripts/lib/domain-projection.mjs`) | 5 | `65.939, 35.126, 38.855, 39.030, 37.802` | all import OK |
| Focused test wall (`scripts/lib/domain-projection.test.mjs`) | 5 | `719.3, 613.1, 718.9, 901.5, 876.4` (runner-reported `duration_ms`: `668.091667, 578.707209, 679.522667, 866.9345, 839.023458`) | all exit 0 |
| Focused test wall (`scripts/lib/decision-integrity.test.mjs`) | 5 | `393.8, 345.1, 356.8, 303.7, 325.4` (runner-reported `duration_ms`: `349.547584, 311.114542, 315.382333, 271.027125, 293.662625`) | all exit 0 |
| Typecheck wall (`npm run --silent typecheck`) | 5 | `775.4, 328.0, 361.8, 326.0, 316.4` | all exit 0 |

### Post-migration (typed owners + compatibility paths)

Commands (same import/measurement shapes; direct typed path for the second
import row; typed differential and typed source tests added as their own
focused-test rows):

```sh
# Wrapper import (repeated 5 times; prints ms)
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { performance } from "node:perf_hooks"; const t = performance.now(); await import("./scripts/lib/domain-projection.mjs"); console.log((performance.now() - t).toFixed(3))'

# Direct typed DomainProjection import (repeated 5 times; prints ms)
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { performance } from "node:perf_hooks"; const t = performance.now(); await import("./src/capabilities/decisions/domain-projection.ts"); console.log((performance.now() - t).toFixed(3))'

# Focused tests and typecheck via the same outer spawnSync harness used pre (repeated 5 times each)
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "scripts/lib/domain-projection.test.mjs"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "scripts/lib/domain-projection-typed.test.mjs"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "src/capabilities/decisions/domain-projection.test.ts"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "scripts/lib/decision-integrity.test.mjs"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("npm", ["run", "--silent", "typecheck"], { encoding: "utf8" }); samples.push({ ms: Number((performance.now() - t).toFixed(1)), status: r.status }) } console.log(JSON.stringify(samples))'
```

Raw samples:

| Measurement | n | Raw samples (ms) | Status |
| --- | ---: | --- | --- |
| Wrapper dynamic import (`scripts/lib/domain-projection.mjs`) | 5 | `36.109, 35.321, 34.800, 33.928, 35.937` | all import OK |
| Direct typed dynamic import (`src/capabilities/decisions/domain-projection.ts`) | 5 | `36.048, 35.162, 35.785, 37.574, 35.139` | all import OK |
| Focused test wall (`scripts/lib/domain-projection.test.mjs`) | 5 | `693.6, 679.0, 668.3, 695.3, 707.4` (runner-reported `duration_ms`: `649.571917, 644.953042, 635.538042, 658.009084, 676.540666`) | all exit 0 |
| Differential test wall (`scripts/lib/domain-projection-typed.test.mjs`) | 5 | `611.5, 629.1, 594.8, 631.2, 618.4` (runner-reported `duration_ms`: `561.428917, 593.9285, 561.719208, 562.406083, 583.873458`) | all exit 0 |
| Typed source test wall (`src/capabilities/decisions/domain-projection.test.ts`) | 5 | `134.9, 164.4, 122.0, 119.8, 122.5` (runner-reported `duration_ms`: `83.948958, 129.72075, 87.880167, 88.386209, 89.009291`) | all exit 0 |
| Focused test wall (`scripts/lib/decision-integrity.test.mjs`) | 5 | `628.5, 599.0, 632.6, 595.4, 592.1` (runner-reported `duration_ms`: `575.569709, 565.97975, 596.85875, 563.254375, 558.526583`) | all exit 0 |
| Typecheck wall (`npm run --silent typecheck`) | 5 | `398.5, 287.2, 286.7, 274.8, 281.1` | all exit 0 |

These samples are reported as observations only; no threshold, ratio, speedup,
variance, significance or general performance claim is made. First samples show
warm/cold outliers (especially typecheck and first imports), process/tool
startup is included in wall rows, Node startup is not included in the
dynamic-import rows, and host load varied between the pre and post batches, so
the batches are not a comparison.

## New/typed test counts and purity/boundary observations

- `src/capabilities/decisions/domain-projection.test.ts`: 4 tests (type-level
  assertions compile-time plus runtime smoke checks).
- `scripts/lib/domain-projection-typed.test.mjs`: 10 tests (wrapper/export
  identity/thinness, frozen hashes, 11 item, 17 domain, 5 glossary and 7
  decision glossary fixture cases, 58-term accepted glossary, 131 edge/throw/
  render cases, determinism/non-mutation, drift control, purity/import graph,
  decision-integrity delegation and CLI read-only parity).
- Existing `scripts/lib/domain-projection.test.mjs` (5 tests) and
  `scripts/lib/decision-integrity.test.mjs` (8 tests) stay unchanged and green.
  `node --test "src/**/*.test.ts"` now has 27 tests (23 + 4) and
  `node --test scripts/lib/*.test.mjs` now has 933 tests (923 + 10).
- Purity: `domain-projection.ts` imports only `node:crypto`, the kernel
  `parseFrontmatter` and `./glossary.ts`; `glossary.ts` imports nothing; the
  reachable local graph is exactly those two modules plus the kernel parser,
  acyclic; source scan rejects effect/network/clock/model tokens and cast/
  `any`/non-null/TypeScript-ignore tokens even in comments. The wrapper is one
  side-effect import of the pure legacy module plus one re-export statement
  from the typed owner with no implementation tokens; `decision-integrity.mjs`
  imports only the typed glossary helper, keeps every other export and adds no
  forbidden source token.
- Boundaries: `npm run --silent boundaries` reports 191 modules, 604
  dependencies, 0 violations, 0 cycles; the slice adds two repository modules
  (capabilities 39 -> 41) and three import-graph dependencies (601 -> 604), moves
  the scripts/lib -> typed capabilities edge count from 13 to 15, capabilities
  -> kernel parser from 3 to 4 and scripts/lib -> kernel from 1 to 0, with no
  new runtime dependency, layer, cycle or allowlisted debt edge (the four known
  debt edges are unchanged). `npm run --silent lint:code` reports 85 baseline
  findings across 65 files, 0 new and 0 stale. No package/lockfile/CI/schema/
  version/behavior/authority/policy change.

## D3/D8 measured sync observations

`docs/architecture.md` and `docs/diagrams/README.md` updated in the same
bounded change from the measured `npm run --silent boundaries` output
(`191 modules, 604 dependencies cruised, 0 violations, 0 cycles`): D3/D8
legends, typed capability list (`decisions/{decision-frontier,domain-projection,glossary}`),
accessible text, capability/module counts (41 capabilities, 182 repository
modules, 191 total), edge groups (scripts/lib -> typed capabilities 15,
capabilities -> kernel parser 4, scripts/lib -> kernel 0), provenance for
`SPEC-0235` and this evidence page. Existing debt edges remain exactly the four
allowlisted edges and the remaining-migration node stays proposed (not
shipped). No counts, debt removal or shipped claims were invented.

## Frozen hashes preserved

| File | SHA-256 (pre and post) |
| --- | --- |
| `scripts/lib/fixtures/domain-projections.json` | `969cb0c1565dd18abeecb5313816d10e0eeb819ccbb182e03e02f2c08486722d` |
| `scripts/lib/fixtures/decision-integrity.json` | `60f8f5a4effcb291c176da74ea706b3651e5161edfcbbc242c43284056ab3be8` |
| `scripts/lib/domain-projection.test.mjs` | `e090eb683067140c6fc6c18d889eed68286d860a053984a2985f6a21dd8703fe` |
| `scripts/lib/decision-integrity.test.mjs` | `ab8779faf659122121d526034509737ce7387fb5aa8e15ac9e9257a9389c32ea` |
| `scripts/domain-projection.mjs` | `38bdc596eed3577f836d0ee686a7b45e65472d49a0010f87f459e756c02d31c3` |
| `src/kernel/contracts/markdown.ts` | `517e46d1413ed1c976a11e6d6993933085569438c8e6be0e30c4438b88eb22e1` |
| `docs/glossary.md` | `2105f8955ee7e1ca849aef57f2fb893b461e466a232bbd855c850897e8d765fe` |

## Honest limits and non-goals

- This is a single-host, sequential `n = 5` raw timing snapshot; first samples
  show warm/cold outliers, process/tool startup is included in wall rows, Node
  startup is not included in the dynamic-import rows, and no statistical
  inference or speedup claim is supported.
- The parity oracle covers the 11/17/5 frozen domain fixtures, 7 decision
  glossary document fixtures, the 58-term accepted glossary and 131 captured
  malformed/edge/throw/renderer cases (including exact key order, renderer
  text, digest and native error text). It is behavioral equality for those
  captured inputs and existing consumers, not a formal proof over arbitrary
  JavaScript values (for example getters/proxies or other engines).
- The compatibility wrapper remains in place; wrapper retirement and further
  `.mjs` migrations (`F10`, `F12`, full `F9`, `F19`) are out of scope.
  `src/capabilities/decisions/glossary.ts` and
  `src/capabilities/decisions/domain-projection.ts` are the only new typed
  modules; no tsconfig, package, lockfile, CI, schema, CLI, policy, authority,
  docs README, skill, ADR or historical evidence change was made.
- The frozen fixtures and existing tests remain byte-identical; no new fixture
  file, model/network draw, global/real-project mutation, push, tag or release
  occurred.
