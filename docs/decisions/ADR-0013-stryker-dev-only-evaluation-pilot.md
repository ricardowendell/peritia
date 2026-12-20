# ADR-0013: Stryker dev-only evaluation pilot — exact `@stryker-mutator/core@10.2.0`, evaluation-only with no automatic adoption

- **Status:** Accepted
- **Date:** 2026-12-19
- **Authority:** human — user approved the `V2.29.0` #123 slice 3 planning direction (bounded evaluation-only pilot of exact pinned `@stryker-mutator/core@10.2.0` dev-only, with no automatic adoption, mandatory gate or runtime/archive inclusion) as carried in `SPEC-0206`; recorded from the `SPEC-0206` prompt/plan and not a self-granted exception to `ADR-0007`/`ADR-0008`/`ADR-0011`/`ADR-0012`.
- **Source:** [SPEC-0206](../specs/active/SPEC-0206-evals-storage-properties-targeted-mutation-report-and-optional-stryker-evaluation.md), issue `#123`, [ADR-0007](ADR-0007-modular-node-typescript-core.md), [ADR-0008](ADR-0008-narrow-pure-kernel.md), [ADR-0011](ADR-0011-commander-cli-runtime-dependency.md), [ADR-0012](ADR-0012-dev-only-property-and-mutation-testing-tooling.md), [`package.json`](../../package.json), [`package-lock.json`](../../package-lock.json), [`scripts/lib/check-catalog.mjs`](../../scripts/lib/check-catalog.mjs), [`stryker.config.json`](../../stryker.config.json), [`scripts/lib/release-archive.test.mjs`](../../scripts/lib/release-archive.test.mjs), [`docs/evals/targeted-mutation.md`](../evals/targeted-mutation.md)

## Context

`ADR-0012` adopted exact pinned `fast-check@5.0.1` as dev-only property
testing, kept manual seeded-mutant controls with independent oracles, and made
Stryker evaluation-only in `SPEC-0206` with **no automatic adoption**. This
slice extends deterministic properties to the migrated evidence storage
adapters, adds the targeted seeded-mutant/survivor report, and evaluates
whether a bounded targeted Stryker pilot is feasible without changing runtime,
archive, CI, policy, schema or authority behavior.

Existing constraints apply:

- `ADR-0007` keeps one private Node 24 ESM package with no second runtime or
  build step; development tooling stays dev-only.
- `ADR-0011` permits exactly one runtime dependency (`commander@15.1.0`) and
  an allowlisted self-contained release archive closure.
- `ADR-0012` requires exact dev-only pins, verified metadata/integrity and
  honest limits; it forbids automatic adoption, mandatory mutation gates and
  runtime/archive inclusion until a separate human-approved decision.
- The repository's tests use Node 24 native TypeScript execution and
  `node:test`; the pilot must show those are actually supported before a pin
  is justified.

## Decision

### 1. Perform a bounded evaluation-only pilot with exact `@stryker-mutator/core@10.2.0` dev-only

- **Exact pin:** `package.json` adds `"@stryker-mutator/core": "10.2.0"` under
  `devDependencies` only (no caret, tilde, tag or range). Runtime
  `dependencies` remain exactly `{ "commander": "15.1.0" }`. No package script,
  CI workflow, mandatory gate, threshold or adoption is added.
- **Verified registry/lock metadata (2026-12-19):** observed from
  `npm view @stryker-mutator/core@10.2.0 ... --json`, the committed
  `package-lock.json` and the installed copy after
  `npm ci --ignore-scripts --no-audit --no-fund`. This is metadata and
  lock-integrity review, **not** a legal, security, SBOM or advisory scan.

