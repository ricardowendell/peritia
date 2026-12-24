# Semantic projection and affected-input closure — model-free evidence (`SPEC-0231`)

Status: model-free evidence for `SPEC-0231` (`V2.33.0`, issue `#121` semantic
slice, `TASK-256`). Observed on one macOS arm64 host: `Darwin 27.2.0`, macOS
`27.2.1`, `Apple M4 Max`, 14 logical CPUs, `38654705664` bytes memory, Node
`v24.22.3`, npm `11.19.1`, Git `2.56.1`, TypeScript `7.0.2`, Oxlint
`1.98.0`/`oxlint-tsgolint 7.1.2000` pins from `package.json`,
`dependency-cruiser@18.9.1` (parser `@swc/core@1.16.31`). Model/API cost:
**$0, 0 tokens, 0 paid/model calls**; all commands are deterministic and
model-free. No network, model draw, paid run, repository store write or global
state is involved. This page records observed commands/results, hashes,
matrices, regressions, release archive effect and honest limits; it adds no
runtime behavior or authority claim.

Related contracts and design:
[evidence contract](../../contracts/evidence/README.md),
[architecture](../architecture.md),
[diagram registry](../diagrams/README.md),
[review-ready evidence](evidence-review-ready.md),
[evidence lifecycle guide](../guides/evidence-lifecycle.md),
[`ADR-0008`](../decisions/ADR-0008-narrow-pure-kernel.md),
[`ADR-0009`](../decisions/ADR-0009-explicit-review-enforcement-and-provenance.md),
[`ADR-0010`](../decisions/ADR-0010-project-local-evidence-store.md),
[`ADR-0015`](../decisions/ADR-0015-additive-cli-contract-v2-for-evidence-bundle-verbs.md).

## Pinned inputs and hashes

- Pure module: `src/capabilities/evidence/semantic-projection.ts` (strict
  Node 24 erasable TypeScript; 81,364 bytes; imports only `context.ts`,
  `context/primitives.ts`, `review-ready.ts` and `bundle.ts` types).
- Portable synthetic fixture: `contracts/evidence/fixtures/semantic-projection.json`
  (`109,728` bytes; `schemas` `peritia/evidence-semantic-projection/1`,
  contract `1.0.0`; synthetic, no secrets or absolute paths). Fixture SHA-256:
  `30bf228d54d8f6a43b0ce657293e67a82ded6ce4f3af28549cc100e0d78f3685`.
- Fixture base facts: synthetic healthy overview with eight observed input
  declarations covering every known dependency kind (`source`, `config`,
  `test`, `tool`, `policy`, `subject`, `spec`, `declared_dependency`), fixed
  `subject:reviewed`/`policy:reviewed`/`spec:reviewed`/`tool:checker@2.0.0`
  nodes, default five documented manifest omissions and one informational
  unknown. Sample clauses:
  - **healthy case / golden digest:** `healthy_json_chars = 23572`,
    `healthy_json_bytes = 23576`,
    `healthy_json_sha256 = 247fb32962c1d619004773ffe336305c0cedf27e09d400bc3090d2f25a6318a4`,
    `healthy_projection_object_sha256 = c550b917270fac41e9d2c8f645fef0abbadcb45f990e9467e062723f2316a36c`.
  - 57 fixture cases, each pinned with its own golden JSON SHA-256, byte/char
    lengths and expected closure/state/reason assertions.

## What was implemented and verified (model-free)

- Pure effect-free `src/capabilities/evidence/semantic-projection.ts`
  exporting exact Contract constants (`SEMANTIC_PROJECTION_SCHEMA =
  "peritia/evidence-semantic-projection/1"`, `SEMANTIC_PROJECTION_CONTRACT_VERSION =
  "1.0.0"`, exact authorization/boundary strings), frozen role sources (six
  `#121` distinctions plus explicit accepted `AcceptanceCriterion` mapping;
  accepted/unresolved/decomposed label statuses; no `fact` role/alias and no
  glossary edit), exact closed vocabularies, exact sorted 42-entry
  `SEMANTIC_REASON_CODES`, typed options/types and
  `buildSemanticProjection(facts, options?)`. No CLI, wrapper, storage, schema
  family, graph engine, runtime dependency, authority or behavior change.
