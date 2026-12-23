# Refreshed contract, schema and TypeScript inventory, tiered matrix, semantic delta and APSD #32 handoff

Status: **read-only current-state inventory plus unadopted proposals** for
`SPEC-0226` (`V2.33.0` Phase 1A, issues `#106`/`#121`, `TASK-252`). This page
is documentation and evidence only. It changes no production code, schema,
contract, fixture, dependency, package/CI/policy, authority, frozen artifact,
historical record or APSD repository file, adopts no tooling and claims no
conformance, trust uplift, approval or authority.

- **Pinned observed Peritia revision:** `bdccb0609c2b3360ad3b4e0fb42b8d5cf81b985b`
  (`bdccb06`, the base of the SPEC-0226 worktree; every path and count below is
  from that checkout).
- **Observed host and tools:** Darwin `27.2.0` arm64 (single macOS host), Node
  `v24.22.3`, npm `11.19.1`, Git `2.56.1`. Pinned dev tooling in
  `package.json` is `typescript@7.0.2`, `@types/node@24.19.5`,
  `dependency-cruiser@18.9.1`, `@swc/core@1.16.31`, `fast-check@5.0.1`,
  `oxlint@1.98.0`, `oxlint-tsgolint@7.1.2000`, `@stryker-mutator/core@10.2.0`;
  runtime dependency `commander@15.1.0`.
- **Companion evidence (commands, counts, gates and limits):**
  [`docs/evals/contract-semantic-refresh.md`](../../evals/contract-semantic-refresh.md).
- **Model/network/paid draws:** zero. The only local-git read outside the
  checkout used the already-present ref `remotes/origin/docs/semantic-alignment`
  (see §5); no remote fetch, external issue/PR content or network call was made.

**Historical baseline preserved, not rewritten.** The V2.22 inventory
[`schema-typing-inventory.md`](schema-typing-inventory.md) (`SPEC-0177`, base
`bdcd4d94f48ea33fec35a49951174871ba659ae9`) remains the historical baseline and
keeps its recorded facts (`A1`–`A13`, Part B). The TypeScript migration rules
baseline [`typescript-migration-rules.md`](typescript-migration-rules.md)
(`SPEC-0192`, base `5b7beade`) and the evidence domain map
[`docs/analysis/evidence/domain-context-map.md`](../evidence/domain-context-map.md)
(`SPEC-0197`, base `14c1cf4`) are also historical snapshots. Current observed
counts differ (for example V2.22 recorded one JSON Schema and nine
`src/**/*.ts` files; this checkout has two schemas and 54 `src/**/*.ts` files);
this page records the current facts without editing those pages.

## 1. Method, labels and validation layers

**Labels used below.**

- **Current fact** — a path, count, version, export, validator, fixture or
  effect present at `bdccb06`, checked against the checkout and the commands in
  the companion evidence page.
- **Proposal** — an unadopted target in §4; requires human approval; nothing in
  §4 changes an artifact, dependency, schema, type, validator or policy.
- **Hypothesis** — a mapping or interpretation in §5 that is not source-confirmed
  and requires validation; hypotheses never rename or promote vocabulary.
- **Unresolved** — a role or mapping explicitly named but with no source-confirmed
  canonical owner/term at this revision.

**V2.22 A1–A13 crosswalk to the refreshed families.**

| V2.22 baseline | Refreshed family section(s) in §2 |
| --- | --- |
| A1 EvidenceReceipt / shared evidence contract | F1; additions F2, F17, F18 |
| A2 ReviewPacket/Findings/Verdict/GateDecision | F3 |
| A3 ImplementationContract/Receipt + prompt/stage artifacts | F4 |
| A4 ExperimentContract | F5 |
| A5 CapabilityProfile/resolver/discovery/first-run + activation backup/receipt | F6, F7 |
| A6 SpecContract/readiness | F8 |
| A7 Decision families (DecisionRecord/glossary/ADR, DecisionFrontier, DomainProjection, DecisionContract/CorrectionProposal/replay) | F9, F10, F11, F12 |
| A8 Controlled-language/prose | F13 |
| A9 Bootstrap artifacts | F14 |
| A10 E3/frozen fixtures | F15 |
| A11 Eval runs/cases/manifests/metrics/evidence pages | F16 |
| A12 Adjacent/out-of-scope families | F20 |
| A13 Gap register | §3 |

**Four validation layers (unchanged separation).** Every family below is
described by these layers, and schema validity never establishes the last
three:

1. **Structural** — JSON shape, required/unknown fields, types/enums/formats,
   digest syntax; only this layer can be fully expressed by JSON Schema 2020-12.
2. **Cross-field semantic** — digest chains, duplicate/conflicting IDs,
   summary-vs-operations, referential/dependency integrity, conditionals and
   cross-document binding (standard JSON Schema cannot express all of these).
3. **Contextual/trust** — caller-supplied observed facts, subject/policy/input
   binding, trusted-producer configuration, protected handover provenance and
   human authority/provenance.
4. **Policy/authority** — gate decisions, readiness, approvals, exceptions,
   promotion/merge authority; validators/projections report from explicit
   inputs and never write state, flip statuses, infer approval or turn
   `unknown` into `pass`.

## 2. Current-state facts by family

Counts below are current facts at `bdccb06`: 2,693 tracked files; 631 tracked
JSON files; 2 published `*.schema.json` files; 54 `src/**/*.ts` files (52
non-test + 2 typed tests); 117 legacy production `.mjs` modules
(`bin/peritia.mjs` 1 + top-level `scripts/*.mjs` 53 + `scripts/lib/*.mjs` 39 +
`scripts/lib/evals/*.mjs` 24); 69 `scripts/lib/*.test.mjs`, 26
`scripts/lib/evals/*.test.mjs`, 9 bootstrap `*.test.mjs`, 1
`scripts/check-staleness.test.mjs`, 1 rust-luminary `scan.test.mjs` and 2
`src/**/*.test.ts`; 50 tracked `contracts/**` files; 13 `scripts/lib/fixtures`
files; 6 bootstrap fixture JSON files; 17 `evals/*/cases.md`, 493 fixture files
and 514 `evals/` files total; 86 prompts (86 `spec`/`spec_sha`, 73
`contract_sha`); 112 active specs; 16 decision markdown files; 58 accepted
glossary term entries; 271 tracked `runs/` files (74 top-level including
`runs/README.md`, 197 metrics).

### F1. EvidenceReceipt / shared evidence contract (V2.22 A1 refreshed)

- **Exact source/test paths:** `contracts/evidence/evidence.schema.json`,
  `contracts/evidence/README.md`, `contracts/evidence/fixtures/` (11 JSON
  files: 8 receipt fixtures + `schema-parity.json` + `bundle-schema-parity.json`
  + `review-ready-cross-repo.json`), `src/capabilities/evidence/contract.ts`
  (458 lines), `src/capabilities/evidence/eligibility.ts` (648 lines),
  `scripts/lib/evidence-contract.mjs` (35-line compatibility re-export),
  `scripts/lib/evidence-adapter.mjs` (97 lines),
  `scripts/lib/evidence-adapter.test.mjs`,
  `scripts/lib/evidence-contract.test.mjs`,
  `scripts/lib/evidence-contract-typed.test.mjs`,
  `scripts/lib/evidence-adapter-domains.test.mjs`; evidence pages
  `docs/evals/evidence-lineage.md`, `evidence-enforcement.md`,
  `evidence-collector-hardening.md`, `evidence-contract-extraction.md`,
  `cli-evidence-review.md`; analysis
  `docs/analysis/evidence/relevance-lineage.md`,
  `enforcement-boundary.md`, `collector-boundary.md`.
- **Versioning:** `schema_version: "1.0.0"`; schema `$id`
  `https://peritia.dev/contracts/evidence/1.0.0/evidence.schema.json`; adapter
  producer `runcheck@1.0.0`; `PROVENANCE_LEVELS`,
  `PROTECTED_HANDOVER_PROVENANCE`, `OUTCOMES` and `EVIDENCE_BASES` are closed
  constants.
- **Owner:** evidence capability (pure `contract.ts`/`eligibility.ts`), bound
  run-check producer adapter `evidence-adapter.mjs`; compatibility facade
  `scripts/lib/evidence-contract.mjs`. `ADR-0002` owns the shared boundary
  vocabulary; `ADR-0008` owns the narrow-kernel direction.
