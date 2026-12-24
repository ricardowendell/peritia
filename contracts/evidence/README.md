# Evidence contract (v1.0.0)

The evidence contract is Peritia's small shared boundary vocabulary for
observations, predicate outcomes and producer receipts; canonical terms are in
[`docs/glossary.md`](../../docs/glossary.md). The schema documents the boundary
and the pure strict-TS implementation lives in
`src/capabilities/evidence/contract.ts` and `eligibility.ts`, re-exported by the
compatibility facade `scripts/lib/evidence-contract.mjs`, without a runtime
dependency. Nothing here rewrites the eval harness or historical runs.
Ownership, regeneration and review metadata for the evidence lifecycle diagram
(D5) live in the [diagram registry](../../docs/diagrams/README.md).

## Evidence lifecycle (D5)

The lifecycle below separates caller-supplied authority from producer claims,
fresh observation from declared evidence, pure assessment from the explicit
enforced review boundary, and current-subject plus immutable-parent lineage from
best-effort re-reading. Solid arrows are the current evidence lifecycle; the
dashed edge marks fail-closed handling when freshness, relevance or lineage
cannot be established. The supplied-authority/gate distinction follows
[`ADR-0009`](../../docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md)
and #107.

```mermaid
%% diagram-id: D5
flowchart TD
    subgraph Supplied["Caller-supplied authority (not self-declared by a producer)"]
        Obligation["Obligation or policy<br/>required predicates and checks, AC and OB eligibility map"]
        Authority["Trusted producers, authorized exceptions, required checks, valid time and explicit semantic judgments"]
    end
    subgraph Validation["Pure typed evidence contract (effect-free)"]
        Structure["Structural validator src/capabilities/evidence/contract.ts<br/>schema 1.0.0, outcomes pass/fail/unknown/error/not_applicable<br/>bases execution/replay/derived_grading"]
        Eligibility["Contextual validator, gate and provenance src/capabilities/evidence/eligibility.ts<br/>validateReceipt, evaluateGate, regradeEligibility, provenance classification"]
    end
    Obligation --> Eligible["Eligible predicate or evidence reference<br/>expected obligation with applicable inputs"]
    Eligible --> Observed["Observed execution<br/>fresh current-subject facts and caller-authorized checks<br/>collector src/adapters/evidence/git-observation.ts, runcheck adapter"]
    Observed --> Receipt["Observation or EvidenceReceipt<br/>execution_identity, grading_identity and predicate results<br/>never authority by itself"]
    Receipt --> Structure
    Structure --> Eligibility
    Eligibility --> Fresh["Freshness, relevance and lineage<br/>current subject, policy and inputs match, derived_grading names one immutable parent via derived_from<br/>stored validity never replaces fresh observation"]
    Receipt -.->|"explicit opt-in immutable publication (SPEC-0190)"| StoreData
    subgraph Store["Project-local evidence store (ADR-0010; never trust uplift)"]
        StoreData["Pure store contract src/capabilities/evidence/store.ts<br/>effect adapter src/adapters/evidence/store-io.ts via legacy facade<br/>.peritia/evidence runs with manifest, artifacts and receipts, filesystem authoritative"]
        StoreRetention["Read-time validation of manifest/packet/receipt version, digest, integrity, lineage and containment<br/>explicit-approval cleanup/migration/gitignore, no auto-GC"]
        BundleContract["Portable directory bundle 1.0.0 contract src/capabilities/evidence/bundle.ts<br/>schema/validation/projection, explicit omissions/unknowns, no rehash or trust uplift"]
        BundleIo["Bounded bundle effect adapter src/adapters/evidence/bundle-io.ts<br/>explicit allowlisted exact-byte export, staged atomic no-clobber publication; read-only inspect"]
        BundleOut["Directory bundle: versioned 1.0.0 manifest + copied packet/receipt/source-manifest bytes<br/>original provenance/digest domains/assessment labels preserved; same-user mutable, no PKI/encryption/sandbox claim"]
        StoreData --> StoreRetention
        BundleContract --> BundleIo
    end
    StoreData -.->|"stored packet read validated at read time, same caller authority and fresh observation required"| Fresh
    StoreRetention --> Query["Read-only evidence queries and context<br/>src/capabilities/evidence/context.ts and scripts/lib/evidence-context.mjs<br/>query_only true, historical validity never current eligibility"]
    StoreData -->|"explicit caller export --run/--output only"| BundleIo
    BundleIo --> BundleOut
    BundleOut -.->|"separate-workspace read-only inspect-bundle; never approval, current eligibility or import authority"| Consumer["Independent reviewer, developer or CI<br/>must independently re-validate current state and authority"]
    Authority --> Fresh
    Fresh --> Assessment["Pure assessment gate src/capabilities/evidence/review-gate.ts<br/>evaluateReviewGate over supplied packet and findings, exits 0 or 2"]
    Fresh --> Enforced["Enforced review boundary src/capabilities/evidence/review-gate.ts<br/>fresh observation required, exits 0 allow, 1 deny or incomplete or requires_approval, 2 invalid"]
    Authority --> Assessment
    Authority --> Enforced
    Assessment --> Decision["Review or gate decision<br/>allow/deny/incomplete/requires_approval, advisory assessment, never inferred approval"]
    Enforced --> Decision
    Fresh -.->|"missing, stale, mismatched or unknown leads to withhold or fail closed"| Withheld["Incomplete, deny or unknown<br/>never a silent pass"]
    Decision --> Feedback["Feedback to intent, knowledge and checks"]
    Query -.->|"assessment data only, never a gate allow"| Decision
    StoreData -.->|"store states missing, corrupt, incomplete, unsupported or invalid-lineage<br/>never trust uplift"| Query
    subgraph Limits["Explicit limits (not claimed)"]
        NoAuthority["No PKI or signature authority, no sandbox, no merge or approval authority<br/>residual same-user handover limits documented, schema 1.0.0 pending #106"]
    end
```

