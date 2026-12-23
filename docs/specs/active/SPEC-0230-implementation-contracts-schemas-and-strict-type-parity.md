---
id: SPEC-0230
title: ImplementationContract and ImplementationReceipt schemas and strict-TypeScript parity
status: implemented
priority: high
profile: feature
milestone: V2.33.0
task: TASK-255
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-23
updated_at: 2026-12-23
source_docs:
  - backlog/tasks/task-255 - contracts-ImplementationContract-Receipt-JSON-Schema-and-strict-TypeScript-parity.md
  - https://github.com/ricardowendell/peritia/issues/106
  - https://github.com/ricardowendell/peritia/issues/121
  - docs/decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md
  - docs/decisions/ADR-0016-strict-typescript-target-for-maintained-runtime.md
  - docs/decisions/ADR-0005-spec-contracts-are-provenance-bound-projections.md
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/analysis/architecture/contract-semantic-refresh.md
  - docs/analysis/architecture/typescript-target-proposal.md
  - docs/analysis/architecture/schema-tooling-spike.md
  - contracts/implementation/README.md
  - scripts/lib/implementation-contract.mjs
  - scripts/lib/implementation-receipt.mjs
  - scripts/lib/spec-contract-typed.test.mjs
  - scripts/lib/fixtures/implementation-contracts.json
  - scripts/lib/fixtures/implementation-receipts.json
  - src/capabilities/evidence/implementation-receipt.ts
  - scripts/lib/implementation-contract.test.mjs
  - scripts/lib/implementation-receipt.test.mjs
  - scripts/lib/assurance-domain-typed.test.mjs
  - docs/evals/implementation-contracts.md
  - docs/evals/implementation-receipts.md
  - docs/evals/implementation-schema-parity.md
depends_on: []
blocks: []
files:
  - docs/specs/active/SPEC-0230-implementation-contracts-schemas-and-strict-type-parity.md
  - contracts/implementation/implementation-contract.schema.json
  - contracts/implementation/implementation-receipt.schema.json
  - contracts/implementation/README.md
  - src/capabilities/evidence/implementation-contract.ts
  - scripts/lib/implementation-contract.mjs
  - scripts/lib/spec-contract-typed.test.mjs
  - src/capabilities/evidence/implementation-receipt.ts
  - src/capabilities/evidence/implementation-contracts.test.ts
  - scripts/lib/implementation-contract-typed.test.mjs
  - scripts/lib/fixtures/implementation-schema-parity.json
  - scripts/lib/implementation-schema-parity.test.mjs
  - docs/evals/implementation-schema-parity.md
  - docs/architecture.md
  - docs/diagrams/README.md
tests:
  - node --test scripts/lib/implementation-schema-parity.test.mjs
  - node --test scripts/lib/implementation-contract-typed.test.mjs
  - node --test src/capabilities/evidence/implementation-contracts.test.ts
  - node --test scripts/lib/implementation-contract.test.mjs
  - node --test scripts/lib/implementation-receipt.test.mjs
  - node --test scripts/lib/assurance-domain-typed.test.mjs
  - node --test scripts/lib/spec-contract-typed.test.mjs
  - node --test scripts/lib/cli.test.mjs
  - node --test scripts/lib/evidence-vertical-journey.test.mjs
  - node --test scripts/lib/release-archive.test.mjs
  - node --test scripts/lib/review-schema-parity.test.mjs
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
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0230-implementation-contracts-schemas-and-strict-type-parity.md --base HEAD~1
---

# SPEC-0230: ImplementationContract and ImplementationReceipt schemas and strict-TypeScript parity

> **V2.33.0 F4 Implementation schema/strict-type slice under `ADR-0017` and
> `ADR-0016`.** Publish versioned JSON Schema 2020-12 files for
> `ImplementationContract` and `ImplementationReceipt`, extract the pure
> implementation-contract validator into strict TypeScript behind the
> unchanged compatibility wrapper with matching exported types, export
> type-only receipt artifact types from the existing strict TypeScript owner,
> and add captured differential and schema parity tests and evidence. Keep
> prompt/stage Markdown authoritative, keep projection/result envelopes
> runtime-owned, and leave `ReviewGateDecision`, frozen fixtures, E3, runtime
> behavior, CLI, dependencies and authority unchanged.

## Purpose

`ADR-0017` retain F1/F2, deliver F3 in `SPEC-0229`, and queue F4
ImplementationContract/ImplementationReceipt next for versioned JSON Schema
2020-12 artifacts plus exported strict TypeScript types and differential/golden
parity. The implementation capability already validates prompts into a contract
(`projectImplementationContract` in a pure `.mjs` module) and validates receipts
against observed context (`projectImplementationReceipt` in strict TypeScript),
with 17 and 56 frozen fixture cases; no published schema, no strict TypeScript
owner for the contract module, and no exported input artifact type for the
receipt exist. This slice publishes the two structural schemas, migrates the
pure contract module behind its unchanged wrapper with exported types, adds
type-only receipt artifact types, and proves schema/runtime/extraction parity
model-free. Prompt and stage Markdown/frontmatter remain authoritative; no
behavior, CLI, dependency, version, fixture or authority changes occur.

