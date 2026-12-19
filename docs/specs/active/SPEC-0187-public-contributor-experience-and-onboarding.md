---
id: SPEC-0187
title: Public contributor experience, reproducible onboarding, templates and support workflow
status: implemented
priority: high
milestone: V2.26.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-213
profile: feature
created_at: 2026-12-18
updated_at: 2026-12-18
source_docs:
  - backlog/tasks/task-213 - contributing-public-contributor-onboarding-templates-and-support-workflow.md
  - https://github.com/ricardowendell/peritia/issues/115
  - https://github.com/ricardowendell/peritia/issues/110
  - https://github.com/ricardowendell/peritia/issues/113
  - https://github.com/ricardowendell/peritia/issues/71
  - CONTRIBUTING.md
  - AGENTS.md
  - SECURITY.md
  - package.json
  - docs/evals/check-catalog.md
  - docs/guides/getting-started.md
  - docs/guides/release-archive.md
  - docs/pipeline.md
depends_on:
  - SPEC-0186-baseline-architecture-diagrams-and-docs-assurance
blocks:
  - SPEC-0188-readme-and-consumer-documentation-information-architecture
files:
  - CONTRIBUTING.md
  - AGENTS.md
  - SUPPORT.md
  - CODE_OF_CONDUCT.md
  - .github/ISSUE_TEMPLATE/bug_report.md
  - .github/ISSUE_TEMPLATE/feature_or_architecture_proposal.md
  - .github/ISSUE_TEMPLATE/docs_feedback.md
  - .github/PULL_REQUEST_TEMPLATE.md
  - docs/evals/contributor-onboarding.md
  - docs/specs/active/SPEC-0187-public-contributor-experience-and-onboarding.md
tests:
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-evidence.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0187-public-contributor-experience-and-onboarding.md
---

# SPEC-0187: Public contributor experience, reproducible onboarding, templates and support workflow

> **V2.26.0 #115 P1 PROD7; sequenced after SPEC-0186 docs assurance.** Reorganizes
> CONTRIBUTING around a reproducible clean-checkout path and actual current
> commands, keeps AGENTS.md a short router separating external contributor and
> internal governed workflows, adds standard GitHub issue/PR templates,
> SUPPORT/CODE_OF_CONDUCT/maintenance expectations without invented contacts or
> SLA, and records model-free onboarding/command/link evidence. No new policy
> layer, dependency, package/workflow change, history rewrite or global
> mutation.

## Purpose

Baseline `5218c03` has a 556-line CONTRIBUTING mixing skill/eval authoring,
private backlog mechanics and measurement detail, a short AGENTS.md router,
and no `.github` issue/PR templates, SUPPORT or contributor code of conduct.
#115 asks external contributors to understand the product, reproduce a defect,
make a small TDD/characterization change and open a verified PR without private
PDLC/Ordito or model access, while preserving one-person maintainer simplicity
and the internal governed workflow. SPEC-0186 now provides the docs-assurance
check for links/anchors/claims, so this slice can make contributor surfaces
truthful and link-checked.

## User Outcome

An external contributor finds clear Node 24/Git/dev setup, a five-minute
clean-checkout path, the actual canonical commands that exist now (no invented
scripts/aliases), how tests/TDD/characterization and contract boundaries work,
how to open a verified PR without internal backlog/spec/run bureaucracy, and
where to ask for help or report vulnerabilities. Internal architecture changes
still route to design/ADR/independent review, not ritual for typos. Standard
issue/PR templates collect useful sanitized bug/proposal/PR facts without
forcing fields for trivial changes, direct vulnerabilities to SECURITY.md, and
never solicit secrets or raw sessions. SUPPORT/CODE_OF_CONDUCT/maintenance
expectations are honest for a solo maintainer with no invented contacts/emails
or response SLA. Links/commands/claims pass docs assurance/catalog checks and
exact model-free evidence is recorded.

## Scope

