---
spec: SPEC-0232
spec_sha: 3ab57e8276f39c7e5831b3bd54485c21788d352c732975293ae3a232f2482026
contract_sha: eb47a2dd4ba6609c9186923c3d71cdd690ecef7e53b962347e7496ccdd750485
---

# Implementation Prompt: SPEC-0232 StyleSeed assurance comparison and missing regressions

## Source Spec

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

## Requirements

- [required] [OB-1] The implementation MUST pin the read-only upstream reference to `https://github.com/bitjaru/styleseed` commit `6f890b33f7e0515370dda30f8016634981bc7aff` and record these exact observed files: `engine/.claude/skills/styleseed/workflows/ss-score/scripts/evidence-gate.mjs` (`18,413` bytes, `358` lines, SHA-256 `94d5e8dffc92cf9c3f652cc5c113d21f42090eb9fcd4d1367d2546ed369021ff`), `engine/.claude/skills/styleseed/workflows/ss-score/references/gate-run.schema.json` (`1,738` bytes, `33` lines, SHA-256 `6327078f855176822d6e3f4013ddf6bf23849633c072565e5a3a2f79518d7181`) and its imported `engine/.claude/skills/styleseed/workflows/ss-score/scripts/evidence-contract.mjs` (`16,257` bytes, `278` lines, SHA-256 `ec432e45f22bfd83d9d5d6e6d6b07bc4c776b4d6ccfa80f89a9fcc386f0f4b9b`) (source: SPEC-0232 OB-1).
- [required] [OB-2] upstream files MUST NOT be copied, vendored, imported or added to the repository, package, archive or tests (source: SPEC-0232 OB-2).
- [required] [OB-3] and tests MUST NOT access the network. (source: SPEC-0232 OB-3).
- [required] [OB-4] The implementation MUST create `docs/analysis/evidence/styleseed-assurance-comparison.md` as the single comparison analysis artifact: it MUST include the pinned upstream identity/hashes/bytes/line counts; a property-by-property matrix mapping each characterized mechanism to actual Peritia owners, symbols and existing test citations with an explicit disposition and limits; the full coverage table; the static/local cost comparison; explicit retain/remodel/defer rationale; explicit limitations; and the statement that this is reference comparison only, not a second kernel, adoption, conformance claim or authority grant. (source: SPEC-0232 OB-4).
- [required] [OB-5] The comparison MUST characterize what the pinned upstream files actually enforce (source: SPEC-0232 OB-5).
- [required] [OB-6] MUST NOT attribute unobserved mechanisms to them: scoped source inventory (`sourceInventory` source roots, regular-file/symlink/hardlink/ case-collision checks and caps, inventory hash/bytes); manifest-supplied opaque `methodHash`/`validationHash`/`bundleHash`/`bundleBytes` checked only for equality/staleness against the manifest plus bound clean `repositoryRevision` and recomputed source inventory (the pinned gate-run schema has no policy field and the pinned files do not compute or expose hash preimage semantics, tool/config/policy/context identity or dependency closure); report attachment digest/byte counts (`reportSha256`, `reportBytes`, report revalidation and functional output digest agreement); per-gate required scenario completeness (functional non-empty/all-pass/ required ids, visual required renders and hard/blocking findings, temporal required/reduced-motion scenarios, deterministic hard/blocking findings); historical integrity versus present eligibility (manifest/inventory staleness, bundle/byte snapshot checks, immutable historical records not present eligibility); and human acceptance bound to exact verified evidence via `evidenceHash` over method/validation/bundle/implementation/report digests and not transferable. (source: SPEC-0232 OB-6).
- [required] [OB-7] The comparison MUST explicitly state that the pinned StyleSeed gate/schema files have **no** dependency-closure model and no unknown-dependency fallback mechanism; conservative unknown-dependency closure is Peritia-only against this reference (source: SPEC-0232 OB-7).
- [required] [OB-8] MUST be mapped with a Peritia citation and a `partial`/`not-applicable` (not equivalent) StyleSeed-side disposition. (source: SPEC-0232 OB-8).
- [required] [OB-9] The comparison MUST map each pinned mechanism above to its existing Peritia counterpart(s): collector working-tree subject digest, spec/diff binding, explicit ignored/unknown closure, symlink/submodule handling and limits; Peritia derived `reviewPolicyDigest` over spec digest and normalized check descriptors, execution/grading identity and producer trust allowlist; review-ready/evidence bundle/receipt digest and exact-bytes/canonical-json validation and tamper handling; review-gate/review-ready required checks/predicates where missing/not-applicable/unknown/skipped never pass; stale subject/spec/policy/diff, immutable stored runs and assessment-only authority; separately supplied caller exceptions bound to predicate/subject/spec/scope/expiry that only yield `requires_approval`, never allow; and Peritia review-ready/semantic-projection conservative unknown/missing input/lineage closure precedence. (source: SPEC-0232 OB-9).
- [required] [OB-10] The comparison MUST NOT overclaim equivalence: where Peritia has no direct counterpart (for example visual/code/temporal scoring or a human acceptance report artifact) it MUST record `not-applicable`, `partial` or an explicit Peritia limitation rather than inventing coverage, and where Peritia is stronger (source: SPEC-0232 OB-10).
- [required] [OB-11] more restrictive it MUST state the concrete difference with code/test citations. (source: SPEC-0232 OB-11).
- [required] [OB-12] The comparison analysis MUST include a concrete coverage table for every one of these `#121` regression scenarios: tampered attached report; relevant versus unrelated dirty edit; transitive input; changed check method; empty/skipped required scenario; superseded acceptance; unknown dependency closure conservative. (source: SPEC-0232 OB-12).
- [required] [OB-13] Each row MUST be labeled `covered-by-existing` with the exact existing test file and test name, or `regression-added` with the new test file and test name and a note that it was missing before this spec; no duplicate regression may be added for a scenario already proven by an existing named test. (source: SPEC-0232 OB-13).
- [required] [OB-14] The implementation MUST add exactly one missing regression in the new model-free test `scripts/lib/evidence-assurance-comparison.test.mjs` for the changed check method scenario: when an existing fresh receipt was produced for a check descriptor and the normalized check method (for example command arguments) changes for the same check id (source: SPEC-0232 OB-14).
- [required] [OB-15] the collector MUST NOT reuse the old receipt (its changed policy digest is rejected, with `policy_mismatch` surfaced as the non-reuse reason) (source: SPEC-0232 OB-15).
- [required] [OB-16] the changed descriptor MUST execute fresh (source: SPEC-0232 OB-16).
- [required] [OB-17] and the resulting packet/collection MUST reflect the new policy digest and new receipt rather than the old result (source: SPEC-0232 OB-17).
- [required] [OB-18] the test MUST be deterministic, model-free, use only existing modules and temp-only state, and remove temporary files in `finally`; no other regression may be added unless an actual gap is discovered (source: SPEC-0232 OB-18).
- [required] [OB-19] in which case the implementer MUST stop and report the blocker rather than expanding scope. (source: SPEC-0232 OB-19).
- [required] [OB-20] The implementation MUST create `docs/evals/styleseed-assurance-comparison.md` with exact model-free commands/results/counts, the pinned upstream files/hashes/bytes/lines, the observed local cost/timing measurements for the comparison test and focused existing assurance suites, the scenario coverage matrix and honest limits (single macOS host, descriptive sample only, upstream gate not executed, no benchmark/statistical claim, no network/model/paid draw, no runtime behavior or authority change). (source: SPEC-0232 OB-20).
- [required] [OB-21] The cost section MUST compare static footprint (upstream bytes/lines and function/import surface versus Peritia owner modules/test counts) and measured local model-free test observations (source: SPEC-0232 OB-21).
- [required] [OB-22] and MUST state that StyleSeed was not executed end-to-end and that the comparison is static plus single-host descriptive timing, not a controlled benchmark, performance or adoption claim. (source: SPEC-0232 OB-22).
- [required] [OB-23] The implementation MUST NOT change runtime/CLI/validator/gate/collector/ review-ready/assurance/semantic/contract/store behavior, schemas, versions, frozen fixtures/E3/review fixtures/prompts/glossary/ADR/policy/authority, package/lock/CI, or add a dependency, fixture, schema family, store, graph, wrapper, verb, generated type/build step or copied upstream code; no network/model/paid draw is required by tests or gates. (source: SPEC-0232 OB-23).
- [required] [OB-24] The implementation MUST update this spec's Results and `status: implemented` only after all declared gates pass in the worktree. (source: SPEC-0232 OB-24).
- [required] [OB-25] The comparison coverage table MUST contain these rows: `tampered attached report` (existing digest/tamper tests), `relevant versus unrelated dirty edit` (existing working-tree/digest and unrelated-input tests), `transitive input` (existing dependency matrix test), `changed check method` (`regression-added`; missing before this spec), `empty/skipped required scenario` (existing empty handover/required predicate and collector skip tests), `superseded acceptance` (existing mismatched/expired exception and post-green edit tests), `unknown dependency closure conservative` (Peritia-only; existing review-ready/semantic closure tests; StyleSeed side `partial`/`not-applicable`). (source: SPEC-0232 OB-25).
- [required] [OB-26] Existing rows MUST use the label `covered-by-existing` and cite exact test file/test name (source: SPEC-0232 OB-26).
- [required] [OB-27] the new row MUST use `regression-added` with the new test file/test name. (source: SPEC-0232 OB-27).
- [required] [OB-28] The single new test file MUST contain only the changed-check-method regression: assert non-reuse reason `policy_mismatch`, fresh execution of the changed descriptor (observable through a temp counter or equivalent fresh receipt proof), and new packet policy digest/receipt identity; use existing modules only, temp directories cleaned in `finally`, and no mocks of production behavior. (source: SPEC-0232 OB-28).
- [suggested] read-only pinned StyleSeed reference comparison (commit `6f890b33f7e0515370dda30f8016634981bc7aff`, exact bytes/lines/SHA-256 for evidence-gate.mjs, gate-run.schema.json and evidence-contract.mjs) against existing Peritia assurance slice; property matrix covering scoped source inventory, opaque manifest-supplied method/validation/bundle hashes (no observable policy/tool/config/context preimage semantics), report digest/ bytes attachment, required scenario completeness, historical integrity versus present eligibility, exact human acceptance binding/no transfer, Peritia-only conservative unknown dependency closure (StyleSeed has none); six named regression scenarios plus unknown closure coverage table with `covered-by-existing`/`regression-added` labels and exact existing test citations; only missing changed-check-method regression in one new model-free test; evidence with exact commands/results/cost/timings/limits; no vendoring, second kernel, runtime/behavior/schema/dependency/authority change. (source: SPEC-0232 Prompt Notes Requirements).

