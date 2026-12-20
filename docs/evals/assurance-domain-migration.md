# Assurance review-gate and implementation-receipt pure typed extraction — model-free verification

Model-free evidence for `SPEC-0201` (`V2.29.0`, issue `#121` slice C1,
`TASK-227`). This slice extracts the pure review-gate validation, digest,
assessment/enforced-boundary eligibility and implementation-receipt relevance /
typed-obligation / projection logic from the legacy `.mjs` modules into strict
Node 24 erasable TypeScript:
`src/capabilities/evidence/review-gate.ts` and
`src/capabilities/evidence/implementation-receipt.ts`. The legacy paths
`scripts/lib/review-gate.mjs` and `scripts/lib/implementation-receipt.mjs`
remain compatibility interfaces with the same export surface, digests, return
and error shapes, decisions, disclosures, obligations and CLI behavior.

No model, network response, paid draw, run directory, new runtime dependency,
package/lock/CI/schema/version/field/authority change, CLI verb, skill edit,
historical evidence/spec/ADR rewrite, `docs/README.md` edit or tag was made.
Existing review-gate, implementation-receipt, review-collector,
review-enforcement and review-integration tests and all frozen fixtures are
unmodified and green. Host observed: `Darwin arm64`, Node `v24.22.3`, npm
`11.19.1`, Git `2.56.1`; Linux and Windows were not measured.

## Frozen baseline artifacts and hashes

Observed before replacing the original `.mjs` implementations at base commit
`67a6262` (`chore(specs): record SPEC-0200 task and metrics`):

| Artifact | Pre-extraction SHA-256 | Post-extraction SHA-256 | Post lines |
| --- | --- | --- | --- |
| `scripts/lib/review-gate.mjs` | `98ae8fa3f11174227b91ac878acdebb697e0692392cdaec2a6205d90e961a95f` (1497 lines) | `e0386acb67a6749bf105a857d2a216c6b159e412df6ac7ae3418be6efffb575b` | 25 |
| `scripts/lib/implementation-receipt.mjs` | `a26d14c2a65e25eda0e32ab82347dc0b25ee245efb8e9ffcd853593666ef2bdf` (1156 lines) | `3ef6bbe3b3b89b26dc57b7d131c198d1684521c58d3b3fcb3b467409122eaea8` | 31 |
| `src/capabilities/evidence/review-gate.ts` | — (new) | `6d811c7a083bc99eda3d56b4296a66d7189ee41864000a3bf894f8ca1320a73e` | 1864 |
| `src/capabilities/evidence/implementation-receipt.ts` | — (new) | `bfbf96a2e35d4f97f3d9ceffda134c76c01e3eea2942594dcd2844a8724c71d2` | 1999 |
| `scripts/lib/assurance-domain-typed.test.mjs` | — (new) | `5e9d42665b1abb3decba0472f24868deea01648b790aadbe0c0a9f37694fb8d5` | 989 |

Frozen unmodified tests and fixtures (asserted by the new test; exact expected
SHA-256 values are recorded in `scripts/lib/assurance-domain-typed.test.mjs`):
`scripts/lib/review-gate.test.mjs` (`d74798be…`),
`scripts/lib/implementation-receipt.test.mjs` (`eb5852b6…`),
`scripts/lib/review-collector.test.mjs` (`d8d0b44f…`),
`scripts/lib/review-enforcement-e3.test.mjs` (`07c6ff91…`),
`scripts/lib/review-integration.test.mjs` (`8e384ab1…`),
`scripts/lib/fixtures/implementation-receipts.json` (`4ab525da…`, 56 cases),
all 13 `contracts/review/fixtures/*.json` files (13 hashes),
`docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md`
(`2d19a3a3…`),
`docs/decisions/ADR-0008-narrow-pure-kernel.md` (`dbd7564b…`) and
`docs/analysis/evidence/domain-context-map.md` (`9f474e1b…`).

## Module responsibility, imports and exports

