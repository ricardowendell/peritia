# DecisionFrontier pure strict-TypeScript migration — model-free evidence (`SPEC-0234`)

Status: model-free evidence for `SPEC-0234` (`V2.33.0`, `TASK-259`, issue
`#106`): the first bounded Tier 2 gap slice from the `SPEC-0233` audit queue
(`F10 DecisionFrontier`). Observed on one macOS arm64 host: `Darwin 27.2.0`,
macOS `27.2.1`, Apple M4 Max, 14 logical CPUs, `38654705664` bytes memory, Node
`v24.22.3`, npm `11.19.1`, Git `2.56.1`, TypeScript `7.0.2`,
`dependency-cruiser@18.9.1`, `@swc/core@1.16.31`, `@types/node@24.19.5`,
`oxlint@1.98.0`, `oxlint-tsgolint@7.1.2000`, `commander@15.1.0`. Model/API
cost: **$0, 0 tokens, 0 paid/model calls** (all commands are deterministic and
model-free). No network call, paid run, repository/global mutation, push, tag
or publication is involved. The worktree's gitignored `node_modules/` was
populated from the already-installed exact-pinned checkout after verifying the
pinned versions (`package-lock.json` unchanged); no `npm install` or network
download ran. Test fixtures used only isolated OS temp directories that were
removed.

Base revision: `974ad02faad5531d22e1ab0fe3f93f56914ff19c` (`974ad02`, branch
`pdlc/SPEC-0234-decision-frontier-pure-strict-typescript-migration`).
Related records: [`docs/architecture.md`](../architecture.md),
[`docs/diagrams/README.md`](../diagrams/README.md),
[`ADR-0006`](../decisions/ADR-0006-decision-frontier-persistence.md),
[`ADR-0007`](../decisions/ADR-0007-modular-node-typescript-core.md),
[`ADR-0008`](../decisions/ADR-0008-narrow-pure-kernel.md),
[`ADR-0016`](../decisions/ADR-0016-strict-typescript-target-for-maintained-runtime.md),
[`ADR-0017`](../decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md),
[`SPEC-0233`](../specs/active/SPEC-0233-tier-2-strict-typescript-contract-parity-audit.md),
[`docs/evals/decision-frontier.md`](decision-frontier.md),
[`docs/evals/tier-2-contract-parity-audit.md`](tier-2-contract-parity-audit.md),
[`docs/analysis/architecture/typescript-migration-rules.md`](../analysis/architecture/typescript-migration-rules.md),
[`SPEC-0234`](../specs/active/SPEC-0234-decision-frontier-pure-strict-typescript-migration.md),
and the frozen fixture/consumers `scripts/lib/fixtures/decision-frontiers.json`,
`scripts/lib/decision-frontier.test.mjs`, `scripts/decision-frontier.mjs`,
`scripts/lib/evidence-contract.mjs` and
`src/capabilities/evidence/contract.ts`.

## Frozen pre-extraction baseline (`974ad02`)

Before any edit, the legacy implementation and its frozen surfaces were:

| Path | Lines | SHA-256 | Role |
| --- | ---: | --- | --- |
| `scripts/lib/decision-frontier.mjs` | 330 | `ea5280409600e82e5d668cbd141488d43d18873c3a6cef92372198d5cc95197b` | Single pre-extraction implementation; 8 runtime exports; imports `node:crypto` and `./evidence-contract.mjs` (`canonical`). |
| `scripts/lib/fixtures/decision-frontiers.json` | 1825 | `3360e5f650bf0a6b54afb10679ecba6140b0b887c855c4b90bcc812cecf950d4` | Frozen 25 validation / 4 projection / 6 readiness fixture (`schema_version` `1.0.0`); stays byte-identical. |
| `scripts/lib/decision-frontier.test.mjs` | 209 | `afa23cf52b55780827190f488e0eaeabf35a159bfb4a36bf968df9da426ba2ae` | Existing unmodified model-free test (5 tests pre-extraction). |
| `scripts/decision-frontier.mjs` | 77 | `5217210e6f56c893366b9203a52e97e91ea24ba5c621a18c3b81d3cacfc95b55` | Unchanged read-only CLI importing the wrapper. |
| `scripts/lib/evidence-contract.mjs` | 35 | `871f49fb80ffffad745e0dd8c914c7363af0765e246f74c29203c664be83c3dc` | Compatibility facade for the typed `canonical` export. |
| `src/capabilities/evidence/contract.ts` | 458 | `ea228740ade4d3716c236c6f2162bfa0000eff5e60da3de4c9d90359e2654409` | Typed `canonical` helper reused by the typed owner. |

