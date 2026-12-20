# ADR-0014: Type-aware Oxlint dev-only lint adoption with an explicit exception baseline

- **Status:** Accepted
- **Date:** 2026-12-20
- **Authority:** human — the `V2.31.0` direction approves dev-only adoption of the single qualifying `SPEC-0210` static-analysis candidate (`oxlint@1.98.0` + `oxlint-tsgolint@7.1.2000`) through a separate bounded spec (`SPEC-0212`) after reassessment and an explicit exception baseline; recorded from the approved spec/prompt and not a self-granted exception to `ADR-0007`/`ADR-0008`/`ADR-0011`/`ADR-0012`/`ADR-0013`.
- **Source:** [SPEC-0212](../specs/active/SPEC-0212-type-aware-oxlint-adoption-and-baseline.md), [SPEC-0210](../specs/active/SPEC-0210-static-analysis-lint-tooling-evaluation.md), issues `#91` and `#110`, [`docs/analysis/architecture/static-analysis-evaluation.md`](../analysis/architecture/static-analysis-evaluation.md), [`docs/evals/static-analysis-evaluation.md`](../evals/static-analysis-evaluation.md), [`docs/analysis/architecture/typescript-migration-rules.md`](../analysis/architecture/typescript-migration-rules.md), [`package.json`](../../package.json), [`package-lock.json`](../../package-lock.json), [`.oxlintrc.json`](../../.oxlintrc.json), [`scripts/check-code-lint.mjs`](../../scripts/check-code-lint.mjs), [`scripts/lib/fixtures/oxlint-baseline.json`](../../scripts/lib/fixtures/oxlint-baseline.json), [`docs/evals/code-lint-adoption.md`](../evals/code-lint-adoption.md)

## Context

`SPEC-0210` evaluated Biome, Oxlint (fast and type-aware), ESLint with
typescript-eslint and the owned strict `tsc`/review baseline against frozen
criteria and recommended only `oxlint-typeaware`, with no adoption or config/CI
change. The evaluation recorded that the candidate's 84 narrowing-assertion
findings on the evaluation-baseline `src/**/*.ts` corpus needed triage or an
approved explicit baseline before a mandatory gate, and that no security,
coverage, mutation, formatter or semantic claim is inherited from the
evaluation.

Existing constraints apply:

- `ADR-0007` keeps one private Node 24 ESM package with no second runtime or
  build step; development tooling stays dev-only.
- `ADR-0011` permits exactly one runtime dependency (`commander@15.1.0`) and
  an allowlisted self-contained release archive closure.
- `ADR-0012`/`ADR-0013` require exact dev-only pins, verified metadata/
  integrity and honest limits; they forbid unapproved adoption, mandatory gates
  and runtime/archive inclusion.
- `typescript-migration-rules.md` §3 treats explicit `any`, non-null
  assertions, `as` assertions and `@ts-ignore`/`@ts-expect-error` as
  escape-hatch debt; `tsc` enforces compiler flags, not those conventions.

## Decision

### 1. Adopt exact-pinned dev-only lint-only type-aware Oxlint

- **Exact pins:** `package.json` adds only
  `"oxlint": "1.98.0"` and `"oxlint-tsgolint": "7.1.2000"` under
  `devDependencies` (no range, tag or caret). Runtime `dependencies` remain
  exactly `{ "commander": "15.1.0" }`. The locked platform closure adds 27
  dev-only lock entries (27 unique package names/versions, 0 nested, all
  `dev: true`, all MIT; optional platform bindings locked for every declared
  platform, with the darwin-arm64 bindings installed on this host). Root
  runtime `commander@15.1.0` is unchanged.
- **Verified registry/lock metadata (2026-12-20):** observed from registry
  metadata recorded in `SPEC-0210`/`docs/evals/static-analysis-evaluation.md`,
  the committed `package-lock.json` and the installed copies after
  `npm ci --ignore-scripts --no-audit --no-fund`. This is metadata and
  lock-integrity review, **not** a legal, security, SBOM, advisory-clean or
  PKI/signature-clean claim.

