# Architecture boundary gate — dependency-cruiser evidence (SPEC-0155 / #91)

Model-free evidence for the architecture boundary gate in `V2.13.0`, following
[`ADR-0008`](../decisions/ADR-0008-narrow-pure-kernel.md),
[`docs/architecture.md`](../architecture.md) and
[`docs/evals/architecture-core.md`](architecture-core.md). The change adds a
pinned `dependency-cruiser` development gate, declarative invariant rules with
the existing debt edges as explicit per-edge exceptions, and the approved
`lint`/CI/pre-commit wiring. No kernel code, runtime dependency, custom
analyzer, policy change beyond the activation `lint` wiring, paid/model draw or
release tag was added.

## Pinned inputs

| Field | Value |
| --- | --- |
| Base | `main` at `43c87ae` (`docs(v2): activate V2.13.0 ...`) |
| Runtime | Node `v24.22.3`, npm `11.19.1` (macOS `27.2.1` arm64) |
| Boundary tool | `dependency-cruiser@18.9.1` (exact devDependency; engines `^22\|\|^24\|\|>=26`) |
| TypeScript parser | `@swc/core@1.16.31` (exact devDependency; selected with `parser: "swc"`) |
| Existing dev tooling | `typescript@7.0.2`, `@types/node@24.19.5` (unchanged) |
| Config | `.dependency-cruiser.mjs` — 14 error rules, 0 warning/info/ignore rules, 9 baseline exception edges with removal notes |
| Package script | `"boundaries": "depcruise --config .dependency-cruiser.mjs src scripts bin skills/*/scripts"` |
| Lockfile / dependencies | `package-lock.json` lockfileVersion 3; 0 runtime dependencies; 51 installed packages, `node_modules` 48 MB |
| Gate wiring | `docs/pipeline.md` `lint` (activation commit): `validate-skills && npm ci --ignore-scripts --no-audit --no-fund --silent && npm run --silent boundaries`; CI `npm ci` + `npm run boundaries`; pre-commit install-if-absent + `npm run --silent boundaries` |

### Why `@swc/core` is installed with dependency-cruiser

dependency-cruiser 18.9.1 supports TypeScript compiler versions `<7.0.0` or
`>=7.1.0`, while this repository pins `typescript@7.0.2` (SPEC-0153) and has no
TypeScript API for dependency-cruiser to use. Before the parser dependency was
added, the tool printed `missing-typescript-transpiler: ... typescript@7.0 is
not supported as its API lacks what dependency-cruiser needs`, and a `.ts`
import resolved with `followable: false` (its own imports were not scanned).
Adding the pinned `@swc/core` development dependency and `parser: "swc"` lets
dependency-cruiser parse `.mjs`, `.js` and `.ts`: a temporary typed probe
(`import { readFileSync } from "node:fs"`, plus a typed local import) was parsed
with its imports and produced the expected kernel violations below. This is a
development parser for the boundary tool only: no runtime dependency, bundler
configuration, build step or second project runtime was added.

## Rules and baseline exceptions

All rules have `severity: "error"`. No blanket warning downgrade is used.

| Rule | Invariant |
| --- | --- |
| `kernel-purity` | `src/kernel/` imports no filesystem, process, git, network, OS, clock, randomness or model built-ins |
| `kernel-inward-only` | `src/kernel/` imports only `src/kernel/` and the allowed deterministic built-in (`node:crypto` resolved as `crypto`); never capabilities, adapters, CLI, eval lab, scripts, bin or skills |
| `no-circular` | The production dependency graph has no cycles |
| `domain-no-eval-lab` | Non-lab `scripts/lib/**` modules do not import `scripts/lib/evals/**`; the seven debt modules are enumerated per-edge below |
| `debt-speccheck-*` (5 rules) | Each of `spec-contract`, `implementation-contract`, `implementation-receipt`, `review-collector`, `domain-projection` may import **only** `evals/speccheck.mjs` from the lab, not other lab files |
| `debt-eval-economics-lab` | `eval-economics` may import **only** `evals/cache.mjs` and `evals/runcheck.mjs` from the lab |
| `debt-review-enforcement-e3-verdict` | `review-enforcement-e3` may import **only** `evals/verdict.mjs` from the lab |
| `skill-scripts-self-contained` | `skills/*/scripts/**` import only skill-local modules and Node built-ins (core dependency type), never repository-only paths |
| `repo-runtime-no-skills` | `src/`, `scripts/` and `bin/` modules do not import `skills/**`; only the single `implementation-receipt` exception below |
| `debt-implementation-receipt-bootstrap-operational` | `implementation-receipt` may import **only** `skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs` from skills |

