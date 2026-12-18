# Schema tooling and commodity library evaluation spike (SPEC-0178 / #108)

Status: **bounded spike decision record — unadopted proposal for human decision**.
Model-free, network-free at validation time, and read-only with respect to
repository dependencies, contracts, validators, fixtures, policy, CI and
history. Only the four declared spike files change.

- Base commit: `2e7d4b737a2d4f27daf74910b186446e0afc5928`
- Host: macOS (`darwin arm64`), Node `v24.22.3`, npm `11.19.1`
- Frozen fixtures/oracle: [`schema-tooling-fixtures.json`](schema-tooling-fixtures.json)
  (`fixture_version: 1.0.0`, file digest recorded in
  [`docs/evals/schema-tooling.md`](../../evals/schema-tooling.md))
- Commands, raw samples, measured results, failures and limits:
  [`docs/evals/schema-tooling.md`](../../evals/schema-tooling.md)
- Inventory baseline: [`schema-typing-inventory.md`](schema-typing-inventory.md)
  (`SPEC-0177`)

Nothing in this document adopts Ajv, TypeBox, json-schema-to-typescript,
canonicalize, TypeScript or any other dependency. Repository `package.json`,
`package-lock.json`, `node_modules`, contracts, validators, frozen fixtures,
tests, policy and CI were not modified. All candidate provisioning happened in
isolated temporary directories outside the repository, which were removed after
measurements were captured.

## 1. Purpose and hard constraints

The spike compares three approaches on frozen real contract fixtures and asks
whether a commodity schema/canonicalization dependency earns a place against the
current single JSON Schema + handwritten validators and zero runtime
dependencies:

- **Arm A (baseline/no-adopt):** existing 2020-12 `EvidenceReceipt` schema plus
  `scripts/lib/evidence-contract.mjs` and `scripts/lib/review-gate.mjs`
  handwritten validators and existing sorted-key canonical JSON/SHA-256.
- **Arm B (JSON Schema-first):** existing 2020-12 evidence schema plus a
  spike-authored review-subset 2020-12 schema as canonical structural source,
  generated TypeScript types via `json-schema-to-typescript`, and Ajv 2020-12
  strict validation with `ajv-formats`.
- **Arm C (TypeBox):** typed TypeBox schema definitions with inferred
  `Static` TypeScript types, emitted JSON Schema, and Ajv 2020-12 validation.

Hard constraints are mandatory filters; soft scores cannot override them:

1. **No regressions / no authority weakening:** parity against frozen oracles;
   schema validity never establishes trust, authority, provenance or approval;
   structural, cross-field semantic, contextual/trust and policy/authority layers
   stay distinct.
2. **No coercion/defaults/field removal:** closed objects, strict required
   fields, explicit `"unknown"`/`null`, fail-closed unsupported values.
3. **No hidden runtime network, remote schema fetch or dynamic code from
   untrusted input:** trusted local schemas only; no validation-time network;
   bounded inputs; strict dialect 2020-12.
4. **Preserve historical artifacts/digests:** no rehash, rewrite, migration or
   schema version bump; frozen review/evidence/E3 corpora remain unchanged.
5. **No repository package/dependency/config change:** isolated temp installs
   only; exact versions + lockfile integrity; public registry/no credentials;
   supply-chain, advisory, install-script and native-binary review.
6. **No adoption, tag, paid/model/network draw or policy/CI/hook change.**

Issue coordination constraints are documented in §8: `#109` (activation/recovery
safety), `#110` (clean public-fork/no-credential workflow), `#111` (threat
model), `#114` (diagram/link tooling boundary), `#116` (comparable measurement
protocol), `#71` (offline standalone consumer archive) and `#65` (dependency /
supply-chain provenance).

## 2. Frozen fixtures, oracle and protocol (F0)

The frozen fixture file defines, before candidate runs:

- **EvidenceReceipt (18 cases):** all 16 differential structural cases from
  `contracts/evidence/fixtures/schema-parity.json` (valid explicit digest/null
  base, absent base, second-precision timestamp, malformed timestamp, invalid
  calendar month/day, derived_grading missing/null/valid artifact, invalid
  `derived_from`, unknown receipt/subject/identity fields, duplicate predicate
  semantic boundary) plus both regrade/lineage cases (`valid-known-identity-
  regrade` and `unknown-execution-identity-regrade`). Each case embeds the exact
  receipt(s), oracle validity/codes/boundary and canonical receipt digest.
