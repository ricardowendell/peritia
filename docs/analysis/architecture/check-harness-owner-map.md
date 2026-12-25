# Check-harness design and owner map for #135

**Status:** read-only analysis for `SPEC-0242` (`V2.34.0`, `TASK-267`). It
implements nothing, approves nothing, dispatches nothing and closes no issue.
The slice queue in §5 is a **Proposed** recommendation for separate grooming and
human authorization.

**Labels:** **Actual** means observed in the pinned tree at the baseline commit.
**Proposed** means recommendation only; no proposed file, module, verb or
contract version exists in the repository.

**Evidence page:** [`docs/evals/check-harness-design.md`](../../evals/check-harness-design.md)
records the pinned inputs, exact read-only commands/results/counts, host/tool
versions and honest limits.

## 1. Pinned baseline, method and limits

- **Baseline commit:** `2530930da02ecebf7b09b928ad02ce7b377522b5` — the isolated
  worktree `HEAD`, its start point and the merge-base with `main`. The shared
  `main` ref later advanced to `799ebf749ae88fb047f405ad0c5002da2bb2e26f` with
  unrelated `SPEC-0241` commits; the three-dot diff `main...HEAD` resolves
  against the merge-base `2530930`. All inspection below was performed in the
  worktree at `2530930` with a clean tracked tree.
- **Inputs:** repository source, tests, schemas and docs at the baseline; the
  `#135` scope clauses (a)–(i) as quoted in
  [`SPEC-0242`](../../specs/active/SPEC-0242-check-harness-design-and-owner-map.md)
  Scope; accepted vocabulary in [`docs/glossary.md`](../../glossary.md); policy
  in [`docs/pipeline.md`](../../pipeline.md). No external fetch, network call,
  model draw or paid draw was performed.
- **Method:** static read-only inspection (`rg`, `wc -l`, `git rev-parse`,
  `git status`, `git ls-files`), exported-symbol/line/test-count extraction,
  caller searches, and the declared model-free gates in §7. No live
  check-harness or subject-check execution was run beyond the declared gates.
  Selftest ran after restoring `node_modules` locally with
  `npm ci --ignore-scripts --no-audit --no-fund`; it left no tracked change.
- **Actual vs Proposed:** every owner, export, line, count and gap in §2–§4 is
  Actual at the baseline. §5 is Proposed and unapproved.
- **Limits:** line numbers and counts are snapshot-specific and drift after the
  baseline; static inspection can miss runtime behavior; tests are counted
  structurally (`test(`/`it(` occurrences) rather than by executing only the
  listed files; the owner map does not prove that any queued slice will pass
  its future gates; `docs/glossary.md` was read, never edited; nothing here
  grants approval, merge, write or execution authority.

## 2. Owner inventory (Actual)

Each owner lists path(s), language/owner form, exported entry points, existing
tests with observed counts, what it owns, what it explicitly does not own, and
its trust/authority boundary. Line numbers and `wc -l` counts are
baseline positions.

### 2.1 Check declarations and catalog

- **Paths/forms:** `scripts/lib/check-catalog.mjs` (2,399 lines, 23 exports;
  pure data plus pure parsing/validation helpers, imports nothing) and
  `scripts/check-catalog.mjs` (230 lines; the read-only CLI that reads
  repository files and feeds their text to the pure rules).
- **Exports/entry points:** `PROFILES` (`:14`), `EFFECT_CLASSES` (`:37`),
  `TOOL_PREREQUISITES` (`:39`), `CHECKS` (`:179`), `REQUIRED_CHECKS` (`:695`),
  `LOCAL_ONLY` (`:697`), `INTENTIONAL_DIFFERENCES` (`:727`),
  `PACKAGE_SCRIPTS` (`:770`), `PIPELINE_DECLARATIONS` (`:791`), `SETUP` (`:807`),
  `WORKFLOW` (`:816`), `HOOK` (`:868`), `CATALOG` (`:887`),
  `validateWorkflowPlatform` (`:944`), `checkById` (`:1424`), `argvFor`
  (`:1429`), `parseWorkflowJobs` (`:1758`), `parseWorkflowValidateJob`
  (`:1834`), `parseHookCommands` (`:1851`), `parsePipelineGates` (`:1872`),
  `isSafeGlobPattern` (`:1917`), `renderShellCommand` (`:1931`),
  `validateCatalog` (`:1937`).
- **Observed data:** 4 profiles (`fast`, `full`, `ci`, `hook`, `:14-35`); 3
  effect classes (`read-only`, `local-evidence-read`, `temp-fixture-write`,
  `:37`); 20 `CHECKS` entries, all `classification: "required"`, with 11
  `read-only`, 8 `temp-fixture-write` and 1 `local-evidence-read`; 3 paid
  `LOCAL_ONLY` entries (`eval-run`, `eval-compare`, `eval-inspect-judge`,
  `:697-725`); `TOOL_PREREQUISITES` pins `node >=24`, runtime `commander
  15.1.0` and the dev toolchain (`:39-178`). Each check declares `id`, `title`,
  `description`, `modality: "model-free"`, `argv`, `profiles`, `classification`,
  `prerequisites`, `effect`, `timeoutSeconds`, `exitCodes`, `output`,
  `skipRules`, `owner`, `files` and `intentionalDifferences` (see the
  `validate-skills` entry at `:180-195`). `validateCatalog` checks duplicate
  ids, profiles, classification, effect membership, timeout, non-shell `argv`
  (`shell-in-argv`, `:1973-1974`), safe globs, and repository parity.
- **Tests:** `scripts/lib/check-catalog.test.mjs` (1,245 lines, 11 tests),
  `scripts/lib/ci-platform.test.mjs` (496 lines, 7 tests),
  `scripts/lib/workflow-security.test.mjs` (179 lines, 13 tests).
- **Owns:** the single canonical declaration of every deterministic model-free
  repository check — argv, profiles, classification, effect, timeout, exit
  codes, output, skip rules, prerequisites, owner and declaration files — and
  pure validation/parity rules against `package.json`, the workflow,
  `.githooks/pre-commit` and `docs/pipeline.md` `lint`/`selftest` gates.
- **Does not own:** executing any check (`:1-9`; the CLI header `:1-12` says it
  never executes a catalog check); resolving a check plan from activity, risk,
  diff or input dependencies; obligation applicability or authority; evidence
  receipts, gate decisions or store state; any filesystem, process, network,
  clock, randomness or model access in the lib module (it imports nothing).
- **Authority boundary:** static declaration and repository-parity authority
  only. A passing catalog validation proves declaration/parity integrity, not
  that any declared check passes.

### 2.2 Evidence contract and runcheck bridge

- **Paths/forms:** `src/capabilities/evidence/contract.ts` (458 lines, 27
  exports; pure strict TypeScript, no imports), compatibility re-export
  `scripts/lib/evidence-contract.mjs` (35 lines; re-exports 13 contract symbols
  plus 8 eligibility symbols, adds no implementation), and
  `scripts/lib/evidence-adapter.mjs` (97 lines, 6 exports; thin runcheck
  receipt bridge).
- **Exports/entry points:** contract `SCHEMA_VERSION = "1.0.0"` (`:12`),
  `OUTCOMES` (`pass`, `fail`, `unknown`, `error`, `not_applicable`, `:15-20`),
  `EVIDENCE_BASES` (`execution`, `replay`, `derived_grading`, `:24-28`),
  `PROVENANCE_LEVELS` (`:40`), `PROTECTED_HANDOVER_PROVENANCE` (`:49`),
  `ALLOWLIST_COMPATIBILITY_NOTE` (`:52`), `EXECUTION_KEYS` (`:62`),
  `GRADING_KEYS` (`:72`), `RECEIPT_KEYS` (`:92`), `isValidReceiptTimestamp`
  (`:141`), `validateReceiptStructure` (`:157`), `canonical` (`:418`).
  Adapter `PRODUCER = { name: "runcheck", version: "1.0.0" }` (`:11`),
  `TRUSTED_PRODUCERS` (`:12`), `SCHEMA_VERSION` (`:13`), `digestOf` (`:15`),
  `RUNCHECK_POLICY_DIGEST` (`:19`), `receiptForRunCheck` (`:39`).
- **Tests:** `scripts/lib/evidence-contract.test.mjs` (671 lines, 13 tests),
  `scripts/lib/evidence-contract-typed.test.mjs` (1,508 lines, 12 tests),
  `scripts/lib/evidence-adapter.test.mjs` (142 lines, 3 tests),
  `scripts/lib/evidence-adapter-domains.test.mjs` (1,438 lines, 9 tests).
- **Owns:** structural Evidence receipt schema v1, canonical JSON
  serialization, outcome/basis/provenance vocabulary constants, structural
  shape validation; the runcheck bridge that maps a `check-eval-run` verdict to
  an `Evidence receipt` with explicit `"unknown"` identity values where inputs
  are absent (`:52-60`, `:69-88`).
- **Does not own:** trust, provenance classification, gate evaluation or
  regrade eligibility (all in `eligibility.ts`); subject observation or
  execution (adapters); store or bundle; effects. The spec-contract
  `Obligation` term is not defined or mapped here.
- **Authority boundary:** structural validity only; schema validity never
  grants trust or authority (`contract.ts:4-7`; `eligibility.ts:75-76`). Schema
  version `1.0.0` is frozen without a concrete consumer and approved spec.

### 2.3 Typed evidence adapters and compatibility wrappers