The 9 baseline exception edges:

1. `scripts/lib/spec-contract.mjs` -> `scripts/lib/evals/speccheck.mjs` — removed by SPEC-0156.
2. `scripts/lib/implementation-contract.mjs` -> `scripts/lib/evals/speccheck.mjs` — removed by SPEC-0156.
3. `scripts/lib/implementation-receipt.mjs` -> `scripts/lib/evals/speccheck.mjs` — removed by SPEC-0156.
4. `scripts/lib/review-collector.mjs` -> `scripts/lib/evals/speccheck.mjs` — removed by SPEC-0156.
5. `scripts/lib/domain-projection.mjs` -> `scripts/lib/evals/speccheck.mjs` — removed by SPEC-0156.
6. `scripts/lib/eval-economics.mjs` -> `scripts/lib/evals/cache.mjs` — remove with the shared evidence/canonical slice.
7. `scripts/lib/eval-economics.mjs` -> `scripts/lib/evals/runcheck.mjs` — remove with the shared evidence/canonical slice.
8. `scripts/lib/review-enforcement-e3.mjs` -> `scripts/lib/evals/verdict.mjs` — remove when the verdict vocabulary leaves the lab.
9. `scripts/lib/implementation-receipt.mjs` -> `skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs` — remove after the evidence-contract slice.

Scan scope: production modules rooted at `src`, `scripts`, `bin` and
`skills/*/scripts`; tests (`.test.*`), `fixtures`, `templates`, `evals`, `docs`,
`backlog`, `runs`, `.lane`, `.pdlc` and `node_modules` are excluded. Core
built-ins are resolved without the `node:` prefix (for example `fs`, `crypto`),
so the kernel allowlist names both forms and `includeOnly` is intentionally not
used — it would filter core dependencies out before the rules could inspect
them.

## Commands and observed results

### Clean install and baseline

```sh
rm -rf node_modules
/usr/bin/time -p npm ci --ignore-scripts --no-audit --no-fund
# added 51 packages in 581ms; exit 0; real 1.00 (warm npm cache)
du -sh node_modules
# 48M node_modules

npm run boundaries
# ✔ no dependency violations found (101 modules, 303 dependencies cruised)
# exit 0
```

Boundary latency on the same host (direct command, three warm runs):
`1074 ms`, `747 ms`, `594 ms` (median `747 ms`); through `npm run --silent
boundaries`: `818 ms`, `680 ms`, `842 ms` (median `818 ms`).

The `lint` policy command from `docs/pipeline.md` was run verbatim:

```sh
node scripts/validate-skills.mjs --root skills && \
npm ci --ignore-scripts --no-audit --no-fund --silent && \
npm run --silent boundaries
# Scanned 18 SKILL.md across 1 roots. All clear.
# ✔ no dependency violations found (101 modules, 303 dependencies cruised)
# exit 0; /usr/bin/time -p real 1.23 s
```

`selftest` stays dependency-free: with `node_modules` moved away temporarily,
`npm run selftest` exited 0 (575 eval-lib tests, 319 lib tests, 90 bootstrap
tests, sensor parity 2/2, eval check 135 cases).

### Negative probes (temporary files removed; baseline passes again)

Each probe file was created temporarily, the boundary command was run, and the
probe was deleted before the next probe. The final baseline run reported
`✔ no dependency violations found (101 modules, 303 dependencies cruised)`.

