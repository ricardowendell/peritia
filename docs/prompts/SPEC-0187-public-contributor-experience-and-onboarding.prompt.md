---
spec: SPEC-0187
spec_sha: fa28610b927624b950e676410c9720dcf1e8e08fe3d7f2594f085b52a82250bd
contract_sha: cbf1023795fc86521432cf64f59487c86e06bb65c1138740f9cbd679d656c6be
---

# Implementation Prompt: SPEC-0187 Public contributor experience, reproducible onboarding, templates and support workflow

## Source Spec

- docs/specs/active/SPEC-0187-public-contributor-experience-and-onboarding.md

## Requirements

- [required] [OB-1] The implementation MUST reorganize `CONTRIBUTING.md` around prerequisites/setup (Node 24/Git/`npm ci --ignore-scripts --no-audit --no-fund`/ zero runtime deps/package identity), reproducible five-minute clean-checkout path, actual existing canonical commands from package/catalog (`lint`, `selftest` or canonical test groups, `typecheck`, `boundaries`, `check:catalog`, `docs:check`, `release:check`, `node --test …`; MUST NOT document nonexistent `check:fast`/`check`/`test`/`docs` scripts or add scripts/deps), check scope/ effects/troubleshooting, separate skill-author/runtime/docs contributor paths, TDD/red-green + characterization/differential + contract/versioning/ authority-effect/evidence honesty practice, public PR steps (fork/verify/checks actually run/current commit/design/compatibility/effects/limitations/ independent human review), and links to detailed eval/PDLC/backlog/guide sources instead of requiring private records for external contributors while preserving historical conventions/backlinks. (source: SPEC-0187 OB-1).
- [required] [OB-2] It MUST keep `AGENTS.md` a short router to normative docs/working agreement, explicitly distinguish external contributor flow (no fabricated backlog/spec/run requirements, public CONTRIBUTING/PR) from internal governed workflow, keep substantial architecture/security/contract changes on design discussion/ADR proposal/ independent review not ritual for typo, add no agents/policy layer/merge authority, and keep all links valid. (source: SPEC-0187 OB-2).
- [required] [OB-3] It MUST add `SUPPORT.md` and `CODE_OF_CONDUCT.md` appropriate for a solo-maintainer public project with GitHub issue/template/security routes, no invented email/contact/SLA/ guaranteed response/multi-maintainer claim, and no external policy service requirement. (source: SPEC-0187 OB-3).
- [required] [OB-4] It MUST add standard `.github/ISSUE_TEMPLATE/bug_report.md`, `.github/ISSUE_TEMPLATE/feature_or_architecture_proposal.md`, `.github/ISSUE_TEMPLATE/docs_feedback.md` and `.github/PULL_REQUEST_TEMPLATE.md` with valid frontmatter/proportional useful fields, vulnerabilities directed to SECURITY, no secrets/raw sessions/ credentials/forced internal backlog references/ritual for trivial changes, and no CODEOWNERS absent real multiple owners. (source: SPEC-0187 OB-4).
- [required] [OB-5] It MUST verify model-free that documented commands/aliases exist in package/catalog/workflows, links/anchors pass docs assurance, catalog/transparency/evidence checks stay green, templates/AGENTS/SUPPORT/CONTRIBUTING contain required sections/security routing/no invented contacts/no nonexistent commands, and exercise the documented clean-checkout dev path honestly, recording exact commands/results/ limits/observed-vs-unverified platforms in `docs/evals/contributor-onboarding.md`. (source: SPEC-0187 OB-5).
- [required] [OB-6] It MUST NOT add dependencies/ lockfile/package scripts/CI-workflow/policy/agent-permission/CODEOWNERS changes, new policy layer, private PDLC/backlog requirement for external contributors, invented contact/SLA/released-artifact/multi-maintainer/paid- model/network claim, README redesign (#113 owns), docs/README.md edit, architecture/code/contracts/CLI/activation/eval harness changes, history rewrite, global/user mutation, tag or frozen-artifact rewrite. (source: SPEC-0187 OB-6).
- [suggested] [OB-7] It SHOULD keep CONTRIBUTING/AGENTS concise/structured, preserve historical details/links/ anchors in canonical docs, reuse existing command catalog/docs-assurance/ capability-transparency/evidence sources without duplicating canonical command/CLI/claim tables, and record honest limitations. (source: SPEC-0187 OB-7).

## Entities

- [required] public contributor onboarding, prerequisites Node24/Git/npm ci --ignore-scripts --no-audit --no-fund/zero runtime deps, clean-checkout 5-minute path, actual canonical commands lint/selftest/typecheck/boundaries/check:catalog/docs:check/release:check/node --test (nonexistent check:fast/check/test/docs forbidden), check scope/effects/troubleshooting, skill-author/runtime/docs contributor paths, TDD red-green/characterization/differential/contract/versioning/compatibility/authority-effect/no-sandbox-PKI claims, external contributor path no fabricated backlog/spec/run vs internal governed workflow, AGENTS short router/no new policy layer/agents, SUPPORT.md/CODE_OF_CONDUCT.md no invented contact-SLA/multi-maintainer/external service, issue templates bug/proposal/docs with frontmatter/proportional fields/sanitized repro/no secrets/vulnerabilities to SECURITY, PR template problem/scope/design/contracts/effects/tests actually run/current commit/TDD or characterization/known limitations/docs/checks/human review, CODEOWNERS not added absent real owners, model-free onboarding evidence exact commands/results/limits/observed-vs-unverified, docs assurance/catalog/transparency/evidence checks, legacy SPEC-0036 docs/README claim handled closure, no deps/workflow/package/script/policy/paid draw/tag/global mutation (source: SPEC-0187 Prompt Notes Entities).

## Approach

- [required] Inspect CONTRIBUTING/AGENTS/SECURITY/package/catalog/workflows/docs guides/evidence conventions; define tightened CONTRIBUTING structure and external/internal AGENTS wording/templates/SUPPORT/CODE_OF_CONDUCT; verify links/commands/template content/onboarding path model-free; write evidence/spec Results; run gates/spec-check; commit locally (source: SPEC-0187 Prompt Notes Approach).

## Structure

- [write] `CONTRIBUTING.md` (source: SPEC-0187 files)
- [write] `AGENTS.md` (source: SPEC-0187 files)
- [write] `SUPPORT.md` (source: SPEC-0187 files)
- [write] `CODE_OF_CONDUCT.md` (source: SPEC-0187 files)
- [write] `.github/ISSUE_TEMPLATE/bug_report.md` (source: SPEC-0187 files)
- [write] `.github/ISSUE_TEMPLATE/feature_or_architecture_proposal.md` (source: SPEC-0187 files)
- [write] `.github/ISSUE_TEMPLATE/docs_feedback.md` (source: SPEC-0187 files)
- [write] `.github/PULL_REQUEST_TEMPLATE.md` (source: SPEC-0187 files)
- [write] `docs/evals/contributor-onboarding.md` (source: SPEC-0187 files)
- [write] `docs/specs/active/SPEC-0187-public-contributor-experience-and-onboarding.md` (source: SPEC-0187 files)
- [read] `SECURITY.md` (source: SPEC-0187 source docs)
- [read] `package.json` (source: SPEC-0187 source docs)
- [read] `docs/evals/check-catalog.md` (source: SPEC-0187 source docs)
- [read] `docs/guides/getting-started.md` (source: SPEC-0187 source docs)
- [read] `docs/guides/release-archive.md` (source: SPEC-0187 source docs)
- [read] `docs/pipeline.md` (source: SPEC-0187 source docs)
- [read] `backlog/tasks/task-213 - contributing-public-contributor-onboarding-templates-and-support-workflow.md` (source: SPEC-0187 source docs)

## Operations

- [required] Step 1: inspect current CONTRIBUTING/AGENTS/SECURITY/package/catalog/docs guides/workflows and list actual commands/links/canonical sources; design CONTRIBUTING structure (prereqs, clean-checkout quickstart, actual commands/effects/troubleshooting, contributor paths, practice, public PR flow/linked deep guides) and external/internal AGENTS distinction. (source: SPEC-0187 Scope F0, AC-1, AC-2)
- [required] Step 2: rewrite `CONTRIBUTING.md` and update `AGENTS.md`; add `SUPPORT.md`, `CODE_OF_CONDUCT.md` and GitHub issue/PR templates with truthful security/support routes/no invented contacts/SLA/no secrets/actual commands/template sections; do not invent nonexistent scripts or add CODEOWNERS/new policy layer. (source: SPEC-0187 Scope F0–F1, AC-1–AC-3)
- [required] Step 3 (verification/evidence): verify model-free every documented command/alias exists in package/catalog/workflows, docs-assurance links/anchors pass, catalog/transparency/evidence checks stay green, template/AGENTS/SUPPORT/CONTRIBUTING sections/security routing/no-invented-contact/no-nonexistent-command assertions pass; exercise documented clean-checkout dev path honestly in disposable copy/current checkout with pinned dev deps only (temp/isolated HOME cleaned, no paid/model/global mutation) and record exact commands/results/limits/observed-vs-unverified in `docs/evals/contributor-onboarding.md`. (source: SPEC-0187 Scope F2, AC-4)
- [required] Step 4 (gates/commit): update spec Results/status implemented; run `node scripts/check-docs-assurance.mjs`, `node scripts/check-catalog.mjs`, full `node --test scripts/lib/*.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`, `node scripts/check-capability-transparency.mjs`, `node scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0187-public-contributor-experience-and-onboarding.md --base HEAD~1`; confirm only 10 declared files changed; commit locally Conventional Commit; no push. (source: SPEC-0187 Scope F2, AC-5)

## Norms

- [required] Truthful contributor/support/version claims, no nonexistent commands/invented contacts/SLA/private PDLC requirement, docs-link/claim consistency, proportional templates/one-person simplicity, preserve provenance/history, model-free evidence, Conventional Commit locally, no push (source: SPEC-0187 Prompt Notes Norms).

## Safeguards

- [required] Never add dependencies/lockfile/package scripts/CI workflows/policy layer/agents/CODEOWNERS/external service; never invent emails/contacts/private advisory URLs/SLA/guaranteed response/multi-maintainer/released-artifact numbers; never request secrets/raw sessions/credentials in templates; never redirect vulnerabilities publicly or expose security contact; never mutate global/user/real project or leave temp files; never edit README/docs README/history/code/contracts/CLI/eval harness/frozen artifacts; only 10 declared files (source: SPEC-0187 Non-Goals/Safeguards).

## Verification

- [required] [AC-1] Verify CONTRIBUTING organized around prereqs/setup, clean-checkout five-minute path, actual existing canonical commands no nonexistent aliases/deps, scope/effects/troubleshooting, three contributor paths, TDD/characterization/contract/compatibility/authority-effect practice, public PR steps/linked deep guides/preserved provenance/truthful release status; inspect docs and run docs-assurance/command checks. (source: SPEC-0187 AC-1)
- [required] [AC-2] Verify AGENTS stays short router, external-vs-internal flow distinction/no fabricated backlog-spec-run requirement externally, architecture/security/contract changes require design/ADR/independent review not ritual for typo, no agents/policy layer/merge authority, links valid; inspect docs. (source: SPEC-0187 AC-2)
- [required] [AC-3] Verify SUPPORT/CODE_OF_CONDUCT/templates have required proportional sections/security routing/no secrets/no invented contacts-SLA/no forced trivial fields/no CODEOWNERS, valid GitHub template frontmatter; inspect files and run content assertions. (source: SPEC-0187 AC-3)
- [required] [AC-4] Verify `docs/evals/contributor-onboarding.md` records exact model-free command/link/template/clean-checkout results/limits/observed-vs-unverified with no paid/model/global mutation, docs-assurance/catalog/transparency/evidence checks green; inspect evidence and run checks. (source: SPEC-0187 AC-4)
- [required] [AC-5] Verify only 10 declared files changed and gates green; run `node scripts/check-docs-assurance.mjs`, `node scripts/check-catalog.mjs`, `node --test scripts/lib/*.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`, `node scripts/check-capability-transparency.mjs`, `node scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0187-public-contributor-experience-and-onboarding.md --base HEAD~1`. (source: SPEC-0187 AC-5)

Done when every acceptance criterion passes, every listed gate is green with only the 10 declared files changed, and this spec's Results and status are updated.