- **F0 — public contributor guide and agent router (`CONTRIBUTING.md`,
  `AGENTS.md`, `SUPPORT.md`, `CODE_OF_CONDUCT.md`).**
  - `CONTRIBUTING.md` reorganize around:
    * prerequisites/setup: Node 24, Git, `npm ci --ignore-scripts --no-audit
      --no-fund`, zero runtime dependencies/package identity `agent-skills@1.0.0`/
      MIT; supported checkout/archive status (draft release workflow, no
      published artifact/npm/registry/global installer claim; link release
      guide); clean-checkout five-minute path (`node --version`, `npm ci`,
      `npm run lint`, `npm run selftest` or canonical test command groups,
      `npm run typecheck`, `npm run boundaries`, `npm run check:catalog`,
      `npm run docs:check`, `npm run release:check` — all actual existing
      commands from package.json/catalog; do NOT document nonexistent
      `check:fast`/`check`/`test`/`docs` scripts or add them here);
      what each checks/does not check, temp/file effects, troubleshooting
      hints (missing pinned deps, Node floor, offline/temp dirs, PR-only
      spec-check).
    * contributor paths: skill author (SKILL.md/eval cases/references/
      progressive disclosure), runtime/tooling contributor (thin scripts/pure
      domain types/domain-effect boundaries/dependency direction/ADR-0007/0008
      accepted decisions), docs contributor (canonical owners/claims/links/
      release docs/diagrams registry) — each smallest bounded slice and
      test expectations.
    * engineering practice: TDD/red-green for behavior, characterization/
      differential tests before refactor/behavior-preserving change, contract/
      compatibility/versioning, explicit authority/effects/no sandbox/PKI
      claims, current evidence fences honest, no weakening tests or synthetic
      TDD claims; keep detailed eval/PDLC/backlog guide links instead of
      requiring private PDLC/backlog records for external contributors, while
      preserving historical conventions and internal process documentation
      links (no history deletion).
    * public PR steps: fork/branch clean design discussion for substantial
      architecture/security/contract changes (ADR/issue proposal), run
      relevant model-free checks, record exact commands/current commit,
      explain behavior/design/contract/effects/limitations, expect independent
      review/human merge; no fabricated internal task/spec/run entries; no
      paid/model credentials required for public CI/model-free checks; security
      reports private per SECURITY, never in public issues/PRs.
    * link canonical sources (README/getting-started/release guide/CLI/
      capabilities/architecture/glossary/security/pipeline/roadmap/diagrams/
      eval guide) and note docs/README map/owner structure after #113/closure.
  - `AGENTS.md`: keep short router to normative docs; state internal pdlc
    working agreement/scope/human merge role remains valid for maintainer/
    workers, while external contributors follow public CONTRIBUTING/PR flow and
    need not fabricate spec/backlog/run artifacts; one spec per worker/read-only
    reviewer/human merge remains internal; substantial architecture/security/
    contract changes require design discussion/ADR proposal/independent review,
    not ritual for typo; no added agents/policy layer/merge authority; links
    updated valid.
  - `SUPPORT.md`: where to ask usage/how-to/questions (GitHub issues/templates),
    report bugs/feature proposals (templates), report vulnerabilities privately
    per SECURITY.md (never public issue/PR), supported versions link
    SECURITY/release/support status (preview checkout, no fabricated released
    artifacts), maintenance expectations best-effort solo maintainer, no
    invented email/contact/SLA/guaranteed response time; link contributing and
    code of conduct.
  - `CODE_OF_CONDUCT.md`: concise respectful-collaboration expectations
    appropriate to a small public project; reporting route uses real GitHub
    repository/security contact path already documented in SECURITY/SUPPORT
    without invented personal email/address/SLA; enforcement/maintenance
    expectations honest; no false multi-maintainer committee/response claim;
    no external policy service requirement; link SECURITY for vulnerabilities.

