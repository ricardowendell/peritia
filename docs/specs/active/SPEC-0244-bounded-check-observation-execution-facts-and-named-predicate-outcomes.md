---
id: SPEC-0244
title: Bounded check observation/execution facts and named predicate outcomes for #135 S2
status: implemented
priority: high
profile: feature
milestone: V2.34.0
task: TASK-269
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-25
updated_at: 2026-12-25
source_docs:
  - backlog/tasks/task-269 - architecture-bounded-check-observation-execution-facts-and-named-predicate-outcomes-for-135-S2.md
  - https://github.com/ricardowendell/peritia/issues/135
  - docs/analysis/architecture/check-harness-owner-map.md
  - docs/analysis/evidence/collector-boundary.md
  - src/adapters/evidence/git-observation.ts
  - src/capabilities/evidence/contract.ts
  - src/capabilities/evidence/eligibility.ts
  - src/capabilities/evidence/review-gate.ts
  - src/capabilities/evidence/bundle.ts
depends_on: []
blocks: []
files:
  - docs/specs/active/SPEC-0244-bounded-check-observation-execution-facts-and-named-predicate-outcomes.md
  - src/capabilities/check/facts.ts
  - src/capabilities/check/facts.test.ts
  - src/adapters/evidence/git-observation.ts
  - scripts/lib/review-collector.test.mjs
  - docs/analysis/evidence/collector-boundary.md
  - scripts/lib/review-integration.test.mjs
  - scripts/lib/assurance-domain-typed.test.mjs
  - scripts/lib/implementation-schema-parity.test.mjs
  - scripts/lib/review-schema-parity.test.mjs
  - scripts/lib/implementation-contract-typed.test.mjs
tests:
  - node --test src/capabilities/check/facts.test.ts
  - node --test scripts/lib/review-collector.test.mjs
  - node --test scripts/lib/evidence-adapter-domains.test.mjs
  - node --test scripts/lib/evidence-assurance-comparison.test.mjs
  - npm run --silent typecheck
  - npm run --silent boundaries
  - npm run --silent lint:code
  - node scripts/check-catalog.mjs
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-contract.mjs --spec docs/specs/active/SPEC-0244-bounded-check-observation-execution-facts-and-named-predicate-outcomes.md
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0244-bounded-check-observation-execution-facts-and-named-predicate-outcomes.md --base main
  - npm run --silent selftest
---

# SPEC-0244: Bounded check observation/execution facts and named predicate outcomes for #135 S2

> **V2.34.0 `#135` S2 slice (TASK-269), second slice of the confirmed
> owner-map queue, alongside S1 (`SPEC-0243`); descriptor normalization
> remains caller-supplied in this slice.**
> Extend the existing bounded effect owner (`git-observation.ts`) and add one
> pure strict-TypeScript facts helper (`src/capabilities/check/facts.ts`):
> explicit descriptor environment allowlist, runtime approval enforcement,
> explicit isolation policy (never a sandbox), observed environment/tool/
> dependency/relevant-input identity, a known per-check exit-code oracle,
> immutable execution facts with exact-bytes artifact references, and
> compatibility-based receipt reuse. The five evidence outcomes stay
> unchanged; not-executed descriptors are explicit reasons plus incomplete
> status, never a sixth outcome. No new adapter, gate, CLI verb, schema or
> contract version, store write, runtime dependency, catalog/glossary/policy
> edit, or model/network/paid draw.

## Purpose

`docs/analysis/architecture/check-harness-owner-map.md` (§4 GAP-3, GAP-4,
GAP-5; §5 S2) records that `git-observation.ts` already owns bounded subject
observation and caller-authorized descriptor execution but: environment,
dependency and ignored relevant closure are explicitly `"unknown"`
(`:1527-1529`; disclosures `:1126-1132`), receipts record
`execution_identity.environment/isolation: "unknown"` and hardcoded
`oracle_assertions: "exit==0"` / `scoring_policy: "exit-status"`
(`:915-928`); `runDescriptor` (`:999-1010`) inherits `process.env` with no
allowlist; `approval` is stored (`:814-819`) but the execution loop
(`:1292-1478`) never requires it; stdout/stderr are stored only as digests
(`:910-911`) with no immutable fact/artifact reference; and receipt reuse
(`:1215-1222`) checks producer/subject/policy only, not tool/oracle/
environment/input identity or `accepted_bases` compatibility. S1 delivered the
pure declaration/plan resolver (`src/capabilities/check/plan.ts`). `#135`
clauses (c), (d), (e) require explicit tool/config/environment and dependency
identity observation, bounded execution with environment allowlist/approval/
isolation policy, immutable execution facts/artifact references, a known
per-check oracle, separate outcome preservation and compatibility-based
receipt reuse.

## User Outcome

A maintainer or later check-harness slice can collect a review packet whose
executed checks carry observed identity and immutable facts: each descriptor
may declare an exact environment allowlist, an exit-code oracle, an isolation
requirement, dependency manifests and relevant input paths; a check whose
approval is not granted, whose isolated workspace is required but unavailable,
or whose declared inputs are missing/unreadable/unverified is not executed and
is reported through explicit reason codes with collection status `incomplete`
and no fabricated receipt; executed receipts carry observed environment,
tool, dependency/input and oracle identity using the unchanged v1 receipt
schema; a pure `facts.ts` owner normalizes oracle/environment/tool/input
identity, evaluates exit-code oracles, creates deep-frozen immutable execution
facts with exact-bytes artifact references and evaluates receipt
compatibility; existing receipts are reused only when subject, policy,
channel inputs, tool/oracle/environment/isolation identity and accepted
evidence basis are compatible. Collection returns the same validated packet
plus `collection.facts` and explicit closure identity fields, and the
boundary document states the environment/approval/isolation/observation
limits accurately.