| File | Responsibility | Runtime imports | Wrapper-exported runtime names |
| --- | --- | --- | --- |
| `src/capabilities/evidence/review-gate.ts` (1864 lines) | Pure packet/findings/verdict validation, canonical digest helpers, assessment gate, explicit enforced review boundary, coverage support resolution and exception/authority checks | `node:crypto`, `./contract.ts`, `./eligibility.ts` | 14 frozen names: `SCHEMA_VERSION`, `SEVERITIES`, `VERDICT_STATES`, `COVERAGE_STATUSES`, `isValidReviewTimestamp`, `digestOf`, `packetDigest`, `findingsDigest`, `verdictDigest`, `validatePacket`, `validateFindings`, `validateVerdict`, `evaluateReviewGate`, `evaluateEnforcedReviewBoundary` |
| `src/capabilities/evidence/implementation-receipt.ts` (1999 lines) | Pure receipt parsing, digest/scope/read-snapshot binding, caller-context eligibility, AC/OB support projection, exception/chronology evaluation and receipt rendering; observed test-run evaluator and TDD transcript reader are injected by the wrapper | `node:crypto`, `../../kernel/contracts/markdown.ts`, `./eligibility.ts` | 9 frozen names: `SCHEMA_VERSION`, `PRODUCER`, `EXCEPTION_KINDS`, `TEST_WAIVER_KINDS`, `CRITERION_STATUSES`, `OBLIGATION_DISPOSITIONS`, `projectImplementationReceipt`, `validateImplementationReceipt`, `renderImplementationReceipt` |
| `scripts/lib/review-gate.mjs` (25 lines) | Compatibility re-export only; no implementation, state or effects | `../../src/capabilities/evidence/review-gate.ts` | all 14 frozen names, reference-identical to the typed exports |
| `scripts/lib/implementation-receipt.mjs` (31 lines) | Compatibility wrapper: re-exports constants/renderer and injects the legacy observed test-run evaluator (`skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs::evaluateTestRun`) and TDD transcript reader (`./tdd-signature.mjs::signature`) into the pure projector | `../../skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs`, `../../src/capabilities/evidence/implementation-receipt.ts`, `./tdd-signature.mjs` | all 9 frozen names; constants/renderer are reference-identical, `validateImplementationReceipt === projectImplementationReceipt`, projector composes the injected adapters |
| `scripts/lib/assurance-domain-typed.test.mjs` (989 lines) | 7 model-free invariant/parity/monotonicity/authority/direct-stored/purity tests with isolated temp store fixtures removed in `finally` | test-only Node built-ins, wrappers, typed modules, eligibility, typed/skill adapters and existing store-IO helpers | n/a |

Typed import graph (no cycles, no effect modules under `src/capabilities/**`, no
skill imports under `src/capabilities/**`):

```text
scripts/lib/review-gate.mjs
  └── src/capabilities/evidence/review-gate.ts
        ├── node:crypto
        ├── src/capabilities/evidence/contract.ts        (no imports)
        └── src/capabilities/evidence/eligibility.ts
              └── src/capabilities/evidence/contract.ts
scripts/lib/implementation-receipt.mjs
  ├── src/capabilities/evidence/implementation-receipt.ts
  │     ├── node:crypto
  │     ├── src/kernel/contracts/markdown.ts             (pure kernel, no imports)
  │     └── src/capabilities/evidence/eligibility.ts
  │           └── src/capabilities/evidence/contract.ts
  ├── scripts/lib/tdd-signature.mjs
  │     └── src/capabilities/evidence/tdd-signature.ts  (pure, node:crypto only)
  └── skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs
        (existing allowed reverse-skill debt edge, unchanged)
```

`src/capabilities/evidence/context.ts` query/context rendering, collector/store
IO, evidence contract, skills and all other modules remain untouched and
separate.

## Type and state invariants

- **Validation state:** `ReviewValidationResult` is discriminated as
  `{ ok: true; errors: [] }` or `{ ok: false; errors: { code, field, message }[] }`;
  named malformed/unknown/digest/binding errors preserve the legacy codes,
  fields, messages and ordering.
- **Outcome state:** `ReviewOutcomeState` distinguishes `pass`, `fail`,
  `unknown`, `error` and `not_applicable`. In the assessment gate, required
  `fail` yields `deny`/`required_predicate_failed`; `unknown`, `error`,
  `not_applicable` and missing evidence each yield `incomplete` with distinct
  reason codes; `not_applicable` never self-exempts a required predicate.
