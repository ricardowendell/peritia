---
id: SPEC-0242
title: Read-only check-harness design, owner map and bounded slice queue for #135
status: implemented
priority: high
profile: feature
milestone: V2.34.0
task: TASK-267
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-24
updated_at: 2026-12-24
source_docs:
  - backlog/tasks/task-267 - architecture-read-only-check-harness-design-owner-map-and-bounded-slice-queue.md
  - https://github.com/ricardowendell/peritia/issues/135
  - https://github.com/ricardowendell/peritia/issues/106
  - scripts/lib/check-catalog.mjs
  - scripts/lib/evidence-adapter.mjs
  - scripts/lib/review-collector.mjs
  - src/adapters/evidence/git-observation.ts
  - src/adapters/evidence/filesystem-io.ts
  - src/adapters/evidence/store-io.ts
  - src/adapters/evidence/bundle-io.ts
  - src/capabilities/evidence/contract.ts
  - src/capabilities/evidence/review-gate.ts
  - src/capabilities/evidence/eligibility.ts
  - src/capabilities/evidence/semantic-projection.ts
  - docs/glossary.md
  - docs/analysis/architecture/ddd-ownership-interfaces-reconciliation.md
  - docs/pipeline.md
depends_on: []
blocks: []
files:
  - docs/specs/active/SPEC-0242-check-harness-design-and-owner-map.md
  - docs/analysis/architecture/check-harness-owner-map.md
  - docs/evals/check-harness-design.md
tests:
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-contract.mjs --spec docs/specs/active/SPEC-0242-check-harness-design-and-owner-map.md
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0242-check-harness-design-and-owner-map.md --base main
  - npm run --silent selftest
---

# SPEC-0242: Read-only check-harness design, owner map and bounded slice queue for #135

> **V2.34.0 `#135` read-only design/owner map (TASK-267).**
> Establish, from actual repository owners, the design, owner/gap map and
> confirmed bounded implementation queue for the deferred generic
> deterministic check-harness vertical slice tracked by `#135` (deferred from
> `#106`). Reuse `scripts/lib/check-catalog.mjs` as the canonical
> check-declaration source and accepted glossary vocabulary; keep `Obligation`
> confined to the spec-contract term; no new store, schema family, dependency,
> rules engine, CLI verb or contract version. Docs/evidence only: no
> implementation, approval or horizon change.

## Purpose

`#135` tracks the generic deterministic check-harness vertical slice deferred
from `#106`: declarative check definitions, deterministic check-plan
resolution, a bounded effect adapter observing/executing caller-authorized
descriptors, immutable execution facts and named predicate outcomes, obligation
to-predicate relevance, and gate evaluation returning
deny/incomplete/requires_approval/allow against independently observed current
subject facts with separately supplied caller authority. V2.33.0 delivered the
review collector, enforced review boundary, shared evidence contracts/typed
adapters, pure semantic projection/closure and assurance/review-ready
projections, and `scripts/lib/check-catalog.mjs` already declares the
repository's deterministic checks. Before any bounded slice is groomed, a
pinned read-only design/owner map must show exactly which owners already exist,
which `#135` responsibilities have no owner yet, where reuse is mandatory, and
which small slices can be implemented without duplicating owners or widening
the contract surface.

## User Outcome

A maintainer can read one pinned owner/design document and evidence page to
see every existing check-harness-relevant owner with exact paths, exports,
tests and authority boundaries; how each `#135` concept maps to accepted
glossary vocabulary without redefining it; the verified gap register between
current owners and `#135`'s scope; and a confirmed ordered queue of bounded
implementation slices with scope, non-goals, dependencies, expected declared
files, reuse targets and verification approach, ready for separate grooming and
human authorization.

## Scope

- The implementation MUST pin the read-only analysis to an exact current
  `main` base commit and record Node/TypeScript/tool versions plus the exact
  read-only commands/results used to inspect source, tests and docs; it MUST
  NOT run model/paid/network draws, run live check-harness/subject-check
  execution beyond the declared model-free repository gates in `tests:`, or
  change runtime behavior.