| Probe | Temporary change | Observed result |
| --- | --- | --- |
| A — new domain -> lab | `scripts/lib/__tmp_probe_domain.mjs` imports `./evals/speccheck.mjs` | exit `1`: `error domain-no-eval-lab: scripts/lib/__tmp_probe_domain.mjs → scripts/lib/evals/speccheck.mjs` |
| A2 — per-edge exception is not blanket | added `import { stance } from "./evals/verdict.mjs"` to `scripts/lib/spec-contract.mjs` | exit `1`: `error debt-speccheck-spec-contract: scripts/lib/spec-contract.mjs → scripts/lib/evals/verdict.mjs`; file restored |
| B1 — kernel effect | `src/kernel/contracts/__tmp_probe_effect.ts` imports `node:fs` and `node:crypto` | exit `2`: `error kernel-purity: src/kernel/contracts/__tmp_probe_effect.ts → fs` and `error kernel-inward-only: ... → fs` |
| B2 — kernel outward import | `src/kernel/contracts/__tmp_probe_outward.ts` imports `scripts/lib/evals/speccheck.mjs` | exit `1`: `error kernel-inward-only: src/kernel/contracts/__tmp_probe_outward.ts → scripts/lib/evals/speccheck.mjs` |
| C — dependency cycle | `scripts/lib/__tmp_cycle_a.mjs` imports `__tmp_cycle_b.mjs` and vice versa | exit `1`: `error no-circular: scripts/lib/__tmp_cycle_a.mjs → scripts/lib/__tmp_cycle_b.mjs → scripts/lib/__tmp_cycle_a.mjs` |
| D — skill -> repo | `skills/bootstrap-project-harness/scripts/__tmp_probe_skill.mjs` imports `scripts/lib/evals/speccheck.mjs` | exit `1`: `error skill-scripts-self-contained: ... → scripts/lib/evals/speccheck.mjs` |
| E — new repo -> skill edge | `scripts/lib/__tmp_probe_reverse.mjs` imports `skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs` | exit `1`: `error repo-runtime-no-skills: scripts/lib/__tmp_probe_reverse.mjs → skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs` |

### Clean-checkout context

A clean copy of the worktree was created with `rsync` excluding `node_modules`
and `.git`, then exercised with the lockfile (there are no runtime
dependencies, so no install is needed for the dependency-free scripts):

```sh
mktemp -d .../peritia-clean.XXXXXX
rsync -a --exclude node_modules --exclude .git ./ "$TMP"/
cd "$TMP"
/usr/bin/time -p npm ci --ignore-scripts --no-audit --no-fund
# added 51 packages in 742ms; exit 0; real 1.51 s
/usr/bin/time -p npm run --silent boundaries
# ✔ no dependency violations found (101 modules, 303 dependencies cruised)
# exit 0; real 0.80 s
```

The copy had no `.git`, and `node_modules/` is ignored in the working tree, so
`git status --porcelain` stayed clean apart from declared changes. The temporary
copy was removed after measurement.

### Gates

- `node scripts/validate-skills.mjs --root skills` — 18 SKILL.md, all clear.
- `node scripts/eval.mjs check --root skills` — 135 cases parsed (133 runnable,
  2 manual; 133 fixtures staged), no findings.
- `node --test scripts/lib/evals/*.test.mjs` — 575 tests, 575 pass, 0 fail.
- `node --test scripts/lib/*.test.mjs` — 319 tests, 319 pass, 0 fail.
- `node --test skills/bootstrap-project-harness/scripts/*.test.mjs` — 90 tests,
  90 pass, 0 fail.
- `node scripts/check-sensor-parity.mjs` — 2/2 fixtures in parity.
- `node scripts/check-evidence.mjs` — 6 documents, 0 errors, 0 warnings.
- `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0155-architecture-boundary-gate.md`
  — contract holds.

## Rollback, stop criteria and limitations

- **Stop criteria:** if the pinned tool cannot reproduce a clean baseline, misses
  TypeScript parsing, needs a custom analyzer, or the install/latency cost is
  unacceptable for the gate, roll back to minimal model-free checks and record
  the decision. None triggered here; the clean baseline, probes and timings were
  measured as above.
- **Platform footprint:** `@swc/core` ships platform-specific optional binaries
  through the lockfile; a checkout installs the platform package (51 packages,
  ~48 MB here). `npm ci --ignore-scripts --no-audit --no-fund` was used and no
  lifecycle script execution is needed.
- **Scope of the check:** the gate verifies the module import graph and
  package-relative paths, not runtime behavior, data flow or value purity
  (existing regex purity tests remain). Baseline exceptions are module-level
  allowlists for the named edges; they are explicit and removal-noted, not a
  global warning downgrade. A new module or a new edge in those modules still
  fails.
- **Not verified here:** GitHub Actions execution of the updated workflow and a
  release tag (none was created); local CI-equivalent commands and the
  clean-copy run are the evidence.