## Scope

- The implementation MUST add `src/capabilities/check/facts.ts` as a pure,
  effect-free strict Node 24 erasable-TypeScript capability module. It MUST
  NOT import `scripts/**`, `src/adapters/**`, `src/cli/**`, any Node built-in
  (`node:fs`, `node:child_process`, `node:crypto`, etc.) or any package
  dependency, and MUST NOT read files, spawn processes, observe the subject,
  execute checks, use `Date`, timers or randomness. It MAY import
  `OUTCOMES`, `EVIDENCE_BASES` and the `EvidenceOutcome`/`EvidenceBasis` types
  from `../evidence/contract.ts` (without modifying or redefining them) and
  `exactBytesDigestOf`/`canonicalJsonDigestOf` from `../evidence/bundle.ts`
  (reusing bundle exact-bytes/canonical-JSON digests; no schema or store
  change). Transitive `node:crypto` through `bundle.ts` and the `Buffer`
  global are accepted; importing `node:crypto` directly is not.
- The implementation MUST extend `src/adapters/evidence/git-observation.ts`
  (the only child-process/effect owner; no new adapter or second
  child-process owner) with the closed descriptor fields and behavior pinned
  under **Contract** below. `src/adapters/evidence/filesystem-io.ts`,
  `src/capabilities/evidence/contract.ts`, `eligibility.ts`, `review-gate.ts`,
  `bundle.ts`, `store.ts`, `scripts/lib/review-collector.mjs`,
  `scripts/review-packet.mjs`, `scripts/check-review-gate.mjs` and all frozen
  fixtures MUST stay unchanged.
- The implementation MUST add model-free `node:test` suites in
  `src/capabilities/check/facts.test.ts` (pure module only; no filesystem,
  subprocess or `.mjs` import) and extend
  `scripts/lib/review-collector.test.mjs` (temp Git fixtures following the
  existing `makeRepo`/`nodeCheck` patterns) covering every rule under
  **Contract**, including missing vs unreadable, symlink/gitlink/ignored
  policies, shell refusal, timeout/output bounds, environment allowlist,
  approval refusal, isolation refusal, exit-code oracle default/custom,
  identity unknown-vs-observed, mutation re-observation limit, compatibility
  rejection of stale/mismatched/legacy receipts, accepted-basis rejection,
  outcome separation and not-executed reasons. The existing assertions that
  pin `environment_identity_unknown` for an executed check and the
  non-sandbox disclosure MAY be updated only where the new observed identity
  or reason set replaces them; all unaffected assertions stay.
- The implementation MUST update `docs/analysis/evidence/collector-boundary.md`
  so its boundary, environment/approval/isolation policy, identity, oracle,
  fact/artifact reference, reuse compatibility, consumer-visible `facts`
  disclosure (observed host `tool.resolved_path` as only host-specific path,
  digests only for environment values, no artifact content or store/bundle
  write) and non-sandbox statements match the implemented behavior exactly.
- The implementation MUST NOT change any other file; only the eleven declared
  files may change. Because `scripts/lib/review-collector.test.mjs` and
  `scripts/lib/review-integration.test.mjs` are pinned by SHA-256 and the four
  frozen-hash suites (`scripts/lib/assurance-domain-typed.test.mjs`,
  `scripts/lib/implementation-schema-parity.test.mjs`,
  `scripts/lib/review-schema-parity.test.mjs`,
  `scripts/lib/implementation-contract-typed.test.mjs`) pin each other, in
  those four suites ONLY the SHA-256 hash-pin entries for
  `review-collector.test.mjs`, `assurance-domain-typed.test.mjs`,
  `review-schema-parity.test.mjs`, and (in
  `scripts/lib/assurance-domain-typed.test.mjs` alone) `review-integration.test.mjs`
  are updated (no other assertion or hash changes). In
  `scripts/lib/review-integration.test.mjs` ONLY the approval-refusal
  expectation in the enforced gate CLI test is updated from `requires_approval`
  to the refusal decision `incomplete` with reason codes
  `observation_incomplete` and `observation_incomplete_reason` carrying
  `observation_code: "approval_required_not_granted"` (no other assertion
  changes). No new wrapper `scripts/lib/*.mjs` is added, so
  `scripts/lib/typescript-migration-rules.test.mjs` is not touched. The new
  module is not added to `docs/architecture.md` in this slice (later docs
  sync records it).
- The implementation MUST update this spec's Results and `status: implemented`
  only after all declared gates pass in the worktree.

## Non-Goals

- No sixth outcome value, no change to `OUTCOMES`, `EVIDENCE_BASES`, receipt/
  packet schema version/keys, gate decision union, eligibility/regrade
  semantics, store/bundle layout or evidence contract; `Predicate result`
  remains `pass|fail|unknown|error|not_applicable`.
- No check-plan resolution (S1), obligation-to-predicate relevance (S3) or
  gate/CLI surface (S4); no new `peritia` CLI verb, renderer, exit contract,
  schema family, contract version, store write, runtime dependency, rules
  engine or scheduler.
- No isolated-workspace implementation or sandbox claim; `sandbox` stays
  `"none"`, `isolated_workspace` reports `"unavailable"`, and a descriptor
  requiring isolation is refused rather than run unsandboxed.
- No remote command ingestion, shell execution, network, model, paid draw or
  behavioral eval; no catalog/glossary/ADR/policy/horizon/prompt/fixture edit.
- No persistent fact serialization: `ExecutionFact` is an in-memory pure
  value returned in the collection result, not a new stored schema.

## Contract

### Descriptor extensions and validation

