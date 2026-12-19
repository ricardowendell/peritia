# ADR-0010: Project-local evidence store layout, lifecycle and deterministic root contract

- **Status:** Accepted
- **Date:** 2026-12-19
- **Authority:** human — V2.27.0 horizon activation after the 2026-12-18 issue refinements; recorded from the `SPEC-0189` prompt and accepted evidence-lifecycle design (`#117–#119`, `#116`, `#112`, TASK-215)
- **Source:** [SPEC-0189](../../specs/active/SPEC-0189-evidence-lifecycle-inventory-store-adr-and-root-contract.md), [lifecycle inventory](../analysis/evidence/lifecycle-inventory.md), [ADR-0002](ADR-0002-shared-evidence-kernel.md), [ADR-0003](ADR-0003-portable-review-gate.md), [ADR-0006](ADR-0006-decision-frontier-persistence.md), [ADR-0007](ADR-0007-modular-node-typescript-core.md), [ADR-0008](ADR-0008-narrow-pure-kernel.md), [ADR-0009](ADR-0009-explicit-review-enforcement-and-provenance.md), [threat model](../security/threat-model.md), [contracts/evidence/README.md](../../contracts/evidence/README.md)

## Context

Issue `#117` reports a real consumer problem: evidence-like JSON and Markdown
artifacts are scattered across repository paths, local eval stores and ad-hoc
files. The [lifecycle inventory](../analysis/evidence/lifecycle-inventory.md)
records the current producers/consumers (eval runner and local store, run-check
adapter, evidence contract/fixtures, implementation receipt validator, review
collector/packet, review gate and enforced boundary, experiment contract,
bootstrap state/apply, tracked profile config, activation state, citation/docs
checks and threat-model constraints) with paths, flags, schemas, authority,
sensitivity, lifecycle, mutations, compatibility and proposed disposition.

At the same time, the repository already has accepted boundaries that must not
regress:

- project-authored knowledge (specs, ADRs, `REASONS`, domain models, curated
  conclusions, docs and eval topics) is the authoritative record, not generated
  state;
- `.peritia/profile.json` is tracked project configuration and
  `.peritia/activation/*` is an existing separate project-local activation
  context with explicit approval, backup/receipt/journal and lock semantics;
- [ADR-0009](ADR-0009-explicit-review-enforcement-and-provenance.md) separates
  pure assessment from an explicit enforced boundary backed by fresh
  observation and caller-supplied authority, and the threat model R-09/#117–#119
  constraints forbid trust uplift from persistence, silent history rewrites or
  sensitive-data leakage;
- the pure contract must stay effect-free and strict TypeScript per
  [ADR-0007](ADR-0007-modular-node-typescript-core.md) and
  [ADR-0008](ADR-0008-narrow-pure-kernel.md), with no duplicate evidence schema
  and no new dependency.

## Decision

### 1. Project-local namespace and ownership separation

- **Tracked configuration stays tracked:** `.peritia/profile.json` (v1) is
  tracked project configuration. It is not moved, rewritten or treated as
  operational evidence.
- **Operational state is separated and ignored by policy:**
  `.peritia/evidence/`, `.peritia/reports/`, `.peritia/state/` and
  `.peritia/cache/` are the project-local operational namespaces. ADR policy
  classifies them as ignored operational paths (`tracked: false`,
  `storeManaged: true`); applying `.gitignore` rules is a separate,
  explicit-approval mutation (section 4).
- **Activation remains its own context:** `.peritia/activation/*` keeps its
  existing apply/rollback/journal/lock meaning and is not folded into
  `.peritia/evidence`; the store contract classifies it separately.
- **Project knowledge is not store data:** authored specs, ADRs, `REASONS`,
  domain models, curated conclusions, docs and eval topics remain in project
  docs and are never migrated into or replaced by `.peritia`.
- **No mandatory initialization:** standalone Markdown skills and read-only
  queries continue to work without any `.peritia` store or init step. No empty
  speculative `.peritia/{evidence,reports,state,cache}` directories are
  created; state appears only for an explicit use.