- **ReviewPacket/Findings/Verdict subset (13 cases):** frozen
  `contracts/review/fixtures/healthy-diff.json` plus adversarial variants
  derived from it covering nested required fields, nested unknown fields,
  finding/verdict enums, malformed digest, missing nested subject field,
  duplicate check-id (standard-schema-accepts/runtime-rejects uniqueness
  boundary), findings/verdict digest mismatches, scope violation, missing AC
  coverage and blocking finding + APPROVE. Expected structural validity,
  runtime validator result, gate decision/reason/disclosure codes and boundary
  are frozen per case.
- **Canonical JSON vectors (19 value vectors + 1 duplicate-key policy vector):**
  key-order permutations, UTF-16 key sort (é < emoji surrogate < U+E000), array
  order preservation, string escaping/controls, raw Unicode, negative zero,
  number serialization, non-finite NaN/Infinity, undefined object property and
  array element, lone surrogate, BigInt, top-level primitives/array, raw bytes
  vs canonical object, and duplicate JSON key policy. Each vector records exact
  existing canonical bytes/SHA-256, `canonicalize@5.1.0` JCS bytes/error,
  equality flag and independent-reference result/error.
- **Historical digest compatibility (17 vectors):** all 17 canonical
  string/SHA-256 vectors from `schema-parity.json` are embedded and verified
  unchanged; JCS equality is recorded per vector.
- **Independent reference:** the fixture file embeds an independent RFC 8785
  JCS subset implementation (UTF-16 key order, `JSON.stringify` string/number
  serialization, rejection of non-finite/lone-surrogate/undefined/BigInt) and
  duplicate-key scanner, with source SHA-256 hashes. It is not repository code.

**Protocol and stop/selection criteria:**

- Same host, Node version, npm version, base commit and fixture file across all
  arms (`#116`); only isolated temp workspace contents differ.
- Each arm validates the same frozen inputs with its own validator; parity must
  be 100% against frozen oracle on every case. Any hard-constraint failure stops
  adoption of that arm. Differences between standard schema expressibility and
  runtime rules are reported as explicit boundaries, not hidden as passes.
- Performance is measured with fresh Node processes for cold startup (11
  samples/arm) and in-process loops after warmup for throughput (5 samples/arm,
  2,000 iterations × 4 validations for A/B/C; canonical 200 × 512
  canonicalizations). Raw samples and medians are recorded; no p95 claim is made
  from five warm samples.
- Selection uses hard constraints first, then explicit soft weights: parity &
  correctness 20; diagnostics mapping 15; owned code complexity/authoring cost
  20; runtime footprint & standalone closure 15; startup/throughput/memory 10;
  supply-chain/trust simplicity 10; type/authoring fidelity 10. Scores are
  evidence-anchored 1–5 ratings, not substitutes for the hard constraints.
- Optional dependency mini-spikes (`fast-check`, `Commander`, `mdast`, `Execa`,
  `Biome`) are explicitly deferred as later independent decisions. No evaluation
  or implementation of them was performed.

## 3. Isolated provisioning and supply-chain review

All candidate installs used `npm install --ignore-scripts --no-audit --no-fund
--save-exact <pkg>@<version>` in separate temp directories outside the
repository. Registry was public `https://registry.npmjs.org/`; no npm auth
token/env token was configured; no repository package/lock/node_modules changed.

