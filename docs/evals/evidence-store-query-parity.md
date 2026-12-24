# Frozen golden parity vectors for evidence store/query/context — model-free evidence (`SPEC-0239`)

Status: model-free evidence for `SPEC-0239` (`V2.33.0`, `TASK-264`, issue
`#106`), the `F17 Evidence store/query` part of the Tier 2 frozen golden parity
closure. Observed on one macOS arm64 host: Darwin `27.2.0`, arm64, 14 logical
CPUs, `38654705664` bytes memory, Node `v24.22.3`, npm `11.19.1`, Git `2.56.1`,
TypeScript `7.0.2`, `oxlint@1.98.0`, `dependency-cruiser@18.9.1`, package
`agent-skills@1.1.0-preview.1`. Model/API cost: **$0, 0 tokens, 0 paid/model
calls**; no network call, paid run, push, tag, publication or repository/global
mutation is involved. The worktree's gitignored `node_modules/` was copied
offline from the already installed exact-pinned checkout (`package-lock.json`
unchanged); no `npm install` or network download ran. Temp state used only
isolated OS temp directories that were removed in `finally` blocks.

- **Pinned baseline:** `843e64d58742346fab981aa47182860b04979910` (`843e64d`),
  base of branch
  `pdlc/SPEC-0239-frozen-golden-parity-vectors-profile-store-query-assurance-projections`.
  Every expected output was captured from the existing strict-TS store/context
  owners and existing readable facades at this revision before the fixture was
  frozen.
- **Declared change set (exactly ten files):** the spec, three frozen fixtures
  under `scripts/lib/fixtures/`, three model-free parity tests under
  `scripts/lib/`, and three evidence pages under `docs/evals/`.

## 1. Fixture

- Path: `scripts/lib/fixtures/evidence-store-query-parity.json`
- Schema tag: `peritia/evidence-store-query-parity/1`; schema version `1.0.0`
- Case count: **16** (`store_vectors` 9, `publish_vector` 1, `query_vectors` 6)
- Size: **79675 bytes**
- SHA-256: **`b8f3cb3dd402d87ac8b3f4e65431350d7b3837d9df4caaf7c81421884df581d3`**
- Synthetic `packet`/`current` facts and store-relative paths only; fixture
  text has no secret patterns or absolute-path prefixes (`/Users`, `/home`,
  `/tmp`, `/private`, `/etc`, URLs). Expected outputs are root-independent and
  temp-project paths never appear in query stdout/result.

### Case matrix

| Owner/vector family | Vector(s) | Pinned expected outputs |
| --- | --- | --- |
| `src/capabilities/evidence/store.ts` `classifyStoredRecord` | `classify-stored-record-consistent`, `classify-stored-record-digest-mismatch` (2) | Exact classification object (consistent success or `digest-mismatch` failure marker/detail) |
| `store.ts` `classifyDigestEquality` | `classify-digest-equality-partial` (1) | `exactEqual: true`, `canonicalEqual: false`, `identical: false` |
| `store.ts` `decidePublication` | `decide-publication-create`, `decide-publication-idempotent`, `decide-publication-conflict`, `decide-publication-unmanaged-refusal` (4) | Exact create/idempotent decisions with both digests; exact `content-conflict`/`unmanaged-target` refusal objects/markers |
| `store.ts` `planGitignoreUpdate` | `plan-gitignore-update-existing` (1) | Exact updated `.gitignore` text, applied/skipped rules, preserved comment/rule count, rule order |
| `store.ts` `buildCleanupPlan` | `build-cleanup-plan-protection` (1) | Exact sorted entries/actions/candidates/retained list: temporary is deletable candidate; published, referenced and unmanaged entries retained/protected |
| `scripts/lib/evidence-store-io.mjs` over store-io adapter | `publish-load-roundtrip` (1) | Exact first `publishReviewPacket` result (run id, manifest/artifact/receipt paths, exact/canonical digests, written list), idempotent second publish (`wrote: false`), and exact `loadStoredReviewPacket` result whose packet equals input; exercised only in an isolated temp project removed in `finally` |
| `scripts/lib/evidence-context.mjs` `queryEvidence` | `status-deterministic`, `list-deterministic`, `show-deterministic`, `explain-deterministic`, `pending-deterministic`, `context-deterministic` (6) | Exact result object per verb incl. `query_only: true`, assessment-only authorization, findings/diagnostics/order/counts/store/filters/current/required unknowns/views/budget, plus exact stdout SHA-256 and exit code; show/explain use `--run run-1`; context uses `maxBytes: 16777216` |

### Parity, read-only and negative observations

- The test pins schema tag/version, section counts, case count, byte length and
  SHA-256 constants; every owner call deep-compares its input before/after and
  deep-compares output with the frozen expected value.
