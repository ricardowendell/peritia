# Evidence CLI family Commander migration and pilot retirement criteria evidence (SPEC-0209)

Model-free evidence for the bounded `V2.30.0` migration of the read-only
`peritia evidence` family (`run`, `audit`, `status`, `list`, `show`, `explain`,
`pending`, `context` and the top-level `evidence` noun help/errors) to typed
Commander registry metadata and pure handlers under `src/cli/**`, preserving the
frozen `cli-contract-v1` observable contract exactly and documenting (without
retiring) the capability pilot's transitional wrapping.

Base commit: `217b13e` (after SPEC-0208). Branch:
`pdlc/SPEC-0209-evidence-cli-family-commander-migration-and-retirement-criteria`.
Environment: macOS arm64 (`Darwin 27.2.0`, macOS `27.2.1`, 14 logical CPUs,
38,654,705,664 bytes memory) with Node `v24.22.3`, npm `11.19.1`, pinned
TypeScript `7.0.2`, `dependency-cruiser@18.9.1` and `@swc/core@1.16.31`. No
paid/model draw, network call, npm download, push, tag, release publication or
worktree outside this branch was used. Offline dependencies were installed with
`npm ci --ignore-scripts --no-audit --no-fund --offline`; `node_modules/` is
ignored and uncommitted. Every test fixture used isolated OS temp directories
and cleaned up.

## Changes and frozen contract

Exactly the 12 declared files changed:

- `src/cli/evidence-registry.ts` (new, 299 lines): typed evidence verb/option
  metadata (8 verbs), frozen `evidence` and per-verb help texts, missing/unknown
  verb messages, forwarding script/argv-prefix/effect class; no I/O, no
  Commander import, no process/filesystem/network/model/trust policy.
- `src/cli/commands/evidence.ts` (new, 89 lines): pure option binding and
  forwarding handler returning `[verb, ...args]` for queries and unchanged args
  for `run`/`audit`; no effects, no Commander import.
- `src/cli/main.ts` (279 lines, 9,405 bytes, SHA-256
  `4a3906a4f64c9622c027020bac901fad1623633f2dbdb39109c02480ed690ff5`): shared
  frozen-help command and configured-output helpers; `runCapabilityCli` behavior
  unchanged; new
  `runEvidenceCli` builds Commander commands from the typed registry with
  `exitOverride`/captured `configureOutput`/`allowUnknownOption(true)`/
  `allowExcessArguments(true)` and returns pure output or forward outcomes.
  Commander imports remain only in `src/cli/main.ts` and `src/cli/errors.ts`.
- `bin/peritia.mjs` (936 lines, down from 1,058): removed all evidence help
  constants, verb tables, script path constants and static evidence dispatch;
  routes the `evidence` noun through the lazy `../src/cli/main.ts` import to
  `runEvidenceCli(rest)` and forwards the returned script/args read-only through
  the existing `forward()`. Capability routing and all other static dispatch
  unchanged.
- `scripts/lib/cli-evidence.test.mjs` (new, 780 lines): 5 model-free tests (see
  below).
- `scripts/lib/release-archive.mjs`: required runtime files add
  `src/cli/evidence-registry.ts` and `src/cli/commands/evidence.ts`; `bin`/`src`
  allowlist rationale records the two Commander-owned families. Allowlist
  policy, deterministic build/verify and smoke behavior unchanged.
- `docs/cli.md`, `docs/architecture.md`, `docs/diagrams/README.md`,
  `docs/guides/release-archive.md`: truthful two-family Commander layout,
  D3/D8 nodes/counts/accessible text, registry rows and archive guide.
- `docs/evals/cli-evidence-migration.md` (this page).
- `docs/specs/active/SPEC-0209-evidence-cli-family-commander-migration-and-retirement-criteria.md`:
  status `implemented` and Results.

