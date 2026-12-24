---
id: SPEC-0233
title: Read-only Tier 2 strict-TypeScript contract and parity audit
status: implemented
priority: high
profile: feature
milestone: V2.33.0
task: TASK-258
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-24
updated_at: 2026-12-24
source_docs:
  - backlog/tasks/task-258 - architecture-read-only-Tier-2-strict-TypeScript-contract-and-parity-audit.md
  - https://github.com/ricardowendell/peritia/issues/106
  - https://github.com/ricardowendell/peritia/issues/121
  - docs/decisions/ADR-0016-strict-typescript-target-for-maintained-runtime.md
  - docs/decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md
  - docs/analysis/architecture/contract-semantic-refresh.md
  - docs/analysis/architecture/typescript-target-proposal.md
  - docs/analysis/architecture/typescript-migration-rules.md
  - docs/architecture.md
  - docs/pipeline.md
  - scripts/lib/evidence-contract-typed.test.mjs
  - scripts/lib/implementation-schema-parity.test.mjs
  - scripts/lib/review-schema-parity.test.mjs
depends_on: []
blocks: []
files:
  - docs/specs/active/SPEC-0233-tier-2-strict-typescript-contract-parity-audit.md
  - docs/analysis/architecture/tier-2-contract-parity-audit.md
  - docs/evals/tier-2-contract-parity-audit.md
tests:
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-contract.mjs --spec docs/specs/active/SPEC-0233-tier-2-strict-typescript-contract-parity-audit.md
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0233-tier-2-strict-typescript-contract-parity-audit.md --base HEAD~1
  - npm run --silent selftest
---

# SPEC-0233: Read-only Tier 2 strict-TypeScript contract and parity audit

> **V2.33.0 read-only audit under `ADR-0016`/`ADR-0017` for `#106`.**
> Audit every Tier 2 contract family from the ADR-0017 narrowed policy against
> actual current repository state: owner form (strict TS vs legacy `.mjs`),
> documented runtime contract/exported types, parity/golden/negative tests and
> fixtures, frozen/authority boundaries and remaining gaps. Produce a verified
> gap register and bounded slice queue (confirming or adjusting the default
> `DecisionFrontier` -> `DomainProjection` -> `DecisionContract`/replay order).
> Docs/evidence only: no code, schema, dependency, policy, authority or
> historical artifact change.

## Purpose

`#106` remains open for remaining strict-TypeScript/runtime-contract work under
the accepted `ADR-0016` target and `ADR-0017` narrowed schema policy. The
2026-12-23 matrix in `contract-semantic-refresh.md` is a historical proposal
snapshot; many families have since been delivered while others remain legacy
`.mjs` or may have documentation/parity gaps. Before grooming bounded migration
slices and closing `#106`, a pinned read-only audit must establish exactly
which Tier 2 families already satisfy the policy (documented strict-TS/runtime
contract + exported types + passing parity/golden vectors), which have real
gaps, and in what order/dependency grouping the remaining bounded slices
should be delivered. No new formal JSON Schema is authorized by this audit.

## User Outcome

A maintainer can read one pinned audit and evidence page to see every ADR-0017
Tier 2 family, plus the separate F3 exception `ReviewGateDecision` examined as
a runtime-only contract, with its actual owner/type/test status and exact
paths/counts, each concrete gap, and the recommended bounded queue of remaining
slices with dependencies and expected declared files. `#106` closure review can
cite the audit plus delivered slices instead of re-inspecting the repository.

## Scope

- The implementation MUST pin this read-only audit to an exact current `main`
  base commit and record Node/TypeScript/tool versions and the exact observed
  commands/results used to inspect source, tests and fixtures; it MUST NOT run
  paid/model/network draws or mutate repository/runtime behavior.
