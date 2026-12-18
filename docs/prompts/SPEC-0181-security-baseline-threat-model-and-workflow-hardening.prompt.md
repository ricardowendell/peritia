---
spec: SPEC-0181
spec_sha: f19536a5bf44e21bbe504ca6710a7c1ec6b9d6c81ea377b698cd73e7258db126
contract_sha: cbc1e849712df5ae61069df0ba627beb3e10505bbb8bc6e2c29fd90fffea9ae4
---

# Implementation Prompt: SPEC-0181 Security baseline — threat model, SECURITY policy and workflow hardening

## Source Spec

- docs/specs/active/SPEC-0181-security-baseline-threat-model-and-workflow-hardening.md

## Requirements

- [required] [OB-1] MUST document a threat model/trust-boundary diagram/risk register in `docs/security/threat-model.md` covering assets, actors, entrypoints, ADR-0009 authority/provenance boundaries, same-user/sandbox limits, path/symlink/TOCTOU, untrusted input/Markdown, forged/replayed evidence, secret/log redaction and #117–#119 publication/retention constraints with concrete mitigations/tests/residual risks/owners (source: SPEC-0181 OB-1).
- [required] [OB-2] MUST publish `SECURITY.md` with honest supported versions, a verified disclosure route or documented maintainer route and blocker (no invented contacts), and links to the threat model/tests (source: SPEC-0181 OB-2).
- [required] [OB-3] MUST harden `.github/workflows/skills.yml` with explicit minimal `permissions`, verified immutable commit-SHA-pinned `actions/checkout`/`actions/setup-node` with readable version comments, no `pull_request_target`/secrets exposure, and preserve every existing validate step/command and catalog parity (source: SPEC-0181 OB-3).
- [required] [OB-4] MUST add pure dependency-free workflow security validation and negative/positive tests in `scripts/lib/workflow-security.mjs` and `scripts/lib/workflow-security.test.mjs` for missing/write permissions, unpinned actions/missing version comments, forbidden triggers, secrets references, `continue-on-error` and malformed input, without executing workflows/checks (source: SPEC-0181 OB-4).
- [required] [OB-5] MUST inventory the pinned dev dependencies/lockfile/license/install-script/native/advisory posture and document supply-chain/update policy without claiming scans/settings that were not verified (source: SPEC-0181 OB-5).
- [required] [OB-6] MUST update README/CONTRIBUTING and `docs/evals/security-baseline.md` truthfully with exact model-free commands/results/limits (source: SPEC-0181 OB-6).
- [required] [OB-7] MUST NOT enable Dependabot/CodeQL/secret scanning/rulesets/branch protection or any GitHub admin setting, add CI jobs/permissions beyond minimal read, add dependencies/lockfile changes, scanner automation, sandbox/PKI/attestation claims, policy/ADR/contract change, activation protocol change, paid draw or tag (source: SPEC-0181 OB-7).
- [suggested] [OB-8] SHOULD reuse existing test globs/catalog parity and keep the change deterministic, minimal and model-free (source: SPEC-0181 OB-8).
- [required] Cover threat model/risk register/SECURITY policy, workflow permissions/SHA pins/negative tests, supply-chain inventory/policy, and truthful docs/evidence (source: SPEC-0181 Scope F0–F2).

## Entities

- [required] assets (source/config, evidence/authority, managed activation links/state, credentials, release artifacts), actors (maintainer, external contributor, agent/worker, consumer, malicious repo/content/artifact/dependency), entrypoints (CLI args/JSON/Markdown, Git paths, profile/backup/receipt state, subprocess/install, CI/forks, publishing), trust boundaries (policy authority → agent → pure core/effect adapter → workspace/evidence consumer; GitHub runner/release), risk register, provenance/authority (ADR-0009), same-user hostile process, no sandbox/PKI, SECURITY.md supported versions/disclosure, workflow `permissions: contents: read`, immutable 40-hex action commit SHAs with version comments, `pull_request` vs `pull_request_target`, secrets, `continue-on-error`, four devDependencies, lockfile, `npm ci --ignore-scripts --no-audit --no-fund`, human admin items (source: SPEC-0181 Prompt Notes Entities).

## Approach

- [required] Inspect workflow/package/lockfile/README/CONTRIBUTING/ADR-0009/docs and resolve real action v7 commit SHAs; write threat model/SECURITY and workflow pins/permissions; add pure validator with negative fixtures and run red then green; record supply-chain inventory/evidence; update docs; run gates; update spec Results/status implemented; commit locally (source: SPEC-0181 Prompt Notes Approach).

## Structure

- [write] `SECURITY.md` (source: SPEC-0181 files)
- [write] `docs/security/threat-model.md` (source: SPEC-0181 files)
- [write] `.github/workflows/skills.yml` (source: SPEC-0181 files)
- [write] `scripts/lib/workflow-security.mjs` (source: SPEC-0181 files)
- [write] `scripts/lib/workflow-security.test.mjs` (source: SPEC-0181 files)
- [write] `README.md` (source: SPEC-0181 files)
- [write] `CONTRIBUTING.md` (source: SPEC-0181 files)
- [write] `docs/evals/security-baseline.md` (source: SPEC-0181 files)
- [write] `docs/specs/active/SPEC-0181-security-baseline-threat-model-and-workflow-hardening.md` (source: SPEC-0181 files)
- [read] `docs/architecture.md` (source: SPEC-0181 source docs)
- [read] `docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md` (source: SPEC-0181 source docs)
- [read] `docs/pipeline.md` (source: SPEC-0181 source docs)
- [read] `package.json` (source: SPEC-0181 source docs)
- [read] `package-lock.json` (source: SPEC-0181 source docs)
- [read] `backlog/tasks/task-207 - security-threat-model-SECURITY-policy-and-workflow-hardening-baseline.md` (source: SPEC-0181 source docs)