## User Outcome

A consumer can validate `ImplementationContract` and `ImplementationReceipt`
JSON against two versioned `1.0.0` JSON Schema 2020-12 files, import matching
strict TypeScript artifact types from the typed owners, and rely on
model-free parity tests proving all 17 frozen contract fixture projections and
all 56 frozen receipt fixture cases agree with the runtime, structural
negatives fail both schema and runtime, documented semantic boundaries stay
schema-valid/runtime-invalid with exact codes, the contract extraction
preserves every export/output/digest/throw, frozen fixtures/E3/prompt artifacts
stay byte-identical and the architecture dependency counts are truthfully
synced. Documentation/evidence records exact commands, results, ownership,
compatibility rules and honest limits; no runtime dependency, schema-tooling
adoption or new schema family is introduced.

## Scope

- The implementation MUST publish versioned JSON Schema 2020-12 files
  `contracts/implementation/implementation-contract.schema.json` and
  `contracts/implementation/implementation-receipt.schema.json` with `$id`
  values `https://peritia.dev/contracts/implementation/1.0.0/<file>`,
  root `$ref` definitions `ImplementationContract`/`ImplementationReceipt`, and
  `schema_version` constraint `"1.0.0"`.
- The implementation MUST derive the `ImplementationContract` schema from the
  actual `projectImplementationContract` projection shape: closed objects at
  every emitted level, exact required fields (`schema_version`, `producer`,
  `spec`, `prompt`, `reasons`, `items`, `obligations`, `criteria`,
  `read_dependencies`, `write_targets`, `exceptions`, `semantic_equivalence`,
  `contract_sha`), exact producer/version constants, digest patterns
  (`^[a-f0-9]{64}$` for `contract_sha`; `^sha256:[a-f0-9]{64}$` for
  `spec.digest`/`prompt.body_digest`/`criteria[].text_digest`), `MODALITIES`
  and `REASONS_SECTIONS` enums and `EXCEPTIONS` exception-kind enum only where
  the projection applies them (`obligations[].modality` and nullable
  `items[].modality`, `items[].section` for the eight REASONS sections,
  exception `kind`), while `reasons.sections` is an
  array of arbitrary heading strings (it may include `Source Spec`, has no
  enum or `minItems`, and may be empty) and `obligations[].source.section` is
  an arbitrary spec heading string, `semantic_equivalence` `const: "unknown"`,
  structural discrimination of `path` versus `constraint` items (`oneOf` or
  equivalent) with path direction `read|write` and constraint classification
  `required|suggested|null`, nullable `origin`/modality/classification where
  the projection emits them, `spec.id` string-or-null (null when frontmatter
  `id` is missing or non-string) with no `minLength` so emitted empty strings
  remain accepted, positive integer `line`, and obligation `source`
  `{path, section, line}` with string `path` and positive integer `line`;
  contract path, free-text and origin fields are raw projected strings with no
  path-pattern or `minLength` rules that could reject emitted values such as
  empty strings, trailing-slash subtrees, globs or escaping paths, all
  contract arrays (including `items`, `obligations`, `criteria`,
  `read_dependencies`, `write_targets`, `exceptions`, `reasons.sections` and
  item `obligations`/`criteria`) allow empty arrays, and the schema MUST NOT
  invent output fields or constraints the projection does not guarantee.