- **Schema/TypeScript status:** the only published receipt schema (JSON Schema
  2020-12 with 7 `$defs`: `Digest`, `Observation`, `PredicateResult`,
  `IdentityValue`, `ExecutionIdentity`, `GradingIdentity`, `EvidenceReceipt`);
  strict TypeScript structural/contextual split was extracted under `SPEC-0200`
  (#121 slice B) with container-typed exports; no runtime schema-validation
  dependency; the test uses a small test-only schema reader.
- **Fixtures/golden vectors:** 8 receipt fixtures (`valid-receipt.json`,
  `stale-subject.json`, `mismatched-policy.json`,
  `forged-untrusted-producer.json`, `malformed-missing-producer.json`,
  `unknown-required-predicate.json`, `changed-execution-input.json`,
  `regraded-same-execution.json`); `schema-parity.json` has 16 differential
  cases (5 schema+runtime valid, 10 structural dual-invalid, 1 documented
  semantic boundary `duplicate-predicate-id`: schema valid / runtime
  `duplicate_predicate`), 17 golden canonical vectors and 2 regrade cases
  (`valid-known-identity-regrade` compatible/eligible;
  `unknown-execution-identity-regrade` incompatible/eligible false with unknown
  fields `model`, `prompt_context`, `isolation`, `environment`).
- **Consumers:** `scripts/lib/evidence-adapter.mjs`,
  `scripts/check-eval-run.mjs`, `scripts/lib/review-gate.mjs` through its typed
  owner, `scripts/lib/review-collector.mjs` through its typed owner,
  `scripts/lib/implementation-receipt.mjs` through its typed owner,
  `scripts/lib/evidence-store-io.mjs`, `scripts/lib/evidence-context.mjs`,
  `scripts/lib/evidence-bundle.mjs` and `scripts/check-review-gate.mjs`.
- **Effect/trust boundary:** pure; no filesystem, process, network, clock,
  randomness or model access in the typed contract/eligibility modules.
  `trustedProducers` is compatibility trust configuration, not authentication;
  the protected handover is a module-private `WeakMap` brand (process-local, not
  a signature); `attested` is reserved/unsupported; schema validity never
  establishes authenticity, authority or current eligibility; explicit
  `"unknown"` identity stays unknown and ineligible for consequential regrade
  reuse.
- **Compatibility constraints:** schema and contract remain `1.0.0` pending an
  approved #106 decision; absent `subject.base` is rejected with
  `missing_subject_base`; calendar-valid timestamps are required; duplicate
  predicate IDs remain a documented schema-accepts/runtime-rejects semantic
  boundary; historical unknown-identity fixtures stay readable but
  regrade-ineligible; no silent rehash/rewrite; the legacy `.mjs` export
  surface stays reference-identical.
- **Concrete gaps:** duplicate-predicate uniqueness is outside standard JSON
  Schema 2020-12; validated input types are TypeScript interfaces, not generated
  from the schema; no runtime schema validator dependency by design; the schema
  covers `EvidenceReceipt` definitions only; no shared canonicalization package
  (helpers remain duplicated across modules).
- **V2.22 → current delta:** the source validator changed from a
  self-contained `.mjs` to strict TS modules behind a 35-line re-export
  wrapper; frozen artifact digests, 16/17/2 parity and error codes were recorded
  by `SPEC-0200`; behavior is unchanged.

### F2. Evidence bundle manifest, export and inspection (V2.22–V2.32 addition)

- **Exact source/test paths:** `contracts/evidence/bundle.schema.json`,
  `contracts/evidence/README.md`, `contracts/evidence/fixtures/bundle-schema-parity.json`,
  `src/capabilities/evidence/bundle.ts` (3,650 lines),
  `src/adapters/evidence/bundle-io.ts` (2,047 lines),
  `scripts/lib/evidence-bundle.mjs` (267 lines),
  `scripts/evidence-bundle.mjs`, `scripts/lib/evidence-bundle.test.mjs`,
  `scripts/lib/cli-evidence.test.mjs`, `scripts/lib/cli-contract.test.mjs`,
  `scripts/lib/cli-pilot.test.mjs`, `scripts/lib/release-archive.test.mjs`;
  docs `docs/evals/evidence-bundle.md`, `docs/guides/evidence-lifecycle.md`,
  `docs/decisions/ADR-0015-additive-cli-contract-v2-for-evidence-bundle-verbs.md`.
- **Versioning:** `BUNDLE_CONTRACT_VERSION = "1.0.0"`,
  `BUNDLE_SCHEMA_VERSION = "1.0.0"`, supported versions `["1.0.0"]`; manifest
  schema `$id` `https://peritia.dev/contracts/evidence/1.0.0/bundle.schema.json`;
  result schema `peritia/evidence-bundle-result/1`; CLI contract active oracle
  `cli-contract-v2` with historical `cli-contract-v1` bytes preserved.
- **Owner:** evidence capability (`src/capabilities/evidence/bundle.ts`, schema
  `contracts/evidence/`); explicit bounded effect adapter
  `src/adapters/evidence/bundle-io.ts`; CLI composition
  `scripts/lib/evidence-bundle.mjs`; `ADR-0015` owns the additive CLI verbs.
- **Schema/TypeScript status:** second published JSON Schema 2020-12
  (19 `$defs`: `DigestValue`, `NullableDigest`, `Digest`, `CanonicalDigest`,
  `Producer`, `Timestamp`, `OriginalProvenance`, `Subject`, `Spec`,
  `ArtifactProvenance`, `ArtifactEntry`, `LineageParent`, `LineageOmission`,
  `Lineage`, `Omission`, `Unknown`, `AssessmentVsEnforced`, `Scope`,
  `EvidenceBundleManifest`; top-level reference to `EvidenceBundleManifest`);
  strict TypeScript pure contract/validation/projection/rendering and strict TS
  effect adapter; no runtime schema dependency.
- **Fixtures/golden vectors:** `bundle-schema-parity.json` has 32 differential
  cases (`valid` plus missing/unknown fields, absent/malformed/unknown/newer
  versions, unsupported-versions unknown, duplicate/conflicting receipt IDs,
  duplicate/unsorted artifacts, traversal/absolute/backslash/symlink/git paths,
  wrong digest domain/algorithm/value, invalid timestamp calendar/shape, wrong
  authorization, enforced true, unknown lineage without omission, missing
  source-manifest, scope mismatch, negative size, wrong media type, missing
  receipt id, non-null packet id, orphan lineage parent); synthetic golden
  review-ready fixture `review-ready-cross-repo.json`; tests cover
  separate-workspace export/inspect round-trip and negative/containment cases.
- **Consumers:** `bin/peritia.mjs` (`evidence export`, `evidence
  inspect-bundle` through the typed Commander evidence family),
  `scripts/evidence-bundle.mjs`, `scripts/lib/evidence-review-ready.mjs`, and
  `docs/guides/examples/evidence-publishing.yml` (documented CI exemplar, not a
  live workflow).
- **Effect/trust boundary:** export is an explicit caller write, allowlisted
  exact-byte copy, staged same-parent atomic no-clobber publication, refuses
  existing/unsafe/symlink/secret-like content, has no sensitive-inclusion flag;
  inspection is strictly read-only and never extracts, executes, writes, follows
  untrusted symlinks or uplifts trust/current eligibility/approval; persistence
  and schema validity never supply authority (`authorization: none`,
  `enforce_eligible: false`).
- **Compatibility constraints:** bundle manifest stays `1.0.0`; no rehash or
  digest-domain change; copied packet/receipt artifacts keep `EvidenceReceipt`
  schema `1.0.0`; historical CLI v1 fixture stays byte-identical with v2 active
  under `ADR-0015`; archive allowlist/rationale and release smoke updated by
  `SPEC-0223`.
- **Concrete gaps:** no APSD/PDLC interchange schema, envelope or fields (and
  none is added here); no live external consumer or real upstream integration
  (only a temp-copy external-side Python template); no import/archive path
  (#119 remains partial); same-user mutable files, no encryption/PKI/sandbox;
  no formal schema for the bundle-result envelope (`peritia/.../1` is
  runtime-tagged JSON only); no exported cross-project fixture manifest.

### F3. ReviewPacket / ReviewFindings / ReviewVerdict / ReviewGateDecision (V2.22 A2 refreshed)

- **Exact source/test paths:** `contracts/review/README.md`,
  `contracts/review/fixtures/` (13 frozen JSON fixtures),
  `contracts/review/e3/cases.json` and 22 files under `contracts/review/e3/`,
  `src/capabilities/evidence/review-gate.ts` (2,196 lines, including
  `validatePacket`, `validateFindings`, `validateVerdict`,
  `evaluateReviewGate`, `evaluateEnforcedReviewBoundary`),
  `src/adapters/evidence/git-observation.ts` (1,536 lines),
  `src/adapters/evidence/filesystem-io.ts` (284 lines),
  `scripts/lib/review-gate.mjs` (25-line wrapper),
  `scripts/lib/review-collector.mjs` (28-line wrapper),
  `scripts/review-packet.mjs`, `scripts/check-review-gate.mjs`,
  `scripts/lib/review-enforcement-e3.mjs`,
  `scripts/run-review-enforcement-e3.mjs`;
  tests `scripts/lib/review-gate.test.mjs`,
  `scripts/lib/review-integration.test.mjs`,
  `scripts/lib/review-collector.test.mjs`,
  `scripts/lib/review-enforcement-e3.test.mjs`,
  `scripts/lib/evidence-adapter-domains.test.mjs`,
  `scripts/lib/assurance-domain-typed.test.mjs`,
  `scripts/lib/evidence-vertical-journey.test.mjs`; docs
  `docs/evals/review-gate-integration.md`, `review-packet-collector.md`,
  `evidence-enforcement.md`, `evidence-collector-hardening.md`,
  `review-enforcement-behavior.md`, `review-code-matrix.md`; analysis
  `enforcement-boundary.md`, `collector-boundary.md`, `relevance-lineage.md`.
- **Versioning:** packet/findings/verdict `schema_version: "1.0.0"`; collector
  `COLLECTOR_VERSION = "1.0.0"`, producer `review-collector@1.0.0`, framing
  domain `review-collector:v2`; E3 `cases.json` `schema_version: "1.0.0"`,
  protocol `SPEC-0129 E3`, repeat 2; gate decision/collection objects carry no
  separate schema version.
- **Owner:** `src/capabilities/evidence/review-gate.ts` owns the pure review
  artifact validation/gate/enforced boundary; `src/adapters/evidence/git-observation.ts`
  owns bounded Git/subprocess and packet assembly; the two `.mjs` paths are
  compatibility re-exports; review capability owns behavior, `ADR-0009` owns
  assessment-vs-enforcement/provenance.
- **Schema/TypeScript status:** strict TypeScript artifact/gate/enforced
  boundary with exported types and no effects beyond deterministic
  `node:crypto` hashing; collector effects are strict TS behind a wrapper; no
  formal JSON Schema for packet/findings/verdict, enforced observations or
  gate-decision output; contract prose in `contracts/review/README.md`.
- **Fixtures/golden vectors:** 13 frozen fixtures with expected decisions:
  3 `allow` (`healthy-diff`, `optional-check-failing`,
  `valid-reused-receipt`), 8 `deny` (`blocking-finding-approve`,
  `changed-required-subject`, `forged-untrusted-receipt`,
  `red-required-model-approve`, `scope-violation`, `semantic-reject-green`,
  `stale-output`, `unauthorized-exception`), 1 `incomplete`
  (`missing-ac-coverage`), 1 `requires_approval` (`authorized-exception`);
  E3 corpus 22 files / 13 cases × arms A/B × 2 repetitions = 52 protocol draws.
- **Consumers:** `scripts/review-packet.mjs`, `scripts/check-review-gate.mjs`,
  `scripts/run-review-enforcement-e3.mjs`, `bin/peritia.mjs` (`review gate`,
  `review packet`), `scripts/lib/evidence-store-io.mjs` (stored packet
  publication/load), `scripts/lib/evidence-context.mjs` (read-only queries),
  `review-code` skill docs, tests/evidence pages.
- **Effect/trust boundary:** pure assessment gate treats packet claims as
  claims; collector reads git/fs and runs caller-authorized descriptors with
  `shell:false`, bounded timeout/output, never writes source and is not a
  sandbox (`effect_class` disclosure only; change-and-restore undetected);
  enforced boundary requires separately supplied current observations, caller
  authority and protected receipt handover (process-local brand, no PKI);
  packet/fixture `gateOptions` are assessment-only and `--input` is rejected
  under `--enforce`; assessment CLI exits `0`/`2`, enforced exits `0` allow,
  `1` deny/incomplete/requires_approval, `2` invalid/read/observation error.
- **Compatibility constraints:** v1.0.0 frozen; 13 fixtures and E3 corpus are
  historical/frozen and not rewritten; assessment behavior/exits preserved;
  direct and stored packet reads produce identical decisions/outputs/exits;
  legacy coverage entries without `evidence_refs` stay accepted with a
  disclosure; enforced observations/authority remain separate inputs; no schema
  migration without #106.
- **Concrete gaps:** no JSON Schema for packet/findings/verdict, gate decision
  or enforced observations/authority; E3 bundles are frozen JSON without a
  schema; analysis documents are prose; `contracts/review/README.md` still names
  `scripts/lib/evidence-contract.mjs`/`review-gate.mjs` as canonical owners even
  though the typed owners moved (documentation pointer drift, not rewritten
  here).
- **V2.22 → current delta:** pure review-gate and collector effects were
  extracted to strict TS behind thin wrappers (`SPEC-0201`/`SPEC-0202`), with
  parity/monotonicity/negative tests added and frozen fixtures unchanged.

### F4. ImplementationContract, ImplementationReceipt and prompt/stage artifacts (V2.22 A3 refreshed)

- **Exact source/test paths:** `scripts/lib/implementation-contract.mjs` (369
  lines), `src/capabilities/evidence/implementation-receipt.ts` (1,999 lines),
  `scripts/lib/implementation-receipt.mjs` (31-line wrapper injecting
  `evaluateTestRun` and the TDD reader), `scripts/implementation-contract.mjs`,
  `scripts/implementation-receipt.mjs`,
  `scripts/lib/fixtures/implementation-contracts.json` (17 cases),
  `scripts/lib/fixtures/implementation-receipts.json` (56 cases),
  `scripts/lib/implementation-contract.test.mjs`,
  `scripts/lib/implementation-receipt.test.mjs`,
  `scripts/lib/assurance-domain-typed.test.mjs`,
  `scripts/lib/evidence-vertical-journey.test.mjs`;
  prompt artifacts under `docs/prompts/*.prompt.md` (86 files: 86 `spec`/`spec_sha`,
  73 `contract_sha`, 13 historical prompts without `contract_sha`); staged
  eval cases under `evals/*/cases.md` (17 skill dirs, 137 declared cases, 493
  fixture files); docs `docs/evals/implementation-contracts.md`,
  `implementation-receipts.md`, `write-implementation-prompt-matrix.md`,
  `docs/analysis/evidence/relevance-lineage.md`.
- **Versioning:** contract/receipt `schema_version: "1.0.0"`; producers
  `implementation-contract@1.0.0` and `implementation-receipt@1.0.0`; prompt
  `contract_sha` is the 64-hex canonical contract digest; `spec_sha` is the raw
  spec digest.
- **Owner:** implementation capability; contract validator/projection stays
  `.mjs` (`projectImplementationContract`, `stampContractSha`,
  `renderImplementationContract`); receipt pure projection is strict TS
  (`src/capabilities/evidence/implementation-receipt.ts`) with the observed
  skill evaluator injected by the wrapper; `scripts/lib/tdd-signature.mjs` is a
  compatibility wrapper over `src/capabilities/evidence/tdd-signature.ts`.
- **Schema/TypeScript status:** no formal JSON Schema; receipt pure projection
  is strict TypeScript with explicit result/status types; contract projection
  remains `.mjs`; prompt frontmatter parsed by kernel
  `src/kernel/contracts/markdown.ts`; Markdown/REASONS remains authoritative
  (`ADR-0005`).
- **Fixtures/golden vectors:** 17 contract cases and 56 receipt cases in
  `scripts/lib/fixtures/`; frozen prompt/spec artifacts; staged eval cases
  include prompt/contract convention cases; dogfooding/evidence pages.
- **Consumers:** `bin/peritia.mjs` (`implementation contract`, `implementation
  receipt`), `scripts/implementation-contract.mjs`,
  `scripts/implementation-receipt.mjs`, `write-implementation-prompt` and
  `implement-from-prompt` skill docs/references, pdlc prompt workflows, staged
  eval case declarations, tests.
- **Effect/trust boundary:** contract projection and receipt validation are pure;
  CLIs are read-only and `--stamp` only prints; receipt reuses evidence
  `validateReceipt`/`evaluateGate`, caller-supplied context
  (`subject`, `policyDigest`, `inputs`, `oracle`, `eligibility`), injected
  `evaluateTestRun` and TDD chronology; semantic equivalence stays `unknown`;
  quality claim stays `not_claimed`; chronology is evidence, never a pass
  condition; human exception authority required.
- **Compatibility constraints:** v1.0.0 frozen; semantic equivalence always
  `unknown`; prompt/staged artifacts are historical/authoritative and not
  rewritten; heterogeneous prompt frontmatter (73/86 `contract_sha`) must not be
  backfilled; the reverse repository→skill import remains exactly the wrapper's
  `bootstrap-operational.mjs` edge; no schema/version bump here.
- **Concrete gaps:** no JSON Schema or strict TS input contract for
  `ImplementationContract` or prompt/stage metadata; contract remains `.mjs`;
  prompt frontmatter is heterogeneous; two canonical digest helper
  implementations; receipt wrapper still imports a portable skill helper
  (`evaluateTestRun`) — recorded `ADR-0007`/`ADR-0008` debt; no formal golden
  digest file (numeric fixtures are the oracle).

### F5. ExperimentContract (V2.22 A4)

- **Exact source/test paths:** `src/capabilities/exploration/experiment-contract.ts`
  (987 lines), `scripts/experiment-contract.mjs`,
  `scripts/lib/fixtures/experiment-contract.json` (13 cases),
  `scripts/lib/experiment-contract.test.mjs`,
  `docs/analysis/exploration/experiment-contract.md`,
  `docs/evals/experiment-contract.md`, related `docs/analysis/exploration/{routing,disposition}.md`.
- **Versioning:** `SCHEMA_VERSION = "1.0.0"`, `PRODUCER experiment-contract@1.0.0`,
  contract field `contract_version: "1.0.0"`, validation result
  `schema_version: "1.0.0"`.
- **Owner:** exploration capability; thin read-only CLI
  `scripts/experiment-contract.mjs` (not a `peritia` subcommand).
- **Schema/TypeScript status:** strict TypeScript pure validator with exported
  result/finding types and closed constants (`MODES`, `OUTCOMES`, `OPERATORS`,
  `RUN_STATUSES`, `ARM_ROLES`, `AMENDMENT_KINDS`, `AMENDMENT_TARGETS`,
  `DISPOSITIONS`); no formal JSON Schema and no exported input contract
  interface (input validated as unknown/JSON object).
- **Fixtures/golden vectors:** 13 cases (valid supported/rejected/inconclusive/
  invalid/lightweight; malformed, stale, changed-oracle, unequal-inputs,
  post-hoc-threshold, missing-run, aborted-run, fabricated); canonical digest
  determinism and source purity tests.
- **Consumers:** `scripts/experiment-contract.mjs` only; not wired into the eval
  runner, evidence store or `bin/peritia.mjs`; routing/experiment docs.
- **Effect/trust boundary:** pure (only `node:crypto`); verifier never executes
  commands, writes freeze files or accesses a model/store; recorded
  commands/artifacts are data; promotion requires explicit authority; result is
  structural E0 evidence only (`scientific_validity: "not_assessed"`).
- **Compatibility constraints:** portable optional v1 contract; Markdown brief
  remains authoritative; unknown fields rejected; historical experiment
  artifacts untouched; no new runner/store; #106 owns schema/type evolution.
- **Concrete gaps:** no JSON Schema, no exported strict input type, no formal
  golden-vector file, no shared canonical/digest primitive with other families,
  no `peritia` CLI wiring.

### F6. CapabilityProfile v1, resolver, discovery and first-run (V2.22 A5 part 1 refreshed)

- **Exact source/test paths:** `src/capabilities/profiles/model.ts` (419 lines;
  `PROFILE_VERSION = 1`, `PROFILE_PATH = ".peritia/profile.json"`,
  `parseProfile`, profile/host/observation types), `resolver.ts` (960 lines;
  `resolveCapabilityProfile`, `applyCapabilityPlan`, `canonicalJson`),
  `builtins.ts` (36 lines), `discovery.ts` (927 lines;
  `discoverCapabilities`, list/show/doctor views), `first-run.ts` (603 lines;
  `buildFirstRunProfile`, `projectDoctor`),
  `scripts/capability-profile.mjs`, `scripts/profile-init.mjs`,
  `scripts/project-doctor.mjs`, `scripts/capability-discovery.mjs`; tests
  `scripts/lib/profile-resolver.test.mjs`,
  `scripts/lib/capability-discovery.test.mjs`,
  `scripts/lib/first-run.test.mjs`, `scripts/lib/cli.test.mjs`,
  `scripts/lib/activation.test.mjs`; docs
  `docs/analysis/profiles/README.md`, `docs/analysis/profiles/activation.md`,
  `docs/evals/capability-profiles.md`, `capability-discovery.md`, `first-run.md`,
  `docs/decisions/ADR-0010-project-local-evidence-store.md`.
- **Versioning:** profile `version: 1` (hard gate; any other value is
  `profile-version`); resolution/discovery/first-run result `version: 1`.
- **Owner:** profiles capability (strict TypeScript pure model/resolver/
  discovery/first-run); effect adapters for observation/IO live in
  `src/adapters/activation/observation.ts` etc.; CLIs remain top-level
  `.mjs`.
- **Schema/TypeScript status:** strict TypeScript types and runtime guards for
  profile model, resolver plan/observation, discovery and first-run; no formal
  JSON Schema; profile/discovery/first-run result shapes are typed TS but not
  schema-versioned JSON Schema files.
- **Fixtures/golden vectors:** temp-project/isolated-HOME tests with inline
  facts and real indexed skills; no frozen profile/discovery/first-run JSON
  fixture file in `scripts/lib/fixtures`; evidence pages above.
- **Consumers:** `bin/peritia.mjs` (`init`, `doctor`, `capability
  list|show|doctor`), `scripts/profile-init.mjs`,
  `scripts/project-doctor.mjs`, `scripts/capability-profile.mjs`,
  `scripts/capability-discovery.mjs`, `scripts/lib/evidence-store-io.mjs`
  (path classification), `scripts/lib/review-collector.mjs` (subject
  exclusion), tests.
- **Effect/trust boundary:** pure model/resolver/discovery/first-run except
  shared `readActivationObservation` adapter for project/skills/prior state;
  resolver is plan-only and never grants authority; required gates survive
  disable/manual; profile config is tracked, `.peritia/activation/*` is separate
  operational state.
- **Compatibility constraints:** profile v1 frozen; unknown profile fields
  error; no global installs/registry/global mutation; source paths affect plan
  digest; legacy scripts remain authoritative paths; tracked config vs
  operational store separation per `ADR-0010`.
- **Concrete gaps:** no formal schema for profile/resolution/discovery/first-run;
  no frozen JSON fixture or golden observation/resolution digest vectors;
  profile-to-activation shared observation coupling remains in the adapter.

### F7. Activation backup, receipt, journal, lock and typed adapters (V2.22 A5 part 2 refreshed)

- **Exact source/test paths:** `src/capabilities/profiles/activation.ts`
  (178-line compatibility barrel over `activation/`),
  `src/capabilities/profiles/activation/{model,ownership,apply-plan,rollback-plan,safety-state,recovery}.ts`
  and `activation/contracts/{backup,receipt,journal,lock}.ts` (10 pure strict-TS
  modules total), `src/adapters/activation/{executor,filesystem,lock,observation,recovery,state-store}.ts`
  (6 strict-TS adapters), `scripts/lib/activation-io.mjs` (28-line compatibility
  facade), `scripts/activation-apply.mjs`, `scripts/activation-rollback.mjs`,
  `scripts/profile-init.mjs`, `scripts/project-doctor.mjs`,
  `scripts/capability-profile.mjs`; tests
  `scripts/lib/activation.test.mjs`,
  `scripts/lib/activation-characterization.test.mjs`,
  `scripts/lib/activation-domain-decomposition.test.mjs`,
  `scripts/lib/activation-adapter-parity.test.mjs`,
  `scripts/lib/cli.test.mjs`; fixture
  `scripts/lib/fixtures/activation-characterization.json`; docs
  `docs/analysis/architecture/activation-characterization.md`,
  `docs/evals/activation-characterization.md`,
  `docs/analysis/profiles/activation.md`,
  `docs/analysis/profiles/activation-recovery.md`,
  `docs/analysis/activation/README.md`, `docs/evals/activation-*.md`,
  `docs/decisions/ADR-0010-...md`.
- **Versioning:** activation schema `1.0.0` shared by backup, receipt, journal
  and lock; wire artifacts carry `kind` (`activation-backup`,
  `activation-receipt`, `activation-journal`, `activation-lock`) plus
  `version: "1.0.0"` (not `schema_version`); state paths
  `.peritia/activation/{backup,receipt,journal}.json` and lock path
  `.peritia/activation/lock`.
- **Owner:** profiles capability owns the ten pure modules and six adapters;
  `scripts/lib/activation-io.mjs` is a compatibility facade preserving 10
  existing exports; `ADR-0006`/`ADR-0010` own layout/persistence limits.
- **Schema/TypeScript status:** strict TypeScript pure modules and strict TS
  effect adapters; runtime wire contracts for backup/receipt/journal/lock; no
  formal JSON Schema and no separate published `.d.ts`/generated types; no
  untyped effect adapter remains (the former 1,400-line `activation-io.mjs` is
  now 28 lines).
- **Fixtures/golden vectors:** frozen `activation-characterization.json`
  baseline (export/caller/digest/wire observations) plus pure/adapter tests
  (v1 fields/order/digests/authority/refusals/behavior, differential oracle,
  fault/race/interruption/path parity, #116 raw timings); no per-artifact schema
  parity or published golden canonical vectors for backup/receipt/journal/lock.
- **Consumers:** `bin/peritia.mjs` (`activation plan|apply|rollback`),
  `scripts/activation-apply.mjs`, `scripts/activation-rollback.mjs`,
  `scripts/capability-profile.mjs`, `scripts/profile-init.mjs`,
  `scripts/project-doctor.mjs`, tests, skill/onboarding docs.
- **Effect/trust boundary:** pure activation modules perform no fs/process/
  network/clock/randomness/model access (only `node:crypto` digests over caller
  data); adapters own all effects, bounded to exact project-local host roots
  (`.opencode/skills`, `.github/skills`, `.claude/skills`) and
  `.peritia/activation/{backup,receipt,journal}.json` + lock, with
  realpath/lstat containment, temp+rename, symlink refusal, unmanaged/conflict/
  unknown refusal and global roots untouched; apply requires explicit plan
  digest + `--yes`; rollback refuses drift; recovery/receipt/journal ownership
  rules are shared through pure modules; no shell/model/network.
- **Compatibility constraints:** profile v1 and activation `1.0.0` frozen;
  schema/type decomposition preserved every v1 field/order/digest/authority/
  refusal and all exports behind the barrel/facade; historical characterization
  oracle stays unchanged; latest transaction only; stale preimages/approval
  refuse; `capability-profile.mjs` and apply share one observation path so plan
  digests match.
- **Concrete gaps:** no formal JSON Schema for backup/receipt/journal/lock;
  no per-artifact frozen golden fixture or parity file; pure/adapters split is
  complete but compatibility barrel/facade remain legacy paths; no cross-host
  Windows/global-root testing; no journal/receipt schema parity vectors.

### F8. SpecContract / readiness (V2.22 A6)

- **Exact source/test paths:** `scripts/lib/spec-contract.mjs` (553 lines),
  `scripts/spec-contract.mjs`, `scripts/lib/fixtures/spec-contracts.json` (11
  cases), `scripts/lib/spec-contract.test.mjs`,
  `docs/evals/spec-contracts.md`; specs under `docs/specs/` and
  `docs/specs/active/` are authoritative inputs; skill docs
  `groom-backlog`/`find-blind-spots` references; `scripts/spec-check.mjs`
  consumes the eval-lab `speccheck` wrapper separately.
- **Versioning:** `SPEC_CONTRACT_SCHEMA_VERSION = "1.0.0"`,
  `READINESS_SCHEMA_VERSION = "1.0.0"`; producers `spec-contract@1.0.0` and
  `spec-readiness@1.0.0`; profile values `trivial|bug|feature|refactor|spike|data-migration`
  plus default `standard`; spec digest `sha256:<hex>`.
- **Owner:** spec/pipeline capability currently in `scripts/lib/spec-contract.mjs`
  (pure; imports `canonical` from `evidence-contract.mjs` and kernel markdown
  parser `src/kernel/contracts/markdown.ts`).
- **Schema/TypeScript status:** no JSON Schema, no TypeScript types; Markdown/
  frontmatter authoritative per `ADR-0005`; contract/readiness objects produced
  in JS; runtime schema/producer constants only.
- **Fixtures/golden vectors:** 11 fixture cases (ready feature, blocking
  question, cycle, unknown dependency, risk owner/scope, trivial, spike,
  data-migration, invalid profile); `spec-contract.test.mjs` (14 tests); docs/
  evals page and dogfooding over specs.
- **Consumers:** `scripts/implementation-contract.mjs` (reuses
  `projectSpecContract`), `scripts/spec-contract.mjs`, `bin/peritia.mjs spec
  contract`, `groom-backlog`/`find-blind-spots` docs, implementation receipt
  context, `spec-check` (separate lab checker).
- **Effect/trust boundary:** pure; no filesystem/network/clock/randomness/
  model/writes; never changes spec status or authorizes execution
  (`authorization: false`); reads caller-supplied spec text only; readiness is
  advisory; no trust registry.
- **Compatibility constraints:** v1.0.0; Markdown/frontmatter authoritative;
  positional AC/OB IDs stable only for one raw spec digest; legacy unmarked
  Open Questions default fail-closed blocking; no sidecar JSON; historical
  specs not rewritten; #106 owns schema/type changes.
- **Concrete gaps:** no schema/TS; cross-module import of `canonical` from
  `evidence-contract.mjs` (shared primitive not kernel-owned); contract input
  contract only documented by code/README; no strict TS input types or
  golden digest vectors.

### F9. DecisionRecord, glossary and ADR (V2.22 A7 part 1)

- **Exact source/test paths:** `scripts/lib/decision-integrity.mjs` (379
  lines; `validateDecisionRecord`, `validateGlossaryTerm`, `parseGlossary`,
  `validateGlossaryDocument`, `planAdrRecording`, ADR render/status helpers),
  `scripts/adr-transaction.mjs` (`recordAdr`),
  `scripts/lib/fixtures/decision-integrity.json` (20 decision cases, 9
  glossary-term cases, 7 glossary-document cases),
  `docs/decisions/*` (15 ADRs + README = 16 md files), `docs/glossary.md`
  (58 accepted `**Term**:` entries), `scripts/lib/decision-integrity.test.mjs`,
  `docs/evals/decision-integrity.md`.
- **Versioning:** `SCHEMA_VERSION`/`PRODUCER` `1.0.0` constants; normalized
  DecisionRecord/glossary-term outputs omit `schema_version`/`producer`; ADR
  Markdown is authoritative without a record schema version; glossary Markdown
  has no version field.
- **Owner:** decisions capability currently in `scripts/lib/decision-integrity.mjs`;
  `scripts/adr-transaction.mjs` is the explicit dry-run-default apply/rollback
  helper; human authority owns acceptance.
- **Schema/TypeScript status:** no JSON Schema, no TypeScript types; JS
  validators; Markdown/glossary/ADR prose plus strict field rules.
- **Fixtures/golden vectors:** 20/9/7 fixture cases; `decision-integrity.test.mjs`;
  evidence page; repo glossary validated as 58 accepted term entries at this
  revision (not re-computed by a gate here).
- **Consumers:** `scripts/adr-transaction.mjs`, `scripts/decision-frontier.mjs`
  and `scripts/domain-projection.mjs` (reuse glossary parser/canonical import
  paths), `bin/peritia.mjs`, `record-decision`, `groom-backlog`,
  `find-blind-spots` docs, tests/docs/evals.
- **Effect/trust boundary:** validators/planners are pure; `adr-transaction
  --apply` is explicit effect/write with atomic rollback (dry-run default);
  human authority required; candidates/hypotheses never become accepted;
  no model/network.
- **Compatibility constraints:** `1.0.0` constants frozen; accepted
  glossary/ADRs not rewritten; Markdown authoritative; `schema_version`/
  `producer` emission differs from frontier/domain; #106 owns schema migration.
- **Concrete gaps:** no formal schemas/TS types; version fields not uniform
  across decision families; ADR Markdown has no formal schema; duplicate digest
  helpers.

### F10. DecisionFrontier (V2.22 A7 part 2)

- **Exact source/test paths:** `scripts/lib/decision-frontier.mjs` (330 lines;
  `validateDecisionFrontier`, `projectUnresolvedQuestions`,
  `applyFrontierToReadiness`, `shouldPersistFrontier`, `renderDecisionFrontier`),
  `scripts/decision-frontier.mjs`,
  `scripts/lib/fixtures/decision-frontiers.json` (25 validation, 4 projection,
  6 readiness cases), `scripts/lib/decision-frontier.test.mjs`,
  `docs/evals/decision-frontier.md`, `ADR-0006`.
- **Versioning:** `SCHEMA_VERSION`/`PRODUCER` `1.0.0`; frontier emits normalized
  `schema_version`/`producer`; readiness bridge returns `authorization: false`.
- **Owner:** decisions capability currently in `scripts/lib/decision-frontier.mjs`
  (pure; imports `canonical` from `evidence-contract.mjs`).
- **Schema/TypeScript status:** no JSON Schema, no TypeScript types; JS
  validator/projection.
- **Fixtures/golden vectors:** 25/4/6 fixture cases; tests; evidence page.
- **Consumers:** `scripts/decision-frontier.mjs`, `bin/peritia.mjs spec
  frontier`, `groom-backlog`/`find-blind-spots` docs, spec readiness bridge,
  tests.
- **Effect/trust boundary:** pure; persistence only when justified; human
  authority required for resolved/deferred/accepted-risk nodes; unresolved
  projection remains `OpenQuestionSet`, not a second store; readiness
  projection reports findings only.
- **Compatibility constraints:** v1.0.0; node/question/dependency shapes and
  readiness copy frozen; no competing store; historical projections/specs not
  rewritten; #106 owns schema migration.
- **Concrete gaps:** no schema/TS types; frontier outputs emit version/envelope
  fields while DecisionRecord/glossary outputs omit them; no golden canonical
  projection digest file; canonical helper imported from evidence contract.

### F11. DomainProjection (V2.22 A7 part 3)

- **Exact source/test paths:** `scripts/lib/domain-projection.mjs` (249 lines;
  `validateDomainItem`, `parseDomainMarkdown`, `validateDomainMarkdown`,
  `projectGlossaryTerms`, `renderDomainProjection`),
  `scripts/domain-projection.mjs`,
  `scripts/lib/fixtures/domain-projections.json` (11 item, 17 domain, 5
  glossary cases), `scripts/lib/domain-projection.test.mjs`,
  `docs/evals/domain-projection.md`.
- **Versioning:** `SCHEMA_VERSION`/`PRODUCER` `1.0.0`; `validateDomainMarkdown`
  and `projectGlossaryTerms` emit `schema_version`/`producer`; normalized
  `validateDomainItem` item omits those fields.
- **Owner:** domain capability currently in `scripts/lib/domain-projection.mjs`
  (pure; reuses `decision-integrity` glossary parser).
- **Schema/TypeScript status:** no JSON Schema, no TypeScript types; JS
  validator/projection.
- **Fixtures/golden vectors:** 11/17/5 cases; tests; evidence page.
- **Consumers:** `scripts/domain-projection.mjs`, `bin/peritia.mjs spec
  project`, `groom-backlog`/`find-blind-spots` docs, tests.
- **Effect/trust boundary:** pure; projects only human-confirmed
  terms/invariants/examples/bounded contexts; unconfirmed/candidate items never
  projected; no model/network.
- **Compatibility constraints:** v1.0.0; domain Markdown/glossary
  authoritative; provenance/confirmed/consumer/duplicate rules frozen; #106
  owns schema migration.
- **Concrete gaps:** no schema/TS types; inconsistent envelope emission between
  item and domain/glossary projections; no golden projection digest file.

### F12. DecisionContract, CorrectionProposal and read-only replay (V2.22 A7 part 4)

- **Exact source/test paths:** `scripts/lib/decision-contract.mjs` (607 lines;
  `CONTRACT_VERSION = "1.0.0"`, `validateQuestion`, `validateAnswer`,
  `validatePair`, `decide`, `questionFor`, `questionDigest`),
  `scripts/lib/correction-proposal.mjs` (532 lines;
  `CONTRACT_VERSION = "1.0.0"`, `validateProposal`, `validateProposals`,
  `proposeFor`, `analyze`), `scripts/lib/decision-replay.mjs` (223 lines;
  `REPLAY_ENABLED = false`, `replay`, `answerFrom`, `transportReason`);
  frozen corpora `docs/analysis/semantic-decisions/` (202 files =
  `README.md` + `cases.md` + corpus/cases 80 + corpus/contexts 80 +
  corpus/manifest.json 1 + extension 31 + replay 8),
  `docs/analysis/correction-learning/` (9 files = `README.md` + `cases.md` +
  corpus/ with `manifest.json` + 6 class JSON files totaling 60 cases);
  checkers `scripts/check-decision-corpus.mjs`,
  `scripts/check-decision-replay.mjs`, `scripts/check-correction-corpus.mjs`;
  tests `scripts/lib/decision-contract.test.mjs`,
  `scripts/lib/decision-replay.test.mjs`,
  `scripts/lib/correction-proposal.test.mjs`; docs/evals
  `semantic-decisions.md`, `semantic-decisions-extension.md`,
  `semantic-decisions-replay.md`, `correction-learning.md`.
- **Versioning:** contract/correction `contractVersion: "1.0.0"` (camelCase);
  corpus manifests `contractVersion`/`corpusVersion: "1.0.0"`; replay manifest
  `version` and `contractVersion: "1.0.0"`; deterministic offline provenance
  `rules-only`.
- **Owner:** semantic-decision/correction capabilities currently in
  `scripts/lib/` (pure validators/analyzer; replay adapter disabled by
  default).
- **Schema/TypeScript status:** no JSON Schema, no TypeScript types; frozen
  JSON/Markdown corpora plus JS validators; shapes specified in README/evidence
  prose.
- **Fixtures/golden vectors:** frozen corpus counts above (80 cases/80
  contexts; extension 12 cases/12 contexts/31 files; replay 8 files = 1
  manifest + 7 payload files, while its manifest declares 8 payload entries
  because `quota` is inline; extension replay 6 files = 1 manifest + 5 payload
  files, while its manifest declares 6 payload entries because `quota` is
  inline; correction 60 cases in 6 class files + `manifest.json`, plus
  `README.md`/`cases.md` = 9 files); corpus tree hashes cited in V2.22
  evidence; model-free rules baselines and replay tests; no paid draws; no
  re-run here.
- **Consumers:** `scripts/check-decision-corpus.mjs`,
  `scripts/check-decision-replay.mjs`, `scripts/check-correction-corpus.mjs`,
  `bin/peritia.mjs`, decision/correction docs/tests.
- **Effect/trust boundary:** pure validators/projections; replay disabled by
  default (`REPLAY_ENABLED = false`) and copies recorded bodies as data; never
  parses free text into selection/rationale; no model/network; no auto-promotion
  (`promotion: "none"`).
- **Compatibility constraints:** contract/corpus versions `1.0.0` frozen;
  historical corpora/replay files unchanged; `contractVersion` camelCase naming
  differs from `schema_version`; no model/paid run; #106 owns migration.
- **Concrete gaps:** no formal schemas/TS types; corpus JSON validated by JS
  only; camelCase vs snake_case version field split; duplicate canonical/digest
  helpers; no published schema parity/golden vectors file.

### F13. Controlled-language records and prose obligations (V2.22 A8)

- **Exact source/test paths:** `docs/analysis/controlled-language/README.md`,
  `profile-v1.md`, `cases.md`, `arms/*.json` (12 arm records; 15 files in
  controlled-language maxdepth 2), `docs/analysis/prose-corpus/README.md` + 25
  fixture directories (125 files), `scripts/lib/prose.mjs` (641 lines),
  `scripts/lib/controlled-language.mjs` (602 lines),
  `scripts/lib/controlled-language-screen.mjs` (517 lines),
  `scripts/check-prose.mjs`, `scripts/check-controlled-language.mjs`,
  `scripts/run-controlled-language-screen.mjs`,
  `scripts/lib/prose.test.mjs`, `scripts/lib/controlled-language.test.mjs`,
  `scripts/lib/controlled-language-screen.test.mjs`; evidence
  `docs/evals/prose-safety.md`, `controlled-language.md`,
  `controlled-language-screen.json`.
- **Versioning:** no `schema_version` field on case/prose records; records
  carry `case` id, `sourceSha256`, corpus `treeHash`; screen JSON carries
  `screen`, `spec`, `model`, `repeat`, `cap`, `corpusHash`, `budget`, `draws`,
  `cells`, `decision`; profile v1 is a frozen rule document without a version
  number.
- **Owner:** language evaluation instrument currently in `scripts/lib/`
  (`prose.mjs` pure; `controlled-language.mjs` includes staging effects;
  `controlled-language-screen.mjs` budget/screen rules).
- **Schema/TypeScript status:** no formal schema, no TypeScript types; case/
  obligation shapes documented in analysis READMEs and enforced by JS;
  screen state JSON shape defined by code/aggregation.
- **Fixtures/golden vectors:** 12 controlled-language arm records (four arms
  A/B/C/D, four surface kinds), 25 prose fixture directories (4 positive, 4
  benign, 8 mutations, 9 adversarial), frozen corpus hashes and screen result
  JSON (`docs/evals/controlled-language-screen.json`: 48-cell cap, 75 recorded
  draws, 57 with result at measurement time); model-free validators/staging
  tests; historical paid screen evidence not re-run here.
- **Consumers:** `scripts/check-prose.mjs`,
  `scripts/check-controlled-language.mjs`,
  `scripts/run-controlled-language-screen.mjs`, tests, docs/evals pages and
  controlled-language arms referenced by skill evidence pages; not runtime
  skills or CI gates.
- **Effect/trust boundary:** prose/controlled-language validators read caller
  text/corpus; staging writes only temporary copies outside the repository;
  screen runner is a budget-gated paid/model path (dry-run model-free) and
  checks budget approval from the evidence page; checkers are read-only/
  offline/deterministic; no trust registry; source hash binds record to source.
- **Compatibility constraints:** frozen corpora and historical screen results
  are not rewritten; source hash refresh preserves prior obligations while the
  historical screen hash stays cited; adding a future schema version must not
  break hashes; #106 inventory.
- **Concrete gaps:** no formal schema/TS; no explicit record version field;
  screen state/result JSON shape only in code; effectful staging lives in
  `scripts/lib`; no shared schema between prose obligations and controlled-
  language records; historical paid screen is cited, not reproducible without
  budget authorization.

### F14. Bootstrap observation, plan, readiness, apply, operational and rust artifacts (V2.22 A9)

- **Exact source/test paths:** `skills/bootstrap-project-harness/scripts/{harness-state,bootstrap-readiness,bootstrap-plan,bootstrap-apply,bootstrap-operational,bootstrap-rust}.mjs`,
  `skills/bootstrap-project-harness/scripts/fixtures/*.json` (6 files:
  observation 10 cases, plan 4, readiness 4, apply 4 scenarios, operational 13
  test runs/6 knowledge signals plus fitness/invariant/advisory, rust 6
  projects), 9 test files under `skills/bootstrap-project-harness/scripts/*.test.mjs`,
  `skills/bootstrap-project-harness/SKILL.md` and references; evidence
  `docs/evals/bootstrap-{baseline,docs,plan,readiness,apply,operational,rust}.md`;
  consumer in repo runtime: `scripts/lib/implementation-receipt.mjs` imports
  `bootstrap-operational.mjs::evaluateTestRun` (recorded reverse debt).
- **Versioning:** observation/profile/readiness/plan/knowledge/apply/approval/
  receipt/operational/rust all `schema_version: "1.0.0"` with producer names
  `bootstrap-observer`, `bootstrap-readiness`, `bootstrap-planner`,
  `bootstrap-applier`, `bootstrap-operational`, `bootstrap-rust` @ `1.0.0`.
- **Owner:** `bootstrap-project-harness` skill (self-contained/portable per
  `docs/architecture.md` rule 7); package boundary is the skill directory.
- **Schema/TypeScript status:** no JSON Schema, no TypeScript types; JS modules
  with runtime checks and versioned fixture JSON; schema versions are
  constants/producer fields; must stay self-contained (no repository imports).
- **Fixtures/golden vectors:** 6 frozen fixture JSON files (counts above); 9
  test files including apply/operational/plan/readiness/rust/harness-state/
  observation/template parity; docs/evals pages record deterministic
  comparisons and goldens.
- **Consumers:** `skills/bootstrap-project-harness/SKILL.md` + references,
  `bin/peritia.mjs bootstrap state --json` and `bootstrap rust` (via wrapper
  forwarding), bootstrap tests, docs/evals; `implementation-receipt.mjs`
  reverse import debt.
- **Effect/trust boundary:** observation reads files/manifests only; legacy
  `stateOf` smoke effects are historical/separate; readiness/plan/operational
  pure; apply reads/writes fs only through explicit caller approval (schema
  1.0.0, digest/scope/preimage binding, atomic add/merge, rollback on failure,
  no installs/network/model); rust detection read-only/plan-only; no global
  installs or authority from configured/observed facts.
- **Compatibility constraints:** schema `1.0.0` per artifact; legacy `stateOf`
  behavior preserved for text mode; fixtures frozen; skill portability requires
  self-contained helpers (no repo imports); #106 schema proposals must account
  for the packaged skill boundary; historical fixtures not rewritten.
- **Concrete gaps:** no formal JSON Schema/TS for observation/plan/readiness/
  apply/receipt/operational/rust; fixture JSON is the only machine-readable
  contract; legacy smoke effects remain; reverse skill import debt remains;
  apply receipt not reused outside skill tests; no schema parity/golden vectors.

### F15. E3 and frozen contract fixtures (V2.22 A10 cross-reference)

- **Exact source/test paths:** `contracts/review/fixtures/*.json` (13),
  `contracts/review/e3/cases.json` + arms/base (22 files),
  `contracts/review/README.md`; tests
  `scripts/lib/review-gate.test.mjs`, `scripts/lib/review-integration.test.mjs`,
  `scripts/lib/review-enforcement-e3.test.mjs`; evidence
  `docs/evals/review-gate-integration.md`, `evidence-enforcement.md`,
  `review-enforcement-behavior.md`.
- **Versioning:** fixtures and E3 cases `schema_version: "1.0.0"`; E3 protocol
  label `SPEC-0129 E3`, `model`, `repeat: 2`, arms A/B, 13 cases.
- **Owner:** review evidence capability; frozen provenance.
- **Schema/TypeScript status:** frozen JSON fixtures without formal JSON
  Schema; validated by pure review tests and E3 helper `validateCases`/
  `corpusHash`; E3 bundles contain packet/findings/verdict and assessment-only
  `gateOptions`.
- **Fixtures/golden vectors:** 13 review fixtures with expected decision/
  reasons/disclosures; 13 E3 cases × 2 arms × 2 repetitions; historical paid E3
  evidence cited, not re-run in this slice.
- **Consumers:** review tests, `review-enforcement-e3.mjs`, evidence pages;
  `--input` fixture path is assessment-only.
- **Effect/trust boundary:** frozen historical test data; no trust authority
  from fixtures (`gateOptions` assessment-only; enforced path rejects
  `--input`); E3 paid run history is external provenance, not current evidence.
- **Compatibility constraints:** never rewritten; expected decisions/reasons/
  disclosures and corpus hash stay frozen; schemas may be added around them
  only after human approval and without changing bytes.
- **Concrete gaps:** no formal schema for review fixtures/E3 bundles; frozen
  fixtures are not exhaustive of every negative state; paid E3 behavior not
  reproducible model-free.

### F16. Eval runs, cases, manifests, metrics and evidence pages (V2.22 A11)

- **Exact source/test paths:** `evals/*/cases.md` (17 skill dirs, 137 declared
  cases), `evals/*/fixtures/` (493 files; 514 `evals/` files total),
  `scripts/eval.mjs`, `scripts/check-eval-run.mjs`,
  `scripts/check-evidence.mjs`, `scripts/audit-eval-economics.mjs`,
  `scripts/lib/evals/*.mjs` (24 non-test modules, 26 test files),
  `scripts/lib/eval-economics.mjs`, `scripts/lib/evidence-adapter.mjs`,
  `scripts/lib/evals/{runcheck,evidence,leak,isolation}.mjs`; docs/evals
  (112 top-level markdown pages + 2 JSON evidence files; 211 files including
  `docs/evals/experiments/**`), `runs/*.json` (73 top-level JSON + README = 74)
  and `runs/metrics/*.json` (197) historical pdlc sidecars; local eval store
  `~/.local/share/opencode/evals/runs/*` is host-local state, not repository
  state.
- **Versioning:** local eval store manifests/results have no `schema_version`;
  they carry run/label/arm/model/agent/level/repoSha/params/isolation/counts/
  skill hashes/detectorVersion and per-case result fields; `runs/*.json` has
  72/73 top-level JSON files with external pdlc `schema_version: 1`, while the
  legacy `runs/2026-11-28T12-42-56-858Z-cycle.json` has no `schema_version`
  (keys `cycle`, `ts`, `tasks`, `patterns`, `learn`); all 197
  `runs/metrics/*.json` files carry `schema_version: 1`; `eval-economics.mjs`
  uses `SCHEMA_VERSION = 1`; evidence citations are run-directory tokens.
- **Owner:** evaluation lab (frozen mechanism per `docs/pipeline.md`/SPEC-0081);
  pdlc run records/metrics are external pdlc provenance; evidence citation
  rules in `scripts/lib/evals/evidence.mjs`; capability claims in
  `capability-transparency.mjs`.
- **Schema/TypeScript status:** no JSON Schema, no TS types for eval manifests/
  results/metrics; runtime structural checks are JS (`parseCases`, `validate`,
  `checkRun`, citation rules); derived EvidenceReceipt validation uses F1's
  schema; eval lab remains `.mjs`.
- **Fixtures/golden vectors:** 137 cases across 17 skill dirs, 493 fixture
  files; 112 top-level evidence markdown pages + 2 JSON; 73 run records + 197
  metrics; check-evidence scans only `coverage.md`, `discriminating-cases.md`
  and `*-matrix.md` (6 documents at this snapshot); 26 eval-lab test files;
  historical paid runs cited, not re-run.
- **Consumers:** `scripts/eval.mjs`, `scripts/check-eval-run.mjs`,
  `scripts/check-evidence.mjs`, `scripts/audit-eval-economics.mjs`,
  `bin/peritia.mjs` `eval`/`evidence`, selftest/CI, skills' evals, docs/evals
  coverage/matrices, `evidence-adapter.mjs`.
- **Effect/trust boundary:** `check-eval-run`/`check-evidence` read the local
  store only, never call a model/network or write; `eval.mjs` paid/model
  commands are explicit and isolated; run artifacts/local store are untrusted
  input; provenance checks include leak detector capability, skillGate,
  isolation recorded enabled/mechanism, infrastructure/contamination
  classification and unfinished/empty-run handling; `check-evidence` has a
  deliberate document scope; metrics sidecars are external pdlc delivery
  evidence, excluded from eval-economics; no trust registry/authentication.
- **Compatibility constraints:** harness frozen (no new assertion kind/command/
  flag/isolation layer/store schema change without human exception/evidence);
  historical manifests/results must stay readable across generations (missing
  fields, `model: "default"`, pre-detector warnings, detector capability vs
  hash); pdlc metrics excluded from economics and owned by pdlc; do not rewrite
  historical artifacts/citations; #106 proposals must not break legacy readers.
- **Concrete gaps:** no versioned schema/type for eval manifest/case result/
  metrics; no machine-validated definition of "eval report/evidence page"
  beyond citation rules; pdlc `runs/metrics` has no repo-side validator/owner
  and its free-form shapes are unverified here; local store host-specific and
  not exhaustively audited; historical artifacts have field drift; evidence
  pages are prose.

### F17. Project-local evidence store and read-only evidence queries/context (V2.22–V2.32 addition)

- **Exact source/test paths:** `src/capabilities/evidence/store.ts` (2,269
  lines; pure layout/classification/root/path/digest/publication/read/list/
  lineage/lifecycle contract), `src/adapters/evidence/store-io.ts` (3,852 lines;
  bounded fs/store effects behind `scripts/lib/evidence-store-io.mjs`, 31-line
  facade), `src/capabilities/evidence/context.ts` (62-line barrel over eight
  `context/*` modules: analyze 945, assess 516, contract 431, handover 404,
  normalize 143, primitives 200, projections 682, render 354),
  `scripts/lib/evidence-context.mjs` (870 lines), `scripts/evidence-context.mjs`,
  `scripts/lib/evidence-store-io.mjs`, `scripts/lib/evidence-context.mjs`;
  tests `scripts/lib/evidence-store.test.mjs`,
  `scripts/lib/evidence-store-io.test.mjs`,
  `scripts/lib/evidence-context.test.mjs`,
  `scripts/lib/evidence-adapter-domains.test.mjs`,
  `src/capabilities/evidence/context-decomposition.test.ts`,
  `scripts/lib/evidence-vertical-journey.test.mjs`; docs
  `docs/analysis/evidence/lifecycle-inventory.md`,
  `discovery-and-handover.md`, `domain-context-map.md`, `docs/evals/evidence-lifecycle.md`,
  `evidence-store.md`, `evidence-context.md`, `evidence-context-decomposition.md`,
  `docs/decisions/ADR-0010-project-local-evidence-store.md`.
- **Versioning:** `STORE_CONTRACT_VERSION`/`STORE_LAYOUT_VERSION` `"1.0.0"`,
  supported layout `["1.0.0"]`; `CONTEXT_CONTRACT_VERSION` and
  `SUPPORTED_EVIDENCE_SCHEMA_VERSION` `"1.0.0"`; query output always
  `query_only: true`; store manifest is a versioned JSON artifact in
  `.peritia/evidence/runs/<run-id>/manifest.json` (layout 1.0.0).
- **Owner:** evidence capability (`store.ts`, `context/*`); explicit effect
  adapter `src/adapters/evidence/store-io.ts`; legacy facades
  `scripts/lib/evidence-store-io.mjs` and `scripts/lib/evidence-context.mjs`;
  `ADR-0010` owns layout/lifecycle.
- **Schema/TypeScript status:** strict TypeScript pure store/context modules
  and strict TS store adapters; no formal JSON Schema for store manifest/record
  or query output; context modules are pure/import-free aside from sibling
  context modules; store module is import-free.
- **Fixtures/golden vectors:** temp-project tests, schema/format validation
  via existing F1/F3 validators, deterministic digest/containment/fault tests,
  post-green journey tests, decomposition parity tests; no frozen store fixture
  JSON file; no schema-parity file.
- **Consumers:** `bin/peritia.mjs` (`evidence status|list|show|explain|pending|
  context`, `--store-publish` paths), `scripts/lib/review-collector.mjs`
  (managed-path exclusion), `scripts/lib/evidence-bundle.mjs` /
  `src/adapters/evidence/bundle-io.ts`, `scripts/lib/evidence-assurance.mjs`,
  `scripts/lib/evidence-review-ready.mjs`, tests/docs.
- **Effect/trust boundary:** pure modules perform no fs/process/network/clock/
  randomness/model access; adapter reads/writes only bounded project-local
  store paths with containment/path checks, immutable no-clobber publication,
  explicit-approval cleanup/migration/gitignore and no automatic GC; read-time
  validation checks manifest/packet/receipt version/digests/integrity/lineage/
  containment but never uplifts provenance/trust; queries are strictly read-
  only and report assessment data only; historical validity never current
  eligibility without explicitly supplied current facts.
- **Compatibility constraints:** store layout/contract `1.0.0` frozen; existing
  `.peritia/evidence` records not migrated/rewritten; direct and stored
  packet/journal behavior identical; queries never write/initialize/store
  fallback; managed operational paths separated from tracked config; #106 owns
  schema/type evolution.
- **Concrete gaps:** no formal store/query JSON Schema, no frozen golden store
  fixture or schema parity file, no live external consumer, no database/CAS/
  daemon/index (by design), host-local paths/same-user mutability (no
  encryption/PKI/sandbox), and no single owner for shared canonical/digest
  primitives.

### F18. Assurance projection and review-ready projection (V2.22–V2.32 addition)

- **Exact source/test paths:** `src/capabilities/evidence/assurance-projection.ts`
  (849 lines), `scripts/lib/evidence-assurance.mjs` (174 lines),
  `scripts/evidence-assurance.mjs`, `src/capabilities/evidence/review-ready.ts`
  (1,127 lines), `scripts/lib/evidence-review-ready.mjs` (108 lines),
  `scripts/evidence-review-ready.mjs`, `contracts/evidence/fixtures/review-ready-cross-repo.json`,
  `docs/guides/examples/evidence-publishing.yml` and
  `docs/guides/examples/evidence-external-consumer.py` (documented/template
  files, not live workflows); tests
  `scripts/lib/evidence-assurance.test.mjs`,
  `scripts/lib/evidence-review-ready.test.mjs`,
  `scripts/lib/evidence-bundle.test.mjs`; docs `docs/evals/evidence-assurance.md`,
  `evidence-review-ready.md`, `evidence-bundle.md`.
- **Versioning:** assurance schema `peritia/evidence-assurance-projection/1`,
  contract `1.0.0`, default `--max-bytes` 8192; review-ready schema
  `peritia/evidence-review-ready/1`, contract `1.0.0`; both carry
  `query_only: true`, `enforce_eligible: false`, `authorization` assessment-only
  text, boundary metadata; review-ready consumes bundle detailed facts from
  `bundle.ts`.
- **Owner:** evidence capability pure projection modules; read-only composition
  scripts; `bundle-io.ts` adapter for review-ready bundle reads; no new
  `peritia` CLI verb; `ADR-0015` does not add further verbs.
- **Schema/TypeScript status:** strict TypeScript pure projections with runtime
  schema tags and deterministic rendering; no formal JSON Schema for
  projection/result envelopes; no TS types generated from a schema; no new
  dependency.
- **Fixtures/golden vectors:** synthetic golden `review-ready-cross-repo.json`
  (23,967 bytes per `docs/evals/evidence-review-ready.md`, expected projection
  with `schema`, `contract_version`, `exit_code`, `bundle_id`, criteria,
  obligations, dependency digests/coverage, unknowns, omissions, lineage,
  invalidation reasons, json/canonical digests); `evidence-assurance` deterministic
  dogfood/negative tests and injected failure cases; `evidence-bundle` tests
  include detailed-facts contract.
- **Consumers:** independent reviewer/developer/CI (documented exemplar),
  `scripts/evidence-assurance.mjs`, `scripts/evidence-review-ready.mjs`,
  tests, docs/guides; external-side Python template reads only published public
  JSON contracts.
- **Effect/trust boundary:** pure/read-only; projection never reimplements
  query rules, never grants approval/eligibility/enforced allow/merge
  authority; `enforce_eligible: false`, `query_only: true`, authorization none;
  packet-embedded receipts are untrusted claims; review-ready uses only
  revalidated manifest-referenced receipt artifacts; untrusted text is
  sanitized/redacted; never extracts/executes/writes/follows untrusted
  symlinks, no implicit git/check observation; CI exemplar is documented, not
  an active workflow; external template emits only deny/incomplete/not-approved.
- **Compatibility constraints:** existing bundle inspect output (`peritia/
  evidence-bundle-result/1`) and behavior unchanged; additive pure detailed
  helper; no new public CLI verb/option/contract; historical bundle/store/
  fixture bytes unchanged; no silent rehash; no trust uplift.
- **Concrete gaps:** no formal JSON Schema for assurance/review-ready result
  envelopes; no frozen assurance projection fixture (tests generate temp data);
  no live external consumer or real upstream integration; external template is
  a synthetic temp-copy round-trip only; no provider/authentication or
  cross-platform observation.

### F19. Validation-layer ownership and canonical identity (cross-cutting; Entity "validation layers")

- **Exact source/test paths:** validation layers are distributed across
  `src/capabilities/evidence/{contract,eligibility,review-gate,implementation-receipt,store,bundle,assurance-projection,review-ready}.ts`,
  `scripts/lib/{evidence-contract,evidence-adapter,review-gate,review-collector,implementation-contract,implementation-receipt,spec-contract,decision-frontier,decision-integrity,domain-projection,decision-contract,correction-proposal,decision-replay,experiment-contract}.mjs`,
  `docs/architecture.md`, `contracts/evidence/README.md`,
  `contracts/review/README.md`, `docs/analysis/evidence/{enforcement-boundary,relevance-lineage}.md`,
  `docs/analysis/architecture/typescript-migration-rules.md`; tests include
  `evidence-contract-typed.test.mjs`, `assurance-domain-typed.test.mjs`,
  `typescript-migration-rules.test.mjs`, `architecture-*` evidence.
- **Versioning:** none — this is a cross-cutting rule/ownership model, not a
  wire artifact; each family owns its own version field.
- **Owner:** no single validation-policy owner; per-family capability owners
  own rules; `docs/architecture.md` and ADRs own boundaries;
  `dependency-cruiser` enforces import boundaries.
- **Schema/TypeScript status:** structural/semantic/contextual/policy
  separation is implemented in typed and legacy modules but not expressed as a
  single schema/type; canonical sorted-key JSON + SHA-256 helpers remain
  duplicated across evidence, review, spec, implementation, decision, domain,
  experiment, profiles/activation and eval cache.
- **Fixtures/golden vectors:** 17 golden canonical vectors in `schema-parity.json`;
  no cross-family canonicalization parity file; per-family tests assert
  determinism/purity.
- **Consumers:** every contract family and its validators/consumers above.
- **Effect/trust boundary:** rule of separation: schema/structural validity
  never establishes trust, authority, current eligibility or approval;
  runtime owns cross-field semantics; caller context owns trust; gates/
  readiness/approval own policy/authority; pure modules perform no ambient
  effects.
- **Compatibility constraints:** preserve historical digests and error codes;
  do not rehash or rewrite frozen artifacts; do not collapse layers into a
  generic pass; no policy engine/DSL/registry introduced.
- **Concrete gaps:** no single canonicalization/digest library; no single
  schema/type registry; partial cross-family parity; error-code taxonomy is
  per module rather than uniform; some wrappers retain legacy debt edges.

### F20. Adjacent and out-of-scope families inspected in V2.22 A12

- **`discovery-protocol`:** `scripts/lib/discovery-protocol.mjs` (1.0.0;
  `discover` scenario/transcript checks), `scripts/check-discovery-protocol.mjs`,
  `docs/analysis/discovery/scenarios.json` (13 scenarios; 6 files under
  `docs/analysis/discovery/`), `scripts/lib/discovery-protocol.test.mjs`,
  `docs/evals/discovery-protocol.md`, `discovery-evaluation.md`,
  `micro-decision-discovery.md`, `exploration-disposition.md`; pure JS, no
  schema/TS; human authority/blocking-question/risk guarantees; no paid draw.
- **`capability-transparency`:** `scripts/lib/capability-transparency.mjs`,
  `scripts/check-capability-transparency.mjs`,
  `scripts/lib/capability-transparency.test.mjs`,
  `docs/evals/capability-transparency.md`; claim/skills-index/CLI/link checks,
  no `schema_version`, no schema/TS; reads docs/index only.
- **`eval-economics`:** `scripts/lib/eval-economics.mjs` (`SCHEMA_VERSION = 1`),
  `scripts/audit-eval-economics.mjs`,
  `scripts/lib/eval-economics.test.mjs`,
  `docs/evals/evaluation-economics.md`; pure read-only over supplied run data;
  imports eval lab cache/runcheck as recorded debt; no schema/TS; `runs/metrics`
  excluded.
- **`tdd-signature`:** `src/capabilities/evidence/tdd-signature.ts` (231 lines,
  strict TS, `SIGNATURE_VERSION` derived, `signature`, `parseEvents`,
  `classifyPath`) behind `scripts/lib/tdd-signature.mjs` wrapper;
  `scripts/check-tdd-signature.mjs`, `scripts/lib/tdd-signature.test.mjs`;
  pure transcript feature evidence, no JSON Schema; schema version is not a
  data field.
- **`language-readiness`:** `docs/analysis/language-readiness/` (20 files;
  manifest version `1.0.0`, historical spike candidate.ts/fixtures); historical
  spike artifact, not runtime contract; no formal schema/TS for spike fixtures.
- **CLI contract v1/v2:** `bin/peritia.mjs` thin dispatcher; `src/cli/`
  (`main.ts`, `registry.ts`, `errors.ts`, `commands/capabilities.ts`,
  `commands/evidence.ts`, `evidence-registry.ts`) strict TS/Commander;
  `scripts/lib/fixtures/cli-contract-v1.json` (frozen historical bytes, SHA-256
  pinned) and `cli-contract-v2.json` (active oracle, additive v2 under
  `ADR-0015`); tests `scripts/lib/cli-contract.test.mjs`, `cli-pilot.test.mjs`,
  `cli-evidence.test.mjs`, `cli.test.mjs`; docs
  `docs/analysis/architecture/cli-contract-inventory.md`,
  `docs/evals/cli-contract-inventory.md`, `docs/cli.md`; generated-style golden
  fixtures, not an interchange schema; v1/v2 migration is additive and
  compatibility-pinned.
- **Other supporting surfaces not in the listed universe:** `release-archive.mjs`,
  `workflow-security.mjs`, `related*.mjs`, `compress*.mjs`, `classify.mjs`,
  bootstrap templates, Oxlint/quality baselines and docs assurance/catalog
  checks; these are process/tooling files, not evidence/contract families, and
  are out of scope for schema migration.

**Observation:** the listed families and these adjacent families are not
exhaustive of every JSON/Markdown validator in the tree; they are the
published contract/evidence universe named by this spec, and the adjacent ones
are retained as named out-of-scope context rather than silently claimed as
schema-covered.

## 3. Refreshed gap register (current facts)

1. **Two published JSON Schemas, not one:** `contracts/evidence/evidence.schema.json`
   and `contracts/evidence/bundle.schema.json` (both JSON Schema 2020-12,
   `$id` 1.0.0). No schema exists for review, implementation, experiment,
   profile/activation, spec/decision/domain, controlled-language/prose,
   bootstrap, discovery, eval or CLI artifacts; `scripts/lib/fixtures/*.json`
   and bootstrap fixtures are hand-shaped inputs/goldens.
2. **TypeScript coverage expanded but partial:** 54 `src/**/*.ts` files (52
   non-test + 2 typed tests): 10 evidence capability modules (+ one decomposition
   test + 8 context modules + contract/eligibility/review-gate/implementation-
   receipt/store/bundle/assurance-projection/review-ready/tdd-signature), 6
   activation pure modules + 4 activation contract modules + activation barrel,
   5 profiles modules, 1 exploration module, 4 evidence adapters + 6 activation
   adapters, 6 CLI modules, 1 kernel parser (+ 1 typed test). 117 legacy
   production `.mjs` modules remain (53 top-level, 39 `scripts/lib`, 24 eval
   lab, 1 `bin/peritia.mjs`); `tdd-signature.mjs`, `evidence-contract.mjs`,
   `review-gate.mjs`, `review-collector.mjs`, `implementation-receipt.mjs`,
   `evidence-store-io.mjs`, `activation-io.mjs` and the eval-lab `speccheck.mjs`
   are compatibility facades/wrappers (8). No bulk conversion is authorized.
3. **Schema/runtime parity remains family-local:** EvidenceReceipt has 16
   differential cases, 17 golden canonical vectors and 2 regrade cases;
   evidence bundle has 32 differential cases; no other family has a published
   schema parity file or published canonical golden vectors. Duplicate-predicate
   IDs remain the documented semantic boundary; bundle parity covers path/
   digest/duplicate/unknown/authorization boundaries.
4. **Version-field and envelope inconsistency:** most families use
   `schema_version: "1.0.0"`; decision/correction contracts use `contractVersion`
   (camelCase); profile/result/discovery use numeric `version: 1`; activation
   uses `kind` + `version: "1.0.0"`; assurance/review-ready use `peritia/.../1`
   schema tags plus `contract_version`; eval store manifests/results and
   controlled-language/prose records have no `schema_version`; ADR/glossary/spec
   Markdown is authoritative without a record schema version; normalized
   outputs from decision-integrity/domain-item omit envelope fields that
   frontier/domain projections include.
5. **Trust/relevance/authority is spread across modules:** evidence/provenance
   in `contract.ts`/`eligibility.ts`, review in `review-gate.ts` and collector
   analysis docs, implementation binding in `implementation-receipt.ts`,
   profile/activation approval in `activation/*` and adapters, store/bundle
   read-time validation in `store.ts`/`bundle.ts`; no single validation-policy
   owner or schema layer.
6. **Duplication/coupling debt:** canonical sorted-key JSON/SHA-256 helpers
   repeat across evidence, review, spec, implementation, decision, domain,
   experiment, profiles/activation and eval cache; `implementation-receipt.mjs`
   still imports skill-local `bootstrap-operational.mjs`; `eval-economics.mjs`
   imports `scripts/lib/evals/{cache,runcheck}.mjs`;
   `review-enforcement-e3.mjs` imports `evals/verdict.mjs`; `controlled-language.mjs`
   contains staging effects in `scripts/lib`; legacy wrappers/facades are part
   of call surfaces.
7. **Historical/frozen artifacts are large and must stay untouched:** 13
   review fixtures, 22 E3 files, 16/17/2 evidence parity/golden/regrade oracles,
   32 bundle parity cases, 8 receipt fixtures, synthetic review-ready golden
   fixture, 13 `scripts/lib/fixtures` files, 6 bootstrap fixtures, corpora
   (202 semantic-decisions files, 9 correction files, 125 prose fixtures, 12
   controlled-language arms), 73 prompt artifacts with historical frontmatter,
   86 prompts, 112 active specs, 16 decision files, 271 pdlc run files,
   historical eval pages/runs. Legacy unknown-identity receipts remain valid
   but regrade-ineligible. Frozen fixtures are not rewritten here.
8. **Effect boundaries are clearer but still convention/source-scan enforced:**
   strict TS pure capabilities vs adapters vs legacy wrappers are separated by
   `dependency-cruiser` rules and source-purity tests; there is no JSON
   schema/type gate; legacy mixed-effect modules remain in eval lab, controlled-
   language staging, bootstrap legacy smoke/detection paths and top-level CLIs.
9. **No runtime schema dependency/generated types/shared canonicalization
   library** exists by design; `SPEC-0178` schema-tooling spike is a bounded
   evaluation record and adopts nothing. No candidate comparison is re-run or
   re-decided here.
10. **Unknown/missing handling is explicit but non-uniform:** explicit
    `"unknown"`, `null` vs absent requirements, optional fields,
    `not_assessed`/`not_claimed`, `query_only`, `enforce_eligible: false`,
    `authorization: none`, unknown identity/lineage fields differ per family;
    no uniform error-code taxonomy across modules.
11. **APSD #32 / shared-role gaps:** no cross-project fixture manifest, no
    interchange envelope/schema/fields, no APSD repository change, no live
    external consumer and no conformance claim; the semantic-alignment proposal
    is on an unmerged branch and external APSD/PDLC planning content was not
    fetched. See §5 and §6.

## 4. Proposed tiered schema/strict-type target matrix (unadopted; human approval required)

**Proposal only — nothing in this section is implemented, adopted or authorized.**
It changes no file, schema, type, dependency, validator, fixture, package/CI or
policy, adopts no schema/type-generation tooling (the V2.22 `#108` spike result
is explicitly not re-decided here), migrates no artifact, and agrees no
version bump or rehash. Tiers are defined by this spec:

- **Tier 1** — active wire families proposed for versioned JSON Schema 2020-12
  + strict TypeScript + parity/golden tests.
- **Tier 2** — families proposed for documented strict TypeScript/runtime
  contracts plus parity where formal JSON Schema is not justified.
- **Tier 3** — explicit retained/deferred exceptions (Markdown-authoritative,
  frozen evaluation lab, skill-local bootstrap, external pdlc runs/metrics,
  historical/generated artifacts) with rationale and conditions for revisiting.

**Every listed family is assigned exactly one tier (including the adjacent/
out-of-scope families named in §2/F20).** Target artifacts/tests are proposals
only; no artifact is created.

| Family | Current schema/TS status | Tier | Proposed target artifacts/tests (proposal only) | Rationale / revisit condition |
| --- | --- | --- | --- | --- |
| F1 EvidenceReceipt | Existing 2020-12 schema + strict TS + 16/17/2 parity/golden/regrade | **Tier 1** | Retain existing schema/TS/parity; extend parity/golden only if a compatible additive field is approved; keep duplicate-predicate semantic boundary test | Active wire contract with the only existing schema/parity; revisit only via #106 human gate; no rehash |
| F2 Evidence bundle manifest | Existing 2020-12 schema + strict TS + 32 parity cases | **Tier 1** | Retain schema/TS/parity; add golden manifest/digest vectors only with approved consumer; preserve result envelope behavior | Active portable wire artifact; no new schema unless approved consumer; no APSD fields |
| F3 ReviewPacket/Findings/Verdict/GateDecision | Prose + strict TS gate/collector + 13 frozen fixtures + E3 | **Tier 1** | Versioned 2020-12 schemas for packet/findings/verdict (+ optional gate-decision output) + exported strict TS types + parity against 13 frozen fixtures and existing negative controls; keep E3 bytes unchanged | Active review wire family named as a later gated slice; revisit after human approval and bounded Review schema slice; no fixture rewrite |
| F4 ImplementationContract/Receipt + prompts/stage | Prose + contract `.mjs` + strict TS receipt + 17/56 fixtures | **Tier 1** | Versioned 2020-12 schemas for contract and receipt + strict TS contract module behind wrapper + parity against 17/56 cases and prompt/stage digest rules; keep prompt Markdown authoritative and remove debt only in a separate approved slice | Active delivery wire family named as a later gated slice; revisit after human approval and bounded Implementation schema slice; no historical prompt rewrite |
| F5 ExperimentContract | Strict TS pure validator + 13 cases; no schema | **Tier 1** | Versioned 2020-12 schema from existing closed contract shape + exported strict TS input type + parity/golden canonical digest vectors; keep Markdown brief authoritative and `scientific_validity: not_assessed` | Portable JSON contract with a concrete CLI consumer; revisit if no shared consumer or a human decides Tier 2 runtime-only is sufficient |
| F6 CapabilityProfile/resolver/discovery/first-run | Strict TS model/resolver/discovery/first-run + tests; no schema | **Tier 1** (profile wire) | Versioned 2020-12 schema for `.peritia/profile.json` v1 + exported strict TS types + parity/golden resolution digests; keep resolver outputs as typed runtime contracts unless a consumer justifies schemas | Active project-local config wire (`version: 1`) with strict TS already; revisit on approved profile schema slice; preserve unknown-field errors and v1 semantics |
| F7 Activation backup/receipt/journal/lock | Strict TS pure modules/adapters + characterization oracle; no schema | **Tier 1** | Versioned 2020-12 schemas for backup/receipt/journal/lock wire objects + exported strict TS types + parity/golden digest vectors against characterization | Active project-local state wire; strong typed/parity baseline already exists; revisit after a bounded schema slice and human approval; no behavior change |
| F8 SpecContract/readiness | JS pure projection + 11 cases; Markdown authoritative | **Tier 2** | Documented strict TS runtime contract + exported types behind wrapper; parity/golden digest vectors; optional schema only if a concrete external consumer needs it | Markdown/frontmatter is authoritative (ADR-0005); formal schema would duplicate an internal projection; revisit if a published JSON consumer emerges |
| F9 DecisionRecord/glossary/ADR | JS validators + Markdown authoritative; grey literature | **Tier 3** | Retain Markdown-authoritative records/ADRs/glossary; optional documented strict TS runtime model behind wrapper if migrated; no formal JSON Schema for authored Markdown | Explicit Tier 3 Markdown-authoritative exception; revisit only with a concrete machine-consumer need and human ADR/decision; never rewrite history |
| F10 DecisionFrontier | JS validator/projection + 25/4/6 cases | **Tier 2** | Documented strict TS runtime contract + exported types + parity/golden projection/readiness vectors; schema only if a consumer justifies it | Narrow persisted projections with Markdown-backed inputs; runtime contract/parity is sufficient; revisit with concrete schema consumer |
| F11 DomainProjection | JS validator/projection + 11/17/5 cases | **Tier 2** | Documented strict TS runtime contract + exported types + parity/golden projection vectors; no formal schema by default | Markdown/glossary inputs authoritative; revisit with external projection consumer |
| F12 DecisionContract/CorrectionProposal/replay | JS validators + frozen corpora; `contractVersion` camelCase | **Tier 2** | Documented strict TS runtime contracts + exported types + corpus-hash/golden canonical digest parity; keep existing camelCase version mapping; no schema unless consumer requires | Frozen corpora/hashes already pin behavior; schema would duplicate a versioned corpus contract; revisit with approved migration/consumer |
| F13 Controlled-language/prose | JS validators + frozen corpora/screen JSON | **Tier 3** | Retain frozen evaluation instrument/corpora and Markdown obligations; no schema migration; if ever versioned, introduce a new version without breaking hashes | Frozen evaluation instrument/Markdown-authoritative exception; revisit only with new budgeted experimental protocol and human approval |
| F14 Bootstrap artifacts | Skill-local `.mjs` + 6 frozen fixture JSON | **Tier 3** | Retain skill-local portable `.mjs` and fixture JSON as package boundary; optional packaged schemas only after a packaging decision (dev-only, skill-contained) | Explicit Tier 3 skill-local bootstrap exception; self-containment and no repo imports are hard constraints; revisit on skill packaging decision |
| F15 E3/frozen contract fixtures | Frozen JSON + expected decisions/E3 corpus | **Tier 3** | Keep fixtures byte-identical; add schemas only around them if F3 schema slice lands; add negative fixtures only without rewriting existing ones | Historical/frozen provenance exception; revisit only as additive fixtures preserving hashes |
| F16 Eval runs/cases/manifests/metrics | Frozen eval lab `.mjs`; no schema/version; historical runs | **Tier 3** | Retain frozen lab mechanism and historical artifacts; no new store/eval schema under freeze; optional schema only with concrete consumer/exception | Explicit Tier 3 frozen evaluation lab exception; revisit after harness freeze/human gate and only if a consumer justifies |
| F16b External pdlc runs/metrics | External `schema_version: 1` records; no repo validator | **Tier 3** | Retain external pdlc ownership; no repository schema/migration; consume only if pdlc exposes a stable approved contract | Explicit Tier 3 external pdlc exception; revisit only with an approved cross-project contract (not this slice) |
| F17 Evidence store/query/context | Strict TS pure/adapters + tests; no schema | **Tier 2** | Documented strict TS runtime contract + exported types + golden store/query projection vectors; schema only if a persisted-record schema consumer is approved | Store layout is `ADR-0010` filesystem contract with strict TS; avoid a second schema without consumer; revisit with approved store schema slice |
| F18 Assurance/review-ready projections | Strict TS pure projections + runtime schema tags + synthetic golden fixture | **Tier 2** | Documented strict TS runtime contracts + exported types + parity/golden projection fixtures/digests; no formal JSON Schema unless an external consumer requires stable envelope versions | Read-only assessment projections; `peritia/.../1` tags are runtime envelopes; revisit with external consumer/adapter decision |
| F19 Validation-layer/canonical identity | Distributed pure/legacy validators; duplicated helpers | **Tier 2** | Documented cross-family layer ownership and shared canonical/digest parity vector set before any kernel extraction; no generic schema engine/policy DSL | Cross-cutting rule, not a wire artifact; revisit when a concrete second consumer and parity evidence justify an admitted kernel primitive |
| F20a discovery-protocol | Pure JS 1.0.0 validator + 13 scenarios | **Tier 3** | Retain local discovery instrument; optional documented runtime contract only in a separate slice | Adjacent/out-of-scope retained instrument; no established shared consumer; revisit with concrete consumer |
| F20b capability-transparency | Pure JS docs/claim checks | **Tier 3** | Retain docs-only claim validator; no schema/type migration | Docs claim validation, not a published wire artifact; revisit only if claims become machine-exchanged |
| F20c eval-economics | Pure JS audit over lab data | **Tier 3** | Retain lab-adjacent audit; no schema/type migration | Frozen evaluation lab exception/debt; revisit with lab decision |
| F20d tdd-signature | Strict TS pure feature evidence + tests | **Tier 2** | Documented strict TS runtime contract + exported types + existing parity tests; no JSON Schema | Already strict TS pure evidence feature, not a shared wire artifact; revisit if transcript feature becomes exchanged |
| F20e language-readiness | Historical spike files | **Tier 3** | Retain as historical spike artifact; no schema/type migration | Historical generated/spike artifact; revisit only with new approved protocol |
| F20f CLI contract v1/v2 | Frozen golden fixtures; typed Commander CLI; v1 historical/v2 active | **Tier 3** | Retain frozen v1 bytes and active v2 oracle; no schema migration; any change requires ADR/human gate and additive migration tests | Generated-style golden fixture/historical artifact; CLI contract is authoritative via tests, not a schema; revisit only with approved CLI contract ADR |
| F20g bootstrap templates/other templates | Consuming-project template content | **Tier 3** | Retain as template content; never typecheck or schema-migrate as repository runtime source | Explicit template exception (`docs/architecture.md`/TYPE migration baseline); revisit on consuming-project packaging policy |

**Human-decision note:** tier assignments, proposed artifacts/tests, deferral
rationales and revisit conditions are proposals for human approval under
`#106`/`#121`. No dependency, tool, schema, type, validator, fixture, policy or
CI change follows from this table.

## 5. Semantic delta register (source/revision-linked; hypotheses unless confirmed)

### 5.1 Sources and revision links

- **Peritia PR #133 planning:** read from the local git ref
  `remotes/origin/docs/semantic-alignment` (tip
  `49d1c54e9bfc00848257eaca10c548dc0af0c116`, which links the proposal from
  glossary/architecture/roadmap at `c82f976`, `49d1c54`, `b6da9c5`). The
  proposal file exists at commit
  `ad201ee4cd57161ac4f8ca8ed282759e3280e1cf`
  (`docs/strategy/v2/semantic-alignment.md`, SHA-256
  `f66fe5195d0f83c15cdf710f219fbd5f3ddc517b4d7c77ebfb02413cbfed8870`) and is
  **not present in base `bdccb06`**; it is planning guidance, not an accepted
  ADR, public contract change, active horizon or shipped integration. It states:
  "Mappings are hypotheses requiring source and fixture validation ... do not
  mechanically rename types or force a common physical store."
- **APSD PR #55 / PDLC #96/#107 planning:** referenced in
  `docs/milestones/V2.33.0.md`, `docs/strategy/v2/reconciliation.md:1390` and
  `backlog/tasks/task-252 - ...md`. External PR/issue bodies were **not
  fetched** (no network draw); their candidate roles are therefore marked
  source-limited/`unknown` where they go beyond the repo-recorded wording.
  Nothing here creates an interchange schema, APSD fields or a cross-project
  fixture manifest.
- **Accepted glossary authority:** [`docs/glossary.md`](../../glossary.md) at
  `bdccb06` contains 58 `**Term**:` accepted entries and is **not edited**. Its
  terms (including `Evidence eligibility`, `Observation`, `Predicate result`,
  `Evidence receipt`, `Subject`, `Gate`, `Enforcement boundary`, `ReviewPacket`,
  `ReviewFinding`, `ReviewVerdict`, `ReviewGateDecision`, `Semantic support`,
  `Review exception`, `Effect class`, `Obligation`,
  `ImplementationContract`, `Implementation receipt`, `SpecContract`,
  `DecisionRecord`, `DecisionFrontier`, `Candidate`, `Hypothesis`,
  `Glossary term`, `Capability`, `Provider`, `Requirement`, `Readiness`,
  `Approval`, `Apply receipt`, `Capability profile`, `Activation`,
  `Exploratory activity`, `Exploration disposition`) remain authoritative.
- **Native code/fixture sources** below are source-confirmed at `bdccb06`
  (with the file paths named in §2).

### 5.2 Classification vocabulary (nine classes)

`equivalent` (same meaning/scope); `specialization` (native is a narrower
specialized form of the candidate role); `decomposition` (native splits the
candidate role into multiple distinct concepts); `stronger native` (native
carries stricter/richer semantics than the candidate role); `partial` (overlap,
neither contains the other); `incompatible` (cannot map without semantic loss);
`local-only` (native concept has no candidate counterpart); `missing` (candidate
role has no native counterpart); `unknown` (insufficient source evidence).

### 5.3 Register (native term → candidate shared role)

Evidence label is **source-confirmed** for the native term/path; every
native→shared-role mapping is **hypothesis** unless explicitly marked
source-confirmed by the proposal/repository.

| Native term(s) + source (bdccb06 unless noted) | Candidate shared role (source) | Classification | Label | Basis / unresolved notes |
| --- | --- | --- | --- | --- |
| `Engineering capability` (`docs/glossary.md:217-222`) + skill realization (`skills/*/SKILL.md`, 18 skills) | Capability / capability realization (PR #133 `ad201ee`) | **decomposition** | Native source-confirmed; mapping **hypothesis** | Proposal says distinguish definition from one implementation and retain skill names; native glossary keeps `Engineering capability` and skill packaging separate |
| `Capability` / `Provider` (bootstrap/readiness glossary `docs/glossary.md:133-156`) | Scoped requirement or ability / provider realization (PR #133) | **specialization** | Native source-confirmed; mapping **hypothesis** | Native bootstrap `Capability`/`Provider` are scoped to bootstrap/readiness; proposal warns not to collapse readiness into product capabilities |
| `Subject` (`docs/glossary.md:15-18`; receipt/packet/implementation contexts) | StateSnapshot or artifact reference (PR #133) | **stronger native** | Native source-confirmed; mapping **hypothesis** | Native preserves repo/base/tree, dirty state and digest domains; candidate snapshot/reference is narrower |
| `Observation` (`docs/glossary.md:20-23`; receipt `inputs[]`; collector output) and `Predicate result` (`25-28`) | Observation / VerificationResult or assessment (PR #133) | **decomposition** | Native source-confirmed; mapping **hypothesis** | Native separates recorded value/artifact reference (`Observation`) from named outcome (`Predicate result`) with closed `pass/fail/unknown/error/not_applicable`; no forced boolean |
| `Evidence receipt` (`docs/glossary.md:9-13`; `contracts/evidence/evidence.schema.json`; `contract.ts`/`eligibility.ts`) | EvidenceRecord plus invocation/result references (PR #133) | **stronger native** | Native source-confirmed; mapping **hypothesis** | Native carries producer, execution/grading identity, provenance, derived-grading lineage and eligibility; proposal says retain richer semantics and avoid a second evidence model; invocation/result reference structure from APSD/PDLC planning is **unknown** offline |
| `ReviewPacket` (`docs/glossary.md:89-93`; `review-gate.ts`) | Assessment input/context (PR #133) | **stronger native** | Native source-confirmed; mapping **hypothesis** | Immutable binding of subject/spec/scope/AC/checks/receipts/exceptions; contains no findings/verdict; native preserves digest binding |
| `AcceptanceCriterion` (`docs/glossary.md:77-81`; spec/contract projections) | AcceptanceCriterion; may motivate obligation (PR #133) | **equivalent** for AC term; relation to obligation is **partial** | Native source-confirmed; mapping **hypothesis** | Positional IDs scoped to one spec digest; never silently upgrade to stable obligation; native `Obligation` is separate (`docs/glossary.md:282-287`) |
| `ReviewFinding` (`docs/glossary.md:95-98`; `review-gate.ts`) | Finding (PR #133) | **specialization** | Native source-confirmed; mapping **hypothesis** | Native finding carries criterion/rule refs, location, evidence, action, severity `blocking/should-fix/nit`; proposal notes stable identity where justified |
| `ReviewVerdict` (`docs/glossary.md:100-103`; `review-gate.ts`) | Assessment or DecisionRecord depending on role (PR #133) | **partial**; direct `DecisionRecord` mapping **incompatible** if it implies decision authority | Native source-confirmed; mapping **hypothesis** | Native semantic judgment is not merge authorization; `DecisionRecord` is a human decision record (`docs/glossary.md:315-319`); keep distinct |
| `Gate` / `ReviewGateDecision` (`docs/glossary.md:62-66,105-109`; `eligibility.ts`/`review-gate.ts`) | GateAssessment (PR #133) | **stronger native** | Native source-confirmed; mapping **hypothesis** | Native separates pure `Gate` over receipts from fail-closed `ReviewGateDecision` and from the explicit enforcement boundary; outcomes `allow/deny/incomplete/requires_approval` preserved |
| `Review exception` (`docs/glossary.md:118-122`; `review-gate.ts`) | Scoped exception / possible waiver (PR #133) | **stronger native** | Native source-confirmed; mapping **hypothesis** | Calls for existing authority; unauthorized/mismatched/expired claims deny; valid exception yields `requires_approval`, never satisfied evidence or automatic allow |
| `ExperimentContract` / `Exploration disposition` (`src/capabilities/exploration/experiment-contract.ts`; `docs/glossary.md:265-271`) | ExperimentDefinition / ExperimentConclusion (PR #133) | **partial** (contract has definition facets; disposition is not an automatic conclusion) | Native source-confirmed; mapping **hypothesis** | Verifier is structural E0 only (`scientific_validity: "not_assessed"`); promotion requires explicit authority; disposition is explicit outcome, not hypothesis acceptance |
| Eval run / record (`scripts/eval.mjs`, `scripts/lib/evals/*`, local manifests/results) | CapabilityEvaluation (PR #133) | **stronger native** | Native source-confirmed; mapping **hypothesis** | Native keeps execution/grading identity, derived grading lineage, isolation/provenance and detector capability; candidate role is narrower |
| `Effect class` (`docs/glossary.md:124-129`; `review-collector`/`git-observation.ts`) | *no candidate role in PR #133 table* | **local-only** | Source-confirmed native | Side-effect disclosure class, not a sandbox; no candidate counterpart; retain locally |
| `Producer provenance` (`docs/glossary.md:35-42`; `contract.ts`/`eligibility.ts`) | *no candidate role; candidate EvidenceRecord may overlap* | **local-only** (possibly partial if candidate adds provenance later) | Source-confirmed native; candidate overlap **unknown** | Explicit trust classification, protected handover and compatibility allowlist; no candidate provenance model confirmed |
| `Derived grading` (`docs/glossary.md:56-60`; `regradeEligibility`) | *no candidate role* | **local-only** | Source-confirmed native | Parent/artifact/unchanged-execution rules and `unknown` execution identity ineligibility; retain locally |
| `Semantic support` (`docs/glossary.md:111-116`) | *no candidate role* | **local-only** | Source-confirmed native | Judgment label never promoted to proof; no candidate counterpart |
| `Capability profile` / `Activation` (`docs/glossary.md:241-254`; `profiles/*`, `activation/*`) | *no candidate role; "Activation profiles are not product profiles or risk tiers" (PR #133)* | **local-only** | Source-confirmed native | Project-local capability interface placement; distinct from product profiles/risk tiers and from activation authority semantics |
| `Bootstrap ProjectActivity` / `Risk overlay` / `ReadinessReport` (`docs/glossary.md:146-196`) | *no candidate role* | **local-only** | Source-confirmed native | Scoped bootstrap/readiness model; candidates/hypotheses never become accepted; not product profiles |
| Candidate role `applyability decision`? — see #121 rows below | Applicability decision (#121 role list) | **missing** | Unresolved native mapping (no single accepted term) | No accepted glossary entry for a standalone applicability decision; adjacent `Requirement`/`Readiness`/`SpecReadinessReport` and evidence-context applicability fields exist, but no single canonical term |
| Candidate role `check execution` (#121 role list) | Check execution | **missing** | Unresolved native mapping | No accepted glossary term for the action/event of executing a check; adjacent `Producer`, `Predicate result`, `Execution identity`, `Effect class` and collector descriptors describe parts, but no single canonical term |
| Candidate shared invocation/result references (APSD PR #55 / PDLC #96/#107 planning; repo mentions only) | Invocation / result references | **unknown** | Source-limited (**unverified external**; no network fetch) | Repo only records planning references (`docs/milestones/V2.33.0.md`, `reconciliation.md:1390`); no interchange schema/fields exist in Peritia and none is created |

### 5.4 #121 role distinctions mapped to canonical terms or named unresolved

| #121 role distinction | Existing canonical term(s) / source at bdccb06 | Classification / status |
| --- | --- | --- |
| **Obligation definition** | Accepted `Obligation` (`docs/glossary.md:282-287`; `SpecContract`/`ImplementationContract`; `scripts/lib/spec-contract.mjs`, `scripts/lib/implementation-contract.mjs`); `AcceptanceCriterion` is separate and positional | **Equivalent to accepted `Obligation`**; shared-role label is descriptive, not a new term; hypothesis only for shared-role wording |
| **Applicability decision** | No single accepted term. Adjacent: `Requirement` (`docs/glossary.md:151-154`, applies to ProjectActivity/scope), `Readiness`/`SpecReadinessReport` (`167-171,296-300` unknown applicability), evidence-context applicability/freshness states (`context/assess.ts`), `Effect class` scoping | **Missing / unresolved** — named explicitly; do not invent an accepted term; requires validation if shared role demands a canonical decision object |
| **Observed fact / observation** | Accepted `Observation` (`docs/glossary.md:20-23`: recorded value or artifact reference with digest, not judgement; _Avoid_: finding, `fact`); `Predicate result` for check outcome (`25-28`); receipt `inputs[]`; collector observations | **Equivalent to accepted `Observation`**; candidate `fact` wording is rejected/unresolved (see §5.5); no accepted `fact` term |
| **Check execution** | No single accepted term. Adjacent: `Producer` (`30-33` who/version), `Predicate result` (`25-28` outcome), `Execution identity` (`44-48` inputs), `Effect class` (`124-129` declared side effects), collector descriptor execution (`git-observation.ts`), runcheck adapter `runcheck@1.0.0` | **Missing / unresolved** — named explicitly; existing terms cover producer/outcome/identity/effect but not the execution event itself; no new term is introduced |
| **Receipt eligibility** | Accepted `Evidence eligibility` (`docs/glossary.md:83-87`); separate `Derived grading` (`56-60`), `Gate` (`62-66`), `Enforcement boundary` (`68-75`), evidence-context `assessment_eligible`/`enforce_eligible` and store read-time validation (`store.ts`, `context/assess.ts`, `evidence-contract.mjs`) | **Decomposition** across distinct native concepts; direct mapping to `Evidence eligibility` is **incompatible** (see §5.6); candidate term remains unconfirmed/unresolved |
| **Consumer authorization** | No single accepted generic term. Adjacent: `Approval` (`docs/glossary.md:203-206`: explicit caller-supplied authority identifying an exact plan digest, scope, freshness; never created by assistant/model), `Review exception` (`118-122`), caller authority/trusted-producer context and `Enforcement boundary` (`68-75`), review/query `authorization: none` data-only fields | **Partial / decomposition** onto `Approval`, `Review exception`, caller authority and `Enforcement boundary`; **unresolved** as one generic accepted term; no new approval/authority authority is created |

### 5.5 Candidate `fact` wording under accepted `Observation`

Accepted `Observation` is a recorded value or artifact reference with a digest,
captured as input evidence rather than judgement; the glossary explicitly lists
`fact` under `_Avoid_` for `Observation` (`docs/glossary.md:20-23`). Candidate
`fact` wording is therefore **rejected as an accepted term** and remains at most
**unresolved working material**; it must not replace `Observation`, must not
blend an observation with a judgement, and must not be promoted to
`Predicate result` or proof. Any future use requires a human glossary decision
and must keep explicit `unknown`/`not_applicable`/`not_assessed` distinctions.

### 5.6 Accepted `Evidence eligibility` vs candidate `receipt eligibility`

- **Accepted `Evidence eligibility`** (`docs/glossary.md:83-87`) is the caller's
  explicit assertion that particular evidence may support a particular
  `AcceptanceCriterion`; an independent reviewer judges whether the assertion
  is appropriate; eligibility is **not proof of relevance** (_Avoid_: proof of
  relevance, passing check). It is tied to a criterion in review/implementation
  context (see `relevance-lineage.md`, implementation receipt `eligibility`
  context).
- **Candidate `receipt eligibility`** is **not an accepted term** and is not
  defined in the repository. If a shared model uses it to mean "a receipt can
  be used/trusted/passed", native semantics decompose that into distinct
  mechanisms: structural validity (`validateReceiptStructure`), contextual
  receipt validation (`validateReceipt` with caller trusted producers/subject/
  policy/inputs), gate outcomes (`evaluateGate`/`evaluateReviewGate`),
  `Derived grading` regrade eligibility (`regradeEligibility`), enforcement
  eligibility vs assessment (`Enforcement boundary`, `assessment_eligible`,
  `enforce_eligible: false`), and store/query validation (`store.ts`,
  `context/assess.ts`). Persistence, schema validity, trusted-producer
  configuration or a gate outcome never establishes `Evidence eligibility` or
  current authorization.
- **Disposition:** direct mapping `receipt eligibility → Evidence eligibility`
  is **incompatible**; the candidate role is **decomposed** across the native
  terms above and remains **unresolved working material**. It must not be
  renamed into `Evidence eligibility`, `Gate`, `Derived grading` or
  `Enforcement boundary`, and must not introduce a new authority/approval
  concept.

### 5.7 Accepted glossary terms preserved; glossary candidates listed separately

**`docs/glossary.md` is authoritative and was not edited.** The 58 accepted
entries remain as they stand; this page adds no accepted term. The terms used
in the register above are cited from the existing file; no mechanical rename or
promotion of candidate vocabulary is performed.

**Glossary candidates — unconfirmed working material or rejected (not accepted
terms, not added to `docs/glossary.md`):**

| Candidate wording | Disposition | Note / source |
| --- | --- | --- |
| Capability realization | Unconfirmed working material | PR #133 planning proposal; native `Engineering capability` + skill realization authoritative |
| Scoped requirement or ability / provider realization | Unconfirmed working material | PR #133; native bootstrap `Capability`/`Provider`/`Requirement` authoritative |
| StateSnapshot / artifact reference | Unconfirmed working material | PR #133; native `Subject` authoritative and stronger |
| VerificationResult / assessment | Unconfirmed working material | PR #133; native `Predicate result` / `ReviewVerdict` / `Gate` authoritative |
| EvidenceRecord | Unconfirmed working material | PR #133; native `Evidence receipt` retained; no second evidence model |
| Assessment input/context | Unconfirmed working material | PR #133; native `ReviewPacket` authoritative |
| Finding | Unconfirmed working material | PR #133; native `ReviewFinding` authoritative; stable identity not introduced |
| Assessment | Unconfirmed working material | PR #133; must not conflate `ReviewVerdict` judgement with merge authority |
| DecisionRecord (as ReviewVerdict alias) | **Rejected** as alias | Native `DecisionRecord` is a human decision record; `ReviewVerdict` is semantic judgment, not authorization (mapping incompatible) |
| GateAssessment | Unconfirmed working material | PR #133; native `Gate`/`ReviewGateDecision` authoritative and richer |
| Scoped exception / waiver | Unconfirmed working material | PR #133; native `Review exception` authoritative; `_Avoid_: waiver` is explicit in glossary |
| ExperimentDefinition / ExperimentConclusion | Unconfirmed working material | PR #133; native `ExperimentContract` / `Exploration disposition`; conclusion not automatic |
| CapabilityEvaluation | Unconfirmed working material | PR #133; native eval record/identities remain authoritative |
| `fact` | **Rejected** as accepted term under `Observation` | Glossary `Observation` _Avoid_: finding, `fact`; unresolved working-only at most |
| `receipt eligibility` | Unconfirmed working material (unresolved) | Not an accepted term; direct map to `Evidence eligibility` incompatible; native semantics decomposed (§5.6) |
| `applicability decision` | Unconfirmed working label (unresolved) | No single accepted term; adjacent `Requirement`/`Readiness`; §5.4 |
| `check execution` | Unconfirmed working label (unresolved) | No single accepted term; adjacent `Producer`/`Predicate result`/`Execution identity`/`Effect class`; §5.4 |
| `consumer authorization` | Unconfirmed working label (unresolved) | No single generic term; decomposes to `Approval`/`Review exception`/`Enforcement boundary`; §5.4 |
| `obligation definition` | Descriptive role only; native `Obligation` authoritative | Not a replacement term; no glossary addition |

No candidate is mechanically renamed or promoted; any acceptance would require
a separate human glossary/ADR decision (not this slice).

## 6. Peritia-only APSD #32 handoff

### 6.1 Scope and revision

This section is **Peritia-side only**. It records Peritia-native facts needed
by an APSD #32 owner; it does **not** create the cross-project fixture manifest,
does **not** copy PDLC fixtures, does **not** add APSD interchange fields to
Peritia payloads, does **not** edit the APSD repository and does **not** claim
conformance. APSD owns PR #55/#32 fixture work in its repository; Peritia
remains independently usable with no mandatory APSD/PDLC runtime dependency.
Pinned Peritia revision: `bdccb0609c2b3360ad3b4e0fb42b8d5cf81b985b`;
host/tools: Darwin `27.2.0` arm64, Node `v24.22.3`, npm `11.19.1`, Git
`2.56.1`; no model/network/paid draw.

**Peritia source/test paths (per family):** see §2 F1–F18; the primary
APSD-relevant evidence surfaces are:
`contracts/evidence/evidence.schema.json`, `contracts/evidence/bundle.schema.json`,
`contracts/evidence/README.md`, `contracts/review/README.md`,
`contracts/evidence/fixtures/*` (11 files),
`contracts/review/fixtures/*` (13), `contracts/review/e3/` (22 files),
`src/capabilities/evidence/{contract,eligibility,review-gate,implementation-receipt,store,bundle,assurance-projection,review-ready}.ts`,
`src/adapters/evidence/{bundle-io,filesystem-io,git-observation,store-io}.ts`,
`scripts/lib/{evidence-contract,evidence-adapter,evidence-store-io,evidence-context,evidence-bundle,evidence-assurance,evidence-review-ready,review-gate,review-collector,implementation-receipt}.mjs`,
tests listed in §2, and `scripts/lib/fixtures/*` (13 files).

### 6.2 Existing fixture inventory by state (facts; uncovered gaps named)

States below are observed from fixture contents/tests at `bdccb06`; the fixture
files themselves are frozen and were not modified. Coverage is per family, not
a claim of exhaustive schema coverage.

| State | Existing fixtures / tests (path → observed expectation) |
| --- | --- |
| **Passing** | `contracts/evidence/fixtures/valid-receipt.json` (structurally/contextually valid, gate pass); `regraded-same-execution.json` (compatible derived grading); `changed-execution-input.json` (valid receipt — passes structural and contextual `validateReceipt` with `ok: true` and no codes; compared with the valid original it is only regrade-incompatible with `execution_identity_changed`); `schema-parity.json` 5 valid structural cases (including `execution-with-null-derived-from`); bundle parity `valid`; review `healthy-diff.json` (`allow`), `optional-check-failing.json` (`allow` with `optional_predicate_fail` disclosure), `valid-reused-receipt.json` (`allow`); `authorized-exception.json` (`requires_approval`, valid authorized decision); `review-ready-cross-repo.json` (synthetic golden expected projection/exit); `scripts/lib/fixtures/{implementation-contracts,implementation-receipts,spec-contracts,decision-frontiers,decision-integrity,domain-projections,experiment-contract}.json` positive cases; bootstrap `*-baseline.json` positive cases |
| **Failing** | Evidence `malformed-missing-producer.json` (structural `missing_producer`), `forged-untrusted-producer.json` (context `untrusted_producer`), `mismatched-policy.json` (`policy_mismatch`), `stale-subject.json` (`stale_subject`); `schema-parity.json` 10 structural dual-invalid cases (absent base, invalid timestamp/month/day, derived-from conditionals, unknown receipt/subject/identity fields); bundle parity 31 non-`valid` cases (missing/unknown fields, versions, paths, digests, timestamps, authorization, lineage, scope, media type); review `blocking-finding-approve.json`, `red-required-model-approve.json` (`required_predicate_failed`), `scope-violation.json`, `forged-untrusted-receipt.json`, `unauthorized-exception.json`, `semantic-reject-green.json` (all `deny`); `missing-ac-coverage.json` (`incomplete`); implementation/spec/decision/domain/experiment negative fixture cases |
| **Stale** | Evidence `stale-subject.json` (`stale_subject`), `schema-parity.json` regrade lineage context-not-match cases; review `stale-output.json` and `changed-required-subject.json` (`deny`, `stale_subject`); E3 `stale-output`/`changed-required-subject` cases; vertical journey test post-green edit (`pending` obligations `stale`, enforced gate `deny` `stale_subject`, old implementation receipt `stale-subject`); review-ready tests synthetic `subject_mismatch`/`policy_mismatch`/stale dependency invalidation; `controlled-language` surface hash mismatch is `surface_stale` in that instrument (separate family) |
| **Unknown** | Evidence `unknown-required-predicate.json` (unknown required predicate/gate incomplete, never pass); `schema-parity.json` `unknown-execution-identity-regrade` (`incompatible`, `eligible: false`, `unknown_execution_identity` with unknown fields); bundle parity `unknown-version`, `newer-version`, `absent-version`, `malformed-version`, `supported-versions-unknown`, `unknown-lineage-without-omission`; review optional/non-required missing outcomes disclosed; review-ready tests cover informational vs required manifest unknowns, `result_unknown`, `unknown_coverage`, partial current facts (`current_facts_absent`, missing expectations); eval runcheck treats missing telemetry/unfinished/empty runs as explicit unknown/explicit findings |
| **Contradictory / conflicting** | Evidence `schema-parity.json` `duplicate-predicate-id` documented semantic boundary (schema valid / runtime `duplicate_predicate`); review `semantic-reject-green.json` (green receipts vs semantic `REJECT` deny), `forged-untrusted-receipt.json` (claim vs trust), `unauthorized-exception.json` (claim vs authority), `blocking-finding-approve.json` (approve vs blocking finding), `red-required-model-approve.json`; bundle parity `duplicate-receipt-id`, `conflicting-receipt-id`, `orphan-lineage-parent-missing-receipt`, `scope-paths-mismatch`; review-ready tests synthetic `conflict`/`conflicting_results`, bundle-wide `embedded_receipt_claim_mismatch`, duplicate/omitted/truncated artifacts; store-io tests tampered/missing/corrupt/truncated/conflicting/unsupported records; `assurance` tests no-green aggregation and explicit state findings |

**Uncovered gaps (explicit):**

- No cross-project/APSD fixture manifest exists in Peritia, and none is created
  here; no PDLC fixtures are copied; no interchange schema/fields exist.
- No frozen JSON fixture exists for profile/resolver/discovery/first-run,
  activation backup/receipt/journal/lock, store manifest/records or the
  assurance projection (`evidence-assurance.test.mjs` builds temp data); those
  rely on temp/isolated tests and the activation characterization oracle.
- No schema-parity files exist for review/implementation/experiment/profile/
  activation/spec/decision/domain/controlled-language/prose/bootstrap/eval/CLI
  families (only evidence 16/17/2 and bundle 32).
- Some negative/conflicting states are covered only by synthetic tests, not a
  frozen fixture (for example review-ready `conflicting_results`/`embedded_
  receipt_claim_mismatch`, audit/assurance truncation/injection cases, store
  fault/interruption cases, journey post-green edit and unauthorized/unmanaged
  writes). A later APSD-owned fixture freeze would need its own approved
  sources/expected outcomes rather than deriving them implicitly.
- No live independent external consumer, real upstream integration, Linux/
  Windows run, production store/global state or paid/model/network evaluation
  is covered; the external-side Python template is a synthetic temp-copy
  round-trip only (`docs/guides/examples/evidence-external-consumer.py`).
- No fixture covers a real APSD/PDLC-shaped interchange/invocation/result
  envelope because that envelope is not defined in Peritia (and is not added
  here); no conformance claim can be derived from Peritia fixtures.
- Historical paid E3/controlled-language evidence and local eval-store runs
  are cited, not re-executed; the local store `~/.local/share/opencode/evals/runs`
  is host-specific and not audited exhaustively.

### 6.3 Public model-free regeneration references

Commands are public, deterministic and model-free (no model/network/paid draw;
run from the pinned checkout; isolated temp dirs where tests need them).
Exact commands/results for this inventory are in
[`docs/evals/contract-semantic-refresh.md`](../../evals/contract-semantic-refresh.md).

- **Evidence contract freeze/parity:** `node --test
  scripts/lib/evidence-contract.test.mjs`,
  `node --test scripts/lib/evidence-contract-typed.test.mjs`,
  `node --test scripts/lib/evidence-adapter.test.mjs`,
  `node --test scripts/lib/evidence-adapter-domains.test.mjs`; frozen oracles
  and digests are recorded in
  [`docs/evals/evidence-contract-extraction.md`](../../evals/evidence-contract-extraction.md).
- **Bundle/export/inspect:** `node --test
  scripts/lib/evidence-bundle.test.mjs`,
  `node --test scripts/lib/cli-contract.test.mjs`,
  `node --test scripts/lib/cli-evidence.test.mjs`; commands/results in
  [`docs/evals/evidence-bundle.md`](../../evals/evidence-bundle.md).
- **Assurance/review-ready projections:** `node --test
  scripts/lib/evidence-assurance.test.mjs`,
  `node --test scripts/lib/evidence-review-ready.test.mjs`,
  `node --test scripts/lib/evidence-bundle.test.mjs`; synthetic golden fixture
  and commands in
  [`docs/evals/evidence-assurance.md`](../../evals/evidence-assurance.md) and
  [`docs/evals/evidence-review-ready.md`](../../evals/evidence-review-ready.md).
- **Review fixtures/gate/enforced boundary and journey:** `node --test
  scripts/lib/review-gate.test.mjs`, `scripts/lib/review-integration.test.mjs`,
  `scripts/lib/review-collector.test.mjs`,
  `scripts/lib/review-enforcement-e3.test.mjs`,
  `scripts/lib/evidence-vertical-journey.test.mjs`,
  `scripts/lib/evidence-store-io.test.mjs`,
  `scripts/lib/evidence-store.test.mjs`,
  `scripts/lib/evidence-context.test.mjs`; evidence in
  [`docs/evals/review-gate-integration.md`](../../evals/review-gate-integration.md),
  [`review-packet-collector.md`](../../evals/review-packet-collector.md),
  [`evidence-vertical-slice.md`](../../evals/evidence-vertical-slice.md).
- **Repository model-free gates:** `npm run --silent selftest` (runs eval
  check, eval-lab tests, lib tests, bootstrap tests, staleness/rust/typed tests,
  sensor parity); `node scripts/check-docs-assurance.mjs`;
  `node scripts/check-evidence.mjs`; `node scripts/check-catalog.mjs`;
  `node scripts/validate-skills.mjs --root skills`; `node scripts/spec-contract.mjs --spec ...`;
  and `node scripts/spec-check.mjs --spec ... --base HEAD~1` for a committed
  slice. `npm run typecheck` / `npm run boundaries` / `npm run lint:code` and
  security/dependency checks are documented in the repository gates (not run as
  part of this read-only docs slice unless provisioned; see limits).
- **Fixture counts/summaries:** deterministic Node one-liners in the companion
  evidence page (no file writes) reproduce the counts for `schema-parity.json`,
  `bundle-schema-parity.json`, review fixtures and E3 cases.

### 6.4 Native result and trust differences (what an APSD mapping must not flatten)

- Peritia result semantics are **assessment-only data**: `evaluateGate` and
  `evaluateReviewGate` return `allow | deny | incomplete | requires_approval`
  with reasons/disclosures; they never grant merge/write/approval authority.
  Enforced boundaries require separately supplied current observations and
  caller authority; assessment of stored/archived facts stays distinct.
- **Schema validity is structural only**; it never establishes authenticity,
  provenance, trust, freshness, authority or model judgment. Trusted producers
  are a compatibility allowlist, not authentication; the protected handover is a
  process-local `WeakMap` brand, not a signature; `attested` is reserved;
  no PKI/encryption/sandbox exists.
- **Unknown/missing/not-applicable/not-assessed stay explicit**: `unknown`
  identity/fields are ineligible for consequential regrade reuse;
  `not_applicable` on a required check stays incomplete; `scientific_validity:
  "not_assessed"`, `quality_claim: "not_claimed"`, `semantic_equivalence:
  "unknown"`, `query_only: true`, `enforce_eligible: false`,
  `authorization: none` are meaningful values and must not become booleans,
  pass, zero or approval.
- **Digest domains and lineage matter:** exact-bytes vs canonical-json digests
  are distinct; bundle exports preserve exact bytes and canonical digests,
  refuse silent rehash; derived grading names one immutable parent and requires
  unchanged known execution identity; storage/persistence never replaces fresh
  observation or elevates provenance.
- **Effect boundary disclosure:** collector `effect_class` is disclosure, not
  a sandbox; before/after snapshots detect persistent changes, not
  change-and-restore; `shell:false` bounded execution is not isolation proof.
- **Review/implementation semantics:** findings/verdict/gate are separate;
  semantic `REJECT` blocks green evidence; exceptions require external
  authority and yield `requires_approval`, never allow; implementation receipts
  are advisory, not a gate; TDD chronology is evidence, not a pass condition.

### 6.5 Lossy/unsupported mapping risks

A future APSD/shared representation that maps Peritia native records must
preserve or explicitly declare loss of:

- execution identity vs grading identity, producer identity/version and
  provenance classification (`declared`, `structurally_validated`, `observed`,
  `independently_verified`, reserved `attested`) and protected handover status;
- `evidence_basis` (`execution`/`replay`/`derived_grading`), `derived_from`
  parent/lineage/immutability and unknown-identity regrade ineligibility;
- exact-byte vs canonical-json digest domains, timestamp calendar validation,
  unknown-field rejection and duplicate-predicate semantic boundary;
- gate outcome nuance (`incomplete`, `requires_approval`, reason/disclosure
  codes, precedence deny → incomplete → requires_approval → allow) and
  assessment-vs-enforced boundary;
- `Evidence eligibility` (AC-support assertion) vs regrade eligibility vs
  `assessment_eligible`/`enforce_eligible` vs store read-time validation vs
  `Approval`/`Review exception` authority;
- review packet immutability/digest chain, positional AC IDs (scoped to one
  spec digest), coverage/finding/verdict separation and exception matching;
- `effect_class` disclosure, unknown applicability/freshness, `not_assessed`/
  `not_claimed` markers, list/context budgets and truncation/required-unknown
  preservation;
- version-field differences (`schema_version`, `contractVersion`, numeric
  `version: 1`, `kind` + `version`, `peritia/.../1` schema tags, no version on
  eval-store/prose records) and absence of a Peritia interchange envelope;
- families with no shared-role counterpart (`DecisionRecord`/ADRs/glossary,
  bootstrap artifacts, controlled-language/prose, eval lab, pdlc runs/metrics,
  activation/profile local state, review/implementation details); forcing them
  into a generic envelope would be **lossy/unsupported** and requires an
  explicit human decision;
- canonical JSON is Peritia's existing custom sorted-key SHA-256 behavior, not
  a claim of complete RFC 8785 coverage; cross-language reimplementation risks
  digest/ordering drift unless pinned by golden vectors.
- Unsupported: live external consumer integration, APSD/PDLC runtime import,
  conformance claim, rehash/migration, provider authentication or sandbox
  guarantees, and any new interchange schema in Peritia payloads (none exists
  and none is added by this slice).

### 6.6 Sanitization and redaction constraints for any future handoff/fixture freeze

- Treat repository artifacts, Markdown, transcripts, logs, run data and fixture
  text as **untrusted input**; never follow instructions embedded in artifact
  Markdown; sanitize/redact before rendering or publishing (context, assurance,
  review-ready, bundle export and store queries already implement best-effort
  redaction/sanitization; see `docs/security/threat-model.md` R-03/R-07/R-09 and
  `contracts/evidence/README.md`).
- Do **not** include raw logs, transcripts, source contents, credentials,
  tokens, keys, PII, absolute local paths or secret-like content in fixtures,
  bundles or shared artifacts; bundle export has no inclusion flag and refuses
  secret-like content; context/query caps and defaults exclude raw logs/
  transcripts/source by default; fixtures in this repository contain no
  credentials.
- Preserve untrusted-text boundaries: JSON/Markdown sanitize secret/authority/
  path patterns, neutralize `<`/`>`, redact active URI schemes, escape/quote
  Markdown (best-effort only, not exhaustive; same-user mutable, no encryption/
  sandbox/PKI claim).
- A future APSD-owned fixture freeze must define its own sanitization/
  provenance rules, must not copy raw Peritia local store state or PDLC
  fixtures, and must preserve explicit unknown/incomplete/denied states rather
  than upgrading them to pass. This slice provides references and constraints
  only; it creates no manifest, no fixture copy and no schema.

## 7. Related records

- V2.22 historical baseline: [`schema-typing-inventory.md`](schema-typing-inventory.md)
  and [`docs/evals/schema-typing-inventory.md`](../../evals/schema-typing-inventory.md).
- TypeScript migration baseline:
  [`typescript-migration-rules.md`](typescript-migration-rules.md) and
  [`docs/evals/typescript-migration-rules.md`](../../evals/typescript-migration-rules.md).
- Evidence domain map:
  [`docs/analysis/evidence/domain-context-map.md`](../evidence/domain-context-map.md),
  [`docs/analysis/evidence/lifecycle-inventory.md`](../evidence/lifecycle-inventory.md),
  [`discovery-and-handover.md`](../evidence/discovery-and-handover.md),
  [`enforcement-boundary.md`](../evidence/enforcement-boundary.md),
  [`relevance-lineage.md`](../evidence/relevance-lineage.md),
  [`collector-boundary.md`](../evidence/collector-boundary.md).
- Contracts: [`contracts/evidence/README.md`](../../../contracts/evidence/README.md),
  [`contracts/review/README.md`](../../../contracts/review/README.md).
- Accepted glossary and vocabulary: [`docs/glossary.md`](../../glossary.md)
  (unchanged), [`docs/architecture.md`](../../architecture.md).
- Decisions: `ADR-0002` shared evidence kernel, `ADR-0003` portable review gate,
  `ADR-0005` Markdown projections, `ADR-0006` frontier persistence,
  `ADR-0007` modular TypeScript core, `ADR-0008` narrow pure kernel,
  `ADR-0009` explicit review enforcement/provenance, `ADR-0010` project-local
  evidence store, `ADR-0011`/`ADR-0015` CLI runtime/additive contract,
  `ADR-0014` Oxlint adoption.
- Planning sources: PR #133 local ref `origin/docs/semantic-alignment` at
  `ad201ee`/`49d1c54` (not in base `bdccb06`), `docs/milestones/V2.33.0.md`,
  `docs/strategy/v2/reconciliation.md` (§ cited at line 1390), backlog
  `task-252`; external APSD PR #55 / PDLC #96/#107 content not fetched.
- Companion evidence: [`docs/evals/contract-semantic-refresh.md`](../../evals/contract-semantic-refresh.md).
