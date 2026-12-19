---
id: SPEC-0189
title: Evidence lifecycle inventory, project-local store ADR and deterministic root contract
status: implemented
priority: high
milestone: V2.27.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-215
profile: feature
created_at: 2026-12-19
updated_at: 2026-12-19
source_docs:
  - backlog/tasks/task-215 - evidence-lifecycle-inventory-project-local-store-ADR-and-deterministic-root-contract.md
  - https://github.com/ricardowendell/peritia/issues/117
  - https://github.com/ricardowendell/peritia/issues/118
  - https://github.com/ricardowendell/peritia/issues/112
  - https://github.com/ricardowendell/peritia/issues/114
  - docs/security/threat-model.md
  - docs/analysis/evidence/collector-boundary.md
  - docs/analysis/evidence/enforcement-boundary.md
  - docs/analysis/evidence/relevance-lineage.md
  - contracts/evidence/README.md
  - docs/decisions/ADR-0002-shared-evidence-kernel.md
  - docs/decisions/ADR-0003-portable-review-gate.md
  - docs/decisions/ADR-0006-decision-frontier-persistence.md
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - docs/decisions/README.md
  - docs/architecture.md
  - docs/cli.md
  - docs/evals/evidence-collector-hardening.md
  - docs/evals/evidence-enforcement.md
  - scripts/lib/evidence-contract.mjs
  - scripts/lib/evidence-adapter.mjs
  - scripts/lib/implementation-receipt.mjs
  - scripts/lib/review-collector.mjs
  - scripts/lib/review-gate.mjs
  - scripts/check-eval-run.mjs
  - scripts/review-packet.mjs
  - scripts/check-review-gate.mjs
  - scripts/implementation-receipt.mjs
depends_on: []
blocks:
  - SPEC-0190-project-local-evidence-store-adapter-and-first-migration
files:
  - docs/analysis/evidence/lifecycle-inventory.md
  - docs/decisions/ADR-0010-project-local-evidence-store.md
  - docs/decisions/README.md
  - src/capabilities/evidence/store.ts
  - scripts/lib/evidence-store.test.mjs
  - docs/evals/evidence-lifecycle.md
  - docs/architecture.md
  - docs/specs/active/SPEC-0189-evidence-lifecycle-inventory-store-adr-and-root-contract.md
tests:
  - node --test scripts/lib/evidence-store.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0189-evidence-lifecycle-inventory-store-adr-and-root-contract.md --base HEAD~1
---

# SPEC-0189: Evidence lifecycle inventory, project-local store ADR and deterministic root contract

> **V2.27.0 #117 EV1-A P0; first bounded slice of project-local evidence
> lifecycle and consumption.** Inventories current evidence producers/consumers
> and scattered artifact paths truthfully, records the accepted project-local
> `.peritia/evidence` layout/authority/tracking/migration ADR under existing
> conventions, and implements only the pure deterministic root/scope/path/store
> contract with tests. No store writes, migration, CLI behavior change,
> dependency, DB/daemon/network, trust uplift or paid draw in this slice.

## Purpose

Issue #117 reports a real consumer problem: JSON and Markdown evidence is
scattered throughout a repository. Peritia must make managed operational state
discoverable under one project-local namespace without replacing project-owned
knowledge (specs, ADRs, REASONS, curated conclusions stay in project docs),
without changing existing eval-lab/activation/historical evidence, and without
letting persistence or self-declared producers uplift trust or authority
(ADR-0009). This first slice establishes the factual inventory and the decision
record before any write path exists.

## User Outcome

Maintainers and future implementers have one model-free inventory of every
current evidence-like producer/consumer, path, schema, authority, lifecycle and
explicit output flag; an accepted ADR under `docs/decisions/` that fixes the
project-local layout, what is tracked configuration vs ignored operational
data, exact migration/ignore policy, immutability/digest/authority rules,
retention/security/recovery, and rejected alternatives (no DB/daemon/network);
and a pure, effect-free strict TypeScript root/scope/path/store contract with
tests covering nested cwd, explicit project, non-Git projects, linked worktrees,
nested repos/submodules, whitespace, symlink/traversal/unmanaged safety and
determinism. No existing command output, exit status or file changes.

## Scope

