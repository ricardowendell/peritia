---
id: SPEC-0243
title: Pure check declaration inventory and deterministic check-plan resolution for #135 S1
status: implemented
priority: high
profile: feature
milestone: V2.34.0
task: TASK-268
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-25
updated_at: 2026-12-25
source_docs:
  - backlog/tasks/task-268 - architecture-check-declaration-inventory-and-deterministic-check-plan-resolution-for-135-S1.md
  - https://github.com/ricardowendell/peritia/issues/135
  - docs/analysis/architecture/check-harness-owner-map.md
  - docs/evals/check-harness-design.md
  - scripts/lib/check-catalog.mjs
  - src/capabilities/spec/contract.ts
  - docs/glossary.md
  - docs/architecture.md
depends_on: []
blocks: []
files:
  - docs/specs/active/SPEC-0243-check-declaration-inventory-and-deterministic-plan-resolution.md
  - src/capabilities/check/plan.ts
  - src/capabilities/check/plan.test.ts
  - scripts/lib/check-plan.mjs
  - scripts/lib/check-plan.test.mjs
  - scripts/lib/typescript-migration-rules.test.mjs
tests:
  - node --test src/capabilities/check/plan.test.ts
  - node --test scripts/lib/check-plan.test.mjs
  - npm run --silent typecheck
  - npm run --silent boundaries
  - npm run --silent lint:code
  - node scripts/check-catalog.mjs
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-contract.mjs --spec docs/specs/active/SPEC-0243-check-declaration-inventory-and-deterministic-plan-resolution.md
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0243-check-declaration-inventory-and-deterministic-plan-resolution.md --base main
  - npm run --silent selftest
---

# SPEC-0243: Pure check declaration inventory and deterministic check-plan resolution for #135 S1

> **V2.34.0 `#135` S1 slice (TASK-268), first slice of the confirmed
> owner-map queue.**
> Add one pure, effect-free strict-TypeScript owner that consumes the canonical
> check declarations from `scripts/lib/check-catalog.mjs` plus explicit caller
> inputs and deterministically resolves a check plan that separates declared
> availability, applicability, required status and authority, keeps unknown
> applicability explicit and never silently optional, and treats unknown input
> closure conservatively as full-subject-or-fresh-execution. No execution, no
> observation, no gate/CLI verb, no schema or contract version, no new store or
> dependency, no catalog or glossary change.

## Purpose

`docs/analysis/architecture/check-harness-owner-map.md` (§4 GAP-1, GAP-2; §5
S1) records that `scripts/lib/check-catalog.mjs` declares 20 checks with
argv/profile/classification/effect/prerequisites/timeout/exit codes/skip
rules/owner/files (`:179`, `validateCatalog` `:1937+`) but has no
applicability, authority or obligation reference and no plan resolver, and that
the only selection logic is the four static `PROFILES` (`:14-35`) plus
`argvFor` (`:1429`). `src/capabilities/spec/contract.ts` owns the spec
`Obligation` type (`:64-74`) and `Criterion` (`:57-62`, glossary
`AcceptanceCriterion`) but no module reads both obligations and check
declarations. `#135` clauses (a) and (b) require a deterministic owner that
reads project-owned check definitions and applicable approved obligations while
separating declared availability, applicability, required status and authority
(unknown applicability not silently optional), and resolves a deterministic
plan from activity/profile, policy, risk, diff and input dependencies where
unknown input closure conservatively requires the full subject or fresh
execution.

## User Outcome

A maintainer or later check-harness slice can call one pure function with the
canonical catalog declarations and explicit caller inputs and receive a
deterministic, JSON-serializable check plan: every declared, invalid or
referenced-but-undeclared check appears with explicit `availability`,
`applicability`, `required_status`, caller-only `authority`, conservative input
`closure`, resolved `argv`, declared effect/timeout/owner/prerequisites and
deterministic reason codes; summary id lists state which checks are required,
applicable, of unknown applicability or unknown required status and whether
closure is complete; `Obligation` objects and acceptance criteria are carried
through unchanged and distinct; repeated or reordered invocations produce the
same plan. `scripts/lib/check-plan.mjs` binds the canonical catalog, profiles,
effect classes and `argvFor` profile overrides without duplicating them.

## Scope

