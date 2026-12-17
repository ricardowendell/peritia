# Activation trial decision (SPEC-0162)

**Decision: retain the manual symlink baseline; do not adopt Skillshare v0.38.6
or Vercel Skills `skills@1.11.0` as the project activation backend as-is.**
This is a trial/decision record, not an installer, profile resolver,
distribution mechanism or implementation of #69/#89; it gives those tasks and
the onboarding consumer [SPEC-0163](../../specs/active/SPEC-0163-onboarding-journey.md)
the measured inputs and gaps.

- Frozen method: [`trial-protocol.md`](trial-protocol.md)
- Executed evidence: [`../../evals/activation-trials.md`](../../evals/activation-trials.md)

## Must-have scoreboard (predeclared rule)

The rule in the protocol requires **all four** must-haves before reuse; manual
is the retained fallback. Evidence is in the linked evidence page.

| Must-have | Manual baseline | Skillshare v0.38.6 | Vercel Skills `skills@1.11.0` |
| --- | --- | --- | --- |
| Project-local activation without global mutation | Pass (project-only links; isolated global roots unchanged) | Pass for skill/config roots (only isolated `xdg/cache/skillshare/version-check.json`) | Pass (no `HOME`/XDG writes during project activation) |
| Duplicate/disabled non-leak or safe report/fallback | Partial: reports project conflicts and preserves them, but cannot suppress pre-existing/global `dupe-skill` | Partial/not met: reports `kept local: dupe-skill` and prunes disabled `beta`, but disabled/pre-existing/global `dupe-skill` remains discovered in every host | Not met: overwrites same-name tracked project `.claude/skills/dupe-skill` (8 deletions, no backup), no `disable` command, pre-existing/global duplicates remain discovered |
| Dry-run and backup/rollback for project skills | Preflight plan + manual rollback restored clean `git status`; no built-in backup | Dry-run works; project-mode backup/restore explicitly unsupported (`except for agents`) | `add --dry-run` unknown; no backup; remove deletes lock entry and cannot restore removed/overwritten skill |
| Priority-host discovery (OpenCode → Copilot CLI → Claude) | Pass on all three tested priority hosts (empty on Pi optional) | Pass on all three; doctor warns Claude/Copilot shared-folder overlap and OpenCode cross-load | Pass on all three (`.agents` canonical plus `.claude` symlinks); overwrite risk remains |

Neither candidate meets all must-haves, so no backend is selected for reuse.
Skillshare is the closest candidate (project-local, real dry-run, safe conflict
report for local same-name folders, disable/ignore, priority-host discovery) but
fails project-skill backup/rollback and parent/global disabled non-leak. Vercel
Skills is the shortest install path and lands on `.agents/skills` discovered by
OpenCode/Copilot/Pi, but fails dry-run/backup/rollback, has no disable command,
and performs a reported destructive overwrite of an existing project skill.

## What was actually observed

- **Three fixtures executed** under isolated temp `HOME`/XDG/project roots:
  clean repo P1, existing project skills + pre-existing user file P2, and
  duplicate/precedence/opt-out P3. Manual, Skillshare and Vercel arms all ran
  for each fixture; exact commands, versions, discovered names/paths, and exits
  are in the evidence page.
- **Host order and discovery verified model-free:** OpenCode `v2.6.1` (`GET
  /api/skill`), GitHub Copilot CLI `1.0.114` (`skill list --json`), Claude Code
  `2.1.339` (startup debug count/roots; no model-free skill-list command), Pi
  `1.7.0` optional RPC `get_commands`; Codex absent and unclaimed.
- **Global roots protected:** before/after SHA-256 manifests of the operator's
  real OpenCode/Copilot/Claude skill roots and config files were identical
  (except timestamp), and no trial command ran without isolated `HOME`/XDG.
- **No paid/model draw** and no installer/profile/CLI/dependency/global config
  change was created.

## Inputs for #69 (profile resolver)

