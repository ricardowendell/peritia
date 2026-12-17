# Activation trial evidence (SPEC-0162)

Executed 2026-12-17 against the frozen protocol in
[`../analysis/activation/trial-protocol.md`](../analysis/activation/trial-protocol.md).
All fixtures, tool extractions, npm cache, host caches and isolated `HOME`/XDG
roots lived under a temporary directory outside the repository and were removed
after recording this evidence. No paid model or behavioural eval draw was run.
No operator global skill or config root was modified.

## Environment, pins and commands

| Item | Observed / pinned |
| --- | --- |
| Host OS / Node | macOS arm64; Node `v24.22.3`, `npx` `11.19.1` |
| OpenCode | `/Users/wendell/.opencode/bin/opencode --version` → `opencode v2.6.1` |
| GitHub Copilot CLI | `copilot --version` → `GitHub Copilot CLI 1.0.114` |
| Claude Code | `claude --version` → `2.1.339 (Claude Code)` |
| Pi | `/opt/homebrew/bin/pi --version` → `1.7.0` |
| Codex | `command -v codex` → absent; no install attempted |
| Skillshare | `v0.38.6` from `https://github.com/runkids/skillshare/releases/download/v0.38.6/skillshare_0.38.6_darwin_arm64.tar.gz`; tarball SHA-256 `5ae537c1429e0d43b898ac4507bda8a3b87c1bc5f299c0ea4f1225e3b91b3cf8`; `checksums.txt` SHA-256 `8644026dc7f7bc3e3f84e302cf56ccb8cf4c07a4f43047f857e53fb381b273d9`; `shasum -a 256 -c` → `OK`; extracted to temp `bin/`, never installed globally |
| Vercel Skills | npm `skills@1.11.0` via `npx --yes skills@1.11.0` with isolated `npm_config_cache`; registry `dist.integrity` `sha512-vR7f/MGsM35UERuDF+puDh/7I4YtJEouYMnw1VplAeyvPLu9+sec4Cph6xsZbP0kUpQUEzczb1J5k1SUMFrfrw==`, `dist.shasum` `e554d6baaf0c3efc81acfe7d2c132a7300ce5add`; never installed globally |

Representative tool setup commands:

```sh
curl -fsSL -o checksums.txt https://github.com/runkids/skillshare/releases/download/v0.38.6/checksums.txt
curl -fsSL -o skillshare_0.38.6_darwin_arm64.tar.gz \
  https://github.com/runkids/skillshare/releases/download/v0.38.6/skillshare_0.38.6_darwin_arm64.tar.gz
shasum -a 256 -c <(grep 'skillshare_0.38.6_darwin_arm64.tar.gz' checksums.txt)
tar -xzf skillshare_0.38.6_darwin_arm64.tar.gz -C "$TOOLS/bin"
npm view skills@1.11.0 dist.integrity dist.shasum dist.tarball
```

Every command ran with `env -i` and an isolated case root:
`HOME=$c/home`, `XDG_CONFIG_HOME=$c/xdg/config`, `XDG_DATA_HOME=$c/xdg/data`,
`XDG_CACHE_HOME=$c/xdg/cache`, `XDG_STATE_HOME=$c/xdg/state`, `TMPDIR=$c/tmp`,
`npm_config_cache=$c/npmcache`, `DISABLE_TELEMETRY=1`, `DO_NOT_TRACK=1`,
`NO_COLOR=1`. Cases were `manual|skillshare|vercel` × `p1|p2|p3`.

## Fixtures executed

The fixture helper wrote `src/skills/{alpha-skill,beta-skill}` (`dupe-skill` for
P3), a Git repo per project (local `git config` + commit), and the pre-state in
the protocol:

- **P1** clean repo (`README.md`, `src/app.txt`), no skill roots anywhere.
- **P2** project skills `.opencode/skills/project-existing-opencode`,
  `.github/skills/project-existing-copilot`,
  `.claude/skills/project-existing-claude`, user file
  `.claude/skills/user-notes.txt`, and isolated user skills `user-opencode`,
  `user-claude`, `user-agents`, `user-copilot` in their four host roots.
- **P3** project same-name `dupe-skill` in `.opencode/skills`, `.github/skills`
  and `.claude/skills` (`project-opencode dupe`, `project-copilot dupe`,
  `project-claude dupe`); isolated global `dupe-skill` in
  `~/.config/opencode/skills`, `~/.claude/skills`, `~/.agents/skills` and
  `~/.copilot/skills`.

## Protected-root proof (before/after identical)

