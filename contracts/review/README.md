# Review packet and fail-closed gate (v1.0.0)

The portable review boundary for M1 (`SPEC-0126`): `ReviewPacket` binds the
reviewed subject and evidence, `ReviewFindings` carries interpreted issues and
AC dispositions, `ReviewVerdict` carries only the reviewer's semantic decision,
and `ReviewGateDecision` is the pure fail-closed policy result. Canonical terms
are in [`docs/glossary.md`](../../docs/glossary.md). This slice does not collect
git state, run checks, change `review-code`, or depend on pdlc.

## Artifact chain

```text
ReviewPacket --digest--> ReviewFindings --digest--> ReviewVerdict --> ReviewGateDecision
     (evidence only)       (issues + AC coverage)      (semantic only)     (authorization)
```

Digests are canonical SHA-256 over the JSON artifact (`canonical` key order from
`scripts/lib/evidence-contract.mjs`): `packet_digest` covers the whole packet,
`findings_digest` covers the findings artifact without its stored
`findings_digest` field, and the verdict references both. Any mismatch denies.

### ReviewPacket

Strict fields: `schema_version` (`1.0.0`), `id`, `created_at`, `subject`,
`spec`, `policy_digest`, `diff`, `checks`, `evidence`, `exceptions`.

- `subject`: `base`, `head`, `working_tree_digest` and
  `reviewed_subject_digest` (SHA-256 digests for the latter two).
- `spec`: `id`, `digest`, `scope` paths and `criteria` as positional
  `AC-1..AC-n` entries with `text_digest`. Scope uses the existing
  `speccheck.mjs` `files:` semantics: exact path, or trailing `/` subtree.
  IDs are positional within one spec digest, not stable across revisions;
  REASONS/#40/#39 later adds stable obligation identity.
- `diff.files`: changed paths checked against `spec.scope`.
- `checks`: descriptions `{id, required, approval?, accepted_bases?}` where `id`
  is the predicate id in embedded receipts; unique ids.
- `evidence`: canonical `EvidenceReceipt` records from the SPEC-0121 contract.
- `exceptions`: claimed `{predicate, subject_digest, spec_digest, scope,
  reason, authorized_by, expires_at?}` records. A claim has no effect until the
  gate matches it against a caller-supplied `authorizedExceptions` record; no
  signature or identity verification is claimed in this slice.
- The packet contains no findings or verdict.

### ReviewFindings

Strict fields: `schema_version`, `packet_digest`, `findings`,
`criteria_coverage`, `findings_digest`.

- Findings have unique `id`, severity `blocking | should-fix | nit`,
  `criterion_refs` and/or `rule_ref` (at least one), `file`, positive `line`,
  non-empty `evidence_refs`, and `expected`, `observed`, `action`. No
  certainty/applicability taxonomy is added in this slice.
- `criteria_coverage` has one entry per packet criterion with status `satisfied
  | violated | unknown` and optional `finding_ids`/`evidence_refs`; a `violated`
  criterion needs a blocking finding referencing it.

### ReviewVerdict

Strict fields: `schema_version`, `packet_digest`, `findings_digest`, `semantic`
(`APPROVE | REJECT | withheld`) and optional `rationale`. It is the reviewer's
semantic decision, not merge authority. Markdown `VERDICT:` output remains the
skill-facing contract in the later integration slice.

## Schemas and strict TypeScript types (v1.0.0)

Three handwritten JSON Schema 2020-12 files publish the structural shape of the
three artifact families (`ADR-0017` F3):

- `review-packet.schema.json` — `$id`
  `https://peritia.dev/contracts/review/1.0.0/review-packet.schema.json`
- `review-findings.schema.json` — `$id`
  `https://peritia.dev/contracts/review/1.0.0/review-findings.schema.json`
- `review-verdict.schema.json` — `$id`
  `https://peritia.dev/contracts/review/1.0.0/review-verdict.schema.json`

Every schema pins `schema_version` with `const: "1.0.0"`, closes every closed
object with `additionalProperties: false` and rejects unknown or missing fields
structurally; the runtime validators reject the same unknown/missing fields
with `unknown_field`/malformed codes. `packet.evidence` is intentionally only an
array of open objects: embedded receipt structure remains owned by
[`contracts/evidence/evidence.schema.json`](../evidence/evidence.schema.json)
and the runtime evidence contract, and is not duplicated here.