- **Paths/forms:** `src/adapters/evidence/git-observation.ts` (1,536 lines, 35
  exports; bounded Git/subprocess observation and review collector
  orchestration; the only module permitted to import `node:child_process`,
  `docs/architecture.md:159`), `src/adapters/evidence/filesystem-io.ts` (284
  lines, 19 exports; bounded filesystem observation), `src/adapters/evidence/store-io.ts`
  (3,852 lines, 37 exports; bounded store effects), `src/adapters/evidence/bundle-io.ts`
  (2,047 lines, 9 exports; bounded bundle export/inspection effects), and thin
  compatibility re-export wrappers `scripts/lib/review-collector.mjs` (28 lines,
  17 re-exported symbols) and `scripts/lib/evidence-store-io.mjs` (31 lines, 18
  re-exported symbols).
- **Exports/entry points:**
  - `git-observation.ts`: `COLLECTOR_VERSION` (`:38`), `DEFAULT_TIMEOUT_MS`
    (`:39`), `MAX_TIMEOUT_MS` (`:40`), `MAX_OUTPUT_BYTES` (`:41`),
    `GIT_MAX_BUFFER` (`:42`), `GIT_TIMEOUT_MS` (`:43`), `EffectClass` (`:45`),
    `EFFECT_CLASSES` (`read_only`, `writes_ignored`, `unknown`, `:46-50`),
    `PRODUCER` (`review-collector@1.0.0`, `:51`), `frameEntriesDigest` (`:100`),
    `runGitCommand` (`:187`), `scanWorkingTree` (`:458`), `workingTreeDigest`
    (`:529`), `scanIgnored` (`:538`), `resolveCommit` (`:588`), `diffFiles`
    (`:595`), `reviewedSubjectDigest` (`:607`), `parseSpec` (`:633`),
    `normalizeCheckDescriptors` (`:854`), `reviewPolicyDigest` (`:858`),
    `runBoundedCheckProcess` (`:946`), `collectReviewPacket` (`:1073`).
  - `filesystem-io.ts`: `MAX_OBSERVED_FILE_BYTES` (`:26`),
    `MAX_SYMLINK_TARGET_BYTES` (`:27`), `fsErrorCode` (`:46`), `realRoot`
    (`:88`), `resolveContainedRealPath` (`:102`), `readlinkPath` (`:137`),
    `readFileBytesBounded` (`:154`), `observePathEntry` (`:217`),
    `hasSymlinkOrUnverifiableComponent` (`:256`), `isExcludedManagedState`
    (`:278`).
  - `store-io.ts`: `exactBytesDigest` (`:269`), `serializeStoreJson` (`:345`),
    `defaultReviewRunId` (`:484`), `observeProjectRoot` (`:567`), `putRecord`
    (`:1738`), `getRecord` (`:1826`), `resolveRecord` (`:1851`), `listRecords`
    (`:1895`), `listRuns` (`:2000`), `listOrphans` (`:2220`), `planCleanup`
    (`:2338`), `applyCleanupPlan` (`:2423`), `planLegacyMigration` (`:2694`),
    `applyMigrationPlan` (`:2843`), `planGitignore` (`:3094`),
    `applyGitignorePlan` (`:3202`), `publishReviewPacket` (`:3430`),
    `loadStoredReviewPacket` (`:3654`).
  - `bundle-io.ts`: `exportEvidenceBundle` (`:545`), `inspectEvidenceBundle`
    (`:2005`), `reviewReadyEvidenceBundle` (`:2026`), `canonicalBundleJson`
    (`:2045`).
- **Tests:** `scripts/lib/review-collector.test.mjs` (1,243 lines, 22 tests),
  `scripts/lib/evidence-store-io.test.mjs` (2,227 lines, 19 tests),
  `scripts/lib/evidence-store.test.mjs` (1,245 lines, 24 tests),
  `scripts/lib/evidence-store-query-parity.test.mjs` (333 lines, 5 tests),
  `scripts/lib/evidence-bundle.test.mjs` (1,932 lines, 16 tests),
  `scripts/lib/review-schema-parity.test.mjs` (885 lines, 7 tests),
  `scripts/lib/review-integration.test.mjs` (800 lines, 10 tests).
- **Owns:** bounded effects: locale-independent Git observation
  (`gitEnvironment`, `:160-166`), `spawnSync` with `shell: false` (`:142`),
  bounded filesystem reads and symlink handling, store read/write/publication/
  cleanup/migration/gitignore plans and application, bundle export/inspection
  with staged atomic publication. The collector scans the subject, normalizes
  caller check descriptors, executes non-reused descriptors through
  `runBoundedCheckProcess`, snapshots ignored paths and the subject before/after
  each check, and assembles a `ReviewPacket` with embedded receipts.
- **Does not own:** pure contracts, gates, provenance rules or projections;
  never writes source, installs dependencies or opens the network
  (`git-observation.ts:5`); provides no sandbox and cannot detect
  change-and-restore mutations (`:11-13`); no check-plan resolution, no gate
  decision and no authority.
- **Authority boundary:** explicit effect adapters only. Callers supply the
  repository, descriptors, existing receipts and trusted producers; observed
  facts and disclosures are claims for later gate evaluation, never approval.
  `git-observation.ts` is the only child-process owner; pure capabilities cannot
  import it (`docs/architecture.md:115-136`, `.dependency-cruiser.mjs:46-61`).

### 2.4 Review collector and review boundary

- **Paths/forms:** collector effects live in
  `src/adapters/evidence/git-observation.ts` (§2.3) behind the re-export
  `scripts/lib/review-collector.mjs`; the pure review gate lives in
  `src/capabilities/evidence/review-gate.ts` (2,293 lines, 42 exports) behind
  the re-export `scripts/lib/review-gate.mjs` (25 lines, 14 re-exported
  symbols); the frozen E3 protocol helper module is
  `scripts/lib/review-enforcement-e3.mjs` (370 lines, 25 exports).
- **Exports/entry points:** `review-gate.ts`: `SCHEMA_VERSION = "1.0.0"`
  (`:30`), `SEVERITIES` (`:33`), `VERDICT_STATES` (`:40`),
  `COVERAGE_STATUSES` (`:47`), types `ReviewSubject` (`:59`), `ReviewCriterion`
  (`:66`), `ReviewSpec` (`:71`), `ReviewDiff` (`:78`), `ReviewCheck` (`:82`),
  `ReviewException` (`:89`), `ReviewEmbeddedEvidence` (`:99`), `ReviewPacket`
  (`:101`), `ReviewFinding` (`:114`), `ReviewFindings` (`:134`),
  `ReviewVerdict` (`:142`), `ReviewGateDecision` (`:182`);
  `isValidReviewTimestamp` (`:236`), `digestOf` (`:267`), `packetDigest`
  (`:273`), `findingsDigest` (`:277`), `verdictDigest` (`:284`),
  `validatePacket` (`:292`), `validateFindings` (`:404`), `validateVerdict`
  (`:478`), `evaluateReviewGate` (`:604`; delegates to `evaluateGate` at
  `:692`), `evaluateEnforcedReviewBoundary` (`:1666`).
  `review-enforcement-e3.mjs`: `MODEL`, `APPROVER`, `APPROVAL_DATE`, `CASES`
  (13), `ARMS`, `REPEAT` (2), `DRAW_CAP` (52), `PAGE_PATH`, `CORPUS_DIR`,
  `CASES_PATH`, `STATE_PATH`, `FIXED_DATE` (`:19-30`), `parseBudgetApproval`
  (`:83`), `gateRun` (`:106`), `corpusHash` (`:155`), `loadCases` (`:165`),
  `validateCases` (`:170`), `planStateRuns` (`:230`), `planDraws` (`:261`),
  `formatPlan` (`:281`), `verdictFromText` (`:293`), `gateFromText` (`:301`),
  `gateCommandSeen` (`:307`), `summariseCaseResult` (`:312`), `sumDraws`
  (`:344`).
- **Tests:** `scripts/lib/review-gate.test.mjs` (1,137 lines, 18 tests),
  `scripts/lib/review-collector.test.mjs` (22 tests),
  `scripts/lib/review-enforcement-e3.test.mjs` (257 lines, 8 tests),
  `src/capabilities/evidence/review-contracts.test.ts` (310 lines, 2 tests),
  `scripts/lib/review-integration.test.mjs` (10 tests),
  `scripts/lib/review-schema-parity.test.mjs` (7 tests).
- **Owns:** pure validation and digests of review packet/findings/verdict;
  fail-closed assessment gate `evaluateReviewGate`; explicit enforced review
  boundary `evaluateEnforcedReviewBoundary` that takes packet/findings/verdict
  plus current `observations` and caller `authority` separately (`:1654-1666`,
  `:1722-1800`); E3 protocol planning/budget/validation/extraction and
  read-only corpus hashing (`:1-7`).
- **Does not own:** collector effects (git-observation); evidence contract
  shape; semantic meaning of a verdict or authorization; E3 model runs (the
  runner owns approved draws; this analysis ran none); check-plan resolution or
  check-harness execution facts.
- **Authority boundary:** assessment (`evaluateReviewGate`) and enforced
  boundary (`evaluateEnforcedReviewBoundary`) are separate; packet/receipt/
  fixture claims never become enforcement authority. Enforced current
  observation rejects stale subject/spec/policy claims, but still grants no
  merge, write or approval authority beyond caller policy.

### 2.5 Eligibility and gate

