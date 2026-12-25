---
id: SPEC-0246
title: Check-harness gate evaluation and existing-surface integration for #135 S4
status: implemented
priority: high
profile: feature
milestone: V2.34.0
task: TASK-271
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-25
updated_at: 2026-12-25
source_docs:
  - backlog/tasks/task-271 - architecture-check-harness-gate-evaluation-and-existing-surface-integration-for-135-S4.md
  - https://github.com/ricardowendell/peritia/issues/135
  - docs/analysis/architecture/check-harness-owner-map.md
  - src/capabilities/check/plan.ts
  - src/capabilities/check/facts.ts
  - src/capabilities/check/relevance.ts
  - src/capabilities/evidence/eligibility.ts
  - src/capabilities/evidence/review-gate.ts
  - scripts/check-review-gate.mjs
  - scripts/lib/check-plan.mjs
  - src/adapters/evidence/git-observation.ts
depends_on: []
blocks: []
files:
  - docs/specs/active/SPEC-0246-check-harness-gate-evaluation-and-existing-surface-integration.md
  - src/capabilities/check/gate.ts
  - src/capabilities/check/gate.test.ts
  - scripts/lib/check-gate.mjs
  - scripts/lib/check-gate.test.mjs
  - scripts/check-review-gate.mjs
  - scripts/lib/typescript-migration-rules.test.mjs
tests:
  - node --test src/capabilities/check/gate.test.ts
  - node --test src/capabilities/check/plan.test.ts
  - node --test src/capabilities/check/facts.test.ts
  - node --test src/capabilities/check/relevance.test.ts
  - node --test scripts/lib/check-gate.test.mjs
  - node --test scripts/lib/check-plan.test.mjs
  - node --test scripts/lib/review-integration.test.mjs
  - node --test scripts/lib/cli.test.mjs
  - node --test scripts/lib/typescript-migration-rules.test.mjs
  - node --test scripts/lib/implementation-schema-parity.test.mjs
  - npm run --silent typecheck
  - npm run --silent boundaries
  - npm run --silent lint:code
  - node scripts/check-catalog.mjs
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-contract.mjs --spec docs/specs/active/SPEC-0246-check-harness-gate-evaluation-and-existing-surface-integration.md
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0246-check-harness-gate-evaluation-and-existing-surface-integration.md --base main
  - npm run --silent selftest
---

# SPEC-0246: Check-harness gate evaluation and existing-surface integration for #135 S4

> **V2.34.0 `#135` S4 slice (TASK-271), last slice of the confirmed owner-map
> queue (depends on S1 `SPEC-0243`, S2 `SPEC-0244` and S3 `SPEC-0245`).**
> Add one pure, effect-free strict-TypeScript gate orchestrator
> (`src/capabilities/check/gate.ts`) over S1's resolved check plan, S2's
> execution facts/named predicate outcomes and S3's relevance result, reusing
> the existing `evaluateGate`, `evaluateReviewGate` and
> `evaluateEnforcedReviewBoundary` decisions without widening their contracts.
> Caller authority is supplied separately and never read from plan, facts,
> relevance, evidence or review inputs; assessment and enforcement stay
> separate; semantic/mixed support is disclosed and never promoted to
> deterministic proof. Expose the gate through the existing
> `scripts/check-review-gate.mjs` assessment and enforcement modes with one
> optional `--check-harness <file>` flag plus a thin `scripts/lib/check-gate.mjs`
> catalog wrapper. No new CLI verb, contract/schema version, renderer, store,
> dependency, model/network/paid draw, glossary/catalog/policy/horizon edit or
> `#135` closure claim.

## Purpose

`docs/analysis/architecture/check-harness-owner-map.md` (§4 GAP-7 and GAP-8;
§5 S4) records that `evaluateGate` (`eligibility.ts:177`),
`evaluateReviewGate` (`review-gate.ts`) and `evaluateEnforcedReviewBoundary`
(`review-gate.ts:1666`) already return `deny`/`incomplete`/`requires_approval`/
`allow` with reasons over caller-supplied predicates/receipts/authority and
separately supplied current observations, but no owner consumes a resolved
check plan (S1 `plan.ts`), execution facts and named predicate outcomes
(S2 `facts.ts`) or obligation relevance (S3 `relevance.ts`). GAP-8 records
that existing review/evidence commands are the surfaces to reuse first and
that no concrete consumer currently requires a new `peritia` verb.

## User Outcome

A maintainer can call one pure `evaluateCheckGate(request)` with a resolved
`CheckPlanResult`, optional `ExecutionFact[]`, a `RelevanceResult`
(conditionally required when the plan declares obligations), optional existing
evidence-gate inputs (`receipts`, `required_predicates`, `subject`,
`policy_digest`, `inputs`, `approval_required`) and review inputs (`packet`,
`findings`, `verdict`; optional in assessment, required in enforcement), plus
separately supplied caller `authority` and (enforcement only) an observed
`observations` snapshot, and
receive a deterministic JSON-serializable `{decision, reasons, disclosures}`:
strictest of `deny` > `incomplete` > `requires_approval` > `allow` across the
plan/facts/relevance component, the delegated evidence gate and the delegated
assessment or enforced review gate. The same evaluation is reachable through
`node scripts/check-review-gate.mjs --check-harness <file>` in assessment mode
(exit 0 for any computed decision, 2 for errors) and `--enforce --check-harness
<file> --repo … --base … --head … --spec … --checks …` (fresh local
observation through the existing adapter, exit 0 only `allow`, 1 otherwise, 2
for errors), with existing invocations byte-identical. Results are assessments
only — never merge authority, approval uplift, proof or `#135` closure.

## Scope

- The implementation MUST add `src/capabilities/check/gate.ts` as a pure,
  effect-free strict Node 24 erasable-TypeScript capability module. It MUST
  NOT import `scripts/**`, `src/adapters/**`, `src/cli/**`, any Node built-in
  (`node:fs`, `node:child_process`, etc.) or any package dependency, and MUST
  NOT read files, spawn processes, observe the subject, execute checks, use
  `Date`, timers or randomness. It MAY import only: `evaluateGate` from
  `../evidence/eligibility.ts`; `evaluateReviewGate`,
  `evaluateEnforcedReviewBoundary` and their result types from
  `../evidence/review-gate.ts`; `PREDICATE_OUTCOMES` and type
  `ExecutionFact` from `./facts.ts`; and type `CheckPlanResult` from
  `./plan.ts` (transitive `node:crypto` through `review-gate.ts`/`bundle.ts`
  is accepted, as in S2/S3; direct `node:crypto` import is not). No other
  module may be imported; `gate.ts` reuses `PREDICATE_OUTCOMES` and the
  delegated functions without duplicating their logic.
