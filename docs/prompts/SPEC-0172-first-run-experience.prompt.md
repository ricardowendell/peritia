---
spec: SPEC-0172
spec_sha: b42050863c86b82032ada03f9352feb6da1a6da91e9a77996016113dccb2fa9c
contract_sha: 4f06f646b5122dfb2cde2f7087b41744a7a0e6c4055212cc1a82e419840e3dc1
---

# Implementation Prompt: SPEC-0172 First-run init, project-focused doctor and onboarding documentation

## Source Spec

- docs/specs/active/SPEC-0172-first-run-experience.md

## Requirements

- [required] [OB-1] MUST add thin top-level `peritia init` and read-only profile-scoped `peritia doctor` over existing model/resolver/discovery with non-interactive flags/defaults/refusal/force validation (source: SPEC-0172 OB-1).
- [required] [OB-2] MUST update install docs and static availability/transparency truthfully (source: SPEC-0172 OB-2).
- [required] [OB-3] MUST keep CLI0–CLI4 parity and prove read-only/write boundaries with tests/evidence (source: SPEC-0172 OB-3).
- [required] [OB-4] MUST NOT implement apply/symlinks/global mutation/installer/tarball/npm/registry/new skill/runtime dependency/paid draw/capability init (source: SPEC-0172 OB-4).
- [suggested] [OB-5] SHOULD reuse existing model/discovery and accepted glossary terms (**Activation**) (source: SPEC-0172 OB-5).
- [required] [OB-6] MUST NOT write symlinks/apply/install/remove except explicit `.peritia/profile.json` by init, mutate global roots/config, borrow/overwrite unmanaged files, add runtime dependency/skill/model/network/paid draw/policy change; restore temp artifacts and only 16 declared files change (source: SPEC-0172 OB-6).
- [required] Scope: implement pure first-run helpers (`src/capabilities/profiles/first-run.ts`), thin `scripts/profile-init.mjs` and `scripts/project-doctor.mjs` adapters, top-level `init`/`doctor` dispatch in `bin/peritia.mjs`, tests, docs/transparency updates and `docs/evals/first-run.md`; exact 16 declared files only (source: SPEC-0172 Scope F0–F4).
- [required] Cover compact `.peritia/profile.json` v1 construction (default OpenCode + `core`, validated hosts in OpenCode -> Copilot -> Claude order, reject Codex/Pi/unknown, built-in profile names, extra skills validated/deduped/sorted, sanitized name, only version/name/extends/hosts/non-empty enabled), profile-scoped doctor projection (selected/disabled/manual/required skills, project host roots, relevant global shadows/duplicates, readiness/recovery/profile diagnostics, unrelated globals suppressed) and exit 0/1/2 contracts (source: SPEC-0172 Scope F0–F2).

## Entities

- [required] Activation (glossary), Capability profile v1, Host (OpenCode/Copilot/Claude), `peritia init`, `peritia doctor`, profile writer, profile-scoped discovery, selected/disabled/required entries, shadows/duplicates/readiness/recovery, exit 0/1/2 contracts, manual fallback guard/rollback, planned apply/installer/registry/distribution/tarball (source: SPEC-0172 Prompt Notes Entities).

## Approach

- [required] Read existing model/resolver/discovery scripts/CLI/tests/docs/transparency rules; implement pure first-run helpers + adapters + bin dispatch/tests; update docs/claims/checker/tests; record evidence; run gates (source: SPEC-0172 Prompt Notes Approach).
- [suggested] SHOULD reuse existing model/discovery semantics and accepted glossary terms (**Activation**); keep adapters and wrapper thin with no business rules or ambient effects in pure helpers (source: SPEC-0172 OB-5, Non-Goals).

## Structure

- [write] `bin/peritia.mjs` (source: SPEC-0172 files)
- [write] `src/capabilities/profiles/first-run.ts` (source: SPEC-0172 files)
- [write] `scripts/profile-init.mjs` (source: SPEC-0172 files)
- [write] `scripts/project-doctor.mjs` (source: SPEC-0172 files)
- [write] `scripts/lib/first-run.test.mjs` (source: SPEC-0172 files)
- [write] `scripts/lib/cli.test.mjs` (source: SPEC-0172 files)
- [write] `docs/cli.md` (source: SPEC-0172 files)
- [write] `README.md` (source: SPEC-0172 files)
- [write] `docs/guides/getting-started.md` (source: SPEC-0172 files)
- [write] `docs/capabilities.md` (source: SPEC-0172 files)
- [write] `docs/product/service-blueprint.md` (source: SPEC-0172 files)
- [write] `scripts/lib/capability-transparency.mjs` (source: SPEC-0172 files)
- [write] `scripts/lib/capability-transparency.test.mjs` (source: SPEC-0172 files)
- [write] `scripts/check-capability-transparency.mjs` (source: SPEC-0172 files)
- [write] `docs/evals/first-run.md` (source: SPEC-0172 files)
- [write] `docs/specs/active/SPEC-0172-first-run-experience.md` (source: SPEC-0172 files)
- [read] `docs/glossary.md` (source: SPEC-0172 source docs)
- [read] `docs/analysis/profiles/README.md` (source: SPEC-0172 source docs)
- [read] `docs/analysis/onboarding/protocol.md` (source: SPEC-0172 source docs)
- [read] `skills.index.json` (source: SPEC-0172 source docs)