`normalizeCheckDescriptors` keeps all existing fields/validation/defaults
(`id`, `command`, `args`, `cwd`, `timeoutMs`, `maxOutputBytes`, `required`,
`effect_class` with default `unknown` disclosure, `approval`, `accepted_bases`)
and accepts these additional optional closed fields (unknown keys still
rejected with `unknown field <key>`):

- `env_allowlist`: array of unique environment-variable names matching
  `/^[A-Za-z_][A-Za-z0-9_]*$/` (empty array valid). Reject non-array,
  non-string/empty/invalid names and duplicates with an error message
  containing `env_allowlist`. Normalized descriptor stores a sorted
  (code-unit ascending) defensive copy.
- `oracle`: normalized via `normalizeOracle` (below); invalid input throws the
  helper's deterministic message containing `oracle`. Normalized descriptor
  stores the normalized `{ kind: "exit_codes", accepted_exit_codes: [...] }`.
- `isolation`: `"none"` or `"required"`; other values rejected with an error
  message containing `isolation`.
- `dependency_paths` and `input_paths`: each an array of unique repository-
  relative file paths. Each element must be a non-empty string with no NUL,
  not absolute, and after normalization (`relative(".", raw)` with path
  separators converted to `/`) must neither be `.` nor escape the repository
  (`..` or `../` prefix); failures throw an error message containing the
  field name. Normalized descriptor stores the sorted (code-unit ascending)
  normalized paths. Empty array is valid and means explicitly declared with
  no files.

Normalized descriptors include each new field only when supplied, so the
existing policy digest (`reviewPolicyDigest`) is unchanged for descriptors
that omit them; supplying or changing any new field changes the normalized
descriptor and policy digest. `CollectReviewPacketOptions` additionally
accepts optional boolean `approved` (default `false`; any non-boolean defined
value throws `approved must be boolean`); only `approved === true` grants
runtime execution approval.

### Pure facts helper (`src/capabilities/check/facts.ts`)

The module MUST export these frozen constants and types/values (no schema
version, contract version or CLI mapping):

- `PREDICATE_OUTCOMES` is the existing frozen `OUTCOMES` value from
  `../evidence/contract.ts` (same reference/order `["pass","fail","unknown",
  "error","not_applicable"]`; never a new or redefined list).
- `ORACLE_KINDS = ["exit_codes"]`, `DEFAULT_ACCEPTED_EXIT_CODES = [0]`,
  `DEFAULT_ORACLE = { kind: "exit_codes", accepted_exit_codes: [0] }`,
  `ISOLATION_POLICIES = ["none", "required"]`,
  `ENVIRONMENT_MODES = ["inherit", "allowlist"]`,
  `ISOLATED_WORKSPACE_AVAILABILITY = "unavailable"`,
  `NOT_EXECUTED_REASONS = ["approval_required_not_granted",
  "isolation_unavailable", "descriptor_input_missing",
  "descriptor_input_unreadable", "descriptor_input_unverified"]`,
  `S2_REUSE_REJECTION_REASONS = ["evidence_basis_not_accepted",
  "receipt_identity_mismatch", "reuse_blocked_identity_unknown"]` (expected
  input ref mismatches use the existing `missing_input`/`mismatched_input`
  codes).
- Deep-frozen default `UNDECLARED_INPUT_IDENTITY = { declared: false,
  entries: [], digest: null }`.
- Exported types `OracleDeclaration`, `EnvironmentIdentity`,
  `ToolIdentity`, `InputIdentity`, `InputIdentityEntry` (`{ path, digest,
  bytes }`), `ArtifactReference`, `ExecutionFact`, `ExecutionFactInput`,
  `ReceiptCompatibilityInput`, `ReceiptCompatibilityResult` and
  `ReceiptIdentityInput` (`{ ref, digest }`).
- `normalizeOracle(value?: unknown): OracleDeclaration`: `undefined` returns
  the frozen default; otherwise input MUST be a plain object with exact keys
  `kind` and `accepted_exit_codes`, `kind === "exit_codes"`,
  `accepted_exit_codes` a non-empty array of unique integers `0..255`;
  returns a deep-frozen declaration with codes sorted ascending (code-unit).
  Invalid input throws an `Error` whose message contains `oracle` (no
  coercion, no unknown-key tolerance).
- `formatOracleAssertions(oracle: OracleDeclaration): string`: exactly
  `"exit==0"` for `[0]`; otherwise `"exit in [<codes joined by \",\">]` using
  the normalized sorted codes (e.g. `"exit in [0,2]"`).
- `evaluateExitOracle(result: { outcome: EvidenceOutcome; message: string;
  exit: number | null }, oracle: OracleDeclaration): { outcome:
  EvidenceOutcome; message: string; exit: number | null }`: if the incoming
  outcome is `"error"`, `"unknown"` or `"not_applicable"` it returns a copy
  unchanged (never pass/fail); otherwise `exit` must be an integer (if
  `null` returns `{ outcome: "error", message: "exit status unavailable",
  exit: null }`), and returns `outcome: "pass"` with message `exit <status>`
  when the code is accepted, else `outcome: "fail"` with the same message.
  The pure helper preserves all five outcomes separately and never maps
  `unknown`/`error`/`not_applicable` to `pass` or `fail`.
- `environmentIdentity(mode: "inherit" | "allowlist", entries:
  ReadonlyArray<readonly [string, string]>): EnvironmentIdentity`: validates
  mode, non-empty variable names and unique names, sorts entries by code-unit
  name, computes `digest = canonicalJsonDigestOf({ domain:
  "check-environment", mode, variables: sortedEntries })` (values hashed,
  never returned), and returns deep-frozen `{ mode, count: sortedEntries.length,
  digest }`. Input order does not change the result.
