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
