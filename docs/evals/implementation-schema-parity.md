# ImplementationContract and ImplementationReceipt schema and strict-TypeScript parity — model-free evidence (`SPEC-0230`)

Status: **model-free, deterministic evidence** for `SPEC-0230` (`V2.33.0` F4
under [`ADR-0017`](../decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md)
and [`ADR-0016`](../decisions/ADR-0016-strict-typescript-target-for-maintained-runtime.md),
issues `#106`/`#121`, `TASK-255`). No model call, network call, paid draw,
runtime dependency/package/lockfile/CI/policy/authority edit, runtime/CLI/
validator behavior change, schema version bump, frozen contract/receipt/17-56
fixture rewrite, frozen review fixture/E3 rewrite, historical prompt backfill,
generated types/build step or `ReviewGateDecision` schema was made. Only the
fifteen declared files changed; the historical
`docs/evals/spec-contract-migration-pilot.md` stays untouched.

## Pinned inputs, host and tool versions

| Item | Observed value |
| --- | --- |
| Worktree branch | `pdlc/SPEC-0230-implementation-contracts-schemas-and-strict-type-parity` |
| Base commit | `5b762c373648505e0691e65343222c4dfb4bde6b` (`5b762c3`) |
| Host / platform | `Darwin 27.2.0 arm64` (single macOS host) |
| Node / npm / Git | Node `v24.22.3`, npm `11.19.1`, Git `2.56.1` |
| Runtime dependency (from `package.json`) | `commander@15.1.0` (only; unchanged) |
| Pinned dev tooling (from `package.json`) | `typescript@7.0.2`, `@types/node@24.19.5`, `dependency-cruiser@18.9.1`, `@swc/core@1.16.31`, `fast-check@5.0.1`, `oxlint@1.98.0`, `oxlint-tsgolint@7.1.2000`, `@stryker-mutator/core@10.2.0` (unchanged) |
| `node_modules` | absent at start; provisioned locally/offline with `npm ci --ignore-scripts --no-audit --no-fund --offline --silent` (exit 0; ignored by `.gitignore`; `package.json`/`package-lock.json` unchanged) |

All commands below ran from the worktree root with `LC_ALL=C TZ=UTC`. Every
command is model-free; no repository or global state was written by a test.

## Published schemas and changed-file hashes

| File | SHA-256 |
| --- | --- |
| `contracts/implementation/implementation-contract.schema.json` | `edb9ca4a4b35800e34b655b752627c42e5f1513dc3c561cd934e6e0f5413f37c` |
| `contracts/implementation/implementation-receipt.schema.json` | `6df95e63b9272cfba554ea884e4943a980cfdfb78d12fb48a743d986e8c3c41f` |
| `contracts/implementation/README.md` | `46f3503fd23ef8bdf8ff1f58f3fbdf63a8db5c54244eee282200aef8b977718a` |
| `src/capabilities/evidence/implementation-contract.ts` | `64158a480c1914f637efe95753ffbe0f6b3e861a5f2b442ebb26567021ef274f` |
| `scripts/lib/implementation-contract.mjs` | `889ed010f8141b6de4f76aee84dc9695f02cb06d38c42c4bf5a2b94f494c35e8` |
| `src/capabilities/evidence/implementation-receipt.ts` | `26988c337a6242abf6f50990ff3e89ac33da8be3ed19030a2e693c4cc4057503` |
| `src/capabilities/evidence/implementation-contracts.test.ts` | `ccb1cf75100d20628fd6868a71251c3dfa3c9813bd84fa2259739270ab940ea5` |
| `scripts/lib/implementation-contract-typed.test.mjs` | `80d3923892303bb5dcdd6c2091acc6ff85a1b0ff8e0d464858aa0daf5726b257` |
| `scripts/lib/fixtures/implementation-schema-parity.json` | `d344ed85821a5457ac270386cba4d2b475bbbea3156fb53b9968987d2df26378` |
| `scripts/lib/implementation-schema-parity.test.mjs` | `14803ea3aeba9ea1394ad287df9cd3758364737014252cd30c1a4a8076bffea8` |
| `scripts/lib/spec-contract-typed.test.mjs` | `b9b594840f39c9af89dae7a150d7d3369f922d07d5a9ad48287cbeb44362214c` |
| `docs/architecture.md` | `893c87dc2792c46fcad17898f60e5249d8b09f25b85df8f7ee6005b624b90be6` |
| `docs/diagrams/README.md` | `8ae971a73ce7cd9dacf7217e8c8532294f51d5cadf753398f58d4ab2abc0f4c3` |

