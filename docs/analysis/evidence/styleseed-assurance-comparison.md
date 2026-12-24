# StyleSeed assurance comparison — pinned reference, mapping and missing regressions

Status: read-only reference comparison and coverage analysis for `SPEC-0232`
(`V2.33.0`, issue `#121`, `TASK-257`), supporting the evidence gate and gate-run
schema in the existing Peritia assurance slice. This document is **reference
comparison only**: it is not a second kernel, StyleSeed adoption, conformance
claim, equivalence claim or authority grant. No upstream file is copied,
vendored, imported, packaged or executed by the repository, tests, gates or
archive.

## Pinned upstream snapshot (read-only reference)

Reference repository: `https://github.com/bitjaru/styleseed`, pinned commit
`6f890b33f7e0515370dda30f8016634981bc7aff` (`bitjaru/styleseed`).

| Upstream path at the pinned commit | Bytes | Lines | SHA-256 |
| --- | ---: | ---: | --- |
| `engine/.claude/skills/styleseed/workflows/ss-score/scripts/evidence-gate.mjs` | 18,413 | 358 | `94d5e8dffc92cf9c3f652cc5c113d21f42090eb9fcd4d1367d2546ed369021ff` |
| `engine/.claude/skills/styleseed/workflows/ss-score/references/gate-run.schema.json` | 1,738 | 33 | `6327078f855176822d6e3f4013ddf6bf23849633c072565e5a3a2f79518d7181` |
| `engine/.claude/skills/styleseed/workflows/ss-score/scripts/evidence-contract.mjs` | 16,257 | 278 | `ec432e45f22bfd83d9d5d6e6d6b07bc4c776b4d6ccfa80f89a9fcc386f0f4b9b` |

These are the exact observed files/bytes/line counts/SHA-256 hashes of the
pinned snapshot used for this comparison. The files were inspected read-only
from a local pinned copy outside the repository for the text below; they were
not added to the repository, package, archive or tests, and were not run
end-to-end. Any mechanism attributed to StyleSeed below is traceable to these
three pinned files; mechanisms they do not implement are recorded as absent.

## Method, scope and honest limits

- **Observed by reading the three pinned files and the existing Peritia
  modules/tests.** No upstream command, test, build or score workflow was
  executed; no live external consumer, CI run, model, network fetch, paid draw
  or upstream repository change was performed by this analysis.
- **Mechanism attribution is limited to the pinned files.** Where the pinned
  schema and gate do not compute or expose a concept (for example policy
  preimage semantics, tool/config/context identity, dependency closure or an
  unknown-dependency fallback), this document says so instead of inferring it.
- **Peritia citations name actual owners and existing tests.** Existing test
  behavior is cited by test file and exact test name, verified against current
  test sources. Peritia timings and footprint are recorded in
  [`docs/evals/styleseed-assurance-comparison.md`](../../evals/styleseed-assurance-comparison.md)
  as single-host descriptive observations, not a benchmark or performance claim.
- **No equivalence overclaim.** Where Peritia has no direct counterpart (for
  example StyleSeed visual/code/temporal scoring or a human acceptance report
  artifact) the mapping records `not-applicable`, `partial` or an explicit
  Peritia limitation. Where Peritia is stronger or more restrictive, the
  concrete difference and citations are stated.

## What the pinned StyleSeed files actually enforce

The pinned `gate-run.schema.json` is a strict object (`additionalProperties:
false`, `schemaVersion: 1`) with `artifactId`, `runId`, canonical `manifestPath`
and `bundlePath`, manifest-supplied opaque `methodHash`, `validationHash`,
`bundleHash`, `bundleBytes`, nullable `repositoryRevision` (`vcs: git`, 40–64
lowercase hex commit), `implementation: { sourceRoots, inventoryHash }` and an
open `gates` object. It has **no policy field**.

`evidence-gate.mjs` and its imported `evidence-contract.mjs` enforce:

1. **Scoped source inventory** (`evidence-contract.mjs` `walkSource`/
   `sourceInventory`, `MAX_SOURCE_FILES = 20_000`,
   `MAX_SOURCE_BYTES = 512 MiB`, `MAX_MEDIA_BYTES = 50 MiB`): walks declared
   `sourceRoots`, rejects symlinks, non-regular/hardlinked files, case-colliding
   paths (NFC/lowercase fold) and cap overflow, and derives an inventory
   `{files, bytes, entries, hash}` where the hash is SHA-256 over the records.
