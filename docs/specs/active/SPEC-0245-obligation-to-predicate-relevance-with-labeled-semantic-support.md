---
id: SPEC-0245
title: Obligation-to-predicate relevance with labeled semantic support for #135 S3
status: implemented
priority: high
profile: feature
milestone: V2.34.0
task: TASK-270
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-25
updated_at: 2026-12-25
source_docs:
  - backlog/tasks/task-270 - architecture-obligation-to-predicate-relevance-with-labeled-semantic-support-for-135-S3.md
  - https://github.com/ricardowendell/peritia/issues/135
  - docs/analysis/architecture/check-harness-owner-map.md
  - src/capabilities/spec/contract.ts
  - src/capabilities/evidence/semantic-projection.ts
  - src/capabilities/evidence/context/normalize.ts
  - src/capabilities/evidence/context/analyze.ts
  - src/capabilities/evidence/context/primitives.ts
  - src/capabilities/check/plan.ts
  - src/capabilities/check/facts.ts
depends_on: []
blocks: []
files:
  - docs/specs/active/SPEC-0245-obligation-to-predicate-relevance-with-labeled-semantic-support.md
  - src/capabilities/check/relevance.ts
  - src/capabilities/check/relevance.test.ts
tests:
  - node --test src/capabilities/check/relevance.test.ts
  - node --test src/capabilities/check/plan.test.ts
  - node --test src/capabilities/check/facts.test.ts
  - npm run --silent typecheck
  - npm run --silent boundaries
  - npm run --silent lint:code
  - node scripts/check-catalog.mjs
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-contract.mjs --spec docs/specs/active/SPEC-0245-obligation-to-predicate-relevance-with-labeled-semantic-support.md
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0245-obligation-to-predicate-relevance-with-labeled-semantic-support.md --base main
  - npm run --silent selftest
---

# SPEC-0245: Obligation-to-predicate relevance with labeled semantic support for #135 S3

> **V2.34.0 `#135` S3 slice (TASK-270), third slice of the confirmed owner-map
> queue (depends on S1 `SPEC-0243` and S2 `SPEC-0244`; gates S4).**
> Add one pure, effect-free strict-TypeScript relevance owner
> (`src/capabilities/check/relevance.ts`) that consumes spec-contract
> `Obligation`/`Criterion` projections, declared check declarations from S1's
> plan shape, S2 predicate results/outcomes and explicit caller candidate
> bindings, and deterministically resolves obligation-to-predicate relevance.
> Deterministic bindings require explicit caller confirmation (the existing
> `confirmed`/`confirmedBy`/`scope` containment rules); semantic support
> reuses the existing support vocabulary and stays explicitly labeled as
> judgment, never promoted to deterministic proof; unknown support and unknown
> applicability stay explicit; `Obligation` remains the spec-contract term
> distinct from `AcceptanceCriterion`. No gate decision, CLI verb, execution/
> observation, new schema/contract version, wrapper, store, dependency,
> glossary/catalog/contract/policy/horizon edit, or model/network/paid draw.

## Purpose

`docs/analysis/architecture/check-harness-owner-map.md` (§4 GAP-6; §5 S3)
records that semantic support is accepted and preserved as labeled judgment
only (`semantic-projection.ts`: `SEMANTIC_SUPPORT_KINDS`,
`SEMANTIC_ROLE_SOURCES` maps `obligation_definition` to `Obligation` and
`criterion` to `AcceptanceCriterion`, `semantic_support_only` marks semantic
passes at `:1515`/`:1578`), that obligation→predicate relevance exists only as
caller-supplied context bindings (`normalize.ts:95-102` shape
`{obligation, predicate, confirmed, confirmedBy, scope}`;
`context/analyze.ts:305-345` `evaluateBindings` marks a binding ineligible
unless `confirmed === true`, `confirmedBy` is non-empty and binding scope is
contained in supplied spec scope with reasons `unconfirmed-binding`,
`missing-binding-confirmation`, `invalid-binding`, `missing-current-scope`,
`binding-scope-mismatch`), and that context obligations are caller-supplied or
derived from packet criteria, not from the spec contract's `Obligation`s
(`spec/contract.ts:64-74`). No owner proposes candidate obligation-to-predicate
bindings or connects `spec/contract.ts` obligations to declared checks and
predicate results. `#135` clause (f) requires obligation-to-predicate relevance
built on those existing terms while keeping semantic support explicitly
labeled and requiring explicit caller confirmation for deterministic bindings.

## User Outcome

