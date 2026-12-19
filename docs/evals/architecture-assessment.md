# Architecture assessment evidence (SPEC-0196)

Model-free evidence for the read-only `V2.28.0` engineering assessment,
quality-attribute scenarios and readiness matrix (`SPEC-0196`, issue #112;
depends `SPEC-0192`–`SPEC-0195`). This slice creates only three documentation
files and updates `docs/architecture.md` (related-record/status link) and the
governing spec Results/status. It changes **no** production source, test,
dependency, lockfile, schema, contract, CLI, activation, policy, diagram,
registry, skill or historical evidence. No paid/model/network/behavioural draw,
tag, push, global mutation or ledger/README edit occurred.

## Subject, host and tools

- **Subject commit:** `1430e919de23618245bca05261876fa261c52c21`
  (`2026-12-19T17:14:47-03:00`, `chore(specs): record SPEC-0195 task and
  metrics`), branch
  `pdlc/SPEC-0196-architecture-engineering-assessment-quality-attributes-and-staged-roadmap`,
  base `main` with `SPEC-0192`–`SPEC-0195` merged. Measurements ran before
  these docs were edited; the frozen subject for all file/line/graph/output
  measurements was `1430e91`. The code is the `SPEC-0195` code from `785b7c2`
  (`6cc2440..HEAD` also contains only the SPEC-0195 spec/run-record update).
- **Host:** `Ricardos-MacBook-Pro.local`, macOS `27.2.1` (`BuildVersion
  26B131`), Darwin `27.2.0` arm64, Apple M4 Max, 14 logical CPUs,
  `38654705664` bytes memory.
- **Runtime/package:** Node `v24.22.3`, npm `11.19.1`, Git `2.56.1`, package
  `agent-skills@1.0.0`, `"type": "module"`, `engines.node >=24`.
- **Tools:** `typescript@7.0.2`, `@types/node@24.19.5`,
  `dependency-cruiser@18.9.1`, `@swc/core@1.16.31` (development),
  `commander@15.1.0` (the one runtime dependency). Python `3.15` is invoked
  only by the existing JS/Python sensor-parity check.
- **Local setup:** the fresh worktree had no `node_modules`, so
  `npm ci --offline --ignore-scripts --no-audit --no-fund` was run once
  (added 51 packages in 366 ms from the local offline cache; lockfile
  unchanged; gitignored `node_modules`; no network call). A first attempt to
  run the full lib suite before install failed on the archive tests because
  `node_modules/commander` was absent (`scripts/lib/release-archive.test.mjs:49,62`
  calls `writeRuntimeCheckout(REPO, ...)` and requires the installed Commander
  closure); after offline install the full suite passed. This also makes the
  "selftest stays dependency-free" wording in ADR-0008/CONTRIBUTING/migration
  rules stale; package `selftest` already includes Python sensor parity, and
  pipeline `selftest` only adds local-store `check-evidence`. This is local dependency setup,
  not a tracked change.
- **Measurement date:** 2026-12-19.

## Exact commands and observed results

All commands run from the worktree root.

### Inventory and graph

