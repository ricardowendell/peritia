---
id: SPEC-0237
title: SpecContract exported types and tdd-signature runtime contract evidence
status: implemented
priority: high
profile: feature
milestone: V2.33.0
task: TASK-262
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-24
updated_at: 2026-12-24
source_docs:
  - backlog/tasks/task-262 - architecture-SpecContract-exported-types-and-tdd-signature-runtime-contract-evidence.md
  - https://github.com/ricardowendell/peritia/issues/106
  - docs/analysis/architecture/tier-2-contract-parity-audit.md
  - docs/decisions/ADR-0016-strict-typescript-target-for-maintained-runtime.md
  - docs/decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md
  - docs/architecture.md
  - src/capabilities/spec/contract.ts
  - src/capabilities/evidence/tdd-signature.ts
  - scripts/lib/spec-contract-typed.test.mjs
  - scripts/lib/tdd-signature.test.mjs
  - docs/evals/spec-contracts.md
depends_on: []
blocks: []
files:
  - docs/specs/active/SPEC-0237-spec-contract-exported-types-and-tdd-signature-runtime-contract-evidence.md
  - src/capabilities/spec/contract.ts
  - src/capabilities/spec/contract.test.ts
  - docs/evals/spec-contracts.md
  - docs/analysis/architecture/tdd-signature-runtime-contract.md
  - docs/evals/tdd-signature.md
  - scripts/lib/fixtures/tdd-signature-golden.json
  - scripts/lib/tdd-signature-golden.test.mjs
tests:
  - node --test src/capabilities/spec/contract.test.ts
  - node --test scripts/lib/spec-contract.test.mjs
  - node --test scripts/lib/spec-contract-typed.test.mjs
  - node --test scripts/lib/tdd-signature.test.mjs
  - node --test scripts/lib/tdd-signature-golden.test.mjs
  - node --test "src/**/*.test.ts"
  - node --test scripts/lib/*.test.mjs
  - npm run --silent typecheck
  - npm run --silent lint:code
  - npm run --silent boundaries
  - npm run --silent release:check
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - npm run --silent selftest
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0237-spec-contract-exported-types-and-tdd-signature-runtime-contract-evidence.md --base HEAD~1
---

# SPEC-0237: SpecContract exported types and tdd-signature runtime contract evidence

> **V2.33.0 Tier 2 gap slices S4 + S9 under `ADR-0016`/`ADR-0017` from `SPEC-0233`.**
> Close F8's remaining gap by adding exported type-only declarations and
> contract assertions to the existing strict-TS `src/capabilities/spec/contract.ts`
> and refreshing stale owner/test documentation, with no runtime-value export/behavior/
> digest change (type-only declarations are added). Close F20d's gap by adding a dedicated model-free
> runtime-contract/evidence page and frozen golden signature vector/parity test
> for the existing strict-TS `tdd-signature.ts`, with no behavior/schema/
> dependency/authority change.

## Purpose

`SPEC-0233` recorded two non-legacy Tier 2 gaps: `F8 SpecContract/readiness`
has a strict-TS owner behind a 21-line wrapper and captured parity/fixture
oracles, but zero exported TypeScript types and stale owner/test-count lines in
`docs/evals/spec-contracts.md`; `F20d tdd-signature` has strict-TS exported
types and 11 existing behavior/parity tests, but no dedicated current
runtime-contract/evidence page (and no frozen golden vector, an optional
strengthening). This bounded docs/type/parity slice closes both without
runtime behavior or new formal schema work.

## User Outcome

TypeScript consumers can import the documented SpecContract/readiness/finding/
criterion/obligation types from the existing strict-TS owner while all 11
runtime exports/behavior/digests/fixtures remain byte-identical; docs point to
the real strict-TS owner, the unchanged existing 25 `scripts/lib` suite tests
(14 + 11) and the observed new `src/capabilities/spec/contract.test.ts` count. Maintainers get one dedicated
tdd-signature runtime-contract/evidence page plus a frozen golden signature
fixture proving exact output/version/classification parity through both the
wrapper and typed owner, with no behavior or policy change.

## Scope

- The implementation MUST add type-only exported TypeScript declarations to
  `src/capabilities/spec/contract.ts` covering the public contract/readiness/
  finding/criterion/obligation domain shapes, with NO new runtime export,
  value, signature, output, digest, error, behavior or fixture change; the
  existing 11 runtime exports, `SPEC_CONTRACT_SCHEMA_VERSION = "1.0.0"`,
  `READINESS_SCHEMA_VERSION = "1.0.0"`, producers, captured pre-extraction
  oracles and frozen `scripts/lib/fixtures/spec-contracts.json` (11 cases,
  SHA-256 unchanged) remain byte-identical/green.
- The implementation MUST add strict typed
  `src/capabilities/spec/contract.test.ts` proving type-only imports/`satisfies`
  assertions for the exported types and typed-owner runtime smoke/export-count
  checks under existing `node --test "src/**/*.test.ts"` discovery with no
  package/CI/catalog change; keep wrapper parity in the unchanged `.mjs`
  `scripts/lib/spec-contract-typed.test.mjs` suite and do not statically import
  the `.mjs` wrapper from the typed test (no `allowJs`).
