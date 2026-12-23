# ReviewPacket/ReviewFindings/ReviewVerdict schema and strict-TypeScript parity — model-free evidence (`SPEC-0229`)

Status: **model-free, deterministic evidence** for `SPEC-0229` (`V2.33.0` F3 under
[`ADR-0017`](../decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md),
issues `#106`/`#121`, `TASK-254`). No model call, network call, paid draw,
dependency/package/lockfile/CI/policy/authority edit, runtime/CLI/gate/collector
behavior change, frozen review fixture/E3 rewrite, generated types/build step or
ReviewGateDecision/Implementation schema was made. Only the ten declared files
changed.

## Pinned inputs, host and tool versions

| Item | Observed value |
| --- | --- |
| Worktree branch | `pdlc/SPEC-0229-review-contracts-schemas-and-strict-type-parity` |
| Base commit (`git rev-parse HEAD` before the implementation commit) | `7f097817e607244a2083c5c55e3bd456c70c3e70` |
| Host / platform | `Darwin 27.2.0 arm64` (single macOS host) |
| Node / npm / Git | Node `v24.22.3`, npm `11.19.1`, Git `2.56.1` |
| Runtime dependency (from `package.json`) | `commander@15.1.0` (only; unchanged) |
| Pinned dev tooling (from `package.json`) | `typescript@7.0.2`, `@types/node@24.19.5`, `dependency-cruiser@18.9.1`, `@swc/core@1.16.31`, `fast-check@5.0.1`, `oxlint@1.98.0`, `oxlint-tsgolint@7.1.2000`, `@stryker-mutator/core@10.2.0` (unchanged) |
| `node_modules` | absent at start; provisioned locally/offline for the declared typecheck/lint/boundary/release/selftest gates with `npm ci --ignore-scripts --no-audit --no-fund --offline --silent` (exit 0; ignored by `.gitignore`; `package.json`/`package-lock.json` unchanged) |

All commands below ran from the worktree root with `LC_ALL=C TZ=UTC`. No command
wrote the repository.

## Exact commands and observed results

### Focused schema/type parity and review suites

```sh
node --test scripts/lib/review-schema-parity.test.mjs
# 7 tests, 7 pass, 0 fail
# (schema metadata/closed objects/enums/boundaries; 13 frozen fixtures x 3 =
# 39 artifacts; frozen fixture/E3/test hashes; 50 parity cases; mutation
# negative control; reader fail-closed; package dependency map/imports)

node --test scripts/lib/review-gate.test.mjs
# 18 tests, 18 pass, 0 fail

node --test scripts/lib/review-collector.test.mjs
# 22 tests, 22 pass, 0 fail

node --test scripts/lib/assurance-domain-typed.test.mjs
# 7 tests, 7 pass, 0 fail

node --test scripts/lib/release-archive.test.mjs
# 16 tests, 16 pass, 0 fail

node --test src/capabilities/evidence/review-contracts.test.ts
# 2 tests, 2 pass, 0 fail

node --test scripts/lib/*.test.mjs
# 829 tests, 829 pass, 0 fail
```

### Type, lint, boundary, release and static repository gates

```sh
npm run --silent typecheck
# exit 0 (strict tsc --noEmit clean)

npm run --silent lint:code
# ok code lint — 85 findings across 56 files match 85 explicit baseline
# entries; 0 new, 0 stale

npm run --silent boundaries
# ✔ no dependency violations found (186 modules, 595 dependencies cruised)

npm run --silent release:check
# ok consumer smoke — archive agent-skills@1.1.0-preview.1 (1); checks 17;
# isolated HOME unchanged; workspace cleaned

node scripts/check-docs-assurance.mjs
# ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks,
# 3 external links advisory (not fetched); 0 errors, 0 warnings

node scripts/check-catalog.mjs
# ok check catalog — 20 checks, 4 profiles, 8 intentional differences;
# 0 errors, 0 warnings

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b;
# store /Users/wendell/.local/share/opencode/evals/runs

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots.
# All clear.

npm run --silent selftest
# exit 0: eval check Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s)
# staged; eval-lab 575 pass; lib 829 pass; bootstrap 90 pass; staleness 7 pass;
# rust-luminary 4 pass; typed 13 pass; sensor parity 2/2.

git diff --check
# exit 0

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0229-review-contracts-schemas-and-strict-type-parity.md --base 7f09781
# ok docs/specs/active/SPEC-0229-review-contracts-schemas-and-strict-type-parity.md
# — contract holds
```