2. **Equality/staleness only for opaque manifest hashes and revision**
   (`evidence-gate.mjs` `verifyEvidenceRun`): compares gate-run
   `methodHash`/`validationHash`/`bundleHash`/`bundleBytes` with the manifest,
   checks `manifestPath`/`bundlePath` canonical/equality, verifies manifest
   file digests/bytes (`verifyManifestFiles`), verifies a supplied
   `repositoryRevision` exists and that declared source roots have no tracked
   diff or untracked files, and recomputes `sourceInventory` to compare
   `implementation.inventoryHash`. The pinned files contain no computation or
   exposure of hash preimage semantics, tool/config/policy/context identity, or
   dependency closure; the hashes are manifest-supplied opaque values checked
   for equality/staleness. The gate summary merely echoes manifest hashes and
   the recomputed inventory under `computed` (no policy derivation).
3. **Report attachment integrity and report revalidation**
   (`reportFor`, `attach`, `validateGateReport`): an attached report path must
   be a contained regular non-symlink/non-hardlinked file under 1 MiB,
   `reportSha256` and `reportBytes` must match the current bytes, and the report
   is structurally revalidated per gate. Functional report checks must agree
   with the retained runner output (`functional-results.mjs` parse) rather than
   a hand-entered pass.
4. **Per-gate required scenario completeness**:
   - deterministic: inventory hash freshness, no severity `error`/`fail` and no
     `blocking: true` findings;
   - functional: inventory freshness, runner exit 0, non-empty checks with every
     check `pass`, and every `artifact.validation.functional.scenarios` id
     present and passing;
   - code: numeric score at/above `artifact.validation.scoreFloor`;
   - visual: every `artifact.validation.requiredRenders` entry present with
     matching id/state/viewport, no hard or blocking findings, non-empty renders;
   - temporal: required evidence cannot be `not-applicable`, every required
     scenario id exists, and `reducedMotion !== "fail"`;
   - human: accepted decision, reviewer alias/time/note (note must state the
     alias is not authenticated) and exact `evidenceHash` binding.
5. **Historical integrity versus present eligibility**: the gate checks stored
   manifest/bundle/inventory staleness and bundle/byte snapshot consistency and
   fails the run; it does not define a separate present-eligibility projection
   or transfer historical approval. (Observable gate status is the verification
   result, not present merge/approval authority.)
6. **Human acceptance bound to exact verified evidence** (`verifyEvidenceRun`
   lines 231–247): `evidenceHash` must equal the SHA-256 hex digest of the exact
   pinned serialization `JSON.stringify(bound)` followed by a trailing newline
   (`\n`), where `bound` is the fixed-order object
   `{methodHash, validationHash, bundleHash, implementationHash, reports}`
   (and `reports` is built in the fixed literal order `deterministic`, `code`,
   `visual`, `temporal`, then optional `functional`), over the verified run's
   method/validation/bundle/implementation/report digests. This is fixed key
   order with **no canonicalization** (not canonical JSON) and includes the
   trailing newline; a human acceptance report is therefore bound to that exact
   verified evidence and is not transferable to another run or changed digest.
7. **No dependency-closure model and no unknown-dependency fallback**: the pinned
   schema has no dependency field/model and the pinned gate/contract files
   implement no transitive dependency closure, no unknown-dependency fallback
   and no conservative closure precedence. (Peritia-only mechanism; see matrix.)

## Property comparison matrix

Disposition values describe the relationship to this pinned reference, not
adoption or equivalence. `covered-by-existing` / `regression-added` labels in
the next section are the coverage-table vocabulary.