- The audit MUST enumerate every ADR-0017 Tier 2 family: `F5
  ExperimentContract`, `F6 CapabilityProfile/resolver/discovery/first-run`,
  `F7 activation backup/receipt/journal/lock`, `F8 SpecContract/readiness`,
  `F10 DecisionFrontier`, `F11 DomainProjection`, `F12
  DecisionContract`/`CorrectionProposal`/read-only replay, `F17 Evidence
  store/query/context`, `F18 Assurance/review-ready projections`, `F19
  Validation-layer/canonical identity`, `F20d tdd-signature`. In addition it
  MUST examine `ReviewGateDecision` as the ADR-0017 F3 exception retained as a
  runtime-only strict-TS/runtime contract, not as a Tier 2 family; its lack of
  a formal JSON Schema is not itself a gap. Tier 1/Tier 3 families are
  recorded only as context, not re-audited as gaps, and live external GitHub
  issue state is not fetched or claimed (only repository-recorded `#106`
  references are inputs).
- For each audited family the analysis MUST record: family id/name; actual
  artifact/owner paths and current language/type owner form (strict TS owner,
  strict TS re-exported through legacy wrapper, or legacy `.mjs`); published
  schema/version status; documented strict-TS/runtime contract and exported
  types status; parity/golden/negative/compatibility test paths, test names and
  observed counts/cases; fixture paths/hash or immutability status where
  applicable; authority/trust boundary and historical exception; and an explicit
  disposition `satisfied` or `gap` (closed set; any unverified item is `gap`
  with its reason/citation attempt) and the exact missing evidence for a gap.
- The analysis MUST verify claims against actual files and executed read-only
  commands/tests rather than copying the historical matrix; where the matrix
  is stale, record the current observed state with exact `file:line`/test
  citations and state what changed. It MUST NOT invent citations, counts,
  test names, gaps or conformance claims; unverified items stay explicit
  `unknown`/`gap` with the reason.
- The audit MUST produce a prioritized gap register and bounded slice queue for
  every `gap` family. It MUST confirm or adjust the default order
  `DecisionFrontier` -> `DomainProjection` -> `DecisionContract`/
  `CorrectionProposal`/read-only replay, explicitly checking shared legacy
  dependencies (for example `decision-integrity.mjs`, canonical/digest helpers
  and `evidence-contract` wrappers), coupling/risk and whether any non-legacy
  Tier 2 family (`F5`, `F6`, `F7`, `F8`, `F17`, `F18`, `F19`, `F20d`) needs a
  documentation/parity slice beyond the three legacy families. Each
  recommended slice MUST state its precise scope, dependencies, expected
  declared files and frozen-artifact/authority constraints; the audit MUST NOT
  implement or approve any slice.
- The audit MUST reaffirm the ADR-0017 policy boundary: Tier 2 families target
  documented strict-TS/runtime contracts with parity/golden vectors and
  exported types; no new formal JSON Schema is added without a concrete
  consumer; `ReviewGateDecision` stays runtime-contract-only unless a concrete
  consumer justifies a schema (its status is explained by this ADR-0017 F3
  exception, not by the Tier 2 policy); `#108` schema-tooling no-adopt remains;
  structural, semantic, contextual and policy validation layers stay separate;
  existing v1 schemas and frozen fixtures stay byte-identical with no silent
  rehash; no generated types/build step, new runtime dependency, second
  kernel/store/graph engine, CLI/verb, schema family or blanket `.mjs`
  conversion is introduced. The audit MUST report per-family layer separation
  and v1/frozen-fixture preservation or explicitly confirm them.
- The implementation MUST create
  `docs/analysis/architecture/tier-2-contract-parity-audit.md` containing the
  pinned baseline, method/limits, per-family audit table/cards, gap register,
  recommended slice queue/order with dependencies and declared-file outlines,
  and explicit retained/deferred boundaries; it MUST create
  `docs/evals/tier-2-contract-parity-audit.md` containing exact pinned inputs,
  commands/results/counts, test/fixture observations, host/tool versions and
  honest limits.
- The implementation MUST NOT change code, tests, schemas, fixtures, prompts,
  glossary, ADRs, architecture normative docs, CI, package/lockfile,
  dependencies or historical records; only the three declared docs/spec files
  may change and no network/model/paid draw is required by tests or gates.
- The implementation MUST update this spec's Results and `status: implemented`
  only after all declared gates pass in the worktree.

