---
id: SPEC-0181
title: Security baseline — threat model, SECURITY policy and workflow hardening
status: implemented
priority: high
milestone: V2.24.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-207
profile: feature
created_at: 2026-12-18
updated_at: 2026-12-18
source_docs:
  - backlog/tasks/task-207 - security-threat-model-SECURITY-policy-and-workflow-hardening-baseline.md
  - https://github.com/ricardowendell/peritia/issues/111
  - https://github.com/ricardowendell/peritia/issues/110
  - https://github.com/ricardowendell/peritia/issues/106
  - docs/architecture.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - docs/pipeline.md
  - .github/workflows/skills.yml
  - package.json
  - package-lock.json
  - README.md
  - CONTRIBUTING.md
depends_on: []
blocks: []
files:
  - SECURITY.md
  - docs/security/threat-model.md
  - .github/workflows/skills.yml
  - scripts/lib/workflow-security.mjs
  - scripts/lib/workflow-security.test.mjs
  - README.md
  - CONTRIBUTING.md
  - docs/evals/security-baseline.md
  - docs/specs/active/SPEC-0181-security-baseline-threat-model-and-workflow-hardening.md
tests:
  - node --test scripts/lib/workflow-security.test.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/check-catalog.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0181-security-baseline-threat-model-and-workflow-hardening.md
---

# SPEC-0181: Security baseline — threat model, SECURITY policy and workflow hardening

> **V2.24.0 #111 P0/M5 PROD3 first bounded slice.** Documents a proportionate
> threat model/risk register, publishes `SECURITY.md`, hardens the existing CI
> workflow (minimal permissions, immutable SHA-pinned actions, fork/no-secret
> safety), inventories the pinned dev dependencies and records a supply-chain/
> update policy. Model-free docs/tests only: no new dependency, scanner,
> workflow job, admin/GitHub-setting change, sandbox/PKI claim or policy change.

## Purpose

Baseline `2c0222d` has ADR-0009 review authority/provenance and SPEC-0179
observed recovery reporting, but no tracked `SECURITY.md`, threat model or
workflow security tests. #111 asks for a public security posture proportionate
to a local-first public repository that reads repository content, runs
authorized model-free checks and mutates project-local activation roots. Real
GitHub account/ruleset settings and private disclosure capability cannot be
assumed from the repository, so the first slice records what is verifiable and
leaves human admin actions explicit rather than inventing claims.

## User Outcome

A maintainer or security reporter finds one honest security policy and threat
model: supported versions, how to report vulnerabilities through a verified
route (or documented maintainer route where verification is unavailable),
assets/actors/entrypoints/trust boundaries, risk ratings, tests and residual
same-user/PKI/sandbox limits. CI runs with explicit minimal `contents: read`
permissions, immutable commit-SHA-pinned actions with readable version
comments, no `pull_request_target`/secret exposure, and the existing mandatory
checks preserved. A pure workflow-security validator and negative fixtures
fail closed on regressions; supply-chain posture for the four pinned dev
dependencies is documented without adding tools or enabling settings.

## Scope

