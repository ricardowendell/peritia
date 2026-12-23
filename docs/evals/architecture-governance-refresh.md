# Architecture governance refresh — model-free evidence (`SPEC-0227`)

Status: **model-free, read-only evidence** for `SPEC-0227` (`V2.33.0` Phase 1B,
issues `#106`/`#121`, `TASK-203` and `TASK-204`; verifies `TASK-202` delivery
by `SPEC-0198`/`SPEC-0199`). Analysis pages:

- [`docs/analysis/architecture/typescript-target-proposal.md`](../analysis/architecture/typescript-target-proposal.md)
- [`docs/analysis/architecture/ddd-ownership-interfaces-reconciliation.md`](../analysis/architecture/ddd-ownership-interfaces-reconciliation.md)

No model call, network call, paid draw, production code/schema/contract/fixture
change, dependency/package/lockfile/CI/policy/authority change, ADR status/
glossary/diagram edit, historical rewrite or APSD repository change was made.
Only the four declared files changed. All inspection and counts below are
static repository inspection at the pinned base commit on one macOS host; they
prove no runtime behavior change and claim no performance/security improvement.

## Pinned inputs, host and tool versions

| Item | Observed value |
| --- | --- |
| Worktree branch | `pdlc/SPEC-0227-adr-0007-evolution-ddd-reconciliation-and-activation-gate` |
| Pinned base commit (`git rev-parse HEAD`) | `2fa90983b5fa5354de8c771c60b23fb42f3d5e3c` (`2fa9098`) |
| Host / platform | Darwin `27.2.0` arm64 (single macOS host) |
| Node / npm / Git | Node `v24.22.3`, npm `11.19.1`, Git `2.56.1` |
| Pinned dev tooling (from `package.json`) | `typescript@7.0.2`, `@types/node@24.19.5`, `dependency-cruiser@18.9.1`, `@swc/core@1.16.31`, `fast-check@5.0.1`, `oxlint@1.98.0`, `oxlint-tsgolint@7.1.2000`, `@stryker-mutator/core@10.2.0` |
| Runtime dependency (from `package.json`) | `commander@15.1.0` (only) |
| `node_modules` | absent at start; provisioned locally/offline for the declared selftest with `npm ci --ignore-scripts --no-audit --no-fund --offline --silent` (exit 0; ignored by `.gitignore`; `package.json`/`package-lock.json` unchanged) |
| Phase 1A cross-reference | [`docs/analysis/architecture/contract-semantic-refresh.md`](../analysis/architecture/contract-semantic-refresh.md) and [`docs/evals/contract-semantic-refresh.md`](contract-semantic-refresh.md); non-preempting proposal, same deferral list (§ below) |

## Exact read-only commands and observed results

Run from the worktree root with `LC_ALL=C`, `TZ=UTC`. These are static
inspection/count/check commands; none writes repository state. The only
write-like setup was the ignored offline `node_modules` provisioning noted
above.

### Revision, host and tool baseline

```sh
git rev-parse HEAD
# 2fa90983b5fa5354de8c771c60b23fb42f3d5e3c
git status --short
# (empty at start)
node --version      # v24.22.3
npm --version       # 11.19.1
git --version       # git version 2.56.1
uname -srm          # Darwin 27.2.0 arm64
```

### Repository, TypeScript, legacy, test and fixture counts

