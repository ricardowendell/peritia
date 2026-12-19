# Evidence contract freeze and pure typed contract extraction — model-free verification

Model-free evidence for `SPEC-0200` (`V2.29.0`, issue `#121` slice B, `TASK-226`).
This slice freezes the existing evidence contract artifacts, canonical JSON
digests, error codes, v1 schema/fixture oracles, direct-vs-stored packet
equivalence and ADR-0009 authority boundary, then extracts the pure strict
TypeScript implementation from `scripts/lib/evidence-contract.mjs` into
`src/capabilities/evidence/{contract,eligibility}.ts` behind the unchanged
compatibility wrapper `scripts/lib/evidence-contract.mjs`.

No model, network response, paid draw, run directory, new runtime dependency,
package/lock/CI change, schema/version/field change, canonical-JSON behavior
change, trust/authority uplift, policy engine, CLI verb, skill edit, historical
evidence/spec/ADR rewrite, `docs/README.md` edit or tag was made. The existing
`evidence-contract.test.mjs` and all downstream consumer tests remain
unmodified. Host observed: `Darwin arm64`, Node `v24.22.3`, npm `11.19.1`,
Git `2.56.1`; Linux and Windows were not measured.

## Frozen baseline artifacts and oracles

Observed before replacing the original `scripts/lib/evidence-contract.mjs`
(base commit `c54c2948adba61239779ad535cc71f9d3d63c48d`). These values are
independent freeze oracles asserted by `scripts/lib/evidence-contract-typed.test.mjs`
except the pre-extraction source hash, which names the replaced 547-line file.

| Artifact | SHA-256 |
| --- | --- |
| Pre-extraction `scripts/lib/evidence-contract.mjs` (547 lines, zero imports) | `77b3d4ed855c872279eb9166be0bb0845e7e60d3f43e267cd2bcedb012ab2926` |
| `scripts/lib/evidence-contract.test.mjs` (unmodified, 13 tests) | `4de44bfab3524a9413a142e662b59c2601d94a798be0793d65c1c87138831ed8` |
| `contracts/evidence/evidence.schema.json` | `967e85544f433d246bb613819d0ec700bd2947cf8b335f52a3505a2a970a3b7c` |
| `contracts/evidence/README.md` | `e2b3c62567cc2e2bb3e155fbf65fd4ff51605f1ec4021ba8aac4ed0b7b59bd10` |
| `docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md` | `2d19a3a37c9e5422f7f4fb6a24c9b37776539220a62455ad7fd94590903d3861` |
| `docs/analysis/evidence/domain-context-map.md` | `9f474e1bf27f9452c967cf9c2f8a737ee2a647e69c4cc705b66090fed3f0d244` |
| `contracts/evidence/fixtures/schema-parity.json` | `da1bb124a19322b0036f2b83680cbeb2f7c0d7e3d44c1629744454a08f9d347b` |
| `contracts/review/fixtures/valid-reused-receipt.json` | `98a32f5e89c3ea5b33a9f145f70cde2f4e637b5a7bf06edda52fc2bfd4dc0cf3` |

Frozen receipt fixtures (8 files, canonical length/SHA-256):

| Fixture | Canonical length | Canonical SHA-256 |
| --- | --- | --- |
| `valid-receipt.json` | 1226 | `43b4c6489e212a41b68da7a15a7a24e9aa09253855535337886414a80c0b3490` |
| `changed-execution-input.json` | 1365 | `0b5e86a9eb2d911534a97282efd883840713404cec2fc28e83389d26688c0d2a` |
| `forged-untrusted-producer.json` | 1225 | `191c56f5ca5575ff47bfc9a7c863c26d379dee326e45a4c61f2a233b65f98c41` |
| `malformed-missing-producer.json` | 1181 | `95881bbad0837ce88e08bb2aba6dbe589fa202c93d3d07625dc13f008b9afbb6` |
| `mismatched-policy.json` | 1229 | `5cfd5a23119daa074c0f0787ce3dab5d02c67ec7af07ecb1aac19782f7c802c7` |
| `regraded-same-execution.json` | 1353 | `aeba08c1450d8c39aecce4f886c91be4d00f9c114cb58b63bda797e0370905ce` |
| `stale-subject.json` | 1226 | `a9037aef2e05550567ab1001c021bb2d753fcb6a550167499e3d1922e72d71c5` |
| `unknown-required-predicate.json` | 1241 | `4979bdfedcb4744d0e8ff579288acc14b06e27197a7d5840c485433e918a8698` |