- **F0 — threat model, risk register and security policy
  (`docs/security/threat-model.md`, `SECURITY.md`).**
  - Threat model with assets (source/config, evidence/authority, managed
    activation links/state, credentials, release artifacts), actors
    (maintainer, external contributor, agent/worker, consumer, malicious
    repository/content/artifact/dependency), entrypoints (CLI args/JSON/
    Markdown, Git paths, profile/backup/receipt/journal state, subprocess/
    install, CI/forks, artifact publishing) and a trust-boundary diagram:
    human/policy authority → agent → Peritia pure core/effect adapter →
    consuming workspace/tools → evidence consumer, plus the separate GitHub
    runner and release boundary.
  - Classify trusted caller inputs vs untrusted claims; reuse ADR-0009 producer
    provenance/authority boundaries; state explicitly that allowlisted producer
    is not authentication and no sandbox or malicious same-user process defense
    exists. Risk register with likelihood/impact, mitigations, tests, residual
    risk and owner covering path traversal/symlinks/TOCTOU, command/shell and
    environment/secret exposure, untrusted schema/JSON size/depth, malicious
    Markdown/prompt injection, forged/replayed receipts, log/artifact
    redaction, stale policy and publication/retention constraints coordinated
    with #117–#119 (no trust uplift from storage/persistence).
  - `SECURITY.md`: supported-version table aligned honestly with unreleased
    `#71` distribution status (main/preview vs released artifacts; do not
    claim released tarballs or registry versions), private disclosure channel
    only if a real path is verified during implementation; otherwise document
    the maintainer route and record verification blocker, no invented emails/
    personal contact. Triage expectations realistic for a solo maintainer.
    Link threat model, tests and limitations.
  - Record the supply-chain inventory and policy: four pinned devDependencies
    (`@swc/core`, `@types/node`, `dependency-cruiser`, `typescript`), pinned
    lockfile, `npm ci --ignore-scripts --no-audit --no-fund`, zero runtime
    dependencies, license/install-script/native-binary/transitive posture,
    advisory/update review policy and offline vs CI network limitations. Do not
    claim repository APIs/advisory scans were executed unless actually captured.

- **F1 — workflow hardening and pure security validation
  (`.github/workflows/skills.yml`, `scripts/lib/workflow-security.mjs`,
  `scripts/lib/workflow-security.test.mjs`).**
  - Workflow: declare explicit minimal top-level `permissions: contents: read`
    (no write scopes), pin `actions/checkout` and `actions/setup-node` to
    verified immutable 40-hex commit SHAs with readable version comments
    (resolve the intended v7 tag to its real commit; never guess), keep
    `pull_request:` (never `pull_request_target`), no repository secrets in PR
    workflows, no credential-persisting checkout beyond the pinned fetch-depth
    need (`persist-credentials: false` if compatible with the current
    push/PR flow, or document why), and preserve every existing validate step
    and command semantics (including `check-catalog` parity, typecheck,
    changed-spec helper and mandatory test steps).
  - `scripts/lib/workflow-security.mjs`: pure dependency-free text
    parser/validator (no fs/process/network/model, imports nothing external)
    returning deterministic findings for: missing or write-capable
    `permissions`, non-SHA/unpinned `uses`, missing readable version comment
    on pinned actions, forbidden `pull_request_target`/unsafe trigger, secrets
    reference in workflow, `continue-on-error: true` on mandatory steps. No
    execution of workflow or checks.
  - `scripts/lib/workflow-security.test.mjs`: asserts the real
    `.github/workflows/skills.yml` passes and contains the pinned action
    SHA/version comments, explicit permissions and preserved required steps;
    negative in-memory/temp fixtures prove each violation (missing
    permissions, write scope, tag/branch pin, missing comment,
    `pull_request_target`, secrets reference, `continue-on-error: true`,
    malformed/unparseable workflow) fails with an actionable diagnostic.
    Existing lib-test glob runs these tests in mandatory CI/local gates; no new
    package script or catalog step is required unless the actual workflow adds
    a new required command (do not add one).

- **F2 — truthful docs and model-free evidence (`README.md`,
  `CONTRIBUTING.md`, `docs/evals/security-baseline.md`).**
  - Link `SECURITY.md` and the threat model from README and CONTRIBUTING
    without claiming a new active horizon beyond V2.24.0. Keep reporting
    guidance distinct from feature/bug support.
  - `docs/evals/security-baseline.md` records exact model-free commands/
    results/limits: workflow validator positive/negative tests, resolved
    action SHAs/version comments, permissions, preserved required steps,
    check-catalog parity, dev-dependency/lockfile hashes or inventory,
    `npm ci --ignore-scripts` behavior, what GitHub settings/private reporting
    were verified vs left as human admin items, and explicit residual risks
    (same-user hostile process, no sandbox/PKI, no dependency scanner
    adoption).

