# Capability discovery, doctor and activation plan evidence (SPEC-0165)

Deterministic, model-free evidence for the read-only capability discovery/doctor
and plan-only activation CLI4 slice. No behavioural/paid eval draw, model call,
network call, shell execution, write/apply or global root mutation was created.
Fixtures lived under temporary directories outside the repository and were
removed after recording; snapshots compared before/after trees and left them
byte-identical.

Environment: macOS arm64, Node `v24.22.3`, TypeScript `7.0.2` (pinned dev
tooling, zero runtime dependency), package `agent-skills@1.0.0` from the
worktree. Tests were written before implementation and run red
(`ERR_MODULE_NOT_FOUND` for `src/capabilities/profiles/discovery.ts` and the
new transparency fixture failing `planned-marked-available`), then green after
implementation.

## Commands and results

| Command | Result |
| --- | --- |
| `node --test scripts/lib/capability-discovery.test.mjs` | exit 0 — `tests 11`, `pass 11`, `fail 0` |
| `node --test scripts/lib/capability-transparency.test.mjs` | exit 0 — `tests 9`, `pass 9`, `fail 0` |
| `node --test scripts/lib/cli.test.mjs` | exit 0 — `tests 20`, `pass 20`, `fail 0` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `npx tsc --noEmit` | exit 0 — `TypeScript: No errors found` |
| `npm run --silent boundaries` | exit 0 — `✔ no dependency violations found (110 modules, 327 dependencies cruised)` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 370`, `pass 370`, `fail 0` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0165-capability-discovery-cli.md` | exit 0 — `ok ... — contract holds` |

Repository policy gates after implementation (worktree):

- `lint`: `node scripts/validate-skills.mjs --root skills && npm ci --ignore-scripts --no-audit --no-fund --silent && npm run --silent boundaries` → exit 0 (`Scanned 18 SKILL.md across 1 roots. All clear.`).
- `selftest`: `node scripts/eval.mjs check --root skills && node --test scripts/lib/evals/*.test.mjs && node --test scripts/lib/*.test.mjs && node --test skills/bootstrap-project-harness/scripts/*.test.mjs && node scripts/check-sensor-parity.mjs && node scripts/check-evidence.mjs` → exit 0 (137 cases validated/staged, 575 evals tests, 370 lib tests, 90 bootstrap tests, sensor parity 2/2, evidence 0 errors/0 warnings).

After the local commit, `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0165-capability-discovery-cli.md --base HEAD~1` was run to prove the commit touches exactly the 14 declared files (recorded in the spec Results).

## Test coverage in `scripts/lib/capability-discovery.test.mjs`

11 model-free tests cover:

- host priority OpenCode -> GitHub Copilot CLI -> Claude, unsupported `codex` and
  unknown hosts reported honestly with exit-blocking diagnostics, default host
  filter;
- resolved occurrence paths/source, installed/discoverable state and
  managed/unmanaged/mixed ownership across project/global roots;
- project-over-global shadow precedence and cross-host duplicate precedence
  with shadowed occurrence/path reporting;
- dangling symlinks, files, name collisions and unindexed observed entries
  (unindexed stays info/unknown, conflicts block, recovery is explicit);
- prerequisites/missing prerequisites/readiness/recovery, source-missing
  unknown readiness, dependency-missing diagnostics;
- unknown telemetry staying `unknown`/`ready=null` (never a pass) and explicit
  unavailable hosts blocking;
- deterministic sorted result/digest and list/show/doctor view projection,
  including missing-skill findings;
- pure-module source scan (only `node:crypto` and `./model.ts`, no fs/process/
  network/timers/Date/Math.random/fetch);
- adapter determinism (byte-identical repeated JSON), text/JSON output,
  read-only before/after snapshots of project and isolated HOME trees, `--skill`
  filtering, explicit metadata fixture (`--skills`/`--skills-index`), duplicate
  and unsupported/unknown host exits, malformed index/missing project/unknown
  option/usage errors exit 2, help exit 0.

`scripts/lib/cli.test.mjs` adds CLI4 help/usage exit-2 no-child cases, wrapper
parity against `scripts/capability-discovery.mjs` and
`scripts/capability-profile.mjs`, priority host order, malformed profile exit
2 parity and read-only project/HOME snapshots. `capability-transparency.test.mjs`
keeps the planned-marked-available guard and adds positive delivered read-only
phrases plus negative fixtures (unqualified doctor/profiles/resolver, `apply`,
`installer`, `registry`, `distribution`, contextual activation, CLI4
profiles/activation).

## Model-free dogfooding (read-only)

`NODE=$(node -p 'process.execPath')`; temporary project/HOME roots removed
after recording.