The pre-extraction module exposed exactly 8 runtime exports, in this surface:
`SCHEMA_VERSION` (`"1.0.0"`), `PRODUCER` (frozen `{name:"decision-frontier",version:"1.0.0"}`),
`DISPOSITIONS` (frozen `["open","resolved","deferred","accepted_risk"]`),
`shouldPersistFrontier`, `validateDecisionFrontier`,
`projectUnresolvedQuestions`, `applyFrontierToReadiness` and
`renderDecisionFrontier`.

### Pre-extraction command observations (`974ad02`)

| Command (from worktree root, `LC_ALL=C TZ=UTC`) | Observed result |
| --- | --- |
| `node --test scripts/lib/decision-frontier.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0`, `duration_ms 1206.180167` |
| `node --test scripts/lib/decision-frontier.test.mjs scripts/lib/spec-contract-typed.test.mjs scripts/lib/implementation-contract-typed.test.mjs scripts/lib/implementation-schema-parity.test.mjs` | exit 0 — `tests 30`, `pass 30`, `fail 0` |
| `npm run --silent typecheck` | exit 0 — empty stdout/stderr (TypeScript `7.0.2`) |
| `npm run --silent lint:code` | exit 0 — `85 findings across 60 files match 85 explicit baseline entries; 0 new, 0 stale` |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (188 modules, 600 dependencies cruised)` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-catalog.mjs` | exit 0 — `20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots.` / `All clear.` |

The complete captured oracle embedded in
`scripts/lib/decision-frontier-typed.test.mjs` was taken from this revision with
a temporary (removed before commit) model-free script invoking the unmodified
`scripts/lib/decision-frontier.mjs` over all 25 frozen validation cases, 4
projection cases and 6 readiness cases, plus 107 additional malformed, edge,
throw, determinism and renderer cases. It records exact
`JSON.stringify` results (including key insertion order), exact rendered text
and native error name/message pairs. No new fixture file was added and
`scripts/lib/fixtures/decision-frontiers.json` was not edited.

## What changed (the eleven declared files)

- `src/capabilities/decisions/decision-frontier.ts` (new, 661 lines, SHA-256
  `ab2b84aefbdf9f987c509532760372a789010caf2c1561bb6a2a020f181194e9`):
  pure strict Node 24 native erasable TypeScript single source of truth for the
  validator, projection, readiness bridge and renderer. Imports only
  `node:crypto` (`createHash`) and `canonical` from
  `../evidence/contract.ts`; no filesystem/process/git/network/clock/randomness/
  model access, no `scripts/lib/` import, no cycle, no cast, `any`, non-null
  assertion or TypeScript-ignore token. Exports the exact 8 runtime names/values
  plus type-only domain declarations (`DecisionFrontierDisposition`,
  `DecisionFrontierPersistenceFlags`, `DecisionFrontierPersistence`,
  `DecisionFrontierPersistenceState`, `DecisionFrontierRisk`,
  `DecisionFrontierNodeInput`, `DecisionFrontierInput`, `DecisionFrontierNode`,
  `DecisionFrontier`, `DecisionFrontierFinding`,
  `DecisionFrontierValidationOptions`, `DecisionFrontierValidationResult`,
  `OpenQuestionSet`, `DecisionFrontierProjectionResult`, readiness spec/finding/
  open-question/accepted-risk/input/report types, render finding/input types)
  with no additional runtime export. Preserves frozen constants/arrays,
  signatures, defaults, validation codes/paths/messages, finding order, digest
  algorithm/domain, key insertion order, renderer text/JSON, non-mutation,
  throws and `authorization: false`.
- `scripts/lib/decision-frontier.mjs` (18 lines, SHA-256
  `83b72b77bf337dffb09d79fd8a7310229e535b4333709330691b7a1a4af93275`): thin
  compatibility re-export of the typed owner only; all 8 export names and
  runtime identities preserved; no implementation, effects or dependency.
