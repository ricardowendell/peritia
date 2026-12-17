---
spec: SPEC-0164
spec_sha: affcf1a1a3cab3bfcfad93ecb9efa285f2fcb58c87a609f8cc3549909d09aab0
contract_sha: 0f851a2bbeda773d23191b397f40ddf1f9d16b896b881a4cc96afccf232748a1
---

# Implementation Prompt: SPEC-0164 Capability profile model and deterministic pure resolver

## Source Spec

- docs/specs/active/SPEC-0164-capability-profile-resolver.md

## Requirements

- [required] [OB-1] Disabling or marking a skill `manual` changes visibility/planning only and MUST NOT drop or waive a required entry/gate; report it as required/enforced separately (source: SPEC-0164 OB-1).
- [required] [OB-2] MUST define `.peritia/profile.json` v1 and minimal existing-skill examples (source: SPEC-0164 OB-2).
- [required] [OB-3] MUST implement pure deterministic strict TypeScript resolution/planning with distinct installed/enabled/discoverable/ready/required states, diagnostics, native host roots, unmanaged preservation and idempotence (source: SPEC-0164 OB-3).
- [required] [OB-4] MUST keep required gates independent of visibility/disable/manual (source: SPEC-0164 OB-4).
- [required] [OB-5] MUST keep the entry point read-only and plan-only (source: SPEC-0164 OB-5).
- [required] [OB-6] MUST NOT add apply/installer/registry/schema engine/CLI command/trait engine/runtime dependency/global mutation/model draw (source: SPEC-0164 OB-6).
- [suggested] [OB-7] SHOULD reuse existing skill IDs/index and model conventions without changing canonical skills/runner (source: SPEC-0164 OB-7).
- [required] [OB-8] MUST NOT write/apply/install/remove files, touch real global roots, weaken mandatory gates, add shell/model/network/runtime dependency, modify skills/runner/policy/history, or add CLI commands in this slice; treat unknown pin/runtime/target state as unknown/diagnostic, never pass (source: SPEC-0164 OB-8).
- [required] Scope F0: implement the `.peritia/profile.json` v1 model (`version: 1`) and minimal non-mandatory built-in `core`/`python`/`rust` examples from existing skills only; support profile composition/extends, hosts `opencode`/`copilot`/`claude` (unknown/unsupported including Codex/Pi diagnostic), enabled/disabled/manual/required selections, capability selection over indexed skills, optional version pins against caller-supplied identity metadata with honest `version-unknown`/unverified status; reject malformed/unknown fields; no research/data/modernization profile requirements or trait engine (source: SPEC-0164 Scope F0).
- [required] Scope F1: implement pure strict TypeScript deterministic resolution/plan with stable ordering, profile dependency/conflict diagnostics (same skill enabled+disabled, incompatible pins, unsupported host, missing skill/dependency, unknown profile/skill), distinct installed/enabled/discoverable/ready/required states, explicit native project roots OpenCode `.opencode/skills`, Copilot `.github/skills`, Claude `.claude/skills` (priority OpenCode -> GitHub Copilot CLI -> Claude), no cross-host symlink coupling/personal-global targets, deterministic plan operations that preserve unmanaged files/directories and report target/shadow/duplicate/precedence/reason, repeat-plan idempotence; pure modules do no filesystem/process/git/network/clock/randomness/model access (source: SPEC-0164 Scope F1).
- [required] Scope F2: add thin read-only `scripts/capability-profile.mjs` adapter reading profile/project/skills/skills-index/host facts, calling pure resolver, deterministic text/JSON output and exits 0/1/2; no writes/apply/shell/model/network/global mutation and no `peritia` CLI command (source: SPEC-0164 Scope F2).
- [required] Scope F3/documentation: write `docs/analysis/profiles/README.md` and `docs/evals/capability-profiles.md` documenting format/examples/host roots/state/pin/conflict/required-gate/idempotence boundaries, exact commands/results and honest limitations (source: SPEC-0164 Scope F3).
- [required] Acceptance: satisfy AC-1 through AC-4, only declared files change, typecheck/boundaries/lib tests/evidence/spec-check pass, no installer/apply/registry/CLI/runtime dependency/policy change/paid draw (source: SPEC-0164 Acceptance Criteria).

## Entities

- [required] Capability profile (glossary term distinct from bootstrap ProjectProfile, Service category, installed state and authority); `.peritia/profile.json` v1; built-in `core`/`python`/`rust` examples (source: SPEC-0164 Scope F0).
- [required] Hosts OpenCode, GitHub Copilot CLI, Claude with explicit native project roots `.opencode/skills`, `.github/skills`, `.claude/skills`; unsupported Codex/Pi reported honestly (source: SPEC-0164 Scope F0/F1).
- [required] States installed/enabled/discoverable/ready/required; profile composition/extends, enabled/disabled/manual/required, version pins and unknown metadata, dependency/conflict/missing/unsupported diagnostics, shadow/duplicate/precedence, unmanaged preservation, deterministic plan and idempotence (source: SPEC-0164 Prompt Notes Entities).

## Approach

- [required] Read the glossary, architecture rules, ADR-0007, #68/#100 evidence, existing pure TypeScript conventions, skills index and skills; implement pure model/builtins/resolver before the thin read-only entry point and docs/evidence (source: SPEC-0164 Prompt Notes Approach).
- [suggested] Keep the resolver pure and deterministic with caller-supplied facts; do not duplicate or alter existing skill IDs/skills index or runner behavior (source: SPEC-0164 Scope F1).
- [required] Write tests first for model/validation/resolution/plan/diagnostics/idempotence/entry point; run them and see them fail before implementation, then implement until green (source: SPEC-0164 tests, write-implementation-prompt skill).