- **Paths/forms:** `src/capabilities/evidence/eligibility.ts` (648 lines, 20
  exports; pure strict TypeScript, no effects).
- **Exports/entry points:** `validateReceipt` (`:63`), `evaluateGate` (`:177`),
  `regradeEligibility` (`:385`), `createReceiptHandover` (`:542`),
  `isProtectedReceiptHandover` (`:579`), `readReceiptHandover` (`:585`),
  `classifyProducerProvenance` (`:599`), `classifyReceiptProvenance` (`:620`),
  plus option/result types.
- **Tests:** `scripts/lib/evidence-contract.test.mjs` (13 tests),
  `scripts/lib/evidence-contract-typed.test.mjs` (12 tests),
  `scripts/lib/review-gate.test.mjs` (18 tests),
  `scripts/lib/review-integration.test.mjs` (10 tests).
- **Owns:** caller-context receipt validation (trusted producers, subject,
  policy digest, expected inputs, `:63-140`), the pure Gate decision over a
  caller-supplied required-predicate list and receipts returning `deny`,
  `incomplete`, `requires_approval` or `allow` with reasons and per-predicate
  outcomes (`:153-362`), regrade eligibility (`:385`), protected handover
  provenance and producer/ receipt provenance classification (`:542-648`).
- **Does not own:** receipt structural shape/canonicalization (`contract.ts`),
  subject observation or check execution (adapters), obligation applicability
  or obligation-to-predicate relevance, plan resolution, CLI.
- **Authority boundary:** trust policy is caller-supplied; allowlisting never
  raises provenance or grants trust (`contract.ts:40-55`);
  `not_applicable` never self-exempts unless the caller's requirement is
  optional/inapplicable (`eligibility.ts:174-176`); the gate grants no
  authority beyond the caller's policy.

### 2.6 Semantic projection

- **Paths/forms:** `src/capabilities/evidence/semantic-projection.ts` (2,247
  lines, 59 exports; pure, effect-free strict TypeScript).
- **Exports/entry points:** `SEMANTIC_PROJECTION_SCHEMA` (`:32`),
  `SEMANTIC_PROJECTION_CONTRACT_VERSION` (`:33`),
  `SEMANTIC_PROJECTION_AUTHORIZATION` (`:34`), `SEMANTIC_PROJECTION_BOUNDARY`
  (`:36`), `SEMANTIC_ROLE_SOURCES` (`:61`), `SEMANTIC_DEPENDENCY_KINDS`
  (`:165`), `SEMANTIC_DEPENDENCY_STATES` (`:182`), `SEMANTIC_SUPPORT_KINDS`
  (`:197`), `SEMANTIC_OBLIGATION_STATES` (`:222`), `SEMANTIC_RESULT_OUTCOMES`
  (`:237`), `SEMANTIC_PREDICATE_RESULT_STATES` (`:248`),
  `SEMANTIC_APPLICABILITY_STATES` (`:261`), `SEMANTIC_CLOSURE_SCOPES` (`:272`),
  `SEMANTIC_CLOSURE_STATUSES` (`:282`), `SEMANTIC_PRESERVATION_STATUSES`
  (`:292`), `SEMANTIC_CONFLICT_KINDS` (`:306`), `SEMANTIC_REASON_CODES`
  (`:395`), `buildSemanticProjection` (`:1293`).
- **Tests:** `scripts/lib/evidence-semantic-projection.test.mjs` (976 lines, 13
  tests), `src/capabilities/evidence/semantic-projection.test.ts` (432 lines, 5
  tests).
- **Owns:** pure deterministic mapping, sanitizing, ordering and projection of
  caller-supplied evidence bundle facts into obligations, predicate results,
  support labels, dependency/applicability/closure/conflict states and reason
  codes; conservative affected-input closure over supplied facts; keeps
  semantic-only support labeled (`semantic_support_only`, `:1515`, `:1578`) and
  never promotes unresolved role labels, conflicts, invalid receipts or
  unknown scope (`:1-12`). Role sources map accepted vocabulary only — e.g.
  `obligation_definition` → `Obligation`, `criterion` → `AcceptanceCriterion`
  (`:61-95`) — and record `applicability_decision` and `check_execution` as
  unresolved working labels (`:98-121`).
- **Does not own:** reading files/store/bundle (caller supplies facts), making
  semantic judgments (support annotations are caller-supplied), deriving
  obligation-to-predicate relevance from a spec contract, gate decisions, new
  vocabulary.
- **Authority boundary:** assessment data only; never approval, eligibility, an
  enforced gate allow or merge authority (`:6-12`).

### 2.7 Store, bundle and context

- **Paths/forms:** `src/capabilities/evidence/store.ts` (2,269 lines, 118
  exports; pure store layout/lifecycle/publication rules),
  `src/capabilities/evidence/bundle.ts` (3,650 lines, 72 exports; pure bundle
  manifest/validation/inspection/rendering), and the compatibility barrel
  `src/capabilities/evidence/context.ts` (62 lines) preserving the export
  surface over eight pure modules under `src/capabilities/evidence/context/`
  (3,675 lines total: `contract.ts` 431, `primitives.ts` 200, `normalize.ts`
  143, `assess.ts` 516, `analyze.ts` 945, `projections.ts` 682, `handover.ts`
  404, `render.ts` 354).
- **Exports/entry points:** representative values (full export lists were
  extracted during inspection): `store.ts` `STORE_CONTRACT_VERSION` (`:12`),
  `STORE_LAYOUT_VERSION` (`:13`), roots `NAMESPACE_ROOT`/`EVIDENCE_ROOT`/
  `RUNS_ROOT` etc. (`:16-27`), `LIFECYCLE_CLASSES` (`:34`),
  `validateStoreRelativePath` (`:89`), `classifyProjectPath` (`:201`),
  `validateRunId` (`:281`), `classifyRunCompletion` (`:408`),
  `resolveProjectRoot` (`:631`), `classifyDigestEquality` (`:870`),
  `decidePublication` (`:954`), `parseStoredPacketReference` (`:1685`),
  `buildCleanupPlan` (`:1924`), `decideLegacyMigration` (`:1991`),
  `planGitignoreUpdate` (`:2108`).
  `bundle.ts`: `BUNDLE_CONTRACT_VERSION` (`:31`), `BUNDLE_SCHEMA_VERSION`
  (`:32`), `SUPPORTED_BUNDLE_VERSIONS` (`:33`), `BUNDLE_KIND` (`:34`),
  `BUNDLE_ARTIFACT_ROLES` (`:50`), `BUNDLE_OMISSION_CODES` (`:53`),
  `findSensitiveContent` (`:619`), `validateBundleManifest` (`:1079`),
  `buildBundleManifest` (`:1553`), `inspectBundleFacts` (`:1909`),
  `inspectBundleFactsDetailed` (`:2915`), `renderBundleResult` (`:3538`),
  `bundleErrorResult` (`:3603`).
  `context/`: `normalizeCurrent` (`normalize.ts:16`), `buildBoundedContext`
  (`handover.ts:251`), `projectStatus` (`projections.ts:212`),
  `renderContextMarkdown` (`render.ts:8`), `renderResult` (`render.ts:120`),
  `exitCodeForResult` (`render.ts:352`), and the context contract constants in
  `context/contract.ts`.
- **Tests:** `scripts/lib/evidence-context.test.mjs` (1,628 lines, 20 tests),
  `src/capabilities/evidence/context-decomposition.test.ts` (882 lines, 5
  tests), `scripts/lib/evidence-store.test.mjs` (24 tests),
  `scripts/lib/evidence-store-query-parity.test.mjs` (5 tests),
  `scripts/lib/evidence-store-io.test.mjs` (19 tests),
  `scripts/lib/evidence-bundle.test.mjs` (16 tests),
  `scripts/lib/review-schema-parity.test.mjs` (7 tests).
- **Owns:** pure store layout/path containment/lifecycle/publication decisions,
  bundle manifest validation and inspection over supplied facts, and bounded
  deterministic evidence discovery/query/handover context over caller-supplied
  normalized facts (obligations, obligation→predicate bindings, receipts,
  exceptions, current facts) with caps, redaction/escaping and exit-code
  classification. Context obligations are caller-supplied or derived from
  packet criteria (`normalize.ts:42-102`; `analyze.ts:305-352`); bindings
  require explicit manual confirmation and scope containment (`analyze.ts:305-345`).
- **Does not own:** filesystem/store/bundle effects (store-io, bundle-io,
  git-observation), gate/authority decisions, check declarations or plan
  resolution, derivation of obligations from the spec contract, or check
  execution.
- **Authority boundary:** read-only assessment over supplied facts; queries
  never execute checks, call a model/network or grant approval; absent facts
  stay explicit unknown/ineligible (`context.ts:1-17`).

### 2.8 Assurance and review-ready projections

- **Paths/forms:** `src/capabilities/evidence/assurance-projection.ts` (849
  lines, 13 exports; pure, effect-free) and
  `src/capabilities/evidence/review-ready.ts` (1,127 lines, 12 exports; pure,
  effect-free).
