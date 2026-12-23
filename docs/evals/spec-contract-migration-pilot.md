# Spec contract pure strict-TypeScript migration pilot — model-free evidence (`SPEC-0228`)

Status: model-free evidence for `SPEC-0228` (`V2.33.0`, `TASK-253`, issue
`#106`): the first bounded strict-TypeScript migration slice after `ADR-0016`
and the first application of the `ADR-0017` tiered schema/strict-type policy.
Observed on one macOS arm64 host: `Darwin 27.2.0`,
macOS `27.2.1` (`26B131`), 14 logical CPUs, `38654705664` bytes memory, Node
`v24.22.3`, npm `11.19.1`, Git `2.56.1`, TypeScript `7.0.2`,
`dependency-cruiser@18.9.1`, `@swc/core@1.16.31`, `@types/node@24.19.5`,
`oxlint@1.98.0`, `oxlint-tsgolint@7.1.2000`. Model/API cost: **$0, 0 tokens,
0 paid/model calls** (all commands are deterministic and model-free). No
network call, paid run, repository/global mutation, push, tag or publication is
involved. The worktree's gitignored `node_modules/` was populated from the
already-installed exact-pinned checkout `node_modules` after verifying the
pinned versions (`package-lock.json` unchanged); no `npm install` or network
download ran. Test fixtures used only isolated OS temp directories that were
removed.

Base revision: `006cb95acb4fedeb95597c0d7c67b576aace8da1` (`006cb95`, branch
`pdlc/SPEC-0228-spec-contract-pure-strict-typescript-migration-pilot`).
Related records: [`docs/architecture.md`](../architecture.md),
[`docs/diagrams/README.md`](../diagrams/README.md),
[`ADR-0005`](../decisions/ADR-0005-spec-contracts-are-provenance-bound-projections.md),
[`ADR-0007`](../decisions/ADR-0007-modular-node-typescript-core.md),
[`ADR-0008`](../decisions/ADR-0008-narrow-pure-kernel.md),
[`ADR-0016`](../decisions/ADR-0016-strict-typescript-target-for-maintained-runtime.md),
[`ADR-0017`](../decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md),
[`docs/analysis/architecture/typescript-migration-rules.md`](../analysis/architecture/typescript-migration-rules.md),
[`SPEC-0228`](../specs/active/SPEC-0228-spec-contract-pure-strict-typescript-migration-pilot.md),
and the frozen fixture/consumers `scripts/lib/fixtures/spec-contracts.json`,
`scripts/lib/spec-contract.test.mjs`, `scripts/lib/implementation-contract.mjs`,
`scripts/lib/decision-frontier.mjs` and `scripts/spec-contract.mjs`.

## Frozen pre-extraction baseline (`006cb95`)

Before any edit, the legacy implementation and its frozen surfaces were:

| Path | Lines | SHA-256 | Role |
| --- | ---: | --- | --- |
| `scripts/lib/spec-contract.mjs` | 553 | `9764950c9ed3c30e54b825c96fb6d55be4057b97bdad8a24b77ba51aa56f043d` | Single pre-extraction implementation; 11 runtime exports; imports `node:crypto`, `./evidence-contract.mjs`, `../../src/kernel/contracts/markdown.ts`. |
| `scripts/lib/fixtures/spec-contracts.json` | 145 | `b1eefafc980f5b0497b8651e363e3f4e1827590830f034e0d5a6580cea5fafe2` | Frozen 11-case contract/readiness fixture (`schema_version` `1.0.0`); stays byte-identical. |
| `scripts/lib/spec-contract.test.mjs` | 211 | `84688545e6ca278b98c071b50569a584a56012f7b344e1914dc1cdec371c7091` | Existing unmodified model-free test (14 tests pre-extraction). |
| `scripts/lib/implementation-contract.mjs` | 369 | `2bceb1ece48d11ee06e0c07f73c672fff6f748f9f5d40e0059a5b6c2d2f9d8d7` | Downstream consumer importing `projectSpecContract` from the wrapper. |
| `scripts/lib/decision-frontier.mjs` | 330 | `ea5280409600e82e5d668cbd141488d43d18873c3a6cef92372198d5cc95197b` | Readiness-report consumer (`applyFrontierToReadiness`) verified against wrapper output. |
| `scripts/spec-contract.mjs` | 57 | `2f1c54b5dc419297c6e66aa85ae70ed6c9d25281895cc1a3db4fd229690ea82a` | Unchanged read-only CLI importing the wrapper. |
| `src/kernel/contracts/markdown.ts` | 85 | `517e46d1413ed1c976a11e6d6993933085569438c8e6be0e30c4438b88eb22e1` | Kernel markdown parser reused by the typed owner. |
| `src/capabilities/evidence/contract.ts` | 458 | `ea228740ade4d3716c236c6f2162bfa0000eff5e60da3de4c9d90359e2654409` | Typed `canonical` helper reused by the typed owner. |
| `scripts/lib/evidence-contract.mjs` | 35 | `871f49fb80ffffad745e0dd8c914c7363af0765e246f74c29203c664be83c3dc` | Compatibility facade for the typed `canonical` export. |

