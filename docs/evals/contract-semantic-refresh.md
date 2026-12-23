# Refreshed contract/schema inventory, semantic delta and APSD #32 handoff — model-free evidence (`SPEC-0226`)

Status: **model-free, read-only evidence** for `SPEC-0226` (`V2.33.0` Phase 1A,
issues `#106`/`#121`, `TASK-252`). The analysis is
[`docs/analysis/architecture/contract-semantic-refresh.md`](../analysis/architecture/contract-semantic-refresh.md).

No model call, network call, paid draw, dependency/package/lockfile/CI/policy
change, production code/schema/contract/fixture change, historical rewrite,
APSD repository change, interchange schema/fields or cross-project fixture
manifest was made. Only the three declared files changed. All inspection and
counts below are static repository inspection at the pinned base commit on one
macOS host; they prove no runtime behavior change.

## Pinned inputs, host and tool versions

| Item | Observed value |
| --- | --- |
| Worktree branch | `pdlc/SPEC-0226-refreshed-contract-schema-inventory-semantic-delta-and-apsd-handoff` |
| Base commit (`git rev-parse HEAD`) | `bdccb0609c2b3360ad3b4e0fb42b8d5cf81b985b` |
| Host / platform | `Darwin 27.2.0 arm64` (single macOS host) |
| Node / npm / Git | Node `v24.22.3`, npm `11.19.1`, Git `2.56.1` |
| Pinned dev tooling (from `package.json`) | `typescript@7.0.2`, `@types/node@24.19.5`, `dependency-cruiser@18.9.1`, `@swc/core@1.16.31`, `fast-check@5.0.1`, `oxlint@1.98.0`, `oxlint-tsgolint@7.1.2000`, `@stryker-mutator/core@10.2.0` |
| Runtime dependency (from `package.json`) | `commander@15.1.0` (only) |
| `node_modules` | absent at start; provisioned locally/offline for the declared selftest with `npm ci --ignore-scripts --no-audit --no-fund --offline --silent` (exit 0; ignored by `.gitignore`; `package.json`/`package-lock.json` unchanged) |
| Peritia PR #133 planning ref read locally | `remotes/origin/docs/semantic-alignment` tip `49d1c54e9bfc00848257eaca10c548dc0af0c116`; proposal file at commit `ad201ee4cd57161ac4f8ca8ed282759e3280e1cf` (`docs/strategy/v2/semantic-alignment.md`, SHA-256 `f66fe5195d0f83c15cdf710f219fbd5f3ddc517b4d7c77ebfb02413cbfed8870`); **not present in base `bdccb06`**; no remote fetch |
| External APSD PR #55 / PDLC #96/#107 content | not fetched (no network); only repo-recorded references read (`docs/milestones/V2.33.0.md`, `docs/strategy/v2/reconciliation.md:1390`, `backlog/tasks/task-252 - ...md`) |

## Exact read-only commands and observed results

Run from the worktree root with `LC_ALL=C`, `TZ=UTC` (where the command prints
or compares text). These are static inspection/count commands; none writes the
repository.

### Revision, host and tool baseline

```sh
git rev-parse HEAD
# bdccb0609c2b3360ad3b4e0fb42b8d5cf81b985b

git status --short
# (empty at start)

git rev-parse remotes/origin/docs/semantic-alignment
# 49d1c54e9bfc00848257eaca10c548dc0af0c116

git rev-parse ad201ee
# ad201ee4cd57161ac4f8ca8ed282759e3280e1cf

git show remotes/origin/docs/semantic-alignment:docs/strategy/v2/semantic-alignment.md | sha256sum
# f66fe5195d0f83c15cdf710f219fbd5f3ddc517b4d7c77ebfb02413cbfed8870  -

git ls-tree -r --name-only HEAD docs/strategy/v2/semantic-alignment.md
# (no path; the proposal file is not in base bdccb06)

node --version      # v24.22.3
npm --version       # 11.19.1
git --version       # git version 2.56.1
uname -srm          # Darwin 27.2.0 arm64
```

### Repository, schema, TypeScript and test counts