- `src/capabilities/decisions/decision-frontier.test.ts` (new, 382 lines,
  SHA-256
  `7e3181cfab31c8eafb512f3e9918c5f3d8b1083aabba30071e7525b781362a49`): strict
  typed `satisfies`/type-level assertions against all exported domain types,
  runtime export/frozen-constant smoke checks, typed frontier/readiness
  projection/bridge/render checks, malformed/bridge-throw smoke checks and
  non-mutation; no cast, `any`, non-null or TypeScript-ignore token even in
  comments, no dependency/network/model draw.
- `scripts/lib/decision-frontier-typed.test.mjs` (new, 4997 lines, SHA-256
  `6204640451ac0c7e40fb4f56d85fa6727dfdf84b6cfb96e84f01d2aeb73c1274`): 10
  model-free tests embedding the captured pre-extraction oracle, wrapper/typed
  export identity/thinness, frozen hashes, all 25/4/6 frozen cases, all 107
  malformed/edge/throw/render cases, determinism/non-mutation, deliberate drift
  negative control, purity/import/no-cycle/forbidden-token checks and read-only
  CLI JSON/text parity without writes; no cast, `any`, non-null or
  TypeScript-ignore token even in comments, no dependency/network/model draw.
- `docs/evals/decision-frontier-migration.md` (this page).
- `docs/architecture.md`: D3/D8 layout, typed capability list, accessible text,
  provenance and measured counts synced for `src/capabilities/decisions/decision-frontier.ts`
  and the thin wrapper; D8 measured counts updated from `188 modules, 600
  dependencies` to `189 modules, 601 dependencies` at base `006cb95`; stale
  typed-test discovery wording corrected in place to the existing quoted
  `node --test "src/**/*.test.ts"` package/CI/catalog wiring; no new diagram,
  rule or package/CI/catalog change.
- `docs/diagrams/README.md`: D3/D8 registry provenance, underlying model/commit,
  regeneration counts (`189 modules, 601 dependencies`) and review triggers
  updated for `SPEC-0234`; no new diagram, no architecture rule change.
- `scripts/lib/spec-contract-typed.test.mjs`: ONLY the
  `"scripts/lib/decision-frontier.mjs"` entry in `FROZEN_HASHES` updated from
  `ea5280409600e82e5d668cbd141488d43d18873c3a6cef92372198d5cc95197b` to
  `83b72b77bf337dffb09d79fd8a7310229e535b4333709330691b7a1a4af93275` because
  the wrapper changed; every other hash, fixture oracle, consumer assertion and
  test is unchanged.
- `scripts/lib/implementation-contract-typed.test.mjs`: ONLY the
  `SPEC_CONTRACT_TYPED_HASH` constant updated from
  `b9b594840f39c9af89dae7a150d7d3369f922d07d5a9ad48287cbeb44362214c` to
  `a3cca6e937e1a2f70830f70926a73c2d940c518c93787347373f8eaa12c558d3` because
  the preceding sanctioned entry edit changed that test file's digest; every
  other oracle, assertion and test is unchanged.
- `scripts/lib/implementation-schema-parity.test.mjs` (SHA-256
  `98b15dceedcf6ac974a8c62e8a6af9c73d45474b7ec41b334dbe7efb5e06b4c0`): ONLY
  the `"scripts/lib/spec-contract-typed.test.mjs"` entry in `FROZEN_HASHES`
  updated from
  `b9b594840f39c9af89dae7a150d7d3369f922d07d5a9ad48287cbeb44362214c` to
  `a3cca6e937e1a2f70830f70926a73c2d940c518c93787347373f8eaa12c558d3` after the
  main scope amendment `a17914c` added this file as the eleventh declared file
  and refreshed the prompt-corpus digest constant; main's prompt-corpus digest
  constant and every other hash, oracle, assertion and test are preserved.
- `docs/specs/active/SPEC-0234-decision-frontier-pure-strict-typescript-migration.md`:
  amended scope (eleven declared files, three sanctioned hash-entry updates)
  and Results recorded; `status: implemented` after all declared gates passed.

No schema/version/field, canonical JSON algorithm, digest, finding, CLI
contract, authority/policy, dependency/package/lockfile, CI, frozen fixture/test
expectation, historical evidence, ADR, `docs/README.md`, skill or file outside
the eleven declared files changed. `docs/evals/spec-contract-migration-pilot.md`,
historical ADRs and history were not rewritten.

## Module / import / ownership map

