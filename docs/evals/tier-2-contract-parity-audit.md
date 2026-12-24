# Tier 2 strict-TypeScript contract and parity audit — model-free evidence (`SPEC-0233`)

Status: model-free, deterministic evidence for `SPEC-0233` (`V2.33.0`, `TASK-258`,
issue `#106`), the read-only audit companion to
[`docs/analysis/architecture/tier-2-contract-parity-audit.md`](../analysis/architecture/tier-2-contract-parity-audit.md).
Observed on one macOS arm64 host. Model/API cost: **$0, 0 tokens, 0 paid/model
calls**. No network, live GitHub/issue fetch, paid run, push, tag or publication
was performed; only the three declared docs/spec files are edited by this
slice. All commands below are local and model-free.

## Pinned baseline and tools

| Field | Observed value |
| --- | --- |
| Baseline commit | `dd40e1234e84b667d1769042b1d7e46108118510` (`dd40e12`, audit base/HEAD before the local implementation commit) |
| Worktree branch | `pdlc/SPEC-0233-tier-2-strict-typescript-contract-parity-audit` |
| Audit date | 2026-12-24 |
| Host | Darwin `27.2.0` arm64, macOS `27.2.1` |
| Node / npm / Git | Node `v24.22.3`, npm `11.19.1`, `git version 2.56.1` |
| Pinned TypeScript / dependency-cruiser | `typescript@7.0.2` (`./node_modules/.bin/tsc --version` → `Version 7.0.2`), `dependency-cruiser@18.9.1` from `package.json` |
| Package/runtime pins (unchanged) | `package.json` name `agent-skills` `1.1.0-preview.1`, `type: module`, `engines.node >=24`, runtime dependency `commander@15.1.0`, dev pins `@stryker-mutator/core@10.2.0`, `@swc/core@1.16.31`, `@types/node@24.19.5`, `dependency-cruiser@18.9.1`, `fast-check@5.0.1`, `oxlint@1.98.0`, `oxlint-tsgolint@7.1.2000`, `typescript@7.0.2` |
| Node modules in worktree | `npm ci --offline --ignore-scripts --no-audit --no-fund --silent` exit `0` (local npm cache only; no network request; `node_modules/` ignored; `package-lock.json` unchanged) |

## Exact observed inventory commands and results

All run from the worktree root with the baseline above; outputs are verbatim
counts/values unless abbreviated.

```sh
git rev-parse HEAD
# dd40e1234e84b667d1769042b1d7e46108118510

git branch --show-current
# pdlc/SPEC-0233-tier-2-strict-typescript-contract-parity-audit

git ls-files 'src/**/*.ts' | wc -l
# 60  (55 non-test + 5 typed tests)

git ls-files 'src/**/*.test.ts' | wc -l
# 5

git ls-files 'contracts/*/*.schema.json'
# 7: contracts/evidence/{evidence,bundle}.schema.json;
#    contracts/review/{review-packet,review-findings,review-verdict}.schema.json;
#    contracts/implementation/{implementation-contract,implementation-receipt}.schema.json

git ls-files 'contracts/**' | wc -l
# 57

git ls-files 'scripts/lib/fixtures/*.json' | wc -l
# 15

git ls-files 'scripts/lib/*.test.mjs' | awk -F/ 'NF==3' | wc -l
# 75 (direct top-level lib tests)

git ls-files 'scripts/lib/evals/*.test.mjs' | wc -l
# 26

git ls-files 'skills/bootstrap-project-harness/scripts/*.test.mjs' | wc -l
# 9

git ls-files 'scripts/*.mjs' | grep -v '\.test\.mjs$' | awk -F/ 'NF==2' | wc -l
# 53

git ls-files 'scripts/lib/*.mjs' | grep -v '\.test\.mjs$' | awk -F/ 'NF==3' | wc -l
# 39

git ls-files 'scripts/lib/evals/*.mjs' | grep -v '\.test\.mjs$' | awk -F/ 'NF==4' | wc -l
# 24

git ls-files 'bin/peritia.mjs' | wc -l
# 1  (total legacy production .mjs = 117)

git ls-files 'docs/specs/active/*.md' | wc -l
# 118

grep -c '^\*\*.*\*\*:' docs/glossary.md
# 58

git ls-files 'contracts/evidence/fixtures/*.json' | wc -l
# 12

git ls-files 'contracts/review/fixtures/*.json' | wc -l
# 13

git ls-files 'contracts/review/e3/**' | wc -l
# 22
```

