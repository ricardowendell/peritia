# Frozen golden parity vectors for assurance projection — model-free evidence (`SPEC-0239`)

Status: model-free evidence for `SPEC-0239` (`V2.33.0`, `TASK-264`, issue
`#106`), the `F18 Assurance projection` part of the Tier 2 frozen golden parity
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
  Every expected projection JSON/Markdown/SHA-256 was captured from the existing
  strict-TS `assurance-projection.ts` owner at this revision before the fixture
  was frozen.
- **Declared change set (exactly ten files):** the spec, three frozen fixtures
  under `scripts/lib/fixtures/`, three model-free parity tests under
  `scripts/lib/`, and three evidence pages under `docs/evals/`.

## 1. Fixture

- Path: `scripts/lib/fixtures/evidence-assurance-parity.json`
- Schema tag: `peritia/evidence-assurance-parity/1`; schema version `1.0.0`
- Case count: **4**
- Size: **120524 bytes**
- SHA-256: **`6424cb03a110d394ec1631e82c9b14af8396a9954a7d6e8c2a220450a8048623`**
- All `pending`/`context` facts are fixed synthetic `QueryResult`-shaped data
  with safe workspace-relative store path `.peritia/evidence`; fixture text has
  no secret patterns or absolute-path prefixes (`/Users`, `/home`, `/tmp`,
  `/private`, `/etc`, URLs). Expected JSON/Markdown and digests are
  root-independent.
- **No fabricated caller authorization:** neither `pending` nor `context` in
  any vector carries an `authorization` field (or the authorization constant
  text); the test asserts both facts, and asserts the projection's
  `authorization` equals `ASSURANCE_AUTHORIZATION`
  (`none — assessment data only; never approval or an enforced gate allow`),
  `query_only: true` and `enforce_eligible: false` (top level and every mapped
  obligation/required predicate).

### Case matrix

| Vector | Input selection / options | Pinned expected outputs |
| --- | --- | --- |
| `clean-default-8192-exit-0` | Clean one-obligation/one-required-predicate facts, default options | `exit_code: 0`, default `budget.max_bytes: 8192` (`DEFAULT_ASSURANCE_MAX_BYTES`), `source_cap_bytes: 16777216`, JSON `5204` bytes, Markdown `2984` bytes, exact JSON/Markdown strings and SHA-256, no findings, no truncation |
| `findings-exit-1-dedup-sorted` | Pending/context findings with one duplicate + one distinct finding; duplicate diagnostics; default options | `exit_code: 1`, exact JSON `5880` bytes / Markdown `3341` bytes and SHA-256, deduplicated sorted findings (`2`: `other detail`, `same detail`), deduplicated diagnostics (`1`) |
| `truncated-small-cap-preserves-unknowns` | 24 obligations + 12 notes + 2 required unknowns, `maxBytes: 4500` | `exit_code: 0`, exact JSON `3719` bytes / Markdown `2376` bytes and SHA-256, `budget.max_bytes: 4500`, `truncated: true`, `omitted_count: 40`, 20 `omitted_refs`, `cap_exceeded: false`, `required_unknowns_preserved: true`, both required unknowns retained (`missing-current-policy`, `obligation-requires_approval`) |
| `tiny-cap-required-unknowns-exceeded` | One-obligation facts + 2 required unknowns, `maxBytes: 1` | `exit_code: 0`, exact JSON `3323` bytes / Markdown `2103` bytes and SHA-256, `budget.max_bytes: 1`, `truncated: true`, `omitted_count: 6`, 5 `omitted_refs`, `cap_exceeded: true`, `cap_exceeded_by_required_unknowns: true`, `cap_exceeded_by_envelope: false`, `required_unknowns_preserved: true`, both required unknowns retained |

### Parity, determinism and negative observations

