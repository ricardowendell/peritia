---
id: SPEC-0190
title: Project-local evidence store adapter, immutable publication and first producer/consumer migration
status: implemented
priority: high
milestone: V2.27.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-216
profile: feature
created_at: 2026-12-19
updated_at: 2026-12-19
source_docs:
  - backlog/tasks/task-216 - evidence-shared-project-local-store-adapter-immutable-publication-and-first-producer-consumer-migration.md
  - https://github.com/ricardowendell/peritia/issues/117
  - https://github.com/ricardowendell/peritia/issues/112
  - https://github.com/ricardowendell/peritia/issues/116
  - https://github.com/ricardowendell/peritia/issues/114
  - docs/specs/active/SPEC-0189-evidence-lifecycle-inventory-store-adr-and-root-contract.md
  - docs/analysis/evidence/lifecycle-inventory.md
  - docs/decisions/ADR-0010-project-local-evidence-store.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - docs/security/threat-model.md
  - contracts/evidence/README.md
  - docs/analysis/quality/quality-attribute-baselines.md
  - scripts/lib/evidence-store.test.mjs
  - scripts/lib/evidence-contract.mjs
  - scripts/lib/review-collector.mjs
  - scripts/lib/review-gate.mjs
  - scripts/review-packet.mjs
  - scripts/check-review-gate.mjs
  - scripts/implementation-receipt.mjs
  - scripts/lib/implementation-receipt.mjs
  - bin/peritia.mjs
  - scripts/lib/cli.test.mjs
  - docs/cli.md
  - package.json
depends_on:
  - SPEC-0189-evidence-lifecycle-inventory-store-adr-and-root-contract
blocks:
  - SPEC-0191-evidence-discovery-queries-and-bounded-handover-context
files:
  - src/capabilities/evidence/store.ts
  - scripts/lib/evidence-store-io.mjs
  - scripts/lib/evidence-store-io.test.mjs
  - scripts/lib/evidence-store.test.mjs
  - scripts/lib/review-collector.mjs
  - scripts/lib/review-collector.test.mjs
  - scripts/review-packet.mjs
  - scripts/check-review-gate.mjs
  - scripts/lib/cli.test.mjs
  - bin/peritia.mjs
  - docs/cli.md
  - docs/analysis/evidence/lifecycle-inventory.md
  - contracts/evidence/README.md
  - docs/security/threat-model.md
  - docs/evals/evidence-store.md
  - docs/specs/active/SPEC-0190-project-local-evidence-store-adapter-and-first-migration.md
tests:
  - node --test scripts/lib/evidence-store-io.test.mjs
  - node --test scripts/lib/evidence-store.test.mjs
  - node --test scripts/lib/review-collector.test.mjs
  - node --test scripts/lib/cli.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0190-project-local-evidence-store-adapter-and-first-migration.md --base HEAD~1
---

# SPEC-0190: Project-local evidence store adapter, immutable publication and first producer/consumer migration

> **V2.27.0 #117 EV1-B P0; depends SPEC-0189.** Implements the thin shared
> pure/effect project-local evidence store adapter from ADR-0010: deterministic
> root observation, immutable no-clobber publication, bounded reads,
> corruption/conflict/concurrency/recovery behavior, explicit gitignore/
> cleanup/migration plans with approval-gated application (no auto-GC),
> managed-state exclusion from subject observation without losing relevant
> inputs, and one real opt-in producer/consumer migration (ReviewPacket
> producer -> ReviewGate consumer) preserving default outputs, exits,
> standalone paths and authority semantics. No new runtime dependency,
> package script, CLI verb, DB/daemon/network/index/CAS, trust uplift or paid
> draw.

## Purpose

SPEC-0189 established the inventory, ADR and pure root/path contract. This slice
makes the project-local store usable by a real existing review workflow without
silently changing default behavior or scattered fallback. The adapter must be
safe under conflicts, corrupt/missing data, concurrent writers, interruption,
unsafe paths and bounded-resource failures, and persistence must never make
evidence more trusted or substitute for independent re-observation/enforced
gates. Only one real deterministic producer and one existing consumer are
migrated first; other producers/lifecycle actions stay documented or dry-run.

## User Outcome

With explicit opt-in flags, a reviewer can publish a collected `ReviewPacket`
and its embedded receipt artifacts into the project-local `.peritia/evidence`
store and have `review gate` load that exact stored packet by reference with the
same decision/output/exit semantics as reading a file; default stdout-only
behavior and legacy wrappers remain byte/exit compatible. The store adapter
provides deterministic root observation, immutable no-clobber writes, bounded
reads/list/resolve, exact-byte vs canonical digest checks, explicit conflict/
corrupt/missing/incomplete/unsupported-version diagnostics, concurrent-writer
and interruption-crash handling, permissions/ENOSPC/size refusals, path/symlink/
traversal/unmanaged safety, dry-run cleanup/migration plus explicit-approval
mutation, idempotent gitignore planning/apply that preserves existing rules, and
subject observation that excludes managed operational state without ignoring
relevant inputs. Evidence documents the complete temp-fixture matrix, one
implementation-to-review journey, measured overhead and residual limits.

