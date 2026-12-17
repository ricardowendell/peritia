---
id: SPEC-0161
title: Capability discovery and evidence transparency (static slice)
status: implemented
priority: high
milestone: V2.15.0
capabilities:
  - pipeline
  - evals
task: TASK-184
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-184 - docs-make-capability-discovery-and-evidence-transparency-explicit-and-checkable.md
  - https://github.com/ricardowendell/peritia/issues/101
  - https://github.com/ricardowendell/peritia/issues/100
  - https://github.com/ricardowendell/peritia/issues/69
  - https://github.com/ricardowendell/peritia/issues/89
  - docs/product/vision.md
  - docs/product/principles.md
  - docs/product/service-blueprint.md
  - docs/product/value-and-evidence.md
  - docs/capabilities.md
  - docs/glossary.md
  - docs/cli.md
  - skills.index.json
  - docs/evals/coverage.md
  - docs/evals/evaluation-protocol.md
  - README.md
depends_on: []
blocks: []
files:
  - README.md
  - docs/capabilities.md
  - docs/evals/capability-transparency.md
  - docs/glossary.md
  - docs/product/service-blueprint.md
  - docs/specs/active/SPEC-0161-capability-transparency.md
  - scripts/check-capability-transparency.mjs
  - scripts/lib/capability-transparency.mjs
  - scripts/lib/capability-transparency.test.mjs
tests:
  - node scripts/check-capability-transparency.mjs
  - node --test scripts/lib/capability-transparency.test.mjs
  - node scripts/check-evidence.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0161-capability-transparency.md
---

# SPEC-0161: Capability discovery and evidence transparency (static slice)

> **V2.15 static transparency slice (#101; parent #100/#68/#69/#89
> coordination).** Extends the existing SPEC-0154 static value sheets and
> service-category map so a developer or agent can choose an Engineering
> capability and understand its real interfaces, prerequisites, effects,
> authority, recovery limits, availability and evidence maturity without
> reading internal strategy. Docs plus a model-free claim check; no registry,
> resolver, schema, CLI command or runtime dependency.

## Purpose

Peritia publishes 18 skills, CLI operations and capability value sheets, but
availability and evidence maturity are still implicit in prose and a planned
profile resolver/CLI is not yet available. A consumer cannot reliably tell
which capability applies to a need, what it actually needs and does, whether it
is available today or planned, and how strong the evidence is beyond internal
strategy documents. This slice makes the static consumer surface explicit,
honest and checkable before any resolver metadata or CLI discovery work.

## User Outcome

A developer or agent can open `docs/capabilities.md` or the service-category
map, pick an Engineering capability for three representative needs (including
a need Peritia does not support), see the real skill/CLI interfaces and
prerequisites, understand observable outcome, effect/authority and recovery
limitations, and distinguish availability from evidence maturity with
provenance. A local model-free check fails when a claim points at a missing
skill, unknown CLI command, absent required field, broken local link or
unsupported maturity label.

## Scope

- **F0 — transparent capability value sheets (`docs/capabilities.md`).**
  Preserve the existing capability sections and their explanatory prose. For
  every published **Engineering capability** section add a compact, consistent
  claim block or table covering:
  - real interfaces (named skills from `skills.index.json` and/or documented
    `peritia` CLI operations from `docs/cli.md`);
  - prerequisites (for example Node 24 for the CLI, a Host that loads
    `SKILL.md`, optional repository helpers where a skill degrades without
    them);
  - observable outcome for the consumer;
  - effect and authority (read-only, proposal-only, local write, check/gate vs
    assessment, no merge/consent authority);
  - recovery and limitations (missing helper/tool, advisory fallback,
    unsupported environment, partial evidence).
  - **Availability** (`available` for delivered skills/CLI operations;
    `planned`/`not available` for unresolved future work such as profiles,
    resolver, doctor, registry or distribution) kept distinct from **Evidence
    maturity** (`current`, `historical`, `stale`, `inconclusive` or `absent`)
    with links to actual evidence and known limitations. Do not claim host
    trial evidence that does not exist; record host support as documented/
    untested where applicable.
  - Do not create a second catalogue, registry, schema, profile model or
    metadata sidecar; preserve glossary terms (**Engineering capability**,
    **Service category**, **Host**, **Evidence maturity**) and never use
    "offering" as a canonical term.
- **F1 — service-category map and host order (`docs/product/service-blueprint.md`,
  `README.md`).** Extend the service-category map so each category points to
  the per-capability claim fields and separates implementation availability
  from evidence maturity. Keep service categories as presentation groupings,
  not profiles. Use host priority order **OpenCode -> GitHub Copilot CLI ->
  Claude** in the README integration table and any host-support view; keep
  other documented hosts distinct from tested/claimed status, and keep planned
  contextual activation visibly planned. Do not edit `docs/guides/getting-started.md`
  here (owned by SPEC-0163 onboarding).