The two schemas are handwritten JSON Schema 2020-12 with exact `$id`s
`https://peritia.dev/contracts/implementation/1.0.0/implementation-contract.schema.json`
and `https://peritia.dev/contracts/implementation/1.0.0/implementation-receipt.schema.json`,
root `$ref` `#/$defs/ImplementationContract` / `#/$defs/ImplementationReceipt`
and `schema_version` `const` `"1.0.0"`. The contract schema closes every
emitted object level, requires exactly its 13 root fields and applies
`MODALITIES`/`REASONS_SECTIONS`/`EXCEPTIONS` enums only where the projection
applies them; `reasons.sections` and obligations' `source.section` remain
arbitrary strings, `spec.id` is `["string","null"]` without `minLength`, path
and free-text/origin fields are raw strings without patterns or `minLength`,
all contract arrays allow empty arrays, and path/constraint items are
discriminated through closed `anyOf` branches with `type` constants. The
receipt schema closes its root (rejecting unknown fields including
`quality_claim`/`semantic_equivalence`), leaves nested receipt objects open
where `parseReceipt` ignores unknown keys, pins exact required root fields and
additive optional/nullable `chronology`, matches raw lowercase digest patterns
and trimmed/case-insensitive `contract.digest`/`subject.tree`/`subject.base`
normalization, requires `subject.base` present (digest or null), requires
`minItems: 1` only on `changed_files`, allows empty arrays elsewhere, treats
receipt path fields as structural strings with runtime-owned `checkRepoPath`
and `created_at` structural string with runtime-owned `Date.parse`, leaves
obligation `reason` unconstrained for runtime `String()`, and keeps `evidence`
as an array of open objects only (embedded receipt structure remains owned by
`contracts/evidence/evidence.schema.json` and `validateReceipt`/`evaluateGate`,
not duplicated). Both root `$comment`s separate structural/semantic/contextual/
policy layers and explicit limits including schema-stricter `String()` coercion.

## Extraction differential oracle (`scripts/lib/implementation-contract.mjs` → typed owner)

The pre-extraction base wrapper `scripts/lib/implementation-contract.mjs` at
`5b762c3` had SHA-256
`2bceb1ece48d11ee06e0c07f73c672fff6f748f9f5d40e0059a5b6c2d2f9d8d7` and
exposed nine runtime exports (`SCHEMA_VERSION`, `PRODUCER`, `EXCEPTIONS`,
`REASONS_SECTIONS`, `MODALITIES`, `projectImplementationContract`,
`validateImplementationPrompt` alias identity, `stampContractSha`,
`renderImplementationContract`). Before editing, the oracle embedded in
`scripts/lib/implementation-contract-typed.test.mjs` was captured from that
base implementation over:

- all 17 frozen contract fixture cases: full projected `contract_json`,
  findings/`ok`, `contract_sha`, canonical contract digest, rendered output and
  digest, stamp output digest/length/contains-digest and stamp idempotence;
- 18 targeted malformed/edge inputs: null/non-string spec id, prompt missing
  frontmatter (native throw), prompt missing sections, missing path,
  missing classification, exception non-array/non-object/unknown/unauthorized/
  normalized, empty snapshot/read list, trailing-slash write, glob read,
  `./` normalization and custom empty heading;
- 5 native throw oracles: missing `specText`, empty `promptText`, two
  unversioned `renderImplementationContract` inputs and `stampContractSha`
  without frontmatter, with exact `Error:`/TypeError messages.