## Non-Goals

- No runtime/type/contract/schema/fixture/test/CLI/store/graph/dependency/
  package/lock/CI/policy/authority/glossary/ADR/architecture change.
- No strict-TS migration, wrapper retirement, new formal JSON Schema, schema
  tooling adoption, generated types/build step or auto-fix.
- No `#106` or horizon closure decision in this slice; it audits and
  recommends bounded slices for separate grooming/human gates.
- No live external consumer, PDLC `#99` execution, APSD repository change,
  paid/model/network draw or release/tag/publication claim.

## Contract

### Audit inputs and baseline

Inputs: `ADR-0016`, accepted `ADR-0017` narrowed policy, the historical
`docs/analysis/architecture/contract-semantic-refresh.md` matrix (§4), the
`typescript-target-proposal.md` migration inventory, current repository source/
tests/fixtures/evidence docs and repository-recorded `#106` references (live
external GitHub issue state is not fetched and stays unverified). The audit
baseline is the observed `main` commit at implementation time; the evidence
page records that commit, Node/TypeScript and gate/test commands actually run.

### Required audited families and output table columns

Audited families: `F5 ExperimentContract`; `F6 CapabilityProfile/resolver/
discovery/first-run`; `F7 activation backup/receipt/journal/lock`; `F8
SpecContract/readiness`; `F10 DecisionFrontier`; `F11 DomainProjection`; `F12
DecisionContract`/`CorrectionProposal`/read-only replay; `F17 Evidence store/
query/context`; `F18 Assurance/review-ready projections`; `F19 Validation-
layer/canonical identity`; `F20d tdd-signature`; and runtime-only
`ReviewGateDecision`. Columns/fields per family: actual owner/artifact path
and language form; schema/version status; documented runtime contract and
exported types status; parity/golden/negative/compatibility test evidence and
counts; fixture/immutability status; authority/history boundary; disposition
(`satisfied` or `gap`); gap detail; recommended bounded slice/order (if any).

### Gap register and slice queue rules

