---
id: SPEC-0188
title: README redesign and consumer documentation information architecture
status: implemented
priority: high
milestone: V2.26.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-214
profile: feature
created_at: 2026-12-18
updated_at: 2026-12-18
source_docs:
  - backlog/tasks/task-214 - docs-README-redesign-and-consumer-documentation-information-architecture.md
  - https://github.com/ricardowendell/peritia/issues/113
  - https://github.com/ricardowendell/peritia/issues/114
  - https://github.com/ricardowendell/peritia/issues/71
  - https://github.com/ricardowendell/peritia/issues/115
  - README.md
  - docs/guides/getting-started.md
  - docs/guides/use-cases/README.md
  - docs/guides/release-archive.md
  - docs/cli.md
  - docs/capabilities.md
  - docs/roadmap.md
  - docs/diagrams/README.md
  - docs/product/service-blueprint.md
  - CONTRIBUTING.md
  - SECURITY.md
  - package.json
depends_on:
  - SPEC-0186-baseline-architecture-diagrams-and-docs-assurance
  - SPEC-0187-public-contributor-experience-and-onboarding
blocks: []
files:
  - README.md
  - docs/guides/getting-started.md
  - docs/guides/use-cases/README.md
  - docs/guides/release-archive.md
  - docs/cli.md
  - docs/capabilities.md
  - docs/roadmap.md
  - docs/evals/readme-information-architecture.md
  - docs/specs/active/SPEC-0188-readme-and-consumer-documentation-information-architecture.md
tests:
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-evidence.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0188-readme-and-consumer-documentation-information-architecture.md
---

# SPEC-0188: README redesign and consumer documentation information architecture

> **V2.26.0 #113 P1 PROD5; depends SPEC-0186 diagrams/docs assurance + SPEC-0187
> contributor onboarding.** Turns README into a concise, credible public landing
> page with verified first-result snippets, canonical D1 diagram link, compact
> capability/use-case map, honest evidence/limits and Diataxis navigation;
> relocates detailed history/reference into existing canonical owners with
> backlinks/provenance preserved; fixes stale contradictions without a docs
> site/framework/dependencies/history rewrite. `docs/README.md` update is
> applied during V2.26.0 closure bookkeeping because deferred SPEC-0036 claims
> that path; implementation does not edit it.

## Purpose

README is now 866 lines/~43KB and acts as a second manual/horizon ledger:
it duplicates long capability/availability/evidence/release history, uses
stale claims (e.g. CLI4/availability wording, service-blueprint Explore drift),
and makes the first useful result hard to find. #113 requires a concise public
GitHub landing page backed by canonical owners (`docs/cli.md`,
`docs/capabilities.md`, `docs/guides/*`, `docs/roadmap.md`,
`docs/architecture.md`, `docs/diagrams/README.md`, SECURITY/CONTRIBUTING)
while preserving evidence, limits and historical records through relocation/
backlinks. SPEC-0186 delivered diagrams/docs checks and SPEC-0187 contributor
surfaces; this slice completes consumer IA and verifies copyable examples,
render review notes and before/after findability model-free.

## User Outcome

A new visitor lands on a concise README (target ~150–220 lines, not a strict
quota if justified) that states what Peritia is/is not, shows honest actual
badges, explains four outcomes, links the canonical D1 product model, gives
supported prerequisites and safe copy-paste five-minute snippets verified on a
clean checkout/archive (read-only doctor/plan first; explicit init/apply write
authorization; clear expected observed result; no literal `<sha256:...>`
redirection), offers a compact Discover/Engineer/Assure/Explore/Improve map
with canonical links, summarizes model-free vs behavioral evidence/limitations/
supported hosts/platforms/distribution/SECURITY honestly without inflated
success or release promises, and routes into structured docs/contributing/
support. Detailed history/reference survives in existing canonical docs with
backlinks/anchors; links/claims pass docs assurance/transparency/catalog
checks; exact before/after length/findability/render/snippet evidence and
honest unverified limits are recorded. No docs framework/site/dependencies/
history rewrite or `docs/README.md` edit in implementation.

## Scope