## Structure

- [write] `src/capabilities/profiles/model.ts` (source: SPEC-0164 files)
- [write] `src/capabilities/profiles/builtins.ts` (source: SPEC-0164 files)
- [write] `src/capabilities/profiles/resolver.ts` (source: SPEC-0164 files)
- [write] `scripts/capability-profile.mjs` (source: SPEC-0164 files)
- [write] `scripts/lib/profile-resolver.test.mjs` (source: SPEC-0164 files)
- [write] `docs/analysis/profiles/README.md` (source: SPEC-0164 files)
- [write] `docs/evals/capability-profiles.md` (source: SPEC-0164 files)
- [write] `docs/specs/active/SPEC-0164-capability-profile-resolver.md` (source: SPEC-0164 files)
- [read] `docs/glossary.md` (source: SPEC-0164 source docs)
- [read] `docs/architecture.md` (source: SPEC-0164 source docs)
- [read] `docs/decisions/ADR-0007-modular-node-typescript-core.md` (source: SPEC-0164 source docs)
- [read] `docs/analysis/activation/README.md` (source: SPEC-0164 source docs)
- [read] `docs/evals/onboarding-adoption.md` (source: SPEC-0164 source docs)
- [read] `docs/capabilities.md` (source: SPEC-0164 source docs)
- [read] `skills.index.json` (source: SPEC-0164 source docs)
- [read] `src/capabilities/evidence/tdd-signature.ts` (source: existing strict TypeScript convention)
- [read] `tsconfig.json` (source: existing strict TypeScript convention)
- [read] `.dependency-cruiser.mjs` (source: existing boundary gate)

## Operations

- [required] Step 1: Inspect glossary/architecture/ADR-0007/#68/#100 evidence, skills index and skills; define exact `.peritia/profile.json` v1 model/types and minimal `core`/`python`/`rust` built-in examples using only existing indexed skills; add model/validation tests first and run them red (source: SPEC-0164 Scope F0, AC-1).
- [required] Step 2: Implement pure deterministic resolver/planner with all states/diagnostics/host roots/unmanaged preservation/required-gate separation/idempotence; add positive/negative/real-skills tests first and run them red then green; verify `npx tsc --noEmit` and boundaries (source: SPEC-0164 Scope F1, AC-2).
- [required] Step 3: Implement thin read-only `scripts/capability-profile.mjs` adapter with deterministic JSON/text output and 0/1/2 exits; add CLI/read-only snapshot tests (no writes) first/after; run listed tests/gates (source: SPEC-0164 Scope F2, AC-3).
- [required] Step 4: Write `docs/analysis/profiles/README.md` and `docs/evals/capability-profiles.md` with format/semantics/examples, exact command results and honest limitations; update spec Results/status; run all listed gates and spec-check with `--base HEAD~1` to prove exact files (source: SPEC-0164 Scope F3, AC-4).
- [required] Step 5: Verify read-only behavior, no model/network/runtime dependency/installer/apply/registry/CLI command/global mutation and only declared files changed; record exact commands/results (source: SPEC-0164 Safeguards, AC-4).

## Norms

- [suggested] Strict TypeScript, Node 24 native erasable syntax, named exports and no ambient effects in `src/`; pure logic in capability module, argv/I/O only in entry point; concise accessible Markdown; design principles Existing tools first, Honest degradation, Proportionality, Human authority, Evidence over assertion, Portability, Empirical improvement (source: SPEC-0164 Prompt Notes Norms).
- [required] Commit with Conventional Commits; no push (source: AGENTS.md, worker convention).

## Safeguards

- [required] Do not write/apply/install/remove files, mutate real global roots or add installer/apply/registry/schema engine/trait engine/runtime dependency/CLI command/model/network draw (source: SPEC-0164 Safeguards, Non-Goals).
- [required] Do not modify skills, eval runner/corpus, canonical architecture/policy/milestones/history or weaken required gates; treat unknown pin/runtime/target state as unknown/diagnostic, never pass (source: SPEC-0164 Safeguards).
- [required] Do not create a second catalogue/authority store or duplicate existing skill IDs; only the exact declared files may change (source: SPEC-0164 Non-Goals, AC-4).

## Verification

- [required] [AC-1] Inspect model/builtins and `docs/analysis/profiles/README.md` for v1 format, minimal non-mandatory core/python/rust examples existing-skill-only, host priority/native roots, enable/disable/manual/required, pins honest unknown status and state distinctions (source: SPEC-0164 AC-1).
- [required] [AC-2] Run `node --test scripts/lib/profile-resolver.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`; inspect pure resolver tests for conflicts/diagnostics/pins/unmanaged preservation/native roots/shadow-precedence/idempotence and required gates surviving visibility disable/manual (source: SPEC-0164 AC-2).
- [required] [AC-3] Run `scripts/capability-profile.mjs` JSON/text positive/negative/exit-0/1/2 checks and read-only snapshots; inspect `docs/evals/capability-profiles.md` commands/results/limitations and no writes/model/network/global mutation (source: SPEC-0164 AC-3).
- [required] [AC-4] Run evidence audit, lib suite, spec-check `--base HEAD~1`, boundaries/typecheck; confirm only the 8 declared files changed and no installer/apply/registry/CLI command/runtime dependency/policy change/paid draw (source: SPEC-0164 AC-4).

Done when every acceptance criterion passes, listed gates are green with only declared files changed, and this spec's Results and status are updated.
