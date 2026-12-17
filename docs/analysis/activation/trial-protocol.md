# Activation trial protocol (SPEC-0162)

Frozen before executing the comparison on 2026-12-17. This is a trial protocol,
not an installer or activation feature. No consumer machine, real global skill
root or global host config is mutated.

## Tool and host inventory (observed)

| Component | Observed version | Use in trial |
| --- | --- | --- |
| OpenCode | `opencode v2.6.1` | priority host 1; discovery via local `opencode serve` + `GET /api/skill` |
| GitHub Copilot CLI | `GitHub Copilot CLI 1.0.114` | priority host 2; discovery via `copilot skill list --json` |
| Claude Code | `2.1.339` (native) | priority host 3; discovery via startup debug log (model-free, API blocked) |
| Pi | `1.7.0` | optional discovery via RPC `get_commands` |
| Codex | not installed (`codex` absent) | recorded absent; not installed or claimed |
| Node / npx | `v24.22.3` / `11.19.1` (`/Users/wendell/.local/share/mise/installs/node/24.22.3/bin`) | runs ephemeral `skills@1.11.0` |
| Skillshare | `v0.38.6`, `skillshare_0.38.6_darwin_arm64.tar.gz` | ephemeral temp binary; tarball SHA-256 `5ae537c1429e0d43b898ac4507bda8a3b87c1bc5f299c0ea4f1225e3b91b3cf8`; `checksums.txt` SHA-256 `8644026dc7f7bc3e3f84e302cf56ccb8cf4c07a4f43047f857e53fb381b273d9`; `shasum -a 256 -c` OK |
| Vercel Skills | npm `skills@1.11.0` | ephemeral `npx --yes skills@1.11.0` with isolated npm cache; npm `dist.integrity` `sha512-vR7f/MGsM35UERuDF+puDh/7I4YtJEouYMnw1VplAeyvPLu9+sec4Cph6xsZbP0kUpQUEzczb1J5k1SUMFrfrw==`, `dist.shasum` `e554d6baaf0c3efc81acfe7d2c132a7300ce5add` |

## Fixture projects (P1-P3)

All fixtures live under a fresh temporary root `$TRIAL` (outside the repository),
with per case/arm isolated `HOME`, `XDG_CONFIG_HOME`, `XDG_DATA_HOME`,
`XDG_CACHE_HOME`, `XDG_STATE_HOME`, `TMPDIR` and `npm_config_cache`. Each case
has `src/skills/` with `alpha-skill`, `beta-skill` (and `dupe-skill` for P3); each
skill is `SKILL.md` with `name` and `description` frontmatter. `project/` is a
Git fixture with a local-only commit and no global Git config changes.

| Fixture | Pre-state (recorded before activation) |
| --- | --- |
| **P1** clean existing repository | git repo with `README.md` and `src/app.txt`; no skills directories anywhere in project or isolated `$HOME`. |
| **P2** existing project skills + user file | git repo with project-local skills `.opencode/skills/project-existing-opencode`, `.github/skills/project-existing-copilot`, `.claude/skills/project-existing-claude`, and pre-existing user file `.claude/skills/user-notes.txt`; isolated user skills `~/.config/opencode/skills/user-opencode`, `~/.claude/skills/user-claude`, `~/.agents/skills/user-agents`, `~/.copilot/skills/user-copilot`. |
| **P3** duplicate / precedence / opt-out | git repo with same-name project skills `dupe-skill` in `.opencode/skills`, `.github/skills` and `.claude/skills`; isolated global/parent `dupe-skill` in `~/.config/opencode/skills`, `~/.claude/skills`, `~/.agents/skills` and `~/.copilot/skills`. Source adds `alpha-skill`, `beta-skill`, `dupe-skill`. |

Fixture creation is command-recorded and executed from a temporary helper
script (`setup-fixtures.sh` in `$TRIAL`, removed after the trial; the commands
below are its contents with `make_skill` expanding to a directory plus
`SKILL.md`):

