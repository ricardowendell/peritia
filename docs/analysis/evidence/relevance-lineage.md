# Relevance binding, support types and evidence lineage

Status: accepted analysis for `SPEC-0174` (`V2.20.0`, issue #107 I3/I6), which
builds on `SPEC-0173` and `ADR-0009`. It defines how implementation evidence and
enforced review coverage are bound to the current subject/policy/inputs/oracle,
how deterministic and semantic support are distinguished, and how the evidence
JSON Schema and runtime rules stay aligned without a new schema family, schema
version, runtime dependency or policy change. Schema-version and layout
migration remains owned by #106; this slice keeps contract version `1.0.0` and
does not rewrite historical receipts.

## Relevant observation binding

Observed records are caller-context observations, never self-declared receipt
fields. For `projectImplementationReceipt({receipt, context})`, the current
binding context is:

| Context field | Meaning | Rule |
| --- | --- | --- |
| `context.subject` | observed `{base, tree}` digests | receipt subject must match; bound runs must carry it |
| `context.policyDigest` | current policy digest | required to bind observed runs/evidence; bound runs must match |
| `context.inputs` | observed input closure (`{ref, digest}` array or map) | required non-empty; bound runs must declare a non-empty subset matching it; evidence receipt inputs must resolve in it |
| `context.oracle` | expected oracle/command identity | required; contains `provider`/`command` for runs and/or `harness`/`oracle_assertions` for evidence receipts |
| `context.runs` | observed local runs | each run must carry `subject`, `policy_digest`, `inputs` and `oracle` binding fields |
| `context.eligibility` | caller-owned AC/OB eligibility map | required for `pass`/`satisfied` dispositions |

A run is bound only when its subject/policy/input/oracle fields match the
current context and the run's own `provider`/`command` match the expected
oracle. A passing run with a missing, stale or mismatched binding never
resolves a deterministic reference. Evidence receipts keep using
`validateReceipt` with the same observed subject/policy/input closure, trusted
producer allowlist and oracle harness/oracle_assertions check; extra receipt
inputs outside the observed closure are rejected as `unverified-evidence-input`.

Named findings for binding and eligibility failures:

- `missing-binding-context` — policy digest, input closure or oracle identity
  absent while observed runs/receipts are present.
- `unverified-run-binding` — run omits subject, policy, inputs or oracle.
- `stale-run-binding` — run subject/policy/input binding does not match current
  observed context.
- `oracle-mismatch` — run or evidence receipt identity does not match the
  expected oracle/command identity.
- `missing-eligibility`, `invalid-eligibility`, `unknown-eligibility`,
  `unresolved-eligibility-ref` — caller eligibility map missing, malformed,
  references an unknown contract id, or names unresolved/non-passing
  deterministic evidence.
- `ineligible-evidence-ref` — receipt cites a passing ref that is not eligible
  for that AC/OB, including unrelated passing lint/test runs.
- `unresolved-evidence`, `unverified-run-binding`, stable outcome codes
  (`failing-test`, `no-tests`, `collection-error`, `test-timeout`,
  `invalid-evidence`, `unknown-test-outcome`) — cited deterministic evidence does
  not resolve or is not passing.

## Caller-context eligibility mapping

`context.eligibility` is owned by the caller/observed context, not by receipt or
findings artifacts. Receipt fields are unchanged (schema `1.0.0`):

```json
{
  "eligibility": {
    "criteria": {
      "AC-1": { "deterministic": ["run:green", "evidence:predicate"] },
      "AC-2": {
        "semantic": {
          "id": "judgment-ac2",
          "statement": "Observed behaviour satisfies subjective AC-2",
          "label": "semantic"
        }
      }
    },
    "obligations": {
      "OB-1": { "deterministic": ["run:green"] }
    }
  }
}
```

Rules:

- Every `pass` criterion and `satisfied` obligation needs an eligibility entry.
- Deterministic entries hold `run:<id>` or `evidence:<predicate>` references;
  each must resolve to bound observed passing evidence. A receipt's cited refs
  must be a subset of the eligible deterministic refs or an eligible
  `semantic:<judgment-id>` reference.
- Semantic entries require a non-empty `id` and explicit `statement` (or
  `rationale`/`reason`). They are labelled `semantic` and reported with an
  informational `semantic-support` finding plus `support_summary` entries; they
  are never promoted to deterministic proof and `quality_claim` remains
  `not_claimed`, `semantic_equivalence` remains `unknown`.
- A semantic-only receipt with no observed passing run/predicate is accepted
  with `semantic-support-only` disclosure, never as a deterministic test claim.
- Passing unrelated lint/test/evidence cannot satisfy an AC/OB; it fails
  `ineligible-evidence-ref` (and no eligible support is counted). Failed,
  unknown, waived and unauthorized dispositions keep their existing stable
  findings and exception rules.

## Review coverage resolution

The pure assessment gate `evaluateReviewGate` and its 13 frozen fixture outputs
are unchanged; assessment stays offline/advisory and does not resolve coverage
refs. `evaluateEnforcedReviewBoundary` resolves
`findings.criteria_coverage[].evidence_refs` against fresh observations and
explicit separately supplied caller authority (`SPEC-0218`, atomic relevance
and CLI-authority repair).

Accepted coverage reference forms are exact, case-sensitive and explicitly
prefixed; each component is a nonempty identifier with no whitespace, `:` or
`#`, and control characters are rejected. Matching is exact without trimming or
Unicode normalization. Bare aliases, whole-receipt `receipt:<id>`,
observation-presence `observation:*`, empty components and extra delimiters
fail closed:

| Ref form | Resolves to | Support |
| --- | --- | --- |
| `check:<id>` | observed current check definition + observed handover predicate outcome | deterministic (requires matching `evidenceEligibility` for that criterion and literal ref; pass only, unless a matching authorized exception waives that failed predicate) |
| `predicate:<id>` | observed handover receipt result | deterministic (same explicit eligibility requirement) |
| `receipt:<receipt-id>#<predicate-id>` | unique observed handover receipt result | deterministic (same explicit eligibility requirement) |
| `semantic:<judgment-id>` | explicit caller `semanticJudgments` entry whose `criterion` matches | semantic caller judgment, never deterministic proof |
| anything else (bare alias, `receipt:<id>`, `observation:*`, empty/extra delimiters) | rejected: `invalid_coverage_evidence_reference` | not support |

- Caller authority must include the strict bound `subject`
  (`reviewed_subject_digest`, `spec_digest`, `policy_digest`),
  `subjectiveCriteria`, `semanticJudgments` and `evidenceEligibility`. A stale
  subject/spec/policy binding denies (`stale_authority_binding`); missing
  authority never restores permissive coverage. The optional CLI
  `--semantic-authority <file>` is enforced-only, supplied separately from
  packet/findings/verdict/stored artifacts, bounded to 1 MiB UTF-8, JSON depth
  32, duplicate-decoded-key-safe parsing and strict schemas; malformed
  invocation/read/JSON/shape exits 2 while well-formed unknown criteria,
  identities, stale bindings or other enforcement failures produce named
  non-allow decisions and exit 1. Existing separately supplied trusted
  producers, exceptions, required checks and time are not overridden by the
  file.
- `evidenceEligibility` entries contain only a `criterion` and a deterministic
  `reference` (`check:`, `predicate:` or `receipt:<id>#<predicate-id>`); the
  exact literal reference must appear in caller eligibility and coverage for
  that criterion. Every referenced item must be authorized and resolve; another
  valid reference cannot mask an invalid or ineligible one. Missing or
  mismatched eligibility denies (`unauthorized_coverage_evidence`), unknown
  observed identities remain incomplete/unresolved
  (`unresolved_evidence_eligibility` / `unresolved_coverage_evidence`), and
  duplicate observed receipt or predicate identities fail closed
  (`ambiguous_observed_identity`) rather than resolving by first match or map
  overwrite. Eligibility entries are checked against freshly observed criteria
  and identities; unknown criteria fail closed.
- `semanticJudgments` entries require exact nonempty identifier `id`,
  `criterion` in the observed spec and nonblank `statement`; legacy aliases
  (`reason`, `rationale`, judgment-level `subjective`) and extra keys are
  rejected. `subjectiveCriteria` declares subjective AC ids and duplicate
  entries are rejected. Semantic-only satisfied coverage requires the criterion
  to be declared subjective, otherwise it denies
  (`semantic_support_not_subjective`); malformed authority fails
  `invalid_semantic_judgment`/`invalid_criterion_authority`; missing or
  mismatched judgment fails `unresolved_semantic_judgment`. An ineligible green
  deterministic reference cannot turn semantic-only coverage into accepted
  mixed support or bypass the subjective-criterion requirement.
- Satisfied coverage with omitted or empty `evidence_refs` cannot yield `allow`
  in current enforcement (`missing_coverage_evidence` for both; legacy omitted
  refs remain readable with the `coverage_evidence_unresolved` disclosure
  limit). Offline assessment and historical artifact readability are unchanged.
  Unresolved deterministic refs yield `incomplete` with
  `unresolved_coverage_evidence` and a `coverage_support_unknown` disclosure; a
  resolved non-passing deterministic result yields `invalid_coverage_evidence`
  (incomplete) unless that predicate has a matching authorized caller
  exception. Existing failing checks, stale observations, semantic rejections
  and exception rules retain fail-closed behavior.
- Disclosures retain per-criterion support type (`coverage_support` with
  `deterministic`, `semantic` or `mixed`; `semantic_support` labels explicit
  judgment as not deterministic proof). JSON output retains the semantic
  judgment disclosure; enforced text output identifies semantic support as
  judgment, not proof. Direct and wrapper CLI modes deliver the same separately
  supplied approved authority; the frozen wrapper `review gate --help` output
  and `cli-contract-v1` fixture are unchanged because the wrapper forwards argv
  unchanged and direct CLI help/docs document the new option.
- Caller eligibility and judgments are accountable assertions: they are
  separate from packet, findings, verdict, stored artifact and receipt claims,
  and do not prove relevance, authenticate identity, establish reviewer
  independence or grant merge authority. Changed bindings require caller and
  reviewer reassessment; the human reviewer independently evaluates mappings
  and judgments.
- Criterion/finding relationships are checked: coverage `finding_ids` must exist
  and their `criterion_refs` must reference that criterion
  (`coverage_finding_mismatch`), a satisfied criterion cannot have a blocking
  finding (`coverage_contradicts_finding`), and violated coverage keeps its
  blocking-finding requirement.

Compatibility boundary: the strict authority and relevance contract applies
only to current enforcement. Assessment-mode parsing (`JSON.parse`), frozen
review fixtures, stored historical artifacts and the `1.0.0` schema versions are
unchanged. Existing enforced callers without the bound authority or explicit
eligibility now receive named non-allow decisions (never a compatibility
fallback); declared enforced tests were updated deliberately to bind subject
digests, use explicit reference forms and supply exact eligibility mappings.

## Schema/runtime structural parity

`contracts/evidence/evidence.schema.json` (JSON Schema 2020-12, `$id` version
`1.0.0`) and `validateReceiptStructure` in `scripts/lib/evidence-contract.mjs`
agree on structural rules. Contextual trust/subject/policy/input checks live
only in `validateReceipt`.

| Rule | Schema | Runtime structural code |
| --- | --- | --- |
| `subject.base` absent | required list includes `base` | `missing_subject_base` |
| `subject.base` null or sha256 | `oneOf` digest / null | accepted |
| `created_at` format | ISO-8601 numeric-range pattern plus `format: "date-time"` calendar validity | `malformed_created_at` (`isValidReceiptTimestamp` validates the same calendar ranges) |
| `evidence_basis: derived_grading` | `if/then` requires one parent object | `invalid_derived_from` |
| other evidence bases | `else` allows only explicit null/absent `derived_from` | `invalid_derived_from` for object |
| unknown fields | `additionalProperties: false` on receipt/subject/result/identities/parent | `unknown_field` |
| duplicate predicate ids | **not schema-enforced**: JSON Schema 2020-12 cannot express per-field uniqueness on array items, so standard schema validation structurally accepts duplicates (`$comment` records this limit) | `duplicate_predicate` — cross-field semantic rule enforced by `validateReceiptStructure` |

`contracts/evidence/fixtures/schema-parity.json` holds 16 differential cases
with expected schema/runtime validity, named runtime codes and an explicit
`boundary` (`structural` vs `semantic` for duplicate predicate ids where the
schema accepts structurally and runtime rejects), plus 17 canonical golden
vectors (`canonical(value)` and its SHA-256) and 2 regrade-lineage cases. The
test file implements a small test-only schema reader for the standard keywords
the contract uses (including `format: date-time` calendar validation) and asserts
the documented schema-accepts/runtime-rejects semantic boundary for duplicate
predicates; the runtime module imports no JSON Schema library.

## Regrade lineage

`regradeEligibility({original, regraded, artifactSufficient, originalDigest})`
now requires all of:

1. both receipts are structurally valid (otherwise `unverifiable_parent` /
   `invalid_regraded_receipt`);
2. a sufficient execution artifact (`insufficient_execution_artifact` is
   `unknown`, never eligible);
3. complete, matching `execution_identity` and `grading_identity`; changed
   execution identity or unknown-vs-concrete identity is incompatible
   (`execution_identity_changed`); empty/incomplete identities are never
   inferred equivalent;
4. unchanged relevant execution context: subject, policy digest and input
   closure must match (`parent_subject_changed`, `parent_policy_changed`,
   `parent_inputs_changed`);
5. `evidence_basis: derived_grading` with one valid parent reference, receipt
   parent id matching the original (`derived_from_mismatch`), and a caller-
   resolved immutable parent digest supplied as `originalDigest`; an absent
   digest is `unresolved_parent_digest`, a mismatch is
   `derived_from_digest_mismatch`; and
6. no explicit `"unknown"` value in any execution-identity field on either
   receipt — matching declared unknowns are not inferred equivalent, so
   consequential reuse is rejected as `unknown_execution_identity` with the
   offending `unknown_fields`. A compatible case requires complete known
   execution identity (see `regrade_cases` in `schema-parity.json`).

Compatible results report `semantic_equivalence: "unknown"` and
`execution_identity_equivalence: "declared_equal"`. Historical fixtures with
explicit unknown execution fields (for example the existing
`valid-receipt.json` / `regraded-same-execution.json` pair) remain valid,
readable and structurally unchanged, but are ineligible for consequential
regrade reuse; nothing is rehashed or rewritten and schema version stays
`1.0.0`.

## Compatibility and #106 coordination

- Existing receipt/finding/packet/verdict schema versions stay `1.0.0`. No new
  schema family, evidence field, obligation semantics engine, runtime
  dependency, collector/enforcement CLI or provenance classification change.
- Historical evidence fixtures (`contracts/evidence/fixtures/`), frozen review
  fixtures, E3 corpus and old evidence pages are untouched.
- Implementation-receipt fixtures expanded from 47 to 56 cases by adding
  binding fields (`policy_digest`, `inputs`, `oracle`, run bindings) and
  caller-context `eligibility` to existing scenarios while preserving their
  original meaning, plus nine cases for unrelated green evidence, missing/invalid
  eligibility, unresolved eligibility refs, unbound/stale/oracle-mismatched runs
  and explicit semantic (mixed and semantic-only) support.
- Any future incompatible schema/layout migration (including changing the
  absent-base rule, timestamp format or unique predicate representation) is
  coordinated through #106; this slice only aligns the current `1.0.0`
  structural rules and documents the boundary.

## Related records

- [`docs/specs/active/SPEC-0174-relevant-evidence-lineage.md`](../../specs/active/SPEC-0174-relevant-evidence-lineage.md)
- [`docs/analysis/evidence/enforcement-boundary.md`](enforcement-boundary.md)
- [`docs/evals/evidence-lineage.md`](../../evals/evidence-lineage.md)
- [`contracts/evidence/README.md`](../../../contracts/evidence/README.md)