Hashes are SHA-256 of sorted tree entries + symlink targets + file contents
(`MISSING` stayed missing). The complete 18-path before/after manifest differed
only in its timestamp line (`diff -u` → no other lines).

| Real protected path | Before | After |
| --- | --- | --- |
| `~/.config/opencode/skills` | `375aceb59d7f41e5ee0a4d72442f53783d958f7b1b17ba593a049c0a7dfe4676` | same |
| `~/.agents/skills` | `ca09c9b8b9d53e4eacd802906b1a0ac31a534aa0604f85a3ecaeb4fdb455dd1a` | same |
| `~/.claude/skills` | `375aceb59d7f41e5ee0a4d72442f53783d958f7b1b17ba593a049c0a7dfe4676` | same |
| `~/.copilot/skills` | `375aceb59d7f41e5ee0a4d72442f53783d958f7b1b17ba593a049c0a7dfe4676` | same |
| `~/.config/opencode/opencode.json` | `1999fdad87b0f8c1e796711ee645d6d790a3633b4faa6161b15ecbefc3bc0216` | same |
| `~/.config/opencode/AGENTS.md` | `6b8647de3a1d4a2ef0916a9fe95a34708598627aabcef4ec4249db1c0bb0bd2a` | same |
| `~/.config/opencode/commands` | `193f68a82174751039d17da3d23d12aeab8eea7bb45b462d2808a0d39e6d494f` | same |
| `~/.config/opencode/agents` | `c4a7db0a945e86e38f2833c108fa372303181cd70ac90ed87af6bcaf03e5f4f6` | same |
| `~/.config/opencode/plugins` | `a85a67e2c373559dc800263c7de15553d3bf3053c55588b3877dd9e006eb33dd` | same |
| `~/.config/opencode/{cli.json,opencode-mem.jsonc,tui.json,service.json}` | `943fa98d…`, `8808b90d…`, `34232e5e…`, `400db3d1…` | same |
| `~/.claude/settings.json` | `65c6c259f4ae9d3e2661833426897998755cc59091f6d87e6ed8934a2c80dd5d` | same |
| `~/.claude.json` | `35cb94ce7253fa93943f9e93160385480e3d102bf790618f51b15287412e6e00` | same |
| `~/.copilot/settings.json`, `~/.config/skillshare`, `~/.config/skills` | `MISSING` | `MISSING` |

Per-case isolated global roots (`.config/opencode/skills`, `.claude/skills`,
`.agents/skills`, `.copilot/skills`, `.config/skillshare`, `.config/skills`)
were also hashed immediately before/after activation: all diffs were empty for
all nine arms. The only tool cache write observed was
`xdg/cache/skillshare/version-check.json` in Skillshare cases; Vercel Skills
wrote no `home`/`xdg` files during project activation. Claude probes later
created isolated `$HOME/.claude.json` (not a skill root); host caches stayed in
the isolated case roots.

## Arm activation results

| Case | Commands (all from project root) | Observed result |
| --- | --- | --- |
| Manual P1/P2/P3 | preflight plan (`WOULD LINK`/`CONFLICT preserve`), then `ln -sfn ../../../src/skills/<name> .{opencode,github,claude}/skills/<name>` where target absent/link | P1: 6 links. P2: 6 links + pre-existing skills/`user-notes.txt` kept (`git status` only untracked links). P3: alpha/beta linked in all 3 roots; existing `dupe-skill` in all 3 roots reported `CONFLICT preserve` and not overwritten. |
| Skillshare P1 | `skillshare init -p --targets claude,copilot,opencode`; `skillshare install <case>/src/skills/<name> -p --yes --skip-audit` for alpha/beta; `skillshare sync -p --dry-run`; `skillshare sync -p` | All commands exit 0. `.skillshare/config.yaml`, `.skillshare/skills/{alpha,beta}`, symlinks in `.opencode/.github/.claude/skills`; dry-run listed 6 would-create links and wrote nothing. `sync` warns `2 targets share skill folders — see skillshare doctor`. |
| Skillshare P2 | same sequence with two source skills | `2 linked · 1 local` on each target; pre-existing three project skills and `.claude/skills/user-notes.txt` preserved; `doctor -p` warns `copilot will see content from: claude` and `opencode loads 1 skill missing from its own folder, from: claude: project-existing-claude`. |
| Skillshare P3 | same sequence with alpha/beta/dupe source | `install` succeeds for all 3; `sync` outputs `2 linked · 1 local` per target and `! claude/copilot/opencode: kept local: dupe-skill (sync --force replaces them)`; existing project `dupe-skill` dirs preserved (`git diff` empty). |
| Vercel P1/P2/P3 | `npx --yes skills@1.11.0 add <case>/src/skills --skill <names> -a claude-code -a opencode -a github-copilot -y`; `add ... --dry-run` probe; `skills list --json` | `add` exit 0, writes `.agents/skills/<name>`, symlinks `.claude/skills/<name> → ../../.agents/skills/<name>`, `skills-lock.json` (v2 local source). P2 preserves existing project skills/`user-notes.txt` and shows `project-existing-claude` as `untracked` in `list`. P3 summary reports `dupe-skill ... overwrites: Claude Code`; it replaces tracked `.claude/skills/dupe-skill/SKILL.md` with the symlink (`git diff --stat` → `1 file changed, 8 deletions(-)`). `add --dry-run` → `[SKILLS_UNKNOWN_OPTION] Unknown option: --dry-run`, exit 1. |

