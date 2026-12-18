---
spec: SPEC-0188
spec_sha: 5d5b76d5a5ce17d4e926f94888568926d44bedf3dd278cbd16bf42b6e2fdab50
contract_sha: c568463f61b5944f08fa86504b0ec7eaabd57b838ab1dc3f6910006be424712b
---

# Implementation Prompt: SPEC-0188 README redesign and consumer documentation information architecture

## Source Spec

- docs/specs/active/SPEC-0188-readme-and-consumer-documentation-information-architecture.md

## Requirements

- [required] [OB-1] The implementation MUST rewrite `README.md` into a concise credible accessible GitHub Markdown landing page (target ~150–220 lines, justified if longer) preserving tagline "Knowledge into capability. (source: SPEC-0188 OB-1).
- [required] [OB-2] It MUST relocate/deduplicate detailed README reference/history/availability/evidence/integration/development-harness/ package-identity content into existing canonical owners (`docs/guides/getting-started.md`, `docs/guides/use-cases/README.md`, `docs/guides/release-archive.md`, `docs/cli.md`, `docs/capabilities.md`, `docs/roadmap.md`) with provenance/backlinks/anchors preserved rather than deleting history/creating duplicate canonical inventories; fix stale V2.18/V2.21/CLI4/availability/distribution contradictions truthfully and assign claim owners to canonical CLI/capabilities/glossary/architecture/ catalog/release/security/diagrams/evidence sources, without editing `docs/README.md` (deferred SPEC-0036 claim; V2.26 closure bookkeeping applies its concise current-state/navigation update). (source: SPEC-0188 OB-2).
- [required] [OB-3] It MUST test every copyable README shell snippet/model-free first-useful path in a disposable temp project/copy with isolated HOME/temp root on clean checkout/archive as appropriate (explicit init/apply write authorization; wrong/stale plan/digest refusal/recovery/rollback where shown; no paid/model/network behavioral call, no secrets/credentials/unsafe shell, no global/real project mutation; cleanup) and record exact commands/results/limits/expected observable results. (source: SPEC-0188 OB-3).
- [required] [OB-4] It MUST create `docs/evals/readme-information-architecture.md` with exact before/after line/byte/section sizes and heading changes, findability measurements/tasks for prerequisites/install/first result/rollback/CLI reference/capabilities/evidence-limits/security/contributing, honest external/clean-room reader path coverage (no fabricated participant/outcome; if no real external reader performed mark human validation unverified), observed-vs-unobserved GitHub desktop/mobile/light/dark render review notes, canonical claim-owner/link matrix, snippet/check commands/results/limits and residual gaps/no production-certification/behavioral-superiority/release promise. (source: SPEC-0188 OB-4).
- [required] [OB-5] It MUST NOT add docs site/framework/static-site generator/theme/ dependency/Mermaid renderer/image generation/AI art/new runtime or dev dependency/lockfile/package script/workflow/policy change/duplicate new docs set (source: SPEC-0188 OB-5).
- [required] [OB-6] MUST NOT claim released version/npm/registry/tarball/global installer/ production certification/coverage/behavioral superiority/external outcome/ sandbox/PKI/unverified host-live render/external participant (source: SPEC-0188 OB-6).
- [required] [OB-7] MUST NOT rewrite/delete history/provenance/specs/runs/evals, edit `docs/README.md`, change architecture/code/CLI/contracts/schema/skills/eval harness/activation behavior, mutate global/user/real projects, leave temp files, use paid/model/ network draw, tag or rewrite frozen artifacts (source: SPEC-0188 OB-7).
- [required] [OB-8] all links/anchors/canonical diagram references/claims MUST pass docs assurance, capability transparency, catalog and evidence checks with existing negative fixtures unchanged. (source: SPEC-0188 OB-8).
- [suggested] [OB-9] It SHOULD keep README accessible GitHub Markdown, concise/owner-linked without duplicating canonical inventories, preserve tagline/essential links/anchors, reuse existing canonical docs/command catalog/diagram registry, and report honest observed-vs-unverified limits. (source: SPEC-0188 OB-9).

## Entities