- The implementation MUST refresh `docs/evals/spec-contracts.md` stale
  owner/test-count references to the actual strict-TS owner
  `src/capabilities/spec/contract.ts` behind the 21-line compatibility wrapper
  and exact current observed counts: the unchanged existing `scripts/lib` suites
  (`spec-contract.test.mjs` 14 + `spec-contract-typed.test.mjs` 11 = 25) plus
  the observed new `src/capabilities/spec/contract.test.ts` count from running;
  refresh the owner row, test-count row and the stale `speccheck.mjs` parsing-
  helper claim (`projectSpecContract` now uses kernel `parseFrontmatter`/
  `asListForCorpus` and typed `canonical`), and explicitly mark retained old
  command outputs as historical or replace them with current observed output.
- The implementation MUST create
  `docs/analysis/architecture/tdd-signature-runtime-contract.md` documenting the
  existing pure `src/capabilities/evidence/tdd-signature.ts` runtime contract,
  transcript input/event shapes (`PathClass`, `TranscriptEvent`, `TddSignature`),
  `SIGNATURE_VERSION` derivation, `classifyPath` rules, `parseEvents` and
  `signature` output fields/ordering/truncation/error behavior, purity/
  authority limits (chronology is evidence not a pass condition; no store/flag/
  schema/assertion-kind change), wrapper `scripts/lib/tdd-signature.mjs`, CLI
  `scripts/check-tdd-signature.mjs` (read-only run-dir/output/exit behavior),
  sole existing caller `scripts/lib/implementation-receipt.mjs` including its
  read-only/authority boundary, with exact code citations.
- The implementation MUST create a frozen golden
  `scripts/lib/fixtures/tdd-signature-golden.json` with deterministic synthetic
  (no secrets/absolute paths) transcript cases pinning exact `PathClass`,
  `TddSignature` fields, signature/version/hash values, ordering and truncated/
  malformed behaviors observed from the existing owner, and
  `scripts/lib/tdd-signature-golden.test.mjs` model-free parity test proving
  both wrapper and typed owner reproduce the fixture, output/key-order
  determinism and non-mutation, and asserting the fixture SHA-256/case count
  and observed `SIGNATURE_VERSION` derivation/value; existing
  `scripts/lib/tdd-signature.test.mjs`
  11 tests, `SIGNATURE_VERSION` and wrapper contract remain unchanged and
  green.
- The implementation MUST create `docs/evals/tdd-signature.md` with exact
  model-free commands/results/counts, fixture path/SHA-256, wrapper/typed
  parity observations, references to the runtime-contract page, and honest
  limits (synthetic transcripts only, no live host/model/network/paid draw, no
  historical evidence rewrite).
- The implementation MUST NOT change runtime/CLI/validator/gate/collector/
  reviewer/evidence/spec-contract/tdd-signature behavior, schemas, versions,
  prompts, historical evidence, frozen fixtures, glossary/ADR/policy/authority,
  package/lockfile/CI or dependencies; no formal JSON Schema, schema tooling,
  generated types/build step, new module outside declared files, paid/model/
  network draw is introduced.
- The implementation MUST update this spec's Results and `status: implemented`
  only after all declared gates pass in the worktree; only the eight declared
  files may change.

## Non-Goals

- No runtime/behavior/CLI/runtime-value export/digest/throw/fixture/schema/version/policy/
  authority change (type-only declarations are added), no new formal JSON Schema or type generation, no new
  dependency/package/CI, no historical evidence rewrite, no F10/F11/F12/F19
  migration, no golden-vector requirement beyond the optional strengthening
  implemented here, and no paid/model/network draw.

## Contract

### F8 exported types / docs