- `toolIdentity(command: string, resolved_path: string | null): ToolIdentity`:
  validates non-empty `command`; `resolved_path` is `null` or a non-empty
  string; computes `digest = canonicalJsonDigestOf({ domain: "check-tool",
  command, resolved_path })` and returns deep-frozen `{ command, resolved_path,
  digest }`. `resolved_path: null` explicitly marks unresolved/unknown tool
  identity (its digest is still deterministic over the declaration).
- `inputIdentity(entries: ReadonlyArray<InputIdentityEntry>):
  InputIdentity`: requires unique non-empty relative paths, `sha256:[0-9a-f]{64}`
  digests and non-negative integer byte counts; sorts entries by code-unit
  path; computes `digest = canonicalJsonDigestOf({ domain: "check-inputs",
  entries: sortedEntries })`; returns deep-frozen `{ declared: true, entries:
  sorted, digest }`. Input order does not change the result.
- `artifactReference(ref: string, content: string): ArtifactReference`:
  requires non-empty `ref`; returns deep-frozen `{ ref, digest:
  exactBytesDigestOf(content), bytes: Buffer.byteLength(content, "utf8") }`.
- `receiptIdentityInputs(input: { check_id: string; oracle:
  OracleDeclaration; environment: EnvironmentIdentity; tool: ToolIdentity;
  dependency: InputIdentity; inputs: InputIdentity }):
  ReadonlyArray<ReceiptIdentityInput>`: returns deep-frozen ordered refs
  `oracle:<id>` = `canonicalJsonDigestOf({ domain: "check-oracle", oracle })`,
  `isolation:<id>` = `canonicalJsonDigestOf({ domain: "check-isolation",
  isolation: "none" })`, `tool:<id>` = `tool.digest`, `environment:<id>` =
  `environment.digest`, plus `dependency:<id>` = `dependency.digest` only when
  `dependency.declared === true` and `inputs:<id>` = `inputs.digest` only when
  `inputs.declared === true` (in that exact order).
- `createExecutionFact(input: ExecutionFactInput): ExecutionFact`: input
  `{ check_id, outcome, message, exit_status, oracle?: OracleDeclaration,
  environment, tool, dependency, inputs, stdout, stderr }` (stdout/stderr are
  strings; oracle defaults to `DEFAULT_ORACLE`; `isolation` is fixed
  `"none"`; `evidence_basis` fixed `"execution"`; `scoring_policy` fixed
  `"exit-status"`). Validates non-empty `check_id`, `outcome` is a member of
  `PREDICATE_OUTCOMES`, string `message`, integer or null `exit_status`,
  identity object shapes/digest patterns. Builds `oracle_assertions` via
  `formatOracleAssertions(normalized oracle)`, stdout/stderr via
  `artifactReference("stdout:" + id, stdout)` and `artifactReference(
  "stderr:" + id, stderr)`, then `fact_digest = canonicalJsonDigestOf({
  domain: "check-execution-fact", fact: base })` over the fact without
  `fact_digest`. Returns a recursively deep-frozen fact with keys `check_id`,
  `outcome`, `message`, `exit_status`, `oracle`, `oracle_assertions`,
  `scoring_policy`, `evidence_basis`, `isolation`, `environment`, `tool`,
  `dependency`, `inputs`, `stdout`, `stderr`, `fact_digest` (no timestamp,
  schema version or extra fields).
- `receiptCompatibility(input: ReceiptCompatibilityInput):
  ReceiptCompatibilityResult`: input `{ receipt: unknown; descriptor: { id:
  string; accepted_bases?: readonly EvidenceBasis[] }; expected: { oracle;
  environment; tool; dependency; inputs; base_inputs?:
  readonly ReceiptIdentityInput[] } }`. A non-object receipt is incompatible
  with `receipt_identity_mismatch`. Reasons are deterministic `{ code, field }`
  entries sorted by code-unit `code` then `field ?? ""`; compatible iff none:
  1. `accepted_bases` is a non-empty array and receipt `evidence_basis` is not
     a member -> `{ code: "evidence_basis_not_accepted", field:
     "evidence_basis" }`.
  2. Expected identity is unknown (`expected.tool.resolved_path === null`, or
     receipt `execution_identity.environment === "unknown"`, or receipt
     `execution_identity.isolation === "unknown"`) ->
     `{ code: "reuse_blocked_identity_unknown", field: "execution_identity"
     }` (unknown is never inferred equivalent).
  3. Receipt `execution_identity.environment !== expected.environment.digest`
     -> `{ code: "receipt_identity_mismatch",
     field: "execution_identity.environment" }`; receipt
     `execution_identity.isolation !== "none"` -> `{ code:
     "receipt_identity_mismatch", field: "execution_identity.isolation" }`;
     receipt `grading_identity.oracle_assertions !==
     formatOracleAssertions(expected.oracle)` -> `{ code:
     "receipt_identity_mismatch", field:
     "grading_identity.oracle_assertions" }`; receipt
     `grading_identity.scoring_policy !== "exit-status"` -> `{ code:
     "receipt_identity_mismatch", field: "grading_identity.scoring_policy" }`.
  4. Every expected input ref = `(expected.base_inputs ?? [])` followed by
     `receiptIdentityInputs({ check_id: descriptor.id, oracle, environment,
     tool, dependency, inputs })` must exist in receipt `inputs`: missing ->
     `{ code: "missing_input", field: ref }`; present with different digest ->
     `{ code: "mismatched_input", field: ref }` (duplicate refs in receipt:
     any matching digest satisfies, otherwise mismatched).
  Returns deep-frozen `{ compatible: reasons.length === 0, reasons }`.

### Adapter environment, tool and input identity