- [required] README landing page/tagline/positioning; actual CI/MIT/Node24+ badges/no released-version claim; four outcomes; canonical D1 product-model link/accessible text/caller authority/optional flow; supported prerequisites; Try-it-in-five-minutes copyable snippets/checkout preview/archive/read-only doctor-plan-first/explicit init-apply authorization/no literal `<sha256:...>` redirection/expected observable first result/manual fallback/recovery-rollback links/live host unverified; compact Discover/Engineer/Assure/Explore/Improve capability-use-case map; honest model-free-vs-behavioral evidence/limits/sample-commit/no inflated success/no sandbox-global writes/project-local activation/release preview-draft status/supported hosts-platforms/Ordito not shipped/SECURITY; Diataxis navigation/owner/claim matrix/docs map (closure bookkeeping); detailed content relocation/provenance/backlinks/anchors into docs/guides/getting-started/use-cases/release-archive/CLI/capabilities/roadmap; stale V2.18/V2.21/CLI4/availability fixes; before/after line-byte/heading evidence; findability tasks/time; honest external/clean-room path coverage/no fabricated participant; observed-vs-unobserved GitHub desktop/mobile/light-dark render review notes; snippet/check commands-results-limits; no docs site/framework/deps/scripts/policy/history rewrite/docs README edit/release promise/paid-model/global-mutation/tag (source: SPEC-0188 Prompt Notes Entities).

## Approach

- [required] Inspect README current 866-line structure/sections, canonical owners/CLI/capabilities/roadmap/guides/diagrams registry/service blueprint, docs assurance/transparency/catalog checks, release status; design concise README wireframe/owner map and relocation mapping; move unique detail to canonical owners with backlinks/anchors; verify/test snippets in temp projects/isolated HOME against clean checkout/archive; run docs/claims checks; write information-architecture evidence/render notes/limits; update spec Results/status implemented; run gates/spec-check; commit locally (source: SPEC-0188 Prompt Notes Approach).

## Structure

- [write] `README.md` (source: SPEC-0188 files)
- [write] `docs/guides/getting-started.md` (source: SPEC-0188 files)
- [write] `docs/guides/use-cases/README.md` (source: SPEC-0188 files)
- [write] `docs/guides/release-archive.md` (source: SPEC-0188 files)
- [write] `docs/cli.md` (source: SPEC-0188 files)
- [write] `docs/capabilities.md` (source: SPEC-0188 files)
- [write] `docs/roadmap.md` (source: SPEC-0188 files)
- [write] `docs/evals/readme-information-architecture.md` (source: SPEC-0188 files)
- [write] `docs/specs/active/SPEC-0188-readme-and-consumer-documentation-information-architecture.md` (source: SPEC-0188 files)
- [read] `docs/diagrams/README.md` (source: SPEC-0188 source docs)
- [read] `docs/product/service-blueprint.md` (source: SPEC-0188 source docs)
- [read] `CONTRIBUTING.md` (source: SPEC-0188 source docs)
- [read] `SECURITY.md` (source: SPEC-0188 source docs)
- [read] `package.json` (source: SPEC-0188 source docs)
- [read] `backlog/tasks/task-214 - docs-README-redesign-and-consumer-documentation-information-architecture.md` (source: SPEC-0188 source docs)

## Operations

- [required] Step 1: inspect README sections/canonical owners/checks/release status and measure before line/byte counts; design wireframe/owner map/relocation mapping; check docs/product/service-blueprint.md V2.18/21 drift state (updated by SPEC-0186) and docs/diagrams registry D1 source/link. (source: SPEC-0188 Scope F0, AC-1, AC-2)
- [required] Step 2: move unique detailed README history/reference/availability/evidence/integration content into existing canonical owners with provenance/backlinks/anchors preserved; rewrite README concise truthful sections/badges/D1/capability map/evidence-limits/try-it snippets/docs/contributing/support links; fix stale V2.18/V2.21/CLI4/availability contradictions in owned docs; do not edit docs/README.md (closure bookkeeping). (source: SPEC-0188 Scope F0–F1, AC-1, AC-2)
- [required] Step 3: run docs-assurance/catalog/transparency/evidence checks and fix links/claims; test every README shell snippet/model-free first-useful path in disposable temp project/copy with isolated HOME/temp root on clean checkout/archive as applicable (explicit write authorization, stale-plan/digest refusal/rollback where shown, expected observable result, no paid/model/network behavioral call/no global-real project mutation/cleanup), capturing actual commands/results/limits; optionally inspect GitHub/Markdown render if available, otherwise record unobserved honestly; measure after sizes/findability/scripted clean-room path. (source: SPEC-0188 Scope F2, AC-3, AC-4)
- [required] Step 4 (evidence/gates/commit): create `docs/evals/readme-information-architecture.md` with exact commands/results/limits/before-after/findability/owner matrix/render notes/observed-vs-unobserved; update spec Results/status implemented; run `node scripts/check-docs-assurance.mjs`, `node scripts/check-catalog.mjs`, full `node --test scripts/lib/*.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`, `node scripts/check-capability-transparency.mjs`, `node scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0188-readme-and-consumer-documentation-information-architecture.md --base HEAD~1`; confirm only 9 declared files changed; commit locally Conventional Commit; no push/tag. (source: SPEC-0188 Scope F2, AC-5)