| Field | `oxlint@1.98.0` | `oxlint-tsgolint@7.1.2000` |
| --- | --- | --- |
| Role | lint CLI (exact `devDependencies` pin) | optional native type-aware engine (exact `devDependencies` pin) |
| License | MIT | MIT |
| Engines | `^20.19.0 \|\| >=22.12.0` (Node 24 supported) | not declared |
| Registry tarball | `https://registry.npmjs.org/oxlint/-/oxlint-1.98.0.tgz` | `https://registry.npmjs.org/oxlint-tsgolint/-/oxlint-tsgolint-7.1.2000.tgz` |
| Integrity | `sha512-k/3NgYWuZy5u6bTZ0vM5Wp3lFF31iu5fiUZ5VCLE6YtwOigHNg9+KNZpVTVpV5uhwloUAcwrbB5D+xpYmJ+aiQ==` | `sha512-68l34ESlIXFn0JtCinOxbQbGQLBUW26FNXMzyNFjNdpRdHcKGuWF9hbalDC5qaZyc9X1O4Uo3pIQj76GUJIHaA==` |
| Provenance/signatures | registry signatures and SLSA provenance v1 attestation observed; not independently verified with a signing/attestation tool | same observation; not independently verified |
| Closure shape | joint 27-entry dev-only lock closure with `oxlint-tsgolint` (0 nested, 0 missing license/integrity, all MIT; optional native platform bindings) | same joint closure |
| Archive/runtime policy | excluded from runtime code/dependencies, the release archive, the runtime-only checkout and clean-consumer smoke | same exclusion |

- **Lint-only limits:** `.oxlintrc.json` disables every rule category
  (`correctness`, `suspicious`, `pedantic`, `perf`, `style`, `restriction`,
  `nursery` = `allow`), enables only the `typescript` plugin and denies exactly
  four rules: `typescript/no-explicit-any`,
  `typescript/no-non-null-assertion`, `typescript/no-unsafe-type-assertion`
  and `typescript/ban-ts-comment` (rejects `@ts-ignore` and `@ts-nocheck`;
  requires `@ts-expect-error` with a description of at least 10 characters).
  `options.denyWarnings` is `true`. No formatter, auto-fix, `--fix`/`--write`
  or non-declared rule category is configured or invoked. Oxlint type-aware
  analysis reads the repository strict `tsconfig.json`; it is not a second
  TypeScript version, formatter, semantic-security analyzer, coverage or
  mutation tool.

### 2. Reassess and explicitly baseline current findings

- **Historical versus current counts:** `SPEC-0210` froze 84 findings across
  12 files at `d5a10f6d4f6310da3f941323ca4cf4852c67f267`, all
  `no-unsafe-type-assertion`. Re-measured on the `SPEC-0212` tree under the
  adopted config: **85 findings across 16 files**, all
  `typescript/no-unsafe-type-assertion`. The 26 historical `context.ts`
  findings now live in `context/analyze.ts` (3), `context/handover.ts` (1),
  `context/normalize.ts` (2) and `context/render.ts` (20), and the typed
  `context-decomposition.test.ts` adds 1 existing test-fixture narrowing
  assertion. Every other historical per-file count is unchanged (58 total):
  `store.ts` 7, `tdd-signature.ts` 4, `experiment-contract.ts` 1,
  `activation/apply-plan.ts` 1, `activation/contracts/backup.ts` 4,
  `activation/contracts/journal.ts` 13, `activation/contracts/lock.ts` 5,
  `activation/contracts/receipt.ts` 20, `discovery.ts` 1, `first-run.ts` 1,
  `resolver.ts` 1. They remain genuine escape-hatch debt under
  `typescript-migration-rules.md` §3; this slice does not remediate them and
  does not claim a clean corpus.
- **Explicit baseline:** every current finding is a checked-in entry in
  `scripts/lib/fixtures/oxlint-baseline.json` with the allowed fingerprint
  (`file`, exact `rule`, `source_sha256` = SHA-256 of the exact UTF-8 source
  slice at the diagnostic span), review context (`line`, `column`) and
  non-empty `category`, `rationale` and `remediation_trigger`. No wildcard
  path/rule suppression or blanket category disable is allowed or supported;
  the runner rejects wildcard/unknown entries and compares the diagnostic
  multiset, so new, changed-fingerprint or removed findings fail closed. Current
  categories: 31 unknown-boundary narrowing, 31 validated-field narrowing,
  18 union-guard narrowing, 4 array-element narrowing and 1 test-fixture
  narrowing.

### 3. Fail-closed read-only runner and mandatory enforcement

- `scripts/check-code-lint.mjs` (`npm run lint:code`) is model-free and
  read-only: it validates the exact dev pins and local installation, runs only
  the local `node_modules/.bin/oxlint` with `--type-aware --config
  .oxlintrc.json --format json src`, verifies the config is lint-only and
  compares diagnostics to the baseline. It never invokes `npx`, never uses the
  network, never passes `--fix`/`--write` and performs no writes. Missing local
  tool, tool/config errors, malformed baseline, new/unmatched findings and
  stale baseline entries exit nonzero (1 findings/stale, 2 usage/config/
  baseline/tool error).
- `package.json` exposes `lint:code`; the static catalog registers check
  `code-lint` (`fast`/`full`/`ci`, required, read-only), package script
  `lint:code`, the dev-dependency/tooling metadata and the
  `code-lint-baseline` intentional difference; `.github/workflows/skills.yml`
  runs mandatory `npm run lint:code` in the validate job without
  `continue-on-error`. The pre-commit hook and pipeline `selftest` are not
  extended (recorded intentional difference).