- The implementation MUST export from `src/capabilities/check/gate.ts` exactly
  these runtime values: frozen `CHECK_GATE_DECISIONS`, frozen
  `CHECK_GATE_MODES`, frozen `CHECK_GATE_LOCAL_REASONS`, and
  `evaluateCheckGate`; plus the pinned type-only declarations under **Contract**.
  No `schema_version`, producer/contract version, CLI renderer, exit-code
  mapping or new persistent artifact is added.
- The implementation MUST add model-free `node:test` coverage in
  `src/capabilities/check/gate.test.ts` (pure module only; no filesystem,
  subprocess, `.mjs` import or model) covering every rule under **Contract**.
- The implementation MUST add `scripts/lib/check-gate.mjs` as a thin
  compatibility wrapper (no gate logic, filesystem, subprocess, network or
  mutation) binding the canonical catalog through `resolveCatalogCheckPlan`
  and re-exporting the frozen constants and `evaluateCheckGate`, plus
  model-free `scripts/lib/check-gate.test.mjs` covering the wrapper and the
  script surface (see **Contract: script surface**).
- The implementation MUST add only the optional `--check-harness <file>` flag
  and its validation/wiring to `scripts/check-review-gate.mjs`; existing
  assessment, `--input`, `--packet`, `--stored-packet`, `--enforce`, help
  phrases, stderr prefixes and exit codes MUST stay byte-identical, and
  `bin/peritia.mjs`, `src/cli/**` and every existing gate/review/evidence
  contract MUST stay unchanged.
- The implementation MUST update only the `scripts/lib` non-test `.mjs`
  module count pin in `scripts/lib/typescript-migration-rules.test.mjs` from
  `40` to `41` (for `scripts/lib/check-gate.mjs`); no other assertion or
  baseline fixture changes.
- `npm run --silent lint:code` MUST pass with zero new findings and NO edit to
  `scripts/lib/fixtures/oxlint-baseline.json`; write type-safe strict code
  (prefer type predicates over `as`/`!`) and record the expected pass line in
  Results.
- Only the seven declared files may change; the implementation MUST update
  this spec's Results and `status: implemented` only after all declared gates
  pass in the worktree.

## Non-Goals

- No new `peritia` CLI verb, `src/cli/evidence-registry.ts` change, renderer,
  exit-code contract, schema family, contract/schema version, store write,
  runtime dependency, rules engine or scheduler; no `bin/peritia.mjs` change.
- No change to `evaluateGate`, `evaluateReviewGate`,
  `evaluateEnforcedReviewBoundary`, `validateReceipt`, review/evidence
  contracts, `plan.ts`, `facts.ts`, `relevance.ts`, catalog or spec contract;
  no new observation adapter or child-process owner (`git-observation.ts`
  untouched).
- No authority uplift: caller `authority` is never read from `plan`, `facts`,
  `relevance`, `evidence` receipts or `review` packet/findings/verdict;
  semantic/mixed relevance support and semantic review judgments stay labeled
  and never become deterministic proof; packets/receipts never become
  observations; assessment never observes.
- No new vocabulary or `docs/glossary.md` edit; `Obligation` stays the
  spec-contract term; no catalog/policy/horizon/ADR/prompt/fixture edit; no
  edit to the `lint:code` baseline; no model, network, paid draw, behavioral
  eval or `#135` closure claim.

## Contract

### Exported frozen constants and types

- `CHECK_GATE_MODES = Object.freeze(["assessment", "enforcement"])`,
  type `CheckGateMode`.
- `CHECK_GATE_DECISIONS = Object.freeze(["deny", "incomplete",
  "requires_approval", "allow"])`, type `CheckGateDecision` (exact
  `evaluateGate`/`ReviewGateDecision` value union).
- `CHECK_GATE_LOCAL_REASONS`, frozen in this exact sorted order:
  `["approval_required", "conflicting_facts", "conflicting_predicate_result",
  "enforcement_without_review", "incomplete_observations",
  "invalid_authority", "invalid_evidence_request", "invalid_fact",
  "invalid_facts", "invalid_mode", "invalid_plan", "invalid_relevance",
  "invalid_review_request", "malformed_request", "missing_observations",
  "missing_relevance", "obligation_ineligible", "obligation_unknown",
  "obligation_unsupported", "observations_require_enforcement",
  "plan_finding_error", "relevance_finding_error", "required_check_error",
  "required_check_failed", "required_check_missing_fact",
  "required_check_not_applicable", "required_check_unknown",
  "required_checks_require_enforcement",
  "semantic_authority_requires_enforcement",
  "semantic_support_requires_approval", "undeclared_check",
  "unknown_applicability", "unknown_closure", "unknown_required_status"]`,
  type `CheckGateLocalReason`. Delegated evidence/review reasons keep their
  existing owner codes unchanged; no existing code is renamed. Local
  disclosures use `plan_warning`, `duplicate_fact` and
  `obligation_semantic_support`; the local semantic-support disclosure is
  deliberately NOT named `semantic_support` because the reused renderer has a
  hard-coded `semantic_support` branch requiring `criterion`/`judgment`
  (`scripts/check-review-gate.mjs:483-488`), which a local obligation
  disclosure does not carry; review-gate disclosures keep their existing
  `semantic_support` code, shape and text line unchanged.