- **F0 — truthful lifecycle inventory
  (`docs/analysis/evidence/lifecycle-inventory.md`).**
  - Inventory current in-repo producers and consumers of evidence-like
    artifacts: eval runner/run store (`scripts/eval.mjs`,
    `scripts/lib/evals/runs.mjs`, local runs), run-check/evidence adapter
    (`scripts/check-eval-run.mjs`, `scripts/lib/evidence-adapter.mjs`),
    evidence contract/fixtures (`contracts/evidence/`), implementation receipt
    validation, review packet collection and review gate/enforced boundary,
    experiment contract, bootstrap state/apply, activation apply/rollback state
    under `.peritia/activation`, citation/evidence checks
    (`check-evidence.mjs`, `check-docs-assurance.mjs`) and risk register
    constraints (`docs/security/threat-model.md` R-09/#117–#119 addendum).
  - For each row record: producer/consumer, current output path(s) or stdout
    behavior, explicit path/flag, schema/version, source of authority/trust,
    sensitivity/redaction, lifecycle class, mutation/effects, compatibility
    expectations/wrappers, disposition (`migrate first`, `read-only reference`,
    `unchanged/out of scope`). Capture a deterministic baseline scattered-file
    count/measure command over a reproducible fixture or repository snapshot,
    reproduce one fixture with an existing command, and state honestly that an
    actual external consumer artifact inventory is unavailable (do not invent
    counts or consumer outcomes).
  - Record the migration matrix exact paths and the ADR decisions; no migration
    or write is implemented in this slice.

- **F1 — accepted ADR and architecture/index links
  (`docs/decisions/ADR-0010-project-local-evidence-store.md`,
  `docs/decisions/README.md`, `docs/architecture.md`).**
  - Record an ADR under the repository's existing ADR conventions (next
    sequential number; no ADR rewrite/supersession of ADR-0002/0003/0006/
    0007/0008/0009). Decisions required:
    * tracked configuration `.peritia/profile.json` vs ignored operational
      subdirectories `.peritia/{evidence,reports,state,cache}` with
      `.peritia/activation/*` remaining its existing separate context; no
      mandatory initialization for standalone Markdown skills or read-only
      queries; project-owned knowledge (specs/ADRs/REASONS/domain models/curated
      conclusions) remains in project docs; no empty speculative directories.
    * candidate layout `.peritia/evidence/runs/<run-id>/manifest.json`,
      `receipts/`, `artifacts/`, optional `objects/` only if dedup justified,
      `reports/`, `state/`, `cache/`; validate/refine by inventory and state
      exact paths; filesystem authoritative, no DB/CAS/daemon/index unless
      measured need; redaction/minimal sensitive data/same-user limits.
    * deterministic root resolution contract (nearest explicit project/nested
      cwd/non-Git/linked worktree/nested repo/submodule isolation by default;
      no global fallback; symlink ancestor escape refused; whitespace paths
      supported), Git tracking/ignore policy with explicit approval, idempotent
      and preserving existing ignore rules.
    * immutable publication semantics, exact-byte vs canonical digest domain
      distinction, same-ID/different-content conflict, incomplete run,
      corrupt/missing reference, concurrency/atomic/no-clobber and recovery
      expectations; persistence never uplifts trust/authority or replaces
      independent reobservation/ADR-0009 enforced exits.
    * lifecycle classes temporary/cache/operational/referenced/pinned/published,
      retention and derived export dependencies, dry-run cleanup/migration
      with explicit approval only and no auto-GC/deletes of historical sources;
      legacy migration non-destructive/idempotent; no trust from copying.
    * explicit rejected alternatives/rationale/consequences/owners and links to
      #117/#118/#119, #116 measurements, threat-model constraints and #112
      readiness matrix; state implementation status explicitly as contract-only
      in this slice.
  - Update `docs/decisions/README.md` index and `docs/architecture.md` related
    records/links without inventing a new policy layer or changing normative
    architecture rules.