- **Unknown/unmanaged paths:** `.peritia` itself is the namespace root
  (`unknown`), any undeclared `.peritia/*` path is `unmanaged` (tracked/ignored
  status unknown to a pure classifier), and paths outside `.peritia` remain
  project-owned (`unmanaged`).

### 2. Candidate layout and storage model

- **Evidence runs:** `.peritia/evidence/runs/<run-id>/manifest.json`,
  `.peritia/evidence/runs/<run-id>/receipts/`,
  `.peritia/evidence/runs/<run-id>/artifacts/`.
- **Deduplication objects:** `.peritia/evidence/.../objects/` is optional and
  permitted only when a later measured deduplication need justifies it; no
  mandatory CAS or object index is introduced.
- **Other operational areas:** `.peritia/reports/`, `.peritia/state/`,
  `.peritia/cache/`. Exact paths are validated by bounded, store-relative
  helpers; run IDs are bounded safe segments and every path refuses absolute
  paths, NUL, backslashes as separators, empty/dot/`..` segments, `.git`
  metadata segments, symlink markers and oversized paths/segments.
- **Filesystem is authoritative.** There is no database, vector/graph store,
  daemon, distributed sync, network service or mandatory index/CAS. A cached
  index may only ever be a non-authoritative accelerator if a future measured
  need and accepted decision allow it; it can never replace filesystem facts.
- **Minimal sensitive data and same-user limits:** store credentials, tokens,
  PII and raw transcripts are excluded by default; receipts keep digests/minimal
  metadata and artifacts are allowlisted. The local store is unencrypted and
  same-user mutable; it provides no sandbox, PKI/signature, secure-erase or
  protection against a hostile process sharing filesystem/process permissions.

### 3. Deterministic root and scope resolution

`src/capabilities/evidence/store.ts` projects a pure, effect-free root policy
from caller-supplied normalized observations (explicit project, cwd, Git
facts, linked-worktree/nested-repository/submodule facts, realpaths and
symlink-ancestry safety):

- **Explicit project wins deterministically** (including non-Git projects and
  regardless of cwd), subject to normalized absolute-path, traversal, NUL,
  symlink-ancestry and realpath safety checks.
- **Nested cwd resolves within its containing project** (the observed Git
  top-level), never to an ancestor by prefix accident.
- **Non-Git projects** resolve deterministically from an explicit project or a
  caller-observed non-Git cwd; no implicit filesystem search is performed.
- **Linked worktrees, nested repositories and submodules isolate by default**
  to their own observed top-level; cwd outside that root is refused, with no
  accidental parent checkout escape.
- **Whitespace paths are preserved** as one exact path (spaces, repeated
  spaces and trailing whitespace are never trimmed or split).
- **Symlink/traversal and unsafe observations are refused fail-closed** with
  named reasons (`symlink-ancestor-escape`, `symlink-ancestry-unverified`,
  `root-traversal`, `root-not-normalized`, `root-not-absolute`,
  `cwd-outside-project-root`, `realpath-outside-project-root`,
  `realpath-observation-incomplete`, etc.), including partial realpath
  observations supplied without its paired root.
- **No global fallback:** missing explicit project/cwd/git observations refuse
  (`project-root-unavailable`, `git-observation-missing`); `$HOME`, process cwd
  and global host roots are never substituted.

### 4. Git tracking and ignore policy

- `.peritia/profile.json` remains tracked. Operational
  `.peritia/{evidence,reports,state,cache}` paths should be ignored by project
  Git policy; `.peritia/activation/*` retains its existing separate handling.
- **No ignore mutation happens in this slice.** Applying a gitignore change
  requires explicit caller approval, a reviewed plan and revalidation; a later
  adapter must be idempotent, preserve existing rules/comments/order, add only
  the approved managed operational rules and fail closed on unreadable or
  conflicting/anchored-rule hazards. It must never rewrite unrelated rules or
  silently delete tracked files.
- Historical tracked files and existing rules are preserved; migration never
  force-adds or force-removes paths.

### 5. Immutable publication, digests, conflicts and recovery