| Property | Pinned StyleSeed enforcement (citations in pinned files) | Peritia owner, symbols and behavior | Existing test citations | Disposition and limits |
| --- | --- | --- | --- | --- |
| Scoped source inventory and subject identity | `evidence-contract.mjs` `walkSource`/`sourceInventory`: declared `sourceRoots`, regular files only, reject symlink/hardlink/case collision, caps 20k files/512 MiB, inventory hash/bytes (`evidence-contract.mjs` lines 22–24, 127–177); clean `repositoryRevision` and recomputed inventory (`evidence-gate.mjs` lines 63–89, 155–170) | `src/adapters/evidence/git-observation.ts` `scanWorkingTree`, `workingTreeDigest`, `scanIgnored`, `diffFiles`, `reviewedSubjectDigest`, `parseSpec`, `collectReviewPacket` (boundary documented in `docs/analysis/evidence/collector-boundary.md`); tracked+untracked working-tree exact bytes/mode plus base..head diff; symlink identity is link path + target string (target content not followed); submodule/gitlink dirty/uninitialized/unreadable fails closed; ignored/generated inputs excluded from subject and explicitly open/unknown | `scripts/lib/review-collector.test.mjs`: "working-tree digest covers tracked changes/untracked content and excludes ignored files"; "symlink subject identity records link path and target string, not followed target content"; "submodules/gitlinks record nested HEAD and fail closed when nested checkout is dirty or uninitialized"; "ignored/generated config closure detects writes and read_only violations fail closed" | `partial` — both inventory declared source content; Peritia hashes repository working tree/range subject and declares ignored/environment/dependency closure unknown; Peritia has no case-collision rejection claim matching upstream and upstream does not observe ignored/environment state |
| Spec/diff binding and derived policy/method identity | No policy field in `gate-run.schema.json` (lines 7–31); `methodHash`/`validationHash` are opaque manifest-supplied values only checked for equality/staleness (`evidence-gate.mjs` lines 161–163); no observable hash preimage, tool/config/policy/context computation | `git-observation.ts` `parseSpec` binds spec digest/scope/AC text digests, `reviewedSubjectDigest` binds resolved base/head/working-tree/diff, `normalizeCheckDescriptors` + `reviewPolicyDigest` derive a policy digest over spec digest and normalized check descriptors (including command/args/cwd/timeout/output/effect class/required/approval/accepted bases), `commandReceipt` records command input digest; `src/capabilities/evidence/contract.ts` records explicit `execution_identity`/`grading_identity` keys; `src/capabilities/evidence/eligibility.ts` `validateReceipt` checks receipt policy digest and subject binding; trusted producer allowlist is caller-supplied (`classifyProducerProvenance`/`classifyReceiptProvenance`, `createReceiptHandover`) | `scripts/lib/review-collector.test.mjs`: "collector builds a deterministic valid packet with resolved subject/spec/AC identity"; "descriptor validation rejects unknown fields, escapes, duplicates and invalid timeouts/bases"; `scripts/lib/review-collector.test.mjs` "fresh trusted receipts are reused without re-execution; stale/untrusted are named and re-run"; `scripts/lib/evidence-assurance-comparison.test.mjs`: "changing a check method for the same id rejects receipt reuse with policy_mismatch and executes fresh" (`regression-added`); `scripts/lib/evidence-contract.test.mjs`: "producer provenance levels are explicit and allowlist is compatibility metadata, not provenance"; `scripts/lib/assurance-domain-typed.test.mjs`: "semantic support, exception and provenance states stay distinct and never grant authority" | `partial` / Peritia-owned stronger derived binding — upstream checks opaque manifest hashes for equality/staleness only; Peritia computes and binds spec/diff/descriptor policy, execution/grading identity and caller trust context. This is not upstream equivalence and upstream is not claimed to validate any policy preimage |
| Report attachment digest/bytes and tamper handling | `reportFor`/`attach`: contained regular file <1 MiB, `reportSha256`/`reportBytes` equality and per-gate revalidation (`evidence-gate.mjs` lines 108–125, 306–324); functional report checks must match retained runner output (`evidence-contract.mjs` lines 208–228) | `src/capabilities/evidence/contract.ts` `validateReceiptStructure`, `canonical`, `DIGEST_PATTERN`, `validateReceipt` context checks; `src/capabilities/evidence/bundle.ts` `exactBytesDigestOf`, `canonicalJsonDigestOf`, `bundleDigest`, `validateBundleManifest`, `verifyBundleId`, `inspectBundleFacts` (exact-bytes vs canonical-json domain, tamper/finding classification); review-gate digest chains (`packetDigest`, `findingsDigest`, `verdictDigest`, validators); `src/capabilities/evidence/assurance-projection.ts` `buildAssuranceProjection` exposes explicit findings without approval | `scripts/lib/evidence-review-ready.test.mjs`: "unsupported version, missing/malformed manifest, invalid artifacts, tampering and missing required receipt fail closed with exit 1 projections"; `scripts/lib/evidence-assurance.test.mjs`: "actual public CLI review gate and evidence exits plus separate-workspace bundle export/inspect round-trip"; `scripts/lib/evidence-vertical-journey.test.mjs`: "stale, forged, removed, unknown, missing, corrupt and truncated evidence are refused without writes"; `scripts/lib/review-gate.test.mjs`: "digest mismatches and binding errors fail closed" | `covered analog` / Peritia stronger explicit exact-bytes vs canonical-json domains and no-trust-uplift projections — upstream report attachment hashes/bytes are not signatures/PKI; Peritia likewise states digest identity is not attestation |
| Required scenario completeness and missing/not-applicable/unknown/skipped checks | Functional non-empty/all-pass/required ids, visual required renders + hard/blocking findings, temporal required/reduced-motion, deterministic hard/blocking, code floor, human `evidenceHash` (`evidence-gate.mjs` lines 172–247; `evidence-contract.mjs` lines 201–269) | `src/capabilities/evidence/review-gate.ts` `evaluateReviewGate` requires every required check/predicate to be `pass`; missing/`not_applicable`/`unknown`/`error` remain `incomplete` or `deny`, never allow; `evaluateEnforcedReviewBoundary` re-observes current subject/spec/policy/diff/check definitions. `review-ready.ts` and `semantic-projection.ts` map `missing`/`unknown`/`not_applicable` explicitly and conservatively | `scripts/lib/review-gate.test.mjs`: "enforced boundary yields incomplete for missing observations, handover, inputs and check definitions"; "enforced boundary rejects self-authored/unprotected receipts and never counts embedded receipts as observed" (empty handover `missing_required_predicate`, `not_applicable_required_predicate`); `scripts/lib/review-collector.test.mjs`: "read/Git failures distinguish ENOENT, unreadable inputs and git failures; required unreadable inputs fail closed" (`checks_skipped_subject_unverifiable`, zero evidence); `scripts/lib/evidence-review-ready.test.mjs`: "result and disposition mapping covers pass, fail, unknown, error, not_applicable, missing and conflict"; `scripts/lib/evidence-semantic-projection.test.mjs`: "unrecognized supplied predicate result maps to unknown outcome and state with result_unknown" | `partial` — Peritia never passes missing/not-applicable/unknown/skipped required checks/predicates; upstream has dedicated visual/code/temporal scoring checks and reports. Peritia has **no direct counterpart** for visual/code/temporal scoring artifacts: those StyleSeed mechanisms are `not-applicable` to Peritia and are not invented or imported here |
| Historical integrity versus present eligibility, stale binding and immutable stored runs | Gate-run staleness paths reject manifest/inventory/revision/bundle mismatches (`evidence-gate.mjs` lines 155–170, 249–265); historical gate-run is a stored record, not present approval/eligibility | `src/capabilities/evidence/review-gate.ts` `evaluateEnforcedReviewBoundary` denies `stale_subject`/`stale_spec`/`stale_policy`/`stale_diff`; `src/capabilities/evidence/review-ready.ts` `buildReviewReadyProjection` emits explicit applicability/invalidation reasons (`subject_mismatch`, `policy_mismatch`, `spec_mismatch`, `dependency_coverage_partial`/`unknown`, `lineage_unknown`, `required_unknown`) and `conservative_rerun_required`; `src/capabilities/evidence/store.ts`/`scripts/lib/evidence-store-io.mjs` immutable run records; `assurance-projection.ts` is assessment-only (`enforce_eligible: false`, no approve/allow grant) | `scripts/lib/review-gate.test.mjs`: "enforced boundary denies stale subject/spec/policy/diff and edited packets with recomputed hashes"; `scripts/lib/evidence-review-ready.test.mjs`: "dependency and applicability invalidation matrix reports exact states, reasons and exits"; "unsupported version, missing/malformed manifest, invalid artifacts, tampering and missing required receipt fail closed with exit 1 projections"; `scripts/lib/evidence-vertical-journey.test.mjs`: "isolated implementation-to-review and resumed-agent journey is direct-versus-stored equivalent with post-green invalidation"; `scripts/lib/evidence-assurance.test.mjs`: "every existing state is exposed explicitly with no score, green or approval aggregate" | `partial` / Peritia more explicit — Peritia separates historical integrity from present eligibility and never grants authority from storage; upstream reports pass/fail/staleness but has no separate present-eligibility projection or authority boundary statement. Peritia stored/observed evidence is still not cryptographic protection against an actor with equal access |
| Human acceptance binding and non-transferability; exceptions | Human report requires `decision: accepted`, non-authenticated reviewer alias/time/note and `evidenceHash` over method/validation/bundle/implementation/report digests (`evidence-gate.mjs` lines 231–247; `evidence-contract.mjs` lines 261–267), binding acceptance to exact verified evidence | Peritia has **no human acceptance report artifact** counterpart. Closest explicit boundary: caller-supplied `authorizedExceptions` in `evaluateReviewGate`/`evaluateEnforcedReviewBoundary` must match required predicate/subject/spec/scope and authorization; matched exceptions only yield `requires_approval` (never `allow`), mismatch/expiry deny (`mismatched_exception`, `exception_expired`, `unauthorized_exception`); missing independent `now` leaves expiry unchecked/`requires_approval`; typed/provenance tests keep states distinct and never grant authority | `scripts/lib/review-gate.test.mjs`: "exception expiry is checked only with a supplied time"; "enforced boundary requires external exception authority and valid independent now when an exception expires"; `scripts/lib/assurance-domain-typed.test.mjs`: "semantic support, exception and provenance states stay distinct and never grant authority"; `scripts/lib/evidence-vertical-journey.test.mjs`: "isolated implementation-to-review and resumed-agent journey is direct-versus-stored equivalent with post-green invalidation" | `not-applicable` for the Peritia side of a human acceptance report artifact (no such artifact exists; no invented coverage) / Peritia exception boundary is `partial` analog: separately supplied caller exceptions are bound and only request approval, never allow. Upstream acceptance alias is explicitly not authenticated and is bound to exact evidence hashes |
| Dependency closure and unknown-dependency fallback | **None.** Pinned `gate-run.schema.json` has no dependency/policy field and the pinned `evidence-gate.mjs`/`evidence-contract.mjs` implement no dependency-closure model, no transitive dependency tracking and no unknown-dependency fallback | Peritia-only: `src/capabilities/evidence/semantic-projection.ts` `buildSemanticProjection` conservative closure (`complete`/`partial`/`unknown`, `unaffected_preservation`, `conservative_rerun_required`, `dependency_scope_*`, `inputs_mismatch`/`missing`, `lineage_unknown`, `required_unknown`); `src/capabilities/evidence/review-ready.ts` `buildReviewReadyProjection` dependency/applicability invalidation; `src/capabilities/evidence/review-gate.ts` missing observation/check definitions fail closed; `src/adapters/evidence/git-observation.ts` explicit `ignored_input_closure_unknown`/`environment_identity_unknown`/`dependency_identity_unknown` disclosures and conservative incomplete status | `scripts/lib/evidence-review-ready.test.mjs`: "dependency and applicability invalidation matrix reports exact states, reasons and exits" (changed/unrelated/transitive/missing input and absent/partial current facts); "informational and required manifest unknowns and receipt-level lineage unknowns are distinct"; `scripts/lib/evidence-semantic-projection.test.mjs`: "regression: unknown scope is always conservative and never preserved or complete"; "regression: monotonic blocking never returns to complete"; "result and disposition mapping covers pass, fail, unknown, error, not_applicable, missing and conflict" | StyleSeed side `not-applicable` / `partial` (no upstream mechanism to be equivalent to); Peritia-only conservative unknown/missing dependency/input/lineage closure with explicit precedence. Not an upstream comparison claim |

