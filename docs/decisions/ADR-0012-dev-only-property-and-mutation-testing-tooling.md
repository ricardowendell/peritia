# ADR-0012: Dev-only property and mutation testing tooling — exact pinned fast-check, manual seeded mutants and evaluation-only Stryker

- **Status:** Accepted
- **Date:** 2026-12-19
- **Authority:** human — user approved the `V2.29.0` #123 slices 1–2 planning direction (manual seeded-mutant baseline plus one exact pinned dev-only property-testing tool, Stryker evaluation-only) on 2026-12-19; recorded from the `SPEC-0203` prompt/plan as accepted policy direction, not a self-granted exception to `ADR-0007`/`ADR-0008`/`ADR-0011`.
- **Source:** [SPEC-0203](../specs/active/SPEC-0203-evals-property-based-invariants-fast-check-and-seeded-mutation-baseline.md), issue `#123`, [ADR-0007](ADR-0007-modular-node-typescript-core.md), [ADR-0008](ADR-0008-narrow-pure-kernel.md), [ADR-0011](ADR-0011-commander-cli-runtime-dependency.md), [`package.json`](../../package.json), [`package-lock.json`](../../package-lock.json), [`scripts/lib/check-catalog.mjs`](../../scripts/lib/check-catalog.mjs), [`scripts/lib/fixtures/property-baseline-v1.json`](../../scripts/lib/fixtures/property-baseline-v1.json), [`docs/evals/property-testing.md`](../evals/property-testing.md)

## Context

Critical activation, evidence/assurance and release-archive invariants are
currently protected mainly by example-based tests. A subtle regression — a gate
accepting stale, forged, irrelevant or unknown evidence; an omitted required
predicate/check; a canonical key permutation or digest drift; a false recovery
or restoration claim; an unmanaged overwrite; an unverified lock reclaim; a
same-ID store conflict/corruption/missing/truncated acceptance; a
profile-visibility policy override; or an archive tamper — can escape a fixed
example set. Issue `#123` asks for (1) a manually seeded-mutant baseline with
independent oracles that proves defects are detected and minimized, and
(2) an approved dev-only property-testing tool that generates valid/invalid
inputs with reproducible seeds, shrinking and bounded time budgets.

Existing decisions constrain the choice:

- [ADR-0007](ADR-0007-modular-node-typescript-core.md) keeps one private Node 24
  ESM package with no second runtime or build step; any runtime dependency
  requires an ADR and lockfile review, and development tooling stays dev-only.
- [ADR-0008](ADR-0008-narrow-pure-kernel.md) adopted pinned development tooling
  (`dependency-cruiser`) behind declarative boundaries and keeps
  `src/capabilities/**` and the kernel effect-free and strict TypeScript.
- [ADR-0011](ADR-0011-commander-cli-runtime-dependency.md) allows exactly one
  runtime dependency (`commander@15.1.0`) and a self-contained release archive
  whose `node_modules` closure is the allowlisted Commander files only.
- The supply-chain posture (`#111`) requires exact pins, lockfile integrity and
  honest limits: no automatic dependency bot/scanner, no SBOM clean claim and
  no assumed advisory-clean status.

## Decision

### 1. Adopt exact pinned `fast-check@5.0.1` as dev-only tooling

- **Exact pin:** `package.json` adds `"fast-check": "5.0.1"` under
  `devDependencies` only. There is no caret, tilde, tag or range. Runtime
  `dependencies` remain exactly `{ "commander": "15.1.0" }`.
- **Verified registry/lock metadata (2026-12-19):** observed from
  `npm view fast-check@5.0.1 --json`, the committed `package-lock.json` and the
  installed copy after `npm ci --ignore-scripts --no-audit --no-fund`. This is a
  metadata and lock-integrity review, **not** a security scan.