Each `gap` MUST map to one bounded recommended slice (or explicitly no slice
if pure documentation/evidence follow-up) with: family ids, scope, explicit
non-goals, dependencies, likely declared files, frozen artifacts must not
change and expected verification approach. The default order
`DecisionFrontier` -> `DomainProjection` -> `DecisionContract`/
`CorrectionProposal`/read-only replay` MUST be confirmed or changed with
evidence from coupling/import inspection and shared legacy helpers (`decision-
integrity.mjs` and canonical/digest helpers); the queue MUST state whether any
helper must migrate with its consumer. Satisfied families MUST NOT receive
speculative slices.

## Open Questions

None.

## Accepted Risks

None.

## Prompt Notes

- Requirements: read-only pinned audit of every ADR-0017 Tier 2 family and the
  separate F3 exception ReviewGateDecision (runtime-only contract, not a Tier 2
  family) against actual repository state; per-family owner form, schema/
  version, documented strict-TS/runtime contract/exported types, parity/golden/
  negative tests and counts, fixtures/immutability, authority/history boundary,
  closed disposition satisfied/gap (unverified stays gap with reason), verified
  citations; gap register and bounded slice queue confirming or adjusting
  default DecisionFrontier -> DomainProjection -> DecisionContract/replay while
  checking shared legacy helpers and non-legacy Tier 2 families including F8;
  reaffirm ADR-0017 Tier 2 policy/no new formal schema without concrete
  consumer/ReviewGateDecision runtime-only/no generated types/dependency/
  behavior/layer separation (structural/semantic/contextual/policy)/v1 schemas
  and frozen fixtures byte-identical no silent rehash; no live GitHub state
  fetch; docs/evidence only; no #106/horizon closure decision in this slice.
- Entities: ADR-0016/ADR-0017, historical contract-semantic-refresh matrix,
  typescript-target-proposal inventory, Tier 2 families F5/F6/F7/F8/F10/F11/
  F12/F17/F18/F19/F20d and ReviewGateDecision, actual owners/tests/fixtures,
  gap register, slice queue/dependencies/declared-file outlines.
- Approach: inspect source/tests/docs/fixtures with pinned baseline; run
  read-only grep/file/test commands (no code edits) to verify counts/citations;
  compare against historical matrix; record current status; derive gap
  register and recommended slices with dependencies/coupling evidence; write
  analysis/evidence; update spec Results/status after gates; commit locally.
- Structure: `docs/specs/active/SPEC-0233-tier-2-strict-typescript-contract-parity-audit.md`,
  `docs/analysis/architecture/tier-2-contract-parity-audit.md`,
  `docs/evals/tier-2-contract-parity-audit.md`.
- Operations: Step 1 pin baseline/versions and gather inputs; Step 2 inspect
  each family's owner/tests/fixtures and verify historical matrix differences;
  Step 3 classify satisfied/gap, build gap register and queue/coupling/deps;
  Step 4 write evidence with exact commands/results/counts/limits; Step 5 run
  gates, update spec Results/status, commit locally.
- Norms: Model-free, deterministic, truthful citations/counts, explicit
  unknowns/limits, no unobserved claims, no code/schema/fixture/behavior/
  policy/authority change, no paid/model/network draw.
- Safeguards: Only three declared files; never edit code/tests/schemas/
  fixtures/prompts/glossary/ADR/architecture normative docs/CI/package/lock;
  never implement or approve a migration slice or close #106/horizon; stop and
  report a blocker rather than bypassing constraints.
- Tests: docs-assurance, catalog, evidence, spec-contract, spec-check,
  selftest; exact read-only audit commands recorded in evidence.

## Acceptance Criteria

1. `docs/analysis/architecture/tier-2-contract-parity-audit.md` pins the
   baseline and audits every required Tier 2 family plus runtime-only
   `ReviewGateDecision` against actual repository owners, documented
   contracts/types, parity/golden/negative tests and fixtures with exact
   verified citations, dispositions and no invented/overclaimed status.
2. The audit contains a prioritized gap register and bounded slice queue with
   scope, dependencies, declared-file outlines and coupling/helper evidence;
   it confirms or adjusts the default `DecisionFrontier` -> `DomainProjection`
   -> `DecisionContract`/replay order, gives no speculative slice for satisfied
   families, and reasserts ADR-0017 Tier 2/no-new-schema/ReviewGateDecision
   runtime-only constraints without implementing anything.
3. `docs/evals/tier-2-contract-parity-audit.md` records exact pinned baseline,
   host/tool versions, read-only commands/results/counts, test/fixture
   observations and honest limits; docs/evidence/spec gates pass.
4. Only the three declared docs/spec files change; no code/test/schema/
   fixture/prompt/glossary/ADR/architecture normative/CI/package/lock/policy/
   authority/history change and no paid/model/network draw occurs.
5. This spec carries updated Results and `status: implemented`, spec-check
   holds, and `#106` remains open for separately groomed slices.

## Results

Implemented the read-only Tier 2 strict-TypeScript contract/parity audit in
exactly the three declared docs/spec files; no code, test, schema, fixture,
prompt, glossary, ADR, architecture normative doc, CI, package/lockfile,
dependency, policy, authority or historical record changed. No network, live
GitHub fetch, paid or model draw was run.

- **Pinned baseline and evidence:** `docs/analysis/architecture/tier-2-contract-parity-audit.md`
  pins `dd40e1234e84b667d1769042b1d7e46108118510` (branch
  `pdlc/SPEC-0233-tier-2-strict-typescript-contract-parity-audit`) and audits
  every ADR-0017 Tier 2 family (`F5`, `F6`, `F7`, `F8`, `F10`, `F11`, `F12`,
  `F17`, `F18`, `F19`, `F20d`) plus the separate F3 runtime-only
  `ReviewGateDecision` exception with owner/language form, schema/version,
  documented contract/exported types, verified test paths/names/counts,
  fixtures/immutability and authority/history boundaries. It records the stale
  historical matrix corrections (2 → 7 schemas, 54 → 60 `src/**/*.ts`, F8
  legacy `.mjs` → strict-TS owner behind 21-line wrapper, SPEC-0229/0230
  schema additions, SPEC-0231 semantic projection/fixture, count changes), and
  `docs/evals/tier-2-contract-parity-audit.md` records exact pinned
  inputs/commands/results/counts, test/fixture hashes and limits.
