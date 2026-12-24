---
id: SPEC-0238
title: Cross-family canonical and digest parity vectors with validation-layer evidence
status: implemented
priority: high
profile: feature
milestone: V2.33.0
task: TASK-263
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-24
updated_at: 2026-12-24
source_docs:
  - backlog/tasks/task-263 - architecture-cross-family-canonical-and-digest-parity-vectors-with-validation-layer-evidence.md
  - https://github.com/ricardowendell/peritia/issues/106
  - docs/analysis/architecture/tier-2-contract-parity-audit.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - docs/decisions/ADR-0017-tiered-contract-schema-and-strict-type-policy.md
  - docs/architecture.md
  - docs/analysis/evidence/relevance-lineage.md
  - docs/analysis/evidence/enforcement-boundary.md
  - src/capabilities/evidence/contract.ts
  - scripts/lib/evidence-contract.mjs
  - scripts/lib/decision-contract.mjs
  - scripts/lib/correction-proposal.mjs
  - scripts/lib/decision-frontier.mjs
  - src/capabilities/spec/contract.ts
  - src/capabilities/exploration/experiment-contract.ts
  - scripts/lib/domain-projection.mjs
  - scripts/lib/evidence-adapter.mjs
  - scripts/lib/evals/cache.mjs
  - src/capabilities/profiles/resolver.ts
  - src/capabilities/evidence/bundle.ts
  - src/capabilities/evidence/store.ts
  - src/adapters/evidence/store-io.ts
depends_on: []
blocks: []
files:
  - docs/specs/active/SPEC-0238-cross-family-canonical-digest-parity-vectors-and-validation-layer-evidence.md
  - scripts/lib/fixtures/canonical-digest-parity.json
  - scripts/lib/canonical-digest-parity.test.mjs
  - docs/analysis/architecture/validation-layer-canonical-parity.md
  - docs/evals/canonical-digest-parity.md
tests:
  - node --test scripts/lib/canonical-digest-parity.test.mjs
  - node --test scripts/lib/evidence-contract.test.mjs
  - node --test scripts/lib/decision-contract.test.mjs
  - node --test scripts/lib/correction-proposal.test.mjs
  - node --test scripts/lib/decision-frontier.test.mjs
  - node --test scripts/lib/domain-projection.test.mjs
  - node --test scripts/lib/spec-contract.test.mjs
  - node --test scripts/lib/experiment-contract.test.mjs
  - node --test scripts/lib/profile-resolver.test.mjs
  - node --test scripts/lib/evidence-bundle.test.mjs
  - node --test scripts/lib/evidence-store.test.mjs
  - node --test scripts/lib/evidence-store-io.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npm run --silent typecheck
  - npm run --silent lint:code
  - npm run --silent boundaries
  - npm run --silent release:check
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - npm run --silent selftest
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0238-cross-family-canonical-digest-parity-vectors-and-validation-layer-evidence.md --base HEAD~1
---

# SPEC-0238: Cross-family canonical and digest parity vectors with validation-layer evidence

> **V2.33.0 Tier 2 gap slice S5 under `ADR-0017` from `SPEC-0233`.**
> Add a model-free cross-family canonical JSON/SHA-256 parity vector fixture and
> test over existing family-local implementations (strict TS and legacy
> wrappers) plus an analysis/evidence page documenting structural, semantic,
> contextual/trust and policy/authority layer ownership and the non-extraction
> boundary. No production helper/kernel/module/behavior/schema/dependency
> change.

## Purpose

`SPEC-0233` recorded `F19 Validation-layer/canonical identity` as gap P5/S5:
validation layers and canonical/digest helpers are owned across families
(`evidence` typed `canonical`, `decision-contract`/`correction-proposal`
family-local digest helpers, `decision-frontier`, `domain-projection`,
`spec-contract` and evidence adapters) with duplicated helpers and no
cross-family canonical/digest parity vector fixture; the only active
contract-parity test fixture with golden canonical vectors is the 17 vectors in
`contracts/evidence/fixtures/schema-parity.json` (the SPEC-0178
`schema-tooling-fixtures.json` is historical tooling-evaluation evidence and is
not rewritten). This docs/parity slice pins cross-family canonical-helper
agreement and input-selection/framing differences (raw UTF-8 text vs canonical
JSON; no per-family domain tag) without changing or extracting helpers.