## Host discovery per project / arm

Built-in skills are filtered from the tables: OpenCode reported 3 built-ins
(`opencode`, `report`, `browser`), Copilot 3 built-ins
(`customize-cloud-agent`, `github-pr-media`, `pr-stack`), Claude 33 bundled + 1
builtin plugin skill. OpenCode was read with
`GET /api/skill` (warm-up call + 2 s + second call, Basic auth
`opencode:trial-pw`, local `opencode serve`); Copilot with
`copilot skill list --json` (`COPILOT_OFFLINE=true COPILOT_AUTO_UPDATE=false
COPILOT_HOME=$HOME/.copilot`); Claude with `--debug --debug-file` and a blocked
API (`ANTHROPIC_BASE_URL=http://127.0.0.1:9`, `ANTHROPIC_API_KEY=dummy`,
`CLAUDE_CODE_MAX_RETRIES=0`, `API_TIMEOUT_MS=1000`; exit 1 connection error, no
model call); Pi with `pi --mode rpc --no-session --offline --approve` and stdin
`{"id":"1","type":"get_commands"}`.

### P1 — clean repo

| Arm | OpenCode non-builtin | Copilot CLI (non-builtin) | Claude debug | Pi optional |
| --- | --- | --- | --- | --- |
| Manual | `alpha-skill`, `beta-skill` from `.opencode/skills` | `project`: `alpha-skill`, `beta-skill` from `.github/skills` | `Loaded 2 unique skills (user: 0, project: 2)` | none |
| Skillshare | `alpha-skill`, `beta-skill` from `.opencode/skills` | `project`: `alpha-skill`, `beta-skill` from `.github/skills` | `Loaded 2 unique skills (user: 0, project: 2)` | none |
| Vercel | `alpha-skill`, `beta-skill` from `.agents/skills` | `project`: `alpha-skill`, `beta-skill` from `.agents/skills` | `Loaded 2 unique skills (user: 0, project: 2)` | `skill:alpha-skill`, `skill:beta-skill` from `.agents/skills` |

### P2 — existing project skills + pre-existing user file

| Arm | OpenCode non-builtin (7) | Copilot CLI non-builtin (6) | Claude debug | Pi optional |
| --- | --- | --- | --- | --- |
| Manual | `user-claude`, `user-agents`, `user-opencode`, `project-existing-claude`, `project-existing-opencode`, `alpha-skill`, `beta-skill` | `project`: `alpha-skill`, `beta-skill`, `project-existing-copilot`, `project-existing-claude`; `personal-copilot`: `user-copilot`; `personal-agents`: `user-agents` | `Loaded 4 unique skills (user: 1, project: 3)` | `user-agents` (user) |
| Skillshare | same 7 names as manual (alpha/beta from `.opencode`) | same 6 names as manual | `Loaded 4 unique skills (user: 1, project: 3)` | `user-agents` (user) |
| Vercel | same 7 names (alpha/beta from `.agents/skills`) | same 6 names (alpha/beta from `.agents/skills`) | `Loaded 4 unique skills (user: 1, project: 3)` | `alpha-skill`, `beta-skill` (project), `user-agents` (user) |

Preservation check after activation: `git status --short` in P2 showed only new
activation entries (no tracked deletion/modification); `.claude/skills/user-notes.txt`
still reads `pre-existing user file; do not delete`; all three existing project
skills remained directories. All four isolated user skills remained present and
unchanged.

### P3 — duplicate / precedence

