# OpenCode integration

Peritia's skills and deterministic capabilities remain standalone. External worker/reviewer tooling may activate selected capabilities and consume documented evidence; no private dependency or specific orchestration system is required. Validate versioned interfaces on one real journey before adding adapters.

How Peritia plugs into OpenCode, and which copy is authoritative.

## What the repo ships

| Path | For | Status |
| --- | --- | --- |
| `skills/` | every skill in the kit | canonical |
| `commands/` | OpenCode slash commands (`/capture`, `/prompt`, `/review-code`, …) | canonical |
| `agents/spec-reviewer.md` | read-only subagent used by `/docs-check` | canonical |
| `claude/commands/`, `claude/agents/` | Claude Code variants of the same set | mirror |
| `.opencode/opencode.json` | repo-local OpenCode config: `"skills": ["./skills"]` | canonical for this checkout only |

The repo is the only source. The machine holds links, never copies.

## What the machine links

| Path | Points to | Kind |
| --- | --- | --- |
| `~/.config/opencode/commands` | `commands/` | one directory symlink |
| `~/.config/opencode/agents/spec-reviewer.md` | `agents/spec-reviewer.md` | per-file symlink |

A command added or edited in `commands/` is visible to OpenCode without a copy
step. There is no second list to keep in sync; a divergence means the path is
still a real directory.

## Skills installation and contextual activation

Current installation is manual and global per host: symlink (or copy) each
directory under `skills/` into the host's skill root — `~/.config/opencode/skills/`
for OpenCode, `~/.claude/skills/` for Claude Code, `~/.codex/skills/` for Codex,
or `~/.agents/skills/` for GitHub Copilot CLI. That exposes all 18 skill
descriptions to the host. It works today, and `git pull` updates symlinked
installs; copied installs must be re-copied.

`~/.config/opencode/skills/` is not automatically a mirror of this repository's
`skills/`. For this checkout, `.opencode/opencode.json` adds `./skills` to the
repo-local OpenCode config so OpenCode opened in this repository sees the 18
skills; that is repository configuration, not a consumer activation feature.

Contextual, per-project capability activation — choosing only relevant
capabilities for a project/profile, with explicit install and diagnostics — is
planned under issues #68, #69 and #89 and is **not implemented** at this time.
There is no registry package, global installer or CLI4 profile command yet; do
not assume one exists. See [`docs/cli.md`](../cli.md) for the read-only CLI3
surface and the deferred authority/activation operations.

## Install

```sh
SRC=~/src/peritia               # the clone, or this repo
mkdir -p ~/.config/opencode/agents

ln -sfn "$SRC/commands" ~/.config/opencode/commands
ln -sfn "$SRC/agents/spec-reviewer.md" ~/.config/opencode/agents/spec-reviewer.md
```

`ln -sfn` replaces a symlink but not a non-empty directory. If commands were
copied before, check that nothing is divergent and remove the directory first:

```sh
diff -rq "$SRC/commands" ~/.config/opencode/commands   # must be empty
rm -rf ~/.config/opencode/commands
ln -sfn "$SRC/commands" ~/.config/opencode/commands
```

Install skills with a per-skill symlink loop (use your host's root):

```sh
mkdir -p ~/.config/opencode/skills   # or ~/.claude/skills, ~/.codex/skills, ~/.agents/skills
for s in "$SRC"/skills/*/; do
  ln -sfn "$s" ~/.config/opencode/skills/"$(basename "$s")"
done
```

The commands/agents install uses symlinks; copying `commands/` and
`agents/spec-reviewer.md` also works if you accept re-copying after updates.

## Verify

```sh
readlink ~/.config/opencode/commands                    # → .../peritia/commands
ls ~/.config/opencode/commands/*.md | wc -l             # same count as commands/
ls -l ~/.config/opencode/skills/ | head                 # per-skill symlinks if installed
```

If a new file in `commands/` does not appear, `readlink` will show that the path
is still a directory or a stale copy. If a skill does not load, check that its
symlink targets the repository's `skills/<id>/` directory and that the host
actually scans that root.

## Claude Code

`claude/commands/` mirrors `commands/` with Claude frontmatter: the set is the
same, minus the OpenCode-only `agent:`/`subagent:` keys. Link it the same way if
you use Claude Code:

```sh
ln -sfn "$SRC/claude/commands" ~/.claude/commands
ln -sfn "$SRC/claude/agents/spec-reviewer.md" ~/.claude/agents/spec-reviewer.md
```
