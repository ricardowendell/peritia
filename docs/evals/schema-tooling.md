# Schema tooling and commodity library evaluation spike evidence (SPEC-0178)

Model-free, isolated temporary-install evidence for the `V2.22.0` `#108` spike
(`SPEC-0178`, task TASK-201). Analysis and decision matrix:
[`docs/analysis/architecture/schema-tooling-spike.md`](../analysis/architecture/schema-tooling-spike.md).
Frozen fixtures/oracle:
[`docs/analysis/architecture/schema-tooling-fixtures.json`](../analysis/architecture/schema-tooling-fixtures.json).

No model call, paid draw, tag, repository dependency change, contract/
validator/fixture/history rewrite, policy/CI/hook change, or runtime network
access at validation was made. Candidate packages were installed only in
isolated temporary directories outside the repository and removed after
measurement capture. Only the four declared files change.

## Pinned inputs and environment

| Item | Value |
| --- | --- |
| Worktree branch | `pdlc/SPEC-0178-schema-tooling-spike` |
| Base commit | `2e7d4b737a2d4f27daf74910b186446e0afc5928` |
| Host / Node / npm | `darwin arm64`, Node `v24.22.3`, npm `11.19.1` |
| Temp workspace | `/var/folders/4y/djb3lgn91gl9t5hxytq19y600000gn/T/spec-0178-work` (macOS temp; `/var` symlinks `/private/var`; removed after capture) |
| Frozen fixtures file | `docs/analysis/architecture/schema-tooling-fixtures.json` SHA-256 `509833b663bddf2d7fffdfc4bbc7c205a03b85366025d5d5bda15af890ea96f4` |
| Evidence schema | `contracts/evidence/evidence.schema.json` SHA-256 `967e85544f433d246bb613819d0ec700bd2947cf8b335f52a3505a2a970a3b7c` |
| Evidence parity source | `contracts/evidence/fixtures/schema-parity.json` SHA-256 `da1bb124a19322b0036f2b83680cbeb2f7c0d7e3d44c1629744454a08f9d347b` |
| Review fixture source | `contracts/review/fixtures/healthy-diff.json` SHA-256 `e133920f9c41242405417231f99bd8772d7cfb15bff6843ca6313c8aabc109e7` |
| Evidence validator | `scripts/lib/evidence-contract.mjs` SHA-256 `77b3d4ed855c872279eb9166be0bb0845e7e60d3f43e267cd2bcedb012ab2926` |
| Review validator | `scripts/lib/review-gate.mjs` SHA-256 `98ae8fa3f11174227b91ac878acdebb697e0692392cdaec2a6205d90e961a95f` |
| Repo package lock | `package-lock.json` SHA-256 `a173ce6ab5177af2d5fe6dbca0a023fab0ae5f8a779ed6cb2d34014f25fb55fc` (unchanged; no repo `node_modules`) |
| Repo `package.json` | SHA-256 `b85e2aa361175f48827a938db8fd62aad449f7358224b105acfa30a3e67d77fb` (unchanged) |

Frozen fixture summary: evidence receipts 18 (16 differential structural + 2
regrade/lineage); review subset 13 (healthy-diff + 12 adversarial derived
cases); canonical JSON 19 value vectors + 1 duplicate-key policy vector;
historical compatibility 17 `schema-parity.json` golden vectors. Per-case
digests (`receipt_digest`, `regraded_digest_sha256`, `case_digest`) and
historical vector SHA-256 values are embedded in the fixture file.

## Exact provisioning commands and supply-chain records

```sh
WORK=/var/folders/4y/djb3lgn91gl9t5hxytq19y600000gn/T/spec-0178-work
mkdir -p "$WORK"/prov-ajv "$WORK"/prov-js2ts "$WORK"/prov-typebox "$WORK"/prov-canonicalize "$WORK"/prov-typescript "$WORK"/runner
(cd "$WORK/prov-ajv" && npm init -y && npm install --ignore-scripts --no-audit --no-fund --save-exact ajv@8.20.0 ajv-formats@3.0.1)
(cd "$WORK/prov-js2ts" && npm init -y && npm install --ignore-scripts --no-audit --no-fund --save-exact json-schema-to-typescript@16.0.0)
(cd "$WORK/prov-typebox" && npm init -y && npm install --ignore-scripts --no-audit --no-fund --save-exact @sinclair/typebox@0.34.52)
(cd "$WORK/prov-canonicalize" && npm init -y && npm install --ignore-scripts --no-audit --no-fund --save-exact canonicalize@5.1.0)
(cd "$WORK/prov-typescript" && npm init -y && npm install --ignore-scripts --no-audit --no-fund --save-exact typescript@7.0.2)
(cd "$WORK/runner" && npm init -y && npm install --ignore-scripts --no-audit --no-fund --save-exact \
  ajv@8.20.0 ajv-formats@3.0.1 json-schema-to-typescript@16.0.0 @sinclair/typebox@0.34.52 canonicalize@5.1.0 typescript@7.0.2)
npm config get registry  # https://registry.npmjs.org/
for d in prov-ajv prov-js2ts prov-typebox prov-canonicalize; do (cd "$WORK/$d" && npm audit --json); done
```

Supply-chain checks:

- **Registry / credentials (`#110`):** registry `https://registry.npmjs.org/`;
  `NPM_TOKEN`, `NODE_AUTH_TOKEN`, `_AUTH_TOKEN`, `NPM_CONFIG__AUTH` all unset;
  `//registry.npmjs.org/:_authToken` not configured; no repo credential/.npmrc
  changes.
- **Advisories (`#65`):** `npm audit --json` exit 0 with
  `{info:0, low:0, moderate:0, high:0, critical:0, total:0}` for each of
  `prov-ajv`, `prov-js2ts`, `prov-typebox`, `prov-canonicalize`.
- **Install scripts / native binaries:** none in candidate packages. Only
  `typescript@7.0.2` (existing dev-tool class, temp-only for typecheck) has a
  platform native `lib/tsc` binary in `@typescript/typescript-darwin-arm64`.
  No candidate runtime package has preinstall/install/postinstall/prepare
  scripts.
- **Exact pinned versions/licenses:** Ajv `8.20.0` MIT; ajv-formats `3.0.1`
  MIT; fast-deep-equal `3.1.3` MIT; fast-uri `3.1.9` BSD-3-Clause;
  json-schema-traverse `1.0.0` MIT; require-from-string `2.0.2` MIT;
  json-schema-to-typescript `16.0.0` MIT; @sinclair/typebox `0.34.52` MIT;
  canonicalize `5.1.0` Apache-2.0; TypeScript `7.0.2` Apache-2.0 (plus its
  platform packages). Dev closure also contains argparse `3.0.4` PSF-2.0
  (nested argparse `2.0.1` Python-2.0 in the json-schema-to-typescript
  lockfile), prettier `3.10.3` MIT, lodash `4.18.1` MIT, js-yaml `5.6.0` MIT,
  @apidevtools/json-schema-ref-parser `11.9.3` MIT, @jsdevtools/ono `7.1.3`
  MIT, @types/json-schema `7.0.15` MIT, @types/lodash `4.17.28` MIT, fdir
  `6.5.0` MIT, minimist `1.2.8` MIT, picomatch `4.0.7` MIT, tinyglobby
  `0.2.17` MIT.
- **Lockfile SHA-256 / module counts (`lockfileVersion: 3`):**
  `prov-ajv` `2020ff6eca508269e0fe82479c46c826b4fdc82d0a012f8523c84d819fa74ba6`
  (6 packages; node_modules 1,372,776 bytes / 556 files); `prov-js2ts`
  `6b93e0859da626e2067a0d4ac6c3e11e891e1701a2049554c316ad9849902cbc`
  (15 lock packages; node_modules 17,795,982 bytes / 2,141 files);
  `prov-typebox` `df9f9c1537e2abc96dcf149886a09bd51a99f1d4c0ce1b99a33d31286bdb4b02`
  (1 package; 1,908,195 bytes / 1,075 files); `prov-canonicalize`
  `0a7c31978a8823f5a09bee23060e6278e111a352ad87a666dda64a09e8483e13`
  (1 package; 25,412 bytes / 8 files); `prov-typescript`
  `3a9ce008ef9095218cb85b0ee15da19ca365c4454563208f0531509d2e0b2a84`
  (21 lock packages; 29,997,832 bytes / 531 files); combined `runner`
  `9c79a264649cb59f92ad621a80afdef9b8021a47d81e25b70eec674e653c82d2`
  (44 packages; `du -sk` 63,708 KB).
- **Integrity (direct closure):** ajv
  `sha512-Thbli+OlOj+iMPYFBVBfJ3OmCAnaSyNn4M1vz9T6Gka5Jt9ba/HIR56joy65tY6kx/FCF5VXNB819Y7/GUrBGA==`;
  ajv-formats
  `sha512-8iUql50EUR+uUcdRQ3HDqa6EVyo3docL8g5WJ3FNcWmu62IbkGUue/pEyLBW8VGKKucTPgqeks4fIU1DA4yowQ==`;
  fast-deep-equal
  `sha512-f3qQ9oQy9j2AhBe/H9VC91wLmKBCCU/gDOnKNAYG5hswO7BLKj09Hc5HYNz9cGI++xlpDCIgDaitVs03ATR84Q==`;
  fast-uri
  `sha512-hS/0Wt3Ya043oKXs0sIxrMpKQITXhMLIrVAKKXi4gozGC9v7YRWVnXIZzjNPTO02M9BdxLCWqK1yRXgNziVyJQ==`;
  json-schema-traverse
  `sha512-NM8/P9n3XjXhIZn1lLhkFaACTOURQXjWhV4BA/RnOv8xvgqtqpAX9IO4mRQxSx1Rlo4tqzeqb0sOlruaOy3dug==`;
  require-from-string
  `sha512-Xf0nWe6RseziFMu+Ap9biiUbmplq6S9/p+7w7YXP/JBHhrUDDUhwa+vANyubuqfZWTveU//DYVGsDG7RKL/vEw==`;
  canonicalize
  `sha512-bab9+WefZljqQ8jT0qRwVmTyzAUU63K97QIQD3agynIBrb6sa5M2eAy8Hv8K3p4V9+ONVYZKtGYl4Dg+/5Gumw==`;
  @sinclair/typebox
  `sha512-XiMQh7qqVlxZzcVD+kkGMNGMzcTrDMLWI7S4x7z1MkCkbDPrekpZXEUK0eZqZFMuHQg2a2DZOcDIh9o5v3Gonw==`;
  json-schema-to-typescript
  `sha512-Ah6kK4q6SjlMzWBH1eNOQkdRh5Qhr5T/RCFwfjQqWZA7UDW+N47A8wfyoiN0L884s4L4bAEI54IjIuN3/u0B/A==`.
  Full closure integrity hashes are in the temp lockfiles (SHA-256 above);
  repository lockfile was not touched.