Frozen fixture `scripts/lib/fixtures/cli-contract-v1.json` is byte-identical:
134,234 bytes, SHA-256
`1d48e35c5c4d68b20e491da9b06853166d89a56426b9a47eb9ab8be300b8f955`,
43 help texts (9 evidence entries including the noun), 88 wrapper errors (4
evidence), 12 golden cases (1 evidence audit), 37 parity cases (9 evidence),
prototype keys and no-child errors unchanged. No CLI verb/option/alias/help/
error/exit/JSON/output behavior, dependency, package/lockfile, CI, policy,
schema, storage or authority changed; `docs/README.md` and historical
evidence/specs/ADRs were not edited.

## Frozen fixture, independent native control and negative control

`node --test scripts/lib/cli-evidence.test.mjs` observed 5 tests, 5 pass, 0
fail:

1. Typed registry metadata and pure outcomes match the frozen fixture: all 9
   evidence help entries (args + `-h` aliases), 4 evidence wrapper errors, 18
   prototype-key invocations, 9 evidence parity forwards and the 1 evidence
   golden forward; scripts/argv prefixes match the fixture group metadata.
2. An independent static/`node:util` `parseArgs` control (no Commander or typed
   registry import) matches 52 representative argv cases: empty args, top-level
   `--help`/`-h`/`--help extra`/`help`/`--version`, unknown and prototype-key
   verbs, all 8 verb helps, help after `--`, valid paths with spaces and all
   options per verb, `--` terminators, duplicate options, unknown options,
   missing option values and option tokens that look like flags. `process.exit`
   is trapped to throw and `process.stdout.write`/`process.stderr.write` are
   trapped; zero direct writes were observed.
3. Pure handlers forward original argv unchanged with typed options; a
   temp-directory snapshot is unchanged; all 6 `src/cli` files are scanned for
   process/console/filesystem/network/spawn/`process.exit` effects; the global
   Commander importer scan over `src`/`scripts`/`bin`/`skills` is exactly
   `["src/cli/errors.ts", "src/cli/main.ts"]`; `bin/peritia.mjs` has no
   duplicated evidence help/verb/script definitions and routes both families;
   `REQUIRED_RUNTIME_FILES` includes all six `src/cli` modules (`main.ts`,
   `registry.ts`, `errors.ts`, `evidence-registry.ts`,
   `commands/capabilities.ts`, `commands/evidence.ts`), and the `src` allowlist
   rationale names both families.
4. `bin/peritia.mjs` in an isolated HOME/XDG/TMPDIR workspace with a
   spawn-sentinel preload proved: all 9 evidence help entries/aliases exit 0
   with exact frozen stdout and no child (only the wrapper itself);
   fixture/prototype unknown-verb errors exit 2 with exact stderr, empty stdout
   and no child; all 9 evidence parity forwards plus the golden `audit` case
   match the direct script's status/stdout/stderr and spawn exactly one child
   with unchanged `[script, ...args]` argv; no `.peritia` directory is created;
   the workspace snapshot is unchanged and the temp directory is under OS tmp
   and cleaned up.
5. Negative control: deliberate drift in help stdout, forward args and error
   stderr each fails the oracle with `evidence oracle drift` instead of passing
   tautologically.

## Model-free commands and observed results