The test asserts the wrapper and strict owner produce identical results and
inputs are not mutated, matches the captured oracle for every case, checks the
wrapper is one thin re-export preserving exact export keys/alias identity and
constants, verifies allowed owner imports (`node:crypto`, `./contract.ts`,
`../spec/contract.ts`, `../../kernel/contracts/markdown.ts`), purity and
forbidden-token absence (`any`, `as` assertion, non-null, `@ts-ignore`/
`@ts-expect-error` in TS owners/typed test), pins frozen fixture/test hashes and
fails a deliberate drift negative control for contract JSON, findings, digest,
render and stamp fields.

Sanctioned frozen-hash update: `scripts/lib/spec-contract-typed.test.mjs` pins
the wrapper SHA-256 in `FROZEN_HASHES`. Only its
`"scripts/lib/implementation-contract.mjs"` entry changed—from the base
`2bceb1ece48d11ee06e0c07f73c672fff6f748f9f5d40e0059a5b6c2d2f9d8d7` to the new
compatibility wrapper `889ed010f8141b6de4f76aee84dc9695f02cb06d38c42c4bf5a2b94f494c35e8`
(the test file hash changed from
`d71ffd118a98f09e5f930fa17d55d0155eadc0f557b6dd118f2e81cf2f7cd80a` to
`b9b594840f39c9af89dae7a150d7d3369f922d07d5a9ad48287cbeb44362214c`); every
other entry, captured oracle, consumer assertion and test remains unchanged.
Historical `docs/evals/spec-contract-migration-pilot.md` remains byte-identical
(SHA-256 `c955a4d06c6e89629577cb181286b0df99ada8b09049fd2e86d7bef6463fa8f4`).

## Frozen fixture, prompt and test hashes

| Artifact | SHA-256 |
| --- | --- |
| `scripts/lib/fixtures/implementation-contracts.json` (17 cases) | `834a534559e2415757944f4f4a8b20d09601cc5a403619f49db10950a41517c9` |
| `scripts/lib/fixtures/implementation-receipts.json` (56 cases) | `4ab525da0e7e2ecbd6f72409a31c2a3d0da5787f723d6e337332abc0f69eba09` |
| `scripts/lib/implementation-contract.test.mjs` | `2a4c6a4e25ef9c3ddae2980b1ea4770f235350260b990776bedb118102e4a457` |
| `scripts/lib/implementation-receipt.test.mjs` | `eb5852b6e34de22860cb521af4a49e2853020a85ba4abc71b9cfd2edc6974c22` |
| `scripts/lib/assurance-domain-typed.test.mjs` | `64018b2d0565a4e18020101fce0e71ece92811872d0a80949e82b53281c41a04` |
| `scripts/lib/review-schema-parity.test.mjs` | `cb8f839e371143e8c566c0499852cebdf5eb2c954f30bc3fdce3b88a34b75043` |
| `scripts/lib/release-archive.test.mjs` | `785c2336842b7c32fa280d2a8e46c7dc95a77a2407063f18b64f17a286119453` |
| `scripts/lib/spec-contract-typed.test.mjs` (sanctioned wrapper-hash edit) | `b9b594840f39c9af89dae7a150d7d3369f922d07d5a9ad48287cbeb44362214c` |
| `package.json` / `package-lock.json` (unchanged dependency map) | `7ee94ebd78b1ec038bf97bfd184fc627801bbd927c7e2edc8d8cca354bca2475` / `de5fa46417df8c7f8367ec44c6393dd5c365f63b7de8084df937da99c0f9888f` |

The parity test also verifies the 13 frozen `contracts/review/fixtures/*.json`
hashes, all 22 `contracts/review/e3/**` hashes, locked review tests, the
historical pilot hash and the 90-file `docs/prompts` corpus aggregate
(`232205a4e596483915f442b3b9e0f2d23f7b8317bfe3b47df14f0232c5ec326f`, active
SPEC-0230 prompt `1ce72dc394e50fd65836d61f5157b2b7f71990b8e25ae29a748b913abcd16164`);
prompt/stage Markdown is not rewritten or backfilled.

