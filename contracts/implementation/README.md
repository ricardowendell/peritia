# Implementation contracts: schemas and strict TypeScript types (v1.0.0)

Versioned JSON Schema 2020-12 files publish the structural shape of the
`ImplementationContract` and `ImplementationReceipt` artifacts (`SPEC-0230`,
`ADR-0017` F4), with handwritten strict TypeScript artifact types in the typed
owners and model-free parity evidence in
[`docs/evals/implementation-schema-parity.md`](../../docs/evals/implementation-schema-parity.md).
They add no runtime schema dependency, generated types, build step or behavior
change; prompt/REASONS Markdown and frontmatter remain authoritative.

## Schema files

| Schema | `$id` | Root `$ref` |
| --- | --- | --- |
| [`implementation-contract.schema.json`](implementation-contract.schema.json) | `https://peritia.dev/contracts/implementation/1.0.0/implementation-contract.schema.json` | `#/$defs/ImplementationContract` |
| [`implementation-receipt.schema.json`](implementation-receipt.schema.json) | `https://peritia.dev/contracts/implementation/1.0.0/implementation-receipt.schema.json` | `#/$defs/ImplementationReceipt` |

Both pin `schema_version` with `const: "1.0.0"` and the producer names
(`implementation-contract`, `implementation-receipt`) with producer version
`1.0.0`. The files are handwritten, not generated: drift is guarded by parity
tests, not by a generator or build step.

### `ImplementationContract`

The schema derives from the actual projection shape of
`projectImplementationContract` in
[`src/capabilities/evidence/implementation-contract.ts`](../../src/capabilities/evidence/implementation-contract.ts).
Every emitted object level is closed (`additionalProperties: false`), root
required fields are exactly `schema_version`, `producer`, `spec`, `prompt`,
`reasons`, `items`, `obligations`, `criteria`, `read_dependencies`,
`write_targets`, `exceptions`, `semantic_equivalence` and `contract_sha`, and
no output field the projection does not guarantee is invented.

- `MODALITIES` and `REASONS_SECTIONS` enums and the `EXCEPTIONS` kind enum are
  applied only where the projection applies them: `obligations[].modality`,
  nullable `items[].modality`, `items[].section` (the eight REASONS sections)
  and exception `kind`. `reasons.sections` is an array of arbitrary heading
  strings (it can include `Source Spec`, has no enum or `minItems`, and may be
  empty); `obligations[].source.section` is an arbitrary spec heading string.
- Digests use `^[a-f0-9]{64}$` for `contract_sha` and
  `^sha256:[a-f0-9]{64}$` for `spec.digest`, `prompt.body_digest` and
  `criteria[].text_digest`. `semantic_equivalence` is always the constant
  `"unknown"`.
- `items` structurally discriminate path items (`type: "path"`, direction
  `read|write`) from constraint items (`type: "constraint"`, classification
  `required|suggested|null`) through a `anyOf` of mutually exclusive closed
  objects with `type` constants.
- `spec.id` is a string or `null` (null when frontmatter `id` is missing or
  non-string) with no `minLength`; `line` values are positive integers.
  Path, free-text and origin fields are raw projected strings with no path
  pattern or `minLength`, so emitted empty strings, escaping paths,
  trailing-slash subtrees or globs remain valid contract artifacts and are
  judged by runtime findings. All contract arrays allow empty arrays.

### `ImplementationReceipt`

The schema derives from the actual acceptance shape of `parseReceipt` in
[`src/capabilities/evidence/implementation-receipt.ts`](../../src/capabilities/evidence/implementation-receipt.ts).
The root object is closed (`additionalProperties: false`) and rejects unknown
receipt fields, including projection-only labels such as `quality_claim` and
`semantic_equivalence` (the runtime `malformed-receipt` finding). Required
root fields are exactly `schema_version`, `producer`, `id`, `created_at`,
`spec`, `prompt`, `contract`, `subject`, `changed_files`, `read_dependencies`,
`criteria`, `obligations`, `exceptions` and `evidence`; `chronology` is
optional and nullable.