| Candidate (exact) | License | Runtime closure | Installed footprint | Install scripts / native | Advisory (`npm audit`) |
| --- | --- | --- | --- | --- | --- |
| `ajv@8.20.0` + `ajv-formats@3.0.1` | MIT (Ajv/formats/deep-equal/traverse/require-from-string), BSD-3-Clause (`fast-uri@3.1.9`) | 6 packages: Ajv, ajv-formats, fast-deep-equal@3.1.3, fast-uri@3.1.9, json-schema-traverse@1.0.0, require-from-string@2.0.2 | 1,372,776 bytes / 556 files (closure 1,370,069 bytes) | none | 0 total (info/low/moderate/high/critical all 0) |
| `json-schema-to-typescript@16.0.0` (dev/generation only) | MIT (closure also PSF-2.0 `argparse@3.0.4`; nested Python-2.0 `argparse@2.0.1` in lockfile) | 14 distinct closure packages incl. prettier 3.10.3, lodash 4.18.1, js-yaml 5.6.0, @apidevtools/json-schema-ref-parser 11.9.3, TypeScript 7.0.2 (15 lock packages) | 17,795,982 bytes / 2,141 files (closure incl. TypeScript 20,272,372 bytes) | none for json-schema-to-typescript itself | 0 total |
| `@sinclair/typebox@0.34.52` | MIT | 1 package | 1,908,195 bytes / 1,075 files | none | 0 total |
| `canonicalize@5.1.0` | Apache-2.0 | 1 package | 25,412 bytes / 8 files (closure 24,474 bytes) | none | 0 total |
| `typescript@7.0.2` (dev typecheck tool only) | Apache-2.0 | 2 direct/platform packages + 21 lock entries across platform optional packages | 29,997,832 bytes / 531 files | platform native `lib/tsc` binary in `@typescript/typescript-darwin-arm64`; no install script | not evaluated as runtime candidate |

Exact integrity hashes and lockfile SHA-256 values are recorded in
`docs/evals/schema-tooling.md`. No candidate runtime package has install
scripts, native binaries, or postinstall behavior; TypeScript's platform native
binary is part of the existing repo-pinned dev toolchain class (7.0.2), not a
runtime candidate, and was only installed in the isolated temp dir for typecheck
measurement.

## 4. A/B/C comparison summary (F1)

### 4.1 Parity and diagnostics

- **EvidenceReceipt:** A 18/18, B 18/18, C 18/18 match frozen oracle. All 16
  structural cases agree on validity; `duplicate-predicate-id` remains
  schema-accepts/runtime-rejects in all three arms (Ajv and TypeBox+Ajv accept
  duplicates structurally; A rejects semantically). Both regrade cases are
  cross-field semantic rules in A; B/C schemas accept them structurally and
  cannot express parent/identity/context eligibility, so those rules remain
  owned runtime code.
- **Review subset:** A 13/13, B 13/13, C 13/13 match frozen oracle. Structural
  schema arms reject missing nested required/unknown/enum/digest cases and accept
  cross-field semantic cases structurally; `duplicate-check-id` is accepted by
  standard schema (B/C) and rejected by A runtime (`duplicate_check`) as a
  documented uniqueness boundary. Gate decisions/reasons/disclosures for all 13
  cases are unchanged when semantic checks remain in runtime code.
- **Diagnostics mapping:** A emits stable named runtime codes
  (`missing_subject_base`, `invalid_derived_from`, `unknown_field`,
  `malformed_created_at`, `duplicate_predicate`, `invalid_severity`, etc.). Ajv
  B/C emit JSON Pointer `instancePath` + keyword (`required`, `additionalProperties`,
  `pattern`, `format`, `enum`/`const`, `anyOf`) with 1–10 errors per invalid
  case (e.g. C union wrappers produce additional `const`/`type`/`anyOf` noise;
  B review schema is closer to 1 error for most structural failures). Mapping
  Ajv output to Peritia named codes/layers is additional owned code and would
  have to preserve field paths and semantic/contextual separation; it is not
  free and was not hidden.

### 4.2 Types and authoring

- **Arm B:** generated TypeScript from the existing evidence schema is 51 lines
  (root type named from `$id`, plus interfaces); generated review types are 64
  packet + 41 findings + 9 verdict = 165 lines total, excluded from owned code;
  generation took ~55–60 ms total (evidence ~60 ms, review defs 2–8 ms each).
  Generated types catch literal versions (`schema_version: "2.0.0"` rejected)
  but **lose conditional narrowing**: an object with
  `evidence_basis: "derived_grading"` and missing `derived_from` is accepted by
  the generated type even though Ajv rejects it at runtime. Hand-authored
  review schema is 140 JSON lines (candidate definition) and standard schema
  cannot express uniqueness, positional AC ids, digest chains, scope containment
  or AC coverage completeness.