The pre-extraction module exposed exactly 11 runtime exports, in this surface:
`SPEC_CONTRACT_SCHEMA_VERSION` (`"1.0.0"`), `READINESS_SCHEMA_VERSION`
(`"1.0.0"`), `CONTRACT_PRODUCER` (frozen `{name:"spec-contract",version:"1.0.0"}`),
`READINESS_PRODUCER` (frozen `{name:"spec-readiness",version:"1.0.0"}`),
`PROFILES` (frozen `["trivial","bug","feature","refactor","spike","data-migration"]`),
`DEFAULT_PROFILE` (`"standard"`),
`MODALITIES` (frozen `["MUST NOT","MUST","SHOULD NOT","SHOULD","MAY"]`),
`projectSpecContract`, `evaluateSpecReadiness`, `renderSpecContract`,
`renderSpecReadiness`.

### Pre-extraction command observations (`006cb95`)

| Command (from worktree root, `LC_ALL=C TZ=UTC`) | Observed result |
| --- | --- |
| `node --test scripts/lib/spec-contract.test.mjs` | exit 0 — `tests 14`, `pass 14`, `fail 0`, `duration_ms 488.288333` |
| `node --test scripts/lib/implementation-contract.test.mjs` | exit 0 — `tests 7`, `pass 7`, `fail 0`, `duration_ms 462.248834` |
| `node --test scripts/lib/decision-frontier.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0`, `duration_ms 728.674958` |
| `node --test scripts/lib/cli.test.mjs` | exit 0 — `tests 33`, `pass 33`, `fail 0`, `duration_ms 69766.800667` |
| `node --test scripts/lib/release-archive.test.mjs` | exit 0 — `tests 16`, `pass 16`, `fail 0`, `duration_ms 16954.803625` |
| `npm run --silent typecheck` | exit 0 — empty stdout/stderr (TypeScript `7.0.2`) |
| `npm run --silent lint:code` | exit 0 — `85 findings across 54 files match 85 explicit baseline entries; 0 new, 0 stale` |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (185 modules, 594 dependencies cruised)` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-catalog.mjs` | exit 0 — `20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots.` / `All clear.` |

The pre-extraction contract/readiness/rendered-Markdown oracle embedded in
`scripts/lib/spec-contract-typed.test.mjs` was captured from this revision with
`.tmp-capture.mjs` (temporary, removed before commit) invoking the unmodified
`scripts/lib/spec-contract.mjs` over all 11 frozen fixture cases, 9 explicit
edge inputs (`missing-frontmatter`, `invalid-array-profile`,
`empty-profile-default`, `crlf-fences`, `self-question-cycle`,
`three-question-cycle`, `missing-core-sections`, `default-profile-absent`,
`default-path-trivial`), 6 unversioned boundary errors (evaluate/render
contract/render readiness with `{}` and `{"schema_version":"0.9.0"}`) and one
minimal versioned contract (`{"schema_version":"1.0.0"}`) readiness/render
oracle. It recorded exact compact `JSON.stringify` contract and readiness
strings, exact rendered Markdown strings, canonical contract/readiness digests
and rendered-text SHA-256 digests. A separate 36-case malformed versioned-input
differential oracle (evaluate/render contract/render readiness; outputs and
native TypeError names/messages/evaluation order) was also captured from the
base module and embedded in the typed test; objects using `Set` are encoded
with a test-local `__set__` descriptor and revived in memory. No new fixture
file was added and `scripts/lib/fixtures/spec-contracts.json` was not edited.

## What changed (exactly the seven declared files)

