# Test integrity and typed test discovery (SPEC-0207 / TASK-233)

Deterministic, model-free evidence for the `V2.30.0` slice that wires the two
tracked standalone suites no gate discovered (`scripts/check-staleness.test.mjs`,
`skills/rust-luminary/scripts/scan.test.mjs`) and adds recursive typed test
discovery for `src/**/*.test.ts`, with catalog/package/hook/CI parity and a
temporary failing-typed-test probe. No production source, CLI behavior,
dependency, lockfile, schema, skill or historical evidence changed.

Environment: macOS arm64, Node `v24.22.3`, npm `11.19.1`, pinned
`typescript@7.0.2`, `dependency-cruiser@18.9.1`; `node_modules` installed
offline from the existing lockfile with
`npm ci --ignore-scripts --no-audit --no-fund --offline` (240 packages,
`node_modules/` ignored and not committed). Base commit: `d5a10f6`.

## Before and after discovery coverage

| Observation at base `d5a10f6` | Before | After SPEC-0207 |
| --- | --- | --- |
| Gate-wired tracked `.test.mjs` modules (scripts/skills) | 95 (`scripts/lib` 58, `scripts/lib/evals` 26, `scripts/check-staleness.test.mjs` 1, skills 10) | 96 (`scripts/lib` 59 including `test-integrity.test.mjs`; all 96 matched by a configured gate) |
| All git-tracked `*.test.mjs` files | 97 (95 wired + 2 frozen bootstrap fixture copies) | 98 (96 wired + the same 2 frozen fixture copies) |
| Standalone tracked suites matched by no package/hook/CI/catalog gate | 2 (`scripts/check-staleness.test.mjs`, `skills/rust-luminary/scripts/scan.test.mjs`) | 0 |
| Discovered `.test.ts` under `src/` | 0 | 1 (`src/kernel/contracts/markdown.test.ts`) |
| `.ts` files under `src/` (total) | 38 | 39 |
| Catalog checks / profiles / intentional differences | 15 / 4 / 7 | 18 / 4 / 7 |

After wiring, the three new catalog entries are `staleness-tests`
(`node --test scripts/check-staleness.test.mjs`), `rust-luminary-tests`
(`node --test skills/rust-luminary/scripts/scan.test.mjs`) and `typed-tests`
(`node --test src/**/*.test.ts`). The first two use exact `files` and
`testGlobs`; `typed-tests` uses `src/**/*.test.ts`. Package `selftest`, the
pre-commit hook and the CI `validate` job each run the three commands once,
preserving the existing `.mjs` discovery commands unchanged. Recursive typed
commands are rendered with shell-safe double quotes
(`node --test "src/**/*.test.ts"`), so the shell passes the pattern to Node's
own recursive glob expansion; the catalog rejects shell syntax/unsafe globs and
duplicate discovery of any test file.

## Commands and observed results

All commands were run in this worktree at the pinned toolchain.

| Command | Observed result |
| --- | --- |
| `node --test scripts/check-staleness.test.mjs` | exit 0 — `tests 7`, `pass 7`, `fail 0`, `duration_ms 251.074208` |
| `node --test skills/rust-luminary/scripts/scan.test.mjs` | exit 0 — `tests 4`, `pass 4`, `fail 0`, `duration_ms 8195.113375` |
| `node --test "src/**/*.test.ts"` | exit 0 — `tests 6`, `pass 6`, `fail 0`, `duration_ms 73.444333` (discovers `src/kernel/contracts/markdown.test.ts`) |
| `node --test scripts/lib/test-integrity.test.mjs` | exit 0 — `tests 4`, `pass 4`, `fail 0`, `duration_ms 381.90025` |
| `node --test scripts/lib/check-catalog.test.mjs` | exit 0 — `tests 11`, `pass 11`, `fail 0`, `duration_ms 3479.363625` |
| `node --test scripts/lib/typescript-migration-rules.test.mjs` | exit 0 — `tests 7`, `pass 7`, `fail 0`, `duration_ms 2253.21475` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 727`, `pass 727`, `fail 0`, `duration_ms 81853.357625` |
| `npm run selftest` | exit 0 — end-to-end package selftest: eval check `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.`; eval-harness `575/575`; lib `727/727`; bootstrap `90/90`; staleness `7/7`; rust-luminary `4/4`; typed `6/6`; sensor parity `2/2 fixtures in parity` (`python 3.15`) |
| `npx tsc --noEmit` | exit 0 — `TypeScript: No errors found` |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (162 modules, 524 dependencies cruised)` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 18 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots.` / `All clear.` |
| `node scripts/eval.mjs check --root skills` | exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.` / `No findings.` (existing unverified-target warnings only) |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0207-test-integrity-and-typed-test-discovery.md --base HEAD~1` | exit 0 — `ok /Users/wendell/code/personal/public/peritia/.lane/trees/SPEC-0207-test-integrity-and-typed-test-discovery/docs/specs/active/SPEC-0207-test-integrity-and-typed-test-discovery.md — contract holds` after the local commit |
| `git diff --check` | exit 0 — no whitespace errors |

## Failing typed test probe

`scripts/lib/test-integrity.test.mjs` creates an isolated
`mkdtempSync(join(tmpdir(), "test-integrity-typed-"))` fixture root and spawns
the configured invocation directly as
`node --test src/**/*.test.ts` (argv literal, clean test env), then removes the
root in `finally` and asserts it no longer exists. Observed inside the passing
test run:

- a nested passing typed test at `src/deep/nested/pass.test.ts` is discovered
  recursively: exit 0, `tests 1`, `pass 1`, output contains `nested typed pass`;
- adding `src/deep/fail.test.ts` with a deliberate `assert.equal(1, 2)` makes
  the same invocation exit `1` with `tests 2`, `pass 1`, `fail 1` and the
  failing test name in output;
- no temporary fixture root or probe file remains after the test.

The same test also proves the real repository glob is non-vacuous (it executes
the 6 tests of `src/kernel/contracts/markdown.test.ts`) and that catalog
`testGlobs` resolve to real files with no file owned by two catalog entries.

## Honest limits

- **Single host, local only.** Results are observed on macOS arm64 with Node
  `v24.22.3`; no Linux/macOS/Windows matrix, live GitHub Actions run, push, tag
  or workflow execution was performed (per policy the branch stays local).
- **Shell quoting is statically checked and directly spawned.** The quoted
  `"src/**/*.test.ts"` command is verified as exact text in package/hook/CI and
  as a direct argv spawn; no interactive-shell glob matrix was run.
- **Discovery is bounded to configured patterns and wired paths.** Frozen
  `.test.mjs` (2), `.test.ts` (2) and `.test.js` (10) files under
  `evals/*/fixtures/**` are fixture data, not tests; adding future tests still
  requires updating package, hook, CI and catalog together.
- **No new runner or coverage/mutation floor.** No test framework, dependency,
  coverage threshold or mutation gate was added, and no model/network/paid draw
  was used.
- **Policy file outside this slice.** `docs/pipeline.md` is not in the declared
  file list and was not edited; its pipeline declarations remain in exact
  catalog parity, while the newly wired commands live in package `selftest`,
  the pre-commit hook, the CI job and the catalog.