- **Arm C:** typed TypeBox schema definitions are 79 lines (81-line JS prototype
  measured; TS annotations preserve strict inference). Emitted JSON Schema
  (excluded from owned code) is 1,010 lines; no generated type file is needed.
  `Static` types preserve literal enums and conditional union narrowing:
  missing `derived_from` for `derived_grading` is rejected at typecheck, and
  invalid versions are rejected. All typecheck tests run with `tsc 7.0.2
  --strict` in temp; B positive compiled, B conditional-missing-derived-from
  compiled (gap), B invalid-version failed; C positive compiled, C
  conditional-missing-derived-from failed (good), C invalid-version failed.

### 4.3 Owned LOC / duplicate definitions

- **Arm A baseline:** `scripts/lib/evidence-contract.mjs` 547 lines;
  `scripts/lib/review-gate.mjs` 1,497 lines. Relevant function lengths:
  `validateReceiptStructure` 103, `validateReceipt` 41, `evaluateGate` 122,
  `regradeEligibility` 82, `canonical` 9; `validatePacket` 108,
  `validateFindings` 70, `validateVerdict` 22 plus digest helpers 15 lines.
- **Arm B:** owned runtime glue ~18 lines + 140-line review schema; 165
  generated type lines excluded; existing evidence schema 165 lines stays.
  Structural validator code for the review subset could be replaced, but all
  cross-field semantic/contextual checks and named-code mapping remain owned;
  EvidenceReceipt still needs semantic duplicate/regrade/context rules.
- **Arm C:** owned TypeBox definitions 79 lines + ~12-line Ajv glue; 1,010
  emitted schema lines excluded; same runtime semantic/contextual rules remain.
- **Existing duplication (unchanged by this spike):** 4 direct `function
  canonical` definitions (`evidence-contract`, `decision-contract`,
  `experiment-contract`, `evals/cache`), additional canonicalize/canonicalJson
  helpers in profiles (`resolver`, `discovery`, `first-run`), and SHA-256
  digest/helper references across 33 files (77 reference lines). No helper was
  removed or unified; adoption would need a separate migration with golden
  vectors.

### 4.4 Startup, throughput and memory (raw samples in evidence page)

All arms ran the same frozen valid inputs (one valid receipt + healthy packet/
findings/verdict = 4 validations/iteration) on the same host. **Caveat:** A's
existing `validateFindings`/`validateVerdict` include cross-field digest checks,
while B/C Ajv schemas validate structural rules only and would still need owned
semantic glue for parity; throughput numbers therefore reflect the frozen
"validator as it exists" workload, not a claim that B/C replace semantic checks.

- **Cold startup** (fresh Node process to first successful validation; 11
  samples, ms): A median ~82.0 (range 80.15–135.63), B median ~101.3 (98.63–
  128.07), C median ~106.4 (104.20–113.44). B/C add ~19–24 ms cold overhead
  (module loading + Ajv schema compilation).
- **Warm setup** (in-process import + compile before loop): A ~5.0–6.2 ms,
  B ~27.5–29.6 ms, C ~32.9–35.0 ms.
- **Warm throughput** (2,000 iterations × 4 validations, 5 samples, median raw
  elapsed): A ~57.9 ms (~138k validations/s); B ~7.4 ms (~1.07M structural
  validations/s); C ~11.4 ms (~700k structural validations/s). Heap deltas after
  forced GC are small/noisy (A ~+140 KB, B/C ±100–200 KB); RSS deltas are
  process/allocator noise and not used for a pass/fail claim.
- **Canonical throughput:** existing canonical ~287k canonicalizations/s
  (median 358 ms for 102,400); `canonicalize` JCS ~266k/s (median 385 ms).
  Comparable order of magnitude; cold canonical import ~42–43 ms for both.

## 5. Canonical identity comparison

Existing sorted-key recursive JSON + SHA-256 was compared with
`canonicalize@5.1.0` (RFC 8785 JCS) and the independent reference over the
frozen vectors:

- **Historical compatibility:** all 17 frozen `schema-parity.json` canonical
  strings and SHA-256 digests reproduce exactly with existing `canonical()`;
  all 17 outputs are byte-identical between existing canonical and JCS (no
  numbers/non-finite/undefined cases in those historical receipts). No digest
  changed and no historical artifact was rewritten.