A maintainer or the later S4 gate slice can call one pure resolver with the
spec contract's `Obligation`s and `AcceptanceCriterion`s, the declared check
inventory projected from S1's plan (`{id, declared, applicability}`), S2
predicate results (`check_id`, `outcome`, `fact_digest`), explicit caller
candidate bindings and optional supplied spec scope, and get a deterministic,
JSON-serializable relevance result: obligations are passed through unchanged
and sorted by id; criteria are passed through unchanged and stay distinct (a
criterion id is never an obligation); each candidate binding resolves to
`approved` or `ineligible` using the existing confirmation/scope rules and a
declared-predicate rule, with explicit reason codes; applicability,
evaluation and predicate outcome/state are separate axes; semantic-only or
mixed support is explicitly labeled and never promoted to deterministic
support; unknown support or unknown applicability is explicit and never
treated as affirmative; duplicate/conflicting obligations, declarations,
predicate results and bindings are deterministically collapsed or marked
conflict with findings; and the summary lists obligation states and
conflicting predicates. Results are relevance labels only — never a gate
decision, allow, proof, satisfaction claim or authorization.

## Scope

- The implementation MUST add `src/capabilities/check/relevance.ts` as a pure,
  effect-free strict Node 24 erasable-TypeScript capability module. It MUST
  NOT import `scripts/**`, `src/adapters/**`, `src/cli/**`, any Node built-in
  (`node:fs`, `node:child_process`, `node:crypto`, etc.) or any package
  dependency, and MUST NOT read files, spawn processes, observe the subject,
  execute checks, use `Date`, timers or randomness. It MAY import only:
  `type { Criterion, Obligation }` from `../spec/contract.ts`;
  `SEMANTIC_SUPPORT_KINDS`, `SEMANTIC_PREDICATE_RESULT_STATES`,
  `type SemanticSupportKind` and `type SemanticPredicateResultState` from
  `../evidence/semantic-projection.ts`; `bindingRef`, `compareText`, `isRecord`,
  `isValidDigest`, `obligationRef`, `predicateRef`, `scopeContainsScopeEntry`,
  `sanitizeUntrustedText` and `stringOrNull` from
  `../evidence/context/primitives.ts`; `PREDICATE_OUTCOMES` from `./facts.ts`;
  `type EvidenceOutcome` from `../evidence/contract.ts`; and type-only
  `type ApplicabilityStatus` from `./plan.ts` (transitive `node:crypto`
  through `facts.ts`/`bundle.ts` is accepted, as in S2; direct `node:crypto`
  import is not). `plan.ts`'s `isObligation`/`isCriterion` guards are
  module-private; `relevance.ts` MUST re-declare equivalent local guards (no
  `plan.ts` edit), adding only the pinned non-blank obligation-id check, and
  `relevance.test.ts` pins the same accept/reject cases as `plan.test.ts`.
- The implementation MUST export from `src/capabilities/check/relevance.ts`
  exactly these runtime values: frozen `RELEVANCE_SUPPORT_KINDS` (the exact
  existing frozen `SEMANTIC_SUPPORT_KINDS` value/reference
  `["deterministic","semantic","mixed","none","unknown"]` — never a redefined
  copy), frozen `RELEVANCE_PREDICATE_STATES` (the exact existing frozen
  `SEMANTIC_PREDICATE_RESULT_STATES` value/reference — never a redefined
  copy), frozen `RELEVANCE_BINDING_STATES`, `RELEVANCE_OBLIGATION_STATES`,
  `RELEVANCE_LOCAL_REASONS`, and `resolveObligationRelevance`. No `schema_version`, producer/contract
  version, CLI, renderer, exit-code mapping or gate decision is added.
- The implementation MUST add model-free `node:test` coverage in
  `src/capabilities/check/relevance.test.ts` (pure module only; no filesystem,
  subprocess, `.mjs` import or model) covering every rule under **Contract**.
- `npm run --silent lint:code` MUST pass with zero new findings and NO edit to
  `scripts/lib/fixtures/oxlint-baseline.json`; write type-safe strict code
  (prefer type predicates over `as`/`!`), and record the expected pass line in
  Results as SPEC-0244 did.
- No existing test, frozen-hash suite, wrapper script, CLI script, contract,
  schema, semantic-projection/context/plan/facts module, catalog, glossary,
  policy, horizon manifest, prompt, fixture, package/lockfile or CI file may
  change; only the three declared files may change.
- The implementation MUST update this spec's Results and `status: implemented`
  only after all declared gates pass in the worktree.

## Non-Goals

- No gate decision, obligation satisfaction/failure verdict, allow/deny,
  exit code, authorization, approval or enforcement semantics; relevance
  states are assessment labels only.
- No execution, observation, subject scan, receipt creation/reuse or check
  run; no new adapter, second child-process owner or wrapper script
  (`scripts/lib/check-relevance.mjs` is not added because no script consumer
  exists in this slice).
- No new `peritia` CLI verb, renderer, schema family, contract version, store
  write, runtime dependency, rules engine or scheduler; no change to
  `OUTCOMES`, `SEMANTIC_SUPPORT_KINDS`, semantic projection, evidence context,
  check plan/facts, spec contract or review/evidence gate behavior.
- No new vocabulary or `docs/glossary.md` edit; `Obligation` stays confined to
  the spec-contract term, `AcceptanceCriterion` remains distinct and is never
  promoted to an obligation. No edit to the `lint:code` baseline fixture.