For every normalized descriptor, the collector computes its identity context
before the reuse decision (a compatible receipt avoids spawning; any declared
input observation needed for compatibility still happens first):

- **Effective environment**: `mode = descriptor.env_allowlist !== undefined ?
  "allowlist" : "inherit"`. In `"allowlist"` mode the child receives exactly an
  env object containing the allowlisted names that are set in `process.env`
  (all values strings; missing names omitted); in `"inherit"` mode the child
  inherits `process.env` unchanged (existing behavior) and the collector emits
  a `environment_inherited` disclosure/reason with `predicate` and `mode`.
  `environmentIdentity(mode, entries)` is computed over the effective
  name/value pairs (allowlisted present pairs, or all defined `process.env`
  pairs); `runBoundedCheckProcess` gains only optional `env?:
  NodeJS.ProcessEnv` passed to `runRawProcess` (omitted in inherit mode) and
  stays oracle-free (existing default `[0]` mapping unchanged); its existing
  three-argument behavior stays identical.
- **Tool identity**: resolve the command to an existing regular file: a
  command containing `/` or absolute is resolved against the contained `cwd`
  (or used as absolute) and `realpathPath`-resolved; a bare command searches
  the effective `PATH` (allowlist env `PATH` only in allowlist mode; inherited
  `process.env.PATH` in inherit mode) split by `delimiter`, taking the first
  existing regular file. Unresolved yields `resolved_path: null` and a
  `tool_identity_unknown` disclosure/reason on execution (spawn then yields
  the existing explicit spawn-error receipt; unknown identity blocks reuse but
  does not skip execution). `toolIdentity(command, resolved_path)` produces
  the identity.
- **Declared dependency/input observation**: for `dependency_paths` (kind
  `"dependency"`) and `input_paths` (kind `"input"`), resolve each path inside
  the real repository root with `resolveContainedRealPath` and observe with
  `observePathEntry` (regular files only; symlinks are link/target-only and not
  followed, bounded reads via existing `MAX_OBSERVED_FILE_BYTES`). A failure
  emits one reason per failing path, sorted by `kind` then `path`, with
  `predicate` and `kind`/`path`: missing -> `descriptor_input_missing`;
  unreadable/bound error -> `descriptor_input_unreadable`; symlink/directory/
  other/containment escape -> `descriptor_input_unverified` (message carries
  detail). Any failure sets collection status `incomplete`, does not reuse and
  does not execute that descriptor, and produces no receipt or fact. All
  observed paths form `inputIdentity([{ path, digest, bytes }])` (dependency
  and input identities computed separately); an omitted field uses
  `UNDECLARED_INPUT_IDENTITY`.

### Approval and isolation policy

- **Runtime approval**: when `descriptor.approval === true` and
  `options.approved !== true`, the descriptor is NOT executed (and no fresh
  receipt is created); emit reason `{ code: "approval_required_not_granted",
  predicate: id, message: ... }`, set collection status `incomplete`, continue
  with later descriptors, and do not add the id to `executed_ids`. When
  `approved === true`, execution proceeds; the packet check keeps the existing
  `approval: true` field unchanged so gate approval semantics do not change.
  Consequently a consumer enforced gate observing a fresh approval-refused
  descriptor reports decision `incomplete` (reasons `observation_incomplete`
  and `observation_incomplete_reason` with `observation_code:
  "approval_required_not_granted"`) rather than `requires_approval`, because no
  pass evidence exists yet; the existing enforced-gate approval assertion in
  `scripts/lib/review-integration.test.mjs` is updated to this refusal
  semantics.
- **Isolation policy**: descriptor `isolation` defaults to `"none"`. No
  isolated workspace implementation exists in this slice; a descriptor with
  `isolation: "required"` is NOT executed and never run unsandboxed; emit
  reason `{ code: "isolation_unavailable", predicate: id, message: ... }`,
  set collection status `incomplete`, continue, and do not add the id to
  `executed_ids`. Closure reports `sandbox: "none"` (never a sandbox claim)
  and `isolated_workspace: "unavailable"`.
- All not-executed refusals (approval, isolation, declared inputs) are
  represented only by reasons plus `incomplete` status and omitted receipt/
  fact; they never produce a `skipped`/`not_applicable`/`unknown` outcome and
  never reuse a receipt when declared input identity could not be observed.
  Reuse of an already compatible trusted receipt (evaluated before approval/
  isolation preconditions) does not execute the command. When a declared input
  is unobservable, the descriptor is refused at context observation before
  approval/isolation preconditions are evaluated (input reasons are emitted
  first; approval/isolation reasons need not also be emitted).

### Oracle, outcomes and receipts

- Every executed descriptor uses its normalized oracle (default
  `accepted_exit_codes: [0]`). `runDescriptor` applies `evaluateExitOracle`
  with the descriptor's normalized oracle to the `DescriptorOutcome`;
  `runBoundedCheckProcess` stays oracle-free; the composed result is: exit
  status in the accepted set -> `pass` (message `exit <status>`), exit status
  outside -> `fail` (message `exit <status>`), and spawn error/timeout/ENOBUFS/
  signal -> `error` regardless of accepted codes. Output digests and bounds, no-shell
  (`shell: false`), contained `cwd`, and existing post-execution re-observation
  checks (working-tree unreadable/unverified, ignored input problems, ignored
  writes/`read_only_effect_violation`, `subject_changed_during_check`) keep
  their current semantics; change-and-restore remains undetectable and is
  documented, not claimed as sandbox protection. The collector still never
  emits `unknown` or `not_applicable`; those remain valid distinct outcomes in
  the pure helper/contract and are never conflated with fail/error/skipped.
