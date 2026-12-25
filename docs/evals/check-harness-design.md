# Check-harness design — evidence page (SPEC-0242)

**Status:** read-only inspection evidence for `SPEC-0242` (`V2.34.0`, `TASK-267`).
It supports [`docs/analysis/architecture/check-harness-owner-map.md`](../analysis/architecture/check-harness-owner-map.md).
It is not an eval run: no model draw, network call or paid draw was performed,
and no live check-harness or subject-check execution ran beyond the declared
model-free repository gates in the spec `tests:`. Nothing here grants approval,
merge, write or execution authority.

## 1. Pinned inputs

- **Baseline commit:** `2530930da02ecebf7b09b928ad02ce7b377522b5` — worktree
  `HEAD`, dispatch start point and `merge-base HEAD main`.
- **Branch:** `pdlc/SPEC-0242-check-harness-design-and-owner-map` (isolated
  worktree; never pushed).
- **Shared `main` ref at inspection time:** `799ebf749ae88fb047f405ad0c5002da2bb2e26f`
  (advanced by unrelated `SPEC-0241` commits). The three-dot diff
  `main...HEAD` resolves against the merge-base `2530930`, so the scope check
  remains exact.
- **Declared files (spec `files:`):**
  `docs/specs/active/SPEC-0242-check-harness-design-and-owner-map.md`,
  `docs/analysis/architecture/check-harness-owner-map.md`,
  `docs/evals/check-harness-design.md`.
- **Issue `#135` scope text:** quoted from the spec Scope section
  (`docs/specs/active/SPEC-0242-check-harness-design-and-owner-map.md:130-165`);
  no network fetch was made.
- **Accepted vocabulary:** `docs/glossary.md` (read only, never edited).
- **Policy and active horizon:** `docs/pipeline.md` (active horizon `V2.34.0`
  at `:16`; `docs/milestones/V2.34.0.md` untouched).
- **Tracked files at baseline:** `2841` (`git ls-files | wc -l`).

Input digests (SHA-256, computed with `shasum -a 256` at the baseline):

| Input | SHA-256 |
| --- | --- |
| `docs/glossary.md` | `2105f8955ee7e1ca849aef57f2fb893b461e466a232bbd855c850897e8d765fe` |
| `docs/pipeline.md` | `53c3ae08fb67d613680ec9ba32efd155c284e8a5085b3e3993ef2e7176a1d937` |
| `scripts/lib/check-catalog.mjs` | `d210781f0c13fba55badc6fe88b10d7b852b65a18642d51bd00678d111ae0891` |
| `src/capabilities/evidence/contract.ts` | `ea228740ade4d3716c236c6f2162bfa0000eff5e60da3de4c9d90359e2654409` |
| `src/capabilities/evidence/eligibility.ts` | `55f581ed52fc64b33aa08e2d76edcd9521f93a5b9fa5f56c7b0e6988190a6595` |
| `src/capabilities/evidence/review-gate.ts` | `1383ce3547253304d2b6b540e7e8f7c2f4fe3dd022ebc054861f5a3fbaf6b6db` |
| `src/adapters/evidence/git-observation.ts` | `b822a3c0717b00877346add673ede46340432ebf85705aaccd3c15050516ca4c` |

No code, test, schema, fixture, dependency, lockfile, CI, policy, glossary,
ADR, architecture normative doc or horizon-manifest file changed.

## 2. Host and tool versions

Observed with `node -v`, `npm -v`, `git --version`, `uname -srm`,
`sw_vers -productVersion` and `./node_modules/.bin/tsc -v`:

| Tool | Version |
| --- | --- |
| Node.js | `v24.22.3` |
| npm | `11.19.1` |
| git | `2.56.1` |
| Local TypeScript (`./node_modules/.bin/tsc -v`) | `7.0.2` |
| OS | Darwin `27.2.0` arm64 / macOS `27.2.1` |

Local dependencies were restored in the worktree with
`npm ci --ignore-scripts --no-audit --no-fund --offline --silent` (exit `0`)
before the declared selftest; it produced no tracked, `package.json` or
lockfile change.