Other frozen oracles:

- Published v1 schema remains JSON Schema 2020-12 `1.0.0`; `schema-parity.json`
  holds 16 differential cases, 17 golden canonical vectors and 2 regrade cases.
  The only documented semantic boundary case remains `duplicate-predicate-id`
  (standard schema structurally accepts duplicate predicate ids; runtime rejects
  with `duplicate_predicate`).
- Golden canonical vector `canonical-key-order-invariance` remains
  `{"a":{"b":2,"c":3},"list":["b","a"],"z":1}` with SHA-256
  `82f2433aef19edeeebf622bd4e9a3f2f0836e7cfc873a37dcbfc95a55da9aeea`.
- Existing canonical JSON behavior is frozen exactly rather than replaced by a
  new serializer: `null`/`undefined` at top level render `"null"`; `null` and
  `undefined` object properties render `null`; `-0` renders `0`; non-finite
  numbers render `null`; `1e21` renders `1e+21`; strings use
  `JSON.stringify` escaping (including `\u0000` and lone surrogate `\ud800`);
  arrays keep element order and sparse holes join as `[,1]` for `[ , 1]`;
  object keys sort by UTF-16 code units with `JSON.stringify(key)`; own
  `__proto__`/`constructor` keys stay data; `Date` and `Map` render `{}`;
  null-prototype objects sort keys as usual; top-level function/symbol values
  return `undefined` and BigInt throws `TypeError`. This is the pre-existing
  custom canonical JSON contract, not a claim of complete RFC 8785 coverage.
- Frozen v1 fixture outcomes (structural vs caller-context semantic validation):
  valid/changed-execution/regraded/unknown-required fixtures pass both;
  forged-untrusted-producer/mismatched-policy/stale-subject fixtures pass
  structural and fail semantic with exactly `untrusted_producer`,
  `policy_mismatch`, `stale_subject`; malformed-missing-producer fails both
  with `missing_producer`. Exact codes/fields/messages are asserted for
  structural and context mutations including absent `subject.base`, timestamps,
  `derived_from`, identities, inputs, duplicate predicates and result messages.
- Frozen regrade oracles: `valid-known-identity-regrade` is `compatible`,
  `eligible: true`, `reason: "grading_identity_changed"`; the historical
  unknown-identity oracle is `incompatible`, `eligible: false`, reason
  `unknown_execution_identity`, `unknown_fields` `["model","prompt_context","isolation","environment"]`.
- Direct-vs-stored packet oracle (isolated temp project, existing
  `review-gate`/`evidence-store-io` helpers): `valid-reused-receipt.json`
  packet canonical digest is
  `sha256:110a602f723701cb813ce95e60ff40ad6560edf4de573b9a07cae89047580153`;
  stored exact-byte digest is
  `sha256:18aa1d89688d87c5e32b0db7ccce4d4c2b79d45c880dc5e968802b2cd07d1648`.
  Both direct and loaded packets produce `decision: "allow"`, `reasons: []` and
  disclosure `evidence_basis`; both without caller trusted producers deny
  identically with `untrusted_producer` (storage supplies no authority).

## Module responsibility and import map