- `commandReceipt` keeps the frozen v1 packet/receipt schema and keys. Receipt
  `inputs` order is the existing five refs first unchanged (`command:<id>`
  digest of `{command,args,cwd,timeout_ms,max_output_bytes,effect_class}`,
  `effect_class:<id>` digest of `{effect_class}`, `stdout:<id>` exact-bytes
  sha256 digest, `stderr:<id>` exact-bytes sha256 digest, `result:<id>` digest
  of `{outcome,message,exit}`), followed by `receiptIdentityInputs(...)` in
  order `oracle:<id>`, `isolation:<id>`, `tool:<id>`, `environment:<id>`, and
  `dependency:<id>`/`inputs:<id>` only when declared. Receipt
  `execution_identity` is `{ model: "not_applicable", harness:
  "review-collector@1.0.0", prompt_context: "not_applicable", fixtures_skills:
  reviewedSubject, isolation: "none", environment: environment.digest }`;
  `grading_identity` is `{ oracle_assertions:
  formatOracleAssertions(oracle), rubric: "check:<id>", judge:
  "not_applicable", scoring_policy: "exit-status" }`; `evidence_basis` stays
  `"execution"`, `derived_from` stays `null`, `producer`/`subject`/
  `schema_version` stay unchanged.

### Immutable execution facts and artifact references

For every descriptor whose process was actually spawned (including outcomes
later overridden to `error` by post-run re-observation: working-tree
unverifiable, ignored input unreadable/unverified, `read_only_effect_violation`,
`subject_changed_during_check`, `subject_verification_failed`; never for
pre-spawn refusals, `ignored_snapshot_failed`, or reused receipts), the
collector creates one `ExecutionFact` via `createExecutionFact` using exactly
the receipt's final outcome/message/exit and stdout/stderr strings (post-run
receipts that intentionally discard stdout/stderr/exit use the same empty/
null values in the fact). `createExecutionFact` produces exact-bytes
`ArtifactReference`s (`stdout:<id>`, `stderr:<id>`, digest, byte length)
without storing artifact content or writing any store; the `collection.facts`
array (new additive field on the collection result) contains these deep-frozen
facts sorted by `check_id` (code-unit ascending), and is present even when
empty. No other collection field is removed or renamed; packet content remains
valid under the unchanged `validatePacket`. `collection.facts` is
consumer-visible (including through serialized `review-packet --json`
outputs) and therefore discloses `tool.resolved_path` as its only
host-specific path, environment digests for values (never variable values),
repository-relative paths, digests and outcome/message/exit; it never contains
artifact content and performs no store or bundle write.

### Compatibility-based receipt reuse

Existing receipt base validation stays: `validateReceipt(receipt, {
trustedProducers, subject: reviewedSubject, policyDigest })`; failures emit
their existing error codes with `receipt` (and `field`) as before;
`unused_receipt` for no matching declared predicate and
`ambiguous_existing_receipt` for multiple providers keep existing shapes.
For a descriptor with a unique candidate receipt:
`receiptCompatibility` is called with `base_inputs` containing only the
existing `command:<id>` and `effect_class:<id>` expected digests and the
computed context (oracle, environment, tool, dependency, inputs). Any returned
reason emits a collector reason `{ code, predicate: descriptor.id, receipt:
receipt.id, field: reason.field ?? null, message: "receipt not reused: <code>"
}` (codes `evidence_basis_not_accepted`, `reuse_blocked_identity_unknown`,
`receipt_identity_mismatch`, `missing_input`, `mismatched_input`), excludes
that receipt from evidence and falls through to the descriptor's approval/
isolation preconditions and fresh execution. A receipt is a candidate for
every predicate its `results` name; compatibility is evaluated per
descriptor, and a receipt that fails compatibility for any of its declared
predicates is excluded from evidence as a whole, those predicates re-execute
fresh, and no partially reused receipt is retained (fail-closed). The receipt
is reused (existing `reused_receipt` reason with `receipt`, sorted
`predicates`, `basis`; receipt added once to evidence) iff compatible, its
identity context was observed successfully, no descriptor input is unavailable
and the candidate is unambiguous. A legacy receipt lacking identity inputs
(environment/isolation still `"unknown"`) is therefore rejected with
`reuse_blocked_identity_unknown` together with `missing_input`/
`receipt_identity_mismatch` reasons as applicable, and the check re-executes.

### Closure, reasons/disclosures and collection shape

`collection.closure` keeps existing fields/values (`subject`, `symlinks`,
`gitlinks`, `ignored_generated_config`, `sandbox: "none"`, `executed_ids`)
and fields `environment_identity`, `dependency_identity`,
`ignored_relevant_closure` plus new `tool_identity` and
`isolated_workspace: "unavailable"`. Identity closure values are computed from
the newly executed facts: with no facts all four identity fields are
`"unknown"`; otherwise (reused receipts are not closure facts; their observed
identity appears only in the receipt and is reported here as `"unknown"` by
design):
- `environment_identity` is `"observed:" + canonicalJsonDigestOf({ domain:
  "check-closure-environment", entries: sorted [{ check_id, digest:
  fact.environment.digest }] })` (always observed when a fact exists);
- `tool_identity` is observed with the analogous domain
  `"check-closure-tool"` over `fact.tool.digest` iff every fact has
  `tool.resolved_path !== null`, else `"unknown"`;
- `dependency_identity` is observed with domain `"check-closure-dependency"`
  over `fact.dependency.digest` iff every fact has `dependency.declared ===
  true`, else `"unknown"`;
- `ignored_relevant_closure` is observed with domain `"check-closure-inputs"`
  over `fact.inputs.digest` iff every fact has `inputs.declared === true`,
  else `"unknown"`.

