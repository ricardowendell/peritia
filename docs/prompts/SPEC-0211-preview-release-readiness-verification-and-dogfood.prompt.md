---
spec: SPEC-0211
spec_sha: 79892c0b021cbbfbbffa0ed7dc46bcb845dc722db7d7653a39bbced2ecd1aa57
contract_sha: 05bb722bfdf65a0b339298380d335875b262141b820233d27c9cdbd93302c8b4
---

# Implementation Prompt: SPEC-0211 Preview release readiness verification and extracted-artifact dogfood trial

## Source Spec

- docs/specs/active/SPEC-0211-preview-release-readiness-verification-and-dogfood.md

## Requirements

- [required] [OB-1] The implementation MUST add `scripts/lib/preview-release-readiness.test.mjs` with deterministic model-free checks that verify release preconditions (package identity/version, matching `CHANGELOG.md` section and release tag format through existing release-archive validation without creating any tag), build the deterministic archive from the hardened checkout, verify manifest/checksum/required runtime files (including the new `src/cli` evidence modules) and runtime dependency closure, and extract it safely into an isolated temporary workspace that is cleaned up. (source: SPEC-0211 OB-1).
- [required] [OB-2] The implementation MUST dogfood a representative consumer journey through the extracted preview archive under isolated HOME/project/temp and minimal PATH with no npm/global tooling: `--version`/`--help`, read-only `capability list|show|doctor`, `init` -> `doctor` -> `activation plan`, the migrated read-only `evidence status|list|show|explain|pending|context` queries, and `skill lint` on a standalone skill copy, asserting real exit/stdout/JSON/state behavior, no writes outside the isolated project/temp and unchanged repository/global state. (source: SPEC-0211 OB-2).
- [required] [OB-3] The implementation MUST include a non-vacuous negative control (for example tampered/unsafe archive or checksum refusal and a missing required runtime file) proving the readiness/verification assertions reject drift rather than always passing. (source: SPEC-0211 OB-3).
- [required] [OB-4] The implementation MUST keep existing consumer-smoke and CLI contract behavior/tests unmodified and green, keep release-archive behavior/tests green, use no new dependency/package script/CI/policy/schema/behavior change, and make no network, npm-install, paid or model draw at validation time. (source: SPEC-0211 OB-4).
- [required] [OB-5] The implementation MUST add only the existing public evidence-query runtime closure to `scripts/lib/release-archive.mjs` (`scripts/evidence-context.mjs` in `RUNTIME_SCRIPT_FILES`/required runtime files, `scripts/lib/evidence-context.mjs` and `scripts/lib/evidence-store-io.mjs` in `RUNTIME_LIBRARY_FILES`) without changing archive format/manifest/checksum/rebuild semantics or allowlisting unrelated dev tooling, so the extracted preview archive can execute the migrated evidence queries. (source: SPEC-0211 OB-5).
- [required] [OB-6] The implementation MUST create `docs/evals/preview-release-readiness.md` recording exact model-free commands/results/counts, archive identity/digest/manifest/runtime-closure facts, dogfood journey steps/outputs/exit codes, negative-control outcome, #116-style timing samples with host/Node/npm details and honest limits (single host, no live workflow/publication, no external consumer/#102 outcome claim). (source: SPEC-0211 OB-6).
- [required] [OB-7] The implementation MUST create `docs/guides/preview-release.md` as the human-gated preview-release runbook/checklist (preconditions, exact build/verify/smoke/readiness commands, the explicit human approval gates before tag creation/push, draft Release creation and publication, rollback/withdrawal, evidence to attach and what remains unverified), and link it from `docs/guides/release-archive.md` without changing existing release-contract statements. (source: SPEC-0211 OB-7).
- [required] [OB-8] The implementation MUST NOT create, move or push tags, create/edit/publish a GitHub Release, trigger the release workflow, bump `package.json` version, edit `CHANGELOG.md`, or alter `.github/workflows/release.yml`/its publication semantics. (source: SPEC-0211 OB-8).
- [required] [OB-9] The implementation MUST NOT edit files outside the five declared files, rewrite historical evidence/specs/ADRs, edit `docs/README.md`, claim production readiness/external outcomes or mutate real project/global state. (source: SPEC-0211 OB-9).
- [suggested] [OB-10] The implementation SHOULD keep the readiness test runtime bounded (single archive build, temporary workspace cleanup in `finally`) and record observed friction/limits from the dogfood trial for future #102/#71 slices without claiming them delivered. (source: SPEC-0211 OB-10).

## Entities

- [required] A deterministic model-free preview-release readiness test and extracted-archive dogfood journey with isolated HOME/project/temp, a negative control, exact evidence with timings/limits, and a human-gated preview-release runbook linked from the release guide; no tag, publication, version bump or artifact-contract change. (source: SPEC-0211 Prompt Notes Entities).
- [required] Files and evidence scope: `scripts/lib/release-archive.mjs`, `scripts/lib/preview-release-readiness.test.mjs`, `docs/evals/preview-release-readiness.md`, `docs/guides/preview-release.md`, `docs/guides/release-archive.md`, `docs/specs/active/SPEC-0211-preview-release-readiness-verification-and-dogfood.md` (source: SPEC-0211 Prompt Notes Entities).

## Approach

