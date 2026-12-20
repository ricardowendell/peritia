---
id: SPEC-0211
title: Preview release readiness verification and extracted-artifact dogfood trial
status: ready
priority: high
milestone: V2.30.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-237
profile: feature
created_at: 2026-12-20
updated_at: 2026-12-20
source_docs:
  - backlog/tasks/task-237 - release-verify-preview-release-readiness-and-dogfood-the-artifact.md
  - 'https://github.com/ricardowendell/peritia/issues/71'
  - 'https://github.com/ricardowendell/peritia/issues/102'
  - docs/guides/release-archive.md
  - docs/evals/release-archive.md
  - docs/evals/cli-commander-pilot.md
  - docs/evals/quality-baselines.md
  - docs/decisions/ADR-0011-commander-cli-runtime-dependency.md
  - docs/specs/active/SPEC-0184-portable-release-archive-and-consumer-smoke.md
  - docs/specs/active/SPEC-0209-evidence-cli-family-commander-migration-and-retirement-criteria.md
  - scripts/check-consumer-smoke.mjs
  - scripts/release-archive.mjs
  - scripts/lib/release-archive.mjs
  - scripts/lib/release-archive.test.mjs
  - scripts/lib/consumer-smoke.test.mjs
  - .github/workflows/release.yml
  - package.json
  - CHANGELOG.md
depends_on:
  - SPEC-0209-evidence-cli-family-commander-migration-and-retirement-criteria
blocks: []
files:
  - scripts/lib/release-archive.mjs
  - scripts/lib/preview-release-readiness.test.mjs
  - docs/evals/preview-release-readiness.md
  - docs/guides/preview-release.md
  - docs/guides/release-archive.md
  - docs/specs/active/SPEC-0211-preview-release-readiness-verification-and-dogfood.md
tests:
  - node --test scripts/lib/preview-release-readiness.test.mjs
  - node --test scripts/lib/release-archive.test.mjs
  - node --test scripts/lib/consumer-smoke.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0211-preview-release-readiness-verification-and-dogfood.md --base HEAD~1
---

# SPEC-0211: Preview release readiness verification and extracted-artifact dogfood trial

> **V2.30.0 bounded release-readiness slice.** After the V2.30.0 hardening
> slices, add a deterministic model-free preview-release readiness test that
> checks release preconditions, builds/verifies/extracts the deterministic
> archive, and dogfoods a representative consumer journey through the extracted
> artifact in isolated HOME/project/temp directories. Record exact evidence and
> the human-gated preview-release runbook/checklist. Never create/push tags,
> publish or draft a GitHub Release, bump versions/CHANGELOG, or claim live
> publication, external consumer or #102 outcomes.

## Purpose

The engineering assessment, V2.29.0 closure and `SPEC-0209` leave the release
surface verified by archive/consumer-smoke tests but without one bounded
readiness gate and a human-gated runbook tying the hardened tree to a preview
release decision. This slice adds a repeatable, isolated readiness test and a
truthful preview-release guide (exact preconditions, commands, approval gates,
rollback and observed-vs-unverified limits) without performing any release
action or altering the shipped artifact contract.

## User Outcome

A maintainer can run one model-free readiness test to confirm package/CHANGELOG
alignment, deterministic archive integrity/closure and that the extracted
preview archive serves a representative consumer journey (including the newly
migrated evidence query family), then follow a concise human-gated runbook for
tag/publish. The evidence page gives exact results/counts/timings/limits, and
nothing is published or tagged without explicit human approval.

## Scope