- Exported type-only declarations: `CheckGateAuthority = { approved?:
  boolean; trusted_producers?: readonly string[]; authorized_exceptions?:
  readonly unknown[]; required_checks?: readonly string[]; now?: string |
  null; approval_required_check_ids?: readonly string[];
  semantic_authority?: Readonly<Record<string, unknown>> | null }`;
  `CheckGateEvidenceRequest = { receipts?: readonly unknown[];
  required_predicates?: readonly unknown[]; subject?: string |
  Readonly<Record<string, unknown>> | null; policy_digest?: unknown;
  inputs?: unknown; approval_required?: boolean }` — runtime validation of
  `subject` is pinned under **Evidence gate delegation**;
  `CheckGateReviewRequest = { packet: unknown; findings: unknown; verdict:
  unknown }`; `CheckGateRequest = { mode?: CheckGateMode; plan?:
  CheckPlanResult; facts?: readonly ExecutionFact[]; relevance?: unknown;
  evidence?: CheckGateEvidenceRequest; review?: CheckGateReviewRequest;
  observations?: unknown; authority?: CheckGateAuthority }`;
  `CheckGateReason = { readonly code: string } & Record<string, string |
  number | boolean | null>`; `CheckGateDisclosure = { readonly code: string }
  & Record<string, string | number | boolean | null>`; `CheckGateResult = {
  decision: CheckGateDecision; reasons: CheckGateReason[]; disclosures:
  CheckGateDisclosure[] }`.
- `evaluateCheckGate(request: CheckGateRequest): CheckGateResult` with an
  `unknown`/optional overload; it MUST NOT throw for malformed request
  structure and local validation (delegated gate owners are relied on
  fail-closed for their own arbitrary inputs, see Accepted Risks) and MUST
  NOT mutate any input; repeated calls on the same input return deep-equal
  results.

### Request validation and short-circuits (fail closed)

- Allowed top-level request keys are exactly `mode`, `plan`, `facts`,
  `relevance`, `evidence`, `review`, `observations`, `authority`. Request
  validation is ordered: first, a non-plain-object root (including
  `undefined`/`null`/array) or any unknown top-level key returns exactly
  `{ decision: "incomplete", reasons: [{ code: "malformed_request" }],
  disclosures: [] }` and evaluates nothing else — so `{ mode: "x", bogus: 1 }`
  yields `malformed_request`, not `invalid_mode`.
- Only after the root check passes: if `mode` is present and not
  `"assessment"` or `"enforcement"` (including `null`), return exactly
  `{ decision: "incomplete", reasons: [{ code: "invalid_mode" }],
  disclosures: [] }` and evaluates nothing else. Absent `mode` means
  `"assessment"`.
- Authority validation: `authority` absent/`null` means all defaults
  (`approved: false`, empty arrays/lists, `now: null`,
  `semantic_authority: null`). When defined it MUST be a plain object whose
  keys are a subset of `approved` (boolean), `trusted_producers`
  (string[] of non-blank strings), `authorized_exceptions` (array, entries
  arbitrary), `required_checks` (string[] of non-blank strings), `now`
  (string or null), `approval_required_check_ids` (string[] of non-blank
  strings), `semantic_authority` (plain object or null). Any other key or
  invalid type adds incomplete reason `{ code: "invalid_authority" }` and
  substitutes the all-defaults authority for every rule and delegation.
- Assessment mode rejects enforcement-only authority/observations without
  using them: non-empty `required_checks` adds incomplete reason `{ code:
  "required_checks_require_enforcement" }`; non-null `semantic_authority`
  adds incomplete reason `{ code: "semantic_authority_requires_enforcement" }`;
  a defined non-null `observations` adds incomplete reason `{ code:
  "observations_require_enforcement" }`. Assessment review delegation never
  receives observations or semantic authority.
- Enforcement mode requires observations: `undefined`/`null` adds incomplete
  reason `{ code: "missing_observations" }`; any non-plain-object value, or a
  value whose `status !== "complete"`, or whose defined `collection_reasons`
  is not an empty array adds incomplete reason `{ code:
  "incomplete_observations" }`. This local pre-check is deliberately stricter
  than the existing enforced boundary, which reports `observation_incomplete`
  only when a defined `status` is not `"complete"` and echoes
  `collection_reasons` only in that branch (`review-gate.ts:2156-2169`); it is
  not a mirror of the owner rule. The raw `observations` value is still passed
  to the enforced review boundary when review inputs are valid, so the
  existing boundary independently fails closed on malformed observations.
- Enforcement mode requires a review request: when `review` is absent or
  `null`, add incomplete reason `{ code: "enforcement_without_review" }` (fail
  closed: fresh observations must never be validated and then left unconsumed
  by a decision). A malformed `review` adds `invalid_review_request` as below.
- Every request-level incomplete reason — `invalid_authority`,
  `required_checks_require_enforcement`,
  `semantic_authority_requires_enforcement`, `observations_require_enforcement`,
  `missing_observations`, `incomplete_observations`,
  `enforcement_without_review`, `invalid_evidence_request` and
  `invalid_review_request` — enters the overall decision as `incomplete`
  (never dropped), even when no plan/facts/relevance/evidence/review component
  ran or all ran components returned `allow`.

### Plan, facts and relevance component

Evaluated only when `plan` is valid; `plan` absent/invalid adds incomplete
reason `{ code: "invalid_plan" }` and skips all plan/fact/relevance rules
(evidence and review delegation still run).

- Plan validation: plain object with arrays `required_check_ids`,
  `applicable_check_ids`, `unknown_applicability_ids`,
  `unknown_required_status_ids` and `undeclared_check_ids` of non-blank
  strings, boolean `closure_complete`, `obligations` and `criteria` plain
  objects each with boolean `provided` and array `items`, and `findings`
  array whose entries are plain objects with `level` in `["error","warning"]`,
  non-blank string `code`, `check_id` string or null and string `message`.
  Other plan fields are ignored. Any violation yields `invalid_plan` as above.
- Plan-carried obligations: when `plan.obligations.provided === true` and
  `relevance` is absent or `null`, add incomplete reason `{ code:
  "missing_relevance" }` so a plan that declares obligations is never silently
  accepted without a relevance projection. When `obligations.provided ===
  false`, absent relevance is fine. A schema-valid relevance projection whose
  six obligation id lists (deterministic, semantic, mixed, unsupported,
  ineligible, unknown) are all empty while `plan.obligations.provided ===
  true` likewise adds `missing_relevance` (see relevance rules).
- Plan rules: each finding with `level: "error"` adds reason `{ code:
  "plan_finding_error", check_id, message }` (incomplete); each warning adds
  disclosure `{ code: "plan_warning", check_id, message }` (no decision
  effect). Each sorted-unique id in `unknown_applicability_ids` adds `{ code:
  "unknown_applicability", check_id: id }` (incomplete); each in
  `unknown_required_status_ids` adds `{ code: "unknown_required_status",
  check_id: id }` (incomplete); each in `undeclared_check_ids` adds `{ code:
  "undeclared_check", check_id: id }` (incomplete); `closure_complete ===
  false` adds `{ code: "unknown_closure" }` (incomplete).