- No automatic promotion of semantic, mixed, none or unknown support to
  deterministic proof; no automatic confirmation of candidates; no inference
  of missing declarations, applicability, scope or predicate results.
- No catalog/glossary/ADR/policy/horizon/prompt/fixture edit; no model,
  network, paid draw or behavioral eval.

## Contract

### Exported frozen constants and types

- `RELEVANCE_SUPPORT_KINDS = SEMANTIC_SUPPORT_KINDS` (strict equal reference,
  values `deterministic|semantic|mixed|none|unknown`). Exported type
  `RelevanceSupportKind = SemanticSupportKind`.
- `RELEVANCE_BINDING_STATES = ["approved", "ineligible"]` (`RelevanceBindingState`).
- `RELEVANCE_OBLIGATION_STATES = ["deterministic-supported",
  "semantic-supported", "mixed-supported", "unsupported", "ineligible",
  "unknown"]` (`RelevanceObligationState`). These are check-relevance-local
  relevance labels, a different axis from the evidence semantic projection's
  `SEMANTIC_OBLIGATION_STATES`; the two enumerations must not be compared
  across owners.
- `RELEVANCE_PREDICATE_STATES = SEMANTIC_PREDICATE_RESULT_STATES` (strict
  equal reference to the existing frozen value, `["observed", "conflict",
  "unknown"]`; `RelevancePredicateState = SemanticPredicateResultState`) —
  never a redefined copy.
- `RELEVANCE_LOCAL_REASONS`, frozen in this exact sorted order:
  `["binding-scope-mismatch", "conflicting-binding",
  "conflicting-declaration", "conflicting-obligation", "declaration-unknown",
  "invalid-binding", "missing-binding-confirmation", "missing-current-scope",
  "no-candidate-bindings", "predicate-applicability-unknown",
  "predicate-not-applicable", "predicate-result-conflict",
  "predicate-result-missing", "semantic_support_only", "support_kind_unknown",
  "unconfirmed-binding", "undeclared-predicate", "unknown-obligation"]`.
- Exported type-only declarations: `RelevanceDeclaration`, `RelevanceCandidate`,
  `RelevancePredicateResult`, `RelevanceRequest`, `RelevanceFindingCode` union
  (`malformed-caller-input`, `duplicate-obligation`, `conflicting-obligation`,
  `duplicate-declaration`, `conflicting-declaration`, `undeclared-predicate`,
  `unknown-obligation`, `duplicate-binding`, `conflicting-binding`,
  `duplicate-predicate-result`, `predicate-result-conflict`),
  `RelevanceFinding` (`{ level: "error" | "warning"; code; obligation_id:
  string | null; predicate: string | null; message: string }`),
  `RelevanceBindingView`, `RelevancePredicateView`,
  `RelevanceObligationView`, `RelevanceSummary`, `RelevanceResult`.

### Request shape and validation

`resolveObligationRelevance(request: RelevanceRequest): RelevanceResult` with
`unknown`/optional overloads. Request fields (all optional/nullable; absent or
null means unknown/absent, never an affirmative fact):

- Ids (`Obligation.id`, `Criterion.id`, declaration `id`, result `check_id`,
  candidate `obligation` and `predicate`) are compared, matched, sorted and
  emitted **verbatim** and never trimmed; only emptiness checks trim. The
  non-blank-after-trim `Obligation.id` requirement below is a deliberate
  tightening over `plan.ts`'s module-private `isObligation` guard (which
  accepts any string id); criteria keep S1's `isCriterion` accept/reject shape.
- Malformed-input finding: at most ONE `malformed-caller-input` warning is
  recorded per request, for the first malformed request-level field in this
  order: `obligations`, `criteria`, `declarations`, `predicate_results`,
  `candidates`, `spec_scope`. A defined non-plain-object request uses field
  `request`. Its message is exactly
  `finding malformed-caller-input field=<field>`; any malformed optional
  field inside `candidates` reports field `candidates`.
- `obligations`: `readonly Obligation[]` from `spec/contract.ts`. Each entry
  MUST be a plain object satisfying the existing spec-contract `Obligation`
  shape (non-blank-after-trim `id` string, `modality` in
  `["MUST NOT","MUST","SHOULD NOT","SHOULD","MAY"]`, string `quote`/`text_digest`,
  `source {path: string, section: string, line: finite number}`,
  `authority {kind: "spec", status: string}`, `applicability {condition:
  string | null, profile: string}`, `verification {criteria: string[]}`).
  Items are passed through unchanged by reference in the obligation view's
  `definition` field and in `obligations.items` (never copied field-by-field,
  never mutated). If the list or any item is malformed, obligations are
  treated as absent (no obligation views; `obligations.provided: false`).
- `criteria`: `readonly Criterion[]` from `spec/contract.ts`. Each entry MUST
  be a plain object with string `id`, string `text`, string `text_digest` and
  `source {line: finite number}`. Items are passed through unchanged in order
  in `criteria.items`; criteria never become obligations and never appear in
  obligation views or obligation summary counts. Malformed list/item treats
  criteria as absent (`provided: false`).