```sh
# per arm in manual skillshare vercel and p in p1 p2 p3
mkdir -p "$c/home" "$c/xdg/config" "$c/xdg/data" "$c/xdg/cache" \
  "$c/xdg/state" "$c/npmcache" "$c/tmp" "$c/src/skills" "$c/project"
# write src/skills/{alpha-skill,beta-skill}/SKILL.md (P3 also dupe-skill)
(
  cd "$c/project"
  git init -q
  git config user.name "Trial Fixture"
  git config user.email "trial@example.invalid"
  printf '# Fixture %s\n' "$p" > README.md
  mkdir -p src && printf 'fixture %s\n' "$p" > src/app.txt
  # P2: write the three hosted existing project skills and .claude/skills/user-notes.txt
  # P3: write project same-name dupe-skill in .opencode/.github/.claude skills roots
  git add -A && git commit -qm "fixture $p"
)
# P2: write the four isolated user skills under $c/home/.config/opencode/skills,
# .claude/skills, .agents/skills and .copilot/skills
# P3: write isolated user dupe-skill in those same four roots
```

Every case/arm starts from an independent copy of the fixture and a fresh
isolated root. Each arm is wrapped in `env -i` with a PATH containing the tool
binaries and the isolated `HOME`, `XDG_*`, `TMPDIR` and `npm_config_cache`.

## Arms

| Arm | Activation command (from project root, isolated env) | Cleanup/rollback probe |
| --- | --- | --- |
| **Manual symlink baseline** | preflight each target path (preserve existing non-symlink directories or mark conflict), then `ln -sfn <src>/skills/<name> .opencode/skills/<name>`, `.github/skills/<name>`, `.claude/skills/<name>` for source skills (P3 skips conflicting existing same-name directories) | no built-in dry-run/backup; dry-run is the preflight plan; rollback removes only created symlinks and compares tree digest to pre-activation |
| **Skillshare** | `skillshare init -p --targets claude,copilot,opencode` then `skillshare install <src>/skills/<name> -p --yes --skip-audit` per source skill, then `skillshare sync -p --dry-run` and `skillshare sync -p` | project `sync --dry-run`; `backup -p`/`restore -p` probes; disable via `skillshare disable <name> -p` + `sync -p` |
| **Vercel Skills** | `npx --yes skills@1.11.0 add <src>/skills --skill <names> -a claude-code -a opencode -a github-copilot -y` (project default; `DISABLE_TELEMETRY=1 DO_NOT_TRACK=1`) | `add --dry-run` probe; `install --dry-run`; `remove` + `install` rollback probe; `list --json`; no disable command claimed unless observed |

External tools are shown their real `--help`; if a flag or backend capability is
absent or unavailable it is recorded as unsupported, not silently substituted.
Skillshare and `skills@1.11.0` are never installed globally; Skillshare runs from a
temp extraction of the verified release tarball, Vercel Skills via ephemeral
`npx` with an isolated npm cache.

## Priority host discovery probes

Hosts are probed with the same isolated `HOME`/XDG and project roots:

1. **OpenCode (first):** start `opencode serve --hostname 127.0.0.1 --port <port>`
   with `OPENCODE_PASSWORD=trial-pw`; call `GET /api/skill` once to warm up, wait
   ~2 s, then `GET /api/skill` with Basic auth `opencode:trial-pw`; record non-builtin
   IDs, paths and descriptions. This is a model-free registry read; it does not
   execute a model. `/api/skill` is recorded as the registered list, not a proof
   of model-step permission/autoinvoke filtering.
2. **GitHub Copilot CLI (second):** `COPILOT_OFFLINE=true
   COPILOT_AUTO_UPDATE=false COPILOT_HOME=$HOME/.copilot copilot skill list --json`;
   record source/name/path/enabled (builtins filtered from the table, named in
   notes). `copilot skill disable/enable <name>` tests host opt-out.