- **Exports/entry points:** assurance `ASSURANCE_PROJECTION_SCHEMA` (`:26`),
  `ASSURANCE_PROJECTION_CONTRACT_VERSION` (`:27`),
  `DEFAULT_ASSURANCE_MAX_BYTES = 8192` (`:28`), `ASSURANCE_KIND` (`:29`),
  `ASSURANCE_AUTHORIZATION` (`:30`), `ASSURANCE_BOUNDARY` (`:32`),
  `renderAssuranceMarkdown` (`:509`), `buildAssuranceProjection` (`:717`).
  review-ready `REVIEW_READY_SCHEMA` (`:32`), `REVIEW_READY_CONTRACT_VERSION`
  (`:33`), `REVIEW_READY_AUTHORIZATION` (`:34`), `REVIEW_READY_BOUNDARY`
  (`:36`), `REVIEW_READY_INVALIDATION_REASONS` (`:39`),
  `REVIEW_READY_DISPOSITIONS` (`:60`), `REVIEW_READY_RESULTS` (`:73`),
  `REVIEW_READY_REASON_CODES` (`:83`), `renderReviewReadyMarkdown` (`:483`),
  `buildReviewReadyProjection` (`:741`).
- **Tests:** `scripts/lib/evidence-assurance.test.mjs` (1,764 lines, 12 tests),
  `scripts/lib/evidence-review-ready.test.mjs` (1,543 lines, 11 tests).
- **Owns:** deterministic bounded assurance projection over existing context
  query results (dedupe/sanitize/order/bound; never reimplements query rules;
  `query_only` true and `enforce_eligible` always false, `:1-12`) and the
  review-ready projection over validated bundle facts plus explicit current
  facts, including invalidation reasons and rendering.
- **Does not own:** store/query/gate/observation effects, check declaration or
  execution, authority, or any new vocabulary.
- **Authority boundary:** assessment data only; never approval, current
  eligibility, an enforced gate allow or merge authority
  (`assurance-projection.ts:30-34`, `review-ready.ts:34-38`).

### 2.9 Spec contract (`Obligation` owner)

- **Paths/forms:** `src/capabilities/spec/contract.ts` (777 lines, 21 exports;
  pure strict TypeScript), compatibility re-export
  `scripts/lib/spec-contract.mjs` (21 lines, 11 re-exported symbols), and
  read-only CLI `scripts/spec-contract.mjs` (57 lines).
- **Exports/entry points:** `SPEC_CONTRACT_SCHEMA_VERSION` (`:19`),
  `READINESS_SCHEMA_VERSION` (`:20`), `CONTRACT_PRODUCER` (`:21`),
  `READINESS_PRODUCER` (`:22`), `PROFILES` (`:23`), `DEFAULT_PROFILE` (`:24`),
  `MODALITIES` (`:25`), types `Modality` (`:33`), `Criterion` (`:57`),
  `Obligation` (`:64-74`), `Question` (`:75`), `AcceptedRisk` (`:83`),
  `SpecContract` (`:91`), findings/readiness types (`:115-126`),
  `projectSpecContract` (`:565`), `evaluateSpecReadiness` (`:636`),
  `renderSpecContract` (`:740`), `renderSpecReadiness` (`:765`). CLI exit 0
  valid projection / 2 usage, read or malformed spec; it never writes or
  changes status (`:1-19`).
- **Tests:** `scripts/lib/spec-contract.test.mjs` (211 lines, 14 tests),
  `scripts/lib/spec-contract-typed.test.mjs` (1,482 lines, 11 tests),
  `src/capabilities/spec/contract.test.ts` (408 lines, 2 tests).
- **Owns:** deterministic projection of spec Markdown/frontmatter into
  `SpecContract` (spec digest, outcome, scope, `AcceptanceCriterion` list,
  `Obligation` list with stable ids/modality/quote/source/authority/
  applicability/verification, open questions, accepted risks, task profile)
  and the `SpecReadinessReport`; parsing of obligations (`:432-466`); rendering.
  This is the sole owner of the `Obligation` term.
- **Does not own:** glossary edits; check declarations or check plan; gate
  evaluation; obligation-to-predicate relevance/bindings; writing/mutating the
  spec or flipping status; any check execution or effect.
- **Authority boundary:** read-only deterministic projection; Markdown remains
  authoritative; readiness status is data only, never execution or approval
  authority (`spec-contract.mjs:1-19`).

### 2.10 Declared pipeline gates and catalog checks

- **Paths/forms:** policy [`docs/pipeline.md`](../../pipeline.md) (136 lines;
  frontmatter `lint` `:10`, `selftest` `:11`, active horizon `V2.34.0` `:16`;
  gate notes `:67-71`; before-cut criteria `:109`), `package.json` (43 lines;
  scripts `lint` `:20`, `selftest` `:22`, `typecheck` `:23`, `boundaries`
  `:24`, `docs:check` `:26`, `release:check` `:27`, `security:deps` `:28`;
  single runtime dependency `commander` `15.1.0` `:30-32`), and the gate/
  evidence CLIs: `scripts/check-docs-assurance.mjs` (152 lines),
  `scripts/check-catalog.mjs` (230 lines), `scripts/check-evidence.mjs` (244
  lines), `scripts/spec-contract.mjs` (57 lines), `scripts/spec-check.mjs` (150
  lines), `scripts/review-packet.mjs` (133 lines),
  `scripts/check-review-gate.mjs` (582 lines), plus the evidence command family
  registry `src/cli/evidence-registry.ts` (366 lines, 24 exports; 10 verbs at
  `:16-17`, `EVIDENCE_VERBS` `:226`, `evidenceVerb` `:360`).
- **Observed gate scope:** `scripts/lib/docs-assurance.mjs` `SCOPED_DOCS`
  (`:19-27`) lists README, architecture, contracts evidence README, activation
  profile, diagram registry, service blueprint and CONTRIBUTING; it does not
  list `docs/analysis/architecture/**`; `HISTORICAL_EXEMPT` (`:29-33`) includes
  `docs/specs/**`, `runs/**`, `docs/evals/**`. `scripts/check-evidence.mjs`
  scans only `docs/evals/coverage.md`, `docs/evals/discriminating-cases.md` and
  `docs/evals/*-matrix.md` (`:5-10`; a stray markdown note is prose). The
  evidence CLI family exposes 10 verbs: `run`, `audit`, `status`, `list`,
  `show`, `explain`, `pending`, `context`, `export`, `inspect-bundle`
  (`evidence-registry.ts:16-17,32-58`); all are read-only except the explicit
  `export`. `check-review-gate.mjs` assessment exits 0 for any valid computed
  decision and 2 for usage/read errors; `--enforce` exits 0 only for `allow`,
  1 for `deny`/`incomplete`/`requires_approval`, 2 for errors (`:41-58`).
  `review-packet.mjs` exits 0 complete, 1 incomplete, 2 usage/read error
  (`:15-26`). `check-evidence.mjs` exits 0 no errors, 1 errors, 2 unreadable
  documents (`:32-37`). `check-catalog.mjs` exits 0 valid/parity, 1 violation,
  2 usage/read error (`:13-16`).
- **Tests:** `scripts/lib/docs-assurance.test.mjs` (902 lines, 15 tests),
  `scripts/lib/check-catalog.test.mjs` (11 tests),
  `scripts/lib/ci-platform.test.mjs` (7 tests),
  `scripts/lib/workflow-security.test.mjs` (13 tests),
  `scripts/lib/cli-evidence.test.mjs` (832 lines, 5 tests), plus the declared
  gate commands themselves in §7.
- **Owns:** policy declaration of gates and the active horizon; catalog/CI/
  hook/pipeline parity; read-only gate CLIs and their stable exit semantics;
  the evidence CLI family registry (verb names, option arity, frozen help,
  forwarding target and effect class).
- **Does not own:** executing checks beyond the explicitly declared gate
  commands; adding new verbs; changing policy/horizon (human gate); writing
  specs or status. The package `selftest` script (`package.json:22`) and the
  pipeline frontmatter `selftest` line (`docs/pipeline.md:11`) differ slightly
  (the pipeline line adds `node scripts/check-evidence.mjs`; the package script
  adds staleness/rust-luminary/typed tests); this map records both as observed
  and does not alter either.
- **Authority boundary:** policy routing and model-free command results only; a
  passing gate is not approval or merge authority. `docs/pipeline.md` changes
  only through a human gate.

## 3. Accepted glossary vocabulary mapping (Actual; read-only, no glossary edit)

Every `#135` concept is mapped to an accepted term in
[`docs/glossary.md`](../../glossary.md) at the baseline. `Obligation` means the
spec-contract obligation term only; acceptance criteria are cited as
`AcceptanceCriterion`, never renamed obligations. No term is invented and
`docs/glossary.md` is unchanged. Missing or loose concepts are recorded below
as findings for a separate human gate.