```sh
git ls-files | wc -l
# 2693 tracked files

git ls-files '*.json' | wc -l
# 631 tracked JSON files

git ls-files '*.schema.json'
# contracts/evidence/bundle.schema.json
# contracts/evidence/evidence.schema.json

git ls-files 'src/**/*.ts' | wc -l
# 54
git ls-files 'src/**/*.ts' | grep -v '\.test\.ts$' | wc -l
# 52 non-test TS modules (2 typed tests)

find scripts -maxdepth 1 -type f -name '*.mjs' ! -name '*.test.mjs' | wc -l
# 53 top-level scripts/*.mjs (non-test)
find scripts/lib -maxdepth 1 -type f -name '*.mjs' ! -name '*.test.mjs' | wc -l
# 39 scripts/lib/*.mjs (non-test)
find scripts/lib/evals -maxdepth 1 -type f -name '*.mjs' ! -name '*.test.mjs' | wc -l
# 24 scripts/lib/evals/*.mjs (non-test)
# legacy production .mjs total = 53 + 39 + 24 + 1 bin/peritia.mjs = 117

ls scripts/lib/*.test.mjs | wc -l                 # 69
ls scripts/lib/evals/*.test.mjs | wc -l           # 26
ls skills/bootstrap-project-harness/scripts/*.test.mjs | wc -l  # 9
test -f scripts/check-staleness.test.mjs && echo 1 || echo 0   # 1
test -f skills/rust-luminary/scripts/scan.test.mjs && echo 1 || echo 0 # 1
git ls-files 'src/**/*.test.ts' | wc -l           # 2 (context-decomposition, markdown)
find skills -maxdepth 1 -mindepth 1 -type d | wc -l   # 18 skill directories
find skills -name SKILL.md | wc -l                    # 18
find skills -path '*/scripts/*' -type f | wc -l       # 33 skill script files
find skills -path '*/scripts/*.mjs' ! -name '*.test.mjs' | wc -l  # 7 portable JS helpers
```

### Contracts, fixtures and corpus counts (read-only)

```sh
git ls-files contracts | wc -l                         # 50
git ls-files contracts/evidence/fixtures | wc -l       # 11 (8 receipts + schema-parity + bundle-schema-parity + review-ready-cross-repo)
git ls-files contracts/review/fixtures | wc -l         # 13
git ls-files contracts/review/e3 | wc -l               # 22
git ls-files scripts/lib/fixtures | wc -l              # 13
git ls-files skills/bootstrap-project-harness/scripts/fixtures | wc -l # 6
```

```sh
node -e 'const d=require("./contracts/evidence/fixtures/schema-parity.json"); console.log({cases:d.cases.length,golden_vectors:d.golden_vectors.length,regrade_cases:d.regrade_cases.length})'
# { cases: 16, golden_vectors: 17, regrade_cases: 2 }

node -e 'const d=require("./contracts/evidence/fixtures/bundle-schema-parity.json"); console.log({cases:d.cases.length,schema:d.schema,schema_version:d.schema_version,contract:d.contract,runtime:d.runtime})'
# { cases: 32, schema: 'evidence-bundle-schema-parity', schema_version: '1.0.0', contract: 'contracts/evidence/bundle.schema.json', runtime: 'src/capabilities/evidence/bundle.ts#validateBundleManifest' }

node -e 'const fs=require("fs"); const files=fs.readdirSync("contracts/review/fixtures").filter(f=>f.endsWith(".json")); console.log(files.length, files.map(f=>JSON.parse(fs.readFileSync("contracts/review/fixtures/"+f)).expected.decision).sort())'
# 13 [ "allow", "allow", "allow", "deny", "deny", "deny", "deny", "deny", "deny", "deny", "deny", "incomplete", "requires_approval" ]

node -e 'const d=JSON.parse(require("fs").readFileSync("contracts/review/e3/cases.json","utf8")); console.log({schema_version:d.schema_version,protocol:d.protocol,repeat:d.repeat,arms:Object.keys(d.arms),cases:d.cases.length})'
# { schema_version: '1.0.0', protocol: 'SPEC-0129 E3', repeat: 2, arms: [ 'A', 'B' ], cases: 13 }

node -e 'const fs=require("fs"); for (const f of ["decision-frontiers.json","decision-integrity.json","domain-projections.json","implementation-contracts.json","implementation-receipts.json","spec-contracts.json","experiment-contract.json"]) { const j=JSON.parse(fs.readFileSync("scripts/lib/fixtures/"+f,"utf8")); console.log(f, Object.keys(j).map(k=>Array.isArray(j[k])?`${k}:${j[k].length}`:`${k}:${typeof j[k]}`).join(" ")); }'
# decision-frontiers.json schema_version:string validation_cases:25 projection_cases:4 readiness_cases:6
# decision-integrity.json schema_version:string decision_cases:20 glossary_term_cases:9 glossary_document_cases:7
# domain-projections.json schema_version:string item_cases:11 domain_cases:17 glossary_cases:5
# implementation-contracts.json schema_version:string cases:17
# implementation-receipts.json schema_version:string cases:56
# spec-contracts.json schema_version:string cases:11
# experiment-contract.json schema_version:string producer:object description:string cases:13
```

