# Architecture tooling probe — Node 24 native TypeScript on tdd-signature (SPEC-0153 / #90)

Model-free evidence for the bounded tooling pilot in `V2.12.0`, following
[`SPEC-0152`](../specs/active/SPEC-0152-architecture-core-baseline.md) and
[`ADR-0007`](../decisions/ADR-0007-modular-node-typescript-core.md). One pure
helper (`scripts/lib/tdd-signature.mjs`) moved to
`src/capabilities/evidence/tdd-signature.ts` behind the existing legacy path;
no other `.mjs` file was migrated, no runtime dependency was added, no
network/model/paid draw was used and no release tag was cut.

## Pinned inputs

| Field | Value |
| --- | --- |
| Base | `main` at `30bbba3` (after SPEC-0152 merged); batch worktree for SPEC-0153 + SPEC-0154 |
| Runtime | Node `v24.22.3` (macOS arm64) |
| Typed module | `src/capabilities/evidence/tdd-signature.ts` (pure: only `node:crypto` for deterministic digests) |
| Legacy entry point | `scripts/lib/tdd-signature.mjs` — thin re-export wrapper; existing callers `scripts/lib/implementation-receipt.mjs`, `scripts/check-tdd-signature.mjs` and `scripts/lib/tdd-signature.test.mjs` unchanged |
| Type config | `tsconfig.json` — `strict`, `noEmit`, `module`/`moduleResolution: NodeNext`, `target: ES2024`, `verbatimModuleSyntax`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `erasableSyntaxOnly`, `allowImportingTsExtensions`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `forceConsistentCasingInFileNames`; `include: ["src/**/*.ts"]` |
| Dev tooling | `package.json`: `"type": "module"`, `devDependencies: { "@types/node": "24.19.5", "typescript": "7.0.2" }`, script `"typecheck": "tsc --noEmit"`; identity (`agent-skills`, `1.0.0`, `private: true`) and legacy `lint`/`selftest` scripts unchanged |
| Lockfile | `package-lock.json` lockfileVersion 3; 0 runtime dependencies; 2 direct dev dependencies (lockfile lists 23 package entries including TypeScript 7 optional platform packages; 4 packages installed locally: `typescript`, `@types/node`, `@typescript/typescript-darwin-arm64`, `undici-types`) |
| Biome evaluation | `npx --yes @biomejs/biome@2.6.11 check src/capabilities/evidence/tdd-signature.ts` (not added as a dependency/config) |

## Why `"type": "module"` in `package.json`

Strict NodeNext + `verbatimModuleSyntax` requires the nearest package manifest
to declare the `.ts` file as an ES module (the typed file keeps the spec's
`.ts` path). Without it, `tsc --noEmit` reported TS1295/TS1287 (ESM syntax in a
CommonJS file) and Node printed `MODULE_TYPELESS_PACKAGE_JSON` on every import.
Adding `"type": "module"` made typecheck and native execution clean with no
warning. The model-free suite (including all tracked `.js` fixtures exercised by
tests) stayed green; see Limitations for the boundary of this change.

## Commands and observed results

### Positive and negative typecheck

```sh
./node_modules/.bin/tsc --noEmit
# exit 0; /usr/bin/time -p real 0.72 s
```

A temporary invalid-contract probe (never committed) was placed at
`src/capabilities/evidence/__invalid_contract_probe__.ts`:

```ts
// Temporary negative probe for SPEC-0153: never committed.
import { signature } from "./tdd-signature.ts"

const version: number = signature("").version
void version
```

```sh
./node_modules/.bin/tsc --noEmit
# exit 1:
# src/capabilities/evidence/__invalid_contract_probe__.ts(4,7): error TS2322: Type 'string' is not assignable to type 'number'.
rm src/capabilities/evidence/__invalid_contract_probe__.ts && ./node_modules/.bin/tsc --noEmit
# exit 0
```

The probe was removed before commit; only declared files are in the change.

### Node 24 native execution and existing tests

```sh
node --input-type=module -e "import { SIGNATURE_VERSION, signature } from './src/capabilities/evidence/tdd-signature.ts'; console.log(SIGNATURE_VERSION, signature('').events)"
# 016465e7d7743734 0
node --test scripts/lib/tdd-signature.test.mjs
# 11 tests, 11 pass, 0 fail; duration_ms 122.5, wall 0.46 s
node --test scripts/lib/implementation-receipt.test.mjs
# 7 tests, 7 pass, 0 fail; duration_ms 693.9, wall 1.03 s
node scripts/check-tdd-signature.mjs --help
# prints the unchanged legacy usage; exit 0
```