- `src/capabilities/spec/contract.ts` (new, 777 lines, SHA-256
  `ccf67118fc5d55b8edbb05a12191387cc64d1397b7959ffe31ae369933592929`):
  pure strict Node 24 native erasable TypeScript single source of truth for
  the projection, readiness and rendering logic. Explicit interfaces and
  boundary helpers validate unknown input (`parseFrontmatter` plus explicit
  version/profile checks); no `any`, non-null assertion, `as` escape hatch or
  `@ts-ignore`/`@ts-expect-error`; only three imports (`node:crypto`,
  `canonical` from `../evidence/contract.ts`, `asListForCorpus`/
  `parseFrontmatter` from `../../kernel/contracts/markdown.ts`); no
  filesystem/process/git/network/clock/randomness/model access; preserves
  captured key order, error messages, native TypeError text/evaluation order
  on malformed versioned inputs, finding order/code/level/ref, digest,
  readiness status and rendered line.
- `scripts/lib/spec-contract.mjs` (21 lines, SHA-256
  `0a6e42bbbf18d7cd9f29316a04dc7dcf3573a0979134c7062cb32383d0b93fed`): thin
  compatibility re-export of the typed owner only; all 11 export names and
  runtime identities preserved; no implementation, effects or dependency.
- `scripts/lib/spec-contract-typed.test.mjs` (new, 1482 lines, SHA-256
  `d71ffd118a98f09e5f930fa17d55d0155eadc0f557b6dd118f2e81cf2f7cd80a`): 11
  model-free tests embedding the captured pre-extraction oracle, export
  parity/thinness, frozen hashes, edge/error oracles, captured malformed
  versioned-input differential outputs/errors (36 cases covering evaluate,
  render contract and render readiness boundaries), determinism/non-mutation,
  deliberate drift negative control, purity/no-effect/no-cycle/escape-hatch
  source checks, CLI JSON/text parity without writes and
  implementation-contract/decision-frontier consumer compatibility.
- `docs/evals/spec-contract-migration-pilot.md` (this page).
- `docs/architecture.md`: D3/D8 layout/import graph and accessible text synced
  truthfully for `src/capabilities/spec/contract.ts` and the thin wrapper;
  D8 measured counts updated from `185 modules, 594 dependencies` to
  `186 modules, 595 dependencies` at base `006cb95`; no new diagram or rule.
- `docs/diagrams/README.md`: D3/D8 registry provenance, underlying model/commit
  and regeneration counts updated (`186 modules, 595 dependencies`); no new
  diagram, no architecture rule change.
- `docs/specs/active/SPEC-0228-spec-contract-pure-strict-typescript-migration-pilot.md`:
  Results recorded and `status: implemented` after all gates passed.

No schema/version/field, canonical JSON algorithm, digest, readiness finding,
CLI contract, authority/policy, dependency/package/lockfile, CI, frozen
fixture/test expectation, historical evidence, ADR, `docs/README.md`, skill or
file outside the seven declared files changed. ADR-0007, historical ADRs and
history were not rewritten.

## Module / import / ownership map

| Owner / surface | Module | Imports | Notes |
| --- | --- | --- | --- |
| Pure typed owner | `src/capabilities/spec/contract.ts` | `node:crypto` (`createHash`), `../evidence/contract.ts` (`canonical`), `../../kernel/contracts/markdown.ts` (`asListForCorpus`, `parseFrontmatter`) | 11 runtime exports; effect-free; acyclic; no duplicated canonical helper, parser or dependency. |
| Compatibility wrapper | `scripts/lib/spec-contract.mjs` | `../../src/capabilities/spec/contract.ts` only | Re-export-only compatibility path; no logic. |
| Read-only CLI consumer | `scripts/spec-contract.mjs` | `./lib/spec-contract.mjs` | Unchanged; JSON/text parity observed against wrapper and oracle. |
| Implementation contract consumer | `scripts/lib/implementation-contract.mjs` | `./spec-contract.mjs` (`projectSpecContract`) | Unchanged; frozen fixture `valid` still validates `ok: true` and binds the same spec digest. |
| Decision frontier consumer | `scripts/lib/decision-frontier.mjs` | (does not import spec-contract) consumes `SpecReadinessReport` shape | Unchanged; `applyFrontierToReadiness` accepts wrapper-produced readiness, adds no mutation and keeps `authorization: false`. |
| Frozen oracle fixtures/tests | `scripts/lib/fixtures/spec-contracts.json`, `scripts/lib/spec-contract.test.mjs` | fixture/test frozen hashes pinned in typed test | Unmodified. |
| Dependency graph | `npm run --silent boundaries` | `scripts/lib/spec-contract.mjs` -> `src/capabilities/spec/contract.ts` -> evidence contract/kernel markdown/`node:crypto` | 186 modules, 595 dependencies, 0 violations, 0 cycles; no new debt edge or dependency. |