## Norms

- [required] Honest public product voice, accessible GitHub Markdown/no dense dashboard/image-only text, canonical-owner links/no duplicate inventories, preserve provenance/history, verified snippets/model-free evidence, documented observed-vs-unverified render/host/external reader limits, Conventional Commit locally, no push (source: SPEC-0188 Prompt Notes Norms).

## Safeguards

- [required] Never add docs site/framework/deps/scripts/CI/policy or new duplicate docs set; never claim published release/version/npm/tarball/global installer/production certification/coverage/behavioral superiority/external outcome/sandbox-PKI/unverified host-live behavior/render/external participant; never request secrets/credentials or run paid/model/network calls; never mutate global/user/real projects or leave temp fixtures; never delete/rewrite history/provenance/specs/runs/evals; never edit docs/README.md or files outside 9 declared; keep commands actual shipped/canonical; keep existing check negative fixtures green (source: SPEC-0188 Non-Goals/Safeguards).

## Verification

- [required] [AC-1] Verify README concise credible accessible landing page with tagline/positioning/honest actual badges/no released-version claim, four outcomes, D1 link/accessible text/caller authority, prerequisites, verified Try-it snippets explicit write authorization/expected result/no literal `<sha256:...>` redirection, compact capability/use-case map/canonical links, honest evidence-limits-security-distribution-host-platform summary, Diataxis docs navigation, contributing/support/license links, no giant dense first-screen table/history; inspect README and run docs check. (source: SPEC-0188 AC-1)
- [required] [AC-2] Verify detailed README reference/history/availability/evidence/integration content relocated to existing canonical owners with provenance/backlinks/anchors preserved and owner docs updated consistently; stale V2.18/V2.21/CLI4/availability/distribution contradictions fixed truthfully; claim-owner matrix assigned; docs/README update left to V2.26 closure bookkeeping; inspect diff/docs and run transparency/catalog/evidence checks. (source: SPEC-0188 AC-2)
- [required] [AC-3] Verify every copyable README shell snippet/first useful path model-free tested in disposable temp project/copy/isolated HOME on clean checkout/archive as appropriate with actual outputs/exits/state/cleanup/no global-real mutation, explicit write authorization, wrong/stale plan/digest refusal/recovery-rollback where shown, expected result documented, live host unverified notes; inspect evidence and rerun snippets/commands as needed. (source: SPEC-0188 AC-3)
- [required] [AC-4] Verify `docs/evals/readme-information-architecture.md` records exact before/after lines/bytes/sections, findability measurements/prereq-install-first-result-rollback-CLI-capabilities-evidence-security-contributing, honest external/clean-room path coverage/no fabricated participant, observed-vs-unobserved render notes, claim-owner/link matrix, exact snippet/check commands/results/limits/residual gaps/no production/behavioral claim. (source: SPEC-0188 AC-4)
- [required] [AC-5] Verify only 9 declared files changed and gates green; run `node scripts/check-docs-assurance.mjs`, `node scripts/check-catalog.mjs`, full `node --test scripts/lib/*.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`, `node scripts/check-capability-transparency.mjs`, `node scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0188-readme-and-consumer-documentation-information-architecture.md --base HEAD~1`. (source: SPEC-0188 AC-5)

Done when every acceptance criterion passes, every listed gate is green with only the 9 declared files changed, and this spec's Results and status are updated.