- The implementation MUST add `src/capabilities/check/plan.ts` as a pure,
  effect-free strict Node 24 erasable-TypeScript capability module. As a
  stricter local rule than the `capability-purity` boundary
  (`.dependency-cruiser.mjs:43-57`, which permits `node:crypto`), it MUST NOT
  import `scripts/**`, `src/adapters/**`, `src/cli/**`, any Node built-in
  (`node:fs`, `node:child_process`, `node:crypto`, etc.) or any package
  dependency, and MUST NOT read files, spawn processes, observe the subject,
  execute checks, use `Date`, timers or randomness. It MAY `import type` of
  `Criterion` and `Obligation` from `../spec/contract.ts` (allowed by
  capability-purity) and MUST NOT redefine, rename or alias either type.
- The implementation MUST export from `src/capabilities/check/plan.ts` frozen
  runtime constants and their derived types:
  `AVAILABILITY_STATUSES = ["declared", "undeclared", "invalid"]`,
  `APPLICABILITY_STATUSES = ["applicable", "not-applicable", "unknown"]`,
  `REQUIRED_STATUSES = ["required", "not-required", "unknown"]`,
  `CLOSURE_STATUSES = ["known", "unknown"]`,
  `CLOSURE_SCOPES = ["changed-inputs", "full-subject-or-fresh-execution"]`,
  and `resolveCheckPlan(request)`. No `schema_version`, producer/contract
  version, CLI, renderer or exit-code mapping is added. These enumerations are
  check-plan-local: they MUST NOT redefine or replace the existing
  `SEMANTIC_CLOSURE_SCOPES`/`SEMANTIC_CLOSURE_STATUSES`/
  `SEMANTIC_APPLICABILITY_STATES` vocabulary in
  `src/capabilities/evidence/semantic-projection.ts:261-282`; they cover
  different axes (plan-time closure over explicit declarations/diff/input
  dependencies vs. bundle-fact semantic closure over supplied evidence). The
  resolver MUST NOT import `semantic-projection.ts`.
- The implementation MUST define and export the request and result types so
  the resolver accepts: `declarations` (canonical catalog-shaped entries:
  required `id`, `argv` non-empty string array, `profiles` non-empty string
  array, `classification` non-empty string, `effect` non-empty string;
  optional `title`, `description`, `modality`, `prerequisites`, `timeoutSeconds`,
  `owner`, `files`, `exitCodes`, `skipRules`, `profileArgv`), the canonical
  catalog metadata `profiles` (declared profile ids, from `PROFILES`) and
  `effect_classes` (declared effect classes, from `EFFECT_CLASSES`), and
  explicit caller inputs: `activity` (`profile` string or null, `check_ids`
  explicit complete selection or null), `policy` (`required_check_ids` or null,
  `authority` `{ kind, status }` or null, `obligations` `Obligation[]` or null),
  `risk` (`level` `"low" | "medium" | "high" | "unknown" | null`, `check_ids`
  or null), `diff` (`paths` or null, `complete` boolean), `input_dependencies`
  (map check id -> `{ paths, complete }` or null) and `criteria` (`Criterion[]`
  or null). Missing/absent optional inputs are treated as unknown, never as an
  affirmative fact. Declarations MAY carry additional catalog fields
  (`output`, `intentionalDifferences`, `testGlobs`, ...); the resolver
  validates only the fields listed here and ignores the rest. Any caller input
  present but not of the declared shape (including non-array `check_ids`/
  `required_check_ids`/`obligations`/`criteria` lists, a `risk.level` outside
  the four values, a non-object `diff`/`policy`/`risk`/`activity`/
  `input_dependencies`, or non-string elements in id lists) is treated as
  `null` (unknown) and emits one `malformed-caller-input` warning finding (with
  `check_id: null`) per malformed input instead of throwing or coercing. The
  canonical catalog fields are handled under **Declaration validation**, an
  invalid `policy.authority` under **Authority** (`invalid-caller-authority`),
  and the `paths`/`complete` shape of `diff` and `input_dependencies` is not
  coerced to null: it is reported as `diff-invalid` /
  `input-dependencies-invalid` under **Conservative input closure**. Input names
  are scoped:
  request `profiles`/`effect_classes` are canonical catalog metadata and
  `policy.required_check_ids` is caller input; top-level
  `required_check_ids`/`applicable_check_ids`/`unknown_applicability_ids`/
  `unknown_required_status_ids`/`undeclared_check_ids` are plan summary output.
