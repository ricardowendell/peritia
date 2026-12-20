# Type-aware Oxlint adoption and explicit baseline evidence (SPEC-0212 / ADR-0014)

Model-free evidence for the `V2.31.0` bounded adoption slice (`SPEC-0212`):
exact-pinned dev-only `oxlint@1.98.0` + `oxlint-tsgolint@7.1.2000`,
lint-only `.oxlintrc.json`, reassessed explicit exception baseline, fail-closed
read-only runner `scripts/check-code-lint.mjs` (`npm run lint:code`), mandatory
CI/catalog wiring, and model-free positive/negative controls. No formatter,
auto-fix/`--fix`/`--write`, repo-wide source/formatting rewrite, runtime
dependency, archive change, CLI/production behavior change, tag or paid/model
draw occurred.

Authority and documents:

- [ADR-0014](../decisions/ADR-0014-type-aware-oxlint-dev-only-adoption.md) —
  accepted human authority for the dev-only pins/config/baseline/gate.
- [SPEC-0212](../specs/active/SPEC-0212-type-aware-oxlint-adoption-and-baseline.md)
- [SPEC-0210 analysis](../analysis/architecture/static-analysis-evaluation.md)
  and [evaluation evidence](static-analysis-evaluation.md) — historical
  evaluation record (frozen fixture and historical no-adoption records
  untouched).
- [typescript-migration-rules.md](../analysis/architecture/typescript-migration-rules.md)
  and [check-catalog.md](check-catalog.md) — updated rule status and catalog
  parity.
- [`.oxlintrc.json`](../../.oxlintrc.json),
  [`scripts/check-code-lint.mjs`](../../scripts/check-code-lint.mjs),
  [`scripts/lib/fixtures/oxlint-baseline.json`](../../scripts/lib/fixtures/oxlint-baseline.json),
  [`scripts/lib/code-lint.test.mjs`](../../scripts/lib/code-lint.test.mjs).

## Pinned inputs, host and baseline

| Field | Value |
| --- | --- |
| Worktree branch / base commit | `pdlc/SPEC-0212-type-aware-oxlint-adoption-and-baseline` / `31f9be4edafc450b1a3277455f2235191bd305b8` |
| Date | 2026-12-20 |
| Host / OS | `Ricardos-MacBook-Pro.local`, macOS 27.2.1, Darwin 27.2.0 arm64, Apple M4 Max, 14 logical CPUs, 38654705664 bytes memory |
| Runtime | Node `v24.22.3`, npm `11.19.1` |
| Dev pins | `oxlint@1.98.0` (MIT, Node `^20.19.0 \|\| >=22.12.0`) and `oxlint-tsgolint@7.1.2000` (MIT, engines not declared), exact `devDependencies`, no range/tag |
| Modeled closure | 27 added dev-only lock entries (27 unique package names/versions, 0 nested, all `dev: true`, all MIT; optional platform bindings locked; darwin-arm64 bindings installed on this host); root runtime `commander@15.1.0` unchanged |
| Runtime/archive | `dependencies` exactly `{ "commander": "15.1.0" }`; no Oxlint/tsgolint entry in release archive or runtime-only checkout |
| Config | `.oxlintrc.json`: all seven rule categories `allow`, `plugins: ["typescript"]`, exactly four denied rules, `options.denyWarnings: true`, no formatter/auto-fix |
| Baseline | 85 explicit entries across 16 files, all `typescript/no-unsafe-type-assertion`, fingerprinted by `(file, rule, source_sha256)` multiset with rationale/category/remediation trigger |

Rules enabled (only these):

- `typescript/no-explicit-any`
- `typescript/no-non-null-assertion`
- `typescript/no-unsafe-type-assertion`
- `typescript/ban-ts-comment` with `ts-ignore: true`, `ts-nocheck: true`,
  `ts-expect-error: "allow-with-description"` and
  `minimumDescriptionLength: 10`

## Exact commands and observed results

Dependency provisioning (network only for the exact pin/lock update; all
subsequent runs use the local offline install):

```sh
npm ci --ignore-scripts --no-audit --no-fund --offline
# added 240 packages in 1s (pre-change baseline install)
npm install --save-dev --save-exact --ignore-scripts --no-audit --no-fund oxlint@1.98.0 oxlint-tsgolint@7.1.2000
# added 4 packages in 6s; package-lock.json +500 lines, 27 added dev-only lock entries
npm ci --ignore-scripts --no-audit --no-fund --offline
# added 244 packages in 2s (216 top-level + 28 nested; 298 lock entries incl. root)
node -v   # v24.22.3
npm -v    # 11.19.1
```