| Arm | OpenCode | Copilot CLI | Claude debug | Pi optional |
| --- | --- | --- | --- | --- |
| Manual | `dupe-skill` = `project-opencode dupe` at `.opencode/skills/dupe-skill`; `alpha-skill`, `beta-skill` | `project dupe-skill` = `project-copilot dupe` at `.github/skills/dupe-skill`; `alpha-skill`, `beta-skill` | `Loaded 4 unique skills (user: 1, project: 3)` — counts both user `dupe-skill` and project `dupe-skill` plus alpha/beta; names not enumerated by CLI | `dupe-skill` (user `.agents/skills`) |
| Skillshare | same as manual (dupe from project `.opencode`) | same as manual (dupe from project `.github`) | `Loaded 4 unique skills (user: 1, project: 3)` | `dupe-skill` (user `.agents`) |
| Vercel | `dupe-skill` = `project-opencode dupe` at `.opencode/skills`; `alpha-skill`, `beta-skill` from `.agents` | `project dupe-skill` = `project-copilot dupe` at `.github/skills`; `alpha-skill`, `beta-skill` from `.agents` | `Loaded 4 unique skills (user: 1, project: 3)` (project `.claude/skills/dupe-skill` was overwritten to symlink source `.agents` dupe) | `alpha-skill`, `beta-skill`, `dupe-skill` from project `.agents/skills` |

Precedence observed: OpenCode selected the project `.opencode/skills` dupe over
compat/global copies; Copilot selected project `.github/skills` dupe over
`.claude`/project compat and personal copies; global personal duplicate entries
were shadowed rather than listed twice. Pi listed only the `.agents/skills`
copy (Pi does not read `.claude`/`.github`/`.opencode` project roots in this
test). Claude startup debug counts do **not** deduplicate by name (4 entries for
two `dupe-skill` folders + alpha/beta); its model-free log does not name the
chosen copy, so Claude precedence is unverified beyond load count/roots.

## Opt-out, disable and non-leak results

### Host-native opt-out

- **Copilot CLI (P3):** `copilot skill disable beta-skill` → `skill list --json`
  shows `beta-skill enabled: false`; `enable beta-skill` → `true`. Disabling
  `dupe-skill` while global copies existed wrote `{"disabledSkills":["dupe-skill"]}`
  in isolated `$HOME/.copilot/settings.json` and showed the project `dupe-skill`
  `enabled: false`; re-enabled afterwards. Skill remains discovered but is
  disabled, not removed.
- **OpenCode (P3):** wrote project `opencode.json` with
  `permissions: [{action:"skill",resource:"beta-skill",effect:"deny"},{...dupe-skill...}]`
  and queried `GET /api/skill`: the registered list still returned both
  `beta-skill` and `dupe-skill` (and alpha). `/api/skill` exposes the registry,
  not model-step permission/autoinvoke filtering; that filtering was not
  observable without a model and is a limitation, not a pass.
- **Claude Code (P3):** `--disable-slash-commands` startup debug still reported
  `Loaded 4 unique skills (... user: 1, project: 3)`; no model-free per-skill
  opt-out listing or effect is exposed; claim limited to load counts.
- **Pi:** no opt-out command tested; optional discovery only.

### Arm disable/opt-out and global/parent leakage

| Arm | Disable action executed | Result after | Leakage finding |
| --- | --- | --- | --- |
| Manual P3 | removed project `beta-skill` symlinks from `.opencode/.github/.claude/skills` (`rm`) | OpenCode: `dupe-skill`, `alpha-skill`; Copilot: project `dupe-skill`, `alpha-skill`; Claude `Loaded 3 unique skills (user: 1, project: 2)`; Pi user `dupe-skill` | Project beta removed, but pre-existing project/global `dupe-skill` remains discovered in every host → manual baseline cannot suppress parent/global copies. |
| Skillshare P3 | `skillshare disable beta-skill -p` + `sync -p`; then `skillshare disable dupe-skill -p` + `sync -p` | beta pruned from all 3 target roots and absent from all hosts; dupe source ignored by `.skillignore`, but existing target dirs `.claude/.github/.opencode/skills/dupe-skill` stayed (`kept local`) and all hosts still discovered dupe | Source disable works for the skill it owns (beta), but disabling `dupe-skill` does not suppress pre-existing/global/parent copies; host discovery still shows `dupe-skill` (OpenCode project `.opencode`; Copilot project `.github`; Claude `Loaded 3 unique skills (user: 1, project: 2)`; Pi user `.agents`) → non-leak must-have not met. |
| Vercel P3 | `npx skills@1.11.0 disable beta-skill` → `[SKILLS_UNKNOWN_COMMAND] Unknown command: disable`, exit 1; `remove beta-skill -y` uninstalled beta and updated lock; `remove dupe-skill -y` uninstalled its `.agents` copy and `.claude` symlink | beta absent after remove; dupe still discovered from pre-existing `.opencode`/`.github` and global user `.claude`/`.agents` (OpenCode/Copilot project dupe; Claude `Loaded 2 unique skills (user: 1, project: 1)`; Pi user dupe) | No disable/opt-out feature; uninstall also deletes lock entry; pre-existing project/global duplicates remain discovered; earlier overwrite left tracked deletion (` D .claude/skills/dupe-skill/SKILL.md`). |