```sh
git ls-files | wc -l                                        # 2698 tracked files
git ls-files 'src/**/*.ts' | wc -l                          # 54
git ls-files 'src/**/*.ts' | grep -v '\.test\.ts$' | wc -l  # 52 non-test TS modules
git ls-files '*.ts' | wc -l                                 # 68 total tracked .ts (54 src + 14 outside)
git ls-files '*.test.mjs' | wc -l                           # 108 (106 wired + 2 frozen fixture copies)
find scripts -maxdepth 1 -type f -name '*.mjs' ! -name '*.test.mjs' | wc -l       # 53
find scripts/lib -maxdepth 1 -type f -name '*.mjs' ! -name '*.test.mjs' | wc -l  # 39
find scripts/lib/evals -maxdepth 1 -type f -name '*.mjs' ! -name '*.test.mjs' | wc -l # 24
# legacy production .mjs total = 53 + 39 + 24 + 1 bin/peritia.mjs = 117
ls scripts/lib/*.test.mjs | wc -l                            # 69
ls scripts/lib/evals/*.test.mjs | wc -l                      # 26
ls skills/bootstrap-project-harness/scripts/*.test.mjs | wc -l # 9
test -f scripts/check-staleness.test.mjs && echo 1 || echo 0  # 1
test -f skills/rust-luminary/scripts/scan.test.mjs && echo 1 || echo 0 # 1
# wired .test.mjs = 69 + 26 + 9 + 1 + 1 = 106; wired with 2 src .test.ts = 108
git ls-files 'src/**/*.test.ts'                              # context-decomposition.test.ts, markdown.test.ts (2)
git ls-files '*.test.ts' | wc -l                             # 4 (2 src + 2 frozen fixture)
git ls-files 'evals/**/*.test.*' | wc -l                     # 14 (2 .test.mjs + 2 .test.ts + 10 .test.js fixtures)
git ls-files 'evals/**/*.ts' | wc -l                         # 13 frozen fixture .ts
find skills -maxdepth 1 -mindepth 1 -type d | wc -l          # 18 skill directories
find skills -name SKILL.md | wc -l                           # 18
find skills -path '*/scripts/*' -type f | wc -l              # 33 skill script files
find skills -path '*/scripts/*.mjs' ! -name '*.test.mjs' | wc -l # 7 non-test .mjs helpers
find skills -path '*/scripts/*.test.mjs' | wc -l             # 10
find skills -path '*/scripts/*.py' | wc -l                   # 10 Python helpers
find skills/bootstrap-project-harness/templates -type f | wc -l # 46
git ls-files contracts | wc -l                               # 50
git ls-files contracts/evidence/fixtures | wc -l             # 11
git ls-files contracts/review/fixtures | wc -l               # 13
git ls-files contracts | grep '/fixtures/' | wc -l           # 24
git ls-files scripts/lib/fixtures | wc -l                    # 13
git ls-files skills/bootstrap-project-harness/scripts/fixtures | wc -l # 6
find evals -type f | wc -l                                   # 514 (17 cases.md + 493 fixtures + 4 inputs)
find evals -maxdepth 2 -name cases.md | wc -l                # 17
find evals -path '*/fixtures/*' -type f | wc -l              # 493
find docs/evals -maxdepth 1 -type f | wc -l                  # 115 (113 md + 2 JSON)
find docs/evals -maxdepth 1 -type f -name '*.md' | wc -l     # 113
find docs/evals/experiments -type f | wc -l                  # 97; tracked docs/evals total 212
git ls-files docs/evals | wc -l                              # 212
find docs/analysis -type f | wc -l                           # 481
ls docs/specs/active/*.md | wc -l                            # 112 active specs
ls docs/prompts/*.prompt.md | wc -l                          # 87 prompts
ls docs/decisions/*.md | wc -l                               # 16 (15 ADRs + README)
grep -c '^\*\*.*\*\*:$' docs/glossary.md                     # 58 accepted glossary entries
find runs -maxdepth 1 -type f | wc -l                        # 75
find runs -maxdepth 1 -name '*.json' | wc -l                 # 74
find runs/metrics -name '*.json' | wc -l                     # 198; tracked runs total 273
wc -l bin/peritia.mjs scripts/lib/activation-io.mjs src/capabilities/profiles/activation.ts
# 942 bin/peritia.mjs, 28 activation-io.mjs, 178 activation.ts
wc -l src/capabilities/profiles/model.ts src/capabilities/profiles/resolver.ts \
  src/capabilities/profiles/builtins.ts src/capabilities/profiles/discovery.ts \
  src/capabilities/profiles/first-run.ts src/capabilities/profiles/activation.ts
# 419 model.ts, 960 resolver.ts, 36 builtins.ts, 927 discovery.ts, 603 first-run.ts, 178 activation.ts
ls src/adapters/activation/*.ts | wc -l                      # 6
find src/adapters/evidence -maxdepth 1 -name '*.ts' | wc -l  # 4
find src/capabilities/profiles/activation -type f -name '*.ts' | wc -l # 10 pure modules
```

Direct consumptions observed with read-only searches/counts:

```sh
# 23 production .mjs reference a .ts module (static import/export or the bin lazy import):
rg -l "(?:from|import)\s*\(?['\"][^'\"]+\.ts['\"]" scripts bin \
  --glob '!**/*.test.mjs' --glob '!**/fixtures/**' | wc -l   # 23
# 33 .test.mjs reference a .ts module:
rg -l "\.ts['\"]" scripts/lib/*.test.mjs scripts/lib/evals/*.test.mjs | wc -l # 33
# 27 non-test src .ts have no direct production .mjs reference (reached via barrels/internal imports/tests):
# (counted by read-only Node scan of git ls-files; list in typescript-target-proposal.md §5)
```

### Dependency, boundary and type facts

```sh
npm run --silent boundaries
# ✔ no dependency violations found (185 modules, 594 dependencies cruised)
# 185 = 176 repo production modules (1 kernel + 35 capabilities + 10 adapters + 6 CLI
#       + 1 bin + 53 top scripts + 39 scripts/lib + 24 eval lab + 7 skill .mjs)
#       + 9 external/built-in nodes (crypto, fs, os, path, url, child_process, zlib, sqlite, commander)
npm run --silent typecheck
# exit 0 — no output (clean)
npm run --silent lint:code
# ok code lint — 85 findings across 54 files match 85 explicit baseline entries; 0 new, 0 stale
npm run --silent security:deps
# ok dependency baseline — package agent-skills@1.1.0-preview.1; lockfileVersion 3;
# 1 runtime package; 296 dev-only; 297 non-root entries; 1 install-script entry (@swc/core); 0 errors
```

`.dependency-cruiser.mjs` inspected directly: **13 strict `severity: "error"`
rules** (10 general: `kernel-purity`, `kernel-inward-only`, `capability-purity`,
`adapter-purity`, `evidence-git-observation-effects`,
`cli-library-confinement`, `no-circular`, `domain-no-eval-lab`,
`skill-scripts-self-contained`, `repo-runtime-no-skills`; plus 3 debt allowlists
`debt-eval-economics-lab`, `debt-review-enforcement-e3-verdict`,
`debt-implementation-receipt-bootstrap-operational`) and **4 explicit debt edges
across 3 modules**. `tsconfig.json` include is `["src/**/*.ts"]`; no build
script/bundler; `package.json` `engines.node >=24`, `"type": "module"`, one
runtime dependency `commander@15.1.0`, pinned dev tooling as above.

### Declared gates and additional read-only checks

```sh
node scripts/check-docs-assurance.mjs
# ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks,
# 3 external links advisory (not fetched); 0 errors, 0 warnings   [exit 0]

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b;
# store /Users/wendell/.local/share/opencode/evals/runs   [exit 0]

node scripts/spec-contract.mjs --spec docs/specs/active/SPEC-0227-adr-0007-evolution-ddd-reconciliation-and-activation-gate.md
# initial ready state: digest sha256:716de2c43d3b2e5a8ef1d25e754632ffb9af2018e9ad7a1e22377dd7ab6bdbd9;
# criteria 6, obligations 19, questions 0, accepted risks 0; SpecReadiness READY; no findings
# final after Results/status update:
# status: implemented | profile: feature | digest: sha256:db6561d88266faf6eeacf322467d1a836f17bc5fad340c59f3614a22b086df3c
# criteria: 6 | obligations: 19 | questions: 0 | accepted risks: 0
# SpecReadiness SPEC-0227: READY | no findings   [exit 0]

npm run --silent selftest
# exit 0
#   eval check: Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged. No findings.
#   scripts/lib/evals/*.test.mjs: tests 575, pass 575, fail 0
#   scripts/lib/*.test.mjs: tests 811, pass 811, fail 0
#   skills/bootstrap-project-harness/scripts/*.test.mjs: tests 90, pass 90, fail 0
#   scripts/check-staleness.test.mjs: tests 7, pass 7, fail 0
#   skills/rust-luminary/scripts/scan.test.mjs: tests 4, pass 4, fail 0
#   src/**/*.test.ts: tests 11, pass 11, fail 0
#   sensor parity: 2/2 fixtures in parity (python 3.15 (python3))
#   total passed = 575 + 811 + 90 + 7 + 4 + 11 = 1498, 0 fail

node scripts/check-catalog.mjs
# ok check catalog — 20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings

node scripts/check-capability-transparency.mjs
# ok capability transparency — 6 documents checked

node scripts/validate-skills.mjs --root skills
# Scanned 18 SKILL.md across 1 roots. All clear.

node scripts/eval.mjs check --root skills
# parsed 137 cases (135 runnable, 2 manual), 135 fixtures staged, no findings; unverified-target warnings printed (exit 0)

# focused activation / migration checks (each exit 0):
node --test scripts/lib/activation-domain-decomposition.test.mjs   # 4 tests, 4 pass, 0 fail
node --test scripts/lib/activation-characterization.test.mjs      # 8 tests, 8 pass, 0 fail
node --test scripts/lib/activation-adapter-parity.test.mjs        # 8 tests, 8 pass, 0 fail
node --test scripts/lib/activation.test.mjs                       # 48 tests, 48 pass, 0 fail
node --test scripts/lib/typescript-migration-rules.test.mjs       # 8 tests, 8 pass, 0 fail
node --test scripts/lib/first-run.test.mjs scripts/lib/cli.test.mjs scripts/lib/release-archive.test.mjs
# 64 tests, 64 pass, 0 fail

git diff --check
# exit 0 — no output (before commit)
```