## Parity matrix (17 frozen contract projections, 56 frozen receipts, 61 focused cases)

`scripts/lib/fixtures/implementation-schema-parity.json` is excluded from the
release archive (`scripts/lib/fixtures/**`) and records verified counts and
per-case data.

### 17 frozen contract fixture projections

All **17/17** projected contracts are schema-valid (`schema_valid: true`), and
runtime `ok`/finding codes match the frozen expectations: **4** `ok: true`
cases (`valid`, `valid-paraphrase`, `authorized-alternative`,
`docs-only-exception`) and **13** `ok: false` cases with exact runtime codes
recorded per case (including `stale-spec`, `missing-read-dependency`,
`missing-obligation`, `weakened-obligation`, `promoted-suggestion`,
`out-of-scope-write`, `directory-or-glob-scope`, `missing-ac-verification`,
`exception-applied`, `unauthorized-exception`, `contract-digest-mismatch`,
`missing-contract-sha`, `strengthened-obligation`). Findings never make the
projected contract schema-invalid.

### 56 frozen receipt fixture cases (verified classification counts)

| Classification | Cases | Boundary breakdown |
| --- | ---: | --- |
| schema-valid/runtime-valid | 8 | structural (8) |
| schema-valid/runtime-invalid | 44 | semantic (42), path (2) |
| both-invalid | 4 | structural (4) |
| **Total** | **56** | structural 12, semantic 42, path 2 |

- **Both-invalid structural negatives (4):** `malformed-receipt-not-object`
  (non-object receipt), `missing-contract` (missing required root field),
  `missing-subject` (missing required root field) and
  `unauthorized-exception` (invalid exception authority `model`, rejected by
  the schema `const: "human"` and runtime `unauthorized-exception`).
- **Path boundaries (2, schema-valid/runtime-invalid):** `path-escape` and
  `directory-or-glob-scope`, with exact runtime codes recorded in the fixture;
  repository path validation remains runtime-owned.
- **Semantic boundaries (42, schema-valid/runtime-invalid):** exact runtime
  codes recorded per case cover stale spec/prompt/contract/subject binding,
  scope/change-set mismatches, read-dependency snapshot/digest failures,
  missing/no-test/collection/timeout/invalid-run/unknown outcomes,
  self-asserted success, unresolved/unbound/stale/oracle-mismatched evidence,
  eligibility and semantic judgments, exception/waiver authority and scope,
  criterion/obligation dispositions and missing dispositions, untrusted/
  invalid/stale evidenced receipts and gate denied/incomplete/requires-approval,
  chronology unverified/mismatched, and documentation-only scope failures.
- **Runtime-valid (8):** the matching valid baseline/exception/trusted-evidence/
  semantic cases, including nullable/omitted chronology, exercised the
  schema-valid/runtime-valid side.

### Focused deterministic cases (61 = 27 contract + 34 receipt)

| Scope | Recorded classification counts |
| --- | --- |
| Contract schema cases (27) | schema-valid 3, schema-invalid 24 |
| Receipt runtime/schema cases (34) | both-invalid 19, schema-valid/runtime-invalid 9, schema-valid/runtime-valid 4, schema-invalid/runtime-valid 2 (documented coercion limits) |

- **Contract structural negatives (24):** unknown root field, missing required
  field, wrong version/producer name/producer version, digest pattern errors
  (spec/prompt/criterion/contract_sha), invalid modality/exception
  kind/authority/item section, invalid path item missing direction, invalid
  constraint classification, mixed path/constraint discrimination, unknown item
  key, non-positive line, non-string spec id, non-positive obligation source
  line, invalid `semantic_equivalence`, non-array reasons/items and unknown
  obligation source field—all rejected by the reader. Positives cover
  nullable/empty raw strings, arbitrary headings, raw path/origin boundaries
  and empty arrays.