- **F1 — standard GitHub templates (`.github/ISSUE_TEMPLATE/*`,
  `.github/PULL_REQUEST_TEMPLATE.md`).**
  - Issue templates (GitHub Markdown frontmatter with name/about/title/labels/
    assignees as valid): bug report (Peritia version/commit, OS/Node/host,
    exact command, expected vs actual, sanitized minimal repro, logs/exit/
    effects, regression/works before/after if known, checklist no secrets/raw
    sessions/credentials, vulnerabilities go SECURITY); feature/architecture
    proposal (problem/consumer outcome, alternatives/tradeoffs, constraints/
    ADR/contract/compatibility/authority-effect considerations, validation/
    evidence expectations, scope/non-goals, no implementation entitlement);
    docs feedback optional/light (location, confusing/incorrect claim,
    suggested correction, evidence/link). Keep fields useful not bureaucratic;
    no forced internal backlog/task/spec/run references.
  - PR template: problem/issue link optional, summary/scope/type, behavior and
    design/why, contracts/versioning/compatibility/authority-effect/security
    impact, tests actually run and current commit/command results, TDD red-green
    or characterization/differential/fixture evidence where applicable, known
    limitations/unverified items, docs/claims/links updated; screenshots only
    for visual/doc changes; checklist no secrets/raw sessions, model-free public
    fork path, human review/merge; avoid forced fields/ritual for trivial
    changes; no public vulnerability details.
  - Do not add `.github` workflows/config that change CI/release behavior,
    CODEOWNERS (not real multi-owner), or contact links claiming unverified
    private reporting URLs beyond documented SECURITY/GitHub route.

- **F2 — model-free onboarding evidence and claim verification
  (`docs/evals/contributor-onboarding.md`).**
  - Verify model-free on current checkout: every command/script named in
    CONTRIBUTING/AGENTS/SUPPORT/templates exists in `package.json`/catalog/
    workflows (no nonexistent aliases), docs-assurance passes links/anchors,
    catalog/transparency/evidence checks stay green, template frontmatter/
    sections/required no-secret/security routing are present, AGENTS remains
    short router/no new authority layer, no invented contact/SLA text.
  - Exercise the documented clean-checkout dev path in a disposable temp copy
    or documented current checkout with `npm ci --ignore-scripts --no-audit
    --no-fund` (pinned dev tooling only), run the canonical commands listed,
    and record exact results/limits (do not claim fresh machine/Linux/Windows/
    model/host live verification unless observed). If a command is intentionally
    heavy/needs local store (e.g. selftest components), explain what ran and
    what is CI/local-only honestly; no paid/model draw; temp files cleaned,
    lockfile/global state unchanged.

## Non-Goals

- No new dependencies/devDependencies/lockfile change, package script addition/
  removal/alias (`check:fast`/`check`/`test`/`docs` not invented; use existing
  lint/selftest/typecheck/boundaries/check:catalog/docs:check/release:check/
  node --test and declared test commands), CI/workflow/policy/release behavior
  change, CODEOWNERS/issue config requiring unverified external contacts/SLA,
  or new policy layer/agents/agent permissions.
- No mandatory private PDLC/backlog/Ordito/spec/run workflow for external
  contributors; internal AGENTS working agreement remains valid but must not
  force fabricated records externally; no weak architecture/security/contract
  review gate removal.
- No claim of published release artifact/npm/registry/global installer/
  multi-maintainer support/SLA/guaranteed response/real-time security response;
  no invented personal email/contact/private advisory URL; no secrets/raw
  sessions/credential requests in templates; no history deletion or rewriting
  CONTRIBUTING historical measurement guidance beyond reorganizing/relocating
  with backlinks.