## User Outcome

Maintainers get one frozen vector fixture/test proving exact canonical JSON/
SHA-256 agreement, input-selection/framing differences and no per-family domain
tag across existing family implementations (strict TS and legacy paths) and one layer-ownership evidence
page explaining structural, cross-field semantic, contextual/trust and
policy/authority boundaries plus why no shared canonical kernel is extracted
now. No behavior, helper, schema, dependency or authority changes.

## Scope

- The implementation MUST add frozen model-free fixture
  `scripts/lib/fixtures/canonical-digest-parity.json` containing deterministic
  synthetic vectors that pin: canonical JSON serialization (key ordering,
  arrays, null/bool/number/string escaping/Unicode, nested objects) and
  SHA-256 hex outputs across the existing `canonical` helper (typed evidence
  owner and `scripts/lib/evidence-contract.mjs` wrapper) and public family
  digest outputs from at least `decision-contract.mjs` (`digestOf`/
  `questionDigest`/`questionFor`), `correction-proposal.mjs` (`contextDigest`),
  `decision-frontier.mjs` (`applyFrontierToReadiness` `frontier.digest` over the
  supplied frontier plus validator/projection outputs),
  `spec-contract.mjs` (`projectSpecContract` raw `spec.digest` and
  `evaluateSpecReadiness` canonical `contract_digest`), and
  `domain-projection.mjs` raw-text `source_digest`/projection outputs with
  exact input-selection/framing differences (raw UTF-8 text vs canonical JSON
  and selected fields) documented and exact expected values captured from
  current implementation; no per-family domain tag exists; no existing
  fixture/vector is rewritten.
- The implementation MUST add `scripts/lib/canonical-digest-parity.test.mjs`
  (model-free) that loads the fixture, asserts fixture schema/version/case
  count and SHA-256, verifies every expected canonical/digest result through
  both typed and compatibility paths where applicable, asserts determinism/
  key-order stability/no input mutation, cross-family shared canonical-helper
  agreement where canonical JSON is used, raw-text vs canonical-JSON framing
differences on controlled inputs, and explicitly records that no per-family
domain tag exists; it fails closed on fixture
  drift/mutation; it MUST use existing modules/temp-only state and no casts/
  `any`/non-null/forbidden tokens, dependency, network or model draw.
- The implementation MUST create
  `docs/analysis/architecture/validation-layer-canonical-parity.md` recording
  the actual validation-layer ownership (structural, cross-field semantic,
  contextual/trust, policy/authority) with exact module/file citations; an
  inventory covering all inspected canonical/digest owners (`evidence`
  contract/canonical, `decision-contract`, `correction-proposal`,
  `decision-frontier`, `domain-projection` raw-text digest,
  `experiment-contract`, `evidence-adapter`, `evals/cache`, profiles resolver,
  evidence bundle/store/store-io, `spec-contract`) distinguishing
  fixture-covered families from documented-only owners; each family's
  canonical/digest algorithm, input selection/framing and duplication, with
  explicit statement that no per-family domain tag exists; the parity vector
  coverage; and the explicit
  non-extraction boundary: no shared canonical library/kernel/package, schema
  engine, policy DSL, generic abstraction, forced version-field uniformity or
  behavior/signature change is authorized by this slice; align the
  non-extraction boundary with ADR-0008 admission criteria (at least two real
  consumers or removal of a boundary violation, named public interface,
  behavior/parity and purity tests, recorded ownership) and require an approved
  spec before any extraction.
- The implementation MUST create `docs/evals/canonical-digest-parity.md` with
  pinned baseline/commit, host/tool versions, exact model-free commands/
  results/counts, fixture path/SHA-256/case matrix, cross-family parity and
  input-selection/framing observations (no per-family domain tag), existing focused test counts and honest limits
  (synthetic vectors only; no external consumer, schema-tooling adoption,
  kernel extraction, network/model/paid draw or runtime behavior change).
- The implementation MUST NOT change production source/helpers/wrappers/CLIs/
  schemas/existing fixtures/vectors/prompts/history/glossary/ADRs/policy/
  authority/package/lockfile/CI or dependencies; only the five declared files
  may change, and only the new declared fixture/test/docs plus spec
  Results/status; no contract fixture
  count change occurs (fixture lives under `scripts/lib/fixtures`).