1. This repository with an isolated empty HOME:
   `HOME="$tmp" "$NODE" bin/peritia.mjs capability doctor --project .` →
   exit 0. Hosts listed priority 1/2/3 (opencode, copilot, claude) all
   `status=unknown available=unknown version=unknown` because no project/global
   roots were observed; 18 indexed skills with `installed=no readiness=not-installed`;
   summary `hosts=3 unknown=3 skills=18 installed=0 discoverable=0 duplicates=0
   shadows=0 collisions=0 conflicts=0 errors=0 warnings=0 info=6`; readiness
   `status=unknown ready=unknown blocking=no`. `capability list --project . --json`
   had the same summary and a deterministic SHA-256 digest.
2. Fixture project with `.opencode/skills/review-code` (symlink to repo skill),
   `.github/skills/python-luminary` (symlink), isolated HOME
   `.claude/skills/python-luminary` (symlink), and
   `.peritia/profile.json` `{"version":1,"extends":"python","hosts":["opencode","claude"]}`:
   - `capability list --project "$proj" --json` → exit 1; hosts all
     `available`; `python-luminary` installed on `copilot`,`claude` with one
     duplicate shadow (`claude` shadowed by `.github/skills/python-luminary`,
     precedence `copilot`); `review-code` installed/ready on `opencode`.
   - `capability doctor --project "$proj" --json` → exit 1; summary
     `skills=18 installed=2 discoverable=2 duplicates=1 warnings=1 info=3`,
     readiness `blocked/ready=false/blocking=true`, diagnostic
     `warning duplicate-across-hosts python-luminary`.
   - `activation plan --project "$proj" --json` → exit 0; composed
     `core -> python -> <profile>`; hosts opencode/claude; plan summary
     `createLink=7 skip=1 conflict=0`; deterministic read-only plan (only the
     existing opencode `review-code` target is skipped; no file written).
   - `capability list --project "$proj" --host codex --json` → exit 1;
     `codex` reported `supported=false status=unsupported` with
     `host-unsupported` diagnostics and recovery, no roots/plan.
   - `activation plan --project "$proj" --profile "$proj/bad.json"` (malformed
     JSON) → exit 2 with `capability-profile: cannot parse profile ...` on
     stderr; no plan and no writes.
   - Project and HOME snapshots before/after every command were identical:
     project contained only the fixture symlinks, `.peritia/profile.json` and
     the test-created `bad.json`; HOME contained only the fixture
     `.claude/skills/python-luminary` symlink. No `.opencode`/`.github`/`.claude`
     directory was created by any command.
3. This repository with the operator's real HOME (read-only observation, no
   writes): `capability doctor --project . --json` → exit 1; hosts available
   (opencode, copilot, claude); `skills=62 installed=44 discoverable=44
   unindexed=44 duplicates=41 warnings=41 info=47`, readiness `blocked`. The
   global shared symlink copies across OpenCode and Claude are reported as
   cross-host duplicates (OpenCode precedence) and out-of-index global skills
   as unindexed info; nothing was modified.

## Priority order, unsupported and malformed behavior

- Supported priority order is fixed by the pure model: OpenCode (1,
  `.opencode/skills`) -> GitHub Copilot CLI (2, `.github/skills`) -> Claude (3,
  `.claude/skills`); project roots take precedence over global roots on the same
  host, and shadowed occurrences carry precedence/shadowedBy paths. Global roots
  observed read-only: `~/.config/opencode/skills`, `~/.agents/skills`,
  `~/.claude/skills`.
- `--host codex` / `--host pi` are known but unsupported; unknown host names are
  reported as unknown-host. Both exit 1 with diagnostics and never produce
  roots/plans.
- Missing/malformed skills index, missing project directory, unreadable root,
  unknown option and `show` without a skill id exit 2 (wrapper-owned missing
  show id/labels exit 2 without a child; direct script usage exit 2).
- Missing skill in `show` is a finding (exit 1 with `skill-not-found`).
- Host availability is inferred only from observed root presence; version is
  reported `unknown` because no process/CLI probe is performed. Unknown
  telemetry stays `unknown`/`ready=null`, never a pass; unsupported hosts are
  never planned.

## Honest limitations

- Read-only discovery/doctor/plan only: no apply/sync, backup/rollback,
  installer, registry, distribution, global mutation or host adapter (#70).
- Host availability/version is not probed by executing host CLIs; root presence
  is the only availability signal and version stays unknown. Global root
  observations depend on the caller's HOME context and are reported honestly.
- Pre-existing/parent/global same-name skills are observed only in the three
  documented global roots; other parent/global paths or host-native opt-out
  (e.g. disabledSkills) are not observed and may still be discovered by a host.
- Ownership is unmanaged for every observed entry from the read-only adapter
  (it writes nothing and has no managed marker); managed/mixed ownership is
  exercised by pure caller-supplied rules/tests.
- Skill identity/digests/versions and dependencies are not invented: indexed
  metadata comes from `skills.index.json` and existing `skills/` directories;
  existing skills declare no dependencies, so dependency/prerequisite paths are
  exercised with synthetic caller-supplied metadata.
- Plan digest includes source paths as supplied, so identical content in a
  different checkout location yields a different digest for the same plan
  semantics.
- No paid/behavioural evaluation, model behaviour claim, policy change, tag,
  runtime dependency or skill change was introduced.