- **F2 — pure deterministic store/root/path contract and tests
  (`src/capabilities/evidence/store.ts`, `scripts/lib/evidence-store.test.mjs`).**
  - Implement effect-free strict TypeScript helpers under
    `src/capabilities/evidence/` (ADR-0007/0008 direction; no filesystem,
    process, git child-process, network, clock, randomness or model access in
    the module):
    * versioned layout/path constants for the ADR's project-local evidence
      namespace and operational path classification (tracked profile config vs
      operational evidence/reports/state/cache/activation vs unmanaged; no file
      writes; existing `.peritia/profile.json` / `.peritia/activation` meanings
      preserved).
    * pure project-scope/root resolution policy taking caller-supplied
      normalized observations (explicit project, cwd, git worktree/top-level/
      linked-worktree/nested-repo/submodule facts, realpath/ancestor safety
      observations) and producing a deterministic root/refusal result:
      nested cwd resolves within its containing project; explicit project wins
      deterministically; non-Git projects supported when explicit/deterministic;
      linked worktrees and nested repos/submodules isolate by default (no
      accidental parent escape); whitespace paths preserved as one path;
      symlink/traversal/unmanaged/absolute unsafe targets refused with named
      reasons; no global fallback.
    * pure store-relative reference/layout validation helpers for run IDs,
      receipts/artifacts/manifest/report/state/cache paths, containment, safe
      segments/NUL/`.`/`..`/`.git`/symlink markers, bounded key/path
      validation and explicit incomplete/unsupported-version markers if
      defined. Do not duplicate the evidence-contract receipt schema or change
      existing schemas.
  - Unit/fixture tests in `scripts/lib/evidence-store.test.mjs` cover every
    contract branch: nested cwd, explicit project, non-Git, linked worktree,
    nested repo/submodule isolation, whitespace paths, symlink/traversal,
    absolute/unsafe refs, unmanaged/unknown operational classification,
    deterministic repeated output, and a static purity assertion that the
    typed module has no forbidden effects/imports. Tests run model-free in
    temporary fixtures and never write to the real repository/store.

- **F3 — model-free evidence and verification
  (`docs/evals/evidence-lifecycle.md`).**
  - Record exact commands/results/limits, inventory/migration matrix summary,
    ADR decision/links, pure contract/test counts, fixture/scattered-count
    baseline method, observed-vs-unverified limits (no real external consumer
    inventory; no store implementation yet; no Linux/Windows/full live consumer
    verification unless actually observed), and no production/trust/PKI/
    sandbox/global-mutation/paid draw/release claim.
  - Run and record all declared gates; update this spec Results/status
    implemented with exact test counts and changed-file list.

## Non-Goals

- No evidence store writes, publication adapter, lifecycle mutation, cleanup
  or migration implementation (SPEC-0190 owns the adapter and first migration).
- No new CLI commands or changed existing CLI/legacy flags, outputs, stdout/
  stderr, exit codes or wrapper behavior; no `peritia evidence` verb changes
  here (SPEC-0191 owns query verbs).
- No duplicate evidence contract/schema or rewrite of eval lab/historical runs/
  frozen evidence/activation state; no DB, vector/graph store, daemon,
  distributed sync, mandatory CAS/index or network service.
- No new runtime/dev dependency, lockfile/package-script change, CI workflow
  change, policy change, agent permission, release workflow/tag or paid/model/
  network draw; no global/real-project mutation.
- No rewrite of existing ADRs or historical specs/runs/evals; supersede only
  via new ADR if an accepted decision changes; no acceptance claim without
  independent review; no semantic architecture proof claim from pure tests.
- No `docs/README.md` edit in this spec (deferred closure/activation
  bookkeeping); no README redesign or #119 bundle/export implementation.

## Acceptance Criteria

1. `docs/analysis/evidence/lifecycle-inventory.md` truthfully inventories
   current producers/consumers with paths/flags/schema/authority/sensitivity/
   lifecycle/mutation/compatibility/disposition, records reproducible baseline
   scattered counts/fixture reproduction, and states actual external consumer
   inventory unavailable without fabricated counts or outcomes.
2. `docs/decisions/ADR-0010-project-local-evidence-store.md` is a complete
   accepted ADR under existing conventions covering tracked config vs ignored
   operational layout, project knowledge separation, deterministic root/Git
   tracking policy, immutability/digest/authority/no-trust-uplift, lifecycle/
   retention/explicit-approval rules, security/same-user limits, migration
   matrix, alternatives/consequences; `docs/decisions/README.md` and
   `docs/architecture.md` link it without normative architecture drift.
