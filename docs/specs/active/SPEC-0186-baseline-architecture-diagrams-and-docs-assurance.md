---
id: SPEC-0186
title: Baseline canonical architecture diagrams, diagram registry and executable docs assurance
status: implemented
priority: high
milestone: V2.26.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-212
profile: feature
created_at: 2026-12-18
updated_at: 2026-12-18
source_docs:
  - backlog/tasks/task-212 - diagrams-baseline-architecture-diagrams-registry-and-docs-assurance-checks.md
  - https://github.com/ricardowendell/peritia/issues/114
  - https://github.com/ricardowendell/peritia/issues/113
  - https://github.com/ricardowendell/peritia/issues/110
  - https://github.com/ricardowendell/peritia/issues/112
  - docs/architecture.md
  - docs/diagrams/README.md
  - docs/diagrams/service-blueprint.svg
  - docs/product/service-blueprint.md
  - contracts/evidence/README.md
  - docs/evals/check-catalog.md
  - scripts/check-capability-transparency.mjs
  - scripts/lib/capability-transparency.mjs
  - scripts/lib/check-catalog.mjs
  - package.json
  - .github/workflows/skills.yml
depends_on: []
blocks:
  - SPEC-0187-public-contributor-experience-and-onboarding
  - SPEC-0188-readme-and-consumer-documentation-information-architecture
files:
  - docs/diagrams/product-model.svg
  - docs/diagrams/README.md
  - docs/architecture.md
  - contracts/evidence/README.md
  - docs/product/service-blueprint.md
  - README.md
  - scripts/lib/docs-assurance.mjs
  - scripts/lib/docs-assurance.test.mjs
  - scripts/check-docs-assurance.mjs
  - scripts/lib/check-catalog.mjs
  - scripts/lib/check-catalog.test.mjs
  - package.json
  - .github/workflows/skills.yml
  - docs/evals/check-catalog.md
  - docs/evals/diagrams-assurance.md
  - docs/specs/active/SPEC-0186-baseline-architecture-diagrams-and-docs-assurance.md
tests:
  - node --test scripts/lib/docs-assurance.test.mjs
  - node scripts/check-docs-assurance.mjs
  - node --test scripts/lib/check-catalog.test.mjs
  - node scripts/check-catalog.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/check-capability-transparency.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0186-baseline-architecture-diagrams-and-docs-assurance.md
---

# SPEC-0186: Baseline canonical architecture diagrams, diagram registry and executable docs assurance

> **V2.26.0 #114 P1 PROD6 slice A.** Adds the first canonical architecture
> diagram baseline (D1 product conceptual model, D2 system context, D3 actual
> component architecture, D5 evidence lifecycle) with owner/source/status
> registry, minimal README/service-blueprint drift corrections, and a
> model-free `docs:check` assurance gate wired as a required validate-job step
> with catalog parity and positive/negative fixtures. No new dependencies,
> renderer/docs site, architecture/ADR change or D4/full-portfolio redesign;
> deferred D4 context map waits for #112/TASK-204 and D6–D11 stay later
> #114 slices.

## Purpose

#114 requires Peritia's conceptual, system, component, evidence and trust
boundaries to be understandable visually and kept truthful against the actual
code and contracts. Current docs have an editable service blueprint and a
conceptual flow in `docs/architecture.md`, but sparse actual system diagrams,
no canonical diagram registry with ownership/status/source metadata and no
model-free assurance check preventing broken relative links/anchors, stale
diagram references or malformed/unsafe SVG/Mermaid. Its slice A explicitly
starts with D1, D2, D3 and D5 + registry/README links; D4 waits for #112/#106
design and D6–D11 are later slices. This bounded slice delivers that baseline
and the docs-assurance checks needed by #113.

## User Outcome