- The test pins schema tag/version, case count, byte length and SHA-256
  constants; for every vector it deep-compares `buildAssuranceProjection`
  output with the fixture's exact JSON/Markdown strings and SHA-256 digests,
  asserts the projection object matches parsed JSON, calls
  `renderAssuranceMarkdown(result.projection)` directly and asserts it equals
  the pinned Markdown, checks schema/contract/kind constants and all budget
  fields, asserts repeat calls deep-equal and inputs/options are not mutated
  (deep compare before/after).
- Vector checks assert exact exit semantics (clean/default `0`, findings `1`),
  default `8192` cap, merged finding/diagnostic dedup/order, truncation with
  omitted refs and preserved required unknowns, and tiny-cap
  `cap_exceeded_by_required_unknowns: true`/`required_unknowns_preserved`.
- A temp-only negative control writes five mutated copies (expected JSON,
  expected Markdown, expected digest, case count, schema version) to an OS temp
  directory; each file hash drifts from the frozen SHA-256 and `verifyFixture`
  throws independent of the file-hash check, while the repository fixture
  text/SHA-256 remain untouched.
- Fixture scan rejects secret/absolute-path content; source self-scan checks
  the new `.mjs` test source/code for forbidden tokens (`any`, `as` assertions,
  non-null `!`, `@ts-ignore`/`@ts-expect-error`/`@ts-nocheck`) and undeclared
  effect/network imports; the scan passes.
- `src/capabilities/evidence/review-ready.ts`, its composition
  (`scripts/lib/evidence-review-ready.mjs`), its existing tests and golden
  fixture `contracts/evidence/fixtures/review-ready-cross-repo.json`
  (SHA-256 `3f72db68f718a43ca1a38ea3379c6574ec21a9a231f09d2017a89364ef52f4e2`)
  remain unchanged and are covered only by the unchanged existing focused
  suite, not re-covered here. No new composition vector for
  `scripts/lib/evidence-assurance.mjs` over `queryEvidence` was added; the
  unchanged existing `evidence-assurance.test.mjs` (12 tests) covers that
  facade/composition in its temp workspaces.

## 2. Exact model-free commands and results

Run from the worktree root with the host/tool versions above.

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/evidence-assurance-parity.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0` |
| `node --test scripts/lib/evidence-assurance.test.mjs` | exit 0 — `tests 12`, `pass 12`, `fail 0` |
| `node --test scripts/lib/evidence-review-ready.test.mjs` | exit 0 — `tests 11`, `pass 11`, `fail 0` |
| `node --test scripts/lib/evidence-store.test.mjs` | exit 0 — `tests 24`, `pass 24`, `fail 0` |
| `node --test scripts/lib/evidence-store-io.test.mjs` | exit 0 — `tests 19`, `pass 19`, `fail 0` |
| `node --test scripts/lib/evidence-context.test.mjs` | exit 0 — `tests 20`, `pass 20`, `fail 0` |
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
all passing; the new F18 parity suite adds 5 tests. Existing production
source/tests/fixtures/docs, schemas, versions, dependencies, package/lockfile,
CI, prompts, history, glossary, ADRs, policy and authority are unchanged.
The review-ready golden/composition/tests and the assurance-projection
schema/contract version remain unchanged; no new schema, fixture count or
dependency entered `contracts/` or `package.json`.

## 4. Honest limits

- Synthetic `QueryResult`-shaped facts only: no real query store, evaluation
  run, external consumer, network access, paid/model draw or behavioral eval
  run was exercised; no projection CLI/composition temp-workspace vector was
  added in this fixture (optional composition remains covered by the unchanged
  existing suite).
- One macOS arm64 host observation; no cross-platform or statistical claim.
- Exact JSON/Markdown byte sizes in the matrix are single observed outputs for
  this host's pinned Node/tool versions; the fixture pins the strings and
  SHA-256 values themselves.
- No behavior/output/schema/version/dependency/authority/policy change and no
  new helper/facade/CLI/schema; this slice does not close issue `#106`, the
  `V2.33.0` horizon or remaining slices.