## Frozen oracle and measurement commands

Candidate artifacts authored in temp only (not repo): B review schema
`review-subset.schema.json` 140 lines SHA-256 `d8f456d70c0cc299eae3bca495e83f1b33baa63e05398fc30caadc6eefb27ccf`;
C TypeBox definitions `c-schemas.ts` 79 lines SHA-256
`51f09929d43f0bb2a387ecb09cb1a2f86e1162f8311a7f486e6f0336015f7e68` (81-line
JS prototype `typebox-schemas.mjs` SHA-256
`847cb02995ca4962514b4d6d04cfe8f0189e9c8013a2bcd21a68b5b090335849`); exact
content is reproduced in the appendix. Runner/measure scripts hashes:
`measure.mjs` `41ae40d5bf711459df70cb5fac50475b73a29b5ebde0ea756891753a47dc3c01`,
`bench.mjs` `953e3318634900b93f526ec67ff414f4bf52bf9bed022179b71447e658e527bc`,
`workload.mjs` `c15d37fed5b933aae7995ba9a8b773e5bb7242912e1ebfc512d0f8f2b79785c8`,
`canonical-workload.mjs` `80a391f221e1721a5265f1466e4aa1265d07c064544a06fc33584aa468dbb33c`.
Oracle builder `build-fixtures.mjs`
`218f29dc1e0f7bf9a6edf69becd27e0ed4ff94087060d4c8763ff71a3967a7be`,
observation builder `build-observed.mjs`
`7ebd7005fb54970602470c28c68b7ba2b0502e637688996e8e88e9467122cadf`,
metadata script `meta.mjs` (see captured JSON).

Actual command sequence used:

```sh
cd "$WORK/runner"
node "$WORK/build-observed.mjs"                       # 19 value vectors + 17 historical JCS observations
node "$WORK/build-fixtures.mjs" "$WORK/observed.json" # writes only the declared fixture file
node measure.mjs > "$WORK/measure.out" 2> "$WORK/measure.err"   # parity, canonical, LOC, closures, archives
node bench.mjs > "$WORK/bench.out" 2> "$WORK/bench.err"         # cold/warm raw samples
node "$WORK/meta.mjs" > "$WORK/meta.json"              # lockfile hashes/audits/auth/duplicate counts
node -e '... inspect-provision.mjs ...'                # provisioning metadata
for f in b-positive.ts b-conditional-missing-derived-from.ts b-invalid-version.ts c-positive.ts c-conditional-missing-derived-from.ts c-invalid-version.ts; do
  ./node_modules/.bin/tsc --ignoreConfig --noEmit --strict --target ES2023 --module NodeNext --moduleResolution NodeNext --skipLibCheck --allowImportingTsExtensions "$f"
done
```

No repo path was written by these commands; only
`docs/analysis/architecture/schema-tooling-fixtures.json` was output by the
fixture builder and is committed as a declared file. The temp workspace was
removed after all values below were captured.

## A/B/C parity results

**EvidenceReceipt (18 cases):** A 18/18, B 18/18, C 18/18 match frozen oracle;
`all_match: true`.

- 16 structural cases: all three arms agree on validity; all runtime codes
  match expected (`missing_subject_base`, `malformed_created_at`,
  `invalid_derived_from`, `unknown_field`, etc.). B Ajv error counts typically
  1–2 per invalid case (`required`, `pattern`, `format`, `additionalProperties`,
  `const`); C TypeBox union emits 1–7 with extra `anyOf`/`const`/`type`
  diagnostics (e.g. `absent-subject-base`: B 1, C 5; `invalid-created-at`: B 2,
  C 7; `finding-invalid-enum` in review: B 1, C 10).
- `duplicate-predicate-id`: A false (`duplicate_predicate`); B/C schema valid
  true (structural uniqueness boundary), matching oracle `schema_valid: true,
  runtime_valid: false, boundary: semantic`.
- Regrade cases: `valid-known-identity-regrade` A returns compatible/eligible
  reason `grading_identity_changed`; `unknown-execution-identity-regrade` A
  returns incompatible reason `unknown_execution_identity` with unknown_fields
  `model`, `prompt_context`, `isolation`, `environment`; B/C accept both
  structurally (both original and regraded) and cannot express cross-field
  eligibility. No mismatch.

**Review subset (13 cases):** A 13/13, B 13/13, C 13/13 match frozen oracle;
`all_match: true`.

- Structural cases fail as expected in A and B/C: `packet-missing-nested-required`
  A `malformed_checks`, B 1 / C 1; `packet-unknown-nested-field` A
  `unknown_field`, B 1 / C 1; `finding-invalid-enum` A `invalid_severity`, B 1 /
  C 10; `verdict-invalid-enum` A `invalid_semantic_verdict`, B 1 / C 4;
  `packet-invalid-digest` A `malformed_policy_digest`, B 1 / C 1;
  `packet-missing-subject-field` A `malformed_subject`, B 1 / C 1.
