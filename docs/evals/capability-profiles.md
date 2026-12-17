# Capability profile resolver evidence (SPEC-0164)

Deterministic, model-free evidence for the Capability profile model, pure
resolver/planner and thin read-only entry point. No behavioural/paid eval draw,
model call, network call or eval run directory was created. Fixtures lived under
a temporary directory outside the repository and were removed after recording;
no real global skill/config root was read as a target or mutated.

Environment: macOS arm64, Node `v24.22.3`, TypeScript `7.0.2` (pinned dev
tooling, no runtime dependency), package `agent-skills@1.0.0` from the worktree.
The test-first step was run before implementation and failed with
`ERR_MODULE_NOT_FOUND` for `src/capabilities/profiles/model.ts`; after
implementation the same test file passed.

## Commands and results

| Command | Result |
| --- | --- |
| `node --test scripts/lib/profile-resolver.test.mjs` | exit 0 — `tests 22`, `pass 22`, `fail 0` |
| `npx tsc --noEmit` | exit 0 — `TypeScript: No errors found` |
| `npm run --silent boundaries` | exit 0 — `✔ no dependency violations found (108 modules, 319 dependencies cruised)` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 357`, `pass 357`, `fail 0` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots. All clear.` |

Repository policy gates after implementation (worktree):

- `lint`: `node scripts/validate-skills.mjs --root skills && npm ci --ignore-scripts --no-audit --no-fund --silent && npm run --silent boundaries` → exit 0.
- `selftest`: `node scripts/eval.mjs check --root skills && node --test scripts/lib/evals/*.test.mjs && node --test scripts/lib/*.test.mjs && node --test skills/bootstrap-project-harness/scripts/*.test.mjs && node scripts/check-sensor-parity.mjs && node scripts/check-evidence.mjs` → exit 0.

After the local commit, `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0164-capability-profile-resolver.md --base HEAD~1` was run to prove the commit touches exactly the 8 declared files (recorded in the spec Results).

## Test coverage in `scripts/lib/profile-resolver.test.mjs`

22 model-free tests cover:

- model constants (`PROFILE_PATH`, `PROFILE_VERSION`, supported/unsupported
  hosts, native root priority) and `parseProfile` acceptance/rejection (wrong
  version, unknown fields, malformed arrays/required/pins/local profiles);
- built-ins `core`/`python`/`rust`: minimal, non-mandatory (no required, no
  pins), existing indexed skills only, python/rust extend core plus their
  luminary skill, no research/data/modernization;
- real indexed skills through `python` resolution: deterministic ordering and
  digest, distinct states, 4 planned `.opencode/skills` links, in-memory repeat
  plan idempotence (no new `create-link`/`replace-managed`, stable digest);
- profile composition via builtins and local `profiles`/`extends`, unknown
  profile and cycle diagnostics, malformed profile fail-closed;
- host priority OpenCode → Copilot CLI → Claude with explicit native project
  roots only, no `.agents` or global targets; unsupported `codex`/`pi` and
  unknown host diagnostics with no plan;
- capability group expansion and unknown capability diagnostic;
- enabled/disabled/manual/installed/discoverable/ready state separation, and
  required entries surviving disable/manual (enforced, gate metadata, status
  blocked/missing/planned/satisfied);
- version pins verified by version or digest, mismatch, unknown metadata
  (never passes) and cross-layer pin conflict;
- dependency missing, unselected/not-ready, satisfied and cycle diagnostics;
- unmanaged directory preserved, unmanaged file/mismatched symlink conflicts,
  correct unmanaged symlink skip, unknown target diagnostic, managed-only
  `replace-managed` idempotence;
- cross-host duplicate shadow/precedence and `disabled-still-discoverable`;
- deterministic operation ordering and digest;
- CLI JSON/text determinism, exit 0/1/2, host override, usage/read/parse errors
  and byte-identical project snapshots proving no writes; unmanaged-file
  preservation snapshot; explicit `--skills`/`--skills-index` metadata and pin
  mismatch.

