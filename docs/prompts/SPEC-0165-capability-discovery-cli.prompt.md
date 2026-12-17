---
spec: SPEC-0165
spec_sha: d849422a18d9168cd6bf90a399c83662348c347512c7479e341f9c8b28d36fec
contract_sha: 96fe02006be08cc64863d5314ae1ba71868511f3f5f02b31bae5a4d442129050
---

# Implementation Prompt: SPEC-0165 Read-only capability discovery, doctor and activation plan CLI

## Source Spec

- docs/specs/active/SPEC-0165-capability-discovery-cli.md

## Requirements

- [required] [OB-1] MUST add thin CLI4 noun+verb dispatch for capability list/show/doctor and activation plan over read-only discovery/resolver modules (source: SPEC-0165 OB-1).
- [required] [OB-2] MUST report paths/source/shadows/duplicates/cross-host overlaps/host availability/version/unsupported/readiness/recovery deterministically with 0/1/2 exits (source: SPEC-0165 OB-2).
- [required] [OB-3] MUST keep all commands read-only/plan-only and preserve CLI0-CLI3 parity (source: SPEC-0165 OB-3).
- [required] [OB-4] MUST update static availability claims and claim-check tests truthfully (source: SPEC-0165 OB-4).
- [required] [OB-5] MUST NOT add apply/installer/registry/runtime dependency/model/network/global mutation or weaken existing controls (source: SPEC-0165 OB-5).
- [required] [OB-6] MUST NOT write files/global roots, add shell/model/network/runtime dependency, alter legacy scripts' behavior, hide unsupported/unknown states or mark planned features available; no apply or automatic activation; treat conflicts/unknown as diagnostics (source: SPEC-0165 OB-6).
- [required] Scope F0: implement pure strict TypeScript discovery rules over caller-supplied host availability/versions, project/global root observations and skill metadata reporting resolved path/source/host, installed/discoverable state, ownership managed/unmanaged, duplicate/shadow/name collisions, cross-host overlaps/precedence, unsupported/unavailable host/version, prerequisites/readiness/actionable recovery; deterministic, no I/O/clock/process/network/model; unknown stays unknown (source: SPEC-0165 Scope F0).
- [required] Scope F1: implement read-only `scripts/capability-discovery.mjs` adapter reading project/global roots and skill metadata with `--project`, `--host`, `--skill`, `--json`, `--help` support; deterministic text/JSON outputs, exits 0/1/2, no writes/apply/shell/model/network/global mutation (source: SPEC-0165 Scope F1).
- [required] Scope F2: add thin static CLI4 dispatch/help/usage in `bin/peritia.mjs`: `peritia capability list|show|doctor` -> discovery script, `peritia activation plan` -> existing SPEC-0164 `scripts/capability-profile.mjs`; wrapper-owned help/usage exit 2 without child, no business rules/shell/flag rewriting/JSON envelope/model/network/write; preserve CLI0-CLI3 parity (source: SPEC-0165 Scope F2).
- [required] Scope F3: update `docs/cli.md` with commands/flags/outputs/read-only-plan-only boundaries; update `docs/capabilities.md`, `docs/product/service-blueprint.md`, `README.md` honestly so read-only discovery/doctor/plan are available while apply/installer/registry/distribution remain planned/not available; refine `scripts/lib/capability-transparency.mjs` and tests/check so planned-feature detection stays truthful without weakening false-availability guards (source: SPEC-0165 Scope F3).
- [required] Scope F4: write `docs/evals/capability-discovery.md` with exact commands/results, tests/parity/read-only snapshots, priority host order, unsupported-host/malformed-profile behavior, model-free dogfooding and honest limitations (source: SPEC-0165 Scope F4).
- [required] Acceptance: satisfy AC-1 through AC-4, only declared files change, typecheck/boundaries/all gates/spec-check pass, no apply/write/global mutation/installer/registry/runtime dependency/model draw/tag (source: SPEC-0165 Acceptance Criteria).

