# Evidence lifecycle consumer guide

This guide is for developers, coding agents and reviewers using the shipped
project-local evidence lifecycle in a project checkout. It records only
behaviors implemented in this checkout; planned work is labelled. Commands are
model-free and read-only unless explicitly named as writes.

Related contracts and design:
[CLI contract](../cli.md),
[evidence contract](../../contracts/evidence/README.md),
[project-local store design](../analysis/evidence/discovery-and-handover.md),
[store adapter and migration evidence](../evals/evidence-store.md),
[discovery/context evidence](../evals/evidence-context.md),
[portable evidence bundle evidence](../evals/evidence-bundle.md),
[assurance projection and CI exemplar evidence](../evals/evidence-assurance.md),
[review-ready projection and external consumer evidence](../evals/evidence-review-ready.md),
[threat model](../security/threat-model.md),
[enforcement boundary](../analysis/evidence/enforcement-boundary.md).

## What is tracked and what is operational

| Path | Class | Behavior |
| --- | --- | --- |
| `.peritia/profile.json` | Tracked project configuration | Compact profile written explicitly by `peritia init`; never migrated into the store |
| `.peritia/evidence/` | Managed operational state (ADR-0010, ignored by policy) | Optional immutable review packet/receipt inventory created only on explicit use |
| `.peritia/reports/`, `.peritia/state/`, `.peritia/cache/` | Managed operational areas | Reserved managed operational roots; no automatic initialization or speculative directories |
| `.peritia/activation/` | Separate activation context | Activation apply/rollback journal/backup/receipt/lock state; not part of the evidence store |
| Eval lab store `~/.local/share/opencode/evals/runs/` | Local eval lab state | Out of scope; `evidence run`/`evidence audit` read it as before |
| Project docs/specs/ADRs/`REASONS`/evals | Authored project knowledge | Never migrated into `.peritia/evidence` |

The filesystem is authoritative: there is no database, CAS, index, daemon or
network service. Store publication and reads validate versions, exact-byte and
canonical-json digests, lineage, containment and size bounds. Storage never
uplifts trust or supplies caller authority.

## Explicit output, no implicit store, no implicit execution

- Queries (`peritia evidence status|list|show|explain|pending|context` and
  `node scripts/evidence-context.mjs <verb>`) are read-only. They never
  initialize the store, create `.peritia`, write files, create caches, execute
  checks or call a model/network.
- A missing store is an explicit finding (`store_missing`, exit 1); a present
  empty store is explicit (`store-empty`) with no runs: `status`/`list`/
  `context` exit 0 with no findings, while `pending` exits 1 for
  `missing_obligations` and any explicit `--run` not present exits 1 with
  `run_missing`. No global/HOME fallback exists.
- Publishing is explicit opt-in only:

```sh
# explicit opt-in publication of the exact collected packet + embedded receipts
node bin/peritia.mjs review packet --repo . --base <rev> --head <rev> \
  --spec docs/specs/<spec>.md --checks <descriptor-json> --created-at <iso> \
  --id <packet-id> --json --store-publish [--store-run-id <run-id>]
```

  This writes `.peritia/evidence/runs/<run-id>/{manifest.json,artifacts/packet.json,receipts/<receipt-id>.json}`
  deterministically, idempotently for identical content and refuses conflicts
  without clobbering. Without `--store-publish`, `review packet` stdout/exit
  behavior is unchanged and nothing is written.
- Stored packet consumption is explicit: `peritia review gate --stored-packet
  <run-id>/packet.json --store-project <dir>` (assessment) or with `--enforce`
  (fresh observation still required). Missing/corrupt/unsupported/conflicting
  stored data exits 2 deterministically; storage never replaces fresh
  observation or caller authority.
- Portable bundle export is explicit caller action and writes only a new
  output directory; inspection is read-only (see below).

## Inspecting and managing evidence

Use the shared read-only queries; they use one shared public interface rather
than walking `.peritia` directories:

```sh
# overview + explicit current-context state
node bin/peritia.mjs evidence status --project . --json
node bin/peritia.mjs evidence list --project . --run <run-id> --spec <spec-id> --json
node bin/peritia.mjs evidence show --project . --run <run-id> --json
node bin/peritia.mjs evidence explain --project . --run <run-id> --obligation AC-1 --json
node bin/peritia.mjs evidence pending --project . --run <run-id> --current current.json --json
node bin/peritia.mjs evidence context --project . --run <run-id> --current current.json --max-bytes 4096 --json
```

- `explain` traces both directions: obligation -> binding -> predicate ->
  observation/execution -> receipt -> assessment, and reverse predicate ->
  observation/receipt -> obligation/required-check -> assessment, with named
  ineligibility reasons.
- All queries accept `--json` for deterministic JSON; the default is
  deterministic Markdown. Stable references use existing identities (`evidence:run:...`,
  `predicate:...`, `obligation:...`, `binding:...`, `required-check:...`).
- No new schema or index is created; the store filesystem remains the source.

### Current context must be explicit

Stored artifacts are historical observations. Provide current facts through
`--current <file>`; absent fields stay `unknown`/`ineligible`, never guessed:

```json
{
  "subject": {
    "base": "<base>",
    "head": "<head>",
    "working_tree_digest": "sha256:...",
    "reviewed_subject_digest": "sha256:..."
  },
  "policy_digest": "sha256:...",
  "spec": { "id": "SPEC-0000", "digest": "sha256:...", "scope": ["path/"] },
  "trusted_producers": ["review-collector@1.0.0"],
  "required_checks": ["lint"],
  "authorized_exceptions": [],
  "now": "2026-12-19T00:00:00.000Z",
  "obligations": [{ "id": "AC-1", "kind": "AC", "task": "task-1" }],
  "bindings": [
    { "obligation": "AC-1", "predicate": "lint", "confirmed": true, "confirmed_by": "caller" }
  ]
}
```

`trusted_producers` is compatibility/trust configuration, not authentication.
`required_checks` is caller authority; a packet that omits/downgrades a
caller-required check is a finding. `authorized_exceptions` are scoped to
subject/spec/scope/predicate and, when expiring, require a valid explicit
`now`; a matching unexpired exception for a failed predicate yields
`requires_approval` (never allow) and never waives a missing observation
(which stays a `missing_predicate_evidence` finding, exit 1); an
expired/mismatched one is an explicit finding. `bindings` in this first
slice are manual confirmed bindings only (`confirmed: true` plus non-empty
`confirmed_by`); absent/unconfirmed bindings leave obligations `unresolved`
and invent no requirement or authorization. Stored receipts remain
`assessment_eligible` data at most; `enforce_eligible` is always `false` and
no query output is an enforced gate allow.

## Pending obligations and bounded handover context

`pending` reports obligations/required predicates with explicit states
(`pass`, `failed`/red, `missing`, `stale`, `unknown`, `ineligible`, `error`,
`not_applicable`, `conflict`, `unresolved`, `requires_approval`), reasons and
actionable suggestions. Missing observations and red required results are
findings (exit 1; a valid scoped exception for a failed predicate yields
explicit `requires_approval` data and never waives a missing observation);
stale/unknown/pending/unresolved/requires_approval states are explicit data
(exit 0).

`context` builds a bounded handover for resuming work without a prior
transcript:

- deterministic cap `--max-bytes <n>` (default 4096 UTF-8 bytes) and optional
  `--max-chars <n>` (Unicode code points), no tokenizer/model;
- current subject/policy/spec/authority/time states, rationale, verified vs
  pending items, next steps, scoped exception summaries and an untrusted-data
  notice;
- `required_unknowns` are always present even when optional sections are
  truncated/omitted; `budget.truncated`, `omitted_count`, `omitted_refs` and
  `required_unknowns_preserved` are explicit, and `cap_exceeded` reports when
  the minimal envelope plus required unknowns alone exceeds the cap;