`src/capabilities/spec/contract.ts` MUST export the existing internal
declarations verbatim as type-only exports: `Modality`, `Criterion`,
`Obligation`, `Question`, `AcceptedRisk`, `SpecContract`, `FindingLevel`,
`Finding`, `ReadinessStatus` and `SpecReadinessReport` (no new option type is
required; inline pre-extraction options remain unchanged) while keeping the exact 11 runtime exports
(`SPEC_CONTRACT_SCHEMA_VERSION`, `READINESS_SCHEMA_VERSION`,
`CONTRACT_PRODUCER`, `READINESS_PRODUCER`, `PROFILES`, `DEFAULT_PROFILE`,
`MODALITIES`, `projectSpecContract`, `evaluateSpecReadiness`,
`renderSpecContract`, `renderSpecReadiness`) and all captured oracle values
unchanged. `src/capabilities/spec/contract.test.ts` uses `import type`/
`satisfies` assertions and runtime export/behavior smoke checks.
`docs/evals/spec-contracts.md` names the strict-TS owner + wrapper and current
observed test counts without rewriting unrelated historical context.

### F20d runtime contract and golden vector

Runtime-contract page names exact owner/wrapper/CLI paths, all exports/types,
`SIGNATURE_VERSION` derivation, classification/parsing/signature semantics,
ordering/truncation/error behavior and authority/purity limits with file/line
citations. Golden fixture has deterministic synthetic cases (valid, piped/batch/
EXIT/JSONL/truncated/malformed/classification edge) and expected outputs; test
proves wrapper and typed owner deep-equal fixture results, deterministic order
and no input mutation, and asserts fixture SHA-256/case-count and observed
`SIGNATURE_VERSION` derivation/value (the `TddSignature` has no hash field
apart from this derived version constant). Evidence records fixture SHA-256, exact commands/results,
existing 11 tests + new counts and limits.

## Open Questions

None.

## Accepted Risks

None.

## Prompt Notes

- Requirements: add type-only exported declarations to existing F8 strict-TS
  spec contract owner with no runtime export/behavior/digest/fixture change;
  add strict typed contract.test.ts and refresh docs/evals/spec-contracts.md
  owner/test counts; create dedicated F20d tdd-signature runtime-contract
  analysis page, frozen golden fixture + model-free wrapper/typed parity test
  and evidence page; existing tests/versions/wrapper/historical evidence
  unchanged; no schema/typegen/dependency/behavior/authority/policy change;
  eight declared files.
- Entities: F8 spec contract/readiness/findings/criteria/obligations exported
  types, 11 runtime exports (exact names in Contract), 25 tests; F20d PathClass/TranscriptEvent/
  TddSignature/SIGNATURE_VERSION/classifyPath/parseEvents/signature, golden
  fixture/parity test, runtime-contract/evidence pages.
- Approach: inspect existing typed owners/wrappers/tests/fixture hashes; add
  type-only declarations/tests/docs; capture golden tdd outputs from existing
  owner; write page/evidence; run gates; update Results/status; commit locally.
- Structure: spec, spec contract.ts + test.ts, spec-contracts.md, tdd runtime
  contract analysis + evidence, tdd golden fixture + test.
- Operations: Step 1 baseline/current counts/types/outputs; Step 2 F8 types/test/
  docs; Step 3 F20d contract page/golden fixture/test/evidence; Step 4 gates;
  Step 5 Results/status/commit locally.
- Norms: Model-free deterministic truthful citations/counts/hashes, strict
  types no casts/any/forbidden tokens, no behavior/schema/history rewrite, no
  unobserved claims.
- Safeguards: Only eight declared files; never change runtime behavior/versions/
  existing tests/fixtures/wrapper contract/schema/policy/authority; stop and
  report blocker rather than bypass.
- Tests: new typed spec test, existing spec-contract/typed tests, existing
  tdd-signature tests, new golden parity test, src typed tests, full lib/
  selftest, typecheck, lint:code, boundaries, release:check, docs/catalog/
  evidence/skills, spec-check.

## Acceptance Criteria

1. `src/capabilities/spec/contract.ts` exports type-only domain declarations
   with all 11 existing runtime exports/behavior/digests/frozen fixture
   unchanged; `src/capabilities/spec/contract.test.ts` proves type/import/
   runtime parity; `docs/evals/spec-contracts.md` stale owner/test counts are
   refreshed accurately (owner row, existing 25 scripts/lib tests + observed new contract.test.ts count, stale parsing-helper claim).
2. `docs/analysis/architecture/tdd-signature-runtime-contract.md` accurately
   documents the existing F20d runtime contract with citations;
   `scripts/lib/fixtures/tdd-signature-golden.json` +
   `scripts/lib/tdd-signature-golden.test.mjs` prove wrapper/typed golden
   parity/determinism/non-mutation plus pinned fixture SHA-256/case-count and
   observed SIGNATURE_VERSION derivation/value; existing 11 tests and
   SIGNATURE_VERSION unchanged/green.
3. `docs/evals/tdd-signature.md` records exact model-free commands/results/
   counts/fixture hash/references/limits; all declared docs/evidence/spec
   gates pass.