## 3. Read-only commands and observed results

All inspection commands are read-only; none executes a check, modifies source or
calls a model or network.

### 3.1 Repository state

| Command | Observed result |
| --- | --- |
| `git rev-parse HEAD` | `2530930da02ecebf7b09b928ad02ce7b377522b5` |
| `git branch --show-current` | `pdlc/SPEC-0242-check-harness-design-and-owner-map` |
| `git rev-parse main` | `799ebf749ae88fb047f405ad0c5002da2bb2e26f` |
| `git merge-base HEAD main` | `2530930da02ecebf7b09b928ad02ce7b377522b5` |
| `git status --porcelain` (before docs) | empty (clean tracked tree) |
| `git ls-files \| wc -l` | `2841` |

### 3.2 Owner file size and export counts

Exports counted with a static `node -e` scan for top-level
`export (async )?(const|function|type|class|interface) NAME`; lines counted with
`wc -l`. Wrapper facades use re-export blocks, so their `export` count is `0`
and their re-exported symbol counts are listed separately.

| Owner path | Lines | Exports |
| --- | ---: | ---: |
| `scripts/lib/check-catalog.mjs` | 2,399 | 23 |
| `scripts/lib/evidence-contract.mjs` (facade) | 35 | 0 (13 contract + 8 eligibility re-exports) |
| `scripts/lib/evidence-adapter.mjs` | 97 | 6 |
| `scripts/lib/review-collector.mjs` (facade) | 28 | 0 (17 re-exports) |
| `scripts/lib/evidence-store-io.mjs` (facade) | 31 | 0 (18 re-exports) |
| `scripts/lib/review-gate.mjs` (facade) | 25 | 0 (14 re-exports) |
| `scripts/lib/review-enforcement-e3.mjs` | 370 | 25 |
| `scripts/lib/spec-contract.mjs` (facade) | 21 | 0 (11 re-exports) |
| `src/capabilities/evidence/contract.ts` | 458 | 27 |
| `src/capabilities/evidence/eligibility.ts` | 648 | 20 |
| `src/capabilities/evidence/review-gate.ts` | 2,293 | 42 |
| `src/capabilities/evidence/semantic-projection.ts` | 2,247 | 59 |
| `src/capabilities/evidence/store.ts` | 2,269 | 118 |
| `src/capabilities/evidence/bundle.ts` | 3,650 | 72 |
| `src/capabilities/evidence/context.ts` (barrel) | 62 | 0 |
| `src/capabilities/evidence/assurance-projection.ts` | 849 | 13 |
| `src/capabilities/evidence/review-ready.ts` | 1,127 | 12 |
| `src/capabilities/spec/contract.ts` | 777 | 21 |
| `src/adapters/evidence/git-observation.ts` | 1,536 | 35 |
| `src/adapters/evidence/filesystem-io.ts` | 284 | 19 |
| `src/adapters/evidence/store-io.ts` | 3,852 | 37 |
| `src/adapters/evidence/bundle-io.ts` | 2,047 | 9 |
| `src/cli/evidence-registry.ts` | 366 | 24 |
| `scripts/check-docs-assurance.mjs` | 152 | (CLI) |
| `scripts/check-catalog.mjs` | 230 | (CLI) |
| `scripts/check-evidence.mjs` | 244 | (CLI) |
| `scripts/spec-check.mjs` | 150 | (CLI) |
| `scripts/spec-contract.mjs` | 57 | (CLI) |
| `scripts/review-packet.mjs` | 133 | (CLI) |
| `scripts/check-review-gate.mjs` | 582 | (CLI) |

Context modules (`wc -l src/capabilities/evidence/context/*.ts`): `contract.ts`
431, `primitives.ts` 200, `normalize.ts` 143, `assess.ts` 516, `analyze.ts`
945, `projections.ts` 682, `handover.ts` 404, `render.ts` 354 — 8 modules,
3,675 lines total.

### 3.3 Check-catalog data counts