- raw logs, transcript contents, source-file contents and secrets/credentials
  are excluded by default. Artifact Markdown/messages are untrusted data:
  redacted for secret/path patterns and escaped/quoted as `[data]` in Markdown
  (never instructions). Best-effort redaction is not an exhaustive DLP claim.

Exit semantics for queries: `0` completed/no findings (unknown/stale/pending
explicit data), `1` explicit findings/missing/corrupt/invalid, `2`
usage/read/parse error. None is approval or an enforced gate allow; the
enforced review boundary remains separate (`docs/analysis/evidence/enforcement-boundary.md`).

## Portable evidence bundles (export and read-only inspection)

`SPEC-0223` adds the first bounded `#119` slice: an explicit allowlisted export
and a strictly read-only independent inspector for a versioned directory bundle.
It is not an import/archive format, signing mechanism or CI publishing system.

```sh
# explicit export of one stored run to a new directory (never overwrites)
node bin/peritia.mjs evidence export --run <run-id> --output <new-dir> --project . --json

# read-only inspection from a separate workspace, optionally with explicit current facts
node bin/peritia.mjs evidence inspect-bundle <new-dir> --current current.json --json
```

- **Contract:** `contracts/evidence/bundle.schema.json` fixes manifest version
  `1.0.0` (`bundle-manifest.json`) with subject/policy/spec identity, producer,
  digest algorithm and distinct exact-bytes/canonical-json domains, original
  provenance, allowlisted artifact digest/size/reference entries, selected
  scope, lineage, explicit omissions/unknowns and assessment-vs-enforced
  labels. Absent/malformed/unknown/newer versions fail closed. It does not
  duplicate the receipt schema.
- **Export flags/exits:** `--run <id>` and `--output <path>` are required;
  `--project <dir>` uses the same read-only project-root resolution as the
  queries (no global fallback); `--output` resolves from cwd and any existing
  path is refused. `--json` emits deterministic schema
  `peritia/evidence-bundle-result/1`; text mode uses stable ordered sections and
  counts. Exit `0` exported, `1` refused/finding/partial/recovery-required, `2`
  usage/parse error.
- **Allowlist and write safety:** only the source store manifest, packet artifact
  and manifest-listed receipt artifacts are copied byte-for-byte after digest
  validation (never rehashed); raw logs, transcripts, source contents and
  credentials/secrets are excluded by default and no inclusion flag exists. A
  best-effort leak/redaction check refuses credential-like content (not a DLP
  guarantee). Publication uses same-parent bounded staging, per-file fsync,
  atomic no-clobber output reservation, manifest-last ordering and
  parent-directory fsync where supported; durability/cleanup failure fails
  closed and reports `recovery-required`/cleanup diagnostics, never a complete
  partial bundle. The source store and paths outside the output are untouched;
  existing outputs, races, unsafe/symlink paths, conflicts and
  missing/corrupt/incomplete/unsupported sources are refused.
- **Inspection flags/exits:** `inspect-bundle <path>` is required; optional
  `--current <file>` uses the existing evidence-context input shape for
  explicitly supplied current facts (no implicit git/collector/check
  observation; absent facts leave applicability/staleness `unknown`). It
  validates schema/version `1.0.0`, containment, duplicates/conflicts, bounded
  size/count, digests, packet/receipt/source-manifest validity and lineage;
  never extracts, executes, writes, calls a model/network or follows untrusted
  paths/symlinks. Exit `0` valid/no findings (explicit omissions/unknowns are
  data), `1` findings (missing/tampered/corrupt/duplicate/conflict/unsupported
  version/path/size/lineage/current mismatch), `2` usage/read/parse error.
- **Never trust uplift:** integrity, recorded provenance/applicability and
  authorization are reported separately; copied/valid bundles and explicit
  trusted-producer configuration never authenticate content or grant current
  eligibility, approval, enforced-allow or merge authority. Limits: same-user
  mutable local store/bundle; no encryption, PKI/signature, sandbox, secure
  erase or DLP guarantee; no import authority; import/archive and external
  consumer integration remain queued.

## Deterministic assurance projection and CI publishing exemplar