- The implementation MUST derive the `ImplementationReceipt` schema from the
  actual receipt parser (`parseReceipt`) acceptance shape: closed root object
  (`additionalProperties: false`) rejecting unknown receipt fields like the
  runtime `malformed-receipt` finding, required root fields (`schema_version`,
  `producer`, `id`, `created_at`, `spec`, `prompt`, `contract`, `subject`,
  `changed_files`, `read_dependencies`, `criteria`, `obligations`,
  `exceptions`, `evidence`) and optional/nullable `chronology`, nested objects
  matching the runtime's actual strictness (the parser does not reject unknown
  nested keys, so do not impose unenforced closed nested objects that would
  create an undocumented schema-invalid/runtime-valid divergence), exact
  version/producer constants, non-empty strings (`minLength: 1`; whitespace
  trimming remains runtime-owned), digest patterns matching each parser path
  (raw lowercase `^sha256:[a-f0-9]{64}$` for `spec.digest`,
  `prompt.body_digest` and read-dependency digests; bare 64-hex
  case-normalized/trimmed `contract.digest` accepting uppercase/whitespace and
  rejecting a `sha256:` prefix as the parser does; for required `subject.base`
  — key must be present with a digest value or `null`, absent `base` is invalid
  — and required `subject.tree`, accept optional surrounding whitespace and
  case-insensitive `sha256:<64 hex>` patterns matching the parser's
  trim/lowercase normalization while rejecting bare hex, so lowercase-only
  patterns do not create schema-invalid/runtime-valid divergence),
  non-empty `changed_files` array of path strings, read-dependency objects,
  criteria with status enum matching `CRITERION_STATUSES` and required
  `evidence_refs` arrays of non-empty strings, obligations with disposition
  enum matching `OBLIGATION_DISPOSITIONS` and required `evidence_refs` plus
  optional `reason` not constrained more strictly than the runtime
  stringification, exceptions with kind enum matching `EXCEPTION_KINDS`,
  `authority` const `"human"`, non-empty `approved_by`/`reason` and optional
  `scope`/`covers` arrays, an open-object `evidence` array, and optional
  object/null `chronology` with optional boolean
  `test_first`/`red_before_implementation`; only `changed_files` requires
  `minItems: 1` and every other receipt array (`read_dependencies`, `criteria`,
  `obligations`, `exceptions`, `evidence`, `evidence_refs`, optional
  `scope`/`covers`) MUST allow empty arrays while string-array items are
  non-empty where the runtime uses `nonEmpty`; receipt path fields are
  structural strings only with no path patterns, so repository-path validation
  (`checkRepoPath`: empty/absolute/`..` → `path-escape` or
  `malformed-receipt`; trailing `/` or glob → `directory-or-glob-scope`)
  remains a runtime-owned boundary with the frozen
  `path-escape`/`directory-or-glob-scope` cases recorded as
  schema-valid/runtime-invalid path boundaries; runtime `String()` coercions
  that JSON Schema `type: string` cannot represent (for example non-string
  values stringified during parsing or digest comparison) MUST be documented
  as explicit schema-stricter coercion limits rather than claimed full
  acceptance-shape parity;
  timestamp fields MUST be structural strings only (`created_at`; no pattern or
  `format`) with `Date.parse` parseability explicitly runtime-owned, so
  unparseable timestamps are documented schema-valid/runtime-invalid boundary
  cases.
- The implementation MUST NOT duplicate evidence receipt definitions inside the
  receipt schema: `evidence` is structurally an array of open objects only, and
  embedded receipt structure remains owned by
  `contracts/evidence/evidence.schema.json` and the runtime evidence contract
  (`validateReceipt`/`evaluateGate`); document this boundary explicitly.