- **Value vectors:** 14/19 value vectors produce identical bytes between
  existing canonical and JCS, including key-order permutations, UTF-16 key sort
  (é < emoji surrogate < U+E000), arrays, escaping/control characters, raw
  Unicode, negative zero, ES6 number serialization, top-level primitives/null/
  array, and raw-bytes-vs-canonical-object equality.
- **Recorded differences:** NaN and Infinity: existing canonical emits `null`;
  `canonicalize` throws (`NaN is not allowed` / `Infinity is not allowed`);
  independent rejects. Undefined object property: existing emits `null`;
  `canonicalize` drops the property; independent rejects; undefined array
  element becomes `null` in both existing and `canonicalize` but independent
  rejects. Lone surrogate: existing emits JSON.stringify escape; JCS and
  independent reject (`Lone surrogate is not allowed`). BigInt: both throw.
  Duplicate JSON keys: policy rejects at parse boundary (I-JSON); `JSON.parse`
  last-wins is recorded but not accepted as canonical identity. Raw byte
  encodings of the same object have different raw SHA-256 but identical
  canonical SHA-256 (`43258cff783fe7036d8a43033f830adfc60ec037382473548ac742b888292777`).
- **Independent check:** independent reference agrees with JCS on all valid
  JSON vectors; differences are confined to JS-extension/non-I-JSON inputs as
  recorded in the fixture file. No canonicalization library or algorithm change
  is adopted.

**Canonical recommendation:** retain existing sorted-key canonical JSON +
SHA-256 as identity source; do not adopt `canonicalize` now. If interoperability
with external JCS verifiers becomes a requirement, a separate human-gated
change should add explicit rejection/guards for non-finite/undefined/lone-
surrogate values, dual-read golden vectors and a migration/compatibility plan;
no silent rehash.

## 6. Offline standalone closure and archive (#71)

Measured runtime closure and offline consumer archives (temp dirs, network
blocked via blackhole proxy/offline env at extraction run):

| Closure/archive | Runtime packages | Closed bytes / files | Archive test |
| --- | --- | --- | --- |
| A local | 2 repo modules (`evidence-contract`, `review-gate`) | 88,918 bytes / 2 files; no npm packages; no network imports | no external archive needed (repository files + `node:crypto`) |
| B runtime | 6 packages | 1,370,069 bytes / 555 files | `archive-b.tar.gz` 358,724 bytes, SHA-256 `55c9a4050df6ebf86998c4cc97a92d029fe34ed0de8bed4cd67c401971e4c4bf`; extracted offline consumer validated both frozen fixtures, exit 0, `{"ok":true}` |
| B generation/dev | 14 packages (incl. TypeScript 7.0.2) | 20,272,372 bytes / 2,553 files | dev-only; not in runtime archive; provision dir 17,795,982 bytes |
| C runtime | 7 packages (TypeBox + Ajv closure) | 3,277,845 bytes / 1,629 files | `archive-c.tar.gz` 735,105 bytes, SHA-256 `8dbb6384a38f8a8437148561b14697022d0477a5f9f89e8a836c5ba23cbd7220`; extracted offline consumer validated both frozen fixtures, exit 0, `{"ok":true}` |
| `canonicalize` runtime | 1 package | 24,474 bytes / 6 files | no network imports |

Static network-call scan found only a test file (`fast-uri/test/...`) in the
runtime closures and dev-only HTTP resolver/XHR strings in
`json-schema-to-typescript`'s transitive `@apidevtools/json-schema-ref-parser`;
no runtime validation import path invokes network, fetch or remote schema
loading. The scan is a static heuristic, not a sandbox proof. Archive extraction
tests used blackhole proxies and `npm_config_offline=true`; no runtime fetch is
required for frozen local schemas.

## 7. Threat model and coordination constraints

- **#111 threat constraints:** schemas and inputs are trusted local frozen data;
  no remote schema fetch, no runtime network, no dynamic code from untrusted
  input, strict 2020-12 dialect, closed objects. Ajv compiles trusted local
  schemas into JavaScript in-process (code generation is Ajv's normal
  mechanism); this is a real residual supply-chain/execution-surface difference
  from A, mitigated only by trusted pinned schema provenance and review if ever
  adopted. TypeBox emits schema data; `canonicalize` is pure. Schema validity
  never establishes trust, authority, provenance or approval; contextual
  producer/handover/authority rules remain separate.