- The implementation MUST inventory, with exact paths, exports/entry points,
  tests and authority boundaries, at least these existing owners:
  `scripts/lib/check-catalog.mjs` (`PROFILES`, `EFFECT_CLASSES`,
  `TOOL_PREREQUISITES`, `CHECKS`, `argvFor`, `renderShellCommand`,
  `validateCatalog`, etc.); the evidence contract and typed adapters
  (`src/capabilities/evidence/contract.ts`, `scripts/lib/evidence-contract.mjs`,
  `scripts/lib/evidence-adapter.mjs` runcheck receipt bridge, and the typed
  adapter owners `src/adapters/evidence/git-observation.ts`,
  `filesystem-io.ts`, `store-io.ts`, `bundle-io.ts` behind the wrappers
  `scripts/lib/review-collector.mjs` and `scripts/lib/evidence-store-io.mjs`);
  the review collector and review boundary (`scripts/lib/review-collector.mjs`,
  `src/adapters/evidence/git-observation.ts`,
  `src/capabilities/evidence/review-gate.ts`, `scripts/lib/review-gate.mjs`,
  `scripts/lib/review-enforcement-e3.mjs`); eligibility/gate
  (`src/capabilities/evidence/eligibility.ts`); semantic projection
  (`src/capabilities/evidence/semantic-projection.ts`); store/bundle/context
  (`src/capabilities/evidence/store.ts`, `bundle.ts`, `context.ts`);
  assurance/review-ready projections (`assurance-projection.ts`,
  `review-ready.ts`); the spec contract (`src/capabilities/spec/contract.ts`,
  `scripts/lib/spec-contract.mjs`/`spec-contract.mjs`) for the `Obligation`
  term and spec/policy inputs; and the declared pipeline gates/catalog checks
  (`docs/pipeline.md`, `package.json`). For each owner it MUST state what it
  owns, what it explicitly does not own (for example `check-catalog.mjs`
  declares argv/profiles/effects and never executes checks), and its tests.
- The implementation MUST map every `#135` concept to accepted vocabulary in
  `docs/glossary.md` (`Subject`, `Observation`, `Predicate result`, `Evidence
  receipt`, `Producer`, `Producer provenance`, `Execution identity`, `Gate`,
  `Enforcement boundary`, `Effect class`, `Semantic support`,
  `AcceptanceCriterion`, `Obligation`, `ReviewPacket`/`ReviewGateDecision`
  where relevant) and MUST keep `Obligation` confined to the spec-contract
  term (acceptance criteria are not renamed obligations). It MUST NOT edit
  `docs/glossary.md`; any missing or loose concept is recorded as a finding for
  a separate human gate, not invented or silently redefined.
- The implementation MUST produce a verified gap register against `#135`'s
  full scope text (quoting the issue clauses as recorded here): (a) read
  project-owned check definitions and applicable approved obligations,
  separating declared availability, applicability, required status and
  authority, with unknown applicability not silently optional; (b) resolve a
  deterministic check plan from activity, policy, risk, diff and input
  dependencies, with unknown input closure conservatively using the full
  subject or fresh execution; (c) observe the current subject and relevant
  inputs through a bounded effect adapter preserving exact Git paths, explicit
  missing versus unreadable, symlink/submodule/ignored input policies,
  tool/config/environment identity and no hidden ambient dependency in pure
  code; (d) execute only caller-authorized descriptors (argv, cwd, timeout,
  output bound, explicit effect class, environment allowlist), with no
  implicit shell or remote command ingestion, distinguishing observation from
  sandbox guarantees, detecting relevant state mutation and re-observing, and
  using isolated workspaces only where required and available; (e) store
  immutable execution facts/artifact references, derive named predicate
  outcomes with a known oracle, preserve `unknown`/`error`/`skipped`/
  `not-applicable` separately, and reuse only when subject, policy, relevant
  inputs, tool/oracle identity and accepted evidence basis are compatible;
  (f) resolve obligation-to-predicate relevance with semantic support kept
  explicitly labeled and never treated as deterministic proof; (g) evaluate
  the gate against independently observed current subject facts with
  separately supplied caller authority, returning deny/incomplete/
  requires_approval/allow with reasons; (h) expose composable CLI JSON/text
  and stable exit semantics, keep assessment backwards compatible (exit 0
  means computed; enforcement explicitly returns nonzero unless allow), reuse
  review/evidence commands first and add no overlapping CLI verb without a
  real consumer; and (i) record the explicit non-goals/constraints: no generic
  rules engine, ontology platform, dynamic plugin discovery, second evidence
  kernel/store, schema family, new runtime dependency, paid/model/network
  draw, or change to existing collector/review-gate/evidence contracts without
  a concrete consumer and approved spec; reuse existing subject observation,
  evidence contracts, review collector and enforced review boundary. Each gap
  MUST cite the owner inspection that establishes it and MUST NOT invent
  capabilities or claim unverified behavior.