- `declarations`: `readonly RelevanceDeclaration[]` where
  `RelevanceDeclaration = { id: string; declared: boolean; applicability:
  ApplicabilityStatus }` (`applicability` is S1's
  `applicable|not-applicable|unknown`). This is the explicit projection of S1
  plan entries (`entries.map(entry => ({ id: entry.id, declared:
  entry.declared, applicability: entry.applicability.status }))`). Malformed
  list/item (non-array, non-object, empty/blank id, non-boolean `declared`,
  applicability outside the three S1 values) treats declarations as absent
  (`null`).
- `predicate_results`: `readonly RelevancePredicateResult[]` where
  `RelevancePredicateResult = { check_id: string; outcome: EvidenceOutcome;
  fact_digest: string }`; any S2 `ExecutionFact` is structurally accepted
  (extra keys are ignored). Each entry MUST be a plain object with
  non-blank-after-trim `check_id` string, `outcome` in the unchanged
  `PREDICATE_OUTCOMES`
  (`["pass","fail","unknown","error","not_applicable"]`) and `fact_digest`
  satisfying the existing `isValidDigest` (`sha256:` + 64 lowercase hex).
  Malformed list/item treats predicate results as absent.
- `candidates`: `readonly RelevanceCandidate[]` where each entry is a plain
  object with non-blank-after-trim string `obligation` and string `predicate`
  (empty/blank predicate allowed as an invalid-binding case), optional
  `confirmed` boolean or null, optional `confirmedBy` or `confirmed_by` string
  or null, optional `scope` string array or null, and optional `support_kind`
  member of `RELEVANCE_SUPPORT_KINDS` or null. The candidate list must be an
  array of such plain objects; a non-array list or entry missing valid
  `obligation`/`predicate` treats all candidates as absent. Optional-field
  normalization mirrors the context `normalize.ts` field shape and
  `confirmed_by` alias but is stricter: `confirmed` is the boolean when
  boolean else `null` (other defined non-null values also report malformed
  field `candidates`); `confirmedBy` falls back to `confirmed_by` and uses
  `stringOrNull` semantics (empty string/null/undefined -> `null`; other
  defined non-string values report malformed field `candidates`); `scope` is
  a string array when all entries are strings else `null` (a supplied
  non-array or non-string element reports malformed field `candidates` and
  sets the binding reason `invalid-binding`, without falling back to
  `missing-current-scope`); `support_kind` absent/null normalizes to
  `"unknown"` with no finding; any other defined value outside
  `RELEVANCE_SUPPORT_KINDS` reports malformed field `candidates` and
  normalizes to `"unknown"`. Extra candidate keys are ignored.
- `spec_scope`: `readonly string[]` or null. When absent/null, spec scope is
  supplied as absent; a defined non-array or non-string element reports
  malformed field `spec_scope` and treats spec scope as absent; an empty
  supplied array is supplied (contains no entries).

Request root: `undefined` or `null` yields an empty result with no findings;
any other non-plain-object request records the single `malformed-caller-input`
finding with field `request` and treats every input as absent. No input is
mutated; returned arrays/scope copies are fresh so mutating the result never
mutates the request.

### Obligation handling and duplicate/conflict rules

Obligations are deduplicated by verbatim `id` in supplied order using canonical
value equality (all fields compared, key-order independent): identical
duplicates collapse to the first occurrence with a `duplicate-obligation`
warning; entries with the same id but differing content keep the first
occurrence, record a `conflicting-obligation` error finding, and add reason
`conflicting-obligation` to that obligation view. `obligations.provided` is
true iff a valid obligations array was supplied; `obligations.items` are the
deduped obligation definitions sorted by id (code-unit, first occurrence kept
on conflict); `obligations.views` are the views sorted by id. Each view has
`{ id, ref: obligationRef(id) = "obligation:<id>", definition (unchanged
supplied Obligation), state, support_kind, semantic_only, binding_refs,
approved_binding_refs, evaluated_binding_refs, reason_codes }`; all
ref/string lists are sorted code-unit and unique.

### Declarations and predicate resolution

Declarations are evaluated by id. Identical duplicate declarations collapse
to one with a `duplicate-declaration` warning; conflicting declarations for
one id record `conflicting-declaration` and resolve that predicate's
declaration to `declared: null`, `applicability: "unknown"` with reason
`conflicting-declaration` (never pick a winner). With valid declarations
supplied, a predicate id absent from them resolves to `declared: false`,
`applicability: "unknown"` with reason `undeclared-predicate` (and a single
`undeclared-predicate` error finding for the predicate, `obligation_id:
null`); with declarations absent/malformed, every predicate resolves to
`declared: null`, `applicability: "unknown"` with reason `declaration-unknown`
(no `undeclared-predicate` finding). Present declarations resolve `declared`
and `applicability` from the entry verbatim.