Post-commit verification (local worktree-branch commits; no push):

```sh
git diff --name-only 2fa9098..HEAD
# docs/analysis/architecture/ddd-ownership-interfaces-reconciliation.md
# docs/analysis/architecture/typescript-target-proposal.md
# docs/evals/architecture-governance-refresh.md
# docs/specs/active/SPEC-0227-adr-0007-evolution-ddd-reconciliation-and-activation-gate.md
node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0227-adr-0007-evolution-ddd-reconciliation-and-activation-gate.md --base 2fa9098
# ok /Users/wendell/code/personal/public/peritia/.lane/trees/SPEC-0227-adr-0007-evolution-ddd-reconciliation-and-activation-gate/docs/specs/active/SPEC-0227-adr-0007-evolution-ddd-reconciliation-and-activation-gate.md — contract holds
# exit 0
git status --short
# (empty; only the four declared files changed)
```

Among the 7 canonical `SCOPED_DOCS` (`scripts/lib/docs-assurance.mjs:19-27`),
`docs/analysis/profiles/activation.md` is one; the two new
`docs/analysis/architecture/*.md` pages are outside docs-assurance scope and
are not exempt (`HISTORICAL_EXEMPT` covers `docs/specs/**`, `runs/**`,
`docs/evals/**`, lines 29-33). `docs/evals/**` is exempt/historical; relative
links in the two new analysis pages and this page were separately checked
read-only (all resolve).

## Activation gate verification (`SPEC-0198` / `SPEC-0199`, `TASK-202`)

Verified against the implemented specs' Results, recorded evidence pages,
current code and current model-free tests. No production edit was made.

### Pure modules, barrel, adapters and facade (Actual)