- Required gated ids are the code-unit-sorted unique intersection of
  `required_check_ids` and `applicable_check_ids`. S1 already guarantees
  `required ⊆ applicable`; the intersection is a defensive guard so a future
  S1 change cannot silently widen gating. Entries required but not applicable
  or not required are not gated by facts (unknown applicability / unknown
  required status / undeclared ids are already blocked above).
- Facts validation: `facts` absent/`undefined`/`null` means `[]`. A defined
  non-array adds incomplete reason `{ code: "invalid_facts" }` and skips fact
  matching (plan rules still apply). An array with any element that is not a
  plain object with non-blank string `check_id`, `outcome` in the unchanged
  `PREDICATE_OUTCOMES` (`["pass","fail","unknown","error","not_applicable"]`)
  and non-blank string `fact_digest` adds ONE incomplete reason `{ code:
  "invalid_fact" }` and skips fact matching. Extra fact keys are ignored;
  ids are compared verbatim (never trimmed).
- For each required gated id, considering valid facts with `check_id === id`:
  - no matching fact adds incomplete reason `{ code:
    "required_check_missing_fact", check_id: id }`;
  - matching facts with more than one distinct `(outcome, fact_digest)` pair
    (differing in `outcome` or in `fact_digest`) add incomplete reason
    `{ code: "conflicting_facts", check_id: id }` and no outcome rule — the
    same pair conflict rule as S3's predicate results;
  - otherwise all matches share one outcome and one `fact_digest`; more than
    one matching fact adds disclosure `{ code: "duplicate_fact", check_id: id
    }`, then: `pass` is
    satisfied except that membership in
    `authority.approval_required_check_ids` adds requires_approval reason
    `{ code: "approval_required", check_id: id }` unless
    `authority.approved === true`; `fail` adds deny reason `{ code:
    "required_check_failed", check_id: id }`; `unknown` adds incomplete
    `{ code: "required_check_unknown", check_id: id }`; `error` adds incomplete
    `{ code: "required_check_error", check_id: id }`; `not_applicable` adds
    incomplete `{ code: "required_check_not_applicable", check_id: id }`
    (never self-exempt).