`SPEC-0224` adds a deterministic read-only assurance projection over the
existing `#118` `pending`/`context` query results and a documented GitHub
Actions publishing exemplar. It is not a new `peritia` CLI verb/option, a
contract version change, storage, schema duplicate, trust uplift, eligibility
or merge authority.

```sh
node scripts/evidence-assurance.mjs --project <dir> --current <file> [--json]
# optional filters: --run <id> --spec <id> --task <id> --obligation <id> --predicate <id>
# projection-owned output bound: --max-bytes <n> (default 8192; JSON or Markdown)
```

- **Composition and purity:** the pure effect-free strict-TS module
  `src/capabilities/evidence/assurance-projection.ts` maps the existing
  `pending`/`context` results without reimplementing validation, eligibility,
  lineage, assessment or receipt rules. The read-only composition
  `scripts/lib/evidence-assurance.mjs` and thin `scripts/evidence-assurance.mjs`
  reuse `queryEvidence` with the same explicit-current file validation,
  project-root resolution, filters and error handling; they never initialize
  or write `.peritia`, execute checks, observe git/collector facts implicitly,
  call a model/network or add a CLI verb. The context query is requested with
  its maximum source cap so the projection owns `--max-bytes` truncation.
- **Contract and states:** JSON schema id
  `peritia/evidence-assurance-projection/1` (contract `1.0.0`) exposes
  `query_only: true`, explicit assessment-only authorization and
  assessment-vs-enforced/merge-authority boundary text, `enforce_eligible:
  false`, current subject/policy/spec/authority/time states, store/filters,
  merged deduplicated/sorted findings and diagnostics, all visible obligations
  (with `pending_obligations` subset), required predicates, verified records,
  exceptions, counts, required unknowns, next steps, notes/rationale/
  exclusions, untrusted-data notice and projection-owned cap/truncation
  metadata. Every existing `#118` state (`pass`, `failed`/red, `missing`,
  `stale`, `unknown`, `ineligible`, `error`, `not_applicable`, `invalid`,
  `conflict`, `unresolved`, `requires_approval`) is exposed explicitly. There
  is no aggregate score, pass rate, overall green/approved flag, approval or
  merge permission; individual records are data only. Markdown is stably
  ordered, quotes/escapes artifact Markdown as untrusted data, redacts secret/
  absolute-path patterns and omits raw logs, transcripts, source contents and
  credentials. Required unknowns are preserved even under truncation; omitted
  refs and cap-exceeded (`required_unknowns` vs envelope-only) states are
  explicit.
- **Exit semantics:** `0` when the merged findings list is empty (explicit
  unknown/stale/pending/omitted states are data), `1` when it is non-empty
  (including `missing_obligations` for a present empty store with no
  obligations/required checks; the projection is still emitted with explicit
  unknowns), and `2` for usage/read/parse errors with no partial projection.
  No exit is approval, eligibility or an enforced gate allow.
