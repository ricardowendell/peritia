---
id: SPEC-0211
title: Preview release readiness verification and extracted-artifact dogfood trial
status: implemented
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

## Results

Implemented locally in this worktree at base `c9741aa` on Node `v24.22.3` /
npm `11.19.1` (macOS arm64, `Darwin 27.2.0`); exactly the six declared files
changed, no push, tag creation/move, draft/published Release, workflow trigger,
version/`CHANGELOG.md`/dependency/package/CI/policy/schema or `docs/README.md`
edit occurred. Pinned dependencies were installed offline once with
`npm ci --ignore-scripts --no-audit --no-fund --offline` (`node_modules/`
ignored). Model-free evidence with exact commands, counts, archive
identity/digests, dogfood journey, negative control, timing samples and honest
limits is in
[`docs/evals/preview-release-readiness.md`](../../evals/preview-release-readiness.md);
the human-gated runbook/checklist is in
[`docs/guides/preview-release.md`](../../guides/preview-release.md), linked
from [`docs/guides/release-archive.md`](../../guides/release-archive.md).

- **Archive closure fix (minimal, OB-5):** `scripts/lib/release-archive.mjs`
  adds only `scripts/evidence-context.mjs` to `RUNTIME_SCRIPT_FILES` and
  `REQUIRED_RUNTIME_FILES`, and `scripts/lib/evidence-context.mjs` plus
  `scripts/lib/evidence-store-io.mjs` to `RUNTIME_LIBRARY_FILES` (and thus
  required runtime files). Format, manifest, checksum, rebuild semantics and
  the 9-file Commander closure are unchanged; no wildcard or unrelated helper
  is admitted (`RUNTIME_SCRIPT_FILES` 20, `RUNTIME_LIBRARY_FILES` 39,
  `REQUIRED_RUNTIME_FILES` 71). The release guide's allowlist counts and
  preview-runbook link were updated without changing release-contract claims.
- **Readiness test (`scripts/lib/preview-release-readiness.test.mjs`, new):**
  4 deterministic model-free tests pass, covering package identity
  `agent-skills@1.0.0`, matching `CHANGELOG.md` 1.0.0 section and pure
  `validateReleaseTag`/`validate-tag` acceptance (with malformed/mismatch/
  missing-section negatives, no tag command or remote state), explicit
  evidence-query closure allowlisting, a cleanup helper that removes its
  isolated temp workspace on both success and thrown failure, a single
  deterministic archive build from the hardened checkout,
  manifest/checksum/required runtime files/evidence `src/cli` modules/Commander
  9-file closure verification, safe extraction into an isolated OS temp
  workspace cleaned in `finally`, an isolated consumer dogfood journey through
  the extracted archive (`--version`/`--help` with observed 7,449 UTF-8 bytes /
  7,447 UTF-16 code units, read-only `capability list|show|doctor`,
  `init` → `doctor` → `activation plan`, read-only
  `evidence status|list|show|explain|pending|context` with a staged
  project-local fixture, standalone `skill lint`) with real exit/stdout/JSON/
  state assertions under isolated HOME/project/temp and minimal PATH with
  failing npm/npx stubs, unchanged project/extracted/HOME/repository snapshots,
  and a non-vacuous negative control (tampered archive bytes, wrong checksum,
  missing required `scripts/evidence-context.mjs`; safe extraction refuses
  tampered input with no destination). The preview-release runbook writes
  build/notes outputs to an OS temp directory outside the repo (`dist/` is not
  gitignored), records the pre-existing local `v1.0.0` tag at `88f517c` so
  Gate B stops unless a human approves a new tag/version, and makes no remote
  tag/Release or publication claim.
- **Observed archive facts on the final tree:** `peritia-1.0.0.tar.gz`,
  **694,052 bytes**, SHA-256
  `3028e18867ba3494c86f6df508c3da10904b62a615bf193c6d9754b98f404882`,
  268 manifest entries (269 tar entries including `release-manifest.json`;
  269 extracted files), source bytes 2,605,899, formatVersion 1, default
  untagged source `{ tag: null, commit: null, validated: false }`; evidence
  closure files `scripts/evidence-context.mjs` (6,655 bytes, SHA-256
  `27cf6f4aa90df7a3cc40d292e173ccb49ea67ae0fc1fccda8da1d1bfec221804`),
  `scripts/lib/evidence-context.mjs` (31,721 bytes,
  `f71f74b49599437f1d2519fa3c2cb4aa892c5dc288f8eff22a72aa3264076452`) and
  `scripts/lib/evidence-store-io.mjs` (1,057 bytes,
  `314e05fab1f56d1b5ba63af96005f09b1dcf2c6bff81e9150527b59be77747e0`);
  this current-tree measurement supersedes the historical SPEC-0209 archive
  observation without editing historical evidence.
- **Observed gates:** `node --test scripts/lib/preview-release-readiness.test.mjs`
  (4/4), `release-archive.test.mjs` (16/16), `consumer-smoke.test.mjs` (5/5),
  combined `scripts/lib/*.test.mjs` (742/742, `fail 0`, `duration_ms`
  81936.408709), `npx tsc --noEmit` (exit 0, no output), `npm run --silent
  boundaries` (172 modules/556 dependencies, 0 violations),
  `check-docs-assurance` (7 docs/2 SVG/7 Mermaid/0 errors,0 warnings),
  `check-capability-transparency` (6 docs), `check-catalog` (18 checks/4
  profiles/7 intentional differences), `check-evidence` (6 documents/0/0),
  `validate-skills` (18 SKILL.md all clear), `eval check` (137 cases/135
  runnable/2 manual/135 staged, no findings), `check-sensor-parity` (2/2),
  `spec-check --base HEAD~1` (exit 0 after the single local commit) and
  `git diff --check` (exit 0). No live workflow/publication, external consumer
  or `#102` outcome was observed or claimed; existing consumer-smoke and CLI
  contract tests remain unmodified and green.