All commands were run in this worktree with pinned tooling. Results are the
actual observed outputs. The final `spec-check --base HEAD~1` was run against
the local commit.

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/cli-evidence.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0` |
| `node --test scripts/lib/cli-contract.test.mjs` | exit 0 — `tests 9`, `pass 9`, `fail 0` |
| `node --test scripts/lib/cli-pilot.test.mjs` | exit 0 — `tests 6`, `pass 6`, `fail 0` |
| `node --test scripts/lib/cli.test.mjs` | exit 0 — `tests 32`, `pass 32`, `fail 0` |
| `node --test scripts/lib/release-archive.test.mjs` | exit 0 — `tests 16`, `pass 16`, `fail 0` |
| `node --test scripts/lib/consumer-smoke.test.mjs` | exit 0 — `tests 5`, `pass 5`, `fail 0` |
| combined CLI/archive/consumer run | exit 0 — `tests 73`, `pass 73`, `fail 0`, `duration_ms 65551.882625` |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 738`, `pass 738`, `fail 0`, `duration_ms 83088.374125` |
| `npx tsc --noEmit` | exit 0 — empty stdout/stderr (no output; TypeScript `7.0.2`) |
| `npm run --silent boundaries` | exit 0 — `no dependency violations found (172 modules, 556 dependencies cruised)` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 18 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots.` / `All clear.` |
| `node scripts/eval.mjs check --root skills` | exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.` / `No findings.` |
| `node scripts/check-sensor-parity.mjs` | exit 0 — `2/2 fixtures in parity` |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0209-evidence-cli-family-commander-migration-and-retirement-criteria.md --base HEAD~1` | exit 0 after the single local commit — `ok <worktree>/docs/specs/active/SPEC-0209-evidence-cli-family-commander-migration-and-retirement-criteria.md — contract holds` |
| `npm run selftest` | exit 0 — chained eval check/lib (full separate run 738/738)/typed 11/11/bootstrap/staleness/rust-luminary steps completed through sensor parity 2/2 |
| `git diff --check` | exit 0 — no output |

The measured import graph grew from the base `170 modules / 553 dependencies`
to `172 modules / 556 dependencies` (163 repository modules: 1 kernel, 32
capabilities, 9 adapters, 6 CLI, 1 `bin`, 48 top-level scripts, 35
`scripts/lib`, 24 eval lab, 7 skill `.mjs`; plus 8 Node built-ins and 1
Commander). The two new `src/cli` modules add three internal `src/cli`
dependencies (`main.ts` -> `evidence-registry.ts`, `main.ts` ->
`commands/evidence.ts`, `commands/evidence.ts` -> `evidence-registry.ts`) with
0 violations and 0 cycles; cross-layer counts and boundary rules are unchanged.

## Archive required-file, closure and deterministic build observations

Built and verified from the final committed worktree in a temp directory
(removed afterwards). Reproducible method: direct library call
`buildReleaseArchive({ root: process.cwd() })` with all other options at their
defaults (`tag: null`, `sourceCommit: null`, `archiveName: null`, so the
manifest source is `{ tag: null, commit: null, validated: false }` and the
external checksum filename is `peritia-1.0.0.tar.gz`), followed by
`verifyArchiveBytes(first.archiveBytes, { checksumText: first.checksumText, requireChecksum: true })`
and a second independent `buildReleaseArchive({ root: process.cwd() })` for
byte comparison. The equivalent CLI default `node scripts/release-archive.mjs
build --out <tmp>/a.tar.gz --json` (no `--tag`/`--source-commit`) produced the
same 684,426 bytes and SHA-256 `a06d8b6671e55e17639d3ee47220c869add9d9e117b8ca5270857288c39949e1`
with checksum line `a06d8b6671e55e17639d3ee47220c869add9d9e117b8ca5270857288c39949e1  a.tar.gz`.
No `--tag`/`--source-commit` variant is claimed; those options intentionally
change the manifest source metadata and archive bytes.

- Archive bytes **684,426**, manifest entries **265** (266 tar entries
  including `release-manifest.json`), source file bytes **2,566,466**, SHA-256
  `a06d8b6671e55e17639d3ee47220c869add9d9e117b8ca5270857288c39949e1`;
  same-environment rebuild byte-identical (`true`); external checksum line
  `a06d8b6671e55e17639d3ee47220c869add9d9e117b8ca5270857288c39949e1  peritia-1.0.0.tar.gz`;
  verification `ok` with 0 findings.
- Required runtime files include `src/cli/evidence-registry.ts` (12,429 bytes,
  SHA-256 `24ab6dc14782d160df27f445c658e165b62a4eb2cdd7ecd8f91a56aa7330b574`),
  `src/cli/commands/evidence.ts` (3,129 bytes, SHA-256
  `020b08fe7566afc95b5341427dd1ca8dcdd26aeef6254a9096df9d23a2c92985`) and
  `src/cli/main.ts` (9,405 bytes, SHA-256
  `4a3906a4f64c9622c027020bac901fad1623633f2dbdb39109c02480ed690ff5`) alongside
  the existing `src/cli` modules.
- Commander runtime closure is unchanged at exactly 9 files
  (`node_modules/commander/{LICENSE,index.js,lib/{argument,command,error,help,option,suggestSimilar}.js,package.json}`);
  no other `node_modules`, test, fixture or docs path entered the allowlist.
- `release-archive.test.mjs` (16/16) and `consumer-smoke.test.mjs` (5/5) pass
  unchanged, including deterministic rebuild, negative tamper/forbidden paths
  and clean extracted-archive/runtime-only checkout smoke.

## Bounded #116-style timing samples

Method: single host above; fresh Node process per sample; isolated
`HOME`/`XDG_*`/`TMPDIR`/project fixture; OS page cache not flushed; `PATH` puts
the observed Node directory first; `NO_COLOR=1`, `LC_ALL`/`LANG=C`, `TZ=UTC`;
`OPENCODE*`/`AI_AGENT`/tokens/`NODE_OPTIONS`/`NODE_PATH` cleared. 7 samples for
CLI scenarios, 5 for test/typecheck/boundaries. Raw samples are retained in
order; summaries use linear-interpolation-R7 (`p50`/`p95`), rounded to 3
decimals. **No threshold, budget, speedup or superiority claim is made.**

| Scenario (ms) | Raw samples (ms) | min | p50 | p95 | max | mean |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| node floor (`node --input-type=module -e ""`) | 42.966, 22.901, 24.39, 22.952, 23.279, 21.428, 21.7 | 21.428 | 22.952 | 37.393 | 42.966 | 25.659 |
| `bin/peritia.mjs evidence --help` | 70.369, 66.202, 61.991, 60.879, 100.609, 70.989, 66.433 | 60.879 | 66.433 | 91.723 | 100.609 | 71.067 |
| `bin/peritia.mjs evidence status --help` | 67.126, 66.137, 68.057, 67.576, 68.197, 68.159, 67.193 | 66.137 | 67.576 | 68.186 | 68.197 | 67.492 |
| `bin/peritia.mjs evidence wat` (wrapper error) | 73.872, 67.373, 72.905, 66.48, 72.52, 65.694, 67.162 | 65.694 | 67.373 | 73.582 | 73.872 | 69.429 |
| `bin/peritia.mjs evidence status --project ... --json` (wrapper + child) | 181.486, 156.29, 157.87, 155.131, 158.962, 161.214, 159.004 | 155.131 | 158.962 | 175.404 | 181.486 | 161.422 |
| direct `scripts/evidence-context.mjs status --project ... --json` | 86.718, 89.175, 87.664, 87.543, 86.026, 92.548, 86.747 | 86.026 | 87.543 | 91.536 | 92.548 | 88.06 |
| `node --test scripts/lib/cli-evidence.test.mjs` (5 samples) | 4388.297, 4318.446, 4288.034, 4471.594, 4526.58 | 4288.034 | 4388.297 | 4515.583 | 4526.58 | 4398.59 |
| `npx tsc --noEmit` (5 samples) | 557.561, 324.461, 288.175, 289.812, 299.892 | 288.175 | 299.892 | 510.941 | 557.561 | 351.98 |
| `npm run --silent boundaries` (5 samples) | 785.657, 565.245, 594.787, 640.72, 772.665 | 565.245 | 640.72 | 783.059 | 785.657 | 671.815 |

Descriptive only: `evidence --help`/`status --help` now include lazy `src/cli`
module loading (about 66–68 ms p50 over the ~23 ms node floor), and the
read-only query adds wrapper parsing over the direct child (~159 ms vs ~88 ms
p50). The benefit claimed is contract preservation, typed confinement and a
proven repeatable migration pattern, not speed or fewer lines.

## Capability pilot transitional wrapping and retirement criteria (not retired)

The capability pilot's transitional wrapping is unchanged in this slice and
its existing `scripts/lib/cli-pilot.test.mjs` (6/6) and `cli-contract.test.mjs`
(9/9) assertions still pass. It still uses:
`allowUnknownOption(true)`/`allowExcessArguments(true)` on the family and verb
commands, the fallback-forward `catch (CommanderError)` path for
`list`/`doctor`, the frozen-help `FrozenHelpCommand` subclass, and
wrapper-owned `validateCapabilityShowSyntax`/missing-value diagnostics
(`--skill requires a skill id`, `<flag> requires a value`,
`capability show requires a skill id`).

A part of that wrapping may be retired only when **all** of the following
testable conditions hold:

1. **Formally versioned contract.** A human-approved successor CLI contract
   (for example `cli-contract-v2` with its own frozen fixture, hash/digest and
   migration tests) is accepted before any observable change; or a human
   explicitly approves the exact frozen help/error wording change.
2. **Complete family migration or explicit final exception.** Every remaining
   static-dispatch CLI family (`eval`, `skill`, `review`, `spec`,
   `implementation`, `bootstrap`, `activation`, top-level `init`, `doctor`) is
   migrated to typed Commander definitions/handlers with model-free parity
   evidence, or a documented decision records that `capability` is the final
   static-dispatch exception.
3. **Commander-native syntax equivalence proven model-free.** Commander itself
   reproduces the frozen unknown-option, missing-value, excess-argument,
   duplicate-option and help-anywhere precedence outcomes byte-for-byte for
   every fixture case, so removing `allowUnknownOption(true)`/
   `allowExcessArguments(true)`, the fallback-forward catch or
   `validateCapabilityShowSyntax` cannot drift stdout/stderr/exit codes.
4. **Oracle preserved or superseded with new controls.** The frozen
   `cli-contract-v1` fixture is preserved, or explicitly superseded by the
   approved versioned contract, with new positive, negative and control tests
   proving the retired wrapping is no longer needed.

None of these conditions is applied or retired in SPEC-0209; no capability
behavior, help, error, forwarding or output changed.

## Honest limits

- **Single host, local only.** Observed on macOS arm64 (`Darwin 27.2.0`) with
  Node `v24.22.3`; no Linux/Windows host, GitHub Actions run, push, tag, draft
  release or live publication was performed.
- **No new contract strength.** The frozen fixture and existing CLI tests
  remain the oracle; the migration is a behavior-preserving internal move, not
  a new CLI contract, schema, storage format or authority model.
- **Parity scope is finite.** The independent native control covers 52
  representative argv cases plus all frozen evidence fixture cases and a
  three-case negative control; it is not a proof over arbitrary byte strings.
  Commander parse-error options are compared through the pure filtered typed
  options and never affect the unchanged forwarded argv.
- **Observable contract, not internal options.** Parsed options are internal
  typed metadata; forwarding always uses the original verb args unchanged.
- **Archive/checksum limits.** The archive builder is unsigned; checksum and
  manifest detect accidental corruption/tampering relative to a trusted source,
  not a compromised account or same-user process. The Commander closure is the
  same 9 allowlisted files with pinned digests.
- **Timing is a small local sample.** 5–7 fresh-child samples, no cache drop or
  threshold; no performance claim is made.
- **Unverified signal forwarding.** Child signal re-raise remains implemented
  in the existing wrapper as before and is not deterministically triggered by
  the temp-fixture tests, matching the fixture's `signal-forwarding` limit.
- **Out-of-scope docs.** `docs/README.md`, historical evals/specs/ADRs and
  other undeclared documents were intentionally not edited; any older
  single-family wording outside the declared docs is historical, not a current
  claim.
- **Counts are a worktree snapshot.** D3/D8 and this page record the measured
  `172` modules / `556` dependencies on base `217b13e` with the SPEC-0209
  layout; no future layout or timing contention is claimed.