- Publication/load and all six query vectors run in an isolated OS temp project
  seeded from the fixture packet/current; the test snapshots the project tree
  before the query loop, asserts each query is byte-identical on repeat, and
  asserts the snapshot is unchanged after all six verbs (read-only/query-only).
  Every query result has `query_only: true`, `contract_version: "1.0.0"`, an
  assessment-only authorization string, no temp/project path leakage, and the
  exact pinned stdout SHA-256.
- A temp-only negative control writes five mutated copies (store expected
  output, publish/load digest, query expected `query_only`, case count, schema
  version) to an OS temp directory; each file hash drifts from the frozen
  SHA-256 and `verifyFixture` throws independent of the file-hash check, while
  the repository fixture text/SHA-256 remain untouched.
- Fixture scan rejects secret/absolute-path content; source self-scan checks
  the new `.mjs` test source/code for forbidden tokens (`any`, `as` assertions,
  non-null `!`, `@ts-ignore`/`@ts-expect-error`/`@ts-nocheck`) and undeclared
  effect/network imports; the scan passes. Temp directories are removed in
  `finally` in every path.

## 2. Exact model-free commands and results

Run from the worktree root with the host/tool versions above.

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/evidence-store-query-parity.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0` |
| `node --test scripts/lib/evidence-store.test.mjs` | exit 0 — `tests 24`, `pass 24`, `fail 0` |
| `node --test scripts/lib/evidence-store-io.test.mjs` | exit 0 — `tests 19`, `pass 19`, `fail 0` |
| `node --test scripts/lib/evidence-context.test.mjs` | exit 0 — `tests 20`, `pass 20`, `fail 0` |
| `node --test scripts/lib/evidence-assurance.test.mjs` | exit 0 — `tests 12`, `pass 12`, `fail 0` |
| `node --test scripts/lib/evidence-review-ready.test.mjs` | exit 0 — `tests 11`, `pass 11`, `fail 0` |
| `node --test scripts/lib/profile-resolver.test.mjs` | exit 0 — `tests 22`, `pass 22`, `fail 0` |
| `node --test scripts/lib/capability-discovery.test.mjs` | exit 0 — `tests 11`, `pass 11`, `fail 0` |
| `node --test scripts/lib/first-run.test.mjs` | exit 0 — `tests 15`, `pass 15`, `fail 0` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 988`, `pass 988`, `fail 0` |
| `npm run --silent selftest` | exit 0 — evals `tests 575` pass 575 fail 0; lib `tests 988` pass 988 fail 0; bootstrap `tests 90` pass 90 fail 0; staleness `tests 7` pass 7 fail 0; rust-luminary `tests 4` pass 4 fail 0; src TS `tests 33` pass 33 fail 0; sensor parity `2/2 fixtures in parity` |
| `npm run --silent typecheck` | exit 0 — TypeScript `7.0.2` `tsc --noEmit` |
| `npm run --silent lint:code` | exit 0 — `ok code lint — 85 findings across 70 files match 85 explicit baseline entries; 0 new, 0 stale` |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (194 modules, 607 dependencies cruised)` |
| `npm run --silent release:check` | exit 0 — `ok consumer smoke — archive agent-skills@1.1.0-preview.1 (1); checks 17; isolated HOME unchanged; workspace cleaned` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots. All clear.` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0239-frozen-golden-parity-vectors-profile-store-query-assurance-projections.md --base 843e64d` | exit 0 — contract holds on the committed ten-file change |

## 3. Focused suite totals and unchanged surfaces

The focused existing suites above total 134 tests (`22 + 11 + 15 + 24 + 19 + 20 + 12 + 11`),
all passing; the new F17 parity suite adds 5 tests. Existing production
source/tests/fixtures/docs, schemas, versions, dependencies, package/lockfile,
CI, prompts, history, glossary, ADRs, policy and authority are unchanged.
No store schema/layout version, query contract version, fixture count or
contract fixture changed; `contracts/evidence/fixtures/review-ready-cross-repo.json`
stays byte-identical (SHA-256
`3f72db68f718a43ca1a38ea3379c6574ec21a9a231f09d2017a89364ef52f4e2`).

## 4. Honest limits

- Synthetic packet/current facts and temp-only workspaces only: no real eval
  store, global state, real repository `.peritia` data, external consumer,
  network access, paid/model draw or behavioral eval run was exercised.
- One macOS arm64 host observation; no cross-platform or statistical claim.
- The fixture covers the declared subset of pure store/context helpers and the
  existing publication/load/query facades; it is not exhaustive over every
  store error branch, already covered by the unchanged focused suites.
- No behavior/output/schema/version/dependency/authority/policy change and no
  new CLI/store/schema/helper; this slice does not close issue `#106`, the
  `V2.33.0` horizon or remaining slices.