No build step and no `node_modules` install are needed to execute the `.ts`
module under Node 24; typechecking needs the pinned dev tooling.

### Clean-checkout context

A clean copy of the tree was made excluding `node_modules`, `.git`, `.lane`
and `.pdlc`, then exercised without and with the lockfile install:

```sh
# before npm ci: no node_modules present
node --input-type=module -e "import { SIGNATURE_VERSION, signature } from './src/capabilities/evidence/tdd-signature.ts'; console.log('native-ts', SIGNATURE_VERSION, signature('').events)"
# native-ts 016465e7d7743734 0
node --test scripts/lib/tdd-signature.test.mjs
# 11 tests, 11 pass, 0 fail
/usr/bin/time -p npm ci
# added 4 packages, audited 5 packages in 888ms; real 1.36 s
/usr/bin/time -p npm run typecheck
# > tsc --noEmit; exit 0; real 0.70 s
node --test scripts/lib/implementation-receipt.test.mjs
# 7 tests, 7 pass, 0 fail
```

### Installed-skill/portability context

Copied only `skills/bootstrap-project-harness` and `skills/rust-luminary` to a
temp skills directory outside the repository, then ran the copied bootstrap
helper from an empty temp project:

```sh
node "$TMP/skills/bootstrap-project-harness/scripts/harness-state.mjs" --json .
# exit 0; readable RepositoryObservation JSON (schema 1.0.0, producer
# bootstrap-observer, readable: true, stack: null, markers empty)
node "$TMP/skills/rust-luminary/scripts/scan.mjs" --help
# prints Usage (legacy usage exit 2); no missing-module/import error
rg -n 'from "\.\./\.\./|scripts/lib|src/capabilities' "$TMP/skills" --glob '*.mjs'
# no matches (no repository-relative imports)
```

Repository-side tests for the skill helpers stayed green (90 bootstrap tests).
The pilot adds no dependency on `src/` or dev tooling to any portable skill and
does not change skill packaging; `.ts` files are not copied into skill
directories.

### Old/new wrapper parity

The pre-migration module was saved before replacement and compared with the new
wrapper on the same inputs:

- 17 comparisons across 10 transcript scenarios (batch, TDD, piped red, EXPLICIT
  `EXIT=` marker, green `fail 0`, pre-existing red suite, mixed writes, raw
  JSONL, truncated frame, malformed events) plus `classifyPath` edge inputs:
  byte-identical `JSON.stringify` output and identical `SIGNATURE_VERSION`
  `016465e7d7743734`; old-output SHA-256
  `89df6ca523f988ed66781b8ffd1aaa3915b3a147e9f30759385f10d5dfb83f03`.
- Synthetic run-dir CLI parity (`node scripts/check-tdd-signature.mjs <run>
  --json`) matched the old module's expected JSON exactly.
- Existing `scripts/lib/tdd-signature.test.mjs` assertions (11) and caller
  `scripts/lib/implementation-receipt.test.mjs` (7) pass unchanged.

### Cost versus the SPEC-0152 baseline

The SPEC-0152 baseline recorded: 0 runtime/0 dev dependencies, no lockfile;
`validate-skills` 0.32 s; `eval check` 5.92 s (135 cases); eval-lib tests 575
wall 3.96 s (duration 3670 ms); lib tests 319 wall 36.20 s (duration 36129 ms);
bootstrap tests 90 wall 1.94 s (duration 1560 ms); sensor parity 2/2; evidence
audit 0.17 s; Node startup floor median 42.6-46.5 ms; CLI startup median
44.6-46.0 ms.

After the pilot (same host, single/shared measurement runs):