### Peritia-strengthening statements (explicit differences)

- Peritia **derives** a `reviewPolicyDigest` over the spec digest and normalized
  check descriptors and records explicit execution/grading identity plus
  caller-supplied trusted producers; the pinned upstream files only compare
  opaque manifest-supplied hashes and have no policy field or observable
  preimage semantics.
- Peritia **fails closed** when required checks/predicates are missing,
  `not_applicable`, `unknown`, `error` or skipped, and when observations are
  absent; the pinned upstream gate has per-gate report checks, while Peritia's
  enforced review boundary additionally re-observes current subject/spec/policy/
  diff/check definitions and denies staleness.
- Peritia's **conservative unknown-dependency/input/lineage closure** is
  Peritia-only; the pinned StyleSeed files have no dependency-closure model and
  no unknown-dependency fallback.
- Peritia has **no visual/code/temporal scoring pipeline or human acceptance
  report artifact**; those StyleSeed mechanisms are recorded `not-applicable`,
  not claimed as covered.

## Regression coverage table for `#121` named scenarios

Each row uses `covered-by-existing` with exact existing test file/test name, or
`regression-added` with the new test file/test name and why it was missing
before this spec. No duplicate regression is added for a scenario already
proven by an existing named test.

| `#121` scenario | Label | Exact test citation(s) | Notes / StyleSeed-side disposition |
| --- | --- | --- | --- |
| Tampered attached report | `covered-by-existing` | `scripts/lib/evidence-review-ready.test.mjs` — "unsupported version, missing/malformed manifest, invalid artifacts, tampering and missing required receipt fail closed with exit 1 projections"; `scripts/lib/evidence-assurance.test.mjs` — "actual public CLI review gate and evidence exits plus separate-workspace bundle export/inspect round-trip" (tampered bundle `digest_mismatch`); `scripts/lib/evidence-vertical-journey.test.mjs` — "stale, forged, removed, unknown, missing, corrupt and truncated evidence are refused without writes" (forged stored receipt/claim refused) | Existing digest/tamper coverage; no new regression added |
| Relevant versus unrelated dirty edit | `covered-by-existing` | `scripts/lib/review-collector.test.mjs` — "working-tree digest covers tracked changes/untracked content and excludes ignored files"; `scripts/lib/evidence-review-ready.test.mjs` — "dependency and applicability invalidation matrix reports exact states, reasons and exits" (changed subject stale; unrelated extra input `unrelated` state + `partial` coverage without asserting recorded digest mismatch) | Existing working-tree/digest and unrelated-input coverage; no new regression added |
| Transitive input | `covered-by-existing` | `scripts/lib/evidence-review-ready.test.mjs` — "dependency and applicability invalidation matrix reports exact states, reasons and exits" (changed transitive input digest yields `mismatch`, `dependency_coverage_partial`, `inputs_mismatch`, stale obligations) | Existing dependency-matrix coverage; no new regression added |
| Changed check method | `regression-added` | `scripts/lib/evidence-assurance-comparison.test.mjs` — "changing a check method for the same id rejects receipt reuse with policy_mismatch and executes fresh" | Missing before this spec: no existing named test proved the collector rejects an existing fresh receipt when the normalized descriptor method (command args) changes for the same check id and executes fresh with a new policy digest/receipt; this spec adds only this test |
| Empty/skipped required scenario | `covered-by-existing` | `scripts/lib/review-gate.test.mjs` — "enforced boundary yields incomplete for missing observations, handover, inputs and check definitions"; "enforced boundary rejects self-authored/unprotected receipts and never counts embedded receipts as observed" (empty handover `missing_required_predicate`; `not_applicable_required_predicate`); `scripts/lib/review-collector.test.mjs` — "read/Git failures distinguish ENOENT, unreadable inputs and git failures; required unreadable inputs fail closed" (`checks_skipped_subject_unverifiable`, zero evidence) | Existing empty handover/required predicate and collector skip coverage; no new regression added |
| Superseded acceptance | `covered-by-existing` | `scripts/lib/assurance-domain-typed.test.mjs` — "semantic support, exception and provenance states stay distinct and never grant authority" (`mismatched_exception`, `exception_expired`, authorized exception `requires_approval`); `scripts/lib/evidence-vertical-journey.test.mjs` — "isolated implementation-to-review and resumed-agent journey is direct-versus-stored equivalent with post-green invalidation" (post-green edit stale; prior run immutable) | Existing mismatched/expired exception and post-green edit coverage; no new regression added |
| Unknown dependency closure conservative | `covered-by-existing` (Peritia-only) | `scripts/lib/evidence-review-ready.test.mjs` — "dependency and applicability invalidation matrix reports exact states, reasons and exits" (missing input/absent current facts/unknown coverage) and "informational and required manifest unknowns and receipt-level lineage unknowns are distinct"; `scripts/lib/evidence-semantic-projection.test.mjs` — "regression: unknown scope is always conservative and never preserved or complete" (and conservative closure tests) | StyleSeed side `partial`/`not-applicable`: pinned files have no dependency-closure model or unknown-dependency fallback; no upstream-equivalence claim, no new regression added |