- **Gate decision order:** `deny` > `incomplete` > `requires_approval` > `allow`
  in both `evaluateReviewGate` and `evaluateEnforcedReviewBoundary`; the
  enforced boundary keeps current observations, caller authority and protected
  handover separate from packet claims and never returns an enforced `allow` from
  packet/fixture authority.
- **Coverage support state:** `CoverageSupportState` distinguishes
  `deterministic`, `semantic`, `mixed` and `unknown`. Semantic support comes only
  from explicit caller judgments and is disclosed as semantic judgment, not
  deterministic proof; semantic-only coverage requires a caller-declared
  subjective criterion; prototype-key observation names resolve to `unknown`.
- **Exception state:** `EnforcedExceptionState` distinguishes `authorized`,
  `unauthorized`, `mismatched`, `expired` and `expiry_unchecked`. A matching
  authorized exception yields `requires_approval` only, never `allow`; enforced
  mode requires a valid independent `now` when an exception has an expiry.
- **Observation/provenance state:** `ObservedBoundaryState` separates
  `current-observed` protected handover from unknown/missing/incomplete
  observation and forged handover. `ReceiptProvenanceState` preserves
  `declared`, `structurally_validated`, `observed`, `independently_verified` and
  reserved `attested` as distinct values. Allowlisting is compatibility
  metadata only; storage, structural validity and packet-embedded receipts never
  raise provenance to `observed` or `enforce_eligible`.
- **Implementation receipt state:** `CriterionStatus` (`pass`/`fail`/`unknown`/
  `waived`), `ObligationDisposition` (`satisfied`/`violated`/`unknown`/`waived`),
  `SupportKind` (`none`/`deterministic`/`semantic`/`mixed`) and
  `CriterionOutcomeState`/`ObligationOutcomeState` discriminate verified,
  failed, unknown and waived outcomes. `CanonicalChronology` distinguishes
  observed boolean chronology from unknown chronology; chronology claims without
  an observed transcript fail closed and chronology is never a pass condition.
  `quality_claim` stays `not_claimed` and `semantic_equivalence` stays
  `unknown`; semantic support is labelled `info` and never promoted to
  deterministic proof.
- **Wrapper parity:** all wrapper constants and frozen lists are reference-
  identical to the typed exports; the review wrapper is a pure re-export; the
  receipt wrapper's projector is verified against the typed projector with the
  injected adapters on all 56 frozen fixture cases, including exact JSON field
  order and renderer output.
- **Active typed contracts:** every declared state union is wired into module
  helpers, return types or predicate tables rather than left declaration-only:
  `ReviewOutcomeState` by `reviewOutcomeFor` and the predicate outcome table;
  `CoverageSupportState` by `CoverageEvidenceResolution` and
  `coverageSupportState`; `ReceiptProvenanceState` by `receiptProvenanceState`
  on classification disclosures; `ObservedBoundaryState` by
  `observeProtectedHandover`; `EnforcedExceptionState` by
  `exceptionExpiryState`; `CriterionOutcomeState` and `ObligationOutcomeState`
  by `criterionSummaryState`/`obligationSummaryState` and the disposition loops.
  Wrapper exports, runtime values, digests and error shapes are unchanged.

## Observed negative, authority, monotonicity and equivalence outcomes

- **Assessment monotonicity:** baseline healthy fixture `allow`; removing a
  required receipt result or all evidence -> `incomplete`
  (`missing_required_predicate`); replacing a pass with `fail` -> `deny`
  (`required_predicate_failed`); with `unknown`/`error`/`not_applicable` ->
  `incomplete` with distinct named codes; adding a blocking finding -> `deny`
  (`blocking_finding`); stale receipt subject -> `deny` (`stale_subject`);
  removing caller trusted producers -> `deny` (`untrusted_producer`); out-of-
  scope diff -> `deny` (`scope_violation`); semantic `REJECT` -> `deny`;
  `withheld` -> `incomplete`. No removal or tampering improves the decision.
- **Enforced boundary monotonicity:** baseline healthy observations and caller
  authority `allow`; missing observations -> `incomplete`
  (`missing_observation`); stale observed subject -> `deny` (`stale_subject`);
  forged plain handover -> `deny` (`invalid_receipt_provenance`); packet with a
  removed required check -> `deny` (`removed_required_check`); added blocking
  finding -> `deny` (`blocking_finding`). Packet/fixture authority fields are
  ignored.