- **Receipt structural negatives (19):** non-object receipt, unknown
  projection-only root field (`quality_claim`), missing root field, wrong
  version/producer, missing nested spec id/subject base, empty changed_files,
  invalid exception kind/authority, invalid status/disposition enums,
  non-boolean chronology, non-object evidence entry, raw uppercase spec digest
  and normalization negatives (bare-hex subject tree/base, `sha256:`-prefixed
  contract digest); all fail both schema and runtime with recorded codes.
- **Semantic boundaries (9):** unparseable `created_at`, whitespace-only id,
  duplicate normalized changed files, contract/subject/read-dependency binding
  mismatches, out-of-scope change, embedded evidence invalid structure (`gate-
  incomplete`/`invalid-evidence`/`missing-test-evidence`/unresolved codes
  recorded) and empty changed-file path boundary (schema-valid/runtime-invalid
  path).
- **Digest normalization edges:** uppercase `SHA256:`/hex `subject.tree`/
  `subject.base`, uppercase `contract.digest`, and whitespace-padded subject/
  contract digests are schema-valid and runtime-valid; bare-hex subject
  digests and `sha256:`-prefixed `contract.digest` fail both. Normalization
  bindings remain runtime-owned.
- **Empty-array positives:** `receipt-empty-arrays-minimal-valid` (empty
  `read_dependencies`/`criteria`/`obligations`/`exceptions`/`evidence`) and
  `receipt-empty-refs-scope-covers-valid` (empty `evidence_refs`, `scope`,
  `covers`, `read_dependencies`, `evidence`) are schema-valid and runtime-valid.
- **Documented `String()` coercion limits (2):** a single-string array
  `contract.digest` and a numeric `changed_files` entry are accepted by runtime
  `String()` coercion but rejected by schema `type: "string"`; these are
  recorded as `schema-invalid/runtime-valid` with boundary `coercion-limit`,
  not claimed as full acceptance-shape parity.

The schema reader is test-only (no JSON Schema dependency), supports only the
keywords used by these two schemas and fails closed on unsupported keywords
(`format`, `oneOf`, `patternProperties`, etc.), external `$ref`s, unresolved
refs and unsupported types. A deliberate mutation (removing `contract_sha`
from a valid contract or `id` from a valid receipt) fails the schema while a
weakened schema that drops the required key accepts it, proving non-vacuity;
the parity reader also rejects targeted unsupported-keyword mutations.

## Exact commands and observed results

```sh
node --test scripts/lib/implementation-schema-parity.test.mjs
# 8 tests, 8 pass, 0 fail
node --test scripts/lib/implementation-contract-typed.test.mjs
# 6 tests, 6 pass, 0 fail
node --test src/capabilities/evidence/implementation-contracts.test.ts
# 2 tests, 2 pass, 0 fail
node --test scripts/lib/implementation-contract.test.mjs
# 7 tests, 7 pass, 0 fail
node --test scripts/lib/implementation-receipt.test.mjs
# 9 tests, 9 pass, 0 fail
node --test scripts/lib/assurance-domain-typed.test.mjs
# 7 tests, 7 pass, 0 fail
node --test scripts/lib/spec-contract-typed.test.mjs
# 11 tests, 11 pass, 0 fail
node --test scripts/lib/cli.test.mjs
# 33 tests, 33 pass, 0 fail
node --test scripts/lib/evidence-vertical-journey.test.mjs
# 4 tests, 4 pass, 0 fail
node --test scripts/lib/release-archive.test.mjs
# 16 tests, 16 pass, 0 fail
node --test scripts/lib/review-schema-parity.test.mjs
# 7 tests, 7 pass, 0 fail
node --test "src/**/*.test.ts"
# 15 tests, 15 pass, 0 fail
node --test scripts/lib/*.test.mjs
# 843 tests, 843 pass, 0 fail
npm run --silent typecheck
# exit 0 (strict tsc --noEmit clean)
npm run --silent lint:code
# ok code lint — 85 findings across 58 files match 85 explicit baseline entries; 0 new, 0 stale
npm run --silent boundaries
# ✔ no dependency violations found (187 modules, 596 dependencies cruised) — exit 0
npm run --silent release:check
# ok consumer smoke — archive agent-skills@1.1.0-preview.1 (1); checks 17; isolated HOME unchanged; workspace cleaned
node scripts/check-docs-assurance.mjs
# ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings
node scripts/check-catalog.mjs
# ok check catalog — 20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings
node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs
node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. / All clear.
npm run --silent selftest
# exit 0: eval check Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged; No findings;
# eval-lab 575 pass; lib 843 pass; bootstrap 90 pass; staleness 7 pass; rust-luminary 4 pass; typed 15 pass; sensor parity 2/2 fixtures
git diff --check
# exit 0
node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0230-implementation-contracts-schemas-and-strict-type-parity.md --base 5b762c3
# ok docs/specs/active/SPEC-0230-implementation-contracts-schemas-and-strict-type-parity.md — contract holds
```