## Static/local cost comparison

Exact bytes, line counts, symbol surface and measured local timings are in
[`docs/evals/styleseed-assurance-comparison.md`](../../evals/styleseed-assurance-comparison.md).
Static footprint summary:

- Pinned StyleSeed reference (3 files, not vendored): `36,408` bytes / `669`
  lines; `evidence-gate.mjs` `18,413` bytes / `358` lines / 19 functions / 1
  export, `evidence-contract.mjs` `16,257` bytes / `278` lines / 17 functions /
  12 exports, `gate-run.schema.json` `1,738` bytes / `33` lines, no functions.
- Peritia owner modules compared here (6 files: `review-gate.ts`,
  `review-ready.ts`, `contract.ts`, `eligibility.ts`, `semantic-projection.ts`,
  `git-observation.ts`): `306,304` bytes / `8,309` lines / 177 functions / 195
  exports; the 8 focused existing assurance test files are `430,881` bytes /
  `10,502` lines / `99` top-level `test(` declarations (101 raw grep
  occurrences include two template-literal generated-test strings in
  `evidence-vertical-journey.test.mjs`; 156 observed runtime tests across the 8
  listed focused suites, including generated fixture cases), plus the new
  1-test file `5,517` bytes / `145` lines.
- Measured local timings (single macOS arm64 host, one observed sample per
  command, model-free, no upstream execution) are recorded in the evidence file
  as descriptive observations only. They are not a controlled benchmark,
  performance claim or adoption comparison.