Extracted with `node -e` from the `CHECKS`, `PROFILES`, `EFFECT_CLASSES` and
`LOCAL_ONLY` declarations in `scripts/lib/check-catalog.mjs`:

- `PROFILES` (`:14-35`): 4 — `fast`, `full`, `ci`, `hook`.
- `EFFECT_CLASSES` (`:37`): 3 — `read-only`, `local-evidence-read`,
  `temp-fixture-write`.
- `CHECKS` (`:179`): 20 entries, all `classification: "required"`; effects
  `read-only` 11, `temp-fixture-write` 8, `local-evidence-read` 1.
- `LOCAL_ONLY` (`:697-725`): 3 paid local-only entries — `eval-run`,
  `eval-compare`, `eval-inspect-judge`.
- `TOOL_PREREQUISITES` (`:39`): `node >=24`, runtime dependency
  `commander 15.1.0`, dev toolchain including TypeScript (`package.json:30-32`;
  local `tsc` `7.0.2`).
- `argvFor` `:1429`, `renderShellCommand` `:1931`, `validateCatalog` `:1937`,
  shell-syntax rejection `:1910`, `:1973-1974`.

Catalog importers (`rg -n 'from "[^"]*check-catalog' scripts src`):
`scripts/check-catalog.mjs:19`, `scripts/lib/check-catalog.test.mjs:39`,
`scripts/lib/ci-platform.test.mjs:23`,
`scripts/lib/typescript-migration-rules.test.mjs:23`,
`scripts/lib/test-integrity.test.mjs:27`. No production check-plan resolver
imports it.

### 3.4 Review/evidence boundary observations

- `node scripts/check-docs-assurance.mjs` scope constants
  (`scripts/lib/docs-assurance.mjs:19-33`): `SCOPED_DOCS` has 7 entries
  (`README.md`, `docs/architecture.md`, `contracts/evidence/README.md`,
  `docs/analysis/profiles/activation.md`, `docs/diagrams/README.md`,
  `docs/product/service-blueprint.md`, `CONTRIBUTING.md`) and does **not**
  include `docs/analysis/architecture/**`; `HISTORICAL_EXEMPT` has 3 entries
  (`docs/specs/**`, `runs/**`, `docs/evals/**`).
- `scripts/check-evidence.mjs:5-11` scans only `docs/evals/coverage.md`,
  `docs/evals/discriminating-cases.md` and `docs/evals/*-matrix.md`; this
  evidence page is not swept.
- Evidence CLI family (`src/cli/evidence-registry.ts`): 10 verbs —
  `run`, `audit`, `status`, `list`, `show`, `explain`, `pending`, `context`,
  `export`, `inspect-bundle` (`:16-17`, `EVIDENCE_VERBS` `:226`); all read-only
  except explicit `export` (`:46-58`); exit `0/1/2` semantics in the frozen help
  (`:54-58`); missing-verb message `:16-17`.
- Gate CLI exits: `check-review-gate.mjs` assessment exit `0` for any valid
  computed decision and `2` for errors; `--enforce` exit `0` only for `allow`,
  `1` for `deny`/`incomplete`/`requires_approval`, `2` for errors (`:41-58`).
  `review-packet.mjs` exit `0` complete, `1` incomplete (`subject changed
  during a check`), `2` usage/read/invalid spec (`:15-26`).
  `check-evidence.mjs` exit `0/1/2` (`:32-37`); `check-catalog.mjs` exit
  `0/1/2` (`:11-14`); `spec-contract.mjs` exit `0` valid projection, `2`
  usage/read/malformed spec and never writes or flips status (`:19-21`).