### Release archive path checks (read-only)

```sh
node --input-type=module -e 'import { isAllowedRuntimePath } from "./scripts/lib/release-archive.mjs"; ...'
# true  contracts/review/review-packet.schema.json
# true  contracts/review/review-findings.schema.json
# true  contracts/review/review-verdict.schema.json
# true  contracts/review/README.md
# false scripts/lib/fixtures/review-schema-parity.json
# false scripts/lib/review-schema-parity.test.mjs
# false src/capabilities/evidence/review-contracts.test.ts
```

## Published schemas and file hashes

| File | SHA-256 |
| --- | --- |
| `contracts/review/review-packet.schema.json` | `b616b39008368d3b698aa7561e7be6465f4fbaef3e56e901deb1d959ccaed052` |
| `contracts/review/review-findings.schema.json` | `fdb9c0d7e1ff4738a1c302752b7fd6f4c612fa009a92a1a371fa85975847933f` |
| `contracts/review/review-verdict.schema.json` | `12db42708797e50027bdc16a6215e6fc4d4c647b1f28828db405d24a66dfa816` |
| `contracts/review/README.md` | `d5e021999181db74b20512da70d23d8a33a4dd900d2bb5945d53dbc9c2929215` |
| `scripts/lib/fixtures/review-schema-parity.json` | `376934b78572f92e420b9f938156fa63c89a76a95ca23d84321fa170afe50d2c` |
| `scripts/lib/review-schema-parity.test.mjs` | `cb8f839e371143e8c566c0499852cebdf5eb2c954f30bc3fdce3b88a34b75043` |
| `src/capabilities/evidence/review-contracts.test.ts` | `2eef197de17e5cf5fd1d083420ce6a54a6c5fac8d44d3cc230a06f8562fecb65` |
| `src/capabilities/evidence/review-gate.ts` | `1383ce3547253304d2b6b540e7e8f7c2f4fe3dd022ebc054861f5a3fbaf6b6db` |

Schema facts: three JSON Schema 2020-12 files with `$id` values
`https://peritia.dev/contracts/review/1.0.0/<file>`, `schema_version` `const`
`"1.0.0"`, closed objects (`additionalProperties: false`) at every closed
level, exact required/optional keys matching the runtime key lists, digest
pattern `^sha256:[a-f0-9]{64}$`, and enums equal to runtime constants
`SCHEMA_VERSION`, `SEVERITIES`, `VERDICT_STATES`, `COVERAGE_STATUSES` and
`EVIDENCE_BASES`. `created_at` is structural `type: "string"` and `expires_at`
is `type: ["string", "null"]`; neither carries an ISO pattern/format because
`Date.parse` parseability is runtime-owned. `packet.evidence` is an array of
open objects only; receipt structure stays owned by
`contracts/evidence/evidence.schema.json` and the runtime evidence contract and
is not duplicated (no receipt fields such as `execution_identity`,
`grading_identity` or `evidence_basis` appear in the packet schema).

## Frozen fixture, E3 and existing-test hashes (unchanged)

### 13 frozen review fixtures (`contracts/review/fixtures/*.json`)

| Fixture | SHA-256 |
| --- | --- |
| `authorized-exception.json` | `673d126edcd6485628334c2619f4e591c6448f49ef4cad5b62fd0060098d63c9` |
| `blocking-finding-approve.json` | `5f1e41e712ed90f1eed7b92d92188928c2bcf66b22b76df66f8d0481f4a2ddb4` |
| `changed-required-subject.json` | `2a0da6d56de9d051dfcba74cb5f3061037997553335826cced459d1fa6ef8ada` |
| `forged-untrusted-receipt.json` | `018307ccfbda04592be2a455e90bd6b5582a1e5cb19d85398c7484f01752348c` |
| `healthy-diff.json` | `e133920f9c41242405417231f99bd8772d7cfb15bff6843ca6313c8aabc109e7` |
| `missing-ac-coverage.json` | `b1a57a2bf7c70d996cf5d349111aa08dd689a73ac557e46c35ce4fee5d2a3516` |
| `optional-check-failing.json` | `30722f68aba7623cc10ce8b96f67c458e9d2b20342d63d24fe926dee02bd2e72` |
| `red-required-model-approve.json` | `6d6e99f2cbeae3c3d79dbc5454dd69913f2fb3b212d2724ca29ddf4d25ef1d5e` |
| `scope-violation.json` | `4c3c720bed8f4c3a818b699aed61489f45e851808e202c1f5fa55defc33e2e67` |
| `semantic-reject-green.json` | `2f838ba3b6b461b51393fb97c384bf6be6132dc4aabb32752690d93ed2320b0f` |
| `stale-output.json` | `86073edd57d0dbf39ece101cad9005cce57794068a6ebd8a77543ee18a4338ce` |
| `unauthorized-exception.json` | `f382f63b8cf3a82e2fcfb24d20e49590e28a0663f8021ad8ef5d462c5041c1b1` |
| `valid-reused-receipt.json` | `98a32f5e89c3ea5b33a9f145f70cde2f4e637b5a7bf06edda52fc2bfd4dc0cf3` |