Lint gate and positive/negative controls:

```sh
npm run lint:code
# > node scripts/check-code-lint.mjs
# ok code lint — 85 findings across 50 files match 85 explicit baseline entries; 0 new, 0 stale   (exit 0)

node --test scripts/lib/code-lint.test.mjs
# tests 6, pass 6, fail 0; real tree pass + no writes, synthetic all-four-rule firing + clean fixture,
# new finding fails, changed fingerprint new+stale fails, stale-only fails, 8 malformed baselines +
# 2 config errors + missing local tool (fake npx sentinel not invoked) fail closed, usage errors,
# temp fixtures removed on every path.
```

## Historical versus current findings and per-file counts

The historical `SPEC-0210` evaluation baseline was 84 findings across 12 files
on `src/**/*.ts` at `d5a10f6d4f6310da3f941323ca4cf4852c67f267`, all
`no-unsafe-type-assertion`. Re-measured from the final `SPEC-0212` tree with the
adopted config: **85 findings across 16 files**, all
`typescript/no-unsafe-type-assertion` (the other three rules report 0 findings
on the current tree; synthetic controls prove they fire).

| File | Historical (`d5a10f6`) | Current (`SPEC-0212`) | Delta / disposition |
| --- | --- | --- | --- |
| `src/capabilities/evidence/context.ts` | 26 | 0 (split into `context/*.ts`) | moved by later decomposition; see four rows below |
| `src/capabilities/evidence/context/analyze.ts` | 0 (inside `context.ts`) | 3 | same family, now 3 explicit entries |
| `src/capabilities/evidence/context/handover.ts` | 0 (inside `context.ts`) | 1 | same family, now 1 explicit entry |
| `src/capabilities/evidence/context/normalize.ts` | 0 (inside `context.ts`) | 2 | same family, now 2 explicit entries |
| `src/capabilities/evidence/context/render.ts` | 0 (inside `context.ts`) | 20 | same family, now 20 explicit entries |
| `src/capabilities/evidence/context-decomposition.test.ts` | 0 | 1 | existing typed-test narrowing assertion, explicit entry |
| `src/capabilities/evidence/store.ts` | 7 | 7 | unchanged |
| `src/capabilities/evidence/tdd-signature.ts` | 4 | 4 | unchanged |
| `src/capabilities/exploration/experiment-contract.ts` | 1 | 1 | unchanged |
| `src/capabilities/profiles/activation/apply-plan.ts` | 1 | 1 | unchanged |
| `src/capabilities/profiles/activation/contracts/backup.ts` | 4 | 4 | unchanged |
| `src/capabilities/profiles/activation/contracts/journal.ts` | 13 | 13 | unchanged |
| `src/capabilities/profiles/activation/contracts/lock.ts` | 5 | 5 | unchanged |
| `src/capabilities/profiles/activation/contracts/receipt.ts` | 20 | 20 | unchanged |
| `src/capabilities/profiles/discovery.ts` | 1 | 1 | unchanged |
| `src/capabilities/profiles/first-run.ts` | 1 | 1 | unchanged |
| `src/capabilities/profiles/resolver.ts` | 1 | 1 | unchanged |
| **Total** | **84 / 12 files** | **85 / 16 files** | **+1 net; 26 moved into `context/*` + 1 existing test assertion** |

The arithmetic is exact: 26 historical `context.ts` findings split as
3 + 1 + 2 + 20 = 26; the other 11 historical files total 58 unchanged; plus 1
existing typed-test finding = 85 across 16 files. The 85 findings remain
genuine escape-hatch debt under `typescript-migration-rules.md` §3, not false
positives; this slice baselines them explicitly rather than claiming a clean
corpus or rewriting source.

### Baseline disposition summary

Every current finding is one explicit checked-in entry in
`scripts/lib/fixtures/oxlint-baseline.json`:

- fingerprint: `(file, rule, source_sha256)` where `source_sha256` is the
  lowercase SHA-256 of the exact UTF-8 source slice at the Oxlint diagnostic
  span; matching is a multiset so repeated identical assertions still require
  the same current multiplicity; `line`/`column` are review context, not
  identity;