| Owner / surface | Module | Imports | Notes |
| --- | --- | --- | --- |
| Pure typed owner | `src/capabilities/decisions/decision-frontier.ts` | `node:crypto` (`createHash`), `../evidence/contract.ts` (`canonical`) | 8 runtime exports; effect-free; acyclic; no duplicated canonical helper or dependency; type-only domain declarations. |
| Compatibility wrapper | `scripts/lib/decision-frontier.mjs` | `../../src/capabilities/decisions/decision-frontier.ts` only | Re-export-only compatibility path; no logic. |
| Read-only CLI consumer | `scripts/decision-frontier.mjs` | `./lib/decision-frontier.mjs` | Unchanged; JSON/text parity observed against wrapper and typed owner. |
| Frozen oracle fixtures/tests | `scripts/lib/fixtures/decision-frontiers.json`, `scripts/lib/decision-frontier.test.mjs` | fixture/test frozen hashes pinned in the differential test | Unmodified and byte-identical. |
| Dependency graph | `npm run --silent boundaries` | `scripts/lib/decision-frontier.mjs` -> `src/capabilities/decisions/decision-frontier.ts` -> `evidence/contract.ts` + `node:crypto` | 189 modules, 601 dependencies, 0 violations, 0 cycles; no new debt edge or runtime dependency. |

## Old/new parity matrix

| Surface | Pre-extraction (`974ad02`) | Post-extraction wrapper | Evidence / result |
| --- | --- | --- | --- |
| Export names and identities | 8 named exports | Same 8 names; wrapper value `===` typed owner value for every export | Differential test 1; sorted `Object.keys` exact. |
| Constants/values/frozen status | Schema `1.0.0`, frozen producer object and dispositions array | Identical values and frozen owner objects/arrays | Differential tests 1 and 2; typed test 1. |
| Validation findings/order/messages/normalized output | Captured full `JSON.stringify` result per case | Byte-identical for all 25 frozen validation cases plus malformed/edge cases | Embedded oracle; differential tests 3 and 6. |
| OpenQuestionSet projection | Captured full `JSON.stringify` result per case | Byte-identical for all 4 frozen projection cases plus malformed/edge cases | Embedded oracle; differential tests 4 and 6. |
| Readiness bridge output/digest/authorization | Captured full `JSON.stringify` result per case | Byte-identical for all 6 frozen readiness cases plus edge/throw cases; `authorization: false` and raw-frontier digest preserved | Embedded oracle; differential tests 5 and 6. |
| Renderer text | Captured exact strings | Identical for validation, readiness and malformed renderer inputs | Embedded oracle; differential tests 6 and 10. |
| Thrown errors | Captured native TypeError/Error name and message | Exact same names/messages and functions | Embedded oracle; differential test 6 (14 throw cases). |
| Determinism / non-mutation | Repeated calls deep-equal; inputs unchanged | Wrapper/typed repeated outcomes equal; inputs unchanged across frozen and 107 edge cases | Differential tests 3-7. |
| CLI JSON/text | Pre-extraction output captured through wrapper | CLI JSON/text equals typed owner output; temp target unchanged | Differential test 10; existing 5 tests unchanged. |
| Unmodified existing tests | 5 decision-frontier + 30 combined neighbour tests pass | Same tests pass byte-identical (fixture/test/CLI hashes pinned) | Post command results below. |
| Purity / imports / no cycle | Legacy imported evidence facade + crypto | Typed imports exactly `node:crypto` and `../evidence/contract.ts`; reachable local graph exactly two files acyclic; no forbidden tokens | Differential test 9; boundaries 0 violations. |
| Drift negative control | Pre-extraction oracle | Mutated expected output/throw is rejected with `oracle drift` | Differential test 8 (non-vacuous failure control). |
| Type-only domain surface | No exported types | 8 runtime exports only; exported types covered by `satisfies` and type-level assertions | Typed test 1-3; typecheck exit 0. |

## Post-migration model-free commands and observed results