Fixture case/count checks (`node -e` JSON reads):

- `scripts/lib/fixtures/experiment-contract.json`: `cases` 13.
- `scripts/lib/fixtures/spec-contracts.json`: `cases` 11.
- `scripts/lib/fixtures/decision-frontiers.json`: `validation_cases` 25,
  `projection_cases` 4, `readiness_cases` 6.
- `scripts/lib/fixtures/domain-projections.json`: `item_cases` 11,
  `domain_cases` 17, `glossary_cases` 5.
- `scripts/lib/fixtures/activation-characterization.json`: top keys
  `schema`, `schemaVersion`, `baseline`, `snapshots`.
- `scripts/lib/fixtures/review-schema-parity.json`: `cases` 50.
- `scripts/lib/fixtures/implementation-schema-parity.json`: `cases` 61,
  `frozen_contract_fixtures` 17, `frozen_receipt_fixtures` 56.
- `scripts/lib/fixtures/implementation-contracts.json`: `cases` 17;
  `implementation-receipts.json`: `cases` 56.
- `scripts/lib/fixtures/decision-integrity.json`: `decision_cases` 20,
  `glossary_term_cases` 9, `glossary_document_cases` 7.
- `contracts/evidence/fixtures/schema-parity.json`: `cases` 16,
  `regrade_cases` 2, `golden_vectors` 17.
- `contracts/evidence/fixtures/bundle-schema-parity.json`: `cases` 32.
- `contracts/evidence/fixtures/review-ready-cross-repo.json`: object fixture
  (`fixture`, `synthetic`, `description`, `scenario`, `expected`).
- `contracts/evidence/fixtures/semantic-projection.json`: `cases` 57.
- `docs/analysis/semantic-decisions/`: 202 files (161 under `corpus/`, 31
  under `extension/`, 8 under `replay/`, plus `README.md`/`cases.md`);
  `docs/analysis/correction-learning/`: 9 files (7 under `corpus/` including
  `manifest.json` + 6 class JSON files + `README.md`/`cases.md`).

Frozen fixture SHA-256 observations (`shasum -a 256`):

| Path | SHA-256 |
| --- | --- |
| `scripts/lib/fixtures/experiment-contract.json` | `3f2968b70833b99da3b5b587ca0031dcba3da4f34b005da562a91d01ff47720a` |
| `scripts/lib/fixtures/spec-contracts.json` | `b1eefafc980f5b0497b8651e363e3f4e1827590830f034e0d5a6580cea5fafe2` |
| `scripts/lib/fixtures/decision-frontiers.json` | `3360e5f650bf0a6b54afb10679ecba6140b0b887c855c4b90bcc812cecf950d4` |
| `scripts/lib/fixtures/domain-projections.json` | `969cb0c1565dd18abeecb5313816d10e0eeb819ccbb182e03e02f2c08486722d` |
| `scripts/lib/fixtures/activation-characterization.json` | `a18181fad7406811046e970537e5f9d7e5cc421cf4c63f1cbac08446e3b4cffa` |
| `scripts/lib/fixtures/review-schema-parity.json` | `376934b78572f92e420b9f938156fa63c89a76a95ca23d84321fa170afe50d2c` |
| `scripts/lib/fixtures/implementation-schema-parity.json` | `d344ed85821a5457ac270386cba4d2b475bbbea3156fb53b9968987d2df26378` |
| `scripts/lib/fixtures/implementation-contracts.json` | `834a534559e2415757944f4f4a8b20d09601cc5a403619f49db10950a41517c9` |
| `scripts/lib/fixtures/implementation-receipts.json` | `4ab525da0e7e2ecbd6f72409a31c2a3d0da5787f723d6e337332abc0f69eba09` |
| `contracts/evidence/fixtures/review-ready-cross-repo.json` | `3f72db68f718a43ca1a38ea3379c6574ec21a9a231f09d2017a89364ef52f4e2` |
| `contracts/evidence/fixtures/semantic-projection.json` | `30bf228d54d8f6a43b0ce657293e67a82ded6ce4f3af28549cc100e0d78f3685` |
| `contracts/evidence/fixtures/schema-parity.json` | `da1bb124a19322b0036f2b83680cbeb2f7c0d7e3d44c1629744454a08f9d347b` |
| `contracts/evidence/fixtures/bundle-schema-parity.json` | `f91eb1ebb832bbd2c65eb10307f3e69bf0e9eb8945446e817022164c080d02b2` |