- Deterministic fixed-key-order projection with exact top-level keys
  (`schema`, `contract_version`, `query_only`, `authorization`,
  `enforce_eligible`, `boundary`, `untrusted_data_notice`, `role_sources`,
  `source`, `obligations`, `criteria`, `observations`, `predicate_results`,
  `receipts`, `findings`, `unknowns`, `omissions`, `claim_comparisons`,
  `conflicts`, `closure`, `consumer_authorization`), stable JSON under input
  array permutations and no input mutation. Caller `Obligation` definitions
  remain separate from packet `AcceptanceCriterion` entries; packet-criterion
  fallback entries are never promoted into obligations.
- Decomposed receipt eligibility with no single eligible/pass/approval boolean:
  structural validity from supplied status/validation errors; provenance trust
  from caller-supplied trusted-producers compatibility allowlist; bundle-level
  applicability copied from `current.applicability`; derived-grading evidence
  basis/lineage; explicit `gate_assessment: "not_projected"`,
  `evidence_eligibility: "not_supplied"`, `consumer_authorization: "none"`,
  `enforce_eligible: false`; invalid receipts' results retained only in
  `receipts[].results` with `accepted: false` and never emitted in
  `predicate_results`.
- Distinct states preserved (`recorded-pass`, `ineligible`, `unknown`,
  `stale`, `unresolved`, `missing`, `conflict`, `failed`, `error`,
  `not-applicable`; predicate result `observed`/`conflict`/`unknown`;
  outcomes `pass`/`fail`/`unknown`/`error`/`not_applicable`), sorted closed
  reason codes per item/closure and visible gaps, no numeric score/pass rate.
- Caller support annotations (`deterministic`/`semantic`/`mixed`) projected to
  predicate results and obligations; absent/invalid annotations become
  `unknown` with `support_kind_unknown`; semantic passing results carry
  `semantic_only: true` and `semantic_support_only`; mixed stays mixed;
  `none` only when no associated predicate/result; support stays disclosure
  only and never changes closure/dependency status or
  `conservative_rerun_required`.
- Conservative affected-input closure over fixed nodes
  (`subject:reviewed`, `policy:reviewed`, `spec:reviewed`, `tool:<name@version>`
  or `tool:unknown`), observed input refs and caller declarations with exact
  stable IDs, exact one-way binding/digest/fixed-id/invalid/duplicate rules,
  exact scope/status/precedence, `unaffected_preservation`
  (`preserved`/`not_preserved`/`unknown`, not Evidence eligibility) and
  independently stricter `conservative_rerun_required`. Unknown scope/absence
  is never inferred complete or preserved.
- Conflicts over supplied arrays/declarations (duplicate obligations,
  criteria, receipts, predicate results, declaration ids/refs, invalid/
  fixed-id declarations) are deterministically listed, prevent promotion and
  force closure non-complete; shared receipt producer identity alone is not a
  conflict. Duplicates collapsed inside `bundle.ts` before detailed facts are
  recorded as unrecoverable limitations, not claimed detected.
- Local bounded sanitizer mirrors review-ready behavior (maximum 400 chars;
  absolute-path and `javascript:`/`data:`/`vbscript:` URI redaction;
  dangerous-key omission) on top of existing `sanitizeUntrustedText`/`stableJson`;
  malformed untyped JS options containers/elements/annotations normalize
  fail-closed without throwing; absent/partial typed facts fail closed to
  unknown/missing.
- `contracts/evidence/README.md` updated with exact semantic projection/
  closure Contract tables; only its sanctioned frozen hash entry changed in
  `scripts/lib/evidence-contract-typed.test.mjs`. `docs/architecture.md` and
  `docs/diagrams/README.md` D3/D5/D8 registry provenance/counts synced to
  measured `npm run --silent boundaries` output (188 modules, 600 dependencies,
  0 violations): D3 typed capability list now includes `review-ready.ts` and
  `semantic-projection.ts`; D5/D3/D8 registry rows include SPEC-0231; no debt
  edges were removed and proposals remain proposed.

## Fixture case matrix (observed)

The model-free fixture matrix covered:

- Healthy complete with every known dependency kind/declaration, default five
  manifest omissions, one informational unknown; unknown/partial/validated
  scope; required unknown blocking; stale subject/policy, input mismatch/
  missing/unrelated; declaration digest mismatch, null recorded digest,
  unmatched/null-ref/duplicate-id/duplicate-ref/fixed-id/invalid declarations;
  malformed options/containers/scope/support values.
