# CLI contract inventory — frozen `bin/peritia.mjs` baseline (SPEC-0194)

Status: **frozen baseline inventory** for
[`SPEC-0194`](../../specs/active/SPEC-0194-cli-contract-inventory-and-commander-runtime-dependency-decision.md)
(`V2.28.0`, TASK-220, #122 slice 1). This document inventories the observable
contract of `bin/peritia.mjs` exactly as it exists at base
`f7dd35b4960653c5e352d92016c1216027be2067`. It changes no CLI code, dependency,
package/lockfile, archive allowlist, policy, schema or existing test.

Machine-readable golden oracle:
[`scripts/lib/fixtures/cli-contract-v1.json`](../../../scripts/lib/fixtures/cli-contract-v1.json)
(sha256 `1d48e35c5c4d68b20e491da9b06853166d89a56426b9a47eb9ab8be300b8f955`);
model-free tests:
[`scripts/lib/cli-contract.test.mjs`](../../../scripts/lib/cli-contract.test.mjs).
Evidence commands/results/limits:
[`docs/evals/cli-contract-inventory.md`](../../evals/cli-contract-inventory.md).
Related normative CLI documentation: [`docs/cli.md`](../../cli.md).

## Baseline and reproduction

| Field | Observed value |
| --- | --- |
| Base commit | `f7dd35b4960653c5e352d92016c1216027be2067` |
| Entry point | `bin/peritia.mjs` |
| Source length | 1,126 lines (`wc -l < bin/peritia.mjs`) |
| Help template constants | 43 (`^const [A-Z0-9_]+_HELP = \``) |
| Resolved script path constants | 22 (`^const [A-Z0-9_]+_SCRIPT `) plus `PACKAGE_FILE` |
| Wrapper option sets | 8 (`*_VALUE_OPTIONS` / `*_SWITCH_OPTIONS`, 27 option entries total) |
| `forward()` call sites | 14 (`await forward(`) |
| Own-property verb lookups | 6 call sites + 1 helper definition (7 `hasOwn(` occurrences) |
| Imports | `node:child_process`, `node:fs`, `node:path`, `node:url` |
| Package engine | `node >=24`; observed Node `v24.22.3`, npm `11.19.1` |
| Platform observed | Darwin arm64, macOS 27.2.1 |
| Runtime dependencies | 0 (unchanged; no dependency/package-lock change in this slice) |

Reproduce the counts and contract checks:

```sh
wc -l < bin/peritia.mjs                                                     # 1126
rg -c '^const [A-Z0-9_]+_HELP = `' bin/peritia.mjs                          # 43
rg -c '^const [A-Z0-9_]+_SCRIPT ' bin/peritia.mjs                           # 22
rg -c 'await forward\(' bin/peritia.mjs                                     # 14
rg -c 'hasOwn\(' bin/peritia.mjs                                            # 7 (6 call sites + helper definition)
sha256sum scripts/lib/fixtures/cli-contract-v1.json
node --test scripts/lib/cli-contract.test.mjs
```

The fixture and tests derive behavior by executing the real CLI and legacy
entry points in isolated temp project/HOME fixtures; no behavior below is
guessed from names or documentation.

## Command surface and counts

- **Top-level commands:** 2 (`init`, `doctor`).
- **Noun families:** 9 (`eval`, `skill`, `review`, `evidence`, `spec`,
  `implementation`, `bootstrap`, `capability`, `activation`).
- **Verbs:** 31 (`eval` 6, `skill` 1, `review` 2, `evidence` 8, `spec` 4,
  `implementation` 2, `bootstrap` 2, `capability` 3, `activation` 3).
- **Command invocation forms:** 33 (2 top-level + 31 noun+verb).
- **Help texts:** 43 = 1 root + 2 top-level + 9 noun + 31 verb.
- **Aliases/flags:** `--help`/`-h` for every help context; root `help` word;
  `--version`/`-v`; no noun/verb short aliases or renamed verbs.
- **Legacy targets:** 22 unique scripts (20 under `scripts/` plus
  `skills/bootstrap-project-harness/scripts/harness-state.mjs` and
  `bootstrap-rust.mjs`).

### Top-level and root

| Form | Help key | Wrapper behavior | Category |
| --- | --- | --- | --- |
| root `--help`, `-h`, `help` | `root` | stdout root help, exit 0, no child; trailing tokens ignored (`--help extra`, `help extra`) | model-free |
| `--version`, `-v` | none | reads local `package.json` version and prints `peritia <version>\n` (base `peritia 1.0.0\n`), exit 0, no child; trailing tokens ignored | model-free |
| `init [options]` | `init` | syntax-validates wrapper option set, then forwards rest argv to `scripts/profile-init.mjs`; writes only explicit `<project>/.peritia/profile.json` | explicit project write |
| `doctor [options]` | `doctor` | syntax-validates wrapper option set, then forwards rest argv to `scripts/project-doctor.mjs`; read-only | read-only |

### Noun/verb dispatch table

Wrapper rules common to all rows: argument arrays are forwarded without a
shell; `--help`/`-h` for a known verb prints the wrapper help text, exit 0 on
stdout with empty stderr and no child; unknown verb names fail exit 2 on stderr
without a child. `argv transformation` lists only the wrapper's additional
arguments.

| Command | Help key | Forward target and argv transformation | Wrapper-owned validation / notes | Category |
| --- | --- | --- | --- | --- |
| `eval list` | `eval list` | `scripts/eval.mjs` `["list", ...args]` | none; unknown verb check before help; help anywhere in verb args | read-only, no model |
| `eval check` | `eval check` | `scripts/eval.mjs` `["check", ...args]` | none | read-only, no model |
| `eval run` | `eval run` | `scripts/eval.mjs` `["run", ...args]` | none; explicit paid/model when actually executed; `--level smoke` is legacy staging only | explicit paid/model |
| `eval compare` | `eval compare` | `scripts/eval.mjs` `["compare", ...args]` | none; `<skill> <n>` is paid/model, two run dirs is model-free diff | mixed by form |
| `eval inspect` | `eval inspect` | `scripts/eval.mjs` `["inspect", ...args]` | none; stored status/`--replay`/`--leaks` model-free, `--judge` explicit model | mixed by flag |
| `eval economics` | `eval economics` | `scripts/audit-eval-economics.mjs` `args` | none | read-only, no model |
| `skill lint` | `skill lint` | `scripts/validate-skills.mjs` `["--root", <path>]` | requires exactly one `--root <path>`; rejects missing root/value, value starting with `--`, unknown option, extra args, duplicate `--root` | read-only, no model |
| `review packet` | `review packet` | `scripts/review-packet.mjs` `args` | none; evidence collection only, legacy collector runs caller-supplied check descriptors | evidence collection (not gate) |
| `review gate` | `review gate` | `scripts/check-review-gate.mjs` `args` | none; default assessment; `--enforce` freshly observes local facts; `--stored-packet` opt-in store read | read-only assessment/gate |
| `evidence run` | `evidence run` | `scripts/check-eval-run.mjs` `args` | none | read-only assessment |
| `evidence audit` | `evidence audit` | `scripts/check-evidence.mjs` `args` | none | read-only assessment |
| `evidence status` | `evidence status` | `scripts/evidence-context.mjs` `["status", ...args]` | none | read-only query |
| `evidence list` | `evidence list` | `scripts/evidence-context.mjs` `["list", ...args]` | none | read-only query |
| `evidence show` | `evidence show` | `scripts/evidence-context.mjs` `["show", ...args]` | none | read-only query |
| `evidence explain` | `evidence explain` | `scripts/evidence-context.mjs` `["explain", ...args]` | none | read-only query |
| `evidence pending` | `evidence pending` | `scripts/evidence-context.mjs` `["pending", ...args]` | none | read-only query |
| `evidence context` | `evidence context` | `scripts/evidence-context.mjs` `["context", ...args]` | none | read-only query |
| `spec check` | `spec check` | `scripts/spec-check.mjs` `args` | none; git root from caller cwd | read-only assessment |
| `spec contract` | `spec contract` | `scripts/spec-contract.mjs` `args` | none | read-only projection |
| `spec frontier` | `spec frontier` | `scripts/decision-frontier.mjs` `args` | none | read-only validation |
| `spec project` | `spec project` | `scripts/domain-projection.mjs` `args` | none | read-only projection |
| `implementation contract` | `implementation contract` | `scripts/implementation-contract.mjs` `args` | none | read-only validator |
| `implementation receipt` | `implementation receipt` | `scripts/implementation-receipt.mjs` `args` | none | read-only validator |
| `bootstrap state` | `bootstrap state` | `skills/bootstrap-project-harness/scripts/harness-state.mjs` `args` | requires `--json` anywhere in args; missing exits 2 without a child; help is checked before `--json` | read-only observation |
| `bootstrap rust` | `bootstrap rust` | `skills/bootstrap-project-harness/scripts/bootstrap-rust.mjs` `args` | none; `--plan` remains plan-only | read-only/plan-only |
| `capability list` | `capability list` | `scripts/capability-discovery.mjs` `["list", ...args]` | none | read-only discovery |
| `capability show` | `capability show` | `scripts/capability-discovery.mjs` `["show", ...args]` | requires positional skill id or `--skill <id>`; validates missing values for `--skill`/`--project`/`--host`/`--skills`/`--skills-index`; help checked before skill validation | read-only discovery |
| `capability doctor` | `capability doctor` | `scripts/capability-discovery.mjs` `["doctor", ...args]` | none | read-only discovery |
| `activation plan` | `activation plan` | `scripts/capability-profile.mjs` `args` | none; read-only, no lock | read-only plan |
| `activation apply` | `activation apply` | `scripts/activation-apply.mjs` `args` | wrapper syntax validator (`valueOptions`, `switchOptions`); no mutation before exact plan digest + `--yes` | explicit project-local activation write |
| `activation rollback` | `activation rollback` | `scripts/activation-rollback.mjs` `args` | wrapper syntax validator (`valueOptions`, `switchOptions`) | explicit project-local activation write |

Unknown nouns/verbs exit 2 without a child with the exact messages frozen in
the fixture (e.g. `peritia: unknown eval verb 'wat' (CLI2 supports list, check,
run, compare, inspect and economics only)`). Prototype keys (`constructor`,
`toString`, `__proto__`, `hasOwnProperty`, `valueOf`, `prototype`) are rejected
as unknown verbs across every dispatch table: `eval`/`evidence`/`spec`/
`implementation`/`capability` use own-property checks (`hasOwn`); `skill`/
`review`/`bootstrap`/`activation` use strict string equality. None starts a
child.

## Options, defaults and repeatability

### Wrapper-owned option validators

`validateTopLevelArgs(command, args, valueOptions, switchOptions)` is used for
`init`, `doctor`, `activation apply` and `activation rollback`. It is
syntax-only:

| Context | Value options | Switch options |
| --- | --- | --- |
| `init` | `--project`, `--host`, `--profile`, `--skill`, `--skills`, `--skills-index` | `--json`, `--force` |
| `doctor` | `--project`, `--profile`, `--skills`, `--skills-index` | `--json` |
| `activation apply` | `--project`, `--plan-digest`, `--profile`, `--skills`, `--skills-index`, `--created-at` | `--yes`, `--json` |
| `activation rollback` | `--project`, `--profile`, `--skills`, `--skills-index`, `--created-at` | `--json` |

Validator rules, in order: `--help`/`-h` sets a help flag and continues;
declared switches continue; declared value options consume the next argument
when it is defined and does **not** start with `--`; an empty string is
**accepted** by `validateTopLevelArgs` and forwarded to the legacy script
(observed: `init --project "" --json` from an isolated project directory exits
0, resolves the empty project string to the caller cwd and creates
`.peritia/profile.json` there; `doctor --project ""`, `activation apply
--project ""` and `activation rollback --project ""` likewise forward the
empty string and report the legacy cwd/profile/receipt result; only `skill
lint --root ""` rejects an empty value at the wrapper);
any other token starting with `-` fails `unknown option '<arg>' for <command>`;
any non-option token fails `unexpected argument '<arg>' for <command>`. Any
error fails even when `--help` was also present (`init --help --wat` exits 2;
`doctor -h --project` exits 2). Only when validation has no error does a help
flag print wrapper help and exit 0. The validators do not reject duplicate
value options or duplicate switches; duplicate single-value behavior is
therefore owned by the legacy script (observed: `init --project a --project b`
creates `b`; duplicate `--json` is accepted on a fresh project; duplicate
`--host`/`--skill` are repeatable by design).

Additional wrapper-owned checks:

- `skill lint`: exactly `["--root", <path>]`; help checked first; `--root`
  missing value or value starting with `--` -> `--root requires a path`;
  extra tokens -> `unexpected argument '<token>' for skill lint`; a leading
  token starting with `-` that is not `--root` -> `unknown option '<token>' for
  skill lint`; an empty `--root ""` also fails `--root requires a path`; a
  single-dash path value such as `-x` is accepted as the path by the wrapper
  and forwarded to the legacy script (observed in an isolated temp cwd: legacy
  stderr `fatal: cannot change to '-x': No such file or directory`, stdout
  `Scanned 0 SKILL.md across 0 roots.`, exit 0; the wrapper preserves that
  forward/exit/stream behavior).
- `bootstrap state`: requires literal `--json` anywhere in verb args after
  help handling; presence elsewhere is not validated by the wrapper.
- `capability show`: scans verb args; `--skill`, `--project`, `--host`,
  `--skills`, `--skills-index` require a value not starting with `--`; any
  non-option token (or a non-help option value) counts as a skill id; unknown
  options starting with `-` are skipped and forwarded to the legacy script for
  validation. Help is checked before this scan, so `capability show -- --help`
  prints help exit 0.

### Forwarded legacy options and defaults

The wrapper adds no defaults and rewrites no option values except the
`skill lint` `--root` reconstruction and the verb prefix shown above. Defaults
remain those documented in each wrapper help text and `docs/cli.md` (observed
from source/help and the legacy scripts' behavior; not reimplemented here):

- **Paths/roots:** relative paths resolve from the caller's cwd exactly as the
  legacy scripts do; absolute paths are recommended from outside the checkout.
  `eval` forwards `--root <path>` (omitting it preserves legacy installed-root
  discovery). `skill lint` requires `--root`. `spec check` derives the git root
  from caller cwd. `init`/`doctor` and CLI4 capability/activation default
  `--project` to caller cwd. Capability discovery/doctor and activation plan
  observe project/global host roots read-only; `activation apply`/`rollback`
  write only exact project-local native roots and `.peritia/activation/state`.
  Bootstrap script paths resolve relative to this checkout's entry point.
- **`eval list`/`check`:** `--root`, `--case <n>`, `--tag <list>`,
  `--level <smoke|behavior|full>` (list), `--json`.
- **`eval run`/`compare`/`inspect`:** legacy flags listed in their help texts
  (`--root`, `--model`, `--agent`, `--case`, `--tag`, `--level`, `--timeout`,
  `--stall-seconds`, `--judge`, `--judge-threshold`, `--json`, `--verbose`,
  `--resume`, `--repeat`, `--min-pass`, `--stop`, `--concurrency`, `--arm`,
  `--against`, `--refresh`, `--skill`, `--dir`, `--replay`, `--leaks`, `--all`,
  `--changed`, `--host-root` as applicable). `--tag` lists are comma-parsed by
  the legacy script; the wrapper does not split them.
- **`eval economics`:** `--store <dir>`, `--json`; default store
  `~/.local/share/opencode/evals/runs`; a missing store is exit-0 audit data.
- **`review packet`:** `--repo`, `--base`, `--head`, `--spec`, `--checks`,
  `--receipt`, repeated `--trusted-producer`, `--created-at`, `--id`, `--json`,
  plus opt-in `--store-publish` / `--store-run-id`. **`review gate`:**
  assessment flags (`--input` or `--packet`/`--findings`/`--verdict`,
  repeated `--trusted-producer`, repeated `--authorized-exception`, `--now`,
  `--json`, `--stored-packet`, `--store-project`) and `--enforce` flags
  (`--repo`, `--base`, `--head`, `--spec`, `--checks`, repeated
  `--required-check`, etc.). The wrapper forwards them unchanged.
- **`evidence` queries:** `--project`, `--current`, `--run`, `--spec`, `--task`,
  `--obligation`, `--predicate`, `--limit`, `--max-bytes` (help documents
  default 4096 bytes; observed missing-store status/list default limit 512),
  `--max-chars`, `--json`; results show `limit: 512` for status/list when the
  store is missing. `evidence run` accepts run-directory positionals;
  `evidence audit` accepts `--store`, `--strict`, `--json`.
- **`spec`/`implementation`:** `--spec`, `--base`, `--frontier`, `--spec-id`,
  `--glossary`, `--domain`, `--consumer`, `--confirmed-by`, `--source`,
  `--prompt`, `--root`, `--stamp`, `--receipt`, `--context`, `--json` as
  applicable to each verb; all forwarded unchanged.
- **`bootstrap`:** `state` forwards `--json`, `--scope <relative-dir>` and
  optional `dir`; `rust` forwards `--json`, `--plan`, `--activity`, optional
  `dir`.
- **`capability`:** `--project`, `--host <list>` (comma-separated list parsed
  by `capability-discovery.mjs`), `--skill <id>`, `--skills <dir>`,
  `--skills-index <path>`, `--json`; `show` accepts a positional id or
  `--skill <id>`.
- **`init`:** defaults OpenCode host and built-in `core` profile;
  `--host <list>` accepts comma-separated or repeated hosts
  (`opencode,copilot,claude`); `--skill <id>` is repeatable extras validated
  against the skills index; `--json`, `--force`, `--skills`, `--skills-index`.
- **`doctor`:** `--project`, `--profile`, `--skills`, `--skills-index`,
  `--json`; read-only.
- **`activation`:** `plan` forwards `--profile`, `--project`, `--skills`,
  `--skills-index`, `--host <list>`, `--json`; `apply` forwards
  `--project`, `--plan-digest <sha256:...>`, `--yes`, `--profile`, `--skills`,
  `--skills-index`, `--created-at <iso>`, `--json`; `rollback` forwards
  `--project`, `--profile`, `--skills`, `--skills-index`, `--created-at <iso>`,
  `--json`.

**Observed repeatability:** wrapper validators accept repeated declared
options/switches; duplicate `init --project` uses the last project; duplicate
`eval list --root` is accepted by the legacy parser; duplicate `capability show
--skill` is accepted and forwarded; duplicate `skill lint --root` is rejected at
the wrapper. Other duplicate-option combinations are left to the legacy scripts
and are not claimed here beyond these observed cases.

## Help, usage and version behavior

- Root help is the exact `ROOT_HELP` text on stdout, exit 0;
  `--help`, `-h` and `help` are equivalent; trailing arguments are ignored.
- Version reads `package.json` at the repository root resolved from the entry
  point; base output is `peritia 1.0.0\n`; missing/invalid version exits 2
  `peritia: cannot read local package version` (source-inspected, not
  exercised because tests must not mutate `package.json`).
- Noun help is recognized only when the first token after the noun is
  `--help`/`-h`; `peritia eval wat --help` is an unknown verb (exit 2), while
  `peritia eval --help` prints noun help.
- Verb help is recognized when `--help` or `-h` appears anywhere in the
  arguments after a known verb, even alongside other flags
  (`eval list --help --wat` prints help exit 0; `bootstrap state --scope x
  --help` prints help before requiring `--json`; `capability show -- --help`
  prints help because help is checked before skill-id validation).
- Top-level `init`/`doctor` and `activation apply`/`rollback` use the syntax
  validator: a validation error wins over help in either argument order;
  otherwise help prints the command-specific help.
- No banner, ANSI, prompt or extra JSON wrapper is emitted by the wrapper.
  Help/version and wrapper errors are model-free and never spawn a child.

## Exit codes, stdout and stderr

| Situation | Exit | stdout | stderr | Child |
| --- | --- | --- | --- | --- |
| Help (`--help`, `-h`, `help`) | `0` | exact help text ending `\n` | empty | none |
| Version (`--version`, `-v`) | `0` | `peritia <package.json version>\n` | empty | none |
| Wrapper-owned missing/unknown/duplicate/missing-value/extra arg or unsupported noun/verb | `2` | empty | `peritia: <message>\nTry 'peritia --help' for usage.\n` | none |
| Wrapper-owned help override with valid syntax | `0` | exact help text | empty | none |
| Forwarded legacy invocation | child's `0`/`1`/`2`/`64`/other exit preserved | child's inherited stdout | child's inherited stderr | one target script |
| Child terminated by signal | source re-raises same signal after setting exitCode 1 (`forward()`); not deterministically exercised — see limits | inherit | inherit | one target script |
| Child spawn error | `1` | empty (unless prior) | `peritia: failed to start <script>: <message>\n` | failed spawn |
| Uncaught wrapper error | `1` | empty | `peritia: <message>\n` | depends |
| Version read failure | `2` | empty | `peritia: cannot read local package version\nTry 'peritia --help' for usage.\n` | none |

Wrapper-owned failures never write stdout and never start a child. Legacy exit
semantics remain authoritative for delegated commands: observed in tests are
`eval` 0/2, `skill lint` 0/1, `review gate` 0/2, `evidence` queries 0/1/2,
`bootstrap state`/`rust` 0/64, `activation rollback` 1, `init` 1 refusals,
`doctor` 2 missing profile, etc. See `docs/cli.md` for per-command legacy exit
tables (not changed by this inventory).

## Direct-script parity and forwarding mechanics

`forward(script, args)` spawns `process.execPath` with `[script, ...args]`,
`stdio: "inherit"`, `shell: false`, inheriting the caller's cwd/environment;
it preserves child exit codes and re-raises a child signal on the wrapper.
The wrapper never interpolates a shell string, never rewrites forwarded flags
(except `skill lint`'s exact `--root <path>` reconstruction and verb prefixes),
and adds no model/network/write behavior. `bin/peritia.mjs` itself imports only
`node:child_process`, `node:fs`, `node:path` and `node:url`; it never writes
files, opens sockets, fetches URLs, or executes shell commands.

Direct-script parity in the golden suite compares wrapper and legacy script
status/stdout/stderr using isolated temp fixtures. Of the 12 golden cases, 9 carry
direct-script parity covering 6 distinct scripts; the 37 parity cases cover 19
distinct target scripts; together the two sets cover all 22 target scripts
(three scripts overlap: `scripts/eval.mjs`, `scripts/check-review-gate.mjs`,
`skills/bootstrap-project-harness/scripts/bootstrap-rust.mjs`; parity cases
alone omit `scripts/check-evidence.mjs`, `scripts/activation-rollback.mjs` and
`skills/bootstrap-project-harness/scripts/harness-state.mjs`, which appear in
golden cases). Cases include top-level `init` on equivalent temp projects,
top-level `init --project ""` using cwd, missing/extra arguments, paths with
spaces, duplicate options, JSON outputs, comma lists and `--` cases. Legacy
scripts remain authoritative; the wrapper is a dispatcher.

## Argument, path, comma-list, JSON and `--` handling

- **No shell/argv splitting:** arguments are passed as arrays; paths with
  spaces (`skills root`, `project with spaces`, `broken root`,
  `healthy copy.json` (golden review-gate input), `init project with spaces`) stay single argv elements and are
  preserved byte-for-byte in outputs (normalized in tests only for the temp
  root).
- **Relative vs absolute:** legacy scripts resolve relative paths from caller
  cwd; `docs/cli.md` recommends absolute paths outside the repository.
  `spec check --base` requires a git cwd; the wrapper adds no path resolution
  of its own.
- **Comma lists:** `--host opencode,claude` (init/capability/activation),
  `--tag` lists (`eval`) and other list options are parsed by the legacy
  scripts; the wrapper forwards them unchanged. Fixture cases verify comma
  host lists produce two hosts in `init --json` and capability discovery JSON.
- **JSON:** `--json` is forwarded unchanged where the legacy script supports
  it; wrapper help/version never emit JSON and the wrapper adds no envelope or
  schema. Golden/parity cases assert JSON shapes and exits for init, eval list,
  review gate, bootstrap state/rust, evidence audit/queries, capability
  list/show/doctor, spec contract, activation apply/rollback and eval
  economics.
- **Missing/unknown/duplicate/value-starting-with-`--`/empty/extra args:**
  exposed as exact errors for wrapper-owned contexts; forwarded legacy errors
  are compared for exact wrapper/direct parity. A value starting with `--` is
  rejected by wrapper validators; an empty string is accepted by the top-level
  validators and forwarded (observed `init --project ""`), while `skill lint
  --root ""` rejects it; legacy option parsers handle their own forwarded
  values.
- **`--`:** forwarded verbatim for delegated verbs (`eval list --root ... --
  --json` reaches `eval.mjs` and fails with legacy `unknown flag --` exit 2);
  root `--` fails `unknown option '--'`; `init --` fails validator
  `unknown option '--' for init`; `skill lint -- skills` fails
  `unknown option '--' for skill lint`. Help is detected by literal
  `--help`/`-h` membership in verb args, so a preceding `--` does not disable
  verb help (e.g. `capability show -- --help`).
- **Help override quirks frozen as observed:** trailing tokens after root help,
  help with extra unknown flags on a known verb, help-before-`--json` for
  `bootstrap state`, and help-before-skill-id for `capability show` are all
  recorded in the fixture; they are observed behavior, not new policy.

## Authority, paid/model and read-only boundaries

| Boundary | Commands | Notes |
| --- | --- | --- |
| Explicit paid/model | `eval run <skill> [n]`, `eval compare <skill> <n>`, `eval inspect ... --judge [model]` | Legacy eval runner owns model/auth/budget/cost/isolation; wrapper adds none. Tests never execute a paid draw. `eval run --level smoke` remains legacy staging only. |
| Model-free/read-only | `eval list`, `eval check`, `eval inspect` status/`--replay`/`--leaks`, `eval compare <run-dir-a> <run-dir-b>`, `eval economics`, `skill lint`, `review packet` (evidence only; runs caller-supplied descriptors), `review gate`, `evidence run/audit/status/list/show/explain/pending/context`, all `spec`/`implementation`/`bootstrap` commands, `capability list/show/doctor`, `activation plan`, `doctor` | Never call a model/network; no writes (except legacy collector descriptor behavior allowed by caller) and never grant authority/approval/merge/policy. `bootstrap state` requires `--json`; legacy text smoke mode is not exposed. |
| Explicit project-local write | `init` (only `<project>/.peritia/profile.json`), `activation apply`/`rollback` (only approved project-local native-root links and `.peritia/activation` state with lock/journal/backup/receipt) | Require explicit arguments/permissions (`--plan-digest` + `--yes` for apply); refuse drift/invalid state fail-closed; never mutate global/personal roots or unmanaged targets. |
| Explicit opt-in store publication | `review packet --store-publish`, `review gate --stored-packet` | Read-only unless `--store-publish`; publication is deterministic/no-clobber under project-local `.peritia/evidence` and never uplifts trust (ADR-0009). |

No CLI verb, option, alias, help text, exit or output behavior is changed by
SPEC-0194; this inventory and the frozen fixture exist so SPEC-0195's Commander
pilot can prove exact preservation.

## Frozen fixture and test coverage

[`scripts/lib/fixtures/cli-contract-v1.json`](../../../scripts/lib/fixtures/cli-contract-v1.json)
(134,234 bytes, 43 help texts, 6 help overrides, 88 wrapper-owned error cases,
9 prototype-rejection nouns × 6 keys plus 4 extra variants, 12 golden command
cases, 37 wrapper/direct parity cases) is hash-pinned in the test. Golden
direct-script cases cover 6 distinct scripts and parity cases cover 19 distinct
scripts; their union covers all 22 distinct legacy script targets. Determinism rules:

- Only the exact isolated workspace path (raw and realpath) is replaced with
  `<BASE>`; the repository checkout path (raw and realpath) with `<REPO>`; and
  `<VERSION>` with the local `package.json` version for version output.
- No timestamps, hostnames, developer absolute paths or random values are
  stored; the test recursively rejects them.
- Exit codes, stream selection, whitespace, argument order and error wording
  are never normalized.
- Path-dependent digests in `spec contract`, `capability` and `activation
  apply` outputs are intentionally not frozen as literal values; tests assert
  selected non-digest JSON fields plus exact wrapper/direct parity, because
  those digests embed the absolute temp/checkout path.

Test coverage in `scripts/lib/cli-contract.test.mjs`:

1. Fixture schema/hash/completeness, all 43 help keys/references, script target
   existence, no volatile path/timestamp strings, no paid flags in cases.
2. Every help text and its aliases, help overrides and version (incl. extra
   arg) with a `NODE_OPTIONS --import` temp-file sentinel proving exactly one
   Node process (the wrapper) started and no child spawned.
3. All 88 wrapper-owned invalid invocations: exit 2, empty stdout, exact
   stderr, sentinel no-child proof, and workspace snapshot unchanged.
4. Prototype-key rejection across all 9 nouns and variants: exact exit 2
   stderr, empty stdout, sentinel no-child proof.
5. All 12 golden cases: exact normalized stdout/stderr/status, where recorded
   direct-script raw parity, JSON path checks, init created-only-profile
   assertions (including comma hosts, duplicate `--project` last-wins, absent
   project untouched, and the top-level empty `--project ""` value resolving to
   cwd), plus `healthy copy.json` in the review-gate cases.
6. All 37 parity cases: exact wrapper/direct raw parity, optional frozen
   normalized stdout/stderr, JSON path checks, all four observed exit codes
   `0/1/2/64`, and a full workspace snapshot unchanged after the read-only/
   refused run. Parity cases cover 19 distinct target scripts (combined with
   golden direct-script cases, all 22 legacy script targets are covered;
   parity alone omits `scripts/check-evidence.mjs`, `scripts/activation-rollback.mjs`
   and `skills/bootstrap-project-harness/scripts/harness-state.mjs`), paths
   with spaces (`skills root`, `broken root`, `skills dir`, `project with
   spaces`, `SPEC-0001-demo.md`), comma lists, missing/duplicate/extra args,
   JSON output, `--`, and passthrough.
7. Top-level valid `init` parity on two equivalent isolated projects (profile
   content and normalized output equal; files created only in temp).
8. Temp workspace helper stays under OS `tmpdir()` (not the repo) and cleanup
   removes it; all workspaces use `t.after` cleanup.
9. Synthetic drift sensitivity: a one-character help mutation fails the exact
   comparator and a one-byte fixture mutation changes the pinned hash.

**Reproduction with isolation:** every test workspace is created with
`mkdtempSync(join(tmpdir(), "peritia cli contract "))`; `HOME`, XDG
config/data/cache, `TMPDIR`, locale (`LC_ALL=C`, `LANG=C`, `LC_MESSAGES=C`),
`TZ=UTC`, `GIT_CONFIG_NOSYSTEM=1` and `GIT_CEILING_DIRECTORIES=<base>` are
isolated; no repo/global write, network, npx, model or paid draw is performed.
Some read-only tests copy the frozen `contracts/review/fixtures/healthy-diff.json`
into the temp workspace as input only.

## Known limits and unverified behavior

- **Signal forwarding:** `forward()` re-raises a child signal on the wrapper
  (source inspected, lines 835–864). No deterministic way exists to inject a
  signal into the fixed legacy scripts through read-only temp fixtures without
  process races; tests do not claim signal behavior. The fixture records this
  under `boundaries.unverified`.
- **Spawn error branch:** `child.on("error")` (`peritia: failed to start ...`,
  exit 1) requires a missing/unreadable repository script, which tests must not
  create; unverified at runtime.
- **Version read failure:** `peritia --version` fail path requires corrupt or
  unreadable `package.json`; unverified at runtime (source inspected).
- **Uncaught wrapper error:** top-level catch exit 1 is source-inspected only;
  no deterministic read-only trigger was found.
- **External child behavior:** legacy scripts can spawn `git`/caller-provided
  descriptors and may print host/locale/platform-dependent diagnostics (for
  example `skill lint` invokes `git`); tests use `LC_ALL=C` and only compare
  wrapper/direct parity for those diagnostics where exact text is not a wrapper
  contract. Legacy exit/output behavior beyond representative cases is owned by
  the existing `scripts/lib/cli.test.mjs` suite and `docs/cli.md`.
- **Path-dependent digests:** `spec contract`, capability discovery and
  activation apply JSON include digests computed over absolute paths; only
  non-digest fields and wrapper/direct parity are frozen, not literal digests.
- **Platforms:** verified on Darwin arm64 / Node 24.22.3 only; Linux/Windows
  behavior, real host installs, global roots, release-archive consumption and
  Commander behavior are not verified by this slice (Commander is not imported
  or added here; see ADR-0011 and SPEC-0195).
- **No security scanner claim:** this inventory and the ADR record observed
  registry/lock metadata only; no advisory scanner or clean bill of health is
  claimed.