1. **Resolution model:** resolve a project profile into project-local entries
   only, with explicit per-host roots observed here: OpenCode `.opencode/skills`
   (and `.agents/skills` plus `.claude/skills` compat), Copilot CLI
   `.github/skills` / `.agents/skills` / `.claude/skills` (personal
   `.copilot/skills` and `.agents/skills`), Claude `.claude/skills` (personal
   `~/.claude/skills`), Pi `.agents/skills` / `.pi/skills`. Prefer the shared
   `.agents/skills` canonical copy + Claude `.claude/skills` link only if the
   resolver implements an overwrite guard; otherwise write native roots without
   touching global roots.
2. **Precedence and duplicates:** preserve existing non-symlink project skills
   and user files; never overwrite them. Report conflicts with the target path
   and require explicit force/backup (Skillshare's `kept local ... (sync
   --force replaces them)` is the safe-report behavior to emulate; Vercel's
   Claude overwrite is the counterexample). OpenCode selected project
   `.opencode/skills` over compat/global copies; Copilot selected project
   `.github/skills` over `.claude`/personal copies; Claude loaded duplicate names
   without deduplicating in its load count, so the resolver must define and
   report precedence itself rather than assume host dedupe.
3. **Opt-out/disable semantics:** support source/profile exclusion (Skillshare
   `.skillignore` / dry-run prune) and host-native disable where available
   (Copilot `disabledSkills` toggling `enabled: false`), while reporting that
   pre-existing or user-global same-name skills can still be discovered through
   parent/global paths. Do not claim non-leak unless the resolver also manages
   or explicitly blocks those roots; OpenCode model-step permission/autoinvoke
   filtering and Claude per-skill opt-out were not provable model-free.
4. **Safety features from evidence:** dry-run plan showing every create/prune,
   backup/snapshot of touched target files/directories before mutation, rollback
   restoring a clean tree, preservation checks for untracked user files, and
   honest unsupported reports for missing hosts (Codex) or unavailable flags.
   Skillshare project mode provides the dry-run/conflict semantics but not
   project-skill backup/restore; implement the missing backup/rollback and
   parent/global checks in #69/#89 rather than whitelisting a backend.

## Inputs for #89 (CLI discovery/activation)

- **Discovery:** provide a model-free list/inspect command over project and
  global roots that reports each skill's resolved path/source, shadows/duplicates,
  and cross-host overlaps (Skillshare `doctor -p` warnings — Copilot reading
  Claude's folder and OpenCode loading a Claude project skill — are concrete
  cases to surface). Include per-host availability/version and unsupported
  status honestly (Codex absent in this environment).
- **Activation:** default to project-local, print a dry-run plan first, expose
  explicit include/exclude/disable state, snapshot/backup before writes, support
  rollback, and never write operator global roots. Keep the manual symlink
  baseline usable as the documented fallback until this CLI surface exists.
- **Do not reuse unexamined claims:** Vercel Skills' `list` agent labeling did
  not match the full host discovery results, and its install has no dry-run or
  backup; Skillshare's project mode lacks backup/restore for skills and its
  `init` help advertised flags rejected by the parser. Treat these as inputs to
  implement and test, not features to assume.

## Open gaps and limitations

- Codex was absent and not tested/claimed; Pi is optional discovery only.
- Claude Code 2.1.339 has no model-free skill-list output; evidence is
  startup-debug counts/roots plus filesystem fixtures, not exact chosen names or
  model behavior.
- OpenCode `/api/skill` lists registered skills, not per-agent model-step
  filtering for `permissions` deny or `opencode/autoinvoke: false`.
- Skillshare and Vercel findings are version-pinned to `v0.38.6` and
  `skills@1.11.0`; behavior may differ in later releases and must be re-trialed
  before reuse. No model superiority, universal host-parity or performance claim
  is made.
- The onboarding consumer [SPEC-0163](../../specs/active/SPEC-0163-onboarding-journey.md)
  should use the retained manual symlink baseline and existing-command checklist
  for its journey, citing this trial; no installer or automatic activation was
  added by SPEC-0162.