Matching strict TypeScript artifact types are exported type-only from
`src/capabilities/evidence/review-gate.ts`: `ReviewPacket`, `ReviewFindings`,
`ReviewVerdict` plus nested `ReviewSubject`, `ReviewCriterion`, `ReviewSpec`,
`ReviewDiff`, `ReviewCheck`, `ReviewException`, `ReviewEmbeddedEvidence`,
`ReviewFinding` and `ReviewCriteriaCoverage`. Import them with `import type`
from that `.ts` owner; the compatibility wrapper `scripts/lib/review-gate.mjs`
re-exports runtime values only and cannot re-export erased types. The types
are handwritten, not generated, and mirror the schemas: required/optional keys
match the closed schema properties, and enum unions match the runtime
constants `SCHEMA_VERSION`, `SEVERITIES`, `VERDICT_STATES`,
`COVERAGE_STATUSES` and `EVIDENCE_BASES`. `ReviewFinding` keeps both
`criterion_refs` and `rule_ref` optional in TypeScript because the structural
at-least-one rule is expressed by schema `anyOf` and enforced by the runtime
validator, not by a discriminated TypeScript shape. Model-free parity tests in
`scripts/lib/review-schema-parity.test.mjs` (fixture
`scripts/lib/fixtures/review-schema-parity.json`) guard the schemas against the
13 frozen fixtures and the runtime validators; evidence is recorded in
[`docs/evals/review-schema-parity.md`](../../docs/evals/review-schema-parity.md).

### Validation layers and schema limits

- **Structural (schema + runtime shape):** closed objects, required fields,
  types, `const`/enums, digest patterns, non-empty strings, array bounds
  (`minItems` where required), and the structural
  `criterion_refs`-or-`rule_ref` `anyOf`. Empty arrays are allowed for
  `diff.files`, `checks`, `evidence`, `exceptions`, `findings.findings`,
  `criteria_coverage`, `finding_ids`, `criteria_coverage.evidence_refs` and
  `criterion_refs`; `spec.scope`, `spec.criteria`, `exception.scope` and
  `finding.evidence_refs` require `minItems: 1`; `checks[].accepted_bases`
  requires `minItems: 1` when present.
- **Semantic (runtime-owned, deliberately schema-valid boundaries):**
  `created_at`/`expires_at` are structurally `string` / `["string", "null"]`
  only — `Date.parse` parseability is owned by the runtime, so an unparseable
  timestamp string is schema-valid and runtime-invalid. Positional AC ids
  (`AC-1..AC-n` in order), unique check ids (`duplicate_check`), unique finding
  ids (`duplicate_finding`), unique coverage ids (`duplicate_criterion`),
  canonical `findings_digest` matching (`findings_digest_mismatch`) and
  `packet_digest`/`findings_digest` bindings (`findings_packet_mismatch`,
  `verdict_packet_mismatch`, `verdict_findings_mismatch`) are runtime-owned.
  JSON Schema 2020-12 cannot express per-field uniqueness across array items or
  cross-artifact digest bindings, and the schemas intentionally avoid an ISO
  pattern that would create schema-invalid/runtime-valid divergence.
- **Contextual (caller context):** trusted producers, authorized exceptions,
  required-check authority, independent current time, observations and
  protected receipt handover are never established by schema validity or by the
  artifact fields; the pure gate treats packet/fixture claims as claims.
- **Policy (gate decisions):** scope membership (`scope_violation`), AC
  coverage completeness, violated-criterion blocking-finding rules, exception
  matching/expiry, required-predicate outcomes, finding/coverage cross-checks,
  evidence-basis acceptance and decision precedence live in
  `evaluateReviewGate` / `evaluateEnforcedReviewBoundary`, not in these
  schemas.

`ReviewGateDecision` remains a documented strict TypeScript/runtime contract
only — no JSON Schema is published for it in this slice, and schema validity
never grants trust, approval or merge authority. `ImplementationContract`/
`ImplementationReceipt` schema work is a separate later slice.

## Gate behavior

`evaluateReviewGate({packet, findings, verdict, trustedProducers,
authorizedExceptions, now})` is pure: no filesystem, network, clock,
randomness or model. It returns `{decision, reasons, disclosures}` with
`decision` in `allow | deny | incomplete | requires_approval` and preserves
every contributing reason object, not just the winner.

- Embedded receipts are validated through `validateReceipt` and
  `evaluateGate` from `scripts/lib/evidence-contract.mjs` using caller-supplied
  trusted producers, `subject` equal to `reviewed_subject_digest` and the
  packet policy digest. All valid #37 bases are accepted when fresh and trusted,
  recorded as an `evidence_basis` disclosure and never reported as new
  execution. No TTL is applied; `created_at` is disclosure only. An optional
  `accepted_bases` check can restrict a requirement, yielding
  `evidence_basis_not_accepted` (required) or a disclosure (optional).
- Required predicate outcomes follow #37 semantics: `pass` satisfies; `fail`
  denies unless a valid exception waives it; missing, `unknown`, `error` or
  self-exempted `not_applicable` yields `incomplete`. Optional non-pass outcomes
  are disclosed (`optional_predicate_*`) without blocking.
- Any `diff.files` entry outside `spec.scope` yields `scope_violation`.
- Missing or `unknown` AC coverage yields `missing_ac_coverage` /
  `ac_coverage_unknown`; violated coverage without a blocking finding yields
  `blocking_finding_missing`.