## Read-only entry point sample

Fixture `.peritia/profile.json`:

```json
{"version":1,"extends":"python","hosts":["opencode","claude"]}
```

Commands (run from the worktree with a temporary `--project` directory):

```sh
node scripts/capability-profile.mjs --project "$d" --json
node scripts/capability-profile.mjs --project "$d"
```

Observed output (abridged; exact digest depends on the supplied source paths):

```text
capability-profile (read-only plan)
profile: none (composed: core -> python -> <profile>)
hosts: opencode(.opencode/skills), claude(.claude/skills)
skills (4):
  find-blind-spots: installed=no enabled=yes discoverable=yes ready=yes required=no visibility=enabled pin=none
  implement-from-prompt: installed=no enabled=yes discoverable=yes ready=yes required=no visibility=enabled pin=none
  python-luminary: installed=no enabled=yes discoverable=yes ready=yes required=no visibility=enabled pin=none
  review-code: installed=no enabled=yes discoverable=yes ready=yes required=no visibility=enabled pin=none
required (0):
  (none)
plan (create=8 replace-managed=0 skip=0 preserve=0 conflict=0):
  create-link .opencode/skills/find-blind-spots <- <repo>/skills/find-blind-spots [opencode] (target missing; link planned)
  ...
readiness: ready=yes blocking=no required-satisfied=yes
digest: sha256:...
```

Exit code was `0`; `find "$d" -mindepth 1` listed only `.peritia/profile.json`
(no `.opencode`/`.claude` directory was created). Negative CLI checks in the
test suite observe exit `1` for `skill-unknown`, `host-unsupported`,
`target-conflict` and `version-mismatch`, and exit `2` for unknown options,
missing option values, a missing profile and malformed JSON. `--help` exits `0`
with usage on stdout.

## no-write and boundary observations

- Entry point imports only `node:crypto`, `node:fs`, `node:path`,
  `node:url`, `model.ts` and `resolver.ts`; it performs reads, `lstat`/`readlink`
  and directory walks only, never `writeFile`/`mkdir`/`symlink`/`rename`.
- Pure modules under `src/capabilities/profiles/` import no `fs`, process, git,
  network, clock, randomness or model APIs; only `node:crypto` hashing over
  caller-supplied data. Boundary gate reports 0 violations.
- No `bin/peritia.mjs`, skill, eval runner/corpus, `package.json`/`package-lock`,
  architecture, policy, milestone or historical evidence change was introduced.
- No runtime dependency was added (`dependencies` remains absent).

## Honest limitations

- Plan-only and read-only: operations are proposals; no apply, backup, rollback,
  installer or distribution.
- No live host adapter/API check; discovery and readiness derive from observed
  project-local native root filesystem entries. Pre-existing/parent/global
  same-name skills are not observed or suppressed and may still be discovered by
  a host; the resolver reports this honestly rather than claiming non-leak.
- Identity metadata for the entry point is the repository package version
  (`1.0.0`) plus a deterministic SHA-256 digest over the skill directory files;
  this is not a per-skill version. Pins never pass on absent metadata.
- Capability selection uses caller-supplied indexed groups (`skills.index.json`
  scopes in the adapter), not parsed Engineering-capability prose or a new
  registry. Existing indexed skills do not declare dependencies, so dependency
  behavior is exercised with synthetic caller-supplied metadata.
- The plan digest includes source paths as supplied, so identical content in a
  different checkout location yields a different digest for the same plan
  semantics.
- Unmanaged symlinks are never marked managed by the entry point (it writes
  nothing), so only caller-supplied `managed: true` targets can be planned for
  `replace-managed`.
- No trait engine, no research/data/modernization requirements, no CLI4 command
  (`SPEC-0165`) and no paid/behavioural evaluation.