| Field | Observed value |
| --- | --- |
| Package / version | `fast-check@5.0.1` |
| License | `MIT` (registry, lockfile and installed `package.json`) |
| Engines | `node >=22.12.0`; compatible with repo `>=24` and observed Node `v24.22.3` |
| Runtime dependencies | one transitive dependency `pure-rand ^8.0.0` |
| Registry tarball | `https://registry.npmjs.org/fast-check/-/fast-check-5.0.1.tgz` |
| Integrity | `sha512-QhqzI5HwDBlYie0+RelgFvb/M8vadSaq23nAGsVU8KDYrVAog+2xMJ7OOLLhQEsCR4hjQ+UMSNMXaBBnKjZ7fA==` (same in lockfile and registry `dist.integrity`) |
| shasum / size | `cc8e03d2be045c1267e083f894608fbc66c87e57`; 5 files, unpacked 475,503 bytes |
| Repository / maintainer | `git+https://github.com/dubzzz/fast-check.git`; maintainer `ndubien`; publish `2026-12-17T07:49:08.778Z` |
| Registry provenance/signatures | `dist.attestations` with SLSA provenance v1 URL and registry signature observed. Not independently verified with a signing/attestation tool and not a PKI claim |
| Closure package | `pure-rand@8.4.2` (locked from `^8.0.0`, dev-only, MIT, no engines or dependencies, tarball `https://registry.npmjs.org/pure-rand/-/pure-rand-8.4.2.tgz`, integrity `sha512-vvuOGgcuPJAirlHvuQw1TrOiw7ptaIXXmIbNuiNOY6lNGJJH49PQ1Kj4nd783nPdQhQdicgOjVI2yI/9BD6/Ng==`, shasum `c83a7284ba06fe80e22d04077c48cd93dbecd883`, 58 files, unpacked 64,122 bytes) |
| Advisory limits | No advisory scanner, Dependabot, CodeQL, SBOM or signing tool is adopted or run. No clean bill of health, SBOM, advisory-clean or PKI/attestation verification is claimed. |

- **Lock/closure rule:** only `fast-check@5.0.1` and its single transitive
  `pure-rand@8.4.2` enter the dev dependency closure; both lock entries carry
  `"dev": true` and the verified metadata/integrity above. No other dev
  dependency, package script, CI workflow, bundler or runner framework is
  added. `npm ci --ignore-scripts --no-audit --no-fund` must stay consistent
  with `package.json`/`package-lock.json`.
- **Hard-constraint stop:** if a later check finds a license, engines, lock/
  integrity, closure or archive/runtime-exclusion failure, do not guess another
  version or silently relax a constraint: remove the dev pin, keep the manual
  seeded-mutant baseline, and record the failed check.

### 2. Runtime and release-archive exclusion

- `fast-check`, `pure-rand` and all dev tooling stay **out of runtime code,
  runtime dependencies, the self-contained release archive, the runtime-only
  checkout and clean-consumer smoke**. Only the existing allowlisted
  `node_modules/commander` closure ships in the archive.
- The catalog's `TOOL_PREREQUISITES` records the exact dev pin and dev-only
  closure metadata truthfully; catalog parity stays 15 checks, 4 profiles and
  7 intentional differences, with no new catalog check, package script or CI
  job. Archive/closure/consumer-smoke exclusion is asserted by tests without
  changing `scripts/lib/release-archive.mjs`.

### 3. Deterministic, bounded property testing over pure modules

- Property tests run only over pure activation/evidence/assurance functions and
  the deterministic release-archive verifier; they never mutate production
  source or global/real-project state, use isolated fixtures/cleanup, and make
  no model, network or paid draw.
- **Seeds/replay/shrinking:** each property has a fixed deterministic seed and
  bounded sample budget recorded in
  `scripts/lib/fixtures/property-baseline-v1.json`. fast-check shrinking and
  seed/path replay are used; a control test records the minimized
  counterexample, seed and path and proves replay reproducibility.
- **Default/deep budgets:** the default suite is bounded (`defaultNumRuns` and
  `defaultBudgetMs` in the frozen fixture). A deeper sample budget is opt-in
  only through the explicit environment setting `PERITIA_PROPERTY_DEEP=1`
  (no new package script, CI job or implied default run). Unknown env values do
  not enable deep mode.
- **Independent oracles:** every invariant and seeded mutant has an oracle
  implemented separately from the production predicate (reference decision,
  severity rank, sorted-key serializer/hash, observation matcher, ownership
  predicate, first-failure order and tamper expectation); no vacuous or
  tautological assertion and no production-source injection is allowed.

### 4. Manual seeded-mutant baseline and Stryker evaluation-only in SPEC-0206

- SPEC-0203 delivers a **manual** seeded-mutant baseline: frozen cases plus
  deliberately defective mutant models and independent oracles that must detect
  and minimize every declared defect (reversed authorization; omitted required
  evidence/check; stale/forged/irrelevant/unknown evidence acceptance; wrong
  canonical permutation/digest; false recovery/restoration claim; unmanaged
  overwrite; lock ownership; profile-visibility policy override;
  idempotence/conflict/corrupt/missing/truncated store acceptance; archive
  tamper).
- **Stryker is evaluation-only in SPEC-0206, with no automatic adoption:** this
  ADR does **not** adopt Stryker, add it to `package.json`/lockfile, make
  mutation testing a mandatory gate, compute/enforce a mutation score or
  include it in runtime/archive. SPEC-0206 may evaluate it; any adoption, pin,
  configuration or gate requires a separate human-approved decision and
  evidence. Until then no mutation score or coverage claim is made.