The predicate set is the code-unit-sorted union of **non-blank**
(`trim().length > 0`) predicate ids referenced by valid declarations, every
validated candidate (approved or ineligible) with a non-blank predicate, and
valid predicate results; a candidate whose predicate is blank contributes only
its binding view (with `invalid-binding`) and never creates a predicate view,
an `undeclared-predicate` finding or a predicate summary count. Each predicate view has `{ predicate, ref: predicateRef(id) =
"predicate:<id>", declared, applicability, state, outcome, fact_digests,
result_count, reason_codes }`:
- Valid predicate results are grouped by `check_id` preserving raw count.
  No results -> `state: "unknown"`, `outcome: null`, `fact_digests: []`,
  `result_count: 0`, reason `predicate-result-missing`.
  Results whose normalized `(outcome, fact_digest)` pair is identical ->
  `state: "observed"`, `outcome` that unchanged outcome value (never mapped),
  `fact_digests` sorted unique, `result_count` raw count; more than one entry
  adds a `duplicate-predicate-result` warning finding.
  Any differing `(outcome, fact_digest)` pair for one `check_id` ->
  `state: "conflict"`, `outcome: null`, `fact_digests` sorted unique of all
  digests, `result_count` raw count, reason `predicate-result-conflict` and a
  single `predicate-result-conflict` error finding (`obligation_id: null`).
- `reason_codes` is the sorted unique union of declaration reasons as above,
  `predicate-applicability-unknown` when applicability is `"unknown"`,
  `predicate-not-applicable` when applicability is `"not-applicable"`, and
  the result reason (`predicate-result-missing`/`predicate-result-conflict`).
  Predicate views are sorted by predicate code-unit. The five outcomes stay
  separate in `outcome`; relevance never interprets an outcome value as
  support, proof, pass/fail or gate result.

### Candidate binding resolution

Candidates normalize to `(obligation, predicate, confirmed, confirmedBy,
scope, supportKind, invalidScope)`, where the internal `invalidScope` flag is
set only by a supplied malformed `scope`, is not emitted in any view, and
contributes solely the `invalid-binding` reason. Candidates are grouped by
`(obligation, predicate)`: identical normalized duplicates collapse to one
binding with a `duplicate-binding` warning; differing normalized values for
one pair collapse to one conflicted binding view with the same view shape
(`ref`, `obligation`, `predicate`), `state: "ineligible"`,
`support_kind: "unknown"`, `manual_confirmed: false`, `confirmed_by: null`,
`scope: null`, `applicability` resolved from the predicate view, `evaluated:
false`, `semantic_only: false`, `reason_codes` exactly
`["conflicting-binding"]` (the general union rule does not add other reasons
to a conflicted view), and a `conflicting-binding` error finding. Otherwise each binding view has `{ ref: bindingRef(obligation,
predicate) = "binding:<obligation>-><predicate>", obligation, predicate, state,
manual_confirmed, confirmed_by, scope, support_kind, applicability, evaluated,
semantic_only, reason_codes }`, sorted by ref code-unit.

Eligibility mirrors `context/analyze.ts` `evaluateBindings` plus declaration
and obligation existence:
- `confirmed !== true`: `confirmed === false` -> `unconfirmed-binding`, else
  `missing-binding-confirmation`; `confirmed === true` with null/blank
  `confirmedBy` (trim length 0) -> `missing-binding-confirmation`.
- blank/empty predicate -> `invalid-binding`; malformed `scope` ->
  `invalid-binding`.
- non-empty scope when spec scope is absent -> `missing-current-scope`; when
  spec scope is supplied, every scope entry must satisfy
  `scopeContainsScopeEntry(spec_scope, entry)` (exact match or `dir/` prefix
  containment) else `binding-scope-mismatch`. Null/empty scope needs no spec
  scope check.
- unknown obligation id (not among deduplicated obligations; an id that
  matches a `Criterion` id is still unknown) -> `unknown-obligation` and one
  `unknown-obligation` warning finding for that `(obligation, predicate)`; no
  obligation view is created for it.
- declaration `declared === null` due to absent/malformed declarations ->
  `declaration-unknown`; conflicted declaration -> `conflicting-declaration`;
  `declared === false` or undeclared predicate -> `undeclared-predicate`.
`state` is `"approved"` iff none of the eligibility reasons above apply,
otherwise `"ineligible"` (`manual_confirmed` is `confirmed === true` with
non-blank `confirmedBy`; `confirmed_by` is `sanitizeUntrustedText(confirmedBy,
80)` when truthy else `null`; `scope` is a fresh copy or null; `support_kind`
is the normalized candidate support kind verbatim and is never rewritten by
confirmation/applicability/result state).