| Command | Observed result |
| --- | --- |
| `git rev-parse HEAD` | `1430e919de23618245bca05261876fa261c52c21` |
| `git status --short` (before edits) | empty |
| `git ls-files \| wc -l` | `2451` |
| `rg --files src -g '*.ts' \| LC_ALL=C sort` | 15 files: 3 evidence, 1 exploration, 6 profiles, 4 `src/cli`, 1 kernel; listed in the assessment |
| `find bin -maxdepth 1 -type f -name '*.mjs' \| wc -l` | `1` |
| `find scripts -maxdepth 1 -type f -name '*.mjs' ! -name '*.test.mjs' \| wc -l` | `48` |
| `find scripts/lib -maxdepth 1 -type f -name '*.mjs' ! -name '*.test.mjs' \| wc -l` | `35` |
| `find scripts/lib/evals -maxdepth 1 -type f -name '*.mjs' ! -name '*.test.mjs' \| wc -l` | `24` |
| `find scripts/lib -maxdepth 1 -type f -name '*.test.mjs' \| wc -l` | `48` |
| `find scripts/lib/evals -maxdepth 1 -type f -name '*.test.mjs' \| wc -l` | `26` |
| `find skills/bootstrap-project-harness/scripts -maxdepth 1 -type f -name '*.test.mjs' \| wc -l` | `9` |
| `find scripts skills -type f -name '*.test.mjs'` outside those globs | 2: `scripts/check-staleness.test.mjs`, `skills/rust-luminary/scripts/scan.test.mjs` |
| `git ls-files '*.test.mjs' \| wc -l` | `87` (85 repository test modules + 2 frozen fixture `.test.mjs` under `evals/`); 85 not under `evals/` |
| `rg --files src -g '*.test.ts'` | 0 discoverable typed tests |
| `find evals -type f \| wc -l` | `514` (17 `cases.md` + 493 fixture files + 4 workspace/baseline inputs: `evals/corpus-baseline.json` and three files under `evals/rust-luminary/workspaces/above-root-embed/`) |
| `git ls-files runs \| wc -l` | `241` |
| `find docs/evals -type f \| wc -l` / `-name '*.md'` | `184` / `156` |
| `find docs/specs -type f -name '*.md' \| wc -l` | `196` |
| `find docs/decisions -type f -name '*.md' \| wc -l` | `12` (11 ADRs + README) |
| `find contracts -path '*/fixtures/*' -type f \| wc -l` | `22` |
| `find scripts/lib/fixtures -type f \| wc -l` | `9` |
| `find skills -path '*/scripts/*' -type f \| wc -l` | `33` (10 test `.mjs`, 6 fixture JSON, 7 non-test `.mjs`, 10 Python) |
| `find skills -maxdepth 2 -name SKILL.md \| wc -l` | `18` |
| `find skills/bootstrap-project-harness/templates -type f \| wc -l` | `46` |
| `node -e 'import("./.dependency-cruiser.mjs").then(...)'` | `rules 10`: `kernel-purity`, `kernel-inward-only`, `cli-library-confinement`, `no-circular`, `domain-no-eval-lab`, `debt-eval-economics-lab`, `debt-review-enforcement-e3-verdict`, `skill-scripts-self-contained`, `repo-runtime-no-skills`, `debt-implementation-receipt-bootstrap-operational` (all `error`) |
| `npm run --silent boundaries` | `✔ no dependency violations found (139 modules, 412 dependencies cruised)`, exit 0 |
| `npx depcruise --config .dependency-cruiser.mjs --output-type json src scripts bin skills/*/scripts` + node summary | 139 modules / 412 dependencies; 130 repository production modules (1 kernel + 10 capabilities + 4 cli + 1 bin + 48 top scripts + 35 lib + 24 evals + 7 skill `.mjs`) + 8 Node builtins + 1 `../../../node_modules/commander/index.js`; 0 cycle modules; 0 rule hits; Commander edges only `src/cli/main.ts → commander` and `src/cli/errors.ts → commander`; 4 debt edges exactly as declared |
| `node -e` lock summary | lockfileVersion 3; `node_modules/commander` version `15.1.0`, license `MIT`, `dev` absent; 81 entries excluding root, 32 optional |
| `sha256sum` key files | `cli-contract-v1.json` `1d48e35c…`; `activation.ts` `6e84c8b9…`; `activation-io.mjs` `2fd814ee…`; `activation-characterization.json` `c44c5eda…`; `activation-characterization.test.mjs` `7dea468d…`; `package-lock.json` `2ae60e7b…` |
| `wc -l` key files | `bin/peritia.mjs` 1,058 (55,905 bytes); `activation.ts` 3,561 (128,035 bytes); `activation-io.mjs` 3,874 (132,460 bytes); `activation.test.mjs` 4,992; `activation-characterization.test.mjs` 1,246 (49,986 bytes); activation fixture 7,372 lines (256,336 bytes); CLI contract fixture 3,688 lines (134,234 bytes); `src/cli/*.ts` 510 lines total (17,511 bytes) |
| `rg -c` CLI counts | `^const [A-Z0-9_]+_HELP = \`` 39; `^const [A-Z0-9_]+_SCRIPT ` 21; `await forward\\(` 14; `hasOwn\\(` 6 |
| Duplication/analysis greps | `rg -l "createHash\\(" src scripts --glob '!**/*.test.mjs' --glob '!**/fixtures/**'` → 35 files; `rg -l "parseArgs\\("` same scope → 27 files; local canonical/digest definitions listed in the assessment |
| History | `git rev-list --count HEAD` → 1314; `git log text -120` changed-file frequency and `git log --follow` key-file touch counts recorded in the assessment |