- **F0 — concise README landing page (`README.md`).**
  - Preserve H1 Peritia and tagline "Knowledge into capability. Capability into
    evidence." plus one-sentence local capability-library description; clearly
    not an agent host/orchestrator/not mandatory full PDLC/no decorative stock/
    AI art/optional restrained wordmark only if useful.
  - Status badges: actual CI workflow badge/link, MIT, Node 24+; no
    released-product version claim until a published artifact exists (#71);
    never label a horizon as released; link badges to real destinations, no
    coverage/production-certification claim unless measured.
  - Why Peritia: four concise outcomes (Build the right thing/discovery,
    Preserve intent/decisions-obligations, Build it correctly/verification,
    Experiment and learn/risk-proportionate) + one concrete example of what an
    agent does differently; distinguish deterministic conformance from outcome
    benefit; no generic marketing claims.
  - How it works: one canonical concise product D1 diagram from
    `docs/diagrams/README.md`/SPEC-0186 (link/embed source, accessible text
    equivalent/legend, link to deeper architecture), explicit caller authority
    and optional workflow; no duplicate diagram copy.
  - Try it in five minutes: supported Node/host prerequisites; safe copy-paste
    shell for checkout preview/archive as available (no published release claim
    before #71 human publication); show read-only install/doctor/plan/first
    useful interaction first and explicit init write; apply only after
    inspecting exact plan; no literal `<sha256:...>` shell redirection—show
    saving/inspecting plan or actual digest extraction safely; include expected
    observable output/first useful interaction (e.g. host `find-blind-spots`
    inspect repo/ask one microdecision before changes or shipped CLI example),
    link manual per-skill fallback/recovery/rollback separately; every snippet
    verified in disposable project/isolated HOME against shipped commands;
    mark live host behavior unverified if not measured.
  - Compact Capabilities/use cases map (Discover/Engineer/Assure/Explore/
    Improve: problem/outcome/canonical capability/one guide; profile/host
    support separate; no duplicated long availability paragraphs or every-skill
    list unless linked/collapsible); Evidence and limitations honest summary
    (model-free vs behavioral/external outcomes, sample size/commit, no
    inflated success/no sandbox/global writes; activation supported project-
    locally, distribution preview/draft status, supported hosts/platforms,
    Ordito not shipped, link SECURITY/exact evidence); Documentation map
    (Getting started/tutorials, how-to, reference CLI/schema/diagnostics/
    compatibility, explanation architecture/evidence/why, contributor guide,
    release notes/roadmap; history out of landing page); concise contributing/
    support/license links; optional one-sentence horizon roadmap not release
    promise; no giant dense first-screen table.
  - Keep README accessible GitHub Markdown (not dashboard/image-text-only);
    target 150–220 lines but prioritize clarity/credible content over hard
    quota; preserve tagline/essential links/anchors; docs navigation uses
    existing docs/README map (closure updates current state/owner map);
    assign claim owners to canonical CLI/capabilities/glossary/architecture/
    catalog/release/security/diagrams sources; no duplicate authored canonical
    inventory.

- **F1 — relocate detailed content into existing canonical owners with
  provenance/backlinks (`docs/guides/getting-started.md`,
  `docs/guides/use-cases/README.md`, `docs/guides/release-archive.md`,
  `docs/cli.md`, `docs/capabilities.md`, `docs/roadmap.md`).**
  - Move/deduplicate unique detailed README reference/history/availability/
    evidence/integration/development-harness/package identity content into
    existing canonical docs (roadmap for release/horizon history/status;
    capabilities for long capability/availability/evidence tables; guides for
    onboarding/use-cases/manual/fallback/rollback/upgrade; CLI for flags/exit/
    compatibility; release guide for archive/package/distribution; etc.) rather
    than deleting provenance or creating new competing docs; preserve
    historical records/anchors/backlinks and cross-links from README/guides/
    canonical owners. Do not duplicate canonical diagrams/inventories; link to
    canonical owner where one exists.
  - Fix known current-doc contradictions relevant to consumer navigation
    (e.g. V2.18 Explore/experiment claims, V2.21 CLI4/availability wording and
    stale delivered/planned distinctions; reconcile with current shipped V2.25
    archive draft workflow/no published artifact); keep docs/README map update
    in V2.26 closure bookkeeping (SPEC-0036 legacy claim; implementation does
    not edit it) and avoid contradictions with it; ensure README/docs links/
    anchors/diagram registry references pass `docs:check`, transparency/catalog/
    evidence checks remain green with negative fixtures unchanged; report claim
    owner matrix in evidence.

- **F2 — verified snippets, information-architecture evidence and render notes
  (`docs/evals/readme-information-architecture.md`).**
  - Execute every copyable README shell snippet/model-free workflow in a
    disposable temp project/copy and isolated HOME/temp root (checkout preview
    and extracted archive as applicable; no paid/model/network behavioral call;
    no global/real project mutation; cleanup temp fixtures), including explicit
    write authorization/refusal of wrong/stale plan/digest where shown and
    expected observable first interaction/output. If host-specific live behavior
    (OpenCode/Copilot/Claude) is not exercised, state that clearly as
    unverified/host stub or documented expectation rather than measured claim.
  - Record in `docs/evals/readme-information-architecture.md`: exact before/
    after README line/byte sizes and section/heading changes; search/findability
    measurements/tasks for prerequisites, install/clone, first useful result,
    rollback/recovery, CLI reference, capabilities, evidence/limits, security,
    contributing; an external/clean-room reader task without private PDLC
    (if no real external reader performed, record honest model-free scripted
    path/link coverage and mark human external validation unverified—do not
    fabricate a participant/outcome); GitHub desktop/mobile/light/dark render
    review notes (what actually observed via actual GitHub/Markdown render or
    reviewed preview vs unobserved; no claim of automated visual pass);
    claim-owner matrix (capability/CLI/availability/distribution/host
    support/security/evidence/limits -> canonical owner), snippet commands/
    results/limits, docs-assurance/catalog/transparency/evidence commands/
    results, residual limitations and no production-certification/behavioral
    superiority/release promise.

## Non-Goals

- No docs site/framework/static-site generator/theme/dependency/Mermaid
  renderer/image generation/AI art/new runtime or dev dependency/lockfile/
  package script/CI workflow/policy change; no heavyweight new documentation
  set beyond existing docs; no duplicate canonical capability/CLI/diagram/
  evidence inventories.
- No released-version/npm/registry/published-tarball/global-installer claim
  before #71 human publication; no horizon presented as release artifact; no
  production certification/coverage/behavioral superiority/external outcome/
  sandbox/PKI claim; no unverified host/live render/external participant
  claims.
- No history rewrite/deletion of provenance/specs/runs/evals; no README
  historical evidence loss (only relocate with backlinks); no
  docs/product/service-blueprint.md rewrite beyond SPEC-0186 baseline drift
  (SPEC-0188 may link but not alter architecture); no docs/README.md edit
  (deferred SPEC-0036 claim; V2.26 closure bookkeeping applies current-state/
  navigation update); no code/CLI/contract/schema/skill/eval-harness/activation
  behavior change; no global/user/real project mutation, paid/model/network
  draw, tag or frozen-artifact rewrite.

## Acceptance Criteria

1. README is a concise credible accessible landing page (target ~150–220 lines,
   justified if longer) with tagline/description, actual honest badges/no
   released-version claim, four outcomes, canonical D1 diagram link/accessible
   text, supported prereqs + verified Try-in-five-minutes snippets with
   explicit write authorization/expected observable result/no literal
   `<sha256:...>` redirection, compact capability/use-case map with canonical
   links, honest evidence/limits/security/distribution/host/platform summary
   (no sandbox/global writes/Ordito shipped/inflated success), Diataxis docs
   navigation, concise contributing/support/license links; no giant dense
   table/first-screen history.
2. Detailed README reference/history/availability/evidence/integration content
   is relocated to existing canonical owners with provenance/backlinks/
   anchors preserved (no deletion/duplicate canonical inventories); owner docs
   (`docs/guides/getting-started.md`, use-cases README, release guide,
   CLI, capabilities, roadmap) updated consistently; stale V2.18/V2.21/CLI4/
   availability/distribution contradictions fixed truthfully; claim-owner
   matrix assigned to canonical CLI/capabilities/glossary/architecture/catalog/
   release/security/diagrams/evidence sources; docs/README map update noted as
   V2.26 closure bookkeeping (not edited here).
3. Every copyable README shell snippet/first useful path is model-free tested
   in disposable temp project/copy with isolated HOME/temp root on clean
   checkout/archive as appropriate (explicit init/apply write authorization;
   wrong/stale plan/digest refusal/recovery/rollback where shown; no paid/
   model behavioral call/global-real mutation; cleanup); expected observable
   result documented; live host behavior marked unverified if not measured;
   no secrets/credentials/unsafe shell practices.
4. `docs/evals/readme-information-architecture.md` records exact before/after
   line/byte/section changes, findability measurements/tasks for prereq/install/
   first result/rollback/CLI/capabilities/evidence/security/contributing,
   honest external/clean-room path coverage (no fabricated participant),
   observed-vs-unobserved GitHub desktop/mobile/light/dark render notes,
   claim-owner/canonical-link matrix, snippet/check commands/results/limits,
   residual gaps/no production/behavioral claim.
5. `node scripts/check-docs-assurance.mjs`, `node scripts/check-catalog.mjs`,
   `node scripts/check-capability-transparency.mjs`, full lib tests,
   `npx tsc --noEmit`, `npm run --silent boundaries`, `node
   scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec
   docs/specs/active/SPEC-0188-readme-and-consumer-documentation-information-architecture.md`
   pass; only the 9 declared files change; no docs/README edit or docs site/
   deps/runtime/history rewrite.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST rewrite `README.md` into a concise
  credible accessible GitHub Markdown landing page (target ~150–220 lines,
  justified if longer) preserving tagline "Knowledge into capability. Capability
  into evidence." and one-sentence local capability-library positioning (not
  agent host/orchestrator/not mandatory PDLC), with actual CI/MIT/Node24+
  badges and no released-version claim before #71 publication, four outcomes
  + concrete agent example distinguishing deterministic conformance from outcome
  benefit, canonical D1 product-model link/accessible text from
  docs/diagrams/README.md/registry with caller authority/optional workflow,
  supported prerequisites, verified Try-it-in-five-minutes snippets (clean
  checkout/archive as available; read-only install/doctor/plan/first useful
  interaction first; explicit init write; apply only after inspecting exact
  plan/digest safely with no literal `<sha256:...>` redirection; separate
  manual fallback/recovery/rollback links; exact shipped commands/expected
  observable first result; mark live host behavior unverified if not measured),
  compact Discover/Engineer/Assure/Explore/Improve capability/use-case map with
  canonical links/no duplicated availability paragraphs, honest model-free vs
  behavioral evidence/limits/sample/commit/no inflated success/no sandbox/
  global writes/project-local activation/distribution preview-draft status/
  supported hosts-platforms/Ordito not shipped/SECURITY link, Diataxis docs
  navigation and concise contributing/support/license links, optional
  one-sentence horizon roadmap non-release-promise; no giant dense first-screen
  table/history ledger. It MUST relocate/deduplicate detailed README
  reference/history/availability/evidence/integration/development-harness/
  package-identity content into existing canonical owners
  (`docs/guides/getting-started.md`, `docs/guides/use-cases/README.md`,
  `docs/guides/release-archive.md`, `docs/cli.md`, `docs/capabilities.md`,
  `docs/roadmap.md`) with provenance/backlinks/anchors preserved rather than
  deleting history/creating duplicate canonical inventories; fix stale
  V2.18/V2.21/CLI4/availability/distribution contradictions truthfully and
  assign claim owners to canonical CLI/capabilities/glossary/architecture/
  catalog/release/security/diagrams/evidence sources, without editing
  `docs/README.md` (deferred SPEC-0036 claim; V2.26 closure bookkeeping applies
  its concise current-state/navigation update). It MUST test every copyable
  README shell snippet/model-free first-useful path in a disposable temp
  project/copy with isolated HOME/temp root on clean checkout/archive as
  appropriate (explicit init/apply write authorization; wrong/stale plan/digest
  refusal/recovery/rollback where shown; no paid/model/network behavioral call,
  no secrets/credentials/unsafe shell, no global/real project mutation;
  cleanup) and record exact commands/results/limits/expected observable
  results. It MUST create `docs/evals/readme-information-architecture.md` with
  exact before/after line/byte/section sizes and heading changes, findability
  measurements/tasks for prerequisites/install/first result/rollback/CLI
  reference/capabilities/evidence-limits/security/contributing, honest
  external/clean-room reader path coverage (no fabricated participant/outcome;
  if no real external reader performed mark human validation unverified),
  observed-vs-unobserved GitHub desktop/mobile/light/dark render review notes,
  canonical claim-owner/link matrix, snippet/check commands/results/limits and
  residual gaps/no production-certification/behavioral-superiority/release
  promise. It MUST NOT add docs site/framework/static-site generator/theme/
  dependency/Mermaid renderer/image generation/AI art/new runtime or dev
  dependency/lockfile/package script/workflow/policy change/duplicate new docs
  set; MUST NOT claim released version/npm/registry/tarball/global installer/
  production certification/coverage/behavioral superiority/external outcome/
  sandbox/PKI/unverified host-live render/external participant; MUST NOT
  rewrite/delete history/provenance/specs/runs/evals, edit `docs/README.md`,
  change architecture/code/CLI/contracts/schema/skills/eval harness/activation
  behavior, mutate global/user/real projects, leave temp files, use paid/model/
  network draw, tag or rewrite frozen artifacts; all links/anchors/canonical
  diagram references/claims MUST pass docs assurance, capability transparency,
  catalog and evidence checks with existing negative fixtures unchanged. It
  SHOULD keep README accessible GitHub Markdown, concise/owner-linked without
  duplicating canonical inventories, preserve tagline/essential links/anchors,
  reuse existing canonical docs/command catalog/diagram registry, and report
  honest observed-vs-unverified limits.
- Entities: README landing page/tagline/positioning; actual CI/MIT/Node24+
  badges/no released-version claim; four outcomes; canonical D1 product-model
  link/accessible text/caller authority/optional flow; supported prerequisites;
  Try-it-in-five-minutes copyable snippets/checkout preview/archive/read-only
  doctor-plan-first/explicit init-apply authorization/no literal `<sha256:...>`
  redirection/expected observable first result/manual fallback/recovery-rollback
  links/live host unverified; compact Discover/Engineer/Assure/Explore/Improve
  capability-use-case map; honest model-free-vs-behavioral evidence/limits/
  sample-commit/no inflated success/no sandbox-global writes/project-local
  activation/release preview-draft status/supported hosts-platforms/Ordito not
  shipped/SECURITY; Diataxis navigation/owner/claim matrix/docs map (closure
  bookkeeping); detailed content relocation/provenance/backlinks/anchors into
  docs/guides/getting-started/use-cases/release-archive/CLI/capabilities/
  roadmap; stale V2.18/V2.21/CLI4/availability fixes; before/after line-byte/
  heading evidence; findability tasks/time; honest external/clean-room path
  coverage/no fabricated participant; observed-vs-unobserved GitHub desktop/
  mobile/light-dark render review notes; snippet/check commands-results-limits;
  no docs site/framework/deps/scripts/policy/history rewrite/docs README edit/
  release promise/paid-model/global-mutation/tag.
- Approach: Inspect README current 866-line structure/sections, canonical
  owners/CLI/capabilities/roadmap/guides/diagrams registry/service blueprint,
  docs assurance/transparency/catalog checks, release status; design concise
  README wireframe/owner map and relocation mapping; move unique detail to
  canonical owners with backlinks/anchors; verify/test snippets in temp
  projects/isolated HOME against clean checkout/archive; run docs/claims checks;
  write information-architecture evidence/render notes/limits; update spec
  Results/status implemented; run gates/spec-check; commit locally.
- Structure: `README.md`, `docs/guides/getting-started.md`,
  `docs/guides/use-cases/README.md`, `docs/guides/release-archive.md`,
  `docs/cli.md`, `docs/capabilities.md`, `docs/roadmap.md`,
  `docs/evals/readme-information-architecture.md`, this spec. No changes to
  docs/README.md (closure bookkeeping), diagrams/registry/architecture/
  contracts/code/CLI/package/workflow/scripts/dependencies/lockfile/policy/
  skills/eval harness/activation/frozen artifacts.
- Operations: Step 1 inspect README sections/canonical owners/checks/release
  status and measure before line/byte counts; design wireframe/owner map/
  relocation mapping. Step 2 move unique detailed content to canonical owners
  with backlinks/anchors/preserved provenance; rewrite README concise truthful
  sections/links/diagram/capabilities/evidence-limits/try-it snippets. Step 3
  run docs assurance/transparency/catalog/evidence checks; fix stale
  contradictions; test every README snippet in disposable temp project/copy/
  isolated HOME on clean checkout/archive, capturing actual results/limits;
  optionally inspect GitHub/Markdown render if available (otherwise mark
  unobserved); measure after sizes/findability/scripted clean-room path. Step 4
  write `docs/evals/readme-information-architecture.md` exact commands/
  results/limits/render notes/owner matrix; update spec Results/status
  implemented; run listed gates/spec-check `--base HEAD~1`, confirm only 9
  declared files changed; commit locally Conventional Commit; no push/tag.
- Norms: Honest public product voice, accessible GitHub Markdown/no dense
  dashboard/image-only text, canonical-owner links/no duplicate inventories,
  preserve provenance/history, verified snippets/model-free evidence,
  documented observed-vs-unverified render/host/external reader limits,
  Conventional Commit locally, no push.
- Safeguards: Never add docs site/framework/deps/scripts/CI/policy or new
  duplicate docs set; never claim published release/version/npm/tarball/global
  installer/production certification/coverage/behavioral superiority/external
  outcome/sandbox-PKI/unverified host-live behavior/render/external
  participant; never request secrets/credentials or run paid/model/network
  calls; never mutate global/user/real projects or leave temp fixtures; never
  delete/rewrite history/provenance/specs/runs/evals; never edit docs/README.md
  or files outside 9 declared; keep commands actual shipped/canonical; keep
  existing check negative fixtures green.
- Tests: docs-assurance links/anchors/diagram registry/README references/current
  repo pass; capability transparency/catalog/evidence checks pass; README
  snippet execution in disposable temp project/isolated HOME/checkout/archive
  actual outputs/exit/state/cleanup/no global mutation; stale-plan/digest
  refusal/rollback where shown; owner/claim matrix and before-after/findability
  evidence consistency; render notes honesty/no unobserved claims; full lib
  tests/tsc/boundaries/spec-check.

## Results

Implemented in the 9 declared files on 2026-12-18; model-free evidence is in
[`docs/evals/readme-information-architecture.md`](../../evals/readme-information-architecture.md).

- **README (`F0`):** Rewrote `README.md` from 895 lines/60,403 bytes to 187
  lines/21,170 bytes (within the ~150–220 line target). Preserves `# Peritia`,
  the tagline "Knowledge into capability. Capability into evidence." and a
  concise local capability-library positioning (not an agent host, orchestrator
  or mandatory full PDLC), actual skills-workflow/MIT/Node 24+ badges with no
  released-version claim, four outcomes plus a concrete `find-blind-spots` /
  review-gate example distinguishing deterministic conformance from outcome
  benefit, canonical D1 product model SVG/registry link with accessible text
  and caller authority/optional flow, verified Try-it-in-five-minutes shell
  blocks (`checkout` checks, explicit init write plus read-only doctor/plan,
  exact-digest apply after inspection and rollback, first useful interaction
  prompt, preview archive build/verify/cleanup; no `<sha256:...>` placeholder
  redirection), compact Discover/Engineer/Assure/Explore/Improve map with
  canonical links and skills.index link, honest model-free vs behavioral/
  outcome evidence and limitations (no superiority/coverage/production
  certification, project-local writes, POSIX scope/same-user limits,
  preview/draft distribution status, no sandbox/global writes, hosts/platforms,
  Ordito not shipped, SECURITY link), Diataxis documentation map linking
  `docs/README.md` (closure bookkeeping noted, not edited), concise
  contributing/support/license links and a one-sentence non-release-promise
  roadmap pointer. Preserved required anchors (`#capabilities`, `#how-it-works`,
  `#integration`, `#package-identity-and-distribution`, `#limitations`,
  `#assertions` with the closed assertion table required by
  `scripts/lib/evals/kinds.test.mjs`).
- **Relocation/fixes (`F1`):** Detailed README use-case/skill-trigger content
  moved to `docs/guides/use-cases/README.md`; detailed first-run/manual
  fallback/rollback/host-integration/first-interaction notes to
  `docs/guides/getting-started.md`; package identity/distribution history to
  `docs/guides/release-archive.md#package-identity-and-distribution`; CLI
  summary provenance to `docs/cli.md`; capability/availability claim ownership
  to `docs/capabilities.md`; delivered-horizons history to `docs/roadmap.md`,
  with backlinks/provenance preserved and no history deletion. Fixed stale
  V2.18 Explore "planned" wording, V2.21 CLI4 read-only heading/scope wording,
  CLI0–CLI4 availability claims, and V2.25 preview/draft distribution wording;
  updated roadmap V2.26.0 status to implemented with closure bookkeeping
  pending. `docs/README.md` was not edited (deferred SPEC-0036 closure update);
  service blueprint was already fixed by SPEC-0186 and not re-edited.
- **Verification (`F2`):** Every README shell block was run model-free in a
  disposable temp copy with isolated HOME and a local `file://` clone substitute
  (network clone unverified): checkout CLI checks, explicit init profile write
  and repeat-init refusal, read-only doctor/plan, wrong-digest/missing-`--yes`/
  stale-plan refusal with zero writes, authorized apply/rollback state, and
  preview archive build/verify/cleanup all passed; isolated HOME stayed
  unchanged and temp dirs were removed. First useful interaction prompt is
  text-only; live host behavior was not exercised and is recorded unverified.
  Render desktop/mobile/light/dark and GitHub visual rendering were not
  observed and are recorded unverified; no external human participant was
  fabricated. Claim-owner matrix, exact before/after metrics, findability
  queries, 9/9 scripted clean-room path coverage and residual limits are in the
  evidence page.
- **Gates:** `node scripts/check-docs-assurance.mjs` (6 docs, 2 SVG, 4 Mermaid,
  0 errors/0 warnings), `node scripts/check-catalog.mjs` (15 checks, 4 profiles,
  7 differences), `node scripts/check-capability-transparency.mjs` (6 docs),
  `node scripts/check-evidence.mjs` (0 errors/0 warnings),
  `node --test scripts/lib/*.test.mjs` (547 pass/0 fail), `npx tsc --noEmit`,
  `npm run --silent boundaries` (129 modules, 385 dependencies), validate-skills
  and `npm run --silent selftest` passed; `node scripts/spec-check.mjs --spec
  docs/specs/active/SPEC-0188-readme-and-consumer-documentation-information-architecture.md --base HEAD~1`
  passed and the diff contains exactly the 9 declared files. No docs
  site/framework/dependency/lockfile/package script/CI workflow/policy/history
  rewrite, paid/model/network draw, global mutation, push or tag occurred.
- **Review correction:** `docs/evals/readme-information-architecture.md` now
  records the heading count as 21 before / 17 after using Markdown headings
  outside fenced code blocks (a raw `grep '^#'` 23 at `74d8d2c` includes two
  shell-comment lines inside a code fence), and `docs/capabilities.md` CLI
  parity wording now matches CLI0–CLI3 read-only plus CLI4 capability
  discovery/doctor and activation plan and explicit apply/rollback. After this
  correction, `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0188-readme-and-consumer-documentation-information-architecture.md`
  passes with `--base 74d8d2c` and `--base HEAD~1`, and `git diff --name-only
  74d8d2c` still lists exactly the 9 declared files.