- The plan MUST return `entries` sorted by `id` in code-unit ascending order
  (never `localeCompare`), each entry separating: `declared` (boolean),
  `availability` (`status`, `reasons`), `applicability` (`status`, `reasons`),
  `required_status` (`status`, `reasons`), `authority` (`kind`, `status`,
  `source`), `closure` (`status`, `scope`, `inputs`, `reasons`), `argv`,
  `effect`, `timeout_seconds`, `owner` and `prerequisites`, plus top-level
  `profile` (the caller's `activity.profile` string when non-empty, preserved
  verbatim even if not declared, else `null`), `authority`, sorted summary id
  lists `required_check_ids`, `applicable_check_ids`,
  `unknown_applicability_ids`, `unknown_required_status_ids`,
  `undeclared_check_ids`, boolean `closure_complete`, `obligations: { provided,
  items }`, `criteria: { provided, items }` and deterministic `findings`.
  Repeated calls
  with equal input MUST produce deeply equal plans and MUST NOT mutate any
  input object or array. Every `reasons` array is the code-unit ascending,
  deduplicated sort of its reason codes; the ordered rules below describe which
  codes are members, not array order.
- The implementation MUST apply the exact separation and conservative rules
  pinned under **Contract** below (declaration validation/availability,
  applicability precedence, required-status precedence, caller-only authority,
  conservative input closure, obligations/criteria pass-through, deterministic
  findings).
- The implementation MUST add `scripts/lib/check-plan.mjs` as a thin
  compatibility wrapper over `src/capabilities/check/plan.ts`: it re-exports
  the runtime exports (the five frozen constants and `resolveCheckPlan`) and
  references the request/result types from `plan.ts` in a JSDoc
  `@typedef`/`@see` comment (a `.mjs` module cannot re-export TypeScript types),
  and exports `resolveCatalogCheckPlan(request)` that supplies `CHECKS` as
  `declarations`, `Object.keys(PROFILES)` as `profiles`, `EFFECT_CLASSES` as
  `effect_classes` and sets each declaration's `argv` to
  `argvFor(entry, profile)` where `profile` is `request.activity?.profile` when
  it is a string, else `null`. `argvFor` in `scripts/lib/check-catalog.mjs`
  MUST stay the only owner of profile-argv override logic; the wrapper MUST NOT
  contain plan, applicability, closure or validation logic of its own, read
  files, spawn processes or mutate the canonical `CHECKS` objects.
  `validateCatalog` and `renderShellCommand` from `check-catalog.mjs` are
  deliberately not reused here because the wrapper must not validate the
  catalog and the resolver never renders shell commands.