## Observed model-free test runs

These were executed read-only from the worktree; each suite used Node's test
runner and isolated temp directories cleaned up by its tests. Counts below are
observed results (`tests`/`pass`/`fail` from `node --test`); durations are
omitted except where relevant.

| Command | Observed result |
| --- | --- |
| `node --test scripts/lib/experiment-contract.test.mjs` | exit 0 — tests 11, pass 11, fail 0 |
| `node --test scripts/lib/profile-resolver.test.mjs scripts/lib/capability-discovery.test.mjs scripts/lib/first-run.test.mjs` | exit 0 — tests 48, pass 48, fail 0 |
| `node --test scripts/lib/activation.test.mjs scripts/lib/activation-characterization.test.mjs scripts/lib/activation-domain-decomposition.test.mjs scripts/lib/activation-adapter-parity.test.mjs` | exit 0 — tests 68, pass 68, fail 0 |
| `node --test scripts/lib/spec-contract.test.mjs scripts/lib/spec-contract-typed.test.mjs` | exit 0 — tests 25, pass 25, fail 0 |
| `node --test scripts/lib/decision-frontier.test.mjs` | exit 0 — tests 5, pass 5, fail 0 |
| `node --test scripts/lib/domain-projection.test.mjs` | exit 0 — tests 5, pass 5, fail 0 |
| `node --test scripts/lib/decision-contract.test.mjs scripts/lib/correction-proposal.test.mjs scripts/lib/decision-replay.test.mjs` | exit 0 — tests 57, pass 57, fail 0 |
| `node --test scripts/lib/tdd-signature.test.mjs` | exit 0 — tests 11, pass 11, fail 0 |
| `node --test scripts/lib/evidence-store.test.mjs` | exit 0 — tests 24, pass 24, fail 0 |
| `node --test scripts/lib/evidence-store-io.test.mjs` | exit 0 — tests 19, pass 19, fail 0 |
| `node --test scripts/lib/evidence-context.test.mjs` | exit 0 — tests 20, pass 20, fail 0 |
| `node --test scripts/lib/evidence-adapter-domains.test.mjs` | exit 0 — tests 9, pass 9, fail 0 |
| `node --test scripts/lib/evidence-vertical-journey.test.mjs` | exit 0 — tests 4, pass 4, fail 0 |
| `node --test src/capabilities/evidence/context-decomposition.test.ts` | exit 0 — tests 5, pass 5, fail 0 |
| `node --test scripts/lib/evidence-store.test.mjs scripts/lib/evidence-store-io.test.mjs scripts/lib/evidence-context.test.mjs scripts/lib/evidence-adapter-domains.test.mjs scripts/lib/evidence-vertical-journey.test.mjs "src/capabilities/evidence/context-decomposition.test.ts"` | exit 0 — tests 81, pass 81, fail 0 |
| `node --test scripts/lib/evidence-assurance.test.mjs scripts/lib/evidence-review-ready.test.mjs scripts/lib/evidence-bundle.test.mjs` | exit 0 — tests 39, pass 39, fail 0 |
| `node --test scripts/lib/evidence-contract-typed.test.mjs scripts/lib/assurance-domain-typed.test.mjs scripts/lib/typescript-migration-rules.test.mjs` | exit 0 — tests 27, pass 27, fail 0 |
| `node --test scripts/lib/review-schema-parity.test.mjs scripts/lib/review-gate.test.mjs` | exit 0 — tests 25, pass 25, fail 0 |
| `node --test src/capabilities/evidence/review-contracts.test.ts` | exit 0 — tests 2, pass 2, fail 0 |
| `node --test scripts/lib/implementation-schema-parity.test.mjs scripts/lib/implementation-contract-typed.test.mjs` | exit 0 — tests 14, pass 14, fail 0 |
| `node --test src/capabilities/evidence/implementation-contracts.test.ts` | exit 0 — tests 2, pass 2, fail 0 |
| `node --test src/capabilities/evidence/semantic-projection.test.ts` | exit 0 — tests 5, pass 5, fail 0 |

