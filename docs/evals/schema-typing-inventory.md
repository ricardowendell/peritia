# Schema/typing inventory evidence (SPEC-0177)

Model-free, read-only evidence for the `V2.22.0` schema/typing inventory and
proposed compatibility ownership policy (#106 first bounded deliverable,
required baseline for #108). The analysis is
[`docs/analysis/architecture/schema-typing-inventory.md`](../analysis/architecture/schema-typing-inventory.md).

No model call, network call, paid draw, dependency install/adoption, code/
schema/contract/fixture/policy/CI/history change, migration, rename or tag was
made. This is static repository inspection and the declared test/audit gates;
it proves no runtime behavior change. Fixtures/counts are a snapshot at the
base commit on this host.

Environment: macOS (`darwin`), Node `v24.22.3`, TypeScript `7.0.2` (pinned dev
tooling; `npx --no-install tsc --version`), worktree branch
`pdlc/SPEC-0177-schema-typing-inventory`, base commit
`bdcd4d94f48ea33fec35a49951174871ba659ae9`.

## Commands and results

### Baseline and discovery (read-only)

```sh
node --version
# v24.22.3

git rev-parse HEAD
# bdcd4d94f48ea33fec35a49951174871ba659ae9

git status --short
# (empty at start; worktree clean)

git ls-files | wc -l
# 2293 tracked files at the base snapshot

find . -path ./node_modules -prune -o -name '*.schema.json' -print | LC_ALL=C sort
# ./contracts/evidence/evidence.schema.json

find . -path ./node_modules -prune -o -name '*.json' -print | wc -l
# 568 JSON files

find src -type f -name '*.ts' | LC_ALL=C sort
# src/capabilities/evidence/tdd-signature.ts
# src/capabilities/exploration/experiment-contract.ts
# src/capabilities/profiles/activation.ts
# src/capabilities/profiles/builtins.ts
# src/capabilities/profiles/discovery.ts
# src/capabilities/profiles/first-run.ts
# src/capabilities/profiles/model.ts
# src/capabilities/profiles/resolver.ts
# src/kernel/contracts/markdown.ts
```

Module/file counts:

| Command | Result |
| --- | --- |
| `ls scripts/*.mjs \| grep -v '\.test\.mjs$' \| wc -l` | 42 non-test top-level scripts |
| `ls scripts/lib/*.mjs \| wc -l` / `... \| grep -v '\.test\.mjs$' \| wc -l` | 64 / 29 non-test `.mjs` modules (**35** test files) |
| `ls scripts/lib/evals/*.mjs \| wc -l` / `... \| grep -v '\.test\.mjs$' \| wc -l` | 50 / 24 non-test `.mjs` modules (**26** test files) |
| `find skills -path '*/scripts/*.mjs' -not -name '*.test.mjs' \| wc -l` | 7 skill-local non-test helpers |
| `find bin scripts skills -name '*.mjs' -not -name '*.test.mjs' \| wc -l` | 106 non-test `.mjs` modules (excludes 9 `src/**/*.ts`) |
| `ls scripts/lib/fixtures/*.json \| wc -l` | 7 fixture files |
| `git ls-files contracts \| wc -l` | 47 tracked contract files |
| `git ls-files runs \| wc -l` | 222 tracked run files total |
| `git ls-files runs \| grep -v '^runs/metrics/' \| wc -l` | 72 top-level files |
| `git ls-files runs \| grep -v '^runs/metrics/' \| grep '\.json$' \| wc -l` | 71 `runs/*.json` |
| `git ls-files runs \| grep -v '^runs/metrics/' \| grep -v '\.json$'` | `runs/README.md` |
| `git ls-files runs/metrics \| wc -l` | 150 metrics sidecars |
| `ls docs/evals/*.md \| wc -l` / `*.json` | 66 markdown evidence pages / 1 JSON (`controlled-language-screen.json`) |
| `find docs/analysis -type f \| wc -l` | 464 files |
| `ls docs/prompts/*.prompt.md \| wc -l` | 40 prompt artifacts |
| `grep -l '^spec_sha:' docs/prompts/*.prompt.md \| wc -l` | 40 of 40 carry `spec_sha` |
| `grep -l '^spec:' docs/prompts/*.prompt.md \| wc -l` | 40 of 40 carry `spec` |
| `grep -l '^contract_sha:' docs/prompts/*.prompt.md \| wc -l` | 27 of 40 (13 historical prompts lack `contract_sha`: SPEC-0001, 0003–0006, 0046–0051, 0100, 0102) |
| `ls docs/specs/active/*.md \| wc -l` | 63 active specs |
| `ls docs/decisions/*.md \| wc -l` | 10 ADR/index markdown files |
| `find evals -maxdepth 2 -name 'cases.md' \| wc -l` / `find evals -path '*/fixtures/*' -type f \| wc -l` | 17 skill case files / 493 fixture files |
| `find ~/.local/share/opencode/evals/runs -maxdepth 1 -mindepth 1 -type d \| wc -l` | 563 run directories on this host (local store, not repository state) |

### Contract/fixture/corpus counts (read-only)

```sh
node -e 'const d=require("./contracts/evidence/fixtures/schema-parity.json"); console.log({cases:d.cases.length,regrade_cases:d.regrade_cases.length,golden_vectors:d.golden_vectors.length})'
# { cases: 16, regrade_cases: 2, golden_vectors: 17 }

node -e 'const fs=require("fs"); const files=fs.readdirSync("contracts/review/fixtures").filter(f=>f.endsWith(".json")); console.log(files.length, files.map(f=>JSON.parse(fs.readFileSync("contracts/review/fixtures/"+f)).expected.decision).sort())'
# 13 [ "allow", "allow", "allow", "deny", "deny", "deny", "deny", "deny", "deny", "deny", "deny", "incomplete", "requires_approval" ]

node -e 'const d=JSON.parse(require("fs").readFileSync("contracts/review/e3/cases.json","utf8")); console.log({schema_version:d.schema_version,protocol:d.protocol,repeat:d.repeat,arms:Object.keys(d.arms),cases:d.cases.length})'
# { schema_version: "1.0.0", protocol: "SPEC-0129 E3", repeat: 2, arms: ["A","B"], cases: 13 }
# find contracts/review/e3 -type f | wc -l => 22 files

node -e '... list contracts/evidence/fixtures and scripts/lib/fixtures and bootstrap fixtures ...'
# contracts/evidence/fixtures: 9 files (8 receipt fixtures + schema-parity.json)
# scripts/lib/fixtures: 7 files
#   decision-frontiers.json: 25 validation, 4 projection, 6 readiness cases
#   decision-integrity.json: 20 decision, 9 glossary-term, 7 glossary-document cases
#   domain-projections.json: 11 item, 17 domain, 5 glossary cases
#   experiment-contract.json: 13 cases
#   implementation-contracts.json: 17 cases
#   implementation-receipts.json: 56 cases
#   spec-contracts.json: 11 cases
# skills/bootstrap-project-harness/scripts/fixtures: 6 files
#   apply-baseline.json: 4 scenarios
#   observation-baseline.json: 10 cases
#   operational-baseline.json: 13 test_runs + 6 knowledge_signals + fitness/invariant/advisory
#   plan-baseline.json: 4 fixtures
#   readiness-baseline.json: 4 projects
#   rust-baseline.json: 6 projects
```

Corpora and contracts:

| Family/corpus | Counts observed |
| --- | --- |
| Review frozen fixtures | 13 files; expected gates 3 allow / 8 deny / 1 incomplete / 1 requires_approval |
| Review E3 corpus | 22 files under `contracts/review/e3/`; 13 cases, arms A/B, repeat 2 (52 protocol draws) |
| Evidence fixtures | 9 files; schema-parity 16 differential / 17 golden / 2 regrade |
| Controlled language | 12 arm records in `docs/analysis/controlled-language/arms/`; screen JSON has 48-cell cap, 75 recorded draws, 57 with result |
| Prose corpus | 25 fixture directories; 125 files |
| Semantic decisions | 80 cases + 80 contexts; 202 files under `docs/analysis/semantic-decisions/`; extension 12 cases (31 files including replay); replay 8 files; extension replay 6 files |
| Correction learning | 60 cases across six class files + manifest (7 files) |
| Discovery protocol | 13 scenarios in `scenarios.json`; 7 files under `docs/analysis/discovery/` |
| Eval cases | 137 declared cases across 17 skill `cases.md` files; 493 fixture files |
| Bootstrap artifacts | 6 fixture JSON files (see above); 9 bootstrap test files in `skills/bootstrap-project-harness/scripts/` |
| pdlc sidecars | 71 `runs/*.json` + `runs/README.md` (72 top-level files) + 150 `runs/metrics/*.json`; JSON files external `schema_version: 1` |

Read-only sample inspection of the local eval store confirmed `manifest.json` /
`summary.json`, `cases/<skill>--<case>/result.json`, and transcript paths under
a run directory; the store is host-local and was not mutated or exhaustively
audited.

### Declared tests/audits (run in the worktree)

```sh
node scripts/check-evidence.mjs
# exit 0: 6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b;
# store /Users/wendell/.local/share/opencode/evals/runs

node --test scripts/lib/*.test.mjs
# exit 0: tests 448, suites 0, pass 448, fail 0, cancelled 0, skipped 0,
# todo 0; duration_ms 44881.960458

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0177-schema-typing-inventory.md --base HEAD~1
# exit 0 after the implementation commit: ok docs/specs/active/SPEC-0177-schema-typing-inventory.md — contract holds

git diff --name-only HEAD~1
# docs/analysis/architecture/schema-typing-inventory.md
# docs/evals/schema-typing-inventory.md
# docs/specs/active/SPEC-0177-schema-typing-inventory.md

git status --short
# (empty after commit)
```

The full library test run includes the family tests for evidence, review,
implementation, experiment, profile/activation, spec/decision/domain,
controlled-language, bootstrap-independent helpers, collector, E3 and CLI.
No test file was modified and no test was added in this slice.

## Current schema/typing parity coverage

- **Published JSON Schema:** exactly one file was found:
  `contracts/evidence/evidence.schema.json` (JSON Schema 2020-12, `$id`
  `https://peritia.dev/contracts/evidence/1.0.0/evidence.schema.json`),
  defining `Digest`, `Observation`, `PredicateResult`, `ExecutionIdentity`,
  `GradingIdentity`, `EvidenceReceipt`.
- **EvidenceReceipt parity:** `contracts/evidence/fixtures/schema-parity.json`
  has 16 differential cases with expected schema/runtime validity and named
  runtime codes, 17 canonical string/SHA-256 golden vectors and 2 regrade cases;
  `scripts/lib/evidence-contract.test.mjs` asserts them with a test-only schema
  reader. Duplicate predicate ids are the documented semantic boundary
  (`expected.boundary: "semantic"`: schema `true`, runtime `false`) and the
  schema `$comment` records it. No runtime JSON Schema dependency exists.
- **Other families:** fixture/expectation tests and corpus hashes exist (review
  13, implementation 17 + 56, experiment 13, spec 11, decisions 20/9/7 +
  25/4/6 + 11/17/5 + 80/60/12/8/6, bootstrap 10/4/4/4/6, controlled-language 12,
  prose 25), but there is **no formal JSON Schema, no parity file and no
  published canonical golden-vector file** for them. Their fixtures are test
  inputs/goldens, not schema coverage. `scripts/lib/fixtures/*.json` and
  bootstrap fixture JSON are hand-shaped and validated by JS code only.

## #108 baseline (explicit, no decision taken)

`SPEC-0178`/`#108` can use this as its fixed baseline:

- Only EvidenceReceipt has a published JSON Schema 2020-12 and differential/
  golden/regrade parity; candidate comparison must preserve existing evidence
  behavior, semantic duplicate-predicate boundary and historical digests.
- Frozen review artifacts usable as a small ReviewPacket/Findings/Verdict
  subset: 13 files in `contracts/review/fixtures/` and 13 frozen bundles in
  `contracts/review/e3/cases.json` (with expected decisions/reasons/disclosures);
  neither has a formal schema today.
- Canonical identity today is sorted-key recursive JSON + SHA-256, implemented
  independently in several modules (`evidence-contract`, `review-gate`,
  `spec-contract`, `implementation-contract`/`receipt`, `decision-contract`,
  `decision-frontier`, `domain-projection`, profiles/resolver/activation,
  experiment-contract, bootstrap helpers); 17 EvidenceReceipt golden vectors
  pin existing canonical digests. Existing historical digests must not be
  silently rehashed.
- Candidate library comparison (baseline A, JSON Schema-first + generated TS +
  Ajv B, TypeBox + Ajv C, canonical JSON vs RFC 8785 JCS, licenses/footprint/
  closure/performance/type behavior) and the no-adopt option belong to
  `SPEC-0178`/#108 and a human decision. #106 owns adoption/versioning. This
  slice adopts no tooling/dependency and changes no package/lockfile/CI/policy.

## Limits and honest unknowns

- **Static inspection only:** no live execution of schemas/validators against
  new artifacts, no runtime behavior proof, no migration or compatibility test
  beyond existing fixtures/tests.
- **No model/network/paid/installed-tool run:** zero model draws, zero network
  calls, no package installs, no schema library execution; `SPEC-0178` owns the
  candidate comparison.
- **Snapshot counts:** numbers are from the base commit on this host; the local
  eval store count (563 run dirs) and sample inspection are environment data,
  not repository invariants, and were not exhaustively audited. Historical run
  artifacts have field drift and were not rewritten.
- **Fixture coverage is not schema coverage:** counts demonstrate fixture/golden
  presence, not formal schema/TS completeness or semantic correctness of every
  case; no claim is made that all published evidence families are typed/schemaed.
- **Historical/frozen artifacts:** 13 review fixtures, E3 corpus, evidence/
  parity/golden fixtures, decision/correction/prose corpora, bootstrap fixtures,
  prompts/specs/ADRs, pdlc `runs/*`/`runs/metrics/*` and docs/evals pages were
  read only; nothing was migrated, renamed, rehashed or deleted.
- **Test snapshot:** `node --test scripts/lib/*.test.mjs` was one run on this
  host (448 pass, 0 fail); bootstrap-specific tests and eval-lab tests are
  counted as files but were not separately invoked here because the declared
  tests are the three commands above and no code changed. `lint`'s `npm ci`
  step was not run to honor the no-install/no-dependency-change rule; the
  `check-evidence`/lib-test/spec-check gates and diff check passed.
- **Partial inventory boundary:** adjacent corpora (discovery, prose,
  capability transparency, eval economics, language-readiness spike,
  tdd-signature) were inspected at summary level; this slice did not expand
  every corpus case or historical evidence page into a schema proposal.