- The implementation MUST add model-free `node:test` suites
  `src/capabilities/check/plan.test.ts` (pure module; no `.mjs` import and no
  filesystem) and `scripts/lib/check-plan.test.mjs` (wrapper; may import
  `check-catalog.mjs` and `check-plan.mjs`, no filesystem mutation, no
  subprocess) covering every rule in **Contract** below, including the
  negative cases: unknown applicability never becomes optional/not-required;
  unknown or malformed/incomplete diff or input dependencies yield
  `full-subject-or-fresh-execution` (`diff-invalid` and
  `input-dependencies-invalid` included); invalid/duplicate declarations are
  explicit (duplicates dropped from `entries` with only their finding, all
  failure codes in an entry's `reasons` and findings); the
  `invalid-canonical-catalog` branch; closure reasons for `undeclared`/`invalid`
  entries are exactly `["declaration-unavailable"]`; `risk.level: "high"` makes
  risk-selected checks required while lower/unknown levels keep them
  applicable but not required; malformed caller inputs (except
  `policy.authority`, handled under Authority as `invalid-caller-authority`,
  the canonical catalog fields and the `diff`/`input_dependencies` shape) are
  treated as null with `malformed-caller-input` findings; malformed authority
  is treated as absent with `invalid-caller-authority` and never uplifts
  authority; invalid `argv`
  declarations are invalid; obligations and criteria stay distinct and
  unmodified; input order does not change the plan for unique ids; and the
  catalog wrapper resolves the `ci` override of `eval-harness-tests` through
  `argvFor` while the pure resolver simply copies supplied `argv`.
- The implementation MUST NOT change `scripts/lib/check-catalog.mjs`,
  `scripts/lib/check-catalog.test.mjs`, `src/capabilities/spec/contract.ts`,
  `docs/glossary.md`, `docs/pipeline.md`, `docs/milestones/V2.34.0.md`,
  `docs/architecture.md`, package/lockfile, CI, prompts, fixtures, existing
  contracts or any other file; only the six declared files may change (in
  `scripts/lib/typescript-migration-rules.test.mjs` only the legacy
  wrapper-count baseline `libModules.length` from `39` to `40` is updated to
  admit the new wrapper; no other assertion changes). The implemented-module
  enumeration in `docs/architecture.md:115-133` is deliberately not updated in
  this slice; a later docs slice records the new module and wrapper.
- The implementation MUST update this spec's Results and `status: implemented`
  only after all declared gates pass in the worktree.

## Non-Goals

- No check execution, process spawn, observation, git/fs access or live
  subject inspection; no scheduler, sandbox or workspace isolation.
- No gate decision (`allow`/`deny`/`incomplete`/`requires_approval`), no
  receipt/reuse evaluation, no obligation-to-predicate binding or semantic
  support (S3/S4), no authority uplift, approval or merge authority.
- No new `peritia` CLI verb, JSON/text renderer, exit-code contract, schema
  family, contract/schema version, store, runtime dependency or rules engine.
- No additive metadata in `scripts/lib/check-catalog.mjs` (if implementation
  appears to need it, stop and report rather than broaden scope) and no
  glossary, policy, ADR, horizon or prompt edit.

## Contract

### Declaration validation and availability

Each declaration is validated deterministically in input order. A declaration
is **declared** only when: `id` is a non-empty string with no leading/trailing
whitespace; `argv` is a non-empty array of non-empty strings; `profiles` is a
non-empty array of non-empty strings and every profile id is a member of the
supplied `profiles` catalog; `classification` is a non-empty string; `effect`
is a non-empty string that is a member of the supplied `effect_classes`
catalog; and `timeoutSeconds`, when present, is a positive finite number.

A failing declaration gets `declared: false`, availability
`{ status: "invalid", reasons }`, `argv: []`, `effect: null`,
`timeout_seconds: null`, `owner: null` and `prerequisites: []`. Its `reasons`
is the code-unit ascending, deduplicated set containing `invalid-declaration`
plus every specific failure code that applies (`unknown-declaration-profile`,
`unknown-declaration-effect`, `invalid-canonical-catalog`); the resolver emits
one `invalid-declaration` error finding per failing declaration plus one error
finding for each specific failure code that applies. For duplicate ids (same
id appearing more than once among the supplied declarations), the first
declaration in input order is kept (validated normally) and each later
duplicate declaration is dropped from `entries`; a dropped duplicate produces
exactly one `duplicate-declaration-id` error finding (with `check_id` set to
the id), no entry and no availability reasons, and is not additionally reported
as `invalid-declaration`.

A valid declaration has `declared: true`, availability
`{ status: "declared", reasons: ["declared-in-catalog"] }` and carries a
defensive copy of its `argv`, its declared `effect`, `timeoutSeconds` (else
`null`), `owner` (else `null`) and `prerequisites` (string array, else `[]`),
none evaluated or probed.

Every id referenced by `policy.required_check_ids`, `risk.check_ids`,
`activity.check_ids` or an `input_dependencies` key that has no declaration at
all appears as an entry with `declared: false`, availability
`{ status: "undeclared", reasons: ["not-in-catalog"] }`, `argv: []`,
`effect: null`, `timeout_seconds: null`, `owner: null`, `prerequisites: []`,
and one `undeclared-check-reference` error finding per such id. If
`declarations`, `profiles` or `effect_classes` is missing or not an array,
emit exactly one `invalid-canonical-catalog` error finding (with
`check_id: null`) per invalid catalog field: with invalid
`profiles`/`effect_classes` catalogs no declaration may be treated as declared
(each non-duplicate supplied declaration becomes invalid with
`invalid-canonical-catalog` in its failure-code set and its ordinary per-field
failure codes, except that the membership codes `unknown-declaration-profile`/
`unknown-declaration-effect` are suppressed for the invalid catalog); with
invalid `declarations` only referenced ids appear as undeclared.

### Applicability precedence

Applicability is decided per entry in this exact precedence order; the rules
determine which reason codes are members of the entry's `reasons` (the array
itself is always the code-unit ascending, deduplicated sort):