| Field | Observed value |
| --- | --- |
| Package / version | `@stryker-mutator/core@10.2.0` (exact `devDependencies` pin) |
| License | `Apache-2.0` (registry, lockfile and installed package; permissive and distinct from the repo's MIT license — a metadata record, not legal advice) |
| Engines | `node >=22.0.0`; compatible with repo `>=24` and observed Node `v24.22.3` |
| Direct dependencies | 27 exact/range dependencies including `@stryker-mutator/{api,instrumenter,util}@10.2.0`; no runtime dependency |
| Registry tarball | `https://registry.npmjs.org/@stryker-mutator/core/-/core-10.2.0.tgz` |
| Integrity | `sha512-FvvSY6v7E8fDAJVpKy1AToK/gDP7NHV1hihkNoBhpbg9+mXfx/dgMz7jXo9CUQCk2Kc5cm4CKR4MpXCGJPvMXA==` (matches lockfile) |
| shasum / footprint | `0306e70ef58015587aa0b35af1a5c4511a5e03e7`; 631 files, unpacked 1,234,980 bytes (core tarball metadata) |
| Repository / maintainers | `git+https://github.com/stryker-mutator/stryker-js.git` (`packages/core`); maintainers `nicojs`, `simondel`, `strykermutator-npa` |
| Registry provenance/signatures | `dist.attestations` with SLSA provenance v1 predicate and registry signatures observed. Not independently verified with a signing/attestation tool and not a PKI/signature-clean claim |
| Closure shape | Adds 187 lock entries = 161 unique package names and 166 unique `name@version` pairs, including 28 nested lock entries (nested `@babel/generator`, `@babel/parser`, `@babel/traverse`, `@types/jsesc`, `chalk`, `path-key`, `commander`), all `dev: true`, no missing `license`/`integrity`; `npm ci` output added 240 packages total (212 top-level + 28 nested); `node_modules` observed at ~110 MB |
| Closure licenses (observed) | MIT 158, Apache-2.0 14, ISC 9, BSD-3-Clause 3, BlueOak-1.0.0 1, 0BSD 1, CC-BY-4.0 1 (`caniuse-lite`, transitive browser data); no missing license field in lock metadata |
| Nested commander | `commander@14.0.3` (`dev: true`, MIT) nested under Stryker; the top-level runtime `commander@15.1.0` is unchanged and remains the only runtime dependency/archive closure member |
| Advisory limits | No advisory scanner, Dependabot, CodeQL, SBOM or signing tool is adopted or run; no clean bill of health, SBOM, advisory-clean or PKI claim |
| Archive/runtime policy | Stryker and its closure are dev-only and excluded from runtime code, runtime dependencies, the release archive, the runtime-only checkout and clean-consumer smoke; `stryker.config.json` is repository tooling and excluded from the archive |

- **Support verification (`Node 24` native TypeScript and `node:test`):** an
  isolated temp feasibility run and a repository pilot verified that Node
  `v24.22.3` native type stripping executes Stryker-instrumented `.ts` source
  and that `node:test` runs through Stryker's built-in `command` test runner
  (`testRunner: "command"`, `coverageAnalysis: "off"`, `concurrency: 1`).
  Observed limits: Stryker 10.2.0 core has no dedicated `node:test` test-runner
  plugin (only the generic command runner), reports one synthetic test result
  per run with no per-test coverage or test filtering, and instrumentation adds
  a runtime `process.env` guard that makes static-purity assertions fail when a
  mutated `.ts` file is inspected by its own purity test. The bounded pilot
  therefore targets `src/capabilities/evidence/eligibility.ts:178:1-353:1`
  (the `evaluateGate` function) with the unmodified
  `scripts/lib/evidence-contract.test.mjs` test command and does not weaken or
  edit any existing test. This is a connection-via-command-runner pilot, not a
  claim of native per-test node:test integration.
- **Bounded stop condition:** if the pilot exceeded its time budget, failed the
  initial test run, or required weakening an existing test, the pin/config
  would be removed and the blocker recorded instead. Observed: the bounded
  pilot completed in ~19–21 s (159 mutants: 83 killed, 76 survived, 0 timeout,
  0 error; 159 is the mutated block count for one file range, not a
  project-wide total) with `timeoutMS: 5000`, `timeoutFactor: 1.5`,
  `concurrency: 1`, `dryRunTimeoutMinutes` default and `thresholds.break: null`.
  The raw report was inspected as temporary evidence and not committed.

### 2. Evaluation-only, no automatic adoption or mandatory gate

- The pin, lock entry, catalog metadata and `stryker.config.json` exist only
  for the bounded evaluation pilot. No package script invokes Stryker, no CI
  job runs it, no mutation-score threshold/break or policy gate is added, and
  the report does not adopt a mutation score, coverage percentage, security
  claim or quality verdict. `thresholds.break` remains `null`.
- Any adoption, mandatory gate, score ratchet, CI integration or additional
  Stryker plugin/runner requires a separate human-approved ADR with evidence.
- Survivors and exclusions observed in the pilot are reported truthfully in
  [`docs/evals/targeted-mutation.md`](../evals/targeted-mutation.md) (diagnostic
  text/branch survivors, unreachable fallbacks after validation, and
  bounded-range limits). They are not hidden behind a global score.

### 3. Lock/catalog/tests/docs and rollback

- `package-lock.json` records the exact pin and the full dev-only closure with
  integrity/license/engines; `TOOL_PREREQUISITES`/catalog tests/docs record the
  pin, observed metadata, closure summary, license/provenance limits and
  archive exclusion; `scripts/lib/release-archive.test.mjs` asserts Stryker
  files and `stryker.config.json` stay out of the archive, runtime checkout and
  clean-consumer smoke.
- **Hard-constraint stop/rollback:** if a later review finds a license, engines,
  integrity, closure, support, budget or archive/runtime-exclusion failure,
  remove the Stryker dev pin, lock entries and `stryker.config.json` reference
  from the evaluation record (or supersede this ADR), keep the manual
  seeded-mutant controls and record the failed check. No data or schema
  migration is needed because production behavior and runtime closure are
  unchanged.

## Alternatives considered

- **Skip evaluation and stay with manual mutants only:** safest for dependency
  surface, but `SPEC-0206` explicitly requires evaluating the pinned candidate
  and recording either a bounded pilot or a blocker; the isolated pilot passed
  the declared constraints (license/engines/integrity/provenance, Node 24 TS
  and `node:test` via command runner, bounded time), so the evaluation was
  executed rather than assumed.
- **Adopt Stryker automatically or enforce a mutation-score gate:** rejected;
  no human decision adopts it, the command runner has coarse synthetic
  test/coverage behavior, many survivors are non-critical/excluded, and a
  numeric threshold without a measured need would add a mandatory gate.
- **Add a dedicated `node:test` or TAP runner plugin:** not done; no
  `@stryker-mutator` node:test plugin exists in the registry search, and the
  spec permits exactly the `@stryker-mutator/core@10.2.0` evaluation. Adding a
  second mutation package would require separate review.
- **Mutate the whole repository or run in-place:** rejected; only one bounded
  source range/file is mutated in an isolated temp sandbox, no global/real
  project mutation is performed, and no threshold is derived from a global
  score.
- **Leave the dev pin out while claiming the pilot was run:** rejected;
  evidence must be reproducible and the lock/config remain the only changes.

## Consequences

`package.json`/`package-lock.json` gain only the exact dev-only
`@stryker-mutator/core@10.2.0` pin and its 187-entry dev-only closure (no
runtime dependency, script, CI job or mandatory gate);
`TOOL_PREREQUISITES`, catalog tests and docs record the metadata/limits;
`stryker.config.json` documents the bounded one-file/range pilot and
`release-archive.test.mjs` asserts archive/checkout/smoke exclusion. The
existing manual seeded-mutant baseline remains the primary control; the
Stryker pilot is evaluation-only with no adoption, score, coverage or security
claim. Node 24 native TS execution works; `node:test` works only through the
generic command runner with a synthetic single test result and no coverage;
instrumentation conflicts with source-static-purity tests (documented, not
worked around by modifying tests); Linux/Windows and CI runs are unobserved.

## Verification

Observed model-free in `SPEC-0206` (host macOS arm64, Node `v24.22.3`, npm
`11.19.1`; isolated temp feasibility plus repository pilot; no network at test
time, no paid/model draw):

```sh
npm view @stryker-mutator/core@10.2.0 version license engines dependencies dist --json
npm ci --ignore-scripts --no-audit --no-fund
npx stryker run
node --test scripts/lib/property-storage.test.mjs
node --test scripts/lib/targeted-mutation.test.mjs
node --test scripts/lib/evidence-contract.test.mjs
node --test scripts/lib/evidence-store-io.test.mjs
node --test scripts/lib/evidence-adapter.test.mjs
node --test scripts/lib/release-archive.test.mjs
node --test scripts/lib/check-catalog.test.mjs
node --test scripts/lib/*.test.mjs
npx tsc --noEmit
npm run --silent boundaries
node scripts/check-docs-assurance.mjs
node scripts/check-capability-transparency.mjs
node scripts/check-catalog.mjs
node scripts/check-evidence.mjs
node scripts/validate-skills.mjs --root skills
node scripts/eval.mjs check --root skills
node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0206-evals-storage-properties-targeted-mutation-report-and-optional-stryker-evaluation.md --base HEAD~1
```

Observed: `@stryker-mutator/core@10.2.0` is Apache-2.0 / Node `>=22.0.0`
with `sha512-FvvSY6v7E8fDAJVpKy1AToK/gDP7NHV1hihkNoBhpbg9+mXfx/dgMz7jXo9CUQCk2Kc5cm4CKR4MpXCGJPvMXA==`,
187 added dev-only lock entries (161 unique package names, 166 unique
`name@version` pairs, 28 nested entries) with no missing license/integrity,
nested `commander@14.0.3` dev-only and root runtime `commander@15.1.0` unchanged; the
bounded pilot completed in ~19–21 s with 159 mutants (83 killed, 76 survived,
0 timeout, 0 error) on one range; exact commands, counts, seeds, survivor and
exclusion rationale and honest limits are recorded in
[`docs/evals/targeted-mutation.md`](../evals/targeted-mutation.md). No adoption,
mandatory gate, mutation score threshold, runtime/archive inclusion or CI/script
wiring was added.

## Related records

- [`ADR-0007`](ADR-0007-modular-node-typescript-core.md) — one Node 24 ESM
  package, no second runtime, dev-only tooling.
- [`ADR-0008`](ADR-0008-narrow-pure-kernel.md) — narrow pure kernel and pinned
  development boundary tooling.
- [`ADR-0011`](ADR-0011-commander-cli-runtime-dependency.md) — sole runtime
  dependency and self-contained allowlisted archive closure.
- [`ADR-0012`](ADR-0012-dev-only-property-and-mutation-testing-tooling.md) —
  fast-check dev-only pin, manual seeded mutants and Stryker evaluation-only
  direction.
- [`SPEC-0206`](../specs/active/SPEC-0206-evals-storage-properties-targeted-mutation-report-and-optional-stryker-evaluation.md)
  — storage properties, targeted mutation report and this bounded evaluation.
- [`docs/evals/targeted-mutation.md`](../evals/targeted-mutation.md),
  [`docs/evals/property-testing.md`](../evals/property-testing.md),
  [`docs/evals/check-catalog.md`](../evals/check-catalog.md).
- Issue `#123`.