Nested receipt objects (`producer`, `spec`, `prompt`, `contract`, `subject`,
`read_dependencies[]`, `criteria[]`, `obligations[]`, `exceptions[]`,
`chronology`) stay open because the parser does not reject unknown nested
keys. Do not impose unenforced closed nested objects that would create an
undocumented schema-invalid/runtime-valid divergence. Only `changed_files`
requires `minItems: 1`; every other receipt array (`read_dependencies`,
`criteria`, `obligations`, `exceptions`, `evidence`, `evidence_refs`, optional
`scope`/`covers`) allows empty arrays while string-array items are non-empty
where the runtime uses `nonEmpty`.

Digest patterns match each parser path exactly: raw lowercase
`^sha256:[a-f0-9]{64}$` for `spec.digest`, `prompt.body_digest` and
read-dependency digests; bare 64-hex case-insensitive/trimmed
`^\s*[0-9a-fA-F]{64}\s*$` for `contract.digest` (a `sha256:` prefix is
rejected); and case-insensitive/whitespace-tolerant
`sha256:<64 hex>` for both required `subject.tree` and required
`subject.base`, where `base` must be present with a digest or `null` (absent
`base` is invalid). Criteria use the `CRITERION_STATUSES` enum and
`evidence_refs` arrays of non-empty strings; obligations use the
`OBLIGATION_DISPOSITIONS` enum, required `evidence_refs` and an optional
`reason` left unconstrained because the runtime stringifies every present
value. Exceptions use the `EXCEPTION_KINDS` enum, `authority` const `"human"`,
non-empty `approved_by`/`reason` and optional `scope`/`covers` arrays.
`evidence` is an array of open objects only: embedded evidence receipt
structure remains owned by
[`contracts/evidence/evidence.schema.json`](../evidence/evidence.schema.json)
and the runtime evidence contract (`validateReceipt`/`evaluateGate`) and is not
duplicated here.

### Coercion and boundary limits (schema stricter than runtime)

JSON Schema `type: "string"` cannot represent runtime `String()` coercion.
`parseReceipt` stringifies values during parsing and digest comparison; for
example a single-string array for `contract.digest` or a numeric
`changed_files` entry is accepted by `normalizeDigest`/`checkRepoPath` after
`String()` conversion while this schema rejects it. Those are explicit
schema-stricter coercion limits, not full acceptance-shape parity, and are
recorded as documented focused cases in the parity evidence.

Receipt path fields are structural strings only with no path patterns:
repository-path validation (`checkRepoPath`: empty/absolute/`..` → `path-escape`
or `malformed-receipt`; trailing `/` or glob → `directory-or-glob-scope`)
remains runtime-owned, with `path-escape`/`directory-or-glob-scope` frozen
cases recorded as schema-valid/runtime-invalid path boundaries. `created_at`
is a structural string with no pattern or `format`; `Date.parse` parseability
is runtime-owned, so unparseable timestamps are schema-valid/runtime-invalid
semantic boundaries. Whitespace-only strings and duplicate normalized changed
files are likewise schema-valid/runtime-invalid boundaries.

## Validation layers

- **Structural (schema and runtime shape):** closed contract objects; closed
  receipt root with open nested receipt objects; required/optional keys;
  constants and enums; digest patterns; non-empty strings where the runtime
  requires them; array `minItems` bounds; item path/constraint discrimination.
- **Semantic (runtime-owned):** `Date.parse` parseability, whitespace-only
  strings, duplicate normalized changed files, digest
  normalization/binding to spec/prompt/contract/subject, exact changed files
  versus write targets, read-dependency snapshots, criteria/obligation
  disposition, relevance and coverage rules, authorized exception/waiver
  authority, evidence/gate evaluation, observed runs/oracle/inputs, chronology
  and transcript claims, self-asserted success and digest mismatch rules.