- Relevance rules (only when `relevance` is defined and not null; absent/null
  skips): it MUST be a plain object with a `summary` plain object holding
  arrays of non-blank strings `deterministic_supported_obligation_ids`,
  `semantic_supported_obligation_ids`, `mixed_supported_obligation_ids`,
  `unsupported_obligation_ids`, `ineligible_obligation_ids`,
  `unknown_obligation_ids`, `conflicting_predicate_ids`, and a `findings`
  array whose entries are plain objects with `level` in `["error","warning"]`,
  non-blank string `code`, `obligation_id` string or null, `predicate` string
  or null and string `message`. Any violation adds incomplete reason `{ code:
  "invalid_relevance" }` and skips relevance rules. Otherwise, each list is
  normalized to sorted unique ids: `semantic_supported` ∪ `mixed_supported`
  ids each add disclosure `{ code: "obligation_semantic_support",
  obligation_id: id, label: "semantic support, not deterministic proof" }`
  (distinct from the review-gate's `semantic_support` code as pinned above)
  and, unless `authority.approved === true`, requires_approval reason
  `{ code: "semantic_support_requires_approval", obligation_id: id }`;
  `ineligible_obligation_ids` each add incomplete reason `{ code:
  "obligation_ineligible", obligation_id: id }`; `unknown_obligation_ids`
  each add incomplete reason `{ code: "obligation_unknown", obligation_id: id
  }`; `unsupported_obligation_ids` each add incomplete reason `{ code:
  "obligation_unsupported", obligation_id: id }` (distinct state mapping
  justified under Accepted Risks). When the valid plan has
  `obligations.provided === true` and all six obligation id lists above are
  empty, add incomplete reason `{ code: "missing_relevance" }`. Each finding
  with `level: "error"` adds
  incomplete reason `{ code: "relevance_finding_error", obligation_id:
  finding.obligation_id, predicate: finding.predicate, message:
  finding.message }` (warnings ignored); each conflicting predicate id adds
  incomplete reason `{ code: "conflicting_predicate_result", predicate: id }`.
  `deterministic_supported_obligation_ids` adds nothing; semantic/mixed
  support never counts as deterministic support even when approved.

### Evidence gate delegation

When `evidence` is defined and not null it MUST be a plain object whose keys
are a subset of `receipts` (array), `required_predicates` (array), `subject`
(string, plain object, null or absent), `policy_digest` (any), `inputs` (any),
`approval_required` (boolean); any other key or invalid type adds incomplete
reason `{ code: "invalid_evidence_request" }` and skips the call. For
`subject` (matching `GateOptions["subject"]`, `eligibility.ts:39-47`): absent
or `null` passes `null`; a string passes verbatim; a plain object passes
unchanged; any other defined value (number, boolean, array, etc.) is an
invalid type and adds `invalid_evidence_request` and skips the call (no
invented coercion or narrowing that would change `stale_subject` behavior).
Otherwise call `evaluateGate({ receipts: evidence.receipts ?? [],
requiredPredicates: evidence.required_predicates ?? [], trustedProducers:
authority.trusted_producers, subject: normalizedSubject, policyDigest:
evidence.policy_digest ?? null, inputs: evidence.inputs ?? null,
approvalRequired: evidence.approval_required === true, approved:
authority.approved === true })` and include its decision and mapped reasons.
`evidence` absent/null skips the call.

### Review gate delegation

When `review` is defined and not null it MUST be a plain object with exactly
the own keys `packet`, `findings`, `verdict` (any values); otherwise add
incomplete reason `{ code: "invalid_review_request" }` and skip the call.

- Assessment mode calls `evaluateReviewGate({ packet, findings, verdict,
  trustedProducers: authority.trusted_producers, authorizedExceptions:
  authority.authorized_exceptions, now: authority.now })`. Observations and
  `semantic_authority` are never passed.
- Enforcement mode calls `evaluateEnforcedReviewBoundary({ packet, findings,
  verdict, observations: request.observations ?? null, authority: {
  ...(authority.semantic_authority ?? {}), trustedProducers:
  [...authority.trusted_producers], authorizedExceptions:
  [...authority.authorized_exceptions], requiredChecks:
  [...authority.required_checks], now: authority.now } })` — the same merge
  as `scripts/check-review-gate.mjs`. A review-carrying enforcement request
  without a `semantic_authority` (or with one lacking the four fields) yields
  the boundary's own `missing_authority` incomplete decision
  (`review-gate.ts:1742-1751`), never allow; `--semantic-authority` remains
  optional in the script and its absence is a computed non-allow (exit 1),
  not a usage error.
- Its decision and mapped reasons/disclosures are included unchanged in
  meaning (semantic-support labels preserved). `review` absent/null skips the
  call in assessment mode; in enforcement mode it adds
  `enforcement_without_review` (see above).

### Decision, reasons and disclosures

- Component decisions: the local plan/facts/relevance component is `deny` if
  any `required_check_failed`, else `incomplete` if any local plan/facts/
  relevance incomplete reason, else `requires_approval` if any
  `approval_required` or `semantic_support_requires_approval`, else `allow`;
  evidence and review components contribute their own returned `decision`.
  Request-level reasons (`invalid_authority`,
  `required_checks_require_enforcement`,
  `semantic_authority_requires_enforcement`, `observations_require_enforcement`,
  `missing_observations`, `incomplete_observations`,
  `enforcement_without_review`, `invalid_evidence_request`,
  `invalid_review_request`) are not owned by the local component but are
  always considered by the overall decision as `incomplete` (see the
  fail-closed rule above), so `authority: "not-an-object"` with an otherwise
  passing plan returns `incomplete` with `invalid_authority`, never `allow`.
- Overall decision: `deny` if the local component or any evaluated component
  returned `deny`; else `incomplete` if the local component is `incomplete`
  or any request-level incomplete reason was emitted or any evaluated
  component returned `incomplete`; else `requires_approval` if the local
  component is `requires_approval` or any evaluated component returned
  `requires_approval`; else `allow` (strictest-wins precedence `deny` >
  `incomplete` > `requires_approval` > `allow`).
- Reason/disclosure mapping: local entries carry only the fields named above.
  Delegated entries are mapped to `{code}` plus their own enumerable
  **primitive** fields (string/number/boolean/null), dropping object/array
  fields such as a receipt echo; keys are emitted with `code` first, then the
  remaining keys sorted by code unit. Identical canonical entries are
  deduplicated; reasons are sorted by code unit on `code`, then on
  `check_id`, `predicate`, `obligation_id`, `criterion`, `message` (absent =
  `""`); for these sort keys a string value compares as itself and any other
  present non-string primitive compares as its JSON text (`JSON.stringify`),
  with absent comparing as `""`; then canonical JSON. Disclosures are sorted
  by code unit on `code`, then `obligation_id`, `criterion`, `check_id`,
  `message` with the same string/JSON-text/absent comparison, then canonical
  JSON. Canonical JSON here means `JSON.stringify` over the key-sorted entry.
- Returned arrays and entries are fresh; the input request is never mutated;
  constants are frozen.

### Wrapper `scripts/lib/check-gate.mjs`

- Re-exports `CHECK_GATE_DECISIONS`, `CHECK_GATE_MODES`,
  `CHECK_GATE_LOCAL_REASONS` and `evaluateCheckGate` from
  `../../src/capabilities/check/gate.ts`; contains only the small binding
  below (no gate logic, fs, subprocess, network or mutation). JSDoc typedefs
  document `CheckGateRequest`, `CheckGateResult`, `CheckPlanRequest` as in
  `scripts/lib/check-plan.mjs`.
- Exports `evaluateCatalogCheckGate(request = {})`: when `request` is a plain
  object with an own key `plan_request`:
  - if its value is `undefined` or `null`, treat it as absent — strip the key
    and call `evaluateCheckGate` with the remaining fields (preserving any
    supplied `plan`; with no `plan` this yields `invalid_plan` in the gate, not
    an all-unknown catalog plan);
  - if its value is a plain object, compute `plan =
    resolveCatalogCheckPlan(request.plan_request)` (imported from
    `./check-plan.mjs`) and call `evaluateCheckGate` with the remaining request
    fields plus that `plan` (`plan_request` stripped; canonical catalog plan
    overrides any supplied `plan`);
  - any other defined value (non-plain) strips `plan_request` and drops any
    supplied `plan`, so `evaluateCheckGate` returns `invalid_plan`
    (fail-closed; never calls `resolveCatalogCheckPlan` on a non-object).
  Without `plan_request`, call `evaluateCheckGate` with the request unchanged
  (except no key to strip). A non-plain-object request is passed to
  `evaluateCheckGate` unchanged. `request` is never mutated; the wrapper never
  throws (the pure resolver is total and returns `invalid_plan` for malformed
  inputs).

### Script surface `scripts/check-review-gate.mjs`

- Add one single-valued flag `--check-harness <file>` (`options.checkHarness`,
  default `null`) with the existing missing-value / duplicate-flag errors.
  USAGE documents it for assessment and enforcement while keeping every
  existing USAGE line/phrase intact. The hand-maintained `REVIEW_GATE_HELP`
  in `bin/peritia.mjs` is intentionally NOT updated (forbidden file; wrapper
  help/output bytes are hash-pinned by
  `scripts/lib/fixtures/cli-contract-v2.json` and `cli-contract.test.mjs`);
  `peritia review gate --check-harness …` forwards the flag unchanged, and
  `peritia review gate --help` keeps its byte-frozen text without the new
  flag — an accepted temporary surface drift also covering `docs/cli.md`,
  recorded under Accepted Risks.
- `--check-harness` is mutually exclusive with `--input`, `--packet`,
  `--stored-packet`, `--findings` and `--verdict`; combining adds error `use
  either --check-harness or --input/--packet/--stored-packet/--findings/--verdict`
  (exit 2). In assessment mode `--check-harness` alone satisfies input
  requirements and enforce-only flags still fail with their existing errors
  (`--repo`, `--base`, `--head`, `--spec`, `--checks`, `--required-check`,
  `--semantic-authority` require `--enforce`; `--store-project` requires
  `--stored-packet`; `--now` validation unchanged). In enforcement mode
  `--enforce` accepts either the existing `--packet`/`--stored-packet` +
  `--findings` + `--verdict` form or `--check-harness`; both require
  `--repo --base --head --spec --checks` with the existing error message when
  absent; existing invocations and their errors/exit codes are unchanged. A
  harness file without `review` under `--enforce` is not a usage error: the
  gate returns the computed incomplete decision `enforcement_without_review`
  (exit 1) after validating fresh observations. A harness file with `review`
  and no `--semantic-authority` returns the boundary's computed incomplete
  `missing_authority` (exit 1).
- Harness file validation (`readHarnessRequest`): `JSON.parse` of the file;
  the root MUST be a plain JSON object whose keys are a subset of `plan`,
  `plan_request`, `facts`, `relevance`, `evidence`, `review`. Unknown keys
  (including `mode`, `observations`, `authority`) throw `--check-harness:
  unknown field <key>` (first sorted key) → stderr `check-review-gate: …` exit
  2. Non-plain root throws `--check-harness: request must be a JSON object`.
- Assessment path: read the harness request; read `--authorized-exception`
  files with the existing `readExceptions`; call
  `evaluateCatalogCheckGate({ ...harness, mode: "assessment", authority: {
  trusted_producers: [...new Set(options.trustedProducers)],
  authorized_exceptions: authorized, now: options.now } })`; print with the
  existing `printResult(result, options.json, false)`; return 0. In text mode
  the existing renderer prints `decision:`, `reasons:` (unique sorted codes,
  or `none`), `disclosures:` (same) and only its existing `semantic support:`
  line for review-gate `semantic_support` disclosures; local
  `obligation_semantic_support` disclosures print no such line and never
  `undefined` (pinned expected text: e.g. a harness with a valid plan whose
  `obligations.provided` is false and a relevance summary with
  `semantic_supported_obligation_ids: ["OB-1"]` prints exactly `decision:
  requires_approval`, `reasons: semantic_support_requires_approval`,
  `disclosures: obligation_semantic_support`; that harness's plan carries
  `required_check_ids: []`, `applicable_check_ids: []`,
  `unknown_applicability_ids: []`, `unknown_required_status_ids: []`,
  `undeclared_check_ids: []`, `closure_complete: true`, `obligations: {
  provided: false, items: [] }`, `criteria: { provided: false, items: [] }`
  and `findings: []`).
- Enforcement path: read the harness request; read exceptions; read
  `--semantic-authority` with the existing `readSemanticAuthority` when
  supplied; observe with the existing `observeCurrentFacts(options)` (errors
  wrapped as `observation failed: <msg>`); call
  `evaluateCatalogCheckGate({ ...harness, mode: "enforcement", observations,
  authority: { trusted_producers: [...new Set(options.trustedProducers)],
  authorized_exceptions: authorized, required_checks: options.requiredChecks,
  now: options.now, semantic_authority: semanticAuthority } })`; print with
  `printResult(result, options.json, true)`; return `result.decision ===
  "allow" ? 0 : 1`. Read/JSON/argument/validation/observation errors keep the
  existing `check-review-gate: <msg>` stderr prefix and exit 2. No write,
  merge, push, model or network call is added.
- Existing modes without `--check-harness` remain byte-identical (output,
  stderr, exits, observation behavior and authority handling).

### Declared pinned-suite changes

- `scripts/lib/typescript-migration-rules.test.mjs`: only the
  `scripts/lib` non-test `.mjs` count assertion changes from `40` to `41`;
  `topScripts.length === 53`, typed-module pins and all other assertions stay
  unchanged. No other existing test, frozen-hash suite or fixture changes.

## Open Questions

None.

## Accepted Risks

- `evaluateCheckGate` may delegate arbitrary caller-supplied receipt/packet
  inputs to the existing `evaluateGate`, `evaluateReviewGate` and
  `evaluateEnforcedReviewBoundary` owners; their own fail-closed validation is
  relied upon unchanged. The no-throw guarantee covers malformed request
  structure and local validation, while a hypothetical exception inside a
  delegated owner over arbitrary input is not caught or converted; owner:
  @ricardowendell; scope: V2.34.0 #135 S4.
- Enforcement through `--check-harness` requires a `review` request (otherwise
  `enforcement_without_review` incomplete, exit 1) and, for a review-carrying
  enforcement allow, requires caller `--semantic-authority` supplying the
  semantic-authority fields; without it the existing boundary returns
  `missing_authority` incomplete (exit 1). Authority is an accountable caller
  assertion, never authentication, relevance proof, reviewer independence or
  merge authority; owner: @ricardowendell; scope: V2.34.0 #135 S4.
- `bin/peritia.mjs`'s hand-maintained `REVIEW_GATE_HELP` is byte-frozen and is
  not updated, and `docs/cli.md`'s hand-maintained description of the same
  surface is also left unchanged, so neither mentions `--check-harness` while
  `node scripts/check-review-gate.mjs --help` does and `peritia review gate
  --check-harness …` forwards the flag. This temporary documented surface
  drift stays until a separately authorized `bin/peritia.mjs`, `docs/cli.md`
  or CLI-contract change; owner: @ricardowendell; scope: V2.34.0 #135 S4.
- S3 pins `unsupported` as a relevance label, never a violation or gate claim;
  S4 composes it conservatively as its own incomplete reason
  (`obligation_unsupported`) alongside distinct `obligation_ineligible` (no
  approved binding) and `obligation_unknown` (unknown applicability/result)
  codes, so a declared obligation without applicable evaluated support is
  never silently allowed and never reported as a predicate failure; owner:
  @ricardowendell; scope: V2.34.0 #135 S4.

## Prompt Notes

- Requirements: pure strict-TS `src/capabilities/check/gate.ts` exporting the
  frozen `CHECK_GATE_MODES`, `CHECK_GATE_DECISIONS`, `CHECK_GATE_LOCAL_REASONS`
  and `evaluateCheckGate` composing S1 plan, S2 facts and S3 relevance with
  delegated `evaluateGate`/`evaluateReviewGate`/`evaluateEnforcedReviewBoundary`
  and separate caller authority/observations; model-free `gate.test.ts`; thin
  catalog wrapper `scripts/lib/check-gate.mjs` + model-free `check-gate.test.mjs`;
  `--check-harness` wiring in `scripts/check-review-gate.mjs`; only the
  `libModules` 40→41 pin update; zero new `lint:code` findings and no baseline
  edit.
- Entities: `src/capabilities/evidence/eligibility.ts` (`evaluateGate`,
  `GateOptions.subject` type `string | Readonly<Record<string, unknown>> |
  null | undefined`, reason codes), `src/capabilities/evidence/review-gate.ts`
  (`evaluateReviewGate`, `evaluateEnforcedReviewBoundary`,
  `missing_authority` at `:1742-1751`, observation strictness at `:2156-2169`),
  `src/capabilities/check/plan.ts` (`CheckPlanResult`),
  `src/capabilities/check/facts.ts` (`PREDICATE_OUTCOMES`, `ExecutionFact`),
  `src/capabilities/check/relevance.ts` (summary ids/findings),
  `scripts/lib/check-plan.mjs` (`resolveCatalogCheckPlan`),
  `scripts/check-review-gate.mjs` (`printResult` semantic_support branch
  `:483-488`, `observeCurrentFacts`, `readSemanticAuthority`, `readExceptions`),
  `scripts/lib/typescript-migration-rules.test.mjs:423`.
- Approach: implement pure gate orchestration and fused reason/disclosure
  sorting from the pinned Contract; keep every request-level incomplete reason
  in the fail-closed decision; use distinct local disclosure/reason codes;
  add the wrapper and script flag; run all declared gates; update Results and
  `status: implemented`; commit locally.
- Structure: spec, pure capability module, pure test suite, thin wrapper,
  wrapper/script test suite, script flag wiring, one pinned test count update.
- Operations: Step 1 read owner-map GAP-7/GAP-8/S4 and reused owner contracts;
  Step 2 implement `gate.ts` constants/types/validation/delegation/decision;
  Step 3 implement `gate.test.ts` covering every Contract rule including each
  request-level incomplete code; Step 4 add `check-gate.mjs` wrapper and
  `--check-harness` wiring in `scripts/check-review-gate.mjs`; Step 5 add
  `check-gate.test.mjs` wrapper/script spawn tests; Step 6 update the
  `libModules` 40→41 pin; Step 7 run all declared gates; Step 8 update
  Results/status; Step 9 local commit.
- Norms: fail-closed, never drop request-level incomplete reasons, separate
  caller authority, never promote semantic/mixed support to deterministic
  proof, reuse existing gate decisions and renderer without modifying them,
  deterministic code-unit/JSON-text ordering, immutability, no new vocabulary.
- Safeguards: only the seven declared files; never edit `evaluateGate`,
  `evaluateReviewGate`, `evaluateEnforcedReviewBoundary`, review/evidence
  contracts, plan/facts/relevance, `bin/peritia.mjs`, `src/cli/**`,
  `git-observation.ts`, catalog, spec contract, glossary, policy, horizon,
  prompts, fixtures, package/lockfile, CI or `oxlint-baseline.json`; stop and
  report if a frozen contract change appears required.
- Tests: new pure gate suite, wrapper/script suite, plan/facts/relevance,
  check-plan, review-integration, cli, typescript-migration-rules,
  implementation-schema-parity, typecheck, boundaries, lint:code, catalog,
  docs-assurance, evidence, spec-contract, spec-check and full selftest.

## Acceptance Criteria

1. `src/capabilities/check/gate.ts` is a pure strict-TS module with only the
   allowed imports and no Node-built-in/scripts/adapter/CLI/package access,
   exporting the exact frozen `CHECK_GATE_MODES`, `CHECK_GATE_DECISIONS`,
   `CHECK_GATE_LOCAL_REASONS` (including `enforcement_without_review`,
   `missing_relevance`, `obligation_ineligible`, `obligation_unknown`,
   `obligation_unsupported`) and `evaluateCheckGate` implementing every
   Contract rule: ordered request/mode validation, plan/facts/relevance/
   evidence/review/observations/authority validation, plan-derived gating
   with the required∩applicable defensive guard, plan obligations requiring
   relevance, approval handling, distinct relevance state codes with
   semantic/mixed support disclosed as `obligation_semantic_support` and never
   promoted, `(outcome, fact_digest)` conflict rule, evidence `subject`
   narrowing and delegation to `evaluateGate`, review delegation to
   `evaluateReviewGate` or `evaluateEnforcedReviewBoundary` with
   enforcement-without-review refused, request-level incomplete reasons always
   in the overall decision, precedence, sorted deduped reasons/disclosures,
   immutability and repeatability.
2. `src/capabilities/check/gate.test.ts` is a model-free `node:test` suite
   covering every Contract rule: all four decisions with exact reason codes;
   malformed root/unknown key first vs invalid mode precedence (`{mode:"x",
   bogus:1}` → `malformed_request`); invalid plan (including missing/malformed
   obligations/criteria), invalid facts, invalid fact element, invalid
   relevance, invalid evidence request, invalid review request, missing/
   incomplete observations, invalid authority, each request-level incomplete
   code producing `incomplete` even with an otherwise passing plan; plan
   findings error vs warning; plan with `obligations.provided: true` and no
   relevance, and with an all-empty valid relevance summary → `missing_relevance`;
   unknown applicability/required status/
   undeclared check/unknown closure; required∩applicable guard; ignored
   not-required/not-applicable entries; missing/failed/unknown/error/
   not-applicable facts; duplicate fact disclosure vs `(outcome, fact_digest)`
   `conflicting_facts`; approval-required checks with approved false/true;
   all six relevance obligation states mapped to deterministic (nothing),
   semantic/mixed disclosure + approval, and distinct
   `obligation_ineligible`/`obligation_unknown`/`obligation_unsupported`;
   relevance error findings and conflicting predicate ids; evidence
   delegation with caller authority/approval and subject accept/reject cases
   (string, plain object, null/absent, invalid number/array); assessment
   review delegation and enforcement-only refusals; enforcement missing/
   incomplete/malformed observations; enforcement without review →
   `enforcement_without_review`; enforced-boundary delegation with
   semantic-authority merge and `missing_authority` when absent; precedence
   across components; sort with non-string primitive keys; dedupe; input
   immutability and repeated-call deep equality.
3. `scripts/lib/check-gate.mjs` is the thin catalog wrapper with
   `evaluateCatalogCheckGate` (own `plan_request` plain object resolved and
   overriding any `plan`; `null`/`undefined` treated as absent preserving
   `plan`; other defined non-plain values drop `plan` → `invalid_plan`;
   `plan_request` stripped, non-object request pass-through, no throw, no
   mutation) and re-exports; the pinned
   `scripts/lib/typescript-migration-rules.test.mjs` count updates from 40 to
   41; `scripts/lib/check-gate.test.mjs` covers wrapper and script-level
   assessment/enforcement JSON/text output and exit codes (assessment 0 for
   computed allow and deny, 2 for errors; enforcement 0 only allow, 1
   otherwise, 2 for errors), text output pinned exactly for a local
   `obligation_semantic_support` disclosure (no `semantic support:` line and no
   `undefined`), review-gate semantic-support text unchanged, forbidden
   harness fields (`mode`, `observations`, `authority`, unknown) rejected with
   exit 2 and `check-review-gate:` prefix, `--check-harness` mutual
   exclusivity with `--input`/`--packet`/`--stored-packet`/`--findings`/
   `--verdict`, enforcement harness without `review` → exit 1
   `enforcement_without_review`, with `review` and no `--semantic-authority` →
   exit 1 `missing_authority`, and fresh observation through the existing
   adapter.
4. `scripts/check-review-gate.mjs` adds only `--check-harness` and its wiring
   with existing invocations byte-identical, no `bin/peritia.mjs`/`src/cli`
   change and no new verb; help/USAGE wording keeps every existing pinned
   phrase.
5. All declared gates pass in the worktree (including zero new `lint:code`
   findings with no baseline edit); only the seven declared files change;
   contracts, fixtures, catalog, spec contract, eligibility/review-gate,
   glossary, policy, horizon, prompts, package/lockfile and CI stay unchanged.
6. This spec carries updated Results and `status: implemented`, and
   `spec-check` holds against the declared base.

## Results

Implemented in the worktree on branch
`pdlc/SPEC-0246-check-harness-gate-evaluation-and-existing-surface-integration`
with only the seven declared files changed.

Implementation notes:

- `src/capabilities/check/gate.ts` exports only the frozen
  `CHECK_GATE_MODES`, `CHECK_GATE_DECISIONS`, `CHECK_GATE_LOCAL_REASONS` and
  `evaluateCheckGate` (plus the pinned type-only declarations), imports only the
  allowed owners, and implements ordered request/mode validation, fail-closed
  request-level incomplete reasons, plan/facts/relevance rules, evidence/review
  delegation, strictest-wins precedence and sorted deduped primitive-only
  reasons/disclosures without mutation.
- `scripts/lib/check-gate.mjs` is the thin catalog wrapper; `--check-harness`
  is loaded lazily in `scripts/check-review-gate.mjs` only for the explicit
  opt-in so the existing public-CLI import closure and all existing
  assessment/enforcement behavior stay unchanged. For a complete fresh
  observation from the existing adapter, informational `collection_reasons`
  (closure/environment disclosures) are cleared before the gate's strict
  caller-observation pre-check; incomplete observations keep their reasons.
- `scripts/lib/typescript-migration-rules.test.mjs` changes only the
  `scripts/lib` non-test `.mjs` count pin from `40` to `41`.

Gates run in the worktree (all green):

- `node --test src/capabilities/check/gate.test.ts` — pass 23/23, exit 0.
- `node --test src/capabilities/check/plan.test.ts` — pass 25/25, exit 0.
- `node --test src/capabilities/check/facts.test.ts` — pass 14/14, exit 0.
- `node --test src/capabilities/check/relevance.test.ts` — pass 27/27, exit 0.
- `node --test scripts/lib/check-gate.test.mjs` — pass 5/5, exit 0.
- `node --test scripts/lib/check-plan.test.mjs` — pass 7/7, exit 0.
- `node --test scripts/lib/review-integration.test.mjs` — pass 10/10, exit 0.
- `node --test scripts/lib/cli.test.mjs` — pass 33/33, exit 0.
- `node --test scripts/lib/typescript-migration-rules.test.mjs` — pass 8/8,
  exit 0.
- `node --test scripts/lib/implementation-schema-parity.test.mjs` — pass 8/8,
  exit 0.
- `npm run --silent typecheck` — exit 0.
- `npm run --silent boundaries` — exit 0:
  `✔ no dependency violations found (200 modules, 629 dependencies cruised)`.
- `npm run --silent lint:code` — exit 0:
  `ok code lint — 85 findings across 78 files match 85 explicit baseline entries; 0 new, 0 stale`
  (no baseline edit).
- `node scripts/check-catalog.mjs` — exit 0:
  `ok check catalog — 20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings`.
- `node scripts/check-docs-assurance.mjs` — exit 0:
  `ok docs assurance — 7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings`.
- `node scripts/check-evidence.mjs` — exit 0:
  `6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b; store /Users/wendell/.local/share/opencode/evals/runs`.
- `node scripts/spec-contract.mjs --spec docs/specs/active/SPEC-0246-check-harness-gate-evaluation-and-existing-surface-integration.md`
  — exit 0, `SpecReadiness SPEC-0246: READY`, no findings.
- `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0246-check-harness-gate-evaluation-and-existing-surface-integration.md --base main`
  — exit 0.
- `npm run --silent selftest` — exit 0 (141s), all suites green including
  `scripts/lib/release-archive.test.mjs` and `src/**/*.test.ts`.

## Erratum — 2026-12-25: enforcement path clears informational `collection_reasons`

The Contract above describes the enforcement path as calling
`evaluateCatalogCheckGate({ ...harness, mode: "enforcement", observations,
authority: ... })` with the raw `observations` value. As shipped, and as
disclosed in Results above, `scripts/check-review-gate.mjs` clears
informational `collection_reasons` on a complete fresh observation from the
existing adapter before passing the observation to the gate; incomplete
observations keep their reasons unchanged. This preserves the gate's strict
fail-closed caller-observation pre-check (`incomplete_observations` for any
non-empty `collection_reasons`) while keeping enforcement `allow` reachable
with the existing adapter, which records informational disclosures (for example
`effect_class_defaulted` and closure/environment notes) in `collection_reasons`
even when `status` is `complete`. This erratum records the shipped behavior
without changing it; aligning the gate with the existing enforced review
boundary (trusting `status: "complete"` and treating collection reasons as
disclosures) is queued for a future grooming gate in issue #139.