- Contract/identity observations: `contract.ts` `SCHEMA_VERSION = "1.0.0"`
  (`:12`), `OUTCOMES` (`pass|fail|unknown|error|not_applicable`, `:15-20`),
  `EVIDENCE_BASES` (`execution|replay|derived_grading`, `:24-28`),
  `PROVENANCE_LEVELS` (`:40-46`), `PROTECTED_HANDOVER_PROVENANCE` (`:48-50`).
  Collector `commandReceipt` (`git-observation.ts:863-933`) records
  `execution_identity.environment: "unknown"` and `isolation: "unknown"`
  (`:915-921`), `grading_identity.oracle_assertions: "exit==0"` and
  `scoring_policy: "exit-status"` (`:923-928`), stdout/stderr as SHA-256
  digests only (`:910-911`), and outcomes only `pass|fail|error`
  (`DescriptorOutcome`, `:935-941`). Collector closure
  (`:1518-1531`) discloses `environment_identity`, `dependency_identity` and
  `ignored_relevant_closure` as `"unknown"` and `sandbox: "none"`;
  disclosures `environment_identity_unknown` / `dependency_identity_unknown`
  at `:1126-1132`. Skips are represented as incomplete status plus
  `checks_skipped_subject_unverifiable` (`:1284-1291`); receipt reuse
  validation is `validateReceipt` (`git-observation.ts:1215-1222`;
  `eligibility.ts:63-140`).
- Execution bounds: `runDescriptor` (`git-observation.ts:999-1010`) passes only
  command/args/`cwd` (contained via `resolveContainedRealPath`), timeout and
  output bound; `runBoundedCheckProcess` uses `spawnSync` with `shell: false`
  (`:140-146`, `:946`); only fixed Git commands use `gitEnvironment`
  (`:160-166`). `read_only_effect_violation` at `:1422-1434`;
  `subject_changed_during_check` at `:1442-1453`; `approval` accepted at
  `:814-819` and carried into packet checks at `:1499-1502`.
- Gate boundary: `evaluateGate` (`eligibility.ts:153-177+`) takes caller
  `requiredPredicates`/`receipts`/`trustedProducers`/`subject`/`policyDigest`/
  `inputs`/approval; `evaluateReviewGate` (`review-gate.ts:604`) delegates at
  `:692`; `evaluateEnforcedReviewBoundary` (`:1666`) requires separately
  supplied observations and caller authority (`:1736-1750`) and fails closed on
  missing/malformed observations (`:1830-1862`). `regradeEligibility`
  (`eligibility.ts:385`); `classifyProducerProvenance` `:599`;
  `classifyReceiptProvenance` `:620`.
- Semantic projection: `SEMANTIC_ROLE_SOURCES` (`semantic-projection.ts:61-95`)
  maps `obligation_definition` → `Obligation` and records
  `applicability_decision` and `check_execution` as unresolved working labels
  (`:98-121`); `criterion` → `AcceptanceCriterion` as `accepted_distinct`
  (`:75-85`); `SEMANTIC_SUPPORT_KINDS` `:197`; semantic-only support kept
  labeled (`:1515`, `:1578`); method `buildSemanticProjection` `:1293`.
- Context bindings and obligations: `context/normalize.ts:42-102` (obligations
  default kind `AC`, source `caller-supplied`; binding
  `{obligation, predicate, confirmed, confirmedBy, scope}` at `:95-102`);
  `context/analyze.ts:304-349` (`evaluateBindings` requires explicit
  confirmation, `confirmedBy`, and scope containment; reasons
  `unconfirmed-binding`, `missing-binding-confirmation`, `invalid-binding`,
  `missing-current-scope`, `binding-scope-mismatch`);
  `deriveObligations` at `:351` uses caller obligations or packet criteria.
- Spec contract `Obligation`: `src/capabilities/spec/contract.ts:64-74`
  (`{id, modality, quote, text_digest, source, authority{kind:"spec", status},
  applicability{condition, profile}, verification}`); parsing `:432-466`;
  `projectSpecContract` `:565`; `evaluateSpecReadiness` `:636`.
- Projections boundary: `assurance-projection.ts:1-12` (query-only;
  `enforce_eligible` always false), constants at `:26-34`, builder `:717`;
  `review-ready.ts:32-38`, builder `:741`.

### 3.5 Accepted glossary anchors (`docs/glossary.md`, baseline lines)