- **Contextual:** trusted producers, caller-supplied observed subject/spec/
  prompt/changed files/read snapshot/runs/inputs/oracle/eligibility and
  protected handover; schema validity never establishes current facts or
  authority.
- **Policy:** assessment/gate decisions and approval remain runtime/caller
  owned; schema validity never grants trust, approval or merge authority and
  never implies semantic equivalence or `quality_claim: "not_claimed"`.
  Projection/findings result envelopes, `CanonicalImplementationReceipt` and
  `ImplementationReceiptProjection` remain runtime contracts, not new schemas.

## TypeScript types, wrappers and compatibility rules

The artifact types are handwritten and exported type-only:

- `ImplementationContract` plus nested `ImplementationContractSpec`,
  `ImplementationContractPrompt`, `ImplementationContractReasons`,
  `ImplementationContractPathItem`, `ImplementationContractConstraintItem`,
  `ImplementationContractItem`, `ImplementationContractSource`,
  `ImplementationContractObligation`, `ImplementationContractCriterion`,
  `ImplementationContractException`, `ImplementationModality`,
  `ImplementationExceptionKind`, `ImplementationFinding` and projection types
  from `src/capabilities/evidence/implementation-contract.ts`.
- `ImplementationReceipt` plus nested `ImplementationReceiptProducer`,
  `ImplementationReceiptSpec`, `ImplementationReceiptPrompt`,
  `ImplementationReceiptContract`, `ImplementationReceiptSubject`,
  `ImplementationReceiptReadDependency`, `ImplementationReceiptCriterion`,
  `ImplementationReceiptObligation`, `ImplementationReceiptException`,
  `ImplementationReceiptEmbeddedEvidence` and
  `ImplementationReceiptChronology` from
  `src/capabilities/evidence/implementation-receipt.ts`.

Import them with `import type` from those `.ts` owners. The compatibility
wrappers `scripts/lib/implementation-contract.mjs` and
`scripts/lib/implementation-receipt.mjs` re-export runtime values only and
cannot re-export erased types. The contract wrapper stays a thin nine-export
re-export (`SCHEMA_VERSION`, `PRODUCER`, `EXCEPTIONS`, `REASONS_SECTIONS`,
`MODALITIES`, `projectImplementationContract`, `validateImplementationPrompt`
alias identity, `stampContractSha`, `renderImplementationContract`) preserving
behavior, findings, throws, digests and CLI output. Extra keys tolerated by
the runtime in open nested receipt objects are not expressed in the authored
TypeScript structural type.

Compatibility rules: `schema_version` and producer versions are pinned to
`1.0.0`; structural changes require a new versioned schema file; unknown root
receipt fields stay rejected by both schema and runtime while unknown nested
fields stay runtime-tolerated; contract objects stay closed. Adding unknown
schema keywords, external `$ref`s, generated types, a schema-validator
dependency or an unrecorded closure/unclosed change is not allowed.

## Deferrals and release archive

No prompt or stage artifact schema is published: prompts/stages use
heterogeneous historical Markdown/frontmatter, remain authoritative and are
not rewritten or backfilled. No projection/result-envelope schema,
`CanonicalImplementationReceipt`/`ImplementationReceiptProjection` schema,
duplicated evidence receipt schema or `ReviewGateDecision` schema/change is
included. The schemas and this README ship through the `contracts` release
archive allowlist; the excluded parity fixture under `scripts/lib/fixtures/`
and the new tests (`*.test.*`) do not enter the archive. Model-free parity
tests in `scripts/lib/implementation-schema-parity.test.mjs` and
`scripts/lib/implementation-contract-typed.test.mjs` plus the typed checks in
`src/capabilities/evidence/implementation-contracts.test.ts` guard the
schemas, extraction and types.
