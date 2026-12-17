# Getting started

Use Peritia with the tools and workflow you already have. Begin with one skill,
not a new project structure.

Clone: `git clone https://github.com/ricardowendell/peritia.git ~/src/peritia`.

| Host | Skill discovery root |
| --- | --- |
| OpenCode | `~/.config/opencode/skills/` |
| Claude Code | `~/.claude/skills/` |
| Codex | `~/.codex/skills/` |
| GitHub Copilot CLI | `~/.agents/skills/` |

Check your host version and existing destination. Create the root if necessary,
then symlink the desired directory, e.g. for OpenCode:

```sh
mkdir -p ~/.config/opencode/skills
ln -s ~/src/peritia/skills/find-blind-spots ~/.config/opencode/skills/find-blind-spots
```

Do not replace an existing directory or link without inspecting it. To remove
this installation, verify the destination is the symlink you created, then
unlink only that symlink. Restart/reload the host if required. Name the skill
explicitly in your request; manual installation options, optional command stubs
and host integration details are described in the [README](../../README.md) and
the [OpenCode integration map](../integrations/opencode.md).

## First useful interaction

Ask the agent to use find-blind-spots to challenge an existing plan, investigate
the project first and ask one material question at a time. No document is
required for a clear reversible edit. See [adaptive discovery](use-cases/adaptive-discovery.md).

## Deterministic CLI

Node 24+ is required. From the checkout, run:

```sh
node bin/peritia.mjs --help
node bin/peritia.mjs eval list --root skills
node bin/peritia.mjs skill lint --root skills
```

These are model-free. Read the [CLI reference](../cli.md) for path semantics,
effects, supported commands and explicit paid model operations. Profile
activation, doctor and registry distribution are planned, not available here.

If a skill is not discovered, verify its path and host discovery settings.
If a tool is missing, treat verification as unavailable and follow the
capability's recovery guidance rather than claiming it passed.