A reader can open README and reach a concise canonical product-model diagram
(D1) plus architecture/evidence docs that show system context (D2), actual
component/import boundaries with known legacy exceptions (D3) and the
evidence lifecycle from obligation/policy to observation/receipt/freshness/
review/gate with explicit authority vs assessment vs enforced-gate boundaries
(D5). Every visual is listed in `docs/diagrams/README.md` with ID, owner,
source, current-vs-proposed status, underlying model/ADR/test, regeneration
method and review trigger, and has an accessible text equivalent/legend.
`node scripts/check-docs-assurance.mjs` / `npm run docs:check` validates
internal relative links/anchors/images, diagram registry/reference drift, SVG
well-formedness/accessibility/security and Mermaid structural conventions on
the real docs and negative fixtures, and runs as a mandatory validate-job check
with catalog parity; stale service-blueprint V2.18/V2.21 claims relevant to the
baseline are fixed truthfully. No dependencies or docs framework are added.

## Scope

- **F0 — canonical baseline diagrams and accessible content
  (`docs/diagrams/product-model.svg`, `docs/diagrams/README.md`,
  `docs/architecture.md`, `contracts/evidence/README.md`, `README.md`,
  `docs/product/service-blueprint.md`).**
  - D1 product conceptual model: editable static SVG
    `docs/diagrams/product-model.svg` (viewBox, `<title>`/`<desc>`, accessible
    text alternative in owner/registry/README, neutral palette, semantic/
    authority/effects legend, no scripts/external assets/foreignObject/implicit
    network, legible mobile/desktop, <=7 major nodes) showing human intent and
    authority -> agent knowledge + symbolic contracts -> applicable checks/
    observations -> evidence -> decision/feedback with risk-proportional
    optional flow; not a service blueprint; README links it as the concise
    canonical product model.
  - D2 C4-style system context (Mermaid in `docs/architecture.md`): developer/
    maintainer, documented supported agent hosts (OpenCode/Copilot/Claude),
    Peritia local core, consumer repository, Git/compiler/test tools, CI,
    optional external orchestration distinguished maintainer vs consumer/
    planned integration; label direction of data/authority, local boundary and
    no network/model by default; do not claim unavailable adapters/integrations.
  - D3 component architecture (Mermaid in `docs/architecture.md`): CLI/wrappers,
    capability domain, evidence/verification/review/intent/profile/exploration,
    pure narrow kernel, effect adapters, portable skill directories, isolated
    eval lab; reflect actual paths/import direction and known legacy exceptions
    from `docs/architecture.md`/ADR-0007/0008; clearly separate current view
    from any proposed target (no unapproved #106 target presented as shipped).
  - D5 evidence lifecycle (Mermaid in `contracts/evidence/README.md`): obligation/
    policy -> eligible predicate -> observed execution -> observation/receipt ->
    freshness/relevance/lineage -> review/gate; explicitly separate supplied
    authority/assessment vs enforced gate/exits and current-subject/immutable-
    parent semantics per ADR-0009/#107; no PKI/sandbox claims.
  - `docs/diagrams/README.md` registry: preserve existing service blueprint
    entry; add canonical entries D1/D2/D3/D5 (and any retained existing
    blueprint) with ID, owner, source path, current/proposed status, underlying
    model/ADR/test/commit reference, regeneration/update method and review
    trigger; state canonical inline-Mermaid-vs-SVG rule and no duplicate copies.
  - Correct V2.18/V2.21 drift relevant to diagrams/docs assurance truthfully
    (e.g. service-blueprint Explore/availability/CLI4 statements and README
    links/claims) without rewriting history; preserve existing service-blueprint
    SVG; no unsupported integration or release claims.

- **F1 — model-free executable docs assurance checks
  (`scripts/lib/docs-assurance.mjs`, `scripts/lib/docs-assurance.test.mjs`,
  `scripts/check-docs-assurance.mjs`).**
  - `scripts/lib/docs-assurance.mjs`: pure, dependency-free, deterministic
    helpers (no fs/process/network/model/clock; caller supplies docs/registry/
    images/text) for: internal relative Markdown link/anchor/image validation
    (GitHub-compatible slug/anchor rules, ignore code blocks/fences and
    external URLs, resolve relative paths; missing target/anchor errors);
    diagram registry parsing/validation (required fields, unique IDs, owner/
    source/status/current-vs-proposed/regeneration/review trigger, source
    exists, registered Mermaid block/diagram id referenced from owner doc or
    SVG accessible text); SVG well-formedness/security/accessibility checks
    (balanced XML tags/attrs, root/viewBox/title/desc, reject script/event
    handlers/javascript/data external refs/foreignObject/remote href/
    embedded external assets; no rendering dependency); Mermaid fence structural
    checks (balanced fences, recognized GitHub-native diagram kind, non-empty
    meaningful body/required declaration where applicable, no duplicate
    canonical ID, registry source block/id matches); canonical-claim/drift
    fixture hooks for missing source/wrong registry status/wrong availability/
    obsolete command checks without duplicating `check-capability-transparency`
    rules. Reuse existing transparency/evidence helpers where directly
    applicable rather than creating conflicting canonical link/claim logic.
  - `scripts/check-docs-assurance.mjs`: thin read-only CLI over the real repo
    docs/registry/images/diagram sources; deterministic concise text/JSON
    output; exit 0 clean, 1 document/diagram/security/link/anchor/drift
    findings, 2 usage/read/parse error; never writes, renders, fetches network,
    calls model or executes snippets. Checks the real baseline docs including
    README/architecture/evidence/diagrams registry/service-blueprint/CONTRIBUTING
    as applicable without globally failing on historical/frozen artifacts
    (scope explicit in code/docs, e.g. canonical docs + diagrams registry +
    owned docs; historical specs/runs exempt).
  - `scripts/lib/docs-assurance.test.mjs`: positive current repo check and
    thorough negative temp/in-memory fixtures for broken internal link/anchor/
    image, code-fence ignored links, external link advisory/no network, Mermaid
    malformed/empty/unrecognized/duplicate/missing registered block, SVG
    malformed XML/missing viewBox/title/desc/script/event/javascript/external
    href/foreignObject/remote asset, registry missing field/duplicate ID/
    missing source/wrong status, obsolete/wrong availability/command fixture
    (or existing transparency checker parity), CLI exit 0/1/2 and read-only/no
    writes. Tests assert actual findings/exit/state, no repo/global mutation.

- **F2 — mandatory validate-job check, catalog parity and model-free evidence
  (`package.json`, `.github/workflows/skills.yml`,
  `scripts/lib/check-catalog.mjs`, `scripts/lib/check-catalog.test.mjs`,
  `docs/evals/check-catalog.md`, `docs/evals/diagrams-assurance.md`).**
  - `package.json`: add only `docs:check` script (`node
    scripts/check-docs-assurance.mjs`), preserve existing scripts, no
    dependency/devDependency/lockfile change.
  - `.github/workflows/skills.yml`: add `docs:check` as a required step in the
    existing mandatory `validate` job without `continue-on-error`, preserving
    all existing steps/permissions/pinned actions. Update
    `scripts/lib/check-catalog.mjs`/tests and `docs/evals/check-catalog.md` for
    the new check (profiles/argv/prerequisites/effect/timeout/exit semantics/
    owner/files/required/relationship to package/workflow/hook/pipeline), so
    catalog parity exits 0 and negative drift/missing-step/script fixtures still
    fail; validator stays read-only and never executes checks.
  - `docs/evals/diagrams-assurance.md`: exact model-free commands/results/
    limits including docs check positive/negative fixture coverage, catalog
    parity, actual GitHub Markdown/Mermaid/SVG render review notes (desktop/
    mobile/light/dark where actually inspected, note unrendered/not inspected
    honestly), source/owner/current-vs-proposed registry matrix and residual
    limits (static syntax checks do not prove diagram semantic correctness;
    independent reviewer + source/ADR references remain required; no renderer
    dependency/heavy docs site; external links advisory). Do not claim
    automatic architecture proof, unreviewed render evidence or unavailable
    features. Update `docs/evals/check-catalog.md` accurately for new check
    count/parity.

## Non-Goals

- No D4 context map/DDD target architecture (after #112/TASK-204), no D6–D11
  CI/trust/deployment/trust-boundary/other diagrams (later #114 slices), no
  service-blueprint SVG replacement or full docs rewrite (#113 owns README/IA;
  this spec only makes minimal baseline/drift links/claims true).
- No architecture/ADR/contract/schema/CLI/code/behavior change, activation/
  recovery work, no new runtime/dev dependency, Mermaid renderer, docs site/
  framework/plugin, network/external-link enforcement, screenshot service,
  paid/model draw, global/user mutation, tag, auto-publish, policy/CI change
  beyond declared docs:check step/script, or docs/README.md edit (deferred
  SPEC-0036 claims docs/README.md; closure bookkeeping handles its navigation
  update to avoid preflight collision).
- No generated dependency graph report committed by default, no historical
  docs/specs/runs/evals rewrite, no claims of semantic correctness from static
  syntax checks, no planned features presented as delivered.

## Acceptance Criteria

1. D1 editable safe accessible SVG + D2/D3 actual current-system context/component
   Mermaid + D5 evidence lifecycle Mermaid exist in owning docs with legends,
   accessible text equivalents, source/model/ADR/test references, correct
   local/authority/current-vs-proposed/claim semantics and no unavailable
   integration/feature overclaim; D1 linked from README/registry; existing
   service blueprint retained and baseline V2.18/V2.21 drift claims fixed.
2. `docs/diagrams/README.md` registry documents every baseline diagram
   (D1/D2/D3/D5 and retained existing blueprint) with required ID/owner/source/
   status/current-vs-proposed/model-ADR-test/regeneration/review-trigger
   metadata; canonical inline-Mermaid/SVG rule documented; no duplicate
   source/copy; docs assurance verifies registry/reference consistency.
3. `scripts/lib/docs-assurance.mjs` is pure dependency-free deterministic and
   `scripts/check-docs-assurance.mjs` checks real scoped docs/registry/images/
   sources for internal relative links/anchors/images, registry/reference drift,
   SVG well-formedness/accessibility/security and Mermaid structural/canonical
   conventions, exit 0/1/2, read-only/no network/renderer/model; tests cover
   positive repo and all negative fixtures including broken link/anchor/image,
   malformed/missing/duplicate diagram, unsafe SVG/script/external ref,
   wrong/missing registry/claim fixture, ignored code fences and CLI errors.
4. `package.json` adds only `docs:check`, no dependency/lockfile change;
   `.github/workflows/skills.yml` runs it as required validate-job step without
   `continue-on-error` preserving existing steps/pins/permissions;
   `scripts/lib/check-catalog.mjs`/tests and `docs/evals/check-catalog.md`
   remain accurate for the new check (15 checks/4 profiles; negative drift/
   missing-step tests fail, validator never executes checks); existing
   transparency/evidence checks remain green.
5. `docs/evals/diagrams-assurance.md` records exact model-free commands/
   results/limits, registry owner/source/status matrix, render review notes/
   limits and observed-vs-unobserved claims; only the 16 declared files change;
   listed tests, full lib tests, `tsc --noEmit`, `boundaries`,
   `check-catalog`, `check-capability-transparency`, `check-evidence` and
   `spec-check` pass.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST add canonical D1 product-model SVG
  (`docs/diagrams/product-model.svg`, editable/static with viewBox/title/desc/
  accessible text equivalent/semantic legend/no scripts or external assets and
  <=7 major nodes, showing intent/authority -> agent knowledge+contracts ->
  checks/observations -> evidence -> decision/feedback risk-proportional
  optional flow), D2 C4-style system-context Mermaid and D3 actual component/
  architecture Mermaid in `docs/architecture.md` (real paths/import direction/
  legacy exceptions, current-vs-proposed legend, local boundary/no network-
  model by default, actual documented hosts), and D5 evidence-lifecycle Mermaid
  in `contracts/evidence/README.md` (obligation/policy -> eligible predicate ->
  observed execution -> observation/receipt -> freshness/relevance/lineage ->
  review/gate separating authority/assessment/enforced-gate exits/current-
  subject/immutable-parent per ADR-0009/#107, no PKI/sandbox claim); link D1
  from README and owning docs; retain existing service blueprint and fix
  baseline V2.18/V2.21 drift claims truthfully without unsupported feature/
  integration claims. It MUST update `docs/diagrams/README.md` registry for
  D1/D2/D3/D5 and retained existing blueprint with required ID/owner/source/
  status/current-vs-proposed/model-ADR-test/regeneration/review-trigger fields
  and canonical inline-Mermaid/SVG/no-duplicate rule. It MUST implement pure
  dependency-free deterministic `scripts/lib/docs-assurance.mjs` and thin
  read-only `scripts/check-docs-assurance.mjs` with CLI exit 0/1/2 and tests
  `scripts/lib/docs-assurance.test.mjs` validating internal relative links/
  anchors/images (code fences ignored/external advisory), registry/reference
  drift, SVG well-formedness/accessibility/security (no script/event/
  javascript/foreignObject/external-remote refs), Mermaid structural/canonical
  conventions/duplicate/missing sources, claim/obsolete-command fixture hooks
  without duplicating capability transparency rules, read-only/no network/
  renderer/model/snippet execution and scoped real docs/historical exemptions.
  It MUST add only `docs:check` in `package.json`, preserve legacy scripts/no
  dependency-lockfile changes, wire `docs:check` as a required existing
  validate-job step without `continue-on-error` preserving existing steps/
  permissions/pinned actions, and update `scripts/lib/check-catalog.mjs`/tests/
  `docs/evals/check-catalog.md` for the new required check (15 checks/4
  profiles; negative drift/missing-step fixtures fail, validator never
  executes checks). It MUST create `docs/evals/diagrams-assurance.md` with
  exact model-free commands/results/limits, registry matrix, render-review
  notes/limits (observed vs unobserved) and update check-catalog evidence
  truthfully; static syntax checks MUST NOT be claimed to prove architecture
  semantic correctness. It MUST NOT add D4 context map/full D6–D11 portfolio,
  dependencies/devDependencies/lockfile changes, renderer/docs site/docs
  framework/plugin, network/external-link enforcement/renderer service, paid/
  model draw, architecture/ADR/contract/schema/CLI/code/behavior/activation
  changes, service-blueprint SVG replacement/full docs redesign (#113), new CI
  jobs beyond existing validate step, docs/pipeline policy change, global/user
  mutation, tags/auto-publish or historical docs/specs/runs/evals rewrite; it
  MUST NOT edit `docs/README.md` (deferred SPEC-0036 claims that file; horizon
  closure bookkeeping handles its navigation update). It SHOULD reuse existing
  transparency/evidence/check-catalog helpers and conventions, keep checks
  deterministic/minimal/scoped, preserve provenance/backlinks and record
  honest render/claim limits.
- Entities: D1 product-model editable SVG with accessible title/desc/text
  equivalent/legend; D2 C4-style system context; D3 actual component
  architecture/import direction/legacy exceptions/current-vs-proposed; D5
  evidence lifecycle/authority-assessment-enforced gate/current-subject/
  immutable-parent; diagram registry fields ID/owner/source/status/current-or-
  proposed/model-ADR-test/commit/regeneration/review trigger; canonical
  inline-Mermaid-vs-SVG/no duplicate; README/architecture/evidence/registry/
  service-blueprint links; docs assurance pure parser/checker for internal
  relative links/anchors/images/code fences/external-advisory/registry drift/
  SVG well-formedness/accessibility/security/Mermaid structural conventions/
  claim-obsolete fixture hooks; read-only exit 0/1/2; `docs:check` script,
  validate-job required step, check-catalog 15 checks/4 profiles/negative
  drift tests; docs/evals evidence/render-review limits; no D4/D6-D11/deps/
  renderer/docs site/architecture code changes/docs README edit.
- Approach: Inspect existing architecture, evidence README, diagrams registry,
  service blueprint, transparency/check-catalog helpers and workflows; write
  red docs-assurance tests for link/anchor/registry/SVG/Mermaid/read-only
  fixtures; implement pure checks/CLI and baseline diagrams/registry/links/
  drift fixes; wire docs:check/catalog/validate step/docs evidence; run all
  gates/spec-check; update spec Results/status implemented; commit locally.
- Structure: `docs/diagrams/product-model.svg`, `docs/diagrams/README.md`,
  `docs/architecture.md`, `contracts/evidence/README.md`,
  `docs/product/service-blueprint.md`, `README.md`,
  `scripts/lib/docs-assurance.mjs`, `scripts/lib/docs-assurance.test.mjs`,
  `scripts/check-docs-assurance.mjs`, `scripts/lib/check-catalog.mjs`,
  `scripts/lib/check-catalog.test.mjs`, `package.json`,
  `.github/workflows/skills.yml`, `docs/evals/check-catalog.md`,
  `docs/evals/diagrams-assurance.md`, this spec. No changes to docs/README.md,
  architecture code/contracts/schemas/CLI/runtime/eval harness, existing
  service-blueprint.svg, dependencies/lockfile, docs/pipeline, release
  workflow/other workflows, historical specs/runs/evals, or D4/D6-D11.
- Operations: Step 1 red tests for docs assurance link/anchor/registry/SVG/
  Mermaid/CLI negative fixtures; inspect existing docs/registry/blueprint/
  checks. Step 2 implement pure checks/CLI and baseline D1/D2/D3/D5 diagrams,
  registry entries, README/owner links and truthful service-blueprint drift
  fixes; run tests green + docs check real repo. Step 3 add docs:check package
  script, validate workflow step, check-catalog/tests/docs parity. Step 4 write
  docs/evals/diagrams-assurance.md exact commands/results/limits/render notes,
  update spec Results/status implemented, run listed gates/spec-check `--base
  HEAD~1`, confirm 16 declared files changed, commit locally. No push/tag.
- Norms: Model-free deterministic checks, accessible neutral visuals/text
  equivalents/semantic legends, honest current-vs-proposed/authority/observed-
  vs-reviewed claims, architecture boundaries/rules, no new deps/renderer,
  minimal scoped edits preserving provenance, Conventional Commit locally,
  no push.
- Safeguards: Never add dependencies/renderer/docs site/scripts outside
  declared `docs:check` scope; never execute snippets/network/render in
  docs-assurance; never allow scripts/external assets/event handlers/remote
  href/foreignObject in SVG; never present planned/unapproved integrations or
  #106 target as shipped; never make static syntax checks claim semantic
  architecture proof or claim render review not performed; never edit
  docs/README.md or historical specs/runs/evals; never mutate global/user/
  repo outside declared files; keep temp fixtures/evidence clean.
- Tests: pure docs assurance current repo positive; broken internal link/
  anchor/image and code-fence-ignored-link/external advisory fixtures; Mermaid
  malformed/empty/unrecognized/duplicate/missing-registry-block; SVG malformed/
  missing viewBox/title/desc/script/event/javascript/external-href/foreignObject/
  remote-asset; registry missing field/duplicate ID/missing source/wrong
  status/wrong availability or obsolete command fixture/reuse transparency
  parity; CLI exit 0/1/2/read-only/no writes/no network/model/execution; real
  docs:check pass; check-catalog current/negative drift/missing-step tests;
  transparency/evidence/full gates; spec-check.

## Results

Implemented the bounded V2.26.0 docs and diagram baseline slice (16 declared
files changed; no dependency/lockfile, architecture/ADR/contract/schema/CLI/code
behavior, `docs/README.md`, D4/D6–D11, service-blueprint SVG replacement, policy,
paid draw, tag or push):

- **F0 diagrams/registry/docs:** added editable safe accessible D1
  `docs/diagrams/product-model.svg` (viewBox, title/desc, role/aria, neutral
  palette, five major stage nodes plus legend, semantic/authority/effects
  legend, no scripts/event/javascript/data/remote href/foreignObject/external
  assets) linked from `README.md`; added D2 system-context and D3 current
  component-architecture Mermaid blocks (with separate not-shipped proposed
  ADR-0007/0008 direction) in `docs/architecture.md`; added D5 evidence-lifecycle
  Mermaid and authority/assessment/enforced-gate/current-subject/immutable-parent
  limits in `contracts/evidence/README.md`; updated `docs/diagrams/README.md`
  registry for D1/D2/D3/D5 plus retained proposed service blueprint with
  ID/title/owner/source/status/model-ADR-test/regeneration/review-trigger/
  accessible-text metadata, canonical inline-Mermaid-vs-SVG/no-duplicate rule
  and D1 accessible text; fixed V2.18/V2.21 Explore/experiment/CLI4/availability
  drift in `docs/product/service-blueprint.md` while retaining the existing
  service-blueprint SVG.
- **F1 docs assurance:** added pure dependency-free deterministic
  `scripts/lib/docs-assurance.mjs` (internal relative link/anchor/image checks
  with GitHub-compatible anchors, fenced/inline-code ignore and external
  advisory; registry parse/validation and required baseline IDs; SVG
  well-formedness/accessibility/security; Mermaid fence/kind/declaration/body/
  canonical-ID/registry checks; availability and obsolete-command fixture hooks
  reusing the shared transparency availability vocabulary) and thin read-only
  `scripts/check-docs-assurance.mjs` (deterministic text/JSON, exit 0/1/2,
  scoped canonical docs, historical specs/runs/evals exempt, no writes/network/
  renderer/model/snippet execution). Added 14 positive/negative/CLI/read-only
  tests in `scripts/lib/docs-assurance.test.mjs` (red first, then green).
- **F2 CI/catalog/evidence:** added only `docs:check` in `package.json`; added
  required `node scripts/check-docs-assurance.mjs` validate step without
  `continue-on-error` in `.github/workflows/skills.yml` preserving existing
  steps/pins/permissions; updated `scripts/lib/check-catalog.mjs`/tests and
  `docs/evals/check-catalog.md` for the new required `docs-check` check
  (15 checks/4 profiles/7 differences) with drift/missing-step/
  continue-on-error/missing-script negative fixtures; added
  `docs/evals/diagrams-assurance.md` with exact model-free commands/results,
  registry matrix, fixture coverage, observed-vs-unobserved render notes and
  residual limits (static syntax checks do not prove diagram semantic
  correctness; independent reviewer and source/ADR references remain; external
  links advisory; no renderer/docs site).

Observed gates: `node --test scripts/lib/docs-assurance.test.mjs` exit 0
(`tests 14, pass 14, fail 0`); `node scripts/check-docs-assurance.mjs` exit 0
(`ok docs assurance — 6 documents, 2 SVG diagrams, 4 Mermaid blocks, 2 external
links advisory (not fetched); 0 errors, 0 warnings`); `node --test
scripts/lib/check-catalog.test.mjs` exit 0 (`tests 11, pass 11, fail 0`);
`node scripts/check-catalog.mjs` exit 0 (`ok check catalog — 15 checks, 4
profiles, 7 intentional differences; 0 errors, 0 warnings`); `node --test
scripts/lib/*.test.mjs` exit 0 (`tests 547, pass 547, fail 0`); `node
scripts/check-capability-transparency.mjs` exit 0 (`ok capability transparency —
6 documents checked`); `npx tsc --noEmit` exit 0 (`TypeScript: No errors
found`); `npm run --silent boundaries` exit 0 (`no dependency violations found
(129 modules, 385 dependencies cruised)`); `node scripts/check-evidence.mjs`
exit 0 (`6 documents, 0 errors, 0 warnings`); `node scripts/spec-check.mjs
--spec docs/specs/active/SPEC-0186-baseline-architecture-diagrams-and-docs-assurance.md
--base 64a704b` exit 0 after the local commits. `git diff --name-only 64a704b`
lists exactly the 16 declared files. Render review is static/source-only;
GitHub desktop/mobile/light/dark rendering and live CI remain unobserved, and
external links are advisory/unfetched.

Review follow-up correction (post-approval LOW findings): added explicit
regression fixtures/assertions for `svg-missing-role`, the declaration-only
Mermaid `content.length < 2` body branch distinct from zero-content, an
explicitly Mermaid-labeled unclosed fence, and reject multiple SVG root elements
plus leading/trailing non-whitespace text outside the root in
`parseXml`/`validateSvg` while both current repository SVGs remain clean. Reran
the docs-assurance test (`tests 14, pass 14, fail 0`), real docs check (clean),
full lib suite (`tests 547, pass 547, fail 0`), catalog/transparency/typecheck/
boundaries/evidence gates and spec-check both from `HEAD~1` and base `64a704b`.