| File | Responsibility | Runtime imports | Wrapper-exported names |
| --- | --- | --- | --- |
| `src/capabilities/evidence/contract.ts` (458 lines) | Structural constants/types, shared structural predicates, timestamp validator, v1 structural validator, canonical JSON serialization | none | `SCHEMA_VERSION`, `OUTCOMES`, `EVIDENCE_BASES`, `PROVENANCE_LEVELS`, `PROTECTED_HANDOVER_PROVENANCE`, `ALLOWLIST_COMPATIBILITY_NOTE`, `EXECUTION_KEYS`, `GRADING_KEYS`, `RECEIPT_KEYS`, `RECEIPT_TIMESTAMP`, `isValidReceiptTimestamp`, `validateReceiptStructure`, `canonical` |
| `src/capabilities/evidence/eligibility.ts` (648 lines) | Caller-context receipt validation, pure predicate gate, regrade eligibility, protected caller-controlled handover (module-private WeakMap) and provenance classification | only `./contract.ts` | `validateReceipt`, `evaluateGate`, `regradeEligibility`, `createReceiptHandover`, `isProtectedReceiptHandover`, `readReceiptHandover`, `classifyProducerProvenance`, `classifyReceiptProvenance` |
| `scripts/lib/evidence-contract.mjs` (35 lines) | Compatibility re-export wrapper only; no implementation, state or effects | `../../src/capabilities/evidence/contract.ts`, `../../src/capabilities/evidence/eligibility.ts` | all 21 frozen names above (exact surface) |
| `scripts/lib/evidence-contract-typed.test.mjs` (1508 lines) | 12 model-free freeze/parity/purity/direct-stored/negative tests with isolated temp store fixtures removed in `finally` | test-only Node built-ins, wrapper, typed modules, existing review gate/store IO helpers | n/a |

Import graph (no cycles, no effect or dependency imports):

```text
scripts/lib/evidence-contract.mjs
  ├── src/capabilities/evidence/contract.ts        (no imports)
  └── src/capabilities/evidence/eligibility.ts
        └── src/capabilities/evidence/contract.ts  (only import)
```

Structural versus semantic/context-policy separation:

- Structural (`contract.ts`): constants, types, `canonical`,
  `isValidReceiptTimestamp`, `validateReceiptStructure`, and shared
  object/array/non-empty/list predicates used by both modules. It never reads
  caller trust, subject/policy/input context or a trusted producer set.
- Semantic/context policy (`eligibility.ts`): `validateReceipt` applies caller
  trusted producers, expected subject/base, policy digest and input binding;
  `evaluateGate` applies explicit required-predicate/optional/applicability/
  approval semantics; `regradeEligibility` requires resolved parent digest,
  sufficient artifact, unchanged context and complete known identities; handover
  and provenance classification remain caller-controlled and module-private.
  Allowlisting is compatibility metadata and never raises provenance.
- All 13 structural exports resolve to `contract.ts`; all 8 semantic exports
  resolve to `eligibility.ts`; wrapper exports are reference-identical to the
  typed exports. `src/capabilities/evidence/context.ts` (query/context
  rendering) and all existing consumers remain untouched and separate.

## Exact commands and results

All commands were model-free and run from the worktree root. The full library
run required the pinned local dev dependency closure, installed in the worktree
by the same `npm ci` step the pipeline lint gate/pre-commit hook uses
(`node_modules` is ignored and uncommitted; `package.json`/lock were not
changed):