- **#109 activation/recovery safety:** this spike changes no activation,
  rollback, recovery, backup or receipt code; no dependency is introduced into
  any activation/recovery path; nothing here blocks #109. Any future dependency
  in activation/recovery requires an approved ADR and separate evaluation.
- **#110 clean public-fork/no-credential workflow:** public npm registry only;
  no auth token configured or in env; no private packages, secrets, or repo
  credential files; all candidate installs used `--ignore-scripts`; repo
  `package.json`/`package-lock.json` SHA-256 unchanged and no repo
  `node_modules` exists.
- **#114 diagram/link tooling:** no diagram/Markdown/link tooling (`mdast`,
  link checkers, diagram libraries) was evaluated or changed; boundaries remain
  with the docs/link tooling owner and the deferred mini-spikes list.
- **#116 comparable measurement protocol:** same base commit/Node/platform/
  fixtures, fresh-process cold startup, in-process warm throughput with fixed
  iteration counts/repetitions, measured closure bytes, package counts and
  owned code removed/added; candidate installs isolated from repository.
- **#71 offline consumer archive:** runtime closures and extraction tests
  recorded above, including dev/runtime separation.
- **#65 supply-chain provenance:** exact versions, licenses, lockfile SHA-256,
  integrity hashes, transitive counts, audit results, install-script/native-
  binary checks recorded in the evidence page; no floating ranges or generated
  lockfile committed to the repository.

## 8. Decision matrix, risks, recommendation and draft ADR direction

### Hard constraint gate

All three arms satisfy frozen fixture parity and the no-runtime-change
constraints in this isolated spike; each has different costs/risks:

| Constraint | A baseline/no-adopt | B schema-first + Ajv | C TypeBox + Ajv |
| --- | --- | --- | --- |
| Parity on frozen 18 + 13 cases | pass (18/18, 13/13) | pass (18/18, 13/13) | pass (18/18, 13/13) |
| No coercion/defaults/field removal | pass | pass (strict closed schemas) | pass (strict closed schemas) |
| Semantic/trust/authority separation | pass (named layers) | pass only if semantic glue retained; schema is structural only | pass only if semantic glue retained; schema is structural only |
| No runtime network/remote schema/untrusted code | pass (zero deps) | pass with trusted local schemas; Ajv generates/evaluates code in-process | pass with trusted local schemas; Ajv generates/evaluates code in-process |
| Historical digests/contracts unchanged | pass | pass | pass |
| No repo dependency change / clean supply chain | pass | pass in temp only; 6 runtime pkgs, audit 0, exact pins/integrity | pass in temp only; 7 runtime pkgs, audit 0, exact pins/integrity |
| #109 activation/recovery path | pass (untouched) | pass (untouched; would need ADR if ever proposed) | pass (untouched; would need ADR if ever proposed) |

### Soft scoring (evidence-anchored 1–5; weights in §2)

| Criterion (weight) | A baseline | B | C |
| --- | --- | --- | --- |
| Parity & correctness (20) | 5 | 5 | 5 |
| Diagnostics mapping/quality (15) | 5 | 3 (Ajv keywords need mapping; union noise) | 3 |
| Owned complexity removed / authoring (20) | 4 (zero new code; existing debt remains) | 3 (140-line schema + 165 generated lines; semantic rules remain) | 3 (79-line TS + 1,010 emitted lines; semantic rules remain) |
| Runtime footprint & closure (15) | 5 (0 external bytes) | 2 (6 pkgs, 1.37 MB, 359 KB archive) | 2 (7 pkgs, 3.28 MB, 735 KB archive) |
| Startup/throughput/memory (10) | 3 (cold best; structural throughput lower due semantic checks) | 4 (fast structural validation; +~19 ms cold) | 4 (fast structural validation; +~24 ms cold) |
| Supply-chain/trust simplicity (10) | 5 (zero runtime deps; no codegen) | 3 (6 licenses, audit 0, exact pins; Ajv codegen surface) | 3 (7 licenses, audit 0, exact pins; Ajv codegen surface) |
| Type/authoring fidelity (10) | 2 (no review schema/TS types) | 3 (generated types lose conditional narrowing) | 5 (Static preserves literals + conditional narrowing) |
| **Weighted score (of 500)** | **430 (86)** | **335 (67)** | **355 (71)** |

