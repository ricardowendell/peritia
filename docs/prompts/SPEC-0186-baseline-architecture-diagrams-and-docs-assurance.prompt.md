---
spec: SPEC-0186
spec_sha: 8cb47492e7f48678c8dc7200fbd4eee2eb71f2720c081d42393c64b2cf53f22e
contract_sha: 1b35523ffb2e881027e6393afbc08a61349a01b0c1658d816e4fd715beb418d4
---

# Implementation Prompt: SPEC-0186 Baseline canonical architecture diagrams, diagram registry and executable docs assurance

## Source Spec

- docs/specs/active/SPEC-0186-baseline-architecture-diagrams-and-docs-assurance.md

## Requirements

- [required] [OB-1] The implementation MUST add canonical D1 product-model SVG (`docs/diagrams/product-model.svg`, editable/static with viewBox/title/desc/ accessible text equivalent/semantic legend/no scripts or external assets and <=7 major nodes, showing intent/authority -> agent knowledge+contracts -> checks/observations -> evidence -> decision/feedback risk-proportional optional flow), D2 C4-style system-context Mermaid and D3 actual component/ architecture Mermaid in `docs/architecture.md` (real paths/import direction/ legacy exceptions, current-vs-proposed legend, local boundary/no network- model by default, actual documented hosts), and D5 evidence-lifecycle Mermaid in `contracts/evidence/README.md` (obligation/policy -> eligible predicate -> observed execution -> observation/receipt -> freshness/relevance/lineage -> review/gate separating authority/assessment/enforced-gate exits/current- subject/immutable-parent per ADR-0009/#107, no PKI/sandbox claim); link D1 from README and owning docs; retain existing service blueprint and fix baseline V2.18/V2.21 drift claims truthfully without unsupported feature/ integration claims. (source: SPEC-0186 OB-1).
- [required] [OB-2] It MUST update `docs/diagrams/README.md` registry for D1/D2/D3/D5 and retained existing blueprint with required ID/owner/source/ status/current-vs-proposed/model-ADR-test/regeneration/review-trigger fields and canonical inline-Mermaid/SVG/no-duplicate rule. (source: SPEC-0186 OB-2).
- [required] [OB-3] It MUST implement pure dependency-free deterministic `scripts/lib/docs-assurance.mjs` and thin read-only `scripts/check-docs-assurance.mjs` with CLI exit 0/1/2 and tests `scripts/lib/docs-assurance.test.mjs` validating internal relative links/ anchors/images (code fences ignored/external advisory), registry/reference drift, SVG well-formedness/accessibility/security (no script/event/ javascript/foreignObject/external-remote refs), Mermaid structural/canonical conventions/duplicate/missing sources, claim/obsolete-command fixture hooks without duplicating capability transparency rules, read-only/no network/ renderer/model/snippet execution and scoped real docs/historical exemptions. (source: SPEC-0186 OB-3).
- [required] [OB-4] It MUST add only `docs:check` in `package.json`, preserve legacy scripts/no dependency-lockfile changes, wire `docs:check` as a required existing validate-job step without `continue-on-error` preserving existing steps/ permissions/pinned actions, and update `scripts/lib/check-catalog.mjs`/tests/ `docs/evals/check-catalog.md` for the new required check (15 checks/4 profiles; negative drift/missing-step fixtures fail, validator never executes checks). (source: SPEC-0186 OB-4).
- [required] [OB-5] It MUST create `docs/evals/diagrams-assurance.md` with exact model-free commands/results/limits, registry matrix, render-review notes/limits (observed vs unobserved) and update check-catalog evidence truthfully (source: SPEC-0186 OB-5).
- [required] [OB-6] static syntax checks MUST NOT be claimed to prove architecture semantic correctness. (source: SPEC-0186 OB-6).
- [required] [OB-7] It MUST NOT add D4 context map/full D6–D11 portfolio, dependencies/devDependencies/lockfile changes, renderer/docs site/docs framework/plugin, network/external-link enforcement/renderer service, paid/ model draw, architecture/ADR/contract/schema/CLI/code/behavior/activation changes, service-blueprint SVG replacement/full docs redesign (#113), new CI jobs beyond existing validate step, docs/pipeline policy change, global/user mutation, tags/auto-publish or historical docs/specs/runs/evals rewrite (source: SPEC-0186 OB-7).
- [required] [OB-8] it MUST NOT edit `docs/README.md` (deferred SPEC-0036 claims that file; horizon closure bookkeeping handles its navigation update). (source: SPEC-0186 OB-8).
- [suggested] [OB-9] It SHOULD reuse existing transparency/evidence/check-catalog helpers and conventions, keep checks deterministic/minimal/scoped, preserve provenance/backlinks and record honest render/claim limits. (source: SPEC-0186 OB-9).

## Entities

- [required] D1 product-model editable SVG with accessible title/desc/text equivalent/legend; D2 C4-style system context; D3 actual component architecture/import direction/legacy exceptions/current-vs-proposed; D5 evidence lifecycle/authority-assessment-enforced gate/current-subject/immutable-parent; diagram registry fields ID/owner/source/status/current-or-proposed/model-ADR-test/commit/regeneration/review trigger; canonical inline-Mermaid-vs-SVG/no duplicate; README/architecture/evidence/registry/service-blueprint links; docs assurance pure parser/checker for internal relative links/anchors/images/code fences/external-advisory/registry drift/SVG well-formedness/accessibility/security/Mermaid structural conventions/claim-obsolete fixture hooks; read-only exit 0/1/2; `docs:check` script, validate-job required step, check-catalog 15 checks/4 profiles/negative drift tests; docs/evals evidence/render-review limits; no D4/D6-D11/deps/renderer/docs site/architecture code changes/docs README edit (source: SPEC-0186 Prompt Notes Entities).

## Approach

- [required] Inspect existing architecture, evidence README, diagrams registry, service blueprint, transparency/check-catalog helpers and workflows; write red docs-assurance tests for link/anchor/registry/SVG/Mermaid/read-only fixtures; implement pure checks/CLI and baseline diagrams/registry/links/drift fixes; wire docs:check/catalog/validate step/docs evidence; run all gates/spec-check; update spec Results/status implemented; commit locally (source: SPEC-0186 Prompt Notes Approach).

## Structure

- [write] `docs/diagrams/product-model.svg` (source: SPEC-0186 files)
- [write] `docs/diagrams/README.md` (source: SPEC-0186 files)
- [write] `docs/architecture.md` (source: SPEC-0186 files)
- [write] `contracts/evidence/README.md` (source: SPEC-0186 files)
- [write] `docs/product/service-blueprint.md` (source: SPEC-0186 files)
- [write] `README.md` (source: SPEC-0186 files)
- [write] `scripts/lib/docs-assurance.mjs` (source: SPEC-0186 files)
- [write] `scripts/lib/docs-assurance.test.mjs` (source: SPEC-0186 files)
- [write] `scripts/check-docs-assurance.mjs` (source: SPEC-0186 files)
- [write] `scripts/lib/check-catalog.mjs` (source: SPEC-0186 files)
- [write] `scripts/lib/check-catalog.test.mjs` (source: SPEC-0186 files)
- [write] `package.json` (source: SPEC-0186 files)
- [write] `.github/workflows/skills.yml` (source: SPEC-0186 files)
- [write] `docs/evals/check-catalog.md` (source: SPEC-0186 files)
- [write] `docs/evals/diagrams-assurance.md` (source: SPEC-0186 files)
- [write] `docs/specs/active/SPEC-0186-baseline-architecture-diagrams-and-docs-assurance.md` (source: SPEC-0186 files)
- [read] `docs/diagrams/service-blueprint.svg` (source: SPEC-0186 source docs)
- [read] `scripts/check-capability-transparency.mjs` (source: SPEC-0186 source docs)
- [read] `scripts/lib/capability-transparency.mjs` (source: SPEC-0186 source docs)
- [read] `backlog/tasks/task-212 - diagrams-baseline-architecture-diagrams-registry-and-docs-assurance-checks.md` (source: SPEC-0186 source docs)

## Operations

- [required] Step 1 (test red): create `scripts/lib/docs-assurance.test.mjs` with failing tests for broken internal link/anchor/image, code-fence-ignored links, external advisory, malformed/empty/unrecognized/duplicate/missing-registry Mermaid, malformed/missing viewBox-title-desc/script-event-javascript-external-href-foreignObject-remote-asset SVG, missing/duplicate registry fields/sources/status, wrong availability/obsolete command fixture hooks, CLI exit 0/1/2/read-only/no-write/no-network/no-execution and current-repo positive; run `node --test scripts/lib/docs-assurance.test.mjs` and see fail before implementation. Inspect existing architecture/evidence/registry/service-blueprint/transparency/catalog helpers. (source: SPEC-0186 Scope F0–F1, AC-1–AC-3)
- [required] Step 2 (diagrams/registry/docs): create D1 editable safe accessible SVG, add D2/D3 Mermaid in architecture and D5 Mermaid in contracts/evidence README with current-vs-proposed/authority/legend/text equivalents, update diagrams registry entries with required fields, add minimal README links and truthful service-blueprint V2.18/V2.21 drift fixes; preserve existing service-blueprint.svg and no docs/README edit. (source: SPEC-0186 Scope F0, AC-1, AC-2)
- [required] Step 3 (checks/CI): implement pure deterministic `scripts/lib/docs-assurance.mjs` and thin read-only `scripts/check-docs-assurance.mjs`, see tests/current repo pass; add only `docs:check` in package.json, required `.github/workflows/skills.yml` validate step without continue-on-error, update check-catalog module/tests/docs parity; run `node --test scripts/lib/docs-assurance.test.mjs`, `node scripts/check-docs-assurance.mjs`, `node --test scripts/lib/check-catalog.test.mjs`, `node scripts/check-catalog.mjs` green. (source: SPEC-0186 Scope F1–F2, AC-3, AC-4)
- [required] Step 4 (evidence/gates/commit): create `docs/evals/diagrams-assurance.md` exact model-free commands/results/limits/registry matrix/render-review observed-vs-unobserved notes; update spec Results/status implemented; run full `node --test scripts/lib/*.test.mjs`, `node scripts/check-capability-transparency.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`, `node scripts/check-evidence.mjs`, `node scripts/check-catalog.mjs`, `node scripts/check-docs-assurance.mjs` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0186-baseline-architecture-diagrams-and-docs-assurance.md --base HEAD~1`; confirm git diff --name-only HEAD~1 exactly 16 declared files; commit locally Conventional Commit; no push/tag. (source: SPEC-0186 Scope F2, AC-5)

## Norms

- [required] Model-free deterministic checks, accessible neutral visuals/text equivalents/semantic legends, honest current-vs-proposed/authority/observed-vs-reviewed claims, architecture boundaries/rules, no new deps/renderer, minimal scoped edits preserving provenance, Conventional Commit locally, no push (source: SPEC-0186 Prompt Notes Norms).

## Safeguards

- [required] Never add dependencies/renderer/docs site/scripts outside declared `docs:check` scope; never execute snippets/network/render in docs-assurance; never allow scripts/external assets/event handlers/remote href/foreignObject in SVG; never present planned/unapproved integrations or #106 target as shipped; never make static syntax checks claim semantic architecture proof or claim render review not performed; never edit docs/README.md or historical specs/runs/evals; never mutate global/user/repo outside declared files; keep temp fixtures/evidence clean; only 16 declared files (source: SPEC-0186 Non-Goals/Safeguards).

## Verification

- [required] [AC-1] Verify D1 editable safe accessible SVG + D2/D3 current-system context/component Mermaid + D5 evidence-lifecycle Mermaid exist with legends/text equivalents/source-model-ADR-test refs/current-vs-proposed/authority/local/claim semantics, D1 linked from README/registry, existing service blueprint retained and baseline drift fixed; inspect docs and run `node scripts/check-docs-assurance.mjs`. (source: SPEC-0186 AC-1)
- [required] [AC-2] Verify `docs/diagrams/README.md` registry documents every baseline/retained diagram with required metadata/canonical rule/no duplicates and docs assurance checks registry/reference consistency; inspect registry/tests. (source: SPEC-0186 AC-2)
- [required] [AC-3] Verify pure dependency-free deterministic docs assurance module + read-only CLI exit 0/1/2/no network-renderer-model/execution with tests covering positive repo and all negative link/anchor/image/Mermaid/SVG/registry/claim/CLI fixtures; run `node --test scripts/lib/docs-assurance.test.mjs` and `node scripts/check-docs-assurance.mjs`. (source: SPEC-0186 AC-3)
- [required] [AC-4] Verify package adds only `docs:check`/no deps-lockfile, validate workflow required step without continue-on-error preserving existing steps/pins/permissions, check-catalog module/tests/docs accurate for 15 checks/4 profiles with negative drift/missing-step tests passing; run `node --test scripts/lib/check-catalog.test.mjs` and `node scripts/check-catalog.mjs`. (source: SPEC-0186 AC-4)
- [required] [AC-5] Verify `docs/evals/diagrams-assurance.md` exact results/limits/registry matrix/render notes observed-vs-unobserved, only 16 declared files changed and gates green; run full `node --test scripts/lib/*.test.mjs`, `node scripts/check-capability-transparency.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`, `node scripts/check-evidence.mjs`, `node scripts/check-catalog.mjs`, `node scripts/check-docs-assurance.mjs` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0186-baseline-architecture-diagrams-and-docs-assurance.md --base HEAD~1`. (source: SPEC-0186 AC-5)

Done when every acceptance criterion passes, every listed gate is green with only the 16 declared files changed, and this spec's Results and status are updated.