## Non-Goals

- No Dependabot/Renovate/CodeQL/secret-scanning or GitHub ruleset/branch-
  protection/private-disclosure setting change, no GitHub admin/API mutation,
  no new security workflow/job, no credentials, no `pull_request_target`, no
  auto-merge or auto-publishing.
- No new runtime/dev dependency, lockfile change, release tarball (#71) or
  adapter (#70), no scanner installation, no paid/behavioural/model/network
  evaluation, no PKI/signing/attestation/sandbox claim.
- No activation persistence/recovery/lock protocol change (#109 follow-up
  specs), no policy/ADR/contract/CLI/evidence-schema change, no paid draw or
  tag, no unrelated refactor or skill edits.

## Acceptance Criteria

1. `docs/security/threat-model.md` covers assets, actors, entrypoints, trust
   boundary diagram, ADR-0009 authority/provenance separation, same-user/
   sandbox limits and a concrete risk register with likelihood/impact,
   mitigations/tests, residual risk and owner including path/symlink/TOCTOU,
   untrusted input/Markdown, forged/replayed evidence, secret/log redaction and
   #117–#119 publication constraints. `SECURITY.md` states honest supported
   versions, verified disclosure route or documented blocker/maintainer route
   with no invented contact, and links policy/tests/limits.
2. `.github/workflows/skills.yml` has explicit minimal `permissions`,
   verified immutable commit-SHA-pinned `actions/checkout`/`setup-node` with
   readable version comments, no `pull_request_target`/secrets exposure and
   preserves all existing mandatory validate steps/commands and catalog parity;
   `node scripts/check-catalog.mjs` still exits 0.
3. `scripts/lib/workflow-security.mjs` is pure/dependency-free and
   `scripts/lib/workflow-security.test.mjs` proves the real workflow passes and
   each negative fixture (missing/write permissions, unpinned action, missing
   version comment, forbidden trigger, secrets reference, `continue-on-error`,
   malformed text) fails deterministically with actionable diagnostics; tests
   run through the existing lib-test gate without new scripts/jobs.
4. Supply-chain inventory records the four dev dependencies, lockfile/install
   flags, license/install-script/native/advisory posture and update policy with
   no dependency/lockfile change; GitHub settings/scanners are documented as
   human/admin follow-ups, not verified claims.
5. README/CONTRIBUTING link the security policy/threat model
   accurately; `docs/evals/security-baseline.md` records exact model-free
   commands/results/limits. Only the 9 declared files change; listed tests,
   full lib tests, `tsc --noEmit`, `boundaries`, `check-catalog`,
   `check-evidence` and `spec-check` pass.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST document a threat model/trust-boundary
  diagram/risk register in `docs/security/threat-model.md` covering assets,
  actors, entrypoints, ADR-0009 authority/provenance boundaries, same-user/
  sandbox limits, path/symlink/TOCTOU, untrusted input/Markdown, forged/
  replayed evidence, secret/log redaction and #117–#119 publication/retention
  constraints with concrete mitigations/tests/residual risks/owners. It MUST
  publish `SECURITY.md` with honest supported versions, a verified disclosure
  route or documented maintainer route and blocker (no invented contacts),
  and links to the threat model/tests. It MUST harden
  `.github/workflows/skills.yml` with explicit minimal `permissions`,
  verified immutable commit-SHA-pinned `actions/checkout`/`actions/setup-node`
  with readable version comments, no `pull_request_target`/secrets exposure,
  and preserve every existing validate step/command and catalog parity. It
  MUST add pure dependency-free workflow security validation and negative/
  positive tests in `scripts/lib/workflow-security.mjs` and
  `scripts/lib/workflow-security.test.mjs` for missing/write permissions,
  unpinned actions/missing version comments, forbidden triggers, secrets
  references, `continue-on-error` and malformed input, without executing
  workflows/checks. It MUST inventory the pinned dev dependencies/lockfile/
  license/install-script/native/advisory posture and document supply-chain/
  update policy without claiming scans/settings that were not verified. It
  MUST update README/CONTRIBUTING and `docs/evals/security-baseline.md`
  truthfully with exact model-free commands/results/limits. It MUST NOT enable
  Dependabot/CodeQL/secret scanning/rulesets/branch protection or any GitHub
  admin setting, add CI jobs/permissions beyond minimal read, add dependencies/
  lockfile changes, scanner automation, sandbox/PKI/attestation claims, policy/
  ADR/contract change, activation protocol change, paid draw or tag. It SHOULD
  reuse existing test globs/catalog parity and keep the change deterministic,
  minimal and model-free.
- Entities: assets (source/config, evidence/authority, managed activation
  links/state, credentials, release artifacts), actors (maintainer, external
  contributor, agent/worker, consumer, malicious repo/content/artifact/
  dependency), entrypoints (CLI args/JSON/Markdown, Git paths, profile/backup/
  receipt state, subprocess/install, CI/forks, publishing), trust boundaries
  (policy authority → agent → pure core/effect adapter → workspace/evidence
  consumer; GitHub runner/release), risk register, provenance/authority
  (ADR-0009), same-user hostile process, no sandbox/PKI, SECURITY.md supported
  versions/disclosure, workflow `permissions: contents: read`, immutable
  40-hex action commit SHAs with version comments, `pull_request` vs
  `pull_request_target`, secrets, `continue-on-error`, four devDependencies,
  lockfile, `npm ci --ignore-scripts --no-audit --no-fund`, human admin items.
- Approach: Inspect workflow/package/lockfile/README/CONTRIBUTING/ADR-0009/
  docs and resolve real action v7 commit SHAs; write threat model/SECURITY and
  workflow pins/permissions; add pure validator with negative fixtures and run
  red then green; record supply-chain inventory/evidence; update docs; run
  gates; update spec Results/status implemented; commit locally.
- Structure: `SECURITY.md`, `docs/security/threat-model.md`,
  `.github/workflows/skills.yml`, `scripts/lib/workflow-security.mjs`,
  `scripts/lib/workflow-security.test.mjs`, `README.md`, `CONTRIBUTING.md`,
  `docs/evals/security-baseline.md`, this spec. No changes to
  package/lockfile/dependencies, check-catalog scripts (unless a new workflow
  command were added, which is forbidden), docs/pipeline, ADRs/contracts, CLI/
  activation code or frozen artifacts.
- Operations: Step 1 write red negative fixtures/tests for workflow validator
  and record baseline checks. Step 2 resolve pinned action SHAs and harden the
  workflow permissions/pins while preserving steps; implement pure validator
  and see tests pass plus `node scripts/check-catalog.mjs` 0. Step 3 write
  threat model/SECURITY/supply-chain policy and docs links; collect model-free
  evidence; update this spec Results/status implemented; run gates and
  `spec-check --base HEAD~1`; confirm only 9 declared files and commit locally.
- Norms: Public-first local-first security posture, honest verified vs
  unverified claims, strict separation of authority/evidence (ADR-0009), no
  secret contents, deterministic model-free tests, no sandbox/PKI overclaim,
  Conventional Commit locally, no push.
- Safeguards: Never invent contacts or claim GitHub settings/advisory scans/
  signing/sandbox guarantees not observed; never add secrets/credentials,
  unsafe triggers, write permissions, new CI jobs/dependencies/scanners or
  admin mutation; never expose real user data/credentials in fixtures or
  evidence; temporary fixtures only; restore/keep repo clean.
- Tests: pure workflow-security validator positive actual workflow and
  negative fixtures (permissions absent/write, tag/branch pin, missing version
  comment, pull_request_target, secrets, continue-on-error, malformed);
  existing mandatory steps/check-catalog parity; docs/evidence consistency;
  full lib tests, tsc, boundaries, check-evidence, spec-check.

## Results

Implemented for `V2.24.0` (issue #111 first slice); exact model-free commands,
observed outputs, verified vs human-admin items and limits are in
[`docs/evals/security-baseline.md`](../../docs/evals/security-baseline.md).

- **F0:** `docs/security/threat-model.md` records assets, actors, entrypoints,
  the trust-boundary diagram (human/policy authority → agent → pure core/effect
  adapter → workspace/tools → evidence consumer, plus separate GitHub runner
  and future release boundary), ADR-0009 authority/provenance separation,
  explicit same-user/no-sandbox/no-PKI limits, path/symlink/TOCTOU, command/
  secret/log, untrusted schema/Markdown, forged/replayed receipts, stale
  policy, #117–#119 publication/retention constraints, supply-chain inventory/
  policy and a 12-row risk register with likelihood/impact, mitigations/tests,
  residual risk and owner. `SECURITY.md` states honest supported versions
  (unreleased `main`/preview vs archived tags; no published package/tarball —
  #71 pending), no invented contacts, conditional private GitHub reporting with
  its verification blocker plus documented maintainer route, solo-maintainer
  triage expectations and links to threat model/tests/limits.
- **F1:** `.github/workflows/skills.yml` declares top-level
  `permissions: contents: read`, pins `actions/checkout` to
  `3d3c42e5aac5ba805825da76410c181273ba90b1` (`# v7.0.1`) and
  `actions/setup-node` to `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce`
  (`# v7.2.0`) after resolving the public tags via `git ls-remote`/GitHub API,
  keeps `push`/`pull_request` (no `pull_request_target`), no secrets,
  `persist-credentials: false`, and preserves every existing validate step and
  `check-catalog` parity. `scripts/lib/workflow-security.mjs` is a pure
  dependency-free parser/validator with deterministic findings for missing/
  write permissions, unpinned/non-40-hex actions, missing version comments,
  forbidden trigger, secrets references, `continue-on-error` and malformed
  input; `scripts/lib/workflow-security.test.mjs` passes the real workflow and
  covers every negative fixture (13/13) through the existing lib-test gate.
- **F2:** `README.md` and `CONTRIBUTING.md` link `SECURITY.md`, the threat
  model and evidence with reporting guidance separate from feature/bug support;
  `docs/evals/security-baseline.md` records exact commands/results, resolved
  SHAs, permissions, preserved steps, lockfile SHA-256
  `a173ce6ab5177af2d5fe6dbca0a023fab0ae5f8a779ed6cb2d34014f25fb55fc`, the four
  devDependency/license/install-script/native inventory, `npm ci
  --ignore-scripts --no-audit --no-fund` behavior, verified vs human-admin
  items and residual risks.
- **Gates:** `node --test scripts/lib/workflow-security.test.mjs` 13/13;
  `node --test scripts/lib/*.test.mjs` 478/478; `npx tsc --noEmit`,
  `npm run --silent boundaries` (123 modules, 363 dependencies),
  `node scripts/check-catalog.mjs` (13 checks, 4 profiles, 7 intentional
  differences, 0 errors/warnings), `node scripts/check-evidence.mjs` (6 docs,
  0/0) and `spec-check --base HEAD~1` pass; `git diff --name-only HEAD~1` lists
  exactly the 9 declared files. No dependency/lockfile/policy/ADR/contract/CLI/
  activation change, no GitHub admin/scanner setting, no tag or push.
- **Residual limits:** same-user hostile process, no sandbox, no PKI/signature/
  attestation, storage/persistence is not trust uplift (#117–#119), private
  reporting availability unverified, GitHub admin/scanner settings are human
  follow-ups, CI hardening is statically verified locally (branch not pushed),
  and #71 release artifacts/distribution remain unimplemented.
