---
id: SPEC-0232
title: StyleSeed assurance comparison and missing regressions
status: implemented
priority: high
profile: feature
milestone: V2.33.0
task: TASK-257
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-24
updated_at: 2026-12-24
source_docs:
  - backlog/tasks/task-257 - evidence-StyleSeed-assurance-comparison-and-missing-regressions.md
  - https://github.com/ricardowendell/peritia/issues/121
  - https://github.com/ricardowendell/peritia/issues/106
  - https://github.com/bitjaru/styleseed/blob/6f890b33f7e0515370dda30f8016634981bc7aff/engine/.claude/skills/styleseed/workflows/ss-score/scripts/evidence-gate.mjs
  - https://github.com/bitjaru/styleseed/blob/6f890b33f7e0515370dda30f8016634981bc7aff/engine/.claude/skills/styleseed/workflows/ss-score/references/gate-run.schema.json
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/decisions/ADR-0009-advisory-review-and-enforced-boundary-separation.md
  - docs/decisions/ADR-0010-project-local-evidence-store-contract.md
  - docs/analysis/evidence/relevance-lineage.md
  - docs/analysis/evidence/collector-boundary.md
  - docs/analysis/evidence/lifecycle-inventory.md
  - docs/evals/evidence-review-ready.md
  - docs/evals/evidence-assurance.md
  - contracts/evidence/README.md
  - src/capabilities/evidence/review-gate.ts
  - src/capabilities/evidence/review-ready.ts
  - src/capabilities/evidence/contract.ts
  - src/capabilities/evidence/eligibility.ts
  - src/adapters/evidence/git-observation.ts
  - scripts/lib/review-collector.test.mjs
  - scripts/lib/review-gate.test.mjs
  - scripts/lib/evidence-review-ready.test.mjs
  - scripts/lib/evidence-assurance.test.mjs
  - scripts/lib/evidence-contract.test.mjs
  - scripts/lib/evidence-vertical-journey.test.mjs
  - scripts/lib/assurance-domain-typed.test.mjs
depends_on: []
blocks: []
files:
  - docs/specs/active/SPEC-0232-styleseed-assurance-comparison-and-missing-regressions.md
  - docs/analysis/evidence/styleseed-assurance-comparison.md
  - scripts/lib/evidence-assurance-comparison.test.mjs
  - docs/evals/styleseed-assurance-comparison.md
