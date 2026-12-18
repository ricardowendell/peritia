# Evidence schema, TypeScript typing inventory and compatibility ownership

Status: **current-state inventory plus unadopted proposal** for `SPEC-0177`
(`V2.22.0`, #106 first bounded deliverable, required baseline for #108). This
document is read-only and model-free. It changes no code, schema, contract,
fixture, dependency, policy or historical artifact and adopts no tooling.

Companion evidence (commands, results, counts and limits):
[`docs/evals/schema-typing-inventory.md`](../../evals/schema-typing-inventory.md).
Measured at base commit `bdcd4d94f48ea33fec35a49951174871ba659ae9` on Node
`v24.22.3`.

This page has two clearly separated parts:

- **Part A — current-state facts.** What exists today, owned by which module,
  with which validator, fixture, trust boundary and compatibility constraint.
- **Part B — proposal (unadopted).** Target ownership, authoring/compatibility
  policy, before/after ownership map and the proposed activation pure/adapter
  decomposition. Nothing in Part B is implemented or authorized by this slice;
  #108 owns tooling comparison, #106 owns adoption/versioning and a human gate
  decides.

## Validation layers used in this inventory

The same four layers are separated across the repository (and torn apart is a
defect):

1. **Structural** — JSON shape, required/unknown fields, types, enums, formats
   and digest syntax. A formal JSON Schema or a pure structural validator may
   own this layer only; it grants no trust or authority.
2. **Cross-field semantic** — digest chains, duplicate ids, summary vs
   operations, referential/dependency integrity, conditional consistency and
   cross-document binding. Standard JSON Schema 2020-12 cannot express all of
   this (for example per-field uniqueness in an array), so pure runtime code
   owns it where needed.
3. **Contextual/trust** — caller-supplied observed facts, subject/policy/input
   binding, trusted-producer allowlist, protected handover provenance, human
   authority/provenance. Schema validity never establishes this layer.
4. **Policy/authority** — gate decisions, readiness, approval, exception
   waivers, promotion/merge authority. Validators and projections report from
   explicit inputs and never write state, flip statuses, infer approval or turn
   `unknown` into `pass`.

Owners below are capability owners in the sense of `docs/architecture.md`; a
`scripts/lib` path is the current physical owner, not a claim that it is the
final architecture location.

## Part A — current-state facts

### A1. EvidenceReceipt / shared evidence contract

- **Exact paths:** `contracts/evidence/evidence.schema.json`,
  `contracts/evidence/README.md`, `contracts/evidence/fixtures/` (9 JSON files:
  8 receipt fixtures plus `schema-parity.json`), `scripts/lib/evidence-contract.mjs`,
  `scripts/lib/evidence-adapter.mjs`, `scripts/lib/evidence-contract.test.mjs`,
  `scripts/lib/evidence-adapter.test.mjs`.
- **Version:** `schema_version: "1.0.0"`; schema `$id`
  `https://peritia.dev/contracts/evidence/1.0.0/evidence.schema.json`; adapter
  producer `runcheck@1.0.0`.
- **Runtime validator / owner:** `scripts/lib/evidence-contract.mjs`
  (`validateReceiptStructure`, `validateReceipt`, `evaluateGate`,
  `regradeEligibility`, `canonical`, `createReceiptHandover`,
  `classifyProducerProvenance`, `classifyReceiptProvenance`); shared evidence
  vocabulary owner (`ADR-0002`; future `src/kernel/evidence/` candidate per
  `ADR-0008`, not moved). Bound producer adapter: `scripts/lib/evidence-adapter.mjs`
  (`receiptForRunCheck`, `PRODUCER runcheck@1.0.0`, `TRUSTED_PRODUCERS`).
- **Formal schema / TS status:** **the only formal JSON Schema in the
  repository** (JSON Schema 2020-12, `$defs` for `Digest`, `Observation`,
  `PredicateResult`, `ExecutionIdentity`, `GradingIdentity`, `EvidenceReceipt`).
  No strict TypeScript type module; no runtime JSON Schema dependency; the test
  uses a small test-only schema reader for the standard keywords the contract
  uses.
- **Fixtures / golden vectors / evidence:** `valid-receipt.json`,
  `stale-subject.json`, `mismatched-policy.json`, `forged-untrusted-producer.json`,
  `malformed-missing-producer.json`, `unknown-required-predicate.json`,
  `changed-execution-input.json`, `regraded-same-execution.json`,
  `schema-parity.json` (16 differential cases, 17 canonical golden vectors,
  2 regrade cases); tests in `evidence-contract.test.mjs` (671 lines) and
  `evidence-adapter.test.mjs`; docs `docs/evals/evidence-lineage.md`,
  `evidence-enforcement.md`, `evidence-collector-hardening.md`,
  `cli-evidence-review.md`, `docs/analysis/evidence/relevance-lineage.md` and
  `enforcement-boundary.md`.
- **Effect / trust boundary:** pure module (no filesystem, network, clock,
  randomness, model). `trustedProducers` is compatibility trust configuration,
  not authentication; `createReceiptHandover` is a `WeakMap`-branded process-local
  trust object, not a signature; `attested` is reserved and unsupported. Schema
  validity never establishes authenticity, authority, model judgment or
  environment correctness. Unknown identity values stay explicit `"unknown"`
  and are ineligible for consequential regrade reuse.
- **Validation-layer separation:** structural = schema plus
  `validateReceiptStructure` (unknown fields, timestamps, base presence,
  `derived_from` conditionals, digest/enum/shape). Cross-field semantic =
  `duplicate_predicate` (documented standard-schema boundary: schema accepts
  duplicate ids structurally, runtime rejects) and digest/lineage progression in
  `regradeEligibility`. Contextual/trust = `validateReceipt` trusted-producer,
  subject/policy/input matching and provenance classification. Policy/authority
  = `evaluateGate` decisions/approval and regrade eligibility.
- **Consumers:** `scripts/check-eval-run.mjs` through
  `evidence-adapter.mjs`; `scripts/lib/review-gate.mjs` (embedded packet
  receipts, enforced handover); `scripts/lib/review-collector.mjs` (command
  receipts); `scripts/lib/implementation-receipt.mjs` (`validateReceipt`,
  `evaluateGate`); tests/evidence pages.
- **Compatibility / migration constraints:** schema version stays `1.0.0`
  pending #106; absent `subject.base` is rejected (explicit digest or `null`);
  historical fixtures with explicit unknown execution identity remain valid and
  readable but ineligible for consequential reuse; no silent rehash/rewrite;
  duplicate-predicate semantic boundary documented in the schema `$comment` and
  parity fixtures.
- **Known gaps:** duplicate predicate uniqueness is outside standard JSON
  Schema 2020-12; no TypeScript type; no runtime schema validation dependency
  (deliberate); schema covers only `EvidenceReceipt`, not review,
  implementation, experiment, profile, decision, bootstrap or eval families.

### A2. ReviewPacket / ReviewFindings / ReviewVerdict / ReviewGateDecision

- **Exact paths:** `scripts/lib/review-gate.mjs` (`validatePacket`,
  `validateFindings`, `validateVerdict`, `evaluateReviewGate`,
  `evaluateEnforcedReviewBoundary`, digest helpers), `scripts/lib/review-collector.mjs`
  (`collectReviewPacket`, `normalizeCheckDescriptors`, `reviewPolicyDigest`,
  `frameEntriesDigest`, `workingTreeDigest`, `diffFiles`, `reviewedSubjectDigest`,
  `resolveCommit`, `parseSpec`), `contracts/review/README.md`,
  `contracts/review/fixtures/*.json` (13 frozen fixtures),
  `contracts/review/e3/cases.json` (13 cases; 22 files under
  `contracts/review/e3/` including arms A/B and base snapshot),
  `scripts/review-packet.mjs`, `scripts/check-review-gate.mjs`,
  `scripts/lib/review-collector.test.mjs`, `scripts/lib/review-gate.test.mjs`,
  `scripts/lib/review-integration.test.mjs`,
  `scripts/lib/review-enforcement-e3.mjs`,
  `scripts/lib/review-enforcement-e3.test.mjs`,
  `scripts/run-review-enforcement-e3.mjs`; docs
  `docs/analysis/evidence/{enforcement-boundary,collector-boundary,relevance-lineage}.md`;
  docs/evals `review-gate-integration.md`, `review-packet-collector.md`,
  `evidence-enforcement.md`, `evidence-collector-hardening.md`,
  `review-enforcement-behavior.md`, `review-code-matrix.md`.
- **Version:** packet/findings/verdict `schema_version: "1.0.0"`; collector
  `COLLECTOR_VERSION = "1.0.0"`; E3 `cases.json` `schema_version: "1.0.0"`;
  gate decision/collection objects carry no separate schema version.
- **Runtime validator / owner:** `review-gate.mjs` pure validators and gate;
  `review-collector.mjs` read-only effect adapter (git/fs reads, caller-supplied
  command descriptors via `spawnSync(..., { shell: false })`, no writes/model/
  network); `review-enforcement-e3.mjs` frozen E3 corpus/budget/plan helpers.
  Owner: review capability (currently `scripts/lib`, not yet a `src/capabilities/`
  module).
- **Formal schema / TS status:** no JSON Schema, no TypeScript types; the
  contract is documented in `contracts/review/README.md` and enforced by JS
  validators. `validatePacket`/`validateFindings`/`validateVerdict` reject
  unknown fields and validate types/enums/digest syntax; enforced observation
  and caller-authority shapes are documented in
  `docs/analysis/evidence/` but not schema-versioned.
- **Fixtures / golden vectors / evidence:** 13 frozen fixtures under
  `contracts/review/fixtures/` with expected decision/reason/disclosure codes
  (expected decisions: 3 allow, 8 deny, 1 incomplete, 1 requires_approval);
  E3 13 scenarios × 2 arms × 2 repetitions = 52 frozen draws in
  `contracts/review/e3/cases.json` (each case carries a bundle of packet,
  findings, verdict and assessment-only `gateOptions`); model-free E1 replay
  evidence `docs/evals/review-gate-integration.md`; historical paid E3 evidence
  `docs/evals/review-enforcement-behavior.md` (not re-run here); pure tests
  `review-gate.test.mjs` (690 lines) and `review-integration.test.mjs` (511
  lines).
- **Effect / trust boundary:** pure assessment gate is effect-free and treats
  packet claims as claims; `review-collector.mjs` reads git/fs and runs
  caller-authorized descriptors but never writes source, never uses a shell and
  never installs/discovers commands implicitly; before/after snapshots are not a
  sandbox (change-and-restore undetected); `effect_class` is a declared
  classification, not a sandbox; `read_only` ignored writes fail closed to
  incomplete; enforced boundary requires separately supplied current
  observations, caller authority and protected receipt handover (process-local
  brand, no PKI/signature); packet/fixture `gateOptions` are assessment-only and
  `--input` is rejected under `--enforce`; assessment CLI exits 0/2, enforced
  exits 0 only allow, 1 deny/incomplete/requires_approval, 2 invalid/read/
  observation error.
- **Validation-layer separation:** structural = packet/findings/verdict
  validators (fields, enums, digests, timestamp, duplicate ids); cross-field
  semantic = packet/findings/verdict digest chain, AC coverage vs findings,
  scope diff check, criteria/finding relationship, summary/rollback checks,
  observed vs packet equality; contextual/trust = collector observation and
  observed subject/spec/policy/diff/checks/input closure, protected handover
  provenance, external exception authority, `now`; policy/authority =
  fail-closed `allow|deny|incomplete|requires_approval` decision, exception
  matching/waiver (still `requires_approval`), precedence deny → incomplete →
  requires_approval → allow.
- **Consumers:** `scripts/check-review-gate.mjs`, `scripts/review-packet.mjs`,
  `scripts/run-review-enforcement-e3.mjs`, `bin/peritia.mjs` (`review gate`,
  `review packet`), `review-code` skill references, docs/analysis.
- **Compatibility / migration constraints:** v1.0.0 frozen; 13 fixtures and
  `contracts/review/e3/` are historical/frozen and not rewritten; assessment
  behavior/exits preserved; collector packet `checks` schema unchanged while
  normalized descriptor bounds/effect class are recorded in policy digest,
  reasons and receipt inputs; enforced observations/authority are separate new
  inputs; legacy coverage entries without `evidence_refs` stay accepted with a
  disclosure; schema/version migration belongs to #106.
- **Known gaps:** no formal schema/type for packet/findings/verdict, enforced
  observations, collector collection result or gate decision; analysis
  documents are prose; E3 bundles are frozen JSON fixtures without a schema.

### A3. ImplementationContract, ImplementationReceipt and prompt/stage artifacts

- **Exact paths:** `scripts/lib/implementation-contract.mjs`,
  `scripts/lib/implementation-receipt.mjs`,
  `scripts/implementation-contract.mjs`, `scripts/implementation-receipt.mjs`,
  `scripts/lib/fixtures/implementation-contracts.json` (17 cases),
  `scripts/lib/fixtures/implementation-receipts.json` (56 cases),
  `scripts/lib/implementation-contract.test.mjs`,
  `scripts/lib/implementation-receipt.test.mjs`;
  prompt artifacts under `docs/prompts/*.prompt.md` (40 files): all 40 carry
  frontmatter `spec` and `spec_sha`, and 27 carry `contract_sha`; the 13
  historical prompts (SPEC-0001, 0003–0006, 0046–0051, 0100, 0102) predate the
  contract and have no `contract_sha`; source specs under
  `docs/specs/active/*.md` (63 files); staged eval cases under
  `evals/*/cases.md` (17 skill directories, 137 declared cases, 493 fixture
  files); evidence pages `docs/evals/implementation-contracts.md` and
  `implementation-receipts.md`.
- **Version:** contract/receipt `schema_version: "1.0.0"`; producers
  `implementation-contract@1.0.0` and `implementation-receipt@1.0.0`; prompt
  `contract_sha` is 64-hex canonical contract digest; prompt `spec_sha` is the
  raw spec digest.
- **Runtime validator / owner:** `projectImplementationContract` (alias
  `validateImplementationPrompt`), `stampContractSha`,
  `renderImplementationContract`; `projectImplementationReceipt` (alias
  `validateImplementationReceipt`), `renderImplementationReceipt`. Owner:
  implementation capability (currently `scripts/lib`; imports kernel
  `parseFrontmatter`, `evidence-contract.mjs` for `validateReceipt`/`evaluateGate`,
  and `implementation-receipt.mjs` imports the skill-local
  `bootstrap-operational.mjs::evaluateTestRun` and `tdd-signature.mjs`; the
  reverse skill import is explicit architecture debt in `ADR-0007`/`ADR-0008`).
- **Formal schema / TS status:** no JSON Schema, no TypeScript types; JS pure
  validators. Prompt frontmatter is parsed by the kernel parser; Markdown/REASONS
  remains authoritative (`ADR-0005`).
- **Fixtures / golden vectors / evidence:** 17 contract cases and 56 receipt
  cases in `scripts/lib/fixtures/`; tests `implementation-contract.test.mjs` and
  `implementation-receipt.test.mjs`; dogfooding/evidence pages above; staged
  eval cases include prompt/contract convention cases; controlled-language arms
  #01–#03/#08/#09 reference these surfaces (history in docs/evals pages).
- **Effect / trust boundary:** both validators are pure (no filesystem,
  network, clock, randomness, model or writes); CLIs are read-only and
  `--stamp` prints only. Receipt reuses evidence `validateReceipt`/`evaluateGate`,
  `evaluateTestRun`, and TDD chronology reader; context binding
  (`context.subject`, `policyDigest`, `inputs`, `oracle`, `eligibility`) is
  caller-supplied; human exception authority is required; semantic equivalence
  stays `unknown`, quality claim stays `not_claimed`; chronology is evidence,
  never a pass condition.
- **Validation-layer separation:** structural = receipt keys/types/enums/
  digests/timestamps; contract schema/producer/digests/items. Cross-field
  semantic = spec/prompt/contract/subject digest binding, exact changed files
  vs write targets/observed diff, read dependency snapshot digests, AC/OB
  disposition resolution, eligibility refs, exception scope/kinds, REASONS
  modality/classification/obligation conservation, contract digest stamping.
  Contextual/trust = caller-observed context, trusted evidence receipts/gate,
  observed run binding, human exception approval. Policy/authority = exception
  waiver limits (`documentation_only`/`spike` only waive missing Verification),
  advisory-only boundary; never a pdlc/review gate.
- **Consumers:** `write-implementation-prompt` and `implement-from-prompt` skill
  docs/references; `scripts/implementation-contract.mjs` and
  `scripts/implementation-receipt.mjs`; `bin/peritia.mjs` subcommands; pdlc
  prompt workflows (including this spec's prompt frontmatter); staged eval case
  declarations.
- **Compatibility / migration constraints:** v1.0.0 frozen; semantic
  equivalence always `unknown`; receipt fixtures expanded from 47 to 56 cases by
  SPEC-0174 with binding fields while preserving meaning; prompt/staged artifacts
  are historical/authoritative and not rewritten; prompt frontmatter is not
  uniform (27/40 have `contract_sha`; 13 historical prompts predate the contract
  and must not be backfilled); reverse import to skill helper is debt to remove
  when migrated; no schema/version bump here.
- **Known gaps:** no formal JSON Schema/TS type for contract, receipt, prompt
  frontmatter or staged case/fixture metadata; prompt frontmatter is
  heterogeneous (40/40 `spec`/`spec_sha`, only 27/40 `contract_sha`), so
  contract projection/validation cannot be assumed for every historical prompt;
  two canonical digest helper implementations; receipt relies on a skill-local
  evaluator (boundary debt).

### A4. ExperimentContract

- **Exact paths:** `src/capabilities/exploration/experiment-contract.ts`,
  `scripts/experiment-contract.mjs`,
  `scripts/lib/fixtures/experiment-contract.json` (13 cases),
  `scripts/lib/experiment-contract.test.mjs`,
  `docs/analysis/exploration/experiment-contract.md`,
  `docs/evals/experiment-contract.md`; related routing docs
  `docs/analysis/exploration/routing.md`, `disposition.md`.
- **Version:** `contract_version: "1.0.0"`; producer
  `experiment-contract@1.0.0`; validation result `schema_version: "1.0.0"`.
- **Runtime validator / owner:** pure strict TypeScript
  `validateExperimentContract`, `renderExperimentContract`, `canonical`,
  `sha256Digest` in `src/capabilities/exploration/experiment-contract.ts`
  (owner: exploration capability); thin read-only CLI
  `scripts/experiment-contract.mjs` (not a `peritia` subcommand).
- **Formal schema / TS status:** strict TypeScript module with exported result
  and finding types (`ValidationResult`, `Finding`, mode/outcome union types);
  **no formal JSON Schema** and no exported input contract interface (input is
  validated as `unknown`/`JsonObject`); fixtures JSON, not schema.
- **Fixtures / golden vectors / evidence:** 13 cases (valid supported/rejected/
  inconclusive/invalid/lightweight; malformed, stale, changed-oracle,
  unequal-inputs, post-hoc-threshold, missing-run, aborted-run, fabricated);
  tests include canonical digest determinism and source purity scans; evidence
  page records E0 structural-only comparison and `scientific_validity:
  "not_assessed"`.
- **Effect / trust boundary:** pure module (only `node:crypto`; no fs/process/
  network/clock/randomness/model); CLI read-only; caller supplies JSON and
  computed digests; verifier never executes commands, writes freeze files or
  accesses a model/store; recorded commands/artifacts are data; promotion
  requires explicit authority; no trust registry.
- **Validation-layer separation:** structural = contract fields/types/enums/
  required/unknown fields/digests; cross-field semantic = freeze digest
  recomputation, arm equality/`declared_differences`, amendment/post-hoc vs
  confirmatory rules, run/exit/observation/artifact/outcome consistency,
  duplicate ids, unknown-not-pass; contextual/trust = caller-supplied identity/
  environment/artifacts (no external verification); policy/authority =
  confirmatory claim rules, promotion authority field, `judgment_required` and
  `scientific_validity: not_assessed` honesty.
- **Consumers:** `scripts/experiment-contract.mjs`; docs/analysis routing and
  experiment briefs; not wired into the eval runner or `bin/peritia.mjs`; no
  store.
- **Compatibility / migration constraints:** portable optional v1 contract;
  Markdown brief remains authoritative; unknown fields rejected; E0 structural
  evidence only; historical experiment artifacts untouched; no new runner/store;
  #106 owns schema/type evolution.
- **Known gaps:** no JSON Schema, no exported strict input type, no formal
  golden-vector file (canonical determinism is tested in code), no shared
  canonical/digest primitive with other families.

### A5. CapabilityProfile v1, resolver observations/plan and activation backup/receipt

- **Exact paths:** `src/capabilities/profiles/model.ts` (`PROFILE_VERSION = 1`,
  `PROFILE_PATH = ".peritia/profile.json"`, `parseProfile`, profile/host/
  observation types), `src/capabilities/profiles/resolver.ts`
  (`resolveCapabilityProfile`, `applyCapabilityPlan`, `canonicalJson`, plan and
  resolution types), `builtins.ts`, `discovery.ts` (`discoverCapabilities`,
  list/show/doctor views), `first-run.ts` (`buildFirstRunProfile`, `projectDoctor`),
  `src/capabilities/profiles/activation.ts` (activation model, backup/receipt
  kinds and `ACTIVATION_SCHEMA_VERSION = "1.0.0"`), `scripts/lib/activation-io.mjs`
  (effect adapter), `scripts/capability-profile.mjs`,
  `scripts/capability-discovery.mjs`, `scripts/profile-init.mjs`,
  `scripts/project-doctor.mjs`, `scripts/activation-apply.mjs`,
  `scripts/activation-rollback.mjs`, `scripts/lib/activation.test.mjs`,
  `scripts/lib/profile-resolver.test.mjs`,
  `scripts/lib/capability-discovery.test.mjs`, `scripts/lib/first-run.test.mjs`,
  `scripts/lib/cli.test.mjs`; docs `docs/analysis/profiles/README.md`,
  `docs/analysis/profiles/activation.md`, `docs/analysis/activation/README.md`;
  docs/evals `capability-profiles.md`, `capability-discovery.md`,
  `activation-apply.md`, `first-run.md`, `activation-trials.md`.
- **Version:** profile `version: 1` (hard gate; any other value is
  `profile-version`); resolution/discovery/first-run result `version: 1`;
  activation backup/receipt `kind: "activation-backup"|"activation-receipt"` and
  `version: "1.0.0"`, state paths
  `.peritia/activation/{backup,receipt}.json`.
- **Runtime validator / owner:** strict TypeScript pure model/resolver/
  discovery/first-run/activation (`parseProfile`, `resolveCapabilityProfile`,
  `parseActivationBackup`, `parseActivationReceipt`,
  `evaluateActivationApply`, `planActivationRollback`,
  `managedTargetsFromPrior`, path safety helpers); effect adapter
  `scripts/lib/activation-io.mjs` (`readActivationObservation`,
  `runActivationApply`, `runActivationRollback`, `resolveCreatedAt`, atomic
  state writes/symlink ops, recovery). Owner: profiles capability.
- **Formal schema / TS status:** **strict TypeScript** types and runtime type
  guards for profile model, resolver plan/observation, discovery, first-run and
  activation artifacts; no formal JSON Schema; `scripts/lib/activation-io.mjs`
  (1400 lines) remains `.mjs` with no typed module boundary; profile output /
  discovery / first-run result shapes are typed in TS but not schema-versioned
  JSON Schema files.
- **Fixtures / golden vectors / evidence:** profile/activation tests use
  temporary projects, isolated `HOME`, inline facts and real indexed skills
  (`profile-resolver.test.mjs`, `activation.test.mjs` 17 tests, discovery/
  first-run tests); `skills/bootstrap-project-harness` fixtures are separate;
  evidence pages above; `docs/analysis/activation/trial-protocol.md`.
  No frozen JSON fixture file for profile/activation artifacts.
- **Effect / trust boundary:** pure TS modules have no fs/process/git/network/
  clock/randomness/model access (only `node:crypto` digests over caller data);
  `activation-io.mjs` is the explicit effect adapter and is the only activation
  code that reads/writes project files and symlinks; writes are limited to
  exact project-local native host roots (`.opencode/skills`, `.github/skills`,
  `.claude/skills`) and `.peritia/activation/{backup,receipt}.json`, with
  realpath/lstat containment, exclusive temp+rename, refusal of symlinked state/
  host components, unmanaged/conflict/unknown targets, global roots untouched;
  `readActivationObservation` is shared read-only with `capability-profile.mjs`
  so plan digests match authorized apply; apply requires explicit plan digest +
  `--yes`; rollback refuses drift; no shell/model/network.
- **Validation-layer separation:** structural = profile fields/version/unknown
  fields; activation backup/receipt fields, kinds, versions, preimage/postimage
  shapes, digest sealing; cross-field semantic = profile composition/cycles/
  pins/dependencies/plan action invariants; activation summary vs operations,
  postimage digest, backup/approval digest binding, ownership proof, idempotent
  repeat, rollback drift/state transitions; contextual/trust = caller-supplied
  observed state and prior receipt/backup managed ownership, safe paths/source
  availability, canonical project containment; policy/authority = explicit
  approval digest + yes, refusal of blocking/conflict/unknown/unmanaged,
  rollback refusal; resolver is plan-only and never grants authority; required
  gates survive disable/manual.
- **Consumers:** `bin/peritia.mjs` (`activation plan|apply|rollback`,
  `capability list|show|doctor`, `init`, `doctor`), `scripts/capability-profile.mjs`,
  `scripts/profile-init.mjs`, `scripts/project-doctor.mjs`, `scripts/activation-apply.mjs`,
  `scripts/activation-rollback.mjs`, skill docs, onboarding docs; future
  #70/#71 remain planned.
- **Compatibility / migration constraints:** profile v1 and activation schema
  `1.0.0` frozen; unknown profile fields error; activation backup/receipt latest
  transaction only; stale preimages/approval refuse; source paths affect plan
  digest; legacy scripts remain authoritative paths until wrapped; no installer/
  registry/global mutation; #106 inventory.
- **Known gaps:** no formal JSON Schema for profile/resolution/activation; no
  frozen JSON fixtures for those artifacts; `activation-io.mjs` mixes
  observation, state storage, execution and recovery in one untyped `.mjs`;
  `capability-profile.mjs` couples to activation-io observation; no per-artifact
  schema parity/golden vectors.

### A6. SpecContract / readiness

- **Exact paths:** `scripts/lib/spec-contract.mjs`,
  `scripts/spec-contract.mjs`, `scripts/lib/fixtures/spec-contracts.json`
  (11 cases), `scripts/lib/spec-contract.test.mjs`,
  `docs/evals/spec-contracts.md`; specs under `docs/specs/` and
  `docs/specs/active/` are authoritative inputs; skill docs
  `groom-backlog`/`find-blind-spots` references.
- **Version:** `SPEC_CONTRACT_SCHEMA_VERSION = "1.0.0"`,
  `READINESS_SCHEMA_VERSION = "1.0.0"`; producers `spec-contract@1.0.0` and
  `spec-readiness@1.0.0`; profile values `trivial|bug|feature|refactor|spike|
  data-migration` plus default `standard`; spec digest `sha256:<hex>`.
- **Runtime validator / owner:** `projectSpecContract`,
  `evaluateSpecReadiness`, `renderSpecContract`, `renderSpecReadiness`
  (pure; imports `canonical` from `evidence-contract.mjs` and kernel markdown
  parser); owner: spec/pipeline capability (currently `scripts/lib`).
- **Formal schema / TS status:** no JSON Schema, no TypeScript types; Markdown/
  frontmatter authoritative per `ADR-0005`; contract/readiness objects are
  produced in JS.
- **Fixtures / golden vectors / evidence:** 11 fixture cases covering ready
  feature, blocking question, cycle, unknown dependency, risk owner/scope,
  trivial, spike, data-migration, invalid profile; `spec-contract.test.mjs`
  (14 tests); docs/evals page and dogfooding over specs.
- **Effect / trust boundary:** pure; no filesystem/network/clock/randomness/
  model/writes; never changes spec status, never authorizes execution
  (`authorization: false`); reads caller-supplied spec text only; readiness is
  advisory; no trust registry.
- **Validation-layer separation:** structural = frontmatter parse, profile
  validity, field projection; cross-field semantic = AC/OB extraction and modal
  clause split, question dependency/cycle checks, risk owner/scope, `status:
  ready` vs findings (`status-ready-unmet`), contract digest; contextual/trust
  = none beyond caller-supplied text/snapshot (no verification of file state);
  policy/authority = readiness status findings, never authorizes and never
  writes status.
- **Consumers:** `scripts/implementation-contract.mjs` (reuses
  `projectSpecContract`), `scripts/spec-contract.mjs`, `bin/peritia.mjs spec
  contract`, `groom-backlog`/`find-blind-spots` docs, implementation receipt
  context.
- **Compatibility / migration constraints:** v1.0.0; Markdown/frontmatter
  authoritative; positional AC/OB IDs stable only for one raw spec digest;
  legacy unmarked Open Questions default fail-closed blocking; no sidecar JSON;
  historical specs not rewritten; #106 owns schema/type changes.
- **Known gaps:** no schema/TS; cross-module import of `canonical` from
  `evidence-contract.mjs` (shared primitive not yet kernel-owned); contract
  input contract only documented by code/README.

### A7. Decision families: DecisionRecord, glossary/ADR, DecisionFrontier, domain projection, decision contract, correction proposal, replay

- **Exact paths:**
  - `scripts/lib/decision-integrity.mjs` (`validateDecisionRecord`,
    `validateGlossaryTerm`, `parseGlossary`, `validateGlossaryDocument`,
    `planAdrRecording`, ADR render/status helpers), `scripts/adr-transaction.mjs`
    (`recordAdr`); fixtures `scripts/lib/fixtures/decision-integrity.json`
    (20 decision cases, 9 glossary-term cases, 7 glossary-document cases);
    `docs/decisions/*` (ADR markdown + index), `docs/glossary.md`; tests
    `scripts/lib/decision-integrity.test.mjs`; docs/evals `decision-integrity.md`.
  - `scripts/lib/decision-frontier.mjs` (`validateDecisionFrontier`,
    `projectUnresolvedQuestions`, `applyFrontierToReadiness`,
    `shouldPersistFrontier`, `renderDecisionFrontier`); fixtures
    `scripts/lib/fixtures/decision-frontiers.json` (25 validation, 4 projection,
    6 readiness); tests `decision-frontier.test.mjs`; docs/evals
    `decision-frontier.md`; `scripts/decision-frontier.mjs`.
  - `scripts/lib/domain-projection.mjs` (`validateDomainItem`,
    `parseDomainMarkdown`, `validateDomainMarkdown`, `projectGlossaryTerms`,
    `renderDomainProjection`); fixtures `scripts/lib/fixtures/domain-projections.json`
    (11 item, 17 domain, 5 glossary cases); tests `domain-projection.test.mjs`;
    docs/evals `domain-projection.md`; `scripts/domain-projection.mjs`.
  - `scripts/lib/decision-contract.mjs` (`CONTRACT_VERSION = "1.0.0"`,
    `validateQuestion`, `validateAnswer`, `validatePair`, `decide`,
    `questionFor`, `questionDigest`), `scripts/lib/decision-replay.mjs`
    (`REPLAY_ENABLED = false`, `replay`, `answerFrom`, `transportReason`),
    `scripts/lib/correction-proposal.mjs` (`CONTRACT_VERSION = "1.0.0"`,
    `validateProposal`, `validateProposals`, `proposeFor`, `analyze`);
    frozen corpora `docs/analysis/semantic-decisions/` (80 cases + 80 contexts,
    161 corpus files; extension 12 cases/31 files; replay 8 payload shapes/8
    files; extension replay 6 files), `docs/analysis/correction-learning/`
    (60 cases across 6 class files, 7 corpus files); checkers
    `scripts/check-decision-corpus.mjs`, `scripts/check-decision-replay.mjs`,
    `scripts/check-correction-corpus.mjs`; tests `decision-contract.test.mjs`,
    `decision-replay.test.mjs`, `correction-proposal.test.mjs`; docs/evals
    `semantic-decisions.md`, `semantic-decisions-extension.md`,
    `semantic-decisions-replay.md`, `correction-learning.md`.
- **Version:** validator schema/producer constants are `"1.0.0"` for
  `decision-integrity`, `decision-frontier` and `domain-projection`.
  `validateDecisionFrontier` emits normalized `schema_version`/`producer` in
  its frontier; `domain-projection` emits `schema_version`/`producer` in both
  `validateDomainMarkdown` and `projectGlossaryTerms` projections (while
  `validateDomainItem` returns a normalized item without those fields);
  `decision-integrity` normalized DecisionRecord/glossary-term outputs omit
  `schema_version`/`producer` (the validator constant identifies them).
  Decision contract/correction proposal `contractVersion "1.0.0"`; corpus
  manifests `contractVersion`/`corpusVersion "1.0.0"`; replay manifest
  `version` and `contractVersion "1.0.0"`.
- **Runtime validator / owner:** pure JS modules (`decision-integrity.mjs`,
  `decision-frontier.mjs`, `domain-projection.mjs`, `decision-contract.mjs`,
  `correction-proposal.mjs`, `decision-replay.mjs`); `adr-transaction.mjs` is
  the explicit apply/rollback effect helper (dry-run default, atomic writes
  with rollback); owner: decisions/domain/semantic-decision capabilities
  (currently `scripts/lib`). `domain-projection` reuses `decision-integrity`
  glossary parser; frontier imports `canonical` from `evidence-contract`.
- **Formal schema / TS status:** no JSON Schema, no TypeScript types; frozen
  corpora are JSON/Markdown plus JS validators; record/question/answer/proposal
  shapes are specified in README/evidence prose and enforced by runtime code.
- **Fixtures / golden vectors / evidence:** counts above; corpus tree hashes
  (`1aa45718…` semantic decisions 161 files; `67d261be…` correction 7 files;
  `38fc684e…` extension 31 files; replay `63c1ae38…` 8 files; extension replay
  `3189738c…` 6 files); model-free rules baselines and replay tests; of no paid
  draws; docs/evals pages above; repo glossary validated as 43 accepted terms
  in SPEC-0146 evidence (historical count, not re-computed here).
- **Effect / trust boundary:** validators/projections/replay are pure (replay
  disabled by default; `adr-transaction --apply` is explicit effect/write with
  rollback; other CLIs read-only except its apply path); human authority
  required for DecisionRecord/glossary/ADR and resolved/deferred/accepted-risk
  frontier nodes; candidates/hypotheses/unconfirmed items never become accepted
  or projected; no model/network calls; semantic decisions/correction rules arm
  is deterministic offline provenance `rules-only`; replay copies recorded body
  as data and never parses free text into selection/rationale.
- **Validation-layer separation:** structural = field/type/enum/ID/digest
  validation, ADR filename/date/supersedes, domain section shapes; cross-field
  semantic = glossary duplicate/meaning/provenance, question dependency/cycles,
  frontier persistence justification/blocker support/readiness copy, domain
  provenance/confirmed/consumer/duplicate, question/answer/proposal digest and
  candidate/source/evaluation/target/promotion rules, corpus freeze hashes;
  contextual/trust = human authority/confirmed_by/source/provider provenance
  checks, corpus hash and frozen manifest matching, replay question/answer
  binding; policy/authority = accepted-only, no auto-promotion (`promotion:
  "none"`), readiness `authorization:false`, ADR dry-run/apply authority,
  disposition/status rules.
- **Consumers:** `scripts/check-decision-corpus.mjs`,
  `scripts/check-decision-replay.mjs`, `scripts/check-correction-corpus.mjs`,
  `scripts/spec-contract`/`decision-frontier`/`domain-projection`/`adr-transaction`
  CLIs, `bin/peritia.mjs spec frontier|spec project`, `groom-backlog`,
  `record-decision`, `find-blind-spots` docs, docs/evals.
- **Compatibility / migration constraints:** contract/corpus versions `1.0.0`
  frozen; historical corpora/replay hashes unchanged; no model/paid run; no
  rewriting of accepted glossary/ADRs/specs; decision/correction contracts use
  `contractVersion` (camelCase) unlike `schema_version` families, a naming split
  that migration must preserve or explicitly map; #106 owns schema migration.
- **Known gaps:** no formal schemas/TS types; `decision-integrity` normalized
  DecisionRecord/glossary-term outputs (and `validateDomainItem`'s normalized
  item) omit `schema_version`/`producer` while frontier and domain projections
  include them, so envelope/version fields are not uniform across the family;
  snake_case vs camelCase version field inconsistency; corpus JSON shapes are
  validated by JS only; `adr-transaction` writes Markdown without a formal ADR
  schema; duplicate digest helpers.

### A8. Controlled-language records and prose obligations

- **Exact paths:** `docs/analysis/controlled-language/README.md`,
  `profile-v1.md`, `cases.md`, `arms/*.json` (12 case records),
  `docs/analysis/prose-corpus/README.md` + 25 fixture directories (125 files),
  `scripts/lib/prose.mjs`, `scripts/lib/controlled-language.mjs`,
  `scripts/lib/controlled-language-screen.mjs`, `scripts/check-prose.mjs`,
  `scripts/check-controlled-language.mjs`,
  `scripts/run-controlled-language-screen.mjs`,
  `scripts/lib/prose.test.mjs`, `scripts/lib/controlled-language.test.mjs`,
  `scripts/lib/controlled-language-screen.test.mjs`; evidence
  `docs/evals/prose-safety.md`, `docs/evals/controlled-language.md`,
  `docs/evals/controlled-language-screen.json`.
- **Version:** no `schema_version` field on case/prose records; records carry
  `case` id, `sourceSha256` (64-hex), corpus `treeHash`, and the screen JSON
  carries `screen: "controlled-language"`, `spec`, `model`, `repeat`, `cap`,
  `corpusHash`, `budget`, `draws`, `cells`, `decision`; profile v1 is a frozen
  rule document without a version number.
- **Runtime validator / owner:** `prose.mjs` (`validateRecords`,
  `compareFixture`, `findConflicts`, rules/provenance);
  `controlled-language.mjs` imports `compareFixture` from `prose.mjs` and owns
  (`validateCase`, `profileFindings`, `missingLiterals`, `surfaceLiterals`,
  `stageArm`, `countFindings`); `controlled-language-screen.mjs`
  (`parseBudgetApproval`, `gateScreen`, `planScreen`, `cellFromRun`,
  `summarizeArm`, `cutAgainst`, `decide`, `aggregate`). Owner: language
  evaluation instrument (currently `scripts/lib`; `controlled-language.mjs`
  has fs/staging effects, `prose.mjs` is pure).
- **Formal schema / TS status:** no formal schema and no TypeScript types;
  case/obligation shapes are documented in analysis READMEs and enforced by
  JS validators; screen state JSON shape is defined by code/aggregation.
- **Fixtures / golden vectors / evidence:** 12 controlled-language case records
  (four arms A/B/C/D, 4 surface kinds), 25 prose fixtures (4 positive, 4 benign,
  8 mutations, 9 adversarial), frozen corpus hashes and screen result JSON
  (`docs/evals/controlled-language-screen.json`: 48-cell cap, 75 draws, 57 with
  result at measurement time), model-free validators/staging tests; historical
  paid screen evidence is published and not re-run here.
- **Effect / trust boundary:** prose/controlled-language validators read caller
  text/corpus; staging writes only temporary copies outside the repository;
  screen runner is budget-gated paid/model path (dry-run is model-free) and
  checks budget approval from the evidence page; checkers are read-only/offline
  and deterministic; no trust registry; source hash/surface stale check binds
  record to source; no authority claim.
- **Validation-layer separation:** structural = record/case shape, closed
  modalities/surface kinds, SHA-256 format, obligation fields, section parsing;
  cross-field semantic = obligation comparison, literal preservation, profile v1
  mechanical rules, D text equals C and fixed contracts path, corpus hash,
  budget/arms/decision thresholds, stage copy equality; contextual/trust =
  `sourceSha256` vs current surface, frozen corpus hash/budget approval record,
  model/arm provenance; policy/authority = screen budget gate, decision/wave/
  keep/reject thresholds, no promotion automatically; checkers never write.
- **Consumers:** `scripts/check-prose.mjs`,
  `scripts/check-controlled-language.mjs`,
  `scripts/run-controlled-language-screen.mjs`, tests, docs/evals pages and
  controlled-language arms referenced by skill evidence pages; not runtime
  skills or CI gates.
- **Compatibility / migration constraints:** frozen corpora and historical
  screen results are not rewritten; arm #10/other specs refresh source hash and
  preserve prior obligations while historical screen hash stays cited; no
  schema_version on records (future schema must introduce version without
  breaking hashes); #106 inventory.
- **Known gaps:** no formal schema/TS; no explicit record version field; screen
  state/result JSON shape only in code; effectful staging in a `scripts/lib`
  module; no shared schema with prose obligations.

### A9. Bootstrap observation / plan / readiness / apply / operational artifacts

- **Exact paths:** `skills/bootstrap-project-harness/scripts/harness-state.mjs`
  (`observe`, `OBSERVATION_SCHEMA_VERSION`, `OBSERVER`, legacy `stateOf`),
  `bootstrap-readiness.mjs` (`normalizeProfile`, `assessReadiness`,
  `renderReadinessReport`, `READINESS_SCHEMA_VERSION`,
  `PROFILE_SCHEMA_VERSION`, producer),
  `bootstrap-plan.mjs` (`planBootstrap`, `renderBootstrapPlan`,
  `PLAN_SCHEMA_VERSION`, `KNOWLEDGE_SCHEMA_VERSION`, `PLANNER`),
  `bootstrap-apply.mjs`
  (`prepareApply`, `applyBootstrapPlan`, `APPLY_SCHEMA_VERSION`,
  `APPROVAL_SCHEMA_VERSION`, `RECEIPT_SCHEMA_VERSION`, `APPLIER`),
  `bootstrap-operational.mjs` (`evaluateTestRun`, knowledge/fitness/invariant/
  advisory helpers, `OPERATIONAL_SCHEMA_VERSION`, producer),
  `bootstrap-rust.mjs` (`detectRustProject`, `planRustBootstrap`,
  `RUST_SCHEMA_VERSION`, `RUST_PRODUCER`), fixtures
  `skills/bootstrap-project-harness/scripts/fixtures/*.json` (6 files:
  observation 10 cases, plan 4, readiness 4, apply 4 scenarios, operational 13
  test runs/6 knowledge signals plus fitness/invariant/advisory, rust 6
  projects), 9 bootstrap test files, skill `SKILL.md`/references; evidence
  `docs/evals/bootstrap-baseline.md`, `bootstrap-docs.md`, `bootstrap-plan.md`,
  `bootstrap-readiness.md`, `bootstrap-apply.md`, `bootstrap-operational.md`,
  `bootstrap-rust.md`.
- **Version:** observation/profile/readiness/plan/knowledge/apply/approval/
  receipt/operational/rust all `schema_version: "1.0.0"` with producer names/
  versions (`bootstrap-observer`, `bootstrap-readiness`, `bootstrap-planner`,
  `bootstrap-applier`, `bootstrap-operational`, `bootstrap-rust` @ `1.0.0`).
- **Runtime validator / owner:** self-contained skill-local modules; pure
  observation/readiness/plan/operational/rust plan except documented effects
  (observation reads files; legacy `stateOf` may spawn smoke; `bootstrap-apply`
  reads/writes target files atomically; `bootstrap-rust` detection reads fs/
  probes cargo). Owner: `bootstrap-project-harness` skill; must stay portable
  and self-contained (`docs/architecture.md` rule 7); `implementation-receipt.mjs`
  imports `bootstrap-operational.evaluateTestRun` (known reverse debt).
- **Formal schema / TS status:** no JSON Schema, no TypeScript types; JS
  modules with runtime checks and versioned fixture JSON; schema versions are
  constants/producer fields.
- **Fixtures / golden vectors / evidence:** 6 frozen fixture JSON files above;
  9 test files (bootstrap apply/operational/plan/readiness/rust/harness-state/
  observation/template parity); docs/evals pages record deterministic
  comparisons and goldens; rust fixture has six projects.
- **Effect / trust boundary:** observation reads files/manifests only; legacy
  `stateOf` smoke effects are historical/separate; readiness/plan/operational
  pure; apply reads/writes fs only through explicit caller approval (schema
  1.0.0, digest/scope/preimage binding, atomic add/merge, rollback on failure,
  no installs/network/model); rust detection read-only/plan-only; no global
  installs or authority from configured/observed facts.
- **Validation-layer separation:** structural = schema_version/producer/fields/
  types; cross-field semantic = observation→requirement→plan composition,
  risk overlays/activity rules, plan operation summaries, digest/preimage/
  postimage/receipt binding, knowledge owner preservation, apply preconditions/
  rollback, operational test outcome classification, rust detection/profile/
  plan bounds; contextual/trust = caller-supplied observation/profile/
  approval/preimage/path containment, readiness `unknown` never `absent`/`pass`,
  observed vs verified/enforced distinction; policy/authority = readiness never
  authorization, explicit human/operator approval for apply, no self-approval,
  no install/network; rust plan-only.
- **Consumers:** `skills/bootstrap-project-harness/SKILL.md` + references,
  `bin/peritia.mjs bootstrap state --json` and `bootstrap rust`, bootstrap
  tests, docs/evals; `implementation-receipt.mjs` reverse import debt.
- **Compatibility / migration constraints:** schema `1.0.0` per artifact;
  legacy `stateOf` behavior preserved for text mode; fixtures frozen; skill
  portability requires self-contained helpers (no repo imports); #106 schema
  proposal must account for packaged skill boundary; no rewriting historical
  fixtures.
- **Known gaps:** no formal JSON Schema/TS for observation/plan/readiness/apply/
  receipt/operational/rust artifacts; fixture JSON is the only machine-readable
  contract; legacy smoke effects; reverse skill import debt; apply receipt not
  reused outside skill tests.

### A10. E3/frozen fixtures (explicit cross-reference)

- **Paths:** `contracts/review/fixtures/*.json` (13), `contracts/review/e3/`
  (cases, arms A/B, base snapshot; 22 files), `contracts/review/README.md`;
  tests `scripts/lib/review-gate.test.mjs`,
  `scripts/lib/review-integration.test.mjs`,
  `scripts/lib/review-enforcement-e3.test.mjs`; evidence
  `docs/evals/review-gate-integration.md`,
  `docs/evals/evidence-enforcement.md`,
  `docs/evals/review-enforcement-behavior.md`.
- **Version:** fixtures and E3 cases `schema_version: "1.0.0"`; E3 protocol
  label `SPEC-0129 E3`, `model`, `repeat: 2`, arms A/B, 13 cases.
- **Status / boundary:** frozen historical test data with expected decisions/
  reasons/disclosures and exact E3 outcomes; not rewritten; validated by pure
  review tests and E3 helper `validateCases`/`corpusHash`; E3 paid run history
  is cited in evidence and not re-run in this slice. No formal schema/TS types;
  no trust authority from fixtures (`gateOptions` assessment-only; enforced
  path rejects `--input`). See A2 for validation layers and consumers.

### A11. Eval runs, cases, manifests, metrics sidecars and evidence pages

- **Exact paths:** `evals/*/cases.md` (17 skill directories, 137 declared
  cases), `evals/*/fixtures/` (493 files), `scripts/eval.mjs`,
  `scripts/check-eval-run.mjs`, `scripts/check-evidence.mjs`,
  `scripts/audit-eval-economics.mjs`, `scripts/lib/evals/*.mjs` (24 non-test
  modules, 26 test files), `scripts/lib/eval-economics.mjs`,
  `scripts/lib/evidence-adapter.mjs`, `scripts/lib/evals/runcheck.mjs`,
  `scripts/lib/evals/evidence.mjs`, `scripts/lib/evals/leak.mjs`,
  `scripts/lib/evals/isolation.mjs`; docs/evals `*.md` (66 files, including
  `coverage.md`, `discriminating-cases.md`, `*-matrix.md`,
  `evaluation-protocol.md`, `evaluation-economics.md`) plus
  `docs/evals/controlled-language-screen.json`; repository historical pdlc run
  files `runs/*.json` (71 files) plus `runs/README.md` (72 top-level files) and
  `runs/metrics/*.json` (150 files), and the local eval store
  `~/.local/share/opencode/evals/runs/*` (563 run directories observed on this
  host; not repository state).
- **Version:** local eval store manifests/results have no `schema_version`
  field; they carry run/label/arm/model/agent/level/repoSha/params/isolation/
  counts/skill hashes/detectorVersion and case result fields; `runs/*.json` and
  `runs/metrics/*.json` use external pdlc `schema_version: 1`; eval economics
  result uses `SCHEMA_VERSION = 1`; evidence citations are run-directory tokens.
- **Runtime validator / owner:** `scripts/lib/evals/runcheck.mjs` (`checkRun`,
  `manifestIsolation`, provenance/leak/skillGate/infrastructure rules) and
  `scripts/lib/evals/evidence.mjs` (`scanCitations`, `checkCitation`,
  `checkDocuments`) are pure; `scripts/check-eval-run.mjs` and
  `scripts/check-evidence.mjs` are read-only fs CLIs; `scripts/eval.mjs` and
  `scripts/lib/evals/runs.mjs`/`report.mjs`/`result.mjs`/`parse.mjs` write and
  read run artifacts (explicit model/paid paths for `eval run/compare/inspect`);
  `scripts/lib/eval-economics.mjs` read-only audit; `runs/*.json` and
  `runs/metrics/*.json` are produced by the external pdlc harness and have no
  repository validator; owner: evaluation lab (frozen mechanism per
  `docs/pipeline.md`/`SPEC-0081`), pdlc sidecars external.
- **Formal schema / TS status:** no JSON Schema and no TS types for eval
  manifests/results/metrics; runtime structural checks are JS (`parseCases`,
  `validate`, `checkRun`, citation rules); derived EvidenceReceipt validation
  uses the A1 formal schema; no schema_version in store artifacts.
- **Fixtures / golden vectors / evidence:** 137 cases across 17 skill dirs,
  493 fixture files; 66 evidence pages; 71 pdlc run records plus
  `runs/README.md` (72 top-level run files); 150 metrics sidecars;
  `check-evidence` scans only `coverage.md`, `discriminating-cases.md`
  and `*-matrix.md` (6 documents at this snapshot); tests include 26 eval lab
  test files plus evidence/economics tests; historical paid runs cited in
  evidence pages are not re-run.
- **Effect / trust boundary:** `check-eval-run`/`check-evidence` read the local
  store only, never call a model/network or write; `eval.mjs` paid/model
  commands are explicit and isolated; run artifacts and local store are
  untrusted input; provenance checks include leak detector capability,
  skillGate, isolation recorded enabled/mechanism, infrastructure/contamination
  classification, unfinished/empty-run handling; `check-evidence` has a
  deliberate document scope (stray markdown prose is not swept); metrics
  sidecars are pdlc delivery-process evidence, not eval grading identity and
  are excluded from eval-economics; no trust registry/authentication.
- **Validation-layer separation:** structural = case parsing/required env/assert
  parsing, manifest/result JSON shape, detector version validation; cross-field
  semantic = leak/skillGate/infrastructure findings, result aggregation/pass
  rates, reproducibility/identity checks, citation classification
  (missing-run/empty-run/unfinished-run/stale-detector/unenforced-isolation),
  economics distributions, run-record gate/evidence shapes; contextual/trust =
  detector capability, recorded isolation record (`enforced: true` + mechanism),
  host roots, run provenance, trusted producer for the bound receipt; policy/
  authority = paid-run/budget gates, `--strict` missing-store behavior, gate
  decisions; no merge authority.
- **Consumers:** `docs/evals/coverage.md`/matrices/discriminating-cases,
  `scripts/eval.mjs`, `scripts/check-eval-run.mjs`, `scripts/check-evidence.mjs`,
  `scripts/audit-eval-economics.mjs`, `bin/peritia.mjs` `eval`/`evidence`,
  `selftest`/CI, skills' evals, `scripts/lib/evidence-adapter.mjs`.
- **Compatibility / migration constraints:** harness is frozen (no new
  assertion kind/command/flag/isolation layer/store schema change without
  human exception/evidence); historical manifests/results must remain readable
  across generations (missing fields, `model: "default"`, pre-detector warnings,
  detector capability vs hash); `runs/metrics` excluded from eval economics and
  owned by pdlc; do not rewrite historical artifacts or citations; #106 schema
  proposals must version new formats without breaking legacy readers.
- **Known gaps:** no versioned schema/type for eval manifest/case result/
  metrics; no machine-validated definition of "eval report/evidence page"
  beyond citation rules; `runs/metrics` has no repo-side owner/validator;
  local store is host-specific and sampled not exhaustively audited here;
  historical artifacts have field drift; evidence pages are prose.

### A12. Other published corpora / validators inspected (adjacent families)

- **`discovery-protocol`**: `scripts/lib/discovery-protocol.mjs`
  (`SCHEMA_VERSION = "1.0.0"`, producer `discovery-protocol@1.0.0`,
  `validateScenarioCorpus`, `validateTranscript`, `checkDiscoveryRecord`),
  `scripts/check-discovery-protocol.mjs`,
  `docs/analysis/discovery/scenarios.json` (13 scenarios, 7 files under
  `docs/analysis/discovery/`), session
  `docs/analysis/discovery/sessions/peritia-decision-frontier.json`, tests
  `discovery-protocol.test.mjs`, docs/evals `discovery-protocol.md`,
  `discovery-evaluation.md`, `micro-decision-discovery.md`,
  `exploration-disposition.md`; pure JS, no formal schema/TS; human authority/
  blocking-question/risk guarantees; no paid draw.
- **`capability-transparency`**: `scripts/lib/capability-transparency.mjs`
  (claim/skills-index/CLI/relative-link checks, no schema_version),
  `scripts/check-capability-transparency.mjs`, tests
  `capability-transparency.test.mjs`, evidence `capability-transparency.md`;
  reads docs/index, no formal schema/TS; docs claim validation only.
- **`eval-economics`**: `scripts/lib/eval-economics.mjs` (`SCHEMA_VERSION = 1`,
  `analyzeEvaluationEconomics`, `drawIdentity`), `scripts/audit-eval-economics.mjs`,
  tests `eval-economics.test.mjs`, evidence `evaluation-economics.md`; pure
  read-only over supplied run data; imports eval lab (`cache.mjs`/
  `runcheck.mjs`) as recorded debt; no formal schema/TS; `runs/metrics` out of
  scope.
- **`tdd-signature`**: `src/capabilities/evidence/tdd-signature.ts` (strict TS,
  `SIGNATURE_VERSION` derived 16-hex, `signature`, `parseEvents`,
  `classifyPath`) behind `scripts/lib/tdd-signature.mjs` thin re-export;
  `scripts/check-tdd-signature.mjs`, tests `tdd-signature.test.mjs`; evidence
  `tdd-signature`/`implement-from-prompt-matrix` references; pure transcript
  feature evidence, no JSON Schema; schema version is not a data field.
- **`prose-corpus`** and **language-readiness spike**: covered in A8 and
  `docs/analysis/language-readiness/` (manifest `version: "1.0.0"`, contract
  reference `SPEC-0121 evidence-contract 1.0.0`, candidate.ts/test harness;
  historical spike artifact, not runtime contract; no formal schema/TS for the
  spike fixtures).
- **Observation:** these families also lack formal JSON Schema and dedicated
  strict TS contracts; they were inspected to avoid claiming the listed core
  families are exhaustive of every JSON/Markdown validator in the tree.

### A13. Gap register (facts)

1. **Only one published JSON Schema exists:** `contracts/evidence/evidence.schema.json`
   (2020-12) covers `EvidenceReceipt` definitions only. No schema files exist
   for review, implementation, experiment, profile/activation, spec/decision/
   domain, controlled-language/prose, bootstrap, discovery or eval artifacts.
2. **TypeScript coverage is partial:** 9 `src/**/*.ts` files (strict dev-time
   checking, `tsc --noEmit`, no emit/build): profiles (`model`, `resolver`,
   `builtins`, `discovery`, `first-run`, `activation`), exploration
   (`experiment-contract`), evidence (`tdd-signature`), kernel markdown.
   All other contract families are `.mjs` JS with no TS types; activation is
   split between typed pure model and untyped effect adapter.
3. **Schema/runtime parity coverage:** only EvidenceReceipt has differential
   schema/runtime cases (16), golden canonical vectors (17), regrade cases (2)
   and a test-only schema reader; duplicate predicate ids are the documented
   schema-accepts/runtime-rejects semantic boundary. Other families have
   fixture/expectation tests and corpus hashes but no formal schema parity or
   published golden canonical vectors. The repository has 568 JSON files at the
   base snapshot; only the EvidenceReceipt family has a published schema with
   differential/golden-vector parity, so fixture presence must not be read as
   schema coverage.
4. **Version-field inconsistency:** most families use `schema_version:
   "1.0.0"`; decision/correction contracts use `contractVersion` (camelCase);
   profile/result/discovery use numeric `version: 1`; activation uses
   `kind` + `version: "1.0.0"`; eval store manifests/results have no
   `schema_version`; controlled-language/prose records have no version field;
   ADR/glossary/spec Markdown is authoritative without a record schema version.
5. **Trust/relevance/authority boundaries are implemented but spread across
   modules:** evidence/provenance in `evidence-contract.mjs`; review enforcement
   in `review-gate.mjs` and collector analysis docs; implementation binding in
   `implementation-receipt.mjs`; profile/activation approval in `activation.ts`/
   `activation-io.mjs`; no single validation-policy owner or schema layer.
6. **Duplication/coupling debt:** canonical/digest helpers repeat across
   evidence-contract, review-gate, spec-contract, implementation-contract/receipt,
   decision-contract/frontier, domain-projection, experiment-contract,
   profiles/resolver/activation and eval cache; `implementation-receipt.mjs`
   imports skill-local `bootstrap-operational.mjs`; `eval-economics.mjs` imports
   eval lab; `review-enforcement-e3.mjs` imports eval `verdict.mjs`; these are
   recorded in `docs/architecture.md`/`docs/evals/architecture-core.md`.
7. **Historical/frozen artifacts:** release fixtures (13 review, 16/17/2
   evidence parity/golden, `contracts/review/e3/` 22 files), corpora
   (semantic 161/31 files, correction 7 files, prose 25 fixtures, controlled
   12 cases), bootstrap fixtures (6 files), prompts/specs/ADRs and eval
   runs/pages must not be rewritten; legacy unknown identity receipts remain
   valid but regrade-ineligible; frozen eval harness limits schema changes.
8. **Effect boundaries are not uniformly typed:** pure modules, skill-local
   helpers and effect adapters are separated by convention/source scans; the
   boundary gate (`dependency-cruiser`) enforces kernel/cycle/lab/skill rules
   but not a JSON schema/type gate; activation-io remains one large mixed
   effect module; `controlled-language.mjs` contains staging fs effects in lib;
   `bootstrap-rust.mjs`/legacy `stateOf` contain detection/probe effects.
9. **No runtime schema dependency, no generated types/validators, no shared
   canonicalization library** exist by design; no candidate comparison has been
   measured here (SPEC-0178/#108 owns that).
10. **Unknown/missing handling is honest but inconsistent in shape:** explicit
    `unknown` strings, `null` vs absent requirements, optional fields, and
    `not_assessed`/`not_claimed` markers differ per family; no uniform error
    taxonomy across families (named codes exist per module).

## Part B — proposal (unadopted)

Everything in this part is a **proposal only**. It moves no file, adds no
schema/type/dependency, changes no validator, fixture, policy, CI or history,
and adopts no library. #108 (SPEC-0178) compares tooling candidates; #106
owns adoption/versioning; a human gate decides.

### B1. Target ownership and authoring policy

- **One canonical source per family.** Keep the authoritative representation
  explicit per family: Markdown/frontmatter stays authoritative for specs,
  prompts, ADRs, glossary, reviews and profiles (do not create a second authored
  representation); for structured wire artifacts, publish one versioned JSON
  Schema 2020-12 as the canonical structural contract, with runtime parity
  tests. Keep runtime validators dependency-free until a human adoption
  decision; generated types/validators are development-time only.
- **Owner module per family.** Each family has one owner capability module
  (target direction `src/capabilities/<capability>/` for pure logic,
  `src/adapters/` for shared effect adapters, `src/kernel/` only for admitted
  shared primitives per `ADR-0008`). Cross-family shared primitives (canonical
  JSON, digest, markdown parsing) move to a narrow admitted primitive only after
  parity/golden vectors and a concrete second consumer; no generic schema
  engine/registry/policy DSL.
- **Where each family needs a schema/type (proposal):**
  - **Versioned JSON Schema 2020-12 + runtime parity/golden vectors (highest
    value):** EvidenceReceipt (retain/extend existing schema/parity), ReviewPacket/
    Findings/Verdict (and optionally a gate-decision output schema),
    ImplementationContract/Receipt, ExperimentContract, CapabilityProfile v1
    and activation backup/receipt, SpecContract/readiness, DecisionRecord/
    glossary structured record, DecisionFrontier, DomainProjection,
    DecisionContract question/answer, CorrectionProposal, controlled-language
    case/obligation records, bootstrap observation/plan/readiness/apply/receipt/
    operational/rust artifacts. Eval manifests/results/metrics only if a
    concrete consumer justifies it under the harness freeze; pdlc `runs/metrics`
    remains external unless pdlc exposes a stable contract.
  - **Strict TypeScript contracts (proposed for new/migrated pure shared
    domain logic per `ADR-0007`):** all pure contract/validator modules in
    `src/capabilities/` (evidence, review, implementation, exploration,
    profiles/activation, spec, decisions, domain, language, bootstrap repo-side
    helper only if reusable outside the skill). Existing `.mjs` modules get
    strict TS behind legacy re-export wrappers during bounded migrations, never
    bulk conversion. Portable skill-local bootstrap helpers stay `.mjs`/self-
    contained unless a packaging decision says otherwise.
  - **Legacy `.mjs` compatibility wrappers** remain authoritative until a
    bounded migration proves export/output/exit parity (`ADR-0007` protocol);
    no big-bang move/rename is assumed.
- **Canonicalization and identity:** keep existing sorted-key canonical JSON
  and SHA-256 as the identity algorithm unless #108 measures an interoperable
  replacement; publish golden vectors for every family before changing
  canonicalization; never silently rehash historical digests. `#108` compares
  canonical JSON vs RFC 8785 JCS on frozen vectors; `#106` owns any migration.

### B2. Versioning, unknown fields, errors and no-rehash rules

- **Version rules:** every structured published artifact keeps an explicit
  version field (prefer `schema_version`; for existing camelCase families keep
  compatibility mapping or version them consistently in a new major version).
  Schema `$id` includes family + version. Runtime rejects unsupported/missing
  versions fail-closed (`unsupported_schema_version` or family code); no
  coercion/defaulting. Additive compatible fields may increment minor; breaking
  changes require a new major/versioned schema and explicit migration/
  compatibility path. Existing versions stay `1.0.0` until an approved #106
  migration; this proposal changes none.
- **Unknown-field policy:** closed by default for new formal schemas
  (`additionalProperties: false`) and matching runtime `unknown_field` named
  errors; documented parity tests must cover unknown fields at every closed
  level. If a family needs extensions, use an explicit, documented extension
  field/version rule rather than silently ignoring fields. Missing required
  fields fail closed; `null`, `"unknown"`, `not_applicable`, `not_assessed` and
  `not_claimed` remain explicit and are never treated as `pass`, `0`, `absent`
  or equivalent.
- **Error policy:** each family publishes stable named error codes; keep the
  four layers distinct in diagnostics (`structural`, cross-field/semantic,
  contextual/trust, policy/authority). Standard schema tooling may report only
  structural errors; runtime validators add semantic/contextual checks and must
  not claim schema covers them. No silent coercion, no inferred approval, no
  turning `unknown` into a pass, no rehashing on read.
- **No silent rehash/migration:** historical fixtures, receipts, specs, ADRs,
  corpora, run records and evidence pages are provenance and must not be
  rewritten. A format change creates a new version and (if needed) a
  reader/migration that maps explicitly while preserving old digests and
  historical readers; golden vectors pin existing digests; tests assert old
  artifacts remain readable or explicitly archived. Canonicalization changes
  require dual-read/compatibility evidence and a human gate.
- **Structural vs semantic/contextual/policy separation:** formal JSON Schema
  owns structural rules only; pure runtime owns cross-field semantics beyond
  standard schema expressivity (for example duplicate predicate ids as already
  documented); caller-supplied context/protected handover owns trust; gate/
  readiness/approval owns policy/authority. Schema validity never grants trust,
  authority, freshness or quality. Contract docs must state which layer owns
  each rule (as `contracts/evidence/README.md` already does for EvidenceReceipt).
- **Dev-only tooling / no runtime dependency:** schema validators, type
  generation and canonicalization libraries are development-time only, pinned
  in `package.json`/lockfile with an ADR/lockfile review, no runtime dependency
  by default, no remote schema fetch, no dynamic untrusted code and no build
  step; `selftest`/portable skills remain dependency-free; `#108` measures
  footprint/closure/startup/throughput and can recommend no-adopt (arm A).
  Repository `package.json`/lockfile and policy/CI change only through a human
  gate after the spike.

### B3. Exact before/after ownership map (no moves in this slice)

Current owners are physical paths today; proposed owners are candidates for
bounded follow-up after #108/#106. **Nothing is moved, renamed or created
now.** Existing historical artifacts/fixtures stay where they are.

| Family | Before (current canonical source + validator/owner) | After (proposed canonical owner) | Proposed schema/type artifact | Parity / golden requirement | Bounded next slice |
| --- | --- | --- | --- | --- | --- |
| EvidenceReceipt | `contracts/evidence/evidence.schema.json` + `scripts/lib/evidence-contract.mjs` + `evidence-adapter.mjs` | schema stays `contracts/evidence/`; pure runtime candidate `src/kernel/evidence/` per `ADR-0008` behind legacy wrapper | existing 2020-12 schema + strict TS types | retain 16 differential / 17 golden / 2 regrade parity; no rehash | #108 baseline arm A; later kernel slice with wrappers |
| ReviewPacket/Findings/Verdict/GateDecision | `scripts/lib/review-gate.mjs`, `review-collector.mjs` | `src/capabilities/review/` pure gate/validators; collector effect adapter under `src/adapters/` only with reuse | versioned 2020-12 schemas for packet/findings/verdict (+ optional decision output); strict TS types | 13 frozen fixtures + enforced observations/authority parity; E3 untouched | schema parity for ReviewPacket/Findings/Verdict after #108 |
| ImplementationContract/Receipt + prompts/stage artifacts | `scripts/lib/implementation-contract.mjs`, `implementation-receipt.mjs` | `src/capabilities/implementation/`; prompt/Markdown authority stays docs; remove reverse skill import at migration | versioned 2020-12 schemas for contract/receipt; strict TS types | 17 contract + 56 receipt cases; prompt frontmatter/stamp parity; staged eval metadata unchanged | implementation schema/type parity slice after #108 |
| ExperimentContract | `src/capabilities/exploration/experiment-contract.ts` | stays `src/capabilities/exploration/` | 2020-12 schema + exported strict TS input type | 13 cases + canonical digest golden vectors | schema/type extraction slice |
| CapabilityProfile v1 + resolver/discovery/first-run | `src/capabilities/profiles/{model,resolver,builtins,discovery,first-run}.ts` | stays `src/capabilities/profiles/` | 2020-12 profile/resolution/discovery/first-run schemas + strict TS (already TS) | profile/resolver/discovery/first-run tests + golden observation/resolution digests | profile schema slice; activation follow-up below |
| Activation backup/receipt model + adapter | `src/capabilities/profiles/activation.ts` + `scripts/lib/activation-io.mjs` | pure modules under `src/capabilities/profiles/activation/`; adapters under `src/adapters/activation/`; legacy wrapper `scripts/lib/activation-io.mjs` | 2020-12 schemas for backup/receipt (+ pure TS modules already) | existing 17 activation tests + parity/golden backup/receipt/plan digests; behavior-preserving criteria below | separate bounded activation decomposition follow-up after inventory and #108 decision |
| SpecContract/readiness | `scripts/lib/spec-contract.mjs` | `src/capabilities/spec/` (pure; Markdown authoritative) | 2020-12 contract/readiness schemas + strict TS types | 11 fixture cases + digest/golden parity | spec contract/type slice after #108 |
| DecisionRecord/glossary/ADR | `scripts/lib/decision-integrity.mjs` + `scripts/adr-transaction.mjs` | `src/capabilities/decisions/` pure model; transaction remains explicit effect entry | 2020-12 DecisionRecord/glossary term schemas (Markdown ADR/glossary authoritative) + strict TS | 20/9/7 cases + ADR/glossary golden/transaction tests | decisions schema/type slice |
| DecisionFrontier | `scripts/lib/decision-frontier.mjs` | `src/capabilities/decisions/` frontier module | 2020-12 frontier/readiness bridge schema + strict TS | 25/4/6 cases + golden projection/readiness digests | decisions schema/type slice |
| DomainProjection | `scripts/lib/domain-projection.mjs` | `src/capabilities/domain/` (or decisions owner as a single domain module) | 2020-12 domain item/projection schemas + strict TS | 11/17/5 cases + glossary projection golden | domain schema/type slice |
| DecisionContract / CorrectionProposal / Replay | `scripts/lib/decision-contract.mjs`, `correction-proposal.mjs`, `decision-replay.mjs` | `src/capabilities/decisions/` (`contract`, `correction`, `replay`) | 2020-12 question/answer/proposal/payload schemas + strict TS | frozen corpus tree hashes + 80/60/12/8/6 fixtures + golden canonical digests | semantic/correction schema/type slice |
| Controlled-language / prose records | `scripts/lib/prose.mjs`, `controlled-language.mjs`, `controlled-language-screen.mjs` | `src/capabilities/language/` pure validators; staging/screen orchestration stays entry-level | 2020-12 case/obligation schemas (versioned without breaking hashes) + strict TS | 12 arm records + 25 prose fixtures + corpus-hash/golden parity | language schema/type slice |
| Bootstrap artifacts | `skills/bootstrap-project-harness/scripts/*.mjs` (skill-local owner) | stays skill-local/portable; no repo path migration | 2020-12 schemas for observation/plan/readiness/apply/receipt/operational/rust, packaged with skill or dev-only; keep `.mjs` until packaging decision | 6 fixture files + 9 test files + golden fixtures; preserve skill self-containment | bootstrap schema slice (packaging decision first) |
| E3/frozen fixtures | `contracts/review/fixtures/`, `contracts/review/e3/` | stays frozen provenance; owner review evidence | schemas apply to A2 artifacts; fixtures remain read-only | exact frozen expectations/E3 corpus hash; no rewrite | never migrate fixtures; add schemas around them |
| Eval runs/cases/manifests/metrics/evidence pages | `scripts/lib/evals/*` + `evals/*` + `docs/evals/*` + external pdlc `runs/*` | evaluation lab stays frozen; pdlc sidecars external | no new store schema under freeze; optional schema only with concrete consumer/exception | 26 eval test files, citation rules, historical readability; golden manifests only if needed | document baseline; revisit only after freeze/human gate |
| Discovery/prose/transparency/economics/tdd supporting families | `scripts/lib/{discovery-protocol,prose,eval-economics}.mjs`, `capability-transparency.mjs`, `src/capabilities/evidence/tdd-signature.ts` | pure owners under capabilities (tdd-signature already TS; eval-economics remains lab-adjacent debt) | schema only when a concrete consumer/schema slice justifies; strict TS for migrated pure modules | existing tests/corpus hashes/golden fixtures | defer; track in #106 inventory |

### B4. Proposed activation pure-domain vs adapter decomposition (unadopted)

**Current-state facts (for this candidate):**

- `src/capabilities/profiles/activation.ts` (1335 lines, 42 exports) is strict
  TypeScript and pure. It owns activation constants/types (`ActivationApproval`,
  `SealedApproval`, `ActivationPreimage`, `ActivationBackup`,
  `ActivationReceipt*`, rollback records, decision/input types), digest
  (`activationDigest`, using resolver canonical JSON), path safety
  (`isSafeSkillId`, `isSafeNativeTarget`, `isSafeRelativeActivationTarget`,
  `isSafeActivationSource`), preimage/postimage conversion/matching, backup/
  receipt parsers and sealers, `managedTargetsFromPrior`/owned-target proof,
  failed receipt builder, `evaluateActivationApply`, `rollbackTargetsFromState`
  and `planActivationRollback`.
- `scripts/lib/activation-io.mjs` (1400 lines, 7 exports) is the explicit
  effect adapter: `ActivationInputError`, `resolveCreatedAt`,
  `readActivationObservation`, `runActivationApply`, `runActivationRollback`,
  `formatApplyText`, `formatRollbackText`, plus internal project canonicalization,
  directory-chain/state safety, profile/skills-index/package/skill digest reads,
  prior receipt/backup state reads, target observation, atomic state writes and
  symlink writes, preflight checks, apply/rollback execution loops, failure
  auto-restore and rollback-failure revert.
- `scripts/lib/activation.test.mjs` (1741 lines, 17 tests): pure model tests
  (source purity/strictness, approval, backup/receipt schema/digests, ownership,
  idempotence, rollback decisions) plus temp-project integration tests (real
  scripts, isolated `HOME`, filesystem snapshots, hooks, symlink escapes, temp
  collisions, auto-restore, drift, rollback).
- `scripts/capability-profile.mjs` imports `readActivationObservation` from
  `activation-io.mjs` and shares the observation/managed-ownership model so
  read-only plan digests match authorized apply/replace flows.
  `scripts/activation-apply.mjs` and `scripts/activation-rollback.mjs` are thin CLIs;
  `bin/peritia.mjs` dispatches them unchanged. `scripts/lib/activation.test.mjs`
  and `scripts/lib/cli.test.mjs` cover wrapper parity.

**Proposed target layout (pure modules under `src/capabilities/profiles/activation/`):**

Suggested module ownership (all pure, strict TypeScript; boundaries are
proposals to be finalized in the bounded follow-up spec):

- `model.ts` — activation types/constants, canonical digest, path safety,
  preimage/postimage conversions and matching. Imports only existing pure
  `../model.ts`/`../resolver.ts` (or an admitted kernel digest later).
- `receipts.ts` — `parseActivationBackup`, `parseActivationReceipt`,
  `buildFailedActivationReceipt`, sealing, schema `1.0.0` validation and
  rollback record validation.
- `ownership.ts` — `managedTargetsFromPrior`, managed-ownership proof,
  rollback target selection and ownership predicates shared by observation/
  apply/rollback; capability-profile observation consumes the same pure
  ownership rules through its adapter.
- `apply-plan.ts` — `evaluateActivationApply`: approval/plan-digest checks,
  current-resolution validation, ownership proof, idempotent/skip-only no-op
  decisions and deterministic transaction construction.
- `rollback-plan.ts` — `planActivationRollback`: receipt/backup validation
  gates, postimage drift decisions, restored postimage and updated receipt
  planning, idempotent repeat.
- `transaction-state.ts` — pure transaction/state transition helpers
  (summary/postimage/digest assembly, apply/receipt/failure/rollback record
  transitions, deterministic identifiers) with no I/O.

**Proposed effect adapters under `src/adapters/activation/`:**

- `observation.ts` (or documented `.mjs` if #108/ADR chooses no TS for
  adapters) — project canonicalization/path containment, directory-chain
  inspection, profile/skills-index/package/skill digest reads, target
  observation, prior state read invocation, `readActivationObservation`;
  consumes pure ownership rules and shares the observation path with
  `capability-profile.mjs`.
- `state-store.ts` — `.peritia/activation/{backup,receipt}.json` paths, safe
  state read (lstat/realpath/symlink refusal), state-directory creation,
  unique temp allocation, atomic state write, symlink-refusal checks.
- `executor.ts` — preflight target/source/state checks, apply and rollback
  effect loops, atomic symlink create/replace/remove, caller hooks, ordered
  result/operation recording; invokes pure apply/rollback plans.
- `recovery.ts` — mid-apply auto-restore, rollback-failure revert, failure
  receipt writing, temp-cleanup and recovery error reporting.
- **Legacy wrappers:** `scripts/lib/activation-io.mjs` stays as a thin
  compatibility re-export wrapper with the same seven exports and behavior;
  `scripts/activation-apply.mjs`, `scripts/activation-rollback.mjs` and
  `scripts/capability-profile.mjs` remain authoritative entry points with
  unchanged options/stdout/stderr/exit codes; `bin/peritia.mjs` unchanged.
  `scripts/lib/activation.test.mjs` remains runnable (or becomes a parity
  harness) and new focused tests sit beside the new modules. No file moves in
  this inventory slice.
- **Shared managed-ownership observation with `capability-profile.mjs`:**
  keep one `readActivationObservation` implementation (in the observation
  adapter or a legacy wrapper re-export) used by both `capability-profile.mjs`
  and apply/rollback; pure ownership rules live once in `activation/ownership.ts`
  and are consumed by observation/apply/rollback. Plan digest must remain
  identical between `capability-profile --json` and computed apply digest.
- **Allowed dependency direction:** pure `src/capabilities/profiles/activation/*`
  may import only pure profiles modules (`model.ts`, `resolver.ts`) and an
  eventually admitted kernel primitive; never `adapters/`, fs/process/network/
  clock/randomness/model, eval lab, scripts entry points or skills. Adapters in
  `src/adapters/activation/*` may import pure activation modules, profiles model
  types and Node built-ins; they own all effects. Entry scripts/CLI may import
  adapters and pure modules; no reverse import. No cycles; no new runtime
  dependency/build step.
- **Test split:** (1) pure unit tests per pure module (no fs/temp/HOME, source
  purity scans, deterministic digest/golden vectors); (2) adapter tests for
  `state-store`/`observation` with temp projects and isolated `HOME` snapshots;
  (3) `executor`/`recovery` tests with temp dirs, injected hooks and failure
  injection; (4) integration/wrapper parity tests (old vs new output, exit
  codes, plans, backups, receipts, postimages, rollback records, refusal
  diagnostics, global non-mutation). `cli.test.mjs` wrapper parity stays.
- **Behavior-preserving refactor acceptance criteria (follow-up, unadopted):**
  preserve all arrays/export names and public behavior; byte-identical
  JSON/text and deterministic `--created-at` outputs; identical plan/backup/
  receipt/postimage/rollback digests and schema/version `1.0.0`; identical
  refusal codes/ordering and zero-write guarantees; identical filesystem/
  symlink effects, preimage/postimage checks, temp-collision safety, auto-
  restore and drift refusal; pure modules prove no ambient effects; dependency
  boundary gate green; all existing tests and declared policy gates green;
  historical artifacts unchanged; one source of truth (legacy wrapper only);
  no semantic change in mechanical moves, with any behavior change separated
  into its own spec; stop/rollback criteria per `ADR-0007` if parity fails.
  **Implementation belongs in a separate bounded follow-up task/spec after this
  inventory and the #108 decision; it is not authorized or performed here.**

### B5. Bounded next slices and #108 baseline

- **#108 (SPEC-0178) baseline supplied by this inventory:** the only formal
  schema is `contracts/evidence/evidence.schema.json` (JSON Schema 2020-12,
  `$id` 1.0.0); EvidenceReceipt has 16 differential cases, 17 golden canonical
  vectors and 2 regrade cases; review has 13 frozen fixtures and 13 frozen E3
  cases with bundles usable as a small ReviewPacket/Findings/Verdict subset;
  canonical sorted-key JSON/SHA-256 is duplicated in several modules and is
  the identity algorithm to compare against RFC 8785 JCS; historical digests
  must not be rehashed. #108 owns candidate comparison (A baseline, B JSON
  Schema-first + generated TS + Ajv, C TypeBox + Ajv, no-adopt), measurements
  and human decision; it does not adopt a dependency automatically.
- **#106 owns adoption/versioning:** after #108, a human gate selects a target
  authoring/validation approach; then bounded slices can add versioned schemas
  and parity/golden vectors per family in the order above (EvidenceReceipt
  baseline preservation, review, implementation, experiment/profile/activation,
  spec/decisions/domain, controlled-language, bootstrap packaging, evaluation
  only if justified), each with old/new parity, no historical rewrite, dev-only
  tooling and no runtime dependency unless an ADR.
- **Activation decomposition follow-up:** separate bounded task/spec for the
  pure/adapter split above (proposed/unadopted) with its acceptance criteria;
  no code move in this slice.
- **No adoption in this slice:** no JSON Schema library, no TypeBox/Ajv/JCS
  dependency, no generated types/validator, no new store/registry/engine, no
  policy/CI/hook change, no file rename/move, no migration, no paid/model/
  network draw and no tag.

## Related records

- [`docs/architecture.md`](../../architecture.md) — normative layout, purity,
  dependency direction, kernel rules and fitness invariants.
- [`docs/glossary.md`](../../glossary.md) — evidence, review, bootstrap and
  product vocabulary (canonical terms).
- [`contracts/evidence/README.md`](../../../contracts/evidence/README.md) and
  [`contracts/review/README.md`](../../../contracts/review/README.md) — current
  contract prose and trust limits.
- [`docs/decisions/ADR-0007-modular-node-typescript-core.md`](../../decisions/ADR-0007-modular-node-typescript-core.md),
  [`ADR-0008-narrow-pure-kernel.md`](../../decisions/ADR-0008-narrow-pure-kernel.md),
  [`ADR-0009-explicit-review-enforcement-and-provenance.md`](../../decisions/ADR-0009-explicit-review-enforcement-and-provenance.md).
- [`docs/evals/architecture-core.md`](../../evals/architecture-core.md) —
  baseline layout/module inventory and coupling debt.
- [`docs/analysis/evidence/enforcement-boundary.md`](../evidence/enforcement-boundary.md),
  [`collector-boundary.md`](../evidence/collector-boundary.md),
  [`relevance-lineage.md`](../evidence/relevance-lineage.md).
- [`docs/analysis/profiles/README.md`](../profiles/README.md),
  [`activation.md`](../profiles/activation.md),
  [`docs/analysis/exploration/experiment-contract.md`](../exploration/experiment-contract.md).
- [`docs/specs/active/SPEC-0178-schema-tooling-spike.md`](../../specs/active/SPEC-0178-schema-tooling-spike.md) —
  #108 candidate comparison; depends on this inventory.
- [`docs/evals/schema-typing-inventory.md`](../../evals/schema-typing-inventory.md) —
  commands, results, counts, limits and #108 baseline.
