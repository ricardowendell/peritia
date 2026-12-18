# Relevant evidence binding, review coverage and schema/lineage parity (SPEC-0174)

Model-free evidence for the V2.20.0 slice that closes #107 I3/I6 after
`SPEC-0173`. All validation is pure, deterministic and dependency-free; no
model/network call, paid draw, schema version bump, frozen fixture rewrite or
policy/CI change was made. Protocol details and compatibility rules are in
`docs/analysis/evidence/relevance-lineage.md`.

## Pinned inputs

| Field | Value |
| --- | --- |
| Implementation receipt validator | `scripts/lib/implementation-receipt.mjs` (schema `1.0.0`, producer `implementation-receipt`) |
| Receipt fixtures | `scripts/lib/fixtures/implementation-receipts.json` (47 -> 56 cases) |
| Receipt tests | `scripts/lib/implementation-receipt.test.mjs` (9 tests) |
| Evidence contract | `scripts/lib/evidence-contract.mjs` (schema `1.0.0`), `contracts/evidence/evidence.schema.json` |
| Differential fixtures/golden vectors | `contracts/evidence/fixtures/schema-parity.json` (16 cases, 17 golden vectors, 2 regrade cases) |
| Evidence contract tests | `scripts/lib/evidence-contract.test.mjs` (13 tests) |
| Review gate | `scripts/lib/review-gate.mjs`, `scripts/lib/review-gate.test.mjs` (15 tests) |
| Frozen artifacts untouched | `contracts/review/fixtures/` (13), `contracts/review/e3/`, `contracts/evidence/fixtures/*.json`, historical evidence pages |
| Node | v24.22.3 |

## Exact commands and results

```sh
node --test scripts/lib/implementation-receipt.test.mjs
# 9 tests, 9 pass, 0 fail

node --test scripts/lib/evidence-contract.test.mjs
# 13 tests, 13 pass, 0 fail

node --test scripts/lib/review-gate.test.mjs
# 15 tests, 15 pass, 0 fail

node --test scripts/lib/*.test.mjs
# 416 tests, 416 pass, 0 fail

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged. No findings.
# (pre-existing unverified-target warnings listed; exit 0)

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0174-relevant-evidence-lineage.md --base HEAD~1
# ok <worktree>/docs/specs/active/SPEC-0174-relevant-evidence-lineage.md — contract holds
```

## Behaviour verified

