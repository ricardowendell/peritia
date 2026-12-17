---
id: SPEC-0162
title: Cross-harness project activation trial and reuse decision
status: implemented
priority: high
milestone: V2.15.0
capabilities:
  - pipeline
  - evals
task: TASK-185
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-185 - activation-trial-cross-harness-project-activation-and-choose-reuse-before-build.md
  - https://github.com/ricardowendell/peritia/issues/68
  - https://github.com/ricardowendell/peritia/issues/100
  - https://github.com/ricardowendell/peritia/issues/69
  - https://github.com/ricardowendell/peritia/issues/89
  - https://github.com/ricardowendell/peritia/issues/70
  - docs/product/vision.md
  - docs/product/principles.md
  - docs/product/service-blueprint.md
  - docs/product/value-and-evidence.md
  - docs/glossary.md
  - README.md
  - docs/guides/getting-started.md
  - docs/integrations/opencode.md
depends_on: []
blocks:
  - SPEC-0163-onboarding-journey
files:
  - docs/analysis/activation/README.md
  - docs/analysis/activation/trial-protocol.md
  - docs/evals/activation-trials.md
  - docs/specs/active/SPEC-0162-activation-trials.md
tests:
  - node scripts/check-evidence.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0162-activation-trials.md
---

# SPEC-0162: Cross-harness project activation trial and reuse decision

> **V2.15 activation trial (#68; coordinates #100 onboarding and later #69/#89).**
> Runs a reproducible trial comparing manual symlink activation, Skillshare and
> Vercel Skills across three synthetic projects and priority hosts OpenCode ->
> GitHub Copilot CLI -> Claude, under isolated temporary roots. Chooses reuse
> before build based on predeclared must-haves; no installer, profile resolver,
> CLI change or global mutation.

## Purpose

Before #69 builds a profile resolver or #89 exposes activation through the
Peritia CLI, the repository needs evidence about existing cross-harness skill
activation tools and host discovery behavior. Skillshare and Vercel Skills may
already cover project-local activation; alternatively their gaps may justify a
minimal manual workflow. This slice freezes the trial method, runs it safely,
and records a reuse-before-build decision plus concrete inputs for #69/#89.

## User Outcome

A maintainer can read one frozen protocol and evidence page, see the exact
fixture projects, isolated roots, tool/host versions, commands, discovered
skills, duplicate/precedence/opt-out results, dry-run/backup/rollback outcomes
and limitations, and see a clear decision: reuse a named backend if it meets
the must-haves, otherwise retain the manual symlink baseline with documented
requirements for the later resolver/CLI. No consumer machine or global config
is mutated by the trial.

## Scope

- **F0 — frozen activation trial protocol
  (`docs/analysis/activation/trial-protocol.md`).** Define before running the
  comparison:
  - **Three synthetic fixture projects**, created under temporary isolated
    roots from recorded commands: (P1) clean existing repository with no skills
    directory; (P2) existing repository with project-local skills and a
    pre-existing user skill file to preserve; (P3) repository needing duplicate
    skill names, precedence and disabled/opt-out behavior (e.g. a same-name
    project skill and global/parent skill plus an explicit disable/opt-out).
  - **Isolation:** temporary `HOME`/`XDG_*`/project roots, no writes to the
    operator's real `~/.config/opencode/skills`, `~/.agents/skills`,
    `~/.claude/skills` or global config; record before/after digests of
    protected roots or an equivalent proof of no mutation; cleanup and rollback
    procedure.
  - **Arms:** manual symlink baseline; Skillshare; Vercel Skills. External
    tools may be fetched/run ephemerally via `npx` or temporary/project-scoped
    directories only if network/install is needed; pin exact package versions/
    source and checksums where available, never global-install, and record
    unavailable tools honestly rather than substituting silently. Also inspect
    Pi/Codex discovery if safe; priority hosts are OpenCode, GitHub Copilot
    CLI, Claude, and Codex absence/unsupported status is recorded honestly.
  - **Priority hosts:** OpenCode first, GitHub Copilot CLI second, Claude third;
    inspect native discovery roots (OpenCode, `~/.agents/skills` for Copilot,
    Claude `~/.claude/skills`, plus documented project/relative roots), version
    differences, duplicate-name handling, precedence and opt-outs. Record exact
    host/tool versions.
  - **Must-have decision rule (predeclared):** choose reuse only if a backend
    demonstrates all of: project-local activation without global mutation;
    duplicate/disabled skills do not leak through global/parent paths (or are
    reported unsupported with safe fallback); dry-run and backup/rollback
    evidence; works with priority-host discovery. Prefer the simplest reusable
    backend that passes; otherwise retain manual activation and record the
    missing capabilities and inputs for #69/#89. No scoring assertion without
    evidence.
  - **Data collection:** per project/host/arm record commands, versions,
    discovered skill list, duplicate/precedence/disabled results, global
    leakage check, dry-run output, backup/rollback result, errors, time/manual
    steps where useful, and limitations. No paid/model eval draws.
- **F1 — execute and record trial evidence
  (`docs/evals/activation-trials.md`).** Run the actual protocol, capturing
  exact commands/results and negative/unsupported outcomes; preserve evidence
  for each fixture/host/arm; verify no real global roots changed; record
  cleanup. If a host/tool cannot be run in the environment, record that fact
  and limit the claim rather than inventing behavior. Keep manual baseline
  results comparable to the candidate arms.
- **F2 — decision and consumer handoff
  (`docs/analysis/activation/README.md`).** Record the resulting reuse/retain
  decision, evidence links, what #69 (resolver) and #89 (CLI discovery/
  activation) should reuse or implement next, and open gaps/limitations. State
  this is a trial/decision, not an installer, profile or distribution
  implementation; reference `SPEC-0163` as the onboarding consumer.