1. If availability is `undeclared` or `invalid`: `unknown` with reasons
   `undeclared` or `invalid-declaration` plus the explicit reference codes
   `referenced-by-policy`, `referenced-by-risk`, `referenced-by-activity`
   and/or `referenced-by-input-dependencies` when those inputs reference the
   id. Explicit references never make an unavailable declaration applicable
   or optional.
2. If `policy.required_check_ids` includes the id: `applicable` with reason
   `explicit-policy-required` (and `explicit-risk-affected` /
   `explicit-activity-selected` too if those inputs also include it).
3. Else if `risk.check_ids` includes the id: `applicable` with reason
   `explicit-risk-affected` (plus `explicit-activity-selected` if included).
4. Else if `activity.check_ids` includes the id: `applicable` with reason
   `explicit-activity-selected`.
5. Else if `activity.check_ids` is a non-null array (explicit complete
   selection) that excludes the id: `not-applicable` with reason
   `not-in-activity-selection`.
6. Else if `activity.profile` is a known profile (a non-empty string that is a
   member of the supplied `profiles` catalog): `applicable` with reason
   `profile-match:<profile>` when the declaration's `profiles` includes it,
   else `not-applicable` with reason `profile-excludes:<profile>`.
7. Else: `unknown` with reasons: `profile-unknown` when `activity.profile` is
   null/absent/empty, `profile-not-declared:<profile>` when it is a string not
   in the supplied `profiles` catalog (with exactly one
   `unknown-requested-profile` warning finding — `check_id: null` — per plan
   when the requested profile is not declared, however many entries observe
   it), plus `no-applicability-input` if and only if
   `policy.required_check_ids`, `risk.check_ids` and `activity.check_ids` are
   all null.

Declared `skipRules` are recorded only in the input declaration and are not
evaluated (their conditions are outside the pure explicit inputs); profile
membership carries the structural selection.

### Required-status precedence

Required status is decided per entry in this exact order:

1. `policy.required_check_ids` includes the id -> `required` with reason
   `policy-required` (even when availability is undeclared/invalid or
   applicability is unknown; the entry still reports that availability and
   applicability).
2. `risk.level === "high"` and `risk.check_ids` includes the id -> `required`
   with reason `high-risk-affected`. Lower (`low`/`medium`) or
   `unknown`/absent risk levels add no requirement (applicability still
   follows the explicit risk signal in the precedence above).
3. If availability is `undeclared` or `invalid` -> `unknown` with reason
   `declaration-unavailable`.
4. Declaration `classification === "required"`: `applicable` ->
   `required` (`declaration-classification:required`); `not-applicable` ->
   `not-required` (`not-applicable`); `unknown` -> `unknown` with reason
   `applicability-unknown` (never `not-required`, never optional).
5. Any other declaration classification: `applicable` -> `not-required`
   (`declaration-classification:<value>`); `not-applicable` -> `not-required`
   (`not-applicable`, `declaration-classification:<value>`); `unknown` ->
   `unknown` with reason `applicability-unknown`.

Summary lists: `required_check_ids` contains entries whose final
`required_status.status === "required"`;
`unknown_required_status_ids` and `unknown_applicability_ids` contain entries
with those statuses; `applicable_check_ids` contains entries whose
`applicability.status === "applicable"` (even when required status is not
required). Every list is sorted ascending by id and deduplicated.

### Authority

Caller authority is supplied separately and never invented, defaulted to a
privileged value or uplifted. If `policy.authority` is a non-null object with
non-empty string `kind` and `status`, the top-level and each entry's
`authority` is `{ kind, status, source: "caller" }` (defensive copy). If it is
absent/null, `authority` is `{ kind: null, status: null, source: "none" }`.
If it is present but malformed, treat it as absent (`source: "none"`) and emit
an `invalid-caller-authority` error finding. Obligation `authority` fields
remain inside their unchanged `Obligation` items and are never copied into
entry authority or used to elevate it.

### Conservative input closure

For every entry with availability `declared`:

- The diff is **known** only when `diff` is a non-null object with
  `complete === true` and `paths` an array of non-empty strings; otherwise
  reasons include `diff-unknown` (absent/null or `complete !== true`) or
  `diff-invalid` (non-array or invalid path elements).
- The check's input dependencies are **known** only when
  `input_dependencies` is a non-null object whose own property for the entry
  id is a non-null object with `complete === true` and `paths` an array of
  non-empty strings; otherwise reasons include
  `input-dependencies-unknown` (missing/null/`complete !== true`) or
  `input-dependencies-invalid` (malformed/ invalid path elements).