```sh
npm ci --ignore-scripts --no-audit --no-fund --silent
# exit 0

node --test scripts/lib/evidence-contract.test.mjs
# tests 13, pass 13, fail 0, duration_ms 81.813291 (observed run)

node --test scripts/lib/evidence-contract-typed.test.mjs
# tests 12, pass 12, fail 0, duration_ms 215.038792 (observed run)

node --test scripts/lib/evidence-adapter.test.mjs
# tests 3, pass 3, fail 0

node --test scripts/lib/evidence-store-io.test.mjs
# tests 19, pass 19, fail 0, duration_ms 4081.339958 (observed run)

node --test scripts/lib/review-gate.test.mjs
# tests 15, pass 15, fail 0

node --test scripts/lib/review-collector.test.mjs
# tests 22, pass 22, fail 0, duration_ms 8452.755042 (observed run)

node --test scripts/lib/implementation-receipt.test.mjs
# tests 9, pass 9, fail 0

node --test scripts/lib/evidence-context.test.mjs
# tests 20, pass 20, fail 0, duration_ms 6957.545208 (observed run)

node --test scripts/lib/spec-contract.test.mjs
# tests 14, pass 14, fail 0

node --test scripts/lib/*.test.mjs
# tests 664, pass 664, fail 0, duration_ms 74615.527125 (observed run)

node --test scripts/lib/evals/*.test.mjs
# tests 575, pass 575, fail 0

node --test skills/bootstrap-project-harness/scripts/*.test.mjs
# tests 90, pass 90, fail 0

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity (JS and Python agree)

npm run --silent lint
# Scanned 18 SKILL.md across 1 roots. All clear.

npx tsc --noEmit
# TypeScript: No errors found (exit 0)

npm run --silent boundaries
# ✔ no dependency violations found (151 modules, 472 dependencies cruised)

node scripts/check-docs-assurance.mjs
# ok docs assurance — 6 documents, 2 SVG diagrams, 4 Mermaid blocks,
# 3 external links advisory (not fetched); 0 errors, 0 warnings

node scripts/check-capability-transparency.mjs
# ok capability transparency — 6 documents checked

node scripts/check-catalog.mjs
# ok check catalog — 15 checks, 4 profiles, 7 intentional differences;
# 0 errors, 0 warnings

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b;
# store /Users/wendell/.local/share/opencode/evals/runs

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.
# No findings. (pre-existing unverified-target warnings on stderr)

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0200-evidence-contract-freeze-and-pure-typed-contract-extraction.md --base HEAD~1
# warning depends_on-asymmetric /Users/wendell/code/personal/public/peritia/.lane/trees/SPEC-0200-evidence-contract-freeze-and-pure-typed-contract-extraction/docs/specs/active/SPEC-0200-evidence-contract-freeze-and-pure-typed-contract-extraction.md — depends_on SPEC-0197-evidence-domain-context-map-and-ownership-inventory, but that spec does not list SPEC-0200 in blocks:
# exit 0 (0 errors, 1 pre-existing warning; contract holds; SPEC-0197 unmodified)

npm run --silent selftest
# exit 0 (eval check 137 cases, evals tests 575/575, lib tests 664/664,
# bootstrap tests 90/90, sensor parity 2/2, check-evidence 6 docs/0 findings)

git diff --check
# no whitespace errors

git diff --name-only c54c294...HEAD
# exactly the six declared files (listed below)
```

Changed files (exactly the six declared paths):

- `src/capabilities/evidence/contract.ts`
- `src/capabilities/evidence/eligibility.ts`
- `scripts/lib/evidence-contract.mjs`
- `scripts/lib/evidence-contract-typed.test.mjs`
- `docs/evals/evidence-contract-extraction.md`
- `docs/specs/active/SPEC-0200-evidence-contract-freeze-and-pure-typed-contract-extraction.md`

Committed locally on `pdlc/SPEC-0200-evidence-contract-freeze-and-pure-typed-contract-extraction`
in one commit against base `c54c294` (`git diff --name-only HEAD~1` = the six
declared files). The repository pre-commit hook is configured via
`core.hooksPath=.githooks`; `sh .githooks/pre-commit` exited 0 (skills/eval/lib/
bootstrap/sensor/evidence checks green), and the commit was made without
bypassing hooks. No push or tag was made. Post-extraction artifact hashes observed:

```text
ea228740ade4d3716c236c6f2162bfa0000eff5e60da3de4c9d90359e2654409  src/capabilities/evidence/contract.ts
55f581ed52fc64b33aa08e2d76edcd9521f93a5b9fa5f56c7b0e6988190a6595  src/capabilities/evidence/eligibility.ts
871f49fb80ffffad745e0dd8c914c7363af0765e246f74c29203c664be83c3dc  scripts/lib/evidence-contract.mjs
ef49dabaaf0ced46655ab6c8cb5d05c9d58ab3a8f8ef5cfeba0c49109db5f16e  scripts/lib/evidence-contract-typed.test.mjs
```

## Parity, compatibility wrapper and negative outcomes

- **Export surface parity:** the wrapper exports exactly the frozen 21 runtime
  names; the typed modules add no wrapper exports and each wrapper binding is
  `===` to its single typed implementation export. Constant values, frozen
  arrays, timestamp regex and key/outcome/basis/provenance lists match the
  frozen surface; the regex is intentionally not frozen as before.