- [required] Read the declared release/consumer-smoke/CLI sources and current tree, add only the readiness test, evidence and runbook/link, reuse existing archive/verification APIs, validate with isolated temp workspaces and the declared gates, record exact evidence/results/limits, update spec Results/status and commit locally without push or tag. (source: SPEC-0211 Prompt Notes Approach).
- [required] Read declared sources and current implementation, implement only this bounded slice, preserve compatibility/authority/format contracts, use isolated model-free fixtures and cleanup, record exact evidence/results/limits, run all declared gates/spec-check, commit locally without push or tag (source: SPEC-0211 Prompt Notes Approach).

## Structure

- [write] `scripts/lib/release-archive.mjs` (source: SPEC-0211 files)
- [write] `scripts/lib/preview-release-readiness.test.mjs` (source: SPEC-0211 files)
- [write] `docs/evals/preview-release-readiness.md` (source: SPEC-0211 files)
- [write] `docs/guides/preview-release.md` (source: SPEC-0211 files)
- [write] `docs/guides/release-archive.md` (source: SPEC-0211 files)
- [write] `docs/specs/active/SPEC-0211-preview-release-readiness-verification-and-dogfood.md` (source: SPEC-0211 files)
- [read] `backlog/tasks/task-237 - release-verify-preview-release-readiness-and-dogfood-the-artifact.md` (source: SPEC-0211 source docs)
- [read] `docs/guides/release-archive.md` (source: SPEC-0211 source docs)
- [read] `docs/evals/release-archive.md` (source: SPEC-0211 source docs)
- [read] `docs/evals/cli-commander-pilot.md` (source: SPEC-0211 source docs)
- [read] `docs/evals/quality-baselines.md` (source: SPEC-0211 source docs)
- [read] `docs/decisions/ADR-0011-commander-cli-runtime-dependency.md` (source: SPEC-0211 source docs)
- [read] `docs/specs/active/SPEC-0184-portable-release-archive-and-consumer-smoke.md` (source: SPEC-0211 source docs)
- [read] `docs/specs/active/SPEC-0209-evidence-cli-family-commander-migration-and-retirement-criteria.md` (source: SPEC-0211 source docs)
- [read] `scripts/check-consumer-smoke.mjs` (source: SPEC-0211 source docs)
- [read] `scripts/release-archive.mjs` (source: SPEC-0211 source docs)
- [read] `scripts/lib/release-archive.mjs` (source: SPEC-0211 source docs)
- [read] `scripts/lib/release-archive.test.mjs` (source: SPEC-0211 source docs)
- [read] `scripts/lib/consumer-smoke.test.mjs` (source: SPEC-0211 source docs)
- [read] `.github/workflows/release.yml` (source: SPEC-0211 source docs)
- [read] `package.json` (source: SPEC-0211 source docs)
- [read] `CHANGELOG.md` (source: SPEC-0211 source docs)

## Operations

- [required] Step 1: read the declared specs/ADRs/source and inspect actual current behavior, boundaries and tests before editing (source: SPEC-0211 Scope).
- [required] Step 2: implement the bounded slice in the declared files with isolated temp fixtures/cleanup and no unrelated edits (source: SPEC-0211 Scope).
- [required] Step 3: verify every acceptance criterion and edge/negative case, write the evidence page with exact commands/results/limits and update this spec's Results/status (source: SPEC-0211 Scope).
- [required] Step 4: run all declared tests/gates, confirm exactly the declared files changed and worktree clean, and commit locally with a Conventional Commit without push/tag (source: SPEC-0211 Scope).

## Norms

- [required] Evidence over opinion; preserve the frozen artifact/CLI behavior and existing tests; isolate and clean temporary fixtures; report friction and unverified publication/external limits honestly. (source: SPEC-0211 Prompt Notes Norms).

## Safeguards

- [required] Never edit files outside the declared list, create/push tags, publish or draft releases, bump version/CHANGELOG, add dependencies or change package/CI/policy/schema/authority/release format, weaken tests, rewrite historical provenance, mutate global state or push/tag; stop and report a blocker rather than bypassing a hard constraint. (source: SPEC-0211 Prompt Notes Safeguards).

## Verification

- [required] Verify AC-1: `scripts/lib/preview-release-readiness.test.mjs` passes model-free and deterministically verifies release preconditions, archive build/verify/extraction with required runtime files (including the evidence-query closure)/dependency closure, and the isolated extracted-artifact dogfood journey covering capability, init/doctor/activation plan, migrated evidence queries and skill lint with cleanup/no repo/global writes. (source: SPEC-0211 AC-1).
- [required] Verify AC-2: A non-vacuous negative control proves tampered/unsafe/missing runtime content is rejected; existing consumer-smoke/CLI tests stay unmodified and green, and release-archive behavior/tests stay green with the minimal evidence-query allowlist closure addition. (source: SPEC-0211 AC-2).
- [required] Verify AC-3: `docs/evals/preview-release-readiness.md` records exact commands/results/counts/digests/journey/negative control/timings/limits honestly with no publication/external/#102 claim. (source: SPEC-0211 AC-3).
- [required] Verify AC-4: `docs/guides/preview-release.md` documents the exact human-gated preview-release procedure, approval gates, rollback and unverified items, linked from the release-archive guide. (source: SPEC-0211 AC-4).
- [required] Verify AC-5: Only the six declared files change; no tag/push/publication/version/CHANGELOG/dependency/package/CI/policy/schema/authority/history/docs README edit; all declared gates pass and spec-check holds. (source: SPEC-0211 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