## Retain / remodel / defer rationale

- **Retain** Peritia's own implementation, authority boundary and compatibility:
  derived `reviewPolicyDigest`, working-tree/spec/diff subject binding, explicit
  ignored/environment/dependency unknown closure, contract/receipt/bundle
  exact-bytes and canonical-json validation, enforced review boundary,
  review-ready/semantic-projection conservative closure, immutable store records
  and assessment-only authority. Rationale: these are already tested
  Peritia-owned mechanisms under `ADR-0008`/`ADR-0009`/`ADR-0010`; upstream files
  are opaque-hash/staleness and per-gate report checks without policy preimage
  semantics or dependency closure, so adopting or vendoring them would add a
  second kernel, dependency/authority surface and no required capability.
- **Remodel** none: no runtime, CLI, validator, gate, collector, review-ready,
  assurance, semantic, contract, store, schema, version, fixture or policy
  behavior changes. The only implementation addition is the single missing
  model-free changed-check-method regression.
- **Defer / not-applicable** StyleSeed visual/code/temporal scoring and human
  acceptance report artifacts and any dependency-closure comparison: they are
  absent from Peritia (`not-applicable`/explicit limitation) or absent upstream
  (`not-applicable`/`partial`), and no adoption, conformance, second kernel or
  upstream dependency is introduced. `#119` exports and PDLC `#99` retain their
  own authority and compatibility.