## Scope

- **F0 — adapter and immutable publication
  (`src/capabilities/evidence/store.ts`, `scripts/lib/evidence-store-io.mjs`,
  `scripts/lib/evidence-store-io.test.mjs`,
  `scripts/lib/evidence-store.test.mjs`).**
  - Keep pure decision logic in strict TS `src/capabilities/evidence/store.ts`
    (extending the SPEC-0189 contract, effect-free): layout/relative path
    validation, operational/tracked/unmanaged classification, immutable
    reference and exact-byte vs canonical digest records/rules, conflict/
    same-ID-different-content rules, bounded read/list limits/truncation
    classification, incomplete/unsupported-version/error reason vocabulary,
    dry-run cleanup/migration/gitignore plan decision structures and
    deterministic sort/plan order; no filesystem/process/git/network/clock/
    randomness/model effects.
  - Implement the thin filesystem/git effect adapter
    `scripts/lib/evidence-store-io.mjs`: deterministic project-root/store
    observation using the pure scope policy (nested cwd/explicit project/owner
    project root; non-Git explicit; linked worktree/nested repo/submodule
    isolation; whitespace; realpath/lstat ancestor containment/no symlink escape;
    no global fallback); `put/get/list/resolve` as proven by the migrated
    producer/consumer; immutable publication via same-directory exclusive temp +
    file fsync + atomic no-clobber rename/creation + parent-directory fsync where
    supported with fail-closed behavior when durability cannot be established;
    exact-byte digest and canonical JSON digest distinct; same ID/different
    content conflict refused, identical re-publication idempotent where
    appropriate, never overwrite/unmanaged clobber; bounded read/list sizes and
    explicit truncation/size-limit errors; missing/corrupt/incomplete-run/
    unsupported-version/invalid-lineage explicit outcomes (never trust uplift
    from structure/persistence/producer name); filesystem authoritative, no
    DB/CAS/index/daemon/network; logs/artifacts allowlist/minimal sensitive data;
    no arbitrary shell/model/network.
  - Provide deterministic cleanup/migration and gitignore planners with
    explicit-approval application APIs (only callable through explicit approval
    token/flag; no automatic GC/delete/rewrite): inventory/dry-run reports
    classify temporary/cache/operational/referenced/pinned/published/unmanaged,
    protect referenced/pinned/active/legacy/unmanaged records, scope deletion
    only to owned paths and revalidate the plan/current references immediately
    before mutation; legacy migration explicit/non-destructive/idempotent and
    never deletes historical sources; gitignore plan preserves existing rules/
    comments, adds only approved managed operational rules, is idempotent and
    fails closed on unreadable/conflicting/anchored-rule hazards.
  - Temp-fixture tests in `evidence-store-io.test.mjs` + extended pure tests
    in `evidence-store.test.mjs` (model-free, isolated temp project/HOME, no
    real-repo/global mutation, cleanup) cover: nested cwd, explicit project,
    non-Git, linked worktree, nested repo/submodule, whitespace paths, symlink/
    traversal/unmanaged/absolute escape, missing store read-only/no implicit
    init, permissions/EACCES/ENOSPC/read-only fs, bounded size/oversized reads,
    duplicate/identical/conflicting IDs, exact vs canonical bytes/digests,
    corrupt/missing/truncated/incomplete/unsupported-version records, concurrent
    writer processes/no-clobber, interruption/crash recovery (orphan temp/
    partial publication), explicit approval refusal/zero-write dry runs,
    idempotent gitignore apply preserving existing rules, cleanup/migration
    pinned/referenced/active/unmanaged protection, and purity/determinism.

- **F1 — subject observation excludes managed operational state without
  excluding relevant inputs (`scripts/lib/review-collector.mjs`,
  `scripts/lib/review-collector.test.mjs`).**
  - Update subject observation/working-tree digest so managed operational
    project-local state paths from the contract (e.g. `.peritia/evidence`,
    `.peritia/reports`, `.peritia/state`, `.peritia/cache`; existing
    `.peritia/activation` behavior preserved unless documented) are excluded
    from subject observation and do not cause self-invalidation when the store
    writes approved artifacts. The exclusion must be exact-prefix/containment
    safe (no symlink/traversal/false-prefix exclusion, no arbitrary parent
    ignore) and must not exclude relevant policy/config/dependency/fixture
    inputs or change existing subject semantics for other files.
  - Tests: publishing/updating store artifacts does not change subject digest
    or falsely invalidate unchanged evidence; relevant tracked and relevant
    ignored config/policy/dependency/fixture changes still invalidate according
    to existing rules; existing #107 negative fixtures and enforced review
    boundary tests remain green; no regression in collection findings/reasons/
    outputs.