- Any blocking finding yields `blocking_finding`; semantic `REJECT` yields
  `semantic_reject` even with green evidence; semantic `withheld` yields
  `incomplete`; semantic `APPROVE` never overrides deny/incomplete.
- Scope, findings, verdict and digest checks run independently so all reasons
  are preserved. Decision precedence: deny reasons → `deny`; else incomplete
  reasons → `incomplete`; else authorized exception/required approval →
  `requires_approval`; else `allow`.
- Exceptions must match a required predicate, current subject/spec/scope and a
  caller-supplied authorized record. Unauthorized/mismatched/expired claims
  deny (`unauthorized_exception`, `mismatched_exception`,
  `exception_expired`). Expiry is checked only when the caller supplies `now`;
  otherwise `exception_expiry_unchecked` is disclosed. A valid authorized
  exception waives only the named required failure and still yields
  `requires_approval`, never `allow`.

## Enforced review boundary (SPEC-0173)

`evaluateReviewGate` remains the pure offline assessment over a self-contained
packet/findings/verdict: it is useful for frozen fixtures and E1/E3 replay, but
its subject/spec/policy/checks/evidence are packet claims and its CLI exits 0
for every computed decision. The separate exported
`evaluateEnforcedReviewBoundary({packet, findings, verdict, observations,
authority})` is the explicit current-authorization boundary:

- **Separately supplied current observations** cover the observed subject
  (`base`, `head`, `working_tree_digest`, `reviewed_subject_digest`), observed
  spec (`id`, `digest`, `scope`, positional AC criteria), observed policy
  digest, observed `diff.files`, observed check definitions, the relevant
  input closure, and a protected caller-controlled receipt handover. A missing
  observation yields `incomplete`; stale/mismatched subject, spec, policy,
  diff or check definition, a removed required check or an edited packet with
  recomputed hashes yields `deny`. Missing required check definitions or an
  unverifiable input closure yields `incomplete`.
- **Caller authority** is separate from the packet/fixture: trusted producers
  (compatibility allowlist, not authentication), authorized exceptions,
  caller required-check authority and valid current time. Packet/fixture
  `gateOptions` are assessment-only and never supply enforcement authority.
  No producer may self-waive (`not_applicable` on a required check stays
  incomplete). Exceptions must match the observed predicate/subject/spec/scope
  and an externally supplied authorized record.
- **Producer provenance** is explicit: `declared`, `structurally_validated`,
  `observed`, `independently_verified` or optional reserved `attested` (no PKI
  or attestation service in this slice). Receipts embedded/self-authored in a
  packet or fixture are at most `declared`/`structurally_validated` and never
  count as `observed`. Only a live protected handover created by the
  caller-controlled adapter (`createReceiptHandover`, branded in module-private
  state so plain JSON cannot forge it) can mark receipts `observed` or
  `independently_verified`. This is a process-local trust boundary, not a
  signature; callers sharing workspace/process permissions can still replace
  code, descriptors or git state (see
  [`docs/analysis/evidence/enforcement-boundary.md`](../../docs/analysis/evidence/enforcement-boundary.md)).
- **Time and expiry**: a supplied `now` must be a valid ISO timestamp. In
  enforced mode an exception with `expires_at` requires an independently
  supplied valid `now`; missing time yields `incomplete`
  (`exception_time_missing`) and invalid time yields `incomplete`
  (`invalid_time`), never a silent `allow`/`requires_approval`. Assessment keeps
  its historical disclosure behavior.
- **CLI exits**: `scripts/check-review-gate.mjs` keeps assessment exits `0`/`2`
  with `--input` assessment-only. `--enforce` freshly observes current facts
  locally through the protected adapter/handover using caller-supplied check
  descriptors (reusing the collector helpers; no separate observation JSON
  authority file), and exits `0` only for `allow`, `1` for
  `deny`/`incomplete`/`requires_approval`, and `2` for invalid
  invocation/read/observation errors. It never merges, pushes, writes
  approvals, or calls a model/network.

## Frozen fixtures

`contracts/review/fixtures/*.json` are frozen inputs with expected decision,
reason codes and disclosure codes. They cover healthy diff, red required check
plus model APPROVE, stale output, changed required subject/invalid reuse, scope
violation, optional check failure, forged/untrusted receipt, missing AC
coverage, unauthorized and authorized exceptions, valid reused receipt, semantic
REJECT with green evidence and blocking finding plus APPROVE. The pure tests in
`scripts/lib/review-gate.test.mjs` verify all fixtures, digest binding,
exception expiry, determinism and absence of I/O/clock/model access.

## Out of scope here

Git/working-tree collection, spec/AC parsing, command execution and receipts
belong to SPEC-0127; `review-code` integration and E1 replay to SPEC-0128; E3
behavioral comparison to the budget-gated SPEC-0129. The pdlc adapter decision
follows E1 evidence; pdlc remains optional. No trust registry, signature
scheme, policy engine, review state machine or new evaluation framework is
introduced.
