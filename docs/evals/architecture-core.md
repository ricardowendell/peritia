# Architecture inventory and baseline (SPEC-0152 / #90 ARCH1)

Date: 2026-12-17. Base: `main` at V2.12.0 activation commit
`bcbe15ce45a4447b27a19dab17b7381bc0c69491` in the SPEC-0152 worktree.
Host observed: macOS (`darwin`), Node `v24.22.3`. This document is
observational and model-free: it records the current tree, ownership, effects and
measured baseline for future bounded migrations. It is not a speedup claim or a
refactor authorization.

## Method and reproduction

All commands below run from the repository root unless stated. File counts use
`git ls-files` (tracked at the base commit) and `ls`/`find`; the tree at the
base has 2,094 tracked files. The working tree during measurement added only
the SPEC-0152 documentation files (untracked in the worktree).

```sh
node --version
git ls-files | wc -l
git ls-files | awk -F/ '{print $1}' | sort | uniq -c | sort -nr
ls scripts/*.mjs | grep -v '\.test\.mjs' | wc -l
ls scripts/lib/*.mjs | grep -v '\.test\.mjs' | wc -l
ls scripts/lib/evals/*.mjs | grep -v '\.test\.mjs' | wc -l
find skills -path '*/scripts/*.mjs' -not -name '*.test.mjs' | wc -l
```

Tracked-file distribution at the base:

| Area | Files |
| --- | ---: |
| `docs/` | 810 |
| `evals/` | 510 |
| `runs/` | 198 |
| `skills/` | 155 |
| `scripts/` | 148 |
| `backlog/` | 139 + 38 quoted-path entries |
| `contracts/` | 46 |
| `claude/`, `commands/` | 17, 16 |
| `.opencode/` | 4 |
| root/config files (`README.md`, `AGENTS.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, `LICENSE`, `package.json`, `skills.index.json`, `companion-skills.json`, `bin/`, `agents/`, `.github/`, `.githooks/`, `.gitignore`) | remaining |

Package and dependency count: `package.json` declares `name: agent-skills`,
`version: 1.0.0`, `private: true`, `engines.node: ">=24"`, `bin.peritia:
./bin/peritia.mjs`, scripts `lint` and `selftest`, and **zero**
`dependencies`/`devDependencies`; there is no lockfile and no npm install at
the base. The only imports are Node built-ins and repository-local relative
paths.

## Inventory

### CLI adapter and dispatch

`bin/peritia.mjs` (554 lines) is the local thin adapter: four Node stdlib
imports (`node:child_process`, `node:fs`, `node:path`, `node:url`), static
noun+verb dispatch and wrapper-owned help/version. It spawns the legacy script
with `process.execPath` and an argv array (no shell, no flag rewriting, no JSON
wrapper), inherits stdio and preserves exits/signals; wrapper usage errors exit
2 without a child. It reads only `package.json` for `--version`.

| Noun / verb | Forwards to | Contract notes |
| --- | --- | --- |
| `eval list`, `eval check`, `eval run`, `eval compare`, `eval inspect` | `scripts/eval.mjs` | CLI0/CLI2; `run`/`compare <skill> <n>`/`inspect --judge` are explicit paid/model; others model-free; `--help` is wrapper-owned |
| `eval economics` | `scripts/audit-eval-economics.mjs` | model-free read-only economics audit |
| `skill lint` | `scripts/validate-skills.mjs` | requires `--root <path>` at wrapper |
| `review packet` | `scripts/review-packet.mjs` | evidence collection only; runs caller-supplied check descriptors per legacy behavior |
| `review gate` | `scripts/check-review-gate.mjs` | explicit fail-closed gate; caller-supplied trust/exceptions |
| `evidence run` | `scripts/check-eval-run.mjs` | read-only assessment |
| `evidence audit` | `scripts/check-evidence.mjs` | read-only docs/store audit |
| `spec check` | `scripts/spec-check.mjs` | read-only; cwd/git-root semantics preserved |
| `spec contract` | `scripts/spec-contract.mjs` | read-only projection/readiness |
| `spec frontier` | `scripts/decision-frontier.mjs` | read-only frontier validation/readiness bridge |
| `spec project` | `scripts/domain-projection.mjs` | read-only confirmed domain projection |
| `implementation contract` | `scripts/implementation-contract.mjs` | read-only; `--stamp` prints only |
| `implementation receipt` | `scripts/implementation-receipt.mjs` | read-only receipt validation |
| `bootstrap state --json` | `skills/bootstrap-project-harness/scripts/harness-state.mjs` | wrapper requires `--json`; legacy text smoke mode excluded |
| `bootstrap rust` | `skills/bootstrap-project-harness/scripts/bootstrap-rust.mjs` | read-only detection / plan-only `--plan` |

`adr-transaction.mjs` remains an unwrapped repository helper; its `--apply` is
deferred authority (#88). Every non-test top-level script is named in the
`docs/cli.md` legacy inventory (29 at CLI0 plus five added in V2.8/V2.9:
implementation-contract, implementation-receipt, decision-frontier,
domain-projection and unwrapped adr-transaction).

### Top-level script entry points (`scripts/*.mjs`)

Observed: 35 files including one test (`scripts/check-staleness.test.mjs`), so
34 non-test entry points. Ownership and effects (full flag/exit contracts stay
in `docs/cli.md`; this table classifies the surface):

| Class | Entry points | Ownership / main consumers | Side effects, root and model/network |
| --- | --- | --- | --- |
| public | `audit-eval-economics.mjs`, `check-discovery-protocol.mjs`, `check-eval-run.mjs`, `check-review-gate.mjs`, `check-tdd-signature.mjs`, `eval.mjs`, `implementation-contract.mjs`, `implementation-receipt.mjs`, `review-packet.mjs`, `spec-check.mjs`, `spec-contract.mjs`, `decision-frontier.mjs`, `domain-projection.mjs`, `validate-skills.mjs` | maintainers, agents, pdlc/CI, skills and docs | most read-only; `eval.mjs run/compare` spawns `opencode`/model and writes run artifacts under the eval store; `validate-skills --root` reads git-tracked skill files; `review-packet` runs caller descriptors; none writes for read-only assessment commands |
| maintainer | `adr-transaction.mjs`, `backlog-comment.mjs`, `check-controlled-language.mjs`, `check-correction-corpus.mjs`, `check-decision-corpus.mjs`, `check-decision-replay.mjs`, `check-evidence.mjs`, `check-prose.mjs`, `check-sensor-parity.mjs`, `check-staleness.mjs`, `run-controlled-language-screen.mjs`, `run-review-enforcement-e3.mjs` | evidence/publication gates, backlog tooling, horizon screens | `adr-transaction --apply` writes ADR/index; `backlog-comment` appends task comments; screen runners are `--dry-run` read-only or explicit budget-gated paid/model runs writing temp state/out docs; others read-only |
| experiment | `classify-eval.mjs`, `compress-eval.mjs`, `compress.mjs`, `deviant-eval.mjs`, `related-eval.mjs`, `related-log.mjs`, `related.mjs`, `stability-eval.mjs` | local research/measurement tools, not promoted capabilities | local HTTP model/embedder endpoints (default localhost), temp files/index/cache; `related-log` appends local outcomes log and may spawn `related.mjs`; no paid runner implicit |
| public helper added after CLI0 | (counted above) `implementation-contract.mjs`, `implementation-receipt.mjs`, `decision-frontier.mjs`, `domain-projection.mjs`, `adr-transaction.mjs` | V2.8/V2.9 helpers; four wrapped by CLI3 | read-only except `adr-transaction --apply` (deferred authority) |

### Library modules (`scripts/lib/`)

Observed: 27 non-test `.mjs` modules and 28 test files at this level, plus 24
non-test modules and 26 test files under `scripts/lib/evals/`.

**`scripts/lib/*.mjs` (non-eval-lab).** Pure/contract modules (no ambient
effects; deterministic `node:crypto` digests allowed) are:
`backlog-comment.mjs`, `correction-proposal.mjs`, `decision-contract.mjs`,
`decision-frontier.mjs`, `decision-integrity.mjs`, `decision-replay.mjs`,
`discovery-protocol.mjs`, `domain-projection.mjs`, `eval-economics.mjs`,
`evidence-adapter.mjs`, `evidence-contract.mjs`, `implementation-contract.mjs`,
`implementation-receipt.mjs`, `prose.mjs`, `related-log.mjs`, `review-gate.mjs`,
`spec-contract.mjs`, `tdd-signature.mjs`. Effect/model/IO modules are:
`backlog-tasks.mjs` (fs), `classify.mjs` (local HTTP model client),
`compress.mjs` (local HTTP model client), `compress-fixtures.mjs` (spawns
`node`/`python3` and writes temp fixture trees despite living in `lib/`),
`controlled-language.mjs` (fs corpus), `controlled-language-screen.mjs`
(orchestration importing the fs-backed corpus module), `related.mjs`
(fs/os/`node:sqlite` local index + optional local HTTP embedder),
`review-collector.mjs` (spawns git/caller commands, reads fs), and
`review-enforcement-e3.mjs` (fs/crypto-driven E3 runner helpers).

**`scripts/lib/evals/*.mjs` (evaluation lab).** Pure/near-pure modules:
`cache.mjs`, `events.mjs`, `evidence.mjs`, `execute.mjs` (orchestrates injected
local adapters), `kinds.mjs`, `result.mjs`, `runcheck.mjs`, `schedule.mjs`,
`speccheck.mjs` (frontmatter/spec parser), `transcript.mjs`, `verdict.mjs`.
Effect adapters and harness modules: `agent.mjs` (spawn), `assertions.mjs`
(fs/crypto), `commands.mjs` (fs), `fixture.mjs` (spawn/fs/os/crypto),
`glob.mjs` (fs), `interpreter.mjs` (spawn python probe), `isolation.mjs`
(fs/os/sandbox), `judge.mjs` (agent/fs), `leak.mjs` (crypto), `parse.mjs`
(fs), `rejudge.mjs` (fs/agent), `report.mjs` (fs), `runs.mjs` (fs).

Cross-imports within the library: see dependency direction below. The only
reverse import from `scripts/lib` into a skill is
`implementation-receipt.mjs` -> `skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs`.
The domain-to-lab imports are listed under dependency direction.

### Skill-local helpers (`skills/*/scripts/`)

Seven non-test helper modules and 10 test files across two skills (18 skill
directories carry `SKILL.md`; the repository owns 155 skill files and 46
bootstrap template files under `skills/bootstrap-project-harness/templates/`,
including three `.mjs` templates under `templates/ts/` — `audit-gate.mjs`,
`docs-check.mjs`, `spec-sha.mjs` — counted in the module graph scan below):

| Skill | Helper | Ownership / effects |
| --- | --- | --- |
| `bootstrap-project-harness` | `harness-state.mjs` | repo state observation and legacy text/smoke checks; reads fs, probes tools and can spawn `just smoke`/`node --check`/`python3 -m py_compile` in default text mode; `--json` observation path is read-only |
| `bootstrap-project-harness` | `bootstrap-readiness.mjs` | pure project profile/risk overlays/readiness |
| `bootstrap-project-harness` | `bootstrap-plan.mjs` | pure plan-only planner; imports `harness-state.mjs` for `DEFAULT` and `bootstrap-readiness.mjs` |
| `bootstrap-project-harness` | `bootstrap-apply.mjs` | bounded provisioning; reads/writes fs only through explicit caller-supplied approval and digest-checked additive/merge operations |
| `bootstrap-project-harness` | `bootstrap-operational.mjs` | pure test-runner/knowledge/architecture-fitness/advisory-metric helpers |
| `bootstrap-project-harness` | `bootstrap-rust.mjs` | read-only Rust detection and plan-only output; CLI entry (fs/spawn allowed for detection checks) |
| `rust-luminary` | `scan.mjs` | read-only Rust scan; uses fs + spawns `cargo`/tool probes on the target directory |

The skill helpers have no imports from repository `scripts/` or `bin/`; their
own tests live beside them (`bootstrap-*.test.mjs`, `harness-state*.test.mjs`,
`template*.test.mjs`, `scan.test.mjs`).

### Tests and gates

| Suite / gate | Files or command | Observed result at baseline |
| --- | --- | --- |
| Skill lint | `node scripts/validate-skills.mjs --root skills` | 18 `SKILL.md`, 1 root, all clear; exit 0; 0.32 s |
| Eval corpus check | `node scripts/eval.mjs check --root skills` | 135 cases (133 runnable, 2 manual), 133 fixtures, no findings; exit 0; 5.92 s |
| Eval harness tests | `node --test scripts/lib/evals/*.test.mjs` (26 files) | 575 tests, 575 pass, 0 fail; 3.96 s wall (duration 4.34 s) |
| Repository/lib tests | `node --test scripts/lib/*.test.mjs` (28 files) | 319 tests, 319 pass, 0 fail; 36.20 s wall (duration 30.28 s) |
| Bootstrap tests | `node --test skills/bootstrap-project-harness/scripts/*.test.mjs` (10 files) | 90 tests, 90 pass, 0 fail; 1.94 s wall (duration 1.20 s) |
| Sensor parity | `node scripts/check-sensor-parity.mjs` | 2/2 fixtures in parity; exit 0; 0.41 s |
| Evidence audit | `node scripts/check-evidence.mjs` | 6 documents, 0 errors, 0 warnings; detector `cf2e2e319d975a5b`; exit 0; 0.17 s |
| Root test outside selftest | `node --test scripts/check-staleness.test.mjs` | 7 tests, 7 pass; not included in `package.json` `selftest`, `.githooks/pre-commit` or CI workflow as written |

`docs/pipeline.md` `selftest` runs the eval corpus check, the three test globs,
sensor parity and `check-evidence`; `package.json` `selftest` omits
`check-evidence`; CI additionally runs `spec-check` on changed PR specs,
coverage reporting and the third-party-skill guard. Hook, CI, package and pdlc
gate definitions are consumed from these same entry points.

### Contracts and schemas

- `contracts/evidence/evidence.schema.json` (JSON Schema 2020-12) documents the
  shared evidence vocabulary; its pure implementation is
  `scripts/lib/evidence-contract.mjs` with 8 frozen fixtures under
  `contracts/evidence/fixtures/` and `scripts/lib/evidence-contract.test.mjs`.
- `contracts/review/` holds the review packet/findings/verdict/gate fixtures
  (13 frozen fixture JSON files), `contracts/review/e3/cases.json` and
  `scripts/lib/review-gate.mjs`/`review-enforcement-e3.mjs`; the review README
  records the artifact chain and trust/exception boundary.
- M3 projections live in `scripts/lib/*.mjs` with JSON fixtures under
  `scripts/lib/fixtures/` (`spec-contracts.json`, `implementation-contracts.json`,
  `implementation-receipts.json`, `decision-frontiers.json`,
  `domain-projections.json`), not separate schemas. `docs/glossary.md` carries
  accepted vocabulary. No new schema is present at this baseline.

### Install paths and consumers

| Consumer / path | What it consumes | Contract |
| --- | --- | --- |
| `README.md` install section | skills via symlink loop into `~/.claude/skills` (and host-specific dirs in Compatibility) | manual symlink install; `git pull` updates; no registry |
| `docs/integrations/opencode.md` | canonical `skills/`, `commands/`, `agents/spec-reviewer.md`; machine links for `~/.config/opencode/commands` and agents; `~/.agents/skills` tree | links described as the machine wiring; skills documented in the canonical tree |
| `package.json` | `bin.peritia`, `lint`, `selftest`, `engines.node >=24` | local checkout scripts; package stays private `agent-skills@1.0.0` |
| `.githooks/pre-commit` | validate-skills, eval check, three test globs, sensor parity, check-evidence | optional hook enabled with `git config core.hooksPath .githooks` |
| `.github/workflows/skills.yml` | validate-skills, eval check, PR spec-check, eval coverage/tests, lib/bootstrap tests, sensor parity, third-party guard | CI pin Ubuntu 24.04 + Node 24 |
| `docs/pipeline.md` | `lint`/`selftest`/`preflight` gates for pdlc | authoritative process policy |
| Skills (`SKILL.md` references) | skill-local `scripts/*.mjs`, and optional repo helpers when a host repo ships them (`spec-contract.mjs`, `adr-transaction.mjs`, `decision-frontier.mjs`, `implementation-contract.mjs`, `implementation-receipt.mjs`, `review-packet.mjs`); skills remain usable without repo helpers per their docs | portable skills must not require the checkout |
| `bin/peritia.mjs` | 15 legacy script targets above | static thin adapter; no registry/global install |

## Dependency direction and cycles

A read-only relative-import scan over non-test `.mjs` files under `bin/`,
`scripts/` and `skills/` (the seven skill-local helpers plus the three template
`.mjs` files under `skills/bootstrap-project-harness/templates/ts/`;
`*.test.mjs` files are excluded; extracting
`import ... from "./..."` / `"../..."` edges, ignoring built-ins, fixtures and
tests) observed **96 non-test modules** and **123 relative edges**. The
relative-import graph has **0 cycles**.

Edge categories observed:

| From -> to | Edges | Notes |
| --- | ---: | --- |
| CLI/entry (`bin/` + top-level `scripts/*.mjs`) -> `scripts/lib` | 36 | expected entry-to-domain direction |
| CLI/entry -> `scripts/lib/evals` | 29 | eval CLI/runner and lab helpers; expected for the lab entries |
| `scripts/lib/evals` -> `scripts/lib/evals` | 31 | internal harness composition |
| `scripts/lib` -> `scripts/lib` | 16 | shared contract imports |
| `scripts/lib` -> `scripts/lib/evals` | 8 | coupling/debt (below) |
| `scripts/lib` -> `skills/*` | 1 | reverse dependency/debt (below) |
| `skills/*` -> `skills/*` | 2 | intra-skill (`bootstrap-plan` -> `harness-state`, `bootstrap-readiness`) |

The 8 `scripts/lib` -> eval-lab edges are:
`spec-contract.mjs`, `implementation-contract.mjs`, `implementation-receipt.mjs`,
`review-collector.mjs`, `domain-projection.mjs` -> `evals/speccheck.mjs`;
`eval-economics.mjs` -> `evals/cache.mjs`, `evals/runcheck.mjs`;
`review-enforcement-e3.mjs` -> `evals/verdict.mjs`. The one reverse edge is
`implementation-receipt.mjs` -> `skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs`.
These are recorded as debt for bounded migration in `docs/architecture.md`
and `ADR-0007`; no code is moved in SPEC-0152.

Reproduction:

```sh
rg -n 'from "\./evals/' scripts/lib --glob '*.mjs' --glob '!*.test.mjs'
rg -n 'from "\.\./\.\./skills/' scripts/lib --glob '*.mjs' --glob '!*.test.mjs'
node --input-type=module -e 'import {readFileSync,readdirSync,statSync} from "node:fs"; import {join,dirname,relative,resolve} from "node:path"; const root=process.cwd(), files=[]; const walk=(d)=>{for(const n of readdirSync(d)){if(["fixtures",".git","node_modules"].includes(n))continue; const p=join(d,n); const s=statSync(p); if(s.isDirectory())walk(p); else if(n.endsWith(".mjs")&&!n.endsWith(".test.mjs"))files.push(relative(root,p));}}; for(const d of ["bin","scripts","skills"]) walk(join(root,d)); let edges=0; const deps=new Map(); for(const f of files){const out=[]; for(const m of readFileSync(join(root,f),"utf8").matchAll(/(?:^|\n)\s*import[\s\S]*?from\s+["'\''](\.[^"'\'']+)["'\'']/g)){const t=relative(root,resolve(root,dirname(f),m[1])); try{statSync(join(root,t)); out.push(t);}catch{}} deps.set(f,out); edges+=out.length;} const state=new Map(); let cycles=0; const dfs=(n)=>{state.set(n,1); for(const d of deps.get(n)||[]){if(state.get(d)===1)cycles++; else if(!state.get(d)&&deps.has(d))dfs(d);} state.set(n,2);}; for(const f of files)if(!state.get(f))dfs(f); console.log({modules:files.length,edges,cycles});'
```

(The one-liner prints `{ modules: 96, edges: 123, cycles: 0 }` on this tree.)

## Duplication and coupling candidates

These are observations for migration planning, not refactor authorization:

- **Canonical/digest helpers repeat across modules.** `canonical`/`digestOf`/
  `sha256Digest`/`sha256Hex` implementations live in
  `evidence-contract.mjs`, `review-gate.mjs`, `spec-contract.mjs`,
  `implementation-contract.mjs`, `implementation-receipt.mjs`,
  `decision-contract.mjs`, `decision-frontier.mjs`, `domain-projection.mjs` and
  `evals/cache.mjs` (with similar local helpers in other helpers and tests).
  A shared deterministic digest primitive is a candidate only after a real
  migration proves consumer parity.
- **Frontmatter/spec parsing crosses the lab boundary.** The eval-lab
  `evals/speccheck.mjs` is imported by five non-lab modules for
  frontmatter/scope helpers. A neutral parser extraction would remove the
  domain -> eval-lab dependency without creating an engine.
- **Repeated CLI boilerplate.** 31 top-level scripts carry their own
  `USAGE`/`parseArgs`/`--help`/exit handling (measured by scanning
  `USAGE|parseArgs|--help` across top-level scripts). A tiny shared argv/usage
  helper is a possible candidate if a migration shows lower cost than the
  duplication; no generic framework is warranted.
- **Large/central surfaces.** `scripts/eval.mjs` is 60.9 KB (runner CLI and
  command orchestration), `scripts/lib/implementation-receipt.mjs` 34.6 KB,
  `scripts/lib/review-gate.mjs` 27.0 KB, `bin/peritia.mjs` 25.6 KB and
  `skills/bootstrap-project-harness/scripts/harness-state.mjs` 34.2 KB; size is
  a location to watch for mixed responsibilities, not a finding by itself.
- **Test fixture helper in `lib/`.** `scripts/lib/compress-fixtures.mjs`
  spawns `node`/`python3` and writes temp fixture trees (effectful test-support
  helper in the library tree), consumed by compression experiments; classify it
  as lab/experiment support rather than a pure domain module.
- **Skill-local helpers without CLI.** `bootstrap-plan`, `bootstrap-readiness`,
  `bootstrap-apply` and `bootstrap-operational` are pure/bounded modules with
  no standalone CLI entry point (the #88 authority/apply slice was deliberately
  deferred); `harness-state` and `bootstrap-rust` are the two CLI-capable
  helpers. Do not invent CLI surfaces without a spec/authority contract.
- **Cross-boundary import to remove when migrated:** `implementation-receipt`
  -> `bootstrap-operational` (runtime domain module depending on a skill-local
  helper) is the clearest direction violation in the baseline.

## Baseline measurements

### Environment and dependency count

- Node `v24.22.3`; OS macOS `darwin` on the measurement host.
- `package.json`: 0 runtime dependencies, 0 dev dependencies, no lockfile; only
  Node built-in modules and relative local imports.
- Python is used by some tests (e.g. sensor parity and interpreter probes) but
  version details are outside this Node baseline; no Python package was
  installed or measured here.
- Tracked files: 2,094 at base `bcbe15c`; non-test modules in the graph: 96
  (plus tests: 28 lib + 26 eval-lab + 10 skill-local + 1 root).

### Model-free gate/test durations

Measured with `/usr/bin/time -p sh -c "<command>"` (wall `real`; test summaries
from `node --test`):

| Command | Exit | Result summary | Wall |
| --- | ---: | --- | ---: |
| `node scripts/validate-skills.mjs --root skills` | 0 | 18 SKILL.md across 1 roots; All clear | 0.32 s |
| `node scripts/eval.mjs check --root skills` | 0 | 135 cases (133 runnable, 2 manual), 133 fixtures; No findings | 5.92 s |
| `node --test scripts/lib/evals/*.test.mjs` | 0 | 575 tests, 575 pass, 0 fail | 3.96 s (duration 4.34 s) |
| `node --test scripts/lib/*.test.mjs` | 0 | 319 tests, 319 pass, 0 fail | 36.20 s (duration 30.28 s) |
| `node --test skills/bootstrap-project-harness/scripts/*.test.mjs` | 0 | 90 tests, 90 pass, 0 fail | 1.94 s (duration 1.20 s) |
| `node scripts/check-sensor-parity.mjs` | 0 | 2/2 fixtures in parity | 0.41 s |
| `node scripts/check-evidence.mjs` | 0 | 6 documents, 0 errors, 0 warnings; detector `cf2e2e319d975a5b` | 0.17 s |
| `node --test scripts/check-staleness.test.mjs` | 0 | 7 tests, 7 pass (outside selftest/CI globs) | not timed |

These are single-run wall timings on one host; they are a baseline for later
comparison, not a general performance claim. `check-evidence` depends on the
local store present on this host (`~/.local/share/opencode/evals/runs`); on a
host without that store its exit/result can differ and is environment data.

### CLI startup latency

Ten runs per command via `python3` `subprocess.run` with
`time.perf_counter` and output sent to `DEVNULL` on the same host:

| Command | Exit | Min / median / max (ms) |
| --- | ---: | --- |
| `node bin/peritia.mjs --version` | 0 | 43.5 / 46.0 / 207.4 |
| `node bin/peritia.mjs --help` | 0 | 43.0 / 44.6 / 56.7 |
| `node -e ''` (Node startup floor) | 0 | 41.3 / 42.6 / 55.2 |

The CLI adds roughly 2-4 ms over the Node startup floor in median samples; the
max sample shows host jitter. Report samples/median honestly; no general
speedup claim is made. Reproduce with a loop around `subprocess.run` or shell
`time`; the sample code used was:

```sh
python3 - <<'PY'
import subprocess, time, statistics
for cmd in (["node","bin/peritia.mjs","--version"],["node","bin/peritia.mjs","--help"],["node","-e",""]):
    s=[]
    for _ in range(10):
        t=time.perf_counter(); p=subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); s.append((time.perf_counter()-t)*1000)
    print(" ".join(cmd), "exit", p.returncode, "min/median/max", f"{min(s):.1f}/{statistics.median(s):.1f}/{max(s):.1f}")
PY
```

### Representative outputs and exits

| Command | Exit | Observed line(s) |
| --- | ---: | --- |
| `node bin/peritia.mjs --version` | 0 | `peritia 1.0.0` |
| `node bin/peritia.mjs unknown verb` | 2 | stderr starts `peritia: unknown command 'unknown'` (no child started) |
| `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0152-architecture-core-baseline.md` | 0 | `ok ... — contract holds` |
| `node scripts/spec-check.mjs --spec docs/specs/active/nope.md` | 2 | `spec-check: no such spec: .../nope.md` |
| `node scripts/spec-contract.mjs --spec docs/specs/active/SPEC-0152-architecture-core-baseline.md` | 0 | `SpecReadiness SPEC-0152: READY`, `no findings` |
| `node scripts/validate-skills.mjs --root skills` | 0 | `Scanned 18 SKILL.md across 1 roots.` / `All clear.` |
| `node scripts/eval.mjs check --root skills` | 0 | `Parsed 135 case(s): 133 runnable, 2 manual; 133 fixture(s) staged.` / `No findings.` |
| `node scripts/check-review-gate.mjs --help` | 0 | `Usage: node scripts/check-review-gate.mjs (--input <fixture.json> \| --packet ...)` |
| `node scripts/eval.mjs --help` | 2 | `unknown flag --help` (legacy script; wrapper `peritia eval --help` is model-free and exits 0) |
| `node scripts/check-evidence.mjs` | 0 | `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store ...` |

## Reconciliation with prior records

- `SPEC-0143`/`docs/cli.md` recorded 29 non-test top-level scripts at CLI0
  (9 public, 10 maintainer, 10 experiment) and five later public helpers;
  counting today gives 34 non-test top-level scripts = 29 + 5
  (`implementation-contract.mjs`, `implementation-receipt.mjs`,
  `decision-frontier.mjs`, `domain-projection.mjs`, `adr-transaction.mjs`),
  plus the one top-level test `check-staleness.test.mjs`. All names appear in
  `docs/cli.md`; no extra script is unaccounted for in the inventory.
- `docs/milestones/V2.12.0.md` is the active horizon manifest for this
  baseline; `docs/pipeline.md` was activated to `V2.12.0` in the base commit
  `bcbe15c`.
- `SPEC-0125` recorded a bounded language spike that retained `.mjs` for the
  evaluator boundary and measured no installed `tsc`; this baseline confirms no
  TypeScript tooling/lockfile at the base, so `SPEC-0153` is the first typed
  tooling probe and must re-measure `tsc`/dependency/startup cost rather than
  reuse the spike timing.
- `AGENTS.md` already routes policy/specs/decisions; SPEC-0152 adds the
  `docs/architecture.md` pointer without duplicating rules.

## Limitations and unknowns

- Timings are one host, one run for gates and ten samples for startup; no
  confidence interval or cross-host measurement is claimed. Coverage percentages
  are reported by CI, not enforced, and were not recomputed here.
- `tsc`, Biome and TypeScript package versions are **unknown/absent** at this
  baseline (no dev dependencies); `SPEC-0153` measures them if the tooling pilot
  proceeds.
- The import graph scan is static (regex over `import ... from` forms in non-test
  `.mjs` files) and does not execute modules; dynamic imports or non-relative
  specifiers are not present in the observed runtime modules and would need a
  different check in #91.
- Local store presence affects `check-evidence` (`~/.local/share/opencode/evals/runs`);
  no paid/model run was executed and no external network was used for this
  baseline.
- The tracked-file count and module inventory are snapshots at base `bcbe15c`;
  SPEC-0153/SPEC-0154 and later slices will add files and should be compared
  against this baseline rather than treating these numbers as invariants.