### 5. Upgrade, provenance and rollback are human gates

- Upgrading `fast-check` or `pure-rand`, adding any property/mutation tool or
  adopting Stryker is a human-gated exact-pin change: update `package.json` and
  `package-lock.json` together, re-verify license, engines, dependency closure,
  integrity, provenance and archive/runtime exclusion, re-run the property and
  seeded-mutant controls plus all model-free gates, and record the evidence.
  No automatic update, caret range, background bump or scanner claim.
- **Rollback:** remove the `fast-check` dev entry and the `fast-check`/
  `pure-rand` lock entries, remove the property suites/fixture/evidence
  additions, and keep the manual seeded-mutant controls or restore the prior
  example tests. Production behavior, runtime dependencies, archive closure and
  frozen CLI behavior are unchanged, so rollback needs no data or schema
  migration.

## Alternatives considered

- **Examples only / no property tooling:** lowest tooling cost but leaves the
  critical invariants exposed to input variations; rejected for #123 slices
  1–2, though the manual seeded-mutant baseline remains the primary control.
- **Adopt Stryker now or enforce a mutation-score gate:** adds a heavy
  dev toolchain, config and a numeric gate without a measured need in this
  slice; rejected and deferred to SPEC-0206 evaluation only.
- **Wrap fast-check in a runtime/admin module or bundle it:** would add a
  runtime/archive dependency and build step contrary to ADR-0007/0011;
  rejected; it is test-only.
- **Unpinned range or automatic dependency update:** conflicts with the exact
  pin, lockfile integrity and human-review supply-chain posture; rejected.
- **Mutate production source or commit mutated modules:** would risk shipping a
  defect and violates no-production-source-injection; rejected in favour of
  test-local seeded mutant models with separate oracles.
- **New package script / CI job for property tests:** unnecessary for this
  bounded slice; existing `scripts/lib/*.test.mjs` suite and deep env control
  suffice; rejected to preserve catalog/CI parity.

## Consequences

`package.json`/`package-lock.json` gain only the exact dev-only `fast-check`
pin and its `pure-rand` transitive closure; `TOOL_PREREQUISITES`, catalog tests
and evidence record it. New model-free fixture/tests
(`property-baseline-v1.json`, `property-baseline.test.mjs`,
`property-invariants.test.mjs`) add bounded deterministic property evidence and
manual seeded-mutant detection without changing runtime behavior, archive
contents, CLI, schema, authority or history. Registry metadata/provenance
remain observed-only; signature/advisory/SBOM verification and Stryker
adoption are explicitly out of scope.

## Verification

Observed in SPEC-0203 (model-free; metadata lookup only):

```sh
npm view fast-check@5.0.1 version license engines dependencies dist --json
npm view pure-rand@8.4.2 version license dependencies dist --json
npm ci --ignore-scripts --no-audit --no-fund
node --test scripts/lib/property-baseline.test.mjs
node --test scripts/lib/property-invariants.test.mjs
node --test scripts/lib/release-archive.test.mjs
node --test scripts/lib/check-catalog.test.mjs
```

Observed: `fast-check@5.0.1` MIT/Node `>=22.12.0` with `pure-rand` resolved
`8.4.2` dev-only; lock and installed metadata/integrity match; runtime
`dependencies` unchanged; archive/runtime/consumer exclusion assertions pass;
all seeded mutants detected/minimized; bounded property suites green with
recorded seeds, budgets and limits in
[`docs/evals/property-testing.md`](../evals/property-testing.md).

## Related records

- [`ADR-0007`](ADR-0007-modular-node-typescript-core.md) — one Node 24 ESM
  package, no build/second runtime, runtime dependency requires ADR.
- [`ADR-0008`](ADR-0008-narrow-pure-kernel.md) — narrow pure kernel and pinned
  development boundary tooling.
- [`ADR-0011`](ADR-0011-commander-cli-runtime-dependency.md) — sole runtime
  dependency and self-contained allowlisted archive closure.
- [`SPEC-0203`](../specs/active/SPEC-0203-evals-property-based-invariants-fast-check-and-seeded-mutation-baseline.md)
  — frozen baseline, seeded mutants, fast-check pin and evidence.
- [`SPEC-0206`](../specs/active/SPEC-0206-evals-storage-properties-targeted-mutation-report-and-optional-stryker-evaluation.md)
  — future storage/property/mutation report and Stryker evaluation only.
- [`docs/evals/property-testing.md`](../evals/property-testing.md),
  [`docs/evals/check-catalog.md`](../evals/check-catalog.md).
- Issue `#123`.