### E3 corpus (22 files, `contracts/review/e3/**`)

Aggregate tree digest is `sha256` over sorted lines
`<repo-relative-path> <file-sha256>\n`:
`8b097dd1daace8ea16c25dafb7c4bf81ecb4157483042e90def63fce81a23fcf`.
Every individual hash matches the map in
`scripts/lib/review-schema-parity.test.mjs` (including
`contracts/review/e3/cases.json` =
`e00882d4f4d257c2ec14af77b386c6a448344c23db9c3545b6afcd68436d7141` and the two
arm trees under `arms/A` and `arms/B`); the test also rejects added/removed E3
files.

### Existing review-related tests

| Test | SHA-256 |
| --- | --- |
| `scripts/lib/review-gate.test.mjs` | `b2f3b1efc45a39a727e6b961008c444975205c704335ec8cc595b7291f000013` |
| `scripts/lib/review-collector.test.mjs` | `d8d0b44f064bda191fd85994c20284fec4ac8b037b1bb26e969a6fd4f6bf688b` |
| `scripts/lib/assurance-domain-typed.test.mjs` | `64018b2d0565a4e18020101fce0e71ece92811872d0a80949e82b53281c41a04` |
| `scripts/lib/release-archive.test.mjs` | `785c2336842b7c32fa280d2a8e46c7dc95a77a2407063f18b64f17a286119453` |

## Differential parity matrix

`scripts/lib/fixtures/review-schema-parity.json` (`schema`:
`review-schema-parity`, `schema_version`/`version` 1/`1.0.0`, 50 deterministic
cases) is placed under `scripts/lib/fixtures/` (not `contracts/review/`) and is
excluded from the release archive by the `**/fixtures/**` rule. The parity test
runs a test-only JSON Schema reader (no JSON Schema dependency) that fails
closed on unsupported keywords/external refs, plus the existing runtime
validators.

| Artifact | Boundary | Cases | Schema-valid | Runtime-valid |
| --- | --- | ---: | ---: | ---: |
| `ReviewPacket` | structural | 17 | 2 | 2 |
| `ReviewPacket` | semantic | 4 | 4 | 0 |
| `ReviewFindings` | structural | 14 | 4 | 4 |
| `ReviewFindings` | semantic | 4 | 4 | 0 |
| `ReviewVerdict` | structural | 9 | 3 | 3 |
| `ReviewVerdict` | semantic | 2 | 2 | 0 |
| **Total** |  | **50** | **19** | **9** |

- **13 frozen fixtures x 3 artifacts = 39 artifacts:** all 39 are schema-valid
  and runtime-valid (`validatePacket`; `validateFindings` with packet;
  `validateVerdict` with packet+findings).
- **Structural parity cases (40):** schema validity equals runtime validity
  for valid shape, unknown/missing fields, wrong schema versions, types, enums,
  digest patterns, `minItems`, non-object evidence, and
  `criterion_refs`-or-`rule_ref` combinations.
- **Semantic boundary cases (10):** schema-valid and runtime-invalid with exact
  codes, covering every documented runtime-owned boundary:

| Case id | Runtime code(s) | Boundary owned by |
| --- | --- | --- |
| `packet-positional-ac-id` | `malformed_criterion` | runtime positional `AC-1..AC-n` order |
| `packet-duplicate-check-id` | `duplicate_check` | runtime unique check ids |
| `packet-unparseable-created-at` | `malformed_packet` | runtime `Date.parse` parseability |
| `packet-unparseable-expires-at` | `malformed_exception` | runtime `Date.parse` parseability |
| `findings-duplicate-finding-id` | `duplicate_finding` | runtime unique finding ids |
| `findings-duplicate-coverage-id` | `duplicate_criterion` | runtime unique coverage ids |
| `findings-digest-mismatch` | `findings_digest_mismatch` | runtime canonical findings digest match |
| `findings-packet-binding-mismatch` | `findings_packet_mismatch` | runtime packet binding |
| `verdict-packet-binding-mismatch` | `verdict_packet_mismatch` | runtime packet binding |
| `verdict-findings-binding-mismatch` | `verdict_findings_mismatch` | runtime findings binding |

- **Allowed-empty vs `minItems` coverage:** valid cases allow empty
  `diff.files`, `checks`, `evidence`, `exceptions`, `findings.findings`,
  `criteria_coverage`, `finding_ids`, `criteria_coverage.evidence_refs` and
  `criterion_refs` (when `rule_ref` is present); negative cases prove
  `spec.scope`, `exception.scope`, `finding.evidence_refs`, `spec.criteria` and
  present `checks[].accepted_bases` require `minItems: 1`.
- **Non-vacuous mutation negative:** deleting required `id`/`schema_version`/
  `semantic` from valid packet/findings/verdict payloads fails both schema and
  runtime; weakening the packet schema's `required` list accepts the mutation,
  proving the reader and required constraint are doing real work.

## Structural versus semantic/contextual/policy boundary

- **Structural (JSON Schema + runtime shape):** closed object shapes, required
  keys, types, `const`/enums, digest patterns, non-empty strings, array
  `minItems` rules and the structural `criterion_refs`-or-`rule_ref` `anyOf`.
  The schema reader proves parity against runtime on the 13 frozen fixtures and
  all 50 parity cases.
- **Semantic (runtime-owned, deliberately schema-valid boundaries):**
  positional AC ids, unique check/finding/coverage ids, canonical
  `findings_digest` matching, packet/findings/verdict digest bindings, and
  `Date.parse` timestamp parseability. JSON Schema 2020-12 cannot express
  per-field uniqueness across array items or cross-artifact digest bindings;
  timestamps intentionally avoid an ISO pattern/format so no
  schema-invalid/runtime-valid divergence is introduced.
- **Contextual:** caller-supplied trusted producers, authorized exceptions,
  required-check authority, observations and protected receipt handover are
  never established by schema validity or packet claims.
- **Policy:** scope membership, AC coverage completeness, violated-requires-
  blocking-finding, exception matching/expiry, required-predicate outcomes,
  finding/coverage cross-checks, evidence-basis acceptance and decision
  precedence live in `evaluateReviewGate` / `evaluateEnforcedReviewBoundary`;
  schema validity never grants trust, approval or merge authority.

## Limits and deferrals

- **Handwritten, not generated:** the three schemas and the export types in
  `src/capabilities/evidence/review-gate.ts` are handwritten (`ADR-0017` keeps
  schema tooling no-adopt, `#108`). Drift is guarded by the parity/typed tests,
  not by a generator or build step; there is no JSON Schema runtime dependency
  and no package/lockfile change.
- **Test-only reader:** the parity test's minimal JSON Schema reader supports
  only the keywords these schemas use and fails closed on anything else; it is
  not a full JSON Schema engine and no third-party conformance suite was run.
- **Evidence receipt body:** `packet.evidence` items are structurally objects
  only; receipt fields are validated by
  `contracts/evidence/evidence.schema.json` and the runtime evidence contract,
  not duplicated here.
- **`ReviewGateDecision` deferral:** `ReviewGateDecision` remains a documented
  strict TypeScript/runtime contract only; no JSON Schema is published for it
  in this slice. No `ImplementationContract`/`ImplementationReceipt` schema or
  semantic-closure/StyleSeed work is included.
- **Release archive effect:** the three JSON schemas and `contracts/review/README.md`
  ship through the `contracts` allowlist; `src/capabilities/evidence/review-gate.ts`
  ships through `src`. `scripts/lib/fixtures/review-schema-parity.json` is
  excluded by `**/fixtures/**`, and the two new tests are excluded by
  `**/*.test.*`; the release-archive test suite and consumer smoke pass.
- **No behavioral claim:** this is model-free structural/type parity evidence
  only; no model draw, paid eval, network call, E3 behavioral rerun or
  real-consumer conformance claim was made. Results are scoped to the pinned
  base, Node `v24.22.3` and the single macOS host above.
