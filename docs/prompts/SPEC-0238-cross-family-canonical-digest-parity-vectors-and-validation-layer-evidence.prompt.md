---
spec: SPEC-0238
spec_sha: b2e960cc6dd928a0fb2280a35a244e58af3990dbe2c22249d156825a7cec462f
contract_sha: cf8e3468f5ed4fb76e0c94fdbc2a23edb95445e73f41dd95f385ec429aade922
---

# Implementation Prompt: SPEC-0238 Cross-family canonical and digest parity vectors with validation-layer evidence

## Source Spec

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

## Requirements

- [required] [OB-1] The implementation MUST add frozen model-free fixture `scripts/lib/fixtures/canonical-digest-parity.json` containing deterministic synthetic vectors that pin: canonical JSON serialization (key ordering, arrays, null/bool/number/string escaping/Unicode, nested objects) and SHA-256 hex outputs across the existing `canonical` helper (typed evidence owner and `scripts/lib/evidence-contract.mjs` wrapper) and public family digest outputs from at least `decision-contract.mjs` (`digestOf`/ `questionDigest`/`questionFor`), `correction-proposal.mjs` (`contextDigest`), `decision-frontier.mjs` (`applyFrontierToReadiness` `frontier.digest` over the supplied frontier plus validator/projection outputs), `spec-contract.mjs` (`projectSpecContract` raw `spec.digest` and `evaluateSpecReadiness` canonical `contract_digest`), and `domain-projection.mjs` raw-text `source_digest`/projection outputs with exact input-selection/framing differences (raw UTF-8 text vs canonical JSON and selected fields) documented and exact expected values captured from current implementation; no per-family domain tag exists; no existing fixture/vector is rewritten. (source: SPEC-0238 OB-1).
- [required] [OB-2] The implementation MUST add `scripts/lib/canonical-digest-parity.test.mjs` (model-free) that loads the fixture, asserts fixture schema/version/case count and SHA-256, verifies every expected canonical/digest result through both typed and compatibility paths where applicable, asserts determinism/ key-order stability/no input mutation, cross-family shared canonical-helper agreement where canonical JSON is used, raw-text vs canonical-JSON framing differences on controlled inputs, and explicitly records that no per-family domain tag exists; it fails closed on fixture drift/mutation (source: SPEC-0238 OB-2).
- [required] [OB-3] it MUST use existing modules/temp-only state and no casts/ `any`/non-null/forbidden tokens, dependency, network or model draw. (source: SPEC-0238 OB-3).
- [required] [OB-4] The implementation MUST create `docs/analysis/architecture/validation-layer-canonical-parity.md` recording the actual validation-layer ownership (structural, cross-field semantic, contextual/trust, policy/authority) with exact module/file citations; an inventory covering all inspected canonical/digest owners (`evidence` contract/canonical, `decision-contract`, `correction-proposal`, `decision-frontier`, `domain-projection` raw-text digest, `experiment-contract`, `evidence-adapter`, `evals/cache`, profiles resolver, evidence bundle/store/store-io, `spec-contract`) distinguishing fixture-covered families from documented-only owners; each family's canonical/digest algorithm, input selection/framing and duplication, with explicit statement that no per-family domain tag exists; the parity vector coverage; and the explicit non-extraction boundary: no shared canonical library/kernel/package, schema engine, policy DSL, generic abstraction, forced version-field uniformity or behavior/signature change is authorized by this slice; align the non-extraction boundary with ADR-0008 admission criteria (at least two real consumers or removal of a boundary violation, named public interface, behavior/parity and purity tests, recorded ownership) and require an approved spec before any extraction. (source: SPEC-0238 OB-4).
- [required] [OB-5] The implementation MUST create `docs/evals/canonical-digest-parity.md` with pinned baseline/commit, host/tool versions, exact model-free commands/ results/counts, fixture path/SHA-256/case matrix, cross-family parity and input-selection/framing observations (no per-family domain tag), existing focused test counts and honest limits (synthetic vectors only; no external consumer, schema-tooling adoption, kernel extraction, network/model/paid draw or runtime behavior change). (source: SPEC-0238 OB-5).
- [required] [OB-6] The implementation MUST NOT change production source/helpers/wrappers/CLIs/ schemas/existing fixtures/vectors/prompts/history/glossary/ADRs/policy/ authority/package/lockfile/CI or dependencies; only the five declared files may change, and only the new declared fixture/test/docs plus spec Results/status; no contract fixture count change occurs (fixture lives under `scripts/lib/fixtures`). (source: SPEC-0238 OB-6).
- [required] [OB-7] The implementation MUST update this spec's Results and `status: implemented` only after all declared gates pass in the worktree. (source: SPEC-0238 OB-7).
- [suggested] add cross-family canonical/digest parity fixture + model-free test + validation-layer analysis + evidence page over existing strict-TS and legacy helpers (evidence canonical, decision-contract digest helpers, correction-proposal contextDigest, decision-frontier/spec-contract digests, domain-projection raw-text source_digest and wider documented-only owner inventory); pin fixture SHA-256/case count, canonical agreement/raw-text-vs-canonical framing differences (no per-family domain tag)/determinism/non-mutation; document four layer ownership and non-extraction boundary; five declared files, no production/helper/schema/dependency/ behavior/authority change, no paid/model/network draw. (source: SPEC-0238 Prompt Notes Requirements).