## Non-Goals

- Implementing an installer, synchronization backend, profile resolver,
  per-project `peritia` CLI commands, host adapters, registry, distribution or
  global config mutation; #69/#89/#70/#71 own later implementation.
- Paid/model eval draws or live onboarding sessions (owned by SPEC-0163);
  no model superiority or universal host-parity claims.
- Changing skills, eval corpus/runner, policy/horizon semantics, canonical
  docs beyond declared files, or cutting a tag.
- Claiming support for hosts/tools not actually tested; hiding unavailable
  hosts, tool failures or negative results.

## Acceptance Criteria

1. `docs/analysis/activation/trial-protocol.md` freezes the three synthetic
   fixture projects, isolated temporary roots and no-global-mutation checks,
   manual/Skillshare/Vercel Skills arms with ephemeral pinning/cleanup, host
   priority OpenCode -> GitHub Copilot CLI -> Claude (plus safe optional
   Pi/discovery and honest Codex status), must-have reuse decision rule and
   data collection.
2. `docs/evals/activation-trials.md` records actual commands, tool/host
   versions, discovered skills per project/host, duplicate-name/precedence/
   opt-out/disabled non-leak results, dry-run/backup/rollback outcomes, errors
   and limitations, with before/after proof that real global roots were not
   mutated and unavailable hosts/tools reported honestly.
3. `docs/analysis/activation/README.md` records the reuse-before-build
   decision (selected backend or manual baseline) and explicit inputs/gaps for
   #69/#89 and onboarding; only declared files change, no installer/profile/
   CLI/dependency/global mutation or paid eval draw is created, and all listed
   gates pass.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** freeze and execute a reproducible three-fixture
  activation trial comparing manual/Skillshare/Vercel Skills under isolated
  temporary roots, honoring host priority OpenCode -> GitHub Copilot CLI ->
  Claude; **MUST** record actual discovery, precedence/duplicates/opt-out/
  disabled non-leak, dry-run/backup/rollback, versions/errors and no-global-
  mutation proof; **MUST** choose reuse only when must-haves are met, otherwise
  retain manual and record #69/#89 inputs. **MUST NOT** globally install/mutate
  real host roots, create an installer/resolver/CLI/registry, or claim
  untested host/tool evidence. **SHOULD** use ephemeral pinned tool runs and
  preserve negative/unavailable outcomes.