| Term | Line | Term | Line |
| --- | ---: | --- | ---: |
| Evidence receipt | 9 | AcceptanceCriterion | 77 |
| Subject | 15 | Evidence eligibility | 83 |
| Observation | 20 | ReviewPacket | 89 |
| Predicate result | 25 | ReviewFinding | 95 |
| Producer | 30 | ReviewVerdict | 100 |
| Producer provenance | 35 | ReviewGateDecision | 105 |
| Execution identity | 44 | Semantic support | 111 |
| Grading identity | 50 | Review exception | 118 |
| Derived grading | 56 | Effect class | 124 |
| Gate | 62 | SpecContract | 275 |
| Enforcement boundary | 68 | Obligation | 282 |
| Task profile | 289 | | |

The glossary file was read and hashed, never edited.

### 3.6 Test inventory (static structural count)

Counted with a `node -e` scan (`test(`/`it(` occurrences) and `wc -l`; this is
a structural count, not a claim that each file was individually executed
beyond the declared selftest gate.

| File | Lines | Tests |
| --- | ---: | ---: |
| `scripts/lib/check-catalog.test.mjs` | 1,245 | 11 |
| `scripts/lib/ci-platform.test.mjs` | 496 | 7 |
| `scripts/lib/workflow-security.test.mjs` | 179 | 13 |
| `scripts/lib/docs-assurance.test.mjs` | 902 | 15 |
| `scripts/lib/evidence-contract.test.mjs` | 671 | 13 |
| `scripts/lib/evidence-contract-typed.test.mjs` | 1,508 | 12 |
| `scripts/lib/evidence-adapter.test.mjs` | 142 | 3 |
| `scripts/lib/evidence-adapter-domains.test.mjs` | 1,438 | 9 |
| `scripts/lib/review-collector.test.mjs` | 1,243 | 22 |
| `scripts/lib/evidence-store-io.test.mjs` | 2,227 | 19 |
| `scripts/lib/evidence-store.test.mjs` | 1,245 | 24 |
| `scripts/lib/evidence-store-query-parity.test.mjs` | 333 | 5 |
| `scripts/lib/review-gate.test.mjs` | 1,137 | 18 |
| `scripts/lib/review-enforcement-e3.test.mjs` | 257 | 8 |
| `scripts/lib/evidence-semantic-projection.test.mjs` | 976 | 13 |
| `scripts/lib/evidence-context.test.mjs` | 1,628 | 20 |
| `src/capabilities/evidence/context-decomposition.test.ts` | 882 | 5 |
| `scripts/lib/evidence-bundle.test.mjs` | 1,932 | 16 |
| `scripts/lib/evidence-assurance.test.mjs` | 1,764 | 12 |
| `scripts/lib/evidence-review-ready.test.mjs` | 1,543 | 11 |
| `scripts/lib/spec-contract.test.mjs` | 211 | 14 |
| `scripts/lib/spec-contract-typed.test.mjs` | 1,482 | 11 |
| `src/capabilities/evidence/semantic-projection.test.ts` | 432 | 5 |
| `src/capabilities/evidence/review-contracts.test.ts` | 310 | 2 |
| `src/capabilities/spec/contract.test.ts` | 408 | 2 |
| `scripts/lib/review-integration.test.mjs` | 800 | 10 |
| `scripts/lib/review-schema-parity.test.mjs` | 885 | 7 |
| `scripts/lib/cli-evidence.test.mjs` | 832 | 5 |
| **Total (28 files)** | **27,108** | **312** |

## 4. Citations used by the owner map

The owner map (`docs/analysis/architecture/check-harness-owner-map.md`) states
its ~95 export anchors and ~60 prose line ranges from the baseline. Key anchors
were re-verified against the source at the baseline; the main ones are:

- Catalog and policy: `scripts/lib/check-catalog.mjs:14,37,39,179,695,697,1429,1931,1937`;
  `scripts/check-catalog.mjs:11-14,19`; `docs/pipeline.md:10-11,16,67-71,109`;
  `package.json:20-28,30-32`.
- Evidence contract/bridge: `src/capabilities/evidence/contract.ts:12,15-20,24-28,40,49-50,62,72,92,141,157,418`;
  `scripts/lib/evidence-adapter.mjs:11-13,15,19,39`.