After execution/reuse the collector records (via the existing
record() reasons+disclosures mechanism, in this order) one code per identity:
`environment_identity_observed` or `environment_identity_unknown`,
`tool_identity_observed` or `tool_identity_unknown`,
`dependency_identity_observed` or `dependency_identity_unknown`,
`relevant_input_closure_observed` or `ignored_input_closure_unknown`, each
with the closure value field and a deterministic message (identity messages
keep a "not a sandbox" note). The unconditioned upfront
`environment_identity_unknown`/`dependency_identity_unknown`/
`ignored_input_closure_unknown` records are replaced by these post-collection
codes; the existing pinned test assertion expecting
`environment_identity_unknown` for an executed check is updated to the
observed code, while dependency-undeclared and ignored-undeclared checks keep
their `*_unknown` codes. `env_allowlist` absent also records
`environment_inherited` per descriptor before execution. Reasons/disclosures
remain deterministic (code-unit ordering where sorted; fixed record order for
collection-level entries).

## Open Questions

None.

## Accepted Risks

- Tool identity is an observed executable path resolution (no version query
  process, no binary content hash) and dependency/relevant-input identity is
  bounded to explicitly declared repository-relative regular files; undeclared
  dependency/input closure remains explicitly `"unknown"` rather than
  inferred. Environment identity hashes effective name/value pairs without
  claiming host isolation. These limits are recorded in the boundary doc;
  owner: @ricardowendell; scope: V2.34.0 #135 S2.
- No isolated workspace exists; `isolation: "required"` is always refused with
  `isolation_unavailable` until a later approved slice implements it, and
  change-and-restore mutations remain undetectable (non-sandbox boundary
  unchanged); owner: @ricardowendell; scope: V2.34.0 #135 S2.
- `ExecutionFact` is in-memory only (`collection.facts`); no store artifact
  write or schema family is added, so artifact content remains only in the
  receipt digests/fact references until a concrete consumer exists; owner:
  @ricardowendell; scope: V2.34.0 #135 S2.

## Prompt Notes

- Requirements: pure strict-TS `src/capabilities/check/facts.ts` exporting
  unchanged five outcomes, oracle/environment/tool/input identity helpers,
  artifact refs, deep-frozen `createExecutionFact`, `receiptIdentityInputs`
  and `receiptCompatibility`; extend only `git-observation.ts` with optional
  descriptor `env_allowlist`/`oracle`/`isolation`/`dependency_paths`/
  `input_paths`, `approved` option, observed identities, exit-code oracle,
  runtime approval and isolation-unavailable refusals, immutable
  `collection.facts`, observed closure identity, and compatibility-based
  receipt reuse; update `scripts/lib/review-collector.test.mjs` fixtures/
  assertions, update `scripts/lib/review-integration.test.mjs` approval-refusal
  expectation to `incomplete` refusal semantics and
  `docs/analysis/evidence/collector-boundary.md`; no new
  adapter/gate/CLI/schema/contract version/store/dependency/wrapper/catalog/
  glossary/policy/horizon/prompt/fixture changes; only eleven declared files
  (four frozen-hash suites update only their mutual/collector/integration pins;
  integration suite updates only the approval-refusal assertion);
  Results/status updated after gates.
- Entities: `src/adapters/evidence/git-observation.ts`, `filesystem-io.ts`,
  `src/capabilities/check/facts.ts`, `src/capabilities/check/facts.test.ts`,
  `src/capabilities/evidence/{contract,eligibility,review-gate,bundle}.ts`,
  `scripts/lib/review-collector.test.mjs`,
  `docs/analysis/evidence/collector-boundary.md`,
  `docs/analysis/architecture/check-harness-owner-map.md`.
- Approach: implement pure facts helper and tests; extend descriptor
  normalization and adapter execution/reuse/facts/closure; update boundary doc
  and collector tests; run all declared gates in the worktree; record exact
  Results and `status: implemented`; commit locally.
- Structure: spec, pure capability, pure test, adapter extension, adapter
  test, boundary doc.
- Operations: Step 1 read owner-map GAP-3/4/5, collector and boundary doc;
  Step 2 pure facts helper + tests; Step 3 adapter normalization/context/
  execution/oracle/facts/reuse/closure; Step 4 boundary doc + temp-Git adapter
  tests; Step 5 gates + Results/status; Step 6 local commit.
- Norms: fail closed on unknown identity, no silent outcome conflation, no
  sandbox claim, deterministic code-unit sorting, frozen schemas untouched,
  explicit reason codes, honest boundary documentation.
- Safeguards: only eleven declared files (four frozen-hash suites update only
  the collector/integration/mutual hash pins; integration suite updates only
  the approval-refusal assertion); never edit contracts, eligibility,
  review-gate, bundle, store, wrappers, CLI scripts, catalog, spec contract,
  glossary, policy, horizon, package/lockfile, CI, prompts or fixtures; stop
  and report if a frozen schema change appears required.
- Tests: pure facts tests, extended collector tests, related evidence suites,
  typecheck, boundaries, lint:code, catalog, docs-assurance, evidence,
  spec-contract, spec-check, full selftest.

## Acceptance Criteria

1. `src/capabilities/check/facts.ts` is a pure strict-TS module with no
   Node-built-in/scripts/adapter/CLI/dependency import, reusing the unchanged
   `OUTCOMES`/`EVIDENCE_BASES` and bundle exact-bytes/canonical-JSON digests,
   exporting the frozen oracle/environment/tool/input/isolation/artifact/fact
   constants and helpers per **Contract**, including `normalizeOracle`,
   `formatOracleAssertions`, `evaluateExitOracle`, `environmentIdentity`,
   `toolIdentity`, `inputIdentity`, `artifactReference`,
   `receiptIdentityInputs`, deep-frozen `createExecutionFact` and
   `receiptCompatibility`; `facts.test.ts` is model-free and covers
   determinism/order, default and custom oracle, five-outcome separation,
   artifact digests/bytes, immutability, undeclared vs observed identity,
   compatibility accept/reject cases (accepted basis, unknown identity,
   missing/mismatched inputs, identity fields) with no filesystem/subprocess.
