# Engineering assessment — post-foundation baseline (SPEC-0196)

Status: **read-only engineering assessment** for `V2.28.0` (`SPEC-0196`,
issue #112), after `SPEC-0192`–`SPEC-0195` merged. This page records measured
facts, their limits and candidate follow-up slices. It changes no code, test,
dependency, schema, contract, CLI, activation, policy, diagram or authority; it
is not a plan approval, production certification or evidence of semantic
quality. Companion records:

- [`quality-attributes-and-readiness.md`](quality-attributes-and-readiness.md)
  — measurable quality scenarios and the truthful readiness matrix.
- [`docs/evals/architecture-assessment.md`](../../evals/architecture-assessment.md)
  — exact model-free commands, outputs, raw measurements and limits.
- [`docs/architecture.md`](../../architecture.md) — normative rules (unchanged;
  this assessment only links here as a related record).
- [`SPEC-0196`](../../specs/active/SPEC-0196-architecture-engineering-assessment-quality-attributes-and-staged-roadmap.md)
  — governing spec.

## 1. Reproducible baseline

Measurements were taken in the dedicated worktree at commit
`1430e919de23618245bca05261876fa261c52c21` (`2026-12-19T17:14:47-03:00`,
`chore(specs): record SPEC-0195 task and metrics`) before these assessment
files were written. The worktree remained on that commit while measuring; the
only later diff is the five declared documentation files in this spec. The code
at `1430e91` is the `SPEC-0195` code from `785b7c2` (`6cc2440..HEAD` also
contains only the `SPEC-0195` spec/run-record update).

| Baseline item | Observed value |
| --- | --- |
| Subject commit | `1430e919de23618245bca05261876fa261c52c21` (base `main` with `SPEC-0192`–`SPEC-0195` merged) |
| Measurement date | 2026-12-19 |
| Host / OS | `Ricardos-MacBook-Pro.local`, macOS `27.2.1` (`BuildVersion 26B131`), Darwin `27.2.0` arm64, Apple M4 Max, 14 logical CPUs, `38654705664` bytes memory |
| Runtime / package | Node `v24.22.3`; npm `11.19.1`; Git `2.56.1`; package `agent-skills@1.0.0`, `"type": "module"`, `engines.node >=24` |
| Pinned tooling | `typescript@7.0.2`, `@types/node@24.19.5`, `dependency-cruiser@18.9.1`, `@swc/core@1.16.31` (development); `commander@15.1.0` (the one runtime dependency) |
| Local setup before gates | `npm ci --offline --ignore-scripts --no-audit --no-fund` added 51 packages in 366 ms from the local cache into the gitignored `node_modules`; lockfile unchanged; no network call |
| Tracked files | `2451` (`git ls-files \| wc -l`) |

Primary reproducible commands (full outputs and limits are in
[`docs/evals/architecture-assessment.md`](../../evals/architecture-assessment.md)):

```sh
git rev-parse HEAD
git ls-files | wc -l
rg --files src -g '*.ts' | LC_ALL=C sort
npm run --silent boundaries
npx tsc --noEmit
node --test scripts/lib/*.test.mjs
node --test scripts/lib/evals/*.test.mjs
node --test skills/bootstrap-project-harness/scripts/*.test.mjs
node scripts/check-docs-assurance.mjs
node scripts/check-capability-transparency.mjs
node scripts/check-catalog.mjs
node scripts/check-evidence.mjs
node scripts/validate-skills.mjs --root skills
node scripts/eval.mjs check --root skills
```

**Honest limits of this baseline:** one macOS arm64 host and one Node build;
no Linux or Windows local run; no live GitHub Actions run, live release,
registry publication or external consumer; no paid/model/network behavioural
draw; no semantic SOLID analyzer, cyclomatic-complexity tool, coverage floor or
mutation tool installed. Tests and snapshots are model-free synthetic fixtures,
not production traffic. Line and file counts are descriptive, not defect
scores. Historical evidence pages (`docs/evals/quality-baselines.md`,
`docs/evals/activation-characterization.md`, `docs/evals/cli-contract-inventory.md`,
`docs/evals/cli-commander-pilot.md`) retain their own frozen subjects; they are
cited as prior evidence where applicable and are not rewritten here.

## 2. Actual architecture map

### 2.1 Module, dependency, import and cycle graph

`npm run --silent boundaries` observed **139 modules, 412 dependencies cruised,
0 violations** and no circular dependency. Of those 139 nodes, **130 are
repository production modules**: 15 strict TypeScript modules under `src/`
(10 capabilities, 1 kernel, 4 CLI pilot), `bin/peritia.mjs`, 107 legacy
`scripts/**` production `.mjs` modules (48 top-level, 35 `scripts/lib`, 24
`scripts/lib/evals`) and 7 skill `.mjs` helpers under `skills/*/scripts/`.
The remaining 9 nodes are 8 Node built-in external nodes plus the single
resolved `node_modules/commander/index.js` node. The only Commander imports are
`src/cli/main.ts` and `src/cli/errors.ts`.

| Surface | Production modules | Cruised dependencies | Notes |
| --- | ---: | ---: | --- |
| `src/kernel/` | 1 | 0 | `src/kernel/contracts/markdown.ts`; pure, zero imports |
| `src/capabilities/` | 10 | 17 | evidence (3), exploration (1), profiles (6) |
| `src/cli/` | 4 | 7 | strict TS Commander pilot; Commander imported here only |
| `bin/peritia.mjs` | 1 | 5 | thin static dispatcher + lazy pilot import |
| `scripts/*.mjs` (top level) | 48 | 221 | legacy CLIs/entry points/adapters |
| `scripts/lib/*.mjs` | 35 | 82 | domain, contract and effect adapters; includes 1 compatibility wrapper |
| `scripts/lib/evals/*.mjs` | 24 | 61 | isolated evaluation lab; includes 1 compatibility wrapper |
| `skills/*/scripts/*.mjs` | 7 | 19 | portable skill helpers (6 bootstrap + 1 rust-luminary) |
| **Repository production total** | **130** | **412** | 10 Python skill helpers are outside dependency-cruiser |

Other observed inventory (`git ls-files`/`find`, exact commands in the evidence
page):

- **15 typed modules** (`src/**/*.ts`): `src/capabilities/evidence/{context,store,tdd-signature}.ts`,
  `src/capabilities/exploration/experiment-contract.ts`,
  `src/capabilities/profiles/{activation,builtins,discovery,first-run,model,resolver}.ts`,
  `src/cli/{main,registry,errors}.ts`, `src/cli/commands/capabilities.ts`,
  `src/kernel/contracts/markdown.ts`.
- **108 legacy production `.mjs`** modules (1 `bin/peritia.mjs` + 48 top-level
  `scripts/*.mjs` + 35 `scripts/lib/*.mjs` + 24 `scripts/lib/evals/*.mjs`);
  **2 compatibility wrappers** (`scripts/lib/tdd-signature.mjs`,
  `scripts/lib/evals/speccheck.mjs`).
- **17 non-test portable skill helpers**: 7 `.mjs` (6 bootstrap + 1
  rust-luminary) and 10 Python files under `skills/python-luminary/scripts/`;
  **18** `skills/*/SKILL.md` directories.
- **85 tracked test modules** outside frozen fixtures: 48
  `scripts/lib/*.test.mjs`, 26 `scripts/lib/evals/*.test.mjs`, 9
  `skills/bootstrap-project-harness/scripts/*.test.mjs` and 2 tracked
  standalone tests not wired to any configured glob
  (`scripts/check-staleness.test.mjs`,
  `skills/rust-luminary/scripts/scan.test.mjs`). There are 87 tracked
  `.test.mjs` files in total because 2 are frozen fixture inputs under
  `evals/`; there are zero discoverable `.test.ts` files.
- **Frozen/evidence surfaces:** `evals/` 514 files (17 `cases.md` + 493 fixture
  files + 4 workspace/baseline inputs: `evals/corpus-baseline.json` and three
  files under `evals/rust-luminary/workspaces/above-root-embed/`; 137 parsed
  cases: 135 runnable, 2 manual), tracked `runs/` 241 files,
  `docs/evals/` 184 files (156 Markdown pages), `docs/specs/` 196 Markdown
  files, `docs/decisions/` 12 Markdown files (11 ADRs + `README.md`),
  `contracts/**/fixtures/` 22 files, `scripts/lib/fixtures/` 9 files,
  `scripts/lib/evals/fixtures/stream.jsonl` 1, skill baseline fixtures 6,
  bootstrap templates 46, 3 issue templates and 1 PR template.

**Boundary rules and explicit debt.** `.dependency-cruiser.mjs` defines **10
strict `error` rules**, no warning/info/ignore rules:
`kernel-purity`, `kernel-inward-only`, `cli-library-confinement`,
`no-circular`, `domain-no-eval-lab`, `debt-eval-economics-lab`,
`debt-review-enforcement-e3-verdict`, `skill-scripts-self-contained`,
`repo-runtime-no-skills` and
`debt-implementation-receipt-bootstrap-operational` (lines 24–136). The
`cli-library-confinement` rule (lines 44–50) forbids Commander outside
`src/cli/**`, with the node_modules exclusion refined only for the allowlisted
Commander closure (line 148). There are **4 explicit debt edges across 3
modules**, each verified present in source and each carrying a matching
allowlist rule/removal note:

| Debt edge | Rule | Owner | Evidence / removal condition |
| --- | --- | --- | --- |
| `scripts/lib/eval-economics.mjs` → `scripts/lib/evals/cache.mjs` | `debt-eval-economics-lab` | architecture / eval-harness | Still uses lab identity/canonical helpers; remove with shared evidence/canonical slice |
| `scripts/lib/eval-economics.mjs` → `scripts/lib/evals/runcheck.mjs` | `debt-eval-economics-lab` | architecture / eval-harness | Still uses runcheck infrastructure/repetition helpers; same slice |
| `scripts/lib/review-enforcement-e3.mjs` → `scripts/lib/evals/verdict.mjs` | `debt-review-enforcement-e3-verdict` | architecture / review | Imports lab `stance`; remove when verdict vocabulary leaves the lab |
| `scripts/lib/implementation-receipt.mjs` → `skills/bootstrap-project-harness/scripts/bootstrap-operational.mjs` | `debt-implementation-receipt-bootstrap-operational` | architecture / evidence | Historic reverse import (`evaluateTestRun`); remove after repository-owned pure evaluator/adapter decision |

No cycle exists in the 130-module production graph (`no-circular` rule and
depcruise JSON both show zero cycle modules). Runtime dependency metadata:
`commander@15.1.0` is the only `dependencies` entry (`package.json`), MIT,
`engines node >=22.12.0`, zero transitive runtime dependencies; lockfile
integrity `sha512-cgnQ88TRrWcC7pVq46RzJVRMktu3W2RcbnoidnfBsl1bmDCBwJS/udcIZpKoCrbAYYaCqsz1yZCVIgbIaU3ddQ==`;
lockfile v3 with 81 entries excluding the root and 32 optional platform entries
(`package-lock.json` SHA-256 `2ae60e7b8fef0fa46efb4232635fcdf683046f65d62c439e38c6a19534a7ee80`).
Installed archive closure is 9 files / 129,880 bytes of the 12-file / 207,052
byte installed package (metadata verified in
[`docs/evals/cli-commander-pilot.md`](../../evals/cli-commander-pilot.md)).

### 2.2 Public surfaces, consumers and effect/authority boundaries

| Surface | Current facts | Consumers / protective evidence |
| --- | --- | --- |
| CLI dispatch | `bin/peritia.mjs` is 1,058 lines / 55,905 bytes: 2 top-level commands, 9 nouns, 31 verbs (33 forms), 22 legacy script targets, 39 own help templates (plus 4 capability contexts from `src/cli/**` = 43 frozen help texts), 21 script path constants, 14 `forward()` calls and 6 `hasOwn()` occurrences. `src/cli/**` is 510 lines / 17,511 bytes across 4 strict-TS modules for `capability list|show|doctor`. | Frozen `cli-contract-v1` fixture (SHA-256 `1d48e35c5c4d68b20e491da9b06853166d89a56426b9a47eb9ab8be300b8f955`; 43 help texts, 88 wrapper errors, 12 golden cases, 37 parity cases); `cli-contract.test.mjs` 9 tests; `cli-pilot.test.mjs` 6 tests; `cli.test.mjs` 32 tests; archive consumer smoke. |
| Evidence contract and store | `contracts/evidence/evidence.schema.json` (v1.0.0 JSON Schema 2020-12), pure `scripts/lib/evidence-contract.mjs`, adapter `evidence-adapter.mjs`; project-local store contract `src/capabilities/evidence/store.ts` + adapter `scripts/lib/evidence-store-io.mjs` + read-only projections `src/capabilities/evidence/context.ts` / `scripts/lib/evidence-context.mjs`. | Frozen fixtures under `contracts/evidence/fixtures/` and `scripts/lib/fixtures/`; `evidence-contract`, `evidence-store`, `evidence-store-io`, `evidence-context` tests; `review-integration`; ADR-0002/ADR-0009/ADR-0010. |
| Review and authority boundary | Pure `scripts/lib/review-gate.mjs` assessment; explicit enforced boundary via `review-collector`/`review-enforcement-e3` and `check-review-gate.mjs`; caller-supplied trusted producers/exceptions/required checks/time; no trust uplift from storage or structural validity. | `review-gate.test.mjs`, `review-collector.test.mjs`, `review-enforcement-e3.test.mjs`, `review-integration.test.mjs`; `contracts/review/fixtures/`; `docs/analysis/evidence/enforcement-boundary.md`; ADR-0009. |
| Decision, implementation and spec contracts | `decision-contract.mjs`, `decision-frontier.mjs`, `decision-integrity.mjs`, `decision-replay.mjs`, `implementation-contract.mjs`, `implementation-receipt.mjs`, `spec-contract.mjs`, `domain-projection.mjs`, `experiment-contract.ts`; Markdown remains authoritative and contracts are deterministic projections. | Frozen fixtures `scripts/lib/fixtures/{implementation-contracts,implementation-receipts,spec-contracts,decision-frontiers,experiment-contract}.json` (and schema/testing fixtures); paired tests; ADR-0005/ADR-0006. |
| Activation write path and oracle | Pure `src/capabilities/profiles/activation.ts` (3,561 lines / 128,035 bytes; 97 exports = 45 runtime values + 52 types; imports only `node:crypto`, `./model.ts`, `./resolver.ts`) and effect adapter `scripts/lib/activation-io.mjs` (3,874 lines / 132,460 bytes; 10 exports). CLI path: `bin/peritia.mjs` → `scripts/activation-apply.mjs` / `activation-rollback.mjs` / `capability-profile.mjs` / `project-doctor.mjs` → adapter → pure model. State lives under project-local `.peritia/activation/{backup,receipt,journal}.json`, lock/guard; writes require exact plan digest + `--yes`; plan/doctor are lock-free read-only. | Frozen characterization fixture (SHA-256 `c44c5eda2179f4bead12a7eb4ce6b8163842f9968d8c88fc9dacac89de244640`; 7,372 lines) and `activation-characterization.test.mjs` (8 tests; SHA-256 `7dea468d4550d4a5b405330b620f0d4203ace475bc7aaf51aaf9356953ceb73c`); `activation.test.mjs` 48 tests; `cli.test.mjs`/`first-run.test.mjs`; `release-archive.test.mjs`; `docs/analysis/architecture/activation-characterization.md`; ADR-0010. |
| Portable skills | 18 skill directories; 17 non-test helpers; `skill-scripts-self-contained` rule and archive smoke copy/symlink/standalone cases; one repo → skill debt edge remains. | `validate-skills` 18 clear; `skill-scripts-self-contained`; `release-archive.test.mjs`; `consumer-smoke.test.mjs`; ADR-0007 portability boundary. |
| Release archive / distribution | Node-builtins-only deterministic builder/verifier `scripts/lib/release-archive.mjs` + thin CLI + `scripts/check-consumer-smoke.mjs`; allowlisted 9-file Commander closure with pinned license/integrity/provenance; unsigned; draft-only tag workflow, no published artifact. | `release-archive.test.mjs` 15 tests; `consumer-smoke.test.mjs` 5 tests; fresh smoke 17 checks; ADR-0011; `docs/guides/release-archive.md`; threat model. |
| Tests, seams and fixtures | Model-free `node:test` `.mjs` suites with isolated temp project/HOME/XDG/TMPDIR fixtures and `finally`/`t.after` cleanup; frozen golden fixtures and hashes; public fault hooks for activation (`beforeWrite`, `afterOperation`, `afterWrite` paths in characterization); source-purity/import scans for `activation.ts`, `first-run.ts`, kernel. | 648 lib tests (48 files), 575 eval-harness tests (26 files), 90 bootstrap tests (9 files), 2 sensor parity fixtures; 2 standalone tests are not wired. |
| Effect / authority boundaries | Read-only commands leave trees unchanged and use no model/network; explicit writes are only project-local `init` profile and authorized `activation apply|rollback` with lock/journal/backup/receipt; paid/model execution is explicit and isolated outside CI; callers supply trust/authority; validators report findings, never approval. | Frozen contract golden/parity cases include read-only workspace snapshots; characterization read-only/zero-write snapshots; threat model; ADR-0009/ADR-0010; `docs/architecture.md` rule 8. |

### 2.3 Cohesion, complexity, duplication and change coupling

**Measured size/cohesion facts (not defect judgments).** The largest production
modules are `scripts/lib/activation-io.mjs` (3,874 lines),
`src/capabilities/profiles/activation.ts` (3,561 lines),
`src/capabilities/evidence/context.ts` (3,528 lines),
`scripts/lib/evidence-store-io.mjs` (3,056 lines),
`src/capabilities/evidence/store.ts` (2,269 lines),
`scripts/lib/release-archive.mjs` (1,768 lines),
`scripts/lib/review-gate.mjs` (1,497 lines), `scripts/eval.mjs` (1,459 lines)
and `bin/peritia.mjs` (1,058 lines). The largest test files are
`scripts/lib/activation.test.mjs` (4,992 lines), `cli.test.mjs` (2,341),
`evidence-store-io.test.mjs` (2,227), `evidence-context.test.mjs` (1,562),
`quality-baselines.test.mjs` (1,345) and
`activation-characterization.test.mjs` (1,246). Size alone is not a defect;
the activation characterization records real internal responsibility clusters
and load-bearing seams for the large activation pair. No cyclomatic-complexity
or semantic-cohesion analyzer is installed, so complexity is not claimed as a
measured metric.

**Duplication candidates (measured matches; not proven identical).**
`rg -l "createHash\\(" src scripts --glob '!**/*.test.mjs' --glob '!**/fixtures/**'`
matches 35 production modules; `rg -l "parseArgs\\("` over the same scope
matches 27 production scripts. Several modules define local canonical/digest
helpers with possibly different semantics, for example
`scripts/lib/evidence-contract.mjs:166`,
`scripts/lib/decision-contract.mjs:110`,
`src/capabilities/exploration/experiment-contract.ts:136`,
`src/capabilities/profiles/resolver.ts:153-171`,
`src/capabilities/profiles/discovery.ts:209-223`,
`src/capabilities/profiles/first-run.ts:355-359`,
`scripts/lib/implementation-contract.mjs:31-32`,
`scripts/lib/implementation-receipt.mjs:61-63`,
`scripts/lib/spec-contract.mjs:26-27`,
`scripts/lib/domain-projection.mjs:26`,
`scripts/lib/decision-frontier.mjs:21`,
`scripts/lib/review-gate.mjs:60`,
`scripts/lib/evidence-adapter.mjs:15`,
`scripts/lib/release-archive.mjs:430` and `scripts/lib/evals/cache.mjs:31`.
These are candidate shared-primitive pressure for a bounded consolidation
slice, not evidence that the helpers are interchangeable: ADR-0008/SPEC-0192
require per-module parity fixtures before any unify.

**Change coupling and history (descriptive).** The repository has 1,314
commits. Across the last 120 commits, the most frequently changed files are
documentation/ledger files (`README.md` 34, `docs/roadmap.md` 23,
`docs/strategy/v2/reconciliation.md` 22, `docs/README.md` 22,
`docs/milestones/README.md` 22, `docs/cli.md` 14, `docs/pipeline.md` 11), then
`bin/peritia.mjs` 11, `scripts/lib/cli.test.mjs` 10,
`scripts/lib/activation.test.mjs` 8 and the activation protocol/evidence docs
8; `src/capabilities/profiles/activation.ts` and
`scripts/lib/activation-io.mjs` each appear 7 times. Full-history touch counts
are `bin/peritia.mjs` 16, `activation.ts` 7, `activation-io.mjs` 7,
`release-archive.mjs` 4, `evidence-contract.mjs` 4, `store.ts` 3, `review-gate.mjs`
3, `evidence-store-io.mjs` 2 and the new `src/cli/main.ts` and
`src/capabilities/evidence/context.ts` 1 each. The activation characterization
records that most of its eight 2026-12-18 slices co-changed pure model +
adapter + tests + protocol/evidence docs, with two deliberately narrower
slices. This is history, not a refactor recommendation.

### 2.4 Verification cost and measured evidence

- **Model-free suite cost (observed on this host):** `node --test
  scripts/lib/*.test.mjs` — 648 tests, 648 pass, 0 fail, `duration_ms`
  `78216.07125` first and `77097.983292` on rerun; `scripts/lib/evals/*.test.mjs` —
  575/575 pass, `8612.134625` ms; `skills/bootstrap-project-harness/scripts/*.test.mjs` —
  90/90 pass, `1236.88325` ms; sensor parity 2/2 exit 0. Package `selftest`
  also runs `eval.mjs check`, which reports 137 cases (135 runnable, 2
  manual), 135 fixtures staged, no findings; pipeline `selftest` adds
  `check-evidence` over the local store. Package `selftest` is **not**
  dependency-free under current code: `scripts/lib/release-archive.test.mjs`
  calls `writeRuntimeCheckout(REPO, ...)` (lines 49, 62) and requires the
  installed Commander closure (the full lib suite failed on the fresh worktree
  before offline `npm ci`), and both package and pipeline `selftest` require
  Python for sensor parity. The "selftest stays dependency-free" wording in ADR-0008,
  CONTRIBUTING and the migration rules is stale/needs reconciliation (DR-1).
- **Gate cost:** `npm run --silent boundaries` is 139 modules/412 dependencies
  and completed in the shell observations; the `SPEC-0195` #116-protocol
  baseline measured warm `p50` `92.365` ms for `tsc --noEmit` and `365.375` ms
  for boundaries (5 samples, single host, no threshold). The frozen CLI
  contract test is the most expensive focused oracle: `SPEC-0195` measured a
  `p50` of `17392.139` ms over 3 samples for the 9 tests.
- **Fresh startup observation (7 samples each, isolated HOME/XDG/TMPDIR per
  sample, direct `spawnSync`, no shell, no threshold):** root `--help`
  `p50` 28.172 ms (`min` 26.848, `max` 45.013); `--version` `p50` 25.699 ms
  (`min` 24.567, `max` 53.283); `capability --help` `p50` 61.854 ms (`min`
  59.907, `max` 88.581); invalid `capability show` `p50` 63.447 ms (`min`
  61.372, `max` 109.828, exit 2). Aligned prior `SPEC-0195` rows
  (`docs/evals/cli-commander-pilot.md:161-165`): static root help `p50`
  25.377 ms; pilot `capability --help` `59.661` ms; pilot invalid `capability
  show` `60.019` ms; the pilot evidence has **no** `--version` row (n/a). The
  pre-change base `6cc2440` capability rows (25.974 ms help, 28.3 ms invalid)
  describe pre-pilot static code and are not code-equivalent comparisons. Raw
  samples are retained in both evidence pages; differences are single-host
  noise, not a regression or speedup claim.
- **Fresh archive observation:** building with tag `v1.0.0` and source commit
  `1430e91` produced **633,092 bytes**, 232 manifest entries, SHA-256
  `8a0bff374fdc4d21be8e20e455c6689767e785729eb641531c74a98c07fc6982`;
  two builds were byte-identical; verify reported 0 findings; the consumer
  smoke exited 0 with 17 checks, isolated HOME unchanged and workspace
  cleaned. `SPEC-0195` recorded 633,078 bytes / manifest entries 232 / SHA-256
  `9f83433b80d33985827c825be0094cd2e9aafc05c1aadeb5dc459ae9b2d508ae` at its own
  base/worktree; archive bytes depend on manifest/source metadata and gzip
  environment, so neither value is presented as universal. The extracted
  runtime closure remains 9 files / 129,880 bytes; the smoke's own extracted
  archive SHA-256 was `9f83433b80d33985827c825be0094cd2e9aafc05c1aadeb5dc459ae9b2d508ae`.
- **Prior quality baseline:** `docs/evals/quality-baselines.md` freezes subject
  `846ddb3` with 65 scenarios (60 measured, 4 unmeasured, 1 unsupported) and
  5 advisory budgets (`pending-human`/`not-approved`, all `notEnforced`). It is
  prior evidence, not a current-subject measurement and not a threshold.

## 3. Classification: defects, risks, deliberate tradeoffs, speculation

### 3.1 Measured defects and gaps

1. **Stale current-state wording in the TypeScript migration rules,
   contributor guide and selftest claims.** `docs/analysis/architecture/typescript-migration-rules.md`
   still states "zero runtime dependencies" (line 208), "9 strict `error`
   baseline rules" (lines 240–242), "11 maintained typed modules" (lines 44–63)
   and "future CLI-only confinement … review-checked" (lines 360–365), while
   the repository currently has 15 typed modules, 1 runtime dependency
   (`commander@15.1.0`), 10 error rules and the enforced
   `cli-library-confinement` rule. The page labels its inventory a baseline
   snapshot at `5b7bead` in its header (lines 16–28), but these sentences read
   as current fact. `CONTRIBUTING.md:236-237` likewise says CLI-only imports
   stay "review-checked until a rule covers them". Related stale
   "dependency-free selftest" wording exists in `ADR-0008:67`
   ("`selftest` stays dependency-free"), `CONTRIBUTING.md:888-889`,
   `typescript-migration-rules.md:233`, and the catalog hook profile
   description `scripts/lib/check-catalog.mjs:33`; current package `selftest`
   includes `scripts/lib/release-archive.test.mjs` whose
   `writeRuntimeCheckout(REPO, ...)` (lines 49, 62) requires the installed
   Commander closure and already includes Python sensor parity; pipeline
   `selftest` only adds local-store `check-evidence` relative to package
   `selftest`. These stale claims are classified as
   needs-reconciliation gaps and are not rewritten here (ADR-0008 is accepted
   history; policy changes need a human gate). **Impact:** maintainers can
   apply outdated rules, build/CI prerequisites or gate expectations; severity
   low–medium (docs accuracy, no runtime behavior). **Evidence:** current
   `.dependency-cruiser.mjs:44-50`, `package.json`, `scripts/lib/release-archive.test.mjs:49,62`,
   `scripts/lib/check-catalog.mjs:33,146-164,213-241`, `docs/pipeline.md:66-69`,
   `rg --files src -g '*.ts'`, grep output in the evidence page.
2. **Two tracked test modules are not wired into any gate.**
   `scripts/check-staleness.test.mjs` and
   `skills/rust-luminary/scripts/scan.test.mjs` are tracked `.test.mjs` files
   outside every configured test glob/package script/CI step/pre-commit
   hook/pipeline gate/catalog entry (`docs/analysis/architecture/typescript-migration-rules.md:145,147`
   and current config inspection; `git ls-files '*.test.mjs'`). **Impact:** a
   regression in those two files would not be observed by `selftest`, CI or the
   hook; severity low–medium. **Evidence:** `package.json` scripts, `.github/workflows/skills.yml`,
   `.githooks/pre-commit`, `scripts/lib/check-catalog.mjs`, `docs/pipeline.md`.
3. **Architecture diagram/related-record drift.** `docs/architecture.md` D3
   lists typed capability examples at line 87 without the two evidence typed
   modules `src/capabilities/evidence/context.ts` and `store.ts`, and the
   Related records list omits `ADR-0009` even though review/evidence authority
   boundaries and D5 reference it. **Impact:** reader cannot see all current
   typed modules or the accepted review-enforcement ADR from the canonical
   architecture page; severity low (documentation). **Evidence:**
   `docs/architecture.md:81-109,387-411`; `git ls-files src`.
4. **Historical/out-of-scope stale dependency wording remains.** Historical
   evidence and spike records keep earlier zero-runtime-dependency snapshots
   (`docs/evals/security-baseline.md:128,155`;
   `docs/analysis/architecture/schema-tooling-spike.md:29,364,399,413`) and
   `docs/README.md` still describes the latest *closed* horizon as `V2.27.0`
   with `V2.28.0` active (lines 1–60), because `docs/README.md` is explicitly
   closure/activation bookkeeping and not edited by this spec. This is
   provenance/closure state, not a runtime defect; it is recorded as a known
   gap so it is not mistaken for a current dependency claim.
5. **No measured defect found in the executable gates themselves.** All
   declared model-free gates, the 648-test library suite, typecheck,
   boundaries (0 violations) and the fresh archive/smoke checks passed on
   this host. That does not prove semantic quality, production readiness or
   absence of defects outside the tests.

### 3.2 Risks (likelihood / impact / unknowns / owner)

| Risk | Likelihood | Impact | Unknowns / evidence | Owner |
| --- | --- | --- | --- | --- |
| Activation change blast radius: 3,561-line pure model + 3,874-line adapter with 7 observed change touches and coupled history; latent parity/fault risk on any edit. | Medium | High | Decomposition behavior, performance and fault equivalence unverified; characterization+existing tests cover synthetic cases and SIGKILL but no power-loss or hostile same-user race. (`activation-characterization.md`, `activation.test.mjs` 48 tests) | architecture + activation (#109/#120) |
| Evidence-domain overlap and drift across contract, store, review, assurance and CLI modules; canonical/digest helpers are locally redefined in many modules. | Medium | Medium | No semantic equivalence proof across local helpers; store adapter/query surface is opt-in and #119 export/bundles remain queued. (`schema-typing-inventory.md`, ADR-0010, `rg` counts) | evidence/architecture (#106/#117–#119/#121) |
| Remaining CLI migration: 107 legacy scripts/modules and a 1,058-line dispatcher; one family (4 typed modules) is migrated, the frozen contract is the only broad safeguard. | Medium | Medium | Future family parity/UX drift, startup cost, and any hidden option behavior outside the fixture; frozen fixture covers 43 help/88 errors/12 golden/37 parity cases. | CLI/architecture (#122) |
| Unwired standalone tests and review-only conventions (no automated escape-hatch/style/coverage/mutation checks). | Medium | Medium | Regressions in the 2 unwired tests; `any`/`as`/non-null/`@ts-ignore` conventions and coherent-slice migration rely on review; typed test discovery absent. | pipeline/quality (#110/#123) |
| Platform and live-environment gap: Linux not locally observed, Windows explicitly unsupported; live GitHub CI/release/admin protection, host installs and external consumers unobserved. | Unknown | Medium–High | CI workflow statically targets `ubuntu-24.04`/Node 24; activation fsync/lock/path behavior is host/filesystem-sensitive. No live run in this slice. | CI/quality/release (#110/#111/#71) |
| Supply chain and artifact authenticity: one pinned runtime dependency plus dev toolchain; unsigned archive; no advisory scanner, SBOM, CodeQL/Dependabot or registry-signature verification beyond metadata; `npm ci` needs registry/cache. | Unknown | High | No scanner/attestation claim; `@swc/core` has an install script skipped by `--ignore-scripts`; archive checksum/manifest proves integrity, not authenticity. (threat model lines 360–430) | security/maintainer (#111/#71) |
| Documentation/contract drift recurrence: analysis/canonical docs can lag additive slices; docs-assurance covers 6 canonical documents and exempts historical specs/evals. | Medium | Low–Medium | Stale migration-rule/CONTRIBUTING wording already observed; `docs/README.md` closure bookkeeping deferred; no automatic semantic-drift detector. | docs/architecture/maintainer |
| Performance/regression visibility: only advisory single-host baselines; no threshold or multi-host data; memory unmeasured; archive bytes vary with environment. | Medium | Medium | `quality-baselines` subject is `846ddb3`; fresh startup/archive/suite samples are one host; no CI timing ratchet. | quality/performance (#110/#116) |
| Outcome/behavioural claims remain unmeasured: `#102` external outcomes and live consumer/human trials are absent; historical matrices are not current product outcome evidence. | Unknown | Medium | No paid/model/network draw in this slice; no external participant data; claim boundaries in `docs/evals/coverage.md` and evaluation protocol. | product/maintainer (#102) |

### 3.3 Deliberate tradeoffs (prior decision / evidence / accepted cost)

| Tradeoff | Prior decision / evidence | Accepted cost |
| --- | --- | --- |
| One private Node 24 ESM package, no monorepo/bundler/second runtime; strict TypeScript adopted incrementally for new shared domain logic. | ADR-0007; `typescript-migration-rules.md`; 15 typed vs 108 legacy modules. | Mixed language and 108 legacy `.mjs` modules remain; no bulk conversion; typecheck is a no-emit boundary only. |
| Narrow pure kernel (`src/kernel/contracts/markdown.ts` only) with strict admission instead of a broad shared library. | ADR-0008; boundary rules; 0 kernel dependencies. | Duplicated canonical/digest/parsing helpers remain until an approved shared-consumer slice; no speculative kernel folders. |
| One exact-pinned runtime CLI parser (`commander@15.1.0`, MIT) confined to `src/cli/**` and allowlisted into the archive. | ADR-0011; human-approved direction; `cli-commander-pilot.md`. | Adds a runtime dependency, ~207 KB installed package (9-file runtime closure/129,880 bytes), archive manifest/closure machinery and measured ~34 ms `p50` capability-help overhead vs static wrapper; requires human-gated pin updates and advisory review. Benefit claimed is contract preservation/typed confinement, not speed or fewer lines. |
| Activation kept as a pure model + explicit effect adapter with big files and a characterization oracle before decomposition. | ADR-0007/0008; SPEC-0193; `activation-characterization.md`. | High change coupling/size; pure/adapter separation is file-level while internal clusters are large; decomposition deferred to bounded slices with parity. |
| Project-local filesystem-authoritative evidence store; no DB, daemon, CAS or network service. | ADR-0010; lifecycle inventory; `src/capabilities/evidence/store.ts`. | Scatter and duplicated producer/consumer paths remain until explicit opt-in migration/consolidation; no automatic GC; same-user tamper is out of scope. |
| Pure review assessment separated from an explicit enforced boundary; no PKI/signature/sandbox claim. | ADR-0009; threat model; D5. | Residual same-user handover/TOCTOU trust risk documented; no cryptographic identity; enforcement relies on caller-controlled observation. |
| Deferred Biome/lint/format, property/mutation tests, coverage floors and arbitrary line/type quotas. | SPEC-0153 pilot; SPEC-0192 deferred list; ADR-0007. | Escape-hatch/style/migration discipline is review-checked, not automatically rejected; no coverage or mutation evidence; no formatting gate. |
| Test discovery remains `.mjs` globs only; typed test paths require a separate approved change. | `typescript-migration-rules.md` rule 4; package/CI/catalog wiring. | `.test.ts` is not run automatically; two tracked standalone tests remain unwired; new typed modules rely on `.mjs` tests. |
| Windows explicitly unsupported/unclaimed; Linux and live CI only statically configured locally. | quality-baseline protocol; threat model; CI workflow. | No Windows support or performance claim; Linux runtime/behavior remains unmeasured in local slices; users must reproduce on target host. |
| Harness freeze since SPEC-0081; behavioural/paid evals stay local and out of CI. | `docs/pipeline.md`; evaluation protocol. | No new eval flags/matchers/stages/store schema without human evidence; no automatic model/outcome measurement in CI; #102 needs separate budget. |
| Historical specs/runs/evals/ADRs are provenance and are not rewritten. | repository working agreement; docs-assurance exemptions. | Stale historical wording (for example `docs/evals/security-baseline.md`) remains visible and must be read in its date/time context. |
| D4/D8/D6–D11 diagrams and registry expansion deferred to #114; D1/D2/D3/D5 only today. | V2.26.0 scope; V2.28.0 non-goals; diagram registry. | Some architectural/data/trust views are absent; documentation completeness is partial until #114. |

### 3.4 Speculation / unvalidated ideas (not backlog promises)

- A shared canonical/digest primitive might remove local helper duplication, but
  key-ordering/escaping/digest-domain differences are unmeasured and parity
  fixtures do not exist; treat as a candidate for #121 only after measurement.
- Splitting activation into smaller modules might reduce review cost, but no
  decomposition has been demonstrated to preserve all 97 exports, faults,
  locking, fsync/rename ordering and CLI output.
- Wiring typed `.test.ts` discovery or adding a mutation/property tool might
  improve confidence, but no cost/benefit measurement or tool decision exists
  (#123; new dependency/script/CI change would need a human decision).
- Parallelizing the 648-test suite or splitting the ~17 s CLI-contract oracle
  could shorten feedback, but no bottleneck measurement was taken and no
  runner/CI design is approved.
- D4/D8/D6–D11 diagrams could clarify trust/data/security boundaries, but
  their content, owners and review cost are unplanned; #114 owns that work.
- Windows support or native host adapters could broaden portability, but there
  is no measured consumer demand, platform test evidence or accepted decision.
- Any statement that green model-free gates imply production readiness,
  semantic quality, security cleanliness or external consumer value is not
  supported by this assessment and is explicitly not claimed.

## 4. Debt and risk register

Priorities are relative engineering priority for future grooming, not policy
approval. Every item requires an approved spec/horizon before implementation.

| ID | Kind | Owner | Current subject / evidence | Priority | Next action | Rollback / verification cost |
| --- | --- | --- | --- | --- | --- | --- |
| DR-1 | Debt (docs) | docs/architecture | `typescript-migration-rules.md:208,233,240-242,360-365`; `CONTRIBUTING.md:236-237,888-889`; `ADR-0008:67`; `scripts/lib/check-catalog.mjs:33` stale dependency-free/selftest and current-state wording; `.dependency-cruiser.mjs:44-50`; `package.json`; `scripts/lib/release-archive.test.mjs:49,62`; `docs/pipeline.md:66-69` | P2 | Bounded docs sync after migration/CLI slices: mark snapshot baseline, replace current-state wording and reconcile "dependency-free selftest" claims with actual installed-dependency/Python/local-store prerequisites; no policy change here (ADR/decision changes need human gate) | Revert docs; docs-assurance/link check + review; low |
| DR-2 | Defect (test coverage) | pipeline/CI | 2 unwired tracked tests `scripts/check-staleness.test.mjs`, `skills/rust-luminary/scripts/scan.test.mjs`; package/CI/hook/catalog inspect | P1 | Approved wiring spec or explicit removal; add to a configured glob/CI/catalog and run | Revert config/tests; targeted test + catalog parity; low |
| DR-3 | Debt (docs/diagram) | docs/architecture | `docs/architecture.md:87` omits evidence typed modules; Related records `:387-411` omits ADR-0009 | P2 | Sync D3 typed examples and add ADR-0009 link in a docs slice; do not change rules here | Revert docs; docs-assurance + review; low |
| DR-4 | Debt (boundaries) | architecture/eval-harness/evidence | 4 allowed debt edges across 3 modules (`.dependency-cruiser.mjs:78-101,127-136`; source verified) | P1 | Small bounded slices: move shared canonical/digest primitives or repository-owned test-run evaluator behind parity tests, then delete allowlist entries | Revert source/config; `npm run boundaries`, full lib tests + focused parity; medium |
| DR-5 | Risk/debt (activation) | activation/architecture | `activation.ts` 3,561 lines/97 exports; `activation-io.mjs` 3,874 lines; characterization fixture/test; 7 commit touches | P1 | #120 slices 2–4 under a new spec using characterization; preserve exports/schema/behavior; no schema/CLI change | Revert slice; characterization 8 tests + activation 48 + cli 32 + first-run + release-archive + boundaries; high verification cost |
| DR-6 | Debt (CLI) | CLI/architecture | 107 legacy scripts/modules; `bin/peritia.mjs` 1,058 lines/39 help; only 4 typed `src/cli` modules; frozen contract | P1 | #122 remaining read-only family slices one at a time with golden/pilot/archive proof; UX unchanged | Revert to static wrapper/definitions; cli-contract 9 + cli-pilot 6 + cli 32 + archive/consumer tests; medium-high |
| DR-7 | Debt/risk (evidence) | evidence/architecture | Evidence contract/store/context/review modules + local digest helpers; ADR-0010; #119 queued | P2 | #121 bounded vertical slices + #119 under separate specs; preserve ADR-0002/0009/0010 authority and EV1/EV2 | Revert wrapper/module slice; evidence store/context/contract/review tests + fixtures; medium |
| DR-8 | Risk (measurement) | quality/#116 owner | `quality-baselines.md` frozen subject `846ddb3`; fresh single-host samples in assessment evidence; advisory budgets `notEnforced` | P2 | Re-freeze a future approved baseline on a new subject; keep budgets advisory/human-approved; no CI threshold without human decision | No runtime rollback; re-run protocol + quality-baselines test; low-medium |
| DR-9 | Risk (platform/CI) | CI/quality | No local Linux/Windows run; Windows unsupported; CI workflow static `ubuntu-24.04`; no live admin/CI result observed | P1 | Human-gated #110 CI matrix/run and evidence; document observed platform scope | No product rollback; live CI run evidence; medium |
| DR-10 | Risk (supply chain) | security/maintainer | One runtime dependency + pinned dev tooling; unsigned archive; no scanner/SBOM/CodeQL/Dependabot; threat model lines 360–430 | P1 | Human-gated #111 supply-chain review; exact-pin update policy; no scanner claim without decision | Rollback per ADR-0011 (remove Commander/restore static parser); archive tests + smoke + advisory review; medium |
| DR-11 | Debt (review-only rules) | architecture/quality | Escape-hatch/migration/test-convention rules review-only; `.test.ts` not discovered; no coverage/mutation floor | P2 | #123 property/mutation decision after stable invariants; #110 feedback/coverage decision; no automatic policy layer | Revert tests/tooling; targeted suites + docs; medium |
| DR-12 | Closure/docs gap | docs/maintainer | `docs/README.md` describes closed horizon through `V2.27.0`; historical evidence pages retain old dependency snapshots; docs-assurance covers 6 docs | P3 | Closure/activation bookkeeping human gate (out of scope here); keep provenance pages unrewritten | Revert docs; docs review + docs-assurance; low |
| DR-13 | Outcome gap | product/maintainer | No paid/model/network/consumer outcome draw in this slice; historical coverage matrices are not current outcome evidence | P2 | Separate budget-gated #102 plan with run dirs and claim limits; no present outcome claim | Not applicable; require run evidence and claim review; high cost |

## 5. Architecture, ADR, rules and contributor reconciliation

| Source | Actual state vs source | Gap / action (no policy rewrite here) |
| --- | --- | --- |
| `docs/architecture.md` rules 1–9 | Rule 1 holds (one package, Node 24 ESM, no workspaces/bundler); rule 2 holds (only `src/kernel/contracts/markdown.ts`, zero imports); rule 3 holds at import-graph + targeted source-purity scope (pure modules have no fs/process/network/clock/randomness/model imports); rule 4 holds empirically (`bin/peritia.mjs` thin, 4 pilot modules, Commander confined); rule 5 public interfaces/direction holds with 4 explicit debt edges; rule 6 contracts existing; rule 7 portable skill imports hold with 1 reverse debt; rule 8 read-only/authority tested in goldens/snapshots/threat model; rule 9 executable typecheck/boundaries green, escape conventions review-only. | D3 typed-example list omits `src/capabilities/evidence/{context,store}.ts`; Related records omits ADR-0009 (DR-3). Runtime-value purity beyond import rules has no global analyzer; do not overclaim automated enforcement. |
| `ADR-0007` | Accepted; one package/no build/no bundler holds; incremental strict TS has grown from the first pilot to 15 modules across evidence/exploration/profiles/kernel/cli with 2 compatibility wrappers; no bulk `.mjs` conversion (108 legacy). | No contradiction found. The migration page's snapshot wording needs sync (DR-1); future adds still require real consumers and wrapper parity. |
| `ADR-0008` | Accepted; kernel is narrow and inward (`kernel-purity`/`kernel-inward-only`); boundary gate has 10 strict error rules; debt is exactly the 4 listed edges; `evidence-contract` remains in `scripts/lib` (candidate later kernel/evidence move, not a violation). | Debt edges/removal notes match config/source; consolidation remains DR-4. The line 67 "`selftest` stays dependency-free" claim is stale under current tests/pipeline (DR-1; accepted history not rewritten here). No new debt allowed. |
| `ADR-0009` | Accepted; pure `review-gate.mjs` assessment and explicit enforced boundary/collector are present; caller authority/provenance/no trust uplift documented in threat model/D5; schema validity not authority; no PKI/sandbox claim. | Architecture Related records missing ADR-0009 link (DR-3). Residual same-user risk remains documented, not waived. |
| `ADR-0010` | Accepted; store layout/path contract is pure TS `src/capabilities/evidence/store.ts`; adapter/lifecycle and opt-in review migration exist; read-only discovery/context queries exist; #119 portable bundles/export remain queued and are not claimed. | No architectural conflict; storage remains a contract, not a new layer. Keep #119/#121 separate from current scope. |
| `ADR-0011` | Accepted; `commander@15.1.0` exact pin/lock/integrity/license/zero-transitive verified; `cli-library-confinement` strict rule and positive/negative fixtures; pilot only `capability list|show|doctor`; archive allowlists exact 9-file closure with metadata; no live release/publication. | Historical/analysis pages still state zero runtime deps or future confinement (DR-1/DR-12). No new CLI family migration in this assessment. |
| `typescript-migration-rules.md` | Normative rules plus baseline snapshot; current measured counts differ from the `5b7bead` snapshot (15 typed vs 11; 85 tracked non-fixture tests vs 83; 10 rules vs 9; 1 runtime dependency vs 0). Guardrail test passes and is intentionally additive-tolerant (commit `3b4ad83`). | Sync header/current-state wording and stale `:233` selftest claim in a bounded docs change; do not rewrite historical evidence or loosen rules. |
| `CONTRIBUTING.md` / `AGENTS.md` | Clean-checkout commands, one runtime dependency, gates, contributor paths and external/internal split are present; AGENTS routes policy to `docs/pipeline.md` and gives no approval. | `CONTRIBUTING.md:236-237` stale confinement wording and `:888-889` stale dependency-free selftest wording (DR-1). No new authority/agent layer added. |
| `docs/glossary.md` | Accepted vocabulary aligns with review/evidence/contracts (`Evidence receipt`, `Producer provenance`, `Gate`, `Enforcement boundary`, `SpecContract`, `ImplementationContract`, `Activation`, `Kernel` is architecture-only per ADR-0008). | No contradiction observed; no new term or policy layer proposed here. |
| Reviewer expectations / gates | `docs/pipeline.md` `lint` = validate-skills + npm ci + boundaries; pipeline `selftest` = eval check + evals/lib/bootstrap tests + sensor parity + local `check-evidence` (package `selftest` omits `check-evidence`). Package/pipeline `selftest` currently need installed dependencies for the archive/runtime-checkout tests and Python for sensor parity; the "selftest stays dependency-free" wording in ADR-0008/CONTRIBUTING/migration rules is stale/needs reconciliation (DR-1), not a current intentional difference. CI validate job runs npm ci, boundaries, typecheck, catalog, docs-assurance, validate-skills, eval check, changed-specs (PR only), harness tests with report-only coverage, lib tests, bootstrap tests, sensor parity, consumer smoke and the third-party guard. Catalog parity reports 15 checks/4 profiles/7 intentional differences (`check-evidence-local-only`, `spec-check-pr-only`, `hook-subset`, `legacy-aliases-preserved`, `ci-coverage-flag`, `paid-evals-local-only`, `install-variants`), 0 errors/warnings. | Intentional differences remain (typecheck not in hook; `hook` subset; `selftest` omits typecheck/boundaries/docs-assurance/catalog; `check-evidence` is local-only in `full`/`hook`, skipped in `ci`, so CI does not run it and there is no CI missing-store warning). A missing local eval store warns only for the local `check-evidence` command (`--strict` makes it fatal). Reviewers must run declared gates rather than assume `selftest` covers typecheck/docs/catalog or that CI runs check-evidence. |

## 6. Staged roadmap — bounded candidates only (nothing approved)

**Approval boundary:** this section is a set of implementation candidates, not
an approved backlog, horizon, policy or authority. No item is activated,
merged or authorized by reading this page. Each slice requires its own `ready`
spec with exact `files:`, a human horizon decision in `docs/pipeline.md` when a
new horizon is needed, and normal review/verification. No new agent, policy
layer, merge authority, dependency or tool is implied; any dependency/script/
CI/schema/UX change requires a separate human-approved decision.

Logical order:

| Order | Candidate | Why this order |
| ---: | --- | --- |
| 1 | #120 activation decomposition slices 2–4 | Highest coupling/risk with an existing characterization oracle; pure/adapter slices can be proven without behavior change. |
| 2 | #122 remaining CLI family migration | Frozen golden contract + Commander pilot already establish the migration seam; do one family at a time after activation invariants are stable. |
| 3 | #121 evidence/verification/assurance consolidation | Depends on shared canonical/digest parity and store/query contracts; can remove debt edges and overlap without authority/schema change. |
| 4 | #123 property/mutation tests | Needs stable invariants from #120/#122/#121; use frozen oracles and critical refusal/digest invariants; tooling is separately human-gated. |
| 5 | #114 D4/D8/D6–D11 diagrams | Needs the assessment and settled component/domain boundaries; documentation-only after design decisions. |
| 6 | #110/#111/#71/#70 CI/security/release/admin | Human/admin-gated operational work; live CI/release/admin changes are not locally executable. |
| Separate | #102 budget-gated external outcomes | Paid/model/consumer outcomes are independent, budget-gated and never CI/default; no outcome claim exists today. |

### 6.1 #120 activation decomposition slices 2–4 (characterization-first)

- **Candidate paths:** pure model slices under `src/capabilities/profiles/activation/`
  (for example `wire.ts`, `journal.ts`, `lock.ts`, `revalidation.ts`,
  `apply-rollback.ts`) with `src/capabilities/profiles/activation.ts` kept as
  the public re-export surface; adapter slices behind `scripts/lib/activation-io.mjs`
  as the compatibility wrapper, with any extracted shared effect adapter only
  under `src/adapters/activation/` if reuse justifies it per ADR-0007/0008.
  Entry points stay `scripts/{activation-apply,activation-rollback,capability-profile,project-doctor}.mjs`
  and `bin/peritia.mjs` unchanged. Candidate slice boundaries (one coherent
  move per approved spec): **slice 2** wire/digest/preimage/postimage plus
  journal/recovery/doctor pure groupings; **slice 3** lock model plus
  path-chain/target revalidation pure groupings; **slice 4** adapter
  orchestration/compensation/formatting behind `activation-io.mjs`. These
  boundaries are observations from the characterization responsibility map, not
  an approved decomposition.
- **Public contracts/invariants:** all 97 declared exports (45 runtime + 52
  types) and adapter 10 exports preserved; v1 wire kinds/versions/paths/field
  order/digest domains unchanged; exact apply/rollback/noop/refusal/recovery/
  doctor/lock/revalidation semantics; no schema, CLI, help, exit, state path,
  authority or lock/fsync/rename order change; no new dependency.
- **Protective tests/oracles:** `scripts/lib/activation-characterization.test.mjs`
  (8 tests) against `scripts/lib/fixtures/activation-characterization.json`
  (SHA-256 `c44c5eda…`); preserve every pure digest/CLI/artifact/filesystem/
  read-only/fault snapshot. A slice may update only the pinned baseline
  file-path/line/byte/SHA fields for moved files under the approved spec,
  never snapshot values; `scripts/lib/activation.test.mjs` (48),
  `scripts/lib/cli.test.mjs` (32), `scripts/lib/first-run.test.mjs`,
  `scripts/lib/release-archive.test.mjs` (15), `npm run boundaries`,
  `npx tsc --noEmit`, full lib suite, archive/smoke parity as applicable.
- **Rollback:** revert the slice commit to the previous file layout/wrapper;
  legacy path remains authoritative; no persisted state migration because
  wire format is unchanged. Verification cost: high (activation + contract +
  full suites); restore previous hashes in the same revert.
- **Dependencies:** SPEC-0193 (done), ADR-0007/0008/0010, approved future
  spec/human horizon, #109 owner review.
- **Non-goals:** no new schema/fields/states, no behavior change, no global/
  external mutation, no new adapter framework, no CLI UX/help/dependency
  change, no bulk `.mjs` sweep, no unrelated activation protocol docs rewrite.
- **Stop/refine criteria:** stop and revert/refine if any characterization
  snapshot changes, export/parity differs, source-purity or boundary rule
  fails, a new debt edge is needed, fault/read-only tests fail, an unexplained
  startup/perf regression appears, or the slice needs more than one coherent
  responsibility move.

### 6.2 #122 remaining CLI family migration

- **Candidate paths:** `src/cli/commands/` per remaining family (for example
  `evidence.ts`, `spec.ts`, `implementation.ts`, `review.ts`, `eval.ts`,
  `bootstrap.ts`, `activation.ts`) with `src/cli/main.ts` / `registry.ts` /
  `errors.ts` as the single typed entry; `bin/peritia.mjs` retains thin lazy
  dispatch/help/usage and legacy `scripts/*.mjs` stay authoritative until each
  family has a wrapper/parity proof. Do not add a CLI library beyond the
  accepted Commander pin; no new verb/option/alias/help text.
- **Public contracts/invariants:** frozen `scripts/lib/fixtures/cli-contract-v1.json`
  (SHA-256 `1d48e35c…`; 43 help texts, 88 wrapper-owned errors, 12 golden
  cases, 37 parity cases), all 33 command forms/22 targets, exact exits/stdout/
  stderr/no-child/direct parity/read-only snapshots; Commander confined to
  `src/cli/**` (`cli-library-confinement`); parser callbacks stay
  argv-validate/translate only, no domain/fs/process/network/trust policy.
- **Protective tests/oracles:** `cli-contract.test.mjs` 9 (unmodified),
  `cli-pilot.test.mjs` 6 (native `parseArgs`/static control + positive/negative
  confinement), `cli.test.mjs` 32, `release-archive.test.mjs` 15 and
  `check-consumer-smoke.mjs` 17 checks after each family; `npx tsc --noEmit`,
  `npm run boundaries`, catalog/docs gates; baseline startup evidence with no
  threshold claim.
- **Rollback:** remove the migrated command module and restore its static
  definitions in `bin/peritia.mjs` behind the unchanged legacy scripts; keep
  the frozen fixture green. No state migration; verification medium (contract,
  pilot, CLI, archive/smoke, full lib).
- **Dependencies:** ADR-0011, SPEC-0194/0195 (done), #122 owner, approved
  future spec; #120 work not strictly blocking but logical order is recorded.
- **Non-goals:** no new UX/help/option/verb/alias, no second runtime/bundler,
  no new dependency, no activation/evidence/schema/authority change, no bulk
  all-family rewrite, no live release/publication.
- **Stop/refine criteria:** stop/revert if any frozen contract output/exit/
  no-child/parity changes, fixture hash or golden mutation is needed, archive
  closure or smoke drifts, Commander leaks outside `src/cli`, or a family needs
  UX/schema decisions outside the approved contract; refine to a smaller family
  or static fallback (`util.parseArgs`/wrapper) per ADR-0011.

### 6.3 #121 evidence/verification/assurance consolidation

- **Candidate paths:** typed vertical slices under existing
  `src/capabilities/evidence/` (`receipt.ts`, `store.ts`, `context.ts` or
  split modules with existing paths kept as wrappers) and an explicit
  `src/kernel/evidence/` move only if ADR-0002/ADR-0008 admission and ≥2
  consumers are proven; `scripts/lib/evidence-contract.mjs`,
  `evidence-store-io.mjs`, `evidence-context.mjs`, `review-gate.mjs`,
  `review-collector.mjs`, `check-evidence.mjs` and assertion/assurance scripts
  stay authoritative behind thin compatibility wrappers during any move.
- **Public contracts/invariants:** ADR-0002 evidence vocabulary,
  ADR-0009 assessment vs enforced boundary and producer provenance, ADR-0010
  project-local store layout/immutability/explicit-approval lifecycle, EV1/EV2
  read-only query/pending/context behavior and exit codes; no schema version/
  field change, no trust uplift, no second store/DB/CAS/index/daemon/network,
  no automatic GC or authority.
- **Protective tests/oracles:** `evidence-contract`/`evidence-adapter`/
  `evidence-store`/`evidence-store-io`/`evidence-context` tests, frozen
  contract fixtures (`contracts/evidence/fixtures/` 22 total,
  `scripts/lib/fixtures/*` 9), `review-gate`/`review-collector`/
  `review-enforcement-e3`/`review-integration` tests, `check-review-gate`
  golden/parity cases, `typescript-migration-rules` guardrail, `boundaries`,
  `tsc`, full lib tests; canonical/digest parity fixtures before unifying any
  helper (key order/escaping/digest domains differ).
- **Rollback:** revert vertical slice/wrapper; legacy module paths stay
  importable with original output/digests; no data migration/rehash. Verify
  with targeted evidence/review suites + boundaries + full lib; medium cost.
- **Dependencies:** ADR-0002/0008/0009/0010, SPEC-0173–0175/0189–0191 (done),
  #106/#117–#119/#121 owners, approved future spec.
- **Non-goals:** no broad schema/typed redesign (#106 separate), no #119
  bundles/export/publication, no new authority/trust policy, no store backend/
  service, no historical evidence rewrite, no authority/exit/default change.
- **Stop/refine criteria:** stop/revert if any freeze digest/exit/JSON/authority/
  provenance behavior changes, a new debt edge is added instead of removed, a
  store write/read boundary changes without explicit approval, or scope grows
  beyond one vertical slice; refine to the smallest parity-proven seam.

### 6.4 #123 property-based and targeted mutation testing

- **Candidate paths:** new `.mjs` invariant suites beside existing tests (for
  example `scripts/lib/activation-property.test.mjs`,
  `scripts/lib/evidence-contract-property.test.mjs`,
  `scripts/lib/review-gate-property.test.mjs`,
  `scripts/lib/evidence-store-property.test.mjs`); any external property/
  mutation tool or `.ts` test discovery needs a separate human-approved
  dependency/script/CI/catalog/ADR decision (no tool is authorized here).
- **Contracts/invariants:** canonical/digest determinism and ordering, path
  containment/symlink refusal, activation preimage/postimage/compensation/
  refusal zero-write transitions, review-gate fail-closed/exception semantics,
  evidence store immutability/digest/lineage. Properties must avoid inventing
  new policy and stay within existing semantics.
- **Protective tests/oracles:** existing frozen fixtures/hashes
  (`activation-characterization`, `cli-contract-v1`, contract fixtures) remain
  the oracle; property generators use seeded deterministic cases and temp
  cleanup; targeted mutation findings must be triaged, not turned into
  thresholds. Run focused suites + full lib + boundaries; mutation runs are
  local/bounded and never CI-enforced without a human decision.
- **Rollback:** remove the new tests/tool/config; no runtime change exists;
  verification is the focused/full test cost; low–medium.
- **Dependencies:** stable invariants from #120/#121/#122, #110/#123 owners,
  separate human approval for any new tool/script/CI.
- **Non-goals:** no coverage floor/quota, no new runner/dashboard/global
  store, no automatic gate enforcement, no format/lint adoption, no production
  code behavior change unless a separate approved bug slice.
- **Stop/refine criteria:** stop/refine if property generators are flaky/
  slow, need new dependencies without approval, duplicate existing
  characterization without adding an invariant, or mutation cost exceeds the
  feedback value; keep only bounded high-signal properties.

### 6.5 #114 D4/D8/D6–D11 diagram portfolio

- **Candidate paths:** canonical diagram sources and registry only after a
  design slice names owners/status: `docs/diagrams/README.md` registry rows,
  `docs/diagrams/product-model.svg` (D1 today) or new owner-document Mermaid
  blocks/editable SVG as decided; D4/D8/D6–D11 content is not designed or
  published here; no diagram or registry edit in this spec.
- **Contracts/invariants:** one canonical source per diagram, no duplicated
  Mermaid blocks, accessible text/equivalent, no scripts/external assets in
  SVG, status/current-vs-proposed honesty, docs-assurance checks green, no
  new renderer/dependency/site. #110 noise/authority mapping stays explicit.
- **Protective tests/oracles:** `node scripts/check-docs-assurance.mjs` (6
  canonical docs today; expand only with an approved docs change),
  `scripts/lib/docs-assurance.test.mjs`, link/anchor/registry checks,
  accessible-text review; human rendering review is unverified until a
  viewer is actually used. No semantic diagram proof is claimed.
- **Rollback:** revert diagram/registry/docs commit; docs-assurance + manual
  link read; low cost.
- **Dependencies:** this assessment, ADR-0008/0009/0010 context, #114 owner,
  approved docs spec; D4 waits for design decisions, D6–D11 are later slices.
- **Non-goals:** no docs site/framework/renderer/theme/dependency, no diagram
  publication in assessment, no policy/authority change, no broad DDD folder
  mandate, no invented claims.
- **Stop/refine criteria:** stop/refine if a diagram needs an unapproved
  renderer/plugin, duplicates an existing canonical source, claims unshipped
  boundaries as current, or cannot be validated by existing docs-assurance
  without new tooling.

### 6.6 Remaining #110/#111/#71/#70 CI, security, release and admin items

- **Candidate paths/areas:** `.github/workflows/skills.yml` /
  `.github/workflows/release.yml` (human/admin-gated CI and release changes),
  `SECURITY.md`, `docs/security/threat-model.md`,
  `scripts/lib/workflow-security.mjs`/`workflow-security.test.mjs`,
  `scripts/lib/release-archive.mjs`/tests, `scripts/check-consumer-smoke.mjs`,
  docs/guides/release-archive; #70 native host adapters are conditional/later
  and have no approved implementation path.
- **Contracts/invariants:** workflow least privilege/pinned SHAs/no
  `pull_request_target`/no secrets in PR/fork; draft-only human publish gate,
  no auto-tag/version bump/publication; member supply-chain pins/exact
  integrity; no unsupported host claims; admin/protection settings are
  human-owned and not verifiable locally.
- **Protective tests/oracles:** existing static workflow security tests (in
  the 648 lib suite), catalog parity (15/4/7), release-archive tests 15,
  consumer-smoke tests 5 + 17-check smoke, cache/human review; live CI/release
  run dirs/evidence when a human authorizes a push/tag; no scanner clean
  claim. Live admin/rulesets/branch protection remain human verification.
- **Rollback:** revert workflow/config/doc change; keep prior static checks;
  never weaken gates to make a change pass. Verification after a live action
  requires observed run/evidence; local static tests are not a live proof.
- **Dependencies:** human/admin owner for GitHub settings, release/tag/
  publication, secrets/review; #70 requires separate consumer/evidence and
  design decision; #110/#111/#71 follow-ups are queued.
- **Non-goals:** no automatic publish/tag/version bump, no new dependency or
  scanner/SBOM/CodeQL/Dependabot adoption without decision, no secrets in repo,
  no hosted dashboard/service, no admin mutation by this worker/assessment.
- **Stop/refine criteria:** stop if a change needs repository admin/secrets/
  live network beyond delegated authority, changes gate policy without human
  approval, weakens a security invariant, or cannot produce observed live
  evidence; refine to a human-run procedure or static test.

### 6.7 #102 budget-gated external outcomes (separate)

- **Candidate paths:** a future approved evaluation/outcome spec and local run
  records only; no new runner/flags/matchers (harness freeze), no committed
  external/participant data, no changes to current code or CI in this slice.
- **Contracts/invariants:** explicit budget/authorization before any paid or
  model draw; independent oracle/claim limits; run dirs cited in `docs/evals/`;
  no production/behavioral-superiority/certification extrapolation; existing
  historical matrices remain provenance.
- **Protective oracles:** recorded run evidence, negative/refusal cases, claim
  review; no model/network draw is performed now.
- **Rollback:** runs are local evidence, not runtime state; do not fabricate
  or rewrite history; cost/approval gate is the primary control.
- **Dependencies:** human budget/consumer decision, approved #102 spec/horizon;
  independent of CI gates and not approved by this assessment.
- **Non-goals:** no paid/model/network draw here, no external outcome claim,
  no new runner/store/dashboard, no use of external participant claims.
- **Stop/refine criteria:** do not start without an authorized budget and
  consumer/question; stop if evidence is inconclusive/dirty or would overclaim
  readiness/superiority; refine questions before more draws.

## 7. Related records

- [`docs/architecture.md`](../../architecture.md) — normative rules and
  fitness invariants (no policy change here).
- [`docs/analysis/architecture/quality-attributes-and-readiness.md`](quality-attributes-and-readiness.md)
  — quality-attribute scenarios and readiness matrix.
- [`docs/evals/architecture-assessment.md`](../../evals/architecture-assessment.md)
  — model-free commands, results, raw measurements and limits.
- [`docs/analysis/architecture/typescript-migration-rules.md`](typescript-migration-rules.md)
  — normative TypeScript/migration rules and baseline snapshot.
- [`docs/analysis/architecture/activation-characterization.md`](activation-characterization.md)
  — activation baseline, failure seams and oracle.
- [`docs/analysis/architecture/cli-contract-inventory.md`](cli-contract-inventory.md)
  — frozen CLI contract inventory.
- [`docs/analysis/architecture/schema-typing-inventory.md`](schema-typing-inventory.md)
  and [`schema-tooling-spike.md`](schema-tooling-spike.md) — schema/typing
  inventory and unadopted tooling spike.
- [`docs/decisions/ADR-0007`](../../decisions/ADR-0007-modular-node-typescript-core.md),
  [`ADR-0008`](../../decisions/ADR-0008-narrow-pure-kernel.md),
  [`ADR-0009`](../../decisions/ADR-0009-explicit-review-enforcement-and-provenance.md),
  [`ADR-0010`](../../decisions/ADR-0010-project-local-evidence-store.md),
  [`ADR-0011`](../../decisions/ADR-0011-commander-cli-runtime-dependency.md)
  — accepted decisions referenced by this assessment.
- [`docs/evals/quality-baselines.md`](../../evals/quality-baselines.md),
  [`activation-characterization.md`](../../evals/activation-characterization.md),
  [`cli-contract-inventory.md`](../../evals/cli-contract-inventory.md),
  [`cli-commander-pilot.md`](../../evals/cli-commander-pilot.md),
  [`typescript-migration-rules.md`](../../evals/typescript-migration-rules.md),
  [`architecture-core.md`](../../evals/architecture-core.md),
  [`architecture-boundaries.md`](../../evals/architecture-boundaries.md),
  [`architecture-tooling.md`](../../evals/architecture-tooling.md),
  [`architecture-kernel.md`](../../evals/architecture-kernel.md),
  [`architecture-assurance.md`](../../evals/architecture-assurance.md) — prior
  model-free evidence.
- [`docs/security/threat-model.md`](../../security/threat-model.md),
  [`docs/pipeline.md`](../../pipeline.md), [`CONTRIBUTING.md`](../../../CONTRIBUTING.md),
  [`AGENTS.md`](../../../AGENTS.md), [`docs/glossary.md`](../../glossary.md) —
  security, process, contributor and vocabulary context.