- `scripts/lib/code-lint.test.mjs` proves the real current tree passes the
  baseline, all four rules fire on synthetic violations, a clean fixture
  passes, a new/unbaselined finding fails, a changed source fingerprint or
  stale baseline entry fails, malformed baselines/config/tool absence fail
  closed (with a no-npx sentinel), no file is written and all temp fixtures
  are removed on every path. The `SPEC-0210` fixture and historical
  evaluation-evidence/fixture files are untouched; its model-free test now
  accepts exactly this ADR-0014 adoption and still rejects Biome/ESLint,
  runtime and archive adoption.

## Alternatives considered

- **Keep review-only conventions and no automated lint:** rejected by the
  approved `V2.31.0` direction after `SPEC-0210` found `oxlint-typeaware` the
  only candidate satisfying every pre-declared criterion; the explicit
  baseline keeps pre-existing debt visible without a repo-wide rewrite.
- **Adopt Biome or ESLint/typescript-eslint instead or together:** rejected;
  `SPEC-0210` failed Biome on `@ts-expect-error` coverage, nursery/noisy
  assertion rule and formatter-in-`check`, and ESLint/typescript-eslint on
  TypeScript 7 peer compatibility plus heavier footprint. No second lint tool
  is adopted.
- **Fix all 85 findings in this slice:** rejected as out of scope; a broad
  source rewrite would mix behavior risk into the tooling adoption. The
  explicit fingerprinted baseline is the authorized bounded alternative, and
  any remediation is a later slice that removes entries with the source fix.
- **Use `--fix`/formatter or a wildcard ignore:** rejected; the slice is
  lint-only, no formatting churn is authorized, and wildcard/blanket
  suppression is forbidden and rejected by the runner.
- **Wire `lint:code` into the pre-commit hook or `selftest`:** deferred and
  recorded as an intentional difference; adoption is enforced in package, CI
  and catalog (`fast`/`full`/`ci`) only.

## Consequences

`package.json`/`package-lock.json` gain only the two exact dev pins and their
27-entry dev-only MIT closure; runtime dependencies, archive allowlist/runtime
closure, CLI behavior, source formatting, schemas, policy and earlier
decisions are unchanged. The repository gains an enforced type-aware lint-only
gate with an exact explicit baseline (85 findings/16 files on this tree), a
read-only fail-closed runner and model-free positive/negative tests, plus
updated guardrail, catalog and evidence docs. All pre-existing findings remain
visible debt with per-entry rationale and remediation trigger; new or changed
findings fail until triaged and explicitly added. Evidence is single-host
macOS arm64 / Node `v24.22.3` only; Linux/Windows and live CI runs are
unobserved, and registry provenance/signatures are metadata observations, not
independent verification or a security/SBOM/PKI claim.

## Rollback

If review finds a license, engines, integrity, closure, support or
archive/runtime-exclusion failure, remove the two dev pins and their 27 lock
entries, `.oxlintrc.json`, `scripts/check-code-lint.mjs`, the baseline fixture
and its test, revert the catalog/CI/docs wiring and supersede this ADR rather
than silently rewriting it. No data or schema migration is needed because
production behavior and runtime closure are unchanged.

## Related records

- [`ADR-0007`](ADR-0007-modular-node-typescript-core.md) — one Node 24 ESM
  package, no second runtime, dev-only tooling.
- [`ADR-0008`](ADR-0008-narrow-pure-kernel.md) — narrow pure kernel and pinned
  development boundary tooling.
- [`ADR-0011`](ADR-0011-commander-cli-runtime-dependency.md) — sole runtime
  dependency and self-contained allowlisted archive closure.
- [`ADR-0012`](ADR-0012-dev-only-property-and-mutation-testing-tooling.md),
  [`ADR-0013`](ADR-0013-stryker-dev-only-evaluation-pilot.md) — dev-only pin
  discipline and evaluation metadata limits.
- [`SPEC-0210`](../specs/active/SPEC-0210-static-analysis-lint-tooling-evaluation.md),
  [`SPEC-0212`](../specs/active/SPEC-0212-type-aware-oxlint-adoption-and-baseline.md).
- [`docs/evals/code-lint-adoption.md`](../evals/code-lint-adoption.md),
  [`docs/evals/static-analysis-evaluation.md`](../evals/static-analysis-evaluation.md),
  [`docs/evals/check-catalog.md`](../evals/check-catalog.md),
  [`docs/analysis/architecture/typescript-migration-rules.md`](../analysis/architecture/typescript-migration-rules.md).