- The implementation MUST add `scripts/lib/preview-release-readiness.test.mjs` with deterministic model-free checks that verify release preconditions (package identity/version, matching `CHANGELOG.md` section and release tag format through existing release-archive validation without creating any tag), build the deterministic archive from the hardened checkout, verify manifest/checksum/required runtime files (including the new `src/cli` evidence modules) and runtime dependency closure, and extract it safely into an isolated temporary workspace that is cleaned up.
- The implementation MUST dogfood a representative consumer journey through the extracted preview archive under isolated HOME/project/temp and minimal PATH with no npm/global tooling: `--version`/`--help`, read-only `capability list|show|doctor`, `init` -> `doctor` -> `activation plan`, the migrated read-only `evidence status|list|show|explain|pending|context` queries, and `skill lint` on a standalone skill copy, asserting real exit/stdout/JSON/state behavior, no writes outside the isolated project/temp and unchanged repository/global state.
- The implementation MUST include a non-vacuous negative control (for example tampered/unsafe archive or checksum refusal and a missing required runtime file) proving the readiness/verification assertions reject drift rather than always passing.
- The implementation MUST keep existing consumer-smoke and CLI contract behavior/tests unmodified and green, keep release-archive behavior/tests green, use no new dependency/package script/CI/policy/schema/behavior change, and make no network, npm-install, paid or model draw at validation time.
- The implementation MUST add only the existing public evidence-query runtime closure to `scripts/lib/release-archive.mjs` (`scripts/evidence-context.mjs` in `RUNTIME_SCRIPT_FILES`/required runtime files, `scripts/lib/evidence-context.mjs` and `scripts/lib/evidence-store-io.mjs` in `RUNTIME_LIBRARY_FILES`) without changing archive format/manifest/checksum/rebuild semantics or allowlisting unrelated dev tooling, so the extracted preview archive can execute the migrated evidence queries.
- The implementation MUST create `docs/evals/preview-release-readiness.md` recording exact model-free commands/results/counts, archive identity/digest/manifest/runtime-closure facts, dogfood journey steps/outputs/exit codes, negative-control outcome, #116-style timing samples with host/Node/npm details and honest limits (single host, no live workflow/publication, no external consumer/#102 outcome claim).
- The implementation MUST create `docs/guides/preview-release.md` as the human-gated preview-release runbook/checklist (preconditions, exact build/verify/smoke/readiness commands, the explicit human approval gates before tag creation/push, draft Release creation and publication, rollback/withdrawal, evidence to attach and what remains unverified), and link it from `docs/guides/release-archive.md` without changing existing release-contract statements.
- The implementation MUST NOT create, move or push tags, create/edit/publish a GitHub Release, trigger the release workflow, bump `package.json` version, edit `CHANGELOG.md`, or alter `.github/workflows/release.yml`/its publication semantics.
- The implementation MUST NOT edit files outside the five declared files, rewrite historical evidence/specs/ADRs, edit `docs/README.md`, claim production readiness/external outcomes or mutate real project/global state.
- The implementation SHOULD keep the readiness test runtime bounded (single archive build, temporary workspace cleanup in `finally`) and record observed friction/limits from the dogfood trial for future #102/#71 slices without claiming them delivered.

## Non-Goals

- Out of scope: cutting/pushing a tag, publishing or drafting a GitHub Release, running the release workflow, bumping version/CHANGELOG, npm/registry packaging, code signing/PKI/attestation/SBOM, global installers, new CI jobs or package scripts, changes to the release archive format/manifest or any runtime allowlist expansion beyond the explicit evidence-query closure fix, dependencies, production CLI behavior, policy/schema/authority, historical evidence or `docs/README.md`, paid/model/network draws, Linux/Windows or external-consumer verification.
- Remaining #71/#102/#110/#111/#70 and gated remainder work stays queued.

## Acceptance Criteria

1. `scripts/lib/preview-release-readiness.test.mjs` passes model-free and deterministically verifies release preconditions, archive build/verify/extraction with required runtime files (including the evidence-query closure)/dependency closure, and the isolated extracted-artifact dogfood journey covering capability, init/doctor/activation plan, migrated evidence queries and skill lint with cleanup/no repo/global writes.
2. A non-vacuous negative control proves tampered/unsafe/missing runtime content is rejected; existing consumer-smoke/CLI tests stay unmodified and green, and release-archive behavior/tests stay green with the minimal evidence-query allowlist closure addition.
3. `docs/evals/preview-release-readiness.md` records exact commands/results/counts/digests/journey/negative control/timings/limits honestly with no publication/external/#102 claim.
4. `docs/guides/preview-release.md` documents the exact human-gated preview-release procedure, approval gates, rollback and unverified items, linked from the release-archive guide.
5. Only the six declared files change; no tag/push/publication/version/CHANGELOG/dependency/package/CI/policy/schema/authority/history/docs README edit; all declared gates pass and spec-check holds.

## Open Questions

None.

## Prompt Notes

- **Entities:** A deterministic model-free preview-release readiness test and extracted-archive dogfood journey with isolated HOME/project/temp, a minimal evidence-query archive-closure addition, a negative control, exact evidence with timings/limits, and a human-gated preview-release runbook linked from the release guide; no tag, publication, version bump or artifact-format change.
- **Approach:** Read the declared release/consumer-smoke/CLI sources and current tree, add only the readiness test, evidence and runbook/link, reuse existing archive/verification APIs, validate with isolated temp workspaces and the declared gates, record exact evidence/results/limits, update spec Results/status and commit locally without push or tag.
- **Norms:** Evidence over opinion; preserve the frozen artifact/CLI behavior and existing tests; isolate and clean temporary fixtures; report friction and unverified publication/external limits honestly.
- **Safeguards:** Never edit files outside the declared list, create/push tags, publish or draft releases, bump version/CHANGELOG, add dependencies or change package/CI/policy/schema/authority/release format, weaken tests, rewrite historical provenance, mutate global state or push/tag; stop and report a blocker rather than bypassing a hard constraint.