- `duplicate-check-id`: A rejects `duplicate_check`; B/C schema accept
  structurally (uniqueness boundary), recorded `schema_semantic_boundary`;
  gate denies with `invalid_packet`/`duplicate_check`.
- Cross-field semantic cases: A validators include digest checks
  (`findings-digest-mismatch` A `findings_digest_mismatch`,
  `verdict-digest-mismatch` A `verdict_findings_mismatch`), B/C schemas accept
  structurally; gate decisions remain deny/incomplete/allow as frozen:
  `healthy-diff` allow with `evidence_basis` disclosure; `scope-violation` deny
  `scope_violation`; `missing-ac-coverage` incomplete `missing_ac_coverage`;
  `blocking-finding-approve` deny `blocking_finding`. All gate decisions match
  oracle.

## Type generation and typecheck results

`json-schema-to-typescript@16.0.0` generated B types in 55 ms total observed:
evidence 51 lines (root type name derived from `$id`), packet 64, findings 41,
verdict 9 = 165 lines (excluded from owned LOC). Evidence generation ~60 ms;
review definitions ~2–8 ms each. Generated type for evidence does **not** encode
the `if/then` conditional; it accepts `evidence_basis: "derived_grading"` with
missing `derived_from`. C TypeBox `Static` types do encode the union condition
and literal values.

`tsc 7.0.2 --ignoreConfig --noEmit --strict --target ES2023 --module NodeNext
--moduleResolution NodeNext --skipLibCheck --allowImportingTsExtensions` exit
codes (all on temp files):

| Test | Result |
| --- | --- |
| `b-positive.ts` (valid evidence + healthy packet/findings/verdict typed) | exit 0 |
| `b-conditional-missing-derived-from.ts` (derived_grading without derived_from) | exit 0 — type fidelity gap |
| `b-invalid-version.ts` (`schema_version: "2.0.0"`) | exit 1 — TS2322 `"2.0.0"` not assignable to `"1.0.0"` |
| `c-positive.ts` | exit 0 |
| `c-conditional-missing-derived-from.ts` | exit 1 — missing required `derived_from` in derived_grading union branch |
| `c-invalid-version.ts` | exit 1 — TS2322 `"2.0.0"` not assignable to `"1.0.0"` |

Generated and emitted code: B generated types 165 lines; C emitted schema
1,010 lines from 79-line typed definition (excluded from owned code). Owned
candidate code: B review schema 140 lines + ~18 glue; C TypeBox definitions 79
lines + ~12 glue. Baseline validation functions: `validateReceiptStructure`
103, `validateReceipt` 41, `evaluateGate` 122, `regradeEligibility` 82,
`canonical` 9; `validatePacket` 108, `validateFindings` 70, `validateVerdict`
22, digest helpers 15 lines inside 547 + 1,497-line modules. Cross-field
semantic/contextual checks remain owned in all arms; duplicate canonical
definitions (4 `function canonical` definitions plus profiles canonicalize/
canonicalJson helpers) and 77 SHA-256 reference lines across 33 files are
unchanged.

## Canonical JSON vs RFC 8785 JCS results

`canonicalize@5.1.0` (with independent reference and duplicate-key scanner from
fixture file) was evaluated on frozen golden vectors:

- Existing canonical matched all 17 historical `schema-parity.json` digests;
  JCS matched existing canonical byte-for-byte on all 17 historical vectors.
- 19 value vectors: both existing and JCS matched their frozen oracles; 14
  vectors are byte-identical between existing/JCS/independent. Exact observed
  differences:
  - `nonfinite-nan`: existing canonical `{"n":null}` SHA-256
    `5b4da02351c1c20974b216a5e3a4edb59ac51cbda6be3e9d82952b4f5beea463`; `canonicalize` error `NaN is not allowed`; independent
    error `non-finite number`.
  - `nonfinite-infinity`: existing canonical `{"n":null}` (same SHA-256
    `5b4da02351c1c20974b216a5e3a4edb59ac51cbda6be3e9d82952b4f5beea463`); `canonicalize` error `Infinity is not allowed`;
    independent error `non-finite number`.
  - `undefined-object-property`: existing canonical `{"a":1,"b":null}` SHA-256
    `46e0ff59f6164548317489fbea1133a48f7a83c325c3535e44559c9619afb76b`; `canonicalize` `{"a":1}` SHA-256
    `015abd7f5cc57a2dd94b7590f04ad8084273905ee33ec5cebeae62276a97f862`; independent error `undefined object property`.
  - `lone-surrogate`: existing canonical `{"s":"\ud800"}` SHA-256
    `d06a70a1ca4d3ac4099cd5f35ecbb551be652247e0950c05790e8f0c58010851`; `canonicalize` error `Lone surrogate is not allowed`;
    independent error `lone surrogate`.
  - `bigint`: existing and `canonicalize` both throw
    `Do not know how to serialize a BigInt`; independent error `unsupported
    JSON value: bigint`.
  - `undefined-array-element`: both existing and `canonicalize` produce
    `[1,null,2]`; independent rejects as outside JSON data model.