3. `src/capabilities/evidence/store.ts` is pure deterministic strict TypeScript
   with layout/operational classification, caller-observation root/scope
   resolution (nested cwd/explicit/non-Git/worktree/nested repo/submodule/
   whitespace/symlink/traversal/isolate/no-global-fallback) and safe store-
   relative validation; `scripts/lib/evidence-store.test.mjs` covers positive/
   negative branches, determinism and static purity without real repo/store
   writes.
4. `docs/evals/evidence-lifecycle.md` records exact model-free commands/
   results/limits/inventory summary/ADR links/test counts/purity evidence and
   honest unverified limits with no overclaim of implementation/trust/production
   readiness or external consumer results; docs-assurance and existing checks
   stay green.
5. Only the 8 declared files change; `node --test
   scripts/lib/evidence-store.test.mjs`, `node --test
   scripts/lib/*.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`,
   `node scripts/check-docs-assurance.mjs`, `node
   scripts/check-capability-transparency.mjs`, `node scripts/check-catalog.mjs`,
   `node scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec
   docs/specs/active/SPEC-0189-evidence-lifecycle-inventory-store-adr-and-root-contract.md --base HEAD~1`
   pass.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST write a truthful model-free
  `docs/analysis/evidence/lifecycle-inventory.md` inventory of current evidence
  producer/consumer paths, flags, schemas/versions, authority/trust, sensitivity/
  redaction, lifecycle, mutations/effects, compatibility/disposition, with
  reproducible baseline scattered counts and fixture reproduction and explicit
  note that actual external consumer artifact inventory is unavailable (no
  fabricated counts/outcomes). It MUST record an accepted ADR
  `docs/decisions/ADR-0010-project-local-evidence-store.md` under existing ADR
  conventions covering tracked `.peritia/profile.json` vs ignored operational
  `.peritia/{evidence,reports,state,cache}` and separate `.peritia/activation`,
  project knowledge separation, deterministic root resolution (nested cwd/
  explicit/non-Git/worktree/nested repo/submodule isolation/whitespace/symlink
  safety/no global fallback), Git tracking/ignore policy with explicit approval
  preserving existing rules, immutable publication/exact-byte-vs-canonical
  digest/conflict/incomplete/corrupt/concurrency expectations, no trust uplift
  or ADR-0009 enforcement replacement, lifecycle/retention/dry-run explicit
  approval/no auto-GC, migration matrix and rejected alternatives (no DB/daemon/
  CAS/index/network); it MUST update `docs/decisions/README.md` and
  `docs/architecture.md` links without policy or normative architecture drift.
  It MUST implement pure effect-free strict TypeScript
  `src/capabilities/evidence/store.ts` with deterministic layout/operational
  path classification (tracked profile vs operational evidence/reports/state/
  cache/activation vs unmanaged), caller-observation root/scope resolution
  policy (nested cwd, explicit project, non-Git, linked worktrees, nested repos/
  submodules isolate by default, whitespace, symlink/traversal/absolute/unmanaged
  safety, no global fallback) and bounded store-relative reference/layout
  validation (no duplicate receipt schema, no existing schema changes) with no
  filesystem/process/git/network/clock/randomness/model effects. It MUST add
  unit/fixture tests in `scripts/lib/evidence-store.test.mjs` covering every
  positive/negative branch, deterministic repeated output and static purity
  without real repository/store writes. It MUST create
  `docs/evals/evidence-lifecycle.md` with exact model-free commands/results/
  limits/inventory summary/ADR/test counts/purity evidence and honest
  observed-vs-unverified limits (external consumer unavailable, no store
  implementation yet, no Linux/Windows/trust/PKI/sandbox/paid draw overclaim).
  It MUST NOT implement store writes, publication adapter, migration/cleanup
  mutation, new CLI commands/flags/output/exit changes, duplicate evidence
  schemas, rewrite historical evidence/eval lab/activation/ADRs, add DB/vector/
  graph/daemon/CAS/index/network, add dependencies/lockfile/package scripts/CI
  workflow/policy/agents, edit `docs/README.md`, mutate the real repository or
  global state, or make production/authority/paid/model/tag claims. It SHOULD
  reuse existing terminology/contracts/ADR conventions, keep the pure module
  small and strict-TS, preserve existing commands/behavior exactly and document
  deliberate boundaries/alternatives honestly.