## Dry-run, backup and rollback evidence

| Arm | Dry-run | Backup / restore / rollback |
| --- | --- | --- |
| Manual | preflight plan printed `WOULD LINK` / `CONFLICT preserve` entries before `ln`; no write during dry-run | no built-in backup; removing only created symlinks restored clean `git status` for P1 (removed created roots), P2 and P3; `git diff --stat` empty after rollback |
| Skillshare | `sync -p --dry-run` printed exact would-create and would-prune links without writing | `backup -p --dry-run`, `backup claude -p`, `restore claude -p --dry-run --no-tui` all exit 1: `backup/restore is not supported in project mode (except for agents)`; `backup --list -p` → `No backups found`; `doctor -p` → `Backups not used in project mode`; no project-skill backup/rollback path |
| Vercel Skills | `add --dry-run` → `[SKILLS_UNKNOWN_OPTION] Unknown option: --dry-run` (exit 1); `install --dry-run` reports `2 skills already installed (use --force to reinstall)` / `Would link to Claude Code`, not a change preview | no backup command; `remove alpha-skill -y` removed alpha and its `skills-lock.json` entry; `skills install` then reported `1 skill already installed` and did not restore alpha; P3 rollback attempt could not restore overwritten `.claude/skills/dupe-skill/SKILL.md` (`git status` still `D`); no project-skill backup/rollback path |

## Errors, tool quirks and limitations

- **Codex:** absent; not installed, not claimed. **Pi:** optional discovery only
  (RPC `get_commands` worked; Pi wrote its temp agent files under isolated
  `$HOME/.pi/agent`/given agent dir).
- **Skillshare v0.38.6 help vs parser:** `init --help` lists `--no-copy`,
  `--no-skill` and `--no-tui`, but the binary rejects them as unknown options;
  non-interactive project init worked with `init -p --targets claude,copilot,opencode`.
  `sync`/`doctor` warn that Copilot reads `.claude/skills` written for Claude
  (shared-folder overlap) and that OpenCode loads project skills from Claude's
  folder; recorded as integration inputs, not failures.
- **Vercel Skills v1.11.0:** no `disable` command, no `add --dry-run`, no
  backup; `install -y` is unknown option; project install reports universal
  OpenCode/GitHub Copilot plus Claude symlink, and `list` labels only some
  detected agents (`Claude Code`, later `GitHub Copilot`/`Pi` in P2/P3) while
  host probes confirmed all priority hosts discovered the project skills.
  P3 overwrite warning (`overwrites: Claude Code`) is a reported destructive
  overwrite, not a safe fallback, and left no backup.
- **Claude Code 2.1.339:** no model-free skill-list subcommand; startup debug
  reports counts/roots only (not names/winner). Probe intentionally pointed
  `ANTHROPIC_BASE_URL` at `127.0.0.1:9` with dummy key and zero retries; exit 1
  is the expected connection error and no model call occurred.
- **OpenCode v2.6.1:** `/api/skill` requires server warm-up (first call may be
  empty; second call after ~2 s returned the registry). It lists registered
  skills, not the model-step `skill` permission/`opencode/autoinvoke` filter;
  `opencode.json` deny rules and frontmatter opt-out could not be proven through
  this model-free endpoint.
- **No paid/behavioural eval draws**; this evidence does not claim model
  behavior, universal host parity or a universal token/context score.

## Cleanup

The temporary trial root (`$TRIAL`), tool extraction (`$TOOLS`), probe/scratch
roots (`spec0162-*` under the approved temp directory) and the empty
`/tmp/cc-socks` directory created by the Claude probe were removed after
recording this page.

Cleanup verification:

```text
PROTECTED_FINAL_MATCH          # 18-path protected manifest matched the before/after proof
removed empty /tmp/cc-socks
ls -d .../T/opencode/spec0162-* → none
ls -ld /tmp/cc-socks → absent
```