- The implementation MUST keep the four validation layers separate in schema
  `$comment`s and documentation and enumerate runtime-owned semantic/contextual
  boundaries (timestamp parseability, whitespace-only strings and duplicate
  normalized paths, digest normalization/bindings, exact changed files and
  write targets, read-dependency snapshots, criteria/obligation disposition,
  relevance and coverage rules, authorized exception/waiver authority,
  evidence/gate evaluation, observed runs/oracle/inputs, chronology and
  transcript claims, self-asserted success and digest mismatch rules; schema
  validity never implies output-only projection labels
  `quality_claim: "not_claimed"` or `semantic_equivalence: "unknown"`, which
  are not input receipt fields (the closed receipt root rejects them as
  unknown); any schema/runtime normalization edge covered by tests MUST be
  proven free of undocumented schema-invalid/runtime-valid divergence.
  Projection/findings result envelopes, `CanonicalImplementationReceipt` and
  `ImplementationReceiptProjection` remain strict-TypeScript/runtime contracts,
  not new schemas.
- The implementation MUST extract the pure `scripts/lib/implementation-contract.mjs`
  implementation into `src/capabilities/evidence/implementation-contract.ts`
  as strict Node 24 native erasable TypeScript importing only `node:crypto`,
  the pure typed `canonical` helper in `./contract.ts`, `projectSpecContract`
  from `../spec/contract.ts` and the kernel markdown helpers in
  `../../kernel/contracts/markdown.ts`; it MUST export type-only
  `ImplementationContract` and nested artifact types matching the schema, keep
  zero effects/cycles, and turn `scripts/lib/implementation-contract.mjs` into
  a thin compatibility re-export preserving every existing export name
  (`SCHEMA_VERSION`, `PRODUCER`, `EXCEPTIONS`, `REASONS_SECTIONS`, `MODALITIES`,
  `projectImplementationContract`, `validateImplementationPrompt` alias
  identity, `stampContractSha`, `renderImplementationContract`), runtime
  value/identity, findings, throws, digests, rendering, stamping and CLI
  behavior without changing `scripts/implementation-contract.mjs`,
  `scripts/lib/implementation-contract.test.mjs` or any consumer; because
  `scripts/lib/spec-contract-typed.test.mjs` pins the pre-extraction SHA-256
  of `scripts/lib/implementation-contract.mjs` in its frozen-hash table, the
  implementation MUST update only that one hash entry to the new
  compatibility-wrapper digest while keeping every other entry, captured
  oracle, consumer-compatibility assertion and test behavior unchanged
  (historical `docs/evals/spec-contract-migration-pilot.md` stays untouched
  and the new wrapper digest is recorded in the new evidence page); the new
  strict TypeScript owner, additive receipt types and typed contract test MUST
  avoid forbidden `any`/`as`/non-null assertion/`@ts-ignore`/`@ts-expect-error`
  tokens even in comments.
- The implementation MUST export type-only `ImplementationReceipt` and nested
  artifact types matching the receipt schema from
  `src/capabilities/evidence/implementation-receipt.ts`, with no new runtime
  export key, no new import specifier, no behavior change and no forbidden
  token; existing exact export/import assertions and all test files other than
  the sanctioned `scripts/lib/spec-contract-typed.test.mjs` hash entry MUST
  remain unchanged and green.
- The implementation MUST add `scripts/lib/implementation-contract-typed.test.mjs`
  with a captured pre-extraction oracle from the base implementation covering
  all 17 frozen contract fixture cases (full projected contracts, findings/ok
  results, canonical digests, rendered output and stamp behavior) plus targeted
  malformed/edge differential inputs and native throws; it MUST assert the
  wrapper and typed owner produce identical results, exact export keys and
  alias identity, allowed imports, purity, forbidden-token absence, frozen
  fixture/test hashes unchanged apart from the sanctioned
  `scripts/lib/spec-contract-typed.test.mjs` wrapper-hash entry, drift/
  non-vacuity negative control and no new runtime dependency.
- The implementation MUST add
  `scripts/lib/fixtures/implementation-schema-parity.json` (placed under the
  excluded `fixtures/` tree so it does not enter the runtime release archive)
  with a versioned deterministic focused case set and
  `scripts/lib/implementation-schema-parity.test.mjs` with a model-free
  test-only fail-closed JSON Schema reader (no new dependency, no unsupported
  keyword silently ignored, no external `$ref`) proving: all 17 frozen contract
  fixture projections are schema-valid while runtime expected results/codes
  match; every one of the 56 frozen receipt fixture cases is recorded from
  verification as schema-valid/runtime-valid, schema-valid/runtime-invalid, or
  both-invalid structural negative with expected runtime results/codes and
  boundary labels (both-invalid fixtures include non-object receipts, missing
  required root/nested fields, invalid exception kind/authority such as the
  frozen `unauthorized-exception` case, and other mandated const/enum
  violations; `path-escape`/`directory-or-glob-scope` stay
  schema-valid/runtime-invalid path boundaries; all other semantic cases match
  documented boundaries) plus empty-array positive cases for
  `read_dependencies`/`evidence_refs`/`criteria`/`obligations`/`exceptions`/
  `evidence`/`scope`/`covers`; targeted contract schema structural negatives
  (unknown/missing fields, wrong versions/producers/types/enums/digest
  patterns, empty/invalid item shapes, bad path/constraint item
  discrimination) are rejected by the schema reader, and targeted receipt
  structural negatives (unknown root fields, missing required root/nested
  fields, wrong versions/producers/types/enums/digest patterns, empty
  `changed_files`, invalid chronology, non-object evidence entries) fail both
  schema and runtime; documented semantic-only boundaries (unparseable
  `created_at`, whitespace-only ids, duplicate normalized changed files,
  digest normalization/binding/scope/subject/read dependency/evidence/gate/
  exception/chronology/disposition/coverage failures) are
  schema-valid/runtime-invalid with exact runtime codes; digest normalization
  edges (uppercase/whitespace `subject.tree`/`subject.base` and
  `contract.digest`, bare-hex subject digests, `sha256:`-prefixed
  `contract.digest`) match the parser; required schema ids/versions/closed
  rules/enums include the runtime constants `SCHEMA_VERSION`, producer names,
  `EXCEPTIONS`/`EXCEPTION_KINDS`, `MODALITIES`, `REASONS_SECTIONS`,
  `CRITERION_STATUSES` and `OBLIGATION_DISPOSITIONS`; a deliberate schema
  mutation fails a negative control; frozen fixture/E3/review-fixture/locked
  test hashes other than the sanctioned `spec-contract-typed.test.mjs` edit
  remain unchanged; package dependency map is unchanged and no schema-validator
  import was added; and prompt/stage artifacts are not rewritten or
  backfilled.
- The implementation MUST add
  `src/capabilities/evidence/implementation-contracts.test.ts` strict-TS
  compile/runtime checks constructing representative typed
  `ImplementationContract` and `ImplementationReceipt` values with `satisfies`
  (asserting projected contract output is assignable to `ImplementationContract`
  and exercising `projectImplementationContract`/`renderImplementationContract`;
  validating representative typed receipts through `projectImplementationReceipt`),
  with non-trivial type-level equality assertions for exact declared
  required/optional key sets and enum/type unions against runtime constants
  (noting that runtime-tolerated extra keys in open nested receipt objects are
  not expressed in the authored TypeScript structural type); it MUST pass strict `tsc`, `lint:code` with zero new
  diagnostics and no baseline change, and construct values with
  `satisfies`/type-level assertions rather than casts.
- The implementation MUST add `contracts/implementation/README.md` documenting
  both schemas, exact `$id`/version/unknown-field rules and nesting strictness
  (closed contract objects; closed receipt root with nested receipt objects
  left open where the parser ignores unknown keys), structural-versus-semantic/contextual/policy ownership and limits,
  handwritten-not-generated types (type-only imports from the `.ts` owners; the
  `.mjs` wrappers cannot re-export erased types), receipt/schema compatibility
  rules, explicit runtime-`String()` coercion limits, embedded evidence ownership, no prompt/stage schema (Markdown/frontmatter
  authoritative; heterogeneous historical prompts not backfilled), no
  projection/result-envelope schema and no `ReviewGateDecision` change; and it
  MUST record exact model-free commands, results, counts, file/fixture hashes,
  parity matrix, host/tool versions, the new `implementation-contract.mjs`
  wrapper hash, the sanctioned `spec-contract-typed.test.mjs` hash-entry
  update, release-archive effect and honest limits in
  `docs/evals/implementation-schema-parity.md`.
- The implementation MUST sync `docs/architecture.md` and
  `docs/diagrams/README.md` D3/D8 collapsed counts, accessible text, typed
  capability list and provenance/registry rows to the actual
  `npm run --silent boundaries` observed module/dependency counts for the new
  typed owner and compatibility wrapper, without inventing graph counts,
  removing the existing allowlisted debt edge, or presenting proposed
  migrations as shipped.
- The implementation MUST NOT change runtime validator/CLI/receipt projection
  behavior, schema version, frozen 17/56 contract/receipt fixtures, the 13
  frozen review fixtures or E3 corpus, historical prompt frontmatter, policy,
  authority, ownership or trust; MUST NOT add a runtime/schema dependency,
  package/lockfile/CI edit, generated types or build/bundler step, schema-tooling
  adoption, prompt/stage or `ReviewGateDecision` schema, wrapper retirement or
  debt removal, or any file outside the fifteen declared files (the new
  parity fixture and new tests/docs/schemas and the sanctioned one-line
  `spec-contract-typed.test.mjs` wrapper-hash update are allowed); and MUST update this
  spec's Results and `status: implemented` only after all declared gates pass
  in the worktree.

## Non-Goals

- No runtime/CLI/validator/receipt/gate/collector behavior or output change,
  schema version bump, fixture rewrite/rehash, E3 edit, review fixture edit,
  prompt frontmatter rewrite/backfill, new code dependency, package/lockfile
  change, generated types/build step, schema-validator import or #108 schema
  tooling adoption.
- No prompt/stage artifact schema, no `ReviewGateDecision` schema, no
  projection/findings result-envelope or `CanonicalImplementationReceipt`
  schema, no duplicated evidence receipt schema, no F5–F7 Tier 2 schema work,
  no new public CLI verb/schema family, no wrapper retirement or debt removal,
  no implementation-receipt evaluator extraction or dependency inversion.
- No new policy/authority/trust/merge/approval uplift, no APSD repository
  change/interchange fields/conformance claim, no paid/model/network draw and no
  tag/publication.

## Acceptance Criteria

1. `contracts/implementation/implementation-contract.schema.json` and
   `implementation-receipt.schema.json` exist as versioned 1.0.0 JSON Schema
   2020-12 contracts with exact `$id`s, structural rules matching the existing
   projection/parser behavior (closed contract objects; closed receipt root
   with nested receipt objects open where the parser ignores unknown keys),
   array/empty bounds and digest normalization matching runtime, explicit
   coercion limits, no duplicated evidence-receipt schema and documented
   structural versus semantic/contextual/policy boundaries.
2. `src/capabilities/evidence/implementation-contract.ts` is a strict pure TS
   owner exporting `ImplementationContract` artifact types behind the unchanged
   nine-export compatibility wrapper preserving behavior/digests/throws/CLI;
   `src/capabilities/evidence/implementation-receipt.ts` exports type-only
   `ImplementationReceipt` artifact types with zero runtime/import/behavior
   change; new `src/capabilities/evidence/implementation-contracts.test.ts`
   compiles under strict tsc and constructs/projects/renders/validates
   representative typed artifacts through existing owners with exact
   key-set/enum assertions and no forbidden tokens or lint baseline change.
3. `scripts/lib/implementation-contract-typed.test.mjs` proves wrapper/typed
   extraction equivalence against the captured pre-extraction oracle for all 17
   frozen contract cases plus malformed/edge inputs; `scripts/lib/fixtures/implementation-schema-parity.json`,
   `scripts/lib/implementation-schema-parity.test.mjs` prove all 17 frozen
   contract projections are schema-valid with matching runtime expected
   results/codes and all 56 frozen receipt cases match recorded
   schema/runtime classifications and exact codes (structural receipt negatives
   fail both including missing required fields and invalid exception
   kind/authority such as `unauthorized-exception`, path-escape/
   directory-or-glob-scope remain runtime-only path boundaries, semantic
   boundaries are schema-valid/runtime-invalid including timestamp parseability,
   whitespace ids, empty-array positives and digest normalization/duplicate/
   binding/scope/evidence/gate/exception/chronology/disposition boundaries),
   targeted contract schema negatives are rejected,
   mutation negative control, fail-closed reader on unsupported keywords/
   external refs, schema ids/enums/required fields include runtime constants,
   frozen fixture/E3/review-fixture/locked-test hashes other than the sanctioned
   `spec-contract-typed.test.mjs` wrapper-hash update remain unchanged, package
   map is unchanged and no validator import is added; prompt/stage artifacts
   stay unmodified.
4. `contracts/implementation/README.md` and
   `docs/evals/implementation-schema-parity.md` record schema/type ownership,
   compatibility/unknown-field/version/nesting rules, validation-layer
   boundaries, handwritten-types limit, embedded evidence/no prompt schema/
   projection envelope/ReviewGateDecision deferrals, release-archive effect,
   exact model-free commands/results/counts/hashes/limits and no unobserved
   external/conformance/speedup claims; `docs/architecture.md` and
   `docs/diagrams/README.md` D3/D8 counts, lists, accessible text and registry
   provenance match the measured boundary graph for the typed owner/wrapper.
5. Only the fifteen declared files change (including only the sanctioned
   wrapper-hash entry update in `scripts/lib/spec-contract-typed.test.mjs`);
   no runtime/CLI/validator behavior, schema version, frozen
   fixture/E3/review-fixture, prompt rewrite/backfill,
   dependency/package/lock/CI/policy/authority/history edit, schema-tooling
   adoption or paid/model/network draw occurs; all declared gates pass,
   spec-check holds and this spec carries updated Results and
   `status: implemented`.

## Open Questions

None.

## Accepted Risks

None.

## Prompt Notes

- Requirements: Publish JSON Schema 2020-12 for ImplementationContract and
  ImplementationReceipt under contracts/implementation with exact ids/version,
  runtime-matching structural rules and clear structural/semantic boundaries;
  extract the pure implementation-contract validator into strict TS behind the
  unchanged 9-export wrapper with exported contract types; export type-only
  receipt artifact types from the existing TS owner; add captured differential
  extraction tests against all 17 frozen contract cases plus edge/malformed
  inputs; add schema parity fixture/test-only fail-closed reader covering all
  17/56 frozen fixtures and structural/semantic boundaries; add strict typed
  test; update contracts README/evidence and D3/D8 architecture sync; no
  behavior/dependency/schema-tooling/fixture/E3/prompt rewrite.
- Entities: ImplementationContract artifact, ImplementationReceipt input
  artifact, ImplementationReceiptProjection/CanonicalImplementationReceipt
  runtime result (not schema-owned), ImplementationContract type,
  ImplementationReceipt type, schema_version 1.0.0, producer names, digest
  patterns/normalization edges, path versus constraint items, obligations/
  criteria/exceptions/evidence/chronology, structural negatives, semantic
  boundaries, frozen 17/56 fixtures, frozen 13 review fixtures/E3,
  compatibility wrapper, D3/D8 dependency counts.
- Approach: Read the existing projection/parser implementations and frozen
  fixtures; record structural rules versus runtime-normalized/semantic rules
  field by field; capture the pre-extraction contract oracle from the base
  implementation; extract the pure module to strict TS behind the wrapper;
  add type-only declarations; write schemas/README/type tests; write
  differential and schema parity fixtures/tests with a fail-closed test-only
  reader; update only the sanctioned wrapper-hash entry in
  `scripts/lib/spec-contract-typed.test.mjs`; run all declared gates; sync
  D3/D8 counts from actual boundaries; record evidence/Results/status; commit
  locally without push.
- Structure: `contracts/implementation/{implementation-contract.schema.json,
  implementation-receipt.schema.json,README.md}`,
  `src/capabilities/evidence/{implementation-contract.ts,implementation-receipt.ts,implementation-contracts.test.ts}`,
  `scripts/lib/{implementation-contract.mjs,spec-contract-typed.test.mjs,implementation-contract-typed.test.mjs,implementation-schema-parity.test.mjs}`,
  `scripts/lib/fixtures/implementation-schema-parity.json`,
  `docs/evals/implementation-schema-parity.md`, `docs/architecture.md`,
  `docs/diagrams/README.md`, this spec.
- Operations: Step 1 record hashes of frozen contract/receipt fixtures, review
  fixtures/E3, prompt corpus and affected existing tests; capture
  pre-extraction outputs/digests/throws/render/stamp oracle for all 17 frozen
  cases and targeted malformed/edge inputs. Step 2 extract
  `implementation-contract.mjs` into strict TS behind a thin re-export wrapper,
  add type-only types to it and `implementation-receipt.ts`. Step 3 write both
  schemas with `$comment` boundary notes and README. Step 4 write typed test,
  differential extraction test, parity fixture/test-only fail-closed reader
  covering 17/56 frozen fixtures, structural negatives, semantic boundaries,
  normalization edges, mutation negative control and frozen/package/hash
  checks. Step 5 run boundaries and sync D3/D8 docs; write evidence;
  run every declared gate; update Results/status; commit locally without push.
- Norms: Model-free, deterministic, strict Node 24 erasable TypeScript, no
  `any`/casts/non-null/ts-ignore/ts-expect-error tokens even in comments, no
  new dependency/generated types/build step, truthful counts/hashes/limits,
  closed-root schema with runtime-matching nested strictness, no silent
  rehash or historical rewrite, no unobserved claims.
- Safeguards: Never edit outside the fifteen declared files; never alter
  frozen fixtures/E3/review fixtures/prompt artifacts/existing locked tests
  other than the sanctioned `spec-contract-typed.test.mjs` wrapper-hash entry;
  never add a runtime schema validator/dependency, schema-tooling adoption,
  behavior/CLI/authority/policy/package/CI change or prompt/stage/ReviewGateDecision
  schema; never invent graph counts or claim schema structural validity
  implies semantic equivalence/quality; stop and report a blocker rather than
  bypassing constraints.
- Tests: Schema ids/version/closed contract and receipt-root/nested runtime
  strictness/required/enums/patterns/item discrimination/empty-array bounds;
  17 frozen contract fixture projections schema-valid and runtime expected
  results/codes; 56 frozen receipt fixtures verified schema/runtime
  classifications and exact code labels (structural receipt negatives fail
  both including missing fields and invalid exception kind/authority such as
  `unauthorized-exception`; path-escape/directory-or-glob-scope are
  runtime-only path boundaries;
  semantic/normalization boundaries schema-valid/runtime-invalid with exact
  codes including unparseable timestamps, whitespace ids, empty arrays on
  allowed fields, duplicate normalized paths and digest normalization/prefix
  edges); targeted contract schema negatives; mutation negative control;
  fail-closed reader on unsupported keywords/external refs; frozen
  fixture/E3/review/locked-test hashes with the sanctioned
  `spec-contract-typed.test.mjs` wrapper-hash update recorded; package map/no
  validator import; typed contract and receipt compile/projection/render/
  validation/key-set/enum assertions; extraction differential oracle across 17
  cases and malformed/edge inputs; wrapper/typed export/alias identity/purity/
  forbidden-token/drift checks; architecture D3/D8 count sync; focused/full
  suites, typecheck, lint:code zero new, boundaries, release:check,
  docs-assurance, catalog, evidence, validate-skills, selftest, spec-check.

## Results

Implemented within exactly the fifteen declared files; no runtime/CLI/validator/
receipt projection behavior change, schema version bump, dependency/package/
lockfile/CI/policy/authority edit, frozen fixture/E3/review-fixture/prompt
rewrite, generated types/build step or `ReviewGateDecision`/projection-envelope
schema occurred.

- **Published schemas:** `contracts/implementation/implementation-contract.schema.json`
  (`$id` `https://peritia.dev/contracts/implementation/1.0.0/implementation-contract.schema.json`)
  and `implementation-receipt.schema.json` are handwritten JSON Schema 2020-12
  with `schema_version` `const` `"1.0.0"`, exact root required fields,
  closed contract objects, a closed receipt root with nested receipt objects
  left open where `parseReceipt` ignores unknown keys, `MODALITIES`/
  `REASONS_SECTIONS`/`EXCEPTIONS`/`CRITERION_STATUSES`/`OBLIGATION_DISPOSITIONS`
  enums only where applied, raw/trimmed digest patterns matching each parser
  path, empty-array bounds (only `changed_files` `minItems: 1`),
  structural path/constraint item discrimination, nullable/raw contract fields,
  structural path/`created_at` runtime-owned boundaries, documented `String()`
  coercion limits, unconstrained obligation `reason`, open-object `evidence`
  array without duplicated evidence receipt schema, and root `$comment`
  structural/semantic/contextual/policy layer separation and limits.
  `contracts/implementation/README.md` documents schemas, ids/version/unknown
  field/nesting rules, handwritten-not-generated types and type-only imports,
  coercion/path/timestamp/embedded-evidence limits, no prompt/stage or
  projection/`ReviewGateDecision` schema, and release archive effect.
- **Strict TypeScript extraction and types:** `src/capabilities/evidence/implementation-contract.ts`
  is the pure typed owner (imports only `node:crypto`, `./contract.ts`,
  `../spec/contract.ts`, `../../kernel/contracts/markdown.ts`) exporting
  type-only `ImplementationContract` and nested artifact types; it preserves
  every projection, finding, digest, rendered output, stamp and native throw
  behind the unchanged thin nine-export
  `scripts/lib/implementation-contract.mjs` compatibility wrapper (new wrapper
  SHA-256 `889ed010f8141b6de4f76aee84dc9695f02cb06d38c42c4bf5a2b94f494c35e8`,
  alias identity and export keys preserved). `src/capabilities/evidence/implementation-receipt.ts`
  adds type-only `ImplementationReceipt` and nested artifact types with no new
  runtime export key, import or behavior change. The one sanctioned
  `scripts/lib/spec-contract-typed.test.mjs` frozen-hash entry changed from
  `2bceb1ec...` to the new wrapper digest (`889ed010...`), all other entries and
  historical `docs/evals/spec-contract-migration-pilot.md` unchanged.
- **Typed and differential tests:** `src/capabilities/evidence/implementation-contracts.test.ts`
  (2 pass) constructs representative typed contract/receipt artifacts with
  `satisfies`, projects/renders the contract and validates a typed receipt
  through the owner, with exact key-set/enum type assertions. New
  `scripts/lib/implementation-contract-typed.test.mjs` (6 pass) compares the
  wrapper and typed owner against the captured pre-extraction base oracle over
  all 17 frozen contract fixture cases, 18 malformed/edge inputs and 5 native
  throws, plus export/alias identity, allowed imports, purity, forbidden-token
  absence, frozen hashes and drift negative control.
- **Schema parity:** new excluded fixture
  `scripts/lib/fixtures/implementation-schema-parity.json` records all 17
  contract projections (17 schema-valid, 4 `ok: true`/13 `ok: false` with
  matching runtime codes), all 56 frozen receipt cases (**8**
  schema-valid/runtime-valid, **44** schema-valid/runtime-invalid, **4**
  both-invalid; boundaries **12** structural, **42** semantic, **2** path:
  `path-escape`/`directory-or-glob-scope`; both-invalid includes non-object,
  missing root fields and `unauthorized-exception`) and 61 focused cases:
  27 contract schema positives/negatives plus 34 receipt structural, semantic,
  path, normalization and empty-array cases (including 2 documented `String()`
  coercion-limit cases inside those 34 receipt cases).
  `scripts/lib/implementation-schema-parity.test.mjs` (8 pass) uses a
  test-only fail-closed JSON Schema reader with no dependency, verifies schema
  metadata/ids/closed rules/enums/patterns/limits, frozen fixture/E3/review
  fixture/locked-test/prompt hashes, package dependency map/no validator
  import, mutation non-vacuity and fail-closed unsupported keyword/external
  `$ref` behavior.
- **Evidence and architecture sync:** `docs/evals/implementation-schema-parity.md`
  records exact pinned inputs, host/tool versions, file/fixture hashes, wrapper
  and sanctioned hash-update details, verified 17/56/61 classification counts,
  commands/results, release archive effect and honest limits.
  `docs/architecture.md` and `docs/diagrams/README.md` D3/D8 counts, typed
  capability lists, accessible text and provenance/registry rows are synced to
  measured `boundaries` output: **187 modules, 596 dependencies, 0 violations**
  (178 repository modules incl. 37 capabilities + 8 built-ins + 1 `commander`);
  existing allowlisted debt edges remain and proposed migrations stay proposed.

Model-free gates observed in this worktree (Node `v24.22.3`, npm `11.19.1`, Git
`2.56.1`, TypeScript `7.0.2`, Darwin 27.2.0 arm64; base `5b762c3`):
`implementation-schema-parity` 8 pass, `implementation-contract-typed` 6 pass,
typed `implementation-contracts` 2 pass, `implementation-contract` 7 pass,
`implementation-receipt` 9 pass, `assurance-domain-typed` 7 pass,
`spec-contract-typed` 11 pass, `cli` 33 pass, `evidence-vertical-journey` 4 pass,
`release-archive` 16 pass, `review-schema-parity` 7 pass, typed
`src/**/*.test.ts` 15 pass, `scripts/lib/*.test.mjs` 843 pass; `typecheck` exit
0; `lint:code` exit 0 (85 baseline findings across 58 files, 0 new, 0 stale);
`boundaries` exit 0 (187 modules, 596 dependencies, 0 violations);
`release:check` exit 0 (consumer smoke checks 17); `check-docs-assurance` exit 0
(7 docs, 2 SVG, 7 Mermaid, 3 advisory links, 0/0); `check-catalog` exit 0
(20 checks, 4 profiles, 8 intentional differences); `check-evidence` exit 0
(6 docs, 0/0); `validate-skills --root skills` exit 0 (18 SKILL.md, all clear);
`selftest` exit 0 (eval check 137 cases/135 runnable/2 manual/135 staged;
eval-lab 575; lib 843; bootstrap 90; staleness 7; rust-luminary 4; typed 15;
sensor parity 2/2); `git diff --check` exit 0; `spec-check` against base
`5b762c3` holds. No model/network/paid call was made.