- The implementation MUST derive and confirm an ordered queue of bounded
  implementation slices (candidate `SPEC-0243+`) from the gap register and
  actual owner coupling. Each slice MUST state: slice id/title, addressed
  `#135` gap(s), precise scope and explicit non-goals, dependencies/ordering,
  expected declared files, reuse targets (existing owners it must call rather
  than duplicate), whether any new CLI verb/contract version/schema is needed
  (default: none in the first slice; any proposed addition requires a named
  concrete consumer and stays a separate human decision), and the model-free
  verification approach. The design MUST confirm or adjust the natural order
  (declarations/plan resolution first, then bounded observation/execution facts
  and predicate outcomes, then obligation mapping and gate/CLI surface) using
  coupling evidence, and MUST NOT implement, approve or dispatch any slice or
  change the horizon manifest.
- The implementation MUST create
  `docs/analysis/architecture/check-harness-owner-map.md` containing the
  pinned baseline, method/limits, owner inventory with authority boundaries,
  glossary mapping, gap register, confirmed slice queue and retained/deferred
  boundaries; it MUST create `docs/evals/check-harness-design.md` containing
  the exact pinned inputs, read-only commands/results/counts/citations,
  host/tool versions and honest limits.
- The implementation MUST NOT change code, tests, schemas, fixtures, prompts,
  glossary, ADRs, architecture normative docs, CI, package/lockfile,
  dependencies or historical records; only the three declared files may change
  and no network/model/paid draw is required by tests or gates.
- The implementation MUST update this spec's Results and `status: implemented`
  only after all declared gates pass in the worktree.

## Non-Goals

- No implementation, prototype, code/CLI/test/schema/fixture/dependency/
  package/lockfile/CI/policy/authority/glossary/ADR/architecture-normative/
  horizon-manifest change.
- No new store, schema family, rules engine, ontology platform, plugin
  discovery, CLI verb or contract version, and no `#135` closure or
  horizon-activation decision in this slice.
- No live check execution, network/model/paid draw or external state fetch; no
  approval or dispatch of any queued slice.

## Contract

### Required owner inventory and gap fields

For every inventoried owner: path(s), language/owner form, exported
entry points, existing tests and observed counts where applicable, what it owns,
what it explicitly does not own, and its trust/authority boundary. For every
`#135` gap: gap id, addressed scope bullet, current-state evidence with
`file:line` or command result, missing responsibility, severity/order
rationale, and the slice id that addresses it (or "deferred" with reason).

### Glossary mapping and `Obligation` rule

Map each `#135` concept to one accepted glossary term and keep the mapping
read-only. `Obligation` means the spec-contract obligation term only;
acceptance criteria are cited as `AcceptanceCriterion`. No glossary edit and
no new synonym; missing/loose terms are findings.

### Slice queue rules