| `#135` concept / work product | Accepted glossary term (baseline line) | Mapping status |
| --- | --- | --- |
| Repository tree / relevant inputs under check | **Subject** (`docs/glossary.md:15`) | Accepted; `reviewedSubjectDigest` binds base/head/working tree/diff. |
| Recorded input value or artifact reference with digest | **Observation** (`:20`) | Accepted. |
| Named check outcome (`pass`, `fail`, `unknown`, `error`, `not_applicable`) | **Predicate result** (`:25`) | Accepted for five outcomes; `skipped` is not in the accepted enumeration (F-2). |
| Recorded check execution evidence | **Evidence receipt** (`:9`) | Accepted; collector `commandReceipt` (`git-observation.ts:863-933`). |
| Tool/function and version that produced the check record | **Producer** (`:30`) | Accepted; `review-collector@1.0.0`, `runcheck@1.0.0`. |
| Trust classification of producer | **Producer provenance** (`:35`) | Accepted; `classifyProducerProvenance` (`eligibility.ts:599`). |
| Tool/config/environment/prompt/isolation identity determining run behaviour | **Execution identity** (`:44`) | Accepted term; collector explicitly records environment and isolation `unknown` (`git-observation.ts:915-921`). |
| Oracle/assertion/rubric/scoring identity judging the outcome | **Grading identity** (`:50`) | Accepted term; collector hardcodes `exit==0`/`exit-status` (`:923-928`). |
| New judgement over an unchanged `Execution identity` | **Derived grading** (`:56`) | Accepted; `derived_grading` basis (`contract.ts:24-28`), `regradeEligibility` (`eligibility.ts:385`). |
| Gate decision over required predicates and receipts | **Gate** (`:62`) | Accepted; `evaluateGate` (`eligibility.ts:177`). |
| Independently observed current facts plus separately supplied caller authority | **Enforcement boundary** (`:68`) | Accepted; `evaluateEnforcedReviewBoundary` (`review-gate.ts:1666`). |
| Declared effect classification of a check/descriptor | **Effect class** (`:124`) | Accepted term; two different owner enumerations exist (F-3). |
| Reviewer judgment supporting a criterion or obligation | **Semantic support** (`:111`) | Accepted; `semantic-projection.ts` `SEMANTIC_SUPPORT_KINDS` (`:197`), never promoted to proof. |
| Spec acceptance criterion | **AcceptanceCriterion** (`:77`) | Accepted, distinct from `Obligation`; semantic role `criterion` is `accepted_distinct` (`semantic-projection.ts:75-85`). |
| Normative spec requirement/prohibition/constraint | **Obligation** (`:282`) | Accepted **only** as the spec-contract term (`src/capabilities/spec/contract.ts:64-74`); never used for acceptance criteria or check requirements. |
| Caller assertion that evidence supports a criterion | **Evidence eligibility** (`:83`) | Accepted. |
| Review input and policy decision | **ReviewPacket** (`:89`), **ReviewFinding** (`:95`), **ReviewVerdict** (`:100`), **ReviewGateDecision** (`:105`) | Accepted; `review-gate.ts`. |
| Declared check definition / declared availability / applicability / required status / authority | — no accepted term — | **Finding F-1 (missing)**: semantic projection already records `applicability_decision` and `check_execution` as `unresolved_working_label` (`semantic-projection.ts:98-121`). Related accepted terms only: `Effect class`, `Obligation` (spec-contract only). |
| Deterministic check plan resolved from activity, policy, risk, diff and input dependencies | — no accepted term — | **Finding F-4 (missing)**: no plan concept in accepted vocabulary; related partial concepts are `Gate` required-predicate list and `ReviewPacket` check requirements. |
| Required check status / required-predicate list | distributed across **Gate** (`:62`) and **ReviewPacket** (`:89`) | **Finding F-5 (loose)**: no standalone term; use those accepted terms, add no synonym. |
| Caller authority / trust policy | distributed across **Gate** (`:62`), **Enforcement boundary** (`:68`), **Producer provenance** (`:35`) | **Finding F-6 (loose)**: no standalone term; caller authority stays separate and no new term is invented. |
| `skipped` predicate outcome | **Predicate result** (`:25`) enum does not include it | **Finding F-2 (missing value)**: five accepted outcomes in `contract.ts:15-20`; do not invent a sixth without a concrete consumer and approved spec. |

**Glossary findings (for a separate human gate; no edit made):**

- **F-1 — Missing term: check declaration / availability / applicability /
  required status / authority.** `check-catalog.mjs` declares checks without
  applicability/authority fields (`CHECKS`, `:179`), while
  `spec/contract.ts:64-74` owns `Obligation` with authority/applicability;
  `semantic-projection.ts:98-121` already refuses to invent terms for
  `applicability_decision` and `check_execution`. The gap register treats this
  as a vocabulary finding, not a licence to redefine `Obligation`.
- **F-2 — Missing outcome value: `skipped`.** `#135` clause (e) names
  `skipped` separately; the accepted `Predicate result` values and
  `OUTCOMES` (`contract.ts:15-20`) are `pass`, `fail`, `unknown`, `error`,
  `not_applicable`. Existing collector code maps skips to incomplete status and
  reasons (e.g. `checks_skipped_subject_unverifiable`,
  `git-observation.ts:1284-1291`).
- **F-3 — Loose/inconsistent `Effect class` vocabulary.** The accepted term
  describes "read-only, writes-ignored or unknown" (`docs/glossary.md:124-129`);
  the collector uses `read_only | writes_ignored | unknown`
  (`git-observation.ts:45-50`) while the check catalog uses `read-only |
  local-evidence-read | temp-fixture-write` (`check-catalog.mjs:37`); no mapping
  owner exists between the two enumerations.
- **F-4 — Missing term: deterministic check plan.** No accepted term for the
  resolved plan from activity/policy/risk/diff/input dependencies; the mapping
  uses descriptive prose only, never a new glossary term.
- **F-5 — Loose term: required check status / required-predicate list.**
  Expressed inside **Gate** ("required-predicate list", `:62`) and
  **ReviewPacket** ("check requirements", `:89`); no standalone term.
- **F-6 — Loose term: caller authority / trust policy.** Expressed inside
  **Gate** (`:62`), **Enforcement boundary** (`:68`) and **Producer provenance**
  (`:35`); no standalone term.

## 4. Verified gap register against `#135` scope (Actual vs #135)

Scope clauses (a)–(i) are quoted from `SPEC-0242` Scope
(`docs/specs/active/SPEC-0242-check-harness-design-and-owner-map.md:130-165`).
Each gap cites the owner inspection that establishes it; no capability is
invented or claimed as verified beyond the inspection.

### GAP-1 — Check definitions, applicability, required status and authority are not resolved together (clause (a))

- **Current-state evidence:** `check-catalog.mjs:179` declares 20 checks with
  argv/profile/classification/effect/prerequisites/timeout/exit codes/skip
  rules/owner/files (`:180-195`), and `validateCatalog` (`:1937+`) validates
  those static fields, but `CHECKS` has no applicability, authority or
  obligation reference and no plan resolver. The module imports nothing and
  never executes a check (`check-catalog.mjs:1-9`). Importers of the catalog are
  the parity CLI and tests (`scripts/check-catalog.mjs:19`;
  `scripts/lib/check-catalog.test.mjs:39`;
  `scripts/lib/ci-platform.test.mjs:19-23`;
  `scripts/lib/typescript-migration-rules.test.mjs:23`;
  `scripts/lib/test-integrity.test.mjs:27`). `spec/contract.ts:64-74`
  projects spec `Obligation`s with modality/authority/applicability
  (`:432-466`), but no module reads both spec obligations and check
  declarations; context obligations/bindings are caller-supplied or derived
  from packet criteria (`context/normalize.ts:42-102`;
  `context/analyze.ts:305-352`).
- **Missing responsibility:** an owner that reads project-owned check
  definitions and applicable approved obligations, separates declared
  availability, applicability, required status and authority, and treats
  unknown applicability as explicit (never silently optional).
- **Order/severity rationale:** foundational for every other clause; a pure,
  dependency-free owner is the smallest coupling step and must exist before
  plan resolution, execution and gate consumption.
- **Addressed by:** S1.

### GAP-2 — No deterministic check-plan resolution or conservative unknown-input closure (clause (b))

- **Current-state evidence:** the only profile-like selection is the four
  static `PROFILES` (`check-catalog.mjs:14-35`) and `argvFor`
  (`check-catalog.mjs:1429`), which maps a declared check and profile to argv;
  no activity, policy, risk, diff or input-dependency input exists in the
  declaration model or resolver. The closest closure owner is
  `semantic-projection.ts` (conservative affected-input closure over supplied
  bundle facts; header `:1-12`, `SEMANTIC_CLOSURE_SCOPES` `:272`,
  `SEMANTIC_CLOSURE_STATUSES` `:282`, `buildSemanticProjection` `:1293`), which
  does not operate on check declarations. Collector receipt reuse rejects
  reuse when subject inputs are unverifiable (`reuse_blocked_subject_unverifiable`,
  `git-observation.ts:1233-1237`) but only after an execution receipt already
  exists; there is no pre-execution plan with a conservative "full subject or
  fresh execution" rule.
- **Missing responsibility:** deterministic plan resolution from explicit
  activity/profile/policy/risk/diff/input-dependency inputs, with unknown input
  closure conservatively requiring the full subject or fresh execution.
- **Order/severity rationale:** immediately after GAP-1; execution and gate
  slices consume its resolved descriptors and required checks.
- **Addressed by:** S1.

### GAP-3 — Tool/config/environment identity and relevant input closure are explicitly unknown (clause (c))