- Support-only disclosure: `semantic`, `mixed`, `none`, `unknown`; support
  never changed closure completeness or `conservative_rerun_required`.
- Every obligation outcome/disposition: recorded-pass, failed, unknown,
  missing, stale, conflict, error, not-applicable, unresolved, ineligible
  (untrusted producer, claim mismatch, invalid receipt).
- Tool node copied applicability state and reason precedence (untrusted
  producer, tool manifest mismatch, null trusted producers, empty producers
  `tool:unknown`), lineage unknown/omission, claim findings and all claim
  comparison mismatch/missing/invalid-artifact states, invalid receipt/
  relabel/evidence-basis cases (invalid results absent from predicates).
- Duplicate obligations/criteria/receipts/predicate results with equal and
  differing outcomes; packet criteria not promoted; missing manifest, absent
  current facts and empty facts; untrusted text/path/active-URI/secret/
  dangerous-key sanitization; determinism/permutation/deep-freeze/no-mutation;
  monotonic blocking, unrelated green insufficiency, invalidated relabel
  non-eligibility and unknown-scope conservative regressions.

Counts observed:

- `node --test scripts/lib/evidence-semantic-projection.test.mjs` -> 67 tests,
  67 pass, 0 fail (57 fixture cases plus constants/role/export-source/golden/
  determinism/sanitization/malformed/regression tests).
- `node --test src/capabilities/evidence/semantic-projection.test.ts` -> 5
  tests, 5 pass, 0 fail (strict compile/runtime with `satisfies` and
  type-level assertions, no casts, no unchecked type escapes, no forbidden
  token in comments).
- `node --test scripts/lib/evidence-semantic-projection.test.mjs
  src/capabilities/evidence/semantic-projection.test.ts` -> 72 tests, 72 pass,
  0 fail.

## Observed model-free commands and results

Run from the worktree root with `LC_ALL=C`, `TZ=UTC` (all model-free):

```sh
node --test scripts/lib/evidence-semantic-projection.test.mjs
# tests 67, pass 67, fail 0

node --test src/capabilities/evidence/semantic-projection.test.ts
# tests 5, pass 5, fail 0

node --test scripts/lib/evidence-contract-typed.test.mjs
# tests 12, pass 12, fail 0 (only README hash entry updated)

node --test scripts/lib/evidence-review-ready.test.mjs
# tests 11, pass 11, fail 0

node --test scripts/lib/evidence-bundle.test.mjs
# tests 16, pass 16, fail 0

node --test scripts/lib/evidence-context.test.mjs
# tests 20, pass 20, fail 0

node --test scripts/lib/evidence-contract.test.mjs
# tests 13, pass 13, fail 0

node --test scripts/lib/evidence-vertical-journey.test.mjs
# tests 4, pass 4, fail 0

node --test scripts/lib/property-invariants.test.mjs
# existing #123 property invariants unchanged; tests 12, pass 12, fail 0

node --test scripts/lib/release-archive.test.mjs
# tests 16, pass 16, fail 0

node --test scripts/lib/review-schema-parity.test.mjs
# tests 7, pass 7, fail 0

node --test "src/**/*.test.ts"
# tests 20, pass 20, fail 0

node --test scripts/lib/*.test.mjs
# FAIL: tests 1 fail in scripts/lib/typescript-migration-rules.test.mjs
# legacy inventory, wrappers and dependency-cruiser exceptions match the baseline files
# contracts fixture count actual 25 expected 24 (the new semantic-projection fixture)

npm run --silent typecheck
# exit 0 (TypeScript 7.0.2)

npm run --silent lint:code
# ok code lint — 85 findings across 60 files match 85 explicit baseline entries; 0 new, 0 stale

npm run --silent boundaries
# 188 modules, 600 dependencies cruised, 0 violations; no-circular passed

npm run --silent release:check
# ok consumer smoke — archive agent-skills@1.1.0-preview.1 (1); checks 17; isolated HOME unchanged; workspace cleaned

node scripts/check-docs-assurance.mjs
# 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 0 errors, 0 warnings

node scripts/check-catalog.mjs
# 20 checks, 4 profiles, 8 intentional differences, 0 errors, 0 warnings

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings

node scripts/validate-skills.mjs --root skills
# 18 SKILL.md across 1 roots, all clear

npm run --silent selftest
# FAIL: tests 910, pass 909, fail 1 (the same legacy fixture-count assertion above)

git diff --check
# exit 0

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0231-evidence-semantic-projection-and-conservative-affected-input-closure.md --base 78a1366
# contract holds (ten declared files changed)
```

