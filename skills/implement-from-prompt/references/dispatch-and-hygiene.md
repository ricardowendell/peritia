# Dispatch and hygiene reference

Progressive reference for the `implement-from-prompt` skill. It points to the
always-loaded `AGENTS.md` guidance and restates the patterns for the
implementation flow; the skill workflow and its stages stay unchanged.

- **Background dispatch:** read the `AGENTS.md` "Background dispatch (internal
  pdlc)" section. Spawn independent subagents with `background: true` (including
  `tools.subagent({ ..., background: true })` in Code Mode), end the turn after
  dispatch, and resume from the idle notification instead of running
  `subagents_wait` polling loops around active workers. Dispatch eligible
  independent specs concurrently (one worktree per spec) and fan in after the
  notifications. One-spec-per-worker, worktree isolation, review gates and human
  merge gates stay unchanged.
- **Tool usage and context hygiene:** read the `AGENTS.md` "Tool usage and
  context hygiene" section. Prefer `read`/`grep`/`glob` over shell for file
  inspection, use shell only for a pipeline/command, filter or summarize long
  output in `execute` (target <8 KB), and batch independent reads/searches in one
  turn or one `execute` call. Generate large files programmatically in `execute`
  instead of streaming through `write`; use `edit` for incremental changes; stay
  inside the assigned worktree and verify the path before writing. Gates, scope
  rules and verification requirements do not change.
