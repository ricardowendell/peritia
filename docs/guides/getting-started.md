# Getting started

Use Peritia with the tools and workflow you already have. Begin with one skill,
not a new project structure: no bootstrap, scaffold, migration or global config
change is mandatory. Activation is an explicit symlink you can inspect and
remove. The measured onboarding journey and its limitations are in
[onboarding adoption evidence](../evals/onboarding-adoption.md); the frozen
method is [`../analysis/onboarding/protocol.md`](../analysis/onboarding/protocol.md).

Clone the checkout and name it below:

```sh
git clone https://github.com/ricardowendell/peritia.git ~/src/peritia
SRC="${SRC:-$HOME/src/peritia}"
```

Every shell block below sets `SRC` (and `DEST` where needed) with a default, so
it can be pasted into a fresh shell from an existing repository; set `SRC` to
your checkout path if it differs.

## Priority hosts

The measured journey covers hosts in this order: **OpenCode → GitHub Copilot
CLI → Claude Code**. Node 24+ is required for the deterministic CLI checks.

| Priority | Host | User skill root | Version check |
| --- | --- | --- | --- |
| 1 | OpenCode | `~/.config/opencode/skills/` (or `$XDG_CONFIG_HOME/opencode/skills/` when `XDG_CONFIG_HOME` is set) | `opencode --version` |
| 2 | GitHub Copilot CLI | `~/.agents/skills/` (personal roots also include `~/.copilot/skills/`) | `copilot --version` |
| 3 | Claude Code | `~/.claude/skills/` | `claude --version` |

Other documented hosts are kept distinct and were not measured in this
onboarding slice: Codex uses `~/.codex/skills/`; see the [README](../../README.md)
and the [OpenCode integration map](../integrations/opencode.md) for host
integration details. There is no installer, automatic activation, profile
resolver or CLI doctor yet.

## Pre-activation checklist (existing commands only)

Before linking, confirm the canonical checkout is ready and the skill is
available:

```sh
SRC="${SRC:-$HOME/src/peritia}"
node "$SRC/bin/peritia.mjs" skill lint --root "$SRC/skills"
node "$SRC/bin/peritia.mjs" eval list --root "$SRC/skills" --json | grep -q '"skill": "find-blind-spots"'
test -d "$SRC/skills/find-blind-spots" && test -f "$SRC/skills/find-blind-spots/SKILL.md"
command -v opencode && opencode --version   # or copilot / claude for that host
```

These commands use the absolute checkout entry point and absolute `--root`, so
they work from an existing repository directory. Run them from `$SRC` or any
directory; the lint/eval targets are explicit.

`skill lint` validates every `SKILL.md` in the checkout (18 at the measured
commit). `eval list --json` lists skills with eval cases (`find-blind-spots` has
8); it does **not** list a skill directory that has no eval cases, so keep the
direct source `test` too. Warnings on stderr about bootstrap fixture targets are
non-fatal. If Node is missing, these commands fail clearly; treat verification as
unavailable and do not claim it passed.

## Activate explicitly

Choose the destination for your host. Pick one line (the comments are not
commands):

```sh
SRC="${SRC:-$HOME/src/peritia}"
DEST="${DEST:-$HOME/.config/opencode/skills/find-blind-spots}"   # OpenCode (with XDG_CONFIG_HOME: $XDG_CONFIG_HOME/opencode/skills/find-blind-spots)
# Or choose one host destination explicitly:
# DEST="$HOME/.agents/skills/find-blind-spots"                 # GitHub Copilot CLI
# DEST="$HOME/.claude/skills/find-blind-spots"                 # Claude Code
```

Inspect the destination before creating anything. A guard is important because
`ln -s` into an existing directory creates a link *inside* that directory
instead of failing:

```sh
SRC="${SRC:-$HOME/src/peritia}"
DEST="${DEST:-$HOME/.config/opencode/skills/find-blind-spots}"
if [ -e "$DEST" ] || [ -L "$DEST" ]; then
  echo "Exists: $DEST -> $(readlink "$DEST" 2>/dev/null || echo 'not a symlink')"
  echo "Inspect it and stop; do not overwrite an existing directory or unrelated link."
else
  mkdir -p "$(dirname "$DEST")"
  ln -s "$SRC/skills/find-blind-spots" "$DEST"
fi
```

Then verify the link and target:

```sh
SRC="${SRC:-$HOME/src/peritia}"
DEST="${DEST:-$HOME/.config/opencode/skills/find-blind-spots}"
test -L "$DEST" && test "$(readlink "$DEST")" = "$SRC/skills/find-blind-spots" && test -f "$DEST/SKILL.md"
```

Every activation is authorized explicitly by this command and the chosen
`DEST`; nothing scans or links all skills and no global config is rewritten.

