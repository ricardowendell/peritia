# Enforcement boundary: assessment, provenance and current authorization

Status: accepted analysis for `SPEC-0173` (`V2.20.0`, issue #107 I1/I2/I5),
following `ADR-0003` (portable pure review gate) and `ADR-0009` (explicit review
enforcement and producer provenance). It describes the separate enforced review
boundary added beside the existing pure assessment gate. It adds no PKI,
signatures, attestation service, runtime dependency, schema migration, new
skill or merge authority.

## Assessment vs enforcement

| Aspect | `evaluateReviewGate` (assessment) | `evaluateEnforcedReviewBoundary` (enforcement) |
| --- | --- | --- |
| Purpose | Offline replay/assessment over archived artifacts | Current authorization decision at a boundary |
| Subject/spec/policy/checks | Taken from the supplied `ReviewPacket` | Separately supplied **observed current facts** |
| Evidence receipts | Embedded packet receipts validated with caller allowlist | Only protected caller-controlled receipt handover counts as observed; packet receipts are claims |
| Authority | Caller-supplied `trustedProducers`, `authorizedExceptions`, optional `now` | Caller-supplied trusted producers, authorized exceptions, required-check authority and validated `now`, separate from packet/fixture |
| Missing observation | Not applicable (packet is input) | `incomplete` with explicit reason |
| Stale/mismatched/edited/removed check | Not detectable from a self-consistent packet | `deny` with explicit stale/mismatch/removed-check/evidence-mismatch reasons |
| Fixture `--input` | Supported as assessment/test-only | Rejected (`exit 2`); embedded `gateOptions` are never enforcement authority |
| CLI exits | `0` for any computed decision, `2` for usage/read/JSON/argument errors | `0` only for `allow`; `1` for `deny`/`incomplete`/`requires_approval`; `2` for invalid invocation/read/observation error |
| Writes/merge/model/network | None | None (read-only repository state; no merge/push/approval write/model/network) |

The assessment path, its outputs and its exits are preserved unchanged for the
13 frozen review fixtures (`contracts/review/fixtures/`) and the frozen E3
corpus (`contracts/review/e3/`). Archived assessment remains distinct from
current authorization.

## Observed current facts

The enforced boundary takes an `observations` object supplied separately from
the packet/findings/verdict:

- **subject**: observed `base`, `head`, `working_tree_digest` and
  `reviewed_subject_digest` (resolved commits, working-tree digest and
  `reviewedSubjectDigest` over base/head/working tree/diff files);
- **spec**: observed spec `id`, `digest`, `scope` and positional `AC-1..AC-n`
  `text_digest` identity from the current spec file;
- **policy**: observed `policy_digest` derived from the observed spec digest and
  caller-supplied check descriptors;
- **diff**: observed changed files from the current base/head/working tree;
- **checks**: observed current check definitions (`id`, `required`, optional
  `approval`/`accepted_bases`) from caller-supplied descriptors;
- **inputs**: the observed input closure (`{ref, digest}` entries) used to
  verify receipt inputs;
- **receipt handover**: a protected caller-controlled handover carrying
  observed receipts with `observed` or `independently_verified` provenance;
- optional observation status/collection reasons, so an incomplete local
  observation never looks complete.

The boundary never reads policy, required checks, subject, spec, trust or
authority from the packet/fixture as authoritative input. A packet/fixture
cannot select checks, drop a required check, change policy or override external
authority.

## Caller authority

Supplied independently of packet/findings/verdict (and of fixture
`gateOptions`):

- trusted-producer allowlist (compatibility trust configuration, see below);
- authorized exceptions;
- required-check authority (check ids the caller requires in the observed
  definitions);
- current time (`now`), validated whenever supplied.

Exceptions are packet claims until they match observed predicate/subject/spec/
scope and an identical external authorized record. A mismatched, unauthorized
or expired exception denies. A valid authorized exception waives only the named
required failure and still yields `requires_approval`, never `allow`. No
producer may self-waive: an observed `not_applicable` on a required check stays
incomplete.

## Producer provenance

Provenance levels are explicit in `scripts/lib/evidence-contract.mjs`:

| Level | Meaning |
| --- | --- |
| `declared` | Claim only (e.g. malformed or unvalidated embedded receipt) |
| `structurally_validated` | Passes the receipt schema/structure checks; still an embedded/self-authored claim |
| `observed` | Supplied through the live protected caller-controlled handover from fresh local observation |
| `independently_verified` | Supplied through a protected caller-controlled handover by an adapter the caller relies on for independent verification |
| `attested` (optional, reserved) | Recognised vocabulary for a future attestation service; **not produced or accepted in this slice** (no PKI/signatures) |

The existing trusted-producer allowlist remains compatibility/trust
configuration rather than authentication: being allowlisted never raises a
receipt's provenance level, and an allowlisted receipt embedded in a packet or
fixture is at most `structurally_validated` and is not enforcement-eligible.
Only `createReceiptHandover({adapter, provenance, receipts})` creates a protected
handover. The handover is branded in module-private state (`WeakMap`), so plain
JSON from a packet, fixture, CLI file or separate observation JSON cannot forge
it; embedded/self-authored receipts never count as `observed` in enforced mode.
Packet receipts are disclosed with their provenance and never replace the
observed handover. If an observed receipt outcome conflicts with a packet-
embedded claim, enforcement denies (`packet_evidence_mismatch`).

## Protected handover and threat model

Assumed boundary: the caller controls the adapter/handover code that produces
observed receipts and passes the resulting live handover object directly to the
boundary (or the enforced CLI performs fresh local observation through its
in-process protected adapter). The handover is not a signature and claims no
cryptographic identity.

Threat model and honest residual risks:

- **Equal workspace/process permissions.** An agent or caller sharing the same
  workspace/process permissions can still edit repository files, scripts or
  modules, invoke the adapter factory itself, supply different check
  descriptors, alter git state or replace files between observation and
  decision. The boundary cannot prevent that without a stronger process/
  sandbox or external attestation boundary, which this slice does not claim.
- **Forged local files without a protected boundary.** A plain JSON file
  claiming `provenance: "observed"` is not a handover; the boundary rejects it
  as invalid provenance. A separate observation JSON file is deliberately not an
  enforcement authority source.
- **No signature/attestation claim.** There is no PKI, certificate/key
  management, signature scheme or remote service, so provenance is
  process-local handover evidence, not proof of who ran a check on another
  host.
- **Caller-supplied check descriptors.** The enforced CLI reuses existing
  collector behavior and executes caller-supplied descriptors to obtain fresh
  observed receipts. Descriptor execution is caller-authorized existing
  collector behavior, not a sandbox; the CLI itself writes nothing, and
  read-only repository state is preserved by the command boundary. Effect-class
  hardening belongs to `SPEC-0175`.
- **Fixture boundary.** Frozen fixtures, `contracts/review/e3/` and historical
  evidence are not rewritten. `--input` is assessment/test-only and rejected in
  enforced mode; embedded `gateOptions` never supply enforcement authority.

## Outcomes, time and exit codes

- Missing/unavailable observation or protected handover, missing required
  check definitions, unverifiable input closure or an incomplete local
  observation yields `incomplete` with an explicit reason.
- Packet subject/spec/policy/diff/check-definition mismatch, removed required
  check, editable packet with recomputed hashes, stale historical packet after
  source/spec/policy edit, forged/unprotected receipt provenance or conflicting
  packet receipt outcome yields `deny`. Decision precedence: deny → incomplete
  → `requires_approval` → `allow`.
- A supplied `now` is validated as an ISO timestamp in both assessment and
  enforced modes; the CLI treats an invalid value as a usage/read error
  (`exit 2`). In enforced mode, any packet exception with `expires_at` requires
  an independently supplied valid `now`: missing time yields `incomplete`
  (`exception_time_missing`, with `exception_expiry_unchecked` disclosed);
  invalid time yields `incomplete` (`invalid_time`); expired at the supplied
  time yields `deny` (`exception_expired`). Missing/invalid time never
  silently yields `allow` or `requires_approval`. Assessment keeps its legacy
  disclosure behavior.
- Enforced CLI exits: `0` only for `allow`, `1` for `deny`/`incomplete`/
  `requires_approval`, `2` for invalid invocation/read/observation error.
  Assessment CLI exits remain `0` for any computed decision and `2` for errors.
- No merge, push, write of approvals, model or network behavior is added. The
  wrapper (`bin/peritia.mjs`) forwards argv unchanged and grants no trust.

## Related records

- [`docs/specs/active/SPEC-0173-enforced-review-boundary.md`](../../specs/active/SPEC-0173-enforced-review-boundary.md)
- [`docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md`](../../decisions/ADR-0009-explicit-review-enforcement-and-provenance.md)
- [`contracts/review/README.md`](../../../contracts/review/README.md)
- [`docs/evals/evidence-enforcement.md`](../../evals/evidence-enforcement.md)