- Raw-bytes vector: raw inputs `{"b":2,"a":1}` SHA-256 `3fb75453225c732a76b7899ea2096dda1455189c89817239732182f73fe5a09f` and
  `{\n  "a": 1,\n  "b": 2\n}` SHA-256 `c81ded0f93b4c797225630516d7e3e02ada5e65cd20b7e91736767d4496793d3` differ, while both
  canonicalize to `{"a":1,"b":2}` SHA-256 `43258cff783fe7036d8a43033f830adfc60ec037382473548ac742b888292777`. Raw digest ≠
  canonical digest; canonical identity is object-based.
- Duplicate JSON keys: policy rejects at parse boundary using the scanner;
  `JSON.parse('{"a":1,"a":2}')` silently last-wins `{"a":2}` canonical
  SHA-256 `7e8059f495589fcd981232cc11d00b00da3802c01d688fa1cf1f6bed6e5bb33c`
  and is recorded only as a hazard, not as identity.
- Independent reference matched `canonicalize` on all valid JSON vectors and
  differed only on the recorded JS-extension/non-I-JSON cases above.

## Startup, throughput and memory raw samples

Workload per iteration: validate one frozen valid EvidenceReceipt plus healthy
review packet/findings/verdict (4 validations). Cold = fresh Node process wall
time from spawn to first successful validation (11 samples/arm, ms). Warm = 5
fresh processes per arm, each doing 100 warmup iterations then 2,000 iterations,
with `--expose-gc`; elapsed ms and throughput below are loop-only after setup.
**Caveat:** A validators include cross-field digest checks for review
(`validateFindings`/`validateVerdict`) while B/C Ajv schemas are structural-only
and still need owned semantic glue; B/C throughput is not a full replacement
for semantic validation. Memory deltas are small/noisy; no statistical
significance claim.

| Arm | Cold samples (ms) | Cold min / median / max | Warm setup (ms) | Warm elapsed samples (ms) | Warm validations/s samples | Heap delta samples (bytes) |
| --- | --- | --- | --- | --- | --- | --- |
| A | 135.63, 82.84, 84.44, 80.96, 81.46, 84.21, 80.15, 86.71, 81.87, 81.36, 82.03 | 80.15 / 82.03 / 135.63 | 5.57, 6.20, 5.32, 5.09, 4.97 | 57.86, 57.77, 57.36, 58.81, 59.33 | 138256.6, 138481.9, 139467.2, 136041.7, 134844.8 | +140288, +140200, +140608, +141064, +140600 |
| B | 128.07, 102.33, 100.96, 101.39, 98.63, 100.76, 101.02, 102.44, 101.31, 100.15, 102.06 | 98.63 / 101.31 / 128.07 | 27.46, 29.27, 28.13, 29.60, 29.30 | 7.68, 7.11, 7.47, 7.60, 7.25 | 1041870.2, 1124391.7, 1071285.0, 1052481.5, 1103854.2 | -109448, -191920, -114488, +88264, -78384 |
| C | 113.44, 106.81, 105.94, 106.59, 105.77, 108.10, 104.20, 109.70, 105.66, 106.37, 105.97 | 104.20 / 106.37 / 113.44 | 33.62, 34.99, 33.27, 32.91, 33.42 | 11.43, 11.97, 11.26, 11.23, 11.90 | 700114.1, 668430.6, 710256.2, 712285.0, 672231.2 | +27560, -28992, -47760, -131240, -149488 |

Canonical workload (200 reps × 512 canonicalizations = 102,400; 5 samples each;
cold 11 samples fresh process timing imports + one rep):

| Implementation | Cold samples (ms) | Cold min/median/max | Warm elapsed samples (ms) | Canonicalizations/s samples | Heap delta samples |
| --- | --- | --- | --- | --- | --- |
| existing `canonical` | 75.70, 43.32, 42.99, 42.39, 43.47, 43.04, 41.82, 41.74, 43.73, 44.17, 44.99 | 41.74 / 43.32 / 75.70 | 354.25, 353.39, 358.70, 356.57, 358.79 | 289065.3, 289765.1, 285477.3, 287179.7, 285402.1 | +32240, +31160, +27688, +32168, -203832 |
| `canonicalize@5.1.0` | 68.35, 42.21, 43.52, 42.04, 43.09, 42.33, 42.08, 42.50, 41.29, 42.65, 41.95 | 41.29 / 42.33 / 68.35 | 382.86, 385.63, 386.98, 383.59, 395.63 | 267463.1, 265542.7, 264612.6, 266950.1, 258830.0 | +15600, +232, +15600, +15384, +16656 |

Observed noise/variance: one cold outlier per workload (~135 ms A, 128 ms B,
75 ms existing) consistent with host first-run/OS noise; warm memory RSS deltas
are large process allocator effects and not comparable; heap deltas after GC
are near zero/noisy. Five warm samples are too few for p95 claims; raw samples
are reported instead.

## Standalone closure / offline archive results (#71)