- **Explicit state distinctions:** deterministic coverage support is disclosed
  for `AC-1`; caller semantic judgment/subjective declaration yields semantic
  support; combined check+semantic refs yield mixed support; unresolved coverage
  yields unknown support; semantic-only non-subjective coverage denies
  (`semantic_support_not_subjective`). Exception authorized/unauthorized/
  mismatched/expired/unchecked paths produce the distinct decisions, reason
  codes and disclosures asserted above.
- **Authority boundary (ADR-0009):** a structurally valid receipt classifies as
  `structurally_validated` with `enforce_eligible: false`; allowlisting changes
  only `allowlisted`, never level or enforce eligibility; a plain forged
  handover object remains `structurally_validated`; only a protected
  caller-controlled handover yields `observed`/`enforce_eligible: true`;
  malformed receipt claims stay `declared`. Assessment without trusted
  producers denies with `untrusted_producer` even when stored/structurally
  valid. Implementation receipt trusted evidence fails with `untrusted-evidence`
  when caller trusted producers are empty; stale evidence fails with
  `stale-evidence`; gate-denied/incomplete/requires-approval evidence never
  passes.
- **Digest edge input parity:** `digestOf` passes the canonical value unchanged
  into the native hash update, so top-level function/symbol inputs that custom
  canonical JSON cannot serialize retain the native Node `TypeError` shape
  (`code: ERR_INVALID_ARG_TYPE` and the same message as a native
  `createHash("sha256").update(undefined)` oracle, asserted by the new test)
  instead of a substituted custom error message.
- **Implementation receipt fixture parity:** 56 frozen cases (8 accepted, 48
  rejected) match typed and wrapper projections, JSON output, renderer output
  and frozen expected codes without mutating inputs. Verified deterministic,
  semantic, semantic-only, waived (`documentation_only`/`spike`) and
  unauthorized-waiver states; failed/unknown/violated dispositions; no-tests,
  collection-error, timeout, unknown-outcome and missing-test-evidence failures;
  observed vs unknown chronology and mismatch/unverified chronology refusals.
- **Direct-versus-stored review packet equivalence:** with isolated temp
  project store fixtures (removed in `finally`), `valid-reused-receipt.json`
  canonical digest remains
  `sha256:110a602f723701cb813ce95e60ff40ad6560edf4de573b9a07cae89047580153`
  and stored exact-byte digest remains
  `sha256:18aa1d89688d87c5e32b0db7ccce4d4c2b79d45c880dc5e968802b2cd07d1648`.
  Direct and loaded packets produce identical typed assessment (`allow` with
  caller authority) and enforced-boundary outcomes; without caller trusted
  producers both deny identically with `untrusted_producer`, and stored evidence
  stays `structurally_validated`/`allowlisted: true`/`enforce_eligible: false`.

## Exact commands and results

All commands were model-free and run from the worktree root. The pinned local
dev dependency closure was installed in the worktree by the same `npm ci` step
the pipeline lint/pre-commit uses (`node_modules` is ignored and uncommitted;
`package.json`/lock were not changed). Counts below are observed runs:

```sh
npm ci --ignore-scripts --no-audit --no-fund --silent
# exit 0

node --test scripts/lib/assurance-domain-typed.test.mjs
# tests 7, pass 7, fail 0

node --test scripts/lib/review-gate.test.mjs
# tests 15, pass 15, fail 0

node --test scripts/lib/implementation-receipt.test.mjs
# tests 9, pass 9, fail 0

node --test scripts/lib/review-collector.test.mjs
# tests 22, pass 22, fail 0

node --test scripts/lib/review-enforcement-e3.test.mjs
# tests 8, pass 8, fail 0

node --test scripts/lib/review-integration.test.mjs
# tests 9, pass 9, fail 0

node --test scripts/lib/evidence-adapter.test.mjs
# tests 3, pass 3, fail 0

node --test scripts/lib/evidence-store-io.test.mjs
# tests 19, pass 19, fail 0

node --test scripts/lib/evidence-context.test.mjs
# tests 20, pass 20, fail 0

node --test scripts/lib/evidence-contract.test.mjs
# tests 13, pass 13, fail 0

node --test scripts/lib/evidence-contract-typed.test.mjs
# tests 12, pass 12, fail 0

node --test scripts/lib/release-archive.test.mjs
# tests 15, pass 15, fail 0

node --test scripts/lib/*.test.mjs
# tests 671, pass 671, fail 0

node --test scripts/lib/evals/*.test.mjs
# tests 575, pass 575, fail 0

node --test skills/bootstrap-project-harness/scripts/*.test.mjs
# tests 90, pass 90, fail 0

node scripts/check-sensor-parity.mjs
# 2/2 fixtures in parity

npx tsc --noEmit
# TypeScript: No errors found (exit 0)

npm run --silent boundaries
# ✔ no dependency violations found (153 modules, 478 dependencies cruised)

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

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0201-assurance-review-gate-and-implementation-receipt-pure-typed-predicates.md --base HEAD~1
# checked after the local commit; exit 0 (0 errors) with the pre-existing
# depends_on-asymmetric warning targeting SPEC-0201's depends_on on SPEC-0200
# (SPEC-0200, unmodified, does not list SPEC-0201 in blocks)

npm run --silent lint
# Scanned 18 SKILL.md across 1 roots. All clear.

npm run --silent selftest
# exit 0 (eval check, evals tests 575/575, lib tests 671/671,
# bootstrap tests 90/90, sensor parity 2/2, check-evidence 6 docs/0 findings)

git diff --check
# no whitespace errors
```

Changed files (exactly the seven declared paths; verified with
`git diff --name-only HEAD~1`):

- `src/capabilities/evidence/review-gate.ts`
- `src/capabilities/evidence/implementation-receipt.ts`
- `scripts/lib/review-gate.mjs`
- `scripts/lib/implementation-receipt.mjs`
- `scripts/lib/assurance-domain-typed.test.mjs`
- `docs/evals/assurance-domain-migration.md`
- `docs/specs/active/SPEC-0201-assurance-review-gate-and-implementation-receipt-pure-typed-predicates.md`

Committed locally on
`pdlc/SPEC-0201-assurance-review-gate-and-implementation-receipt-pure-typed-predicates`
in one commit against base `67a6262`; the repository pre-commit hook ran without
bypass and was green; no push or tag was made.

## Remaining effect/injection seams (slice C2) and limits

- `evaluateTestRun` remains the existing skill-local adapter; it is injected by
  `scripts/lib/implementation-receipt.mjs` and never imported by
  `src/capabilities/**`. The legacy reverse-skill debt edge
  `scripts/lib/implementation-receipt.mjs -> skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs`
  is unchanged and still explicit in `.dependency-cruiser.mjs`; removing it
  requires a later approved package/adapter decision or a repository-owned
  evaluator.
- `readTddSignature` is likewise injected by the wrapper through the unchanged
  `scripts/lib/tdd-signature.mjs` compatibility path; kernel `parseFrontmatter`
  stays a pure kernel import. Collector git/filesystem observation, store IO,
  protected handover creation and query/context rendering remain in their
  existing `scripts/lib` adapters and are not moved into `src/capabilities/**`
  in this slice; they are the seams for later collector/store adapter slices.
- `review-gate.ts` and `implementation-receipt.ts` validate only caller-supplied
  inputs and return assessments/findings; they write no state, flip no statuses,
  infer no approval and grant no merge/push/trust authority. Protected receipt
  handover remains a process-local WeakMap boundary, not a signature, PKI,
  attestation service or sandbox; same-user filesystem/process permissions
  remain outside its guarantee. Allowlisting remains compatibility metadata.
- Rollback note: if parity or native Node 24 execution had failed, the original
  base-commit `.mjs` implementations could be restored at the unchanged wrapper
  paths with no schema, CLI, authority or dependency effect; the typed files
  are additive modules behind the same wrappers.
- Observed only on Darwin arm64 with Node `v24.22.3`; Linux/Windows, external
  consumer archives, production bundles, a full collector/reviewer journey,
  formal property/mutation suites (`SPEC-0203/0206`) and behavioural/paid evals
  were not run or verified. No security, sandbox, performance or behavioural
  claim beyond the observed model-free commands and tests is made.