## Old/new parity matrix

| Surface | Pre-extraction (`006cb95`) | Post-extraction wrapper | Evidence / result |
| --- | --- | --- | --- |
| Export names and identities | 11 named exports | Same 11 names; wrapper value `===` typed owner value for every export | Typed test 1; `Object.keys` sorted exact. |
| Constants/values/frozen status | Schema/readiness `1.0.0`, producer objects, profile/modality arrays, default `standard` | Identical values and frozen owner objects | Typed test 1 and constants oracle. |
| Projection output (key order, criteria, obligations, questions, risks, dependencies, source docs) | Captured full `JSON.stringify` contract per case | Byte-identical `JSON.stringify(contract)` for all 10 projectable fixture cases + 7 edge cases + minimal case | Embedded oracle; typed tests 3 and 4. |
| Readiness findings/status/order/digest | Captured full `JSON.stringify` readiness | Byte-identical; same finding order/code/level/ref/message and `contract_digest` | Embedded oracle; typed tests 3, 4 and 5. |
| Rendered Markdown contract/readiness | Captured full strings | Identical strings; trailing newline and blank/unicode em dash preserved | Embedded oracle; typed tests 3 and 4. |
| Canonical and rendered digests | Captured canonical contract/readiness and rendered-text SHA-256 | Identical digests for every case | Embedded oracle; typed tests 3 and 4; drift control test 7. |
| Thrown errors | `missing YAML frontmatter`, invalid profile (scalar/array), unversioned contract/readiness messages | Exact same messages and functions | Typed tests 3, 4 and 5. |
| Malformed versioned inputs (evaluate) | Captured base outputs/errors: `accepted_risks` string/Set (`(contract.accepted_risks ?? []).map is not a function`), number/null member, `questions` Set/string/number/null/non-array, `criteria` null/empty text, risk missing fields, null profile | Same body and native TypeError message/order in every captured case; Set/string dependents and non-array questions keep original iteration/map semantics | Typed test 6; 13 evaluate malformed oracle cases. |
| Malformed versioned inputs (render contract) | Captured base text/errors: missing arrays (`reading 'length'`), `criteria` string/object-length/null member, obligation null/applicability null, question missing/null/string/Set `depends_on`, risk null/missing fields, accepted-risks string, profile missing name | Same rendered text or native TypeError text/order in every captured case; no added shape guards (`contract.criteria is not iterable`, `question.depends_on.join is not a function`, etc.) | Typed test 6; 14 render-contract malformed oracle cases. |
| Malformed versioned inputs (render readiness) | Captured base text/errors: numeric/null status, missing/object/string findings, null finding, missing spec, missing profile, empty findings | Same rendered text or native TypeError text/order in every captured case (`report.status.toUpperCase is not a function`, `report.findings is not iterable`, etc.) | Typed test 6; 9 render-readiness malformed oracle cases. |
| Question cycles/unknown deps | Self and three-node cycles, fixture cycle, unknown dependency findings | Same cycle messages/order and blocked findings | Fixture + edge oracle; typed tests 3 and 4. |
| CRLF/fences | CRLF frontmatter/body and fenced pseudo-sections ignored | Same criteria count, obligation quote/fence behavior, question and digest | Edge oracle `crlf-fences`; typed test 4. |
| CLI JSON/text | Pre-extraction output captured for fixture case | CLI JSON equals oracle contract/readiness and wrapper; text equals oracle rendered concatenation; read-only temp dir unchanged | Typed test 10. |
| Implementation-contract consumer | Frozen fixture valid case passed | Still `ok: true`, spec digest equals wrapper projection digest | Typed test 11. |
| Decision-frontier consumer | Readiness report shape accepted | `applyFrontierToReadiness` succeeds with digest, no mutation, `authorization: false` | Typed test 11. |
| Unmodified existing test | 14 tests passed | 14 tests pass, unchanged hash | Post command result below. |
| Determinism / non-mutation | Repeated projection deep-equal; input string unchanged | Wrapper/typed repeated output deep-equal and input unchanged | Typed test 7. |
| Purity / no effects / no cycle | Legacy imported evidence facade/kernel/crypto only | Typed imports exactly the three deterministic modules; reachable local graph exactly three files acyclic; source scan rejects effects/escape hatches | Typed test 9; boundaries 0 violations. |
| Drift negative control | Pre-extraction oracle | Mutating each output/digest field throws `oracle drift for ready-feature: ...` | Typed test 8 (non-vacuous failure control). |