- The implementation MUST update this spec's Results and `status: implemented`
  only after all declared gates pass in the worktree.

## Non-Goals

- No shared canonical library/kernel/package extraction, module/helper/
  signature/behavior/output/digest change, generic schema engine/policy DSL,
  forced version-field uniformity, new formal schema/schema-tooling/dependency/
  generated types/build step, fixture/historical rewrite, new CLI/store/graph/
  kernel, authority/policy change or paid/model/network draw.

## Contract

### Fixture and parity test

Fixture schema identifies family vectors and expected canonical/SHA-256 values,
fixture SHA-256 is pinned in the test, and each vector states its family,
input, expected output and input selection/framing (no per-family domain tag). The test imports existing families
(no production changes), asserts exact deep-equal canonical JSON/SHA-256,
input-selection framing differences with no domain tag, wrapper/typed agreement
where both exist, no mutation and determinism, and is non-vacuous: a temp-only negative control copies the fixture, mutates one expected canonical/digest/case count/schema version, and asserts the parity comparison fails (beyond the file-SHA-256 freeze check); inputs are deep-compared before/after. The test records no per-family domain tag exists and asserts raw-text vs canonical-JSON input-selection framing differences on controlled inputs. The layer analysis
cites actual owners/layers and explicitly refuses kernel extraction.

## Open Questions

None.

## Accepted Risks

None.

## Prompt Notes

- Requirements: add cross-family canonical/digest parity fixture + model-free
  test + validation-layer analysis + evidence page over existing strict-TS and
  legacy helpers (evidence canonical, decision-contract digest helpers,
  correction-proposal contextDigest, decision-frontier/spec-contract digests,
  domain-projection raw-text source_digest and wider documented-only owner
  inventory);
  pin fixture SHA-256/case count, canonical agreement/raw-text-vs-canonical framing differences (no per-family
  domain tag)/determinism/non-mutation; document four layer ownership and non-extraction
  boundary; five declared files, no production/helper/schema/dependency/
  behavior/authority change, no paid/model/network draw.
- Entities: canonical JSON key order/arrays/scalars/Unicode; SHA-256 hex;
  evidence-contract canonical; decision-contract digestOf/questionDigest/
  questionFor; correction-proposal contextDigest; decision-frontier/spec
  contract digests; domain-projection raw-text source_digest and documented-only
  owner inventory; structural/semantic/contextual/policy layers; input
  selection/framing differences and no per-family domain tag; non-extraction
  boundary aligned to ADR-0008 admission criteria.
- Approach: capture current family outputs; create fixture/test; write layer
  analysis and evidence with exact commands/counts/limits; run gates; update
  Results/status; commit locally.
- Structure: spec, fixture, test, analysis page, evidence page.
- Operations: Step 1 baseline/current outputs; Step 2 fixture/test; Step 3
  analysis/evidence; Step 4 gates; Step 5 Results/status/local commit.
- Norms: Model-free deterministic truthful counts/hashes/citations, no casts/
  any/forbidden tokens, no production changes/history rewrite, honest limits.
- Safeguards: Only five declared files; never change production helpers/
  wrappers/schemas/existing fixtures/policy/authority; stop/report blocker rather than
  bypass.
- Tests: new parity test, focused evidence/decision/domain/spec existing
  suites, full lib/selftest, typecheck, lint:code, boundaries, release:check,
  docs/catalog/evidence/skills, spec-check.

## Acceptance Criteria

1. `scripts/lib/fixtures/canonical-digest-parity.json` and
   `scripts/lib/canonical-digest-parity.test.mjs` pin deterministic cross-
   family canonical JSON/SHA-256 agreement, raw-text-vs-canonical framing
   differences with no per-family domain tag, wrapper/typed parity, fixture
   SHA-256/case count, determinism and non-mutation, explicit temp-only
   negative control failing parity comparison, and input deep-compare.
2. `docs/analysis/architecture/validation-layer-canonical-parity.md` documents
   actual four-layer ownership/duplication/framing (no per-family domain tag)
   with citations and explicit non-extraction boundary.
3. `docs/evals/canonical-digest-parity.md` records exact baseline/commands/
   results/counts/fixture hash/matrix/limits; all declared gates pass.