## Entities

- [required] CLI nouns/verbs `capability list|show|doctor` and `activation plan`; pure discovery rules; host priority OpenCode -> GitHub Copilot CLI -> Claude; native roots `.opencode/skills`, `.github/skills`, `.claude/skills`; resolved path/source/host; installed/discoverable; managed/unmanaged; shadows/duplicates/cross-host overlaps; availability/version/unsupported; prerequisites/readiness/recovery; SPEC-0164 deterministic plan; availability vs planned apply/registry/distribution (source: SPEC-0165 Prompt Notes Entities).
- [required] Existing CLI0-CLI3 commands/forwarding/help/exit semantics and `scripts/capability-profile.mjs` (consumed, not redesigned) plus transparency claim docs/checker/tests (source: SPEC-0165 Scope F2/F3).

## Approach

- [required] Ensure SPEC-0164 is merged first; read its `src/capabilities/profiles` API and `scripts/capability-profile.mjs` before implementing the CLI adapter, preserving the pure/thin separation (source: SPEC-0165 depends_on/Approach).
- [required] Write pure discovery and adapter/CLI tests first (list/show/doctor/plan, help/usage, malformed/unsupported/priority/read-only snapshots) and run them red before implementation; then implement discovery/adapter/dispatch and update docs/transparency checker until green (source: SPEC-0165 tests, write-implementation-prompt skill).

## Structure

- [write] `src/capabilities/profiles/discovery.ts` (source: SPEC-0165 files)
- [write] `scripts/capability-discovery.mjs` (source: SPEC-0165 files)
- [write] `bin/peritia.mjs` (source: SPEC-0165 files)
- [write] `scripts/lib/capability-discovery.test.mjs` (source: SPEC-0165 files)
- [write] `scripts/lib/cli.test.mjs` (source: SPEC-0165 files)
- [write] `scripts/lib/capability-transparency.mjs` (source: SPEC-0165 files)
- [write] `scripts/lib/capability-transparency.test.mjs` (source: SPEC-0165 files)
- [write] `scripts/check-capability-transparency.mjs` (source: SPEC-0165 files)
- [write] `docs/cli.md` (source: SPEC-0165 files)
- [write] `docs/capabilities.md` (source: SPEC-0165 files)
- [write] `docs/product/service-blueprint.md` (source: SPEC-0165 files)
- [write] `README.md` (source: SPEC-0165 files)
- [write] `docs/evals/capability-discovery.md` (source: SPEC-0165 files)
- [write] `docs/specs/active/SPEC-0165-capability-discovery-cli.md` (source: SPEC-0165 files)
- [read] `docs/cli.md` (source: SPEC-0165 source docs)
- [read] `docs/glossary.md` (source: SPEC-0165 source docs)
- [read] `docs/architecture.md` (source: SPEC-0165 source docs)
- [read] `docs/capabilities.md` (source: SPEC-0165 source docs)
- [read] `docs/product/service-blueprint.md` (source: SPEC-0165 source docs)
- [read] `docs/evals/onboarding-adoption.md` (source: SPEC-0165 source docs)
- [read] `docs/analysis/activation/README.md` (source: SPEC-0165 source docs)
- [read] `skills.index.json` (source: SPEC-0165 host/root evidence)
- [read] `scripts/check-capability-transparency.mjs` (source: SPEC-0165 existing claim checker)
- [read] `scripts/lib/capability-transparency.mjs` (source: SPEC-0165 existing claim rules)
- [read] `scripts/lib/cli.test.mjs` (source: SPEC-0165 existing CLI tests)

## Operations