### Declared gates and model-free suites

| Command | Observed result |
| --- | --- |
| `npm run --silent typecheck` (`tsc --noEmit`, local pinned 7.0.2) | exit 0 with empty stdout/stderr (no diagnostics observed; the catalog describes expected clean output as "No errors found on a clean tree", not this command's stdout) |
| `npm run --silent boundaries` | exit 0, 139 modules / 412 dependencies, 0 violations |
| `node --test scripts/lib/*.test.mjs` | exit 0 — `tests 648`, `pass 648`, `fail 0`; `duration_ms 78216.07125` (first measurement run) and `77097.983292` (post-edit rerun), 48 test files; single-run observations, not a benchmark |
| `node --test scripts/lib/evals/*.test.mjs` | exit 0 — `tests 575`, `pass 575`, `fail 0`; `duration_ms 8612.134625` and `8605.76475` |
| `node --test skills/bootstrap-project-harness/scripts/*.test.mjs` | exit 0 — `tests 90`, `pass 90`, `fail 0`; `duration_ms 1236.88325` and `1171.111834` |
| `node scripts/check-sensor-parity.mjs` | exit 0 — `python 3.15 (python3)`, `ok clean (exit 0)`, `ok mixed (exit 1)`, `2/2 fixtures in parity` |
| `node scripts/check-docs-assurance.mjs` | exit 0 — `ok docs assurance — 6 documents, 2 SVG diagrams, 4 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings` |
| `node scripts/check-capability-transparency.mjs` | exit 0 — `ok capability transparency — 6 documents checked` |
| `node scripts/check-catalog.mjs` | exit 0 — `ok check catalog — 15 checks, 4 profiles, 7 intentional differences; 0 errors, 0 warnings` |
| `node scripts/check-evidence.mjs` (local-only; catalog profiles `full`/`hook`, skipped in `ci`; missing local store warns locally and is fatal with `--strict`) | exit 0 — `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs` |
| `node scripts/validate-skills.mjs --root skills` | exit 0 — `Scanned 18 SKILL.md across 1 roots.` `All clear.` |
| `node scripts/eval.mjs check --root skills` | exit 0 — `Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged.` `No findings.` (pre-existing unverified-target warnings on stderr) |
| `node --test scripts/lib/evals/speccheck.test.mjs scripts/lib/kernel-contracts.test.mjs` | exit 0 — 34 tests, 34 pass, 0 fail |

The full lib run also covers `scripts/lib/activation.test.mjs` (48 tests),
`activation-characterization.test.mjs` (8), `first-run.test.mjs`,
`cli.test.mjs` (32), `cli-contract.test.mjs` (9), `cli-pilot.test.mjs` (6),
`release-archive.test.mjs` (15), `consumer-smoke.test.mjs` (5),
`quality-baselines.test.mjs`, `typescript-migration-rules.test.mjs` and the
evidence/review contract suites; per-file counts were not all re-run
separately in this slice.

### Fresh startup measurement

A temporary Node 24 inline script (not committed, no new file/dependency) ran
`spawnSync(process.execPath, ["bin/peritia.mjs", ...args])` with no shell,
7 samples per scenario, fresh isolated `HOME`/`XDG_CONFIG_HOME`/`XDG_DATA_HOME`/
`XDG_CACHE_HOME`/`TMPDIR`/`TMP`/`TEMP` per sample, `NO_COLOR=1`, `LC_ALL=C`,
`LANG=C`, `TZ=UTC`, and `OPENCODE*`/`AI_AGENT`/`NODE_OPTIONS`/`NODE_PATH`
cleared; timing used `performance.now()` around the child and the temp root was
removed in `finally`. Summary uses linear-interpolation-R7; no threshold is
claimed.

| Scenario | Exit | Raw samples (ms) | min | p50 | p95 | max | mean |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| `--help` | 0 | 26.848, 27.411, 27.567, 28.172, 28.302, 28.878, 45.013 | 26.848 | 28.172 | 40.172 | 45.013 | 30.313 |
| `--version` | 0 | 24.567, 24.978, 25.345, 25.699, 25.945, 27.196, 53.283 | 24.567 | 25.699 | 45.457 | 53.283 | 29.573 |
| `capability --help` | 0 | 59.907, 60.953, 61.585, 61.854, 61.950, 63.547, 88.581 | 59.907 | 61.854 | 81.071 | 88.581 | 65.482 |
| `capability show` (invalid) | 2 | 61.372, 63.347, 63.412, 63.447, 63.636, 84.077, 109.828 | 61.372 | 63.447 | 102.103 | 109.828 | 72.731 |

Aligned prior `SPEC-0195` rows (`docs/evals/cli-commander-pilot.md:161-165`)
are: static root help `--help` p50 25.377 ms; pilot `capability --help` p50
59.661 ms; pilot invalid `capability show` p50 60.019 ms; the pilot evidence
has **no** `--version` row (n/a). The pre-change base `6cc2440` capability rows
(p50 25.974 ms help, 28.3 ms invalid) were measured on pre-pilot static code
and are not code-equivalent comparisons. Fresh root help 28.172, pilot-aligned
capability help 61.854 and invalid capability 63.447 are single-host samples;
differences are host noise, not a regression or speedup claim.

### Fresh archive and consumer smoke

```sh
# temp directory removed afterwards
node scripts/release-archive.mjs build --tag v1.0.0 \
  --source-commit 1430e919de23618245bca05261876fa261c52c21 \
  --out "$TMP/a.tar.gz" --notes "$TMP/notes.md" --json
node scripts/release-archive.mjs build --tag v1.0.0 \
  --source-commit 1430e919de23618245bca05261876fa261c52c21 \
  --out "$TMP/b.tar.gz" --notes "$TMP/notes.md" --json
node scripts/release-archive.mjs verify --archive "$TMP/a.tar.gz" \
  --checksum "$TMP/a.tar.gz.sha256" --json
node scripts/check-consumer-smoke.mjs --json
```

Observed: both builds exit 0 with **633,092 bytes**, **232 manifest entries**,
SHA-256 `8a0bff374fdc4d21be8e20e455c6689767e785729eb641531c74a98c07fc6982`
(byte-identical `true`); verify exit 0 with `entryCount: 232`, `findings: []`;
consumer smoke exit 0, `ok: true`, 17 checks
(`archive-verified`, `archive-extracted-safely`,
`archive:allowlisted-runtime-dependency-closure`,
`archive:peritia-version-and-help`, `archive:capability-read-only`,
`archive:init-doctor-plan-apply-rollback`,
`fresh-checkout:staged-runtime-dependency-closure`,
`fresh-checkout:peritia-version-and-help`,
`fresh-checkout:capability-read-only`,
`fresh-checkout:init-doctor-plan-apply-rollback`,
`archive:standalone-skill-copy`, `archive:copy-consumption`,
`archive:symlink-consumption`, `archive:skill-symlink-consumption`,
`upgrade:switch-to-newer-and-rollback`, `format:unsupported-version-refusal`,
`security:isolated-home-unchanged`), `findings: []`,
`isolatedHomeUnchanged: true`, `cleaned: true`, extracted archive SHA-256
`9f83433b80d33985827c825be0094cd2e9aafc05c1aadeb5dc459ae9b2d508ae`.
`SPEC-0195` recorded 633,078 bytes / same manifest entry count / SHA-256
`9f83433b…` at its base/worktree; archive compressed bytes depend on
manifest/source metadata and gzip/Node environment and are not frozen as a
cross-base/cross-platform constant.

### Documentation drift and reconciliation checks

```sh
rg -n "zero runtime|zero-runtime|zero dependencies|9 baseline rules|9 strict|11 maintained|future CLI-only|review-checked until" \
  docs/README.md README.md CONTRIBUTING.md AGENTS.md docs/architecture.md \
  docs/analysis/architecture/typescript-migration-rules.md \
  docs/evals/security-baseline.md
rg -n "dependency-free|selftest stays" docs/decisions/ADR-0008-narrow-pure-kernel.md \
  CONTRIBUTING.md docs/analysis/architecture/typescript-migration-rules.md \
  scripts/lib/check-catalog.mjs docs/pipeline.md package.json
rg -n "commander|cli-library-confinement|typescript|test" .dependency-cruiser.mjs package.json CONTRIBUTING.md AGENTS.md
nl -ba docs/architecture.md | sed -n '339,411p'
nl -ba docs/analysis/architecture/typescript-migration-rules.md | sed -n '15,30p;75,90p;139,150p;205,215p;238,265p;345,368p'
```

Observed findings recorded in the assessment (not edited here):
`docs/analysis/architecture/typescript-migration-rules.md:208,240-242,360-365`
stale current-state wording (zero runtime deps, 9 rules, future confinement) and
snapshot counts (`:44-63,78-86,139-148`); `CONTRIBUTING.md:236-237` stale
confinement wording; `docs/evals/security-baseline.md:128,155` and
`docs/analysis/architecture/schema-tooling-spike.md:29,364,399,413` historical
zero-runtime snapshots (provenance-exempt); `typescript-migration-rules.md:233`,
`ADR-0008:67`, `CONTRIBUTING.md:888-889` and `scripts/lib/check-catalog.mjs:33`
state stale dependency-free `selftest`/hook wording while package `selftest`
includes `scripts/lib/release-archive.test.mjs` requiring the installed
Commander closure (`:49,62`) and Python sensor parity; pipeline `selftest`
only adds local-store `check-evidence` (`docs/pipeline.md:11,66-69`);
`docs/architecture.md:87` D3 typed capability example list omits
`src/capabilities/evidence/{context,store}.ts`, and
`docs/architecture.md:387-411` Related records omits `ADR-0009`.
`docs/README.md` was checked and contains no old zero-runtime-dependency claim;
it still says latest closed horizon is `V2.27.0` and `V2.28.0` is active, which
is closure bookkeeping deferred to a human gate and was not edited.
`check-evidence` is declared local-only in the catalog (profiles `full`/`hook`,
skip rule for `ci`, intentional difference `check-evidence-local-only`); CI
does not run it, so a missing local store warning is local-only and never a CI
observation. `node scripts/lib/release-archive.test.mjs` requires installed
Commander via `writeRuntimeCheckout(REPO, ...)` (`:49,62`); `tsc --noEmit`
exits 0 with empty stdout/stderr on the observed clean tree (the catalog's
"No errors found on a clean tree" is descriptive prose, not command output).

## Read-only scope confirmation

Only the five declared files are modified by this spec:

```text
docs/analysis/architecture/engineering-assessment.md
docs/analysis/architecture/quality-attributes-and-readiness.md
docs/evals/architecture-assessment.md
docs/architecture.md
docs/specs/active/SPEC-0196-architecture-engineering-assessment-quality-attributes-and-staged-roadmap.md
```

No files under `src/`, `scripts/`, `bin/`, `skills/`, `contracts/`, `evals/`,
`runs/`, `backlog/`, `docs/specs/` (other than this spec), `docs/decisions/`,
`docs/diagrams/`, `.github/`, `.githooks/` or `package*.json`/`tsconfig.json`/
`.dependency-cruiser.mjs` were changed. No dependency, tool, runner,
framework, dashboard, global metric/store, schema, CLI, activation, contract,
policy, agent, diagram or registry edit was made. No `docs/README.md` edit,
historical rewrite, tag, push, paid/model/network/research draw or global/real
project mutation occurred. The only untracked local artifact was the gitignored
`node_modules/` installed from the local offline cache for the model-free
gates; it is not committed. All temporary measurement/fixture directories were
removed.

## Unverified and external limits

- **Single host/platform:** every measurement is macOS 27.2.1 arm64 / Apple M4
  Max / Node `v24.22.3`; no Linux local run, no Windows run (Windows is
  explicitly unsupported/unclaimed), no CI runner timing or live GitHub
  Actions run observed in this slice. Linux CI is static `ubuntu-24.04`/Node 24
  configuration only.
- **No paid/model/network/external evidence:** no behavioural/model/provider
  draw, network research, registry lookup, external consumer/human trial or
  #102 outcome measurement was executed. Existing behavioural matrices and run
  dirs are historical provenance, not current outcome claims.
- **No live release/admin evidence:** no tag, draft upload, published GitHub
  release, registry/npm/installer artifact or GitHub admin setting (branch
  protection/rulesets/secrets) was created or verified. The release workflow
  was inspected statically only.
- **No security-scan claim:** dependency pin/license/integrity/archive-closure
  metadata checks are not an advisory scanner/SBOM/CodeQL/Dependabot/secret
  scan or clean bill of health; archive checksum/manifest integrity is not
  signing/PKI/attestation.
- **No semantic/coverage proof:** no cyclomatic-complexity analyzer, semantic
  SOLID review tool, coverage floor or mutation tool was run; docs-assurance
  covers 6 canonical documents, not historical specs/evals; import-graph rules
  do not prove runtime value purity or review-only conventions.
- **Activation durability limits:** no power-loss/filesystem-crash simulation,
  no forced unsupported parent-fsync result on this host, no hostile same-user
  final-TOCTOU proof, no NFS/cross-host/distributed lock test.
- **Measurement limits:** startup samples are 7 per scenario on one host with
  no threshold; suite durations are single local observations; prior
  `quality-baselines` (subject `846ddb3`) is prior-subject evidence and
  `cli-commander-pilot`'s pilot rows are code-equivalent implementation evidence
  (its pre-change base `6cc2440` rows are pre-pilot code), not current-subject
  guarantees; memory peak, incremental verification and subprocess
  timeout/output caps remain unmeasured.
- **Historical docs:** stale wording in historical/analysis pages was reported
  as findings and deliberately not rewritten.

## Evidence links

- [`docs/analysis/architecture/engineering-assessment.md`](../analysis/architecture/engineering-assessment.md)
  — assessment, classification, debt register and staged roadmap.
- [`docs/analysis/architecture/quality-attributes-and-readiness.md`](../analysis/architecture/quality-attributes-and-readiness.md)
  — quality scenarios and readiness matrix.
- [`docs/architecture.md`](../architecture.md) — normative rules and the minimal
  related-record/status link.
- [`docs/evals/quality-baselines.md`](quality-baselines.md),
  [`docs/analysis/quality/quality-attribute-baselines.md`](../analysis/quality/quality-attribute-baselines.md)
  — existing #116 protocol/baseline (frozen subject `846ddb3`, not readiness).
- [`docs/evals/activation-characterization.md`](activation-characterization.md),
  [`docs/analysis/architecture/activation-characterization.md`](../analysis/architecture/activation-characterization.md)
  — activation oracle and prior measurements.
- [`docs/evals/cli-contract-inventory.md`](cli-contract-inventory.md),
  [`docs/analysis/architecture/cli-contract-inventory.md`](../analysis/architecture/cli-contract-inventory.md),
  [`docs/evals/cli-commander-pilot.md`](cli-commander-pilot.md) — frozen CLI
  contract, Commander pilot, archive and prior measurements.
- [`docs/evals/typescript-migration-rules.md`](typescript-migration-rules.md),
  [`docs/analysis/architecture/typescript-migration-rules.md`](../analysis/architecture/typescript-migration-rules.md)
  — TypeScript baseline/rules.
- [`docs/evals/architecture-core.md`](architecture-core.md),
  [`architecture-boundaries.md`](architecture-boundaries.md),
  [`architecture-tooling.md`](architecture-tooling.md),
  [`architecture-kernel.md`](architecture-kernel.md),
  [`architecture-assurance.md`](architecture-assurance.md) — prior architecture
  evidence.
- [`docs/security/threat-model.md`](../security/threat-model.md) and
  [`SECURITY.md`](../../SECURITY.md) — threat model/supply-chain limits.

## Final verification record

After the single local commit, `node scripts/spec-check.mjs --spec
docs/specs/active/SPEC-0196-architecture-engineering-assessment-quality-attributes-and-staged-roadmap.md
--base HEAD~1` exited 0:
`ok /Users/wendell/code/personal/public/peritia/.lane/trees/SPEC-0196-architecture-engineering-assessment-quality-attributes-and-staged-roadmap/docs/specs/active/SPEC-0196-architecture-engineering-assessment-quality-attributes-and-staged-roadmap.md — contract holds`.
`git diff --name-only HEAD~1` listed exactly the five declared files above;
the normal pre-commit hook ran (it executes validate-skills, boundaries,
eval check, eval-harness/lib/bootstrap tests, sensor parity and check-evidence)
and passed; the worktree was clean after the commit. No push or tag was made.