## Authority and non-adoption statement

This document is a read-only comparison analysis and coverage record. It does
not copy, vendor, import, package, execute or adopt StyleSeed; it does not add
a second kernel, CLI/verb, schema family, store, graph, dependency or policy
change; it does not claim StyleSeed conformance, equivalence beyond the recorded
mapping, performance superiority, live external consumer or PDLC `#99`
execution; and it grants no approval, merge or policy authority. Peritia keeps
its own authority boundary (`ADR-0009`), narrow pure kernel (`ADR-0008`) and
project-local evidence contract (`ADR-0010`). All tests and gates here are
model-free and require no network or paid draw.

## Limitations

- Comparison is **static read-only inspection** of the three pinned files plus
  existing Peritia code/tests; the upstream gate, schema validation, scoring
  workflows and tests were **not executed** end-to-end.
- Cost/timing is a **single-host descriptive sample**, not a benchmark,
  statistical measurement or performance/adoption claim; no network, model or
  paid draw was used.
- Upstream mechanisms not present in the pinned files (policy preimage/tool/
  config/context identity, dependency closure, unknown-dependency fallback) are
  explicitly recorded absent and are not attributed to StyleSeed. Peritia
  mechanisms without an upstream/Peritia direct counterpart are marked
  `not-applicable`/`partial` rather than invented as covered.
- Peritia SHA-256 digests and exact-byte/canonical-json checks provide content
  identity, not signatures/PKI/attestation or protection against an actor with
  equal filesystem/process access; upstream human acceptance aliases are
  explicitly unauthenticated. Peritia has no human acceptance report artifact
  and no visual/code/temporal scoring pipeline in this slice.