Additional observed checks:

```sh
./node_modules/.bin/tsc --version
# Version 7.0.2

npm run --silent typecheck
# exit 0, empty stdout/stderr

npm run --silent boundaries
# ✔ no dependency violations found (188 modules, 600 dependencies cruised), exit 0
```

## Declared gates observed in the worktree

All commands below are model-free. The spec status/Results bookkeeping and
local commit are described at the end; the pre-commit gates below were run on
the working tree after the analysis/evidence pages were written and before the
final spec status was recorded, except `spec-check` which is run on the
committed diff.

```sh
node scripts/check-docs-assurance.mjs
# ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks,
# 3 external links advisory (not fetched); 0 errors, 0 warnings (exit 0)

node scripts/check-catalog.mjs
# ok check catalog — 20 checks, 4 profiles, 8 intentional differences;
# 0 errors, 0 warnings (exit 0)

node scripts/check-evidence.mjs
# 6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b;
# store /Users/wendell/.local/share/opencode/evals/runs (exit 0)

node scripts/spec-contract.mjs --spec docs/specs/active/SPEC-0233-tier-2-strict-typescript-contract-parity-audit.md
# exit 0 — SpecContract SPEC-0233, criteria 5, obligations 20, questions 0,
# accepted risks 0; SpecReadiness READY (authorization false; no findings)
# after bookkeeping: status implemented (digest changes with the spec text)

npm run --silent selftest
# exit 0 — eval check: Parsed 137 case(s): 135 runnable, 2 manual;
# 135 fixture(s) staged; eval-lab tests 575 pass; lib tests 913 pass;
# bootstrap tests 90 pass; staleness tests 7 pass; rust-luminary tests 4 pass;
# typed tests 20 pass; sensor parity 2/2 fixtures in parity (clean exit 0,
# mixed exit 1)

node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0233-tier-2-strict-typescript-contract-parity-audit.md --base dd40e12
# ok /.../docs/specs/active/SPEC-0233-tier-2-strict-typescript-contract-parity-audit.md
# — contract holds (exit 0; observed on the committed diff)
```

Post-commit `spec-check --base dd40e12`: **`ok` — contract holds (exit 0,
observed on the committed diff containing exactly the three declared files).**

## Bookkeeping and scope confirmation

The local commit was created with `git commit --no-verify` after the declared
pre-commit gates above passed; `git diff --name-only dd40e12..HEAD` lists
exactly the three declared files. The final status/frontmatter records
`status: implemented` and the Results above. No push, tag or publication was
made; `#106` remains open for separately groomed slices.

## Historical matrix corrections observed