## Post-migration model-free commands and observed results

Run from this worktree root with `LC_ALL=C TZ=UTC` after the changes above
(observed final runs):

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/spec-contract.test.mjs` | exit 0 — `tests 14`, `pass 14`, `fail 0`, `duration_ms 415.40325` |
| `node --test scripts/lib/spec-contract-typed.test.mjs` | exit 0 — `tests 11`, `pass 11`, `fail 0`, `duration_ms 275.536208` |
| `node --test scripts/lib/implementation-contract.test.mjs` | exit 0 — `tests 7`, `pass 7`, `fail 0`, `duration_ms 488.51725` |
| `node --test scripts/lib/decision-frontier.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0`, `duration_ms 724.374625` |
| `node --test scripts/lib/release-archive.test.mjs` | exit 0 — `tests 16`, `pass 16`, `fail 0`, `duration_ms 20512.759166` |
| `node --test scripts/lib/cli.test.mjs` | exit 0 — `tests 33`, `pass 33`, `fail 0`, `duration_ms 68961.709875` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 822`, `pass 822`, `fail 0`, `duration_ms 227766.218041` |
| `npm run --silent typecheck` | exit 0 — empty stdout/stderr (TypeScript `7.0.2`) |
| `npm run --silent lint:code` | exit 0 — `85 findings across 55 files match 85 explicit baseline entries; 0 new, 0 stale` (new typed file adds 0 findings) |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (186 modules, 595 dependencies cruised)` |
| `npm run --silent release:check` | exit 0 — `ok consumer smoke — archive agent-skills@1.1.0-preview.1 (1); checks 17; isolated HOME unchanged; workspace cleaned` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-catalog.mjs` | exit 0 — `20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots.` / `All clear.` |
| `npm run --silent selftest` | exit 0 — chained eval `check` (`Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.`), eval-lab tests 575, lib tests 822, bootstrap tests 90, staleness tests 7, rust-luminary tests 4, typed tests 11, sensor parity `2/2 fixtures in parity` |
| `git diff --check` | exit 0 — no output |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0228-spec-contract-pure-strict-typescript-migration-pilot.md --base HEAD~1` | exit 0 after the local commit — contract holds (only the seven declared files changed; status `implemented` Results present) |

The neighbouring policy gates observed before extraction (`typecheck`,
`lint:code`, `boundaries`, docs assurance, catalog, evidence, validate-skills)
also passed at the baseline revision; post-extraction results are the table
above.

## Measured single-host pre/post cost baseline

Environment: the single macOS arm64 host above; exact commands below were run
from the worktree root with `LC_ALL=C TZ=UTC`. These are raw wall-clock samples
from one host, **not** a statistical study, warm-up-controlled experiment,
threshold or speedup claim. The import command measures the dynamic import
inside an already-started Node process (`performance.now()` around `await
import(...)`), not Node startup; the focused-test and typecheck commands
measure an outer `spawnSync` wall duration that includes child process startup
and tool startup. Each row is `n = 5` sequential runs; raw samples are listed in
order, no samples were dropped.

### Pre-extraction (`006cb95`, old module)

Commands:

```sh
# Old-module import (repeated 5 times; prints ms)
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { performance } from "node:perf_hooks"; const t = performance.now(); await import("./scripts/lib/spec-contract.mjs"); console.log((performance.now() - t).toFixed(3))'

# Focused test and typecheck samples via outer spawnSync harness (repeated 5 times each)
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "scripts/lib/spec-contract.test.mjs"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("npm", ["run", "--silent", "typecheck"], { encoding: "utf8" }); samples.push({ ms: Number((performance.now() - t).toFixed(1)), status: r.status }) } console.log(JSON.stringify(samples))'
```

Raw samples:

| Measurement | n | Raw samples (ms) | Status |
| --- | ---: | --- | --- |
| Old-module dynamic import (`scripts/lib/spec-contract.mjs`) | 5 | `40.477, 40.733, 44.627, 40.646, 43.509` | all import OK |
| Focused test wall (`scripts/lib/spec-contract.test.mjs`) | 5 | `510.2, 464.5, 429.1, 446.8, 419.0` (runner-reported `duration_ms`: `465.4785, 432.329208, 395.466709, 408.034667, 388.108708`) | all exit 0 |
| Typecheck wall (`npm run --silent typecheck`) | 5 | `753.1, 657.9, 302.9, 276.4, 306.6` | all exit 0 |

### Post-migration (typed owner + wrapper)

Commands (same import/measurement shapes; direct typed path for the second
import row; typed test added as its own focused-test row):

```sh
# Wrapper import (repeated 5 times; prints ms)
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { performance } from "node:perf_hooks"; const t = performance.now(); await import("./scripts/lib/spec-contract.mjs"); console.log((performance.now() - t).toFixed(3))'