| Closure | Packages / bytes / files | Network scan matches | Archive/offline test |
| --- | --- | --- | --- |
| A local modules | 2 / 88,918 / 2 (`evidence-contract`, `review-gate`; `node:crypto` built-in) | 0 | no external archive; repo files only |
| B runtime | 6 / 1,370,069 / 555 | 1 (`fast-uri/test/websocket-query-preservation.test.js`, test-only; not imported) | `archive-b.tar.gz` 358,724 bytes SHA-256 `55c9a4050df6ebf86998c4cc97a92d029fe34ed0de8bed4cd67c401971e4c4bf`; extract offline exit 0 stdout `{"ok":true}` |
| B dev generation | 14 / 20,272,372 / 2,553 (incl. TypeScript) | 3 (dev `@apidevtools/json-schema-ref-parser` HTTP resolver + TypeScript vendor browser typings; not in runtime archive) | dev-only, not runtime |
| C runtime | 7 / 3,277,845 / 1,629 (TypeBox + Ajv closure) | 1 (same fast-uri test file) | `archive-c.tar.gz` 735,105 bytes SHA-256 `8dbb6384a38f8a8437148561b14697022d0477a5f9f89e8a836c5ba23cbd7220`; extract offline exit 0 stdout `{"ok":true}` |
| canonicalize runtime | 1 / 24,474 / 6 | 0 | no network imports |

Offline extraction used `npm_config_offline=true` and blackhole proxies
(`HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY=http://127.0.0.1:9`, empty `NO_PROXY`)
from an extracted temp archive; it proves the consumer archive works without
repository imports/network at that run, not a sandbox guarantee. Static network
scan is heuristic. No archive/dependency was added to the repository.

## Tests and gates run

- `node scripts/check-evidence.mjs` — see final gate capture in spec Results /
  commit; command expected exit 0 with 6 documents, 0 errors/warnings over the
  local store.
- `node --test scripts/lib/*.test.mjs` — full lib test suite; no test or source
  file was modified by this spike.
- `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0178-schema-tooling-spike.md`
  (and `--base HEAD~1` after commit) — expected exit 0; declared files match the
  4 changed files; no schema/validator/fixture/test/config files in diff.
- `git diff --name-only HEAD~1` verified exactly four declared paths.

## Limitations and honest unknowns

- Single host (`darwin arm64`), single Node `v24.22.3`, npm `11.19.1`; small
  samples (11 cold, 5 warm each; 13/18 fixture cases); no p95/portable
  performance or installed-size portability claim.
- Workload caveat: B/C structural validation is not equivalent to A's review
  validators which also check cross-field digest binding; semantic rules
  remain runtime-owned in all arms. C/B faster structural throughput does not
  mean semantic validation was measured or replaced.
- B review schema and C TypeBox definitions were authored in the temp spike
  only; they are not repository contracts. C's 79-line typed module required
  annotations/literal tuples that an 81-line JS prototype did not; emitted
  schema size (1,010 lines) and generation tooling footprint (~17.8 MB
  provision, 14 closure packages) are recorded, not adopted.
- Ajv compiles trusted local schemas into in-process JavaScript; no untrusted
  schema, remote reference, runtime fetch or runtime dependency was used in
  this spike. Threat model and #109/#114 boundaries are recorded in the spike
  doc; no diagram/link or recovery-path tooling was evaluated or changed.
- Canonical comparison proves existing canonical equals JCS on all 17
  historical digests and 14 valid value vectors, and exposes 5 JS-extension/
  non-I-JSON differences; no algorithm migration, dual-read implementation or
  rehash was performed. Duplicate-key policy is recorded at the parse boundary;
  the standard `JSON.parse` last-wins behavior must not be used as an oracle.
- Temp workspace and installed candidate packages were deleted after capture;
  exact package versions/lockfile SHA-256/integrity/hashes above allow
  re-provisioning from the public npm registry. Network used only for dev-time
  provisioning/supply-chain audit, never for fixture validation.

## Appendix A — Temp spike artifacts (not repository contract)