2. `src/adapters/evidence/git-observation.ts` validates the closed optional
   descriptor fields (`env_allowlist`, `oracle`, `isolation`,
   `dependency_paths`, `input_paths`) and `approved`, passes exactly the
   allowlisted environment in allowlist mode and inherits explicitly in
   inherit mode, observes environment/tool/dependency/input identity, applies
   the declared exit-code oracle, enforces runtime approval and
   isolation-unavailable refusals with `incomplete` status and no fabricated
   receipt/outcome, records `descriptor_input_missing|unreadable|unverified`
   failures without execution, emits observed closure identity fields and
   reason/disclosure codes, returns deep-frozen deterministic
   `collection.facts` with exact-bytes artifact references, and reuses
   receipts only when `receiptCompatibility` accepts subject/policy/base-inputs
   + tool/oracle/environment/isolation/dependency/input identity and accepted
   evidence basis; unrelated descriptor/fixture/ignored/symlink/gitlink/no-
   shell/timeout/output/re-observation semantics and frozen packet/receipt
   schemas stay unchanged.
3. `scripts/lib/review-collector.test.mjs` stays model-free with temp Git
   fixtures exercising missing vs unreadable, symlink/gitlink/ignored
   policies, shell refusal, timeout/output bounds, environment allowlist and
   inheritance disclosure, approval refusal and granted execution, isolation
   refusal, custom/default oracle outcomes, identity unknown-vs-observed,
   mutation re-observation limit, stale/policy/identity/basis compatibility
   rejection and fresh re-execution, not-executed reasons with no sixth
   outcome, `collection.facts` artifact refs/digests and closure codes;
   `docs/analysis/evidence/collector-boundary.md` accurately documents all new
   semantics and limits (including no sandbox/change-and-restore).
4. All declared gates pass in the worktree; only the eleven declared files
   change (the four frozen-hash suites update only the collector/integration/
   mutual hash pins; the integration suite updates only the approval-refusal
   assertion); `contract.ts`, `eligibility.ts`, `review-gate.ts`, `bundle.ts`,
   `store.ts`, `filesystem-io.ts`, wrappers, CLI scripts, catalog, spec
   contract, glossary, policy, horizon manifest, prompts, fixtures,
   package/lockfile, CI and existing contracts stay unchanged.
5. This spec carries updated Results and `status: implemented`, and
   `spec-check` holds against the declared base.

## Results

Implemented 2026-12-25 in worktree
`pdlc/SPEC-0244-bounded-check-observation-execution-facts-and-named-predicate-outcomes`
on the scope-amended spec (`sha256:08dc9885…`). Added the pure strict-TS
bounded check facts helper (`src/capabilities/check/facts.ts`) and its
model-free suite (`src/capabilities/check/facts.test.ts`), extended the
existing bounded effect owner (`src/adapters/evidence/git-observation.ts`)
with explicit descriptor environment allowlist/runtime approval/isolation
policy, observed environment/tool/declared-input identity, known per-check
exit-code oracles, immutable in-memory execution facts with exact-bytes
artifact references, fail-closed compatibility-based receipt reuse and
observed/unknown closure identity, extended `scripts/lib/review-collector.test.mjs`
with temp-Git coverage, updated `docs/analysis/evidence/collector-boundary.md`,
and applied only the authorized hash-pin fixed point plus the approval-refusal
expectation in `scripts/lib/review-integration.test.mjs` (decision `incomplete`
with `observation_incomplete` and `observation_incomplete_reason` carrying
`observation_code: "approval_required_not_granted"`). The four frozen-hash
suites update only their mutual `review-collector.test.mjs` /
`assurance-domain-typed.test.mjs` / `review-schema-parity.test.mjs` (and
`assurance-domain-typed.test.mjs`'s `review-integration.test.mjs`) pins; no
other assertion, schema, contract, store, wrapper, catalog, policy, prompt,
fixture, dependency or lockfile changed.

All declared gates passed in the worktree:

- `node --test src/capabilities/check/facts.test.ts` — pass (14/14).
- `node --test scripts/lib/review-collector.test.mjs` — pass (34/34).
- `node --test scripts/lib/evidence-adapter-domains.test.mjs` — pass (9/9).
- `node --test scripts/lib/evidence-assurance-comparison.test.mjs` — pass (1/1).
- `npm run --silent typecheck` — pass (no output).
- `npm run --silent boundaries` — pass (`no dependency violations found (197 modules, 615 dependencies cruised)`).
- `npm run --silent lint:code` — pass (`85 findings across 74 files match 85 explicit baseline entries; 0 new, 0 stale`).
- `node scripts/check-catalog.mjs` — pass (`20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings`).
- `node scripts/check-docs-assurance.mjs` — pass (`7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings`).
- `node scripts/check-evidence.mjs` — pass (`6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b`).
- `node scripts/spec-contract.mjs --spec docs/specs/active/SPEC-0244-bounded-check-observation-execution-facts-and-named-predicate-outcomes.md` — pass (`SpecReadiness SPEC-0244: READY`, no findings).
- `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0244-bounded-check-observation-execution-facts-and-named-predicate-outcomes.md --base main` — pass (pre-commit working-tree diff warnings only, cleared after commit).
- `npm run --silent selftest` — pass (exit 0; 1759 passing check marks, 0 failures; sensor parity 2/2).

No model, network, paid draw or live check execution ran; no behavioural
evals were invoked.