Run from this worktree root with `LC_ALL=C TZ=UTC` after the changes above
(observed final runs):

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/decision-frontier.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0` |
| `node --test scripts/lib/decision-frontier-typed.test.mjs` | exit 0 — `tests 10`, `pass 10`, `fail 0` |
| `node --test src/capabilities/decisions/decision-frontier.test.ts` | exit 0 — `tests 3`, `pass 3`, `fail 0` |
| `node --test "src/**/*.test.ts"` | exit 0 — `tests 23`, `pass 23`, `fail 0` (3 new typed tests) |
| `node --test scripts/lib/spec-contract.test.mjs` | exit 0 — `tests 14`, `pass 14`, `fail 0` |
| `node --test scripts/lib/spec-contract-typed.test.mjs` | exit 0 — `tests 11`, `pass 11`, `fail 0` |
| `node --test scripts/lib/implementation-contract-typed.test.mjs` | exit 0 — `tests 6`, `pass 6`, `fail 0` |
| `node --test scripts/lib/implementation-contract.test.mjs` | exit 0 — `tests 7`, `pass 7`, `fail 0` |
| `node --test scripts/lib/implementation-schema-parity.test.mjs` | exit 0 — `tests 8`, `pass 8`, `fail 0` |
| `node --test scripts/lib/release-archive.test.mjs` | exit 0 — `tests 16`, `pass 16`, `fail 0` |
| `node --test scripts/lib/cli.test.mjs` | exit 0 — `tests 33`, `pass 33`, `fail 0` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 923`, `pass 923`, `fail 0` |
| `npm run --silent typecheck` | exit 0 — empty stdout/stderr (TypeScript `7.0.2`) |
| `npm run --silent lint:code` | exit 0 — `85 findings across 62 files match 85 explicit baseline entries; 0 new, 0 stale` (new typed files add 0 findings) |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (189 modules, 601 dependencies cruised)` |
| `npm run --silent release:check` | exit 0 — `ok consumer smoke — archive agent-skills@1.1.0-preview.1 (1); checks 17; isolated HOME unchanged; workspace cleaned` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-catalog.mjs` | exit 0 — `20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots.` / `All clear.` |
| `git diff --check` | exit 0 — no output |
| `npm run --silent selftest` | exit 0 — `check`, eval-lab, lib 923/923, bootstrap, staleness, rust-luminary, typed `src/**/*.test.ts` 23/23 and sensor parity `2/2 fixtures in parity` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0234-decision-frontier-pure-strict-typescript-migration.md --base a17914c` | exit 0 after local commit — `contract holds`; diff touches exactly the eleven declared files |

### Scope amendment and gate closure

The initial ten-file run left `scripts/lib/implementation-schema-parity.test.mjs`
(SPEC-0230) failing because it also pins `scripts/lib/spec-contract-typed.test.mjs`
in `FROZEN_HASHES`; the main scope amendment `a17914c` added it as the eleventh
declared file solely for that entry (and refreshed the prompt-corpus digest
constant after restamping the prompt). With that entry updated from
`b9b59484…` to `a3cca6e9…`, `node --test scripts/lib/*.test.mjs` passes all 923
tests, `npm run --silent selftest` passes end to end, and `spec-check --base
a17914c` holds with the diff touching exactly the eleven declared files. No
other hash, oracle, assertion, prompt-corpus digest constant or test changed.

## Measured single-host pre/post cost baseline

Environment: the single macOS arm64 host above; exact commands below were run
from the worktree root with `LC_ALL=C TZ=UTC`. These are raw wall-clock samples
from one host, **not** a statistical study, warm-up-controlled experiment,
threshold or speedup claim. The import command measures the dynamic import
inside an already-started Node process (`performance.now()` around
`await import(...)`), not Node startup (the Node process is already running and
startup is outside the timer); the focused-test and typecheck commands measure
an outer `spawnSync` wall duration that includes child process startup and tool
startup, with runner-reported `duration_ms` shown separately for focused tests.
Each row is `n = 5` sequential runs; raw samples are listed in order, no samples
were dropped.

### Pre-extraction (`974ad02`, old module)

Commands:

```sh
# Old-module import (repeated 5 times; prints ms)
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { performance } from "node:perf_hooks"; const t = performance.now(); await import("./scripts/lib/decision-frontier.mjs"); console.log((performance.now() - t).toFixed(3))'

# Focused test and typecheck samples via outer spawnSync harness (repeated 5 times each)
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "scripts/lib/decision-frontier.test.mjs"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("npm", ["run", "--silent", "typecheck"], { encoding: "utf8" }); samples.push({ ms: Number((performance.now() - t).toFixed(1)), status: r.status }) } console.log(JSON.stringify(samples))'
```

Raw samples:

| Measurement | n | Raw samples (ms) | Status |
| --- | ---: | --- | --- |
| Old-module dynamic import (`scripts/lib/decision-frontier.mjs`) | 5 | `129.733, 44.207, 74.069, 82.500, 51.706` | all import OK |
| Focused test wall (`scripts/lib/decision-frontier.test.mjs`) | 5 | `1177.3, 1256.3, 1261.0, 1155.9, 1083.6` (runner-reported `duration_ms`: `1106.772375, 1141.17225, 1165.241, 1122.929375, 1029.641375`) | all exit 0 |
| Typecheck wall (`npm run --silent typecheck`) | 5 | `828.5, 491.2, 515.9, 571.7, 678.7` | all exit 0 |

### Post-migration (typed owner + wrapper)

Commands (same import/measurement shapes; direct typed path for the second
import row; typed differential and typed source tests added as their own
focused-test rows):

```sh
# Wrapper import (repeated 5 times; prints ms)
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { performance } from "node:perf_hooks"; const t = performance.now(); await import("./scripts/lib/decision-frontier.mjs"); console.log((performance.now() - t).toFixed(3))'

# Direct typed import (repeated 5 times; prints ms)
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { performance } from "node:perf_hooks"; const t = performance.now(); await import("./src/capabilities/decisions/decision-frontier.ts"); console.log((performance.now() - t).toFixed(3))'

# Focused tests and typecheck via the same outer spawnSync harness as pre (repeated 5 times each)
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "scripts/lib/decision-frontier.test.mjs"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "scripts/lib/decision-frontier-typed.test.mjs"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "src/capabilities/decisions/decision-frontier.test.ts"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("npm", ["run", "--silent", "typecheck"], { encoding: "utf8" }); samples.push({ ms: Number((performance.now() - t).toFixed(1)), status: r.status }) } console.log(JSON.stringify(samples))'
```

Raw samples:

| Measurement | n | Raw samples (ms) | Status |
| --- | ---: | --- | --- |
| Wrapper dynamic import (`scripts/lib/decision-frontier.mjs`) | 5 | `45.622, 39.298, 39.654, 40.369, 41.511` | all import OK |
| Direct typed dynamic import (`src/capabilities/decisions/decision-frontier.ts`) | 5 | `44.104, 46.243, 40.218, 38.786, 40.993` | all import OK |
| Focused test wall (`scripts/lib/decision-frontier.test.mjs`) | 5 | `835.8, 761.4, 763.4, 766.3, 850.6` (runner-reported `duration_ms`: `787.492125, 729.771167, 733.955208, 735.91675, 820.412291`) | all exit 0 |
| Differential test wall (`scripts/lib/decision-frontier-typed.test.mjs`) | 5 | `452.7, 410.2, 432.5, 452.4, 476.2` (runner-reported `duration_ms`: `393.392667, 379.29, 397.247208, 419.937208, 439.112916`) | all exit 0 |
| Typed source test wall (`src/capabilities/decisions/decision-frontier.test.ts`) | 5 | `141.8, 150.2, 119.9, 121.8, 130.4` (runner-reported `duration_ms`: `98.614958, 95.671834, 87.381667, 90.641708, 97.872625`) | all exit 0 |
| Typecheck wall (`npm run --silent typecheck`) | 5 | `712.8, 314.0, 316.4, 327.3, 324.6` | all exit 0 |

These samples are reported as observations only; no threshold, ratio, speedup,
variance, significance or general performance claim is made. First samples show
warm/cold outliers (especially typecheck and first import), process/tool
startup is included in wall rows, Node startup is not included in the
dynamic-import rows, and host load varied between the pre and post batches, so
the batches are not a comparison.

## New/typed test counts and purity/boundary observations

- `src/capabilities/decisions/decision-frontier.test.ts`: 3 tests (type-level
  assertions compile-time plus runtime smoke checks).
- `scripts/lib/decision-frontier-typed.test.mjs`: 10 tests (oracle parity,
  wrapper identity/thinness, frozen hashes, 25 validation, 4 projection, 6
  readiness, 107 edge/throw/render cases, determinism/non-mutation, drift
  control, purity/import graph, CLI read-only parity).
- Existing `scripts/lib/decision-frontier.test.mjs`: 5 tests, unchanged and
  green. `node --test "src/**/*.test.ts"`: 23 tests, all pass (3 new).