The boundaries graph adds one typed owner module and one import-graph
dependency from the pre-extraction baseline: **187 modules, 596 dependencies,
0 violations** = 178 repository modules (1 kernel, 37 capabilities, 10
adapters, 6 CLI, 1 `bin`, 53 top-level scripts, 39 `scripts/lib`, 24 eval-lab,
7 skill `.mjs`) plus 8 Node built-ins and 1 `commander`. Current module/dependency
counts are synced in `docs/architecture.md` D3/D8 and the
`docs/diagrams/README.md` D3/D8 registry rows; the existing allowlisted
`implementation-receipt` -> `bootstrap-operational` debt edge and the other
three allowlisted debt edges remain, and proposed migrations stay labeled
proposed/not shipped.

## Release archive effect and limits

- **Release archive:** `contracts/implementation/implementation-contract.schema.json`,
  `implementation-receipt.schema.json` and `README.md` ship through the
  `contracts/` runtime allowlist; `src/capabilities/evidence/implementation-contract.ts`
  and the additive receipt types in `implementation-receipt.ts` ship through
  `src/`; the compatibility wrapper remains an allowlisted runtime library
  file. `scripts/lib/fixtures/implementation-schema-parity.json` is excluded by
  `**/fixtures/**`, and the new tests are excluded by `**/*.test.*`. Consumer
  smoke passes with 17 checks and the isolated HOME unchanged.
- **Handwritten-not-generated:** the schemas and exported artifact types are
  handwritten (`#108` schema tooling is not adopted); drift is guarded by
  parity/extraction tests, not a generator or build step. No schema-validator
  dependency, package/lockfile/CI edit or new runtime dependency was added.
- **Test-only reader limit:** the parity reader supports only the used JSON
  Schema keywords and fails closed; no third-party JSON Schema conformance
  suite or full validator was run.
- **Semantic/contextual/policy boundaries:** schema validity never claims
  semantic equivalence, quality, trust, approval or merge authority; runtime
  owns timestamp parseability, whitespace/duplicate normalization, digest and
  subject bindings, scope/snapshot/disposition/relevance/coverage rules,
  authorized exceptions, evidence/gate evaluation, chronology and success
  claims. `String()` coercion edges remain documented schema-stricter limits.
- **Embedded evidence ownership / deferrals:** `evidence` is an array of open
  objects only; embedded receipt structure stays owned by
  `contracts/evidence/evidence.schema.json` and `validateReceipt`/`evaluateGate`.
  No prompt/stage schema is published (Markdown/frontmatter authoritative;
  heterogeneous historical prompts are not backfilled), no projection/result-
  envelope/`CanonicalImplementationReceipt`/`ImplementationReceiptProjection`
  schema is published, and `ReviewGateDecision` is unchanged and remains a
  runtime/strict-TypeScript contract only.
- **No behavioral claim:** this is model-free structural/type and extracted
  compatibility evidence only; no model draw, paid eval, network call, E3
  behavioral rerun, speedup or external-conformance claim was made. Results
  are scoped to base `5b762c3`, Node `v24.22.3` and the single macOS host above.