- When both are known: closure is
  `{ status: "known", scope: "changed-inputs", inputs, reasons: [] }` where
  `inputs` is the sorted, deduplicated intersection of the exact dependency
  paths with the exact diff paths (empty arrays are valid known sets).
- When either is unknown/invalid: closure is
  `{ status: "unknown", scope: "full-subject-or-fresh-execution",
  inputs: null, reasons }` with all applicable reasons above (`diff-unknown`
  or `diff-invalid`, `input-dependencies-unknown` or
  `input-dependencies-invalid`, or both). Unknown closure MUST NOT silently
  narrow to changed inputs.

For an entry whose availability is `invalid` or `undeclared`, the diff and
input-dependency evaluation is not applied: closure is
`{ status: "unknown", scope: "full-subject-or-fresh-execution", inputs: null,
reasons: ["declaration-unavailable"] }`. Entries with availability `declared`
never include `declaration-unavailable`.

`closure_complete` is `entries.every(e => (e.applicability.status ===
"not-applicable" && e.required_status.status !== "required") ||
e.closure.status === "known")`; an empty entry list is vacuously `true`.

### Obligations and acceptance criteria

`policy.obligations` supplies `Obligation` objects projected by the existing
spec contract; `criteria` supplies `Criterion` objects (the glossary
`AcceptanceCriterion` projection). `plan.obligations` is
`{ provided: boolean, items: Obligation[] }` and `plan.criteria` is
`{ provided: boolean, items: Criterion[] }`, where `provided` is false and
`items` empty only when the corresponding input is absent/null, and otherwise
`items` is a defensive array copy of the supplied objects with every field
unchanged. The resolver MUST NOT rewrite, sort, deduplicate or synthesize
obligations or criteria, MUST NOT derive obligations from check declarations,
required status or acceptance criteria, and MUST NOT expose criteria as
obligations. `Obligation` keeps only its `src/capabilities/spec/contract.ts`
meaning; `Criterion` stays distinct.

### Determinism, findings and purity

Every sorted list (summary id lists, `argv` copy preserves supplied order,
`closure.inputs`, `reasons` arrays and findings) uses code-unit ascending order;
`reasons` arrays and `closure.inputs` are deduplicated and sorted ascending
(code-unit), with no fixed-precedence exceptions. Findings are
`{ level: "error" | "warning", code, check_id: string | null, message }`,
sorted by code then `check_id ?? ""` then message. The pinned finding codes and
levels are: `invalid-declaration` (error), `duplicate-declaration-id` (error),
`unknown-declaration-profile` (error), `unknown-declaration-effect` (error),
`undeclared-check-reference` (error), `unknown-requested-profile` (warning),
`invalid-caller-authority` (error), `invalid-canonical-catalog` (error) and
`malformed-caller-input` (warning). Each `message` is a deterministic,
non-empty string derived only from the finding code and check id (contractually
non-empty and stable for equal inputs; exact prose is not part of the
contract — tests assert `level`, `code`, `check_id` and message non-emptiness,
not exact wording). Finding multiplicity is pinned: one `malformed-caller-input`
per malformed input, one `invalid-canonical-catalog` per invalid catalog field,
one `unknown-requested-profile` per plan when the requested profile is not
declared, one `invalid-caller-authority` per plan when authority is malformed,
one `undeclared-check-reference` per referenced undeclared id, one
`duplicate-declaration-id` per dropped duplicate and one `invalid-declaration`
plus one per specific failure code per failing entry. The resolver is a pure
function: no mutation of request objects/arrays, no ambient state.

### Wrapper

`scripts/lib/check-plan.mjs` re-exports the runtime exports of
`src/capabilities/check/plan.ts` (the five frozen constants and
`resolveCheckPlan`) and documents the request/result types in a JSDoc
`@typedef`/`@see` comment referring to `plan.ts` (a `.mjs` module cannot
re-export TypeScript types), plus
`resolveCatalogCheckPlan(request = {})`: it computes
`profile = typeof request.activity?.profile === "string" ? request.activity.profile : null`,
maps `CHECKS` to defensive copies with `argv: argvFor(entry, profile)`,
supplies `profiles: Object.keys(PROFILES)` and
`effect_classes: EFFECT_CLASSES`, and calls `resolveCheckPlan` with the
request's caller inputs. Canonical catalog inputs always come from
`check-catalog.mjs` and override any same-named values in the request; the
wrapper mutates neither `CHECKS` nor the request.