- Purity: typed owner imports only `node:crypto` and
  `../evidence/contract.ts`; the reachable local graph is the typed owner plus
  `evidence/contract.ts`, acyclic; source scan rejects effect/network/clock/
  model tokens and cast/`any`/non-null/TypeScript-ignore tokens. Wrapper is one
  re-export statement with no implementation tokens.
- Boundaries: `npm run --silent boundaries` reports 189 modules, 601
  dependencies, 0 violations, 0 cycles; the new slice adds one repository
  module and one import-graph dependency, no new runtime dependency/layer/debt.
  `npm run --silent lint:code` reports 85 baseline findings across 62 files, 0
  new and 0 stale. No package/lockfile/CI/schema/version/behavior/authority/
  policy change.

## Sanctioned hash old/new values

| File | Old SHA-256 | New SHA-256 | Reason |
| --- | --- | --- | --- |
| `scripts/lib/decision-frontier.mjs` | `ea5280409600e82e5d668cbd141488d43d18873c3a6cef92372198d5cc95197b` | `83b72b77bf337dffb09d79fd8a7310229e535b4333709330691b7a1a4af93275` | Implementation replaced by thin compatibility re-export. |
| `scripts/lib/spec-contract-typed.test.mjs` | `b9b594840f39c9af89dae7a150d7d3369f922d07d5a9ad48287cbeb44362214c` | `a3cca6e937e1a2f70830f70926a73c2d940c518c93787347373f8eaa12c558d3` | Only the `FROZEN_HASHES["scripts/lib/decision-frontier.mjs"]` entry updated to the new wrapper digest. |
| `scripts/lib/implementation-contract-typed.test.mjs` | `80d3923892303bb5dcdd6c2091acc6ff85a1b0ff8e0d464858aa0daf5726b257` | `0f1b8d327a32c2257d72415fdc084383d65a2678b10b709b7b5da2f669214b58` | Only the `SPEC_CONTRACT_TYPED_HASH` constant updated to the new `spec-contract-typed.test.mjs` digest. |
| `scripts/lib/implementation-schema-parity.test.mjs` | `f7a19c70cd2f05854a4f65d056d263966264309f6ad132f3c36f7e6fe040bca2` | `98b15dceedcf6ac974a8c62e8a6af9c73d45474b7ec41b334dbe7efb5e06b4c0` | Only the `FROZEN_HASHES["scripts/lib/spec-contract-typed.test.mjs"]` entry updated `b9b59484…` -> `a3cca6e9…`; main's prompt-corpus digest constant preserved. |