| Deliverable | Observed at `2fa9098` | Verification |
| --- | --- | --- |
| Pure strict-TS activation modules | **10 modules** under `src/capabilities/profiles/activation/`: `model.ts`, `contracts/{backup,receipt,journal,lock}.ts`, `ownership.ts`, `apply-plan.ts`, `rollback-plan.ts`, `recovery.ts`, `safety-state.ts` (imports stay within pure capabilities/kernel plus `node:crypto`; no ambient effects/cycles) | `find src/capabilities/profiles/activation -type f -name '*.ts' \| wc -l` = 10; `node --test scripts/lib/activation-domain-decomposition.test.mjs` 4/4 (purity/import graph/no cycles/barrel parity); boundary gate 185/594/0 |
| Compatibility barrel | `src/capabilities/profiles/activation.ts` (178 lines) re-exports **97 exports = 45 runtime + 52 types**; frozen fixture `runtimeExports` lists 45 runtime names, barrel type-syntax blocks list 52 type names | `activation-characterization.test.mjs` 8/8 (barrel export parity against frozen surface; module hashes/imports/layout tracked); `activation-domain-decomposition.test.mjs` 4/4; fixture `scripts/lib/fixtures/activation-characterization.json` schema `activation-characterization`, version `1`, layout/hashes match current files |
| Typed effect adapters | **6 modules** under `src/adapters/activation/`: `executor.ts`, `filesystem.ts`, `lock.ts`, `observation.ts`, `recovery.ts`, `state-store.ts` (4,737 lines / 156,151 bytes total; allowed built-ins only; no scripts/CLI/skills/eval-lab/network/package deps) | `ls src/adapters/activation/*.ts \| wc -l` = 6; `adapter-purity`/`evidence-git-observation-effects`/`capability-purity` strict rules present in `.dependency-cruiser.mjs`; parity test boundary fixtures 8/8 |
| Compatibility facade | `scripts/lib/activation-io.mjs` is a **28-line/1,000-byte** zero-behavior re-export preserving **10 runtime exports** (2 error classes + 8 functions), async/error identity and hook seams | `wc -l scripts/lib/activation-io.mjs` = 28; source inspected; activation/CLI/first-run/release-archive tests pass within full suite |
| Characterization oracle | Frozen fixture `scripts/lib/fixtures/activation-characterization.json` retains historical SPEC-0193 baseline and current layout/hashes/snapshots/wireContract/runtimeExports | `node --test scripts/lib/activation-characterization.test.mjs` 8/8; fixture parsed with 11 snapshot keys and 18 tracked module entries (`baseline.modules`) |
| Differential/parity oracle | `scripts/lib/activation-adapter-parity.test.mjs` (8 tests) covers independent facts/digest oracle, normalized snapshots, faults/interruption/SIGKILL/concurrency/path/state cases and positive/negative boundary fixtures | `node --test scripts/lib/activation-adapter-parity.test.mjs` 8/8. Historical base-vs-new 7/7 differential (snapshot payload 126,838 bytes, SHA-256 `742d1feb14877d19ba2687cb8e8e2b900965776ec0f6b4c25cc42147175a05bc`) is recorded in [`activation-adapter-migration.md`](activation-adapter-migration.md); **not re-run against base `c54c294` in this slice** |
| Existing safety/CLI suite | `scripts/lib/activation.test.mjs` 48 tests; first-run/CLI/release-archive focused run 64 tests | `node --test scripts/lib/activation.test.mjs` 48/48; focused three-file run 64/64; full lib suite 811/811 |
| Purity/boundary rules | `.dependency-cruiser.mjs` currently has 13 strict rules including `capability-purity` (SPEC-0198) and `adapter-purity` (SPEC-0199) and later `evidence-git-observation-effects` (SPEC-0202); 12 recorded at SPEC-0199 plus the later additive rule | `npm run --silent boundaries` 185 modules/594 dependencies/0 violations; decomposition and parity tests exercise positive/negative fixtures with pinned local dependency-cruiser; `typescript-migration-rules.test.mjs` 8/8 |
| Recorded evidence pages | [`activation-characterization.md`](../analysis/architecture/activation-characterization.md), [`activation-characterization.md`](activation-characterization.md), [`activation-domain-decomposition.md`](activation-domain-decomposition.md), [`activation-adapter-migration.md`](activation-adapter-migration.md); related `activation-apply.md`, `activation-concurrency.md`, `activation-recovery-protocol.md`, `activation-recovery.md`, `activation-trials.md` | Files present and consistent with the commands/tests above (historical pages not rewritten) |

### TASK-202 scope status and residual conditions

**`TASK-202` scope is satisfied.** `backlog/tasks/task-202` is `status: Done`
with its acceptance criterion checked and a completion comment recording the
SPEC-0198/SPEC-0199 delivery; current code/tests/evidence match the delivered
items above (pure modules, 97-export barrel, six typed adapters behind the
facade, characterization/parity, purity/boundary rules and evidence pages). The
residual conditions below are explicit verification limits/future human-gated
work, not unmet TASK-202 scope:

- Runtime verification observed only on one macOS arm64 host/Node `v24.22.3`;
  Linux and Windows were not executed (Windows unsupported).
- No power-loss/OS-crash, hostile same-user final-instant TOCTOU race,
  NFS/distributed/cross-user lock guarantee or sandbox/PKI claim; unsupported
  parent-directory fsync error branches were not forced through public hooks on
  this host.