`applicability` comes from the resolved predicate declaration
(`"applicable"|"not-applicable"|"unknown"`, `"unknown"` for absent/conflicted
declarations). A non-conflicted binding whose predicate is blank has
`applicability: "unknown"` and `evaluated: false`, and its `reason_codes` are
its eligibility reasons (including `invalid-binding`) plus
`support_kind_unknown` when its normalized support kind is `"unknown"`; it
never adds `predicate-applicability-unknown`, a predicate-result reason,
`semantic_support_only` or any predicate-derived reason to the obligation
view. `evaluated` is `true` iff `state === "approved"` and
`applicability === "applicable"` and the predicate view `state === "observed"`.
`semantic_only` is `true` iff `evaluated === true` and `support_kind ===
"semantic"`. Binding `reason_codes` is the sorted unique union of all
applicable reasons from the closed list, where the confirmation/scope/
declaration/obligation eligibility reasons above are included, plus
`predicate-applicability-unknown` when applicability is `"unknown"`,
`predicate-not-applicable` when `"not-applicable"`,
`predicate-result-missing` when the predicate state is `"unknown"`,
`predicate-result-conflict` when `"conflict"`, `support_kind_unknown` when
`support_kind === "unknown"`, and `semantic_support_only` when
`semantic_only === true`.

### Obligation state derivation and summary

For each obligation view, consider its binding views (after dedupe/conflict).
- No binding views -> `state: "unknown"`, `support_kind: "none"`,
  `semantic_only: false`, reason `no-candidate-bindings`.
- Binding views exist but none has `state: "approved"` -> `state:
  "ineligible"`, `support_kind: "none"`, `semantic_only: false`.
- Approved bindings exist: if any approved binding has applicability
  `"unknown"` or is approved+applicable but not `evaluated`, -> `state:
  "unknown"`, `support_kind: "unknown"`, `semantic_only: false` (unknown
  applicability or missing/conflicting result is never affirmative). Else
  consider the approved evaluated bindings (`applicability === "applicable"`,
  `predicate state === "observed"`; approved `"not-applicable"` bindings are
  excluded and never support): if none (including the all-`not-applicable`
  case) -> `state: "unsupported"`, `support_kind: "none"`. `unsupported`
  means no applicable evaluated support exists, including an explicitly `none`
  support kind; it is a relevance label, never a violation, failure,
  satisfaction or gate claim. Otherwise if any evaluated `support_kind` is
  `"unknown"` -> `state: "unknown"`, `support_kind: "unknown"`. Else if all
  evaluated support kinds are `"deterministic"` -> `state:
  "deterministic-supported"`, `support_kind: "deterministic"`; all
  `"semantic"` -> `state: "semantic-supported"`, `support_kind: "semantic"`,
  `semantic_only: true`; all `"none"` -> `state: "unsupported"`,
  `support_kind: "none"`; any other combination (including deterministic +
  semantic, mixed, or none + another kind) -> `state: "mixed-supported"`,
  `support_kind: "mixed"`, `semantic_only: false`. Semantic or mixed support
  is therefore never promoted to deterministic, and an omitted/unknown
  support kind is never promoted. `reason_codes` is the sorted unique union
  of the obligation-level reasons (`conflicting-obligation` when applicable,
  `no-candidate-bindings` when applicable, `semantic_support_only` when
  `semantic_only`) and every binding view's `reason_codes` for that
  obligation; `binding_refs`, `approved_binding_refs`,
  `evaluated_binding_refs` are the sorted refs of its binding views filtered
  accordingly.

`summary` is `{ obligation_count, predicate_count, binding_count,
approved_binding_count, evaluated_binding_count, ineligible_binding_count,
deterministic_supported_obligation_ids, semantic_supported_obligation_ids,
mixed_supported_obligation_ids, unsupported_obligation_ids,
ineligible_obligation_ids, unknown_obligation_ids,
conflicting_predicate_ids }`, where the id lists are sorted code-unit ids of
obligation views in each state and of predicate views with state `"conflict"`,
and counts cover all views (including bindings for unknown obligations).

### Findings, ordering and immutability