- **Immutable publication:** once published, a run/receipt/artifact reference
  is immutable. Re-publication of identical content for the same ID is
  idempotent where appropriate; **same ID with different content is a
  conflict** and must be refused without clobbering an existing or unmanaged
  path.
- **Digest domains are distinct:** exact-byte SHA-256 (over the published bytes)
  and canonical JSON SHA-256 (over a canonicalized JSON value) are different
  digests and must be labelled/used according to their domain. Existing
  evidence-contract canonical JSON and receipt schema remain the single
  authority; the store contract does not duplicate them.
- **Incomplete runs:** a manifest whose status is not `completed` (or missing)
  is explicitly `incomplete`; consumers must not present it as complete
  evidence. Missing or corrupt references/manifests fail closed with explicit
  outcomes, never a silent pass.
- **Concurrency and recovery expectations:** adapters must use same-directory
  exclusive temporary files, file fsync, atomic no-clobber publication and
  parent-directory fsync where supported; if durability cannot be established
  they fail closed before claiming publication. Interrupted/orphan temp files
  or partial runs are detected/reported explicitly; no partial trusted state is
  promoted and no automatic destructive cleanup runs.
- **Persistence is never trust uplift:** storing, discovering, loading or
  bundling an artifact never changes its producer provenance, `unknown`
  status, freshness or authority. It does not replace fresh observation,
  independent reviewer re-observation, caller-supplied authority/exceptions/
  required checks/valid `now`, or the ADR-0009 enforced exits
  (`0` allow, `1` deny/incomplete/requires_approval, `2` invalid). A stored
  decision remains tied to the policy/spec/subject/time it observed.

### 6. Lifecycle, retention and migration

- **Lifecycle classes:** `temporary` (scratch/in-flight), `cache` (derived,
  rebuildable), `operational` (active store state/receipts/runs),
  `referenced` (cited by outputs/docs or still needed by lineage),
  `pinned` (frozen historical fixtures/evidence) and `published` (deliberately
  retained/exported).
- **Retention dependencies:** cleanup must account for referenced, pinned,
  active/current, legacy and unmanaged records, plus derived/export
  dependencies. Cleanup/migration plans are dry-run/read-only unless an
  explicit caller approval matches the reviewed plan; revalidate current
  references/paths immediately before any mutation.
- **No automatic GC/deletion:** no auto-GC, no silent delete/truncate/rewrite
  of historical sources, eval-lab runs, frozen fixtures, specs, ADRs,
  activation state or project knowledge. A removed artifact must be marked
  removed/missing so consumers never treat absence as pass.
- **Legacy migration is explicit, non-destructive and idempotent:** source
  paths in the inventory migration matrix are copied/adapted only under an
  approved plan; historical sources stay readable/history preserved, and
  migration never rehashes or silently normalizes historical records.

### 7. Implementation status and ownership

- **This slice is contract-only:** it delivers the truthful inventory, this
  accepted ADR, the pure effect-free strict TypeScript contract
  `src/capabilities/evidence/store.ts`, its tests
  `scripts/lib/evidence-store.test.mjs`, the evaluation record
  `docs/evals/evidence-lifecycle.md`, index/architecture links and the spec
  Results update.
- **Not implemented here:** store writes/publication adapter, `put/get/list/
  resolve`, bounded reads/list, gitignore apply, cleanup/migration mutation,
  any CLI command/flag/output/exit change, store-backed review packet/gate
  opt-in migration, schema change, dependency change, DB/daemon/CAS/index/
  network, real-repo/global mutation, trust uplift, PKI/sandbox/encryption claim
  or paid draw. `SPEC-0190` owns the adapter, immutable publication, explicit
  approval planners and first review producer/consumer migration;
  `SPEC-0191` owns read-only discovery/query/context; `#119` portable
  bundles/export remain queued.
- **Owners:** maintainer/evidence for lifecycle/store policy and migration
  review; architecture/security maintainer for boundary, symlink/path and
  threat-model compliance; reviewer/human gate for approval and merges. Sole
  maintainer project: owners name roles, not teams or SLAs.

## Alternatives considered