- **Dispositions and gaps:** `satisfied` — F5 ExperimentContract, F7 activation
  state, and the F3 runtime-only `ReviewGateDecision` exception (no schema is
  not a gap). `gap` with exact missing evidence — F8 (no exported TS types;
  stale `docs/evals/spec-contracts.md` owner/test-count lines), F10/F11/F12
  (legacy `.mjs` owners; F11 coupled to `decision-integrity.mjs` glossary
  helpers; F12 internal replay/contract coupling + duplicate canonical/digest),
  F6/F17/F18 (missing frozen golden vectors for profile/resolver/discovery/
  first-run, store/query/context, and assurance projection), F19 (no
  cross-family canonical/digest parity vector set; duplicated helpers), F20d
  (no dedicated current runtime-contract page; optional frozen golden
  parity-strengthening addition). Satisfied families receive no speculative
  slice.
- **Gap register and bounded queue:** prioritized P1–P9 gap register and slices
  S1–S9 with scope, non-goals, dependencies, likely declared files, frozen-
  artifact/authority constraints and verification approach; default order
  **DecisionFrontier (F10) → DomainProjection (F11) → DecisionContract/
  CorrectionProposal/replay (F12) is confirmed** on coupling/import evidence
  (`decision-frontier.mjs` imports typed-evidence `canonical`; `domain-projection.mjs`
  imports `decision-integrity.mjs` glossary helpers and kernel parser, so the
  helper must migrate with the consumer; `decision-replay.mjs` imports
  `decision-contract.mjs`; F12 is the largest coupled surface). Non-legacy
  docs/parity slices S4–S9 are queued separately and implement nothing.
- **Policy boundary reaffirmed:** ADR-0017 Tier 2 documented strict-TS/runtime
  contracts with parity/golden vectors and exported types; no new formal JSON
  Schema without a concrete consumer; `ReviewGateDecision` runtime-only by F3
  exception; `#108` schema-tooling no-adopt; structural/semantic/contextual/
  policy layers separate; v1 schemas and frozen fixtures byte-identical with no
  silent rehash; no generated types/build/dependency/second kernel/store/graph/
  CLI/schema family/blanket `.mjs` change. `#106` remains open for separately
  groomed slices; no closure decision is made here.
- **Gates observed in the worktree (all green):** `node scripts/check-docs-assurance.mjs`
  exit 0 (7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links
  advisory, 0 errors/0 warnings); `node scripts/check-catalog.mjs` exit 0
  (20 checks, 4 profiles, 8 intentional differences); `node
  scripts/check-evidence.mjs` exit 0 (6 documents, 0 errors/0 warnings,
  detector `cf2e2e319d975a5b`); `node scripts/spec-contract.mjs --spec
  docs/specs/active/SPEC-0233-tier-2-strict-typescript-contract-parity-audit.md`
  exit 0 (criteria 5, obligations 20, no findings); `npm run --silent selftest`
  exit 0 (137 cases/135 runnable/2 manual, 575 eval-lab, 913 lib, 90 bootstrap,
  7 staleness, 4 rust, 20 typed, sensor parity 2/2); `node
  scripts/spec-check.mjs --spec docs/specs/active/SPEC-0233-tier-2-strict-typescript-contract-parity-audit.md
  --base dd40e12` contract holds after the local commit. Additional model-free
  observations recorded in evidence: targeted family suites all pass (F5 11,
  F6 48, F7 68, F8 25, F10 5, F11 5, F12 57, F17 81, F18 39, F19 group 27,
  F20d 11, F3 25 + 2 typed, F4 14 + 2 typed); `tsc --noEmit` exit 0;
  `npm run --silent boundaries` exit 0 (188 modules, 600 dependencies, 0
  violations); offline `npm ci --offline` exit 0 with `package-lock.json`
  unchanged.