| Measurement | Observed after pilot | Notes |
| --- | --- | --- |
| Runtime dependencies | 0 | unchanged |
| Dev dependencies / lockfile | 2 direct (`typescript`, `@types/node`), lockfile v3; 4 installed packages (33 MB `node_modules`) | dev-only; `npm ci` 1.36 s wall from lockfile |
| `tsc --noEmit` | 0.72 s (worktree) / 0.70 s (clean copy) | strict typecheck of one file; TS 7.0.2 |
| Focused tests | tdd-signature 11 tests `duration_ms` 122.5 (wall 0.46 s); receipt 7 tests `duration_ms` 693.9 (wall 1.03 s) | existing assertions unchanged |
| Full model-free gates | all exit 0: validate 18/18 clear; eval check 135 cases (133 runnable/2 manual/133 fixtures); eval-lib 575/575; lib 319/319; bootstrap 90/90; sensor parity 2/2; evidence audit 6 docs/0 errors/0 warnings | wall times vary heavily under shared-host load (observed lib suite 36-85 s range; node `duration_ms` 34-85 s), so no speedup/regression claim is made |
| Import startup (10 runs, min/median/max ms) | Node floor 45.3/46.5/61.8; old `.mjs` 48.5/54.5/69.6; new wrapper -> `.ts` 84.6/87.4/114.3; direct `.ts` 78.8/85.3/105.3 | the wrapper adds roughly 33 ms median over the old module in a synthetic import-only probe (Node type stripping); CLI startup floor commands not importing the helper are unaffected |

### Biome evaluation

```sh
npx --yes @biomejs/biome@2.6.11 check src/capabilities/evidence/tdd-signature.ts
# exit 1: default formatter wants semicolons and tabs; repository style has
# no semicolons and 2-space indentation (many formatting diffs)
```

Decision: **do not add Biome** in this pilot. Its default formatter conflicts
with the repository's existing style; adopting it would require a formatting
policy, config and churn beyond one pilot file, while `tsc --noEmit` already
provides the strict type check this slice needs. No Biome dependency/config
was added and no legacy file was reformatted; revisit only if new TypeScript
grows enough to justify a separate formatting decision.

## Migration-protocol observations

- The migration protocol in `ADR-0007` worked on one pure helper: characterize
  behavior first, move logic to the typed capability path, keep the legacy file
  as a thin re-export wrapper, preserve exports/behavior and compare old/new
  output before merge.
- The typed module is pure: only deterministic `node:crypto` hashing; no
  filesystem, process, network, clock or model access. Existing callers needed
  no path changes.
- Node 24 executes `.ts` natively without a build step; strict `tsc --noEmit`
  caught the deliberate invalid contract with TS2322. `package.json`
  `"type": "module"` was required for strict NodeNext/verbatim ESM and also
  removed the Node typeless-package warning.
- Cost is real and recorded: pinned dev tooling/lockfile, a native compiler
  binary package (TypeScript 7 platform package), ~33 ms extra import cost in
  the synthetic probe, and an explicit project-wide `"type": "module"`
  declaration. The pilot is one file; no blanket conversion follows.

## Rollback and stop status

Status: **pilot passes** clean-checkout native TS, strict typecheck positive/
negative, old/new parity, existing caller tests and installed-skill checks, so
the migration is kept and no rollback was triggered. If a later regression
appears, roll back by restoring `scripts/lib/tdd-signature.mjs` to its prior
implementation, deleting `src/capabilities/evidence/tdd-signature.ts`,
`tsconfig.json` and `package-lock.json`, removing `"type"`, `typecheck` and the
`devDependencies` from `package.json`, and keeping this evidence page with the
failure record; `.mjs` remains the authoritative reference. Do not add a build
step, bundler or second runtime to avoid stopping when the criteria in
`ADR-0007` fail.

## Limitations and unknowns

- Timings are single-host/single-run observations (10 samples for import
  startup); shared-host load caused large wall-time variation in full gates.
  No statistical speed/cost claim or cross-platform timing is made.
- The clean checkout was a copied tree without `.git`/`.lane`/`.pdlc`, not a
  fresh network clone; `npm ci` used the pinned lockfile and the npm registry
  cache/network was reachable on this host. Offline install behavior was not
  separately measured.
- Temporary negative-probe file was created and removed; no test fixture or
  hidden build step was committed. Only the declared files changed.
- Root `"type": "module"` changes the module interpretation of future root
  `.js` files (they must be ESM or `.cjs`); the tracked `.js` fixtures used by
  the model-free suite remained green, but this is a package-level change worth
  remembering for future additions.
- The pilot covers only `tdd-signature`; it does not validate TypeScript on the
  eval harness, CLI wrapper, skills or any effectful module, and it adds no
  policy/gate enforcement (`#91` remains future work). No model/network/paid
  draw or release tag was used.