- [required] Step 1: Inspect merged SPEC-0164 API/CLI plan entry, existing CLI dispatch/help/tests and transparency checker; define pure discovery input/output and host-root fixtures; write pure discovery tests and CLI/help/usage tests first and run them red (source: SPEC-0165 Scope F0-F2, AC-2).
- [required] Step 2: Implement `src/capabilities/profiles/discovery.ts` and read-only `scripts/capability-discovery.mjs` with deterministic JSON/text 0/1/2 outputs; implement static `capability`/`activation` dispatch and help in `bin/peritia.mjs` forwarding to discovery/profile scripts without business rules; run pure/CLI tests green (source: SPEC-0165 Scope F0-F2, AC-1/AC-2).
- [required] Step 3: Update `docs/cli.md`, `docs/capabilities.md`, service blueprint, README and transparency rules/tests so read-only discovery/doctor/plan are available while apply/installer/registry/distribution stay planned; add positive/negative tests and run `node scripts/check-capability-transparency.mjs` (source: SPEC-0165 Scope F3, AC-3).
- [required] Step 4: Dogfood commands model-free on this repo/fixtures and record exact commands/results/read-only snapshots/limitations in `docs/evals/capability-discovery.md`; update spec Results/status; run full listed gates, typecheck, boundaries and spec-check `--base HEAD~1` (source: SPEC-0165 Scope F4, AC-4).
- [required] Step 5: Confirm CLI0-CLI3 parity, no writes/apply/global mutation/installer/registry/runtime dependency/model draw and only declared files changed (source: SPEC-0165 Safeguards, AC-4).

## Norms

- [suggested] Strict pure TypeScript for shared domain rules; thin CLI/help style matching CLI0-CLI3 noun+verb conventions; concise accessible docs; design principles Existing tools first, Honest degradation, Human authority, Evidence over assertion, Proportionality, Portability, Empirical improvement (source: SPEC-0165 Prompt Notes Norms).
- [required] Commit with Conventional Commits; no push (source: AGENTS.md, worker convention).

## Safeguards

- [required] Do not write files/global roots, add apply/sync, installer/registry/distribution, shell/model/network/runtime dependency or JSON envelope; do not alter legacy scripts' behavior or CLI0-CLI3 parity (source: SPEC-0165 Safeguards, Non-Goals).
- [required] Do not hide unsupported/unknown states or mark planned features available; do not weaken existing capability-transparency guards; treat conflicts/unknown as diagnostics and never promote them to pass (source: SPEC-0165 Safeguards).
- [required] Do not modify skills, eval runner/corpus, historical evidence, policy/milestones or files outside the declared list (source: SPEC-0165 Non-Goals, AC-4).

## Verification

- [required] [AC-1] Inspect `bin/peritia.mjs`/`docs/cli.md`; run help/usage exit-2 no-child checks and existing CLI0-CLI3 tests/parity (`node --test scripts/lib/cli.test.mjs`); confirm thin dispatch/no business rules/write/model (source: SPEC-0165 AC-1).
- [required] [AC-2] Run `node --test scripts/lib/capability-discovery.test.mjs`, inspect pure discovery/CLI outputs for paths/source/shadows/duplicates/cross-host/host availability/version/unsupported/readiness/recovery/priority order and deterministic plan forwarding; confirm read-only snapshots unchanged (source: SPEC-0165 AC-2).
- [required] [AC-3] Run `node --test scripts/lib/capability-transparency.test.mjs` and `node scripts/check-capability-transparency.mjs`; inspect docs availability claims (delivered read-only features available; apply/installer/registry/distribution planned) and negative fixtures still rejected (source: SPEC-0165 AC-3).
- [required] [AC-4] Inspect `docs/evals/capability-discovery.md`; run typecheck, boundaries, evidence audit, lib suite and spec-check `--base HEAD~1`; confirm exact 14 declared files, read-only behavior and no apply/write/global mutation/installer/registry/runtime dependency/model draw/tag (source: SPEC-0165 AC-4).

Done when every acceptance criterion passes, listed gates are green with only declared files changed, and this spec's Results and status are updated.