B review-subset schema (`review-subset.schema.json`, SHA-256
`d8f456d70c0cc299eae3bca495e83f1b33baa63e05398fc30caadc6eefb27ccf`) and C typed TypeBox definitions (`c-schemas.ts`, SHA-256
`51f09929d43f0bb2a387ecb09cb1a2f86e1162f8311a7f486e6f0336015f7e68`) are reproduced below for reproducibility; the full runner
measurement scripts are summarized by hash above and were deleted with the temp
workspace.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://temp.invalid/spec-0178/review-subset.schema.json",
  "$comment": "Spike-only ReviewPacket/findings/verdict subset schema authored in an isolated temp workspace; not a repository contract. Standard JSON Schema cannot express unique ids, positional AC ids, digest chain binding, scope containment or AC coverage completeness; those remain cross-field semantic checks documented as boundaries.",
  "$defs": {
    "digest": { "type": "string", "pattern": "^sha256:[a-f0-9]{64}$" },
    "nonEmpty": { "type": "string", "minLength": 1 },
    "timestamp": { "type": "string", "format": "date-time", "pattern": "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}(?::\\d{2}(?:\\.\\d+)?)?(?:Z|[+-]\\d{2}:\\d{2})$" },
    "packet": {
      "type": "object", "additionalProperties": false,
      "required": ["schema_version","id","created_at","subject","spec","policy_digest","diff","checks","evidence","exceptions"],
      "properties": {
        "schema_version": { "const": "1.0.0" },
        "id": { "$ref": "#/$defs/nonEmpty" },
        "created_at": { "$ref": "#/$defs/timestamp" },
        "subject": {
          "type": "object", "additionalProperties": false,
          "required": ["base","head","working_tree_digest","reviewed_subject_digest"],
          "properties": {
            "base": { "$ref": "#/$defs/nonEmpty" },
            "head": { "$ref": "#/$defs/nonEmpty" },
            "working_tree_digest": { "$ref": "#/$defs/digest" },
            "reviewed_subject_digest": { "$ref": "#/$defs/digest" }
          }
        },
        "spec": {
          "type": "object", "additionalProperties": false,
          "required": ["id","digest","scope","criteria"],
          "properties": {
            "id": { "$ref": "#/$defs/nonEmpty" },
            "digest": { "$ref": "#/$defs/digest" },
            "scope": { "type": "array", "minItems": 1, "items": { "$ref": "#/$defs/nonEmpty" } },
            "criteria": {
              "type": "array", "minItems": 1,
              "items": {
                "type": "object", "additionalProperties": false,
                "required": ["id","text_digest"],
                "properties": {
                  "id": { "type": "string", "pattern": "^AC-[1-9]\\d*$" },
                  "text_digest": { "$ref": "#/$defs/digest" }
                }
              }
            }
          }
        },
        "policy_digest": { "$ref": "#/$defs/digest" },
        "diff": {
          "type": "object", "additionalProperties": false, "required": ["files"],
          "properties": { "files": { "type": "array", "items": { "$ref": "#/$defs/nonEmpty" } } }
        },
        "checks": {
          "type": "array",
          "items": {
            "type": "object", "additionalProperties": false,
            "required": ["id","required"],
            "properties": {
              "id": { "$ref": "#/$defs/nonEmpty" },
              "required": { "type": "boolean" },
              "approval": { "type": "boolean" },
              "accepted_bases": { "type": "array", "minItems": 1, "items": { "type": "string", "enum": ["execution","replay","derived_grading"] } }
            }
          }
        },
        "evidence": { "type": "array", "items": { "type": "object" } },
        "exceptions": {
          "type": "array",
          "items": {
            "type": "object", "additionalProperties": false,
            "required": ["predicate","subject_digest","spec_digest","scope","reason","authorized_by"],
            "properties": {
              "predicate": { "$ref": "#/$defs/nonEmpty" },
              "subject_digest": { "$ref": "#/$defs/digest" },
              "spec_digest": { "$ref": "#/$defs/digest" },
              "scope": { "type": "array", "minItems": 1, "items": { "$ref": "#/$defs/nonEmpty" } },
              "reason": { "$ref": "#/$defs/nonEmpty" },
              "authorized_by": { "$ref": "#/$defs/nonEmpty" },
              "expires_at": { "oneOf": [{ "type": "null" }, { "$ref": "#/$defs/timestamp" }] }
            }
          }
        }
      }
    },
    "findings": {
      "type": "object", "additionalProperties": false,
      "required": ["schema_version","packet_digest","findings","criteria_coverage","findings_digest"],
      "properties": {
        "schema_version": { "const": "1.0.0" },
        "packet_digest": { "$ref": "#/$defs/digest" },
        "findings_digest": { "$ref": "#/$defs/digest" },
        "findings": {
          "type": "array",
          "items": {
            "type": "object", "additionalProperties": false,
            "required": ["id","severity","file","line","evidence_refs","expected","observed","action"],
            "anyOf": [
              { "required": ["criterion_refs"], "properties": { "criterion_refs": { "type": "array", "minItems": 1, "items": { "$ref": "#/$defs/nonEmpty" } } } },
              { "required": ["rule_ref"], "properties": { "rule_ref": { "$ref": "#/$defs/nonEmpty" } } }
            ],
            "properties": {
              "id": { "$ref": "#/$defs/nonEmpty" },
              "severity": { "type": "string", "enum": ["blocking","should-fix","nit"] },
              "criterion_refs": { "type": "array", "items": { "$ref": "#/$defs/nonEmpty" } },
              "rule_ref": { "$ref": "#/$defs/nonEmpty" },
              "file": { "$ref": "#/$defs/nonEmpty" },
              "line": { "type": "integer", "minimum": 1 },
              "evidence_refs": { "type": "array", "minItems": 1, "items": { "$ref": "#/$defs/nonEmpty" } },
              "expected": { "$ref": "#/$defs/nonEmpty" },
              "observed": { "$ref": "#/$defs/nonEmpty" },
              "action": { "$ref": "#/$defs/nonEmpty" }
            }
          }
        },
        "criteria_coverage": {
          "type": "array",
          "items": {
            "type": "object", "additionalProperties": false,
            "required": ["id","status"],
            "properties": {
              "id": { "$ref": "#/$defs/nonEmpty" },
              "status": { "type": "string", "enum": ["satisfied","violated","unknown"] },
              "finding_ids": { "type": "array", "items": { "$ref": "#/$defs/nonEmpty" } },
              "evidence_refs": { "type": "array", "items": { "$ref": "#/$defs/nonEmpty" } }
            }
          }
        }
      }
    },
    "verdict": {
      "type": "object", "additionalProperties": false,
      "required": ["schema_version","packet_digest","findings_digest","semantic"],
      "properties": {
        "schema_version": { "const": "1.0.0" },
        "packet_digest": { "$ref": "#/$defs/digest" },
        "findings_digest": { "$ref": "#/$defs/digest" },
        "semantic": { "type": "string", "enum": ["APPROVE","REJECT","withheld"] },
        "rationale": { "oneOf": [{ "type": "null" }, { "type": "string" }] }
      }
    }
  }
}
```

```ts
import { Type, type TSchema } from "@sinclair/typebox"