- **F2 — first real producer and consumer opt-in migration
  (`scripts/review-packet.mjs`, `scripts/check-review-gate.mjs`,
  `scripts/lib/cli.test.mjs`, `bin/peritia.mjs`, `docs/cli.md`,
  `docs/analysis/evidence/lifecycle-inventory.md`).**
  - Producer: `scripts/review-packet.mjs` (a real deterministic ReviewPacket
    producer whose packet embeds evidence receipts) gains explicit opt-in store
    publication (documented flag(s), e.g. explicit project/store option commit
    plus write authorization; never selected implicitly) that publishes the
    collected packet and its embedded receipt artifacts/refs deterministically
    through the shared adapter into the project-local store derived from the
    existing `--repo`/project scope, preserving the exact packet JSON,
    stdout/stderr text and 0/1/2 exits when the opt-in flag is absent. It must
    not silently fall back to scattered writes; conflicts/unsafe paths/
    read-only/unsupported input fail with deterministic diagnostics and no
    partial trusted publication; no watch/execute/network/model behavior.
  - Consumer: `scripts/check-review-gate.mjs` gains explicit opt-in stored-
    packet reference resolution through the shared adapter for assessment and/
    or enforced modes (documented flag(s), store/project scope derived
    deterministically, never implicit lookup or glob/guess); loading a stored
    packet validates schema/version/digest/integrity/path containment and
    returns deterministic errors for missing/corrupt/conflicting/unsupported
    data. Decision semantics, caller-supplied authority/trusted-producer/
    exception/required-check/now handling, findings/verdict inputs, outputs and
    exits must remain exactly the same as reading the equivalent packet file;
    persistence never uplifts trust, supplies authority, or replaces fresh
    observation/independent re-observation; no model/network/writes in the
    gate; default `--packet <file>` path unchanged.
  - Update `bin/peritia.mjs` help/dispatch text and `docs/cli.md` for the
    additive explicit flags and discoverable usage (no new evidence verbs, no
    flag rewriting, no legacy behavior change); `scripts/lib/cli.test.mjs`
    verifies help, wrapper/child parity, unchanged default outputs/exits,
    invalid/ambiguous flag usage exit 2 without a child, and new opt-in flag
    forwarding.
  - Record the actual selected producer/consumer migration and status in
    `docs/analysis/evidence/lifecycle-inventory.md`; update `contracts/
    evidence/README.md` D5/lifecycle text (actual store ownership/immutable
    refs/freshness at read time/retention/export planned vs actual) and
    `docs/security/threat-model.md` R-09/store constraints with implemented
    controls, tests and residual same-user/no-encryption/no-secure-erase/no-
    sandbox limits; keep Mermaid/docs-assurance valid.
  - One implementation-to-review journey test (temp git project fixture,
    isolated HOME, local model-free checks): collect packet with explicit
    store publication, confirm only approved `.peritia/evidence` paths + normal
    caller outputs changed and no unexpected files outside approved paths;
    load stored packet through gate with equivalent decisions/output/exits to
    direct file input; assert worker/reviewer authority semantics unchanged and
    no default-invocation writes. Document exact flags/commands.

- **F3 — model-free evidence and baseline
  (`docs/evals/evidence-store.md`).**
  - Record exact commands/results/limits: adapter/publication/journey test
    matrix, subject self-invalidation/relevant-input results, default-vs-opt-in
    compatibility, produced store layout/sample manifest/receipt references,
    measured write/read overhead using the existing #116 protocol where
    feasible (raw samples/host/Node/version/no timing threshold; mark
    unmeasured honestly), any residual platform/Windows/Linux/real-consumer
    limits (unavailable external consumer inventory; no live host/CI claim), no
    trust uplift/PKI/sandbox/production claim.
  - Update spec Results/status implemented, exact changed files and test
    counts; run all declared gates including docs-assurance, catalog,
    capability transparency, evidence, tsc, boundaries, full lib tests, selftest
    if practical and spec-check.

## Non-Goals

- No new runtime/dev dependency, lockfile/package-script/CI workflow change, no
  new `peritia` CLI verb (only explicit additive flags/help on existing review
  packet/gate commands), no policy/agent permission/release workflow/tag/paid/
  model/network draw, no global/real-project mutation or destructive test.
- No migration of eval lab/historical `runs/`/frozen evidence/activation state/
  docs knowledge/bootstrap apply; only packaging of ReviewPacket embedded
  receipts/packet artifacts for the selected review flow; no automatic cleanup/
  GC/deletion/rewrite; no trust uplift from storage or producer identity; no
  replacing ADR-0009 enforced gates, fresh observation or independent reviewer.
- No DB, vector/graph store, daemon, distributed sync, mandatory CAS/dedup
  objects/index, hosted service, PKI/signature/sandbox/encryption/secure-erase
  claim; no silent scattered fallback writes; no changing default command
  outputs, stdout/stderr, exit codes, legacy wrappers or standalone skills.