- Entities: **Host** (OpenCode, GitHub Copilot CLI, Claude Code, Pi, Codex),
  arm (manual symlink, Skillshare, Vercel Skills), fixture projects P1–P3,
  isolated temp roots, discovery roots, duplicate/precedence/opt-out, disabled
  non-leak, dry-run, backup/rollback, must-have decision rule, reuse decision,
  #69/#89 handoff gaps.
- Approach: inventory installed hosts/tools and their safe discovery
  mechanisms; freeze protocol; create isolated fixtures; run manual baseline
  and backend arms; capture evidence; decide reuse/retain; write analysis
  README/evidence; run gates and spec-check.
- Structure: new `docs/analysis/activation/trial-protocol.md`,
  `docs/analysis/activation/README.md`, `docs/evals/activation-trials.md` and
  this spec; no skill/CLI/source/runtime edits.
- Operations: record host/tool versions and protected-root digests; create
  temp fixtures outside repo; execute arms with temp HOME/XDG/project config;
  inspect discovered skills and edge behavior; rollback/cleanup; write evidence
  with exact commands/results; update Results.
- Norms: concise Markdown/tables, reproducible commands, honest unknowns;
  design principles — Existing tools first, Honest degradation, Evidence over
  assertion, Human authority, Proportionality, Portability, Empirical
  improvement respected; no global side effects.
- Safeguards: **MUST NOT** touch the operator's real global skill/config roots,
  install globally, edit historical/frozen docs/skills/runner/schema/policy or
  active horizon; no paid model/eval draws; treat failed/unavailable runs as
  evidence limitations, not passes; no installer or automatic activation.
- Tests: verify commands/evidence consistency and local links; evidence audit,
  lib test suite, spec-check; confirm protected roots unchanged and only
  declared files changed.

## Results

Implemented 2026-12-17 (docs/evidence only; no installer, resolver, CLI,
runtime, dependency or global mutation).

- **F0/frozen protocol:** `docs/analysis/activation/trial-protocol.md` fixes the
  three fixtures (clean P1, existing project skills + user file P2,
  duplicate/precedence/opt-out P3), isolated temp HOME/XDG roots and protected
  root digests, manual/Skillshare/Vercel arms with pinned ephemeral tools,
  host priority OpenCode -> GitHub Copilot CLI -> Claude (+ Pi optional, Codex
  absent), predeclared must-have rule and data collection.
- **F1/evidence:** `docs/evals/activation-trials.md` records the executed
  commands, `opencode v2.6.1` / `GitHub Copilot CLI 1.0.114` / Claude Code
  `2.1.339` / Pi `1.7.0` / Skillshare `v0.38.6` (verified tarball SHA-256) /
  `skills@1.11.0` versions, discovered skills per fixture/host/arm,
  duplicate/precedence/opt-out/disabled non-leak results, dry-run/backup/
  rollback outcomes, errors/limitations, and before/after digests proving the
  operator's real protected roots were unchanged; temp roots cleaned.
- **F2/decision:** `docs/analysis/activation/README.md` selects the **manual
  symlink baseline**, not reuse: Skillshare lacks project-mode skill backup/
  restore and disabled/preexisting/global duplicate non-leak; Vercel Skills has
  no `add --dry-run`, backup/rollback or `disable`, and overwrote tracked
  `.claude/skills/dupe-skill/SKILL.md` in P3 (8 deletions). Concrete inputs for
  #69/#89 and onboarding consumer `SPEC-0163` are recorded.
- **Gates (worktree, 2026-12-17):** `node scripts/validate-skills.mjs --root
  skills` (18 scanned, All clear), `node scripts/eval.mjs check --root skills`
  (137 cases, no findings), `node --test scripts/lib/evals/*.test.mjs` (575
  pass), `node --test scripts/lib/*.test.mjs` (327 pass), `node --test
  skills/bootstrap-project-harness/scripts/*.test.mjs` (90 pass), `node
  scripts/check-sensor-parity.mjs` (2/2 parity), `node
  scripts/check-evidence.mjs` (6 docs, 0 errors/warnings), `node
  scripts/spec-check.mjs --spec docs/specs/active/SPEC-0162-activation-trials.md`
  (ok contract holds), `npm ci ... && npm run boundaries` (no violations),
  `pdlc preflight` (repo ready for dispatch).