tests:
  - node --test scripts/lib/evidence-assurance-comparison.test.mjs
  - node --test scripts/lib/review-collector.test.mjs
  - node --test scripts/lib/review-gate.test.mjs
  - node --test scripts/lib/evidence-review-ready.test.mjs
  - node --test scripts/lib/evidence-assurance.test.mjs
  - node --test scripts/lib/evidence-contract.test.mjs
  - node --test scripts/lib/evidence-vertical-journey.test.mjs
  - node --test scripts/lib/assurance-domain-typed.test.mjs
  - node --test scripts/lib/evidence-semantic-projection.test.mjs
  - node --test scripts/lib/property-invariants.test.mjs
  - node --test scripts/lib/release-archive.test.mjs
  - node --test scripts/lib/review-schema-parity.test.mjs
  - node --test "src/**/*.test.ts"
  - node --test scripts/lib/*.test.mjs
  - npm run --silent typecheck
  - npm run --silent lint:code
  - npm run --silent boundaries
  - npm run --silent release:check
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - npm run --silent selftest
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0232-styleseed-assurance-comparison-and-missing-regressions.md --base HEAD~1
---

# SPEC-0232: StyleSeed assurance comparison and missing regressions

> **V2.33.0 `#121` Design skills research follow-up under `ADR-0008`/`ADR-0009`.**
> Compare the pinned StyleSeed evidence gate and gate-run schema against the
> existing Peritia assurance slice as concrete reference material, not a second
> kernel; characterize what the pinned upstream files actually enforce (scoped
> source inventory, opaque manifest-supplied hash/identity fields, report
> digest/bytes attachment, required scenario completeness, historical integrity
> versus present eligibility and exact human acceptance binding) and what they
> do not model (dependency closure/unknown-dependency fallback is Peritia-only
> against the pinned files), record cost comparison and explicit
> retain/remodel/defer rationale, add only the missing model-free regression for
> the `#121` named scenarios, and change no runtime behavior, schema, storage,
> CLI, dependency, authority or historical artifact.

## Purpose

The 2026-12-21 `#121` Design skills research refinement asks for a concrete
comparison against StyleSeed's actual gate implementation and gate-run schema
plus only missing regressions (tampered attached report, relevant versus
unrelated dirty edit, transitive input, changed check method, empty/skipped
required scenario, superseded acceptance, unknown dependency closure
conservative fallback) and cost comparison with the existing implementation;
`#119` exports and PDLC `#99` consume, retain authority and compatibility. The
subsequent V2.33.0 slices delivered strict contract/type work, the semantic
projection/closure slice and most assurance negative behavior; no pinned
StyleSeed comparison exists and a check-method-change reuse regression is not
yet represented explicitly. `#121` stays open for this follow-up. This slice is
read-only comparison and regression coverage: it adds no second kernel, no
upstream adoption and no runtime change.

## User Outcome

A maintainer receives a pinned, reproducible comparison of StyleSeed's actual
gate implementation and gate-run schema against the existing Peritia evidence
and review assurance slice, with exact property-by-property mapping, exact
existing-test citations for scenarios already covered, the single missing
changed-check-method regression added only where no existing test proves the
behavior, an honest static/local cost comparison with stated limits, and an
explicit conclusion that Peritia retains its own implementation, authority
boundary and compatibility without vendoring, importing or redesigning a second
kernel. `#121` can then close with evidence rather than assertion.

## Scope

- The implementation MUST pin the read-only upstream reference to
  `https://github.com/bitjaru/styleseed` commit
  `6f890b33f7e0515370dda30f8016634981bc7aff` and record these exact observed
  files: `engine/.claude/skills/styleseed/workflows/ss-score/scripts/evidence-gate.mjs`
  (`18,413` bytes, `358` lines, SHA-256
  `94d5e8dffc92cf9c3f652cc5c113d21f42090eb9fcd4d1367d2546ed369021ff`),
  `engine/.claude/skills/styleseed/workflows/ss-score/references/gate-run.schema.json`
  (`1,738` bytes, `33` lines, SHA-256
  `6327078f855176822d6e3f4013ddf6bf23849633c072565e5a3a2f79518d7181`) and its
  imported `engine/.claude/skills/styleseed/workflows/ss-score/scripts/evidence-contract.mjs`
  (`16,257` bytes, `278` lines, SHA-256
  `ec432e45f22bfd83d9d5d6e6d6b07bc4c776b4d6ccfa80f89a9fcc386f0f4b9b`);
  upstream files MUST NOT be copied, vendored, imported or added to the
  repository, package, archive or tests, and tests MUST NOT access the network.
- The implementation MUST create
  `docs/analysis/evidence/styleseed-assurance-comparison.md` as the single
  comparison analysis artifact: it MUST include the pinned upstream
  identity/hashes/bytes/line counts; a property-by-property matrix mapping each
  characterized mechanism to actual Peritia owners, symbols and existing test
  citations with an explicit disposition and limits; the full coverage table;
  the static/local cost comparison; explicit retain/remodel/defer rationale;
  explicit limitations; and the statement that this is reference comparison
  only, not a second kernel, adoption, conformance claim or authority grant.
- The comparison MUST characterize what the pinned upstream files actually
  enforce and MUST NOT attribute unobserved mechanisms to them: scoped source
  inventory (`sourceInventory` source roots, regular-file/symlink/hardlink/
  case-collision checks and caps, inventory hash/bytes); manifest-supplied
  opaque `methodHash`/`validationHash`/`bundleHash`/`bundleBytes` checked only
  for equality/staleness against the manifest plus bound clean
  `repositoryRevision` and recomputed source inventory (the pinned gate-run
  schema has no policy field and the pinned files do not compute or expose
  hash preimage semantics, tool/config/policy/context identity or dependency
  closure); report attachment digest/byte counts (`reportSha256`,
  `reportBytes`, report revalidation and functional output digest agreement);
  per-gate required scenario completeness (functional non-empty/all-pass/
  required ids, visual required renders and hard/blocking findings, temporal
  required/reduced-motion scenarios, deterministic hard/blocking findings);
  historical integrity versus present eligibility (manifest/inventory
  staleness, bundle/byte snapshot checks, immutable historical records not
  present eligibility); and human acceptance bound to exact verified evidence
  via `evidenceHash` over method/validation/bundle/implementation/report
  digests and not transferable.
- The comparison MUST explicitly state that the pinned StyleSeed gate/schema
  files have **no** dependency-closure model and no unknown-dependency fallback
  mechanism; conservative unknown-dependency closure is Peritia-only against
  this reference and MUST be mapped with a Peritia citation and a
  `partial`/`not-applicable` (not equivalent) StyleSeed-side disposition.
- The comparison MUST map each pinned mechanism above to its existing Peritia
  counterpart(s): collector working-tree subject digest, spec/diff binding,
  explicit ignored/unknown closure, symlink/submodule handling and limits;
  Peritia derived `reviewPolicyDigest` over spec digest and normalized check
  descriptors, execution/grading identity and producer trust allowlist;
  review-ready/evidence bundle/receipt digest and exact-bytes/canonical-json
  validation and tamper handling; review-gate/review-ready required
  checks/predicates where missing/not-applicable/unknown/skipped never pass;
  stale subject/spec/policy/diff, immutable stored runs and assessment-only
  authority; separately supplied caller exceptions bound to
  predicate/subject/spec/scope/expiry that only yield `requires_approval`, never
  allow; and Peritia review-ready/semantic-projection conservative
  unknown/missing input/lineage closure precedence. The comparison MUST NOT
  overclaim equivalence: where Peritia has no direct counterpart (for example
  visual/code/temporal scoring or a human acceptance report artifact) it MUST
  record `not-applicable`, `partial` or an explicit Peritia limitation rather
  than inventing coverage, and where Peritia is stronger or more restrictive it
  MUST state the concrete difference with code/test citations.
- The comparison analysis MUST include a concrete coverage table for every one
  of these `#121` regression scenarios: tampered attached report; relevant
  versus unrelated dirty edit; transitive input; changed check method;
  empty/skipped required scenario; superseded acceptance; unknown dependency
  closure conservative. Each row MUST be labeled `covered-by-existing` with the
  exact existing test file and test name, or `regression-added` with the new
  test file and test name and a note that it was missing before this spec; no
  duplicate regression may be added for a scenario already proven by an
  existing named test.
- The implementation MUST add exactly one missing regression in the new
  model-free test `scripts/lib/evidence-assurance-comparison.test.mjs` for the
  changed check method scenario: when an existing fresh receipt was produced
  for a check descriptor and the normalized check method (for example command
  arguments) changes for the same check id, the collector MUST NOT reuse the
  old receipt (its changed policy digest is rejected, with `policy_mismatch`
  surfaced as the non-reuse reason), the changed descriptor MUST execute fresh,
  and the resulting packet/collection MUST reflect the new policy digest and
  new receipt rather than the old result; the test MUST be deterministic,
  model-free, use only existing modules and temp-only state, and remove
  temporary files in `finally`; no other regression may be added unless an
  actual gap is discovered, in which case the implementer MUST stop and report
  the blocker rather than expanding scope.
- The implementation MUST create
  `docs/evals/styleseed-assurance-comparison.md` with exact model-free
  commands/results/counts, the pinned upstream files/hashes/bytes/lines, the
  observed local cost/timing measurements for the comparison test and focused
  existing assurance suites, the scenario coverage matrix and honest limits
  (single macOS host, descriptive sample only, upstream gate not executed, no
  benchmark/statistical claim, no network/model/paid draw, no runtime behavior
  or authority change). The cost section MUST compare static footprint
  (upstream bytes/lines and function/import surface versus Peritia owner
  modules/test counts) and measured local model-free test observations, and
  MUST state that StyleSeed was not executed end-to-end and that the
  comparison is static plus single-host descriptive timing, not a controlled
  benchmark, performance or adoption claim.
- The implementation MUST NOT change runtime/CLI/validator/gate/collector/
  review-ready/assurance/semantic/contract/store behavior, schemas, versions,
  frozen fixtures/E3/review fixtures/prompts/glossary/ADR/policy/authority,
  package/lock/CI, or add a dependency, fixture, schema family, store, graph,
  wrapper, verb, generated type/build step or copied upstream code; no
  network/model/paid draw is required by tests or gates. Within implementation
  scope only the four declared files may change; `backlog/` task metadata and
  closure are process metadata outside the implementation declared-file diff
  check.
- The implementation MUST update this spec's Results and `status: implemented`
  only after all declared gates pass in the worktree.

## Non-Goals

- No second kernel, upstream code/schema/fixture import or vendoring, StyleSeed
  adoption, package/dependency addition, CLI/verb, schema family, store, graph
  engine, auto-fix, policy or authority change.
- No runtime behavior change, no new fixture, no frozen artifact/E3/prompt/
  glossary/ADR/history rewrite and no paid/model/network draw.
- No claim of StyleSeed conformance, equivalence beyond the recorded mapping,
  performance superiority, live external consumer, PDLC `#99` execution or
  APSD repository change.

## Contract

### Pinned upstream snapshot (read-only reference, not vendored)

| Upstream path (commit `6f890b33f7e0515370dda30f8016634981bc7aff`) | Bytes | Lines | SHA-256 |
| --- | ---: | ---: | --- |
| `engine/.claude/skills/styleseed/workflows/ss-score/scripts/evidence-gate.mjs` | 18,413 | 358 | `94d5e8dffc92cf9c3f652cc5c113d21f42090eb9fcd4d1367d2546ed369021ff` |
| `engine/.claude/skills/styleseed/workflows/ss-score/references/gate-run.schema.json` | 1,738 | 33 | `6327078f855176822d6e3f4013ddf6bf23849633c072565e5a3a2f79518d7181` |
| `engine/.claude/skills/styleseed/workflows/ss-score/scripts/evidence-contract.mjs` | 16,257 | 278 | `ec432e45f22bfd83d9d5d6e6d6b07bc4c776b4d6ccfa80f89a9fcc386f0f4b9b` |

Observed pinned behavior: `gate-run.schema.json` is a strict object
(`additionalProperties: false`) with `schemaVersion: 1`, `artifactId`, `runId`,
canonical `manifestPath`/`bundlePath`, opaque manifest-supplied `methodHash`,
`validationHash`, `bundleHash`, `bundleBytes`, nullable `repositoryRevision`
(`vcs: git`, 40-64 hex commit), `implementation` `{sourceRoots, inventoryHash}`
and open `gates` map. `evidence-gate.mjs` compares those bound hashes/bytes to
the manifest, verifies manifest files, repository revision (clean source roots,
no untracked source files), recomputes the source inventory, and validates
attached reports: deterministic/visual hard or blocking findings, functional
non-empty/all-pass checks plus required functional scenario ids and agreement
with retained runner output, visual required renders, temporal required/
reduced-motion scenarios, code floor and human acceptance `evidenceHash` bound
to method/validation/bundle/implementation/report digests. The pinned files
contain no policy field, no hash preimage/tool/config/context computation and no
dependency-closure or unknown-dependency fallback model; Peritia's derived
`reviewPolicyDigest`, policy/context binding and conservative unknown-closure
model are Peritia-owned and must be described as such, not as upstream
equivalence.

### Regression coverage baseline and labels

The comparison coverage table MUST contain these rows: `tampered attached
report` (existing digest/tamper tests), `relevant versus unrelated dirty edit`
(existing working-tree/digest and unrelated-input tests), `transitive input`
(existing dependency matrix test), `changed check method` (`regression-added`;
missing before this spec), `empty/skipped required scenario` (existing empty
handover/required predicate and collector skip tests), `superseded acceptance`
(existing mismatched/expired exception and post-green edit tests), `unknown
dependency closure conservative` (Peritia-only; existing review-ready/semantic
closure tests; StyleSeed side `partial`/`not-applicable`). Existing rows MUST
use the label `covered-by-existing` and cite exact test file/test name; the new
row MUST use `regression-added` with the new test file/test name. The single
new test file MUST contain only the changed-check-method regression: assert
non-reuse reason `policy_mismatch`, fresh execution of the changed descriptor
(observable through a temp counter or equivalent fresh receipt proof), and new
packet policy digest/receipt identity; use existing modules only, temp
directories cleaned in `finally`, and no mocks of production behavior.

### Required document structure

The two documents named in Scope carry these expected sections (content
obligations are stated once in Scope above):
`docs/analysis/evidence/styleseed-assurance-comparison.md` — pinned snapshot,
property comparison matrix with citations, regression coverage table, cost
comparison, retain/remodel/defer rationale, authority/non-adoption statement,
limitations. `docs/evals/styleseed-assurance-comparison.md` — pinned
inputs/hashes, commands/results/counts, coverage matrix, cost/timing
observations, scope/limits and no-runtime/no-paid-draw statement.

## Open Questions

None.

## Accepted Risks

None.

## Prompt Notes

- Requirements: read-only pinned StyleSeed reference comparison (commit
  `6f890b33f7e0515370dda30f8016634981bc7aff`, exact bytes/lines/SHA-256 for
  evidence-gate.mjs, gate-run.schema.json and evidence-contract.mjs) against
  existing Peritia assurance slice; property matrix covering scoped source
  inventory, opaque manifest-supplied method/validation/bundle hashes (no
  observable policy/tool/config/context preimage semantics), report digest/
  bytes attachment, required scenario completeness, historical integrity versus
  present eligibility, exact human acceptance binding/no transfer, Peritia-only
  conservative unknown dependency closure (StyleSeed has none); six named
  regression scenarios plus unknown closure coverage table with
  `covered-by-existing`/`regression-added` labels and exact existing test
  citations; only missing changed-check-method regression in one new model-free
  test; evidence with exact commands/results/cost/timings/limits; no vendoring,
  second kernel, runtime/behavior/schema/dependency/authority change.
- Entities: pinned upstream gate/schema/contract files and their mechanisms;
  Peritia collector working-tree digest/spec/diff/policy digest/descriptor
  method identity; review-gate enforced boundary and exceptions; review-ready/
  assurance/contract/eligibility/semantic-projection; existing named tests;
  coverage matrix labels; cost footprint/timing observations.
- Approach: inspect pinned upstream files read-only (no upstream execution) and
  existing Peritia modules/tests; write comparison analysis and evidence; add
  only the missing model-free changed-check-method regression using existing
  collector/policy digest/eligibility behavior; run all declared gates; update
  spec Results/status; commit locally without push.
- Structure:
  `docs/analysis/evidence/styleseed-assurance-comparison.md`,
  `scripts/lib/evidence-assurance-comparison.test.mjs`,
  `docs/evals/styleseed-assurance-comparison.md`, this spec.
- Operations: Step 1 verify pinned hashes/bytes/lines and inspect existing
  implementation/tests; Step 2 write comparison matrix and coverage table; Step
  3 add only missing regression and verify non-reuse/fresh execution; Step 4
  write evidence with exact observations, cost comparison and limits, update
  spec Results/status; Step 5 run every declared gate and commit locally.
- Norms: Model-free, deterministic, truthful citations/counts/hashes, explicit
  limits, no unobserved claims, no vendoring/adoption/duplication, no silent
  history or behavior change.
- Safeguards: Never edit outside the four declared implementation files (backlog
  task metadata is process metadata); never copy/import/vendor upstream code or
  run upstream tests as a gate; never add duplicate coverage for already-proven
  scenarios or expand scope if a gap is discovered (stop/report); never change
  runtime/behavior/CLI/schema/store/graph/dependency/package/lock/CI/policy/
  authority/glossary/ADR/frozen artifacts/prompts.
- Tests: new model-free comparison regression; existing review-collector/
  review-gate/evidence-review-ready/evidence-assurance/evidence-contract/
  vertical-journey/assurance-domain-typed/semantic-projection/property/
  release-archive/review-schema suites; full lib/typed suites; typecheck;
  lint:code; boundaries; release:check; docs-assurance; catalog; evidence;
  validate-skills; selftest; spec-check.

## Acceptance Criteria

1. `docs/analysis/evidence/styleseed-assurance-comparison.md` pins upstream
   commit/files/bytes/lines/hashes and accurately compares what the pinned
   files enforce (including opaque manifest-supplied hashes with no observable
   preimage/policy/tool/config/context semantics and no dependency-closure
   model) to actual Peritia owners/symbols/tests with explicit disposition and
   honest limitations, without vendoring, importing, executing or adopting
   StyleSeed as a second kernel and without attributing unobserved mechanisms
   to upstream.
2. The coverage table labels every row `covered-by-existing` with exact
   existing test citations or `regression-added` with new test citations
   (unknown dependency closure is Peritia-only / StyleSeed
   `partial`/`not-applicable`); no duplicate tests are added for already
   covered scenarios, and the single new model-free test in
   `scripts/lib/evidence-assurance-comparison.test.mjs` proves changed check
   method invalidates reuse (`policy_mismatch`), re-executes fresh and records
   the new policy digest/receipt.
3. `docs/evals/styleseed-assurance-comparison.md` records exact pinned inputs/
   hashes, model-free commands/results/counts, scenario coverage matrix, cost
   comparison/timing with limits, and explicit no-runtime/no-behavior/no-paid-
   draw statements; all declared gates pass.
4. Only the four declared implementation files change; `backlog/` task
   metadata/closure is process metadata outside the implementation diff check;
   runtime/behavior/CLI/schema/store/graph/dependency/package/lock/CI/policy/
   authority/glossary/ADR/frozen artifacts/prompts/history are unchanged; no
   network is required by tests or gates and no paid/model draw occurs.
5. This spec carries updated Results and `status: implemented`, spec-check
   holds against the base and task `TASK-257` closes with evidence.

## Results

Implemented the complete declared SPEC-0232 slice within exactly the four
declared files; no runtime/CLI/validator/gate/collector/review-ready/
assurance/semantic/contract/store behavior, schema, version, frozen fixture/E3/
review fixture, prompt, glossary, ADR, history, policy, authority, dependency,
package, lockfile, CI or archive change occurred. No upstream StyleSeed file
was copied, vendored, imported, packaged or executed; all commands/tests are
model-free and require no network or paid draw.

- **Pinned reference comparison:** `docs/analysis/evidence/styleseed-assurance-comparison.md`
  records the exact pinned commit `6f890b33f7e0515370dda30f8016634981bc7aff`
  and observed files (`evidence-gate.mjs` 18,413 bytes/358 lines/SHA-256
  `94d5e8df…021ff`, `gate-run.schema.json` 1,738/33/`6327078f…7181`,
  `evidence-contract.mjs` 16,257/278/`ec432e45…4b9b`), the property matrix with
  actual Peritia owners/symbols/test citations, the 7-row `#121` coverage table
  with exact citations and labels, static/local cost comparison, retain/remodel/
  defer rationale, non-adoption/authority statement and limitations. It states
  the pinned files' actual enforcement (scoped source inventory, opaque
  manifest-supplied hash equality/staleness, report digest/bytes attachment,
  per-gate scenario completeness, historical integrity vs present eligibility,
  human acceptance `evidenceHash` binding) and explicitly records that the
  pinned gate/schema have no policy field, no observable hash preimage/tool/
  config/context semantics and no dependency-closure/unknown-dependency fallback;
  conservative unknown-dependency closure is Peritia-only with StyleSeed side
  `partial`/`not-applicable`. Peritia visual/code/temporal scoring and human
  acceptance report artifacts are recorded `not-applicable`/explicit
  limitations rather than claimed covered.
- **Single missing regression:** `scripts/lib/evidence-assurance-comparison.test.mjs`
  adds only the `changed check method` scenario ("changing a check method for
  the same id rejects receipt reuse with policy_mismatch and executes fresh"):
  a fresh receipt for a check id, then changed command args for the same id,
  prove `policy_mismatch` as the non-reuse reason, no `reused_receipt`, fresh
  execution (temp counter `orig` -> `origchanged`, `executed_ids: ["lint"]`),
  new packet/receipt policy digest distinct from the old digest, changed receipt
  content and valid packet; temp repo removed in `finally`, existing modules
  only, no mocks/network/model. All other six named scenarios are cited as
  `covered-by-existing` by exact existing tests; no duplicate regression added.
- **Evidence:** `docs/evals/styleseed-assurance-comparison.md` records pinned
  hashes/bytes/lines, exact model-free commands/results/counts, focused suite
  timings and static footprint, the coverage matrix and honest limits (single
  macOS arm64 host, descriptive timing only, upstream not executed, no
  benchmark/statistical/adoption claim, no network/model/paid draw, no runtime
  behavior or authority change).
- **Gates in the worktree (all green):** new comparison test 1/1; focused
  assurance suites review-collector 22, review-gate 18, evidence-review-ready
  11, evidence-assurance 12, evidence-contract 13, evidence-vertical-journey 4,
  assurance-domain-typed 7, evidence-semantic-projection 69; property-invariants
  12; release-archive 16; review-schema-parity 7; `src/**/*.test.ts` 20;
  `scripts/lib/*.test.mjs` 913 pass/0 fail; typecheck exit 0; `lint:code`
  85 findings across 60 files match baseline (0 new, 0 stale); boundaries 188
  modules/600 dependencies clean; `release:check` consumer smoke checks 17 exit
  0; docs-assurance 0 errors/0 warnings; catalog 0 errors/0 warnings; evidence
  6 documents 0 errors/0 warnings; validate-skills 18/18 clear; `selftest` exit
  0 (575 evals, 913 lib, 90 bootstrap, 7 staleness, 4 rust, 20 typed, sensor
  parity 2/2); `spec-check --base HEAD~1` contract holds after local commit.