- Adapters: `src/adapters/evidence/git-observation.ts:38-51,140-166,187,458,529,538,607,854,858,863-933,935-941,946,999-1010,1073,1126-1132,1155-1182,1215-1237,1284-1291,1422-1453,1499-1502,1518-1531`;
  `src/adapters/evidence/filesystem-io.ts:102,137,217-254,256`;
  `src/adapters/evidence/store-io.ts:1738,2338,2843,3430,3654`;
  `src/adapters/evidence/bundle-io.ts:545,2005,2045`.
- Review boundary: `src/capabilities/evidence/review-gate.ts:30-47,59,101,114,134,142,182,273,292,404,478,604,692,1666,1736-1750,1830-1862`;
  `scripts/lib/review-enforcement-e3.mjs:19-30,83,106,165,170,230,261,281,344`.
- Gate/spec/semantic: `src/capabilities/evidence/eligibility.ts:63-140,153-177,385,542,579,585,599,620`;
  `src/capabilities/spec/contract.ts:19-25,64-74,432-466,565,636,740,765`;
  `src/capabilities/evidence/semantic-projection.ts:32-36,61-95,98-121,165-395,1293,1515,1578`.
- Store/bundle/context/projections: `src/capabilities/evidence/store.ts:12-13,34,89,201,281,408,631,870,954,1685,1924,1991,2108`;
  `src/capabilities/evidence/bundle.ts:31-34,50,53,619,1079,1553,1909,2915,3538,3603`;
  `src/capabilities/evidence/context/normalize.ts:16,42-102`;
  `src/capabilities/evidence/context/analyze.ts:304-349,351`;
  `src/capabilities/evidence/assurance-projection.ts:26-34,509,717`;
  `src/capabilities/evidence/review-ready.ts:32-39,483,741`.
- Gates/CLI: `src/cli/evidence-registry.ts:16-17,46-58,226,360`;
  `scripts/check-review-gate.mjs:41-58`; `scripts/review-packet.mjs:15-26`;
  `scripts/check-evidence.mjs:5-11,32-37`; `scripts/spec-contract.mjs:19-21`;
  `scripts/lib/docs-assurance.mjs:19-33`;
  `docs/architecture.md:115-136,159,198-205`; `.dependency-cruiser.mjs:46-61`.
- Glossary: lines listed in §3.5.

## 5. Declared model-free gates

The declared verification set in the spec `tests:` is:

1. `node scripts/check-docs-assurance.mjs`
2. `node scripts/check-catalog.mjs`
3. `node scripts/check-evidence.mjs`
4. `node scripts/spec-contract.mjs --spec docs/specs/active/SPEC-0242-check-harness-design-and-owner-map.md`
5. `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0242-check-harness-design-and-owner-map.md --base main`
6. `npm run --silent selftest`

Exact observed outputs and exit statuses of the final gate run are recorded in
the spec `## Results` (`docs/specs/active/SPEC-0242-check-harness-design-and-owner-map.md`).
No behavioural eval, model draw, network call or paid draw was run.

## 6. Honest limits

- Static inspection only. No check was executed except the declared model-free
  gates; no runtime behaviour is claimed beyond the inspected code and the gate
  results.
- Line numbers, export counts, test counts and digests are snapshot-specific at
  baseline `2530930`; they drift after any commit, and `wc -l` vs. an editor's
  final-line newline can differ by one.
- Test counts are structural (`test(`/`it(` occurrences), not a per-file
  execution count; `npm run --silent selftest` is the declared execution gate.
- The owner map's §5 slice queue is **Proposed** only: no slice file exists, no
  slice was implemented, dispatched, approved or closed, and no issue/horizon
  state changed.
- `check-docs-assurance` does not scope `docs/analysis/architecture/**`;
  `check-evidence` does not sweep this page; both facts are recorded, not
  exploited — the map rests on its recorded citations and the declared gates.
- The worktree was never pushed; branch and worktree stay local until the
  human decision.