- **Current-state evidence:** bounded subject/input observation already exists
  in `git-observation.ts` and `filesystem-io.ts`: exact Git/NUL paths and
  length-prefixed digests (`git-observation.ts:4-9`, `frameEntriesDigest`
  `:100-121`), explicit missing/unreadable/unverified buckets
  (`ProblemBucket` `:317`, `WorkingTreeScan` `:326-336`, `problems.missing`/
  `unreadable`/`unverified` recorded at `:1155-1182`; `observePathEntry`
  `filesystem-io.ts:217-254`), symlink policy (`symlinks:
  "link_path_and_target_string_only"` `git-observation.ts:1524`;
  `resolveContainedRealPath` `filesystem-io.ts:102`, `readlinkPath` `:137`),
  gitlink/submodule policy (`gitlinks` `:1525`; nested clean/dirty/missing
  checks `:372-425`), ignored snapshotting (`scanIgnored` `:538`, closure
  `:1526`), no shell (`shell: false` `:142`) and controlled Git environment
  (`gitEnvironment` `:160-166`). However identity is explicitly unknown:
  closure `environment_identity: "unknown"`, `dependency_identity: "unknown"`,
  `ignored_relevant_closure: "unknown"` (`:1527-1529`); disclosures
  `environment_identity_unknown` (`:1126-1128`) and
  `dependency_identity_unknown` (`:1130-1132`); `commandReceipt`
  `execution_identity.environment: "unknown"`, `isolation: "unknown"`
  (`:915-921`).
- **Missing responsibility:** explicit observation of tool version/config,
  environment and dependency identity, and relevant input closure for the
  resolved plan, without ambient dependency in pure code; missing vs unreadable
  and symlink/gitlink/ignored policies must remain explicit for check-harness
  descriptor execution.
- **Order/severity rationale:** first step of S2; predicate/oracle identity and
  compatibility checks (GAP-5) and independent observation (GAP-7) depend on
  these facts.
- **Addressed by:** S2.

### GAP-4 — Descriptor execution lacks environment allowlist, runtime approval enforcement and isolated-workspace policy (clause (d))

- **Current-state evidence:** `git-observation.ts` already implements bounded
  caller-authorized execution: `normalizeCheckDescriptors` (`:854`, schema
  `:708-719`, validation `:750-852`) with argv/cwd/timeout/maxOutputBytes/
  required/effect_class/approval/accepted_bases; `runBoundedCheckProcess`
  (`:946-998`) uses `spawnSync` with `shell: false` (`:142`), explicit timeout
  and output cap; `runDescriptor` (`:999-1010`) contains `cwd` via
  `resolveContainedRealPath`; omitted `effect_class` defaults to `unknown` with
  disclosure (`:826-836`, `:1138-1152`); writing ignored paths under declared
  `read_only` produces `read_only_effect_violation` (`:1422-1434`); persistent
  subject changes are re-observed and fail `subject_changed_during_check`
  (`:1442-1453`). Observed gaps: (1) no environment allowlist — `runDescriptor`
  (`:999-1010`) passes only command/args/cwd/timeout/maxOutputBytes, so the
  child inherits `process.env`; only fixed Git commands use `gitEnvironment`
  (`:160-166`); (2) `approval` is accepted/stored (`:814-819`, packet checks
  `:1499-1502`) but the execution loop (`:1292-1478`) never requires approval
  before running a descriptor; (3) no isolated workspace support and no sandbox
  guarantee — closure `sandbox: "none"` (`:1530`) and header `:11-13` states
  snapshots cannot prevent arbitrary command side effects or detect
  change-and-restore mutations; (4) no remote command ingestion exists today
  (argv is caller-supplied; catalog forbids shell syntax `:1973-1974`, but the
  collector does not apply that catalog rule), and no explicit observation vs
  sandbox boundary is defined for check-harness execution.
- **Missing responsibility:** explicit environment allowlist for descriptors,
  runtime enforcement of caller authorization/approval, documented
  mutation/re-observation semantics (persistent changes vs undetectable
  change-and-restore) and an explicit isolated-workspace policy (only where
  required and available, else an explicit not-available outcome).
- **Order/severity rationale:** after GAP-3 observation facts and before
  GAP-5 predicate/oracle compatibility; must extend the existing
  `git-observation.ts` effect owner rather than add a new child-process adapter
  (`docs/architecture.md:159`).
- **Addressed by:** S2.

### GAP-5 — Immutable execution facts, known oracle, outcome separation and compatibility-based reuse are incomplete (clause (e))

- **Current-state evidence:** the evidence contract v1 defines five outcomes
  `pass|fail|unknown|error|not_applicable` (`contract.ts:15-20`) and three
  evidence bases `execution|replay|derived_grading` (`:24-28`); there is no
  `skipped` outcome (F-2). Collector `commandReceipt` records only
  `pass|fail|error` (`DescriptorOutcome` `:935-941`) and stores stdout/stderr
  as sha256 digests in receipt inputs (`:910-911`) rather than immutable
  artifact content/references. Grading identity is hardcoded
  `oracle_assertions: "exit==0"`, `scoring_policy: "exit-status"`
  (`:923-928`); check-catalog declares `exitCodes` and `output` but no oracle
  identity. Receipt reuse validates producer/subject/policy through
  `validateReceipt` (`git-observation.ts:1215-1222`; `eligibility.ts:63-140`),
  which checks trusted producer, subject tree/base, policy digest and only
  caller-supplied expected inputs (`eligibility.ts:118-140`); it does not
  compare tool/oracle identity, grading identity or relevant input/dependency
  identity, and ignores `accepted_bases` compatibility unless a caller passes
  inputs. `regradeEligibility` (`eligibility.ts:385`) and `EVIDENCE_BASES`
  own the derived-grading concept.
- **Missing responsibility:** preserve immutable execution facts/artifact
  references (reuse store/bundle artifact paths), declare a known per-check
  oracle, preserve `unknown`/`error`/`skipped`/`not-applicable` separately
  without silent conflation, and reuse receipts only when subject, policy,
  relevant inputs, tool/oracle identity and accepted evidence basis are
  compatible.
- **Order/severity rationale:** third step of S2; depends on GAP-3 identity and
  GAP-4 execution semantics and supplies predicate results to GAP-6/GAP-7.
- **Addressed by:** S2.

### GAP-6 — No owner resolves obligation-to-predicate relevance from spec obligations (clause (f))

- **Current-state evidence:** `Semantic support` is accepted and preserved as
  labeled judgment only (`semantic-projection.ts:197`, `semantic_support_only`
  `:1515`, `:1578`; `SEMANTIC_ROLE_SOURCES` maps `obligation_definition` to
  `Obligation` and `criterion` to `AcceptanceCriterion`, `:61-95`).
  Obligation→predicate relevance in context exists only as caller-supplied
  bindings: `normalize.ts:95-102` accepts `{obligation, predicate, confirmed,
  confirmedBy, scope}`; `context/analyze.ts:305-345` (`evaluateBindings`) marks
  a binding ineligible unless `confirmed === true` and `confirmedBy` is
  non-empty and the binding scope is contained in supplied spec scope. Context
  obligations are caller-supplied or derived from packet criteria
  (`normalize.ts:42-50`, `analyze.ts:352+`), not from the spec contract's
  `Obligation`s (`spec/contract.ts:64-74`). `semantic-projection.ts` maps
  caller-supplied obligations/review bindings into dispositions
  (`:1530+`) but has no derivation of relevance. No owner proposes candidate
  obligation-to-predicate bindings or extracts semantic-support judgments from
  a spec contract; there is no bridge between `spec/contract.ts` obligations
  and declared checks/predicates.
- **Missing responsibility:** pure obligation-to-predicate relevance resolution
  (reusing `spec/contract.ts` `Obligation`/`AcceptanceCriterion`, declared
  checks and predicate results) that keeps semantic support explicitly labeled,
  requires explicit caller confirmation for deterministic bindings, and never
  treats semantic judgment as deterministic proof; `Obligation` stays confined
  to the spec-contract term.
- **Order/severity rationale:** S3 after S1 and S2; gate integration (S4)
  consumes resolved bindings, so this must land before gate/CLI.
- **Addressed by:** S3.

### GAP-7 — No gate flow combines check-plan facts, independent observation and caller authority (clause (g))

- **Current-state evidence:** `evaluateGate` (`eligibility.ts:153-362`) already
  returns `deny|incomplete|requires_approval|allow` with reasons over
  caller-supplied `requiredPredicates`/`receipts`/`trustedProducers`/`subject`/
  `policyDigest`/`inputs`/approval. `evaluateReviewGate` (`review-gate.ts:604+`)
  wraps it (`evaluateGate` called at `:692`) for review packets;
  `evaluateEnforcedReviewBoundary` (`:1666+`) requires separately supplied
  current `observations` (subject/spec/policy/checks/receipts) and caller
  `authority`, compares packet claims against observations and fails closed on
  missing/malformed observations (`:1736-1860`). Neither owner consumes a
  resolved check plan or check-harness predicate outcomes: there is no mapping
  from a check plan + obligation relevance to required predicates/evidence and
  no gate entry that independently observes current subject facts for the
  check-harness vertical slice while keeping caller authority separate.
- **Missing responsibility:** check-harness gate orchestration over a resolved
  plan and named predicate outcomes against independently observed current
  subject facts with separately supplied caller authority, returning
  `deny`/`incomplete`/`requires_approval`/`allow` with reasons, reusing
  `evaluateGate`, `evaluateReviewGate`/`evaluateEnforcedReviewBoundary` and the
  existing receipt/observation contracts.
- **Order/severity rationale:** S4, after S1–S3; it consumes plan, observed
  facts, outcomes and bindings and must not widen contracts.
- **Addressed by:** S4.

### GAP-8 — No check-harness CLI surface; any new verb is unjustified without a named consumer (clause (h))