- **CI publishing exemplar:** [`examples/evidence-publishing.yml`](examples/evidence-publishing.yml)
  is a documented example, not a live workflow file. It uses a fresh
  independent checkout (`fetch-depth: 0`, `persist-credentials: false`),
  top-level `permissions: contents: read`, full-SHA pinned `actions/checkout`,
  `actions/setup-node` (Node 24) and `actions/upload-artifact`, no
  `pull_request_target`, no `secrets.` references, no write permissions, no
  automatic PR comments, no model invocation, no private pipeline dependency
  and no additional egress beyond pinned actions and authorized project checks.
  Step ids/outcomes are concrete: `required_checks` runs the project's
  authorized checks (replace the documented repository command with the
  project's required-check command) and the existing enforced review gate with
  actual exits (never trusting worker receipts or projected summaries);
  `evidence_publish`, `publish_summary`, `upload_artifacts` and
  `publish_status` are wired with `if: always()` so failure observation cannot
  be skipped.
- **Caller configuration (exemplar inputs):** the consuming project supplies
  caller-owned values in the job environment; the example validates file
  inputs before invoking the enforced gate:
  - required: `BASE_REV`, `HEAD_REV`, `SPEC_PATH`, `CHECKS_FILE` (caller-observed
    check descriptors), `FINDINGS_FILE`, `VERDICT_FILE`, `CURRENT_FILE`
    (explicit current facts) and `RUN_ID` (fresh job-local run id);
  - optional: `PACKET_ID`, `CREATED_AT`, `TRUSTED_PRODUCER` (default
    `review-collector@1.0.0`) and `SEMANTIC_AUTHORITY_FILE` (caller authority
    file; validated when supplied).
  `SPEC_PATH`, `CHECKS_FILE`, `FINDINGS_FILE`, `VERDICT_FILE` and any supplied
  `SEMANTIC_AUTHORITY_FILE` must be readable regular files before the gate is
  invoked; missing/unreadable inputs fail the required-check outcome rather
  than calling the gate with absent arguments. The exemplar performs authorized
  project dependency setup before required checks with the pinned lockfile
  command `npm ci --ignore-scripts --no-audit --no-fund` in the fresh checkout
  (the documented repository `npm run --silent selftest` required check needs
  those installed dev dependencies); replace or adapt setup only per project
  policy and never use an unpinned install command. The required-check step
  then runs the project's authorized required-check command and produces a
  fresh job-observed packet with `peritia review packet` (extracting its
  `packet` object) and passes `--packet` plus `--findings`, `--verdict`,
  `--repo`, `--base`, `--head`, `--spec` and `--checks` to `peritia review
  gate --enforce`. `CURRENT_FILE` is resolved to an absolute path before any `cd`
  (including the separate-workspace `inspect-bundle --current` call).
- **Fresh observation and separation:** the exemplar produces a job-local
  evidence run from fresh observation through `peritia review packet
  --store-publish` using caller-supplied checks descriptors observed in that
  job (never repository-committed or worker receipts), exports the
  allowlisted bundle with `peritia evidence export`, inspects it with
  `peritia evidence inspect-bundle --current` from a separate workspace
  directory, renders sanitized projection summary/JSON with
  `scripts/evidence-assurance.mjs` and explicitly reports `bundle:
  not-produced` rather than fabricating a bundle when fresh observation/export
  cannot produce one. Projection exit `1` with emitted output is explicit
  findings/unknown data (retained in the uploaded projection/summary); only exit
  `2` is treated as a projection failure, matching `publish_summary`.
  Nonzero projection exits are captured with guarded `if node ...; then
  rc=0; else rc=$?; fi` invocations so the Actions bash `-e` mode cannot abort
  before preserving files, bundle state and outcome diagnostics. The
  summary step writes only sanitized Markdown projection output, the preserved
  explicit bundle state and outcome diagnostics to `$GITHUB_STEP_SUMMARY`; the
  upload step uses explicit `retention-days` and only sanitized
  summary/projection plus the leak-guarded exact-byte bundle paths (never
  whole-workspace, environment dumps or raw logs); the final `publish_status`
  step inspects persisted job-local outcome files and reports distinct
  nonzero diagnostics for required-check/gate failure versus projection/
  export/inspection/upload failure.
- **Bundle versus summary and limits:** exported bundle files are
  leak-guarded exact-byte copies per `SPEC-0223`/`ADR-0010` and are not
  re-sanitized or silently rewritten by this slice; untrusted content inside
  a copied bundle remains untrusted. Only projection/summary JSON/Markdown is
  sanitized/escaped/redacted, and that redaction is best-effort, not a DLP
  guarantee. A successful upload never converts a failed required check, gate
  or evidence finding into success, and an upload failure never masks or
  replaces a required-check/gate failure. GitHub artifact retention is finite;
  the job summary is not a durable audit store; upload is best-effort; a fresh
  job-local store is ephemeral unless uploaded; same-user/trust and redaction
  limits apply; no merge authority is granted. Limitations: no live GitHub
  Actions run, retention enforcement, provider authentication, external
  consumer outcome or paid/model claim is verified here.

## Review-ready projection and external-side consumer template

`SPEC-0225` (`#119` EV3 final follow-up slice) adds a deterministic read-only
review-ready projection over an existing exported bundle plus explicit current
facts, and a reproducible external-side consumer template. It adds no
`peritia` CLI verb/option/alias, contract version, storage, schema duplicate,
trust uplift, approval/merge authority or model/network call.

```sh
# read-only deterministic review-ready projection (JSON or Markdown)
node scripts/evidence-review-ready.mjs --bundle <bundle-dir> [--current <file>] [--json] [--help]

# external-side template (only the public bundle/manifest + CLI JSON contracts)
python3 docs/guides/examples/evidence-external-consumer.py \
  <bundle-dir> <current-json> <peritia-repo>
```

- **Pure module and detailed facts:** `src/capabilities/evidence/review-ready.ts`
  is strict TypeScript and effect-free (schema
  `peritia/evidence-review-ready/1`, contract `1.0.0`). It consumes only the
  additive detailed-facts helper `inspectBundleFactsDetailed` in
  `src/capabilities/evidence/bundle.ts` (validated manifest, packet facts,
  revalidated manifest-referenced receipt artifacts, normalized current facts
  preserving obligations/bindings/required checks/exceptions, per-input
  comparison states, sorted findings and deterministic packet-embedded-claim
  comparisons). Existing `inspectBundleFacts`/`peritia/evidence-bundle-result/1`
  output and behavior stay unchanged. Packet-embedded receipts are untrusted
  claims; results/dependencies come only from revalidated receipt artifacts
  referenced by the source store manifest.
- **Bundle-wide claim mismatch:** any packet-embedded receipt ID/result/
  producer/input disagreement (or missing referenced artifact) emits the sorted
  bundle-wide `embedded_receipt_claim_mismatch` finding; integrity priority
  makes every obligation in the bundle `ineligible`, not just the affected one.
- **Projection facts:** `schema`, `contract_version`, `query_only: true`,
  assessment-only `authorization: none`, `enforce_eligible: false`, explicit
  assessment-vs-enforced/merge-authority boundary, bundle identity/provenance/
  digest domains/scope, integrity state and sorted findings, recorded
  provenance (`level: "declared"`, `authentication: "none"`), current
  applicability/states, sorted deduplicated `invalidation_reasons` (exact
  vocabulary including `current_facts_absent`, required/missing/mismatch tokens,
  `producer_not_trusted`, `bundle_findings`,
  `embedded_receipt_claim_mismatch`, dependency coverage, `lineage_unknown`,
  `required_unknown`), policy/tool/config identity, criteria/obligations with
  chosen confirmed binding/predicate/matching receipt results, exact result/
  disposition mapping and reasons, subject/input dependency digests/coverage,
  `conservative_rerun_required`, declared `trust_basis`, sorted artifact
  references, unknown coverage/omissions/lineage and sanitized untrusted text.
  A manifest unknown is `required` only when its ref exactly matches a projected
  obligation stable ref, obligation predicate, required packet check ID or
  emitted required-check ref; receipt `execution-identity-unknown` remains
  informational data and does not by itself set conservative rerun or exit 1.
  No aggregate score/pass-rate/green/approved/allow/decision/merge-permission
  field exists; no recorded pass or trusted-producer config becomes current
  eligibility or approval.
- **Read-only adapter and exits:** the read-only adapter entry point
  `reviewReadyEvidenceBundle` in `src/adapters/evidence/bundle-io.ts` reuses the
  existing bounded bundle inspection/containment/current parsing path; the thin
  `scripts/evidence-review-ready.mjs` forwards to
  `scripts/lib/evidence-review-ready.mjs` without writing, initializing or
  reading a store, extracting/executing, observing git/checks implicitly,
  calling a model/network or adding a `peritia` CLI verb. Exit `0` only for a
  zero-finding, zero-invalidation-reason, non-conservative projection whose
  obligations are all `recorded-pass` (or none; informational manifest unknown/
  omission metadata stays data); exit `1` whenever a projection is emitted with
  any finding (including `embedded_receipt_claim_mismatch`), invalidation reason,
  conservative rerun or non-pass disposition (missing/malformed manifest and
  invalid artifacts inside an existing bundle directory are structured exit-1
  projections); exit `2` only for usage errors, unreadable/missing bundle path,
  unreadable/malformed/invalid `--current` or an internal read failure, with
  stderr and no projection.
- **External-side consumer template and honest limit:** the Python 3 stdlib
  template `docs/guides/examples/evidence-external-consumer.py` reads only the
  published `bundle-manifest.json` and the public `evidence inspect-bundle` and
  `scripts/evidence-review-ready.mjs` JSON contracts, imports no internal code
  and does not read project-local evidence stores; it is read-only and
  model/network-free and emits only `deny` (integrity/finding/tamper/
  unsupported/claim conflict/trust failure), `incomplete` (missing/unknown/
  partial/stale/absent current facts) or `not-approved` (including a clean
  recorded-pass projection) — never approval, transition or merge authority.
  The model-free round-trip was run only as a temp-copy addition in a throwaway
  `git archive` copy of the pinned `twlabs/sas-to-dbx-accelerator` snapshot
  `3c3e68d` (not a committed external-repo change, not live Ordito/`#105`
  native integration and not a paid/model run); commands, provenance, measured
  sizes/costs/latency and residual limits are recorded in
  [`docs/evals/evidence-review-ready.md`](../evals/evidence-review-ready.md).

## Safe migration and retention

- Store records are immutable; same run id/different content is refused as a
  conflict instead of overwritten. Identical re-publication is idempotent.
- The adapter exposes dry-run cleanup/migration/gitignore planners and
  explicit-approval-only mutation APIs (`scripts/lib/evidence-store-io.mjs`):
  plans protect referenced/pinned/active/legacy/unmanaged records, delete only
  owned temporary/cache regular files under explicit approval and revalidate
  the current plan/content immediately before mutation. No CLI verb and no
  automatic GC, deletion or rewrite is exposed/run by the evidence queries.
- Legacy sources are preserved (copy/skip/conflict/refuse); activation state,
  tracked profile configuration and authored docs/specs/ADRs/REASONS are not
  migrated into the store. Historical runs, fixtures and published evidence
  remain in place.
- Keep secrets, credentials, raw logs, transcripts and sensitive source out of
  store artifacts and `--current` inputs; excluded/redacted defaults are not a
  guarantee that caller-authored JSON is safe.
- **Planned / not available:** `#119` import/import authority, archive/zip/tar
  formats and live external consumer/Ordito integration remain queued. The
  deterministic review-ready projection, additive detailed-facts helper and
  temp-only external consumer template are implemented above (`SPEC-0225`);
  deterministic assurance projection and the bounded CI publishing exemplar
  are implemented above (`SPEC-0224`); portable `evidence export`/`evidence
  inspect-bundle` and the explicit opt-in publication/consumption and
  explicit-approval adapter lifecycle APIs are the shipped store effects.

## Manual/standalone fallback and limits

- Implementation and review skills work without the CLI/store: the receipt
  reference, review-code skill and evidence-packet reference keep manual
  procedures. The shared queries are optional when the project ships them; do
  not add per-skill directory walking, a duplicate query model, implicit check
  execution or writes.
- A reviewer must independently re-observe the subject and verify/re-run
  required checks; never trust a worker assertion, missing context or
  truncated/missing output as approval. A query exit 0 is not a gate decision.
- Same-user mutability, unencrypted local files, no PKI/signature/attestation,
  no sandbox, no cross-user/NFS/distributed lock and no power-loss durability
  beyond implemented fsync/rename/atomic-ordering semantics are documented
  limits; copied bundles share these limits and redaction/leak checks are
  best-effort, not a DLP guarantee. Linux/Windows behavior and real external
  consumer outcomes are unverified; Linux/Windows and behavioral/outcome claims
  are not made.