## Entities

- [suggested] pinned upstream gate/schema/contract files and their mechanisms; Peritia collector working-tree digest/spec/diff/policy digest/descriptor method identity; review-gate enforced boundary and exceptions; review-ready/ assurance/contract/eligibility/semantic-projection; existing named tests; coverage matrix labels; cost footprint/timing observations. (source: SPEC-0232 Prompt Notes Entities).

## Approach

- [suggested] inspect pinned upstream files read-only (no upstream execution) and existing Peritia modules/tests; write comparison analysis and evidence; add only the missing model-free changed-check-method regression using existing collector/policy digest/eligibility behavior; run all declared gates; update spec Results/status; commit locally without push. (source: SPEC-0232 Prompt Notes Approach).

## Operations

- [suggested] Step 1 verify pinned hashes/bytes/lines and inspect existing implementation/tests; Step 2 write comparison matrix and coverage table; Step 3 add only missing regression and verify non-reuse/fresh execution; Step 4 write evidence with exact observations, cost comparison and limits, update spec Results/status; Step 5 run every declared gate and commit locally. (source: SPEC-0232 Prompt Notes Operations).

## Norms

- [suggested] Model-free, deterministic, truthful citations/counts/hashes, explicit limits, no unobserved claims, no vendoring/adoption/duplication, no silent history or behavior change. (source: SPEC-0232 Prompt Notes Norms).