The weights are subordinate to hard constraints; performance gains on a
structural-only workload do not outweigh dependency/closure/type-diagnostics
costs. No-adopt/Arm A is the highest-scoring option under these weights.

### Risks and mitigations

- **Runtime dependency/codegen surface (B/C):** Ajv compiles trusted schemas to
  in-process code; supply-chain/license/advisory/install-script review and
  locked integrity mitigate but do not eliminate; keep runtime dependency
  optional/dev-only or require human ADR before adoption.
- **Schema expressivity gaps:** standard JSON Schema 2020-12 cannot express
  duplicate predicate/check uniqueness, positional AC ids, digest-chain
  binding, scope containment, AC coverage completeness or regrade eligibility;
  keep those as owned pure semantic code and named diagnostics, never claim
  schema validity covers them.
- **Type fidelity gap (B):** generated types are wider than `if/then`
  conditional schemas; if TS authoring is desired prefer TypeBox or add
  generated-type parity tests; do not treat compiled types alone as contract
  enforcement.
- **Canonical divergence:** existing canonical accepts JS `undefined`/non-
  finite as `null` while JCS rejects/drops; adopt explicit input admission
  guards if JCS interoperability is ever required; never silently rehash.
- **Measurement limits:** single host, small sample counts, noisy memory,
  warming/setup differences, workload caveat (A includes semantic digest checks
  in review validators, B/C structural only); results are local decision
  evidence, not portable CI benchmarks.

### Recommendation (human decision pending; no adoption)

1. **Recommended now: no-adopt / retain Arm A** for runtime validators and
   schema engine; keep the existing single 2020-12 EvidenceReceipt schema and
   handwritten dependency-free validators. This preserves zero runtime
   dependency/codegen risk and all historical digests with 100% frozen parity.
2. **Canonical source:** retain existing sorted-key canonical JSON + SHA-256;
   do not adopt `canonicalize` (no digest difference on historical/valid
   vectors; 1 package/24 KB/ Apache-2.0 adds no current benefit; differences
   are JS-extension rejection cases).
3. **If #106 later wants typed schema authoring:** run a separate, human-
   approved, bounded **dev-only** pilot of Arm C (TypeBox schema definitions +
   `Static` types), with Ajv used only in dev/test validation and exact pinned
   integrity in a reviewed lockfile; Arm B is a fallback if JSON Schema files
   must be the canonical authoring artifact, accepting its conditional-narrowing
   limitation. Neither becomes a runtime dependency, normative contract change
   or migration by this spike.
4. **Draft ADR direction (not written/accepted):** extend the `ADR-0007`
   zero-runtime-dependency stance and `ADR-0008` narrow-kernel discipline with
   an explicit **no-runtime-schema-dependency** policy; allow only a future
   approved dev-only schema/type tooling pilot (TypeBox preferred for type
   fidelity, Ajv dev/test only) with pinned versions/lockfile review, no remote
   schema fetch, no untrusted codegen, and mandatory parity/relay of semantic
   rules. No supersede of `ADR-0007`/`ADR-0008` is needed; no ADR is accepted or
   written here.
5. **Deferred optional mini-spikes (named, not run):** `fast-check` (property/
   mutation tests), `Commander` (CLI parsing), `mdast` (Markdown AST),
   `Execa` (process execution), `Biome` (lint/format). Each remains a later
   independent human decision.

## 9. Residual gaps

- No adoption, repository config/dependency change, validator/contract/schema/
  fixture/history change, CI/hook/policy change, tag or paid/model draw.
- B/C review schema and TypeBox definitions are spike artifacts only; no
  repository `contracts/` schema was added.
- Performance data is one host/one Node build with small samples; no cross-
  platform or installed-size portability claim.
- No diagram/link tooling evaluation (#114); no activation/recovery change
  (#109); optional mini-spikes remain deferred.