- each entry carries non-empty `category`, `rationale` (pre-existing
  narrowing assertion context, migration-rules §3 debt, not false positive, not
  remediated in this slice) and `remediation_trigger` (re-triage on source
  change/fingerprint drift, removal of the enclosing validation, or a later
  remediation slice migrating the file to type guards/schema validation);
- no wildcard path/rule suppression and no blanket category disable; the
  runner rejects wildcard/unknown entries and unknown/malformed fields.

| Category | Entries |
| --- | --- |
| `unknown-boundary-narrowing` | 31 |
| `validated-field-narrowing` | 31 |
| `union-guard-narrowing` | 18 |
| `array-element-narrowing` | 4 |
| `test-fixture-narrowing` | 1 |
| **Total** | **85** |

## Negative-control outcomes (model-free)

`node --test scripts/lib/code-lint.test.mjs` (exit 0, 6/6 pass) proves:

- the real current tree matches the 85-entry baseline and leaves the repository
  `src/` tree, `.oxlintrc.json` and baseline byte-identical;
- synthetic clean fixture (empty baseline) passes and all four declared rules
  fire on synthetic violations (`any`, non-null, unsafe assertion, `@ts-ignore`
  and undescribed `@ts-expect-error`);
- a synthetic new/unbaselined finding fails while an existing baseline match
  stays green; a changed source slice fingerprint fails with new+stale; a fixed
  finding fails as a stale baseline entry;
- malformed baselines (invalid JSON, wrong version, missing/unknown fields,
  empty rationale, wildcard file, undeclared rule, bad hash), malformed config
  (missing config, extra plugin), missing local tool and wrong pin all exit 2
  with `code lint error:`; the missing-tool case installs a fake `npx` sentinel
  on `PATH` and asserts it is never invoked (no npx/network fallback);
- every fixture is removed on every path (`finally` cleanup asserts absence) and
  no runner invocation changes fixture file hashes or writes new files.

`scripts/lib/property-baseline.test.mjs` (exit 0, 3/3 pass) was updated
minimally under the human scope amendment `1ad538d`: only its exact
package-script/catalog parity assertions changed for the approved `lint:code`
script and `oxlint`/`oxlint-tsgolint` dev pins; its fast-check/pure-rand/Stryker
closure, archive-exclusion and property-baseline assertions are preserved.

## Timing and offline observations

Seven fresh-process samples of `node scripts/check-code-lint.mjs` on this
single host (includes Node/runner/Oxlint startup; not a benchmark or portable
threshold claim; `NO_COLOR=1 LC_ALL=C TZ=UTC`):

| Scenario | Raw samples (ms) | Min | Median | Max | Exits |
| --- | --- | --- | --- | --- | --- |
| `check-code-lint` current tree (50 files, 85 findings) | 216.908, 127.709, 140.626, 130.536, 120.254, 122.501, 120.362 | 120.254 | 127.709 | 216.908 | 0,0,0,0,0,0,0 |

Offline observation: the runner was executed under
`sandbox-exec -p '(version 1)(allow default)(deny network*)'` with isolated
`HOME`/`XDG_CACHE_HOME`/`XDG_CONFIG_HOME`/`TMPDIR`, `npm_config_offline=true`,
blackhole HTTP(S)/ALL proxies and `PATH` containing only the Node 24 bin plus
system bins:

```sh
env HOME="$TMPD/home" XDG_CACHE_HOME="$TMPD/home/.cache" \
  XDG_CONFIG_HOME="$TMPD/home/.config" TMPDIR="$TMPD/tmp" \
  PATH="$NODE_DIR:/usr/bin:/bin" npm_config_offline=true \
  HTTP_PROXY=http://127.0.0.1:9 HTTPS_PROXY=http://127.0.0.1:9 ALL_PROXY=http://127.0.0.1:9 \
  NO_COLOR=1 LC_ALL=C TZ=UTC \
  sandbox-exec -p '(version 1)(allow default)(deny network*)' \
  "$NODE_BIN" scripts/check-code-lint.mjs
# ok code lint — 85 findings across 50 files match 85 explicit baseline entries; 0 new, 0 stale
# exit 0; temp isolated dir removed and verified absent
```

This is a macOS sandbox observation, not a cross-platform sandbox proof.

## Archive exclusion and runtime closure

`node -e` inspection via `buildReleaseArchive`/`writeRuntimeCheckout` showed:

- release archive manifest: 268 entries; archived `node_modules` roots:
  `node_modules/commander` only; zero `node_modules/oxlint`,
  `node_modules/oxlint-tsgolint`, `node_modules/@oxlint*` or
  `node_modules/@oxlint-tsgolint*` entries (pre-existing skill template files
  named `.oxlintrc.json.template`/`oxlint-ai-rules.md` are skill content, not
  the adopted dev tooling);
- runtime-only checkout: 268 files; only `node_modules/commander` under
  `node_modules/`; no Oxlint/tsgolint files;
- allowlist exclusions explicitly exclude `node_modules/` except the exact
  commander closure.

`node --test scripts/lib/release-archive.test.mjs` (16/16 pass, including the
existing "fast-check, pure-rand, Stryker and dev tooling are excluded from
archive, runtime checkout and clean-consumer smoke" test) and
`node --test scripts/lib/consumer-smoke.test.mjs` (5/5 pass) confirm the
archive/consumer-smoke guard remains green.

## Declared gate results

Observed locally from the final worktree (Node `v24.22.3`, npm `11.19.1`,
pinned offline-installed dependencies):

| Command | Observed result |
| --- | --- |
| `npm run lint:code` | exit 0 — `ok code lint — 85 findings across 50 files match 85 explicit baseline entries; 0 new, 0 stale` |
| `node --test scripts/lib/code-lint.test.mjs` | exit 0 — tests 6, pass 6, fail 0 |
| `node --test scripts/lib/check-catalog.test.mjs` | exit 0 — tests 11, pass 11, fail 0 |
| `node --test scripts/lib/typescript-migration-rules.test.mjs` | exit 0 — tests 8, pass 8, fail 0 |
| `node --test scripts/lib/static-analysis-evaluation.test.mjs` | exit 0 — tests 6, pass 6, fail 0 |
| `node --test scripts/lib/release-archive.test.mjs` | exit 0 — tests 16, pass 16, fail 0 |
| `node --test scripts/lib/consumer-smoke.test.mjs` | exit 0 — tests 5, pass 5, fail 0 |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 749`, `pass 749`, `fail 0`, `duration_ms 81717.563458` (includes the minimally updated `property-baseline.test.mjs` 3/3) |
| `node --test scripts/lib/property-baseline.test.mjs` | exit 0 — `tests 3`, `pass 3`, `fail 0` (only package-script/catalog assertions updated for `lint:code` and the approved dev pins; closure/archive/property assertions preserved) |
| `npx tsc --noEmit` | exit 0 — empty stdout (0 bytes) and empty stderr (0 bytes), no errors |
| `npm run --silent boundaries` | exit 0 — `✔ no dependency violations found (173 modules, 561 dependencies cruised)` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 19 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store ...` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots. All clear.` |
| `node scripts/eval.mjs check --root skills` | exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged. No findings.` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0212-type-aware-oxlint-adoption-and-baseline.md --base HEAD~1` | exit 0 — `ok /Users/wendell/code/personal/public/peritia/.lane/trees/SPEC-0212-type-aware-oxlint-adoption-and-baseline/docs/specs/active/SPEC-0212-type-aware-oxlint-adoption-and-baseline.md — contract holds` |

## Honest limits

- Single host/platform: macOS 27.2.1 arm64 / Apple M4 Max / Node `v24.22.3`;
  no Linux/Windows local run and no live GitHub Actions run. The new CI step
  `npm run lint:code` is wired statically and is unobserved on `ubuntu-24.04`;
  the non-darwin-arm64 platform bindings are locked but not installed/exercised
  here.
- Registry metadata/provenance/signatures were observed from registry metadata
  and lockfile records (recorded in `SPEC-0210` and ADR-0014); they were not
  independently verified with a signing/attestation/SBOM/advisory tool, and no
  security/advisory-clean/PKI claim is made.
- The gate is lint-only over the declared four rules with an explicit baseline;
  it is not a formatter, typecheck replacement, semantic/security analyzer,
  coverage or mutation gate. The 85 baselined findings remain pre-existing
  debt, and selecting/removing type guards remains review/remediation work.
- No paid/model draw, no behavioural eval, no auto-fix/`--fix`/`--write`, no
  formatter or source rewrite, no runtime/archive/CLI/policy/schema/skill/tag/
  version/CHANGELOG/history change beyond ADR-0014 and the declared docs.
- Temporary fixtures/sandboxes/install dirs were cleaned on every path;
  `node_modules/` remains ignored by git and the dependency/lock update is the
  only install artifact retained in the worktree.