- The base-vs-new differential recorded in SPEC-0199 evidence was not re-run
  here; current independent parity suite passed 8/8. Historical timing samples
  remain single-host historical observations with no threshold or speedup claim.
- No formal JSON Schema or per-artifact frozen golden fixture exists for
  activation backup/receipt/journal/lock; schema/strict-type additions remain
  separate Phase 1A/human-gated proposals.
- The compatibility barrel (`activation.ts`) and facade (`activation-io.mjs`)
  remain legacy paths; retirement is a later human-gated migration slice.
- No production code was changed and no performance/security improvement is
  claimed.

## Phase 1A cross-reference, non-preemption and pending human gates

- **Phase 1A page:** [`docs/analysis/architecture/contract-semantic-refresh.md`](../analysis/architecture/contract-semantic-refresh.md)
  and [`docs/evals/contract-semantic-refresh.md`](contract-semantic-refresh.md).
- **Non-preemption:** the Phase 1A tiered schema/strict-type target matrix and
  the ADR-0007 evolution target proposal in
  [`typescript-target-proposal.md`](../analysis/architecture/typescript-target-proposal.md)
  are **non-preempting proposals for separate human gates**. Both analyses use
  the same deferral list; there are **no conflicting deferral lists**.
- **Pending human-gated decisions (none adopted/implemented here):**
  1. ADR-0007 evolution adoption (strict-TypeScript target) — ADR-0007 stays
     accepted and unedited until a separate human gate.
  2. Schema/type policy — Phase 1A tiered matrix and any formal schema/type
     adoption remain a separate human gate.
  3. Check-harness retain/defer — harness freeze remains; no harness work.
  4. Later migration — any strict-TS migration or wrapper retirement.
  5. Separately groomed slices — schema/strict-type slices (including bounded
     Review then Implementation parity), pure `#121` semantic projection/
     affected-input closure, and separate StyleSeed comparison remain separately
     groomed and human-gated; none is adopted or implemented here.
- **Shared deferral list (no conflicts):** Biome/ESLint/formatter not adopted
  (SPEC-0153 pilot/SPEC-0210/SPEC-0212); property/mutation testing `#123` and
  coverage/quota floors deferred; schema tooling `#108` remains no-adopt (any
  dev-only pilot is a separate human decision); no new runtime dependency, build
  step, bundler, new store/database/CAS/graph engine, generic check harness,
  interchange schema, APSD repository change or paid/model/network draw.

## Honest limits and unobserved facts

- **Static single-host inspection:** counts/paths are a snapshot at `2fa9098` on
  one Darwin arm64 host; Linux/Windows, other Node/npm versions, live CI,
  external consumers and remote hosts were not observed. The local eval store
  (`~/.local/share/opencode/evals/runs`) is host state, not repository state,
  and was not audited.
- **No model/network/paid draw; no behavioral eval:** zero model calls, network
  fetches, paid draws or run directories. `node_modules` was provisioned from
  the local cache with `npm ci --offline` only for the declared selftest;
  `package.json`/`package-lock.json` unchanged.
- **Scope of gates actually run:** declared `check-docs-assurance`,
  `check-evidence`, `spec-contract`, full `selftest`, `spec-check`, and
  `git diff --check` were run, plus read-only `typecheck`, `boundaries`,
  `check-catalog`, `check-capability-transparency`, `validate-skills`,
  `eval.mjs check`, `lint:code`, `security:deps` and focused activation tests
  recorded above. `release:check`/consumer smoke, `npm run lint` as one combined
  command, live GitHub Actions, coverage/mutation tools and rendered diagrams
  were not run in this slice. No production edit or new test was added.
- **Historical records preserved:** Phase 1A pages, V2.22/V2.28/V2.29/V2.31
  snapshots, frozen fixtures/corpora, specs, ADRs, runs and evals are preserved
  without rewriting; where current counts differ from an older snapshot (for
  example historical migration-rules counts or `e261935` readiness counts), the
  differences are stated as historical and current facts here, not silently
  reconciled in old pages.
- **No policy/authority/readiness claim:** the proposal, reconciliation and
  observed matrix are not self-certification or a production-readiness
  declaration; no approval, trust uplift, merge authority, schema adoption or
  ADR acceptance follows from this evidence page.