## Entities

- [suggested] canonical JSON key order/arrays/scalars/Unicode; SHA-256 hex; evidence-contract canonical; decision-contract digestOf/questionDigest/ questionFor; correction-proposal contextDigest; decision-frontier/spec contract digests; domain-projection raw-text source_digest and documented-only owner inventory; structural/semantic/contextual/policy layers; input selection/framing differences and no per-family domain tag; non-extraction boundary aligned to ADR-0008 admission criteria. (source: SPEC-0238 Prompt Notes Entities).

## Approach

- [suggested] capture current family outputs; create fixture/test; write layer analysis and evidence with exact commands/counts/limits; run gates; update Results/status; commit locally. (source: SPEC-0238 Prompt Notes Approach).

## Operations

- [suggested] Step 1 baseline/current outputs; Step 2 fixture/test; Step 3 analysis/evidence; Step 4 gates; Step 5 Results/status/local commit. (source: SPEC-0238 Prompt Notes Operations).

## Norms

- [suggested] Model-free deterministic truthful counts/hashes/citations, no casts/ any/forbidden tokens, no production changes/history rewrite, honest limits. (source: SPEC-0238 Prompt Notes Norms).

## Safeguards

- [suggested] Only five declared files; never change production helpers/ wrappers/schemas/existing fixtures/policy/authority; stop/report blocker rather than bypass. (source: SPEC-0238 Prompt Notes Safeguards).

## Structure

- [write] `docs/specs/active/SPEC-0238-cross-family-canonical-digest-parity-vectors-and-validation-layer-evidence.md` — allowed implementation path.
- [write] `scripts/lib/fixtures/canonical-digest-parity.json` — allowed implementation path.
- [write] `scripts/lib/canonical-digest-parity.test.mjs` — allowed implementation path.
- [write] `docs/analysis/architecture/validation-layer-canonical-parity.md` — allowed implementation path.
- [write] `docs/evals/canonical-digest-parity.md` — allowed implementation path.

## Verification

- [required] AC-1: `scripts/lib/fixtures/canonical-digest-parity.json` and `scripts/lib/canonical-digest-parity.test.mjs` pin deterministic cross- family canonical JSON/SHA-256 agreement, raw-text-vs-canonical framing differences with no per-family domain tag, wrapper/typed parity, fixture SHA-256/case count, determinism and non-mutation, explicit temp-only negative control failing parity comparison, and input deep-compare. (source: SPEC-0238 AC-1).
- [required] AC-2: `docs/analysis/architecture/validation-layer-canonical-parity.md` documents actual four-layer ownership/duplication/framing (no per-family domain tag) with citations and explicit non-extraction boundary. (source: SPEC-0238 AC-2).
- [required] AC-3: `docs/evals/canonical-digest-parity.md` records exact baseline/commands/ results/counts/fixture hash/matrix/limits; all declared gates pass. (source: SPEC-0238 AC-3).
- [required] AC-4: Only the five declared files change; existing fixtures/vectors/history are not rewritten (only the declared new fixture is added); no production/ helper/schema/dependency/behavior/authority/policy/paid/model/network change. (source: SPEC-0238 AC-4).
- [required] AC-5: This spec carries updated Results and `status: implemented`, spec-check holds, and no action/claim closes `#106` (repository-recorded references and remaining slices remain open). (source: SPEC-0238 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