## D3/D5/D8 provenance, boundary and release-archive effect

- `npm run --silent boundaries` measured **188 modules, 600 dependencies
  cruised, 0 violations** (previously 187/596): one new repository capability
  module (`src/capabilities/evidence/semantic-projection.ts`) and four
  import-graph dependencies inside `src/capabilities/` (`context.ts`,
  `context/primitives.ts`, `review-ready.ts`, `bundle.ts` types), no new
  runtime dependency, layer, cycle, debt edge or boundary violation. D3 typed
  capability list also now corrects the existing `review-ready.ts` omission.
- D5 registry provenance (owner `contracts/evidence/README.md`) and D3/D8
  registry rows in `docs/diagrams/README.md` record SPEC-0231 and the
  `docs/evals/evidence-semantic-projection.md` evidence; proposals remain
  proposed and existing debt edges are unchanged.
- Release archive effect: `src/capabilities/evidence/semantic-projection.ts`
  is a pure `.ts` capability so the runtime allowlist (`src/**`) includes it;
  observed archive manifest has **289 entries** and **810,036 gzip archive
  bytes**, with the new module entry `size 81364`, `sha256
  ffb6b3354151aabd1e9db825a442409dec8f4e6d7fcc9a4d461c9a7e90bd48bc`.
  `release-archive.test.mjs` and `release:check` stayed green; no dependency,
  fixture or dev-tooling file entered the runtime archive.

## Blocking baseline conflict (reported)

The new declared fixture `contracts/evidence/fixtures/semantic-projection.json`
makes `scripts/lib/typescript-migration-rules.test.mjs` count 25 regular files
under `contracts/**/fixtures/` against its hardcoded baseline 24. That existing
test is outside the ten declared `files:` and the worker instructions forbid
modifying any other tracked file or existing test; modifying it would also fail
`node scripts/spec-check.mjs --base 78a1366` (`files-touched-undeclared`) and
AC-5 ("Only the ten declared files change"). The fixture path is fixed by the
Contract, so this baseline count assertion and the exact-ten-file constraint
are mutually exclusive. This worker did not bypass either constraint; the spec
status remains `ready` pending a human/spec decision (typically adding
`scripts/lib/typescript-migration-rules.test.mjs` to the spec scope and
updating its fixture count to 25). All other declared gates are green.

## Observed vs unobserved and honest limits

- **Observed:** pure module/projection behavior over synthetic typed facts and
  malformed untyped JS options, all 57 fixture cases, golden JSON/projection
  hashes, determinism/permutation/no-mutation, sanitization, closed vocabulary/
  role/export checks, conflict/closure precedence, typed strict compile/runtime
  tests, existing evidence/contract/bundle/context/review-ready/vertical-
  journey/release/property/review-schema suites, full lib/typed suites,
  typecheck, lint baseline, measured boundaries, docs/catalog/evidence/skills
  checks, release check, selftest and spec-check on this macOS arm64 host.
- **Unobserved/unverified:** no live PDLC `#98`/`#99`, APSD field/repository
  change or conformance claim, no live external consumer/repository change, no
  live CI workflow run, no Linux/Windows behavior, no large-bundle/p95/memory
  benchmark, no provider authentication/signing/PKI/attestation/DLP, no new
  graph engine/query DSL/store/daemon and no paid/model/network draw was
  exercised or claimed.
- **Residual trust boundary:** the projection is read-only assessment data
  over caller-supplied detailed facts; same-user mutable inputs remain
  unauthenticated; trusted-producers compatibility allowlist is not
  authentication; unresolved role labels remain working labels and are not
  accepted glossary terms; semantic-only/unknown support, conflicts, invalid
  receipts/scope/lineage and unknown scope are never promoted to
  deterministic proof, `Evidence eligibility`, approval, an enforced gate
  allow or merge authority; local sanitization is bounded best-effort, not a
  DLP guarantee; duplicates already collapsed inside `bundle.ts` cannot be
  recovered by this projection.