## Verify discovery

- **OpenCode:** reload/restart the host if needed. The local API lists registered
  skills at `GET /api/skill` on `opencode serve` (Basic auth with the server
  password printed at startup; first call may warm up), or simply ask it to name
  and use `find-blind-spots`. The API reports the registered list, not per-agent
  model-step permission filtering.
- **GitHub Copilot CLI:** `copilot skill list --json` (model-free; add
  `COPILOT_OFFLINE=true` to avoid network). The activated entry should show name
  `find-blind-spots`, source `personal-agents`, path under
  `~/.agents/skills/find-blind-spots`.
- **Claude Code:** there is no model-free skill-list subcommand in Claude Code
  2.1.339. Its startup debug output reports loaded skill counts/roots (for
  example `Loaded 1 unique skills (... user: 1 ...)`) and does not list names;
  otherwise name the skill explicitly and observe. Use a blocked API probe if
  you want to inspect counts without a model call.

If the skill is not discovered, check `readlink "$DEST"`, the host root above,
and `XDG_CONFIG_HOME` for OpenCode; reload the host. Do not overwrite an
existing directory or link. Missing tools or an unsupported host cannot be
probed by the CLI; record them as unavailable rather than claiming success.

## First useful interaction

Ask for one repository-grounded micro-decision without writes:

```text
Use the find-blind-spots skill. Change request: "<your ambiguous request>".
Inspect this repository first. Ask me one material micro-decision before
proposing or making any change. Do not write or modify any files.
```

A useful first outcome is: the host discovers and uses `find-blind-spots`,
inspects the existing files, asks one material question with a concise
recommendation and trade-off, and writes nothing. No document, scaffold or
migration is required for a clear reversible edit; see
[adaptive discovery](use-cases/adaptive-discovery.md). Check preservation:

```sh
git status --short   # must stay clean; no product writes
```

## Rollback, uninstall and upgrade

Uninstall only the symlink you created, after checking its target:

```sh
SRC="${SRC:-$HOME/src/peritia}"
DEST="${DEST:-$HOME/.config/opencode/skills/find-blind-spots}"
if [ -L "$DEST" ] && [ "$(readlink "$DEST")" = "$SRC/skills/find-blind-spots" ]; then
  rm "$DEST"
else
  echo "Not the Peritia symlink; inspect before removing anything: $DEST"
fi
```

Reload the host if needed and confirm the skill is no longer discovered (or
that the startup count returns to its previous value). Leave other entries in
the host root untouched; remove a root directory only if you created it and it
is empty.

Upgrade the checkout in place; the symlink updates with it:

```sh
SRC="${SRC:-$HOME/src/peritia}"
DEST="${DEST:-$HOME/.config/opencode/skills/find-blind-spots}"
git -C "$SRC" pull --ff-only
node "$SRC/bin/peritia.mjs" skill lint --root "$SRC/skills"
readlink "$DEST"   # still points to $SRC/skills/find-blind-spots
```

Re-run the checklist and discovery check above after upgrading. If you copied a
skill instead of symlinking it, re-copy only after diffing; copied installs do
not update automatically. The measured evidence includes a simulated local
upgrade commit showing the symlink resolving to updated content while discovery
stays intact, and rollback removing it; a live network `git pull` was not run.

## Deterministic CLI

Node 24+ is required. From any directory (using the absolute checkout entry
point and explicit root), run:

```sh
SRC="${SRC:-$HOME/src/peritia}"
node "$SRC/bin/peritia.mjs" --help
node "$SRC/bin/peritia.mjs" eval list --root "$SRC/skills"
node "$SRC/bin/peritia.mjs" skill lint --root "$SRC/skills"
```

These are model-free. Read the [CLI reference](../cli.md) for path semantics,
effects, supported commands and explicit paid model operations. Profile
activation, doctor and registry distribution are planned, not available here.
The existing checklist covers the manual priority-host journey; cross-host
installed-skill inventory, duplicate/precedence reporting and unsupported-host
diagnostics still need manual checks and are inputs for later #69/#89 work.

## Measured evidence and limitations

The bounded, non-interactive scripted-operator sessions and per-host
timings/steps/errors/recovery/preservation/rollback/diagnostics are recorded in
[`../evals/onboarding-adoption.md`](../evals/onboarding-adoption.md). The
activation trial that retained manual symlinks (Skillshare and Vercel Skills
failed must-haves) is [`../evals/activation-trials.md`](../evals/activation-trials.md).
These are onboarding sessions, not paid eval draws; no aggregate speed or
model-behavior superiority claim is made. Claude live sessions were unavailable
in the measured environment (no authentication); its activation, discovery and
rollback were verified model-free. Report your own host versions, timings and
any unavailable step honestly.