Each queued slice is bounded to a coherent vertical step over existing owners,
names its reuse targets and constraints (no new store/dependency/schema
family/authority uplift; existing contracts/frozen artifacts preserved), and
states expected declared files. The first slice MUST NOT introduce a new
`peritia` CLI verb or contract version unless the design names a concrete
consumer and marks it a separate human decision. The queue MUST be derived
from verified gaps, not speculative refactors.

### Gates

`check-docs-assurance`, `check-catalog`, `check-evidence`, `spec-contract`,
`spec-check` on the declared diff and full `selftest` must pass; `git diff`
must show only the three declared files; the active horizon manifest must be
untouched. `check-evidence` scans only its declared coverage/discriminating/
matrix pages; `check-docs-assurance` exempts `docs/evals/**` and does not list
`docs/analysis/architecture/**` in `SCOPED_DOCS`, so neither new page is swept
by docs-assurance and they rest on the recorded presence/citation checks in
the evidence page and the declared gates.

## Open Questions

None.

## Accepted Risks

- The confirmed slice queue is a recommendation derived from a read-only
  inspection and may not be dispatched or implemented without separate
  grooming and human authorization; owner: @ricardowendell; scope: V2.34.0
  read-only design/owner map for #135.

## Prompt Notes

- Requirements: read-only pinned design/owner map for #135 with exact
  paths/exports/tests/authority boundaries for check-catalog, evidence
  contract/adapters, review collector/review boundary, eligibility/gate,
  semantic projection, store/bundle/context, assurance/review-ready
  projections, spec contract `Obligation` owner and declared pipeline gates;
  glossary mapping using accepted terms with `Obligation` confined to
  spec-contract and no glossary edit; verified gap register across #135 scope
  bullets; confirmed ordered bounded slice queue with scope/non-goals/
  dependencies/declared files/reuse targets/CLI-verb decision/verification;
  two new docs (analysis owner map + evidence page); no code/schema/fixture/
  policy/authority/glossary/horizon change and no live execution/network/model
  draw.
- Entities: `scripts/lib/check-catalog.mjs`, evidence contract/adapters (`src/adapters/evidence/*.ts`, wrappers, `evidence-adapter.mjs`),
  review collector/gate/enforcement, eligibility gate, semantic projection,
  store/bundle/context, assurance/review-ready projections, spec contract,
  glossary terms, #135 scope bullets, gap register, slice queue.
- Approach: pin baseline/versions; inspect owners/tests/exports with read-only
  commands; map glossary; derive verified gaps; confirm slice order from
  coupling; write analysis and evidence; run declared gates; update spec
  Results/status; commit locally.
- Structure: `docs/specs/active/SPEC-0242-check-harness-design-and-owner-map.md`,
  `docs/analysis/architecture/check-harness-owner-map.md`,
  `docs/evals/check-harness-design.md`.
- Operations: Step 1 pin baseline/versions; Step 2 owner inventory; Step 3
  glossary mapping; Step 4 gap register; Step 5 slice queue; Step 6 evidence
  page, gates, Results/status, local commit.
- Norms: model-free deterministic truthful citations/counts, explicit
  unknowns/limits, no unobserved claims, no glossary/schema/authority change,
  no implementation approval.
- Safeguards: only three declared files; never edit code/tests/schemas/
  fixtures/prompts/glossary/ADRs/architecture normative docs/CI/package/lock/
  horizon manifest; never implement or approve a slice; stop and report a
  blocker rather than bypassing constraints.
- Tests: docs-assurance, catalog, evidence, spec-contract, spec-check,
  selftest.

## Acceptance Criteria

1. `docs/analysis/architecture/check-harness-owner-map.md` pins the baseline
   and inventories the required existing owners with exact paths, exports,
   tests, ownership/not-owned boundaries and authority boundaries, verified
   against actual repository files.
2. The analysis maps every `#135` concept to accepted glossary vocabulary
   without editing `docs/glossary.md`, keeping `Obligation` confined to the
   spec-contract term and recording any missing/loose term as a finding.
3. The analysis contains a verified gap register covering every `#135` scope
   bullet and a confirmed ordered queue of bounded implementation slices with
   scope, non-goals, dependencies, expected declared files, reuse targets, the
   first-slice CLI-verb/contract-version decision and verification approach.