- No duplicate evidence/review schemas or changing packet/receipt/enforced
  schemas/authority; no rewriting historical specs/runs/evals/ADRs; no
  `docs/README.md`/README redesign/diagram-portfolio expansion (`#119` portable
  export/bundles, `#118` queries/context and remaining `#114` diagrams stay
  sequential/later); no semantic/power-loss durability claim beyond supported
  fsync/rename/process-termination limits.

## Acceptance Criteria

1. Pure strict-TS store contract and thin effect adapter implement deterministic
   root observation, immutable no-clobber publication, exact-byte vs canonical
   digest, bounded reads/list, missing/corrupt/conflict/incomplete/unsupported
   errors, concurrency/interruption/recovery, path/symlink/traversal/unmanaged/
   permissions/ENOSPC safety, filesystem-authoritative no index/CAS/DB, no trust
   uplift; explicit-approval cleanup/migration dry-run and idempotent gitignore
   plan/apply protect pinned/referenced/active/legacy/unmanaged records with
   zero-write refusal on missing approval; tests cover the full temp-fixture
   matrix without real repo/global mutation.
2. Subject observation excludes exact managed operational state with containment
   safety so store writes do not self-invalidate; relevant tracked/ignored
   config/policy/dependency/fixture changes still invalidate appropriately;
   existing #107/enforced-review negative fixtures remain green; no regression
   in existing collector outputs/reasons.
3. ReviewPacket producer and ReviewGate consumer use the shared adapter only via
   explicit opt-in flags: publication puts packet + embedded receipt artifacts
   deterministically under approved project-local store paths; gate loads the
   exact stored packet/ref with validation of version/integrity/containment and
   same decision/output/exit/authority semantics as a direct file; default
   invocation outputs/exits/stdout-only behavior unchanged; no implicit lookup/
   write/fallback; one implementation-to-review journey writes only approved
   paths; CLI help/parity/invalid-usage tests updated; docs/cli and evidence
   record exact flags/commands.
4. Inventory updated with selected migration/status; `contracts/evidence/README`
   D5/actual-vs-planned store text and threat-model R-09 controls/residual
   limits updated with docs-assurance green; `docs/evals/evidence-store.md`
   records exact commands/results/limits/journey/layout/measurements/observed-
   vs-unverified limits with no trust/production/durability/platform overclaim.