4. Only the five declared files change; existing fixtures/vectors/history are
   not rewritten (only the declared new fixture is added); no production/
   helper/schema/dependency/behavior/authority/policy/paid/model/network change.
5. This spec carries updated Results and `status: implemented`, spec-check
   holds, and no action/claim closes `#106` (repository-recorded references and
   remaining slices remain open).

## Results

Implemented for `V2.33.0` (`TASK-263`, issue `#106`) as the `F19
Validation-layer/canonical identity` P5/S5 docs/parity slice. Exact model-free
commands, host/tool versions, counts, fixture SHA-256/case matrix and limits are
in [`docs/evals/canonical-digest-parity.md`](../../evals/canonical-digest-parity.md);
layer ownership, duplication/framing analysis and the non-extraction boundary
are in [`docs/analysis/architecture/validation-layer-canonical-parity.md`](../../analysis/architecture/validation-layer-canonical-parity.md).

- **Fixture/test (AC-1):** added frozen synthetic
  `scripts/lib/fixtures/canonical-digest-parity.json` (`schema_version`
  `1.0.0`, `case_count` 16, 16460 bytes, SHA-256
  `b46e7e9f0e1d9810c893d99610916f6403e4d096a00b3411c9d75fddffa5b220`,
  `domain_tag.exists: false`; 5 canonical, 10 family and 1 framing vectors) and
  model-free `scripts/lib/canonical-digest-parity.test.mjs` (7/7 pass). The test
  pins fixture schema/version/count/SHA-256, verifies wrapper/typed agreement and
  every expected canonical JSON/SHA-256/digest output through typed and
  compatibility paths, proves cross-family canonical agreement and raw-text vs
  canonical-JSON framing with no per-family domain tag, asserts determinism,
  key-order stability and input non-mutation with before/after deep compares,
  runs a temp-only four-mutation negative control that fails parity comparison
  independent of the file-SHA-256 freeze check without touching the repository
  fixture, and self-scans its source/code for forbidden tokens and effect/network
  imports. No production source/helper/wrapper/schema/existing fixture changed.
- **Analysis (AC-2):** added
  `docs/analysis/architecture/validation-layer-canonical-parity.md` recording
  the actual structural, cross-field semantic, contextual/trust and
  policy/authority ownership with file/line citations; the full inspected owner
  inventory distinguishing fixture-covered (`evidence` canonical,
  `decision-contract`, `correction-proposal`, `decision-frontier`,
  `spec-contract`, `domain-projection`, `experiment-contract`,
  `evidence-adapter`, `evals/cache`, profiles resolver) from documented-only
  owners (`evidence` bundle, store, store-io and `review-gate` digest use);
  each owner's canonical/digest algorithm, input selection/framing and
  duplication; the explicit observation that no per-family domain tag exists;
  parity vector coverage; and the explicit non-extraction boundary aligned to
  `ADR-0008` admission criteria requiring an approved spec before any
  extraction.
- **Evidence (AC-3):** added `docs/evals/canonical-digest-parity.md` with pinned
  baseline `d5060a60f9d5e49b548e0129c2254e23191d643f`, host/tool versions,
  exact commands/results/counts, fixture path/SHA-256/case matrix,
  cross-family parity and framing observations (no per-family domain tag),
  focused existing-suite counts and honest limits.
- **Gates:** new parity suite 7/7; focused suites `evidence-contract` 13,
  `decision-contract` 19, `correction-proposal` 19, `decision-frontier` 5,
  `domain-projection` 5, `spec-contract` 14, `experiment-contract` 11,
  `profile-resolver` 22, `evidence-bundle` 16, `evidence-store` 24,
  `evidence-store-io` 19 all pass; `node --test scripts/lib/*.test.mjs`
  973/973; `npm run --silent selftest` exit 0; `typecheck` exit 0;
  `lint:code` exit 0 (85 baseline findings, 0 new/stale); `boundaries` exit 0
  (194 modules, 607 dependencies, 0 violations); `release:check` exit 0
  (17 checks); `check-docs-assurance` exit 0; `check-catalog` exit 0
  (20 checks); `check-evidence` exit 0 (6 docs, 0 errors/warnings); `validate-skills`
  exit 0 (18 SKILL.md, all clear); `spec-check --base d5060a6` exit 0. Only
  the five declared files changed; no dependency/authority/policy/behavior/
  network/model change and no `#106` closure claim.