Accessible text equivalent and legend: obligation/policy supplies the required
predicates and check basis; an eligible predicate or evidence reference binds the
expected obligation; observed execution supplies fresh current-subject facts
(or a protected caller-controlled handover) through the collector
(`src/adapters/evidence/git-observation.ts`, re-exported by
`scripts/lib/review-collector.mjs`) or the run-check adapter; observations and
`EvidenceReceipt` records carry execution/grading identity and predicate
results. The pure typed contract validates structure in
`src/capabilities/evidence/contract.ts` (schema `1.0.0`, outcomes
`pass`/`fail`/`unknown`/`error`/`not_applicable`, bases
`execution`/`replay`/`derived_grading`) and then contextual eligibility, gate
and provenance rules in `src/capabilities/evidence/eligibility.ts`
(`validateReceipt`, `evaluateGate`, `regradeEligibility`, provenance
classification); the legacy `scripts/lib/evidence-contract.mjs` path is a thin
compatibility re-export. Freshness, relevance and lineage require current
subject/policy/input match and, for `derived_grading`, one immutable parent via
`derived_from`; the review or gate separates the unchanged pure assessment
(`evaluateReviewGate` in `src/capabilities/evidence/review-gate.ts`, exits
`0`/`2`) from the explicit enforced boundary (`evaluateEnforcedReviewBoundary`,
fresh observation required, exits `0` allow, `1` deny/incomplete/
`requires_approval`, `2` invalid). Caller authority (trusted producers,
authorized exceptions, required checks, valid time and semantic judgments) is
supplied separately from the packet or fixture and is never inferred from a
structurally valid receipt. Missing, stale, mismatched or unknown evidence is
withheld or fails closed, never a silent pass. The project-local evidence store
(ADR-0010, `SPEC-0190`) sits beside this flow as an explicit opt-in operational
sink: pure layout/path/lifecycle decisions live in
`src/capabilities/evidence/store.ts` and effects in
`src/adapters/evidence/store-io.ts` (re-exported by the legacy
`scripts/lib/evidence-store-io.mjs` facade); publication and stored reads
validate manifest/packet/receipt version, exact-byte and canonical-json digests,
integrity, lineage and containment at read time, never raise provenance or
supply caller authority, and never replace fresh observation in the enforced
boundary. Missing, corrupt, incomplete, unsupported or invalid-lineage store
outcomes are explicit findings, not trust uplift; cleanup/migration/gitignore
effects require explicit approval and no automatic GC or rewrite occurs.
Read-only queries and context (`src/capabilities/evidence/context.ts`,
`scripts/lib/evidence-context.mjs`) report `query_only` assessment data only,
never an enforced gate allow; historical validity is never current eligibility
without explicitly supplied current facts. The portable evidence directory
bundle (`SPEC-0223`, #119 first slice) is implemented as a pure 1.0.0 manifest
contract in `src/capabilities/evidence/bundle.ts` and a bounded effect adapter
`src/adapters/evidence/bundle-io.ts` (via `scripts/lib/evidence-bundle.mjs`) for
explicit allowlisted exact-byte `peritia evidence export --run <id> --output
<path>` and strictly read-only `peritia evidence inspect-bundle <path>
[--current <file>]`: staged same-parent atomic no-clobber publication preserves
original provenance, digest domains, assessment-vs-enforced labels, explicit
omissions/unknowns and exact bytes without silent rehash, refuses existing
outputs/unsafe paths/secret-like content, exposes no inclusion flag, and
inspection never extracts, executes, writes, follows untrusted symlinks or
uplifts trust/current eligibility/approval. Deterministic assurance projection
(`SPEC-0224`: pure `src/capabilities/evidence/assurance-projection.ts` over the
existing pending/context results plus read-only `scripts/evidence-assurance.mjs`)
and a documented bounded GitHub Actions publishing exemplar
(`docs/guides/examples/evidence-publishing.yml`, not a live workflow) are
implemented without a new `peritia` CLI verb/option, storage, schema or trust
uplift. `SPEC-0225` adds a pure deterministic review-ready projection
(`src/capabilities/evidence/review-ready.ts`, schema
`peritia/evidence-review-ready/1`, contract `1.0.0`), an additive pure detailed-
facts helper in `bundle.ts`, a read-only adapter entry point and runtime script
`scripts/evidence-review-ready.mjs`, a synthetic golden cross-repo fixture and
an external-side Python template (`docs/guides/examples/evidence-external-consumer.py`)
exercised only in a throwaway snapshot copy; `#119` import/archive and live
`#105` native integration remain planned/unverified. `SPEC-0231` adds a pure
read-only semantic projection and conservative affected-input closure over
existing `DetailedBundleFacts` (schema
`peritia/evidence-semantic-projection/1`, contract `1.0.0`) with the exact
contract tables below; it adds no CLI, storage, schema family, graph engine,
dependency, authority or behavior change. No PKI, signature authority,
encryption, sandbox or merge/approval authority is claimed.

## Shape and identity

`contracts/evidence/evidence.schema.json` (JSON Schema 2020-12) defines minimal
`Observation`, `PredicateResult` and `EvidenceReceipt` definitions. One receipt
is one producer evaluation over one subject/inputs/policy/fixture with named
predicate results; duplicate or conflicting predicate ids fail closed.

- `execution_identity` records the inputs that determine run behaviour (model
  and provider revision with explicit `unknown` when unavailable, harness/tool
  configuration, prompt/context, fixture/skill digests, isolation contract and
  relevant environment).
- `grading_identity` records oracle/assertion version, rubric/expected
  behaviour, judge configuration and scoring policy. `evaluation identity` is
  not a second field; the canonical term is `grading_identity`.
- `evidence_basis` is `execution`, `replay` or `derived_grading`. A
  `derived_grading` receipt must name one immutable parent via `derived_from`
  (`{kind, id, digest}`); missing/multiple/empty parents are rejected.

## Structural vs contextual validation

`validateReceiptStructure(receipt)` implements the structural rules the JSON
Schema states; `validateReceipt(receipt, context)` calls it first and then adds
caller-supplied trust and subject/policy/input contextual checks. Structural
validity never grants trust or context match.

The published schema and runtime structural rules agree on:

- **Absent `subject.base`** — both require an explicit `base` property that is
  either a sha256 digest or `null`; absence is rejected with the named
  structural diagnostic `missing_subject_base`, never treated as implicit null.
- **Timestamps** — `created_at` must match the ISO-8601 numeric-range pattern
  and calendar validity (`format: "date-time"`; runtime
  `isValidReceiptTimestamp` validates the same fields/calendar including leap
  days; `malformed_created_at`). Regex-shaped but invalid months/days such as
  `2026-13-15T00:00:00Z` or `2026-02-30T00:00:00Z` are rejected by both.
- **`derived_from` conditionals** — `evidence_basis: derived_grading` requires
  one `{kind, id, digest}` parent object; other evidence bases permit only an
  absent or explicit `null` `derived_from` (`invalid_derived_from`).
- **Unknown fields** — `additionalProperties: false` on the receipt, subject,
  observations, results, identities, producer and parent; runtime reports
  `unknown_field`.
- **Duplicate predicate ids** — runtime rejects `duplicate_predicate` as a
  cross-field semantic rule. JSON Schema 2020-12 cannot express per-field
  uniqueness on array items, so the standard schema structurally accepts
  duplicate ids; the schema `$comment` documents this boundary and
  `schema-parity.json` marks the case `boundary: "semantic"` with
  `schema_valid: true, runtime_valid: false`. No private schema keyword is
  claimed to enforce it and no schema version is changed.

`contracts/evidence/fixtures/schema-parity.json` records 16 differential cases
with expected schema/runtime validity, named runtime codes and structural vs
semantic boundary, plus 17 canonical golden vectors (canonical string and
SHA-256) and 2 regrade cases. `scripts/lib/evidence-contract.test.mjs` reads the
published `evidence.schema.json` with a small test-only schema reader for the
standard keywords it uses (including `format: date-time`); duplicate predicate
ids are asserted as the documented standard-schema-accepts/runtime-rejects
semantic boundary, not as a schema rejection. No JSON Schema runtime dependency
is added. Separate structural validity from semantic or contextual trust: a
structurally valid receipt can still fail `untrusted_producer`, `stale_subject`,
`policy_mismatch`, `missing_input`, `mismatched_input` or `duplicate_predicate`,
and those checks are never implied by the schema.

## Trust and regrading limits

Schema validity never establishes authenticity, authority, model judgment,
environment correctness, code execution or reproducibility across unavailable
provider revisions. Validation requires a caller-supplied trusted-producer set;
a producer outside it is rejected as `untrusted_producer`. A producer's
`not_applicable` result does not satisfy a required predicate unless the
caller's requirement explicitly marks it optional/inapplicable — producers
report, the requirement decides obligation.

`regradeEligibility({original, regraded, artifactSufficient, originalDigest})`
requires consequential reuse to have all of:

1. structurally valid original and derived receipts (`unverifiable_parent` /
   `invalid_regraded_receipt`);
2. a sufficient execution artifact (`insufficient_execution_artifact` yields
   `unknown`, never eligible);
3. complete matching `execution_identity` and `grading_identity` — changed
   identity or unknown-vs-concrete identity is `execution_identity_changed`;
   empty/incomplete identities are not inferred equivalent;
4. unchanged relevant execution context: subject, policy digest and input
   closure match (`parent_subject_changed`, `parent_policy_changed`,
   `parent_inputs_changed`);
5. `evidence_basis: derived_grading`, one valid `derived_from` parent object
   (`missing_derived_from`, `derived_from_mismatch`), and a caller-resolved
   immutable parent digest supplied as `originalDigest` (absent ->
   `unresolved_parent_digest`; mismatch -> `derived_from_digest_mismatch`); and
6. no explicit `"unknown"` value in any execution-identity field on either
   receipt — unknown execution identity is rejected as
   `unknown_execution_identity` with `unknown_fields`, never inferred equivalent
   for consequential reuse (a compatible case requires a complete known
   execution identity, as in `schema-parity.json` `regrade_cases`).

Compatible regrades report `semantic_equivalence: "unknown"` and
`execution_identity_equivalence: "declared_equal"`. Historical fixtures with
explicit unknown execution identity (such as the existing
`valid-receipt.json` / `regraded-same-execution.json` pair) remain valid and
readable but are ineligible for consequential reuse; nothing is silently
rehashed or rewritten and the contract schema version stays `1.0.0` pending #106
coordination.

## Project-local evidence store (actual vs planned)

`ADR-0010` and `SPEC-0190` define and implement the optional project-local
evidence store; it is operational storage, not an authority or a second
evidence schema.

- **Ownership (actual):** `.peritia/profile.json` remains tracked project
  configuration; `.peritia/evidence`, `.peritia/reports`, `.peritia/state` and
  `.peritia/cache` are managed operational paths (ignored by ADR policy,
  created only on explicit use, no empty speculative directories);
  `.peritia/activation/*` keeps its existing separate activation context.
  Project docs/specs/ADRs/`REASONS`/eval topics remain authored knowledge and
  are never migrated into the store. The filesystem is authoritative: there is
  no database, CAS, index, daemon or network service.
- **Immutable publication (actual):** `src/adapters/evidence/store-io.ts`
  (re-exported by the compatibility facade `scripts/lib/evidence-store-io.mjs`)
  publishes through same-directory exclusive temp + file fsync + atomic
  no-clobber link + parent-directory fsync where supported (fail closed when
  durability cannot be established, with verified rollback or explicit
  recovery-required reporting). Non-JSON values (undefined/function/symbol/
  bigint/NaN/Infinity/circular/sparse/non-plain/accessor) are rejected before
  publication and serialized JSON must round-trip to the same canonical digest.
  Exact-byte SHA-256 and canonical-json
  SHA-256 are distinct domains; identical re-publication is idempotent and
  same-ID/different-content is a conflict refused without clobbering unmanaged
  or existing paths. Root/scope observation uses the pure contract (nested cwd,
  explicit project, non-Git, linked worktree, nested repo, submodule,
  whitespace, realpath/symlink containment, no global fallback). Bounded
  reads/lists and explicit missing/corrupt/incomplete/unsupported/invalid-
  lineage outcomes are returned, never trust uplift from structure,
  persistence or producer name.
- **First opt-in review migration (actual):** `scripts/review-packet.mjs
  --store-publish [--store-run-id <run-id>]` publishes the exact collected
  `ReviewPacket` and embedded receipt artifacts at
  `.peritia/evidence/runs/<run-id>/{manifest.json,artifacts/packet.json,receipts/<receipt-id>.json}`
  derived from `--repo`; `scripts/check-review-gate.mjs --stored-packet
  <run-id>/<artifact-ref>` resolves one exact stored reference in assessment
  (`--store-project <dir>`) or enforced (`--repo` root, optional matching
  `--store-project`) mode with read-time validation of manifest/packet/receipt
  version presence/type, receipt structural schema (`validateReceiptStructure`),
  exact/canonical digests, embedded/stored receipt identity and manifest-to-
  packet policy/subject/time metadata, plus direct-file-equivalent
  decisions/outputs/exits/caller authority. Default `--packet`/`--input` and
  stdout-only packet collection are unchanged; no implicit lookup/write/fallback
  exists. Managed operational state is excluded from subject observation with
  exact-prefix/symlink containment safety so store writes do not self-invalidate,
  while tracked/relevant ignored inputs still invalidate.
- **Retention, cleanup and migration (actual planners, approval-only
  mutation):** dry-run cleanup/migration/gitignore planners classify
  temporary/cache/operational/referenced/pinned/published/unmanaged, protect
  referenced/pinned/active/legacy/unmanaged records, preserve existing
  `.gitignore` rules/comments and fail closed on unreadable/conflicting/anchored
  or nested-rule hazards. Application APIs require explicit approval,
  revalidate the current plan and exact content immediately before mutation,
  scope deletion to owned paths and never run automatically; gitignore
  post-rename durability failure restores the exact preimage/absence or reports
  recovery-required truthfully. Legacy migration copies/adapts under
  approval, is idempotent and never deletes historical sources; no automatic GC,
  deletion or rewrite exists.
- **Freshness, authority and trust limits (actual):** stored decisions remain
  tied to the policy/spec/subject/time they observed; read-time validation only
  proves store consistency and integrity, never authenticity or current
  correctness. No PKI/signature/attestation, encryption, secure-erase, sandbox
  or cross-user protection is claimed; the local store is same-user mutable and
  unencrypted.
- **Read-only discovery, assurance queries and bounded handover context
  (actual, `SPEC-0191` / #118):** additive
  `peritia evidence status|list|show|explain|pending|context` (thin
  `scripts/evidence-context.mjs` + read-only
  `scripts/lib/evidence-context.mjs` + pure effect-free strict-TS
  `src/capabilities/evidence/context.ts`) project the store through the existing
  read-only adapter and validation/provenance rules; they never write,
  initialize, cache, execute checks or call a model/network. One shared
  interface replaces per-skill directory walking; existing `evidence run` and
  `evidence audit` behavior/args/exits are unchanged and unknown evidence verbs
  still exit 2 without a child. Stable ids/order/filters/limits/dedupe/conflict
  diagnostics are deterministic; historical validity never becomes current
  eligibility. Current subject/policy/spec/required checks/trusted producers/
  exceptions/authority/now must be explicitly supplied (absent stays
  unknown/ineligible); stored receipts keep original provenance,
  `enforce_eligible` stays `false`, and no query result is an enforced gate
  allow. `explain` traces obligation -> binding -> predicate ->
  observation/execution -> receipt -> assessment both ways with ineligibility
  reasons (no graph DB/DSL); `pending` uses existing AC/OB/REASONS-style
  obligations plus first-slice manual confirmed bindings (`confirmed: true` +
  `confirmed_by`; absent binding unresolved; no invented requirement,
  authorization or model verdict), scoped exceptions and explicit
  red/missing/stale/unknown/ineligible/unresolved/requires_approval states. A
  valid scoped exception for a failed predicate yields `requires_approval`
  (never allow) but never waives a missing observation (which stays a
  `missing_predicate_evidence` finding, exit 1); missing stores, requested
  missing `--run` and unmatched filters are explicit findings, a present empty
  store is exit 0 with `store-empty` for `status`/`list`/`context` and exit 1
  for `pending`/missing `--run`, and listing-limit truncation preserves store
  presence (`list_limit_exceeded`, not `store_missing`/`store-empty`). Wrapper
  verb dispatch uses own-property lookup so inherited prototype keys exit 2
  without a child. `context` applies a deterministic configurable byte/character cap (no
  tokenizer/model) that always preserves `required_unknowns`, marks
  truncation/omissions, and excludes raw logs/transcripts/source/secrets by
  default; artifact Markdown is redacted and quoted/escaped as untrusted data,
  never instructions. These are best-effort redaction and same-user mutable
  local queries: no sandbox, encryption, secure erase, PKI/signature/
  attestation or trust uplift is claimed. Skill references/guidance consume the
  shared interface only where available and preserve standalone/manual paths;
  independent reviewer re-observation/verification/re-running remains
  required.
- **Portable bundle and projection status:** export and read-only inspection
  (`SPEC-0223`, #119 first slice) are implemented as described above;
  deterministic read-only assurance projection and the documented bounded CI
  publishing exemplar (`SPEC-0224`, #119 EV3 follow-up) are implemented as
  described below; import, archive/zip/tar formats and external consumer
  integration (`#119` follow-ups/TASK-251) remain planned/queued. Eval-lab/
  historical `runs/`, frozen fixtures, activation, bootstrap and authored
  knowledge are not migrated. Real external consumer outcomes, a live CI run
  and Linux/Windows behavior remain unverified.

## Portable evidence bundle (actual, `SPEC-0223` / #119 first slice)

`contracts/evidence/bundle.schema.json` (JSON Schema 2020-12) and
`contracts/evidence/fixtures/bundle-schema-parity.json` fix the minimal
versioned `1.0.0` directory bundle manifest contract; the pure strict-TS
implementation lives in `src/capabilities/evidence/bundle.ts` and the bounded
effect adapter in `src/adapters/evidence/bundle-io.ts` (composed by
`scripts/lib/evidence-bundle.mjs`, thin CLI `scripts/evidence-bundle.mjs`).

- **Manifest (version `1.0.0`):** `bundle-manifest.json` records schema/kind,
  deterministic `bundle_id` (canonical-json digest of manifest content),
  producer identity, supported versions, original provenance (source store/run/
  source manifest digests and original producers), subject/policy/spec identity,
  digest algorithm (`sha256`) and distinct `exact-bytes`/`canonical-json`
  domains, selected scope, sorted allowlisted artifacts (bundle-relative path,
  role, receipt id where applicable, size, exact-byte and canonical-json
  digests, original provenance), lineage parents/omissions, explicit omissions
  and unknowns, and explicit `assessment_vs_enforced` (`mode: assessment`,
  `enforced: false`, authorization none) context. It does not duplicate the
  EvidenceReceipt schema; packet/receipt artifacts inside the bundle remain
  validated `1.0.0` evidence/review contracts. Absent, malformed, unknown or
  newer manifest versions fail closed with no silent downgrade or legacy bundle
  format.
- **Export contract (explicit write):** `peritia evidence export --run <id>
  --output <path> [--project <dir>] [--json] [--help]`. `--run`/`--output` are
  required; `--project` defaults to the existing read-only project-root
  resolution (no global fallback); `--output` resolves from cwd and any existing
  path is refused. Export uses only the validated store-manifest allowlist
  (packet artifact, receipt artifacts and the source store manifest), verifies
  exact/canonical digests and copies exact source bytes (never rehashes or
  normalizes provenance), refuses missing/corrupt/incomplete/unsupported/
  lineage/conflict/unsafe inputs, and uses ADR-0010-style write safety:
  same-parent bounded staging, per-file fsync, atomic no-clobber output
  directory reservation, manifest-last ordering and parent-directory fsync
  where supported; durability or cleanup failure fails closed and reports
  `recovery-required`/cleanup diagnostics instead of claiming a partial bundle
  complete. Raw logs, transcripts, source contents, credentials and secrets are
  always excluded and no inclusion flag exists; the bundle guard mirrors (does
  not import) the existing best-effort leak/redaction pattern families in
  `src/capabilities/evidence/context/primitives.ts` and
  `scripts/lib/release-archive.mjs` and refuses credential-like content (not a
  DLP guarantee; a drift test ties representative overlapping families). Export
  never mutates the source store or paths outside the authorized output.
- **Inspection contract (read-only):** `peritia evidence inspect-bundle <path>
  [--current <file>] [--json] [--help]`. `<path>` is required; optional
  `--current <file>` uses the existing evidence-context input shape for
  explicitly supplied current facts (no implicit git/collector/check
  observation; absent facts leave applicability/staleness `unknown`).
  Inspection validates manifest schema/version `1.0.0`, path containment,
  duplicate/conflicting entries, bounded size/count limits, exact-byte and
  canonical-json digests, packet/receipt/source-manifest validity and lineage;
  it never extracts, executes, writes, calls a model/network or follows
  untrusted paths/symlinks. It separately reports integrity, recorded
  provenance/applicability and authorization status (always none), keeps
  original provenance and explicit unknown/omitted/stale/mismatched/
  unsupported/tampered conditions, treats unknown dependency coverage
  conservatively and never grants eligibility, approval, enforced-allow or merge
  authority.
- **Result contract and exits:** both verbs emit deterministic JSON with schema
  id `peritia/evidence-bundle-result/1` (stable key order, sorted findings/
  entries, explicit codes/messages and bundle-relative paths with no untrusted
  absolute paths) or stable ordered text sections/counts. Export exits `0`
  exported, `1` refused/finding/partial/recovery-required, `2` usage/parse
  error; inspect exits `0` valid/no findings (explicit omissions/unknowns are
  data), `1` findings, `2` usage/read/parse error. These are assessment data,
  never approval or an enforced gate allow.
- **Limits:** the source store and bundle directory are same-user mutable;
  copying or structural validity never authenticates content. No
  import/import authority, archive/zip/tar format, signing/PKI/encryption,
  secure erase, sandbox, DLP guarantee, automatic GC, hosted service or
  external consumer claim is made in this slice; `TASK-251` and `#119` EV3
  remain queued. The deterministic assurance projection and bounded CI
  publishing exemplar (`SPEC-0224`) are documented below; observed model-free
  commands/results/costs/latency and limits are recorded in
  [`docs/evals/evidence-bundle.md`](../../docs/evals/evidence-bundle.md) and
  [`docs/evals/evidence-assurance.md`](../../docs/evals/evidence-assurance.md).

## Deterministic assurance projection and CI publishing exemplar (actual, `SPEC-0224` / #119 EV3 follow-up)

`SPEC-0224` adds a compact deterministic projection over the existing read-only
`#118` query results and a documented GitHub Actions publishing example. It
adds no `peritia` CLI verb, option, alias or frozen contract change (ADR-0015),
no store/schema/dependency and no approval, current eligibility, enforced gate
allow or merge authority.

- **Pure module and composition:** `src/capabilities/evidence/assurance-projection.ts`
  is strict TypeScript and effect-free (no filesystem, process, git, network,
  clock, randomness, model or dependency); it reuses the existing
  `evidence/context` result shapes and untrusted-text sanitization/Markdown
  escaping helpers without duplicating validation, eligibility, lineage,
  assessment or receipt logic. `scripts/lib/evidence-assurance.mjs` composes
  the existing read-only `queryEvidence` pending and context queries with the
  same explicit-current file validation, project-root resolution and filters;
  `scripts/evidence-assurance.mjs` is the thin CLI. It never initializes or
  writes `.peritia`, caches, executes checks, observes git/collector/checks
  implicitly, or calls a model/network. The context query is requested with
  its maximum source cap so `--max-bytes` truncation is owned by the
  projection.
- **Contract:** `node scripts/evidence-assurance.mjs [--project <dir>] [--current <file>] [--run <id>] [--spec <id>] [--task <id>] [--obligation <id>] [--predicate <id>] [--max-bytes <n>] [--json] [--help]`.
  JSON schema id `peritia/evidence-assurance-projection/1`, contract `1.0.0`,
  `query_only: true`, explicit assessment-only authorization and
  assessment-vs-enforced/merge-authority boundary text, `enforce_eligible:
  false`, current states/facts, store/filters, merged deduplicated/sorted
  pending+context findings and diagnostics, all visible obligations (with an
  explicit `pending_obligations` subset), required predicates, verified
  records, exceptions, counts, required unknowns, next steps, notes/rationale/
  exclusions, untrusted-data notice and projection-owned truncation/cap
  metadata. Every existing `#118` state is exposed explicitly; there is no
  aggregate score, pass rate, overall green/approved flag or approval/merge
  permission. Markdown is stably ordered and quotes/escapes untrusted artifact
  text; raw logs, transcripts, source contents, secrets/credentials and
  absolute local paths are not emitted. Required unknowns are preserved under
  truncation and omitted refs/cap-exceeded states are explicit (`--max-bytes`
  default `8192`, positive integer up to the existing context cap).
- **Exit semantics:** `0` when the merged findings list is empty (explicit
  unknown/stale/pending/omitted states are data); `1` when non-empty, including
  `missing_obligations` for a present empty store with no obligations/required
  checks (projection still emitted with explicit unknowns); `2` usage/read/
  parse error with no partial projection. No exit is approval, eligibility or
  an enforced gate allow.
- **CI exemplar and limits:** [`docs/guides/examples/evidence-publishing.yml`](../../docs/guides/examples/evidence-publishing.yml)
  is documented from [`docs/guides/evidence-lifecycle.md`](../../docs/guides/evidence-lifecycle.md)
  and is not a live workflow: fresh independent checkout, top-level
  `permissions: contents: read`, full-SHA pinned actions, no
  `pull_request_target`, no repository secrets, no write permissions, no
  automatic PR comments, no model invocation and no extra egress. It preserves
  concrete observable step ids/outcomes (`required_checks`, `evidence_publish`,
  `publish_summary`, `upload_artifacts`, `publish_status`) with `if: always()`
  failure observation and persisted job-local outcome files; required checks
  and the existing enforced review gate use actual exits, fresh job-local
  evidence is published/exported/inspected from a separate workspace or
  explicitly reported as `bundle: not-produced`, and required-check/gate
  failure is distinguished from projection/export/inspection/upload failure
  without masking either. Only sanitized projection/summary output is rendered
  to the job summary/uploaded; the exported bundle is a leak-guarded exact-byte
  copy whose untrusted content remains untrusted (best-effort redaction, not a
  DLP guarantee). GitHub artifact retention is finite, the job summary is not
  a durable audit store, a fresh job-local store is ephemeral unless uploaded,
  and no merge authority or live CI/retention enforcement claim is made.

## Review-ready projection and external-side consumer template (actual, `SPEC-0225` / #119 EV3 final follow-up)

`SPEC-0225` adds deterministic read-only review-ready assessment facts over an
existing exported bundle plus explicit current facts, and a reproducible
external-side consumer template; it adds no `peritia` CLI verb/option/alias,
contract version, storage, schema duplicate, trust uplift, approval/merge
authority, model/network call or committed external-repository change.

- **Pure module and additive detailed facts:** `src/capabilities/evidence/review-ready.ts`
  is strict TypeScript and effect-free (schema `peritia/evidence-review-ready/1`,
  contract `1.0.0`), consuming only the additive pure detailed-facts helper
  `inspectBundleFactsDetailed` in `src/capabilities/evidence/bundle.ts`. The
  existing `inspectBundleFacts` / `peritia/evidence-bundle-result/1` output and
  behavior stay unchanged; the helper exposes the normalized validated
  manifest, packet facts (criteria/checks/embedded claims), revalidated receipt
  artifacts referenced by the source store manifest, normalized current facts
  preserving obligations/bindings/required checks/exceptions and per-input
  comparison states, sorted existing integrity/validation findings and
  deterministic packet-embedded-claim comparisons. Packet-embedded receipts are
  untrusted claims, never observed proof; evidence results and dependency facts
  come only from revalidated manifest-referenced receipt artifacts.
- **Bundle-wide claim mismatch rule:** the projection compares every
  packet-embedded receipt ID/result/producer/input claim against the referenced
  receipt artifacts and emits a bundle-wide sorted
  `embedded_receipt_claim_mismatch` finding whenever any claim disagrees or a
  referenced artifact is missing. This is a bundle-wide integrity failure:
  priority (1) makes every obligation in the bundle `ineligible` regardless of
  which obligation the mismatching receipt appears to affect.
- **Projection contract:** deterministic JSON key/order and Markdown section/
  order expose `schema`, `contract_version`, `query_only: true`,
  assessment-only `authorization: none`, `enforce_eligible: false`, explicit
  assessment-vs-enforced and merge-authority-none boundary, bundle identity/
  producer/supported versions/original provenance/digest domains/scope,
  integrity state and sorted findings, recorded provenance (`level: "declared"`,
  `authentication: "none"`), current applicability/states, explicit sorted
  deduplicated `invalidation_reasons` (`current_facts_absent`; required/missing/
  mismatch field tokens; `producer_not_trusted`; `bundle_findings`;
  `embedded_receipt_claim_mismatch`; `dependency_coverage_partial`/`unknown`;
  `lineage_unknown`; `required_unknown`), policy/tool/config identity, sorted
  criteria, obligations with chosen binding/predicate/matching receipt results/
  exact result-disposition mapping/reasons/evidence-artifact refs, subject and
  input dependency digests/coverage, explicit `conservative_rerun_required`,
  declared `trust_basis`, sorted artifact references, unknown coverage/
  omissions/lineage and sanitized untrusted text with no raw logs/transcripts/
  source contents/secrets/credentials/absolute local paths. There is no
  aggregate score/pass-rate/green/approved/allow/decision/merge-permission
  field; no field converts a copied/valid bundle, trusted-producer
  configuration or recorded pass into current eligibility or approval.
- **Script contract and exits:** `scripts/lib/evidence-review-ready.mjs` plus
  thin `scripts/evidence-review-ready.mjs` implement
  `node scripts/evidence-review-ready.mjs --bundle <path> [--current <file>] [--json] [--help]`
  over the read-only adapter entry point `reviewReadyEvidenceBundle` in
  `src/adapters/evidence/bundle-io.ts`, reusing the existing bounded bundle
  inspection/containment/current-parsing path. Strictly read-only: no
  extraction/execution/writes/store initialization/implicit git or check
  observation/model/network. Exit `0` only when emitted findings, invalidation
  reasons and `conservative_rerun_required` are empty and every obligation is
  `recorded-pass` (informational manifest unknown/omission data stays data);
  exit `1` when a projection is emitted with any finding/invalidation reason/
  conservative rerun/non-pass disposition (including missing/malformed manifest
  or invalid artifacts inside an existing bundle directory); exit `2` only for
  CLI usage errors, an unreadable/missing bundle path, unreadable/malformed/
  invalid `--current` input or an internal read failure preventing emission,
  with stderr and no projection.
- **External-side consumer and honest limit:** the reproducible Python 3
  stdlib template `docs/guides/examples/evidence-external-consumer.py` reads
  only the published bundle manifest and public CLI/JSON contracts
  (`evidence inspect-bundle` and `scripts/evidence-review-ready.mjs`), disallows
  internal imports and storage-layout coupling, is read-only and model/network-
  free, and emits only `deny`, `incomplete` or `not-approved` (clean
  recorded-pass stays `not-approved`) — never approval/transition/merge
  authority. It was exercised only as a temp-copy addition on a throwaway
  `git archive` copy of the pinned `twlabs/sas-to-dbx-accelerator` snapshot
  `3c3e68d` (never a committed external change or live Ordito/`#105` native
  integration) and in isolated model-free fixture workspaces. The golden
  fixture `contracts/evidence/fixtures/review-ready-cross-repo.json`,
  tests, observed commands/results/costs/latency/limits and residual trust
  boundary are recorded in
  [`docs/evals/evidence-review-ready.md`](../../docs/evals/evidence-review-ready.md).
  Residual limits: same-user mutable bundle/current inputs, no authentication/
  PKI/encryption/sandbox, best-effort redaction and leak-guarded exact-byte
  bundles (not DLP), conservative rerun on unknown coverage or partial/
  mismatched/absent inputs, and no live external integration or approval
  claim.

## Pure semantic projection and conservative affected-input closure (actual, `SPEC-0231` / #121 semantic slice)

`SPEC-0231` adds the pure effect-free strict-TypeScript module
`src/capabilities/evidence/semantic-projection.ts` (no filesystem, process, git,
network, clock, randomness, model or new dependency access; imports only
existing pure capability/kernel helpers `context.ts`, `context/primitives.ts`,
`review-ready.ts` and `bundle.ts` types). It exports the exact constants, closed
vocabularies, types and `buildSemanticProjection(facts: DetailedBundleFacts,
options?: SemanticProjectionOptions): SemanticProjectionResult`. It adds no
`peritia` verb/option/wrapper, schema family, store, graph engine, exported
mutation or authority.

### Constants and boundary

- `SEMANTIC_PROJECTION_SCHEMA = "peritia/evidence-semantic-projection/1"`
- `SEMANTIC_PROJECTION_CONTRACT_VERSION = "1.0.0"`
- `SEMANTIC_PROJECTION_AUTHORIZATION = "none — assessment data only; never approval, current eligibility, an enforced gate allow or consumer authorization"`
- `SEMANTIC_PROJECTION_BOUNDARY = "Assessment only: this projection is read-only semantic/closure data over existing bundle facts; it is never approval, Evidence eligibility, current eligibility, authorization, an enforced gate allow or merge authority. Unresolved role labels are working labels only, not accepted glossary terms; conflicts, unknown scope, invalid or semantic-only support are never promoted."`
- Output `query_only` is literal `true`, `enforce_eligible` literal `false`,
  and `untrusted_data_notice` equals the existing `UNTRUSTED_DATA_NOTICE` in
  `src/capabilities/evidence/context.ts`. No aggregate score, pass rate or
  single eligibility/pass/approval boolean exists; `consumer_authorization` is
  always `{ status: "none", authorization: SEMANTIC_PROJECTION_AUTHORIZATION,
  note: "projection never grants approval, current eligibility, enforcement or
  consumer authorization" }`.

### Role sources and label statuses

`SEMANTIC_ROLE_SOURCES` is a frozen ordered array of exactly seven entries
(`{ role, accepted_terms, label_status, adjacent_terms, canonical_sources,
note }`); label statuses are closed to `accepted_equivalent`,
`accepted_distinct`, `unresolved_working_label` and `decomposed_unresolved`.
The six `#121` role distinctions plus the explicit accepted
`AcceptanceCriterion` mapping stay explicit; no working label is promoted, no
`fact` role/alias exists, and `docs/glossary.md` is unchanged.

| Role | Accepted terms | Label status | Adjacent terms | Canonical sources | Note |
| --- | --- | --- | --- | --- | --- |
| `obligation_definition` | `Obligation` | `accepted_equivalent` | none | `docs/glossary.md (Obligation)`, `src/capabilities/spec/contract.ts`, `src/capabilities/evidence/implementation-contract.ts` | descriptive #121 role only, not a new term |
| `criterion` | `AcceptanceCriterion` | `accepted_distinct` | none | `docs/glossary.md (AcceptanceCriterion)`, `contracts/review/review-packet.schema.json` | explicit accepted mapping, not one of the six #121 distinctions, never promoted to Obligation |
| `observation` | `Observation`, `Predicate result` | `accepted_equivalent` | none | `docs/glossary.md (Observation)`, `docs/glossary.md (Predicate result)`, `contracts/evidence/evidence.schema.json` | recorded value/artifact reference distinct from named outcome; candidate `fact` wording explicitly rejected with no entry/alias |
| `applicability_decision` | none | `unresolved_working_label` | `Requirement`, `Readiness`, `SpecReadinessReport` | `docs/analysis/architecture/contract-semantic-refresh.md`, `src/capabilities/evidence/context/assess.ts` | no invented accepted term or glossary edit |
| `check_execution` | none | `unresolved_working_label` | `Producer`, `Predicate result`, `Execution identity`, `Effect class` | `docs/analysis/architecture/contract-semantic-refresh.md`, `contracts/evidence/evidence.schema.json` | unresolved working label only |
| `receipt_eligibility` | none | `decomposed_unresolved` | `Evidence eligibility`, `Derived grading`, `Gate`, `Enforcement boundary`, `Producer provenance` | `docs/analysis/architecture/contract-semantic-refresh.md`, `contracts/evidence/README.md`, `src/capabilities/evidence/eligibility.ts` | NOT equivalent to accepted `Evidence eligibility`; decomposed into structural/contextual/derived-grading/gate/enforcement/store validation |
| `consumer_authorization` | none | `unresolved_working_label` | `Approval`, `Review exception`, `Enforcement boundary` | `docs/analysis/architecture/contract-semantic-refresh.md`, `src/capabilities/evidence/review-gate.ts` | decomposed onto adjacent caller authority terms; projection always `none`, no authority created |

### Closed vocabularies

Tests compare these frozen arrays exactly:

- `SEMANTIC_DEPENDENCY_KINDS = ["source", "config", "test", "tool", "policy", "subject", "spec", "declared_dependency", "unknown"]`
- `SEMANTIC_DEPENDENCY_STATES = ["match", "mismatch", "missing", "unrelated", "invalid", "unknown"]`
- `SEMANTIC_SUPPORT_KINDS = ["deterministic", "semantic", "mixed", "none", "unknown"]`
- `SEMANTIC_OBLIGATION_STATES = ["recorded-pass", "ineligible", "unknown", "stale", "unresolved", "missing", "conflict", "failed", "error", "not-applicable"]`
- `SEMANTIC_RESULT_OUTCOMES = ["pass", "fail", "unknown", "error", "not_applicable"]`
- `SEMANTIC_PREDICATE_RESULT_STATES = ["observed", "conflict", "unknown"]`
- `SEMANTIC_APPLICABILITY_STATES = ["match", "mismatch", "invalid", "unknown"]`
- `SEMANTIC_CLOSURE_SCOPES = ["complete", "partial", "unknown"]`
- `SEMANTIC_CLOSURE_STATUSES = ["complete", "partial", "unknown"]`
- `SEMANTIC_PRESERVATION_STATUSES = ["preserved", "not_preserved", "unknown"]`
- `SEMANTIC_CONFLICT_KINDS = ["obligation", "criterion", "receipt", "predicate_result", "dependency"]`

`SEMANTIC_REASON_CODES` is the exact frozen sorted 42-entry set:
`bundle_findings`, `claim_mismatch`, `conflicting_identity`,
`conflicting_results`, `current_facts_absent`, `dependency_coverage_partial`,
`dependency_coverage_unknown`, `dependency_declared_unmatched`,
`dependency_digest_mismatch`, `dependency_duplicate_id`,
`dependency_invalid_declaration`, `dependency_kind_unknown`,
`dependency_scope_partial`, `dependency_scope_unknown`,
`embedded_receipt_claim_mismatch`, `input_mismatch`, `input_missing`,
`input_unrelated`, `inputs_mismatch`, `inputs_missing`, `integrity_ineligible`,
`lineage_unknown`, `manifest_missing`, `missing_result`,
`no_confirmed_binding`, `policy_mismatch`, `policy_missing`,
`producer_not_trusted`, `required_unknown`, `result_error`, `result_failed`,
`result_not_applicable`, `result_unknown`, `semantic_support_only`,
`spec_mismatch`, `spec_missing`, `subject_mismatch`, `subject_missing`,
`support_kind_unknown`, `tool_version_mismatch`, `tool_version_missing`,
`trust_ineligible`. `manifest_omission` and `manifest_unknown` are not reason
codes.

### Stable IDs, shapes and entity/canonical mapping

Top-level key insertion order (and stable JSON content) is exact: `schema`,
`contract_version`, `query_only`, `authorization`, `enforce_eligible`,
`boundary`, `untrusted_data_notice`, `role_sources`, `source`, `obligations`,
`criteria`, `observations`, `predicate_results`, `receipts`, `findings`,
`unknowns`, `omissions`, `claim_comparisons`, `conflicts`, `closure`,
`consumer_authorization`. Options default to `{}`, `dependencies` to `[]`,
`dependency_scope` to `"unknown"` and `support` to `{}`; untyped malformed
containers normalize fail-closed to those defaults without a conflict or
closure reason; invalid `dependency_scope` becomes `"unknown"` with
`dependency_scope_unknown`; invalid declaration elements become the
`dependency:invalid` conflict with `dependency_invalid_declaration` (plus
`dependency_kind_unknown` for an invalid kind); invalid support annotation
values become `unknown` with `support_kind_unknown`.

| Entity | Stable ID / ref | Canonical source | State/source mapping |
| --- | --- | --- | --- |
| Source bundle | `source.bundle_present`, `source.bundle_id` | recorded detail only | `manifest` null yields false/null/empty and `manifest_missing`; absent current yields null/empty and `current_facts_absent` |
| Subject | `subject:reviewed` (fixed) | recorded/current digests from manifest/current sanitized | copied `applicability.states.subject`; `match` none, `unknown` `subject_missing`, `mismatch`/`invalid` `subject_mismatch` |
| Policy | `policy:reviewed` (fixed) | recorded/current digests | copied `applicability.states.policy`; `policy_missing`/`policy_mismatch` |
| Spec | `spec:reviewed` (fixed) | recorded/current id/digest/scope | copied `applicability.states.spec`; `spec_missing`/`spec_mismatch` |
| Tool producer | `tool:<name@version>` or `tool:unknown` (fixed) | sorted unique `current.recorded_producers` | copies `applicability.states.tool_version`; reason precedence `current_facts_absent` -> `manifest_missing` -> `tool_version_missing` (null trusted) -> `producer_not_trusted` (untrusted producer) -> `tool_version_mismatch` (tool manifest mismatch) -> copied state unknown/mismatch mapping |
| Observed input | observation `id: "input:"+ref`, `ref: "observation:"+ref`; node `input:<ref>` or bound declaration id | `current.input_comparison` recorded/current digest and state copied | match none, mismatch `input_mismatch`, missing `input_missing`, unrelated `input_unrelated`, unknown `current_facts_absent` or `input_missing`; no declaration -> `dependency_kind_unknown` |
| Obligation | `id`, `ref: "obligation:"+id` | `Obligation` (`caller-supplied` only) | only `facts.current.obligations`; packet criteria are never promoted; review-ready disposition/reasons mapped to closed codes, duplicates conflict with `conflicting_identity` |
| Criterion | `id`, `ref: "criterion:"+id` | `AcceptanceCriterion` | packet criteria only, duplicate ids preserved with `conflicting_identity` |
| Observation | `input:<ref>` / `observation:<ref>` | `Observation` | `recorded` / `current_only` / `unknown` from recorded/current digest presence; `recorded_in` sorted unique `receipt:<id>` across all receipts including invalid |
| Predicate result | `predicate-result:<receipt.id>#<result.id>`, `ref: "predicate:"+result.id` | `Predicate result` | valid receipts only; outcomes `pass|fail|unknown|error|not_applicable` (unrecognized -> `unknown` + `result_unknown`); duplicate result ids state `conflict`; invalid receipt results never appear |
| Evidence receipt | `id` and `ref: "receipt:"+receipt.id` | `Evidence receipt` | sorted by id/artifact path; one entry per supplied receipt including invalid |
| Findings | sorted `facts.findings` plus `facts.claim_findings` | source `bundle` or `claim` | sanitized `code`/`message`/`path` |
| Unknowns | sorted `manifest.unknowns` | source `manifest` | classification reuses review-ready `unknown_coverage.required_refs`; null or non-required ref is informational |
| Omissions | sorted `manifest.omissions` | source `manifest` | default documented five omissions are informational and do not block completeness |
| Claim comparison | sorted `facts.claim_comparisons` | sanitized `{receipt_id, claim_index, artifact_path, artifact_status, status, mismatched_fields}` | status mismatch, artifact invalid or non-empty fields block with `claim_mismatch` |

### Receipt eligibility decomposition

Each receipt entry exposes fixed key order `{ id, ref, bundle_path,
canonical_source, producer, evidence_basis, structural_validity,
validation_errors, results, provenance_trust, applicability, derived_grading,
gate_assessment, evidence_eligibility, consumer_authorization,
enforce_eligible, reason_codes }`: structural validity from supplied
`status`/`validation_errors`; `results[]` sorted `{ id, result_untrusted,
accepted }` with `accepted` true only when structural validity is valid;
`provenance_trust` from the caller-supplied trusted-producers compatibility
allowlist (`unknown` when producer or trusted list is null, `untrusted` adds
`producer_not_trusted`/`trust_ineligible`, compatibility only and not
authentication); `applicability` copied from bundle-level
`current.applicability` (never recomputed per receipt); `derived_grading`
evidence basis plus lineage status; explicit `gate_assessment:
"not_projected"`, `evidence_eligibility: "not_supplied"`,
`consumer_authorization: "none"`, `enforce_eligible: false`; invalid receipts
add `integrity_ineligible`. No single eligibility or pass boolean exists.

### Support annotations (disclosure only)

Caller-supplied `options.support` maps predicate id to `deterministic`,
`semantic` or `mixed`. Absent, invalid or dangerous-keyed annotations are
`unknown` with `support_kind_unknown` (never assumed deterministic). An
obligation derives `support_kind` from associated valid predicate results
(no predicate or no associated result -> `none`; any unknown -> `unknown`; all
same annotation -> that kind; otherwise `mixed`). `semantic_only` is true only
for an observed passing result or recorded-pass obligation with `semantic`
support, adding `semantic_support_only`. Support fields never change closure
or `conservative_rerun_required` and are never deterministic proof or a quality
claim.

### Dependency nodes, declarations and conflicts

Dependency nodes are sorted by `id`, `kind`, `state`, `recorded_digest`,
`current_digest`, `source`, `reason_codes` with keys `{ id, kind, state,
recorded_digest, current_digest, source, reason_codes }` and `source` closed to
`fixed`/`observed`/`declared`. Observed input refs bound by exactly one valid
declaration use the declaration id/kind with source `declared` and copied
comparison digests; zero or multiple bindings emit `input:<ref>` kind `unknown`
source `observed`, and multiple bindings also emit each declaration node and an
`input:<ref>` duplicate-ref conflict. A bound declaration with non-null digest
different from a non-null recorded digest overrides state to `mismatch` adding
`dependency_digest_mismatch`; non-null digest with null recorded digest
overrides to `missing` adding `dependency_declared_unmatched`. Declarations not
matching observed inputs (including multiple distinct `ref: null` entries)
emit their own declaration id, source `declared`, state `missing`,
`dependency_declared_unmatched`. Declarations whose `ref` equals a fixed node
id emit no node and conflict with id/ref `declaration.id` and reason codes
`dependency_declared_unmatched`, `dependency_duplicate_id` (plus
`dependency_kind_unknown` for an invalid kind). Invalid declarations produce
one merged `dependency:invalid` conflict with `ref: null`,
`dependency_invalid_declaration` and (invalid kind) `dependency_kind_unknown`.
Duplicate declaration ids conflict with `dependency_duplicate_id`; duplicate
observed-ref bindings conflict with id/ref `input:<ref>`. Every valid
declaration still emits its node (no first/last-wins drop).

Conflicts are sorted entries `{ kind, id, ref, reason_codes }` with closed kinds
`obligation`, `criterion`, `receipt`, `predicate_result`, `dependency`:
duplicate raw `current.obligations` ids -> `obligation` conflict id raw id, ref
`obligation:<id>`, `conflicting_identity`; duplicate raw `packet.criteria` ids
-> `criterion` conflict ref `criterion:<id>`; duplicate supplied receipt ids ->
`receipt` conflict ref `receipt:<id>`; duplicate result ids within one receipt
-> `predicate_result` conflict id
`predicate-result:<receipt_id>#<result_id>`, ref `predicate:<result_id>`,
`conflicting_identity` plus `conflicting_results` when normalized outcomes
differ. Multiple receipts legitimately sharing a producer identity are not a
conflict. Duplicates already collapsed by `bundle.ts` before
`DetailedBundleFacts` (normalized receipt-by-id maps, recorded input dedupe,
producer set lists) are NOT recoverable and are a documented limitation, not a
detected claim.

### Closure precedence and preservation

`closure` keys are `{ scope, status, reason_codes, dependencies,
unaffected_preservation, conservative_rerun_required, enforce_eligible:
false }`; `reason_codes` is the sorted unique closed union of dependency,
source, receipt, findings, claim, scope and conflict reasons.

1. `unknown` when current facts are absent (`current_facts_absent`), manifest
   is null (`manifest_missing`), `current.inputs` is null (`inputs_missing`),
   lineage status is not `complete` or lineage omissions exist
   (`lineage_unknown`), or scope is absent/`unknown`/invalid
   (`dependency_scope_unknown`).
2. `partial` when scope is `partial` (`dependency_scope_partial`), any
   dependency state is non-`match`, any dependency has unknown kind, unmatched/
   duplicate/invalid/digest-mismatched declarations or closure conflicts exist,
   `facts.findings` exist (`bundle_findings`), `claim_findings` or matched
   claim comparisons are not clean (`claim_mismatch`), any receipt is
   structurally invalid (`integrity_ineligible`), required unknown coverage
   exists (`required_unknown`), or `current.dependency_coverage` is not
   `complete` (`dependency_coverage_partial`/`dependency_coverage_unknown`).
3. `complete` only when scope is `complete`, current facts/manifest/complete
   inputs/complete lineage are present, every observed input is bound by
   exactly one valid known-kind declaration, every declaration matches an
   observed input, every fixed node matches, dependency coverage is `complete`,
   no required unknown coverage exists and there are no closure reasons,
   conflicts, findings, invalid receipts or mismatched claim comparisons.
   Default documented bundle omissions and informational manifest unknowns do
   not block completeness.

`unaffected_preservation` is `preserved` only for `complete`, `not_preserved`
for `partial` and `unknown` for `unknown`; it is an assessment closure label,
never `Evidence eligibility` or authorization. Unknown scope is never inferred
complete or preserved. `conservative_rerun_required` is computed independently
(not copied from review-ready) and is true unless closure status is `complete`,
`conflicts` is empty, every obligation disposition is `recorded-pass`, and no
predicate result has outcome `fail`/`error`/`unknown` or state
`conflict`/`unknown`; semantic-only/unknown support does not change it.

### Sanitization, fixture, evidence and limits

The module locally mirrors the private review-ready bounded sanitizer
(maximum 400 characters; absolute-path redaction and
`javascript:`/`data:`/`vbscript:` active URI redaction; dangerous keys
`__proto__`/`constructor`/`prototype` ignored) on top of the existing
`sanitizeUntrustedText`/`stableJson` helpers; raw logs, transcripts, source
contents, credentials, absolute paths, active dangerous URIs and dangerous keys
are excluded, inputs are never mutated, objects use fixed key order and arrays
are deterministically sorted so JSON is stable under input permutations, and
absent/partial typed facts or malformed untyped options fail closed without
throwing. The portable synthetic fixture
`contracts/evidence/fixtures/semantic-projection.json` and model-free/typed
tests `scripts/lib/evidence-semantic-projection.test.mjs` and
`src/capabilities/evidence/semantic-projection.test.ts` cover the contract
matrix and regressions; exact commands, counts, versions, fixture/golden
hashes and honest limits are recorded in
[`docs/evals/evidence-semantic-projection.md`](../../docs/evals/evidence-semantic-projection.md).
Non-claims: no authentication/PKI/encryption/sandbox/DLP, no store, database,
graph engine or inspection/import authority, no live external consumer/CI/#98/
#99/APSD claim, no approval/current-eligibility/enforced-gate-allow/merge
authority, no paid/model/network draw, and no glossary/ADR/policy/history
rewrite.

## Legacy advisory limits and relevance

`evaluateReviewGate` remains a pure offline assessment gate: it validates
packets/findings/verdicts and the existing receipts but does not resolve
criteria coverage evidence refs. `evaluateEnforcedReviewBoundary` resolves
`criteria_coverage.evidence_refs` against observed current checks, observed
handover receipt results, explicit observations or caller-authority semantic
judgments for declared subjective criteria; whole-receipt refs require a
non-empty all-pass result set, observation field lookup is own-property (prototype
keys never resolve), unresolved/invalid deterministic support fails to
`incomplete`/`deny`, and legacy coverage entries without `evidence_refs` are
preserved with a `coverage_evidence_unresolved` disclosure instead of pretending
they were resolved. Implementation receipts require
caller-context binding (`subject`, `policyDigest`, `inputs`, `oracle`) and a
caller-owned AC/OB eligibility map to deterministic run/predicate refs or an
explicitly labelled semantic judgment; semantic support is never promoted to
deterministic proof. See `docs/analysis/evidence/relevance-lineage.md` and
`docs/evals/evidence-lineage.md`.

## Bound producer and consumer

The first real existing binding is the deterministic `checkRun()` verdict
producer in `scripts/lib/evals/runcheck.mjs` consumed by
`scripts/check-eval-run.mjs` through the thin
`scripts/lib/evidence-adapter.mjs`. The review collector effects
(`scripts/lib/review-collector.mjs`) are a compatibility facade over
`src/adapters/evidence/git-observation.ts` (with bounded filesystem reads in
`filesystem-io.ts`), preserving the existing `ReviewPacket`/receipt producer
contract. The adapter declares its producer
name/version mapping, maps missing identity to explicit `unknown`, and
`check-eval-run.mjs` validates the receipt in memory before its existing
report/exit status. Default output/exit semantics are unchanged; no new flag is
added here. `scripts/check-evidence.mjs` and `scripts/eval.mjs` are untouched.

## Migration route (from the inventory)

- **Reuse now / adapt through this vocabulary:** `runcheck.mjs` run verdicts via
  the thin adapter; decision-contract/decision-replay and correction-proposal
  named outcomes can map through adapters without changing their own contracts.
- **Adapt later:** `check-evidence.mjs` citation findings, `spec-check.mjs`
  findings, `check-sensor-parity.mjs` exit/output and `runs/metrics` sidecars
  remain in their own shapes until a concrete consumer needs a receipt.
- **Defer:** `prose.mjs` and `tdd-signature.mjs` keep their present contracts;
  no migration is authorized in this M0 slice.