4. Only the eight declared files change; no runtime/behavior/schema/version/
   dependency/authority/policy/history/paid/model/network change occurs.
5. This spec carries updated Results and `status: implemented`, spec-check
   holds, and `#106` remains open for the remaining Tier 2 slices.

## Results

Implemented with exactly the eight declared files changed; no runtime, behavior,
schema, version, dependency, authority, policy, historical-evidence or paid/
model/network change.

- **F8 SpecContract/readiness:** `src/capabilities/spec/contract.ts` exports the
  existing internal declarations verbatim as type-only exports (`Modality`,
  `Criterion`, `Obligation`, `Question`, `AcceptedRisk`, `SpecContract`,
  `FindingLevel`, `Finding`, `ReadinessStatus`, `SpecReadinessReport`) while
  keeping the exact 11 runtime exports and captured oracle values unchanged;
  frozen `scripts/lib/fixtures/spec-contracts.json` remains 11 cases, SHA-256
  `b1eefafc980f5b0497b8651e363e3f4e1827590830f034e0d5a6580cea5fafe2`. New
  typed `src/capabilities/spec/contract.test.ts` (2 tests) proves type-level
  key/union/required assertions, typed projection/readiness/render smoke and
  the 11-export runtime surface without importing the `.mjs` wrapper.
  Unchanged existing suites stay green: `scripts/lib/spec-contract.test.mjs`
  14 tests and `scripts/lib/spec-contract-typed.test.mjs` 11 tests (25 total).
  `docs/evals/spec-contracts.md` now names the strict-TS owner behind the
  21-line wrapper, the exact 25 + 2 observed counts, the kernel
  `parseFrontmatter`/`asListForCorpus` + typed `canonical` parsing path (stale
  `speccheck.mjs` helper claim removed), and labels retained old command
  outputs historical.
- **F20d tdd-signature:** new
  `docs/analysis/architecture/tdd-signature-runtime-contract.md` documents
  exact owner/wrapper/CLI/caller paths, exports/types,
  `SIGNATURE_VERSION` derivation (`016465e7d7743734`), `classifyPath` rules,
  `parseEvents`/`signature` fields, ordering, truncation/error behavior and
  purity/authority limits with file:line citations. New frozen
  `scripts/lib/fixtures/tdd-signature-golden.json` (21,643 bytes, SHA-256
  `164050e9e9b076a29ecdd4817ed9e2dc6ede452528c70b7bec26d0f35df89de3`,
  12 signature/15 classification/5 parse cases; synthetic, no secrets or
  absolute paths) and `scripts/lib/tdd-signature-golden.test.mjs` (8 tests)
  prove wrapper/typed deep-equal and key-order parity, determinism,
  non-mutation, pinned fixture hash/counts, `SIGNATURE_VERSION` derivation/
  value, unchanged wrapper/owner/test hashes, read-only CLI behavior and a
  forbidden-token self-scan. Existing
  `scripts/lib/tdd-signature.test.mjs` stays 11 tests green; new
  `docs/evals/tdd-signature.md` records commands, results, counts, fixture
  hash, parity observations, runtime-contract reference and limits.
- **Gates run in the worktree (Node v24.22.3):**
  `node --test src/capabilities/spec/contract.test.ts` 2/2 pass;
  `node --test scripts/lib/spec-contract.test.mjs` 14/14;
  `node --test scripts/lib/spec-contract-typed.test.mjs` 11/11;
  `node --test scripts/lib/tdd-signature.test.mjs` 11/11;
  `node --test scripts/lib/tdd-signature-golden.test.mjs` 8/8 (focused
  combined 46/46); `node --test "src/**/*.test.ts"` 33/33; typecheck exit 0; lint:code exit 0
  (85 baseline findings across 70 files, 0 new, 0 stale); boundaries exit 0
  (194 modules, 607 dependencies cruised, 0 violations); release:check exit 0;
  check-docs-assurance 7 documents/2 SVG/7 Mermaid/3 advisory links, 0 errors
  0 warnings; check-catalog 20 checks/4 profiles/8 differences, 0 errors
  0 warnings; check-evidence 6 documents, 0 errors 0 warnings;
  validate-skills 18 SKILL.md all clear; diff from base touches exactly these
  eight files; `git diff --check` exit 0; spec-check `--base 343d415` holds.
  `npm run --silent selftest` exits 0 after rebasing onto `343d415`
  (`fix(SPEC-0236): normalize repo paths in checker parity oracles`), which
  fixes the earlier pre-existing path-sensitive checker-oracle failures
  recorded before the rebase: full `scripts/lib/*.test.mjs` 966 tests,
  966 pass, 0 fail, and all other selftest suites pass.