`scripts/lib/fixtures/decision-frontiers.json`
(`3360e5f650bf0a6b54afb10679ecba6140b0b887c855c4b90bcc812cecf950d4`),
`scripts/lib/decision-frontier.test.mjs`
(`afa23cf52b55780827190f488e0eaeabf35a159bfb4a36bf968df9da426ba2ae`),
`scripts/decision-frontier.mjs`
(`5217210e6f56c893366b9203a52e97e91ea24ba5c621a18c3b81d3cacfc95b55`),
`scripts/lib/evidence-contract.mjs`
(`871f49fb80ffffad745e0dd8c914c7363af0765e246f74c29203c664be83c3dc`) and
`src/capabilities/evidence/contract.ts`
(`ea228740ade4d3716c236c6f2162bfa0000eff5e60da3de4c9d90359e2654409`) stay
byte-identical. `docs/evals/spec-contract-migration-pilot.md` is untouched.

## Honest limits and non-goals

- This is a single-host, sequential `n = 5` raw timing snapshot; first samples
  show warm/cold outliers, process/tool startup is included in wall rows, Node
  startup is not included in the dynamic-import rows, and no statistical
  inference or speedup claim is supported.
- The parity oracle covers the 25 frozen validation, 4 projection and 6
  readiness cases plus 107 captured malformed/edge/throw/renderer cases
  (including exact key order, renderer text, digest and native error text). It
  is behavioral equality for those captured inputs and existing consumers, not
  a formal proof over arbitrary JavaScript values (for example getters/proxies
  or other engines).
- The wrapper remains in place; retirement and further `.mjs` migrations
  (`F11`, `F12`, `F9`, `F19`) are out of scope. `src/capabilities/decisions/decision-frontier.ts`
  is the only new typed module; no tsconfig, package, lockfile, CI, schema, CLI,
  policy, authority, docs README, skill, ADR or historical evidence change was
  made.
- The frozen fixture and existing test remain byte-identical; no new fixture
  file, model/network draw, global/real-project mutation, push, tag or release
  occurred.