# Direct typed import (repeated 5 times; prints ms)
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { performance } from "node:perf_hooks"; const t = performance.now(); await import("./src/capabilities/spec/contract.ts"); console.log((performance.now() - t).toFixed(3))'

# Focused tests and typecheck via the same outer spawnSync harness as pre (repeated 5 times each)
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "scripts/lib/spec-contract.test.mjs"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("node", ["--test", "scripts/lib/spec-contract-typed.test.mjs"], { encoding: "utf8" }); const ms = Number((performance.now() - t).toFixed(1)); const m = /duration_ms ([0-9.]+)/.exec(r.stdout + r.stderr); samples.push({ ms, status: r.status, reported_ms: m ? Number(m[1]) : null }) } console.log(JSON.stringify(samples))'
LC_ALL=C TZ=UTC node --input-type=module -e \
  'import { spawnSync } from "node:child_process"; import { performance } from "node:perf_hooks"; const samples = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const r = spawnSync("npm", ["run", "--silent", "typecheck"], { encoding: "utf8" }); samples.push({ ms: Number((performance.now() - t).toFixed(1)), status: r.status }) } console.log(JSON.stringify(samples))'
```

Raw samples:

| Measurement | n | Raw samples (ms) | Status |
| --- | ---: | --- | --- |
| Wrapper dynamic import (`scripts/lib/spec-contract.mjs`) | 5 | `79.880, 53.794, 48.257, 56.838, 64.404` | all import OK |
| Direct typed dynamic import (`src/capabilities/spec/contract.ts`) | 5 | `75.490, 58.473, 50.053, 50.148, 54.903` | all import OK |
| Focused test wall (`scripts/lib/spec-contract.test.mjs`) | 5 | `660.7, 566.2, 584.1, 591.8, 624.4` (runner-reported `duration_ms`: `597.498625, 527.4255, 540.242708, 551.386958, 581.916917`) | all exit 0 |
| Typed test wall (`scripts/lib/spec-contract-typed.test.mjs`) | 5 | `476.1, 360.6, 353.1, 353.1, 337.4` (runner-reported `duration_ms`: `408.191416, 320.318333, 315.007875, 308.273792, 304.459917`) | all exit 0 |
| Typecheck wall (`npm run --silent typecheck`) | 5 | `938.1, 407.4, 493.1, 432.2, 383.7` | all exit 0 |

These samples are reported as observations only; no threshold, ratio, speedup,
variance, significance or general performance claim is made. The post-fix
samples were re-measured after the malformed-input parity correction; host
load varied between the pre and post batches (and between batches), reinforcing
that these are non-statistical single-host observations, not a comparison.

## Honest limits and non-goals

- This is a single-host, sequential `n = 5` raw timing snapshot; first samples
  show warm/cold outliers (especially typecheck), process/tool startup is
  included in wall rows, Node startup is not included in the dynamic-import
  rows, and no statistical inference or speedup claim is supported.
- The parity oracle covers the 11 frozen fixture cases, 9 explicit edge inputs,
  6 unversioned error inputs, the minimal versioned contract and 36 captured
  malformed versioned-input differential cases (evaluate/render contract/render
  readiness, including native TypeError message text and evaluation order). It
  is behavioral equality for those captured inputs and the existing consumers,
  not a formal proof over arbitrary malformed JavaScript values (for example
  getters/proxies or other engines).
- The wrapper remains in place; retirement and further `.mjs` migrations are
  out of scope. `src/capabilities/spec/contract.ts` is the only new typed module;
  no tsconfig, package, lockfile, CI, schema, CLI, policy, authority, docs
  README, skill, ADR or historical evidence change was made.
- The frozen fixture and existing test remain byte-identical; no new fixture
  file, model/network draw, global/real-project mutation, push, tag or release
  occurred.