- **Current-state evidence:** existing composable CLI JSON/text surfaces with
  stable exits are owned by `peritia evidence` (10 verbs at
  `src/cli/evidence-registry.ts:16-17,226`: run, audit, status, list, show,
  explain, pending, context, export, inspect-bundle; all read-only except
  explicit export, `:46-58`; exit 0/1/2 semantics in help `:54-58`),
  `check-review-gate.mjs` (assessment exit 0 computed / 2 errors; `--enforce`
  exit 0 allow only, 1 otherwise, 2 errors, `:41-58`),
  `review-packet.mjs` (exit 0 complete / 1 incomplete / 2 error, `:15-26`) and
  `check-evidence.mjs` (exit 0/1/2, `:32-37`). No verb or script exposes
  check-plan resolution, check-harness descriptor execution or check-harness
  gate evaluation. Existing review/evidence commands are the surfaces to
  reuse first; no concrete consumer currently requires a new `peritia` verb.
- **Missing responsibility:** a check-harness surface composed from existing
  owners with assessment backwards compatibility (exit 0 means computed;
  enforcement returns nonzero unless allow); no overlapping CLI verb without a
  named concrete consumer and separate human decision.
- **Order/severity rationale:** S4; the first slice introduces no new CLI verb
  or contract version. Any proposed verb remains a separate human decision.
- **Addressed by:** S4 (reuse existing surfaces; new verb deferred).

### GAP-9 — Explicit non-goals and constraints verified; no gap (clause (i))

- **Current-state evidence:** no generic rules engine, ontology platform or
  dynamic plugin discovery exists; the architecture declares only explicit pure
  capabilities and effect adapters (`docs/architecture.md:115-136,156-161`) and
  dependency-cruiser enforces purity (`docs/architecture.md:198-205`;
  `.dependency-cruiser.mjs:46-61`). There is one evidence store/bundle/context
  family (`store.ts`, `bundle.ts`, `context.ts`) with contract versions
  `1.0.0` (`contract.ts:12`, `review-gate.ts:30`, `evidence-adapter.mjs:13`,
  `assurance-projection.ts:27`, `review-ready.ts:33`). The only runtime
  dependency is `commander 15.1.0` (`package.json:30-32`;
  `check-catalog.mjs:41-46`). Paid/model/network draws are excluded from the
  catalog (`LOCAL_ONLY`, `check-catalog.mjs:697-725`) and from this analysis;
  pure modules declare no effects. Existing compatibility wrappers keep
  unchanged export surfaces and behavior (`scripts/lib/review-collector.mjs:1-8`,
  `scripts/lib/review-gate.mjs:1-8`, `scripts/lib/evidence-contract.mjs:1-8`).
  Existing subject observation, evidence contracts, review collector and
  enforced review boundary are the mandated reuse owners.
- **Missing responsibility:** none. These are retained constraints for every
  slice; any change to an existing collector/review-gate/evidence contract,
  new store/schema family, new dependency, new paid/model/network draw or CLI
  verb requires a concrete consumer, an approved spec and a human gate.
- **Order/severity rationale:** applies to the whole queue as a gate, not a
  slice.
- **Addressed by:** retained constraint (no slice).

## 5. Confirmed ordered slice queue (Proposed; not approved or dispatched)

**Ordering evidence (actual coupling):** the declaration catalog is pure,
dependency-free and already owns argv/profiles/effects (`check-catalog.mjs`);
the spec contract is pure and owns `Obligation` (`spec/contract.ts`); the only
child-process effect owner is `git-observation.ts` (`docs/architecture.md:159`);
the gate/enforced boundary are pure and consume caller-supplied receipts and
current observations (`eligibility.ts`, `review-gate.ts`); semantic/context
projections consume supplied facts and never observe; the evidence CLI family
is a thin forwarding registry (`src/cli/evidence-registry.ts`). Therefore:

1. Plan resolution must precede execution: S2 consumes resolved descriptors and
   applicability/required status from S1, and cannot safely resolve them itself.
2. Observation/execution facts and predicate outcomes must precede relevance
   and gate: S3 and S4 consume named outcomes, identity and compatibility facts
   from S2.
3. Obligation relevance (S3) is separated from the gate/CLI (S4) so semantic
   support labeling and explicit caller-confirmed bindings land before gate
   integration consumes them.
4. Adjustment confirmed from coupling: environment/approval/isolation
   semantics stay inside S2 with existing adapters rather than adding a new
   effect owner, and no slice changes frozen contracts or adds a CLI verb.

This confirms the natural order: **declarations/plan resolution → bounded
observation/execution facts + predicate outcomes → obligation mapping →
gate/CLI surface**.

**First-slice CLI-verb and contract-version decision:** S1 introduces **no**
new `peritia` CLI verb, **no** new contract version and **no** new schema
family. That decision applies to the whole queue: any new verb, schema,
contract version or outcome value is out of scope and requires a named concrete
consumer plus a separate human decision. No slice adds a runtime dependency,
store, rules engine, ontology or plugin discovery, and no slice modifies
existing collector/review-gate/evidence contracts without a concrete consumer
and approved spec.

### S1 — Check declaration inventory and deterministic plan resolution (pure)

- **Addresses:** GAP-1, GAP-2 (clauses (a), (b)).
- **Scope:** pure projection/resolver that consumes the canonical declaration
  source `scripts/lib/check-catalog.mjs` plus explicit caller inputs
  (activity/profile, policy, risk, diff, input dependencies) and returns a
  deterministic check plan that separates declared availability, applicability,
  required status and authority; unknown applicability is explicit and never
  silently optional; unknown input closure conservatively requires the full
  subject or fresh execution; preserves existing `Obligation` meaning only
  from `spec/contract.ts` and `AcceptanceCriterion` separately.
- **Non-goals:** no check execution, process spawn or observation; no gate or
  CLI verb; no schema/contract version; no new store/dependency; no change to
  existing catalog check semantics beyond additive metadata if grooming proves
  it necessary; no glossary edit.
- **Dependencies/ordering:** first; none.
- **Expected declared files (candidate; final list at grooming):**
  `src/capabilities/check/plan.ts`, `src/capabilities/check/plan.test.ts`,
  `scripts/lib/check-plan.mjs` (thin compatibility wrapper feeding declarations
  from `check-catalog.mjs` into the pure capability; pure capabilities cannot
  import `scripts/**` per `.dependency-cruiser.mjs:46-61`),
  `scripts/lib/check-plan.test.mjs`; `scripts/lib/check-catalog.mjs` and
  `scripts/lib/check-catalog.test.mjs` only if additive declaration metadata is
  strictly required.
- **Reuse targets:** `scripts/lib/check-catalog.mjs` (`CHECKS`, `PROFILES`,
  `EFFECT_CLASSES`, `argvFor`, `renderShellCommand`, `validateCatalog`) as the
  canonical declaration source and profile resolver; `src/capabilities/spec/contract.ts`
  for `Obligation`/`AcceptanceCriterion` shapes (never redefining them);
  existing pure-capability layout/wrapper pattern (`docs/architecture.md:115-136`).
- **CLI-verb/contract-version decision:** none (no new verb, no contract
  version, no schema).
- **Model-free verification:** pure unit tests for availability/applicability/
  required/authority separation, unknown applicability (not optional),
  conservative unknown closure, deterministic ordering and `argvFor` reuse;
  run `node --test` on the new tests, plus the candidate slice's declared
  pipeline gates (`check-catalog`, `check-docs-assurance`, `spec-contract`,
  `spec-check` on its own spec, full `selftest`). No model, network, paid draw
  or live check execution beyond the declared gates.

### S2 — Bounded check observation/execution facts and named predicate outcomes

- **Addresses:** GAP-3, GAP-4, GAP-5 (clauses (c), (d), (e)).
- **Scope:** extend the existing bounded effect owner
  (`src/adapters/evidence/git-observation.ts` + `filesystem-io.ts`) and pure
  helper(s) for check-harness execution: capture tool/config/environment and
  dependency identity explicitly; apply an explicit environment allowlist and
  runtime approval enforcement for caller-authorized descriptors while keeping
  no shell and no remote command ingestion; make persistent mutation
  re-observation explicit and document the change-and-restore limit; record an
  explicit isolated-workspace policy/outcome (only where required and
  available; do not claim a sandbox); record immutable execution facts/artifact
  references (reusing store/bundle artifact handling) and a known per-check
  oracle; preserve `unknown`/`error`/`not_applicable` separately and represent
  not-executed/skipped explicitly through existing incomplete/reason mechanisms
  without inventing a sixth outcome; reuse receipts only when subject, policy,
  relevant inputs, tool/oracle identity and accepted evidence basis are
  compatible.
- **Non-goals:** no new effect adapter or second child-process owner; no new
  store/schema/contract version or `Predicate result` enum value without a
  separate approved spec; no gate or CLI verb; no network/model/paid draw; no
  change to frozen review-gate/evidence behavior.
- **Dependencies/ordering:** depends on S1 for the resolved plan and
  descriptor/applicability inputs.
- **Expected declared files (candidate; final list at grooming):**
  `src/adapters/evidence/git-observation.ts`, `src/adapters/evidence/filesystem-io.ts`
  (only if input observation changes), `src/capabilities/check/facts.ts`
  (pure identity/outcome/predicate normalization/compatibility helper),
  `scripts/lib/review-collector.test.mjs` or a new focused adapter test file,
  and `src/capabilities/check/facts.test.ts`; reuse `src/capabilities/evidence/contract.ts`
  and `store.ts`/`bundle.ts` without modifying their versions.