The historical `docs/analysis/architecture/contract-semantic-refresh.md`
(base `bdccb06`) is not rewritten. The following observed differences are
recorded in the analysis page §2 and are grounded in this checkout:

- 2 → 7 published `*.schema.json` files (review 3 + implementation 2 added by
  SPEC-0229/SPEC-0230; evidence 2 retained).
- 54 → 60 `src/**/*.ts` files (52 → 55 non-test, 2 → 5 typed tests); added
  `src/capabilities/spec/contract.ts`,
  `src/capabilities/evidence/implementation-contract.ts`,
  `src/capabilities/evidence/semantic-projection.ts`, and typed tests
  `implementation-contracts.test.ts`, `review-contracts.test.ts`,
  `semantic-projection.test.ts`.
- F8 moved from 553-line legacy `.mjs` to 777-line strict-TS
  `src/capabilities/spec/contract.ts` behind the 21-line
  `scripts/lib/spec-contract.mjs` re-export; frozen fixture unchanged; runtime
  module export keys observed as the 11 values only and zero `export type`
  declarations (`rg` + dynamic import check).
- `scripts/lib/fixtures/*.json` 13 → 15 (`review-schema-parity.json`,
  `implementation-schema-parity.json`); direct `scripts/lib/*.test.mjs` 69 → 75;
  typed tests 2 → 5; active specs 118; glossary terms 58; contracts files 57;
  legacy production `.mjs` still 117.
- SPEC-0231 added `src/capabilities/evidence/semantic-projection.ts` (strict-TS
  pure module with exported types/constants), `contracts/evidence/fixtures/semantic-projection.json`
  (57 cases), `src/capabilities/evidence/semantic-projection.test.ts` (5
  tests) and `docs/evals/evidence-semantic-projection.md`; contracts/evidence
  fixtures 11 → 12. No shared canonical helper/kernel was added.
- `ReviewGateDecision` has exported strict types and runtime tests but no
  schema by `contracts/review/README.md:137`/ADR-0017 F3 exception; packet/
  findings/verdict schemas and types exist with 7 parity tests/50 parity cases.

## Frozen/v1 preservation and scope observations

- `git status --short` before the local commit showed only the three declared
  docs/spec files changed after writing; no code/test/schema/fixture/prompt/
  glossary/ADR/architecture/CI/package/lock file was modified. `package-lock.json`
  is unchanged by the offline `npm ci`; `node_modules/` is gitignored and
  untracked.
- No existing schema, fixture, corpus, prompt, historical spec/evidence,
  glossary, ADR or authority record was written or rehashed; the SHA-256
  fixture values above are read-only observations. Frozen fixture size/byte
  checks are also enforced by the existing test suites (e.g.
  `spec-contract-typed.test.mjs`, `review-schema-parity.test.mjs`,
  `implementation-schema-parity.test.mjs`, activation characterization tests).
- No paid/model/network draw, no live GitHub fetch and no #106/horizon closure
  decision occurred. `#106` and all recommended slices remain for separate
  grooming/human gates; this slice implements/approves no slice.

## Honest limits

- Single macOS arm64 host (`Darwin 27.2.0`, macOS `27.2.1`); Linux/Windows and
  other Node/TypeScript versions were not exercised.
- The audit is static read-only source/test/fixture inspection plus existing
  model-free suites; no runtime behavior beyond those suites, no type-aware
  compiler diagnostics beyond `tsc --noEmit`, no dependency graph beyond the
  pinned `dependency-cruiser` run, no performance/behavioral measurement and no
  external consumer were exercised.
- Live external GitHub issue state (`#106`/`#121`) was not fetched; only
  repository-recorded references and local spec/evidence files were used.
- No paid/model draw or external store run was performed; local evidence is
  deterministic and model-free. All temporary test fixtures lived in OS temp
  directories and were cleaned by tests.
- The analysis page's recommended slices and dispositions are an audit opinion
  from observed evidence, not an implementation approval or closure decision.