### Gates

`node --test src/capabilities/check/plan.test.ts`,
`node --test scripts/lib/check-plan.test.mjs`, `typecheck`, `boundaries`,
`lint:code`, `check-catalog`, `check-docs-assurance`, `check-evidence`,
`spec-contract` and `spec-check` against `main`, and full `selftest` must pass
in the worktree; `git diff` must show only the six declared files; no model,
network, paid draw or live check execution runs beyond the declared model-free
gates.

## Open Questions

None.

## Accepted Risks

- The plan is a pure projection over explicit caller inputs and declared
  catalog metadata; applicability and closure are only as correct as the
  caller-supplied profile/activity/policy/risk/diff/input dependencies, and
  the slice deliberately does not observe the subject or evaluate skip rules,
  receipts or gates; owner: @ricardowendell; scope: V2.34.0 #135 S1.
- `docs/glossary.md` has no accepted term for a check plan (owner-map F-4),
  no accepted term for check declaration/availability/applicability/required
  status/authority (F-1), and loose required-status/caller-authority wording
  (F-5, F-6). The slice uses descriptive prose and code-level constants; they
  are not a glossary decision and do not add vocabulary, so naming remains
  local to this capability until a later human gate decides otherwise; owner:
  @ricardowendell; scope: V2.34.0 #135 S1.

## Prompt Notes

- Requirements: pure strict-TS check declaration inventory and deterministic
  plan resolver in `src/capabilities/check/plan.ts` over canonical catalog
  declarations plus explicit activity/profile, policy, risk, diff and input
  dependency inputs; separate availability/applicability/required_status/
  authority; unknown applicability explicit and never optional; conservative
  unknown closure = full-subject-or-fresh-execution; `Obligation` from
  `spec/contract.ts` and `Criterion` passed through unchanged and distinct; no
  execution/observation/gate/CLI/schema/contract-version/store/dependency/
  catalog/glossary change; thin `scripts/lib/check-plan.mjs` wrapper feeding
  `CHECKS`/`PROFILES`/`EFFECT_CLASSES` and resolving argv only through
  `argvFor`; model-free pure and wrapper tests; only six declared files
  (including the wrapper-count baseline increment in
  `scripts/lib/typescript-migration-rules.test.mjs`);
  Results/status updated after gates.
- Entities: `scripts/lib/check-catalog.mjs` (`CHECKS`, `PROFILES`,
  `EFFECT_CLASSES`, `argvFor`), `src/capabilities/spec/contract.ts`
  (`Obligation`, `Criterion`), `src/capabilities/check/plan.ts`,
  `src/capabilities/check/plan.test.ts`, `scripts/lib/check-plan.mjs`,
  `scripts/lib/check-plan.test.mjs`, `scripts/lib/typescript-migration-rules.test.mjs`, `docs/analysis/architecture/check-harness-owner-map.md`,
  `docs/specs/active/SPEC-0243-check-declaration-inventory-and-deterministic-plan-resolution.md`.
- Approach: implement pure resolver and exported types/constants in
  `plan.ts`; implement thin catalog wrapper; write pure and wrapper tests;
  run declared gates in the worktree; record exact Results and
  `status: implemented`; commit locally.
- Structure: spec, pure capability, pure test, thin wrapper, wrapper test.
- Operations: Step 1 read owner-map GAP-1/GAP-2/S1 and catalog/spec-contract
  shapes; Step 2 pure resolver; Step 3 wrapper; Step 4 pure + wrapper tests;
  Step 5 gates and Results/status; Step 6 local commit.
- Norms: deterministic code-unit ordering, explicit reason codes, no silent
  optionality, no mutation, no attribution of authority beyond caller input,
  no redefinition of Obligation/AcceptanceCriterion, honest scope boundary.
- Safeguards: only six declared files; never edit catalog/spec contract/
  glossary/policy/horizon/package/CI/prompts/fixtures or existing contracts;
  no scripts import in pure capability; no process/fs/network/model use; stop
  and report a blocker instead of bypassing constraints.
- Tests: pure plan tests, wrapper tests, typecheck, boundaries, lint:code,
  catalog, docs-assurance, evidence, spec-contract, spec-check, selftest.