- **F2 — model-free claim/inventory check
  (`scripts/check-capability-transparency.mjs`,
  `scripts/lib/capability-transparency.mjs`).** Add a small dependency-free
  read-only checker and unit test that validates the static documents against
  the repository authorities:
  - every `##` Engineering capability section in `docs/capabilities.md` has
    the required claim fields and at least one valid availability and evidence
    maturity value;
  - every backticked skill name referenced in the capability claims exists in
    `skills.index.json` (and no indexed skill is silently omitted from the
    coverage map), and every referenced `peritia` command exists in
    `docs/cli.md` or the CLI table;
  - relative Markdown links in the changed docs resolve, and evidence-maturity
    values are limited to the glossary vocabulary;
  - host priority order is consistent in the README host table/capability
    host view, and planned features are not labelled `available`.
  The script reports findings and exits non-zero on errors; the test exercises
  positive and negative fixture cases plus the real repository. Keep it
  model-free and pure where possible; no new runtime dependency, CLI command
  or package script requirement (the existing lib test glob must run it).
- **F3 — selection and claim evidence
  (`docs/evals/capability-transparency.md`).** Record exact commands/results
  of the claim check and a model-free human/agent selection walkthrough for at
  least three needs, including at least one unsupported capability and one
  planned-only functionality boundary. For each need record the selection
  path, chosen capability or honest refusal/fallback, effort (steps/time) and
  errors/ambiguities found, then fix or explicitly note document gaps. Do not
  create a new eval arm, paid draw or superiority claim.

## Non-Goals

- Building a resolver, profile model, capability registry, metadata schema,
  generated catalogue, installer, distribution channel, doctor command or new
  CLI operation; #69/#89 own later context/CLI work and #68 owns activation
  trials.
- Changing skills, eval corpus/runner, policy, gates, active horizon semantics
  or release version; no tag.
- Reopening #90 or duplicating PR #96's product/service baseline or replacing
  canonical `docs/glossary.md`, `docs/architecture.md`, `docs/cli.md`,
  `docs/evals/coverage.md` or `docs/evals/evaluation-protocol.md`.
- Paid/model draws, live Host sessions or external network/tool installation in
  this static slice; no automatic promotion or authority inference.

## Acceptance Criteria

1. `docs/capabilities.md` exposes per-Engineering-capability interfaces,
   prerequisites, observable outcome, effect/authority, recovery limitations,
   availability and evidence maturity (`current`/`historical`/`stale`/
   `inconclusive`/`absent`) with evidence provenance; planned functionality is
   clearly unavailable and no second catalogue/schema/registry is introduced.
2. `docs/product/service-blueprint.md` updates the service-category map with
   the same availability/maturity distinction and host-support boundary;
   `README.md` lists priority hosts OpenCode -> GitHub Copilot CLI -> Claude
   consistently and does not claim untested host evidence; `docs/glossary.md`
   records **Host** and **Evidence maturity** without conflicting with
   **Engineering capability** or **Service category**.
3. The model-free claim/inventory checker and tests validate skill names, CLI
   references, required claim fields, availability/maturity values, links and
   host order against `skills.index.json`, `docs/cli.md` and evidence pages,
   with passing positive/negative tests and a green run on the repository.
4. `docs/evals/capability-transparency.md` records the check output and a
   reproducible model-free selection walkthrough for at least three needs
   including an unsupported capability, with effort/errors and honest
   limitations; only declared files change, no paid/model/external draw,
   runtime dependency, new CLI command or release tag is created, and all
   listed gates pass.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** make every Engineering capability's consumer claim
  explicit (interfaces, prerequisites, outcome, effect/authority, recovery/
  limitations, availability, evidence maturity + provenance) in the existing
  value sheets/service map; **MUST** keep availability separate from evidence
  maturity and keep planned functionality unavailable; **MUST** provide a
  model-free check and tests against existing inventory/CLI/evidence
  authorities; **MUST** preserve glossary and canonical docs without a
  registry/schema/resolver/CLI change. **MUST NOT** use "offering" as a
  canonical term or claim unmeasured host/outcome evidence. **SHOULD** use
  concise tables/fields and link existing evidence rather than duplicating it.
- Entities: Engineering capability, Service category, Host (OpenCode, GitHub
  Copilot CLI, Claude Code, Pi, Codex), availability, evidence maturity
  (current/historical/stale/inconclusive/absent), provenance, planned
  capability (profiles/resolver/doctor/registry), selection walkthrough,
  unsupported capability, claim check findings.
- Approach: inventory current capability sections, skills and CLI commands;
  define a compact claim format; update capabilities/service blueprint/README/
  glossary; add pure checker + unit tests + CLI wrapper; run it, record
  selection walkthrough/limitations, fix findings; run gates and spec-check.
- Structure: existing `docs/capabilities.md` and
  `docs/product/service-blueprint.md`; small new `scripts/lib/capability-transparency.mjs`
  pure rules with `scripts/check-capability-transparency.mjs` CLI and test;
  evidence page under `docs/evals/`; no changes to skills/CLI/runtime.
- Operations: read `skills.index.json`, `docs/cli.md`, evidence pages and
  docs/glossary.md first; write claim blocks with honest maturity labels;
  implement parser/check rules; add positive/negative tests; run check and
  gates; document three-need selection and errors; update Results.