- **Database or hosted/vector/graph service:** stronger query/index features
  but adds a runtime dependency, schema migration, process/service boundary,
  backup/power-loss semantics and potential trust/lock-in cost without a
  measured consumer need; rejected for this local-first slice. Files remain
  authoritative and inspectable; revisit only with measured need and a new ADR.
- **Content-addressed object store / mandatory CAS or global index:** could
  deduplicate or speed lookups, but introduces canonicalization/object GC
  hazards, extra corruption modes and an index that can drift from the
  filesystem. Optional objects are deferred unless dedup is measured;
  rejected as mandatory.
- **Daemon/server or network sync:** adds an always-on process, concurrency/
  auth/security surface and global state dependency with no concrete consumer
  or offline guarantee; rejected (no hosted dashboard, distributed sync or
  network call).
- **Storing evidence under project docs or a new git-tracked directory:**
  pollutes authored knowledge/history with mutable operational artifacts and
  invites trust-by-location; rejected in favor of tracked config plus ignored
  operational paths.
- **Folding activation state into `.peritia/evidence`:** would change existing
  activation recovery/lock/backup behavior and conflate two authority models;
  rejected. Activation stays separate.
- **Auto-GC/auto-migration or silent scattered fallback writes:** simplifies
  disk usage but risks deleting referenced/pinned/historical evidence or
  writing without approval; rejected. Cleanup/migration remain explicit
  approval-only and non-destructive.
- **Using persistence or producer names as trust/authority:** convenient but
  would violate ADR-0009 and threat model R-09; rejected. Structural validity
  and storage location never uplift provenance or replace fresh observation.

These alternatives are rejected or deferred in this slice; no DB, daemon, CAS,
index, network, dependency or schema change is authorized by this ADR.

## Consequences

- Producers and consumers keep their working defaults until a later explicit
  opt-in migration; `review-packet.mjs` and `check-review-gate.mjs` are the
  first candidate pair in `SPEC-0190`, with default stdout/exits/behavior and
  ADR-0009 authority semantics unchanged.
- `.peritia/profile.json` remains tracked and `.peritia/activation/*` remains
  separate; new operational directories are absent until used.
- `src/capabilities/evidence/store.ts` gives deterministic, testable layout/
  classification/root/path decisions while remaining small, strict and
  effect-free; the future adapter must call it rather than re-implement rules.
- The inventory baseline (`1069` declared evidence-like tracked files over base
  `746a8b9`) and fixture reproduction are reproducible evidence of current
  scatter, not a measure of external consumer outcomes, which remain
  unavailable.
- Residual risks remain explicit: same-user filesystem/process access can
  tamper with local state; no encryption, secure-erase, PKI, sandbox or
  power-loss durability is claimed; external consumer/Linux/Windows behavior is
  unverified.

## Related records

- [`docs/analysis/evidence/lifecycle-inventory.md`](../analysis/evidence/lifecycle-inventory.md)
  — producer/consumer inventory, baseline counts, fixture reproduction and
  migration matrix.
- [`docs/evals/evidence-lifecycle.md`](../evals/evidence-lifecycle.md) —
  model-free commands, results, purity evidence and honest limits.
- [`SPEC-0189`](../specs/active/SPEC-0189-evidence-lifecycle-inventory-store-adr-and-root-contract.md)
  — contract-only slice; `SPEC-0190` adapter/first migration and `SPEC-0191`
  discovery/context are sequential dependents.
- [`docs/architecture.md`](../architecture.md) — code organization, purity and
  dependency boundaries (no normative drift; ADR-0010 is a storage contract,
  not a new architecture layer).
- [`ADR-0009`](ADR-0009-explicit-review-enforcement-and-provenance.md) —
  explicit enforcement/provenance boundary preserved.
- [`docs/security/threat-model.md`](../security/threat-model.md) — R-09 and
  `#117–#119` retention/publication constraints.
- Issues `#117` (evidence lifecycle/store), `#118` (discovery/context),
  `#119` (portable bundles/export), `#116` (measurement protocol), `#112`
  (architecture/readiness), and `#106` (broader schema/typing inventory).