- Entities: evidence producer/consumer inventory paths/schema/authority/
  sensitivity/lifecycle/mutation/compatibility/disposition, reproducible
  scattered baseline counts and fixture reproduction, actual external consumer
  unavailable honest limit, accepted ADR-0010 tracked profile config vs ignored
  operational `.peritia/{evidence,reports,state,cache}` and separate activation
  context, project docs stay authored knowledge, deterministic root/scope
  policy nested cwd/explicit/non-Git/worktree/nested repo/submodule/whitespace/
  symlink-traversal/no global fallback, Git ignore plan explicit approval
  preserving existing rules, immutable publication/exact-vs-canonical digest/
  conflict/incomplete/corrupt/concurrency, persistence never uplifts trust/
  ADR-0009 preserved, lifecycle classes/retention/dry-run/explicit approval/no
  auto-GC/non-destructive migration, no DB/daemon/CAS/index/network, pure strict
  TS `src/capabilities/evidence/store.ts` layout/classification/root-scope/
  path-reference validation with no effects, tests positive/negative/
  determinism/purity, docs/evals/evidence-lifecycle model-free commands/results/
  limits/test counts/observed-vs-unverified, decisions README/architecture
  links.
- Approach: Inspect existing evidence/review/receipt/collector/activation/eval
  producers/consumers and ADR/threat-model conventions; produce truthful
  inventory with reproducible baseline counts and fixture; write accepted
  ADR-0010 and index/architecture links; implement pure TS store/scope/path
  contract and comprehensive tests red-first; record evidence; update spec
  Results/status implemented; run gates/spec-check; commit locally.
- Structure: `docs/analysis/evidence/lifecycle-inventory.md`,
  `docs/decisions/ADR-0010-project-local-evidence-store.md`,
  `docs/decisions/README.md`, `src/capabilities/evidence/store.ts`,
  `scripts/lib/evidence-store.test.mjs`,
  `docs/evals/evidence-lifecycle.md`, `docs/architecture.md`, this spec. No
  changes to scripts/CLI/bin/package/workflow/contracts/schemas/existing
  tests/historical records/dependencies/docs README/security threat model (ADR
  links constraints instead).
- Operations: Step 1 inspect current producers/consumers/evidence paths/
  schema/authority/threat-model constraints/ADR conventions and measure
  reproducible baseline scattered counts on a temp fixture/repo snapshot;
  design inventory columns, ADR decisions, layout/root/scope/path contract.
  Step 2 write `lifecycle-inventory.md`, accepted `ADR-0010-project-local-
  evidence-store.md`, update `docs/decisions/README.md` and
  `docs/architecture.md` related records. Step 3 (red-first) add
  `scripts/lib/evidence-store.test.mjs` with failing positive/negative cases
  then implement pure strict TypeScript `src/capabilities/evidence/store.ts`
  (classification/layout, caller-observation root/scope resolution, safe
  relative refs, no effects), run tests/typecheck/boundaries. Step 4 write
  `docs/evals/evidence-lifecycle.md` exact commands/results/limits/test counts/
  observed-vs-unverified; update spec Results/status implemented; run declared
  gates/spec-check `--base HEAD~1`; confirm only 8 declared files changed;
  commit locally Conventional Commit; no push/tag.
- Norms: Model-free truthful inventory/no fabricated external consumer claims,
  accepted recorded decisions with alternatives/consequences, strict
  incremental TS pure contract/determinism, preserve existing contracts/
  behavior/historical evidence/authority boundaries, honest observed-vs-
  unverified limits, Conventional Commit locally, no push.
- Safeguards: Never write/modify real repository or global state or store in
  this slice; never fake counts/consumer outcomes or claim implementation/
  production readiness/trust uplift/PKI/sandbox; never add dependencies/
  lockfile/package scripts/CI/policy/agents/DB/daemon/network/CAS/index; never
  duplicate evidence schemas or rewrite ADRs/historical records/eval lab/
  activation; never change CLI/legacy outputs/exits/wrappers; never edit
  docs/README.md; only 8 declared files; no tag.
- Tests: pure store/root/path fixture tests covering nested cwd, explicit
  project, non-Git, linked worktree, nested repo/submodule isolation, whitespace,
  symlink/traversal, absolute/unsafe refs, unmanaged classification,
  determinism, static purity/no forbidden effects; typecheck/boundaries;
  docs-assurance link/registry checks; catalog/capability-transparency/
  evidence checks; spec-check; inventory count command/fixture reproduction
  recorded with exact results/limits.