Corpora and repository-document counts:

| Command | Observed result |
| --- | --- |
| `find evals -type f \| wc -l` / `find evals -maxdepth 2 -name cases.md \| wc -l` / `find evals -path '*/fixtures/*' -type f \| wc -l` | 514 / 17 / 493 |
| `find docs/evals -maxdepth 1 -type f \| wc -l` (md / other) | 114 (112 markdown, 2 JSON: `controlled-language-screen.json`, `quality-baselines.json`) |
| `git ls-files docs/evals \| wc -l` | 211 (includes `docs/evals/experiments/**`) |
| `find docs/specs/active -maxdepth 1 -name '*.md' \| wc -l` | 112 |
| `find docs/prompts -name '*.prompt.md' \| wc -l` / `spec_sha` / `contract_sha` | 86 / 86 / 73 |
| `find docs/decisions -maxdepth 1 -name '*.md' \| wc -l` | 16 (15 ADRs + README) |
| `grep -c '^\*\*.*\*\*:$' docs/glossary.md` | 58 accepted term entries (unchanged; not edited) |
| `find docs/analysis -type f \| wc -l` | 480 |
| `git ls-files runs \| wc -l` / top-level / top-level JSON / metrics | 271 / 74 / 73 / 197 |
| `find docs/analysis/semantic-decisions -type f \| wc -l` | 202 = `README.md` + `cases.md` (2) + corpus/cases 80 + corpus/contexts 80 + corpus/`manifest.json` 1 + extension 31 + replay 8 (replay = 1 manifest + 7 payload files; its manifest declares 8 payload entries because `quota` is inline; extension = 12 cases + 12 contexts + manifest + replay manifest + 5 payload files) |
| `find docs/analysis/correction-learning -type f \| wc -l` | 9 = `README.md` + `cases.md` + corpus/ (`manifest.json` + 6 class JSON files totaling 60 cases) |
| `find docs/analysis/controlled-language/arms -name '*.json' \| wc -l` | 12 |
| `find docs/analysis/prose-corpus/fixtures -mindepth 1 -maxdepth 1 -type d \| wc -l` / files | 25 / 125 |
| `find docs/analysis/discovery -maxdepth 1 -type f \| wc -l` / scenarios | 6 / 13 |
| `find docs/analysis/language-readiness -type f \| wc -l` | 20 |
| `find . -path ./node_modules -prune -o -path ./.git -prune -o -path ./.lane -prune -o -name '*.ts' -print \| wc -l` | 68 (54 under `src/`, 13 frozen eval fixture `.ts`, 1 analysis candidate) |

## Declared gates (run in the worktree)

```sh
node scripts/check-docs-assurance.mjs
# ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings
# exit 0

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs
# exit 0

node scripts/spec-contract.mjs --spec docs/specs/active/SPEC-0226-refreshed-contract-schema-inventory-semantic-delta-and-apsd-handoff.md
# SpecContract SPEC-0226 — Refreshed contract/schema inventory, tiered matrix, semantic delta and APSD #32 handoff
# status: implemented | profile: feature | digest: sha256:25517779d9261018d57d555769c8450df3c24c160fee34cd3790ce89e96bf731
# criteria: 6 | obligations: 24 | questions: 0 | accepted risks: 0
# SpecReadiness SPEC-0226: READY
# profile: feature | digest: ... | authorization: false
# no findings
# exit 0
# (final observed output after the Results/status update; the initial ready-state run
#  before editing the spec reported digest sha256:3bb877d6... and the same 6/24/0/0 counts)

npm run --silent selftest
# exit 0 (observed on this host with the pinned offline npm ci closure)
#   eval check: Parsed 137 case(s): 135 runnable, 2 manual; 135 fixture(s) staged. No findings.
#   scripts/lib/evals/*.test.mjs: tests 575, pass 575, fail 0
#   scripts/lib/*.test.mjs: tests 811, pass 811, fail 0
#   skills/bootstrap-project-harness/scripts/*.test.mjs: tests 90, pass 90, fail 0
#   scripts/check-staleness.test.mjs: tests 7, pass 7, fail 0
#   skills/rust-luminary/scripts/scan.test.mjs: tests 4, pass 4, fail 0
#   src/**/*.test.ts: tests 11, pass 11, fail 0
#   sensor parity: 2/2 fixtures in parity

git diff --check
# exit 0 — no output (no trailing whitespace)

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0226-refreshed-contract-schema-inventory-semantic-delta-and-apsd-handoff.md --base HEAD~1
# see "Final verification" below (run on the committed three-file change)
```