| Area | Evidence | Result |
| --- | --- | --- |
| Unrelated passing run | `unrelated-green-run` fixture: receipt cites passing `run:lint` not eligible for AC-1 | rejected `ineligible-evidence-ref` |
| Missing/invalid eligibility | `missing-eligibility`, `invalid-eligibility-shape`, `unresolved-eligibility-ref`, `unknown-eligibility` path | rejected with named findings |
| Run binding | `unbound-run`, `stale-run-binding`, `oracle-mismatch-run` fixtures plus test mutations for stale policy/input and missing oracle | rejected; unbound passing runs cannot resolve AC/OB |
| Evidence binding | `valid-trusted-evidence` plus test mutations for oracle mismatch and unobserved extra input | valid case passes; mismatches rejected (`oracle-mismatch`, `unverified-evidence-input`) |
| Semantic support | `valid-semantic-judgment` (mixed) and `valid-semantic-only` (no synthetic tests) | accepted with `semantic-support`/`semantic-support-only` info findings, `support_summary`, `quality_claim: not_claimed`, `semantic_equivalence: unknown` |
| Existing scenarios | 47 pre-existing fixtures updated with binding/eligibility context fields, original expected codes preserved | all 56 fixture cases match expected ok/codes |
| Enforced coverage resolution | `healthy-diff` refs resolve to observed checks/predicates/receipts/observations | `allow`, `coverage_support: deterministic` disclosure |
| Unresolved/invalid/missing coverage | unresolved ref -> `unresolved_coverage_evidence` + unknown disclosure; empty refs -> `missing_coverage_evidence`; failed predicate -> `invalid_coverage_evidence` | `incomplete`/`deny` fail closed |
| Prototype-key coverage refs | `observation:constructor`, `observation:toString`, `observation:__proto__`, `observation:hasOwnProperty` | rejected `unresolved_coverage_evidence`; never deterministic support |
| Whole-receipt coverage refs | `receipt:<id>` with empty results, all fail, all unknown or mixed pass/fail | rejected `invalid_coverage_evidence`; only non-empty all-pass receipts count |
| Timestamp full validity | differential cases `2026-13-15T00:00:00Z` (numeric month range) and `2026-02-30T00:00:00Z` (calendar day) | schema and runtime both reject `malformed_created_at`; parity test proves agreement |
| Subjective AC semantic judgment | `authority.semanticJudgments` + `authority.subjectiveCriteria` on AC-2 | `allow` with semantic support disclosure; non-subjective semantic-only denies `semantic_support_not_subjective`; missing/wrong/malformed judgment denies |
| Criterion/finding relations | mismatched `finding_ids`, satisfied + blocking finding | denied `coverage_finding_mismatch` / `coverage_contradicts_finding` |
| Frozen assessment | all 13 frozen review fixtures and E3 pure-gate tests | unchanged decisions, reason codes and disclosure codes |
| Legacy advisory coverage | coverage entry without `evidence_refs` | preserved with `coverage_evidence_unresolved` disclosure limit |
| Schema/runtime parity | 16 differential cases in `schema-parity.json` read against published `evidence.schema.json` with a test-only schema reader | absent base, explicit null/digest base, timestamp/calendar validity, derived_from conditionals and unknown fields agree; duplicate predicate ids are honestly documented as standard-schema-accepts/runtime-rejects semantic boundary (`boundary: "semantic"`); named runtime codes checked |
| Golden canonical vectors | 17 vectors in `schema-parity.json` | canonical ordering and SHA-256 digests match, including key-order permutation invariance |
| Regrade lineage | 2 `regrade_cases` plus original/regraded fixture and mutation tests: known-identity compatible case, historical unknown-execution pair, missing digest/id/parent, changed subject/policy/inputs, unknown-vs-concrete model and empty identity | known complete identity passes; explicit unknown execution identity rejected `unknown_execution_identity`; all invalid lineage rejected with named reasons; historical pair remains readable; no mutation/rehash |
| Historical readability | all published evidence fixtures structurally parity-checked; schema version asserted `1.0.0` | readable; no historical artifact rewritten |
| Advisory boundary | `evaluateReviewGate` unchanged; implementation receipt remains advisory | frozen outputs preserved; no enforcement CLI/provenance change |

## Limitations

- This is model-free unit/fixture evidence only: no model judge, network call,
  paid draw or behavioural eval was run (and none is a gate here).
- Semantic support is an explicit caller judgment, not deterministic proof and
  not a semantic-equivalence claim; `semantic_equivalence` remains `unknown`.
- The implementation-receipt validator is an optional, read-only advisory
  helper. It does not replace tests, human review or `pdlc` gates, and the
  enforced review boundary's caller-owned handover remains a process-local trust
  boundary (no PKI/signature claim, per SPEC-0173).
- JSON Schema 2020-12 cannot express per-field uniqueness for predicate ids.
  The published schema therefore structurally accepts duplicate ids (no private
  keyword is claimed to enforce uniqueness); `schema-parity.json` marks that case
  `schema_valid: true, runtime_valid: false, boundary: "semantic"`, the schema
  `$comment` states the limit, and `validateReceiptStructure` rejects
  `duplicate_predicate` as a separate cross-field semantic rule. Schema validity
  alone is therefore not the full structural/semantic contract.
- Legacy coverage entries without `evidence_refs` are still accepted in enforced
  mode for compatibility and disclosed as unresolved; they provide no resolved
  deterministic support.
- Schema/layout migration beyond the current `1.0.0` structural alignment is
  deferred to #106; no schema version was bumped and no historical receipt was
  silently rehashed. No frozen review/E3 fixture, collector, enforcement CLI,
  provenance classification, policy, CI, dependency or tag was changed.