## Operations

- [required] Step 1: Inspect existing model/resolver/discovery types and scripts, CLI wrapper/dispatch, tests, docs and transparency checker; implement pure strict TypeScript first-run builders/projection in `src/capabilities/profiles/first-run.ts` and thin effectful adapters `scripts/profile-init.mjs`/`scripts/project-doctor.mjs` with deterministic JSON/text and exit codes 0/1/2. (source: SPEC-0172 Scope F0–F1)
- [required] Step 2: Add top-level static `init`/`doctor` dispatch in `bin/peritia.mjs` with wrapper-owned help/usage errors exiting 2 without a child, `--help` exit 0 stdout-only, preserving all CLI0–CLI4 commands/help/forwarding/parity and keeping the wrapper free of business rules/shell/JSON/network/writes; add/update tests for init defaults/overrides/refusal/force/validation and doctor scoping/findings/read-only/exit codes/parity. (source: SPEC-0172 Scope F2, F0–F1 tests)
- [required] Step 3: Refresh `docs/cli.md`, `README.md` (remove destructive all-skill `ln -sfn` quick start; profile-first safe flow and guarded manual fallback/rollback), `docs/guides/getting-started.md` (remove stale planned doctor/resolver wording), `docs/capabilities.md`, `docs/product/service-blueprint.md`, transparency checker/tests truthfully; record exact commands/results/limitations in `docs/evals/first-run.md`. (source: SPEC-0172 Scope F3–F4)
- [required] Step 4: Update spec Results/status implemented; run listed tests/typecheck/boundaries/transparency/evidence/lib suite and spec-check `--base HEAD~1`; confirm only 16 declared files changed and no apply/symlink writes/global mutation/installer/tarball/npm/new runtime dependency/paid draw/tag. (source: SPEC-0172 AC-1–AC-4)

## Norms

- [required] Strict TypeScript/Node 24 erasable syntax; no ambient effects in `src`; thin CLI/adapters; concise docs; design principles Value before configuration, Existing tools first, Honest degradation, Human authority, Proportionality, Evidence over assertion, Portability/Composability; no fabricated metrics or live claims (source: SPEC-0172 Prompt Notes Norms).
- [required] Commit with Conventional Commits; no push (source: AGENTS.md, worker convention).

## Safeguards

- [required] MUST NOT implement apply/symlink creation/removal/backup/rollback, installer, sync, release tarball/npm/registry publication, host adapters, automatic global mutation, interactive TTY prompts, capability-based init, browser UI/dashboard, paid/model/network runs, new skill/runner/eval change, policy/CI/config mutation or tag (source: SPEC-0172 OB-4, Non-Goals).
- [required] MUST NOT write symlinks/apply/install/remove except explicit `.peritia/profile.json` by init; never mutate global roots/config; never borrow/overwrite unmanaged files; no new runtime dependency/skill/model/network/paid draw/policy change; restore temp artifacts and only 16 declared files change (source: SPEC-0172 OB-6).
- [required] `doctor` is read-only and never observes as authority or writes; `init` refuses an existing profile without `--force` and writes only the compact project profile (source: SPEC-0172 Scope F1, AC-1–AC-2).

## Verification

- [required] [AC-1] Verify `bin/peritia.mjs` dispatches top-level `init`/`doctor` with wrapper-owned help/usage errors (exit 2 no child) preserving CLI0–CLI4 parity; `init` defaults OpenCode+core, supports `--project`/`--host`/`--profile`/`--skill`/`--json`/`--force`, writes compact `.peritia/profile.json` with validation, refuses existing profile without `--force`, never writes links/global config; `docs/cli.md` documents contracts (source: SPEC-0172 AC-1).
- [required] [AC-2] Verify `src/capabilities/profiles/first-run.ts` is pure strict TypeScript and `scripts/profile-init.mjs`/`scripts/project-doctor.mjs` are thin adapters; doctor is read-only profile-scoped (selected/disabled/profile skills, project host roots, relevant global shadows/duplicates, readiness/recovery/profile errors, unrelated global skills suppressed, missing/malformed profile exits 2 with init hint); tests cover init defaults/overrides/overwrite/force/host/profile/skill validation/unsupported/read-only and doctor scope/findings/parity/exit codes (source: SPEC-0172 AC-2).
- [required] [AC-3] Verify README/getting-started/docs/cli/capabilities/service-blueprint and capability-transparency checker/tests are refreshed truthfully for init/doctor availability and boundaries (no destructive all-skill `ln -sfn` quickstart; apply/installer/registry/distribution remain planned); `docs/evals/first-run.md` records commands/results/limitations (source: SPEC-0172 AC-3).
- [required] [AC-4] Run `node --test scripts/lib/first-run.test.mjs`, `node --test scripts/lib/cli.test.mjs`, `node --test scripts/lib/capability-transparency.test.mjs`, `node scripts/check-capability-transparency.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`, `node scripts/check-evidence.mjs`, `node --test scripts/lib/*.test.mjs`, `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0172-first-run-experience.md --base HEAD~1`; confirm only 16 declared files change and no apply/symlink writes, global mutation, installer, tarball/npm/registry, new skill/runner/runtime dependency, paid draw or tag (source: SPEC-0172 AC-4).

Done when every acceptance criterion passes, listed gates are green with only declared files changed, and this spec's Results and status are updated.