## Safeguards

- [suggested] Never edit outside the four declared implementation files (backlog task metadata is process metadata); never copy/import/vendor upstream code or run upstream tests as a gate; never add duplicate coverage for already-proven scenarios or expand scope if a gap is discovered (stop/report); never change runtime/behavior/CLI/schema/store/graph/dependency/package/lock/CI/policy/ authority/glossary/ADR/frozen artifacts/prompts. (source: SPEC-0232 Prompt Notes Safeguards).

## Structure

- [write] `docs/specs/active/SPEC-0232-styleseed-assurance-comparison-and-missing-regressions.md` — allowed implementation path.
- [write] `docs/analysis/evidence/styleseed-assurance-comparison.md` — allowed implementation path.
- [write] `scripts/lib/evidence-assurance-comparison.test.mjs` — allowed implementation path.
- [write] `docs/evals/styleseed-assurance-comparison.md` — allowed implementation path.

## Verification

- [required] AC-1: `docs/analysis/evidence/styleseed-assurance-comparison.md` pins upstream commit/files/bytes/lines/hashes and accurately compares what the pinned files enforce (including opaque manifest-supplied hashes with no observable preimage/policy/tool/config/context semantics and no dependency-closure model) to actual Peritia owners/symbols/tests with explicit disposition and honest limitations, without vendoring, importing, executing or adopting StyleSeed as a second kernel and without attributing unobserved mechanisms to upstream. (source: SPEC-0232 AC-1).
- [required] AC-2: The coverage table labels every row `covered-by-existing` with exact existing test citations or `regression-added` with new test citations (unknown dependency closure is Peritia-only / StyleSeed `partial`/`not-applicable`); no duplicate tests are added for already covered scenarios, and the single new model-free test in `scripts/lib/evidence-assurance-comparison.test.mjs` proves changed check method invalidates reuse (`policy_mismatch`), re-executes fresh and records the new policy digest/receipt. (source: SPEC-0232 AC-2).
- [required] AC-3: `docs/evals/styleseed-assurance-comparison.md` records exact pinned inputs/ hashes, model-free commands/results/counts, scenario coverage matrix, cost comparison/timing with limits, and explicit no-runtime/no-behavior/no-paid- draw statements; all declared gates pass. (source: SPEC-0232 AC-3).
- [required] AC-4: Only the four declared implementation files change; `backlog/` task metadata/closure is process metadata outside the implementation diff check; runtime/behavior/CLI/schema/store/graph/dependency/package/lock/CI/policy/ authority/glossary/ADR/frozen artifacts/prompts/history are unchanged; no network is required by tests or gates and no paid/model draw occurs. (source: SPEC-0232 AC-4).
- [required] AC-5: This spec carries updated Results and `status: implemented`, spec-check holds against the base and task `TASK-257` closes with evidence. (source: SPEC-0232 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