- No README redesign (#113, SPEC-0188 owns after this), docs/README.md edit
  (deferred SPEC-0036 claim; closure bookkeeping), architecture/code/contract/
  CLI/activation/eval harness changes, renderer/docs site/deps, global/user
  mutation, tag/release promise, paid/model/network draw or frozen-artifact
  rewrite.

## Acceptance Criteria

1. `CONTRIBUTING.md` is organized around prerequisites/setup, reproducible
   five-minute clean-checkout path, actual existing canonical commands
   (no invented/nonexistent scripts or dependency changes), check scope/effects/
   troubleshooting, skill-author/runtime/docs contributor paths, TDD/
   characterization/differential/contract/compatibility/authority-effect
   practice, and public PR steps; links detailed eval/PDLC/backlog/guide
   sources instead of requiring private records; preserves historical/provenance
   links and truthful release/package/distribution status.
2. `AGENTS.md` stays a short router to normative docs/working agreement, clearly
   separates external contributor flow from internal governed workflow without
   fabricated backlog/spec/run requirements externally, keeps substantial
   architecture/security/contract changes on design discussion/ADR/independent
   review (not ritual for typo), adds no agents/policy layer/merge authority,
   and all links resolve.
3. `SUPPORT.md`, `CODE_OF_CONDUCT.md` and issue templates (bug/feature-
   architecture/docs) + PR template are present with useful proportional
   sections: bug sanitized repro/version/OS/Node/host/command/expected-actual/
   logs exits/effects/regression; proposal problem/consumer/alternatives/
   constraints/validation/compatibility; PR problem/scope/design/contracts/
   effects/tests actually run/current commit/TDD or characterization/known
   limitations/docs; vulnerabilities directed to SECURITY, no secrets/raw
   sessions/credentials, no invented email/contact/SLA/guaranteed response or
   forced fields for trivial changes; CODEOWNERS not added absent real owners.
4. Model-free verification in `docs/evals/contributor-onboarding.md` records
   exact commands/results/limits: every documented command/alias exists in
   package/catalog/workflows (or is an explicit existing raw test command),
   docs-assurance links/anchors pass, catalog/transparency/evidence checks pass,
   template/AGENTS/SUPPORT/CONTRIBUTING checks (frontmatter/sections/security
   routing/no invented contacts/no nonexistent commands) pass, documented
   clean-checkout dev path exercised honestly with observed vs unverified
   platform/host limits and no paid/model/global mutation.
5. Only the 10 declared files change; `node scripts/check-docs-assurance.mjs`,
   `node scripts/check-catalog.mjs`, full lib tests, `npx tsc --noEmit`,
   `npm run --silent boundaries`, `node scripts/check-capability-transparency.mjs`,
   `node scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec
   docs/specs/active/SPEC-0187-public-contributor-experience-and-onboarding.md`
   pass.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST reorganize `CONTRIBUTING.md` around
  prerequisites/setup (Node 24/Git/`npm ci --ignore-scripts --no-audit --no-fund`/
  zero runtime deps/package identity), reproducible five-minute clean-checkout
  path, actual existing canonical commands from package/catalog (`lint`,
  `selftest` or canonical test groups, `typecheck`, `boundaries`, `check:catalog`,
  `docs:check`, `release:check`, `node --test …`; MUST NOT document nonexistent
  `check:fast`/`check`/`test`/`docs` scripts or add scripts/deps), check scope/
  effects/troubleshooting, separate skill-author/runtime/docs contributor
  paths, TDD/red-green + characterization/differential + contract/versioning/
  authority-effect/evidence honesty practice, public PR steps (fork/verify/checks
  actually run/current commit/design/compatibility/effects/limitations/
  independent human review), and links to detailed eval/PDLC/backlog/guide
  sources instead of requiring private records for external contributors while
  preserving historical conventions/backlinks. It MUST keep `AGENTS.md` a short
  router to normative docs/working agreement, explicitly distinguish external
  contributor flow (no fabricated backlog/spec/run requirements, public
  CONTRIBUTING/PR) from internal governed workflow, keep substantial
  architecture/security/contract changes on design discussion/ADR proposal/
  independent review not ritual for typo, add no agents/policy layer/merge
  authority, and keep all links valid. It MUST add `SUPPORT.md` and
  `CODE_OF_CONDUCT.md` appropriate for a solo-maintainer public project with
  GitHub issue/template/security routes, no invented email/contact/SLA/
  guaranteed response/multi-maintainer claim, and no external policy service
  requirement. It MUST add standard `.github/ISSUE_TEMPLATE/bug_report.md`,
  `.github/ISSUE_TEMPLATE/feature_or_architecture_proposal.md`,
  `.github/ISSUE_TEMPLATE/docs_feedback.md` and
  `.github/PULL_REQUEST_TEMPLATE.md` with valid frontmatter/proportional useful
  fields, vulnerabilities directed to SECURITY, no secrets/raw sessions/
  credentials/forced internal backlog references/ritual for trivial changes,
  and no CODEOWNERS absent real multiple owners. It MUST verify model-free that
  documented commands/aliases exist in package/catalog/workflows, links/anchors
  pass docs assurance, catalog/transparency/evidence checks stay green,
  templates/AGENTS/SUPPORT/CONTRIBUTING contain required sections/security
  routing/no invented contacts/no nonexistent commands, and exercise the
  documented clean-checkout dev path honestly, recording exact commands/results/
  limits/observed-vs-unverified platforms in
  `docs/evals/contributor-onboarding.md`. It MUST NOT add dependencies/
  lockfile/package scripts/CI-workflow/policy/agent-permission/CODEOWNERS
  changes, new policy layer, private PDLC/backlog requirement for external
  contributors, invented contact/SLA/released-artifact/multi-maintainer/paid-
  model/network claim, README redesign (#113 owns), docs/README.md edit,
  architecture/code/contracts/CLI/activation/eval harness changes, history
  rewrite, global/user mutation, tag or frozen-artifact rewrite. It SHOULD keep
  CONTRIBUTING/AGENTS concise/structured, preserve historical details/links/
  anchors in canonical docs, reuse existing command catalog/docs-assurance/
  capability-transparency/evidence sources without duplicating canonical
  command/CLI/claim tables, and record honest limitations.
- Entities: public contributor onboarding, prerequisites Node24/Git/npm ci
  --ignore-scripts --no-audit --no-fund/zero runtime deps, clean-checkout
  5-minute path, actual canonical commands lint/selftest/typecheck/boundaries/
  check:catalog/docs:check/release:check/node --test (nonexistent check:fast/
  check/test/docs forbidden), check scope/effects/troubleshooting, skill-author/
  runtime/docs contributor paths, TDD red-green/characterization/differential/
  contract/versioning/compatibility/authority-effect/no-sandbox-PKI claims,
  external contributor path no fabricated backlog/spec/run vs internal governed
  workflow, AGENTS short router/no new policy layer/agents, SUPPORT.md/
  CODE_OF_CONDUCT.md no invented contact-SLA/multi-maintainer/external service,
  issue templates bug/proposal/docs with frontmatter/proportional fields/
  sanitized repro/no secrets/vulnerabilities to SECURITY, PR template problem/
  scope/design/contracts/effects/tests actually run/current commit/TDD or
  characterization/known limitations/docs/checks/human review, CODEOWNERS not
  added absent real owners, model-free onboarding evidence exact commands/
  results/limits/observed-vs-unverified, docs assurance/catalog/transparency/
  evidence checks, legacy SPEC-0036 docs/README claim handled closure, no deps/
  workflow/package/script/policy/paid draw/tag/global mutation.
- Approach: Inspect CONTRIBUTING/AGENTS/SECURITY/package/catalog/workflows/
  docs guides/evidence conventions; define tightened CONTRIBUTING structure and
  external/internal AGENTS wording/templates/SUPPORT/CODE_OF_CONDUCT; verify
  links/commands/template content/onboarding path model-free; write evidence/
  spec Results; run gates/spec-check; commit locally.
- Structure: `CONTRIBUTING.md`, `AGENTS.md`, `SUPPORT.md`,
  `CODE_OF_CONDUCT.md`, `.github/ISSUE_TEMPLATE/bug_report.md`,
  `.github/ISSUE_TEMPLATE/feature_or_architecture_proposal.md`,
  `.github/ISSUE_TEMPLATE/docs_feedback.md`,
  `.github/PULL_REQUEST_TEMPLATE.md`, `docs/evals/contributor-onboarding.md`,
  this spec. No changes to README.md/docs/README/package/workflow/scripts/code/
  contracts/skills/eval harness/dependencies/policy/release workflow or
  historical specs/runs/evals.
- Operations: Step 1 inspect current contributor/agent/security/catalog/docs
  sources and list actual commands/links; design CONTRIBUTING/AGENTS/templates/
  SUPPORT/CODE_OF_CONDUCT structure. Step 2 update CONTRIBUTING/AGENTS and add
  SUPPORT/CODE_OF_CONDUCT/templates with truthful routes/no invented contact/
  SLA/no secrets. Step 3 run model-free checks: verify commands exist in
  package/catalog/workflows, docs-assurance links/anchors, catalog/transparency/
  evidence, template/AGENTS/SUPPORT/CONTRIBUTING content assertions, exercise
  documented clean-checkout dev path honestly (temp copy/current checkout,
  pinned dev deps only; no model/paid/global mutation; cleanup) and record
  exact commands/results/limits/observed-vs-unverified in
  `docs/evals/contributor-onboarding.md`. Step 4 update spec Results/status
  implemented; run listed gates/spec-check `--base HEAD~1`, confirm only 10
  declared files changed, commit locally Conventional Commit; no push/tag.
- Norms: Truthful contributor/support/version claims, no nonexistent commands/
  invented contacts/SLA/private PDLC requirement, docs-link/claim consistency,
  proportional templates/one-person simplicity, preserve provenance/history,
  model-free evidence, Conventional Commit locally, no push.
- Safeguards: Never add dependencies/lockfile/package scripts/CI workflows/
  policy layer/agents/CODEOWNERS/external service; never invent emails/
  contacts/private advisory URLs/SLA/guaranteed response/multi-maintainer/
  released-artifact numbers; never request secrets/raw sessions/credentials in
  templates; never redirect vulnerabilities publicly or expose security
  contact; never mutate global/user/real project or leave temp files; never
  edit README/docs README/history/code/contracts/CLI/eval harness/frozen
  artifacts; only 10 declared files.
- Tests: docs-assurance current repo pass links/anchors; command/alias existence
  checks against package.json/catalog/workflows; template frontmatter/sections/
  vulnerability SECURITY/no-secret checks; AGENTS length/router/external-
  internal/no-new-policy checks; SUPPORT/CODE_OF_CONDUCT no-invented-contact/
  SLA/no-external-service checks; CONTRIBUTING required sections/actual
  commands/linked guide/backlinks checks; clean-checkout dev path command run
  results recorded honestly; catalog/transparency/evidence/full lib tests, tsc,
  boundaries, spec-check.

## Results

Implemented in the 10 declared files on 2026-12-18; model-free evidence is in
[`docs/evals/contributor-onboarding.md`](../../evals/contributor-onboarding.md).

- **F0:** `CONTRIBUTING.md` now starts with prerequisites/setup (Node 24, Git,
  `npm ci --ignore-scripts --no-audit --no-fund`, zero runtime dependencies,
  package identity `agent-skills@1.0.0`/MIT, checkout/preview-archive status with
  no npm/registry/global-installer/published-artifact claim), the reproducible
  clean-checkout path using only actual `package.json` scripts and explicit raw
  commands (`lint`, `selftest`, `typecheck`, `boundaries`, `check:catalog`,
  `docs:check`, `release:check`, `node --test` groups and named scripts), a
  check scope/effects/troubleshooting table, separate skill-author/runtime-tooling/
  docs contributor paths, TDD red-green/characterization-differential/contract-
  versioning-compatibility/authority-effects/evidence-honesty practice and public
  PR steps (fork, design discussion/ADR proposal for substantial changes,
  exact commands/current commit, independent human review, no fabricated internal
  records, no paid/model credential requirement, private security route). All
  historical eval CLI/measurement/backlog/spec-scope/publication/CI/third-party/
  commit/maintainer details are preserved below as reference with provenance
  links. `AGENTS.md` stays a short router distinguishing the external flow from
  the internal governed pdlc workflow, keeps design discussion/ADR/independent
  review for substantial changes, adds no agents/policy layer/merge authority
  and keeps links valid. `SUPPORT.md` and `CODE_OF_CONDUCT.md` provide truthful
  solo-maintainer best-effort routes via real GitHub issue/template/security
  paths with no invented email/contact/SLA/external policy service or
  multi-maintainer claim.
- **F1:** Standard GitHub Markdown-frontmatter templates added for bug report
  (version/commit, OS/Node/host, command, expected/actual, sanitized repro,
  logs/exit/effects, regression, no-secrets checklist, SECURITY routing),
  feature/architecture proposal (problem/consumer outcome, alternatives/tradeoffs,
  scope/non-goals, constraints/ADR/contract/versioning/compatibility/
  authority/effects/security, validation/evidence, no entitlement) and docs
  feedback (location, confusing/incorrect claim, suggested correction,
  evidence/link), plus `.github/PULL_REQUEST_TEMPLATE.md` (problem/scope/design,
  contracts/compatibility/authority/effects/security, tests actually run/current
  commit/results, TDD or characterization/differential/fixture evidence, known
  limitations/docs, optional screenshots, no-secrets/public-fork/human-review
  checklist, no forced fields for trivial changes). No CODEOWNERS or new GitHub
  config/workflow was added.
- **F2 / verification:** every documented command/alias exists in
  `package.json`/catalog/workflow or is an existing script/raw test glob; local
  links/anchors and template/AGENTS/SUPPORT/CODE_OF_CONDUCT/CONTRIBUTING
  assertions pass (`ok contributor surfaces — 9 documents, 8 link-checked ...`).
  Observed model-free gates: `node scripts/check-docs-assurance.mjs` (6 docs,
  2 SVG, 4 Mermaid, 2 advisory external; 0 errors/0 warnings),
  `node scripts/check-catalog.mjs` (15 checks/4 profiles/7 differences; 0/0),
  `node scripts/check-capability-transparency.mjs` (6 documents; 0/0),
  `node scripts/check-evidence.mjs` (6 documents; 0/0), `node --test
  scripts/lib/*.test.mjs` (547/547), `npx tsc --noEmit` (exit 0), `npm run
  --silent boundaries` (129 modules/385 deps, no violations), plus full
  `npm run --silent selftest` (evals 575/575, lib 547/547, bootstrap 90/90,
  sensor parity 2/2), `lint`, `check:catalog`, `docs:check` and `release:check`
  in the current checkout and a cleaned disposable temp copy (`npm ci` installed
  51 pinned packages; full path 80 s on this host); after the local commit,
  `node scripts/spec-check.mjs --spec
  docs/specs/active/SPEC-0187-public-contributor-experience-and-onboarding.md
  --base HEAD~1` exited 0 (`contract holds`) and `git diff --name-only HEAD~1`
  listed exactly the 10 declared files. Only macOS arm64/Node
  v24.22.3 was observed; fresh network clone, Linux CI, Windows, GitHub
  rendering/admin settings, external links, paid/model evals and live release
  artifacts remain unobserved, and a temp copy without `.git` fails only the
  git-root spec-queue test as documented in the evidence. No dependency/lockfile/
  package script/CI workflow/policy/agent/CODEOWNERS/README/docs-map/code/
  contract/CLI/eval-harness/history/global state/tag was changed or mutated.