5. Only the 16 declared files change; `node --test
   scripts/lib/evidence-store-io.test.mjs`, `node --test
   scripts/lib/evidence-store.test.mjs`, `node --test
   scripts/lib/review-collector.test.mjs`, `node --test
   scripts/lib/cli.test.mjs`, `node --test scripts/lib/*.test.mjs`, `npx tsc
   --noEmit`, `npm run --silent boundaries`, `node
   scripts/check-docs-assurance.mjs`, `node
   scripts/check-capability-transparency.mjs`, `node scripts/check-catalog.mjs`,
   `node scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec
   docs/specs/active/SPEC-0190-project-local-evidence-store-adapter-and-first-migration.md --base HEAD~1`
   pass.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST implement the SPEC-0189/ADR-0010
  project-local evidence store contract as pure effect-free strict TypeScript
  helpers in `src/capabilities/evidence/store.ts` (layout/operational/managed
  classification, immutable reference/exact-byte-vs-canonical-digest/conflict/
  incomplete/unsupported/bounded-read/list/dry-run cleanup-migration-gitignore
  decision records and deterministic ordering; no filesystem/process/git/
  network/clock/randomness/model effects) plus the thin filesystem/git effect
  adapter `scripts/lib/evidence-store-io.mjs` (`put/get/list/resolve` as proven
  by the migrated consumers, deterministic root observation using the pure
  scope policy for nested cwd/explicit/non-Git/linked-worktree/nested-repo/
  submodule/whitespace/realpath/symlink containment/no-global-fallback;
  comparable under root project; same-directory exclusive temp + file fsync +
  atomic no-clobber publication + parent-fsync where supported with fail-closed
  error when durability unsupported; exact byte digest vs canonical JSON digest;
  idempotent identical publication and same-ID-different-content conflict
  refusal; bounded read/list sizes/truncation; missing/corrupt/incomplete-run/
  unsupported-version/invalid-lineage explicit outcomes; filesystem
  authoritative with no DB/CAS/index/daemon/network; minimal sensitive-data
  allowlist; no arbitrary shell/model/network/trust uplift). It MUST provide
  dry-run cleanup/migration and gitignore planning plus explicit-approval-only
  application APIs (no automatic GC/delete/rewrite; protect pinned/referenced/
  active/legacy/unmanaged, scope deletion to owned paths, revalidate plans/
  current refs immediately before mutation; explicit non-destructive idempotent
  migration; idempotent gitignore additions preserving existing rules/comments,
  refuse unreadable/conflicting hazards with zero writes). It MUST add
  comprehensive temp-fixture model-free tests in `evidence-store-io.test.mjs`
  and extended pure tests in `evidence-store.test.mjs` covering nested cwd/
  explicit/non-Git/worktree/nested repo-submodule/whitespace/symlink-traversal/
  unmanaged/absolute, missing-store read-only/no init, EACCES/ENOSPC/read-only,
  size/truncation, duplicate/identical/conflict IDs, exact-vs-canonical bytes/
  digests, corrupt/missing/truncated/incomplete/unsupported, concurrent writer,
  interruption/orphan temp recovery, dry-run zero-write refusal/explicit
  approval, idempotent gitignore preserving rules, cleanup/migration
  pinned/referenced/active/unmanaged protection, purity/determinism, cleanup
  and no real repo/global mutation. It MUST update subject observation in
  `scripts/lib/review-collector.mjs` and tests to exclude exact managed
  operational project state (containment safe, no false prefix/symlink/
  traversal escape, existing activation behavior preserved) so store writes do
  not self-invalidate, while relevant tracked/ignored policy/config/dependency/
  fixture inputs still invalidate as before and all existing #107/enforced
  review negative fixtures/collector outputs remain green. It MUST migrate the
  real ReviewPacket producer `scripts/review-packet.mjs` and existing consumer
  `scripts/check-review-gate.mjs` only through explicit opt-in flags
  (documented in help/cli docs): producer deterministically publishes collected
  packet + embedded receipt artifacts through the shared adapter under approved
  project-local paths derived from existing repo/project scope, preserves exact
  packet/stdout/stderr/0-1-2 behavior when flag absent, refuses conflicts/unsafe/
  read-only deterministically without partial trusted writes/fallback; consumer
  resolves explicit stored packet reference through shared adapter for
  assessment and/or enforced mode with version/integrity/containment validation
  and deterministic errors, never implicit lookup/write/fallback/trust uplift,
  preserving all caller authority/exceptions/required checks/now decisions/
  outputs/exits and fresh observation semantics. It MUST update `bin/peritia.mjs`
  help/dispatch (no new verbs/flag rewriting/legacy change), `scripts/lib/
  cli.test.mjs` help/parity/unchanged-default/invalid-usage exit 2 tests,
  `docs/cli.md`, the lifecycle inventory migration status, `contracts/
  evidence/README.md` D5 actual store/planned export text (docs-assurance
  valid) and `docs/security/threat-model.md` controls/residual limits. It MUST
  include one temp-project isolated-HOME implementation-to-review journey
  showing only approved `.peritia/evidence` paths + normal outputs change,
  stored packet loaded through gate has same decisions/output/exits as direct
  file, default invocation writes nothing, and authority semantics unchanged.
  It MUST create `docs/evals/evidence-store.md` with exact commands/results/
  limits/matrix/journey/layout/measured overhead using existing #116 protocol
  (raw samples/host/Node/version/no threshold, unmeasured marked honestly) and
  observed-vs-unverified/no trust/PKI/sandbox/production/durability/real-
  consumer limits. It MUST NOT add dependencies/lockfile/package scripts/CI
  workflow/policy/agents/new CLI verbs, DB/vector/graph/daemon/CAS/index/
  network, duplicate/change packet/receipt/enforced schemas or authority, change
  default command outputs/exits/wrappers/standalone skills/legacy flags, migrate
  eval lab/historical runs/frozen evidence/activation/bootstrap state/docs
  knowledge, auto-GC/delete/rewrite, import/export portable bundles (#119) or
  query verbs/context (#118) or expand diagram portfolio (#114), add PKI/
  encryption/secure-erase/sandbox/power-loss claims, edit `docs/README.md` or
  files outside 16 declared, mutate real repo/global state, or make paid/model/
  tag claims. It SHOULD keep pure TS small/strict, reuse existing canonical/
  digest/validation helpers without duplication, preserve existing behavior and
  current checks, document exact flags/journey/limitations honestly, and commit
  locally.
- Entities: pure strict-TS evidence store contract layout/classification/
  immutable refs/exact-vs-canonical digest/conflict/incomplete/unsupported/
  bounded read/list/dry-run lifecycle-gitignore decisions; thin effect adapter
  deterministic root observation nested cwd/explicit/non-Git/worktree/nested
  repo-submodule/whitespace/symlink containment/no global fallback; atomic
  no-clobber temp-fsync-rename immutability/idempotent-identical/conflict;
  bounded reads/missing/corrupt/incomplete/unsupported/invalid lineage;
  filesystem authoritative no DB/CAS/index/daemon/network; explicit-approval
  cleanup/migration/gitignore plans protecting pinned/referenced/active/legacy/
  unmanaged, no auto-GC, non-destructive idempotent, revalidation; temp-fixture
  matrix nested/nonGit/worktree/submodule/whitespace/symlink-traversal/unmanaged/
  missing-store/no-init/EACCES/ENOSPC/read-only/size/duplicates/conflicts/
  exact-canonical/corrupt/missing/incomplete/unsupported/concurrent-writer/
  interruption-recovery/dry-run-refusal/approval/gitignore/cleanup-migration/
  purity-cleanup; collector subject exclusion exact managed operational paths/
  no self-invalidation/relevant tracked-ignored policy-config-dependency-fixture
  invalidation/#107 fixtures preserved/collector outputs unchanged; ReviewPacket
  producer opt-in store publication package+embedded receipt artifacts/refs/
  approved project-local paths/preserve default packet stdout stderr exits/no
  partial trusted/fallback; ReviewGate consumer opt-in stored packet ref
  validation version-integrity-containment/deterministic errors/same decision
  output exit authority semantics/no implicit lookup-write-trust uplift/fresh
  observation unchanged/default `--packet <file>` unchanged; bin/peritia help/
  no new verbs/no flag rewrite/CLI parity/default unchanged/invalid flag exit 2;
  docs CLI/lifecycle inventory migration status/contracts evidence D5 actual-
  planned store/threat-model R-09 controls+residual; implementation-to-review
  journey approved paths only/direct-vs-stored equivalence/default no writes;
  evidence-store exact commands/results/limits/matrix/layout/measured overhead
  #116 protocol/no thresholds/observed-vs-unverified/no trust-PKI-sandbox-
  production-durability-external-consumer overclaim; no deps/scripts/workflow/
  policy/schemas/authority/default behavior/history rewrite/docs README edit/
  paid-model-tag.
- Approach: Inspect SPEC-0189 inventory/ADR/contract, existing collector/review
  packet/gate/CLI/tests, and measurement protocol; implement pure TS contract
  and thin adapter tests red-first; harden all temp-fixture edge cases; update
  collector exclusion with regression tests; add explicit opt-in producer/
  consumer flags and CLI parity/help tests; run one isolated temp-project
  implementation-to-review journey; update D5/threat-model/inventory/docs/CLI;
  measure overhead model-free; record evidence; update spec Results/status; run
  gates/spec-check; commit locally.
- Structure: `src/capabilities/evidence/store.ts`,
  `scripts/lib/evidence-store-io.mjs`,
  `scripts/lib/evidence-store-io.test.mjs`,
  `scripts/lib/evidence-store.test.mjs`,
  `scripts/lib/review-collector.mjs`,
  `scripts/lib/review-collector.test.mjs`, `scripts/review-packet.mjs`,
  `scripts/check-review-gate.mjs`, `scripts/lib/cli.test.mjs`,
  `bin/peritia.mjs`, `docs/cli.md`,
  `docs/analysis/evidence/lifecycle-inventory.md`,
  `contracts/evidence/README.md`, `docs/security/threat-model.md`,
  `docs/evals/evidence-store.md`, this spec. No changes to eval lab/historical
  runs/activation/bootstrap state/skills/other scripts/package/workflow/
  contracts schemas/diagrams portfolio/docs README.
- Operations: Step 1 inspect contracts/ADR/inventory/collector/review CLI/CLI
  tests/measurement protocol; design exact adapter API, explicit opt-in flags,
  managed operational path exclusion, lifecycle/gitignore plan APIs and
  temp-fixture test matrix. Step 2 (red-first) add failing pure/io tests for
  root scope, publication/digests/conflicts/limits/concurrency/interruption/
  corruption/permissions/ENOSPC/symlink/traversal/unmanaged/dry-run cleanup-
  migration-gitignore/approval/purity; implement pure TS contract and thin
  adapter; run tsc/tests/boundaries. Step 3 update collector exclusion with
  self-invalidation/relevant-input/#107 fixture tests; add opt-in producer/
  consumer flags/journey tests preserving default behavior and gate authority
  semantics; update bin help/cli tests/docs cli/inventory. Step 4 build isolated
  temp-project journey + measure write/read overhead using #116 protocol;
  update D5/threat-model/evidence-store with exact commands/results/limits/
  observed-vs-unverified; update spec Results/status implemented; run all
  declared gates/spec-check `--base HEAD~1`; confirm only 16 declared files
  changed; commit locally Conventional Commit; no push/tag.
- Norms: Local-first truthful safe storage, no trust uplift/producer-name
  trust, filesystem authoritative minimal bounded design, explicit approval/
  no-clobber/no silent fallback/preserve default behavior and historical
  records, honest observed-vs-unverified/measurement limits, reuse existing
  helpers, clean temp fixtures/isolated HOME, Conventional Commit locally, no
  push.
- Safeguards: Never add dependencies/lockfile/package scripts/CI workflow/
  policy/agents/new CLI verbs/DB/daemon/network/CAS/index; never alter existing
  packet/receipt/enforced schemas, authority/trust handling, default outputs/
  exits/wrappers/standalone skills, or migrate eval lab/historical runs/
  activation/bootstrap state/docs knowledge; never auto-GC/delete/rewrite or
  overwrite unmanaged/traversal/symlink targets or write outside approved
  project-local paths; never silently fall back to scattered writes; never
  request secrets/raw logs or claim PKI/signature/sandbox/encryption/
  secure-erase/power-loss durability/platform/real-consumer/production/tag
  guarantees; never mutate real repo/global state or leave temp fixtures;
  never edit docs/README or files outside 16 declared; never run paid/model/
  network/behavioral draws.
- Tests: pure/io/module/CLI/fixture tests covering all declared branches with
  isolated temp project/HOME cleanup; collector self-invalidation/relevant-
  input/#107 fixture regression tests; temp-project implementation-to-review
  journey default-vs-opt-in approved paths/stored-vs-direct decision+output+exit
  equivalence/authority unchanged; existing full lib tests/typecheck/
  boundaries/docs-assurance/capability-transparency/catalog/evidence checks;
  #116-protocol overhead measurements recorded honestly; spec-check.

## Results

Status: **implemented** (local worktree; not merged/pushed/tagged). All 16
declared files and no others changed on top of base `9871729`:
`src/capabilities/evidence/store.ts`, `scripts/lib/evidence-store-io.mjs`,
`scripts/lib/evidence-store-io.test.mjs`, `scripts/lib/evidence-store.test.mjs`,
`scripts/lib/review-collector.mjs`, `scripts/lib/review-collector.test.mjs`,
`scripts/review-packet.mjs`, `scripts/check-review-gate.mjs`,
`scripts/lib/cli.test.mjs`, `bin/peritia.mjs`, `docs/cli.md`,
`docs/analysis/evidence/lifecycle-inventory.md`, `contracts/evidence/README.md`,
`docs/security/threat-model.md`, `docs/evals/evidence-store.md` and this spec.
No dependency/lockfile/package-script/CI/policy/agent/new-CLI-verb/DB/CAS/
index/daemon/network/schema/authority change, no docs/README.md edit, no
historical/eval-lab/activation/bootstrap migration, no auto-GC/delete/rewrite
and no paid/model/network draw or real-repo/global mutation.

Implemented:

- **Pure contract extension (`src/capabilities/evidence/store.ts`):** strict,
  import-free/effect-free subject-observation classification, digest-domain
  and immutable publication decisions, bounded read/list limits, record/
  manifest/lineage/reference validation (including manifest layout_version
  presence/type/version checks), lifecycle/cleanup, migration and gitignore
  plan decisions, deterministic ordering; SPEC-0189 APIs/tests preserved.
- **Thin effect adapter (`scripts/lib/evidence-store-io.mjs`):** deterministic
  root observation (nested cwd/explicit/non-Git/linked worktree/nested repo/
  submodule/whitespace/realpath containment/no global fallback), `putRecord/
  getRecord/resolveRecord/listRecords/listRuns/listOrphans`, same-directory
  exclusive temp + file fsync + atomic no-clobber link + parent-directory fsync
  (fail closed `durability-unsupported`), exact-byte vs canonical-json digests,
  idempotent identical/conflict same-ID refusal/unmanaged-symlink-directory
  refusal, bounded/ENOSPC/EACCES/EROFS/partial-write handling, missing/corrupt/
  truncated/incomplete/unsupported/invalid-lineage outcomes, filesystem
  authoritative with no DB/CAS/index/daemon/network, dry-run cleanup/migration/
  gitignore planners and explicit-approval-only application with plan
  revalidation and protection of referenced/pinned/active/legacy/unmanaged
  records (no automatic GC).
- **Subject observation (`scripts/lib/review-collector.mjs`):** exact managed
  operational paths `.peritia/{evidence,reports,state,cache}` excluded from
  working-tree/diff/ignored subject observation with exact-prefix/symlink
  containment safety; tracked/relevant ignored inputs and existing activation/
  profile behavior preserved; #107/enforced fixtures and collector outputs green.
- **First opt-in migration (`scripts/review-packet.mjs`,
  `scripts/check-review-gate.mjs`, `bin/peritia.mjs`, `docs/cli.md`):**
  producer `--store-publish [--store-run-id <run-id>]` publishes exact packet +
  embedded receipt artifacts under `.peritia/evidence/runs/<run-id>/
  {manifest.json,artifacts/packet.json,receipts/<receipt-id>.json}` derived from
  `--repo` (default absent-flag stdout/stderr/0-1-2 unchanged, zero writes;
  conflicts/unsafe/read-only/unsupported fail closed exit 2); consumer
  `--stored-packet <run-id>/<artifact-ref>` with assessment `--store-project
  <dir>` or enforce default `--repo` validates manifest/packet/receipt version,
  presence/type/structural schema (`validatePacket`/`validateReceiptStructure`),
  digests, integrity, lineage, manifest metadata consistency and containment
  with deterministic errors and
  identical decision/output/exit/caller-authority/fresh-observation semantics
  to the direct file, never implicit/trust-uplifting/writing. CLI help/parity/
  invalid-usage tests updated; no new CLI verbs/flag rewriting.
- **Docs/evidence:** lifecycle inventory records the selected migration/status;
  contracts/evidence D5/lifecycle text records actual store ownership/immutable
  refs/read-time freshness/retention vs planned export; threat-model R-09 and
  store constraints record implemented controls/tests/residual same-user/no-
  encryption/no-secure-erase/no-sandbox limits; `docs/evals/evidence-store.md`
  records exact commands/results, matrix, journey, layout/sample manifest,
  #116-protocol raw samples/host/Node/version (no threshold) and honest
  observed-vs-unverified limits.

Verification observed (model-free, run from the worktree root):

- `node --test scripts/lib/evidence-store-io.test.mjs`: 19 tests, 19 pass,
  0 fail (includes the isolated temp-project implementation-to-review journey
  and the review-follow-up regression tests).
- `node --test scripts/lib/evidence-store.test.mjs`: 24 tests, 24 pass, 0 fail.
- `node --test scripts/lib/review-collector.test.mjs`: 22 tests, 22 pass, 0 fail.
- `node --test scripts/lib/cli.test.mjs`: 30 tests, 30 pass, 0 fail.
- `node --test scripts/lib/*.test.mjs`: 595 tests, 595 pass, 0 fail.
- `npx tsc --noEmit`: exit 0, no diagnostics.
- `npm run --silent boundaries`: no dependency violations (131 modules, 397
  dependencies cruised).
- `node scripts/check-docs-assurance.mjs`: 6 documents, 2 SVG, 4 Mermaid,
  3 external links advisory, 0 errors/warnings.
- `node scripts/check-capability-transparency.mjs`: 6 documents checked, ok.
- `node scripts/check-catalog.mjs`: 15 checks, 4 profiles, 7 intentional
  differences, 0 errors/warnings.
- `node scripts/check-evidence.mjs`: 6 documents, 0 errors/warnings; detector
  `cf2e2e319d975a5b`.
- `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0190-project-local-evidence-store-adapter-and-first-migration.md --base 9871729`:
  exit 0, `ok <resolved absolute spec path> — contract holds` (all 16 declared files changed vs base).
- `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0190-project-local-evidence-store-adapter-and-first-migration.md --base HEAD~1`:
  exit 0 with expected `files-declared-untouched` warnings for the declared
  files changed only in the preceding implementation commit `375ccb7`
  (this follow-up fixes commit touches a subset of the same 16 declared files;
  no errors); `git diff --name-only 9871729` is exactly the 16 declared files.

Review follow-up corrections applied after the first review (same slice, same
16 files, regression tests added in `evidence-store-io.test.mjs` and
`evidence-store.test.mjs`):

1. **Read-time receipt/version validation (HIGH):** stored receipts now require
   schema_version presence and string type, only supported `1.0.0`, lineage and
   existing `validateReceiptStructure` structural validation; versioned
   artifacts and manifests validate version presence/type/supported values on
   read and put; tests cover missing/non-string/malformed/unsupported receipts,
   artifacts, manifests and embedded packet receipts.
2. **Strict JSON publication (HIGH):** `serializeStoreJson`/`putRecord` reject
   undefined/function/symbol/bigint/NaN/Infinity/circular/sparse/non-plain/
   accessor values before any write and verify parsed JSON canonical round-trip
   equality; tests cover rejection with zero writes/no temp plus valid round-trip
   exact/canonical digest consistency.
3. **Gitignore replace safety (MEDIUM):** replace re-reads and compares exact
   preimage content/absence immediately before rename (fail closed `plan-stale`,
   zero overwrite on concurrent edit) and on post-rename parent-fsync failure
   restores the exact preimage/absence and reports truthful rollback fields
   (`rollback:"restored"` vs `rollback:"failed", wrote:true, changed:true,
   recoveryRequired:true, state:"recovery-required"`); the analogous
   publication rollback path also verifies and reports restored/failed
   truthfully; tests cover both.
4. **List bounds (LOW):** `listRecords`/`listRuns` (and migration/list options)
   validate limit/maxBytes bounds before missing-store early returns; tests
   cover invalid limits on absent stores with no implicit init.
5. **Manifest metadata cross-checks (LOW):** `loadStoredReviewPacket` validates
   embedded and stored receipts structurally and cross-checks manifest
   `policy_digest`, `subject_reviewed_digest` and `created_at` against the
   stored packet; tests cover inconsistent metadata and malformed packet/
   receipt lineage.

All default behavior, journey, authority/trust semantics, layout and the exact
16-file scope remain unchanged. `docs/evals/evidence-store.md` records the
corrected claims, added tests and re-measured raw overhead samples.

Residual/unverified limits are recorded in `docs/evals/evidence-store.md` and
`docs/security/threat-model.md`: same-user mutable/unencrypted local store, no
PKI/signature/attestation/encryption/secure-erase/sandbox, no power-loss
durability claim beyond implemented fsync/rename/link ordering, Linux/Windows
and real external consumer outcomes unverified, preview release archive
allowlist unchanged (extracted-archive opt-in flags unmeasured), `#118`
discovery/query and `#119` portable export/bundles remain queued, and no trust
uplift/authority grant/production claim is made.