## Final verification (committed three-file change)

The initial implementation commit (`96d42a9`) is the parent of the review-fix
commit on the worktree branch (no push). Because the fix is a second local
commit, the three-file dispatch-base diff is confirmed against the dispatch
base `bdccb06`:

```sh
git diff --name-only bdccb06..HEAD
# docs/analysis/architecture/contract-semantic-refresh.md
# docs/evals/contract-semantic-refresh.md
# docs/specs/active/SPEC-0226-refreshed-contract-schema-inventory-semantic-delta-and-apsd-handoff.md

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0226-refreshed-contract-schema-inventory-semantic-delta-and-apsd-handoff.md --base bdccb06
# ok docs/specs/active/SPEC-0226-refreshed-contract-schema-inventory-semantic-delta-and-apsd-handoff.md — contract holds
# exit 0

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0226-refreshed-contract-schema-inventory-semantic-delta-and-apsd-handoff.md --base HEAD~1
# exit 0 (only the expected files-declared-untouched warning for this spec file, because the
# review-fix commit changes the analysis and evidence pages, not this spec)
```

No production code, schema, contract, fixture, dependency, package/lockfile/CI/
policy, authority, frozen artifact or APSD file was changed; `git status
--short` after commit is expected to be empty and the diff against `bdccb06`
is exactly the three declared files above.

## Honest limits and unobserved facts

- **Static, single-host inspection:** counts and paths are a snapshot at
  `bdccb06` on one macOS arm64 host; Linux/Windows, other Node/npm versions,
  live CI, external consumers and remote hosts were not observed. The local
  eval store (`~/.local/share/opencode/evals/runs`) is host state, not
  repository state, and was not audited.
- **No model/network/paid/install-network draw:** zero model calls, network
  fetches, paid draws, run directories or remote installs. `npm ci` was run
  offline (`--offline`) only to materialize the already-locked ignored
  `node_modules` needed by the declared selftest; `package.json` and
  `package-lock.json` were not changed. No `npx tsc --noEmit`,
  `npm run boundaries`, `npm run lint:code`, `npm run security:deps`,
  `node scripts/check-catalog.mjs`, `node scripts/validate-skills.mjs`, paid
  eval or behavioural eval was run in this slice; only the declared gates and
  read-only inspection/count/fixture commands listed above were run.
- **Historical baseline pages are preserved, not corrected:** the V2.22
  `schema-typing-inventory.md` (base `bdcd4d94…`), `typescript-migration-rules.md`
  (base `5b7beade…`) and `domain-context-map.md` (base `14c1cf4…`) contain
  older counts (e.g. one schema, nine TS files, earlier legacy-module/test
  baselines). Current counts here (two schemas, 54 TS files, 117 legacy `.mjs`,
  etc.) are observed facts at `bdccb06` and do not rewrite those records.
- **No schema/type adoption or validation executed:** no JSON Schema validator
  library was installed or run; the two existing schemas and their parity
  fixtures were read/parsed as JSON only; the 32 bundle parity cases and 16/17/2
  evidence parity oracles were counted/read, not re-executed independently here
  (the full selftest ran the repository's own model-free tests, which include
  them). No strict TS type was generated or migrated.
- **Semantic-alignment source is a local unmerged branch:** the PR #133
  proposal was read from the already-present local git ref
  `remotes/origin/docs/semantic-alignment` at `ad201ee`/`49d1c54` (SHA-256
  recorded); it is not in base `bdccb06` and is planning guidance, not an
  accepted ADR/contract. External APSD PR #55 and PDLC #96/#107 content was not
  fetched; mappings involving it are labelled `unknown`/source-limited
  hypotheses.
- **Glossary and historical files untouched:** `docs/glossary.md` was read
  only (58 `**Term**:` entries); no accepted term was added, renamed or edited.
  No V2.22 file, frozen fixture, corpus, prompt, spec, ADR or run record was
  rewritten.
- **Fixture coverage is not schema coverage:** counts demonstrate fixture/golden
  presence; only EvidenceReceipt and EvidenceBundle have published JSON Schema
  parity, and the APSD #32 handoff names uncovered gaps (no profile/activation/
  store/assurance frozen fixtures, no schema parity for other families, no
  cross-project fixture manifest, no interchange schema/fields, no live
  external consumer, no conformance claim).
- **Do not treat this as authority:** the tiered matrix, semantic mappings and
  tier assignments are proposals requiring human approval; nothing here grants
  trust uplift, approval, merge authority or policy change.