- Norms: concise English Markdown; use existing glossary/evidence vocabulary;
  design principles — Evidence over assertion, Honest degradation, Existing
  tools first, Proportionality, Human authority and Portability respected
  (availability vs maturity, no authority claim, no new runtime); no
  implementation internals beyond needed check rules; cite actual evidence.
- Safeguards: **MUST NOT** edit historical evidence/coverage/matrix files,
  frozen discovery corpus/protocol, skills, eval runner/schema, policy/
  milestones, or `docs/guides/getting-started.md`; no paid/model/network or
  external tool trial; no new dependency, CLI command, registry, profile or
  automatic authorization/promotion; treat unmeasured evidence honestly.
- Tests: `node scripts/check-capability-transparency.mjs`,
  `node --test scripts/lib/capability-transparency.test.mjs`, evidence audit,
  lib test suite (including updated glossary count), spec-check; inspect links
  and only declared files changed.

## Results

Implemented 2026-12-17 as a static, model-free transparency slice without a
paid/model draw, live Host session, new runtime dependency, registry/schema/
resolver, new CLI command, policy change or release tag.

- `docs/capabilities.md` preserves the existing value-sheet prose and adds a
  compact `### Consumer claim` table under all six capability sections
  (interfaces, prerequisites, observable outcome, effect and authority,
  recovery and limitations, availability, evidence maturity and provenance)
  plus a `## Capability and skill coverage map` covering all 18 indexed skills
  once. Availability (`available`; `planned`/`not available` for profiles,
  resolver, doctor, registry and distribution) is separate from evidence
  maturity (`current`, `historical`, `stale`, `inconclusive`, `absent`) with
  local evidence links and honest limits (for example no paid discovery
  benchmark, partial/regressed Python evidence, declared-not-measured Rust
  corpus and unsupported languages).
- `docs/product/service-blueprint.md` extends the service-category map with
  claim-field links and separate Availability and Evidence maturity/limitation
  columns, keeps service categories as presentation groupings, keeps
  profiles/activation planned, and states the host-support boundary (OpenCode
  -> GitHub Copilot CLI -> Claude Code, Codex further documented host,
  documented/untested in this slice). `README.md` reorders the integration
  table to the priority order with explicit priority and documented/untested
  support status, adds the OpenCode quick-start example and the claim-check
  command, updates current lib test count to 335, and keeps planned profiles
  visibly unavailable. `docs/glossary.md` already recorded **Host** and
  **Evidence maturity** with the 49 accepted terms, so it was not duplicated or
  changed; **Engineering capability**/**Service category** remain intact and no
  "offering" term is used.
- `scripts/lib/capability-transparency.mjs` holds the pure claim/inventory
  rules; `scripts/check-capability-transparency.mjs` is a dependency-free
  read-only CLI. It validates required claim fields, skill references against
  `skills.index.json`, completeness of the coverage map (no indexed skill
  silently omitted), documented `peritia` commands against `docs/cli.md`,
  availability/maturity vocabulary, per-claim local provenance links, glossary
  **Host**/**Evidence maturity** terms and vocabulary, README host order and
  priorities, relative Markdown links in changed docs, and that planned
  features are not labelled `available`.
- `scripts/lib/capability-transparency.test.mjs` adds 8 tests covering positive
  and negative fixture roots, missing/empty fields, unknown skill/CLI command,
  omitted indexed skill, availability/maturity/planned-label violations, host
  order/priority/missing-host rules, relative-link resolution and the real
  repository/CLI success and failure paths.
- `docs/evals/capability-transparency.md` records pinned inputs, exact
  commands/results, check semantics and a model-free author selection
  walkthrough for four needs: spec-vs-diff review (Assurance), grooming/decision
  preservation (Intent Preservation), Java/Kotlin language-specific judgment
  (honest refusal with `review-code`/`audit-code-quality` fallback after adding
  the unsupported-language limitation) and contextual profiles/resolver
  (planned-only honest refusal with manual symlink/OpenCode fallback). It notes
  the author-walkthrough limits and residual presentation-category ambiguity.
- Verification: `node scripts/check-capability-transparency.mjs` -> ok
  capability transparency (6 documents checked); `node --test
  scripts/lib/capability-transparency.test.mjs` -> 8 pass / 0 fail;
  `node scripts/validate-skills.mjs --root skills` -> 18 SKILL.md all clear;
  `node scripts/eval.mjs check --root skills` -> 137 cases (135 runnable,
  2 manual), 135 fixtures staged,
  no findings; `node --test scripts/lib/*.test.mjs` -> 335 pass; eval-lib ->
  575 pass; bootstrap -> 90 pass; sensor parity -> 2/2; boundaries -> 104
  modules, 309 dependencies, no violations; `check-evidence` -> 6 documents,
  0 errors, 0 warnings; `spec-check` -> contract holds. Only declared files
  changed; no paid/model/network draw, dependency, CLI command, policy/
  historical/frozen-doc edit or tag.