- **Reuse targets:** `src/adapters/evidence/git-observation.ts`
  (`runBoundedCheckProcess`, `normalizeCheckDescriptors`,
  `collectReviewPacket`, `scanWorkingTree`, `scanIgnored`,
  `reviewedSubjectDigest`), `src/adapters/evidence/filesystem-io.ts`,
  `src/capabilities/evidence/contract.ts` (`OUTCOMES`, `EVIDENCE_BASES`,
  receipt shape), `src/capabilities/evidence/eligibility.ts` (`validateReceipt`,
  `regradeEligibility`), `src/capabilities/evidence/store.ts`/`bundle.ts`
  artifact references, and `scripts/lib/review-collector.mjs` unchanged
  compatibility wrapper.
- **CLI-verb/contract-version decision:** none (no new verb, no contract
  version, no schema; F-2 `skipped` remains a finding for a human gate).
- **Model-free verification:** adapter/unit tests with temporary Git fixtures
  following `scripts/lib/review-collector.test.mjs` patterns (model-free, no
  network): missing vs unreadable, symlink/gitlink/ignored policies, shell
  refusal, timeout/output bounds, environment allowlist, approval refusal,
  identity unknown-vs-observed, mutation re-observation limit, compatibility
  rejection of stale/mismatched receipts, outcome separation; plus the slice's
  declared pipeline gates and full `selftest`.

### S3 — Obligation-to-predicate relevance with labeled semantic support

- **Addresses:** GAP-6 (clause (f)).
- **Scope:** pure relevance owner that consumes `spec/contract.ts`
  `Obligation`/`AcceptanceCriterion` projections, declared checks/predicate
  results from S2 and explicit caller inputs to produce candidate
  obligation-to-predicate bindings: deterministic bindings require explicit
  caller confirmation (reusing the existing `confirmed`/`confirmedBy`/`scope`
  contract semantics); semantic support stays explicitly labeled as judgment
  and is never treated as deterministic proof; `Obligation` remains confined
  to the spec-contract term; no new vocabulary or glossary edit.
- **Non-goals:** no gate decision, no CLI verb, no execution/observation, no
  new schema/contract version, no glossary change, no automatic promotion of
  semantic support or unresolved labels.
- **Dependencies/ordering:** depends on S1 (declarations/plan) and S2
  (predicate outcomes/identity facts); gates S4.
- **Expected declared files (candidate; final list at grooming):**
  `src/capabilities/check/relevance.ts`,
  `src/capabilities/check/relevance.test.ts`,
  `scripts/lib/check-relevance.mjs` (thin wrapper if scripts consume it),
  `scripts/lib/check-relevance.test.mjs`.
- **Reuse targets:** `src/capabilities/spec/contract.ts`
  (`projectSpecContract`, `Obligation`, `AcceptanceCriterion`),
  `src/capabilities/evidence/context/normalize.ts` + `context/analyze.ts`
  binding shape/confirmation/scope rules (`:95-102`, `:305-345`),
  `src/capabilities/evidence/semantic-projection.ts` support labeling and
  `semantic_support_only` semantics, `docs/glossary.md` terms read-only.
- **CLI-verb/contract-version decision:** none (no new verb, no contract
  version, no schema).
- **Model-free verification:** pure projection tests covering confirmed vs
  unconfirmed bindings, scope containment, semantic-only labeling never
  promoted, unknown applicability/outcome separation, duplicate/conflicting
  predicates, and `Obligation` vs `AcceptanceCriterion` distinctness; plus the
  slice's declared pipeline gates and full `selftest`.

### S4 — Check-harness gate evaluation and CLI integration over existing surfaces

- **Addresses:** GAP-7, GAP-8 (clauses (g), (h)).
- **Scope:** pure gate orchestration over S1's plan, S2's execution facts and
  named predicate outcomes and S3's confirmed bindings, independently
  observing current subject facts through the existing observation adapter and
  accepting caller authority separately, returning
  `deny`/`incomplete`/`requires_approval`/`allow` with reasons by calling
  `evaluateGate` / `evaluateEnforcedReviewBoundary` / `evaluateReviewGate`;
  expose it through existing review/evidence surfaces first (e.g. the
  existing enforcement mode of `scripts/check-review-gate.mjs` or an
  existing evidence command path) while preserving assessment exit 0 =
  computed and enforcement exit nonzero unless allow; no overlapping CLI verb.
- **Non-goals:** no new `peritia` verb; no new contract/schema version; no
  change to existing gate/review/evidence contracts; no authority uplift; no
  store/network/model draw; no new CLI renderer duplicating existing
  JSON/text/exit handling; no `#135` closure claim.
- **Dependencies/ordering:** depends on S1, S2 and S3; last slice of the
  confirmed queue.
- **Expected declared files (candidate; final list at grooming):**
  `src/capabilities/check/gate.ts`, `src/capabilities/check/gate.test.ts`,
  `scripts/lib/check-gate.mjs` (thin wrapper if scripts consume it),
  `scripts/lib/check-gate.test.mjs`; `scripts/check-review-gate.mjs` only if
  wiring into its existing enforced mode (no verb registry change). Any
  change to `src/cli/evidence-registry.ts` or a new CLI verb is excluded from
  this queue and remains a separate human decision.
- **Reuse targets:** `src/capabilities/evidence/eligibility.ts` (`evaluateGate`,
  `validateReceipt`), `src/capabilities/evidence/review-gate.ts`
  (`evaluateReviewGate`, `evaluateEnforcedReviewBoundary`),
  `src/adapters/evidence/git-observation.ts` observation/collector,
  `src/cli/evidence-registry.ts` existing verbs and
  `scripts/check-review-gate.mjs` exit semantics, existing JSON/text renderers
  (`context/render.ts`, `bundle.ts` renderers) without duplication.
- **CLI-verb/contract-version decision:** none (reuse existing commands; any
  new verb or contract version requires a named concrete consumer and separate
  human decision).
- **Model-free verification:** pure gate tests for
  deny/incomplete/requires_approval/allow with reasons, stale/missing
  observations, separate caller authority, approval-required entries, and
  assessment-vs-enforcement exit semantics; script-level tests for JSON/text
  output and exit codes (assessment 0 for computed results; enforcement 0 only
  for allow); reuse existing gate/enforced-boundary tests unchanged; plus the
  slice's declared pipeline gates and full `selftest`.

## 6. Retained, deferred and out-of-scope boundaries

**Retained invariants (all slices):**

- `scripts/lib/check-catalog.mjs` stays the single canonical check-declaration
  source; no duplicate catalogue.
- Evidence contract v1 and existing contract versions stay at `1.0.0`;
  existing collector/review-gate/evidence contracts are frozen without a
  concrete consumer and approved spec.
- `git-observation.ts` remains the only child-process owner; pure capabilities
  stay effect-free and cannot import adapters, scripts or dependencies
  (`docs/architecture.md:115-136`, `.dependency-cruiser.mjs:46-61`).
- `Obligation` stays the spec-contract term only; acceptance criteria are
  `AcceptanceCriterion`; `docs/glossary.md` is unchanged.
- Assessment and enforcement remain separate: caller authority is supplied
  separately; packets/receipts/claims never uplift trust; no gate or projection
  grants approval or merge authority.
- No new store, schema family, runtime dependency, generic rules engine,
  ontology platform, dynamic plugin discovery, model/network/paid draw, or
  horizon/`#135` closure decision in any queued slice.
- `docs/milestones/V2.34.0.md` (active horizon manifest) is not edited; policy
  and glossary changes remain human-gated.

**Deferred with reason:**

- **New `peritia` CLI verb / contract version / schema family:** no concrete
  consumer is named today; requires a separate human decision and approved
  spec. S4 reuses existing commands first.
- **`skipped` predicate outcome value (F-2) and other glossary terms/findings
  (F-1, F-3–F-6):** accepted vocabulary and frozen contracts are read-only in
  this queue; changes require a human gate. S2/S3 represent unknowns and skips
  through existing incomplete/reason and labeled-support mechanisms, not new
  schema values.
- **Isolated workspace execution:** S2 records the explicit policy/outcome and
  retained `sandbox: "none"` limit; actual isolated-workspace execution is
  deferred until a concrete requirement and available workspace mechanism are
  approved, and must not create a second effect adapter without an approved
  architecture change.
- **Generic rules engine / ontology / dynamic plugin discovery:** explicit
  `#135` non-goals and out of scope.
- **`#135` closure, horizon activation, slice dispatch or implementation
  approval:** out of scope; this map is a read-only recommendation for separate
  grooming and human authorization.
- **Changing catalog classification/effect enumerations or `docs/pipeline.md`
  policy:** human-gated; F-3 records the effect-class inconsistency without
  resolving it.

## Related records

- [`SPEC-0242`](../../specs/active/SPEC-0242-check-harness-design-and-owner-map.md)
  — the read-only design/owner-map contract (TASK-267).
- [`docs/evals/check-harness-design.md`](../../evals/check-harness-design.md)
  — pinned inputs, read-only commands/results/counts/citations, versions and
  limits.
- [`docs/glossary.md`](../../glossary.md) — accepted vocabulary (read-only).
- [`docs/pipeline.md`](../../pipeline.md) — policy, gates and active horizon
  `V2.34.0`.
- [`docs/milestones/V2.34.0.md`](../../milestones/V2.34.0.md) — active horizon
  manifest (untouched; referenced only).
- [`docs/analysis/architecture/ddd-ownership-interfaces-reconciliation.md`](ddd-ownership-interfaces-reconciliation.md)
  — prior-art actual-vs-proposed reconciliation structure.