## Operations

- [required] Step 1 (test red): create `scripts/lib/workflow-security.test.mjs` with failing tests for the real `.github/workflows/skills.yml` (positive) and negative fixtures (missing/write permissions, unpinned tag/branch action, missing version comment, forbidden `pull_request_target`, secrets reference, `continue-on-error: true`, malformed text). Run `node --test scripts/lib/workflow-security.test.mjs` and see the new tests fail before implementation (`scripts/lib/workflow-security.mjs` absent). (source: SPEC-0181 Scope F1, AC-3)
- [required] Step 2 (workflow + validator): resolve the intended `actions/checkout` and `actions/setup-node` v7 tags to verified immutable 40-hex commit SHAs; update `.github/workflows/skills.yml` with explicit top-level `permissions: contents: read`, SHA-pinned actions with readable version comments, fork-safe `pull_request:`/no secrets/no `pull_request_target`, preserving every existing validate step and command. Implement pure dependency-free `scripts/lib/workflow-security.mjs` returning deterministic diagnostics/findings; run `node --test scripts/lib/workflow-security.test.mjs` and `node scripts/check-catalog.mjs` and see both pass with no new workflow command/job. (source: SPEC-0181 Scope F1, AC-2, AC-3)
- [required] Step 3 (threat model/policy/supply chain/docs): write `docs/security/threat-model.md` (assets/actors/entrypoints/trust-boundary diagram/risk register incl. ADR-0009 same-user limits, #117–#119 constraints and supplied dev-dependency/lockfile/license/install-script/advisory/update policy), `SECURITY.md` (honest supported versions, verified disclosure route or documented blocker/maintainer route, no invented contacts), update README/CONTRIBUTING/docs README links and supply-chain inventory without claiming unverified GitHub settings/scans. (source: SPEC-0181 Scope F0, F2, AC-1, AC-4)
- [required] Step 4 (evidence/gates/commit): create `docs/evals/security-baseline.md` with exact model-free commands/results/limits (validator positive/negative tests, resolved SHAs/permissions/preserved steps, check-catalog parity, dev dep/lockfile inventory, verified vs human admin items, residual risks). Update this spec's Results/status `implemented`; run `node --test scripts/lib/workflow-security.test.mjs`, `node --test scripts/lib/*.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`, `node scripts/check-catalog.mjs`, `node scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0181-security-baseline-threat-model-and-workflow-hardening.md --base HEAD~1`; confirm `git diff --name-only HEAD~1` lists only the 9 declared files; commit locally with a Conventional Commit, no push. (source: SPEC-0181 Scope F2, AC-5)

## Norms

- [required] Public-first local-first security posture, honest verified vs unverified claims, strict separation of authority/evidence (ADR-0009), no secret contents, deterministic model-free tests, no sandbox/PKI overclaim, Conventional Commit locally, no push (source: SPEC-0181 Prompt Notes Norms).

## Safeguards

- [required] Never invent contacts or claim GitHub settings/advisory scans/signing/sandbox guarantees not observed; never add secrets/credentials, unsafe triggers, write permissions, new CI jobs/dependencies/scanners or admin mutation; never expose real user data/credentials in fixtures or evidence; temporary fixtures only; restore/keep repo clean; no changes outside the 9 declared files (source: SPEC-0181 Non-Goals/Safeguards).

## Verification

- [required] [AC-1] Verify `docs/security/threat-model.md` and `SECURITY.md` exist with assets/actors/entrypoints/diagram/ADR-0009 boundaries/same-user and sandbox limits/risk register/mitigations-tests/residual risks/owners, honest supported versions and verified disclosure or documented blocker/maintainer route without invented contacts; inspect docs. (source: SPEC-0181 AC-1)
- [required] [AC-2] Verify `.github/workflows/skills.yml` has minimal `permissions`, verified immutable 40-hex action pins with readable version comments, no `pull_request_target`/secrets exposure, preserves existing mandatory steps and `check-catalog` parity; run `node scripts/check-catalog.mjs`. (source: SPEC-0181 AC-2)
- [required] [AC-3] Verify `scripts/lib/workflow-security.mjs` is pure/dependency-free and `scripts/lib/workflow-security.test.mjs` proves the real workflow passes and every negative fixture fails with actionable diagnostics through existing lib-test gate; run `node --test scripts/lib/workflow-security.test.mjs` and `node --test scripts/lib/*.test.mjs`. (source: SPEC-0181 AC-3)
- [required] [AC-4] Verify supply-chain inventory/policy documents the four dev deps, lockfile/install flags, license/install-script/native/advisory posture and update policy with no dependency/lockfile change; GitHub settings/scanners documented as human/admin follow-ups; inspect evidence/diff (`package.json`/`package-lock.json` unchanged). (source: SPEC-0181 AC-4)
- [required] [AC-5] Verify README/CONTRIBUTING/`docs/evals/security-baseline.md` are truthful with exact commands/results/limits; only 9 declared files changed; run tests, `npx tsc --noEmit`, `npm run --silent boundaries`, `node scripts/check-catalog.mjs`, `node scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0181-security-baseline-threat-model-and-workflow-hardening.md --base HEAD~1`. (source: SPEC-0181 AC-5)

Done when every acceptance criterion passes, every listed gate is green with only the 9 declared files changed, and this spec's Results and status are updated.