- **v1 structural/semantic parity:** all 8 published receipt fixtures, all 16
  `schema-parity.json` cases and both regrade cases produce the frozen
  structural/semantic outcomes, codes and messages; wrapper and direct typed
  calls match; valid-fixture canonical length/digest and 17 golden vectors
  match frozen values.
- **Explicit outcome behavior:** required `unknown` -> `incomplete`
  (`unknown_required_predicate`); `fail` -> `deny`
  (`required_predicate_failed`); `error` -> `incomplete`
  (`error_required_predicate`); producer `not_applicable` -> `incomplete`
  (`not_applicable_required_predicate`) unless the requirement itself is
  optional or inapplicable (`allow`); approval-marked pass ->
  `requires_approval` until caller `approved: true`; missing predicate ->
  `incomplete`; duplicate/conflicting/duplicate-outcome and invalid requirement
  reasons remain explicit; untrusted receipt gate remains `incomplete` with
  `invalid_evidence`.
- **Error codes/refusals:** structural checks preserve named codes/fields and
  messages for malformed receipt/producer/subject/inputs/policy digest/
  identities/basis/derived_from/results/timestamp/unknown fields/duplicate
  predicate/invalid result; caller context preserves `untrusted_producer`,
  `stale_subject` (tree/base), `policy_mismatch`, `missing_input`,
  `mismatched_input`; handover creation preserves its five thrown-message
  refusals (missing adapter, `attested`, invalid provenance, non-array receipts,
  non-object receipt); forged plain handover is rejected and never yields
  observed/independently verified provenance or `enforce_eligible: true` from
  allowlisting alone.
- **Negative stale/forged/removed/unsupported/tampered:** stale-subject receipt
  fails semantic validation and gate is `incomplete`; forged-untrusted
  producer/plain handover stay `structurally_validated`, not observed;
  stored packet tampered bytes -> `digest-mismatch`/`corrupt`; stored packet
  schema `2.0.0` -> `unsupported-version`/`unsupported-version`; removed packet
  artifact -> `missing`/`missing`; regrade rejects changed subject/policy/
  inputs/execution identity, wrong parent id/digest, missing derived_from,
  insufficient artifact, unresolved digest and unknown execution identity.
- **Purity/strictness:** typed modules contain no `any`, `@ts-ignore`,
  `@ts-expect-error`, `@ts-nocheck`, type assertions, `node:` imports or
  effect/API tokens; `contract.ts` has zero imports; `eligibility.ts` imports
  only `./contract.ts`; wrapper contains only re-exports; no cycles.

## Remaining semantic/context-policy seam (slice C) and limits

- `eligibility.ts` still intentionally combines caller-context semantic checks
  (`validateReceipt`, `evaluateGate`, `regradeEligibility`) with protected
  handover/provenance classification because every consumer imports them from
  one `evidence-contract.mjs` surface. `SPEC-0201/0202` can split review-gate /
  implementation-receipt predicates and typed file/store adapters further
  without changing this wrapper surface. `context.ts` query/context rendering
  remains separate and was not edited; no policy engine or authorization model
  was introduced.
- Direct-vs-stored equivalence was observed with an existing frozen review
  fixture in an isolated temp project (temporary directory removed); it is not
  a new full collector/reviewer journey, external consumer archive, production
  bundle or Linux/Windows measurement. No paid/model/behavioural evaluation was
  run, and no formal property or mutation suite is claimed here (`SPEC-0203/0206`
  remain queued).
- Handover branding remains a process-local WeakMap trust boundary, not a
  signature/PKI/attestation/sandbox; nobody with equal filesystem/process
  permissions is defended against. Allowlisting remains compatibility metadata.
- Only the six declared files differ from `c54c294`; no schema/version/field,
  canonical/JCS behavior, error-code, error/return shape, authority, policy,
  dependency, package, lock, CI, historical evidence/spec/ADR or
  `docs/README.md` change was made; no global/repository `.peritia` state was
  written by the new tests and no push/tag was performed.