## Results

Implemented the bounded V2.27.0 contract-only slice across exactly the 8
declared files:

- `docs/analysis/evidence/lifecycle-inventory.md` — truthful model-free
  producer/consumer inventory (12 current rows), exact paths/flags/schemas/
  authority/sensitivity/lifecycle/mutations/compatibility/disposition,
  reproducible `746a8b9` snapshot counts (`1069` declared evidence-like
  tracked files of `2395`; `582` JSON / `1256` MD), `healthy-diff` fixture
  reproduction (`decision: allow`, `reasons: none`, `disclosures:
  evidence_basis`, exit 0), explicit external-consumer-unavailable limit and
  exact-path migration matrix.
- `docs/decisions/ADR-0010-project-local-evidence-store.md` — accepted ADR
  covering tracked `.peritia/profile.json` vs ignored operational
  `.peritia/{evidence,reports,state,cache}` and separate `.peritia/activation`,
  project knowledge separation, candidate layout, deterministic root/scope
  contract, explicit-approval Git ignore policy, immutable publication/digest/
  conflict/incomplete/corrupt/concurrency/recovery rules, no trust uplift/
  ADR-0009 preservation, lifecycle/retention/dry-run approval-only/no-GC/
  non-destructive migration, alternatives/consequences and contract-only
  status.
- `docs/decisions/README.md` — ADR-0010 index row.
- `docs/architecture.md` — ADR-0010 related-record link only (no normative
  architecture drift).
- `src/capabilities/evidence/store.ts` — strict effect-free TypeScript with
  zero imports: layout/lifecycle constants, tracked/operational/activation/
  unmanaged/unknown/invalid classification, caller-observation root/scope
  resolution (explicit precedence, nested cwd, non-Git, linked worktree,
  nested repository/submodule isolation, whitespace preservation, symlink/
  traversal/realpath refusals, no global fallback), bounded store-relative
  path/reference/key validation and incomplete/unsupported markers.
- `scripts/lib/evidence-store.test.mjs` — 15 tests, 15 pass, 0 fail covering
  positive/negative branches, partial realpath observation refusal,
  deterministic repeated output, isolated temp fixture with cleanup and static
  purity; no real repo/store writes.
- `docs/evals/evidence-lifecycle.md` — exact model-free commands/results,
  inventory/counts/fixture reproduction, ADR decisions/links, purity/test
  evidence and observed-vs-unverified limits (no external consumer artifact
  inventory, no store implementation yet, no Linux/Windows/trust/PKI/sandbox/
  production/paid-draw/release claim).
- `docs/specs/active/SPEC-0189-evidence-lifecycle-inventory-store-adr-and-root-contract.md`
  — status `implemented` and this Results record.

Verification: `node --test scripts/lib/evidence-store.test.mjs` (15/15 pass);
`node --test scripts/lib/*.test.mjs` (562/562 pass); `npx tsc --noEmit` exit 0;
`npm run --silent boundaries` (0 violations; 130 modules, 385 dependencies
cruised); `node scripts/check-docs-assurance.mjs` (0 errors, 0 warnings); `node
scripts/check-capability-transparency.mjs` (ok); `node scripts/check-catalog.mjs`
(0 errors, 0 warnings); `node scripts/check-evidence.mjs` (6 documents, 0
errors, 0 warnings); `node scripts/spec-check.mjs --spec
docs/specs/active/SPEC-0189-evidence-lifecycle-inventory-store-adr-and-root-contract.md --base HEAD~1`
(contract holds). No store writes/adapter/migration/CLI/schema/dependency/
history rewrite, `docs/README.md` edit, paid draw or tag was made; the branch
remains local until human merge.

Post-review correction: corrected the inventory's write-path claims
(`profile-init.mjs` direct `O_WRONLY | O_CREAT | O_TRUNC | O_NOFOLLOW` +
`writeSync`; eval runner only manifest/summary/result/draw via temp+rename while
transcripts and `last-run.json` are direct writes; bootstrap apply uses
exclusive temp+rename without an fsync claim), added `#118`/`#119`/`#116`/
`#112`/`#106`/ADR-0009 context references to the inventory, and made partial
realpath observations fail closed with `realpath-observation-incomplete`
(2 new negative assertions; counts updated to 15/15 and 562/562).
