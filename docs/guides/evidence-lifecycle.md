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
- **Planned / not available:** `#119` portable evidence bundles/export,
  inspection/import round-trip, deterministic CI summary and external consumer
  publishing are not implemented in this slice. Do not expect an export or CI
  publishing command; the only shipped store effects are the explicit opt-in
  publication/consumption and explicit-approval adapter lifecycle APIs above.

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
  beyond implemented fsync/rename semantics are documented limits. Linux/
  Windows behavior and real external consumer outcomes are unverified; Linux/
  Windows and behavioral/outcome claims are not made.