3. **Claude Code (third):** no model-free skill-list subcommand exists in
   `2.1.339` (`claude --help`, `claude doctor`, `claude plugin validate` checked).
   Run startup debug with `ANTHROPIC_BASE_URL=http://127.0.0.1:9`,
   `ANTHROPIC_API_KEY=dummy`, `CLAUDE_CODE_MAX_RETRIES=0`, `API_TIMEOUT_MS=1000`,
   `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1`, `--debug --debug-file`; the
   expected API connection failure is not a model draw. Record the
   `Loaded N unique skills (... user/project ...)` and root lines; names are not
   enumerated by the CLI, so the claim is limited to counts/roots and filesystem
   inventory.
4. **Pi (optional):** `pi --mode rpc --no-session --offline --approve` with stdin
   `{"id":"1","type":"get_commands"}`; record `source:"skill"` commands/paths.
   Codex absence is recorded from `command -v codex` (no install attempted).

## Predeclared must-have reuse decision rule

A backend is reusable **only if it demonstrates all** of the following on the
evidence collected above:

1. **Project-local activation without global mutation:** activates source skills
   into the project for priority hosts while operator protected roots and isolated
   global skill/config roots remain unchanged (tool cache writes are recorded, not
   treated as activation).
2. **Duplicate/disabled non-leak:** duplicate or disabled skills do not leak
   through global/parent paths, or the backend reports the limitation/conflict
   with a safe fallback (no silent overwrite and no claim of non-leak).
3. **Dry-run and backup/rollback evidence:** a preview of project changes plus a
   working backup/rollback path for project skills.
4. **Works with priority-host discovery:** the activated project skills are
   discovered by OpenCode, GitHub Copilot CLI and Claude (priority order), with
   host version differences/limitations recorded.

Prefer the simplest reusable backend that passes every must-have; otherwise
retain the manual symlink baseline and record missing capabilities and concrete
inputs for #69 (profile resolver) and #89 (CLI discovery/activation). No score
assertion is made without evidence; unavailable hosts/tools are limitations, not
passes.

## Data collection

For each fixture (P1-P3) x arm (manual/Skillshare/Vercel) x host record:

- exact commands + exit status, tool/host versions, and actual files/symlinks;
- discovered skill list (or Claude count + root evidence with stated limit);
- duplicate-name/precedence winner, disabled/opt-out result, and global/parent
  leakage check;
- global-leakage check per isolated HOME/XDG (before/after digests) and protected
  operator-root digests before/after;
- dry-run output, backup/rollback result, errors/unsupported outcomes and manual
  step count where useful;
- no paid model or behavioural eval draw is run; no skill/CLI/runner/policy edits.

## Isolation, protected roots and cleanup

Before the first arm and after the last arm, record a SHA-256 digest (sorted
listing entries + symlink targets + file contents) of the operator's real
protected roots and global config files:

- `~/.config/opencode/skills`
- `~/.config/opencode/opencode.json`, `AGENTS.md`, `commands`, `agents`,
  `plugins`, `cli.json`, `opencode-mem.jsonc`, `tui.json`, `service.json`
  (the whole `~/.config/opencode` directory is not hashed because it contains a
  347 MB `node_modules` tree; these are its config/skill entry points)
- `~/.agents/skills`, `~/.claude/skills`, `~/.claude/settings.json`, `~/.claude.json`
- `~/.copilot/skills`, `~/.copilot/settings.json` (if present)
- `~/.config/skillshare` and `~/.config/skills` (if present)

The before/after manifests are compared byte for byte apart from their timestamp
line. Every tool/host invocation uses `env -i` with temporary `HOME`, `XDG_*`,
`TMPDIR`, `npm_config_cache`, and explicit `COPILOT_HOME=$HOME/.copilot`;
`OPENCODE_PASSWORD=trial-pw` + Basic auth `opencode:trial-pw` is used only for
the local trial server. After recording evidence, remove the entire `$TRIAL`,
tools, probe/scratch temp roots and the empty `/tmp/cc-socks` directory created
by the Claude probe. Rollback of a case is manual removal of arm-created project
entries and comparison to the recorded pre-activation tree digest (`git status`
clean); no change is made outside the isolated temp roots.
