# First-run init and project-focused doctor evidence (SPEC-0172)

Deterministic, model-free evidence for the `V2.19.0` first-run
installation-experience slice: compact project profile writing, a
profile-scoped read-only project doctor, thin CLI dispatch, refreshed onboarding
documentation and truthful transparency checks. No behavioural/paid eval draw,
model call, network call, shell execution, apply/symlink write, installer or
global root mutation was created. Fixtures lived under temporary directories
outside the repository and were removed after recording; snapshots compared
before/after project and isolated HOME trees.

Environment: macOS arm64, Node `v24.22.3`, TypeScript `7.0.2` (pinned dev
tooling, zero runtime dependency), package `agent-skills@1.0.0` from the
worktree. Node 24+ is required for the CLI and TypeScript checks.

## Commands and results

| Command | Result |
| --- | --- |
| `node --test scripts/lib/first-run.test.mjs` | exit 0 — `tests 12`, `pass 12`, `fail 0` |
| `node --test scripts/lib/cli.test.mjs` | exit 0 — `tests 22`, `pass 22`, `fail 0` |
| `node --test scripts/lib/capability-transparency.test.mjs` | exit 0 — `tests 10`, `pass 10`, `fail 0` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `npx tsc --noEmit` | exit 0 — `TypeScript: No errors found` |
| `npm run --silent boundaries` | exit 0 — `✔ no dependency violations found (115 modules, 348 dependencies cruised)` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 396`, `pass 396`, `fail 0` |
| `node --test scripts/lib/evals/*.test.mjs` | exit 0 — `tests 575`, `pass 575`, `fail 0` |
| `node --test skills/bootstrap-project-harness/scripts/*.test.mjs` | exit 0 — `tests 90`, `pass 90`, `fail 0` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots. All clear.` |
| `node scripts/eval.mjs check --root skills` | exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.` (existing fixture warnings only) |
| `node scripts/check-sensor-parity.mjs` | exit 0 — `2/2 fixtures in parity` |

Repository policy gates after implementation (worktree):

- `lint`: `node scripts/validate-skills.mjs --root skills && npm ci --ignore-scripts --no-audit --no-fund --silent && npm run --silent boundaries` → exit 0.
- `selftest`: `node scripts/eval.mjs check --root skills && node --test scripts/lib/evals/*.test.mjs && node --test scripts/lib/*.test.mjs && node --test skills/bootstrap-project-harness/scripts/*.test.mjs && node scripts/check-sensor-parity.mjs` → exit 0 (137 cases staged, 575 evals tests, 396 lib tests, 90 bootstrap tests, sensor parity 2/2).

After the implementation commit, `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0172-first-run-experience.md --base 6e2d25b` (pre-task base) returned exit 0 `contract holds`, and `git diff --name-only 6e2d25b..HEAD` listed exactly the 16 declared files. For the review-fix commit, `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0172-first-run-experience.md --base HEAD~1` returns exit 0 with only `files-declared-untouched` warnings for the declared files not changed by that commit (no undeclared files); results are recorded in the spec Results.

## Test coverage in `scripts/lib/first-run.test.mjs`

12 model-free tests cover:

- pure `sanitizeProjectName` and `buildFirstRunProfile` defaults (OpenCode +
  built-in `core`, only `version`/`name`/`extends`/`hosts` and non-empty
  `enabled` extras; no `capabilities` field or globals);
- host validation in priority order OpenCode -> GitHub Copilot CLI -> Claude,
  dedupe/sort, built-in profile validation (`core`/`python`/`rust`; unknown
  rejected) and extra `--skill` dedupe/sort/unknown diagnostics against the
  supplied skills index; explicit `host-unsupported` for `codex`/`pi`,
  `host-unknown`, `host-missing`, `profile-unknown`, `skill-unknown`;
- pure-module source scan: only `node:crypto` plus local model/builtins/
  resolver/discovery imports, no fs/process/network/timers/clock/randomness/
  fetch;
- pure `projectDoctor` projection: only profile skill ids (enabled/disabled/
  manual/required), project host roots, relevant global shadow/duplicate checks
  kept, unrelated global skill absent from skills/overlaps/diagnostics/summary,
  deterministic digest, clean-vs-shadow readiness change and malformed-profile
  fail-closed `fatal: true` diagnostics;
- `scripts/profile-init.mjs` adapter: default write creates only
  `.peritia/profile.json` with sanitized name, repeats are refused (exit 1, zero
  writes), `--force` overwrites, `--host` comma/repeatable priority ordering,
  `--profile`/`--skill` extras and `--json`/next-command hints; validation and
  usage errors exit 2 with zero writes even with `--force`; validation runs
  before existing-profile refusal so existing profile + invalid host/profile/
  skill exits 2 (not 1) with the original file untouched; `--help` exits 0;
- `scripts/profile-init.mjs` path safety: symlinked `.peritia` directory (no
  `--force` and `--force`), symlinked `profile.json` (existing external target
  and dangling symlink), non-directory `.peritia` file and non-regular
  `profile.json` directory are all refused with exit 1, stderr explanation and
  zero writes; project/outside/external snapshots stay byte-identical and
  writes use `O_NOFOLLOW` after `lstat` checks;
- `scripts/project-doctor.mjs` adapter: read-only before/after snapshots of
  project and isolated HOME, profile-scoped core skills, project/global roots,
  unrelated global skill suppressed, deterministic byte-identical text/JSON,
  relevant global shadow for a profile skill reported with exit 1, missing/
  malformed/schema-invalid profiles exit 2 with a `peritia init` hint and no
  writes, custom `--profile`, missing project/usage errors exit 2, `--help`
  exits 0, and disabled/manual/required profile entries plus recovery/readiness.

`scripts/lib/cli.test.mjs` adds wrapper-owned `init`/`doctor` help cases,
unknown-option/missing-value/positional usage errors exiting 2 through the
wrapper with no project writes, standalone-help-only handling (`--help`/`-h` in
an option-value position or after invalid options exits 2 without printing
help, preserving direct-script parity including `doctor --project -h`),
direct-vs-wrapper parity for init, refusal and doctor text/JSON, read-only
project/HOME snapshots, and missing-profile exit 2 hint; all existing
CLI0–CLI4 parity tests remain green on the unchanged command paths. `scripts/lib/capability-transparency.test.mjs` adds top-level
`peritia init`/`peritia doctor` command parsing, positive first-run delivered
availability phrasing and negative guards (unqualified doctor/profiles/resolver,
profile-scoped doctor + apply, peritia init + apply, profile writer + apply,
installer, registry, distribution, contextual activation), while the real
repository passes the checker.

## Model-free dogfooding (read-only/write-scoped)

Temporary project/HOME roots were removed after recording; the CLI was invoked
with the Node 24 absolute path and isolated `HOME`.

1. Default init in a project directory containing a space name:
   `peritia init --project "$proj"` → exit 0, stdout
   `profile-init: created <proj>/.peritia/profile.json`, profile
   `{"version":1,"name":"project-dir","extends":["core"],"hosts":["opencode"]}`
   and next-command hints for `peritia doctor` and `peritia activation plan`.
   The project snapshot contained only `.peritia/profile.json` (no host roots
   or symlinks).
2. Repeat init without `--force` → exit 1, stdout empty, stderr
   `profile-init: refused: ... already exists; pass --force to overwrite (no
   files were changed)`; snapshot unchanged.
3. `peritia init --project "$proj" --host claude,opencode --host copilot
   --profile python --skill rust-luminary --skill audit-docs --skill
   rust-luminary --force --json` → exit 0, `action: "overwritten"`, profile
   `extends: ["python"]`, hosts `["opencode","copilot","claude"]`, enabled
   `["audit-docs","rust-luminary"]`.
4. Doctor with an isolated HOME containing an unrelated global skill
   (`~/.config/opencode/skills/unrelated-skill`):
   `peritia doctor --project "$proj" --json` → exit 0; hosts `opencode`
   (`projectRoot=".opencode/skills"`, project missing/global present), skills
   exactly `find-blind-spots`, `implement-from-prompt`, `review-code`; plan
   `createLink=3`; readiness `ready=true blocking=false profileResolved=true`;
   summary `hosts=1 skills=3 installed=0 ready=3 errors=0 warnings=0 info=1`;
   `JSON.stringify(result).includes("unrelated-skill") === false`. Text output
   `project doctor (read-only)` is byte-identical across repeated runs; project
   and HOME snapshots were unchanged.
5. Missing profile: `peritia doctor --project "$empty"` → exit 2, stdout empty,
   stderr names the profile path and `run 'peritia init --project ...' to create
   .peritia/profile.json`. Malformed JSON profile → exit 2 with
   `cannot parse profile ... run 'peritia init ...'`.
6. Wrapper-owned errors without a child: `peritia init --project "$empty" --wat`
   → exit 2 stderr `peritia: unknown option '--wat' for init`; `peritia doctor
   --profile` → exit 2 stderr `peritia: --profile requires a value`; project
   snapshot unchanged. Value-position help tokens stay usage errors (exit 2,
   stdout empty, no help printed) and `peritia doctor --project -h` matches the
   direct script exactly.
7. Symlink safety (covered by adapter regression tests): with `.peritia` as a
   symlink to an external directory, `init` with and without `--force` exits 1
   with `refused: ... symlink ... no files were changed`; with
   `.peritia/profile.json` as a symlink to an external file, `init` with and
   without `--force` exits 1 and the external target content/snapshot is
   unchanged. Existing profile plus invalid `--host codex`/`--profile research`/
   `--skill not-a-skill` exits 2 with the validation diagnostic and zero writes
   (validation precedes the existing-profile refusal).

## Documentation and transparency refresh

- `docs/cli.md` documents top-level `init`/`doctor` flags, outputs, exit 0/1/2
  contracts, write/read-only boundaries, wrapper-owned usage errors and
  examples, separate from the CLI0–CLI4 noun+verb table; apply/symlink writes,
  installer, sync, registry, distribution and npm/tarball packaging remain
  planned/unavailable.
- `README.md` replaces the destructive all-skill `ln -sfn` quickstart with the
  profile-first `init` -> `doctor` -> `activation plan` flow, a guarded
  per-skill manual fallback and checked rollback; availability, limitations and
  integration notes are refreshed truthfully.
- `docs/guides/getting-started.md` removes stale "no profile resolver or CLI
  doctor yet" wording, documents Node 24+/checkout invocation, the project-local
  profile/doctor/plan flow and the guarded manual symlink fallback/rollback.
- `docs/capabilities.md` and `docs/product/service-blueprint.md` state that
  first-run init/doctor, read-only capability discovery/doctor, plan-only
  activation and the plan-only profile resolver are delivered while
  apply/sync, installer, registry, distribution, npm/tarball packaging and
  contextual automatic activation remain planned.
- `scripts/lib/capability-transparency.mjs`, its usage message and tests
  recognize delivered first-run phrases and top-level command references while
  keeping planned-feature/false-availability guards; the real repository passes
  the checker over 6 documents.

## Honest limitations

- Read-only/plan-only except `peritia init`, which writes only the explicit
  project `.peritia/profile.json` (creating a real `.peritia` directory when
  needed), validates before refusal, refuses an existing profile without
  `--force`, and refuses symlinked/non-directory `.peritia` or symlinked/
  non-regular profile paths even with `--force` using `lstat` checks and
  `O_NOFOLLOW`; no symlinks, apply/sync, backup/rollback, installer or global
  config mutation.
- No installer, release tarball, npm package/registry publication or second
  runtime; the checkout is the source and Node 24+ is required.
- No live host sessions or host CLI probes: host availability/version is
  inferred/unknown from root observations and version is reported unknown;
  global observations depend on the caller's HOME context.
- Doctor uses the existing resolver/discovery semantics unchanged: planned
  installs count toward resolver readiness while discovery still reports
  not-installed state and explicit recovery; unrelated global entries are
  filtered before discovery, but host-native opt-outs outside the documented
  roots are not observed.
- No paid/model/network evaluation was run; this evidence is conformance on
  deterministic fixtures and adapter commands, not user-study speed or outcome
  claims.