const digest = () => Type.String({ pattern: "^sha256:[a-f0-9]{64}$" })
const nonEmpty = () => Type.String({ minLength: 1 })
const timestamp = () => Type.String({ format: "date-time", pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}(?::\\d{2}(?:\\.\\d+)?)?(?:Z|[+-]\\d{2}:\\d{2})$" })
const closed = <const P extends Record<string, TSchema>>(properties: P) => Type.Object(properties, { additionalProperties: false })
const literals = <const V extends readonly string[]>(values: V) => Type.Union([...values].map((v) => Type.Literal(v)))

const observation = () => closed({ ref: nonEmpty(), digest: digest() })
const predicateResult = () => closed({ id: nonEmpty(), result: literals(["pass", "fail", "unknown", "error", "not_applicable"]), message: Type.Optional(Type.String()) })
const derivedFrom = () => closed({ kind: literals(["receipt", "artifact"]), id: nonEmpty(), digest: digest() })
const receiptCommon = () => ({
  schema_version: Type.Literal("1.0.0"),
  id: nonEmpty(),
  created_at: timestamp(),
  producer: closed({ name: nonEmpty(), version: nonEmpty() }),
  subject: closed({ repo: nonEmpty(), base: Type.Union([digest(), Type.Null()]), tree: digest() }),
  inputs: Type.Array(observation()),
  policy_digest: digest(),
  execution_identity: closed({ model: nonEmpty(), harness: nonEmpty(), prompt_context: nonEmpty(), fixtures_skills: nonEmpty(), isolation: nonEmpty(), environment: nonEmpty() }),
  grading_identity: closed({ oracle_assertions: nonEmpty(), rubric: nonEmpty(), judge: nonEmpty(), scoring_policy: nonEmpty() }),
  results: Type.Array(predicateResult()),
})
export const evidenceReceiptSchema = () => {
  const derived = closed({ ...receiptCommon(), evidence_basis: Type.Literal("derived_grading"), derived_from: derivedFrom() })
  const other = closed({ ...receiptCommon(), evidence_basis: literals(["execution", "replay"]), derived_from: Type.Optional(Type.Null()) })
  return Type.Union([derived, other])
}

export const packetSchema = () => closed({
  schema_version: Type.Literal("1.0.0"),
  id: nonEmpty(),
  created_at: timestamp(),
  subject: closed({ base: nonEmpty(), head: nonEmpty(), working_tree_digest: digest(), reviewed_subject_digest: digest() }),
  spec: closed({
    id: nonEmpty(),
    digest: digest(),
    scope: Type.Array(nonEmpty(), { minItems: 1 }),
    criteria: Type.Array(closed({ id: Type.String({ pattern: "^AC-[1-9]\\d*$" }), text_digest: digest() }), { minItems: 1 }),
  }),
  policy_digest: digest(),
  diff: closed({ files: Type.Array(nonEmpty()) }),
  checks: Type.Array(closed({ id: nonEmpty(), required: Type.Boolean(), approval: Type.Optional(Type.Boolean()), accepted_bases: Type.Optional(Type.Array(literals(["execution", "replay", "derived_grading"]), { minItems: 1 })) })),
  evidence: Type.Array(Type.Object({}, { additionalProperties: true })),
  exceptions: Type.Array(closed({
    predicate: nonEmpty(), subject_digest: digest(), spec_digest: digest(), scope: Type.Array(nonEmpty(), { minItems: 1 }),
    reason: nonEmpty(), authorized_by: nonEmpty(), expires_at: Type.Optional(Type.Union([Type.Null(), timestamp()])),
  })),
})

const findingBase = () => ({
  id: nonEmpty(), severity: literals(["blocking", "should-fix", "nit"]),
  criterion_refs: Type.Optional(Type.Array(nonEmpty())), rule_ref: Type.Optional(nonEmpty()),
  file: nonEmpty(), line: Type.Integer({ minimum: 1 }), evidence_refs: Type.Array(nonEmpty(), { minItems: 1 }),
  expected: nonEmpty(), observed: nonEmpty(), action: nonEmpty(),
})
const findingVariants = () => Type.Union([
  closed({ ...findingBase(), criterion_refs: Type.Array(nonEmpty(), { minItems: 1 }) }),
  closed({ ...findingBase(), rule_ref: nonEmpty() }),
])
const coverage = () => closed({
  id: nonEmpty(), status: literals(["satisfied", "violated", "unknown"]),
  finding_ids: Type.Optional(Type.Array(nonEmpty())), evidence_refs: Type.Optional(Type.Array(nonEmpty())),
})
export const findingsSchema = () => closed({
  schema_version: Type.Literal("1.0.0"),
  packet_digest: digest(),
  findings: Type.Array(findingVariants()),
  criteria_coverage: Type.Array(coverage()),
  findings_digest: digest(),
})

export const verdictSchema = () => closed({
  schema_version: Type.Literal("1.0.0"),
  packet_digest: digest(),
  findings_digest: digest(),
  semantic: literals(["APPROVE", "REJECT", "withheld"]),
  rationale: Type.Optional(Type.Union([Type.Null(), Type.String()])),
})
```