## Acceptance Criteria

1. `src/capabilities/check/plan.ts` is a pure effect-free strict-TS module
   exporting the frozen availability/applicability/required-status/closure
   status and closure-scope constants, request/result types and
   `resolveCheckPlan(request)`; it imports only types `Criterion`/`Obligation`
   from `../spec/contract.ts`, has no scripts/adapter/Node-built-in/dependency
   import, and produces deterministic sorted entries with `declared` boolean,
   separating availability (`declared`/`undeclared`/`invalid`), applicability
   (`applicable`/`not-applicable`/`unknown`), required status
   (`required`/`not-required`/`unknown`), caller-only authority, conservative
   closure (`known`/`unknown`; `changed-inputs` vs
   `full-subject-or-fresh-execution`), argv, effect, timeout, owner,
   prerequisites, sorted summary ids and findings.
2. Unknown applicability is explicit and never silently optional; unknown or
   invalid diff or input dependencies conservatively yield
   `full-subject-or-fresh-execution` with null inputs; `closure_complete`
   follows the pinned rule; obligations and criteria pass through unchanged
   and distinct with no synthesis or redefinition.
3. `scripts/lib/check-plan.mjs` is a thin wrapper that feeds canonical
   `CHECKS`/`PROFILES`/`EFFECT_CLASSES` and uses `argvFor(entry, profile)` as
   the only profile-argv resolver; `plan.test.ts` and `check-plan.test.mjs`
   are model-free `node:test` suites covering all pinned rules and negative
   cases, catalog coverage and the `ci` override reuse, with no live
   execution.
4. All declared gates pass in the worktree; only the six declared files
   change (the only edit to `scripts/lib/typescript-migration-rules.test.mjs`
   is `libModules.length` 39 → 40); catalog, spec contract, glossary, policy,
   horizon manifest, prompts, fixtures, package/lockfile, CI and existing
   contracts stay unchanged.
5. This spec carries updated Results and `status: implemented`, and
   `spec-check` holds against the declared base.

## Results

Implemented 2026-12-25 in worktree
`pdlc/SPEC-0243-check-declaration-inventory-and-deterministic-plan-resolution`
on the scope-amended spec (`sha256:3d6d7ee5...`). Added the pure strict-TS
check declaration inventory and deterministic plan resolver
(`src/capabilities/check/plan.ts`), its model-free suite
(`src/capabilities/check/plan.test.ts`), the thin canonical catalog wrapper
(`scripts/lib/check-plan.mjs`), its model-free suite
(`scripts/lib/check-plan.test.mjs`), and the authorized one-line legacy
wrapper-count baseline update `libModules.length` `39` -> `40` in
`scripts/lib/typescript-migration-rules.test.mjs` (no other assertion changed).

All declared gates passed in the worktree:

- `node --test src/capabilities/check/plan.test.ts` — pass (25/25).
- `node --test scripts/lib/check-plan.test.mjs` — pass (7/7).
- `npm run --silent typecheck` — pass (no output).
- `npm run --silent boundaries` — pass (`no dependency violations found (196 modules, 610 dependencies cruised)`).
- `npm run --silent lint:code` — pass (`85 findings across 72 files match 85 explicit baseline entries; 0 new, 0 stale`).
- `node scripts/check-catalog.mjs` — pass (`20 checks, 4 profiles, 8 intentional differences; 0 errors, 0 warnings`).
- `node scripts/check-docs-assurance.mjs` — pass (`7 documents, 2 SVG diagrams, 7 Mermaid blocks, 3 external links advisory (not fetched); 0 errors, 0 warnings`).
- `node scripts/check-evidence.mjs` — pass (`6 documents, 0 errors, 0 warnings`).
- `node scripts/spec-contract.mjs --spec docs/specs/active/SPEC-0243-check-declaration-inventory-and-deterministic-plan-resolution.md` — pass (`SpecReadiness SPEC-0243: READY`, no findings).
- `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0243-check-declaration-inventory-and-deterministic-plan-resolution.md --base main` — pass (no errors; pre-commit working-tree diff warnings only, cleared after commit).
- `npm run --silent selftest` — pass (`0 fail`; all `node:test` suites and `eval.mjs check`, sensor parity and evidence gates green).

No model, network, paid draw or live check execution ran; no behavioural
evals were invoked.