Findings use stable deterministic messages aligned with S1's `finding <code>
for <id>` style: `finding malformed-caller-input field=<field>`,
`finding <code> for <obligation_id>` when only `obligation_id` is present,
`finding <code> for <predicate>` when only `predicate` is present,
`finding <code> for <obligation_id> predicate=<predicate>` when both are
present, and `finding <code>` when neither is present. Levels: `error` for
`conflicting-obligation`, `conflicting-declaration`, `undeclared-predicate`,
`conflicting-binding` and `predicate-result-conflict`; `warning` for the
remaining codes (with `malformed-caller-input` recorded at most once per
request as pinned, with both subject fields null). Subject fields per code:
`duplicate-obligation`/`conflicting-obligation` carry `obligation_id: <id>`
and `predicate: null`; `duplicate-declaration`/`conflicting-declaration` carry
`obligation_id: null` and `predicate: <id>`; `duplicate-binding`/
`conflicting-binding` carry both; `duplicate-predicate-result`/
`predicate-result-conflict` carry `obligation_id: null` and `predicate:
<check_id>`. Findings are deduplicated by `(code, obligation_id,
predicate)` and sorted by code, `obligation_id ?? ""`, then `predicate ?? ""`
(code-unit). The result has exactly `{ obligations: { provided: boolean;
items: Obligation[]; views: RelevanceObligationView[] }, criteria: { provided:
boolean; items: Criterion[] }, predicates, bindings, summary, findings }`;
every list is code-unit-ordered as pinned (except `criteria.items`, which
preserves supplied order); repeated calls on the same input are deeply equal;
no input object/array is mutated and returned mutable copies (scope arrays)
are fresh.

## Open Questions

None.

## Accepted Risks

- Relevance states are caller-input projection labels over caller-supplied
  obligations/candidates/declarations/results; they are not a gate decision,
  obligation satisfaction proof or authorization. S4 must compose them with
  independent observation and caller authority; owner: @ricardowendell;
  scope: V2.34.0 #135 S3.
- Declaration applicability is taken from S1's plan projection and predicate
  results only from supplied S2 facts; unknown declarations/applicability/
  results stay explicit and force conservative unknown/ineligible states
  rather than being inferred; owner: @ricardowendell; scope: V2.34.0 #135 S3.
- No script wrapper is added because no script consumer exists in this slice;
  S4 consumes the pure module directly (or adds a wrapper only with a
  concrete need); owner: @ricardowendell; scope: V2.34.0 #135 S3.

## Prompt Notes

- Requirements: pure strict-TS `src/capabilities/check/relevance.ts` exporting
  the five frozen relevance constants (with `RELEVANCE_SUPPORT_KINDS` and
  `RELEVANCE_PREDICATE_STATES` strict reused from `SEMANTIC_SUPPORT_KINDS` and
  `SEMANTIC_PREDICATE_RESULT_STATES`), `resolveObligationRelevance` and the
  pinned types/behaviors; model-free `relevance.test.ts`; only three declared
  files, zero new `lint:code` findings and no baseline edit.
- Entities: `src/capabilities/spec/contract.ts`
  (`Obligation`/`Criterion`), `src/capabilities/evidence/semantic-projection.ts`
  (`SEMANTIC_SUPPORT_KINDS`, `SEMANTIC_PREDICATE_RESULT_STATES`),
  `src/capabilities/evidence/context/primitives.ts` (`bindingRef`,
  `compareText`, `isRecord`, `isValidDigest`, `obligationRef`,
  `predicateRef`, `scopeContainsScopeEntry`, `sanitizeUntrustedText`,
  `stringOrNull`), `src/capabilities/evidence/contract.ts` (`EvidenceOutcome`),
  `src/capabilities/check/facts.ts` (`PREDICATE_OUTCOMES`),
  `src/capabilities/check/plan.ts` (`ApplicabilityStatus`, private guard
  accept/reject cases), `src/capabilities/evidence/context/analyze.ts`
  (`evaluateBindings` rules), `docs/analysis/architecture/check-harness-owner-map.md`.
- Approach: implement pure relevance resolver and model-free suite from the
  pinned Contract; run all declared gates in the worktree; record exact
  Results and `status: implemented`; commit locally.
- Structure: spec, pure capability module, pure test suite.
- Operations: Step 1 read owner-map GAP-6/S3 and the reused rules; Step 2
  implement `relevance.ts` constants/types/resolver; Step 3 implement
  `relevance.test.ts` covering every Contract rule; Step 4 run all declared
  gates; Step 5 update Results/status; Step 6 local commit.
- Norms: conservative unknown handling, no promotion of semantic/mixed/
  unknown/the five outcomes, deterministic code-unit ordering, exact reuse of
  existing constants/helpers, no input mutation, no new vocabulary.
- Safeguards: only three declared files; never edit contracts, semantic
  projection, context, plan/facts, wrappers, CLI scripts, catalog, spec
  contract, glossary, policy, horizon, prompts, fixtures, package/lockfile,
  CI or existing tests; stop and report if a frozen contract change appears
  required.
- Tests: new pure relevance suite plus plan/facts suites, typecheck,
  boundaries, lint:code, catalog, docs-assurance, evidence, spec-contract,
  spec-check and full selftest.

## Acceptance Criteria

1. `src/capabilities/check/relevance.ts` is a pure strict-TS module with only
   the allowed imports and no Node-built-in/scripts/adapter/CLI/package
   access (local re-declared obligation/criterion guards; no `plan.ts` edit),
   exporting the exact frozen relevance constants (`RELEVANCE_SUPPORT_KINDS`
   strictly equal to `SEMANTIC_SUPPORT_KINDS`, `RELEVANCE_PREDICATE_STATES`
   strictly equal to `SEMANTIC_PREDICATE_RESULT_STATES`,
   `RELEVANCE_BINDING_STATES`, `RELEVANCE_OBLIGATION_STATES`,
   `RELEVANCE_LOCAL_REASONS`) and `resolveObligationRelevance` implementing
   every Contract rule: request validation, unchanged `Obligation`/`Criterion`
   pass-through and distinctness, declaration/predicate resolution,
   confirmation/`confirmedBy`/scope containment eligibility, applicability/
   evaluated/outcome separation, semantic/mixed/unknown non-promotion,
   duplicate/conflict handling, findings, summary, ordering, immutability and
   repeatability.
2. `src/capabilities/check/relevance.test.ts` is a model-free `node:test`
   suite covering confirmed vs unconfirmed bindings, missing/blank
   `confirmedBy`, exact/prefix scope containment and missing vs malformed
   spec scope, declaration-unknown/undeclared/conflicting declarations,
   blank-predicate exclusion from predicate views and blank-predicate binding
   applicability/reason pinning, semantic-only labeling
   never promoted even when confirmed, mixed/unknown/none support labeled
   honestly, unknown applicability/outcome separation across all five
   `PREDICATE_OUTCOMES`, all-`not-applicable` -> `unsupported`, duplicate
   identical obligations/declarations/bindings/results collapsed with
   warnings, conflicting bindings/declarations/obligations/predicate results,
   unknown obligations including `AcceptanceCriterion` ids never becoming
   obligations, criteria pass-through distinctness, `undefined`/`null`/
   non-object request roots and malformed caller inputs with the single
   ordered `malformed-caller-input` finding, `result_count` and sorted
   `fact_digests`, the three binding-ref subsets, the exact summary keys,
   deterministic code-unit ordering, input immutability, repeated-call
   equality and findings.
3. All declared gates pass in the worktree (including zero new `lint:code`
   findings with no baseline edit); only the three declared files change;
   wrappers, existing tests, frozen-hash suites, contracts, semantic
   projection, context, plan/facts, catalog, spec contract, glossary, policy,
   horizon manifest, prompts, fixtures, package/lockfile and CI stay
   unchanged.
4. This spec carries updated Results and `status: implemented`, and
   `spec-check` holds against the declared base.

## Results

Implemented `src/capabilities/check/relevance.ts` as a pure strict Node 24
erasable-TypeScript, effect-free relevance resolver with only the allowed
imports (spec-contract types, semantic-projection support/result constants and
types, context primitives, S2 `PREDICATE_OUTCOMES`, evidence outcome type and
type-only S1 `ApplicabilityStatus`). It exports the exact frozen
`RELEVANCE_SUPPORT_KINDS` (strictly `SEMANTIC_SUPPORT_KINDS`),
`RELEVANCE_PREDICATE_STATES` (strictly `SEMANTIC_PREDICATE_RESULT_STATES`),
`RELEVANCE_BINDING_STATES`, `RELEVANCE_OBLIGATION_STATES`,
`RELEVANCE_LOCAL_REASONS` and `resolveObligationRelevance`, plus the pinned
type-only declarations. Local re-declared obligation/criterion guards match
`plan.ts`'s shapes with the pinned non-blank obligation-id tightening; no
`plan.ts`, contract, semantic-projection, context, facts, wrapper, CLI, catalog,
glossary, policy, horizon, prompt, fixture, package/lockfile or CI file changed,
and `scripts/lib/fixtures/oxlint-baseline.json` is untouched. Added model-free
`src/capabilities/check/relevance.test.ts` (27 tests) covering every Contract
rule: constants/reference reuse, request validation and single ordered
`malformed-caller-input`, unchanged obligation/criteria pass-through and
distinctness, duplicate/conflict collapsing, declaration and predicate result
resolution, confirmation/`confirmedBy`/scope containment eligibility, blank
predicates, applicability/evaluated/outcome separation across all five
`PREDICATE_OUTCOMES`, semantic/mixed/unknown/none non-promotion,
all-`not-applicable` unsupported, binding-ref subsets, summary keys/counts,
code-unit ordering, findings levels/messages/dedupe, immutability and
repeatability.

All declared gates passed in the worktree:

- `node --test src/capabilities/check/relevance.test.ts` — pass (27/27).
- `node --test src/capabilities/check/plan.test.ts` — pass (25/25).
- `node --test src/capabilities/check/facts.test.ts` — pass (14/14).
- `npm run --silent typecheck` — pass (no output).
- `npm run --silent boundaries` — pass (`no dependency violations found (198 modules, 621 dependencies cruised)`).
- `npm run --silent lint:code` — pass (`85 findings across 76 files match 85 explicit baseline entries; 0 new, 0 stale`).
- `node scripts/check-catalog.mjs` — pass (`20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings`).
- `node scripts/check-docs-assurance.mjs` — pass (`7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings`).
- `node scripts/check-evidence.mjs` — pass (`6 documents, 0 errors, 0 warnings; current detector cf2e2e319d975a5b`).
- `node scripts/spec-contract.mjs --spec docs/specs/active/SPEC-0245-obligation-to-predicate-relevance-with-labeled-semantic-support.md` — pass (`SpecReadiness SPEC-0245: READY`, no findings).
- `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0245-obligation-to-predicate-relevance-with-labeled-semantic-support.md --base main` — pass (`ok ... — contract holds`).
- `npm run --silent selftest` — pass (exit 0; 99 typed tests green including 27 relevance tests; sensor parity 2/2).

No model, network, paid draw, behavioural eval or live check execution ran; no
behavioural evals were invoked.