4. `docs/evals/check-harness-design.md` records pinned inputs,
   read-only commands/results/counts/citations, host/tool versions and honest
   limits (no live execution, network or model draw).
5. All declared gates pass in the worktree and only the three declared files
   change; no code/test/schema/fixture/dependency/package/CI/policy/authority/
   glossary/ADR/horizon-manifest change occurs.
6. This spec carries updated Results and `status: implemented`, and `spec-check`
   holds against the declared base.

## Results

Implemented on branch `pdlc/SPEC-0242-check-harness-design-and-owner-map` in an
isolated worktree at baseline `2530930da02ecebf7b09b928ad02ce7b377522b5`
(`merge-base HEAD main`). Only the three declared files change:

- `docs/analysis/architecture/check-harness-owner-map.md` (new): pinned
  baseline/method/limits; owner inventory for the check catalog, evidence
  contract/adapters, review boundary, eligibility, semantic projection,
  store/bundle/context, assurance/review-ready projections, spec contract and
  pipeline gates with exact paths, exports, tests, owned/not-owned and
  authority boundaries; glossary mapping with findings `F-1`–`F-6` (glossary
  not edited; `Obligation` kept to the spec-contract term); verified gap
  register `GAP-1`–`GAP-9` covering every `#135` clause (a)–(i) with `file:line`
  evidence; confirmed ordered slice queue `S1`–`S4` (plan resolution → bounded
  observation/execution facts → obligation relevance → gate/CLI surface) with
  the first-slice decision: **no new `peritia` CLI verb and no contract version
  bump**.
- `docs/evals/check-harness-design.md` (new): pinned inputs and SHA-256 digests,
  host/tool versions (Node `v24.22.3`, npm `11.19.1`, git `2.56.1`, tsc
  `7.0.2`, Darwin `27.2.0` arm64 / macOS `27.2.1`), exact read-only commands
  and observed results/counts/line citations, glossary anchors, static test
  inventory (28 files, 27,108 lines, 312 tests), the declared gate list and
  honest limits (no live check execution beyond the gates; no network or model
  draw; snapshot drift).
- `docs/specs/active/SPEC-0242-check-harness-design-and-owner-map.md`: this
  Results section and `status: implemented`.

Declared gates (model-free, run in the worktree; exact observed results):

- `node scripts/check-docs-assurance.mjs` — exit `0`: `ok docs assurance — 7
  documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not
  fetched); 0 errors, 0 warnings`.
- `node scripts/check-catalog.mjs` — exit `0`: `ok check catalog — 20 checks, 4
  profiles, 8 intentional differences; 0 errors, 0 warnings`.
- `node scripts/check-evidence.mjs` — exit `0`: `6 documents, 0 errors, 0
  warnings`.
- `node scripts/spec-contract.mjs --spec docs/specs/active/SPEC-0242-check-harness-design-and-owner-map.md`
  — exit `0`: `SpecReadiness SPEC-0242: READY`, `no findings`.
- `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0242-check-harness-design-and-owner-map.md --base main`
  — exit `0` with `ok ... — contract holds` after the local commit (the
  three-dot `main...HEAD` diff then matches the declared `files:` exactly).
- `npm run --silent selftest` — exit `0`: 6 `node:test` summary blocks
  (575 + 988 + 90 + 7 + 4 + 33 = 1,697 tests, 0 failures), plus the repo's
  model-free bootstrap/staleness/rust-luminary/sensor-parity scripts.

No code, test, schema, fixture, dependency, lockfile, CI, policy, glossary,
ADR, architecture normative doc or horizon manifest changed;
`docs/milestones/V2.34.0.md` is untouched. No behavioural eval, model draw,
network call or paid draw ran. `TASK-267` is not marked Done and this spec is
not moved out of `docs/specs/active/`; the branch is local and was never
pushed. The owner map's slice queue is **Proposed** only and grants no approval
to implement a slice.
